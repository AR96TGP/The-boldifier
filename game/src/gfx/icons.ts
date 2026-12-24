// UI icons, 12x12, drawn in code.
import { PixelBuffer, C } from './pixel';
import * as P from './palette';

type Draw = (b: PixelBuffer) => void;
const S = 12;

const D: Record<string, Draw> = {
  gold: (b) => {
    b.ellipse(1, 2, 10, 11, C(P.GOLD[0])); b.ellipse(1, 1, 10, 10, C(P.GOLD[2]));
    b.ellipse(3, 3, 8, 8, C(P.GOLD[1])); b.line(4, 3, 6, 3, C(P.GOLD[3])); b.set(3, 4, C(P.GOLD[3]));
    b.line(5, 4, 5, 7, C(P.GOLD[0]));
  },
  wood: (b) => {
    for (const [x, y] of [[1, 6], [6, 6], [3.5, 2]] as const) {
      b.ellipse(x, y, x + 4, y + 4, C(P.WOOD[2]));
      b.ellipse(x + 1, y + 1, x + 3, y + 3, C([220, 180, 120]));
      b.set(x + 2, y + 2, C(P.WOOD[1]));
    }
  },
  stone: (b) => {
    b.poly([[1, 10], [2, 5], [5, 2], [9, 3], [11, 7], [10, 10]], C(P.STONE[2]));
    b.poly([[2, 9], [3, 5], [5, 3], [8, 4], [8, 8]], C(P.STONE[1]));
    b.line(4, 4, 6, 3, C(P.STONE[0])); b.set(3, 5, C(P.STONE[0]));
  },
  food: (b) => {
    b.ellipse(2, 3, 10, 11, C([200, 50, 50])); b.ellipse(2, 3, 8, 9, C([230, 80, 70]));
    b.set(4, 5, C([255, 190, 170])); b.set(4, 4, C([255, 190, 170]));
    b.line(6, 0, 6, 3, C(P.WOOD[2])); b.line(7, 1, 9, 1, C(P.LEAF[3])); b.set(8, 2, C(P.LEAF[2]));
  },
  pop: (b) => {
    b.rect(4, 1, 7, 4, C(P.SKIN)); b.line(4, 1, 7, 1, C(P.HAIR[1])); b.set(4, 2, C(P.HAIR[1]));
    b.rect(2, 6, 9, 11, C([80, 120, 190])); b.line(3, 6, 8, 6, C([110, 150, 220])); b.rect(4, 6, 7, 7, C(P.SKIN));
  },
  happy: (b) => {
    b.poly([[1, 3], [3, 1], [6, 4], [9, 1], [11, 3], [11, 5], [6, 10], [1, 5]], C([220, 60, 70]));
    b.set(3, 3, C([255, 170, 170])); b.set(3, 4, C([255, 170, 170]));
  },
  build: (b) => {
    b.line(2, 10, 7, 5, C(P.WOOD[1])); b.line(3, 10, 8, 5, C(P.WOOD[2]));
    b.poly([[5, 3], [8, 0], [11, 3], [8, 6]], C(P.STONE[1])); b.line(6, 3, 8, 1, C(P.STONE[0]));
  },
  menu: (b) => { for (const y of [2, 5, 8]) b.rect(1, y, 10, y + 1, C(P.PLASTER[0])); },
  pause: (b) => { b.rect(3, 2, 4, 9, C(P.PLASTER[0])); b.rect(7, 2, 8, 9, C(P.PLASTER[0])); },
  play: (b) => { b.poly([[3, 1], [9, 5.5], [3, 10]], C(P.PLASTER[0])); },
  fast: (b) => { b.poly([[1, 2], [5, 5.5], [1, 9]], C(P.PLASTER[0])); b.poly([[6, 2], [10, 5.5], [6, 9]], C(P.PLASTER[0])); },
  back: (b) => { b.poly([[1, 5.5], [6, 1], [6, 4], [10, 4], [10, 7], [6, 7], [6, 10]], C(P.PLASTER[0])); },
  check: (b) => { b.line(1, 6, 4, 9, C([140, 230, 120])); b.line(1, 5, 4, 8, C([140, 230, 120])); b.line(4, 9, 10, 2, C([140, 230, 120])); b.line(4, 8, 10, 1, C([140, 230, 120])); },
  plus: (b) => { b.rect(5, 1, 6, 10, C([140, 230, 120])); b.rect(1, 5, 10, 6, C([140, 230, 120])); },
  cross: (b) => { b.line(2, 2, 9, 9, C([240, 110, 100])); b.line(2, 3, 8, 9, C([240, 110, 100])); b.line(9, 2, 2, 9, C([240, 110, 100])); b.line(9, 3, 3, 9, C([240, 110, 100])); },
  road: (b) => { b.poly([[0, 6], [6, 3], [11, 6], [6, 9]], C(P.DIRT[2])); b.set(4, 6, C(P.DIRT[0])); b.set(7, 5, C(P.DIRT[0])); },
  shovel: (b) => { b.line(2, 2, 7, 7, C(P.WOOD[1])); b.poly([[6, 8], [8, 6], [11, 9], [9, 11]], C(P.STONE[1])); b.line(1, 2, 2, 1, C(P.WOOD[2])); },
  tree: (b) => { b.rect(5, 8, 6, 11, C(P.WOOD[2])); b.ellipse(1, 0, 10, 8, C(P.LEAF[2])); b.ellipse(2, 1, 6, 5, C(P.LEAF[3])); },
  lock: (b) => { b.rect(2, 5, 9, 11, C(P.GOLD[1])); b.line(3, 5, 3, 2, C(P.STONE[1])); b.line(8, 5, 8, 2, C(P.STONE[1])); b.line(4, 1, 7, 1, C(P.STONE[1])); b.set(5, 8, C(P.WOOD[3])); b.set(6, 8, C(P.WOOD[3])); },
  sun: (b) => { b.ellipse(3, 3, 8, 8, C(P.GOLD[2])); for (const [x, y] of [[5, 0], [5, 11], [0, 5], [11, 5], [1, 1], [10, 1], [1, 10], [10, 10]] as const) b.set(x, y, C(P.GOLD[2])); },
  snow: (b) => { b.line(5, 0, 5, 11, C([230, 240, 255])); b.line(0, 5, 11, 5, C([230, 240, 255])); b.line(2, 2, 9, 9, C([200, 220, 250])); b.line(9, 2, 2, 9, C([200, 220, 250])); },
  leaf: (b) => { b.poly([[1, 10], [3, 3], [10, 1], [8, 8]], C([214, 120, 50])); b.line(1, 10, 8, 3, C([150, 70, 30])); },
  flower: (b) => { b.line(5, 6, 5, 11, C(P.LEAF[2])); for (const [x, y] of [[5, 1], [2, 4], [8, 4], [5, 7]] as const) b.ellipse(x - 1, y - 1, x + 1, y + 1, C([240, 140, 180])); b.set(5, 4, C(P.GOLD[2])); },
  workers: (b) => { b.line(2, 9, 8, 3, C(P.WOOD[1])); b.poly([[6, 1], [10, 1], [11, 4], [9, 2], [7, 3]], C(P.STONE[1])); b.rect(1, 9, 3, 11, C(P.WOOD[2])); },
  home: (b) => { b.poly([[0, 6], [6, 0], [11, 6]], C(P.ROOF_RED[1])); b.rect(2, 6, 9, 11, C(P.PLASTER[0])); b.rect(5, 8, 6, 11, C(P.WOOD[2])); },
  save: (b) => { b.rect(1, 1, 10, 10, C([80, 110, 170])); b.rect(3, 1, 8, 4, C(P.PLASTER[0])); b.rect(3, 6, 8, 10, C([60, 80, 130])); },
  planks: (b) => {
    for (const y of [2, 5, 8]) { b.rect(1, y, 10, y + 2, C(P.WOOD[0])); b.line(1, y + 2, 10, y + 2, C(P.WOOD[2])); b.set(3 + y % 4, y + 1, C(P.WOOD[1])); }
  },
  wheat: (b) => {
    for (const x of [3, 6, 9]) { b.line(x, 4, x - 1, 11, C(P.WHEAT[0])); b.rect(x - 1, 1, x, 5, C(P.WHEAT[2])); b.set(x - 1, 1, C(P.WHEAT[3])); }
  },
  flour: (b) => {
    b.poly([[2, 4], [9, 4], [10, 11], [1, 11]], C([236, 226, 200])); b.rect(3, 1, 8, 4, C([214, 200, 170]));
    b.line(3, 4, 8, 4, C(P.WOOD[2])); b.set(5, 7, C(P.WOOD[2])); b.set(6, 8, C(P.WOOD[2]));
  },
  bread: (b) => {
    b.ellipse(0, 3, 11, 10, C([150, 90, 40])); b.ellipse(0, 2, 11, 8, C([206, 140, 66])); b.ellipse(2, 3, 8, 6, C([232, 176, 96]));
    b.line(3, 5, 4, 4, C([150, 90, 40])); b.line(6, 5, 7, 4, C([150, 90, 40]));
  },
  wool: (b) => {
    for (const [x, y] of [[3, 4], [7, 4], [5, 7], [2, 8], [8, 8]] as const) b.ellipse(x - 2, y - 2, x + 2, y + 2, C([240, 238, 230]));
    b.set(4, 3, C([255, 255, 255])); b.set(6, 7, C([206, 200, 190])); b.set(8, 9, C([206, 200, 190]));
  },
  cloth: (b) => {
    b.rect(1, 2, 10, 10, C([90, 120, 190])); b.rect(1, 2, 10, 3, C([120, 150, 220]));
    for (let x = 2; x < 10; x += 3) b.line(x, 4, x, 10, C([200, 80, 90]));
  },
  water: (b) => { b.poly([[5.5, 0], [10, 7], [5.5, 11], [1, 7]], C(P.WATER[2])); b.ellipse(2, 5, 9, 11, C(P.WATER[2])); b.set(4, 6, C(P.WATER[4])); b.set(4, 7, C(P.WATER[4])); },
  move: (b) => { const c = C(P.PLASTER[0]); b.line(5, 1, 5, 10, c); b.line(6, 1, 6, 10, c); b.line(1, 5, 10, 5, c); b.line(1, 6, 10, 6, c); for (const [x, y] of [[4, 2], [7, 2], [3, 3], [8, 3], [4, 9], [7, 9], [3, 8], [8, 8], [2, 4], [2, 7], [9, 4], [9, 7]] as const) b.set(x, y, c); b.rect(5, 0, 6, 0, c); b.rect(5, 11, 6, 11, c); b.rect(0, 5, 0, 6, c); b.rect(11, 5, 11, 6, c); },
  compass: (b) => { b.ellipse(0, 0, 11, 11, C(P.GOLD[1])); b.ellipse(1, 1, 10, 10, C([246, 240, 222])); b.poly([[8, 2], [7, 6], [5, 4]], C([206, 66, 60])); b.poly([[3, 9], [4, 5], [6, 7]], C([70, 90, 140])); b.line(8, 2, 5, 5, C([206, 66, 60])); b.line(3, 9, 6, 6, C([70, 90, 140])); },
  down: (b) => { b.poly([[1, 3], [10, 3], [5.5, 9]], C(P.PLASTER[0])); },
  up: (b) => { b.poly([[1, 8], [10, 8], [5.5, 2]], C(P.PLASTER[0])); },
  bell: (b) => { b.poly([[3, 3], [8, 3], [10, 9], [1, 9]], C(P.GOLD[2])); b.ellipse(3, 0, 8, 5, C(P.GOLD[2])); b.line(1, 9, 10, 9, C(P.GOLD[0])); b.set(5, 10, C(P.GOLD[0])); b.set(4, 2, C(P.GOLD[3])); },
  mug: (b) => { b.rect(2, 3, 8, 11, C(P.WOOD[1])); b.rect(2, 1, 8, 3, C([250, 246, 230])); b.rect(9, 5, 10, 9, C(P.WOOD[2])); b.line(3, 4, 3, 10, C(P.WOOD[0])); },
  crown: (b) => { b.poly([[1, 3], [3.5, 6], [5.5, 1], [7.5, 6], [10, 3], [9, 10], [2, 10]], C(P.GOLD[2])); b.line(2, 9, 9, 9, C(P.GOLD[0])); b.set(5, 6, C([220, 60, 70])); },
  scroll: (b) => { b.rect(2, 2, 9, 10, C([236, 220, 180])); b.rect(1, 1, 10, 2, C([200, 170, 120])); b.rect(1, 10, 10, 11, C([200, 170, 120])); for (const y of [4, 6, 8]) b.line(3, y, 8, y, C([150, 120, 90])); },
  music: (b) => { b.line(4, 2, 4, 8, C(P.PLASTER[0])); b.line(9, 1, 9, 7, C(P.PLASTER[0])); b.line(4, 2, 9, 1, C(P.PLASTER[0])); b.line(4, 3, 9, 2, C(P.PLASTER[0])); b.ellipse(1, 7, 4, 10, C(P.PLASTER[0])); b.ellipse(6, 6, 9, 9, C(P.PLASTER[0])); },
  sound: (b) => { b.rect(1, 4, 3, 7, C(P.PLASTER[0])); b.poly([[3, 4], [6, 1], [6, 10], [3, 7]], C(P.PLASTER[0])); b.line(8, 3, 9, 5, C(P.PLASTER[0])); b.line(9, 6, 8, 8, C(P.PLASTER[0])); b.line(10, 2, 11, 5, C(P.PLASTER[0])); b.line(11, 6, 10, 9, C(P.PLASTER[0])); },
  hat: (b) => { b.poly([[1, 10], [10, 10], [6, 0]], C([90, 70, 170])); b.line(5, 2, 3, 9, C([120, 100, 200])); b.set(6, 5, C(P.GOLD[3])); b.line(0, 10, 11, 10, C([60, 46, 120])); },
  cart: (b) => { b.rect(1, 4, 10, 7, C(P.WOOD[1])); b.ellipse(2, 7, 5, 10, C(P.WOOD[3])); b.ellipse(6, 7, 9, 10, C(P.WOOD[3])); for (let x = 1; x < 11; x += 2) b.rect(x, 1, x, 3, C(x % 4 === 1 ? P.GOLD[2] : [240, 232, 214])); },
  warn: (b) => { b.poly([[5, 0], [6, 0], [11, 10], [0, 10]], C([200, 70, 60])); b.rect(5, 3, 6, 6, C([255, 246, 220])); b.rect(5, 8, 6, 9, C([255, 246, 220])); },
  flag: (b) => { b.line(2, 0, 2, 11, C(P.WOOD[2])); b.poly([[3, 1], [10, 3], [3, 6]], C([220, 70, 70])); },
  book: (b) => { b.rect(2, 1, 9, 10, C([160, 60, 60])); b.rect(3, 2, 9, 9, C([190, 80, 80])); b.line(2, 10, 9, 10, C([236, 224, 192])); b.line(5, 4, 8, 4, C(P.GOLD[2])); },
  meat: (b) => {
    b.line(8, 8, 11, 11, C([244, 238, 224])); b.set(11, 9, C([244, 238, 224])); b.set(9, 11, C([244, 238, 224])); b.line(8, 9, 10, 11, C([222, 212, 196]));
    b.ellipse(0, 0, 9, 9, C([140, 62, 46])); b.ellipse(1, 1, 7, 7, C([190, 92, 62])); b.ellipse(2, 2, 4, 4, C([232, 150, 110]));
  },
  eye: (b) => {
    b.poly([[0, 5.5], [3, 2], [8, 2], [11, 5.5], [8, 9], [3, 9]], C(P.PLASTER[0]));
    b.ellipse(3, 3, 8, 8, C([80, 120, 190])); b.ellipse(4.5, 4.5, 6.5, 6.5, C([30, 30, 40])); b.set(4, 4, C([255, 255, 255]));
  },
  star: (b) => { b.poly([[5.5, 0], [7, 4], [11, 4.5], [8, 7], [9, 11], [5.5, 9], [2, 11], [3, 7], [0, 4.5], [4, 4]], C(P.GOLD[2])); },
};

const cache = new Map<string, HTMLCanvasElement>();
export function icon(name: string, outline = true): HTMLCanvasElement {
  const key = name + (outline ? '' : '-n');
  let cv = cache.get(key);
  if (!cv) {
    const b = new PixelBuffer(S + 2, S + 2);
    const inner = new PixelBuffer(S, S);
    (D[name] ?? D.star)(inner);
    b.draw(inner, 1, 1);
    if (outline) b.outline(C(P.OUTLINE));
    cv = b.toCanvas();
    cache.set(key, cv);
  }
  const out = document.createElement('canvas');
  out.width = cv.width; out.height = cv.height;
  out.getContext('2d')!.drawImage(cv, 0, 0);
  return out;
}
export const ICON_SIZE = S + 2;
