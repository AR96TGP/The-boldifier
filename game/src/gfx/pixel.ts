// Tiny software rasteriser for crisp pixel art (no anti-aliasing anywhere).
export type RGB = readonly [number, number, number];
export type Color = number; // packed ABGR (little-endian RGBA bytes)

export function pack(r: number, g: number, b: number, a = 255): Color {
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
export const C = (c: RGB, a = 255): Color => pack(c[0], c[1], c[2], a);
export const shade = (c: RGB, f: number): RGB => [
  Math.max(0, Math.min(255, Math.round(c[0] * f))),
  Math.max(0, Math.min(255, Math.round(c[1] * f))),
  Math.max(0, Math.min(255, Math.round(c[2] * f))),
];
export const lighten = (c: RGB, d: number): RGB => [
  Math.max(0, Math.min(255, c[0] + d)), Math.max(0, Math.min(255, c[1] + d)), Math.max(0, Math.min(255, c[2] + d)),
];

export class PixelBuffer {
  data: Uint32Array;
  constructor(public w: number, public h: number) {
    this.data = new Uint32Array(w * h);
  }

  set(x: number, y: number, c: Color) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = c;
  }

  get(x: number, y: number): Color {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  }

  alpha(x: number, y: number): number {
    return this.get(x, y) >>> 24;
  }

  /** alpha-blend a colour over the existing pixel */
  blend(x: number, y: number, c: RGB, a: number) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const d = this.data[i];
    const da = d >>> 24;
    if (da === 0) { this.data[i] = C(c, Math.round(a * 255)); return; }
    const r = (d & 255) * (1 - a) + c[0] * a;
    const g = ((d >> 8) & 255) * (1 - a) + c[1] * a;
    const b = ((d >> 16) & 255) * (1 - a) + c[2] * a;
    this.data[i] = pack(Math.round(r), Math.round(g), Math.round(b), da);
  }

  rect(x0: number, y0: number, x1: number, y1: number, c: Color) {
    for (let y = Math.round(y0); y <= Math.round(y1); y++)
      for (let x = Math.round(x0); x <= Math.round(x1); x++) this.set(x, y, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Color) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  poly(pts: ReadonlyArray<readonly [number, number]>, c: Color) {
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    const n = pts.length;
    const xs: number[] = [];
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      xs.length = 0;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % n];
        if (ay === by) continue;
        const lo = Math.min(ay, by), hi = Math.max(ay, by);
        if (y >= lo && y < hi) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) this.set(x, y, c);
    }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      this.line(a[0], a[1], b[0], b[1], c);
    }
  }

  ellipse(x0: number, y0: number, x1: number, y1: number, c: Color) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const rx = (x1 - x0) / 2 + 0.5, ry = (y1 - y0) / 2 + 0.5;
    if (rx <= 0 || ry <= 0) return;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
      for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }

  /** dark 1px selective outline around all opaque pixels */
  outline(c: Color) {
    const { w, h, data } = this;
    const add: number[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (data[i] >>> 24) continue;
        if ((x > 0 && data[i - 1] >>> 24 > 128) || (x < w - 1 && data[i + 1] >>> 24 > 128) ||
            (y > 0 && data[i - w] >>> 24 > 128) || (y < h - 1 && data[i + w] >>> 24 > 128)) add.push(i);
      }
    for (const i of add) data[i] = c;
  }

  /** composite another buffer on top (opaque pixels overwrite) */
  draw(src: PixelBuffer, dx: number, dy: number) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.data[y * src.w + x];
        if (c >>> 24 === 0) continue;
        if (c >>> 24 === 255) this.set(x + dx, y + dy, c);
        else this.blend(x + dx, y + dy, [c & 255, (c >> 8) & 255, (c >> 16) & 255], (c >>> 24) / 255);
      }
  }

  map(fn: (c: Color, x: number, y: number) => Color): PixelBuffer {
    const out = new PixelBuffer(this.w, this.h);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) out.data[y * this.w + x] = fn(this.data[y * this.w + x], x, y);
    return out;
  }

  flipH(): PixelBuffer {
    return this.map((_, x, y) => this.data[y * this.w + (this.w - 1 - x)]);
  }

  toCanvas(): HTMLCanvasElement {
    const cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    const ctx = cv.getContext('2d')!;
    const id = ctx.createImageData(this.w, this.h);
    new Uint32Array(id.data.buffer).set(this.data);
    ctx.putImageData(id, 0, 0);
    return cv;
  }
}

// ---------------------------------------------------------------- noise
export function hsh(x: number, y: number, s = 0): number {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) & 0xffff) / 65535;
}

export function vnoise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  let xf = x - xi, yf = y - yi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s);
  return (a + (b - a) * xf) * (1 - yf) + (c + (d - c) * xf) * yf;
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
