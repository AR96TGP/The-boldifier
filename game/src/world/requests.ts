// What villagers ask for once the getting-started goals are done, the thanks they give, and what a
// village needs for its next rank. Requests never run out of time and nothing bad happens when you say no.
import { BUILDINGS, DEF, RANKS, RES_KEYS, RES_NAMES, RES_RANK, UPGRADES, WONDERS, WORTH, type Res, type ResKey } from './defs';
import { GOALS } from './goals';
import { PATHS } from './paths';
import type { World, Building, Check } from './world';

export interface Ask {
  /** who asks: gives the name and the face */
  who: number;
  kind: 'bring' | 'build' | 'raise' | 'plant' | 'happy';
  /** a resource or a kind of building */
  item: string;
  /** how many to bring or plant, or the happiness to reach */
  n: number;
  /** build: how many there must be. raise: how many at this level. plant: trees planted when they asked */
  need: number;
  lv?: number;
  /** gold as a thank you */
  gold: number;
  /** which way they say it */
  say: number;
}
export const ASKS_OPEN = 3;
/** a new one comes this many days after the last, while there is room */
export const ASK_GAP = 2;
/** a gift to choose after this many thanks */
export const GIFT_EVERY = 5;
export const GIFT_MAX = 10;
export interface Gift { id: string; name: string; each: string; icon: string; total: (n: number) => string }
export const GIFTS: Gift[] = [
  { id: 'purse', name: 'A Full Purse', each: 'Taxes +2%, forever.', icon: 'gold', total: (n) => `Taxes +${2 * n}%` },
  { id: 'hands', name: 'Helping Hands', each: 'Workshops make 2% more, forever.', icon: 'workers', total: (n) => `Workshops +${2 * n}%` },
  { id: 'soil', name: 'Green Thumbs', each: 'Farms and Fishing Huts make 2% more, forever.', icon: 'food', total: (n) => `Farms +${2 * n}%` },
  { id: 'smiles', name: 'Warm Smiles', each: 'Happiness +2, forever.', icon: 'happy', total: (n) => `Happiness +${2 * n}` },
];

const NAMES = ['Maren', 'Tobin', 'Isolde', 'Wilf', 'Greta', 'Osric', 'Pip', 'Hilda', 'Rowan', 'Edda', 'Bram', 'Linnea', 'Oswin', 'Tilly', 'Alaric', 'Juniper', 'Hugo', 'Sunniva', 'Fenn', 'Matilda', 'Godric', 'Clover', 'Anselm', 'Ysolt', 'Barley', 'Runa', 'Cedric', 'Ottilie', 'Perrin', 'Wren'];
export const askName = (a: Ask) => NAMES[a.who % NAMES.length];

const BRING: string[] = [
  'My cousins are coming to stay, and all nine of them are hungry for help. Could you spare {x}?',
  'We are fixing up the old barn together. With {x} we would be done by sunset!',
  'I promised my sister {x} and then I forgot. Can you save me?',
  'The neighbours had a hard week. I would love to bring them {x}.',
  'I am trying out a new idea. It needs {x} and a little luck.',
];
const FEAST: string[] = [
  'It is my grandmother\'s birthday and the whole street is invited. Could we have {x}?',
  'We want to set one long table down the middle of the road. All we need is {x}.',
  'The children have planned a picnic for everybody. They ask very politely for {x}.',
  'I bet my brother we could eat {x} in one evening. Please help me win.',
];
const BUILD: string[] = [
  'I dreamed about {a} last night. It looked so nice here!',
  'You know what this place is missing? {A}.',
  'My little one draws {a} on every wall. Could we have a real one?',
  'I walked all around the village and thought: here should be {a}.',
];
const RAISE: string[] = [
  'I love how our village looks. Could {t} be even finer?',
  'My friends from the next valley keep bragging. Let us show them something!',
  'I pass by every day and think: this could be something special.',
  'We all talked about it, and we would love to see this one grow.',
];
const PLANT: string[] = ['The birds need somewhere to sing. Would you plant some trees?', 'I miss the shade on warm days. A few trees would be lovely.', 'I found a bag of acorns! Now I only need someone with a shovel.'];
const HAPPY: string[] = ['I would like to hear more laughing in the streets. Can you cheer everyone up?', 'People have been a bit quiet lately. Something nice to look at would help.'];

const an = (name: string) => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** round to a friendly number */
const nice = (n: number) => { const s = n < 20 ? 1 : n < 100 ? 5 : n < 400 ? 10 : n < 2000 ? 50 : 100; return Math.max(s, Math.round(n / s) * s); };
const worth = (c: Partial<Res>) => RES_KEYS.reduce((a, k) => a + (c[k] ?? 0) * (k === 'gold' ? 1 : WORTH[k] ?? 1), 0);
const atLevel = (w: World, type: string, lv: number) => { let n = 0; for (const b of w.buildings.values()) if (b.type === type && w.level(b) >= lv) n++; return n; };

/** what the villager says */
export function askText(a: Ask): string {
  const list = a.kind === 'bring' ? (['food', 'meat', 'bread'].includes(a.item) ? FEAST : BRING) : a.kind === 'build' ? BUILD : a.kind === 'raise' ? RAISE : a.kind === 'plant' ? PLANT : HAPPY;
  const name = DEF.get(a.item)?.name ?? '', one = DEF.get(a.item)?.unique ? `our ${name}` : an(name);
  return list[a.say % list.length].replace('{x}', `${a.n} ${RES_NAMES[a.item as ResKey]?.toLowerCase()}`).replace('{a}', an(name)).replace('{A}', an(name).replace(/^a/, 'A')).replace('{t}', one);
}
/** what there is to do, how far it is, and whether it is done */
export function askState(w: World, a: Ask): { todo: string; have: number; need: number; ok: boolean; icon: string } {
  const r = (todo: string, have: number, need: number, icon: string) => ({ todo, have: Math.min(need, Math.max(0, Math.floor(have))), need, ok: have >= need, icon });
  const name = DEF.get(a.item)?.name ?? '';
  if (a.kind === 'bring') return r(`Give ${a.n} ${RES_NAMES[a.item as ResKey].toLowerCase()}`, w.res[a.item as ResKey], a.n, a.item);
  if (a.kind === 'build') return r(a.need > 1 ? `Have ${a.need}: ${name}` : `Build ${an(name)}`, w.count(a.item), a.need, 'build');
  if (a.kind === 'raise') return r(a.need > 1 ? `${name}: ${a.need} at level ${a.lv}` : `${name} at level ${a.lv}`, atLevel(w, a.item, a.lv!), a.need, 'star');
  if (a.kind === 'plant') return r(`Plant ${a.n} trees`, w.planted - a.need, a.n, 'tree');
  return r(`Happiness ${a.n}%`, w.happiness, a.n, 'happy');
}
/** a building that could be the one to raise */
export function askTarget(w: World, a: Ask): Building | undefined {
  return [...w.buildings.values()].filter((b) => b.type === a.item && w.level(b) < (a.lv ?? 0)).sort((x, y) => w.level(y) - w.level(x) || x.id - y.id)[0];
}
export const askReady = (w: World) => w.asks.some((a) => askState(w, a).ok) || w.giftsWaiting() > 0 || !!w.trip?.open;

/** think of something to ask for that suits this village */
export function newAsk(w: World): Ask {
  const taken = new Set(w.asks.map((a) => `${a.kind}${a.item}`)), free = (kind: string, item: string) => !taken.has(kind + item);
  const thanks = 10 + w.pop * 0.3, pays = (n: number) => nice((n + thanks) * (w.countActive('embassy') ? 1.5 : 1) * (w.has('owl') ? 2 : 1));
  const names = new Set(w.asks.map((a) => a.who % NAMES.length));
  let who = Math.floor(Math.random() * 9000);
  while (names.has(who % NAMES.length)) who++;
  const base = { who, say: Math.floor(Math.random() * 60) };
  const last = w.ledger[w.ledger.length - 1] ?? {};
  const bring = (): Ask | null => {
    const known = (Object.keys(WORTH) as ResKey[]).filter((k) => RES_RANK[k] <= w.rank && free('bring', k) && (w.res[k] >= 5 || Object.values(last[k] ?? {}).some((n) => n > 0.5)));
    if (!known.length) return null;
    const k = pick(known), v = WORTH[k]!;
    // about a third of what there is, but never a joke and never a mountain
    const n = nice(Math.min(40 + w.pop * 1.2, Math.max(15 + w.pop * 0.2, w.res[k] * v * 0.35)) / v);
    return { ...base, kind: 'bring', item: k, n, need: n, gold: pays(n * v * 1.4) };
  };
  const build = (): Ask | null => {
    const all = BUILDINGS.filter((d) => !d.hidden && !d.tool && d.category !== 'wonder' && !d.find && d.rank <= w.rank && free('build', d.id) && !(d.unique && w.count(d.id)) && !(d.nearWater && !w.count(d.id)) && worth(d.cost) <= 150 + w.pop * 8);
    // mostly small pretty things and buildings you do not have yet
    const list = all.flatMap((d) => (d.category === 'decor' ? [d, d, d] : !w.count(d.id) ? [d, d] : [d]));
    if (!list.length) return null;
    const d = pick(list);
    return { ...base, kind: 'build', item: d.id, n: 1, need: w.count(d.id) + 1, gold: pays(worth(d.cost) * 0.6) };
  };
  const raise = (): Ask | null => {
    const can = new Map<string, { lv: number; cost: number }[]>();
    for (const b of w.buildings.values()) {
      if (!PATHS[b.type] && !UPGRADES[b.type] || !free('raise', b.type)) continue;
      const u = w.nextUpgrade(b, b.path ?? 0);
      if (!u || u.rank > w.rank || worth(u.cost) > 200 + w.pop * 10) continue;
      const l = can.get(b.type) ?? [];
      if (!l.some((x) => x.lv === w.level(b) + 1)) l.push({ lv: w.level(b) + 1, cost: worth(u.cost) });
      can.set(b.type, l);
    }
    if (!can.size) return null;
    const type = pick([...can.keys()]), t = pick(can.get(type)!);
    return { ...base, kind: 'raise', item: type, n: 1, lv: t.lv, need: atLevel(w, type, t.lv) + 1, gold: pays(t.cost * 0.4) };
  };
  const plant = (): Ask | null => { const n = 3 + Math.floor(Math.random() * 4); return free('plant', '') ? { ...base, kind: 'plant', item: '', n, need: w.planted, gold: pays(n * 8) } : null; };
  const happy = (): Ask | null => (free('happy', '') && w.happiness < 88 ? { ...base, kind: 'happy', item: '', n: Math.min(95, Math.ceil((w.happiness + 6) / 5) * 5), need: 0, gold: pays(w.pop * 0.7) } : null);
  const ways = [bring, bring, bring, build, build, raise, raise, raise, plant, happy];
  for (let i = 0; i < 12; i++) { const a = pick(ways)(); if (a) return a; }
  // everything else is taken: a second wish for the same goods is fine
  const n = nice(15 + w.pop * 0.3);
  return { ...base, kind: 'bring', item: 'wood', n, need: n, gold: pays(n * 1.4) };
}

/** a finished wonder, any of them */
export const wondersDone = (w: World) => [...w.buildings.values()].filter((b) => WONDERS[b.type] && w.level(b) > WONDERS[b.type].length).length;

/** what is needed for the next rank, or null at the very top */
export function rankChecks(w: World): (Check & { have: number; need: number })[] | null {
  const next = RANKS[w.rank + 1];
  if (!next) return null;
  const s = w.stats(), out: (Check & { have: number; need: number })[] = [];
  const add = (icon: string, have: number, need: number | undefined, label: string) => { if (need) out.push({ icon, label, have, need, ok: have >= need }); };
  add('pop', w.pop, next.pop, 'villagers');
  add('home', s.houses, next.houses, 'Houses');
  add('home', s.manors, next.manors, 'Manors');
  add('scroll', w.asksDone, next.thanks, 'requests done');
  if (next.high) { let n = 0; for (const b of w.buildings.values()) if (w.level(b) >= next.high.lv && !WONDERS[b.type]) n++; add('star', n, next.high.n, `buildings at level ${next.high.lv >= 5 ? '5' : '4 or 5'}`); }
  add('crown', wondersDone(w), next.wonders, next.wonders === 1 ? 'wonder finished' : 'wonders finished');
  return out;
}
export const asksOpen = (w: World) => w.goal >= GOALS.length;
