// Game controller: ties together world, renderer, input, HUD and screens.
import { RANKS, type BuildingDef, type Category } from './world/defs';
import { World, type Building } from './world/world';
import type { Friend } from './world/friends';
import { DEF } from './world/defs';
import { Renderer } from './render/renderer';
import { Hud } from './ui/hud';
import { Screens } from './ui/screens';
import { attachInput } from './ui/input';
import { uiHooks, keepFitted } from './ui/dom';
import { audio } from './audio/audio';
import { store } from './store';
import { update, watchForUpdates } from './update';
import { GOALS } from './world/goals';
import { RES_KEYS, RES_NAMES } from './world/defs';

export type Mode = { kind: 'normal' } | { kind: 'place'; def: BuildingDef } | { kind: 'paint'; def: BuildingDef }
  /** the building shelf is open: nothing is chosen, or something that can not be placed now */
  | { kind: 'choose'; look?: BuildingDef }
  /** moving buildings: first pick one up, then put it down */
  | { kind: 'move'; b?: Building };

export class Game {
  world: World;
  renderer: Renderer;
  hud: Hud;
  screens: Screens;
  mode: Mode = { kind: 'normal' };
  ghostTx = 0;
  ghostTy = 0;
  ghostOk = false;
  /** the good neighbours of the spot the building is over */
  ghostFriends: Friend[] = [];
  private lastPaint: [number, number] | null = null;
  /** tiles marked with a tool, waiting for the tick (insertion order is kept) */
  plan = new Map<number, [number, number]>();
  /** a drag that started on a planned tile removes tiles instead of adding them */
  private planErase = false;
  /** see-through buildings outside build modes (eye button) */
  xray = false;
  private last = performance.now();
  private running = false; // simulation runs only after the title screen
  /** which of the five places this village is kept in (0 = none yet) */
  slot = 0;
  /** the last save did not work */
  saveBad = false;
  private lastSavedDay = -1;

  constructor(private canvas: HTMLCanvasElement) {
    store.start();
    const last = store.last();
    let w = last ? store.load(last) : null;
    if (w) this.slot = last;
    else { w = new World(); w.generate(); }
    this.world = w;
    this.hookWorld();
    this.renderer = new Renderer(canvas, w);
    this.hud = new Hud(this);
    this.screens = new Screens(this);
    keepFitted(this.hud.root);
    keepFitted(this.screens.root);
    this.renderer.resize();
    this.renderer.centerOnTile(24, 24);
    attachInput(canvas, this.inputHandlers());
    uiHooks.click = () => audio.play('click');
    window.addEventListener('resize', () => this.hud.resized());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(true); });
    window.addEventListener('pagehide', () => this.save());
    this.screens.title();
    // on the start page nothing can be lost, so just take the new version; while playing, tell and wait
    watchForUpdates(() => {
      if (this.running || this.screens.current !== 'title' || !update(false)) {
        if (this.running) this.world.say('A new version of the game is ready. Open the Menu to get it.', 'good');
        else if (this.screens.current === 'title') this.screens.title();
      }
    });
    requestAnimationFrame(this.frame);
  }

  private hookWorld() {
    const w = this.world;
    w.onMessage = (m) => this.hud?.toast(m);
    w.onPlotUnlocked = (px, py) => { this.renderer.plotCleared(px, py); audio.play('clear'); };
    w.onRankUp = (r) => { this.save(); audio.play('rank'); this.screens.queueRankUp(r); };
    let rang = 0; // forty upgrades at once still make one sound
    w.onUpgrade = (b) => { this.renderer.puff(b.tx, b.ty); if (performance.now() - rang > 100) { rang = performance.now(); audio.play('upgrade'); } };
    w.onWonder = (b) => { this.save(); audio.play('rank'); this.screens.queueWonder(b); };
    w.onFind = (id) => { this.save(); audio.play('rank'); this.screens.queueFind(id); };
    w.onSeason = (s) => { audio.setSeason(s); audio.play('season'); };
    w.onEvent = (k) => audio.play(k === 'wizard' ? 'magic' : k === 'caravan' ? 'coin' : k === 'lost' ? 'error' : 'bell');
    w.onChange = () => {
      if (this.carried) this.refreshGhost();
      this.checkGoals();
      if (w.day !== this.lastSavedDay && this.running) { this.lastSavedDay = w.day; this.save(); }
    };
  }

  /** start a new village in an empty place */
  newGame(slot = 1, name = store.freshName()) {
    const w = new World();
    w.generate();
    this.enter(w, slot);
    store.write(slot, w.serialize(), { name });
    this.save();
    this.hud.toast(`Welcome to ${name}! Tap Build to begin.`);
  }

  /** play the village in another place; false when it can't be opened */
  openSlot(slot: number): boolean {
    if (slot === this.slot) { this.resume(); return true; }
    const w = store.load(slot);
    if (!w) return false;
    this.enter(w, slot);
    store.setLast(slot);
    this.hud.toast(`Welcome back to ${store.name(slot)}!`);
    return true;
  }

  /** the village on the map was deleted: show another one behind the title */
  leave() {
    this.running = false;
    this.slot = store.last();
    let w = this.slot ? store.load(this.slot) : null;
    if (!w) { this.slot = 0; w = new World(); w.generate(); }
    else store.setLast(this.slot);
    this.show(w);
  }

  private show(w: World) {
    this.world = w;
    this.hookWorld();
    this.renderer.setWorld(this.world);
    this.renderer.centerOnTile(24, 24);
    this.mode = { kind: 'normal' };
    this.plan.clear();
    this.syncView();
    this.lastSavedDay = w.day;
    this.screens.forget();
  }

  private enter(w: World, slot: number) {
    this.slot = slot;
    this.show(w);
    this.resume();
    audio.setSeason(w.season);
  }

  checkGoals() {
    const w = this.world;
    while (this.running && w.goal < GOALS.length && GOALS[w.goal].check(w)) {
      const g = GOALS[w.goal];
      w.gain(g.reward);
      w.goal++;
      const gift = RES_KEYS.filter((k) => g.reward[k]).map((k) => `+${g.reward[k]} ${RES_NAMES[k].toLowerCase()}`).join(', ');
      w.say(`Goal complete: ${g.text}! ${gift}`, 'good');
      audio.play('goal');
    }
  }

  /** go full screen and lock to landscape where the browser allows it (Android); iOS ignores this */
  goFullscreen() {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    const lock = () => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {});
    try {
      if (document.fullscreenElement) { lock(); return; }
      if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(() => {});
      else el.webkitRequestFullscreen?.();
    } catch { /* not supported */ }
  }

  private startAudio() {
    audio.season = this.world.season;
    audio.unlock();
  }

  resume() {
    this.startAudio();
    if (matchMedia('(pointer: coarse)').matches) this.goFullscreen();
    this.running = true;
    this.hud.renderBar(true);
  }

  /** returns whether the device really kept it */
  save(picture = false): boolean {
    if (!this.running || !this.slot) return false;
    const ok = store.write(this.slot, this.world.serialize(), picture ? { pic: this.renderer.snapshot() } : {});
    if (!ok && !this.saveBad) this.world.say('Your phone could not save the village. Open Menu, then My villages, and keep a backup file.', 'bad');
    this.saveBad = !ok;
    return ok;
  }
  get playing() { return this.running; }

  cycleSpeed() {
    const w = this.world;
    w.speed = w.speed === 1 ? 2 : w.speed === 2 ? 0 : 1;
    this.hud.renderBar(true);
  }

  // ---------------------------------------------------------------- modes
  /** the shelf at the bottom of the map: which group is open, and whether it is slid down */
  shelfTab: Category = 'homes';
  shelfDown = false;
  openShelf(tab?: Category) { if (tab) this.shelfTab = tab; this.shelfDown = false; this.setMode({ kind: 'choose' }); }
  /** why this can not be placed at all right now, wherever you put it */
  whyNot(def: BuildingDef): string | null {
    const w = this.world;
    if (this.screens.isLocked(def)) return def.find ? `Waits in ${this.screens.lockWord(def).replace('The ', 'the ')}` : `Unlocks when you become a ${RANKS[def.rank].name}`;
    return def.unique && w.count(def.id) ? 'You have it already, and one is enough' : null;
  }
  /** take something from the shelf, whatever was in the hand before */
  pick(def: BuildingDef) {
    this.shelfTab = def.category;
    if (this.whyNot(def)) this.setMode({ kind: 'choose', look: def });
    else this.setMode(def.tool === 'move' ? { kind: 'move' } : def.tool ? { kind: 'paint', def } : { kind: 'place', def });
  }

  setMode(m: Mode) {
    // another building goes where the last one was, so nothing jumps
    const held = this.mode.kind === 'place' && this.renderer?.ghost ? [this.ghostTx, this.ghostTy] : null;
    this.mode = m;
    this.plan.clear();
    this.renderer.ghost = null;
    this.renderer.highlight = null;
    this.syncView();
    if (m.kind === 'move' && m.b) { this.ghostTx = m.b.tx; this.ghostTy = m.b.ty; this.refreshGhost(); }
    if (m.kind === 'place') {
      const [mx, my] = this.freeMiddle();
      const [tx, ty] = held ?? this.renderer.screenToTile(mx, my);
      const [gx, gy] = this.findSpot(m.def, held ? tx : tx - Math.floor((m.def.w - 1) / 2), held ? ty : ty - Math.floor((m.def.d - 1) / 2));
      this.ghostTx = gx;
      this.ghostTy = gy;
      this.refreshGhost();
      this.showGhost();
    }
    this.hud.renderBar(true);
  }

  /** the middle of the map that the shelf leaves free, in canvas pixels */
  private freeMiddle(): [number, number] { const c = this.canvas; return [c.width / 2, ((c.height / (window.devicePixelRatio || 1) - this.hud.shelfHeight()) / 2 + 18) * (window.devicePixelRatio || 1)]; }
  /** move the map a little when the building would be behind the shelf or off the screen */
  private showGhost() {
    const def = this.carried, r = this.renderer, dpr = window.devicePixelRatio || 1;
    if (!def) return;
    const [ax, ay] = r.ground.tileToPx(this.ghostTx + def.w / 2, this.ghostTy + def.d / 2), [sx, sy] = r.artToScreen(ax, ay), c = this.canvas;
    const x0 = 110 * dpr, x1 = c.width - 110 * dpr, y0 = 100 * dpr, y1 = Math.max(y0 + 1, c.height - (this.hud.shelfHeight() + 30) * dpr);
    r.panBy(sx < x0 ? x0 - sx : sx > x1 ? x1 - sx : 0, sy < y0 ? y0 - sy : sy > y1 ? y1 - sy : 0);
  }

  /** the best free spot near (tx,ty): close by, and beside a road when the building needs one */
  private findSpot(def: BuildingDef, tx: number, ty: number): [number, number] {
    const w = this.world;
    const free = (x: number, y: number) => {
      for (let j = y; j < y + def.d; j++) for (let i = x; i < x + def.w; i++) {
        if (!w.inside(i, j) || !w.unlocked(i, j)) return false;
        const k = w.idx(i, j);
        // trees and rocks are only for looks: they make room by themselves
        if (w.water[k] || w.road[k] || w.bld[k]) return false;
      }
      return !def.nearWater || w.touchesWater(x, y, def.w, def.d);
    };
    const road = (x: number, y: number) => {
      for (let i = x; i < x + def.w; i++) if (w.isRoad(i, y - 1) || w.isRoad(i, y + def.d)) return true;
      for (let j = y; j < y + def.d; j++) if (w.isRoad(x - 1, j) || w.isRoad(x + def.w, j)) return true;
      return false;
    };
    let best: [number, number] = [tx, ty], score = Infinity;
    for (let r = 0; r < 14 && r < score; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(tx + dx, ty + dy)) continue;
          const s = r + (Math.abs(dx) + Math.abs(dy)) * 0.01 + (def.needsRoad && !road(tx + dx, ty + dy) ? 7 : 0);
          if (s < score) { score = s; best = [tx + dx, ty + dy]; }
        }
    return best;
  }

  /** the building on the player's finger, new or picked up */
  get carried(): BuildingDef | null { const m = this.mode; return m.kind === 'place' ? m.def : m.kind === 'move' && m.b ? DEF.get(m.b.type)! : null; }
  /** why it can not stand here, in words that say what is missing */
  ghostProblem(): string | null {
    const def = this.carried;
    if (!def || this.ghostOk) return null;
    const p = this.spotProblem(def);
    return p === 'Not enough resources' ? this.world.missing(this.world.price(def.cost)) : p;
  }
  private spotProblem(def: BuildingDef): string | null {
    const m = this.mode;
    return m.kind === 'move' ? this.world.spotProblem(def, this.ghostTx, this.ghostTy, m.b!.id) : this.world.placeProblem(def, this.ghostTx, this.ghostTy);
  }

  refreshGhost() {
    const def = this.carried;
    if (!def) return;
    const b = this.mode.kind === 'move' ? this.mode.b : undefined;
    // it was demolished while it was in the air
    if (b && this.world.buildings.get(b.id) !== b) { this.setMode({ kind: 'move' }); return; }
    this.ghostOk = this.spotProblem(def) === null;
    const near = this.world.friendsAt(def.id, this.ghostTx, this.ghostTy, def.w, def.d, b?.id, true);
    this.ghostFriends = near.friends;
    this.renderer.ghost = { def, tx: this.ghostTx, ty: this.ghostTy, ok: this.ghostOk, b, friends: near.ids };
    this.hud.renderBar();
  }

  confirmPlace() {
    const def = this.carried;
    if (!def) return;
    const p = this.spotProblem(def);
    if (p) { this.hud.toast(this.ghostProblem() ?? p); audio.play('error'); return; }
    if (this.mode.kind === 'move') {
      const b = this.mode.b!;
      this.world.moveTo(b.id, this.ghostTx, this.ghostTy);
      audio.play('place');
      this.renderer.puff(b.tx + (b.w - 1) / 2, b.ty + (b.d - 1) / 2);
      if (def.needsRoad && !this.world.hasRoadAccess(b)) this.hud.toast(`${this.world.nameOf(b)} moved! Connect it with a road.`);
      this.setMode({ kind: 'move' });
      return;
    }
    const b = this.world.place(def, this.ghostTx, this.ghostTy);
    if (b) {
      audio.play('place');
      this.renderer.puff(b.tx + (b.w - 1) / 2, b.ty + (b.d - 1) / 2);
      if (def.needsRoad && !this.world.hasRoadAccess(b)) this.hud.toast(`${def.name} built! Connect it with a road.`);
      // one is enough: back to choosing. Otherwise the next one is ready beside it
      if (this.whyNot(def)) { this.hud.toast(`${def.name} built!`); this.setMode({ kind: 'choose' }); return; }
      [this.ghostTx, this.ghostTy] = this.findSpot(def, this.ghostTx, this.ghostTy);
      this.showGhost();
    }
    this.refreshGhost();
  }

  /** tell the renderer what to show for the current mode */
  syncView() {
    const r = this.renderer, m = this.mode;
    r.buildView = m.kind !== 'normal';
    r.xray = this.xray || m.kind !== 'normal';
    r.plan = m.kind === 'paint' ? { tool: m.def.tool!, tiles: [...this.plan.values()] } : null;
  }

  toggleXray() {
    this.xray = !this.xray;
    this.syncView();
    this.hud.renderBar(true);
  }

  /** can this tile be marked with the current tool? (cost is checked when confirming) */
  private markable(tx: number, ty: number): string | null {
    if (this.mode.kind !== 'paint') return 'no tool';
    const w = this.world, tool = this.mode.def.tool;
    if (!w.inside(tx, ty) || !w.unlocked(tx, ty)) return 'Clear the forest here first';
    const i = w.idx(tx, ty);
    if (tool === 'road') {
      if (w.road[i]) return 'There is already a road here';
      if (w.bld[i]) return 'Something is already here';
      return null;
    }
    if (tool === 'bulldoze') return w.road[i] || w.tree[i] >= 0 || w.rock[i] >= 0 ? null : 'Nothing to clear here';
    if (w.water[i] || w.road[i] || w.bld[i] || w.tree[i] >= 0 || w.rock[i] >= 0) return 'No room for a tree here';
    return null;
  }

  private paintAt(tx: number, ty: number, mode: 'add' | 'remove' | 'toggle') {
    if (this.mode.kind !== 'paint' || !this.world.inside(tx, ty)) return;
    const k = this.world.idx(tx, ty);
    const has = this.plan.has(k);
    if (has && (mode === 'remove' || mode === 'toggle')) { this.plan.delete(k); audio.play('click'); }
    else if (!has && mode !== 'remove') {
      const p = this.markable(tx, ty);
      if (p) { if (mode === 'toggle') { this.hud.toast(p); audio.play('error'); } }
      else { this.plan.set(k, [tx, ty]); audio.play('road'); }
    }
    this.syncView();
    this.hud.renderBar(true);
  }

  planCost(): Partial<Record<'gold' | 'wood', number>> {
    if (this.mode.kind !== 'paint') return {};
    const tool = this.mode.def.tool;
    let gold = 0, wood = 0;
    for (const [tx, ty] of this.plan.values()) {
      if (tool === 'road') { const c = this.world.roadCost(tx, ty); gold += c.gold ?? 0; wood += c.wood ?? 0; }
      else if (tool === 'tree') gold += this.mode.def.cost.gold ?? 0;
    }
    return { gold, wood };
  }

  /** build / clear / plant everything that was marked */
  confirmPlan() {
    if (this.mode.kind !== 'paint') return;
    const w = this.world, tool = this.mode.def.tool;
    let done = 0, short = false;
    for (const [tx, ty] of this.plan.values()) {
      if (tool === 'road') {
        const p = w.buildRoad(tx, ty);
        if (!p) done++; else if (p.startsWith('Not enough')) { short = true; break; }
      } else if (tool === 'bulldoze') {
        if (w.bulldoze(tx, ty)) { done++; this.renderer.puff(tx, ty); }
      } else {
        const p = w.plantTree(tx, ty);
        if (!p) { done++; this.renderer.puff(tx, ty); } else if (p.startsWith('Not enough')) { short = true; break; }
      }
    }
    const what = tool === 'road' ? 'road' : tool === 'bulldoze' ? 'tile' : 'tree';
    const verb = tool === 'road' ? 'Built' : tool === 'bulldoze' ? 'Cleared' : 'Planted';
    if (done) audio.play(tool === 'bulldoze' ? 'dig' : 'place');
    this.hud.toast(short ? `${verb} ${done} ${what}${done === 1 ? '' : 's'}, then ran out of gold.` : `${verb} ${done} ${what}${done === 1 ? '' : 's'}.`);
    this.plan.clear();
    this.syncView();
    this.hud.renderBar(true);
  }

  /** the cross: put a picked-up building back, or leave the tool */
  cancelMove() { this.setMode(this.mode.kind === 'move' && this.mode.b ? { kind: 'move' } : { kind: 'normal' }); }

  cancelPlan() {
    if (this.plan.size) { this.plan.clear(); this.syncView(); this.hud.renderBar(true); }
    else this.setMode({ kind: 'normal' });
  }
  /** the cross on the shelf: first put back what is in the hand, then stop building */
  stopBuilding() {
    if (this.mode.kind === 'move') this.cancelMove(); else if (this.mode.kind === 'paint') this.cancelPlan(); else this.setMode({ kind: 'normal' });
  }

  /** paint every tile on the line between the last painted tile and this one */
  private paintLine(tx: number, ty: number) {
    const mode = this.planErase ? 'remove' : 'add';
    const [x0, y0] = this.lastPaint ?? [tx, ty];
    const n = Math.max(Math.abs(tx - x0), Math.abs(ty - y0));
    let px = x0, py = y0;
    for (let i = 1; i <= n; i++) {
      const x = Math.round(x0 + ((tx - x0) * i) / n), y = Math.round(y0 + ((ty - y0) * i) / n);
      // keep roads 4-connected: step in x first, then y
      if (x !== px && y !== py) this.paintAt(x, py, mode);
      this.paintAt(x, y, mode);
      px = x; py = y;
    }
    if (!this.lastPaint) this.paintAt(tx, ty, mode);
    this.lastPaint = [tx, ty];
  }

  // ---------------------------------------------------------------- input
  private inputHandlers() {
    const r = () => this.renderer;
    return {
      tap: (x: number, y: number) => {
        if (this.screens.current) return;
        const m = this.mode;
        const def = this.carried;
        if (def) {
          const [tx, ty] = r().screenToTile(x, y);
          this.ghostTx = tx - Math.floor((def.w - 1) / 2);
          this.ghostTy = ty - Math.floor((def.d - 1) / 2);
          this.refreshGhost();
          return;
        }
        if (m.kind === 'paint') {
          const [tx, ty] = r().screenToTile(x, y);
          this.lastPaint = null;
          this.paintAt(tx, ty, 'toggle');
          return;
        }
        const hit = r().hitTest(x, y);
        if (m.kind === 'move') {
          // buildings are see-through here, so the ground under the finger counts first
          const [tx, ty] = r().screenToTile(x, y);
          const b = this.world.buildings.get((this.world.inside(tx, ty) ? this.world.bld[this.world.idx(tx, ty)] : 0) || (hit.kind === 'building' ? hit.id : 0));
          if (b) { audio.play('click'); this.setMode({ kind: 'move', b }); }
          return;
        }
        if (hit.kind === 'visitor') { audio.play('click'); this.screens.visitor(); }
        else if (hit.kind === 'sign') { audio.play('click'); this.screens.plot(hit.px, hit.py); }
        else if (hit.kind === 'building') { audio.play('click'); this.screens.building(hit.id); }
        else if (hit.kind === 'tile') {
          const w = this.world;
          if (w.inside(hit.tx, hit.ty) && !w.unlocked(hit.tx, hit.ty)) {
            const [px, py] = w.plotOf(hit.tx, hit.ty);
            if (w.plotIsBuyable(px, py)) this.screens.plot(px, py);
            else this.hud.toast('Clear the land closer to your village first.');
          }
        }
      },
      dragStart: (x: number, y: number) => {
        const m = this.mode;
        if (m.kind === 'paint') {
          this.lastPaint = null;
          const [tx, ty] = r().screenToTile(x, y);
          this.planErase = this.world.inside(tx, ty) && this.plan.has(this.world.idx(tx, ty));
          return 'paint' as const;
        }
        const def = this.carried;
        if (def) {
          const [tx, ty] = r().screenToTile(x, y);
          if (tx >= this.ghostTx - 1 && tx <= this.ghostTx + def.w && ty >= this.ghostTy - 1 && ty <= this.ghostTy + def.d) return 'ghost' as const;
        }
        return 'pan' as const;
      },
      drag: (x: number, y: number, dx: number, dy: number, mode: 'pan' | 'paint' | 'ghost') => {
        if (mode === 'pan') r().panBy(dx, dy);
        else if (mode === 'paint') { const [tx, ty] = r().screenToTile(x, y); this.paintLine(tx, ty); }
        else if (mode === 'ghost' && this.carried) {
          const def = this.carried;
          const [tx, ty] = r().screenToTile(x, y);
          const gx = tx - Math.floor((def.w - 1) / 2), gy = ty - Math.floor((def.d - 1) / 2);
          if (gx !== this.ghostTx || gy !== this.ghostTy) { this.ghostTx = gx; this.ghostTy = gy; this.refreshGhost(); }
        }
      },
      dragEnd: () => { this.lastPaint = null; this.renderer.highlight = null; },
      pinch: (factor: number, cx: number, cy: number, pdx: number, pdy: number) => {
        r().panBy(pdx, pdy);
        const base = this.pinchBase ?? r().zoom;
        this.pinchBase = base;
        const z = Math.round(base * factor);
        if (z !== r().zoom) r().zoomAt(z, cx, cy);
      },
      pinchEnd: () => { this.pinchBase = null; },
      wheel: (dir: number, x: number, y: number) => r().zoomAt(r().zoom - dir, x, y),
    };
  }
  private pinchBase: number | null = null;

  // ---------------------------------------------------------------- loop
  private frame = (now: number) => {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.running && !this.screens.current) this.world.update(dt);
    else if (!this.running) {
      // gentle drift behind the title screen
      this.renderer.camX += Math.sin(now / 9000) * dt * 6;
    }
    try {
      // full-screen pages cover the map, so there is nothing to draw behind them
      if (!this.screens.current || this.screens.current === 'title') this.renderer.draw(dt);
      if (!this.screens.current || this.screens.current === 'title') this.hud.update();
    } catch (e) {
      console.error(e);
    }
    requestAnimationFrame(this.frame);
  };
}
