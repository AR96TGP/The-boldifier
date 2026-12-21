// Full-screen pages (no pop-ups): title, build catalogue, building details, forest plots,
// village overview, rank-up celebration, menu, help. Laid out for landscape phones.
import {
  BUILDINGS, CATEGORIES, DEF, RES_KEYS, RES_NAMES, RES_RANK, SEASONS, FARM_SEASON_MULT, VEG_SEASON_MULT, FISH_SEASON_MULT,
  HOME_LEVELS, RANKS, BLESSINGS, BLESSING_DAYS, type Category, type Res,
} from '../world/defs';
import { GOALS } from '../world/goals';
import { audio } from '../audio/audio';
import * as ART from '../gfx/art';
import { btn, costRow, dtxt, el, fmt, ico, txt, ltxt, fitSprite, contentW } from './dom';
import type { Game } from '../game';

export class Screens {
  root: HTMLElement;
  private tab: Category = 'homes';
  current: string | null = null;
  private pendingRank: number[] = [];

  constructor(private game: Game) {
    this.root = document.getElementById('screen')!;
  }

  close() {
    this.root.classList.remove('open');
    this.root.style.background = '';
    this.root.replaceChildren();
    this.current = null;
    this.game.hud.setVisible(true);
    this.game.hud.renderBar(true);
    const r = this.pendingRank.shift();
    if (r !== undefined) this.rankUp(r);
  }

  private open(name: string, title: string, body: HTMLElement[], opts: { side?: HTMLElement; wide?: boolean } = {}) {
    this.current = name;
    this.root.style.background = '';
    const head = el('div', 'scr-head',
      btn([ico('back', 2)], () => this.close(), 'bigbtn'),
      el('div', 'title', txt(title, { scale: 2 })),
      el('div', 'spacer'),
    );
    const scroll = el('div', 'scr-body', el('div', 'stack' + (opts.wide ? ' wide' : ''), ...body));
    const main = opts.side ? el('div', 'scr-split', opts.side, scroll) : scroll;
    this.root.replaceChildren(head, main);
    this.root.classList.add('open');
    this.game.hud.setVisible(false);
  }

  /** two columns in landscape, one in portrait */
  private cols(a: HTMLElement[], b: HTMLElement[]) {
    return el('div', 'cols', el('div', 'col', ...a), el('div', 'col', ...b));
  }

  private line(icon: string, label: string, value: string, color?: string) {
    return el('div', 'row between', el('div', 'row', ico(icon), dtxt(label)), dtxt(value, { color }));
  }

  // ---------------------------------------------------------------- title
  title(hasSave: boolean) {
    this.current = 'title';
    this.game.hud.setVisible(false);
    const small = window.innerHeight < 500;
    const box = el('div', 'title-scr',
      txt('Hearthwood', { scale: small ? 4 : 6, color: '#f4d27a' }),
      txt('a cozy village in the woods', { scale: small ? 1 : 2 }),
      el('div', 'stack narrow',
        hasSave ? btn([ltxt('Continue', 40, true)], () => { this.close(); this.game.resume(); }, 'gold wide') : null,
        btn([ltxt(hasSave ? 'New village' : 'Begin', 40, true)], () => {
          if (hasSave) return this.confirmNew();
          this.close(); this.game.newGame();
        }, (hasSave ? '' : 'gold ') + 'wide'),
      ),
    );
    this.root.replaceChildren(box);
    this.root.classList.add('open');
    this.root.style.background = 'transparent';
  }

  private confirmNew() {
    this.open('confirm', 'New village', [
      el('div', 'box', dtxt('Start a brand new village? Your current village will be lost.', { wrap: contentW(false) })),
      el('div', 'cols',
        btn([ltxt('Yes, start fresh')], () => { this.close(); this.game.newGame(); }, 'red wide'),
        btn([ltxt('Keep my village')], () => this.close(), 'wide')),
    ]);
  }

  // ---------------------------------------------------------------- build catalogue
  build() {
    const w = this.game.world;
    const side = el('div', 'tabs');
    const grid = el('div', 'grid');
    const fill = () => {
      side.replaceChildren(...CATEGORIES.map((c) =>
        btn([ico(c.icon), txt(c.name)], () => { this.tab = c.id; fill(); }, 'tab' + (c.id === this.tab ? ' active' : ''))));
      grid.replaceChildren(...BUILDINGS.filter((b) => b.category === this.tab && !b.hidden).map((def) => {
        const locked = def.rank > w.rank;
        const can = !locked && w.canAfford(def.cost);
        const pic = el('div', 'pic');
        if (def.tool === 'road' || def.tool === 'bulldoze') pic.appendChild(ico(def.tool === 'road' ? 'road' : 'shovel', 4));
        else pic.appendChild(fitSprite(this.game.renderer.previewFor(def), 74, 46));
        const card = el('div', 'card' + (can ? '' : ' cant'), pic, dtxt(def.name, { center: true }));
        if (locked) card.appendChild(el('div', 'row', ico('lock'), dtxt(RANKS[def.rank].name, { color: '#7a5a3a' })));
        else card.appendChild(costRow(def.cost, w.res));
        const tags: string[] = [];
        if (def.housing) tags.push(`Homes ${def.housing}+`);
        if (def.workers) tags.push(`Jobs ${def.workers}`);
        if (def.happiness) tags.push(`Joy +${def.happiness}`);
        if (tags.length) card.appendChild(dtxt(tags.join('  '), { color: '#7a5a3a', center: true }));
        card.addEventListener('click', () => {
          if (locked) { this.info(def.id); return; }
          this.close();
          this.game.setMode(def.tool ? { kind: 'paint', def } : { kind: 'place', def });
        });
        return card;
      }));
    };
    fill();
    this.open('build', 'Build', [grid], { side, wide: true });
  }

  /** read-only info page for a building type (used for locked ones) */
  info(id: string) {
    const def = DEF.get(id)!;
    this.open('info', def.name, [
      this.cols(
        [el('div', 'hero', fitSprite(this.game.renderer.previewFor(def), 150, 80, 3))],
        [
          el('div', 'box', dtxt(def.desc, { wrap: contentW() })),
          el('div', 'box', el('div', 'row', ico('lock'), dtxt(`Unlocks when your settlement becomes a ${RANKS[def.rank].name}.`, { wrap: contentW() - 20 }))),
          btn([ltxt('Back to building')], () => this.build(), 'wide'),
        ],
      ),
    ]);
  }

  // ---------------------------------------------------------------- building details
  building(id: number) {
    const w = this.game.world;
    const b = w.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!;
    const lv = w.level(b);
    const isHome = w.isHome(b);
    const name = b.type === 'cottage' ? HOME_LEVELS[lv - 1].name : def.name;
    const preview = b.type === 'farm' || b.type === 'veg' ? 99 : b.variant;
    const hero = el('div', 'hero', fitSprite(this.game.renderer.buildingSprite(b.type, preview, lv).cv, 150, 84, 4));
    const lines: HTMLElement[] = [];
    const L = (i: string, l: string, v: string, c?: string) => lines.push(this.line(i, l, v, c));
    if (def.needsRoad) L('road', 'Road access', w.hasRoadAccess(b) ? 'Connected' : 'Needs a road!', w.hasRoadAccess(b) ? '#3c6a2a' : '#b4453a');
    if (isHome) {
      L('home', 'Homes for', `${w.housingOf(b)} villagers`);
      L('gold', 'Taxes', `${HOME_LEVELS[lv - 1].tax} gold each`);
      if (lv >= 2) L('bread', 'Bread', w.breadOk ? 'Well fed' : 'Out of bread!', w.breadOk ? '#3c6a2a' : '#b4453a');
      if (lv >= 3) L('cloth', 'Cloth', w.clothOk ? 'Well dressed' : 'Out of cloth!', w.clothOk ? '#3c6a2a' : '#b4453a');
    }
    const s = w.stats();
    const mine = w.staffMap().get(b.id) ?? 0;
    if (def.workers) L('workers', 'Workers', `${Math.round(mine * def.workers)} of ${def.workers}`, mine < 1 ? '#b4453a' : undefined);
    if (def.workers && mine < 1) lines.push(dtxt(w.pop < s.jobs ? 'Not enough villagers for every job. Food is always staffed first.' : 'Connect a road so workers can get here.', { wrap: contentW(), color: '#7a5a3a' }));
    if (def.happiness) L('happy', 'Happiness', `+${def.happiness}`);
    const out = w.output(b);
    for (const k of RES_KEYS) if (out.consumes[k]) L(k, 'Uses', `${(out.consumes[k]! * (def.workers ? mine : 1)).toFixed(1)} ${RES_NAMES[k].toLowerCase()} / day`, w.res[k] < 0.5 ? '#b4453a' : undefined);
    for (const k of RES_KEYS) if (out.produces[k]) L(k, 'Makes', `${(out.produces[k]! * (def.workers ? mine : 1)).toFixed(1)} ${RES_NAMES[k].toLowerCase()} / day`);
    const season = w.season, sIcon = ['flower', 'sun', 'leaf', 'snow'][season];
    if (b.type === 'farm') L(sIcon, `${SEASONS[season]} harvest`, `x${FARM_SEASON_MULT[season]}`);
    if (b.type === 'veg') L(sIcon, `${SEASONS[season]} harvest`, `x${VEG_SEASON_MULT[season]}`);
    if (b.type === 'fishing') L(sIcon, `${SEASONS[season]} catch`, `x${FISH_SEASON_MULT[season]}`);
    if ((b.type === 'farm' || b.type === 'veg') && w.near(b, 'wizard', 4)) L('star', 'Wizard magic', '+25%');
    if (b.type === 'lumber') L('tree', 'Trees nearby', `${w.countAround(b, 3, 'tree')}`);
    if (b.type === 'quarry') { const n = w.countAround(b, 3, 'rock'); L('stone', 'Boulders nearby', n ? `${n}` : 'None! Move closer', n ? undefined : '#b4453a'); }
    if (b.type === 'market') L('gold', 'Tax bonus', '+15%');

    const right: HTMLElement[] = [el('div', 'box', ...lines)];
    const up = w.upgradeChecks(b);
    if (up) {
      right.push(el('div', 'box',
        el('div', 'row', ico('star'), dtxt(`Grows into a ${up.to} when:`)),
        ...up.checks.map((c) => el('div', 'row between', el('div', 'row', ico(c.icon), dtxt(c.label)), ico(c.ok ? 'check' : 'cross')))));
    } else if (isHome && lv >= 3) {
      right.push(el('div', 'box', el('div', 'row', ico('crown'), dtxt('The finest home in the land!'))));
    }

    let armed = false;
    const refund: Partial<Res> = {};
    for (const k of RES_KEYS) if (def.cost[k]) refund[k] = Math.floor(def.cost[k]! / 2);
    const demo = btn([ltxt('Demolish')], () => {
      if (!armed) { armed = true; demo.replaceChildren(ltxt('Tap again to demolish')); return; }
      w.demolish(id);
      this.game.renderer.puff(b.tx, b.ty);
      this.close();
    }, 'red wide');
    right.push(el('div', 'section', el('div', 'center', el('div', 'row', dtxt('Refund:'), costRow(refund, null))), demo));

    this.open('building', name, [this.cols([hero, el('div', 'box', dtxt(def.desc, { wrap: contentW() }))], right)]);
  }

  // ---------------------------------------------------------------- forest plots
  plot(px_: number, py: number) {
    const w = this.game.world;
    const cost = w.nextPlotCost();
    const info = w.plotInfo(px_, py);
    const can = w.canAfford(cost);
    const hero = el('div', 'hero forest');
    const r = this.game.renderer;
    const row = el('div', 'row');
    for (let i = 0; i < 3; i++) row.appendChild(fitSprite(r.clumps[(px_ * 3 + py + i * 5) % 16].cv, 44, 44, 2));
    hero.appendChild(row);
    const missing = RES_KEYS.filter((k) => (cost[k] ?? 0) > w.res[k]).map((k) => `${fmt((cost[k] ?? 0) - w.res[k])} ${RES_NAMES[k].toLowerCase()}`);
    this.open('plot', 'Wild Forest', [
      this.cols(
        [hero, el('div', 'box', dtxt('Old trees crowd this patch of land. Clear them to make room for your village to grow.', { wrap: contentW() }))],
        [
          el('div', 'box',
            this.line('tree', 'Timber from clearing', `about ${Math.round(info.timber * 0.78 * 0.4)} wood`),
            this.line('stone', 'Boulders', info.rocks ? `${info.rocks}` : 'none'),
            this.line('water', 'Water tiles', info.water ? `${info.water}` : 'none')),
          el('div', 'box', el('div', 'center', dtxt('Cost to clear')), costRow(cost, w.res)),
          can
            ? btn([ico('tree', 2), ltxt('Clear the forest')], () => { if (w.unlockPlot(px_, py)) this.close(); }, 'green wide')
            : el('div', 'box', dtxt(`You still need ${missing.join(' and ')}.`, { wrap: contentW(), color: '#b4453a' })),
        ],
      ),
    ]);
  }

  // ---------------------------------------------------------------- overview
  overview() {
    const w = this.game.world;
    const s = w.stats();
    const inc = (k: keyof Res) => {
      const v = w.lastIncome[k];
      return `${fmt(w.res[k])}  (${v >= 0 ? '+' : ''}${v.toFixed(1)} / day)`;
    };
    const food = el('div', 'box',
      this.line('food', 'Food made yesterday', w.foodLog.made.toFixed(1)),
      this.line('pop', 'Food eaten yesterday', w.foodLog.eaten.toFixed(1), w.foodLog.made < w.foodLog.eaten ? '#b4453a' : undefined),
      dtxt('Vegetable farms and fishing huts make food. Wheat must become bread first.', { wrap: contentW(), color: '#7a5a3a' }));
    const resLines = RES_KEYS.filter((k) => RES_RANK[k] <= w.rank).map((k) =>
      this.line(k, RES_NAMES[k], inc(k), (k === 'food' && w.hungry) || (k === 'bread' && !w.breadOk) || (k === 'cloth' && !w.clothOk) ? '#b4453a' : undefined));
    const next = RANKS[w.rank + 1];
    const rankBox = el('div', 'box', el('div', 'row', ico('crown'), dtxt(`${RANKS[w.rank].name}`)));
    if (next) {
      rankBox.appendChild(dtxt(`To become a ${next.name}:`, { color: '#7a5a3a' }));
      rankBox.appendChild(el('div', 'row between', el('div', 'row', ico('pop'), dtxt(`${next.pop} villagers`)), ico(w.pop >= next.pop ? 'check' : 'cross')));
      if (next.houses) rankBox.appendChild(el('div', 'row between', el('div', 'row', ico('home'), dtxt(`${next.houses} Houses (${s.houses} now)`)), ico(s.houses >= next.houses ? 'check' : 'cross')));
      if (next.manors) rankBox.appendChild(el('div', 'row between', el('div', 'row', ico('home'), dtxt(`${next.manors} Manors (${s.manors} now)`)), ico(s.manors >= next.manors ? 'check' : 'cross')));
    } else rankBox.appendChild(dtxt('The greatest city in the forest!'));
    this.open('overview', 'Village', [
      this.cols(
        [el('div', 'box', ...resLines), food],
        [
          rankBox,
          el('div', 'box',
            this.line('pop', 'Villagers', `${w.pop} / ${s.housing}`),
            this.line('home', 'In cottages', `${Math.round(s.popL[0])}`),
            this.line('home', 'In houses', `${Math.round(s.popL[1])}`),
            this.line('home', 'In manors', `${Math.round(s.popL[2])}`),
            this.line('workers', 'Jobs', `${s.jobs}  (${Math.round(s.staffing * 100)}% staffed)`),
            this.line('happy', 'Happiness', `${w.happiness}%`)),
          el('div', 'box', dtxt(this.tip(), { wrap: contentW() })),
        ],
      ),
    ]);
  }

  private tip(): string {
    const w = this.game.world, s = w.stats();
    if (s.housing === 0) return 'Tip: build a Cottage next to a road so villagers can move in.';
    if (w.hungry) return 'Tip: the pantry is empty. Vegetable farms and fishing huts feed the village. Fish keep biting in winter!';
    if (s.staffing < 1) return 'Tip: there are more jobs than villagers. Build more homes so every workplace is staffed.';
    if (w.rank >= 1 && s.houses === 0) return 'Tip: cottages grow into Houses when they have a well and a market nearby, bread in the larder and planks to build with.';
    if (!w.breadOk) return 'Tip: Houses need bread. Wheat farms feed the windmill, the windmill feeds the bakery.';
    if (w.happiness < 60) return 'Tip: wells, gardens, shrines and chapels make villagers happier, so they move in faster and pay more tax.';
    if (w.season === 2 && w.res.food < w.pop * 3) return 'Tip: winter is coming and vegetable farms rest in the cold. Stock up on food!';
    return 'Tip: tap the signposts at the forest edge to clear new land for your village.';
  }

  // ---------------------------------------------------------------- rank up
  queueRankUp(rank: number) {
    if (this.current) this.pendingRank.push(rank);
    else this.rankUp(rank);
  }

  rankUp(rank: number) {
    const r = RANKS[rank];
    const unlocked = BUILDINGS.filter((b) => b.rank === rank && !b.hidden);
    const pics = el('div', 'unlocks', ...unlocked.map((d) => el('div', 'unlock', fitSprite(this.game.renderer.previewFor(d), 48, 40, 2), dtxt(d.name, { center: true }))));
    this.open('rank', `A new ${r.name}!`, [
      this.cols(
        [el('div', 'hero gold', el('div', 'center', ico('crown', 6))), el('div', 'box', dtxt(r.blurb, { wrap: contentW() }))],
        [el('div', 'box', dtxt('New buildings:'), pics), btn([ltxt('Wonderful!')], () => this.close(), 'gold wide')],
      ),
    ]);
  }

  // ---------------------------------------------------------------- menu
  menu() {
    let saved = false;
    const saveBtn = btn([ico('save', 2), ltxt('Save village')], () => {
      this.game.save();
      if (!saved) { saved = true; saveBtn.replaceChildren(ico('check', 2), ltxt('Saved!')); }
    }, 'wide');
    this.open('menu', 'Menu', [
      el('div', 'cols',
        btn([ico('play', 2), ltxt('Back to village')], () => this.close(), 'gold wide'),
        btn([ico('pop', 2), ltxt('Overview')], () => this.overview(), 'wide'),
        btn([ico('star', 2), ltxt('How to play')], () => this.help(), 'wide'),
        saveBtn,
        btn([ico('home', 2), ltxt('New village')], () => this.confirmNew(), 'wide'),
        btn([ico('flag', 2), ltxt('Goals')], () => this.goals(), 'wide'),
        btn([ico('music', 2), ltxt('Settings')], () => this.settings(), 'wide'),
      ),
    ]);
  }

  // ---------------------------------------------------------------- visitors
  visitor() {
    const w = this.game.world, v = w.visitor;
    if (!v) { this.close(); return; }
    if (v.kind === 'merchant') {
      const hero = el('div', 'hero', fitSprite(ART.merchantSprite().cv, 120, 70, 3));
      const offers = (v.offers ?? []).map((t, i) => {
        const can = t.left > 0 && w.canAfford(t.o.give);
        return el('div', 'box offer',
          el('div', 'row', costRow(t.o.give, w.res), ico('play'), costRow(t.o.get, null)),
          t.left > 0
            ? btn([txt(`Trade (${t.left} left)`)], () => { if (w.trade(i)) { audio.play('coin'); this.visitor(); } else audio.play('error'); }, can ? 'green' : 'disabled')
            : dtxt('Sold out', { color: '#7a5a3a' }));
      });
      this.open('visitor', 'Travelling Merchant', [this.cols(
        [hero, el('div', 'box', dtxt(`"Fine wares from far away! I'll be in town for ${v.days} more day${v.days === 1 ? '' : 's'}."`, { wrap: contentW() }))],
        [el('div', 'box', dtxt('What you give, and what you get in return:', { color: '#7a5a3a', wrap: contentW() })), ...offers],
      )]);
    } else {
      const hero = el('div', 'hero gold', fitSprite(ART.wizardSprite().cv, 60, 80, 4));
      const cards = (v.blessings ?? []).map((id) => {
        const b = BLESSINGS.find((x) => x.id === id)!;
        return el('div', 'box',
          el('div', 'row', ico(b.icon, 2), dtxt(b.name, { scale: 1 })),
          dtxt(`${b.desc} Lasts ${BLESSING_DAYS} days.`, { wrap: contentW() }),
          btn([ltxt('Choose this')], () => { w.chooseBlessing(id); audio.play('magic'); this.close(); this.game.hud.toast(`${b.name}! ${b.desc}`); }, 'gold wide'));
      });
      this.open('visitor', 'The Wandering Wizard', [this.cols(
        [hero, el('div', 'box', dtxt('"Ah, what a charming little place! Let me leave you a small blessing. Choose wisely... or don\'t, it\'s all rather fun."', { wrap: contentW() }))],
        cards,
      )]);
    }
  }

  // ---------------------------------------------------------------- goals
  goals() {
    const w = this.game.world, s = w.stats();
    const list = GOALS.map((g, i) => {
      const done = i < w.goal, now = i === w.goal;
      const row = el('div', 'row between', el('div', 'row', ico(done ? 'check' : now ? 'flag' : 'lock'), dtxt(g.text + (now && g.progress ? '  ' + g.progress(w) : ''), { color: done ? '#7a8a6a' : undefined })),
        costRow(g.reward, null));
      return now ? el('div', 'col', row, dtxt(g.hint, { wrap: contentW(), color: '#7a5a3a' })) : row;
    });
    const right: HTMLElement[] = [];
    const next = RANKS[w.rank + 1];
    if (next) {
      const box = el('div', 'box', el('div', 'row', ico('crown'), dtxt(`Next: become a ${next.name}`)));
      box.appendChild(el('div', 'row between', el('div', 'row', ico('pop'), dtxt(`${w.pop}/${next.pop} villagers`)), ico(w.pop >= next.pop ? 'check' : 'cross')));
      if (next.houses) box.appendChild(el('div', 'row between', el('div', 'row', ico('home'), dtxt(`${s.houses}/${next.houses} Houses`)), ico(s.houses >= next.houses ? 'check' : 'cross')));
      if (next.manors) box.appendChild(el('div', 'row between', el('div', 'row', ico('home'), dtxt(`${s.manors}/${next.manors} Manors`)), ico(s.manors >= next.manors ? 'check' : 'cross')));
      right.push(box);
    }
    if (w.buffs.length) right.push(el('div', 'box', dtxt('Blessings & events:'), ...w.buffs.map((b) => {
      const bl = BLESSINGS.find((x) => x.id === b.id);
      return this.line(bl?.icon ?? 'star', bl?.name ?? 'Harvest Festival', `${b.days} day${b.days === 1 ? '' : 's'} left`);
    })));
    right.push(el('div', 'box', dtxt(this.tip(), { wrap: contentW() })));
    this.open('goals', 'Goals', [this.cols([el('div', 'box', dtxt('Getting started'), ...list)], right)]);
  }

  // ---------------------------------------------------------------- settings
  settings() {
    const toggle = (label: string, icon: string, get: () => boolean, set: (v: boolean) => void) => {
      const b = btn([ltxt(get() ? 'On' : 'Off')], () => { set(!get()); b.replaceChildren(ltxt(get() ? 'On' : 'Off')); b.className = 'btn ' + (get() ? 'green' : ''); }, get() ? 'green' : '');
      return el('div', 'box toggle', el('div', 'row', ico(icon, 2), dtxt(label)), b);
    };
    this.open('settings', 'Settings', [this.cols(
      [
        toggle('Music', 'music', () => audio.musicOn, (v) => audio.setMusic(v)),
        toggle('Sounds', 'sound', () => audio.sfxOn, (v) => audio.setSfx(v)),
      ],
      [
        btn([ico('fast', 2), ltxt('Full screen')], () => this.game.goFullscreen(), 'wide'),
        el('div', 'box', dtxt('Hearthwood: every pixel, note and sound is made in code.', { wrap: contentW() })),
      ],
    )]);
  }

  help() {
    const p = (s: string) => el('div', 'box', dtxt(s, { wrap: contentW() }));
    this.open('help', 'How to play', [
      this.cols(
        [
          p('Drag with one finger to look around. Pinch to zoom.'),
          p('Tap Build, choose something, tap the map to move it, then tap the tick to place it.'),
          p('Most buildings need a road beside them. Lay roads from the Tools tab.'),
          p('Cottages bring villagers. Villagers pay taxes and work in farms and workshops.'),
          p('A thought bubble over a building shows what it is missing.'),
        ],
        [
          p('Vegetable farms rest in winter, but fishing huts keep working. Stock up before the snow!'),
          p('Grow your hamlet into a Village to unlock wheat, windmills, bakeries and sawmills.'),
          p('With a well, a market, bread and planks, cottages grow into Houses that pay more tax.'),
          p('Tap a signpost at the forest edge to clear more land.'),
          p('There is no rush. Hearthwood saves itself every day.'),
        ],
      ),
    ]);
  }
}
