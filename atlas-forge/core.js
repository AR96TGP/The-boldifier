// Atlas Forge core: seeded noise, the terrain function and the tile painter.
// Loaded by the page and by the tile workers, so it must not touch the DOM.
(function (root) {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // 2D simplex noise, output roughly in [-1, 1].
  function makeNoise(seed) {
    const rnd = mulberry32(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; }
    const perm = new Uint8Array(512), pm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm[i] = perm[i] % 12; }
    const gx = [1, -1, 1, -1, 1, -1, 0, 0, 1, -1, 0, 0];
    const gy = [1, 1, -1, -1, 0, 0, 1, -1, 0, 0, 1, -1];
    const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
    return function (xin, yin) {
      const s = (xin + yin) * F2;
      const i = Math.floor(xin + s), j = Math.floor(yin + s);
      const t = (i + j) * G2;
      const x0 = xin - (i - t), y0 = yin - (j - t);
      let i1, j1;
      if (x0 > y0) { i1 = 1; j1 = 0; } else { i1 = 0; j1 = 1; }
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      let n = 0, tt, g;
      tt = 0.5 - x0 * x0 - y0 * y0;
      if (tt > 0) { g = pm[ii + perm[jj]]; tt *= tt; n += tt * tt * (gx[g] * x0 + gy[g] * y0); }
      tt = 0.5 - x1 * x1 - y1 * y1;
      if (tt > 0) { g = pm[ii + i1 + perm[jj + j1]]; tt *= tt; n += tt * tt * (gx[g] * x1 + gy[g] * y1); }
      tt = 0.5 - x2 * x2 - y2 * y2;
      if (tt > 0) { g = pm[ii + 1 + perm[jj + 1]]; tt *= tt; n += tt * tt * (gx[g] * x2 + gy[g] * y2); }
      return 70 * n;
    };
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  // The terrain is one continuous function of world position. `ppu` is the
  // pixels-per-world-unit we sample at: finer zoom adds more noise octaves,
  // so zooming in reveals new detail instead of blurring.
  function makeTerrain(P, clim) {
    const n1 = makeNoise(P.seed), n2 = makeNoise(P.seed + 101), n3 = makeNoise(P.seed + 202);
    const n4 = makeNoise(P.seed + 303), n5 = makeNoise(P.seed + 404), n6 = makeNoise(P.seed + 505);
    const W = P.W, H = P.H;
    const F = P.freq / W;
    const craters = P.craters || [];
    const deltas = P.deltas || [];

    function edge(u, v) {
      const dx = (u - 0.5) * 2, dy = (v - 0.5) * 2;
      const d = Math.max(Math.abs(dx), Math.abs(dy)) * 0.55 + Math.sqrt(dx * dx + dy * dy) * 0.45;
      return P.center * (0.6 - d) - P.edge * smooth(0.62, 1.02, d);
    }

    function elevation(x, y, ppu) {
      const u = x / W, v = y / H;
      const wf = F * 0.75;
      const wx = n2(x * wf, y * wf) * 0.65 + n2(x * wf * 2.3 + 5.2, y * wf * 2.3 + 1.3) * 0.35;
      const wy = n2(x * wf + 31.7, y * wf + 11.3) * 0.65 + n2(x * wf * 2.3 + 17.1, y * wf * 2.3 + 9.2) * 0.35;
      const X = x + wx * P.warp, Y = y + wy * P.warp;
      // fine octaves use a lightly warped frame so detail is not stretched into streaks
      const XF = x + wx * P.warp * 0.08, YF = y + wy * P.warp * 0.08;
      const base = edge(u, v) + P.bias;
      let sum = 0, amp = 0.55, f = F, rough = 1;
      for (let i = 0; i < 20; i++) {
        const px = ppu / f;
        if (px < 2) break;
        const w = px < 4 ? (px - 2) * 0.5 : 1;
        if (i === 3) rough = clamp(0.25 + (sum + base) * 2.2, 0.18, 1.3);
        sum += (i < 4 ? n1(X * f, Y * f) : n1(XF * f + 17.3, YF * f + 5.1)) * amp * w * (i >= 3 ? rough : 1);
        amp *= 0.5; f *= 2.03;
      }
      let e = sum + base;
      if (e > -0.06 && P.ridge > 0) {
        const RX = x + wx * P.warp * 0.1, RY = y + wy * P.warp * 0.1;
        const mm = smooth(-0.05, 0.45, n4(RX * F * 1.3 + 7.7, RY * F * 1.3 + 3.1));
        const mask = smooth(-0.06, 0.2, e) * mm;
        if (mask > 0.001) {
          let r = 0, a = 0.5, ff = F * 4.2, prev = 1;
          for (let i = 0; i < 16; i++) {
            const px = ppu / ff;
            if (px < 2) break;
            const w = px < 4 ? (px - 2) * 0.5 : 1;
            let n = 1 - Math.abs(n3(RX * ff, RY * ff));
            n *= n;
            r += n * a * prev * w;
            prev = clamp(n * 1.6, 0, 1);
            a *= 0.5; ff *= 2.07;
          }
          e += r * mask * P.ridge * 0.8;
        }
      }
      for (let k = 0; k < craters.length; k++) {
        const c = craters[k];
        const dx = x - c.x, dy = y - c.y;
        const d2 = dx * dx + dy * dy, R = c.r * 1.35;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) / c.r;
          // bowl plus raised rim
          e += c.depth * (d < 1 ? (d * d - 1) * 0.9 + 0.25 * smooth(0.6, 1, d) : 0.25 * (1 - smooth(1, 1.35, d)));
        }
      }
      // per-world normalisation so every style shares the same height scale
      e = e > 0 ? e * P.kL : e * P.kW;
      // river deltas: low fans of sediment pushed out past the old coastline
      for (let k = 0; k < deltas.length; k++) {
        const d = deltas[k];
        const dx = x - d.x, dy = y - d.y, d2 = dx * dx + dy * dy;
        if (d2 < d.r * d.r && e < 0.03 && e > -0.14) {
          const q = 1 - d2 / (d.r * d.r);
          const lobes = 0.62 + 0.38 * n4(x * 0.11 + d.x, y * 0.11);
          const lift = d.amp * q * q * lobes * smooth(-0.14, -0.03, e);
          if (e + lift > e) e = Math.min(0.012, e + lift);
        }
      }
      return e;
    }

    // Climate comes from the simulated grids (winds, rain shadows) when present;
    // the plain noise versions below are only used before the simulation has run.
    const CG = clim ? clim.GW : 0, CH = clim ? clim.GH : 0, CCS = clim ? clim.CS : 1;
    function grid(a, x, y) {
      let gx = x / CCS - 0.5, gy = y / CCS - 0.5;
      if (gx < 0) gx = 0; else if (gx > CG - 1.001) gx = CG - 1.001;
      if (gy < 0) gy = 0; else if (gy > CH - 1.001) gy = CH - 1.001;
      const i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, o = j * CG + i;
      return (a[o] * (1 - fx) + a[o + 1] * fx) * (1 - fy) + (a[o + CG] * (1 - fx) + a[o + CG + 1] * fx) * fy;
    }
    function moisture(x, y) {
      if (clim) return clamp(grid(clim.M, x, y) + 0.05 * n5(x * F * 9, y * F * 9), 0, 1);
      const f = F * 1.6;
      return clamp(0.5 + 0.38 * n5(x * f, y * f) + 0.16 * n5(x * f * 3.1 + 3.3, y * f * 3.1 + 7.9) + P.humidity, 0, 1);
    }

    function wetland(x, y) { return clim ? grid(clim.WET, x, y) : 0; }
    function temperature(x, y, e) {
      if (clim) return clamp(grid(clim.T0, x, y) - Math.max(0, e) * P.lapse, 0, 1);
      const v = y / H;
      const lat = Math.abs(v - 0.5) * 2;
      return clamp(1 - 0.7 * lat + P.temp + 0.13 * n6(x * F * 1.2, y * F * 1.2) - Math.max(0, e) * P.lapse, 0, 1);
    }

    return { elevation, moisture, temperature, wetland, noise: n6, noiseB: n4, noiseC: n5 };
  }

  function lerpC(out, a, b, t) {
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  function hash2(i, j) {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // Paint one square tile of the map. Returns RGBA bytes.
  // pal: palette of RGB arrays. setl: settlements [{x,y,r,a}].
  function renderTile(T, P, pal, setl, ppu, x0, y0, N) {
    const M = N + 2, step = 1 / ppu;
    const E = new Float32Array(M * M);
    for (let j = 0; j < M; j++) {
      const wy = y0 + (j - 0.5) * step;
      for (let i = 0; i < M; i++) E[j * M + i] = T.elevation(x0 + (i - 0.5) * step, wy, ppu);
    }
    const out = new Uint8ClampedArray(N * N * 4);
    const x1 = x0 + N * step, y1 = y0 + N * step;
    const loc = [];
    for (let k = 0; k < setl.length; k++) {
      const s = setl[k], R = s.r * (pal.fields ? 2.6 : 1.2);
      if (s.x + R > x0 && s.x - R < x1 && s.y + R > y0 && s.y - R < y1) loc.push(s);
    }
    const L = [-0.62, -0.68, 0.39]; // light from the north-west
    const ll = Math.hypot(L[0], L[1], L[2]); L[0] /= ll; L[1] /= ll; L[2] /= ll;
    // stronger relief as you zoom in, so small hills read on large-scale views
    const K = pal.relief * Math.pow(clamp(ppu / 1.1, 1, 400), 0.42), Kw = K * 0.25;
    const c = [0, 0, 0], ta = [0, 0, 0], tb = [0, 0, 0], tc = [0, 0, 0];
    const aged = pal.aged, ink = pal.ink, paper = pal.paper;
    const coastInk = pal.coastInk, ripples = pal.ripples;
    const n6 = T.noise, n4 = T.noiseB;
    const tex = (x, y, lam, amp) => {
      const px = lam * ppu;
      if (px < 1.5) return 0;
      return n6(x / lam, y / lam) * amp * (px < 3.5 ? (px - 1.5) * 0.5 : 1);
    };

    for (let j = 0; j < N; j++) {
      const wy = y0 + (j + 0.5) * step;
      for (let i = 0; i < N; i++) {
        const wx = x0 + (i + 0.5) * step;
        const idx = (j + 1) * M + i + 1;
        const e = E[idx];
        const dzdx = (E[idx + 1] - E[idx - 1]) * ppu * 0.5;
        const dzdy = (E[idx + M] - E[idx - M]) * ppu * 0.5;
        const grad = Math.sqrt(dzdx * dzdx + dzdy * dzdy) + 1e-9;
        let shadeK = e < 0 ? Kw : K;
        const nx = -dzdx * shadeK, ny = -dzdy * shadeK;
        const nl = Math.sqrt(nx * nx + ny * ny + 1);
        const lit = (nx * L[0] + ny * L[1] + L[2]) / nl / L[2]; // 1 on flat ground
        const m = T.moisture(wx, wy);
        const t = T.temperature(wx, wy, e);

        if (e < 0) {
          const d = -e;
          lerpC(c, pal.coast, pal.shallow, smooth(0, 0.07, d));
          if (d > 0.07) lerpC(c, c, pal.deep, smooth(0.07, 0.55, d));
          if (t < 0.12 && pal.ice) lerpC(c, c, pal.ice, smooth(0.12, 0.03, t) * 0.85);
          const sh = 1 + (lit - 1) * 0.6;
          c[0] *= sh; c[1] *= sh; c[2] *= sh;
          const wv = tex(wx, wy, 7, 0.025) + tex(wx * 1.7, wy, 1.2, 0.02);
          c[0] *= 1 + wv; c[1] *= 1 + wv; c[2] *= 1 + wv;
        } else {
          // biome colour from a smooth temperature x moisture table
          const wd = smooth(0.18, 0.5, m), ww = smooth(0.5, 0.82, m);
          lerpC(ta, pal.tundra, pal.taiga, smooth(0.25, 0.7, m));
          lerpC(tb, pal.steppe, pal.grass, wd); lerpC(tb, tb, pal.forest, ww);
          lerpC(tc, pal.desert, pal.savanna, wd); lerpC(tc, tc, pal.jungle, ww);
          if (t < 0.55) lerpC(c, ta, tb, smooth(0.18, 0.55, t));
          else lerpC(c, tb, tc, smooth(0.55, 0.9, t));
          const forest = (t < 0.55 ? smooth(0.25, 0.7, m) * (1 - smooth(0.18, 0.55, t)) : 0) + ww * (1 - Math.abs(t - 0.55) * 0.4);
          // texture: tree clumps and single trees show up as you zoom in
          const tr = tex(wx, wy, 2.4, 0.16) + tex(wx + 50, wy, 0.7, 0.14) + tex(wx, wy + 90, 0.22, 0.1);
          const fk = 1 - forest * (0.08 + tr) * pal.treeTex;
          const desertW = (1 - wd) * smooth(0.5, 0.85, t);
          const dune = desertW > 0.05 && ppu > 0.9 ? (tex(wx * 0.8 + wy * 0.2, wy * 1.3, 5, 0.045) + tex(wx, wy, 0.9, 0.035)) * desertW : 0;
          const mv = 1 + tex(wx, wy, 18, 0.06) + dune;
          c[0] *= fk * mv; c[1] *= fk * mv; c[2] *= fk * mv;
          // beaches
          if (e < 0.014 && t > 0.2) lerpC(c, c, pal.beach, smooth(0.014, 0.004, e) * (1 - ww * 0.6));
          // marsh and swamp on wet lowlands and river mouths
          const wet = e < 0.06 ? T.wetland(wx, wy) : 0;
          if (wet > 0.05) {
            const sw = clamp(wet * 1.25, 0, 1) * smooth(0.06, 0.03, e) * smooth(0.18, 0.3, t);
            const pool = tex(wx + 31, wy + 77, 1.6, 1) + tex(wx, wy, 0.45, 0.7);
            lerpC(c, c, pal.swamp, sw * 0.85);
            if (pool > 0.42 && ppu > 1.5) lerpC(c, c, pal.shallow, sw * clamp((pool - 0.42) * 3, 0, 0.7));
          }
          // bare rock on steep or high ground, snow above the snowline
          const steep = smooth(0.45, 1.3, grad * pal.steepScale);
          const rockW = clamp(smooth(0.3, 0.6, e) + steep * 0.6, 0, 1);
          if (rockW > 0) lerpC(c, c, pal.rock, rockW * 0.9);
          const snowLine = 0.5 + t * 0.45;
          let snowW = smooth(snowLine - 0.04, snowLine + 0.06, e + n4(wx * 0.05, wy * 0.05) * 0.03) * (1 - steep * 0.45);
          snowW = Math.max(snowW, smooth(0.13, 0.04, t));
          if (snowW > 0) lerpC(c, c, pal.snow, clamp(snowW, 0, 1));

          // towns: urban fabric and patchwork fields
          for (let k = 0; k < loc.length; k++) {
            const s = loc[k];
            const dx = wx - s.x, dy = wy - s.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const wob = 1 + 0.35 * n4(wx * 0.15, wy * 0.15);
            if (pal.urban && dist < s.r * wob && e < 0.4) {
              const ca = Math.cos(s.a), sa = Math.sin(s.a);
              const rx = dx * ca + dy * sa, ry = -dx * sa + dy * ca;
              const bs = 0.55, gxx = rx / bs, gyy = ry / bs;
              const fx = gxx - Math.floor(gxx), fy = gyy - Math.floor(gyy);
              const blk = hash2(Math.floor(gxx), Math.floor(gyy));
              const core = 1 - smooth(0, s.r * wob, dist);
              let a = smooth(s.r * wob, s.r * wob * 0.6, dist) * (0.55 + 0.45 * (blk < core + 0.25 ? 1 : 0.3));
              lerpC(c, c, pal.urban, a * 0.9);
              if (ppu * bs > 6) {
                const street = (fx < 0.12 || fy < 0.12) ? 1 : 0;
                const v = street ? pal.street : (0.9 + blk * 0.2);
                if (street) lerpC(c, c, pal.streetC, a * 0.7);
                else { c[0] *= v; c[1] *= v; c[2] *= v; }
              }
            } else if (pal.fields && dist < s.r * 2.6 && e < 0.3 && forest < 0.85) {
              const fs = 1.3;
              const ca = Math.cos(s.a), sa = Math.sin(s.a);
              const wq = n6(wx * 0.35, wy * 0.35) * 0.45;
              const rx = (dx * ca + dy * sa) / fs + wq, ry = (-dx * sa + dy * ca) / (fs * 0.7) + n6(wy * 0.35 + 4, wx * 0.35) * 0.45;
              const cx = Math.floor(rx), cy = Math.floor(ry);
              const hsh = hash2(cx + 991, cy + 17);
              const fx = rx - cx, fy = ry - cy;
              const fade = smooth(s.r * 2.6, s.r * 1.2, dist) * (1 - forest * 0.6);
              const fc = pal.fieldCols[(hsh * pal.fieldCols.length) | 0];
              lerpC(c, c, fc, fade * 0.5);
              if (ppu * fs > 6 && (fx < 0.035 || fy < 0.05)) lerpC(c, c, pal.hedge, fade * 0.35);
            }
          }
          const sh = clamp(0.3 + 0.7 * lit, 0.15, 1.6);
          c[0] *= sh; c[1] *= sh; c[2] *= sh;
          // gentle ambient occlusion in valleys keeps flat lowlands calm
        }

        // inked coastline and ripple lines for the old-map styles
        if (coastInk > 0) {
          const dpx = Math.abs(e) / grad * ppu;
          if (dpx < 1.4) lerpC(c, c, ink, clamp(1.4 - dpx, 0, 1) * coastInk);
          if (ripples > 0 && e < 0 && e > -0.09) {
            for (let r = 1; r <= 3; r++) {
              const lv = -0.022 * r;
              const dd = Math.abs(e - lv) / grad * ppu;
              if (dd < 0.8) lerpC(c, c, ink, (0.8 - dd) * ripples * (1 - r * 0.22));
            }
          }
        }

        if (aged > 0) {
          const lum = (c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15) / 255;
          ta[0] = paper[0] * (0.35 + 0.75 * lum); ta[1] = paper[1] * (0.35 + 0.75 * lum); ta[2] = paper[2] * (0.35 + 0.75 * lum);
          lerpC(c, c, ta, aged);
          const gi = Math.floor(wx * ppu), gj = Math.floor(wy * ppu);
          const grain = 1 + (hash2(gi, gj) - 0.5) * 0.07 + n4(wx * 0.004, wy * 0.004) * 0.07 + n6(wx * 0.03 + 9, wy * 0.03) * 0.03;
          c[0] *= grain; c[1] *= grain; c[2] *= grain * 0.98;
        }

        const o = (j * N + i) * 4;
        out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
      }
    }
    return out;
  }

  root.AtlasCore = { mulberry32, hashString, makeNoise, makeTerrain, renderTile, clamp, smooth, mix };
})(typeof self !== 'undefined' ? self : this);
