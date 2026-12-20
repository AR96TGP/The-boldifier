// World state, map generation, building rules and the daily economy.
import { rng } from '../gfx/pixel';
import {
  BUILDINGS, DEF, MAP_W, MAP_H, PLOT, START_PLOTS, START_RES, DAY_SECONDS, DAYS_PER_SEASON, FARM_SEASON_MULT,
  plotCost, RES_KEYS, type BuildingDef, type Res, type ResKey,
} from './defs';

export interface Building { id: number; type: string; tx: number; ty: number; w: number; d: number; variant: number }
export interface Villager {
  home: number; tx: number; ty: number; nx: number; ny: number; t: number;
  shirt: number; hair: number; speed: number; idle: number; lane: number; anim: number; life: number;
}
export type Rect = [number, number, number, number];
export const GROUND_NONE = 0, GROUND_FIELD = 1, GROUND_PLAZA = 2;

const PW = MAP_W / PLOT, PH = MAP_H / PLOT;

export class World {
  readonly w = MAP_W;
  readonly h = MAP_H;
  seed: number;
  water = new Uint8Array(MAP_W * MAP_H);
  road = new Uint8Array(MAP_W * MAP_H);
  tree = new Int32Array(MAP_W * MAP_H).fill(-1);
  rock = new Int32Array(MAP_W * MAP_H).fill(-1);
  bld = new Int32Array(MAP_W * MAP_H);
  ground = new Uint8Array(MAP_W * MAP_H);
  plots = new Uint8Array(PW * PH);
  buildings = new Map<number, Building>();
  nextId = 1;
  res: Res = { ...START_RES };
  pop = 0;
  happiness = 50;
  hungry = false;
  day = 0;
  dayT = 0.25;
  speed = 1;
  lastIncome: Res = { gold: 0, wood: 0, stone: 0, food: 0 };
  villagers: Villager[] = [];
  dirty: Rect[] = [];
  /** called after every structural change (for HUD / autosave) */
  onChange: () => void = () => {};
  /** messages for the toast line */
  onMessage: (msg: string) => void = () => {};
  /** plot unlocked animation hook */
  onPlotUnlocked: (px: number, py: number) => void = () => {};

  constructor(seed = Math.floor(Math.random() * 1e9)) {
    this.seed = seed;
  }

  // ------------------------------------------------------------ helpers
  idx(tx: number, ty: number) { return ty * this.w + tx; }
  inside(tx: number, ty: number) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  isWater(tx: number, ty: number) { return this.inside(tx, ty) && this.water[this.idx(tx, ty)] === 1; }
  isRoad(tx: number, ty: number) { return this.inside(tx, ty) && this.road[this.idx(tx, ty)] === 1; }
  plotOf(tx: number, ty: number): [number, number] { return [Math.floor(tx / PLOT), Math.floor(ty / PLOT)]; }
  plotUnlocked(px: number, py: number) { return px >= 0 && py >= 0 && px < PW && py < PH && this.plots[py * PW + px] === 1; }
  unlocked(tx: number, ty: number) { if (!this.inside(tx, ty)) return false; const [px, py] = this.plotOf(tx, ty); return this.plotUnlocked(px, py); }
  get plotsW() { return PW; }
  get plotsH() { return PH; }
  get season() { return Math.floor(this.day / DAYS_PER_SEASON) % 4; }
  get year() { return Math.floor(this.day / (DAYS_PER_SEASON * 4)) + 1; }
  get dayOfSeason() { return (this.day % DAYS_PER_SEASON) + 1; }
  markDirty(tx0: number, ty0: number, tx1: number, ty1: number) { this.dirty.push([tx0 - 1, ty0 - 1, tx1 + 1, ty1 + 1]); }

  canAfford(cost: Partial<Res>) { return RES_KEYS.every((k) => (cost[k] ?? 0) <= this.res[k]); }
  pay(cost: Partial<Res>) { for (const k of RES_KEYS) this.res[k] -= cost[k] ?? 0; }
  gain(r: Partial<Res>) { for (const k of RES_KEYS) this.res[k] += r[k] ?? 0; }

  // ------------------------------------------------------------ generation
  generate() {
    const r = rng(this.seed);
    const ph1 = r() * 10, ph2 = r() * 10;
    for (let y = 0; y < this.h; y++) {
      const c = 30.5 + Math.sin(y * 0.16 + ph1) * 1.6 + Math.sin(y * 0.06 + ph2) * 2.2;
      for (let x = Math.round(c - 1); x <= Math.round(c); x++) if (this.inside(x, y)) this.water[this.idx(x, y)] = 1;
    }
    // ponds
    const ponds: [number, number, number][] = [[10 + r() * 4, 36 + r() * 4, 2.6], [36 + r() * 6, 8 + r() * 5, 2.2], [6 + r() * 4, 10 + r() * 4, 2]];
    for (const [cx, cy, rad] of ponds)
      for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++)
        for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++)
          if (this.inside(x, y) && Math.hypot((x + 0.5 - cx) * 1.0, (y + 0.5 - cy) * 1.2) < rad) this.water[this.idx(x, y)] = 1;
    // rocks
    const clusters: [number, number][] = [[18 + r() * 3, 26 + r() * 3]];
    for (let i = 0; i < 22; i++) clusters.push([r() * this.w, r() * this.h]);
    let rs = 1;
    for (const [cx, cy] of clusters) {
      const n = 3 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        const x = Math.floor(cx + (r() - 0.5) * 4), y = Math.floor(cy + (r() - 0.5) * 4);
        if (this.inside(x, y) && !this.water[this.idx(x, y)]) this.rock[this.idx(x, y)] = rs++;
      }
    }
    for (const [px, py] of START_PLOTS) this.plots[py * PW + px] = 1;
    // scattered trees in the starting clearing
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = this.idx(x, y);
        if (this.water[i] || this.rock[i] >= 0) continue;
        const dc = Math.hypot(x - 24, y - 24);
        const p = dc < 4 ? 0 : dc < 7 ? 0.05 : 0.16;
        if (r() < p) this.tree[i] = Math.floor(r() * 1e6);
      }
    this.markDirty(0, 0, this.w - 1, this.h - 1);
  }

  // ------------------------------------------------------------ plots
  plotIsBuyable(px: number, py: number) {
    if (this.plotUnlocked(px, py) || px < 0 || py < 0 || px >= PW || py >= PH) return false;
    return this.plotUnlocked(px - 1, py) || this.plotUnlocked(px + 1, py) || this.plotUnlocked(px, py - 1) || this.plotUnlocked(px, py + 1);
  }
  unlockedCount() { return this.plots.reduce((a, b) => a + b, 0); }
  nextPlotCost() { return plotCost(this.unlockedCount()); }

  /** the tile where a plot's signpost stands, or null if the plot can't be bought */
  signTile(px: number, py: number): [number, number] | null {
    if (!this.plotIsBuyable(px, py)) return null;
    const x0 = px * PLOT, y0 = py * PLOT, m = PLOT / 2;
    if (this.plotUnlocked(px, py + 1)) return [x0 + m, y0 + PLOT - 1];
    if (this.plotUnlocked(px + 1, py)) return [x0 + PLOT - 1, y0 + m];
    if (this.plotUnlocked(px, py - 1)) return [x0 + m, y0];
    return [x0, y0 + m];
  }

  plotInfo(px: number, py: number) {
    let water = 0, rocks = 0;
    for (let y = py * PLOT; y < (py + 1) * PLOT; y++)
      for (let x = px * PLOT; x < (px + 1) * PLOT; x++) {
        const i = this.idx(x, y);
        if (this.water[i]) water++;
        if (this.rock[i] >= 0) rocks++;
      }
    return { water, rocks, timber: (PLOT * PLOT - water - rocks) };
  }

  unlockPlot(px: number, py: number): boolean {
    if (!this.plotIsBuyable(px, py)) return false;
    const cost = this.nextPlotCost();
    if (!this.canAfford(cost)) return false;
    this.pay(cost);
    this.plots[py * PW + px] = 1;
    const r = rng(this.seed ^ (px * 7919 + py * 104729));
    let felled = 0;
    for (let y = py * PLOT; y < (py + 1) * PLOT; y++)
      for (let x = px * PLOT; x < (px + 1) * PLOT; x++) {
        const i = this.idx(x, y);
        if (this.water[i] || this.rock[i] >= 0) continue;
        if (r() < 0.22) this.tree[i] = Math.floor(r() * 1e6); else felled++;
      }
    const bonus = Math.round(felled * 0.4);
    this.res.wood += bonus;
    this.markDirty(px * PLOT, py * PLOT, (px + 1) * PLOT - 1, (py + 1) * PLOT - 1);
    this.onMessage(`The forest is cleared! +${bonus} wood from felled timber.`);
    this.onPlotUnlocked(px, py);
    this.onChange();
    return true;
  }

  // ------------------------------------------------------------ building rules
  footprintAt(def: BuildingDef, tx: number, ty: number): [number, number][] {
    const out: [number, number][] = [];
    for (let y = ty; y < ty + def.d; y++) for (let x = tx; x < tx + def.w; x++) out.push([x, y]);
    return out;
  }

  placeProblem(def: BuildingDef, tx: number, ty: number): string | null {
    for (const [x, y] of this.footprintAt(def, tx, ty)) {
      if (!this.inside(x, y) || !this.unlocked(x, y)) return 'Clear the forest here first';
      const i = this.idx(x, y);
      if (this.water[i]) return "Can't build on water";
      if (this.road[i]) return 'There is a road here';
      if (this.bld[i]) return 'Something is already here';
    }
    if (!this.canAfford(def.cost)) return 'Not enough resources';
    return null;
  }

  place(def: BuildingDef, tx: number, ty: number): Building | null {
    if (this.placeProblem(def, tx, ty)) return null;
    this.pay(def.cost);
    const b: Building = { id: this.nextId++, type: def.id, tx, ty, w: def.w, d: def.d, variant: Math.floor(Math.random() * (def.variants ?? 1)) };
    for (const [x, y] of this.footprintAt(def, tx, ty)) {
      const i = this.idx(x, y);
      this.clearNature(x, y);
      this.bld[i] = b.id;
      this.ground[i] = def.ground === 'field' ? GROUND_FIELD : def.ground === 'plaza' ? GROUND_PLAZA : GROUND_NONE;
    }
    this.buildings.set(b.id, b);
    this.markDirty(tx, ty, tx + def.w - 1, ty + def.d - 1);
    this.onChange();
    return b;
  }

  demolish(id: number) {
    const b = this.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!;
    const refund: Partial<Res> = {};
    for (const k of RES_KEYS) if (def.cost[k]) refund[k] = Math.floor((def.cost[k] ?? 0) / 2);
    this.gain(refund);
    for (let y = b.ty; y < b.ty + b.d; y++)
      for (let x = b.tx; x < b.tx + b.w; x++) { const i = this.idx(x, y); this.bld[i] = 0; this.ground[i] = GROUND_NONE; }
    this.buildings.delete(id);
    this.villagers = this.villagers.filter((v) => v.home !== id);
    this.markDirty(b.tx, b.ty, b.tx + b.w - 1, b.ty + b.d - 1);
    this.onChange();
  }

  clearNature(x: number, y: number) {
    const i = this.idx(x, y);
    if (this.tree[i] >= 0) { this.tree[i] = -1; this.res.wood += 2; }
    if (this.rock[i] >= 0) { this.rock[i] = -1; this.res.stone += 2; }
  }

  roadCost(tx: number, ty: number): Partial<Res> {
    return this.isWater(tx, ty) ? { gold: 10, wood: 4 } : { gold: 2 };
  }
  roadProblem(tx: number, ty: number): string | null {
    if (!this.inside(tx, ty) || !this.unlocked(tx, ty)) return 'Clear the forest here first';
    const i = this.idx(tx, ty);
    if (this.road[i]) return 'already';
    if (this.bld[i]) return 'Something is already here';
    if (!this.canAfford(this.roadCost(tx, ty))) return 'Not enough gold for roads';
    return null;
  }
  buildRoad(tx: number, ty: number): string | null {
    const p = this.roadProblem(tx, ty);
    if (p) return p;
    this.pay(this.roadCost(tx, ty));
    this.clearNature(tx, ty);
    this.road[this.idx(tx, ty)] = 1;
    this.markDirty(tx, ty, tx, ty);
    this.onChange();
    return null;
  }

  bulldoze(tx: number, ty: number): boolean {
    if (!this.inside(tx, ty) || !this.unlocked(tx, ty)) return false;
    const i = this.idx(tx, ty);
    if (this.road[i]) {
      this.road[i] = 0;
      this.villagers = this.villagers.filter((v) => !(v.tx === tx && v.ty === ty) && !(v.nx === tx && v.ny === ty));
      this.markDirty(tx, ty, tx, ty); this.onChange(); return true;
    }
    if (this.tree[i] >= 0 || this.rock[i] >= 0) { this.clearNature(tx, ty); this.markDirty(tx, ty, tx, ty); this.onChange(); return true; }
    return false;
  }

  plantTree(tx: number, ty: number): string | null {
    if (!this.inside(tx, ty) || !this.unlocked(tx, ty)) return 'Clear the forest here first';
    const i = this.idx(tx, ty);
    if (this.water[i] || this.road[i] || this.bld[i] || this.tree[i] >= 0 || this.rock[i] >= 0) return 'No room for a tree here';
    const def = DEF.get('tree')!;
    if (!this.canAfford(def.cost)) return 'Not enough gold';
    this.pay(def.cost);
    this.tree[i] = Math.floor(Math.random() * 1e6);
    this.onChange();
    return null;
  }

  hasRoadAccess(b: Building) {
    for (let x = b.tx; x < b.tx + b.w; x++) if (this.isRoad(x, b.ty - 1) || this.isRoad(x, b.ty + b.d)) return true;
    for (let y = b.ty; y < b.ty + b.d; y++) if (this.isRoad(b.tx - 1, y) || this.isRoad(b.tx + b.w, y)) return true;
    return false;
  }
  isActive(b: Building) { const d = DEF.get(b.type)!; return !d.needsRoad || this.hasRoadAccess(b); }

  countAround(b: Building, rad: number, what: 'tree' | 'rock'): number {
    const arr = what === 'tree' ? this.tree : this.rock;
    let n = 0;
    for (let y = b.ty - rad; y < b.ty + b.d + rad; y++)
      for (let x = b.tx - rad; x < b.tx + b.w + rad; x++)
        if (this.inside(x, y) && this.unlocked(x, y) && arr[this.idx(x, y)] >= 0) n++;
    return n;
  }
  near(b: Building, type: string, rad: number): boolean {
    for (const o of this.buildings.values()) {
      if (o.type !== type || !this.isActive(o)) continue;
      const dx = Math.max(o.tx - (b.tx + b.w - 1), b.tx - (o.tx + o.w - 1), 0);
      const dy = Math.max(o.ty - (b.ty + b.d - 1), b.ty - (o.ty + o.d - 1), 0);
      if (Math.max(dx, dy) <= rad) return true;
    }
    return false;
  }

  // ------------------------------------------------------------ economy
  stats() {
    let housing = 0, jobs = 0, joy = 0, markets = 0;
    for (const b of this.buildings.values()) {
      const d = DEF.get(b.type)!;
      if (!this.isActive(b)) continue;
      housing += d.housing ?? 0;
      jobs += d.workers ?? 0;
      joy += d.happiness ?? 0;
      if (b.type === 'market') markets++;
    }
    const staffing = jobs > 0 ? Math.min(1, this.pop / jobs) : 1;
    return { housing, jobs, joy, markets, staffing };
  }

  /** what one building yields per day right now (before staffing) */
  output(b: Building): Partial<Res> {
    if (!this.isActive(b)) return {};
    switch (b.type) {
      case 'farm': {
        let f = 8 * FARM_SEASON_MULT[this.season];
        if (this.near(b, 'windmill', 4)) f *= 1.25;
        if (this.near(b, 'wizard', 4)) f *= 1.2;
        return { food: f };
      }
      case 'lumber': return { wood: 3 + Math.min(4, this.countAround(b, 3, 'tree') * 0.5) };
      case 'quarry': { const n = this.countAround(b, 3, 'rock'); return n ? { stone: 2 + Math.min(3, n * 0.5) } : {}; }
      default: return {};
    }
  }

  taxRate() {
    const s = this.stats();
    return 0.5 * (1 + 0.15 * Math.min(3, s.markets)) * (0.8 + this.happiness / 250);
  }

  dayTick() {
    const s = this.stats();
    const before = { ...this.res };
    // population
    if (this.pop > s.housing) this.pop = s.housing;
    if (this.res.food > 0 && this.pop < s.housing) {
      const g = Math.max(1, Math.round((s.housing - this.pop) * 0.3 * (0.5 + this.happiness / 100)));
      this.pop = Math.min(s.housing, this.pop + g);
    }
    const staffing = s.jobs > 0 ? Math.min(1, this.pop / s.jobs) : 1;
    for (const b of this.buildings.values()) {
      const o = this.output(b);
      for (const k of Object.keys(o) as ResKey[]) this.res[k] += (o[k] ?? 0) * staffing;
    }
    this.res.gold += this.pop * this.taxRate();
    this.res.food -= this.pop * 0.25;
    this.hungry = this.res.food <= 0 && this.pop > 0;
    if (this.res.food < 0) this.res.food = 0;
    if (this.hungry) this.onMessage('The pantry is empty! Build farms so the village can grow again.');
    for (const k of RES_KEYS) { this.res[k] = Math.round(this.res[k] * 10) / 10; this.lastIncome[k] = this.res[k] - before[k]; }
    this.updateHappiness();
    if (this.day % DAYS_PER_SEASON === 0) this.onMessage(`${['Spring', 'Summer', 'Autumn', 'Winter'][this.season]} has arrived.`);
    this.onChange();
  }

  updateHappiness() {
    const s = this.stats();
    const need = 4 + this.pop * 0.2;
    const ratio = Math.min(1.25, s.joy / need);
    this.happiness = Math.round(Math.max(0, Math.min(100, 35 + 52 * ratio - (this.hungry ? 15 : 0))));
  }

  update(dt: number) {
    if (this.speed > 0) {
      this.dayT += (dt * this.speed) / DAY_SECONDS;
      while (this.dayT >= 1) { this.dayT -= 1; this.day++; this.dayTick(); }
    }
    this.updateVillagers(dt * this.speed);
  }

  // ------------------------------------------------------------ villagers
  private roadNeighbours(x: number, y: number): [number, number][] {
    const out: [number, number][] = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (this.isRoad(x + dx, y + dy)) out.push([x + dx, y + dy]);
    return out;
  }
  private doorRoad(b: Building): [number, number] | null {
    const c: [number, number][] = [];
    for (let x = b.tx; x < b.tx + b.w; x++) { c.push([x, b.ty + b.d]); c.push([x, b.ty - 1]); }
    for (let y = b.ty; y < b.ty + b.d; y++) { c.push([b.tx - 1, y]); c.push([b.tx + b.w, y]); }
    for (const [x, y] of c) if (this.isRoad(x, y)) return [x, y];
    return null;
  }

  updateVillagers(dt: number) {
    const homes = [...this.buildings.values()].filter((b) => (DEF.get(b.type)!.housing ?? 0) > 0 && this.hasRoadAccess(b));
    const target = Math.min(60, Math.ceil(this.pop * 0.6));
    if (this.villagers.length < target && homes.length && Math.random() < 0.05) {
      const h = homes[Math.floor(Math.random() * homes.length)];
      const door = this.doorRoad(h);
      if (door) this.villagers.push({
        home: h.id, tx: door[0], ty: door[1], nx: door[0], ny: door[1], t: 1,
        shirt: Math.floor(Math.random() * 8), hair: Math.floor(Math.random() * 4),
        speed: 0.9 + Math.random() * 0.5, idle: 0, lane: (Math.random() - 0.5) * 0.36, anim: 0, life: 20 + Math.random() * 40,
      });
    }
    if (this.villagers.length > target) this.villagers.pop();
    if (dt <= 0) return;
    this.villagers = this.villagers.filter((v) => this.isRoad(v.nx, v.ny) && this.isRoad(v.tx, v.ty));
    const gone = new Set<Villager>();
    for (const v of this.villagers) {
      v.life -= dt;
      if (v.idle > 0) { v.idle -= dt; continue; }
      v.t += dt * v.speed;
      v.anim += dt * v.speed * 6;
      if (v.t < 1) continue;
      const fromX = v.tx, fromY = v.ty;
      v.tx = v.nx; v.ty = v.ny; v.t = 0;
      if (v.life < 0) { gone.add(v); continue; }
      const opts = this.roadNeighbours(v.tx, v.ty);
      if (!opts.length) { v.idle = 1; continue; }
      const fwd = opts.filter(([x, y]) => !(x === fromX && y === fromY));
      const pool = fwd.length && Math.random() < 0.85 ? fwd : opts;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      v.nx = pick[0]; v.ny = pick[1];
      if (Math.random() < 0.08) v.idle = 1 + Math.random() * 2;
    }
    if (gone.size) this.villagers = this.villagers.filter((v) => !gone.has(v));
  }

  // ------------------------------------------------------------ save / load
  serialize(): string {
    return JSON.stringify({
      v: 1, seed: this.seed, water: Array.from(this.water), road: Array.from(this.road), tree: Array.from(this.tree),
      rock: Array.from(this.rock), ground: Array.from(this.ground), plots: Array.from(this.plots),
      buildings: [...this.buildings.values()], nextId: this.nextId, res: this.res, pop: this.pop,
      happiness: this.happiness, day: this.day, dayT: this.dayT, speed: this.speed,
    });
  }

  static deserialize(json: string): World {
    const d = JSON.parse(json);
    const w = new World(d.seed);
    w.water.set(d.water); w.road.set(d.road); w.tree.set(d.tree); w.rock.set(d.rock); w.ground.set(d.ground); w.plots.set(d.plots);
    for (const b of d.buildings as Building[]) {
      w.buildings.set(b.id, b);
      for (let y = b.ty; y < b.ty + b.d; y++) for (let x = b.tx; x < b.tx + b.w; x++) w.bld[w.idx(x, y)] = b.id;
    }
    w.nextId = d.nextId; w.res = d.res; w.pop = d.pop; w.happiness = d.happiness; w.day = d.day; w.dayT = d.dayT; w.speed = d.speed ?? 1;
    w.markDirty(0, 0, w.w - 1, w.h - 1);
    return w;
  }
}

export { BUILDINGS };
