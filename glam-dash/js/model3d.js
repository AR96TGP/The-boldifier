/* Glam Dash: the 3D girl test (Settings → 3D girl).
   A low-poly body cut into rigid toy parts (torso, head, upper arms, forearms, thighs, shins) hung on joints,
   untextured so the game paints it: skin from the look, a grey base layer where the tank top and bike shorts are.
   The face is a decal with four frames: neutral, blink, happy, hurt. Loaded only when the setting is on. */
(function () {
  const PI = Math.PI;
  const LOADER = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js';
  const BASE = '#8b8e9c';
  let state = 'idle', promise = null, parts = null, faceTex = null;

  function script(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script ' + src));
      document.head.appendChild(s);
    });
  }

  /* where the face sits on the head, in body space (the model stands 3.09 tall, head centre about y 2.45) */
  const FACE = { x0: -0.55, w: 1.1, top: 2.604, h: 0.685, cellTop: 48 / 256, cellH: 160 / 256 };

  /* each part's triangles split into two groups: skin (0) and the grey base layer (1) */
  function prepare(root) {
    const out = {};
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry; /* positions + indices from the cutter */
      const pos = g.attributes.position, idx = g.index.array;
      const wp = new THREE.Vector3(), pivot = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const skinT = [], baseT = [];
      for (let t = 0; t < idx.length; t += 3) {
        let cy = 0;
        for (let k = 0; k < 3; k++) cy += pos.getY(idx[t + k]);
        cy = cy / 3 + pivot.y;
        let base = false;
        if (o.name === 'torso') base = cy < 1.7;
        else if (o.name.startsWith('thigh')) base = cy > 0.56;
        (base ? baseT : skinT).push(idx[t], idx[t + 1], idx[t + 2]);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', pos.clone());
      geo.setIndex(skinT.concat(baseT));
      geo.addGroup(0, skinT.length, 0); geo.addGroup(skinT.length, baseT.length, 1);
      geo.computeVertexNormals();
      /* the outline shell: the same mesh pushed out along its smooth normals */
      /* normals are smoothed over neighbours first, so small folds (the nose, the neckline) don't poke the shell through the skin */
      const shell = geo.clone(), sp = shell.attributes.position, w = 0.028, n = sp.count, gi = geo.index.array;
      let nrm = Float32Array.from(geo.attributes.normal.array);
      const nb = Array.from({ length: n }, () => new Set());
      for (let t = 0; t < gi.length; t += 3) for (let k = 0; k < 3; k++) { nb[gi[t + k]].add(gi[t + (k + 1) % 3]); nb[gi[t + k]].add(gi[t + (k + 2) % 3]); }
      for (let it = 0; it < 6; it++) {
        const nx = new Float32Array(nrm.length);
        for (let i = 0; i < n; i++) {
          let x = nrm[i * 3], y = nrm[i * 3 + 1], z = nrm[i * 3 + 2];
          nb[i].forEach(j => { x += nrm[j * 3]; y += nrm[j * 3 + 1]; z += nrm[j * 3 + 2]; });
          const l = Math.hypot(x, y, z) || 1; nx[i * 3] = x / l; nx[i * 3 + 1] = y / l; nx[i * 3 + 2] = z / l;
        }
        nrm = nx;
      }
      for (let i = 0; i < n; i++) sp.setXYZ(i, sp.getX(i) + nrm[i * 3] * w, sp.getY(i) + nrm[i * 3 + 1] * w, sp.getZ(i) + nrm[i * 3 + 2] * w);
      shell.clearGroups();
      geo.userData.shared = shell.userData.shared = true; /* cached across builds: never disposed with a character */
      out[o.name] = { geo, shell, pivot: pivot.clone() };
    });
    /* the face decal: the front of the head, mapped flat onto one frame of the atlas */
    const h = out.head, hp = h.geo.attributes.position, hn = h.geo.attributes.normal, hi = h.geo.index.array;
    const P = [], N = [], UV = [];
    const v = new THREE.Vector3();
    for (let t = 0; t < hi.length; t += 3) {
      let ok = true;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(hp, hi[t + k]).add(h.pivot);
        if (v.z < 0.12 || Math.abs(v.x) > 0.6 || v.y < 1.88 || v.y > 2.66) ok = false;
      }
      if (!ok) continue;
      for (let k = 0; k < 3; k++) {
        const i = hi[t + k];
        v.fromBufferAttribute(hp, i);
        const by = v.y + h.pivot.y;
        P.push(v.x + hn.getX(i) * 0.006, v.y + hn.getY(i) * 0.006, v.z + hn.getZ(i) * 0.006);
        N.push(hn.getX(i), hn.getY(i), hn.getZ(i));
        UV.push((v.x - FACE.x0) / FACE.w, 1 - (FACE.cellTop + (FACE.top - by) / FACE.h * FACE.cellH));
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    fg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    fg.userData.shared = true;
    out.face = { geo: fg };
    return out;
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
        parts = prepare(gltf.scene);
        tex.repeat.set(0.25, 1); tex.anisotropy = 4; faceTex = tex;
        state = 'ready';
      })
      .catch(e => { state = 'failed'; promise = null; console.warn('3D girl could not load', e); });
    return promise;
  }

  const wanted = () => !!(GD.Save && GD.Save.prefs && GD.Save.prefs.m3d);
  const active = g => wanted() && g !== 'm' && state === 'ready';

  /* Builds the 3D body into the procedural character's body and head groups and returns its rig. */
  let OUT3 = null;
  function attach(body, head, M, OUT, skinC) {
    /* the outline shell sits a little behind in depth, so it only shows around the silhouette, not through small dents */
    if (!OUT3) { OUT3 = OUT.clone(); OUT3.polygonOffset = true; OUT3.polygonOffsetFactor = 3; OUT3.polygonOffsetUnits = 40; }
    const skin = M(skinC), base = M(BASE);
    const mats = [skin, base];
    const mk = (name, parent, x, y, z) => {
      const p = parts[name], g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
      const m = new THREE.Mesh(p.geo, mats); g.add(m);
      g.add(new THREE.Mesh(p.shell, OUT3));
      return g;
    };
    const rel = (a, b) => [parts[a].pivot.x - parts[b].pivot.x, parts[a].pivot.y - parts[b].pivot.y, parts[a].pivot.z - parts[b].pivot.z];
    const pv = n => parts[n].pivot;
    const rig = { thigh: [], shin: [], uarm: [], farm: [] };
    mk('torso', body, pv('torso').x, pv('torso').y, pv('torso').z);
    /* index 0 is her right (-x), 1 her left, the same order as the procedural rig */
    for (const n of ['R', 'L']) {
      const th = mk('thigh' + n, body, pv('thigh' + n).x, pv('thigh' + n).y, pv('thigh' + n).z);
      rig.thigh.push(th); rig.shin.push(mk('shin' + n, th, ...rel('shin' + n, 'thigh' + n)));
      const ua = mk('uarm' + n, body, pv('uarm' + n).x, pv('uarm' + n).y, pv('uarm' + n).z);
      ua.userData.s = n === 'L' ? 1 : -1;
      rig.uarm.push(ua); rig.farm.push(mk('farm' + n, ua, ...rel('farm' + n, 'uarm' + n)));
    }
    /* the head hangs in the procedural head group (centre y 2.45) so hair, hats and piercings sit on it as before */
    mk('head', head, pv('head').x - head.position.x, pv('head').y - head.position.y, pv('head').z - head.position.z);
    const tex = faceTex.clone(); tex.needsUpdate = true;
    const fm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const face = new THREE.Mesh(parts.face.geo, fm);
    face.position.set(pv('head').x - head.position.x, pv('head').y - head.position.y, pv('head').z - head.position.z);
    face.renderOrder = 2; head.add(face);
    rig.extra = [fm, tex]; rig.tex = tex;
    rig.expr = 0; rig.exprT = 0;
    rig.setExpr = (i, t) => { rig.expr = i; rig.exprT = t || 0; };
    return rig;
  }

  /* drives the joints with the same swing as the procedural character, plus knees and elbows */
  function pose(rig, t, dt, run, dance, closed) {
    const ph = t * 11;
    rig.thigh.forEach((l, i) => {
      const a = Math.sin(ph + (i ? PI : 0));
      l.rotation.x = a * 0.7 * run;
      rig.shin[i].rotation.x = run * (0.2 + 0.7 * Math.max(0, Math.cos(ph + (i ? PI : 0))));
    });
    rig.uarm.forEach((a, i) => {
      const s = a.userData.s;
      a.rotation.z = -s * (0.5 - 0.03 * Math.sin(t * 2) * (1 - run));
      a.rotation.x = Math.sin(ph + (i ? 0 : PI)) * 0.85 * run;
      rig.farm[i].rotation.x = -0.15 - 0.55 * run;
    });
    if (dance) {
      const b = Math.sin(t * 6.2);
      rig.uarm.forEach((a, i) => { a.rotation.z = a.userData.s * (-0.2 + 0.9 * Math.abs(Math.sin(t * 3.1 + i * PI))); a.rotation.x = -0.4 * Math.abs(b); rig.farm[i].rotation.x = -0.5; });
    }
    /* face: hurt and happy hold for a moment, blink otherwise */
    if (rig.exprT > 0) rig.exprT -= dt;
    let f = rig.exprT > 0 ? rig.expr : 0;
    if (!f && dance && Math.sin(t * 1.3) > 0.2) f = 2;
    if (!f && closed) f = 1;
    rig.tex.offset.x = f * 0.25;
  }

  GD.Model3D = { load, active, wanted, attach, pose, get state() { return state; } };
})();
