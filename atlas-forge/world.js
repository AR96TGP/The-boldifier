// Builds a whole world from a style and a seed: terrain grid, rivers, lakes,
// settlements, kingdoms, roads and every label. Pure data, no drawing.
(function (root) {
  'use strict';
  const { mulberry32, hashString, makeTerrain, makeNoise, clamp, smooth } = root.AtlasCore;
  const AtlasLang = root.AtlasLang, AtlasHistory = root.AtlasHistory;
  const { STYLES, describe, pick } = root.AtlasStyles;

  const W = 1600, H = 1200, CS = 5, GW = W / CS, GH = H / CS;
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

  // Binary min-heap of (index, priority)
  class Heap {
    constructor(n) { this.i = new Int32Array(n); this.p = new Float64Array(n); this.n = 0; }
    push(idx, pr) {
      let k = this.n++;
      if (k >= this.i.length) { const ni = new Int32Array(this.i.length * 2); ni.set(this.i); this.i = ni; const np = new Float64Array(this.p.length * 2); np.set(this.p); this.p = np; }
      while (k > 0) { const pa = (k - 1) >> 1; if (this.p[pa] <= pr) break; this.i[k] = this.i[pa]; this.p[k] = this.p[pa]; k = pa; }
      this.i[k] = idx; this.p[k] = pr;
    }
    pop() {
      const top = this.i[0]; this.lastP = this.p[0];
      const n = --this.n; const li = this.i[n], lp = this.p[n];
      let k = 0;
      for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && this.p[c + 1] < this.p[c]) c++; if (this.p[c] >= lp) break; this.i[k] = this.i[c]; this.p[k] = this.p[c]; k = c; }
      this.i[k] = li; this.p[k] = lp;
      return top;
    }
  }

  function chaikin(pts, iters) {
    let p = pts;
    for (let it = 0; it < iters; it++) {
      if (p.length < 3) return p;
      const q = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1];
        q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] !== undefined ? a[2] * 0.75 + b[2] * 0.25 : undefined]);
        q.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] !== undefined ? a[2] * 0.25 + b[2] * 0.75 : undefined]);
      }
      q.push(p[p.length - 1]);
      p = q;
    }
    return p;
  }

  // Join unit segments into polylines. segs: [x1,y1,x2,y2] on grid corners.
  function chainSegments(segs) {
    const key = (x, y) => x * 100003 + y;
    const adj = new Map();
    const used = new Uint8Array(segs.length);
    segs.forEach((s, i) => {
      for (const [x, y] of [[s[0], s[1]], [s[2], s[3]]]) { const k = key(x, y); if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); }
    });
    const lines = [];
    const walk = (si, fromX, fromY, out) => {
      let cur = si, x = fromX, y = fromY;
      while (cur >= 0) {
        used[cur] = 1;
        const s = segs[cur];
        const nx = s[0] === x && s[1] === y ? s[2] : s[0], ny = s[0] === x && s[1] === y ? s[3] : s[1];
        out.push([nx, ny]);
        x = nx; y = ny;
        const list = adj.get(key(x, y)); cur = -1;
        if (list) for (const c of list) if (!used[c]) { cur = c; break; }
      }
    };
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      const s = segs[i];
      const fwd = [[s[0], s[1]]];
      walk(i, s[0], s[1], fwd);
      // extend backwards from start
      const back = [];
      const list = adj.get(key(s[0], s[1]));
      let nxt = -1; if (list) for (const c of list) if (!used[c]) { nxt = c; break; }
      if (nxt >= 0) walk(nxt, s[0], s[1], back);
      lines.push(back.reverse().concat(fwd));
    }
    return lines;
  }

  // Marching squares: contour of field f > 0 on the grid, returns polylines in world units.
  function contour(f, gw, gh) {
    const segs = [];
    const P = (i, j) => f[j * gw + i];
    const pts = [];
    const ptKey = new Map();
    // Use interpolated points but chain via edge ids.
    const eid = (i, j, dir) => (j * gw + i) * 2 + dir; // dir 0: horizontal edge from (i,j) to (i+1,j); 1: vertical
    const ep = (i, j, dir) => {
      const k = eid(i, j, dir);
      if (ptKey.has(k)) return ptKey.get(k);
      const a = P(i, j), b = dir === 0 ? P(i + 1, j) : P(i, j + 1);
      const t = a / (a - b);
      const pt = dir === 0 ? [(i + t + 0.5) * CS, (j + 0.5) * CS] : [(i + 0.5) * CS, (j + t + 0.5) * CS];
      ptKey.set(k, pts.length); pts.push(pt);
      return pts.length - 1;
    };
    for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
      const a = P(i, j) > 0, b = P(i + 1, j) > 0, c = P(i + 1, j + 1) > 0, d = P(i, j + 1) > 0;
      const code = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const T = () => ep(i, j, 0), R = () => ep(i + 1, j, 1), B = () => ep(i, j + 1, 0), Lf = () => ep(i, j, 1);
      const add = (p, q) => segs.push([p, q]);
      switch (code) {
        case 1: case 14: add(Lf(), B()); break;
        case 2: case 13: add(B(), R()); break;
        case 3: case 12: add(Lf(), R()); break;
        case 4: case 11: add(T(), R()); break;
        case 5: add(Lf(), T()); add(B(), R()); break;
        case 6: case 9: add(T(), B()); break;
        case 7: case 8: add(Lf(), T()); break;
        case 10: add(T(), R()); add(Lf(), B()); break;
      }
    }
    // chain by shared point ids
    const adj = new Map();
    segs.forEach((s, i) => { for (const p of s) { if (!adj.has(p)) adj.set(p, []); adj.get(p).push(i); } });
    const used = new Uint8Array(segs.length);
    const loops = [];
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const line = [segs[i][0], segs[i][1]];
      let cur = segs[i][1];
      for (;;) {
        const l = adj.get(cur); let nx = -1;
        for (const c of l) if (!used[c]) { nx = c; break; }
        if (nx < 0) break;
        used[nx] = 1;
        cur = segs[nx][0] === cur ? segs[nx][1] : segs[nx][0];
        line.push(cur);
      }
      loops.push(line.map((id) => pts[id]));
    }
    return loops;
  }

  function generateWorld(styleKey, seedStr, opts) {
    opts = opts || {};
    const S = STYLES[styleKey];
    const seed = hashString(styleKey + ':' + seedStr);
    const rnd = mulberry32(seed ^ 0x9e3779b9);
    const nameRnd = mulberry32(seed ^ 0x51ed270b);
    const histRnd = mulberry32(seed ^ 0x2545f491);
    const P = { kL: 1, kW: 1, seed, W, H, freq: S.freq, warp: S.warp, ridge: S.ridge, edge: S.edge, center: S.center, bias: 0, lat: S.lat, humidity: S.humidity, temp: S.temp, lapse: S.lapse, craters: [], deltas: [] };
    for (let k = 0; k < S.craters; k++) {
      const r = 6 + Math.pow(rnd(), 2.2) * 55;
      P.craters.push({ x: 100 + rnd() * (W - 200), y: 100 + rnd() * (H - 200), r, depth: 0.05 + 0.002 * r });
    }
    let T = makeTerrain(P);
    const N = GW * GH;
    const gppu = 1 / CS * 2; // sample detail for the analysis grid
    const cx = (c) => (c % GW + 0.5) * CS, cy = (c) => (((c / GW) | 0) + 0.5) * CS;
    // pass 1: find sea level giving the wanted land fraction
    const tmp = new Float32Array(Math.ceil(GW / 2) * Math.ceil(GH / 2));
    let q = 0;
    for (let j = 0; j < GH; j += 2) for (let i = 0; i < GW; i += 2) tmp[q++] = T.elevation((i + 0.5) * CS, (j + 0.5) * CS, gppu * 0.5);
    const sorted = Array.from(tmp.subarray(0, q)).sort((a, b) => a - b);
    P.bias = -sorted[Math.floor((1 - S.land) * q)];
    T = makeTerrain(P);

    const E = new Float32Array(N), M = new Float32Array(N), TT = new Float32Array(N), T0 = new Float32Array(N);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) E[j * GW + i] = T.elevation((i + 0.5) * CS, (j + 0.5) * CS, gppu);
    {
      const landE = [], seaE = [];
      for (let c = 0; c < N; c++) (E[c] >= 0 ? landE : seaE).push(E[c]);
      landE.sort((a, b) => a - b); seaE.sort((a, b) => a - b);
      P.kL = 0.36 / Math.max(0.05, landE[Math.floor(landE.length * 0.9)] || 1);
      P.kW = 0.22 / Math.max(0.02, -(seaE[Math.floor(seaE.length * 0.5)] || -1));
      for (let c = 0; c < N; c++) E[c] = E[c] > 0 ? E[c] * P.kL : E[c] * P.kW;
    }
    const isLand = (c) => E[c] >= 0;

    // ---- climate: latitude sets the temperature and the prevailing wind; air
    // picks up moisture over sea, rains it out as it climbs, and arrives dry
    // on the far side of mountains (rain shadow)
    const latRow = new Float32Array(GH);
    for (let j = 0; j < GH; j++) latRow[j] = S.lat[0] + (S.lat[1] - S.lat[0]) * (j + 0.5) / GH;
    const nz = makeNoise(seed + 909);
    for (let j = 0; j < GH; j++) {
      const al = Math.abs(latRow[j]) / 90;
      for (let i = 0; i < GW; i++) T0[j * GW + i] = clamp(1.0 - 0.95 * Math.pow(al, 1.25) + S.temp + 0.05 * nz(i * 0.02, j * 0.02), 0, 1);
    }
    const sweep = (dir) => {
      const rain = new Float32Array(N);
      let h = new Float32Array(GH).fill(0.85), h2 = new Float32Array(GH);
      for (let s = 0; s < GW; s++) {
        const i = dir > 0 ? s : GW - 1 - s;
        for (let j = 0; j < GH; j++) {
          const c = j * GW + i, prev = s ? c - dir : c;
          if (E[c] < 0) h[j] += (1 - h[j]) * (0.025 + 0.06 * T0[c]);
          else {
            const pe = Math.max(0, E[prev]);
            const up = Math.max(0, E[c] - pe), dn = Math.max(0, pe - E[c]);
            let p = h[j] * (0.018 + up * 3.2 + E[c] * 0.03);
            if (dn > 0) p /= 1 + dn * 60;
            p = Math.min(p, h[j] * 0.7);
            rain[c] = p; h[j] -= p * 0.42;
          }
        }
        for (let j = 0; j < GH; j++) h2[j] = 0.5 * h[j] + 0.25 * h[j ? j - 1 : 0] + 0.25 * h[j < GH - 1 ? j + 1 : j];
        const t = h; h = h2; h2 = t;
      }
      return rain;
    };
    const rainW = sweep(1), rainE = sweep(-1);
    const windW = new Float32Array(GH); // 1 = wind blows from the west
    for (let j = 0; j < GH; j++) { const a = Math.abs(latRow[j]); windW[j] = smooth(24, 36, a) * (1 - smooth(54, 66, a)); }
    for (let j = 0; j < GH; j++) {
      const a = Math.abs(latRow[j]);
      const wetLat = 0.62 + 0.5 * Math.exp(-Math.pow(a / 11, 2)) - 0.34 * Math.exp(-Math.pow((a - 26) / 8, 2)) + 0.12 * Math.exp(-Math.pow((a - 50) / 12, 2));
      for (let i = 0; i < GW; i++) {
        const c = j * GW + i;
        if (E[c] < 0) { M[c] = 0.55; continue; }
        const r = rainE[c] * (1 - windW[j]) + rainW[c] * windW[j];
        M[c] = (1 - Math.exp(-r / 0.016 * 1.05)) * wetLat * 1.5;
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      const B = M.slice();
      for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
        const c = j * GW + i;
        M[c] = (B[c] * 4 + B[c - 1] + B[c + 1] + B[c - GW] + B[c + GW] + (B[c - GW - 1] + B[c - GW + 1] + B[c + GW - 1] + B[c + GW + 1]) * 0.5) / 10;
      }
    }
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const c = j * GW + i;
      M[c] = clamp(M[c] + S.humidity + 0.09 * nz(i * 0.035 + 40, j * 0.035), 0, 1);
      TT[c] = clamp(T0[c] - Math.max(0, E[c]) * P.lapse, 0, 1);
    }
    const WET = new Float32Array(N);
    const clim = { GW, GH, CS, M, T0, WET };
    T = makeTerrain(P, clim);

    // ---- drainage: priority flood fills pits and gives every cell a downstream
    const filled = new Float32Array(N), down = new Int32Array(N).fill(-1), seen = new Uint8Array(N);
    const order = new Int32Array(N); let oc = 0;
    const heap = new Heap(N);
    for (let c = 0; c < N; c++) {
      const i = c % GW, j = (c / GW) | 0;
      if (!isLand(c) || i === 0 || j === 0 || i === GW - 1 || j === GH - 1) { seen[c] = 1; filled[c] = E[c]; heap.push(c, E[c]); }
    }
    while (heap.n) {
      const c = heap.pop(); order[oc++] = c;
      const i = c % GW, j = (c / GW) | 0;
      for (const [dx, dy] of D8) {
        const ni = i + dx, nj = j + dy;
        if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        const n = nj * GW + ni;
        if (seen[n]) continue;
        seen[n] = 1;
        filled[n] = Math.max(E[n], filled[c] + 1e-5);
        down[n] = c;
        heap.push(n, filled[n]);
      }
    }
    // rain collects downhill: wet highlands feed big rivers, deserts feed few
    const flow = new Float32Array(N);
    for (let k = oc - 1; k >= 0; k--) {
      const c = order[k];
      if (!isLand(c)) continue;
      flow[c] += 0.12 + M[c] * 1.5;
      if (down[c] >= 0) flow[down[c]] += flow[c];
    }

    // ---- lakes: deep enough filled pits
    const lakeF = new Float32Array(N);
    const lakeMask = new Uint8Array(N);
    for (let c = 0; c < N; c++) if (isLand(c) && filled[c] - E[c] > 0.018) lakeMask[c] = 1;
    const comp = new Int32Array(N).fill(-1);
    const lakes = [];
    const floodComp = (start, test, id) => {
      const st = [start], cells = []; comp[start] = id;
      while (st.length) {
        const c = st.pop(); cells.push(c);
        const i = c % GW, j = (c / GW) | 0;
        for (let d = 0; d < 4; d++) {
          const ni = i + D8[d][0], nj = j + D8[d][1];
          if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
          const n = nj * GW + ni;
          if (comp[n] === -1 && test(n)) { comp[n] = id; st.push(n); }
        }
      }
      return cells;
    };
    let lid = 0;
    for (let c = 0; c < N; c++) {
      if (lakeMask[c] && comp[c] === -1) {
        const cells = floodComp(c, (n) => lakeMask[n] === 1, lid++);
        if (cells.length < 8) { for (const x of cells) lakeMask[x] = 0; continue; }
        let sx = 0, sy = 0; for (const x of cells) { sx += x % GW; sy += (x / GW) | 0; }
        lakes.push({ cells, cx: (sx / cells.length + 0.5) * CS, cy: (sy / cells.length + 0.5) * CS, size: cells.length });
      }
    }
    // keep the larger lakes only; dozens of ponds read as noise at map scale
    lakes.sort((a, b) => b.size - a.size);
    for (const lk of lakes.splice(14)) for (const x of lk.cells) lakeMask[x] = 0;
    for (let c = 0; c < N; c++) lakeF[c] = lakeMask[c] ? (filled[c] - E[c]) - 0.006 : -0.012;
    const lakeS = new Float32Array(N);
    for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
      const c = j * GW + i;
      lakeS[c] = (lakeF[c] * 4 + lakeF[c - 1] + lakeF[c + 1] + lakeF[c - GW] + lakeF[c + GW]) / 8;
    }
    const lakeLines = contour(lakeS, GW, GH).filter((l) => l.length > 6).map((l) => chaikin(l, 2));

    // ---- rivers: trace every stream from its source to where it joins a bigger one or the sea
    let landCount = 0; for (let c = 0; c < N; c++) if (isLand(c)) landCount++;
    const flows = []; for (let c = 0; c < N; c++) if (isLand(c)) flows.push(flow[c]);
    flows.sort((a, b) => b - a);
    const riverT = Math.max(14, flows[Math.min(flows.length - 1, Math.floor(landCount * 0.024))] || 14);
    const riverId = new Int32Array(N).fill(-1);
    const sources = [];
    const hasUp = new Uint8Array(N);
    for (let c = 0; c < N; c++) if (isLand(c) && flow[c] > riverT && down[c] >= 0) hasUp[down[c]] = 1;
    for (let c = 0; c < N; c++) if (isLand(c) && flow[c] > riverT && !hasUp[c]) sources.push(c);
    sources.sort((a, b) => flow[b] - flow[a]);
    const jit = (c, k) => { const h = Math.sin(c * 12.9898 + k * 78.233) * 43758.5453; return (h - Math.floor(h) - 0.5) * 0.7; };
    // rivers wander more on flat lowlands
    const wander = (c) => 1 + 1.1 * smooth(0.1, 0.02, E[c]);
    const raw = [];
    for (const s of sources) {
      const pts = [], cells = []; let c = s; const rid = raw.length;
      let guard = 0, toSea = false;
      while (c >= 0 && guard++ < 5000) {
        const i = c % GW, j = (c / GW) | 0, wn = isLand(c) ? wander(c) : 1;
        pts.push([(i + 0.5 + jit(c, 1) * wn) * CS, (j + 0.5 + jit(c, 2) * wn) * CS, flow[c] || (pts.length ? pts[pts.length - 1][2] : 0)]);
        cells.push(c);
        if (!isLand(c)) { toSea = true; break; }
        if (riverId[c] >= 0 && c !== s) break;
        riverId[c] = rid;
        c = down[c];
      }
      raw.push(pts.length < 3 ? null : { pts, cells, toSea, flow: pts[Math.max(0, pts.length - 2)][2] });
    }
    // deltas: the biggest rivers reaching a gentle coast build a fan of new land
    const deltaOf = new Map();
    raw.map((r, i) => i).filter((i) => raw[i] && raw[i].toSea && raw[i].cells.length > 10 && raw[i].flow > riverT * 5)
      .sort((a, b) => raw[b].flow - raw[a].flow).slice(0, 7).forEach((i) => {
        const r = raw[i], n = r.cells.length;
        const mouth = r.cells[n - 2], up = r.cells[Math.max(0, n - 7)];
        if (E[up] > 0.07) return; // steep coast: no delta
        let dx = cx(mouth) - cx(up), dy = cy(mouth) - cy(up); const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const rad = clamp(7 + Math.sqrt(r.flow / riverT) * 2.4, 9, 24);
        const d = { x: cx(mouth) + dx * rad * 0.35, y: cy(mouth) + dy * rad * 0.35, r: rad, amp: 0.05 };
        if (P.deltas.some((o) => Math.hypot(o.x - d.x, o.y - d.y) < o.r + rad)) return;
        P.deltas.push(d);
        deltaOf.set(i, { dx, dy, rad });
      });
    for (const d of P.deltas) {
      const i0 = Math.max(0, Math.floor((d.x - d.r) / CS)), i1 = Math.min(GW - 1, Math.ceil((d.x + d.r) / CS));
      const j0 = Math.max(0, Math.floor((d.y - d.r) / CS)), j1 = Math.min(GH - 1, Math.ceil((d.y + d.r) / CS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * GW + i; E[c] = T.elevation(cx(c), cy(c), gppu); }
    }
    const rivers = [];
    const rawToRiver = new Int32Array(raw.length).fill(-1);
    raw.forEach((r, ri) => {
      if (!r) return;
      // trim or extend the mouth so it meets the detailed coastline
      let sm = chaikin(r.pts, 3);
      let cut = -1;
      for (let k = 2; k < sm.length; k++) if (T.elevation(sm[k][0], sm[k][1], 6) < -0.004) { cut = k; break; }
      if (cut > 0) sm = sm.slice(0, cut + 1);
      else if (sm.length > 2 && r.toSea) {
        const a = sm[sm.length - 2], b = sm[sm.length - 1];
        const dl0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const dd = deltaOf.get(ri);
        const dx = dd ? dd.dx : (b[0] - a[0]) / dl0, dy = dd ? dd.dy : (b[1] - a[1]) / dl0;
        for (let k = 1; k <= 34; k++) {
          const x = b[0] + dx * k * 1.2 + (dd ? Math.sin(k * 0.7 + ri) * 0.8 : 0), y = b[1] + dy * k * 1.2 + (dd ? Math.cos(k * 0.6 + ri) * 0.8 : 0);
          sm.push([x, y, b[2]]);
          if (T.elevation(x, y, 6) < -0.004) break;
        }
      }
      rawToRiver[ri] = rivers.length;
      const mid = r.cells[r.cells.length >> 1];
      rivers.push({ pts: sm, len: r.pts.length, maxFlow: r.flow, mid, toSea: r.toSea });
      const dd = deltaOf.get(ri);
      if (dd) {
        // distributaries fan out from the apex of the delta
        let apex = sm.length - 1, acc = 0;
        while (apex > 1 && acc < dd.rad * 1.15) { acc += Math.hypot(sm[apex][0] - sm[apex - 1][0], sm[apex][1] - sm[apex - 1][1]); apex--; }
        const base = Math.atan2(dd.dy, dd.dx);
        const nB = 2 + (rnd() < 0.6 ? 1 : 0) + (r.flow > riverT * 20 ? 1 : 0);
        for (let b = 0; b < nB; b++) {
          const side = b % 2 ? 1 : -1;
          let ang = base + side * (0.3 + rnd() * 0.45 + (b > 1 ? 0.3 : 0));
          let x = sm[apex][0], y = sm[apex][1];
          const share = 0.18 + rnd() * 0.2;
          const pts = [[x, y, r.flow * share]];
          for (let k = 0; k < 70; k++) {
            ang += (rnd() - 0.5) * 0.3 + (base - ang) * 0.02;
            x += Math.cos(ang) * 1.3; y += Math.sin(ang) * 1.3;
            pts.push([x, y, r.flow * share]);
            if (k > 2 && T.elevation(x, y, 6) < -0.004) break;
          }
          if (pts.length > 4) rivers.push({ pts: chaikin(pts, 1), len: pts.length, maxFlow: r.flow * share, branch: true, mid, toSea: true });
        }
        rivers[rawToRiver[ri]].delta = true;
      }
    });

    // ---- distance to water (BFS), coastal flags
    const bfs = (test) => {
      const dist = new Int16Array(N).fill(9999);
      const qq = [];
      for (let c = 0; c < N; c++) if (test(c)) { dist[c] = 0; qq.push(c); }
      for (let h = 0; h < qq.length; h++) {
        const c = qq[h]; const i = c % GW, j = (c / GW) | 0;
        for (let d = 0; d < 4; d++) {
          const ni = i + D8[d][0], nj = j + D8[d][1];
          if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
          const n = nj * GW + ni;
          if (dist[n] > dist[c] + 1) { dist[n] = dist[c] + 1; qq.push(n); }
        }
      }
      return dist;
    };
    const distW = bfs((c) => !isLand(c)), distL = bfs((c) => isLand(c));

    // ---- wetlands: flat, wet ground along lower rivers, deltas and soggy coasts
    for (let c = 0; c < N; c++) {
      if (!isLand(c) || E[c] > 0.05 || TT[c] < 0.22) continue;
      let v = 0;
      if (flow[c] > riverT * 0.6 && M[c] > 0.4) v = 0.75 * smooth(0.05, 0.012, E[c]) * smooth(0.4, 0.6, M[c]);
      if (distW[c] <= 3 && M[c] > 0.62 && E[c] < 0.025) v = Math.max(v, (M[c] - 0.55) * 2.2);
      if (M[c] > 0.78 && E[c] < 0.03) v = Math.max(v, 0.55);
      WET[c] = clamp(v, 0, 1);
    }
    for (const d of P.deltas) {
      const i0 = Math.max(1, Math.floor((d.x - d.r) / CS)), i1 = Math.min(GW - 2, Math.ceil((d.x + d.r) / CS));
      const j0 = Math.max(1, Math.floor((d.y - d.r) / CS)), j1 = Math.min(GH - 2, Math.ceil((d.y + d.r) / CS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * GW + i; if (isLand(c) && Math.hypot(cx(c) - d.x, cy(c) - d.y) < d.r && TT[c] > 0.22) WET[c] = Math.max(WET[c], 0.8); }
    }
    {
      const B = WET.slice();
      for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const c = j * GW + i; WET[c] = (B[c] * 3 + B[c - 1] + B[c + 1] + B[c - GW] + B[c + GW]) / 7; }
    }

    // ---- settlements
    const used = new Set();
    const uniq = (fn) => { for (let k = 0; k < 20; k++) { const n = fn(); if (n && !used.has(n)) { used.add(n); return n; } } const n = fn() + ' ' + ((nameRnd() * 9 + 2) | 0); used.add(n); return n; };
    const score = new Float32Array(N);
    const cand = [];
    for (let c = 0; c < N; c++) {
      if (!isLand(c) || lakeMask[c]) continue;
      const i = c % GW, j = (c / GW) | 0;
      if (i < 3 || j < 3 || i > GW - 4 || j > GH - 4) continue;
      let s = 1 - clamp(E[c] * 2.6, 0, 1);
      if (distW[c] <= 2) s += 0.55;
      if (flow[c] > riverT) s += 0.45 + Math.min(0.5, Math.log(flow[c] / riverT) * 0.15);
      s -= Math.abs(TT[c] - 0.6) * 1.0;
      s -= Math.abs(M[c] - 0.55) * 0.7;
      s -= WET[c] * 0.5;
      if (E[c] > 0.45) s -= 2;
      s += rnd() * 0.55;
      score[c] = s; cand.push(c);
    }
    cand.sort((a, b) => score[b] - score[a]);
    const areaK = Math.sqrt(landCount / (N * 0.45));
    const spacing = [210, 105, 52, 26].map((d) => d * clamp(areaK, 0.55, 1.2));
    const setl = [];
    const tooClose = (x, y, d) => { for (const s of setl) { const dx = s.x - x, dy = s.y - y; if (dx * dx + dy * dy < d * d) return true; } return false; };
    for (let tier = 0; tier < 4; tier++) {
      let placed = 0;
      for (const c of cand) {
        if (placed >= S.counts[tier]) break;
        const x = cx(c), y = cy(c);
        if (tooClose(x, y, spacing[tier])) continue;
        // make sure the exact spot is dry land at full detail
        let ok = false, px = x, py = y;
        for (let t = 0; t < 8 && !ok; t++) {
          const tx = x + (t ? (rnd() - 0.5) * CS : 0), ty = y + (t ? (rnd() - 0.5) * CS : 0);
          if (T.elevation(tx, ty, 64) > 0.004) { ok = true; px = tx; py = ty; }
        }
        if (!ok) continue;
        setl.push({ x: px, y: py, c, tier, coastal: distW[c] <= 2, rid: riverId[c] >= 0 ? rawToRiver[riverId[c]] : -1, highland: E[c] > 0.22 });
        placed++;
      }
    }

    // ---- nations: grow outwards from capitals, crossing mountains costs more
    const region = new Int16Array(N).fill(-1);
    const rcost = new Float64Array(N).fill(Infinity);
    const rh = new Heap(N);
    const capitals = setl.filter((s) => s.tier === 0);
    capitals.forEach((s, k) => { rcost[s.c] = 0; region[s.c] = k; rh.push(s.c, 0); });
    while (rh.n) {
      const c = rh.pop(); const cc = rh.lastP;
      if (cc > rcost[c]) continue;
      const i = c % GW, j = (c / GW) | 0;
      for (let d = 0; d < 8; d++) {
        const ni = i + D8[d][0], nj = j + D8[d][1];
        if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        const n = nj * GW + ni;
        const step = (d < 4 ? 1 : 1.414) * (isLand(n) ? 1 + Math.abs(E[n] - E[c]) * 90 + Math.max(0, E[n] - 0.3) * 12 + (flow[n] > riverT * 6 ? 2 : 0) : 7);
        const nc = cc + step;
        if (nc < rcost[n]) { rcost[n] = nc; region[n] = region[c]; rh.push(n, nc); }
      }
    }

    // ---- languages: one per nation, from the families that suit the style
    const pool = AtlasLang.POOLS[styleKey].slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = (nameRnd() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const langs = capitals.map((_, k) => AtlasLang.makeLanguage(nameRnd, pool[k % pool.length]));
    if (!langs.length) langs.push(AtlasLang.makeLanguage(nameRnd, pool[0]));
    const namers = langs.map((l) => AtlasLang.namerFor(S.names, l));
    const deadLang = AtlasLang.makeLanguage(nameRnd, pool[(nameRnd() * pool.length) | 0]);
    const nearestCap = (x, y) => { let b = 0, bd = Infinity; capitals.forEach((s, k) => { const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < bd) { bd = d; b = k; } }); return b; };
    const namerAt = (c) => namers[region[c] >= 0 && isLand(c) ? region[c] : nearestCap(cx(c), cy(c))] || namers[0];

    const regions = capitals.map((s, k) => {
      const short = langs[k].word(nameRnd, 'region');
      const fixed = Object.create(S.names); fixed.root = () => short;
      return { name: uniq(() => fixed.region(nameRnd)), short, capital: s, cells: 0, sx: 0, sy: 0, language: langs[k].demonym, family: langs[k].familyLabel };
    });
    for (let c = 0; c < N; c++) if (isLand(c) && region[c] >= 0) { const r = regions[region[c]]; r.cells++; r.sx += c % GW; r.sy += (c / GW) | 0; }
    // border segments between land cells of different nations, and who borders whom
    const bsegs = [];
    const pairMap = new Map();
    const notePair = (a, b, gx, gy) => {
      if (a < 0 || b < 0) return;
      const k = a < b ? a * 64 + b : b * 64 + a;
      let p = pairMap.get(k); if (!p) { p = { a: Math.min(a, b), b: Math.max(a, b), len: 0, pts: [] }; pairMap.set(k, p); }
      p.len++; p.pts.push(gx, gy);
    };
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const c = j * GW + i;
      if (!isLand(c)) continue;
      if (i < GW - 1 && isLand(c + 1) && region[c + 1] !== region[c]) { bsegs.push([i + 1, j, i + 1, j + 1]); notePair(region[c], region[c + 1], i + 1, j + 0.5); }
      if (j < GH - 1 && isLand(c + GW) && region[c + GW] !== region[c]) { bsegs.push([i, j + 1, i + 1, j + 1]); notePair(region[c], region[c + GW], i + 0.5, j + 1); }
    }
    const pairs = [...pairMap.values()].filter((p) => p.len >= 6).map((p) => {
      const k = (p.pts.length >> 2) * 2; // a point from the middle of the shared border
      return { a: p.a, b: p.b, len: p.len, x: p.pts[k] * CS, y: p.pts[k + 1] * CS };
    });
    const borders = chainSegments(bsegs).filter((l) => l.length > 2).map((l) => {
      const pts = l.map(([gx, gy]) => [gx * CS + jit(gx * 7 + gy * 131, 3) * CS * 0.5, gy * CS + jit(gx * 13 + gy * 17, 4) * CS * 0.5]);
      return chaikin(pts, 3);
    });

    // name the big rivers in the language of the land they cross
    const bigRivers = rivers.map((r, i) => i).filter((i) => rivers[i].len > 14 && !rivers[i].branch).sort((a, b) => rivers[b].maxFlow - rivers[a].maxFlow).slice(0, S.rivers);
    for (const i of bigRivers) rivers[i].name = uniq(() => namerAt(rivers[i].mid).river(nameRnd));

    // ---- names for settlements (need nation + river)
    for (const s of setl) {
      s.region = region[s.c];
      s.regionName = s.region >= 0 ? regions[s.region].name : null;
      s.culture = null;
      s.language = (langs[s.region] || langs[0]).demonym;
      s.river = s.rid >= 0 && rivers[s.rid] ? rivers[s.rid].name || null : null;
      s.port = s.coastal && s.tier < 3;
      const nm = namers[s.region] || namers[0];
      s.name = uniq(() => nm.place(nameRnd, s.port ? 'port' : s.tier, s));
      const L = S.lists;
      const [lo, hi] = L.pop[s.tier];
      s.pop = Math.round(lo * Math.pow(hi / lo, Math.pow(rnd(), 1.4)));
      s.kind = L.kinds[s.tier];
      const kn = [...L.known].sort(() => rnd() - 0.5);
      s.known = kn.slice(0, s.tier < 2 ? 3 : 2);
      s.elev = Math.round(E[s.c] * 5200);
      s.a = rnd() * Math.PI;
      s.r = [13, 7.5, 3.2, 1.1][s.tier] * (0.8 + rnd() * 0.5);
    }

    // ---- roads: minimum spanning network between towns, routed over terrain
    const roadUse = new Uint8Array(N);
    const gcost = new Float64Array(N), gfrom = new Int32Array(N), gstamp = new Int32Array(N);
    let stamp = 0;
    const cellCost = (c, from) => {
      if (!isLand(c)) return Infinity;
      let k = 1 + Math.abs(E[c] - E[from]) * 70 + Math.max(0, E[c] - 0.28) * 10 + (distW[c] <= 1 ? 0.6 : 0) + WET[c] * 3;
      if (lakeMask[c]) k += 40;
      if (flow[c] > riverT * 2) k += 3;
      if (roadUse[c]) k *= 0.45;
      return k;
    };
    const astar = (a, b, maxCost) => {
      stamp++;
      const h = new Heap(1024);
      const bi = b % GW, bj = (b / GW) | 0;
      gstamp[a] = stamp; gcost[a] = 0; gfrom[a] = -1; h.push(a, 0);
      let exp = 0;
      while (h.n) {
        const c = h.pop();
        if (c === b) break;
        if (++exp > 60000) return null;
        const i = c % GW, j = (c / GW) | 0;
        for (let d = 0; d < 8; d++) {
          const ni = i + D8[d][0], nj = j + D8[d][1];
          if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
          const n = nj * GW + ni;
          const k = cellCost(n, c);
          if (k === Infinity) continue;
          const nc = gcost[c] + k * (d < 4 ? 1 : 1.414);
          if (nc > maxCost) continue;
          if (gstamp[n] !== stamp || nc < gcost[n]) {
            gstamp[n] = stamp; gcost[n] = nc; gfrom[n] = c;
            h.push(n, nc + Math.hypot(ni - bi, nj - bj) * 0.45);
          }
        }
      }
      if (gstamp[b] !== stamp) return null;
      const path = []; let c = b;
      while (c >= 0) { path.push(c); c = gfrom[c]; }
      return path.reverse();
    };
    const nodes = setl.filter((s) => s.tier <= 2);
    const edges = [];
    for (let a = 0; a < nodes.length; a++) {
      const near = nodes.map((n, b) => [b, Math.hypot(n.x - nodes[a].x, n.y - nodes[a].y)]).filter(([b, d]) => b !== a && d < 330).sort((p, q) => p[1] - q[1]).slice(0, 4);
      for (const [b, d] of near) if (a < b || !near.find((x) => x[0] === a)) edges.push([a, b, d]);
    }
    edges.sort((p, q) => p[2] - q[2]);
    const parent = nodes.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const chosen = [];
    const seenE = new Set();
    for (const [a, b, d] of edges) {
      const k = a < b ? a + ':' + b : b + ':' + a;
      if (seenE.has(k)) continue; seenE.add(k);
      const ra = find(a), rb = find(b);
      if (ra !== rb) { parent[ra] = rb; chosen.push([a, b, d]); }
      else if (rnd() < S.roadRate && d < 220) chosen.push([a, b, d]);
    }
    chosen.sort((p, q) => Math.max(nodes[p[0]].tier, nodes[p[1]].tier) - Math.max(nodes[q[0]].tier, nodes[q[1]].tier) || p[2] - q[2]);
    const roads = [];
    const toPts = (path) => chaikin(path.map((c) => [(c % GW + 0.5 + jit(c, 5) * 0.6) * CS, (((c / GW) | 0) + 0.5 + jit(c, 6) * 0.6) * CS]), 3);
    for (const [a, b, d] of chosen) {
      const A = nodes[a], B = nodes[b];
      const path = astar(A.c, B.c, d / CS * 9 + 60);
      if (!path) continue;
      for (const c of path) roadUse[c] = 1;
      const pts = toPts(path);
      pts[0] = [A.x, A.y]; pts[pts.length - 1] = [B.x, B.y];
      roads.push({ cls: Math.max(A.tier, B.tier) <= 1 ? 0 : 1, pts });
    }
    for (const v of setl.filter((s) => s.tier === 3)) {
      let best = null, bd = 95;
      for (const n of nodes) { const d = Math.hypot(n.x - v.x, n.y - v.y); if (d < bd) { bd = d; best = n; } }
      if (!best) continue;
      const path = astar(v.c, best.c, bd / CS * 8 + 30);
      if (!path || path.length < 2) continue;
      for (const c of path) roadUse[c] = 1;
      const pts = toPts(path); pts[0] = [v.x, v.y]; pts[pts.length - 1] = [best.x, best.y];
      roads.push({ cls: 2, pts });
    }

    // ---- history: written onto the map as ruins, old capitals and disputed land
    const pois = [];
    const farFromAll = (x, y, d) => !setl.some((s) => Math.hypot(s.x - x, s.y - y) < d * (s.tier < 2 ? 1 : 0.5)) && !pois.some((p) => Math.hypot(p.x - x, p.y - y) < d);
    const disputedGrid = new Uint8Array(N);
    const history = AtlasHistory.build({
      styleKey, rnd: histRnd, nameRnd, regions, setl, pairs, deadLang, langs, uniq, depth: opts.historyDepth,
      findSpot: (minDist) => {
        for (let t = 0; t < 300; t++) { const c = cand[(histRnd() * cand.length * 0.6) | 0]; if (c !== undefined && farFromAll(cx(c), cy(c), minDist)) return { x: cx(c), y: cy(c), c }; }
        return null;
      },
      findSpotNear: (x, y, rad, reg) => {
        for (let t = 0; t < 400; t++) { const c = cand[(histRnd() * cand.length) | 0]; if (c !== undefined && region[c] === reg && Math.hypot(cx(c) - x, cy(c) - y) < rad && farFromAll(cx(c), cy(c), 22)) return { x: cx(c), y: cy(c), c }; }
        return null;
      },
      addPoi: (p) => {
        const c = clamp(Math.floor(p.y / CS), 0, GH - 1) * GW + clamp(Math.floor(p.x / CS), 0, GW - 1);
        p.elev = Math.round(Math.max(0, E[c]) * 5200);
        p.region = region[c] >= 0 && regions[region[c]] ? regions[region[c]].name : null;
        pois.push(p); return p;
      },
      nearest: (x, y) => { let b = null, bd = Infinity; for (const s of nodes) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = s; } } return b; },
      makeZone: (pr, loser) => {
        // the loser's land within reach of the shared border, around its middle
        const other = loser === pr.a ? pr.b : pr.a;
        const mi = pr.x / CS, mj = pr.y / CS, RAD = 24, DEPTH = 9;
        const depth = new Int16Array(N).fill(-1);
        let qq = [];
        for (let j = Math.max(1, (mj - RAD) | 0); j < Math.min(GH - 1, mj + RAD); j++) for (let i = Math.max(1, (mi - RAD) | 0); i < Math.min(GW - 1, mi + RAD); i++) {
          const c = j * GW + i;
          if (region[c] !== loser || !isLand(c) || Math.hypot(i - mi, j - mj) > RAD) continue;
          if (region[c - 1] === other || region[c + 1] === other || region[c - GW] === other || region[c + GW] === other) { depth[c] = 0; qq.push(c); }
        }
        for (let h = 0; h < qq.length; h++) {
          const c = qq[h]; if (depth[c] >= DEPTH) continue;
          const i = c % GW, j = (c / GW) | 0;
          for (let d = 0; d < 4; d++) {
            const ni = i + D8[d][0], nj = j + D8[d][1];
            if (ni < 1 || nj < 1 || ni >= GW - 1 || nj >= GH - 1) continue;
            const n = nj * GW + ni;
            if (depth[n] < 0 && region[n] === loser && isLand(n) && Math.hypot(ni - mi, nj - mj) <= RAD) { depth[n] = depth[c] + 1; qq.push(n); }
          }
        }
        if (qq.length < 30) return null;
        const f = new Float32Array(N).fill(-1);
        let sx = 0, sy = 0;
        for (const c of qq) { f[c] = 1; disputedGrid[c] = 1; sx += c % GW; sy += (c / GW) | 0; }
        const g = new Float32Array(N).fill(-1);
        for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const c = j * GW + i; g[c] = (f[c] * 4 + f[c - 1] + f[c + 1] + f[c - GW] + f[c + GW]) / 8; }
        const polys = contour(g, GW, GH).filter((l) => l.length > 8).map((l) => chaikin(l, 2));
        if (!polys.length) return null;
        let best = qq[0], bd = Infinity; const mx = sx / qq.length, my = sy / qq.length;
        for (const c of qq) { const d = (c % GW - mx) ** 2 + (((c / GW) | 0) - my) ** 2; if (d < bd) { bd = d; best = c; } }
        return { polys, x: cx(best), y: cy(best) };
      },
    });

    // ---- labels for seas, lakes, mountains, forests, deserts
    const labels = [];
    comp.fill(-1);
    let wid = 0;
    const waters = [];
    for (let c = 0; c < N; c++) {
      if (!isLand(c) && comp[c] === -1) waters.push(floodComp(c, (n) => !isLand(n), wid++));
    }
    waters.sort((a, b) => b.length - a.length);
    let firstBig = true;
    for (const cells of waters) {
      if (cells.length < 40) break;
      const taken = [];
      const sortedCells = cells.slice().sort((a, b) => distL[b] - distL[a]);
      const maxLabels = cells.length > 6000 ? 4 : cells.length > 1200 ? 2 : 1;
      for (const c of sortedCells) {
        if (taken.length >= maxLabels) break;
        if (distL[c] < 4) break;
        const x = cx(c), y = cy(c);
        if (taken.some(([tx, ty]) => Math.hypot(tx - x, ty - y) < 420)) continue;
        taken.push([x, y]);
        const big = firstBig && taken.length === 1 && cells.length > 6000;
        if (big) firstBig = false;
        labels.push({ type: 'sea', text: uniq(() => namerAt(c).sea(nameRnd, big)), x, y, size: big ? 1.25 : distL[c] > 12 ? 1 : 0.8, pr: big ? 90 : 70 });
      }
    }
    for (const lk of lakes) {
      if (lk.size < 10) continue;
      let best = lk.cells[0];
      for (const c of lk.cells) if (filled[c] - E[c] > filled[best] - E[best]) best = c;
      labels.push({ type: 'lake', text: uniq(() => namerAt(best).lake(nameRnd)), x: cx(best), y: cy(best), size: 0.8, pr: 40, minZ: 1.6 });
    }
    // components of a mask -> labels with orientation
    const featureLabels = (mask, minSize, type, nameFn, pr, minZ) => {
      comp.fill(-1);
      let id = 0;
      const out = [];
      for (let c = 0; c < N; c++) {
        if (mask(c) && comp[c] === -1) {
          const cells = floodComp(c, mask, id++);
          if (cells.length < minSize) continue;
          let sx = 0, sy = 0;
          for (const x of cells) { sx += x % GW; sy += (x / GW) | 0; }
          const mx = sx / cells.length, my = sy / cells.length;
          let cxx = 0, cyy = 0, cxy = 0;
          for (const x of cells) { const dx = x % GW - mx, dy = ((x / GW) | 0) - my; cxx += dx * dx; cyy += dy * dy; cxy += dx * dy; }
          let ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
          if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
          ang = clamp(ang, -0.9, 0.9);
          let best = cells[0], bd = Infinity;
          for (const x of cells) { const d = (x % GW - mx) ** 2 + (((x / GW) | 0) - my) ** 2; if (d < bd) { bd = d; best = x; } }
          out.push({ type, text: uniq(() => nameFn(namerAt(best), nameRnd)), x: cx(best), y: cy(best), ang, size: clamp(0.75 + cells.length / 2500, 0.75, 1.15), pr, minZ, cells });
        }
      }
      return out;
    };
    const strip = (l) => { const o = { ...l }; delete o.cells; return o; };
    const ranges = featureLabels((c) => isLand(c) && E[c] > 0.3, 18, 'range', (n, r) => n.range(r), 55, 1.15);
    labels.push(...ranges.map(strip));
    labels.push(...featureLabels((c) => isLand(c) && !lakeMask[c] && E[c] < 0.3 && M[c] > 0.62 && TT[c] > 0.25 && WET[c] < 0.4, 70, 'forest', (n, r) => n.forest(r), 35, 1.8).map(strip));
    labels.push(...featureLabels((c) => isLand(c) && E[c] < 0.3 && M[c] < 0.24 && TT[c] > 0.5, 90, 'desert', (n, r) => n.desert(r), 36, 1.3).map(strip));
    labels.push(...featureLabels((c) => isLand(c) && WET[c] > 0.45, 40, 'swamp', (n, r) => (n.swamp ? n.swamp(r) : n.root(r) + ' Marsh'), 34, 1.8).map(strip));
    for (const z of history.zones) labels.push({ type: 'disputed', text: 'Disputed', x: z.x, y: z.y, size: 0.85, pr: 45, minZ: 1.1 });

    // ---- points of interest: tallest peaks + style landmarks
    for (const rg of ranges.slice(0, 12)) {
      let best = rg.cells[0];
      for (const c of rg.cells) if (E[c] > E[best]) best = c;
      pois.push({ x: cx(best), y: cy(best), name: uniq(() => namerAt(best).peak(nameRnd)), kind: 'Peak', elev: Math.round(E[best] * 5200 + 300), range: rg.text, icon: 'peak' });
    }
    for (let k = 0; k < 10 && cand.length; k++) {
      const c = cand[(rnd() * cand.length) | 0];
      const x = cx(c), y = cy(c);
      if (setl.some((s) => Math.hypot(s.x - x, s.y - y) < 30) || pois.some((p) => Math.hypot(p.x - x, p.y - y) < 60)) continue;
      const kind = pick(rnd, S.poi);
      pois.push({ x, y, name: uniq(() => kind + ' of ' + namerAt(c).root(nameRnd)), kind, region: region[c] >= 0 ? regions[region[c]].name : null, icon: 'poi', elev: Math.round(E[c] * 5200) });
    }

    // national labels
    for (const [k, r] of regions.entries()) {
      if (r.cells < 30) continue;
      const mx = r.sx / r.cells, my = r.sy / r.cells;
      let best = r.capital.c, bd = Infinity;
      for (let c = 0; c < N; c++) {
        if (region[c] !== k || !isLand(c)) continue;
        const d = (c % GW - mx) ** 2 + (((c / GW) | 0) - my) ** 2 - distW[c] * 6;
        if (d < bd) { bd = d; best = c; }
      }
      labels.push({ type: 'region', text: r.name, x: cx(best), y: cy(best), size: clamp(0.8 + r.cells / 9000, 0.85, 1.3), pr: 100 });
    }

    for (const s of setl) {
      s.sea = null;
      s.regionName = s.region >= 0 ? regions[s.region].name : null;
      s.desc = describe(styleKey, s, null, rnd);
    }

    let bigIdx = 0; regions.forEach((r, k) => { if (r.cells > regions[bigIdx].cells) bigIdx = k; });
    const worldName = (namers[bigIdx] || namers[0]).world(nameRnd);

    return {
      styleKey, seedStr, seed, P, W, H, CS, GW, GH, E, M, TT, clim, region, regions, flow, riverT, lakeMask, disputedGrid,
      rivers, lakeLines, borders, roads, settlements: setl, labels, pois, worldName, history, T,
    };
  }

  root.AtlasWorld = { generateWorld, W, H };
})(typeof self !== 'undefined' ? self : this);
