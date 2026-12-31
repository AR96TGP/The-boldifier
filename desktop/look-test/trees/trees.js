// The new trees of A Quiet Crown: every tree is grown from a list of leaf tufts. Crooked branches look for their way from the trunk to each tuft.
// Used by the page and by the export for the game. One tile of the game is 1 unit, y is up. grow(shape, {leaves, crooked, soft}) gives triangles.
// Everything has flat faces, but the border between two faces is always a soft curve; soft says how wide.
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
  function grow(name, { leaves = .5, crooked = .6, soft = .7 } = {}) {
    const S = SHAPES[name], rnd = dice(S.seed), pos = [], nor = [], col = [], part = []; let kind = 0;
    const V = (p, n, k) => { pos.push(...p); nor.push(...n); col.push(...k); }, face = (a, b, c) => { const f = cross(sub(b[0], a[0]), sub(c[0], a[0])), m = add(add(a[1], b[1]), c[1]); if (dot(f, m) < 0) [b, c] = [c, b]; V(...a); V(...b); V(...c); part.push(kind); }; // a corner is [place, normal, colour]
    // ---- wood
    const bark = (p, f, shade) => { const l = clamp(.42 + f[1] * .35 + shade); return mul(mix(l < .5 ? PAL.barkDark : PAL.bark, l < .5 ? PAL.bark : PAL.barkLight, l < .5 ? l * 2 : l * 2 - 1), 1 - .34 * clamp((p[1] - .30) / .5)); };
    function tube(path, radii, n, ridge = .16) { // flat sides that wind round a crooked line; every corner and every kink is rounded off
      const wave = Array.from({ length: n }, () => 1 + (rnd() - .5) * 2 * ridge), tone = path.map(() => wave.map(() => (rnd() - .5) * .30)), rough = path.map(() => wave.map(() => 1 + (rnd() - .5) * ridge)), e = path.length - 1, line = [], cutk = .10 + soft * .26;
      path.forEach((p, i) => { if (i == 0 || i == e) { line.push([p, i]); return; } const a = mix(p, path[i - 1], cutk), b = mix(p, path[i + 1], cutk); line.push([a, i - cutk], [mix(mix(a, b, .5), p, .5), i], [b, i + cutk]); });
      let side = unit(cross(sub(path[1], path[0]), [.3, .1, 1])); const w = .10 + soft * .24, at = (l, x, j) => { const i = Math.min(Math.floor(x), e), k = x - i; return l[i][j] + ((l[Math.min(i + 1, e)][j]) - l[i][j]) * k; }, rad = x => { const i = Math.min(Math.floor(x), e); return radii[i] + (radii[Math.min(i + 1, e)] - radii[i]) * (x - i); };
      const rings = line.map(([p, x], i) => {
        const d = unit(sub(line[Math.min(i + 1, line.length - 1)][0], line[Math.max(i - 1, 0)][0])); side = unit(add(side, d, -dot(side, d))); const up = cross(d, side), c = wave.map((q, j) => { const a = 6.2832 * j / n + x * .22, z = rad(x) * q * at(rough, x, j); return add(mul(side, Math.cos(a) * z), up, Math.sin(a) * z); }), N = c.map((q, j) => { const t = unit(sub(c[(j + 1) % n], q)); let m = add(q, t, -dot(q, t)); return unit(m); }), out = [];
        for (let j = 0; j < n; j++) { const b = (j + n - 1) % n, A = mix(c[j], c[b], w), B = mix(c[j], c[(j + 1) % n], w), M = mix(mix(A, B, .5), c[j], .42), mid = unit(add(N[b], N[j])), t1 = at(tone, x, b), t2 = at(tone, x, j); for (const [q, m, t] of [[A, unit(mix(N[b], mid, .12)), t1], [M, mid, (t1 + t2) / 2], [B, unit(mix(N[j], mid, .12)), t2]]) { const P = add(p, q); out.push([P, m, bark(P, m, t)]); } }
        return out;
      });
      const m = n * 3; for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, A = rings[i], B = rings[i + 1]; face(A[j], A[k], B[k]); face(A[j], B[k], B[j]); }
      const d = unit(sub(path[e], path[e - 1])), T = add(path[e], d, radii[e] * .8), last = rings[rings.length - 1], tip = [T, d, bark(T, d, 0)]; for (let j = 0; j < m; j++) face([last[j][0], unit(add(last[j][1], d, .6)), last[j][2]], [last[(j + 1) % m][0], unit(add(last[(j + 1) % m][1], d, .6)), last[(j + 1) % m][2]], tip);
    }
    function way(a, b, steps, lift) { // from a to b, but never straight: first outwards, then up, with a kink at every step
      const d = sub(b, a), L = len(d), s = unit(cross(d, [0, 1, .01])), u = unit(cross(s, d)); let flip = rnd() < .5 ? -1 : 1; const out = [a];
      for (let i = 1; i < steps; i++) { const t = i / steps + (rnd() - .5) * .10, k = Math.sin(t * Math.PI); flip = -flip; out.push(add(add(add(a, d, t), s, flip * L * crooked * (.10 + rnd() * .13)), u, -L * lift * k + (rnd() - .5) * L * crooked * .20)); }
      out.push(b); return out;
    }
    const bend = S.trunk.map((p, i) => [p[0] * (.35 + crooked * 1.1), p[1], p[2] * (.35 + crooked * 1.1)]); tube(bend, S.r, 7, .13);
    for (let i = 0, n = 5; i < n; i++) { const a = 6.2832 * (i + rnd() * .5) / n, q = S.r[0], c = Math.cos(a), s = Math.sin(a), l = 1.9 + rnd() * .8; tube([[c * q * .25, .10, s * q * .25], [c * q * 1.05, .026, s * q * 1.05], [c * q * l + s * .02, -.022, s * q * l - c * .02]], [q * .46, q * .36, q * .10], 5, .12); }
    const head = bend[bend.length - 1], many = Math.round(S.tufts.length * clamp(.62 + leaves * .6, 0, 1)), arms = [];
    // four or five strong arms, one for every direction the crown goes
    const turn = p => Math.atan2(p[2] - head[2], p[0] - head[0]), groups = [];
    S.tufts.forEach((p, i) => { if (!i) return; const g = groups.find(g => Math.abs(Math.atan2(Math.sin(turn(p) - g.a), Math.cos(turn(p) - g.a))) < .72); g ? g.l.push(p) : groups.push({ a: turn(p), l: [p] }); }); groups.push({ a: 0, l: [S.tufts[0]] });
    groups.forEach((g, i) => {
      const l = g.l.slice().sort((a, b) => a[1] - b[1]), far = l[l.length - 1], low = Math.max(1, bend.length - 1 - (i % 2)), from = bend[low], r = S.r[low] * (l.length > 1 ? .66 : .56), path = way(from, add(far, [0, -far[3] * .35, 0]), 4, .10); tube(path, path.map((_, k) => r * (1 - k / path.length * .82)), 5);
      l.slice(0, -1).forEach(p => { const b = path[1 + (rnd() < .4 ? 1 : 0)], w = way(b, add(p, [0, -p[3] * .3, 0]), 3, .12); tube(w, w.map((_, k) => r * .56 * (1 - k / 4.6)), 4); }); arms.push(path);
    });
    S.bare.forEach((p, i) => { const b = bend[bend.length - 2 + i % 2] || head, w = way(b, p, 3, .16); tube(w, w.map((_, k) => .020 * (1 - k / 4)), 3); const m = w[2], q = add(m, [(rnd() - .5) * .13, .09, (rnd() - .5) * .13]); tube([m, mix(m, q, .5).map((x, j) => j == 1 ? x - .012 : x), q], [.011, .008, .004], 3); }); // a few twigs without leaves
    // ---- leaves
    kind = 1; const lowest = Math.min(...S.tufts.map(p => p[1])), highest = Math.max(...S.tufts.map(p => p[1] + p[3]));
    const green = (h, v) => { const c = h < .5 ? mix(PAL.low, PAL.side, h * 2) : mix(PAL.side, PAL.top, h * 2 - 1); return mul(c, 1 + v); };
    S.tufts.slice(0, many).forEach((p, ti) => {
      const c = p.slice(0, 3), R = p[3] * 1.13, flat = p[4] * 1.1, tone = (rnd() - .5) * .10, at = (d, k) => [c[0] + d[0] * R * k, c[1] + d[1] * R * flat * k, c[2] + d[2] * R * k];
      const core = [[0, .8, 0], [0, -.42, 0], ...[0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.2566 + ti) * .74, (i % 2) * .14, Math.sin(i * 1.2566 + ti) * .74])]; for (let i = 0; i < 5; i++) { const a = 2 + i, b = 2 + (i + 1) % 5; for (const e of [0, 1]) face(...[core[e], core[a], core[b]].map(d => [at(d, .84), unit(d), mul(PAL.inside, e ? .72 : 1.15)])); } // dark inside, so a tuft is never see-through
      const n = Math.round((16 + leaves * 27) * (.5 + R * 2.7)), start = rnd() * 6.28;
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + .5) / n * 1.62 + (rnd() - .5) * .07, a = start + i * 2.39996 + (rnd() - .5) * .5, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * q, y, Math.sin(a) * q], up = unit([d[0], d[1] / flat, d[2]]);
        let t = add([0, -1, 0], up, dot([0, 1, 0], up)); t = unit(add(len(t) < .25 ? [Math.cos(a), 0, Math.sin(a)] : unit(t), [rnd() - .5, rnd() - .5, rnd() - .5], 1.9)); t = unit(add(t, up, -dot(t, up) + .24 * (1 - soft * .8))); const s = unit(cross(t, up)), z = R * (.52 + rnd() * .20) * (1.16 - leaves * .26), P = at(d, .84 + rnd() * .17);
        const w = z * (.56 + rnd() * .12), h = clamp(.10 + .52 * (d[1] * .5 + .5) + .38 * (P[1] - lowest) / (highest - lowest) + tone), v = (rnd() - .5) * .22, on = (x, y, q) => add(add(add(P, s, x), t, y), up, q);
        // a rounded outline; in the middle a face with a soft fold, and a rim that bends down like the edge of a cushion
        const K = [[0, -z * .58], [w, z * .06], [0, z * .62], [-w, z * .06]], rim = [], e = 1.12 + soft * 1.2; for (let i = 0; i < 16; i++) { const a = (i - 1.5) / 16 * 6.2832, x = Math.sin(a), y = -Math.cos(a), q = (Math.abs(x) ** e + Math.abs(y) ** e) ** (-1 / e); rim.push([x * q * w, y * q * z * .60 + z * .03]); } // from a folded diamond to an egg
        const inn = .84 - soft * .24, thick = z * (.09 + soft * .20), I = K.map((c, i) => { const q = mul(mix(c, mix(rim[i * 4], rim[i * 4 + 3], .5), .55), inn), x = i % 2 ? (i == 1 ? 1 : -1) : 0; return [on(...q, x ? -z * .10 : z * .03), unit(add(add(up, s, x * .40), t, i == 2 ? .18 : i ? 0 : -.12)), green(clamp(h - (x < 0 ? .07 : 0)), v + x * .05)]; });
        const O = rim.map((q, i) => { const x = Math.abs(q[0]) / w, o = unit(add(mul(s, q[0]), t, q[1])); return [on(...q, -z * .13 * x - thick - soft * .35 * (q[0] * q[0] + q[1] * q[1]) / R), unit(add(mul(up, .62), o, .30 + soft * .55)), green(clamp(h - .11), v - .02)]; });
        face(I[0], I[1], I[2]); face(I[0], I[2], I[3]); for (let i = 0; i < 4; i++) { const a = i * 4, n = (i + 1) % 4; for (let k = 0; k < 3; k++) face(I[i], O[a + k], O[a + k + 1]); face(I[i], O[a + 3], O[n * 4]); face(I[i], O[n * 4], I[n]); }
      }
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), part, tris: part.length };
  }
  return { grow, SHAPES };
})();
if (typeof module != 'undefined') module.exports = TREES;
