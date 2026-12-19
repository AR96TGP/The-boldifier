// Arena: ground, Core Shack, placed objects, placement ghost, spawn arrows, raid simulation.
import * as THREE from './three.module.min.js';
import { ARENA, CENTER, SHACK_R, SPAWN_BAND, SIM_DT, ENEMIES, SHACK_HP, ACCENT, MATERIALS } from './data.js';
import { bpStats, rotateCubes, footprint, buildGeometry } from './blueprint.js';
import { sfx } from './audio.js';

const N = ARENA;
const idx = (x, z) => z * N + x;
const inArena = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
const isShack = (x, z) => Math.abs(x - CENTER) <= SHACK_R && Math.abs(z - CENTER) <= SHACK_R;
const inBand = (x, z) => x < SPAWN_BAND || z < SPAWN_BAND || x >= N - SPAWN_BAND || z >= N - SPAWN_BAND;
const W = (i) => i - CENTER; // tile index -> world coordinate

export class Arena {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3ede2);
    this.scene.fog = new THREE.Fog(0xf3ede2, 38, 75);
    this.objects = new Map();   // uid -> obj
    this.cellObj = new Int32Array(N * N).fill(-1); // -> numeric object index
    this.objByNum = [];
    this.enemies = [];
    this.raid = null;
    this.shake = 0;
    this.time = 0;
    this.build();
  }

  build() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xffffff, 0xd9cdb8, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 1.55);
    sun.position.set(-14, 26, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 70;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    s.add(sun);
    this.sun = sun;

    // outer ground
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshLambertMaterial({ color: 0xe9e0cf }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true;
    s.add(outer);

    // arena tiles (canvas texture)
    const px = 16, cv = document.createElement('canvas');
    cv.width = cv.height = N * px;
    const g = cv.getContext('2d');
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const band = inBand(x, z);
      const even = (x + z) % 2 === 0;
      g.fillStyle = band ? (even ? '#efd9c3' : '#ebd3bb') : (even ? '#f7f2e8' : '#f1ebdf');
      g.fillRect(x * px, z * px, px, px);
    }
    g.strokeStyle = 'rgba(120,100,80,0.10)'; g.lineWidth = 1;
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * px + 0.5, 0); g.lineTo(i * px + 0.5, N * px); g.stroke(); g.beginPath(); g.moveTo(0, i * px + 0.5); g.lineTo(N * px, i * px + 0.5); g.stroke(); }
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(N, N), new THREE.MeshLambertMaterial({ map: tex }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    s.add(ground);
    this.ground = ground;
    // low rim around the arena
    const rimMat = new THREE.MeshLambertMaterial({ color: 0xd8cbb4 });
    for (const [w, d, x, z] of [[N + 0.6, 0.3, 0, -N / 2 - 0.15], [N + 0.6, 0.3, 0, N / 2 + 0.15], [0.3, N, -N / 2 - 0.15, 0], [0.3, N, N / 2 + 0.15, 0]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), rimMat); m.position.set(x, 0.09, z); m.receiveShadow = true; s.add(m);
    }

    this.buildShack();
    this.buildArrows();
    this.buildCompass();
    this.routes = new THREE.Group(); s.add(this.routes);
    this.buildEnemyMeshes();
    this.buildParticles();

    // placement helpers
    this.ghostMatOk = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.78, emissive: 0x3fbf6a, emissiveIntensity: 0.35 });
    this.ghostMatBad = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6, emissive: 0xff3b3b, emissiveIntensity: 0.6 });
    this.ghost = null;
    this.footMesh = new THREE.Group(); s.add(this.footMesh);
    this.selRing = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: ACCENT }));
    this.selRing.visible = false; s.add(this.selRing);
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  }

  buildShack() {
    const g = new THREE.Group();
    const wall = new THREE.MeshLambertMaterial({ color: 0xd9b98f });
    const roof = new THREE.MeshLambertMaterial({ color: ACCENT, flatShading: true });
    const dark = new THREE.MeshLambertMaterial({ color: 0x34383f });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 2.4), wall); body.position.y = 0.85;
    const r = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.35, 4, 1), roof); r.position.y = 2.35; r.rotation.y = Math.PI / 4;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.08), dark); door.position.set(0, 0.5, 1.22);
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.5), dark); win1.position.set(1.22, 1.05, 0);
    const win2 = win1.clone(); win2.position.x = -1.22;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.7, 0.32), dark); chim.position.set(0.6, 2.6, -0.5);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 2.9), new THREE.MeshLambertMaterial({ color: 0xcdbb9c })); base.position.y = 0.06;
    for (const m of [body, r, door, win1, win2, chim, base]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
    this.shackMats = [wall, roof];
    this.shack = g;
    this.scene.add(g);
  }

  buildArrows() {
    this.arrows = {};
    const shape = new THREE.Shape();
    shape.moveTo(-0.9, 0); shape.lineTo(0, 0.9); shape.lineTo(0.9, 0); shape.lineTo(0.45, 0); shape.lineTo(0, 0.45); shape.lineTo(-0.45, 0); shape.lineTo(-0.9, 0);
    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const off = N / 2 + 1.6;
    const sides = { N: [0, -off, 0], S: [0, off, Math.PI], W: [-off, 0, Math.PI / 2], E: [off, 0, -Math.PI / 2] };
    for (const [k, [x, z, ry]] of Object.entries(sides)) {
      const grp = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(geo, mat.clone());
        m.rotation.x = -Math.PI / 2;
        m.position.set((i - 1) * 2.6, 0.05, 0);
        // point inward: chevron tip faces +local y -> after rotation faces -z; flip group
        grp.add(m);
      }
      grp.position.set(x, 0.03, z);
      grp.rotation.y = ry + Math.PI;
      grp.visible = false;
      this.scene.add(grp);
      this.arrows[k] = grp;
    }
  }

  buildCompass() {
    const off = N / 2 + 3.6;
    for (const [k, x, z] of [['N', 0, -off], ['S', 0, off], ['W', -off, 0], ['E', off, 0]]) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d');
      g.fillStyle = 'rgba(46,50,56,0.78)'; g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 72px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, 64, 68);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z);
      this.scene.add(m);
    }
  }

  // Faint dotted lines showing the cheapest route a Walker would take from each spawn side.
  showRoutes(sides) {
    for (const c of [...this.routes.children]) { this.routes.remove(c); c.geometry.dispose(); }
    if (!sides || !sides.length) return;
    const field = this.dijkstra(ENEMIES.walker);
    const mat = this.routeMat || (this.routeMat = new THREE.PointsMaterial({ color: 0xff6a3d, size: 0.32, transparent: true, opacity: 0.85, depthWrite: false }));
    const starts = { N: [[8, 0], [16, 0], [24, 0]], S: [[8, N - 1], [16, N - 1], [24, N - 1]], W: [[0, 8], [0, 16], [0, 24]], E: [[N - 1, 8], [N - 1, 16], [N - 1, 24]] };
    for (const side of sides) for (const [sx, sz] of starts[side]) {
      let x = sx, z = sz; const pts = [];
      for (let guard = 0; guard < 200; guard++) {
        pts.push(W(x), 0.12, W(z));
        if (Math.abs(x - CENTER) <= SHACK_R + 1 && Math.abs(z - CENTER) <= SHACK_R + 1) break;
        let best = null, bestD = Infinity;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = x + dx, nz = z + dz;
          if (!inArena(nx, nz) || isShack(nx, nz)) continue;
          const o = this.objectAtCell(nx, nz);
          if (dx && dz && (this.blocked(x + dx, z) || this.blocked(x, z + dz) || o)) continue;
          const d = field[idx(nx, nz)] + (dx && dz ? 1.4142 : 1) * (o ? this.blockCost(o, ENEMIES.walker) : 1);
          if (d < bestD) { bestD = d; best = [nx, nz]; }
        }
        if (!best) break;
        // dots every half tile
        pts.push((W(x) + W(best[0])) / 2, 0.12, (W(z) + W(best[1])) / 2);
        [x, z] = best;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.routes.add(new THREE.Points(g, mat));
    }
  }

  showArrows(sides) {
    for (const [k, g] of Object.entries(this.arrows)) g.visible = sides.includes(k);
  }

  buildEnemyMeshes() {
    // body parts shared by archetypes, built as instanced meshes
    this.parts = {};
    const CAP = 140;
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const dark = lam(0x2b2f36);
    for (const key of Object.keys(ENEMIES)) {
      const e = ENEMIES[key];
      const s = e.scale;
      const isBrute = key === 'brute', isRunner = key === 'runner';
      const col = lam(e.color);
      const torsoW = isBrute ? 0.62 : isRunner ? 0.32 : 0.42;
      const defs = {
        torso: [new THREE.BoxGeometry(torsoW, 0.46, 0.3), col],
        head: [new THREE.IcosahedronGeometry(isBrute ? 0.2 : 0.18, 0), col],
        visor: [new THREE.BoxGeometry(0.24, 0.08, 0.06), dark],
        legL: [new THREE.BoxGeometry(0.13, 0.36, 0.14).translate(0, -0.18, 0), col],
        legR: [new THREE.BoxGeometry(0.13, 0.36, 0.14).translate(0, -0.18, 0), col],
        armL: [new THREE.BoxGeometry(isBrute ? 0.2 : 0.1, 0.34, isBrute ? 0.2 : 0.1).translate(0, -0.17, 0), col],
        armR: [new THREE.BoxGeometry(isBrute ? 0.2 : 0.1, 0.34, isBrute ? 0.2 : 0.1).translate(0, -0.17, 0), col],
      };
      if (isBrute) { defs.fistL = [new THREE.BoxGeometry(0.28, 0.26, 0.28), dark]; defs.fistR = [new THREE.BoxGeometry(0.28, 0.26, 0.28), dark]; }
      const set = {};
      for (const [name, [geo, mat]] of Object.entries(defs)) {
        geo.scale(s, s, s);
        const im = new THREE.InstancedMesh(geo, mat, CAP);
        im.count = 0; im.castShadow = true; im.frustumCulled = false;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.scene.add(im);
        set[name] = im;
      }
      this.parts[key] = set;
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this._root = new THREE.Object3D();
    this._child = new THREE.Object3D();
    this._root.add(this._child);
  }

  buildParticles() {
    const CAP = 600;
    const geo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const im = new THREE.InstancedMesh(geo, mat, CAP);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    im.count = 0; im.frustumCulled = false; im.castShadow = true;
    this.scene.add(im);
    this.pMesh = im;
    this.particles = [];
  }

  burst(x, y, z, color, n = 20, power = 4, size = 1) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.particles.length < 600; i++) {
      const a = Math.random() * Math.PI * 2, up = 0.5 + Math.random();
      this.particles.push({
        x: x + (Math.random() - 0.5) * 0.8, y: y + Math.random() * 0.6, z: z + (Math.random() - 0.5) * 0.8,
        vx: Math.cos(a) * power * (0.4 + Math.random()), vy: up * power * 1.1, vz: Math.sin(a) * power * (0.4 + Math.random()),
        rx: Math.random() * 6, ry: Math.random() * 6, life: 0.9 + Math.random() * 0.6, max: 1.5, s: size * (0.6 + Math.random() * 0.6), c: c.clone(),
      });
    }
  }

  updateParticles(dt) {
    const im = this.pMesh, m = this._m, q = this._q, e = this._e, v = this._v, sc = this._s;
    let k = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy -= 16 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.15) { p.y = 0.15; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; }
      p.rx += p.vx * dt; p.ry += p.vz * dt;
    }
    for (const p of this.particles) {
      if (k >= 600) break;
      const f = Math.min(1, p.life / 0.35);
      e.set(p.rx, p.ry, 0); q.setFromEuler(e); v.set(p.x, p.y, p.z); sc.setScalar(p.s * f);
      m.compose(v, q, sc); im.setMatrixAt(k, m); im.setColorAt(k, p.c); k++;
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    sc.set(1, 1, 1);
  }

  // ---------- objects ----------
  clearObjects() {
    this.clearBars();
    for (const o of this.objects.values()) { this.scene.remove(o.mesh); o.mesh.geometry.dispose(); o.mat.dispose(); }
    this.objects.clear();
    this.cellObj.fill(-1);
    this.objByNum = [];
  }

  cellsFor(cubes, gx, gz, rot) {
    return footprint(cubes, rot).map(([x, z]) => [gx + x, gz + z]);
  }

  canPlace(cubes, gx, gz, rot, ignoreUid = null) {
    if (!cubes.length) return false;
    for (const [x, z] of this.cellsFor(cubes, gx, gz, rot)) {
      if (!inArena(x, z) || inBand(x, z) || isShack(x, z)) return false;
      const o = this.cellObj[idx(x, z)];
      if (o >= 0 && this.objByNum[o] && this.objByNum[o].uid !== ignoreUid) return false;
    }
    return true;
  }

  addObject(p, bp) {
    const rc = rotateCubes(bp.cubes, p.rot);
    const geo = buildGeometry(rc);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.position.set(W(p.gx), 0, W(p.gz));
    this.scene.add(mesh);
    const st = bpStats(bp.cubes);
    const num = this.objByNum.length;
    const o = { uid: p.uid, num, bp: bp.id, mesh, mat, hp: st.hp, max: st.hp, cost: st.cost, cells: this.cellsFor(bp.cubes, p.gx, p.gz, p.rot), cubes: rc, gx: p.gx, gz: p.gz, flash: 0, stage: 0, alive: true };
    for (const [x, z] of o.cells) this.cellObj[idx(x, z)] = num;
    this.objByNum.push(o);
    this.objects.set(p.uid, o);
    return o;
  }

  setLayout(placed, bpMap) {
    this.clearObjects();
    for (const p of placed) {
      const bp = bpMap.get(p.bp);
      if (bp && bp.cubes.length) this.addObject(p, bp);
    }
  }

  objectAtCell(x, z) {
    if (!inArena(x, z)) return null;
    const n = this.cellObj[idx(x, z)];
    return n >= 0 ? this.objByNum[n] : null;
  }

  // ---------- picking ----------
  groundCell(p, camera) {
    this.raycaster.setFromCamera({ x: p.nx, y: p.ny }, camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.plane, hit)) return null;
    return { x: Math.round(hit.x + CENTER), z: Math.round(hit.z + CENTER), wx: hit.x, wz: hit.z };
  }

  pickObject(p, camera) {
    this.raycaster.setFromCamera({ x: p.nx, y: p.ny }, camera);
    const meshes = [...this.objects.values()].map(o => o.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length) return [...this.objects.values()].find(o => o.mesh === hits[0].object) || null;
    const c = this.groundCell(p, camera);
    return c ? this.objectAtCell(c.x, c.z) : null;
  }

  // ---------- ghost ----------
  setGhost(cubes, rot) {
    this.clearGhost();
    if (!cubes) return;
    this.ghostCubes = cubes; this.ghostRot = rot;
    const geo = buildGeometry(rotateCubes(cubes, rot));
    this.ghost = new THREE.Mesh(geo, this.ghostMatOk);
    this.ghost.renderOrder = 2;
    this.scene.add(this.ghost);
    const fp = footprint(cubes, rot);
    const fg = new THREE.PlaneGeometry(0.96, 0.96); fg.rotateX(-Math.PI / 2);
    this.footMat = new THREE.MeshBasicMaterial({ color: 0x3fbf6a, transparent: true, opacity: 0.45, depthWrite: false });
    for (const [x, z] of fp) { const m = new THREE.Mesh(fg, this.footMat); m.position.set(x, 0.02, z); this.footMesh.add(m); }
  }
  moveGhost(gx, gz, ok) {
    if (!this.ghost) return;
    this.ghost.position.set(W(gx), 0.25, W(gz));
    this.footMesh.position.set(W(gx), 0, W(gz));
    this.ghost.material = ok ? this.ghostMatOk : this.ghostMatBad;
    this.footMat.color.setHex(ok ? 0x3fbf6a : 0xff4a4a);
  }
  clearGhost() {
    if (this.ghost) { this.scene.remove(this.ghost); this.ghost.geometry.dispose(); this.ghost = null; }
    for (const c of [...this.footMesh.children]) this.footMesh.remove(c);
  }

  select(o) {
    this.selected = o;
    if (!o) { this.selRing.visible = false; return; }
    const pts = [];
    const set = new Set(o.cells.map(([x, z]) => x + ',' + z));
    for (const [x, z] of o.cells) {
      const X = W(x), Z = W(z), y = 0.04;
      if (!set.has(x + ',' + (z - 1))) pts.push(X - 0.5, y, Z - 0.5, X + 0.5, y, Z - 0.5);
      if (!set.has(x + ',' + (z + 1))) pts.push(X - 0.5, y, Z + 0.5, X + 0.5, y, Z + 0.5);
      if (!set.has((x - 1) + ',' + z)) pts.push(X - 0.5, y, Z - 0.5, X - 0.5, y, Z + 0.5);
      if (!set.has((x + 1) + ',' + z)) pts.push(X + 0.5, y, Z - 0.5, X + 0.5, y, Z + 0.5);
    }
    this.selRing.geometry.dispose();
    this.selRing.geometry = new THREE.BufferGeometry();
    this.selRing.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.selRing.visible = true;
  }

  // ---------- raid ----------
  startRaid(spec) {
    this.enemies = [];
    this.raid = {
      spec, t: 0, left: spec.duration, shackHp: SHACK_HP, spawnI: 0, fieldT: 0, done: null,
      placedCount: this.objects.size, broken: 0, lastTick: 6, acc: 0, shackFlash: 0, firstBroken: null,
    };
    this.showRoutes(null);
    for (const o of this.objects.values()) { o.hp = o.max; o.alive = true; o.flash = 0; o.stage = 0; o.mesh.visible = true; o.mat.color.setScalar(1); }
    this.fields = {};
    this.computeFields();
    this.showArrows(spec.sides);
  }

  endRaidVisuals() {
    this.clearBars();
    this.enemies = [];
    this.renderEnemies();
  }

  computeFields() {
    for (const key of Object.keys(ENEMIES)) this.fields[key] = this.dijkstra(ENEMIES[key]);
  }

  dijkstra(type) {
    const dist = new Float64Array(N * N).fill(Infinity);
    const heap = new MinHeap();
    for (let z = CENTER - SHACK_R; z <= CENTER + SHACK_R; z++) for (let x = CENTER - SHACK_R; x <= CENTER + SHACK_R; x++) { dist[idx(x, z)] = 0; heap.push(0, idx(x, z)); }
    const blockCost = (o) => this.blockCost(o, type);
    while (heap.size) {
      const [d, c] = heap.pop();
      if (d > dist[c]) continue;
      const cx = c % N, cz = (c / N) | 0;
      // a cell's cost is paid when entering it; we run the search backwards from the shack,
      // so the cost to go from neighbour n into c is cost(c).
      const co = this.cellObj[c] >= 0 ? this.objByNum[this.cellObj[c]] : null;
      const enterC = isShack(cx, cz) ? 0 : co && co.alive ? blockCost(co) : 1;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx, nz = cz + dz;
        if (!inArena(nx, nz) || isShack(nx, nz)) continue;
        const diag = dx && dz;
        if (diag) {
          // diagonal steps only through open space
          if (co && co.alive) continue;
          if (isShack(cx, cz)) continue;
          if (this.blocked(cx, nz) || this.blocked(nx, cz)) continue;
          const no = this.cellObj[idx(nx, nz)];
          if (no >= 0 && this.objByNum[no].alive) continue;
        }
        const nd = d + (diag ? 1.4142 : 1) * (enterC === 0 ? 1 : enterC);
        const ni = idx(nx, nz);
        if (nd < dist[ni]) { dist[ni] = nd; heap.push(nd, ni); }
      }
    }
    return dist;
  }

  // time it would take to chew through, expressed in tiles of walking
  blockCost(o, type) { return 1 + (Math.max(0, o.hp) / type.dps) * type.speed * type.blockBias; }

  blocked(x, z) {
    if (!inArena(x, z)) return true;
    if (isShack(x, z)) return true;
    const n = this.cellObj[idx(x, z)];
    return n >= 0 && this.objByNum[n].alive;
  }

  spawnEnemy(s) {
    const type = ENEMIES[s.type];
    const span = N - 6;
    const along = 3 + s.lane * span;
    let x, z;
    if (s.side === 'N') { x = along; z = 0.3; }
    else if (s.side === 'S') { x = along; z = N - 1.3; }
    else if (s.side === 'W') { x = 0.3; z = along; }
    else { x = N - 1.3; z = along; }
    const e = { type: s.type, def: type, x, z, wx: null, wz: null, phase: Math.random() * 6, face: 0, attacking: null, hitT: Math.random() * 0.5, pop: 0.35 };
    e.face = Math.atan2(CENTER - x, CENTER - z);
    this.enemies.push(e);
    sfx('spawn', { vol: 0.35, rate: 0.9 + Math.random() * 0.25, gap: 0.08 });
  }

  // one fixed-timestep simulation step
  step() {
    const r = this.raid;
    if (!r || r.done) return;
    const dt = SIM_DT;
    r.t += dt; r.left = Math.max(0, r.spec.duration - r.t);
    while (r.spawnI < r.spec.spawns.length && r.spec.spawns[r.spawnI].t <= r.t) this.spawnEnemy(r.spec.spawns[r.spawnI++]);
    r.fieldT -= dt;
    if (r.fieldT <= 0 || r.dirty) { this.computeFields(); r.fieldT = 0.3; r.dirty = false; }

    for (const e of this.enemies) this.stepEnemy(e, dt);
    // light separation so crowds spread out
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j];
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, rr = 0.42;
      if (d2 < rr * rr && d2 > 1e-6) {
        const d = Math.sqrt(d2), push = (rr - d) * 0.25;
        const ux = dx / d, uz = dz / d;
        this.nudge(a, -ux * push, -uz * push); this.nudge(b, ux * push, uz * push);
      }
    }
    // ticking in the last 5 seconds
    const sec = Math.ceil(r.left);
    if (r.left > 0 && sec <= 5 && sec < r.lastTick) { r.lastTick = sec; sfx('tick', { vol: 0.9, rate: 1 + (5 - sec) * 0.08 }); }

    if (r.shackHp <= 0) { r.shackHp = 0; r.done = 'lose'; }
    else if (r.left <= 0) r.done = 'win';
  }

  nudge(e, dx, dz) {
    const nx = e.x + dx, nz = e.z + dz;
    if (!this.blocked(Math.round(nx), Math.round(nz))) { e.x = nx; e.z = nz; }
  }

  stepEnemy(e, dt) {
    const r = this.raid, t = e.def;
    e.phase += dt * (e.attacking ? 7 : 9 * t.speed / 1.5);
    if (e.pop > 0) e.pop -= dt;
    const cx = Math.round(e.x), cz = Math.round(e.z);
    // next to the shack? attack it
    if (Math.abs(cx - CENTER) <= SHACK_R + 1 && Math.abs(cz - CENTER) <= SHACK_R + 1) {
      e.attacking = 'shack';
      e.face = Math.atan2(CENTER - e.x, CENTER - e.z);
      r.shackHp -= t.dps * dt;
      e.hitT -= dt;
      if (e.hitT <= 0) { e.hitT = 0.7; r.shackFlash = 0.12; sfx('shack', { vol: 0.5, rate: 0.9 + Math.random() * 0.2, gap: 0.09 }); }
      return;
    }
    const field = this.fields[e.type];
    // pick the neighbour with the cheapest step + remaining cost to the shack
    let best = -1, bestD = Infinity, bx = cx, bz = cz;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (!inArena(nx, nz) || isShack(nx, nz)) continue;
      const o = this.objectAtCell(nx, nz);
      const live = o && o.alive;
      const diag = dx && dz;
      if (diag && (this.blocked(cx + dx, cz) || this.blocked(cx, cz + dz) || live)) continue;
      const step = (diag ? 1.4142 : 1) * (live ? this.blockCost(o, t) : 1);
      const d = field[idx(nx, nz)] + step;
      if (d < bestD - 1e-4) { bestD = d; best = idx(nx, nz); bx = nx; bz = nz; }
    }
    if (best < 0) { e.attacking = null; return; }
    const o = this.objectAtCell(bx, bz);
    if (o && o.alive) {
      // chew through it from the edge of the tile
      e.attacking = o;
      e.face = Math.atan2(bx - e.x, bz - e.z);
      const ex = cx + (bx - cx) * 0.18, ez = cz + (bz - cz) * 0.18;
      e.x += (ex - e.x) * Math.min(1, dt * 6); e.z += (ez - e.z) * Math.min(1, dt * 6);
      this.damageObject(o, t.dps * dt, e);
      return;
    }
    e.attacking = null;
    const tx = bx, tz = bz;
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    const sp = t.speed * dt;
    if (d > 1e-4) {
      const k = Math.min(1, sp / d);
      const nx = e.x + dx * k, nz = e.z + dz * k;
      if (!this.blocked(Math.round(nx), Math.round(nz))) { e.x = nx; e.z = nz; }
      const want = Math.atan2(dx, dz);
      let diff = want - e.face; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      e.face += diff * Math.min(1, dt * 10);
    }
  }

  damageObject(o, amount, e) {
    o.hp -= amount;
    e.hitT -= SIM_DT;
    if (e.hitT <= 0) {
      e.hitT = e.type === 'brute' ? 0.85 : 0.6;
      o.flash = 0.12;
      if (e.type === 'brute') { sfx('smash', { vol: 0.75, rate: 0.9 + Math.random() * 0.2, gap: 0.08 }); this.shake = Math.max(this.shake, 0.12); }
      else sfx('hit', { vol: 0.45, rate: 0.85 + Math.random() * 0.35, gap: 0.05 });
    }
    const frac = o.hp / o.max;
    const stage = frac <= 0.33 ? 2 : frac <= 0.66 ? 1 : 0;
    if (stage !== o.stage) { o.stage = stage; o.mat.color.setScalar(stage === 2 ? 0.58 : 0.8); }
    if (o.hp <= 0 && o.alive) this.breakObject(o, e);
  }

  breakObject(o, e) {
    o.alive = false; o.hp = 0;
    o.mesh.visible = false;
    this.raid.broken++;
    if (!this.raid.firstBroken) this.raid.firstBroken = o.uid;
    this.raid.dirty = true;
    const step = Math.max(1, Math.floor(o.cubes.length / 45));
    for (let i = 0; i < o.cubes.length; i += step) {
      const [x, y, z, m] = o.cubes[i];
      this.burst(W(o.gx + x), y + 0.3, W(o.gz + z), MATERIALS[m].color, 1, 4.2, 1.4);
    }
    sfx('break', { vol: 0.85, rate: 0.92 + Math.random() * 0.16, gap: 0.05 });
    if (e && e.type === 'brute') this.shake = Math.max(this.shake, 0.38);
    else this.shake = Math.max(this.shake, 0.16);
  }

  // small HP bar over a block once it has been hit
  hpBar(o) {
    if (o.bar) return o.bar;
    const g = new THREE.Group();
    const bgGeo = this._barBg || (this._barBg = new THREE.PlaneGeometry(1.6, 0.26));
    const fgGeo = this._barFg || (this._barFg = new THREE.PlaneGeometry(1.5, 0.16).translate(0.75, 0, 0));
    const bg = new THREE.Mesh(bgGeo, new THREE.MeshBasicMaterial({ color: 0x2e3238, transparent: true, opacity: 0.75, depthTest: false }));
    const fg = new THREE.Mesh(fgGeo, new THREE.MeshBasicMaterial({ color: 0x3fbf6a, depthTest: false }));
    fg.position.set(-0.75, 0, 0.001);
    bg.renderOrder = 5; fg.renderOrder = 6;
    g.add(bg, fg); g.userData.fg = fg;
    let top = 0, cx = 0, cz = 0;
    for (const [x, y, z] of o.cubes) { top = Math.max(top, y + 1); }
    for (const [x, z] of o.cells) { cx += x; cz += z; }
    g.position.set(W(cx / o.cells.length), top + 0.7, W(cz / o.cells.length));
    this.scene.add(g);
    o.bar = g;
    return g;
  }

  clearBars() {
    for (const o of this.objects.values()) if (o.bar) { this.scene.remove(o.bar); o.bar.children.forEach(m => m.material.dispose()); o.bar = null; }
  }

  // ---------- per-frame visuals ----------
  frame(dt, camera) {
    this.time += dt;
    if (this.raid && camera) for (const o of this.objects.values()) {
      if (o.alive && o.hp < o.max) {
        const b = this.hpBar(o), f = o.hp / o.max;
        b.visible = true;
        b.quaternion.copy(camera.quaternion);
        b.userData.fg.scale.x = Math.max(0.001, f);
        b.userData.fg.material.color.setHex(f > 0.66 ? 0x3fbf6a : f > 0.33 ? 0xf2b638 : 0xff5a5f);
      } else if (o.bar) o.bar.visible = false;
    }
    // objects: flash + shake
    for (const o of this.objects.values()) {
      if (!o.alive) continue;
      if (o.flash > 0) {
        o.flash -= dt;
        o.mat.emissiveIntensity = Math.max(0, o.flash / 0.12) * 0.55;
        o.mesh.position.set(W(o.gx) + (Math.random() - 0.5) * 0.08, 0, W(o.gz) + (Math.random() - 0.5) * 0.08);
      } else if (o.mat.emissiveIntensity) {
        o.mat.emissiveIntensity = 0;
        o.mesh.position.set(W(o.gx), 0, W(o.gz));
      }
    }
    // shack flash
    if (this.raid) {
      const f = this.raid.shackFlash = Math.max(0, this.raid.shackFlash - dt);
      const frac = this.raid.shackHp / SHACK_HP;
      for (const m of this.shackMats) { m.emissive = m.emissive || new THREE.Color(); m.emissive.setRGB(f * 3, f * 0.8, f * 0.8); }
      this.shack.position.x = f > 0 ? (Math.random() - 0.5) * 0.1 : 0;
      this.shack.scale.y = 0.85 + 0.15 * Math.max(0.3, frac);
    } else {
      for (const m of this.shackMats) m.emissive && m.emissive.setRGB(0, 0, 0);
      this.shack.scale.y = 1; this.shack.position.x = 0;
    }
    // arrows pulse
    for (const g of Object.values(this.arrows)) if (g.visible) g.children.forEach((m, i) => { m.material.opacity = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 4 - i * 0.9)); });
    this.renderEnemies();
    this.updateParticles(dt);
  }

  renderEnemies() {
    const counts = {};
    for (const k of Object.keys(this.parts)) counts[k] = 0;
    const root = this._root, ch = this._child, m = this._m;
    const setPart = (set, name, i, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const im = set[name]; if (!im) return;
      ch.position.set(x, y, z); ch.rotation.set(rx, ry, rz); ch.updateMatrix();
      m.multiplyMatrices(root.matrix, ch.matrix);
      im.setMatrixAt(i, m);
    };
    for (const e of this.enemies) {
      const set = this.parts[e.type];
      const i = counts[e.type]++;
      if (i >= 140) continue;
      const s = e.def.scale;
      const walk = e.attacking ? 0 : Math.sin(e.phase);
      const bob = e.attacking ? 0 : Math.abs(Math.cos(e.phase)) * 0.05 * s;
      const pop = e.pop > 0 ? 1 - e.pop / 0.35 : 1;
      root.position.set(W(e.x), bob, W(e.z));
      root.rotation.set(0, e.face, 0);
      root.scale.setScalar(Math.max(0.05, pop));
      root.updateMatrix();
      const hip = 0.36 * s, punch = e.attacking ? Math.max(0, Math.sin(e.phase * 1.4)) : 0;
      setPart(set, 'legL', i, -0.09 * s, hip, 0, walk * 0.7, 0, 0);
      setPart(set, 'legR', i, 0.09 * s, hip, 0, -walk * 0.7, 0, 0);
      const lean = e.type === 'runner' && !e.attacking ? 0.35 : e.attacking ? 0.18 * punch : 0;
      setPart(set, 'torso', i, 0, hip + 0.23 * s, 0, lean, 0, 0);
      setPart(set, 'head', i, 0, hip + 0.62 * s, lean * 0.25 * s, 0, 0, 0);
      setPart(set, 'visor', i, 0, hip + 0.64 * s, 0.17 * s + lean * 0.25 * s, 0, 0, 0);
      const armX = (e.type === 'brute' ? 0.42 : e.type === 'runner' ? 0.22 : 0.27) * s;
      const aL = e.attacking ? -1.4 - punch * 0.6 : -walk * 0.8;
      const aR = e.attacking ? -1.4 - Math.max(0, Math.sin(e.phase * 1.4 + 2)) * 0.6 : walk * 0.8;
      setPart(set, 'armL', i, -armX, hip + 0.43 * s, 0, aL, 0, 0);
      setPart(set, 'armR', i, armX, hip + 0.43 * s, 0, aR, 0, 0);
      if (set.fistL) {
        const fy = hip + 0.43 * s, len = 0.36 * s;
        setPart(set, 'fistL', i, -armX, fy - Math.cos(aL) * len, -Math.sin(aL) * len, aL, 0, 0);
        setPart(set, 'fistR', i, armX, fy - Math.cos(aR) * len, -Math.sin(aR) * len, aR, 0, 0);
      }
    }
    for (const [k, set] of Object.entries(this.parts)) for (const im of Object.values(set)) { im.count = Math.min(140, counts[k]); im.instanceMatrix.needsUpdate = true; }
  }
}

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v; const rk = k[0], rv = v[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      while (true) {
        let l = 2 * i + 1, r = l + 1, m = i, mk = lk;
        if (l < n && k[l] < mk) { m = l; mk = k[l]; }
        if (r < n && k[r] < mk) { m = r; mk = k[r]; }
        if (m === i) break;
        k[i] = k[m]; v[i] = v[m]; i = m;
      }
      k[i] = lk; v[i] = lv;
    }
    return [rk, rv];
  }
}
