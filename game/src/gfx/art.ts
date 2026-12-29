// All in-world sprites, drawn procedurally at startup.
import { PixelBuffer, C, rng, type RGB, lighten } from './pixel';
import { Iso, type P3 } from './iso';
import * as PAL from './palette';
import { LOOKS } from './looks';
const { OUTLINE, STONE, WOOD, THATCH, ROOF_RED, ROOF_BLUE, ROOF_SLATE, ROOF_PURPLE, PLASTER, TIMBER, LEAF, PINE, MAGIC, FLOWERS, WATER, GLASS, GOLD } = PAL;

export interface Sprite {
  cv: HTMLCanvasElement;
  buf: PixelBuffer;
  ax: number; // anchor (sprite px) that sits on the world anchor point
  ay: number;
  smoke: [number, number][];
  sparkles: [number, number][];
  ghostOk?: HTMLCanvasElement;
  ghostBad?: HTMLCanvasElement;
}

const PAD = 14;
/** room above a building with a path, for towers and flags */
const PATH_TOP = 116;

function finish(buf: PixelBuffer, ax: number, ay: number, iso?: Iso, outline = true, overlay?: (iso: Iso) => void): Sprite {
  if (outline) buf.outline(C(OUTLINE));
  if (overlay && iso) overlay(iso);
  return { cv: buf.toCanvas(), buf, ax, ay, smoke: iso?.smoke ?? [], sparkles: iso?.sparkles ?? [] };
}

/** Make a sprite for a w×d footprint. Anchor = the footprint's top (north) corner. */
export function isoSprite(w: number, d: number, top: number, draw: (iso: Iso) => void, overlay?: (iso: Iso) => void, post?: (b: PixelBuffer) => void): Sprite {
  const bw = (w + d) * 16 + PAD * 2 + 1;
  const bh = top + (w + d) * 8 + PAD;
  const buf = new PixelBuffer(bw, bh);
  const iso = new Iso(buf, d * 16 + PAD, top);
  draw(iso);
  post?.(buf);
  return finish(buf, d * 16 + PAD, top, iso, true, overlay);
}

export function makeGhosts(s: Sprite) {
  const tint = (ok: boolean) => s.buf.map((c) => {
    const a = c >>> 24;
    if (!a) return 0;
    const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
    const l = (r * 0.3 + g * 0.55 + b * 0.15) / 255;
    if ((c & 0xffffff) === (C(OUTLINE) & 0xffffff)) return ok ? C([230, 255, 220]) : C([255, 220, 210]);
    return ok ? C([Math.round(90 + l * 110), Math.round(170 + l * 85), Math.round(100 + l * 80)], 170)
              : C([Math.round(170 + l * 85), Math.round(70 + l * 60), Math.round(60 + l * 50)], 170);
  }).toCanvas();
  s.ghostOk = tint(true);
  s.ghostBad = tint(false);
}

// ---------------------------------------------------------------- helpers
export function fence(iso: Iso, a: [number, number], b: [number, number], WOOD: RGB[] = PAL.WOOD) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(L / 0.5));
  iso.ln([a[0], a[1], 2], [b[0], b[1], 2], WOOD[1]);
  iso.ln([a[0], a[1], 5], [b[0], b[1], 5], WOOD[0]);
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n;
    iso.ln([x, y, 0], [x, y, 7], WOOD[2]);
  }
}

function stall(iso: Iso, x0: number, y0: number, x1: number, y1: number, stripe: RGB, goods: RGB[]) {
  iso.box(x0, y0 + 0.2, x1, y1, 0, 5, WOOD[1], WOOD[1], WOOD[2]);
  let k = 0;
  for (let gx = x0 + 0.06; gx < x1 - 0.05; gx += 0.1)
    for (const gy of [y0 + 0.35, y1 - 0.12]) {
      const [px, py] = iso.P(gx, gy, 6);
      const c = goods[k++ % goods.length];
      iso.b.set(px, py, C(c)); iso.b.set(px + 1, py, C(c)); iso.b.set(px, py - 1, C(lighten(c, 40)));
    }
  for (const [px, py] of [[x0, y1], [x1, y1], [x1, y0]] as const) iso.ln([px, py, 0], [px, py, 13], WOOD[3]);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = x0 - 0.05 + ((x1 - x0 + 0.1) * i) / n, b = x0 - 0.05 + ((x1 - x0 + 0.1) * (i + 1)) / n;
    const c: RGB = i % 2 === 0 ? stripe : [240, 232, 214];
    iso.poly([[a, y0 - 0.05, 15], [b, y0 - 0.05, 15], [b, y1 + 0.08, 11], [a, y1 + 0.08, 11]], c);
    iso.poly([[a, y1 + 0.08, 11], [b, y1 + 0.08, 11], [b, y1 + 0.08, 9], [a, y1 + 0.08, 9]], [Math.round(c[0] * 0.8), Math.round(c[1] * 0.8), Math.round(c[2] * 0.8)]);
  }
}

// ---------------------------------------------------------------- buildings
type Art = { top: number; draw: (iso: Iso, v: number) => void; overlay?: (iso: Iso, v: number) => void };

export const ART: Record<string, Art> = {
  cottage: {
    top: 72,
    draw: (iso, code) => {
      const level = Math.floor(code / 10) + 1, v = code % 10;
      if (level === 1) iso.house(0.15, 0.18, 0.85, 0.85, { roof: [THATCH, ROOF_RED, ROOF_BLUE][v % 3], ridge: v === 1 ? 'y' : 'x', lit: v === 2 });
      else if (level === 2) iso.house(0.12, 0.14, 0.88, 0.88, { floors: 2, roof: [ROOF_RED, ROOF_BLUE, ROOF_RED][v % 3], ridge: v === 1 ? 'y' : 'x', lit: v === 2 });
      else manor(iso, v);
    },
  },
  townhouse: {
    top: 64,
    draw: (iso, v) => iso.house(0.1, 0.15, 1.9, 0.88, { floors: 2, roof: v ? ROOF_BLUE : ROOF_RED, ridge: 'x' }),
  },
  farm: {
    top: 40,
    draw: (iso, v) => {
      if (v === 99) {
        // crops are part of the ground layer in-game; draw them for UI previews
        iso.poly([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]], PAL.SOIL[1]);
        for (let y = 0.1; y < 1.95; y += 0.2) {
          iso.poly([[0.05, y, 0], [1.95, y, 0], [1.95, y + 0.11, 0], [0.05, y + 0.11, 0]], PAL.WHEAT[1]);
          iso.ln([0.05, y, 0], [1.95, y, 0], PAL.WHEAT[2]);
        }
      }
      fence(iso, [0.05, 0.05], [2, 0.05]);
      fence(iso, [0.05, 0.05], [0.05, 1.95]);
      iso.box(0.12, 0.12, 0.62, 0.55, 0, 10, null, WOOD[1], WOOD[2]);
      for (let z = 2; z < 10; z += 3) { iso.ln([0.12, 0.55, z], [0.62, 0.55, z], WOOD[2]); iso.ln([0.62, 0.12, z], [0.62, 0.55, z], WOOD[3]); }
      iso.door('L', 0.3, 0.55, 0.16, 7, WOOD[3]);
      iso.gableRoof(0.12, 0.12, 0.62, 0.55, 10, 18, THATCH, 'y', 0.08, [WOOD[1], WOOD[2]]);
      // scarecrow
      iso.ln([1.25, 1.1, 0], [1.25, 1.1, 14], WOOD[2]);
      iso.ln([1.12, 1.23, 10], [1.38, 0.97, 10], WOOD[2]);
      iso.box(1.2, 1.05, 1.3, 1.15, 6, 11, null, [160, 60, 60], [130, 46, 46]);
      iso.box(1.19, 1.04, 1.31, 1.16, 12, 15, [236, 200, 120], [214, 174, 92], [190, 150, 70]);
      iso.box(1.14, 0.99, 1.36, 1.21, 15, 16, THATCH[0], THATCH[2], THATCH[3]);
      fence(iso, [0.05, 1.95], [2, 1.95]);
      fence(iso, [1.95, 0.05], [1.95, 1.95]);
    },
  },
  windmill: {
    top: 70,
    draw: (iso) => {
      const x = 0.5, y = 0.5, s = 0.32;
      iso.stoneBox(x - s, y - s, x + s, y + s, 0, 6);
      iso.box(x - s + 0.03, y - s + 0.03, x + s - 0.03, y + s - 0.03, 6, 30, null, PLASTER[0], PLASTER[1]);
      for (const z of [6, 18, 30]) iso.ln([x - s, y + s - 0.03, z], [x + s - 0.03, y + s - 0.03, z], TIMBER[0]);
      iso.door('L', x - 0.1, y + s - 0.03, 0.2, 8);
      iso.window('R', y - 0.06, x + s - 0.03, 20, 0.13, 4);
      iso.gableRoof(x - s, y - s, x + s, y + s, 30, 42, THATCH, 'y');
      const [hx, hy] = iso.P(x, y + s + 0.1, 34);
      for (let k = 0; k < 4; k++) {
        const a = ((25 + k * 90) * Math.PI) / 180;
        const ex = hx + Math.cos(a) * 19, ey = hy + Math.sin(a) * 19;
        const px = -Math.sin(a), py = Math.cos(a);
        const s0x = hx + Math.cos(a) * 5, s0y = hy + Math.sin(a) * 5;
        iso.b.poly([[s0x + px, s0y + py], [ex + px, ey + py], [ex + px * 5, ey + py * 5], [s0x + px * 5, s0y + py * 5]], C([236, 226, 200]));
        for (const f of [0.45, 0.7])
          iso.b.line(hx + (ex - hx) * f + px, hy + (ey - hy) * f + py, hx + (ex - hx) * f + px * 5, hy + (ey - hy) * f + py * 5, C([180, 164, 136]));
        iso.b.line(hx, hy, ex, ey, C(WOOD[2]));
      }
      iso.b.ellipse(hx - 2, hy - 2, hx + 2, hy + 2, C(WOOD[3]));
    },
  },
  lumber: {
    top: 50,
    draw: (iso) => {
      iso.box(0.12, 0.1, 0.62, 0.58, 0, 11, null, WOOD[1], WOOD[2]);
      for (let z = 2; z < 11; z += 3) { iso.ln([0.12, 0.58, z], [0.62, 0.58, z], WOOD[2]); iso.ln([0.62, 0.1, z], [0.62, 0.58, z], WOOD[3]); }
      iso.door('L', 0.22, 0.58, 0.16, 7, WOOD[3]);
      iso.window('R', 0.25, 0.62, 4, 0.13, 4);
      iso.gableRoof(0.12, 0.1, 0.62, 0.58, 11, 19, ROOF_RED, 'y', 0.08, [WOOD[1], WOOD[2]]);
      // log pile
      const logs: [number, number][] = [[0, 0], [0.12, 0], [0.24, 0], [0.06, 4], [0.18, 4], [0.12, 8]];
      for (const [dx, z] of logs) {
        const a = 0.66 + dx;
        iso.box(0.48, a - 0.0, 0.9, a + 0.11, z, z + 4, WOOD[0], WOOD[1], WOOD[2]);
        const [px, py] = iso.P(0.9, a + 0.055, z + 2);
        iso.b.set(px, py, C([220, 180, 120])); iso.b.set(px + 1, py, C([200, 150, 100]));
      }
      // stump + axe
      iso.box(0.2, 0.72, 0.34, 0.86, 0, 4, [200, 160, 110], WOOD[1], WOOD[2]);
      iso.ln([0.27, 0.79, 4], [0.33, 0.79, 11], WOOD[3]);
      iso.pt([0.33, 0.79, 11], STONE[1]); iso.pt([0.33, 0.79, 11], STONE[0], 1, 0); iso.pt([0.33, 0.79, 11], STONE[1], 1, 1);
    },
  },
  quarry: {
    top: 50,
    draw: (iso) => {
      // A-frame crane
      iso.ln([0.15, 0.2, 0], [0.3, 0.3, 30], WOOD[2]);
      iso.ln([0.4, 0.15, 0], [0.3, 0.3, 30], WOOD[2]);
      iso.ln([0.3, 0.3, 30], [0.75, 0.45, 26], WOOD[1]);
      iso.ln([0.75, 0.45, 26], [0.75, 0.45, 14], [60, 50, 40]);
      iso.box(0.68, 0.38, 0.82, 0.52, 9, 14, STONE[0], STONE[1], STONE[2]);
      // blocks
      iso.stoneBox(0.12, 0.5, 0.45, 0.85, 0, 7);
      iso.stoneBox(0.5, 0.6, 0.85, 0.9, 0, 5);
      iso.stoneBox(0.18, 0.55, 0.4, 0.78, 7, 11);
      // cart
      iso.box(0.58, 0.12, 0.88, 0.32, 2, 6, [110, 106, 104], WOOD[1], WOOD[2]);
      const [wx, wy] = iso.P(0.68, 0.32, 2); iso.b.ellipse(wx - 1, wy - 1, wx + 1, wy + 1, C(WOOD[3]));
      const [vx, vy] = iso.P(0.88, 0.22, 2); iso.b.ellipse(vx - 1, vy - 1, vx + 1, vy + 1, C(WOOD[3]));
    },
  },
  well: {
    top: 36,
    draw: (iso) => {
      const x = 0.5, y = 0.5;
      iso.stoneBox(x - 0.22, y - 0.22, x + 0.22, y + 0.22, 0, 6);
      iso.poly([[x - 0.15, y - 0.15, 6], [x + 0.15, y - 0.15, 6], [x + 0.15, y + 0.15, 6], [x - 0.15, y + 0.15, 6]], WATER[1]);
      for (const [px, py] of [[x - 0.2, y - 0.02], [x + 0.2, y - 0.02]] as const) iso.ln([px, py, 6], [px, py, 16], WOOD[2]);
      iso.ln([x - 0.2, y - 0.02, 14], [x + 0.2, y - 0.02, 14], WOOD[3]);
      iso.ln([x, y - 0.02, 14], [x, y - 0.02, 9], [80, 70, 60]);
      iso.box(x - 0.04, y - 0.06, x + 0.04, y + 0.02, 6, 9, WOOD[0], WOOD[1], WOOD[2]);
      iso.gableRoof(x - 0.26, y - 0.24, x + 0.26, y + 0.2, 15, 21, ROOF_RED, 'x', 0.03, [WOOD[1], WOOD[2]]);
    },
  },
  market: {
    top: 36,
    draw: (iso) => {
      stall(iso, 0.12, 0.15, 0.88, 0.85, [196, 54, 54], [[220, 60, 50], [240, 180, 60], [120, 180, 70]]);
      stall(iso, 1.12, 0.15, 1.88, 0.85, [58, 92, 170], [[200, 170, 120], [170, 110, 60], [236, 220, 180]]);
    },
  },
  chapel: {
    top: 100,
    draw: (iso) => {
      const y0 = 0.15, y1 = 0.85;
      iso.stoneBox(0.1, y0, 1.3, y1, 0, 16);
      for (const u of [0.3, 0.7, 1.05]) {
        iso.poly([[u, y1, 4], [u + 0.13, y1, 4], [u + 0.13, y1, 11], [u + 0.065, y1, 13], [u, y1, 11]], TIMBER[1]);
        iso.poly([[u + 0.03, y1, 5], [u + 0.1, y1, 5], [u + 0.1, y1, 11], [u + 0.03, y1, 11]], [80, 60, 140]);
        iso.pt([u + 0.06, y1, 9], [230, 90, 80]); iso.pt([u + 0.06, y1, 11], [250, 210, 90]);
      }
      iso.gableRoof(0.1, y0, 1.3, y1, 16, 28, ROOF_SLATE, 'x', 0.1, STONE);
      const a0 = 1.3, b0 = 0.22, a1 = 1.88, b1 = 0.78;
      iso.stoneBox(a0, b0, a1, b1, 0, 34);
      iso.door('L', 1.48, b1, 0.2, 9, WOOD[1]);
      iso.poly([[1.47, b1, 22], [1.71, b1, 22], [1.71, b1, 28], [1.59, b1, 30], [1.47, b1, 28]], [40, 30, 34]);
      const [bx, by] = iso.P(1.59, b1, 24); iso.b.ellipse(bx - 2, by - 3, bx + 2, by + 1, C([220, 180, 70])); iso.b.set(bx, by - 1, C([150, 110, 40]));
      iso.window('R', 0.42, a1, 22, 0.14, 7);
      iso.pyramid(a0, b0, a1, b1, 34, 24, ROOF_SLATE, 0.05);
    },
    overlay: (iso, v) => {
      const [ax, ay] = iso.P(1.59, 0.5, v >= 1000 ? 76 : 58);
      iso.b.line(ax, ay - 6, ax, ay, C([230, 190, 80])); iso.b.line(ax - 2, ay - 4, ax + 2, ay - 4, C([230, 190, 80]));
    },
  },
  wizard: {
    top: 92,
    draw: (iso) => {
      iso.stoneBox(0.18, 0.18, 0.82, 0.82, 0, 4, [STONE[1], STONE[2], STONE[3], [80, 76, 84]]);
      iso.stoneBox(0.24, 0.24, 0.76, 0.76, 4, 42, [[176, 168, 190], [146, 138, 164], [114, 106, 134], [90, 82, 110]]);
      iso.door('L', 0.4, 0.76, 0.18, 8, [90, 60, 120]);
      iso.window('L', 0.45, 0.76, 20, 0.12, 6, true);
      iso.window('R', 0.42, 0.76, 30, 0.12, 6, true);
      // little balcony ring
      iso.box(0.2, 0.2, 0.8, 0.8, 34, 36, [130, 120, 150], [110, 100, 130], [90, 80, 110]);
      iso.pyramid(0.22, 0.22, 0.78, 0.78, 42, 36, ROOF_PURPLE, 0.1);
      // stars on roof
      for (const [u, z] of [[0.35, 50], [0.6, 60], [0.45, 66]] as const) iso.pt([u, 0.85, z], [255, 230, 120]);
      iso.sparkles.push(iso.P(0.5, 0.5, 80));
    },
    overlay: (iso) => {
      const [ax, ay] = iso.P(0.5, 0.5, 78);
      iso.b.set(ax, ay - 1, C([255, 240, 150])); iso.b.set(ax - 1, ay, C([255, 240, 150])); iso.b.set(ax + 1, ay, C([255, 240, 150]));
      iso.b.set(ax, ay + 1, C([255, 240, 150])); iso.b.set(ax, ay, C([255, 255, 230]));
    },
  },
  garden: {
    top: 20,
    draw: (iso) => {
      iso.box(0.1, 0.1, 0.9, 0.9, 0, 2, [104, 70, 46], WOOD[1], WOOD[2]);
      const r = rng(77);
      for (let u = 0.16; u < 0.86; u += 0.1)
        for (let v = 0.16; v < 0.86; v += 0.1) {
          const c = FLOWERS[Math.floor(r() * FLOWERS.length)];
          const p: P3 = [u + (r() - 0.5) * 0.04, v + (r() - 0.5) * 0.04, 3];
          iso.pt(p, LEAF[2], 0, 1);
          iso.pt(p, c);
          if (r() < 0.4) iso.pt(p, lighten(c, 30), 0, -1);
        }
    },
  },
  lantern: {
    top: 36,
    draw: (iso) => {
      // bench
      iso.ln([0.2, 0.55, 0], [0.2, 0.55, 3], WOOD[3]); iso.ln([0.6, 0.55, 0], [0.6, 0.55, 3], WOOD[3]);
      iso.box(0.15, 0.5, 0.65, 0.7, 3, 4, WOOD[0], WOOD[1], WOOD[2]);
      iso.box(0.15, 0.45, 0.65, 0.5, 4, 9, WOOD[1], WOOD[1], WOOD[2]);
      // lamp post
      iso.ln([0.75, 0.3, 0], [0.75, 0.3, 20], [60, 56, 64]);
      iso.box(0.7, 0.25, 0.8, 0.35, 20, 25, [60, 56, 64], GLASS[2], [220, 190, 110]);
      iso.box(0.68, 0.23, 0.82, 0.37, 25, 26, [80, 76, 84], [60, 56, 64], [50, 46, 54]);
      // flower pot
      iso.box(0.7, 0.68, 0.85, 0.83, 0, 4, [190, 100, 70], [170, 90, 60], [140, 70, 50]);
      iso.pt([0.77, 0.75, 6], FLOWERS[2]); iso.pt([0.77, 0.75, 6], LEAF[3], 1, 1);
    },
  },
  shrine: {
    top: 40,
    draw: (iso) => {
      iso.stoneBox(0.25, 0.25, 0.75, 0.75, 0, 4, [[150, 160, 140], [120, 132, 112], [96, 106, 90], [76, 84, 72]]);
      iso.stoneBox(0.38, 0.38, 0.62, 0.62, 4, 16, [[150, 160, 140], [120, 132, 112], [96, 106, 90], [76, 84, 72]]);
      iso.pyramid(0.34, 0.34, 0.66, 0.66, 16, 8, [[110, 170, 90], [80, 140, 70], [60, 110, 56], [44, 84, 44]], 0.05);
      // moss & mushrooms
      for (const [u, v] of [[0.2, 0.8], [0.8, 0.85], [0.15, 0.4]] as const) {
        iso.pt([u, v, 2], [220, 60, 60]); iso.pt([u, v, 2], [220, 60, 60], 1, 0); iso.pt([u, v, 2], [250, 240, 230], 0, 1);
      }
      iso.sparkles.push(iso.P(0.5, 0.62, 10));
    },
    overlay: (iso) => {
      const [cx, cy] = iso.P(0.5, 0.62, 10);
      iso.b.set(cx, cy - 1, C(MAGIC[0])); iso.b.set(cx, cy, C(MAGIC[2])); iso.b.set(cx - 1, cy, C(MAGIC[1])); iso.b.set(cx + 1, cy, C(MAGIC[1])); iso.b.set(cx, cy + 1, C(MAGIC[0]));
    },
  },
  veg: {
    top: 30,
    draw: (iso, v) => {
      if (v === 99) {
        iso.poly([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]], PAL.SOIL[1]);
        for (let x = 0.15; x < 1.95; x += 0.25) for (let y = 0.15; y < 1.95; y += 0.25) { iso.pt([x, y, 1], PAL.CABB[1]); iso.pt([x, y, 1], PAL.CABB[2], -1, 0); }
      }
      fence(iso, [0.05, 0.05], [2, 0.05]);
      fence(iso, [0.05, 0.05], [0.05, 1.95]);
      // tool shed
      iso.box(0.12, 0.12, 0.52, 0.5, 0, 9, null, WOOD[1], WOOD[2]);
      for (let z = 2; z < 9; z += 3) iso.ln([0.12, 0.5, z], [0.52, 0.5, z], WOOD[2]);
      iso.door('L', 0.24, 0.5, 0.14, 6, WOOD[3]);
      iso.gableRoof(0.12, 0.12, 0.52, 0.5, 9, 15, ROOF_RED, 'x', 0.06, [WOOD[1], WOOD[2]]);
      // wheelbarrow full of cabbages
      iso.box(1.3, 0.3, 1.6, 0.5, 2, 5, PAL.CABB[1], WOOD[1], WOOD[2]);
      iso.pt([1.4, 0.4, 6], PAL.CABB[2]); iso.pt([1.5, 0.4, 6], PAL.CABB[0]);
      const [wx, wy] = iso.P(1.6, 0.5, 1); iso.b.ellipse(wx - 1, wy - 1, wx + 1, wy + 1, C(WOOD[3]));
      fence(iso, [0.05, 1.95], [2, 1.95]);
      fence(iso, [1.95, 0.05], [1.95, 1.95]);
    },
  },
  fishing: {
    top: 40,
    draw: (iso) => {
      // stilts & deck
      for (const [x, y] of [[0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]] as const) iso.ln([x, y, 0], [x, y, 4], WOOD[3]);
      iso.box(0.1, 0.1, 0.9, 0.9, 3, 5, WOOD[0], WOOD[1], WOOD[2]);
      for (let u = 0.2; u < 0.9; u += 0.15) iso.ln([u, 0.1, 5], [u, 0.9, 5], WOOD[1]);
      // hut
      iso.box(0.15, 0.15, 0.62, 0.6, 5, 15, null, [120, 150, 170], [96, 120, 140]);
      for (let z = 7; z < 15; z += 3) { iso.ln([0.15, 0.6, z], [0.62, 0.6, z], [96, 120, 140]); iso.ln([0.62, 0.15, z], [0.62, 0.6, z], [76, 98, 116]); }
      iso.door('L', 0.25, 0.6, 0.14, 7, WOOD[3]);
      iso.gableRoof(0.15, 0.15, 0.62, 0.6, 15, 22, ROOF_BLUE, 'y', 0.07, [[120, 150, 170], [96, 120, 140]]);
      // drying net & fish
      iso.ln([0.72, 0.2, 5], [0.72, 0.2, 14], WOOD[2]); iso.ln([0.85, 0.6, 5], [0.85, 0.6, 14], WOOD[2]);
      iso.ln([0.72, 0.2, 13], [0.85, 0.6, 13], [200, 190, 160]);
      for (let k = 0; k < 4; k++) { const f = k / 4 + 0.1; iso.ln([0.72 + 0.13 * f, 0.2 + 0.4 * f, 13], [0.72 + 0.13 * f, 0.2 + 0.4 * f, 8], [200, 190, 160]); }
      iso.pt([0.78, 0.4, 10], [150, 180, 200]); iso.pt([0.78, 0.4, 9], [150, 180, 200]);
      iso.box(0.68, 0.7, 0.82, 0.84, 5, 8, WOOD[0], WOOD[1], WOOD[2]);
    },
  },
  bakery: {
    top: 52,
    draw: (iso) => {
      iso.stoneBox(0.12, 0.15, 0.88, 0.85, 0, 4);
      iso.box(0.12, 0.15, 0.88, 0.85, 4, 16, null, [214, 150, 110], [180, 120, 88]);
      for (let z = 6; z < 16; z += 2) { iso.ln([0.12, 0.85, z], [0.88, 0.85, z], [190, 128, 94]); iso.ln([0.88, 0.15, z], [0.88, 0.85, z], [156, 100, 74]); }
      iso.door('L', 0.22, 0.85, 0.2, 9, WOOD[1]);
      iso.window('L', 0.56, 0.85, 7, 0.2, 5, true);
      iso.window('R', 0.4, 0.88, 7, 0.17, 5);
      // bread sign
      iso.ln([0.5, 0.86, 14], [0.5, 0.95, 14], WOOD[3]);
      iso.box(0.44, 0.95, 0.56, 0.97, 9, 13, null, WOOD[0], WOOD[1]);
      iso.pt([0.5, 0.97, 11], [206, 140, 66]); iso.pt([0.5, 0.97, 11], [206, 140, 66], 1, 0);
      // big oven chimney
      iso.stoneBox(0.62, 0.22, 0.82, 0.42, 16, 34, [[200, 120, 100], [176, 100, 84], [140, 76, 66], [110, 60, 54]]);
      iso.gableRoof(0.12, 0.15, 0.88, 0.85, 16, 26, ROOF_RED, 'x');
      iso.stoneBox(0.62, 0.22, 0.82, 0.42, 24, 35, [[200, 120, 100], [176, 100, 84], [140, 76, 66], [110, 60, 54]]);
      iso.smoke.push(iso.P(0.72, 0.32, 36));
    },
  },
  sawmill: {
    top: 40,
    draw: (iso) => {
      // open shed
      for (const [x, y] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.62], [0.88, 0.62]] as const) iso.ln([x, y, 0], [x, y, 12], WOOD[2]);
      iso.gableRoof(0.1, 0.1, 0.9, 0.64, 12, 20, ROOF_RED, 'x', 0.06, [WOOD[1], WOOD[2]]);
      // saw bench with log
      iso.box(0.2, 0.3, 0.8, 0.45, 0, 4, WOOD[1], WOOD[1], WOOD[2]);
      iso.box(0.15, 0.32, 0.85, 0.43, 4, 7, WOOD[0], WOOD[1], WOOD[2]);
      const [sx, sy] = iso.P(0.5, 0.38, 9);
      iso.b.ellipse(sx - 3, sy - 3, sx + 3, sy + 3, C(STONE[1])); iso.b.set(sx, sy, C(STONE[3])); iso.b.set(sx - 1, sy - 2, C(STONE[0]));
      // plank stack
      for (let z = 0; z < 8; z += 2) iso.box(0.25, 0.7, 0.85, 0.9, z, z + 2, WOOD[0], [196, 150, 96], [170, 126, 80]);
      // log
      iso.box(0.05, 0.72, 0.2, 0.95, 0, 4, [220, 180, 120], WOOD[1], WOOD[2]);
    },
  },
  pasture: {
    top: 30,
    draw: (iso, v) => {
      if (v === 99) iso.poly([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]], PAL.GRASS[3]);
      fence(iso, [0.05, 0.05], [2, 0.05]);
      fence(iso, [0.05, 0.05], [0.05, 1.95]);
      // little shelter
      for (const [x, y] of [[0.12, 0.12], [0.6, 0.12], [0.12, 0.5]] as const) iso.ln([x, y, 0], [x, y, 9], WOOD[2]);
      iso.box(0.12, 0.12, 0.6, 0.5, 0, 9, null, WOOD[1], WOOD[2]);
      iso.poly([[0.2, 0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 7], [0.2, 0.5, 7]], [60, 40, 30]);
      iso.gableRoof(0.12, 0.12, 0.6, 0.5, 9, 15, THATCH, 'y', 0.06, [WOOD[1], WOOD[2]]);
      // water trough
      iso.box(1.3, 0.2, 1.75, 0.35, 0, 3, PAL.WATER[2], WOOD[1], WOOD[2]);
      fence(iso, [0.05, 1.95], [2, 1.95]);
      fence(iso, [1.95, 0.05], [1.95, 1.95]);
    },
  },
  weaver: {
    top: 50,
    draw: (iso, v) => {
      iso.house(0.15, 0.15, 0.85, 0.82, { roof: ROOF_PURPLE, ridge: 'y', chimney: false });
      // cloth drying line
      iso.ln([0.9, 0.2, 0], [0.9, 0.2, 13], WOOD[2]); iso.ln([0.95, 0.85, 0], [0.95, 0.85, 13], WOOD[2]);
      const cols: RGB[] = [[200, 80, 90], [90, 120, 190], [230, 190, 80]];
      for (let k = 0; k < 3; k++) {
        const y = 0.28 + k * 0.18;
        iso.poly([[0.91, y, 12], [0.91, y + 0.14, 12], [0.91, y + 0.14, 6], [0.91, y, 7]], cols[k]);
      }
      // wool bales
      iso.box(0.05, 0.86, 0.3, 0.99, 0, 4, [240, 238, 230], [220, 216, 206], [196, 190, 180]);
    },
  },
  tavern: {
    top: 64,
    draw: (iso) => {
      iso.stoneBox(0.1, 0.12, 1.9, 0.88, 0, 4);
      iso.timberWalls(0.1, 0.12, 1.9, 0.88, 4, 28, 2);
      iso.door('L', 0.3, 0.88, 0.26, 10, WOOD[1]);
      for (const x of [0.75, 1.15, 1.55]) iso.window('L', x, 0.88, 7, 0.2, 5, true);
      for (const x of [0.3, 0.75, 1.15, 1.55]) iso.window('L', x, 0.88, 18, 0.17, 5, false, true);
      iso.window('R', 0.4, 1.9, 7, 0.17, 5, true);
      // hanging sign
      iso.ln([0.2, 0.89, 22], [0.2, 1.05, 22], WOOD[3]);
      iso.box(0.12, 1.05, 0.28, 1.07, 14, 21, null, WOOD[0], WOOD[1]);
      iso.pt([0.2, 1.07, 18], [250, 246, 230]); iso.pt([0.2, 1.07, 17], WOOD[1]); iso.pt([0.2, 1.07, 16], WOOD[1]);
      // barrels
      for (const x of [1.65, 1.8]) iso.box(x, 0.92, x + 0.12, 1.04, 0, 5, WOOD[0], WOOD[1], WOOD[2]);
      iso.stoneBox(1.5, 0.25, 1.68, 0.43, 28, 46);
      iso.gableRoof(0.1, 0.12, 1.9, 0.88, 28, 40, ROOF_BLUE, 'x');
      iso.stoneBox(1.5, 0.25, 1.68, 0.43, 38, 47);
      iso.smoke.push(iso.P(1.59, 0.34, 48));
    },
  },
  fountain: {
    top: 34,
    draw: (iso) => {
      iso.stoneBox(0.15, 0.15, 0.85, 0.85, 0, 5);
      iso.poly([[0.22, 0.22, 5], [0.78, 0.22, 5], [0.78, 0.78, 5], [0.22, 0.78, 5]], PAL.WATER[2]);
      iso.pt([0.35, 0.6, 5], PAL.WATER[4]); iso.pt([0.6, 0.35, 5], PAL.WATER[4]);
      iso.stoneBox(0.42, 0.42, 0.58, 0.58, 5, 14);
      iso.box(0.36, 0.36, 0.64, 0.64, 14, 16, STONE[0], STONE[1], STONE[2]);
      iso.sparkles.push(iso.P(0.5, 0.5, 18));
    },
    overlay: (iso) => {
      const [x, y] = iso.P(0.5, 0.5, 19);
      for (const [dx, dy] of [[0, 0], [0, -1], [-1, 1], [1, 1], [-2, 3], [2, 3]] as const) iso.b.set(x + dx, y + dy, C(PAL.WATER[5]));
      iso.b.set(x - 3, y + 6, C(PAL.WATER[4])); iso.b.set(x + 3, y + 6, C(PAL.WATER[4]));
    },
  },
  grandhall: {
    top: 92,
    draw: (iso, code) => {
      if (code < 20) { hall(iso, code < 10 ? 1 : 2); return; }
      iso.stoneBox(0.1, 0.1, 1.9, 1.9, 0, 6);
      // steps
      iso.box(0.7, 1.9, 1.3, 2.05, 0, 2, STONE[0], STONE[1], STONE[2]);
      iso.box(0.75, 1.9, 1.25, 1.98, 2, 4, STONE[0], STONE[1], STONE[2]);
      iso.stoneBox(0.15, 0.15, 1.85, 1.85, 6, 30, [[214, 206, 186], [186, 178, 160], [150, 142, 128], [116, 110, 104]]);
      iso.poly([[0.82, 1.85, 6], [1.18, 1.85, 6], [1.18, 1.85, 18], [1.0, 1.85, 22], [0.82, 1.85, 18]], WOOD[2]);
      iso.ln([1.0, 1.85, 6], [1.0, 1.85, 21], WOOD[3]);
      for (const x of [0.3, 0.55, 1.3, 1.55]) {
        iso.poly([[x, 1.85, 12], [x + 0.14, 1.85, 12], [x + 0.14, 1.85, 22], [x + 0.07, 1.85, 25], [x, 1.85, 22]], TIMBER[1]);
        iso.poly([[x + 0.03, 1.85, 13], [x + 0.11, 1.85, 13], [x + 0.11, 1.85, 22], [x + 0.03, 1.85, 22]], GLASS[2]);
      }
      for (const y of [0.35, 0.75, 1.15, 1.55]) iso.window('R', y, 1.85, 12, 0.14, 9, true);
      // banners
      for (const x of [0.65, 1.25]) {
        iso.poly([[x, 1.86, 28], [x + 0.12, 1.86, 28], [x + 0.12, 1.86, 19], [x + 0.06, 1.86, 17], [x, 1.86, 19]], [176, 40, 52]);
        iso.ln([x + 0.06, 1.86, 26], [x + 0.06, 1.86, 21], GOLD[2]);
      }
      iso.gableRoof(0.15, 0.15, 1.85, 1.85, 30, 58, ROOF_SLATE, 'y', 0.12, [[214, 206, 186], [186, 178, 160]]);
      // little bell tower on the ridge
      iso.stoneBox(0.9, 0.2, 1.1, 0.4, 50, 66);
      iso.pyramid(0.9, 0.2, 1.1, 0.4, 66, 12, ROOF_BLUE, 0.03);
    },
    overlay: (iso, code) => {
      const [x, y] = iso.P(1.0, 0.3, code < 10 ? 57 : code < 20 ? 69 : 78);
      iso.b.line(x, y - 8, x, y, C(WOOD[3]));
      iso.b.rect(x + 1, y - 8, x + 5, y - 5, C([60, 90, 180]));
      iso.b.set(x + 3, y - 7, C(GOLD[2]));
    },
  },
  library: {
    top: 62,
    draw: (iso) => {
      iso.stoneBox(0.1, 0.12, 1.9, 0.88, 0, 26, [[206, 196, 176], [178, 168, 150], [146, 136, 122], [112, 104, 96]]);
      for (const x of [0.25, 0.55, 1.25, 1.55]) {
        iso.poly([[x, 0.88, 6], [x + 0.16, 0.88, 6], [x + 0.16, 0.88, 17], [x + 0.08, 0.88, 20], [x, 0.88, 17]], TIMBER[1]);
        iso.poly([[x + 0.03, 0.88, 7], [x + 0.13, 0.88, 7], [x + 0.13, 0.88, 17], [x + 0.03, 0.88, 17]], GLASS[2]);
        iso.ln([x + 0.03, 0.88, 12], [x + 0.13, 0.88, 12], TIMBER[1]);
      }
      iso.door('L', 0.88, 0.88, 0.24, 12, [70, 90, 140]);
      iso.window('R', 0.35, 1.9, 8, 0.16, 9, true);
      // book sign
      iso.box(0.95, 0.89, 1.05, 0.91, 16, 20, null, [170, 60, 60], [140, 40, 40]);
      iso.gableRoof(0.1, 0.12, 1.9, 0.88, 26, 38, ROOF_BLUE, 'x', 0.1, [[206, 196, 176], [178, 168, 150]]);
      // dome
      const [cx, cy] = iso.P(1.0, 0.5, 42);
      iso.b.ellipse(cx - 7, cy - 7, cx + 7, cy + 3, C(ROOF_BLUE[2]));
      iso.b.ellipse(cx - 7, cy - 7, cx + 3, cy + 1, C(ROOF_BLUE[1]));
      iso.b.ellipse(cx - 5, cy - 6, cx - 1, cy - 3, C(ROOF_BLUE[0]));
      iso.b.line(cx, cy - 11, cx, cy - 7, C(GOLD[1]));
    },
  },
  alchemist: {
    top: 62,
    draw: (iso) => {
      iso.stoneBox(0.15, 0.15, 0.85, 0.85, 0, 18, [[150, 160, 140], [120, 132, 112], [96, 106, 90], [76, 84, 72]]);
      iso.door('L', 0.25, 0.85, 0.18, 9, [80, 50, 100]);
      iso.window('L', 0.58, 0.85, 7, 0.16, 6, true);
      iso.window('R', 0.4, 0.85, 7, 0.16, 6, true);
      // crooked upper floor
      iso.box(0.22, 0.22, 0.78, 0.78, 18, 30, null, [120, 90, 140], [96, 70, 116]);
      iso.window('L', 0.4, 0.78, 21, 0.16, 6, true);
      iso.stoneBox(0.6, 0.28, 0.74, 0.42, 30, 50);
      iso.pyramid(0.2, 0.2, 0.8, 0.8, 30, 22, [[110, 170, 90], [80, 140, 70], [60, 110, 56], [44, 84, 44]], 0.1);
      iso.stoneBox(0.6, 0.28, 0.74, 0.42, 44, 52);
      // cauldron outside
      const [x, y] = iso.P(0.95, 0.6, 3);
      iso.b.ellipse(x - 3, y - 2, x + 3, y + 2, C([50, 46, 54]));
      iso.b.ellipse(x - 2, y - 2, x + 2, y, C([120, 220, 120]));
      iso.sparkles.push(iso.P(0.67, 0.35, 56));
      iso.sparkles.push([x, y - 3]);
    },
  },
  bank: {
    top: 62,
    draw: (iso) => {
      const M: RGB[] = [[248, 242, 228], [226, 218, 200], [190, 180, 164], [150, 142, 132]];
      iso.box(0.04, 0.08, 1.96, 0.98, 0, 3, M[0], M[1], M[2]);
      iso.stoneBox(0.14, 0.14, 1.86, 0.76, 3, 27, M);
      // dark hall behind the columns, with the big door
      iso.poly([[0.2, 0.76, 4], [1.8, 0.76, 4], [1.8, 0.76, 23], [0.2, 0.76, 23]], [120, 104, 104]);
      iso.poly([[0.86, 0.76, 4], [1.14, 0.76, 4], [1.14, 0.76, 17], [0.86, 0.76, 17]], [58, 84, 74]); iso.ln([1, 0.76, 4], [1, 0.76, 17], GOLD[1]);
      for (const x of [0.4, 1.46]) iso.window('L', x, 0.76, 9, 0.14, 9, true);
      iso.window('R', 0.36, 1.86, 9, 0.16, 9, true);
      for (const x of [0.2, 0.56, 1.24, 1.62]) { iso.box(x, 0.84, x + 0.12, 0.95, 3, 24, M[0], M[0], M[2]); iso.box(x - 0.02, 0.82, x + 0.14, 0.97, 22, 24, M[0], M[0], M[2]); }
      iso.box(0.08, 0.1, 1.92, 0.98, 24, 28, M[0], M[1], M[2]);
      iso.gableRoof(0.08, 0.1, 1.92, 0.98, 28, 40, [[116, 186, 160], [82, 150, 128], [58, 116, 102], [42, 84, 78]], 'x', 0.04, [M[1], M[2]]);
      // a gold coin over the door
      const [x, y] = iso.P(1, 0.98, 30);
      iso.b.ellipse(x - 6, y - 7, x + 6, y + 5, C(GOLD[0])); iso.b.ellipse(x - 5, y - 6, x + 5, y + 4, C(GOLD[2])); iso.b.ellipse(x - 3, y - 4, x + 3, y + 2, C(GOLD[1])); iso.b.line(x - 3, y - 4, x - 1, y - 5, C(GOLD[3])); iso.b.line(x, y - 3, x, y + 1, C(GOLD[3]));
      iso.sparkles.push([x + 3, y - 5]);
    },
  },
  guild: {
    top: 84,
    draw: (iso) => {
      const W: RGB[] = [[214, 186, 146], [190, 158, 118], [152, 122, 92], [112, 88, 70]];
      iso.poly([[0.02, 0.02, 0], [1.98, 0.02, 0], [1.98, 1.98, 0], [0.02, 1.98, 0]], PAL.COB[2]);
      for (const [x, y] of [[0.3, 1.7], [0.7, 1.5], [1.3, 1.75], [1.7, 1.45]] as const) iso.ln([x, y, 0], [x + 0.14, y, 0], PAL.COB[1]);
      iso.stoneBox(0.12, 0.14, 1.36, 1.2, 0, 12); iso.box(0.12, 0.14, 1.36, 1.2, 12, 30, null, PLASTER[0], PLASTER[1]);
      for (const x of [0.12, 0.42, 0.74, 1.05]) iso.box(x, 1.19, x + 0.05, 1.21, 12, 30, null, TIMBER[0], TIMBER[1]);
      iso.ln([0.12, 1.2, 21], [1.36, 1.2, 21], TIMBER[0]); iso.ln([1.36, 0.14, 21], [1.36, 1.2, 21], TIMBER[1]);
      iso.door('L', 0.5, 1.2, 0.26, 13, [58, 96, 92]); for (const x of [0.2, 1.02]) { iso.window('L', x, 1.2, 4, 0.15, 6, true); iso.window('L', x, 1.2, 22, 0.15, 6, true); } iso.window('L', 0.56, 1.2, 22, 0.15, 6, true); iso.window('R', 0.4, 1.36, 14, 0.18, 7, true);
      iso.gableRoof(0.12, 0.14, 1.36, 1.2, 30, 50, [[110, 176, 168], [76, 142, 138], [54, 110, 112], [40, 80, 86]], 'x', 0.1, [PLASTER[0], PLASTER[1]]);
      // the lookout with a telescope
      iso.stoneBox(1.36, 0.5, 1.82, 0.96, 0, 46, W); iso.window('L', 1.52, 0.96, 28, 0.14, 7, true); iso.window('R', 0.66, 1.82, 14, 0.14, 7, true);
      iso.box(1.3, 0.44, 1.88, 1.02, 46, 48, WOOD[0], WOOD[1], WOOD[2]); iso.merlons(1.32, 0.46, 1.86, 1.0, 48, W);
      const [x, y] = iso.P(1.6, 0.72, 52); iso.b.line(x, y, x, y - 5, C(WOOD[3])); iso.b.line(x - 4, y - 5, x + 8, y - 12, C(GOLD[1])); iso.b.line(x - 4, y - 6, x + 8, y - 13, C(GOLD[2])); iso.b.line(x - 4, y - 4, x + 8, y - 11, C(GOLD[0])); iso.b.rect(x + 8, y - 14, x + 9, y - 10, C(GOLD[3]));
      // a big compass over the door, bags and a flag
      const [cx, cy] = iso.P(0.63, 1.2, 37); iso.b.ellipse(cx - 6, cy - 6, cx + 6, cy + 6, C(GOLD[0])); iso.b.ellipse(cx - 5, cy - 5, cx + 5, cy + 5, C([250, 244, 226])); iso.b.line(cx - 2, cy + 3, cx + 2, cy - 3, C([206, 66, 60])); iso.b.line(cx - 2, cy + 3, cx, cy, C([70, 90, 140])); iso.b.line(cx - 1, cy + 3, cx + 3, cy - 3, C([206, 66, 60]));
      for (const [u, v, c] of [[1.5, 1.3, [150, 100, 60]], [1.68, 1.42, [90, 120, 150]], [0.24, 1.5, [170, 80, 70]]] as [number, number, RGB][]) { iso.box(u, v, u + 0.18, v + 0.16, 0, 6, [c[0] + 30, c[1] + 30, c[2] + 30], c, [c[0] - 26, c[1] - 26, c[2] - 26]); iso.ln([u, v + 0.16, 3], [u + 0.18, v + 0.16, 3], GOLD[2]); }
      const [fx, fy] = iso.P(0.2, 0.6, 48); iso.b.line(fx, fy - 16, fx, fy, C(WOOD[3])); iso.b.poly([[fx + 1, fy - 16], [fx + 11, fy - 13], [fx + 1, fy - 9]], C([222, 110, 60]));
    },
  },
  lily: {
    top: 40,
    draw: (iso) => {
      iso.poly([[0.02, 0.02, 0], [0.98, 0.02, 0], [0.98, 0.98, 0], [0.02, 0.98, 0]], STONE[1]); const [x, y] = iso.P(0.5, 0.5, 1);
      iso.b.ellipse(x - 13, y - 6, x + 13, y + 6, C(PAL.WATER[1])); iso.b.ellipse(x - 12, y - 5, x + 10, y + 4, C(PAL.WATER[2])); iso.b.ellipse(x - 11, y - 5, x + 9, y + 4, C(LEAF[2])); iso.b.ellipse(x - 10, y - 5, x + 7, y + 2, C(LEAF[4])); iso.b.line(x - 1, y - 1, x + 8, y + 1, C(LEAF[2]));
      for (const [a, h, c] of [[-9, 10, [236, 150, 190]], [9, 10, [220, 124, 172]], [-5, 15, [246, 178, 208]], [5, 15, [236, 150, 190]], [0, 18, [252, 210, 226]]] as [number, number, RGB][]) iso.b.poly([[x - 3 + a * 0.2, y - 2], [x + a - 2, y - h + 3], [x + a, y - h - 2], [x + a + 2, y - h + 3], [x + 3 + a * 0.2, y - 2]], C(c));
      iso.b.rect(x - 1, y - 9, x + 1, y - 6, C(GOLD[3])); for (const [a, b2] of [[9, 4], [-10, 5]]) { iso.b.rect(x + a, y + b2 - 2, x + a + 2, y + b2, C([90, 170, 70])); iso.b.set(x + a, y + b2 - 3, C([240, 240, 220])); iso.b.set(x + a + 2, y + b2 - 3, C([240, 240, 220])); }
      iso.sparkles.push([x, y - 12]);
    },
  },
  ember: {
    top: 48,
    draw: (iso) => {
      const K: RGB[] = [[120, 112, 128], [92, 84, 102], [66, 60, 78], [48, 42, 60]]; iso.stoneBox(0.18, 0.18, 0.82, 0.82, 0, 6, K); iso.stoneBox(0.36, 0.36, 0.64, 0.64, 6, 12, K); const [x, y] = iso.P(0.5, 0.5, 12);
      iso.b.rect(x - 6, y - 19, x + 6, y, C(GOLD[0])); iso.b.rect(x - 6, y - 19, x - 5, y, C(GOLD[2])); iso.b.rect(x - 4, y - 17, x + 4, y - 2, C([255, 190, 96])); iso.b.rect(x - 2, y - 15, x + 2, y - 3, C([255, 236, 170])); iso.b.poly([[x, y - 14], [x + 3, y - 6], [x, y - 3], [x - 3, y - 6]], C([255, 130, 50])); iso.b.poly([[x, y - 9], [x + 1, y - 5], [x, y - 4], [x - 1, y - 5]], C([255, 246, 200]));
      iso.b.line(x, y - 17, x, y - 15, C(GOLD[0])); iso.b.poly([[x - 8, y - 19], [x, y - 25], [x + 8, y - 19]], C(GOLD[1])); iso.b.line(x - 8, y - 19, x, y - 25, C(GOLD[3])); iso.b.ellipse(x - 2, y - 29, x + 2, y - 25, C(GOLD[2])); iso.b.set(x, y - 27, C([60, 50, 60])); iso.b.rect(x - 7, y, x + 7, y + 1, C(GOLD[1]));
      iso.sparkles.push([x, y - 20], [x, y - 8]);
    },
  },
  shell: {
    top: 40,
    draw: (iso) => {
      iso.stoneBox(0.14, 0.14, 0.86, 0.86, 0, 4, [[250, 236, 200], [232, 212, 168], [200, 178, 136], [166, 146, 112]]); const [x, y] = iso.P(0.5, 0.5, 4), A: RGB[] = [[255, 226, 226], [246, 176, 186], [222, 130, 152], [178, 92, 122]];
      iso.b.ellipse(x - 12, y - 17, x + 9, y + 2, C(A[2])); iso.b.ellipse(x - 12, y - 17, x + 6, y, C(A[1])); iso.b.ellipse(x - 10, y - 16, x - 1, y - 7, C(A[0])); iso.b.poly([[x + 4, y - 15], [x + 13, y - 22], [x + 9, y - 9]], C(A[1])); iso.b.line(x + 5, y - 14, x + 12, y - 21, C(A[0])); iso.b.line(x + 9, y - 17, x + 9, y - 12, C(A[3])); for (const d of [-7, -2, 3]) iso.b.line(x + d, y - 16 + Math.abs(d + 2) / 2, x + d - 2, y - 1, C(A[3]));
      iso.b.ellipse(x - 3, y - 6, x + 9, y + 2, C([120, 60, 92])); iso.b.ellipse(x - 1, y - 4, x + 7, y + 1, C([255, 236, 220])); for (const [a, b2] of [[-12, 3], [12, 2]]) iso.b.rect(x + a, y + b2, x + a + 1, y + b2 + 1, C([255, 255, 255]));
      iso.sparkles.push([x + 13, y - 22]);
    },
  },
  phoenix: {
    top: 50,
    draw: (iso) => {
      iso.stoneBox(0.24, 0.24, 0.76, 0.76, 0, 9, [[132, 108, 108], [104, 82, 86], [78, 60, 68], [56, 42, 52]]); const [x, y] = iso.P(0.5, 0.5, 10);
      iso.b.ellipse(x - 12, y - 4, x + 12, y + 5, C(THATCH[3])); iso.b.ellipse(x - 12, y - 5, x + 11, y + 3, C(THATCH[1])); for (let i = 0; i < 9; i++) iso.b.line(x - 12 + i * 3, y + 2, x - 10 + i * 3, y - 2, C(i % 2 ? THATCH[0] : THATCH[2])); iso.b.ellipse(x - 9, y - 5, x + 9, y, C([110, 62, 44]));
      // tail, wings, body
      for (const [a, h, c] of [[-10, 9, [214, 60, 50]], [-7, 14, [240, 110, 50]], [-3, 11, [255, 170, 70]]] as [number, number, RGB][]) iso.b.poly([[x - 2, y - 4], [x + a - 2, y - h], [x + a, y - h - 5], [x + a + 2, y - h]], C(c));
      iso.b.ellipse(x - 4, y - 11, x + 6, y - 1, C([232, 90, 50])); iso.b.ellipse(x - 3, y - 10, x + 3, y - 4, C([255, 150, 60])); iso.b.ellipse(x + 2, y - 17, x + 9, y - 10, C([240, 110, 50])); iso.b.set(x + 6, y - 14, C([40, 30, 40])); iso.b.poly([[x + 9, y - 14], [x + 13, y - 12], [x + 9, y - 12]], C(GOLD[2])); for (const [a, h] of [[3, 20], [5, 22], [7, 20]]) iso.b.line(x + 5, y - 17, x + a, y - h, C([255, 206, 90]));
      iso.sparkles.push([x - 7, y - 16], [x + 5, y - 20]);
    },
  },
  rose: {
    top: 50,
    draw: (iso) => {
      iso.stoneBox(0.2, 0.2, 0.8, 0.8, 0, 5, [[236, 246, 255], [196, 220, 240], [156, 188, 220], [120, 154, 192]]); const [x, y] = iso.P(0.5, 0.5, 5);
      iso.b.poly([[x - 9, y], [x - 11, y - 17], [x, y - 32], [x + 11, y - 17], [x + 9, y], [x, y + 3]], C([164, 212, 240])); iso.b.poly([[x - 9, y], [x - 11, y - 17], [x, y - 32], [x - 3, y - 15], [x - 2, y + 2]], C([206, 236, 252])); iso.b.poly([[x + 5, y + 1], [x + 6, y - 16], [x, y - 32], [x + 11, y - 17], [x + 9, y]], C([124, 180, 222]));
      iso.b.line(x, y - 12, x, y - 1, C([70, 150, 90])); iso.b.line(x, y - 5, x + 3, y - 7, C([90, 176, 104])); iso.b.line(x, y - 7, x - 3, y - 9, C([90, 176, 104])); iso.b.ellipse(x - 4, y - 20, x + 4, y - 12, C([198, 44, 78])); iso.b.ellipse(x - 4, y - 20, x + 2, y - 14, C([236, 84, 110])); iso.b.ellipse(x - 2, y - 19, x + 1, y - 16, C([255, 150, 164])); iso.b.line(x - 7, y - 16, x - 1, y - 27, C([255, 255, 255])); iso.b.line(x - 7, y - 4, x - 7, y - 11, C([246, 252, 255]));
      iso.sparkles.push([x, y - 28], [x + 7, y - 10]);
    },
  },
  owl: {
    top: 50,
    draw: (iso) => {
      // a pile of old books with the owl on top
      for (const [i, c] of ([[150, 60, 56], [62, 92, 130], [92, 122, 74], [180, 140, 70]] as RGB[]).entries()) { const o = (i % 2) * 0.05, z = i * 5; iso.box(0.2 + o, 0.22, 0.76 + o, 0.78, z, z + 5, [c[0] + 20, c[1] + 20, c[2] + 20], c, [240, 228, 196]); iso.ln([0.2 + o, 0.78, z + 1], [0.76 + o, 0.78, z + 1], GOLD[2]); }
      const [x, y] = iso.P(0.5, 0.5, 21); iso.b.ellipse(x - 8, y - 19, x + 8, y + 2, C([124, 88, 60])); iso.b.ellipse(x - 7, y - 18, x + 4, y, C([152, 112, 76])); iso.b.ellipse(x - 4, y - 9, x + 4, y + 1, C([226, 206, 170])); for (const [a, b2] of [[-2, -6], [1, -6], [-1, -3], [2, -3]]) iso.b.set(x + a, y + b2, C([170, 130, 92]));
      iso.b.poly([[x - 8, y - 15], [x - 8, y - 23], [x - 3, y - 18]], C([124, 88, 60])); iso.b.poly([[x + 8, y - 15], [x + 8, y - 23], [x + 3, y - 18]], C([104, 72, 50])); for (const a of [-4, 4]) { iso.b.ellipse(x + a - 3, y - 17, x + a + 3, y - 11, C([250, 226, 140])); iso.b.rect(x + a - 1, y - 15, x + a, y - 13, C([34, 26, 34])); iso.b.set(x + a - 1, y - 15, C([255, 255, 255])); } iso.b.poly([[x - 1, y - 12], [x + 1, y - 12], [x, y - 9]], C([230, 150, 50])); iso.b.rect(x - 4, y + 1, x - 2, y + 2, C([230, 150, 50])); iso.b.rect(x + 2, y + 1, x + 4, y + 2, C([230, 150, 50]));
    },
  },
  cloudspring: {
    top: 60,
    draw: (iso) => {
      const [gx, gy] = iso.P(0.5, 0.5, 1); iso.b.ellipse(gx - 13, gy - 6, gx + 13, gy + 6, C(STONE[1])); iso.b.ellipse(gx - 11, gy - 5, gx + 11, gy + 4, C(PAL.WATER[3])); iso.b.ellipse(gx - 6, gy - 2, gx + 6, gy + 2, C(PAL.WATER[4]));
      const [x, y] = iso.P(0.5, 0.5, 30); for (const d of [-3, -2, -1, 0, 1, 2, 3]) iso.b.line(x + d, y, x + d, gy + 1 - Math.abs(d), C(d % 2 ? [190, 232, 252] : [240, 250, 255]));
      iso.b.ellipse(x - 15, y - 6, x + 15, y + 5, C([206, 204, 236])); iso.b.ellipse(x - 11, y - 14, x + 2, y + 2, C([250, 250, 255])); iso.b.ellipse(x - 3, y - 11, x + 11, y + 2, C([244, 242, 255])); iso.b.ellipse(x - 15, y - 6, x + 14, y + 2, C([250, 250, 255])); iso.b.ellipse(x - 8, y - 12, x - 2, y - 7, C([255, 255, 255]));
      for (const [r, c] of [[17, [240, 120, 120]], [16, [250, 210, 110]], [15, [130, 210, 140]], [14, [120, 170, 240]]] as [number, RGB][]) for (let a = 200; a < 340; a += 3) iso.b.set(Math.round(x + Math.cos((a * Math.PI) / 180) * r), Math.round(y - 2 + Math.sin((a * Math.PI) / 180) * r), C(c));
      iso.sparkles.push([gx, gy], [x, y - 8]);
    },
  },
  dragonstone: {
    top: 44,
    draw: (iso) => {
      const [x, y] = iso.P(0.5, 0.5, 0); iso.b.ellipse(x - 14, y - 6, x + 14, y + 6, C(GOLD[0])); iso.b.poly([[x - 14, y], [x - 7, y - 10], [x, y - 15], [x + 8, y - 10], [x + 14, y], [x, y + 6]], C(GOLD[1])); iso.b.poly([[x - 12, y - 1], [x - 6, y - 10], [x, y - 15], [x + 1, y + 3]], C(GOLD[2]));
      for (let i = 0; i < 34; i++) { const a = Math.sin(i * 12.9) * 11, h = Math.abs(Math.sin(i * 7.3)) * (11 - Math.abs(a) * 0.7); iso.b.rect(x + Math.round(a), y - Math.round(h) + 1, x + Math.round(a) + 1, y - Math.round(h) + 1, C(i % 3 ? GOLD[3] : GOLD[0])); }
      // a small red dragon asleep on top
      const R: RGB[] = [[232, 112, 84], [200, 74, 64], [150, 48, 56]]; iso.b.ellipse(x - 8, y - 20, x + 5, y - 11, C(R[1])); iso.b.ellipse(x - 7, y - 20, x + 1, y - 14, C(R[0])); iso.b.ellipse(x + 3, y - 18, x + 11, y - 11, C(R[1])); iso.b.line(x + 9, y - 13, x + 12, y - 13, C(R[2])); iso.b.line(x + 6, y - 15, x + 8, y - 15, C([60, 30, 40])); iso.b.poly([[x + 4, y - 17], [x + 3, y - 22], [x + 7, y - 18]], C([250, 226, 180])); iso.b.poly([[x - 5, y - 18], [x - 8, y - 29], [x + 3, y - 18]], C(R[2])); iso.b.line(x - 8, y - 14, x - 13, y - 10, C(R[1])); iso.b.line(x - 13, y - 10, x - 11, y - 7, C(R[1]));
      iso.b.poly([[x - 9, y], [x - 7, y - 4], [x - 5, y]], C([90, 190, 240])); iso.b.poly([[x + 6, y + 1], [x + 8, y - 3], [x + 10, y + 1]], C([230, 100, 160])); iso.sparkles.push([x - 7, y - 4], [x + 5, y - 6]); iso.smoke.push([x + 13, y - 15]);
    },
  },
  starwell: {
    top: 60,
    draw: (iso) => {
      const S: RGB[] = [[196, 196, 222], [154, 154, 190], [114, 112, 154], [82, 78, 120]]; iso.stoneBox(0.14, 0.14, 0.86, 0.86, 0, 10, S); iso.poly([[0.24, 0.24, 10], [0.76, 0.24, 10], [0.76, 0.76, 10], [0.24, 0.76, 10]], [44, 32, 104]);
      for (const [a, b2] of [[0.34, 0.5], [0.5, 0.36], [0.62, 0.62], [0.46, 0.64], [0.6, 0.44]] as const) iso.pt([a, b2, 10], [250, 240, 200]); for (const [a, b2] of [[0.2, 0.86], [0.5, 0.86], [0.76, 0.86]] as const) iso.pt([a, b2, 5], PAL.MAGIC[0]);
      const [x, y] = iso.P(0.5, 0.5, 11); for (let i = 0; i < 30; i++) { const h = i * 1.05, w = 5 - i * 0.12; iso.b.set(Math.round(x + Math.sin(i * 0.75) * w), Math.round(y - h), C(i % 3 ? [180, 170, 250] : [255, 244, 190])); iso.b.set(Math.round(x - Math.sin(i * 0.75) * w), Math.round(y - h), C(i % 2 ? [130, 130, 230] : [230, 224, 255])); }
      const t = y - 34; iso.b.poly([[x, t - 8], [x + 2, t - 2], [x + 8, t - 2], [x + 3, t + 2], [x + 5, t + 8], [x, t + 4], [x - 5, t + 8], [x - 3, t + 2], [x - 8, t - 2], [x - 2, t - 2]], C(GOLD[2])); iso.b.poly([[x, t - 8], [x + 2, t - 2], [x, t + 1], [x - 2, t - 2]], C(GOLD[3]));
      iso.sparkles.push([x, t], [x + 4, y - 14], [x - 4, y - 22]);
    },
  },
  arch: {
    top: 52,
    draw: (iso) => {
      const M: RGB[] = [[250, 246, 236], [232, 226, 212], [192, 184, 172], [152, 144, 138]];
      iso.box(0, 0.3, 1, 0.7, 0, 2, M[1], M[2], M[3]);
      // two pillars with the road going through between them
      for (const x of [0.04, 0.7]) { iso.box(x, 0.38, x + 0.26, 0.62, 2, 26, M[0], M[1], M[2]); iso.box(x - 0.02, 0.36, x + 0.28, 0.64, 2, 5, M[0], M[0], M[2]); iso.ln([x + 0.07, 0.62, 7], [x + 0.07, 0.62, 23], M[2]); iso.ln([x + 0.18, 0.62, 7], [x + 0.18, 0.62, 23], M[2]); }
      iso.poly([[0.3, 0.62, 18], [0.36, 0.62, 23], [0.5, 0.62, 25], [0.64, 0.62, 23], [0.7, 0.62, 18], [0.7, 0.62, 27], [0.3, 0.62, 27]], M[1]);
      iso.box(0.02, 0.36, 0.98, 0.64, 26, 34, M[0], M[1], M[2]);
      iso.ln([0.02, 0.64, 26], [0.98, 0.64, 26], M[2]); iso.ln([0.12, 0.64, 30], [0.88, 0.64, 30], GOLD[2]); iso.box(-0.02, 0.32, 1.02, 0.68, 34, 36, M[0], M[1], M[2]);
      // laurel and a gold star on top
      const [x, y] = iso.P(0.5, 0.5, 37);
      iso.b.line(x - 5, y - 1, x - 3, y - 5, C(LEAF[3])); iso.b.line(x + 5, y - 1, x + 3, y - 5, C(LEAF[3])); iso.b.line(x - 4, y, x + 4, y, C(LEAF[2]));
      iso.b.poly([[x, y - 9], [x + 2, y - 5], [x + 4, y - 4], [x + 1, y - 2], [x, y], [x - 1, y - 2], [x - 4, y - 4], [x - 2, y - 5]], C(GOLD[2])); iso.b.set(x, y - 6, C(GOLD[3]));
    },
  },
  embassy: {
    top: 82,
    draw: (iso) => {
      const W: RGB[] = [[250, 238, 214], [234, 214, 180], [198, 174, 142], [156, 134, 112]];
      // garden with hedges and a path
      iso.poly([[0.02, 0.02, 0], [1.98, 0.02, 0], [1.98, 1.98, 0], [0.02, 1.98, 0]], PAL.GRASS[3]);
      iso.poly([[0.84, 1.3, 0], [1.16, 1.3, 0], [1.16, 1.98, 0], [0.84, 1.98, 0]], [222, 206, 170]);
      // wings, then the taller middle with its dome
      iso.box(0.14, 0.24, 1.86, 1.1, 0, 26, null, W[1], W[2]); iso.box(0.12, 0.22, 1.88, 1.12, 13, 15, null, W[0], W[1]);
      for (const x of [0.22, 0.46, 1.36, 1.6]) { iso.window('L', x, 1.1, 4, 0.14, 7, true, true); iso.window('L', x, 1.1, 17, 0.14, 6, true); }
      for (const y of [0.36, 0.72]) { iso.window('R', y, 1.86, 4, 0.15, 7, true); iso.window('R', y, 1.86, 17, 0.15, 6, true); }
      iso.pyramid(0.14, 0.24, 1.86, 1.1, 26, 14, ROOF_BLUE, 0.07);
      iso.box(0.7, 0.5, 1.3, 1.26, 0, 34, W[0], W[1], W[2]);
      for (const x of [0.72, 1.18]) iso.box(x, 1.24, x + 0.1, 1.34, 0, 28, W[0], [255, 250, 238], W[2]);
      iso.door('L', 0.9, 1.26, 0.2, 13, [96, 50, 70]); iso.window('L', 0.86, 1.26, 18, 0.28, 8, true);
      iso.box(0.66, 0.46, 1.34, 1.36, 28, 31, W[0], [255, 250, 238], W[2]);
      const [x, y] = iso.P(1, 0.88, 36);
      iso.b.ellipse(x - 13, y - 13, x + 13, y + 6, C(ROOF_BLUE[2])); iso.b.ellipse(x - 13, y - 13, x + 8, y + 4, C(ROOF_BLUE[1])); iso.b.ellipse(x - 10, y - 11, x - 2, y - 4, C(ROOF_BLUE[0]));
      iso.b.rect(x - 1, y - 18, x, y - 13, C(GOLD[2])); iso.b.line(x, y - 28, x, y - 18, C(WOOD[3])); iso.b.rect(x + 1, y - 28, x + 8, y - 24, C([200, 70, 80])); iso.b.line(x + 1, y - 26, x + 8, y - 26, C(GOLD[3]));
      // flags of three far countries
      ([[0.3, [90, 150, 110]], [1.7, [230, 180, 70]]] as [number, RGB][]).forEach(([u, c]) => { const [fx, fy] = iso.P(u, 1.5, 0); iso.b.line(fx, fy - 26, fx, fy, C(WOOD[3])); iso.b.rect(fx + 1, fy - 26, fx + 9, fy - 21, C(c)); iso.b.line(fx + 1, fy - 24, fx + 9, fy - 24, C([250, 246, 236])); });
      for (const [a, b2] of [[0.06, 0.78], [1.22, 1.94]] as const) { iso.box(a, 1.78, b2, 1.92, 0, 5, LEAF[4], LEAF[3], LEAF[2]); for (let u = a + 0.06, i = 0; u < b2 - 0.02; u += 0.12, i++) iso.pt([u, 1.92, 3], FLOWERS[i % FLOWERS.length]); }
    },
  },
  clocktower: {
    top: 92,
    draw: (iso) => {
      const W: RGB[] = [[226, 206, 176], [200, 172, 138], [164, 134, 106], [122, 98, 82]];
      iso.stoneBox(0.14, 0.14, 0.86, 0.86, 0, 8);
      iso.stoneBox(0.22, 0.22, 0.78, 0.78, 8, 40, W); iso.door('L', 0.4, 0.86, 0.2, 9, [80, 60, 90]);
      iso.window('L', 0.42, 0.78, 20, 0.15, 7, true); iso.window('R', 0.42, 0.78, 20, 0.15, 7, true);
      iso.box(0.16, 0.16, 0.84, 0.84, 40, 43, W[0], W[1], W[2]);
      iso.stoneBox(0.2, 0.2, 0.8, 0.8, 43, 60, W);
      // a clock on both sides
      for (const f of ['L', 'R'] as const) {
        const [x, y] = f === 'L' ? iso.P(0.5, 0.8, 52) : iso.P(0.8, 0.5, 52);
        iso.b.ellipse(x - 5, y - 6, x + 5, y + 6, C(GOLD[0])); iso.b.ellipse(x - 4, y - 5, x + 4, y + 5, C([252, 248, 234]));
        iso.b.line(x, y, x, y - 3, C([50, 40, 60])); iso.b.line(x, y, x + 2, y + 1, C([50, 40, 60]));
      }
      iso.box(0.14, 0.14, 0.86, 0.86, 60, 62, W[0], W[1], W[2]);
      iso.pyramid(0.18, 0.18, 0.82, 0.82, 62, 20, PAL.ROOF_GREEN, 0.06);
      const [x, y] = iso.P(0.5, 0.5, 82); iso.b.line(x, y - 5, x, y, C(GOLD[1])); iso.b.set(x, y - 6, C(GOLD[3]));
    },
  },
  skydock: {
    top: 112,
    draw: (iso) => {
      // a stone foot, a tall timber dock with stairs, and a ship tied up beside it
      iso.poly([[0.04, 0.04, 0], [1.96, 0.04, 0], [1.96, 1.96, 0], [0.04, 1.96, 0]], PAL.COB[2]);
      iso.stoneBox(0.14, 0.14, 1.0, 1.0, 0, 6);
      for (const [x, y] of [[0.2, 0.2], [0.86, 0.2], [0.2, 0.86], [0.86, 0.86]] as const) iso.box(x, y, x + 0.08, y + 0.08, 6, 44, WOOD[0], WOOD[1], WOOD[2]);
      iso.box(0.32, 0.32, 0.8, 0.8, 6, 24, null, PLASTER[1], PLASTER[2]); iso.door('L', 0.44, 0.8, 0.18, 9); iso.window('R', 0.46, 0.8, 11, 0.16, 6, true);
      iso.box(0.24, 0.24, 0.9, 0.9, 24, 26, WOOD[0], WOOD[1], WOOD[2]);
      iso.ln([0.24, 0.94, 6], [0.9, 0.94, 24], WOOD[3]); iso.ln([0.94, 0.9, 26], [0.94, 0.24, 43], WOOD[3]); iso.ln([0.24, 0.94, 43], [0.9, 0.94, 26], WOOD[3]);
      iso.box(0.12, 0.12, 1.7, 1.0, 44, 47, [198, 148, 94], WOOD[0], WOOD[1]);
      for (let u = 0.3; u < 1.7; u += 0.2) iso.ln([u, 0.12, 47], [u, 1.0, 47], WOOD[1]);
      fence(iso, [0.12, 0.12], [1.7, 0.12]);
      iso.box(1.56, 0.5, 1.64, 0.58, 0, 44, WOOD[0], WOOD[1], WOOD[2]);
      // the ship: hull, ropes and a striped balloon
      const [x, y] = iso.P(1.2, 1.36, 42);
      const HULL: RGB = [168, 92, 58];
      iso.b.poly([[x - 21, y - 5], [x + 21, y - 5], [x + 15, y + 6], [x - 13, y + 6]], C(HULL)); iso.b.poly([[x - 17, y + 1], [x + 18, y + 1], [x + 15, y + 6], [x - 13, y + 6]], C([124, 64, 46]));
      iso.b.line(x - 21, y - 5, x + 21, y - 5, C(GOLD[2])); for (const d of [-10, -2, 6]) iso.b.rect(x + d, y - 2, x + d + 2, y, C(GLASS[2]));
      for (const d of [-15, 0, 15]) iso.b.line(x + d, y - 5, x + Math.round(d * 0.8), y - 20, C(WOOD[3]));
      iso.b.ellipse(x - 27, y - 50, x + 27, y - 16, C([206, 86, 92])); iso.b.ellipse(x - 17, y - 50, x + 17, y - 16, C([244, 230, 204])); iso.b.ellipse(x - 7, y - 50, x + 7, y - 16, C([206, 86, 92]));
      iso.b.ellipse(x - 20, y - 46, x - 8, y - 38, C([255, 246, 228])); iso.b.line(x - 27, y - 32, x + 26, y - 32, C(GOLD[1])); iso.b.line(x - 22, y - 24, x + 22, y - 24, C([160, 62, 72]));
      iso.b.poly([[x - 26, y - 34], [x - 34, y - 42], [x - 34, y - 25]], C([90, 130, 180])); iso.b.line(x - 34, y - 42, x - 34, y - 25, C([66, 98, 144]));
      // crates below
      for (const [u, v] of [[1.3, 0.2], [1.5, 0.24], [0.2, 1.5]] as const) iso.box(u, v, u + 0.17, v + 0.17, 0, 6, WOOD[0], WOOD[1], WOOD[2]);
      iso.sparkles.push([x + 18, y - 4]);
    },
  },
  moongate: {
    top: 54,
    draw: (iso) => {
      const R: RGB[] = [[190, 190, 210], [150, 150, 178], [110, 110, 142], [78, 78, 110]];
      iso.stoneBox(0.14, 0.14, 0.86, 0.86, 0, 4, R);
      const [x, y] = iso.P(0.5, 0.5, 21);
      iso.b.ellipse(x - 14, y - 17, x + 14, y + 17, C(R[3])); iso.b.ellipse(x - 14, y - 17, x + 11, y + 15, C(R[1])); iso.b.ellipse(x - 13, y - 16, x + 2, y, C(R[0])); iso.b.ellipse(x - 12, y - 14, x + 11, y + 14, C(R[2]));
      // the night sky inside
      iso.b.ellipse(x - 10, y - 13, x + 10, y + 13, C([38, 32, 84])); iso.b.ellipse(x - 9, y - 1, x + 9, y + 12, C([70, 54, 134])); iso.b.ellipse(x - 6, y + 4, x + 7, y + 11, C([122, 84, 176]));
      iso.b.ellipse(x - 1, y - 9, x + 6, y - 2, C([255, 246, 200])); iso.b.ellipse(x + 1, y - 10, x + 8, y - 4, C([38, 32, 84]));
      for (const [a, b2] of [[-5, -7], [-7, -1], [4, 2], [-3, 3], [0, -11], [6, 6], [-5, 8]] as const) iso.b.set(x + a, y + b2, C([240, 236, 255]));
      // runes and moss
      for (const [a, b2] of [[-12, -4], [-12, 5], [12, -4], [12, 5], [0, -15]] as const) { iso.b.set(x + a, y + b2, C(PAL.MAGIC[0])); iso.b.set(x + a, y + b2 + 1, C(PAL.MAGIC[0])); }
      for (const [a, b2] of [[-10, 13], [-8, 15], [8, 15], [10, 12]] as const) iso.b.rect(x + a, y + b2, x + a + 2, y + b2 + 1, C(LEAF[3]));
      iso.sparkles.push([x - 5, y - 7], [x + 5, y + 5]);
    },
  },
  statue: {
    top: 50,
    draw: (iso) => {
      iso.stoneBox(0.2, 0.2, 0.8, 0.8, 0, 4);
      iso.stoneBox(0.32, 0.32, 0.68, 0.68, 4, 14);
      const BR: RGB[] = [[196, 150, 80], [160, 116, 60], [120, 84, 44]];
      const [x, y] = iso.P(0.5, 0.5, 14);
      // bronze hero with raised sword
      iso.b.rect(x - 2, y - 6, x + 1, y, C(BR[1]));
      iso.b.rect(x - 2, y - 6, x - 1, y, C(BR[0]));
      iso.b.rect(x - 3, y - 13, x + 2, y - 6, C(BR[1]));
      iso.b.rect(x - 3, y - 13, x - 1, y - 7, C(BR[0]));
      iso.b.rect(x - 1, y - 17, x + 1, y - 14, C(BR[0]));
      iso.b.line(x + 3, y - 12, x + 4, y - 15, C(BR[1]));
      iso.b.line(x + 4, y - 15, x + 4, y - 24, C([210, 210, 220]));
      iso.b.line(x + 2, y - 16, x + 6, y - 16, C(BR[2]));
      iso.b.rect(x - 5, y - 12, x - 4, y - 7, C(BR[2]));
    },
  },
  cattle: {
    top: 40,
    draw: (iso, v) => {
      if (v === 99) iso.poly([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]], PAL.GRASS[3]);
      fence(iso, [0.05, 0.05], [2, 0.05]);
      fence(iso, [0.05, 0.05], [0.05, 1.95]);
      redBarn(iso, 0.12, 0.12, 0.85, 0.7, 12, 22);
      // hay and a feeding trough
      iso.box(1.05, 0.15, 1.35, 0.35, 0, 5, THATCH[0], THATCH[1], THATCH[2]);
      iso.box(1.45, 0.18, 1.85, 0.32, 0, 3, PAL.WHEAT[2], WOOD[1], WOOD[2]);
      fence(iso, [0.05, 1.95], [2, 1.95]);
      fence(iso, [1.95, 0.05], [1.95, 1.95]);
    },
  },
  greenhouse: {
    top: 40,
    draw: (iso) => {
      const G: RGB[] = [[206, 236, 232], [150, 206, 204], [112, 170, 176], [226, 240, 236]];
      const F: RGB = [238, 240, 232];
      iso.stoneBox(0.1, 0.14, 0.9, 0.86, 0, 4);
      iso.box(0.1, 0.14, 0.9, 0.86, 4, 14, null, G[1], G[2]);
      // plants behind the glass
      const r = rng(31);
      for (let u = 0.16; u < 0.88; u += 0.07) { const h = 2 + r() * 5; iso.ln([u, 0.86, 5], [u, 0.86, 5 + h], LEAF[r() < 0.5 ? 2 : 3]); if (r() < 0.35) iso.pt([u, 0.86, 5 + h], [230, 80, 70]); }
      for (let u = 0.2; u < 0.84; u += 0.07) { const h = 2 + r() * 5; iso.ln([0.9, u, 5], [0.9, u, 5 + h], LEAF[r() < 0.5 ? 1 : 2]); }
      for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) iso.ln([u, 0.86, 4], [u, 0.86, 14], F);
      for (const u of [0.14, 0.38, 0.62, 0.86]) iso.ln([0.9, u, 4], [0.9, u, 14], [200, 206, 200]);
      // glass gable roof
      iso.poly([[0.9, 0.14, 14], [0.9, 0.86, 14], [0.9, 0.5, 24]], G[2]);
      iso.poly([[0.1, 0.5, 24], [0.9, 0.5, 24], [0.9, 0.86, 14], [0.1, 0.86, 14]], G[0]);
      for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) iso.ln([u, 0.5, 24], [u, 0.86, 14], F);
      iso.ln([0.1, 0.68, 19], [0.9, 0.68, 19], F);
      iso.ln([0.1, 0.5, 24], [0.9, 0.5, 24], [255, 255, 255]);
      iso.ln([0.1, 0.86, 14], [0.9, 0.86, 14], F); iso.ln([0.9, 0.14, 14], [0.9, 0.5, 24], F);
      iso.ln([0.18, 0.62, 20], [0.26, 0.76, 17], [255, 255, 255]);
    },
  },
  trading: {
    top: 48,
    draw: (iso) => {
      // warehouse with a wide open front
      iso.stoneBox(0.1, 0.1, 1.25, 0.8, 0, 3);
      iso.box(0.1, 0.1, 1.25, 0.8, 3, 18, null, [184, 132, 82], [146, 100, 62]);
      for (let z = 6; z < 18; z += 3) { iso.ln([0.1, 0.8, z], [1.25, 0.8, z], [156, 108, 66]); iso.ln([1.25, 0.1, z], [1.25, 0.8, z], [120, 80, 50]); }
      iso.poly([[0.4, 0.8, 1], [0.95, 0.8, 1], [0.95, 0.8, 13], [0.4, 0.8, 13]], [56, 38, 32]);
      iso.box(0.5, 0.62, 0.66, 0.8, 1, 6, PAL.WHEAT[2], [214, 174, 72], [178, 136, 52]);
      iso.box(0.72, 0.62, 0.88, 0.8, 1, 7, [120, 150, 214], [90, 120, 190], [70, 94, 156]);
      iso.gableRoof(0.1, 0.1, 1.25, 0.8, 18, 29, [[104, 176, 150], [70, 142, 118], [50, 108, 92], [36, 78, 70]], 'x', 0.1, [[184, 132, 82], [146, 100, 62]]);
      // sign with a gold coin
      iso.ln([1.4, 0.3, 0], [1.4, 0.3, 24], WOOD[3]);
      const [x, y] = iso.P(1.4, 0.3, 24); iso.b.ellipse(x - 4, y - 4, x + 4, y + 4, C(GOLD[0])); iso.b.ellipse(x - 3, y - 3, x + 3, y + 3, C(GOLD[2])); iso.b.line(x, y - 2, x, y + 2, C(GOLD[0]));
      // crates, sacks and barrels in the yard
      iso.box(1.5, 0.15, 1.72, 0.37, 0, 7, WOOD[0], WOOD[1], WOOD[2]);
      iso.box(1.52, 0.17, 1.7, 0.35, 7, 12, [226, 210, 170], [206, 188, 146], [176, 158, 120]);
      iso.box(1.68, 0.5, 1.88, 0.7, 0, 6, WOOD[0], WOOD[1], WOOD[2]);
      iso.box(1.4, 0.6, 1.58, 0.78, 0, 5, [226, 210, 170], [206, 188, 146], [176, 158, 120]);
    },
  },
  builder: {
    top: 58,
    draw: (iso) => {
      // workshop
      iso.stoneBox(0.1, 0.12, 0.85, 0.8, 0, 3);
      iso.timberWalls(0.1, 0.12, 0.85, 0.8, 3, 16);
      iso.door('L', 0.2, 0.8, 0.2, 9, WOOD[1]);
      iso.window('L', 0.56, 0.8, 7, 0.18, 5, true);
      iso.gableRoof(0.1, 0.12, 0.85, 0.8, 16, 27, [[236, 176, 92], [208, 140, 62], [164, 104, 48], [118, 74, 40]], 'x');
      // half-built stone tower inside scaffolding
      iso.stoneBox(1.15, 0.2, 1.65, 0.7, 0, 18);
      iso.stoneBox(1.15, 0.2, 1.42, 0.45, 18, 25);
      for (const [x, y] of [[1.08, 0.78], [1.4, 0.78], [1.74, 0.78], [1.74, 0.45], [1.74, 0.12]] as const) iso.ln([x, y, 0], [x, y, 32], WOOD[0]);
      for (const z of [10, 21, 31]) { iso.ln([1.08, 0.78, z], [1.74, 0.78, z], WOOD[1]); iso.ln([1.74, 0.12, z], [1.74, 0.78, z], WOOD[2]); }
      iso.ln([1.08, 0.78, 0], [1.4, 0.78, 10], WOOD[1]); iso.ln([1.4, 0.78, 10], [1.74, 0.78, 21], WOOD[1]);
      // stacked planks and blocks
      for (let z = 0; z < 6; z += 2) iso.box(0.92, 0.82, 1.4, 0.95, z, z + 2, WOOD[0], [196, 150, 96], [170, 126, 80]);
      iso.box(1.55, 0.84, 1.72, 0.96, 0, 5, STONE[0], STONE[1], STONE[2]);
    },
  },
  courtyard: {
    top: 84,
    draw: (iso, code) => courtyardHome(iso, Math.floor(code / 10) + 1, code % 10),
  },
  cathedral: { top: 150, draw: (iso, code) => cathedral(iso, Math.floor(code / 10) + 1), overlay: (iso, code) => {
    if (code < 40) return;
    for (const y of [0.62, 2.38]) { const [x, yy] = iso.P(2.5, y, 126); iso.b.line(x, yy - 8, x, yy, C(GOLD[2])); iso.b.line(x - 2, yy - 5, x + 2, yy - 5, C(GOLD[2])); }
  } },
  castle: { top: 130, draw: (iso, code) => castle(iso, Math.floor(code / 10) + 1), overlay: (iso, code) => {
    if (code < 40) return;
    const flag = (x: number, y: number, z: number, c: RGB, n = 6) => { const [px, py] = iso.P(x, y, z); iso.b.line(px, py - 9, px, py, C(WOOD[3])); iso.b.rect(px + 1, py - 9, px + n, py - 6, C(c)); iso.b.set(px + n, py - 6, 0); iso.b.set(px + 3, py - 8, C(GOLD[2])); };
    for (const [x, y] of [[2.58, 0.42], [0.42, 2.58], [2.58, 2.58]] as const) flag(x, y, 70, [200, 50, 60]);
    flag(1.5, 1.35, 112, [70, 100, 200], 10);
  } },
  eldertree: { top: 130, draw: (iso, code) => elderTree(iso, Math.floor(code / 10) + 1) },
};

const MARBLE: RGB[] = [[236, 230, 214], [212, 204, 186], [176, 168, 154], [140, 134, 128]];

/** wooden scaffolding on the two visible sides of a box */
function scaffold(iso: Iso, x0: number, y0: number, x1: number, y1: number, h: number) {
  const g = 0.1;
  for (let u = x0; u <= x1 + 0.01; u += (x1 - x0) / Math.max(2, Math.round((x1 - x0) / 0.45))) iso.ln([u, y1 + g, 0], [u, y1 + g, h], WOOD[1]);
  for (let u = y0; u <= y1 + 0.01; u += (y1 - y0) / Math.max(2, Math.round((y1 - y0) / 0.45))) iso.ln([x1 + g, u, 0], [x1 + g, u, h], WOOD[2]);
  for (let z = 10; z <= h; z += 10) { iso.ln([x0, y1 + g, z], [x1 + g, y1 + g, z], WOOD[0]); iso.ln([x1 + g, y0, z], [x1 + g, y1 + g, z], WOOD[1]); }
}

/** building site: packed earth, corner stones and piles of material */
function site(iso: Iso, stage: number) {
  iso.poly([[0.05, 0.05, 0], [2.95, 0.05, 0], [2.95, 2.95, 0], [0.05, 2.95, 0]], stage >= 5 ? PAL.COB[2] : [150, 126, 92]);
  if (stage >= 5) for (let u = 0.3; u < 2.95; u += 0.3) { iso.ln([u, 0.05, 0], [u, 2.95, 0], PAL.COB[1]); iso.ln([0.05, u, 0], [2.95, u, 0], PAL.COB[1]); }
}
function piles(iso: Iso) {
  for (let z = 0; z < 6; z += 2) iso.box(0.3, 2.72, 0.95, 2.9, z, z + 2, WOOD[0], [196, 150, 96], [170, 126, 80]);
  iso.box(1.3, 2.72, 1.52, 2.9, 0, 6, STONE[0], STONE[1], STONE[2]); iso.box(1.56, 2.74, 1.74, 2.9, 0, 5, STONE[0], STONE[1], STONE[2]);
}

function cathedral(iso: Iso, st: number) {
  site(iso, st);
  if (st === 1) {
    iso.stoneBox(0.2, 0.5, 2.8, 2.5, 0, 4, MARBLE);
    iso.poly([[0.4, 0.7, 4], [2.6, 0.7, 4], [2.6, 2.3, 4], [0.4, 2.3, 4]], [150, 126, 92]);
    for (const x of [0.6, 1.1, 1.6, 2.1]) iso.stoneBox(x, 2.1, x + 0.16, 2.26, 4, 12, MARBLE);
    piles(iso); return;
  }
  const aisle = st === 2 ? 14 : 22, nave = st === 2 ? 20 : 42, tw = st === 2 ? 24 : st < 5 ? 58 : 78;
  const arch = (x: number, y: number, z: number, h: number, w: number, c: RGB) => { iso.poly([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x + w / 2, y, z + h + 4], [x, y, z + h]], TIMBER[1]); iso.poly([[x + 0.03, y, z + 1], [x + w - 0.03, y, z + 1], [x + w - 0.03, y, z + h], [x + 0.03, y, z + h]], c); };
  const GL: RGB[] = [[120, 90, 200], [210, 90, 100], [90, 150, 220], [240, 190, 90]];
  const tower = (y0: number) => {
    iso.stoneBox(2.2, y0, 2.8, y0 + 0.56, 0, tw, MARBLE);
    if (st >= 3) { arch(2.38, y0 + 0.56, 34, 12, 0.24, [48, 40, 60]); iso.window('R', y0 + 0.18, 2.8, 34, 0.2, 14); }
    for (const z of [22, 50]) if (z < tw) { iso.ln([2.2, y0 + 0.56, z], [2.8, y0 + 0.56, z], MARBLE[0]); iso.ln([2.8, y0, z], [2.8, y0 + 0.56, z], MARBLE[1]); }
    if (st >= 5) { iso.merlons(2.2, y0, 2.8, y0 + 0.56, tw, MARBLE, 0.12, 0.24); iso.pyramid(2.24, y0 + 0.04, 2.76, y0 + 0.52, tw, 48, [[120, 196, 176], [82, 156, 140], [58, 120, 112], [40, 88, 86]], 0.02); }
  };
  tower(0.34);
  // nave with a lower aisle in front of it
  iso.stoneBox(0.2, 0.8, 2.25, 2.0, 0, nave, MARBLE);
  if (st >= 3) for (let i = 0; i < 5; i++) arch(0.34 + i * 0.37, 2.0, 27, 8, 0.2, GL[i % 4]);
  if (st >= 4) iso.gableRoof(0.2, 0.8, 2.25, 2.0, nave, nave + 22, ROOF_SLATE, 'x', 0.06, MARBLE);
  iso.stoneBox(0.2, 2.0, 2.2, 2.42, 0, aisle, MARBLE);
  for (let i = 0; i < 5; i++) { if (st >= 3) arch(0.32 + i * 0.38, 2.42, 5, 9, 0.2, GL[(i + 2) % 4]); iso.stoneBox(0.2 + i * 0.4, 2.42, 0.28 + i * 0.4, 2.52, 0, aisle + (st >= 3 ? 3 : -2), MARBLE); }
  if (st >= 4) { iso.poly([[0.16, 2.0, aisle + 7], [2.24, 2.0, aisle + 7], [2.24, 2.47, aisle], [0.16, 2.47, aisle]], ROOF_SLATE[1]); iso.ln([0.16, 2.23, aisle + 3], [2.24, 2.23, aisle + 3], ROOF_SLATE[2]); iso.ln([0.16, 2.47, aisle], [2.24, 2.47, aisle], ROOF_SLATE[3]); }
  // front between the towers: gate and rose window
  iso.stoneBox(2.2, 0.9, 2.72, 2.1, 0, Math.min(nave + (st >= 4 ? 8 : 0), 50), MARBLE);
  iso.poly([[2.72, 1.25, 0], [2.72, 1.75, 0], [2.72, 1.75, 13], [2.72, 1.5, 19], [2.72, 1.25, 13]], TIMBER[1]);
  iso.poly([[2.72, 1.3, 0], [2.72, 1.7, 0], [2.72, 1.7, 12], [2.72, 1.5, 17], [2.72, 1.3, 12]], WOOD[1]); iso.ln([2.72, 1.5, 0], [2.72, 1.5, 17], WOOD[3]);
  if (st >= 3) { const [x, y] = iso.P(2.73, 1.5, 33); iso.b.ellipse(x - 6, y - 7, x + 6, y + 7, C(MARBLE[0])); iso.b.ellipse(x - 5, y - 6, x + 5, y + 6, C(GL[0])); iso.b.ellipse(x - 3, y - 4, x + 3, y + 4, C(GL[2])); iso.b.ellipse(x - 1, y - 1, x + 1, y + 1, C(GL[3])); iso.b.line(x, y - 6, x, y + 6, C(MARBLE[1])); iso.b.line(x - 5, y, x + 5, y, C(MARBLE[1])); }
  tower(2.1);
  if (st < 5) { scaffold(iso, 2.2, 2.1, 2.8, 2.66, tw + 6); piles(iso); }
}

function castle(iso: Iso, st: number) {
  const L: RGB[] = [[222, 216, 204], [190, 184, 174], [154, 148, 144], [118, 112, 114]];
  site(iso, st);
  const wallH = st === 1 ? 4 : 24, towerH = st === 1 ? 6 : st === 2 ? 26 : st === 3 ? 34 : 50;
  const tower = (x: number, y: number) => {
    iso.stoneBox(x - 0.3, y - 0.3, x + 0.3, y + 0.3, 0, towerH, L);
    if (st >= 4) { iso.window('L', x - 0.07, y + 0.3, 32, 0.14, 7, true); iso.window('R', y - 0.07, x + 0.3, 32, 0.14, 7, true); iso.merlons(x - 0.34, y - 0.34, x + 0.34, y + 0.34, towerH, L, 0.13, 0.26); }
    if (st >= 5) iso.pyramid(x - 0.26, y - 0.26, x + 0.26, y + 0.26, towerH, 21, ROOF_BLUE, 0.03);
  };
  const wall = (x0: number, y0: number, x1: number, y1: number) => { iso.stoneBox(x0, y0, x1, y1, 0, wallH, L); if (st >= 2) iso.merlons(x0, y0, x1, y1, wallH, L, 0.12, 0.24); };
  tower(0.42, 0.42);
  wall(0.7, 0.3, 2.3, 0.5); wall(0.3, 0.7, 0.5, 2.3);
  // the keep
  if (st >= 3) {
    const k = st === 3 ? 44 : 68;
    iso.stoneBox(0.95, 0.85, 2.05, 1.85, 0, k, L);
    for (const z of [30, 48]) if (z < k - 8) { for (const x of [1.12, 1.42, 1.72]) iso.window('L', x, 1.85, z, 0.16, 9, true); for (const y of [1.05, 1.45]) iso.window('R', y, 2.05, z, 0.16, 9, true); }
    if (st >= 4) iso.merlons(0.9, 0.8, 2.1, 1.9, k, L, 0.13, 0.26);
    if (st >= 5) {
      iso.pyramid(1.02, 0.92, 1.98, 1.78, k, 22, ROOF_BLUE, 0);
      iso.stoneBox(1.36, 1.2, 1.64, 1.48, k + 10, k + 28, L); iso.pyramid(1.36, 1.2, 1.64, 1.48, k + 28, 16, [GOLD[3], GOLD[2], GOLD[1], GOLD[0]], 0.03);
      for (const x of [1.02, 1.86]) { iso.poly([[x, 1.86, 62], [x + 0.12, 1.86, 62], [x + 0.12, 1.86, 44], [x + 0.06, 1.86, 41], [x, 1.86, 44]], [186, 44, 56]); iso.ln([x + 0.06, 1.86, 58], [x + 0.06, 1.86, 47], GOLD[2]); }
    }
    if (st < 5) scaffold(iso, 0.95, 0.85, 2.05, 1.85, k + 6);
  }
  tower(2.58, 0.42); tower(0.42, 2.58);
  wall(2.5, 0.7, 2.7, 2.3); wall(0.7, 2.5, 2.3, 2.7);
  // gatehouse in the front wall
  if (st >= 2) {
    iso.stoneBox(1.2, 2.45, 1.8, 2.8, 0, 32, L); iso.merlons(1.2, 2.45, 1.8, 2.8, 32, L, 0.12, 0.24);
    iso.poly([[1.34, 2.8, 0], [1.66, 2.8, 0], [1.66, 2.8, 14], [1.5, 2.8, 19], [1.34, 2.8, 14]], [40, 30, 34]);
    for (let x = 1.4; x < 1.66; x += 0.07) iso.ln([x, 2.8, 1], [x, 2.8, 15], [104, 98, 104]);
    if (st >= 5) for (const x of [1.22, 1.7]) iso.poly([[x, 2.81, 28], [x + 0.08, 2.81, 28], [x + 0.08, 2.81, 14], [x, 2.81, 14]], [186, 44, 56]);
  }
  tower(2.58, 2.58);
  if (st < 5) piles(iso);
}

function elderTree(iso: Iso, st: number) {
  iso.poly([[0.05, 0.05, 0], [2.95, 0.05, 0], [2.95, 2.95, 0], [0.05, 2.95, 0]], PAL.GRASS[st >= 4 ? 4 : 3]);
  const b = iso.b, r = rng(77);
  // standing stones round the clearing, back ones first
  const stones: [number, number][] = [[1.5, 0.25], [0.45, 0.5], [2.5, 0.5], [0.25, 1.5], [2.75, 1.5], [0.5, 2.5], [2.5, 2.5], [1.5, 2.75]];
  const put = (x: number, y: number) => { iso.stoneBox(x - 0.09, y - 0.09, x + 0.09, y + 0.09, 0, 11, [[170, 180, 160], [138, 150, 128], [108, 120, 102], [84, 94, 82]]); if (st >= 2) iso.pt([x, y + 0.09, 6], MAGIC[0]); if (st >= 4) { iso.pt([x, y + 0.09, 7], MAGIC[2]); iso.sparkles.push(iso.P(x, y, 12)); } };
  for (const [x, y] of stones.slice(0, 5)) put(x, y);
  const [cx, cy] = iso.P(1.5, 1.5);
  if (st === 1) {
    iso.poly([[1.1, 1.1, 0], [1.9, 1.1, 0], [1.9, 1.9, 0], [1.1, 1.9, 0]], PAL.SOIL[1]);
    b.ellipse(cx - 5, cy - 7, cx + 5, cy + 3, C(GOLD[0])); b.ellipse(cx - 4, cy - 7, cx + 3, cy + 1, C(GOLD[2])); b.set(cx - 2, cy - 5, C(GOLD[3])); iso.sparkles.push([cx, cy - 6]);
  } else {
    const size = [0, 0, 0.42, 0.72, 1, 1.12][st], tw = Math.round(9 * size), th = Math.round(44 * size);
    const bark: RGB[] = [[158, 122, 92], [122, 90, 68], [88, 64, 52]];
    // roots, trunk and boughs
    for (const [dx, dy] of [[-22, 5], [-14, 9], [-3, 11], [10, 9], [21, 4]]) b.poly([[cx - tw * 0.6, cy - 6], [cx + tw * 0.6, cy - 6], [cx + dx * size, cy + dy * size]], C(bark[1]));
    b.poly([[cx - tw, cy + 2], [cx + tw, cy + 2], [cx + tw * 0.55, cy - th], [cx - tw * 0.55, cy - th]], C(bark[1]));
    b.poly([[cx - tw, cy + 2], [cx - tw * 0.2, cy + 2], [cx - tw * 0.1, cy - th], [cx - tw * 0.55, cy - th]], C(bark[0]));
    b.poly([[cx + tw * 0.4, cy + 2], [cx + tw, cy + 2], [cx + tw * 0.55, cy - th], [cx + tw * 0.25, cy - th]], C(bark[2]));
    if (st >= 3) { b.ellipse(cx - 3, cy - 16 * size, cx + 2, cy - 6 * size, C([60, 40, 40])); b.ellipse(cx - 2, cy - 14 * size, cx + 1, cy - 7 * size, C(st >= 4 ? GLASS[2] : [80, 54, 48])); }
    const F: RGB[] = st >= 5 ? [[52, 110, 96], [70, 150, 116], [112, 194, 132], [170, 228, 150], [226, 250, 180]] : [[36, 84, 48], [50, 112, 58], [78, 148, 68], [118, 182, 82], [166, 212, 108]];
    const R = 34 * size, my = cy - th - R * 0.45;
    const blobs: [number, number, number][] = [[0, 0, R]];
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; blobs.push([Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.5 + 2, R * (0.42 + r() * 0.16)]); }
    for (const [x, y, q] of blobs) b.ellipse(cx + x - q, my + y - q * 0.85, cx + x + q, my + y + q * 0.85, C(F[0]));
    for (const [x, y, q] of blobs) b.ellipse(cx + x - q * 0.92 - 1, my + y - q * 0.82 - 1, cx + x + q * 0.8 - 1, my + y + q * 0.62 - 1, C(F[1]));
    for (const [x, y, q] of blobs) b.ellipse(cx + x - q * 0.8 - 2, my + y - q * 0.76 - 2, cx + x + q * 0.55 - 2, my + y + q * 0.3 - 2, C(F[2]));
    for (const [x, y, q] of blobs) if (y < R * 0.3) b.ellipse(cx + x - q * 0.62 - 3, my + y - q * 0.7 - 2, cx + x + q * 0.2 - 3, my + y - q * 0.05 - 2, C(F[3]));
    for (let i = 0; i < 130 * size; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * R * 1.25, x = cx + Math.cos(a) * q, y = my + Math.sin(a) * q * 0.72; if (b.alpha(x, y)) { b.set(x, y, C(F[y < my ? 4 : 1])); b.set(x + 1, y, C(F[y < my ? 3 : 0])); } }
    if (st >= 4) for (let i = 0; i < (st === 5 ? 34 : 16); i++) {
      // hanging lanterns, and blossom on the finished tree
      const a = r() * 6.28, q = Math.sqrt(r()) * R * 1.15, x = Math.round(cx + Math.cos(a) * q), y = Math.round(my + Math.sin(a) * q * 0.65);
      if (!b.alpha(x, y)) continue;
      if (i % 3 || st < 5) { b.set(x, y - 1, C([120, 80, 50])); b.rect(x - 1, y, x + 1, y + 2, C([240, 170, 60])); b.set(x, y + 1, C([255, 246, 190])); }
      else { b.rect(x - 1, y - 1, x + 1, y + 1, C([255, 190, 220])); b.set(x, y, C([255, 250, 210])); }
      if (i % 4 === 0) iso.sparkles.push([x, y]);
    }
    if (st >= 3) for (let i = 0; i < 14; i++) { const x = 0.4 + r() * 2.2, y = 2.05 + r() * 0.75; iso.pt([x, y, 1], FLOWERS[Math.floor(r() * FLOWERS.length)]); }
  }
  for (const [x, y] of stones.slice(5)) put(x, y);
}

/** the hall's first two stages: a timber village hall, then a stone and timber town hall */
function hall(iso: Iso, stage: number) {
  const roof = stage === 1 ? ROOF_RED : ROOF_BLUE, wall = stage === 1 ? 20 : 27, top = stage === 1 ? 40 : 50;
  iso.stoneBox(0.12, 0.12, 1.88, 1.7, 0, stage === 1 ? 4 : 13);
  iso.timberWalls(0.12, 0.12, 1.88, 1.7, stage === 1 ? 4 : 13, wall);
  // steps, big door, tall lit windows
  iso.box(0.7, 1.7, 1.3, 1.92, 0, 2, STONE[0], STONE[1], STONE[2]);
  iso.box(0.78, 1.7, 1.22, 1.82, 2, 4, STONE[0], STONE[1], STONE[2]);
  iso.poly([[0.84, 1.7, 4], [1.16, 1.7, 4], [1.16, 1.7, 14], [1.0, 1.7, 17], [0.84, 1.7, 14]], WOOD[2]);
  iso.ln([1.0, 1.7, 4], [1.0, 1.7, 16], WOOD[3]);
  for (const x of [0.28, 0.54, 1.3, 1.56]) iso.window('L', x, 1.7, 7, 0.16, 8, true);
  for (const y of [0.35, 0.8, 1.25]) iso.window('R', y, 1.88, 7, 0.16, 8, true);
  if (stage === 2) { for (const x of [0.28, 0.54, 1.3, 1.56]) iso.window('L', x, 1.7, 18, 0.16, 6, false, true); for (const y of [0.35, 0.8, 1.25]) iso.window('R', y, 1.88, 18, 0.16, 6); }
  iso.gableRoof(0.12, 0.12, 1.88, 1.7, wall, top, roof, 'y', 0.12);
  // clock on the gable and a bell turret on the ridge
  const [x, y] = iso.P(1.0, 1.82, wall + 8); iso.b.ellipse(x - 4, y - 4, x + 4, y + 4, C(TIMBER[1])); iso.b.ellipse(x - 3, y - 3, x + 3, y + 3, C([250, 244, 226])); iso.b.line(x, y, x, y - 2, C(TIMBER[1])); iso.b.line(x, y, x + 2, y, C(TIMBER[1]));
  iso.stoneBox(0.88, 0.2, 1.12, 0.44, top - 6, top + 8);
  iso.pyramid(0.88, 0.2, 1.12, 0.44, top + 8, 10, roof, 0.04);
}

/** a red barn with a white-trimmed door */
function redBarn(iso: Iso, x0: number, y0: number, x1: number, y1: number, zw: number, zr: number) {
  const R: RGB[] = [[184, 72, 54], [142, 52, 42]];
  iso.box(x0, y0, x1, y1, 0, zw, null, R[0], R[1]);
  for (let u = x0 + 0.1; u < x1; u += 0.1) iso.ln([u, y1, 0], [u, y1, zw], [160, 60, 48]);
  for (let u = y0 + 0.1; u < y1; u += 0.1) iso.ln([x1, u, 0], [x1, u, zw], [122, 44, 38]);
  const a = x0 + (x1 - x0) * 0.3, b = x0 + (x1 - x0) * 0.7, w: RGB = [240, 232, 214];
  iso.poly([[a, y1, 0], [b, y1, 0], [b, y1, zw - 2], [a, y1, zw - 2]], [112, 42, 36]);
  iso.ln([a, y1, 0], [a, y1, zw - 2], w); iso.ln([b, y1, 0], [b, y1, zw - 2], w); iso.ln([a, y1, zw - 2], [b, y1, zw - 2], w);
  iso.ln([a, y1, 0], [b, y1, zw - 2], w); iso.ln([a, y1, zw - 2], [b, y1, 0], w);
  iso.gableRoof(x0, y0, x1, y1, zw, zr, THATCH, 'y', 0.08, R);
}

/** the big 2x2 home: a back wing, a side wing and a garden in the corner between them */
function courtyardHome(iso: Iso, level: number, v: number) {
  const roof = level === 1 ? THATCH : level === 2 ? (v ? ROOF_BLUE : ROOF_RED) : ROOF_SLATE;
  // garden floor: lawn and a paved path
  iso.poly([[0.05, 0.05, 0], [1.95, 0.05, 0], [1.95, 1.95, 0], [0.05, 1.95, 0]], level === 1 ? PAL.GRASS[3] : PAL.COB[2]);
  if (level > 1) iso.poly([[1.02, 1.0, 0], [1.88, 1.0, 0], [1.88, 1.88, 0], [1.02, 1.88, 0]], PAL.GRASS[3]);
  // back wing
  if (level < 3) iso.house(0.1, 0.12, 1.88, 0.85, { floors: level, roof, ridge: 'x', lit: true });
  else {
    iso.stoneBox(0.1, 0.12, 1.88, 0.85, 0, 15);
    for (const x of [0.95, 1.25, 1.55]) iso.window('L', x, 0.85, 5, 0.18, 6, true);
    iso.window('R', 0.4, 1.88, 5, 0.18, 6);
    iso.timberWalls(0.1, 0.12, 1.88, 0.85, 15, 29);
    for (const x of [0.95, 1.25, 1.55]) iso.window('L', x, 0.85, 19, 0.17, 5, false, true);
    iso.window('R', 0.4, 1.88, 19, 0.17, 5);
    iso.gableRoof(0.1, 0.12, 1.88, 0.85, 29, 43, roof, 'x');
    iso.stoneBox(1.3, 0.25, 1.46, 0.41, 38, 50);
    iso.smoke.push(iso.P(1.38, 0.33, 51));
  }
  // side wing, coming forward on the left
  if (level === 1) {
    iso.stoneBox(0.12, 1.02, 0.78, 1.82, 0, 3);
    iso.timberWalls(0.12, 1.02, 0.78, 1.82, 3, 14);
    iso.window('L', 0.36, 1.82, 6, 0.18, 5, true, true);
    iso.window('R', 1.3, 0.78, 6, 0.17, 5);
    iso.gableRoof(0.12, 1.02, 0.78, 1.82, 14, 24, roof, 'y');
  } else {
    const h = level === 2 ? 20 : 27;
    iso.stoneBox(0.12, 0.98, 0.82, 1.84, 0, level === 2 ? 4 : 14);
    iso.timberWalls(0.12, 0.98, 0.82, 1.84, level === 2 ? 4 : 14, h);
    iso.door('L', 0.36, 1.84, 0.22, 10, WOOD[1]);
    iso.window('R', 1.15, 0.82, 6, 0.17, 5, true); iso.window('R', 1.5, 0.82, 6, 0.17, 5, true);
    if (level === 3) { iso.window('L', 0.38, 1.84, 18, 0.18, 5, false, true); iso.window('R', 1.15, 0.82, 18, 0.17, 5); iso.window('R', 1.5, 0.82, 18, 0.17, 5); }
    iso.gableRoof(0.12, 0.98, 0.82, 1.84, h, h + 11, roof, 'y');
  }
  // the garden
  if (level === 1) {
    for (let y = 1.12; y < 1.85; y += 0.2) for (let x = 1.1; x < 1.85; x += 0.14) { iso.pt([x, y, 1], PAL.CABB[1]); iso.pt([x, y, 2], PAL.CABB[2]); }
    iso.box(1.62, 0.95, 1.8, 1.06, 0, 4, WOOD[0], WOOD[1], WOOD[2]);
  } else {
    const r = rng(12);
    for (let i = 0; i < 26; i++) { const e = i % 2; const x = e ? 1.08 + r() * 0.74 : 1.06 + r() * 0.12, y = e ? 1.06 + r() * 0.12 : 1.08 + r() * 0.74; iso.pt([x, y, 2], FLOWERS[Math.floor(r() * FLOWERS.length)]); iso.pt([x, y, 1], LEAF[2]); }
    if (level === 2) { const [x, y] = iso.P(1.5, 1.5); drawOak(iso.b, x, y, 0.75, rng(8)); }
    else {
      iso.stoneBox(1.32, 1.32, 1.68, 1.68, 0, 4);
      iso.poly([[1.37, 1.37, 4], [1.63, 1.37, 4], [1.63, 1.63, 4], [1.37, 1.63, 4]], WATER[2]);
      iso.box(1.46, 1.46, 1.54, 1.54, 4, 11, STONE[0], STONE[1], STONE[2]);
      const [fx, fy] = iso.P(1.5, 1.5, 13); iso.b.set(fx, fy, C(WATER[5])); iso.b.set(fx - 1, fy + 1, C(WATER[4])); iso.b.set(fx + 1, fy + 1, C(WATER[4]));
      // hedge along the front
      iso.box(1.0, 1.84, 1.9, 1.94, 0, 4, LEAF[3], LEAF[2], LEAF[1]);
      iso.box(1.84, 1.0, 1.94, 1.94, 0, 4, LEAF[3], LEAF[2], LEAF[1]);
    }
  }
}

/** what an upgrade adds to a building's look, drawn over the basic sprite */
const UP: Record<string, (iso: Iso, v: number) => void> = {
  veg: (iso) => {
    // irrigation channels and a water tower
    for (const y of [0.78, 1.3]) { iso.poly([[0.15, y, 0], [1.85, y, 0], [1.85, y + 0.11, 0], [0.15, y + 0.11, 0]], WATER[3]); iso.ln([0.15, y + 0.11, 0], [1.85, y + 0.11, 0], WOOD[1]); iso.ln([0.15, y, 0], [1.85, y, 0], WOOD[0]); }
    for (const [x, y] of [[0.74, 0.16], [0.98, 0.16], [0.74, 0.4], [0.98, 0.4]] as const) iso.ln([x, y, 0], [x, y, 13], WOOD[2]);
    iso.box(0.7, 0.12, 1.02, 0.44, 13, 21, WATER[3], WOOD[0], WOOD[1]);
    iso.ln([0.7, 0.44, 17], [1.02, 0.44, 17], WOOD[3]); iso.ln([1.02, 0.12, 17], [1.02, 0.44, 17], WOOD[3]);
  },
  farm: (iso) => {
    iso.stoneBox(0.8, 0.14, 1.1, 0.44, 0, 20, [[214, 206, 186], [190, 182, 164], [156, 148, 134], [120, 114, 106]]);
    iso.pyramid(0.8, 0.14, 1.1, 0.44, 20, 11, ROOF_RED, 0.05);
    for (const [x, y] of [[1.55, 0.35], [0.45, 1.5], [1.6, 1.55]] as const) { iso.box(x - 0.13, y - 0.13, x + 0.13, y + 0.13, 0, 5, THATCH[0], THATCH[1], THATCH[2]); iso.pyramid(x - 0.13, y - 0.13, x + 0.13, y + 0.13, 5, 5, THATCH, 0.02); }
  },
  cattle: (iso) => {
    iso.stoneBox(1.0, 0.12, 1.32, 0.44, 0, 26, [[196, 192, 180], [172, 168, 160], [138, 134, 132], [108, 104, 108]]);
    iso.pyramid(1.0, 0.12, 1.32, 0.44, 26, 9, ROOF_RED, 0.04);
    iso.box(1.45, 0.5, 1.85, 0.62, 0, 4, WATER[3], WOOD[1], WOOD[2]);
  },
  fishing: (iso) => {
    // a sailing boat on the deck's edge and a string of fish
    const [x, y] = iso.P(0.78, 0.8, 5);
    iso.b.poly([[x - 9, y - 1], [x + 9, y - 1], [x + 6, y + 4], [x - 6, y + 4]], C([176, 70, 56])); iso.b.line(x - 9, y - 1, x + 9, y - 1, C([240, 232, 214]));
    iso.b.line(x, y - 18, x, y - 1, C(WOOD[3])); iso.b.poly([[x + 1, y - 17], [x + 8, y - 4], [x + 1, y - 4]], C([244, 238, 220])); iso.b.line(x + 1, y - 8, x + 6, y - 8, C([200, 70, 70]));
  },
  windmill: (iso) => {
    // a gallery round the tower, and a red cap
    iso.box(0.12, 0.12, 0.88, 0.88, 12, 14, WOOD[0], WOOD[1], WOOD[2]);
    for (const u of [0.12, 0.37, 0.62, 0.88]) { iso.ln([u, 0.88, 14], [u, 0.88, 18], WOOD[2]); iso.ln([0.88, u, 14], [0.88, u, 18], WOOD[2]); }
    iso.ln([0.12, 0.88, 18], [0.88, 0.88, 18], WOOD[0]); iso.ln([0.88, 0.12, 18], [0.88, 0.88, 18], WOOD[1]);
    iso.box(0.7, 0.86, 0.84, 0.99, 0, 5, [236, 226, 200], [214, 200, 170], [184, 170, 142]);
    iso.box(0.56, 0.88, 0.68, 0.99, 0, 5, [236, 226, 200], [214, 200, 170], [184, 170, 142]);
  },
  bakery: (iso) => {
    // striped awning and a bread table
    for (let i = 0; i < 6; i++) { const a = 0.14 + i * 0.12, c: RGB = i % 2 ? [244, 236, 214] : [220, 110, 70]; iso.poly([[a, 0.85, 15], [a + 0.12, 0.85, 15], [a + 0.12, 1.02, 10], [a, 1.02, 10]], c); }
    iso.box(0.5, 0.9, 0.85, 1.0, 0, 4, WOOD[0], WOOD[1], WOOD[2]);
    for (const x of [0.55, 0.65, 0.75]) { iso.pt([x, 0.95, 5], [206, 140, 66]); iso.pt([x, 0.95, 5], [232, 176, 96], 1, 0); }
  },
  lumber: (iso) => {
    // a watchtower for the forester
    for (const [x, y] of [[0.7, 0.12], [0.92, 0.12], [0.7, 0.34], [0.92, 0.34]] as const) iso.ln([x, y, 0], [x, y, 22], WOOD[2]);
    iso.box(0.66, 0.08, 0.96, 0.38, 20, 22, WOOD[0], WOOD[1], WOOD[2]);
    iso.box(0.7, 0.12, 0.92, 0.34, 22, 29, null, WOOD[0], WOOD[1]);
    iso.pyramid(0.7, 0.12, 0.92, 0.34, 29, 9, [LEAF[4], LEAF[3], LEAF[2], LEAF[1]], 0.06);
    iso.window('L', 0.75, 0.34, 23, 0.12, 4, true);
  },
  quarry: (iso) => {
    // rails and a cut stone arch
    iso.stoneBox(0.62, 0.1, 0.72, 0.2, 0, 16); iso.stoneBox(0.86, 0.1, 0.96, 0.2, 0, 16); iso.stoneBox(0.6, 0.08, 0.98, 0.22, 16, 21);
    iso.ln([0.1, 0.92, 0], [0.98, 0.92, 0], [70, 66, 74]); iso.ln([0.1, 0.98, 0], [0.98, 0.98, 0], [70, 66, 74]);
    for (let x = 0.15; x < 0.98; x += 0.12) iso.ln([x, 0.9, 0], [x, 1.0, 0], WOOD[2]);
    iso.box(0.4, 0.86, 0.62, 1.0, 1, 6, STONE[0], [110, 100, 110], [86, 78, 88]);
  },
  sawmill: (iso) => {
    // a turning water wheel at the side, with its own trough
    const [x, y] = iso.P(0.92, 0.42, 9);
    iso.b.ellipse(x - 5, y - 9, x + 5, y + 9, C(WOOD[2])); iso.b.ellipse(x - 3, y - 7, x + 3, y + 7, C(WOOD[0]));
    iso.b.line(x, y - 8, x, y + 8, C(WOOD[3])); iso.b.line(x - 4, y - 4, x + 4, y + 4, C(WOOD[3])); iso.b.line(x - 4, y + 4, x + 4, y - 4, C(WOOD[3])); iso.b.set(x, y, C(STONE[0]));
    iso.box(0.84, 0.68, 1.0, 0.98, 0, 2, WATER[3], WOOD[1], WOOD[2]);
  },
  pasture: (iso) => {
    iso.box(0.75, 0.12, 1.2, 0.48, 0, 11, null, [120, 160, 190], [92, 128, 158]);
    iso.poly([[0.85, 0.48, 0], [1.1, 0.48, 0], [1.1, 0.48, 8], [0.85, 0.48, 8]], [60, 46, 44]);
    iso.gableRoof(0.75, 0.12, 1.2, 0.48, 11, 18, ROOF_BLUE, 'x', 0.06, [[120, 160, 190], [92, 128, 158]]);
    for (const x of [1.38, 1.55]) iso.box(x, 0.5, x + 0.14, 0.64, 0, 5, [250, 248, 242], [232, 228, 218], [206, 200, 190]);
  },
  weaver: (iso) => {
    // dye tubs and a banner of finished cloth
    ([[200, 80, 90], [90, 120, 190], [230, 190, 80]] as RGB[]).forEach((c, i) => iso.box(0.36 + i * 0.2, 0.86, 0.5 + i * 0.2, 0.99, 0, 5, c, WOOD[1], WOOD[2]));
    iso.ln([0.5, 0.48, 30], [0.5, 0.48, 42], WOOD[3]);
    const [x, y] = iso.P(0.5, 0.48, 42); iso.b.rect(x + 1, y, x + 8, y + 5, C([200, 80, 90])); iso.b.line(x + 1, y + 2, x + 8, y + 2, C(GOLD[2]));
  },
  alchemist: (iso) => {
    // a copper still with its pipes, and a second pot
    iso.box(0.9, 0.12, 1.0, 0.22, 0, 26, null, [214, 140, 90], [170, 100, 64]); iso.ln([0.95, 0.17, 26], [0.78, 0.3, 28], [214, 140, 90]);
    const [x, y] = iso.P(0.14, 0.95, 3);
    iso.b.ellipse(x - 5, y - 6, x + 4, y + 2, C([170, 100, 64])); iso.b.ellipse(x - 4, y - 6, x + 2, y, C([224, 156, 104])); iso.b.line(x, y - 7, x + 4, y - 11, C([214, 140, 90]));
    const [p, q] = iso.P(0.66, 0.96, 3);
    iso.b.ellipse(p - 3, q - 2, p + 3, q + 2, C([50, 46, 54])); iso.b.ellipse(p - 2, q - 2, p + 2, q, C(GOLD[2]));
  },
  library: (iso) => {
    // two reading towers with golden tips, and steps up to the door
    for (const x of [0.1, 1.6]) { iso.stoneBox(x, 0.6, x + 0.3, 0.92, 0, 36, [[206, 196, 176], [190, 180, 160], [150, 140, 126], [112, 104, 96]]); iso.window('L', x + 0.08, 0.92, 9, 0.14, 8, true); iso.window('L', x + 0.08, 0.92, 24, 0.14, 7, true); iso.pyramid(x, 0.6, x + 0.3, 0.92, 36, 13, ROOF_BLUE, 0.04); const [px, py] = iso.P(x + 0.15, 0.76, 50); iso.b.set(px, py, C(GOLD[2])); iso.b.set(px, py - 1, C(GOLD[3])); }
    iso.box(0.8, 0.88, 1.2, 0.98, 0, 2, [226, 218, 200], [200, 190, 172], [166, 156, 140]);
  },
  wizard: (iso) => {
    // a second, smaller turret on the side with its own hat, and a lit orb by the door
    iso.stoneBox(0.6, 0.62, 0.88, 0.9, 16, 40, [[176, 168, 190], [156, 148, 174], [120, 112, 140], [90, 82, 110]]); iso.pyramid(0.63, 0.65, 0.85, 0.87, 40, 18, ROOF_PURPLE, 0.06); iso.window('L', 0.68, 0.9, 26, 0.12, 6, true);
    iso.ln([0.74, 0.76, 9], [0.74, 0.76, 16], [100, 92, 120]); iso.box(0.14, 0.84, 0.24, 0.94, 0, 6, STONE[0], STONE[1], STONE[2]);
    const [x, y] = iso.P(0.19, 0.89, 9); iso.b.ellipse(x - 2, y - 2, x + 2, y + 2, C([150, 210, 250])); iso.b.set(x - 1, y - 1, C([240, 250, 255]));
  },
  greenhouse: (iso) => {
    // a raised glass lantern on the roof and flower boxes along the front
    iso.box(0.3, 0.38, 0.7, 0.62, 21, 27, null, [170, 220, 216], [120, 178, 184]); for (const u of [0.3, 0.5, 0.7]) iso.ln([u, 0.62, 21], [u, 0.62, 27], [238, 240, 232]);
    iso.poly([[0.26, 0.34, 27], [0.74, 0.34, 27], [0.74, 0.66, 27], [0.26, 0.66, 27]], [226, 240, 236]); iso.poly([[0.26, 0.5, 32], [0.74, 0.5, 32], [0.74, 0.66, 27], [0.26, 0.66, 27]], [206, 236, 232]); iso.ln([0.26, 0.5, 32], [0.74, 0.5, 32], [255, 255, 255]); iso.ln([0.26, 0.66, 27], [0.74, 0.66, 27], [238, 240, 232]);
    iso.box(0.12, 0.88, 0.88, 0.98, 0, 3, [104, 70, 46], WOOD[1], WOOD[2]); for (let u = 0.16, i = 0; u < 0.88; u += 0.08, i++) { iso.pt([u, 0.93, 4], LEAF[3]); iso.pt([u, 0.93, 5], FLOWERS[i % FLOWERS.length]); }
  },
  well: (iso) => {
    // a stone trough, buckets and flowers round the well
    iso.box(0.1, 0.8, 0.62, 0.95, 0, 4, WATER[3], STONE[1], STONE[2]);
    iso.box(0.8, 0.25, 0.93, 0.7, 0, 4, WATER[3], STONE[1], STONE[2]);
    for (const [u, w] of [[0.7, 0.85], [0.78, 0.78], [0.86, 0.86]] as const) { iso.pt([u, w, 2], FLOWERS[2]); iso.pt([u, w, 1], LEAF[2]); }
    iso.pyramid(0.24, 0.24, 0.76, 0.74, 18, 13, ROOF_BLUE, 0.05);
  },
  market: (iso) => {
    // a hall roof with bunting over the stalls
    for (const [x, y] of [[0.05, 0.93], [1.0, 0.93], [1.95, 0.93], [1.95, 0.06]] as const) iso.ln([x, y, 0], [x, y, 21], WOOD[2]);
    iso.gableRoof(0.05, 0.08, 1.95, 0.9, 21, 32, [[236, 176, 92], [208, 140, 62], [164, 104, 48], [118, 74, 40]], 'x', 0.05, [WOOD[1], WOOD[2]]);
    const cols: RGB[] = [[220, 70, 70], [250, 214, 90], [90, 140, 210], [120, 190, 90]];
    for (let i = 0; i < 12; i++) { const p: P3 = [0.1 + i * 0.16, 0.95, 18 - Math.sin((i / 11) * Math.PI) * 2]; iso.pt(p, cols[i % 4]); iso.pt(p, cols[i % 4], 1, 0); iso.pt(p, cols[i % 4], 0, 1); }
  },
  tavern: (iso) => {
    // a stable arch, lanterns and a second sign: travellers stay here
    iso.box(1.3, 0.88, 1.85, 1.02, 0, 12, null, WOOD[0], WOOD[1]);
    iso.poly([[1.38, 1.02, 0], [1.76, 1.02, 0], [1.76, 1.02, 7], [1.57, 1.02, 10], [1.38, 1.02, 7]], [52, 36, 32]);
    iso.poly([[1.25, 0.86, 16], [1.9, 0.86, 16], [1.9, 1.05, 11], [1.25, 1.05, 11]], ROOF_BLUE[1]);
    iso.ln([1.25, 1.05, 11], [1.9, 1.05, 11], ROOF_BLUE[3]);
    for (const x of [0.28, 0.62]) { iso.box(x - 0.03, 0.89, x + 0.04, 0.94, 11, 15, [60, 56, 64], GLASS[2], [226, 196, 110]); }
    const [x, y] = iso.P(0.3, 0.5, 40); iso.b.line(x, y - 12, x, y, C(WOOD[3])); iso.b.rect(x + 1, y - 12, x + 7, y - 7, C([84, 150, 90])); iso.b.set(x + 4, y - 10, C(GOLD[2]));
  },
  chapel: (iso) => {
    // a taller golden-tipped spire, a rose window and a side aisle
    iso.stoneBox(1.3, 0.22, 1.88, 0.78, 34, 46);
    iso.poly([[1.47, 0.78, 35], [1.71, 0.78, 35], [1.71, 0.78, 41], [1.59, 0.78, 43], [1.47, 0.78, 41]], [40, 30, 34]);
    iso.pyramid(1.3, 0.22, 1.88, 0.78, 46, 30, ROOF_SLATE, 0.05);
    const [x, y] = iso.P(1.6, 0.79, 17); iso.b.ellipse(x - 3, y - 3, x + 3, y + 3, C(TIMBER[1])); iso.b.ellipse(x - 2, y - 2, x + 2, y + 2, C([110, 90, 190])); iso.b.set(x, y, C(GOLD[2])); iso.b.set(x - 1, y - 1, C([230, 90, 80])); iso.b.set(x + 1, y + 1, C([90, 190, 200]));
    iso.stoneBox(0.2, 0.85, 1.2, 1.0, 0, 7);
    iso.poly([[0.15, 0.84, 12], [1.25, 0.84, 12], [1.25, 1.03, 7], [0.15, 1.03, 7]], ROOF_SLATE[1]); iso.ln([0.15, 1.03, 7], [1.25, 1.03, 7], ROOF_SLATE[3]);
  },
};

function manor(iso: Iso, v: number) {
  const x0 = 0.08, y0 = 0.1, x1 = 0.92, y1 = 0.9;
  iso.stoneBox(x0, y0, x1, y1, 0, 15);
  iso.door('L', 0.22, y1, 0.22, 10, WOOD[1]);
  iso.window('L', 0.6, y1, 5, 0.18, 6, true);
  iso.window('R', 0.4, x1, 5, 0.18, 6);
  iso.timberWalls(x0, y0, x1, y1, 15, 28);
  iso.window('L', 0.2, y1, 19, 0.17, 5, false, true);
  iso.window('L', 0.58, y1, 19, 0.17, 5, false, true);
  iso.window('R', 0.22, x1, 19, 0.17, 5);
  iso.window('R', 0.58, x1, 19, 0.17, 5);
  iso.stoneBox(0.2, 0.25, 0.36, 0.41, 28, 48);
  iso.gableRoof(x0, y0, x1, y1, 28, 42, v % 2 ? ROOF_BLUE : ROOF_SLATE, 'x');
  iso.stoneBox(0.2, 0.25, 0.36, 0.41, 40, 49);
  iso.smoke.push(iso.P(0.28, 0.33, 50));
  // little corner turret
  iso.stoneBox(0.72, 0.72, 0.98, 0.98, 0, 34);
  iso.window('L', 0.8, 0.98, 24, 0.1, 4, true);
  iso.pyramid(0.72, 0.72, 0.98, 0.98, 34, 14, v % 2 ? ROOF_BLUE : ROOF_SLATE, 0.04);
}

const SNOW: [number, number, number][] = [[248, 250, 255], [226, 234, 246], [194, 206, 226]];
const SNOW_MAP = new Map<number, number>();
for (const pal of [ROOF_RED, ROOF_BLUE, ROOF_SLATE, ROOF_PURPLE, THATCH, PAL.ROOF_GREEN, PAL.ROOF_PINK, PAL.ROOF_AMBER])
  for (let i = 0; i < 3; i++) SNOW_MAP.set(C(pal[i]), C(SNOW[i]));

/** variant: for homes it is (level-1)*10 + look; `up` draws the upgraded building; winter adds snow on the roofs;
 *  with a path it is a building of its own, drawn in looks.ts */
export function buildingSprite(id: string, w: number, d: number, variant: number, winter = false, up = false, path?: 0 | 1, level = 1): Sprite {
  const a = ART[id];
  const extra = up ? UP[id] : undefined;
  const post = winter ? (b: PixelBuffer) => { for (let i = 0; i < b.data.length; i++) { const m = SNOW_MAP.get(b.data[i]); if (m !== undefined) b.data[i] = m; } } : undefined;
  if (path !== undefined) return isoSprite(w, d, PATH_TOP, (iso) => LOOKS[id][path](iso, variant, level), undefined, winter ? (b) => {
    post!(b);
    // snow on treetops and hedges too
    const from = C(LEAF[3]), to = C(SNOW[0]);
    for (let i = 0; i < b.data.length; i++) if (b.data[i] === from) b.data[i] = to;
  } : undefined);
  const s = isoSprite(w, d, a.top, (iso) => { a.draw(iso, variant); extra?.(iso, variant); }, a.overlay ? (iso) => a.overlay!(iso, extra ? 1000 + variant : variant) : undefined, post);
  makeGhosts(s);
  return s;
}

// ---------------------------------------------------------------- nature
// season: 0 spring, 1 summer, 2 autumn, 3 winter
const OAK_LEAVES: RGB[][] = [
  [[36, 84, 48], [56, 116, 56], [84, 150, 66], [124, 182, 80], [170, 212, 110]],
  LEAF,
  [[96, 40, 28], [150, 66, 32], [198, 104, 44], [228, 152, 62], [248, 200, 100]],
  LEAF,
];
const SNOWC = C([246, 248, 255]);

export function drawOak(b: PixelBuffer, sx: number, sy: number, size: number, r: () => number, season = 1) {
  b.rect(sx - 1, sy - 7, sx + 1, sy, C(WOOD[2]));
  b.set(sx - 1, sy - 6, C(WOOD[1])); b.set(sx - 1, sy - 3, C(WOOD[1]));
  const rr = 7 * size;
  const cy = sy - 9 - 6 * size;
  const blobs: [number, number, number][] = [[0, 0, rr]];
  for (let i = 0; i < 5; i++) blobs.push([(r() - 0.5) * rr * 1.4, (r() - 0.5) * rr * 1.0 - rr * 0.1, rr * (0.45 + r() * 0.2)]);
  if (season === 3) {
    // snow-laden canopy: white on top, cool shadows underneath, a few dark twigs
    for (const [bx, by, br] of blobs) b.ellipse(sx + bx - br, cy + by - br, sx + bx + br, cy + by + br, C([128, 140, 160]));
    for (const [bx, by, br] of blobs) b.ellipse(sx + bx - br * 0.85 - 1, cy + by - br * 0.85 - 1, sx + bx + br * 0.75 - 1, cy + by + br * 0.6 - 1, C([196, 206, 224]));
    for (const [bx, by, br] of blobs) if (by < 2) b.ellipse(sx + bx - br * 0.7 - 1, cy + by - br * 0.8 - 1, sx + bx + br * 0.6 - 1, cy + by + br * 0.1 - 1, C([240, 244, 252]));
    for (let i = 0; i < 8 * size; i++) {
      const px = sx + (r() * 2 - 1) * rr * 0.9, py = cy + (r() * 0.9) * rr;
      if (b.alpha(px, py)) b.set(px, py, C(WOOD[3]));
    }
    return;
  }
  const L = OAK_LEAVES[season];
  for (const [bx, by, br] of blobs) b.ellipse(sx + bx - br, cy + by - br, sx + bx + br, cy + by + br, C(L[1]));
  for (const [bx, by, br] of blobs) b.ellipse(sx + bx - br * 0.85 - 1, cy + by - br * 0.85 - 1, sx + bx + br * 0.75 - 1, cy + by + br * 0.75 - 1, C(L[2]));
  for (const [bx, by, br] of blobs) if (bx < 1 && by < 1) b.ellipse(sx + bx - br * 0.6 - 2, cy + by - br * 0.6 - 2, sx + bx + br * 0.3 - 2, cy + by + br * 0.3 - 2, C(L[3]));
  b.ellipse(sx - rr * 0.5 - 2, cy - rr * 0.6 - 1, sx - rr * 0.1 - 2, cy - rr * 0.2 - 1, C(L[4]));
  for (let i = 0; i < 14 * size; i++) {
    const px = sx + (r() * 2 - 1) * rr, py = cy + (r() * 2 - 1) * rr;
    if ((px - sx) ** 2 + (py - cy) ** 2 < (rr * 0.9) ** 2 && b.alpha(px, py)) b.set(px, py, C(px > sx ? L[0] : L[3]));
  }
  const fruit = r() < 0.3;
  if (season === 0 && r() < 0.6) {
    // blossom
    for (let i = 0; i < 10 * size; i++) {
      const px = sx + (r() * 2 - 1) * rr * 0.9, py = cy + (r() * 2 - 1) * rr * 0.9;
      if (b.alpha(px, py)) b.set(px, py, C(r() < 0.5 ? [250, 200, 220] : [255, 240, 245]));
    }
  } else if (season === 1 && fruit) for (let i = 0; i < 3; i++) {
    const px = sx + (r() - 0.5) * rr * 1.2, py = cy + (r() - 0.3) * rr * 0.9;
    if (b.alpha(px, py)) b.set(px, py, C([220, 60, 50]));
  }
}

function drawPine(b: PixelBuffer, sx: number, sy: number, size: number, season = 1) {
  b.rect(sx - 1, sy - 4, sx, sy, C(WOOD[3]));
  const hgt = 22 * size;
  const P2: RGB[] = season === 2 ? [[28, 62, 46], [42, 88, 60], [60, 112, 70], [86, 136, 82]] : PINE;
  for (let i = 0; i < 3; i++) {
    const top = sy - hgt + i * hgt * 0.24;
    const base = sy - 3 - (2 - i) * hgt * 0.17;
    const w = (4 + i * 2.6) * size;
    b.poly([[sx, top], [sx + w, base], [sx - w, base]], C(P2[2]));
    b.poly([[sx, top], [sx + w, base], [sx + 1, base]], C(P2[1]));
    b.line(sx - w + 1, base, sx - 1, base, C(P2[1]));
    b.line(sx - 1, top + 2, sx - w * 0.6, base - 1, C(P2[3]));
    if (season === 3) {
      b.line(sx, top, sx - w * 0.75, base - 2, SNOWC);
      b.line(sx, top + 1, sx + w * 0.4, top + (base - top) * 0.45, SNOWC);
      b.line(sx - w + 2, base - 1, sx - 2, base - 1, C([222, 230, 244]));
    }
  }
}

/** single tree sprite, anchored at its trunk base */
export function treeSprite(kind: 'oak' | 'pine', size: number, seed: number, season = 1): Sprite {
  const b = new PixelBuffer(32, 44);
  const r = rng(seed);
  if (kind === 'oak') drawOak(b, 16, 40, size, r, season); else drawPine(b, 16, 40, size, season);
  return finish(b, 16, 40);
}

/** a dense 1-tile clump of forest; anchor = tile top corner */
export function forestClump(seed: number, season = 1): Sprite {
  const r = rng(seed);
  const buf = new PixelBuffer(32 + PAD * 2 + 1, 46 + 16 + PAD);
  const iso = new Iso(buf, 16 + PAD, 46);
  const spots: [number, number][] = [[0.3, 0.25], [0.75, 0.35], [0.25, 0.75], [0.7, 0.8]];
  if (r() < 0.5) spots.push([0.5, 0.5]);
  spots.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  for (const [u, v] of spots) {
    const t = new PixelBuffer(32, 44);
    const pine = r() < 0.6;
    const size = 0.85 + r() * 0.35;
    if (pine) drawPine(t, 16, 40, size + 0.1, season); else drawOak(t, 16, 40, size, r, season);
    t.outline(C(OUTLINE));
    const [px, py] = iso.P(u + (r() - 0.5) * 0.15, v + (r() - 0.5) * 0.15);
    buf.draw(t, px - 16, py - 40);
  }
  return { cv: buf.toCanvas(), buf, ax: 16 + PAD, ay: 46, smoke: [], sparkles: [] };
}

/** two-frame grazing sheep, facing right */
export function sheepFrames(): Sprite[] {
  const out: Sprite[] = [];
  for (let f = 0; f < 2; f++) {
    const b = new PixelBuffer(12, 10);
    const leg = C([60, 48, 60]);
    b.set(3, 8, leg); b.set(4, 8, leg); b.set(7, 8, leg); b.set(8, 8, leg);
    b.ellipse(2, 3, 9, 7, C([226, 222, 212]));
    b.ellipse(2, 3, 8, 6, C([246, 244, 236]));
    b.set(4, 3, C([255, 255, 255])); b.set(6, 4, C([255, 255, 255]));
    const hy = f === 0 ? 4 : 6;
    b.rect(9, hy - 1, 10, hy + 1, C([70, 60, 70]));
    b.set(9, hy - 2, C([70, 60, 70]));
    out.push(finish(b, 6, 8));
  }
  return out;
}

/** two-frame cow, facing right */
export function cowFrames(): Sprite[] {
  const out: Sprite[] = [];
  for (let f = 0; f < 2; f++) {
    const b = new PixelBuffer(17, 13);
    const leg = C([90, 66, 56]), white = C([246, 240, 230]), brown = C([150, 92, 60]);
    for (const x of [4, 5, 10, 11]) b.line(x, 9, x, 11, leg);
    b.rect(3, 4, 12, 8, white);
    b.rect(3, 7, 12, 8, C([222, 214, 202]));
    b.rect(4, 4, 6, 6, brown); b.rect(9, 5, 11, 7, brown); b.set(7, 4, brown);
    b.rect(8, 9, 9, 9, C([236, 170, 170]));
    b.line(2, 4, 2, 7, brown);
    const hy = f === 0 ? 2 : 6;
    b.rect(12, hy, 15, hy + 3, brown); b.set(13, hy, white); b.set(13, hy + 1, white); b.rect(14, hy + 2, 15, hy + 3, C([236, 180, 170]));
    b.set(12, hy - 1, C([236, 226, 200])); b.set(14, hy - 1, C([236, 226, 200]));
    out.push(finish(b, 8, 11));
  }
  return out;
}

/** a thought bubble with an icon inside, anchored at its tail */
export function bubbleSprite(iconCv: HTMLCanvasElement): Sprite {
  const b = new PixelBuffer(20, 22);
  const white = C([252, 248, 236]);
  b.rect(2, 1, 17, 16, white);
  b.rect(1, 2, 18, 15, white);
  b.poly([[7, 16], [11, 16], [8, 20]], white);
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.canvas.width = iconCv.width; ctx.canvas.height = iconCv.height;
  ctx.drawImage(iconCv, 0, 0);
  const id = ctx.getImageData(0, 0, iconCv.width, iconCv.height).data;
  for (let y = 0; y < iconCv.height; y++)
    for (let x = 0; x < iconCv.width; x++) {
      const i = (y * iconCv.width + x) * 4;
      if (id[i + 3]) b.set(x + 3, y + 2, ((id[i + 3] << 24) | (id[i + 2] << 16) | (id[i + 1] << 8) | id[i]) >>> 0);
    }
  return finish(b, 8, 21);
}

export function rockSprite(seed: number): Sprite {
  const r = rng(seed);
  const b = new PixelBuffer(30, 22);
  const n = 2 + Math.floor(r() * 2);
  const rocks: [number, number, number][] = [];
  for (let i = 0; i < n; i++) rocks.push([15 + (r() - 0.5) * 12, 16 + (r() - 0.5) * 4, 3 + r() * 3]);
  rocks.sort((a, c) => a[1] - c[1]);
  for (const [x, y, s] of rocks) {
    b.ellipse(x - s, y - s * 0.8, x + s, y + s * 0.6, C(STONE[2]));
    b.ellipse(x - s, y - s * 0.8, x + s * 0.5, y + s * 0.2, C(STONE[1]));
    b.ellipse(x - s * 0.6, y - s * 0.7, x, y - s * 0.2, C(STONE[0]));
    b.set(x + s * 0.4, y + s * 0.2, C(STONE[3]));
    if (r() < 0.5) b.set(x - s * 0.5, y + s * 0.3, C(LEAF[2]));
  }
  return finish(b, 15, 17);
}

export function bridgeSprite(axis: 'x' | 'y'): Sprite {
  return isoSprite(1, 1, 16, (iso) => {
    if (axis === 'x') {
      const y0 = 0.18, y1 = 0.82;
      iso.box(-0.02, y0, 1.02, y1, 0, 3, WOOD[0], WOOD[2], WOOD[3]);
      for (let u = 0.08; u < 1; u += 0.14) iso.ln([u, y0, 3], [u, y1, 3], WOOD[1]);
      for (const px of [0, 0.5, 1]) iso.ln([px, y0, 3], [px, y0, 9], WOOD[2]);
      iso.ln([0, y0, 8], [1, y0, 8], WOOD[1]);
      for (const px of [0, 0.5, 1]) iso.ln([px, y1, 0], [px, y1, 9], WOOD[3]);
      iso.ln([0, y1, 8], [1, y1, 8], WOOD[0]);
      iso.ln([0, y1, 7], [1, y1, 7], WOOD[2]);
    } else {
      const x0 = 0.18, x1 = 0.82;
      iso.box(x0, -0.02, x1, 1.02, 0, 3, WOOD[0], WOOD[2], WOOD[3]);
      for (let u = 0.08; u < 1; u += 0.14) iso.ln([x0, u, 3], [x1, u, 3], WOOD[1]);
      for (const py of [0, 0.5, 1]) iso.ln([x0, py, 3], [x0, py, 9], WOOD[2]);
      iso.ln([x0, 0, 8], [x0, 1, 8], WOOD[1]);
      for (const py of [0, 0.5, 1]) iso.ln([x1, py, 0], [x1, py, 9], WOOD[3]);
      iso.ln([x1, 0, 8], [x1, 1, 8], WOOD[0]);
      iso.ln([x1, 0, 7], [x1, 1, 7], WOOD[2]);
    }
  });
}

/** wooden signpost shown on forest plots you can buy */
export function signSprite(): Sprite {
  const b = new PixelBuffer(24, 30);
  b.rect(11, 12, 12, 28, C(WOOD[2]));
  b.set(11, 14, C(WOOD[1]));
  b.rect(3, 3, 20, 14, C(WOOD[2]));
  b.rect(4, 4, 19, 13, C(WOOD[0]));
  b.line(4, 13, 19, 13, C(WOOD[1]));
  b.line(4, 8, 19, 8, C(WOOD[1]));
  // coin
  b.ellipse(8, 5, 14, 11, C(PAL.GOLD[0]));
  b.ellipse(8, 5, 13, 10, C(PAL.GOLD[2]));
  b.ellipse(9, 6, 12, 9, C(PAL.GOLD[1]));
  b.set(10, 6, C(PAL.GOLD[3]));
  // little axe
  b.line(16, 6, 17, 11, C(WOOD[3]));
  b.rect(15, 5, 17, 6, C(STONE[1]));
  return finish(b, 12, 28);
}

// ---------------------------------------------------------------- villagers
export function villagerFrames(shirt: RGB, hair: RGB): Sprite[] {
  const frames: Sprite[] = [];
  for (let f = 0; f < 3; f++) {
    const b = new PixelBuffer(11, 14);
    const bx = 5, by = 12;
    const leg = C([60, 48, 60]);
    if (f === 0) { b.set(bx - 1, by - 1, leg); b.set(bx - 1, by - 2, leg); b.set(bx + 1, by - 1, leg); b.set(bx + 1, by - 2, leg); }
    if (f === 1) { b.set(bx - 2, by - 1, leg); b.set(bx - 1, by - 2, leg); b.set(bx + 1, by - 2, leg); b.set(bx + 2, by - 1, leg); }
    if (f === 2) { b.set(bx, by - 1, leg); b.set(bx, by - 2, leg); b.set(bx - 1, by - 2, leg); }
    b.rect(bx - 1, by - 5, bx + 1, by - 3, C(shirt));
    b.set(bx - 1, by - 5, C(lighten(shirt, 40)));
    if (f === 1) { b.set(bx - 2, by - 4, C(shirt)); b.set(bx + 2, by - 3, C(PAL.SKIN)); }
    if (f === 2) { b.set(bx + 2, by - 4, C(shirt)); b.set(bx - 2, by - 3, C(PAL.SKIN)); }
    b.rect(bx - 1, by - 7, bx, by - 6, C(PAL.SKIN));
    b.set(bx - 1, by - 8, C(hair)); b.set(bx, by - 8, C(hair)); b.set(bx - 1, by - 7, C(hair));
    frames.push(finish(b, bx, by));
  }
  return frames;
}

export function flipSprite(s: Sprite): Sprite {
  const buf = s.buf.flipH();
  return { cv: buf.toCanvas(), buf, ax: s.buf.w - 1 - s.ax, ay: s.ay, smoke: [], sparkles: [] };
}

// ---------------------------------------------------------------- visitors
/** the travelling merchant's cart, anchored at the tile centre */
export function merchantSprite(): Sprite {
  return isoSprite(1, 1, 36, (iso) => {
    const MULE: RGB[] = [[150, 120, 100], [128, 100, 84], [104, 80, 68]];
    // mule (front, towards -x)
    for (const [x, y] of [[0.04, 0.44], [0.16, 0.44], [0.04, 0.56], [0.16, 0.56]] as const) iso.ln([x, y, 0], [x, y, 5], [70, 56, 52]);
    iso.box(0.0, 0.42, 0.2, 0.58, 5, 10, MULE[0], MULE[1], MULE[2]);
    iso.box(-0.1, 0.45, 0.0, 0.55, 8, 14, MULE[0], MULE[1], MULE[2]);
    iso.pt([-0.1, 0.55, 13], [60, 46, 40]); iso.pt([-0.04, 0.55, 15], MULE[2]);
    iso.ln([0.2, 0.5, 8], [0.28, 0.5, 7], WOOD[3]);
    // wagon body
    iso.box(0.28, 0.3, 0.95, 0.7, 4, 10, WOOD[0], WOOD[1], WOOD[2]);
    for (let u = 0.36; u < 0.95; u += 0.12) iso.ln([u, 0.7, 4], [u, 0.7, 10], WOOD[2]);
    // canvas cover, stepped into an arch
    const CV: RGB[] = [[244, 236, 214], [222, 210, 184], [196, 182, 156]];
    iso.box(0.32, 0.32, 0.92, 0.68, 10, 16, CV[0], CV[1], CV[2]);
    iso.box(0.32, 0.38, 0.92, 0.62, 16, 20, CV[0], CV[0], CV[1]);
    for (const u of [0.45, 0.62, 0.79]) { iso.ln([u, 0.68, 10], [u, 0.68, 16], [200, 70, 70]); iso.ln([u, 0.62, 16], [u, 0.62, 20], [200, 70, 70]); }
    // goods peeking out the back
    iso.box(0.84, 0.4, 0.98, 0.52, 10, 13, [90, 120, 190], [70, 100, 170], [56, 80, 140]);
    iso.box(0.84, 0.54, 0.98, 0.64, 10, 12, [230, 190, 80], [206, 160, 60], [170, 130, 50]);
    // wheels
    for (const x of [0.4, 0.82]) {
      const [wx, wy] = iso.P(x, 0.72, 3);
      iso.b.ellipse(wx - 3, wy - 3, wx + 3, wy + 3, C(WOOD[3]));
      iso.b.ellipse(wx - 1, wy - 1, wx + 1, wy + 1, C(WOOD[0]));
    }
  });
}

/** the visiting wizard: tall pointy hat, long beard, glowing staff */
export function wizardSprite(): Sprite {
  const b = new PixelBuffer(16, 28);
  const robe = C([90, 70, 170]), robeL = C([120, 100, 200]);
  b.poly([[4, 24], [11, 24], [9, 12], [6, 12]], robe);
  b.line(6, 13, 5, 23, robeL);
  b.rect(6, 9, 9, 12, C(PAL.SKIN));
  b.poly([[6, 11], [9, 11], [8, 17], [7, 17]], C([240, 240, 240]));
  b.poly([[4, 9], [11, 9], [8, 0]], robe);
  b.line(7, 2, 5, 8, robeL);
  b.set(8, 5, C(GOLD[3])); b.set(6, 7, C(GOLD[3]));
  b.line(12, 6, 12, 24, C(WOOD[2]));
  b.rect(11, 4, 13, 6, C(MAGIC[0]));
  b.set(12, 5, C(MAGIC[2]));
  return finish(b, 8, 24);
}

/** the little dragon that hatches from the merchant's egg: wings up, wings down, facing right */
export function dragonFrames(): Sprite[] {
  const out: Sprite[] = [];
  for (let f = 0; f < 2; f++) {
    const b = new PixelBuffer(26, 22);
    const G: RGB[] = [[150, 222, 160], [90, 180, 120], [56, 130, 96]], belly = C([250, 230, 160]);
    b.line(2, 13, 7, 11, C(G[1])); b.line(1, 12, 2, 13, C(G[2])); b.set(1, 11, C([240, 150, 90]));
    b.ellipse(7, 8, 16, 14, C(G[1])); b.ellipse(8, 8, 14, 11, C(G[0])); b.line(9, 14, 14, 14, belly); b.line(10, 13, 14, 13, belly);
    b.line(15, 9, 18, 7, C(G[1])); b.ellipse(17, 4, 22, 9, C(G[1])); b.rect(18, 4, 20, 6, C(G[0])); b.rect(21, 7, 23, 8, C(G[1]));
    b.set(20, 6, C([30, 26, 36])); b.set(18, 3, C(GOLD[2])); b.set(17, 2, C(GOLD[2]));
    b.set(10, 15, C(G[2])); b.set(14, 15, C(G[2]));
    const w = C([240, 150, 90]), wd = C([206, 108, 70]);
    if (f === 0) { b.poly([[13, 9], [4, 1], [8, 9]], w); b.line(13, 9, 4, 1, wd); } else { b.poly([[13, 9], [4, 18], [8, 10]], w); b.line(13, 9, 4, 18, wd); }
    out.push(finish(b, 13, 11));
  }
  return out;
}

/** one die face, 1 to 6 */
export function dieSprite(n: number): HTMLCanvasElement {
  const b = new PixelBuffer(18, 18);
  b.rect(2, 1, 15, 16, C([250, 244, 226])); b.rect(1, 2, 16, 15, C([250, 244, 226])); b.line(2, 16, 15, 16, C([206, 190, 160])); b.line(16, 2, 16, 15, C([206, 190, 160]));
  const at: Record<number, [number, number][]> = { 1: [[8, 8]], 2: [[4, 4], [12, 12]], 3: [[4, 4], [8, 8], [12, 12]], 4: [[4, 4], [12, 4], [4, 12], [12, 12]], 5: [[4, 4], [12, 4], [8, 8], [4, 12], [12, 12]], 6: [[4, 4], [12, 4], [4, 8], [12, 8], [4, 12], [12, 12]] };
  for (const [x, y] of at[n]) b.rect(x, y, x + 1, y + 1, C(n === 1 ? [190, 50, 50] : [46, 34, 40]));
  b.outline(C(OUTLINE));
  return b.toCanvas();
}
