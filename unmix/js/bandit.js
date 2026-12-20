// BandIt Plus support: the spectrogram it reads (n_fft 2048, hop 512, Hann, zero padding at the ends,
// scaled by 1/sqrt(Σw²) like torchaudio's normalized Spectrogram), the inverse, and chunk-by-chunk separation.
// The network itself returns one complex mask per stem; stem = mask × mix spectrogram.
import { fft, hann } from './dsp.js'

export const B_NFFT = 2048, B_HOP = 512, B_F = 1025
const SCALE = (() => { const w = hann(B_NFFT); let s = 0; for (let i = 0; i < B_NFFT; i++) s += w[i] * w[i]; return Math.sqrt(s) })()

export function framesFor(L) { return 1 + Math.floor(L / B_HOP) }

// spec[c][f][t][re,im] for a stereo chunk of length L (both channels in one complex FFT)
export function banditSpec(left, right) {
  const L = left.length, T = framesFor(L), n = B_NFFT, half = n / 2, w = hann(n)
  const spec = new Float32Array(2 * B_F * T * 2)
  const re = new Float64Array(n), im = new Float64Array(n)
  for (let t = 0; t < T; t++) {
    const start = t * B_HOP - half
    for (let j = 0; j < n; j++) { const i = start + j, inside = i >= 0 && i < L; re[j] = inside ? left[i] * w[j] : 0; im[j] = inside ? right[i] * w[j] : 0 }
    fft(re, im)
    for (let k = 0; k <= half; k++) {
      const k2 = (n - k) % n
      // Z = X_l + i X_r  →  X_l = (Z_k + conj Z_{n-k}) / 2,  X_r = (Z_k − conj Z_{n-k}) / 2i
      const lr = (re[k] + re[k2]) / 2, li = (im[k] - im[k2]) / 2
      const rr = (im[k] + im[k2]) / 2, ri = -(re[k] - re[k2]) / 2
      const oL = ((0 * B_F + k) * T + t) * 2, oR = ((1 * B_F + k) * T + t) * 2
      spec[oL] = lr / SCALE; spec[oL + 1] = li / SCALE; spec[oR] = rr / SCALE; spec[oR + 1] = ri / SCALE
    }
  }
  return { spec, T }
}

// inverse of one stem: Y[c][f][t][2] → [left, right] of length L (torch.istft, center=True, normalized)
export function banditISpec(Y, T, L) {
  const n = B_NFFT, half = n / 2, w = hann(n), total = n + B_HOP * (T - 1)
  const accL = new Float64Array(total), accR = new Float64Array(total), env = new Float64Array(total)
  const re = new Float64Array(n), im = new Float64Array(n)
  for (let t = 0; t < T; t++) {
    for (let k = 0; k <= half; k++) {
      const oL = ((0 * B_F + k) * T + t) * 2, oR = ((1 * B_F + k) * T + t) * 2
      let lr = Y[oL] * SCALE, li = Y[oL + 1] * SCALE, rr = Y[oR] * SCALE, ri = Y[oR + 1] * SCALE
      if (k === 0 || k === half) { li = 0; ri = 0 } // irfft ignores these imaginary parts
      // Z_k = X_l + i X_r ;  Z_{n-k} = conj(X_l) + i conj(X_r)
      re[k] = lr - ri; im[k] = li + rr
      if (k > 0 && k < half) { re[n - k] = lr + ri; im[n - k] = -li + rr }
    }
    fft(re, im, true)
    const o = t * B_HOP
    for (let j = 0; j < n; j++) { accL[o + j] += re[j] / n * w[j]; accR[o + j] += im[j] / n * w[j]; env[o + j] += w[j] * w[j] }
  }
  const outL = new Float32Array(L), outR = new Float32Array(L)
  for (let i = 0; i < L; i++) { const j = i + half, e = env[j] > 1e-11 ? env[j] : 1; outL[i] = accL[j] / e; outR[i] = accR[j] / e }
  return [outL, outR]
}

// whole-file separation, chunk by chunk with a short crossfade.
// runCore(spec, T) → masks Float32Array [stem 0..2][c][f][t][2] (stems: speech, music, effects)
export async function separateBandit(channels, runCore, { L, step, onProgress, shouldStop } = {}) {
  const [left, right] = channels.length > 1 ? channels : [channels[0], channels[0]]
  const N = left.length, T = framesFor(L), per = 2 * B_F * T * 2
  const w = new Float32Array(L), h = Math.floor(L / 2)
  for (let i = 0; i < L; i++) w[i] = (i < h ? i / h : (L - i) / (L - h)) + 1e-3
  const out = Array.from({ length: 3 }, () => [new Float32Array(N), new Float32Array(N)]), ws = new Float32Array(N)
  const segL = new Float32Array(L), segR = new Float32Array(L)
  const offs = []; for (let o = 0; ; o += step) { offs.push(o); if (o + L >= N) break }
  for (let s = 0; s < offs.length; s++) {
    if (shouldStop?.()) throw new Error('stopped')
    const o = offs[s], n = Math.min(L, N - o)
    segL.fill(0); segR.fill(0); segL.set(left.subarray(o, o + n)); segR.set(right.subarray(o, o + n))
    const { spec } = banditSpec(segL, segR)
    const masks = await runCore(spec, T)
    for (let i = 0; i < masks.length; i++) if (!Number.isFinite(masks[i])) throw new Error('separation failed its check twice')
    const Y = new Float32Array(per)
    for (let k = 0; k < 3; k++) {
      const M = masks.subarray(k * per, (k + 1) * per)
      for (let i = 0; i < per; i += 2) { const mr = M[i], mi = M[i + 1], xr = spec[i], xi = spec[i + 1]; Y[i] = mr * xr - mi * xi; Y[i + 1] = mr * xi + mi * xr }
      const [sl, sr] = banditISpec(Y, T, L), ol = out[k][0], or = out[k][1]
      for (let i = 0; i < n; i++) { ol[o + i] += sl[i] * w[i]; or[o + i] += sr[i] * w[i] }
    }
    for (let i = 0; i < n; i++) ws[o + i] += w[i]
    onProgress?.((s + 1) / offs.length)
  }
  for (const st of out) for (const c of st) for (let i = 0; i < N; i++) c[i] /= ws[i]
  return out // [speech, music, effects]
}
