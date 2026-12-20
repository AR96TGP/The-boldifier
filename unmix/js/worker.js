// Separation worker: loads ONNX Runtime + the CDX23 model, runs the segment loop from dsp.js.
// ONNX Runtime is loaded on the first job: the GPU-capable build only where the GPU may be used,
// the smaller CPU-only build otherwise (half the code to compile, less memory on phones)
let ort = null
import { separate } from './dsp.js'
import { separateBandit } from './bandit.js'

// Three exports of the same network (same weights, same maths) that hear 8.7, 6.5 or 4.3 s at a time.
// Shorter pieces need less memory; phones that run short of memory get a shorter one.
const MODELS = {
  s868: { file: 'cdx23-868.onnx', bytes: 54634797, sha256: '3652cd1b7bd0a30a05b95420bbda22902c224640ebba571690ab752b817e068a', L: 382788 },
  s651: { file: 'cdx23-651.onnx', bytes: 54635398, sha256: '30538f1c5a21715639baf132e003fcf54b56a6172f12aa59da4f9089c2115329', L: 287091 },
  s434: { file: 'cdx23-434.onnx', bytes: 54639229, sha256: 'fb57f6c67e3e88283bdbd74768b84cb117ec99a8998c34be130ce030ab59cc60', L: 191394 },
  // Best quality: BandIt Plus (speech / music / effects, trained on film-style mixes). Removes clearly more
  // music than CDX23, but needs several times the computing. Any piece length works (frames divisible by 4).
  bandit: { file: 'bandit-plus.onnx', bytes: 80193192, sha256: '9f12247069410e2d9e45ff916450c508100e11e5fa94d307500cd15520247b6f', kind: 'bandit' },
}
const modelUrl = m => new URL('../models/' + m.file, import.meta.url).href
let model = null, L = 0 // the loaded export and its segment length in samples
let io = null // input and output buffers reused for every segment (less garbage on phones)

const maxThreads = () => self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1
async function loadRuntime(gpu, threads) {
  if (ort) return
  ort = gpu ? await import('../vendor/ort.min.mjs') : await import('../vendor/ort.wasm.min.mjs')
  ort.env.wasm.wasmPaths = new URL('../vendor/', import.meta.url).href
  ort.env.wasm.numThreads = Math.max(1, Math.min(maxThreads(), threads || 4)) // fixed once the runtime starts
  ort.env.logLevel = 'error'
}

let session = null, backend = null, stop = false
const post = (type, data = {}) => self.postMessage({ type, ...data })

async function sha256(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(h, b => b.toString(16).padStart(2, '0')).join('')
}
async function openCache() { try { return await caches.open('unmix-models-v2') } catch { return null } } // private mode

async function fetchModel(m) {
  // a cached copy is used only if it is exactly the file this version expects
  const url = modelUrl(m), cache = await openCache()
  const hit = cache && await cache.match(url)
  if (hit) {
    post('status', { stage: 'model', progress: 1, cached: true })
    const bytes = new Uint8Array(await hit.arrayBuffer())
    if (bytes.length === m.bytes) return bytes
    await cache.delete(url) // damaged or from an older version: fetch it again
  }
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Couldn't download the model (${res.status})`)
  // read straight into one buffer of the known size: no second copy
  const bytes = new Uint8Array(m.bytes), reader = res.body.getReader()
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (got + value.length > m.bytes) throw new Error('The model download was the wrong size. Please try again.')
    bytes.set(value, got); got += value.length
    post('status', { stage: 'model', progress: got / m.bytes, loaded: got, total: m.bytes })
  }
  if (got !== m.bytes || (crypto.subtle && await sha256(bytes) !== m.sha256)) throw new Error('The model download was incomplete. Please check your connection and try again.')
  if (cache) { try { await cache.put(url, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } })) } catch { /* storage full */ } }
  return bytes
}

async function makeSession(bytes, wantGpu) {
  // Graph optimisation on the CPU path costs ~480 MB extra at load (it unpacks and copies the weights) and
  // gains no speed for this model, so it stays off there: one segment peaks at ~1.05 GB instead of ~1.34 GB.
  const base = { enableCpuMemArena: false, enableMemPattern: false }
  if (wantGpu && 'gpu' in navigator && ort.env.webgpu) {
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
  ;({ s: session, backend } = await makeSession(await fetchModel(model), false))
}

async function runSegment([l, r], spec, F, T) {
  if (!io || io.L !== L) {
    io = {
      L, mix: new ort.Tensor('float32', new Float32Array(2 * L), [1, 2, L]),
      spec: new ort.Tensor('float32', new Float32Array(4 * F * T), [1, 4, F, T]),
    }
  }
  io.mix.data.set(l); io.mix.data.set(r, L); io.spec.data.set(spec)
  // outputs are read from what run() returns. Handing run() our own output buffers to fill works in Chrome but
  // leaves them all zero in Safari/WebKit, which gave an empty music stem and identical voices and effects.
  const out = await session.run({ mix: io.mix, mix_spec: io.spec })
  return { stemsSpec: out.stems_spec.data, stemsWave: out.stems_wave.data }
}

// called by separate() for each segment: residual = mix − Σ stems, relative energy in dB.
// The model leaves about −30 dB (−8.5 dB at worst on short end pieces). Near 0 dB or NaN means the result is
// wrong: on WebGPU we switch to the CPU and redo the piece; on the CPU we redo it once and then stop with an
// error, rather than hand back stems that are empty or copies of each other (what Safari gave with reused
// output buffers, see runSegment).
async function validate(residualDb) {
  if (Number.isFinite(residualDb) && residualDb < -3) return true
  console.warn('segment failed the check', residualDb, backend)
  if (backend === 'webgpu') await switchToCpu()
  return false
}

self.onmessage = async ({ data }) => {
  if (data.type === 'stop') { stop = true; return }
  if (data.type !== 'separate') return
  stop = false
  try {
    const want = MODELS[data.model] || MODELS.s868
    if (session && model !== want) { try { await session.release() } catch { /* gone */ } session = null; io = null }
    if (!session) {
      await loadRuntime(data.gpu !== false, data.threads)
      let bytes = await fetchModel(want)
      post('status', { stage: 'init' })
      try { ({ s: session, backend } = await makeSession(bytes, want.kind !== 'bandit' && data.gpu !== false)) }
      catch (e) { (await openCache())?.delete(modelUrl(want)); throw e }
      bytes = null // the session holds its own copy
      model = want; L = want.L
    }
    post('status', { stage: 'separate', progress: 0, backend, threads: ort.env.wasm.numThreads, model: model.file })
    const t0 = performance.now()
    const onProgress = p => post('status', { stage: 'separate', progress: p, elapsed: (performance.now() - t0) / 1000, backend })
    let stems
    if (model.kind === 'bandit') {
      // pieces of T frames (T divisible by 4), one second of crossfade between pieces
      const T = Math.max(8, Math.round((data.frames || 260) / 4) * 4), BL = (T - 1) * 512
      const runCore = async (spec, frames) => {
        const out = await session.run({ spec: new ort.Tensor('float32', spec, [2, 1025, frames, 2]) })
        const m = out.masks.data
        let any = false; for (let i = 0; i < m.length; i += 997) if (m[i] !== 0) { any = true; break }
        if (!any) throw new Error('separation failed its check twice') // an all-empty answer is a broken run
        return m
      }
      const [sp, mu, fx] = await separateBandit(data.channels, runCore, { L: BL, step: Math.max(BL - 44100, BL >> 1), onProgress, shouldStop: () => stop })
      stems = [mu, fx, sp]
    } else {
      stems = await separate(data.channels, runSegment, { L, S: 3, overlap: data.overlap ?? 0.25, validate, shouldStop: () => stop, onProgress })
    }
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
    let message = String(e?.message || e)
    if (/failed its check/.test(message)) message = 'The split came out wrong on this device, so Unmix stopped instead of giving you bad files. Please try again, or try Fast quality.'
    post(e.message === 'stopped' ? 'stopped' : 'error', { message })
  }
}
