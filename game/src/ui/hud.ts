// Always-visible HUD (landscape): a one-row strip of resources, small icons for goals, visitors and
// news at the edges, the bottom buttons, and a short answer line for things the player just did.
import { HUD_RES, RES_RANK, type Res } from '../world/defs';
import { GOALS } from '../world/goals';
import { askReady } from '../world/requests';
import { btn, el, ico, tiny, txt, costRow, uiScale } from './dom';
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
    this.toastEl = el('div', 'toast panel');
    this.toastEl.style.opacity = '0';
    this.root.append(this.top, this.left, this.bell, this.bottom, this.toastEl);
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

  /** the good neighbours of the spot under the building */
  private friendsHint(): HTMLElement | null {
    const f = this.game.ghostFriends;
    if (!f.length) return null;
    return el('div', 'row center', ico('happy'), txt(f.length > 2 ? `${f.length} good neighbours` : `Likes: ${f.map((x) => x.name.toLowerCase()).join(', ')}`, { color: '#f4a8b8' }));
  }

  /** rebuild the bottom bar when the mode or speed changes */
  renderBar(force = false) {
    const g = this.game, m = g.mode, w = g.world;
    const key = `${m.kind}:${'def' in m ? m.def.id : ''}:${w.speed}:${g.carried ? g.ghostOk : ''}:${m.kind === 'move' ? m.b?.id : ''}:${g.carried ? g.ghostFriends.map((f) => f.side).join() : ''}:${w.goal < 4}:${g.plan.size}:${g.xray}:${Math.floor(w.res.gold)}`;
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
        btn([ico('build', 2), txt('Build', { scale: 2 })], () => g.screens.build(), 'gold bigbtn' + (w.goal < 4 ? ' pulse' : '')),
      );
    } else if (m.kind === 'move') {
      b.append(
        btn([ico('cross', 2), ...(m.b ? [] : [txt('Done', { scale: 2 })])], () => g.cancelMove(), (m.b ? 'red' : '') + ' bigbtn'),
        el('div', 'mid', el('div', 'panel hint', m.b ? el('div', 'col tight', el('div', 'row center', txt(w.nameOf(m.b))), this.friendsHint()) : el('div', 'row', ico('move'), txt('Tap a building to pick it up')))),
        m.b ? btn([ico('check', 2)], () => g.confirmPlace(), (g.ghostOk ? 'green' : 'disabled') + ' bigbtn') : el('div', 'row'),
      );
    } else if (m.kind === 'place') {
      b.append(
        btn([ico('cross', 2)], () => g.setMode({ kind: 'normal' }), 'red bigbtn'),
        el('div', 'mid', el('div', 'panel hint', el('div', 'col tight', el('div', 'row center', txt(m.def.name), costRow(w.price(m.def.cost), w.res, false)), this.friendsHint()))),
        btn([ico('check', 2)], () => g.confirmPlace(), (g.ghostOk ? 'green' : 'disabled') + ' bigbtn'),
      );
    } else {
      const tool = m.def.tool;
      const n = g.plan.size;
      const icon = tool === 'road' ? 'road' : tool === 'tree' ? 'tree' : 'shovel';
      let hint: HTMLElement;
      if (!n) hint = el('div', 'row', ico(icon), txt(tool === 'road' ? 'Tap or drag to mark roads' : tool === 'bulldoze' ? 'Tap or drag to mark what to clear' : 'Tap to mark where to plant'));
      else {
        const noun = tool === 'road' ? 'road' : tool === 'bulldoze' ? 'tile' : 'tree';
        const cost = g.planCost();
        hint = el('div', 'row', ico(icon), txt(`${n} ${noun}${n === 1 ? '' : 's'} marked`), ...(cost.gold || cost.wood ? [costRow(cost, w.res, false)] : []));
      }
      b.append(
        btn([ico('cross', 2), ...(n ? [] : [txt('Done', { scale: 2 })])], () => g.cancelPlan(), (n ? 'red' : '') + ' bigbtn'),
        el('div', 'mid', el('div', 'panel hint', hint)),
        n ? btn([ico('check', 2), txt(tool === 'road' ? 'Build' : tool === 'bulldoze' ? 'Clear' : 'Plant', { scale: 2 })], () => g.confirmPlan(), 'green bigbtn')
          : el('div', 'row'),
      );
    }
  }
}
