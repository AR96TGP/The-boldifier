// The new trees of A Quiet Crown: every tree is grown from a list of leaf tufts. Crooked branches look for their way from the trunk to each tuft.
// Used by the page and by the export for the game. One tile of the game is 1 unit, y is up. grow(shape, {leaves, crooked, soft}) gives a mesh.
// The wood is one skin poured over all branches, so every joint flows. A tuft is one skin over its leaves. soft says how wide the borders melt together.
const TREES = (() => {
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => a.map(x => x * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hex = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  const PAL = { bark: hex('#6E3F2C'), barkLight: hex('#9A6240'), barkDark: hex('#40231B'), top: hex('#B9D34B'), side: hex('#7FAE3A'), low: hex('#3F7A35') };
  // tufts: x, y, z, size, how flat; the first ones matter most, the last ones go first when there are fewer leaves
  const SHAPES = {
    wide: { seed: 5, trunk: [[0, -.04, 0], [.035, .11, .01], [-.015, .22, .015], [.02, .33, -.005]], r: [.088, .066, .058, .05], tufts: [[.02, .93, -.02, .185, .66], [-.36, .66, .06, .17, .62], [.36, .69, -.08, .175, .62], [.05, .66, .33, .165, .62], [-.17, .83, -.22, .165, .64], [.22, .84, .15, .16, .64], [.08, .68, -.36, .16, .62], [-.21, .84, .17, .15, .64], [-.30, .59, -.27, .135, .6], [.31, .56, .25, .13, .6], [-.26, .55, .31, .125, .6], [.44, .52, -.02, .10, .6]], bare: [[-.27, .43, .06], [.21, .43, -.17]] },
    tall: { seed: 23, trunk: [[0, -.04, 0], [-.05, .12, .01], [.015, .27, .03], [-.045, .43, 0], [.02, .58, -.01]], r: [.08, .06, .054, .046, .034], tufts: [[.03, 1.13, 0, .165, .72], [.25, .86, .04, .16, .68], [-.25, .82, .05, .165, .68], [.02, .84, .25, .155, .68], [0, .90, -.23, .155, .68], [.17, 1.0, -.13, .135, .7], [-.15, 1.01, .11, .135, .7], [.23, .62, -.19, .13, .64], [-.25, .59, -.15, .13, .64], [.16, .60, .24, .115, .64]], bare: [[.21, .40, .08], [-.20, .45, .13]] },
    twisted: { seed: 41, trunk: [[0, -.04, 0], [-.06, .08, .02], [-.02, .17, -.01], [-.09, .25, .015]], r: [.084, .066, .062, .05], tufts: [[.10, .95, -.05, .155, .66], [-.42, .60, .03, .165, .62], [.41, .63, .06, .16, .62], [-.10, .58, .34, .14, .62], [-.18, .80, -.12, .135, .64], [.25, .74, -.23, .135, .64], [.13, .53, .29, .115, .6], [-.33, .44, -.24, .115, .6], [.48, .43, -.12, .10, .6]], bare: [[-.33, .34, .16], [.24, .36, .10], [.02, .68, -.23]] },
    birch: { seed: 12, fine: .8, pal: { bark: hex('#E9E1D2'), barkLight: hex('#FBF6EA'), barkDark: hex('#A99F92'), top: hex('#DCE06A'), side: hex('#A9C24C'), low: hex('#6A9440') }, trunk: [[0, -.04, 0], [.02, .16, .012], [-.02, .36, -.01], [.03, .56, .012], [0, .76, 0]], r: [.05, .040, .035, .028, .020], tufts: [[.01, 1.17, .01, .095, .95], [.18, .88, .05, .10, .8], [-.18, .84, -.05, .105, .8], [-.03, .80, .19, .10, .8], [.05, .90, -.18, .10, .8], [-.12, 1.02, .08, .09, .85], [.13, 1.04, -.04, .088, .85], [.03, .98, .13, .085, .85], [-.05, 1.0, -.12, .085, .85], [.23, .67, -.09, .085, .75], [-.23, .64, .09, .085, .75], [.12, .63, .20, .075, .75], [-.08, .66, -.22, .075, .75]], bare: [[.17, .52, .06], [-.16, .50, -.08]] },
    blossom: { seed: 19, pal: { bark: hex('#5E3A33'), barkLight: hex('#8C5C4C'), barkDark: hex('#38221F'), top: hex('#FFE3E8'), side: hex('#F6B3C4'), low: hex('#CF7896') }, trunk: [[0, -.04, 0], [-.05, .09, .015], [.02, .19, -.01], [-.03, .29, .01]], r: [.068, .054, .048, .040], tufts: [[.0, .80, .02, .16, .62], [-.31, .60, .04, .15, .58], [.32, .58, -.05, .15, .58], [.03, .57, .29, .145, .58], [.05, .62, -.29, .14, .58], [-.17, .72, -.14, .125, .6], [.18, .73, .13, .125, .6], [-.21, .47, .27, .105, .56], [.42, .44, .13, .09, .56], [-.36, .42, -.17, .095, .56]], bare: [[.24, .37, -.20], [-.24, .33, .12]] },
    // the old oak behind the clouds, seven times as big in the game, and an apple tree that nobody watered
    elder: { seed: 77, trunk: [[0, -.02, 0], [.004, .10, .004], [-.006, .22, 0], [.006, .36, .006], [0, .48, 0]], r: [.175, .150, .130, .115, .090], roots: 9, tufts: [[.0, 1.03, .0, .17, .66], [.37, .74, .14, .165, .6], [-.36, .72, .10, .165, .6], [.12, .73, .37, .155, .6], [-.16, .74, .33, .15, .6], [.24, .75, -.30, .16, .6], [-.22, .73, -.32, .16, .6], [.21, .93, .12, .15, .64], [-.20, .92, .10, .15, .64], [.02, .91, -.22, .15, .64], [.02, .90, .24, .145, .64], [.45, .64, -.10, .12, .58], [-.45, .62, -.10, .12, .58], [.03, .66, -.44, .12, .58], [.40, .86, -.08, .115, .6], [-.38, .86, -.08, .115, .6], [-.38, .60, .26, .10, .56], [.33, .60, .33, .10, .56]], bare: [[.33, .50, -.24], [-.32, .47, .10], [.05, .55, .36]] },
    dry: { seed: 9, pal: { top: hex('#E2C368'), side: hex('#C79C48'), low: hex('#8F6B35') }, trunk: [[0, -.04, 0], [.035, .11, .01], [-.015, .22, .015], [.02, .33, -.005]], r: [.080, .060, .052, .045], tufts: [[.02, .90, -.02, .10, .62], [-.36, .64, .06, .085, .6], [.36, .67, -.08, .09, .6], [.05, .64, .33, .08, .6], [-.17, .80, -.22, .075, .6], [.22, .80, .15, .07, .6]], bare: [[-.27, .43, .06], [.21, .43, -.17], [.10, .62, -.32], [-.24, .74, .20], [.38, .50, .14]] },
    // firs: every floor is height, reach and number of boughs; every bough is a branch with needles on both sides
    fir: { seed: 8, needles: 1, trunk: [[0, -.04, 0], [.014, .24, .008], [-.012, .52, -.006], [.004, .80, .004], [0, 1.04, 0]], r: [.056, .042, .031, .019, .009], floors: [[.21, .38, 8], [.33, .345, 8], [.45, .30, 7], [.57, .25, 7], [.68, .205, 6], [.775, .165, 6], [.86, .13, 6], [.935, .095, 5], [.995, .062, 5]] },
    spruce: { seed: 31, needles: 1, trunk: [[0, -.04, 0], [-.018, .26, .01], [.016, .58, -.01], [-.010, .92, .006], [0, 1.22, 0]], r: [.052, .040, .030, .018, .008], floors: [[.24, .30, 7], [.36, .285, 7], [.48, .255, 7], [.60, .225, 6], [.72, .195, 6], [.83, .165, 6], [.93, .135, 6], [1.02, .11, 5], [1.10, .085, 5], [1.165, .06, 5]] },
  };
  function grow(name, { leaves = .5, crooked = .6, soft = .7, cell = 1, leafcell = cell } = {}) {
    const S = SHAPES[name], hue = { ...PAL, ...(S.needles ? { top: hex('#8FBF86'), side: hex('#4C8C6B'), low: hex('#25574A') } : {}), ...S.pal }, rnd = dice(S.seed), pos = [], nor = [], col = [], tex = [], kind = [], idx = [], tubes = [];
    const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
    // pours a skin: parts are {lo, hi, k, d(x, y, z)}, look(p, n, light) says the colour, the place in the texture and the kind
    function skin(parts, cell, look) {
      const lo = [0, 1, 2].map(j => Math.min(...parts.map(p => p.lo[j])) - cell * 2), n = [0, 1, 2].map(j => Math.ceil((Math.max(...parts.map(p => p.hi[j])) + cell * 2 - lo[j]) / cell) + 1), sy = n[0], sz = n[0] * n[1], F = new Float32Array(sz * n[2]).fill(1);
      for (const p of parts) { const a = p.lo.map((v, j) => Math.max(0, Math.floor((v - lo[j]) / cell))), b = p.hi.map((v, j) => Math.min(n[j] - 1, Math.ceil((v - lo[j]) / cell))); for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0], i = a[0] + y * sy + z * sz; x <= b[0]; x++, i++) { const d = p.d(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell); if (d < F[i] + p.k) F[i] = melt(F[i], d, p.k); } }
      const read = (px, py, pz) => { const X = clamp((px - lo[0]) / cell, 0, n[0] - 1.001), Y = clamp((py - lo[1]) / cell, 0, n[1] - 1.001), Z = clamp((pz - lo[2]) / cell, 0, n[2] - 1.001), x = X | 0, y = Y | 0, z = Z | 0, u = X - x, v = Y - y, w = Z - z, i = x + y * sy + z * sz, l = (i, u) => F[i] + (F[i + 1] - F[i]) * u, q = i => { const a = l(i, u); return a + (l(i + sy, u) - a) * v; }, a = q(i); return a + (q(i + sz) - a) * w; };
      const id = new Int32Array(F.length).fill(-1), C = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = cell * .75;
      for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
        const i = x + y * sy + z * sz; let m = 0; for (let c = 0; c < 8; c++) if (F[i + C[c]] < 0) m |= 1 << c; if (!m || m == 255) continue;
        const p = [0, 0, 0]; let q = 0; for (const [a, b] of E) if ((m >> a & 1) != (m >> b & 1)) { const A = F[i + C[a]], t = A / (A - F[i + C[b]]); for (let j = 0; j < 3; j++) { const u = a >> j & 1; p[j] += u + ((b >> j & 1) - u) * t; } q++; }
        const P = [lo[0] + (x + p[0] / q) * cell, lo[1] + (y + p[1] / q) * cell, lo[2] + (z + p[2] / q) * cell], N = unit([0, 1, 2].map(j => { const a = P.slice(), b = P.slice(); a[j] += e; b[j] -= e; return read(...a) - read(...b); }));
        const near = clamp(read(...add(P, N, cell * 1.6)) / (cell * 1.6)), far = clamp(read(...add(P, N, .045)) / .045), l = look(P, N, near * .45 + far * .55); id[i] = pos.length / 3; pos.push(...P); nor.push(...N); col.push(...l[0]); tex.push(...l[1]); kind.push(l[2]);
      }
      const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
      for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) { const i = x + y * sy + z * sz, a = F[i] < 0; if (a != F[i + 1] < 0) quad(id[i - sy - sz], id[i - sz], id[i], id[i - sy], !a); if (a != F[i + sy] < 0) quad(id[i - 1 - sz], id[i - 1], id[i], id[i - sz], !a); if (a != F[i + sz] < 0) quad(id[i - 1 - sy], id[i - sy], id[i], id[i - 1], !a); }
    }
    // ---- wood
    const cone = (s, x, y, z) => { const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], t = clamp((px * s.v[0] + py * s.v[1] + pz * s.v[2]) / s.q), ox = px - s.v[0] * t, oy = py - s.v[1] * t, oz = pz - s.v[2] * t; s.o = [ox, oy, oz]; return Math.sqrt(ox * ox + oy * oy + oz * oz) - s.r - s.dr * t; };
    function tube(path, radii) { // a crooked line with rounded kinks
      const e = path.length - 1, line = [], cut = .16 + soft * .22; radii = radii.map(r => Math.max(r * .88, .0065));
      path.forEach((p, i) => { if (i == 0 || i == e) return line.push([p, radii[i]]); const a = mix(p, path[i - 1], cut), b = mix(p, path[i + 1], cut), ra = radii[i] + (radii[i - 1] - radii[i]) * cut, rb = radii[i] + (radii[i + 1] - radii[i]) * cut; for (let k = 0; k <= 4; k++) { const t = k / 4; line.push([mix(mix(a, p, t), mix(p, b, t), t), ra + (rb - ra) * t]); } });
      const segs = []; for (let i = 0; i + 1 < line.length; i++) { const [a, r] = line[i], [b, r2] = line[i + 1], v = sub(b, a); segs.push({ a, v, q: dot(v, v) || 1e-9, r, dr: r2 - r }); }
      const k = .010 + Math.min(...radii.slice(0, 2)) * (.22 + soft * .60), g = k + .02, all = line.map(([p, r]) => [p, r + g]);
      tubes.push({ segs, k, lo: [0, 1, 2].map(j => Math.min(...all.map(([p, r]) => p[j] - r))), hi: [0, 1, 2].map(j => Math.max(...all.map(([p, r]) => p[j] + r))), d(x, y, z) { let m = 1; for (const s of segs) m = Math.min(m, cone(s, x, y, z)); return m; } });
    }
    function way(a, b, steps, lift) { // from a to b, but never straight: first outwards, then up, with a kink at every step
      const d = sub(b, a), L = len(d), s = unit(cross(d, [0, 1, .01])), u = unit(cross(s, d)); let flip = rnd() < .5 ? -1 : 1; const out = [a];
      for (let i = 1; i < steps; i++) { const t = i / steps + (rnd() - .5) * .10, k = Math.sin(t * Math.PI); flip = -flip; out.push(add(add(add(a, d, t), s, flip * L * crooked * (.10 + rnd() * .13)), u, -L * lift * k + (rnd() - .5) * L * crooked * .20)); }
      out.push(b); return out;
    }
    const bend = S.trunk.map((p, i) => [p[0] * (.35 + crooked * 1.1), p[1], p[2] * (.35 + crooked * 1.1)]); tube(bend, S.r, 7, .13);
    for (let i = 0, n = S.roots || 5; i < n; i++) { const a = 6.2832 * (i + rnd() * .5) / n, q = S.r[0], c = Math.cos(a), s = Math.sin(a), l = 1.9 + rnd() * .8; tube([[c * q * .25, .10, s * q * .25], [c * q * 1.05, .026, s * q * 1.05], [c * q * l + s * .02, -.022, s * q * l - c * .02]], [q * .46, q * .36, q * .10], 5, .12); }
    const head = bend[bend.length - 1], many = Math.round((S.tufts || []).length * clamp(.62 + leaves * .6, 0, 1)), arms = [];
    // four or five strong arms, one for every direction the crown goes
    if (!S.needles) {
    const turn = p => Math.atan2(p[2] - head[2], p[0] - head[0]), groups = [];
    S.tufts.forEach((p, i) => { if (!i) return; const g = groups.find(g => Math.abs(Math.atan2(Math.sin(turn(p) - g.a), Math.cos(turn(p) - g.a))) < .72); g ? g.l.push(p) : groups.push({ a: turn(p), l: [p] }); }); groups.push({ a: 0, l: [S.tufts[0]] });
    groups.forEach((g, i) => {
      const l = g.l.slice().sort((a, b) => a[1] - b[1]), far = l[l.length - 1], low = Math.max(1, bend.length - 1 - (i % 2)), from = bend[low], r = S.r[low] * (l.length > 1 ? .66 : .56), path = way(from, add(far, [0, -far[3] * .35, 0]), 4, .10); tube(path, path.map((_, k) => r * (1 - k / path.length * .82)), 5);
      l.slice(0, -1).forEach(p => { const b = path[1 + (rnd() < .4 ? 1 : 0)], w = way(b, add(p, [0, -p[3] * .3, 0]), 3, .12); tube(w, w.map((_, k) => r * .56 * (1 - k / 4.6)), 4); }); arms.push(path);
    });
    S.bare.forEach((p, i) => { const b = bend[bend.length - 2 + i % 2] || head, w = way(b, p, 3, .16); tube(w, w.map((_, k) => .020 * (1 - k / 4)), 3); const m = w[2], q = add(m, [(rnd() - .5) * .13, .09, (rnd() - .5) * .13]); tube([m, mix(m, q, .5).map((x, j) => j == 1 ? x - .012 : x), q], [.011, .008, .004], 3); }); // a few twigs without leaves
    }
    const boughs = [];
    (S.floors || []).forEach(([y, reach, n], f) => { const i = bend.findIndex(p => p[1] > y), t = (y - bend[i - 1][1]) / (bend[i][1] - bend[i - 1][1]), c = mix(bend[i - 1], bend[i], t), start = rnd() * 6.28; for (let j = 0; j < n; j++) { const a = start + 6.2832 * (j + (rnd() - .5) * .34) / n, l = reach * (.86 + rnd() * .26), d = [Math.cos(a), 0, Math.sin(a)], h = (rnd() - .5) * .035, path = [c, add(add(c, d, l * .42), [0, 1, 0], h + l * .03), add(add(c, d, l * .92), [0, 1, 0], h - l * .30)]; tube(path, [.017, .013, .008].map(x => x * Math.min(1, .3 + reach * 3))); boughs.push({ path, l, d, f }); } });
    const bones = tubes.flatMap(t => t.segs);
    skin(tubes, .0085 * cell, (p, n, light) => { // the place in the bark is measured from the middle of the branch, so the grooves run along it and flow through the joints
      let m = 1; const l = bones.map(s => { const d = cone(s, ...p); m = Math.min(m, d); return [d, s.o]; }), o = [0, 0, 0]; let w = 0; for (const [d, q] of l) { const k = Math.exp((m - d) / .010); if (k > .01) { w += k; for (let j = 0; j < 3; j++) o[j] += q[j] * k; } }
      const b = clamp(.44 + n[1] * .34); return [mul(mix(b < .5 ? hue.barkDark : hue.bark, b < .5 ? hue.bark : hue.barkLight, b < .5 ? b * 2 : b * 2 - 1), (1 - .30 * clamp((p[1] - .30) / .5)) * (.55 + .45 * light)), mul(o, 1 / w), 0];
    });
    // ---- leaves
    const ends = S.tufts || [[0, .1, 0, 0], [0, 1.2, 0, 0]], lowest = Math.min(...ends.map(p => p[1])), highest = Math.max(...ends.map(p => p[1] + p[3]));
    const green = (h, v) => mul(h < .5 ? mix(hue.low, hue.side, h * 2) : mix(hue.side, hue.top, h * 2 - 1), 1 + v);
    const eggs = (parts, k) => (P, X, Y, Z, a, b, h, more) => { const g = k + .015, far = [0, 1, 2].map(j => Math.hypot(X[j] * a, Y[j] * b, Z[j] * h) + g); parts.push({ k, lo: sub(P, far), hi: add(P, far), ...more, d(x, y, z) { x -= P[0]; y -= P[1]; z -= P[2]; const u = (x * X[0] + y * X[1] + z * X[2]) / a, v = (x * Y[0] + y * Y[1] + z * Y[2]) / b, w = (x * Z[0] + y * Z[1] + z * Z[2]) / h, l = Math.sqrt(u * u + v * v + w * w); return l * (l - 1) / (Math.hypot(u / a, v / b, w / h) || 1e-9); } }); };
    const crown = (parts, fine) => skin(parts, .0125 * leafcell * fine, (p, n, light) => { let m = 1; const l = parts.map(e => { const d = e.d(...p); m = Math.min(m, d); return d; }); let w = 0, h = 0, v = 0; l.forEach((d, i) => { const q = Math.exp((m - d) / .005); w += q; h += parts[i].h * q; v += parts[i].v * q; }); return [mul(green(clamp(h / w + n[1] * .10), v / w), .42 + .58 * light), p, 1]; });
    // ---- needles: a spray along the branch and shorter ones to both sides, all hanging a little
    boughs.forEach(({ path, l, d, f }) => {
      const parts = [], egg = eggs(parts, .004 + soft * .006), side = [-d[2], 0, d[0]], up0 = f / S.floors.length, tone = (rnd() - .5) * .16; const at = t => t < .5 ? mix(path[0], path[1], t * 2) : mix(path[1], path[2], t * 2 - 1);
      const spray = (P, dir, L, W, h) => { const y = unit(dir), x = unit(cross([0, 1, 0], y)), z = unit(cross(y, x)); egg(add(P, y, L * .5), x, y, z, W, L * .62, Math.max(.020, W * .52), { h: clamp(h), v: tone + (rnd() - .5) * .16 }); };
      spray(at(.30), sub(at(.9), at(.30)), l * .74, .032 + l * .13, .34 + up0 * .28); spray(at(.80), add(sub(path[2], path[1]), [0, .02, 0]), l * .34, .022 + l * .055, .66 + up0 * .3);
      for (const [t, q] of l > .1 ? [[.40, .44], [.60, .42], [.80, .30]] : [[.55, .4]]) for (const s of [-1, 1]) spray(at(t), add(add(mul(d, .82), side, s * (.72 + rnd() * .22)), [0, -1, 0], .34 + rnd() * .14), l * q * (.9 + rnd() * .25), .022 + l * .075, .46 + t * .22 + up0 * .28);
      crown(parts, .74);
    });
    if (S.needles) { const parts = [], egg = eggs(parts, .016), e = bend[bend.length - 1]; egg(add(e, [0, -.03, 0]), [1, 0, 0], [0, 0, 1], [0, 1, 0], .021, .021, .10, { h: .95, v: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .4, y = unit([Math.cos(a), .15, Math.sin(a)]), x = unit(cross([0, 1, 0], y)); egg(add(add(e, [0, -.055, 0]), y, .030), x, y, unit(cross(y, x)), .022, .050, .016, { h: .85, v: (rnd() - .5) * .2 }); } crown(parts, .74); }
    (S.tufts || []).slice(0, many).forEach(p => {
      const c = p.slice(0, 3), R = p[3] * .97, flat = p[4] * 1.04, tone = (rnd() - .5) * .10, k = .002 + soft * .011, parts = [];
      const egg = eggs(parts, k);
      egg(c, [1, 0, 0], [0, 0, 1], [0, 1, 0], R * .82, R * .82, R * flat * .82, { h: .05, v: -.25 });
      const n = Math.round((16 + leaves * 27) * (.5 + R * 2.7)), start = rnd() * 6.28;
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + .5) / n * 1.66 + (rnd() - .5) * .07, a = start + i * 2.39996 + (rnd() - .5) * .5, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q], up = unit([d[0], d[1] / flat, d[2]]);
        let t = add([0, -1, 0], up, dot([0, 1, 0], up)); t = unit(add(len(t) < .25 ? [Math.cos(a), 0, Math.sin(a)] : unit(t), [rnd() - .5, rnd() - .5, rnd() - .5], 1.3)); t = unit(add(t, up, -dot(t, up) + .30)); const s = unit(cross(t, up)), z = R * (.40 + rnd() * .16) * (1.16 - leaves * .26), f = .86 + rnd() * .12;
        const P = [c[0] + d[0] * R * f, c[1] + d[1] * R * flat * f, c[2] + d[2] * R * f]; egg(P, s, t, unit(cross(s, t)), z * (.66 + rnd() * .12), z * .84, z * .27, { h: clamp(.08 + .52 * (d[1] * .5 + .5) + .38 * (P[1] - lowest) / (highest - lowest) + tone), v: (rnd() - .5) * .24 });
      }
      crown(parts, S.fine || 1);
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), tex: new Float32Array(tex), kind: new Float32Array(kind), idx: new Uint32Array(idx), tris: idx.length / 3 };
  }
  return { grow, SHAPES };
})();
// node grow.js <folder>: writes the trees for trees.py
if (typeof process != 'undefined' && process.argv[2]) { const fs = process.getBuiltinModule('fs'); for (const [k, n] of [['wide', 'oak_a'], ['tall', 'oak_b'], ['twisted', 'oak_c'], ['fir', 'pine_a'], ['spruce', 'pine_b'], ['birch', 'birch_a'], ['blossom', 'blossom_a'], ['elder', 'elder'], ['dry', 'dry']]) { const m = TREES.grow(k, { cell: 1.25, leafcell: k == 'elder' ? 2.1 : 3.3, soft: 1 }), o = {}; for (const q of ['pos', 'nor', 'col', 'tex', 'kind', 'idx']) o[q] = Array.from(m[q], x => +x.toFixed(5)); fs.writeFileSync(`${process.argv[2]}/${n}.json`, JSON.stringify(o)); console.log(n, m.tris); } }
