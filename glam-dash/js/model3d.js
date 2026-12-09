/* Glam Dash: the 3D girl test (Settings → 3D girl).
   Her body is a low-poly model cut by straight planes into rigid toy parts (torso, head, upper arms, forearms,
   thighs, shins) hung on joints at the real centre of each cut, with ball caps so bent joints never open a gap.
   Each part is split into regions at fixed hem lines (neck, chest, belly, hips, seat; upper/lower arm, forearm,
   hand; thigh top/bottom, shin top/bottom, foot). The body is all skin.
   Clothes are layers grown from her own body: the regions a garment covers, pushed out along smoothed normals
   by its layer, with a thickness rim at every hem. Whatever a garment fully covers is hidden underneath, and
   the outline is drawn only around the outermost layer. Loaded only when the setting is on. */
(function () {
  const PI = Math.PI;
  const LOADER = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js';
  const GAP = 0.014, OUTW = 0.028, RIM = 0.016;
  const BASE = '#8b8e9c';
  let state = 'idle', promise = null, P = null, faceTex = null, OUT3 = null;
  const cache = new Map();

  function script(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script ' + src));
      document.head.appendChild(s);
    });
  }

  /* ---------- garments ----------
     level: how far out (1 base, 2 inner/bottoms/shoes, 3 tops, 4 outer); extra: looseness;
     regions: part → regions it covers (L/R expanded); trim: hem colour; sole: shoes only. */
  const LIMB = (r, list) => ({ [r + 'L']: list, [r + 'R']: list });
  const GARMENTS = {
    tank: { level: 1, extra: 0, regions: { torso: ['yoke', 'chest', 'belly'] } },
    bikeshorts: { level: 1, extra: 0, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA'])) },
    hoodie: { level: 3, extra: 0.03, regions: Object.assign({ torso: ['yoke', 'cap', 'chest', 'belly', 'hips'] }, LIMB('uarm', ['uarmA', 'uarmB']), LIMB('farm', ['farm'])), hood: true, pocket: true },
    cargo: { level: 2, extra: 0.02, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA', 'thighB']), LIMB('shin', ['shinA', 'shinB'])), pockets: true },
    sneaker: { level: 2, extra: 0.045, regions: LIMB('shin', ['foot']), shoe: true }
  };
  /* which garments she wears for a look: the item kinds the 3D test can already make; anything else falls back to the base layer */
  function outfit(look) {
    const it = s => GD.itemById[look[s]] || GD.itemById[GD.defaultLook('f')[s]];
    const top = it('top'), bot = it('bottom'), sh = it('shoes');
    const list = [];
    list.push(GARMENTS[top.kind] ? { id: top.id, g: GARMENTS[top.kind], color: top.color } : { id: 'tank', g: GARMENTS.tank, color: BASE });
    list.push(GARMENTS[bot.kind] ? { id: bot.id, g: GARMENTS[bot.kind], color: bot.color } : { id: 'bikeshorts', g: GARMENTS.bikeshorts, color: BASE });
    if (GARMENTS[sh.kind]) list.push({ id: sh.id, g: GARMENTS[sh.kind], color: sh.color, sole: sh.sole });
    return list;
  }

  /* ---------- geometry helpers ---------- */
  const key = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
  /* one piece of surface: positions, heavily smoothed normals (nrm: the direction layers and outlines push out),
     shading normals (sn: true surface normals, shared across every cut so no seams show), triangle indices */
  function piece(geos) {
    const pos = [], nrm = [], sn = [], idx = [];
    for (const g of geos) {
      const o = pos.length / 3, p = g.attributes.position.array, n = g.attributes.normal.array, q = g.attributes.snormal.array, ix = g.index.array;
      for (let i = 0; i < p.length; i++) { pos.push(p[i]); nrm.push(n[i]); sn.push(q[i]); }
      for (let i = 0; i < ix.length; i++) idx.push(ix[i] + o);
    }
    return { pos, nrm, sn, idx };
  }
  function offset(pc, d) {
    const out = new Float32Array(pc.pos.length);
    for (let i = 0; i < out.length; i++) out[i] = pc.pos[i] + pc.nrm[i] * d;
    return out;
  }
  /* edges used by a single triangle, by position (regions are separate meshes, so cut vertices repeat) */
  function openEdges(pc) {
    const cnt = new Map(), K = i => key(pc.pos[i * 3], pc.pos[i * 3 + 1], pc.pos[i * 3 + 2]);
    for (let t = 0; t < pc.idx.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = pc.idx[t + k], b = pc.idx[t + (k + 1) % 3], ka = K(a), kb = K(b), e = ka < kb ? ka + '|' + kb : kb + '|' + ka;
      const c = cnt.get(e); if (c) c.n++; else cnt.set(e, { n: 1, a, b, ka, kb });
    }
    return [...cnt.values()].filter(e => e.n === 1);
  }

  /* a garment piece on one part: the covered regions pushed out, plus a rim at each hem (a hem is an open edge that
     borders a region of the same part the garment doesn't cover; edges at joint cuts get none) */
  function garmentPiece(id, g, part) {
    const ck = 'g|' + id + '|' + part;
    if (cache.has(ck)) return cache.get(ck);
    const pt = P[part], regs = g.regions[part];
    const pc = piece(regs.map(r => pt.regions[r]).filter(Boolean));
    const d = g.level * GAP + g.extra;
    const pos = offset(pc, d);
    /* every region this garment covers, on any part */
    const mine = new Set(); for (const p in g.regions) g.regions[p].forEach(r => mine.add(p + '.' + r));
    const pv = pt.pivot, W = i => key(pc.pos[i * 3] + pv.x, pc.pos[i * 3 + 1] + pv.y, pc.pos[i * 3 + 2] + pv.z);
    const isHem = e => {
      const a = P.near.get(W(e.a)), b = P.near.get(W(e.b));
      if (!a || !b) return false;
      for (const r of a) if (b.has(r) && !mine.has(r)) return true;
      return false;
    };
    const main = [], sole = [], rim = [], rp = [];
    const tri = (t) => {
      const ia = pc.idx[t], ib = pc.idx[t + 1], ic = pc.idx[t + 2];
      if (!g.shoe) return main;
      /* shoes: faces pointing down are the sole */
      const ny = (pc.nrm[ia * 3 + 1] + pc.nrm[ib * 3 + 1] + pc.nrm[ic * 3 + 1]) / 3;
      return ny < -0.55 ? sole : main;
    };
    for (let t = 0; t < pc.idx.length; t += 3) tri(t).push(pc.idx[t], pc.idx[t + 1], pc.idx[t + 2]);
    const verts = Array.from(pos), norms = pc.sn.slice(), offs = pc.nrm.slice();
    for (const e of openEdges(pc)) {
      if (!isHem(e)) continue;
      const base = verts.length / 3;
      for (const i of [e.a, e.b]) {
        verts.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        norms.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]); offs.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]);
      }
      for (const i of [e.a, e.b]) {
        verts.push(pos[i * 3] + pc.nrm[i * 3] * RIM, pos[i * 3 + 1] + pc.nrm[i * 3 + 1] * RIM, pos[i * 3 + 2] + pc.nrm[i * 3 + 2] * RIM);
        norms.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]); offs.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]);
      }
      /* both windings, so the rim shows from either side */
      rim.push(base, base + 1, base + 3, base, base + 3, base + 2, base, base + 3, base + 1, base, base + 2, base + 3);
      rp.push(base);
    }
    const res = { verts, norms, offs, main, sole, rim, d };
    cache.set(ck, res); return res;
  }

  /* ---------- loading ---------- */
  function prepare(root) {
    root.updateMatrixWorld(true);
    const parts = {};
    root.traverse(o => {
      if (!o.isMesh) return;
      const [pn, rn] = o.name.split('-');
      const pt = parts[pn] || (parts[pn] = { regions: {}, pivot: new THREE.Vector3(), r: 0, parent: null });
      pt.regions[rn] = o.geometry; o.geometry.userData.shared = true;
    });
    root.traverse(o => {
      if (parts[o.name]) {
        parts[o.name].pivot.setFromMatrixPosition(o.matrixWorld);
        parts[o.name].r = (o.userData && o.userData.r) || 0;
        parts[o.name].bc = new THREE.Vector3().fromArray((o.userData && o.userData.bc) || [0, 0, 0]);
        parts[o.name].parent = parts[o.parent.name] ? o.parent.name : null;
      }
    });
    /* body-space position → the regions that touch it, so a hem can tell what lies on the other side of an edge, even across a joint */
    const near = new Map(), v = new THREE.Vector3();
    for (const pn in parts) {
      const pt = parts[pn];
      for (const rn in pt.regions) {
        const a = pt.regions[rn].attributes.position;
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).add(pt.pivot);
          const k = key(v.x, v.y, v.z); let set = near.get(k); if (!set) near.set(k, set = new Set()); set.add(pn + '.' + rn);
        }
      }
    }
    parts.near = near;
    /* shading normals: face normals summed per body-space point over every region of every part, so the surface
       shades as one smooth body across the cuts */
    const acc = new Map(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3(), fn = new THREE.Vector3();
    const keysOf = (pt, a) => { const ks = new Array(a.count); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).add(pt.pivot); ks[i] = key(v.x, v.y, v.z); } return ks; };
    const allKeys = {};
    for (const pn in parts) {
      if (pn === 'near') continue;
      const pt = parts[pn];
      for (const rn in pt.regions) {
        const g = pt.regions[rn], a = g.attributes.position, ix = g.index.array, ks = allKeys[pn + '.' + rn] = keysOf(pt, a);
        for (let t = 0; t < ix.length; t += 3) {
          a3.fromBufferAttribute(a, ix[t]); b3.fromBufferAttribute(a, ix[t + 1]); c3.fromBufferAttribute(a, ix[t + 2]);
          fn.subVectors(c3, b3).cross(a3.sub(b3));
          for (let k = 0; k < 3; k++) { const kk = ks[ix[t + k]]; const s = acc.get(kk); if (s) s.add(fn); else acc.set(kk, fn.clone()); }
        }
      }
    }
    for (const pn in parts) {
      if (pn === 'near') continue;
      const pt = parts[pn];
      for (const rn in pt.regions) {
        const g = pt.regions[rn], ks = allKeys[pn + '.' + rn], out = new Float32Array(ks.length * 3), n = g.attributes.normal;
        for (let i = 0; i < ks.length; i++) {
          const s = acc.get(ks[i]); fn.copy(s).normalize();
          if (!(fn.lengthSq() > 0.5)) fn.fromBufferAttribute(n, i);
          out[i * 3] = fn.x; out[i * 3 + 1] = fn.y; out[i * 3 + 2] = fn.z;
        }
        g.setAttribute('snormal', new THREE.BufferAttribute(out, 3));
      }
    }
    return parts;
  }

  /* the face decal: the front of the head, mapped flat onto one frame of the atlas */
  const FACE = { x0: -0.55, w: 1.1, top: 2.604, h: 0.685, cellTop: 48 / 256, cellH: 160 / 256 };
  function faceGeo() {
    const h = P.head, g = h.regions.head, hp = g.attributes.position, hn = g.attributes.normal, hi = g.index.array;
    const pos = [], nrm = [], uv = [], v = new THREE.Vector3();
    for (let t = 0; t < hi.length; t += 3) {
      let ok = true;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(hp, hi[t + k]).add(h.pivot);
        if (v.z < 0.12 || Math.abs(v.x) > 0.6 || v.y < 1.88 || v.y > 2.66) ok = false;
      }
      if (!ok) continue;
      for (let k = 0; k < 3; k++) {
        const i = hi[t + k]; v.fromBufferAttribute(hp, i);
        pos.push(v.x + hn.getX(i) * 0.006, v.y + hn.getY(i) * 0.006, v.z + hn.getZ(i) * 0.006);
        nrm.push(hn.getX(i), hn.getY(i), hn.getZ(i));
        uv.push((v.x + h.pivot.x - FACE.x0) / FACE.w, 1 - (FACE.cellTop + (FACE.top - (v.y + h.pivot.y)) / FACE.h * FACE.cellH));
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    fg.userData.shared = true;
    return fg;
  }

  function load() {
    if (promise) return promise;
    state = 'loading';
    promise = (THREE.GLTFLoader ? Promise.resolve() : script(LOADER))
      .then(() => Promise.all([
        new Promise((res, rej) => new THREE.GLTFLoader().load('models/girl_base.json', res, undefined, rej)),
        new Promise((res, rej) => new THREE.TextureLoader().load('models/girl_face.webp', res, undefined, rej))
      ]))
      .then(([gltf, tex]) => {
        P = prepare(gltf.scene);
        P.face = faceGeo();
        tex.repeat.set(0.25, 1); tex.anisotropy = 4; faceTex = tex;
        state = 'ready';
      })
      .catch(e => { state = 'failed'; promise = null; console.warn('3D girl could not load', e); });
    return promise;
  }

  const wanted = () => !!(GD.Save && GD.Save.prefs && GD.Save.prefs.m3d);
  const active = g => wanted() && g !== 'm' && state === 'ready';

  /* one mesh per part: the visible skin regions and every garment piece, with material groups; and one outline
     shell around the outermost surface (skin regions push out by OUTW, garments by their own offset + OUTW) */
  function assemble(part, wear, covered) {
    const ck = 'a|' + part + '|' + wear.map(w => w.id).join(',') ;
    if (cache.has(ck)) return cache.get(ck);
    const pt = P[part];
    const pos = [], nrm = [], groups = [], spos = [], sidx = [];
    let idx = [];
    const add = (verts, norms, offs, tris, mat, shellD) => {
      if (!tris.length) return;
      const o = pos.length / 3;
      for (let i = 0; i < verts.length; i++) { pos.push(verts[i]); nrm.push(norms[i]); }
      groups.push({ start: idx.length, count: tris.length, mat });
      for (const t of tris) idx.push(t + o);
      if (shellD != null) {
        const so = spos.length / 3;
        for (let i = 0; i < verts.length; i++) spos.push(verts[i] + offs[i] * shellD);
        for (const t of tris) sidx.push(t + so);
      }
    };
    /* skin: regions nobody covers */
    const skin = Object.keys(pt.regions).filter(r => !covered.has(part + '.' + r)).map(r => pt.regions[r]);
    if (skin.length) { const pc = piece(skin); add(pc.pos, pc.sn, pc.nrm, pc.idx, 'skin', OUTW); }
    /* garments, innermost first; a garment hidden completely under a higher one on this part is skipped */
    wear.forEach((w, wi) => {
      const regs = w.g.regions[part]; if (!regs) return;
      const hidden = regs.every(r => wear.some((o, oi) => oi !== wi && o.g.level > w.g.level && (o.g.regions[part] || []).includes(r)));
      if (hidden) return;
      const gp = garmentPiece(w.id, w.g, part);
      add(gp.verts, gp.norms, gp.offs, gp.main, wi + ':main', OUTW);
      add(gp.verts, gp.norms, gp.offs, gp.sole, wi + ':sole', OUTW);
      add(gp.verts, gp.norms, gp.offs, gp.rim, wi + ':trim', null);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setIndex(idx);
    const mats = [];
    groups.forEach(gr => { let m = mats.indexOf(gr.mat); if (m < 0) { mats.push(gr.mat); m = mats.length - 1; } geo.addGroup(gr.start, gr.count, m); });
    geo.userData.shared = true;
    const shell = new THREE.BufferGeometry();
    shell.setAttribute('position', new THREE.Float32BufferAttribute(spos, 3)); shell.setIndex(sidx); shell.userData.shared = true;
    const res = { geo, shell, mats };
    cache.set(ck, res); return res;
  }

  /* Builds her into the procedural character's body and head groups (hair, hats, glasses, piercings and back items
     still come from character.js) and returns the rig. */
  function attach(body, head, M, OUT, skinC, look) {
    if (!OUT3) { OUT3 = OUT.clone(); OUT3.polygonOffset = true; OUT3.polygonOffsetFactor = 3; OUT3.polygonOffsetUnits = 40; }
    const wear = outfit(look || GD.defaultLook('f'));
    const covered = new Set();
    wear.forEach(w => { for (const p in w.g.regions) w.g.regions[p].forEach(r => covered.add(p + '.' + r)); });
    const SM = c => M(c, { flatShading: false }); /* smooth shading: the body is dense enough now */
    const skinM = SM(skinC);
    const matFor = name => {
      if (name === 'skin') return skinM;
      const [wi, kind] = name.split(':'), w = wear[+wi];
      if (kind === 'sole') return SM(w.sole || GD.shade(w.color, 0.8));
      if (kind === 'trim') return SM(GD.shade(w.color, w.color.toLowerCase() === '#ffffff' ? 0.86 : 0.78));
      return SM(w.color);
    };
    const matCache = {};
    const groups = {}, rig = { thigh: [], shin: [], uarm: [], farm: [] };
    const order = ['torso', 'head', 'uarmR', 'farmR', 'thighR', 'shinR', 'uarmL', 'farmL', 'thighL', 'shinL'];
    for (const pn of order) {
      const pt = P[pn];
      const g = new THREE.Group();
      if (pn === 'head') { g.position.copy(pt.pivot).sub(head.position); head.add(g); }
      else if (!pt.parent || pt.parent === 'torso') { g.position.copy(pt.pivot); body.add(g); }
      else { g.position.copy(pt.pivot).sub(P[pt.parent].pivot); groups[pt.parent].add(g); }
      groups[pn] = g;
      const a = assemble(pn, wear, covered);
      const mesh = new THREE.Mesh(a.geo, a.mats.map(n => matCache[n] || (matCache[n] = matFor(n))));
      g.add(mesh); g.add(new THREE.Mesh(a.shell, OUT3));
      /* ball joint: fills the wedge a bent joint would open; it takes the colour of whatever covers both sides */
      if (pt.r) {
        const side = { uarm: ['torso.cap', 'uarm.uarmA'], farm: ['uarm.uarmB', 'farm.farm'], thigh: ['torso.seat', 'thigh.thighA'], shin: ['thigh.thighB', 'shin.shinA'] }[pn.slice(0, -1)];
        const lr = pn.slice(-1), full = s => s.startsWith('torso') ? s : s.replace('.', lr + '.');
        const both = wear.filter(w => side.every(s => { const [p, r] = full(s).split('.'); return (w.g.regions[p] || []).includes(r); }));
        const top = both.sort((x, y) => y.g.level - x.g.level)[0];
        const rr = pt.r * 0.95 + (top ? top.g.level * GAP + top.g.extra : 0);
        const ck = 'ball|' + Math.round(rr * 1000);
        let bg = cache.get(ck); if (!bg) { bg = new THREE.IcosahedronGeometry(rr, 4); bg.userData.shared = true; cache.set(ck, bg); }
        const ballMat = top ? (matCache[wear.indexOf(top) + ':main'] || (matCache[wear.indexOf(top) + ':main'] = matFor(wear.indexOf(top) + ':main'))) : skinM;
        const ball = new THREE.Mesh(bg, ballMat); ball.position.copy(pt.bc); g.add(ball);
      }
      const base = pn.replace(/[LR]$/, '');
      if (rig[base]) { if (base === 'uarm') g.userData.s = pn.endsWith('L') ? 1 : -1; rig[base].push(g); }
    }
    /* hoodie details: hood around the back of the neck, front pocket, drawstrings */
    const hw = wear.find(w => w.g.hood);
    if (hw) {
      const tm = matCache[wear.indexOf(hw) + ':main'] || matFor(wear.indexOf(hw) + ':main');
      const dm = matCache[wear.indexOf(hw) + ':trim'] || matFor(wear.indexOf(hw) + ':trim');
      const T = groups.torso, tp = P.torso.pivot;
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.1, 14, 28, PI * 1.25), tm);
      hood.rotation.set(PI / 2 - 0.25, 0, -1.125 * PI); /* the open part of the ring faces the front */ hood.position.set(0, 1.79 - tp.y, -0.08); T.add(hood);
      const ho = new THREE.Mesh(hood.geometry, OUT3); ho.scale.setScalar(1.1); hood.add(ho);
      const pk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.04), dm); pk.position.set(0, 1.12 - tp.y, 0.33); pk.rotation.x = -0.18; T.add(pk);
      for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), SM('#ffffff')); st.position.set(s * 0.07, 1.6 - tp.y, 0.36); st.rotation.x = -0.25; T.add(st); }
    }
    /* cargo side pockets */
    const cw = wear.find(w => w.g.pockets);
    if (cw) {
      const dm = matCache[wear.indexOf(cw) + ':trim'] || matFor(wear.indexOf(cw) + ':trim');
      for (const pn of ['thighL', 'thighR']) {
        const s = pn.endsWith('L') ? 1 : -1;
        const pk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.17), dm);
        pk.position.set(s * 0.17, -0.2, 0.0); pk.rotation.z = s * 0.06; groups[pn].add(pk);
      }
    }
    /* face */
    const tex = faceTex.clone(); tex.needsUpdate = true;
    const fm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const face = new THREE.Mesh(P.face, fm); face.renderOrder = 2; groups.head.add(face);
    rig.extra = [fm, tex]; rig.tex = tex;
    rig.expr = 0; rig.exprT = 0;
    rig.setExpr = (i, t) => { rig.expr = i; rig.exprT = t || 0; };
    return rig;
  }

  /* running: the knee lifts forward (big forward swing, small back swing); the knee bends while the leg swings
     forward, peaks with the thigh upright, and is straight again at heel strike and through the push-off, so the
     lower leg never kicks up behind her. Arms swing opposite with a soft elbow */
  function pose(rig, t, dt, run, dance, closed) {
    const ph = t * 11;
    rig.thigh.forEach((l, i) => {
      const f = ph + (i ? PI : 0);
      const sw = Math.sin(f);
      l.rotation.x = (sw > 0 ? sw * 0.3 : sw * 0.75) * run;
      rig.shin[i].rotation.x = run * (0.06 + 0.75 * Math.max(0, Math.sin(f - PI / 2)));
    });
    rig.uarm.forEach((a, i) => {
      const s = a.userData.s;
      a.rotation.z = -s * (0.3 - 0.03 * Math.sin(t * 2) * (1 - run));
      a.rotation.x = Math.sin(ph + (i ? 0 : PI)) * 0.75 * run;
      rig.farm[i].rotation.x = -0.15 - 0.45 * run;
    });
    if (dance) {
      const b = Math.sin(t * 6.2);
      rig.uarm.forEach((a, i) => { a.rotation.z = a.userData.s * (-0.2 + 0.9 * Math.abs(Math.sin(t * 3.1 + i * PI))); a.rotation.x = -0.4 * Math.abs(b); rig.farm[i].rotation.x = -0.5; });
    }
    if (rig.exprT > 0) rig.exprT -= dt;
    let f = rig.exprT > 0 ? rig.expr : 0;
    if (!f && dance && Math.sin(t * 1.3) > 0.2) f = 2;
    if (!f && closed) f = 1;
    rig.tex.offset.x = f * 0.25;
  }

  GD.Model3D = { load, active, wanted, attach, pose, GARMENTS, get state() { return state; } };
})();
