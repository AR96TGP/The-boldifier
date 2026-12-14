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
// pure side view: everyone stands on one ground line. z only keeps a few pixels of jitter for gore on the ground edge
const LANE_MIN = 0, LANE_MAX = 0;
const GROUND = 128;        // screen y of the ground line; the ground strip below it is where the thumb buttons sit
const GO = 14;             // the ground art pokes this far above the line (grass tufts, platform lip)
const BG_H = VH - GROUND + 8; // the background fills everything above the ground
const G = 950;             // gravity
const JUMP_V = 560, JUMP_G = 1450; // a hop about 108 px high that lasts ~0.77 s

// ---------------------------------------------------------------- animation data
// looping animations: [frames, fps]
const LOOPS = {
  hero: {
    idle: [['idle0', 'idle1', 'idle2', 'idle3', 'idle4', 'idle5'], 3.2],
    walk: [['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5'], 10],
    spin: [['spin0', 'spin1', 'spin2', 'spin3', 'spin4', 'spin5'], 18],
    pipe_idle: [['pipe_idle0', 'pipe_idle1'], 1.5], pipe_walk: [['pipe_walk0', 'pipe_walk1', 'pipe_walk2', 'pipe_walk3'], 8],
    machete_idle: [['machete_idle0', 'machete_idle1'], 1.2], machete_walk: [['machete_walk0', 'machete_walk1', 'machete_walk2', 'machete_walk3'], 8],
    nailbat_idle: [['nailbat_idle0', 'nailbat_idle1'], 1.2], nailbat_walk: [['nailbat_walk0', 'nailbat_walk1', 'nailbat_walk2', 'nailbat_walk3'], 8],
    chainsaw_idle: [['chainsaw_idle0', 'chainsaw_idle1'], 1.2], chainsaw_walk: [['chainsaw_walk0', 'chainsaw_walk1', 'chainsaw_walk2', 'chainsaw_walk3'], 8],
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
  punk: { idle: [['idle0', 'idle1'], 2.5], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 9], fly: [['fly'], 1] },
  mime: { idle: [['idle0', 'idle1'], 1.5], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 9], fly: [['fly'], 1] },
  toucan: { idle: [['idle0', 'idle1'], 1.2], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 8], fly: [['fly'], 1] },
  roach: { idle: [['idle0', 'idle1'], 2], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 6], fly: [['hurt'], 1] },
  secbot: { idle: [['idle0', 'idle1'], 1.5], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 6], fly: [['fly'], 1] },
  clone: { idle: [['idle0', 'idle1'], 3], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 10], fly: [['fly'], 1] },
  intern: { idle: [['idle0', 'idle1'], 1.4], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 8], fly: [['fly'], 1] },
  skel: { idle: [['idle0', 'idle1'], 2.5], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 8], fly: [['fly'], 1] },
  witch: { idle: [['idle0', 'idle1'], 1.6], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 7], fly: [['fly'], 1] },
  butler: { idle: [['idle0', 'idle1'], 1.2], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 6], fly: [['fly'], 1] },
  noggin: { idle: [['idle0', 'idle1'], 2], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 5], fly: [['hurt'], 1] },
  baron: { idle: [['idle0', 'idle1'], 1.6], walk: [['walk0', 'walk1', 'walk2', 'walk3'], 7], fly: [['hurt'], 1] },
  monkey: {
    run: [['run0', 'run1', 'run2', 'run3', 'run4', 'run5'], 15],
    leap: [['leap0', 'leap1'], 10],
  },
};
// timed moves: frames with durations, the moment the hit lands, and its stats
const MOVES = {
  jab: { f: [['jab0', 0.06], ['jab1', 0.14]], hit: 0.06, dmg: 14, range: 62, kx: 90 },
  cross: { f: [['cross0', 0.06], ['cross1', 0.15]], hit: 0.06, dmg: 16, range: 64, kx: 120 },
  upper: { f: [['upper0', 0.09], ['upper1', 0.25]], hit: 0.09, dmg: 24, range: 58, kx: 300, ky: 340, teeth: true },
  kick: { f: [['kick0', 0.09], ['kick1', 0.18], ['kick2', 0.1]], hit: 0.09, dmg: 24, range: 70, kx: 300, ky: 230, kick: true },
  throw: { f: [['throw0', 0.08], ['throw1', 0.08], ['throw2', 0.14]], hit: 0.08, lid: true },
  pipe_a: { f: [['pipe_atk0', 0.1], ['pipe_atk1', 0.05], ['pipe_atk2', 0.15], ['pipe_atk3', 0.07]], hit: 0.15, dmg: 27, range: 70, kx: 260, ky: 280, weapon: true },
  pipe_b: { f: [['pipe_atk3', 0.05], ['pipe_atk4', 0.15], ['pipe_atk5', 0.12]], hit: 0.05, dmg: 22, range: 76, kx: 340, ky: 140, weapon: true },
  machete_a: { f: [['machete_atk0', 0.08], ['machete_atk1', 0.07], ['machete_atk2', 0.15]], hit: 0.08, dmg: 33, range: 70, kx: 240, ky: 220, gib: 0.3, weapon: true },
  machete_b: { f: [['machete_atk3', 0.07], ['machete_atk4', 0.15], ['machete_atk5', 0.1]], hit: 0.07, dmg: 30, range: 80, kx: 280, ky: 160, gib: 0.3, weapon: true },
  shotgun: { f: [['shotgun_atk0', 0.05], ['shotgun_atk1', 0.08], ['shotgun_atk2', 0.12], ['shotgun_atk3', 0.12], ['shotgun_atk4', 0.1], ['shotgun_atk5', 0.08]], hit: 0.05, shot: true },
  nailbat_a: { f: [['nailbat_atk0', 0.1], ['nailbat_atk1', 0.16], ['nailbat_atk2', 0.1]], hit: 0.1, dmg: 30, range: 80, kx: 430, ky: 300, teeth: true, weapon: true },
  nailbat_b: { f: [['nailbat_atk3', 0.12], ['nailbat_atk4', 0.16], ['nailbat_atk5', 0.1]], hit: 0.12, dmg: 34, range: 72, kx: 200, ky: 380, weapon: true },
  chainsaw_a: { f: [['chainsaw_atk0', 0.06], ['chainsaw_atk1', 0.12], ['chainsaw_atk2', 0.16]], hits: [0.08, 0.14, 0.2, 0.26], dmg: 12, range: 90, kx: 70, gib: 0.25, weapon: true, saw: true },
  chainsaw_b: { f: [['chainsaw_atk3', 0.12], ['chainsaw_atk4', 0.16], ['chainsaw_atk5', 0.08]], hits: [0.13, 0.2], dmg: 26, range: 84, kx: 180, ky: 140, gib: 0.45, weapon: true, saw: true },
  hurt: { f: [['hurt0', 0.12], ['hurt1', 0.2]] },
  g_slash: { f: [['atk1', 0.12], ['atk2', 0.26]], hit: 0.02 },
};
for (const m of Object.values(MOVES)) { m.dur = m.f.reduce((s, x) => s + x[1], 0); m.hits = m.hits || (m.hit !== undefined ? [m.hit] : []); }

// everything the WEAPON button can hold. ammo: per corridor for your own weapon (0 = never runs out); temp: uses when picked up off the floor
const WEAPONS = {
  lid: { name: 'Trash Lid', kind: 'THROW', cost: 0, power: 2, speed: 3, ammo: 0, temp: 0, desc: 'Frisbee of justice. Slices through a whole line of goons and flies back to you. Never runs out.' },
  brick: { name: 'Brick', kind: 'THROW', cost: 30, power: 3, speed: 3, ammo: 0, temp: 6, desc: 'Hits one guy very, very hard. There is always another brick.' },
  pipe: { name: 'Lead Pipe', kind: 'MELEE', cost: 40, power: 3, speed: 3, ammo: 0, temp: 12, desc: 'Overhead smash and a backhand. Launches people.' },
  nailbat: { name: 'Nail Bat', kind: 'MELEE', cost: 70, power: 4, speed: 3, ammo: 0, temp: 12, desc: 'Home-run swings. Knocks teeth out and people into orbit.' },
  machete: { name: 'Machete', kind: 'MELEE', cost: 90, power: 4, speed: 4, ammo: 0, temp: 12, desc: 'Quick slashes that chop enemies into bits.' },
  molotov: { name: 'Molotov', kind: 'THROW', cost: 110, power: 4, speed: 2, ammo: 4, temp: 3, desc: 'Sets the floor on fire. Anyone standing in it has a very bad time. 4 per corridor.' },
  shotgun: { name: 'Sawed-off', kind: 'GUN', cost: 150, power: 5, speed: 2, ammo: 8, temp: 6, desc: 'Blows enemies apart up close. 8 shells per corridor.' },
  chainsaw: { name: 'Chainsaw', kind: 'MELEE', cost: 250, power: 5, speed: 4, ammo: 0, temp: 10, req: 'boss', desc: "General Gator's own. Shreds everything in front of you. Beat him once to unlock it." },
};
const ARMED = ['pipe', 'machete', 'shotgun', 'nailbat', 'chainsaw']; // these have their own idle and walk frames
// each world lasts 3 corridors and ends with its boss. mix: [enemy, weight, first corridor it appears]
const WORLDS = [
  { id: 'jungle', name: 'JUNGLE TEMPLE', short: 'JUNGLE', floor: 'ground_jungle', music: 'music_level', boss: 'boss', mix: [['gorilla', 50], ['monkey', 25], ['toucan', 16, 1], ['silver', 10, 2]],
    strips: [['jungle_sky', 0.03, -8], ['jungle_far', 0.15, -6], ['jungle_mid', 0.38, -4]] },
  { id: 'subway', name: 'NEON SUBWAY', short: 'SUBWAY', floor: 'ground_subway', music: 'music_subway', boss: 'roach', mix: [['punk', 45], ['mime', 30], ['monkey', 14], ['gorilla', 10]],
    strips: [['subway_sky', 0.05, -8], ['subway_far', 0.2, -6], ['subway_mid', 0.42, -4]] },
  { id: 'lab', name: 'SECRET LAB', short: 'LAB', floor: 'ground_lab', music: 'music_lab', boss: 'noggin', mix: [['secbot', 38], ['clone', 36], ['intern', 26, 1]],
    strips: [['lab_sky', 0.04, -8], ['lab_far', 0.18, -6], ['lab_mid', 0.4, -4]] },
  { id: 'castle', name: 'HAUNTED CASTLE', short: 'CASTLE', floor: 'ground_castle', music: 'music_castle', boss: 'baron', mix: [['skel', 38], ['butler', 32], ['witch', 26, 1], ['clone', 6]],
    strips: [['castle_sky', 0.03, -8], ['castle_far', 0.15, -6], ['castle_mid', 0.38, -4]] },
];
// THE JOURNEY: follow the cart thief through the worlds in order. Each world has STOPS stops, then its boss.
const JOURNEY = ['subway', 'jungle', 'lab', 'castle'];
const STOPS = 4;
const WORLD = Object.fromEntries(WORLDS.map(w => [w.id, w]));
const curWorld = () => WORLD[JOURNEY[Math.min(run.wi, JOURNEY.length - 1)]];
function moveFrame(m, t) { for (const [n, d] of m.f) { if (t < d) return n; t -= d; } return m.f[m.f.length - 1][0]; }

// ---------------------------------------------------------------- assets
let SPR = {};
const tex = {}, urls = {}, SND = {};
const UI_NAMES = ['btn_punch', 'btn_kick', 'btn_lid', 'btn_block', 'btn_rage', 'btn_pause', 'hud_portrait', 'hud_bar', 'hud_bottle', 'plate_red', 'plate_dark', 'cap', 'panel', 'card',
  'btn_blank', 'lock', 'tag', 'star', 'crate', 'capstack', 'rb_punch', 'rb_kick', 'rb_block', 'rb_jump', 'rb_rage', 'rb_blank', 'door_fight', 'door_elite', 'door_shop', 'door_stash', 'door_event', 'keeper', 'keeper0', 'keeper1', 'keeper2', 'keeper3', 'keeper4', 'keeper5', 'skin_hero', 'skin_santa', 'skin_foil', 'skin_luchador', 'skin_mascot', 'skin_suit', 'skin_astro', 'skin_gold', ...Object.keys(WEAPONS).concat(['ammo', 'fists', 'beer', 'burger']).map(n => 'icon_' + n)];
const ATLASES = ['secbot', 'clone', 'intern', 'noggin', 'skel', 'witch', 'butler', 'baron'];
const SFX_NAMES = ['punch1', 'punch2', 'punch3', 'splat1', 'splat2', 'boom', 'shot', 'clang', 'whoosh1', 'whoosh2', 'burp', 'grunt1', 'grunt2', 'monkey', 'roar', 'pickup', 'gameover', 'fuse', 'slash', 'click', 'clear',
  'zap', 'clank', 'bones', 'cackle', 'wail', 'thunder', 'snore', 'cart', 'steam', 'trainwhistle', 'door', 'bottle', 'labzap', 'amb_alley'];
const MUSIC_NAMES = ['music_title', 'music_level', 'music_boss', 'music_subway', 'music_shop'];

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
  const [anims, items, world] = await Promise.all(['assets2/anims.json', 'assets/sprites.json', 'assets2/world.json'].map(u => fetch(u).then(r => r.json())));
  Object.assign(WMETA, world);
  for (const k in items) if (k.startsWith('items_')) SPR[k] = items[k];
  Object.assign(SPR, anims);
  const imgs = [
    ...Object.keys(anims).map(n => ['assets2/' + n, n]),
    ...Object.keys(items).filter(k => k.startsWith('items_') && !anims[k]).map(n => ['assets/' + n, n]),
    ['assets/logo', 'logo'], ['assets2/shop_bg', 'shop_bg', 'jpg'],
    ...['ground_jungle', 'ground_subway', 'ground_lab', 'ground_castle', ...Object.keys(world)].map(n => ['assets2/' + n, n]),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ['assets2/story_' + i, 'story_' + i, 'jpg']),
    ...UI_NAMES.filter(n => !n.startsWith('skin_')).map(n => ['assets2/' + n, n]),
    ...UI_NAMES.filter(n => n.startsWith('skin_') && n !== 'skin_hero').map(n => ['skins/' + n.slice(5) + '_preview', n]),
  ];
  const audio = [...SFX_NAMES, ...MUSIC_NAMES];
  const total = imgs.length + audio.length;
  let done = 0, bytes = 0;
  const bar = $('#loading .bar i'), txt = $('#loadTxt');
  const tick = () => { bar.style.transform = `scaleX(${++done / total})`; };
  const onBytes = b => { bytes += b; txt.textContent = `Finding his shoes... ${(bytes / 1048576).toFixed(1)} MB`; };
  const jobs = imgs.map(async ([path, n, ext = 'png']) => {
    const buf = await fetchBytes(path + '.' + ext, onBytes);
    const url = URL.createObjectURL(new Blob([buf], { type: ext === 'jpg' ? 'image/jpeg' : 'image/png' }));
    const img = new Image(); img.src = url; await img.decode();
    urls[n] = url;
    if (!UI_NAMES.includes(n) && n !== 'logo' && n !== 'shop_bg' && !n.startsWith('story_')) {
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
  // characters packed into one atlas each (same format as the skins)
  await Promise.all(ATLASES.map(id => loadSkin(id, 'atlas')));
}

// ---------------------------------------------------------------- save data (meta progression)
const SAVE_KEY = 'toughguy.save.v1';
let save = { caps: 0, best: 0, runs: 0, music: true, sfx: true, bossKills: 0, equip: 'lid', owned: { lid: true }, skin: 'hero', skins: { hero: true }, up: { hp: 0, dmg: 0, lid: 0, rage: 0 }, unlock: { machete: false, shotgun: false } };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.run && !s.run.banked) { s.caps = (s.caps || 0) + (s.run.caps || 0); s.run.banked = true; } if (s) save = { ...save, ...s, up: { ...save.up, ...s.up }, unlock: { ...save.unlock, ...s.unlock }, owned: { ...save.owned, ...s.owned }, skins: { ...save.skins, ...s.skins } }; } catch (e) { /* storage unavailable */ }
for (const k of ['machete', 'shotgun']) if (save.unlock[k]) save.owned[k] = true; // older saves bought drops
if (!save.owned[save.equip]) save.equip = 'lid';
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };

const UPGRADES = [
  { id: 'hp', name: 'Thicker Coat', desc: '+15 max health. Mostly newspaper.', base: 20, max: 5 },
  { id: 'dmg', name: 'Dirty Knuckles', desc: '+12% damage. Never washed.', base: 25, max: 5 },
  { id: 'lid', name: 'Lid Mastery', desc: '+20% trash lid damage.', base: 20, max: 5 },
  { id: 'rage', name: 'Hangover', desc: 'Start each corridor with +15% rage.', base: 30, max: 4 },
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

let floor, shade, decal, dctx, dtex, decalDirty = false, curW = null;
let strips = [], scenery = [];
const WMETA = {}; // world art: name -> [w, h, kind]
function resize() {
  const a = innerWidth / innerHeight;
  VW = Math.round(clamp(VH * a, 500, 900));
  camera.right = VW; camera.updateProjectionMatrix();
  renderer.setSize(VW, VH, false);
  document.documentElement.style.setProperty('--deck', Math.round(innerHeight * (GROUND - 6) / VH) + 'px');
  if (floor) layoutBackdrop();
}
addEventListener('resize', resize);

const spriteGeo = new THREE.PlaneGeometry(1, 1);

function setWorld(w) {
  curW = w;
  loadSnd(w.music); const b = KINDS[w.boss]; loadSnd(b.music || 'music_boss');
  const t = tex[w.floor]; t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  floor.material.map = t; floor.userData.w = t.image.width;
  for (const s of strips) scene.remove(s.mesh);
  strips = w.strips.map(([key, speed, dy], i) => {
    const tx = tex[key]; tx.wrapS = THREE.MirroredRepeatWrapping; tx.wrapT = THREE.ClampToEdgeWrapping; tx.needsUpdate = true;
    const mesh = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.5, depthTest: false, depthWrite: false }));
    mesh.renderOrder = i * 0.2; scene.add(mesh);
    return { mesh, speed, dy, w: tx.image.width, h: tx.image.height };
  });
  layoutBackdrop();
  ambient.reset(w);
}
function layoutBackdrop() {
  for (const s of strips) { s.mesh.scale.set(VW, s.h, 1); s.mesh.material.map.repeat.set(VW / s.w, 1); }
  const t = floor.material.map;
  floor.scale.set(VW, GROUND + GO, 1); t.repeat.set(VW / floor.userData.w, 1); t.offset.y = 0;
  shade.scale.set(VW, GROUND * 0.85, 1);
}
function buildBackdrop() {
  const mk = (t, ro) => {
    t.wrapS = THREE.MirroredRepeatWrapping;
    const m = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, depthTest: false, depthWrite: false }));
    m.renderOrder = ro; m.userData.w = t.image.width; scene.add(m); return m;
  };
  floor = mk(tex.ground_jungle, 1);
  // darker foreground strip under the play lane
  const c = document.createElement('canvas'); c.width = 1; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(8,5,4,0)'); gr.addColorStop(1, 'rgba(8,5,4,.72)');
  g.fillStyle = gr; g.fillRect(0, 0, 1, 64);
  shade = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false }));
  shade.renderOrder = 2.5; scene.add(shade);
  layoutBackdrop();
}

function propList(w, kinds) { return Object.keys(WMETA).filter(n => n.startsWith(w.id + '_p') && kinds.includes(WMETA[n][2])); }
function addProp(name, x, speed, fg) {
  const [w, h, kind] = WMETA[name];
  const sc = fg ? 1.05 : 1;
  const mat = new THREE.MeshBasicMaterial({ map: tex[name], transparent: true, alphaTest: 0.5, depthTest: false, depthWrite: false });
  if (fg) mat.color.setRGB(0.42, 0.4, 0.46); // out-of-focus silhouettes in front of the fight
  const mesh = new THREE.Mesh(spriteGeo, mat);
  const flip = Math.random() < 0.5 ? -1 : 1;
  mesh.scale.set(w * sc * flip, h * sc, 1);
  let y;
  if (kind === 'hang') y = VH - (h * sc) / 2 + rnd(0, 18);
  else if (fg) y = GROUND - 26 + (h * sc) / 2;
  else y = GROUND + 6 + (h * sc) / 2;
  mesh.position.y = y;
  mesh.renderOrder = fg ? 2900 : 0.7;
  scene.add(mesh);
  const s = { mesh, x, speed, kind, ph: rnd(7), sway: kind === 'hang' ? rnd(2, 5) : 0 };
  scenery.push(s);
  if (kind === 'torch') ambient.torch(s, w, h);
  if (kind === 'candle') ambient.torch(s, w, h, true);
  if (kind === 'zap') ambient.coils.push(s);
  return s;
}
function buildScenery(w, L) {
  for (const s of scenery) { scene.remove(s.mesh); s.mesh.material.dispose(); }
  scenery = []; ambient.clearTorches();
  const near = propList(w, ['ground', 'torch', 'zap', 'candle']), hang = propList(w, ['hang']), low = propList(w, ['low']);
  let lastProp = '';
  const fresh = list => { const opts = list.length > 1 ? list.filter(n => n !== lastProp) : list; lastProp = pick(opts); return lastProp; };
  // near layer: big props behind the fight, slower than the ground
  for (let x = rnd(-80, 60), sp = 0.72; x < L * sp + VW + 200; x += rnd(150, 300)) {
    if (Math.random() < 0.18 && hang.length) addProp(fresh(hang), x, sp);
    else if (near.length) addProp(fresh(near), x, sp);
  }
  // foreground: sparse, fast, dark shapes passing in front of you
  for (let x = rnd(200, 500), sp = 1.32; x < L * sp + VW + 300; x += rnd(420, 820)) {
    const pool = Math.random() < 0.5 ? hang : low;
    if (pool.length) addProp(fresh(pool), x, sp, true);
  }
}

// ---------------------------------------------------------------- ambient life: torches, fireflies, bats, rats, steam, drips, trains
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,90,.75)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
function fxSprite(name, w, h, ro, additive) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: additive ? 0 : 0.5, depthTest: false, depthWrite: false });
  if (name) mat.map = tex[name];
  if (additive) { mat.blending = THREE.AdditiveBlending; mat.alphaTest = 0; }
  const m = new THREE.Mesh(spriteGeo, mat); m.scale.set(w, h, 1); m.renderOrder = ro; scene.add(m); return m;
}
const ambient = {
  w: null, torches: [], critters: [], flies: null, flyData: [], batT: 4, ratT: 5, trainT: 9, train: null, flickT: 3, steamT: 0, dripT: 0,
  reset(w) {
    this.w = w;
    for (const c of this.critters) scene.remove(c.mesh);
    this.critters = [];
    if (this.train) { scene.remove(this.train.mesh); this.train = null; }
    if (this.flies) { scene.remove(this.flies); this.flies = null; }
    if (w.id === 'jungle' && fine) {
      const n = 34, g = new THREE.BufferGeometry();
      this.flyPos = new Float32Array(n * 3); this.flyCol = new Float32Array(n * 3);
      g.setAttribute('position', new THREE.BufferAttribute(this.flyPos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.flyCol, 3));
      this.flies = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, vertexColors: true, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.flies.frustumCulled = false; this.flies.renderOrder = 0.65; scene.add(this.flies);
      this.flyData = Array.from({ length: n }, () => ({ x: rnd(VW + 200), y: rnd(GROUND + 10, GROUND + 190), ph: rnd(7), sp: rnd(0.4, 1.1) }));
    }
  },
  clearTorches() { for (const t of this.torches) { scene.remove(t.flame); scene.remove(t.glow); } this.torches = []; this.coils = []; for (const z of this.zaps || []) scene.remove(z.mesh); this.zaps = []; },
  coils: [], zaps: [], droneT: 3, ghostT: 2, boltT: 6,
  torch(s, w, h, small) {
    const flame = fxSprite('fx_flame0', small ? 12 : 22, small ? 17 : 30, 0.75), glow = fxSprite(null, small ? 60 : 90, small ? 60 : 90, 0.74, true);
    glow.material.map = glowTex;
    this.torches.push({ s, flame, glow, top: s.mesh.position.y + h / 2 - (small ? 12 : 6), ph: rnd(1) });
  },
  critter(frames, fps, w, h, x, y, vx, ro, speed = 0) {
    const mesh = fxSprite(frames[0], w, h, ro);
    this.critters.push({ mesh, frames, fps, x, y, vx, t: rnd(1), speed, w });
  },
  update(dt, now) {
    const w = this.w; if (!w) return;
    const cx = camera.position.x;
    for (const t of this.torches) {
      const x = t.s.mesh.position.x, f = Math.floor((now / 90 + t.ph * 4)) % 4;
      t.flame.material.map = tex['fx_flame' + f]; t.flame.position.set(x, t.top + 12, 0);
      t.glow.position.set(x, t.top + 10, 0); t.glow.material.opacity = 0.75 + Math.sin(now / 70 + t.ph * 9) * 0.15;
    }
    if (this.flies) {
      this.flyData.forEach((f, i) => {
        f.x += Math.sin(now / 1300 + f.ph) * 8 * dt * f.sp; f.y += Math.cos(now / 1100 + f.ph * 2) * 10 * dt;
        const sx = (((f.x - camX * 0.6) % (VW + 200)) + VW + 200) % (VW + 200) - 100;
        this.flyPos[i * 3] = cx + sx; this.flyPos[i * 3 + 1] = f.y; this.flyPos[i * 3 + 2] = 0;
        const b = Math.max(0, Math.sin(now / 400 * f.sp + f.ph)) ** 2;
        this.flyCol[i * 3] = 0.85 * b; this.flyCol[i * 3 + 1] = 1 * b; this.flyCol[i * 3 + 2] = 0.35 * b;
      });
      this.flies.geometry.attributes.position.needsUpdate = true; this.flies.geometry.attributes.color.needsUpdate = true;
    }
    // critters move in screen space so they cross the view whatever the camera does
    for (const c of this.critters) {
      c.t += dt; c.x += c.vx * dt;
      c.mesh.material.map = tex[c.frames[Math.floor(c.t * c.fps) % c.frames.length]];
      c.mesh.position.set(cx + c.x, c.y + (c.bob ? Math.sin(c.t * 9) * 4 : 0), 0);
      c.mesh.scale.x = Math.abs(c.mesh.scale.x) * sgn(c.vx);
    }
    this.critters = this.critters.filter(c => { const keep = c.x > -260 && c.x < VW + 260; if (!keep) scene.remove(c.mesh); return keep; });
    if (w.id === 'jungle') {
      if ((this.batT -= dt) <= 0) {
        this.batT = rnd(5, 11);
        const dir = Math.random() < 0.5 ? 1 : -1, y = rnd(GROUND + 170, VH - 30), n = 1 + Math.floor(rnd(3));
        for (let i = 0; i < n; i++) { this.critter(['fx_bat0', 'fx_bat1', 'fx_bat2', 'fx_bat3'], 12, 30, 20, dir > 0 ? -60 - i * 40 : VW + 60 + i * 40, y + rnd(-20, 20), dir * rnd(140, 200), 0.1); this.critters[this.critters.length - 1].bob = true; }
      }
    } else if (w.id === 'lab') {
      // security drones patrol the back of the lab
      if ((this.droneT -= dt) <= 0) {
        this.droneT = rnd(5, 10);
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.critter(['fx_drone0', 'fx_drone1', 'fx_drone2', 'fx_drone3'], 14, 38, 24, dir > 0 ? -50 : VW + 50, rnd(GROUND + 150, VH - 60), dir * rnd(70, 110), 0.3);
        this.critters[this.critters.length - 1].bob = true;
      }
      // tesla coils crackle
      for (const c of this.coils) {
        if (Math.random() < dt * 0.9) {
          const z = fxSprite('fx_spark' + Math.floor(rnd(4)), 34, 34, 0.76);
          z.position.set(c.mesh.position.x + rnd(-8, 8), c.mesh.position.y + c.mesh.scale.y / 2 - 6, 0);
          this.zaps.push({ mesh: z, t: 0.18, s: c });
          if (Math.random() < 0.25 && mode === 'play' && Math.abs(c.mesh.position.x - cx - VW / 2) < VW / 2) play('labzap', 0.12, rnd(1, 1.4));
        }
      }
      this.zaps = this.zaps.filter(z => { z.t -= dt; z.mesh.position.x = z.s.mesh.position.x; if (z.t <= 0) scene.remove(z.mesh); return z.t > 0; });
      if ((this.flickT -= dt) <= 0) this.flickT = rnd(3, 7);
      const dim = this.flickT < 0.1 ? 0.6 : 1;
      if (strips[0]) strips[0].mesh.material.color.setScalar(dim);
      if ((this.steamT -= dt) <= 0 && amb) {
        this.steamT = rnd(0.06, 0.14);
        const vx = ((Math.floor(now / 3500) * 53) % 6) * (VW / 6) + 40;
        amb.add(cx + vx + rnd(-5, 5), 0, rnd(4, 10), rnd(-8, 8), 0, rnd(20, 40), rnd(1.2, 2), 3, pick(PAL.goo.slice(0, 3)));
      }
    } else if (w.id === 'castle') {
      // ghost wisps drift through, bats circle the red moon, lightning
      if ((this.ghostT -= dt) <= 0) {
        this.ghostT = rnd(3.5, 7);
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.critter(['fx_ghost0', 'fx_ghost1', 'fx_ghost2', 'fx_ghost3'], 6, 28, 30, dir > 0 ? -40 : VW + 40, rnd(GROUND + 60, VH - 80), dir * rnd(40, 70), 0.68);
        const g = this.critters[this.critters.length - 1]; g.bob = true; g.mesh.material.opacity = 0.7;
      }
      if ((this.batT -= dt) <= 0) {
        this.batT = rnd(7, 13);
        const dir = Math.random() < 0.5 ? 1 : -1, y = rnd(GROUND + 190, VH - 30);
        for (let i = 0; i < 3; i++) { this.critter(['fx_bat0', 'fx_bat1', 'fx_bat2', 'fx_bat3'], 12, 30, 20, dir > 0 ? -60 - i * 40 : VW + 60 + i * 40, y + rnd(-20, 20), dir * rnd(140, 200), 0.1); this.critters[this.critters.length - 1].bob = true; }
      }
      if ((this.boltT -= dt) <= 0) {
        this.boltT = rnd(7, 15);
        const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); this.litT = 0.35;
        setTimeout(() => play('thunder', 0.45, rnd(0.85, 1.1)), rnd(150, 600));
      }
      this.litT = (this.litT || 0) - dt;
      if (strips[0]) strips[0].mesh.material.color.setScalar(this.litT > 0 && this.litT % 0.12 > 0.05 ? 1.7 : 1);
    } else if (w.id === 'subway') {
      if ((this.ratT -= dt) <= 0 && mode !== 'title') {
        this.ratT = rnd(6, 14);
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.critter(['fx_rat0', 'fx_rat1', 'fx_rat2', 'fx_rat3'], 16, 34, 18, dir > 0 ? -40 : VW + 40, GROUND + 9, dir * rnd(240, 320), 990);
      }
      // a train thunders past on the far tracks now and then
      if (!this.train && (this.trainT -= dt) <= 0) {
        this.trainT = rnd(14, 26);
        const [tw, th] = WMETA.fx_train, dir = Math.random() < 0.5 ? 1 : -1;
        const mesh = fxSprite('fx_train', tw, th, 0.3);
        this.train = { mesh, x: dir > 0 ? -tw / 2 - 40 : VW + tw / 2 + 40, vx: dir * 1150, tw, th };
        play('whoosh2', 0.5, 0.45); play('boom', 0.25, 0.5);
      }
      if (this.train) {
        const t = this.train; t.x += t.vx * dt;
        t.mesh.position.set(cx + t.x, GROUND + 14 + t.th / 2 + Math.sin(now / 30) * 0.6, 0);
        t.mesh.scale.x = t.tw * sgn(t.vx);
        if (mode === 'play') shake(1.2);
        if (t.x < -t.tw && t.vx < 0 || t.x > VW + t.tw && t.vx > 0) { scene.remove(t.mesh); this.train = null; }
      }
      // neon buzz: the whole back wall dips for a blink
      if ((this.flickT -= dt) <= 0) this.flickT = rnd(2, 6);
      const dim = this.flickT < 0.12 || (this.flickT > 0.2 && this.flickT < 0.26) ? 0.55 : 1;
      if (strips[0]) strips[0].mesh.material.color.setScalar(dim);
      if ((this.steamT -= dt) <= 0 && amb) {
        this.steamT = rnd(0.05, 0.12);
        const vx = ((Math.floor(now / 4000) * 37) % 5) * (VW / 5) + 60;
        for (const sx of [vx, (vx + VW * 0.55) % VW]) amb.add(cx + sx + rnd(-6, 6), 0, rnd(150, 170), rnd(-10, 10), 0, 0, rnd(1.8, 2.8), 3, pick(PAL.steam));
      }
      if ((this.dripT -= dt) <= 0 && amb) { this.dripT = rnd(0.15, 0.4); amb.add(cx + rnd(VW), 0, VH - GROUND - rnd(10, 40), 0, 0, 0, 0.9, 2, pick(PAL.drip)); }
    }
  },
};
let amb;

// persistent gore painted on the floor
function resetDecals(len) {
  if (decal) { scene.remove(decal); dtex.dispose(); }
  const c = document.createElement('canvas'); c.width = Math.ceil(len); c.height = 32;
  dctx = c.getContext('2d');
  dtex = new THREE.CanvasTexture(c); dtex.magFilter = dtex.minFilter = THREE.NearestFilter; dtex.generateMipmaps = false; dtex.colorSpace = THREE.SRGBColorSpace;
  decal = new THREE.Mesh(spriteGeo, new THREE.MeshBasicMaterial({ map: dtex, transparent: true, depthTest: false, depthWrite: false }));
  decal.scale.set(c.width, 32, 1); decal.position.set(c.width / 2, GROUND - 10, 0); decal.renderOrder = 2;
  scene.add(decal);
}
const BLOODS = ['#5e0909', '#7a0c0c', '#951414', '#a91b1b'];
function stamp(x, z, r, cols = BLOODS, n) {
  if (!dctx) return;
  const cy = 8 - z + rnd(-2, 4); n = n || Math.ceil(r * r * 0.5 + 2);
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
  dust: [0x8a7d6a, 0xa89a82, 0x6e6455].map(C),
  metal: [0x6f747c, 0x9aa1ab, 0x3c4048, 0xffd24a, 0x2a2d33].map(C),
  goo: [0x7ad64a, 0x4fa82a, 0xc7f08a, 0x8a0f0f, 0xb81c1c].map(C),
  bone: [0xefe6cf, 0xd6cba8, 0xa89c7a, 0x8a0f0f].map(C),
  ecto: [0x9fd8ff, 0xd8f2ff, 0x6fb0e0, 0xffffff].map(C),
  purple: [0xc85cff, 0x8a2be2, 0xf0c8ff].map(C),
  steam: [0x8d8f99, 0xa7a9b3, 0x777985].map(C),
  drip: [0x6fa0c8, 0x9cc4e4].map(C),
};
class Parts {
  constructor(size, max, ro = 3000) {
    this.max = max; this.n = 0;
    const f = () => new Float32Array(max);
    Object.assign(this, { x: f(), z: f(), y: f(), vx: f(), vz: f(), vy: f(), life: f(), type: new Uint8Array(max) });
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.ca = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('color', this.ca); this.g = g;
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true }));
    this.pts.frustumCulled = false; this.pts.renderOrder = ro; scene.add(this.pts);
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
      this.x[i] += this.vx[i] * dt; this.z[i] = clamp(this.z[i] + this.vz[i] * dt, -8, 3); this.y[i] += this.vy[i] * dt;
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
const ALIAS = {
  boss: { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0' }, roach: { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0' },
  punk: { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0' }, mime: { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0', atk2: 'atk1' },
  toucan: { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0' },
};
for (const k of ['secbot', 'clone', 'intern', 'skel', 'witch', 'butler', 'noggin', 'baron']) ALIAS[k] = { hurt0: 'hurt', hurt1: 'hurt', getup: 'idle0' };
function setFrame(e, name) {
  name = (ALIAS[e.prefix] && ALIAS[e.prefix][name]) || name;
  const key = e.prefix + '_' + name;
  if (e.key === key) return;
  const m = SPR[key];
  if (!m) { console.warn('missing frame', key); return; }
  e.key = key; e.mat.map = tex[key]; e.w = m.w; e.h = m.h; e.ax = m.ax;
}
function loopFrame(e, name, speed = 1) {
  const [fr, fps] = LOOPS[e.loops || e.prefix][name];
  setFrame(e, fr[Math.floor(e.anim * fps * speed) % fr.length]);
}
function place(e) {
  if (e.ghost !== undefined && !e.dead) e.yo = 10 + Math.sin(performance.now() / 260 + e.ghost) * 5;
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
function removeSprite(e) { scene.remove(e.mesh); scene.remove(e.sh); if (e.laser) scene.remove(e.laser); e.mat.dispose(); }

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
// a moment of silence played through an <audio> element switches iPhones to media playback,
// so the game is heard even with the ring/silent switch on
function silentWav() {
  const n = 4410, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
// iOS: pick the media session before any audio exists, so it is never switched under a running context
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }
// a context that was cut off (app switch, phone call, another app's audio) can refuse to resume:
// replace it with a fresh one, inside a tap, and pick the music back up
function rebuildAudio() {
  const old = AU.ctx;
  AU.ctx = null; AU.track = null; AU.trackName = ''; AU.broken = false;
  try { if (old && old.state !== 'closed') old.close().catch(() => {}); } catch (e) { /* ignore */ }
  makeAudio();
}
function restartMusic() { if (AU.want) { AU.trackName = ''; AU.track = null; music(AU.want); } }
function ensureAudio() {
  if (!AU.unlocked) {
    AU.unlocked = true;
    if (!navigator.audioSession) try { const a = new Audio(silentWav()); a.play().catch(() => {}); } catch (e) { /* ignore */ }
  }
  if (AU.ctx && (AU.broken || AU.ctx.state === 'interrupted' || AU.ctx.state === 'closed')) { rebuildAudio(); restartMusic(); }
  makeAudio();
  const c = AU.ctx;
  if (c && c.state !== 'running') {
    c.resume().then(() => { if (!AU.track) restartMusic(); }).catch(() => { AU.broken = true; });
    clearTimeout(AU.checkT);
    AU.checkT = setTimeout(() => { if (AU.ctx === c && c.state !== 'running') AU.broken = true; }, 500);
  }
}
for (const ev of ['touchend', 'click', 'keydown', 'pointerup']) addEventListener(ev, ensureAudio, { passive: true });
// leaving the app: pause the audio and save; coming back: wake it up (or rebuild it on the next tap)
function wakeAudio() {
  const c = AU.ctx; if (!c || document.hidden) return;
  if (c.state !== 'running') c.resume().then(() => { if (!AU.track) restartMusic(); }).catch(() => { AU.broken = true; });
  setTimeout(() => { if (AU.ctx === c && c.state !== 'running') AU.broken = true; }, 700);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { persist(); if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend().catch(() => {}); }
  else wakeAudio();
});
addEventListener('pageshow', wakeAudio);
addEventListener('focus', wakeAudio);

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
// tracks and voice lines that are only needed later load in the background on first use
const sndLoading = {};
function loadSnd(n) {
  if (!n || SND[n]) return Promise.resolve(SND[n]);
  if (sndLoading[n]) return sndLoading[n];
  sndLoading[n] = fetchBytes('audio/' + n + '.mp3', () => {}).then(buf => { makeAudio(); return AU.ctx.decodeAudioData(buf); }).then(b => (SND[n] = b)).catch(e => { console.warn('audio', n, e); delete sndLoading[n]; });
  return sndLoading[n];
}
// the narrator: one voice line at a time, music dips under him
function voice(name) {
  if (AU.voice) { try { AU.voice.stop(); } catch (e) { /* stopped */ } AU.voice = null; }
  const b = SND[name]; if (!b || !AU.ctx) return 0;
  const s = AU.ctx.createBufferSource(); s.buffer = b;
  const g = AU.ctx.createGain(); g.gain.value = save.sfx ? 1.15 : 0;
  s.connect(g); g.connect(AU.ctx.destination); s.start();
  AU.voice = s;
  AU.music.gain.setTargetAtTime(save.music ? 0.16 : 0, AU.ctx.currentTime, 0.15);
  s.onended = () => { if (AU.voice === s) { AU.voice = null; if (AU.ctx) AU.music.gain.setTargetAtTime(save.music ? 0.42 : 0, AU.ctx.currentTime, 0.4); } };
  return b.duration;
}
function music(name) {
  AU.want = name;
  if (!AU.ctx || AU.trackName === name) return;
  const t = AU.ctx.currentTime;
  if (AU.track) { const old = AU.track; old.g.gain.setTargetAtTime(0, t, 0.35); setTimeout(() => { try { old.s.stop(); } catch (e) { /* stopped */ } }, 1500); }
  AU.track = null; AU.trackName = name;
  const b = SND[name]; if (!b) { AU.trackName = ''; return; }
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
  const deck = innerHeight * (GROUND - 6) / VH;
  stick.style.left = joy.ox + 'px'; stick.style.top = Math.max(joy.oy, innerHeight - deck + 40) + 'px'; knob.style.transform = ''; stick.classList.add('on');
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
const KEYS = { KeyJ: 'punch', KeyK: 'kick', KeyL: 'weapon', Space: 'block', KeyR: 'rage' };
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; const a = KEYS[e.code]; if (a && !e.repeat) { input.pressed[a] = true; input.held[a] = true; } });
addEventListener('keyup', e => { keys[e.code] = false; const a = KEYS[e.code]; if (a) input.held[a] = false; });
addEventListener('contextmenu', e => e.preventDefault());

function readMove() {
  let mx = joy.dx, mz = -joy.dy;
  if (keys.ArrowLeft || keys.KeyA) mx = -1; if (keys.ArrowRight || keys.KeyD) mx = 1;
  if (keys.ArrowUp || keys.KeyW) mz = 1;
  const up = mz > 0.62;
  if (up && !input.upHeld) input.pressed.jump = true;
  input.upHeld = up;
  if (Math.abs(mx) < 0.18) mx = 0;
  input.mx = mx; input.mz = 0;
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
const diff = () => (1 + 0.16 * (run.level - 1)) * (1 + 0.45 * (run.loop || 0)) * (cor && cor.elite ? 1.35 : 1);

function loadout() { const w = WEAPONS[save.equip]; return { type: save.equip, temp: false, uses: w.ammo || Infinity }; }
const SKINS = [
  { id: 'hero', name: 'The Original', cost: 0, desc: 'Beanie, beard, bad attitude. Smells like home.' },
  { id: 'santa', name: 'Fired Mall Santa', cost: 150, desc: 'Fired for drinking the eggnog. All of it.' },
  { id: 'foil', name: 'Tin Foil Prophet', cost: 150, desc: 'The end is nigh. Mostly for whoever stands in front of him.' },
  { id: 'luchador', name: 'Washed-Up Luchador', cost: 200, desc: 'Champion of 1987. Still sleeps in the belt.' },
  { id: 'mascot', name: 'Ex-Mascot', cost: 200, desc: 'Fired from the chicken shack. Kept the suit.' },
  { id: 'suit', name: 'Business Hobo', cost: 250, desc: 'Lost it all in crypto. Still networking.' },
  { id: 'astro', name: 'Cardboard Astronaut', cost: 300, desc: 'One small step for man. One giant punch for hobo-kind.' },
  { id: 'gold', name: 'Golden Hobo', cost: 1000, desc: 'Gold-plated everything. Still sleeps in a dumpster.' },
];
const skinLoaded = { hero: true };
// a picture of one frame for the menus: a loose file, or cut out of its atlas on first use
const atlasSrc = {};
function frameUrl(name) {
  if (urls[name]) return urls[name];
  const a = atlasSrc[name]; if (!a) return '';
  const [img, x, y, w, h] = a, c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
  return (urls[name] = c.toDataURL());
}
// a skin is one texture atlas; every frame is a texture sharing that single image
async function loadSkin(id, dir = 'skins') {
  if (skinLoaded[id]) return;
  const meta = await (await fetch(`${dir}/${id}.json`)).json();
  const buf = await fetchBytes(`${dir}/${id}.png`, () => {});
  const img = new Image(); img.src = URL.createObjectURL(new Blob([buf], { type: 'image/png' })); await img.decode();
  const base = new THREE.Texture(img);
  base.magFilter = base.minFilter = THREE.NearestFilter; base.generateMipmaps = false; base.colorSpace = THREE.SRGBColorSpace; base.needsUpdate = true;
  for (const [n, [x, y, w, h, ax]] of Object.entries(meta.frames)) {
    const t = base.clone();
    t.repeat.set(w / meta.w, h / meta.h); t.offset.set(x / meta.w, 1 - (y + h) / meta.h);
    tex[`${id}_${n}`] = t; SPR[`${id}_${n}`] = { w, h, ax }; atlasSrc[`${id}_${n}`] = [img, x, y, w, h];
  }
  skinLoaded[id] = true;
}
async function applySkin() {
  const id = save.skin || 'hero';
  try { await loadSkin(id); } catch (e) { console.warn('skin', id, e); return; }
  if (player) { player.prefix = id; player.key = null; }
}
function makePlayer() {
  const p = makeSprite(skinLoaded[save.skin] ? save.skin : 'hero', 1); p.loops = 'hero'; p.ro = 2.5;
  Object.assign(p, { kind: 'hero', hp: 100, rage: 0, state: 'idle', t: 0, inv: 0, hasLid: true, slot: loadout(), combo: 0, lastPunch: 9, wcombo: 0, buf: null, bufT: 0, blockT: 0, revived: false, shw: 40, auraT: 0 });
  setFrame(p, 'idle0');
  return p;
}

function clearActors() {
  for (const e of enemies) removeSprite(e); for (const i of items) removeSprite(i); for (const l of lids) removeSprite(l);
  enemies = []; items = []; lids = []; fires = [];
  if (player) player.hasLid = true;
}
function newRun() {
  clearActors();
  if (player) removeSprite(player);
  run = { level: 1, kills: 0, caps: 0, perks: {}, wi: 0, stop: 0, trail: [], loop: Math.min(save.loopSel || 0, save.maxLoop || 0) };
  player = makePlayer();
  player.hp = stats().maxHp;
  save.runs++; persist();
  const go = () => { mode = 'play'; show(null); startCorridor('fight'); };
  if (!save.seenIntro) { save.seenIntro = true; persist(); story('intro', go); } else go();
}
let saveT = 0;
function earn(n) {
  run.caps += n; save.caps += n;
  clearTimeout(saveT); saveT = setTimeout(persist, 800);
}
function continueRun() {
  const r = save.run;
  clearActors();
  if (player) removeSprite(player);
  run = { level: r.level || 1, kills: r.kills || 0, caps: r.caps || 0, perks: r.perks || {}, wi: r.wi || 0, stop: r.stop || 0, trail: r.trail || [], loop: r.loop || 0 };
  player = makePlayer();
  player.hp = Math.min(r.hp || 1e9, stats().maxHp); player.rage = r.rage || 0; player.revived = !!r.revived;
  if (r.slot) player.slot = r.slot;
  if (r.at === 'doors' && r.doors) { setWorld(curWorld()); camX = 0; showDoors(r.doors); }
  else { mode = 'play'; show(null); startCorridor(r.kind || 'fight'); }
}
function checkpoint(at = 'corridor') {
  const p = player;
  save.run = { banked: true, at, kind: cor && cor.kind, doors: at === 'doors' ? run.doors : null, wi: run.wi, stop: run.stop, trail: run.trail, loop: run.loop, level: run.level, kills: run.kills, caps: run.caps, perks: run.perks, hp: Math.ceil(p.hp), rage: Math.floor(p.rage), revived: p.revived, slot: p.slot.temp ? p.slot : null };
  persist();
}

function nextCorridor() { run.level++; startCorridor('fight'); }
function startCorridor(kind = 'fight') {
  clearActors(); fine.clear(); chunk.clear(); amb.clear();
  const L = Math.min(1500 + 170 * run.level, 3400);
  const n = kind === 'boss' ? 2 : Math.min(2 + Math.floor(run.level / 2), 5) + (kind === 'elite' ? 1 : 0);
  cor = { L, waves: [], wi: 0, locked: false, queue: [], spawnT: 0, kind, boss: kind === 'boss', elite: kind === 'elite', bossEnt: null };
  for (let i = 0; i < n; i++) cor.waves.push({ x: 320 + (i * (L - 760)) / Math.max(1, n - 1) });
  resetDecals(L + 1000);
  for (let i = 0; i < 18 + run.level * 4; i++) stamp(rnd(L), rnd(-8, 3), rnd(2, 7), ['#3c1210', '#4a1512', '#2e100d']);
  camX = 0;
  Object.assign(player, { x: VW * 0.3, z: 48, y: 0, vx: 0, vy: 0, state: 'idle', t: 0, hasLid: true, face: 1, inv: 1 });
  if (!player.slot.temp) player.slot = loadout(); // your own weapon is restocked every corridor
  setWorld(curWorld()); buildScenery(curWorld(), L);
  player.rage = clamp(player.rage + 15 * save.up.rage, 0, 100);
  banner(kind === 'boss' ? 'BOSS FIGHT' : kind === 'elite' ? 'ELITE FIGHT' : `STOP ${run.stop + 1} / ${STOPS}`, curWorld().name + (run.loop ? `  -  HOBO+ ${run.loop}` : ''));
  music(curWorld().music);
  setTimeout(() => say(pick(QUIPS.start)), 900);
  checkpoint();
}

// ---------------------------------------------------------------- enemies
const KINDS = {
  gorilla: { prefix: 'gorilla', hp: 55, dmg: 11, spd: 68, scale: 1, tint: 0xffffff, caps: 1, reach: 56 },
  silver: { prefix: 'gorilla', hp: 130, dmg: 16, spd: 60, scale: 1.16, tint: 0xb9bccb, caps: 3, reach: 62 },
  boss: { prefix: 'boss', hp: 640, dmg: 24, spd: 60, scale: 1, tint: 0xffffff, caps: 25, reach: 92, name: 'GENERAL GATOR', boss: true, quips: ['See you later, alligator.', 'Nice handbag.', 'You the manager?'] },
  roach: { prefix: 'roach', hp: 760, dmg: 26, spd: 62, scale: 1, tint: 0xffffff, caps: 30, reach: 100, name: 'KING ROACH', boss: true, quips: ["Where's my slipper.", 'You pay rent down here?', "I've eaten bigger."] },
  monkey: { prefix: 'monkey', hp: 14, dmg: 22, spd: 165, scale: 1, tint: 0xffffff, caps: 1, reach: 0 },
  punk: { prefix: 'punk', hp: 45, dmg: 10, spd: 88, scale: 1, tint: 0xffffff, caps: 1, reach: 66 },
  mime: { prefix: 'mime', hp: 40, dmg: 9, spd: 96, scale: 1, tint: 0xffffff, caps: 2, reach: 52 },
  toucan: { prefix: 'toucan', hp: 32, dmg: 16, spd: 62, scale: 1, tint: 0xffffff, caps: 2, reach: 0, sniper: { color: 0xff2020, sfx: 'shot', rate: 1.3 } },
  secbot: { prefix: 'secbot', hp: 95, dmg: 13, spd: 56, scale: 1, tint: 0xffffff, caps: 2, reach: 72, hitSfx: 'clank', gore: 'metal', armor: 0.75 },
  clone: { prefix: 'clone', hp: 24, dmg: 8, spd: 118, scale: 1, tint: 0xffffff, caps: 1, reach: 48, gore: 'goo' },
  intern: { prefix: 'intern', hp: 34, dmg: 15, spd: 70, scale: 1, tint: 0xffffff, caps: 2, reach: 0, sniper: { color: 0x5cff6a, sfx: 'zap', rate: 1 } },
  skel: { prefix: 'skel', hp: 62, dmg: 12, spd: 74, scale: 1, tint: 0xffffff, caps: 2, reach: 68, hitSfx: 'bones', gore: 'bone', rise: true },
  witch: { prefix: 'witch', hp: 36, dmg: 17, spd: 60, scale: 1, tint: 0xffffff, caps: 3, reach: 0, sniper: { color: 0xc85cff, sfx: 'zap', rate: 0.7, aimSfx: 'cackle' } },
  butler: { prefix: 'butler', hp: 52, dmg: 12, spd: 96, scale: 1, tint: 0xffffff, caps: 2, reach: 62, ghost: true, spawnSfx: 'wail', gore: 'ecto' },
  noggin: { prefix: 'noggin', hp: 900, dmg: 28, spd: 58, scale: 1, tint: 0xffffff, caps: 40, reach: 108, name: 'PROFESSOR NOGGIN', boss: true, hitSfx: 'clank', gore: 'metal',
    quips: ['Big brain. Big problem. For him.', 'I flunked biology. Watch this.', 'Hey Einstein. Catch.'] },
  baron: { prefix: 'baron', hp: 1150, dmg: 30, spd: 66, scale: 1, tint: 0xffffff, caps: 80, reach: 100, name: 'BARON VON TRASH', boss: true, final: true, music: 'music_final',
    quips: ['Nice hat. Mine now.', 'Give me back my CART.', 'Trash panda. Meet trash man.'] },
};
function spawnEnemy(kind) {
  const k = KINDS[kind];
  const e = makeSprite(k.prefix, -1, k.scale, cor.elite && !k.boss ? 0xffb3a6 : k.tint);
  const side = Math.random() < 0.68 ? 1 : -1;
  Object.assign(e, {
    kind, k, hp: k.hp * diff(), maxHp: k.hp * diff(), dmg: k.dmg * (1 + 0.1 * (run.level - 1)), spd: k.spd * (1 + 0.03 * run.level),
    x: side > 0 ? Math.min(camX + VW + 50, cor.aR + 30) : Math.max(camX - 50, cor.aL - 30), z: rnd(LANE_MIN + 4, LANE_MAX - 4), state: kind === 'monkey' ? 'run' : 'walk', t: 0, cd: rnd(0.6, 1.4),
    zoff: rnd(-6, 6), dead: false, anim: rnd(1), shw: kind === 'monkey' ? 34 : k.boss ? 120 : 56, hitCount: 0, fuse: -1,
  });
  e.face = side > 0 ? -1 : 1;
  setFrame(e, kind === 'monkey' ? 'run0' : 'walk0');
  enemies.push(e);
  if (k.ghost) { e.mat.opacity = 0.82; e.ghost = rnd(7); }
  if (k.spawnSfx && Math.random() < 0.5) play(k.spawnSfx, 0.5);
  if (k.boss) { cor.bossEnt = e; $('#bossName').textContent = k.name; $('#bossbar').classList.remove('hide'); music(k.music || 'music_boss'); sfx.roar(); setTimeout(() => say(pick(k.quips)), 600); }
  return e;
}

function buildWave(i) {
  const q = [], last = i === cor.waves.length - 1;
  const count = Math.min(3 + run.level + i + (cor.elite ? 2 : 0), 14);
  const w = curWorld(), mix = w.mix.filter(m => run.stop >= (m[2] || 0));
  const total = mix.reduce((a, m) => a + m[1], 0);
  for (let j = 0; j < count; j++) {
    let r = rnd(total);
    for (const m of mix) { r -= m[1]; if (r <= 0) { q.push(m[0]); break; } }
  }
  if (last && cor.boss) q.splice(1, 0, w.boss);
  return q;
}

function launch(e, kx, ky) { e.ro = 0; e.state = 'fly'; e.vx = kx; e.vy = ky; e.vz = rnd(-15, 15); e.y = Math.max(e.y, 2); e.redden = false; }

function damageEnemy(e, dmg, o = {}) {
  if (e.kind === 'mime' && !e.dead && ['walk', 'idle', 'mblock'].includes(e.state) && o.src === 'punch' && !o.ky && sgn(player.x - e.x) === e.face && Math.random() < 0.55) {
    e.state = 'mblock'; e.t = 0; play('clang', 0.4, 1.6); popup('INVISIBLE WALL!', e.x, 120, 'red');
    fxBurst(e.x + e.face * 26, e.z, 70, PAL.spark, 6, 90, 2, 0.25); return;
  }
  const st = stats();
  const wasDead = e.dead;
  const kx = o.kx || 0;
  if (e.k.armor && o.src === 'punch') dmg *= e.k.armor;
  if (e.k.hitSfx && Math.random() < 0.7) play(e.k.hitSfx, 0.55, rnd(0.9, 1.15));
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
  if (e.k.boss) {
    if (dmg >= 22 || e.hitCount % 4 === 0) { e.state = 'hurt'; e.t = 0; e.hurtF = pick(['hurt0', 'hurt1']); }
    return;
  }
  if (e.kind === 'monkey' || o.ky) launch(e, kx, o.ky || 220);
  else if (e.state !== 'fly') { e.state = 'hurt'; e.t = 0; e.vx = kx * 0.35; e.hurtF = pick(['hurt0', 'hurt1']); }
}

function killEnemy(e, o) {
  if (e.k.rise && !e.rose && !(o && o.gib) && !e.k.boss) {
    e.rose = true; e.hp = e.maxHp * 0.4;
    e.state = 'down'; e.t = -1.6; e.vx = 0; play('bones', 0.7, 0.8);
    setTimeout(() => { if (!e.gone && !e.dead && mode === 'play') { popup('REASSEMBLED!', e.x, 130, 'red'); play('bones', 0.8, 1.2); } }, 1600);
    return;
  }
  e.dead = true; run.kills++; earn(Math.round(e.k.caps * (cor.elite ? 2 : 1) * (1 + 0.25 * (run.loop || 0))));
  if (cor.bossEnt === e) { $('#bossbar').classList.add('hide'); popup('BOSS DOWN!', e.x, 200, 'big'); cor.bossEnt = null; music(curWorld().music);
    if (!save.bossKills++) setTimeout(() => popup('CHAINSAW UNLOCKED IN THE SHOP!', player.x, 190, 'big'), 900); persist(); }
  if (Math.random() < 0.18) setTimeout(() => say(pick(QUIPS.kill)), 250);
  dropLoot(e);
  if (e.kind === 'monkey') { if (e.state !== 'fly') launch(e, (o.kx || player.face * 200) * 0.8, 260); e.fuse = Math.min(e.fuse > 0 ? e.fuse : 0.6, 0.6); return; }
  if (o.gib || (o.src === 'shot' && Math.random() < 0.7)) return gib(e);
  popup(pick(BIG), e.x, e.y + e.h * e.scale + 8, 'big');
  sfx.splat();
  launch(e, (o.kx || player.face * 240) * 1.5, Math.max(o.ky || 0, 300));
}

function gib(e) {
  const pal = e.kind === 'monkey' ? PAL.monkey : PAL[e.k.gore] || PAL.gorilla;
  gibBurst(e.x, e.z, e.y + e.h * e.scale * 0.5, pal, e.k.boss ? 70 : 36);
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
    if (d < 92) damageEnemy(e, 75, { kx: sgn(e.x - x) * rnd(380, 520), ky: rnd(360, 480), gib: d < 42 && !e.k.boss, src: 'boom' });
  }
  if (Math.random() < 0.3) setTimeout(() => say(pick(QUIPS.monkey)), 300);
}

function dropLoot(e) {
  let ch = (e.kind === 'monkey' ? 0.08 : 0.22) * (1 + perk('diver'));
  if (e.k.boss) { spawnItem('shotgun', e.x - 24, e.z); spawnItem('burger', e.x + 24, e.z); return; }
  if (Math.random() > ch) return;
  const pool = ['burger', 'burger', 'beer', 'beer', 'pipe', 'ammo'];
  for (const k in save.owned) if (k !== 'lid' && save.owned[k]) pool.push(k);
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
  if (p.y > 42 && src !== 'boom') { if (Math.random() < 0.3) popup('MISSED!', p.x, p.y + 130); return null; }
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

function aimAt() {
  const p = player;
  if (Math.abs(input.mx) > 0.2) { p.face = sgn(input.mx); return; }
  let best = null, bd = 1e9;
  for (const e of enemies) {
    if (e.dead || e.gone || e.state === 'fly') continue;
    const dx = e.x - p.x;
    if (Math.abs(e.z - p.z) < 36 && Math.abs(dx) < 140 && Math.abs(dx) < bd) { bd = Math.abs(dx); best = e; }
  }
  if (best) p.face = sgn(best.x - p.x);
}
function startAction(a) {
  const p = player;
  if (a !== 'rage') aimAt();
  if (a === 'punch') { // always your fists
    p.combo = p.lastPunch < 0.6 ? (p.combo % 3) + 1 : 1; p.lastPunch = 0;
    return begin(['jab', 'cross', 'upper'][p.combo - 1]);
  }
  if (a === 'kick') return begin('kick');
  if (a === 'weapon') {
    const s = p.slot, w = WEAPONS[s.type];
    if (s.type === 'lid') { if (p.hasLid) begin('throw', 'lid'); return; }
    if (s.uses <= 0) { popup('EMPTY!', p.x, 150, 'red'); sfx.click(); return; }
    if (w.kind === 'THROW') return begin('throw', s.type);
    if (s.type === 'shotgun') return begin('shotgun');
    p.wcombo = (p.wcombo + 1) % 2; return begin(s.type + (p.wcombo ? '_a' : '_b'));
  }
  if (a === 'rage' && p.rage >= 100) {
    p.rage = 0; p.state = 'spin'; p.t = 0; p.spinHit = 0; say(pick(QUIPS.rage), 1.6); sfx.burp(); shake(5); flash(0.3);
  }
}
function begin(name, proj) { const p = player; p.state = 'atk'; p.move = MOVES[name]; p.moveName = name; p.proj = proj; p.t = 0; p.hitIdx = 0; p.worn = false; sfx.whoosh(); }

function inFront(e, range, dz = 22) {
  const p = player; const dx = (e.x - p.x) * p.face;
  return dx > -20 && dx < range + 10 * e.scale && Math.abs(e.z - p.z) < dz * Math.max(1, e.scale * 0.85) && e.y < 90;
}
function melee(range, dmg, o) {
  let hit = 0;
  for (const e of enemies) if (!e.gone && inFront(e, range)) { damageEnemy(e, dmg, { ...o, melee: true }); hit++; }
  return hit;
}

function doHit() {
  const p = player, st = stats(), m = p.move;
  if (m.lid) {
    if (p.hitIdx > 1) return;
    const kind = p.proj || 'lid';
    const l = makeSprite('items', 1, kind === 'lid' ? 1.4 : 1.5); setFrame(l, kind);
    Object.assign(l, { kind, x: p.x + p.face * 34, z: p.z, y: 62, vx: p.face * 440, vy: 0, dist: 0, back: false, hits: new Set(), range: 290 * (1 + 0.4 * perk('lid')), shw: 22, ro: 30 });
    if (kind === 'lid') p.hasLid = false;
    if (kind === 'brick') { l.vx = p.face * 560; l.vy = 70; }
    if (kind === 'molotov') { l.vx = p.face * 340; l.vy = 260; }
    lids.push(l); sfx.whoosh();
    if (kind !== 'lid') wearWeapon();
  } else if (m.shot) {
    sfx.shot(); shake(6); flash(0.2);
    fxBurst(p.x + p.face * 70, p.z, 70, PAL.fire, 26, 140, 2, 0.18);
    for (let i = 0; i < 14; i++) fine.add(p.x + p.face * 70, p.z + rnd(-6, 6), 70 + rnd(-6, 6), p.face * rnd(700, 1000), rnd(-30, 30), rnd(-60, 60), 0.32, 2, pick(PAL.spark));
    for (const e of enemies) {
      if (e.gone) continue; const dx = (e.x - p.x) * p.face;
      if (dx > 0 && dx < 300 && Math.abs(e.z - p.z) < 24 * e.scale && e.y < 100) {
        damageEnemy(e, 55 * (1 - dx / 420) * st.dmg * (1 + 0.3 * perk('tetanus')), { kx: p.face * 520, ky: 260, src: 'shot', gib: dx < 110 && !e.k.boss });
      }
    }
    p.x -= p.face * 10; wearWeapon();
  } else if (m.weapon) {
    const n = melee(m.range, m.dmg * st.dmg * (1 + 0.3 * perk('tetanus')), { kx: p.face * m.kx, ky: m.ky || 0, src: p.slot.type, gib: m.gib && Math.random() < m.gib, teeth: m.teeth });
    if (p.slot.type === 'machete') sfx.slash();
    if (m.saw) { sfx.slash(); fxBurst(p.x + p.face * 70, p.z, 56, PAL.spark, 5, 140, 2, 0.2); if (n) blood(p.x + p.face * 70, p.z, 60, 14, p.face, 1.3); }
    if (n && !p.worn) { p.worn = true; wearWeapon(); }
  } else {
    const k = m.kick ? 1 + 0.5 * perk('toes') : 1;
    melee(m.range, m.dmg * st.dmg * k, { kx: p.face * m.kx * k, ky: m.ky ? m.ky + (m.kick ? 80 * perk('toes') : 0) : 0, src: m.kick ? 'kick' : 'punch', teeth: m.teeth });
  }
}

function wearWeapon() {
  const s = player.slot;
  if (s.uses === Infinity) return;
  s.uses--;
  if (s.uses > 0) return;
  if (s.temp) { popup(s.type === 'shotgun' ? 'CLICK.' : 'SNAP!', player.x, 150); player.slot = loadout(); }
  else popup('OUT OF AMMO', player.x, 150, 'red');
}

// ---------------------------------------------------------------- update: player
function updatePlayer(dt) {
  const p = player, st = stats();
  p.inv = Math.max(0, p.inv - dt); p.lastPunch += dt; p.flash -= dt;
  for (const a of ['punch', 'kick', 'weapon', 'rage']) if (input.pressed[a]) { p.buf = a; p.bufT = 0.28; }
  p.bufT -= dt; if (p.bufT <= 0) p.buf = null;
  p.t += dt; p.anim += dt;

  if (p.state === 'dead') { p.y = Math.max(0, p.y - 500 * dt); setFrame(p, p.t < 0.35 ? 'fall' : 'ko'); p.yo = 0; p.mesh.visible = true; place(p); return; }
  if (input.pressed.jump) p.jumpBuf = 0.18;
  p.jumpBuf = (p.jumpBuf || 0) - dt;
  if (p.state === 'hurt') { p.x += p.vx * dt; p.vx *= 0.88; if (p.t > MOVES.hurt.dur) p.state = 'idle'; }

  if (p.state === 'atk') {
    const m = p.move;
    while (p.hitIdx < m.hits.length && p.t >= m.hits[p.hitIdx]) { p.hitIdx++; doHit(); }
    if (!m.shot && !m.lid && m.hits.length && p.t < m.hits[0] + 0.08) p.x += p.face * 30 * dt;
    // once the blow has landed, moving or a new attack cuts the follow-through short
    const recovered = p.hitIdx >= m.hits.length && p.t > (m.hits[m.hits.length - 1] || 0) + 0.05;
    if (p.t >= m.dur || (recovered && (p.buf || Math.hypot(input.mx, input.mz) > 0.3))) p.state = 'idle';
  }
  if (p.state === 'spin') {
    p.spinHit -= dt;
    fine.add(p.x + rnd(-20, 20), p.z, 70, rnd(-200, 200), rnd(-20, 20), rnd(50, 200), 1, 0, pick(PAL.beer));
    p.x += input.mx * 175 * dt; p.z += input.mz * 105 * dt;
    if (Math.abs(input.mx) > 0.2) p.face = sgn(input.mx);
    if (p.spinHit <= 0) {
      p.spinHit = 0.12;
      for (const e of enemies) if (!e.gone && Math.abs(e.x - p.x) < 84 * Math.max(1, e.scale * 0.8) && Math.abs(e.z - p.z) < 30) damageEnemy(e, 24 * st.dmg, { kx: sgn(e.x - p.x) * 420, ky: 340, gib: Math.random() < 0.4 && !e.k.boss, src: 'rage', melee: true });
    }
    if (p.t > 2) { p.state = 'idle'; p.inv = 0.4; }
  }

  const free = p.state === 'idle' || p.state === 'walk' || p.state === 'block';
  if (free) {
    if (p.buf) { if (p.state === 'block') p.state = 'idle'; const b = p.buf; p.buf = null; startAction(b); }
    else if (input.held.block) { if (p.state !== 'block') { p.state = 'block'; p.blockT = 0; } p.blockT += dt; }
    else {
      const mv = Math.hypot(input.mx, input.mz) > 0;
      p.x += input.mx * 155 * dt; p.z += input.mz * 100 * dt;
      if (Math.abs(input.mx) > 0.2) p.face = sgn(input.mx);
      if (mv !== (p.state === 'walk')) p.anim = 0;
      p.state = mv ? 'walk' : 'idle';
    }
  }
  // jumping: from the ground while free; attacks keep working in the air (flying kicks!)
  if (p.jumpBuf > 0 && p.y <= 0 && (free || p.state === 'walk' || p.state === 'idle')) {
    if (p.state === 'block') p.state = 'idle';
    p.vy = JUMP_V; p.y = 0.5; p.jumpBuf = 0; play('whoosh1', 0.45, 1.35);
    fxBurst(p.x, 0, 4, PAL.dust, 8, 90, 2, 0.35);
  }
  if (p.y > 0) {
    p.vy -= JUMP_G * dt; p.y += p.vy * dt;
    if (p.state === 'atk' || p.state === 'hurt') p.x += input.mx * 120 * dt;
    if (p.y <= 0) { p.y = 0; p.vy = 0; fxBurst(p.x, 0, 4, PAL.dust, 10, 110, 2, 0.35); }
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
  const w = ARMED.includes(p.slot.type) ? p.slot.type : null;
  if (p.state === 'atk') setFrame(p, moveFrame(p.move, p.t));
  else if (p.state === 'hurt') setFrame(p, moveFrame(MOVES.hurt, p.t));
  else if (p.state === 'block') setFrame(p, p.blockT < 0.08 ? 'block0' : 'block1');
  else if (p.state === 'spin') loopFrame(p, 'spin');
  else if (p.y > 2) setFrame(p, w ? w + '_walk1' : p.vy > 0 ? 'upper1' : 'walk1');
  else if (p.state === 'walk') loopFrame(p, w ? w + '_walk' : 'walk');
  else loopFrame(p, w ? w + '_idle' : 'idle');
  p.yo = 0;
  p.mesh.visible = !(p.inv > 0 && p.state !== 'spin' && Math.floor(p.inv * 20) % 2);
  place(p);
}

// ---------------------------------------------------------------- update: enemies
function separate(dt) {
  const live = enemies.filter(e => !e.dead && !e.gone && e.y < 6 && e.state !== 'fly' && e.state !== 'charge');
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j], dx = b.x - a.x;
    const min = 36 * ((a.k.boss ? 2 : a.scale) + (b.k.boss ? 2 : b.scale)) / 2;
    if (Math.abs(dx) < min) {
      const push = (min - Math.abs(dx)) * Math.min(1, dt * 25) / 2, d = dx === 0 ? (i % 2 ? 1 : -1) : sgn(dx);
      a.x -= d * push; b.x += d * push;
    }
  }
}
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
      if (!e.dead) { e.dead = true; run.kills++; earn(1); }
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
  if (e.k.sniper) return updateSniper(e, dt);
  updateGorilla(e, dt);
}

const laserMats = {};
const laserMat = c => laserMats[c] || (laserMats[c] = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false }));
function updateSniper(e, dt) {
  const p = player;
  if (!e.laser) { e.laser = new THREE.Mesh(spriteGeo, laserMat(e.k.sniper.color)); e.laser.renderOrder = 2990; scene.add(e.laser); }
  e.laser.visible = false;
  switch (e.state) {
    case 'walk': case 'idle': {
      const side = e.x < p.x ? -1 : 1;
      e.face = -side;
      const tx = p.x + side * 230, dx = tx - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
      if (Math.abs(dx) < 30 && Math.abs(dz) < 10) {
        if (e.state !== 'idle') e.anim = 0;
        e.state = 'idle'; loopFrame(e, 'idle');
        e.cd -= dt;
        if (e.cd <= 0 && p.state !== 'dead') { e.state = 'aim'; e.t = 0; if (e.k.sniper.aimSfx && Math.random() < 0.5) play(e.k.sniper.aimSfx, 0.6); }
      } else {
        e.state = 'walk'; e.x += (dx / d) * e.spd * dt; e.z += (dz / d) * e.spd * 0.8 * dt; loopFrame(e, 'walk'); e.cd -= dt * 0.4;
      }
      break;
    }
    case 'aim':
      setFrame(e, 'aim'); e.face = sgn(p.x - e.x);
      e.z += clamp(p.z - e.z, -28 * dt, 28 * dt);
      e.laser.visible = e.t > 0.75 || Math.floor(e.t * 10) % 2 === 0;
      e.laser.scale.set(VW, e.t > 0.9 ? 3 : 1.5, 1);
      e.laser.position.set(e.x + e.face * (60 + VW / 2), GROUND + e.z + e.h * 0.56, 0);
      if (e.t > 1.15) { e.state = 'shoot'; e.t = 0; e.hitDone = false; }
      break;
    case 'shoot':
      setFrame(e, 'shoot');
      if (!e.hitDone) {
        e.hitDone = true; play(e.k.sniper.sfx, 0.8, e.k.sniper.rate); shake(3);
        fxBurst(e.x + e.face * 66, e.z, e.h * 0.56, PAL.fire, 14, 120, 2, 0.15);
        for (let i = 0; i < 8; i++) fine.add(e.x + e.face * 66, e.z, e.h * 0.56, e.face * rnd(800, 1100), 0, rnd(-20, 20), 0.4, 2, pick(PAL.spark));
        if (Math.abs(p.z - e.z) < 12 && sgn(p.x - e.x) === e.face) hurtPlayer(e.dmg, e.x, 'shot');
      }
      if (e.t > 0.35) { e.state = 'reload'; e.t = 0; }
      break;
    case 'reload':
      setFrame(e, 'reload');
      if (e.t > 0.6) { e.state = 'walk'; e.cd = rnd(1.4, 2.4); }
      break;
    case 'hurt':
      setFrame(e, 'hurt'); e.x += e.vx * dt; e.vx *= 0.85;
      if (e.t > 0.3) { e.state = 'walk'; e.cd = Math.max(e.cd, 0.6); }
      break;
    case 'stunned':
      setFrame(e, 'hurt');
      if (e.t > 1.3) { e.state = 'walk'; e.cd = 1; }
      break;
    case 'down':
      setFrame(e, e.t < 0.55 ? 'dead' : 'idle0');
      if (e.t > 0.9) { e.state = 'walk'; e.cd = 1; }
      break;
  }
  e.x = clamp(e.x, (cor.locked ? cor.aL : camX) - 80, (cor.locked ? cor.aR : camX + VW) + 80);
  e.z = clamp(e.z, LANE_MIN, LANE_MAX);
  place(e);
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
          if (e.k.boss && Math.random() < 0.35) { e.state = 'charge'; e.t = 0; e.vx = sgn(toP) * 230; sfx.roar(); }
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
      if (e.t > (e.k.boss ? 0.38 : 0.45)) { e.state = 'slash'; e.t = 0; e.hitDone = false; sfx.whoosh(); }
      break;
    case 'slash':
      setFrame(e, moveFrame(MOVES.g_slash, e.t));
      if (!e.hitDone && e.t > MOVES.g_slash.hit) {
        e.hitDone = true;
        const dx = (p.x - e.x) * e.face;
        if (dx > -10 && dx < (e.k.reach + 20) * s && Math.abs(p.z - e.z) < 17 * Math.max(s, e.k.boss ? 1.4 : 1)) {
          const r = hurtPlayer(e.dmg, e.x, 'slash');
          if (r === 'parry') { damageEnemy(e, 6, { kx: e.face * -60 }); if (!e.dead) { e.state = 'stunned'; e.t = 0; } break; }
        }
      }
      if (e.t > MOVES.g_slash.dur) { e.state = 'walk'; e.cd = rnd(0.9, 2) / Math.min(diff(), 1.8); }
      break;
    case 'charge':
      if (e.k.boss) setFrame(e, 'charge'); else loopFrame(e, 'walk', 2.5);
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
    case 'mblock': // the mime's invisible wall
      setFrame(e, 'block');
      if (e.t > 0.5) { e.state = 'walk'; e.cd = Math.min(e.cd, 0.3); }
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

// ---------------------------------------------------------------- update: projectiles, fire & items
let fires = [];
function igniteAt(x, z) {
  play('boom', 0.5, 1.4); sfx.splat(); shake(4);
  fxBurst(x, z, 20, PAL.fire, 40, 200, 2, 0.5);
  stamp(x, z, 22, ['#1b1411', '#241a16', '#2c201b']);
  fires.push({ x, z, t: 3.2, tick: 0 });
  popup('WHOOSH!', x, 60, 'big');
}
function updateFires(dt) {
  const st = stats();
  for (const f of fires) {
    f.t -= dt; f.tick -= dt;
    for (let i = 0; i < 4; i++) fine.add(f.x + rnd(-58, 58), f.z + rnd(-14, 14), rnd(0, 8), rnd(-10, 10), 0, rnd(60, 160), rnd(0.2, 0.5), 2, pick(PAL.fire));
    if (Math.random() < 0.2) fine.add(f.x + rnd(-40, 40), f.z, 30, rnd(-10, 10), 0, 0, 1.2, 3, pick(PAL.smoke));
    if (f.tick <= 0) {
      f.tick = 0.25;
      for (const e of enemies) if (!e.gone && Math.abs(e.x - f.x) < 62 && Math.abs(e.z - f.z) < 22 && e.y < 40) { e.burnT = 2; if (e.kind === 'monkey' && e.fuse < 0) e.fuse = 0.8; }
    }
  }
  fires = fires.filter(f => f.t > 0);
  for (const e of enemies) {
    if (e.gone || !(e.burnT > 0)) continue;
    e.burnT -= dt; e.redden = Math.floor(e.burnT * 14) % 2 === 0;
    if (Math.random() < 0.6) fine.add(e.x + rnd(-14, 14), e.z, e.y + rnd(20, e.h * e.scale), rnd(-20, 20), 0, rnd(40, 120), 0.35, 2, pick(PAL.fire));
    if (!e.dead) { e.hp -= 14 * st.dmg * dt; if (e.hp <= 0) { popup(pick(['BBQ!', 'WELL DONE!', 'CRISPY!']), e.x, 120, 'big red'); killEnemy(e, { kx: rnd(-200, 200), ky: 260, gib: Math.random() < 0.3 }); } }
  }
}
function updateLids(dt) {
  const p = player, st = stats();
  for (const l of lids) {
    if (l.kind !== 'lid') { // bricks and molotovs fly in an arc and break on the first thing they meet
      l.vy -= (l.kind === 'brick' ? G * 0.35 : G) * dt; l.x += l.vx * dt; l.y += l.vy * dt;
      l.mesh.rotation.z -= 14 * dt * sgn(l.vx);
      let hit = l.y <= 0 || l.x < camX - 20 || l.x > camX + VW + 20;
      for (const e of enemies) {
        if (hit || e.gone || e.dead) continue;
        if (Math.abs(e.x - l.x) < 26 * e.scale && Math.abs(e.z - l.z) < 18 * e.scale && l.y > e.y && l.y < e.y + e.h * e.scale) {
          hit = true;
          if (l.kind === 'brick') { damageEnemy(e, 28 * st.dmg, { kx: sgn(l.vx) * 300, ky: 220, src: 'brick', teeth: true }); popup('BRICKED!', e.x, 120, 'big'); }
        }
      }
      if (hit) {
        l.caught = true;
        if (l.kind === 'molotov') igniteAt(l.x, l.z);
        else { gibBurst(l.x, l.z, Math.max(l.y, 4), [C(0xa0442c), C(0x7a2e1c), C(0xc45a3a)], 8); play('punch3', 0.8, 0.7); }
        continue;
      }
      place(l); continue;
    }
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
        damageEnemy(e, 14 * st.dmg * st.lid, { kx: sgn(e.x - p.x) * 150, src: 'lid', gib: killing && Math.random() < 0.35 && !e.k.boss });
        if (killing && !e.gone && Math.random() < 0.3) popup('DECAPITATED!', e.x, 130, 'red');
      }
    }
    place(l);
  }
  for (const l of lids.filter(l => l.caught)) removeSprite(l);
  lids = lids.filter(l => !l.caught);
  updateFires(dt);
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
      else if (it.type === 'ammo') {
        const s = p.slot, w = WEAPONS[s.type];
        if (s.uses !== Infinity && (w.ammo || s.temp)) { s.uses += Math.ceil((w.ammo || w.temp) / 2); popup(`+AMMO (${s.uses})`, p.x, 150, 'big'); }
        else { p.rage = Math.min(100, p.rage + 25); popup('NO GUN. +25 RAGE', p.x, 150, 'big'); }
      } else {
        const w = WEAPONS[it.type];
        p.slot = { type: it.type, temp: true, uses: w.temp * (1 + perk('tetanus')) }; p.wcombo = 0;
        popup(`${w.name.toUpperCase()}! ${p.slot.uses} ${w.kind === 'GUN' ? 'SHOTS' : w.kind === 'THROW' ? 'THROWS' : 'HITS'}`, p.x, 150, 'big');
        if (Math.random() < 0.4) say(pick(QUIPS.weapon), 1.5);
      }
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
    if (cor.queue.length && cor.spawnT <= 0 && alive < Math.min(3 + Math.floor(run.level / 2) + (cor.elite ? 1 : 0), 7)) { spawnEnemy(cor.queue.shift()); cor.spawnT = rnd(0.5, 1.1); }
    if (!cor.queue.length && alive === 0) { cor.locked = false; cor.wi++; }
  }
  $('#go').classList.toggle('hide', cor.locked || mode !== 'play');
  if (!cor.locked && cor.wi >= cor.waves.length && p.x > cor.L - 70) corridorDone();
}

function corridorDone() {
  mode = 'perk';
  play('clear', 0.9);
  earn(10 * run.level * (cor.elite ? 2 : 1));
  const st = stats(); player.hp = Math.min(st.maxHp, player.hp + st.maxHp * 0.2);
  perkPick(cor.elite ? 2 : 1);
}
function perkPick(left) {
  const choices = PERKS.filter(pk => perk(pk.id) < pk.max).sort(() => Math.random() - 0.5).slice(0, 3);
  $('#perkTitle').textContent = left > 1 ? 'ELITE CLEARED - PICK TWO' : cor.boss ? 'BOSS DOWN!' : 'CORRIDOR CLEARED';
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
      if (left > 1) perkPick(left - 1); else afterCorridor();
    };
    box.appendChild(b);
  }
  show('#perkScr');
}

function afterCorridor() {
  run.trail.push(cor.kind);
  if (cor.boss) return worldDone();
  run.stop++;
  showDoors();
}

// ---------------------------------------------------------------- the fork: pick a door
const DOORS = {
  fight: { name: 'FIGHT', icon: 'door_fight', desc: 'A corridor full of goons. Caps and a perk.' },
  elite: { name: 'ELITE', icon: 'door_elite', desc: 'A nasty crowd. Double caps and TWO perks.' },
  shop: { name: 'RAT SHOP', icon: 'door_shop', desc: 'The rat set up a stand down here. Spend your caps.' },
  stash: { name: 'BEER STASH', icon: 'door_stash', desc: 'Heal 40% and fill up on rage.' },
  event: { name: 'WEIRD STUFF', icon: 'door_event', desc: 'Something smells... interesting.' },
  boss: { name: 'BOSS', icon: 'door_elite', desc: 'The trail leads here. Someone big is waiting.' },
};
function rollDoors() {
  if (run.stop >= STOPS) return ['boss'];
  const hurt = player.hp < stats().maxHp * 0.6;
  const pool = [['fight', 30], ['elite', run.stop > 0 ? 18 : 0], ['shop', 13], ['stash', hurt ? 24 : 10], ['event', 20]];
  const out = [];
  while (out.length < 3) {
    const opts = pool.filter(([t, wt]) => wt > 0 && !out.includes(t)), tot = opts.reduce((a, o) => a + o[1], 0);
    let r = rnd(tot);
    for (const [t, wt] of opts) { r -= wt; if (r <= 0) { out.push(t); break; } }
  }
  if (!out.includes('fight') && !out.includes('elite')) out[0] = 'fight';
  return out.sort(() => Math.random() - 0.5);
}
function renderTrail() {
  const box = $('#trail'); box.textContent = '';
  const w = curWorld();
  const name = document.createElement('b'); name.textContent = w.name + (run.loop ? ` · HOBO+ ${run.loop}` : ''); box.appendChild(name);
  const row = document.createElement('div'); row.className = 'nodes';
  for (let i = 0; i <= STOPS; i++) {
    const n = document.createElement('span');
    const done = i < run.trail.length, here = i === run.stop;
    n.className = 'node' + (done ? ' done' : '') + (here ? ' here' : '') + (i === STOPS ? ' boss' : '');
    const im = document.createElement('img'); im.alt = '';
    im.src = i === STOPS ? frameUrl(KINDS[w.boss].prefix + '_idle0') : done ? urls[DOORS[run.trail[i]].icon] : urls.door_event;
    n.appendChild(im); row.appendChild(n);
    if (i < STOPS) { const l = document.createElement('i'); l.className = done ? 'done' : ''; row.appendChild(l); }
  }
  box.appendChild(row);
}
function showDoors(saved) {
  mode = 'doors';
  run.doors = saved || rollDoors();
  checkpoint('doors');
  renderTrail();
  $('#doorTitle').textContent = run.stop >= STOPS ? 'THE BOSS AWAITS' : 'WHERE TO?';
  const box = $('#doorBox'); box.textContent = ''; box.className = 'doors';
  for (const t of run.doors) {
    const d = DOORS[t], b = document.createElement('button'); b.className = 'door ' + t;
    const im = document.createElement('img'); im.alt = ''; im.src = t === 'boss' ? frameUrl(KINDS[curWorld().boss].prefix + '_idle0') : urls[d.icon];
    const n = document.createElement('b'); n.textContent = t === 'boss' ? KINDS[curWorld().boss].name : d.name;
    const p = document.createElement('span'); p.textContent = d.desc;
    b.append(im, n, p);
    b.onclick = () => { sfx.click(); chooseDoor(t); };
    box.appendChild(b);
  }
  show('#doorScr');
}
function nextStop(t) { run.trail.push(t); run.stop++; showDoors(); }
function doorResult(title, text, then) {
  $('#doorTitle').textContent = title;
  const box = $('#doorBox'); box.textContent = ''; box.className = 'doors result';
  const p = document.createElement('p'); p.textContent = text;
  const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'CONTINUE';
  b.onclick = () => { sfx.click(); then(); };
  box.append(p, b);
}
function chooseDoor(t) {
  if (t === 'boss' && KINDS[curWorld().boss].final) { story('showdown', () => { run.level++; mode = 'play'; show(null); startCorridor('boss'); }); return; }
  if (t === 'fight' || t === 'elite' || t === 'boss') { run.level++; mode = 'play'; show(null); startCorridor(t); return; }
  if (t === 'shop') { openShop('journey'); return; }
  if (t === 'stash') {
    const st = stats(); player.hp = Math.min(st.maxHp, player.hp + st.maxHp * 0.4); player.rage = Math.min(100, player.rage + 50);
    play('burp', 0.9); updateHud();
    doorResult('BEER STASH', pick(['A whole crate of warm beer. You drink it all. Responsibly. (No.)', 'Six-pack hidden in a toilet tank. Room temperature. Perfect.', 'Someone\'s secret stash. Now YOUR secret stash.']) + `  +40% health, +rage.`, () => nextStop('stash'));
    return;
  }
  if (t === 'event') { runEvent(); }
}

// ---------------------------------------------------------------- weird stuff on the road
const randomPerk = () => { const ok = PERKS.filter(pk => perk(pk.id) < pk.max); if (!ok.length) return null; const pk = pick(ok); run.perks[pk.id] = perk(pk.id) + 1; return pk; };
const EVENTS = [
  { title: 'A SUSPICIOUS DUMPSTER', text: 'It hums softly. It smells like opportunity. And raccoon.', a: ['DIG IN', () => {
    const r = Math.random();
    if (r < 0.4) { const w = pick(['chainsaw', 'shotgun', 'nailbat', 'machete']); player.slot = { type: w, temp: true, uses: WEAPONS[w].ammo || 14 }; return `You pull out a ${WEAPONS[w].name}. Still works. Mostly.`; }
    if (r < 0.75) { earn(30 * (1 + run.loop)); return `A sock full of bottle caps! +${30 * (1 + run.loop)} caps. Don't smell it.`; }
    player.hp = Math.max(1, player.hp - 15); return 'A raccoon. It bites you. Twice. Then takes your sandwich. -15 health.';
  }], b: ['WALK AWAY', () => 'You walk away. The dumpster looks disappointed in you.'] },
  { title: 'HOBO FIGHT CLUB', text: 'Three hobos in a circle. "First rule: you pay in blood. Second rule: you learn something."', a: ['PAY 20 HEALTH', () => {
    player.hp = Math.max(1, player.hp - 20); const pk = randomPerk(); return pk ? `You lose a tooth and learn ${pk.name}.` : 'You lose a tooth and learn nothing. Classic.';
  }], b: ['DECLINE', () => '"Coward," they whisper. Respectfully.'] },
  { title: 'STREET PREACHER', text: '"REPENT! Or donate 25 caps and receive a MIRACLE."', a: ['DONATE 25', () => {
    if (save.caps < 25) return '"You\'re broke? Bless you anyway." Nothing happens.';
    save.caps -= 25; persist(); player.hp = stats().maxHp; return 'You feel... clean? Fully healed. Deeply uncomfortable.';
  }], b: ['IGNORE', () => 'He curses your shoes. They were already cursed.'] },
  { title: 'MYSTERY BEANS', text: 'An unlabeled can of beans. Warm. Pulsing slightly.', a: ['EAT THEM', () => {
    player.rage = 100;
    if (Math.random() < 0.5) { player.hp = Math.min(stats().maxHp, player.hp + 25); return 'Power. Gas. Mostly gas. +25 health and a full rage bottle.'; }
    player.hp = Math.max(1, player.hp - 10); return 'Your stomach declares war on you. -10 health, but your rage is FULL.';
  }], b: ['LEAVE THEM', () => 'You leave the beans. The beans remember.'] },
  { title: 'SCRATCH CARD', text: 'A lottery scratcher on the ground. A guy offers you a coin to scratch it with. For 10 caps.', a: ['PAY 10', () => {
    if (save.caps < 10) return 'You can\'t afford the coin. You scratch it with your beard. Nothing.';
    save.caps -= 10; if (Math.random() < 0.3) { earn(90 * (1 + run.loop)); return `WINNER! +${90 * (1 + run.loop)} caps. The coin guy cries.`; }
    persist(); return 'Nothing. Like always. Like life.';
  }], b: ['KEEP WALKING', () => 'You use it as a coaster later.'] },
  { title: 'SLEEPING DRUNK', text: 'A man passed out on a bench, hugging a full bottle like a baby.', a: ['TAKE THE BOTTLE', () => {
    player.rage = Math.min(100, player.rage + 60);
    if (Math.random() < 0.35) { player.hp = Math.max(1, player.hp - 12); return 'He wakes up and headbutts you. Fair. -12 health, +rage.'; }
    return 'Smooth. +rage. You are a terrible person. (+rage)';
  }], b: ['TUCK HIM IN', () => { earn(15); return 'You tuck him in with a newspaper. He tips you 15 caps in his sleep.'; }] },
];
function runEvent() {
  const ev = pick(EVENTS);
  $('#doorTitle').textContent = ev.title;
  const box = $('#doorBox'); box.textContent = ''; box.className = 'doors result';
  const p = document.createElement('p'); p.textContent = ev.text;
  const row = document.createElement('div'); row.className = 'row';
  for (const [label, fn] of [ev.a, ev.b]) {
    const b = document.createElement('button'); b.className = 'btn' + (fn === ev.b[1] ? ' alt' : ''); b.textContent = label;
    b.onclick = () => { sfx.click(); const txt = fn(); updateHud(); doorResult(ev.title, txt, () => nextStop('event')); };
    row.appendChild(b);
  }
  box.append(p, row);
}

// ---------------------------------------------------------------- the story, in comic panels
// [image, caption, voice line, music, sound cue]
const STORY = {
  intro: [['story_1', 'Lemme tell ya about my cart. A radio. A teddy. A blanket that only smells a LITTLE. And one last COLD beer. I was a rich man.', 'vo_1', 'story_calm', 'snore'],
    ['story_2', 'Then one night, some creep in a top hat rolls up. And while I\'m sleepin\' like a baby... he takes EVERYTHING.', 'vo_2', 'story_sneaky', 'cart'],
    ['story_3', 'I wake up. Cart\'s gone. Beer\'s gone. Tracks goin\' straight down into the subway. You just ruined a MAN\'S DAY!', 'vo_3', 'music_title', 'steam']],
  subway: [['story_4', 'The bug says he used my cart as a THRONE. Then he sold it for a train ticket. To the JUNGLE. Who sells a man\'s house for a vacation?', 'vo_4', 'story_calm', 'trainwhistle']],
  jungle: [['story_5', 'The alligator traded it to some egghead for a lifetime supply of handbags. A secret lab, inside a mountain. Great. Science. My one weakness.', 'vo_5', 'story_sneaky', 'labzap']],
  lab: [['story_6', 'A brain in a jar. Wearin\' a monocle. Sure, why not. He had an invitation... a party at the castle, hosted by Baron von Trash. Oh, I\'m comin\' to the party.', 'vo_6', 'story_sneaky', 'thunder']],
  showdown: [['story_7', 'And there he was. A raccoon. In a TOP HAT. Sittin\' on a throne of stolen carts, right next to MY cart. Hey, Baron... you\'re in my seat.', 'vo_7', 'music_final', 'door']],
  ending: [['story_8', 'We\'re together again, baby. The radio... the teddy... I\'m not cryin\'. It\'s castle dust.', 'vo_8', 'story_ending', 'cart'],
    ['story_9', 'Back home. Cardboard\'s still warm. And now... the beer. ...It\'s WARM. Eh. Still a beer.', 'vo_9', 'story_ending', 'bottle']],
};
const storyAssets = id => STORY[id].flatMap(p => [p[2], p[3]]);
let storyQ = null;
async function story(id, done) {
  mode = 'story';
  storyQ = { id, panels: STORY[id], i: 0, done, token: {} };
  const tok = storyQ.token;
  $('#storyTxt').textContent = '...'; $('#storyImg').src = urls[STORY[id][0][0]];
  show('#storyScr'); music('');
  // wait for the first panel's voice (briefly) so it starts on cue
  await Promise.race([Promise.all(storyAssets(id).slice(0, 2).map(loadSnd)), new Promise(r => setTimeout(r, 3500))]);
  storyAssets(id).forEach(loadSnd);
  if (storyQ && storyQ.token === tok) renderStory();
}
function renderStory() {
  const q = storyQ, [img, txt, vo, mus, cue] = q.panels[q.i];
  const im = $('#storyImg');
  im.src = urls[img]; im.classList.remove('kb'); void im.offsetWidth; im.classList.add('kb');
  // the caption types itself out while he talks
  const box = $('#storyTxt'); box.textContent = '';
  clearInterval(q.typeT); let n = 0;
  const len = voice(vo) || txt.length / 14;
  const step = Math.max(14, (len * 1000 * 0.8) / txt.length);
  q.typeT = setInterval(() => { n++; box.textContent = txt.slice(0, n); if (n >= txt.length) clearInterval(q.typeT); }, step);
  music(mus);
  if (cue) setTimeout(() => { if (storyQ === q) play(cue, 0.7); }, 250);
  $('#storyNext').textContent = q.i < q.panels.length - 1 ? 'NEXT' : 'GO';
  // move on by itself a moment after he finishes
  clearTimeout(q.autoT);
  q.autoT = setTimeout(() => { if (storyQ === q) storyNext(false); }, (len + 2.2) * 1000);
}
function storyNext(skip) {
  const q = storyQ; if (!q) return;
  clearTimeout(q.autoT); clearInterval(q.typeT);
  if (!skip && q.i < q.panels.length - 1) { q.i++; renderStory(); return; }
  voice(null);
  storyQ = null; q.done();
}
function worldDone() {
  const from = JOURNEY[run.wi];
  earn(50 * (1 + run.loop));
  run.wi++; run.stop = 0; run.trail = [];
  if (run.wi >= JOURNEY.length) { story('ending', victory); return; }
  story(from, () => { run.level++; mode = 'play'; show(null); startCorridor('fight'); });
}
function victory() {
  mode = 'over';
  save.wins = (save.wins || 0) + 1; save.maxLoop = Math.max(save.maxLoop || 0, run.loop + 1);
  save.best = Math.max(save.best, run.level); delete save.run; persist();
  $('#winTitle').textContent = run.loop ? `HOBO+ ${run.loop} CLEARED!` : 'YOU GOT YOUR CART BACK!';
  $('#winTxt').textContent = `${JOURNEY.length} worlds, ${run.kills} kills, +${run.caps} caps. HOBO+ ${run.loop + 1} unlocked: the same trail with nastier goons and fatter caps. That raccoon had friends...`;
  show('#winScr');
}

function gameOver() {
  mode = 'over';
  play('gameover', 1);
  save.best = Math.max(save.best, run.level); delete save.run; persist();
  $('#overTxt').textContent = `${curWorld().name}, stop ${Math.min(run.stop + 1, STOPS)}. ${run.kills} kills. +${run.caps} bottle caps (you have ${save.caps}).`;
  show('#overScr');
}

// ---------------------------------------------------------------- screens
const SCREENS = ['#loading', '#title', '#shopScr', '#perkScr', '#overScr', '#pauseScr', '#guideScr', '#doorScr', '#storyScr', '#winScr'];
let shopReturn = '#title';
const gameMusic = () => (cor && cor.bossEnt ? cor.bossEnt.k.music || 'music_boss' : curWorld().music);
function screenMusic(id) {
  if (id === '#title') music('music_title');
  else if (id === '#shopScr') music('music_shop');
  else if (id === '#overScr') setTimeout(() => { if (mode === 'over') music('music_title'); }, 2300);
  else if ((id === null || id === '#pauseScr' || id === '#doorScr') && run && mode !== 'over') music(gameMusic());
  else if (id === '#winScr') music('story_ending');
  if (AU.ctx) AU.music.gain.setTargetAtTime(save.music ? (id === '#pauseScr' ? 0.14 : 0.42) : 0, AU.ctx.currentTime, 0.2);
}
function show(id) {
  screenMusic(id);
  for (const s of SCREENS) $(s).classList.toggle('hide', s !== id);
  const playing = id === null;
  $('#hud').classList.toggle('hide', !playing);
  $('#controls').classList.toggle('hide', !playing);
}
function goHome() {
  clearActors(); fine.clear(); chunk.clear(); resetDecals(1600); camX = 0;
  $('#bossbar').classList.add('hide');
  Object.assign(player, { x: VW * 0.17, z: 0, y: 0, vx: 0, vy: 0, state: 'idle', t: 0, face: 1, inv: 0 });
  player.mesh.visible = true;
  titleScreen();
}
function titleScreen() {
  mode = 'title';
  setWorld(WORLDS[0]); buildScenery(WORLDS[0], VW * 2);
  $('#loopBtn').classList.toggle('hide', !save.maxLoop);
  $('#loopBtn').textContent = save.loopSel ? `HOBO+ ${save.loopSel}` : 'NORMAL';
  const r = save.run;
  $('#contBtn').classList.toggle('hide', !r);
  if (r) $('#contBtn').textContent = `CONTINUE ${r.level}`;
  $('#playBtn').textContent = r ? 'NEW RUN' : 'FIGHT';
  $('#titleCaps').textContent = save.caps;
  $('#titleBest').textContent = `Best: corridor ${save.best}`;
  show('#title');
}
// ---------------------------------------------------------------- the black-market shop
const KEEPER = {
  hi: ['Psst. Bottle caps only, pal.', 'Everything here fell off a truck.', 'No refunds. No questions.', "You look like you've had a rough day. Buy something."],
  buy: ['Pleasure doing business.', "Don't tell anyone where you got it.", 'Sold! No take-backs.'],
  poor: ["Come back when you're richer.", 'Caps first, chief.', "This ain't a charity."],
  equip: ['Good choice. Mostly.', 'Looks good on you. Sort of.', 'Go break something with it.'],
  locked: ['That belonged to the General. Bring me his tail first.'],
  skins: ['Fresh threads. Mostly fresh.', 'Pulled these out of a dumpster this morning.', 'Dress for the job you want. The job is punching.'],
  dress: ['Looking sharp. Smelling the same.', 'A whole new hobo.', 'Fits like a glove. A used glove.'],
};
const shopState = { tab: 'weapons', sel: 'lid' };
const KEEPER_LOOP = [[0, 1.4], [1, 0.14], [0, 1.1], [2, 0.18], [3, 0.4], [4, 0.9], [0, 0.9], [5, 0.28], [0, 0.12], [5, 0.28], [0, 0.12], [5, 0.3], [0, 1.2], [1, 0.14], [0, 0.6]];
const keeperAnim = { i: 0, t: 0, last: -1 };
function animKeeper(dt) {
  if ($('#shopScr').classList.contains('hide')) return;
  keeperAnim.t += dt;
  while (keeperAnim.t > KEEPER_LOOP[keeperAnim.i][1]) { keeperAnim.t -= KEEPER_LOOP[keeperAnim.i][1]; keeperAnim.i = (keeperAnim.i + 1) % KEEPER_LOOP.length; }
  const f = KEEPER_LOOP[keeperAnim.i][0];
  if (f !== keeperAnim.last) { keeperAnim.last = f; $('#keeper').src = urls['keeper' + f]; }
}
const keeperSay = t => { $('#keeperSay').textContent = t; };
const lockedW = id => WEAPONS[id].req === 'boss' && !save.bossKills;
function openShop(from) {
  shopReturn = from; shopState.sel = save.equip; keeperSay(pick(KEEPER.hi)); renderShop(); show('#shopScr');
}
function renderShop() {
  $('#shopCaps').textContent = save.caps;
  const tabs = $('#shopTabs'); tabs.textContent = '';
  for (const [id, label] of [['weapons', 'WEAPONS'], ['upgrades', 'UPGRADES'], ['skins', 'SKINS']]) {
    const b = document.createElement('button'); b.className = 'tab' + (shopState.tab === id ? ' on' : ''); b.textContent = label;
    b.onclick = () => { sfx.click(); shopState.tab = id; if (id === 'skins') keeperSay(pick(KEEPER.skins)); renderShop(); };
    tabs.appendChild(b);
  }
  const list = $('#shopList'); list.textContent = ''; list.className = 'shoplist ' + shopState.tab;
  requestAnimationFrame(() => { list.scrollTop = 0; });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  if (shopState.tab === 'weapons') {
    const id = shopState.sel, w = WEAPONS[id], owned = save.owned[id], locked = lockedW(id);
    // the selected weapon, held by the hobo, standing on a crate
    const det = el('div', 'wdetail');
    const pv = el('div', 'pv');
    const crate = el('img', 'crate'); crate.src = urls.crate; crate.alt = '';
    const hero = el('img', 'hero'); hero.src = urls['hero_' + (ARMED.includes(id) ? id + '_idle0' : 'idle0')]; hero.alt = '';
    if (locked) hero.style.filter = 'brightness(0)';
    pv.append(crate, hero);
    const wd = el('div', 'wd');
    wd.append(el('b', '', w.name), el('i', '', w.kind));
    wd.appendChild(el('p', '', w.desc));
    for (const [label, v] of [['POWER', w.power], ['SPEED', w.speed]]) {
      const r = el('div', 'stat', label); const bar = el('span');
      for (let k = 0; k < 5; k++) bar.appendChild(el('i', k < v ? 'on' : ''));
      r.appendChild(bar); wd.appendChild(r);
    }
    let label, can = true, act;
    if (locked) { label = 'BEAT THE BOSS'; can = false; }
    else if (!owned) { label = `BUY ${w.cost}`; act = () => { if (save.caps < w.cost) { keeperSay(pick(KEEPER.poor)); return false; } save.caps -= w.cost; save.owned[id] = true; save.equip = id; keeperSay(pick(KEEPER.buy)); return true; }; }
    else if (save.equip === id) { label = 'EQUIPPED'; can = false; }
    else { label = 'EQUIP'; act = () => { save.equip = id; keeperSay(pick(KEEPER.equip)); return true; }; }
    const btn = el('button', 'btn' + (owned ? ' alt' : ''), label); btn.disabled = !can;
    btn.onclick = () => {
      if (act && act()) { persist(); sfx.pick(); if (run && player && !player.slot.temp) { player.slot = loadout(); updateHud(); } } else sfx.click();
      renderShop();
    };
    wd.appendChild(btn);
    det.append(pv, wd); list.appendChild(det);
    // every weapon as a tile
    const tiles = el('div', 'wtiles');
    for (const k of Object.keys(WEAPONS)) {
      const t = el('button', 'wt' + (k === id ? ' on' : '')); t.setAttribute('aria-label', WEAPONS[k].name);
      const ic = el('img', 'ic'); ic.src = urls['icon_' + k]; ic.alt = ''; t.appendChild(ic);
      if (lockedW(k)) { t.classList.add('locked'); const lk = el('img', 'lk'); lk.src = urls.lock; lk.alt = ''; t.appendChild(lk); }
      else if (save.equip === k) { const st = el('img', 'badge'); st.src = urls.star; st.alt = ''; t.appendChild(st); }
      else if (!save.owned[k]) { const pr = el('span', 'pr'); const c = el('img'); c.src = urls.cap; c.alt = ''; pr.append(c, document.createTextNode(WEAPONS[k].cost)); t.appendChild(pr); }
      t.onclick = () => { sfx.click(); shopState.sel = k; if (lockedW(k)) keeperSay(pick(KEEPER.locked)); renderShop(); };
      tiles.appendChild(t);
    }
    list.appendChild(tiles);
  } else if (shopState.tab === 'upgrades') {
    for (const u of UPGRADES) {
      const lvl = save.up[u.id], cost = u.base * (lvl + 1), maxed = lvl >= u.max;
      const d = el('div', 'urow');
      const t = el('span', '', `${u.name}  ${lvl}/${u.max}`); t.appendChild(el('i', '', u.desc));
      const b = el('button', 'btn sm', maxed ? 'MAX' : `${cost}`); b.disabled = maxed;
      b.onclick = () => { if (save.caps < cost) { keeperSay(pick(KEEPER.poor)); sfx.click(); return; } save.caps -= cost; save.up[u.id]++; persist(); sfx.pick(); keeperSay(pick(KEEPER.buy)); renderShop(); };
      d.append(t, b); list.appendChild(d);
    }
  } else {
    const sk = SKINS.find(k => k.id === shopState.skin) || SKINS.find(k => k.id === save.skin) || SKINS[0];
    const owned = save.skins[sk.id];
    const det = el('div', 'wdetail');
    const pv = el('div', 'pv');
    const crate = el('img', 'crate'); crate.src = urls.crate; crate.alt = '';
    const hero = el('img', 'hero skinpv'); hero.src = urls['skin_' + sk.id] || urls.hero_idle0; hero.alt = '';
    pv.append(crate, hero);
    const wd = el('div', 'wd');
    wd.append(el('b', '', sk.name), el('i', '', 'OUTFIT'), el('p', '', sk.desc));
    let label, can = true, act;
    if (!owned) { label = `BUY ${sk.cost}`; act = () => { if (save.caps < sk.cost) { keeperSay(pick(KEEPER.poor)); return false; } save.caps -= sk.cost; save.skins[sk.id] = true; save.skin = sk.id; keeperSay(pick(KEEPER.dress)); return true; }; }
    else if (save.skin === sk.id) { label = 'WEARING'; can = false; }
    else { label = 'WEAR'; act = () => { save.skin = sk.id; keeperSay(pick(KEEPER.dress)); return true; }; }
    const btn = el('button', 'btn' + (owned ? ' alt' : ''), label); btn.disabled = !can;
    btn.onclick = async () => {
      if (act && act()) { persist(); sfx.pick(); btn.disabled = true; btn.textContent = '...'; await applySkin(); } else sfx.click();
      renderShop();
    };
    wd.appendChild(btn);
    det.append(pv, wd); list.appendChild(det);
    const tiles = el('div', 'wtiles skins');
    for (const k of SKINS) {
      const t = el('button', 'wt' + (k.id === sk.id ? ' on' : '')); t.setAttribute('aria-label', k.name);
      const ic = el('img', 'ic'); ic.src = urls['skin_' + k.id] || urls.hero_idle0; ic.alt = ''; t.appendChild(ic);
      if (save.skin === k.id) { const st = el('img', 'badge'); st.src = urls.star; st.alt = ''; t.appendChild(st); }
      else if (!save.skins[k.id]) { const pr = el('span', 'pr'); const c = el('img'); c.src = urls.cap; c.alt = ''; pr.append(c, document.createTextNode(k.cost)); t.appendChild(pr); }
      t.onclick = () => { sfx.click(); shopState.skin = k.id; renderShop(); };
      tiles.appendChild(t);
    }
    list.appendChild(tiles);
  }
}
function startRun() {
  try { document.documentElement.requestFullscreen?.().catch(() => {}); screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) { /* ignore */ }
  newRun();
}
const onTap = (id, fn) => $(id).addEventListener('click', () => { sfx.click(); fn(); });
onTap('#playBtn', () => (save.seenGuide ? startRun() : showGuide('#title', startRun)));
onTap('#guideBtn', () => showGuide('#title'));
onTap('#pauseGuide', () => showGuide('#pauseScr'));
onTap('#gClose', closeGuide);
onTap('#gNext', () => { if (guide.page < GUIDE.length - 1) { guide.page++; renderGuide(); } else closeGuide(); });
onTap('#againBtn', startRun);
onTap('#contBtn', () => { if (!save.run) return; try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) { /* ignore */ } continueRun(); });
onTap('#loopBtn', () => { save.loopSel = ((save.loopSel || 0) + 1) % ((save.maxLoop || 0) + 1); persist(); titleScreen(); });
onTap('#storyNext', () => storyNext(false));
onTap('#storySkip', () => storyNext(true));
onTap('#winHome', () => goHome());
onTap('#winShop', () => openShop('#title'));
onTap('#pauseShop', () => openShop('#pauseScr'));
onTap('#homeBtn', () => { mode = 'title'; goHome(); });
onTap('#shopBtn', () => openShop('#title'));
onTap('#overShop', () => openShop('#overScr'));
onTap('#shopBack', () => { if (shopReturn === '#title') titleScreen(); else if (shopReturn === 'journey') nextStop('shop'); else show(shopReturn); });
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
    ['hero_walk1', 'MOVE', 'Drag anywhere on the left half of the screen to walk left and right. The stick rests down in the ground.'],
    ['rb_jump', 'JUMP', 'Push the stick up, or tap the arrow. Hop over swings, charges and sniper shots. Kick in the air for a flying kick.'],
    ['btn_punch', 'PUNCH', 'Always your fists: jab, cross, uppercut. The third hit launches them into orbit.'],
    ['btn_kick', 'KICK', 'Slower but harder. Sends people flying into walls and into their friends.'],
    ['btn_blank', 'WEAPON', 'Uses whatever you hold, shown on the button: throws the lid, a brick or a Molotov, swings a bat, revs the chainsaw, fires the shotgun. Pick your weapon in the shop.'],
    ['btn_block', 'BLOCK', 'Hold to hide behind the lid. Tap it just before a hit lands to PARRY and stun the attacker.'],
    ['btn_rage', 'RAGE', 'Hitting and getting hit fills the beer bottle. When the button glows, tap it and spin into a berserk tornado.'],
  ] },
  { tab: 'PICKUPS', title: 'Stuff on the floor', note: 'Enemies drop these when they die. Walk over one to grab it.', rows: [
    ['items_burger', 'BURGER', 'Heals 30 health. Found in a bin. Still warm.'],
    ['items_beer', 'BEER', 'Fills 40% of the rage bottle.'],
    ['icon_ammo', 'AMMO BOX', 'Refills Molotovs and shotgun shells. Without a gun it gives rage instead.'],
    ['icon_nailbat', 'FLOOR WEAPONS', 'Pipes, and every weapon you own in the shop, drop from enemies. One takes over your WEAPON button until it breaks.'],
    ['icon_shotgun', 'BOSS LOOT', 'General Gator always drops a shotgun. Beat him once to unlock his chainsaw in the shop.'],
    ['cap', 'BOTTLE CAPS', 'Money. Earned for kills and cleared corridors, and you keep them when you die.'],
  ] },
  { tab: 'ENEMIES', title: 'Who wants a piece', rows: [
    ['gorilla_idle0', 'GORILLA MERC', 'Flashes red, then slashes with a machete. Block it, parry it, or hit him first.'],
    ['gorilla_idle1', 'SILVERBACK', 'Bigger, greyer and much tougher. Jungle only.', 'grey'],
    ['monkey_run0', 'DYNAMITE MONKEY', 'Lights its fuse and runs at you. Punch it away and it blows up whoever it lands near.'],
    ['toucan_idle0', 'TOUCAN SNIPER', 'Keeps his distance and aims a red laser. Step off the line or block before he fires.'],
    ['punk_idle0', 'SUBWAY PUNK', 'Swings a bike chain. Comes in packs in the Neon Subway.'],
    ['mime_idle0', 'THE MIME', 'Stops punches with an invisible wall. Kick him, uppercut him or use a weapon.'],
    ['boss_idle0', 'GENERAL GATOR', 'Jungle boss. Chainsaw swings and a charge. Dodge, then punish him.'],
    ['roach_idle0', 'KING ROACH', 'Subway boss. Huge reach and a nasty charge. Bring a slipper.'],
  ] },
  { tab: 'GOONS 2', title: 'Further down the trail', rows: [
    ['secbot_idle0', 'SECURITY BOT', 'Slow, armored tin can with a stun baton. Punches do less; kicks and weapons crack him open.'],
    ['clone_idle0', 'EVIL CLONE', 'Failed copies of you. Weak, fast and they come in crowds.'],
    ['intern_idle0', 'MAD INTERN', 'Aims a green ray gun at you from far away. Jump the beam or block it.'],
    ['noggin_idle0', 'PROF. NOGGIN', 'Lab boss. A brain in a jar on a robot body. Huge claw smashes and a rocket charge.'],
    ['skel_idle0', 'SKELETON KNIGHT', 'Falls apart when you beat him, then pulls himself back together once. Gib him to stop it.'],
    ['butler_idle0', 'GHOST BUTLER', 'Floats at you and smacks you with a silver tray. Very rude.'],
    ['witch_idle0', 'SWAMP WITCH', 'Cackles, then fires purple magic down the line. Jump it.'],
    ['baron_idle0', 'BARON VON TRASH', 'The thief. A giant raccoon in a top hat. He has your cart. Get it back.'],
  ] },
  { tab: 'A RUN', title: 'How a run works', rows: [
    ['hud_portrait', 'THE JOURNEY', 'Someone stole your cart. Follow the trail: Neon Subway, Jungle Temple, Secret Lab, Haunted Castle. Each world has 4 stops, then its boss.'],
    ['door_event', 'PICK A DOOR', 'After each stop choose where to go: a FIGHT, a tough ELITE (double caps, two perks), the RAT SHOP, a BEER STASH (heal) or WEIRD STUFF.'],
    ['card', 'PERK SIGNS', 'At the end of each corridor, pick 1 of 3 perks. They last for the whole run.'],
    ['tag', 'SAVED RUNS', 'Your run is saved at every stop. Beat the last boss to unlock HOBO+, a harder trail with fatter caps. Go HOME from the pause menu and CONTINUE later.'],
    ['keeper', 'THE RAT SHOP', 'Spend bottle caps on weapons, outfits and permanent upgrades. Your equipped weapon is restocked at the start of every corridor.'],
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
  const grid = document.createElement('div'); grid.className = 'grows' + (g.rows.length > 4 ? ' dense' : '');
  for (const [img, name, text, cls] of g.rows) {
    const r = document.createElement('div'); r.className = 'grow';
    const im = document.createElement('img'); im.src = frameUrl(img); im.alt = ''; if (cls) im.className = cls;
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
const hud = { hp: $('#hp i'), rage: $('#rage'), cor: $('#cor'), caps: $('#caps'), wImg: $('#weapon img'), wTxt: $('#weapon span'), boss: $('#bossbar i'), bRage: $('#bRage'), bW: $('#bWeapon'), bWImg: $('#bWeapon img'), bWTxt: $('#bWeapon span') };
let hudCache = '';
function updateHud() {
  const p = player, st = stats();
  const key = [Math.ceil(p.hp), Math.floor(p.rage), run.level, run.kills, save.caps, p.slot.type, p.slot.uses, p.hasLid, cor.bossEnt && Math.ceil(cor.bossEnt.hp)].join();
  if (key === hudCache) return; hudCache = key;
  hud.hp.style.transform = `scaleX(${clamp(p.hp / st.maxHp, 0, 1)})`;
  hud.rage.style.setProperty('--r', `${16 + p.rage * 0.84}%`);
  hud.rage.classList.toggle('full', p.rage >= 100); hud.bRage.classList.toggle('ready', p.rage >= 100);
  const s = p.slot, n = s.uses === Infinity ? '' : String(s.uses);
  hud.bWImg.src = urls['icon_' + s.type]; hud.bWTxt.textContent = n;
  hud.bW.classList.toggle('gone', (s.type === 'lid' && !p.hasLid) || s.uses <= 0);
  hud.bW.classList.toggle('temp', s.temp);
  hud.cor.textContent = `${curWorld().short} ${cor.boss ? 'BOSS' : `${Math.min(run.stop + 1, STOPS)}/${STOPS}`}  KILLS ${run.kills}`;
  hud.caps.textContent = save.caps;
  hud.wImg.src = urls['icon_' + s.type]; hud.wTxt.textContent = (WEAPONS[s.type].name + (n ? ' x' + n : '')).toUpperCase();
  if (cor.bossEnt) hud.boss.style.transform = `scaleX(${clamp(cor.bossEnt.hp / cor.bossEnt.maxHp, 0, 1)})`;
}
function skinUi() {
  const r = document.documentElement.style;
  const v = (n, k) => r.setProperty(n, `url(${urls[k]})`);
  v('--i-punch', 'btn_punch'); v('--i-kick', 'btn_kick'); v('--i-lid', 'btn_lid'); v('--i-block', 'btn_block'); v('--i-rage', 'btn_rage'); v('--i-pause', 'btn_pause');
  v('--r-punch', 'rb_punch'); v('--r-kick', 'rb_kick'); v('--r-block', 'rb_block'); v('--r-jump', 'rb_jump'); v('--r-rage', 'rb_rage'); v('--r-blank', 'rb_blank');
  v('--i-panel', 'panel'); v('--i-blank', 'btn_blank'); v('--i-shopbg', 'shop_bg'); v('--i-card', 'card'); v('--i-plate-red', 'plate_red'); v('--i-plate-dark', 'plate_dark');
  $('#portrait').src = urls.hud_portrait; $('#hp img').src = urls.hud_bar;
  for (const im of document.querySelectorAll('#rage img')) im.src = urls.hud_bottle;
  for (const im of document.querySelectorAll('img.cap')) im.src = urls.cap;
  $('#logo').src = urls.logo; $('#keeper').src = urls.keeper0;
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
    separate(dt);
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
  if (mode !== 'paused') { fine.update(dt); chunk.update(dt); amb.update(dt); }
  animKeeper(dt);
  // watchdog: the music should always be playing once audio runs
  if (AU.ctx && AU.ctx.state === 'running' && AU.want && !AU.track && SND[AU.want]) restartMusic();
  input.pressed = {};

  if (bubble.el && bubble.t > 0) {
    bubble.t -= dt;
    const [sx, sy] = toScreen(player.x, GROUND + player.z + player.h + 18); bubble.el.style.left = sx + 'px'; bubble.el.style.top = sy + 'px';
    if (bubble.t <= 0) bubble.el.style.display = 'none';
  }

  shakeT -= dt; const sh = shakeT > 0 ? shakeA : 0; if (shakeT <= 0) shakeA = 0;
  camera.position.x = Math.round(camX + rnd(-sh, sh)); camera.position.y = Math.round(rnd(-sh, sh));
  for (const s of strips) { s.mesh.position.set(camera.position.x + VW / 2, GROUND + s.dy + s.h / 2, 0); s.mesh.material.map.offset.x = (camX * s.speed) / s.w; }
  for (const s of scenery) { s.mesh.position.x = s.x + camera.position.x * (1 - s.speed) + (s.sway ? Math.sin(now / 900 + s.ph) * s.sway : 0); }
  ambient.update(dt, now);
  floor.position.set(camera.position.x + VW / 2, (GROUND + GO) / 2, 0);
  shade.position.set(camera.position.x + VW / 2, GROUND * 0.425, 0); floor.material.map.offset.x = camX / floor.userData.w;
  if (decalDirty) { dtex.needsUpdate = true; decalDirty = false; }
  renderer.render(scene, camera);
}

// test hook (used by the automated playtest)
window.TG = { keys, input, get mode() { return mode; }, get player() { return player; }, get enemies() { return enemies; }, get run() { return run; }, get cor() { return cor; }, AU, SND, spawnEnemy, spawnItem, WEAPONS, nextCorridor, corridorDone, chooseDoor, showDoors, worldDone, get save() { return save; }, get scenery() { return scenery; }, ambient };

// ---------------------------------------------------------------- home-screen app: play offline after the first load
if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:' && !location.hostname.endsWith('claudeusercontent.com')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// ---------------------------------------------------------------- boot
(async () => {
  resize();
  try { await loadAssets(); } catch (e) { $('#loadTxt').textContent = 'He refuses to wake up. Reload the page.'; console.error(e); return; }
  skinUi();
  fine = new Parts(2, 3500); chunk = new Parts(4, 700); amb = new Parts(3, 400, 0.6);
  buildBackdrop();
  resetDecals(1600);
  await applySkin();
  player = makePlayer(); Object.assign(player, { x: VW * 0.17, z: 0 }); place(player);
  for (let i = 0; i < 30; i++) stamp(rnd(1200), rnd(-8, 3), rnd(2, 7), ['#3c1210', '#4a1512']);
  titleScreen();
  requestAnimationFrame(t => { last = t; frame(t); });
})();
