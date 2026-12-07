/* Glam Dash: 3D world, gameplay and boss */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const R = 13, CS = 0.56;
  const CONFETTI = ['#ff4fa3', '#ffd23f', '#9b7bff', '#4fd1ff', '#ffffff', '#5fe39a'];
  const sfx = n => GD.Audio.play(n);

  const G = GD.Game = { input: { x: 0, y: 0 } };
  const cb = { hud() {}, end() {}, float() {}, banner() {}, hurt() {} };
  G.on = (k, f) => { cb[k] = f; };

  let renderer, scene, camera, clock, canvas;
  let view = 'menu', mode = 'menu', charRot = 0, shake = 0, focus = 'body', panelFrac = 0.56, showTrail = false;
  const ROOM = new V(120, 0, 0); /* the cozy dressing room sits far away from the arena */
  let player = null, r = null, boss = null;
  let enemies = [], pending = [], pickups = [], bombs = [], puddles = [], spikes = [];
  const rocks = [], sweepers = [];
  const camPos = new V(0, 3, 9), camLook = new V(0, 1, 0), tp = new V(), tl = new V(), tv = new V();
  const S = {};

  /* ---------- shared assets ---------- */
  function shared() {
    S.blob = new THREE.IcosahedronGeometry(1, 1);
    S.sph = new THREE.SphereGeometry(1, 8, 6);
    S.box = new THREE.BoxGeometry(1, 1, 1);
    S.cone = new THREE.ConeGeometry(1, 1, 4);
    S.circle = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2);
    S.ring = new THREE.RingGeometry(0.86, 1, 40).rotateX(-PI / 2);
    S.white = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.5 });
    S.dark = new THREE.MeshStandardMaterial({ color: 0x2a1638, flatShading: true });
    S.shadowM = new THREE.MeshBasicMaterial({ color: 0x2a1638, transparent: true, opacity: 0.22, depthWrite: false });
    S.gemGeo = new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.35, 1);
    S.gemM = new THREE.MeshStandardMaterial({ color: 0xff5fb8, flatShading: true, roughness: 0.25, emissive: 0xff2f9a, emissiveIntensity: 0.35 });
    S.coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 12).rotateX(PI / 2);
    S.coinM = new THREE.MeshStandardMaterial({ color: 0xffc83d, flatShading: true, roughness: 0.3, metalness: 0.2, emissive: 0x7a5200, emissiveIntensity: 0.35 });
    S.heartGeo = new THREE.ExtrudeGeometry(GD.heartShape(2.6), { depth: 0.14, bevelEnabled: false, curveSegments: 6 }).center();
    S.heartM = new THREE.MeshStandardMaterial({ color: 0xff3366, flatShading: true, roughness: 0.3, emissive: 0xaa0033, emissiveIntensity: 0.3 });
    S.bombM = new THREE.MeshStandardMaterial({ color: 0x2b2340, flatShading: true, roughness: 0.4 });
    S.fuseM = new THREE.MeshStandardMaterial({ color: 0xc8a06a, flatShading: true });
    S.spikeM = new THREE.MeshStandardMaterial({ color: 0xd9561c, flatShading: true });
    S.steelM = new THREE.MeshStandardMaterial({ color: 0xe6e1f0, flatShading: true, roughness: 0.3, metalness: 0.2 });
    S.starGeo = new THREE.OctahedronGeometry(0.13, 0);
    S.starM = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    S.goldM = new THREE.MeshStandardMaterial({ color: 0xf5c542, flatShading: true, metalness: 0.3, roughness: 0.35, emissive: 0x3a2500 });
  }

  const makeShadow = rad => { const m = new THREE.Mesh(S.circle, S.shadowM); m.scale.setScalar(rad); m.position.y = 0.05; scene.add(m); return m; };
  const withOutline = (mesh, k) => { const o = new THREE.Mesh(mesh.geometry, GD.OUTLINE); o.scale.setScalar(k); mesh.add(o); return mesh; };

  /* ---------- arena ---------- */
  function buildArena() {
    const A = new THREE.Group(); scene.add(A);
    const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.9 }, o || {}));
    const tiles = [];
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z < (R + 0.6) * (R + 0.6)) tiles.push([x, z]);
    const ti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.4, 0.98), std(0xffffff), tiles.length);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    tiles.forEach(([x, z], i) => {
      m4.makeTranslation(x, -0.2 + (Math.abs(x * 7 + z * 13) % 3) * 0.006, z); ti.setMatrixAt(i, m4);
      col.set(((x + z) & 1) ? '#7ddc5a' : '#69c94b').offsetHSL((Math.abs(x * 31 + z * 17) % 10) / 500, 0, (Math.abs(x * 13 + z * 7) % 10) / 250 - 0.02);
      ti.setColorAt(i, col);
    });
    A.add(ti);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.6, R + 1.4, 0.6, 30), std(0x58b845)); lip.position.y = -0.42; A.add(lip);
    const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.4, 4, 7.5, 14), std(0xa86f4c)); rockBase.position.y = -4.4; A.add(rockBase);
    const rock2 = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.45, R + 0.4, 1.4, 14), std(0x8f5a3c)); rock2.position.y = -1.3; A.add(rock2);

    /* hedges around the edge: the wall that keeps her safe */
    const NH = 54;
    const hedge = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std(0xffffff, { roughness: 0.8 }), NH);
    const hedgeO = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.07, 1), GD.OUTLINE, NH);
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), std(0xffffff, { roughness: 0.6 }), NH * 2);
    const q = new THREE.Quaternion(), sc = new V(), p = new V();
    for (let i = 0; i < NH; i++) {
      const a = i / NH * TAU, rr = R + 0.75, s = 0.85 + ((i * 37) % 7) / 25;
      p.set(Math.sin(a) * rr, 0.45, Math.cos(a) * rr); sc.set(s * 1.05, s * 0.85, s * 0.9); q.setFromAxisAngle(new V(0, 1, 0), a);
      m4.compose(p, q, sc); hedge.setMatrixAt(i, m4); hedgeO.setMatrixAt(i, m4);
      hedge.setColorAt(i, col.set(i % 2 ? '#3fae4a' : '#47b851'));
      for (let k = 0; k < 2; k++) {
        const b = a + (k ? 0.03 : -0.04);
        p.set(Math.sin(b) * (rr - 0.3), 1.05 + k * 0.1, Math.cos(b) * (rr - 0.3)); sc.set(1, 1, 1);
        m4.compose(p, q, sc); fl.setMatrixAt(i * 2 + k, m4); fl.setColorAt(i * 2 + k, col.set(pick(['#ff6fb5', '#ffffff', '#ffe066', '#ff9ad5'])));
      }
    }
    A.add(hedgeO, hedge, fl);

    /* boulders: obstacles to trick enemies into */
    for (const [x, z] of [[8.5, -4.5], [-8.5, 4.5], [-2.5, -9.5], [3, 9.5]]) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), std(0xb9b2c8)); m.position.set(x, 0.5, z); m.scale.set(1, 0.85, 1); m.rotation.y = x;
      withOutline(m, 1.07); A.add(m);
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), std(0x5fbf4a)); top.position.set(x + 0.2, 1.25, z - 0.1); A.add(top);
      rocks.push({ x, z, r: 1.0 });
    }
    /* decorations (no collisions) */
    const deco = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.28, 4), std(0x3f9e36), 80);
    const flw = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), std(0xffffff), 50);
    for (let i = 0; i < 80; i++) {
      const a = i * 2.39996, d = 2 + ((i * 53) % 100) / 100 * (R - 3);
      p.set(Math.cos(a) * d, 0.12, Math.sin(a) * d); sc.set(1, 1, 1); q.identity();
      m4.compose(p, q, sc); deco.setMatrixAt(i, m4);
      if (i < 50) { p.y = 0.08; p.x += 0.15; m4.compose(p, q, sc); flw.setMatrixAt(i, m4); flw.setColorAt(i, col.set(pick(['#ff6fb5', '#ffffff', '#ffe066', '#9fe3ff']))); }
    }
    A.add(deco, flw);

    /* sky decor: floating islands and clouds */
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + 0.4, d = rand(30, 46), g = new THREE.Group();
      g.position.set(Math.cos(a) * d, rand(-9, 3), Math.sin(a) * d);
      const s = rand(1.5, 3.2);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(s, s * 0.9, 0.6, 8), std(0x7ddc5a)); g.add(t);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.9, 0.4, s * 1.6, 8), std(0xa86f4c)); b.position.y = -s * 0.8 - 0.3; g.add(b);
      if (i % 2) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(s * 0.45, 0), std(0x47b851)); tr.position.y = s * 0.55; g.add(tr); }
      A.add(g);
    }
    const cloudM = std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group(), a = i / 14 * TAU, d = rand(18, 40);
      g.position.set(Math.cos(a) * d, rand(-14, -6), Math.sin(a) * d);
      for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(1.5, 2.6), 0), cloudM); c.position.set(k * 1.8 - 2.7, rand(-0.4, 0.6), rand(-0.8, 0.8)); g.add(c); }
      A.add(g);
    }

    /* sweepers */
    [[-6, -3, 1], [6, 3, -1]].forEach(([x, z, dir]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.0, 8), std(0x8a63ff)); post.position.y = 0.5; withOutline(post, 1.08); g.add(post);
      const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), S.goldM); cap.position.y = 1.1; g.add(cap);
      const bar = new THREE.Group(); bar.position.y = -1; g.add(bar);
      const L = 4.3, n = 12, pink = std(0xff4fa3, { roughness: 0.5 }), wht = std(0xffffff, { roughness: 0.5 });
      for (let i = 0; i < n; i++) {
        const s = new THREE.Mesh(S.box, i % 2 ? wht : pink); s.scale.set(2 * L / n, 0.32, 0.32); s.position.x = -L + (i + 0.5) * (2 * L / n); bar.add(s);
      }
      const ob = new THREE.Mesh(S.box, GD.OUTLINE); ob.scale.set(2 * L + 0.1, 0.4, 0.4); bar.add(ob);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(S.sph, pink); e.scale.setScalar(0.27); e.position.x = s * L; bar.add(e); }
      sweepers.push({ x, z, g, bar, ang: Math.random() * TAU, dir, L, rise: 0, on: false });
    });
  }

  /* ---------- particles and rings ---------- */
  /* two pools: sparkles (octahedra) and little hearts for the Love hearts trail */
  const pAxis = new V(0.5, 1, 0.3).normalize(), pq = new THREE.Quaternion(), ps = new V(), pmx = new THREE.Matrix4(), pcol = new THREE.Color();
  let SPARK, HEARTS;
  function makePool(geo, n, spin) {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    mesh.frustumCulled = false;
    const z = new THREE.Matrix4().makeScale(0, 0, 0), list = [];
    for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, z); mesh.setColorAt(i, pcol.set(1, 1, 1)); list.push({ i, on: false, p: new V(), v: new V(), life: 0, max: 1, s: 1, g: 0, rot: 0, floor: 0.05 }); }
    scene.add(mesh);
    return { mesh, list, idx: 0, n, spin };
  }
  function initParticles() {
    SPARK = makePool(new THREE.OctahedronGeometry(0.1, 0), 520, true);
    HEARTS = makePool(new THREE.ExtrudeGeometry(GD.heartShape(1.1), { depth: 0.05, bevelEnabled: false, curveSegments: 4 }).center(), 90, false);
  }
  function burst(x, y, z, n, cols, spd, size, life, grav, up, pool) {
    const P = pool || SPARK;
    for (let k = 0; k < n; k++) {
      const p = P.list[P.idx]; P.idx = (P.idx + 1) % P.n;
      p.on = true; p.p.set(x, y, z); p.floor = y < 20 ? 0.05 : y - 30;
      const a = Math.random() * TAU, s = spd * rand(0.35, 1), h = s * rand(0.4, 1);
      p.v.set(Math.cos(a) * h, (up || 0) + s * rand(-0.2, 1), Math.sin(a) * h);
      p.life = p.max = life * rand(0.6, 1.1); p.s = size * rand(0.6, 1.25); p.g = grav; p.rot = Math.random() * TAU;
      P.mesh.setColorAt(p.i, pcol.set(pick(cols)));
    }
    P.mesh.instanceColor.needsUpdate = true;
  }
  function updPool(P, dt) {
    let any = false;
    for (const p of P.list) {
      if (!p.on) continue; any = true;
      p.life -= dt;
      if (p.life <= 0) { p.on = false; pmx.makeScale(0, 0, 0); P.mesh.setMatrixAt(p.i, pmx); continue; }
      p.v.y -= p.g * dt; p.p.addScaledVector(p.v, dt);
      if (p.p.y < p.floor) { p.p.y = p.floor; p.v.y *= -0.3; p.v.x *= 0.8; p.v.z *= 0.8; }
      const k = p.s * Math.sqrt(p.life / p.max); ps.set(k, k, k);
      if (P.spin) pq.setFromAxisAngle(pAxis, p.rot + p.life * 6);
      else pq.setFromAxisAngle(UPV, Math.sin(p.rot + p.life * 4) * 0.6); /* hearts sway but stay upright */
      pmx.compose(p.p, pq, ps); P.mesh.setMatrixAt(p.i, pmx);
    }
    if (any) P.mesh.instanceMatrix.needsUpdate = true;
  }
  function updParticles(dt) { updPool(SPARK, dt); updPool(HEARTS, dt); }

  /* ---------- dash trail ----------
     A ribbon that follows her while she runs (wider and longer while dashing), plus sparkles,
     glitter or hearts by trail type. Rainbow draws six coloured lanes side by side. */
  const TN = 44, LANES = 6;
  const trail = { pts: [], emit: new V(), last: new V(), has: false, fxT: 0, item: null };
  function initTrail() {
    const g = new THREE.BufferGeometry(), nv = TN * LANES * 2;
    trail.pos = new Float32Array(nv * 3); trail.col = new Float32Array(nv * 4);
    const idx = [];
    for (let l = 0; l < LANES; l++) for (let i = 0; i < TN - 1; i++) {
      const a = (i * LANES + l) * 2, b = ((i + 1) * LANES + l) * 2;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(trail.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(trail.col, 4).setUsage(THREE.DynamicDrawUsage));
    trail.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    trail.mesh.frustumCulled = false; trail.mesh.renderOrder = 2; scene.add(trail.mesh);
    trail.cols = []; trail.g = g;
  }
  function setTrailItem(it) {
    trail.item = it; trail.cols = it.colors.map(c => new THREE.Color(c));
  }
  const tA = new V(), tB = new V(), tSide = new V(), tCam = new V();
  function updTrail(dt, t) {
    const it = trail.item; if (!it) return;
    const p = player, dashing = mode === 'play' && p.dashT > 0;
    let emitting = false, wide = 0.34, life = 0.42;
    if (view === 'play' && (mode === 'play' || mode === 'over')) {
      const spd = Math.hypot(p.vel.x, p.vel.z);
      emitting = mode === 'play' && !p.ko && (spd > 1.2 || dashing);
      trail.emit.set(p.pos.x - Math.sin(p.face) * 0.15, 0.42, p.pos.z - Math.cos(p.face) * 0.15);
      if (dashing) { wide = 0.62; life = 0.6; }
    } else if (showTrail && (view === 'room' || view === 'side' || view === 'menu')) {
      /* preview: the trail loops around her so you can see it in the wardrobe and shop */
      const a = t * 2.6;
      trail.emit.set(p.pos.x + Math.cos(a) * 1.0, 0.55 + Math.sin(a * 1.5) * 0.25, p.pos.z + Math.sin(a) * 1.0);
      emitting = true; wide = 0.26; life = 0.55;
    }
    trail.life = life;
    for (const q of trail.pts) q.age += dt;
    while (trail.pts.length && trail.pts[0].age > trail.pts[0].life) trail.pts.shift();
    if (emitting) {
      const last = trail.pts[trail.pts.length - 1];
      if (!last || last.p.distanceTo(trail.emit) > 0.07) {
        trail.pts.push({ p: trail.emit.clone(), age: 0, life, w: wide });
        if (trail.pts.length > TN) trail.pts.shift();
      } else { last.p.copy(trail.emit); last.age = 0; }
      /* trail-type sparkles */
      trail.fxT -= dt;
      if (trail.fxT <= 0) {
        const e = trail.emit, fx = it.fx, cs = it.colors;
        if (fx === 'hearts') { trail.fxT = dashing ? 0.03 : 0.09; burst(e.x, e.y + 0.1, e.z, 1, cs, 0.8, dashing ? 1.5 : 1.1, 0.7, -1.2, 0.3, HEARTS); }
        else if (fx === 'glitter') { trail.fxT = 0.025; burst(e.x, e.y, e.z, dashing ? 3 : 2, cs, 1.4, 0.75, 0.55, 3, 0.5); }
        else if (fx === 'rainbow') { trail.fxT = 0.04; burst(e.x, e.y, e.z, 2, cs, 1.2, 0.9, 0.5, 2, 0.6); }
        else { trail.fxT = 0.05; burst(e.x, e.y, e.z, dashing ? 2 : 1, cs, 1.1, 0.9, 0.45, 2, 0.5); }
      }
    }
    /* rebuild the ribbon facing the camera */
    const pts = trail.pts, n = pts.length, rainbow = it.fx === 'rainbow', lanes = rainbow ? trail.cols.length : 1;
    const P = trail.pos, C = trail.col;
    C.fill(0);
    if (n >= 2) {
      for (let i = 0; i < n; i++) {
        const q = pts[i], a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(n - 1, i + 1)].p;
        tA.subVectors(b, a); tCam.subVectors(camera.position, q.p);
        tSide.crossVectors(tA, tCam).normalize();
        const u = 1 - q.age / q.life, k = Math.max(0, u), head = Math.min(1, (n - 1 - i) / 2 + 0.35);
        const w = q.w * Math.sqrt(k) * head, alpha = Math.min(1, k * 1.4) * 0.92;
        for (let l = 0; l < LANES; l++) {
          const vi = (i * LANES + l) * 2;
          if (l >= lanes) { for (let s = 0; s < 2; s++) { P[(vi + s) * 3] = q.p.x; P[(vi + s) * 3 + 1] = q.p.y; P[(vi + s) * 3 + 2] = q.p.z; } continue; }
          const o0 = -w + 2 * w * l / lanes, o1 = -w + 2 * w * (l + 1) / lanes;
          for (let s = 0; s < 2; s++) {
            const o = s ? o1 : o0, j = (vi + s);
            P[j * 3] = q.p.x + tSide.x * o; P[j * 3 + 1] = q.p.y + tSide.y * o; P[j * 3 + 2] = q.p.z + tSide.z * o;
            let c;
            if (rainbow) c = trail.cols[lanes - 1 - l];
            else { const f = i / Math.max(1, n - 1); c = pcol.copy(trail.cols[1] || trail.cols[0]).lerp(trail.cols[0], f); }
            C[j * 4] = c.r; C[j * 4 + 1] = c.g; C[j * 4 + 2] = c.b; C[j * 4 + 3] = alpha;
          }
        }
      }
    }
    for (let i = n; i < TN; i++) for (let l = 0; l < LANES; l++) for (let s = 0; s < 2; s++) { const j = (i * LANES + l) * 2 + s; P[j * 3] = P[j * 3 + 1] = P[j * 3 + 2] = 0; }
    trail.g.attributes.position.needsUpdate = true; trail.g.attributes.color.needsUpdate = true;
  }
  G.setShowTrail = on => { showTrail = !!on; if (!on) trail.pts.length = 0; };
  const rings = [];
  function ring(x, z, r0, r1, dur, color, y) {
    let o = rings.find(q => !q.on);
    if (!o) {
      const m = new THREE.Mesh(S.ring, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      scene.add(m); o = { m }; rings.push(o);
    }
    Object.assign(o, { on: true, t: 0, dur, r0, r1 }); o.m.visible = true; o.m.material.color.set(color); o.m.position.set(x, y || 0.1, z);
  }
  function updRings(dt) {
    for (const o of rings) {
      if (!o.on) continue;
      o.t += dt; const u = o.t / o.dur;
      if (u >= 1) { o.on = false; o.m.visible = false; continue; }
      o.m.scale.setScalar(o.r0 + (o.r1 - o.r0) * (1 - (1 - u) * (1 - u))); o.m.material.opacity = 1 - u;
    }
  }
  function warnDisc(x, z, rad, color) {
    const g = new THREE.Group();
    const fm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false });
    const rm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false });
    const f = new THREE.Mesh(S.circle, fm), rr = new THREE.Mesh(S.ring, rm); g.add(f, rr);
    g.position.set(x, 0.07, z); g.scale.setScalar(rad); scene.add(g);
    return { g, f, rr, fm, rm };
  }
  const freeWarn = w => { scene.remove(w.g); w.fm.dispose(); w.rm.dispose(); };
  const addShake = s => { shake = Math.max(shake, s); };

  /* ---------- helpers ---------- */
  function collide(o, rad) {
    let hit = null;
    for (const q of rocks) {
      const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz), m = q.r + rad;
      if (d < m) { const k = (m - d) / (d || 1); o.x += dx * k; o.z += dz * k; hit = 'rock'; }
    }
    const L = Math.hypot(o.x, o.z), M = R - 0.75 - rad;
    if (L > M) { o.x *= M / L; o.z *= M / L; hit = hit || 'wall'; }
    return hit;
  }
  function freeSpot(cx, cz, minR, maxR) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU, d = rand(minR, maxR);
      let x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const L = Math.hypot(x, z), M = R - 1.8;
      if (L > M) { x *= M / L; z *= M / L; }
      if (rocks.every(q => Math.hypot(q.x - x, q.z - z) > q.r + 0.9)) return { x, z };
    }
    return { x: cx * 0.5, z: cz * 0.5 };
  }
  const distP = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z);

  /* ---------- player ---------- */
  G.setLook = function (look, g) {
    if (!player) {
      player = { group: new THREE.Group(), pos: new V(0, 0, 0), vel: new V(), face: 0, tface: 0, dashT: 0, dashCd: 0, dashDir: new V(0, 0, 1), invuln: 0, slowT: 0, ko: 0 };
      scene.add(player.group); player.shadow = makeShadow(0.6);
    }
    if (player.model) { player.group.remove(player.model.group); player.model.dispose(); }
    player.model = GD.Character.build(look, { g: g || (GD.Save.data && GD.Save.data.gender) || 'f' });
    player.model.group.scale.setScalar(CS);
    player.group.add(player.model.group);
    const tr = GD.itemById[look.trail] || GD.itemById.trail_pink;
    player.trail = tr.colors;
    if (trail.item !== tr) { trail.pts.length = 0; setTrailItem(tr); }
  };

  function updPlayer(dt) {
    const p = player, inp = G.input;
    let ix = inp.x, iz = -inp.y;
    const mag = Math.min(1, Math.hypot(ix, iz));
    if (mag > 0.08) { const n = Math.hypot(ix, iz); ix /= n; iz /= n; } else { ix = 0; iz = 0; }
    p.slowT -= dt; p.invuln -= dt; p.dashCd -= dt;
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vel.set(p.dashDir.x * 19, 0, p.dashDir.z * 19);
      burst(p.pos.x, 0.6, p.pos.z, 3, p.trail, 1.5, 1.4, 0.45, 2, 0.5);
    } else {
      const sp = 6.4 * (p.slowT > 0 ? 0.5 : 1) * mag, k = Math.min(1, dt * 12);
      p.vel.x += (ix * sp - p.vel.x) * k; p.vel.z += (iz * sp - p.vel.z) * k;
    }
    p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
    collide(p.pos, 0.45);
    if (mag > 0.1 || p.dashT > 0) p.tface = Math.atan2(p.vel.x, p.vel.z);
  }

  G.dash = function () {
    if (mode !== 'play' || !r || r.ending > 0 || player.dashCd > 0) return;
    const inp = G.input, m = Math.hypot(inp.x, inp.y);
    if (m > 0.2) player.dashDir.set(inp.x / m, 0, -inp.y / m);
    else player.dashDir.set(Math.sin(player.face), 0, Math.cos(player.face));
    player.dashT = 0.2; player.dashCd = 1.0;
    ring(player.pos.x, player.pos.z, 0.3, 1.4, 0.3, player.trail[0]);
    sfx('dash');
  };

  G.special = function () {
    if (mode !== 'play' || !r || r.ending > 0 || r.glam < 1) return;
    r.glam = 0; r.specials++;
    const x = player.pos.x, z = player.pos.z, RAD = 7;
    ring(x, z, 0.5, RAD, 0.5, '#ff4fa3', 0.15); ring(x, z, 0.3, RAD * 0.8, 0.6, '#ffd23f', 0.2);
    burst(x, 0.8, z, 70, player.trail.concat(['#ffd23f', '#ffffff']), 12, 1.6, 0.8, 4, 3);
    sfx('blast'); addShake(0.4); player.invuln = Math.max(player.invuln, 0.6);
    cb.float('GLAM BLAST!', x, 2.6, z, 'trick');
    for (const e of enemies.slice()) if (Math.hypot(e.x - x, e.z - z) < RAD + e.r) killEnemy(e, 'blast');
    for (const b of bombs.slice()) if (Math.hypot(b.x - x, b.z - z) < RAD) { burst(b.x, 0.3, b.z, 10, ['#ffffff', '#ffd23f'], 4, 1, 0.5, 6); freeBomb(b); }
    if (boss && boss.alive && Math.hypot(boss.x - x, boss.z - z) < RAD + boss.r) bossHit(2, 'GLAM!');
  };

  let god = false;
  G._dbg = { god(v) { god = !!v; }, hearts(n) { if (r) { r.hearts = n; r.regen = 0; } }, skip(t) { if (r) r.t += t; }, info() { return r ? { t: r.t, enemies: enemies.length, hearts: r.hearts, boss: boss ? boss.hp : null, state: boss ? boss.state : null } : null; } };
  /* hearts: five at most; one refills after REGEN seconds without getting hit */
  const MAXH = 5, REGEN = 10;
  function updRegen(dt) {
    if (r.ending > 0 || r.hearts >= MAXH) { r.regen = 0; return; }
    r.regen += dt;
    if (r.regen >= REGEN) {
      r.regen = 0; r.hearts++;
      cb.float('+1 HEART', player.pos.x, 2.4, player.pos.z, 'gold'); sfx('heart');
      burst(player.pos.x, 1, player.pos.z, 10, ['#ff3366', '#ffffff', '#ff9ab8'], 3, 1, 0.5, 2);
    }
  }
  function hurt(fx, fz) {
    const p = player;
    if (!r || r.ending > 0 || p.dashT > 0 || p.invuln > 0 || god) return;
    r.hearts--; r.regen = 0; p.invuln = 1.5; r.combo = 0; r.lastHit = r.t;
    const dx = p.pos.x - fx, dz = p.pos.z - fz, d = Math.hypot(dx, dz) || 1;
    p.vel.set(dx / d * 10, 0, dz / d * 10);
    burst(p.pos.x, 1, p.pos.z, 16, ['#ff3366', '#ffffff', '#ff9ab8'], 5, 1.3, 0.6, 8);
    addShake(0.55); sfx('hurt'); cb.hurt();
    if (r.hearts <= 0) startEnding(false);
  }

  /* ---------- enemies ---------- */
  const ETYPES = {
    bouncer: { color: '#a35cff', r: 0.55, score: 50 },
    slimer: { color: '#5fd35a', r: 0.5, score: 60 },
    dasher: { color: '#ff8a3d', r: 0.6, score: 80, spikes: true }
  };
  const UPV = new V(0, 1, 0);
  function blobMesh(color, opts) {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const mat = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.55, emissive: 0x000000 });
    const b = new THREE.Mesh(S.blob, mat); inner.add(b);
    const ol = new THREE.Mesh(S.blob, GD.OUTLINE); ol.scale.setScalar(1.08); inner.add(ol);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(S.sph, S.white); w.scale.set(0.22, 0.28, 0.12); w.position.set(s * 0.34, 0.2, 0.86); inner.add(w);
      const pu = new THREE.Mesh(S.sph, S.dark); pu.scale.set(0.11, 0.15, 0.07); pu.position.set(s * 0.32, 0.17, 0.95); inner.add(pu);
      const br = new THREE.Mesh(S.box, S.dark); br.scale.set(0.32, 0.07, 0.07); br.position.set(s * 0.33, 0.52, 0.84); br.rotation.z = s * (opts && opts.happy ? -0.25 : 0.45); inner.add(br);
    }
    const mo = new THREE.Mesh(S.box, S.dark); mo.scale.set(0.24, 0.06, 0.06); mo.position.set(0, -0.18, 0.96); inner.add(mo);
    if (opts && opts.spikes) {
      const N = 14;
      for (let i = 0; i < N; i++) {
        const y = 1 - (i + 0.5) / N * 2, rad = Math.sqrt(1 - y * y), th = i * 2.39996;
        const dir = new V(Math.cos(th) * rad, y, Math.sin(th) * rad);
        if (dir.z > 0.5 && Math.abs(dir.y) < 0.6) continue;
        const c = new THREE.Mesh(S.cone, S.spikeM); c.scale.set(0.2, 0.45, 0.2); c.position.copy(dir).multiplyScalar(0.95);
        c.quaternion.setFromUnitVectors(UPV, dir); inner.add(c);
      }
    }
    return { g, inner, mat };
  }
  function makeEnemy(type, x, z) {
    const T = ETYPES[type], { g, inner, mat } = blobMesh(T.color, { spikes: T.spikes });
    const base = type === 'slimer' ? new V(T.r * 1.2, T.r * 0.8, T.r * 1.2) : new V(T.r, T.r, T.r);
    if (type === 'slimer') { const dr = new THREE.Mesh(S.sph, mat); dr.scale.set(0.25, 0.4, 0.25); dr.position.set(0.5, 0.6, -0.4); inner.add(dr); }
    g.position.set(x, 0, z); scene.add(g);
    const e = { type, T, g, inner, mat, base, x, z, r: T.r, t: Math.random(), state: 'approach', st: 0, born: 0, shadow: makeShadow(T.r * 1.1), dropT: 0.5, cd: 1.5 };
    enemies.push(e);
    return e;
  }
  function removeEnemy(e) {
    scene.remove(e.g); scene.remove(e.shadow); e.mat.dispose();
    if (e.line) { scene.remove(e.line); e.line.material.dispose(); e.line = null; }
    if (e.stars) { scene.remove(e.stars); e.stars = null; }
    const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
  }
  function killEnemy(e, cause, label) {
    if (!e.g.parent || !r) return;
    const T = e.T;
    r.kills++; r.combo++; r.comboT = 2.6; r.maxCombo = Math.max(r.maxCombo, r.combo);
    let pts = Math.round(T.score * (1 + 0.15 * (r.combo - 1)));
    if (cause === 'trick') { pts *= 2; r.tricks++; cb.float(label || 'TRICK!', e.x, 2.3, e.z, 'trick'); }
    if (cause === 'dash') r.dashKills++;
    if (label === 'BOOM!') r.bombKills++;
    r.score += pts;
    cb.float('+' + pts, e.x, 1.5, e.z, 'score');
    burst(e.x, e.r, e.z, 20, [T.color, T.color].concat(CONFETTI), 6, 1.3, 0.7, 12, 3);
    ring(e.x, e.z, 0.3, 1.7, 0.35, T.color);
    sfx('pop');
    if (Math.random() < 0.55) spawnPickup('coin', e.x, e.z, true);
    removeEnemy(e);
  }
  const face = (e, nx, nz) => { e.g.rotation.y = Math.atan2(nx, nz); };

  function makeLine(e) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.0, depthWrite: false }));
    m.position.set(e.x, 0.08, e.z); scene.add(m); e.line = m;
  }
  function addStars(e, y, n) {
    const g = new THREE.Group();
    for (let i = 0; i < (n || 3); i++) { const s = new THREE.Mesh(S.starGeo, S.starM); const a = i / (n || 3) * TAU; s.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45); g.add(s); }
    g.position.set(e.x, y, e.z); scene.add(g); e.stars = g;
  }

  function updDasher(e, dt, nx, nz, dist) {
    e.st += dt; const sm = r.speedMul; e.sx = 1; e.sy = 1; e.hy = 0;
    if (e.state === 'approach') {
      e.cd -= dt; e.x += nx * 2.0 * sm * dt; e.z += nz * 2.0 * sm * dt; e.sy = 1 + Math.sin(e.st * 10) * 0.05; face(e, nx, nz);
      if (e.cd <= 0 && dist < 8.5 && e.born >= 1) { e.state = 'aim'; e.st = 0; e.dir = { x: nx, z: nz }; makeLine(e); }
    } else if (e.state === 'aim') {
      const u = e.st / 0.85;
      e.mat.emissive.setRGB(0.7 * u * (0.5 + 0.5 * Math.sin(e.st * 30)), 0, 0);
      e.sx = 1 + u * 0.15; e.sy = 1 - u * 0.15;
      if (u < 0.55) { e.dir.x = nx; e.dir.z = nz; }
      face(e, e.dir.x, e.dir.z);
      e.line.position.set(e.x, 0.08, e.z); e.line.rotation.y = Math.atan2(e.dir.x, e.dir.z); e.line.scale.set(0.9, 1, 11 * Math.min(1, u * 2)); e.line.material.opacity = 0.18 + 0.2 * u;
      if (e.st >= 0.85) { e.state = 'charge'; e.st = 0; scene.remove(e.line); e.line.material.dispose(); e.line = null; e.mat.emissive.setRGB(0.5, 0.12, 0); sfx('whoosh'); }
    } else if (e.state === 'charge') {
      const sp = 15 * sm; e.x += e.dir.x * sp * dt; e.z += e.dir.z * sp * dt; e.sx = 1.12; e.sy = 0.9;
      if (Math.random() < 0.5) burst(e.x, 0.2, e.z, 1, ['#ffffff', '#e8d9c0'], 1, 1.2, 0.4, 1);
      const hit = collide(e, e.r);
      if (hit) { killEnemy(e, 'trick', 'BONK!'); return; }
      for (const o of enemies.slice()) if (o !== e && o.g.parent && Math.hypot(o.x - e.x, o.z - e.z) < o.r + e.r) killEnemy(o, 'trick', 'STRIKE!');
      if (e.st >= 1.0) { e.state = 'dizzy'; e.st = 0; e.mat.emissive.setRGB(0, 0, 0); addStars(e, 1.5); }
    } else if (e.state === 'dizzy') {
      e.sy = 1 + Math.sin(e.st * 12) * 0.06; e.g.rotation.y += dt * 4;
      if (e.stars) { e.stars.position.set(e.x, 1.5, e.z); e.stars.rotation.y += dt * 6; }
      if (e.st >= 1.4) { e.state = 'approach'; e.st = 0; e.cd = 1.6; if (e.stars) { scene.remove(e.stars); e.stars = null; } }
    }
  }

  function updEnemies(dt) {
    const p = player.pos, sm = r.speedMul;
    for (const e of enemies.slice()) {
      if (!e.g.parent) continue;
      e.born = Math.min(1, e.born + dt * 3);
      const dx = p.x - e.x, dz = p.z - e.z, dist = Math.hypot(dx, dz) || 1, nx = dx / dist, nz = dz / dist;
      let hy = 0, sx = 1, sy = 1;
      if (e.type === 'bouncer') {
        e.t += dt * sm; const cyc = 0.85, ph = (e.t % cyc) / cyc;
        if (ph < 0.5) { const u = ph / 0.5; e.x += nx * 4.2 * sm * dt; e.z += nz * 4.2 * sm * dt; hy = Math.sin(u * PI) * 0.75; sy = 1.12; sx = 0.94; }
        else { const q = Math.sin((ph - 0.5) / 0.5 * PI); sy = 1 - 0.28 * q; sx = 1 + 0.2 * q; }
        face(e, nx, nz);
      } else if (e.type === 'slimer') {
        e.t += dt; const sp = 2.1 * sm, wob = Math.sin(e.t * 5) * 0.6;
        e.x += (nx - nz * wob) * sp * dt * 0.8; e.z += (nz + nx * wob) * sp * dt * 0.8;
        sy = 1 + Math.sin(e.t * 8) * 0.1; sx = 1 - Math.sin(e.t * 8) * 0.06;
        e.dropT -= dt; if (e.dropT <= 0) { e.dropT = 0.5; addPuddle(e.x, e.z); }
        face(e, nx, nz);
      } else {
        updDasher(e, dt, nx, nz, dist);
        if (!e.g.parent) continue;
        sx = e.sx; sy = e.sy; hy = e.hy;
      }
      if (e.state !== 'charge') collide(e, e.r);
      const b = 0.2 + 0.8 * e.born;
      e.g.position.set(e.x, hy, e.z);
      e.inner.scale.set(e.base.x * sx * b, e.base.y * sy * b, e.base.z * sx * b);
      e.inner.position.y = e.base.y * sy * b;
      e.shadow.position.set(e.x, 0.05, e.z); e.shadow.scale.setScalar(e.r * 1.1 * (1 - hy * 0.2));
      const d2 = Math.hypot(player.pos.x - e.x, player.pos.z - e.z);
      if (d2 < e.r + 0.42 && e.born >= 1) { if (player.dashT > 0) killEnemy(e, 'dash'); else hurt(e.x, e.z); }
    }
    for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
      const a = enemies[i], b = enemies[j];
      if (a.state === 'charge' || b.state === 'charge') continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r;
      if (d < m && d > 0.001) { const k = (m - d) / d * 0.5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
  }

  function updSpawning(dt) {
    for (const s of pending.slice()) {
      s.t -= dt; s.w.g.scale.setScalar(0.4 + s.t * 1.2); s.w.rm.opacity = 0.9;
      if (s.t <= 0) { freeWarn(s.w); pending.splice(pending.indexOf(s), 1); makeEnemy(s.type, s.x, s.z); burst(s.x, 0.4, s.z, 10, ['#ffffff', '#ffd1ea'], 3, 1, 0.5, 4); }
    }
    if (r.isBoss) return;
    r.spawnT -= dt;
    const maxE = Math.min(20, 4 + Math.floor(r.t / 8)), interval = Math.max(0.55, 2.4 - r.t * 0.025);
    if (r.spawnT <= 0 && enemies.length + pending.length < maxE) {
      r.spawnT = interval;
      const w = [['bouncer', 1]];
      if (r.t > 15) w.push(['slimer', 0.6]);
      if (r.t > 30) w.push(['dasher', 0.6 + Math.min(0.6, r.t * 0.005)]);
      let tot = w.reduce((a, b) => a + b[1], 0), x = Math.random() * tot, type = 'bouncer';
      for (const [n, wt] of w) { if (x < wt) { type = n; break; } x -= wt; }
      queueSpawn(type);
    }
  }
  function queueSpawn(type, near) {
    let s = null;
    for (let i = 0; i < 10; i++) { s = near ? freeSpot(near.x, near.z, 2, 4) : freeSpot(0, 0, 1, R - 2); if (distP(s.x, s.z) > 6) break; }
    pending.push({ type, x: s.x, z: s.z, t: 0.8, w: warnDisc(s.x, s.z, 1.2, 0xff4fa3) });
  }

  /* ---------- hazards ---------- */
  function addPuddle(x, z) {
    if (puddles.length > 30) freePuddle(puddles[0]);
    const m = new THREE.Mesh(S.circle, new THREE.MeshBasicMaterial({ color: 0x58d65a, transparent: true, opacity: 0.55, depthWrite: false }));
    const rr = rand(0.7, 1.0); m.scale.setScalar(rr); m.position.set(x, 0.06, z); scene.add(m);
    puddles.push({ m, x, z, r: rr, life: 4.5 });
  }
  function freePuddle(q) { scene.remove(q.m); q.m.material.dispose(); puddles.splice(puddles.indexOf(q), 1); }
  function updPuddles(dt) {
    for (const q of puddles.slice()) {
      q.life -= dt; q.m.material.opacity = 0.55 * Math.min(1, q.life);
      if (q.life <= 0) { freePuddle(q); continue; }
      if (distP(q.x, q.z) < q.r + 0.1) player.slowT = 0.12;
    }
  }

  function addBomb(x, z) {
    const w = warnDisc(x, z, 1.8, 0xff3355);
    const b = new THREE.Group();
    const body = new THREE.Mesh(S.blob, S.bombM); body.scale.setScalar(0.5); b.add(body);
    const ol = new THREE.Mesh(S.blob, GD.OUTLINE); ol.scale.setScalar(0.54); b.add(ol);
    const fz = new THREE.Mesh(S.box, S.fuseM); fz.scale.set(0.08, 0.28, 0.08); fz.position.y = 0.6; b.add(fz);
    b.position.set(x, 30, z); scene.add(b);
    bombs.push({ x, z, t: 1.6, w, b }); sfx('warn');
  }
  function freeBomb(b) { freeWarn(b.w); scene.remove(b.b); bombs.splice(bombs.indexOf(b), 1); }
  function updBombs(dt) {
    for (const b of bombs.slice()) {
      b.t -= dt; const u = 1 - b.t / 1.6;
      b.w.f.scale.setScalar(Math.min(1, u)); b.w.rm.opacity = 0.55 + 0.45 * Math.sin(u * 28);
      b.b.position.y = b.t < 0.55 ? 0.5 + (b.t / 0.55) * 14 : 30; b.b.rotation.x += dt * 5;
      if (b.t < 0.55 && Math.random() < 0.6) burst(b.x, b.b.position.y + 0.7, b.z, 1, ['#ffd23f', '#ff8a3d'], 1, 0.8, 0.25, 0);
      if (b.t <= 0) { const x = b.x, z = b.z; freeBomb(b); explode(x, z, 1.8); }
    }
  }
  function explode(x, z, rad) {
    burst(x, 0.5, z, 30, ['#ff8a3d', '#ffd23f', '#ff3355', '#ffffff'], 9, 1.6, 0.6, 10, 4);
    burst(x, 0.3, z, 10, ['#3b2a4a', '#6b5a7a'], 5, 2, 0.8, 4, 2);
    ring(x, z, 0.4, rad + 0.5, 0.35, '#ffb84f');
    addShake(0.45 * clamp(1 - distP(x, z) / 14, 0.25, 1)); sfx('boom');
    if (distP(x, z) < rad + 0.35) hurt(x, z);
    for (const e of enemies.slice()) if (e.g.parent && Math.hypot(e.x - x, e.z - z) < rad + e.r) killEnemy(e, 'trick', 'BOOM!');
    if (boss && boss.alive && boss.state !== 'leap' && Math.hypot(boss.x - x, boss.z - z) < rad + boss.r) bossHit(1, 'BOOM!');
  }

  function addSpikes(x, z) {
    const w = warnDisc(x, z, 1.25, 0xff5a2e), g = new THREE.Group(); g.position.set(x, -0.95, z);
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * TAU, d = i === 6 ? 0 : 0.65;
      const c = new THREE.Mesh(S.cone, S.steelM); c.scale.set(0.2, 0.85, 0.2); c.position.set(Math.cos(a) * d, 0.42, Math.sin(a) * d); g.add(c);
    }
    scene.add(g); spikes.push({ x, z, t: 0, w, g }); sfx('warn');
  }
  function freeSpikes(s) { freeWarn(s.w); scene.remove(s.g); spikes.splice(spikes.indexOf(s), 1); }
  function updSpikes(dt) {
    for (const s of spikes.slice()) {
      s.t += dt;
      if (s.t < 1.2) { s.w.fm.opacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(s.t * 20)); }
      else if (s.t < 2.6) {
        s.g.position.y = Math.min(0, -0.95 + (s.t - 1.2) * 14); s.w.fm.opacity = 0.12;
        if (s.t > 1.25) {
          if (distP(s.x, s.z) < 1.2) hurt(s.x, s.z);
          for (const e of enemies.slice()) if (e.g.parent && Math.hypot(e.x - s.x, e.z - s.z) < 1.1 + e.r * 0.5) killEnemy(e, 'trick', 'SPIKED!');
        }
      } else if (s.t < 2.9) s.g.position.y = -(s.t - 2.6) * 3.2;
      else freeSpikes(s);
    }
  }

  function updSweepers(dt, active) {
    const p = player.pos;
    sweepers.forEach((s, i) => {
      const want = active && r && !r.isBoss && r.t >= 20;
      if (want && !s.on && i === 0) cb.banner('Watch the sweepers!');
      s.on = want;
      s.rise = clamp(s.rise + dt * (s.on ? 1 : -1.5), 0, 1);
      s.bar.position.y = -1 + 1.55 * s.rise;
      if (!active || s.rise <= 0) return;
      const w = (1.0 + Math.min(1.1, (r.t - 20) * 0.01)) * s.dir * r.speedMul;
      s.ang += w * dt; s.bar.rotation.y = s.ang;
      if (s.rise < 0.85) return;
      const cx = Math.cos(s.ang), cz = -Math.sin(s.ang);
      const sd = (px, pz) => { const dx = px - s.x, dz = pz - s.z, pr = clamp(dx * cx + dz * cz, -s.L, s.L); return Math.hypot(dx - cx * pr, dz - cz * pr); };
      if (sd(p.x, p.z) < 0.55) hurt(s.x, s.z);
      for (const e of enemies.slice()) if (e.g.parent && sd(e.x, e.z) < e.r + 0.18) killEnemy(e, 'trick', 'SWEPT!');
    });
  }

  /* ---------- pickups ---------- */
  function spawnPickup(type, x, z, pop) {
    let mesh;
    if (type === 'gem') mesh = withOutline(new THREE.Mesh(S.gemGeo, S.gemM), 1.14);
    else if (type === 'coin') mesh = withOutline(new THREE.Mesh(S.coinGeo, S.coinM), 1.12);
    else { mesh = withOutline(new THREE.Mesh(S.heartGeo, S.heartM), 1.1); }
    mesh.position.set(x, 0.6, z); scene.add(mesh);
    pickups.push({ type, mesh, sh: makeShadow(0.28), x, z, life: type === 'heart' ? 14 : 11, t: Math.random() * 6, mag: false, vy: pop ? 6 : 0, y: 0.6 });
  }
  function freePickup(k) { scene.remove(k.mesh); scene.remove(k.sh); pickups.splice(pickups.indexOf(k), 1); }
  function updPickups(dt) {
    const p = player.pos;
    for (const k of pickups.slice()) {
      k.t += dt; k.life -= dt;
      const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || 0.001;
      if (k.vy || k.y > 0.6) { k.y += k.vy * dt; k.vy -= 20 * dt; if (k.y <= 0.6) { k.y = 0.6; k.vy = 0; } }
      if (d < 1.8 || k.mag) { k.mag = true; const s = Math.min(16 * dt, d); k.x += dx / d * s; k.z += dz / d * s; }
      if (d < 0.6) { collect(k); continue; }
      if (k.life <= 0) { freePickup(k); continue; }
      k.mesh.position.set(k.x, k.y + Math.sin(k.t * 3) * 0.12, k.z); k.mesh.rotation.y = k.t * 2.5;
      k.mesh.visible = k.life > 2.5 || Math.floor(k.t * 10) % 2 === 0;
      k.sh.position.set(k.x, 0.05, k.z);
    }
    if (r.isBoss && boss && !boss.alive) return;
    r.gemT -= dt; r.coinT -= dt; r.heartT -= dt;
    const count = t => pickups.filter(k => k.type === t).length;
    if (r.gemT <= 0) { r.gemT = r.event === 'gems' ? 0.15 : 0.9; if (count('gem') < (r.event === 'gems' ? 30 : 14)) { const s = freeSpot(p.x, p.z, 2.5, 8); spawnPickup('gem', s.x, s.z); } }
    if (r.coinT <= 0) { r.coinT = r.event === 'coins' ? 0.12 : 2.2; if (count('coin') < (r.event === 'coins' ? 30 : 10)) { const s = freeSpot(p.x, p.z, 2, 8); spawnPickup('coin', s.x, s.z); } }
    if (r.heartT <= 0) { r.heartT = 30; if (r.hearts < MAXH - 1 && !count('heart')) { const s = freeSpot(p.x, p.z, 4, 9); spawnPickup('heart', s.x, s.z); } }
  }
  function collect(k) {
    const x = k.x, z = k.z;
    if (k.type === 'gem') {
      r.gems++; r.score += 25; const was = r.glam; r.glam = Math.min(1, r.glam + 0.1);
      burst(x, 0.7, z, 8, ['#ff5fb8', '#ffffff', '#ffd1ea'], 3, 0.9, 0.4, 2); sfx('gem');
      if (was < 1 && r.glam >= 1) { cb.float('GLAM READY!', player.pos.x, 2.6, player.pos.z, 'gold'); sfx('ready'); }
    } else if (k.type === 'coin') {
      r.coins++; r.score += 10; burst(x, 0.7, z, 6, ['#ffd23f', '#fff3b0'], 3, 0.8, 0.35, 2); sfx('coin');
    } else {
      r.hearts = Math.min(MAXH, r.hearts + 1); r.regen = 0; cb.float('+1 HEART', x, 2, z, 'gold'); burst(x, 0.7, z, 12, ['#ff3366', '#ffffff'], 3, 1, 0.5, 2); sfx('heart');
    }
    freePickup(k);
  }

  /* ---------- events ---------- */
  const EVENTS = { bombs: 'BOMB RAIN!', coins: 'COIN FRENZY!', gems: 'GEM SHOWER!', speed: 'SPEED UP!' };
  function updEvents(dt) {
    if (r.isBoss) return;
    if (r.event) {
      if (r.t >= r.eventEnd) { r.event = null; r.eventT = rand(18, 26); r.speedMul = r.baseSpeed; }
      return;
    }
    r.eventT -= dt;
    if (r.eventT <= 0) {
      r.event = pick(Object.keys(EVENTS)); r.eventEnd = r.t + 7;
      cb.banner(EVENTS[r.event]); sfx('banner');
    }
  }
  function updHazardTimers(dt) {
    r.baseSpeed = 1 + Math.min(0.6, r.t / 200);
    r.speedMul = r.baseSpeed * (r.event === 'speed' ? 1.35 : 1);
    r.bombT -= dt;
    if (r.bombT <= 0) {
      if (r.isBoss) {
        r.bombT = boss && boss.phase2 ? 2.6 : 3.2;
        const near = boss && boss.alive && Math.random() < 0.5 ? boss : player.pos;
        const s = freeSpot(near.x, near.z, 0, 2.5); addBomb(s.x, s.z);
      } else {
        r.bombT = r.event === 'bombs' ? 0.35 : Math.max(1.6, 5.5 - r.t * 0.035);
        const roll = Math.random();
        let s;
        if (roll < 0.3 && enemies.length) { const e = pick(enemies); s = { x: e.x, z: e.z }; }
        else if (roll < 0.8) s = freeSpot(player.pos.x, player.pos.z, 0, 3.5);
        else s = freeSpot(0, 0, 0, R - 2);
        addBomb(s.x, s.z);
      }
    }
    if (!r.isBoss && r.t > 45) {
      r.spikeT -= dt;
      if (r.spikeT <= 0) { r.spikeT = Math.max(2.5, 7 - (r.t - 45) * 0.04); const s = freeSpot(player.pos.x, player.pos.z, 0, 3); addSpikes(s.x, s.z); }
    }
  }

  /* ---------- boss: King Jelly ---------- */
  function makeBoss() {
    const { g, inner, mat } = blobMesh('#8f4dff');
    const cr = new THREE.Group(); cr.position.y = 0.92; inner.add(cr);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.32, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xf5c542, flatShading: true, metalness: 0.3, roughness: 0.35, emissive: 0x3a2500, side: THREE.DoubleSide }));
    cr.add(band);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = new THREE.Mesh(S.cone, S.goldM); c.scale.set(0.09, 0.26, 0.09); c.position.set(Math.sin(a) * 0.47, 0.27, Math.cos(a) * 0.47); cr.add(c); }
    const j = new THREE.Mesh(S.sph, new THREE.MeshStandardMaterial({ color: 0xff4fa3, flatShading: true })); j.scale.setScalar(0.09); j.position.set(0, 0, 0.5); cr.add(j);
    const rr = 1.7; inner.scale.setScalar(rr); inner.position.y = rr;
    g.position.set(0, 16, -4); scene.add(g);
    return { g, inner, mat, x: 0, z: -4, r: rr, hp: 10, max: 10, state: 'intro', st: 0, alive: true, shadow: makeShadow(rr * 1.05), phase2: false, flash: 0 };
  }
  function freeBoss() {
    if (!boss) return;
    scene.remove(boss.g); scene.remove(boss.shadow); boss.mat.dispose();
    if (boss.w) freeWarn(boss.w);
    if (boss.stars) scene.remove(boss.stars);
    boss = null;
  }
  function bossHit(n, label) {
    if (!boss || !boss.alive) return;
    boss.hp = Math.max(0, boss.hp - n); boss.flash = 0.25;
    r.score += 500 * n; cb.float(label, boss.x, 4.2, boss.z, 'trick'); cb.float('-' + n, boss.x, 3.4, boss.z, 'score');
    burst(boss.x, 1.6, boss.z, 24, ['#8f4dff', '#ffffff', '#ffd23f'], 7, 1.5, 0.7, 10, 3);
    sfx('hit'); addShake(0.35);
    if (!boss.phase2 && boss.hp <= 5) { boss.phase2 = true; cb.banner('KING JELLY IS ANGRY!'); }
    if (boss.hp <= 0) {
      boss.alive = false; r.win = true; r.score += 5000;
      for (let i = 0; i < 4; i++) burst(boss.x + rand(-1, 1), 1.5, boss.z + rand(-1, 1), 30, CONFETTI.concat(['#8f4dff']), 10, 1.8, 1.2, 8, 4);
      ring(boss.x, boss.z, 0.5, 8, 0.7, '#ffd23f');
      boss.g.visible = false; boss.shadow.visible = false;
      if (boss.stars) { scene.remove(boss.stars); boss.stars = null; }
      if (boss.w) { freeWarn(boss.w); boss.w = null; }
      for (const e of enemies.slice()) killEnemy(e, 'blast');
      startEnding(true);
    }
  }
  function updBoss(dt) {
    const b = boss; if (!b || !b.alive) return;
    b.st += dt;
    const p = player.pos, dx = p.x - b.x, dz = p.z - b.z, dist = Math.hypot(dx, dz) || 1, nx = dx / dist, nz = dz / dist;
    let y = 0, sx = 1, sy = 1;
    if (b.state === 'intro') {
      const u = Math.min(1, b.st / 1.0); y = 16 * (1 - u * u);
      if (u >= 1) { b.state = 'chase'; b.st = 0; addShake(0.6); sfx('boom'); ring(b.x, b.z, 1, 5, 0.5, '#8f4dff'); cb.banner('KING JELLY!'); }
    } else if (b.state === 'chase') {
      const sp = 2.4 * (b.phase2 ? 1.4 : 1);
      b.x += nx * sp * dt; b.z += nz * sp * dt; sy = 1 + Math.sin(b.st * 8) * 0.06; sx = 1 - Math.sin(b.st * 8) * 0.04;
      b.g.rotation.y = Math.atan2(nx, nz);
      if (b.st > (b.phase2 ? 2.2 : 3.0)) {
        b.state = 'leap'; b.st = 0; b.fx = b.x; b.fz = b.z;
        const t = { x: p.x, z: p.z }; collide(t, b.r); b.tx = t.x; b.tz = t.z;
        b.w = warnDisc(b.tx, b.tz, 4.2, 0xff3355); sfx('warn');
      }
    } else if (b.state === 'leap') {
      const D = 1.15, u = Math.min(1, b.st / D);
      b.x = b.fx + (b.tx - b.fx) * u; b.z = b.fz + (b.tz - b.fz) * u; y = Math.sin(u * PI) * 6;
      sy = 1.15; sx = 0.92;
      b.w.f.scale.setScalar(u); b.w.rm.opacity = 0.5 + 0.5 * Math.sin(u * 30);
      if (u >= 1) {
        freeWarn(b.w); b.w = null;
        ring(b.x, b.z, 1, 4.6, 0.4, '#ff4fa3'); ring(b.x, b.z, 0.5, 3.6, 0.5, '#ffffff');
        burst(b.x, 0.3, b.z, 30, ['#e8d9c0', '#ffffff', '#8f4dff'], 8, 1.5, 0.6, 10, 2);
        addShake(0.75); sfx('boom');
        if (distP(b.x, b.z) < 4.5) hurt(b.x, b.z);
        if (enemies.length < 6) for (let i = 0; i < 2; i++) queueSpawn('bouncer', b);
        b.state = 'stunned'; b.st = 0; addStars(b, 4.3, 4);
      }
    } else if (b.state === 'stunned') {
      sy = 0.78 + Math.sin(b.st * 10) * 0.04; sx = 1.18;
      if (b.stars) { b.stars.position.set(b.x, 4.0, b.z); b.stars.rotation.y += dt * 5; }
      if (b.st > (b.phase2 ? 1.8 : 2.3)) { b.state = 'chase'; b.st = 0; if (b.stars) { scene.remove(b.stars); b.stars = null; } }
    }
    if (b.state !== 'leap' && b.state !== 'intro') collide(b, b.r);
    b.flash -= dt; b.mat.emissive.setRGB(b.flash > 0 ? 0.8 : 0, b.flash > 0 ? 0.8 : 0, b.flash > 0 ? 0.8 : 0);
    b.g.position.set(b.x, y, b.z);
    b.inner.scale.set(b.r * sx, b.r * sy, b.r * sx); b.inner.position.y = b.r * sy;
    b.shadow.position.set(b.x, 0.05, b.z); b.shadow.scale.setScalar(b.r * 1.05 * Math.max(0.4, 1 - y / 10));
    if (b.state !== 'intro' && y < 1.2 && dist < b.r + 0.45) {
      if (b.state === 'stunned' && player.dashT > 0) {
        bossHit(1, 'HIT!'); player.dashT = 0; player.invuln = Math.max(player.invuln, 0.5);
        player.vel.set(-nx * 12, 0, -nz * 12);
      } else if (b.state !== 'stunned') hurt(b.x, b.z);
      const push = (b.r + 0.45 - dist); player.pos.x += nx * push; player.pos.z += nz * push;
    }
  }

  /* ---------- round lifecycle ---------- */
  function clearAll() {
    enemies.slice().forEach(removeEnemy);
    pending.forEach(s => freeWarn(s.w)); pending = [];
    pickups.slice().forEach(freePickup);
    bombs.slice().forEach(freeBomb);
    puddles.slice().forEach(freePuddle);
    spikes.slice().forEach(freeSpikes);
    freeBoss();
  }
  function resetPlayer(z) {
    const p = player;
    p.pos.set(0, 0, z); p.vel.set(0, 0, 0); p.face = p.tface = 0; p.dashT = 0; p.dashCd = 0; p.invuln = 0; p.slowT = 0; p.ko = 0;
    p.model.group.rotation.set(0, 0, 0); p.model.group.position.y = 0;
  }
  G.start = function (isBoss) {
    clearAll();
    r = {
      t: 0, score: 0, gems: 0, coins: 0, kills: 0, tricks: 0, combo: 0, comboT: 0, maxCombo: 0, specials: 0, glam: 0, hearts: MAXH, regen: 0, maxHearts: MAXH,
      spawnT: 1.5, bombT: isBoss ? 4 : 8, spikeT: 0, eventT: 25, event: null, eventEnd: 0, gemT: 0.5, coinT: 2, heartT: 30,
      isBoss: !!isBoss, ending: 0, slow: 1, speedMul: 1, baseSpeed: 1, win: false,
      dashKills: 0, bombKills: 0, lastHit: 0, noHit: 0
    };
    trail.pts.length = 0; showTrail = false;
    resetPlayer(isBoss ? 6 : 3);
    if (isBoss) boss = makeBoss();
    mode = 'play'; view = 'play'; G.input.x = 0; G.input.y = 0;
    camPos.set(0, 14, 16);
  };
  function startEnding(win) {
    if (r.ending > 0) return;
    r.ending = win ? 2.0 : 1.3; r.slow = win ? 0.6 : 0.3;
    GD.Audio.music(null); /* let the victory or KO jingle play on its own */
    if (win) { sfx('win'); cb.banner('VICTORY!'); } else { sfx('ko'); player.ko = 0.01; }
  }
  function finish() {
    mode = 'over';
    cb.end({
      score: Math.floor(r.score), time: Math.floor(r.t), gems: r.gems, coins: r.coins, kills: r.kills, tricks: r.tricks,
      maxCombo: r.maxCombo, specials: r.specials, boss: r.isBoss, win: !!r.win,
      dashKills: r.dashKills, bombKills: r.bombKills, noHit: Math.floor(r.noHit)
    });
  }
  G.pause = () => { if (mode === 'play' && r && !(r.ending > 0)) { mode = 'paused'; return true; } return false; };
  G.resume = () => { if (mode === 'paused') mode = 'play'; };
  G.quit = () => { clearAll(); r = null; mode = 'menu'; view = 'menu'; charRot = 0; resetPlayer(0); trail.pts.length = 0; };
  /* views: menu (home), room (dressing room: create, wardrobe, shop), side (challenges), title (opening and saves), play */
  let snap = false;
  G.setView = v => {
    const wasRoom = view === 'room', room = v === 'room';
    view = v; charRot = 0; focus = 'body';
    if (wasRoom !== room || v === 'title') {
      player.pos.copy(room ? ROOM : new V(0, 0, 0)); player.vel.set(0, 0, 0); snap = true;
      trail.pts.length = 0;
    }
    titleDecor(v === 'title');
    if (v === 'title') { shotI = -1; shotT = 0; cutNow = false; }
  };
  /* the share of the screen the right-hand page covers, so she stays centred in the space beside it */
  G.setPanel = f => { panelFrac = clamp(f, 0, 0.8); };
  /* wardrobe camera: 'head' zooms in on her face for hats, hair, glasses and piercings; 'far' shows her whole trail; angle turns her (PI shows her back) */
  G.setFocus = (f, angle) => { focus = f === 'head' || f === 'far' ? f : 'body'; if (angle !== undefined) charRot = angle; };
  G.rotateChar = d => { charRot += d; };
  G.isPlaying = () => mode === 'play';
  G.mode = () => mode;
  G.project = function (x, y, z) {
    tv.set(x, y, z).project(camera);
    return { x: (tv.x + 1) / 2 * canvas.clientWidth, y: (1 - tv.y) / 2 * canvas.clientHeight, vis: tv.z < 1 };
  };

  /* ---------- per-frame ---------- */
  function step(dt) {
    r.t += dt;
    if (r.ending <= 0) r.noHit = Math.max(r.noHit, r.t - r.lastHit);
    updPlayer(dt);
    updRegen(dt);
    updHazardTimers(dt);
    updSpawning(dt);
    updEnemies(dt);
    if (r.isBoss) updBoss(dt);
    updBombs(dt); updSpikes(dt); updPuddles(dt); updSweepers(dt, true);
    updPickups(dt); updEvents(dt);
    if (r.combo > 0) { r.comboT -= dt; if (r.comboT <= 0) r.combo = 0; }
    if (!r.isBoss) r.score += dt * 10;
  }
  function hud() {
    if (!r) return;
    cb.hud({
      hearts: r.hearts, maxHearts: MAXH, regen: r.regen / REGEN, score: r.score, coins: r.coins, glam: r.glam, dashCd: clamp(player.dashCd / 1.0, 0, 1), combo: r.combo,
      time: r.t, isBoss: r.isBoss, bossHp: boss ? boss.hp / boss.max : 0
    });
  }
  function updPlayerModel(dt, t) {
    const p = player;
    p.group.position.set(p.pos.x, 0, p.pos.z);
    if (view !== 'play') p.tface = charRot;
    let d = p.tface - p.face; d = ((d + PI) % TAU + TAU) % TAU - PI;
    p.face += d * Math.min(1, dt * (view === 'play' ? 14 : 8)); p.group.rotation.y = p.face;
    const spd = Math.hypot(p.vel.x, p.vel.z);
    const run = view === 'play' && mode === 'play' ? clamp(spd / 6, 0, 1) : 0;
    p.model.update(t, dt, run, view === 'title');
    if (p.ko) { p.ko = Math.min(1, p.ko + dt * 3); p.model.group.rotation.x = -PI / 2 * p.ko; p.model.group.position.y = 0.25 * p.ko; }
    p.shadow.position.set(p.pos.x, 0.05, p.pos.z);
    p.group.visible = !(mode === 'play' && p.invuln > 0 && !p.ko && Math.floor(t * 14) % 2 === 0);
  }
  function updCamera(dt) {
    const p = player.pos, aspect = camera.aspect, portrait = aspect < 1;
    if (view === 'title') { updShots(dt); return; }
    if (view === 'play') {
      const k = portrait ? 1.45 : 1;
      tp.set(p.x, 6.9 * k, p.z + 7.1 * k); tl.set(p.x, 0.7, p.z - 0.4);
    } else if (view === 'room' || view === 'side') {
      if (portrait) { tp.set(p.x, 0.9, p.z + 5.4); tl.set(p.x, -0.15, p.z); }
      else {
        /* keep her centred in the free space left of the page, whatever the screen shape */
        const dist = focus === 'head' ? 2.7 : focus === 'far' ? 5.8 : 4.4;
        const off = panelFrac * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect * dist;
        if (focus === 'head') { tp.set(p.x + off, 1.5, p.z + dist); tl.set(p.x + off, 1.3, p.z); }
        else if (focus === 'far') { tp.set(p.x + off, 2.1, p.z + dist); tl.set(p.x + off, 0.8, p.z); }
        else { tp.set(p.x + off, 1.45, p.z + dist); tl.set(p.x + off, 1.0, p.z); }
      }
    } else {
      if (portrait) { tp.set(p.x, 1.9, p.z + 7.2); tl.set(p.x, 0.35, p.z); }
      else { const off = -0.75; tp.set(p.x + off, 1.45, p.z + 4.3); tl.set(p.x + off, 0.95, p.z); }
    }
    const k = snap ? 1 : 1 - Math.exp(-dt * (view === 'play' ? 7 : 4));
    snap = false;
    camPos.lerp(tp, k); camLook.lerp(tl, k);
    camera.position.copy(camPos);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 1.6); }
    camera.lookAt(camLook);
  }

  /* ---------- the cozy dressing room ---------- */
  function buildRoom() {
    const g = new THREE.Group(); g.position.copy(ROOM); scene.add(g);
    const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.85 }, o || {}));
    const glow = c => new THREE.MeshBasicMaterial({ color: c });
    const box = (w, h, d, m, x, y, z, ol) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); if (ol) withOutline(b, 1 + ol); return b; };
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    /* wooden floor */
    const NP = 26, planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.2, 12), std(0xffffff), NP);
    for (let i = 0; i < NP; i++) {
      m4.makeTranslation(-9.4 + i * 0.75, -0.1 - (i % 3) * 0.004, 1.5); planks.setMatrixAt(i, m4);
      planks.setColorAt(i, col.set(i % 2 ? '#d9a877' : '#cc9a69').offsetHSL(0, 0, ((i * 7) % 5) / 120 - 0.02));
    }
    g.add(planks);
    /* walls: pink with a lilac wainscot and polka dots */
    box(20, 7, 0.3, std(0xffd3e8), 0, 3.3, -3.4);
    box(20, 1.3, 0.34, std(0xd9b8ff), 0, 0.65, -3.38);
    box(20, 0.14, 0.42, std(0xffffff), 0, 1.33, -3.36);
    for (const s of [-1, 1]) { box(0.3, 7, 12, std(0xffc2df), s * 9.6, 3.3, 2.5); box(0.34, 1.3, 12, std(0xd9b8ff), s * 9.55, 0.65, 2.5); }
    const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 8), std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.2 }), 140);
    for (let i = 0; i < 140; i++) { m4.makeTranslation(-9.2 + (i % 20) * 0.95 + ((i / 20 | 0) % 2) * 0.47, 1.75 + (i / 20 | 0) * 0.62, -3.24); dots.setMatrixAt(i, m4); }
    g.add(dots);
    /* round rug under her */
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.04, 28), std(0xff8cc6)); rug.position.set(0, 0.02, 0.2); g.add(rug);
    const rug2 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 4, 30), std(0xffffff)); rug2.rotation.x = PI / 2; rug2.position.set(0, 0.05, 0.2); g.add(rug2);
    /* vanity mirror with bulbs, to her left */
    box(1.7, 2.5, 0.16, std(0xffffff), -2.7, 2.15, -3.12, 0.03);
    box(1.4, 2.2, 0.05, std(0xcfefff, { roughness: 0.1, metalness: 0.4, emissive: 0x9fd8ff, emissiveIntensity: 0.25 }), -2.7, 2.15, -3.02);
    for (let i = 0; i < 12; i++) {
      const side = i < 5 ? -1 : i < 10 ? 1 : 0, k = i < 10 ? i % 5 : i - 10;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0xfff2b8));
      if (side) b.position.set(-2.7 + side * 0.85, 1.1 + k * 0.52, -2.98); else b.position.set(-3.1 + k * 0.8, 3.42, -2.98);
      g.add(b);
    }
    box(2.2, 0.12, 0.8, std(0xffffff), -2.7, 0.95, -2.85, 0.03);
    for (const s of [-1, 1]) box(0.1, 0.9, 0.1, std(0xffffff), -2.7 + s * 0.95, 0.45, -2.6);
    const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.26, 8), std(0xff6fb5)); pf.position.set(-3.1, 1.14, -2.8); g.add(pf);
    const pf2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 6), std(0xb79cff)); pf2.position.set(-2.8, 1.1, -2.7); g.add(pf2);
    /* clothes rail to her right */
    const rail = std(0xf5c542, { metalness: 0.3, roughness: 0.4 });
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), rail); po.position.set(2.7 + s * 1.3, 1.15, -2.3); g.add(po); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.7, 6), rail); bar.rotation.z = PI / 2; bar.position.set(2.7, 2.25, -2.3); g.add(bar);
    ['#ff6fb5', '#9fe3ff', '#b79cff', '#ffe066', '#7fe3c0', '#ffffff', '#ff9ccc'].forEach((c, i) => {
      const x = 1.65 + i * 0.35, cl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.95, 6), std(c)); cl.scale.z = 0.35;
      cl.position.set(x, 1.65, -2.3); cl.rotation.y = 0.3; withOutline(cl, 1.06); g.add(cl);
      const hg = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 4, 8, PI), rail); hg.position.set(x, 2.18, -2.3); g.add(hg);
    });
    /* shoe shelf on the left wall */
    box(0.6, 0.08, 2.6, std(0xffffff), -9.1, 1.6, -0.5); box(0.6, 0.08, 2.6, std(0xffffff), -9.1, 0.8, -0.5);
    ['#ff6fb5', '#ffffff', '#2a2633', '#b79cff'].forEach((c, i) => { box(0.32, 0.2, 0.5, std(c), -9.0, 1.75 - (i % 2) * 0.8, -1.3 + i * 0.5); });
    /* plants and a heart poster */
    for (const [x, z, s] of [[-5.4, -2.4, 1], [5.6, -2.5, 1.2], [-7.5, 2.5, 0.9]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.24 * s, 0.5 * s, 8), std(0xffffff)); pot.position.set(x, 0.25 * s, z); withOutline(pot, 1.06); g.add(pot);
      for (let i = 0; i < 4; i++) { const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 * s, 0), std(i % 2 ? 0x47b851 : 0x5fd35a)); lf.position.set(x + Math.cos(i * 1.7) * 0.2 * s, (0.7 + i * 0.22) * s, z + Math.sin(i * 1.7) * 0.2 * s); g.add(lf); }
    }
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(GD.heartShape(5), { depth: 0.06, bevelEnabled: false, curveSegments: 8 }).center(), std(0xff4fa3, { emissive: 0xff2f8a, emissiveIntensity: 0.25 }));
    heart.position.set(1.2, 3.6, -3.2); g.add(heart);
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(GD.starShape(0.45, 0.2), { depth: 0.06, bevelEnabled: false }), std(0xffd23f, { emissive: 0x7a5200, emissiveIntensity: 0.3 }));
    star.position.set(-0.6, 4.3, -3.22); g.add(star);
    /* fairy lights along the top of the back wall */
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), 48);
    for (let i = 0; i < 48; i++) {
      const u = i / 47, x = -9 + u * 18, sag = Math.abs(Math.sin(u * PI * 4)) * 0.4;
      m4.makeTranslation(x, 5.6 - sag, -3.15); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, col.set(['#fff2b8', '#ffc2e2', '#c9b5ff', '#bfefff'][i % 4]));
    }
    g.add(bulbs);
    const lamp = new THREE.PointLight(0xffd9b8, 0.7, 16); lamp.position.set(0, 4.5, 1.5); g.add(lamp);
  }

  /* ---------- title cinematic: drifting shots with soft dissolves ---------- */
  const SHOTS = [
    { a: [-3.2, 1.0, 3.6], b: [3.2, 1.35, 3.9], la: [0, 0.85, 0], lb: [0, 0.95, 0], d: 4.2 },
    { a: [0, 15, 17], b: [9, 11, 12], la: [0, 0, 0], lb: [0, 0, -1], d: 4.2 },
    { a: [4.4, 0.9, -1.0], b: [5.6, 1.6, -2.2], la: [8.2, 0.6, -4.4], lb: [7.9, 0.8, -4.6], d: 3.8 },
    { a: [-26, 7, 22], b: [-14, 9, 28], la: [0, -1, 0], lb: [0, 1, 0], d: 4.2 },
    { a: [0.5, 2.3, 2.6], b: [0, 1.45, 1.9], la: [0, 1.15, 0], lb: [0, 1.2, 0], d: 3.8 },
    { a: [0, 1.6, -3.2], b: [-2, 2.5, -4.2], la: [0, 1, 0], lb: [0, 1.2, 8], d: 3.8 }
  ];
  let shotI = -1, shotT = 99, fadeEl = null, fadeCtx = null, cutNow = false;
  G.setFadeCanvas = el => { fadeEl = el; fadeCtx = el && el.getContext('2d'); };
  function updShots(dt) {
    if (shotI < 0) { shotI = 0; shotT = 0; }
    shotT += dt;
    const c = SHOTS[shotI];
    if (shotT >= c.d) cutNow = true; /* this frame is the old shot's last: it is captured after rendering, then the next shot starts */
    const u = Math.min(1, shotT / c.d), e = u * u * (3 - 2 * u);
    camera.position.set(c.a[0] + (c.b[0] - c.a[0]) * e, c.a[1] + (c.b[1] - c.a[1]) * e, c.a[2] + (c.b[2] - c.a[2]) * e);
    camLook.set(c.la[0] + (c.lb[0] - c.la[0]) * e, c.la[1] + (c.lb[1] - c.la[1]) * e, c.la[2] + (c.lb[2] - c.la[2]) * e);
    camera.lookAt(camLook); camPos.copy(camera.position);
  }
  function dissolve() {
    if (!fadeEl || !fadeCtx) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (fadeEl.width !== w || fadeEl.height !== h) { fadeEl.width = w; fadeEl.height = h; }
    try { fadeCtx.drawImage(renderer.domElement, 0, 0, w, h); } catch (e) { return; }
    fadeEl.style.transition = 'none'; fadeEl.style.opacity = '1';
    void fadeEl.offsetWidth;
    fadeEl.style.transition = 'opacity .9s ease'; fadeEl.style.opacity = '0';
  }
  /* happy blobs hopping about while the camera drifts */
  const decor = [];
  function titleDecor(on) {
    if (!on) { decor.forEach(d => { scene.remove(d.g); scene.remove(d.sh); d.mat.dispose(); }); decor.length = 0; return; }
    if (decor.length) return;
    [['#a35cff', 7.6, -3.1], ['#5fd35a', 9.6, -2.6], ['#ff8a3d', 7.1, -5.6], ['#a35cff', -2.6, 2.4], ['#5fd35a', 2.9, 1.8], ['#ff8a3d', -3.4, -1.5]].forEach(([c, x, z], i) => {
      const b = blobMesh(c, { happy: true }); b.g.position.set(x, 0, z); scene.add(b.g);
      decor.push({ g: b.g, inner: b.inner, mat: b.mat, x, z, ph: i * 1.3, sh: makeShadow(0.55), s: i % 3 === 1 ? 0.5 : 0.55 });
    });
  }
  function updDecor(t) {
    for (const d of decor) {
      const u = (t * 1.6 + d.ph) % 1, hop = Math.sin(u * PI);
      d.g.position.set(d.x + Math.cos(t * 0.6 + d.ph) * 0.6, hop * 0.7, d.z + Math.sin(t * 0.6 + d.ph) * 0.6);
      d.g.rotation.y = Math.atan2(-d.g.position.x, -d.g.position.z) + Math.sin(t + d.ph) * 0.4;
      const sq = u > 0.85 || u < 0.08 ? 0.82 : 1.08;
      d.inner.scale.set(d.s / Math.sqrt(sq), d.s * sq, d.s / Math.sqrt(sq)); d.inner.position.y = d.s * sq;
      d.sh.position.set(d.g.position.x, 0.05, d.g.position.z); d.sh.scale.setScalar(0.6 * (1 - hop * 0.3));
    }
  }

  /* ---------- 3D item pictures for the wardrobe, shop and save cards ---------- */
  const TH = 160, thumbQ = [], thumbCache = {};
  let thumbRT, thumbScene, thumbCam, thumbBuf, thumbCv, thumbCtx;
  const HEADS = { hair: 1, hairColor: 1, head: 1, face: 1, piercing: 1, skin: 1 };
  function thumbSetup() {
    thumbRT = new THREE.WebGLRenderTarget(TH, TH);
    thumbScene = new THREE.Scene();
    thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x8a6fc0, 0.75));
    const sun = new THREE.DirectionalLight(0xfff4ea, 0.85); sun.position.set(4, 8, 7); thumbScene.add(sun);
    const rim = new THREE.DirectionalLight(0xffb3e0, 0.5); rim.position.set(-6, 3, -6); thumbScene.add(rim);
    thumbCam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    thumbBuf = new Uint8Array(TH * TH * 4);
    thumbCv = document.createElement('canvas'); thumbCv.width = thumbCv.height = TH; thumbCtx = thumbCv.getContext('2d');
  }
  /* framing per slot: what to build, where to look from, what to look at */
  const FRAME = {
    hair: { parts: ['face', 'hair'], cam: [1.4, 2.55, 3.4], at: [0, 2.0, 0] },
    hairColor: { parts: ['face', 'hair'], cam: [1.4, 2.55, 3.4], at: [0, 2.0, 0] },
    head: { parts: ['face', 'hair', 'head'], cam: [1.1, 2.9, 2.7], at: [0, 2.6, 0] },
    face: { parts: ['face', 'hair', 'glasses'], cam: [0.6, 2.5, 2.1], at: [0, 2.4, 0] },
    piercing: { parts: ['face', 'piercing'], cam: [1.9, 2.45, 1.2], at: [0.25, 2.33, 0] },
    skin: { parts: ['face', 'hair', 'body', 'top'], cam: [1.2, 2.3, 4.4], at: [0, 1.8, 0] },
    top: { parts: ['top'], cam: [1.4, 1.95, 2.9], at: [0, 1.45, 0] },
    bottom: { parts: ['bottom'], cam: [1.3, 1.2, 2.8], at: [0, 0.62, 0] },
    shoes: { parts: ['shoes'], cam: [1.5, 0.8, 1.6], at: [0, 0.12, 0.06] },
    back: { parts: ['back'], cam: [1.6, 2.0, -3.4], at: [0, 1.55, -0.55] },
    portrait: { parts: null, cam: [0.9, 2.5, 3.6], at: [0, 2.05, 0] }
  };
  function makeSwoosh(it) {
    const g = new THREE.Group(), cols = it.colors, lanes = it.fx === 'rainbow' ? cols.length : 1;
    const curve = new THREE.CatmullRomCurve3([new V(-1.1, -0.5, 0), new V(-0.4, -0.1, 0.1), new V(0.3, 0.05, 0), new V(1.0, 0.5, -0.1)]);
    for (let l = 0; l < lanes; l++) {
      const pts = [], N = 24, w = 0.42, o0 = -w + 2 * w * l / lanes, o1 = -w + 2 * w * (l + 1) / lanes;
      const pos = [], colA = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, p = curve.getPoint(u), k = Math.sin(u * PI) * 0.8 + 0.2;
        for (const o of [o0, o1]) { pos.push(p.x - o * 0.25 * k, p.y + o * k, p.z); const c = new THREE.Color(lanes > 1 ? cols[lanes - 1 - l] : cols[0]).lerp(new THREE.Color(cols[1] || cols[0]), lanes > 1 ? 0 : 1 - u); colA.push(c.r, c.g, c.b); }
        if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); geo.setIndex(idx);
      g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      pts.length = 0;
    }
    const sp = it.fx === 'hearts' ? new THREE.ExtrudeGeometry(GD.heartShape(1.6), { depth: 0.05, bevelEnabled: false }).center() : new THREE.OctahedronGeometry(0.1, 0);
    [[0.95, 0.85], [0.55, 0.75], [1.15, 0.2], [-0.2, 0.45], [0.2, -0.45]].forEach(([x, y], i) => {
      const m = new THREE.Mesh(sp, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] })); m.position.set(x, y, 0.1); m.scale.setScalar(i ? 0.8 : 1.2); g.add(m);
    });
    return g;
  }
  function renderThumb(job) {
    const it = job.item, fr = FRAME[job.slot] || FRAME.portrait;
    let obj, model = null;
    if (job.slot === 'trail') { obj = makeSwoosh(it); thumbCam.position.set(0, 0, 3.4); thumbCam.lookAt(0, 0.1, 0); }
    else {
      model = GD.Character.build(job.look, { g: job.g, parts: fr.parts });
      model.update(1.3, 0, 0); obj = model.group;
      thumbCam.position.set(fr.cam[0], fr.cam[1], fr.cam[2]); thumbCam.lookAt(fr.at[0], fr.at[1], fr.at[2]);
    }
    thumbScene.add(obj);
    renderer.setRenderTarget(thumbRT); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(thumbScene, thumbCam);
    renderer.readRenderTargetPixels(thumbRT, 0, 0, TH, TH, thumbBuf);
    renderer.setRenderTarget(null);
    thumbScene.remove(obj);
    if (model) model.dispose(); else obj.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    const img = thumbCtx.createImageData(TH, TH);
    for (let y = 0; y < TH; y++) img.data.set(thumbBuf.subarray((TH - 1 - y) * TH * 4, (TH - y) * TH * 4), y * TH * 4); /* WebGL rows run bottom-up */
    thumbCtx.putImageData(img, 0, 0);
    return thumbCv.toDataURL('image/png');
  }
  /* G.thumb(slot, item, look, g) -> Promise of an image URL; queued so a page of pictures never stalls a frame */
  G.thumb = (slot, item, look, g) => {
    const key = slot + '|' + (item ? item.id : '') + '|' + g + '|' + (slot === 'portrait' || HEADS[slot] ? JSON.stringify(look) : (slot === 'hair' ? look.hairColor : ''));
    if (thumbCache[key]) return thumbCache[key];
    const pr = new Promise(res => thumbQ.push({ slot, item, look, g, res }));
    thumbCache[key] = pr;
    return pr;
  };
  function updThumbs() {
    const t0 = performance.now();
    while (thumbQ.length && performance.now() - t0 < 8) {
      const j = thumbQ.shift();
      try { j.res(renderThumb(j)); } catch (e) { j.res(null); }
    }
  }

  function loop() {
    requestAnimationFrame(loop);
    const dtReal = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (mode === 'play' && r) {
      step(dtReal * r.slow);
      if (r.ending > 0) { r.ending -= dtReal; if (r.ending <= 0) finish(); }
      hud();
    } else if (mode !== 'paused') updSweepers(dtReal, false);
    if (mode === 'play' || mode === 'over') {
      for (const k of pickups) k.mesh.rotation.y += dtReal;
    }
    if (decor.length) updDecor(t);
    updPlayerModel(mode === 'paused' ? 0 : dtReal, t);
    updTrail(mode === 'paused' ? 0 : dtReal, t);
    updParticles(mode === 'paused' ? 0 : dtReal);
    updRings(mode === 'paused' ? 0 : dtReal);
    updCamera(dtReal);
    if (thumbQ.length) updThumbs();
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    if (cutNow) { cutNow = false; dissolve(); shotI = (shotI + 1) % SHOTS.length; shotT = 0; }
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 62 : 50; camera.updateProjectionMatrix();
  }

  G.init = function (cv) {
    canvas = cv;
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6fc0, 0.65));
    const sun = new THREE.DirectionalLight(0xfff4ea, 0.85); sun.position.set(5, 10, 7); scene.add(sun);
    const rim = new THREE.DirectionalLight(0xffb3e0, 0.45); rim.position.set(-6, 4, -8); scene.add(rim);
    shared(); buildArena(); buildRoom(); initParticles(); initTrail(); thumbSetup();
    G.setLook(GD.Save.data.look, GD.Save.data.gender);
    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
    clock = new THREE.Clock();
    loop();
  };
})();
