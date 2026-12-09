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
  const TORSO_TOP = ['yoke', 'cap', 'chest', 'belly', 'hips'];
  const GARMENTS = {
    /* base layer, worn when nothing else covers her */
    tank: { level: 1, extra: 0, regions: { torso: ['yoke', 'chest', 'belly'] } },
    bikeshorts: { level: 1, extra: 0, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA'])) },
    lining: { level: 1, extra: 0, regions: Object.assign({ torso: ['seat'] }, LIMB('thigh', ['thighA'])) },
    /* tops (level 3: always over the bottoms' waistband) */
    hoodie: { level: 3, extra: 0.03, regions: Object.assign({ torso: TORSO_TOP }, LIMB('uarm', ['uarmA', 'uarmB']), LIMB('farm', ['farm'])), hood: true, pocket: true },
    tee: { level: 3, extra: 0.012, regions: Object.assign({ torso: TORSO_TOP }, LIMB('uarm', ['uarmA'])) },
    baby: { level: 3, extra: 0.004, regions: Object.assign({ torso: ['yoke', 'cap', 'chest'] }, LIMB('uarm', ['uarmA'])) },
    oversized: { level: 3, extra: 0.055, regions: Object.assign({ torso: TORSO_TOP.concat(['seat']) }, LIMB('uarm', ['uarmA', 'uarmB'])) },
    blazer: { level: 3, extra: 0.035, regions: Object.assign({ torso: TORSO_TOP }, LIMB('uarm', ['uarmA', 'uarmB']), LIMB('farm', ['farm'])), blazer: true },
    varsity: { level: 3, extra: 0.035, regions: Object.assign({ torso: TORSO_TOP }, LIMB('uarm', ['uarmA', 'uarmB']), LIMB('farm', ['farm'])), alt: { uarm: '#ffffff', farm: '#ffffff' }, trim: '#ffffff', varsity: true },
    /* bottoms */
    cargo: { level: 2, extra: 0.02, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA', 'thighB']), LIMB('shin', ['shinA', 'shinB'])), pockets: true },
    joggers: { level: 2, extra: 0.022, rim: 0.024, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA', 'thighB']), LIMB('shin', ['shinA', 'shinB'])), stripes: true },
    flares: { level: 2, extra: 0.014, flare: { y: 0.5, k: 0.13 }, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA', 'thighB']), LIMB('shin', ['shinA', 'shinB'])) },
    shorts: { level: 2, extra: 0.03, rim: 0.032, regions: Object.assign({ torso: ['hips', 'seat'] }, LIMB('thigh', ['thighA'])) },
    pleats: { level: 2, extra: 0, regions: {}, skirt: { hem: 0.52, rx: 0.5, rz: 0.43, n: 22, pleat: 0.045 } },
    mini: { level: 2, extra: 0, regions: {}, skirt: { hem: 0.7, rx: 0.44, rz: 0.38, n: 16, pleat: 0.012 } },
    /* shoes (boots sit over trouser legs: tucked in) */
    sneaker: { level: 2, extra: 0.05, regions: LIMB('shin', ['foot']), shoe: true, smooth: 12 },
    platform: { level: 2, extra: 0.04, regions: LIMB('shin', ['foot']), shoe: true, platform: 0.12, smooth: 12 },
    boot: { level: 2.6, extra: 0.035, regions: LIMB('shin', ['shinA', 'shinB', 'foot']), shoe: true, smooth: 12 }
  };
  /* which garments she wears for a look. A skirt brings a lining in its own darker shade, and tucks the top in
     (the top stops at the waist, the skirt's waistband takes over) */
  function outfit(look) {
    const it = s => GD.itemById[look[s]] || GD.itemById[GD.defaultLook('f')[s]];
    const top = it('top'), bot = it('bottom'), sh = it('shoes');
    const list = [];
    const bg = GARMENTS[bot.kind], skirt = bg && bg.skirt;
    let tg = GARMENTS[top.kind], tid = top.id;
    if (tg && skirt && tg.regions.torso.includes('hips')) {
      tg = Object.assign({}, tg, { regions: Object.assign({}, tg.regions, { torso: tg.regions.torso.filter(r => r !== 'hips' && r !== 'seat') }) }); tid += '~tuck';
    }
    list.push(tg ? { id: tid, g: tg, color: top.color, alt: tg.alt } : { id: 'tank', g: GARMENTS.tank, color: BASE });
    if (skirt) { list.push({ id: 'lining', g: GARMENTS.lining, color: GD.shade(bot.color, 0.55) }); list.push({ id: bot.id, g: bg, color: bot.color }); }
    else list.push(bg ? { id: bot.id, g: bg, color: bot.color } : { id: 'bikeshorts', g: GARMENTS.bikeshorts, color: BASE });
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
      const c = cnt.get(e); if (c) c.n++; else cnt.set(e, { n: 1, a, b, ka, kb, t });
    }
    return [...cnt.values()].filter(e => e.n === 1);
  }

  /* a garment piece on one part: the covered regions pushed out, plus a rim at each hem (a hem is an open edge that
     borders a region of the same part the garment doesn't cover; edges at joint cuts get none) */
  function garmentPiece(id, g, part) {
    const ck = 'g|' + id + '|' + part;
    if (cache.has(ck)) return cache.get(ck);
    const pt = P[part], regs = g.regions[part];
    const used = regs.filter(r => pt.regions[r]);
    const pc = piece(used.map(r => pt.regions[r]));
    const d = g.level * GAP + g.extra;
    const pos = offset(pc, d);
    /* region of every triangle, so a higher layer can hide just what it covers */
    const triReg = []; used.forEach(r => { const n = pt.regions[r].index.count / 3; for (let i = 0; i < n; i++) triReg.push(r); });
    /* flares: extra room that grows from the knee down to the hem */
    if (g.flare) for (let i = 0; i < pos.length / 3; i++) {
      const y = pc.pos[i * 3 + 1] + pt.pivot.y, k = Math.max(0, Math.min(1, (g.flare.y - y) / (g.flare.y - 0.16))) * g.flare.k;
      if (k) for (let c = 0; c < 3; c++) pos[i * 3 + c] += pc.nrm[i * 3 + c] * k;
    }
    /* the body has a sharp crease at the waist (y about 1.2); on clothes it would show as a fold with the outline
       poking through, so relax a band around it on the torso */
    const band = part === 'torso' && g.level >= 2;
    const SMOOTH = g.smooth || (band ? 80 : 0);
    let gn = null; const gnw = new Float32Array(pos.length / 3);
    if (band) {
      /* fill the groove: per direction around her, radius no less than the straight line between 1.14 and 1.27 */
      const nv = pos.length / 3, B = 72, Y0 = 1.14, Y1 = 1.27; let cx = 0, cz = 0, cn = 0;
      for (let i = 0; i < nv; i++) { const y = pc.pos[i * 3 + 1] + pt.pivot.y; if (Math.abs(y - 1.2) < 0.08) { cx += pos[i * 3]; cz += pos[i * 3 + 2]; cn++; } }
      if (cn) {
        cx /= cn; cz /= cn;
        const r0 = new Float32Array(B), r1 = new Float32Array(B), ny0 = new Float32Array(B), ny1 = new Float32Array(B), c0 = new Float32Array(B), c1 = new Float32Array(B), bin = i => { const a = Math.atan2(pos[i * 3] - cx, pos[i * 3 + 2] - cz); return ((Math.round(a / (2 * PI) * B) % B) + B) % B; };
        for (let i = 0; i < nv; i++) {
          const y = pc.pos[i * 3 + 1] + pt.pivot.y, r = Math.hypot(pos[i * 3] - cx, pos[i * 3 + 2] - cz), b = bin(i);
          if (Math.abs(y - Y0) < 0.012) { r0[b] = Math.max(r0[b], r); ny0[b] += pc.nrm[i * 3 + 1]; c0[b]++; }
          if (Math.abs(y - Y1) < 0.012) { r1[b] = Math.max(r1[b], r); ny1[b] += pc.nrm[i * 3 + 1]; c1[b]++; }
        }
        for (let b = 0; b < B; b++) { if (c0[b]) ny0[b] /= c0[b]; if (c1[b]) ny1[b] /= c1[b]; }
        for (let i = 0; i < nv; i++) {
          const y = pc.pos[i * 3 + 1] + pt.pivot.y; if (y <= Y0 || y >= Y1) continue;
          const b = bin(i); if (!r0[b] || !r1[b]) continue;
          const u = (y - Y0) / (Y1 - Y0), want = r0[b] * (1 - u) + r1[b] * u, dx = pos[i * 3] - cx, dz = pos[i * 3 + 2] - cz, r = Math.hypot(dx, dz);
          if (r > 1e-4 && r < want) { pos[i * 3] = cx + dx * want / r; pos[i * 3 + 2] = cz + dz * want / r; }
          /* and a clean normal: outward, tilting as the straight line between the edges does */
          const ny = ny0[b] * (1 - u) + ny1[b] * u, h = Math.sqrt(Math.max(0, 1 - ny * ny)), w = Math.min(1, Math.min(y - Y0, Y1 - y) / 0.03);
          if (!gn) gn = new Float32Array(pos.length);
          gn[i * 3] = dx / r * h; gn[i * 3 + 1] = ny; gn[i * 3 + 2] = dz / r * h; gnw[i] = w;
        }
      }
    }
    const wgt = (i, it = 0) => { if (!band) return 1; const y = pc.pos[i * 3 + 1] + pt.pivot.y, wide = 1 - Math.abs(y - 1.21) / 0.14, narrow = 0; return Math.max(0, Math.min(1, Math.max(wide, narrow))); };
    if (SMOOTH) {
      const n = pos.length / 3, K = i => key(pc.pos[i * 3], pc.pos[i * 3 + 1], pc.pos[i * 3 + 2]), id = new Map(), rep = new Int32Array(n);
      for (let i = 0; i < n; i++) { const k = K(i); if (!id.has(k)) id.set(k, i); rep[i] = id.get(k); }
      const nb = new Map(); const link = (a, b) => { a = rep[a]; b = rep[b]; if (a === b) return; (nb.get(a) || nb.set(a, new Set()).get(a)).add(b); (nb.get(b) || nb.set(b, new Set()).get(b)).add(a); };
      for (let t = 0; t < pc.idx.length; t += 3) { link(pc.idx[t], pc.idx[t + 1]); link(pc.idx[t + 1], pc.idx[t + 2]); link(pc.idx[t + 2], pc.idx[t]); }
      /* pin only true open edges (hems, joint cuts), not seams between regions, which are duplicated vertices */
      const ec = new Map(); for (let t = 0; t < pc.idx.length; t += 3) for (let k = 0; k < 3; k++) { let a = rep[pc.idx[t + k]], b = rep[pc.idx[t + (k + 1) % 3]]; if (a > b) [a, b] = [b, a]; const kk = a * 4194304 + b; ec.set(kk, (ec.get(kk) || 0) + 1); }
      const pin = new Set(); for (const [kk, c] of ec) if (c === 1) { pin.add(Math.floor(kk / 4194304)); pin.add(kk % 4194304); }
      if (band) {
        /* the waist fold is two loose sheets in the body mesh: stitch their edges together across the crack */
        const ob = [...pin].filter(v => { const y = pc.pos[v * 3 + 1] + pt.pivot.y; return Math.abs(y - 1.2) < 0.05; });
        for (const v of ob) {
          let best = -1, bd = 0.04 * 0.04; const own = nb.get(v) || new Set();
          for (const u of ob) {
            if (u === v || own.has(u)) continue;
            const dx = pc.pos[u * 3] - pc.pos[v * 3], dy = pc.pos[u * 3 + 1] - pc.pos[v * 3 + 1], dz = pc.pos[u * 3 + 2] - pc.pos[v * 3 + 2], dd = dx * dx + dy * dy + dz * dz;
            /* the other sheet: not along this vertex's own edge loop, so mostly above or below it */
            if (dd < bd && Math.abs(dy) > 0.25 * Math.sqrt(dd)) { bd = dd; best = u; }
          }
          if (best >= 0) { link(v, best); pin.delete(v); pin.delete(best); }
        }
      }
      for (let it = 0; it < SMOOTH; it++) {
        const nx = new Map();
        for (const [v, set] of nb) { if (pin.has(v) || (band && !wgt(v, it))) continue; let x = 0, y = 0, z = 0; for (const u of set) { x += pos[u * 3]; y += pos[u * 3 + 1]; z += pos[u * 3 + 2]; } const c = set.size; nx.set(v, [x / c, y / c, z / c]); }
        for (const [v, q] of nx) { const w = (band ? (it % 2 ? -0.63 : 0.6) : 0.6) * wgt(v, it); /* Taubin on the band: no shrinking */ for (let c = 0; c < 3; c++) pos[v * 3 + c] = pos[v * 3 + c] * (1 - w) + q[c] * w; }
      }
      for (let i = 0; i < n; i++) if (rep[i] !== i) for (let c = 0; c < 3; c++) pos[i * 3 + c] = pos[rep[i] * 3 + c];
    }
    const alt = g.alt && g.alt[part.replace(/[LR]$/, '')];
    const RW = g.rim || RIM;
    /* every region this garment covers, on any part */
    const mine = new Set(); for (const p in g.regions) g.regions[p].forEach(r => mine.add(p + '.' + r));
    const pv = pt.pivot, W = i => key(pc.pos[i * 3] + pv.x, pc.pos[i * 3 + 1] + pv.y, pc.pos[i * 3 + 2] + pv.z);
    const isHem = e => {
      const a = P.near.get(W(e.a)), b = P.near.get(W(e.b));
      if (!a || !b) return false;
      for (const r of a) if (b.has(r) && !mine.has(r)) return true;
      return false;
    };
    const main = [], sole = [], rim = [], rp = [], mainReg = [], soleReg = [], rimReg = [];
    const tri = (t) => {
      const ia = pc.idx[t], ib = pc.idx[t + 1], ic = pc.idx[t + 2];
      if (!g.shoe) return 0;
      /* shoes: faces pointing down are the sole */
      const ny = (pc.sn[ia * 3 + 1] + pc.sn[ib * 3 + 1] + pc.sn[ic * 3 + 1]) / 3;
      const y = (pc.pos[ia * 3 + 1] + pc.pos[ib * 3 + 1] + pc.pos[ic * 3 + 1]) / 3 + pt.pivot.y;
      return ny < -0.3 && y < 0.07 ? 1 : 0; /* only the underside at ground level, not the gaps between the toes */
    };
    /* the old fold leaves triangles facing inward; drop them (the sheets either side still cover) */
    const flipped = t => {
      if (!gn) return false;
      const a = pc.idx[t], b = pc.idx[t + 1], c = pc.idx[t + 2];
      if (!gnw[a] && !gnw[b] && !gnw[c]) return false;
      const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
      const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      let d = 0; for (const v of [a, b, c]) d += nx * gn[v * 3] + ny * gn[v * 3 + 1] + nz * gn[v * 3 + 2];
      return d < 0;
    };
    for (let t = 0; t < pc.idx.length; t += 3) {
      if (flipped(t)) continue;
      const k = tri(t); (k ? sole : main).push(pc.idx[t], pc.idx[t + 1], pc.idx[t + 2]); (k ? soleReg : mainReg).push(triReg[t / 3]);
    }
    const verts = Array.from(pos), norms = pc.sn.slice(), offs = pc.nrm.slice();
    /* cloth shades softer than skin: lean the shading normal toward the smoothed one, so body creases don't print through */
    if (!g.shoe) for (let i = 0; i < norms.length; i += 3) {
      const x = norms[i] * 0.4 + offs[i] * 0.6, y = norms[i + 1] * 0.4 + offs[i + 1] * 0.6, z = norms[i + 2] * 0.4 + offs[i + 2] * 0.6, l = Math.hypot(x, y, z) || 1;
      norms[i] = x / l; norms[i + 1] = y / l; norms[i + 2] = z / l;
    }
    if (gn) for (let i = 0; i < gnw.length; i++) {
      const w = gnw[i]; if (!w) continue;
      for (const arr of [norms, offs]) {
        const x = arr[i * 3] * (1 - w) + gn[i * 3] * w, y = arr[i * 3 + 1] * (1 - w) + gn[i * 3 + 1] * w, z = arr[i * 3 + 2] * (1 - w) + gn[i * 3 + 2] * w, l = Math.hypot(x, y, z) || 1;
        arr[i * 3] = x / l; arr[i * 3 + 1] = y / l; arr[i * 3 + 2] = z / l;
      }
    }
    for (const e of openEdges(pc)) {
      if (!isHem(e)) continue;
      const base = verts.length / 3;
      for (const i of [e.a, e.b]) {
        verts.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        norms.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]); offs.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]);
      }
      for (const i of [e.a, e.b]) {
        verts.push(pos[i * 3] + pc.nrm[i * 3] * RW, pos[i * 3 + 1] + pc.nrm[i * 3 + 1] * RW, pos[i * 3 + 2] + pc.nrm[i * 3 + 2] * RW);
        norms.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]); offs.push(pc.nrm[i * 3], pc.nrm[i * 3 + 1], pc.nrm[i * 3 + 2]);
      }
      /* both windings, so the rim shows from either side */
      rim.push(base, base + 1, base + 3, base, base + 3, base + 2, base, base + 3, base + 1, base, base + 2, base + 3);
      for (let k = 0; k < 4; k++) rimReg.push(triReg[e.t / 3]);
      rp.push(base);
    }
    const res = { verts, norms, offs, main, sole, rim, d, mainReg, soleReg, rimReg, alt: !!alt };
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
      const over = r => wear.some((o, oi) => oi !== wi && o.g.level > w.g.level && (o.g.regions[part] || []).includes(r));
      const keep = (tris, regs) => { const out = []; for (let t = 0; t < tris.length; t += 3) if (!over(regs[t / 3])) out.push(tris[t], tris[t + 1], tris[t + 2]); return out; };
      add(gp.verts, gp.norms, gp.offs, keep(gp.main, gp.mainReg), wi + (gp.alt ? ':alt' : ':main'), OUTW);
      add(gp.verts, gp.norms, gp.offs, keep(gp.sole, gp.soleReg), wi + ':sole', OUTW);
      add(gp.verts, gp.norms, gp.offs, keep(gp.rim, gp.rimReg), wi + ':trim', null);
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

  /* front surface of her torso at (x, y), body space: the furthest-forward torso point nearby */
  function frontZ(x, y) {
    let best = -9; const pt = P.torso;
    for (const rn in pt.regions) {
      const a = pt.regions[rn].attributes.position.array;
      for (let i = 0; i < a.length; i += 3) {
        const X = a[i] + pt.pivot.x, Y = a[i + 1] + pt.pivot.y;
        if (Math.abs(X - x) < 0.035 && Math.abs(Y - y) < 0.035 && a[i + 2] + pt.pivot.z > best) best = a[i + 2] + pt.pivot.z;
      }
    }
    return best;
  }
  /* her outline at height y: radius from a centre in 64 directions, from every part (so thighs count) */
  function ring(y, band) {
    const ck = 'ring|' + y; if (cache.has(ck)) return cache.get(ck);
    const N = 64, r = new Array(N).fill(0); let cz = 0, n = 0; const pts = [];
    for (const pn in P) {
      if (!/^(torso|thigh)/.test(pn)) continue; /* arms hang at waist height: leave them out */
      const pt = P[pn];
      for (const rn in pt.regions) {
        const a = pt.regions[rn].attributes.position.array;
        for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i + 1] + pt.pivot.y - y) < (band || 0.03)) { pts.push(a[i] + pt.pivot.x, a[i + 2] + pt.pivot.z); cz += a[i + 2] + pt.pivot.z; n++; }
      }
    }
    cz = n ? cz / n : 0;
    for (let i = 0; i < pts.length; i += 2) {
      const dx = pts[i], dz = pts[i + 1] - cz, k = ((Math.round(Math.atan2(dx, dz) / (2 * PI) * N) % N) + N) % N;
      r[k] = Math.max(r[k], Math.hypot(dx, dz));
    }
    for (let k = 0; k < N; k++) if (!r[k]) r[k] = Math.max(r[(k + N - 1) % N], r[(k + 1) % N]);
    const res = { r, cz, at: th => { const f = ((th / (2 * PI)) * N % N + N) % N, i = Math.floor(f), u = f - i; return r[i] * (1 - u) + r[(i + 1) % N] * u; } };
    cache.set(ck, res); return res;
  }
  /* a pleated skirt (or a mini) made of panels hung from the waist: each panel swings out with the thigh on its
     side, at half strength, so the legs never cut through; pleats are folds that open towards the hem */
  function makeSkirt(w, T, tp, SM) {
    const sk = w.g.skirt, N = sk.n, top = 1.2, hem = sk.hem, rows = 7, wr = ring(top), mainM = SM(w.color), bandM = SM(GD.shade(w.color, 0.8));
    mainM.side = THREE.DoubleSide; bandM.side = THREE.DoubleSide;
    const ell = th => sk.rx * sk.rz / Math.hypot(sk.rz * Math.sin(th), sk.rx * Math.cos(th));
    const panels = [];
    for (let i = 0; i < N; i++) {
      const th0 = (i - 0.85) / N * 2 * PI, th1 = (i + 0.85) / N * 2 * PI, thc = (th0 + th1) / 2, lay = (i % 2) * 0.007; /* wide overlap; every other panel a hair further out so they never flicker */
      const pos = [], grpBand = [];
      const P3 = (th, row, mid) => {
        const u = row / rows, y = top - 0.035 - (top - 0.035 - hem) * u;
        const r0 = wr.at(th) + 0.04 + lay, r1 = ell(th) + lay, rr = r0 + (r1 - r0) * Math.pow(u, 0.85) + (mid ? sk.pleat * u : 0);
        return [Math.sin(th) * rr, y - tp.y, wr.cz + Math.cos(th) * rr - tp.z];
      };
      const cols = [th0, thc, th1];
      for (let row = 0; row < rows; row++) for (let c = 0; c < 2; c++) {
        const a = P3(cols[c], row, c === 1), b = P3(cols[c + 1], row, c + 1 === 1), a2 = P3(cols[c], row + 1, c === 1), b2 = P3(cols[c + 1], row + 1, c + 1 === 1);
        pos.push(...a, ...a2, ...b, ...b, ...a2, ...b2);
      }
      /* waistband: a short straight strip on top */
      const band = [];
      for (let c = 0; c < 2; c++) {
        const t0 = cols[c], t1 = cols[c + 1], r0 = wr.at(t0) + 0.042, r1 = wr.at(t1) + 0.042;
        const q = (th, rr, y) => [Math.sin(th) * rr, y - tp.y, wr.cz + Math.cos(th) * rr - tp.z];
        band.push(...q(t0, r0, top + 0.03), ...q(t0, r0, top - 0.04), ...q(t1, r1, top + 0.03), ...q(t1, r1, top + 0.03), ...q(t0, r0, top - 0.04), ...q(t1, r1, top - 0.04));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(band, 3)); bg.computeVertexNormals();
      const tc = P3(thc, 0, false), hinge = new THREE.Group(); hinge.position.set(tc[0], tc[1], tc[2]);
      const m = new THREE.Mesh(g, mainM); m.position.set(-tc[0], -tc[1], -tc[2]); hinge.add(m);
      /* the hem's dark edge, standing in for the outline on this thin cloth */
      const hl = []; { const a = P3(cols[0], rows, false), b = P3(cols[1], rows, true), c = P3(cols[2], rows, false); hl.push(...a, ...b, ...b, ...c); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(hl, 3));
      const line = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a1638 })); line.position.copy(m.position); hinge.add(line);
      T.add(hinge); T.add(new THREE.Mesh(bg, bandM));
      panels.push({ hinge, th: thc, axis: new THREE.Vector3(Math.cos(thc), 0, -Math.sin(thc)), wL: Math.max(0, Math.min(1, 0.5 + Math.sin(thc) * 0.9)) });
    }
    return panels;
  }
  /* item details that are not grown from the body: lapels, patches, stripes, platform soles, skirts */
  function extras(wear, groups, rig, SM, matFor, matCache) {
    const T = groups.torso, tp = P.torso.pivot, mat = k => matCache[k] || (matCache[k] = matFor(k));
    const RB = GD.RBox || ((x, y, z) => new THREE.BoxGeometry(x, y, z));
    wear.forEach((w, wi) => {
      const g = w.g, d = g.level * GAP + g.extra;
      if (g.blazer) {
        const lap = SM(GD.shade(w.color, 1.25)), shirt = SM('#ffffff'), gold = SM('#f5c542');
        const z0 = frontZ(0, 1.6) + d;
        const sh = new THREE.Mesh(RB(0.17, 0.3, 0.02), shirt); sh.position.set(0, 1.6 - tp.y, z0 - tp.z + 0.004); T.add(sh);
        for (const s of [-1, 1]) {
          const l = new THREE.Mesh(RB(0.07, 0.36, 0.022), lap); l.position.set(s * 0.1, 1.58 - tp.y, frontZ(s * 0.1, 1.58) + d + 0.012 - tp.z); l.rotation.z = s * 0.38; l.rotation.x = -0.12; T.add(l);
        }
        for (const y of [1.36, 1.24]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 10), gold); b.position.set(0, y - tp.y, frontZ(0, y) + d + 0.01 - tp.z); T.add(b); }
      }
      if (g.varsity) {
        const gold = SM('#f5c542'), white = SM('#ffffff');
        const pz = frontZ(-0.17, 1.55) + d;
        const pt = new THREE.Mesh(RB(0.14, 0.16, 0.025), gold); pt.position.set(-0.17, 1.55 - tp.y, pz + 0.008 - tp.z); pt.rotation.y = -0.25; T.add(pt);
        const pl = new THREE.Mesh(RB(0.035, 0.66, 0.02), white); pl.position.set(0, 1.38 - tp.y, frontZ(0, 1.38) + d + 0.006 - tp.z); pl.rotation.x = -0.08; T.add(pl);
      }
      if (g.stripes) for (const pn of ['thighL', 'thighR', 'shinL', 'shinR']) {
        const pt = P[pn], s = pn.endsWith('L') ? 1 : -1, regs = (g.regions[pn] || []).filter(r => pt.regions[r]);
        if (!regs.length) continue;
        const pc = piece(regs.map(r => pt.regions[r])), n = pc.pos.length / 3;
        let ymin = 9, ymax = -9, zc = 0; for (let i = 0; i < n; i++) { ymin = Math.min(ymin, pc.pos[i * 3 + 1]); ymax = Math.max(ymax, pc.pos[i * 3 + 1]); zc += pc.pos[i * 3 + 2]; } zc /= n;
        const pts = [];
        for (let y = ymax - 0.01; y > ymin + 0.01; y -= 0.025) {
          let bx = null;
          for (let i = 0; i < n; i++) if (Math.abs(pc.pos[i * 3 + 1] - y) < 0.02 && Math.abs(pc.pos[i * 3 + 2] - zc) < 0.05 && (bx === null || s * pc.pos[i * 3] > s * bx)) bx = pc.pos[i * 3];
          if (bx !== null) pts.push([bx + s * (d + 0.012), y, zc]);
        }
        for (let it = 0; it < 3; it++) for (let k = 1; k < pts.length - 1; k++) pts[k][0] = (pts[k - 1][0] + 2 * pts[k][0] + pts[k + 1][0]) / 4;
        if (pts.length < 2) continue;
        const pos = []; const W = 0.022;
        for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; pos.push(a[0], a[1], a[2] - W, b[0], b[1], b[2] - W, a[0], a[1], a[2] + W, a[0], a[1], a[2] + W, b[0], b[1], b[2] - W, b[0], b[1], b[2] + W); }
        const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals();
        const sm = SM('#ffffff'); sm.side = THREE.DoubleSide; groups[pn].add(new THREE.Mesh(sg, sm));
      }
      if (g.platform) for (const pn of ['shinL', 'shinR']) {
        const fb = new THREE.Box3().setFromBufferAttribute(P[pn].regions.foot.attributes.position);
        const so = new THREE.Mesh(RB(fb.max.x - fb.min.x + 0.09, g.platform, fb.max.z - fb.min.z + 0.09), mat(wi + ':sole'));
        so.position.set((fb.min.x + fb.max.x) / 2, fb.min.y - g.platform / 2 + 0.03, (fb.min.z + fb.max.z) / 2); groups[pn].add(so);
        const ol = new THREE.Mesh(so.geometry, OUT3); ol.scale.set(1.05, 1.12, 1.04); so.add(ol);
      }
      if (g.skirt) rig.skirt = makeSkirt(w, T, tp, SM);
    });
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
      if (kind === 'trim') return SM(w.g.trim || GD.shade(w.color, w.color.toLowerCase() === '#ffffff' ? 0.86 : 0.78));
      if (kind === 'alt') return SM(w.alt[Object.keys(w.alt)[0]]);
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
        const mk = top ? wear.indexOf(top) + (top.g.alt && top.g.alt[pn.slice(0, -1)] ? ':alt' : ':main') : null;
        const ballMat = top ? (matCache[mk] || (matCache[mk] = matFor(mk))) : skinM;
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
    extras(wear, groups, rig, SM, matFor, matCache);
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
    if (rig.skirt) {
      const tR = rig.thigh[0].rotation.x, tL = rig.thigh[1].rotation.x;
      const sk = rig.skirt, n = sk.length, raw = sk.map(p => { const th = p.wL * tL + (1 - p.wL) * tR; return 0.55 * Math.max(0, -th * Math.cos(p.th)); });
      for (let i = 0; i < n; i++) {
        /* each panel follows its neighbours a little, so the cloth opens as one piece instead of slitting */
        const out = 0.25 * raw[(i + n - 1) % n] + 0.5 * raw[i] + 0.25 * raw[(i + 1) % n] + (dance ? 0.08 * Math.abs(Math.sin(t * 6.2)) : 0) + 0.02 * run;
        sk[i].hinge.quaternion.setFromAxisAngle(sk[i].axis, -out);
      }
    }
    if (rig.exprT > 0) rig.exprT -= dt;
    let f = rig.exprT > 0 ? rig.expr : 0;
    if (!f && dance && Math.sin(t * 1.3) > 0.2) f = 2;
    if (!f && closed) f = 1;
    rig.tex.offset.x = f * 0.25;
  }

  GD.Model3D = { load, active, wanted, attach, pose, GARMENTS, get state() { return state; } };
})();
