// Reading the sound out of a video or audio file, at 44.1 kHz stereo.
// Small files: the browser's own decoder (decodeAudioData).
// Large files (phone videos run to gigabytes): mediabunny reads only the audio track, piece by piece,
// so the whole video never has to sit in memory.
import { makeResampler } from './dsp.js'

export const RATE = 44100
const STREAM_ABOVE = 40e6 // bytes: above this, read only the audio track instead of loading the whole file

export class TooLong extends Error { constructor(seconds) { super('too-long'); this.seconds = seconds } }

// Surround → stereo by channel count (Web Audio / SMPTE order)
export function foldToStereo(planes) {
  const C = planes.length, N = planes[0].length
  if (C === 1) return [planes[0], planes[0].slice()]
  if (C === 2) return [planes[0], planes[1]]
  const L = new Float32Array(N), R = new Float32Array(N), k = Math.SQRT1_2
  // indices of centre and the surround pair, -1 if absent
  const map = { 3: [2, -1, -1], 4: [-1, 2, 3], 5: [2, 3, 4], 6: [2, 4, 5], 8: [2, 4, 5] }[C]
  if (!map) { // unknown layout: average the extra channels into both sides
    for (let i = 0; i < N; i++) { let s = 0; for (let c = 2; c < C; c++) s += planes[c][i]; s /= C - 2; L[i] = (planes[0][i] + k * s) / (1 + k); R[i] = (planes[1][i] + k * s) / (1 + k) }
    return [L, R]
  }
  const [ci, si, ti] = map
  const norm = 1 + (ci >= 0 ? k : 0) + (si >= 0 ? k : 0)
  for (let i = 0; i < N; i++) {
    const c = ci >= 0 ? k * planes[ci][i] : 0
    L[i] = (planes[0][i] + c + (si >= 0 ? k * planes[si][i] : 0)) / norm
    R[i] = (planes[1][i] + c + (ti >= 0 ? k * planes[ti][i] : 0)) / norm
  }
  return [L, R]
}

async function decodeWithBrowser(file) {
  const bytes = await file.arrayBuffer()
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const ctx = new Ctx(2, 1, RATE) // decodeAudioData resamples to the context's rate
  const buf = await new Promise((resolve, reject) => {
    const p = ctx.decodeAudioData(bytes, resolve, reject)
    if (p && p.then) p.then(resolve, reject)
  })
  const planes = []
  for (let c = 0; c < buf.numberOfChannels; c++) planes.push(buf.getChannelData(c).slice())
  return { channels: foldToStereo(planes), duration: buf.duration }
}

async function decodeStreaming(file, maxSeconds, onProgress) {
  const mb = await import('../vendor/mediabunny.min.mjs')
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS })
  try {
    const track = await input.getPrimaryAudioTrack()
    if (!track) throw new Error('no-audio')
    if (!(await track.canDecode())) throw new Error('codec')
    const duration = await track.computeDuration()
    if (duration > maxSeconds) throw new TooLong(duration)
    const sr = track.sampleRate, C = track.numberOfChannels
    const total = Math.ceil(duration * sr) + 1
    const planes = Array.from({ length: C }, () => new Float32Array(total))
    let end = 0, tmp = null
    for await (const s of new mb.AudioSampleSink(track).samples()) {
      try {
        const n = s.numberOfFrames
        let pos = Math.round(s.timestamp * sr), skip = 0
        if (pos < 0) { skip = -pos; pos = 0 } // priming before time zero
        const count = Math.min(n - skip, total - pos)
        if (count > 0) {
          if (!tmp || tmp.length < n) tmp = new Float32Array(n)
          for (let c = 0; c < Math.min(C, s.numberOfChannels); c++) {
            s.copyTo(tmp, { planeIndex: c, format: 'f32-planar' })
            planes[c].set(tmp.subarray(skip, skip + count), pos)
          }
          end = Math.max(end, pos + count)
        }
        onProgress?.(Math.min(1, s.timestamp / duration))
      } finally { s.close() }
    }
    if (!end) throw new Error('silent')
    let [l, r] = foldToStereo(planes.map(p => p.subarray(0, end)))
    if (sr !== RATE) {
      const rs = makeResampler(sr, RATE), M = rs.outLength(end)
      const out = [new Float32Array(M), new Float32Array(M)]
      rs.process(l, out[0]); rs.process(r, out[1]); [l, r] = out
    } else { l = l.slice(); r = r.slice() }
    return { channels: [l, r], duration: l.length / RATE }
  } finally { input.dispose?.() }
}

export async function decodeFile(file, { maxSeconds = Infinity, onProgress } = {}) {
  if (file.size > STREAM_ABOVE) {
    try { return await decodeStreaming(file, maxSeconds, onProgress) } catch (e) {
      if (e instanceof TooLong || e.message === 'silent' || e.message === 'no-audio') throw e
      console.warn('streaming decode failed, trying the browser decoder', e)
      if (file.size > 1.5e9) throw new Error('too-big')
    }
  }
  try {
    const r = await decodeWithBrowser(file)
    if (r.duration > maxSeconds) throw new TooLong(r.duration)
    return r
  } catch (e) {
    if (e instanceof TooLong || file.size > STREAM_ABOVE) throw e
    return await decodeStreaming(file, maxSeconds, onProgress) // formats the browser can't read itself
  }
}
