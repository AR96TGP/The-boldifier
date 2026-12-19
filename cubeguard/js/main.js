// CubeGuard — screens, input routing and the main loop.
import * as THREE from './three.module.min.js';
import { MATERIALS, ENEMIES, SIM_DT, SHACK_HP, TIER3_WAVE, waveSpec, rewardFor, CENTER, ARENA } from './data.js';
import { bpStats, footprint } from './blueprint.js';
import { loadSave, writeSave, resetSave } from './save.js';
import { initAudio, sfx, music, setMuted } from './audio.js';
import { Orbit, Input } from './controls.js';
import { Arena } from './arena.js';
import { Builder } from './builder.js';
import { thumb } from './thumbs.js';

const $ = (id) => document.getElementById(id);
const S = loadSave();
let mode = 'title';             // title | place | build | raid
let speed = 1;
let picked = null;              // blueprint id picked from the tray
let selected = null;            // placed object uid
let editing = null;             // { bp: id|null, fromUid }
let drag = null;                // placement drag state
let resultPending = 0;
let weakSpot = null;            // block that broke first last raid (flashed on return)

// ---------- renderer ----------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camA = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
const camB = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
const arena = new Arena(renderer);
const builder = new Builder();
const orbitA = new Orbit(camA, { radius: 46, theta: 0.0, phi: 0.55, minR: 12, maxR: 62, maxPhi: 1.2 });
orbitA.panLimit = 12;
const orbitB = new Orbit(camB, { target: new THREE.Vector3(0, 1.6, 0), radius: 13, theta: 0.75, phi: 0.95, minR: 7, maxR: 22 });
const input = new Input(canvas);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  for (const c of [camA, camB]) { c.aspect = w / h; c.fov = w / h < 0.8 ? 56 : 42; c.updateProjectionMatrix(); }
  // fit most of the arena width on narrow screens
  const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camA.fov / 2)) * (w / h));
  const fitR = (ARENA * 0.5) / Math.tan(hHalf);
  orbitA.maxR = Math.max(50, fitR * 1.1);
  orbitA.defaultR = THREE.MathUtils.clamp(fitR * 0.78, 30, 64);
  if (!resize.done) { orbitA.radius = orbitA.defaultR; resize.done = true; }
}
window.addEventListener('resize', resize);
resize();

const bpMap = () => new Map(S.blueprints.map(b => [b.id, b]));
const save = () => writeSave(S);
const usedBudget = () => S.placed.reduce((a, p) => { const b = bpMap().get(p.bp); return a + (b ? bpStats(b.cubes).cost : 0); }, 0);
const t3 = () => S.wave >= TIER3_WAVE;

function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- screens ----------
function show(name) {
  mode = name;
  for (const id of ['title', 'place', 'build', 'raid']) $(id).hidden = id !== name;
  input.reset();
  if (name === 'build') { input.handler = buildHandler; music('music_build'); }
  else if (name === 'place') { input.handler = placeHandler; music('music_build'); refreshPlace(); }
  else if (name === 'raid') { input.handler = { orbit: orbitA }; music('music_raid'); }
  else { input.handler = { orbit: orbitA }; music('music_build'); refreshTitle(); }
}

function refreshTitle() {
  $('titleBest').querySelector('span').textContent = S.best ? 'Best: wave ' + S.best : 'Best: none yet';
  $('btnPlay').querySelector('span').textContent = S.wave > 1 || S.placed.length ? 'Continue' : 'Play';
  $('btnSoundT').classList.toggle('muted', S.muted);
}

function refreshPlace() {
  $('waveNum').textContent = S.wave;
  const used = usedBudget();
  $('budgetTxt').textContent = used + ' / ' + S.budget;
  $('budgetBar').style.width = Math.min(100, (used / S.budget) * 100) + '%';
  $('budgetBar').parentElement.parentElement.classList.toggle('over', used > S.budget);
  const spec = waveSpec(S.wave);
  arena.showArrows(spec.sides);
  arena.showRoutes(spec.sides);
  // introduce each enemy type the first time it shows up
  S.seenFoes = S.seenFoes || [];
  for (const k of ['runner', 'brute']) if (spec.counts[k] && !S.seenFoes.includes(k)) {
    S.seenFoes.push(k); save();
    toast(k === 'runner' ? 'New enemy: Runner. Fast, and slips through any gap.' : 'New enemy: Brute. Slow, but smashes straight through blocks.', 3400);
  }
  const names = { N: 'North', S: 'South', E: 'East', W: 'West' };
  let html = '<span class="chip dir">From ' + spec.sides.map(s => names[s]).join(' + ') + '</span>';
  for (const k of ['walker', 'runner', 'brute']) if (spec.counts[k]) html += `<span class="chip"><img src="ui/${k}.webp" alt="">${spec.counts[k]}</span>`;
  html += `<span class="chip">⏱ ${spec.duration}s</span>`;
  $('preview').innerHTML = html;
  renderTray();
  $('btnRaid').disabled = used > S.budget;
  $('selbar').hidden = !selected;
  $('cardbar').hidden = !picked || !!selected;
  if (picked) $('cardName').textContent = bpMap().get(picked)?.name || '';
  let hint = '';
  if (used > S.budget) hint = 'Over your cube budget. Remove or shrink a block.';
  else if (picked) hint = 'Tap the ground to place it';
  else if (S.tutorial && !S.placed.length) hint = 'Drag a block up onto the ground near the shack';
  else if (S.tutorial && S.placed.length && S.wave === 1) hint = 'Tap Start Raid when your layout is ready';
  $('placeHint').textContent = hint;
}

function renderTray() {
  const tray = $('tray');
  const remaining = S.budget - usedBudget();
  tray.innerHTML = '';
  const add = document.createElement('div');
  add.className = 'card add';
  add.innerHTML = '<img src="ui/build.webp" alt=""><span>New block</span>';
  add.addEventListener('click', () => { sfx('tap'); openBuilder(null); });
  tray.appendChild(add);
  for (const bp of S.blueprints) {
    const st = bpStats(bp.cubes);
    const c = document.createElement('div');
    c.className = 'card' + (st.cost > remaining ? ' too' : '') + (picked === bp.id ? ' picked' : '');
    c.innerHTML = `<em>${st.cost}</em><img alt="" src="${bp.cubes.length ? thumb(bp.cubes) : 'ui/blueprint.webp'}"><span></span>`;
    c.querySelector('span').textContent = bp.name;
    attachCard(c, bp);
    tray.appendChild(c);
  }
}

// Cards: tap to pick (then tap ground), or drag upward to place directly.
function attachCard(el, bp) {
  let sx = 0, sy = 0, id = null, started = false;
  el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; id = e.pointerId; started = false; });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id || started) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (dy < -16 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      started = true;
      try { el.releasePointerCapture?.(e.pointerId); } catch (_) {}
      beginDrag(bp, null, e);
    }
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!started && Math.hypot(e.clientX - sx, e.clientY - sy) < 10) {
      sfx('tap');
      selectObj(null);
      picked = picked === bp.id ? null : bp.id;
      refreshPlace();
    }
  });
  el.addEventListener('pointercancel', () => { id = null; });
}

// ---------- placement ----------
function ptFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top, nx: ((e.clientX - r.left) / r.width) * 2 - 1, ny: -((e.clientY - r.top) / r.height) * 2 + 1 };
}

function anchorFor(p, cubes, rot) {
  const c = arena.groundCell(p, camA);
  if (!c) return null;
  // centre the footprint under the finger, a little above so the finger doesn't hide it
  const fp = footprint(cubes, rot);
  let mx = 0, mz = 0; for (const [x, z] of fp) { mx += x; mz += z; }
  mx = Math.round(mx / fp.length); mz = Math.round(mz / fp.length);
  return { gx: c.x - mx, gz: c.z - mz };
}

function beginDrag(bp, uid, e) {
  const existing = uid ? S.placed.find(p => p.uid === uid) : null;
  const rot = existing ? existing.rot : 0;
  drag = { bp, uid, rot, gx: existing?.gx ?? 0, gz: existing?.gz ?? 0, ok: false, ignore: uid };
  if (existing) arena.objects.get(uid).mesh.visible = false;
  arena.setGhost(bp.cubes, rot);
  picked = null;
  $('cardbar').hidden = true;
  if (e) {
    const move = (ev) => dragMove(ptFromEvent(ev));
    const up = (ev) => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); dragEnd(ev.type !== 'pointercancel' && !overHud(ev.clientY)); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    dragMove(ptFromEvent(e));
  }
}

// true when a screen point is over the tray at the bottom (dropping there cancels)
function overHud(clientY) {
  const tray = document.querySelector('.tray-wrap');
  return !!tray && clientY > tray.getBoundingClientRect().top + 20;
}

function dragMove(p) {
  if (!drag) return;
  const a = anchorFor({ ...p, ny: p.ny + 0.06 }, drag.bp.cubes, drag.rot);
  if (!a) return;
  if (a.gx !== drag.gx || a.gz !== drag.gz) { drag.gx = a.gx; drag.gz = a.gz; }
  drag.ok = arena.canPlace(drag.bp.cubes, drag.gx, drag.gz, drag.rot, drag.ignore) && budgetOk(drag.bp, drag.uid);
  arena.moveGhost(drag.gx, drag.gz, drag.ok);
}

function budgetOk(bp, uid) {
  if (uid) return true; // moving an existing object costs nothing new
  return usedBudget() + bpStats(bp.cubes).cost <= S.budget;
}

function dragEnd(commit) {
  if (!drag) return;
  const d = drag; drag = null;
  arena.clearGhost();
  if (commit && d.ok) {
    if (d.uid) {
      const p = S.placed.find(q => q.uid === d.uid);
      p.gx = d.gx; p.gz = d.gz;
    } else {
      S.placed.push({ uid: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), bp: d.bp.id, gx: d.gx, gz: d.gz, rot: d.rot });
    }
    sfx('drop', { vol: 0.9 });
    save();
    relayout();
    if (d.uid) selectObj(d.uid);
  } else {
    if (commit && !budgetOk(d.bp, d.uid)) toast('Not enough cubes left for that block');
    else if (commit) toast("Can't place there");
    relayout();
    if (d.uid) selectObj(d.uid);
  }
  refreshPlace();
}

function relayout() {
  arena.setLayout(S.placed, bpMap());
  if (selected && !arena.objects.has(selected)) selected = null;
  arena.select(selected ? arena.objects.get(selected) : null);
}

function selectObj(uid) {
  selected = uid;
  arena.select(uid ? arena.objects.get(uid) : null);
  $('selbar').hidden = !uid;
  if (uid) { picked = null; $('cardbar').hidden = true; }
}

const placeHandler = {
  orbit: orbitA,
  onDown(p) {
    const o = arena.pickObject(p, camA);
    if (o) { this.pending = o.uid; return true; }
    this.pending = null;
    return false;
  },
  onDrag(p) {
    if (this.pending && !drag) {
      const pl = S.placed.find(q => q.uid === this.pending);
      const bp = pl && bpMap().get(pl.bp);
      if (bp) { selectObj(null); beginDrag(bp, pl.uid, null); }
    }
    if (drag) dragMove(p);
  },
  onUp(p) {
    if (drag) dragEnd(!overHud(p.y + canvas.getBoundingClientRect().top));
    else if (this.pending) { sfx('tap'); selectObj(selected === this.pending ? null : this.pending); refreshPlace(); }
    this.pending = null;
  },
  onCancel() { if (drag) dragEnd(false); this.pending = null; },
  onTap(p) {
    if (picked) {
      const bp = bpMap().get(picked);
      const a = bp && anchorFor(p, bp.cubes, 0);
      if (a && arena.canPlace(bp.cubes, a.gx, a.gz, 0) && budgetOk(bp, null)) {
        S.placed.push({ uid: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), bp: bp.id, gx: a.gx, gz: a.gz, rot: 0 });
        sfx('drop'); save(); relayout();
        if (!budgetOk(bp, null)) picked = null;
      } else {
        toast(bp && !budgetOk(bp, null) ? 'Not enough cubes left for that block' : "Can't place there");
        sfx('tap', { rate: 0.6 });
      }
      refreshPlace();
      return;
    }
    if (selected) { selectObj(null); refreshPlace(); }
  },
};

$('btnRotate').addEventListener('click', () => {
  const p = S.placed.find(q => q.uid === selected); if (!p) return;
  const bp = bpMap().get(p.bp);
  const nr = (p.rot + 1) & 3;
  // keep the footprint centre roughly in place
  const c0 = centreOf(bp.cubes, p.rot), c1 = centreOf(bp.cubes, nr);
  const gx = p.gx + Math.round(c0[0] - c1[0]), gz = p.gz + Math.round(c0[1] - c1[1]);
  for (const [ox, oz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (arena.canPlace(bp.cubes, gx + ox, gz + oz, nr, p.uid)) {
      p.rot = nr; p.gx = gx + ox; p.gz = gz + oz;
      sfx('rotate'); save(); relayout(); refreshPlace();
      return;
    }
  }
  sfx('tap', { rate: 0.6 }); toast('No room to rotate here');
});
function centreOf(cubes, rot) { const fp = footprint(cubes, rot); let x = 0, z = 0; for (const f of fp) { x += f[0]; z += f[1]; } return [x / fp.length, z / fp.length]; }

$('btnRemove').addEventListener('click', () => {
  S.placed = S.placed.filter(q => q.uid !== selected);
  sfx('erase'); selectObj(null); save(); relayout(); refreshPlace();
});
$('btnEditSel').addEventListener('click', () => {
  const p = S.placed.find(q => q.uid === selected); if (!p) return;
  sfx('tap'); openBuilder(p.bp);
});
$('btnCardEdit').addEventListener('click', () => { if (picked) { sfx('tap'); openBuilder(picked); } });
$('btnCardCopy').addEventListener('click', () => {
  const bp = bpMap().get(picked); if (!bp) return;
  const nb = { id: 'bp' + (S.nextId++), name: (bp.name + ' 2').slice(0, 14), cubes: bp.cubes.map(c => c.slice()) };
  S.blueprints.splice(S.blueprints.indexOf(bp) + 1, 0, nb);
  picked = nb.id; sfx('place'); save(); refreshPlace();
});
$('btnCardDel').addEventListener('click', () => {
  const bp = bpMap().get(picked); if (!bp) return;
  const n = S.placed.filter(p => p.bp === bp.id).length;
  confirmBox('Delete "' + bp.name + '"?', n ? `It is placed ${n} time${n > 1 ? 's' : ''} on the arena. Those will be removed too.` : 'This blueprint will be gone for good.', () => {
    S.blueprints = S.blueprints.filter(b => b.id !== bp.id);
    S.placed = S.placed.filter(p => p.bp !== bp.id);
    picked = null; sfx('erase'); save(); relayout(); refreshPlace();
  });
});

// ---------- builder ----------
function openBuilder(bpId) {
  const bp = bpId ? bpMap().get(bpId) : null;
  editing = { bp: bpId };
  builder.open(bp ? bp.cubes : []);
  builder.material = Math.min(builder.material, t3() ? 2 : 1);
  $('bpName').value = bp ? bp.name : 'Block ' + (S.blueprints.length + 1);
  $('btnErase').classList.remove('on');
  renderMats();
  selectObj(null); picked = null;
  orbitB.animateTo({ radius: 13, theta: 0.75, phi: 0.95 });
  show('build');
}

function renderMats() {
  const box = $('mats');
  box.innerHTML = '';
  MATERIALS.forEach((m, i) => {
    const b = document.createElement('button');
    const locked = i === 2 && !t3();
    b.className = 'mat' + (builder.material === i && !builder.erase ? ' on' : '') + (locked ? ' locked' : '');
    b.type = 'button';
    b.innerHTML = `<i style="background:${m.hex}"></i><small>${m.name} ${m.cost}</small>`;
    b.setAttribute('aria-label', `${m.name}: costs ${m.cost}, ${m.hp} HP`);
    b.addEventListener('click', () => {
      if (locked) { toast('Iron unlocks at wave ' + TIER3_WAVE); sfx('tap', { rate: 0.6 }); return; }
      builder.material = i; builder.erase = false; $('btnErase').classList.remove('on');
      sfx('tap'); renderMats();
      toast(`${m.name}: ${m.hp} HP per cube, costs ${m.cost}`, 1200);
    });
    box.appendChild(b);
  });
}

builder.onChange = (st) => {
  const remaining = S.budget - usedBudget() + (editing?.bp ? S.placed.filter(p => p.bp === editing.bp).length * bpStats(bpMap().get(editing.bp)?.cubes || []).cost : 0);
  $('bStats').innerHTML =
    `<div class="stat"><b>${st.count}</b>cubes</div>` +
    `<div class="stat"><b>${st.hp}</b>HP</div>` +
    `<div class="stat${st.cost > S.budget ? ' warn' : ''}"><b>${st.cost}</b>cost</div>` +
    `<div class="stat"><b>${st.w}×${st.d}</b>size</div>`;
  $('btnSave').disabled = st.count === 0;
};

const buildHandler = { orbit: orbitB, onTap(p) { builder.tap(p, camB); } };

$('btnErase').addEventListener('click', () => {
  builder.erase = !builder.erase;
  $('btnErase').classList.toggle('on', builder.erase);
  sfx('tap'); renderMats();
});
$('btnUndo').addEventListener('click', () => { if (!builder.undoLast()) sfx('tap', { rate: 0.6 }); });
$('btnClear').addEventListener('click', () => { if (builder.cubes.length) confirmBox('Clear all cubes?', '', () => { builder.clear(); sfx('erase'); }); });
$('btnBuildBack').addEventListener('click', () => {
  sfx('tap');
  const before = editing?.bp ? JSON.stringify(bpMap().get(editing.bp)?.cubes) : '[]';
  if (JSON.stringify(builder.cubes) !== before && builder.cubes.length) confirmBox('Leave without saving?', 'Your changes to this block will be lost.', () => show('place'));
  else show('place');
});
$('btnSave').addEventListener('click', () => {
  if (!builder.cubes.length) return;
  const name = ($('bpName').value || 'Block').trim().slice(0, 14) || 'Block';
  const cubes = builder.cubes.map(c => c.slice());
  let bp;
  if (editing?.bp && bpMap().get(editing.bp)) {
    bp = bpMap().get(editing.bp);
    bp.cubes = cubes; bp.name = name;
    // re-check placed copies: unedited blocks stay, edited copies must still fit around them
    let dropped = 0;
    arena.setLayout([], bpMap());
    const keep = [];
    for (const p of S.placed) if (p.bp !== bp.id) { keep.push(p); arena.addObject(p, bpMap().get(p.bp)); }
    for (const p of S.placed) {
      if (p.bp !== bp.id) continue;
      if (!arena.canPlace(bp.cubes, p.gx, p.gz, p.rot)) { dropped++; continue; }
      keep.push(p); arena.addObject(p, bp);
    }
    S.placed = keep;
    if (dropped) setTimeout(() => toast(`${dropped} placed cop${dropped > 1 ? 'ies' : 'y'} no longer fit and went back to the tray`, 2600), 300);
  } else {
    bp = { id: 'bp' + (S.nextId++), name, cubes };
    S.blueprints.push(bp);
    picked = bp.id;
  }
  sfx('win', { vol: 0.35, rate: 1.6 });
  save();
  relayout();
  show('place');
  toast('Saved "' + name + '"');
});

// ---------- raid ----------
$('btnRaid').addEventListener('click', () => {
  if (usedBudget() > S.budget) return;
  if (!S.placed.length) {
    confirmBox('Raid with no blocks?', 'Nothing will slow the enemies down.', startRaid);
    return;
  }
  startRaid();
});

function startRaid() {
  selectObj(null); picked = null;
  const spec = waveSpec(S.wave);
  relayout();
  arena.select(null);
  arena.startRaid(spec);
  speed = 1; $('speedTxt').textContent = '1x';
  sfx('raid', { vol: 0.9 });
  toast('Hold them off until the timer hits 0:00', 2200);
  orbitA.animateTo({ radius: Math.max(orbitA.minR, orbitA.radius * 0.82) });
  show('raid');
  updateRaidHud();
}

$('btnSpeed').addEventListener('click', () => {
  speed = speed === 1 ? 2 : 1;
  $('speedTxt').textContent = speed + 'x';
  sfx('tap');
});

function updateRaidHud() {
  const r = arena.raid; if (!r) return;
  const s = Math.ceil(r.left);
  $('timer').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  $('timer').classList.toggle('hurry', r.left <= 5 && r.left > 0);
  // enemies still to arrive, per type
  const left = { walker: 0, runner: 0, brute: 0 };
  for (let i = r.spawnI; i < r.spec.spawns.length; i++) left[r.spec.spawns[i].type]++;
  let html = '';
  for (const k of ['walker', 'runner', 'brute']) if (r.spec.counts[k]) html += `<span class="chip${left[k] ? '' : ' out'}"><img src="ui/${k}.webp" alt="">${left[k]}</span>`;
  if ($('foes').innerHTML !== html) $('foes').innerHTML = html;
  const f = Math.max(0, r.shackHp / SHACK_HP);
  const bar = $('shackBar');
  bar.style.width = (f * 100) + '%';
  bar.parentElement.classList.toggle('mid', f < 0.6 && f >= 0.3);
  bar.parentElement.classList.toggle('low', f < 0.3);
}

function finishRaid() {
  const r = arena.raid;
  const win = r.done === 'win';
  const integrity = Math.max(0, r.shackHp / SHACK_HP);
  const standing = r.placedCount ? (r.placedCount - r.broken) / r.placedCount : 0;
  $('resShack').textContent = Math.round(integrity * 100) + '%';
  $('resBlocks').textContent = r.placedCount ? Math.round(standing * 100) + '%' : '–';
  let note = '';
  if (win) {
    const reward = rewardFor(integrity, standing);
    const wasT3 = t3();
    const oldBest = S.best;
    S.best = Math.max(S.best, S.wave);
    S.wave++;
    S.budget += reward;
    $('resIcon').src = 'ui/trophy.webp';
    $('resTitle').textContent = `Wave ${S.wave - 1} survived!`;
    $('resReward').textContent = `+${reward} cubes`;
    $('resReward').hidden = false;
    if (!wasT3 && t3()) note = 'Iron cubes unlocked! They are the toughest material.';
    else if (S.wave - 1 > oldBest && oldBest > 0) note = 'New best!';
    $('btnNextTxt').textContent = 'Next wave';
    sfx('win');
    arena.burst(0, 3.2, 0, 0xf28c38, 18, 6, 0.9);
    arena.burst(0, 3.2, 0, 0x5b7a99, 18, 6, 0.9);
    arena.burst(0, 3.2, 0, 0xc6f432, 14, 6, 0.9);
  } else {
    $('resIcon').src = 'ui/shack.webp';
    $('resTitle').textContent = 'The shack fell';
    $('resReward').hidden = true;
    note = 'Your blocks and layout are kept. Patch the weak spot and try again.';
    $('btnNextTxt').textContent = 'Try again';
    sfx('lose');
  }
  if (r.firstBroken) {
    const o = arena.objects.get(r.firstBroken);
    const bp = o && bpMap().get(o.bp);
    const cx = o ? o.cells.reduce((a, c) => a + c[0], 0) / o.cells.length - CENTER : 0;
    const cz = o ? o.cells.reduce((a, c) => a + c[1], 0) / o.cells.length - CENTER : 0;
    const side = Math.abs(cx) > Math.abs(cz) ? (cx > 0 ? 'east' : 'west') : (cz > 0 ? 'south' : 'north');
    weakSpot = r.firstBroken;
    note = (note ? note + ' ' : '') + `Weak spot: your ${bp ? bp.name : 'block'} on the ${side} side broke first.`;
  }
  $('resNote').textContent = note;
  S.tutorial = false;
  save();
  $('result').hidden = false;
}

$('btnNext').addEventListener('click', () => {
  sfx('tap');
  $('result').hidden = true;
  arena.raid = null;
  arena.endRaidVisuals();
  relayout();
  orbitA.animateTo({ radius: orbitA.defaultR, target: new THREE.Vector3() });
  show('place');
  if (weakSpot && arena.objects.has(weakSpot)) { selectObj(weakSpot); refreshPlace(); }
  weakSpot = null;
});

// ---------- menus ----------
function confirmBox(title, text, yes) {
  $('confirmTitle').textContent = title;
  $('confirmText').textContent = text;
  $('confirm').hidden = false;
  confirmBox.yes = yes;
}
$('btnConfirmNo').addEventListener('click', () => { sfx('tap'); $('confirm').hidden = true; });
$('btnConfirmYes').addEventListener('click', () => { sfx('tap'); $('confirm').hidden = true; confirmBox.yes?.(); });

function setSound(m) {
  S.muted = m; setMuted(m); save();
  $('soundTxt').textContent = 'Sound: ' + (m ? 'off' : 'on');
  $('btnSoundT').classList.toggle('muted', m);
  $('btnSoundM').classList.toggle('muted', m);
}
$('btnSoundT').addEventListener('click', () => setSound(!S.muted));
$('btnSoundM').addEventListener('click', () => { setSound(!S.muted); sfx('tap'); });
$('btnMenu').addEventListener('click', () => { sfx('tap'); $('menu').hidden = false; });
$('btnResume').addEventListener('click', () => { sfx('tap'); $('menu').hidden = true; });
$('btnHow').addEventListener('click', () => { sfx('tap'); $('how').hidden = false; });
$('btnHowOk').addEventListener('click', () => { sfx('tap'); $('how').hidden = true; });
$('btnTitle').addEventListener('click', () => { sfx('tap'); $('menu').hidden = true; show('title'); });
$('btnReset').addEventListener('click', () => {
  confirmBox('Start over?', 'This clears your blocks, layout and wave progress. Your best wave stays.', () => {
    const best = S.best;
    Object.assign(S, resetSave());
    S.best = best; save();
    $('menu').hidden = true;
    relayout(); show('place');
    toast('Fresh start');
  });
});
$('btnPlay').addEventListener('click', () => {
  sfx('tap');
  orbitA.theta = ((orbitA.theta + Math.PI) % (Math.PI * 2)) - Math.PI;
  orbitA.animateTo({ theta: 0, phi: 0.55, radius: orbitA.defaultR, target: new THREE.Vector3() });
  relayout();
  show('place');
  if (S.tutorial && !S.seenHow) { S.seenHow = true; save(); $('how').hidden = false; }
});

// ---------- loop ----------
let last = performance.now(), acc = 0, hudT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (mode === 'build') {
    orbitB.update(dt);
    builder.frame(dt);
    renderer.render(builder.scene, camB);
    return;
  }
  if (mode === 'title') orbitA.theta += dt * 0.08;
  const R = arena.raid;
  if (mode === 'raid' && R && !R.done) {
    acc += dt * speed;
    let n = 0;
    while (acc >= SIM_DT && n < 10 && !R.done) { arena.step(); acc -= SIM_DT; n++; }
    if (n >= 10) acc = 0;
    hudT -= dt;
    if (hudT <= 0) { updateRaidHud(); hudT = 0.1; }
  } else acc = 0;
  if (mode === 'raid' && R && R.done && !R.resolved) {
    R.resolved = true;
    updateRaidHud();
    resultPending = 1.1;
  }
  if (resultPending > 0) {
    resultPending -= dt;
    if (resultPending <= 0) finishRaid();
  }
  orbitA.update(dt);
  arena.scene.fog.near = orbitA.radius * 0.9; arena.scene.fog.far = orbitA.radius * 2.2;
  if (arena.shake > 0) {
    arena.shake = Math.max(0, arena.shake - dt);
    const k = arena.shake * 0.9;
    camA.position.x += (Math.random() - 0.5) * k; camA.position.y += (Math.random() - 0.5) * k;
  }
  arena.frame(dt * (mode === 'raid' ? speed : 1), camA);
  renderer.render(arena.scene, camA);
}

// ---------- boot ----------
initAudio(S.muted);
setSound(S.muted);
relayout();
show('title');
requestAnimationFrame(loop);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__cg = { S, arena, builder, orbitA, orbitB, camA, camB, show, startRaid, waveSpec };
