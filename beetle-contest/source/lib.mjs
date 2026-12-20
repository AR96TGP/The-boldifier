// Core modelling library: 2D shape SDFs, implicit-surface mesher (surface nets
// with Newton projection), lathe/tube helpers, and a minimal GLB writer.

// ---------- math helpers ----------
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// polynomial smooth min / max
export function smin(a, b, k) { if (k <= 0) return Math.min(a, b); const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }
export function smax(a, b, k) { return -smin(-a, -b, k); }

// ---------- curves ----------
// Closed or open Catmull-Rom resampling of a control polyline.
export function catmull(pts, closed = true, perSeg = 12) {
  const n = pts.length, out = [];
  const P = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let s = 0; s < perSeg; s++) {
      const t = s / perSeg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push(p1.map((_, k) => f(p0[k], p1[k], p2[k], p3[k])));
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}

// ---------- 2D polygon SDF baked to a grid ----------
export class Shape2D {
  // poly: array of [u,v] (closed). res: grid cell size. pad: margin around bbox.
  constructor(poly, res = 0.5, pad = 40) {
    this.poly = poly;
    let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    for (const [u, v] of poly) { u0 = Math.min(u0, u); v0 = Math.min(v0, v); u1 = Math.max(u1, u); v1 = Math.max(v1, v); }
    this.u0 = u0 - pad; this.v0 = v0 - pad; this.res = res;
    this.nu = Math.ceil((u1 - u0 + 2 * pad) / res) + 1; this.nv = Math.ceil((v1 - v0 + 2 * pad) / res) + 1;
    this.g = new Float32Array(this.nu * this.nv);
    const n = poly.length;
    const ax = new Float64Array(n), ay = new Float64Array(n), dx = new Float64Array(n), dy = new Float64Array(n), ll = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; ax[i] = a[0]; ay[i] = a[1]; dx[i] = b[0] - a[0]; dy[i] = b[1] - a[1]; ll[i] = dx[i] * dx[i] + dy[i] * dy[i] || 1e-12; }
    for (let j = 0; j < this.nv; j++) {
      const py = this.v0 + j * res;
      for (let i = 0; i < this.nu; i++) {
        const px = this.u0 + i * res;
        let best = Infinity, inside = false;
        for (let s = 0; s < n; s++) {
          const qx = px - ax[s], qy = py - ay[s];
          let t = (qx * dx[s] + qy * dy[s]) / ll[s]; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = qx - dx[s] * t, ey = qy - dy[s] * t, d = ex * ex + ey * ey;
          if (d < best) best = d;
          const yA = ay[s], yB = ay[s] + dy[s];
          if ((yA > py) !== (yB > py)) { const xc = ax[s] + (py - yA) / dy[s] * dx[s]; if (px < xc) inside = !inside; }
        }
        this.g[j * this.nu + i] = (inside ? -1 : 1) * Math.sqrt(best);
      }
    }
  }
  d(u, v) {
    let fu = (u - this.u0) / this.res, fv = (v - this.v0) / this.res;
    // outside grid: approximate with distance to grid edge + edge value
    let extra = 0;
    if (fu < 0) { extra += -fu * this.res; fu = 0; } else if (fu > this.nu - 1.001) { extra += (fu - this.nu + 1.001) * this.res; fu = this.nu - 1.001; }
    if (fv < 0) { extra += -fv * this.res; fv = 0; } else if (fv > this.nv - 1.001) { extra += (fv - this.nv + 1.001) * this.res; fv = this.nv - 1.001; }
    const i = fu | 0, j = fv | 0, a = fu - i, b = fv - j, nu = this.nu, g = this.g, o = j * nu + i;
    const val = (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + nu] * (1 - a) + g[o + nu + 1] * a) * b;
    return val + extra;
  }
}

// ---------- surface nets mesher ----------
// field(x,y,z) -> signed value (negative inside), approx distance.
export function meshField(field, bmin, bmax, h, opts = {}) {
  const nx = Math.ceil((bmax[0] - bmin[0]) / h) + 1, ny = Math.ceil((bmax[1] - bmin[1]) / h) + 1, nz = Math.ceil((bmax[2] - bmin[2]) / h) + 1;
  const N = nx * ny * nz;
  const vals = new Float32Array(N);
  const idx = (i, j, k) => (k * ny + j) * nx + i;
  // coarse-to-fine: sample coarse grid first and skip far blocks
  const B = 4, cs = h * B, far = cs * 1.8;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const cx = bmin[0] + (i + B / 2) * h, cy = bmin[1] + (j + B / 2) * h, cz = bmin[2] + (k + B / 2) * h;
    const c = field(cx, cy, cz);
    const i1 = Math.min(i + B + 1, nx), j1 = Math.min(j + B + 1, ny), k1 = Math.min(k + B + 1, nz);
    if (Math.abs(c) > far) {
      for (let kk = k; kk < k1; kk++) for (let jj = j; jj < j1; jj++) for (let ii = i; ii < i1; ii++) vals[idx(ii, jj, kk)] = c;
    } else {
      for (let kk = k; kk < k1; kk++) for (let jj = j; jj < j1; jj++) for (let ii = i; ii < i1; ii++)
        vals[idx(ii, jj, kk)] = field(bmin[0] + ii * h, bmin[1] + jj * h, bmin[2] + kk * h);
    }
  }
  const cellIdx = new Int32Array((nx - 1) * (ny - 1) * nz).fill(-1);
  const cid = (i, j, k) => (k * (ny - 1) + j) * (nx - 1) + i;
  const pos = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { const o = corners[c]; cv[c] = vals[idx(i + o[0], j + o[1], k + o[2])]; if (cv[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [a, b] of edges) {
      const va = cv[a], vb = cv[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb), A = corners[a], Bc = corners[b];
      sx += A[0] + (Bc[0] - A[0]) * t; sy += A[1] + (Bc[1] - A[1]) * t; sz += A[2] + (Bc[2] - A[2]) * t; cnt++;
    }
    cellIdx[cid(i, j, k)] = pos.length / 3;
    pos.push(bmin[0] + (i + sx / cnt) * h, bmin[1] + (j + sy / cnt) * h, bmin[2] + (k + sz / cnt) * h);
  }
  const nv = pos.length / 3;
  const P = new Float32Array(pos), Nn = new Float32Array(nv * 3);
  const e = h * 0.3;
  const grad = (x, y, z) => [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)].map(v => v / (2 * e));
  const iters = opts.project === false ? 0 : 3;
  for (let v = 0; v < nv; v++) {
    let x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2];
    const x0 = x, y0 = y, z0 = z;
    for (let it = 0; it < iters; it++) {
      const f = field(x, y, z), g = grad(x, y, z), gg = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
      if (gg < 1e-10) break;
      x -= f * g[0] / gg; y -= f * g[1] / gg; z -= f * g[2] / gg;
    }
    // keep vertex near its cell
    const dx = x - x0, dy = y - y0, dz = z - z0, d = Math.hypot(dx, dy, dz);
    if (d > h) { const s = h / d; x = x0 + dx * s; y = y0 + dy * s; z = z0 + dz * s; }
    P[3 * v] = x; P[3 * v + 1] = y; P[3 * v + 2] = z;
    const en = opts.normalEps ?? Math.max(h, 1.0);
    const g = [field(x + en, y, z) - field(x - en, y, z), field(x, y + en, z) - field(x, y - en, z), field(x, y, z + en) - field(x, y, z - en)], L = Math.hypot(...g) || 1;
    Nn[3 * v] = g[0] / L; Nn[3 * v + 1] = g[1] / L; Nn[3 * v + 2] = g[2] / L;
  }
  const tris = [];
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // choose shorter diagonal
    const d1 = dist2(P, a, c), d2 = dist2(P, b, d);
    if (d1 < d2) tris.push(a, b, c, a, c, d); else tris.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v0 = vals[idx(i, j, k)], v1 = vals[idx(i + 1, j, k)];
    if ((v0 < 0) === (v1 < 0)) continue;
    const q = [cellIdx[cid(i, j - 1, k - 1)], cellIdx[cid(i, j, k - 1)], cellIdx[cid(i, j, k)], cellIdx[cid(i, j - 1, k)]];
    if (v0 < 0) quad(q[0], q[1], q[2], q[3]); else quad(q[3], q[2], q[1], q[0]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = vals[idx(i, j, k)], v1 = vals[idx(i, j + 1, k)];
    if ((v0 < 0) === (v1 < 0)) continue;
    const q = [cellIdx[cid(i - 1, j, k - 1)], cellIdx[cid(i, j, k - 1)], cellIdx[cid(i, j, k)], cellIdx[cid(i - 1, j, k)]];
    if (v0 < 0) quad(q[3], q[2], q[1], q[0]); else quad(q[0], q[1], q[2], q[3]);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = vals[idx(i, j, k)], v1 = vals[idx(i, j, k + 1)];
    if ((v0 < 0) === (v1 < 0)) continue;
    const q = [cellIdx[cid(i - 1, j - 1, k)], cellIdx[cid(i, j - 1, k)], cellIdx[cid(i, j, k)], cellIdx[cid(i - 1, j, k)]];
    if (v0 < 0) quad(q[0], q[1], q[2], q[3]); else quad(q[3], q[2], q[1], q[0]);
  }
  // fix orientation against field gradient
  const T = new Uint32Array(tris);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2];
    const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2];
    const vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
    const nx_ = uy * vz - uz * vy, ny_ = uz * vx - ux * vz, nz_ = ux * vy - uy * vx;
    const gx = Nn[3 * a] + Nn[3 * b] + Nn[3 * c], gy = Nn[3 * a + 1] + Nn[3 * b + 1] + Nn[3 * c + 1], gz = Nn[3 * a + 2] + Nn[3 * b + 2] + Nn[3 * c + 2];
    if (nx_ * gx + ny_ * gy + nz_ * gz < 0) { T[t + 1] = c; T[t + 2] = b; }
  }
  return { positions: P, normals: Nn, indices: T };
}
function dist2(P, a, b) { const x = P[3 * a] - P[3 * b], y = P[3 * a + 1] - P[3 * b + 1], z = P[3 * a + 2] - P[3 * b + 2]; return x * x + y * y + z * z; }

// Split a mesh into sub-meshes by a per-triangle classifier (centroid -> key)
export function splitMesh(m, classify) {
  const groups = new Map();
  const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const cx = (P[3 * a] + P[3 * b] + P[3 * c]) / 3, cy = (P[3 * a + 1] + P[3 * b + 1] + P[3 * c + 1]) / 3, cz = (P[3 * a + 2] + P[3 * b + 2] + P[3 * c + 2]) / 3;
    const key = classify(cx, cy, cz);
    if (key == null) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(a, b, c);
  }
  const out = {};
  for (const [key, idxs] of groups) out[key] = compact(P, m.normals, idxs);
  return out;
}
export function compact(P, N, idxs) {
  const map = new Map(), pos = [], nor = [], ind = [];
  for (const v of idxs) {
    let r = map.get(v);
    if (r === undefined) { r = pos.length / 3; map.set(v, r); pos.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); nor.push(N[3 * v], N[3 * v + 1], N[3 * v + 2]); }
    ind.push(r);
  }
  return { positions: new Float32Array(pos), normals: new Float32Array(nor), indices: new Uint32Array(ind) };
}

// ---------- parametric helpers ----------
// Lathe around local Y axis: profile [[r, y], ...]; returns mesh
export function lathe(profile, segs = 96, smoothNormals = true) {
  const pos = [], nor = [], ind = [];
  const n = profile.length;
  // profile tangents for normals
  const pn = profile.map((p, i) => {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dr, dy) || 1;
    return [dy / L, -dr / L]; // outward normal (r, y)
  });
  for (let s = 0; s <= segs; s++) {
    const th = (s / segs) * Math.PI * 2, c = Math.cos(th), si = Math.sin(th);
    for (let i = 0; i < n; i++) {
      const [r, y] = profile[i];
      pos.push(r * c, y, r * si);
      nor.push(pn[i][0] * c, pn[i][1], pn[i][0] * si);
    }
  }
  for (let s = 0; s < segs; s++) for (let i = 0; i < n - 1; i++) {
    const a = s * n + i, b = (s + 1) * n + i, c2 = a + 1, d = b + 1;
    ind.push(a, c2, b, b, c2, d);
  }
  return { positions: new Float32Array(pos), normals: new Float32Array(nor), indices: new Uint32Array(ind) };
}

// Tube along a 3D polyline
export function tube(path, radius, radial = 10, closed = false) {
  const pos = [], nor = [], ind = [];
  const n = path.length;
  let prevN = null;
  for (let i = 0; i < n; i++) {
    const p = path[i];
    const a = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let t = norm3(sub3(b, a));
    let nn;
    if (!prevN) { const up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; nn = norm3(cross3(cross3(t, up), t)); }
    else { nn = norm3(sub3(prevN, scale3(t, dot3(prevN, t)))); }
    prevN = nn;
    const bn = cross3(t, nn);
    const r = typeof radius === 'function' ? radius(i / (n - 1)) : radius;
    for (let k = 0; k <= radial; k++) {
      const th = (k / radial) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const d = [nn[0] * c + bn[0] * s, nn[1] * c + bn[1] * s, nn[2] * c + bn[2] * s];
      pos.push(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r); nor.push(...d);
    }
  }
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) for (let k = 0; k < radial; k++) {
    const i2 = (i + 1) % n;
    const a = i * (radial + 1) + k, b = i2 * (radial + 1) + k;
    ind.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { positions: new Float32Array(pos), normals: new Float32Array(nor), indices: new Uint32Array(ind) };
}
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm3 = (a) => { const L = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };

// Apply affine transform (3x3 rotation matrix rows R, translation t, uniform/vec scale)
export function transform(m, { R = null, t = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const P = new Float32Array(m.positions.length), N = new Float32Array(m.normals.length);
  for (let i = 0; i < P.length; i += 3) {
    let x = m.positions[i] * s[0], y = m.positions[i + 1] * s[1], z = m.positions[i + 2] * s[2];
    let nx = m.normals[i] / s[0], ny = m.normals[i + 1] / s[1], nz = m.normals[i + 2] / s[2];
    if (R) {
      [x, y, z] = [R[0][0] * x + R[0][1] * y + R[0][2] * z, R[1][0] * x + R[1][1] * y + R[1][2] * z, R[2][0] * x + R[2][1] * y + R[2][2] * z];
      [nx, ny, nz] = [R[0][0] * nx + R[0][1] * ny + R[0][2] * nz, R[1][0] * nx + R[1][1] * ny + R[1][2] * nz, R[2][0] * nx + R[2][1] * ny + R[2][2] * nz];
    }
    const L = Math.hypot(nx, ny, nz) || 1;
    P[i] = x + t[0]; P[i + 1] = y + t[1]; P[i + 2] = z + t[2];
    N[i] = nx / L; N[i + 1] = ny / L; N[i + 2] = nz / L;
  }
  let I = m.indices;
  if (s[0] * s[1] * s[2] < 0) { I = new Uint32Array(I); for (let t2 = 0; t2 < I.length; t2 += 3) { const b = I[t2 + 1]; I[t2 + 1] = I[t2 + 2]; I[t2 + 2] = b; } }
  return { positions: P, normals: N, indices: I };
}
export function merge(list) {
  let nv = 0, ni = 0; for (const m of list) { nv += m.positions.length; ni += m.indices.length; }
  const P = new Float32Array(nv), N = new Float32Array(nv), I = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const m of list) { P.set(m.positions, ov); N.set(m.normals, ov); for (let i = 0; i < m.indices.length; i++) I[oi + i] = m.indices[i] + ov / 3; ov += m.positions.length; oi += m.indices.length; }
  return { positions: P, normals: N, indices: I };
}
// rotation matrix from axis-angle
export function rotAxis(ax, ang) {
  const [x, y, z] = norm3(ax), c = Math.cos(ang), s = Math.sin(ang), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}
// rotation that maps +Y to direction d
export function rotYto(d) {
  d = norm3(d); const y = [0, 1, 0]; const ax = cross3(y, d); const s = Math.hypot(...ax), c = dot3(y, d);
  if (s < 1e-8) return c > 0 ? null : rotAxis([1, 0, 0], Math.PI);
  return rotAxis(ax, Math.atan2(s, c));
}

// ---------- GLB writer ----------
export function writeGLB(parts, materials, scale = 1) {
  // parts: [{name, mesh, material}] ; materials: {name: {color:[r,g,b,a], metallic, roughness, doubleSided, emissive}}
  const matNames = Object.keys(materials);
  const bufs = []; let off = 0;
  const bufferViews = [], accessors = [], meshes = [], nodes = [];
  const push = (arr, target) => {
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const pad = (4 - (b.length % 4)) % 4;
    bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.length, target });
    bufs.push(b); if (pad) bufs.push(Buffer.alloc(pad)); off += b.length + pad;
    return bufferViews.length - 1;
  };
  for (const part of parts) {
    const m = part.mesh; if (!m.indices.length) continue;
    const P = new Float32Array(m.positions.length);
    for (let i = 0; i < P.length; i++) P[i] = m.positions[i] * scale;
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
    // normals quantised to normalized int8 (KHR_mesh_quantization), indices to uint16 when possible
    const nv = P.length / 3, Nq = new Int8Array(nv * 4);
    for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) Nq[4 * i + k] = Math.round(Math.max(-1, Math.min(1, m.normals[3 * i + k])) * 127);
    const small = nv < 65536;
    const bvP = push(P, 34962), bvN = push(Nq, 34962), bvI = push(small ? new Uint16Array(m.indices) : new Uint32Array(m.indices), 34963);
    bufferViews[bvN].byteStride = 4;
    accessors.push({ bufferView: bvP, componentType: 5126, count: nv, type: 'VEC3', min: mn, max: mx });
    accessors.push({ bufferView: bvN, componentType: 5120, normalized: true, count: nv, type: 'VEC3' });
    accessors.push({ bufferView: bvI, componentType: small ? 5123 : 5125, count: m.indices.length, type: 'SCALAR' });
    const a = accessors.length;
    meshes.push({ name: part.name, primitives: [{ attributes: { POSITION: a - 3, NORMAL: a - 2 }, indices: a - 1, material: matNames.indexOf(part.material) }] });
    nodes.push({ name: part.name, mesh: meshes.length - 1 });
  }
  const mats = matNames.map(n => {
    const m = materials[n];
    const o = { name: n, pbrMetallicRoughness: { baseColorFactor: m.color, metallicFactor: m.metallic ?? 0, roughnessFactor: m.roughness ?? 0.5 }, doubleSided: m.doubleSided !== false };
    if (m.color[3] < 1) o.alphaMode = 'BLEND';
    if (m.emissive) o.emissiveFactor = m.emissive;
    return o;
  });
  const gltf = {
    asset: { version: '2.0', generator: 'hand-built procedural modeller' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
    scene: 0, scenes: [{ nodes: [nodes.length] }],
    nodes: [...nodes, { name: 'Car', children: nodes.map((_, i) => i) }],
    meshes, materials: mats, accessors, bufferViews, buffers: [{ byteLength: off }],
  };
  let json = Buffer.from(JSON.stringify(gltf));
  const jp = (4 - (json.length % 4)) % 4; json = Buffer.concat([json, Buffer.alloc(jp, 0x20)]);
  const bin = Buffer.concat(bufs);
  const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jh, json, bh, bin]);
}
