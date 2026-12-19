// CubeGuard — tuning data (starting values from the design doc, adjusted in playtests)

export const GRID = 5;            // builder grid is GRID x GRID x GRID micro-cubes
export const ARENA = 33;          // arena is ARENA x ARENA tiles (1 micro-cube = 1 tile)
export const CENTER = 16;         // centre tile of the arena
export const SHACK_R = 1;         // shack covers CENTER-1 .. CENTER+1
export const SPAWN_BAND = 2;      // outer rings where nothing may be placed
export const SIM_DT = 1 / 30;     // fixed simulation step (seconds)

export const MATERIALS = [
  { id: 0, name: 'Light',  tier: 1, cost: 1, hp: 20, color: 0xeee5d3, hex: '#eee5d3', note: 'Cheap filler' },
  { id: 1, name: 'Slate',  tier: 2, cost: 2, hp: 56, color: 0x5b7a99, hex: '#5b7a99', note: 'Reliable walls' },
  { id: 2, name: 'Iron',   tier: 3, cost: 4, hp: 130, color: 0x34383f, hex: '#34383f', note: 'Strong core shields' },
];
export const ACCENT = 0xf28c38;

// speed in tiles / second, dps = damage per second to blocks and the shack
export const ENEMIES = {
  walker: { key: 'walker', name: 'Walker', speed: 1.55, dps: 4,  color: 0xff5a5f, scale: 1.25,  blockBias: 1.0, hp: 'Medium' },
  runner: { key: 'runner', name: 'Runner', speed: 2.7,  dps: 2,  color: 0xc6f432, scale: 1.05, blockBias: 2.6, hp: 'Low' },
  brute:  { key: 'brute',  name: 'Brute',  speed: 0.95, dps: 12, color: 0x9b5cff, scale: 1.6, blockBias: 0.35, hp: 'High' },
};

export const SHACK_HP = 320;
export const START_BUDGET = 30;
export const TIER3_WAVE = 3;      // Iron unlocks once you reach this wave

// Endless waves: deterministic from the wave number so the preview matches the raid.
export function waveSpec(n) {
  const rng = mulberry32(n * 7919 + 13);
  const sidesCount = n < 3 ? 1 : n < 7 ? 2 : n < 12 ? 3 : 4;
  const all = ['N', 'E', 'S', 'W'];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const sides = all.slice(0, sidesCount);
  const duration = Math.min(60, 30 + (n - 1) * 3);
  const walkers = 5 + Math.floor(n * 1.1);
  const runners = n >= 2 ? Math.floor((n - 1) * 1.0) + 1 : 0;
  const brutes = n >= 3 ? Math.floor((n - 1) / 2.5) : 0;
  const list = [];
  for (let i = 0; i < walkers; i++) list.push('walker');
  for (let i = 0; i < runners; i++) list.push('runner');
  for (let i = 0; i < brutes; i++) list.push('brute');
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  // spawn over the first 55% of the raid
  const spawnWindow = duration * 0.55;
  const spawns = list.map((type, i) => ({
    type,
    t: 0.6 + (i / Math.max(1, list.length - 1)) * spawnWindow + rng() * 0.4,
    side: sides[Math.floor(rng() * sides.length)],
    lane: rng(),
  }));
  spawns.sort((a, b) => a.t - b.t);
  return { n, sides, duration, spawns, counts: { walker: walkers, runner: runners, brute: brutes } };
}

export function rewardFor(integrity, survival) {
  return Math.round(12 + 18 * integrity + 10 * survival);
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Starter blueprints so a first-time player can place something right away.
export const STARTERS = [
  { name: 'Fence', cubes: [0, 1, 2, 3, 4].map(x => [x, 0, 2, 0]) },
  { name: 'Post', cubes: [[2, 0, 2, 1], [2, 1, 2, 1]] },
];
