// The new trees of A Quiet Crown: every tree is grown from a list of leaf tufts. Crooked branches look for their way from the trunk to each tuft.
// Used by the page and by the export for the game. One tile of the game is 1 unit, y is up. grow(shape, {leaves, crooked}) gives flat triangles.
const TREES = (() => {
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => a.map(x => x * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hex = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  const PAL = { bark: hex('#6E3F2C'), barkLight: hex('#9A6240'), barkDark: hex('#40231B'), top: hex('#B9D34B'), side: hex('#7FAE3A'), low: hex('#3F7A35'), inside: hex('#2F5B2B') };
  // tufts: x, y, z, size, how flat; the first ones matter most, the last ones go first when there are fewer leaves
  const SHAPES = {
    wide: { seed: 5, trunk: [[0, -.04, 0], [.035, .11, .01], [-.015, .22, .015], [.02, .33, -.005]], r: [.088, .066, .058, .05], tufts: [[.02, .93, -.02, .185, .66], [-.36, .66, .06, .17, .62], [.36, .69, -.08, .175, .62], [.05, .66, .33, .165, .62], [-.17, .83, -.22, .165, .64], [.22, .84, .15, .16, .64], [.08, .68, -.36, .16, .62], [-.21, .84, .17, .15, .64], [-.30, .59, -.27, .135, .6], [.31, .56, .25, .13, .6], [-.26, .55, .31, .125, .6], [.44, .52, -.02, .10, .6]], bare: [[-.27, .43, .06], [.21, .43, -.17]] },
    tall: { seed: 23, trunk: [[0, -.04, 0], [-.05, .12, .01], [.015, .27, .03], [-.045, .43, 0], [.02, .58, -.01]], r: [.08, .06, .054, .046, .034], tufts: [[.03, 1.13, 0, .165, .72], [.25, .86, .04, .16, .68], [-.25, .82, .05, .165, .68], [.02, .84, .25, .155, .68], [0, .90, -.23, .155, .68], [.17, 1.0, -.13, .135, .7], [-.15, 1.01, .11, .135, .7], [.23, .62, -.19, .13, .64], [-.25, .59, -.15, .13, .64], [.16, .60, .24, .115, .64]], bare: [[.21, .40, .08], [-.20, .45, .13]] },
    twisted: { seed: 41, trunk: [[0, -.04, 0], [-.06, .08, .02], [-.02, .17, -.01], [-.09, .25, .015]], r: [.084, .066, .062, .05], tufts: [[.10, .95, -.05, .155, .66], [-.42, .60, .03, .165, .62], [.41, .63, .06, .16, .62], [-.10, .58, .34, .14, .62], [-.18, .80, -.12, .135, .64], [.25, .74, -.23, .135, .64], [.13, .53, .29, .115, .6], [-.33, .44, -.24, .115, .6], [.48, .43, -.12, .10, .6]], bare: [[-.33, .34, .16], [.24, .36, .10], [.02, .68, -.23]] },
  };
  function grow(name, { leaves = .5, crooked = .6 } = {}) {
    const S = SHAPES[name], rnd = dice(S.seed), pos = [], nor = [], col = [], part = []; let kind = 0;
    const tri = (a, b, c, k, n) => { let f = unit(cross(sub(b, a), sub(c, a))); if (n) { if (dot(f, n) < 0) { [b, c] = [c, b]; f = mul(f, -1); } f = unit(mix(f, n, .42)); } for (const p of [a, b, c]) { pos.push(...p); nor.push(...f); col.push(...(typeof k == 'function' ? k(p, f) : k)); } part.push(kind); };
    // ---- wood
    const bark = shade => (p, f) => { const l = clamp(.42 + f[1] * .35 + shade); return mul(mix(l < .5 ? PAL.barkDark : PAL.bark, l < .5 ? PAL.bark : PAL.barkLight, l < .5 ? l * 2 : l * 2 - 1), 1 - .34 * clamp((p[1] - .30) / .5)); };
    function tube(path, radii, n, ridge = .16) { // a crooked tube with flat sides that wind round it
      let side = unit(cross(sub(path[1], path[0]), [.3, .1, 1])); const wave = Array.from({ length: n }, () => 1 + (rnd() - .5) * 2 * ridge), rings = [];
      path.forEach((p, i) => { const d = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])); side = unit(add(side, d, -dot(side, d))); const up = cross(d, side); rings.push(wave.map((w, j) => { const a = 6.2832 * j / n + i * .22, r = radii[i] * w * (1 + (rnd() - .5) * ridge); return add(add(p, side, Math.cos(a) * r), up, Math.sin(a) * r); })); });
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, A = rings[i], B = rings[i + 1], s = bark((rnd() - .5) * .34); tri(A[j], A[k], B[k], s, null); tri(A[j], B[k], B[j], s, null); }
      const e = path.length - 1, tip = add(path[e], unit(sub(path[e], path[e - 1])), radii[e]); for (let j = 0; j < n; j++) tri(rings[e][j], rings[e][(j + 1) % n], tip, bark(0), null);
    }
    function way(a, b, steps, lift) { // from a to b, but never straight: first outwards, then up, with a kink at every step
      const d = sub(b, a), L = len(d), s = unit(cross(d, [0, 1, .01])), u = unit(cross(s, d)); let flip = rnd() < .5 ? -1 : 1; const out = [a];
      for (let i = 1; i < steps; i++) { const t = i / steps + (rnd() - .5) * .10, k = Math.sin(t * Math.PI); flip = -flip; out.push(add(add(add(a, d, t), s, flip * L * crooked * (.10 + rnd() * .13)), u, -L * lift * k + (rnd() - .5) * L * crooked * .20)); }
      out.push(b); return out;
    }
    const bend = S.trunk.map((p, i) => [p[0] * (.35 + crooked * 1.1), p[1], p[2] * (.35 + crooked * 1.1)]); tube(bend, S.r, 8, .15);
    for (let i = 0, n = 5; i < n; i++) { const a = 6.2832 * (i + rnd() * .5) / n, q = S.r[0], c = Math.cos(a), s = Math.sin(a), l = 1.9 + rnd() * .8; tube([[c * q * .25, .10, s * q * .25], [c * q * 1.05, .026, s * q * 1.05], [c * q * l + s * .02, -.022, s * q * l - c * .02]], [q * .46, q * .36, q * .10], 5, .12); }
    const head = bend[bend.length - 1], many = Math.round(S.tufts.length * clamp(.62 + leaves * .6, 0, 1)), arms = [];
    // four or five strong arms, one for every direction the crown goes
    const turn = p => Math.atan2(p[2] - head[2], p[0] - head[0]), groups = [];
    S.tufts.forEach((p, i) => { if (!i) return; const g = groups.find(g => Math.abs(Math.atan2(Math.sin(turn(p) - g.a), Math.cos(turn(p) - g.a))) < .72); g ? g.l.push(p) : groups.push({ a: turn(p), l: [p] }); }); groups.push({ a: 0, l: [S.tufts[0]] });
    groups.forEach((g, i) => {
      const l = g.l.slice().sort((a, b) => a[1] - b[1]), far = l[l.length - 1], low = Math.max(1, bend.length - 1 - (i % 2)), from = bend[low], r = S.r[low] * (l.length > 1 ? .66 : .56), path = way(from, add(far, [0, -far[3] * .35, 0]), 4, .10); tube(path, path.map((_, k) => r * (1 - k / path.length * .82)), 6);
      l.slice(0, -1).forEach(p => { const b = path[1 + (rnd() < .4 ? 1 : 0)], w = way(b, add(p, [0, -p[3] * .3, 0]), 3, .12); tube(w, w.map((_, k) => r * .56 * (1 - k / 4.6)), 5); }); arms.push(path);
    });
    S.bare.forEach((p, i) => { const b = bend[bend.length - 2 + i % 2] || head, w = way(b, p, 3, .16); tube(w, w.map((_, k) => .020 * (1 - k / 4)), 4); const m = w[2], q = add(m, [(rnd() - .5) * .13, .09, (rnd() - .5) * .13]); tube([m, mix(m, q, .5).map((x, j) => j == 1 ? x - .012 : x), q], [.011, .008, .004], 4); }); // a few twigs without leaves
    // ---- leaves
    kind = 1; const lowest = Math.min(...S.tufts.map(p => p[1])), highest = Math.max(...S.tufts.map(p => p[1] + p[3]));
    const green = (h, v) => { const c = h < .5 ? mix(PAL.low, PAL.side, h * 2) : mix(PAL.side, PAL.top, h * 2 - 1); return mul(c, 1 + v); };
    S.tufts.slice(0, many).forEach((p, ti) => {
      const c = p.slice(0, 3), R = p[3] * 1.13, flat = p[4] * 1.1, tone = (rnd() - .5) * .10, at = (d, k) => [c[0] + d[0] * R * k, c[1] + d[1] * R * flat * k, c[2] + d[2] * R * k];
      const core = [[0, .8, 0], [0, -.42, 0], ...[0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.2566 + ti) * .74, (i % 2) * .14, Math.sin(i * 1.2566 + ti) * .74])]; for (let i = 0; i < 5; i++) { const a = 2 + i, b = 2 + (i + 1) % 5; for (const e of [0, 1]) { const t = [core[e], core[a], core[b]], m = unit(add(add(t[0], t[1]), t[2])); tri(...t.map(d => at(d, .86)), mul(PAL.inside, e ? .72 : 1.15), m); } } // dark inside, so a tuft is never see-through
      const n = Math.round((20 + leaves * 40) * (.5 + R * 2.7)), start = rnd() * 6.28;
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + .5) / n * 1.62 + (rnd() - .5) * .07, a = start + i * 2.39996 + (rnd() - .5) * .5, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q], up = unit([d[0], d[1] / flat, d[2]]);
        let t = add([0, -1, 0], up, dot([0, 1, 0], up)); t = unit(add(len(t) < .25 ? [Math.cos(a), 0, Math.sin(a)] : unit(t), [rnd() - .5, rnd() - .5, rnd() - .5], 1.9)); t = unit(add(t, up, -dot(t, up) + .24)); const s = unit(cross(t, up)), z = R * (.43 + rnd() * .20) * (1.16 - leaves * .26), P = at(d, .84 + rnd() * .17);
        const base = add(P, t, -z * .55), tip = add(add(P, t, z * .62), up, -z * .06), w = z * (.54 + rnd() * .12), L = add(add(add(P, s, w), up, -z * .17), t, z * .12), Q = add(add(add(P, s, -w), up, -z * .17), t, z * .12); const h = clamp(.10 + .52 * (d[1] * .5 + .5) + .38 * (P[1] - lowest) / (highest - lowest) + tone), v = (rnd() - .5) * .22;
        const g1 = green(h, v + .05), g2 = green(clamp(h - .10), v - .05), n1 = unit(add(up, s, .35)), n2 = unit(add(up, s, -.35)); tri(base, L, tip, g1, n1); tri(base, tip, Q, g2, n2);
      }
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), part, tris: part.length };
  }
  return { grow, SHAPES };
})();
if (typeof module != 'undefined') module.exports = TREES;
