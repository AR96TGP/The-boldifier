// Gentle getting-started goals. Each one gives a small gift when done.
import type { Res } from './defs';
import type { World } from './world';

export interface Goal { text: string; hint: string; check: (w: World) => boolean; progress?: (w: World) => string; reward: Partial<Res> }

export const GOALS: Goal[] = [
  { text: 'Lay a road', hint: 'Tap Build, open Tools and choose Dirt Road. Drag across the grass.', check: (w) => w.roadCount() >= 4, progress: (w) => `${Math.min(4, w.roadCount())}/4`, reward: { gold: 20 } },
  { text: 'Build a Cottage by the road', hint: 'Homes bring villagers. They need a road next to them.', check: (w) => w.countActive('cottage') >= 1, reward: { wood: 20 } },
  { text: 'Build a Vegetable Farm', hint: 'Villagers need food. Find it under Food.', check: (w) => w.countActive('veg') >= 1, reward: { gold: 20 } },
  { text: 'Build a Lumber Camp', hint: 'Wood builds everything. Put it near trees, under Crafts.', check: (w) => w.countActive('lumber') >= 1, reward: { gold: 25 } },
  { text: 'Build 3 Cottages', hint: 'More homes, more villagers, more taxes.', check: (w) => w.countActive('cottage') >= 3, progress: (w) => `${Math.min(3, w.countActive('cottage'))}/3`, reward: { wood: 30 } },
  { text: 'Build a Fishing Hut', hint: 'Fish keep biting in winter, when farms rest. It must touch water.', check: (w) => w.countActive('fishing') >= 1, reward: { gold: 30 } },
  { text: 'Build a Village Well', hint: 'Wells make villagers happy, and Cottages near one can later grow into Houses.', check: (w) => w.count('well') >= 1, reward: { stone: 15 } },
  { text: 'Reach 20 villagers', hint: 'Keep building homes and food. Watch the people icon at the top.', check: (w) => w.pop >= 20, progress: (w) => `${Math.min(20, w.pop)}/20`, reward: { gold: 50 } },
  { text: 'Clear a patch of forest', hint: 'Tap a wooden signpost at the forest edge.', check: (w) => w.unlockedCount() >= 5, reward: { wood: 40 } },
];
