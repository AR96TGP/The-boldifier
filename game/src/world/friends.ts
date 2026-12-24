// Good neighbours: pairs of buildings that help each other when they stand side by side, or with one
// tile (a road, say) between them. It is only ever a bonus: nothing needs a neighbour to work.
// Each kind of neighbour counts once, so one Windmill is as good as three.
import { DEF } from './defs';

export interface Help {
  /** makes this much more */
  more?: number;
  /** homes: people here pay this much more tax */
  tax?: number;
  /** extra happiness */
  joy?: number;
}
export interface Pair { a: string; b: string; why: string; forA?: Help; forB?: Help }
export const FRIEND_REACH = 2;
const M: Help = { more: 0.1 }, T: Help = { tax: 0.05 };
const joy = (n: number): Help => ({ joy: n });
/** 'home' is any home: Cottage, House, Manor, Longhouse and all that they grow into */
export const PAIRS: Pair[] = [
  { a: 'home', b: 'garden', why: 'Flowers under the window', forA: T },
  { a: 'home', b: 'lantern', why: 'A light on the way home', forA: T },
  { a: 'home', b: 'fountain', why: 'Splashing and laughing', forA: T },
  { a: 'home', b: 'bakery', why: 'Waking up to fresh bread', forA: T, forB: M },
  { a: 'farm', b: 'windmill', why: 'A short way for the wheat', forA: M, forB: M },
  { a: 'windmill', b: 'bakery', why: 'Flour while it is fresh', forA: M, forB: M },
  { a: 'farm', b: 'cattle', why: 'Straw for the cows, dung for the field', forA: M, forB: M },
  { a: 'veg', b: 'well', why: 'Short walks with the watering can', forA: M },
  { a: 'veg', b: 'greenhouse', why: 'Strong little seedlings', forA: M, forB: joy(3) },
  { a: 'fishing', b: 'tavern', why: 'Fish supper every evening', forA: M, forB: joy(4) },
  { a: 'lumber', b: 'sawmill', why: 'Straight from the cart to the saw', forA: M, forB: M },
  { a: 'quarry', b: 'builder', why: 'Builders pick the best stones', forA: M, forB: joy(4) },
  { a: 'quarry', b: 'alchemist', why: 'Rare dust for the pots', forA: M, forB: M },
  { a: 'pasture', b: 'weaver', why: 'Wool that is still warm', forA: M, forB: M },
  { a: 'weaver', b: 'market', why: 'Cloth right off the loom', forA: M, forB: joy(4) },
  { a: 'chapel', b: 'garden', why: 'Flowers for every wedding', forA: joy(5) },
  { a: 'tavern', b: 'fountain', why: 'Long evenings outside', forA: joy(5) },
  { a: 'market', b: 'clocktower', why: 'Nobody misses the opening', forA: joy(6) },
  { a: 'wizard', b: 'shrine', why: 'They talk at night', forA: joy(5) },
  { a: 'library', b: 'statue', why: 'Somebody to read about', forA: joy(5) },
  { a: 'grandhall', b: 'fountain', why: 'A square to be proud of', forA: joy(5) },
  { a: 'bank', b: 'trading', why: 'Quick money for quick trades', forA: joy(5), forB: joy(5) },
  { a: 'guild', b: 'tavern', why: 'Every journey starts with a story', forA: joy(5), forB: joy(4) },
  { a: 'embassy', b: 'arch', why: 'A welcome nobody forgets', forA: joy(8) },
  { a: 'skydock', b: 'trading', why: 'From the clouds to the counter', forA: joy(8), forB: joy(5) },
  { a: 'wizard', b: 'moongate', why: 'Finally some answers', forA: joy(8) },
];

const HOMES = new Set(['cottage', 'courtyard', 'townhouse']);
const isA = (type: string, side: string) => type === side || (side === 'home' && HOMES.has(type));
export interface Friend { side: string; name: string; why: string; help: Help }
/** every kind of neighbour that helps this kind of building (or that it helps, with an empty help) */
export function friendsFor(type: string, giving = false): Friend[] {
  const out: Friend[] = [], name = (s: string) => (s === 'home' ? 'Any home' : DEF.get(s)!.name);
  for (const p of PAIRS) {
    if (isA(type, p.a) && (p.forA || giving)) out.push({ side: p.b, name: name(p.b), why: p.why, help: p.forA ?? {} });
    if (isA(type, p.b) && (p.forB || giving)) out.push({ side: p.a, name: name(p.a), why: p.why, help: p.forB ?? {} });
  }
  return out;
}
export const helps = (h: Help): string => h.more ? `Makes ${Math.round(h.more * 100)}% more` : h.tax ? `Taxes +${Math.round(h.tax * 100)}%` : h.joy ? `Happiness +${h.joy}` : '';
export const isFriend = (type: string, f: Friend) => isA(type, f.side);
