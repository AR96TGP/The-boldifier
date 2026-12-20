// Full-screen pages (no pop-ups): title, build catalogue, building details, forest plots, village overview, menu.
import { BUILDINGS, CATEGORIES, DEF, RES_KEYS, RES_NAMES, SEASONS, FARM_SEASON_MULT, type Category, type Res } from '../world/defs';
import { btn, costRow, dtxt, el, fmt, ico, px, txt, ltxt, fitSprite, contentW } from './dom';
import type { Game } from '../game';

const RES_ICON: Record<string, string> = { gold: 'gold', wood: 'wood', stone: 'stone', food: 'food' };

export class Screens {
  root: HTMLElement;
  private tab: Category = 'homes';
  current: string | null = null;

  constructor(private game: Game) {
    this.root = document.getElementById('screen')!;
  }

  close() {
    this.root.classList.remove('open');
    this.root.replaceChildren();
    this.current = null;
    this.game.hud.setVisible(true);
    this.game.hud.renderBar(true);
  }

  private open(name: string, title: string, body: HTMLElement[], extra?: HTMLElement) {
    this.current = name;
    const head = el('div', 'scr-head',
      btn([ico('back', 2)], () => this.close(), 'bigbtn'),
      el('div', 'title', txt(title, { scale: 2 })),
      el('div', 'spacer'),
    );
    const scroll = el('div', 'scr-body', el('div', 'stack', ...body));
    this.root.replaceChildren(head, ...(extra ? [extra] : []), scroll);
    this.root.classList.add('open');
    this.game.hud.setVisible(false);
  }

  // ---------------------------------------------------------------- title
  title(hasSave: boolean) {
    this.current = 'title';
    this.game.hud.setVisible(false);
    const box = el('div', 'title-scr',
      txt('Hearthwood', { scale: window.innerWidth < 500 ? 3 : 5, color: '#f4d27a' }),
      txt('a cozy village in the woods', { scale: window.innerWidth < 500 ? 1 : 2 }),
      el('div', 'stack',
        hasSave ? btn([ltxt('Continue')], () => { this.close(); this.game.resume(); }, 'gold wide') : null,
        btn([ltxt(hasSave ? 'New village' : 'Start your village')], () => {
          if (hasSave) return this.confirmNew();
          this.close(); this.game.newGame();
        }, (hasSave ? '' : 'gold ') + 'wide'),
      ),
    );
    box.querySelector('.stack')!.setAttribute('style', 'max-width: calc(var(--u) * 140)');
    this.root.replaceChildren(box);
    this.root.classList.add('open');
    this.root.style.background = 'transparent';
  }

  private confirmNew() {
    this.root.style.background = '';
    this.open('confirm', 'New village', [
      el('div', 'box', dtxt('Start a brand new village? Your current village will be lost.', { wrap: contentW() })),
      btn([ltxt('Yes, start fresh')], () => { this.close(); this.game.newGame(); }, 'red wide'),
      btn([ltxt('Keep my village')], () => this.close(), 'wide'),
    ]);
  }

  // ---------------------------------------------------------------- build catalogue
  build() {
    this.root.style.background = '';
    const w = this.game.world;
    const tabs = el('div', 'tabs');
    const grid = el('div', 'grid');
    const icons: Record<Category, string> = { homes: 'home', food: 'food', industry: 'workers', civic: 'star', decor: 'flower', tools: 'shovel' };
    const fill = () => {
      tabs.replaceChildren(...CATEGORIES.map((c) =>
        btn([ico(icons[c.id]), txt(c.name)], () => { this.tab = c.id; fill(); }, 'tab' + (c.id === this.tab ? ' active' : ''))));
      grid.replaceChildren(...BUILDINGS.filter((b) => b.category === this.tab).map((def) => {
        const can = w.canAfford(def.cost);
        const pic = el('div', 'pic');
        if (def.tool === 'road' || def.tool === 'bulldoze') pic.appendChild(ico(def.tool === 'road' ? 'road' : 'shovel', 4));
        else pic.appendChild(fitSprite(this.game.renderer.previewFor(def), 74, 54));
        const card = el('div', 'card' + (can ? '' : ' cant'), pic, dtxt(def.name, { center: true }), costRow(def.cost, w.res));
        const tags: string[] = [];
        if (def.housing) tags.push(`Homes ${def.housing}`);
        if (def.workers) tags.push(`Jobs ${def.workers}`);
        if (def.happiness) tags.push(`Joy +${def.happiness}`);
        if (tags.length) card.appendChild(dtxt(tags.join('  '), { color: '#7a5a3a', center: true }));
        card.addEventListener('click', () => {
          this.close();
          this.game.setMode(def.tool ? { kind: 'paint', def } : { kind: 'place', def });
        });
        return card;
      }));
    };
    fill();
    this.open('build', 'Build', [grid], tabs);
  }

  // ---------------------------------------------------------------- building details
  building(id: number) {
    this.root.style.background = '';
    const w = this.game.world;
    const b = w.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!;
    const hero = el('div', 'hero', fitSprite(this.game.renderer.buildingSprite(b.type, b.type === 'farm' ? 99 : b.variant).cv, 160, 84, 4));
    const lines: HTMLElement[] = [];
    const line = (icon: string, label: string, value: string, color?: string) =>
      el('div', 'row between', el('div', 'row', ico(icon), dtxt(label)), dtxt(value, { color }));
    const active = w.isActive(b);
    if (def.needsRoad) lines.push(line('road', 'Road access', w.hasRoadAccess(b) ? 'Connected' : 'Needs a road!', w.hasRoadAccess(b) ? '#3c6a2a' : '#b4453a'));
    if (def.housing) lines.push(line('home', 'Homes for', `${def.housing} villagers`));
    if (def.workers) {
      const s = w.stats();
      lines.push(line('workers', 'Workers', `${def.workers}  (village staffed ${Math.round(s.staffing * 100)}%)`));
    }
    if (def.happiness) lines.push(line('happy', 'Happiness', `+${def.happiness}`));
    const out = w.output(b);
    const staffing = w.stats().staffing;
    for (const k of RES_KEYS) if (out[k]) lines.push(line(RES_ICON[k], 'Makes', `${(out[k]! * staffing).toFixed(1)} ${RES_NAMES[k].toLowerCase()} / day`));
    if (b.type === 'farm') lines.push(line(['flower', 'sun', 'leaf', 'snow'][w.season], `${SEASONS[w.season]} harvest`, `x${FARM_SEASON_MULT[w.season]}`));
    if (b.type === 'lumber') lines.push(line('tree', 'Trees nearby', `${w.countAround(b, 3, 'tree')}`));
    if (b.type === 'quarry') {
      const n = w.countAround(b, 3, 'rock');
      lines.push(line('stone', 'Boulders nearby', n ? `${n}` : 'None! Move closer', n ? undefined : '#b4453a'));
    }
    if (b.type === 'market') lines.push(line('gold', 'Tax bonus', '+15%'));
    if (!active) lines.push(dtxt('This building is idle until it has a road.', { color: '#b4453a', wrap: contentW() }));

    let armed = false;
    const refund: Partial<Res> = {};
    for (const k of RES_KEYS) if (def.cost[k]) refund[k] = Math.floor(def.cost[k]! / 2);
    const demo = btn([ltxt('Demolish')], () => {
      if (!armed) { armed = true; demo.replaceChildren(ltxt('Tap again to demolish')); return; }
      const [cx, cy] = [b.tx, b.ty];
      w.demolish(id);
      this.game.renderer.puff(cx, cy);
      this.close();
    }, 'red wide');

    this.open('building', def.name, [
      hero,
      el('div', 'box', dtxt(def.desc, { wrap: contentW() })),
      el('div', 'box', ...lines),
      el('div', 'section', el('div', 'center', el('div', 'row', dtxt('Demolish refund:'), costRow(refund, null))), demo),
    ]);
  }

  // ---------------------------------------------------------------- forest plots
  plot(px_: number, py: number) {
    this.root.style.background = '';
    const w = this.game.world;
    const cost = w.nextPlotCost();
    const info = w.plotInfo(px_, py);
    const can = w.canAfford(cost);
    const hero = el('div', 'hero');
    hero.style.background = 'linear-gradient(#9fc4dc, #c6dbe4 45%, #2f4d33 45%, #22382a)';
    const r = this.game.renderer;
    const row = el('div', 'row');
    for (let i = 0; i < 3; i++) row.appendChild(fitSprite(r.clumps[(px_ * 3 + py + i * 5) % 16].cv, 44, 44, 2));
    hero.appendChild(row);
    const missing = RES_KEYS.filter((k) => (cost[k] ?? 0) > w.res[k]).map((k) => `${fmt((cost[k] ?? 0) - w.res[k])} ${RES_NAMES[k].toLowerCase()}`);
    this.open('plot', 'Wild Forest', [
      hero,
      el('div', 'box',
        dtxt('Old trees crowd this patch of land. Clear them to make room for your village to grow.', { wrap: contentW() }),
        el('div', 'row between', el('div', 'row', ico('tree'), dtxt('Timber from clearing')), dtxt(`about ${Math.round(info.timber * 0.78 * 0.4)} wood`)),
        el('div', 'row between', el('div', 'row', ico('stone'), dtxt('Boulders')), dtxt(info.rocks ? `${info.rocks}` : 'none')),
        el('div', 'row between', el('div', 'row', ico('road'), dtxt('Water tiles')), dtxt(info.water ? `${info.water}` : 'none')),
      ),
      el('div', 'box', el('div', 'center', dtxt('Cost to clear', { scale: 1 })), costRow(cost, w.res)),
      can
        ? btn([ico('tree', 2), ltxt('Clear the forest')], () => {
            if (w.unlockPlot(px_, py)) { this.close(); }
          }, 'green wide')
        : el('div', 'box', dtxt(`You still need ${missing.join(' and ')}.`, { wrap: contentW(), color: '#b4453a' })),
    ]);
  }

  // ---------------------------------------------------------------- overview
  overview() {
    this.root.style.background = '';
    const w = this.game.world;
    const s = w.stats();
    const line = (icon: string, label: string, value: string, color?: string) =>
      el('div', 'row between', el('div', 'row', ico(icon), dtxt(label)), dtxt(value, { color }));
    const inc = (k: keyof Res) => {
      const v = w.lastIncome[k];
      return `${fmt(w.res[k])}  (${v >= 0 ? '+' : ''}${v.toFixed(1)} / day)`;
    };
    this.open('overview', 'Village', [
      el('div', 'box',
        line('gold', 'Gold', inc('gold')), line('wood', 'Wood', inc('wood')),
        line('stone', 'Stone', inc('stone')), line('food', 'Food', inc('food'), w.hungry ? '#b4453a' : undefined)),
      el('div', 'box',
        line('pop', 'Villagers', `${w.pop}`), line('home', 'Homes', `${s.housing}`),
        line('workers', 'Jobs', `${s.jobs}  (${Math.round(s.staffing * 100)}% staffed)`),
        line('happy', 'Happiness', `${w.happiness}%`), line('gold', 'Taxes', `${w.taxRate().toFixed(2)} gold / villager`)),
      el('div', 'box', dtxt(this.tip(), { wrap: contentW() })),
    ]);
  }

  private tip(): string {
    const w = this.game.world, s = w.stats();
    if (s.housing === 0) return 'Tip: build a Cottage next to a road so villagers can move in.';
    if (w.hungry) return 'Tip: your pantry is empty. Wheat farms feed the village; windmills and the wizard make them better.';
    if (s.staffing < 1) return 'Tip: there are more jobs than villagers. Build more homes so every workplace is staffed.';
    if (w.happiness < 60) return 'Tip: wells, gardens, shrines and chapels make villagers happier, so they move in faster and pay more tax.';
    if (w.res.food < w.pop * 2) return 'Tip: winter is long. Save up food while the summer harvest is good.';
    return 'Tip: tap the signposts at the forest edge to clear new land for your village.';
  }

  // ---------------------------------------------------------------- menu
  menu() {
    this.root.style.background = '';
    let saved = false;
    const saveBtn = btn([ico('save', 2), ltxt('Save village')], () => {
      this.game.save();
      if (!saved) { saved = true; saveBtn.replaceChildren(ico('check', 2), ltxt('Saved!')); }
    }, 'wide');
    this.open('menu', 'Menu', [
      btn([ico('play', 2), ltxt('Back to village')], () => this.close(), 'gold wide'),
      btn([ico('pop', 2), ltxt('Overview')], () => this.overview(), 'wide'),
      btn([ico('star', 2), ltxt('How to play')], () => this.help(), 'wide'),
      saveBtn,
      btn([ico('home', 2), ltxt('New village')], () => this.confirmNew(), 'wide'),
    ]);
  }

  help() {
    this.root.style.background = '';
    const p = (s: string) => el('div', 'box', dtxt(s, { wrap: contentW() }));
    this.open('help', 'How to play', [
      p('Drag with one finger to look around. Pinch to zoom.'),
      p('Tap Build to choose something. Tap the map to move it, then tap the tick to place it.'),
      p('Most buildings need a road beside them. Lay roads from the Tools tab.'),
      p('Cottages bring villagers. Villagers pay taxes and work at farms, lumber camps and quarries.'),
      p('Farms grow food in spring, summer and autumn. Stock up before winter!'),
      p('Wells, gardens, shrines and chapels make villagers happy. Happy villages grow faster.'),
      p('Tap a signpost at the forest edge to clear more land.'),
      p('There is no rush. Hearthwood saves itself every day.'),
    ]);
  }
}
