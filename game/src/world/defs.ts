// Game data: resources, buildings, ranks, seasons, balancing numbers.
export type ResKey = 'gold' | 'wood' | 'stone' | 'planks' | 'food' | 'meat' | 'wheat' | 'flour' | 'bread' | 'wool' | 'cloth';
export type Res = Record<ResKey, number>;
export const RES_KEYS: ResKey[] = ['gold', 'food', 'meat', 'wood', 'stone', 'planks', 'wheat', 'flour', 'bread', 'wool', 'cloth'];
export const RES_NAMES: Record<ResKey, string> = {
  gold: 'Gold', wood: 'Wood', stone: 'Stone', planks: 'Planks', food: 'Food', meat: 'Meat',
  wheat: 'Wheat', flour: 'Flour', bread: 'Bread', wool: 'Wool', cloth: 'Cloth',
};
/** rank at which each resource starts to matter (controls what the HUD shows) */
export const RES_RANK: Record<ResKey, number> = { gold: 0, food: 0, meat: 1, wood: 0, stone: 0, planks: 1, wheat: 1, flour: 1, bread: 1, wool: 2, cloth: 2 };
/** the resources shown in the top bar (intermediate goods live in the overview) */
export const HUD_RES: ResKey[] = ['gold', 'food', 'wood', 'stone', 'planks', 'bread', 'cloth'];
export const emptyRes = (): Res => ({ gold: 0, wood: 0, stone: 0, planks: 0, food: 0, meat: 0, wheat: 0, flour: 0, bread: 0, wool: 0, cloth: 0 });

export type Category = 'homes' | 'food' | 'industry' | 'civic' | 'wonder' | 'decor' | 'rare' | 'tools';
export const CATEGORIES: { id: Category; name: string; icon: string }[] = [
  { id: 'homes', name: 'Homes', icon: 'home' },
  { id: 'food', name: 'Food', icon: 'food' },
  { id: 'industry', name: 'Crafts', icon: 'workers' },
  { id: 'civic', name: 'Village', icon: 'star' },
  { id: 'wonder', name: 'Wonders', icon: 'crown' },
  { id: 'decor', name: 'Decor', icon: 'flower' },
  { id: 'rare', name: 'Rare', icon: 'compass' },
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
  /** can only be built once explorers have found it */
  find?: boolean;
  /** only one can be built */
  unique?: boolean;
  /** one short line: what this building does for the village (shown on the build card) */
  gives?: string;
  tool?: 'road' | 'bulldoze' | 'tree' | 'move';
}

export const BUILDINGS: BuildingDef[] = [
  // tools
  { id: 'road', name: 'Dirt Road', category: 'tools', rank: 0, w: 1, d: 1, cost: { gold: 2 }, needsRoad: false, tool: 'road',
    desc: 'Drag across the land to lay a path. Most buildings need a road next to them. Roads over water become bridges (10 gold, 4 wood).' },
  { id: 'bulldoze', name: 'Clear Land', category: 'tools', rank: 0, w: 1, d: 1, cost: {}, needsRoad: false, tool: 'bulldoze',
    desc: 'Drag to remove roads, fell trees (+2 wood) and break rocks (+2 stone).' },
  { id: 'move', gives: 'Free, as often as you like', name: 'Move Buildings', category: 'tools', rank: 0, w: 1, d: 1, cost: {}, needsRoad: false, tool: 'move',
    desc: 'Pick up a building and put it down somewhere else.' },

  // homes
  { id: 'cottage', gives: 'Homes for 4, grows by itself', name: 'Cottage', category: 'homes', rank: 0, w: 1, d: 1, cost: { wood: 20, gold: 10 }, housing: 4, needsRoad: true, variants: 3,
    desc: 'A snug home for a family. When its needs are met it grows into a House, and later a Manor.' },
  { id: 'townhouse', name: 'Townhouse', category: 'homes', rank: 1, w: 2, d: 1, cost: { wood: 40, stone: 20, gold: 40 }, housing: 10, needsRoad: true, variants: 2, hidden: true,
    desc: 'A tall timber-framed home with flower boxes in every window.' },
  { id: 'courtyard', gives: 'Homes for 20, grows by itself', name: 'Longhouse', category: 'homes', rank: 1, w: 2, d: 2, cost: { wood: 70, stone: 20, gold: 60 }, housing: 20, happiness: 3, needsRoad: true, variants: 2,
    desc: 'A big family home with its own garden. It holds more people than four Cottages in the same space, and grows into a Courtyard House and then an Estate. Counts as four homes for your rank.' },

  // food
  { id: 'veg', gives: 'Makes food', name: 'Vegetable Farm', category: 'food', rank: 0, w: 2, d: 2, cost: { wood: 15, gold: 15 }, workers: 2, produces: { food: 6 }, needsRoad: true, ground: 'veg',
    desc: 'Rows of cabbages and turnips. The main food of the village. Grows slowly in winter.' },
  { id: 'fishing', gives: 'Makes food, even in winter', name: 'Fishing Hut', category: 'food', rank: 0, w: 1, d: 1, cost: { wood: 25, gold: 15 }, workers: 1, produces: { food: 4 }, needsRoad: true, nearWater: true,
    desc: 'Catches fish all year round, even in winter. Must be built next to water.' },
  { id: 'farm', gives: 'Makes wheat for bread and cattle', name: 'Wheat Farm', category: 'food', rank: 1, w: 2, d: 2, cost: { wood: 15, gold: 20 }, workers: 2, produces: { wheat: 8 }, needsRoad: true, ground: 'field',
    desc: 'Golden fields of wheat for the windmill. Wheat is not eaten as it is: mill it into flour, then bake bread, which villagers love to eat.' },
  { id: 'windmill', gives: 'Turns wheat into flour', name: 'Windmill', category: 'food', rank: 1, w: 1, d: 1, cost: { wood: 40, stone: 10, gold: 30 }, workers: 1, consumes: { wheat: 6 }, produces: { flour: 6 }, needsRoad: true,
    desc: 'Grinds wheat into flour.' },
  { id: 'bakery', gives: 'Turns flour into bread for Houses', name: 'Bakery', category: 'food', rank: 1, w: 1, d: 1, cost: { wood: 20, stone: 15, gold: 40 }, workers: 2, consumes: { flour: 4 }, produces: { bread: 6 }, needsRoad: true, variants: 1,
    desc: 'Bakes fresh loaves from flour. Houses and Manors need bread, and anyone can eat it when the pantry runs low.' },
  { id: 'cattle', gives: 'Turns wheat into meat, all year', name: 'Cattle Farm', category: 'food', rank: 1, w: 2, d: 2, cost: { wood: 30, stone: 10, gold: 45 }, workers: 2, consumes: { wheat: 3 }, produces: { meat: 5 }, needsRoad: true, ground: 'pasture',
    desc: 'Cows that eat wheat and give meat, even in winter. Villagers who get meat as well as vegetables or fish have a varied diet, which makes them happier (+10).' },
  { id: 'greenhouse', gives: 'Vegetables grow in winter', name: 'Greenhouse', category: 'food', rank: 2, w: 1, d: 1, cost: { planks: 20, stone: 25, gold: 90 }, workers: 1, radius: 4, needsRoad: true,
    desc: 'Warm glass beds full of seedlings. Vegetable Farms nearby grow at full speed in winter.' },

  // crafts
  { id: 'lumber', gives: 'Makes wood', name: 'Lumber Camp', category: 'industry', rank: 0, w: 1, d: 1, cost: { gold: 25 }, workers: 2, produces: { wood: 7 }, needsRoad: true,
    desc: 'Woodcutters bring timber from the deep forest. It works just as well anywhere in your village.' },
  { id: 'quarry', gives: 'Makes stone', name: 'Stone Quarry', category: 'industry', rank: 0, w: 1, d: 1, cost: { wood: 20, gold: 30 }, workers: 3, produces: { stone: 5 }, needsRoad: true,
    desc: 'Cuts stone that carts bring in from the hills. It works just as well anywhere in your village.' },
  { id: 'sawmill', gives: 'Turns wood into planks', name: 'Sawmill', category: 'industry', rank: 1, w: 1, d: 1, cost: { wood: 30, stone: 10, gold: 40 }, workers: 2, consumes: { wood: 4 }, produces: { planks: 3 }, needsRoad: true,
    desc: 'Saws logs into planks for finer buildings and home upgrades.' },
  { id: 'pasture', gives: 'Makes wool for the Weaver', name: 'Sheep Pasture', category: 'industry', rank: 2, w: 2, d: 2, cost: { wood: 20, gold: 30 }, workers: 1, produces: { wool: 4 }, needsRoad: true, ground: 'pasture',
    desc: 'Fluffy sheep that give wool. The Weaver turns it into cloth, and cloth is what lets a House become a Manor.' },
  { id: 'weaver', gives: 'Turns wool into cloth for Manors', name: 'Weaver', category: 'industry', rank: 2, w: 1, d: 1, cost: { planks: 20, gold: 50 }, workers: 2, consumes: { wool: 4 }, produces: { cloth: 3 }, needsRoad: true,
    desc: 'Weaves wool into cloth. A House needs 5 cloth to become a Manor, which holds 12 people instead of 7 and pays over twice the tax. Manors then use a little cloth every day.' },

  // village
  { id: 'well', gives: 'Lets Cottages nearby become Houses', name: 'Village Well', category: 'civic', rank: 0, w: 1, d: 1, cost: { stone: 15, gold: 5 }, happiness: 4, radius: 4, needsRoad: false,
    desc: 'Fresh water and a place to share gossip. Cottages need a well within reach to grow into Houses.' },
  { id: 'market', gives: 'Taxes +15%, Houses need one near', name: 'Market', category: 'civic', rank: 1, w: 2, d: 1, cost: { planks: 15, wood: 20, gold: 50 }, workers: 2, happiness: 3, radius: 6, needsRoad: true, ground: 'plaza',
    desc: 'Colourful stalls full of goods. Raises taxes by 15% (up to 3 markets). Cottages need one within reach to grow into Houses.' },
  { id: 'chapel', gives: 'Donations and weddings', name: 'Chapel', category: 'civic', rank: 1, w: 2, d: 1, cost: { stone: 60, planks: 20, gold: 80 }, workers: 1, happiness: 10, needsRoad: true, unique: true,
    desc: 'The heart of the village, so there is only one. Every fourth day the bell rings: villagers donate gold, and if there is a free home a couple marries and settles down. Manors need a chapel, anywhere in the village.' },
  { id: 'tavern', gives: 'Manors need one near', name: 'Tavern', category: 'civic', rank: 2, w: 2, d: 1, cost: { planks: 30, stone: 20, gold: 80 }, workers: 2, happiness: 8, radius: 6, needsRoad: true,
    desc: 'Warm hearth, cheerful songs and honey mead. Houses need one within reach to grow into Manors.' },
  { id: 'wizard', gives: 'Farms nearby grow 25% more', name: 'Wizard Tower', category: 'civic', rank: 2, w: 1, d: 1, cost: { stone: 80, planks: 20, gold: 150 }, workers: 1, happiness: 8, radius: 4, needsRoad: true,
    desc: 'Home of a kindly old wizard who hums to the crops. Vegetable and Wheat Farms nearby grow 25% more.' },
  { id: 'grandhall', gives: 'You choose the laws', name: 'Village Hall', category: 'civic', rank: 1, w: 2, d: 2, cost: { wood: 80, stone: 40, gold: 150 }, workers: 2, happiness: 6, needsRoad: true, unique: true,
    desc: 'Where you decide how the village is run. Pick one law at a time, and change it once a season. It grows into a Town Hall and then a City Hall, with more laws each time.' },
  { id: 'trading', gives: 'Sells what you have too much of', name: 'Trading Post', category: 'civic', rank: 1, w: 2, d: 1, cost: { wood: 50, planks: 10, gold: 80 }, workers: 2, needsRoad: true, unique: true,
    desc: 'Turns piled-up goods into gold. Choose what it may sell on its page. It always leaves you 150 of everything, and never touches the food you need for winter.' },
  { id: 'builder', gives: 'Everything costs 15% less', name: "Builder's Yard", category: 'civic', rank: 2, w: 2, d: 1, cost: { planks: 40, stone: 40, gold: 150 }, workers: 3, needsRoad: true, unique: true,
    desc: 'Master builders who waste nothing. All buildings and upgrades cost 15% less. One is enough for the whole village.' },

  // wonders: built in stages, see WONDERS
  { id: 'cathedral', gives: 'Pilgrims bring 40 food a day, happiness +20', name: 'Great Cathedral', category: 'wonder', rank: 3, w: 3, d: 3, cost: { gold: 3000, stone: 300, wood: 300 }, needsRoad: true, unique: true,
    desc: 'Twin spires that can be seen from three valleys away. Pilgrims come every day with baskets of food, and happiness goes up by 20 and never falls below 70.' },
  { id: 'castle', gives: 'Running costs 40% lower, caravans never lose everything', name: 'Royal Castle', category: 'wonder', rank: 3, w: 3, d: 3, cost: { gold: 4000, stone: 400, wood: 300 }, needsRoad: true, unique: true,
    desc: 'The king himself moves in. His guards ride with your caravans, so bandits get away with half the gold at most, and his stewards cut all running costs by 40%.' },
  { id: 'eldertree', gives: 'No more winter for farms, and 20% more from them', name: 'Elder Tree', category: 'wonder', rank: 3, w: 3, d: 3, cost: { gold: 3000, wood: 500 }, needsRoad: true, unique: true,
    desc: 'A seed older than the forest itself. When it is fully grown its roots keep the ground warm: every farm grows at full speed all year and makes 20% more.' },

  // decor
  { id: 'tree', gives: 'Just for looks', name: 'Plant a Tree', category: 'decor', rank: 0, w: 1, d: 1, cost: { gold: 5 }, needsRoad: false, tool: 'tree',
    desc: 'A young oak, to make the village prettier. You can always build on top of trees and rocks.' },
  { id: 'garden', gives: 'Makes villagers happy', name: 'Flower Garden', category: 'decor', rank: 0, w: 1, d: 1, cost: { gold: 10 }, happiness: 2, needsRoad: false,
    desc: 'A riot of colour. Bees approve.' },
  { id: 'lantern', gives: 'Makes villagers happy', name: 'Bench & Lantern', category: 'decor', rank: 0, w: 1, d: 1, cost: { wood: 5, gold: 5 }, happiness: 1, needsRoad: false,
    desc: 'A cosy spot to sit and watch the village go by.' },
  { id: 'shrine', gives: 'Makes villagers happy', name: 'Fairy Shrine', category: 'decor', rank: 1, w: 1, d: 1, cost: { stone: 20, gold: 20 }, happiness: 3, needsRoad: false,
    desc: 'A mossy old shrine. Some say it glows softly at dusk.' },
  { id: 'fountain', gives: 'Makes villagers very happy', name: 'Fountain', category: 'decor', rank: 2, w: 1, d: 1, cost: { stone: 40, gold: 60 }, happiness: 5, needsRoad: false,
    desc: 'A carved stone fountain. Children dare each other to fish coins out of it.' },

  // city
  { id: 'library', gives: 'Workshops 10% faster', name: 'Library', category: 'civic', rank: 3, w: 2, d: 1, cost: { stone: 100, planks: 60, gold: 300 }, workers: 2, happiness: 10, needsRoad: true, unique: true,
    desc: 'Shelves of old books and one very sleepy cat. Clever villagers make every workshop faster. One is enough for the whole city.' },
  { id: 'alchemist', gives: 'Turns stone into gold', name: 'Alchemist', category: 'industry', rank: 3, w: 1, d: 1, cost: { stone: 60, planks: 40, gold: 250 }, workers: 2, consumes: { stone: 4 }, produces: { gold: 14 }, needsRoad: true,
    desc: 'Bubbling pots, green smoke and the odd small explosion. Somehow turns stone into gold.' },
  { id: 'statue', gives: 'Makes villagers very happy', name: 'Hero Statue', category: 'decor', rank: 3, w: 1, d: 1, cost: { stone: 80, gold: 150 }, happiness: 7, needsRoad: false,
    desc: 'A bronze statue of the founder of Hearthwood. It looks a little like you.' },

  // great city
  { id: 'bank', gives: 'Your gold earns more gold', name: 'Bank', category: 'civic', rank: 4, w: 2, d: 1, cost: { gold: 2500, stone: 300, planks: 150 }, workers: 4, needsRoad: true, unique: true,
    desc: 'Marble, brass scales and a very thick door. Every day it adds a little to the gold you have saved.' },
  { id: 'arch', gives: 'Makes villagers very happy', name: 'Triumph Arch', category: 'decor', rank: 4, w: 1, d: 1, cost: { stone: 200, gold: 600 }, happiness: 11, needsRoad: false,
    desc: 'A proud white arch for a proud city. Everyone walks a little taller past it.' },
  { id: 'guild', gives: 'Sends explorers to faraway places', name: "Explorers' Guild", category: 'civic', rank: 4, w: 2, d: 2, cost: { gold: 4000, stone: 300, planks: 300 }, workers: 4, happiness: 8, needsRoad: true, unique: true,
    desc: 'Maps on every wall and a door that is never locked. From here brave people set out and bring home things there is only one of.' },
  // capital
  { id: 'embassy', gives: 'Requests come every day and pay half more', name: 'Embassy', category: 'civic', rank: 5, w: 2, d: 2, cost: { gold: 6000, stone: 500, planks: 300, cloth: 60 }, workers: 6, happiness: 12, needsRoad: true, unique: true,
    desc: 'Guests from far away, and a kind ear for everyone who lives here. Requests come twice as often, and people are half again as generous.' },
  { id: 'clocktower', gives: 'Makes villagers very happy', name: 'Clock Tower', category: 'decor', rank: 5, w: 1, d: 1, cost: { stone: 300, planks: 100, gold: 1200 }, happiness: 15, needsRoad: false,
    desc: 'It is always two minutes late. Nobody would have it any other way.' },
  // kingdom
  { id: 'skydock', gives: 'A skyship brings what you have least of', name: 'Skyship Dock', category: 'civic', rank: 6, w: 2, d: 2, cost: { gold: 12000, planks: 800, cloth: 150 }, workers: 6, happiness: 10, needsRoad: true, unique: true,
    desc: 'Ships that sail the clouds tie up here. Every fourth day one brings a big load of whatever your village has the least of.' },
  { id: 'moongate', gives: 'Makes villagers incredibly happy', name: 'Moon Gate', category: 'decor', rank: 6, w: 1, d: 1, cost: { stone: 400, gold: 2500 }, happiness: 20, needsRoad: false,
    desc: 'A ring of old stone with a piece of the night sky inside. Nobody knows where it leads. Everybody has a theory.' },
  // rare things from expeditions, see journeys.ts
  { id: 'lily', gives: 'Farms and Fishing Huts make 10% more', name: "Frog King's Lily", category: 'rare', rank: 4, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'A lily as big as a table. The frogs that came along are very proud of it. All farms and Fishing Huts make 10% more.' },
  { id: 'ember', gives: 'Workshops make 10% more', name: 'Ember Lantern', category: 'rare', rank: 4, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'A lamp that has burned for a thousand years. In its light every hand works better: all workshops make 10% more.' },
  { id: 'shell', gives: 'Visitors come twice as often', name: 'Singing Shell', category: 'rare', rank: 4, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'It hums a different tune every evening. Merchants and wizards hear it from far away and come twice as often.' },
  { id: 'phoenix', gives: 'Everything costs 10% less', name: 'Phoenix Nest', category: 'rare', rank: 5, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'A warm nest with a small bird of fire in it. It lights every stove and forge, so building and upgrading costs 10% less.' },
  { id: 'rose', gives: 'Taxes +10%', name: 'Frozen Rose', category: 'rare', rank: 5, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'A living rose inside clear ice. People come from everywhere to see it, and taxes go up by 10%.' },
  { id: 'owl', gives: 'New requests pay twice as much', name: 'Wise Old Owl', category: 'rare', rank: 5, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'It knows every answer and tells most of them. People with a request thank you with twice as much gold.' },
  { id: 'cloudspring', gives: 'Happier than anything else', name: 'Cloud Spring', category: 'rare', rank: 6, w: 1, d: 1, cost: {}, happiness: 80, needsRoad: false, unique: true, find: true,
    desc: 'A piece of sky with its own little waterfall. Nobody can walk past it in a bad mood.' },
  { id: 'dragonstone', gives: '1 gold a day for every villager', name: 'Dragon Hoard', category: 'rare', rank: 6, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'A heap of gold that grows back. The dragon said it was too much to count anyway.' },
  { id: 'starwell', gives: 'Everything +10%', name: 'Star Well', category: 'rare', rank: 6, w: 1, d: 1, cost: {}, happiness: 10, needsRoad: false, unique: true, find: true,
    desc: 'A well full of stars. Taxes go up by 10%, and all farms and workshops make 10% more.' },
];
export const DEF = new Map(BUILDINGS.map((b) => [b.id, b]));

// ---------------------------------------------------------------- homes
export interface HomeLevel { name: string; housing: number; tax: number; upgrade: Partial<Res> }
export const HOME_LEVELS: HomeLevel[] = [
  { name: 'Cottage', housing: 4, tax: 0.5, upgrade: {} },
  { name: 'House', housing: 7, tax: 0.9, upgrade: { planks: 10, stone: 5 } },
  { name: 'Manor', housing: 12, tax: 1.4, upgrade: { planks: 20, stone: 15, cloth: 5 } },
];
/** the big 2x2 home */
export const COURTYARD_LEVELS: HomeLevel[] = [
  { name: 'Longhouse', housing: 20, tax: 0.5, upgrade: {} },
  { name: 'Courtyard House', housing: 34, tax: 0.9, upgrade: { planks: 35, stone: 20 } },
  { name: 'Estate', housing: 56, tax: 1.4, upgrade: { planks: 70, stone: 50, cloth: 18 } },
];
export const BREAD_PER_PERSON = 0.06; // houses & manors
export const CLOTH_PER_PERSON = 0.03; // manors
export const FOOD_PER_PERSON = 0.25;

// ---------------------------------------------------------------- building upgrades
/** level 2 of every building, bought on its page; levels 3 to 5 are in paths.ts */
export interface Upgrade {
  name: string; rank: number; cost: Partial<Res>; gives: string;
  /** times what it makes at level 1, with the same workers, and times what it uses (the same when left out) */
  mult?: number; use?: number;
  radius?: number; happiness?: number;
  /** gold a day from selling something special */
  sells?: number;
  /** homes: how many live here and what each pays */
  housing?: number; tax?: number;
  /** no season slows it down */
  always?: boolean;
  /** farms in reach grow this much more */
  boost?: number;
  /** made every day out of nothing, in any season */
  makes?: Partial<Res>;
  /** the whole village: workshops and farms make this much more (only the best building counts) */
  workshops?: number; farms?: number;
  /** taxes go up by this much (the best three markets count) */
  taxes?: number;
  /** merchant and Trading Post prices are this much better, and visitors come this much sooner */
  trade?: number; visits?: number;
  /** donations are this many times bigger */
  donations?: number;
  /** a free blessing for this many days at the start of every season */
  moon?: number;
}
export const UPGRADES: Record<string, Upgrade> = {
  veg: { name: 'Irrigated Farm', rank: 1, cost: { planks: 10, stone: 15, gold: 50 }, gives: 'Makes 60% more food', mult: 1.6 },
  fishing: { name: 'Fishing Dock', rank: 1, cost: { planks: 15, gold: 50 }, gives: 'Makes 75% more food', mult: 1.75 },
  farm: { name: 'Great Wheat Farm', rank: 1, cost: { planks: 10, stone: 10, gold: 50 }, gives: 'Makes 60% more wheat', mult: 1.6 },
  cattle: { name: 'Big Barn Farm', rank: 2, cost: { planks: 25, stone: 15, gold: 90 }, gives: 'Makes 60% more meat', mult: 1.6 },
  windmill: { name: 'Great Windmill', rank: 1, cost: { planks: 20, stone: 15, gold: 60 }, gives: 'Mills 75% more flour', mult: 1.75 },
  bakery: { name: 'Grand Bakery', rank: 1, cost: { planks: 15, stone: 20, gold: 70 }, gives: 'Bakes 75% more bread', mult: 1.75 },
  lumber: { name: 'Forester Lodge', rank: 1, cost: { planks: 10, stone: 10, gold: 50 }, gives: 'Makes 60% more wood', mult: 1.6 },
  quarry: { name: 'Deep Quarry', rank: 1, cost: { planks: 20, gold: 60 }, gives: 'Makes 75% more stone', mult: 1.75 },
  sawmill: { name: 'Water Sawmill', rank: 1, cost: { stone: 25, planks: 10, gold: 70 }, gives: 'Saws 75% more planks', mult: 1.75 },
  pasture: { name: 'Shearing Farm', rank: 2, cost: { planks: 20, gold: 70 }, gives: 'Makes 60% more wool', mult: 1.6 },
  weaver: { name: 'Weaving Hall', rank: 2, cost: { planks: 25, stone: 15, gold: 90 }, gives: 'Weaves 60% more cloth', mult: 1.6 },
  alchemist: { name: 'Great Laboratory', rank: 3, cost: { planks: 40, stone: 40, gold: 300 }, gives: 'Makes 75% more gold', mult: 1.75 },
  well: { name: 'Deep Well', rank: 1, cost: { stone: 25, gold: 40 }, gives: 'Reaches 7 tiles instead of 4', radius: 7, happiness: 3 },
  market: { name: 'Market Hall', rank: 2, cost: { planks: 40, stone: 20, gold: 140 }, gives: 'Reaches 9 tiles, taxes +20% instead of +15%', radius: 9, happiness: 3, taxes: 0.2 },
  chapel: { name: 'Church', rank: 2, cost: { stone: 120, planks: 40, gold: 220 }, gives: 'Donations are doubled, two weddings at a time', happiness: 8, donations: 2 },
  tavern: { name: 'Coaching Inn', rank: 2, cost: { planks: 40, stone: 30, gold: 160 }, gives: 'Reaches 9 tiles, visitors come twice as often', radius: 9, happiness: 4 },
  library: { name: 'Grand Library', rank: 3, cost: { planks: 50, stone: 50, gold: 400 }, gives: 'Workshops 15% faster instead of 10%', happiness: 5, workshops: 0.15 },
  wizard: { name: 'High Wizard Tower', rank: 2, cost: { planks: 30, stone: 40, gold: 200 }, gives: 'Reaches 6 tiles instead of 4', radius: 6 },
  greenhouse: { name: 'Grand Greenhouse', rank: 2, cost: { planks: 25, stone: 25, gold: 120 }, gives: 'Reaches 6 tiles instead of 4', radius: 6 },
};

/** the hall's later stages, bought one after another */
export const HALL_STAGES: Upgrade[] = [
  { name: 'Town Hall', rank: 2, cost: { planks: 80, stone: 120, gold: 1000 }, gives: 'Two more laws, taxes +5%', happiness: 6 },
  { name: 'City Hall', rank: 3, cost: { stone: 200, planks: 120, cloth: 30, gold: 4000 }, gives: 'Two more laws, taxes +10%', happiness: 12 },
];
export interface Law { id: string; name: string; desc: string; icon: string; stage: number }
export const LAWS: Law[] = [
  { id: 'feast', name: 'Feast Days', desc: 'Happiness +15, but everyone eats 15% more.', icon: 'mug', stage: 1 },
  { id: 'work', name: 'Hard Work', desc: 'Farms and workshops make 20% more, but happiness -15.', icon: 'workers', stage: 1 },
  { id: 'shares', name: 'Fair Shares', desc: 'Everyone eats 15% less, but happiness -10.', icon: 'food', stage: 2 },
  { id: 'gates', name: 'Open Gates', desc: 'New villagers move in twice as fast, but taxes are 15% lower.', icon: 'pop', stage: 2 },
  { id: 'kitchen', name: 'City Kitchens', desc: 'When food runs short, the city buys the missing food for 8 gold each. Nobody goes hungry while there is gold.', icon: 'gold', stage: 3 },
  { id: 'lowtax', name: 'Low Taxes', desc: 'Happiness +25 and merchants come twice as often, but taxes are halved.', icon: 'happy', stage: 3 },
];
export const LAW_DAYS = 8; // days before a law can be changed
export const KITCHEN_PRICE = 8;

// ---------------------------------------------------------------- the merchant
/** rough worth of one unit in gold, for making offers */
export const WORTH: Partial<Res> = { food: 4, meat: 5, wood: 1, stone: 1.4, planks: 2, wheat: 0.7, flour: 1, bread: 2.5, wool: 1.3, cloth: 5 };
/** one-of-a-kind things that change the village for good */
export interface Treasure { id: string; name: string; desc: string; icon: string; price: number }
export const TREASURES: Treasure[] = [
  { id: 'nets', name: 'Silver Nets', desc: 'Fishing Huts catch 30% more, forever.', icon: 'water', price: 5000 },
  { id: 'musicbox', name: 'Music Box', desc: 'Happiness +6, forever.', icon: 'music', price: 6000 },
  { id: 'plough', name: 'Golden Plough', desc: 'Vegetable, Wheat and Cattle Farms make 15% more, forever.', icon: 'wheat', price: 10000 },
  { id: 'horseshoe', name: 'Lucky Horseshoe', desc: 'Your caravans are robbed half as often, forever.', icon: 'star', price: 12000 },
  { id: 'tools', name: 'Master Tools', desc: 'All workshops make 15% more, forever.', icon: 'workers', price: 14000 },
  { id: 'recipes', name: 'Old Recipe Book', desc: 'Everyone eats 10% less, forever.', icon: 'book', price: 20000 },
  { id: 'dragon', name: 'Strange Warm Egg', desc: 'The merchant swears something is moving inside it. Happiness +10, forever. And... something else.', icon: 'star', price: 40000 },
];
/** a caravan comes back after this many days with your gold times one of these */
export const CARAVAN_DAYS = 4;
/** gold the carts can carry, for each villager */
export const CARAVAN_LOAD = 10;
export const CARAVAN: { chance: number; mult: number }[] = [{ chance: 0.3, mult: 0 }, { chance: 0.42, mult: 1.1 }, { chance: 0.23, mult: 1.6 }, { chance: 0.05, mult: 3 }];
/** mystery crates: what is inside is worth this many times the price */
export const CRATE: { chance: number; mult: number }[] = [{ chance: 0.4, mult: 0 }, { chance: 0.35, mult: 0.9 }, { chance: 0.2, mult: 2 }, { chance: 0.05, mult: 4 }];

// ---------------------------------------------------------------- dice at the tavern
export const DICE_ROLLS = 5; // a day
export const DICE_STAKES = [20, 200, 1000, 5000];
export type Bet = 'under' | 'seven' | 'over';
export const BETS: { id: Bet; name: string; pays: number }[] = [
  { id: 'under', name: 'Under 7', pays: 2 }, { id: 'seven', name: 'Exactly 7', pays: 5 }, { id: 'over', name: 'Over 7', pays: 2 },
];

// ---------------------------------------------------------------- wonders
/** placing one lays the foundation (level 1); each stage is paid for, takes some days, and adds a level */
export const WONDER_DAYS = 4;
export const WONDERS: Record<string, { stage: string; cost: Partial<Res> }[]> = {
  cathedral: [
    { stage: 'Raise the walls', cost: { gold: 8000, stone: 800, wood: 800 } },
    { stage: 'Vaults and stained glass', cost: { gold: 12000, stone: 1400, planks: 600 } },
    { stage: 'Lift the roof', cost: { gold: 16000, stone: 1000, planks: 1000 } },
    { stage: 'The twin spires', cost: { gold: 22000, stone: 1200, cloth: 150 } },
  ],
  castle: [
    { stage: 'Outer walls', cost: { gold: 10000, stone: 1200, wood: 800 } },
    { stage: 'The great keep', cost: { gold: 15000, stone: 1800, planks: 600 } },
    { stage: 'Four towers', cost: { gold: 20000, stone: 1800, planks: 800 } },
    { stage: 'Roofs, flags and a throne', cost: { gold: 28000, planks: 1000, cloth: 250 } },
  ],
  eldertree: [
    { stage: 'Wake the seed', cost: { gold: 6000, bread: 100, wheat: 300 } },
    { stage: 'Feed the roots', cost: { gold: 10000, wood: 1500, wheat: 600 } },
    { stage: 'Hang a thousand lanterns', cost: { gold: 14000, planks: 800, cloth: 120 } },
    { stage: 'The night of blooming', cost: { gold: 20000, bread: 250, cloth: 150 } },
  ],
};
export const PILGRIM_FOOD = 40;

// ---------------------------------------------------------------- running costs
/** gold a day to keep a building going, before the settlement's size is counted. Homes cost nothing. */
export const UPKEEP: Record<string, number> = {
  veg: 1.5, fishing: 1.5, farm: 1.5, cattle: 2.5, windmill: 2, bakery: 3, greenhouse: 3,
  lumber: 2, quarry: 3, sawmill: 3, pasture: 2, weaver: 3, alchemist: 4,
  well: 0.5, market: 5, chapel: 5, tavern: 6, wizard: 6, library: 10, bank: 10, guild: 8, embassy: 12, skydock: 14, trading: 4, builder: 8, grandhall: 6,
  garden: 0.2, lantern: 0.2, shrine: 0.2, fountain: 1, statue: 1, arch: 1, clocktower: 1.5, moongate: 1.5,
};
/** a hamlet pays nothing; the bigger the settlement, the more people expect to be paid. After City it never goes up again. */
export const UPKEEP_RANK = [0, 0.35, 1.4, 3, 3, 3, 3];

/** the bank adds this part of your gold every day, but never more than so much for each villager */
export const BANK_RATE = 0.005;
export const BANK_CAP = 0.25;
/** the skyship comes every so many days with goods worth this much gold for each villager */
export const SKYSHIP_DAYS = 4;
export const SKYSHIP_LOAD = 0.6;

/** the chapel bell rings every this many days */
export const BELL_DAYS = 4;
export const BELL_GOLD = 0.5; // gold per villager
/** the trading post: what a unit sells for, how much it always leaves you, and how many it sells a day */
export const TRADE_PRICE: Partial<Res> = { food: 0.5, meat: 1, wood: 0.5, stone: 0.8, planks: 1.2, wheat: 0.4, flour: 0.6, bread: 1, wool: 0.8, cloth: 2.5 };
/** goods it sells unless the player says otherwise: only the ones nothing is built from */
export const TRADE_DEFAULT: ResKey[] = ['wheat', 'flour', 'wool'];
export const TRADE_KEEP = 150;
export const TRADE_PER_DAY = 10;
export const BUILDER_DISCOUNT = 0.85;
/** part of every meal that is meat, when there is some, and the happiness a varied diet gives */
export const MEAT_SHARE = 0.4;
export const DIET_JOY = 10;

// ---------------------------------------------------------------- ranks
export interface Rank { name: string; pop: number; houses?: number; manors?: number;
  /** requests done, buildings raised to a level, finished wonders: always the player's own choice which */
  thanks?: number; high?: { lv: number; n: number }; wonders?: number; blurb: string }
export const RANKS: Rank[] = [
  { name: 'Hamlet', pop: 0, blurb: 'A handful of cottages in a forest clearing.' },
  { name: 'Village', pop: 30, blurb: 'Word has spread of a friendly place in the woods. Millers, bakers and sawyers are moving in.' },
  { name: 'Town', pop: 80, houses: 8, blurb: 'Your village has become a proper town, with weavers, shepherds and even a wizard.' },
  { name: 'City', pop: 180, manors: 8, blurb: 'Hearthwood is now a city! Its name is known far beyond the forest. Scholars, alchemists and sculptors arrive.' },
  { name: 'Great City', pop: 400, thanks: 6, high: { lv: 4, n: 10 }, blurb: 'Travellers now plan their journeys around Hearthwood. Bankers open their doors, and the streets shine. Running costs stay as they are.' },
  { name: 'Capital', pop: 900, thanks: 18, high: { lv: 5, n: 20 }, wonders: 1, blurb: 'All roads lead to Hearthwood. Guests from far away want to see how you did it. Running costs stay as they are.' },
  { name: 'Kingdom', pop: 1500, thanks: 36, high: { lv: 5, n: 50 }, wonders: 2, blurb: 'It began with one cottage in a clearing. Now they draw it in the middle of every map, and even ships from the clouds stop by.' },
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
  return { gold: Math.round((120 * Math.pow(1.25, k)) / 10) * 10, wood: Math.round((40 * Math.pow(1.16, k)) / 5) * 5 };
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
  { give: { meat: 25 }, get: { gold: 70 }, rank: 1 },
  { give: { gold: 120 }, get: { cloth: 12 }, rank: 2 },
  { give: { cloth: 10 }, get: { gold: 110 }, rank: 2 },
  { give: { planks: 30 }, get: { stone: 45 }, rank: 2 },
];

/** who gets workers first when there are more jobs than villagers (lower = first) */
export const JOB_PRIORITY: Record<string, number> = {
  veg: 0, fishing: 0, greenhouse: 0, farm: 1, cattle: 1, windmill: 1, bakery: 1, lumber: 2, quarry: 2, sawmill: 2,
  pasture: 3, weaver: 3, alchemist: 3, market: 4, chapel: 4, tavern: 4, wizard: 4, library: 4, grandhall: 4, trading: 4, builder: 4,
};
