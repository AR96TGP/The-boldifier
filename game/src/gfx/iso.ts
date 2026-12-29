// Isometric (2:1) painter: draws boxes, roofs, windows etc. into a PixelBuffer.
import { PixelBuffer, C, type RGB } from './pixel';
import { PLASTER, TIMBER, STONE, WOOD, GLASS } from './palette';

export const TW = 32; // tile width in art pixels
export const TH = 16; // tile height
export type P3 = readonly [number, number, number];

export class Iso {
  /** chimney tops (sprite-local pixel coords), filled while drawing */
  smoke: [number, number][] = [];
  /** points where magic sparkles emit */
  sparkles: [number, number][] = [];
  constructor(public b: PixelBuffer, public ox: number, public oy: number) {}

  P(x: number, y: number, z = 0): [number, number] {
    return [Math.round(this.ox + (x - y) * 16), Math.round(this.oy + (x + y) * 8 - z)];
  }
  poly(pts: P3[], col: RGB) {
    this.b.poly(pts.map((p) => this.P(p[0], p[1], p[2])), C(col));
  }
  ln(a: P3, b: P3, col: RGB) {
    const [x0, y0] = this.P(a[0], a[1], a[2]);
    const [x1, y1] = this.P(b[0], b[1], b[2]);
    this.b.line(x0, y0, x1, y1, C(col));
  }
  pt(p: P3, col: RGB, dx = 0, dy = 0) {
    const [x, y] = this.P(p[0], p[1], p[2]);
    this.b.set(x + dx, y + dy, C(col));
  }

  box(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, top: RGB | null, left: RGB, right: RGB) {
    this.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], left);
    this.poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], right);
    if (top) this.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top);
  }

  stoneBox(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, pal: RGB[] = STONE, top = true) {
    this.box(x0, y0, x1, y1, z0, z1, top ? pal[0] : null, pal[1], pal[2]);
    for (let z = z0 + 4; z < z1; z += 4) {
      this.ln([x0, y1, z], [x1, y1, z], pal[2]);
      this.ln([x1, y0, z], [x1, y1, z], pal[3]);
    }
    let k = 0;
    for (let z = z0; z < z1 - 1; z += 4, k++) {
      const off = k % 2 ? 0.14 : 0;
      for (let u = x0 + 0.1 + off; u < x1 - 0.05; u += 0.28)
        this.ln([u, y1, z + 1], [u, y1, Math.min(z + 3, z1 - 1)], pal[2]);
      for (let u = y0 + 0.1 + off; u < y1 - 0.05; u += 0.28)
        this.ln([x1, u, z + 1], [x1, u, Math.min(z + 3, z1 - 1)], pal[3]);
    }
    this.ln([x1, y1, z0], [x1, y1, z1], pal[0]);
  }

  merlons(x0: number, y0: number, x1: number, y1: number, z: number, pal: RGB[] = STONE, sz = 0.13, step = 0.26) {
    for (let u = x0; u < x1 - 0.02; u += step) this.box(u, y0, Math.min(u + sz, x1), y0 + sz, z, z + 3, pal[0], pal[1], pal[2]);
    for (let u = y0 + step; u < y1 - 0.02; u += step) this.box(x0, u, x0 + sz, Math.min(u + sz, y1), z, z + 3, pal[0], pal[1], pal[2]);
    for (let u = y0; u < y1 - 0.02; u += step) this.box(x1 - sz, u, x1, Math.min(u + sz, y1), z, z + 3, pal[0], pal[1], pal[2]);
    for (let u = x0; u < x1 - 0.02; u += step) this.box(u, y1 - sz, Math.min(u + sz, x1), y1, z, z + 3, pal[0], pal[1], pal[2]);
  }

  pyramid(x0: number, y0: number, x1: number, y1: number, z: number, h: number, pal: RGB[], o = 0.08) {
    x0 -= o; y0 -= o; x1 += o; y1 += o;
    const ax = (x0 + x1) / 2, ay = (y0 + y1) / 2;
    const A: P3 = [ax, ay, z + h];
    this.poly([[x0, y0, z], [x1, y0, z], A], pal[2]);
    this.poly([[x0, y0, z], [x0, y1, z], A], pal[2]);
    this.poly([[x1, y0, z], [x1, y1, z], A], pal[2]);
    this.poly([[x0, y1, z], [x1, y1, z], A], pal[1]);
    for (let k = 1; k < 5; k++) {
      const f = k / 5;
      this.ln([x0 + (ax - x0) * f, y1 + (ay - y1) * f, z + h * f], [x1 + (ax - x1) * f, y1 + (ay - y1) * f, z + h * f], pal[2]);
      this.ln([x1 + (ax - x1) * f, y0 + (ay - y0) * f, z + h * f], [x1 + (ax - x1) * f, y1 + (ay - y1) * f, z + h * f], pal[3]);
    }
    this.ln([x1, y1, z], A, pal[0]);
    this.ln([x0, y1, z], [x1, y1, z], pal[3]);
    this.ln([x1, y0, z], [x1, y1, z], pal[3]);
  }

  /** face 'L' = plane y=b (front-left, lit); face 'R' = plane x=b (front-right, shaded) */
  window(face: 'L' | 'R', a: number, b: number, z: number, w = 0.17, h = 5, lit = false, flowers = false) {
    const q = (u: number, zz: number): P3 => (face === 'L' ? [u, b, zz] : [b, u, zz]);
    this.poly([q(a, z), q(a + w, z), q(a + w, z + h), q(a, z + h)], TIMBER[1]);
    this.poly([q(a + 0.05, z + 1), q(a + w - 0.04, z + 1), q(a + w - 0.04, z + h - 1), q(a + 0.05, z + h - 1)], lit ? GLASS[2] : GLASS[0]);
    if (!lit) this.pt(q(a + 0.07, z + h - 2), GLASS[1]);
    if (flowers) {
      for (let i = 0; i < 3; i++) {
        const p = q(a + 0.03 + i * 0.06, z);
        this.pt(p, i !== 1 ? [220, 70, 90] : [250, 200, 80]);
        this.pt(p, [60, 120, 50], 0, 1);
      }
    }
  }

  door(face: 'L' | 'R', a: number, b: number, w = 0.2, h = 8, col: RGB = WOOD[2]) {
    const q = (u: number, zz: number): P3 => (face === 'L' ? [u, b, zz] : [b, u, zz]);
    this.poly([q(a - 0.03, 0), q(a + w + 0.03, 0), q(a + w + 0.03, h + 1), q(a - 0.03, h + 1)], TIMBER[1]);
    this.poly([q(a, 0), q(a + w, 0), q(a + w, h), q(a, h)], col);
    this.pt(q(a + w - 0.05, h / 2), [230, 200, 90]);
  }

  gableRoof(x0: number, y0: number, x1: number, y1: number, zw: number, zr: number, pal: RGB[], ridge: 'x' | 'y' = 'x', o = 0.1, wall: RGB[] = PLASTER) {
    if (ridge === 'x') {
      const ym = (y0 + y1) / 2;
      this.poly([[x0 - o, y0 - o, zw], [x1 + o, y0 - o, zw], [x1 + o, ym, zr], [x0 - o, ym, zr]], pal[2]);
      this.poly([[x1, y0, zw], [x1, y1, zw], [x1, ym, zr]], wall[1]);
      this.ln([x1, ym - 0.02, zr - 3], [x1, ym - 0.02, zw], TIMBER[0]);
      this.poly([[x0 - o, ym, zr], [x1 + o, ym, zr], [x1 + o, y1 + o, zw], [x0 - o, y1 + o, zw]], pal[1]);
      const n = Math.max(2, Math.floor((zr - zw) / 3));
      for (let k = 1; k < n; k++) {
        const f = k / n;
        const yy = y1 + o - (y1 + o - ym) * f, zz = zw + (zr - zw) * f;
        this.ln([x0 - o, yy, zz], [x1 + o, yy, zz], pal[2]);
        for (let u = x0 - o + (k % 2 ? 0.12 : 0.24); u < x1 + o - 0.05; u += 0.25)
          this.ln([u, yy, zz], [u, yy + ((y1 - ym) / n) * 0.8, zz - ((zr - zw) / n) * 0.8], pal[2]);
      }
      this.ln([x0 - o, ym, zr], [x1 + o, ym, zr], pal[0]);
      this.ln([x0 - o, y1 + o, zw], [x1 + o, y1 + o, zw], pal[3]);
      this.ln([x1 + o, y1 + o, zw], [x1 + o, ym, zr], pal[3]);
      this.ln([x1 + o, ym, zr], [x1 + o, y0 - o, zw], pal[3]);
    } else {
      const xm = (x0 + x1) / 2;
      this.poly([[x0 - o, y0 - o, zw], [xm, y0 - o, zr], [xm, y1 + o, zr], [x0 - o, y1 + o, zw]], pal[1]);
      this.poly([[x0, y1, zw], [x1, y1, zw], [xm, y1, zr]], wall[0]);
      this.ln([xm, y1, zr - 3], [xm, y1, zw], TIMBER[0]);
      this.poly([[xm, y0 - o, zr], [x1 + o, y0 - o, zw], [x1 + o, y1 + o, zw], [xm, y1 + o, zr]], pal[2]);
      const n = Math.max(2, Math.floor((zr - zw) / 3));
      for (let k = 1; k < n; k++) {
        const f = k / n;
        const xx = x1 + o - (x1 + o - xm) * f, zz = zw + (zr - zw) * f;
        this.ln([xx, y0 - o, zz], [xx, y1 + o, zz], pal[3]);
        for (let u = y0 - o + (k % 2 ? 0.12 : 0.24); u < y1 + o - 0.05; u += 0.25)
          this.ln([xx, u, zz], [xx + ((x1 - xm) / n) * 0.8, u, zz - ((zr - zw) / n) * 0.8], pal[3]);
      }
      this.ln([xm, y0 - o, zr], [xm, y1 + o, zr], pal[0]);
      this.ln([x1 + o, y0 - o, zw], [x1 + o, y1 + o, zw], pal[3]);
      this.ln([x0 - o, y1 + o, zw], [xm, y1 + o, zr], pal[3]);
      this.ln([xm, y1 + o, zr], [x1 + o, y1 + o, zw], pal[3]);
    }
  }

  timberWalls(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, floors = 1) {
    this.box(x0, y0, x1, y1, z0, z1, null, PLASTER[0], PLASTER[1]);
    const fh = (z1 - z0) / floors;
    for (let f = 0; f <= floors; f++) {
      const z = f < floors ? Math.floor(z0 + f * fh) : z1;
      this.ln([x0, y1, z], [x1, y1, z], TIMBER[0]);
      this.ln([x1, y0, z], [x1, y1, z], TIMBER[1]);
    }
    const sx = x1 - x0 > 1 ? 0.5 : (x1 - x0) / 2;
    for (let u = x0; u <= x1 + 0.01; u += sx) this.ln([u, y1, z0], [u, y1, z1], TIMBER[0]);
    const sy = y1 - y0 > 1 ? 0.5 : (y1 - y0) / 2;
    for (let u = y0; u <= y1 + 0.01; u += sy) this.ln([x1, u, z0], [x1, u, z1], TIMBER[1]);
    this.ln([x1, y0, z0], [x1, y0 + Math.min(0.4, (y1 - y0) / 2), z0 + fh], TIMBER[1]);
  }

  /** a complete timber-framed house */
  house(x0: number, y0: number, x1: number, y1: number, opts: { floors?: number; roof: RGB[]; ridge?: 'x' | 'y'; chimney?: boolean; lit?: boolean }) {
    const floors = opts.floors ?? 1;
    const ridge = opts.ridge ?? 'x';
    const wallH = 3 + 12 * floors;
    const depth = ridge === 'x' ? y1 - y0 : x1 - x0;
    const rh = Math.floor(depth * 11) + 3;
    this.stoneBox(x0, y0, x1, y1, 0, 3);
    this.timberWalls(x0, y0, x1, y1, 3, wallH, floors);
    this.door('L', x0 + (x1 - x0) * 0.25, y1, 0.2, 8);
    for (let f = 0; f < floors; f++) {
      const xs = f === 0 ? [x0 + (x1 - x0) * 0.62] : [x0 + (x1 - x0) * 0.2, x0 + (x1 - x0) * 0.62];
      if (x1 - x0 > 1.2 && f === 0) xs.push(x0 + (x1 - x0) * 0.82 - 0.1);
      for (const xw of xs) this.window('L', xw, y1, f === 0 ? 6 : 3 + 12 * f + 3, 0.17, 5, !!opts.lit && f === 0, f === floors - 1);
      const ys = y1 - y0 < 1.2 ? [y0 + (y1 - y0) * 0.4] : [y0 + 0.25, y1 - 0.45];
      for (const yw of ys) this.window('R', yw, x1, 6 + f * 12);
    }
    let chx = 0, chy = 0;
    if (opts.chimney !== false) {
      if (ridge === 'x') { chx = x0 + (x1 - x0) * 0.25; chy = y0 + (y1 - y0) * 0.3; }
      else { chx = x0 + (x1 - x0) * 0.3; chy = y0 + (y1 - y0) * 0.25; }
      this.stoneBox(chx, chy, chx + 0.16, chy + 0.16, wallH, wallH + rh + 2);
    }
    this.gableRoof(x0, y0, x1, y1, wallH, wallH + rh, opts.roof, ridge);
    if (opts.chimney !== false) {
      this.stoneBox(chx, chy, chx + 0.16, chy + 0.16, wallH + rh - 4, wallH + rh + 3);
      this.smoke.push(this.P(chx + 0.08, chy + 0.08, wallH + rh + 4));
    }
  }
}
