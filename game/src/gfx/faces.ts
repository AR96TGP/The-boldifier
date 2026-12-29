// Little portraits for villagers with a request: the same number always gives the same person.
import { C, PixelBuffer, lighten, rng, type RGB } from './pixel';
import { HAIR, OUTLINE, SHIRTS } from './palette';

const SKINS: RGB[] = [[250, 212, 176], [236, 188, 148], [214, 158, 116], [176, 118, 82], [130, 84, 60]];
const HAIRS: RGB[] = [...HAIR, [226, 222, 214], [226, 120, 60], [110, 74, 46]];
const HATS: RGB[] = [[180, 70, 60], [70, 110, 160], [90, 140, 80], [200, 160, 70], [130, 90, 160], [150, 110, 70]];
const EYE = C([44, 32, 40]);

export function face(who: number): HTMLCanvasElement {
  const r = rng(who * 7919 + 13), one = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  r();
  const b = new PixelBuffer(24, 26), skin = one(SKINS), hair = one(HAIRS), top = one(SHIRTS), hat = one(HATS);
  const style = Math.floor(r() * 5), wear = Math.floor(r() * 6), beard = r() < 0.28 && style < 3, S = C(skin), D = C(lighten(skin, -26)), H = C(hair), HL = C(lighten(hair, 26));
  // long hair hangs behind the shoulders
  if (style === 3) { b.ellipse(5, 4, 18, 20, H); b.rect(5, 12, 18, 21, H); }
  if (style === 4) { b.ellipse(2, 11, 6, 17, H); b.ellipse(17, 11, 21, 17, H); }
  // shoulders and collar
  b.ellipse(3, 19, 20, 32, C(top)); b.rect(3, 24, 20, 25, C(top)); b.line(4, 23, 6, 21, C(lighten(top, 30)));
  b.rect(10, 17, 13, 21, D); b.poly([[8, 20], [15, 20], [11.5, 24]], C(lighten(top, -34))); b.poly([[9, 19], [14, 19], [11.5, 22]], D);
  // head
  b.ellipse(6, 5, 17, 19, S); b.rect(5, 11, 5, 13, S); b.rect(18, 11, 18, 13, D);
  b.line(16, 8, 17, 14, D); b.line(15, 16, 16, 15, D);
  // hair
  b.ellipse(5, 2, 18, 9, H); b.rect(5, 6, 6, 10, H); b.rect(17, 6, 18, 10, H); b.line(8, 3, 12, 3, HL);
  if (style === 0) { b.rect(7, 8, 9, 9, H); b.rect(13, 8, 14, 8, H); }
  if (style === 1) { b.poly([[6, 9], [16, 6], [16, 9], [12, 8]], H); }
  if (style === 2) { b.rect(7, 7, 16, 8, S); b.set(8, 7, H); b.set(15, 7, H); }
  if (style === 3) { b.rect(5, 6, 6, 18, H); b.rect(17, 6, 18, 18, H); }
  // face
  b.rect(8, 11, 9, 12, EYE); b.rect(14, 11, 15, 12, EYE); b.set(8, 11, C([255, 255, 255])); b.set(14, 11, C([255, 255, 255]));
  b.line(8, 9, 9, 9, C(lighten(hair, -20))); b.line(14, 9, 15, 9, C(lighten(hair, -20)));
  b.set(11, 13, D); b.set(12, 13, D);
  const cheek = C([Math.min(255, skin[0] + 6), Math.max(0, skin[1] - 34), Math.max(0, skin[2] - 26)]); b.set(7, 14, cheek); b.set(16, 14, cheek);
  if (beard) { b.ellipse(7, 14, 16, 21, H); b.rect(9, 14, 14, 15, S); b.line(9, 15, 14, 15, HL); }
  const lip = C(beard ? [230, 150, 130] : lighten(skin, -70)); b.line(10, 16, 13, 16, lip); if (!beard) { b.set(9, 15, lip); b.set(14, 15, lip); }
  // hats and other things
  if (wear === 0) { b.ellipse(6, 0, 17, 7, C(hat)); b.rect(3, 6, 20, 7, C(lighten(hat, -26))); b.line(8, 2, 11, 1, C(lighten(hat, 30))); }
  if (wear === 1) { b.poly([[5, 7], [18, 7], [17, 3], [8, 0]], C(hat)); b.line(5, 7, 18, 7, C(lighten(hat, -30))); b.line(16, 3, 20, 0, C([244, 240, 226])); }
  if (wear === 2) { b.ellipse(4, 1, 19, 9, C([240, 232, 214])); b.rect(7, 8, 16, 9, S); b.line(5, 8, 18, 8, C([204, 192, 170])); }
  if (wear === 3) { for (let i = 0; i < 5; i++) { const x = 6 + i * 3; b.rect(x - 1, 4, x, 5, C([[236, 110, 130], [250, 214, 90], [246, 240, 230]][i % 3] as unknown as RGB)); } b.line(5, 6, 18, 6, C([84, 140, 70])); }
  b.outline(C(OUTLINE));
  return b.toCanvas();
}
