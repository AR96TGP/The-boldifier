/* Glam Dash: Meadow Isle dressed with real cartoon models (Storybook look).
   Models: Quaternius "Stylized Nature MegaKit" (CC0) for bushes, trees, rocks, grass and flowers,
   and KayKit "Medieval Hexagon Pack" (CC0, Kay Lousberg) for the clouds. All packed into models/meadow.json.
   Gameplay is untouched: the four rocks keep the same spots and collision size as before.
   Until the models have loaded (or if they fail to load) Meadow is built the old way. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3;
  const hex = h => new THREE.Color(h);
  const ROCKS = [[8.5, -4.5], [-8.5, 4.5], [-2.5, -9.5], [3, 9.5]];
  const cache = {};
  let ready = false;

  const oldMeadow = GD.Arena.BUILD.meadow;
  GD.Arena.BUILD.meadow = k => (ready ? buildMeadow(k) : oldMeadow(k));

  /* ---------- load the models once, then rebuild Meadow if it is on screen ---------- */
  function flatten(root) {
    root.updateMatrixWorld(true);
    const parts = [], bb = new THREE.Box3();
    root.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry.clone();
      /* the packed file stores positions and normals as small integers: turn them back into floats before moving them */
      ['position', 'normal'].forEach(n => {
        const a = g.attributes[n]; if (!a || a.array instanceof Float32Array) return;
        const f = new Float32Array(a.count * 3);
        for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
        g.setAttribute(n, new THREE.Float32BufferAttribute(f, 3));
      });
      g.applyMatrix4(o.matrixWorld);
      g.computeBoundingBox(); bb.union(g.boundingBox);
      parts.push({ g, m: o.material });
    });
    const c = bb.getCenter(new V());
    parts.forEach(p => { p.g.translate(-c.x, -bb.min.y, -c.z); if (!p.g.attributes.normal) p.g.computeVertexNormals(); });
    return { parts, size: bb.getSize(new V()) };
  }
  if (THREE.GLTFLoader) {
    /* The game page blocks fetches of data: and blob: addresses, so the model file is fetched as plain JSON,
       its embedded binary is decoded here and handed to the loader as an in-memory GLB. */
    const done = gltf => {
      gltf.scene.children.forEach(n => { cache[n.name] = flatten(n); });
      ready = ['bushA', 'bushB', 'tree', 'tree2', 'rock', 'rock2', 'tuft', 'tuft2', 'flower', 'clover', 'cloud', 'cloud2'].every(n => cache[n]);
      if (ready && GD.Game && GD.Game.rebuildWorld) GD.Game.rebuildWorld('meadow');
    };
    const fail = e => { console.warn('Meadow models did not load, keeping the old Meadow', e); };
    fetch('models/meadow.json?v=1218b').then(r => r.json()).then(j => {
      const uri = j.buffers[0].uri, b64 = uri.slice(uri.indexOf(',') + 1);
      const s = atob(b64), bin = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
      delete j.buffers[0].uri;
      const pad = (n, m) => (n + m - 1) & ~(m - 1);
      const js = new TextEncoder().encode(JSON.stringify(j)), jl = pad(js.length, 4), bl = pad(bin.length, 4);
      const glb = new Uint8Array(12 + 8 + jl + 8 + bl), dv = new DataView(glb.buffer);
      dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true);
      dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true);
      glb.fill(0x20, 20, 20 + jl); glb.set(js, 20);
      const bo = 20 + jl; dv.setUint32(bo, bl, true); dv.setUint32(bo + 4, 0x004E4942, true); glb.set(bin, bo + 8);
      new THREE.GLTFLoader().parse(glb.buffer, 'models/', done, fail);
    }).catch(fail);
  }

  /* ---------- materials: the pack's textures, tinted a touch brighter for the game's sunny look ---------- */
  function mat(k, src, role) {
    const key = role + '|' + src.uuid;
    if (k._mc[key]) return k._mc[key];
    const n = (src.name || '').toLowerCase();
    const o = { roughness: 0.85, flatShading: false };
    if (src.map) { o.map = src.map; o.map.encoding = THREE.LinearEncoding; o.alphaTest = 0.45; o.side = THREE.DoubleSide; }
    let c = src.color ? src.color.clone().convertLinearToSRGB() : hex(0xffffff);
    if (role === 'cloud') { c = hex(0xffffff); o.map = null; o.alphaTest = 0; o.side = THREE.FrontSide; o.emissive = hex(0xffffff); o.emissiveIntensity = 0.25; }
    else if (/bark/.test(n)) { c = hex('#8a5a3c'); o.flatShading = true; }
    else if (/leaves_normaltree|^leaves$/.test(n)) c = hex('#c8ff9a');
    else if (/cherry/.test(n)) c = hex('#ffc4ec');
    else if (/grass/.test(n)) c = hex('#b8ff8a');
    else if (/rock/.test(n) || role === 'rock') { c = hex('#ffffff'); o.emissive = hex('#5a5068'); o.emissiveIntensity = 0.6; o.side = THREE.FrontSide; o.alphaTest = 0; }
    else c = hex(0xffffff);
    o.color = c;
    const m = GD.Arena.seeThru(new THREE.MeshStandardMaterial(o));
    k._mc[key] = m; return m;
  }

  /* ---------- instanced placement of a loaded model ---------- */
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V(), pp = new V(), UP = new V(0, 1, 0), cc = new THREE.Color();
  function place(k, name, role, items) {
    const md = cache[name]; if (!md || !items.length) return;
    md.parts.forEach(pt => {
      const im = new THREE.InstancedMesh(pt.g, mat(k, pt.m, role), items.length);
      im.frustumCulled = false; /* instances are spread around the island, far from the model's own centre */
      items.forEach((it, i) => {
        q.setFromAxisAngle(UP, it.ry || 0); pp.set(it.x, it.y || 0, it.z);
        const s = it.s; if (Array.isArray(s)) sc.set(s[0], s[1], s[2]); else sc.setScalar(s);
        m4.compose(pp, q, sc); im.setMatrixAt(i, m4);
      });
      k.group.add(im);
    });
  }
  const fitW = (name, w) => w / Math.max(cache[name].size.x, cache[name].size.z);
  const fitH = (name, h) => h / cache[name].size.y;

  /* ---------- rocky cliff under an island, with hanging grass and roots ---------- */
  function cliff(k, ring, o) {
    /* ring: points {x,z,nx,nz} around the top edge; o: top, depth, grow, cx, cz, rings, roots, hang, hangK, seed */
    const N = ring.length, rings = o.rings || 8, seed = k.seed, s0 = o.seed || 0;
    const pos = [], cols = [];
    const grass = hex('#58b845'), grass2 = hex('#4aa83c'), dirt = hex('#8f5a3c'), dirt2 = hex('#a86f4c'), rk = hex('#a3948e'), rk2 = hex('#8a7b77'), rk3 = hex('#b6a8a0');
    const prof = [];
    for (let j = 0; j <= rings; j++) {
      const y = o.top - (j === 0 ? 0 : j === 1 ? 0.32 : 0.32 + Math.pow((j - 1) / (rings - 1), 1.15) * (o.depth - 0.32));
      const shrink = j <= 1 ? 1 : 1 - Math.pow((j - 1) / (rings - 1), 1.35) * 0.92;
      const out = j === 0 ? o.grow : j === 1 ? o.grow + 0.12 : o.grow * 0.6;
      prof.push({ y, shrink, out });
    }
    const P = (i, j) => {
      const e = ring[i % N], pr = prof[j];
      const jit = j === 0 ? 0 : (seed(i * 3 + s0, j * 7 + 1) - 0.5) * (j === 1 ? 0.25 : 0.7);
      const x = o.cx + (e.x - o.cx + e.nx * (pr.out + jit)) * pr.shrink, z = o.cz + (e.z - o.cz + e.nz * (pr.out + jit)) * pr.shrink;
      return [x, pr.y + (j > 1 && j < rings ? (seed(i + s0, j) - 0.5) * 0.35 : 0), z];
    };
    const tip = [o.cx, o.top - o.depth * 1.12, o.cz];
    const face = (a, b, c, col) => { pos.push(...a, ...b, ...c); for (let r = 0; r < 3; r++) cols.push(col.r, col.g, col.b); };
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < N; i++) {
        const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
        const my = (a[1] + c[1]) / 2 - o.top;
        const drip = seed(Math.floor(i / 2) + s0, 99) > 0.55 ? 0.55 : 0;
        let col;
        if (my > -0.42 - drip) col = seed(i, j + 50) > 0.5 ? grass : grass2;
        else if (my > -1.35) col = seed(i, j + 60) > 0.5 ? dirt : dirt2;
        else col = [rk, rk2, rk3][(j + Math.floor(seed(i + s0, j + 70) * 1.6)) % 3];
        face(a, c, d, col); face(a, b, c, col);
      }
    }
    for (let i = 0; i < N; i++) { const a = P(i, rings), b = P(i + 1, rings); face(a, b, tip, rk2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    k.group.add(new THREE.Mesh(g, k.stdRaw(0xffffff, { vertexColors: true, emissive: 0x2a2228, emissiveIntensity: 1 })));
    /* grass hanging over the lip */
    const hg = new THREE.ConeGeometry(0.11, 1, 4).rotateX(PI).translate(0, -0.5, 0);
    const nh = Math.floor(N * (o.hang || 1.2));
    const hm = new THREE.InstancedMesh(hg, k.stdRaw(0xffffff), nh);
    for (let i = 0; i < nh; i++) {
      const u = (i + seed(i, 3)) / nh * N, e = ring[Math.floor(u) % N], pr = prof[1];
      const x = o.cx + (e.x - o.cx + e.nx * (pr.out + 0.02)), z = o.cz + (e.z - o.cz + e.nz * (pr.out + 0.02));
      pp.set(x, o.top - 0.1, z); q.setFromAxisAngle(UP, seed(i, 4) * TAU);
      sc.set(1, (0.35 + seed(i, 5) * 0.9) * (o.hangK || 1), 1); m4.compose(pp, q, sc); hm.setMatrixAt(i, m4);
      hm.setColorAt(i, cc.set(seed(i, 6) > 0.5 ? '#58b845' : '#6ccf4f'));
    }
    k.group.add(hm);
    /* roots poking out of the dirt */
    const nr = o.roots == null ? 12 : o.roots, rootM = k.stdRaw(0x6b4128);
    for (let r = 0; r < nr; r++) {
      const e = ring[Math.floor(seed(r + s0, 21) * N)], pts = [];
      const len = 1.2 + seed(r, 22) * 1.6, sway = (seed(r, 23) - 0.5) * 1.2;
      for (let s = 0; s <= 4; s++) {
        const t = s / 4, j = 1 + t * 2.2, pr0 = prof[Math.min(rings, Math.floor(j))], pr1 = prof[Math.min(rings, Math.ceil(j))], f = j - Math.floor(j);
        const sh = pr0.shrink + (pr1.shrink - pr0.shrink) * f, out = (pr0.out + (pr1.out - pr0.out) * f) + 0.06;
        pts.push(new V(o.cx + (e.x - o.cx + e.nx * out) * sh - e.nz * sway * t, o.top - 0.35 - t * len, o.cz + (e.z - o.cz + e.nz * out) * sh + e.nx * sway * t));
      }
      k.group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.05 + seed(r, 24) * 0.03, 4, false), rootM));
    }
  }

  /* ---------- the Storybook Meadow ---------- */
  function buildMeadow(k) {
    k._mc = {};
    const { group, outer, sdf, ext, seed, rock } = k;
    /* green top rim and the rocky cliff underneath */
    k.slab(2.3, -0.12, 0.3, 0x58b845, 1);
    const ring = []; const NR = 110; for (let i = 0; i < NR; i++) ring.push(outer.at(i / NR));
    cliff(k, ring, { top: -0.12, depth: 7.5, grow: 2.3, cx: 0, cz: 0, rings: 9, roots: 16 });

    /* edge: a hedge of flowering bushes with small trees behind (same spot as the old ball bushes) */
    const n = Math.round(outer.L / 2.0), bushes = { bushA: [], bushB: [] }, trees = { tree: [], tree2: [] };
    for (let i = 0; i < n; i++) {
      const e = outer.at(i / n), s = 0.9 + seed(i, 1) * 0.35, key = (i + Math.floor(seed(i, 9) * 2)) % 2 ? 'bushB' : 'bushA';
      const w = fitW(key, 2.5) * s;
      bushes[key].push({ x: e.x + e.nx * 0.85, z: e.z + e.nz * 0.85, ry: seed(i, 2) * TAU, s: w });
      if (i % 5 === 2) {
        const tk = seed(i, 4) > 0.5 ? 'tree' : 'tree2', th = 2.8 + seed(i, 5) * 1.3;
        trees[tk].push({ x: e.x + e.nx * 2.0, z: e.z + e.nz * 2.0, ry: seed(i, 6) * TAU, s: fitH(tk, th) });
      }
    }
    Object.entries(bushes).forEach(([b, it]) => place(k, b, 'bush', it));
    Object.entries(trees).forEach(([t, it]) => place(k, t, 'tree', it));

    /* the four rocks: same spots and the same collision size as before */
    const rk = [[], []];
    ROCKS.forEach(([x, z], i) => {
      const key = i % 2 ? 'rock2' : 'rock';
      const w = fitW(key, 2.35), hmax = 1.9 / cache[key].size.y;
      rk[i % 2].push({ x, y: -0.08, z, ry: x, s: [w, Math.min(w, hmax), w] });
      rock(x, z, 1.0, null);
    });
    place(k, 'rock', 'rock', rk[0]); place(k, 'rock2', 'rock', rk[1]);

    /* grass tufts, flowers and clover on the floor (they block nothing) */
    const spots = (cnt, kk) => {
      const out = [];
      for (let i = 0; i < cnt; i++) {
        let x, z, t = 0;
        do { x = (seed(i, kk + t) * 2 - 1) * ext; z = (seed(i, kk + 40 + t) * 2 - 1) * ext; t++; }
        while ((sdf(x, z) > -1.2 || ROCKS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.6)) && t < 25);
        out.push({ x, z, ry: seed(i, kk + 80) * TAU });
      }
      return out;
    };
    const t1 = spots(46, 3);
    place(k, 'tuft', 'tuft', t1.filter((_, i) => i % 2).map(s => ({ ...s, s: fitH('tuft', 0.45) })));
    place(k, 'tuft2', 'tuft', t1.filter((_, i) => !(i % 2)).map(s => ({ ...s, s: fitH('tuft2', 0.4) })));
    const f1 = spots(27, 11);
    place(k, 'flower', 'flower', f1.filter((_, i) => i % 3 !== 2).map(s => ({ ...s, s: fitH('flower', 0.55) })));
    place(k, 'clover', 'flower', f1.filter((_, i) => i % 3 === 2).map(s => ({ ...s, s: fitH('clover', 0.35) })));

    /* small floating islands in the sky, each with a tree or a bush */
    const isl = { tree: [], tree2: [], bushA: [] };
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + 0.4, d = 30 + seed(i, 9) * 16, y = -9 + seed(i, 4) * 12, s = 1.5 + seed(i, 6) * 1.7;
      const cx = Math.cos(a) * d, cz = Math.sin(a) * d, pts = [], M = 16;
      for (let j = 0; j < M; j++) { const b = -j / M * TAU, rr = s * (0.9 + seed(i * 20 + j, 4) * 0.2); pts.push({ x: cx + Math.cos(b) * rr, z: cz + Math.sin(b) * rr, nx: Math.cos(b), nz: Math.sin(b) }); }
      cliff(k, pts, { top: y, depth: s * 2.4, grow: 0, cx, cz, rings: 5, roots: 3, hang: 1.5, hangK: 0.6, seed: i * 31 });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(s * 1.02, s * 1.02, 0.2, 16), k.std(0x7ddc5a)); top.position.set(cx, y + 0.1, cz); group.add(top);
      if (i % 2 === 0) { const tk = i % 4 ? 'tree2' : 'tree'; isl[tk].push({ x: cx + 0.2, y: y + 0.15, z: cz - 0.1, ry: seed(i, 7) * TAU, s: fitH(tk, s * 1.7) }); }
      isl.bushA.push({ x: cx - s * 0.45, y: y + 0.15, z: cz + s * 0.3, ry: seed(i, 8) * TAU, s: fitW('bushA', s * 0.7) });
    }
    place(k, 'tree', 'tree', isl.tree); place(k, 'tree2', 'tree', isl.tree2); place(k, 'bushA', 'bush', isl.bushA);

    /* puffy clouds below and around */
    const cl = { cloud: [], cloud2: [] };
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + 0.2, d = 18 + seed(i, 11) * 22, y = -14 + seed(i, 12) * 8 + (i % 4 === 0 ? 14 : 0);
      cl[i % 2 ? 'cloud2' : 'cloud'].push({ x: Math.cos(a) * d, y, z: Math.sin(a) * d, ry: seed(i, 13) * TAU, s: 1.6 + seed(i, 14) * 1.4 });
    }
    place(k, 'cloud', 'cloud', cl.cloud); place(k, 'cloud2', 'cloud', cl.cloud2);
  }
})();
