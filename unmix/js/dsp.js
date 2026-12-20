// Unmix DSP: FFT, the STFT framing HTDemucs expects, and segment-by-segment separation.
// Written to match PyTorch / Demucs exactly (torch.stft normalized=True, center=True, reflect padding).

export const NFFT = 4096
export const HOP = 1024

// ---------------------------------------------------------------- FFT (complex, radix-2, in place)
const fftCache = new Map()
function plan(n) {
  let p = fftCache.get(n)
  if (p) return p
  const bits = Math.log2(n)
  const rev = new Uint32Array(n)
  for (let i = 0; i < n; i++) {
    let r = 0
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b)
    rev[i] = r
  }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2)
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n) }
  p = { rev, cos, sin }
  fftCache.set(n, p)
  return p
}

// forward: X_k = sum x_j e^{-2 pi i jk/n}; inverse (sign=+1) without the 1/n
export function fft(re, im, inverse = false) {
  const n = re.length, { rev, cos, sin } = plan(n)
  for (let i = 0; i < n; i++) {
    const j = rev[i]
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t }
  }
  const s = inverse ? 1 : -1
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step], wi = s * sin[k * step]
        const a = start + k, b = a + half
        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr
        re[b] = re[a] - xr; im[b] = im[a] - xi
        re[a] += xr; im[a] += xi
      }
    }
  }
}

// periodic Hann, as torch.hann_window(n)
const hannCache = new Map()
export function hann(n) {
  let w = hannCache.get(n)
  if (!w) { w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); hannCache.set(n, w) }
  return w
}

// numpy/torch 'reflect' padding (edge sample not repeated)
export function reflectPad(x, left, right) {
  const n = x.length, out = new Float32Array(n + left + right)
  const at = i => {
    // reflect index into [0, n)
    if (n === 1) return 0
    const period = 2 * (n - 1)
    let j = ((i % period) + period) % period
    return j < n ? j : period - j
  }
  for (let i = 0; i < out.length; i++) out[i] = x[at(i - left)]
  return out
}

// ---------------------------------------------------------------- HTDemucs spectrogram framing
// Two real channels packed in one complex FFT: X = FFT(l + i r);
// L_k = (X_k + conj X_{n-k}) / 2,  R_k = (X_k - conj X_{n-k}) / (2i)
// Output: Float32Array [4, F=2048, T=le] laid out (L re, L im, R re, R im), matching demucs _spec + _magnitude (cac).
export function demucsSpec(left, right) {
  const L = left.length, n = NFFT, hl = HOP
  const le = Math.ceil(L / hl), pad = (hl / 2) * 3
  const pl = reflectPad(reflectPad(left, pad, pad + le * hl - L), n / 2, n / 2)
  const pr = reflectPad(reflectPad(right, pad, pad + le * hl - L), n / 2, n / 2)
  const F = n / 2, T = le, w = hann(n), scale = 1 / Math.sqrt(n)
  const out = new Float32Array(4 * F * T)
  const re = new Float64Array(n), im = new Float64Array(n)
  for (let t = 0; t < T; t++) {
    const off = (t + 2) * hl // frames 2 .. le+1 of the le+4 torch frames
    for (let j = 0; j < n; j++) { re[j] = pl[off + j] * w[j]; im[j] = pr[off + j] * w[j] }
    fft(re, im)
    for (let k = 0; k < F; k++) {
      const nk = k === 0 ? 0 : n - k
      const xr = re[k], xi = im[k], yr = re[nk], yi = im[nk]
      out[(0 * F + k) * T + t] = 0.5 * (xr + yr) * scale // L re
      out[(1 * F + k) * T + t] = 0.5 * (xi - yi) * scale // L im
      out[(2 * F + k) * T + t] = 0.5 * (xi + yi) * scale // R re
      out[(3 * F + k) * T + t] = -0.5 * (xr - yr) * scale // R im
    }
  }
  return { spec: out, F, T: le }
}

// Inverse of the above for one source: spec [4, F, T] (L re, L im, R re, R im) → [left, right] of `length` samples.
// Matches demucs _ispec: Nyquist bin = 0, two zero frames each side, torch.istft(normalized, center) then crop.
export function demucsISpec(spec, F, T, length) {
  const n = NFFT, hl = HOP, pad = (hl / 2) * 3
  const frames = T + 4
  const bufLen = n + hl * (frames - 1)
  const yl = new Float64Array(bufLen), yr = new Float64Array(bufLen), env = new Float64Array(bufLen)
  const w = hann(n), scale = Math.sqrt(n) / n // normalized istft: * sqrt(n), irfft's 1/n
  const re = new Float64Array(n), im = new Float64Array(n)
  for (let f = 0; f < frames; f++) {
    const off = f * hl
    for (let j = 0; j < n; j++) env[off + j] += w[j] * w[j]
    const t = f - 2
    if (t < 0 || t >= T) continue // zero frames contribute nothing but the envelope
    // Z = Lspec + i*Rspec (both Hermitian) → IFFT gives l + i r
    re.fill(0); im.fill(0)
    for (let k = 0; k < F; k++) {
      const lr = spec[(0 * F + k) * T + t], li = spec[(1 * F + k) * T + t]
      const rr = spec[(2 * F + k) * T + t], ri = spec[(3 * F + k) * T + t]
      if (k === 0) { re[0] = lr; im[0] = rr; continue } // DC: irfft keeps only the real part
      re[k] = lr - ri; im[k] = li + rr
      const nk = n - k // conj(L) + i conj(R)
      re[nk] = lr + ri; im[nk] = -li + rr
    }
    // k = F (Nyquist) stays 0, as demucs pads it with zeros
    fft(re, im, true)
    for (let j = 0; j < n; j++) { yl[off + j] += re[j] * scale * w[j]; yr[off + j] += im[j] * scale * w[j] }
  }
  const outL = new Float32Array(length), outR = new Float32Array(length)
  const start = n / 2 + pad
  for (let i = 0; i < length; i++) {
    const p = start + i, e = env[p] > 1e-11 ? env[p] : 1
    outL[i] = yl[p] / e; outR[i] = yr[p] / e
  }
  return [outL, outR]
}

// ---------------------------------------------------------------- segmentation
export function triangle(L) {
  const w = new Float32Array(L), h = Math.floor(L / 2)
  for (let i = 0; i < h; i++) w[i] = i + 1
  for (let i = h; i < L; i++) w[i] = L - i
  let m = 0; for (let i = 0; i < L; i++) if (w[i] > m) m = w[i]
  for (let i = 0; i < L; i++) w[i] /= m
  return w
}

export function segmentOffsets(N, L, stride) {
  const offs = []
  for (let o = 0; o <= Math.max(N - L, 0); o += stride) offs.push(o)
  if (offs[offs.length - 1] + L < N) offs.push(offs[offs.length - 1] + stride)
  return offs
}

// separate([left, right], runSegment, opts) → Float32Array[S][2]
// runSegment(mixSegment[2][L], spec) → { stemsSpec: Float32Array [S,4,F,T], stemsWave: Float32Array [S,2,L] }
export async function separate(channels, runSegment, { L, S, overlap = 0.25, onProgress, shouldStop, validate } = {}) {
  const [left, right] = channels.length > 1 ? channels : [channels[0], channels[0]]
  const N = left.length
  let mean = 0
  for (let i = 0; i < N; i++) mean += (left[i] + right[i]) * 0.5
  mean /= Math.max(N, 1)
  let v = 0
  for (let i = 0; i < N; i++) { const d = (left[i] + right[i]) * 0.5 - mean; v += d * d }
  // torch .std() is the unbiased estimate
  const std = Math.sqrt(v / Math.max(N - 1, 1)) + 1e-8
  const stride = Math.floor((1 - overlap) * L)
  const offs = segmentOffsets(N, L, stride)
  const w = triangle(L)
  const out = Array.from({ length: S }, () => [new Float32Array(N), new Float32Array(N)])
  const wsum = new Float32Array(N)
  const segL = new Float32Array(L), segR = new Float32Array(L)
  for (let s = 0; s < offs.length; s++) {
    if (shouldStop?.()) throw new Error('stopped')
    const o = offs[s], n = Math.min(L, N - o)
    segL.fill(0); segR.fill(0)
    for (let i = 0; i < n; i++) { segL[i] = (left[o + i] - mean) / std; segR[i] = (right[o + i] - mean) / std }
    const { spec, F, T } = demucsSpec(segL, segR)
    let stems = null
    for (let attempt = 0; attempt < 2 && !stems; attempt++) {
      const { stemsSpec, stemsWave } = await runSegment([segL, segR], spec, F, T)
      const per = 4 * F * T
      stems = []
      for (let k = 0; k < S; k++) {
        const [sl, sr] = demucsISpec(stemsSpec.subarray(k * per, (k + 1) * per), F, T, L)
        const wl = stemsWave.subarray((k * 2) * L, (k * 2 + 1) * L), wr = stemsWave.subarray((k * 2 + 1) * L, (k * 2 + 2) * L)
        for (let i = 0; i < L; i++) { sl[i] += wl[i]; sr[i] += wr[i] }
        stems.push([sl, sr])
      }
      if (validate) {
        // residual energy: Σ (mix − Σ_k stem_k)² / Σ mix²  in dB
        let em = 0, er = 0
        for (let i = 0; i < n; i++) {
          const a = segL[i] - stems[0][0][i] - stems[1][0][i] - (S > 2 ? stems[2][0][i] : 0)
          const b = segR[i] - stems[0][1][i] - stems[1][1][i] - (S > 2 ? stems[2][1][i] : 0)
          em += segL[i] * segL[i] + segR[i] * segR[i]; er += a * a + b * b
        }
        const db = em > 1e-9 ? 10 * Math.log10(er / em + 1e-30) : -Infinity
        if (!(await validate(db))) stems = null
      }
    }
    if (!stems) throw new Error('separation failed its check twice')
    for (let k = 0; k < S; k++) {
      const [sl, sr] = stems[k], ol = out[k][0], or = out[k][1]
      for (let i = 0; i < n; i++) { ol[o + i] += sl[i] * w[i]; or[o + i] += sr[i] * w[i] }
    }
    for (let i = 0; i < n; i++) wsum[o + i] += w[i]
    onProgress?.((s + 1) / offs.length)
  }
  for (let k = 0; k < S; k++) for (const c of out[k]) for (let i = 0; i < N; i++) c[i] = c[i] / wsum[i] * std + mean / S
  return out
}

// ---------------------------------------------------------------- resampling (windowed-sinc, polyphase)
// y[m] = Σ_t x[k0 + t] · h_j(t),  p = m·fin/fout,  k0 = ⌊p⌋,  j = (m·fin) mod fout (after dividing by gcd)
// h_j(t) = fc · sinc(fc·(t − φ_j)) · kaiser((t − φ_j)/T),  φ_j = j/up,  rows normalised to unit DC gain.
function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a }
function besselI0(x) { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / (2 * k)) ** 2; s += t } return s }
export function makeResampler(fin, fout, { taps = 24, beta = 8.6, cutoff = 0.97 } = {}) {
  const g = gcd(fin, fout), up = fout / g, down = fin / g
  const fc = Math.min(1, fout / fin) * cutoff, T = taps, width = 2 * T
  const table = new Float32Array(up * width), i0b = besselI0(beta)
  for (let j = 0; j < up; j++) {
    const phi = j / up
    let sum = 0
    for (let t = -T + 1; t <= T; t++) {
      const d = t - phi, u = d / T
      const win = Math.abs(u) >= 1 ? 0 : besselI0(beta * Math.sqrt(1 - u * u)) / i0b
      const s = d === 0 ? 1 : Math.sin(Math.PI * fc * d) / (Math.PI * fc * d)
      const v = fc * s * win
      table[j * width + (t + T - 1)] = v; sum += v
    }
    for (let t = 0; t < width; t++) table[j * width + t] /= sum
  }
  // process(x, from, to) writes y[from..to) into out (allocated by caller); x is the whole input
  function process(x, out, from = 0, to = out.length) {
    const n = x.length
    for (let m = from; m < to; m++) {
      const num = m * down, k0 = Math.floor(num / up), j = num - k0 * up
      const row = j * width, base = k0 - T + 1
      let acc = 0
      if (base >= 0 && base + width <= n) { for (let t = 0; t < width; t++) acc += x[base + t] * table[row + t] }
      else for (let t = 0; t < width; t++) { const k = base + t; if (k >= 0 && k < n) acc += x[k] * table[row + t] }
      out[m] = acc
    }
  }
  return { up, down, outLength: n => Math.round(n * fout / fin), process }
}
