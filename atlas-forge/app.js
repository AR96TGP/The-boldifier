// Atlas Forge app: tiled terrain renderer, vector overlay, gestures and UI.
(function () {
  'use strict';
  const { STYLES } = window.AtlasStyles;
  const { makeTerrain, clamp, smooth, mulberry32 } = window.AtlasCore;
  const W = window.AtlasWorld.W, H = window.AtlasWorld.H;
  const TILE = 256, ZMAX = 11, KM = 1.6; // one world unit is 1.6 km
  const ppuOf = (z) => (TILE / W) * Math.pow(2, z);

  const $ = (s) => document.querySelector(s);
  const canvas = $('#map');
  const ctx = canvas.getContext('2d');
  let vw = 0, vh = 0, dpr = 1;

  const state = {
    style: 'fantasy', seed: '', world: null, paths: null, worldId: 0,
    view: { cx: W / 2, cy: H / 2, s: 0.5 },
    layers: { labels: true, roads: true, borders: true, rivers: true, icons: true },
    selected: null, busy: false,
  };

  // ---------------------------------------------------------------- tiles
  const cache = new Map(); // key -> {cv, used}
  const inflight = new Map();
  let wanted = new Map(); // key -> {z,tx,ty,pri}
  let workers = [], fallbackTimer = null, mainT = null;

  function startWorkers() {
    const n = clamp((navigator.hardwareConcurrency || 4) - 1, 1, 4);
    try {
      for (let i = 0; i < n; i++) {
        const wk = new Worker('tile-worker.js');
        wk.busy = null;
        wk.onmessage = (ev) => onTile(wk, ev.data);
        wk.onerror = () => { workers = []; inflight.clear(); pump(); };
        workers.push(wk);
      }
    } catch (e) { workers = []; }
  }

  function initWorkers() {
    const w = state.world;
    const msg = { type: 'init', P: w.P, clim: w.clim, pal: STYLES[w.styleKey].pal, setl: w.settlements.map((s) => ({ x: s.x, y: s.y, r: s.r, a: s.a })), worldId: state.worldId };
    for (const wk of workers) { wk.postMessage(msg); wk.busy = null; }
    inflight.clear();
    cache.clear();
    mainT = makeTerrain(w.P, w.clim);
  }

  function onTile(wk, d) {
    wk.busy = null;
    inflight.delete(d.key);
    if (d.type === 'tile' && d.worldId === state.worldId) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = TILE;
      cv.getContext('2d').putImageData(new ImageData(d.px, TILE, TILE), 0, 0);
      cache.set(d.key, { cv, used: performance.now() });
      trimCache();
      requestDraw();
    }
    pump();
  }

  function trimCache() {
    if (cache.size < 220) return;
    const arr = [...cache.entries()].sort((a, b) => a[1].used - b[1].used);
    for (let i = 0; i < arr.length - 180; i++) {
      const [z] = arr[i][0].split('/');
      if (+z <= 2) continue; // keep overview tiles
      cache.delete(arr[i][0]);
    }
  }

  function nextWanted() {
    let best = null;
    for (const [k, t] of wanted) {
      if (cache.has(k) || inflight.has(k)) continue;
      if (!best || t.pri < best.pri) best = t;
    }
    return best;
  }

  function tileMsg(t) {
    const ppu = ppuOf(t.z);
    return { type: 'tile', key: t.key, worldId: state.worldId, ppu, x0: t.tx * TILE / ppu, y0: t.ty * TILE / ppu, N: TILE };
  }

  function pump() {
    if (!state.world) return;
    if (workers.length) {
      for (const wk of workers) {
        if (wk.busy) continue;
        const t = nextWanted();
        if (!t) break;
        wk.busy = t.key; inflight.set(t.key, 1);
        wk.postMessage(tileMsg(t));
      }
    } else if (!fallbackTimer) {
      // no workers available: paint on the main thread, one tile per tick
      fallbackTimer = setTimeout(function step() {
        fallbackTimer = null;
        const t = nextWanted();
        if (!t) return;
        const m = tileMsg(t);
        const px = window.AtlasCore.renderTile(mainT, state.world.P, STYLES[state.world.styleKey].pal, state.world.settlements, m.ppu, m.x0, m.y0, TILE);
        onTile({}, { type: 'tile', key: t.key, worldId: state.worldId, px });
      }, 0);
    }
  }

  // ---------------------------------------------------------------- view helpers
  const Zof = (s) => s / 0.55;
  const toScreen = (x, y) => [(x - state.view.cx) * state.view.s + vw / 2, (y - state.view.cy) * state.view.s + vh / 2];
  const toWorld = (sx, sy) => [(sx - vw / 2) / state.view.s + state.view.cx, (sy - vh / 2) / state.view.s + state.view.cy];
  const sMin = () => Math.min(vw / W, vh / H) * 0.85;
  const sMax = () => ppuOf(ZMAX) / dpr * 1.3;

  function clampView() {
    const v = state.view;
    v.s = clamp(v.s, sMin(), sMax());
    v.cx = clamp(v.cx, 0, W); v.cy = clamp(v.cy, 0, H);
  }

  // ---------------------------------------------------------------- paths
  function buildPaths(w) {
    const rivers = [];
    for (let b = 0; b < 8; b++) rivers.push(new Path2D());
    for (const r of w.rivers) {
      const p = r.pts;
      let curB = -1;
      for (let i = 0; i < p.length - 1; i++) {
        const b = clamp(Math.floor(Math.log2(Math.max(1, (p[i + 1][2] || p[i][2] || w.riverT) / w.riverT))), 0, 7);
        if (b !== curB) { rivers[b].moveTo(p[i][0], p[i][1]); curB = b; }
        rivers[b].lineTo(p[i + 1][0], p[i + 1][1]);
        if (i < p.length - 2) {
          const nb = clamp(Math.floor(Math.log2(Math.max(1, (p[i + 2][2] || w.riverT) / w.riverT))), 0, 7);
          if (nb !== b) curB = -1;
        }
      }
    }
    const lakes = new Path2D();
    for (const l of w.lakeLines) { lakes.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) lakes.lineTo(l[i][0], l[i][1]); lakes.closePath(); }
    const borders = new Path2D();
    for (const l of w.borders) { borders.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) borders.lineTo(l[i][0], l[i][1]); }
    const roads = [new Path2D(), new Path2D(), new Path2D()];
    for (const r of w.roads) { const p = roads[r.cls]; p.moveTo(r.pts[0][0], r.pts[0][1]); for (let i = 1; i < r.pts.length; i++) p.lineTo(r.pts[i][0], r.pts[i][1]); }
    const zones = new Path2D();
    for (const z of w.history.zones) for (const l of z.polys) { zones.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) zones.lineTo(l[i][0], l[i][1]); zones.closePath(); }
    return { rivers, lakes, borders, roads, zones, hasZones: w.history.zones.length > 0 };
  }

  // ---------------------------------------------------------------- drawing
  let drawQueued = false;
  function requestDraw() { if (!drawQueued) { drawQueued = true; requestAnimationFrame(draw); } }
  const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  let hitItems = [];
  let pulse = 0;

  function draw() {
    drawQueued = false;
    const w = state.world;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!w) { ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    const S = STYLES[w.styleKey], pal = S.pal, ui = S.ui;
    const v = state.view, s = v.s, Z = Zof(s);
    ctx.fillStyle = css(pal.deep);
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // --- terrain tiles
    const zf = Math.log2(s * dpr * W / TILE);
    const z = clamp(Math.ceil(zf - 0.2), 0, ZMAX);
    const ppu = ppuOf(z);
    const [wx0, wy0] = toWorld(0, 0), [wx1, wy1] = toWorld(vw, vh);
    const nT = Math.ceil(W * ppu / TILE), mT = Math.ceil(H * ppu / TILE);
    const tx0 = clamp(Math.floor(wx0 * ppu / TILE), 0, nT - 1), tx1 = clamp(Math.floor(wx1 * ppu / TILE), 0, nT - 1);
    const ty0 = clamp(Math.floor(wy0 * ppu / TILE), 0, mT - 1), ty1 = clamp(Math.floor(wy1 * ppu / TILE), 0, mT - 1);
    wanted = new Map();
    // overview tiles first so there is always something to show
    const oz = clamp(z - 3, 0, 2);
    {
      const op = ppuOf(oz), on = Math.ceil(W * op / TILE), om = Math.ceil(H * op / TILE);
      for (let ty = 0; ty < om; ty++) for (let tx = 0; tx < on; tx++) { const k = `${oz}/${tx}/${ty}`; wanted.set(k, { z: oz, tx, ty, key: k, pri: -1e9 + ty * on + tx }); }
    }
    const mcx = (wx0 + wx1) / 2 * ppu / TILE, mcy = (wy0 + wy1) / 2 * ppu / TILE;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const now = performance.now();
    let missing = 0;
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const k = `${z}/${tx}/${ty}`;
      const sx0 = Math.round(((tx * TILE / ppu - v.cx) * s + vw / 2) * dpr), sy0 = Math.round(((ty * TILE / ppu - v.cy) * s + vh / 2) * dpr);
      const sx1 = Math.round((((tx + 1) * TILE / ppu - v.cx) * s + vw / 2) * dpr), sy1 = Math.round((((ty + 1) * TILE / ppu - v.cy) * s + vh / 2) * dpr);
      const hit = cache.get(k);
      if (hit) { hit.used = now; ctx.drawImage(hit.cv, sx0, sy0, sx1 - sx0, sy1 - sy0); continue; }
      missing++;
      wanted.set(k, { z, tx, ty, key: k, pri: Math.hypot(tx + 0.5 - mcx, ty + 0.5 - mcy) });
      // fall back to the closest cached ancestor
      for (let up = 1; up <= z; up++) {
        const pz = z - up, ptx = tx >> up, pty = ty >> up;
        const pk = `${pz}/${ptx}/${pty}`;
        const ph = cache.get(pk);
        if (!ph) continue;
        const f = 1 << up, sub = TILE / f;
        ctx.drawImage(ph.cv, (tx - ptx * f) * sub, (ty - pty * f) * sub, sub, sub, sx0, sy0, sx1 - sx0, sy1 - sy0);
        ph.used = now;
        break;
      }
    }
    state.missing = missing;
    // prefetch one zoom level out around the view, cheaply
    pump();

    // --- vector layers in world space
    const k = dpr * s;
    ctx.setTransform(k, 0, 0, k, dpr * (vw / 2 - v.cx * s), dpr * (vh / 2 - v.cy * s));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const P = state.paths;
    if (state.layers.rivers) {
      ctx.strokeStyle = ui.river;
      for (let b = 0; b < 8; b++) {
        const minZ = [1.7, 1.1, 0.6, 0, 0, 0, 0, 0][b];
        if (Z < minZ) continue;
        const fade = clamp((Z - minZ) / 0.6, 0, 1);
        ctx.globalAlpha = minZ ? fade : 1;
        ctx.lineWidth = Math.max(0.12 * Math.pow(1.55, b), (0.55 + b * 0.22) / s);
        ctx.stroke(P.rivers[b]);
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = ui.lake;
    ctx.fill(P.lakes, 'evenodd');
    ctx.strokeStyle = ui.lakeEdge; ctx.lineWidth = 0.9 / s; ctx.globalAlpha = 0.7;
    ctx.stroke(P.lakes);
    ctx.globalAlpha = 1;

    if (state.layers.borders && P.hasZones) {
      // disputed land: hatched in the border colour
      ctx.save();
      ctx.clip(P.zones, 'evenodd');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = ui.border; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.1;
      ctx.beginPath();
      const off = ((v.cx + v.cy) * s) % 9;
      for (let d = -vh - off; d < vw + 9; d += 9) { ctx.moveTo(d, 0); ctx.lineTo(d + vh, vh); }
      ctx.stroke();
      ctx.restore();
      ctx.setTransform(k, 0, 0, k, dpr * (vw / 2 - v.cx * s), dpr * (vh / 2 - v.cy * s));
      ctx.strokeStyle = ui.border; ctx.lineWidth = 1 / s; ctx.globalAlpha = 0.7; ctx.setLineDash([2 / s, 3 / s]);
      ctx.stroke(P.zones); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    if (state.layers.borders) {
      ctx.strokeStyle = ui.borderBand; ctx.lineWidth = Math.max(5, Math.min(9, 3 + Z)) / s;
      ctx.stroke(P.borders);
      ctx.strokeStyle = ui.border; ctx.lineWidth = 1.3 / s;
      ctx.setLineDash([7 / s, 4 / s, 1.5 / s, 4 / s]);
      ctx.stroke(P.borders);
      ctx.setLineDash([]);
    }
    if (state.layers.roads) drawRoads(ui, s, Z, P.roads);

    // --- icons and labels in screen space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hitItems = [];
    if (state.layers.labels || state.layers.icons) drawLabels(w, S, ui, Z);

    if (state.selected) {
      const [x, y] = toScreen(state.selected.x, state.selected.y);
      const r = 13 + Math.sin(pulse) * 2.5;
      ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.stroke();
    }

    if (ui.vignette) {
      const g = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.35, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.62);
      g.addColorStop(0, 'rgba(50,30,10,0)');
      g.addColorStop(1, `rgba(50,30,10,${ui.vignette})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    }
    drawScale(ui, s);
    updateStatus();
  }

  function drawRoads(ui, s, Z, R) {
    const f = clamp(Math.pow(Z, 0.35), 0.8, 2.4);
    const kind = ui.icon;
    const stroke = (p, col, wpx, dash) => {
      ctx.strokeStyle = col; ctx.lineWidth = wpx * f / s;
      if (dash) ctx.setLineDash(dash.map((d) => d * f / s));
      ctx.stroke(p);
      if (dash) ctx.setLineDash([]);
    };
    if (kind === 'modern') {
      if (Z > 2.6) { stroke(R[2], ui.roadCase, 1.6); stroke(R[2], ui.road[2], 0.8); }
      if (Z > 0.9) { stroke(R[1], ui.roadCase, 2.6); stroke(R[1], ui.road[1], 1.5); }
      stroke(R[0], ui.roadCase, 3.4); stroke(R[0], ui.road[0], 2);
    } else if (kind === 'hex') {
      ctx.globalAlpha = 0.25; stroke(R[0], ui.road[0], 5); stroke(R[1], ui.road[1], 3.5); ctx.globalAlpha = 1;
      stroke(R[0], ui.road[0], 1.4); if (Z > 1) stroke(R[1], ui.road[1], 0.9, [3, 3]); if (Z > 2.6) stroke(R[2], ui.road[2], 0.6, [1, 3]);
    } else if (kind === 'waste') {
      stroke(R[0], ui.roadCase, 3); stroke(R[0], ui.road[0], 1.4, [6, 4]);
      if (Z > 1) { stroke(R[1], ui.roadCase, 2.2); stroke(R[1], ui.road[1], 1, [4, 4]); }
      if (Z > 2.6) stroke(R[2], ui.road[2], 0.8, [1, 3]);
    } else {
      ctx.globalAlpha = 0.85;
      stroke(R[0], ui.road[0], 1.5, [6, 3.5]);
      if (Z > 1) stroke(R[1], ui.road[1], 1.1, [4, 3]);
      if (Z > 2.6) stroke(R[2], ui.road[2], 0.9, [1, 2.6]);
      ctx.globalAlpha = 1;
    }
  }

  function drawScale(ui, s) {
    const target = 110 / s * KM; // km for ~110 px
    const pow = Math.pow(10, Math.floor(Math.log10(target)));
    const nice = [1, 2, 5, 10].map((m) => m * pow).filter((x) => x <= target).pop() || pow;
    const px = nice / KM * s;
    const x = 14 + (window.visualViewport ? 0 : 0), y = vh - bottomInset() - 18;
    ctx.fillStyle = 'rgba(15,18,22,0.55)';
    ctx.fillRect(x - 6, y - 16, px + 12, 24);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y); ctx.lineTo(x + px, y); ctx.lineTo(x + px, y - 4); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '600 10.5px Barlow, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(nice >= 1 ? `${nice} km` : `${nice * 1000} m`, x, y - 6);
  }

  function bottomInset() { const el = $('#dock'); return el ? el.getBoundingClientRect().height + 12 : 0; }

  // ---- text helpers
  function spacedWidth(text, sp) {
    let w = 0; for (const ch of text) w += ctx.measureText(ch).width + sp; return w - sp;
  }
  function drawSpaced(text, x, y, sp, ang, haloCol, haloW, fillCol) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang || 0);
    const tw = spacedWidth(text, sp);
    let cx = -tw / 2;
    const chars = [...text];
    const ws = chars.map((c) => ctx.measureText(c).width);
    if (haloCol) {
      ctx.strokeStyle = haloCol; ctx.lineWidth = haloW; ctx.lineJoin = 'round';
      let hx = cx; chars.forEach((c, i) => { ctx.strokeText(c, hx, 0); hx += ws[i] + sp; });
    }
    ctx.fillStyle = fillCol;
    chars.forEach((c, i) => { ctx.fillText(c, cx, 0); cx += ws[i] + sp; });
    ctx.restore();
    return tw;
  }

  function overlaps(b, placed) {
    for (const p of placed) if (b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]) return true;
    return false;
  }

  function drawLabels(w, S, ui, Z) {
    const items = [];
    const tierZ = [0, 0.8, 1.6, 3.2];
    const margin = 60;
    const onScreen = (x, y, m) => x > -m && y > -m && x < vw + m && y < vh + m;
    for (const st of w.settlements) {
      if (Z < tierZ[st.tier]) continue;
      const [x, y] = toScreen(st.x, st.y);
      if (!onScreen(x, y, margin)) continue;
      items.push({ kind: 'setl', ref: st, x, y, pr: [95, 80, 50, 20][st.tier] });
    }
    for (const p of w.pois) {
      if (Z < 1.9) continue;
      const [x, y] = toScreen(p.x, p.y);
      if (!onScreen(x, y, margin)) continue;
      items.push({ kind: 'poi', ref: p, x, y, pr: 30 });
    }
    if (state.layers.labels) for (const l of w.labels) {
      if (l.minZ && Z < l.minZ) continue;
      if (l.type === 'region' && Z > 7) continue;
      const [x, y] = toScreen(l.x, l.y);
      if (!onScreen(x, y, 300)) continue;
      items.push({ kind: 'label', ref: l, x, y, pr: l.pr });
    }
    items.sort((a, b) => b.pr - a.pr);
    const placed = [];
    const regionF = ui.regionFont || ui.labelFont;
    ctx.textBaseline = 'middle';
    for (const it of items) {
      if (it.kind === 'label') {
        const l = it.ref;
        let size, font, col, halo, hw = 3, sp = 0, upper = false, italic = false;
        if (l.type === 'region') { size = clamp(12 + Math.log2(Math.max(1, Z)) * 3.2, 12, 22) * l.size; font = regionF; col = ui.region; halo = ui.regionHalo; sp = size * 0.28; upper = true; hw = 3.5; }
        else if (l.type === 'sea') { size = clamp(12 + Math.log2(Math.max(1, Z)) * 2, 11, 19) * l.size; font = ui.labelFont; col = ui.water; halo = ui.waterHalo; sp = size * 0.18; italic = true; hw = 2.5; }
        else if (l.type === 'lake') { size = 10.5; font = ui.labelFont; col = ui.water; halo = ui.waterHalo; italic = true; sp = 0.5; hw = 2.5; }
        else if (l.type === 'range') { size = clamp(10 + Math.log2(Math.max(1, Z)) * 1.5, 10, 15) * l.size; font = ui.labelFont; col = ui.mountain; halo = ui.icon === 'modern' ? 'rgba(60,40,20,0.6)' : ui.halo; sp = size * 0.35; upper = true; hw = 2.5; }
        else if (l.type === 'disputed') { size = 10.5; font = regionF; col = ui.region; halo = ui.regionHalo; sp = 2.2; upper = true; italic = true; hw = 2.5; }
        else { size = clamp(10 + Math.log2(Math.max(1, Z)), 10, 14) * l.size; font = ui.labelFont; col = l.type === 'forest' ? (ui.icon === 'modern' ? '#e8f2d8' : ui.label) : ui.label; halo = l.type === 'forest' && ui.icon === 'modern' ? 'rgba(20,50,20,0.6)' : ui.halo; italic = true; sp = size * 0.15; hw = 2.5; }
        const text = upper ? l.text.toUpperCase() : l.text;
        ctx.font = `${italic ? 'italic ' : ''}${l.type === 'region' ? 600 : 500} ${size.toFixed(1)}px ${font}, serif`;
        const ang = l.ang || 0;
        const tw = spacedWidth(text, sp);
        const hwid = Math.abs(Math.cos(ang)) * tw / 2 + Math.abs(Math.sin(ang)) * size / 2 + 2;
        const hhei = Math.abs(Math.sin(ang)) * tw / 2 + Math.abs(Math.cos(ang)) * size / 2 + 2;
        const box = [it.x - hwid, it.y - hhei, it.x + hwid, it.y + hhei];
        if (box[0] < 4 || box[1] < 4 || box[2] > vw - 4 || box[3] > vh - 4 || overlaps(box, placed)) continue;
        placed.push(box);
        const fade = l.type === 'region' ? clamp((7 - Z) / 2, 0, 1) : 1;
        ctx.globalAlpha = fade;
        drawSpaced(text, it.x, it.y, sp, ang, halo, hw, col);
        ctx.globalAlpha = 1;
        continue;
      }
      // settlements and points of interest
      const r = it.ref;
      const tier = it.kind === 'poi' ? 4 : r.tier;
      const iconR = [8, 6, 4, 2.6, 6][tier];
      const ibox = [it.x - iconR, it.y - iconR, it.x + iconR, it.y + iconR];
      let size = [14, 12.5, 11.5, 10.5, 10.5][tier] + (tier < 4 ? clamp(Math.log2(Math.max(1, Z / 3)), 0, 2) : 0);
      const weight = tier === 0 ? 700 : tier === 1 ? 600 : 500;
      ctx.font = `${it.kind === 'poi' ? 'italic ' : ''}${weight} ${size.toFixed(1)}px ${ui.labelFont}, serif`;
      const text = tier === 0 && ui.icon !== 'modern' && ui.labelFont.includes('Cinzel') ? r.name : r.name;
      const tw = ctx.measureText(text).width;
      const gap = iconR + 4;
      const opts = [[gap, 0, 'left'], [-gap, 0, 'right'], [0, -gap - size * 0.4, 'center'], [0, gap + size * 0.4, 'center']];
      let chosen = null;
      if (state.layers.labels) {
        for (const [ox, oy, al] of opts) {
          const lx = it.x + ox, ly = it.y + oy;
          const x0 = al === 'left' ? lx : al === 'right' ? lx - tw : lx - tw / 2;
          const b = [x0 - 2, ly - size / 2 - 1, x0 + tw + 2, ly + size / 2 + 1];
          if (b[0] > 2 && b[2] < vw - 2 && !overlaps(b, placed) && !overlaps(ibox, placed)) { chosen = { lx, ly, al, b }; break; }
        }
      }
      if (!chosen && (tier >= 2 || overlaps(ibox, placed))) continue;
      placed.push(ibox);
      if (state.layers.icons) {
        drawIcon(ui.icon, it.x, it.y, tier, ui, r);
        if (r.oldCapital) { ctx.save(); ctx.setLineDash([2.5, 2.5]); ctx.lineWidth = 1.3; ctx.strokeStyle = ui.label; ctx.beginPath(); ctx.arc(it.x, it.y, iconR + 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      }
      hitItems.push({ x: it.x, y: it.y, ref: r, kind: it.kind });
      if (chosen) {
        placed.push(chosen.b);
        ctx.textAlign = chosen.al;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = ui.halo; ctx.lineWidth = tier === 0 ? 3.5 : 3;
        ctx.strokeText(text, chosen.lx, chosen.ly);
        ctx.fillStyle = ui.label;
        ctx.fillText(text, chosen.lx, chosen.ly);
      }
    }
    ctx.textAlign = 'left';
  }

  // ---- settlement glyphs
  function drawIcon(kind, x, y, tier, ui, ref) {
    ctx.save();
    ctx.lineJoin = 'miter';
    if (tier === 4) {
      if (ref.icon === 'peak') {
        ctx.fillStyle = ui.icon === 'modern' ? '#fff' : ui.icon === 'hex' ? '#ffd7f4' : ui.icon === 'waste' ? '#f4ead2' : '#3b2a1a';
        ctx.strokeStyle = ui.icon === 'modern' || ui.icon === 'hex' || ui.icon === 'waste' ? 'rgba(0,0,0,0.6)' : 'rgba(245,232,200,0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, y - 5.5); ctx.lineTo(x + 5, y + 3.5); ctx.lineTo(x - 5, y + 3.5); ctx.closePath(); ctx.stroke(); ctx.fill();
      } else if (ref.icon === 'ruin' || ref.icon === 'battle') {
        const dark = ui.icon === 'modern' || ui.icon === 'hex' || ui.icon === 'waste';
        const fg = dark ? '#f2ead8' : '#3b2a1a', bg = dark ? 'rgba(0,0,0,0.65)' : 'rgba(245,232,200,0.9)';
        const sz = ref.big ? 7.5 : 5.5;
        const path = () => {
          ctx.beginPath();
          if (ref.icon === 'ruin') {
            // broken columns on a base
            ctx.moveTo(x - sz, y + sz * 0.7); ctx.lineTo(x + sz, y + sz * 0.7);
            ctx.moveTo(x - sz * 0.6, y + sz * 0.7); ctx.lineTo(x - sz * 0.6, y - sz * 0.8);
            ctx.moveTo(x, y + sz * 0.7); ctx.lineTo(x, y - sz * 0.25);
            ctx.moveTo(x + sz * 0.6, y + sz * 0.7); ctx.lineTo(x + sz * 0.6, y - sz * 0.55);
            ctx.moveTo(x - sz * 0.85, y - sz * 0.8); ctx.lineTo(x - sz * 0.2, y - sz * 0.8);
          } else {
            ctx.moveTo(x - sz, y - sz); ctx.lineTo(x + sz, y + sz); ctx.moveTo(x + sz, y - sz); ctx.lineTo(x - sz, y + sz);
            ctx.moveTo(x - sz, y + sz * 0.45); ctx.lineTo(x - sz * 0.45, y + sz); ctx.moveTo(x + sz, y + sz * 0.45); ctx.lineTo(x + sz * 0.45, y + sz);
          }
        };
        ctx.lineCap = 'round';
        path(); ctx.strokeStyle = bg; ctx.lineWidth = 4.2; ctx.stroke();
        path(); ctx.strokeStyle = fg; ctx.lineWidth = 1.7; ctx.stroke();
      } else {
        star(x, y, 6, 2.2);
        ctx.fillStyle = ui.icon === 'hex' ? '#ff9df0' : ui.icon === 'waste' ? '#ffb347' : ui.icon === 'modern' ? '#ffcf3f' : '#8a1f1f';
        ctx.strokeStyle = ui.icon === 'modern' || ui.icon === 'hex' || ui.icon === 'waste' ? 'rgba(0,0,0,0.7)' : 'rgba(245,232,200,0.9)';
        ctx.lineWidth = 1.2; ctx.stroke(); ctx.fill();
      }
      ctx.restore(); return;
    }
    const ink = '#2b1d10', paper = '#f3e6c4';
    if (kind === 'modern') {
      const R = [5.5, 4.2, 2.9, 1.9][tier];
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.fillStyle = tier < 2 ? '#fff' : '#3a3d42'; ctx.fill();
      ctx.lineWidth = tier < 2 ? 1.6 : 1; ctx.strokeStyle = tier < 2 ? '#1d2126' : 'rgba(255,255,255,0.9)'; ctx.stroke();
      if (tier === 0) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fillStyle = '#1d2126'; ctx.fill(); }
    } else if (kind === 'hex') {
      const R = [6.5, 5, 3.6, 2.4][tier];
      ctx.globalAlpha = 0.35; hex(x, y, R + 3); ctx.fillStyle = '#67f0ff'; ctx.fill(); ctx.globalAlpha = 1;
      hex(x, y, R); ctx.fillStyle = tier === 0 ? '#ff7af0' : '#1b0b33'; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = '#67f0ff'; ctx.stroke();
    } else if (kind === 'waste') {
      if (tier === 0) { ctx.fillStyle = '#ffb347'; ctx.strokeStyle = '#1b140a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(x - 5.5, y - 5.5, 11, 11); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); }
      else { const R = [0, 5, 3.6, 2.4][tier]; ctx.beginPath(); ctx.moveTo(x, y - R); ctx.lineTo(x + R, y + R * 0.8); ctx.lineTo(x - R, y + R * 0.8); ctx.closePath(); ctx.fillStyle = tier === 1 ? '#ffb347' : '#e8dcc0'; ctx.fill(); ctx.strokeStyle = '#1b140a'; ctx.lineWidth = 1.2; ctx.stroke(); }
    } else {
      ctx.strokeStyle = ink; ctx.fillStyle = paper; ctx.lineWidth = 1.3;
      if (tier === 0 || (tier === 1 && kind !== 'pirate')) {
        const g = kind === 'temple' ? temple : kind === 'pirate' ? flag : tier === 0 ? castle : tower;
        g(x, y, tier === 0 ? 15 : 11.5, ink, paper);
      } else if (tier === 1) {
        flag(x, y, 11, ink, paper);
      } else if (tier === 2) {
        ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x, y, 1.9, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
      }
    }
    ctx.restore();
  }
  function star(x, y, R, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r : R; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  function hex(x, y, R) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.closePath(); }
  function castle(x, y, sz, ink, paper) {
    const w = sz, h = sz * 0.72, x0 = x - w / 2, yb = y + h / 2, yt = yb - h, m = h * 0.22;
    ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0, yt - m);
    for (let i = 0; i < 5; i++) { const xa = x0 + w * i / 5, xb = x0 + w * (i + 1) / 5; const yy = i % 2 ? yt : yt - m; ctx.lineTo(xa, yy); ctx.lineTo(xb, yy); }
    ctx.lineTo(x0 + w, yb); ctx.closePath(); ctx.fillStyle = paper; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * 0.12, yb); ctx.lineTo(x - w * 0.12, yb - h * 0.38); ctx.arc(x, yb - h * 0.38, w * 0.12, Math.PI, 0); ctx.lineTo(x + w * 0.12, yb); ctx.closePath(); ctx.fillStyle = ink; ctx.fill();
  }
  function tower(x, y, sz, ink, paper) {
    const w = sz * 0.5, h = sz * 0.8, x0 = x - w / 2, yb = y + h / 2, yt = yb - h;
    ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0, yt); ctx.lineTo(x, yt - sz * 0.38); ctx.lineTo(x0 + w, yt); ctx.lineTo(x0 + w, yb); ctx.closePath();
    ctx.fillStyle = paper; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, yt); ctx.lineTo(x, yt - sz * 0.38); ctx.lineTo(x0 + w, yt); ctx.closePath(); ctx.fillStyle = '#8a1f1f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; ctx.fillRect(x - 1, yb - h * 0.55, 2, h * 0.22);
  }
  function temple(x, y, sz, ink, paper) {
    const w = sz, x0 = x - w / 2, yb = y + sz * 0.42, yt = y - sz * 0.15;
    ctx.beginPath(); ctx.moveTo(x0 - 1, yt); ctx.lineTo(x, yt - sz * 0.32); ctx.lineTo(x0 + w + 1, yt); ctx.closePath(); ctx.fillStyle = paper; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
    ctx.fillStyle = paper; ctx.fillRect(x0, yt, w, yb - yt); ctx.strokeRect(x0, yt, w, yb - yt);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { const cx = x0 + w * i / 4; ctx.moveTo(cx, yt + 1); ctx.lineTo(cx, yb - 1); } ctx.stroke();
  }
  function flag(x, y, sz, ink) {
    ctx.beginPath(); ctx.moveTo(x - sz * 0.25, y + sz * 0.5); ctx.lineTo(x - sz * 0.25, y - sz * 0.55); ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - sz * 0.25, y - sz * 0.55); ctx.lineTo(x + sz * 0.5, y - sz * 0.32); ctx.lineTo(x - sz * 0.25, y - sz * 0.08); ctx.closePath(); ctx.fillStyle = sz > 12 ? '#1a1a1a' : '#9b1d1d'; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - sz * 0.25, y + sz * 0.5, 1.8, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
  }

  // ---------------------------------------------------------------- terrain info
  function biomeName(e, m, t, wet) {
    if (e < 0) return t < 0.1 ? 'Sea ice' : e < -0.25 ? 'Deep ocean' : 'Shallow sea';
    if (wet > 0.4 && e < 0.05 && t > 0.2) return t > 0.72 ? 'Mangrove swamp' : 'Marsh';
    if (t < 0.13) return 'Ice sheet';
    if (e > 0.5 + t * 0.45) return 'Snowfields';
    if (e > 0.33) return 'Mountains';
    if (e > 0.2) return 'Highlands';
    if (e < 0.012 && t > 0.2) return 'Beach';
    if (t < 0.35) return m > 0.5 ? 'Boreal forest' : 'Tundra';
    if (t > 0.65) return m < 0.3 ? 'Desert' : m < 0.55 ? 'Savanna' : 'Rainforest';
    return m < 0.3 ? 'Steppe' : m < 0.6 ? 'Grassland' : 'Forest';
  }
  const fmt = (n) => n.toLocaleString('en-US');

  function showInfo(target) {
    const w = state.world, S = STYLES[w.styleKey];
    const sheet = $('#info');
    let html = '';
    const hist = (o, n) => {
      const h = (o && o.hist) || [];
      if (!h.length) return '';
      return `<p class="sub">History</p><ul class="hist">${h.slice(-(n || 4)).map((e) => `<li><span class="yr">${e.when}</span><span>${e.text}</span></li>`).join('')}</ul>`;
    };
    if (target.kind === 'terrain') {
      const { x, y } = target;
      const e = mainT.elevation(x, y, 6), m = mainT.moisture(x, y), t = mainT.temperature(x, y, e), wet = mainT.wetland(x, y);
      const gi = clamp(Math.floor(x / w.CS), 0, w.GW - 1), gj = clamp(Math.floor(y / w.CS), 0, w.GH - 1);
      const cell = gj * w.GW + gi;
      const reg = w.region[cell], R = e >= 0 && reg >= 0 ? w.regions[reg] : null;
      let near = null, nd = Infinity;
      for (const s of w.settlements) { const d = Math.hypot(s.x - x, s.y - y); if (d < nd) { nd = d; near = s; } }
      const elevTxt = e >= 0 ? `${fmt(Math.round(e * 5200))} m above sea level` : `${fmt(Math.round(-e * 5200))} m deep`;
      const zone = e >= 0 && w.disputedGrid[cell] ? w.history.zones[0] : null;
      const lat = S.lat[0] + (S.lat[1] - S.lat[0]) * y / H;
      const al = Math.abs(lat), wind = al < 30 ? 'east (trade winds)' : al < 60 ? 'west' : 'east (polar)';
      html = `<div class="info-head"><div><p class="eyebrow">${e >= 0 ? 'Terrain' : 'Water'}</p><h2>${biomeName(e, m, t, wet)}</h2></div></div>
        ${zone ? `<span class="badge warn">Disputed land</span><p class="desc">${zone.text}</p>` : ''}
        <dl class="facts">
          <div><dt>Elevation</dt><dd>${elevTxt}</dd></div>
          <div><dt>Climate</dt><dd>${t < 0.3 ? 'Cold' : t < 0.6 ? 'Temperate' : 'Hot'}, ${m < 0.25 ? 'arid' : m < 0.45 ? 'dry' : m < 0.65 ? 'mild rain' : 'wet'}</dd></div>
          <div><dt>Latitude</dt><dd>${Math.abs(Math.round(lat))}° ${lat >= 0 ? 'N' : 'S'}</dd></div>
          <div><dt>Wind from</dt><dd>${wind}</dd></div>
          ${near ? `<div><dt>Nearest</dt><dd>${near.name}, ${fmt(Math.round(nd * KM))} km</dd></div>` : ''}
          ${R ? `<div><dt>Nation</dt><dd>${R.name}</dd></div>` : ''}
          ${R && R.ruler ? `<div><dt>Ruler</dt><dd>${R.ruler}</dd></div>` : ''}
          ${R ? `<div><dt>Language</dt><dd>${R.language} (${R.family})</dd></div>` : ''}
        </dl>${R ? hist(R, 4) : ''}`;
      state.selected = { x, y };
    } else if (target.kind === 'poi') {
      const p = target.ref;
      html = `<div class="info-head"><div><p class="eyebrow">${p.kind}</p><h2>${p.name}</h2></div></div>
        <dl class="facts">
          <div><dt>Elevation</dt><dd>${fmt(Math.max(0, p.elev))} m</dd></div>
          ${p.range ? `<div><dt>Range</dt><dd>${titleCase(p.range)}</dd></div>` : ''}
          ${p.region ? `<div><dt>Nation</dt><dd>${p.region}</dd></div>` : ''}
          ${p.culture ? `<div><dt>Built by</dt><dd>${p.culture} people</dd></div>` : ''}
        </dl>${hist(p, 4)}`;
      state.selected = p;
    } else {
      const s = target.ref;
      html = `<div class="info-head"><div><p class="eyebrow">${s.kind}${s.port ? ' · Port' : ''}</p><h2>${s.name}</h2></div></div>
        ${s.oldCapital ? '<span class="badge">Former capital</span>' : ''}${s.culture ? `<span class="badge">${s.culture} settlers</span>` : ''}
        <p class="desc">${s.desc}</p>
        <dl class="facts">
          <div><dt>Population</dt><dd>${fmt(s.pop)} ${S.lists.people}</dd></div>
          ${s.regionName ? `<div><dt>Nation</dt><dd>${s.regionName}</dd></div>` : ''}
          ${s.founded !== undefined ? `<div><dt>Founded</dt><dd>${yearText(w, s.founded)}</dd></div>` : ''}
          <div><dt>Language</dt><dd>${s.culture || s.language}</dd></div>
          <div><dt>Elevation</dt><dd>${fmt(Math.max(2, s.elev))} m</dd></div>
          ${s.river ? `<div><dt>River</dt><dd>${s.river}</dd></div>` : ''}
        </dl>
        <p class="known"><span>Known for</span> ${s.known.join(' · ')}</p>${hist(s, 5)}`;
      state.selected = s;
    }
    $('#info-body').innerHTML = html;
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('open'));
    startPulse();
  }
  function yearText(w, y) {
    const any = w.history.events.find((e) => e.year >= 0), neg = w.history.events.find((e) => e.year < 0);
    const tpl = (y < 0 ? neg : any) || any || neg;
    return tpl ? tpl.when.replace(String(Math.abs(tpl.year)), String(Math.abs(y))) : String(y);
  }
  function showChronicle() {
    const w = state.world; if (!w) return;
    const h = w.history;
    $('#chron-title').textContent = 'Chronicle of ' + w.worldName.replace(/^The /, 'the ');
    $('#chron-era').textContent = 'The present year is ' + h.nowText;
    $('#chron-list').innerHTML = h.events.length ? h.events.map((e) => `<li data-type="${e.type}"><span class="yr">${e.when}</span><span class="tx">${e.text}</span></li>`).join('') : '<li><span class="yr">—</span><span class="tx">No history has been written for this world.</span></li>';
    $('#chronicle').hidden = false;
  }
  const titleCase = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  function hideInfo() { const sheet = $('#info'); sheet.classList.remove('open'); state.selected = null; requestDraw(); setTimeout(() => { if (!sheet.classList.contains('open')) sheet.hidden = true; }, 250); }
  let pulseOn = false;
  function startPulse() {
    if (pulseOn || matchMedia('(prefers-reduced-motion: reduce)').matches) { requestDraw(); return; }
    pulseOn = true;
    const tick = () => { if (!state.selected) { pulseOn = false; return; } pulse += 0.08; requestDraw(); requestAnimationFrame(tick); };
    tick();
  }

  // ---------------------------------------------------------------- gestures
  const ptrs = new Map();
  let gesture = null, inertia = null, lastTap = 0, moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
    inertia = null; moved = 0;
    beginGesture();
  });
  function beginGesture() {
    const pts = [...ptrs.values()];
    if (pts.length === 1) gesture = { type: 'pan', x: pts[0].x, y: pts[0].y, cx: state.view.cx, cy: state.view.cy, vx: 0, vy: 0, lt: performance.now() };
    else if (pts.length >= 2) {
      const [a, b] = pts;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), s: state.view.s, anchor: toWorld(mx, my) };
    }
  }
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    const v = state.view;
    if (gesture && gesture.type === 'pan' && ptrs.size === 1) {
      v.cx -= dx / v.s; v.cy -= dy / v.s;
      const now = performance.now(), dt = Math.max(1, now - gesture.lt);
      gesture.vx = gesture.vx * 0.6 + (-dx / v.s / dt) * 0.4; gesture.vy = gesture.vy * 0.6 + (-dy / v.s / dt) * 0.4;
      gesture.lt = now;
    } else if (gesture && gesture.type === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      v.s = clamp(gesture.s * d / gesture.d, sMin(), sMax());
      v.cx = gesture.anchor[0] - (mx - vw / 2) / v.s;
      v.cy = gesture.anchor[1] - (my - vh / 2) / v.s;
    }
    clampView();
    requestDraw();
  });
  const endPtr = (e) => {
    const p = ptrs.get(e.pointerId);
    ptrs.delete(e.pointerId);
    if (!p) return;
    if (ptrs.size === 0) {
      if (moved < 8 && gesture && gesture.type === 'pan') {
        const now = performance.now();
        if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY, 2); lastTap = 0; }
        else { lastTap = now; tapAt(e.clientX, e.clientY); }
      } else if (gesture && gesture.type === 'pan' && performance.now() - gesture.lt < 60) {
        startInertia(gesture.vx, gesture.vy);
      }
      gesture = null;
    } else beginGesture();
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
    zoomAt(e.clientX, e.clientY, f, true);
  }, { passive: false });

  function startInertia(vx, vy) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = performance.now();
    inertia = { vx, vy };
    const step = (now) => {
      if (!inertia) return;
      const dt = Math.min(40, now - last); last = now;
      state.view.cx += inertia.vx * dt; state.view.cy += inertia.vy * dt;
      const k = Math.pow(0.994, dt);
      inertia.vx *= k; inertia.vy *= k;
      clampView(); requestDraw();
      if (Math.hypot(inertia.vx, inertia.vy) * state.view.s > 0.02) requestAnimationFrame(step); else inertia = null;
    };
    requestAnimationFrame(step);
  }

  function zoomAt(sx, sy, f, instant) {
    const v = state.view;
    const [ax, ay] = toWorld(sx, sy);
    const s0 = v.s, s1 = clamp(v.s * f, sMin(), sMax());
    const apply = (s) => { v.s = s; v.cx = ax - (sx - vw / 2) / s; v.cy = ay - (sy - vh / 2) / s; clampView(); requestDraw(); };
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(s1); return; }
    const t0 = performance.now();
    const step = (now) => { const t = Math.min(1, (now - t0) / 260); const e = 1 - Math.pow(1 - t, 3); apply(s0 * Math.pow(s1 / s0, e)); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function flyTo(x, y, s) {
    const v = state.view, a = { ...v }, t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 600), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      v.cx = a.cx + (x - a.cx) * e; v.cy = a.cy + (y - a.cy) * e; v.s = a.s * Math.pow(s / a.s, e);
      clampView(); requestDraw();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function tapAt(sx, sy) {
    let best = null, bd = 24;
    for (const h of hitItems) { const d = Math.hypot(h.x - sx, h.y - sy); if (d < bd) { bd = d; best = h; } }
    if (best) showInfo(best);
    else { const [x, y] = toWorld(sx, sy); if (x >= 0 && y >= 0 && x <= W && y <= H) showInfo({ kind: 'terrain', x, y }); }
  }

  // ---------------------------------------------------------------- world lifecycle
  let genWorker = null;
  function randomSeed() {
    const words = ['amber', 'basalt', 'cobalt', 'drift', 'ember', 'fjord', 'granite', 'harbor', 'iris', 'jade', 'kestrel', 'lumen', 'meadow', 'nimbus', 'onyx', 'pine', 'quartz', 'raven', 'saffron', 'tundra', 'umber', 'vale', 'willow', 'zephyr'];
    const r = Math.random;
    return words[(r() * words.length) | 0] + '-' + ((r() * 9000 + 1000) | 0);
  }

  function generate(style, seed) {
    state.style = style; state.seed = seed;
    state.busy = true;
    $('#loading').hidden = false;
    hideInfo();
    updateChrome();
    const done = (w) => {
      w.T = makeTerrain(w.P, w.clim);
      state.world = w; state.worldId++;
      state.paths = buildPaths(w);
      initWorkers();
      const fit = Math.max(vw / W, (vh - 60) / H * 0.82);
      state.view = { cx: W / 2, cy: H / 2 - 20, s: fit };
      clampView();
      state.busy = false;
      $('#loading').hidden = true;
      updateChrome();
      try { history.replaceState(null, '', '#' + style + '-' + seed.replace(/[^a-z0-9-]/gi, '')); } catch (e) {}
      try { localStorage.setItem('atlas-style', style); } catch (e) {}
      requestDraw();
    };
    // world building runs in a worker when possible so the page stays responsive
    if (genWorker) {
      genWorker.onmessage = (ev) => { if (ev.data.seed === seed && ev.data.style === style) done(ev.data.world); };
      genWorker.postMessage({ type: 'gen', style, seed });
    } else {
      setTimeout(() => done(window.AtlasWorld.generateWorld(style, seed)), 30);
    }
  }

  function updateChrome() {
    const S = STYLES[state.style];
    document.documentElement.dataset.mapstyle = state.style;
    $('#world-name').textContent = state.world && !state.busy ? state.world.worldName : 'Forging a world…';
    $('#world-name').style.fontFamily = S.ui.font;
    $('#seed-chip').textContent = state.seed;
    document.querySelectorAll('.style-chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.style === state.style ? 'true' : 'false'));
  }

  let statusTimer = null;
  function updateStatus() {
    const el = $('#tiles-status');
    if (!el) return;
    const busy = state.missing > 0;
    el.hidden = !busy;
  }

  // ---------------------------------------------------------------- UI wiring
  function buildChips() {
    const row = $('#styles');
    for (const k of Object.keys(STYLES)) {
      const b = document.createElement('button');
      b.className = 'style-chip'; b.dataset.style = k; b.type = 'button';
      b.innerHTML = `<span class="swatch"></span>${STYLES[k].label}`;
      const p = STYLES[k].pal;
      b.querySelector('.swatch').style.background = `linear-gradient(135deg, ${css(p.shallow)} 0 45%, ${css(p.grass)} 45% 70%, ${css(p.rock)} 70% 85%, ${css(p.snow)} 85%)`;
      b.addEventListener('click', () => { if (!state.busy) generate(k, randomSeed()); });
      row.appendChild(b);
    }
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false; t.classList.add('show');
    clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.classList.remove('show'); setTimeout(() => (t.hidden = true), 250); }, 2200);
  }

  function shareLink() {
    const code = state.style + '-' + state.seed;
    if (window.top !== window.self) {
      // inside an embedded viewer the page address is not shareable, so share the code
      try { navigator.clipboard.writeText(code).then(() => toast(`Map code copied: ${code}`), () => toast(`Map code: ${code}`)); } catch (e) { toast(`Map code: ${code}`); }
      return;
    }
    const url = location.href.split('#')[0] + '#' + code;
    const fallback = () => { const inp = $('#share-url'); $('#seed-sheet').hidden = false; inp.value = url; inp.select(); };
    try {
      navigator.clipboard.writeText(url).then(() => toast('Link copied. Anyone who opens it sees this map.'), fallback);
    } catch (e) { fallback(); }
  }

  function saveImage() {
    if (!state.world) return;
    const sel = state.selected; state.selected = null;
    const finish = () => {
      draw();
      let url;
      try { url = canvas.toDataURL('image/png'); } catch (e) { toast('This browser blocked the image export.'); return; }
      state.selected = sel; requestDraw();
      $('#export-img').src = url;
      $('#export').hidden = false;
      const inFrame = window.top !== window.self;
      const a = $('#export-dl');
      a.hidden = inFrame;
      a.href = url; a.download = `${state.world.worldName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
    };
    // wait until every visible tile is painted at full detail
    const wait = (n) => { draw(); if (state.missing > 0 && n < 200) setTimeout(() => wait(n + 1), 100); else finish(); };
    toast('Preparing image…');
    wait(0);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
    if (state.world) clampView();
    requestDraw();
  }

  function parseHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    const m = h.match(/^([a-z]+)-(.+)$/);
    if (m && STYLES[m[1]]) return { style: m[1], seed: m[2] };
    return null;
  }

  function init() {
    resize();
    window.addEventListener('resize', resize);
    buildChips();
    startWorkers();
    try { genWorker = workers.length ? new Worker('tile-worker.js') : null; } catch (e) { genWorker = null; }
    if (genWorker) genWorker.onerror = () => { genWorker = null; generate(state.style, state.seed); };
    $('#generate').addEventListener('click', () => { if (!state.busy) generate(state.style, randomSeed()); });
    $('#zoom-in').addEventListener('click', () => zoomAt(vw / 2, vh / 2, 2));
    $('#zoom-out').addEventListener('click', () => zoomAt(vw / 2, vh / 2, 0.5));
    $('#zoom-fit').addEventListener('click', () => flyTo(W / 2, H / 2 - 20, Math.max(vw / W, (vh - 60) / H * 0.82)));
    $('#info-close').addEventListener('click', hideInfo);
    $('#chron-chip').addEventListener('click', showChronicle);
    $('#chron-close').addEventListener('click', () => { $('#chronicle').hidden = true; });
    $('#share').addEventListener('click', shareLink);
    $('#save').addEventListener('click', saveImage);
    $('#export-close').addEventListener('click', () => { $('#export').hidden = true; });
    $('#layers-btn').addEventListener('click', () => { const p = $('#layers'); p.hidden = !p.hidden; $('#layers-btn').setAttribute('aria-expanded', String(!p.hidden)); });
    document.querySelectorAll('#layers input').forEach((inp) => {
      inp.addEventListener('change', () => { state.layers[inp.dataset.layer] = inp.checked; requestDraw(); });
    });
    $('#seed-chip').addEventListener('click', () => { $('#seed-sheet').hidden = false; $('#seed-input').value = state.seed; $('#share-url').value = location.href.split('#')[0] + '#' + state.style + '-' + state.seed; });
    $('#seed-close').addEventListener('click', () => { $('#seed-sheet').hidden = true; });
    $('#seed-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#seed-input').value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
      if (!v) return;
      $('#seed-sheet').hidden = true;
      const m = v.match(/^([a-z]+)-(.+)$/);
      if (m && STYLES[m[1]]) generate(m[1], m[2]); else generate(state.style, v);
    });
    window.addEventListener('hashchange', () => { const h = parseHash(); if (h && (h.style !== state.style || h.seed !== state.seed)) generate(h.style, h.seed); });
    const h = parseHash();
    let style = 'fantasy';
    try { style = localStorage.getItem('atlas-style') || style; } catch (e) {}
    if (!STYLES[style]) style = 'fantasy';
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => requestDraw());
    if (h) generate(h.style, h.seed); else generate(style, randomSeed());
  }

  window.AtlasApp = { state, generate, flyTo, draw, zoomAt, showInfo, showChronicle };
  init();
})();
