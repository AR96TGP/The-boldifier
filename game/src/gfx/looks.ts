// How buildings look once they have picked a path: two looks for each, grander at every level.
// Everything is drawn back to front. `lv` is the level, `v` the home's colour or 99 for a preview with its field.
import { C, rng, lighten, type RGB } from './pixel';
import { Iso, type P3 } from './iso';
import * as PAL from './palette';
import { ART, fence, drawOak } from './art';
const { STONE, WOOD, THATCH, ROOF_RED, ROOF_BLUE, ROOF_SLATE, ROOF_PURPLE, ROOF_GREEN, ROOF_PINK, ROOF_AMBER, PLASTER, TIMBER, LEAF, FLOWERS, WATER, GLASS, GOLD, CABB, WHEAT, GRASS, SOIL } = PAL;

type Look = (iso: Iso, v: number, lv: number) => void;
type XY = [number, number];

const CREAM: RGB[] = [[240, 232, 214], [222, 212, 190], [186, 174, 152], [146, 134, 118]];
const MARBLE: RGB[] = [[250, 246, 236], [232, 226, 212], [196, 188, 176], [156, 148, 140]];
const BRICK: RGB[] = [[208, 128, 100], [184, 104, 82], [148, 78, 64], [112, 58, 52]];
const ROCK: RGB[] = [[156, 150, 150], [126, 120, 124], [98, 92, 100], [74, 70, 80]];
const WHITEWOOD: RGB[] = [[252, 248, 238], [232, 226, 212], [204, 196, 184], [168, 160, 152]];
const GILT: RGB[] = [[255, 236, 150], [240, 196, 60], [206, 150, 40], [150, 100, 30]];
const GEMS: RGB[][] = [[[180, 240, 255], [90, 190, 240], [50, 130, 200]], [[255, 190, 220], [230, 100, 160], [170, 60, 120]], [[200, 250, 190], [100, 210, 120], [50, 150, 90]], [[230, 200, 255], [170, 120, 240], [110, 70, 180]]];
const CLOTHS: RGB[] = [[200, 80, 90], [90, 120, 190], [230, 190, 80], [120, 170, 100], [180, 110, 190]];
const LAMP: RGB = GLASS[2];

// ---------------------------------------------------------------- small parts
const flag = (iso: Iso, x: number, y: number, z: number, col: RGB, h = 11) => {
  const [px, py] = iso.P(x, y, z);
  iso.b.line(px, py - h, px, py, C(WOOD[3])); iso.b.rect(px + 1, py - h, px + 6, py - h + 3, C(col)); iso.b.set(px + 7, py - h + 1, C(col)); iso.b.set(px + 3, py - h + 1, C(GOLD[3]));
};
const ball = (iso: Iso, x: number, y: number, z: number) => { const [px, py] = iso.P(x, y, z); iso.b.rect(px - 1, py - 2, px, py - 1, C(GOLD[2])); iso.b.set(px - 1, py - 2, C(GOLD[3])); iso.b.line(px, py - 5, px, py - 3, C(GOLD[1])); };
const lamp = (iso: Iso, x: number, y: number, h = 11) => { iso.ln([x, y, 0], [x, y, h], [60, 56, 64]); const [px, py] = iso.P(x, y, h); iso.b.rect(px - 1, py - 3, px + 1, py - 1, C(LAMP)); iso.b.line(px - 1, py - 4, px + 1, py - 4, C([60, 56, 64])); };
const block = (iso: Iso, x: number, y: number, s: number, z: number, h: number, c: RGB[]) => iso.box(x, y, x + s, y + s, z, z + h, c[0], c[1], c[2]);
const dome = (iso: Iso, x: number, y: number, z: number, r: number, p: RGB[]) => {
  const [px, py] = iso.P(x, y, z);
  iso.b.ellipse(px - r, py - r, px + r, py + Math.round(r / 2), C(p[2])); iso.b.ellipse(px - r, py - r, px + r - 3, py + Math.round(r / 3), C(p[1])); iso.b.ellipse(px - r + 2, py - r + 1, px - 1, py - Math.round(r / 3), C(p[0]));
};
const chimney = (iso: Iso, x: number, y: number, z0: number, z1: number, p = BRICK, s = 0.15) => { iso.stoneBox(x, y, x + s, y + s, z0, z1, p); iso.smoke.push(iso.P(x + s / 2, y + s / 2, z1 + 1)); };
/** a striped roof over a shop front, hanging from the wall at y */
const awning = (iso: Iso, x0: number, x1: number, y: number, z: number, col: RGB, out = 0.16) => {
  const n = Math.max(3, Math.round((x1 - x0) / 0.12));
  for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; iso.poly([[a, y, z], [b, y, z], [b, y + out, z - 5], [a, y + out, z - 5]], i % 2 ? [248, 242, 228] : col); }
};
const walls = (iso: Iso, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, a: RGB, b: RGB, boards = 0) => {
  iso.box(x0, y0, x1, y1, z0, z1, null, a, b);
  if (boards) for (let z = z0 + boards; z < z1; z += boards) { iso.ln([x0, y1, z], [x1, y1, z], lighten(a, -18)); iso.ln([x1, y0, z], [x1, y1, z], lighten(b, -18)); }
};
const windows = (iso: Iso, face: 'L' | 'R', at: number[], edge: number, z: number, w = 0.14, h = 6, lit = true) => { for (const u of at) iso.window(face, u, edge, z, w, h, lit); };
/** an arched window or doorway in the left wall */
const arch = (iso: Iso, x: number, y: number, z: number, w: number, h: number, col: RGB) => {
  iso.poly([[x - 0.02, y, z], [x + w + 0.02, y, z], [x + w + 0.02, y, z + h], [x + w / 2, y, z + h + 3], [x - 0.02, y, z + h]], TIMBER[1]);
  iso.poly([[x + 0.02, y, z], [x + w - 0.02, y, z], [x + w - 0.02, y, z + h], [x + w / 2, y, z + h + 2], [x + 0.02, y, z + h]], col);
};
const tower = (iso: Iso, x: number, y: number, s: number, z0: number, z1: number, wall: RGB[], roof: RGB[], rh: number) => { iso.stoneBox(x, y, x + s, y + s, z0, z1, wall); iso.window('L', x + s / 2 - 0.05, y + s, z1 - 9, 0.1, 5, true); iso.pyramid(x, y, x + s, y + s, z1, rh, roof, 0.04); };
const hedge = (iso: Iso, x0: number, y0: number, x1: number, y1: number, h = 4) => iso.box(x0, y0, x1, y1, 0, h, LEAF[3], LEAF[2], LEAF[1]);
const flowers = (iso: Iso, x0: number, y0: number, x1: number, y1: number, cols: RGB[], seed: number, step = 0.12, z = 2) => {
  const r = rng(seed);
  for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) { const c = cols[Math.floor(r() * cols.length)]; iso.pt([x, y, z], LEAF[2], 0, 1); iso.pt([x, y, z], c); if (r() < 0.35) iso.pt([x, y, z], lighten(c, 30), 1, 0); }
};
const crate = (iso: Iso, x: number, y: number, goods: RGB, z = 0) => { iso.box(x, y, x + 0.16, y + 0.16, z, z + 4, WOOD[3], WOOD[0], WOOD[1]); for (const [a, b] of [[0.05, 0.05], [0.11, 0.05], [0.05, 0.11], [0.11, 0.11]]) { iso.pt([x + a, y + b, z + 4], goods); iso.pt([x + a, y + b, z + 5], lighten(goods, 26)); } };
const barrel = (iso: Iso, x: number, y: number, h = 5, c = WOOD) => { iso.box(x, y, x + 0.12, y + 0.12, 0, h, c[0], c[1], c[2]); iso.ln([x, y + 0.12, h / 2], [x + 0.12, y + 0.12, h / 2], c[3]); };
const boat = (iso: Iso, x: number, y: number, hull: RGB, sail: RGB, big = 1) => {
  const [px, py] = iso.P(x, y, 5), k = big;
  iso.b.poly([[px - 9 * k, py - 1], [px + 9 * k, py - 1], [px + 6 * k, py + 4], [px - 6 * k, py + 4]], C(hull)); iso.b.line(px - 9 * k, py - 1, px + 9 * k, py - 1, C(CREAM[0]));
  iso.b.line(px, py - 18 * k, px, py - 1, C(WOOD[3])); iso.b.poly([[px + 1, py - 17 * k], [px + 8 * k, py - 4], [px + 1, py - 4]], C(sail)); iso.b.poly([[px - 1, py - 14 * k], [px - 6 * k, py - 4], [px - 1, py - 4]], C(lighten(sail, -26)));
};
/** four windmill sails around a hub, r long */
const sails = (iso: Iso, x: number, y: number, z: number, r: number, cloth: RGB, turn = 25, n = 4) => {
  const [hx, hy] = iso.P(x, y, z);
  for (let k = 0; k < n; k++) {
    const a = ((turn + (k * 360) / n) * Math.PI) / 180, ex = hx + Math.cos(a) * r, ey = hy + Math.sin(a) * r, px = -Math.sin(a), py = Math.cos(a), sx = hx + Math.cos(a) * 5, sy = hy + Math.sin(a) * 5;
    iso.b.poly([[sx + px, sy + py], [ex + px, ey + py], [ex + px * 5, ey + py * 5], [sx + px * 5, sy + py * 5]], C(cloth));
    for (const f of [0.4, 0.62, 0.84]) iso.b.line(hx + (ex - hx) * f + px, hy + (ey - hy) * f + py, hx + (ex - hx) * f + px * 5, hy + (ey - hy) * f + py * 5, C(lighten(cloth, -50)));
    iso.b.line(hx, hy, ex, ey, C(WOOD[2]));
  }
  iso.b.ellipse(hx - 2, hy - 2, hx + 2, hy + 2, C(WOOD[3])); iso.b.set(hx, hy, C(GOLD[2]));
};
const crystal = (iso: Iso, x: number, y: number, z: number, h: number, c: RGB[]) => { const [px, py] = iso.P(x, y, z); iso.b.poly([[px - 2, py], [px - 3, py - h + 4], [px, py - h], [px, py]], C(c[0])); iso.b.poly([[px, py], [px, py - h], [px + 3, py - h + 4], [px + 2, py]], C(c[2])); iso.b.line(px, py - h, px, py, C(c[1])); };
const haystack = (iso: Iso, x: number, y: number, s = 0.13) => { iso.box(x - s, y - s, x + s, y + s, 0, 5, THATCH[0], THATCH[1], THATCH[2]); iso.pyramid(x - s, y - s, x + s, y + s, 5, 6, THATCH, 0.02); };
const bale = (iso: Iso, x: number, y: number, z = 0, c: RGB = [250, 248, 242]) => iso.box(x, y, x + 0.14, y + 0.14, z, z + 5, c, lighten(c, -18), lighten(c, -44));

/** a 2x2 farm: its ground (only for previews), a fence that gets finer with the level, and what stands inside */
const field = (type: string, inside: (iso: Iso, lv: number) => void): Look => (iso, v, lv) => {
  if (v === 99) {
    const soil = type === 'farm' || type === 'veg';
    iso.poly([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]], soil ? SOIL[1] : GRASS[3]);
    if (type === 'farm') for (let y = 0.1; y < 1.95; y += 0.2) { iso.poly([[0.05, y, 0], [1.95, y, 0], [1.95, y + 0.11, 0], [0.05, y + 0.11, 0]], WHEAT[1]); iso.ln([0.05, y, 0], [1.95, y, 0], WHEAT[2]); }
    if (type === 'veg') for (let x = 0.15; x < 1.95; x += 0.25) for (let y = 0.15; y < 1.95; y += 0.25) { iso.pt([x, y, 1], CABB[1]); iso.pt([x, y, 1], CABB[2], -1, 0); }
  }
  const edge = (a: XY, b: XY) => {
    if (lv < 5) { fence(iso, a, b, lv === 4 ? WHITEWOOD : WOOD); return; }
    iso.stoneBox(Math.min(a[0], b[0]) - 0.03, Math.min(a[1], b[1]) - 0.03, Math.max(a[0], b[0]) + 0.03, Math.max(a[1], b[1]) + 0.03, 0, 5);
  };
  edge([0.05, 0.05], [1.95, 0.05]); edge([0.05, 0.05], [0.05, 1.95]);
  inside(iso, lv);
  edge([0.05, 1.95], [1.95, 1.95]); edge([1.95, 0.05], [1.95, 1.95]);
  if (lv === 5) for (const [x, y] of [[1.95, 0.05], [0.05, 1.95], [1.95, 1.95]] as XY[]) { iso.stoneBox(x - 0.07, y - 0.07, x + 0.07, y + 0.07, 0, 9); ball(iso, x, y, 10); }
};
const barn = (iso: Iso, x0: number, y0: number, x1: number, y1: number, zw: number, zr: number, wall: RGB[], roof: RGB[], trim: RGB = CREAM[0]) => {
  walls(iso, x0, y0, x1, y1, 0, zw, wall[0], wall[1], 3);
  const a = x0 + (x1 - x0) * 0.28, b = x0 + (x1 - x0) * 0.72, h = Math.round(zw * 0.72);
  iso.poly([[a, y1, 0], [b, y1, 0], [b, y1, h], [a, y1, h]], lighten(wall[1], -34));
  iso.ln([a, y1, 0], [a, y1, h], trim); iso.ln([b, y1, 0], [b, y1, h], trim); iso.ln([a, y1, h], [b, y1, h], trim); iso.ln([a, y1, 0], [b, y1, h], trim); iso.ln([a, y1, h], [b, y1, 0], trim);
  iso.window('R', y0 + (y1 - y0) * 0.4, x1, zw - 8, 0.14, 5);
  iso.gableRoof(x0, y0, x1, y1, zw, zr, roof, 'y', 0.07, wall);
};
const silo = (iso: Iso, x: number, y: number, h: number, wall: RGB[], roof: RGB[]) => { iso.stoneBox(x, y, x + 0.3, y + 0.3, 0, h, wall); iso.pyramid(x, y, x + 0.3, y + 0.3, h, 10, roof, 0.04); };

// ---------------------------------------------------------------- homes
/** one narrow house in a row, gable to the street */
const narrow = (iso: Iso, x0: number, y0: number, x1: number, y1: number, floors: number, wall: RGB, roof: RGB[], door: RGB) => {
  const h = 4 + floors * 11, mid = (x0 + x1) / 2;
  iso.stoneBox(x0, y0, x1, y1, 0, 4);
  walls(iso, x0, y0, x1, y1, 4, h, wall, lighten(wall, -34));
  for (let f = 0; f <= floors; f++) { const z = 4 + f * 11; iso.ln([x0, y1, z], [x1, y1, z], TIMBER[0]); iso.ln([x1, y0, z], [x1, y1, z], TIMBER[1]); }
  iso.ln([x0, y1, 4], [x0, y1, h], TIMBER[0]); iso.ln([x1, y1, 4], [x1, y1, h], TIMBER[0]);
  iso.door('L', mid - 0.09, y1, 0.17, 9, door);
  for (let f = 1; f < floors; f++) iso.window('L', mid - 0.09, y1, 7 + f * 11, 0.18, 6, (f + Math.round(x0 * 7)) % 2 === 0, f === floors - 1);
  if (x1 > 0.8) for (let f = 0; f < floors; f++) for (const y of [y0 + (y1 - y0) * 0.22, y0 + (y1 - y0) * 0.62]) iso.window('R', y, x1, 7 + f * 11, 0.15, 5, (f + Math.round(y * 9)) % 3 === 0);
  iso.gableRoof(x0, y0, x1, y1, h, h + Math.round((x1 - x0) * 16) + 3, roof, 'y', 0.05, [wall, lighten(wall, -34)]);
};
const DOORS: RGB[] = [[90, 120, 170], [170, 70, 60], [90, 130, 80], [150, 100, 60]];
const FRONTS: RGB[] = [[236, 206, 158], [214, 150, 126], [178, 196, 176], [226, 218, 196], [170, 184, 204]];

const marbleHouse = (iso: Iso, x0: number, y0: number, x1: number, y1: number, h: number, roof: RGB[], rh: number) => {
  iso.stoneBox(x0, y0, x1, y1, 0, 4, STONE);
  walls(iso, x0, y0, x1, y1, 4, h, MARBLE[0], MARBLE[2]);
  for (const z of [4, Math.round(h / 2) + 2, h]) { iso.ln([x0, y1, z], [x1, y1, z], GILT[2]); iso.ln([x1, y0, z], [x1, y1, z], GILT[3]); }
  const n = Math.max(2, Math.round((x1 - x0) / 0.28)), m = Math.max(2, Math.round((y1 - y0) / 0.28));
  for (const z of [7, Math.round(h / 2) + 5]) {
    for (let i = 0; i < n; i++) iso.window('L', x0 + ((i + 0.5) * (x1 - x0)) / n - 0.06, y1, z, 0.13, 7, true);
    for (let i = 0; i < m; i++) iso.window('R', y0 + ((i + 0.5) * (y1 - y0)) / m - 0.06, x1, z, 0.13, 7, i % 2 === 0);
  }
  if (x1 - x0 > (y1 - y0) * 1.4) iso.gableRoof(x0, y0, x1, y1, h, h + rh, roof, 'x', 0.07, [MARBLE[0], MARBLE[2]]); else iso.pyramid(x0, y0, x1, y1, h, rh, roof, 0.07);
};
/** a front porch with columns */
const porch = (iso: Iso, x0: number, x1: number, y: number, h: number, door: RGB) => {
  iso.poly([[x0 + 0.06, y, 0], [x1 - 0.06, y, 0], [x1 - 0.06, y, h - 2], [x0 + 0.06, y, h - 2]], door);
  iso.box(x0, y, x1, y + 0.1, 0, 2, MARBLE[0], MARBLE[1], MARBLE[2]);
  for (const x of [x0, x1 - 0.05]) iso.box(x, y + 0.05, x + 0.05, y + 0.1, 2, h, null, MARBLE[0], MARBLE[2]);
  iso.box(x0 - 0.02, y, x1 + 0.02, y + 0.12, h, h + 2, GILT[1], MARBLE[0], MARBLE[2]);
};

const AZURE: RGB[] = [[170, 226, 232], [96, 180, 200], [58, 130, 160], [40, 92, 124]];
const NIGHT: RGB[] = [[112, 116, 176], [82, 84, 146], [60, 60, 116], [42, 42, 88]];
const MOON: RGB = [255, 244, 190];
const PANE: RGB[] = [[214, 240, 236], [158, 212, 210], [118, 176, 182]];
const FRAME: RGB = [244, 246, 238];
/** a glass hall: framed panes with plants showing through */
const glass = (iso: Iso, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, seed: number) => {
  iso.box(x0, y0, x1, y1, z0, z1, null, PANE[1], PANE[2]);
  const r = rng(seed), H = z1 - z0;
  for (let u = x0 + 0.05; u < x1 - 0.02; u += 0.07) { const h = 2 + r() * H * 0.55; iso.ln([u, y1, z0 + 1], [u, y1, z0 + 1 + h], LEAF[r() < 0.5 ? 2 : 3]); if (r() < 0.4) iso.pt([u, y1, z0 + 1 + h], FLOWERS[Math.floor(r() * FLOWERS.length)]); }
  for (let u = y0 + 0.05; u < y1 - 0.02; u += 0.07) iso.ln([x1, u, z0 + 1], [x1, u, z0 + 3 + r() * H * 0.45], LEAF[r() < 0.5 ? 1 : 2]);
  const n = Math.max(2, Math.round((x1 - x0) / 0.2)), m = Math.max(2, Math.round((y1 - y0) / 0.2));
  for (let k = 0; k <= n; k++) iso.ln([x0 + ((x1 - x0) * k) / n, y1, z0], [x0 + ((x1 - x0) * k) / n, y1, z1], FRAME);
  for (let k = 0; k <= m; k++) iso.ln([x1, y0 + ((y1 - y0) * k) / m, z0], [x1, y0 + ((y1 - y0) * k) / m, z1], [204, 212, 206]);
  iso.ln([x0, y1, z1], [x1, y1, z1], FRAME); iso.ln([x1, y0, z1], [x1, y1, z1], [204, 212, 206]);
};
/** a little orange tree, in a pot when `pot` is set */
const citrus = (iso: Iso, x: number, y: number, r: number, pot = true, z = 0) => {
  const [px, py] = iso.P(x, y, z);
  if (pot) { iso.b.rect(px - 2, py - 3, px + 2, py, C(BRICK[1])); iso.b.line(px - 2, py - 3, px + 2, py - 3, C(BRICK[0])); }
  const base = py - (pot ? 4 : 0); iso.b.line(px, base - 3, px, base, C(WOOD[2]));
  const cy = base - 3 - r;
  iso.b.ellipse(px - r, cy - r, px + r, cy + r, C(LEAF[1])); iso.b.ellipse(px - r, cy - r, px + r - 2, cy + r - 2, C(LEAF[2])); iso.b.ellipse(px - r + 1, cy - r + 1, px - 1, cy - 1, C(LEAF[3]));
  for (const [a, b] of [[-0.5, 0.2], [0.35, -0.3], [0.2, 0.55], [-0.2, -0.6]]) { const ox = Math.round(px + a * r), oy = Math.round(cy + b * r); iso.b.set(ox, oy, C([250, 160, 50])); iso.b.set(ox + 1, oy, C([226, 120, 30])); }
};
/** a round clock or rose window on the left wall */
const disc = (iso: Iso, x: number, y: number, z: number, r: number, rim: RGB, face: RGB) => { const [px, py] = iso.P(x, y, z); iso.b.ellipse(px - r, py - r, px + r, py + r, C(rim)); iso.b.ellipse(px - r + 1, py - r + 1, px + r - 1, py + r - 1, C(face)); return [px, py] as const; };
const clock = (iso: Iso, x: number, y: number, z: number, r = 4) => { const [px, py] = disc(iso, x, y, z, r, GOLD[1], [250, 246, 232]); iso.b.line(px, py, px, py - r + 2, C(TIMBER[1])); iso.b.line(px, py, px + r - 2, py, C(TIMBER[1])); };
const rose = (iso: Iso, x: number, y: number, z: number, r: number) => { const [px, py] = disc(iso, x, y, z, r, TIMBER[1], [110, 90, 190]); const c: RGB[] = [[230, 90, 80], [90, 190, 200], [250, 210, 90], [120, 200, 110]]; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; iso.b.set(px + Math.round(Math.cos(a) * (r - 2)), py + Math.round(Math.sin(a) * (r - 2)), C(c[k % 4])); } iso.b.set(px, py, C(GOLD[3])); };
/** a crescent moon, r pixels big */
const crescent = (iso: Iso, x: number, y: number, z: number, r: number) => {
  const [px, py] = iso.P(x, y, z);
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1 && (a - r * 0.55) ** 2 + (b + r * 0.25) ** 2 > (r * 0.85) ** 2) iso.b.set(px + a, py + b, C(a < -r * 0.45 ? MOON : GILT[1]));
};

export const LOOKS: Record<string, [Look, Look]> = {
  cottage: [
    (iso, v, lv) => {
      const f = lv === 4 ? 3 : 4, c = (i: number) => FRONTS[(v * 2 + i) % FRONTS.length], roofs = [ROOF_RED, ROOF_BLUE, ROOF_GREEN, ROOF_AMBER];
      narrow(iso, 0.06, 0.1, 0.5, 0.9, f, c(0), roofs[v % 4], [90, 120, 170]);
      narrow(iso, 0.5, 0.1, 0.94, 0.9, f - (lv === 4 ? 0 : 1), c(1), roofs[(v + 1) % 4], [170, 70, 60]);
      chimney(iso, 0.2, 0.2, 14 + f * 11, 21 + f * 11);
      if (lv === 5) { iso.box(0.12, 0.9, 0.44, 0.97, 27, 28, WOOD[0], WOOD[1], WOOD[2]); iso.box(0.56, 0.9, 0.88, 0.97, 16, 17, WOOD[0], WOOD[1], WOOD[2]); flowers(iso, 0.16, 0.95, 0.42, 0.95, [FLOWERS[2], FLOWERS[4]], 3, 0.06, 30); flowers(iso, 0.6, 0.95, 0.86, 0.95, [FLOWERS[1], FLOWERS[3]], 4, 0.06, 19); }
    },
    (iso, v, lv) => {
      const roof = v % 2 ? ROOF_BLUE : ROOF_SLATE;
      if (lv === 4) { marbleHouse(iso, 0.1, 0.12, 0.9, 0.86, 32, roof, 14); chimney(iso, 0.24, 0.28, 34, 48, STONE); porch(iso, 0.34, 0.66, 0.86, 13, [96, 58, 44]); hedge(iso, 0.06, 0.92, 0.3, 0.99); hedge(iso, 0.7, 0.92, 0.94, 0.99); return; }
      tower(iso, 0.06, 0.06, 0.2, 0, 42, MARBLE, ROOF_PURPLE, 16);
      marbleHouse(iso, 0.12, 0.14, 0.88, 0.84, 36, ROOF_PURPLE, 10);
      iso.stoneBox(0.36, 0.34, 0.64, 0.62, 40, 48, MARBLE); dome(iso, 0.5, 0.48, 50, 7, GILT); ball(iso, 0.5, 0.48, 57);
      tower(iso, 0.74, 0.04, 0.2, 0, 42, MARBLE, ROOF_PURPLE, 16); tower(iso, 0.04, 0.74, 0.2, 0, 42, MARBLE, ROOF_PURPLE, 16);
      for (const [x, y] of [[0.16, 0.16], [0.84, 0.14], [0.14, 0.84]] as XY[]) ball(iso, x, y, 58);
      porch(iso, 0.38, 0.66, 0.84, 14, [120, 60, 50]);
    },
  ],
  courtyard: [
    (iso, v, lv) => {
      const f = lv === 4 ? 3 : 4, roofs = [ROOF_RED, ROOF_BLUE, ROOF_GREEN, ROOF_AMBER], c = (i: number) => FRONTS[(v + i) % FRONTS.length];
      iso.poly([[0.05, 0.05, 0], [1.95, 0.05, 0], [1.95, 1.95, 0], [0.05, 1.95, 0]], PAL.COB[2]);
      for (let i = 0; i < 4; i++) narrow(iso, 0.08 + i * 0.46, 0.08, 0.54 + i * 0.46, 0.82, f - (i % 2 && lv === 5 ? 1 : 0), c(i), roofs[(i + v) % 4], DOORS[i]);
      chimney(iso, 0.22, 0.2, 12 + f * 11, 20 + f * 11); chimney(iso, 1.14, 0.2, 12 + f * 11, 20 + f * 11);
      for (let i = 0; i < 2; i++) narrow(iso, 0.08, 0.96 + i * 0.44, 0.66, 1.4 + i * 0.44, f - 1, c(i + 2), roofs[(i + v + 2) % 4], [120, 80, 150]);
      // the square they share
      const [ox, oy] = iso.P(1.3, 1.22); drawOak(iso.b, ox, oy, lv === 4 ? 0.8 : 0.95, rng(8));
      for (const x of [0.92, 1.62]) { iso.box(x, 1.62, x + 0.22, 1.7, 0, 3, WOOD[0], WOOD[1], WOOD[2]); }
      lamp(iso, 1.75, 1.3); lamp(iso, 0.9, 1.8);
      if (lv === 5) { iso.stoneBox(1.24, 1.5, 1.5, 1.76, 0, 5); iso.poly([[1.28, 1.54, 5], [1.46, 1.54, 5], [1.46, 1.72, 5], [1.28, 1.72, 5]], WATER[3]); flag(iso, 1.23, 0.45, 57, [200, 60, 60]); lamp(iso, 1.78, 1.8); }
      for (let i = 0; i < 9; i++) { const p: P3 = [0.72 + i * 0.13, 0.98, 25 - Math.sin((i / 8) * Math.PI) * 3]; iso.pt(p, CLOTHS[i % 5]); iso.pt(p, CLOTHS[i % 5], 1, 0); iso.pt(p, CLOTHS[i % 5], 0, 1); }
    },
    (iso, v, lv) => {
      const roof = v ? ROOF_BLUE : ROOF_PURPLE, big = lv === 5, h = big ? 38 : 32;
      iso.poly([[0.05, 0.05, 0], [1.95, 0.05, 0], [1.95, 1.95, 0], [0.05, 1.95, 0]], GRASS[3]);
      iso.poly([[0.82, 0.8, 0], [1.18, 0.8, 0], [1.18, 1.95, 0], [0.82, 1.95, 0]], CREAM[1]); iso.poly([[0.05, 1.24, 0], [1.95, 1.24, 0], [1.95, 1.52, 0], [0.05, 1.52, 0]], CREAM[1]);
      tower(iso, 0.05, 0.05, 0.28, 0, h + 10, MARBLE, roof, 20);
      marbleHouse(iso, 0.14, 0.12, 1.86, 0.74, h, roof, 12);
      // the middle, with a dome
      iso.stoneBox(0.76, 0.1, 1.24, 0.82, 0, h + 8, MARBLE); windows(iso, 'L', [0.8, 1.08], 0.82, h - 8, 0.12, 8); arch(iso, 0.92, 0.82, h - 9, 0.14, 8, LAMP);
      dome(iso, 1.0, 0.46, h + 11, 10, GILT); ball(iso, 1.0, 0.46, h + 21);
      porch(iso, 0.8, 1.2, 0.82, 17, [120, 60, 50]);
      tower(iso, 1.74, 0.03, 0.2, 0, h + 8, MARBLE, roof, 18); tower(iso, 0.06, 0.6, 0.22, 0, h + 8, MARBLE, roof, 18); tower(iso, 1.74, 0.64, 0.2, 0, h + 8, MARBLE, roof, 18);
      for (const z of [8, Math.round(h / 2) + 5]) iso.window('R', 0.68, 1.94, z, 0.1, 6, true);
      if (big) for (const [x, y] of [[0.17, 0.71], [1.84, 0.74]] as XY[]) flag(iso, x, y, h + 25, [200, 50, 70], 9);
      // gardens in four squares and a fountain where the paths cross
      for (const [x, y] of [[0.14, 1.02], [1.26, 1.02], [0.14, 1.58], [1.26, 1.58]] as XY[]) { hedge(iso, x, y, x + 0.6, y + 0.05, 3); hedge(iso, x, y + 0.05, x + 0.05, y + 0.2, 3); flowers(iso, x + 0.12, y + 0.12, x + 0.52, y + 0.18, [FLOWERS[2], FLOWERS[0], FLOWERS[3]], 5 + x * 9, 0.09); }
      iso.stoneBox(0.84, 1.22, 1.16, 1.54, 0, 5, MARBLE); iso.poly([[0.88, 1.26, 5], [1.12, 1.26, 5], [1.12, 1.5, 5], [0.88, 1.5, 5]], WATER[3]); iso.box(0.96, 1.34, 1.04, 1.42, 5, 12, MARBLE[0], MARBLE[1], MARBLE[2]);
      const [fx, fy] = iso.P(1.0, 1.38, 15); for (const [a, b] of [[0, 0], [-1, 1], [1, 1], [-2, 3], [2, 3]]) iso.b.set(fx + a, fy + b, C(WATER[5]));
      if (big) for (const [x, y] of [[0.3, 1.38], [1.62, 1.38], [0.72, 1.86], [1.24, 1.86]] as XY[]) { iso.stoneBox(x, y, x + 0.12, y + 0.12, 0, 5, MARBLE); const [px, py] = iso.P(x + 0.06, y + 0.06, 5); iso.b.rect(px - 1, py - 7, px + 1, py, C(GILT[1])); iso.b.line(px - 1, py - 7, px - 1, py, C(GILT[0])); iso.b.set(px, py - 9, C(GILT[0])); iso.b.line(px + 2, py - 10, px + 2, py - 4, C(GILT[2])); }
    },
  ],

  // -------------------------------------------------------------- food
  veg: [
    field('veg', (iso, lv) => {
      barn(iso, 0.12, 0.12, 0.6, 0.54, 13 + (lv - 3) * 3, 22 + (lv - 3) * 4, [WOOD[1], WOOD[2]], ROOF_GREEN);
      // glass beds along the back, more of them each level
      for (let i = 0; i < lv - 1; i++) { const x = 0.72 + i * 0.3; iso.box(x, 0.14, x + 0.26, 0.5, 0, 4, null, WOOD[0], WOOD[1]); iso.poly([[x, 0.14, 8], [x + 0.26, 0.14, 8], [x + 0.26, 0.5, 4], [x, 0.5, 4]], [166, 214, 226]); iso.ln([x + 0.13, 0.14, 8], [x + 0.13, 0.5, 4], CREAM[0]); iso.pt([x + 0.06, 0.3, 7], [232, 250, 255]); }
      // raised beds in rows
      const veg: RGB[] = [[230, 90, 60], [240, 170, 50], CABB[2], [180, 90, 160]];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = 0.22 + i * 0.86, y = 0.76 + j * 0.36; iso.box(x, y, x + 0.68, y + 0.2, 0, 3, SOIL[0], WOOD[0], WOOD[1]); for (let u = 0.06; u < 0.66; u += 0.1) { iso.pt([x + u, y + 0.1, 4], CABB[1]); iso.pt([x + u, y + 0.1, 5], CABB[2]); iso.pt([x + u, y + 0.1, 4], veg[(i + j * 2) % 4], 1, 0); if (lv >= 4) iso.pt([x + u, y + 0.1, 6], veg[(i + j * 2) % 4]); } }
      if (lv === 5) { iso.ln([0.99, 0.7, 0], [0.99, 0.7, 20], WOOD[2]); iso.ln([0.99, 1.8, 0], [0.99, 1.8, 20], WOOD[2]); iso.ln([0.99, 0.7, 20], [0.99, 1.8, 20], WOOD[1]); for (let y = 0.72; y < 1.8; y += 0.07) { iso.pt([0.99, y, 20], LEAF[3]); iso.pt([0.99, y, 19], LEAF[2]); if (Math.round(y * 100) % 3 === 0) iso.pt([0.99, y, 17], [220, 80, 60]); } }
    }),
    field('veg', (iso, lv) => {
      // a little shop with a purple roof, and beds of herbs in soft colours
      const h = 14 + (lv - 3) * 5;
      iso.stoneBox(0.12, 0.12, 0.66, 0.58, 0, 4); walls(iso, 0.12, 0.12, 0.66, 0.58, 4, h, CREAM[0], CREAM[2]); iso.door('L', 0.18, 0.58, 0.15, 8, [110, 80, 150]); iso.window('L', 0.42, 0.58, 6, 0.17, 5, true, true); iso.window('R', 0.28, 0.66, 6, 0.15, 5, true);
      if (lv === 5) iso.window('L', 0.3, 0.58, 16, 0.17, 5, true, true);
      iso.gableRoof(0.12, 0.12, 0.66, 0.58, h, h + 10, ROOF_PURPLE, 'y');
      // bundles of herbs hung to dry
      if (lv >= 4) { iso.ln([0.8, 0.2, 0], [0.8, 0.2, 13], WOOD[2]); iso.ln([1.7, 0.2, 0], [1.7, 0.2, 13], WOOD[2]); iso.ln([0.8, 0.2, 13], [1.7, 0.2, 13], WOOD[1]); for (let x = 0.88; x < 1.68; x += 0.1) { iso.ln([x, 0.2, 12], [x, 0.2, 8], [LEAF[3], [150, 120, 200], [200, 190, 110]][Math.round(x * 10) % 3] as RGB); } }
      if (lv === 5) for (const x of [0.86, 1.16, 1.46]) { iso.box(x, 0.36, x + 0.16, 0.5, 2, 9, null, [240, 206, 120], [206, 166, 80]); iso.pyramid(x, 0.36, x + 0.16, 0.5, 9, 5, WHITEWOOD, 0.02); iso.pt([x + 0.08, 0.5, 4], WOOD[3]); }
      const beds: RGB[][] = [[[170, 130, 220], [140, 100, 200]], [[250, 246, 230], [236, 226, 170]], [[240, 200, 90], [250, 226, 130]], [[150, 200, 120], [190, 220, 150]], [[226, 130, 170], [240, 170, 200]]];
      for (let j = 0; j < 5; j++) { const y = 0.74 + j * 0.23; flowers(iso, 0.18, y, 1.82, y + 0.09, beds[j], 20 + j, 0.075, 2 + (j % 2)); }
    }),
  ],
  fishing: [
    (iso, _v, lv) => {
      if (lv === 5) { // a lighthouse at the back of the dock
        iso.stoneBox(0.62, 0.06, 0.92, 0.36, 4, 14); for (let k = 0; k < 4; k++) { const c = k % 2 ? ROOF_RED : MARBLE; iso.box(0.65, 0.09, 0.89, 0.33, 14 + k * 8, 22 + k * 8, null, c[1], c[2]); }
        iso.box(0.62, 0.06, 0.92, 0.36, 46, 48, WOOD[0], WOOD[1], WOOD[2]); iso.box(0.69, 0.13, 0.85, 0.29, 48, 55, null, LAMP, [226, 196, 110]); iso.pyramid(0.66, 0.1, 0.88, 0.32, 55, 9, ROOF_RED, 0.03);
      }
      ART.fishing.draw(iso, 0);
      if (lv === 4) { iso.ln([0.12, 0.7, 5], [0.12, 0.7, 24], WOOD[2]); iso.ln([0.12, 0.7, 24], [0.34, 0.92, 19], WOOD[1]); iso.ln([0.34, 0.92, 19], [0.34, 0.92, 11], [70, 60, 50]); }
      boat(iso, 1.0, 0.42, [176, 70, 56], [244, 238, 220], 0.85); boat(iso, 0.36, 1.0, [70, 110, 160], [240, 206, 120], 0.85);
      if (lv >= 4) boat(iso, 0.98, 0.98, [90, 130, 80], [226, 130, 110], 0.85);
      crate(iso, 0.2, 0.68, [150, 190, 214], 5);
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 20 + k * 4;
      for (const [x, y] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]] as XY[]) iso.ln([x, y, 0], [x, y, 4], WOOD[3]);
      iso.box(0.06, 0.06, 0.94, 0.94, 3, 5, WOOD[0], WOOD[1], WOOD[2]);
      iso.stoneBox(0.12, 0.12, 0.74, 0.62, 5, h, BRICK);
      iso.poly([[0.2, 0.62, 5], [0.38, 0.62, 5], [0.38, 0.62, 14], [0.29, 0.62, 16], [0.2, 0.62, 14]], [70, 44, 40]); iso.pt([0.27, 0.62, 7], [255, 170, 60]); iso.pt([0.3, 0.62, 7], [255, 210, 90]); iso.pt([0.29, 0.62, 9], [255, 130, 50]);
      iso.window('L', 0.5, 0.62, 10, 0.16, 5, true); iso.window('R', 0.28, 0.74, 10, 0.16, 5);
      iso.gableRoof(0.12, 0.12, 0.74, 0.62, h, h + 10, ROOF_SLATE, 'x', 0.06, [BRICK[1], BRICK[2]]);
      chimney(iso, 0.2, 0.2, h + 2, h + 22); if (lv >= 4) chimney(iso, 0.54, 0.2, h + 2, h + 18);
      // golden fish hung in rows
      for (let r = 0; r < Math.min(2, k + 1); r++) { const y = 0.76 + r * 0.12; iso.ln([0.14, y, 5], [0.14, y, 17], WOOD[2]); iso.ln([0.7, y, 5], [0.7, y, 17], WOOD[2]); iso.ln([0.14, y, 17], [0.7, y, 17], WOOD[1]); for (let x = 0.2; x < 0.68; x += 0.08) { iso.ln([x, y, 16], [x, y, 12], [222, 160, 70]); iso.pt([x, y, 12], [180, 110, 50]); } }
      if (lv === 5) { awning(iso, 0.74, 0.96, 0.7, 20, [80, 130, 180], 0.2); iso.box(0.76, 0.7, 0.94, 0.9, 5, 10, [230, 190, 110], WOOD[0], WOOD[1]); }
      crate(iso, 0.78, 0.3, [222, 160, 70], 5);
    },
  ],
  farm: [
    field('farm', (iso, lv) => {
      const k = lv - 3;
      barn(iso, 0.12, 0.12, 0.72 + k * 0.06, 0.62, 18 + k * 3, 31 + k * 4, [[184, 72, 54], [142, 52, 42]], ROOF_AMBER);
      for (let i = 0; i <= k; i++) silo(iso, 0.94 + i * 0.34, 0.12, 24 + k * 4 - i * 3, CREAM, ROOF_RED);
      for (const [x, y] of ([[1.65, 0.75], [0.4, 1.0], [1.1, 1.15], [0.45, 1.65], [1.65, 1.6], [1.05, 1.72], [0.75, 1.32]] as XY[]).slice(0, 3 + k * 2)) haystack(iso, x, y, 0.14);
      if (lv === 5) { const [px, py] = iso.P(1.35, 0.72); iso.b.rect(px - 7, py - 7, px + 6, py - 2, C(WOOD[1])); iso.b.rect(px - 6, py - 12, px + 5, py - 7, C(THATCH[0])); iso.b.line(px - 6, py - 8, px + 5, py - 8, C(THATCH[2])); for (const dx of [-5, 4]) iso.b.ellipse(px + dx - 2, py - 3, px + dx + 2, py + 1, C(WOOD[3])); }
    }),
    field('farm', (iso, lv) => {
      const k = lv - 3, blue: RGB[] = [[206, 220, 232], [172, 188, 204], [136, 150, 170], [104, 116, 136]];
      iso.stoneBox(0.12, 0.12, 0.7, 0.6, 0, 15 + k * 3, blue); iso.door('L', 0.3, 0.6, 0.22, 10, WOOD[1]); iso.window('R', 0.28, 0.7, 7, 0.15, 5, true);
      iso.gableRoof(0.12, 0.12, 0.7, 0.6, 15 + k * 3, 26 + k * 4, ROOF_BLUE, 'y', 0.08, blue);
      // sun stones on pillars keep the ground warm
      const suns: XY[] = [[1.3, 0.42], [0.55, 1.35], [1.45, 1.4]];
      for (const [x, y] of suns.slice(0, k + 1)) { iso.stoneBox(x - 0.09, y - 0.09, x + 0.09, y + 0.09, 0, 12 + k * 3, blue); const [px, py] = iso.P(x, y, 15 + k * 3); iso.b.ellipse(px - 4, py - 4, px + 3, py + 3, C([250, 170, 60])); iso.b.ellipse(px - 3, py - 3, px + 2, py + 2, C([255, 214, 100])); iso.b.set(px - 1, py - 1, C([255, 250, 210])); iso.sparkles.push([px, py - 3]); }
      for (const [x, y] of [[1.65, 0.8], [0.9, 0.9]] as XY[]) haystack(iso, x, y, 0.11);
      if (lv === 5) { silo(iso, 0.84, 0.12, 30, blue, ROOF_BLUE); ball(iso, 0.99, 0.27, 41); }
    }),
  ],
  cattle: [
    field('cattle', (iso, lv) => {
      const k = lv - 3;
      barn(iso, 0.12, 0.12, 0.8 + k * 0.08, 0.66, 19 + k * 4, 33 + k * 5, [[184, 72, 54], [142, 52, 42]], ROOF_SLATE);
      // a wind pump over the water
      if (lv >= 4) { for (const [x, y] of [[1.3, 0.16], [1.5, 0.16], [1.3, 0.36], [1.5, 0.36]] as XY[]) iso.ln([x, y, 0], [1.4, 0.26, 30], WOOD[2]); sails(iso, 1.4, 0.4, 30, 9, CREAM[0], 10, 6); }
      if (lv === 5) barn(iso, 0.12, 0.86, 0.5, 1.3, 12, 20, [[184, 72, 54], [142, 52, 42]], ROOF_SLATE);
      iso.box(1.25, 0.6, 1.8, 0.74, 0, 4, WATER[3], WOOD[1], WOOD[2]);
      haystack(iso, 1.7, 0.36); haystack(iso, 1.65, 1.6, 0.14); if (lv >= 4) haystack(iso, 1.35, 1.72, 0.14);
    }),
    field('cattle', (iso, lv) => {
      const k = lv - 3, blue: RGB[] = [[236, 240, 240], [196, 206, 212]], CHEESE: RGB[] = [[255, 220, 110], [240, 190, 70], [204, 148, 50]];
      barn(iso, 0.12, 0.12, 0.74 + k * 0.06, 0.62, 17 + k * 3, 29 + k * 4, blue, ROOF_BLUE, [90, 130, 180]);
      // the cheese room, with wheels on shelves outside
      iso.stoneBox(1.04, 0.12, 1.5 + k * 0.08, 0.52, 0, 13 + k * 3, CREAM); iso.door('L', 1.1, 0.52, 0.15, 8, [90, 130, 180]); iso.window('L', 1.32, 0.52, 5, 0.14, 5, true); iso.gableRoof(1.04, 0.12, 1.5 + k * 0.08, 0.52, 13 + k * 3, 21 + k * 3, ROOF_AMBER, 'x', 0.06, CREAM);
      const wheel = (x: number, y: number, z: number, s = 0.17) => { iso.box(x, y, x + s, y + s, z, z + 3, CHEESE[0], CHEESE[1], CHEESE[2]); iso.pt([x + s / 2, y + s, z + 1], CHEESE[2]); };
      for (let i = 0; i <= k + 1; i++) { wheel(1.06 + i * 0.2, 0.62, 0); if (i <= k) wheel(1.1 + i * 0.2, 0.62, 3); if (i < k) wheel(1.16 + i * 0.2, 0.62, 6); }
      for (let i = 0; i < 2 + k; i++) { const x = 0.2 + i * 0.13; iso.box(x, 0.72, x + 0.09, 0.81, 0, 6, [240, 244, 246], [206, 214, 222], [160, 170, 184]); }
      if (lv === 5) { iso.ln([1.72, 0.8, 0], [1.72, 0.8, 16], WOOD[2]); const [px, py] = iso.P(1.72, 0.8, 19); iso.b.poly([[px - 8, py + 3], [px + 7, py - 1], [px + 7, py + 6], [px - 8, py + 6]], C(CHEESE[1])); iso.b.poly([[px - 8, py + 3], [px + 2, py - 4], [px + 7, py - 1]], C(CHEESE[0])); iso.b.set(px - 1, py + 4, C(CHEESE[2])); iso.b.set(px + 4, py + 2, C(CHEESE[2])); iso.b.set(px + 3, py + 5, C(CHEESE[2])); }
    }),
  ],
  windmill: [
    (iso, _v, lv) => {
      const k = lv - 3, h = 42 + k * 7, s = 0.34;
      iso.stoneBox(0.5 - s, 0.5 - s, 0.5 + s, 0.5 + s, 0, 10);
      walls(iso, 0.5 - s + 0.03, 0.5 - s + 0.03, 0.5 + s - 0.03, 0.5 + s - 0.03, 10, h, PLASTER[0], PLASTER[1]);
      const e = 0.5 + s - 0.03; iso.door('L', 0.4, 0.5 + s, 0.2, 9, WOOD[1]);
      for (let z = 22; z <= h; z += 10) { iso.ln([0.2, e, z], [e, e, z], TIMBER[0]); iso.ln([e, 0.2, z], [e, e, z], TIMBER[1]); iso.window('R', 0.42, e, z - 8, 0.14, 5, z < 30); }
      // a gallery to stand on
      iso.box(0.08, 0.08, 0.92, 0.92, 20, 22, WOOD[0], WOOD[1], WOOD[2]); for (const u of [0.1, 0.36, 0.64, 0.92]) { iso.ln([u, 0.92, 22], [u, 0.92, 26], WOOD[2]); iso.ln([0.92, u, 22], [0.92, u, 26], WOOD[2]); } iso.ln([0.08, 0.92, 26], [0.92, 0.92, 26], WOOD[0]); iso.ln([0.92, 0.08, 26], [0.92, 0.92, 26], WOOD[1]);
      iso.pyramid(0.5 - s, 0.5 - s, 0.5 + s, 0.5 + s, h, 14, [ROOF_AMBER, ROOF_RED, ROOF_BLUE][k], 0.06);
      sails(iso, 0.5, 0.94, h - 4, 21 + k, [CREAM[0], CREAM[0], [250, 214, 120] as RGB][k], 25, lv === 5 ? 6 : 4);
      if (lv === 5) flag(iso, 0.5, 0.5, h + 13, [200, 60, 60], 9);
      for (let i = 0; i < 2 + k; i++) iso.box(0.62 + (i % 2) * 0.16, 0.88 + Math.floor(i / 2) * 0.02, 0.75 + (i % 2) * 0.16, 0.99, Math.floor(i / 2) * 5, 5 + Math.floor(i / 2) * 5, CREAM[0], CREAM[1], CREAM[2]);
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 32 + k * 7;
      iso.stoneBox(0.12, 0.12, 0.88, 0.88, 0, 8); iso.stoneBox(0.18, 0.18, 0.82, 0.82, 8, h);
      arch(iso, 0.4, 0.82, 0, 0.2, 9, WOOD[2]); iso.window('L', 0.26, 0.82, 17, 0.12, 6, true); iso.window('R', 0.42, 0.82, 17, 0.14, 6, true); if (lv >= 4) iso.window('R', 0.42, 0.82, 29, 0.14, 6);
      iso.box(0.14, 0.14, 0.86, 0.86, h, h + 2, STONE[0], STONE[1], STONE[2]); iso.merlons(0.14, 0.14, 0.86, 0.86, h + 2);
      iso.pyramid(0.28, 0.28, 0.72, 0.72, h + 3, 13, [ROOF_SLATE, ROOF_SLATE, ROOF_GREEN][k], 0.05);
      sails(iso, 0.5, 0.92, h - 7, 17 + k * 2, [214, 200, 170], 45);
      // spare millstones leaning on the wall
      for (let i = 0; i <= k; i++) { const [px, py] = iso.P(0.97 - i * 0.02, 0.24 + i * 0.26, 5); iso.b.ellipse(px - 3, py - 5, px + 3, py + 5, C(STONE[1])); iso.b.ellipse(px - 2, py - 4, px + 2, py + 4, C(STONE[0])); iso.b.set(px, py, C(STONE[3])); iso.b.line(px, py - 4, px, py - 2, C(STONE[2])); iso.b.line(px, py + 2, px, py + 4, C(STONE[2])); }
      if (lv === 5) { flag(iso, 0.5, 0.5, h + 15, [84, 150, 90], 9); lamp(iso, 0.2, 0.98); lamp(iso, 0.8, 0.98); }
    },
  ],
  bakery: [
    (iso, _v, lv) => {
      const k = lv - 3, h = 28 + k * 7;
      iso.stoneBox(0.08, 0.1, 0.92, 0.86, 0, 5); iso.stoneBox(0.08, 0.1, 0.92, 0.86, 5, h, BRICK);
      iso.door('L', 0.16, 0.86, 0.2, 10, WOOD[1]); windows(iso, 'L', [0.48, 0.7], 0.86, 8, 0.16, 6); for (let z = 20; z < h - 6; z += 10) { windows(iso, 'L', [0.18, 0.44, 0.7], 0.86, z, 0.14, 6, z < 25); windows(iso, 'R', [0.26, 0.58], 0.92, z, 0.14, 6, z > 25); } windows(iso, 'R', [0.4], 0.92, 8, 0.16, 6);
      chimney(iso, 0.62, 0.2, h, h + 24, BRICK, 0.18);
      iso.gableRoof(0.08, 0.1, 0.92, 0.86, h, h + 13, ROOF_AMBER, 'x', 0.08, [BRICK[1], BRICK[2]]);
      chimney(iso, 0.66, 0.24, h + 8, h + 24, BRICK, 0.18); if (lv >= 4) chimney(iso, 0.2, 0.24, h + 8, h + 21, BRICK, 0.18);
      awning(iso, 0.42, 0.92, 0.86, 18, [214, 130, 60]);
      // tables of loaves
      iso.box(0.46, 0.9, 0.92, 1.0, 0, 4, WOOD[0], WOOD[1], WOOD[2]); for (let x = 0.5; x < 0.9; x += 0.08) { iso.pt([x, 0.95, 5], [206, 140, 66]); iso.pt([x, 0.95, 5], [232, 176, 96], 1, 0); }
      if (lv === 5) { const [px, py] = iso.P(0.5, 0.86, h - 2); iso.b.ellipse(px - 7, py - 4, px + 7, py + 3, C([170, 104, 48])); iso.b.ellipse(px - 6, py - 4, px + 6, py + 1, C([226, 168, 88])); for (const d of [-3, 0, 3]) iso.b.line(px + d, py - 3, px + d + 1, py - 1, C([250, 214, 140])); }
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 20 + k * 5, PINK: RGB[] = [[250, 214, 214], [224, 176, 182]];
      iso.stoneBox(0.1, 0.12, 0.9, 0.84, 0, 4, CREAM); walls(iso, 0.1, 0.12, 0.9, 0.84, 4, h, PINK[0], PINK[1]);
      iso.ln([0.1, 0.84, h], [0.9, 0.84, h], [255, 250, 244]); iso.ln([0.9, 0.12, h], [0.9, 0.84, h], [240, 226, 222]);
      iso.door('L', 0.16, 0.84, 0.18, 9, [120, 180, 170]); iso.window('L', 0.44, 0.84, 6, 0.36, 7, true); windows(iso, 'R', [0.26, 0.54], 0.9, 7, 0.16, 6);
      iso.gableRoof(0.1, 0.12, 0.9, 0.84, h, h + 11, ROOF_PINK, 'x', 0.08, PINK); chimney(iso, 0.18, 0.24, h + 5, h + 16, CREAM);
      // icing along the edge, and a cake on the roof that grows a tier each level
      for (let u = 0.04; u < 0.98; u += 0.08) { iso.pt([u, 0.92, h - 1], [255, 250, 244]); if (Math.round(u * 100) % 3) iso.pt([u, 0.92, h - 2], [255, 250, 244]); }
      const tiers: RGB[] = [[250, 240, 220], [246, 176, 190], [170, 220, 210]]; const [px, base] = iso.P(0.56, 0.5, h + 9); let py = base;
      for (let t = k; t >= 0; t--) { const w = 4 + t * 3; iso.b.rect(px - w, py - 5, px + w, py, C(tiers[t])); iso.b.line(px - w, py, px + w, py, C(lighten(tiers[t], -40))); iso.b.line(px - w, py - 5, px + w, py - 5, C([255, 252, 246])); for (let x = -w + 1; x < w; x += 3) iso.b.set(px + x, py - 4, C([255, 252, 246])); py -= 6; }
      iso.b.rect(px - 1, py - 1, px + 1, py + 1, C([214, 50, 60])); iso.b.set(px - 1, py - 1, C([250, 140, 140])); iso.b.line(px, py - 3, px + 1, py - 2, C(LEAF[2]));
      awning(iso, 0.4, 0.88, 0.84, 17, [232, 120, 150]);
      if (lv >= 4) { crate(iso, 0.44, 0.86, [246, 176, 190]); crate(iso, 0.66, 0.86, [250, 226, 140]); }
      if (lv === 5) { lamp(iso, 0.08, 0.98); lamp(iso, 0.94, 0.98); }
    },
  ],

  // -------------------------------------------------------------- crafts
  lumber: [
    (iso, _v, lv) => {
      const k = lv - 3, h = 14 + k * 4;
      walls(iso, 0.06, 0.06, 0.6, 0.5, 0, h, WOOD[1], WOOD[2], 3); iso.door('L', 0.14, 0.5, 0.18, 8, WOOD[3]); iso.window('L', 0.4, 0.5, 5, 0.13, 5, true); iso.window('R', 0.2, 0.6, 5, 0.14, 5);
      iso.gableRoof(0.06, 0.06, 0.6, 0.5, h, h + 10, ROOF_GREEN, 'x', 0.07, [WOOD[1], WOOD[2]]);
      // a crane that lifts the trunks
      if (lv >= 4) { iso.ln([0.8, 0.14, 0], [0.8, 0.14, 38], WOOD[2]); iso.ln([0.82, 0.14, 0], [0.82, 0.14, 38], WOOD[1]); iso.ln([0.8, 0.14, 38], [0.8, 0.72, 34], WOOD[1]); iso.ln([0.8, 0.14, 28], [0.8, 0.4, 36], WOOD[2]); iso.ln([0.8, 0.72, 34], [0.8, 0.72, 24], [70, 60, 50]); iso.box(0.68, 0.68, 0.92, 0.76, 20, 24, WOOD[0], WOOD[1], WOOD[2]); }
      const pile = (y0: number, rows: number) => { for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) { const a = y0 + i * 0.1 + r * 0.05; iso.box(0.3, a, 0.94, a + 0.1, r * 4, r * 4 + 4, WOOD[0], WOOD[1], WOOD[1]); iso.ln([0.3, a + 0.1, r * 4], [0.94, a + 0.1, r * 4], WOOD[3]); iso.ln([0.3, a, r * 4 + 4], [0.94, a, r * 4 + 4], WOOD[2]); const [px, py] = iso.P(0.94, a + 0.05, r * 4 + 2); iso.b.set(px, py, C([232, 196, 136])); iso.b.set(px - 1, py, C([206, 160, 106])); } };
      pile(0.58, 3 + (lv === 5 ? 1 : 0)); if (lv === 5) flag(iso, 0.33, 0.28, h + 10, [84, 150, 90], 9);
      for (let i = 0; i <= k; i++) iso.box(0.04, 0.6 + i * 0.13, 0.22, 0.7 + i * 0.13, 0, 4 + i, [232, 196, 136], WOOD[1], WOOD[2]);
    },
    (iso, _v, lv) => {
      // a house in a great old tree
      const k = lv - 3, [tx, ty] = iso.P(0.5, 0.42), z = 16 + k * 3;
      flowers(iso, 0.1, 0.1, 0.9, 0.9, [FLOWERS[0], FLOWERS[1], LEAF[4]], 12, 0.17, 1);
      const crown = (dx: number, dy: number, r: number) => { iso.b.ellipse(tx + dx - r, ty - z - 16 + dy - r + 2, tx + dx + r, ty - z - 16 + dy + r - 2, C(LEAF[1])); iso.b.ellipse(tx + dx - r, ty - z - 18 + dy - r + 2, tx + dx + r - 3, ty - z - 18 + dy + r - 4, C(LEAF[2])); iso.b.ellipse(tx + dx - r + 2, ty - z - 20 + dy - r + 3, tx + dx + 1, ty - z - 20 + dy, C(LEAF[3])); };
      crown(-9 - k, 4, 8 + k); crown(10 + k, 3, 8 + k);
      iso.b.poly([[tx - 6, ty + 5], [tx - 3, ty - z - 12], [tx + 3, ty - z - 12], [tx + 7, ty + 5]], C(WOOD[2])); iso.b.poly([[tx - 5, ty + 5], [tx - 2, ty - z - 12], [tx, ty - z - 12], [tx + 1, ty + 5]], C(WOOD[1])); iso.b.line(tx - 9, ty + 6, tx - 4, ty + 1, C(WOOD[2])); iso.b.line(tx + 10, ty + 6, tx + 5, ty + 1, C(WOOD[3]));
      crown(0, -7 - k * 2, 11 + k * 2);
      iso.box(0.2, 0.3, 0.86, 0.86, z, z + 2, WOOD[0], WOOD[1], WOOD[2]);
      walls(iso, 0.3, 0.36, 0.76, 0.74, z + 2, z + 14, WOOD[0], WOOD[1], 3); iso.poly([[0.38, 0.74, z + 2], [0.52, 0.74, z + 2], [0.52, 0.74, z + 10], [0.38, 0.74, z + 10]], WOOD[3]); iso.window('L', 0.58, 0.74, z + 5, 0.13, 5, true); iso.window('R', 0.48, 0.76, z + 5, 0.14, 5, true);
      iso.gableRoof(0.3, 0.36, 0.76, 0.74, z + 14, z + 23, ROOF_GREEN, 'x', 0.07, [WOOD[0], WOOD[1]]);
      for (const u of [0.22, 0.44, 0.65, 0.86]) { iso.ln([u, 0.86, z + 2], [u, 0.86, z + 6], WOOD[2]); iso.ln([0.86, u + 0.05, z + 2], [0.86, u + 0.05, z + 6], WOOD[2]); } iso.ln([0.2, 0.86, z + 6], [0.86, 0.86, z + 6], WOOD[0]); iso.ln([0.86, 0.3, z + 6], [0.86, 0.86, z + 6], WOOD[1]);
      for (const x of [0.28, 0.36]) iso.ln([x, 0.9, 0], [x, 0.87, z + 2], WOOD[3]); for (let q = 2; q < z; q += 3) iso.ln([0.28, 0.89, q], [0.36, 0.89, q], WOOD[1]);
      if (lv >= 4) { crown(16, 12, 6); crown(-17, 13, 6); }
      if (lv === 5) for (const [x, y, q] of [[0.2, 0.86, z - 3], [0.55, 0.86, z - 5], [0.86, 0.86, z - 3], [0.86, 0.5, z - 5]] as P3[]) { const [px, py] = iso.P(x, y, q); iso.b.rect(px - 1, py - 1, px + 1, py + 1, C(LAMP)); iso.b.set(px, py - 2, C(WOOD[3])); iso.sparkles.push([px, py]); }
    },
  ],
  quarry: [
    (iso, _v, lv) => {
      const k = lv - 3;
      // stepped rock at the back
      iso.stoneBox(0.06, 0.06, 0.6, 0.46, 0, 14 + k * 5, ROCK); iso.stoneBox(0.06, 0.06, 0.38, 0.34, 14 + k * 5, 24 + k * 7, ROCK); iso.pt([0.3, 0.46, 9], LEAF[3]); iso.pt([0.32, 0.46, 9], LEAF[2]);
      if (lv === 5) { iso.stoneBox(0.6, 0.06, 0.94, 0.3, 0, 16, ROCK); }
      const crane = (x: number, y: number, h: number) => { iso.ln([x - 0.12, y - 0.02, 0], [x, y, h], WOOD[2]); iso.ln([x + 0.02, y - 0.12, 0], [x, y, h], WOOD[1]); iso.ln([x + 0.1, y + 0.1, 0], [x, y, h], WOOD[2]); const [px, py] = iso.P(x, y, h); iso.b.line(px + 5, py - 2, px - 14, py - 5, C(WOOD[3])); iso.b.line(px + 5, py - 1, px - 14, py - 4, C(WOOD[1])); iso.b.line(px + 5, py, px - 14, py - 3, C(WOOD[0])); iso.b.line(px - 13, py - 3, px - 13, py + 9, C([70, 60, 50])); iso.b.rect(px - 17, py + 9, px - 10, py + 14, C(STONE[1])); iso.b.line(px - 17, py + 9, px - 10, py + 9, C(STONE[0])); iso.b.line(px - 10, py + 9, px - 10, py + 14, C(STONE[3])); };
      crane(0.72, 0.4, 32 + k * 5);
      for (const [x, y, z] of ([[0.1, 0.58, 0], [0.32, 0.58, 0], [0.1, 0.78, 0], [0.32, 0.78, 0], [0.2, 0.66, 6], [0.66, 0.74, 0], [0.4, 0.68, 6], [0.28, 0.7, 12]] as P3[]).slice(0, 4 + k * 2)) iso.stoneBox(x, y, x + 0.2, y + 0.18, z, z + 6);
            iso.box(0.72, 0.56, 0.94, 0.72, 2, 7, STONE[0], WOOD[1], WOOD[2]); const [px, py] = iso.P(0.83, 0.72, 2); iso.b.ellipse(px - 2, py - 1, px + 2, py + 2, C(WOOD[3]));
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 20 + k * 6;
      // a rocky hill with a way in, and crystals growing out of it
      iso.stoneBox(0.06, 0.06, 0.88, 0.6, 0, h - 6, ROCK); iso.stoneBox(0.14, 0.1, 0.7, 0.46, h - 6, h + 2, ROCK); iso.pyramid(0.22, 0.14, 0.6, 0.4, h + 2, 8, ROCK, 0.02);
      const spots: P3[] = [[0.78, 0.2, h - 6], [0.2, 0.52, h - 6], [0.66, 0.52, h - 6], [0.4, 0.28, h + 8], [0.8, 0.44, h - 6], [0.94, 0.3, 0], [0.12, 0.8, 0]];
      spots.slice(0, 3 + k * 2).forEach(([x, y, z], i) => { crystal(iso, x, y, z, 9 + k * 2 + (i % 2) * 3, GEMS[i % 4]); iso.sparkles.push(iso.P(x, y, z + 8)); });
      iso.box(0.28, 0.6, 0.34, 0.66, 0, 13, null, WOOD[0], WOOD[1]); iso.box(0.58, 0.6, 0.64, 0.66, 0, 13, null, WOOD[0], WOOD[1]); iso.poly([[0.34, 0.6, 0], [0.58, 0.6, 0], [0.58, 0.6, 12], [0.34, 0.6, 12]], [34, 26, 38]); iso.box(0.25, 0.6, 0.67, 0.67, 12, 15, WOOD[0], WOOD[1], WOOD[2]); iso.pt([0.46, 0.66, 10], LAMP); iso.pt([0.46, 0.66, 9], [255, 200, 90]);
      iso.ln([0.4, 0.62, 0], [0.4, 1.0, 0], [70, 66, 74]); iso.ln([0.52, 0.62, 0], [0.52, 1.0, 0], [70, 66, 74]); for (let y = 0.68; y < 1; y += 0.08) iso.ln([0.36, y, 0], [0.56, y, 0], WOOD[2]);
      iso.box(0.37, 0.78, 0.55, 0.94, 2, 7, [60, 50, 60], WOOD[1], WOOD[2]); crystal(iso, 0.42, 0.84, 7, 5, GEMS[0]); crystal(iso, 0.5, 0.88, 7, 5, GEMS[1]);
      if (lv >= 4) { crate(iso, 0.72, 0.72, GEMS[2][0]); lamp(iso, 0.94, 0.94); } if (lv === 5) { crate(iso, 0.74, 0.9, GEMS[3][0]); lamp(iso, 0.08, 0.96); }
    },
  ],
  sawmill: [
    (iso, _v, lv) => {
      const k = lv - 3, h = 20 + k * 6;
      iso.stoneBox(0.08, 0.08, 0.8, 0.56, 0, 6); walls(iso, 0.08, 0.08, 0.8, 0.56, 6, h, WOOD[0], WOOD[1], 3);
      iso.poly([[0.16, 0.56, 0], [0.52, 0.56, 0], [0.52, 0.56, 13], [0.16, 0.56, 13]], WOOD[3]); const [sx, sy] = iso.P(0.34, 0.6, 8); iso.b.ellipse(sx - 5, sy - 5, sx + 5, sy + 5, C(STONE[2])); iso.b.ellipse(sx - 4, sy - 4, sx + 4, sy + 4, C(STONE[0])); iso.b.set(sx, sy, C(STONE[3]));
      iso.window('L', 0.6, 0.56, 8, 0.14, 5, true); if (lv >= 4) windows(iso, 'L', [0.2, 0.55], 0.56, 19, 0.14, 5); if (lv === 5) { iso.window('R', 0.2, 0.8, 22, 0.14, 5, true); }
      iso.gableRoof(0.08, 0.08, 0.8, 0.56, h, h + 12, ROOF_RED, 'x', 0.07, [WOOD[0], WOOD[1]]); if (lv === 5) chimney(iso, 0.2, 0.2, h + 6, h + 18);
      const wheel = (x: number, y: number, r: number) => { const [px, py] = iso.P(x, y, r + 1); const w = Math.round(r * 0.55); iso.b.ellipse(px - w, py - r, px + w, py + r, C(WOOD[3])); iso.b.ellipse(px - w + 2, py - r + 2, px + w - 2, py + r - 2, C(WOOD[1])); iso.b.line(px, py - r + 1, px, py + r - 1, C(WOOD[3])); iso.b.line(px - w + 1, py - r / 2, px + w - 1, py + r / 2, C(WOOD[3])); iso.b.line(px - w + 1, py + r / 2, px + w - 1, py - r / 2, C(WOOD[3])); iso.b.set(px, py, C(GOLD[1])); };
      wheel(0.88, 0.3, 11 + k); if (lv === 5) wheel(0.9, 0.66, 9);
      for (let i = 0; i < 2 + k; i++) for (let z = 0; z < 3 + k; z++) iso.box(0.06 + i * 0.22, 0.7 + (i % 2) * 0.04, 0.25 + i * 0.22, 0.94, z * 2, z * 2 + 2, [226, 180, 118], z % 2 ? [208, 162, 104] : [186, 140, 88], z % 2 ? [182, 136, 88] : [160, 116, 72]);
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 18 + k * 8;
      iso.stoneBox(0.1, 0.1, 0.9, 0.7, 0, 4); iso.timberWalls(0.1, 0.1, 0.9, 0.7, 4, h, k ? 2 : 1); iso.door('L', 0.16, 0.7, 0.18, 9, [90, 130, 120]); iso.window('L', 0.44, 0.7, 6, 0.34, 7, true); iso.window('R', 0.3, 0.9, 6, 0.18, 6, true); if (k) { windows(iso, 'L', [0.2, 0.6], 0.7, h - 9, 0.15, 5, lv === 5); iso.window('R', 0.3, 0.9, h - 9, 0.15, 5); }
      iso.gableRoof(0.1, 0.1, 0.9, 0.7, h, h + 12, ROOF_AMBER, 'x'); chimney(iso, 0.2, 0.2, h + 6, h + 16, STONE);
      awning(iso, 0.42, 0.88, 0.7, 17, [90, 130, 120]);
      const chair = (x: number, y: number, c: RGB) => { iso.box(x, y, x + 0.11, y + 0.11, 0, 4, lighten(c, 24), c, lighten(c, -24)); iso.box(x, y, x + 0.11, y + 0.03, 4, 10, c, c, lighten(c, -24)); };
      const table = (x: number, y: number) => { for (const [a, b] of [[0, 0.16], [0.24, 0.16], [0.24, 0]] as XY[]) iso.ln([x + a, y + b, 0], [x + a, y + b, 5], WOOD[3]); iso.box(x - 0.02, y - 0.02, x + 0.27, y + 0.18, 5, 7, [232, 186, 120], [196, 150, 96], WOOD[1]); iso.pt([x + 0.12, y + 0.08, 8], FLOWERS[2]); iso.pt([x + 0.12, y + 0.08, 7], LEAF[3]); };
      chair(0.1, 0.84, WOOD[1]); table(0.28, 0.8); chair(0.62, 0.84, [170, 90, 80]); if (lv >= 4) iso.box(0.8, 0.8, 0.94, 0.94, 0, 12, [232, 186, 120], [196, 150, 96], WOOD[1]);
      if (lv === 5) { iso.ln([0.87, 0.94, 0], [0.87, 0.94, 12], WOOD[3]); iso.pt([0.84, 0.94, 6], GOLD[2]); iso.pt([0.9, 0.94, 6], GOLD[2]); const [px, py] = iso.P(0.26, 0.71, h - 1); iso.b.rect(px - 4, py - 3, px + 4, py + 3, C(WOOD[3])); iso.b.line(px - 2, py + 1, px + 2, py - 1, C(STONE[0])); iso.b.set(px + 2, py - 2, C(GOLD[2])); flag(iso, 0.5, 0.4, h + 12, [90, 160, 150], 9); }
    },
  ],
  pasture: [
    field('pasture', (iso, lv) => {
      const k = lv - 3;
      barn(iso, 0.12, 0.12, 0.76 + k * 0.08, 0.6, 15 + k * 4, 27 + k * 5, [[120, 160, 190], [92, 128, 158]], ROOF_BLUE);
      const n = [5, 9, 14][k]; let i = 0; for (let z = 0; z < 3 && i < n; z++) for (let q = 0; q < 5 - z && i < n; q++, i++) bale(iso, 1.1 + q * 0.16 + z * 0.08, 0.2, z * 5); for (let q = 0; i < n; q++, i++) bale(iso, 1.1 + q * 0.16, 0.38);
      iso.box(1.35, 0.66, 1.8, 0.78, 0, 3, WATER[3], WOOD[1], WOOD[2]);
      if (lv >= 4) { fence(iso, [0.2, 1.0], [0.7, 1.0], WHITEWOOD); fence(iso, [0.7, 0.75], [0.7, 1.0], WHITEWOOD); } if (lv === 5) barn(iso, 0.14, 1.2, 0.5, 1.6, 10, 18, [[120, 160, 190], [92, 128, 158]], ROOF_BLUE);
    }),
    field('pasture', (iso, lv) => {
      const k = lv - 3;
      iso.stoneBox(0.12, 0.12, 0.72, 0.58, 0, 4, CREAM); walls(iso, 0.12, 0.12, 0.72, 0.58, 4, 16 + k * 4, WHITEWOOD[0], WHITEWOOD[2]); arch(iso, 0.3, 0.58, 0, 0.22, 10, [150, 120, 170]); iso.window('R', 0.28, 0.72, 8, 0.15, 5, true);
      iso.gableRoof(0.12, 0.12, 0.72, 0.58, 16 + k * 4, 28 + k * 4, ROOF_PINK, 'y', 0.08, [WHITEWOOD[0], WHITEWOOD[2]]); if (lv === 5) ball(iso, 0.42, 0.62, 36);
      // skeins of dyed wool on racks
      const soft: RGB[] = [[244, 180, 190], [180, 200, 240], [250, 226, 160], [190, 226, 190], [214, 180, 236]];
      for (let r = 0; r <= Math.min(1, k); r++) { const y = 0.2 + r * 0.26; iso.ln([0.9, y, 0], [0.9, y, 14], WOOD[2]); iso.ln([1.75, y, 0], [1.75, y, 14], WOOD[2]); iso.ln([0.9, y, 14], [1.75, y, 14], WOOD[1]); for (let q = 0; q < 6; q++) { const x = 0.95 + q * 0.13; iso.poly([[x, y, 13], [x + 0.09, y, 13], [x + 0.09, y, 6], [x, y, 6]], soft[(q + r * 2) % 5]); iso.ln([x + 0.09, y, 13], [x + 0.09, y, 6], lighten(soft[(q + r * 2) % 5], -36)); } }
      soft.slice(0, 2 + k).forEach((c, q) => { const [px, py] = iso.P(0.95 + q * 0.17, 0.72, 3); iso.b.ellipse(px - 3, py - 3, px + 2, py + 2, C(c)); iso.b.line(px - 2, py - 1, px + 1, py + 1, C(lighten(c, -34))); iso.b.set(px - 1, py - 2, C(lighten(c, 24))); });
      if (lv === 5) flowers(iso, 0.2, 1.7, 1.8, 1.8, [soft[0], soft[4], FLOWERS[0]], 31, 0.11);
    }),
  ],
  weaver: [
    (iso, _v, lv) => {
      const k = lv - 3, h = 27 + k * 7;
      iso.stoneBox(0.08, 0.1, 0.92, 0.84, 0, 13); arch(iso, 0.38, 0.84, 0, 0.22, 10, WOOD[2]); windows(iso, 'L', [0.14, 0.7], 0.84, 4, 0.14, 6); windows(iso, 'R', [0.24, 0.56], 0.92, 4, 0.14, 6);
      iso.timberWalls(0.08, 0.1, 0.92, 0.84, 13, h, 1 + Math.min(1, k)); for (let z = 17; z < h - 6; z += 10) { windows(iso, 'L', [0.16, 0.42, 0.68], 0.84, z, 0.15, 6, z < 25); windows(iso, 'R', [0.24, 0.56], 0.92, z, 0.15, 6, z > 25); }
      iso.gableRoof(0.08, 0.1, 0.92, 0.84, h, h + 14, ROOF_PURPLE, 'x', 0.09);
      // long banners of finished cloth
      CLOTHS.slice(0, 2 + k).forEach((c, i) => { const x = 0.1 + i * (0.78 / (2 + k - 0.9)) * 0.9; iso.poly([[x, 0.87, h - 2], [x + 0.11, 0.87, h - 2], [x + 0.11, 0.87, h - 18], [x + 0.055, 0.87, h - 21], [x, 0.87, h - 18]], c); iso.ln([x, 0.87, h - 5], [x + 0.11, 0.87, h - 5], GOLD[2]); });
      if (lv === 5) { flag(iso, 0.12, 0.47, h + 13, CLOTHS[0], 9); flag(iso, 0.88, 0.47, h + 13, CLOTHS[1], 9); }
      CLOTHS.slice(0, 3).forEach((c, i) => { iso.box(0.62 + i * 0.11, 0.9, 0.71 + i * 0.11, 0.99, 0, 5 + (i % 2) * 3, lighten(c, 24), c, lighten(c, -30)); });
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 20 + k * 8, W: RGB[] = [[196, 214, 210], [156, 178, 178]];
      iso.stoneBox(0.1, 0.12, 0.9, 0.74, 0, 4, CREAM); walls(iso, 0.1, 0.12, 0.9, 0.74, 4, h, W[0], W[1]);
      for (const z of [4, h]) { iso.ln([0.1, 0.74, z], [0.9, 0.74, z], GILT[2]); iso.ln([0.9, 0.12, z], [0.9, 0.74, z], GILT[3]); }
      iso.door('L', 0.42, 0.74, 0.17, 10, [130, 60, 80]); iso.window('L', 0.13, 0.74, 5, 0.25, 9, true); iso.window('L', 0.63, 0.74, 5, 0.25, 9, true); iso.window('R', 0.32, 0.9, 7, 0.2, 7, true);
      // clothes in the windows
      iso.poly([[0.21, 0.74, 6], [0.3, 0.74, 6], [0.28, 0.74, 11], [0.23, 0.74, 11]], CLOTHS[0]); iso.poly([[0.71, 0.74, 6], [0.8, 0.74, 6], [0.78, 0.74, 11], [0.73, 0.74, 11]], CLOTHS[1]);
      if (k) { windows(iso, 'L', [0.18, 0.44, 0.7], 0.74, h - 9, 0.13, 6, lv === 5); windows(iso, 'R', [0.24, 0.52], 0.9, h - 9, 0.13, 6); }
      if (lv === 5) iso.pyramid(0.1, 0.12, 0.9, 0.74, h, 15, ROOF_PINK, 0.08); else iso.gableRoof(0.1, 0.12, 0.9, 0.74, h, h + 11, ROOF_PINK, 'x', 0.08, W);
      if (lv === 5) ball(iso, 0.5, 0.43, h + 15);
      awning(iso, 0.1, 0.9, 0.74, 19, [150, 70, 100], 0.13);
      const dress = (x: number, y: number, c: RGB) => { const [px, py] = iso.P(x, y); iso.b.line(px, py - 3, px, py, C(WOOD[3])); iso.b.poly([[px - 4, py - 3], [px + 4, py - 3], [px + 1, py - 9], [px - 1, py - 9]], C(c)); iso.b.rect(px - 2, py - 13, px + 2, py - 9, C(lighten(c, 18))); iso.b.set(px, py - 14, C(WOOD[1])); iso.b.line(px - 4, py - 3, px + 4, py - 3, C(GOLD[2])); };
      dress(0.24, 0.94, CLOTHS[4]); if (lv >= 4) dress(0.76, 0.94, CLOTHS[2]); if (lv === 5) { lamp(iso, 0.06, 0.98); lamp(iso, 0.95, 0.95); }
    },
  ],
  alchemist: [
    (iso, _v, lv) => {
      const k = lv - 3, h = 30 + k * 9, P: RGB[] = [[196, 178, 210], [160, 142, 178], [124, 108, 146], [92, 80, 114]];
      iso.stoneBox(0.12, 0.12, 0.88, 0.8, 0, 18, P); iso.door('L', 0.2, 0.8, 0.2, 10, [150, 100, 40]); iso.window('L', 0.56, 0.8, 7, 0.18, 7, true); iso.window('R', 0.36, 0.88, 7, 0.18, 7, true);
      iso.box(0.1, 0.1, 0.9, 0.82, 18, 20, GILT[1], GILT[1], GILT[2]); iso.stoneBox(0.2, 0.2, 0.8, 0.74, 20, h, P); windows(iso, 'L', [0.3, 0.56], 0.74, h - 9, 0.13, 6); iso.window('R', 0.4, 0.8, h - 9, 0.13, 6, true); if (lv === 5) windows(iso, 'L', [0.3, 0.56], 0.74, 24, 0.13, 6);
      iso.pyramid(0.2, 0.2, 0.8, 0.74, h, 20, GILT, 0.09); ball(iso, 0.5, 0.47, h + 20); chimney(iso, 0.66, 0.26, h + 2, h + 18, P);
      // heaps of gold by the door
      const heap = (x: number, y: number, s: number) => { const [px, py] = iso.P(x, y); for (let r = 0; r < s; r++) { const w = s - r + 1; iso.b.rect(px - w, py - r, px + w, py - r, C(r % 2 ? GILT[1] : GILT[2])); } iso.b.set(px - 1, py - s, C(GILT[0])); iso.b.set(px + 1, py - s + 2, C([255, 250, 214])); iso.b.set(px - 2, py - 1, C(GILT[0])); };
      heap(0.62, 0.92, 4 + k); if (lv >= 4) heap(0.84, 0.9, 4 + k); if (lv === 5) heap(0.42, 0.95, 5);
      iso.sparkles.push(iso.P(0.62, 0.92, 7)); iso.sparkles.push(iso.P(0.5, 0.47, h + 20));
    },
    (iso, _v, lv) => {
      const k = lv - 3, h = 20 + k * 5, M: RGB[] = [[150, 176, 150], [120, 146, 124], [94, 118, 102], [72, 92, 84]];
      iso.stoneBox(0.12, 0.12, 0.88, 0.8, 0, h, M); iso.door('L', 0.18, 0.8, 0.19, 10, [80, 60, 130]); iso.window('L', 0.48, 0.8, 5, 0.3, 8, true); iso.window('R', 0.3, 0.88, 6, 0.2, 7, true);
      // bottles in the window
      ([[230, 90, 120], [90, 200, 230], [150, 220, 90]] as RGB[]).forEach((c, i) => { iso.pt([0.55 + i * 0.07, 0.8, 7], c); iso.pt([0.55 + i * 0.07, 0.8, 8], c); iso.pt([0.55 + i * 0.07, 0.8, 9], CREAM[0]); });
      iso.gableRoof(0.12, 0.12, 0.88, 0.8, h, h + 11, ROOF_GREEN, 'x', 0.08, M);
      // a giant flask on the roof, fuller at every level
      const [px, py] = iso.P(0.5, 0.46, h + 12), r = 8 + k * 2, fill: RGB[] = [[120, 220, 120], [90, 200, 230], [220, 120, 240]];
      iso.b.rect(px - 3, py - r * 2 - 6, px + 2, py - r, C([214, 236, 240])); iso.b.rect(px - 4, py - r * 2 - 8, px + 3, py - r * 2 - 6, C(WOOD[1]));
      iso.b.ellipse(px - r, py - r * 2, px + r, py, C([204, 230, 238])); iso.b.ellipse(px - r + 2, py - r * 2 + 6 - k * 2, px + r - 2, py - 2, C(fill[k])); iso.b.ellipse(px - r + 3, py - r - 2, px - 1, py - 4, C(lighten(fill[k], 40))); for (const [a, b] of [[2, -r], [4, -r + 3], [-1, -r - 2]]) iso.b.set(px + a, py + b, C([255, 255, 255]));
      iso.sparkles.push([px, py - r * 2 - 9]); iso.sparkles.push([px + 4, py - r]);
      const pot = (x: number, y: number, c: RGB) => { const [a, b] = iso.P(x, y, 3); iso.b.ellipse(a - 4, b - 3, a + 4, b + 3, C([50, 46, 54])); iso.b.ellipse(a - 3, b - 3, a + 3, b, C(c)); iso.b.set(a - 1, b - 2, C(lighten(c, 60))); };
      pot(0.95, 0.5, fill[k]); if (lv >= 4) { crate(iso, 0.5, 0.84, [230, 90, 120]); crate(iso, 0.7, 0.84, [90, 200, 230]); } if (lv === 5) { pot(0.1, 0.95, fill[1]); lamp(iso, 0.93, 0.95); }
    },
  ],

  // -------------------------------------------------------------- the village's own buildings
  well: [
    (iso, _v, lv) => { // Bath House
      const k = lv - 3, h = 16 + k * 5, top = k === 2 ? GILT : AZURE;
      iso.stoneBox(0.06, 0.06, 0.94, 0.64, 0, 3);
      walls(iso, 0.1, 0.1, 0.9, 0.6, 3, h, MARBLE[0], MARBLE[2]);
      for (const x of [0.17, 0.43, 0.69]) arch(iso, x, 0.6, 4, 0.14, h - 11, x === 0.43 ? [70, 110, 140] : LAMP);
      iso.window('R', 0.28, 0.9, h - 9, 0.14, 5, true);
      iso.ln([0.1, 0.6, h - 2], [0.9, 0.6, h - 2], AZURE[2]); iso.ln([0.9, 0.1, h - 2], [0.9, 0.6, h - 2], AZURE[3]);
      iso.box(0.07, 0.07, 0.93, 0.63, h, h + 2, MARBLE[0], MARBLE[1], MARBLE[2]);
      if (k) { dome(iso, 0.22, 0.24, h + 4, 4, AZURE); dome(iso, 0.78, 0.24, h + 4, 4, AZURE); }
      iso.stoneBox(0.34, 0.2, 0.66, 0.5, h + 2, h + 5, MARBLE); dome(iso, 0.5, 0.35, h + 8, 7 + k, top); ball(iso, 0.5, 0.35, h + 15 + k);
      iso.smoke.push(iso.P(0.5, 0.35, h + 20 + k));
      // the warm pool in front
      iso.stoneBox(0.08, 0.68, 0.92, 0.96, 0, 4, MARBLE); iso.poly([[0.13, 0.72, 4], [0.87, 0.72, 4], [0.87, 0.92, 4], [0.13, 0.92, 4]], WATER[3]);
      for (const x of [0.24, 0.46, 0.7]) iso.ln([x, 0.82, 4], [x + 0.1, 0.82, 4], WATER[5]);
      if (k) for (const x of [0.1, 0.9]) { iso.box(x - 0.04, 0.9, x + 0.04, 0.97, 4, 11, MARBLE[0], MARBLE[0], MARBLE[2]); if (k === 2) ball(iso, x, 0.94, 12); }
    },
    (iso, _v, lv) => { // Water Tower
      const k = lv - 3, h = 24 + k * 7, a = 0.18, b = 0.78, tank = 13 + k * 2;
      if (!k) {
        for (const [x, y] of [[0.24, 0.24], [0.72, 0.24], [0.24, 0.72], [0.72, 0.72]] as XY[]) { iso.ln([x, y, 0], [x, y, h], WOOD[2]); iso.pt([x, y, 0], WOOD[3]); }
        iso.ln([0.24, 0.72, 2], [0.72, 0.72, h - 2], WOOD[1]); iso.ln([0.72, 0.72, 2], [0.24, 0.72, h - 2], WOOD[1]); iso.ln([0.72, 0.24, 2], [0.72, 0.72, h - 2], WOOD[2]); iso.ln([0.72, 0.72, 2], [0.72, 0.24, h - 2], WOOD[2]);
      } else {
        iso.stoneBox(0.26, 0.26, 0.7, 0.7, 0, h, k === 2 ? BRICK : STONE); iso.door('L', 0.4, 0.7, 0.15, 9, [70, 100, 140]); iso.window('L', 0.42, 0.7, 17, 0.12, 6, true); iso.window('R', 0.42, 0.7, 22, 0.12, 6, true);
        if (k === 2) for (const z of [13, 27]) { iso.ln([0.26, 0.7, z], [0.7, 0.7, z], CREAM[0]); iso.ln([0.7, 0.26, z], [0.7, 0.7, z], CREAM[2]); }
      }
      iso.box(a - 0.04, a - 0.04, b + 0.04, b + 0.04, h, h + 2, WOOD[0], WOOD[1], WOOD[2]);
      const T: RGB[] = k === 2 ? AZURE : [WOOD[0], WOOD[1], WOOD[2], WOOD[3]];
      walls(iso, a, a, b, b, h + 2, h + 2 + tank, T[1], T[2]);
      for (let u = a + 0.1; u < b; u += 0.1) { iso.ln([u, b, h + 2], [u, b, h + 1 + tank], T[2]); iso.ln([b, u, h + 2], [b, u, h + 1 + tank], T[3]); }
      for (const z of [h + 5, h + tank - 1]) { iso.ln([a, b, z], [b, b, z], k === 2 ? GILT[1] : WATER[3]); iso.ln([b, a, z], [b, b, z], k === 2 ? GILT[2] : WATER[2]); }
      iso.pyramid(a, a, b, b, h + 2 + tank, 10 + k * 2, k === 2 ? ROOF_GREEN : ROOF_BLUE, 0.06);
      if (k === 2) flag(iso, 0.48, 0.48, h + 28, [70, 140, 200], 8);
      // a pipe down to a full trough, and flowers that like the water
      iso.ln([0.8, 0.8, 3], [0.8, 0.8, h], [120, 130, 146]); iso.ln([0.82, 0.8, 3], [0.82, 0.8, h], [86, 94, 112]);
      iso.box(0.14, 0.82, 0.76, 0.96, 0, 4, WATER[3], STONE[1], STONE[2]); iso.ln([0.2, 0.88, 4], [0.5, 0.88, 4], WATER[5]);
      if (k) flowers(iso, 0.88, 0.2, 0.94, 0.7, [FLOWERS[0], FLOWERS[2], [90, 140, 220]], 6, 0.1);
    },
  ],
  market: [
    (iso, _v, lv) => { // Grand Bazaar
      const k = lv - 3, h = 14 + k * 4;
      iso.poly([[0.03, 0.03, 0], [1.97, 0.03, 0], [1.97, 0.97, 0], [0.03, 0.97, 0]], PAL.COB[2]);
      walls(iso, 0.08, 0.08, 1.92, 0.6, 0, h, [240, 206, 150], [206, 166, 112]);
      iso.ln([0.08, 0.6, h - 2], [1.92, 0.6, h - 2], [190, 70, 60]); iso.ln([1.92, 0.08, h - 2], [1.92, 0.6, h - 2], [150, 54, 52]);
      for (const x of [0.2, 0.5, 0.92, 1.34, 1.64]) arch(iso, x, 0.6, 1, 0.17, 7, [96, 58, 52]);
      iso.window('R', 0.26, 1.92, 5, 0.16, 6, true);
      iso.box(0.05, 0.05, 1.95, 0.63, h, h + 1, [226, 190, 132], [220, 180, 120], [186, 146, 98]);
      // three big tents on the roof, or a golden dome between two
      iso.pyramid(0.1, 0.1, 0.64, 0.58, h + 1, 12 + k * 3, ROOF_RED, 0.03);
      if (k < 2) iso.pyramid(0.73, 0.1, 1.27, 0.58, h + 1, 16 + k * 3, ROOF_AMBER, 0.03);
      else { iso.stoneBox(0.74, 0.12, 1.26, 0.56, h + 1, h + 9, [[250, 226, 176], [240, 206, 150], [206, 166, 112], [170, 130, 90]]); windows(iso, 'L', [0.82, 1.04], 0.56, h + 2, 0.13, 6); dome(iso, 1.0, 0.34, h + 14, 10, GILT); ball(iso, 1.0, 0.34, h + 24); }
      iso.pyramid(1.36, 0.1, 1.9, 0.58, h + 1, 12 + k * 3, ROOF_BLUE, 0.03);
      if (k) { flag(iso, 0.37, 0.34, h + 13 + k * 3, [240, 196, 60], 8); flag(iso, 1.63, 0.34, h + 13 + k * 3, [240, 196, 60], 8); }
      awning(iso, 0.1, 0.8, 0.6, 12, [204, 70, 64], 0.18); awning(iso, 1.2, 1.9, 0.6, 12, [80, 120, 190], 0.18);
      const goods: RGB[] = [[230, 90, 60], [240, 190, 70], [130, 180, 80], [180, 110, 190], [214, 150, 90], [90, 160, 200]];
      for (let i = 0; i < 6 + k; i++) { const x = 0.1 + i * (1.62 / (5 + k)); if (Math.abs(x + 0.08 - 1) > 0.17) crate(iso, x, 0.79, goods[i % 6]); }
      for (const x of k === 2 ? [0.86, 1.14] : []) { iso.box(x - 0.05, 0.8, x + 0.05, 0.9, 0, 3, BRICK[0], BRICK[1], BRICK[2]); const [px, py] = iso.P(x, 0.85, 3); iso.b.ellipse(px - 3, py - 7, px + 3, py - 1, C(LEAF[2])); iso.b.ellipse(px - 2, py - 7, px + 1, py - 3, C(LEAF[3])); }
    },
    (iso, _v, lv) => { // Merchants' Guild
      const k = lv - 3, h = 24 + k * 6;
      if (k) { iso.stoneBox(1.32, 0.1, 1.72, 0.5, 0, h + 14 + k * 4, BRICK); }
      iso.stoneBox(0.1, 0.12, 1.9, 0.74, 0, 4);
      walls(iso, 0.1, 0.12, 1.9, 0.74, 4, h, BRICK[1], BRICK[2]);
      for (const z of [4, 14, h]) { iso.ln([0.1, 0.74, z], [1.9, 0.74, z], CREAM[0]); iso.ln([1.9, 0.12, z], [1.9, 0.74, z], CREAM[2]); }
      for (const x of [0.2, 0.46, 1.34, 1.6]) { iso.window('L', x, 0.74, 6, 0.17, 6, true); iso.window('L', x, 0.74, 16, 0.17, 6, x !== 0.46); if (k === 2) iso.window('L', x, 0.74, 27, 0.17, 6, x === 0.46 || x === 1.34); }
      for (const z of k === 2 ? [6, 16, 27] : [6, 16]) iso.window('R', 0.36, 1.9, z, 0.16, 6, true);
      iso.gableRoof(0.1, 0.12, 1.9, 0.74, h, h + 11, ROOF_SLATE, 'x', 0.06, [BRICK[1], BRICK[2]]);
      if (k) { const z = h + 14 + k * 4; iso.stoneBox(1.32, 0.1, 1.72, 0.5, h + 6, z, BRICK); clock(iso, 1.52, 0.5, z - 7, 4); iso.box(1.29, 0.07, 1.75, 0.53, z, z + 2, CREAM[0], CREAM[1], CREAM[2]); iso.pyramid(1.32, 0.1, 1.72, 0.5, z + 2, 12, k === 2 ? ROOF_AMBER : ROOF_SLATE, 0.03); flag(iso, 1.52, 0.3, z + 14, [210, 60, 60], 8); }
      // the front: a stepped gable with a golden coin on it
      const fh = h + 2;
      walls(iso, 0.74, 0.7, 1.24, 0.82, 0, fh, BRICK[0], BRICK[2]);
      for (const [a, b, z] of [[0.8, 1.18, 4], [0.87, 1.11, 8], [0.93, 1.05, 11]]) iso.box(a, 0.7, b, 0.82, fh, fh + z, CREAM[0], BRICK[0], BRICK[2]);
      for (const [a, b, z] of [[0.74, 0.8, 0], [1.18, 1.24, 0], [0.8, 0.87, 4], [1.11, 1.18, 4], [0.87, 0.93, 8], [1.05, 1.11, 8], [0.93, 1.05, 11]]) iso.ln([a, 0.82, fh + z], [b, 0.82, fh + z], CREAM[0]);
      iso.door('L', 0.89, 0.82, 0.2, 11, [70, 110, 90]);
      const [cx, cy] = disc(iso, 0.99, 0.82, fh - 6, 4, GILT[3], GILT[1]); iso.b.line(cx, cy - 2, cx, cy + 2, C(GILT[3])); iso.b.set(cx - 1, cy - 2, C(GILT[0]));
      crate(iso, 0.18, 0.8, [230, 190, 80]); crate(iso, 0.4, 0.8, [150, 190, 214]); if (k) crate(iso, 0.29, 0.8, [200, 90, 90], 4);
      barrel(iso, 1.42, 0.82); barrel(iso, 1.6, 0.82, 5, WHITEWOOD); if (k === 2) { bale(iso, 1.74, 0.8, 0, [200, 80, 90]); bale(iso, 1.74, 0.8, 5, [90, 120, 190]); }
    },
  ],
  tavern: [
    (iso, _v, lv) => { // Theatre
      const k = lv - 3, h = 26 + k * 5, wall: RGB[] = [[232, 196, 172], [204, 160, 140]];
      iso.stoneBox(0.08, 0.1, 1.92, 0.78, 0, 3, MARBLE);
      walls(iso, 0.12, 0.12, 1.88, 0.74, 3, h, wall[0], wall[1]);
      for (const z of [3, h]) { iso.ln([0.12, 0.74, z], [1.88, 0.74, z], GILT[1]); iso.ln([1.88, 0.12, z], [1.88, 0.74, z], GILT[2]); }
      for (const x of [0.2, 0.42, 1.44, 1.66]) { arch(iso, x, 0.74, 6, 0.13, 6, LAMP); iso.window('L', x, 0.74, h - 9, 0.13, 6, true); }
      for (const y of [0.22, 0.5]) { iso.window('R', y, 1.88, 8, 0.13, 7, true); iso.window('R', y, 1.88, h - 9, 0.13, 6, y === 0.5); }
      iso.gableRoof(0.12, 0.12, 1.88, 0.74, h, h + 11, ROOF_RED, 'x', 0.06, wall);
      if (k === 2) { iso.stoneBox(0.76, 0.14, 1.24, 0.6, h + 6, h + 15, MARBLE); windows(iso, 'L', [0.83, 1.05], 0.6, h + 7, 0.12, 6); dome(iso, 1.0, 0.37, h + 20, 10, GILT); ball(iso, 1.0, 0.37, h + 30); }
      // the big stage door with its red curtains, under a golden front
      const w = 4 + k;
      walls(iso, 0.62, 0.72, 1.38, 0.86, 0, h - 2, MARBLE[0], MARBLE[2]);
      iso.poly([[0.62, 0.86, h - 2], [1.38, 0.86, h - 2], [1.0, 0.86, h + 6 + k]], MARBLE[1]); iso.ln([0.62, 0.86, h - 2], [1.0, 0.86, h + 6 + k], GILT[1]); iso.ln([1.0, 0.86, h + 6 + k], [1.38, 0.86, h - 2], GILT[2]); iso.ln([0.62, 0.86, h - 2], [1.38, 0.86, h - 2], GILT[1]);
      iso.poly([[0.72, 0.86, 1], [1.28, 0.86, 1], [1.28, 0.86, 17], [0.72, 0.86, 17]], [58, 34, 48]);
      const red: RGB = [200, 54, 60];
      for (const [a, b] of [[0.72, 0.9], [1.1, 1.28]]) { iso.poly([[a, 0.86, 1], [b, 0.86, 1], [b, 0.86, 17], [a, 0.86, 17]], red); for (let u = a + 0.05; u < b; u += 0.07) iso.ln([u, 0.86, 1], [u, 0.86, 16], [156, 36, 48]); }
      iso.poly([[0.72, 0.86, 13], [1.28, 0.86, 13], [1.28, 0.86, 17], [0.72, 0.86, 17]], [222, 80, 76]); for (let u = 0.74; u < 1.28; u += 0.09) iso.pt([u, 0.86, 13], GILT[0]);
      // two masks above the door
      const [mx, my] = iso.P(0.94, 0.86, h - 6); iso.b.ellipse(mx - 5, my - 3, mx - 1, my + 2, C([250, 244, 226])); iso.b.set(mx - 4, my - 1, C(TIMBER[1])); iso.b.set(mx - 2, my - 1, C(TIMBER[1])); iso.b.line(mx - 4, my + 1, mx - 2, my + 1, C([200, 60, 60]));
      iso.b.ellipse(mx + 3, my, mx + 7, my + 5, C([176, 196, 226])); iso.b.set(mx + 4, my + 2, C(TIMBER[1])); iso.b.set(mx + 6, my + 2, C(TIMBER[1])); iso.b.line(mx + 4, my + 4, mx + 6, my + 4, C([90, 100, 150]));
      iso.box(0.66, 0.86, 1.34, 0.96, 0, 1, [200, 60, 66], [160, 40, 50], [130, 32, 44]);
      lamp(iso, 0.5, 0.9, 11 + w - 4); lamp(iso, 1.52, 0.9, 11 + w - 4);
      if (k) for (let i = 0; i <= 8; i++) { const u = i / 8, x = u < 0.5 ? 0.62 + u * 0.76 : 1.0 + (u - 0.5) * 0.76, z = u < 0.5 ? h - 2 + u * 2 * (8 + k) : h + 6 + k - (u - 0.5) * 2 * (8 + k); iso.pt([x, 0.86, z + 1], [255, 250, 200]); }
      if (k) { flag(iso, 0.2, 0.43, h + 10, [120, 80, 180], 9); flag(iso, 1.76, 0.43, h + 10, [120, 80, 180], 9); }
    },
    (iso, _v, lv) => { // Grand Inn
      const k = lv - 3, fl = k ? 3 : 2, h = 4 + fl * 12;
      if (k === 2) iso.stoneBox(0.06, 0.08, 0.42, 0.44, 0, h + 14, CREAM);
      iso.stoneBox(0.1, 0.12, 1.9, 0.8, 0, 4);
      iso.timberWalls(0.1, 0.12, 1.9, 0.8, 4, h, fl);
      for (let f = 0; f < fl; f++) for (const x of [0.2, 0.6, 1.2, 1.6]) if (f || x !== 0.6) iso.window('L', x, 0.8, 7 + f * 12, 0.18, 6, (f * 3 + Math.round(x * 5)) % 4 !== 0, f > 0);
      for (let f = 0; f < fl; f++) for (const y of [0.24, 0.52]) iso.window('R', y, 1.9, 7 + f * 12, 0.15, 6, (f + Math.round(y * 9)) % 2 === 0);
      iso.stoneBox(1.5, 0.25, 1.66, 0.41, h, h + 17, BRICK);
      iso.gableRoof(0.1, 0.12, 1.9, 0.8, h, h + 12, ROOF_AMBER, 'x', 0.08);
      iso.stoneBox(1.5, 0.25, 1.66, 0.41, h + 9, h + 18, BRICK); iso.smoke.push(iso.P(1.58, 0.33, h + 19));
      // a gabled bay over the door, with a balcony
      walls(iso, 0.72, 0.74, 1.12, 0.88, 0, h + 1, PLASTER[0], PLASTER[1]); for (let f = 1; f <= fl; f++) iso.ln([0.72, 0.88, 4 + f * 12], [1.12, 0.88, 4 + f * 12], TIMBER[0]); iso.ln([0.72, 0.88, 0], [0.72, 0.88, h], TIMBER[0]); iso.ln([1.12, 0.88, 0], [1.12, 0.88, h], TIMBER[0]);
      iso.gableRoof(0.72, 0.56, 1.12, 0.88, h + 1, h + 11, ROOF_AMBER, 'y', 0.05); iso.door('L', 0.83, 0.88, 0.18, 10, [80, 120, 90]);
      for (let f = 1; f < fl; f++) { iso.window('L', 0.83, 0.88, 8 + f * 12, 0.18, 7, true); iso.box(0.7, 0.88, 1.14, 0.97, 4 + f * 12, 5 + f * 12, WOOD[0], WOOD[1], WOOD[2]); for (let u = 0.72; u < 1.14; u += 0.08) iso.ln([u, 0.97, 5 + f * 12], [u, 0.97, 8 + f * 12], WOOD[1]); iso.ln([0.7, 0.97, 9 + f * 12], [1.14, 0.97, 9 + f * 12], WOOD[0]); }
      if (k === 2) { const z = h + 14; iso.stoneBox(0.06, 0.08, 0.42, 0.44, h + 6, z, CREAM); iso.window('L', 0.17, 0.44, z - 8, 0.13, 6, true); iso.pyramid(0.06, 0.08, 0.42, 0.44, z, 15, ROOF_AMBER, 0.05); flag(iso, 0.24, 0.26, z + 15, [80, 140, 100], 8); }
      // the sign: a white bed on green
      iso.ln([1.3, 0.81, 19], [1.3, 0.98, 19], WOOD[3]); iso.box(1.2, 0.98, 1.42, 1.0, 10, 18, null, [84, 140, 100], [60, 100, 76]); iso.ln([1.24, 1.0, 13], [1.38, 1.0, 13], [250, 246, 232]); iso.pt([1.24, 1.0, 14], [250, 246, 232]); iso.pt([1.24, 1.0, 15], [250, 246, 232]);
      lamp(iso, 0.64, 0.94); lamp(iso, 1.2, 0.94, 9); barrel(iso, 1.66, 0.84); if (k) { barrel(iso, 1.8, 0.84); hedge(iso, 0.12, 0.86, 0.5, 0.94); flowers(iso, 0.15, 0.93, 0.48, 0.93, [FLOWERS[0], FLOWERS[2]], 9, 0.08, 5); }
    },
  ],
  chapel: [
    (iso, _v, lv) => { // Minster
      const k = lv - 3, h = 20 + k * 4, th = 40 + k * 6, roof = k === 2 ? ROOF_BLUE : ROOF_SLATE;
      if (k) { iso.stoneBox(1.5, 0.06, 1.84, 0.4, 0, th, CREAM); iso.window('L', 1.62, 0.4, th - 10, 0.1, 7, true); iso.window('R', 0.17, 1.84, th - 10, 0.1, 7, true); iso.pyramid(1.5, 0.06, 1.84, 0.4, th, 22, roof, 0.04); ball(iso, 1.67, 0.23, th + 21); }
      iso.stoneBox(0.08, 0.16, 1.62, 0.8, 0, h, CREAM);
      for (const x of [0.16, 0.36, 1.12, 1.3]) { arch(iso, x, 0.8, 5, 0.1, h - 12, [80, 60, 140]); iso.pt([x + 0.05, 0.8, h - 6], [250, 210, 90]); iso.pt([x + 0.05, 0.8, 8], [230, 90, 80]); iso.pt([x + 0.05, 0.8, 10], [90, 190, 200]); }
      iso.gableRoof(0.08, 0.16, k ? 1.5 : 1.62, 0.8, h, h + 13, roof, 'x', 0.07, [CREAM[0], CREAM[2]]);
      if (k) iso.stoneBox(1.5, 0.36, 1.76, 0.64, 0, h + 12, CREAM);
      // the crossing: a gable with a rose window
      iso.stoneBox(0.56, 0.7, 1.02, 0.9, 0, h + 3, CREAM); iso.gableRoof(0.56, 0.48, 1.02, 0.9, h + 3, h + 15, roof, 'y', 0.05, [CREAM[0], CREAM[2]]);
      iso.door('L', 0.7, 0.9, 0.18, 10, [120, 70, 50]); rose(iso, 0.79, 0.9, h - 1, 4 + (k ? 1 : 0));
      for (const x of [0.08, 0.5, 1.06]) iso.box(x, 0.8, x + 0.06, 0.88, 0, h - 5, CREAM[0], CREAM[1], CREAM[2]);
      // the great tower with its bell
      const x0 = k ? 1.5 : 1.36, y0 = k ? 0.6 : 0.24, S = k ? 0.34 : 0.5;
      iso.stoneBox(x0, y0, x0 + S, y0 + S, 0, th, CREAM);
      for (const z of [14, 28]) { iso.ln([x0, y0 + S, z], [x0 + S, y0 + S, z], CREAM[0]); iso.window('L', x0 + S / 2 - 0.05, y0 + S, z + 2, 0.1, 6, true); iso.window('R', y0 + S / 2 - 0.05, x0 + S, z + 2, 0.1, 6, z === 28); }
      arch(iso, x0 + S / 2 - 0.08, y0 + S, th - 11, 0.16, 6, [40, 30, 34]); const [bx, by] = iso.P(x0 + S / 2, y0 + S, th - 8); iso.b.ellipse(bx - 2, by - 3, bx + 1, by + 1, C(GOLD[2])); iso.b.set(bx - 1, by - 2, C(GOLD[3]));
      if (k === 2) iso.merlons(x0, y0, x0 + S, y0 + S, th, CREAM, 0.08, 0.13);
      iso.pyramid(x0, y0, x0 + S, y0 + S, th, 22 + k, roof, 0.04); ball(iso, x0 + S / 2, y0 + S / 2, th + 21 + k);
      if (k === 2) { iso.stoneBox(0.7, 0.4, 0.88, 0.58, h + 11, h + 17, CREAM); iso.pyramid(0.7, 0.4, 0.88, 0.58, h + 17, 14, GILT, 0.03); ball(iso, 0.79, 0.49, h + 31); flowers(iso, 0.14, 0.94, 0.5, 0.94, [FLOWERS[0], FLOWERS[2]], 4, 0.08); flowers(iso, 1.1, 0.94, 1.4, 0.94, [FLOWERS[0], FLOWERS[3]], 5, 0.08); }
    },
    (iso, _v, lv) => { // Monastery
      const k = lv - 3, h = 15 + k * 3, S: RGB[] = [[236, 214, 176], [214, 188, 150], [180, 152, 118], [146, 120, 94]], th = 30 + k * 8;
      iso.poly([[0.04, 0.04, 0], [1.96, 0.04, 0], [1.96, 0.97, 0], [0.04, 0.97, 0]], GRASS[3]);
      iso.stoneBox(0.08, 0.08, 1.5, 0.5, 0, h, S); for (let x = 0.44; x < 1.4; x += 0.2) arch(iso, x, 0.5, 0, 0.12, 8, [92, 66, 56]);
      if (k) for (let x = 0.5; x < 1.4; x += 0.26) iso.window('L', x, 0.5, h - 6, 0.1, 5, true);
      iso.gableRoof(0.08, 0.08, 1.5, 0.5, h, h + 9, ROOF_AMBER, 'x', 0.06, [S[0], S[2]]);
      // the wing on the left, and the bell tower on the right
      iso.stoneBox(0.08, 0.36, 0.4, 0.94, 0, h, S); iso.window('L', 0.17, 0.94, 6, 0.13, 6, true); for (const y of [0.52, 0.72]) arch(iso, 0.4, y, 0, 0, 0, S[2]);
      iso.window('R', 0.6, 0.4, 5, 0.12, 6, true); iso.window('R', 0.78, 0.4, 5, 0.12, 6, true);
      iso.gableRoof(0.08, 0.34, 0.4, 0.94, h, h + 8, ROOF_AMBER, 'y', 0.05, [S[0], S[2]]);
      iso.stoneBox(1.5, 0.1, 1.88, 0.48, 0, th, S); arch(iso, 1.61, 0.48, th - 11, 0.16, 6, [40, 30, 34]); const [bx, by] = iso.P(1.69, 0.48, th - 8); iso.b.ellipse(bx - 2, by - 3, bx + 1, by + 1, C(GOLD[2]));
      iso.window('L', 1.64, 0.48, 8, 0.1, 6, true); iso.window('R', 0.24, 1.88, th - 10, 0.1, 6, true); iso.pyramid(1.5, 0.1, 1.88, 0.48, th, 11 + k * 2, ROOF_AMBER, 0.05); ball(iso, 1.69, 0.29, th + 11 + k * 2);
      if (k === 2) citrus(iso, 1.36, 0.6, 5, false);
      // gardens the monks look after
      for (let j = 0; j < 2; j++) { const y = 0.62 + j * 0.17; iso.box(0.52, y, 1.2, y + 0.1, 0, 2, SOIL[0], WOOD[1], WOOD[2]); for (let u = 0.57; u < 1.18; u += 0.09) { iso.pt([u, y + 0.05, 3], CABB[2]); iso.pt([u, y + 0.05, 3], j ? [230, 120, 60] : CABB[1], 1, 0); if (k) iso.pt([u, y + 0.05, 4], CABB[3] ?? CABB[2]); } }
      // a domed bread oven with loaves cooling beside it
      const [ox, oy] = iso.P(1.46, 0.74, 4); iso.b.ellipse(ox - 7, oy - 7, ox + 7, oy + 4, C(BRICK[2])); iso.b.ellipse(ox - 7, oy - 7, ox + 4, oy + 2, C(BRICK[1])); iso.b.ellipse(ox - 5, oy - 6, ox - 1, oy - 3, C(BRICK[0])); iso.b.rect(ox - 4, oy - 1, ox, oy + 3, C([60, 36, 32])); iso.b.rect(ox - 3, oy + 1, ox - 1, oy + 3, C([250, 160, 60])); iso.smoke.push([ox + 2, oy - 9]);
      iso.box(1.68, 0.66, 1.92, 0.8, 0, 4, WOOD[0], WOOD[1], WOOD[2]); for (const x of [1.72, 1.8, 1.88]) { iso.pt([x, 0.73, 5], [206, 140, 66]); iso.pt([x, 0.73, 5], [232, 176, 96], 0, -1); }
      if (k) for (const x of k === 2 ? [0.5, 1.26] : [0.5]) { const [px, py] = iso.P(x, 0.96, 0); iso.b.ellipse(px - 3, py - 6, px + 3, py, C(THATCH[2])); iso.b.ellipse(px - 3, py - 6, px + 1, py - 1, C(THATCH[1])); iso.b.line(px - 2, py - 3, px + 2, py - 3, C(THATCH[3])); iso.b.set(px, py - 1, C(TIMBER[1])); }
    },
  ],
  library: [
    (iso, _v, lv) => { // University
      const k = lv - 3, h = 26 + k * 5, th = h + 14 + k * 3;
      iso.stoneBox(0.08, 0.12, 1.92, 0.78, 0, 4, CREAM); iso.stoneBox(0.1, 0.14, 1.9, 0.76, 4, h, BRICK);
      for (const z of [4, 16, h - 1]) { iso.ln([0.1, 0.76, z], [1.9, 0.76, z], CREAM[0]); iso.ln([1.9, 0.14, z], [1.9, 0.76, z], CREAM[2]); }
      for (const x of [0.18, 0.42, 1.4, 1.64]) { arch(iso, x, 0.76, 6, 0.13, 6, LAMP); iso.window('L', x - 0.01, 0.76, 18, 0.15, k ? 9 : 6, x !== 0.42); }
      for (const y of [0.24, 0.5]) { iso.window('R', y, 1.9, 6, 0.14, 8, true); iso.window('R', y, 1.9, 18, 0.14, k ? 9 : 6, y === 0.24); }
      iso.gableRoof(0.1, 0.14, 1.9, 0.76, h, h + 11, ROOF_BLUE, 'x', 0.06, [BRICK[1], BRICK[2]]);
      if (k) for (const x of [0.36, 1.6]) { const d = 0.09; walls(iso, x - d, 0.6, x + d, 0.72, h, h + 6, CREAM[0], CREAM[2]); iso.window('L', x - 0.05, 0.72, h, 0.1, 5, true); iso.pyramid(x - d, 0.6, x + d, 0.72, h + 6, 5, ROOF_BLUE, 0.03); }
      if (k === 2) { // an observatory with a brass telescope
        iso.stoneBox(0.14, 0.24, 0.5, 0.58, h + 5, h + 12, CREAM); dome(iso, 0.32, 0.41, h + 16, 8, AZURE); const [px, py] = iso.P(0.32, 0.41, h + 20); iso.b.poly([[px - 1, py + 1], [px - 10, py - 7], [px - 8, py - 9], [px + 1, py - 1]], C(GILT[2])); iso.b.line(px, py - 1, px - 8, py - 8, C(GILT[0])); iso.b.set(px - 9, py - 8, C(WATER[5]));
      }
      // the clock tower over the gate
      iso.stoneBox(0.76, 0.5, 1.2, 0.88, 0, th, BRICK); for (const z of [16, th - 13]) { iso.ln([0.76, 0.88, z], [1.2, 0.88, z], CREAM[0]); iso.ln([1.2, 0.5, z], [1.2, 0.88, z], CREAM[2]); }
      iso.door('L', 0.88, 0.88, 0.2, 11, [70, 90, 140]); iso.window('L', 0.9, 0.88, 19, 0.16, 6, true); iso.window('R', 0.62, 1.2, 19, 0.14, 6, true); clock(iso, 0.98, 0.88, th - 7, 4 + (k ? 1 : 0));
      iso.box(0.73, 0.47, 1.23, 0.91, th, th + 2, CREAM[0], CREAM[1], CREAM[2]); iso.pyramid(0.76, 0.5, 1.2, 0.88, th + 2, 14 + k, ROOF_BLUE, 0.03); if (k) flag(iso, 0.98, 0.69, th + 15 + k, [210, 170, 60], 8); else ball(iso, 0.98, 0.69, th + 15);
      iso.box(0.8, 0.9, 1.16, 0.98, 0, 1, CREAM[0], CREAM[1], CREAM[2]); hedge(iso, 0.1, 0.86, 0.66, 0.93); hedge(iso, 1.3, 0.86, 1.88, 0.93);
    },
    (iso, _v, lv) => { // Farm School
      const k = lv - 3, h = 17 + k * 4, R: RGB[] = [[196, 74, 58], [156, 52, 48]];
      if (k) silo(iso, 1.5, 0.1, h + 8 + k * 3, CREAM, ROOF_GREEN);
      iso.stoneBox(0.08, 0.1, 1.42, 0.62, 0, 3); walls(iso, 0.1, 0.12, 1.4, 0.6, 3, h, R[0], R[1], 3);
      for (const x of [0.1, 1.4]) iso.ln([x, 0.6, 3], [x, 0.6, h], WHITEWOOD[0]); iso.ln([1.4, 0.12, 3], [1.4, 0.12, h], WHITEWOOD[2]);
      for (const x of [0.2, 0.44, 0.98, 1.2]) { iso.window('L', x, 0.6, 6, 0.15, 7, true); if (k === 2) iso.window('L', x, 0.6, 17, 0.15, 6, x !== 0.44); } iso.window('R', 0.3, 1.4, 6, 0.15, 7, true);
      iso.gableRoof(0.1, 0.12, 1.4, 0.6, h, h + 11, ROOF_GREEN, 'x', 0.07, R);
      // the porch and the school bell
      walls(iso, 0.64, 0.56, 0.9, 0.7, 0, 14, R[0], R[1]); iso.door('L', 0.69, 0.7, 0.16, 9, WHITEWOOD[1]); iso.gableRoof(0.64, 0.5, 0.9, 0.7, 14, 21, ROOF_GREEN, 'y', 0.05, [WHITEWOOD[0], WHITEWOOD[2]]);
      const t = h + 9; iso.box(0.62, 0.26, 0.86, 0.48, t, t + 9, null, WHITEWOOD[0], WHITEWOOD[2]); arch(iso, 0.68, 0.48, t + 1, 0.12, 4, [50, 40, 44]); const [bx, by] = iso.P(0.74, 0.48, t + 4); iso.b.rect(bx - 1, by - 1, bx, by + 1, C(GOLD[2])); iso.pyramid(0.62, 0.26, 0.86, 0.48, t + 9, 9, ROOF_GREEN, 0.04);
      const [wx, wy] = iso.P(0.74, 0.37, t + 18); iso.b.line(wx, wy - 7, wx, wy, C(GOLD[1])); iso.b.rect(wx - 2, wy - 8, wx + 1, wy - 6, C(GOLD[2])); iso.b.set(wx + 2, wy - 9, C(GOLD[2])); iso.b.set(wx + 2, wy - 8, C(GOLD[2])); iso.b.set(wx + 3, wy - 9, C(GOLD[3])); iso.b.set(wx + 2, wy - 10, C([220, 70, 60])); iso.b.line(wx - 4, wy - 10, wx - 3, wy - 8, C(GOLD[1]));
      if (!k) haystack(iso, 1.68, 0.34);
      // lessons outside: wheat, cabbages, pumpkins
      const beds = 3; for (let j = 0; j < beds; j++) { const x = 0.12 + j * 0.62; iso.box(x, 0.76, x + 0.52, 0.94, 0, 2, SOIL[0], WOOD[0], WOOD[1]); for (let u = 0.05; u < 0.5; u += 0.08) for (const y of [0.81, 0.89]) { const q: P3 = [x + u, y, 3]; if (j === 0) { iso.ln([x + u, y, 2], [x + u, y, 6 + k], WHEAT[1]); iso.pt([x + u, y, 7 + k], WHEAT[0]); } else if (j === 1) { iso.pt(q, CABB[1]); iso.pt(q, CABB[2], 0, -1); if (k) iso.pt(q, CABB[2], 1, 0); } else { iso.pt(q, [236, 130, 40]); iso.pt(q, [250, 170, 70], 0, -1); if (k) iso.pt(q, [210, 100, 30], 1, 0); } } }
      if (k) { iso.box(1.52, 0.5, 1.84, 0.62, 2, 13, null, [60, 84, 70], [44, 62, 54]); iso.ln([1.52, 0.62, 13], [1.84, 0.62, 13], WOOD[0]); iso.ln([1.52, 0.62, 2], [1.84, 0.62, 2], WOOD[0]); iso.ln([1.58, 0.62, 9], [1.7, 0.62, 9], [236, 240, 230]); iso.ln([1.58, 0.62, 6], [1.77, 0.62, 6], [236, 240, 230]); }
      if (k === 2) flag(iso, 0.2, 0.36, h + 9, [240, 196, 60], 9);
    },
  ],
  wizard: [
    (iso, _v, lv) => { // Harvest Magic
      const k = lv - 3, h = 36 + k * 7, W: RGB[] = [[196, 206, 176], [166, 180, 146], [130, 146, 114], [100, 114, 90]];
      iso.stoneBox(0.16, 0.16, 0.84, 0.84, 0, 4); iso.stoneBox(0.24, 0.24, 0.76, 0.76, 4, h, W);
      iso.door('L', 0.4, 0.76, 0.18, 9, [96, 130, 60]); iso.window('L', 0.44, 0.76, 19, 0.13, 6, true); iso.window('R', 0.42, 0.76, 27, 0.13, 6, true); if (k) iso.window('L', 0.44, 0.76, h - 12, 0.13, 6, true);
      // ivy climbing up, more every level
      const r = rng(12); for (let i = 0; i < 26 + k * 20; i++) { const u = 0.26 + r() * 0.48, z = 4 + r() * r() * (h - 6), left = r() < 0.6; const p: P3 = left ? [u < 0.5 ? 0.24 + r() * 0.13 : 0.63 + r() * 0.12, 0.76, z] : [0.76, u, z]; iso.pt(p, LEAF[left ? 3 : 2]); iso.pt(p, LEAF[left ? 2 : 1], 1, 0); if (r() < 0.16 + k * 0.08) iso.pt(p, [250, 220, 110]); }
      iso.box(0.19, 0.19, 0.81, 0.81, h - 2, h, WOOD[0], WOOD[1], WOOD[2]); if (k) flowers(iso, 0.22, 0.82, 0.8, 0.82, [FLOWERS[2], FLOWERS[0], [250, 220, 110]], 7, 0.08, h - 1);
      iso.pyramid(0.22, 0.22, 0.78, 0.78, h, 20 + k * 2, ROOF_GREEN, 0.08);
      // a sheaf of golden wheat that glows on top
      const [px, py] = iso.P(0.5, 0.5, h + 20 + k * 2), n = 2 + k; for (let i = -n; i <= n; i++) { const ex = px + i * 2, ey = py - 9 - k * 2 + Math.abs(i); iso.b.line(px, py, ex, ey, C(GILT[2])); iso.b.set(ex, ey, C(GILT[0])); iso.b.set(ex, ey + 1, C(GILT[1])); iso.b.set(ex, ey - 1, C(GILT[0])); } iso.b.rect(px - 1, py - 3, px + 1, py - 2, C([200, 80, 70])); iso.sparkles.push([px, py - 8]);
      for (const [x, y] of (k === 2 ? [[0.1, 0.9], [0.9, 0.9], [0.9, 0.12]] : [[0.1, 0.9]]) as XY[]) { iso.ln([x, y, 0], [x, y, 9], WHEAT[1]); iso.pt([x, y, 10], WHEAT[0]); iso.ln([x + 0.04, y, 0], [x + 0.07, y, 8], WHEAT[1]); iso.ln([x - 0.04, y, 0], [x - 0.07, y, 8], WHEAT[2]); iso.pt([x + 0.07, y, 9], WHEAT[0]); }
    },
    (iso, _v, lv) => { // Moon Magic
      const k = lv - 3, h = 38 + k * 7;
      iso.stoneBox(0.16, 0.16, 0.84, 0.84, 0, 4, NIGHT); iso.stoneBox(0.25, 0.25, 0.75, 0.75, 4, h, NIGHT);
      iso.door('L', 0.4, 0.75, 0.18, 9, [190, 180, 230]); arch(iso, 0.44, 0.75, 20, 0.11, 6, MOON); iso.window('R', 0.42, 0.75, 28, 0.12, 6, true); if (k) arch(iso, 0.44, 0.75, h - 13, 0.11, 6, MOON);
      // stars painted on the walls
      const r = rng(41); for (let i = 0; i < 9 + k * 6; i++) { const z = 8 + r() * (h - 14), u = 0.29 + r() * 0.42; iso.pt(r() < 0.6 ? [u, 0.75, z] : [0.75, u, z], r() < 0.5 ? MOON : [190, 200, 250]); }
      iso.box(0.18, 0.18, 0.82, 0.82, h, h + 2, [150, 150, 210], NIGHT[0], NIGHT[2]);
      if (k === 2) { for (const [x, y] of [[0.22, 0.78], [0.78, 0.22]] as XY[]) { iso.pyramid(x - 0.07, y - 0.07, x + 0.07, y + 0.07, h + 2, 13, ROOF_PURPLE, 0.02); ball(iso, x, y, h + 15); } }
      iso.pyramid(0.25, 0.25, 0.75, 0.75, h + 2, 13, ROOF_PURPLE, 0.06);
      const R = 5 + k * 2; crescent(iso, 0.5, 0.5, h + 15 + R, R); const [px, py] = iso.P(0.5, 0.5, h + 15 + R); iso.b.set(px + Math.round(R * 0.5), py - 1, C([255, 255, 240])); iso.sparkles.push([px, py]);
      // glowing stones around the door
      for (const [x, y] of (k ? [[0.12, 0.9], [0.9, 0.9], [0.9, 0.3]] : [[0.12, 0.9], [0.9, 0.9]]) as XY[]) crystal(iso, x, y, 0, 7 + k * 2, [[226, 226, 255], [170, 176, 240], [110, 116, 200]]);
      for (let u = 0.3; u < 0.8; u += 0.16) { iso.pt([u, 0.92, 1], MOON); iso.pt([u, 0.92, 1], [150, 150, 200], 1, 0); }
    },
  ],
  greenhouse: [
    (iso, _v, lv) => { // Glass Garden
      const k = lv - 3, h = 17 + k * 4;
      iso.stoneBox(0.06, 0.06, 0.94, 0.94, 0, 4, MARBLE); glass(iso, 0.1, 0.1, 0.9, 0.9, 4, h, 31 + k);
      // the roof in two steps
      const lo = (z: number, z2: number, a: number, b: number) => { iso.poly([[1 - a, a, z], [1 - a, 1 - a, z], [1 - b, 1 - b, z2], [1 - b, b, z2]], PANE[2]); iso.poly([[a, 1 - a, z], [1 - a, 1 - a, z], [1 - b, 1 - b, z2], [b, 1 - b, z2]], PANE[0]); for (const f of [0, 0.33, 0.67, 1]) { iso.ln([a + (1 - 2 * a) * f, 1 - a, z], [b + (1 - 2 * b) * f, 1 - b, z2], FRAME); iso.ln([1 - a, a + (1 - 2 * a) * f, z], [1 - b, b + (1 - 2 * b) * f, z2], [204, 212, 206]); } };
      lo(h, h + 7, 0.08, 0.28); glass(iso, 0.28, 0.28, 0.72, 0.72, h + 7, h + 13 + k * 2, 7);
      const z = h + 13 + k * 2;
      if (k < 2) { iso.pyramid(0.28, 0.28, 0.72, 0.72, z, 10 + k * 2, [FRAME, PANE[0], PANE[2], [226, 238, 234]], 0.03); ball(iso, 0.5, 0.5, z + 10 + k * 2); }
      else { dome(iso, 0.5, 0.5, z + 3, 9, [[240, 252, 250], PANE[0], PANE[1]]); const [px, py] = iso.P(0.5, 0.5, z + 3); for (const a of [-5, 0, 5]) iso.b.line(px + a, py + 3, px, py - 9, C(FRAME)); iso.b.line(px - 9, py - 1, px + 9, py - 1, C(FRAME)); ball(iso, 0.5, 0.5, z + 12); }
      iso.poly([[0.42, 0.94, 0], [0.6, 0.94, 0], [0.6, 0.94, 12], [0.42, 0.94, 12]], FRAME); iso.poly([[0.45, 0.94, 0], [0.57, 0.94, 0], [0.57, 0.94, 10], [0.45, 0.94, 10]], [110, 160, 120]);
      if (k) { flowers(iso, 0.1, 0.98, 0.38, 0.98, [FLOWERS[0], FLOWERS[2], FLOWERS[3]], 2, 0.07); flowers(iso, 0.66, 0.98, 0.92, 0.98, [FLOWERS[1], FLOWERS[2], FLOWERS[4]], 3, 0.07); }
    },
    (iso, _v, lv) => { // Orangery
      const k = lv - 3, h = 18 + k * 4, S: RGB[] = [[250, 232, 196], [238, 214, 172], [204, 178, 138], [168, 142, 110]];
      iso.stoneBox(0.06, 0.08, 0.94, 0.66, 0, 3); walls(iso, 0.1, 0.1, 0.9, 0.62, 3, h, S[0], S[2]);
      // tall windows with orange trees behind the glass
      for (const x of [0.16, 0.42, 0.68]) { arch(iso, x, 0.62, 4, 0.17, h - 10, PANE[1]); iso.ln([x + 0.085, 0.62, 4], [x + 0.085, 0.62, 8], WOOD[2]); const [px, py] = iso.P(x + 0.085, 0.62, 10 + k * 2); iso.b.ellipse(px - 2, py - 3, px + 1, py + 1, C(LEAF[2])); iso.b.set(px - 1, py - 1, C([250, 160, 50])); iso.b.set(px, py + 1, C([250, 160, 50])); }
      arch(iso, 0, 0, 0, 0, 0, S[2]); iso.window('R', 0.26, 0.9, 6, 0.18, h - 11, true);
      iso.box(0.07, 0.07, 0.93, 0.65, h, h + 2, S[0], S[1], S[2]);
      iso.poly([[0.9, 0.1, h + 2], [0.9, 0.62, h + 2], [0.9, 0.36, h + 11]], PANE[2]); iso.poly([[0.1, 0.36, h + 11], [0.9, 0.36, h + 11], [0.9, 0.62, h + 2], [0.1, 0.62, h + 2]], PANE[0]);
      for (const x of [0.1, 0.3, 0.5, 0.7, 0.9]) iso.ln([x, 0.36, h + 11], [x, 0.62, h + 2], FRAME); iso.ln([0.1, 0.36, h + 11], [0.9, 0.36, h + 11], [255, 255, 255]); iso.ln([0.9, 0.1, h + 2], [0.9, 0.36, h + 11], [204, 212, 206]);
      if (k) for (const x of [0.1, 0.9]) { ball(iso, x, 0.64, h + 3); }
      if (k === 2) { iso.stoneBox(0.4, 0.27, 0.6, 0.45, h + 10, h + 15, S); dome(iso, 0.5, 0.36, h + 18, 5, GILT); ball(iso, 0.5, 0.36, h + 23); }
      const pots: XY[] = k === 2 ? [[0.08, 0.88], [0.5, 0.88], [0.92, 0.88]] : [[0.16, 0.86], [0.84, 0.86]];
      for (const [x, y] of pots) citrus(iso, x, y, k === 2 ? 3 : 4);
    },
  ],
};
