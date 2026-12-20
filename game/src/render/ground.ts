// The ground layer: a big pixel-shaded canvas of grass, water, roads, fields and forest floor.
// Tiles are shaded per pixel with a little positional jitter so borders look hand-drawn.
// Only the regions that change get re-shaded.
import { PixelBuffer, C, hsh, vnoise, pack, type RGB } from '../gfx/pixel';
import { GRASS, FOREST_FLOOR, DIRT, COB, WATER, SOIL, WHEAT } from '../gfx/palette';
import { DEF } from '../world/defs';
import { World, GROUND_FIELD, GROUND_PLAZA } from '../world/world';

const SHADOW_HEIGHT: Record<string, number> = { cottage: 30, townhouse: 46, farm: 10, windmill: 52, lumber: 20, quarry: 26, well: 16, market: 15, chapel: 58, wizard: 78, garden: 2, lantern: 12, shrine: 20 };

const FLOWER_COLS: RGB[] = [[250, 246, 230], [250, 214, 90], [232, 120, 160], [170, 160, 240]];

type Shape = { kind: 'b'; x0: number; y0: number; x1: number; y1: number; s: number } | { kind: 't'; cx: number; cy: number };

export class Ground {
  readonly gw: number;
  readonly gh: number;
  readonly ox: number;
  buf: PixelBuffer;
  canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private image: ImageData;

  constructor(private world: World) {
    this.ox = world.h * 16;
    this.gw = (world.w + world.h) * 16;
    this.gh = (world.w + world.h) * 8 + 4;
    this.buf = new PixelBuffer(this.gw, this.gh);
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.gw; this.canvas.height = this.gh;
    this.ctx = this.canvas.getContext('2d')!;
    this.image = new ImageData(new Uint8ClampedArray(this.buf.data.buffer), this.gw, this.gh);
  }

  setWorld(w: World) { this.world = w; }

  /** tile → art-pixel position of the tile's top corner */
  tileToPx(tx: number, ty: number): [number, number] {
    return [(tx - ty) * 16 + this.ox, (tx + ty) * 8];
  }
  pxToTile(px: number, py: number): [number, number] {
    const a = (px - this.ox) / 16, b = py / 8;
    return [(b + a) / 2, (b - a) / 2];
  }

  flush() {
    const w = this.world;
    if (!w.dirty.length) return;
    for (const [tx0, ty0, tx1, ty1] of w.dirty) this.shade(tx0 - 1, ty0 - 2, tx1 + 3, ty1 + 1);
    w.dirty.length = 0;
  }

  private collectShapes(tx0: number, ty0: number, tx1: number, ty1: number): Map<number, Shape[]> {
    const w = this.world;
    const map = new Map<number, Shape[]>();
    const addTo = (x: number, y: number, s: Shape) => {
      if (x < tx0 - 1 || y < ty0 - 1 || x > tx1 + 1 || y > ty1 + 1 || !w.inside(x, y)) return;
      const k = w.idx(x, y);
      let l = map.get(k);
      if (!l) map.set(k, (l = []));
      l.push(s);
    };
    for (const b of w.buildings.values()) {
      if (b.tx > tx1 + 1 || b.ty > ty1 + 3 || b.tx + b.w + 3 < tx0 || b.ty + b.d < ty0 - 1) continue;
      const s = Math.min(1.6, (SHADOW_HEIGHT[b.type] ?? 20) / 30);
      const shape: Shape = { kind: 'b', x0: b.tx + 0.1, y0: b.ty + 0.1, x1: b.tx + b.w - 0.1, y1: b.ty + b.d - 0.1, s };
      for (let y = b.ty - 1; y < b.ty + b.d; y++) for (let x = b.tx + b.w - 1; x <= b.tx + b.w + Math.ceil(s); x++) addTo(x, y, shape);
    }
    for (let y = ty0 - 1; y <= ty1 + 1; y++)
      for (let x = tx0 - 1; x <= tx1 + 1; x++) {
        if (!w.inside(x, y) || !w.unlocked(x, y) || w.tree[w.idx(x, y)] < 0) continue;
        const shape: Shape = { kind: 't', cx: x + 0.5, cy: y + 0.5 };
        addTo(x, y, shape); addTo(x + 1, y, shape); addTo(x, y - 1, shape);
      }
    return map;
  }

  private inShadow(list: Shape[] | undefined, fx: number, fy: number): boolean {
    if (!list) return false;
    for (const s of list) {
      if (s.kind === 'b') {
        if (fx < s.x1 || fx > s.x1 + s.s) continue;
        const k = (fx - s.x1) * 0.35;
        if (fy >= s.y0 - k && fy <= s.y1 - k) return true;
      } else {
        const dx = (fx - s.cx - 0.22) / 0.36, dy = (fy - s.cy + 0.1) / 0.3;
        if (dx * dx + dy * dy <= 1) return true;
      }
    }
    return false;
  }

  /** re-shade the pixels covering tiles [tx0..tx1]×[ty0..ty1] */
  shade(tx0: number, ty0: number, tx1: number, ty1: number) {
    const w = this.world;
    tx0 = Math.max(0, tx0); ty0 = Math.max(0, ty0); tx1 = Math.min(w.w - 1, tx1); ty1 = Math.min(w.h - 1, ty1);
    const shapes = this.collectShapes(tx0, ty0, tx1, ty1);
    const px0 = Math.max(0, this.tileToPx(tx0, ty1 + 1)[0]);
    const px1 = Math.min(this.gw - 1, this.tileToPx(tx1 + 1, ty0)[0]);
    const py0 = Math.max(0, this.tileToPx(tx0, ty0)[1]);
    const py1 = Math.min(this.gh - 1, this.tileToPx(tx1 + 1, ty1 + 1)[1]);
    const data = this.buf.data;
    for (let sy = py0; sy <= py1; sy++) {
      for (let sx = px0; sx <= px1; sx++) {
        const [fx, fy] = this.pxToTile(sx + 0.5, sy + 0.5);
        const ftx = Math.floor(fx), fty = Math.floor(fy);
        if (ftx < tx0 || fty < ty0 || ftx > tx1 || fty > ty1) continue;
        let col = this.shadePixel(sx, sy, fx, fy);
        if (this.inShadow(shapes.get(w.idx(ftx, fty)), fx, fy) && w.unlocked(ftx, fty))
          col = [Math.round(col[0] * 0.66), Math.round(col[1] * 0.7), Math.round(col[2] * 0.82)];
        data[sy * this.gw + sx] = pack(col[0], col[1], col[2]);
      }
    }
    this.ctx.putImageData(this.image, 0, 0, px0, py0, px1 - px0 + 1, py1 - py0 + 1);
  }

  /** shade every pixel outside the map (dark forest) once */
  shadeAll() {
    const data = this.buf.data;
    for (let sy = 0; sy < this.gh; sy++)
      for (let sx = 0; sx < this.gw; sx++) {
        const [fx, fy] = this.pxToTile(sx + 0.5, sy + 0.5);
        if (fx < 0 || fy < 0 || fx >= this.world.w || fy >= this.world.h) {
          const c = this.forestFloor(sx, sy, fx, fy);
          data[sy * this.gw + sx] = C(c);
        }
      }
    this.ctx.putImageData(this.image, 0, 0);
    this.shade(0, 0, this.world.w - 1, this.world.h - 1);
  }

  private distTo(fx: number, fy: number, pred: (x: number, y: number) => boolean): number {
    const tx = Math.floor(fx), ty = Math.floor(fy);
    let best = 9;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = tx + dx, y = ty + dy;
        if (!pred(x, y)) continue;
        const ddx = Math.max(x - fx, 0, fx - (x + 1));
        const ddy = Math.max(y - fy, 0, fy - (y + 1));
        best = Math.min(best, Math.hypot(ddx, ddy));
      }
    return best;
  }

  private forestFloor(sx: number, sy: number, fx: number, fy: number): RGB {
    const r = hsh(sx, sy, 61);
    const v = vnoise(fx * 2, fy * 2, 62);
    let c = FOREST_FLOOR[v < 0.4 ? 0 : v < 0.7 ? 1 : 2];
    if (r > 0.94) c = FOREST_FLOOR[3];
    else if (r < 0.06) c = FOREST_FLOOR[2];
    return c;
  }

  private shadePixel(sx: number, sy: number, fx: number, fy: number): RGB {
    const w = this.world;
    const jx = (vnoise(sx / 3, sy / 3, 21) - 0.5) * 0.22;
    const jy = (vnoise(sx / 3, sy / 3, 22) - 0.5) * 0.22;
    const gx = Math.min(Math.max(fx + jx, 0), w.w - 0.001), gy = Math.min(Math.max(fy + jy, 0), w.h - 0.001);
    const tx = Math.floor(gx), ty = Math.floor(gy);
    const i = w.idx(tx, ty);
    const r = hsh(sx, sy, 5);
    const water = (x: number, y: number) => w.isWater(x, y);
    if (w.water[i]) {
      let d = this.distTo(fx, fy, (x, y) => w.inside(x, y) && !w.water[w.idx(x, y)]);
      d += (vnoise(sx / 2.5, sy / 2.5, 9) - 0.5) * 0.1;
      let col: RGB;
      if (d < 0.05) col = r > 0.35 ? WATER[5] : WATER[4];
      else if (d < 0.12) col = r > 0.25 ? WATER[3] : WATER[2];
      else if (d < 0.42) col = WATER[2];
      else col = WATER[1];
      const ph = (sx + Math.floor(sy / 3) * 7 + Math.floor(fy * 8) * 5) % 19;
      if (sy % 3 === 0 && ph < 4 && hsh(Math.floor(sx / 5), Math.floor(sy / 3), 8) > 0.45 && d > 0.12) col = ph < 3 ? WATER[3] : WATER[4];
      if (!w.unlocked(tx, ty)) col = [Math.round(col[0] * 0.7), Math.round(col[1] * 0.75), Math.round(col[2] * 0.85)];
      return col;
    }
    if (!w.unlocked(tx, ty)) return this.forestFloor(sx, sy, fx, fy);
    if (w.road[i]) {
      const v = vnoise(fx * 6, fy * 6, 13);
      let k = v < 0.45 ? 1 : 2;
      if (r < 0.08) k = 0; else if (r > 0.95) k = 3;
      const alongX = w.isRoad(tx - 1, ty) || w.isRoad(tx + 1, ty);
      const alongY = w.isRoad(tx, ty - 1) || w.isRoad(tx, ty + 1);
      const q = alongX && !alongY ? fy % 1 : !alongX && alongY ? fx % 1 : -1;
      if ((q > 0.3 && q < 0.36) || (q > 0.64 && q < 0.7)) k = Math.max(0, k - 1);
      return DIRT[k];
    }
    if (w.ground[i] === GROUND_FIELD) {
      const q = (fy * 5) % 1;
      if (q < 0.6) {
        let k = r < 0.4 ? 1 : 2;
        if (r > 0.9) k = 3;
        if (q < 0.12) k = 0;
        return WHEAT[k];
      }
      return r < 0.5 ? SOIL[0] : SOIL[1];
    }
    if (w.ground[i] === GROUND_PLAZA) {
      let u = gx * 5;
      const v2 = gy * 5;
      const row = Math.floor(v2);
      u += 0.5 * (row % 2);
      if (u % 1 < 0.13 || v2 % 1 < 0.16) return COB[0];
      const b = hsh(Math.floor(u), row, 17);
      return b < 0.3 ? COB[1] : b < 0.8 ? COB[2] : COB[3];
    }
    // grass
    const v = vnoise(fx * 1.6, fy * 1.6, 3) * 0.7 + vnoise(fx * 5, fy * 5, 4) * 0.3;
    let k = v < 0.38 ? 1 : v < 0.62 ? 2 : 3;
    const r2 = hsh(sx >> 1, sy, 11);
    if (r2 < 0.13) k--; else if (r2 > 0.93) k++;
    let col = GRASS[Math.max(0, Math.min(4, k))];
    // tufts & flowers baked into the grass
    const cx = Math.floor(fx * 4), cy = Math.floor(fy * 4);
    const t = hsh(cx, cy, 71);
    if (t > 0.9) {
      const lx = (fx * 4) % 1, ly = (fy * 4) % 1;
      if (Math.abs(lx - 0.5) < 0.09 && Math.abs(ly - 0.5) < 0.09) {
        const fc = hsh(cx, cy, 72);
        if (fc > 0.7) col = FLOWER_COLS[Math.floor(hsh(cx, cy, 73) * 4) % 4];
        else col = GRASS[4];
      }
    }
    if (this.distTo(fx, fy, water) < 0.07) return r < 0.6 ? [84, 98, 58] : [104, 112, 70];
    const dl = this.distTo(fx, fy, (x, y) => !w.unlocked(x, y));
    if (dl < 0.45) col = [Math.round(col[0] * 0.78), Math.round(col[1] * 0.82), Math.round(col[2] * 0.8)];
    return col;
  }
}
