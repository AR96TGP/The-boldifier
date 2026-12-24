// World state, map generation, building rules, the daily economy and villagers.
import { rng } from '../gfx/pixel';
import {
  BUILDINGS, DEF, MAP_W, MAP_H, PLOT, START_PLOTS, START_RES, DAY_SECONDS, DAYS_PER_SEASON, SEASONS,
  FARM_SEASON_MULT, VEG_SEASON_MULT, FISH_SEASON_MULT, HOME_LEVELS, RANKS, BREAD_PER_PERSON, CLOTH_PER_PERSON, FOOD_PER_PERSON,
  plotCost, RES_KEYS, RES_NAMES, RES_RANK, emptyRes, BLESSINGS, JOB_PRIORITY, COURTYARD_LEVELS, UPGRADES, BELL_DAYS, BELL_GOLD,
  TRADE_PRICE, TRADE_DEFAULT, TRADE_KEEP, TRADE_PER_DAY, BUILDER_DISCOUNT, MEAT_SHARE, DIET_JOY, type HomeLevel,
  HALL_STAGES, LAWS, LAW_DAYS, KITCHEN_PRICE, WORTH, TREASURES, CARAVAN, CARAVAN_DAYS, CARAVAN_LOAD, CRATE, DICE_ROLLS, BETS, WONDERS, WONDER_DAYS, PILGRIM_FOOD, BANK_RATE, BANK_CAP, SKYSHIP_DAYS, SKYSHIP_LOAD, UPKEEP, UPKEEP_RANK, type Upgrade, type Bet, BLESSING_DAYS, FESTIVAL_DAYS, OFFERS, type BuildingDef, type Res, type ResKey, type Offer,
} from './defs';
import { newAsk, askState, asksOpen, rankChecks, ASKS_OPEN, ASK_GAP, GIFTS, GIFT_EVERY, GIFT_MAX, type Ask } from './requests';
import { LEGS, HEARTS, LEG_DAYS, BEYOND, LETTERS, placeOf, letterOf, tripCost, tripProblem, safeCost, findName, payName, type Trip } from './journeys';
import { friendsFor, isFriend, FRIEND_REACH, type Friend } from './friends';
import { PATHS, MAX_LEVEL, firstPathLevel, type Path } from './paths';

/** buildings that make the farms around them grow more */
const GROWERS: Record<string, 'wizard' | 'potion' | 'water' | 'glass'> = { wizard: 'wizard', alchemist: 'potion', well: 'water', greenhouse: 'glass' };
/** buildings that help the whole village */
const HELPERS = new Set(['library', 'chapel', 'market', 'wizard']);

export interface Building { id: number; type: string; tx: number; ty: number; w: number; d: number; variant: number; level?: number; /** which of the two paths it took, from paths.ts */ path?: 0 | 1;
  /** a wonder's builders finish the stage on this day */
  done?: number }
export interface Villager {
  home: number; tx: number; ty: number; nx: number; ny: number; t: number;
  path: [number, number][] | null; pi: number;
  shirt: number; hair: number; speed: number; idle: number; lane: number; anim: number; life: number;
}
/** what one kind of building did yesterday: how many there are, how many buildings' worth of work got done,
    how many had their workers, and which input ran short */
export interface Work { n: number; done: number; staffed: number; noRoad: number; short?: ResKey }
/** resource -> reason -> amount, for one day */
export type Ledger = Partial<Record<ResKey, Record<string, number>>>;
/** 'info' is routine news: listed on the News page, but it does not light up the bell */
export interface News { day: number; t: string; tone: 'good' | 'bad' | 'info'; n: number; told: number }
export interface Check { label: string; ok: boolean; icon: string }
export interface Buff { id: string; days: number }
export interface Visitor {
  kind: 'merchant' | 'wizard'; tx: number; ty: number; days: number;
  offers?: { o: Offer; left: number; note?: string }[]; blessings?: string[];
  /** a mystery crate, and the one-of-a-kind treasure on show */
  crate?: { price: number; left: number }; treasure?: string;
}
export type Rect = [number, number, number, number];
export const GROUND_NONE = 0, GROUND_FIELD = 1, GROUND_PLAZA = 2, GROUND_VEG = 3, GROUND_PASTURE = 4;
const GROUND_OF: Record<string, number> = { field: GROUND_FIELD, plaza: GROUND_PLAZA, veg: GROUND_VEG, pasture: GROUND_PASTURE };

const PW = MAP_W / PLOT, PH = MAP_H / PLOT;
const DEF_ORDER = new Map(BUILDINGS.map((b, i) => [b.id, i]));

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
  /** yesterday's food made and eaten, for the overview */
  foodLog = { made: 0, eaten: 0 };
  breadLog = { made: 0, need: 0 };
  /** villagers got meat as well as vegetables or fish today */
  diet = false;
  /** gold the trading post earned yesterday, and the last chapel donation */
  tradeLog = 0;
  /** the law in force, and the day it was chosen */
  law: string | null = null;
  lawDay = -99;
  /** food the city kitchens bought yesterday */
  kitchenLog = 0;
  treasures: string[] = [];
  /** yesterday's taxes and running costs, and whether the costs could not be paid */
  /** yesterday's gold: taxes, running costs, and what workshops and farms sold */
  moneyLog: { tax: number; upkeep: number; sold?: number } = { tax: 0, upkeep: 0 };
  unpaid = false;
  onWonder: (b: Building) => void = () => {};
  /** gold travelling with a caravan */
  caravan: { gold: number; day: number } | null = null;
  dice = { day: -1, left: DICE_ROLLS };
  /** what the trading post may sell */
  sells: ResKey[] = [...TRADE_DEFAULT];
  bellLog = 0;
  private leftMsgDay = -9;
  breadOk = true;
  clothOk = true;
  rank = 0;
  day = 0;
  dayT = 0.25;
  speed = 1;
  lastIncome: Res = emptyRes();
  buffs: Buff[] = [];
  visitor: Visitor | null = null;
  nextEventDay = 6;
  festivalYear = 0;
  /** index of the current getting-started goal */
  goal = 0;
  /** what villagers are asking for now, how many were helped so far, and the day the next one may come */
  asks: Ask[] = [];
  asksDone = 0;
  askNext = -1;
  /** thank-you gifts chosen so far, by kind */
  gifts: Record<string, number> = {};
  /** rare things found so far, places where they turned back, stars from beyond the map, and the trip under way */
  finds: string[] = [];
  knows: string[] = [];
  stars = 0;
  trip: Trip | null = null;
  onFind: (place: string) => void = () => {};
  /** trees planted by hand, ever */
  planted = 0;
  villagers: Villager[] = [];
  /** icon of what each building is missing, shown as a thought bubble */
  wants = new Map<number, string>();
  dirty: Rect[] = [];
  onChange: () => void = () => {};
  /** a short answer to something the player just did; everything else goes to say() */
  onMessage: (msg: string) => void = () => {};
  /** the last eight days of comings and goings, newest last */
  ledger: Ledger[] = [];
  work: Record<string, Work> = {};
  private led: Ledger = {};
  private lastEnd: Res | null = null;
  /** things that happened, newest first, and how many the player has not read */
  news: News[] = [];
  unread = 0;
  unreadBad = false;
  say(t: string, tone: News['tone'] = 'info') {
    // the same news again moves to the top instead of filling the list, and only rings again after a season
    const i = this.news.findIndex((x) => x.t === t), old = i >= 0 ? this.news.splice(i, 1)[0] : null;
    const again = !old || this.day - old.told >= 8;
    this.news.unshift({ day: this.day, t, tone, n: (old?.n ?? 0) + 1, told: again ? this.day : old!.told });
    if (this.news.length > 40) this.news.length = 40;
    if (tone === 'info' || !again) return;
    this.unread = Math.min(40, this.unread + 1);
    if (tone === 'bad') this.unreadBad = true;
  }
  readNews() { this.unread = 0; this.unreadBad = false; }
  /** write down why a resource went up or down today */
  private flow(k: ResKey, why: string, n: number) { if (Math.abs(n) < 1e-6) return; const r = (this.led[k] ??= {}); r[why] = (r[why] ?? 0) + n; }
  onPlotUnlocked: (px: number, py: number) => void = () => {};
  onRankUp: (rank: number) => void = () => {};
  onUpgrade: (b: Building) => void = () => {};
  onSeason: (season: number) => void = () => {};
  onEvent: (kind: string) => void = () => {};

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
  level(b: Building) { return b.type === 'townhouse' ? 2 : b.level ?? 1; }
  isHome(b: Building) { return b.type === 'cottage' || b.type === 'courtyard' || b.type === 'townhouse'; }
  /** the levels a home grows through by itself, or null for anything else */
  homeLevels(b: Building): HomeLevel[] | null { return b.type === 'cottage' ? HOME_LEVELS : b.type === 'courtyard' ? COURTYARD_LEVELS : null; }
  /** the name of a building at its current level */
  nameOf(b: Building): string {
    return this.up(b)?.name ?? this.homeLevels(b)?.[this.level(b) - 1].name ?? DEF.get(b.type)!.name;
  }
  /** the path a building took, once it has one */
  pathOf(b: Building): Path | undefined { return b.path === undefined ? undefined : PATHS[b.type]?.[b.path]; }
  /** the next step means picking a path first */
  mustChoose(b: Building): boolean { return !!PATHS[b.type] && b.path === undefined && this.level(b) === firstPathLevel(b.type) - 1; }
  /** the highest level this building can reach */
  maxLevel(b: Building): number { return b.type === 'grandhall' ? 3 : PATHS[b.type] ? MAX_LEVEL : UPGRADES[b.type] ? 2 : 1; }
  private stepAt(b: Building, lv: number, path = b.path): Upgrade | undefined {
    if (b.type === 'grandhall') return HALL_STAGES[lv - 2];
    const first = firstPathLevel(b.type);
    if (lv >= first) return path === undefined ? undefined : PATHS[b.type]?.[path].steps[lv - first];
    return lv === 2 ? UPGRADES[b.type] : undefined;
  }
  /** the upgrade a building has now, and the next one it can get */
  up(b: Building): Upgrade | undefined { return this.stepAt(b, this.level(b)); }
  nextUpgrade(b: Building, path = b.path): Upgrade | undefined {
    const lv = this.level(b);
    // homes reach level 3 by themselves
    return this.homeLevels(b) && lv < 3 ? undefined : this.stepAt(b, lv + 1, path);
  }
  /** every upgrade that was bought for this building, first one first */
  private bought(b: Building): Upgrade[] {
    const out: Upgrade[] = [];
    for (let lv = 2; lv <= this.level(b); lv++) { const u = this.stepAt(b, lv); if (u) out.push(u); }
    return out;
  }
  // ------------------------------------------------------------ wonders
  isWonder(b: Building) { return b.type in WONDERS; }
  /** the wonder is finished and connected, so its effect counts */
  hasWonder(type: string) { for (const b of this.buildings.values()) if (b.type === type && this.level(b) > WONDERS[type].length && this.isActive(b)) return true; return false; }
  /** the stage waiting to be paid for, or undefined when finished */
  nextStage(b: Building) { return WONDERS[b.type]?.[this.level(b) - 1]; }
  startStage(b: Building): boolean {
    const st = this.nextStage(b);
    if (!st || b.done !== undefined || !this.isActive(b)) return false;
    const cost = this.price(st.cost);
    if (!this.canAfford(cost)) return false;
    this.pay(cost);
    b.done = this.day + WONDER_DAYS;
    this.changed();
    return true;
  }
  private wonderDay() {
    for (const b of this.buildings.values()) {
      if (b.done === undefined || this.day < b.done) continue;
      b.done = undefined;
      b.level = this.level(b) + 1;
      this.markDirty(b.tx, b.ty, b.tx + b.w - 1, b.ty + b.d - 1);
      this.onUpgrade(b);
      const name = DEF.get(b.type)!.name;
      if (this.nextStage(b)) this.say(`${name}: "${WONDERS[b.type][b.level - 2].stage}" is finished!`, 'good');
      else {
        this.say(`The ${name} is finished! The whole city celebrates.`, 'good');
        this.buffs = this.buffs.filter((x) => x.id !== 'festival');
        this.buffs.push({ id: 'festival', days: FESTIVAL_DAYS });
        this.onWonder(b);
      }
    }
  }

  // ------------------------------------------------------------ running costs
  /** gold a day one building costs to keep going */
  upkeepOf(b: Building): number { return this.isActive(b) ? this.upkeepFor(b.type, this.level(b)) : 0; }
  upkeepFor(type: string, level = 1): number {
    const wonder = type in WONDERS;
    const base = wonder ? (level > WONDERS[type].length ? 12 : 0) : UPKEEP[type] ?? 0;
    // upgrading never raises what a building costs to run; only the hall grows into a bigger job
    const size = type === 'grandhall' ? [1, 2, 3.5][level - 1] : 1;
    return base * size * UPKEEP_RANK[this.rank] * (this.hasWonder('castle') ? 0.6 : 1);
  }
  upkeep(): number { let n = 0; for (const b of this.buildings.values()) n += this.upkeepOf(b); return n; }
  /** the kinds of building that cost the most to run */
  upkeepTop(): { name: string; n: number; gold: number }[] {
    const m = new Map<string, { name: string; n: number; gold: number }>();
    for (const b of this.buildings.values()) {
      const c = this.upkeepOf(b); if (!c) continue;
      const e = m.get(b.type) ?? { name: DEF.get(b.type)!.name, n: 0, gold: 0 };
      e.n++; e.gold += c; m.set(b.type, e);
    }
    return [...m.values()].sort((a, b) => b.gold - a.gold);
  }

  hasTreasure(id: string) { return this.treasures.includes(id); }

  // ------------------------------------------------------------ the hall and its laws
  /** 0 = no hall, 1 village, 2 town, 3 city */
  hallStage(): number { let n = 0; for (const b of this.buildings.values()) if (b.type === 'grandhall' && this.isActive(b)) n = Math.max(n, this.level(b)); return n; }
  /** a law only counts while a hall that knows it is standing and connected */
  hasLaw(id: string): boolean { return this.law === id && (LAWS.find((l) => l.id === id)?.stage ?? 9) <= this.hallStage(); }
  lawWait(): number { return this.law ? Math.max(0, this.lawDay + LAW_DAYS - this.day) : 0; }
  chooseLaw(id: string | null): boolean {
    if (this.lawWait() > 0 || id === this.law) return false;
    if (id && (LAWS.find((l) => l.id === id)?.stage ?? 9) > this.hallStage()) return false;
    this.law = id; this.lawDay = this.day;
    this.updateHappiness();
    this.changed();
    return true;
  }
  /** food one villager eats a day */
  get appetite(): number { return FOOD_PER_PERSON * (this.hasLaw('feast') ? 1.15 : 1) * (this.hasLaw('shares') ? 0.85 : 1) * (this.hasTreasure('recipes') ? 0.9 : 1); }
  /** how many tiles away a building serves */
  reach(b: Building): number { return this.up(b)?.radius ?? DEF.get(b.type)!.radius ?? 0; }
  joyOf(b: Building): number { return (DEF.get(b.type)!.happiness ?? 0) + (this.up(b)?.happiness ?? 0) + this.help(b, 'joy'); }
  /** a price after the builder's yard discount */
  price(cost: Partial<Res>): Partial<Res> {
    const less = (this.countActive('builder') ? BUILDER_DISCOUNT : 1) * (this.has('phoenix') ? 0.9 : 1);
    if (less === 1) return cost;
    const out: Partial<Res> = {};
    for (const k of RES_KEYS) if (cost[k]) out[k] = Math.max(1, Math.round(cost[k]! * less));
    return out;
  }
  housingOf(b: Building): number { return this.up(b)?.housing ?? this.homeLevels(b)?.[this.level(b) - 1].housing ?? DEF.get(b.type)!.housing ?? 0; }
  /** gold each villager in this home pays a day, before taxes are raised by markets and happiness */
  taxOf(b: Building): number { return this.up(b)?.tax ?? HOME_LEVELS[Math.min(3, this.level(b)) - 1].tax; }

  /** what is still missing to pay for something: "You need 4 more planks" */
  missing(cost: Partial<Res>): string {
    const l = RES_KEYS.filter((k) => (cost[k] ?? 0) > this.res[k]).map((k) => `${Math.ceil(cost[k]! - this.res[k]).toLocaleString('en-US')} more ${RES_NAMES[k].toLowerCase()}`);
    return l.length ? `You need ${l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0]}` : '';
  }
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
    const ponds: [number, number, number][] = [[10 + r() * 4, 36 + r() * 4, 2.6], [36 + r() * 6, 8 + r() * 5, 2.2], [6 + r() * 4, 10 + r() * 4, 2], [19 + r() * 2, 18 + r() * 2, 1.4]];
    for (const [cx, cy, rad] of ponds)
      for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++)
        for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++)
          if (this.inside(x, y) && Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.2) < rad) this.water[this.idx(x, y)] = 1;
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
    return { water, rocks, timber: PLOT * PLOT - water - rocks };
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
    this.changed();
    return true;
  }

  // ------------------------------------------------------------ building rules
  footprintAt(def: BuildingDef, tx: number, ty: number): [number, number][] {
    const out: [number, number][] = [];
    for (let y = ty; y < ty + def.d; y++) for (let x = tx; x < tx + def.w; x++) out.push([x, y]);
    return out;
  }

  touchesWater(tx: number, ty: number, w: number, d: number) {
    for (let x = tx; x < tx + w; x++) if (this.isWater(x, ty - 1) || this.isWater(x, ty + d)) return true;
    for (let y = ty; y < ty + d; y++) if (this.isWater(tx - 1, y) || this.isWater(tx + w, y)) return true;
    return false;
  }

  placeProblem(def: BuildingDef, tx: number, ty: number): string | null {
    if (def.find && !this.finds.includes(def.id)) return 'Your explorers have not found this yet';
    if (!def.find && def.rank > this.rank) return `Unlocks when you become a ${RANKS[def.rank].name}`;
    if (def.unique && this.count(def.id)) return `Your village already has a ${def.name}`;
    const spot = this.spotProblem(def, tx, ty);
    if (spot) return spot;
    if (!this.canAfford(this.price(def.cost))) return 'Not enough resources';
    return null;
  }
  /** is there room here? The building with this id is being moved, so its own ground is free */
  spotProblem(def: BuildingDef, tx: number, ty: number, moving = 0): string | null {
    for (const [x, y] of this.footprintAt(def, tx, ty)) {
      if (!this.inside(x, y) || !this.unlocked(x, y)) return 'Clear the forest here first';
      const i = this.idx(x, y);
      if (this.water[i]) return "Can't build on water";
      if (this.road[i]) return 'There is a road here';
      if (this.bld[i] && this.bld[i] !== moving) return 'Something is already here';
    }
    if (def.nearWater && !this.touchesWater(tx, ty, def.w, def.d)) return 'Must be built next to water';
    return null;
  }

  place(def: BuildingDef, tx: number, ty: number): Building | null {
    if (this.placeProblem(def, tx, ty)) return null;
    this.pay(this.price(def.cost));
    const b: Building = { id: this.nextId++, type: def.id, tx, ty, w: def.w, d: def.d, variant: Math.floor(Math.random() * (def.variants ?? 1)) };
    b.level = 1;
    for (const [x, y] of this.footprintAt(def, tx, ty)) {
      const i = this.idx(x, y);
      this.clearNature(x, y);
      this.bld[i] = b.id;
      this.ground[i] = def.ground ? GROUND_OF[def.ground] : GROUND_NONE;
    }
    this.buildings.set(b.id, b);
    this.friendly.clear();
    this.markDirty(tx, ty, tx + def.w - 1, ty + def.d - 1);
    this.changed();
    return b;
  }

  /** pick a building up and put it down: free, and it keeps its level, its path and its builders */
  moveTo(id: number, tx: number, ty: number): boolean {
    const b = this.buildings.get(id);
    if (!b) return false;
    const def = DEF.get(b.type)!;
    if (this.spotProblem(def, tx, ty, id)) return false;
    if (b.tx === tx && b.ty === ty) return true;
    for (const [x, y] of this.footprintAt(def, b.tx, b.ty)) { const i = this.idx(x, y); this.bld[i] = 0; this.ground[i] = GROUND_NONE; }
    this.markDirty(b.tx, b.ty, b.tx + b.w - 1, b.ty + b.d - 1);
    b.tx = tx; b.ty = ty;
    for (const [x, y] of this.footprintAt(def, tx, ty)) { const i = this.idx(x, y); this.clearNature(x, y); this.bld[i] = id; this.ground[i] = def.ground ? GROUND_OF[def.ground] : GROUND_NONE; }
    this.markDirty(tx, ty, tx + b.w - 1, ty + b.d - 1);
    // whoever lives here goes inside and comes out at the new door
    this.villagers = this.villagers.filter((v) => v.home !== id);
    this.friendly.clear();
    this.updateHappiness();
    this.changed();
    return true;
  }

  // ------------------------------------------------------------ good neighbours
  private friendly = new Map<number, Friend[]>();
  /** a rare thing stands somewhere in the village */
  has(find: string): boolean { return this.finds.length > 0 && this.finds.includes(find) && this.count(find) > 0; }
  /** what stars and the Star Well add to taxes, farms and workshops */
  private starry(): number { return (1 + 0.01 * this.stars) * (this.has('starwell') ? 1.1 : 1); }
  /** which kinds of good neighbours stand around a spot, and the buildings themselves; `giving` counts the ones it only helps too */
  friendsAt(type: string, tx: number, ty: number, w: number, d: number, self = 0, giving = false): { friends: Friend[]; ids: Set<number> } {
    const all = friendsFor(type, giving), ids = new Set<number>(), met = new Set<Friend>();
    if (all.length) for (let y = ty - FRIEND_REACH; y < ty + d + FRIEND_REACH; y++) for (let x = tx - FRIEND_REACH; x < tx + w + FRIEND_REACH; x++) {
      const id = this.inside(x, y) ? this.bld[this.idx(x, y)] : 0, o = id && id !== self ? this.buildings.get(id) : undefined;
      if (o) for (const f of all) if (isFriend(o.type, f)) { met.add(f); ids.add(id); }
    }
    return { friends: all.filter((f) => met.has(f)), ids };
  }
  friendsOf(b: Building): Friend[] {
    let f = this.friendly.get(b.id);
    if (!f) this.friendly.set(b.id, f = this.friendsAt(b.type, b.tx, b.ty, b.w, b.d, b.id).friends);
    return f;
  }
  private help(b: Building, what: 'more' | 'tax' | 'joy'): number { let n = 0; for (const f of this.friendsOf(b)) n += f.help[what] ?? 0; return n; }

  /** a second one of something the village needs only one of (possible in older saves) */
  isExtra(b: Building): boolean { return !!DEF.get(b.type)!.unique && this.count(b.type) > 1; }
  /** half of what the building and its upgrades cost; all of it for an extra one that does nothing */
  refundOf(b: Building): Partial<Res> {
    const cost = DEF.get(b.type)!.cost;

    const up: Partial<Res> = {};
    if (this.isWonder(b)) for (const st of WONDERS[b.type].slice(0, this.level(b) - 1 + (b.done !== undefined ? 1 : 0))) for (const k of RES_KEYS) up[k] = (up[k] ?? 0) + (st.cost[k] ?? 0);
    for (const u of this.bought(b)) for (const k of RES_KEYS) up[k] = (up[k] ?? 0) + (u.cost[k] ?? 0);
    const out: Partial<Res> = {};
    for (const k of RES_KEYS) { const v = Math.floor(((cost[k] ?? 0) + (up[k] ?? 0)) / (this.isExtra(b) ? 1 : 2)); if (v) out[k] = v; }
    return out;
  }

  /** why a building can't be upgraded right now, or null if it can */
  buyProblem(b: Building, path = b.path): string | null {
    const u = this.nextUpgrade(b, path);
    if (!u) return 'Nothing to upgrade';
    if (this.rank < u.rank) return `Unlocks when you become a ${RANKS[u.rank].name}`;
    if (!this.canAfford(this.price(u.cost))) return 'Not enough resources';
    return null;
  }
  private raise(b: Building) {
    this.markDirty(b.tx, b.ty, b.tx + b.w - 1, b.ty + b.d - 1);
    this.onUpgrade(b);
  }
  buyUpgrade(b: Building, path = b.path): boolean {
    if (this.buyProblem(b, path)) return false;
    this.pay(this.price(this.nextUpgrade(b, path)!.cost));
    b.level = this.level(b) + 1;
    if (path !== undefined) b.path = path;
    this.raise(b);
    this.updateHappiness();
    this.changed();
    return true;
  }
  /** all the buildings just like this one: same kind, same level, same path. This one comes first. */
  sameAs(b: Building): Building[] {
    const lv = this.level(b);
    return [b, ...[...this.buildings.values()].filter((o) => o !== b && o.type === b.type && this.level(o) === lv && o.path === b.path)];
  }
  /** what upgrading n of them costs, and how many you can pay for */
  costOf(cost: Partial<Res>, n: number): Partial<Res> { const one = this.price(cost), out: Partial<Res> = {}; for (const k of RES_KEYS) if (one[k]) out[k] = one[k]! * n; return out; }
  affords(cost: Partial<Res>, most: number): number { const one = this.price(cost); return Math.max(0, Math.min(most, ...RES_KEYS.filter((k) => one[k]).map((k) => Math.floor(this.res[k] / one[k]!)))); }
  /** upgrade this building and others just like it, n in total; returns how many were done */
  buyMany(b: Building, n: number, path = b.path): number {
    const u = this.nextUpgrade(b, path);
    if (!u || this.rank < u.rank) return 0;
    const list = this.sameAs(b).slice(0, this.affords(u.cost, n)), lv = this.level(b) + 1;
    this.pay(this.costOf(u.cost, list.length));
    for (const o of list) { o.level = lv; if (path !== undefined) o.path = path; this.raise(o); }
    this.updateHappiness();
    this.changed();
    return list.length;
  }
  /** changing your mind: pay the first step of the other path again and keep every level */
  switchCost(b: Building): Partial<Res> { return PATHS[b.type][b.path === 0 ? 1 : 0].steps[0].cost; }
  switchPath(b: Building, n = 1): number {
    if (b.path === undefined || !PATHS[b.type]) return 0;
    const cost = this.switchCost(b), list = this.sameAs(b).slice(0, this.affords(cost, n)), to = b.path === 0 ? 1 : 0;
    this.pay(this.costOf(cost, list.length));
    for (const o of list) { o.path = to; this.raise(o); }
    this.updateHappiness();
    this.changed();
    return list.length;
  }

  demolish(id: number) {
    const b = this.buildings.get(id);
    if (!b) return;
    this.gain(this.refundOf(b));
    for (let y = b.ty; y < b.ty + b.d; y++)
      for (let x = b.tx; x < b.tx + b.w; x++) { const i = this.idx(x, y); this.bld[i] = 0; this.ground[i] = GROUND_NONE; }
    this.buildings.delete(id);
    this.friendly.clear();
    this.wants.delete(id);
    this.villagers = this.villagers.filter((v) => v.home !== id);
    this.markDirty(b.tx, b.ty, b.tx + b.w - 1, b.ty + b.d - 1);
    this.changed();
  }

  clearNature(x: number, y: number) {
    const i = this.idx(x, y);
    if (this.tree[i] >= 0) { this.tree[i] = -1; this.res.wood += 2; }
    if (this.rock[i] >= 0) { this.rock[i] = -1; this.res.stone += 2; }
  }

  roadCost(tx: number, ty: number): Partial<Res> { return this.isWater(tx, ty) ? { gold: 10, wood: 4 } : { gold: 2 }; }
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
    this.changed();
    return null;
  }

  bulldoze(tx: number, ty: number): boolean {
    if (!this.inside(tx, ty) || !this.unlocked(tx, ty)) return false;
    const i = this.idx(tx, ty);
    if (this.road[i]) {
      this.road[i] = 0;
      this.villagers = this.villagers.filter((v) => !(v.tx === tx && v.ty === ty) && !(v.nx === tx && v.ny === ty) && !v.path?.some(([x, y]) => x === tx && y === ty));
      this.markDirty(tx, ty, tx, ty); this.changed(); return true;
    }
    if (this.tree[i] >= 0 || this.rock[i] >= 0) { this.clearNature(tx, ty); this.markDirty(tx, ty, tx, ty); this.changed(); return true; }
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
    this.planted++;
    this.markDirty(tx, ty, tx, ty);
    this.changed();
    return null;
  }

  hasRoadAccess(b: Building) {
    for (let x = b.tx; x < b.tx + b.w; x++) if (this.isRoad(x, b.ty - 1) || this.isRoad(x, b.ty + b.d)) return true;
    for (let y = b.ty; y < b.ty + b.d; y++) if (this.isRoad(b.tx - 1, y) || this.isRoad(b.tx + b.w, y)) return true;
    return false;
  }
  isActive(b: Building) { const d = DEF.get(b.type)!; return !d.needsRoad || this.hasRoadAccess(b); }

  near(b: Building, type: string): boolean {
    for (const o of this.buildings.values()) if (o.type === type && this.isActive(o) && this.reaches(o, b)) return true;
    return false;
  }
  private reaches(o: Building, b: Building): boolean {
    const dx = Math.max(o.tx - (b.tx + b.w - 1), b.tx - (o.tx + o.w - 1), 0);
    const dy = Math.max(o.ty - (b.ty + b.d - 1), b.ty - (o.ty + o.d - 1), 0);
    return Math.max(dx, dy) <= this.reach(o);
  }

  // ------------------------------------------------------------ homes
  /** checklist for a home's next upgrade (null when it is already a manor) */
  upgradeChecks(b: Building): { to: string; checks: Check[] } | null {
    const levels = this.homeLevels(b);
    if (!levels) return null;
    const lv = this.level(b);
    if (lv >= 3) return null;
    const next = levels[lv];
    const checks: Check[] = [];
    checks.push({ label: 'Road access', ok: this.hasRoadAccess(b), icon: 'road' });
    if (lv === 1) {
      checks.push({ label: `Become a ${RANKS[1].name}`, ok: this.rank >= 1, icon: 'star' });
      checks.push({ label: 'Within reach of a Well', ok: this.near(b, 'well'), icon: 'water' });
      checks.push({ label: 'Within reach of a Market', ok: this.near(b, 'market'), icon: 'gold' });
      // plan for every House being full, plus this one
      let cap = 0;
      for (const o of this.buildings.values()) if (this.isHome(o) && this.level(o) >= 2) cap += this.housingOf(o);
      const want = (cap + next.housing) * BREAD_PER_PERSON * 1.05;
      checks.push({ label: 'Bakeries make enough bread for it', ok: this.breadLog.made >= want && this.res.bread >= 1, icon: 'bread' });
    } else {
      checks.push({ label: `Become a ${RANKS[2].name}`, ok: this.rank >= 2, icon: 'star' });
      checks.push({ label: 'A Chapel in the village', ok: this.countActive('chapel') > 0, icon: 'bell' });
      checks.push({ label: 'Within reach of a Tavern', ok: this.near(b, 'tavern'), icon: 'mug' });
      checks.push({ label: 'Bread and cloth in stock', ok: this.res.bread >= 1 && this.res.cloth >= 1, icon: 'cloth' });
    }
    const cost = this.price(next.upgrade);
    for (const k of RES_KEYS) {
      const v = cost[k];
      if (v) checks.push({ label: `${v} ${k}`, ok: this.res[k] >= v, icon: k });
    }
    return { to: next.name, checks };
  }

  private homeUpgrades() {
    let n = 0;
    for (const b of this.buildings.values()) {
      if (n >= 2) break;
      const u = this.upgradeChecks(b);
      if (!u || !u.checks.every((c) => c.ok)) continue;
      const cost = this.price(this.homeLevels(b)![this.level(b)].upgrade);
      this.pay(cost);
      for (const k of RES_KEYS) this.flow(k, 'upgrades', -(cost[k] ?? 0));
      b.level = this.level(b) + 1;
      n++;
      this.onUpgrade(b);
      this.say(`A home grew into ${b.type === 'courtyard' && b.level === 3 ? 'an' : 'a'} ${this.nameOf(b)}!`);
    }
  }

  // ------------------------------------------------------------ economy
  stats() {
    let housing = 0, jobs = 0, joy = 0, houses = 0, manors = 0, fine = 0, kind = 0;
    const marketTax: number[] = [];
    const capL = [0, 0, 0];
    for (const b of this.buildings.values()) {
      const d = DEF.get(b.type)!;
      if (!this.isActive(b)) continue;
      const h = this.housingOf(b);
      housing += h;
      if (this.isHome(b)) { const lv = this.level(b); capL[Math.min(3, lv) - 1] += h; if (lv >= 3) fine += h * this.taxOf(b); kind += h * this.taxOf(b) * this.help(b, 'tax'); const n = b.type === 'courtyard' ? 4 : 1; if (lv >= 2) houses += n; if (lv >= 3) manors += n; }
      jobs += d.workers ?? 0;
      joy += this.joyOf(b);
      if (b.type === 'market') marketTax.push(this.up(b)?.taxes ?? 0.15);
    }
    const staffing = jobs > 0 ? Math.min(1, this.pop / jobs) : 1;
    const popL = capL.map((c) => (housing ? (this.pop * c) / housing : 0));
    // the best three markets count
    const marketBonus = marketTax.sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
    // what everyone in Manors and better pays together when they have bread and cloth
    const fineTax = housing ? (this.pop * fine) / housing : 0;
    // and what they add because they like their neighbours
    const kindTax = housing ? (this.pop * kind) / housing : 0;
    return { kindTax, housing, jobs, joy, marketBonus, staffing, houses, manors, popL, fineTax };
  }

  /** workers per building: food first, then bread, materials, crafts and the rest */
  staffMap(): Map<number, number> {
    const list = [...this.buildings.values()].filter((b) => (DEF.get(b.type)!.workers ?? 0) > 0 && this.isActive(b))
      .sort((a, b) => (JOB_PRIORITY[a.type] ?? 5) - (JOB_PRIORITY[b.type] ?? 5) || a.id - b.id);
    const map = new Map<number, number>();
    let left = this.pop;
    for (const b of list) {
      const need = DEF.get(b.type)!.workers!;
      const got = Math.max(0, Math.min(need, left));
      left -= got;
      map.set(b.id, got / need);
    }
    return map;
  }

  /** what one building would yield per day at full staff, given its surroundings and the season */
  output(b: Building): { produces: Partial<Res>; consumes: Partial<Res>; sells: number } {
    const d = DEF.get(b.type)!;
    if (!this.isActive(b)) return { produces: {}, consumes: {}, sells: 0 };
    const u = this.up(b);
    // village buildings: some paths make a little of something, or have paying guests
    if (!d.produces && !d.consumes) return { produces: { ...(u?.makes ?? {}) }, consumes: {}, sells: u?.sells ?? 0 };
    const grow = b.type === 'farm' || b.type === 'veg' ? this.growth(b).all : 1;
    const elder = this.hasWonder('eldertree');
    let r: { produces: Partial<Res>; consumes: Partial<Res> };
    switch (b.type) {
      case 'farm': r = { produces: { wheat: 8 * this.farmSeason(b) * grow }, consumes: {} }; break;
      case 'veg': r = { produces: { food: 6 * this.vegSeason(b) * grow }, consumes: {} }; break;
      case 'fishing': r = { produces: { food: 4 * this.fishSeason(b) }, consumes: {} }; break;
      default: r = { produces: { ...(d.produces ?? {}) }, consumes: { ...(d.consumes ?? {}) } };
    }
    // blessings and city buildings
    let m = 1 + this.help(b, 'more');
    const food = b.type === 'farm' || b.type === 'veg' || b.type === 'fishing' || b.type === 'cattle';
    m *= (1 + 0.02 * this.gift(food ? 'soil' : 'hands')) * this.starry() * (this.has(food ? 'lily' : 'ember') ? 1.1 : 1);
    if (food && this.hasBuff('harvest')) m *= 1.5;
    if (elder && food && b.type !== 'fishing') m *= 1.2;
    if (food && b.type !== 'fishing') m *= 1 + this.best('farms');
    if (this.hasLaw('work')) m *= 1.2;
    if (b.type === 'fishing' && this.hasTreasure('nets')) m *= 1.3;
    if (food && b.type !== 'fishing' && this.hasTreasure('plough')) m *= 1.15;
    if (!food && this.hasTreasure('tools')) m *= 1.15;
    if (!food) {
      if (this.hasBuff('crafts')) m *= 1.4;
      m *= 1 + this.best('workshops');
    }
    // an upgraded building makes more with the same workers, and uses more to do it
    const makes = u?.mult ?? 1, uses = u?.use ?? makes;
    for (const k of Object.keys(r.produces) as ResKey[]) r.produces[k] = (r.produces[k] ?? 0) * m * makes;
    for (const k of Object.keys(r.consumes) as ResKey[]) r.consumes[k] = (r.consumes[k] ?? 0) * uses;
    return { ...r, sells: u?.sells ?? 0 };
  }

  /** what the buildings around a Vegetable or Wheat Farm add to it; of each kind only the best one in reach counts */
  growth(b: Building): { wizard: number; potion: number; water: number; glass: number; all: number } {
    const g = { wizard: 0, potion: 0, water: 0, glass: 0, all: 1 };
    for (const o of this.buildings.values()) {
      const kind = GROWERS[o.type];
      if (!kind || (kind === 'glass' && b.type !== 'veg')) continue;
      const n = this.up(o)?.boost ?? (kind === 'wizard' ? 0.25 : 0);
      if (n > g[kind] && this.reaches(o, b) && this.isActive(o)) g[kind] = n;
    }
    g.all = (1 + g.wizard) * (1 + g.potion + g.water + g.glass);
    return g;
  }
  /** the best this kind of help gets anywhere in the village (0 when there is none) */
  best(what: 'workshops' | 'farms' | 'trade' | 'visits' | 'moon' | 'donations'): number {
    let n = 0;
    for (const b of this.buildings.values()) {
      if (!HELPERS.has(b.type)) continue;
      const v = this.up(b)?.[what] ?? (what === 'workshops' && b.type === 'library' ? 0.1 : what === 'donations' && b.type === 'chapel' ? 1 : 0);
      if (v > n && this.isActive(b)) n = v;
    }
    return n;
  }
  /** how many of the farms it helps are in reach */
  farmsNear(o: Building): number {
    let n = 0;
    for (const b of this.buildings.values()) if ((b.type === 'veg' || (b.type === 'farm' && o.type !== 'greenhouse')) && this.reaches(o, b)) n++;
    return n;
  }
  /** Moon Magic: a surprise blessing when a season begins */
  private moonMagic() {
    const days = this.best('moon');
    if (!days) return;
    const pool = BLESSINGS.filter((x) => !this.hasBuff(x.id)), from = pool.length ? pool : BLESSINGS;
    const bl = from[Math.floor(Math.random() * from.length)], old = this.buffs.find((x) => x.id === bl.id);
    if (old) old.days += days; else this.buffs.push({ id: bl.id, days });
    this.say(`Moon Magic: ${bl.name} for ${days} days. ${bl.desc}`);
  }

  /** how fast wheat grows here now, and how well the fish bite; some buildings never slow down */
  farmSeason(b: Building): number { const m = FARM_SEASON_MULT[this.season]; return this.up(b)?.always || this.hasWonder('eldertree') ? Math.max(1, m) : m; }
  fishSeason(b: Building): number { const m = FISH_SEASON_MULT[this.season]; return this.up(b)?.always ? Math.max(1, m) : m; }
  /** how fast vegetables grow at this farm now; a greenhouse nearby keeps winter away */
  vegSeason(b: Building): number {
    const m = VEG_SEASON_MULT[this.season];
    return m < 1 && (this.near(b, 'greenhouse') || this.hasWonder('eldertree')) ? 1 : m;
  }

  hasBuff(id: string) { return this.buffs.some((b) => b.id === id); }
  countActive(type: string) { let n = 0; for (const b of this.buildings.values()) if (b.type === type && this.isActive(b)) n++; return n; }
  count(type: string) { let n = 0; for (const b of this.buildings.values()) if (b.type === type) n++; return n; }
  roadCount() { return this.road.reduce((a, b) => a + b, 0); }

  taxRate() {
    const s = this.stats();
    return (1 + s.marketBonus) * (0.8 + this.happiness / 250) * (this.hasBuff('gold') ? 1.3 : 1) * [1, 1, 1.05, 1.1][this.hallStage()] * (1 + 0.02 * this.gift('purse')) * this.starry() * (this.has('rose') ? 1.1 : 1) * (this.hasLaw('gates') ? 0.85 : 1) * (this.hasLaw('lowtax') ? 0.5 : 1);
  }

  dayTick() {
    const prevSeason = this.season;
    this.day++;
    const s = this.stats();
    const before = { ...this.res };
    this.led = {};
    if (this.lastEnd) for (const k of RES_KEYS) this.flow(k, 'you', this.res[k] - this.lastEnd[k]);
    const work: Record<string, Work> = {};
    // population
    if (this.pop > s.housing) this.pop = s.housing;
    // villagers only move in while there is food for them: either farms make more than is eaten,
    // or the pantry holds a good stock (so a new village, or one saving up for winter, still grows)
    // keep a fifth spare so the pantry fills up for winter
    const eatNow = this.pop * this.appetite;
    // city kitchens count as food too, while there is a good purse behind them
    const bought = this.hasLaw('kitchen') ? Math.max(0, (this.res.gold - 1000) / 20 / KITCHEN_PRICE) : 0;
    const spare = this.foodLog.made - eatNow * 1.2 + (this.res.food + this.res.meat) / 12 + bought;
    if (this.res.food + this.res.meat + bought > 0 && this.pop < s.housing && (spare >= this.appetite || this.pop < 6)) {
      const byFood = this.pop < 6 ? 99 : Math.floor(spare / this.appetite);
      const g = Math.max(1, Math.min(byFood, Math.round((s.housing - this.pop) * (this.hasLaw('gates') ? 0.6 : 0.3) * (0.5 + this.happiness / 100))));
      this.pop = Math.min(s.housing, this.pop + g);
    }
    // production, in chain order so fresh wheat can be milled the same day
    const staff = this.staffMap();
    const list = [...this.buildings.values()].sort((a, b) => (DEF_ORDER.get(a.type)! - DEF_ORDER.get(b.type)!));
    let foodMade = 0, breadMade = 0, sold = 0;
    for (const b of list) {
      const { produces, consumes, sells } = this.output(b);
      // when the running costs are not paid, everyone but the food and bread makers works half as fast
      const slow = this.unpaid && (JOB_PRIORITY[b.type] ?? 5) > 1 ? 0.5 : 1;
      const staffing = (staff.get(b.id) ?? 0) * slow;
      let f = staffing, short: ResKey | undefined;
      for (const k of Object.keys(consumes) as ResKey[]) { const need = (consumes[k] ?? 0) * staffing; if (need > 0 && this.res[k] / need < 1) { const g = (this.res[k] / need) * staffing; if (g < f) { f = g; short = k; } } }
      if (DEF.get(b.type)!.produces) {
        const wk = (work[b.type] ??= { n: 0, done: 0, staffed: 0, noRoad: 0 });
        wk.n++; wk.done += Math.max(0, f); wk.staffed += staffing;
        if (!this.isActive(b)) wk.noRoad++;
        if (short) wk.short = short;
      }
      foodMade += ((produces.food ?? 0) + (produces.meat ?? 0)) * Math.max(0, f);
      breadMade += (produces.bread ?? 0) * Math.max(0, f);
      if (f <= 0) continue;
      for (const k of Object.keys(consumes) as ResKey[]) { this.res[k] -= (consumes[k] ?? 0) * f; this.flow(k, b.type, -(consumes[k] ?? 0) * f); }
      for (const k of Object.keys(produces) as ResKey[]) { this.res[k] += (produces[k] ?? 0) * f; this.flow(k, b.type, (produces[k] ?? 0) * f); }
      sold += produces.gold ? produces.gold * f : 0;
      if (sells) { this.res.gold += sells * f; sold += sells * f; this.flow('gold', `sells-${b.type}`, sells * f); }
    }
    if (this.hasWonder('cathedral')) { this.res.food += PILGRIM_FOOD; foodMade += PILGRIM_FOOD; this.flow('food', 'pilgrims', PILGRIM_FOOD); }
    // consumption & taxes
    const [p1, p2, p3] = s.popL;
    const breadNeed = (p2 + p3) * BREAD_PER_PERSON, clothNeed = p3 * CLOTH_PER_PERSON;
    this.flow('bread', 'houses', -Math.min(this.res.bread, breadNeed));
    this.flow('cloth', 'manors', -Math.min(this.res.cloth, clothNeed));
    this.breadOk = this.res.bread >= breadNeed * 0.9;
    this.res.bread = Math.max(0, this.res.bread - breadNeed);
    this.clothOk = this.res.cloth >= clothNeed;
    this.res.cloth = Math.max(0, this.res.cloth - clothNeed);
    const t1 = HOME_LEVELS[0].tax, t2 = this.breadOk ? HOME_LEVELS[1].tax : t1, fine = this.breadOk && this.clothOk ? s.fineTax : p3 * t2;
    const tax = (p1 * t1 + p2 * t2 + fine + s.kindTax * (this.breadOk && this.clothOk ? 1 : 0.5)) * this.taxRate(), costs = this.upkeep();
    this.res.gold += tax - costs;
    this.moneyLog = { tax, upkeep: costs, sold };
    this.flow('gold', 'tax', tax);
    this.flow('gold', 'upkeep', -costs);
    const was = this.unpaid;
    this.unpaid = this.res.gold < 0;
    if (this.unpaid) {
      this.flow('gold', 'upkeep', -this.res.gold);
      this.res.gold = 0;
      if (!was || this.day % 4 === 0) this.say('You can not pay the running costs! Workshops slow down until there is gold again. Tap the bar at the top to see what costs the most.', 'bad');
    }
    this.breadLog = { made: breadMade, need: breadNeed };
    // everyone eats; spare bread (beyond a few days for the Houses) fills the gap when the pantry is empty
    const eat = this.pop * this.appetite;
    const f0 = this.res.food, m0 = this.res.meat, b0 = this.res.bread;
    const meatMeal = Math.min(this.res.meat, eat * MEAT_SHARE);
    // a varied diet: meat with every meal, and something from the fields or the river beside it
    this.diet = this.pop > 0 && meatMeal >= eat * MEAT_SHARE * 0.6 && this.res.food >= eat * 0.3;
    this.res.meat -= meatMeal;
    this.res.food -= eat - meatMeal;
    if (this.res.food < 0) { const m = Math.min(this.res.meat, -this.res.food); this.res.meat -= m; this.res.food += m; }
    if (this.res.food < 0) {
      const spareBread = Math.max(0, this.res.bread - breadNeed * 3);
      const fromBread = Math.min(spareBread, -this.res.food);
      this.res.bread -= fromBread; this.res.food += fromBread;
    }
    this.foodLog = { made: foodMade, eaten: this.pop * this.appetite };
    // the city kitchens buy whatever is still missing
    this.kitchenLog = 0;
    if (this.res.food < 0 && this.hasLaw('kitchen')) {
      const n = Math.min(-this.res.food, Math.max(0, this.res.gold) / KITCHEN_PRICE);
      this.res.food += n; this.res.gold -= n * KITCHEN_PRICE; this.kitchenLog = n;
      this.flow('food', 'kitchen', n); this.flow('gold', 'kitchen', -n * KITCHEN_PRICE);
    }
    this.hungry = this.res.food < -0.01;
    if (this.res.food < 0) this.res.food = 0;
    this.flow('food', 'people', this.res.food - f0 - this.kitchenLog);
    this.flow('meat', 'people', this.res.meat - m0);
    this.flow('bread', 'people', this.res.bread - b0);
    if (this.hungry && this.season === 3) {
      // winter: everyone tightens their belts and waits for spring
      if (this.day - this.leftMsgDay >= 3) { this.leftMsgDay = this.day; this.say(this.hungerHint(foodMade, s.staffing), 'bad'); }
    } else if (this.hungry) {
      // nobody starves: a few villagers stay with relatives until there is enough food again
      const excess = (this.pop * this.appetite - foodMade) / this.appetite;
      const leave = Math.max(1, Math.round(excess * 0.25));
      this.pop = Math.max(0, this.pop - leave);
      if (this.day - this.leftMsgDay >= 3) {
        this.leftMsgDay = this.day;
        this.say(`${leave} villager${leave === 1 ? '' : 's'} went to stay with relatives until there is more food. ${this.hungerHint(foodMade, s.staffing)}`, 'bad');
      }
    }
    else if (!this.breadOk && p2 > 0) this.say('Houses are out of bread. Tap the bread at the top to see why.', 'bad');
    if (!this.clothOk && p3 > 0 && !this.hungry) this.say('Manors are out of cloth. Tap the cloth at the top to see why.', 'bad');
    this.homeUpgrades();
    this.wonderDay();
    this.sellSurplus();
    this.bankAndSkyship();
    this.ringBell();
    this.dailyEvents();
    for (const k of RES_KEYS) { this.res[k] = Math.round(this.res[k] * 10) / 10; this.lastIncome[k] = this.res[k] - before[k]; }
    this.ledger.push(this.led);
    if (this.ledger.length > 8) this.ledger.shift();
    this.lastEnd = { ...this.res };
    this.work = work;
    if (this.season !== prevSeason) this.moonMagic();
    this.updateHappiness();
    this.checkRank();
    this.tripDay();
    this.newAsks();
    if (this.season !== prevSeason) { this.onSeason(this.season); this.say(`${SEASONS[this.season]} has arrived.`); }
    this.changed();
  }

  /** the trading post sells a little of whatever is piling up */
  private sellSurplus() {
    this.tradeLog = 0;
    if (!this.countActive('trading')) return;
    for (const k of this.sells) {
      // hold on to what the next stage of a wonder needs
      let hold = 0;
      for (const b of this.buildings.values()) if (this.isWonder(b)) hold = Math.max(hold, this.nextStage(b)?.cost[k] ?? 0);
      // keep enough food, meat and bread for two weeks
      const keep = k === 'food' || k === 'meat' ? Math.max(TRADE_KEEP, this.foodLog.eaten * 14) : k === 'bread' ? Math.max(TRADE_KEEP, this.breadLog.need * 14) : TRADE_KEEP;
      const n = Math.min(TRADE_PER_DAY, Math.max(0, this.res[k] - keep - hold));
      this.res[k] -= n;
      this.flow(k, 'sold', -n);
      this.tradeLog += n * TRADE_PRICE[k]!;
    }
    this.tradeLog *= 1 + this.best('trade');
    this.res.gold += this.tradeLog;
    this.flow('gold', 'sold', this.tradeLog);
  }

  /** the Bank adds to what is saved; the Skyship Dock brings what is scarce */
  private bankAndSkyship() {
    if (this.countActive('bank')) { const n = Math.min(this.pop * BANK_CAP, this.res.gold * BANK_RATE); this.res.gold += n; this.flow('gold', 'bank', n); }
    if (this.has('dragonstone')) { this.res.gold += this.pop; this.flow('gold', 'dragonstone', this.pop); }
    if (this.day % SKYSHIP_DAYS !== 0 || !this.countActive('skydock')) return;
    const k = (['food', 'meat', 'wood', 'stone', 'planks', 'bread', 'cloth'] as ResKey[]).sort((a, b) => this.res[a] - this.res[b])[0];
    const n = Math.max(10, Math.round((this.pop * SKYSHIP_LOAD) / WORTH[k]! / 5) * 5);
    this.res[k] += n;
    this.flow(k, 'skydock', n);
    this.say(`The skyship has landed with ${n} ${RES_NAMES[k].toLowerCase()}.`);
  }

  // ------------------------------------------------------------ requests and gifts
  gift(id: string): number { return this.gifts[id] ?? 0; }
  private newAsks() {
    if (!asksOpen(this) || this.asks.length >= ASKS_OPEN || this.day < this.askNext) return;
    // the first morning everybody has something on their mind
    const first = this.askNext < 0;
    do this.asks.push(newAsk(this)); while (first && this.asks.length < ASKS_OPEN);
    this.askNext = this.day + (this.countActive('embassy') ? 1 : ASK_GAP);
    this.say(first ? 'Your villagers have some requests. Tap the crown to read them.' : 'Someone has a new request. Tap the crown to read it.', first ? 'good' : 'info');
  }
  /** hand over what was asked, or show what was done: they say thank you */
  finishAsk(i: number): Ask | null {
    const a = this.asks[i];
    if (!a || !askState(this, a).ok) return null;
    if (a.kind === 'bring') this.res[a.item as ResKey] -= a.n;
    this.res.gold += a.gold;
    this.asks.splice(i, 1);
    this.asksDone++;
    if (this.askNext <= this.day) this.askNext = this.day + 1;
    this.checkRank();
    this.changed();
    return a;
  }
  /** no thank you: they are not upset, and somebody else comes along */
  passAsk(i: number) { this.asks.splice(i, 1); if (this.askNext <= this.day) this.askNext = this.day + 1; this.changed(); }
  /** gifts that can be chosen now */
  giftsWaiting(): number {
    const got = GIFTS.reduce((n, g) => n + this.gift(g.id), 0);
    return Math.max(0, Math.min(GIFTS.length * GIFT_MAX, Math.floor(this.asksDone / GIFT_EVERY)) - got);
  }
  takeGift(id: string): boolean {
    if (!this.giftsWaiting() || !GIFTS.some((g) => g.id === id) || this.gift(id) >= GIFT_MAX) return false;
    this.gifts[id] = this.gift(id) + 1;
    this.updateHappiness();
    this.changed();
    return true;
  }

  // ------------------------------------------------------------ expeditions
  startTrip(id: string): boolean {
    const p = placeOf(id);
    if (tripProblem(this, p)) return false;
    const cost = tripCost(this, p);
    this.pay(cost);
    const deck = LETTERS.map((_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    this.trip = { to: id, cost: cost.gold!, hearts: HEARTS, leg: 0, letters: deck.slice(0, LEGS - 1), next: this.day + LEG_DAYS, open: false, gold: 0 };
    this.changed();
    return true;
  }
  /** answer the letter; they walk on, or turn round when they have lost all heart */
  answer(brave: boolean): { text: string; good: boolean } | null {
    const t = this.trip;
    if (!t?.open) return null;
    const l = letterOf(t);
    let out: { text: string; good: boolean };
    if (!brave) {
      const cost = safeCost(this, t);
      if (!this.canAfford(cost)) return null;
      this.pay(cost);
      out = { text: `You sent ${payName(cost)}. They are safely on their way.`, good: true };
    } else if (Math.random() < l.brave.chance) {
      const gold = Math.round((t.cost * (0.06 + Math.random() * 0.06)) / 100) * 100;
      t.gold += gold;
      out = { text: `${l.brave.win} They found ${gold.toLocaleString('en-US')} gold.`, good: true };
    } else { t.hearts--; out = { text: `${l.brave.lose} They lost a heart.`, good: false }; }
    t.open = false;
    t.leg++;
    t.next = this.day + LEG_DAYS;
    if (t.hearts <= 0) t.home = 'lost'; else if (t.leg >= LEGS) t.home = 'found';
    this.changed();
    return out;
  }
  private tripDay() {
    const t = this.trip;
    if (!t || t.open || this.day < t.next) return;
    const p = placeOf(t.to);
    if (!t.home) { t.open = true; this.say(`A letter from your explorers has arrived! They are on their way to ${p.name}. Tap the crown to read it.`, 'good'); this.onEvent('letter'); return; }
    this.trip = null;
    this.res.gold += t.gold;
    if (t.home === 'lost') {
      if (!this.knows.includes(t.to)) this.knows.push(t.to);
      this.say(`Your explorers are back from ${p.name}, tired but well. They did not make it, but now they know the way: the next try costs half.${t.gold ? ` They brought ${t.gold.toLocaleString('en-US')} gold.` : ''}`, 'good');
      return;
    }
    this.knows = this.knows.filter((x) => x !== t.to);
    if (t.to === BEYOND) this.stars++; else if (!this.finds.includes(p.find)) this.finds.push(p.find);
    this.say(`Your explorers are home from ${p.name}! They brought you: ${findName(p)}${t.gold ? `, and ${t.gold.toLocaleString('en-US')} gold` : ''}.`, 'good');
    this.onFind(t.to);
  }

  /** every fourth day the chapel bell rings: donations, and a wedding if there is a free home */
  private ringBell() {
    if (this.day % BELL_DAYS !== 0 || this.pop < 4 || !this.countActive('chapel')) return;
    const times = this.best('donations'), church = times >= 2;
    const gold = Math.round(this.pop * BELL_GOLD * times);
    this.bellLog = gold;
    this.res.gold += gold;
    this.flow('gold', 'donations', gold);
    const couples = this.hungry ? 0 : Math.min(church ? 2 : 1, Math.floor((this.stats().housing - this.pop) / 2));
    this.pop += couples * 2;
    this.say(`The chapel bell rings! ${gold} gold donated${couples ? `, and ${couples === 1 ? 'a couple' : 'two couples'} got married and settled here` : ''}.`);
    this.onEvent('bell');
  }

  // ------------------------------------------------------------ events
  private dailyEvents() {
    this.caravanHome();
    for (const b of this.buffs) b.days--;
    const ended = this.buffs.filter((b) => b.days <= 0);
    this.buffs = this.buffs.filter((b) => b.days > 0);
    for (const e of ended) this.say(e.id === 'festival' ? 'The festival is over. What a lovely time!' : `The ${BLESSINGS.find((x) => x.id === e.id)?.name ?? 'blessing'} has faded.`);
    if (this.visitor) {
      this.visitor.days--;
      if (this.visitor.days <= 0 || !this.isRoad(this.visitor.tx, this.visitor.ty)) {
        this.say(this.visitor.kind === 'merchant' ? 'The merchant has packed up and moved on.' : 'The wizard has vanished in a puff of smoke.');
        this.visitor = null;
      }
    }
    // harvest festival: autumn day 4, once a year
    if (this.season === 2 && this.dayOfSeason === 4 && this.pop >= 10 && this.festivalYear !== this.year) {
      this.festivalYear = this.year;
      this.buffs.push({ id: 'festival', days: FESTIVAL_DAYS });
      this.say('The Harvest Festival has begun! Lanterns, music and fireworks at dusk.', 'good');
      this.onEvent('festival');
    }
    if (this.visitor || this.day < this.nextEventDay) return;
    let inn = false;
    for (const b of this.buildings.values()) if (b.type === 'tavern' && this.isActive(b) && this.level(b) >= 2) inn = true;
    const open = this.hasLaw('lowtax');
    this.nextEventDay = this.day + Math.max(3, Math.round((7 + Math.floor(Math.random() * 6)) * (inn ? 0.5 : 1) * (open ? 0.5 : 1) * (1 - this.best('visits')) * (this.has('shell') ? 0.5 : 1)));
    const s = this.stats();
    const options: string[] = ['merchant', 'merchant'];
    if (open) options.push('merchant', 'merchant');
    if (this.rank >= 1) options.push('wizard');
    if (s.housing - this.pop >= 3) options.push('travellers');
    const pick = options[Math.floor(Math.random() * options.length)];
    if (pick === 'travellers') {
      const n = Math.min(5, s.housing - this.pop);
      this.pop += n;
      this.say(`A family of ${n} travellers has settled in your village!`);
      this.onEvent('travellers');
      return;
    }
    const spot = this.visitorSpot();
    if (!spot) return;
    if (pick === 'merchant') {
      this.visitor = { kind: 'merchant', tx: spot[0], ty: spot[1], days: 4, ...this.merchantStock() };
      this.say('A travelling merchant has arrived! Tap the cart to trade.', 'good');
    } else {
      const pool = BLESSINGS.map((b) => b.id).sort(() => Math.random() - 0.5);
      this.visitor = { kind: 'wizard', tx: spot[0], ty: spot[1], days: 3, blessings: pool.slice(0, 2) };
      this.say('A wandering wizard is visiting! Tap them to receive a blessing.', 'good');
    }
    this.onEvent(pick);
  }

  private visitorSpot(): [number, number] | null {
    const roads: [number, number, number][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.road[this.idx(x, y)] && !this.water[this.idx(x, y)]) roads.push([x, y, Math.hypot(x - 24, y - 24)]);
    if (!roads.length) return null;
    roads.sort((a, b) => a[2] - b[2]);
    const r = roads[Math.floor(Math.random() * Math.min(10, roads.length))];
    return [r[0], r[1]];
  }

  /** what the merchant brings: deals sized to the village, a mystery crate and maybe a treasure */
  merchantStock(): Pick<Visitor, 'offers' | 'crate' | 'treasure'> {
    const nice = (n: number) => { const s = n >= 2000 ? 100 : n >= 500 ? 50 : n >= 100 ? 10 : 5; return Math.max(s, Math.round(n / s) * s); };
    const pick = <T,>(a: T[]) => a.splice(Math.floor(Math.random() * a.length), 1)[0];
    const guild = 1 + this.best('trade');
    const luck = () => (0.7 + Math.random() * 0.8) * guild; // some days he pays well, some days he doesn't
    const note = (l: number) => (l > 1.25 ? 'Great price!' : l < 0.85 ? 'Poor price' : '');
    // rich villages pay more: he can see your purse
    const purse = 1 + Math.min(2, this.res.gold / 40000);
    const offers: NonNullable<Visitor['offers']> = [];
    const known = (Object.keys(WORTH) as ResKey[]).filter((k) => RES_RANK[k] <= this.rank);
    // he always sells food: enough for about a week
    let l = luck();
    let n = nice(Math.max(40, this.pop * this.appetite * 8));
    offers.push({ o: { give: { gold: nice((n * WORTH.food! * purse) / l) }, get: { food: n }, rank: 0 }, left: 3, note: note(l) });
    // things you have plenty of: he takes one for food, and buys two for gold
    const plenty = known.filter((k) => k !== 'food' && k !== 'meat' && this.res[k] >= 80);
    if (plenty.length) {
      // he wants your biggest pile
      plenty.sort((a, b) => this.res[b] * WORTH[b]! - this.res[a] * WORTH[a]!);
      const k = plenty.shift()!; l = luck();
      n = nice(Math.min(3000, this.res[k] * (0.2 + Math.random() * 0.2)));
      offers.push({ o: { give: { [k]: n }, get: { food: nice((n * WORTH[k]! * 0.6 * l) / WORTH.food!) }, rank: 0 }, left: 2, note: note(l) });
    }
    for (let i = 0; i < 2 && plenty.length; i++) {
      const k = pick(plenty); l = luck();
      n = nice(Math.min(3000, this.res[k] * (0.2 + Math.random() * 0.2)));
      offers.push({ o: { give: { [k]: n }, get: { gold: nice(n * WORTH[k]! * 0.8 * l) }, rank: 0 }, left: 2, note: note(l) });
    }
    // the thing you have least of
    const short = known.filter((k) => k !== 'food').sort((a, b) => this.res[a] * WORTH[a]! - this.res[b] * WORTH[b]!)[0];
    l = luck(); n = nice(Math.max(30, this.pop * 0.6));
    offers.push({ o: { give: { gold: nice((n * WORTH[short]! * 1.2 * purse) / l) }, get: { [short]: n }, rank: 0 }, left: 2, note: note(l) });
    // small villages also get a simple starter deal
    if (offers.length < 4) { const o = pick(OFFERS.filter((x) => x.rank <= this.rank)); if (o) offers.push({ o, left: 2 }); }
    const wanted = TREASURES.filter((t) => !this.hasTreasure(t.id));
    // usually one within reach, sometimes one to dream about
    const near = wanted.filter((t) => t.price <= this.res.gold * 1.5);
    const from = near.length && Math.random() < 0.75 ? near : wanted.slice(0, 4);
    return {
      offers,
      crate: { price: nice(Math.max(60, Math.min(4000, this.res.gold * 0.04))), left: 3 },
      treasure: this.rank >= 1 && from.length ? from[Math.floor(Math.random() * from.length)].id : undefined,
    };
  }

  /** open a mystery crate; returns what was inside, in words */
  openCrate(): { text: string; good: boolean } | null {
    const c = this.visitor?.crate;
    if (!c || c.left <= 0 || this.res.gold < c.price) return null;
    this.res.gold -= c.price; c.left--;
    const { mult } = World.roll(CRATE);
    let out = { text: ['Straw. Only straw.', 'Forty left boots.', 'A very surprised goose. It leaves.'][Math.floor(Math.random() * 3)], good: false };
    if (mult > 0) {
      const goods = (['food', 'meat', 'bread', 'cloth'] as ResKey[]).filter((k) => RES_RANK[k] <= this.rank);
      const k = goods[Math.floor(Math.random() * goods.length)];
      const n = Math.max(1, Math.round((c.price * mult) / WORTH[k]!));
      this.res[k] += n;
      out = { text: `${mult >= 4 ? 'Jackpot! ' : mult > 1 ? 'Wonderful! ' : ''}${n} ${k}.`, good: mult > 1 };
    }
    this.changed();
    return out;
  }

  buyTreasure(): boolean {
    const t = TREASURES.find((x) => x.id === this.visitor?.treasure);
    if (!t || this.hasTreasure(t.id) || this.res.gold < t.price) return false;
    this.res.gold -= t.price;
    this.treasures.push(t.id);
    this.visitor!.treasure = undefined;
    this.updateHappiness();
    this.changed();
    return true;
  }

  sendCaravan(gold: number): boolean {
    if (this.caravan || gold <= 0 || gold > this.caravanMax() || this.res.gold < gold) return false;
    this.res.gold -= gold;
    this.caravan = { gold, day: this.day + CARAVAN_DAYS };
    this.changed();
    return true;
  }
  /** the caravan's odds: the lucky horseshoe halves the robberies, the castle's guards save half the gold */
  caravanOdds() {
    const lucky = this.hasTreasure('horseshoe') ? CARAVAN[0].chance / 2 : 0, kept = this.hasWonder('castle') ? 0.5 : 0;
    return CARAVAN.map((c, i) => (i === 0 ? { chance: c.chance - lucky, mult: kept } : i === 1 ? { ...c, chance: c.chance + lucky } : c));
  }
  /** the most gold the carts can carry: a bigger village sends bigger caravans */
  caravanMax(): number { return Math.max(1000, Math.floor(this.pop * CARAVAN_LOAD / 100) * 100); }
  private caravanHome() {
    if (!this.caravan || this.day < this.caravan.day) return;
    const { mult } = World.roll(this.caravanOdds());
    const back = Math.round(this.caravan.gold * mult);
    this.res.gold += back;
    this.flow('gold', 'caravan', back);
    if (mult < 1 && back) this.say(`Bandits! Your guards saved half: ${back} of ${this.caravan.gold} gold came home.`, 'bad');
    else this.say(back ? `Your caravan is back! You sent ${this.caravan.gold} gold and got ${back}${mult >= 3 ? '. What a trip!' : '.'}` : `Bandits! Your caravan came home empty. ${this.caravan.gold} gold is gone.`, back ? 'good' : 'bad');
    this.onEvent(mult >= 1 ? 'caravan' : 'lost');
    this.caravan = null;
  }

  static roll<T extends { chance: number }>(table: T[]): T {
    let r = Math.random();
    for (const t of table) { r -= t.chance; if (r < 0) return t; }
    return table[table.length - 1];
  }

  /** rolls of the dice left today */
  diceLeft(): number { return this.dice.day === this.day ? this.dice.left : DICE_ROLLS; }
  rollDice(bet: Bet, stake: number): { a: number; b: number; won: number } | null {
    const left = this.diceLeft();
    if (left <= 0 || this.res.gold < stake) return null;
    this.dice = { day: this.day, left: left - 1 };
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6), t = a + b;
    const hit = bet === 'under' ? t < 7 : bet === 'over' ? t > 7 : t === 7;
    const won = hit ? stake * BETS.find((x) => x.id === bet)!.pays : 0;
    this.res.gold += won - stake;
    this.changed();
    return { a, b, won };
  }

  trade(i: number): boolean {
    const v = this.visitor;
    const t = v?.offers?.[i];
    if (!t || t.left <= 0 || !this.canAfford(t.o.give)) return false;
    this.pay(t.o.give);
    this.gain(t.o.get);
    t.left--;
    this.changed();
    return true;
  }

  chooseBlessing(id: string) {
    if (this.visitor?.kind !== 'wizard') return;
    this.buffs = this.buffs.filter((b) => b.id !== id);
    this.buffs.push({ id, days: BLESSING_DAYS });
    this.visitor = null;
    this.updateHappiness();
    this.changed();
  }

  /** meat made a day, and how much the village needs for a varied diet */
  meatPlan(): { made: number; need: number } {
    const staff = this.staffMap();
    let made = 0;
    if (this.res.wheat >= 1) for (const b of this.buildings.values()) if (b.type === 'cattle') made += (this.output(b).produces.meat ?? 0) * (staff.get(b.id) ?? 0);
    return { made, need: this.pop * this.appetite * MEAT_SHARE * 0.6 };
  }

  /** a plain-language report on food and bread, with what to build next */
  foodAdvice(): { lines: { t: string; tone: 'good' | 'bad' | 'info' }[]; moreFarms: number } {
    const lines: { t: string; tone: 'good' | 'bad' | 'info' }[] = [];
    const made = this.foodLog.made, eaten = this.foodLog.eaten;
    const staff = this.staffMap();
    let vegOut = 0, vegN = 0, idle = 0;
    for (const b of this.buildings.values()) {
      if (b.type !== 'veg' && b.type !== 'fishing' && b.type !== 'cattle') continue;
      if (!this.isActive(b)) { idle++; continue; }
      if ((staff.get(b.id) ?? 0) < 1) idle++;
      if (b.type === 'veg') { vegN++; vegOut += (this.output(b).produces.food ?? 0); }
    }
    const perFarm = vegN ? vegOut / vegN : 6 * VEG_SEASON_MULT[this.season];
    const moreFarms = made >= eaten ? 0 : Math.ceil((eaten - made) / Math.max(1.5, perFarm - 2 * this.appetite));
    if (made >= eaten) lines.push({ t: `Your farms make enough food (${made.toFixed(1)} a day, ${eaten.toFixed(1)} eaten).`, tone: 'good' });
    else lines.push({ t: `Villagers eat ${eaten.toFixed(1)} food a day, farms make ${made.toFixed(1)}. Build about ${moreFarms} more Vegetable Farm${moreFarms === 1 ? '' : 's'} or Fishing Huts.`, tone: 'bad' });
    if (idle) lines.push({ t: `${idle} food building${idle === 1 ? ' is' : 's are'} not working fully: check roads and workers.`, tone: 'bad' });
    if (this.countActive('farm') && !this.countActive('windmill')) lines.push({ t: 'You have Wheat Farms but no Windmill. Wheat is not eaten as it is.', tone: 'bad' });
    if (this.season === 3) lines.push({ t: 'Vegetables grow slowly in winter, unless a Greenhouse is near. Fishing Huts and Cattle Farms keep working.', tone: 'info' });
    if (this.kitchenLog > 0) lines.push({ t: `The City Kitchens bought ${this.kitchenLog.toFixed(0)} food yesterday for ${Math.round(this.kitchenLog * KITCHEN_PRICE)} gold.`, tone: 'info' });
    if (this.diet) lines.push({ t: `Villagers enjoy a varied diet with meat: happiness +${DIET_JOY}.`, tone: 'good' });
    else if (this.rank >= 1 && !this.countActive('cattle')) lines.push({ t: `A Cattle Farm adds meat. A varied diet gives happiness +${DIET_JOY}.`, tone: 'info' });
    else if (this.countActive('cattle') && this.res.wheat < 1) lines.push({ t: 'Your cows have no wheat to eat. Build more Wheat Farms.', tone: 'bad' });
    else if (this.countActive('cattle')) { const m = this.meatPlan(); if (m.made < m.need) lines.push({ t: `For a varied diet (happiness +${DIET_JOY}) the village needs ${m.need.toFixed(1)} meat a day, and you make ${m.made.toFixed(1)}. Upgrade or add a Cattle Farm.`, tone: 'info' }); }
    const s = this.stats();
    if (s.popL[1] + s.popL[2] > 0) {
      const b = this.breadLog;
      if (b.made + 0.01 >= b.need) lines.push({ t: `Bread: bakeries make ${b.made.toFixed(1)} a day, Houses need ${b.need.toFixed(1)}. Plenty!`, tone: 'good' });
      else {
        const missing: string[] = [];
        if (!this.countActive('farm')) missing.push('a Wheat Farm');
        if (!this.countActive('windmill')) missing.push('a Windmill');
        if (!this.countActive('bakery')) missing.push('a Bakery');
        lines.push({ tone: 'bad', t: missing.length
          ? `Houses want bread. You still need ${missing.join(', ')} (wheat, then flour, then bread).`
          : `Houses need ${b.need.toFixed(1)} bread a day but bakeries make ${b.made.toFixed(1)}. Add a Bakery, and a Wheat Farm and Windmill to feed it.` });
      }
    }
    return { lines, moreFarms };
  }

  /** explain why the village is hungry, so the fix is obvious */
  hungerHint(foodMade: number, staffing: number): string {
    const eat = this.pop * this.appetite;
    if (staffing < 1 && this.countActive('veg') + this.countActive('fishing') > 0 && foodMade < eat)
      return 'The pantry is empty and there are not enough workers. Build more homes, or fewer workshops.';
    if (this.season === 3) return 'The pantry is empty, so the village waits for spring. Next year, save food in autumn and build Fishing Huts: they work all winter.';
    if (this.countActive('farm') > 0 && this.countActive('veg') + this.countActive('fishing') < 2)
      return 'The pantry is empty! Wheat is not food on its own. Build Vegetable Farms or Fishing Huts.';
    return `The pantry is empty! Villagers eat ${eat.toFixed(0)} food a day but you make ${foodMade.toFixed(0)}. Build Vegetable Farms or Fishing Huts.`;
  }

  checkRank() {
    // a big village that was far ahead goes up more than one step at a time
    for (let c = rankChecks(this); c && c.every((x) => x.ok); c = rankChecks(this)) { this.rank++; this.onRankUp(this.rank); }
  }

  /** everything that makes people happy or unhappy, in points */
  joyParts(): { label: string; n: number; icon: string }[] {
    const s = this.stats();
    const need = 4 + this.pop * 0.2;
    const parts: { label: string; n: number; icon: string }[] = [
      { label: 'Just living here', n: 35, icon: 'home' },
      { label: 'Nice places (wells, gardens, chapel...)', n: 52 * Math.min(1.25, s.joy / need), icon: 'flower' },
    ];
    const add = (on: boolean, label: string, n: number, icon: string) => { if (on) parts.push({ label, n, icon }); };
    add(this.diet, 'Meat and vegetables to eat', DIET_JOY, 'meat');
    add(this.hungry, 'Not enough food', -15, 'food');
    add(this.unpaid, 'Wages are not paid', -10, 'gold');
    add(this.hasLaw('feast'), 'Law: Feast Days', 15, 'mug');
    add(this.hasLaw('work'), 'Law: Hard Work', -15, 'workers');
    add(this.hasLaw('shares'), 'Law: Fair Shares', -10, 'food');
    add(this.hasLaw('lowtax'), 'Law: Low Taxes', 25, 'gold');
    add(this.hasBuff('joy'), 'Blessing: Joyful Hearts', 15, 'hat');
    add(this.hasBuff('festival'), 'Festival', 12, 'star');
    add(this.hasTreasure('musicbox'), 'Music Box', 6, 'music');
    add(this.hasTreasure('dragon'), 'A little dragon', 10, 'star');
    add(this.hasWonder('cathedral'), 'Great Cathedral', 20, 'crown');
    add(this.gift('smiles') > 0, 'Gift: Warm Smiles', 2 * this.gift('smiles'), 'happy');
    return parts;
  }

  updateHappiness() {
    const sum = this.joyParts().reduce((a, b) => a + b.n, 0);
    this.happiness = Math.round(Math.max(this.hasWonder('cathedral') ? 70 : 0, Math.min(100, sum)));
  }

  /** recompute thought bubbles */
  updateWants() {
    this.wants.clear();
    for (const b of this.buildings.values()) {
      const d = DEF.get(b.type)!;
      let want: string | null = null;
      if (d.needsRoad && !this.hasRoadAccess(b)) want = 'road';
      else if (this.isHome(b)) {
        const lv = this.level(b);
        if (lv >= 2 && !this.breadOk) want = 'bread';
        else if (lv >= 3 && !this.clothOk) want = 'cloth';
      } else if (d.consumes) {
        for (const k of Object.keys(d.consumes) as ResKey[]) if (this.res[k] < 0.5) { want = k; break; }
      }
      if (b.type === 'guild' && this.trip?.open) want = 'scroll';
      if (want) this.wants.set(b.id, want);
    }
  }

  changed() {
    this.updateWants();
    this.onChange();
  }

  update(dt: number) {
    if (this.speed > 0) {
      this.dayT += (dt * this.speed) / DAY_SECONDS;
      while (this.dayT >= 1) { this.dayT -= 1; this.dayTick(); }
    }
    this.updateVillagers(dt * this.speed);
  }

  // ------------------------------------------------------------ villagers
  private roadNeighbours(x: number, y: number): [number, number][] {
    const out: [number, number][] = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (this.isRoad(x + dx, y + dy)) out.push([x + dx, y + dy]);
    return out;
  }
  private roadsAround(b: Building): [number, number][] {
    const c: [number, number][] = [];
    for (let x = b.tx; x < b.tx + b.w; x++) { c.push([x, b.ty + b.d]); c.push([x, b.ty - 1]); }
    for (let y = b.ty; y < b.ty + b.d; y++) { c.push([b.tx - 1, y]); c.push([b.tx + b.w, y]); }
    return c.filter(([x, y]) => this.isRoad(x, y));
  }

  /** breadth-first search along roads; returns the tile path or null */
  findPath(from: [number, number][], to: [number, number][]): [number, number][] | null {
    if (!from.length || !to.length) return null;
    const goal = new Set(to.map(([x, y]) => this.idx(x, y)));
    const prev = new Int32Array(this.w * this.h).fill(-2);
    const q: number[] = [];
    for (const [x, y] of from) { const i = this.idx(x, y); prev[i] = -1; q.push(i); }
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi];
      if (goal.has(i)) {
        const path: [number, number][] = [];
        for (let k = i; k !== -1; k = prev[k]) path.push([k % this.w, Math.floor(k / this.w)]);
        return path.reverse();
      }
      const x = i % this.w, y = Math.floor(i / this.w);
      for (const [nx, ny] of this.roadNeighbours(x, y)) {
        const j = this.idx(nx, ny);
        if (prev[j] !== -2) continue;
        prev[j] = i;
        q.push(j);
      }
    }
    return null;
  }

  private spawnVillager() {
    const all = [...this.buildings.values()].filter((b) => this.isActive(b) && DEF.get(b.type)!.needsRoad);
    const homes = all.filter((b) => this.isHome(b));
    if (!homes.length) return;
    const home = homes[Math.floor(Math.random() * homes.length)];
    const places = all.filter((b) => b !== home);
    const goOut = Math.random() < 0.6;
    const other = places.length ? places[Math.floor(Math.random() * places.length)] : null;
    const [a, b] = goOut || !other ? [home, other] : [other, home];
    const start = this.roadsAround(a);
    if (!start.length) return;
    const path = b ? this.findPath(start, this.roadsAround(b)) : null;
    const s0 = path ? path[0] : start[Math.floor(Math.random() * start.length)];
    this.villagers.push({
      home: home.id, tx: s0[0], ty: s0[1], nx: path && path.length > 1 ? path[1][0] : s0[0], ny: path && path.length > 1 ? path[1][1] : s0[1], t: 0,
      path: path && path.length > 1 ? path : null, pi: 0,
      shirt: Math.floor(Math.random() * 8), hair: Math.floor(Math.random() * 4),
      speed: 0.9 + Math.random() * 0.5, idle: 0, lane: (Math.random() - 0.5) * 0.36, anim: 0, life: 15 + Math.random() * 30,
    });
  }

  updateVillagers(dt: number) {
    const target = Math.min(70, Math.ceil(this.pop * 0.6));
    if (this.villagers.length < target && Math.random() < 0.05) this.spawnVillager();
    if (this.villagers.length > target + 3) this.villagers.pop();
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
      if (v.path) {
        v.pi++;
        if (v.pi >= v.path.length - 1) { gone.add(v); continue; } // arrived and went inside
        [v.nx, v.ny] = v.path[v.pi + 1];
        continue;
      }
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
      v: 3, ledger: this.ledger, work: this.work, lastEnd: this.lastEnd, news: this.news, unread: this.unread, unreadBad: this.unreadBad, law: this.law, lawDay: this.lawDay, treasures: this.treasures, caravan: this.caravan, dice: this.dice, seed: this.seed, water: Array.from(this.water), road: Array.from(this.road), tree: Array.from(this.tree),
      rock: Array.from(this.rock), ground: Array.from(this.ground), plots: Array.from(this.plots),
      buildings: [...this.buildings.values()], nextId: this.nextId, res: this.res, pop: this.pop, rank: this.rank,
      happiness: this.happiness, day: this.day, dayT: this.dayT, speed: this.speed,
      foodLog: this.foodLog, breadLog: this.breadLog, diet: this.diet, sells: this.sells, moneyLog: this.moneyLog, unpaid: this.unpaid,
      buffs: this.buffs, visitor: this.visitor, nextEventDay: this.nextEventDay, festivalYear: this.festivalYear, goal: this.goal,
      asks: this.asks, asksDone: this.asksDone, askNext: this.askNext, gifts: this.gifts, planted: this.planted,
      finds: this.finds, knows: this.knows, stars: this.stars, trip: this.trip,
    });
  }

  static deserialize(json: string): World {
    const d = JSON.parse(json);
    const w = new World(d.seed);
    w.water.set(d.water); w.road.set(d.road); w.tree.set(d.tree); w.rock.set(d.rock); w.ground.set(d.ground); w.plots.set(d.plots);
    for (const b of d.buildings as Building[]) {
      if (!DEF.get(b.type)) continue;
      if (!b.level) b.level = 1;
      if (b.path !== undefined && !PATHS[b.type]?.[b.path]) b.path = undefined;
      // never trust a level the building can not have
      if (PATHS[b.type]) b.level = Math.min(b.level, b.path === undefined ? firstPathLevel(b.type) - 1 : MAX_LEVEL);
      // Grand Halls from before the hall had stages are City Halls
      if (b.type === 'grandhall' && d.v < 3) b.level = 3;
      w.buildings.set(b.id, b);
      for (let y = b.ty; y < b.ty + b.d; y++) for (let x = b.tx; x < b.tx + b.w; x++) w.bld[w.idx(x, y)] = b.id;
    }
    w.nextId = d.nextId; w.res = { ...emptyRes(), ...d.res }; w.pop = d.pop; w.happiness = d.happiness; w.day = d.day; w.dayT = d.dayT; w.speed = d.speed ?? 1;
    // version 1 saves: farms made food directly; give them a matching rank
    if (d.v === 1) for (const r of [1, 2, 3]) { if (w.pop >= RANKS[r].pop) w.rank = r; }
    else w.rank = d.rank ?? 0;
    w.foodLog = d.foodLog ?? w.foodLog; w.breadLog = d.breadLog ?? w.breadLog; w.diet = d.diet ?? false; w.sells = d.sells ?? w.sells; w.moneyLog = d.moneyLog ?? w.moneyLog; w.unpaid = d.unpaid ?? false;
    w.ledger = d.ledger ?? []; w.work = d.work ?? {}; w.lastEnd = d.lastEnd ?? null; w.news = d.news ?? []; w.unread = d.unread ?? 0; w.unreadBad = d.unreadBad ?? false;
    w.law = d.law ?? null; w.lawDay = d.lawDay ?? -99; w.treasures = d.treasures ?? []; w.caravan = d.caravan ?? null; w.dice = d.dice ?? w.dice;
    w.buffs = d.buffs ?? [];
    w.visitor = d.visitor ?? null;
    w.nextEventDay = d.nextEventDay ?? w.day + 4;
    w.festivalYear = d.festivalYear ?? 0;
    // older saves skip the getting-started goals if the village is already going
    w.goal = d.goal ?? (w.buildings.size > 6 ? 99 : 0);
    w.asks = d.asks ?? []; w.asksDone = d.asksDone ?? 0; w.askNext = d.askNext ?? -1; w.gifts = d.gifts ?? {}; w.planted = d.planted ?? 0;
    w.finds = d.finds ?? []; w.knows = d.knows ?? []; w.stars = d.stars ?? 0; w.trip = d.trip ?? null;
    w.updateWants();
    w.markDirty(0, 0, w.w - 1, w.h - 1);
    return w;
  }
}
