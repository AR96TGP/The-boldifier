// TOUGH GUY — mobile side-scrolling brawler roguelite (three.js)
import * as THREE from './lib/three.module.min.js';

const $ = s => document.querySelector(s);
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sgn = v => (v < 0 ? -1 : 1);

// ---------------------------------------------------------------- world constants
const VH = 400;            // logical screen height in world units (1 unit = 1 art pixel)
let VW = 640;              // logical screen width (follows the phone's aspect)
const LANE_MIN = 16, LANE_MAX = 104;
const GROUND = 60;          // the floor starts this high: the strip below is foreground where the thumb buttons sit  // walkable depth band (screen y of the feet)
const G = 950;             // gravity

// ---------------------------------------------------------------- animation data
// looping animations: [frames, fps]
const LOOPS = {
  hero: {
    idle: [['idle0', 'idle1', 'idle2', 'idle3', 'idle4', 'idle5'], 3.2],
    walk: [['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5'], 10],
    spin: [['spin0', 'spin1', 'spin2', 'spin3', 'spin4', 'spin5'], 18],
    pipe_idle: [['pipe_idle0', 'pipe_idle1'], 1.5], pipe_walk: [['pipe_walk0', 'pipe_walk1', 'pipe_walk2', 'pipe_walk3'], 8],
    machete_idle: [['machete_idle0', 'machete_idle1'], 1.2], machete_walk: [['machete_walk0', 'machete_walk1', 'machete_walk2', 'machete_walk3'], 8],
    shotgun_idle: [['shotgun_idle0', 'shotgun_idle1'], 1.2], shotgun_walk: [['shotgun_walk0', 'shotgun_walk1', 'shotgun_walk2', 'shotgun_walk3'], 8],
  },
  gorilla: {
    idle: [['idle0', 'idle1', 'idle2', 'idle1'], 4],
    walk: [['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5'], 8],
    fly: [['fly0', 'fly1'], 7],
  },
  boss: {
    idle: [['idle0', 'idle1'], 1.4],
    walk: [['walk0', 'walk1', 'walk2', 'walk3'], 6],
    fly: [['hurt'], 1],
  },
  monkey: {
    run: [['run0', 'run1', 'run2', 'run3', 'run4', 'run5'], 15],
    leap: [['leap0', 'leap1'], 10],
  },
};
// timed moves: frames with durations, the moment the hit lands, and its stats
const MOVES = {
  jab: { f: [['jab0', 0.06], ['jab1', 0.14]], hit: 0.06, dmg: 14, range: 54, kx: 90 },
  cross: { f: [['cross0', 0.06], ['cross1', 0.15]], hit: 0.06, dmg: 16, range: 56, kx: 120 },
  upper: { f: [['upper0', 0.09], ['upper1', 0.25]], hit: 0.09, dmg: 24, range: 50, kx: 300, ky: 340, teeth: true },
  kick: { f: [['kick0', 0.09], ['kick1', 0.18], ['kick2', 0.1]], hit: 0.09, dmg: 24, range: 64, kx: 300, ky: 230, kick: true },
  throw: { f: [['throw0', 0.08], ['throw1', 0.08], ['throw2', 0.14]], hit: 0.08, lid: true },
  pipe_a: { f: [['pipe_atk0', 0.1], ['pipe_atk1', 0.05], ['pipe_atk2', 0.15], ['pipe_atk3', 0.07]], hit: 0.15, dmg: 27, range: 70, kx: 260, ky: 280, weapon: true },
  pipe_b: { f: [['pipe_atk3', 0.05], ['pipe_atk4', 0.15], ['pipe_atk5', 0.12]], hit: 0.05, dmg: 22, range: 76, kx: 340, ky: 140, weapon: true },
  machete_a: { f: [['machete_atk0', 0.08], ['machete_atk1', 0.07], ['machete_atk2', 0.15]], hit: 0.08, dmg: 33, range: 70, kx: 240, ky: 220, gib: 0.3, weapon: true },
  machete_b: { f: [['machete_atk3', 0.07], ['machete_atk4', 0.15], ['machete_atk5', 0.1]], hit: 0.07, dmg: 30, range: 80, kx: 280, ky: 160, gib: 0.3, weapon: true },
  shotgun: { f: [['shotgun_atk0', 0.05], ['shotgun_atk1', 0.08], ['shotgun_atk2', 0.12], ['shotgun_atk3', 0.12], ['shotgun_atk4', 0.1], ['shotgun_atk5', 0.08]], hit: 0.05, shot: true },
  hurt: { f: [['hurt0', 0.12], ['hurt1', 0.2]] },
  g_slash: { f: [['atk1', 0.12], ['atk2', 0.26]], hit: 0.02 },
};
for (const m of Object.values(MOVES)) m.dur = m.f.reduce((s, x) => s + x[1], 0);
function moveFrame(m, t) { for (const [n, d] of m.f) { if (t < d) return n; t -= d; } return m.f[m.f.length - 1][0]; }

// ---------------------------------------------------------------- assets
let SPR = {};
const tex = {}, urls = {}, SND = {};
const UI_NAMES = ['btn_punch', 'btn_kick', 'btn_lid', 'btn_block', 'btn_rage', 'btn_pause', 'hud_portrait', 'hud_bar', 'hud_bottle', 'plate_red', 'plate_dark', 'cap', 'panel', 'card'];
const SFX_NAMES = ['punch1', 'punch2', 'punch3', 'splat1', 'splat2', 'boom', 'shot', 'clang', 'whoosh1', 'whoosh2', 'burp', 'grunt1', 'grunt2', 'monkey', 'roar', 'pickup', 'gameover', 'fuse', 'slash', 'click', 'clear'];
const MUSIC_NAMES = ['music_title', 'music_level', 'music_boss'];

async function fetchBytes(path, onBytes) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + ' ' + r.status);
  if (!r.body) { const b = await r.arrayBuffer(); onBytes(b.byteLength); return b; }
  const reader = r.body.getReader(); const parts = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out.buffer;
}

async function loadAssets() {
  const [anims, items] = await Promise.all(['assets2/anims.json', 'assets/sprites.json'].map(u => fetch(u).then(r => r.json())));
  for (const k in items) if (k.startsWith('items_')) SPR[k] = items[k];
  Object.assign(SPR, anims);
  const imgs = [
    ...Object.keys(anims).map(n => ['assets2/' + n, n]),
    ...Object.keys(SPR).filter(k => k.startsWith('items_')).map(n => ['assets/' + n, n]),
    ['assets/bg_jungle', 'bg_jungle'], ['assets/floor_jungle', 'floor_jungle'], ['assets/logo', 'logo'],
    ...UI_NAMES.map(n => ['assets2/' + n, n]),
  ];
  const audio = [...SFX_NAMES, ...MUSIC_NAMES];
  const total = imgs.length + audio.length;
  let done = 0, bytes = 0;
  const bar = $('#loading .bar i'), txt = $('#loadTxt');
  const tick = () => { bar.style.transform = `scaleX(${++done / total})`; };
  const onBytes = b => { bytes += b; txt.textContent = `Finding his shoes... ${(bytes / 1048576).toFixed(1)} MB`; };
  const jobs = imgs.map(async ([path, n]) => {
    const buf = await fetchBytes(path + '.png', onBytes);
    const url = URL.createObjectURL(new Blob([buf], { type: 'image/png' }));
    const img = new Image(); img.src = url; await img.decode();
    urls[n] = url;
    if (!UI_NAMES.includes(n) && n !== 'logo') {
      const t = new THREE.Texture(img);
      t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      tex[n] = t;
    }
    tick();
  });
  makeAudio();
  for (const n of audio) jobs.push((async () => {
    const buf = await fetchBytes('audio/' + n + '.mp3', onBytes);
    try { if (AU.ctx) SND[n] = await AU.ctx.decodeAudioData(buf); } catch (e) { console.warn('audio', n, e); }
    tick();
  })());
  await Promise.all(jobs);
}

// ---------------------------------------------------------------- save data (meta progression)
const SAVE_KEY = 'toughguy.save.v1';
let save = { caps: 0, best: 0, runs: 0, music: true, sfx: true, up: { hp: 0, dmg: 0, lid: 0, rage: 0 }, unlock: { machete: false, shotgun: false } };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = { ...save, ...s, up: { ...save.up, ...s.up }, unlock: { ...save.unlock, ...s.unlock } }; } catch (e) { /* storage unavailable */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };

const UPGRADES = [
  { id: 'hp', name: 'Thicker Coat', desc: '+15 max health. Mostly newspaper.', base: 20, max: 5 },
  { id: 'dmg', name: 'Dirty Knuckles', desc: '+12% damage. Never washed.', base: 25, max: 5 },
  { id: 'lid', name: 'Lid Mastery', desc: '+20% trash lid damage.', base: 20, max: 5 },
  { id: 'rage', name: 'Hangover', desc: 'Start each corridor with +15% rage.', base: 30, max: 4 },
];
const UNLOCKS = [
  { id: 'machete', name: 'Machete drops', desc: 'Gorillas start dropping machetes. Messy.', cost: 40 },
  { id: 'shotgun', name: 'Shotgun drops', desc: 'Sawed-off shotguns in the loot. Very messy.', cost: 80 },
];

const PERKS = [
  { id: 'str', name: 'Hobo Strength', desc: '+25% damage. Fueled by spite and expired yogurt.', max: 5 },
  { id: 'rabies', name: 'Rabies', desc: 'Every melee hit heals you a little. Do not ask how.', max: 3 },
  { id: 'lid', name: 'Frisbee Golf Pro', desc: 'Lid hits 60% harder and flies 40% further.', max: 3 },
  { id: 'liver', name: 'Iron Liver', desc: 'Beer heals 25 health as well as filling rage.', max: 1 },
  { id: 'stench', name: 'Stench Aura', desc: 'Enemies standing near you rot slowly. You smell amazing.', max: 3 },
  { id: 'boom', name: 'Explosive Personality', desc: '30% of corpses explode. Nobody knows why.', max: 1 },
  { id: 'lives', name: 'Nine Lives', desc: 'Survive one death per run at half health. Ate a cat once.', max: 1 },
  { id: 'diver', name: 'Dumpster Diver', desc: 'Enemies drop loot twice as often.', max: 2 },
  { id: 'tetanus', name: 'Tetanus', desc: 'Weapons last twice as long and hit 30% harder.', max: 2 },
  { id: 'toes', name: 'Steel Toes', desc: 'Kicks deal +50% and send people into orbit.', max: 3 },
  { id: 'skin', name: 'Thick Skin', desc: '+25 max health and a full heal. Scabs count as armor.', max: 4 },
  { id: 'road', name: 'Road Rage', desc: 'Rage fills 50% faster.', max: 3 },
  { id: 'bowl', name: 'Human Bowling', desc: 'Flying bodies hit others three times as hard.', max: 1 },
];

// ---------------------------------------------------------------- three.js setup
const canvas = $('#view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) {
  $('#loadTxt').textContent = 'This browser could not start WebGL graphics. Try Chrome or Safari, or turn on hardware acceleration.';
  throw e;
}
renderer.setPixelRatio(1);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0907);
const camera = new THREE.OrthographicCamera(0, VW, VH, 0, -10, 10);
camera.position.z = 5;

let bg, floor, shade, decal, dctx, dtex, decalDirty = false;
function resize() {
  const a = innerWidth / innerHeight;
  VW = Math.round(clamp(VH * a, 500, 900));
  camera.right = VW; camera.updateProjectionMatrix();
  renderer.setSize(VW, VH, false);
  if (bg) layoutBackdrop();
}
addEventListener('resize', resize);

const spriteGeo = new THREE.PlaneGeometry(1, 1);

function layoutBackdrop() {
  bg.scale.set(VW, 280, 1); bg.material.map.repeat.set(VW / bg.userData.w, 1);
  const fh = GROUND + 124, t = floor.material.map;
  floor.scale.set(VW, fh, 1); t.repeat.set(VW / floor.userData.w, fh / 124); t.offset.y = 1 - fh / 124;
  shade.scale.set(VW, GROUND + 30, 1);
}
function buildBackdrop() {
  const mk = (t, ro) => {
    t.wrapS = THREE.MirroredRepeatWrapping;
    const m = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: t, depthTest: false, depthWrite: false }));
    m.renderOrder = ro; m.userData.w = t.image.width; scene.add(m); return m;
  };
  bg = mk(tex.bg_jungle, 0); floor = mk(tex.floor_jungle, 1);
  tex.floor_jungle.wrapT = THREE.MirroredRepeatWrapping;
  // darker foreground strip under the play lane
  const c = document.createElement('canvas'); c.width = 1; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(8,5,4,0)'); gr.addColorStop(1, 'rgba(8,5,4,.72)');
  g.fillStyle = gr; g.fillRect(0, 0, 1, 64);
  shade = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false }));
  shade.renderOrder = 2.5; scene.add(shade);
  layoutBackdrop();
}

// persistent gore painted on the floor
function resetDecals(len) {
  if (decal) { scene.remove(decal); dtex.dispose(); }
  const c = document.createElement('canvas'); c.width = Math.ceil(len); c.height = 124;
  dctx = c.getContext('2d');
  dtex = new THREE.CanvasTexture(c); dtex.magFilter = dtex.minFilter = THREE.NearestFilter; dtex.generateMipmaps = false; dtex.colorSpace = THREE.SRGBColorSpace;
  decal = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: dtex, transparent: true, depthTest: false, depthWrite: false }));
  decal.scale.set(c.width, 124, 1); decal.position.set(c.width / 2, 62 + GROUND, 0); decal.renderOrder = 2;
  scene.add(decal);
}
const BLOODS = ['#5e0909', '#7a0c0c', '#951414', '#a91b1b'];
function stamp(x, z, r, cols = BLOODS, n) {
  if (!dctx) return;
  const cy = 124 - z; n = n || Math.ceil(r * r * 0.5 + 2);
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI * 2), d = Math.sqrt(Math.random()) * r, s = 1 + ((Math.random() * 3) | 0);
    dctx.fillStyle = pick(cols);
    dctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.42), s, s);
  }
  decalDirty = true;
}

const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 8; const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(16, 4, 15, 3.5, 0, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; return t;
})();
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthTest: false, depthWrite: false });

// ---------------------------------------------------------------- particles
const C = h => new THREE.Color(h);
const PAL = {
  blood: [0x7a0c0c, 0x9a1212, 0xb81c1c, 0xd42a2a].map(C),
  gorilla: [0x241a15, 0x33251d, 0x4d5a2a, 0x5e6b33, 0x8a0f0f, 0xb81c1c, 0xe6dccb].map(C),
  monkey: [0xc7954d, 0xa97636, 0x4c5a2a, 0xb81c1c, 0xe6dccb].map(C),
  fire: [0xfff1a8, 0xffc94a, 0xff8a1f, 0xe0431a].map(C),
  smoke: [0x3a3330, 0x554c46, 0x6e645c].map(C),
  teeth: [0xfffbe8, 0xf1e9cf].map(C),
  beer: [0xe3a82b, 0xf6d36b, 0xfff6d0].map(C),
  stink: [0x8fbf3a, 0x6f9a2a, 0xb6d85a].map(C),
  spark: [0xffffff, 0xfff1a8].map(C),
};
class Parts {
  constructor(size, max) {
    this.max = max; this.n = 0;
    const f = () => new Float32Array(max);
    Object.assign(this, { x: f(), z: f(), y: f(), vx: f(), vz: f(), vy: f(), life: f(), type: new Uint8Array(max) });
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.ca = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('color', this.ca); this.g = g;
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 3000; scene.add(this.pts);
  }
  add(x, z, y, vx, vz, vy, life, type, c) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.x[i] = x; this.z[i] = z; this.y[i] = y; this.vx[i] = vx; this.vz[i] = vz; this.vy[i] = vy; this.life[i] = life; this.type[i] = type;
    this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
  }
  kill(i) {
    const j = --this.n;
    for (const k of ['x', 'z', 'y', 'vx', 'vz', 'vy', 'life', 'type']) this[k][i] = this[k][j];
    this.col[i * 3] = this.col[j * 3]; this.col[i * 3 + 1] = this.col[j * 3 + 1]; this.col[i * 3 + 2] = this.col[j * 3 + 2];
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const t = this.type[i];
      this.life[i] -= dt;
      if (t === 3) { this.vy[i] = 26; this.vx[i] *= 0.96; }
      else this.vy[i] -= (t === 2 ? 380 : G) * dt;
      this.x[i] += this.vx[i] * dt; this.z[i] += this.vz[i] * dt; this.y[i] += this.vy[i] * dt;
      if (this.y[i] <= 0 && t < 2) {
        this.y[i] = 0;
        if (t === 0) { stamp(this.x[i], this.z[i], 1.6, BLOODS, 2); this.kill(i); i--; continue; }
        if (Math.abs(this.vy[i]) > 60) { this.vy[i] *= -0.35; this.vx[i] *= 0.55; this.vz[i] *= 0.55; }
        else { this.vy[i] = this.vx[i] = this.vz[i] = 0; }
      }
      if (this.life[i] <= 0) { if (t === 1) stamp(this.x[i], this.z[i], 2.2, BLOODS, 4); this.kill(i); i--; }
    }
    for (let i = 0; i < this.n; i++) { this.pos[i * 3] = this.x[i]; this.pos[i * 3 + 1] = GROUND + this.z[i] + this.y[i]; this.pos[i * 3 + 2] = 0; }
    this.pa.needsUpdate = true; this.ca.needsUpdate = true; this.g.setDrawRange(0, this.n);
  }
  clear() { this.n = 0; }
}
let fine, chunk;

function blood(x, z, y, n, dir = 0, spd = 1) {
  for (let i = 0; i < n; i++) fine.add(x, z + rnd(-3, 3), y, (dir * rnd(40, 260) + rnd(-90, 90)) * spd, rnd(-25, 25), rnd(40, 330) * spd, 3, 0, pick(PAL.blood));
}
function gibBurst(x, z, y, pal, n) {
  for (let i = 0; i < n; i++) chunk.add(x + rnd(-10, 10), z + rnd(-4, 4), y + rnd(-15, 15), rnd(-320, 320), rnd(-40, 40), rnd(120, 480), rnd(2.5, 5), 1, pick(pal));
  blood(x, z, y, n * 3, 0, 1.6);
}
function fxBurst(x, z, y, pal, n, sp = 200, type = 2, life = 0.5) {
  for (let i = 0; i < n; i++) fine.add(x, z, y, rnd(-sp, sp), rnd(-20, 20), rnd(-sp * 0.3, sp), rnd(life * 0.5, life), type, pick(pal));
}

// ---------------------------------------------------------------- sprites
function makeSprite(prefix, nat, scale = 1, tint = 0xffffff) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, depthTest: false, depthWrite: false, color: tint });
  const mesh = new THREE.Mesh(spriteGeo, mat);
  const sh = new THREE.Mesh(spriteGeo, shadowMat); sh.renderOrder = 3;
  scene.add(sh); scene.add(mesh);
  return { mesh, mat, sh, prefix, nat, scale, tint: new THREE.Color(tint), x: 0, z: 50, y: 0, vx: 0, vz: 0, vy: 0, face: 1, flash: 0, key: null, anim: 0 };
}
// frames a character does not have, mapped to the closest one it does
const ALIAS = { boss: { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0' } };
function setFrame(e, name) {
  name = (ALIAS[e.prefix] && ALIAS[e.prefix][name]) || name;
  const key = e.prefix + '_' + name;
  if (e.key === key) return;
  const m = SPR[key];
  if (!m) { console.warn('missing frame', key); return; }
  e.key = key; e.mat.map = tex[key]; e.w = m.w; e.h = m.h; e.ax = m.ax;
}
function loopFrame(e, name, speed = 1) {
  const [fr, fps] = LOOPS[e.prefix][name];
  setFrame(e, fr[Math.floor(e.anim * fps * speed) % fr.length]);
}
function place(e) {
  const s = e.scale, flip = e.face * e.nat, sx = sgn(flip);
  e.mesh.scale.set(e.w * s * sx, e.h * s, 1);
  e.mesh.position.set(e.x + (e.w / 2 - e.ax) * s * sx, GROUND + e.z + e.y + (e.h * s) / 2 + (e.yo || 0), 0);
  e.mesh.renderOrder = 1000 - e.z * 4 + (e.ro || 0);
  const sw = (e.shw || 46) * s * clamp(1 - e.y / 260, 0.4, 1);
  e.sh.scale.set(sw, sw * 0.22, 1); e.sh.position.set(e.x, GROUND + e.z, 0);
  if (e.flash > 0) e.mat.color.setRGB(5, 5, 5);
  else if (e.redden) e.mat.color.setRGB(2.2, 0.55, 0.5);
  else e.mat.color.copy(e.tint);
}
function removeSprite(e) { scene.remove(e.mesh); scene.remove(e.sh); e.mat.dispose(); }

// ---------------------------------------------------------------- audio
const AU = { ctx: null, sfx: null, music: null, track: null, trackName: '' };
function makeAudio() {
  if (AU.ctx) return;
  try {
    AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = AU.ctx.createDynamicsCompressor(); comp.connect(AU.ctx.destination);
    AU.sfx = AU.ctx.createGain(); AU.sfx.gain.value = save.sfx ? 0.8 : 0; AU.sfx.connect(comp);
    AU.music = AU.ctx.createGain(); AU.music.gain.value = save.music ? 0.42 : 0; AU.music.connect(comp);
  } catch (e) { AU.ctx = null; }
}
function ensureAudio() {
  makeAudio();
  if (AU.ctx && AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {});
}
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, ensureAudio, { passive: true });

const lastPlay = {};
function play(name, vol = 1, rate = 1) {
  if (Array.isArray(name)) name = pick(name);
  const b = SND[name]; if (!b || !AU.ctx || !save.sfx) return;
  const now = AU.ctx.currentTime;
  if (lastPlay[name] && now - lastPlay[name] < 0.03) return; // no stacking on the same frame
  lastPlay[name] = now;
  const s = AU.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * rnd(0.94, 1.06);
  const g = AU.ctx.createGain(); g.gain.value = vol;
  s.connect(g); g.connect(AU.sfx); s.start();
}
// loop points that skip leading silence and any fade at the end
function loopPoints(b) {
  const d = b.getChannelData(0), sr = b.sampleRate;
  let s = 0; while (s < d.length && Math.abs(d[s]) < 0.02) s++;
  let e = d.length - 1; while (e > s && Math.abs(d[e]) < 0.06) e--;
  return [s / sr, Math.max(s / sr + 1, e / sr - 0.05)];
}
function music(name) {
  if (!AU.ctx || AU.trackName === name) return;
  const t = AU.ctx.currentTime;
  if (AU.track) { const old = AU.track; old.g.gain.setTargetAtTime(0, t, 0.35); setTimeout(() => { try { old.s.stop(); } catch (e) { /* stopped */ } }, 1500); }
  AU.track = null; AU.trackName = name;
  const b = SND[name]; if (!b) return;
  const s = AU.ctx.createBufferSource(); s.buffer = b; s.loop = true;
  const [ls, le] = loopPoints(b); s.loopStart = ls; s.loopEnd = le;
  const g = AU.ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t, 0.5);
  s.connect(g); g.connect(AU.music); s.start(t, ls);
  AU.track = { s, g };
}
const sfx = {
  punch: () => play(['punch1', 'punch2', 'punch3'], 0.9),
  heavy: () => play(['punch1', 'punch3'], 1, 0.8),
  splat: () => play(['splat1', 'splat2'], 0.9),
  boom: () => play('boom', 1),
  shot: () => play('shot', 1),
  clang: () => play('clang', 0.7),
  whoosh: () => play(['whoosh1', 'whoosh2'], 0.45),
  slash: () => play('slash', 0.8),
  pick: () => play('pickup', 0.7),
  hurt: () => play(['grunt1', 'grunt2'], 0.9),
  burp: () => play('burp', 0.9),
  fuse: () => play('fuse', 0.35),
  monkey: () => play('monkey', 0.7),
  roar: () => play('roar', 0.8),
  click: () => play('click', 0.7),
};
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ } };

// ---------------------------------------------------------------- DOM fx helpers
const fx = $('#fx');
const toScreen = (x, y) => [((x - camX) / VW) * innerWidth, (1 - y / VH) * innerHeight];
function popup(text, x, y, cls = '') {
  if (fx.childElementCount > 18) return;
  const [sx, sy] = toScreen(x, GROUND + 40 + y);
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text;
  d.style.left = sx + 'px'; d.style.top = sy + 'px'; fx.appendChild(d);
  setTimeout(() => d.remove(), 900);
}
function screenSplat(n) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'splat'; const s = rnd(30, 110);
    Object.assign(d.style, { width: s + 'px', height: s + 'px', left: rnd(innerWidth) + 'px', top: rnd(innerHeight * 0.7) + 'px' });
    fx.appendChild(d); setTimeout(() => d.remove(), 2600);
  }
}
function fade(el, o, ms) { el.style.transition = 'none'; el.style.opacity = o; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = `opacity ${ms}ms`; el.style.opacity = 0; })); }
const flash = (o = 0.7) => fade($('#flash'), o, 300);
const hurtFx = () => fade($('#hurtfx'), 1, 450);
const bubble = { el: null, t: 0 };
function say(text, t = 2.4) {
  if (!bubble.el) { bubble.el = document.createElement('div'); bubble.el.id = 'bubble'; fx.appendChild(bubble.el); }
  bubble.el.textContent = text; bubble.t = t; bubble.el.style.display = 'block';
}
function banner(big, small) {
  const old = $('#banner'); old && old.remove();
  const d = document.createElement('div'); d.id = 'banner';
  const b = document.createElement('b'); b.textContent = big; const s = document.createElement('span'); s.textContent = small;
  d.append(b, s); $('#hud').appendChild(d); setTimeout(() => d.remove(), 2700);
}

const QUIPS = {
  start: ['...', 'Spare change?', 'I was napping.', 'Smells like home.', 'Another Tuesday.', 'Who moved my box?', 'I hear screaming. Must be lunch.'],
  kill: ['Nap time.', 'Shoulda paid rent.', 'Mine now.', 'Sorry. Not sorry.', 'Clean up on aisle you.', 'Tip your hobo.', 'He had it coming. Probably.', "That's coming out of your deposit."],
  hurt: ['Ow. Rude.', 'That tickled my scabs.', 'I bruise like a peach.'],
  burger: ['Found it in the bin. Still warm.', 'Five-second rule. Five days.'],
  weapon: ['Mine now.', 'Finders keepers.', 'Ooh, shiny.'],
  boss: ['See you later, alligator.', 'Nice handbag.', 'You the manager?'],
  monkey: ['Fireworks.', 'Not again.', 'Who arms the monkeys?'],
  rage: ["NOW I'M AWAKE!", 'NOBODY TOUCHES MY CART!', 'AAAAAAAAH!'],
};
const HITS = ['WHAP!', 'THUD!', 'SMACK!', 'CRACK!', 'POW!', 'BONK!'];
const BIG = ['CRUNCH!', 'KRAKOOM!', 'SPLAT!', 'TOOTH GONE!', 'GOODNIGHT!', 'HOMERUN!'];

// ---------------------------------------------------------------- input
const input = { held: {}, pressed: {}, mx: 0, mz: 0 };
const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
const pad = $('#pad'), stick = $('#stick'), knob = $('#knob');
pad.addEventListener('pointerdown', e => {
  if (joy.id !== null) return;
  joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.dx = joy.dy = 0;
  try { pad.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  stick.style.left = joy.ox + 'px'; stick.style.top = joy.oy + 'px'; knob.style.transform = ''; stick.classList.add('on');
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  let dx = (e.clientX - joy.ox) / 50, dy = (e.clientY - joy.oy) / 50; const l = Math.hypot(dx, dy);
  if (l > 1) { dx /= l; dy /= l; }
  joy.dx = dx; joy.dy = dy; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px) rotate(${dx * 90}deg)`;
});
const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.dx = joy.dy = 0; knob.style.transform = ''; stick.style.left = ''; stick.style.top = ''; stick.classList.remove('on'); };
pad.addEventListener('pointerup', joyEnd); pad.addEventListener('pointercancel', joyEnd);

for (const b of document.querySelectorAll('#btns .b')) {
  const a = b.dataset.a;
  b.addEventListener('pointerdown', e => { e.preventDefault(); input.held[a] = true; input.pressed[a] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } });
  const up = () => { input.held[a] = false; b.classList.remove('on'); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
}
const KEYS = { KeyJ: 'punch', KeyK: 'kick', KeyL: 'lid', Space: 'block', KeyR: 'rage' };
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; const a = KEYS[e.code]; if (a && !e.repeat) { input.pressed[a] = true; input.held[a] = true; } });
addEventListener('keyup', e => { keys[e.code] = false; const a = KEYS[e.code]; if (a) input.held[a] = false; });
addEventListener('contextmenu', e => e.preventDefault());

function readMove() {
  let mx = joy.dx, mz = -joy.dy;
  if (keys.ArrowLeft || keys.KeyA) mx = -1; if (keys.ArrowRight || keys.KeyD) mx = 1;
  if (keys.ArrowUp || keys.KeyW) mz = 1; if (keys.ArrowDown || keys.KeyS) mz = -1;
  if (Math.hypot(mx, mz) < 0.18) mx = mz = 0;
  input.mx = mx; input.mz = mz;
}

// ---------------------------------------------------------------- game state
let mode = 'loading';
let camX = 0, shakeT = 0, shakeA = 0, hitstop = 0;
let player, enemies = [], items = [], lids = [], run, cor;

function perk(id) { return run.perks[id] || 0; }
function stats() {
  return {
    maxHp: 100 + 15 * save.up.hp + 25 * perk('skin'),
    dmg: (1 + 0.12 * save.up.dmg) * (1 + 0.25 * perk('str')),
    lid: (1 + 0.2 * save.up.lid) * (1 + 0.6 * perk('lid')),
    rage: 1 + 0.5 * perk('road'),
  };
}
const diff = () => 1 + 0.16 * (run.level - 1);

function makePlayer() {
  const p = makeSprite('hero', 1);
  Object.assign(p, { kind: 'hero', hp: 100, rage: 0, state: 'idle', t: 0, inv: 0, hasLid: true, weapon: null, combo: 0, lastPunch: 9, wcombo: 0, buf: null, bufT: 0, blockT: 0, revived: false, shw: 40, auraT: 0 });
  setFrame(p, 'idle0');
  return p;
}

function clearActors() {
  for (const e of enemies) removeSprite(e); for (const i of items) removeSprite(i); for (const l of lids) removeSprite(l);
  enemies = []; items = []; lids = [];
}
function newRun() {
  clearActors();
  if (player) removeSprite(player);
  run = { level: 0, kills: 0, caps: 0, perks: {} };
  player = makePlayer();
  player.hp = stats().maxHp;
  save.runs++; persist();
  nextCorridor();
}

function nextCorridor() {
  clearActors(); fine.clear(); chunk.clear();
  run.level++;
  const L = Math.min(1500 + 170 * run.level, 3400);
  const n = Math.min(2 + Math.floor(run.level / 2), 5);
  cor = { L, waves: [], wi: 0, locked: false, queue: [], spawnT: 0, boss: run.level % 4 === 0, bossEnt: null };
  for (let i = 0; i < n; i++) cor.waves.push({ x: 320 + (i * (L - 760)) / Math.max(1, n - 1) });
  resetDecals(L + 1000);
  for (let i = 0; i < 18 + run.level * 4; i++) stamp(rnd(L), rnd(LANE_MIN, LANE_MAX), rnd(2, 7), ['#3c1210', '#4a1512', '#2e100d']);
  camX = 0;
  Object.assign(player, { x: VW * 0.3, z: 48, y: 0, vx: 0, vy: 0, state: 'idle', t: 0, hasLid: true, face: 1, inv: 1 });
  player.rage = clamp(player.rage + 15 * save.up.rage, 0, 100);
  banner(`CORRIDOR ${run.level}`, cor.boss ? 'JUNGLE TEMPLE - BOSS' : 'JUNGLE TEMPLE');
  music('music_level');
  setTimeout(() => say(pick(QUIPS.start)), 900);
}

// ---------------------------------------------------------------- enemies
const KINDS = {
  gorilla: { prefix: 'gorilla', hp: 55, dmg: 11, spd: 68, scale: 1, tint: 0xffffff, caps: 1, reach: 56 },
  silver: { prefix: 'gorilla', hp: 130, dmg: 16, spd: 60, scale: 1.16, tint: 0xb9bccb, caps: 3, reach: 62 },
  boss: { prefix: 'boss', hp: 640, dmg: 24, spd: 60, scale: 1, tint: 0xffffff, caps: 25, reach: 92, name: 'GENERAL GATOR' },
  monkey: { prefix: 'monkey', hp: 14, dmg: 22, spd: 165, scale: 1, tint: 0xffffff, caps: 1, reach: 0 },
};
function spawnEnemy(kind) {
  const k = KINDS[kind];
  const e = makeSprite(k.prefix, -1, k.scale, k.tint);
  const side = Math.random() < 0.68 ? 1 : -1;
  Object.assign(e, {
    kind, k, hp: k.hp * diff(), maxHp: k.hp * diff(), dmg: k.dmg * (1 + 0.1 * (run.level - 1)), spd: k.spd * (1 + 0.03 * run.level),
    x: side > 0 ? Math.min(camX + VW + 50, cor.aR + 30) : Math.max(camX - 50, cor.aL - 30), z: rnd(LANE_MIN + 4, LANE_MAX - 4), state: kind === 'monkey' ? 'run' : 'walk', t: 0, cd: rnd(0.6, 1.4),
    zoff: rnd(-6, 6), dead: false, anim: rnd(1), shw: kind === 'monkey' ? 34 : kind === 'boss' ? 120 : 56, hitCount: 0, fuse: -1,
  });
  e.face = side > 0 ? -1 : 1;
  setFrame(e, kind === 'monkey' ? 'run0' : 'walk0');
  enemies.push(e);
  if (kind === 'boss') { cor.bossEnt = e; $('#bossName').textContent = k.name; $('#bossbar').classList.remove('hide'); music('music_boss'); sfx.roar(); setTimeout(() => say(pick(QUIPS.boss)), 600); }
  return e;
}

function buildWave(i) {
  const q = [], last = i === cor.waves.length - 1;
  const count = Math.min(3 + run.level + i, 13);
  for (let j = 0; j < count; j++) {
    const r = Math.random();
    q.push(r < 0.28 + Math.min(run.level * 0.02, 0.12) ? 'monkey' : run.level >= 3 && r > 0.86 - run.level * 0.01 ? 'silver' : 'gorilla');
  }
  if (last && cor.boss) q.splice(1, 0, 'boss');
  return q;
}

function launch(e, kx, ky) { e.ro = 0; e.state = 'fly'; e.vx = kx; e.vy = ky; e.vz = rnd(-15, 15); e.y = Math.max(e.y, 2); e.redden = false; }

function damageEnemy(e, dmg, o = {}) {
  const st = stats();
  const wasDead = e.dead;
  const kx = o.kx || 0;
  if (!wasDead) { e.hp -= dmg; player.rage = Math.min(100, player.rage + dmg * 0.38 * st.rage); }
  e.flash = 0.07; e.hitCount++;
  const hy = e.y + e.h * e.scale * 0.68;
  blood(e.x, e.z, hy, Math.min(10 + dmg * 0.9, 60), sgn(kx || 1), 1);
  if (o.teeth || (o.src === 'punch' && Math.random() < 0.3)) fxBurst(e.x, e.z, hy + 6, PAL.teeth, 4, 160, 1, 2);
  if (perk('rabies') && o.melee) player.hp = Math.min(st.maxHp, player.hp + 1.2 * perk('rabies'));
  hitstop = Math.max(hitstop, dmg > 25 ? 0.075 : 0.04); shake(Math.min(2 + dmg * 0.08, 7));
  if (o.src === 'machete') sfx.slash(); else if (o.src !== 'shot' && o.src !== 'boom') (dmg > 25 ? sfx.heavy : sfx.punch)();
  buzz(dmg > 25 ? 30 : 12);
  if (e.kind === 'monkey' && e.fuse < 0) { e.fuse = 1.1; sfx.monkey(); }
  if (!wasDead && e.hp <= 0) return killEnemy(e, o);
  popup(dmg > 25 ? pick(BIG) : pick(HITS), e.x, hy + 14, dmg > 25 ? 'big' : '');
  if (wasDead) { if (o.gib) return gib(e); launch(e, kx * 1.2 || player.face * 260, Math.max(o.ky || 0, 200)); return; }
  if (e.kind === 'boss') {
    if (dmg >= 22 || e.hitCount % 4 === 0) { e.state = 'hurt'; e.t = 0; e.hurtF = pick(['hurt0', 'hurt1']); }
    return;
  }
  if (e.kind === 'monkey' || o.ky) launch(e, kx, o.ky || 220);
  else if (e.state !== 'fly') { e.state = 'hurt'; e.t = 0; e.vx = kx * 0.35; e.hurtF = pick(['hurt0', 'hurt1']); }
}

function killEnemy(e, o) {
  e.dead = true; run.kills++; run.caps += e.k.caps;
  if (cor.bossEnt === e) { $('#bossbar').classList.add('hide'); popup('BOSS DOWN!', e.x, 200, 'big'); cor.bossEnt = null; music('music_level'); }
  if (Math.random() < 0.18) setTimeout(() => say(pick(QUIPS.kill)), 250);
  dropLoot(e);
  if (e.kind === 'monkey') { if (e.state !== 'fly') launch(e, (o.kx || player.face * 200) * 0.8, 260); e.fuse = Math.min(e.fuse > 0 ? e.fuse : 0.6, 0.6); return; }
  if (o.gib || (o.src === 'shot' && Math.random() < 0.7)) return gib(e);
  popup(pick(BIG), e.x, e.y + e.h * e.scale + 8, 'big');
  sfx.splat();
  launch(e, (o.kx || player.face * 240) * 1.5, Math.max(o.ky || 0, 300));
}

function gib(e) {
  const pal = e.kind === 'monkey' ? PAL.monkey : PAL.gorilla;
  gibBurst(e.x, e.z, e.y + e.h * e.scale * 0.5, pal, e.kind === 'boss' ? 70 : 36);
  stamp(e.x, e.z, 16 * e.scale); stamp(e.x + rnd(-20, 20), e.z, 9);
  popup(pick(['GIBBED!', 'CHUNKY SALSA!', 'MEAT RAIN!', 'OOPS!']), e.x, e.y + 100, 'big red');
  sfx.splat(); sfx.heavy(); shake(6);
  if (e.x > camX && e.x < camX + VW) screenSplat(Math.random() < 0.5 ? 3 : 1);
  removeSprite(e); e.gone = true;
}

function explode(x, z, y, src) {
  sfx.boom(); shake(10); hitstop = Math.max(hitstop, 0.09); flash(0.55); buzz(80);
  fxBurst(x, z, y + 10, PAL.fire, 70, 260, 2, 0.55);
  for (let i = 0; i < 26; i++) fine.add(x + rnd(-20, 20), z + rnd(-5, 5), y + rnd(0, 30), rnd(-40, 40), 0, 0, rnd(0.8, 1.8), 3, pick(PAL.smoke));
  stamp(x, z, 26, ['#1b1411', '#241a16', '#2c201b']); stamp(x, z, 14);
  popup(pick(['KA-BOOM!', 'KABLAMO!', 'BOOM!']), x, y + 70, 'big');
  const pd = Math.hypot(player.x - x, (player.z - z) * 1.6);
  if (pd < 78) hurtPlayer(22 * diff() ** 0.5, x, 'boom');
  for (const e of enemies) {
    if (e.gone || e === src) continue;
    const d = Math.hypot(e.x - x, (e.z - z) * 1.6);
    if (d < 92) damageEnemy(e, 75, { kx: sgn(e.x - x) * rnd(380, 520), ky: rnd(360, 480), gib: d < 42 && e.kind !== 'boss', src: 'boom' });
  }
  if (Math.random() < 0.3) setTimeout(() => say(pick(QUIPS.monkey)), 300);
}

function dropLoot(e) {
  let ch = (e.kind === 'monkey' ? 0.08 : 0.22) * (1 + perk('diver'));
  if (e.kind === 'boss') { spawnItem('shotgun', e.x - 24, e.z); spawnItem('burger', e.x + 24, e.z); return; }
  if (Math.random() > ch) return;
  const pool = ['burger', 'burger', 'beer', 'beer', 'pipe', 'pipe'];
  if (save.unlock.machete) pool.push('machete', 'machete');
  if (save.unlock.shotgun) pool.push('shotgun');
  spawnItem(pick(pool), e.x, e.z);
}
function spawnItem(type, x, z) {
  const it = makeSprite('items', 1, 1.8); Object.assign(it, { type, x, z, y: 30, vy: 160, vx: rnd(-40, 40), shw: 26, t: 0 });
  setFrame(it, type); items.push(it);
}

// ---------------------------------------------------------------- player actions
function shake(a) { shakeA = Math.max(shakeA, a); shakeT = 0.25; }

function hurtPlayer(dmg, fromX, src) {
  const p = player;
  if (p.inv > 0 || p.state === 'spin' || p.state === 'dead' || mode !== 'play') return null;
  const front = sgn(fromX - p.x) === p.face;
  if (p.state === 'block' && front && src !== 'boom') {
    if (p.blockT < 0.22) { sfx.clang(); popup('PARRY!', p.x, 150, 'big'); hitstop = 0.12; p.rage = Math.min(100, p.rage + 12); fxBurst(p.x + p.face * 20, p.z, 60, PAL.spark, 14, 160); return 'parry'; }
    dmg *= 0.15; sfx.clang(); popup('CLANG', p.x + p.face * 20, 130); fxBurst(p.x + p.face * 20, p.z, 60, PAL.spark, 6, 120);
  } else {
    p.state = 'hurt'; p.t = 0; p.vx = -sgn(fromX - p.x) * 120; hurtFx(); sfx.hurt(); buzz(60);
    blood(p.x, p.z, 80, 14, -sgn(fromX - p.x));
    if (Math.random() < 0.15) setTimeout(() => say(pick(QUIPS.hurt)), 200);
  }
  p.hp -= dmg; p.inv = 0.55; p.rage = Math.min(100, p.rage + dmg * 0.8 * stats().rage);
  if (p.hp <= 0) {
    if (perk('lives') && !p.revived) { p.revived = true; p.hp = stats().maxHp / 2; popup('NINE LIVES!', p.x, 170, 'big'); say('Not today.'); p.inv = 2; }
    else die();
  }
  return 'hit';
}

function die() {
  const p = player; p.hp = 0; p.state = 'dead'; p.t = 0;
  gibBurst(p.x, p.z, 50, PAL.blood, 20); say('...finally, a nap.', 3);
  mode = 'dying'; music('');
  setTimeout(gameOver, 2200);
}

function startAction(a) {
  const p = player;
  if (a === 'punch') {
    const w = p.weapon;
    if (w && w.type === 'shotgun') return begin('shotgun');
    if (w) { p.wcombo = (p.wcombo + 1) % 2; return begin(w.type + (p.wcombo ? '_a' : '_b')); }
    p.combo = p.lastPunch < 0.6 ? (p.combo % 3) + 1 : 1; p.lastPunch = 0;
    return begin(['jab', 'cross', 'upper'][p.combo - 1]);
  }
  if (a === 'kick') return begin('kick');
  if (a === 'lid' && p.hasLid) return begin('throw');
  if (a === 'rage' && p.rage >= 100) {
    p.rage = 0; p.state = 'spin'; p.t = 0; p.spinHit = 0; say(pick(QUIPS.rage), 1.6); sfx.burp(); shake(5); flash(0.3);
  }
}
function begin(name) { const p = player; p.state = 'atk'; p.move = MOVES[name]; p.moveName = name; p.t = 0; p.hitDone = false; sfx.whoosh(); }

function inFront(e, range, dz = 18) {
  const p = player; const dx = (e.x - p.x) * p.face;
  return dx > -14 && dx < range + 10 * e.scale && Math.abs(e.z - p.z) < dz * Math.max(1, e.scale * 0.85) && e.y < 90;
}
function melee(range, dmg, o) {
  let hit = 0;
  for (const e of enemies) if (!e.gone && inFront(e, range)) { damageEnemy(e, dmg, { ...o, melee: true }); hit++; }
  return hit;
}

function doHit() {
  const p = player, st = stats(), m = p.move;
  if (m.lid) {
    p.hasLid = false;
    const l = makeSprite('items', 1, 1.4); setFrame(l, 'lid');
    Object.assign(l, { kind: 'lid', x: p.x + p.face * 34, z: p.z, y: 60, vx: p.face * 440, dist: 0, back: false, hits: new Set(), range: 290 * (1 + 0.4 * perk('lid')), shw: 22, ro: 30 });
    lids.push(l); sfx.whoosh();
  } else if (m.shot) {
    sfx.shot(); shake(6); flash(0.2);
    fxBurst(p.x + p.face * 70, p.z, 70, PAL.fire, 26, 140, 2, 0.18);
    for (let i = 0; i < 14; i++) fine.add(p.x + p.face * 70, p.z + rnd(-6, 6), 70 + rnd(-6, 6), p.face * rnd(700, 1000), rnd(-30, 30), rnd(-60, 60), 0.32, 2, pick(PAL.spark));
    for (const e of enemies) {
      if (e.gone) continue; const dx = (e.x - p.x) * p.face;
      if (dx > 0 && dx < 300 && Math.abs(e.z - p.z) < 24 * e.scale && e.y < 100) {
        damageEnemy(e, 55 * (1 - dx / 420) * st.dmg * (1 + 0.3 * perk('tetanus')), { kx: p.face * 520, ky: 260, src: 'shot', gib: dx < 110 && e.kind !== 'boss' });
      }
    }
    p.x -= p.face * 10; wearWeapon();
  } else if (m.weapon) {
    const n = melee(m.range, m.dmg * st.dmg * (1 + 0.3 * perk('tetanus')), { kx: p.face * m.kx, ky: m.ky, src: p.weapon.type, gib: m.gib && Math.random() < m.gib });
    if (p.weapon.type === 'machete') sfx.slash();
    if (n) wearWeapon();
  } else {
    const k = m.kick ? 1 + 0.5 * perk('toes') : 1;
    melee(m.range, m.dmg * st.dmg * k, { kx: p.face * m.kx * k, ky: m.ky ? m.ky + (m.kick ? 80 * perk('toes') : 0) : 0, src: m.kick ? 'kick' : 'punch', teeth: m.teeth });
  }
}

function wearWeapon() {
  const w = player.weapon; w.uses--;
  if (w.uses <= 0) { popup(w.type === 'shotgun' ? 'CLICK.' : 'SNAP!', player.x, 150); player.weapon = null; }
}

// ---------------------------------------------------------------- update: player
function updatePlayer(dt) {
  const p = player, st = stats();
  p.inv = Math.max(0, p.inv - dt); p.lastPunch += dt; p.flash -= dt;
  for (const a of ['punch', 'kick', 'lid', 'rage']) if (input.pressed[a]) { p.buf = a; p.bufT = 0.28; }
  p.bufT -= dt; if (p.bufT <= 0) p.buf = null;
  p.t += dt; p.anim += dt;

  if (p.state === 'dead') { setFrame(p, p.t < 0.35 ? 'fall' : 'ko'); p.yo = 0; p.mesh.visible = true; place(p); return; }
  if (p.state === 'hurt') { p.x += p.vx * dt; p.vx *= 0.88; if (p.t > MOVES.hurt.dur) p.state = 'idle'; }

  if (p.state === 'atk') {
    const m = p.move;
    if (!p.hitDone && p.t >= m.hit) { p.hitDone = true; doHit(); }
    if (!m.shot && !m.lid && p.t < m.hit + 0.08) p.x += p.face * 30 * dt;
    if (p.t >= m.dur) p.state = 'idle';
  }
  if (p.state === 'spin') {
    p.spinHit -= dt;
    fine.add(p.x + rnd(-20, 20), p.z, 70, rnd(-200, 200), rnd(-20, 20), rnd(50, 200), 1, 0, pick(PAL.beer));
    p.x += input.mx * 175 * dt; p.z += input.mz * 105 * dt;
    if (Math.abs(input.mx) > 0.2) p.face = sgn(input.mx);
    if (p.spinHit <= 0) {
      p.spinHit = 0.12;
      for (const e of enemies) if (!e.gone && Math.abs(e.x - p.x) < 84 * Math.max(1, e.scale * 0.8) && Math.abs(e.z - p.z) < 30) damageEnemy(e, 24 * st.dmg, { kx: sgn(e.x - p.x) * 420, ky: 340, gib: Math.random() < 0.4 && e.kind !== 'boss', src: 'rage', melee: true });
    }
    if (p.t > 2) { p.state = 'idle'; p.inv = 0.4; }
  }

  const free = p.state === 'idle' || p.state === 'walk' || p.state === 'block';
  if (free) {
    if (p.buf) { if (p.state === 'block') p.state = 'idle'; const b = p.buf; p.buf = null; startAction(b); }
    else if (input.held.block && p.hasLid) { if (p.state !== 'block') { p.state = 'block'; p.blockT = 0; } p.blockT += dt; }
    else {
      const mv = Math.hypot(input.mx, input.mz) > 0;
      p.x += input.mx * 155 * dt; p.z += input.mz * 100 * dt;
      if (Math.abs(input.mx) > 0.2) p.face = sgn(input.mx);
      if (mv !== (p.state === 'walk')) p.anim = 0;
      p.state = mv ? 'walk' : 'idle';
    }
  }
  p.z = clamp(p.z, LANE_MIN, LANE_MAX);
  // keep him well inside the view at the arena ends, never pinned to the screen edge
  p.x = cor.locked ? clamp(p.x, cor.aL + VW * 0.25, cor.aR - VW * 0.32) : clamp(p.x, VW * 0.2, cor.L - 20);

  if (perk('stench')) {
    p.auraT -= dt;
    if (p.auraT <= 0) {
      p.auraT = 0.5;
      fxBurst(p.x, p.z, 50, PAL.stink, 3, 30, 3, 1);
      for (const e of enemies) if (!e.dead && !e.gone && Math.abs(e.x - p.x) < 60 && Math.abs(e.z - p.z) < 20) { e.hp -= 3 * perk('stench'); e.flash = 0.04; if (e.hp <= 0) killEnemy(e, { kx: sgn(e.x - p.x) * 200, ky: 200 }); }
    }
  }

  // animation
  const w = p.weapon && p.weapon.type;
  if (p.state === 'atk') setFrame(p, moveFrame(p.move, p.t));
  else if (p.state === 'hurt') setFrame(p, moveFrame(MOVES.hurt, p.t));
  else if (p.state === 'block') setFrame(p, p.blockT < 0.08 ? 'block0' : 'block1');
  else if (p.state === 'spin') loopFrame(p, 'spin');
  else if (p.state === 'walk') loopFrame(p, w ? w + '_walk' : 'walk');
  else loopFrame(p, w ? w + '_idle' : 'idle');
  p.yo = 0;
  p.mesh.visible = !(p.inv > 0 && p.state !== 'spin' && Math.floor(p.inv * 20) % 2);
  place(p);
}

// ---------------------------------------------------------------- update: enemies
function physics(e, dt) {
  e.vy -= G * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z = clamp(e.z + e.vz * dt, LANE_MIN, LANE_MAX);
  const L = camX + 14, R = camX + VW - 14;
  if ((e.x < L && e.vx < 0) || (e.x > R && e.vx > 0)) {
    const hard = Math.abs(e.vx) > 230;
    e.vx = -e.vx * 0.72; e.x = clamp(e.x, L, R);
    if (hard) {
      blood(e.x, e.z, e.y + 40, 30, sgn(e.vx)); sfx.splat(); shake(4); popup('WALL SPLAT!', e.x, e.y + 90, 'red');
      if (!e.dead) { e.hp -= 8; if (e.hp <= 0) killEnemy(e, { kx: e.vx, ky: 150 }); }
    }
  }
  if (Math.abs(e.vx) > 190) {
    for (const o of enemies) {
      if (o === e || o.gone || o.state === 'fly' || o.bowled === e) continue;
      if (Math.abs(o.x - e.x) < 30 * o.scale && Math.abs(o.z - e.z) < 16 && e.y < 80) {
        o.bowled = e; popup('STRIKE!', o.x, 160, 'big');
        damageEnemy(o, 12 * (perk('bowl') ? 3 : 1) * diff() ** 0.3, { kx: e.vx * 0.85, ky: 260, src: 'bowl' });
        e.vx *= 0.8;
      }
    }
  }
  if (e.y <= 0) {
    e.y = 0;
    if (e.vy < -210) { e.vy = -e.vy * 0.42; e.vx *= 0.62; stamp(e.x, e.z, 7); blood(e.x, e.z, 4, 8); sfx.heavy(); return 'bounce'; }
    e.vy = 0; e.vx = 0; return 'land';
  }
  return null;
}

function updateEnemy(e, dt) {
  e.t += dt; e.anim += dt; e.flash -= dt; e.redden = false;

  if (e.fuse > 0) {
    const before = e.fuse;
    e.fuse -= dt; e.redden = Math.floor(e.fuse * 12) % 2 === 0;
    if (Math.random() < 0.5) fine.add(e.x - e.face * 10, e.z, e.y + 40, rnd(-40, 40), 0, rnd(40, 120), 0.3, 2, pick(PAL.spark));
    if (Math.floor(before * 2) !== Math.floor(e.fuse * 2)) sfx.fuse();
    if (e.fuse <= 0) {
      if (!e.dead) { e.dead = true; run.kills++; run.caps += 1; }
      explode(e.x, e.z, e.y, e); gib(e); return;
    }
  }

  if (e.state === 'fly') {
    const r = physics(e, dt);
    if (e.kind === 'monkey') setFrame(e, 'tumble'); else loopFrame(e, 'fly');
    e.mesh.rotation.z = e.kind === 'monkey' ? e.t * 14 * -sgn(e.vx) : 0;
    if (r === 'land') {
      e.mesh.rotation.z = 0;
      if (e.dead && e.kind !== 'monkey') { e.state = 'corpse'; e.t = 0; stamp(e.x, e.z, 12 * e.scale); if (perk('boom') && Math.random() < 0.3) e.boomT = rnd(0.4, 1.2); }
      else { e.state = e.kind === 'monkey' ? 'dazed' : 'down'; e.t = 0; }
    }
    place(e); return;
  }
  if (e.state === 'corpse') {
    setFrame(e, 'dead'); e.ro = -200;
    if (e.t < 1.2 && Math.random() < 0.3) stamp(e.x + rnd(-14, 14) * e.scale, e.z - 2, 3 + e.t * 6);
    if (e.boomT !== undefined) { e.boomT -= dt; e.redden = Math.floor(e.boomT * 10) % 2 === 0; if (e.boomT <= 0) { explode(e.x, e.z, 10, e); gib(e); return; } }
    place(e); return;
  }
  if (e.kind === 'monkey') return updateMonkey(e, dt);
  updateGorilla(e, dt);
}

function updateGorilla(e, dt) {
  const p = player, s = e.scale;
  const toP = p.x - e.x;
  switch (e.state) {
    case 'walk': case 'idle': {
      e.face = sgn(toP);
      const side = e.x < p.x ? -1 : 1;
      const tx = p.x + side * e.k.reach * s, tz = p.z + e.zoff;
      const dx = tx - e.x; let dz = tz - e.z;
      for (const o of enemies) if (o !== e && !o.dead && !o.gone && Math.abs(o.x - e.x) < 34 && Math.abs(o.z - e.z) < 12) dz += sgn(e.z - o.z + 0.01) * 14;
      const d = Math.hypot(dx, dz);
      if (Math.abs(tx - e.x) < 8 && Math.abs(tz - e.z) < 7) {
        if (e.state !== 'idle') e.anim = 0;
        e.state = 'idle'; loopFrame(e, 'idle');
        e.cd -= dt;
        if (e.cd <= 0 && p.state !== 'dead') {
          if (e.kind === 'boss' && Math.random() < 0.35) { e.state = 'charge'; e.t = 0; e.vx = sgn(toP) * 230; sfx.roar(); }
          else { e.state = 'windup'; e.t = 0; if (Math.random() < 0.25) sfx.roar(); }
        }
      } else {
        e.state = 'walk';
        const v = e.spd * (p.state === 'dead' ? 0.3 : 1);
        e.x += (dx / d) * v * dt; e.z += (dz / d) * v * 0.7 * dt;
        loopFrame(e, 'walk', e.spd / 68);
      }
      e.cd -= dt * 0.25;
      break;
    }
    case 'windup':
      setFrame(e, 'atk0'); e.redden = Math.floor(e.t * 16) % 2 === 0;
      if (e.t > (e.kind === 'boss' ? 0.38 : 0.45)) { e.state = 'slash'; e.t = 0; e.hitDone = false; sfx.whoosh(); }
      break;
    case 'slash':
      setFrame(e, moveFrame(MOVES.g_slash, e.t));
      if (!e.hitDone && e.t > MOVES.g_slash.hit) {
        e.hitDone = true;
        const dx = (p.x - e.x) * e.face;
        if (dx > -10 && dx < (e.k.reach + 28) * s && Math.abs(p.z - e.z) < 17 * Math.max(s, e.kind === 'boss' ? 1.4 : 1)) {
          const r = hurtPlayer(e.dmg, e.x, 'slash');
          if (r === 'parry') { damageEnemy(e, 6, { kx: e.face * -60 }); if (!e.dead) { e.state = 'stunned'; e.t = 0; } break; }
        }
      }
      if (e.t > MOVES.g_slash.dur) { e.state = 'walk'; e.cd = rnd(0.9, 2) / Math.min(diff(), 1.8); }
      break;
    case 'charge':
      if (e.prefix === 'boss') setFrame(e, 'charge'); else loopFrame(e, 'walk', 2.5);
      e.redden = true;
      e.x += e.vx * dt;
      if (Math.abs(p.x - e.x) < 40 * s && Math.abs(p.z - e.z) < 20 * s) hurtPlayer(e.dmg * 0.8, e.x, 'charge');
      if (e.t > 1.1 || e.x < camX + 20 || e.x > camX + VW - 20) { e.state = 'stunned'; e.t = 0.6; e.vx = 0; shake(4); }
      break;
    case 'hurt':
      setFrame(e, e.hurtF || 'hurt0'); e.x += e.vx * dt; e.vx *= 0.85;
      if (e.t > 0.3) { e.state = 'walk'; e.cd = Math.max(e.cd, 0.4); }
      break;
    case 'stunned':
      setFrame(e, 'hurt1');
      if (Math.random() < 0.2) fine.add(e.x + rnd(-14, 14), e.z, e.h * s + 6, rnd(-30, 30), 0, rnd(10, 40), 0.4, 3, pick(PAL.spark));
      if (e.t > 1.3) { e.state = 'walk'; e.cd = 0.8; }
      break;
    case 'down':
      setFrame(e, e.t < 0.55 ? 'dead' : 'getup');
      if (e.t > 0.9) { e.state = 'walk'; e.cd = 0.6; }
      break;
  }
  e.x = clamp(e.x, (cor.locked ? cor.aL : camX) - 80, (cor.locked ? cor.aR : camX + VW) + 80);
  e.z = clamp(e.z, LANE_MIN, LANE_MAX);
  place(e);
}

function updateMonkey(e, dt) {
  const p = player;
  switch (e.state) {
    case 'run': {
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
      e.face = sgn(dx);
      e.x += (dx / d) * e.spd * dt; e.z += (dz / d) * e.spd * 0.6 * dt;
      loopFrame(e, 'run');
      if (d < 74 && Math.abs(dz) < 20 && p.state !== 'dead') { e.state = 'crouch'; e.t = 0; e.fuse = 1.05; sfx.monkey(); popup('EEK EEK!', e.x, 100, 'red'); }
      break;
    }
    case 'crouch':
      setFrame(e, 'crouch');
      if (e.t > 0.18) { e.state = 'leap'; e.t = 0; e.vx = e.face * 170; e.vy = 240; e.y = 1; }
      break;
    case 'leap':
      if (e.y > 0 || e.vy > 0) { loopFrame(e, 'leap'); const r = physics(e, dt); if (r === 'land') e.vx = 0; }
      else setFrame(e, 'panic');
      break;
    case 'dazed':
      setFrame(e, e.fuse > 0 && e.fuse < 0.5 ? 'panic' : 'dazed');
      if (e.t > 0.9 && !e.dead && e.fuse < 0) e.state = 'run';
      break;
  }
  e.z = clamp(e.z, LANE_MIN, LANE_MAX);
  place(e);
}

// ---------------------------------------------------------------- update: lids & items
function updateLids(dt) {
  const p = player, st = stats();
  for (const l of lids) {
    l.mesh.rotation.z -= 22 * dt * sgn(l.vx || 1);
    if (!l.back) {
      l.x += l.vx * dt; l.dist += Math.abs(l.vx) * dt;
      if (l.dist > l.range || l.x < camX + 8 || l.x > camX + VW - 8) { l.back = true; l.hits.clear(); }
    } else {
      const dx = p.x - l.x, dz = p.z - l.z, dy = 60 - l.y, d = Math.hypot(dx, dz, dy) || 1;
      const v = 500 * dt; l.x += (dx / d) * v; l.z += (dz / d) * v; l.y += (dy / d) * v;
      if (d < 22) { l.caught = true; p.hasLid = true; sfx.clang(); continue; }
    }
    for (const e of enemies) {
      if (e.gone || l.hits.has(e)) continue;
      if (Math.abs(e.x - l.x) < 24 * e.scale && Math.abs(e.z - l.z) < 18 * e.scale && l.y > e.y && l.y < e.y + e.h * e.scale) {
        l.hits.add(e); sfx.clang();
        const killing = e.hp <= 14 * st.dmg * st.lid;
        damageEnemy(e, 14 * st.dmg * st.lid, { kx: sgn(e.x - p.x) * 150, src: 'lid', gib: killing && Math.random() < 0.35 && e.kind !== 'boss' });
        if (killing && !e.gone && Math.random() < 0.3) popup('DECAPITATED!', e.x, 130, 'red');
      }
    }
    place(l);
  }
  for (const l of lids.filter(l => l.caught)) removeSprite(l);
  lids = lids.filter(l => !l.caught);
}

function updateItems(dt) {
  const p = player, st = stats();
  for (const it of items) {
    it.t += dt;
    if (it.y > 0 || it.vy > 0) { it.vy -= G * dt; it.y = Math.max(0, it.y + it.vy * dt); it.x += it.vx * dt; if (it.y === 0) { it.vy = 0; it.vx = 0; } }
    it.yo = it.y === 0 ? Math.round(Math.sin(it.t * 4) * 2) + 3 : 0;
    if (it.y === 0 && Math.random() < dt * 3) fine.add(it.x + rnd(-16, 16), it.z, rnd(10, 40), 0, 0, rnd(20, 50), 0.5, 3, pick(PAL.spark));
    // grabbed when any part of his body overlaps it, not just his feet
    const dz = it.z - p.z;
    if (it.y === 0 && Math.abs(it.x - p.x) < 36 && dz > -20 && dz < 70 && p.state !== 'dead') {
      it.taken = true; sfx.pick();
      if (it.type === 'burger') { p.hp = Math.min(st.maxHp, p.hp + 30); popup('+30 HEALTH', p.x, 150, 'big'); say(pick(QUIPS.burger), 1.8); }
      else if (it.type === 'beer') { p.rage = Math.min(100, p.rage + 40); if (perk('liver')) p.hp = Math.min(st.maxHp, p.hp + 25); popup('+40 RAGE  *BURP*', p.x, 150, 'big'); sfx.burp(); }
      else { p.weapon = { type: it.type, uses: (it.type === 'shotgun' ? 6 : 12) * (1 + perk('tetanus')) }; p.wcombo = 0; popup(`${it.type.toUpperCase()}! ${p.weapon.uses} ${it.type === 'shotgun' ? 'SHOTS' : 'HITS'}`, p.x, 150, 'big'); if (Math.random() < 0.4) say(pick(QUIPS.weapon), 1.5); }
    }
    place(it);
  }
  for (const it of items.filter(i => i.taken)) removeSprite(it);
  items = items.filter(i => !i.taken);
}

// ---------------------------------------------------------------- corridor flow
function updateCorridor(dt) {
  const p = player;
  if (!cor.locked && cor.wi < cor.waves.length && p.x > cor.waves[cor.wi].x) {
    cor.locked = true; cor.queue = buildWave(cor.wi); cor.spawnT = 0;
    cor.aL = Math.max(0, camX - 20); cor.aR = Math.min(cor.aL + VW * 1.7, cor.L + 60);
  }
  if (cor.locked) {
    const alive = enemies.filter(e => !e.dead && !e.gone).length;
    cor.spawnT -= dt;
    if (cor.queue.length && cor.spawnT <= 0 && alive < Math.min(3 + Math.floor(run.level / 2), 7)) { spawnEnemy(cor.queue.shift()); cor.spawnT = rnd(0.5, 1.1); }
    if (!cor.queue.length && alive === 0) { cor.locked = false; cor.wi++; }
  }
  $('#go').classList.toggle('hide', cor.locked || mode !== 'play');
  if (!cor.locked && cor.wi >= cor.waves.length && p.x > cor.L - 70) corridorDone();
}

function corridorDone() {
  mode = 'perk';
  play('clear', 0.9);
  run.caps += 10 * run.level;
  const st = stats(); player.hp = Math.min(st.maxHp, player.hp + st.maxHp * 0.2);
  const choices = PERKS.filter(pk => perk(pk.id) < pk.max).sort(() => Math.random() - 0.5).slice(0, 3);
  $('#perkTitle').textContent = `CORRIDOR ${run.level} CLEARED`;
  const box = $('#perkCards'); box.textContent = '';
  for (const pk of choices) {
    const b = document.createElement('button'); b.className = 'card';
    const n = document.createElement('b'); n.textContent = pk.name + (perk(pk.id) ? ` ${perk(pk.id) + 1}` : '');
    const d = document.createElement('span'); d.textContent = pk.desc;
    b.append(n, d);
    b.onclick = () => {
      sfx.click();
      run.perks[pk.id] = perk(pk.id) + 1;
      if (pk.id === 'skin') player.hp = stats().maxHp;
      show(null); mode = 'play'; nextCorridor();
    };
    box.appendChild(b);
  }
  show('#perkScr');
}

function gameOver() {
  mode = 'over';
  play('gameover', 1);
  save.caps += run.caps; save.best = Math.max(save.best, run.level); persist();
  $('#overTxt').textContent = `Corridor ${run.level}. ${run.kills} kills. +${run.caps} bottle caps (you have ${save.caps}).`;
  show('#overScr');
}

// ---------------------------------------------------------------- screens
const SCREENS = ['#loading', '#title', '#shopScr', '#perkScr', '#overScr', '#pauseScr', '#guideScr'];
let shopReturn = '#title';
function show(id) {
  for (const s of SCREENS) $(s).classList.toggle('hide', s !== id);
  const playing = id === null;
  $('#hud').classList.toggle('hide', !playing);
  $('#controls').classList.toggle('hide', !playing);
}
function titleScreen() {
  mode = 'title';
  $('#titleCaps').textContent = save.caps;
  $('#titleBest').textContent = `Best: corridor ${save.best}`;
  show('#title');
  music('music_title');
}
function renderShop() {
  $('#shopCaps').textContent = `${save.caps} bottle caps`;
  const list = $('#shopList'); list.textContent = '';
  const row = (name, desc, label, can, buy) => {
    const d = document.createElement('div');
    const t = document.createElement('span'); t.textContent = name; const i = document.createElement('i'); i.textContent = desc; t.appendChild(i);
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = label; b.disabled = !can;
    b.onclick = () => { buy(); persist(); sfx.pick(); renderShop(); };
    d.append(t, b); list.appendChild(d);
  };
  for (const u of UPGRADES) {
    const lvl = save.up[u.id], cost = u.base * (lvl + 1), maxed = lvl >= u.max;
    row(`${u.name}  ${lvl}/${u.max}`, u.desc, maxed ? 'MAX' : `${cost}`, !maxed && save.caps >= cost, () => { save.caps -= cost; save.up[u.id]++; });
  }
  for (const u of UNLOCKS) {
    const has = save.unlock[u.id];
    row(u.name, u.desc, has ? 'OWNED' : `${u.cost}`, !has && save.caps >= u.cost, () => { save.caps -= u.cost; save.unlock[u.id] = true; });
  }
}
function startRun() {
  try { document.documentElement.requestFullscreen?.().catch(() => {}); screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) { /* ignore */ }
  newRun(); mode = 'play'; show(null);
}
const onTap = (id, fn) => $(id).addEventListener('click', () => { sfx.click(); fn(); });
onTap('#playBtn', () => (save.seenGuide ? startRun() : showGuide('#title', startRun)));
onTap('#guideBtn', () => showGuide('#title'));
onTap('#pauseGuide', () => showGuide('#pauseScr'));
onTap('#gClose', closeGuide);
onTap('#gNext', () => { if (guide.page < GUIDE.length - 1) { guide.page++; renderGuide(); } else closeGuide(); });
onTap('#againBtn', startRun);
onTap('#shopBtn', () => { shopReturn = '#title'; renderShop(); show('#shopScr'); });
onTap('#overShop', () => { shopReturn = '#overScr'; renderShop(); show('#shopScr'); });
onTap('#shopBack', () => { if (shopReturn === '#title') titleScreen(); else show(shopReturn); });
onTap('#pauseBtn', () => { if (mode === 'play') { mode = 'paused'; show('#pauseScr'); } });
onTap('#resumeBtn', () => { mode = 'play'; show(null); });
onTap('#quitBtn', () => { mode = 'dying'; music(''); gameOver(); });
function syncAudioButtons() {
  $('#musicBtn').textContent = save.music ? 'MUSIC ON' : 'MUSIC OFF';
  $('#sfxBtn').textContent = save.sfx ? 'SFX ON' : 'SFX OFF';
  if (AU.ctx) { AU.music.gain.value = save.music ? 0.42 : 0; AU.sfx.gain.value = save.sfx ? 0.8 : 0; }
}
onTap('#musicBtn', () => { save.music = !save.music; persist(); syncAudioButtons(); });
onTap('#sfxBtn', () => { save.sfx = !save.sfx; persist(); syncAudioButtons(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') { mode = 'paused'; show('#pauseScr'); }
  if (AU.ctx) { if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume().catch(() => {}); }
});

// ---------------------------------------------------------------- how to play
const GUIDE = [
  { tab: 'CONTROLS', title: 'Thumbs of fury', rows: [
    ['hero_walk1', 'MOVE', 'Drag anywhere on the left half of the screen. Push up or down to walk deeper or closer.'],
    ['btn_punch', 'PUNCH', 'Tap for jab, cross, uppercut. The third hit launches them into orbit. With a weapon in hand it swings or fires instead.'],
    ['btn_kick', 'KICK', 'Slower but harder. Sends people flying into walls and into their friends.'],
    ['btn_lid', 'LID', 'Throws your trash can lid like a frisbee. It cuts through everyone in a line and flies back to you.'],
    ['btn_block', 'BLOCK', 'Hold to hide behind the lid. Tap it just before a hit lands to PARRY and stun the attacker.'],
    ['btn_rage', 'RAGE', 'Hitting and getting hit fills the beer bottle. When the button glows, tap it and spin into a berserk tornado.'],
  ] },
  { tab: 'PICKUPS', title: 'Stuff on the floor', note: 'Enemies drop these when they die. Walk over one to grab it.', rows: [
    ['items_burger', 'BURGER', 'Heals 30 health. Found in a bin. Still warm.'],
    ['items_beer', 'BEER', 'Fills 40% of the rage bottle.'],
    ['items_pipe', 'LEAD PIPE', '12 heavy swings that launch people. Replaces your fists until it snaps.'],
    ['items_machete', 'MACHETE', '12 slashes that chop enemies to bits. Unlock its drops in the shop.'],
    ['items_shotgun', 'SHOTGUN', '6 shots that blow enemies apart up close. The boss always drops one, or unlock its drops in the shop.'],
    ['cap', 'BOTTLE CAPS', 'Money. Earned for kills and cleared corridors, and you keep them when you die.'],
  ] },
  { tab: 'ENEMIES', title: 'Who wants a piece', rows: [
    ['gorilla_idle0', 'GORILLA MERC', 'Flashes red, then slashes with a machete. Block it, parry it, or hit him first.'],
    ['gorilla_idle1', 'SILVERBACK', 'Bigger, greyer and much tougher. Shows up from corridor 3.', 'grey'],
    ['monkey_run0', 'DYNAMITE MONKEY', 'Runs at you and lights its fuse. Punch it away and it blows up whoever it lands near.'],
    ['boss_idle0', 'GENERAL GATOR', 'The boss, every 4th corridor. Chainsaw swings and a charge. Dodge, then punish him.'],
  ] },
  { tab: 'A RUN', title: 'How a run works', rows: [
    ['hud_portrait', 'CORRIDORS', 'Walk right. A wave of enemies closes the area until the last one drops, then follow GO to the exit.'],
    ['card', 'PERK SIGNS', 'At the end of each corridor, pick 1 of 3 perks. They last for the whole run.'],
    ['plate_red', 'DUMPSTER SHOP', 'When you die, spend your bottle caps on permanent upgrades and weapon unlocks.'],
    ['hud_bottle', 'PRO TIPS', 'Knock bodies into walls and into each other for bonus damage. Parries fill rage fast.'],
  ] },
];
const guide = { page: 0, from: '#title', done: null };
function renderGuide() {
  const g = GUIDE[guide.page];
  const tabs = $('#guideTabs'); tabs.textContent = '';
  GUIDE.forEach((pg, i) => {
    const b = document.createElement('button'); b.className = 'tab' + (i === guide.page ? ' on' : ''); b.textContent = pg.tab;
    b.onclick = () => { sfx.click(); guide.page = i; renderGuide(); };
    tabs.appendChild(b);
  });
  const box = $('#guidePage'); box.textContent = ''; box.scrollTop = 0;
  if (g.note) { const n = document.createElement('p'); n.className = 'gnote'; n.textContent = g.note; box.appendChild(n); }
  const grid = document.createElement('div'); grid.className = 'grows';
  for (const [img, name, text, cls] of g.rows) {
    const r = document.createElement('div'); r.className = 'grow';
    const im = document.createElement('img'); im.src = urls[img]; im.alt = ''; if (cls) im.className = cls;
    const t = document.createElement('div'); const b = document.createElement('b'); b.textContent = name; const sp = document.createElement('span'); sp.textContent = text;
    t.append(b, sp); r.append(im, t); grid.appendChild(r);
  }
  box.appendChild(grid);
  const last = guide.page === GUIDE.length - 1;
  $('#gNext').textContent = last ? (guide.done ? "LET'S FIGHT" : 'DONE') : 'NEXT';
}
function showGuide(from, done = null) {
  guide.page = 0; guide.from = from; guide.done = done;
  renderGuide(); show('#guideScr');
}
function closeGuide() {
  save.seenGuide = true; persist();
  if (guide.done) { const d = guide.done; guide.done = null; d(); }
  else if (guide.from === '#title') titleScreen();
  else show(guide.from);
}

// ---------------------------------------------------------------- HUD
const hud = { hp: $('#hp i'), rage: $('#rage'), cor: $('#cor'), caps: $('#caps'), wImg: $('#weapon img'), wTxt: $('#weapon span'), boss: $('#bossbar i'), bRage: $('#bRage'), bLid: $('#bLid') };
let hudCache = '';
function updateHud() {
  const p = player, st = stats();
  const key = [Math.ceil(p.hp), Math.floor(p.rage), run.level, run.kills, run.caps, p.weapon && p.weapon.type, p.weapon && p.weapon.uses, p.hasLid, cor.bossEnt && Math.ceil(cor.bossEnt.hp)].join();
  if (key === hudCache) return; hudCache = key;
  hud.hp.style.transform = `scaleX(${clamp(p.hp / st.maxHp, 0, 1)})`;
  hud.rage.style.setProperty('--r', `${16 + p.rage * 0.84}%`);
  hud.rage.classList.toggle('full', p.rage >= 100); hud.bRage.classList.toggle('ready', p.rage >= 100);
  hud.bLid.classList.toggle('gone', !p.hasLid);
  hud.cor.textContent = `CORRIDOR ${run.level}  KILLS ${run.kills}`;
  hud.caps.textContent = run.caps;
  if (p.weapon) { hud.wImg.src = urls['items_' + p.weapon.type]; hud.wImg.style.display = ''; hud.wTxt.textContent = `x${p.weapon.uses}`; }
  else { hud.wImg.style.display = 'none'; hud.wTxt.textContent = ''; }
  if (cor.bossEnt) hud.boss.style.transform = `scaleX(${clamp(cor.bossEnt.hp / cor.bossEnt.maxHp, 0, 1)})`;
}
function skinUi() {
  const r = document.documentElement.style;
  const v = (n, k) => r.setProperty(n, `url(${urls[k]})`);
  v('--i-punch', 'btn_punch'); v('--i-kick', 'btn_kick'); v('--i-lid', 'btn_lid'); v('--i-block', 'btn_block'); v('--i-rage', 'btn_rage'); v('--i-pause', 'btn_pause');
  v('--i-panel', 'panel'); v('--i-card', 'card'); v('--i-plate-red', 'plate_red'); v('--i-plate-dark', 'plate_dark');
  $('#portrait').src = urls.hud_portrait; $('#hp img').src = urls.hud_bar;
  for (const im of document.querySelectorAll('#rage img')) im.src = urls.hud_bottle;
  for (const im of document.querySelectorAll('img.cap')) im.src = urls.cap;
  $('#logo').src = urls.logo;
  syncAudioButtons();
}

// ---------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min((now - last) / 1000, 1 / 20); last = now;
  readMove();

  if (mode === 'play' || mode === 'dying') {
    if (hitstop > 0) { hitstop -= dt; dt *= 0.05; }
    updatePlayer(dt);
    for (const e of enemies) if (!e.gone) updateEnemy(e, dt);
    const corpses = enemies.filter(e => e.state === 'corpse' && !e.gone);
    if (corpses.length > 9) { removeSprite(corpses[0]); corpses[0].gone = true; }
    enemies = enemies.filter(e => !e.gone);
    updateLids(dt); updateItems(dt);
    if (mode === 'play') updateCorridor(dt);
    // the camera always follows the hero; during a wave it stays inside the arena
    const lo = cor.locked ? cor.aL : 0, hi = Math.max(lo, cor.locked ? cor.aR - VW : cor.L - VW + 40);
    camX += (clamp(player.x - VW * 0.45, lo, hi) - camX) * Math.min(1, dt * 8);
    updateHud();
  } else if (mode === 'title' && player) {
    player.anim += dt; loopFrame(player, 'idle'); place(player);
  }
  if (mode !== 'paused') { fine.update(dt); chunk.update(dt); }
  input.pressed = {};

  if (bubble.el && bubble.t > 0) {
    bubble.t -= dt;
    const [sx, sy] = toScreen(player.x, GROUND + player.z + player.h + 18); bubble.el.style.left = sx + 'px'; bubble.el.style.top = sy + 'px';
    if (bubble.t <= 0) bubble.el.style.display = 'none';
  }

  shakeT -= dt; const sh = shakeT > 0 ? shakeA : 0; if (shakeT <= 0) shakeA = 0;
  camera.position.x = Math.round(camX + rnd(-sh, sh)); camera.position.y = Math.round(rnd(-sh, sh));
  bg.position.set(camera.position.x + VW / 2, GROUND + 84 + 140, 0); bg.material.map.offset.x = (camX * 0.55) / bg.userData.w;
  floor.position.set(camera.position.x + VW / 2, (GROUND + 124) / 2, 0);
  shade.position.set(camera.position.x + VW / 2, (GROUND + 30) / 2, 0); floor.material.map.offset.x = camX / floor.userData.w;
  if (decalDirty) { dtex.needsUpdate = true; decalDirty = false; }
  renderer.render(scene, camera);
}

// test hook (used by the automated playtest)
window.TG = { keys, input, get mode() { return mode; }, get player() { return player; }, get enemies() { return enemies; }, get run() { return run; }, get cor() { return cor; }, AU, SND, spawnEnemy, spawnItem };

// ---------------------------------------------------------------- boot
(async () => {
  resize();
  try { await loadAssets(); } catch (e) { $('#loadTxt').textContent = 'He refuses to wake up. Reload the page.'; console.error(e); return; }
  skinUi();
  fine = new Parts(2, 3500); chunk = new Parts(4, 700);
  buildBackdrop();
  resetDecals(1600);
  player = makePlayer(); Object.assign(player, { x: VW * 0.17, z: 44 }); place(player);
  for (let i = 0; i < 30; i++) stamp(rnd(1200), rnd(LANE_MIN, LANE_MAX), rnd(2, 7), ['#3c1210', '#4a1512']);
  titleScreen();
  requestAnimationFrame(t => { last = t; frame(t); });
})();
