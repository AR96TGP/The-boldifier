// The ground layer: a big pixel-shaded canvas of grass, water, roads, fields and forest floor.
// Tiles are shaded per pixel with a little positional jitter so borders look hand-drawn.
// Only regions that change get re-shaded; a season change sweeps down the map over ~half a second.
import { PixelBuffer, hsh, vnoise, pack, type RGB } from '../gfx/pixel';
import { DIRT, COB, WATER, SOIL, WHEAT, CABB } from '../gfx/palette';
import { World, GROUND_FIELD, GROUND_PLAZA, GROUND_VEG, GROUND_PASTURE } from '../world/world';

const SHADOW_HEIGHT: Record<string, number> = {
  cottage: 34, courtyard: 38, cattle: 18, greenhouse: 24, trading: 30, builder: 34, townhouse: 46, farm: 10, veg: 8, fishing: 20, windmill: 52, bakery: 34, lumber: 20, quarry: 26, sawmill: 20,
  pasture: 8, weaver: 30, well: 16, market: 15, chapel: 58, tavern: 46, wizard: 78, garden: 2, lantern: 12, shrine: 20, fountain: 14, cathedral: 8, castle: 8, eldertree: 6, grandhall: 44, library: 40, alchemist: 50, statue: 24, bank: 34, arch: 30, embassy: 44, clocktower: 58, skydock: 40, moongate: 30, guild: 44, lily: 14, ember: 28, shell: 20, phoenix: 26, rose: 28, owl: 32, cloudspring: 34, dragonstone: 20, starwell: 30,
};

const GRASS_S: RGB[][] = [
  [[62, 112, 50], [80, 134, 54], [100, 156, 60], [126, 178, 70], [156, 200, 86]],
  [[58, 104, 48], [74, 124, 52], [92, 146, 58], [116, 168, 66], [146, 190, 80]],
  [[86, 92, 44], [110, 108, 50], [134, 122, 58], [156, 136, 66], [182, 152, 78]],
  [[172, 184, 202], [198, 208, 222], [220, 228, 238], [236, 240, 248], [250, 252, 255]],
];
const FLOOR_S: RGB[][] = [
  [[30, 52, 34], [40, 64, 38], [52, 78, 42], [72, 74, 40]],
  [[30, 52, 34], [40, 64, 38], [52, 78, 42], [72, 74, 40]],
  [[52, 44, 30], [70, 56, 34], [92, 70, 40], [140, 78, 36]],
  [[120, 130, 150], [150, 160, 178], [176, 186, 202], [200, 208, 222]],
];
const FLOWERS_S: RGB[][] = [
  [[250, 246, 230], [250, 214, 90], [232, 120, 160], [170, 160, 240], [250, 190, 210]],
  [[250, 246, 230], [250, 214, 90], [232, 120, 160], [170, 160, 240]],
  [[214, 120, 50], [190, 70, 40], [236, 170, 60], [160, 90, 40]],
  [[96, 120, 84], [110, 130, 96]],
];
const SNOWY: RGB = [226, 232, 242];

type Shape = { kind: 'b'; x0: number; y0: number; x1: number; y1: number; s: number } | { kind: 't'; cx: number; cy: number }
  | { kind: 'ao'; x0: number; y0: number; x1: number; y1: number };
// roads: darker trodden earth with a darker rim, so they read in every season
const ROAD: RGB[] = [[84, 64, 46], [104, 80, 56], [120, 94, 66], [138, 110, 78]];
const ROAD_RIM: RGB = [66, 50, 38];
const SLUSH: RGB[] = [[100, 96, 98], [122, 118, 118], [146, 142, 140]];
const YARD: RGB[] = [[128, 108, 78], [146, 124, 90], [162, 140, 104]];
const M = 6; // margin of forest floor shaded around the map

export class Ground {
  readonly gw: number;
  readonly gh: number;
  readonly ox: number;
  season = 1;
  buf: PixelBuffer;
  canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private image: ImageData;
  private sweepY: number | null = null;
  private sweepShapes: Map<number, Shape[]> | null = null;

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

  tileToPx(tx: number, ty: number): [number, number] {
    return [(tx - ty) * 16 + this.ox, (tx + ty) * 8];
  }
  pxToTile(px: number, py: number): [number, number] {
    const a = (px - this.ox) / 16, b = py / 8;
    return [(b + a) / 2, (b - a) / 2];
  }

  /** process pending dirty regions and any season sweep */
  flush() {
    const w = this.world;
    for (const [tx0, ty0, tx1, ty1] of w.dirty) this.shade(tx0 - 1, ty0 - 2, tx1 + 3, ty1 + 1);
    w.dirty.length = 0;
    if (this.sweepY !== null) {
      const y1 = Math.min(this.gh - 1, this.sweepY + 20);
      this.shadePixels(0, this.sweepY, this.gw - 1, y1, null, this.sweepShapes!);
      this.sweepY = y1 + 1 >= this.gh ? null : y1 + 1;
      if (this.sweepY === null) this.sweepShapes = null;
    }
  }

  /** change season with a sweep down the screen */
  setSeason(season: number, instant = false) {
    if (season === this.season && !instant) return;
    this.season = season;
    if (instant) { this.shadeAll(); return; }
    this.sweepShapes = this.collectShapes(0, 0, this.world.w - 1, this.world.h - 1);
    this.sweepY = 0;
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
      const lvl = b.type === 'cottage' || b.type === 'courtyard' || b.type === 'grandhall' || w.isWonder(b) ? (b.level ?? 1) : 1;
      const tall = b.path !== undefined && b.type !== 'cottage' && b.type !== 'courtyard' ? (b.level! - 2) * 6 + (b.type === 'well' || b.type === 'market' ? 14 : 0) : 0;
      const s = Math.min(2.4, ((SHADOW_HEIGHT[b.type] ?? 20) + (lvl - 1) * 12 + tall) / 22);
      const shape: Shape = { kind: 'b', x0: b.tx + 0.1, y0: b.ty + 0.1, x1: b.tx + b.w - 0.1, y1: b.ty + b.d - 0.1, s };
      for (let y = b.ty - 1; y < b.ty + b.d; y++) for (let x = b.tx + b.w - 1; x <= b.tx + b.w + Math.ceil(s); x++) addTo(x, y, shape);
      // soft contact shadow hugging the building's base on every side
      const ao: Shape = { kind: 'ao', x0: b.tx, y0: b.ty, x1: b.tx + b.w, y1: b.ty + b.d };
      for (let y = b.ty - 1; y <= b.ty + b.d; y++) for (let x = b.tx - 1; x <= b.tx + b.w; x++) addTo(x, y, ao);
    }
    for (let y = Math.max(0, ty0 - 1); y <= Math.min(w.h - 1, ty1 + 1); y++)
      for (let x = Math.max(0, tx0 - 1); x <= Math.min(w.w - 1, tx1 + 1); x++) {
        if (!w.unlocked(x, y) || w.tree[w.idx(x, y)] < 0) continue;
        const shape: Shape = { kind: 't', cx: x + 0.5, cy: y + 0.5 };
        addTo(x, y, shape); addTo(x + 1, y, shape); addTo(x, y - 1, shape);
      }
    return map;
  }

  /** 0 = lit, otherwise how dark (0..1) */
  private inShadow(list: Shape[] | undefined, fx: number, fy: number): number {
    if (!list) return 0;
    let dark = 0;
    for (const s of list) {
      if (s.kind === 'ao') {
        const dx = Math.max(s.x0 - fx, 0, fx - s.x1), dy = Math.max(s.y0 - fy, 0, fy - s.y1);
        const d = Math.max(dx, dy);
        if (d > 0 && d < 0.16) dark = Math.max(dark, d < 0.08 ? 0.62 : 0.4);
        continue;
      }
      if (s.kind === 'b') {
        if (fx < s.x1 || fx > s.x1 + s.s) continue;
        const k = (fx - s.x1) * 0.35;
        if (fy >= s.y0 - k && fy <= s.y1 - k) return 1;
      } else {
        const dx = (fx - s.cx - 0.22) / 0.36, dy = (fy - s.cy + 0.1) / 0.3;
        if (dx * dx + dy * dy <= 1) dark = Math.max(dark, 0.8);
      }
    }
    return dark;
  }

  /** re-shade the pixels covering tiles [tx0..tx1]×[ty0..ty1] */
  shade(tx0: number, ty0: number, tx1: number, ty1: number) {
    const w = this.world;
    tx0 = Math.max(-M, tx0); ty0 = Math.max(-M, ty0); tx1 = Math.min(w.w - 1 + M, tx1); ty1 = Math.min(w.h - 1 + M, ty1);
    const shapes = this.collectShapes(tx0, ty0, tx1, ty1);
    const px0 = Math.max(0, this.tileToPx(tx0, ty1 + 1)[0]);
    const px1 = Math.min(this.gw - 1, this.tileToPx(tx1 + 1, ty0)[0]);
    const py0 = Math.max(0, this.tileToPx(tx0, ty0)[1]);
    const py1 = Math.min(this.gh - 1, this.tileToPx(tx1 + 1, ty1 + 1)[1]);
    this.shadePixels(px0, py0, px1, py1, [tx0, ty0, tx1, ty1], shapes);
  }

  private shadePixels(px0: number, py0: number, px1: number, py1: number, rect: [number, number, number, number] | null, shapes: Map<number, Shape[]>) {
    const w = this.world;
    const data = this.buf.data;
    for (let sy = py0; sy <= py1; sy++) {
      for (let sx = px0; sx <= px1; sx++) {
        const [fx, fy] = this.pxToTile(sx + 0.5, sy + 0.5);
        const ftx = Math.floor(fx), fty = Math.floor(fy);
        if (rect && (ftx < rect[0] || fty < rect[1] || ftx > rect[2] || fty > rect[3])) continue;
        let col = this.shadePixel(sx, sy, fx, fy);
        const sh = w.inside(ftx, fty) && w.unlocked(ftx, fty) ? this.inShadow(shapes.get(w.idx(ftx, fty)), fx, fy) : 0;
        if (sh > 0) {
          const k = 1 - 0.5 * sh;
          col = [Math.round(col[0] * k), Math.round(col[1] * (k + 0.04)), Math.round(col[2] * (k + 0.16))];
        }
        data[sy * this.gw + sx] = pack(col[0], col[1], col[2]);
      }
    }
    this.ctx.putImageData(this.image, 0, 0, px0, py0, px1 - px0 + 1, py1 - py0 + 1);
  }

  shadeAll() {
    this.shadePixels(0, 0, this.gw - 1, this.gh - 1, null, this.collectShapes(0, 0, this.world.w - 1, this.world.h - 1));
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
    const F = FLOOR_S[this.season];
    const r = hsh(sx, sy, 61);
    const v = vnoise(fx * 2, fy * 2, 62);
    let c = F[v < 0.4 ? 0 : v < 0.7 ? 1 : 2];
    if (r > 0.94) c = F[3];
    else if (r < 0.06) c = F[2];
    return c;
  }

  private shadePixel(sx: number, sy: number, fx: number, fy: number): RGB {
    const w = this.world;
    const season = this.season, winter = season === 3;
    const jx = (vnoise(sx / 3, sy / 3, 21) - 0.5) * 0.22;
    const jy = (vnoise(sx / 3, sy / 3, 22) - 0.5) * 0.22;
    const tx = Math.floor(fx + jx), ty = Math.floor(fy + jy);
    if (!w.inside(tx, ty)) return this.forestFloor(sx, sy, fx, fy);
    const gx = fx + jx, gy = fy + jy;
    const i = w.idx(tx, ty);
    const r = hsh(sx, sy, 5);
    if (w.water[i]) {
      let d = this.distTo(fx, fy, (x, y) => w.inside(x, y) && !w.water[w.idx(x, y)]);
      d += (vnoise(sx / 2.5, sy / 2.5, 9) - 0.5) * 0.1;
      let col: RGB;
      if (d < 0.05) col = r > 0.35 ? WATER[5] : WATER[4];
      else if (d < 0.12) col = winter ? [206, 228, 244] : r > 0.25 ? WATER[3] : WATER[2];
      else if (d < 0.42) col = WATER[2];
      else col = WATER[1];
      const ph = (sx + Math.floor(sy / 3) * 7 + Math.floor(fy * 8) * 5) % 19;
      if (sy % 3 === 0 && ph < 4 && hsh(Math.floor(sx / 5), Math.floor(sy / 3), 8) > 0.45 && d > 0.12) col = ph < 3 ? WATER[3] : WATER[4];
      if (!w.unlocked(tx, ty)) col = [Math.round(col[0] * 0.7), Math.round(col[1] * 0.75), Math.round(col[2] * 0.85)];
      return col;
    }
    if (!w.unlocked(tx, ty)) return this.forestFloor(sx, sy, fx, fy);
    const snowPatch = winter && vnoise(fx * 3, fy * 3, 81) > 0.42;
    if (w.road[i]) {
      // darker rim where the road meets something else
      const rim = this.distTo(gx, gy, (x, y) => w.inside(x, y) && !w.road[w.idx(x, y)] && !w.water[w.idx(x, y)]);
      if (rim < 0.07) return ROAD_RIM;
      const v = vnoise(fx * 6, fy * 6, 13);
      if (winter) {
        if (rim < 0.14 && r > 0.4) return SNOWY;
        return r < 0.08 ? SNOWY : SLUSH[v < 0.45 ? 0 : v < 0.8 ? 1 : 2];
      }
      let k = v < 0.45 ? 1 : 2;
      if (r < 0.08) k = 0; else if (r > 0.95) k = 3;
      const alongX = w.isRoad(tx - 1, ty) || w.isRoad(tx + 1, ty);
      const alongY = w.isRoad(tx, ty - 1) || w.isRoad(tx, ty + 1);
      const q = alongX && !alongY ? fy % 1 : !alongX && alongY ? fx % 1 : -1;
      if ((q > 0.3 && q < 0.36) || (q > 0.64 && q < 0.7)) k = Math.max(0, k - 1);
      if (season === 2 && hsh(sx >> 1, sy, 91) > 0.96) return [190, 96, 44];
      return ROAD[k];
    }
    const g = w.ground[i];
    if (w.bld[i] && g === 0) {
      if (winter && r > 0.35) return SNOWY;
      const v = vnoise(fx * 4, fy * 4, 95);
      return YARD[v < 0.4 ? 0 : v < 0.75 ? 1 : 2];
    }
    if (g === GROUND_FIELD) {
      const q = (fy * 5) % 1;
      if (winter) return q < 0.5 ? SNOWY : r < 0.5 ? SOIL[0] : SOIL[1];
      if (season === 0 && q < 0.6) return r < 0.5 ? [120, 170, 70] : [96, 150, 60]; // young green shoots
      if (q < 0.6) {
        let k = r < 0.4 ? 1 : 2;
        if (r > 0.9) k = 3;
        if (q < 0.12) k = 0;
        return WHEAT[k];
      }
      return r < 0.5 ? SOIL[0] : SOIL[1];
    }
    if (g === GROUND_VEG) {
      const qx = (fx * 4) % 1, qy = (fy * 4) % 1;
      const dd = Math.hypot(qx - 0.5, (qy - 0.5) * 1.2);
      if (winter) return dd < 0.3 && r < 0.3 ? SOIL[1] : SNOWY;
      if (dd < 0.36) {
        if (dd > 0.3) return CABB[0];
        return qx < 0.45 && qy < 0.45 ? CABB[2] : CABB[1];
      }
      return r < 0.6 ? SOIL[1] : SOIL[2];
    }
    if (g === GROUND_PLAZA) {
      if (snowPatch && r > 0.3) return SNOWY;
      let u = gx * 5;
      const v2 = gy * 5;
      const row = Math.floor(v2);
      u += 0.5 * (row % 2);
      if (u % 1 < 0.13 || v2 % 1 < 0.16) return COB[0];
      const b = hsh(Math.floor(u), row, 17);
      return b < 0.3 ? COB[1] : b < 0.8 ? COB[2] : COB[3];
    }
    // grass (and pasture)
    const G = GRASS_S[season];
    const v = vnoise(fx * 1.6, fy * 1.6, 3) * 0.7 + vnoise(fx * 5, fy * 5, 4) * 0.3;
    let k = v < 0.38 ? 1 : v < 0.62 ? 2 : 3;
    const r2 = hsh(sx >> 1, sy, 11);
    if (r2 < 0.13) k--; else if (r2 > 0.93) k++;
    if (g === GROUND_PASTURE && !winter) { k = Math.min(4, k + 1); if (vnoise(fx * 4, fy * 4, 85) > 0.72) return r < 0.5 ? DIRT[1] : DIRT[2]; }
    let col = G[Math.max(0, Math.min(4, k))];
    const cx = Math.floor(fx * 4), cy = Math.floor(fy * 4);
    const t = hsh(cx, cy, 71);
    const FL = FLOWERS_S[season];
    if (t > (season === 0 ? 0.82 : 0.9)) {
      const lx = (fx * 4) % 1, ly = (fy * 4) % 1;
      if (Math.abs(lx - 0.5) < 0.09 && Math.abs(ly - 0.5) < 0.09) {
        const fc = hsh(cx, cy, 72);
        if (fc > (season === 0 ? 0.45 : 0.7)) col = FL[Math.floor(hsh(cx, cy, 73) * FL.length) % FL.length];
        else col = G[4];
      }
    }
    if (this.distTo(fx, fy, (x, y) => w.isWater(x, y)) < 0.07) return winter ? [196, 206, 220] : r < 0.6 ? [84, 98, 58] : [104, 112, 70];
    const dl = this.distTo(fx, fy, (x, y) => !w.unlocked(x, y));
    if (dl < 0.45) col = [Math.round(col[0] * 0.78), Math.round(col[1] * 0.82), Math.round(col[2] * 0.8)];
    return col;
  }
}
