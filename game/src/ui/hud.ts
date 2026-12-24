// Always-visible HUD (landscape): a one-row strip of resources, small icons for goals, visitors and
// news at the edges, the bottom buttons, and a short answer line for things the player just did.
import { BUILDINGS, CATEGORIES, HUD_RES, RES_KEYS, RES_RANK, RANKS, WONDERS, type BuildingDef, type Category, type Res } from '../world/defs';
import { GOALS } from '../world/goals';
import { askReady } from '../world/requests';
import { btn, el, fmt, safeBottom, uiHooks, ico, say, thumb, tiny, txt, uiScale } from './dom';
import { helps } from '../world/friends';
import type { Game } from '../game';

export class Hud {
  root: HTMLElement;
  private top: HTMLElement;
  private left: HTMLElement;
  private tracker: HTMLElement;
  private visitorChip: HTMLElement;
  private trackerLast = '';
  private visitorLast = '';
  private bottom: HTMLElement;
  /** the building shelf: what is in the hand, the groups, and everything in the open group */
  private shelf: HTMLElement;
  private shelfTop = el('div', 'shelftop');
  private shelfTabs = el('div', 'shelftabs');
  private shelfRow = el('div', 'shelfrow');
  private shelfKeys = ['', '', ''];
  private rowAt: Partial<Record<Category, number>> = {};
  private toastEl: HTMLElement;
  private toastTimer = 0;
  private chips = new Map<string, { chip: HTMLElement; slot: HTMLElement; last: string }>();
  private season: HTMLElement;
  private seasonLast = -1;
  private bell: HTMLElement;
  private bellLast = '';
  private barWidth = '';
  private barKey = '';
  private rankShown = -1;

  constructor(private game: Game) {
    this.root = document.getElementById('hud')!;
    this.top = el('div', 'topbar panel');
    this.season = el('div', 'chip');
    this.top.appendChild(this.season);
    for (const k of [...HUD_RES, 'pop', 'happy']) {
      const slot = el('span');
      const chip = el('div', 'chip', ico(k === 'pop' ? 'pop' : k === 'happy' ? 'happy' : k), slot);
      chip.addEventListener('click', (e) => { e.stopPropagation(); if (k === 'pop') game.screens.overview(); else if (k === 'happy') game.screens.happiness(); else game.screens.resource(k as keyof Res); });
      this.top.appendChild(chip);
      this.chips.set(k, { chip, slot, last: '' });
    }
    this.top.addEventListener('click', () => game.screens.overview());
    this.tracker = el('div', 'panel hudbox');
    this.tracker.addEventListener('click', () => game.screens.goals());
    this.bell = el('div', 'panel hudbox bell');
    this.bell.addEventListener('click', () => game.screens.news());
    this.visitorChip = el('div', 'panel hudbox gold');
    this.visitorChip.style.display = 'none';
    this.tracker.style.display = 'none';
    this.visitorChip.addEventListener('click', () => game.screens.visitor());
    this.left = el('div', 'leftstack', this.tracker, this.visitorChip);
    this.bottom = el('div', 'bottombar');
    this.shelf = el('div', 'shelf', this.shelfTop, this.shelfTabs, this.shelfRow);
    this.shelfRow.addEventListener('scroll', () => { this.rowAt[game.shelfTab] = this.shelfRow.scrollLeft; }, { passive: true });
    this.toastEl = el('div', 'toast panel');
    this.toastEl.style.opacity = '0';
    this.root.append(this.top, this.left, this.bell, this.bottom, this.shelf, this.toastEl);
  }

  setVisible(v: boolean) { this.root.style.display = v ? '' : 'none'; }

  toast(msg: string) {
    this.toastEl.replaceChildren(txt(msg, { wrap: Math.floor((window.innerWidth * 0.55) / uiScale()) }));
    this.toastEl.style.opacity = '1';
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (this.toastEl.style.opacity = '0'), 2200);
  }

  update() {
    const w = this.game.world;
    if (this.rankShown !== w.rank) {
      this.rankShown = w.rank;
      for (const k of HUD_RES) this.chips.get(k)!.chip.style.display = RES_RANK[k] <= w.rank ? '' : 'none';
    }
    const vals: Record<string, string> = { pop: tiny(w.pop), happy: `${w.happiness}%` };
    for (const k of HUD_RES) vals[k] = tiny(w.res[k]);
    for (const [k, c] of this.chips) {
      const warn = (k === 'food' && w.hungry) || (k === 'bread' && !w.breadOk) || (k === 'cloth' && !w.clothOk) || (k === 'gold' && w.unpaid);
      const key = vals[k] + (warn ? '!' : '');
      if (c.last === key) continue;
      c.last = key;
      const color = warn ? '#ff8a7a' : k === 'happy' ? (w.happiness >= 70 ? '#b6f08e' : w.happiness < 40 ? '#ff8a7a' : '#fbf0d2') : '#fbf0d2';
      c.slot.replaceChildren(txt(vals[k], { color }));
    }
    if (this.seasonLast !== w.season) { this.seasonLast = w.season; this.season.replaceChildren(ico(['flower', 'sun', 'leaf', 'snow'][w.season])); }
    this.fitTop([...this.chips.values()].map((c) => c.last.length).join() + w.rank);
    const bk = `${w.unread}${w.unreadBad}`;
    if (bk !== this.bellLast) {
      // a new number makes the bell swing once
      const more = this.bellLast !== '' && w.unread > 0;
      this.bellLast = bk;
      this.bell.replaceChildren(ico('bell', 2), ...(w.unread ? [el('div', 'badge' + (w.unreadBad ? ' bad' : ''), txt(w.unreadBad ? '!' : `${Math.min(99, w.unread)}`, { shadow: null }))] : []));
      this.bell.classList.remove('ring');
      if (more) { void this.bell.offsetWidth; this.bell.classList.add('ring'); }
    }
    // goal tracker
    let goal = '';
    if (w.goal < GOALS.length) {
      const g = GOALS[w.goal];
      goal = `${g.text}${g.progress ? '  ' + g.progress(w) : ''}`;
    }
    // new players see the goal in words; later it is just a crown, with a mark when somebody can be helped
    const words = w.goal < GOALS.length, ready = !words && (askReady(w) || this.wonderReady());
    const gk = `${words ? goal : ''}${ready}`;
    if (gk !== this.trackerLast) {
      this.trackerLast = gk;
      this.tracker.style.display = '';
      this.tracker.replaceChildren(...(words ? [ico('flag'), txt(goal, { color: '#f4d27a' })] : [ico('crown', 2), ...(ready ? [el('div', 'badge', txt('!', { shadow: null }))] : [])]));
      this.tracker.classList.toggle('icon', !words);
    }
    const v = w.visitor;
    const vk = v ? `${v.kind}${v.days}` : '';
    if (vk !== this.visitorLast) {
      this.visitorLast = vk;
      this.visitorChip.style.display = v ? '' : 'none';
      if (v) this.visitorChip.replaceChildren(ico(v.kind === 'merchant' ? 'cart' : 'hat', 2));
    }
    this.renderBar();
  }

  /** a wonder's next stage can be paid for right now */
  private wonderReady(): boolean {
    const w = this.game.world;
    for (const b of w.buildings.values()) { const st = w.isWonder(b) && b.done === undefined && w.nextStage(b); if (st && w.isActive(b) && w.canAfford(w.price(st.cost))) return true; }
    return false;
  }
  /** the strip always stays on one row: it is drawn smaller, a screen pixel at a time, until it fits */
  private fitTop(key: string) {
    if (key === this.barWidth || !this.top.clientWidth) return;
    this.barWidth = key;
    const dpr = window.devicePixelRatio || 1, step = 1 / dpr;
    for (let u = uiScale() - (dpr > 1 ? step : 0); ; u -= step) {
      this.top.style.setProperty('--u', u + 'px');
      if (u - step < 0.9 || this.top.scrollWidth <= this.top.clientWidth) break;
    }
    this.placeSides();
  }
  resized() { this.barWidth = ''; this.renderBar(true); }

  private placeSides() {
    const h = `calc(${this.top.getBoundingClientRect().height}px + var(--u) * 5)`;
    this.left.style.top = this.bell.style.top = this.toastEl.style.top = h;
  }

  /** how much of the screen the shelf takes, in CSS pixels */
  shelfHeight(): number { return uiScale() * (this.game.shelfDown ? 21 : 61) + safeBottom(); }

  /** the line above the shelf: what you hold, and what is good or wrong about this spot */
  private shelfHint(): HTMLElement {
    const g = this.game, m = g.mode, w = g.world, held = g.carried, def = held ?? (m.kind === 'choose' ? m.look : m.kind === 'paint' ? m.def : undefined);
    if (!def) return el('div', 'panel hint', say(m.kind === 'move' ? 'Tap a building to pick it up' : 'What would you like to build?'));
    let icon = '', line = '', cls = '';
    const why = m.kind === 'choose' ? g.whyNot(def) : null, problem = held ? g.ghostProblem() : null, n = g.plan.size;
    if (m.kind === 'paint') {
      const cost = g.planCost(), noun = def.tool === 'road' ? 'road' : def.tool === 'bulldoze' ? 'tile' : 'tree';
      const pay = RES_KEYS.filter((k) => (cost as Partial<Res>)[k]).map((k) => `${fmt((cost as Partial<Res>)[k]!)} ${k}`).join(', ');
      line = !n ? (def.tool === 'road' ? 'Drag to draw roads, then tap the tick' : def.tool === 'bulldoze' ? 'Drag over what to clear, then tap the tick' : 'Tap where to plant, then tap the tick') : `${n} ${noun}${n === 1 ? '' : 's'}${pay ? ` for ${pay}` : ''}`;
    } else if (why) { icon = 'lock'; line = why; cls = 'bad'; }
    else if (problem) { icon = 'warn'; line = problem; cls = 'bad'; }
    else if (g.ghostFriends.length) {
      const f = g.ghostFriends, own = f.filter((x) => helps(x.help)), names = (own.length ? own : f).map((x) => x.name.toLowerCase());
      icon = 'happy'; line = own.length ? `Likes ${and(names)}` : `Good for ${and(names)}`; cls = 'love';
    } else line = def.gives ?? '';
    const box = el('div', 'panel hint', el('div', 'words', say(m.kind === 'move' && m.b ? w.nameOf(m.b) : def.name, 'b'), el('div', 'row', icon ? ico(icon) : null, say(line, cls))));
    // the whole line opens the page about it
    if (def.id !== 'bulldoze' && def.id !== 'move') { box.append(ico('book')); box.classList.add('tap'); box.addEventListener('click', () => g.screens.page(def.id)); }
    return box;
  }

  private chip(def: BuildingDef, on: boolean): HTMLElement {
    const g = this.game, w = g.world, why = g.whyNot(def), built = !!def.unique && w.count(def.id) > 0, cost = w.price(def.cost), keys = RES_KEYS.filter((k) => cost[k]);
    const pic = def.tool && def.tool !== 'tree' ? ico(def.tool === 'bulldoze' ? 'shovel' : def.tool, 1.7) : thumb(g.renderer.previewFor(def), 46, 20);
    const foot = why ? el('div', 'row pay', ico(built ? 'check' : 'lock'), say(built ? 'You have it' : def.find ? 'Not found yet' : RANKS[def.rank].name))
      : el('div', 'row pay', ...(keys.length ? keys.map((k) => el('div', 'row', ico(k, 0.6), say(tinier(cost[k]!), cost[k]! > w.res[k] ? 'num bad' : 'num'))) : [say('Free', 'num')]));
    const c = el('div', 'chipcard' + (on ? ' on' : '') + (why ? ' off' : ''), el('div', 'pic', pic), say(SHORT[def.id] ?? def.name, 'b'), foot);
    c.dataset.id = def.id;
    c.addEventListener('click', () => { uiClick(); g.pick(def); });
    return c;
  }

  private renderShelf(force = false) {
    const g = this.game, m = g.mode, w = g.world, open = m.kind !== 'normal';
    this.root.classList.toggle('building', open);
    this.root.classList.toggle('down', g.shelfDown);
    if (!open) { this.shelfKeys = ['', '', '']; return; }
    const sel = m.kind === 'place' || m.kind === 'paint' ? m.def.id : m.kind === 'move' ? 'move' : m.kind === 'choose' ? m.look?.id ?? '' : '';
    if (g.shelfTab === 'rare' && w.rank < 4 && !w.finds.length) g.shelfTab = 'homes';
    const top = [m.kind, sel, m.kind === 'move' ? m.b?.id : '', g.carried ? `${g.ghostOk}${g.ghostProblem()}${g.ghostFriends.map((f) => f.side)}` : '', g.plan.size].join('|');
    if (force || top !== this.shelfKeys[0]) {
      this.shelfKeys[0] = top;
      const ready = g.carried ? g.ghostOk : g.plan.size > 0, hand = !!g.carried || m.kind === 'paint';
      this.shelfTop.replaceChildren(
        btn([ico('cross', 2)], () => g.stopBuilding(), 'red bigbtn'), this.shelfHint(),
        hand ? btn([ico('check', 2)], () => (m.kind === 'paint' ? g.confirmPlan() : g.confirmPlace()), (ready ? 'green' : 'disabled') + ' bigbtn') : el('div', 'bigbtn'));
    }
    const tabs = `${g.shelfTab}${w.rank >= 4 || w.finds.length > 0}${g.shelfDown}`;
    if (force || tabs !== this.shelfKeys[1]) {
      this.shelfKeys[1] = tabs;
      const cats = [CATEGORIES[CATEGORIES.length - 1], ...CATEGORIES.slice(0, -1)].filter((c) => c.id !== 'rare' || w.rank >= 4 || w.finds.length);
      this.shelfTabs.replaceChildren(el('div', 'list', ...cats.map((c) => { const t = el('button', 'shelftab' + (c.id === g.shelfTab ? ' on' : ''), say(c.name, 'b')); t.addEventListener('click', () => { uiClick(); g.shelfTab = c.id; g.shelfDown = false; this.renderShelf(); }); return t; })),
        btn([ico(g.shelfDown ? 'up' : 'down', 1)], () => { g.shelfDown = !g.shelfDown; this.renderShelf(); }, 'slide'));
      this.shelfTabs.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const items = BUILDINGS.filter((d) => d.category === g.shelfTab && !d.hidden);
    const row = g.shelfTab + sel + w.season + items.map((d) => { const c = w.price(d.cost); return `${g.whyNot(d) ?? ''}${RES_KEYS.map((k) => (c[k] ? `${c[k]}${c[k]! > w.res[k]}` : '')).join('')}`; }).join('|');
    if (force || row !== this.shelfKeys[2]) {
      const same = this.shelfKeys[2].startsWith(g.shelfTab), first = this.shelfKeys[2] === '';
      this.shelfKeys[2] = row;
      const at = this.rowAt[g.shelfTab] ?? 0;
      this.shelfRow.replaceChildren(...items.map((d) => this.chip(d, d.id === sel)));
      this.shelfRow.scrollLeft = at;
      if (first || !same) this.shelfRow.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  /** rebuild the bottom bar when the mode or speed changes */
  renderBar(force = false) {
    const g = this.game, m = g.mode, w = g.world;
    this.renderShelf(force);
    const key = `${m.kind === 'normal'}:${w.speed}:${w.goal < 4}:${g.xray}`;
    if (key === this.barKey && !force) return;
    this.barKey = key;
    this.placeSides();
    const b = this.bottom;
    b.replaceChildren();
    if (m.kind === 'normal') {
      const speedIcon = w.speed === 0 ? 'pause' : w.speed === 1 ? 'play' : 'fast';
      b.append(
        el('div', 'row',
          btn([ico('menu', 2)], () => g.screens.menu(), 'bigbtn'),
          btn([ico(speedIcon, 2)], () => g.cycleSpeed(), 'bigbtn'),
          btn([ico('eye', 2)], () => g.toggleXray(), (g.xray ? 'gold ' : '') + 'bigbtn'),
        ),
        btn([ico('build', 2), txt('Build', { scale: 2 })], () => g.openShelf(), 'gold bigbtn' + (w.goal < 4 ? ' pulse' : '')),
      );
    }
  }
}

const uiClick = () => uiHooks.click();
/** short names for the small cards */
const SHORT: Record<string, string> = { veg: 'Vegetables', lantern: 'Bench, Lantern', cattle: 'Cattle Farm', bulldoze: 'Clear Land', move: 'Move', road: 'Road' };
const and = (l: string[]) => (l.length > 2 ? `${l.slice(0, 2).join(', ')} and ${l.length - 2} more` : l.join(' and '));
const tinier = (n: number) => (n < 10000 ? n.toLocaleString('en-US') : tiny(n));
