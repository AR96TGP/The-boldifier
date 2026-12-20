// Hand-built procedural model of the reference car.
// Units while modelling: reference-image pixels (1 px = 8.4 mm). Axes: X forward, Y up, Z to the car's right.
import fs from 'node:fs';
import * as L from './lib.mjs';
const { Shape2D, catmull, smax, smin, clamp, lerp, smoothstep, meshField, splitMesh, lathe, tube, transform, merge, rotAxis, rotYto } = L;
const t0 = Date.now();
const H = +(process.env.RES || 0.8);           // voxel size in px
const SCALE = 0.0084;                            // metres per px
// reference image -> model coordinate converters
const SX = (x) => 497 - x;                       // side view x -> X
const SY = (y) => 484 - y;                       // any view y -> Y
const side = (pts) => pts.map(([x, y]) => [SX(x), SY(y)]);
const mirrorHalf = (half) => { // half polygon [[hw, y_img]...] from top centre around to bottom centre -> full (Z,Y)
  const r = half.map(([w, y]) => [w, SY(y)]);
  const l = half.slice().reverse().map(([w, y]) => [-w, SY(y)]);
  return [...r, ...l];
};
const plan = (pts) => { // [[x_img, hw]...] front->back along one side -> full (X,Z)
  const r = pts.map(([x, w]) => [SX(x), w]);
  const l = pts.slice().reverse().map(([x, w]) => [SX(x), -w]);
  return [...r, ...l];
};
const shape = (pts, closed = true, per = 10, res = 0.5) => new Shape2D(catmull(pts, closed, per), res, 30);
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

// ================= BODY =================
const bodySide = shape(side([
  [334, 470], [328, 458], [325, 442], [324, 426], [325, 412], [328, 402], [333, 394], [340, 387], [350, 380], [362, 375],
  [376, 370.5], [392, 366.5], [410, 363.5], [426, 362], [434, 361.2], [437.5, 359], [444, 348], [452, 334], [460, 322],
  [468, 314.5], [480, 310], [496, 307.5], [515, 306], [535, 305.5], [552, 306.3], [568, 308.3], [584, 311.8], [598, 316.8],
  [611, 323.5], [624, 333], [636, 345], [647, 357], [657, 370], [666, 384], [674, 399], [680, 414], [684, 429], [686, 444],
  [686, 456], [683, 466], [676, 470], [600, 470], [586, 466], [580, 457], [560, 456], [450, 456], [430, 457], [424, 466], [414, 470]]));
const cabSection = shape(mirrorHalf([
  [0, 305], [22, 305.6], [36, 307], [44, 309], [50, 311.5], [55, 314.5], [59, 318], [62.5, 322.5], [65, 328], [67, 336], [69.5, 348],
  [71.5, 360], [73.5, 370], [76.5, 378], [78.2, 386], [78.6, 400], [78.4, 420], [78, 440], [77, 452], [74, 458], [60, 461], [0, 461]]));
const bodyPlan = shape(plan([
  [321, 0], [322, 14], [324, 27], [328, 38], [335, 47], [345, 53], [360, 57], [390, 59.5], [420, 61], [431, 64], [436, 72], [441, 77.5],
  [450, 78.6], [560, 78.6], [568, 77.5], [575, 72], [581, 64], [600, 61.5], [640, 61], [664, 59.5], [677, 55], [685, 46], [689, 30], [691, 14], [691.5, 0]]));
const bodyPlanHigh = shape(plan([
  [321, 0], [322, 14], [324, 27], [328, 38], [335, 47], [345, 53], [360, 57], [390, 59.5], [420, 61], [431, 64], [436, 72], [441, 77.5],
  [450, 78.6], [585, 78.6], [605, 77], [622, 73.5], [640, 68], [656, 62], [670, 56], [680, 49], [686, 40], [689, 26], [691, 12], [691.5, 0]]));
// crown: lowers the hood / engine lid toward their sides
function crown(X) {
  const xi = 497 - X;
  if (xi < 437) return lerp(30, 13, smoothstep(330, 430, xi));     // hood
  if (xi > 640) return lerp(12, 26, smoothstep(645, 690, xi));     // engine lid
  return 0;
}
const hoodShield = shape(mirrorHalf([[0, 356], [50, 357.5], [57.5, 363], [59.5, 372], [57.5, 386], [53, 400], [47.5, 414], [41, 430], [34, 446], [27, 458], [18, 466], [0, 468]]));
const rearShield = shape(mirrorHalf([[0, 352], [52, 353], [60, 360], [63, 372], [63.5, 386], [63, 402], [62, 420], [60.5, 440], [58, 458], [53, 468], [0, 471]]));
function bodyField(X, Y, Z) {
  const c = crown(X);
  const wTop = smoothstep(54, 84, Y); // only affect the upper part
  const Yc = Y + c * (Z / 60) * (Z / 60) * wTop;
  const s = bodySide.d(X, Yc);
  const f = cabSection.d(Z, Y);
  const wHigh = smoothstep(SY(398), SY(384), Y);
  const p = wHigh > 0 ? lerp(bodyPlan.d(X, Z), bodyPlanHigh.d(X, Z), wHigh) : bodyPlan.d(X, Z);
  const kr = lerp(6, 16, smoothstep(120, 160, Y));
  let d = smax(smax(s, f, kr), p, 7);
  const xi = 497 - X;
  if (xi < 470) d = smax(d, hoodShield.d(Z, Y) - 45 * smoothstep(428, 470, xi), 5);
  if (xi > 636) d = smax(d, rearShield.d(Z, Y) - 60 * (1 - smoothstep(636, 650, xi)), 5);
  return d;
}

// window prisms (negative inside)
const doorWin = shape(side([[452, 370.5], [457, 356], [464, 342], [471, 331], [477, 325.5], [486, 323.5], [527, 323], [531, 325.5], [531.5, 370.5]]), true, 6);
const quarterWin = shape(side([[538, 371], [537.5, 331], [541, 327.8], [578, 328], [591, 331], [600, 338], [605.5, 348], [607, 360], [604.5, 369], [598, 371.2]]), true, 6);
const windshield = shape(mirrorHalf([[0, 318.5], [38, 319], [51, 320.5], [57.5, 323.5], [60.3, 329], [60.6, 350], [59.3, 356], [55.5, 358.8], [0, 359.2]]), true, 6);
const rearWin = shape(mirrorHalf([[0, 326.3], [34, 326.8], [45, 328.4], [50.5, 332], [52.4, 340], [52, 353], [49, 358.6], [42, 360.6], [0, 361]]), true, 6);
function windowField(X, Y, Z) { // < 0 inside a window opening
  let w = 1e9;
  if (Math.abs(Z) > 50) w = Math.min(w, doorWin.d(X, Y), quarterWin.d(X, Y));
  // windshield / rear window: only a slab around the glass plane
  const dws = ((X - 59) * 41 + (Y - 125) * 24) / 47.5;   // distance from windshield line (X59,Y125)-(X35,Y166)
  if (Math.abs(dws) < 7 && X > 20) w = Math.min(w, Math.max(windshield.d(Z, Y), Math.abs(dws) - 7));
  const drw = ((X + 114) * 37 - (Y - 160) * 41) / 55.2;  // rear window line (X-114,Y160)-(X-155,Y123)
  if (Math.abs(drw) < 8 && X < -90) w = Math.min(w, Math.max(rearWin.d(Z, Y), Math.abs(drw) - 8));
  return w;
}
const SHELL = 2.4;
function shellField(X, Y, Z) {
  const b = bodyField(X, Y, Z);
  let s = Math.max(b, -(b + SHELL));
  s = Math.max(s, -windowField(X, Y, Z));
  return s;
}

// ================= FENDERS =================
const W_F = { x: SX(376.5), y: SY(449), r: 35.5 }, W_R = { x: SX(618), y: SY(449), r: 35.5 };
const TRACK = 78; // wheel centre |Z|
const ffSide = shape(side([[323, 461], [319.5, 448], [318, 434], [318.8, 421], [321.5, 410], [327, 400.5], [335, 393.5], [347, 388.3],
  [362, 385.3], [377, 385.2], [392, 388.4], [405, 394.5], [415.5, 403], [423.5, 414.5], [428.5, 428], [431.5, 442], [433.5, 455], [434, 462]]));
const ffSect = shape(mirrorHalf([[0, 384], [56, 386], [66, 384], [76, 385.5], [84, 389.5], [89.5, 396], [92.3, 405], [93, 420], [92.8, 440], [92.4, 462], [0, 462]]).map(([z, y]) => [z, y]));
const ffPlan = shape(plan([[318, 0], [318, 44], [318.6, 56], [320, 67], [323.5, 78], [330, 86], [340, 91], [355, 93], [385, 93.4], [412, 92.5], [425, 89.5], [433, 84], [436, 77], [437, 0]]));
const rfSide = shape(side([[575, 464], [576, 449], [579.5, 435], [585.5, 421], [594, 409], [604.5, 399.5], [617, 392.5], [631, 389], [645, 389.5],
  [657, 394], [667, 401.5], [675.5, 411.5], [682, 423], [686.5, 436], [689, 449], [689.5, 459], [686, 464.5]]));
const rfSect = shape(mirrorHalf([[0, 380], [60, 381], [69, 380], [78, 382], [85.5, 386.5], [90.5, 393], [93.3, 402], [94, 420], [93.8, 445], [93.3, 464], [0, 464]]));
const rfPlan = shape(plan([[571, 0], [571, 74], [574, 83], [581, 89.5], [594, 93.3], [620, 94.2], [650, 94], [668, 92], [679, 88], [686, 81], [690, 70], [691.5, 56], [692, 0]]));
// Fenders are built as a sweep around the axle: in polar coords (theta, rho) about the wheel centre,
// the cross-section in the (rho, Z) plane is an asymmetric superellipse; its outer radius follows the
// traced side silhouette, its inner radius is the wheel opening.
function polarTable(poly, cx, cy, N = 1440) {
  const T = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2 - Math.PI, dx = Math.cos(th), dy = Math.sin(th);
    let best = 0;
    for (let s = 0; s < poly.length; s++) {
      const a = poly[s], b = poly[(s + 1) % poly.length];
      const ex = b[0] - a[0], ey = b[1] - a[1], ax = a[0] - cx, ay = a[1] - cy;
      const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den;
      if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t);
    }
    T[i] = best;
  }
  return (th) => { const f = ((th + Math.PI) / (Math.PI * 2)) * N; const i = Math.floor(f), a = f - i; return T[((i % N) + N) % N] * (1 - a) + T[(((i + 1) % N) + N) % N] * a; };
}
const pl = (tab) => (deg) => { // piecewise linear table [[deg, val]...]
  if (deg <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (deg <= tab[i][0]) { const t = (deg - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]); return lerp(tab[i - 1][1], tab[i][1], smoothstep(0, 1, t)); }
  return tab[tab.length - 1][1];
};
const FEN = {
  front: { w: W_F, rout: polarTable(ffSide.poly, W_F.x, W_F.y), ri: 42.5, ybot: SY(462),
    zin: pl([[-20, 46], [30, 41], [90, 50], [150, 64], [195, 74]]), zout: pl([[-20, 90.5], [25, 93], [90, 93.6], [150, 93.2], [195, 88.5]]) },
  rear: { w: W_R, rout: polarTable(rfSide.poly, W_R.x, W_R.y), ri: 42.5, ybot: SY(464.5),
    zin: pl([[-25, 74], [30, 66], [90, 58], [140, 49], [195, 46]]), zout: pl([[-25, 91.5], [30, 94], [90, 94.3], [140, 93.6], [170, 91.5], [195, 88]]) },
};
function fenderField(X, Y, Z, front) {
  const F = front ? FEN.front : FEN.rear;
  const az = Math.abs(Z);
  const u = X - F.w.x, v = Y - F.w.y, rho = Math.hypot(u, v), th = Math.atan2(v, u), deg = th * 180 / Math.PI;
  const ro = F.rout(th);
  const ri = F.ri;
  let d;
  if (ro < ri + 2) d = 20;
  else {
    const rc = (ro + ri) / 2, b = (ro - ri) / 2;
    const zi = F.zin(deg), zo = F.zout(deg), zc = (zi + zo) / 2, a = (zo - zi) / 2;
    const dr = (rho - rc) / b, dz = (az - zc) / a;
    const nr = dr > 0 ? 2.3 : 5, nz = dz > 0 ? 2.6 : 2.2;
    const q = Math.pow(Math.pow(Math.abs(dr), nr) + Math.pow(Math.abs(dz), nz), 1 / Math.max(nr, nz));
    d = (q - 1) * Math.min(a, b) * 0.9;
  }
  d = Math.max(d, F.ybot - Y);
  return d;
}
// ================= RUNNING BOARDS =================
function roundBox(px, py, pz, cx, cy, cz, hx, hy, hz, r) {
  const qx = Math.abs(px - cx) - hx + r, qy = Math.abs(py - cy) - hy + r, qz = Math.abs(pz - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}
function runningBoard(X, Y, Z) {
  const az = Math.abs(Z);
  return roundBox(X, Y, az, (SX(432) + SX(574)) / 2, 29.5, 80.5, (SX(432) - SX(574)) / 2, 3.6, 8.6, 2.2);
}

// ================= BUMPERS =================
function capsule(px, py, pz, a, b, r) {
  const pa = [px - a[0], py - a[1], pz - a[2]], ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = clamp(L.dot3(pa, ba) / L.dot3(ba, ba), 0, 1);
  return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - r;
}
function polyCapsule(px, py, pz, pts, r) { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, capsule(px, py, pz, pts[i], pts[i + 1], r)); return d; }
function bumperField(X, Y, Z, front) {
  const az = Math.abs(Z);
  const sgn = front ? 1 : -1;
  const Xb = front ? 188.5 : -199.5, yc = front ? 33.5 : 35, hh = front ? 6.6 : 7.6;
  const span = 86;
  // blade follows a plan curve that wraps back at the ends
  const u = Math.min(az, span);
  const back = 10 * Math.pow(u / span, 4);
  const xc = Xb - sgn * back;
  let dx = (X - xc) * sgn, dz = az - span;
  // rounded-rect section (thickness 5.4), extruded along z, rounded ends
  const qx = Math.abs(dx) - 2.7 + 2.4, qy = Math.abs(Y - yc) - hh + 2.4, qz = dz + 2.4;
  let blade = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 2.4;
  // overriders (vertical posts)
  const zp = front ? 43.5 : 51, xp = Xb + sgn * 2.2;
  const post = capsule(X, Y, az, [xp, front ? 22 : 24, zp], [xp + sgn * 1.0, front ? 57 : 59, zp], 3.4);
  // tubular top bar ("towel bar")
  const yb = front ? 50 : 56;
  const bar = polyCapsule(X, Y, az, [[xp + sgn * 0.5, yb, 0], [xp + sgn * 0.3, yb, 70], [xp - sgn * 1.5, yb - 3, 79], [xc - sgn * 0 - sgn * 4, yc + 4, 84]], 1.9);
  // brackets to the body
  const br = capsule(X, Y, az, [xc - sgn * 2.5, yc, zp - 8], [xc - sgn * 24, yc, zp - 12], 2.2);
  return smin(smin(smin(blade, post, 2), bar, 1.5), br, 1);
}

// ================= MESHING =================
const parts = [];
const add = (name, mesh, material) => { parts.push({ name, mesh, material }); };
const bodyBox = [[-200, 12, -84], [182, 182, 84]];
// outer skin with window openings removed
const CAB0 = SX(642), CAB1 = SX(436);
{
  const skin = meshField(bodyField, bodyBox[0], bodyBox[1], H);
  log('body skin', skin.indices.length / 3);
  const g = splitMesh(skin, (x, y, z) => windowField(x, y, z) < 0 ? null : 'paint');
  add('Body', g.paint, 'paint');
  // inner skin (visible through the windows): headliner above the belt line, painted metal below
  const inner = meshField((x, y, z) => bodyField(x, y, z) + SHELL, [CAB0, 26, -82], [50, 182, 82], Math.max(H, 1.6));
  const gi = splitMesh(inner, (x, y, z) => windowField(x, y, z) < 0 ? null : (y > SY(374) ? 'headliner' : 'paintInner'));
  add('Headliner', gi.headliner, 'headliner'); add('DoorPanels', gi.paintInner, 'paintInner');
  log('inner skin');
}
// glass: offset surface inside window openings
{
  const gm = meshField((x, y, z) => bodyField(x, y, z) + 1.3, [CAB0 - 10, 80, -82], [CAB1 + 12, 182, 82], Math.max(H, 1.4), {});
  const g = splitMesh(gm, (x, y, z) => windowField(x, y, z) < 0.4 ? 'glass' : null);
  add('Glass', g.glass, 'glass');
  log('glass');
}
for (const front of [true, false]) {
  const w = front ? W_F : W_R;
  const box = front ? [[SX(438), 12, -96], [SX(316), 102, 96]] : [[SX(694), 12, -97], [SX(570), 106, 97]];
  const m = meshField((x, y, z) => fenderField(x, y, z, front), box[0], box[1], H);
  const g = splitMesh(m, (x, y, z) => {
    const ux = x - w.x, uy = y - w.y, r = Math.hypot(ux, uy);
    if (r > 47) return 'paint';
    const n = gradN((a, b, c) => fenderField(a, b, c, front), [x, y, z]);
    return ((n[0] * ux + n[1] * uy) / r < -0.6 && Math.abs(z) < 85) ? 'well' : 'paint';
  });
  add(front ? 'FenderFront' : 'FenderRear', g.paint, 'paint');
  add(front ? 'WheelWellFront' : 'WheelWellRear', g.well, 'darkPaint');
  log('fender', front);
}
{
  const m = meshField(runningBoard, [SX(580), 20, -96], [SX(426), 40, 96], 0.9);
  const g = splitMesh(m, (x, y, z) => (Math.abs(z) > 86.5 && y < 30) ? 'chrome' : 'rubber');
  add('RunningBoard', g.rubber, 'rubber'); add('RunningBoardTrim', g.chrome, 'chrome');
  log('running boards');
}
for (const front of [true, false]) {
  const box = front ? [[150, 14, -96], [198, 66, 96]] : [[-210, 14, -96], [-160, 70, 96]];
  const m = meshField((x, y, z) => bumperField(x, y, z, front), box[0], box[1], 0.75);
  add(front ? 'BumperFront' : 'BumperRear', m, 'cream');
  log('bumper', front);
}

// ================= WHEELS =================
function wheelMeshes() {
  // profile in (r, w) with w along axle, +w = outer face
  const tire = [];
  const R = 35.5, Wd = 11.8;
  const prof = [[24.5, -9.5], [26.5, -11.2], [29.5, -12.0], [32.5, -11.4], [34.4, -9.6], [35.3, -7], [35.5, -3.5], [35.5, 0], [35.5, 3.5], [35.3, 7], [34.4, 9.6], [32.5, 11.4], [29.5, 12.0], [26.5, 11.2], [24.5, 9.5]];
  // add tread grooves
  const tp = [];
  for (const p of prof) tp.push(p);
  const tireM = lathe(catmull(prof, false, 6).map(([r, w]) => {
    let rr = r; if (r > 35.2) { const ph = (w + 8) / 4; if (Math.abs(ph - Math.round(ph)) < 0.12 && Math.abs(w) < 8.5) rr -= 0.6; }
    return [rr, w];
  }), 128);
  const rimM = lathe(catmull([[24.6, 9.0], [24.0, 9.8], [22.5, 9.9], [20.5, 9.0], [18, 7.2], [16.0, 6.8]], false, 6), 96);
  const capM = lathe(catmull([[16.2, 6.6], [15.8, 7.8], [14.6, 9.6], [12, 11.2], [8, 12.3], [4, 12.8], [0.01, 12.95]], false, 6), 96);
  const innerM = lathe([[24.6, -9.5], [16, -6], [16, 6.8]], 48); // inner dish (dark)
  return { tireM, rimM, capM, innerM };
}
{
  const wm = wheelMeshes();
  for (const [w, name] of [[W_F, 'Front'], [W_R, 'Rear']]) for (const sgn of [1, -1]) {
    // lathe axis Y -> Z (outer face toward +Z for sgn=1)
    const R = rotAxis([1, 0, 0], sgn > 0 ? Math.PI / 2 : -Math.PI / 2);
    const tr = { R, t: [w.x, w.y, sgn * TRACK] };
    const tag = name + (sgn > 0 ? 'R' : 'L');
    add('Tire' + tag, transform(wm.tireM, tr), 'tire');
    add('Rim' + tag, transform(wm.rimM, tr), 'cream');
    add('Hubcap' + tag, transform(wm.capM, tr), 'chrome');
    add('RimInner' + tag, transform(wm.innerM, tr), 'darkPaint');
  }
  log('wheels');
}
// underbody pan
{
  const m = meshField((x, y, z) => roundBox(x, y, z, -5, 27, 0, 170, 4, 42, 3), [-185, 18, -50], [175, 34, 50], 3);
  add('Underbody', m, 'under');
}


// ================= DETAILS =================
// Surface projection: march from a point outside along a direction until the field turns negative.
function march(field, o, dir, maxLen = 300, step = 0.5) {
  let prev = 0, t = 0, fprev = field(o[0], o[1], o[2]);
  if (fprev < 0) return null;
  for (t = step; t < maxLen; t += step) {
    const f = field(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t);
    if (f < 0) { let a = prev, b = t; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (field(o[0] + dir[0] * m, o[1] + dir[1] * m, o[2] + dir[2] * m) < 0) b = m; else a = m; } t = (a + b) / 2; return [o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t]; }
    prev = t;
  }
  return null;
}
function gradN(field, p) { const e = 0.25; const g = [field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]; return L.norm3(g); }
const outerField = (x, y, z) => Math.min(bodyField(x, y, z), fenderField(x, y, z, true), fenderField(x, y, z, false));
// project a side-view curve (image coords) onto one side of the car (sgn = +1 right, -1 left)
function projSide(pts, sgn, field = bodyField, lift = 0, closed = false, per = 8) {
  const out = [];
  for (const [x, y] of catmull(pts, closed, per)) {
    const p = march(field, [SX(x), SY(y), sgn * 110], [0, 0, -sgn]); if (!p) continue;
    const n = gradN(field, p); out.push(L.add3(p, L.scale3(n, lift)));
  }
  return out;
}
// project a front-view (hw, y_img) curve along -X (front) or +X (back)
function projFB(pts, front, field = bodyField, lift = 0, closed = false, per = 8, x0 = null) {
  const out = [];
  for (const [z, y] of catmull(pts, closed, per)) {
    const o = [front ? (x0 ?? 210) : (x0 ?? -230), SY(y), z];
    const p = march(field, o, [front ? -1 : 1, 0, 0]); if (!p) continue;
    out.push(L.add3(p, L.scale3(gradN(field, p), lift)));
  }
  return out;
}
const tubes = {};
const addTube = (mat, path, r, radial = 8, closed = false) => { if (path.length < 2) return; (tubes[mat] ||= []).push(tube(path, r, radial, closed)); };
const both = (fn) => { fn(1); fn(-1); };
const mirrorZ = (pts) => pts.map(([z, y]) => [-z, y]);

// --- window seals & chrome surrounds
const doorWinPts = [[452, 370.5], [457, 356], [464, 342], [471, 331], [477, 325.5], [486, 323.5], [527, 323], [531, 325.5], [531.5, 370.5]];
const quarterPts = [[538, 371], [537.5, 331], [541, 327.8], [578, 328], [591, 331], [600, 338], [605.5, 348], [607, 360], [604.5, 369], [598, 371.2]];
both(s => {
  addTube('seal', projSide(doorWinPts, s, bodyField, 0.0, true, 8), 0.95, 8, true);
  addTube('chrome', projSide(doorWinPts.map(([x, y]) => [x + (x < 500 ? -1.3 : 1.3), y + (y < 350 ? -1.3 : 0)]), s, bodyField, 0.3, true, 8), 0.55, 6, true);
  addTube('seal', projSide(quarterPts, s, bodyField, 0.0, true, 8), 0.95, 8, true);
  addTube('chrome', projSide(quarterPts.map(([x, y]) => [x + (x < 560 ? -1.6 : 1.0), y + (y < 350 ? -1.4 : 1.2)]), s, bodyField, 0.35, true, 8), 0.5, 6, true);
  // vent window divider (chrome bar) + its frame
  addTube('chrome', projSide([[476.5, 325.8], [475.5, 348], [474.5, 370.5]], s, (x, y, z) => bodyField(x, y, z) + 1.1, 0.0, false, 4), 0.9, 8);
  addTube('chrome', projSide(doorWinPts.slice(0, 6).concat([[531, 324.5]]), s, bodyField, 0.3, false, 8).map(p => p), 0.5, 6);
});
const wsPts = [[0, 318.5], [38, 319], [51, 320.5], [57.5, 323.5], [60.3, 329], [60.6, 350], [59.3, 356], [55.5, 358.8], [0, 359.2]];
const wsFull = [...wsPts, ...mirrorZ(wsPts.slice(1, -1).reverse())];
addTube('seal', projFB(wsFull, true, bodyField, 0.0, true, 6, 120), 0.9, 8, true);
addTube('chrome', projFB(wsFull.map(([z, y]) => [z * 1.035, y + (y < 340 ? -1.3 : 1.3)]), true, bodyField, 0.3, true, 6, 120), 0.55, 6, true);
const rwPts = [[0, 326.3], [34, 326.8], [45, 328.4], [50.5, 332], [52.4, 340], [52, 353], [49, 358.6], [42, 360.6], [0, 361]];
const rwFull = [...rwPts, ...mirrorZ(rwPts.slice(1, -1).reverse())];
addTube('seal', projFB(rwFull, false, bodyField, 0.0, true, 6, -150), 0.9, 8, true);
addTube('chrome', projFB(rwFull.map(([z, y]) => [z * 1.04, y + (y < 343 ? -1.3 : 1.3)]), false, bodyField, 0.3, true, 6, -150), 0.5, 6, true);

// --- belt-line chrome strip (sides) and hood centre strip
both(s => {
  addTube('chrome', projSide([[364, 386.5], [385, 384.5], [410, 382.5], [437, 380.6], [480, 380], [531, 380], [570, 380.6], [592, 382.5], [604, 385.5], [612, 390]], s, bodyField, 0.25, false, 10), 0.6, 6);
});
{
  const pts = [];
  for (let a = 84; a >= 2; a -= 1.5) { const r = a * Math.PI / 180; const p = march(bodyField, [67 + Math.cos(r) * 200, 14 + Math.sin(r) * 200, 0], [-Math.cos(r), -Math.sin(r), 0]); if (p) pts.push(L.add3(p, L.scale3(gradN(bodyField, p), 0.3))); }
  addTube('chrome', pts.filter(p => p[1] > SY(447) && p[0] > SX(434)), 0.85, 8);
  // hood handle at the bottom of the strip
  const hp = pts.filter(p => p[1] > SY(447) && p[1] < SY(428) && p[0] > SX(434));
  addTube('chrome', hp, 1.4, 10);
}

// --- panel seams (thin dark grooves)
const SEAM = 0.32;
both(s => {
  // door: front, rear and bottom edges
  addTube('seam', projSide([[437.5, 366], [437, 400], [437, 440], [437.8, 455.5]], s, bodyField, 0.05, false, 6), SEAM, 5);
  addTube('seam', projSide([[532, 327], [532.3, 380], [532.5, 452], [531, 455.6]], s, bodyField, 0.05, false, 6), SEAM, 5);
  addTube('seam', projSide([[438, 455.8], [532, 455.8]], s, bodyField, 0.05, false, 6), SEAM, 5);
  // door handle (chrome) with push button
  const h = projSide([[511, 386.5], [520, 386.2], [529, 386.6]], s, bodyField, 1.3, false, 4);
  addTube('chrome', h, 1.05, 8);
  const btn = projSide([[527.5, 386.4], [528.5, 386.4]], s, bodyField, 2.2, false, 2); addTube('chrome', btn, 0.8, 8);
});
// hood seam (front-view outline) and cowl seam
{
  const hs = [[0, 360.4], [38, 360.8], [50, 362.2], [55.5, 366], [57, 374], [55.5, 386], [51, 400], [45.5, 414], [39, 430], [32, 444], [23, 455], [12, 461], [0, 462.5]];
  const full = [...hs, ...mirrorZ(hs.slice(1, -1).reverse())];
  addTube('seam', projFB(full, true, bodyField, 0.05, true, 6, 66), SEAM, 5, true);
}
// engine lid seam (back-view outline) + louvres
{
  const es = [[0, 373.5], [30, 374], [44, 376], [53, 381], [56.5, 390], [56, 404], [53, 420], [49, 436], [44, 448], [36, 454], [20, 456.5], [0, 457]];
  const full = [...es, ...mirrorZ(es.slice(1, -1).reverse())];
  addTube('seam', projFB(full, false, bodyField, 0.05, true, 6, -230), SEAM, 5, true);
  for (let i = 0; i <= 34; i++) {
    const z = -44 + i * (88 / 34);
    const p = projFB([[z, 358.5], [z, 371]], false, bodyField, -0.15, false, 6, -230);
    addTube('louvre', p, 0.75, 6);
  }
}

// --- simple parts helpers
const parts2 = [];
const addPart = (name, mesh, mat) => parts.push({ name, mesh, material: mat });
function placed(mesh, pos, dirY, extra = null) { // orient local +Y to dirY, translate
  let m = mesh; if (extra) m = transform(m, extra);
  return transform(m, { R: rotYto(dirY), t: pos });
}
function ellipsoidMesh(rx, ry, rz, seg = 32) {
  const prof = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; prof.push([Math.cos(a) + 1e-4, Math.sin(a)]); }
  return transform(lathe(prof, seg), { s: [rx, ry, rz] });
}

// --- headlights
for (const s of [1, -1]) {
  const c = march(outerField, [210, 68, s * 62.5], [-1, 0, 0]);
  const dir = L.norm3([1, 0.14, s * 0.06]);
  const base = L.add3(c, L.scale3(dir, -1.5));
  const ring = lathe(catmull([[11.6, 0], [12.8, 1.2], [14.2, 2.4], [15, 3.4], [14.6, 4.2], [13, 4.6], [11.8, 4.2]], false, 5), 64);
  addPart('HeadlightRing', placed(ring, base, dir), 'chrome');
  const lens = lathe(catmull([[0.01, 5.6], [5, 5.3], [9, 4.6], [11.6, 3.8], [12, 3.2]], false, 6), 64);
  addPart('HeadlightLens', placed(lens, base, dir), 'lens');
  // reflector bowl behind the lens
  const bowl = lathe([[0.01, -1], [6, -0.4], [11.5, 2.8]], 48);
  addPart('HeadlightReflector', placed(bowl, base, dir), 'chrome');
  // turn signal on top of the fender
  const t = march(outerField, [SX(363), 140, s * 64], [0, -1, 0]);
  const sig = ellipsoidMesh(3.0, 3.0, 5.6);
  addPart('TurnSignal', transform(sig, { R: rotAxis([0, 0, 1], 0.25), t: L.add3(t, [0, 1.8, 0]) }), 'amber');
  addPart('TurnSignalBase', transform(ellipsoidMesh(4.0, 1.2, 7.6), { t: L.add3(t, [0, 0.2, 0]) }), 'chrome');
  // horn grille below the headlight
  const hg = march(outerField, [210, SY(438), s * 51], [-1, 0, 0]);
  if (hg) {
    const gr = transform(ellipsoidMesh(4.6, 1.0, 2.2), { R: rotAxis([0, 0, 1], Math.PI / 2) });
    addPart('HornGrille', transform(gr, { t: L.add3(hg, [0.3, 0, 0]) }), 'chrome');
    for (let k = -1; k <= 1; k++) addTube('louvre', [[hg[0] + 0.9, hg[1] + k * 0.9, hg[2] - 3.4], [hg[0] + 0.9, hg[1] + k * 0.9, hg[2] + 3.4]], 0.3, 4);
  }
}
// --- tail lights
for (const s of [1, -1]) {
  const c = march(outerField, [-230, SY(417), s * 70], [1, 0, 0]);
  const n = gradN(outerField, c);
  const dir = L.norm3([n[0] * 0.7 - 0.3, n[1] * 0.5, n[2] * 0.4]);
  const R = rotYto(dir);
  const housing = transform(lathe(catmull([[0.01, 0.2], [0.75, 0.9], [1.0, 1.7], [0.92, 2.4], [0.01, 2.6]], false, 5), 48), { s: [13.6, 1, 8.4] });
  addPart('TailLightHousing', transform(housing, { R, t: L.add3(c, L.scale3(dir, -1.2)) }), 'paint');
  const lensTop = transform(lathe(catmull([[0.01, 3.6], [0.55, 3.35], [0.85, 2.9]], false, 5), 48), { s: [11.6, 1, 6.8] });
  // split lens: upper amber, lower red (clip by local z)
  const lensT = transform(lensTop, { R, t: L.add3(c, L.scale3(dir, -1.2)) });
  const parts_ = splitMesh(lensT, (x, y, z) => (y > c[1] + 1.5 ? 'amber' : 'red'));
  addPart('TailLightAmber', parts_.amber, 'amber'); addPart('TailLightRed', parts_.red, 'red');
}
// --- licence plate, light housing, lid handle
{
  const pc = march(bodyField, [-230, SY(415), 0], [1, 0, 0]);
  const n = gradN(bodyField, pc);
  const plate = transform(lathe([[0.01, 0], [1, 0], [1, 0.8], [0.01, 0.8]], 4), { R: rotAxis([0, 1, 0], Math.PI / 4), s: [1, 1, 1] });
  // flat rounded rectangle plate via SDF
  const pm = meshField((x, y, z) => roundBox(x, y, z, pc[0] - 1.6, pc[1], 0, 1.0, 10.2, 19.6, 1.0), [pc[0] - 6, pc[1] - 14, -24], [pc[0] + 3, pc[1] + 14, 24], 0.6);
  addPart('LicencePlate', pm, 'plate');
  const lc = march(bodyField, [-230, SY(400), 0], [1, 0, 0]);
  const hm = meshField((x, y, z) => {
    const qx = x - (lc[0] - 2.5), qy = y - lc[1], qz = z;
    const e = Math.hypot(qx / 5, qy / 4.5, qz / 15) - 1; return Math.max(e * 4.5, -qy - 0.3 + 0.0 * qx);
  }, [lc[0] - 9, lc[1] - 6, -18], [lc[0] + 4, lc[1] + 6, 18], 0.4);
  addPart('PlateLightHousing', hm, 'paint');
  const hc = march(bodyField, [-230, SY(435), 0], [1, 0, 0]);
  addTube('chrome', [[hc[0] - 0.5, hc[1] + 3, 0], [hc[0] - 2.4, hc[1] - 1, 0], [hc[0] - 3.4, hc[1] - 3.5, 0]], 1.3, 8);
  addTube('chrome', [[hc[0] - 3.4, hc[1] - 3.5, -2.6], [hc[0] - 3.4, hc[1] - 3.5, 2.6]], 1.3, 8);
}
// --- exhaust tail pipes
for (const z of [-23, 22.5]) {
  const pipe = lathe([[3.6, 0], [3.9, 0.5], [3.9, 22], [3.4, 22.3], [2.9, 22], [2.9, 16]], 32);
  addPart('Exhaust', transform(pipe, { R: rotAxis([0, 0, 1], Math.PI / 2), t: [-185, SY(461), z] }), 'chrome');
  addPart('ExhaustHole', transform(lathe([[0.01, 0], [2.95, 0]], 24), { R: rotAxis([0, 0, 1], Math.PI / 2), t: [-201, SY(461), z] }), 'under');
}
// --- exterior mirror (car's left)
{
  const base = march(bodyField, [SX(441), SY(372), -110], [0, 0, 1]);
  const head = [SX(436.5), SY(358), -78.5];
  addTube('chrome', [base, L.lerp ? base : base, [base[0] + 0.5, base[1] + 6, base[2] - 2.5], [head[0] - 1.5, head[1] - 3, head[2] + 1.5], [head[0] - 1, head[1], head[2]]], 0.9, 8);
  const cup = lathe(catmull([[0.01, -2.0], [4.0, -1.8], [5.4, -0.5], [5.6, 0.4], [5.1, 0.8], [0.01, 0.9]], false, 5), 48);
  addPart('MirrorHead', transform(cup, { R: rotYto(L.norm3([1, 0.05, -0.25])), t: head }), 'chrome');
  // tiny chrome stud on the other side's door hinge area is omitted
}
// --- wipers (parked on the cowl)
for (const [z0, z1] of [[46, 4], [-24, -62]]) {
  const p0 = projFB([[z0, 357.5]], true, (x, y, z) => bodyField(x, y, z), 0.8, false, 1, 120)[0];
  const p1 = projFB([[z1, 354.5]], true, (x, y, z) => bodyField(x, y, z), 0.8, false, 1, 120)[0];
  if (p0 && p1) { addTube('wiper', [p0, p1], 0.55, 6); addTube('wiper', [L.add3(p0, [0.4, 0.3, (z1 - z0) * 0.25]), L.add3(p1, [0.4, 1.0, 0])], 0.75, 6); }
}

// --- interior
{
  const seatF = (x, y, z) => {
    const az = Math.abs(z);
    const cushion = roundBox(x, y, az, 12, 45, 30, 15, 6, 12.5, 4);
    // backrest leaning back
    const ang = -0.28, c = Math.cos(ang), sn = Math.sin(ang);
    const lx = (x - (-6)) * c - (y - 48) * sn, ly = (x - (-6)) * sn + (y - 48) * c;
    const back = roundBox(lx, ly, az, 0, 40, 30, 4.5, 40, 12, 4.5);
    return Math.min(cushion, back);
  };
  addPart('FrontSeats', meshField(seatF, [-50, 30, -48], [32, 140, 48], 1.4), 'seat');
  const seatR = (x, y, z) => {
    const cushion = roundBox(x, y, z, -75, 47, 0, 14, 6, 52, 4);
    const ang = -0.2, c = Math.cos(ang), sn = Math.sin(ang);
    const lx = (x - (-93)) * c - (y - 50) * sn, ly = (x - (-93)) * sn + (y - 50) * c;
    const back = roundBox(lx, ly, z, 0, 39, 0, 4.5, 39, 52, 4.5);
    return Math.min(cushion, back);
  };
  addPart('RearSeat', meshField(seatR, [-135, 30, -60], [-55, 140, 60], 1.4), 'seat');
  // dashboard (body coloured) spanning under the windshield
  const dash = (x, y, z) => Math.max(roundBox(x, y, z, 47, 106, 0, 10, 7, 70, 4), bodyField(x, y, z) + SHELL);
  addPart('Dashboard', meshField(dash, [30, 92, -80], [66, 122, 80], 1.4), 'paintInner');
  // floor
  addPart('Floor', meshField((x, y, z) => Math.max(roundBox(x, y, z, -40, 33, 0, 100, 3, 74, 1), bodyField(x, y, z) + 1), [-150, 26, -80], [70, 40, 80], 3), 'carpet');
  // steering wheel (car's left), rim + spokes + column
  const sc = [27, 101, -32];
  const sdir = L.norm3([1, 0.55, 0]);
  const rimM = tube(Array.from({ length: 49 }, (_, i) => { const a = i / 48 * Math.PI * 2; return [Math.cos(a) * 17, 0, Math.sin(a) * 17]; }), 1.1, 8, true);
  addPart('SteeringWheel', placed(rimM, sc, L.scale3(sdir, -1)), 'ivory');
  const spokes = merge([tube([[-17, 0, 0], [17, 0, 0]], 0.9, 6), tube([[0, 0, 0], [0, 0, 17]], 0.9, 6)]);
  addPart('SteeringSpokes', placed(spokes, sc, L.scale3(sdir, -1)), 'ivory');
  addTube('ivory', [sc, L.add3(sc, L.scale3(sdir, 22))], 1.6, 8);
  // inner rear-view mirror
  const im = meshField((x, y, z) => roundBox(x, y, z, 31, 156, 0, 1, 3.2, 8.5, 1.4), [25, 148, -12], [37, 164, 12], 0.4);
  addPart('RearViewMirror', im, 'chrome');
  addTube('chrome', [[30.5, 159, 0], [29, 166, 0]], 0.6, 6);
}

// collect tubes
for (const [mat, list] of Object.entries(tubes)) addPart('Trim_' + mat, merge(list), mat);
log('details');

// ================= EXPORT =================
const materials = {
  paint: { color: [0.44, 0.74, 0.54, 1], metallic: 0.0, roughness: 0.32 },
  darkPaint: { color: [0.06, 0.07, 0.065, 1], roughness: 0.8 },
  headliner: { color: [0.80, 0.76, 0.66, 1], roughness: 0.9, doubleSided: true },
  glass: { color: [0.42, 0.47, 0.47, 0.2], metallic: 0.0, roughness: 0.05, doubleSided: true },
  rubber: { color: [0.035, 0.035, 0.035, 1], roughness: 0.85 },
  seal: { color: [0.16, 0.17, 0.16, 1], roughness: 0.7 },
  tire: { color: [0.03, 0.03, 0.03, 1], roughness: 0.9 },
  chrome: { color: [0.9, 0.9, 0.9, 1], metallic: 1.0, roughness: 0.18 },
  cream: { color: [0.78, 0.72, 0.56, 1], metallic: 0.0, roughness: 0.45 },
  under: { color: [0.05, 0.05, 0.05, 1], roughness: 0.9 },
  paintInner: { color: [0.40, 0.68, 0.50, 1], roughness: 0.5, doubleSided: true },
  seam: { color: [0.10, 0.14, 0.12, 1], roughness: 0.8 },
  louvre: { color: [0.06, 0.08, 0.07, 1], roughness: 0.8 },
  lens: { color: [0.86, 0.87, 0.86, 0.75], metallic: 0.3, roughness: 0.1 },
  amber: { color: [0.92, 0.34, 0.04, 1], roughness: 0.25, emissive: [0.15, 0.05, 0] },
  red: { color: [0.62, 0.05, 0.04, 1], roughness: 0.25, emissive: [0.1, 0, 0] },
  plate: { color: [0.86, 0.82, 0.70, 1], roughness: 0.6 },
  wiper: { color: [0.12, 0.12, 0.12, 1], metallic: 0.4, roughness: 0.4 },
  seat: { color: [0.78, 0.70, 0.56, 1], roughness: 0.75 },
  carpet: { color: [0.18, 0.16, 0.14, 1], roughness: 1.0 },
  ivory: { color: [0.86, 0.83, 0.74, 1], roughness: 0.35 },
};
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/beetle.glb', L.writeGLB(parts, materials, SCALE));
let tris = 0; for (const p of parts) tris += p.mesh.indices.length / 3;
log('wrote out/beetle.glb', 'parts', parts.length, 'tris', tris, 'size', (fs.statSync('out/beetle.glb').size / 1e6).toFixed(1) + 'MB');
if (process.env.STATS) { for (const p of parts.slice().sort((a, b) => b.mesh.indices.length - a.mesh.indices.length).slice(0, 12)) console.log(p.name, p.mesh.indices.length / 3); }
