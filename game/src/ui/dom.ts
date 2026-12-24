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
  texts.set(cv, { s, opts });
  return px(cv, opts.scale ?? 1);
}
type TxtOpts = { color?: string; shadow?: string | null; scale?: number; wrap?: number; center?: boolean };
/** what each text canvas says, so it can be drawn again narrower */
const texts = new WeakMap<HTMLCanvasElement, { s: string; opts: TxtOpts }>();
const CONTAINERS = '.btn, .card, .box, .unlock, .title, .hudbox, .hint, .toast, .title-scr';

/** how far a text sticks out of the box it is in, in CSS px */
export function overflowOf(cv: Element): number {
  const c = cv.closest(CONTAINERS);
  if (!c) return 0;
  const r = cv.getBoundingClientRect(), b = c.getBoundingClientRect(), st = getComputedStyle(c);
  if (!r.width || !b.width) return 0;
  return Math.max(0, r.right - (b.right - parseFloat(st.paddingRight))) + Math.max(0, b.left + parseFloat(st.paddingLeft) - r.left);
}

/** safety net for every page: any text wider than its box is wrapped (or drawn smaller) until it fits */
export function fitText(root: HTMLElement) {
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (const cv of root.querySelectorAll<HTMLCanvasElement>('canvas.px')) {
      const over = overflowOf(cv);
      if (over < 0.6) continue;
      // in a row the longest text gives way, not simply the last one
      const box = cv.closest(CONTAINERS)!;
      let row: Element = cv;
      while (row.parentElement && row.parentElement !== box && !row.classList.contains('between')) row = row.parentElement;
      const all = [...row.querySelectorAll('canvas')].concat(row === cv ? [cv] : []).filter((x) => texts.has(x));
      const t = (row.classList.contains('row') || row.classList.contains('between') ? all : all.filter((x) => x === cv)).sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
      if (!t) continue;
      const m = texts.get(t)!, scale = m.opts.scale ?? 1;
      const next: TxtOpts = { ...m.opts };
      if (scale > 1) next.scale = scale - 1;
      else {
        const w = Math.floor((t.getBoundingClientRect().width - over) / uiScaleOf(t)) - 1;
        if (w < 24 || (m.opts.wrap && w >= m.opts.wrap)) continue;
        next.wrap = w;
      }
      const n = txt(m.s, next);
      if (n.width === t.width && next.scale === m.opts.scale) continue;
      t.width = n.width; t.height = n.height;
      t.getContext('2d')!.drawImage(n, 0, 0);
      px(t, next.scale ?? 1);
      texts.set(t, { s: m.s, opts: next });
      changed = true;
    }
    if (!changed) return;
  }
}
const uiScaleOf = (e: Element) => parseFloat(getComputedStyle(e).getPropertyValue('--u')) || 2;
/** keep everything inside root fitted, also after it changes */
export function keepFitted(root: HTMLElement) {
  new MutationObserver(() => fitText(root)).observe(root, { childList: true, subtree: true });
}

/** the notch and rounded corners take space on both sides of an iPhone held sideways */
let probe: HTMLElement | null = null;
export function sideInsets(): number {
  if (!probe) { probe = el('div', 'probe'); document.body.appendChild(probe); }
  const s = getComputedStyle(probe);
  return (parseFloat(s.paddingLeft) || 0) + (parseFloat(s.paddingRight) || 0);
}

export const safeBottom = (): number => { sideInsets(); return parseFloat(getComputedStyle(probe!).paddingBottom) || 0; };

/** short number for the strip at the top: 950, 4.6k, 76k, 1.2M */
export function tiny(n: number): string {
  n = Math.floor(n);
  const cut = (v: number, d: string) => (v < 10 ? (Math.floor(v * 10) / 10).toFixed(1).replace('.0', '') : Math.floor(v).toString()) + d;
  return n < 1000 ? `${n}` : n < 1e6 ? cut(n / 1000, 'k') : cut(n / 1e6, 'M');
}
/** dark text for parchment */
export const dtxt = (s: string, opts: { scale?: number; wrap?: number; center?: boolean; color?: string } = {}) =>
  txt(s, { ...opts, color: opts.color ?? DARK, shadow: null });

/** real, readable text: a bookish serif for reading, its sans-serif sister for numbers and labels (class num) */
export const say = (s: string, cls = ''): HTMLElement => { const e = el('span', 'say ' + cls); e.textContent = s; return e; };

/** a building drawn small enough for a card, w by h in art pixels; crisp steps of half a pixel */
export function thumb(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const t = trimmed(src), k = [1.5, 1, 0.75, 0.5].find((x) => t.width * x <= w && t.height * x <= h) ?? Math.min(w / t.width, h / t.height);
  return px(t, k);
}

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
  // rounded down, so it never looks like more than there is
  const cut = (v: number, d: string) => (v < 100 ? (Math.floor(v * 10) / 10).toFixed(1).replace('.0', '') : `${Math.floor(v)}`) + d;
  if (n >= 1e6) return cut(n / 1e6, 'M');
  if (n >= 10000) return cut(n / 1000, 'k');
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
  const width = window.innerWidth - sideInsets();
  const avail = window.innerWidth > window.innerHeight && !full ? width / 2 : width;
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
  const stack = Math.min((window.innerWidth - sideInsets()) / u - 14, isWide() ? 420 : 210);
  const col = twoCols && isWide() ? (stack - 6) / 2 : stack;
  return Math.max(80, Math.floor(col - 18));
}
