// Levels 3 to 5: every building in this list picks one of two paths, and can change its mind later.
// A path either makes more of the same, or does something new with what the building already makes.
import { DEF, HOME_LEVELS, COURTYARD_LEVELS, UPGRADES, RES_NAMES, type Res, type ResKey, type Upgrade } from './defs';

export interface Path {
  name: string;
  icon: string;
  /** one line: why you would pick it */
  about: string;
  /** what it sells, in small letters, for paths that earn gold */
  goods?: string;
  /** one entry for each level from `firstPathLevel` to MAX_LEVEL */
  steps: Upgrade[];
}

export const MAX_LEVEL = 5;
/** homes grow to level 3 by themselves, so their choice comes one level later */
export const firstPathLevel = (type: string) => (type === 'cottage' || type === 'courtyard' ? 4 : 3);

// ---------------------------------------------------------------- prices, for levels 3, 4 and 5
type Cost = Partial<Res>;
const SIMPLE: Cost[] = [{ gold: 250, planks: 15, stone: 10 }, { gold: 1000, planks: 25, stone: 15 }, { gold: 3500, planks: 45, stone: 25, cloth: 10 }];
const SKILLED: Cost[] = [{ gold: 500, planks: 20, stone: 15 }, { gold: 2500, planks: 35, stone: 25, cloth: 10 }, { gold: 9000, planks: 60, stone: 40, cloth: 25 }];
const HOME: Cost[] = [{ gold: 1200, planks: 20, stone: 15, cloth: 10 }, { gold: 4000, planks: 40, stone: 25, cloth: 20 }];
const times = (c: Cost, n: number): Cost => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v! * n)]));
/** wheat, flour, wood, stone, planks and wool are the simple goods */
const PRICE: Record<string, Cost[]> = { farm: SIMPLE, windmill: SIMPLE, lumber: SIMPLE, quarry: SIMPLE, sawmill: SIMPLE, pasture: SIMPLE };

// ---------------------------------------------------------------- what the paths do
/** makes this many times what a new building makes; what it uses only grows half as fast */
export const MORE = [2.5, 3.25, 4.25];
/** gold a day from selling something special */
export const SELLS = [12, 32, 62];

const step = (name: string, cost: Cost, gives: string, rest: Partial<Upgrade> = {}): Upgrade => ({ name, rank: 0, cost, gives, ...rest });
const base = (type: string): [ResKey, number] => Object.entries(DEF.get(type)!.produces!)[0] as [ResKey, number];

/** the same work, but much more of it */
const more = (type: string, name: string, icon: string, about: string, extra = ''): Path => {
  const [k, n] = base(type);
  return { name, icon, about, steps: MORE.map((m, i) => step(name, (PRICE[type] ?? SKILLED)[i], `Makes ${Math.round(n * m)} ${RES_NAMES[k].toLowerCase()} a day${extra}`, { mult: m, use: 1 + (m - 1) / 2 })) };
};
/** keeps making what it makes at level 2, and earns gold with something special */
const shop = (type: string, name: string, goods: string, icon: string, about: string, rest: Partial<Upgrade> = {}): Path => {
  const m = UPGRADES[type].mult!;
  return { name, icon, about, goods, steps: SELLS.map((g, i) => step(name, SKILLED[i], `Sells ${goods} for ${g} gold a day`, { mult: m, sells: g, ...rest })) };
};
const roomy = (name: string, about: string, people: number[], n: number): Path =>
  ({ name, icon: 'pop', about, steps: people.map((p, i) => step(name, times(HOME[i], n), `Homes for ${p} villagers`, { housing: p })) });
const rich = (name: string, about: string, people: number, n: number): Path =>
  ({ name, icon: 'gold', about, steps: [1.9, 2.6].map((t, i) => step(name, times(HOME[i], n), `Everyone here pays ${t} gold tax`, { tax: t, housing: people })) });
const custom = (type: string, name: string, icon: string, about: string, list: { gives: string; rest: Partial<Upgrade> }[]): Path =>
  ({ name, icon, about, steps: list.map((l, i) => step(name, (PRICE[type] ?? SKILLED)[i], l.gives, l.rest)) });
/** a village building: keeps everything it could do at level 2, and adds to it. `make` gets 0, 1, 2 for levels 3, 4, 5 */
const civic = (type: string, name: string, icon: string, about: string, make: (i: number) => { gives: string } & Partial<Upgrade>, goods?: string): Path => {
  const { radius, happiness, taxes, donations, workshops } = UPGRADES[type];
  return { name, icon, about, goods, steps: [0, 1, 2].map((i) => { const { gives, ...rest } = make(i); return step(name, SKILLED[i], gives, { radius, happiness, taxes, donations, workshops, ...rest }); }) };
};
/** a place people love: `total` is the happiness it gives altogether */
const lovely = (type: string, name: string, about: string, total: number[]): Path =>
  civic(type, name, 'happy', about, (i) => ({ gives: `Happiness +${total[i]}`, happiness: total[i] - DEF.get(type)!.happiness! }));
const pct = (n: number) => `${Math.round(n * 100)}%`;

export const PATHS: Record<string, [Path, Path]> = {
  cottage: [
    roomy('Row House', 'Room for more people on the same spot.', [17, 23], 1),
    rich('Mansion', 'The same people, living like lords and paying like lords.', HOME_LEVELS[2].housing, 1),
  ],
  courtyard: [
    roomy('Grand Court', 'Room for more people on the same spot.', [79, 107], 4.5),
    rich('Palace', 'The same people, living like lords and paying like lords.', COURTYARD_LEVELS[2].housing, 4.5),
  ],
  veg: [
    more('veg', 'Great Garden', 'food', 'Feeds many more people from the same fields.'),
    shop('veg', 'Herb Garden', 'herbs', 'gold', 'Still makes food, and grows herbs to sell.'),
  ],
  fishing: [
    more('fishing', 'Fishing Fleet', 'food', 'More boats bring home much more fish.'),
    shop('fishing', 'Smokehouse', 'smoked fish', 'gold', 'Sells smoked fish, and winter does not slow it down.', { always: true }),
  ],
  farm: [
    more('farm', 'Golden Fields', 'wheat', 'The biggest harvest, but not in winter.'),
    custom('farm', 'Winter Wheat', 'snow', 'A smaller harvest that never stops, not even in the snow.', [1.9, 2.4, 3].map((m) => ({ gives: `Makes ${Math.round(8 * m)} wheat a day, all year`, rest: { mult: m, always: true } }))),
  ],
  cattle: [
    more('cattle', 'Ranch', 'meat', 'A big herd that makes much more meat.'),
    shop('cattle', 'Dairy', 'cheese', 'gold', 'Still makes meat, and sells round yellow cheeses.'),
  ],
  windmill: [
    more('windmill', 'Tall Mill', 'flour', 'Catches more wind and mills much more flour.'),
    custom('windmill', 'Stone Mill', 'wheat', 'Wastes nothing: makes flour from very little wheat.', [2, 2.5, 3.25].map((m) => ({ gives: `Makes ${Math.round(6 * m)} flour a day from only 6 wheat`, rest: { mult: m, use: 1 } }))),
  ],
  bakery: [
    more('bakery', 'Bread Hall', 'bread', 'Bakes much more bread for Houses and Manors.'),
    shop('bakery', 'Pastry Shop', 'cakes', 'gold', 'Still bakes bread, and sells sweet cakes.'),
  ],
  lumber: [
    more('lumber', 'Timber Yard', 'wood', 'Much more wood, best with trees all around.', ', and more with trees nearby'),
    custom('lumber', 'Forest Keeper', 'tree', 'Cares for the forest. Needs no trees nearby and makes people happy.', [1.6, 2, 2.5].map((m, i) => ({ gives: `Makes ${Math.round(7 * m)} wood a day anywhere`, rest: { mult: m, trees: true, happiness: [2, 4, 7][i] } }))),
  ],
  quarry: [
    more('quarry', 'Great Quarry', 'stone', 'Cuts much more stone from the same rocks.', ', and more with boulders nearby'),
    shop('quarry', 'Gem Mine', 'gems', 'gold', 'Still cuts stone, and digs up gems to sell.'),
  ],
  sawmill: [
    more('sawmill', 'Great Sawmill', 'planks', 'Saws much more planks.'),
    shop('sawmill', 'Carpenter', 'furniture', 'gold', 'Still saws planks, and sells fine furniture.'),
  ],
  pasture: [
    more('pasture', 'Wool Farm', 'wool', 'More sheep and much more wool.'),
    shop('pasture', 'Fine Fleece', 'soft wool', 'gold', 'Still makes wool, and sells the softest of it.'),
  ],
  weaver: [
    more('weaver', 'Cloth Hall', 'cloth', 'Weaves much more cloth.'),
    shop('weaver', 'Tailor', 'fine clothes', 'gold', 'Still weaves cloth, and sells fine clothes.'),
  ],
  alchemist: [
    more('alchemist', 'Gold Maker', 'gold', 'Turns stone into much more gold.'),
    custom('alchemist', 'Potion Shop', 'food', 'Growing potions for the farms around it.', [[4, 0.2], [5, 0.3], [6, 0.45]].map(([r, b]) => ({ gives: `Vegetable and Wheat Farms within ${r} tiles grow ${Math.round(b * 100)}% more`, rest: { mult: 1.75, radius: r, boost: b } }))),
  ],

  // the village's own buildings
  well: [
    lovely('well', 'Bath House', 'Hot baths and steam. The happiest place in town.', [20, 35, 55]),
    civic('well', 'Water Tower', 'water', 'Water for homes far away, and for the fields.', (i) => { const r = [9, 11, 13][i], b = [0.1, 0.15, 0.2][i]; return { gives: `Reaches ${r} tiles, and Vegetable and Wheat Farms there grow ${pct(b)} more`, radius: r, boost: b }; }),
  ],
  market: [
    civic('market', 'Grand Bazaar', 'gold', 'So much to buy that taxes rise. Your best 3 markets count.', (i) => { const t = [0.22, 0.25, 0.3][i]; return { gives: `Taxes +${pct(t)}`, taxes: t }; }),
    civic('market', "Merchants' Guild", 'cart', 'Better deals, and more visitors on the road. One is enough.', (i) => { const t = [0.1, 0.2, 0.35][i], v = [0.15, 0.3, 0.5][i]; return { gives: `Merchant and Trading Post prices ${pct(t)} better, visitors come ${pct(v)} sooner`, trade: t, visits: v }; }),
  ],
  tavern: [
    lovely('tavern', 'Theatre', 'Plays, songs and laughter every evening.', [30, 50, 80]),
    civic('tavern', 'Grand Inn', 'gold', 'Soft beds for travellers, who pay well for them.', (i) => ({ gives: `Guests pay ${SELLS[i]} gold a day`, sells: SELLS[i] }), 'rooms to guests'),
  ],
  chapel: [
    civic('chapel', 'Minster', 'bell', 'Great bells that open hearts and purses.', (i) => { const d = [2.5, 3, 4][i]; return { gives: `Donations are ${d} times those of a Chapel`, donations: d }; }),
    civic('chapel', 'Monastery', 'bread', 'Quiet gardens and warm ovens that feed the village.', (i) => { const food = [10, 20, 35][i], bread = [5, 10, 18][i]; return { gives: `Makes ${food} food and ${bread} bread a day, all year`, makes: { food, bread } }; }),
  ],
  library: [
    civic('library', 'University', 'workers', 'Clever minds make every workshop faster.', (i) => { const n = [0.2, 0.27, 0.35][i]; return { gives: `All workshops ${pct(n)} faster`, workshops: n }; }),
    civic('library', 'Farm School', 'wheat', 'Teaches every farmer in the land. Workshops stay 15% faster.', (i) => { const n = [0.1, 0.16, 0.25][i]; return { gives: `All Vegetable, Wheat and Cattle Farms make ${pct(n)} more`, farms: n }; }),
  ],
  wizard: [
    civic('wizard', 'Harvest Magic', 'leaf', 'Stronger spells for the farms around the tower.', (i) => { const r = [6, 7, 8][i], b = [0.35, 0.45, 0.6][i]; return { gives: `Vegetable and Wheat Farms within ${r} tiles grow ${pct(b)} more`, radius: r, boost: b }; }),
    civic('wizard', 'Moon Magic', 'hat', 'A free blessing when each season begins. One is enough.', (i) => { const n = [3, 4, 6][i]; return { gives: `A surprise blessing for ${n} days, every season`, moon: n }; }),
  ],
  greenhouse: [
    civic('greenhouse', 'Glass Garden', 'leaf', 'A palace of glass that warms the farms all around.', (i) => { const r = [8, 10, 12][i], b = [0.05, 0.1, 0.15][i]; return { gives: `Vegetable Farms within ${r} tiles have no winter, and grow ${pct(b)} more all year`, radius: r, boost: b }; }),
    civic('greenhouse', 'Orangery', 'food', 'Oranges and lemons, even in the snow.', (i) => { const food = [8, 14, 22][i]; return { gives: `Makes ${food} food a day, all year`, makes: { food } }; }),
  ],
};
