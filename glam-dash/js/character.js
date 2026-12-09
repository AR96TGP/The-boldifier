/* Glam Dash: the low-poly character (girl or boy), built from the equipped items.
   build(look, { g: 'f'|'m', parts: [...] }) — parts limits what is built, for the shop's 3D item pictures:
   body, face, top, bottom, shoes, back, hair, head, glasses, piercing */
(function () {
  const PI = Math.PI, V = THREE.Vector3;
  const OUT = new THREE.MeshBasicMaterial({ color: 0x2a1638, side: THREE.BackSide });
  GD.OUTLINE = OUT;
  const shade = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString();
  GD.shade = shade;
  /* smooth everything: each shape gets about three times the segments, boxes get rounded edges and corners,
     and materials are smooth-shaded (see M) */
  const Q = 3, seg = (n, lo) => Math.max(Math.round((n || 8) * Q), lo);
  const Cyl = (a, b, h, n, o) => new THREE.CylinderGeometry(a, b, h, seg(n, 24), 1, !!o);
  const CylG = (a, b, h, n, hs, o, ts, tl) => new THREE.CylinderGeometry(a, b, h, seg(n, 24), hs || 1, !!o, ts, tl);
  const Tor = (R, t, rs, ts, arc) => new THREE.TorusGeometry(R, t, seg(rs, 12), seg(ts, 32), arc);
  const Sph = (r, w, h, ps, pl, ts, tl) => new THREE.SphereGeometry(r, seg(w, 24), seg(h, 14), ps, pl, ts, tl);
  const Cone = (r, h, n) => new THREE.ConeGeometry(r, h, seg(n, 16));
  const Ico = (r, d) => new THREE.IcosahedronGeometry(r, Math.min(5, Math.max((d || 0) + 2, 3)));
  /* a box with rounded edges: a subdivided box whose points are pulled onto a rounded shell (radius ~30% of its
     thinnest side), with normals pointing straight out of that shell */
  const Box = (x, y, z) => {
    const g = new THREE.BoxGeometry(x, y, z, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal;
    const r = Math.min(x, y, z) * 0.3, hx = x / 2 - r, hy = y / 2 - r, hz = z / 2 - r, v = new V(), c = new V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
      v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  };

  function heartShape(s) {
    const h = new THREE.Shape();
    h.moveTo(0, -0.12 * s);
    h.bezierCurveTo(-0.02 * s, -0.08 * s, -0.15 * s, -0.02 * s, -0.15 * s, 0.04 * s);
    h.bezierCurveTo(-0.15 * s, 0.11 * s, -0.06 * s, 0.14 * s, 0, 0.07 * s);
    h.bezierCurveTo(0.06 * s, 0.14 * s, 0.15 * s, 0.11 * s, 0.15 * s, 0.04 * s);
    h.bezierCurveTo(0.15 * s, -0.02 * s, 0.02 * s, -0.08 * s, 0, -0.12 * s);
    return h;
  }
  GD.heartShape = heartShape;
  GD.RBox = Box;
  function starShape(ro, ri) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = PI / 2 + i * PI / 5, r = i % 2 ? ri : ro;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return s;
  }
  GD.starShape = starShape;

  function build(look, opts) {
    opts = opts || {};
    const male = opts.g === 'm';
    const allow = opts.parts ? new Set(opts.parts) : null;
    /* the 3D girl test swaps the body, face and clothes for the 3D model; hair, hats, glasses, piercings and back items stay */
    const m3d = !allow && GD.Model3D && GD.Model3D.active(opts.g);
    const skip = m3d ? new Set(['body', 'face', 'top', 'bottom', 'shoes']) : null;
    let part = 'body';
    const on = p => (!allow || allow.has(p)) && !(skip && skip.has(p));
    const mats = [];
    const M = (c, o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: false, roughness: 0.8, metalness: 0 }, o || {})); mats.push(m); return m; };
    const add = (p, geo, mat, x, y, z, ol) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
      if (!on(part)) return m; /* built but left out of the picture */
      p.add(m);
      if (ol) { const o = new THREE.Mesh(geo, OUT); o.scale.setScalar(1 + ol); m.add(o); }
      return m;
    };
    const it = s => GD.itemById[look[s]] || GD.itemById[GD.defaultLook(opts.g)[s]];
    const top = it('top'), bottom = it('bottom'), shoes = it('shoes'), hair = it('hair');
    const hc = it('hairColor').color, headI = it('head'), face = it('face'), pc = it('piercing'), back = it('back');
    const skinC = it('skin').color;

    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const lift = shoes.kind === 'platform' ? (m3d ? 0.09 : 0.06) : 0;
    const skin = M(skinC), dark = M('#2a1638'), white = M('#ffffff');
    const gold = M('#f5c542', { metalness: 0.3, roughness: 0.35, emissive: '#3a2500' });
    const topM = M(top.color), topD = M(shade(top.color, 0.82)), bot = M(bottom.color), botD = M(shade(bottom.color, 0.8));
    const shoeM = M(shoes.color), sole = M(shoes.sole);
    const skirt = bottom.kind === 'pleats' || bottom.kind === 'mini';
    const rig = { legs: [], arms: [], eyes: [], wings: [] };
    const W = male ? 1.1 : 1; /* boys: a little broader through the chest and shoulders */

    /* legs and shoes */
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.17 * W, 0.98, 0); body.add(g); rig.legs.push(g);
      const bk = bottom.kind;
      if (skirt) { part = 'body'; add(g, Cyl(0.1, 0.09, 0.8, 6).translate(0, -0.4, 0), skin, 0, 0, 0, 0.08); }
      else if (bk === 'shorts') {
        part = 'bottom'; add(g, Cyl(0.17, 0.16, 0.36, 7).translate(0, -0.18, 0), bot, 0, 0, 0, 0.06);
        add(g, Cyl(0.165, 0.165, 0.05, 7), botD, 0, -0.36, 0);
        part = 'body'; add(g, Cyl(0.1, 0.09, 0.48, 6).translate(0, -0.6, 0), skin, 0, 0, 0, 0.08);
      } else if (bk === 'flares') { part = 'bottom'; add(g, Cyl(0.14, 0.22, 0.8, 8).translate(0, -0.4, 0), bot, 0, 0, 0, 0.06); }
      else if (bk === 'joggers') {
        part = 'bottom'; add(g, Cyl(0.16, 0.12, 0.74, 7).translate(0, -0.37, 0), bot, 0, 0, 0, 0.06);
        add(g, Cyl(0.13, 0.13, 0.09, 7), botD, 0, -0.72, 0);
        add(g, Box(0.03, 0.62, 0.05), white, s * 0.15, -0.32, 0).rotation.z = s * 0.05;
      } else { part = 'bottom'; add(g, Cyl(0.16, 0.15, 0.8, 7).translate(0, -0.4, 0), bot, 0, 0, 0, 0.06); add(g, Box(0.06, 0.18, 0.16), botD, s * 0.16, -0.36, 0); }
      part = 'shoes';
      if (shoes.kind === 'sneaker') { add(g, Box(0.26, 0.16, 0.42), shoeM, 0, -0.82, 0.06, 0.07); add(g, Box(0.3, 0.07, 0.46), sole, 0, -0.92, 0.06, 0.05); add(g, Box(0.2, 0.03, 0.12), white, 0, -0.73, 0.16); }
      else if (shoes.kind === 'platform') { add(g, Box(0.25, 0.14, 0.4), shoeM, 0, -0.8, 0.06, 0.07); add(g, Box(0.3, 0.16, 0.44), sole, 0, -0.94, 0.06, 0.05); }
      else { add(g, Cyl(0.15, 0.14, 0.38, 7), shoeM, 0, -0.62, 0, 0.06); add(g, Box(0.26, 0.16, 0.42), shoeM, 0, -0.84, 0.06, 0.07); add(g, Box(0.27, 0.06, 0.44), sole, 0, -0.93, 0.06); }
    }
    /* hips / skirt */
    part = 'bottom';
    if (bottom.kind === 'pleats') add(body, Cyl(0.36, 0.6, 0.44, 14), bot, 0, 0.9, 0, 0.04);
    else if (bottom.kind === 'mini') add(body, Cyl(0.36, 0.47, 0.38, 9), bot, 0, 0.93, 0, 0.04);
    else add(body, Cyl(0.36 * W, 0.34 * W, 0.26, 8), bot, 0, 1.0, 0, 0.04);
    if (bottom.kind === 'joggers' || bottom.kind === 'shorts') add(body, Tor(0.35 * W, 0.04, 4, 10), botD, 0, 1.11, 0).rotation.x = PI / 2;

    /* torso */
    part = 'body';
    add(body, Cyl(0.32 * W, 0.36 * W, 0.75, 8), skin, 0, 1.45, 0);
    part = 'top';
    const k = top.kind;
    if (k === 'hoodie') {
      add(body, Cyl(0.42 * W, 0.5 * W, 0.82, 8), topM, 0, 1.42, 0, 0.04);
      add(body, Tor(0.47 * W, 0.05, 4, 8), topD, 0, 1.03, 0).rotation.x = PI / 2;
      const hood = add(body, Tor(0.3, 0.11, 5, 9), topM, 0, 1.84, -0.12, 0.06); hood.rotation.x = PI / 2 - 0.35;
      add(body, Box(0.42, 0.2, 0.06), topD, 0, 1.2, 0.47 * W);
      for (const s of [-1, 1]) add(body, Cyl(0.015, 0.015, 0.25, 4), white, s * 0.08, 1.66, 0.44 * W);
    } else if (k === 'blazer') {
      add(body, Cyl(0.4 * W, 0.46 * W, 0.8, 8), topM, 0, 1.42, 0, 0.04);
      add(body, Box(0.2, 0.36, 0.05), white, 0, 1.62, 0.41 * W);
      for (const s of [-1, 1]) add(body, Box(0.07, 0.4, 0.04), M(shade(top.color, 1.4)), s * 0.13, 1.6, 0.43 * W).rotation.z = s * 0.35;
      add(body, Ico(0.03), gold, 0, 1.3, 0.45 * W); add(body, Ico(0.03), gold, 0, 1.18, 0.46 * W);
    } else if (k === 'varsity') {
      add(body, Cyl(0.42 * W, 0.48 * W, 0.82, 8), topM, 0, 1.42, 0, 0.04);
      add(body, Tor(0.46 * W, 0.05, 4, 8), white, 0, 1.04, 0).rotation.x = PI / 2;
      add(body, Tor(0.2, 0.05, 4, 10), white, 0, 1.82, 0.02).rotation.x = PI / 2;
      add(body, Box(0.04, 0.75, 0.04), white, 0, 1.42, 0.47 * W);
      add(body, Box(0.15, 0.17, 0.04), gold, -0.2 * W, 1.6, 0.45 * W).rotation.y = -0.3;
    } else if (k === 'oversized') {
      add(body, Cyl(0.44 * W, 0.54 * W, 0.92, 8), topM, 0, 1.38, 0, 0.04);
      add(body, Tor(0.17, 0.035, 4, 10), topD, 0, 1.82, 0.02).rotation.x = PI / 2;
    } else if (k === 'tee') add(body, Cyl(0.38 * W, 0.42 * W, 0.78, 8), topM, 0, 1.43, 0, 0.04);
    else add(body, Cyl(0.37, 0.39, 0.5, 8), topM, 0, 1.57, 0, 0.04);
    part = 'body';
    add(body, Cyl(0.11 * W, 0.12 * W, 0.2, 6), skin, 0, 1.88, 0);

    /* arms */
    const longSleeve = k === 'hoodie' || k === 'blazer' || k === 'varsity';
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.47 * W, 1.74, 0); g.userData.s = s; body.add(g); rig.arms.push(g);
      part = 'top';
      add(g, Ico(k === 'hoodie' || k === 'oversized' ? 0.19 : 0.16, 1), topM);
      if (longSleeve) {
        const r = k === 'hoodie' ? 0.02 : 0, sm = k === 'varsity' ? white : topM;
        add(g, Cyl(0.15 + r, 0.18 + r, 0.62, 7).translate(0, -0.31, 0), sm, 0, 0, 0, 0.06);
        add(g, Cyl(0.14 + r, 0.14 + r, 0.07, 7), k === 'varsity' ? topM : topD, 0, -0.64, 0);
      } else {
        const big = k === 'oversized';
        add(g, Cyl(big ? 0.19 : 0.15, big ? 0.22 : 0.16, big ? 0.32 : 0.24, 7).translate(0, big ? -0.16 : -0.12, 0), topM, 0, 0, 0, 0.06);
        part = 'body';
        add(g, Cyl(0.09 * W, 0.085 * W, 0.56, 6).translate(0, -0.36, 0), skin, 0, 0, 0, 0.1);
      }
      part = 'body';
      add(g, Ico(0.11), skin, 0, -0.72, 0, 0.08);
    }

    /* back accessory */
    part = 'back';
    if (back.kind === 'backpack') {
      const bm = M(back.color);
      add(body, Box(0.5, 0.55, 0.28), bm, 0, 1.45, -0.55, 0.05);
      add(body, Box(0.52, 0.18, 0.3), M(shade(back.color, 0.8)), 0, 1.68, -0.55);
      add(body, Box(0.3, 0.2, 0.08), M(shade(back.color, 1.15)), 0, 1.35, -0.72);
    } else if (back.kind === 'wings' || back.kind === 'bwings') {
      for (const s of [-1, 1]) {
        const wg = new THREE.Group(); wg.position.set(s * 0.16, 1.6, -0.48); wg.userData.s = s; body.add(wg); rig.wings.push(wg);
        if (back.kind === 'wings') {
          const wm = M('#ffffff', { roughness: 0.6 });
          for (let i = 0; i < 3; i++) {
            const f = add(wg, Sph(0.5 - i * 0.1, 8, 6), wm, s * (0.42 + i * 0.05), 0.12 - i * 0.2, -0.04 * i, i ? 0 : 0.05);
            f.scale.set(1, 0.32, 0.12); f.rotation.z = s * (0.45 - i * 0.28);
          }
        } else {
          const w1 = M(back.color, { roughness: 0.5 }), w2 = M('#b79cff', { roughness: 0.5 });
          const a = add(wg, Sph(0.45, 8, 6), w1, s * 0.45, 0.2, 0, 0.05); a.scale.set(1, 0.75, 0.1); a.rotation.z = s * 0.5;
          const b = add(wg, Sph(0.32, 8, 6), w2, s * 0.32, -0.28, 0, 0.05); b.scale.set(1, 0.8, 0.1); b.rotation.z = -s * 0.4;
          add(wg, Ico(0.07), white, s * 0.55, 0.25, 0.05);
        }
      }
    }

    /* head and face */
    const head = new THREE.Group(); head.position.set(0, 2.45, 0); body.add(head); rig.head = head;
    part = 'face';
    /* the face is smooth-shaded with a little warm glow, so the lower half doesn't fall into a dark band that reads as a beard */
    const faceM = M(skinC, { flatShading: false, emissive: new THREE.Color(skinC).multiplyScalar(0.2) });
    add(head, Ico(0.64, 3), faceM, 0, 0, 0, 0.045);
    for (const s of [-1, 1]) {
      add(head, Ico(0.1, 1), faceM, s * 0.62, -0.05, 0);
      const e = new THREE.Group(); e.position.set(s * 0.23, -0.05, 0.56); head.add(e); rig.eyes.push(e);
      add(e, Sph(0.1, 8, 6), M('#3b2314')).scale.set(0.85, 1.15, 0.45);
      add(e, Sph(0.032, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.025, 0.045, 0.04);
      if (!male) add(e, Box(0.07, 0.02, 0.02), dark, s * 0.08, 0.1, 0.01).rotation.z = -s * 0.5;
      add(head, Box(male ? 0.17 : 0.15, male ? 0.045 : 0.03, 0.03), M('#1b1420'), s * 0.23, male ? 0.14 : 0.13, 0.585).rotation.z = male ? s * 0.05 : -s * 0.1;
      const bl = add(head, Sph(0.08, 8, 6), M('#ff8fb1', { transparent: true, opacity: male ? 0.35 : 0.7 }), s * 0.36, -0.19, 0.485);
      bl.scale.set(1, 0.6, 0.25); bl.rotation.y = s * 0.6;
    }
    add(head, Ico(0.045), M(shade(skinC, 0.88)), 0, -0.15, 0.62);
    add(head, Tor(0.07, 0.018, 4, 10, PI), M(male ? shade(skinC, 0.6) : '#7a1f3d'), 0, -0.27, 0.575).rotation.z = PI;

    /* piercings */
    part = 'piercing';
    const pk = pc.kind;
    const ear = new THREE.Group(), nose = new THREE.Group(); head.add(ear); head.add(nose);
    /* 3D girl: ears sit further back, the nose tip lower and less far forward */
    if (m3d) { ear.position.set(0, 0.02, -0.12); nose.position.set(-0.005, -0.045, -0.068); }
    if (pk === 'hoops' || pk === 'hoops_stud' || pk === 'septum') for (const s of [-1, 1]) add(ear, Tor(0.065, 0.014, 5, 10), gold, s * 0.66, -0.18, 0.03).rotation.y = PI / 2;
    if (pk === 'studs') for (const s of [-1, 1]) add(ear, Ico(0.03), gold, s * 0.67, -0.12, 0.04);
    if (pk === 'stack') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(ear, Tor(0.035, 0.01, 4, 8), gold, s * 0.67, -0.14 + i * 0.07, 0.03 - i * 0.02).rotation.y = PI / 2;
    if (pk === 'hoops_stud' || pk === 'stack') add(nose, Sph(0.018, 6, 4), gold, 0.045, -0.17, 0.62);
    if (pk === 'septum') add(nose, Tor(0.03, 0.009, 4, 8), gold, 0, -0.2, 0.615);

    /* hair */
    part = 'hair';
    const hairM = M(hc, { side: THREE.DoubleSide });
    const hk2 = hair.kind;
    const shortHair = hk2 === 'fade' || hk2 === 'twists' || hk2 === 'cornrows' || hk2 === 'locs';
    if (hk2 === 'fade') {
      add(head, Sph(0.665, 12, 6, 0, 2 * PI, 0, PI * 0.42), hairM).rotation.x = -0.28;
      if (!m3d) add(head, Sph(0.655, 12, 4, 0.6 * PI, 0.8 * PI, PI * 0.4, PI * 0.18), M(shade(hc, 1.25), { side: THREE.DoubleSide })).rotation.x = -0.1;
    } else add(head, Sph(0.675, 12, 7, 0, 2 * PI, 0, PI / 2), hairM).rotation.x = shortHair ? -0.25 : -0.35;
    let braids = null;
    const makeBraids = (defs, seg, thick) => {
      const segGeo = new THREE.IcosahedronGeometry(0.058 * (thick || 1), 2).scale(1, 1.7, 1);
      const n = defs.length * seg;
      const inst = new THREE.InstancedMesh(segGeo, M(hc), n);
      const out = new THREE.InstancedMesh(segGeo.clone().scale(1.2, 1.08, 1.2), OUT, n);
      const cuffs = new THREE.InstancedMesh(Cyl(0.05 * (thick || 1), 0.05 * (thick || 1), 0.07, 6), gold, defs.length);
      for (const m of [inst, out, cuffs]) { m.frustumCulled = false; head.add(m); }
      const list = defs.map(d => { const pts = d.base.map(p => p.clone()); return { base: d.base, w: d.w, pts, curve: new THREE.CatmullRomCurve3(pts) }; });
      return { list, inst, out, cuffs, seg };
    };
    if (on('hair')) {
      if (hk2 === 'braids') {
        const defs = [], NB = 26;
        for (let i = 0; i < NB; i++) {
          const a = (65 + i * 230 / (NB - 1)) * PI / 180, sa = Math.sin(a), ca = Math.cos(a), R = 0.675, t = 0.35;
          const bk = Math.max(0, -ca), o = 0.78 + 0.1 * (1 - bk);
          defs.push({
            w: 1, base: [new V(R * sa, R * ca * Math.sin(t), R * ca * Math.cos(t)), new V(sa * 0.76, R * ca * Math.sin(t) - 0.22, ca * 0.74),
              new V(sa * o, -0.75, ca * o), new V(sa * (o - 0.03), -1.2 - 0.25 * bk, ca * (o - 0.05))]
          });
        }
        braids = makeBraids(defs, 22);
      } else if (hk2 === 'locs') {
        const defs = [], NB = 18;
        for (let i = 0; i < NB; i++) {
          const a = (80 + i * 200 / (NB - 1)) * PI / 180, sa = Math.sin(a), ca = Math.cos(a), R = 0.66;
          defs.push({ w: 1, base: [new V(R * sa, 0.28, R * ca * 0.95), new V(sa * 0.78, 0.0, ca * 0.76), new V(sa * 0.8, -0.32, ca * 0.78), new V(sa * 0.78, -0.62, ca * 0.75)] });
        }
        braids = makeBraids(defs, 9, 1.35);
      } else if (hk2 === 'pony') {
        add(head, Tor(0.11, 0.035, 5, 10), gold, 0, 0.5, -0.44).rotation.x = -0.6;
        braids = makeBraids([{ w: 2.1, base: [new V(0, 0.5, -0.46), new V(0, 0.36, -0.82), new V(0, -0.3, -0.9), new V(0, -1.05, -0.8)] }], 16);
      } else if (hk2 === 'buns') {
        for (const s of [-1, 1]) {
          add(head, Ico(0.27, 1), M(hc), s * 0.42, 0.55, -0.08, 0.06);
          add(head, Tor(0.2, 0.03, 4, 10), gold, s * 0.37, 0.43, -0.07).rotation.set(PI / 2, 0, s * 0.6);
        }
        braids = makeBraids([-1, 1].map(s => ({ w: 1, base: [new V(s * 0.5, 0.45, -0.1), new V(s * 0.7, 0.1, -0.15), new V(s * 0.74, -0.4, -0.12), new V(s * 0.72, -0.85, -0.1)] })), 14);
      } else if (hk2 === 'twists') {
        const n = 46, tw = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 2).scale(1, 2.3, 1), M(hc), n);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new V();
        for (let i = 0; i < n; i++) {
          const y = 1 - (i + 0.5) / n * 1.15, rr = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.39996;
          const dir = new V(Math.cos(th) * rr, y, Math.sin(th) * rr).normalize();
          dir.applyAxisAngle(new V(1, 0, 0), -0.25);
          if (dir.z > 0.55 && dir.y < 0.45) dir.y += 0.25;
          dir.normalize(); p.copy(dir).multiplyScalar(0.7);
          /* under a cap, beanie or durag only the twists below the brim show, the rest are tucked in */
          const tuck = (headI.kind === 'cap' || headI.kind === 'beanie' || headI.kind === 'durag') && dir.y > 0.05;
          q.setFromUnitVectors(new V(0, 1, 0), dir); m4.compose(p, q, tuck ? new V(0, 0, 0) : new V(1, 1, 1)); tw.setMatrixAt(i, m4);
        }
        head.add(tw);
      } else if (hk2 === 'cornrows') {
        const rm = M(shade(hc, 1.3));
        for (let i = 0; i < 7; i++) {
          const rw = add(head, Tor(0.69, 0.04, 4, 18, PI * 0.95), rm, 0, 0, 0);
          rw.rotation.set(0, PI / 2, (i - 3) * 0.13 - PI * 0.02);
        }
        braids = makeBraids([-1, 0, 1].map(s => ({ w: 0.9, base: [new V(s * 0.18, -0.25, -0.62), new V(s * 0.2, -0.45, -0.7), new V(s * 0.22, -0.6, -0.72), new V(s * 0.22, -0.78, -0.7)] })), 7);
      } else if (hk2 === 'straight') {
        /* a soft curtain: a lathe that follows the head and falls behind the shoulders, open at the face, with
           shallow strand grooves */
        const R0 = 0.705, prof = [], dome = [];
        for (let i = 0; i <= 12; i++) { const a = i / 12 * PI * 0.55; prof.push(new THREE.Vector2(R0 * Math.sin(a) + 0.001, R0 * Math.cos(a))); if (a <= PI * 0.3) dome.push(prof[i].clone()); }
        const e0 = prof[prof.length - 1].clone();
        for (let i = 1; i <= 14; i++) { const u = i / 14; prof.push(new THREE.Vector2(e0.x - 0.1 * u + 0.04 * Math.sin(u * PI), e0.y - 1.3 * u)); }
        for (let i = 1; i <= 4; i++) { const a = i / 4 * PI / 2, last = prof[prof.length - 1]; prof.push(new THREE.Vector2(last.x - 0.035 * Math.sin(a), last.y - 0.03 * Math.sin(a))); }
        const strands = g => {
          const lp = g.attributes.position, v3 = new V();
          for (let i = 0; i < lp.count; i++) { v3.fromBufferAttribute(lp, i); const ph = Math.atan2(v3.x, v3.z), k = 1 + 0.016 * Math.cos(ph * 26) * Math.min(1, Math.max(0, -v3.y * 2)); lp.setXYZ(i, v3.x * k, v3.y, v3.z * k); }
          g.computeVertexNormals(); return g;
        };
        // curtain open at the face (phi 0 = front), full dome on top so the hairline stays closed
        add(head, strands(new THREE.LatheGeometry(prof, 72, 0.36 * PI, 1.28 * PI)), hairM);
        add(head, new THREE.LatheGeometry(dome, 72), hairM).scale.set(1.01, 1.01, 1.01);
      }
    }

    /* headwear */
    part = 'head';
    const hk = headI.kind;
    if (hk === 'cap') {
      const cg = new THREE.Group(); head.add(cg);
      const cm = M(headI.color, { side: THREE.DoubleSide });
      add(cg, Sph(0.71, 12, 6, 0, 2 * PI, 0, PI / 2), cm, 0, 0.19, 0);
      add(cg, CylG(0.42, 0.42, 0.04, 12, 1, false, -PI / 2, PI), M(shade(headI.color, 0.8)), 0, 0.2, 0.56).rotation.x = 0.12;
      add(cg, Ico(0.05), cm, 0, 0.9, 0);
      if (look.capBack) cg.rotation.y = PI;
    } else if (hk === 'durag') {
      const dm = M(headI.color, { side: THREE.DoubleSide, roughness: 0.45 });
      add(head, Sph(0.705, 12, 7, 0, 2 * PI, 0, PI * 0.56), dm, 0, 0.02, 0).rotation.x = -0.22;
      add(head, Tor(0.66, 0.04, 4, 16), M(shade(headI.color, 0.8)), 0, 0.12, 0.06).rotation.x = PI / 2 - 0.22;
      for (const s of [-1, 1]) { const tl = add(head, Box(0.13, 0.75, 0.03), dm, s * 0.09, -0.45, -0.66); tl.rotation.set(0.2, 0, s * 0.08); }
    } else if (hk === 'beanie') {
      const bm = M(headI.color);
      add(head, Sph(0.72, 12, 6, 0, 2 * PI, 0, PI / 2), M(headI.color, { side: THREE.DoubleSide }), 0, 0.2, 0);
      add(head, Tor(0.7, 0.08, 5, 14), M(shade(headI.color, 0.85)), 0, 0.22, 0).rotation.x = PI / 2;
      add(head, Ico(0.13, 1), bm, 0, 0.95, 0, 0.06);
    } else if (hk === 'bow') {
      const bm = M(headI.color);
      for (const s of [-1, 1]) add(head, Cone(0.12, 0.22, 5), bm, s * 0.13, 0.45, -0.47).rotation.z = -s * PI / 2;
      add(head, Ico(0.06), bm, 0, 0.45, -0.49);
    } else if (hk === 'butterfly') {
      for (const s of [-1, 1]) {
        const bg = new THREE.Group(); const p = new V(s * 0.45, 0.38, 0.3).normalize().multiplyScalar(0.7); bg.position.copy(p);
        bg.quaternion.setFromUnitVectors(new V(0, 0, 1), p.clone().normalize()); head.add(bg);
        const w1 = M('#ff6fb5'), w2 = M('#b79cff');
        for (const q of [-1, 1]) {
          add(bg, Sph(0.07, 6, 4), w1, q * 0.06, 0.03, 0).scale.set(1, 0.75, 0.25);
          add(bg, Sph(0.05, 6, 4), w2, q * 0.05, -0.05, 0).scale.set(1, 0.75, 0.25);
        }
      }
    } else if (hk === 'ears') {
      const em = M(headI.color), pm = M('#ff8fb8');
      add(head, Tor(0.67, 0.03, 4, 16, PI), em, 0, 0.05, 0.05);
      for (const s of [-1, 1]) {
        add(head, Cone(0.17, 0.32, 4), em, s * 0.36, 0.66, 0.05, 0.06).rotation.z = -s * 0.35;
        add(head, Cone(0.09, 0.2, 4), pm, s * 0.35, 0.64, 0.12).rotation.z = -s * 0.35;
      }
    } else if (hk === 'crown') {
      const cr = new THREE.Group(); cr.position.set(0, 0.68, 0); cr.rotation.x = -0.12; head.add(cr);
      add(cr, CylG(0.32, 0.28, 0.2, 8, 1, true), M('#f5c542', { metalness: 0.3, roughness: 0.35, emissive: '#3a2500', side: THREE.DoubleSide }));
      for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; add(cr, Cone(0.06, 0.18, 4), gold, Math.sin(a) * 0.3, 0.18, Math.cos(a) * 0.3); }
      add(cr, Ico(0.055), M('#ff4fa3', { roughness: 0.3 }), 0, 0, 0.31);
    }

    /* glasses */
    part = 'glasses';
    const fk = face.kind;
    const gl = new THREE.Group(); head.add(gl);
    /* on the 3D girl the eyes sit lower, wider and bigger, and the face is flatter */
    if (m3d) { gl.position.set(0, -0.15, -0.105); gl.scale.set(1.12, fk === 'shades' ? 1.6 : 1.3, 1); }
    if (fk === 'shades') {
      for (const s of [-1, 1]) add(gl, Box(0.22, 0.13, 0.05), M(face.color, { roughness: 0.3 }), s * 0.23, -0.04, 0.66);
      add(gl, Box(0.08, 0.025, 0.03), dark, 0, -0.01, 0.67);
    } else if (fk === 'tint') {
      for (const s of [-1, 1]) {
        add(gl, Cyl(0.13, 0.13, 0.03, 10), M(face.color, { transparent: true, opacity: 0.5 }), s * 0.23, -0.05, 0.66).rotation.x = PI / 2;
        add(gl, Tor(0.13, 0.015, 4, 12), white, s * 0.23, -0.05, 0.67);
      }
      add(gl, Box(0.08, 0.025, 0.03), white, 0, -0.03, 0.68);
    } else if (fk === 'heart' || fk === 'star') {
      const g = new THREE.ExtrudeGeometry(fk === 'heart' ? heartShape(1) : starShape(0.15, 0.07), { depth: 0.03, bevelEnabled: false, curveSegments: 16 });
      for (const s of [-1, 1]) add(gl, g, M(face.color, { transparent: true, opacity: 0.65 }), s * 0.23, -0.04, 0.64);
      add(gl, Box(0.08, 0.025, 0.03), M(face.color), 0, -0.02, 0.67);
    }

    /* animation */
    let blinkT = 2.5;
    const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new V(0, 1, 0), sc = new V(), pos = new V(), tan = new V();
    function updBraids(t, run) {
      if (!braids) return;
      const { list, inst, out, cuffs, seg } = braids;
      list.forEach((b, i) => {
        for (let k2 = 1; k2 < 4; k2++) {
          const w = k2 / 3, bs = b.base[k2];
          b.pts[k2].set(bs.x + Math.sin(t * 1.7 + i * 0.7) * 0.03 * w, bs.y + run * 0.06 * w,
            bs.z + Math.cos(t * 1.3 + i) * 0.025 * w - run * (0.2 + 0.06 * Math.sin(t * 18 + i)) * w);
        }
        for (let s = 0; s < seg; s++) {
          const u = (s + 0.5) / seg;
          b.curve.getPoint(u, pos); b.curve.getTangent(u, tan);
          q.setFromUnitVectors(up, tan.normalize()); q2.setFromAxisAngle(up, (s % 2) * PI / 4); q.multiply(q2);
          const r = (1 - u * 0.3) * b.w; sc.set(r, b.w > 1 ? 1.25 : 1, r);
          tm.compose(pos, q, sc); inst.setMatrixAt(i * seg + s, tm); out.setMatrixAt(i * seg + s, tm);
        }
        b.curve.getPoint(1, pos); b.curve.getTangent(1, tan); q.setFromUnitVectors(up, tan.normalize());
        sc.set(b.w, b.w, b.w); tm.compose(pos, q, sc); cuffs.setMatrixAt(i, tm);
      });
      inst.instanceMatrix.needsUpdate = true; out.instanceMatrix.needsUpdate = true; cuffs.instanceMatrix.needsUpdate = true;
    }

    let rig3 = null;
    if (m3d) { rig3 = GD.Model3D.attach(body, head, M, OUT, skinC, look); mats.push(rig3.extra[0]); }

    root.traverse(o => { if (o.isMesh) o.castShadow = false; });
    updBraids(0, 0);

    return {
      group: root, head,
      update(t, dt, run, dance) {
        const ph = t * 11, idle = 1 - run;
        body.position.y = lift + Math.abs(Math.sin(ph)) * 0.12 * run + Math.sin(t * 2) * 0.015 * idle;
        body.rotation.x = 0.22 * run;
        rig.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i ? PI : 0)) * 0.8 * run; });
        rig.arms.forEach((a, i) => { a.rotation.x = Math.sin(ph + (i ? 0 : PI)) * 0.95 * run; a.rotation.z = a.userData.s * (0.12 + 0.03 * Math.sin(t * 2) * idle); });
        if (dance) { /* a happy little groove for the title screen */
          const b = Math.sin(t * 6.2);
          body.position.y = lift + Math.abs(b) * 0.1; body.rotation.z = Math.sin(t * 3.1) * 0.08;
          rig.arms.forEach((a, i) => { a.rotation.z = a.userData.s * (0.5 + 0.5 * Math.abs(Math.sin(t * 3.1 + i * PI))); a.rotation.x = -0.4 * Math.abs(b); });
        } else body.rotation.z = 0;
        rig.wings.forEach(w => { w.rotation.y = w.userData.s * (0.35 + 0.25 * Math.sin(t * (3 + run * 6))); });
        rig.head.rotation.y = Math.sin(t * 0.7) * 0.12 * idle;
        blinkT -= dt; const closed = blinkT < 0.12; if (blinkT < 0) blinkT = 2.5 + Math.random() * 3;
        rig.eyes.forEach(e => { e.scale.y = closed ? 0.12 : 1; });
        if (rig3) GD.Model3D.pose(rig3, t, dt, run, dance, closed);
        updBraids(t, run);
      },
      /* face expressions on the 3D girl: 3 hurt, 2 happy, held for a moment */
      express(i, secs) { if (rig3) rig3.setExpr(i, secs); },
      dispose() { root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); mats.forEach(m => m.dispose()); if (rig3) rig3.tex.dispose(); }
    };
  }

  GD.Character = { build };
})();
