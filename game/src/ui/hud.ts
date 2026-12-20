// Always-visible HUD (landscape): resource bar, calendar, bottom action bar, toast line.
import { HUD_RES, RES_RANK, RANKS, SEASONS } from '../world/defs';
import { btn, el, fmt, ico, txt, costRow, uiScale } from './dom';
import type { Game } from '../game';

export class Hud {
  root: HTMLElement;
  private top: HTMLElement;
  private cal: HTMLElement;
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
    this.cal = el('div', 'daybar panel');
    this.cal.addEventListener('click', () => game.screens.overview());
    this.bottom = el('div', 'bottombar');
    this.toastEl = el('div', 'toast panel');
    this.toastEl.style.opacity = '0';
    this.root.append(this.top, this.cal, this.bottom, this.toastEl);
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
      const warn = (k === 'food' && w.hungry) || (k === 'bread' && !w.breadOk) || (k === 'cloth' && !w.clothOk);
      const color = warn ? '#ff8a7a' : k === 'happy' ? (w.happiness >= 70 ? '#b6f08e' : w.happiness < 40 ? '#ff8a7a' : '#fbf0d2') : '#fbf0d2';
      c.slot.replaceChildren(txt(vals[k], { color }));
    }
    const cal = `${RANKS[w.rank].name} · ${SEASONS[w.season]} ${w.dayOfSeason} · Year ${w.year}`;
    if (cal !== this.calLast) {
      this.calLast = cal;
      this.cal.replaceChildren(ico(['flower', 'sun', 'leaf', 'snow'][w.season]), txt(cal));
      this.placeCal();
    }
    this.renderBar();
  }

  private placeCal() {
    this.cal.style.top = `calc(${this.top.getBoundingClientRect().height}px + var(--u) * 4)`;
  }

  /** rebuild the bottom bar when the mode or speed changes */
  renderBar(force = false) {
    const g = this.game, m = g.mode, w = g.world;
    const key = `${m.kind}:${'def' in m ? m.def.id : ''}:${w.speed}:${m.kind === 'place' ? g.ghostOk : ''}`;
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
        el('div', 'row'),
        el('div', 'mid', el('div', 'panel hint', el('div', 'row', ico(m.def.tool === 'road' ? 'road' : m.def.tool === 'tree' ? 'tree' : 'shovel'), txt(hint)))),
        btn([ico('check', 2), txt('Done', { scale: 2 })], () => g.setMode({ kind: 'normal' }), 'green bigbtn'),
      );
    }
  }
}
