// Five villages, each kept in its own place on this device, plus backups as files.
import { World } from './world/world';

export const SLOTS = 5;
/** the single save from before there were five places */
const OLD_KEY = 'hearthwood-save-v1';
const META_KEY = 'hearthwood-slots-v1';
const key = (n: number) => `hearthwood-slot-${n}`;

interface Meta { last: number; slots: Record<number, { name: string; at: number; pic?: string }> }
export interface Slot {
  n: number;
  state: 'empty' | 'ok' | 'bad';
  name: string;
  /** when it was last saved (ms) */
  at: number;
  pic?: string;
  pop: number; rank: number; year: number; season: number; gold: number;
}

const NAMES = ['Hearthwood', 'Mossbrook', 'Fernhollow', 'Oakmere', 'Willowdale', 'Foxglen', 'Honeyford', 'Thistledown', 'Pinewatch', 'Rosewick', 'Amberfield', 'Larkmoor'];
export const NAME_MAX = 16;
/** letters our pixel font can draw, and no accents */
export const cleanName = (s: string) => s.normalize('NFD').replace(/[^A-Za-z0-9 .,!?'&()+-]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();

const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
/** true only when the text is really in storage afterwards */
function put(k: string, v: string): boolean { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch { return false; } }

function meta(): Meta {
  try {
    const m = JSON.parse(read(META_KEY) ?? '');
    if (m && typeof m.slots === 'object' && m.slots) return { last: Number(m.last) || 0, slots: m.slots };
  } catch { /* nothing yet, or damaged: the villages themselves are kept apart from this */ }
  return { last: 0, slots: {} };
}
function putMeta(m: Meta) {
  if (put(META_KEY, JSON.stringify(m))) return;
  // short of room: the pictures can go
  for (const s of Object.values(m.slots)) delete s.pic;
  put(META_KEY, JSON.stringify(m));
}

/** opens a saved village, or throws when it is damaged */
export function openWorld(json: string): World {
  const d = JSON.parse(json);
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
  const cells = 48 * 48;
  const good = d && num(d.v) && num(d.seed) && num(d.pop) && num(d.day) && num(d.dayT) && num(d.nextId) && num(d.happiness)
    && ['water', 'road', 'tree', 'rock', 'ground'].every((k) => Array.isArray(d[k]) && d[k].length === cells)
    && Array.isArray(d.plots) && d.plots.length === 36
    && Array.isArray(d.buildings) && d.buildings.every((b: Record<string, unknown>) => b && typeof b.type === 'string' && [b.id, b.tx, b.ty, b.w, b.d].every(num) && (b.w as number) <= 4 && (b.d as number) <= 4)
    && d.res && Object.values(d.res).every(num);
  if (!good) throw new Error('not a village');
  return World.deserialize(json);
}

/** brings the one old save into the first place. The old copy is left alone. */
function migrate() {
  if (read(META_KEY) !== null) return;
  for (let n = 1; n <= SLOTS; n++) if (read(key(n)) !== null) return;
  const old = read(OLD_KEY);
  if (old && put(key(1), old)) putMeta({ last: 1, slots: { 1: { name: NAMES[0], at: Date.now() } } });
}

export const store = {
  start() { migrate(); },
  has: (n: number) => read(key(n)) !== null,
  raw: (n: number) => read(key(n)),
  any(): boolean { for (let n = 1; n <= SLOTS; n++) if (store.has(n)) return true; return false; },
  /** the village played last, or 0 */
  last(): number { const m = meta(); if (m.last && store.has(m.last)) return m.last; for (let n = 1; n <= SLOTS; n++) if (store.has(n)) return n; return 0; },
  name(n: number): string { return meta().slots[n]?.name || `Village ${n}`; },
  setLast(n: number) { const m = meta(); m.last = n; putMeta(m); },
  rename(n: number, name: string) { const m = meta(); m.slots[n] = { ...(m.slots[n] ?? { at: 0 }), name }; putMeta(m); },
  load(n: number): World | null { const s = read(key(n)); if (!s) return null; try { return openWorld(s); } catch { return null; } },
  /** false when the device did not keep it */
  write(n: number, json: string, more: { name?: string; pic?: string; last?: boolean } = {}): boolean {
    if (!put(key(n), json)) return false;
    const m = meta(), was = m.slots[n];
    m.slots[n] = { name: more.name ?? was?.name ?? `Village ${n}`, at: Date.now(), pic: more.pic ?? was?.pic };
    if (more.last !== false) m.last = n;
    putMeta(m);
    return true;
  },
  remove(n: number) {
    try { localStorage.removeItem(key(n)); } catch { /* nothing to remove */ }
    const m = meta(); delete m.slots[n]; if (m.last === n) m.last = 0; putMeta(m);
  },
  list(): Slot[] {
    const m = meta(), out: Slot[] = [];
    for (let n = 1; n <= SLOTS; n++) {
      const i = m.slots[n], base = { n, name: i?.name || `Village ${n}`, at: i?.at ?? 0, pic: i?.pic, pop: 0, rank: 0, year: 1, season: 0, gold: 0 };
      if (!store.has(n)) { out.push({ ...base, state: 'empty' }); continue; }
      const w = store.load(n);
      out.push(w ? { ...base, state: 'ok', pop: w.pop, rank: w.rank, year: w.year, season: w.season, gold: w.res.gold } : { ...base, state: 'bad' });
    }
    return out;
  },
  /** a name none of the villages has yet */
  freshName(not = ''): string {
    const used = new Set(Object.values(meta().slots).map((s) => s.name));
    const free = NAMES.filter((x) => !used.has(x) && x !== not);
    return !used.size ? NAMES[0] === not ? free[0] : NAMES[0] : free.length ? free[Math.floor(Math.random() * free.length)] : 'New village';
  },
  /** a backup of one village, as a file */
  backup(n: number): File | null {
    const s = read(key(n));
    if (!s) return null;
    const name = store.name(n), w = store.load(n);
    const text = w ? `{"app":"hearthwood","name":${JSON.stringify(name)},"world":${s}}` : s;
    return new File([text], `Hearthwood ${name.replace(/[^A-Za-z0-9 -]/g, '')}${w ? ` year ${w.year}` : ''}.txt`, { type: 'text/plain' });
  },
  /** puts a backup file into an empty place; returns its name, or null when the file is not a village or could not be kept */
  restore(n: number, text: string): { ok: true; name: string } | { ok: false; why: 'file' | 'room' | 'taken' } {
    if (store.has(n)) return { ok: false, why: 'taken' };
    let json: string, name = '';
    try {
      const d = JSON.parse(text.trim());
      name = typeof d?.name === 'string' ? cleanName(d.name) : '';
      json = JSON.stringify(d?.app === 'hearthwood' ? d.world : d);
      openWorld(json);
    } catch { return { ok: false, why: 'file' }; }
    name ||= store.freshName();
    return store.write(n, json, { name, last: false }) ? { ok: true, name } : { ok: false, why: 'room' };
  },
};

/** hands a file to the phone: the share sheet on iPhone (Save to Files), a download elsewhere */
export async function giveFile(f: File): Promise<'done' | 'cancelled' | 'failed'> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return 'done'; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; /* fall back to a download */ }
  }
  try {
    const a = document.createElement('a'), url = URL.createObjectURL(f);
    a.href = url; a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return 'done';
  } catch { return 'failed'; }
}
