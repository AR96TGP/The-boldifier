/* Glam Dash: builds the 3D world for each level.
   Every arena is described by a signed distance function (negative inside the floor), so the same
   movement, wall and spawn code works for a circle, an oval, a hexagon, a ring or a square. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3;
  const WALL = 0.75; /* how far inside the floor's edge the wall stops you */

  /* ---------- shapes ---------- */
  function sdfOf(s) {
    switch (s.type) {
      case 'ellipse': return (x, z) => {
        const k = Math.hypot(x / s.rx, z / s.rz), gx = x / (s.rx * s.rx), gz = z / (s.rz * s.rz), g = Math.hypot(gx, gz);
        return g < 1e-6 ? -Math.min(s.rx, s.rz) : (k - 1) * k / g;
      };
      case 'hex': return (x, z) => {
        let px = Math.abs(x), pz = Math.abs(z);
        const d = Math.min(-0.866025404 * px + 0.5 * pz, 0);
        px -= 2 * d * -0.866025404; pz -= 2 * d * 0.5;
        px -= Math.max(-0.577350269 * s.r, Math.min(0.577350269 * s.r, px)); pz -= s.r;
        return Math.hypot(px, pz) * Math.sign(pz);
      };
      case 'ring': return (x, z) => { const L = Math.hypot(x, z); return Math.max(L - s.r, s.hole - L); };
      case 'square': return (x, z) => {
        const qx = Math.abs(x) - (s.h - s.c), qz = Math.abs(z) - (s.h - s.c);
        return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - s.c;
      };
      default: return (x, z) => Math.hypot(x, z) - s.r;
    }
  }
  const extent = s => s.type === 'ellipse' ? Math.max(s.rx, s.rz) : s.type === 'hex' ? s.r * 1.16 : s.type === 'square' ? s.h * 1.42 : s.r;

  /* evenly spaced points along the floor's edge (inner = the hole's edge of a ring) */
  function edgePath(sdf, s, inner) {
    const N = 720, raw = [], big = extent(s) + 4;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, cx = Math.cos(a), cz = Math.sin(a);
      let lo = inner ? 0 : (s.type === 'ring' ? s.hole + 0.5 : 0), hi = inner ? s.hole + 0.5 : big;
      const sl = Math.sign(sdf(cx * lo, cz * lo));
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (Math.sign(sdf(cx * m, cz * m)) === sl) lo = m; else hi = m; }
      raw.push([cx * lo, cz * lo]);
    }
    const cum = [0];
    for (let i = 1; i <= N; i++) { const a = raw[i - 1], b = raw[i % N]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = cum[N];
    return {
      L,
      /* point and outward normal (away from the playable floor) at a fraction u of the way round */
      at(u) {
        const d = ((u % 1) + 1) % 1 * L; let i = 0;
        while (i < N - 1 && cum[i + 1] < d) i++;
        const a = raw[i], b = raw[(i + 1) % N], f = (d - cum[i]) / ((cum[i + 1] - cum[i]) || 1);
        const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
        const e = 0.02, gx = sdf(x + e, z) - sdf(x - e, z), gz = sdf(x, z + e) - sdf(x, z - e), g = Math.hypot(gx, gz) || 1;
        return { x, z, nx: gx / g, nz: gz / g };
      }
    };
  }

  /* ---------- see-through scenery ----------
     Scenery that stands between the camera and the player is screen-door faded so she is never hidden.
     game.js fills the uniforms every frame (camera, her chest, on only in the play view). */
  const SEE = { uCam: { value: new V() }, uTgt: { value: new V() }, uOn: { value: 0 } };
  GD.SeeThru = SEE;
  function seeThru(mat) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uSeeCam = SEE.uCam; sh.uniforms.uSeeTgt = SEE.uTgt; sh.uniforms.uSeeOn = SEE.uOn;
      sh.vertexShader = 'varying vec3 vSeeW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 seeW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          seeW = instanceMatrix * seeW;
        #endif
        vSeeW = (modelMatrix * seeW).xyz;`);
      sh.fragmentShader = 'varying vec3 vSeeW;\nuniform vec3 uSeeCam;\nuniform vec3 uSeeTgt;\nuniform float uSeeOn;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uSeeOn > 0.5 && vSeeW.y > 0.12) {
          vec3 sd = uSeeTgt - uSeeCam; float sl = length(sd); vec3 sdir = sd / sl;
          vec3 rel = vSeeW - uSeeCam; float tt = dot(rel, sdir);
          if (tt > 0.0 && tt < sl - 0.7) {
            float r = length(rel - sdir * tt), R = mix(0.5, 2.1, tt / sl);
            float f = smoothstep(R, R * 0.55, r) * 0.82;
            vec2 g = mod(floor(gl_FragCoord.xy), 4.0), g2 = floor(g * 0.5), g1 = mod(g, 2.0);
            float b = fract(g2.x * 0.5 + g2.y * g2.y * 0.75) * 0.25 + fract(g1.x * 0.5 + g1.y * g1.y * 0.75);
            if (b < f) discard;
          }
        }`);
    };
    mat.customProgramCacheKey = () => 'seeThru';
    return mat;
  }

  GD.Arena = {
    WALL, seeThru,
    get BUILD() { return BUILD; },
    build(world, ctx) {
      const { S, OUTLINE } = ctx;
      const shape = world.shape, sdf = sdfOf(shape), ext = extent(shape);
      const group = new THREE.Group();
      const rocks = [], updaters = [];
      const stdRaw = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.85 }, o || {}));
      const std = (c, o) => seeThru(stdRaw(c, o));
      const glow = (c, o) => seeThru(new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {})));
      const OUT_D = seeThru(OUTLINE.clone());
      const outl = (mesh, k) => { const o = new THREE.Mesh(mesh.geometry, OUT_D); o.scale.setScalar(k); mesh.add(o); return mesh; };
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V(), p = new V(), col = new THREE.Color(), UP = new V(0, 1, 0);
      const outer = edgePath(sdf, shape, false), inner = shape.type === 'ring' ? edgePath(sdf, shape, true) : null;
      const seed = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
      const env = { world, group, sdf, rocks, ext, outer, inner, tiles: null, pylons: [], speakers: [], WALL };

      /* ---------- floor ---------- */
      const cells = [];
      const R = Math.ceil(ext + 1);
      for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (sdf(x, z) < 0.35) cells.push([x, z]);
      const ti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.4, 0.98), stdRaw(0xffffff), cells.length);
      const base = [];
      cells.forEach(([x, z], i) => {
        m4.makeTranslation(x, -0.2 + (Math.abs(x * 7 + z * 13) % 3) * 0.006, z); ti.setMatrixAt(i, m4);
        col.set(((x + z) & 1) ? world.floor[0] : world.floor[1]).offsetHSL((Math.abs(x * 31 + z * 17) % 10) / 500, 0, (Math.abs(x * 13 + z * 7) % 10) / 250 - 0.02);
        ti.setColorAt(i, col); base.push(col.clone());
      });
      group.add(ti);
      env.tiles = { mesh: ti, cells, base };

      /* ---------- the island under the floor: stepped slabs following the outline ---------- */
      const slab = (grow, y, depth, color, scale) => {
        const pts = [], hole = [], n = 96;
        for (let i = 0; i < n; i++) { const e = outer.at(i / n); pts.push(new THREE.Vector2((e.x + e.nx * grow) * scale, (e.z + e.nz * grow) * scale)); }
        const sh = new THREE.Shape(pts);
        if (inner) {
          for (let i = 0; i < n; i++) { const e = inner.at(1 - i / n); hole.push(new THREE.Vector2(e.x + e.nx * grow, e.z + e.nz * grow)); }
          sh.holes.push(new THREE.Path(hole));
        }
        const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 }).rotateX(PI / 2);
        const m = new THREE.Mesh(g, stdRaw(color)); m.position.y = y; group.add(m); return m;
      };

      /* ---------- shared decor helpers ---------- */
      /* instanced blobs along an edge: hedges, rocks, snow drifts, crystals */
      const edgeRow = (path, spacing, offset, geo, mat, colors, opts) => {
        const n = Math.max(8, Math.round(path.L / spacing)), o = opts || {};
        const mesh = new THREE.InstancedMesh(geo, mat, n), ol = o.outline ? new THREE.InstancedMesh(geo, OUT_D, n) : null;
        for (let i = 0; i < n; i++) {
          const e = path.at(i / n), s = (o.size || 1) * (0.85 + seed(i, 1) * 0.3);
          p.set(e.x + e.nx * offset, (o.y || 0.45) * s, e.z + e.nz * offset);
          q.setFromAxisAngle(UP, Math.atan2(e.nx, e.nz) + (o.spin ? seed(i, 2) * TAU : 0));
          sc.set(s * (o.sx || 1.05), s * (o.sy || 0.85), s * (o.sz || 0.9));
          m4.compose(p, q, sc); mesh.setMatrixAt(i, m4);
          if (ol) { sc.multiplyScalar(1.07); m4.compose(p, q, sc); ol.setMatrixAt(i, m4); }
          mesh.setColorAt(i, col.set(colors[i % colors.length]));
        }
        if (ol) group.add(ol);
        group.add(mesh); return { mesh, n };
      };
      /* little things scattered on the floor that don't block anything */
      const scatter = (geo, mat, n, colors, y) => {
        const mesh = new THREE.InstancedMesh(geo, mat, n);
        for (let i = 0; i < n; i++) {
          let x, z, k = 0;
          do { x = (seed(i, 3 + k) * 2 - 1) * ext; z = (seed(i, 7 + k) * 2 - 1) * ext; k++; } while (sdf(x, z) > -1.5 && k < 20);
          p.set(x, y, z); q.setFromAxisAngle(UP, seed(i, 5) * TAU); sc.set(1, 1, 1); m4.compose(p, q, sc); mesh.setMatrixAt(i, m4);
          if (colors) mesh.setColorAt(i, col.set(colors[i % colors.length]));
        }
        group.add(mesh); return mesh;
      };
      const rock = (x, z, r, mesh) => { rocks.push({ x, z, r }); if (mesh) group.add(mesh); };

      /* ---------- per-world scenery ---------- */
      const B = BUILD[world.id] || BUILD.meadow;
      B({ env, group, std, stdRaw, glow, outl, edgeRow, scatter, rock, slab, outer, inner, sdf, ext, seed, updaters, S, col, m4, p, q, sc, UP });

      env.update = (t, dt) => { for (const f of updaters) f(t, dt); };
      env.dispose = keep => {
        group.traverse(o => {
          if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          ms.forEach(m => { if (!keep.has(m)) m.dispose(); });
        });
        if (group.parent) group.parent.remove(group);
      };
      return env;
    }
  };

  /* ================= the worlds ================= */
  const BUILD = {
    /* Meadow Isle: the original sky island */
    meadow(k) {
      const { group, std, outl, edgeRow, scatter, rock, slab, outer } = k;
      slab(0.9, -0.12, 0.6, 0x58b845, 1); slab(0.7, -0.72, 1.4, 0x8f5a3c, 1); slab(0.4, -2.1, 2.6, 0xa86f4c, 0.7); slab(0, -4.6, 3, 0x9a6444, 0.38);
      edgeRow(outer, 1.55, 0.75, new THREE.IcosahedronGeometry(1, 1), std(0xffffff, { roughness: 0.8 }), ['#3fae4a', '#47b851'], { outline: true });
      edgeRow(outer, 0.8, 0.45, new THREE.IcosahedronGeometry(0.12, 0), std(0xffffff, { roughness: 0.6 }), ['#ff6fb5', '#ffffff', '#ffe066', '#ff9ad5'], { y: 1.05, sx: 1, sy: 1, sz: 1 });
      for (const [x, z] of [[8.5, -4.5], [-8.5, 4.5], [-2.5, -9.5], [3, 9.5]]) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), std(0xb9b2c8)); m.position.set(x, 0.5, z); m.scale.set(1, 0.85, 1); m.rotation.y = x;
        outl(m, 1.07); rock(x, z, 1.0, m);
        const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), std(0x5fbf4a)); top.position.set(x + 0.2, 1.25, z - 0.1); group.add(top);
      }
      scatter(new THREE.ConeGeometry(0.07, 0.28, 4), std(0x3f9e36), 80, null, 0.12);
      scatter(new THREE.IcosahedronGeometry(0.09, 0), std(0xffffff), 50, ['#ff6fb5', '#ffffff', '#ffe066', '#9fe3ff'], 0.08);
      /* floating islands and clouds far below and around */
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU + 0.4, d = 30 + k.seed(i, 9) * 16, g = new THREE.Group();
        g.position.set(Math.cos(a) * d, -9 + k.seed(i, 4) * 12, Math.sin(a) * d);
        const s = 1.5 + k.seed(i, 6) * 1.7;
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(s, s * 0.9, 0.6, 8), std(0x7ddc5a)));
        const b = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.9, 0.4, s * 1.6, 8), std(0xa86f4c)); b.position.y = -s * 0.8 - 0.3; g.add(b);
        if (i % 2) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(s * 0.45, 0), std(0x47b851)); tr.position.y = s * 0.55; g.add(tr); }
        group.add(g);
      }
      clouds(k, 0xffffff, 14, -14, -6);
    },

    /* Coral Cove: an oval beach at sunset, in a shining sea */
    coral(k) {
      const { group, std, glow, outl, edgeRow, scatter, rock, slab, outer, updaters, seed } = k;
      slab(1.1, -0.1, 0.5, 0xe9bd72, 1); slab(2.2, -0.45, 0.7, 0xd9a85e, 1);
      /* the sea, with a ring of foam around the beach */
      const sea = new THREE.Mesh(new THREE.CircleGeometry(150, 48).rotateX(-PI / 2), std(0x33bfcf, { roughness: 0.35, metalness: 0.1, emissive: 0x0a4a66, emissiveIntensity: 0.4 }));
      sea.position.y = -0.55; group.add(sea);
      const foam = edgeRow(outer, 0.9, 2.6, new THREE.IcosahedronGeometry(0.42, 0), std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.2 }), ['#ffffff', '#e8fbff'], { y: -0.45, sy: 0.25, spin: true });
      updaters.push(t => { sea.position.y = -0.55 + Math.sin(t * 0.8) * 0.05; foam.mesh.position.y = Math.sin(t * 0.8) * 0.05; });
      /* the low sun and its sparkle on the water */
      const sun = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 12), glow(0xffd27a)); sun.position.set(-70, 7, -95); group.add(sun);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(13, 20, 12), glow(0xffa35a, { transparent: true, opacity: 0.35 })); halo.position.copy(sun.position); group.add(halo);
      const glint = new THREE.Mesh(new THREE.PlaneGeometry(14, 90).rotateX(-PI / 2), glow(0xffe3a0, { transparent: true, opacity: 0.35, depthWrite: false })); glint.position.set(-40, -0.5, -55); glint.rotation.y = -0.6; group.add(glint);
      /* pebbles and coral along the edge, palms every few steps */
      edgeRow(outer, 1.3, 0.85, new THREE.DodecahedronGeometry(0.7, 0), std(0xffffff), ['#cdb8a0', '#bfa88e', '#d8c4ab'], { outline: true, y: 0.3, sy: 0.6, spin: true });
      edgeRow(outer, 2.1, 0.35, new THREE.ConeGeometry(0.22, 0.75, 5), std(0xffffff, { roughness: 0.5 }), ['#ff6f91', '#ff9f6b', '#c86bff'], { y: 0.45, sx: 1, sy: 1, sz: 1, spin: true });
      const n = Math.round(outer.L / 7.5);
      for (let i = 0; i < n; i++) {
        const e = outer.at((i + 0.3) / n);
        palm(k, e.x + e.nx * 1.5, e.z + e.nz * 1.5, 2.6 + seed(i, 3) * 1.2, seed(i, 4) * TAU);
      }
      /* sand castles and rocks to trick enemies into */
      [[-9.5, -3.5], [9.5, 3.5]].forEach(([x, z]) => {
        const g = new THREE.Group(); g.position.set(x, 0, z);
        const sand = std(0xf0c47a);
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 1.1, 8), sand); tw.position.y = 0.55; outl(tw, 1.06); g.add(tw);
        for (let j = 0; j < 4; j++) { const a = j / 4 * TAU, c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.6, 6), sand); c.position.set(Math.cos(a) * 0.6, 1.35, Math.sin(a) * 0.6); g.add(c); }
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 3), std(0xff4fa3)); fl.position.set(0, 1.9, 0); fl.rotation.z = -PI / 2; g.add(fl);
        rock(x, z, 1.05, g);
      });
      [[-2.5, 6.5], [3.5, -6.8]].forEach(([x, z]) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), std(0x9c8a9e)); m.position.set(x, 0.45, z); m.scale.set(1.1, 0.8, 1); outl(m, 1.07); rock(x, z, 0.95, m);
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), std(0xff7a59)); st.position.set(x + 0.3, 1.1, z); st.scale.set(1, 0.4, 1); group.add(st);
      });
      scatter(new THREE.TorusGeometry(0.16, 0.06, 4, 8).rotateX(PI / 2), std(0xffffff), 26, ['#ffe0ef', '#fff6d8', '#ffd0b8'], 0.05);
      /* a pirate ship far out at sea */
      const ship = new THREE.Group(); ship.position.set(55, -0.5, -70); ship.rotation.y = 0.6;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 2.6), std(0x6b3f2a)); hull.position.y = 0.8; ship.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 5), std(0x4a2b1c)); mast.position.y = 4.5; ship.add(mast);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.5), std(0xfff1dc, { side: THREE.DoubleSide })); sail.position.set(0, 4.6, 0.2); ship.add(sail);
      group.add(ship);
      updaters.push(t => { ship.position.y = -0.5 + Math.sin(t * 0.9) * 0.2; ship.rotation.z = Math.sin(t * 0.7) * 0.05; });
      clouds(k, 0xffc4a8, 10, 4, 14);
    },

    /* Glitter Grotto: a hexagon of dark stone ringed with glowing crystals */
    grotto(k) {
      const { env, group, std, glow, outl, edgeRow, scatter, rock, slab, outer, updaters, seed } = k;
      slab(0.9, -0.12, 0.6, 0x3a2c66, 1); slab(0.6, -0.72, 2, 0x2c2152, 1); slab(0.2, -2.7, 3, 0x241a44, 0.6);
      const cry = c => std(c, { emissive: c, emissiveIntensity: 0.55, roughness: 0.3 });
      const crystal = new THREE.ConeGeometry(0.45, 2.2, 5);
      edgeRow(outer, 1.35, 1.0, new THREE.DodecahedronGeometry(0.9, 0), std(0x3a2d5e), ['#3a2d5e', '#45366e'], { outline: true, y: 0.4, sy: 0.75, spin: true });
      edgeRow(outer, 1.7, 0.85, crystal, glow(0xffffff), ['#ff5fd2', '#4ff0e0', '#a77bff', '#ff8af0'], { y: 1.0, sx: 0.9, sy: 0.95, sz: 0.9, spin: true });
      /* the glowing stones in the floor */
      const t = env.tiles;
      t.cells.forEach(([x, z], i) => { if (seed(x * 3 + 1, z * 5 + 2) < 0.06) { const c = new THREE.Color(['#7a5cff', '#c45cff', '#3fd8d0'][i % 3]); t.mesh.setColorAt(i, c); t.base[i] = c; } });
      /* giant crystals around the cave */
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU + 0.2, d = 22 + seed(i, 2) * 20, h = 8 + seed(i, 3) * 14;
        const m = new THREE.Mesh(new THREE.ConeGeometry(1.4 + seed(i, 4) * 1.6, h, 5), cry(new THREE.Color(['#ff5fd2', '#4ff0e0', '#a77bff'][i % 3]).getHex()));
        m.position.set(Math.cos(a) * d, -6 + h / 2 + seed(i, 5) * 3, Math.sin(a) * d); m.rotation.set((seed(i, 6) - 0.5) * 0.5, 0, (seed(i, 7) - 0.5) * 0.5); group.add(m);
        const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + seed(i, 8) * 3, 0), std(0x231a3e)); rk.position.set(m.position.x * 1.05, -7, m.position.z * 1.05); group.add(rk);
      }
      /* laser gates: three spokes, a pylon at each end */
      const pyM = std(0x6b5aa8, { roughness: 0.4 });
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * TAU + PI / 6, ends = [3.4, 10.2].map(d => ({ x: Math.cos(a) * d, z: Math.sin(a) * d }));
        const pair = [];
        ends.forEach(e => {
          const g = new THREE.Group(); g.position.set(e.x, 0, e.z);
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.4, 6), pyM); b.position.y = 0.7; outl(b, 1.08); g.add(b);
          const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), cry(0x4ff0e0)); c.position.y = 1.75; g.add(c);
          rock(e.x, e.z, 0.6, g); pair.push({ x: e.x, z: e.z, gem: c });
        });
        env.pylons.push(pair);
      }
      /* drifting sparkles */
      const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), glow(0xffffff), 70), mp = [];
      for (let i = 0; i < 70; i++) { mp.push([(seed(i, 1) * 2 - 1) * 16, seed(i, 2) * 8, (seed(i, 3) * 2 - 1) * 16, 0.3 + seed(i, 4) * 0.5]); motes.setColorAt(i, new THREE.Color(['#ff9af0', '#9ffff4', '#d6c2ff'][i % 3])); }
      group.add(motes);
      const pl1 = new THREE.PointLight(0xff5fd2, 0.9, 28), pl2 = new THREE.PointLight(0x4ff0e0, 0.9, 28);
      pl1.position.set(-9, 4, -6); pl2.position.set(9, 4, 6); group.add(pl1, pl2);
      updaters.push((tt) => {
        const m = k.m4;
        for (let i = 0; i < 70; i++) { const v = mp[i]; const y = (v[1] + tt * v[3]) % 8; m.makeTranslation(v[0] + Math.sin(tt * 0.5 + i) * 0.4, y, v[2]); motes.setMatrixAt(i, m); }
        motes.instanceMatrix.needsUpdate = true;
        pl1.intensity = 0.8 + Math.sin(tt * 1.3) * 0.2; pl2.intensity = 0.8 + Math.cos(tt * 1.1) * 0.2;
      });
    },

    /* Frosty Peaks: a ring of snow around a frozen fountain, mountains all around */
    frost(k) {
      const { env, group, std, glow, outl, edgeRow, scatter, rock, slab, outer, inner, updaters, seed } = k;
      slab(0.9, -0.12, 0.6, 0xdfe9f7, 1); slab(0.7, -0.72, 1.6, 0x9fb0cc, 1); slab(0.3, -2.3, 3, 0x8797b8, 0.65); slab(0, -5.3, 3, 0x7a8aab, 0.35);
      edgeRow(outer, 1.5, 0.8, new THREE.IcosahedronGeometry(1, 1), std(0xffffff, { roughness: 0.9 }), ['#ffffff', '#eef5ff'], { outline: true, sy: 0.7 });
      edgeRow(inner, 1.3, 0.7, new THREE.IcosahedronGeometry(0.8, 1), std(0xffffff, { roughness: 0.9 }), ['#ffffff', '#eef5ff'], { outline: true, sy: 0.6 });
      const n = Math.round(outer.L / 4.6);
      for (let i = 0; i < n; i++) { const e = outer.at((i + 0.5) / n); pine(k, e.x + e.nx * 1.9, e.z + e.nz * 1.9, 1.6 + seed(i, 2) * 0.9); }
      /* the frozen fountain in the middle (it fills the hole, so it is a wall) */
      const ice = std(0xbfe8ff, { roughness: 0.15, metalness: 0.1, emissive: 0x3f8fd0, emissiveIntensity: 0.25 });
      const stone = std(0xc9d3e6);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, 0.9, 12), stone); b1.position.y = 0.2; outl(b1, 1.03); group.add(b1);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 12), ice); b2.position.y = 0.7; group.add(b2);
      const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.4, 8), stone); b3.position.y = 1.6; group.add(b3);
      const b4 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.9, 0.4, 10), ice); b4.position.y = 2.9; group.add(b4);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.0, 6), ice); spike.position.y = 4.0; group.add(spike);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 5, 16, 1, true), std(0x9fb0cc, { side: THREE.DoubleSide })); base.position.y = -2.5; group.add(base);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 5), ice); c.position.set(Math.cos(a) * 1.55, 2.45, Math.sin(a) * 1.55); c.rotation.x = PI; group.add(c); }
      /* ice blocks to trick enemies into */
      [[-9.6, 3.2], [9.6, -3.2], [0, -9.8]].forEach(([x, z]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.5), ice); m.position.set(x, 0.55, z); m.rotation.y = x; outl(m, 1.06); rock(x, z, 0.95, m);
      });
      scatter(new THREE.IcosahedronGeometry(0.16, 0), std(0xffffff), 40, null, 0.05);
      /* mountains */
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU + 0.3, d = 45 + seed(i, 1) * 30, h = 18 + seed(i, 2) * 22, r = 10 + seed(i, 3) * 10;
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), std(0x8f9fc4)); m.position.set(Math.cos(a) * d, -14 + h / 2, Math.sin(a) * d); group.add(m);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 6), std(0xffffff)); cap.position.set(m.position.x, -14 + h - h * 0.21 + 0.05, m.position.z); group.add(cap);
      }
      /* falling snow */
      const N = 160, snow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), glow(0xffffff), N), sp = [];
      for (let i = 0; i < N; i++) sp.push([(seed(i, 1) * 2 - 1) * 20, seed(i, 2) * 12, (seed(i, 3) * 2 - 1) * 20, 0.6 + seed(i, 4) * 0.8]);
      group.add(snow);
      updaters.push(tt => {
        const m = k.m4;
        for (let i = 0; i < N; i++) { const v = sp[i]; const y = 12 - ((12 - v[1] + tt * v[3]) % 12); m.makeTranslation(v[0] + Math.sin(tt + i) * 0.5, y, v[2]); snow.setMatrixAt(i, m); }
        snow.instanceMatrix.needsUpdate = true;
      });
      clouds(k, 0xffffff, 10, -16, -9);
    },

    /* Neon Rooftop: a dance floor on top of a skyscraper at midnight */
    neon(k) {
      const { env, group, std, glow, outl, edgeRow, rock, slab, outer, updaters, seed, ext } = k;
      slab(0.6, -0.12, 0.5, 0x3a2c6e, 1); slab(0.6, -0.62, 60, 0x241a46, 1);
      /* windows down the side of our building */
      const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 0.9), glow(0xffffff), 400); let wi = 0;
      for (let i = 0; i < 80 && wi < 400; i++) {
        const e = outer.at(i / 80);
        for (let f = 0; f < 5 && wi < 400; f++) {
          if (seed(i, f) < 0.35) continue;
          k.p.set(e.x + e.nx * 0.62, -2 - f * 2.2, e.z + e.nz * 0.62); k.q.setFromAxisAngle(k.UP, Math.atan2(e.nx, e.nz)); k.sc.set(1, 1, 1);
          k.m4.compose(k.p, k.q, k.sc); win.setMatrixAt(wi, k.m4); win.setColorAt(wi, new THREE.Color(['#ffd27a', '#ff7ad9', '#7ae8ff', '#fff2c8'][wi % 4])); wi++;
        }
      }
      win.count = wi; group.add(win);
      /* glowing railing: posts and neon tubes */
      edgeRow(outer, 1.6, 0.4, new THREE.CylinderGeometry(0.08, 0.08, 1.1, 5), std(0x5a4a8a), ['#5a4a8a'], { y: 0.55, sx: 1, sy: 1, sz: 1 });
      const n = Math.round(outer.L / 0.8), tubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.09, 0.09), glow(0xffffff), n * 2);
      for (let i = 0; i < n; i++) {
        const a = outer.at(i / n), b = outer.at((i + 1) / n), ang = Math.atan2(-(b.z - a.z), b.x - a.x);
        for (let h = 0; h < 2; h++) {
          k.p.set((a.x + b.x) / 2 + a.nx * 0.4, 0.55 + h * 0.5, (a.z + b.z) / 2 + a.nz * 0.4); k.q.setFromAxisAngle(k.UP, ang); k.sc.set(1, 1, 1);
          k.m4.compose(k.p, k.q, k.sc); tubes.setMatrixAt(i * 2 + h, k.m4); tubes.setColorAt(i * 2 + h, new THREE.Color(h ? '#ff3fd0' : '#3fe8ff'));
        }
      }
      group.add(tubes);
      /* speakers in the four corners: the speaker-wave hazard comes from them */
      const spM = std(0x1d1636), coneM = std(0x3a2f5e), ringM = glow(0xff3fd0);
      for (let i = 0; i < 4; i++) {
        const a = PI / 4 + i * PI / 2, d = ext * 0.82, x = Math.cos(a) * d, z = Math.sin(a) * d;
        const g = new THREE.Group(); g.position.set(x * 1.06, 0, z * 1.06); g.rotation.y = Math.atan2(-x, -z);
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.6, 1.2), spM); box.position.y = 1.3; outl(box, 1.04); g.add(box);
        const cones = [];
        [[0, 1.85, 0.45], [0, 0.75, 0.6]].forEach(([cx, cy, r]) => {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 0.2, 14).rotateX(PI / 2), coneM); c.position.set(cx, cy, 0.62); g.add(c);
          const rg = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 4, 16), ringM); rg.position.set(cx, cy, 0.7); g.add(rg); cones.push(c);
        });
        group.add(g); env.speakers.push({ x: x * 0.98, z: z * 0.98, g, cones, pump: 0 });
      }
      updaters.push((tt, dt) => { for (const s of env.speakers) { s.pump = Math.max(0, s.pump - dt * 3); const b = 1 + 0.06 * Math.max(0, Math.sin(tt * 12.8)) + s.pump * 0.3; s.cones.forEach(c => c.scale.set(b, b, 1)); } });
      /* two neon pillars */
      [[-6.5, 5], [6.5, -5]].forEach(([x, z], i) => {
        const g = new THREE.Group(); g.position.set(x, 0, z);
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1.6, 8), std(0x2e2456)); b.position.y = 0.8; outl(b, 1.06); g.add(b);
        const rg = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 4, 20).rotateX(PI / 2), glow(i ? 0x3fe8ff : 0xff3fd0)); rg.position.y = 1.2; g.add(rg);
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), std(0xdfe6ff, { metalness: 0.8, roughness: 0.2, emissive: 0x6a5aff, emissiveIntensity: 0.3 })); ball.position.y = 2.1; g.add(ball);
        rock(x, z, 0.95, g);
        updaters.push(tt => { ball.rotation.y = tt * 1.5; });
      });
      /* the city skyline */
      const bm = std(0x1a1238), bw = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 1.1), glow(0xffffff), 900); let bi = 0;
      for (let i = 0; i < 34; i++) {
        const a = i / 34 * TAU + seed(i, 1) * 0.15, d = 30 + seed(i, 2) * 40, w = 5 + seed(i, 3) * 7, h = 20 + seed(i, 4) * 45, top = -26 + h;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bm); m.position.set(x, -26 + h / 2, z); m.rotation.y = -a; group.add(m);
        const nx = -Math.cos(a), nz = -Math.sin(a);
        for (let r = 0; r < 12 && bi < 900; r++) for (let c = 0; c < 4 && bi < 900; c++) {
          if (seed(i * 7 + r, c) < 0.45) continue;
          const lat = (c - 1.5) * (w / 4.5), y = top - 2 - r * 2.4;
          k.p.set(x + nx * (w / 2 + 0.05) - nz * lat, y, z + nz * (w / 2 + 0.05) + nx * lat); k.q.setFromAxisAngle(k.UP, Math.atan2(nx, nz)); k.sc.set(1, 1, 1);
          k.m4.compose(k.p, k.q, k.sc); bw.setMatrixAt(bi, k.m4); bw.setColorAt(bi, new THREE.Color(['#ffd27a', '#ff7ad9', '#7ae8ff', '#b59cff'][(i + r + c) % 4])); bi++;
        }
        if (i % 5 === 0) { const ant = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 4), glow(0xff3355)); ant.position.set(x, top + 1, z); group.add(ant); }
      }
      bw.count = bi; group.add(bw);
      /* stars and a big moon */
      const sg = new THREE.BufferGeometry(), sv = [];
      for (let i = 0; i < 300; i++) { const a = seed(i, 1) * TAU, e = 0.15 + seed(i, 2) * 1.2, d = 120; sv.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
      group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, sizeAttenuation: true })));
      const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 12), glow(0xf4ecff)); moon.position.set(60, 45, -90); group.add(moon);
      /* the dance floor glows: a slow colour wave runs across it (the tile hazard paints over it) */
      const t = env.tiles, pal = ['#ff3fd0', '#3fe8ff', '#a77bff', '#ffd23f'].map(c => new THREE.Color(c)), dark = new THREE.Color('#2a2050'), tmp = new THREE.Color();
      env.tileOverride = new Array(t.cells.length).fill(null);
      const pl1 = new THREE.PointLight(0xff3fd0, 0.8, 30), pl2 = new THREE.PointLight(0x3fe8ff, 0.8, 30);
      pl1.position.set(-8, 5, 6); pl2.position.set(8, 5, -6); group.add(pl1, pl2);
      let acc = 0;
      updaters.push((tt, dt) => {
        acc += dt; if (acc < 1 / 30) return; acc = 0;
        t.cells.forEach(([x, z], i) => {
          const o = env.tileOverride[i];
          if (o) { t.mesh.setColorAt(i, o); return; }
          const w = Math.sin(x * 0.45 + z * 0.3 - tt * 2.2) * 0.5 + 0.5, lit = ((x + z) & 1) ? w : 1 - w;
          tmp.copy(dark).lerp(pal[(Math.abs(x) + Math.abs(z * 2)) % 4], lit * lit * 0.5); t.mesh.setColorAt(i, tmp);
        });
        t.mesh.instanceColor.needsUpdate = true;
      });
    }
  };

  /* ---------- reusable scenery pieces ---------- */
  function clouds(k, color, n, y0, y1) {
    const m = k.std(color, { emissive: color, emissiveIntensity: 0.25 });
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(), a = i / n * TAU, d = 18 + k.seed(i, 11) * 22;
      g.position.set(Math.cos(a) * d, y0 + k.seed(i, 12) * (y1 - y0), Math.sin(a) * d);
      for (let j = 0; j < 4; j++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + k.seed(i * 4 + j, 13) * 1.1, 0), m); c.position.set(j * 1.8 - 2.7, k.seed(i, j) - 0.4, k.seed(j, i) * 1.6 - 0.8); g.add(c); }
      k.group.add(g);
    }
  }
  function palm(k, x, z, h, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    const trunkM = k.std(0x9a6a44), leafM = k.std(0x3fbf6a, { side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, h / 5 + 0.05, 6), trunkM); s.position.set(i * i * 0.025, h / 10 + i * h / 5, 0); s.rotation.z = -i * 0.05; g.add(s); }
    const top = new THREE.Group(); top.position.set(0.45, h, 0); g.add(top);
    for (let i = 0; i < 6; i++) {
      const l = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.9, 4), leafM); l.scale.set(1, 1, 0.25);
      l.position.set(Math.cos(i / 6 * TAU) * 0.75, -0.15, Math.sin(i / 6 * TAU) * 0.75); l.rotation.set(0, -i / 6 * TAU, PI / 2 + 0.35); l.rotation.order = 'YZX'; top.add(l);
    }
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), k.std(0x6b4128)); c.position.set(Math.cos(i * 2.1) * 0.2, -0.3, Math.sin(i * 2.1) * 0.2); top.add(c); }
    k.group.add(g);
    k.updaters.push(t => { top.rotation.z = Math.sin(t * 1.2 + x) * 0.05; });
  }
  function pine(k, x, z, s) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 5), k.std(0x7a5236)); tr.position.y = 0.25; g.add(tr);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 - i * 0.18, 0.8, 7), k.std(0x2f7a5a)); c.position.y = 0.75 + i * 0.45; g.add(c);
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.12, 0.35, 7), k.std(0xffffff)); w.position.y = 0.98 + i * 0.45; g.add(w);
    }
    k.group.add(g);
  }
})();
