/* Glam Dash: 3D world, gameplay and boss */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CS = 0.56;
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
    S.goldBandM = new THREE.MeshStandardMaterial({ color: 0xf5c542, flatShading: true, metalness: 0.3, roughness: 0.35, emissive: 0x3a2500, side: THREE.DoubleSide });
    S.band = new THREE.CylinderGeometry(0.5, 0.44, 0.32, 8, 1, true);
    S.jewelM = new THREE.MeshStandardMaterial({ color: 0xff4fa3, flatShading: true });
    S.auraM = new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
    S.lineGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
    S.thinRing = new THREE.RingGeometry(0.93, 1, 64).rotateX(-PI / 2);
    S.snout = new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8).rotateX(PI / 2);
    S.snoutRim = new THREE.TorusGeometry(0.2, 0.05, 4, 10);
    S.sparkM = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    S.wing = new THREE.SphereGeometry(1, 8, 4).scale(0.55, 0.08, 0.32);
    S.wingM = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.7, depthWrite: false });
    S.iceSpikeM = new THREE.MeshStandardMaterial({ color: 0xdff6ff, flatShading: true, roughness: 0.2 });
    S.noteGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10).rotateX(PI / 2);
    S.shot_glob = new THREE.MeshStandardMaterial({ color: 0x2fc4c4, flatShading: true, emissive: 0x0f6a6a, roughness: 0.3 });
    S.shot_bubble = new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.7, roughness: 0.1, emissive: 0x3a8ab0, emissiveIntensity: 0.4 });
    S.shot_note = new THREE.MeshBasicMaterial({ color: 0x3ff6ff });
    S.octa = new THREE.OctahedronGeometry(1, 0);
    S.dodeca = new THREE.DodecahedronGeometry(1, 0);
    S.crystalM = new THREE.MeshStandardMaterial({ color: 0xd08bff, flatShading: true, roughness: 0.15, emissive: 0x7a2fd0, emissiveIntensity: 0.55 });
    S.eyeGlowM = new THREE.MeshBasicMaterial({ color: 0x9ffff4 });
    S.coconutM = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, flatShading: true, roughness: 0.9 });
    S.iceM = new THREE.MeshStandardMaterial({ color: 0xcfefff, flatShading: true, roughness: 0.1, emissive: 0x4a8ab0, emissiveIntensity: 0.3 });
    S.mirrorGeo = new THREE.IcosahedronGeometry(1, 1);
    S.mirrorM = new THREE.MeshStandardMaterial({ color: 0xe8ecff, flatShading: true, roughness: 0.1, metalness: 0.9, emissive: 0x4a3a8a, emissiveIntensity: 0.6 });
    S.snowM = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 });
    S.waterM = new THREE.MeshStandardMaterial({ color: 0x2fb8e8, flatShading: true, roughness: 0.2, transparent: true, opacity: 0.85, emissive: 0x0a5a8a, emissiveIntensity: 0.3 });
    S.foamM = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.6 });
    S.icePatchM = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.75, depthWrite: false });
    S.iceShineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
    S.hatBrim = new THREE.CylinderGeometry(0.62, 0.62, 0.08, 3).scale(1, 1, 0.75);
    S.hatM = new THREE.MeshStandardMaterial({ color: 0x2a2236, flatShading: true, roughness: 0.6 });
    S.carrotM = new THREE.MeshStandardMaterial({ color: 0xff8a2a, flatShading: true });
    S.scarfGeo = new THREE.TorusGeometry(0.62, 0.13, 5, 14).rotateX(PI / 2);
    S.scarfM = new THREE.MeshStandardMaterial({ color: 0xe8324a, flatShading: true });
    S.shadesM = new THREE.MeshStandardMaterial({ color: 0x1a1030, flatShading: true, roughness: 0.15, metalness: 0.6, emissive: 0x5a1a7a, emissiveIntensity: 0.4 });
    S.beamGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
    for (const k in S) KEEP.add(S[k]);
  }

  const makeShadow = rad => { const m = new THREE.Mesh(S.circle, S.shadowM); m.scale.setScalar(rad); m.position.y = 0.05; scene.add(m); return m; };
  const withOutline = (mesh, k) => { const o = new THREE.Mesh(mesh.geometry, GD.OUTLINE); o.scale.setScalar(k); mesh.add(o); return mesh; };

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
    /* park unused points on the newest point (not the arena centre) so no stray line is drawn */
    const park = n ? pts[n - 1].p : trail.emit, from = n >= 2 ? n : 0;
    for (let i = from; i < TN; i++) for (let l = 0; l < LANES; l++) for (let s = 0; s < 2; s++) { const j = (i * LANES + l) * 2 + s; P[j * 3] = park.x; P[j * 3 + 1] = park.y; P[j * 3 + 2] = park.z; }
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
  /* ---------- the current world ---------- */
  const WALL = GD.Arena.WALL;
  let env = null, world = GD.WORLDS[0], worldMats = [];
  const lights = {}, KEEP = new Set();
  function applyLight(w) {
    const L = w.light;
    lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
    lights.sun.color.set(L.sun[0]); lights.sun.intensity = L.sun[1]; lights.sun.position.set(L.sun[2][0], L.sun[2][1], L.sun[2][2]);
    lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1];
    scene.fog.color.set(w.fog); scene.fog.near = 50; scene.fog.far = 170;
    const app = document.getElementById('app');
    if (app) app.style.setProperty('--sky', 'linear-gradient(180deg,' + w.sky[0] + ' 0%,' + w.sky[1] + ' 48%,' + w.sky[2] + ' 100%)');
  }
  /* the dressing room always has the friendly daytime light */
  function lightForView() { applyLight(view === 'room' ? GD.WORLDS[0] : world); lights.player.intensity = view !== 'room' && world.glow ? 0.9 : 0; }
  G.setWorld = id => {
    const w = GD.worldById[id] || GD.WORLDS[0];
    if (env && world === w && !w.rebuild) return;
    w.rebuild = false;
    clearAll(); clearHazards();
    if (env) env.dispose(KEEP);
    worldMats.forEach(m => m.dispose()); worldMats = [];
    world = w;
    env = GD.Arena.build(w, { S, OUTLINE: GD.OUTLINE });
    scene.add(env.group);
    const ring = w.shape.type === 'ring';
    env.home = ring ? { x: 0, z: (w.shape.hole + w.shape.r) / 2 } : { x: 0, z: 0 };
    env.start = ring ? { x: 0, z: env.home.z } : { x: 0, z: 3 };
    env.bossStart = ring ? { x: 0, z: env.home.z + 1 } : { x: 0, z: 6 };
    initHazards();
    if (view !== 'room' && player && mode !== 'play') { player.pos.set(env.home.x, 0, env.home.z); snap = true; }
    lightForView();
  };
  G.world = () => world;
  /* new scenery finished loading: rebuild that world now if it is on screen and not being played, or the next time it is shown */
  G.rebuildWorld = id => {
    const w = GD.worldById[id]; if (!w) return;
    w.rebuild = true;
    if (scene && env && world === w && mode !== 'play' && mode !== 'paused') G.setWorld(id);
  };

  /* ---------- helpers ---------- */
  function grad(x, z) {
    const e = 0.02, gx = env.sdf(x + e, z) - env.sdf(x - e, z), gz = env.sdf(x, z + e) - env.sdf(x, z - e), g = Math.hypot(gx, gz) || 1;
    return { x: gx / g, z: gz / g };
  }
  /* keeps a body out of rocks and inside the walls; says what it bumped into */
  function collide(o, rad) {
    let hit = null;
    for (const q of env.rocks) {
      const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz), m = q.r + rad;
      if (d < m) { const k = (m - d) / (d || 1); o.x += dx * k; o.z += dz * k; hit = 'rock'; }
    }
    for (let i = 0; i < 3; i++) {
      const over = env.sdf(o.x, o.z) + WALL + rad; if (over <= 0) break;
      const g = grad(o.x, o.z); o.x -= g.x * over; o.z -= g.z * over; hit = hit || 'wall';
    }
    return hit;
  }
  const open = (x, z, rad) => env.sdf(x, z) < -(WALL + rad) && env.rocks.every(q => Math.hypot(q.x - x, q.z - z) > q.r + rad);
  function randIn(m) {
    for (let i = 0; i < 80; i++) { const x = rand(-env.ext, env.ext), z = rand(-env.ext, env.ext); if (open(x, z, m)) return { x, z }; }
    return { x: env.home.x, z: env.home.z };
  }
  function freeSpot(cx, cz, minR, maxR) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU, d = rand(minR, maxR), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (open(x, z, 1.1)) return { x, z };
    }
    return randIn(1.1);
  }
  const distP = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z);
  /* walk around rocks, the fountain and walls instead of pushing into them */
  function steer(e, nx, nz, dist) {
    const look = 1.2 + e.r;
    if (dist < look + 0.5 || open(e.x + nx * look, e.z + nz * look, e.r * 0.8)) return [nx, nz];
    e.side = e.side || (Math.random() < 0.5 ? 1 : -1);
    for (const a of [0.7, 1.3, 1.9]) {
      const c = Math.cos(a * e.side), s = Math.sin(a * e.side), x = nx * c - nz * s, z = nx * s + nz * c;
      if (open(e.x + x * look, e.z + z * look, e.r * 0.8)) return [x, z];
    }
    e.side = -e.side; return [nx, nz];
  }
  const addShake = s => { if (GD.Save.prefs.shake !== false) shake = Math.max(shake, s); };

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
    p.slowT -= dt; p.invuln -= dt; p.dashCd -= dt; p.dodgeT = (p.dodgeT || 0) - dt;
    const slip = onIce(p.pos.x, p.pos.z);
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vel.set(p.dashDir.x * 19, 0, p.dashDir.z * 19);
      burst(p.pos.x, 0.6, p.pos.z, 3, p.trail, 1.5, 1.4, 0.45, 2, 0.5);
    } else {
      /* on ice she keeps sliding and turns slowly */
      const sp = 6.4 * (p.slowT > 0 ? 0.5 : 1) * (slip ? 1.15 : 1) * mag, k = Math.min(1, dt * (slip ? 1.7 : 12));
      p.vel.x += (ix * sp - p.vel.x) * k; p.vel.z += (iz * sp - p.vel.z) * k;
      if (slip && Math.random() < 0.3 && Math.hypot(p.vel.x, p.vel.z) > 2) burst(p.pos.x, 0.1, p.pos.z, 1, ['#ffffff', '#cdeeff'], 1, 0.8, 0.3, 1);
    }
    p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
    if (collide(p.pos, 0.45) && slip) { p.vel.multiplyScalar(0.4); }
    if (mag > 0.1 || p.dashT > 0) p.tface = Math.atan2(p.vel.x, p.vel.z);
  }

  G.dash = function () {
    if (mode !== 'play' || !r || r.ending > 0 || player.dashCd > 0) return;
    const inp = G.input, m = Math.hypot(inp.x, inp.y);
    if (m > 0.2) player.dashDir.set(inp.x / m, 0, -inp.y / m);
    else player.dashDir.set(Math.sin(player.face), 0, Math.cos(player.face));
    player.dashT = 0.2; player.dashCd = 1.0; player.dodgeT = 0.32;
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
    for (const e of enemies.slice()) if (e.g.parent && Math.hypot(e.x - x, e.z - z) < RAD + e.r) killEnemy(e, 'blast');
    for (const b of bombs.slice()) if (Math.hypot(b.x - x, b.z - z) < RAD) { burst(b.x, 0.3, b.z, 10, ['#ffffff', '#ffd23f'], 4, 1, 0.5, 6); freeBomb(b); }
    for (const s of shots.slice()) if (Math.hypot(s.x - x, s.z - z) < RAD) freeShot(s);
    if (boss && boss.alive && boss.y < 1.5 && Math.hypot(boss.x - x, boss.z - z) < RAD + boss.r) bossHit(2, 'GLAM!');
  };

  let god = false;
  G._dbg = {
    god(v) { god = !!v; }, hearts(n) { if (r) { r.hearts = n; r.regen = 0; } }, skip(t) { if (r) r.t += t; },
    info() { return r ? { t: r.t, enemies: enemies.length, types: enemies.map(e => e.type + (e.elite ? '*' : '')).join(','), hearts: r.hearts, boss: boss ? boss.hp : null, state: boss ? boss.state : null, world: world.id, haz: { bombs: bombs.length, shots: shots.length, pulses: pulses.length, waves: waves.length, rollers: rollers.length, ice: ice.length, lasers: lasers.filter(l => l.state === 'on').length, tiles: tileEv ? tileEv.state : null, sweepers: sweepers.map(s => s.state).join(',') } } : null; },
    spawn(type, elite) { if (r) { const s = freeSpot(player.pos.x, player.pos.z, 3, 6); makeEnemy(type, s.x, s.z, !!elite).born = 1; } },
    stun() { if (boss) { boss.state = 'stunned'; boss.st = 0; boss.y = 0; } },
    hit(n) { bossHit(n || 1, 'TEST'); },
    ouch() { const g0 = god; god = false; player.invuln = 0; hurt(player.pos.x + 1, player.pos.z); god = g0; }
  };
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
    if (p.model && p.model.express) p.model.express(3, 0.9);
    if (r.hearts <= 0) startEnding(false);
  }

  /* ---------- enemies ---------- */
  const ETYPES = {
    bouncer: { color: '#a35cff', r: 0.55, score: 50 },
    slimer: { color: '#5fd35a', r: 0.5, score: 60 },
    dasher: { color: '#ff8a3d', r: 0.6, score: 80, spikes: true },
    spitter: { color: '#2fc4c4', r: 0.55, score: 70 },
    bomber: { color: '#4a3f6b', r: 0.5, score: 90 },
    splitter: { color: '#ff5fa8', r: 0.8, score: 60 },
    mini: { color: '#ff9fd0', r: 0.36, score: 30 },
    blinker: { color: '#b9a6ff', r: 0.5, score: 90 },
    roller: { color: '#7fd8ff', r: 0.6, score: 80, spikes: true },
    buzzer: { color: '#ffd23f', r: 0.38, score: 50 }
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
        const c = new THREE.Mesh(S.cone, opts.spikeM || S.spikeM); c.scale.set(0.2, 0.45, 0.2); c.position.copy(dir).multiplyScalar(0.95);
        c.quaternion.setFromUnitVectors(UPV, dir); inner.add(c);
      }
    }
    return { g, inner, mat };
  }
  /* a small gold crown, for elites and King Jelly */
  function crown(parent, y, s) {
    const cr = new THREE.Group(); cr.position.y = y; cr.scale.setScalar(s); parent.add(cr);
    const band = new THREE.Mesh(S.band, S.goldBandM); cr.add(band);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = new THREE.Mesh(S.cone, S.goldM); c.scale.set(0.09, 0.26, 0.09); c.position.set(Math.sin(a) * 0.47, 0.27, Math.cos(a) * 0.47); cr.add(c); }
    const j = new THREE.Mesh(S.sph, S.jewelM); j.scale.setScalar(0.09); j.position.set(0, 0, 0.5); cr.add(j);
    return cr;
  }
  function makeEnemy(type, x, z, elite) {
    const T = ETYPES[type], { g, inner, mat } = blobMesh(T.color, { spikes: T.spikes, spikeM: type === 'roller' ? S.iceSpikeM : null });
    const k = elite ? 1.4 : 1, rr = T.r * k;
    const base = type === 'slimer' ? new V(rr * 1.2, rr * 0.8, rr * 1.2) : type === 'splitter' ? new V(rr * 1.08, rr * 0.92, rr * 1.08) : new V(rr, rr, rr);
    const e = { type, T, g, inner, mat, base, x, z, r: rr, t: Math.random(), state: 'approach', st: 0, born: 0, shadow: makeShadow(rr * 1.1), dropT: 0.5, cd: 1.5 + Math.random(), elite: !!elite, hp: elite ? 3 : 1, spd: elite ? 1.15 : 1, hitT: 0, kx: 0, kz: 0 };
    if (type === 'slimer') { const dr = new THREE.Mesh(S.sph, mat); dr.scale.set(0.25, 0.4, 0.25); dr.position.set(0.5, 0.6, -0.4); inner.add(dr); }
    if (type === 'spitter') {
      const sn = new THREE.Mesh(S.snout, mat); sn.position.set(0, -0.12, 0.92); inner.add(sn);
      const lip = new THREE.Mesh(S.snoutRim, S.dark); lip.position.set(0, -0.12, 1.2); inner.add(lip); e.snout = sn;
    }
    if (type === 'bomber') {
      const f = new THREE.Mesh(S.box, S.fuseM); f.scale.set(0.1, 0.4, 0.1); f.position.set(0, 1.12, 0); inner.add(f);
      const sp = new THREE.Mesh(S.starGeo, S.sparkM); sp.position.set(0, 1.38, 0); sp.scale.setScalar(1.4); inner.add(sp); e.spark = sp;
      const st = new THREE.Mesh(S.box, S.white); st.scale.set(0.5, 0.12, 0.05); st.position.set(0, -0.45, 0.88); inner.add(st);
    }
    if (type === 'splitter') for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(S.sph, mat); b.scale.setScalar(0.22); b.position.set((i - 1) * 0.42, 0.92 - Math.abs(i - 1) * 0.12, -0.1); inner.add(b); }
    if (type === 'blinker') { mat.transparent = true; mat.opacity = 0.78; mat.emissive.set(0x3a2a80); const tl = new THREE.Mesh(S.cone, mat); tl.scale.set(0.5, 0.8, 0.5); tl.position.set(0, -0.2, -0.9); tl.rotation.x = -PI / 2.4; inner.add(tl); }
    if (type === 'buzzer') {
      e.wings = [];
      for (const s of [-1, 1]) { const w = new THREE.Mesh(S.wing, S.wingM); w.position.set(s * 0.75, 0.55, -0.1); w.rotation.set(0, 0, s * 0.5); inner.add(w); e.wings.push(w); }
      const sting = new THREE.Mesh(S.cone, S.dark); sting.scale.set(0.18, 0.4, 0.18); sting.position.set(0, -0.1, -1.05); sting.rotation.x = -PI / 2; inner.add(sting);
      for (let i = 0; i < 2; i++) { const st = new THREE.Mesh(S.box, S.dark); st.scale.set(1.9, 0.14, 0.14); st.position.set(0, 0.05 - i * 0.35, -0.35); inner.add(st); }
    }
    if (elite) {
      crown(inner, 1.0, 0.6);
      e.aura = new THREE.Mesh(S.ring, S.auraM); e.aura.position.set(x, 0.08, z); e.aura.scale.setScalar(rr * 1.6); scene.add(e.aura);
      mat.emissive.set(0x2a1a00);
    }
    g.position.set(x, 0, z); scene.add(g);
    enemies.push(e);
    return e;
  }
  function removeEnemy(e) {
    scene.remove(e.g); scene.remove(e.shadow); e.mat.dispose();
    if (e.line) { scene.remove(e.line); e.line.material.dispose(); e.line = null; }
    if (e.stars) { scene.remove(e.stars); e.stars = null; }
    if (e.aura) { scene.remove(e.aura); e.aura = null; }
    if (e.w) { freeWarn(e.w); e.w = null; }
    const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
  }
  /* n points of damage: an elite takes three before it pops, everything else pops at once */
  function damage(e, n, cause, label, fx, fz) {
    if (!e.g.parent || !r || e.hitT > 0 || e.gone) return false;
    if (e.elite && e.hp > n) {
      e.hp -= n; e.hitT = 0.35;
      const dx = e.x - (fx === undefined ? player.pos.x : fx), dz = e.z - (fz === undefined ? player.pos.z : fz), d = Math.hypot(dx, dz) || 1;
      e.kx = dx / d * 9; e.kz = dz / d * 9;
      cb.float(e.hp === 1 ? 'ONE MORE!' : 'ELITE HIT!', e.x, 2.4, e.z, 'trick');
      burst(e.x, e.r, e.z, 12, ['#ffd23f', '#ffffff', e.T.color], 5, 1.2, 0.5, 8, 2); ring(e.x, e.z, 0.3, 1.6, 0.3, '#ffd23f');
      sfx('hit'); addShake(0.2);
      return false;
    }
    killEnemy(e, cause, label);
    return true;
  }
  const hitFoe = (e, label, fx, fz) => damage(e, 2, 'trick', label, fx, fz);
  function killEnemy(e, cause, label) {
    if (!e.g.parent || !r) return;
    const T = e.T;
    r.kills++; r.combo++; r.comboT = 2.6; r.maxCombo = Math.max(r.maxCombo, r.combo);
    let pts = Math.round(T.score * (1 + 0.15 * (r.combo - 1)));
    if (cause === 'trick') { pts *= 2; r.tricks++; cb.float(label || 'TRICK!', e.x, 2.3, e.z, 'trick'); }
    if (cause === 'dash') r.dashKills++;
    if (label === 'BOOM!') r.bombKills++;
    if (e.elite) {
      pts *= 4; r.elites++;
      cb.float('ELITE DOWN!', e.x, 2.9, e.z, 'gold');
      for (let i = 0; i < 3; i++) spawnPickup('coin', e.x + rand(-0.5, 0.5), e.z + rand(-0.5, 0.5), true);
      spawnPickup('gem', e.x, e.z, true);
      ring(e.x, e.z, 0.4, 3, 0.5, '#ffd23f');
    }
    r.score += pts;
    cb.float('+' + pts, e.x, 1.5, e.z, 'score');
    burst(e.x, e.r, e.z, 20, [T.color, T.color].concat(CONFETTI), 6, 1.3, 0.7, 12, 3);
    ring(e.x, e.z, 0.3, 1.7, 0.35, T.color);
    sfx('pop');
    if (Math.random() < 0.55) spawnPickup('coin', e.x, e.z, true);
    const x = e.x, z = e.z, type = e.type, elite = e.elite;
    e.gone = true;
    removeEnemy(e);
    /* splitters burst into two minis; bombers go off when popped */
    if (type === 'splitter') for (const s of [-1, 1]) { const o = { x: x + s * 0.7, z: z + s * 0.3 }; collide(o, 0.4); const m = makeEnemy('mini', o.x, o.z, false); m.born = 0.5; m.cd = 0.4; if (elite) m.spd = 1.2; }
    if (type === 'bomber' && cause !== 'blast') explode(x, z, 2.2, true);
  }
  const face = (e, nx, nz) => { e.g.rotation.y = Math.atan2(nx, nz); };

  function makeLine(e, w, len) {
    const m = new THREE.Mesh(S.lineGeo, new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.0, depthWrite: false }));
    m.position.set(e.x, 0.08, e.z); m.userData.w = w || 0.9; m.userData.len = len || 11; scene.add(m); e.line = m;
  }
  function freeLine(e) { if (e.line) { scene.remove(e.line); e.line.material.dispose(); e.line = null; } }
  function addStars(e, y, n) {
    const g = new THREE.Group();
    for (let i = 0; i < (n || 3); i++) { const s = new THREE.Mesh(S.starGeo, S.starM); const a = i / (n || 3) * TAU; s.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45); g.add(s); }
    g.position.set(e.x, y, e.z); scene.add(g); e.stars = g;
  }
  function freeStars(e) { if (e.stars) { scene.remove(e.stars); e.stars = null; } }

  /* Dasher: aims (red line), charges in a straight line, gets dizzy. Charging into rocks or friends is a trick. */
  function updDasher(e, dt, nx, nz, dist, sm) {
    e.st += dt; e.sx = 1; e.sy = 1; e.hy = 0;
    if (e.state === 'approach') {
      e.cd -= dt; const [mx, mz] = steer(e, nx, nz, dist);
      e.x += mx * 2.0 * sm * dt; e.z += mz * 2.0 * sm * dt; e.sy = 1 + Math.sin(e.st * 10) * 0.05; face(e, mx, mz);
      if (e.cd <= 0 && dist < 8.5 && e.born >= 1) { e.state = 'aim'; e.st = 0; e.dir = { x: nx, z: nz }; makeLine(e); }
    } else if (e.state === 'aim') {
      const u = e.st / 0.85;
      e.mat.emissive.setRGB(0.7 * u * (0.5 + 0.5 * Math.sin(e.st * 30)), 0, 0);
      e.sx = 1 + u * 0.15; e.sy = 1 - u * 0.15;
      if (u < 0.55) { e.dir.x = nx; e.dir.z = nz; }
      face(e, e.dir.x, e.dir.z);
      e.line.position.set(e.x, 0.08, e.z); e.line.rotation.y = Math.atan2(e.dir.x, e.dir.z); e.line.scale.set(0.9, 1, 11 * Math.min(1, u * 2)); e.line.material.opacity = 0.18 + 0.2 * u;
      if (e.st >= 0.85) { e.state = 'charge'; e.st = 0; freeLine(e); e.mat.emissive.setRGB(0.5, 0.12, 0); sfx('whoosh'); }
    } else if (e.state === 'charge') {
      const sp = 15 * sm; e.x += e.dir.x * sp * dt; e.z += e.dir.z * sp * dt; e.sx = 1.12; e.sy = 0.9;
      if (Math.random() < 0.5) burst(e.x, 0.2, e.z, 1, ['#ffffff', '#e8d9c0'], 1, 1.2, 0.4, 1);
      const hit = collide(e, e.r);
      if (hit) { if (!hitFoe(e, 'BONK!', e.x + e.dir.x, e.z + e.dir.z)) { e.state = 'dizzy'; e.st = 0; e.mat.emissive.setRGB(0.16, 0.1, 0); addStars(e, 1.5 + e.r); } return; }
      for (const o of enemies.slice()) if (o !== e && o.g.parent && !o.ghost && Math.hypot(o.x - e.x, o.z - e.z) < o.r + e.r) hitFoe(o, 'STRIKE!', e.x, e.z);
      if (e.st >= 1.0) { e.state = 'dizzy'; e.st = 0; e.mat.emissive.setRGB(e.elite ? 0.16 : 0, e.elite ? 0.1 : 0, 0); addStars(e, 1.5); }
    } else if (e.state === 'dizzy') {
      e.sy = 1 + Math.sin(e.st * 12) * 0.06; e.g.rotation.y += dt * 4;
      if (e.stars) { e.stars.position.set(e.x, 1.5 + e.r * 0.5, e.z); e.stars.rotation.y += dt * 6; }
      if (e.st >= 1.4) { e.state = 'approach'; e.st = 0; e.cd = 1.6; freeStars(e); }
    }
  }
  /* Spitter: keeps its distance and spits slime. Slime that hits another enemy pops it. */
  function updSpitter(e, dt, nx, nz, dist, sm) {
    e.t += dt; e.cd -= dt;
    const want = dist > 7.5 ? 1 : dist < 4.5 ? -1 : 0, side = Math.sin(e.t * 0.9 + e.r * 7) > 0 ? 1 : -1;
    let mx = nx * want - nz * side * 0.6, mz = nz * want + nx * side * 0.6;
    const m = Math.hypot(mx, mz) || 1; [mx, mz] = steer(e, mx / m, mz / m, 99);
    e.x += mx * 1.8 * sm * dt; e.z += mz * 1.8 * sm * dt; face(e, nx, nz);
    e.sy = 1 + Math.sin(e.t * 6) * 0.05;
    if (e.cd < 0.45 && e.cd > 0) { const u = 1 - e.cd / 0.45; e.sx = 1 + u * 0.25; e.sy = 1 - u * 0.12; e.mat.emissive.setRGB(0, 0.35 * u, 0.35 * u); } else e.sx = 1;
    if (e.cd <= 0 && e.born >= 1) {
      e.cd = rand(2.0, 2.8) / (e.elite ? 1.3 : 1); e.mat.emissive.setRGB(e.elite ? 0.16 : 0, e.elite ? 0.1 : 0, 0);
      const sx = e.x + nx * e.r * 1.4, sz = e.z + nz * e.r * 1.4;
      shoot(sx, sz, nx, nz, 6.2, 'glob', e);
      if (e.elite) { const a = 0.35; shoot(sx, sz, nx * Math.cos(a) - nz * Math.sin(a), nx * Math.sin(a) + nz * Math.cos(a), 6.2, 'glob', e); shoot(sx, sz, nx * Math.cos(-a) - nz * Math.sin(-a), nx * Math.sin(-a) + nz * Math.cos(-a), 6.2, 'glob', e); }
      sfx('whoosh');
    }
  }
  /* Bomber: walks up to her, lights its fuse and goes off. Pop it with a dash and it blows up its friends instead. */
  function updBomber(e, dt, nx, nz, dist, sm) {
    e.t += dt;
    if (e.state === 'approach') {
      const [mx, mz] = steer(e, nx, nz, dist);
      e.x += mx * 2.5 * sm * dt; e.z += mz * 2.5 * sm * dt; face(e, mx, mz);
      e.sy = 1 + Math.abs(Math.sin(e.t * 9)) * 0.08; e.hy = Math.abs(Math.sin(e.t * 9)) * 0.15;
      if (dist < 2.3 && e.born >= 1) { e.state = 'fuse'; e.st = 0; e.w = warnDisc(e.x, e.z, 2.2, 0xff3355); sfx('warn'); }
    } else {
      e.st += dt; const u = e.st / 1.1;
      e.sx = e.sy = 1 + u * 0.3 + Math.sin(e.st * 30) * 0.05 * u; e.hy = 0;
      e.mat.emissive.setRGB(u * (0.5 + 0.5 * Math.sin(e.st * 25)), 0.1 * u, 0);
      if (e.w) { e.w.g.position.set(e.x, 0.07, e.z); e.w.f.scale.setScalar(Math.min(1, u)); e.w.rm.opacity = 0.5 + 0.5 * Math.sin(u * 30); }
      if (e.st >= 1.1) { const x = e.x, z = e.z; e.gone = true; removeEnemy(e); explode(x, z, 2.2, true); return; }
    }
    if (e.spark) { e.spark.rotation.y += dt * 9; e.spark.scale.setScalar(1.2 + Math.sin(e.t * 20) * 0.4); }
  }
  /* Blinker: fades out, pops up beside her and lunges. It can't be hit while it's invisible. */
  function updBlinker(e, dt, nx, nz, dist, sm) {
    e.st += dt; e.t += dt;
    if (e.state === 'approach') {
      const [mx, mz] = steer(e, nx, nz, dist);
      e.x += mx * 1.4 * sm * dt; e.z += mz * 1.4 * sm * dt; face(e, nx, nz); e.hy = 0.25 + Math.sin(e.t * 3) * 0.12;
      e.mat.opacity = 0.78;
      if (e.st > 2.6 / sm && e.born >= 1) { e.state = 'fade'; e.st = 0; }
    } else if (e.state === 'fade') {
      e.mat.opacity = 0.78 * (1 - e.st / 0.4); e.hy = 0.25 + e.st;
      if (e.st >= 0.4) {
        const s = freeSpot(player.pos.x, player.pos.z, 2.6, 3.4); e.x = s.x; e.z = s.z;
        e.state = 'hidden'; e.st = 0; e.w = warnDisc(e.x, e.z, 0.9, 0xb9a6ff); sfx('warn');
      }
    } else if (e.state === 'hidden') {
      e.mat.opacity = 0; if (e.w) e.w.rm.opacity = 0.5 + 0.5 * Math.sin(e.st * 30);
      if (e.st >= 0.65) { if (e.w) { freeWarn(e.w); e.w = null; } e.state = 'lunge'; e.st = 0; e.dir = { x: nx, z: nz }; ring(e.x, e.z, 0.3, 1.4, 0.3, '#b9a6ff'); }
    } else if (e.state === 'lunge') {
      e.mat.opacity = Math.min(0.85, e.st * 5); e.hy = 0.1;
      e.x += e.dir.x * 8.5 * sm * dt; e.z += e.dir.z * 8.5 * sm * dt; face(e, e.dir.x, e.dir.z);
      if (e.st > 0.4) { e.state = 'approach'; e.st = 0; }
    }
    e.ghost = e.state === 'fade' || e.state === 'hidden';
  }
  /* Roller: rolls in straight lines and bounces off walls, flattening other enemies */
  function updRoller(e, dt, nx, nz, dist, sm) {
    e.t += dt;
    if (!e.dir) { const a = Math.atan2(nx, nz) + rand(-0.4, 0.4); e.dir = { x: Math.sin(a), z: Math.cos(a) }; }
    const sp = 5.2 * sm; e.x += e.dir.x * sp * dt; e.z += e.dir.z * sp * dt;
    e.roll = (e.roll || 0) + sp * dt / e.r; e.inner.rotation.x = e.roll;
    face(e, e.dir.x, e.dir.z);
    const hit = collide(e, e.r);
    if (hit) {
      /* bounce back toward her, a little off-line so it doesn't just home in */
      const a = Math.atan2(nx, nz) + rand(-0.5, 0.5); e.dir = { x: Math.sin(a), z: Math.cos(a) };
      burst(e.x, 0.3, e.z, 6, ['#ffffff', '#bfe8ff'], 3, 1, 0.4, 4); sfx('warn');
    }
    for (const o of enemies.slice()) if (o !== e && o.g.parent && !o.ghost && o.type !== 'roller' && Math.hypot(o.x - e.x, o.z - e.z) < o.r + e.r) hitFoe(o, 'ROLLED!', e.x, e.z);
  }
  /* Buzzer: circles her, closing in, then darts at her */
  function updBuzzer(e, dt, nx, nz, dist, sm) {
    e.t += dt;
    if (e.wings) e.wings.forEach((w, i) => { w.rotation.x = Math.sin(e.t * 40 + i) * 0.6; });
    e.hy = 0.6 + Math.sin(e.t * 5) * 0.15;
    if (e.state === 'approach') {
      e.orb = e.orb === undefined ? Math.atan2(e.x - player.pos.x, e.z - player.pos.z) : e.orb;
      e.rad = e.rad === undefined ? Math.max(3, dist) : e.rad;
      e.rad = Math.max(2.2, e.rad - dt * 0.9 * sm); e.orb += dt * 1.7 * sm * (e.spin || (e.spin = Math.random() < 0.5 ? 1 : -1));
      const tx = player.pos.x + Math.sin(e.orb) * e.rad, tz = player.pos.z + Math.cos(e.orb) * e.rad;
      const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, 6 * sm * dt);
      e.x += dx / d * s; e.z += dz / d * s; face(e, nx, nz);
      e.cd -= dt;
      if (e.cd <= 0 && e.rad <= 2.6 && e.born >= 1) { e.state = 'dive'; e.st = 0; e.dir = { x: nx, z: nz }; e.mat.emissive.setRGB(0.5, 0.3, 0); }
    } else {
      e.st += dt;
      if (e.st < 0.3) { e.sx = 1.15; e.sy = 0.85; } else { e.x += e.dir.x * 11 * sm * dt; e.z += e.dir.z * 11 * sm * dt; e.hy = 0.2; }
      if (e.st > 0.75) { e.state = 'approach'; e.cd = rand(1.5, 2.5); e.rad = 5; e.orb = undefined; e.mat.emissive.setRGB(e.elite ? 0.16 : 0, e.elite ? 0.1 : 0, 0); }
    }
  }

  function updEnemies(dt) {
    const p = player.pos;
    for (const e of enemies.slice()) {
      if (!e.g.parent) continue;
      e.born = Math.min(1, e.born + dt * 3); e.hitT -= dt;
      const sm = r.speedMul * e.spd;
      const dx = p.x - e.x, dz = p.z - e.z, dist = Math.hypot(dx, dz) || 1, nx = dx / dist, nz = dz / dist;
      e.sx = 1; e.sy = 1; e.hy = 0;
      if (e.kx || e.kz) { e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= Math.max(0, 1 - dt * 6); e.kz *= Math.max(0, 1 - dt * 6); if (Math.abs(e.kx) + Math.abs(e.kz) < 0.2) e.kx = e.kz = 0; }
      if (e.type === 'bouncer' || e.type === 'mini') {
        e.t += dt * sm * (e.type === 'mini' ? 1.4 : 1); const cyc = 0.85, ph = (e.t % cyc) / cyc;
        const [mx, mz] = steer(e, nx, nz, dist);
        if (ph < 0.5) { const u = ph / 0.5, v = (e.type === 'mini' ? 4.6 : 4.2) * sm; e.x += mx * v * dt; e.z += mz * v * dt; e.hy = Math.sin(u * PI) * 0.75; e.sy = 1.12; e.sx = 0.94; }
        else { const q = Math.sin((ph - 0.5) / 0.5 * PI); e.sy = 1 - 0.28 * q; e.sx = 1 + 0.2 * q; }
        face(e, mx, mz);
      } else if (e.type === 'slimer' || e.type === 'splitter') {
        e.t += dt; const sp = (e.type === 'splitter' ? 1.7 : 2.1) * sm, wob = Math.sin(e.t * 5) * 0.6;
        const [mx, mz] = steer(e, nx, nz, dist);
        e.x += (mx - mz * wob) * sp * dt * 0.8; e.z += (mz + mx * wob) * sp * dt * 0.8;
        e.sy = 1 + Math.sin(e.t * 8) * 0.1; e.sx = 1 - Math.sin(e.t * 8) * 0.06;
        if (e.type === 'slimer') { e.dropT -= dt; if (e.dropT <= 0) { e.dropT = 0.5; addPuddle(e.x, e.z); } }
        face(e, mx, mz);
      } else if (e.type === 'dasher') updDasher(e, dt, nx, nz, dist, sm);
      else if (e.type === 'spitter') updSpitter(e, dt, nx, nz, dist, sm);
      else if (e.type === 'bomber') updBomber(e, dt, nx, nz, dist, sm);
      else if (e.type === 'blinker') updBlinker(e, dt, nx, nz, dist, sm);
      else if (e.type === 'roller') updRoller(e, dt, nx, nz, dist, sm);
      else if (e.type === 'buzzer') updBuzzer(e, dt, nx, nz, dist, sm);
      if (!e.g.parent) continue;
      if (e.state !== 'charge' && e.type !== 'roller') collide(e, e.r);
      const b = 0.2 + 0.8 * e.born, hy = e.hy || 0;
      e.g.position.set(e.x, hy, e.z);
      e.inner.scale.set(e.base.x * e.sx * b, e.base.y * e.sy * b, e.base.z * e.sx * b);
      e.inner.position.y = e.base.y * e.sy * b;
      e.shadow.position.set(e.x, 0.05, e.z); e.shadow.scale.setScalar(e.r * 1.1 * (1 - Math.min(hy, 1) * 0.2));
      e.shadow.visible = !e.ghost;
      if (e.aura) { e.aura.position.set(e.x, 0.08, e.z); e.aura.rotation.y += dt * 2; e.aura.scale.setScalar(e.r * (1.5 + Math.sin(r.t * 6) * 0.1)); }
      if (e.hitT > 0) e.mat.emissive.setRGB(0.8, 0.8, 0.8); else if (e.hitT > -0.05) e.mat.emissive.setRGB(e.elite ? 0.16 : 0, e.elite ? 0.1 : 0, 0);
      const d2 = Math.hypot(p.x - e.x, p.z - e.z);
      if (d2 < e.r + 0.42 && e.born >= 1 && !e.ghost && hy < 1.4) {
        if (player.dashT > 0) {
          if (!damage(e, 1, 'dash', null, p.x, p.z) && e.hitT > 0.3) { player.dashT = 0; player.vel.set(-nx * 9, 0, -nz * 9); player.invuln = Math.max(player.invuln, 0.4); }
        } else if (e.hitT <= 0) hurt(e.x, e.z);
      }
    }
    for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
      const a = enemies[i], b = enemies[j];
      if (a.state === 'charge' || b.state === 'charge' || a.ghost || b.ghost || a.type === 'buzzer' || b.type === 'buzzer') continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r;
      if (d < m && d > 0.001) { const k = (m - d) / d * 0.5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
  }

  function updSpawning(dt) {
    for (const s of pending.slice()) {
      s.t -= dt; s.w.g.scale.setScalar((s.elite ? 0.6 : 0.4) + s.t * 1.2); s.w.rm.opacity = 0.9;
      if (s.t <= 0) {
        freeWarn(s.w); pending.splice(pending.indexOf(s), 1);
        makeEnemy(s.type, s.x, s.z, s.elite);
        burst(s.x, 0.4, s.z, s.elite ? 24 : 10, s.elite ? ['#ffd23f', '#ffffff', '#ffb84f'] : ['#ffffff', '#ffd1ea'], 3, 1, 0.5, 4);
        if (s.elite) { cb.float('ELITE!', s.x, 2.6, s.z, 'gold'); sfx('banner'); if (!r.eliteSeen) { r.eliteSeen = true; cb.banner('An elite appeared!'); } }
      }
    }
    if (r.isBoss) return;
    r.spawnT -= dt;
    const wi = world.index;
    /* gentle warm-up: fewer, slower spawns in the first 20 seconds (most of all in the first world) */
    const warm = Math.max(0, 1 - r.t / 20) * (wi === 0 ? 1 : 0.5);
    const maxE = Math.min(20 + wi * 2, 4 + wi + Math.floor(r.t / 8) - Math.round(warm * 2)), interval = Math.max(0.5, 2.4 - wi * 0.12 - r.t * 0.025) + warm * 1.3;
    if (r.spawnT <= 0 && enemies.length + pending.length < maxE) {
      r.spawnT = interval;
      const w = world.foes.filter(f => r.t >= f[1]).map(f => [f[0], f[2] * (f[0] === 'dasher' ? 1 + Math.min(1, r.t * 0.008) : 1)]);
      let tot = w.reduce((a, b) => a + b[1], 0), x = Math.random() * tot, type = w[0][0];
      for (const [n, wt] of w) { if (x < wt) { type = n; break; } x -= wt; }
      const elites = enemies.filter(e => e.elite).length + pending.filter(s => s.elite).length;
      const elite = world.elite > 0 && r.t >= (world.eliteFrom || 0) && elites < 2 && Math.random() < world.elite * (1 + r.t / 150);
      queueSpawn(type, null, elite);
    }
  }
  function queueSpawn(type, near, elite) {
    let s = null;
    for (let i = 0; i < 10; i++) { s = near ? freeSpot(near.x, near.z, 2, 4) : randIn(1.4); if (distP(s.x, s.z) > 6) break; }
    pending.push({ type, x: s.x, z: s.z, t: elite ? 1.1 : 0.8, elite: !!elite, w: warnDisc(s.x, s.z, elite ? 1.6 : 1.2, elite ? 0xffc83d : 0xff4fa3) });
  }

  /* ---------- projectiles: slime, bubbles, snowballs, disco notes ---------- */
  const shots = [];
  function shoot(x, z, dx, dz, spd, kind, from) {
    const m = new THREE.Mesh(kind === 'note' ? S.noteGeo : S.blob, S['shot_' + kind] || S.shot_glob);
    const rr = kind === 'bubble' ? 0.38 : kind === 'note' ? 0.3 : 0.28;
    m.scale.setScalar(kind === 'note' ? 1 : rr); m.position.set(x, 0.6, z); scene.add(m);
    shots.push({ x, z, vx: dx * spd, vz: dz * spd, r: rr, life: 6, m, kind, from });
  }
  function freeShot(s) { scene.remove(s.m); const i = shots.indexOf(s); if (i >= 0) shots.splice(i, 1); }
  function updProj(dt) {
    for (const s of shots.slice()) {
      s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt;
      s.m.position.set(s.x, 0.6 + Math.sin(s.life * 8) * (s.kind === 'bubble' ? 0.12 : 0.04), s.z); s.m.rotation.y += dt * 5;
      const pop = () => { burst(s.x, 0.6, s.z, 6, s.kind === 'glob' ? ['#2fc4c4', '#bff7f4'] : s.kind === 'note' ? ['#3ff6ff', '#ffffff'] : ['#ffffff', '#bfe8ff'], 3, 0.9, 0.35, 3); freeShot(s); };
      if (s.life <= 0 || env.sdf(s.x, s.z) > -0.3 || env.rocks.some(q => Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.r * 0.5)) { pop(); continue; }
      if (distP(s.x, s.z) < s.r + 0.42) { hurt(s.x - s.vx, s.z - s.vz); pop(); continue; }
      if (s.from && s.from !== boss) {
        for (const e of enemies) if (e !== s.from && e.g.parent && !e.ghost && Math.hypot(e.x - s.x, e.z - s.z) < e.r + s.r) { hitFoe(e, 'OOPS!', s.x, s.z); pop(); break; }
      }
    }
  }

  /* ---------- expanding shockwaves: dash through them ---------- */
  const pulses = [];
  function addPulse(x, z, max, spd, color, golem) {
    const m = new THREE.Mesh(S.thinRing, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    const m2 = new THREE.Mesh(S.thinRing, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, 0.25, z); m2.position.set(x, 0.32, z); scene.add(m, m2);
    pulses.push({ x, z, rad: 0.5, max, spd, m, m2, hitP: false, hitE: new Set(), golem: !!golem });
  }
  function freePulse(u) { scene.remove(u.m, u.m2); u.m.material.dispose(); u.m2.material.dispose(); pulses.splice(pulses.indexOf(u), 1); }
  function updPulses(dt) {
    for (const u of pulses.slice()) {
      u.rad += u.spd * dt;
      if (u.rad >= u.max) { freePulse(u); continue; }
      u.m.scale.setScalar(u.rad); u.m2.scale.setScalar(u.rad * 0.985); u.m.material.opacity = 0.9 * (1 - u.rad / u.max) + 0.1;
      const d = distP(u.x, u.z);
      if (!u.hitP && Math.abs(d - u.rad) < 0.45) { if (player.dashT > 0 || (u.golem && player.dodgeT > 0)) { if (!u.dodged) { u.dodged = true; cb.float('DODGED!', player.pos.x, 2.4, player.pos.z, 'gold'); if (u.golem) player.dashCd = Math.min(player.dashCd, 0.15); /* a clean dodge recharges the dash, so the second ring can be dodged too */ } } else if (player.invuln <= 0) { u.hitP = true; hurt(u.x, u.z); } }
      for (const e of enemies.slice()) if (e.g.parent && !u.hitE.has(e) && !e.ghost && Math.abs(Math.hypot(e.x - u.x, e.z - u.z) - u.rad) < 0.4 + e.r * 0.5) { u.hitE.add(e); hitFoe(e, 'BLASTED!', u.x, u.z); }
    }
  }

  /* ---------- hazards: puddles, bombs, spikes ---------- */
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

  /* falling things: bombs, coconuts, crystals, icicles, mirror balls, and the snow king's snowballs */
  function bombMesh(skin) {
    const b = new THREE.Group();
    if (skin === 'coconut') {
      const c = new THREE.Mesh(S.blob, S.coconutM); c.scale.set(0.5, 0.55, 0.5); b.add(c);
      for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(S.sph, S.dark); d.scale.setScalar(0.07); d.position.set((i - 1) * 0.14, 0.42, 0.25 - Math.abs(i - 1) * 0.06); b.add(d); }
    } else if (skin === 'crystal') {
      const c = new THREE.Mesh(S.octa, S.crystalM); c.scale.set(0.42, 0.85, 0.42); b.add(c);
    } else if (skin === 'icicle') {
      const c = new THREE.Mesh(S.cone, S.iceM); c.scale.set(0.35, 1.3, 0.35); c.rotation.x = PI; b.add(c);
    } else if (skin === 'mirror') {
      const c = new THREE.Mesh(S.mirrorGeo, S.mirrorM); c.scale.setScalar(0.5); b.add(c);
    } else if (skin === 'snowball') {
      const c = new THREE.Mesh(S.blob, S.snowM); c.scale.setScalar(0.65); b.add(c);
    } else {
      const body = new THREE.Mesh(S.blob, S.bombM); body.scale.setScalar(0.5); b.add(body);
      const fz = new THREE.Mesh(S.box, S.fuseM); fz.scale.set(0.08, 0.28, 0.08); fz.position.y = 0.6; b.add(fz);
    }
    const ol = new THREE.Mesh(S.blob, GD.OUTLINE); ol.scale.setScalar(0.54); if (skin === 'bomb' || skin === 'coconut') b.add(ol);
    return b;
  }
  function addBomb(x, z, skin, rad) {
    const R0 = rad || 1.8, w = warnDisc(x, z, R0, 0xff3355), b = bombMesh(skin || world.bomb);
    b.position.set(x, 30, z); scene.add(b);
    bombs.push({ x, z, t: 1.6, w, b, rad: R0, skin: skin || world.bomb }); sfx('warn');
  }
  function freeBomb(b) { freeWarn(b.w); scene.remove(b.b); bombs.splice(bombs.indexOf(b), 1); }
  function updBombs(dt) {
    for (const b of bombs.slice()) {
      b.t -= dt; const u = 1 - b.t / 1.6;
      b.w.f.scale.setScalar(Math.min(1, u)); b.w.rm.opacity = 0.55 + 0.45 * Math.sin(u * 28);
      b.b.position.y = b.t < 0.55 ? 0.5 + (b.t / 0.55) * 14 : 30; b.b.rotation.x += dt * 5;
      if (b.t < 0.55 && Math.random() < 0.6 && b.skin === 'bomb') burst(b.x, b.b.position.y + 0.7, b.z, 1, ['#ffd23f', '#ff8a3d'], 1, 0.8, 0.25, 0);
      if (b.t <= 0) { const x = b.x, z = b.z, skin = b.skin, rad = b.rad; freeBomb(b); explode(x, z, rad, false, skin); }
    }
  }
  const BOOM_COLORS = {
    bomb: [['#ff8a3d', '#ffd23f', '#ff3355', '#ffffff'], ['#3b2a4a', '#6b5a7a']], coconut: [['#ffffff', '#fff3d6', '#8a5a3a', '#c98a55'], ['#6b4128', '#8a5a3a']],
    crystal: [['#ff5fd2', '#ffffff', '#a77bff', '#4ff0e0'], ['#a77bff', '#ff5fd2']], icicle: [['#ffffff', '#bfe8ff', '#7fd8ff'], ['#ffffff', '#dff4ff']],
    mirror: [['#ffffff', '#ff3fd0', '#3fe8ff', '#ffd23f'], ['#b8b8d8', '#ffffff']], snowball: [['#ffffff', '#eef8ff', '#cfeaff'], ['#ffffff', '#dff4ff']]
  };
  function explode(x, z, rad, fromFoe, skin) {
    const C = BOOM_COLORS[skin || (fromFoe ? 'bomb' : world.bomb)] || BOOM_COLORS.bomb;
    burst(x, 0.5, z, 30, C[0], 9, 1.6, 0.6, 10, 4);
    burst(x, 0.3, z, 10, C[1], 5, 2, 0.8, 4, 2);
    ring(x, z, 0.4, rad + 0.5, 0.35, skin === 'icicle' || skin === 'snowball' ? '#bfe8ff' : '#ffb84f');
    addShake(0.45 * clamp(1 - distP(x, z) / 14, 0.25, 1)); sfx('boom');
    if (distP(x, z) < rad + 0.35) hurt(x, z);
    for (const e of enemies.slice()) if (e.g.parent && !e.ghost && Math.hypot(e.x - x, e.z - z) < rad + e.r) hitFoe(e, 'BOOM!', x, z);
    if (boss && boss.alive && boss.y < 1.5 && Math.hypot(boss.x - x, boss.z - z) < rad + boss.r) bossHit(1, 'BOOM!');
  }

  function addSpikes(x, z) {
    const w = warnDisc(x, z, 1.25, 0xff5a2e), g = new THREE.Group(); g.position.set(x, -0.95, z);
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * TAU, d = i === 6 ? 0 : 0.65;
      const c = new THREE.Mesh(S.cone, wmat.spike); c.scale.set(0.2, 0.85, 0.2); c.position.set(Math.cos(a) * d, 0.42, Math.sin(a) * d); g.add(c);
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
          for (const e of enemies.slice()) if (e.g.parent && !e.ghost && Math.hypot(e.x - s.x, e.z - s.z) < 1.1 + e.r * 0.5) hitFoe(e, 'SPIKED!', s.x, s.z);
        }
      } else if (s.t < 2.9) s.g.position.y = -(s.t - 2.6) * 3.2;
      else freeSpikes(s);
    }
  }

  /* ---------- world hazards ---------- */
  const wmat = {};
  const sweepers = [], lasers = [], waves = [], rollers = [], ice = [];
  let tileEv = null, tileMap = null;
  /* built once per world */
  function initHazards() {
    wmat.spike = new THREE.MeshStandardMaterial({ color: world.spikes, flatShading: true, roughness: 0.3, metalness: 0.2 }); worldMats.push(wmat.spike);
    sweepers.length = 0; lasers.length = 0;
    if (world.hazards.sweepers !== undefined) {
      [[-6, -3, 1], [6, 3, -1]].forEach(([x, z, dir], i) => {
        const std = c => { const m = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.5 }); worldMats.push(m); return m; };
        const g = new THREE.Group(); g.position.set(x, 0, z); env.group.add(g);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.0, 8), std(0x8a63ff)); post.position.y = 0.5; withOutline(post, 1.08); g.add(post);
        const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), S.goldM); cap.position.y = 1.1; g.add(cap);
        const bar = new THREE.Group(); bar.position.y = -1; g.add(bar);
        const L = 4.3, n = 12, pink = std(0xff4fa3), wht = std(0xffffff);
        for (let k = 0; k < n; k++) { const s = new THREE.Mesh(S.box, k % 2 ? wht : pink); s.scale.set(2 * L / n, 0.32, 0.32); s.position.x = -L + (k + 0.5) * (2 * L / n); bar.add(s); }
        const ob = new THREE.Mesh(S.box, GD.OUTLINE); ob.scale.set(2 * L + 0.1, 0.4, 0.4); bar.add(ob);
        for (const s of [-1, 1]) { const e = new THREE.Mesh(S.sph, pink); e.scale.setScalar(0.27); e.position.x = s * L; bar.add(e); }
        g.position.y = -1.2;
        sweepers.push({ x, z, x0: x, z0: z, g, bar, ang: Math.random() * TAU, dir, L, rise: 0, state: 'down', t: i * 5 });
      });
    }
    if (env.pylons.length) {
      env.pylons.forEach(([a, b]) => {
        const L = Math.hypot(b.x - a.x, b.z - a.z);
        const mk = (c, o, w) => { const m = new THREE.Mesh(S.box, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.scale.set(w, w, L); m.position.set((a.x + b.x) / 2, 1.05, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.visible = false; env.group.add(m); worldMats.push(m.material); return m; };
        lasers.push({ a, b, beam: mk(0x4ff0e0, 0.9, 0.16), glow: mk(0xffffff, 0.5, 0.06), halo: mk(0x4ff0e0, 0.25, 0.5), state: 'off', t: rand(1, 4) });
      });
    }
    if (env.tileOverride) { tileMap = new Map(); env.tiles.cells.forEach(([x, z], i) => tileMap.set(x + ',' + z, i)); } else tileMap = null;
  }
  /* things that live only for one round */
  function clearHazards() {
    waves.slice().forEach(freeWave); rollers.slice().forEach(freeRoller); ice.slice().forEach(freeIce);
    shots.slice().forEach(freeShot); pulses.slice().forEach(freePulse);
    if (tileEv) { if (env && env.tileOverride) env.tileOverride.fill(null); tileEv = null; }
    for (const s of sweepers) { if (s.w) { freeWarn(s.w); s.w = null; } s.state = 'down'; s.rise = 0; s.t = sweepers.indexOf(s) * 5; s.x = s.x0; s.z = s.z0; s.g.position.set(s.x, -1.2, s.z); s.announced = false; }
    for (const l of lasers) { l.state = 'off'; l.t = rand(1, 4); l.beam.visible = l.glow.visible = l.halo.visible = false; }
  }
  function startHazards() {
    if (world.hazards.ice !== undefined) for (let i = 0; i < 5; i++) { const s = randIn(2.4); addIce(s.x, s.z, rand(1.7, 2.6), Infinity); }
  }
  const hazOn = k => r && !r.isBoss && world.hazards[k] !== undefined && r.t >= world.hazards[k];

  /* Meadow sweepers: they rise, spin for a while, sink, then come up somewhere else */
  function updSweepers(dt, active) {
    const p = player.pos;
    sweepers.forEach((s, i) => {
      const allowed = active && hazOn('sweepers');
      if (!allowed) { s.state = 'down'; if (s.w) { freeWarn(s.w); s.w = null; } }
      else {
        s.t -= dt;
        if (s.state === 'down' && s.rise <= 0 && s.t <= 0) {
          /* pick a new spot away from her and the other sweeper */
          const other = sweepers[1 - i];
          let spot = null;
          for (let k = 0; k < 24 && !spot; k++) {
            const c = randIn(s.L - 0.4);
            if (distP(c.x, c.z) > s.L + 1.2 && (!other || other.state === 'down' || Math.hypot(c.x - other.x, c.z - other.z) > 2 * s.L + 0.6) && env.rocks.every(q => Math.hypot(q.x - c.x, q.z - c.z) > 1.6)) spot = c;
          }
          if (spot) {
            s.x = spot.x; s.z = spot.z; s.g.position.set(s.x, -1.2, s.z);
            s.w = warnDisc(s.x, s.z, s.L, 0xff4fa3); s.state = 'warn'; s.t = 1.4; sfx('warn');
            if (!r.sweepSeen) { r.sweepSeen = true; cb.banner('Watch the sweepers!'); }
          } else s.t = 1;
        } else if (s.state === 'warn') {
          if (s.w) s.w.rm.opacity = 0.4 + 0.5 * Math.abs(Math.sin(s.t * 12));
          if (s.t <= 0) { if (s.w) { freeWarn(s.w); s.w = null; } s.state = 'up'; s.t = rand(7, 12); }
        } else if (s.state === 'up' && s.t <= 0) { s.state = 'down'; s.t = rand(5, 9); }
      }
      s.rise = clamp(s.rise + dt * (s.state === 'up' ? 1 : -1.5), 0, 1);
      s.g.position.y = -1.2 + 1.2 * Math.min(1, s.rise * 1.5);
      s.bar.position.y = -1 + 1.55 * s.rise;
      if (!active || s.rise <= 0) return;
      const w = (1.0 + Math.min(1.1, (r.t - 20) * 0.01)) * s.dir * r.speedMul;
      s.ang += w * dt; s.bar.rotation.y = s.ang;
      if (s.rise < 0.85) return;
      const cx = Math.cos(s.ang), cz = -Math.sin(s.ang);
      const sd = (px, pz) => { const dx = px - s.x, dz = pz - s.z, pr = clamp(dx * cx + dz * cz, -s.L, s.L); return Math.hypot(dx - cx * pr, dz - cz * pr); };
      if (sd(p.x, p.z) < 0.55) hurt(s.x, s.z);
      for (const e of enemies.slice()) if (e.g.parent && !e.ghost && sd(e.x, e.z) < e.r + 0.18) hitFoe(e, 'SWEPT!', s.x, s.z);
    });
  }

  /* Coral Cove waves: a wall of water rolls across the beach, with one gap to slip through */
  function addWave() {
    const a = rand(0, TAU), dx = Math.sin(a), dz = Math.cos(a), px = dz, pz = -dx;
    let lo = 0; for (let i = 0; i < 24; i++) { const u = i / 24 * TAU, x = Math.cos(u) * env.ext, z = Math.sin(u) * env.ext; lo = Math.max(lo, Math.abs(x * dx + z * dz), Math.abs(x * px + z * pz)); }
    const span = lo + 2, gap = rand(-span * 0.45, span * 0.45), gw = 3.4;
    const g = new THREE.Group(); g.rotation.y = Math.atan2(dx, dz);
    const segs = [[-span - 2, gap - gw / 2], [gap + gw / 2, span + 2]];
    for (const [s0, s1] of segs) {
      if (s1 - s0 < 0.2) continue;
      const w = new THREE.Mesh(S.box, S.waterM); w.scale.set(s1 - s0, 1.0, 1.3); w.position.set((s0 + s1) / 2, 0.5, 0); g.add(w);
      const f = new THREE.Mesh(S.box, S.foamM); f.scale.set(s1 - s0, 0.3, 0.6); f.position.set((s0 + s1) / 2, 1.05, 0.25); g.add(f);
    }
    /* arrows on the floor show where it comes from and where the gap is */
    const warn = new THREE.Group(); warn.rotation.y = g.rotation.y;
    const band = new THREE.Mesh(S.box, new THREE.MeshBasicMaterial({ color: 0x3fd8ff, transparent: true, opacity: 0.35, depthWrite: false })); band.scale.set(span * 2, 0.02, 1.6); band.position.set(0, 0.07, -span + 1); warn.add(band);
    const gapM = new THREE.Mesh(S.box, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false })); gapM.scale.set(gw, 0.03, 1.6); gapM.position.set(gap, 0.08, -span + 1); warn.add(gapM);
    scene.add(warn);
    g.visible = false; scene.add(g);
    waves.push({ g, warn, dx, dz, px, pz, pos: -span - 1, end: span + 1, gap, gw, t: 1.7, hitE: new Set(), mats: [band.material, gapM.material] });
    sfx('warn'); if (!r.waveSeen) { r.waveSeen = true; cb.banner('WAVE! Find the gap!'); }
  }
  function freeWave(w) { scene.remove(w.g, w.warn); w.mats.forEach(m => m.dispose()); waves.splice(waves.indexOf(w), 1); }
  function updWaves(dt) {
    for (const w of waves.slice()) {
      if (w.t > 0) {
        w.t -= dt; w.mats[0].opacity = 0.2 + 0.25 * Math.abs(Math.sin(w.t * 10));
        if (w.t <= 0) { w.g.visible = true; sfx('whoosh'); }
        continue;
      }
      w.warn.visible = false;
      w.pos += 7.5 * r.speedMul * dt;
      w.g.position.set(w.dx * w.pos, Math.sin(w.pos) * 0.05, w.dz * w.pos);
      if (Math.random() < 0.5) { const l = rand(-10, 10); burst(w.dx * w.pos + w.px * l, 1.1, w.dz * w.pos + w.pz * l, 2, ['#ffffff', '#bff7ff'], 2, 1.2, 0.5, 6, 2); }
      const inBand = (x, z, rad) => { const s = x * w.dx + z * w.dz, l = x * w.px + z * w.pz; return Math.abs(s - w.pos) < 0.65 + rad && Math.abs(l - w.gap) > w.gw / 2 - rad * 0.3; };
      if (inBand(player.pos.x, player.pos.z, 0.42)) { hurt(player.pos.x - w.dx, player.pos.z - w.dz); if (player.dashT <= 0) { player.vel.x += w.dx * 8; player.vel.z += w.dz * 8; } }
      for (const e of enemies.slice()) if (e.g.parent && !e.ghost && !w.hitE.has(e) && inBand(e.x, e.z, e.r)) { w.hitE.add(e); hitFoe(e, 'SPLASH!', e.x - w.dx, e.z - w.dz); }
      if (w.pos > w.end) freeWave(w);
    }
  }

  /* Glitter Grotto laser gates: off, flicker as a warning, on */
  function updLasers(dt) {
    const on = hazOn('lasers');
    let live = lasers.filter(l => l.state !== 'off').length;
    for (const l of lasers) {
      if (!on) { if (l.state !== 'off') { l.state = 'off'; l.beam.visible = l.glow.visible = l.halo.visible = false; } continue; }
      l.t -= dt;
      if (l.state === 'off' && l.t <= 0) {
        if (live >= 2) { l.t = 1; continue; }
        l.state = 'warn'; l.t = 1.1; live++; sfx('warn');
        if (!r.laserSeen) { r.laserSeen = true; cb.banner('Laser gates! Watch the flicker!'); }
      } else if (l.state === 'warn') {
        l.halo.visible = true; l.halo.material.opacity = 0.15 + 0.25 * Math.abs(Math.sin(l.t * 18)); l.glow.visible = Math.sin(l.t * 30) > 0; l.beam.visible = false;
        if (l.t <= 0) { l.state = 'on'; l.t = rand(2.2, 3.6); l.beam.visible = l.glow.visible = true; l.halo.material.opacity = 0.3; sfx('dash'); }
      } else if (l.state === 'on') {
        l.halo.material.opacity = 0.25 + 0.1 * Math.sin(r.t * 30);
        const segD = (x, z) => { const ax = l.b.x - l.a.x, az = l.b.z - l.a.z, L2 = ax * ax + az * az, u = clamp(((x - l.a.x) * ax + (z - l.a.z) * az) / L2, 0, 1); return Math.hypot(x - l.a.x - ax * u, z - l.a.z - az * u); };
        if (segD(player.pos.x, player.pos.z) < 0.45) hurt(player.pos.x - (l.b.z - l.a.z) * 0.01, player.pos.z + (l.b.x - l.a.x) * 0.01);
        for (const e of enemies.slice()) if (e.g.parent && !e.ghost && segD(e.x, e.z) < e.r * 0.8 + 0.15) hitFoe(e, 'ZAPPED!', e.x, e.z);
        if (Math.random() < 0.3) { const u = Math.random(); burst(l.a.x + (l.b.x - l.a.x) * u, 1.05, l.a.z + (l.b.z - l.a.z) * u, 1, ['#4ff0e0', '#ffffff'], 1.5, 1, 0.3, 0); }
        if (l.t <= 0) { l.state = 'off'; l.t = rand(2.5, 5); l.beam.visible = l.glow.visible = l.halo.visible = false; }
      }
    }
  }

  /* Frosty Peaks ice: slippery patches */
  function addIce(x, z, rad, life) {
    const m = new THREE.Mesh(S.circle, S.icePatchM); m.scale.set(rad, 1, rad * rand(0.7, 1)); m.rotation.y = rand(0, TAU); m.position.set(x, 0.04, z); scene.add(m);
    const sh = new THREE.Mesh(S.circle, S.iceShineM); sh.scale.set(rad * 0.4, 1, rad * 0.15); sh.rotation.y = 0.6; sh.position.set(x - rad * 0.25, 0.045, z - rad * 0.2); scene.add(sh);
    ice.push({ x, z, r: rad, m, sh, life });
  }
  function freeIce(k) { scene.remove(k.m, k.sh); ice.splice(ice.indexOf(k), 1); }
  function onIce(x, z) { for (const k of ice) if (Math.hypot(x - k.x, z - k.z) < k.r * 0.9) return true; return false; }
  function updIce(dt) { for (const k of ice.slice()) { if (k.life !== Infinity) { k.life -= dt; k.m.material = k.life < 1 && Math.floor(k.life * 8) % 2 ? S.iceShineM : S.icePatchM; if (k.life <= 0) freeIce(k); } } }

  /* Frosty Peaks avalanche: a giant snowball rolls around the ring */
  function addRoller() {
    const s = world.shape, rad = rand(s.hole + 1.6, s.r - 1.8), dir = Math.random() < 0.5 ? 1 : -1;
    const a0 = Math.atan2(player.pos.x, player.pos.z) - dir * rand(1.6, 2.4);
    const warn = new THREE.Mesh(S.thinRing, new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    warn.scale.setScalar(rad); warn.position.y = 0.08; scene.add(warn);
    const warn2 = new THREE.Mesh(S.thinRing, warn.material); warn2.scale.setScalar(rad * 0.94); warn2.position.y = 0.08; scene.add(warn2);
    const ball = new THREE.Mesh(S.blob, S.snowM); ball.scale.setScalar(1.05); ball.visible = false; scene.add(ball);
    const ol = new THREE.Mesh(S.blob, GD.OUTLINE); ol.scale.setScalar(1.06); ball.add(ol);
    rollers.push({ rad, dir, a: a0, trav: 0, warn, warn2, ball, t: 1.5, hitE: new Set() });
    sfx('warn'); if (!r.rollSeen) { r.rollSeen = true; cb.banner('AVALANCHE!'); }
  }
  function freeRoller(o) { scene.remove(o.warn, o.warn2, o.ball); o.warn.material.dispose(); rollers.splice(rollers.indexOf(o), 1); }
  function updRollers(dt) {
    for (const o of rollers.slice()) {
      if (o.t > 0) { o.t -= dt; o.warn.material.opacity = 0.25 + 0.4 * Math.abs(Math.sin(o.t * 10)); if (o.t <= 0) { o.ball.visible = true; o.warn.visible = o.warn2.visible = false; sfx('whoosh'); } continue; }
      const w = 8.5 * r.speedMul / o.rad;
      o.a += o.dir * w * dt; o.trav += w * dt;
      const x = Math.sin(o.a) * o.rad, z = Math.cos(o.a) * o.rad;
      o.ball.position.set(x, 1.05, z); o.ball.rotation.x += dt * 8; o.ball.rotation.y = o.a;
      if (Math.random() < 0.6) burst(x, 0.2, z, 1, ['#ffffff', '#e4f4ff'], 2, 1.4, 0.5, 2, 1.5);
      if (distP(x, z) < 1.45) hurt(x, z);
      for (const e of enemies.slice()) if (e.g.parent && !e.ghost && !o.hitE.has(e) && Math.hypot(e.x - x, e.z - z) < 1.05 + e.r) { o.hitE.add(e); hitFoe(e, 'SQUASHED!', x, z); }
      if (o.trav > PI * 1.5) { burst(x, 1, z, 26, ['#ffffff', '#dff4ff', '#bfe8ff'], 7, 1.6, 0.7, 8, 3); sfx('boom'); freeRoller(o); }
    }
  }

  /* Neon Rooftop disco tiles: a pattern flashes, then zaps */
  const TPAT = {
    rows: (x, z, k) => ((z + 100) % 3) === k % 3,
    cols: (x, z, k) => ((x + 100) % 3) === k % 3,
    checker: (x, z, k) => ((x + z + 100) & 1) === (k & 1),
    rings: (x, z, k) => Math.floor(Math.hypot(x, z) / 2) % 2 === (k & 1),
    quarter: (x, z, k) => (k & 1 ? x > 0 : x < 0) && (k & 2 ? z > 0 : z < 0),
    cross: (x, z) => Math.abs(x) <= 1 || Math.abs(z) <= 1 || Math.abs(Math.abs(x) - Math.abs(z)) <= 0
  };
  const TWARN = new THREE.Color('#ff1a4a'), TWARN2 = new THREE.Color('#ffe0ea'), TZAP = new THREE.Color('#9ffcff');
  function updTiles(dt) {
    if (!tileMap) return;
    if (!tileEv) {
      if (!hazOn('tiles')) return;
      r.tileT = (r.tileT || 3) - dt;
      if (r.tileT > 0) return;
      const keys = Object.keys(TPAT), name = pick(keys), k = Math.floor(Math.random() * 4);
      const set = new Set(); env.tiles.cells.forEach(([x, z], i) => { if (TPAT[name](x, z, k)) set.add(i); });
      tileEv = { set, state: 'warn', t: 1.35, hitE: new Set() };
      sfx('warn'); if (!r.tileSeen) { r.tileSeen = true; cb.banner('Floor zap! Step off the red tiles!'); }
      return;
    }
    tileEv.t -= dt;
    const ov = env.tileOverride;
    if (tileEv.state === 'warn') {
      const c = Math.sin(tileEv.t * 22) > 0 ? TWARN : TWARN2;
      tileEv.set.forEach(i => { ov[i] = c; });
      if (tileEv.t <= 0) { tileEv.state = 'zap'; tileEv.t = 0.55; sfx('blast'); addShake(0.2); }
    } else {
      tileEv.set.forEach(i => { ov[i] = TZAP; });
      const ti = tileMap.get(Math.round(player.pos.x) + ',' + Math.round(player.pos.z));
      if (ti !== undefined && tileEv.set.has(ti)) hurt(player.pos.x + rand(-0.1, 0.1), player.pos.z + 0.3);
      for (const e of enemies.slice()) {
        if (!e.g.parent || e.ghost || tileEv.hitE.has(e) || (e.hy || 0) > 0.5) continue;
        const i = tileMap.get(Math.round(e.x) + ',' + Math.round(e.z));
        if (i !== undefined && tileEv.set.has(i)) { tileEv.hitE.add(e); hitFoe(e, 'ZAPPED!', e.x, e.z + 0.5); }
      }
      if (Math.random() < 0.5) { const arr = [...tileEv.set], c = env.tiles.cells[arr[Math.floor(Math.random() * arr.length)]]; if (c) burst(c[0], 0.3, c[1], 2, ['#9ffcff', '#ffffff'], 2, 1, 0.3, 4, 2); }
      if (tileEv.t <= 0) { ov.fill(null); tileEv = null; r.tileT = Math.max(3, rand(5, 7.5) - r.t * 0.015); }
    }
  }

  function updHazardTimers(dt) {
    r.baseSpeed = 1 + Math.min(0.6, r.t / 200);
    r.speedMul = r.baseSpeed * world.speed * (r.event === 'speed' ? 1.35 : 1);
    r.bombT -= dt;
    if (r.bombT <= 0) {
      if (r.isBoss) {
        r.bombT = boss && boss.phase2 ? 2.6 : 3.2;
        const near = boss && boss.alive && boss.y < 1 && Math.random() < 0.5 ? boss : player.pos;
        const s = freeSpot(near.x, near.z, 0, 2.5); addBomb(s.x, s.z);
      } else {
        r.bombT = r.event === 'bombs' ? 0.35 : Math.max(1.6, 5.5 - r.t * 0.035) + (world.index >= 3 ? 1 : 0);
        const roll = Math.random();
        let s;
        if (roll < 0.3 && enemies.length) { const e = pick(enemies); s = { x: e.x, z: e.z }; if (!open(s.x, s.z, 1)) s = freeSpot(s.x, s.z, 0, 2); }
        else if (roll < 0.8) s = freeSpot(player.pos.x, player.pos.z, 0, 3.5);
        else s = randIn(1.5);
        addBomb(s.x, s.z);
      }
    }
    if (hazOn('spikes')) {
      r.spikeT -= dt;
      if (r.spikeT <= 0) { r.spikeT = Math.max(2.5, 7 - (r.t - world.hazards.spikes) * 0.04); const s = freeSpot(player.pos.x, player.pos.z, 0, 3); addSpikes(s.x, s.z); }
    }
    if (hazOn('waves')) { r.waveT = (r.waveT === undefined ? 0 : r.waveT) - dt; if (r.waveT <= 0 && !waves.length) { r.waveT = Math.max(5, rand(9, 13) - r.t * 0.02); addWave(); } }
    if (hazOn('avalanche')) { r.avT = (r.avT === undefined ? 0 : r.avT) - dt; if (r.avT <= 0 && rollers.length < 2) { r.avT = Math.max(4.5, rand(7, 10) - r.t * 0.02); addRoller(); } }
    if (hazOn('pulses')) {
      r.pulseT = (r.pulseT === undefined ? 2 : r.pulseT) - dt;
      if (r.pulseT <= 0 && env.speakers.length) {
        r.pulseT = Math.max(4.5, rand(7, 10) - r.t * 0.02);
        const sp = pick(env.speakers); sp.pump = 1; addPulse(sp.x, sp.z, env.ext * 2.6, 7.5, '#ff3fd0'); sfx('boom');
        if (!r.pulseSeen) { r.pulseSeen = true; cb.banner('Speaker wave! DASH through it!'); }
      }
    }
  }

  /* ---------- pickups ---------- */
  function spawnPickup(type, x, z, pop) {
    let mesh;
    if (type === 'gem') mesh = withOutline(new THREE.Mesh(S.gemGeo, S.gemM), 1.14);
    else if (type === 'coin') mesh = withOutline(new THREE.Mesh(S.coinGeo, S.coinM), 1.12);
    else { mesh = withOutline(new THREE.Mesh(S.heartGeo, S.heartM), 1.1); }
    const o = { x, z }; if (env) collide(o, 0.3);
    mesh.position.set(o.x, 0.6, o.z); scene.add(mesh);
    pickups.push({ type, mesh, sh: makeShadow(0.28), x: o.x, z: o.z, life: type === 'heart' ? 14 : 11, t: Math.random() * 6, mag: false, vy: pop ? 6 : 0, y: 0.6 });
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
  const RAIN = { bomb: 'BOMB RAIN!', coconut: 'COCONUT RAIN!', crystal: 'CRYSTAL RAIN!', icicle: 'ICICLE STORM!', mirror: 'DISCO BALL DROP!' };
  const EVENTS = { bombs: 1, coins: 'COIN FRENZY!', gems: 'GEM SHOWER!', speed: 'SPEED UP!' };
  function updEvents(dt) {
    if (r.isBoss) return;
    if (r.event) {
      if (r.t >= r.eventEnd) { r.event = null; r.eventT = rand(18, 26); }
      return;
    }
    r.eventT -= dt;
    if (r.eventT <= 0) {
      r.event = pick(Object.keys(EVENTS)); r.eventEnd = r.t + 7;
      cb.banner(r.event === 'bombs' ? RAIN[world.bomb] || RAIN.bomb : EVENTS[r.event]); sfx('banner');
    }
  }

  /* ================= bosses =================
     Every boss has attacks that leave it stunned (stars over its head): dash into it then.
     Bombs and other hazards that go off next to it hurt it too. */
  function bossBase(kind, inner, mat, rr, hp) {
    const GLOW = { jelly: [0.12, 0.04, 0.22, '#c07bff'], crab: [0.16, 0.04, 0.02, '#ff7a5c'], golem: [0.2, 0.1, 0.3, '#d98bff'], snowman: [0.06, 0.1, 0.16, '#7fd8ff'], disco: [0.42, 0.34, 0.7, '#7ff0ff'] }[kind];
    /* a soft glowing ring on the floor so the boss is easy to spot */
    const halo = new THREE.Mesh(S.ring, new THREE.MeshBasicMaterial({ color: GLOW[3], transparent: true, opacity: 0.75, depthWrite: false }));
    halo.scale.setScalar(rr * 1.35); halo.position.y = 0.07; scene.add(halo);
    return { kind, g: null, inner, mat, x: 0, z: -4, y: 16, r: rr, hp, max: hp, state: 'intro', st: 0, alive: true, shadow: makeShadow(rr * 1.05), halo, glow: GLOW, phase2: false, flash: 0, sx: 1, sy: 1, extra: [] };
  }
  function makeBoss(kind) {
    let b;
    if (kind === 'crab') b = makeCrab();
    else if (kind === 'golem') b = makeGolem();
    else if (kind === 'snowman') b = makeSnowman();
    else if (kind === 'disco') b = makeDisco();
    else {
      const { g, inner, mat } = blobMesh('#8f4dff');
      crown(inner, 0.92, 1);
      b = bossBase('jelly', inner, mat, 1.7, 10); b.g = g;
      inner.scale.setScalar(b.r); inner.position.y = b.r;
    }
    /* close enough to be on screen when the fight starts */
    if (world.shape.type === 'ring') { const d = (world.shape.hole + world.shape.r) / 2; b.x = Math.sin(1.0) * d; b.z = Math.cos(1.0) * d - 0.5; }
    else { b.x = 0; b.z = -1; }
    b.g.position.set(b.x, 16, b.z); scene.add(b.g);
    return b;
  }
  function makeCrab() {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const mat = new THREE.MeshStandardMaterial({ color: '#ff5a4a', flatShading: true, roughness: 0.5, emissive: 0x000000 });
    const body = new THREE.Mesh(S.blob, mat); body.scale.set(1.25, 0.72, 1); inner.add(body);
    const ol = new THREE.Mesh(S.blob, GD.OUTLINE); ol.scale.set(1.34, 0.79, 1.08); inner.add(ol);
    for (const s of [-1, 1]) {
      const stalk = new THREE.Mesh(S.box, mat); stalk.scale.set(0.12, 0.55, 0.12); stalk.position.set(s * 0.35, 0.85, 0.55); inner.add(stalk);
      const eye = new THREE.Mesh(S.sph, S.white); eye.scale.setScalar(0.22); eye.position.set(s * 0.35, 1.15, 0.6); inner.add(eye);
      const pu = new THREE.Mesh(S.sph, S.dark); pu.scale.setScalar(0.11); pu.position.set(s * 0.35, 1.15, 0.8); inner.add(pu);
      const brow = new THREE.Mesh(S.box, S.dark); brow.scale.set(0.3, 0.07, 0.07); brow.position.set(s * 0.35, 1.42, 0.72); brow.rotation.z = s * 0.45; inner.add(brow);
      const arm = new THREE.Group(); arm.position.set(s * 1.25, 0.1, 0.55); inner.add(arm);
      const a1 = new THREE.Mesh(S.box, mat); a1.scale.set(0.5, 0.22, 0.22); a1.position.x = s * 0.2; arm.add(a1);
      const claw = new THREE.Mesh(S.blob, mat); claw.scale.set(0.45, 0.32, 0.55); claw.position.set(s * 0.55, 0.05, 0.35); arm.add(claw);
      const pin = new THREE.Mesh(S.cone, mat); pin.scale.set(0.16, 0.5, 0.16); pin.position.set(s * 0.45, 0.12, 0.9); pin.rotation.x = PI / 2; arm.add(pin);
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(S.box, mat); l.scale.set(0.6, 0.1, 0.1); l.position.set(s * 1.1, -0.35, -0.3 + i * 0.3); l.rotation.z = s * -0.6; inner.add(l); }
    }
    const mouth = new THREE.Mesh(S.box, S.dark); mouth.scale.set(0.36, 0.06, 0.06); mouth.position.set(0, 0.05, 0.98); inner.add(mouth);
    /* a pirate hat */
    const hat = new THREE.Group(); hat.position.set(0, 0.62, 0.05); inner.add(hat);
    const brim = new THREE.Mesh(S.hatBrim, S.hatM); hat.add(brim);
    const top = new THREE.Mesh(S.sph, S.hatM); top.scale.set(0.45, 0.35, 0.4); top.position.y = 0.15; hat.add(top);
    const sk = new THREE.Mesh(S.sph, S.white); sk.scale.setScalar(0.09); sk.position.set(0, 0.22, 0.38); hat.add(sk);
    const band = new THREE.Mesh(S.box, S.goldM); band.scale.set(0.92, 0.06, 0.82); band.position.y = 0.04; hat.add(band);
    const b = bossBase('crab', inner, mat, 1.6, 12); b.g = g;
    inner.scale.setScalar(b.r); inner.position.y = b.r * 0.75;
    return b;
  }
  function makeGolem() {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const mat = new THREE.MeshStandardMaterial({ color: '#b48ce0', flatShading: true, roughness: 0.45, emissive: 0x000000 });
    const torso = new THREE.Mesh(S.dodeca, mat); torso.scale.set(1, 0.95, 0.85); inner.add(torso);
    const ol = new THREE.Mesh(S.dodeca, GD.OUTLINE); ol.scale.set(1.07, 1.02, 0.92); inner.add(ol);
    const head = new THREE.Mesh(S.dodeca, mat); head.scale.setScalar(0.48); head.position.set(0, 1.15, 0.15); inner.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(S.sph, S.eyeGlowM); e.scale.set(0.11, 0.08, 0.05); e.position.set(s * 0.17, 1.2, 0.58); inner.add(e); }
    for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(S.octa, S.crystalM); const a = (i - 3) * 0.4; c.scale.set(0.26, 0.7 + (i % 2) * 0.25, 0.26); c.position.set(Math.sin(a) * 0.7, 0.75 + Math.cos(a) * 0.25, -0.45); c.rotation.z = -a; inner.add(c); }
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 1.05, 0.45, 0); inner.add(arm);
      const up = new THREE.Mesh(S.box, mat); up.scale.set(0.42, 0.9, 0.42); up.position.y = -0.4; arm.add(up);
      const fist = new THREE.Mesh(S.dodeca, mat); fist.scale.setScalar(0.42); fist.position.y = -0.95; arm.add(fist);
      const gem = new THREE.Mesh(S.octa, S.crystalM); gem.scale.set(0.15, 0.3, 0.15); gem.position.set(0, -0.95, 0.38); arm.add(gem);
      arms.push(arm);
    }
    const b = bossBase('golem', inner, mat, 1.7, 12); b.g = g; b.arms = arms;
    inner.scale.setScalar(b.r); inner.position.y = b.r * 1.05;
    return b;
  }
  function makeSnowman() {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const mat = new THREE.MeshStandardMaterial({ color: '#eaf6ff', flatShading: true, roughness: 0.85, emissive: 0x000000 });
    [[0, -0.15, 1], [0, 0.95, 0.72], [0, 1.78, 0.52]].forEach(([x, y, s]) => {
      const m = new THREE.Mesh(S.blob, mat); m.scale.setScalar(s); m.position.set(x, y, 0); inner.add(m);
      const o = new THREE.Mesh(S.blob, GD.OUTLINE); o.scale.setScalar(s * 1.07); o.position.set(x, y, 0); inner.add(o);
    });
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(S.sph, S.dark); e.scale.setScalar(0.08); e.position.set(s * 0.18, 1.88, 0.45); inner.add(e);
      const br = new THREE.Mesh(S.box, S.dark); br.scale.set(0.2, 0.05, 0.05); br.position.set(s * 0.18, 2.02, 0.44); br.rotation.z = s * 0.4; inner.add(br);
      const arm = new THREE.Mesh(S.box, S.fuseM); arm.scale.set(1.0, 0.07, 0.07); arm.position.set(s * 1.1, 1.15, 0); arm.rotation.z = s * -0.5; inner.add(arm);
      for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(S.sph, S.dark); c.scale.setScalar(0.07); c.position.set(0, 0.75 + i * 0.25, 0.7 - Math.abs(i - 1) * 0.03); inner.add(c); }
    }
    const nose = new THREE.Mesh(S.cone, S.carrotM); nose.scale.set(0.09, 0.42, 0.09); nose.rotation.x = PI / 2; nose.position.set(0, 1.76, 0.68); inner.add(nose);
    const scarf = new THREE.Mesh(S.scarfGeo, S.scarfM); scarf.position.y = 1.4; inner.add(scarf);
    const tail = new THREE.Mesh(S.box, S.scarfM); tail.scale.set(0.2, 0.6, 0.08); tail.position.set(0.3, 1.1, 0.55); tail.rotation.z = 0.2; inner.add(tail);
    crown(inner, 2.22, 0.75);
    const b = bossBase('snowman', inner, mat, 1.25, 12); b.g = g;
    inner.scale.setScalar(b.r); inner.position.y = b.r * 1.05; b.r = 1.45;
    return b;
  }
  function makeDisco() {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const mat = new THREE.MeshStandardMaterial({ color: '#e8ecff', flatShading: true, roughness: 0.3, metalness: 0.3, emissive: 0x6a56b0, emissiveIntensity: 1 });
    const ball = new THREE.Mesh(S.mirrorGeo, mat); inner.add(ball);
    const ol = new THREE.Mesh(S.mirrorGeo, GD.OUTLINE); ol.scale.setScalar(1.06); inner.add(ol);
    const shades = new THREE.Group(); shades.position.set(0, 0.2, 0.86); inner.add(shades);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(S.box, S.shadesM); l.scale.set(0.56, 0.32, 0.1); l.position.x = s * 0.31; shades.add(l); }
    const br = new THREE.Mesh(S.box, S.shadesM); br.scale.set(0.2, 0.06, 0.06); shades.add(br);
    const smile = new THREE.Mesh(S.box, S.dark); smile.scale.set(0.3, 0.05, 0.05); smile.position.set(0, -0.3, 0.93); inner.add(smile);
    const ant = new THREE.Mesh(S.box, S.dark); ant.scale.set(0.06, 0.5, 0.06); ant.position.y = 1.15; inner.add(ant);
    const tip = new THREE.Mesh(S.sph, S.sparkM); tip.scale.setScalar(0.14); tip.position.y = 1.45; inner.add(tip);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(S.sph, S.goldM); h.scale.set(0.22, 0.22, 0.22); h.position.set(s * 1.15, -0.1, 0.1); inner.add(h); }
    const b = bossBase('disco', inner, mat, 1.5, 12); b.g = g; b.beams = [];
    inner.scale.setScalar(b.r); inner.position.y = b.r;
    return b;
  }
  function freeBoss() {
    if (!boss) return;
    scene.remove(boss.g); scene.remove(boss.shadow); boss.mat.dispose();
    if (boss.halo) { scene.remove(boss.halo); boss.halo.material.dispose(); }
    if (boss.w) freeWarn(boss.w);
    freeLine(boss); freeStars(boss);
    freeBeams(boss);
    boss = null;
  }
  function bossHit(n, label) {
    if (!boss || !boss.alive) return;
    boss.hp = Math.max(0, boss.hp - n); boss.flash = 0.25;
    r.score += 500 * n; cb.float(label, boss.x, 4.2, boss.z, 'trick'); cb.float('-' + n, boss.x, 3.4, boss.z, 'score');
    burst(boss.x, 1.6, boss.z, 24, [boss.mat.color.getStyle(), '#ffffff', '#ffd23f'], 7, 1.5, 0.7, 10, 3);
    sfx('hit'); addShake(0.35);
    if (!boss.phase2 && boss.hp <= boss.max / 2) { boss.phase2 = true; cb.banner(world.bossName.toUpperCase() + ' IS ANGRY!'); }
    if (boss.hp <= 0) {
      boss.alive = false; r.win = true; r.score += 5000;
      for (let i = 0; i < 4; i++) burst(boss.x + rand(-1, 1), 1.5, boss.z + rand(-1, 1), 30, CONFETTI.concat([boss.mat.color.getStyle()]), 10, 1.8, 1.2, 8, 4);
      ring(boss.x, boss.z, 0.5, 8, 0.7, '#ffd23f');
      boss.g.visible = false; boss.shadow.visible = false; if (boss.halo) boss.halo.visible = false;
      freeStars(boss); freeLine(boss); freeBeams(boss);
      if (boss.w) { freeWarn(boss.w); boss.w = null; }
      for (const e of enemies.slice()) killEnemy(e, 'blast');
      shots.slice().forEach(freeShot);
      startEnding(true);
    }
  }
  function stun(b, dur, y) { b.state = 'stunned'; b.st = 0; b.stunFor = dur; addStars(b, (y || 4.3), 4); }
  function landBoss(b, rad) {
    ring(b.x, b.z, 1, rad + 0.4, 0.4, '#ff4fa3'); ring(b.x, b.z, 0.5, rad - 0.6, 0.5, '#ffffff');
    burst(b.x, 0.3, b.z, 30, ['#e8d9c0', '#ffffff', b.mat.color.getStyle()], 8, 1.5, 0.6, 10, 2);
    addShake(0.75); sfx('boom');
    if (distP(b.x, b.z) < rad) hurt(b.x, b.z);
  }
  function freeBeams(b) { if (b && b.beams) { b.beams.forEach(m => { scene.remove(m); m.material.dispose(); }); b.beams = []; } }
  function updBoss(dt) {
    const b = boss; if (!b || !b.alive) return;
    b.st += dt;
    const p = player.pos, dx = p.x - b.x, dz = p.z - b.z, dist = Math.hypot(dx, dz) || 1, nx = dx / dist, nz = dz / dist;
    b.sx = 1; b.sy = 1;
    if (b.state === 'intro') {
      const u = Math.min(1, b.st / 1.0), top = b.kind === 'disco' ? 2.6 : 0; b.y = top + (16 - top) * (1 - u * u);
      if (u >= 1) {
        b.state = b.kind === 'jelly' ? 'chase' : b.kind === 'crab' ? 'scuttle' : b.kind === 'golem' ? 'walk' : b.kind === 'snowman' ? 'throw' : 'float';
        b.st = 0; addShake(0.6); sfx('boom'); ring(b.x, b.z, 1, 5, 0.5, b.mat.color.getStyle()); cb.banner(world.bossName.toUpperCase() + '!');
      }
    } else if (b.state === 'stunned') {
      b.sy = 0.78 + Math.sin(b.st * 10) * 0.04; b.sx = 1.18;
      if (b.stars) { b.stars.position.set(b.x, b.y + b.r * 2.3, b.z); b.stars.rotation.y += dt * 5; }
      if (b.st > (b.stunFor || 2.3) * (b.phase2 ? 0.8 : 1)) { freeStars(b); afterStun(b); }
    } else if (b.kind === 'jelly') updJelly(b, dt, nx, nz, dist);
    else if (b.kind === 'crab') updCrab(b, dt, nx, nz, dist);
    else if (b.kind === 'golem') updGolem(b, dt, nx, nz, dist);
    else if (b.kind === 'snowman') updSnowman(b, dt, nx, nz, dist);
    else updDisco(b, dt, nx, nz, dist);
    if (!b.alive) return;
    if (b.state !== 'leap' && b.state !== 'intro' && b.state !== 'charge') collide(b, b.r);
    b.flash -= dt; const f = b.flash > 0 ? 0.8 : 0;
    if (!(b.kind === 'crab' && b.state === 'aim')) b.mat.emissive.setRGB(b.glow[0] + f, b.glow[1] + f, b.glow[2] + f);
    b.g.position.set(b.x, b.y, b.z);
    const base = b.kind === 'snowman' ? 1.25 : b.r;
    b.inner.scale.set(base * b.sx, base * b.sy, base * b.sx);
    b.shadow.position.set(b.x, 0.05, b.z); b.shadow.scale.setScalar(b.r * 1.05 * Math.max(0.4, 1 - b.y / 10));
    b.halo.position.set(b.x, 0.07, b.z); b.halo.scale.setScalar(b.r * (1.3 + Math.sin(r.t * 4) * 0.06)); b.halo.material.opacity = 0.45 + 0.3 * Math.max(0, 1 - b.y / 6);
    if (b.state !== 'intro' && b.y < 1.2 && dist < b.r + 0.45) {
      if (b.state === 'stunned' && player.dashT > 0) {
        bossHit(1, 'HIT!'); player.dashT = 0; player.invuln = Math.max(player.invuln, 0.5);
        player.vel.set(-nx * 12, 0, -nz * 12);
      } else if (b.state !== 'stunned' && !(b.kind === 'golem' && b.state === 'walk' && b.st < 0.6)) hurt(b.x, b.z); /* the golem needs a moment to pull its fists out before it can hurt her */
      const push = (b.r + 0.45 - dist); if (push > 0) { player.pos.x += nx * push; player.pos.z += nz * push; }
    }
  }
  function afterStun(b) {
    b.st = 0;
    if (b.kind === 'jelly') b.state = 'chase';
    else if (b.kind === 'crab') { b.state = 'scuttle'; if (enemies.length < 5) for (let i = 0; i < 2; i++) queueSpawn(b.phase2 ? 'spitter' : 'bouncer', b); }
    else if (b.kind === 'golem') { b.state = 'walk'; if (enemies.length < 4) queueSpawn('splitter', b); }
    else if (b.kind === 'snowman') { b.state = 'throw'; if (enemies.length < 4) queueSpawn('roller', b); }
    else { b.state = 'rise'; }
  }
  /* King Jelly: chases, leaps at her, lands with a shockwave and is stunned */
  function updJelly(b, dt, nx, nz) {
    const p = player.pos;
    if (b.state === 'chase') {
      const sp = 2.4 * (b.phase2 ? 1.4 : 1);
      b.x += nx * sp * dt; b.z += nz * sp * dt; b.sy = 1 + Math.sin(b.st * 8) * 0.06; b.sx = 1 - Math.sin(b.st * 8) * 0.04; b.y = 0;
      b.g.rotation.y = Math.atan2(nx, nz);
      if (b.st > (b.phase2 ? 2.2 : 3.0)) {
        b.state = 'leap'; b.st = 0; b.fx = b.x; b.fz = b.z;
        const t = { x: p.x, z: p.z }; collide(t, b.r); b.tx = t.x; b.tz = t.z;
        b.w = warnDisc(b.tx, b.tz, 4.2, 0xff3355); sfx('warn');
      }
    } else if (b.state === 'leap') {
      const D = 1.15, u = Math.min(1, b.st / D);
      b.x = b.fx + (b.tx - b.fx) * u; b.z = b.fz + (b.tz - b.fz) * u; b.y = Math.sin(u * PI) * 6;
      b.sy = 1.15; b.sx = 0.92;
      b.w.f.scale.setScalar(u); b.w.rm.opacity = 0.5 + 0.5 * Math.sin(u * 30);
      if (u >= 1) {
        freeWarn(b.w); b.w = null; b.y = 0;
        landBoss(b, 4.5);
        if (enemies.length < 6) for (let i = 0; i < 2; i++) queueSpawn('bouncer', b);
        stun(b, 2.3);
      }
    }
  }
  /* Captain Clawdia: scuttles sideways, then charges in a straight line until she hits a wall (stunned).
     When angry she also blows rings of bubbles. */
  function updCrab(b, dt, nx, nz, dist) {
    b.y = 0;
    if (b.state === 'scuttle') {
      const side = Math.sin(b.st * 1.3) > 0 ? 1 : -1, sp = 3 * (b.phase2 ? 1.3 : 1);
      b.x += (nx * 0.55 - nz * side) * sp * dt; b.z += (nz * 0.55 + nx * side) * sp * dt;
      b.g.rotation.y = Math.atan2(nx, nz); b.sy = 1 + Math.abs(Math.sin(b.st * 14)) * 0.05;
      if (b.st > 2.4) {
        b.st = 0; b.bub = !b.bub;
        if (b.phase2 && b.bub) { b.state = 'puff'; }
        else { b.state = 'aim'; b.dir = { x: nx, z: nz }; makeLine(b); }
      }
    } else if (b.state === 'puff') {
      b.sx = b.sy = 1 + b.st * 0.2;
      if (b.st > 0.8) {
        const n = 14, off = rand(0, TAU);
        for (let i = 0; i < n; i++) { const a = off + i / n * TAU; shoot(b.x + Math.sin(a) * b.r, b.z + Math.cos(a) * b.r, Math.sin(a), Math.cos(a), 4.8, 'bubble', boss); }
        sfx('whoosh'); b.state = 'scuttle'; b.st = 0;
      }
    } else if (b.state === 'aim') {
      const u = b.st / 1.0;
      if (u < 0.6) { b.dir.x = nx; b.dir.z = nz; }
      b.g.rotation.y = Math.atan2(b.dir.x, b.dir.z); b.sx = 1 + u * 0.12; b.sy = 1 - u * 0.12;
      b.line.position.set(b.x, 0.08, b.z); b.line.rotation.y = Math.atan2(b.dir.x, b.dir.z); b.line.scale.set(2.6, 1, 26 * Math.min(1, u * 2)); b.line.material.opacity = 0.2 + 0.25 * u;
      b.mat.emissive.setRGB(0.5 * u, 0, 0);
      if (b.st >= 1.0) { b.state = 'charge'; b.st = 0; freeLine(b); sfx('whoosh'); }
    } else if (b.state === 'charge') {
      const sp = 15 * (b.phase2 ? 1.15 : 1); b.x += b.dir.x * sp * dt; b.z += b.dir.z * sp * dt; b.sx = 1.1; b.sy = 0.92;
      if (Math.random() < 0.6) burst(b.x, 0.3, b.z, 2, ['#f6d58e', '#ffffff'], 2, 1.4, 0.5, 2);
      for (const e of enemies.slice()) if (e.g.parent && !e.ghost && Math.hypot(e.x - b.x, e.z - b.z) < e.r + b.r) hitFoe(e, 'CRUSHED!', b.x, b.z);
      const hit = collide(b, b.r);
      if (hit || b.st > 2.2) {
        if (hit) { landBoss(b, 2.6); cb.float('BONK!', b.x, 3.6, b.z, 'trick'); stun(b, 2.6, 3.4); }
        else { b.state = 'scuttle'; b.st = 0; }
      }
    }
  }
  /* Crystal Golem: stomps toward her, raises both fists and slams: a shockwave ring she must dash through.
     The slam gets its fists stuck in the floor (stunned). */
  function updGolem(b, dt, nx, nz, dist) {
    b.y = 0;
    const arms = b.arms;
    if (b.state === 'walk') {
      const sp = 1.7 * (b.phase2 ? 1.3 : 1);
      const [mx, mz] = steer(b, nx, nz, dist); b.x += mx * sp * dt; b.z += mz * sp * dt; b.g.rotation.y = Math.atan2(nx, nz);
      b.sy = 1 + Math.abs(Math.sin(b.st * 4)) * 0.04;
      arms.forEach((a, i) => { a.rotation.x = Math.sin(b.st * 4 + i * PI) * 0.4; a.rotation.z = 0; });
      if (Math.floor(b.st * 2) !== Math.floor((b.st - dt) * 2)) addShake(0.12);
      if (b.phase2) { b.rain = (b.rain || 0) - dt; if (b.rain <= 0) { b.rain = 1.4; const s = freeSpot(player.pos.x, player.pos.z, 0, 3); addBomb(s.x, s.z, 'crystal'); } }
      if (b.st > (b.phase2 ? 2.6 : 3.2)) { b.state = 'raise'; b.st = 0; b.w = warnDisc(b.x, b.z, 3.2, 0xff3355); sfx('warn'); }
    } else if (b.state === 'raise') {
      const u = Math.min(1, b.st / 0.9);
      arms.forEach((a, i) => { a.rotation.x = -2.6 * u; a.rotation.z = (i ? -1 : 1) * 0.3 * u; });
      b.sy = 1 + u * 0.1; if (b.w) { b.w.f.scale.setScalar(u); b.w.rm.opacity = 0.5 + 0.5 * Math.sin(u * 30); }
      if (b.st >= 0.9) {
        if (b.w) { freeWarn(b.w); b.w = null; }
        arms.forEach(a => { a.rotation.x = 0.5; a.rotation.z = 0; });
        landBoss(b, 3.2); addPulse(b.x, b.z, env.ext * 2.4, 8, '#a77bff', true);
        b.state = 'slam'; b.st = 0; b.second = b.phase2;
        if (!r.slamSeen) { r.slamSeen = true; cb.banner('DASH through the shockwave!'); }
        else if (b.phase2 && !r.slam2Seen) { r.slam2Seen = true; cb.banner('Two shockwaves! DASH twice!'); }
      }
    } else if (b.state === 'slam') {
      b.sx = 1.12; b.sy = 0.85;
      if (b.second && b.st > 0.8) { b.second = false; addPulse(b.x, b.z, env.ext * 2.4, 8, '#ff5fd2', true); sfx('boom'); addShake(0.4); }
      if (b.st > (b.phase2 ? 0.95 : 0.7)) {
        stun(b, 2.4, 4.2);
        if (!r.golemHint) { r.golemHint = true; cb.banner('It\'s stuck! DASH into it!'); }
        /* the fists are stuck: a crystal heart pops out when she is low on hearts */
        if (r.hearts <= 3 && !pickups.some(k => k.type === 'heart')) { const s = freeSpot(player.pos.x, player.pos.z, 2, 4.5); spawnPickup('heart', s.x, s.z, true); }
      }
    }
  }
  /* King Blizzo: lobs snowballs, then spins into a blizzard that chases her and leaves ice behind.
     After spinning he gets dizzy (stunned). */
  function updSnowman(b, dt, nx, nz, dist) {
    b.y = 0;
    if (b.state === 'throw') {
      b.g.rotation.y = Math.atan2(nx, nz);
      b.tk = (b.tk || 0) - dt;
      if (b.tk <= 0) {
        b.tk = b.phase2 ? 0.5 : 0.75;
        const lead = { x: player.pos.x + player.vel.x * 0.9 + rand(-1.2, 1.2), z: player.pos.z + player.vel.z * 0.9 + rand(-1.2, 1.2) };
        collide(lead, 0.5); addBomb(lead.x, lead.z, 'snowball', 1.6);
        b.sx = 1.1; burst(b.x, 2.4, b.z, 6, ['#ffffff'], 3, 1, 0.4, 4);
      }
      if (b.st > 2.6) { b.state = 'spin'; b.st = 0; cb.float('BLIZZARD!', b.x, 4, b.z, 'trick'); sfx('whoosh'); b.iceT = 0; }
    } else if (b.state === 'spin') {
      const sp = (b.phase2 ? 5.6 : 4.4) * Math.min(1, b.st * 1.5);
      const [mx, mz] = steer(b, nx, nz, dist); b.x += mx * sp * dt; b.z += mz * sp * dt;
      b.g.rotation.y += dt * 14; b.sy = 0.95 + Math.sin(b.st * 20) * 0.04;
      if (Math.random() < 0.8) burst(b.x + rand(-1, 1), rand(0.3, 2.5), b.z + rand(-1, 1), 2, ['#ffffff', '#dff4ff'], 4, 1.4, 0.5, 1, 1);
      b.iceT -= dt; if (b.iceT <= 0) { b.iceT = 0.35; if (ice.length < 24) addIce(b.x, b.z, 1.3, 6); }
      for (const e of enemies.slice()) if (e.g.parent && !e.ghost && Math.hypot(e.x - b.x, e.z - b.z) < e.r + b.r) hitFoe(e, 'FROZEN!', b.x, b.z);
      if (b.st > (b.phase2 ? 4 : 3.3)) { cb.float('DIZZY!', b.x, 4, b.z, 'trick'); stun(b, 2.4, 4.4); }
    }
  }
  /* Disco Duke: floats over the floor sweeping laser beams round, fires spirals of notes,
     then overheats and drops to the floor (stunned) */
  function updDisco(b, dt, nx, nz, dist) {
    const hover = 2.6;
    if (b.state === 'float' || b.state === 'beams' || b.state === 'volley') {
      b.y += (hover + Math.sin(b.st * 2) * 0.2 - b.y) * Math.min(1, dt * 3);
      const [mx, mz] = steer(b, nx, nz, dist); const sp = dist > 4 ? 1.3 : 0;
      b.x += mx * sp * dt; b.z += mz * sp * dt; b.inner.rotation.y += dt * 1.2;
    }
    if (b.state === 'float') {
      if (b.st > 1.2) { b.state = 'beams'; b.st = 0; b.ang = rand(0, TAU); b.spinDir = Math.random() < 0.5 ? 1 : -1; makeBeams(b, b.phase2 ? 4 : 3); sfx('warn'); }
    } else if (b.state === 'beams') {
      const warm = 1.0, on = b.st > warm;
      b.ang += b.spinDir * (on ? (b.phase2 ? 0.95 : 0.72) : 0.15) * dt;
      b.beams.forEach((m, i) => {
        const a = b.ang + i / b.beams.length * TAU;
        m.position.set(b.x, 0.9, b.z); m.rotation.y = a;
        m.scale.set(on ? 0.32 : 0.06, on ? 0.32 : 0.06, 34); m.material.opacity = on ? 0.85 : 0.35 + 0.3 * Math.abs(Math.sin(b.st * 20));
        if (!on) return;
        const ax = Math.sin(a), az = Math.cos(a);
        const segD = (x, z) => { const px = x - b.x, pz = z - b.z, u = Math.max(0, px * ax + pz * az); return Math.hypot(px - ax * u, pz - az * u); };
        if (segD(player.pos.x, player.pos.z) < 0.42) hurt(player.pos.x - az, player.pos.z + ax);
        for (const e of enemies.slice()) if (e.g.parent && !e.ghost && segD(e.x, e.z) < e.r * 0.8) hitFoe(e, 'ZAPPED!', e.x, e.z);
      });
      if (on && !r.beamSeen) { r.beamSeen = true; cb.banner('Dodge the lasers!'); }
      if (b.st > warm + (b.phase2 ? 4.5 : 3.6)) { freeBeams(b); b.state = 'volley'; b.st = 0; b.vT = 0; b.vA = rand(0, TAU); }
    } else if (b.state === 'volley') {
      b.vT -= dt;
      if (b.vT <= 0) {
        b.vT = b.phase2 ? 0.09 : 0.13; b.vA += 0.55;
        const arms = b.phase2 ? 3 : 2;
        for (let i = 0; i < arms; i++) { const a = b.vA + i / arms * TAU; shoot(b.x + Math.sin(a), b.z + Math.cos(a), Math.sin(a), Math.cos(a), 5.5, 'note', boss); }
        if (Math.random() < 0.3) sfx('click');
      }
      if (b.st > 2.4) { b.state = 'drop'; b.st = 0; b.vy = 0; cb.float('OVERHEATED!', b.x, 4.4, b.z, 'trick'); }
    } else if (b.state === 'drop') {
      b.vy -= 30 * dt; b.y = Math.max(0, b.y + b.vy * dt);
      if (b.y <= 0) {
        landBoss(b, 2.8); addPulse(b.x, b.z, 8, 9, '#3fe8ff');
        if (b.phase2 && enemies.length < 6) for (let i = 0; i < 3; i++) queueSpawn('buzzer', b);
        stun(b, 2.6, 3.8);
      }
    } else if (b.state === 'rise') {
      b.y += dt * 4; if (b.y >= hover) { b.y = hover; b.state = 'float'; b.st = 0; }
    }
  }
  function makeBeams(b, n) {
    freeBeams(b);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(S.beamGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x3fe8ff : 0xff3fd0, transparent: true, opacity: 0.4, depthWrite: false }));
      m.position.set(b.x, 0.9, b.z); scene.add(m); b.beams.push(m);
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
  function resetPlayer(x, z) {
    const p = player;
    p.pos.set(x, 0, z); p.vel.set(0, 0, 0); p.face = p.tface = 0; p.dashT = 0; p.dashCd = 0; p.invuln = 0; p.slowT = 0; p.ko = 0;
    p.model.group.rotation.set(0, 0, 0); p.model.group.position.y = 0;
  }
  G.start = function (isBoss) {
    clearAll(); clearHazards();
    r = {
      t: 0, score: 0, gems: 0, coins: 0, kills: 0, tricks: 0, combo: 0, comboT: 0, maxCombo: 0, specials: 0, glam: 0, hearts: MAXH, regen: 0, maxHearts: MAXH,
      spawnT: isBoss ? 1.5 : 2.5, bombT: isBoss ? 4 : 8, spikeT: 0, eventT: 25, event: null, eventEnd: 0, gemT: 0.5, coinT: 2, heartT: 30,
      isBoss: !!isBoss, ending: 0, slow: 1, speedMul: 1, baseSpeed: 1, win: false,
      dashKills: 0, bombKills: 0, lastHit: 0, noHit: 0, elites: 0
    };
    trail.pts.length = 0; showTrail = false;
    const s = isBoss ? env.bossStart : env.start;
    resetPlayer(s.x, s.z);
    if (isBoss) boss = makeBoss(world.boss);
    startHazards();
    mode = 'play'; view = 'play'; G.input.x = 0; G.input.y = 0; lightForView();
    camPos.set(s.x, 14, s.z + 16);
    if (!isBoss) setTimeout(() => { if (r && r.t < 3) cb.banner(world.name.toUpperCase()); }, 250);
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
      dashKills: r.dashKills, bombKills: r.bombKills, noHit: Math.floor(r.noHit), elites: r.elites, world: world.id
    });
  }
  G.pause = () => { if (mode === 'play' && r && !(r.ending > 0)) { mode = 'paused'; return true; } return false; };
  G.resume = () => { if (mode === 'paused') mode = 'play'; };
  G.quit = () => { clearAll(); clearHazards(); r = null; mode = 'menu'; view = 'menu'; charRot = 0; resetPlayer(env.home.x, env.home.z); trail.pts.length = 0; lightForView(); if (world.rebuild) G.setWorld(world.id); };
  /* views: menu (home), room (dressing room: create, wardrobe, shop), side (challenges, settings, worlds), title (opening and saves), play */
  let snap = false;
  G.setView = v => {
    if (v === 'title') G.setWorld('meadow');
    const wasRoom = view === 'room', room = v === 'room';
    view = v; charRot = 0; focus = 'body';
    if (wasRoom !== room || v === 'title' || v === 'menu') {
      if (room) player.pos.copy(ROOM); else player.pos.set(env.home.x, 0, env.home.z);
      player.vel.set(0, 0, 0); snap = true;
      trail.pts.length = 0;
    }
    titleDecor(v === 'title');
    if (v === 'title') { shotI = -1; shotT = 0; cutNow = false; }
    lightForView();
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
  /* graphics quality: 'low', 'normal' or 'high' sets the rendering resolution */
  G.setQuality = q => { if (!renderer) return; const cap = q === 'low' ? 1 : q === 'high' ? 2.5 : 1.75; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap)); resize(); };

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
    updProj(dt); updPulses(dt); updWaves(dt); updLasers(dt); updIce(dt); updRollers(dt); updTiles(dt);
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
  /* the 3D girl is taller in the head and wears the item on her whole body, so her pictures sit a little further back */
  const FRAME3D = {
    hair: { cam: [1.3, 2.4, 4.3], at: [0, 2.0, 0] }, hairColor: { cam: [1.3, 2.4, 4.3], at: [0, 2.0, 0] },
    head: { cam: [1.1, 2.75, 3.9], at: [0, 2.3, 0] }, face: { cam: [0.6, 2.35, 2.5], at: [0, 2.28, 0] },
    piercing: { cam: [1.9, 2.35, 1.4], at: [0.25, 2.3, 0] }, skin: { cam: [1.2, 2.2, 5.2], at: [0, 1.7, 0] },
    top: { cam: [1.5, 1.85, 3.7], at: [0, 1.42, 0] }, bottom: { cam: [1.4, 1.1, 3.5], at: [0, 0.72, 0] },
    shoes: { cam: [1.5, 0.75, 1.9], at: [0, 0.16, 0.05] }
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
    const it = job.item; let fr = FRAME[job.slot] || FRAME.portrait;
    let obj, model = null;
    if (job.slot === 'trail') { obj = makeSwoosh(it); thumbCam.position.set(0, 0, 3.4); thumbCam.lookAt(0, 0.1, 0); }
    else {
      /* with the 3D girl on, every item is pictured on her, so the shop shows exactly what she will wear */
      const on3d = GD.Model3D && GD.Model3D.active(job.g);
      model = GD.Character.build(job.look, { g: job.g, parts: on3d ? null : fr.parts });
      if (on3d && FRAME3D[job.slot]) fr = FRAME3D[job.slot];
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
    const key = (GD.Model3D && GD.Model3D.active(g) ? '3d|' + JSON.stringify(look) + '|' : '') + slot + '|' + (item ? item.id : '') + '|' + g + '|' + (slot === 'portrait' || HEADS[slot] ? JSON.stringify(look) : (slot === 'hair' ? look.hairColor : ''));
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
    } else if (mode !== 'paused' && env) updSweepers(dtReal, false);
    if (env && mode !== 'paused') env.update(t, dtReal);
    if (mode === 'play' || mode === 'over') {
      for (const k of pickups) k.mesh.rotation.y += dtReal;
    }
    if (decor.length) updDecor(t);
    updPlayerModel(mode === 'paused' ? 0 : dtReal, t);
    updTrail(mode === 'paused' ? 0 : dtReal, t);
    updParticles(mode === 'paused' ? 0 : dtReal);
    updRings(mode === 'paused' ? 0 : dtReal);
    updCamera(dtReal);
    if (GD.SeeThru) { const st = GD.SeeThru; st.uOn.value = view === 'play' ? 1 : 0; st.uCam.value.copy(camera.position); st.uTgt.value.set(player.pos.x, 0.9, player.pos.z); }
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
    scene.fog = new THREE.Fog(0xffffff, 50, 170);
    lights.hemi = new THREE.HemisphereLight(0xffffff, 0x8a6fc0, 0.65); scene.add(lights.hemi);
    lights.sun = new THREE.DirectionalLight(0xfff4ea, 0.85); lights.sun.position.set(5, 10, 7); scene.add(lights.sun);
    lights.rim = new THREE.DirectionalLight(0xffb3e0, 0.45); lights.rim.position.set(-6, 4, -8); scene.add(lights.rim);
    shared(); KEEP.add(GD.OUTLINE); buildRoom(); initParticles(); initTrail(); thumbSetup();
    G.setLook(GD.Save.data.look, GD.Save.data.gender);
    /* a soft light that follows her around the darker worlds */
    lights.player = new THREE.PointLight(0xffd6f0, 0, 9); lights.player.position.set(0, 2.2, 0.6); player.group.add(lights.player);
    G.setWorld(GD.Save.data.world || 'meadow');
    G.setQuality(GD.Save.prefs.gfx || 'normal');
    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
    clock = new THREE.Clock();
    loop();
  };
})();
