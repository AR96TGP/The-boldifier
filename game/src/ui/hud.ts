// Always-visible HUD (landscape): resource bar, calendar, bottom action bar, toast line.
import { HUD_RES, RES_RANK, RANKS, SEASONS, BLESSINGS, WONDERS } from '../world/defs';
import { GOALS } from '../world/goals';
import { btn, el, fmt, ico, txt, costRow, uiScale } from './dom';
import type { Game } from '../game';

export class Hud {
  root: HTMLElement;
  private top: HTMLElement;
  private cal: HTMLElement;
  private left: HTMLElement;
  private tracker: HTMLElement;
  private visitorChip: HTMLElement;
  private trackerLast = '';
  private visitorLast = '';
  private bottom: HTMLElement;
  private toastEl: HTMLElement;
  private toastTimer = 0;
  private chips = new Map<string, { chip: HTMLElement; slot: HTMLElement; last: string }>();
  private calLast = '';
  private barKey = '';
  private rankShown = -1;

  constructor(private game: Game) {
    this.root = document.getElementById('hud')!;
    this.top = el('div', 'topbar panel');
    for (const k of [...HUD_RES, 'pop', 'happy']) {
      const slot = el('span');
      const chip = el('div', 'chip', ico(k === 'pop' ? 'pop' : k === 'happy' ? 'happy' : k), slot);
      this.top.appendChild(chip);
      this.chips.set(k, { chip, slot, last: '' });
    }
    this.top.addEventListener('click', () => game.screens.overview());
    this.cal = el('div', 'panel hudbox');
    this.cal.addEventListener('click', () => game.screens.overview());
    this.tracker = el('div', 'panel hudbox');
    this.tracker.addEventListener('click', () => game.screens.goals());
    this.visitorChip = el('div', 'panel hudbox gold');
    this.visitorChip.style.display = 'none';
    this.tracker.style.display = 'none';
    this.visitorChip.addEventListener('click', () => game.screens.visitor());
    this.left = el('div', 'leftstack', this.cal, this.tracker, this.visitorChip);
    this.bottom = el('div', 'bottombar');
    this.toastEl = el('div', 'toast panel');
    this.toastEl.style.opacity = '0';
    this.root.append(this.top, this.left, this.bottom, this.toastEl);
  }

  setVisible(v: boolean) { this.root.style.display = v ? '' : 'none'; }

  toast(msg: string) {
    this.toastEl.replaceChildren(txt(msg, { wrap: Math.min(260, Math.floor((window.innerWidth * 0.7) / uiScale())), center: true }));
    this.toastEl.style.opacity = '1';
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (this.toastEl.style.opacity = '0'), 2800);
  }

  update() {
    const w = this.game.world;
    const s = w.stats();
    if (this.rankShown !== w.rank) {
      this.rankShown = w.rank;
      for (const k of HUD_RES) this.chips.get(k)!.chip.style.display = RES_RANK[k] <= w.rank ? '' : 'none';
      this.calLast = '';
    }
    const vals: Record<string, string> = { pop: `${w.pop}/${s.housing}`, happy: `${w.happiness}%` };
    for (const k of HUD_RES) vals[k] = fmt(w.res[k]);
    for (const [k, c] of this.chips) {
      if (c.last === vals[k]) continue;
      c.last = vals[k];
      const warn = (k === 'food' && w.hungry) || (k === 'bread' && !w.breadOk) || (k === 'cloth' && !w.clothOk) || (k === 'gold' && w.unpaid);
      const color = warn ? '#ff8a7a' : k === 'happy' ? (w.happiness >= 70 ? '#b6f08e' : w.happiness < 40 ? '#ff8a7a' : '#fbf0d2') : '#fbf0d2';
      c.slot.replaceChildren(txt(vals[k], { color }));
    }
    const buffKey = w.buffs.map((b) => b.id + b.days).join(',');
    const cal = `${RANKS[w.rank].name} · ${SEASONS[w.season]} ${w.dayOfSeason} · Year ${w.year}|${buffKey}`;
    if (cal !== this.calLast) {
      this.calLast = cal;
      const kids: Node[] = [ico(['flower', 'sun', 'leaf', 'snow'][w.season]), txt(cal.split('|')[0])];
      for (const b of w.buffs) kids.push(ico(b.id === 'festival' ? 'star' : BLESSINGS.find((x) => x.id === b.id)?.icon ?? 'star'));
      this.cal.replaceChildren(...kids);
      this.placeCal();
    }
    // goal tracker
    let goal = '';
    if (w.goal < GOALS.length) {
      const g = GOALS[w.goal];
      goal = `${g.text}${g.progress ? '  ' + g.progress(w) : ''}`;
    } else {
      const next = RANKS[w.rank + 1];
      if (next) goal = `${next.name}: ${Math.min(w.pop, next.pop)}/${next.pop} villagers` + (next.houses ? `, ${Math.min(s.houses, next.houses)}/${next.houses} houses` : '') + (next.manors ? `, ${Math.min(s.manors, next.manors)}/${next.manors} manors` : '');
      else goal = this.wonderGoal();
    }
    if (goal !== this.trackerLast) {
      this.trackerLast = goal;
      this.tracker.style.display = goal ? '' : 'none';
      this.tracker.replaceChildren(ico(w.goal < GOALS.length ? 'flag' : 'crown'), txt(goal, { color: '#f4d27a' }));
    }
    const v = w.visitor;
    const vk = v ? `${v.kind}${v.days}` : '';
    if (vk !== this.visitorLast) {
      this.visitorLast = vk;
      this.visitorChip.style.display = v ? '' : 'none';
      if (v) this.visitorChip.replaceChildren(ico(v.kind === 'merchant' ? 'cart' : 'hat'), txt(v.kind === 'merchant' ? `Merchant · ${v.days} days` : `Wizard · ${v.days} days`));
    }
    this.renderBar();
  }

  /** in a city the tracker follows the wonders */
  private wonderGoal(): string {
    const w = this.game.world;
    const all = [...w.buildings.values()].filter((b) => w.isWonder(b));
    const b = all.find((x) => w.nextStage(x));
    if (b) return `${w.nameOf(b)}: stage ${w.level(b)}/${WONDERS[b.type].length}${b.done !== undefined ? `, ${Math.max(1, b.done - w.day)} day${b.done - w.day <= 1 ? '' : 's'} left` : ' is waiting'}`;
    return all.length < Object.keys(WONDERS).length ? 'Build a Wonder' : '';
  }

  private placeCal() {
    this.left.style.top = `calc(${this.top.getBoundingClientRect().height}px + var(--u) * 4)`;
  }

  /** rebuild the bottom bar when the mode or speed changes */
  renderBar(force = false) {
    const g = this.game, m = g.mode, w = g.world;
    const key = `${m.kind}:${'def' in m ? m.def.id : ''}:${w.speed}:${m.kind === 'place' ? g.ghostOk : ''}:${w.goal < 4}:${g.plan.size}:${g.xray}:${Math.floor(w.res.gold)}`;
    if (key === this.barKey && !force) return;
    this.barKey = key;
    this.placeCal();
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
    } else if (m.kind === 'place') {
      b.append(
        btn([ico('cross', 2)], () => g.setMode({ kind: 'normal' }), 'red bigbtn'),
        el('div', 'mid', el('div', 'panel hint', el('div', 'row', txt(m.def.name), costRow(w.price(m.def.cost), w.res, false)))),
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
