// Draws the world: ground, depth-sorted sprites, ghosts, particles. Integer zoom keeps pixels crisp.
import { PixelBuffer, C, hsh, type RGB } from '../gfx/pixel';
import * as ART from '../gfx/art';
import type { Sprite } from '../gfx/art';
import { SHIRTS, HAIR, MAGIC } from '../gfx/palette';
import { icon } from '../gfx/icons';
import { DEF, PLOT, WONDERS, type BuildingDef } from '../world/defs';
import { World, type Building } from '../world/world';
import { Ground } from './ground';

interface Drawable { key: number; sprite: Sprite; x: number; y: number; alpha?: number; id?: number; fade?: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; col: RGB; size: number; kind: 'smoke' | 'spark' | 'leaf' | 'twinkle' | 'snow' | 'petal' | 'firework' }
interface SeasonArt { oaks: Sprite[]; pines: Sprite[]; clumps: Sprite[] }
export type Hit = { kind: 'visitor' } | { kind: 'building'; id: number } | { kind: 'sign'; px: number; py: number } | { kind: 'tile'; tx: number; ty: number };
export interface Ghost { def: BuildingDef; tx: number; ty: number; ok: boolean; b?: Building; friends?: Set<number> }

/** their ground is part of the map, so previews on pages draw it into the sprite (variant 99) */
export const FIELD_TYPES = new Set(['farm', 'veg', 'pasture', 'cattle']);

export class Renderer {
  ctx: CanvasRenderingContext2D;
  ground: Ground;
  zoom = 3;
  zMin = 1;
  zMax = 8;
  camX = 0; // art px, centre of view
  camY = 0;
  ghost: Ghost | null = null;
  highlight: { tx: number; ty: number; ok: boolean } | null = null;
  /** build modes: show the ground grid and glowing roads */
  buildView = false;
  /** draw buildings and trees see-through */
  xray = false;
  /** tiles marked with a tool, waiting for confirmation */
  plan: { tool: string; tiles: [number, number][] } | null = null;
  private tileRoad!: HTMLCanvasElement;
  private tileGrid!: HTMLCanvasElement;
  private tilePlan!: HTMLCanvasElement;
  private tileClear!: HTMLCanvasElement;
  private tileTaken!: HTMLCanvasElement;
  private tileSame!: HTMLCanvasElement;
  time = 0;
  private bsprites = new Map<string, Sprite>();
  private seasonArt = new Map<number, SeasonArt>();
  private art!: SeasonArt;
  private sheep: Sprite[] = [];
  private cows: Sprite[] = [];
  private bubbles = new Map<string, Sprite>();
  private dragon = [...ART.dragonFrames(), ...ART.dragonFrames().map(ART.flipSprite)];
  private merchant = ART.merchantSprite();
  private wizardNpc = ART.wizardSprite();
  private visitorMark: { x: number; y: number } | null = null;
  private rocks: Sprite[] = [];
  private bridgeX: Sprite;
  private bridgeY: Sprite;
  private sign: Sprite;
  private villagers = new Map<string, Sprite[]>();
  private tileOk: HTMLCanvasElement;
  private tileBad: HTMLCanvasElement;
  private tileRange: HTMLCanvasElement;
  private particles: Particle[] = [];
  private clearing = new Map<number, number>();
  private lastDrawables: Drawable[] = [];
  private signs: { px: number; py: number; x: number; y: number }[] = [];

  constructor(public canvas: HTMLCanvasElement, public world: World) {
    this.ctx = canvas.getContext('2d')!;
    this.ground = new Ground(world);
    this.useSeason(world.season);
    this.cows = [...ART.cowFrames(), ...ART.cowFrames().map(ART.flipSprite)];
    this.sheep = [...ART.sheepFrames(), ...ART.sheepFrames().map(ART.flipSprite)];
    for (let i = 0; i < 6; i++) this.rocks.push(ART.rockSprite(4000 + i));
    this.bridgeX = ART.bridgeSprite('x');
    this.bridgeY = ART.bridgeSprite('y');
    this.sign = ART.signSprite();
    this.tileOk = this.tileSprite([140, 255, 140], 90);
    this.tileBad = this.tileSprite([255, 110, 100], 110);
    this.tileRange = this.tileSprite([255, 240, 160], 40);
    this.tileRoad = this.tileSprite([255, 196, 70], 120);
    this.tilePlan = this.tileSprite([110, 220, 255], 150);
    this.tileClear = this.tileSprite([255, 90, 80], 150);
    this.tileTaken = this.tileSprite([240, 96, 110], 105);
    this.tileSame = this.tileSprite([120, 170, 255], 130);
    this.tileGrid = this.gridSprite();
    this.ground.season = world.season;
    this.ground.shadeAll();
    this.world.dirty.length = 0;
  }

  /** trees and forest for a season (made on first use) */
  artFor(season: number): SeasonArt {
    let a = this.seasonArt.get(season);
    if (!a) {
      a = { oaks: [], pines: [], clumps: [] };
      for (let i = 0; i < 8; i++) {
        a.oaks.push(ART.treeSprite('oak', 0.85 + (i % 4) * 0.1, 1000 + i, season));
        a.pines.push(ART.treeSprite('pine', 0.85 + (i % 4) * 0.1, 2000 + i, season));
      }
      for (let i = 0; i < 16; i++) a.clumps.push(ART.forestClump(3000 + i, season));
      this.seasonArt.set(season, a);
    }
    return a;
  }
  get clumps() { return this.art.clumps; }
  private useSeason(season: number) { this.art = this.artFor(season); }

  setWorld(w: World) {
    this.world = w;
    this.ground.setWorld(w);
    this.useSeason(w.season);
    this.ground.season = w.season;
    this.ground.shadeAll();
    w.dirty.length = 0;
    this.particles = [];
    this.clearing.clear();
  }

  /** a faint tile outline for the build grid */
  private gridSprite(): HTMLCanvasElement {
    const b = new PixelBuffer(33, 17);
    const c = C([255, 255, 255], 46);
    for (const [x0, y0, x1, y1] of [[16, 0, 32, 8], [32, 8, 16, 16], [16, 16, 0, 8], [0, 8, 16, 0]]) b.line(x0, y0, x1, y1, c);
    return b.toCanvas();
  }

  private tileSprite(col: RGB, a: number): HTMLCanvasElement {
    const b = new PixelBuffer(33, 17);
    b.poly([[16, 0], [32, 8], [16, 16], [0, 8]], C(col, a));
    for (const [x0, y0, x1, y1] of [[16, 0, 32, 8], [32, 8, 16, 16], [16, 16, 0, 8], [0, 8, 16, 0]]) b.line(x0, y0, x1, y1, C(col, Math.min(255, a + 120)));
    return b.toCanvas();
  }

  buildingSprite(type: string, variant: number, level = 1, winter = false, path?: 0 | 1): Sprite {
    const home = type === 'cottage' || type === 'courtyard' || type === 'grandhall' || type in WONDERS;
    const code = home ? (level - 1) * 10 + variant : variant;
    const up = !home && level >= 2;
    const k = path !== undefined ? `${type}:${variant}:p${path}${level}${winter ? ':w' : ''}` : type + ':' + code + (winter ? ':w' : '') + (up ? ':up' : '');
    let s = this.bsprites.get(k);
    if (!s) {
      const d = DEF.get(type)!;
      s = ART.buildingSprite(type, d.w, d.d, path !== undefined ? variant : code, winter, up, path, level);
      this.bsprites.set(k, s);
    }
    return s;
  }

  private villagerSprites(shirt: number, hair: number): Sprite[] {
    const k = shirt + ':' + hair;
    let s = this.villagers.get(k);
    if (!s) {
      const f = ART.villagerFrames(SHIRTS[shirt], HAIR[hair]);
      s = [...f, ...f.map(ART.flipSprite)];
      this.villagers.set(k, s);
    }
    return s;
  }

  // ------------------------------------------------------------ camera
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w; this.canvas.height = h;
      const first = this.zMax === 8 && this.zMin === 1;
      this.zMin = Math.max(1, Math.round(Math.max(w, h) / 1400));
      this.zMax = Math.max(this.zMin + 3, Math.round(Math.min(w, h) / 90));
      if (first) this.zoom = Math.max(this.zMin, Math.min(this.zMax, Math.round(Math.min(w, h) / 360)));
      this.zoom = Math.max(this.zMin, Math.min(this.zMax, this.zoom));
    }
  }
  centerOnTile(tx: number, ty: number) {
    const [x, y] = this.ground.tileToPx(tx, ty);
    this.camX = x; this.camY = y + 8;
  }
  clampCam() {
    this.camX = Math.max(this.ground.gw * 0.08, Math.min(this.ground.gw * 0.92, this.camX));
    this.camY = Math.max(this.ground.gh * 0.06, Math.min(this.ground.gh * 0.96, this.camY));
  }
  private get offX() { return Math.round(this.camX * this.zoom - this.canvas.width / 2); }
  private get offY() { return Math.round(this.camY * this.zoom - this.canvas.height / 2); }
  screenToArt(dx: number, dy: number): [number, number] {
    return [(dx + this.offX) / this.zoom, (dy + this.offY) / this.zoom];
  }
  artToScreen(ax: number, ay: number): [number, number] { return [ax * this.zoom - this.offX, ay * this.zoom - this.offY]; }
  screenToTile(dx: number, dy: number): [number, number] {
    const [ax, ay] = this.screenToArt(dx, dy);
    const [fx, fy] = this.ground.pxToTile(ax, ay);
    return [Math.floor(fx), Math.floor(fy)];
  }
  panBy(ddx: number, ddy: number) {
    this.camX -= ddx / this.zoom; this.camY -= ddy / this.zoom;
    this.clampCam();
  }
  zoomAt(newZoom: number, dx: number, dy: number) {
    newZoom = Math.max(this.zMin, Math.min(this.zMax, Math.round(newZoom)));
    if (newZoom === this.zoom) return;
    const [ax, ay] = this.screenToArt(dx, dy);
    this.zoom = newZoom;
    const [bx, by] = this.screenToArt(dx, dy);
    this.camX += ax - bx; this.camY += ay - by;
    this.clampCam();
  }

  // ------------------------------------------------------------ effects
  plotCleared(px: number, py: number) {
    this.clearing.set(py * 1000 + px, 1);
    for (let i = 0; i < 160; i++) {
      const tx = px * PLOT + Math.random() * PLOT, ty = py * PLOT + Math.random() * PLOT;
      const [x, y] = this.ground.tileToPx(tx, ty);
      this.particles.push({ x, y: y - 10 - Math.random() * 20, vx: (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 20, life: 1.5 + Math.random(), max: 2.5,
        col: Math.random() < 0.5 ? [98, 160, 70] : Math.random() < 0.5 ? [214, 160, 60] : [66, 128, 58], size: 1, kind: 'leaf' });
    }
  }
  puff(tx: number, ty: number) {
    const [x, y] = this.ground.tileToPx(tx + 0.5, ty + 0.5);
    for (let i = 0; i < 10; i++)
      this.particles.push({ x: x + (Math.random() - 0.5) * 16, y: y - Math.random() * 8, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 10, life: 0.6 + Math.random() * 0.4, max: 1, col: [220, 210, 190], size: 2, kind: 'smoke' });
  }

  private bubble(name: string): Sprite {
    let b = this.bubbles.get(name);
    if (!b) { b = ART.bubbleSprite(icon(name)); this.bubbles.set(name, b); }
    return b;
  }

  // ------------------------------------------------------------ frame
  draw(dt: number) {
    this.time += dt;
    this.resize();
    if (this.world.season !== this.ground.season) {
      this.useSeason(this.world.season);
      this.ground.setSeason(this.world.season);
    }
    this.ground.flush();
    const winter = this.world.season === 3;
    const { ctx, canvas, zoom, world } = this;
    const offX = this.offX, offY = this.offY;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1b2f20';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ground (visible part only)
    const g = this.ground;
    const sx0 = Math.max(0, Math.floor(offX / zoom)), sy0 = Math.max(0, Math.floor(offY / zoom));
    const sw = Math.min(g.gw - sx0, Math.ceil(canvas.width / zoom) + 2), sh = Math.min(g.gh - sy0, Math.ceil(canvas.height / zoom) + 2);
    if (sw > 0 && sh > 0) ctx.drawImage(g.canvas, sx0, sy0, sw, sh, sx0 * zoom - offX, sy0 * zoom - offY, sw * zoom, sh * zoom);

    // visible tile range
    const vx0 = offX / zoom, vy0 = offY / zoom, vx1 = vx0 + canvas.width / zoom, vy1 = vy0 + canvas.height / zoom + 90;
    const corners = [g.pxToTile(vx0, vy0), g.pxToTile(vx1, vy0), g.pxToTile(vx0, vy1), g.pxToTile(vx1, vy1)];
    const tx0 = Math.floor(Math.min(...corners.map((c) => c[0]))) - 1, tx1 = Math.ceil(Math.max(...corners.map((c) => c[0]))) + 1;
    const ty0 = Math.floor(Math.min(...corners.map((c) => c[1]))) - 1, ty1 = Math.ceil(Math.max(...corners.map((c) => c[1]))) + 1;

    for (const [k, t] of this.clearing) { const nt = t - dt * 0.8; if (nt <= 0) this.clearing.delete(k); else this.clearing.set(k, nt); }

    // sign tiles
    this.signs = [];
    const signSet = new Set<number>();
    for (let py = 0; py < world.plotsH; py++)
      for (let px = 0; px < world.plotsW; px++) {
        const st = world.signTile(px, py);
        if (!st) continue;
        signSet.add(st[1] * 1000 + st[0]);
        const [x, y] = g.tileToPx(st[0] + 0.5, st[1] + 0.5);
        this.signs.push({ px, py, x, y });
      }

    const list: Drawable[] = [];
    const ax = (s: Sprite, wx: number, wy: number) => [wx - s.ax, wy - s.ay] as const;
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const [cx, cy] = g.tileToPx(tx, ty);
        if (cx < vx0 - 40 || cx > vx1 + 40 || cy < vy0 - 20 || cy > vy1) continue;
        const inside = world.inside(tx, ty);
        const i = inside ? world.idx(tx, ty) : -1;
        let locked = !inside || !world.unlocked(tx, ty);
        let alpha = 1;
        if (!locked) {
          const [px, py] = world.plotOf(tx, ty);
          const c = this.clearing.get(py * 1000 + px);
          if (c !== undefined) { locked = true; alpha = c; }
        }
        if (locked) {
          if (inside && world.water[i]) continue;
          if (signSet.has(ty * 1000 + tx)) continue;
          const s = this.art.clumps[Math.floor(hsh(tx, ty, 91) * this.art.clumps.length) % this.art.clumps.length];
          const [x, y] = ax(s, cx, cy);
          list.push({ key: tx + ty + 1, sprite: s, x, y, alpha });
          continue;
        }
        // trees and rocks make way for the building you are placing
        const gh = this.ghost;
        if (gh?.ok && tx >= gh.tx && ty >= gh.ty && tx < gh.tx + gh.def.w && ty < gh.ty + gh.def.d) continue;
        const tr = world.tree[i];
        if (tr >= 0) {
          const s = (tr % 10 < 6 ? this.art.oaks : this.art.pines)[(tr >> 4) % 8];
          const [wx, wy] = g.tileToPx(tx + 0.5 + ((tr >> 8) % 5 - 2) * 0.05, ty + 0.5 + ((tr >> 11) % 5 - 2) * 0.05);
          const [x, y] = ax(s, wx, wy);
          list.push({ key: tx + ty + 1, sprite: s, x, y, fade: true });
        }
        const rk = world.rock[i];
        if (rk >= 0) {
          const s = this.rocks[rk % this.rocks.length];
          const [wx, wy] = g.tileToPx(tx + 0.5, ty + 0.5);
          const [x, y] = ax(s, wx, wy);
          list.push({ key: tx + ty + 0.9, sprite: s, x, y });
        }
        if (world.road[i] && world.water[i]) {
          const s = world.isRoad(tx - 1, ty) || world.isRoad(tx + 1, ty) ? this.bridgeX : this.bridgeY;
          const [x, y] = ax(s, cx, cy);
          list.push({ key: tx + ty + 0.95, sprite: s, x, y });
        }
      }
    const bubbles: { s: Sprite; x: number; y: number; id: number }[] = [], hearts: { x: number; y: number }[] = [];
    for (const b of world.buildings.values()) {
      const s = this.buildingSprite(b.type, b.variant, b.level ?? 1, winter, b.path);
      const [wx, wy] = g.tileToPx(b.tx, b.ty);
      const [x, y] = ax(s, wx, wy);
      // a building that is being moved leaves a faint picture behind
      const lifted = this.ghost?.b?.id === b.id;
      if (this.ghost?.friends?.has(b.id)) hearts.push({ x: wx + ((b.w - b.d) * 16) / 2, y: g.tileToPx(b.tx + b.w / 2, b.ty + b.d / 2)[1] - this.spriteTop(s) - 4 });
      if (x > vx1 || y > vy1 || x + s.cv.width < vx0 || y + s.cv.height < vy0 - 10) continue;
      list.push({ key: b.tx + b.ty + (b.w + b.d) / 2, sprite: s, x, y, id: b.id, fade: true, alpha: lifted ? 0.2 : undefined });
      if (lifted) continue;
      const want = world.wants.get(b.id);
      // shortages that affect every home only show on some of them, to keep the view calm
      if (want && !((want === 'bread' || want === 'cloth') && world.isHome(b) && b.id % 4 !== 0)) {
        const [bx, by] = g.tileToPx(b.tx + b.w / 2, b.ty + b.d / 2);
        bubbles.push({ s: this.bubble(want), x: bx, y: by - this.spriteTop(s) - 4, id: b.id });
      }
      if (b.type === 'pasture' || b.type === 'cattle') {
        const herd = b.type === 'cattle' ? this.cows : this.sheep;
        for (let k = 0; k < 3; k++) {
          const t = this.time * 0.15 + k * 2.1 + b.id;
          const u = 0.75 + Math.sin(t) * 0.55 + k * 0.15, v = 0.8 + Math.cos(t * 0.8 + k) * 0.5 + (k - 1) * 0.2;
          const grazing = Math.sin(this.time * 0.7 + k * 3) > 0 ? 0 : 1;
          const facing = Math.cos(t) > 0 ? 0 : 2;
          const sp = herd[grazing + facing];
          const [sx, sy] = g.tileToPx(b.tx + Math.min(1.7, Math.max(0.4, u)), b.ty + Math.min(1.75, Math.max(b.type === 'cattle' ? 0.95 : 0.7, v)));
          list.push({ key: b.tx + b.ty + (b.w + b.d) / 2 - 0.01, sprite: sp, x: sx - sp.ax, y: sy - sp.ay, fade: true });
        }
      }
      // chimney smoke & sparkles
      if (world.speed > 0 || Math.random() < 0.3) {
        for (const [sx, sy] of s.smoke) if (Math.random() < dt * 1.2)
          this.particles.push({ x: x + sx, y: y + sy, vx: 2 + Math.random() * 3, vy: -6 - Math.random() * 3, life: 2.4, max: 2.4, col: [236, 236, 240], size: 1, kind: 'smoke' });
        for (const [sx, sy] of s.sparkles) if (Math.random() < dt * 3)
          this.particles.push({ x: x + sx + (Math.random() - 0.5) * 10, y: y + sy + (Math.random() - 0.5) * 8, vx: 0, vy: -4, life: 1.2, max: 1.2, col: MAGIC[Math.floor(Math.random() * 3)], size: 1, kind: 'spark' });
      }
    }
    for (const v of world.villagers) {
      const fx = v.tx + (v.nx - v.tx) * v.t, fy = v.ty + (v.ny - v.ty) * v.t;
      const dxs = (v.nx - v.tx) - (v.ny - v.ty);
      const moving = v.idle <= 0 && (v.nx !== v.tx || v.ny !== v.ty);
      const frame = moving ? 1 + (Math.floor(v.anim) % 2) : 0;
      const spr = this.villagerSprites(v.shirt, v.hair)[frame + (dxs < 0 ? 3 : 0)];
      const lx = v.nx !== v.tx ? 0 : v.lane, ly = v.ny !== v.ty ? 0 : v.lane;
      const [wx, wy] = g.tileToPx(fx + 0.5 + lx, fy + 0.5 + ly);
      list.push({ key: fx + fy + 1.02, sprite: spr, x: wx - spr.ax, y: wy - spr.ay });
    }
    // visiting merchant or wizard
    this.visitorMark = null;
    const vis = world.visitor;
    if (vis) {
      if (vis.kind === 'merchant') {
        const s = this.merchant;
        const [wx, wy] = g.tileToPx(vis.tx, vis.ty);
        list.push({ key: vis.tx + vis.ty + 1.05, sprite: s, x: wx - s.ax, y: wy - s.ay, id: -1 });
      } else {
        const s = this.wizardNpc;
        const [wx, wy] = g.tileToPx(vis.tx + 0.5, vis.ty + 0.5);
        list.push({ key: vis.tx + vis.ty + 1.05, sprite: s, x: wx - s.ax, y: wy - s.ay, id: -1 });
        if (Math.random() < dt * 4) this.particles.push({ x: wx + 4 + (Math.random() - 0.5) * 6, y: wy - 20 + (Math.random() - 0.5) * 4, vx: 0, vy: -5, life: 1, max: 1, col: MAGIC[Math.floor(Math.random() * 3)], size: 1, kind: 'spark' });
      }
      const [mx, my] = g.tileToPx(vis.tx + 0.5, vis.ty + 0.5);
      this.visitorMark = { x: mx, y: my - 34 };
    }
    // festival fireworks at dusk
    if (world.hasBuff('festival') && world.dayT > 0.6 && Math.random() < dt * 1.2 && world.buildings.size) {
      const all = [...world.buildings.values()];
      const b = all[Math.floor(Math.random() * all.length)];
      const [fx, fy] = g.tileToPx(b.tx + 0.5, b.ty + 0.5);
      const col: RGB = ([[255, 120, 120], [255, 220, 120], [140, 220, 255], [200, 150, 255], [160, 255, 160]] as RGB[])[Math.floor(Math.random() * 5)];
      const cy = fy - 60 - Math.random() * 30;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        this.particles.push({ x: fx, y: cy, vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, life: 1.1, max: 1.1, col, size: 1, kind: 'firework' });
      }
    }
    list.sort((a, b) => a.key - b.key);
    this.lastDrawables = list;

    // build grid on free ground
    if (this.buildView) {
      for (let ty = ty0; ty <= ty1; ty++)
        for (let tx = tx0; tx <= tx1; tx++) {
          if (!world.inside(tx, ty) || !world.unlocked(tx, ty)) continue;
          const i = world.idx(tx, ty);
          if (world.water[i] || world.road[i] || world.bld[i]) continue;
          this.blitTile(this.tileGrid, tx, ty);
        }
    }
    // tiles under ghost go under sprites
    if (this.ghost) {
      const { def, tx, ty, ok, b } = this.ghost, reach = b ? world.reach(b) : def.radius;
      if (reach) {
        for (let y = ty - reach; y < ty + def.d + reach; y++)
          for (let x = tx - reach; x < tx + def.w + reach; x++) this.blitTile(this.tileRange, x, y);
      }
      for (let y = ty; y < ty + def.d; y++) for (let x = tx; x < tx + def.w; x++) this.blitTile(ok ? this.tileOk : this.tileBad, x, y);
    }
    if (this.highlight) this.blitTile(this.highlight.ok ? this.tileOk : this.tileBad, this.highlight.tx, this.highlight.ty);

    for (const d of list) {
      if (d.alpha !== undefined && d.alpha < 1) ctx.globalAlpha = Math.max(0, d.alpha);
      else if (this.xray && d.fade) ctx.globalAlpha = 0.32;
      ctx.drawImage(d.sprite.cv, Math.round(d.x) * zoom - offX, Math.round(d.y) * zoom - offY, d.sprite.cv.width * zoom, d.sprite.cv.height * zoom);
      ctx.globalAlpha = 1;
    }

    // in build modes, roads and marked tiles glow on top of everything so nothing hides them
    if (this.buildView) {
      for (let ty = ty0; ty <= ty1; ty++)
        for (let tx = tx0; tx <= tx1; tx++)
          if (world.isRoad(tx, ty)) this.blitTile(this.tileRoad, tx, ty);
      // every building's ground: red is taken, blue is the same kind as the one being placed
      if (this.plan?.tool !== 'bulldoze')
        for (const b of world.buildings.values()) {
          if (this.ghost?.b === b) continue;
          const img = this.ghost?.def.id === b.type ? this.tileSame : this.tileTaken;
          for (let y = b.ty; y < b.ty + b.d; y++) for (let x = b.tx; x < b.tx + b.w; x++) if (x >= tx0 && x <= tx1 && y >= ty0 && y <= ty1) this.blitTile(img, x, y);
        }
    }
    if (this.plan) {
      const img = this.plan.tool === 'bulldoze' ? this.tileClear : this.plan.tool === 'tree' ? this.tileOk : this.tilePlan;
      for (const [tx, ty] of this.plan.tiles) this.blitTile(img, tx, ty);
    }

    // thought bubbles above buildings that are missing something
    for (const b of bubbles) {
      const bob = Math.round(Math.sin(this.time * 3 + b.id) * 1);
      ctx.drawImage(b.s.cv, (b.x - b.s.ax) * zoom - offX, (b.y - b.s.ay + bob) * zoom - offY, b.s.cv.width * zoom, b.s.cv.height * zoom);
    }

    // the dragon from the merchant's egg circles over the village
    if (world.hasTreasure('dragon')) {
      const home = [...world.buildings.values()].find((b) => b.type === 'grandhall') ?? world.buildings.values().next().value;
      const [hx, hy] = g.tileToPx(home ? home.tx : 24, home ? home.ty : 24);
      const a = this.time * 0.35;
      const s = this.dragon[(Math.floor(this.time * 5) % 2) + (Math.sin(a) > 0 ? 2 : 0)];
      const x = Math.round(hx + Math.cos(a) * 130), y = Math.round(hy - 70 + Math.sin(a) * 45 + Math.sin(this.time * 2.2) * 4);
      ctx.drawImage(s.cv, (x - s.ax) * zoom - offX, (y - s.ay) * zoom - offY, s.cv.width * zoom, s.cv.height * zoom);
    }
    if (this.visitorMark) {
      const m = this.bubble(vis!.kind === 'merchant' ? 'cart' : 'hat');
      const bob = Math.round(Math.sin(this.time * 3) * 1.5);
      ctx.drawImage(m.cv, (this.visitorMark.x - m.ax) * zoom - offX, (this.visitorMark.y - m.ay + bob) * zoom - offY, m.cv.width * zoom, m.cv.height * zoom);
    }

    // ghost building
    if (this.ghost && !this.ghost.def.tool) {
      const { def, tx, ty, ok, b } = this.ghost;
      const s = b ? this.buildingSprite(b.type, b.variant, b.level ?? 1, winter, b.path) : this.buildingSprite(def.id, 0);
      if (!s.ghostOk) ART.makeGhosts(s);
      const [wx, wy] = g.tileToPx(tx, ty);
      const img = ok ? s.ghostOk! : s.ghostBad!;
      ctx.drawImage(img, (wx - s.ax) * zoom - offX, (wy - s.ay) * zoom - offY, img.width * zoom, img.height * zoom);
    }

    // hearts over the good neighbours of this spot
    for (const h of hearts) {
      const m = this.bubble('happy'), bob = Math.round(Math.sin(this.time * 4 + h.x) * 1.5);
      ctx.drawImage(m.cv, (h.x - m.ax) * zoom - offX, (h.y - m.ay + bob) * zoom - offY, m.cv.width * zoom, m.cv.height * zoom);
    }

    // signposts (always on top, gently bobbing)
    for (const s of this.signs) {
      const bob = Math.round(Math.sin(this.time * 2.5 + s.px * 1.7 + s.py) * 1.5);
      const sp = this.sign;
      ctx.drawImage(sp.cv, (s.x - sp.ax) * zoom - offX, (s.y - sp.ay + bob - 4) * zoom - offY, sp.cv.width * zoom, sp.cv.height * zoom);
    }

    this.updateParticles(dt, vx0, vy0, vx1, vy1, tx0, ty0, tx1, ty1);
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      let size = p.size;
      if (p.kind === 'smoke') { size = 1 + Math.floor((1 - a) * 3); ctx.globalAlpha = a * 0.85; }
      else if (p.kind === 'snow' || p.kind === 'petal') ctx.globalAlpha = Math.min(1, a * 3);
      else if (p.kind === 'twinkle') ctx.globalAlpha = Math.sin(a * Math.PI);
      else ctx.globalAlpha = Math.min(1, a * 2);
      ctx.fillStyle = `rgb(${p.col[0]},${p.col[1]},${p.col[2]})`;
      ctx.fillRect(Math.round(p.x - size / 2) * zoom - offX, Math.round(p.y - size / 2) * zoom - offY, size * zoom, size * zoom);
    }
    ctx.globalAlpha = 1;

    // gentle evening glow at the end of each day
    const t = world.dayT;
    const dusk = t > 0.78 ? Math.min(1, (t - 0.78) / 0.12) * (t > 0.95 ? (1 - t) / 0.05 : 1) : 0;
    if (dusk > 0) {
      ctx.globalAlpha = dusk * (world.hasBuff('festival') ? 0.26 : 0.18);
      ctx.fillStyle = '#ff9a50';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  }

  private blitTile(img: HTMLCanvasElement, tx: number, ty: number) {
    const [x, y] = this.ground.tileToPx(tx, ty);
    this.ctx.drawImage(img, (x - 16) * this.zoom - this.offX, y * this.zoom - this.offY, img.width * this.zoom, img.height * this.zoom);
  }

  private updateParticles(dt: number, vx0: number, vy0: number, vx1: number, vy1: number, tx0: number, ty0: number, tx1: number, ty1: number) {
    const w = this.world;
    // water twinkles
    for (let i = 0; i < 3; i++) {
      if (Math.random() > dt * 20) continue;
      const tx = tx0 + Math.floor(Math.random() * (tx1 - tx0 + 1)), ty = ty0 + Math.floor(Math.random() * (ty1 - ty0 + 1));
      if (!w.isWater(tx, ty) || !w.unlocked(tx, ty)) continue;
      const [x, y] = this.ground.tileToPx(tx + Math.random(), ty + Math.random());
      if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
      this.particles.push({ x, y, vx: 0, vy: 0, life: 0.8, max: 0.8, col: [240, 250, 255], size: 1, kind: 'twinkle' });
    }
    // weather
    const season = w.season;
    const area = (vx1 - vx0) * (vy1 - vy0);
    const rate = season === 3 ? area / 9000 : season === 2 ? area / 60000 : season === 0 ? area / 90000 : 0;
    let n = rate * dt;
    while (n > 0) {
      if (Math.random() < n) {
        const x = vx0 + Math.random() * (vx1 - vx0), y = vy0 - 10 + Math.random() * (vy1 - vy0) * 0.8;
        if (season === 3) this.particles.push({ x, y, vx: 3 + Math.random() * 4, vy: 10 + Math.random() * 8, life: 4 + Math.random() * 3, max: 7, col: Math.random() < 0.7 ? [250, 252, 255] : [214, 226, 244], size: 1, kind: 'snow' });
        else if (season === 2) this.particles.push({ x, y, vx: 6 + Math.random() * 6, vy: 6 + Math.random() * 5, life: 4, max: 4, col: ([[214, 120, 50], [190, 70, 40], [236, 170, 60]] as RGB[])[Math.floor(Math.random() * 3)], size: 1, kind: 'petal' });
        else this.particles.push({ x, y, vx: 5 + Math.random() * 5, vy: 4 + Math.random() * 4, life: 4, max: 4, col: Math.random() < 0.5 ? [250, 200, 220] : [255, 240, 245], size: 1, kind: 'petal' });
      }
      n -= 1;
    }
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'leaf') { p.vy += 30 * dt; p.vx *= 0.98; }
      if (p.kind === 'firework') { p.vy += 14 * dt; p.vx *= 0.97; p.vy *= 0.97; }
      if (p.kind === 'snow' || p.kind === 'petal') p.x += Math.sin(this.time * 1.5 + p.y * 0.1) * dt * 6;
      if (p.kind === 'smoke') p.vx += Math.sin(this.time * 2 + p.y * 0.2) * dt * 2;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
  }

  // ------------------------------------------------------------ picking
  hitTest(dx: number, dy: number): Hit {
    const [ax, ay] = this.screenToArt(dx, dy);
    for (const s of this.signs) {
      const sp = this.sign;
      const lx = Math.floor(ax - (s.x - sp.ax)), ly = Math.floor(ay - (s.y - sp.ay - 4));
      if (lx >= -3 && ly >= -3 && lx < sp.cv.width + 3 && ly < sp.cv.height + 3) return { kind: 'sign', px: s.px, py: s.py };
    }
    if (this.visitorMark && Math.abs(ax - this.visitorMark.x) < 12 && ay > this.visitorMark.y - 24 && ay < this.visitorMark.y + 4) return { kind: 'visitor' };
    for (let i = this.lastDrawables.length - 1; i >= 0; i--) {
      const d = this.lastDrawables[i];
      if (d.id === undefined) continue;
      const lx = Math.floor(ax - d.x), ly = Math.floor(ay - d.y);
      if (d.sprite.buf.alpha(lx, ly) > 0) return d.id === -1 ? { kind: 'visitor' } : { kind: 'building', id: d.id };
    }
    const [fx, fy] = this.ground.pxToTile(ax, ay);
    return { kind: 'tile', tx: Math.floor(fx), ty: Math.floor(fy) };
  }

  /** a small picture of what is in the middle of the view, for the list of villages */
  snapshot(w = 264, h = 116): string | undefined {
    this.draw(0); // the map is not drawn behind pages, so make sure this is the village on it now
    const c = this.canvas, cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const x = cv.getContext('2d')!;
    const k = Math.min(Math.max(this.zoom, 1), c.width / w, c.height / h);
    x.drawImage(c, Math.round((c.width - w * k) / 2), Math.round((c.height - h * k) / 2), w * k, h * k, 0, 0, w, h);
    try { return cv.toDataURL('image/jpeg', 0.85); } catch { return undefined; }
  }

  /** sprite canvas for UI previews */
  previewFor(def: BuildingDef): HTMLCanvasElement {
    if (def.tool === 'tree') return this.artFor(1).oaks[2].cv;
    if (def.tool) return document.createElement('canvas');
    return this.buildingSprite(def.id, FIELD_TYPES.has(def.id) ? 99 : 0, def.id in WONDERS ? 5 : 1).cv;
  }

  /** distance from a sprite's anchor up to its topmost opaque pixel */
  private tops = new WeakMap<Sprite, number>();
  spriteTop(s: Sprite): number {
    let t = this.tops.get(s);
    if (t === undefined) {
      t = 0;
      outer: for (let y = 0; y < s.buf.h; y++) for (let x = 0; x < s.buf.w; x++) if (s.buf.alpha(x, y)) { t = s.ay - y; break outer; }
      this.tops.set(s, t);
    }
    return t;
  }
}
