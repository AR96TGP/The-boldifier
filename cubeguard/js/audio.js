// Web Audio: short sounds + two looping lo-fi tracks with crossfade.
const SFX = ['place', 'erase', 'tap', 'drop', 'rotate', 'raid', 'hit', 'break', 'smash', 'shack', 'tick', 'win', 'lose', 'spawn'];
const MUSIC = ['music_build', 'music_raid'];

let ctx = null, master = null, sfxBus = null, musicBus = null;
const buffers = {};
let muted = false;
let current = null; // { name, src, gain }
let wantMusic = null;
const lastPlay = {};

export function initAudio(isMuted) {
  muted = !!isMuted;
  const unlock = () => {
    ensure();
    if (ctx && ctx.state !== 'running') ctx.resume();
  };
  window.addEventListener('touchend', unlock, { passive: true });
  window.addEventListener('pointerup', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
}

function ensure() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.42; musicBus.connect(master);
  for (const n of [...SFX, ...MUSIC]) load(n);
}

async function load(name) {
  try {
    const res = await fetch('audio/' + name + '.mp3');
    const arr = await res.arrayBuffer();
    buffers[name] = await new Promise((ok, bad) => ctx.decodeAudioData(arr, ok, bad));
    if (wantMusic === name && (!current || current.name !== name)) music(name);
  } catch (e) { /* missing file: stay silent */ }
}

export function sfx(name, { vol = 1, rate = 1, gap = 0.04 } = {}) {
  if (!ctx || !buffers[name] || muted) return;
  const now = ctx.currentTime;
  if (lastPlay[name] && now - lastPlay[name] < gap) return;
  lastPlay[name] = now;
  const src = ctx.createBufferSource();
  src.buffer = buffers[name];
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(g); g.connect(sfxBus);
  src.start();
}

export function music(name) {
  wantMusic = name;
  if (!ctx) return;
  if (current && current.name === name) return;
  const t = ctx.currentTime;
  if (current) {
    const old = current;
    old.gain.gain.cancelScheduledValues(t);
    old.gain.gain.setValueAtTime(old.gain.gain.value, t);
    old.gain.gain.linearRampToValueAtTime(0, t + 1.2);
    old.src.stop(t + 1.3);
    current = null;
  }
  if (!name || !buffers[name]) return;
  const src = ctx.createBufferSource();
  src.buffer = buffers[name];
  src.loop = true;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 1.5);
  src.connect(g); g.connect(musicBus);
  src.start(t);
  current = { name, src, gain: g };
}

export function setMuted(m) {
  muted = !!m;
  if (master) master.gain.value = muted ? 0 : 1;
}
export function isMuted() { return muted; }
