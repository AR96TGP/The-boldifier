import { encodeWav } from './wav.js'
import { makeResampler } from './dsp.js'
import { decodeFile, TooLong } from './decode.js'
import { zip } from './zip.js'

const RATE = 44100
const MAX_SECONDS = 8 * 60 // what a phone's memory comfortably holds for the split and the mixer
const STEMS = [
  { key: 'voices', label: 'Voices', color: 'var(--voices)', hex: '#ff7a8a', icon: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0M12 19v2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
  { key: 'music', label: 'Music', color: 'var(--music)', hex: '#a78bfa', icon: '<path d="M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' },
  { key: 'effects', label: 'Sound effects', color: 'var(--effects)', hex: '#34d3c5', icon: '<path d="M4 12h2l2-6 4 12 3-9 2 3h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
]
const PRESETS = {
  nomusic: { label: 'No music', g: { voices: 1, music: 0, effects: 1 } },
  original: { label: 'Original', g: { voices: 1, music: 1, effects: 1 } },
  voices: { label: 'Voices only', g: { voices: 1, music: 0, effects: 0 } },
  music: { label: 'Music only', g: { voices: 0, music: 1, effects: 0 } },
  effects: { label: 'Effects only', g: { voices: 0, music: 0, effects: 1 } },
}

const $ = s => document.querySelector(s)
const state = { file: null, channels: null, duration: 0, quality: 'fast', rate: 48000, buffers: null, gains: {}, muted: {}, solo: null, prepared: new Map(), base: 'audio' }
let worker = null, mixer = null, wakeLock = null

// ---------------------------------------------------------------- crash memory
// iOS closes a page that uses too much memory and reloads it with no message. The app writes where it is
// to localStorage as it goes, so the next launch can say what happened and switch to safe mode.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const crumbKey = 'unmix-progress', safeKey = 'unmix-safe-mode'
function crumb(stage, detail = '') { try { localStorage.setItem(crumbKey, JSON.stringify({ stage, detail, at: Date.now() })) } catch { /* storage off */ } }
function clearCrumb() { try { localStorage.removeItem(crumbKey) } catch { /* storage off */ } }
const STAGE_TEXT = { reading: 'reading the file', model: 'getting the AI model', init: 'starting the AI model', separate: 'separating the sound', finish: 'preparing the files' }
function safeLevel() { try { return Number(localStorage.getItem(safeKey) || 0) } catch { return 0 } }
;(() => {
  let last = null
  try { last = JSON.parse(localStorage.getItem(crumbKey) || 'null') } catch { /* bad value */ }
  if (!last) return
  clearCrumb()
  const level = Math.min(2, safeLevel() + 1)
  try { localStorage.setItem(safeKey, String(level)) } catch { /* storage off */ }
  window.__unmixCrash = { ...last, level }
  setTimeout(() => toast(`Last time Unmix closed while ${STAGE_TEXT[last.stage] || 'working'}${last.detail ? ' (' + last.detail + ')' : ''}. It now uses less memory${level > 1 ? ' and runs slower' : ''}.`, 9000), 600)
})()


// ---------------------------------------------------------------- helpers
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); window.scrollTo({ top: 0 }) }
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms) }
function fmtTime(s) { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}` }
function fmtLong(s) { s = Math.round(s); if (s < 60) return `${s} s`; const m = Math.floor(s / 60), r = s % 60; return r ? `${m} min ${r} s` : `${m} min` }
function fmtSize(b) { return b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB' }
function baseName(name) { return (name || 'audio').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'audio' }
const nextFrame = () => new Promise(r => setTimeout(r, 0))

if (navigator.audioSession) { try { navigator.audioSession.type = 'playback' } catch { /* older Safari */ } } // play even with the ringer switch off

async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen')
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null }
  } catch { /* not allowed */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && $('#work').classList.contains('active')) keepAwake(true) })

// ---------------------------------------------------------------- 1. choose + decode
let pickToken = 0
async function chooseFile(file) {
  if (!file) return
  const token = ++pickToken // a newer pick wins over a slower, older one
  state.file = file; state.base = baseName(file.name); state.channels = null
  $('#fileName').textContent = file.name
  $('#fileInfo').textContent = `${fmtSize(file.size)} · reading…`
  $('#splitBtn').disabled = true
  show('ready')
  crumb('reading', fmtSize(file.size))
  try {
    const { channels, duration } = await decodeFile(file, { maxSeconds: MAX_SECONDS, onProgress: p => { if (token === pickToken) $('#fileInfo').textContent = `${fmtSize(file.size)} · reading ${Math.round(p * 100)}%` } })
    if (token !== pickToken) return
    let peak = 0
    for (const c of channels) for (let i = 0; i < c.length; i += 7) peak = Math.max(peak, Math.abs(c[i]))
    if (!duration || peak < 1e-5) throw new Error('silent')
    state.channels = channels; state.duration = duration; clearCrumb()
    $('#fileInfo').textContent = `${fmtSize(file.size)} · ${fmtTime(duration)}`
    $('#splitBtn').disabled = false
  } catch (e) {
    if (token !== pickToken) return
    clearCrumb(); console.error(e)
    state.channels = null
    const msg = e instanceof TooLong ? `This clip is ${fmtTime(e.seconds)} long. Please use one of ${MAX_SECONDS / 60} minutes or less.`
      : e?.message === 'silent' ? 'This file has no sound to split'
      : e?.message === 'no-audio' ? 'This video has no sound track'
      : e?.message === 'too-big' ? 'This video is too large for your phone to read. Try a shorter clip.'
      : 'This file\'s sound couldn\'t be read. Try exporting it as MP4 or M4A.'
    $('#fileInfo').textContent = msg
    toast(msg, 4500)
  }
}

$('#file').addEventListener('change', e => { chooseFile(e.target.files[0]); e.target.value = '' })
const drop = $('#drop')
;['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over') }))
;['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')))
drop.addEventListener('drop', e => { e.preventDefault(); chooseFile(e.dataTransfer.files[0]) })
$('#changeBtn').addEventListener('click', () => { pickToken++; state.channels = null; state.file = null; show('pick') })

document.querySelectorAll('[data-quality]').forEach(b => b.addEventListener('click', () => {
  state.quality = b.dataset.quality
  document.querySelectorAll('[data-quality]').forEach(x => x.setAttribute('aria-checked', String(x === b)))
  $('#qualityHint').textContent = state.quality === 'best' ? 'Removes much more music, takes several times longer' : 'Faster, leaves more of the music'
}))
document.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => {
  state.rate = Number(b.dataset.rate); state.prepared.clear(); refreshExportButtons()
  document.querySelectorAll('[data-rate]').forEach(x => x.setAttribute('aria-checked', String(x === b)))
}))

;(async () => {
  try {
    caches.delete('unmix-models-v1') // the earlier, larger model
    const c = await caches.open('unmix-models-v2'), keys = await c.keys()
    if (keys.length) $('#firstRunNote').textContent = 'Runs fully on your phone. Your file is never uploaded.'
  } catch { /* no cache */ }
})()

// ---------------------------------------------------------------- 2. separate
function setStep(name, status) { const el = document.querySelector(`.step[data-step="${name}"]`); el.classList.remove('now', 'ok'); if (status) el.classList.add(status) }
function setProgress(p, label) {
  const pct = Math.round(p * 100)
  $('#pct').textContent = pct + '%'
  $('#ringFg').style.strokeDashoffset = String(326.7 * (1 - p))
  if (label) $('#stage').textContent = label
}

$('#splitBtn').addEventListener('click', async () => {
  unlockAudio()
  if (!state.channels && state.file) {
    $('#splitBtn').disabled = true
    try { state.channels = (await decodeFile(state.file, { maxSeconds: MAX_SECONDS })).channels } catch { toast('This file\'s sound couldn\'t be read'); return } finally { $('#splitBtn').disabled = false }
  }
  if (!state.channels) return
  show('work'); keepAwake(true)
  ;['model', 'read', 'separate', 'finish'].forEach(s => setStep(s, null))
  setStep('model', 'now'); setProgress(0, 'Getting the model'); $('#eta').textContent = ' '
  if (!worker) worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = onWorker
  worker.onerror = e => { console.error(e); fail('The app hit a problem starting up. Please reload and try again.') }
  // the decoded sound moves to the worker (no copy, to save memory); a retry reads the file again
  const send = state.channels
  state.channels = null
  const level = safeLevel()
  crumb('model')
  // Memory steps. iPhones: CPU only, 6.5 s pieces; after a crash, 4.3 s pieces on one core.
  // Elsewhere: 8.7 s pieces with the GPU if there is one, stepping down the same way after a crash.
  // Fast: CDX23. Best: BandIt Plus, which removes much more of the music but takes several times longer.
  // Phones and devices that ran out of memory before get shorter pieces.
  const best = state.quality === 'best'
  const model = best ? 'bandit' : IOS ? (level === 0 ? 's651' : 's434') : (['s868', 's651', 's434'][level] || 's434')
  const frames = IOS ? (level === 0 ? 260 : 132) : ([516, 260, 132][level] || 132)
  const threads = IOS ? (level === 0 ? 2 : 1) : (level === 0 ? 4 : level === 1 ? 2 : 1)
  worker.postMessage({ type: 'separate', channels: send, overlap: 0.25, frames, gpu: !IOS && level === 0, threads, model }, send.map(c => c.buffer))
})

$('#cancelBtn').addEventListener('click', () => {
  if (worker) { worker.terminate(); worker = null } // a hard stop frees the memory at once
  clearCrumb(); keepAwake(false); show('ready'); toast('Stopped')
})

function onWorker({ data }) {
  if (data.type === 'status') {
    crumb(data.stage, data.stage === 'separate' ? Math.round((data.progress || 0) * 100) + '%' : data.stage === 'model' && !data.cached ? Math.round((data.progress || 0) * 100) + '%' : '')
    if (data.stage === 'model') {
      setStep('model', 'now')
      setProgress(data.progress * 0.08, data.cached ? 'Loading the model' : `Downloading the model ${data.total ? Math.round(data.progress * 100) + '%' : ''}`)
      if (data.loaded) $('#eta').textContent = `${fmtSize(data.loaded)} of ${fmtSize(data.total)}`
    } else if (data.stage === 'init') {
      setStep('model', 'ok'); setStep('read', 'now'); setProgress(0.09, 'Warming up'); $('#eta').textContent = ' '
    } else if (data.stage === 'separate') {
      setStep('model', 'ok'); setStep('read', 'ok'); setStep('separate', 'now')
      const p = data.progress
      setProgress(0.1 + 0.85 * p, 'Separating')
      if (p > 0 && data.elapsed) {
        const left = data.elapsed * (1 - p) / p
        $('#eta').textContent = left > 3 ? `About ${fmtLong(left)} left` : 'Almost done'
      } else $('#eta').textContent = 'Working out how long this takes…'
    }
  } else if (data.type === 'note') toast(data.text)
  else if (data.type === 'done') finish(data)
  else if (data.type === 'error') fail(data.message)
}

function fail(message) {
  clearCrumb(); keepAwake(false); show('ready')
  const mem = /memory|alloc|out of bounds|RangeError/i.test(message)
  toast(mem ? 'Your phone ran low on memory. Try a shorter clip.' : 'Something went wrong: ' + message, 6000)
  if (worker) { worker.terminate(); worker = null }
}

async function finish({ stems, seconds, backend }) {
  setStep('separate', 'ok'); setStep('finish', 'now'); setProgress(0.97, 'Preparing files'); crumb('finish'); await nextFrame()
  const ctx = getCtx(), N = stems.voices[0].length
  state.buffers = {}
  for (const s of STEMS) {
    // a single NaN or Infinity makes Safari mute all audio output, so clean the samples first
    for (const c of stems[s.key]) for (let i = 0; i < c.length; i++) if (!Number.isFinite(c[i])) c[i] = 0
    const b = ctx.createBuffer(2, N, RATE); b.copyToChannel(stems[s.key][0], 0); b.copyToChannel(stems[s.key][1], 1)
    state.buffers[s.key] = b; stems[s.key] = null // let each array go as soon as it is copied
  }
  state.prepared.clear()
  setStep('finish', 'ok'); setProgress(1, 'Done'); keepAwake(false); clearCrumb()
  $('#doneInfo').textContent = `${fmtTime(state.duration)} of sound split in ${fmtLong(seconds)}${backend === 'webgpu' ? ' using your phone\'s graphics chip' : ''}`
  buildResults()
  show('done')
}

// ---------------------------------------------------------------- 3. mixer
let audioCtx = null
function getCtx() {
  if (!audioCtx || audioCtx.state === 'closed') { const C = window.AudioContext || window.webkitAudioContext; audioCtx = new C({ latencyHint: 'playback' }) }
  return audioCtx
}
// iOS only lets sound start from a tap. Called from the Split tap: wake the audio context and play one silent
// sample, so the results can play later even though the split itself finishes outside a tap.
function unlockAudio() {
  try {
    const ctx = getCtx(); ctx.resume()
    const src = ctx.createBufferSource(); src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); src.connect(ctx.destination); src.start()
  } catch { /* no audio: the export still works */ }
}
// iOS can leave the context 'suspended' or 'interrupted' after a long split or a trip to another app, and
// resume() may then never finish. Wait briefly; if it is still not running, replace the context.
async function readyCtx() {
  let ctx = getCtx()
  if (ctx.state !== 'running') {
    await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))])
    if (ctx.state !== 'running') {
      try { ctx.close() } catch { /* gone */ }
      audioCtx = null; ctx = getCtx(); ctx.resume().catch(() => {})
    }
  }
  return ctx
}

class Mixer {
  constructor(buffers) {
    this.buffers = buffers; this.offset = 0; this.playing = false; this.sources = []; this.token = 0
    this.duration = buffers.voices.duration
    this.levels = {}
    this.attach(getCtx())
  }
  attach(ctx) {
    if (this.gains) for (const g of Object.values(this.gains)) { try { g.disconnect() } catch { /* gone */ } }
    this.ctx = ctx; this.gains = {}
    for (const s of STEMS) { const g = ctx.createGain(); g.gain.value = this.levels[s.key] ?? 1; g.connect(ctx.destination); this.gains[s.key] = g }
  }
  get time() { return this.playing ? Math.max(0, Math.min(this.duration, this.ctx.currentTime - this.t0)) : this.offset }
  play() {
    if (this.playing) return
    if (this.offset >= this.duration - 0.05) this.offset = 0
    this.playing = true
    const token = ++this.token
    // a context that iOS interrupted or closed is replaced here, inside the tap, where iOS allows a new one to start
    if (this.ctx.state === 'interrupted' || this.ctx.state === 'closed' || this.ctx !== getCtx()) {
      if (this.ctx.state === 'interrupted') { try { this.ctx.close() } catch { /* gone */ } audioCtx = null }
      this.attach(getCtx())
    }
    // start right away inside the tap (iOS wants that), then make sure the context really runs
    this.start()
    readyCtx().then(ctx => {
      if (token !== this.token || !this.playing) return
      if (ctx !== this.ctx) { this.halt(); this.attach(ctx); this.start() }
    })
  }
  start() {
    const when = this.ctx.currentTime + 0.03
    this.sources = STEMS.map(s => { const src = this.ctx.createBufferSource(); src.buffer = this.buffers[s.key]; src.connect(this.gains[s.key]); src.start(when, this.offset); return src })
    this.sources[0].onended = () => { if (this.playing && this.time >= this.duration - 0.1) { this.stop(); this.offset = 0; onPlayState() } }
    this.t0 = when - this.offset
    try { this.ctx.resume() } catch { /* fine */ }
  }
  halt() { for (const s of this.sources) { s.onended = null; try { s.stop() } catch { /* already */ } s.disconnect() } this.sources = [] }
  stop() {
    if (!this.playing) return
    this.offset = this.time; this.playing = false; this.token++
    this.halt()
  }
  seek(t) { const was = this.playing; this.stop(); this.offset = Math.max(0, Math.min(t, this.duration)); if (was) this.play() }
  setGain(key, v) { this.levels[key] = v; this.gains[key].gain.setTargetAtTime(v, this.ctx.currentTime, 0.015) }
  dispose() { this.stop(); for (const g of Object.values(this.gains)) g.disconnect() }
}

function effectiveGains() {
  const g = {}
  for (const s of STEMS) g[s.key] = state.solo ? (state.solo === s.key ? state.gains[s.key] : 0) : state.muted[s.key] ? 0 : state.gains[s.key]
  return g
}
function applyGains() {
  const g = effectiveGains()
  for (const s of STEMS) {
    mixer?.setGain(s.key, g[s.key])
    const card = document.querySelector(`.stem[data-key="${s.key}"]`)
    if (!card) continue
    card.classList.toggle('muted', g[s.key] === 0)
    card.querySelector('.vol').textContent = Math.round(state.gains[s.key] * 100) + '%'
    const r = card.querySelector('input[type=range]'); r.value = String(Math.round(state.gains[s.key] * 100)); paintRange(r)
    card.querySelector('[data-act=mute]').classList.toggle('on', !!state.muted[s.key])
    card.querySelector('[data-act=solo]').classList.toggle('on', state.solo === s.key)
  }
  // which preset (if any) matches
  let match = null
  for (const [k, p] of Object.entries(PRESETS)) if (STEMS.every(s => Math.abs(g[s.key] - p.g[s.key]) < 1e-6)) { match = k; break }
  document.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('on', b.dataset.preset === match))
  $('#mixLabel').textContent = match ? PRESETS[match].label : 'Your custom mix'
  refreshExportButtons()
}
function paintRange(r) { const p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--p', p + '%') }

function drawWave(canvas, buf, color, progress = 0) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3), w = canvas.clientWidth || 300, h = canvas.clientHeight || 34
  if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr) }
  const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h)
  if (!canvas._peaks) {
    const bars = Math.max(40, Math.floor(w / 3)), a = buf.getChannelData(0), b = buf.getChannelData(1), step = Math.floor(a.length / bars) || 1
    const peaks = new Float32Array(bars)
    for (let i = 0; i < bars; i++) { let m = 0; for (let j = i * step, e = Math.min(a.length, j + step); j < e; j += 4) { const v = Math.abs(a[j]) + Math.abs(b[j]); if (v > m) m = v } peaks[i] = m / 2 }
    const top = Math.max(...peaks, 1e-4); canvas._peaks = peaks.map(p => Math.sqrt(p / top))
  }
  const peaks = canvas._peaks, bw = w / peaks.length
  for (let i = 0; i < peaks.length; i++) {
    const ph = Math.max(2, peaks[i] * (h - 4))
    g.fillStyle = color; g.globalAlpha = i / peaks.length < progress ? 1 : 0.32
    g.fillRect(i * bw + 0.5, (h - ph) / 2, Math.max(1, bw - 1.2), ph)
  }
}

function buildResults() {
  mixer?.dispose()
  mixer = new Mixer(state.buffers)
  state.gains = { voices: 1, music: 0, effects: 1 }; state.muted = {}; state.solo = null
  const wrap = $('#stems'); wrap.innerHTML = ''
  for (const s of STEMS) {
    const card = document.createElement('div')
    card.className = 'card stem'; card.dataset.key = s.key; card.style.setProperty('--c', s.color)
    card.innerHTML = `
      <div class="swatch" style="background:color-mix(in srgb, ${s.hex} 22%, transparent);color:${s.hex}"><svg viewBox="0 0 24 24">${s.icon}</svg></div>
      <div class="name">${s.label} <span class="vol">100%</span></div>
      <div class="actions">
        <button type="button" data-act="mute" aria-label="Mute ${s.label}">M</button>
        <button type="button" data-act="solo" aria-label="Solo ${s.label}">S</button>
        <button type="button" data-act="dl" aria-label="Download ${s.label}"><svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <input type="range" min="0" max="150" value="100" aria-label="${s.label} volume">
      <canvas></canvas>`
    wrap.appendChild(card)
    const range = card.querySelector('input')
    range.addEventListener('input', () => { state.gains[s.key] = range.value / 100; if (range.value > 0) state.muted[s.key] = false; applyGains() })
    card.querySelector('[data-act=mute]').addEventListener('click', () => { state.muted[s.key] = !state.muted[s.key]; if (!state.muted[s.key] && state.gains[s.key] === 0) state.gains[s.key] = 1; if (state.solo === s.key) state.solo = null; applyGains() })
    card.querySelector('[data-act=solo]').addEventListener('click', () => { state.solo = state.solo === s.key ? null : s.key; if (state.solo && state.gains[s.key] === 0) { state.gains[s.key] = 1; state.muted[s.key] = false } applyGains() })
    card.querySelector('[data-act=dl]').addEventListener('click', ev => exportClick(ev.currentTarget, `stem:${s.key}`))
  }
  requestAnimationFrame(() => { drawAllWaves(0); applyGains() })
  $('#tDur').textContent = fmtTime(mixer.duration); $('#tNow').textContent = '0:00'
  const seek = $('#seek'); seek.value = '0'; paintRange(seek)
  onPlayState()
}
function drawAllWaves(progress) { for (const s of STEMS) { const c = document.querySelector(`.stem[data-key="${s.key}"] canvas`); if (c) drawWave(c, state.buffers[s.key], s.hex, progress) } }

document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
  const p = PRESETS[b.dataset.preset]; state.gains = { ...p.g }; state.muted = {}; state.solo = null; applyGains()
}))

function onPlayState() {
  const playing = mixer?.playing
  $('#playIcon').innerHTML = playing ? '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>' : '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'
  $('#playBtn').setAttribute('aria-label', playing ? 'Pause' : 'Play')
  if (playing) tick()
}
let dragging = false
function tick() {
  if (!mixer?.playing) { updateTime(); return }
  updateTime(); requestAnimationFrame(tick)
}
function updateTime() {
  if (!mixer) return
  const t = mixer.time, p = mixer.duration ? t / mixer.duration : 0
  $('#tNow').textContent = fmtTime(t)
  if (!dragging) { const s = $('#seek'); s.value = String(Math.round(p * 1000)); paintRange(s) }
  drawAllWaves(p)
}
$('#playBtn').addEventListener('click', () => { if (!mixer) return; mixer.playing ? mixer.stop() : mixer.play(); onPlayState() })
const seekEl = $('#seek')
seekEl.addEventListener('input', () => { dragging = true; paintRange(seekEl); $('#tNow').textContent = fmtTime(seekEl.value / 1000 * mixer.duration) })
seekEl.addEventListener('change', () => { dragging = false; mixer.seek(seekEl.value / 1000 * mixer.duration); updateTime(); onPlayState() })
window.addEventListener('resize', () => { document.querySelectorAll('.stem canvas').forEach(c => { c._peaks = null }); if (state.buffers) drawAllWaves(mixer?.duration ? mixer.time / mixer.duration : 0) })

// ---------------------------------------------------------------- 4. export
function mixName(key) {
  if (key.startsWith('stem:')) return STEMS.find(s => s.key === key.slice(5)).label
  const g = effectiveGains()
  for (const p of Object.values(PRESETS)) if (STEMS.every(s => Math.abs(g[s.key] - p.g[s.key]) < 1e-6)) return p.label
  return 'Custom mix'
}
function gainsFor(key) {
  if (key.startsWith('stem:')) { const k = key.slice(5); return Object.fromEntries(STEMS.map(s => [s.key, s.key === k ? 1 : 0])) }
  return effectiveGains()
}
function mixKey(key) { return key === 'mix' ? 'mix:' + JSON.stringify(effectiveGains()) + ':' + state.rate : key + ':' + state.rate }

// mix the stems with gains, resample 44.1k → chosen rate, encode 16-bit WAV
async function renderWav(gains, onProgress) {
  const N = state.buffers.voices.length, out = []
  const rs = state.rate === RATE ? null : makeResampler(RATE, state.rate)
  for (let c = 0; c < 2; c++) {
    const x = new Float32Array(N)
    for (const s of STEMS) { const gv = gains[s.key]; if (!gv) continue; const d = state.buffers[s.key].getChannelData(c); for (let i = 0; i < N; i++) x[i] += gv * d[i] }
    if (!rs) { out.push(x); continue }
    const y = new Float32Array(rs.outLength(N)), block = 48000
    for (let a = 0; a < y.length; a += block) { rs.process(x, y, a, Math.min(y.length, a + block)); onProgress?.((c + a / y.length) / 2); await nextFrame() }
    out.push(y)
  }
  // keep levels exactly as mixed (stems must line up with each other in an editor); only peaks above
  // 0.9 are rounded off smoothly, y = t + (1 − t)·tanh((|x| − t)/(1 − t)), so nothing hard-clips
  const t = 0.9
  for (const ch of out) for (let i = 0; i < ch.length; i++) { const a = Math.abs(ch[i]); if (a > t) ch[i] = Math.sign(ch[i]) * (t + (1 - t) * Math.tanh((a - t) / (1 - t))) }
  return encodeWav(out, state.rate)
}

function saveBlob(blob, name) {
  const file = new File([blob], name, { type: blob.type })
  const touch = matchMedia('(pointer: coarse)').matches
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') anchorSave(blob, name) })
  } else anchorSave(blob, name)
}
function anchorSave(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

// Two-tap export on phones: the first tap prepares the file, the second saves it (iOS only lets a tap open the share sheet).
async function exportClick(btn, key) {
  const id = mixKey(key), ready = state.prepared.get(id)
  if (ready) { saveBlob(ready.blob, ready.name); return }
  if (btn.dataset.busy) return
  btn.dataset.busy = '1'; btn.disabled = true
  const label = btn.querySelector('span'), old = label ? label.textContent : null
  try {
    let blob, name
    if (key === 'zip') {
      const files = []
      const parts = [['stem:voices', 'Voices'], ['stem:music', 'Music'], ['stem:effects', 'Sound effects'], ['nomusic', 'No music']]
      for (let i = 0; i < parts.length; i++) {
        if (label) label.textContent = `Preparing ${i + 1} of ${parts.length}…`
        const [k, n] = parts[i]
        const g = k === 'nomusic' ? PRESETS.nomusic.g : gainsFor(k)
        files.push({ name: `${state.base} - ${n}.wav`, data: await renderWav(g) })
      }
      blob = zip(files); name = `${state.base} - stems.zip`
    } else {
      if (label) label.textContent = 'Preparing…'
      const data = await renderWav(gainsFor(key), p => { if (label) label.textContent = `Preparing ${Math.round(p * 100)}%` })
      blob = new Blob([data], { type: 'audio/wav' }); name = `${state.base} - ${mixName(key)}.wav`
    }
    state.prepared.set(id, { blob, name })
    const touch = matchMedia('(pointer: coarse)').matches
    if (touch && navigator.canShare) {
      btn.classList.add('ready')
      if (label) label.textContent = 'Ready: tap to save'
      toast('Ready. Tap again to save it')
    } else { saveBlob(blob, name); if (label) label.textContent = old }
  } catch (e) {
    console.error(e); toast('Couldn\'t prepare the file: ' + (e?.message || e), 5000)
    if (label) label.textContent = old
  } finally { delete btn.dataset.busy; btn.disabled = false; refreshExportButtons() }
}
function refreshExportButtons() {
  for (const [sel, key, text] of [['#dlMix', 'mix', 'Download this mix'], ['#dlZip', 'zip', 'Download all stems']]) {
    const b = $(sel); if (!b || b.dataset.busy) continue
    const ready = state.prepared.has(mixKey(key))
    b.classList.toggle('ready', ready); b.querySelector('span').textContent = ready ? 'Ready: tap to save' : text
  }
  document.querySelectorAll('.stem [data-act=dl]').forEach(b => b.classList.toggle('on', state.prepared.has(mixKey('stem:' + b.closest('.stem').dataset.key))))
}
$('#dlMix').addEventListener('click', e => exportClick(e.currentTarget, 'mix'))
$('#dlZip').addEventListener('click', e => exportClick(e.currentTarget, 'zip'))
$('#newBtn').addEventListener('click', () => {
  mixer?.dispose(); mixer = null; state.buffers = null; state.file = null; state.prepared.clear(); $('#stems').innerHTML = ''
  show('pick')
})

// ---------------------------------------------------------------- about
$('#aboutBtn').addEventListener('click', () => { $('#about').hidden = false })
$('#aboutClose').addEventListener('click', () => { $('#about').hidden = true })
$('#about').addEventListener('click', e => { if (e.target.id === 'about') $('#about').hidden = true })

// test hook (used by the automated browser tests only)
window.__unmix = { state, chooseFile, get mixer() { return mixer } }
