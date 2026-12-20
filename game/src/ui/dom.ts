// Small DOM helpers for the pixel UI.
import { renderText, textWidth } from '../gfx/font';
import { icon } from '../gfx/icons';
import { RES_KEYS, type Res } from '../world/defs';

export const LIGHT = '#fbf0d2';
export const DARK = '#3a2618';
export const INK = '#2a1c16';

export function setUiScale(): number {
  const m = Math.min(window.innerWidth, window.innerHeight);
  const target = m < 360 ? 1.5 : m < 520 ? 2 : m < 800 ? 3 : 4;
  // snap so one art pixel is a whole number of device pixels (keeps pixel art crisp)
  const dpr = window.devicePixelRatio || 1;
  const u = Math.max(1, Math.round(target * dpr)) / dpr;
  document.documentElement.style.setProperty('--u', u + 'px');
  return u;
}

export function px(cv: HTMLCanvasElement, scale = 1): HTMLCanvasElement {
  cv.classList.add('px');
  cv.style.width = `calc(var(--u) * ${cv.width * scale})`;
  cv.style.height = `calc(var(--u) * ${cv.height * scale})`;
  return cv;
}

export function txt(s: string, opts: { color?: string; shadow?: string | null; scale?: number; wrap?: number; center?: boolean } = {}): HTMLCanvasElement {
  const cv = renderText(s, opts.color ?? LIGHT, opts.shadow === undefined ? INK : opts.shadow, opts.wrap ?? 0, opts.center ? 'center' : 'left');
  return px(cv, opts.scale ?? 1);
}
/** dark text for parchment */
export const dtxt = (s: string, opts: { scale?: number; wrap?: number; center?: boolean; color?: string } = {}) =>
  txt(s, { ...opts, color: opts.color ?? DARK, shadow: null });

export function ico(name: string, scale = 1): HTMLCanvasElement {
  return px(icon(name), scale);
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: (Node | null | false)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k) e.appendChild(k);
  return e;
}

export const uiHooks = { click: () => {} };

export function btn(kids: (Node | null)[], onClick: () => void, cls = ''): HTMLButtonElement {
  const b = el('button', 'btn ' + cls, ...kids);
  b.addEventListener('click', (e) => { e.stopPropagation(); uiHooks.click(); onClick(); });
  return b;
}

export function fmt(n: number): string {
  n = Math.floor(n);
  if (n >= 10000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k';
  return n.toLocaleString('en-US');
}


export function costRow(cost: Partial<Res>, have: Res | null, dark = true): HTMLElement {
  const row = el('div', 'costs');
  let any = false;
  for (const k of RES_KEYS) {
    const v = cost[k];
    if (!v) continue;
    any = true;
    const short = have && have[k] < v;
    row.appendChild(el('div', 'chip', ico(k), short ? txt(fmt(v), { color: '#c8463c', shadow: null }) : dark ? dtxt(fmt(v)) : txt(fmt(v))));
  }
  if (!any) row.appendChild(dark ? dtxt('Free') : txt('Free'));
  return row;
}

/** label that uses double size when it fits on screen, else normal size */
export function ltxt(s: string, reserve = 60, full = false): HTMLCanvasElement {
  const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2;
  const avail = window.innerWidth > window.innerHeight && !full ? window.innerWidth / 2 : window.innerWidth;
  const fits = textWidth(s) * 2 * u + reserve * u <= Math.min(avail, 800);
  return txt(s, { scale: fits ? 2 : 1 });
}

/** copy of a sprite canvas cropped to its opaque pixels */
export function trimmed(src: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = src.getContext('2d')!;
  const d = ctx.getImageData(0, 0, src.width, src.height).data;
  let x0 = src.width, y0 = src.height, x1 = -1, y1 = -1;
  for (let y = 0; y < src.height; y++)
    for (let x = 0; x < src.width; x++)
      if (d[(y * src.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const out = document.createElement('canvas');
  if (x1 < 0) { out.width = out.height = 1; return out; }
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** trimmed sprite scaled by the largest whole number that fits in a w×h box (art px) */
export function fitSprite(src: HTMLCanvasElement, w: number, h: number, maxScale = 3): HTMLCanvasElement {
  const t = trimmed(src);
  const sc = Math.max(1, Math.min(maxScale, Math.floor(Math.min(w / t.width, h / t.height))));
  return px(t, sc);
}

export function uiScale(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2;
}
export const isWide = () => window.innerWidth > window.innerHeight;

/** usable text width (art px) inside a box; halves in two-column (landscape) layouts */
export function contentW(twoCols = true): number {
  const u = uiScale();
  const stack = Math.min(window.innerWidth / u - 14, isWide() ? 420 : 210);
  const col = twoCols && isWide() ? (stack - 6) / 2 : stack;
  return Math.max(80, Math.floor(col - 18));
}
