// Wide little pictures of the faraway places explorers go to, painted in code like everything else.
import { C, PixelBuffer, hsh, lighten, rng, type RGB } from './pixel';

const W = 176, H = 72;
type Sky = [RGB, RGB, RGB];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round) as unknown as RGB;

function sky(b: PixelBuffer, s: Sky, h: number) {
  const n = 9;
  b.rect(0, h, W, H, C(s[2]));
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    // a few flat bands with a dithered edge, like old games
    const t = (y / h) * (n - 1), k = Math.floor(t) + (t % 1 > ((x + y) % 2 ? 0.35 : 0.75) ? 1 : 0), u = Math.min(1, k / (n - 1));
    b.set(x, y, C(u < 0.5 ? mix(s[0], s[1], u * 2) : mix(s[1], s[2], u * 2 - 1)));
  }
}
/** a row of hills or peaks along the horizon */
function ridge(b: PixelBuffer, base: number, high: number, col: RGB, seed: number, sharp = false, cap?: RGB) {
  const r = rng(seed), pts: number[] = [], step = sharp ? 13 : 22;
  for (let i = 0; i <= Math.ceil(W / step) + 1; i++) pts.push(base - r() * high * (sharp && i % 2 ? 0.25 : 1));
  for (let x = 0; x < W; x++) {
    const i = Math.floor(x / step), t = (x % step) / step, e = sharp ? t : t * t * (3 - 2 * t), y = Math.round(pts[i] + (pts[i + 1] - pts[i]) * e);
    for (let v = y; v < H; v++) b.set(x, v, C(cap && v - y < 3 + (hsh(x, 1, seed) > 0.5 ? 1 : 0) && y < base - high * 0.45 ? cap : pts[i + 1] > pts[i] ? lighten(col, -10) : col));
  }
}
const stars = (b: PixelBuffer, n: number, h: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * h); b.set(x, y, C(r() < 0.3 ? [255, 240, 190] : [230, 232, 255])); if (r() < 0.12) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.set(x + a, y + c, C([170, 176, 220])); } };
const disc = (b: PixelBuffer, x: number, y: number, r: number, c: RGB) => b.ellipse(x - r, y - r, x + r, y + r, C(c));
const cloud = (b: PixelBuffer, x: number, y: number, k: number, c: RGB, d: RGB) => { b.ellipse(x - 13 * k, y - 2 * k, x + 13 * k, y + 5 * k, C(d)); b.ellipse(x - 9 * k, y - 7 * k, x + 2 * k, y + 4 * k, C(c)); b.ellipse(x - 2 * k, y - 5 * k, x + 9 * k, y + 4 * k, C(c)); b.ellipse(x - 12 * k, y - 2 * k, x + 12 * k, y + 3 * k, C(c)); };
const pine = (b: PixelBuffer, x: number, y: number, h: number, c: RGB) => { b.rect(x, y - 3, x, y, C([60, 42, 36])); for (let i = 0; i < 3; i++) b.poly([[x, y - h + i * h * 0.2], [x + 2 + i * h * 0.13, y - h * 0.45 + i * h * 0.17], [x - 2 - i * h * 0.13, y - h * 0.45 + i * h * 0.17]], C(lighten(c, 12 - i * 12))); };

const P: Record<string, (b: PixelBuffer) => void> = {
  marsh: (b) => {
    sky(b, [[70, 96, 104], [122, 152, 134], [196, 206, 160]], 44); ridge(b, 44, 14, [78, 112, 98], 3); ridge(b, 50, 9, [54, 88, 74], 5);
    b.rect(0, 50, W, H, C([48, 84, 86])); for (let i = 0; i < 40; i++) { const x = Math.floor(hsh(i, 2) * W), y = 52 + Math.floor(hsh(i, 3) * 19); b.line(x, y, x + 4 + Math.floor(hsh(i, 4) * 9), y, C(i % 3 ? [66, 108, 102] : [134, 168, 146])); }
    for (const [x, y, r] of [[34, 60, 8], [58, 66, 6], [120, 62, 10], [150, 67, 7], [92, 57, 5]]) { b.ellipse(x - r, y - r / 3, x + r, y + r / 3, C([62, 134, 70])); b.ellipse(x - r + 2, y - r / 3, x + r - 2, y, C([104, 176, 88])); }
    b.ellipse(116, 53, 125, 60, C([96, 168, 74])); b.rect(117, 52, 119, 55, C([96, 168, 74])); b.rect(122, 52, 124, 55, C([96, 168, 74])); b.set(118, 53, C([30, 30, 30])); b.set(123, 53, C([30, 30, 30])); b.line(118, 57, 123, 57, C([40, 84, 44])); b.poly([[117, 52], [118, 48], [120, 50], [121, 47], [122, 50], [124, 48], [125, 52]], C([240, 196, 60]));
    for (let i = 0; i < 26; i++) { const x = Math.floor(hsh(i, 8) * W), h = 8 + Math.floor(hsh(i, 9) * 12), y = 72; b.line(x, y - h, x, y, C([44, 78, 52])); if (i % 2) b.rect(x, y - h - 3, x, y - h, C([126, 84, 52])); }
    for (const [x, y] of [[28, 40], [70, 47], [98, 36], [142, 44], [160, 52]]) { disc(b, x, y, 2, [190, 230, 170]); b.set(x, y, C([255, 255, 220])); }
  },
  mines: (b) => {
    b.rect(0, 0, W, H, C([34, 28, 40])); for (let i = 0; i < 260; i++) { const x = Math.floor(hsh(i, 1) * W), y = Math.floor(hsh(i, 2) * H); b.rect(x, y, x + 3, y + 1, C(hsh(i, 3) < 0.5 ? [42, 36, 50] : [28, 22, 34])); }
    disc(b, 88, 32, 30, [58, 44, 46]); disc(b, 88, 32, 21, [92, 64, 48]); disc(b, 88, 32, 12, [150, 98, 54]);
    for (const x of [14, 46, 122, 154]) { b.rect(x, 0, x + 11, H, C([74, 66, 80])); b.rect(x, 0, x + 3, H, C([98, 90, 104])); b.rect(x + 9, 0, x + 11, H, C([54, 48, 60])); b.rect(x - 2, 8, x + 13, 12, C([112, 102, 116])); b.rect(x - 2, 54, x + 13, 58, C([88, 80, 94])); }
    b.rect(0, 58, W, H, C([52, 44, 52])); b.rect(60, 58, 116, H, C([18, 14, 22])); b.rect(58, 55, 118, 58, C([134, 92, 56])); for (let x = 60; x < 118; x += 5) b.rect(x, 55, x, 58, C([92, 60, 40])); b.line(58, 49, 88, 53, C([176, 130, 84])); b.line(88, 53, 118, 49, C([176, 130, 84]));
    b.line(88, 0, 88, 24, C([120, 110, 120])); b.rect(84, 24, 92, 38, C([214, 160, 60])); b.rect(86, 26, 90, 36, C([255, 236, 160])); b.poly([[88, 27], [90, 33], [88, 35], [86, 33]], C([255, 150, 60])); b.rect(83, 23, 93, 24, C([150, 100, 40])); b.rect(83, 38, 93, 39, C([150, 100, 40]));
    for (const [x, y, c] of [[36, 64, [110, 220, 240]], [40, 66, [90, 180, 230]], [140, 64, [230, 120, 180]], [168, 65, [140, 230, 150]], [8, 66, [230, 190, 90]]] as [number, number, RGB][]) b.poly([[x - 2, y + 4], [x, y - 5], [x + 2, y + 4]], C(c));
  },
  coast: (b) => {
    sky(b, [[74, 150, 214], [144, 204, 234], [252, 226, 184]], 36); disc(b, 138, 27, 8, [255, 244, 190]); cloud(b, 40, 14, 1, [255, 255, 255], [214, 232, 242]); cloud(b, 100, 9, 0.7, [255, 255, 255], [214, 232, 242]);
    b.rect(0, 34, W, 58, C([48, 142, 190])); b.rect(0, 46, W, 58, C([84, 186, 200])); for (let i = 0; i < 46; i++) { const x = Math.floor(hsh(i, 1) * W), y = 35 + Math.floor(hsh(i, 2) * 20); b.line(x, y, x + 5, y, C(y < 46 ? [92, 176, 212] : [160, 226, 224])); }
    for (let x = 0; x < W; x++) { const y = 56 + Math.round(Math.sin(x / 15) * 2.4); b.rect(x, y, x, y + 1, C([250, 254, 250])); b.rect(x, y + 2, x, H, C([246, 226, 178])); if (hsh(x, 5) < 0.16) b.set(x, y + 5 + Math.floor(hsh(x, 6) * 9), C([224, 198, 146])); }
    b.poly([[0, 20], [22, 16], [34, 30], [40, 58], [0, 60]], C([132, 122, 128])); b.poly([[0, 20], [22, 16], [28, 26], [10, 30]], C([164, 156, 156])); b.ellipse(12, 40, 28, 60, C([44, 40, 60]));
    for (const [x, y, k] of [[152, 64, 1], [118, 68, 0.6]]) { b.ellipse(x - 8 * k, y - 6 * k, x + 8 * k, y + 5 * k, C([232, 140, 160])); b.ellipse(x - 6 * k, y - 5 * k, x + 4 * k, y + 2 * k, C([252, 196, 206])); b.line(x - 4 * k, y - 3 * k, x - 6 * k, y + 3 * k, C([206, 108, 136])); b.line(x, y - 5 * k, x, y + 4 * k, C([206, 108, 136])); }
    b.line(70, 66, 74, 40, C([140, 96, 60])); b.line(71, 66, 75, 40, C([110, 72, 46])); for (const [dx, dy] of [[-13, 2], [-9, -5], [1, -8], [11, -4], [13, 4]]) { b.line(75, 39, 75 + dx, 39 + dy, C([60, 140, 74])); b.line(75, 40, 75 + dx, 40 + dy, C([92, 176, 90])); }
  },
  ash: (b) => {
    sky(b, [[62, 34, 60], [142, 58, 62], [246, 150, 82]], 52); ridge(b, 54, 14, [80, 46, 62], 7);
    b.poly([[44, 60], [78, 14], [98, 14], [134, 60]], C([68, 52, 62])); b.poly([[44, 60], [78, 14], [86, 14], [72, 60]], C([92, 72, 80])); b.poly([[78, 14], [98, 14], [94, 19], [82, 19]], C([255, 190, 90]));
    for (const [a, c, d] of [[86, 92, 60], [91, 104, 56], [83, 78, 48]]) { let x = a; for (let y = 17; y < d; y++) { if (y % 4 === 0) x += Math.sign(c - x); b.rect(x, y, x + 1, y, C(y % 5 ? [255, 130, 56] : [255, 214, 110])); } }
    for (let i = 0; i < 6; i++) disc(b, 88 + i * 6 - (i % 2) * 5, 10 - i * 2, 4 + i, i % 2 ? [104, 74, 88] : [122, 90, 98]);
    b.rect(0, 59, W, H, C([48, 36, 46])); for (let i = 0; i < 34; i++) { const x = Math.floor(hsh(i, 4) * W), y = 60 + Math.floor(hsh(i, 5) * 11); b.rect(x, y, x + 3, y, C(i % 5 ? [66, 50, 60] : [230, 110, 60])); }
    // the bird itself, far up
    b.line(140, 26, 148, 30, C([255, 200, 90])); b.line(148, 30, 156, 24, C([255, 200, 90])); b.line(141, 27, 148, 32, C([255, 130, 60])); b.line(148, 32, 156, 25, C([255, 130, 60])); b.line(148, 32, 146, 39, C([255, 90, 60])); b.set(149, 29, C([255, 250, 200]));
    for (let i = 0; i < 22; i++) b.set(Math.floor(hsh(i, 6) * W), Math.floor(hsh(i, 7) * 56), C([255, 190, 100]));
  },
  ice: (b) => {
    sky(b, [[26, 36, 84], [56, 96, 148], [168, 214, 228]], 50); stars(b, 34, 26, 4);
    for (let x = 0; x < W; x++) for (let k = 0; k < 2; k++) { const y = 12 + k * 7 + Math.round(Math.sin(x / 17 + k * 2) * 5); for (let v = 0; v < 8; v++) if ((x + v) % 2 === 0) b.set(x, y + v, C(k ? [96, 180, 200] : [110, 220, 170])); }
    ridge(b, 54, 24, [124, 160, 196], 11, true, [240, 248, 255]); b.rect(0, 57, W, H, C([226, 238, 248])); for (let i = 0; i < 30; i++) { const x = Math.floor(hsh(i, 4) * W), y = 58 + Math.floor(hsh(i, 5) * 13); b.line(x, y, x + 6, y, C([196, 216, 234])); }
    const I: RGB[] = [[226, 246, 255], [166, 214, 240], [112, 168, 214]];
    for (const [x, w, h] of [[70, 9, 26], [97, 9, 26], [80, 16, 36], [62, 6, 17], [108, 6, 17]]) { b.rect(x, 62 - h, x + w, 62, C(I[1])); b.rect(x, 62 - h, x + 2, 62, C(I[0])); b.rect(x + w - 2, 62 - h, x + w, 62, C(I[2])); b.poly([[x - 1, 62 - h], [x + w / 2, 62 - h - w * 1.3], [x + w + 1, 62 - h]], C(I[2])); b.poly([[x - 1, 62 - h], [x + w / 2, 62 - h - w * 1.3], [x + w / 2, 62 - h]], C(I[0])); }
    b.ellipse(84, 46, 92, 62, C([70, 116, 170])); disc(b, 88, 55, 2, [236, 80, 110]); b.line(88, 57, 88, 61, C([90, 170, 110]));
    pine(b, 20, 66, 18, [70, 120, 130]); pine(b, 32, 70, 14, [84, 134, 142]); pine(b, 150, 67, 20, [70, 120, 130]); pine(b, 164, 70, 13, [84, 134, 142]);
  },
  library: (b) => {
    sky(b, [[38, 66, 72], [74, 122, 96], [182, 204, 134]], 56); ridge(b, 50, 20, [52, 92, 76], 13); ridge(b, 58, 12, [38, 72, 60], 15);
    b.rect(0, 58, W, H, C([42, 74, 48])); const S: RGB[] = [[190, 186, 164], [150, 148, 134], [108, 108, 104]];
    for (const [x, w, h] of [[28, 13, 26], [46, 22, 17], [74, 18, 48], [97, 26, 22], [128, 12, 32]]) { b.rect(x, 64 - h, x + w, 64, C(S[1])); b.rect(x, 64 - h, x + 3, 64, C(S[0])); b.rect(x + w - 3, 64 - h, x + w, 64, C(S[2])); for (let k = 0; k < w; k += 5) b.rect(x + k, 64 - h - 2, x + k + 2, 64 - h, C(S[1])); for (let i = 0; i < 7; i++) { const vx = x + Math.floor(hsh(i, x) * w), l = 4 + Math.floor(hsh(i, x + 1) * h * 0.6); b.line(vx, 64 - h, vx, 64 - h + l, C(i % 2 ? [74, 130, 66] : [54, 102, 56])); } }
    b.ellipse(79, 20, 87, 34, C([255, 232, 150])); b.rect(79, 28, 87, 34, C([255, 232, 150])); b.line(83, 20, 83, 34, C(S[2])); b.line(79, 28, 87, 28, C(S[2])); for (let i = 0; i < 40; i++) { const a = hsh(i, 40) * 6.28, r = 8 + hsh(i, 41) * 11; const x = Math.round(83 + Math.cos(a) * r), y = Math.round(27 + Math.sin(a) * r); if ((x + y) % 2) b.set(x, y, C([240, 224, 140])); }
    for (const x of [102, 110, 118]) { b.rect(x, 48, x + 3, 55, C([56, 58, 66])); b.set(x, 48, C(S[1])); }
    for (const [x, y, r] of [[6, 60, 11], [22, 66, 8], [152, 60, 12], [168, 64, 10], [66, 68, 6], [126, 69, 7]]) { disc(b, x, y, r, [48, 100, 56]); disc(b, x - 2, y - 2, r * 0.65, [80, 140, 68]); }
  },
  sky: (b) => {
    sky(b, [[82, 126, 214], [152, 186, 240], [252, 214, 226]], H); disc(b, 24, 16, 9, [255, 250, 214]);
    for (const [x, y, k] of [[20, 60, 1.6], [70, 68, 1.8], [128, 64, 1.7], [168, 56, 1.3], [52, 20, 0.7], [150, 12, 0.8]]) cloud(b, x, y, k, [255, 255, 255], [222, 214, 240]);
    for (const [x, y, k] of [[90, 30, 1.25], [146, 38, 0.8], [40, 42, 0.75]]) {
      b.poly([[x - 22 * k, y], [x + 22 * k, y], [x + 9 * k, y + 14 * k], [x + 2 * k, y + 22 * k], [x - 8 * k, y + 13 * k]], C([142, 110, 104])); b.poly([[x - 22 * k, y], [x, y], [x - 2 * k, y + 18 * k], [x - 8 * k, y + 13 * k]], C([174, 138, 122])); b.ellipse(x - 22 * k, y - 4 * k, x + 22 * k, y + 4 * k, C([112, 184, 96])); b.ellipse(x - 19 * k, y - 4 * k, x + 14 * k, y + 1, C([152, 214, 118]));
      const wx = Math.round(x + 12 * k); b.rect(wx, y, wx + 2, Math.round(y + 24 * k), C([190, 232, 252])); b.line(wx + 1, y, wx + 1, Math.round(y + 20 * k), C([255, 255, 255])); pine(b, Math.round(x - 10 * k), y, Math.round(14 * k), [60, 138, 84]); pine(b, Math.round(x - 3 * k), y + 1, Math.round(10 * k), [70, 150, 90]);
    }
  },
  peak: (b) => {
    sky(b, [[40, 30, 70], [120, 70, 110], [248, 186, 122]], 60); ridge(b, 58, 30, [92, 66, 98], 21, true, [214, 190, 206]);
    b.poly([[36, 72], [90, 6], [146, 72]], C([88, 70, 96])); b.poly([[36, 72], [90, 6], [84, 72]], C([120, 96, 118])); b.poly([[77, 22], [90, 6], [102, 21], [96, 24], [90, 19], [84, 25]], C([246, 240, 248]));
    b.ellipse(72, 44, 108, 70, C([38, 26, 46])); b.poly([[74, 72], [82, 60], [90, 56], [99, 61], [107, 72]], C([240, 196, 60])); for (let i = 0; i < 24; i++) b.set(76 + Math.floor(hsh(i, 1) * 29), 63 + Math.floor(hsh(i, 2) * 9), C([255, 240, 160]));
    b.ellipse(80, 51, 97, 61, C([190, 70, 66])); b.ellipse(93, 47, 102, 54, C([206, 84, 74])); b.poly([[100, 50], [107, 52], [100, 54]], C([206, 84, 74])); b.poly([[95, 48], [94, 43], [98, 47]], C([250, 220, 170])); b.set(98, 50, C([255, 240, 120])); b.line(80, 57, 74, 61, C([190, 70, 66])); b.poly([[84, 52], [80, 42], [92, 51]], C([150, 48, 60]));
    b.rect(0, 68, W, H, C([54, 42, 62])); for (const x of [10, 24, 154, 166]) pine(b, x, 71, 17, [58, 62, 84]);
  },
  edge: (b) => {
    sky(b, [[14, 12, 40], [44, 30, 96], [118, 76, 156]], H); stars(b, 110, 66, 9);
    for (let i = 0; i < 150; i++) { const t = hsh(i, 1), x = Math.round(20 + t * 150), y = Math.round(50 - t * 44 + (hsh(i, 2) - 0.5) * 16); b.set(x, y, C(i % 3 ? [170, 140, 226] : [250, 226, 246])); }
    b.poly([[0, 52], [74, 54], [84, 60], [78, 72], [0, 72]], C([72, 78, 112])); b.poly([[0, 52], [74, 54], [84, 60], [0, 58]], C([110, 150, 130]));
    for (let x = 4; x < 66; x += 8) { b.rect(x, 47, x + 6, 53, C([146, 146, 170])); b.rect(x, 47, x + 6, 48, C([186, 186, 206])); } b.rect(68, 38, 73, 55, C([146, 146, 170])); b.rect(68, 38, 69, 55, C([186, 186, 206])); b.rect(66, 36, 75, 38, C([186, 186, 206]));
    b.ellipse(40, 57, 60, 64, C([168, 168, 194])); b.ellipse(43, 58, 57, 62, C([60, 44, 140])); for (const [x, y] of [[46, 60], [50, 59], [54, 60], [49, 54], [52, 49], [47, 45]]) b.set(x, y, C([255, 246, 190]));
    disc(b, 138, 24, 11, [250, 236, 200]); disc(b, 143, 21, 10, [58, 38, 108]);
  },
  beyond: (b) => {
    b.rect(0, 0, W, H, C([232, 214, 170])); for (let i = 0; i < 200; i++) b.rect(Math.floor(hsh(i, 1) * W), Math.floor(hsh(i, 2) * H), Math.floor(hsh(i, 1) * W) + 2, Math.floor(hsh(i, 2) * H), C(i % 2 ? [222, 202, 154] : [240, 226, 188]));
    const ink: RGB = [122, 86, 54]; b.line(0, 0, 0, H, C(ink)); for (let x = 0; x < 78; x += 1) { const y = 46 + Math.round(Math.sin(x / 9) * 5 + Math.sin(x / 4) * 1.5); b.set(x, y, C(ink)); b.set(x, y + 1, C([176, 142, 96])); }
    for (const [x, y] of [[14, 32], [22, 28], [30, 33]]) { b.line(x - 5, y + 6, x, y - 4, C(ink)); b.line(x, y - 4, x + 5, y + 6, C(ink)); } for (let i = 0; i < 9; i++) if (i % 2 === 0) b.line(40 + i * 9, 24 + i * 2, 45 + i * 9, 25 + i * 2, C([190, 70, 60]));
    // the torn edge, and stars behind it
    for (let y = 0; y < H; y++) { const x = 112 + Math.round(Math.sin(y / 5) * 4 + (hsh(y, 7) - 0.5) * 5); b.rect(x, y, W, y, C(mix([30, 24, 76], [78, 52, 130], y / H))); b.rect(x - 2, y, x, y, C([250, 242, 216])); }
    for (let i = 0; i < 60; i++) { const x = 122 + Math.floor(hsh(i, 11) * 52), y = Math.floor(hsh(i, 12) * H); b.set(x, y, C(i % 4 ? [226, 226, 255] : [255, 240, 180])); }
    b.poly([[148, 22], [151, 31], [160, 32], [153, 38], [156, 47], [148, 42], [140, 47], [143, 38], [136, 32], [145, 31]], C([250, 206, 80])); b.poly([[148, 22], [151, 31], [148, 34], [145, 31]], C([255, 240, 170])); b.poly([[148, 42], [140, 47], [143, 38], [148, 36]], C([222, 160, 50]));
  },
};

const cache = new Map<string, HTMLCanvasElement>();
export function placePicture(id: string): HTMLCanvasElement {
  let cv = cache.get(id);
  if (!cv) { const b = new PixelBuffer(W, H); (P[id] ?? P.beyond)(b); cv = b.toCanvas(); cache.set(id, cv); }
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d')!.drawImage(cv, 0, 0);
  return out;
}
