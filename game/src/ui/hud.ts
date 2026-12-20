// Always-visible HUD: resource bar, calendar, bottom action bar, toast line.
import { SEASONS } from '../world/defs';
import { btn, el, fmt, ico, txt, costRow } from './dom';
import type { Game } from '../game';

export class Hud {
  root: HTMLElement;
  private top: HTMLElement;
  private cal: HTMLElement;
  private bottom: HTMLElement;
  private toastEl: HTMLElement;
  private toastTimer = 0;
  private chips = new Map<string, { slot: HTMLElement; last: string }>();
  private calLast = '';
  private barKey = '';

  constructor(private game: Game) {
    this.root = document.getElementById('hud')!;
    this.top = el('div', 'topbar panel');
    for (const k of ['gold', 'wood', 'stone', 'food', 'pop', 'happy']) {
      const slot = el('span');
      const chip = el('div', 'chip', ico(k), slot);
      this.top.appendChild(chip);
      this.chips.set(k, { slot, last: '' });
    }
    this.top.addEventListener('click', () => game.screens.overview());
    this.cal = el('div', 'daybar panel');
    this.bottom = el('div', 'bottombar');
    this.toastEl = el('div', 'toast panel');
    this.toastEl.style.opacity = '0';
    this.root.append(this.top, this.cal, this.bottom, this.toastEl);
  }

  setVisible(v: boolean) { this.root.style.display = v ? '' : 'none'; }

  toast(msg: string) {
    this.toastEl.replaceChildren(txt(msg, { wrap: Math.min(220, Math.floor(window.innerWidth * 0.8 / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')))), center: true }));
    this.toastEl.style.opacity = '1';
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (this.toastEl.style.opacity = '0'), 2600);
  }

  update() {
    const w = this.game.world;
    const s = w.stats();
    const vals: Record<string, string> = {
      gold: fmt(w.res.gold), wood: fmt(w.res.wood), stone: fmt(w.res.stone), food: fmt(w.res.food),
      pop: `${w.pop}/${s.housing}`, happy: `${w.happiness}%`,
    };
    for (const [k, c] of this.chips) {
      if (c.last === vals[k]) continue;
      c.last = vals[k];
      const color = k === 'food' && w.hungry ? '#ff8a7a' : k === 'happy' ? (w.happiness >= 70 ? '#b6f08e' : w.happiness < 40 ? '#ff8a7a' : '#fbf0d2') : '#fbf0d2';
      c.slot.replaceChildren(txt(vals[k], { color }));
    }
    const cal = `${SEASONS[w.season]} ${w.dayOfSeason} · Year ${w.year}`;
    if (cal !== this.calLast) {
      this.calLast = cal;
      this.cal.replaceChildren(ico(['flower', 'sun', 'leaf', 'snow'][w.season]), txt(cal));
      // keep calendar below the (possibly wrapped) top bar
      this.cal.style.top = `calc(${this.top.getBoundingClientRect().height}px + var(--u) * 5)`;
    }
    this.renderBar();
  }

  /** rebuild the bottom bar when the mode or speed changes */
  renderBar(force = false) {
    const g = this.game, m = g.mode, w = g.world;
    const key = `${m.kind}:${'def' in m ? m.def.id : ''}:${w.speed}:${m.kind === 'place' ? g.ghostOk : ''}`;
    if (key === this.barKey && !force) return;
    this.barKey = key;
    this.cal.style.top = `calc(${this.top.getBoundingClientRect().height}px + var(--u) * 5)`;
    const b = this.bottom;
    b.replaceChildren();
    if (m.kind === 'normal') {
      const speedIcon = w.speed === 0 ? 'pause' : w.speed === 1 ? 'play' : 'fast';
      b.append(
        el('div', 'row',
          btn([ico('menu', 2)], () => g.screens.menu(), 'bigbtn'),
          btn([ico(speedIcon, 2)], () => g.cycleSpeed(), 'bigbtn'),
        ),
        btn([ico('build', 2), txt('Build', { scale: 2 })], () => g.screens.build(), 'gold bigbtn'),
      );
    } else if (m.kind === 'place') {
      b.append(
        btn([ico('cross', 2)], () => g.setMode({ kind: 'normal' }), 'red bigbtn'),
        el('div', 'mid', el('div', 'panel hint', el('div', 'row', txt(m.def.name), costRow(m.def.cost, w.res, false)))),
        btn([ico('check', 2)], () => g.confirmPlace(), (g.ghostOk ? 'green' : 'disabled') + ' bigbtn'),
      );
    } else {
      const hint = m.def.tool === 'road' ? 'Drag to lay roads' : m.def.tool === 'bulldoze' ? 'Drag to clear land' : 'Tap to plant trees';
      b.append(
        el('div', 'mid', el('div', 'panel hint', el('div', 'row', ico(m.def.tool === 'road' ? 'road' : m.def.tool === 'tree' ? 'tree' : 'shovel'), txt(hint)))),
        btn([ico('check', 2), txt('Done', { scale: 2 })], () => g.setMode({ kind: 'normal' }), 'green bigbtn'),
      );
    }
  }
}
