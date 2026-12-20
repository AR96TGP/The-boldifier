// Separation worker: loads ONNX Runtime + the CDX23 model, runs the segment loop from dsp.js.
import * as ort from '../vendor/ort.min.mjs'
import { separate } from './dsp.js'

const MODEL_URL = new URL('../models/cdx23.onnx', import.meta.url).href
const MODEL_SHA256 = '3f98989e9138bb2becc1296fa0319cbd95a0ec1110696ff0ab5665a6ac36a60c'
const MODEL_BYTES = 59206681
const L = 382788 // 8.68 s at 44.1 kHz, the model's training segment

ort.env.wasm.wasmPaths = new URL('../vendor/', import.meta.url).href
const maxThreads = () => self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1
ort.env.wasm.numThreads = maxThreads()
ort.env.logLevel = 'error'

let session = null, backend = null, stop = false
const post = (type, data = {}) => self.postMessage({ type, ...data })

async function sha256(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(h, b => b.toString(16).padStart(2, '0')).join('')
}
const goodModel = async bytes => bytes.length === MODEL_BYTES && (!crypto.subtle || await sha256(bytes) === MODEL_SHA256)

async function openCache() { try { return await caches.open('unmix-models-v1') } catch { return null } } // private mode

async function fetchModel() {
  // a cached copy is used only if it is exactly the model this version expects (size and SHA-256)
  const cache = await openCache()
  const hit = cache && await cache.match(MODEL_URL)
  if (hit) {
    post('status', { stage: 'model', progress: 1, cached: true })
    const bytes = new Uint8Array(await hit.arrayBuffer())
    if (await goodModel(bytes)) return bytes
    await cache.delete(MODEL_URL) // damaged or from an older version: fetch it again
  }
  const res = await fetch(MODEL_URL, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Couldn't download the model (${res.status})`)
  const total = Number(res.headers.get('content-length')) || MODEL_BYTES
  const reader = res.body.getReader(), chunks = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value); got += value.length
    post('status', { stage: 'model', progress: Math.min(got / total, 1), loaded: got, total })
  }
  const bytes = new Uint8Array(got)
  let o = 0
  for (const c of chunks) { bytes.set(c, o); o += c.length }
  if (!(await goodModel(bytes))) throw new Error('The model download was incomplete. Please check your connection and try again.')
  if (cache) { try { await cache.put(MODEL_URL, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } })) } catch { /* storage full */ } }
  return bytes
}

async function makeSession(bytes, wantGpu) {
  // Graph optimisation on the CPU path costs ~480 MB extra at load (it unpacks and copies the weights) and
  // gains no speed for this model, so it stays off there: one segment peaks at ~1.05 GB instead of ~1.34 GB.
  const base = { enableCpuMemArena: false, enableMemPattern: false }
  if (wantGpu && 'gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter()
      if (adapter) {
        const s = await ort.InferenceSession.create(bytes, { ...base, graphOptimizationLevel: 'all', executionProviders: ['webgpu'] })
        return { s, backend: 'webgpu' }
      }
    } catch (e) { console.warn('WebGPU unavailable, using CPU', e) }
  }
  const s = await ort.InferenceSession.create(bytes, { ...base, graphOptimizationLevel: 'disabled', executionProviders: ['wasm'] })
  return { s, backend: 'wasm' }
}

async function switchToCpu() {
  post('note', { text: 'Switched to CPU processing' })
  try { await session.release() } catch { /* already gone */ }
  ;({ s: session, backend } = await makeSession(await fetchModel(), false))
}

async function runSegment([l, r], spec, F, T) {
  const mix = new Float32Array(2 * L); mix.set(l); mix.set(r, L)
  const feeds = { mix: new ort.Tensor('float32', mix, [1, 2, L]), mix_spec: new ort.Tensor('float32', spec, [1, 4, F, T]) }
  const out = await session.run(feeds)
  return { stemsSpec: out.stems_spec.data, stemsWave: out.stems_wave.data }
}

// called by separate() for each segment: residual = mix − Σ stems, relative energy in dB.
// The model leaves about −30 dB (−8 dB at worst on short end pieces); near 0 dB or NaN means the GPU computed something wrong.
async function validate(residualDb) {
  if (backend !== 'webgpu') return true
  if (Number.isFinite(residualDb) && residualDb < -3) return true
  console.warn('GPU result failed the check', residualDb)
  await switchToCpu()
  return false
}

self.onmessage = async ({ data }) => {
  if (data.type === 'stop') { stop = true; return }
  if (data.type !== 'separate') return
  stop = false
  try {
    if (!session) {
      // the thread count is fixed once the runtime starts, so it is set before the first session only
      if (data.threads) ort.env.wasm.numThreads = Math.max(1, Math.min(maxThreads(), data.threads))
      let bytes = await fetchModel()
      post('status', { stage: 'init' })
      try { ({ s: session, backend } = await makeSession(bytes, data.gpu !== false)) }
      catch (e) { (await openCache())?.delete(MODEL_URL); throw e }
      bytes = null // the session holds its own copy
    }
    post('status', { stage: 'separate', progress: 0, backend, threads: ort.env.wasm.numThreads })
    const t0 = performance.now()
    const stems = await separate(data.channels, runSegment, {
      L, S: 3, overlap: data.overlap ?? 0.25, validate,
      shouldStop: () => stop,
      onProgress: p => post('status', { stage: 'separate', progress: p, elapsed: (performance.now() - t0) / 1000, backend }),
    })
    // what the model left unassigned (≈ −28 dB) goes half to voices, half to effects, so that
    // voices + effects = mix − music exactly ("No music" keeps every bit of the original apart from the music)
    const [m, e, v] = stems, mixCh = data.channels.length > 1 ? data.channels : [data.channels[0], data.channels[0]]
    for (let c = 0; c < 2; c++) {
      const x = mixCh[c], vc = v[c], mc = m[c], ec = e[c]
      for (let i = 0; i < x.length; i++) { const r = 0.5 * (x[i] - vc[i] - mc[i] - ec[i]); vc[i] += r; ec[i] += r }
    }
    data.channels = null
    const result = { voices: v, music: m, effects: e }, transfer = []
    for (const k of Object.values(result)) transfer.push(k[0].buffer, k[1].buffer)
    self.postMessage({ type: 'done', stems: result, seconds: (performance.now() - t0) / 1000, backend }, transfer)
  } catch (e) {
    post(e.message === 'stopped' ? 'stopped' : 'error', { message: String(e?.message || e) })
  }
}
