// Game data: resources, buildings, ranks, seasons, balancing numbers.
export type ResKey = 'gold' | 'wood' | 'stone' | 'planks' | 'food' | 'wheat' | 'flour' | 'bread' | 'wool' | 'cloth';
export type Res = Record<ResKey, number>;
export const RES_KEYS: ResKey[] = ['gold', 'food', 'wood', 'stone', 'planks', 'wheat', 'flour', 'bread', 'wool', 'cloth'];
export const RES_NAMES: Record<ResKey, string> = {
  gold: 'Gold', wood: 'Wood', stone: 'Stone', planks: 'Planks', food: 'Food',
  wheat: 'Wheat', flour: 'Flour', bread: 'Bread', wool: 'Wool', cloth: 'Cloth',
};
/** rank at which each resource starts to matter (controls what the HUD shows) */
export const RES_RANK: Record<ResKey, number> = { gold: 0, food: 0, wood: 0, stone: 0, planks: 1, wheat: 1, flour: 1, bread: 1, wool: 2, cloth: 2 };
/** the resources shown in the top bar (intermediate goods live in the overview) */
export const HUD_RES: ResKey[] = ['gold', 'food', 'wood', 'stone', 'planks', 'bread', 'cloth'];
export const emptyRes = (): Res => ({ gold: 0, wood: 0, stone: 0, planks: 0, food: 0, wheat: 0, flour: 0, bread: 0, wool: 0, cloth: 0 });

export type Category = 'homes' | 'food' | 'industry' | 'civic' | 'decor' | 'tools';
export const CATEGORIES: { id: Category; name: string; icon: string }[] = [
  { id: 'homes', name: 'Homes', icon: 'home' },
  { id: 'food', name: 'Food', icon: 'food' },
  { id: 'industry', name: 'Crafts', icon: 'workers' },
  { id: 'civic', name: 'Village', icon: 'star' },
  { id: 'decor', name: 'Decor', icon: 'flower' },
  { id: 'tools', name: 'Tools', icon: 'shovel' },
];

export interface BuildingDef {
  id: string;
  name: string;
  category: Category;
  w: number;
  d: number;
  cost: Partial<Res>;
  desc: string;
  rank: number;
  housing?: number;
  workers?: number;
  produces?: Partial<Res>; // per day with full staff
  consumes?: Partial<Res>; // per day with full staff
  happiness?: number;
  radius?: number;
  needsRoad: boolean;
  nearWater?: boolean;
  ground?: 'field' | 'plaza' | 'veg' | 'pasture';
  variants?: number;
  hidden?: boolean;
  tool?: 'road' | 'bulldoze' | 'tree';
}

export const BUILDINGS: BuildingDef[] = [
  // tools
  { id: 'road', name: 'Dirt Road', category: 'tools', rank: 0, w: 1, d: 1, cost: { gold: 2 }, needsRoad: false, tool: 'road',
    desc: 'Drag across the land to lay a path. Most buildings need a road next to them. Roads over water become bridges (10 gold, 4 wood).' },
  { id: 'bulldoze', name: 'Clear Land', category: 'tools', rank: 0, w: 1, d: 1, cost: {}, needsRoad: false, tool: 'bulldoze',
    desc: 'Drag to remove roads, fell trees (+2 wood) and break rocks (+2 stone).' },

  // homes
  { id: 'cottage', name: 'Cottage', category: 'homes', rank: 0, w: 1, d: 1, cost: { wood: 20, gold: 10 }, housing: 4, needsRoad: true, variants: 3,
    desc: 'A snug home for a family. When its needs are met it grows into a House, and later a Manor.' },
  { id: 'townhouse', name: 'Townhouse', category: 'homes', rank: 1, w: 2, d: 1, cost: { wood: 40, stone: 20, gold: 40 }, housing: 10, needsRoad: true, variants: 2, hidden: true,
    desc: 'A tall timber-framed home with flower boxes in every window.' },

  // food
  { id: 'veg', name: 'Vegetable Farm', category: 'food', rank: 0, w: 2, d: 2, cost: { wood: 15, gold: 15 }, workers: 2, produces: { food: 6 }, needsRoad: true, ground: 'veg',
    desc: 'Rows of cabbages and turnips. The main food of the village. Grows slowly in winter.' },
  { id: 'fishing', name: 'Fishing Hut', category: 'food', rank: 0, w: 1, d: 1, cost: { wood: 25, gold: 15 }, workers: 1, produces: { food: 4 }, needsRoad: true, nearWater: true,
    desc: 'Catches fish all year round, even in winter. Must be built next to water.' },
  { id: 'farm', name: 'Wheat Farm', category: 'food', rank: 1, w: 2, d: 2, cost: { wood: 15, gold: 20 }, workers: 2, produces: { wheat: 8 }, needsRoad: true, ground: 'field',
    desc: 'Golden fields of wheat for the windmill. Wheat is not eaten as it is: mill it into flour, then bake bread, which villagers love to eat.' },
  { id: 'windmill', name: 'Windmill', category: 'food', rank: 1, w: 1, d: 1, cost: { wood: 40, stone: 10, gold: 30 }, workers: 1, consumes: { wheat: 6 }, produces: { flour: 6 }, needsRoad: true,
    desc: 'Grinds wheat into flour.' },
  { id: 'bakery', name: 'Bakery', category: 'food', rank: 1, w: 1, d: 1, cost: { wood: 20, stone: 15, gold: 40 }, workers: 2, consumes: { flour: 4 }, produces: { bread: 6 }, needsRoad: true, variants: 1,
    desc: 'Bakes fresh loaves from flour. Houses and Manors need bread, and anyone can eat it when the pantry runs low.' },

  // crafts
  { id: 'lumber', name: 'Lumber Camp', category: 'industry', rank: 0, w: 1, d: 1, cost: { gold: 25 }, workers: 2, produces: { wood: 3 }, radius: 3, needsRoad: true,
    desc: 'Woodcutters gather fallen timber. More trees within 3 tiles means more wood.' },
  { id: 'quarry', name: 'Stone Quarry', category: 'industry', rank: 0, w: 1, d: 1, cost: { wood: 20, gold: 30 }, workers: 3, produces: { stone: 2 }, radius: 3, needsRoad: true,
    desc: 'Cuts stone from nearby rocks. Build it within 3 tiles of boulders.' },
  { id: 'sawmill', name: 'Sawmill', category: 'industry', rank: 1, w: 1, d: 1, cost: { wood: 30, stone: 10, gold: 40 }, workers: 2, consumes: { wood: 4 }, produces: { planks: 3 }, needsRoad: true,
    desc: 'Saws logs into planks for finer buildings and home upgrades.' },
  { id: 'pasture', name: 'Sheep Pasture', category: 'industry', rank: 2, w: 2, d: 2, cost: { wood: 20, gold: 30 }, workers: 1, produces: { wool: 4 }, needsRoad: true, ground: 'pasture',
    desc: 'Fluffy sheep that give wool. They seem very content.' },
  { id: 'weaver', name: 'Weaver', category: 'industry', rank: 2, w: 1, d: 1, cost: { planks: 20, gold: 50 }, workers: 2, consumes: { wool: 4 }, produces: { cloth: 3 }, needsRoad: true,
    desc: 'Spins and weaves wool into cloth. Manors want cloth.' },

  // village
  { id: 'well', name: 'Village Well', category: 'civic', rank: 0, w: 1, d: 1, cost: { stone: 15, gold: 5 }, happiness: 4, radius: 4, needsRoad: false,
    desc: 'Fresh water and a place to share gossip. Cottages within 4 tiles can grow into Houses.' },
  { id: 'market', name: 'Market', category: 'civic', rank: 1, w: 2, d: 1, cost: { planks: 15, wood: 20, gold: 50 }, workers: 2, happiness: 3, radius: 6, needsRoad: true, ground: 'plaza',
    desc: 'Colourful stalls full of goods. Raises taxes by 15% (up to 3 markets). Houses want one within 6 tiles.' },
  { id: 'chapel', name: 'Chapel', category: 'civic', rank: 1, w: 2, d: 1, cost: { stone: 60, planks: 20, gold: 80 }, workers: 1, happiness: 10, radius: 6, needsRoad: true,
    desc: 'A quiet stone chapel with a bell that rings at dawn. Manors want one within 6 tiles.' },
  { id: 'tavern', name: 'Tavern', category: 'civic', rank: 2, w: 2, d: 1, cost: { planks: 30, stone: 20, gold: 80 }, workers: 2, happiness: 8, radius: 6, needsRoad: true,
    desc: 'Warm hearth, cheerful songs and honey mead. Manors want one within 6 tiles.' },
  { id: 'wizard', name: 'Wizard Tower', category: 'civic', rank: 2, w: 1, d: 1, cost: { stone: 80, planks: 20, gold: 150 }, workers: 1, happiness: 8, radius: 4, needsRoad: true,
    desc: 'Home of a kindly old wizard who hums to the crops. Farms within 4 tiles grow 25% more.' },

  // decor
  { id: 'tree', name: 'Plant a Tree', category: 'decor', rank: 0, w: 1, d: 1, cost: { gold: 5 }, needsRoad: false, tool: 'tree',
    desc: 'A young oak. Trees make lumber camps busier.' },
  { id: 'garden', name: 'Flower Garden', category: 'decor', rank: 0, w: 1, d: 1, cost: { gold: 10 }, happiness: 2, needsRoad: false,
    desc: 'A riot of colour. Bees approve.' },
  { id: 'lantern', name: 'Bench & Lantern', category: 'decor', rank: 0, w: 1, d: 1, cost: { wood: 5, gold: 5 }, happiness: 1, needsRoad: false,
    desc: 'A cosy spot to sit and watch the village go by.' },
  { id: 'shrine', name: 'Fairy Shrine', category: 'decor', rank: 1, w: 1, d: 1, cost: { stone: 20, gold: 20 }, happiness: 3, needsRoad: false,
    desc: 'A mossy old shrine. Some say it glows softly at dusk.' },
  { id: 'fountain', name: 'Fountain', category: 'decor', rank: 2, w: 1, d: 1, cost: { stone: 40, gold: 60 }, happiness: 5, needsRoad: false,
    desc: 'A carved stone fountain. Children dare each other to fish coins out of it.' },

  // city
  { id: 'grandhall', name: 'Grand Hall', category: 'civic', rank: 3, w: 2, d: 2, cost: { stone: 200, planks: 120, cloth: 30, gold: 600 }, workers: 4, happiness: 18, needsRoad: true,
    desc: 'A great hall for feasts and councils. Lifts every heart and raises taxes by 10%.' },
  { id: 'library', name: 'Library', category: 'civic', rank: 3, w: 2, d: 1, cost: { stone: 100, planks: 60, gold: 300 }, workers: 2, happiness: 10, needsRoad: true,
    desc: 'Shelves of old books and one very sleepy cat. Clever villagers make every workshop 10% faster.' },
  { id: 'alchemist', name: 'Alchemist', category: 'industry', rank: 3, w: 1, d: 1, cost: { stone: 60, planks: 40, gold: 250 }, workers: 2, consumes: { stone: 4 }, produces: { gold: 14 }, needsRoad: true,
    desc: 'Bubbling pots, green smoke and the odd small explosion. Somehow turns stone into gold.' },
  { id: 'statue', name: 'Hero Statue', category: 'decor', rank: 3, w: 1, d: 1, cost: { stone: 80, gold: 150 }, happiness: 7, needsRoad: false,
    desc: 'A bronze statue of the founder of Hearthwood. It looks a little like you.' },
];
export const DEF = new Map(BUILDINGS.map((b) => [b.id, b]));

// ---------------------------------------------------------------- homes
export interface HomeLevel { name: string; housing: number; tax: number; upgrade: Partial<Res> }
export const HOME_LEVELS: HomeLevel[] = [
  { name: 'Cottage', housing: 4, tax: 0.5, upgrade: {} },
  { name: 'House', housing: 7, tax: 0.9, upgrade: { planks: 10, stone: 5 } },
  { name: 'Manor', housing: 12, tax: 1.4, upgrade: { planks: 20, stone: 15, cloth: 5 } },
];
export const BREAD_PER_PERSON = 0.06; // houses & manors
export const CLOTH_PER_PERSON = 0.03; // manors
export const FOOD_PER_PERSON = 0.25;

// ---------------------------------------------------------------- ranks
export interface Rank { name: string; pop: number; houses?: number; manors?: number; blurb: string }
export const RANKS: Rank[] = [
  { name: 'Hamlet', pop: 0, blurb: 'A handful of cottages in a forest clearing.' },
  { name: 'Village', pop: 30, blurb: 'Word has spread of a friendly place in the woods. Millers, bakers and sawyers are moving in.' },
  { name: 'Town', pop: 80, houses: 8, blurb: 'Your village has become a proper town, with weavers, shepherds and even a wizard.' },
  { name: 'City', pop: 180, manors: 8, blurb: 'Hearthwood is now a city! Its name is known far beyond the forest. Scholars, alchemists and sculptors arrive.' },
];

// ---------------------------------------------------------------- time & seasons
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
export const DAYS_PER_SEASON = 8;
export const DAY_SECONDS = 15; // real seconds per in-game day at 1x speed
export const FARM_SEASON_MULT = [1.0, 1.3, 0.8, 0.15];
export const VEG_SEASON_MULT = [1.0, 1.2, 1.0, 0.35];
export const FISH_SEASON_MULT = [1.0, 1.0, 1.0, 0.75];

// ---------------------------------------------------------------- land
export const MAP_W = 48;
export const MAP_H = 48;
export const PLOT = 8; // plot size in tiles
export const START_PLOTS: [number, number][] = [[2, 2], [3, 2], [2, 3], [3, 3]];

export function plotCost(unlockedCount: number): Partial<Res> {
  const k = Math.max(0, unlockedCount - START_PLOTS.length);
  return { gold: Math.round((120 * Math.pow(1.55, k)) / 10) * 10, wood: Math.round((40 * Math.pow(1.4, k)) / 5) * 5 };
}

export const START_RES: Res = { ...emptyRes(), gold: 250, wood: 120, stone: 30, food: 40 };

// ---------------------------------------------------------------- events
export interface Blessing { id: string; name: string; desc: string; icon: string }
export const BLESSINGS: Blessing[] = [
  { id: 'harvest', name: 'Bountiful Harvest', desc: 'Farms and fishing huts make 50% more.', icon: 'food' },
  { id: 'gold', name: 'Golden Touch', desc: 'Taxes are 30% higher.', icon: 'gold' },
  { id: 'crafts', name: 'Swift Hands', desc: 'Workshops make 40% more.', icon: 'workers' },
  { id: 'joy', name: 'Joyful Hearts', desc: 'Happiness +15.', icon: 'happy' },
];
export const BLESSING_DAYS = 6;
export const FESTIVAL_DAYS = 3;

export interface Offer { give: Partial<Res>; get: Partial<Res>; rank: number }
export const OFFERS: Offer[] = [
  { give: { gold: 60 }, get: { wood: 40 }, rank: 0 },
  { give: { gold: 50 }, get: { food: 40 }, rank: 0 },
  { give: { food: 40 }, get: { gold: 45 }, rank: 0 },
  { give: { gold: 80 }, get: { stone: 30 }, rank: 0 },
  { give: { wood: 50 }, get: { gold: 50 }, rank: 0 },
  { give: { wood: 40 }, get: { planks: 20 }, rank: 1 },
  { give: { bread: 20 }, get: { gold: 60 }, rank: 1 },
  { give: { gold: 90 }, get: { bread: 25 }, rank: 1 },
  { give: { stone: 30 }, get: { planks: 15 }, rank: 1 },
  { give: { gold: 120 }, get: { cloth: 12 }, rank: 2 },
  { give: { cloth: 10 }, get: { gold: 110 }, rank: 2 },
  { give: { planks: 30 }, get: { stone: 45 }, rank: 2 },
];

/** who gets workers first when there are more jobs than villagers (lower = first) */
export const JOB_PRIORITY: Record<string, number> = {
  veg: 0, fishing: 0, farm: 1, windmill: 1, bakery: 1, lumber: 2, quarry: 2, sawmill: 2,
  pasture: 3, weaver: 3, alchemist: 3, market: 4, chapel: 4, tavern: 4, wizard: 4, library: 4, grandhall: 4,
};
