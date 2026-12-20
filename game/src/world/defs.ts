// Game data: resources, buildings, seasons, balancing numbers.
export type ResKey = 'gold' | 'wood' | 'stone' | 'food';
export type Res = Record<ResKey, number>;
export const RES_KEYS: ResKey[] = ['gold', 'wood', 'stone', 'food'];
export const RES_NAMES: Record<ResKey, string> = { gold: 'Gold', wood: 'Wood', stone: 'Stone', food: 'Food' };

export type Category = 'homes' | 'food' | 'industry' | 'civic' | 'decor' | 'tools';
export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'homes', name: 'Homes' },
  { id: 'food', name: 'Food' },
  { id: 'industry', name: 'Industry' },
  { id: 'civic', name: 'Village' },
  { id: 'decor', name: 'Decor' },
  { id: 'tools', name: 'Tools' },
];

export interface BuildingDef {
  id: string;
  name: string;
  category: Category;
  w: number;
  d: number;
  cost: Partial<Res>;
  desc: string;
  housing?: number;
  workers?: number;
  produces?: Partial<Res>; // per day with full staff
  happiness?: number;
  radius?: number;
  needsRoad: boolean;
  ground?: 'field' | 'plaza';
  variants?: number;
  /** special tool items that aren't buildings */
  tool?: 'road' | 'bulldoze' | 'tree';
}

export const BUILDINGS: BuildingDef[] = [
  { id: 'road', name: 'Dirt Road', category: 'tools', w: 1, d: 1, cost: { gold: 2 }, needsRoad: false, tool: 'road',
    desc: 'Drag across the land to lay a path. Most buildings need a road next to them. Roads over water become bridges (10 gold, 4 wood).' },
  { id: 'bulldoze', name: 'Clear Land', category: 'tools', w: 1, d: 1, cost: {}, needsRoad: false, tool: 'bulldoze',
    desc: 'Drag to remove roads, fell trees (+2 wood) and break rocks (+2 stone).' },
  { id: 'tree', name: 'Plant a Tree', category: 'decor', w: 1, d: 1, cost: { gold: 5 }, needsRoad: false, tool: 'tree',
    desc: 'A young oak. Trees make lumber camps busier and villagers happier.' },

  { id: 'cottage', name: 'Cottage', category: 'homes', w: 1, d: 1, cost: { wood: 20, gold: 10 }, housing: 4, needsRoad: true, variants: 3,
    desc: 'A snug little cottage for a small family. Needs a road nearby.' },
  { id: 'townhouse', name: 'Townhouse', category: 'homes', w: 2, d: 1, cost: { wood: 40, stone: 20, gold: 40 }, housing: 10, needsRoad: true, variants: 2,
    desc: 'A tall timber-framed home with flower boxes in every window.' },

  { id: 'farm', name: 'Wheat Farm', category: 'food', w: 2, d: 2, cost: { wood: 15, gold: 20 }, workers: 2, produces: { food: 8 }, needsRoad: true, ground: 'field',
    desc: 'Golden fields of wheat. Harvests peak in summer and rest over winter.' },
  { id: 'windmill', name: 'Windmill', category: 'food', w: 1, d: 1, cost: { wood: 40, stone: 10, gold: 30 }, workers: 1, radius: 4, needsRoad: true,
    desc: 'Grinds grain into flour. Farms within 4 tiles make 25% more food.' },

  { id: 'lumber', name: 'Lumber Camp', category: 'industry', w: 1, d: 1, cost: { gold: 25 }, workers: 2, produces: { wood: 3 }, radius: 3, needsRoad: true,
    desc: 'Woodcutters gather fallen timber. More trees within 3 tiles means more wood.' },
  { id: 'quarry', name: 'Stone Quarry', category: 'industry', w: 1, d: 1, cost: { wood: 20, gold: 30 }, workers: 3, produces: { stone: 2 }, radius: 3, needsRoad: true,
    desc: 'Cuts stone from nearby rocks. Build it within 3 tiles of boulders.' },

  { id: 'well', name: 'Village Well', category: 'civic', w: 1, d: 1, cost: { stone: 15, gold: 5 }, happiness: 4, needsRoad: false,
    desc: 'Fresh water and a place to share gossip. Makes villagers happier.' },
  { id: 'market', name: 'Market', category: 'civic', w: 2, d: 1, cost: { wood: 40, gold: 50 }, workers: 2, happiness: 3, needsRoad: true, ground: 'plaza',
    desc: 'Colourful stalls full of goods. Each market raises taxes by 15% (up to 3).' },
  { id: 'chapel', name: 'Chapel', category: 'civic', w: 2, d: 1, cost: { stone: 60, wood: 30, gold: 80 }, workers: 1, happiness: 10, needsRoad: true,
    desc: 'A quiet stone chapel with a bell that rings at dawn. Greatly lifts spirits.' },
  { id: 'wizard', name: 'Wizard Tower', category: 'civic', w: 1, d: 1, cost: { stone: 80, gold: 150 }, workers: 1, happiness: 8, radius: 4, needsRoad: true,
    desc: 'Home of a kindly old wizard who hums to the crops. Farms within 4 tiles grow 20% more.' },

  { id: 'garden', name: 'Flower Garden', category: 'decor', w: 1, d: 1, cost: { gold: 10 }, happiness: 2, needsRoad: false,
    desc: 'A riot of colour. Bees approve.' },
  { id: 'lantern', name: 'Bench & Lantern', category: 'decor', w: 1, d: 1, cost: { wood: 5, gold: 5 }, happiness: 1, needsRoad: false,
    desc: 'A cosy spot to sit and watch the village go by.' },
  { id: 'shrine', name: 'Fairy Shrine', category: 'decor', w: 1, d: 1, cost: { stone: 20, gold: 20 }, happiness: 3, needsRoad: false,
    desc: 'A mossy old shrine. Some say it glows softly at dusk.' },
];
export const DEF = new Map(BUILDINGS.map((b) => [b.id, b]));

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
export const DAYS_PER_SEASON = 8;
export const DAY_SECONDS = 15; // real seconds per in-game day at 1x speed
export const FARM_SEASON_MULT = [1.0, 1.3, 0.8, 0.15];

export const MAP_W = 48;
export const MAP_H = 48;
export const PLOT = 8; // plot size in tiles
export const START_PLOTS: [number, number][] = [[2, 2], [3, 2], [2, 3], [3, 3]];

export function plotCost(unlockedCount: number): Partial<Res> {
  const k = Math.max(0, unlockedCount - START_PLOTS.length);
  return { gold: Math.round(120 * Math.pow(1.55, k) / 10) * 10, wood: Math.round(40 * Math.pow(1.4, k) / 5) * 5 };
}

export const START_RES: Res = { gold: 250, wood: 120, stone: 30, food: 40 };
