// Game controller: ties together world, renderer, input, HUD and screens.
import { type BuildingDef } from './world/defs';
import { World } from './world/world';
import { Renderer } from './render/renderer';
import { Hud } from './ui/hud';
import { Screens } from './ui/screens';
import { attachInput } from './ui/input';
import { uiHooks } from './ui/dom';
import { audio } from './audio/audio';
import { GOALS } from './world/goals';
import { RES_KEYS, RES_NAMES } from './world/defs';

export type Mode = { kind: 'normal' } | { kind: 'place'; def: BuildingDef } | { kind: 'paint'; def: BuildingDef };
const SAVE_KEY = 'hearthwood-save-v1';

export class Game {
  world: World;
  renderer: Renderer;
  hud: Hud;
  screens: Screens;
  mode: Mode = { kind: 'normal' };
  ghostTx = 0;
  ghostTy = 0;
  ghostOk = false;
  private lastPaint: [number, number] | null = null;
  private last = performance.now();
  private running = false; // simulation runs only after the title screen
  private saveTimer = 0;
  private lastSavedDay = -1;

  constructor(private canvas: HTMLCanvasElement) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(SAVE_KEY); } catch { /* storage unavailable: play without saving */ }
    let w: World | null = null;
    if (saved) { try { w = World.deserialize(saved); } catch { w = null; } }
    if (!w) { w = new World(); w.generate(); }
    this.world = w;
    this.hookWorld();
    this.renderer = new Renderer(canvas, w);
    this.hud = new Hud(this);
    this.screens = new Screens(this);
    this.renderer.resize();
    this.renderer.centerOnTile(24, 24);
    attachInput(canvas, this.inputHandlers());
    uiHooks.click = () => audio.play('click');
    window.addEventListener('resize', () => this.hud.renderBar(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.running) this.save(); });
    this.screens.title(!!saved && !!w);
    requestAnimationFrame(this.frame);
  }

  private hookWorld() {
    const w = this.world;
    w.onMessage = (m) => this.hud?.toast(m);
    w.onPlotUnlocked = (px, py) => { this.renderer.plotCleared(px, py); audio.play('clear'); };
    w.onRankUp = (r) => { this.save(); audio.play('rank'); this.screens.queueRankUp(r); };
    w.onUpgrade = (b) => { this.renderer.puff(b.tx, b.ty); audio.play('upgrade'); };
    w.onSeason = (s) => { audio.setSeason(s); audio.play('season'); };
    w.onEvent = (k) => audio.play(k === 'wizard' ? 'magic' : 'bell');
    w.onChange = () => {
      if (this.mode.kind === 'place') this.refreshGhost();
      this.checkGoals();
      if (w.day !== this.lastSavedDay && this.running) { this.lastSavedDay = w.day; this.save(); }
    };
  }

  newGame() {
    this.world = new World();
    this.world.generate();
    this.hookWorld();
    this.renderer.setWorld(this.world);
    this.renderer.centerOnTile(24, 24);
    this.mode = { kind: 'normal' };
    this.running = true;
    this.startAudio();
    audio.setSeason(this.world.season);
    if (matchMedia('(pointer: coarse)').matches) this.goFullscreen();
    this.save();
    this.hud.renderBar(true);
    this.hud.toast('Welcome to Hearthwood! Tap Build to begin.');
  }

  checkGoals() {
    const w = this.world;
    while (this.running && w.goal < GOALS.length && GOALS[w.goal].check(w)) {
      const g = GOALS[w.goal];
      w.gain(g.reward);
      w.goal++;
      const gift = RES_KEYS.filter((k) => g.reward[k]).map((k) => `+${g.reward[k]} ${RES_NAMES[k].toLowerCase()}`).join(', ');
      this.hud?.toast(`Goal complete: ${g.text}! ${gift}`);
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

  save() {
    try { localStorage.setItem(SAVE_KEY, this.world.serialize()); } catch { /* storage full or disabled */ }
  }

  cycleSpeed() {
    const w = this.world;
    w.speed = w.speed === 1 ? 2 : w.speed === 2 ? 0 : 1;
    this.hud.toast(w.speed === 0 ? 'Paused' : w.speed === 1 ? 'Normal speed' : 'Double speed');
    this.hud.renderBar(true);
  }

  // ---------------------------------------------------------------- modes
  setMode(m: Mode) {
    this.mode = m;
    this.renderer.ghost = null;
    this.renderer.highlight = null;
    if (m.kind === 'place') {
      const c = this.canvas;
      const [tx, ty] = this.renderer.screenToTile(c.width / 2, c.height / 2);
      const [gx, gy] = this.findSpot(m.def, tx - Math.floor((m.def.w - 1) / 2), ty - Math.floor((m.def.d - 1) / 2));
      this.ghostTx = gx;
      this.ghostTy = gy;
      this.refreshGhost();
    }
    this.hud.renderBar(true);
  }

  /** nearest free spot to (tx,ty), searching outwards in rings */
  private findSpot(def: BuildingDef, tx: number, ty: number): [number, number] {
    const w = this.world;
    const free = (x: number, y: number) => {
      for (let j = y; j < y + def.d; j++) for (let i = x; i < x + def.w; i++) {
        if (!w.inside(i, j) || !w.unlocked(i, j)) return false;
        const k = w.idx(i, j);
        if (w.water[k] || w.road[k] || w.bld[k] || w.tree[k] >= 0 || w.rock[k] >= 0) return false;
      }
      return !def.nearWater || w.touchesWater(x, y, def.w, def.d);
    };
    for (let r = 0; r < 14; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === r && free(tx + dx, ty + dy)) return [tx + dx, ty + dy];
    return [tx, ty];
  }

  refreshGhost() {
    if (this.mode.kind !== 'place') return;
    const def = this.mode.def;
    this.ghostOk = this.world.placeProblem(def, this.ghostTx, this.ghostTy) === null;
    this.renderer.ghost = { def, tx: this.ghostTx, ty: this.ghostTy, ok: this.ghostOk };
    this.hud.renderBar();
  }

  confirmPlace() {
    if (this.mode.kind !== 'place') return;
    const def = this.mode.def;
    const p = this.world.placeProblem(def, this.ghostTx, this.ghostTy);
    if (p) { this.hud.toast(p); audio.play('error'); return; }
    const b = this.world.place(def, this.ghostTx, this.ghostTy);
    if (b) {
      audio.play('place');
      this.renderer.puff(b.tx + (b.w - 1) / 2, b.ty + (b.d - 1) / 2);
      if (def.needsRoad && !this.world.hasRoadAccess(b)) this.hud.toast(`${def.name} built! Connect it with a road.`);
    }
    this.refreshGhost();
  }

  private paintAt(tx: number, ty: number) {
    if (this.mode.kind !== 'paint') return;
    const w = this.world, tool = this.mode.def.tool;
    if (tool === 'road') {
      const p = w.buildRoad(tx, ty);
      if (p && p !== 'already') this.hud.toast(p);
      if (!p) audio.play('road');
      this.renderer.highlight = { tx, ty, ok: !p || p === 'already' };
    } else if (tool === 'bulldoze') {
      if (w.bulldoze(tx, ty)) { this.renderer.puff(tx, ty); audio.play('dig'); }
      this.renderer.highlight = { tx, ty, ok: true };
    } else if (tool === 'tree') {
      const p = w.plantTree(tx, ty);
      if (p) this.hud.toast(p); else { this.renderer.puff(tx, ty); audio.play('place'); }
      this.renderer.highlight = { tx, ty, ok: !p };
    }
  }

  /** paint every tile on the line between the last painted tile and this one */
  private paintLine(tx: number, ty: number) {
    const [x0, y0] = this.lastPaint ?? [tx, ty];
    const n = Math.max(Math.abs(tx - x0), Math.abs(ty - y0));
    let px = x0, py = y0;
    for (let i = 1; i <= n; i++) {
      const x = Math.round(x0 + ((tx - x0) * i) / n), y = Math.round(y0 + ((ty - y0) * i) / n);
      // keep roads 4-connected: step in x first, then y
      if (x !== px && y !== py) this.paintAt(x, py);
      this.paintAt(x, y);
      px = x; py = y;
    }
    if (!this.lastPaint) this.paintAt(tx, ty);
    this.lastPaint = [tx, ty];
  }

  // ---------------------------------------------------------------- input
  private inputHandlers() {
    const r = () => this.renderer;
    return {
      tap: (x: number, y: number) => {
        if (this.screens.current) return;
        const m = this.mode;
        if (m.kind === 'place') {
          const [tx, ty] = r().screenToTile(x, y);
          this.ghostTx = tx - Math.floor((m.def.w - 1) / 2);
          this.ghostTy = ty - Math.floor((m.def.d - 1) / 2);
          this.refreshGhost();
          return;
        }
        if (m.kind === 'paint') {
          const [tx, ty] = r().screenToTile(x, y);
          this.lastPaint = null;
          this.paintAt(tx, ty);
          return;
        }
        const hit = r().hitTest(x, y);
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
        if (m.kind === 'paint') { this.lastPaint = null; return 'paint' as const; }
        if (m.kind === 'place') {
          const [tx, ty] = r().screenToTile(x, y);
          if (tx >= this.ghostTx - 1 && tx <= this.ghostTx + m.def.w && ty >= this.ghostTy - 1 && ty <= this.ghostTy + m.def.d) return 'ghost' as const;
        }
        return 'pan' as const;
      },
      drag: (x: number, y: number, dx: number, dy: number, mode: 'pan' | 'paint' | 'ghost') => {
        if (mode === 'pan') r().panBy(dx, dy);
        else if (mode === 'paint') { const [tx, ty] = r().screenToTile(x, y); this.paintLine(tx, ty); }
        else if (mode === 'ghost' && this.mode.kind === 'place') {
          const def = this.mode.def;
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
      this.renderer.draw(dt);
      if (!this.screens.current || this.screens.current === 'title') this.hud.update();
    } catch (e) {
      console.error(e);
    }
    requestAnimationFrame(this.frame);
  };
}
