// Full-screen pages (no pop-ups): title, build catalogue, building details, forest plots,
// village overview, rank-up celebration, menu, help. Laid out for landscape phones.
import {
  BUILDINGS, CATEGORIES, DEF, RES_KEYS, RES_NAMES, RES_RANK, SEASONS, VEG_SEASON_MULT,
  RANKS, UPGRADES, HALL_STAGES, HOME_LEVELS, COURTYARD_LEVELS, BELL_DAYS, TRADE_PRICE, LAWS, TREASURES, CARAVAN_DAYS, CRATE, BETS, DICE_STAKES, WONDERS, WONDER_DAYS, type Bet, BLESSINGS, BLESSING_DAYS, type BuildingDef, type Category, type Res,
} from '../world/defs';
import { PATHS, MAX_LEVEL, firstPathLevel, type Path } from '../world/paths';
import { BOOK, bookPages, chapterOf } from '../world/book';
import { placePicture } from '../gfx/places';
import { BEYOND, BEYOND_PLACE, HEARTS, LEGS, PLACES, findName, isFound, letterOf, mapDone, placeOf, safeCost, tripCost, tripProblem, type Place } from '../world/journeys';
import { friendsFor, helps } from '../world/friends';
import { VERSION, update, updateReady } from '../update';
import { GOALS } from '../world/goals';
import { audio } from '../audio/audio';
import * as ART from '../gfx/art';
import { face } from '../gfx/faces';
import { askName, askState, askTarget, askText, asksOpen, rankChecks, GIFTS, GIFT_EVERY, GIFT_MAX, type Ask } from '../world/requests';
import { FIELD_TYPES } from '../render/renderer';
import { px, btn, uiHooks, costRow, dtxt, el, fmt, ico, txt, ltxt, fitSprite, trimmed, contentW, tiny } from './dom';
import { report, flowsOf, advise, steps, waitingFor, wonderNeeds, FOR, type Tone } from '../world/report';
import { store, giveFile, cleanName, NAME_MAX, SLOTS, type Slot } from '../store';
import type { Game } from '../game';

/** how long ago, in plain words */
function ago(at: number): string {
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 2) return 'Just now';
  if (m < 60) return `${m} minutes ago`;
  if (m < 1440) return m < 120 ? '1 hour ago' : `${Math.floor(m / 60)} hours ago`;
  return m < 2880 ? 'Yesterday' : `${Math.floor(m / 1440)} days ago`;
}

const TONE: Record<Tone, string> = { good: '#3c6a2a', bad: '#b4453a', info: '#7a5a3a' };

export class Screens {
  root: HTMLElement;
  private tab: Category = 'homes';
  current: string | null = null;
  private pendingRank: number[] = [];
  /** pages opened from the requests page go back there */
  private returnTo: (() => void) | null = null;

  constructor(private game: Game) {
    this.root = document.getElementById('screen')!;
  }

  close() {
    this.root.classList.remove('open');
    this.root.style.background = '';
    this.root.replaceChildren();
    this.current = null;
    this.returnTo = null;
    this.game.hud.setVisible(true);
    this.game.hud.renderBar(true);
    const r = this.pendingRank.shift();
    if (r !== undefined) { this.rankUp(r); return; }
    const wo = this.pendingWonder.shift();
    if (wo !== undefined) { this.wonder(wo); return; }
    const f = this.pendingFind.shift();
    if (f !== undefined) this.found(f);
  }

  /** another village is on the map now: nothing is left to celebrate from the old one */
  forget() { this.pendingRank = []; this.pendingWonder = []; this.pendingFind = []; }

  private open(name: string, title: string, body: HTMLElement[], opts: { side?: HTMLElement; wide?: boolean; back?: () => void; right?: HTMLElement } = {}) {
    this.current = name;
    this.root.style.background = '';
    const head = el('div', 'scr-head',
      btn([ico('back', 2)], opts.back ?? this.returnTo ?? (() => this.close()), 'bigbtn'),
      el('div', 'title', txt(title, { scale: 2 })),
      opts.right ?? el('div', 'spacer'),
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
  title() {
    const g = this.game, any = store.any();
    this.current = 'title';
    g.hud.setVisible(false);
    const small = window.innerHeight < 500;
    const box = el('div', 'title-scr',
      txt('Hearthwood', { scale: small ? 4 : 6, color: '#f4d27a' }),
      txt(g.slot && store.name(g.slot) !== 'Hearthwood' ? store.name(g.slot) : 'a cozy village in the woods', { scale: small ? 1 : 2 }),
      el('div', 'stack narrow',
        g.slot ? btn([ltxt('Continue', 40, true)], () => { this.close(); g.resume(); }, 'gold wide') : null,
        any
          ? btn([ltxt('My villages', 40, true)], () => this.villages(), (g.slot ? '' : 'gold ') + 'wide')
          : btn([ltxt('Begin', 40, true)], () => { this.close(); g.newGame(); }, 'gold wide'),
        any ? null : btn([ltxt('Open a backup', 40, true)], () => this.newVillage(1), 'wide'),
      ),
      el('div', 'version', updateReady() ? btn([txt('Update the game')], () => update()) : txt(`Version ${VERSION}`)),
    );
    this.root.replaceChildren(box);
    this.root.classList.add('open');
    this.root.style.background = 'transparent';
  }

  // ---------------------------------------------------------------- the five villages
  private home() { if (this.game.playing) this.menu(); else this.title(); }

  villages() {
    const g = this.game;
    if (g.playing) g.save(true);
    const cards = store.list().map((s) => {
      const now = g.playing && s.n === g.slot;
      const card = el('div', 'card' + (now ? ' now' : ''));
      if (s.state === 'empty') card.append(el('div', 'view none', ico('plus', 2)), dtxt('New village'), dtxt('Empty place', { color: '#7a5a3a' }));
      else card.append(this.shot(s), dtxt(s.name), ...(s.state === 'bad'
        ? [dtxt('Can\'t be opened', { color: '#b4453a' })]
        : [dtxt(`${RANKS[s.rank].name}, ${fmt(s.pop)} people`, { color: '#7a5a3a' }), dtxt(now ? 'Playing now' : `Year ${s.year}, ${SEASONS[s.season].toLowerCase()}`, { color: now ? '#3c6a2a' : '#7a5a3a' })]));
      card.addEventListener('click', () => { audio.play('click'); if (s.state === 'empty') this.newVillage(s.n); else this.village(s.n); });
      return card;
    });
    this.open('villages', 'My villages', [
      g.saveBad ? el('div', 'box', dtxt('Your phone could not save your village just now. Open it below and keep a backup file.', { wrap: contentW(false), color: '#b4453a' })) : null,
      el('div', 'slots', ...cards),
      el('div', 'center', dtxt('Every village is saved on its own. Tap one to play it, rename it or keep a backup.', { wrap: contentW(false), color: '#7a5a3a', center: true })),
    ].filter((x): x is HTMLDivElement => !!x), { wide: true, back: () => this.home() });
  }

  private shot(s: Slot, cls = 'view'): HTMLElement {
    if (!s.pic) return el('div', cls === 'view' ? 'view none' : 'hero', ico('home', 3));
    const img = el('img');
    img.src = s.pic; img.alt = ''; img.draggable = false;
    return el('div', cls, img);
  }

  /** one village: play, back up, rename, delete */
  village(n: number, said?: { text: string; good: boolean }) {
    const g = this.game, s = store.list()[n - 1];
    if (s.state === 'empty') { this.villages(); return; }
    const now = g.playing && n === g.slot;
    const back = () => this.villages();
    const left: HTMLElement[] = [this.shot(s, 'hero shot')];
    if (s.state === 'ok') left.push(el('div', 'box',
      this.line('crown', RANKS[s.rank].name, `Year ${s.year}, ${SEASONS[s.season].toLowerCase()}`),
      this.line('pop', 'People', fmt(s.pop)), this.line('gold', 'Gold', fmt(s.gold)),
      ...(s.at ? [this.line('save', 'Last saved', ago(s.at))] : [])));
    const right: HTMLElement[] = [];
    if (said) right.push(el('div', 'box', dtxt(said.text, { wrap: contentW(), color: said.good ? '#3c6a2a' : '#b4453a' })));
    if (s.state === 'bad') right.push(el('div', 'box', dtxt('This save is damaged and can\'t be opened. It is still here, and nothing will write over it.', { wrap: contentW(), color: '#b4453a' })));
    else right.push(btn([ico('play', 2), ltxt(now ? 'Back to village' : 'Play')], () => {
      if (now) { this.close(); return; }
      if (g.playing && !g.save(true)) { this.unsaved(() => this.play(n), back); return; }
      this.play(n);
    }, 'gold wide'));
    right.push(
      btn([ico('save', 2), ltxt('Keep a backup')], () => {
        if (now) g.save(true);
        const f = store.backup(n);
        if (!f) return;
        giveFile(f).then((r) => {
          if (this.current !== 'village') return;
          if (r === 'cancelled') this.village(n, { text: 'No backup was kept.', good: false });
          else this.village(n, r === 'done' ? { text: 'The backup file is on its way. If you chose Save to Files, you will find it there. To bring it back, open it from an empty place.', good: true } : { text: 'The backup did not work on this device.', good: false });
        });
      }, 'wide'),
      btn([ico('scroll', 2), ltxt('Rename')], () => this.rename(n), 'wide'),
      btn([ltxt('Delete village')], () => this.remove(n), 'red wide'));
    this.open('village', s.name, [this.cols(left, right)], { back });
  }

  private play(n: number) {
    this.close();
    if (!this.game.openSlot(n)) this.village(n);
  }

  /** moving to another village while the phone refuses to save this one */
  private unsaved(go: () => void, back: () => void) {
    const g = this.game;
    this.open('unsaved', 'Not saved', [
      el('div', 'box', dtxt(`Your phone could not save ${store.name(g.slot)} just now. If you leave, what you did since the last save is lost.`, { wrap: contentW(false), color: '#b4453a' })),
      el('div', 'cols', btn([ltxt('Stay here')], () => this.villages(), 'gold wide'), btn([ltxt('Leave anyway')], go, 'red wide')),
    ], { back });
  }

  private remove(n: number) {
    const g = this.game, name = store.name(n);
    this.open('confirm', 'Delete village', [
      el('div', 'box', dtxt(`Delete ${name} for good? This can't be undone. Your other villages stay as they are.`, { wrap: contentW(false) })),
      el('div', 'cols',
        btn([ltxt('Keep it')], () => this.village(n), 'gold wide'),
        btn([ltxt('Yes, delete it')], () => {
          store.remove(n);
          if (n === g.slot) g.leave();
          this.villages();
        }, 'red wide')),
    ], { back: () => this.village(n) });
  }

  /** a field for a name and a button for another idea */
  private nameField(value: string): { box: HTMLElement; get: () => string } {
    const input = el('input', 'name');
    input.type = 'text'; input.maxLength = NAME_MAX; input.value = value; input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('autocapitalize', 'words'); input.setAttribute('autocorrect', 'off'); input.setAttribute('enterkeyhint', 'done'); input.setAttribute('aria-label', 'Name of the village');
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    // iPhone slides the page up for the keyboard: put it back
    input.addEventListener('blur', () => { input.value = cleanName(input.value) || value; window.scrollTo(0, 0); });
    const box = el('div', 'box', dtxt('Name'), input, btn([ico('star'), txt('Another idea')], () => { value = store.freshName(input.value); input.value = value; }));
    return { box, get: () => cleanName(input.value) || value };
  }

  private rename(n: number) {
    const f = this.nameField(store.name(n));
    this.open('rename', 'Rename village', [this.cols([f.box], [btn([ico('check', 2), ltxt('Save name')], () => { store.rename(n, f.get()); this.village(n); }, 'gold wide')])], { back: () => this.village(n) });
  }

  /** an empty place: start fresh, or bring back a backup */
  newVillage(n: number, problem?: string) {
    const g = this.game;
    if (store.has(n)) { this.villages(); return; }
    const f = this.nameField(store.freshName());
    const file = el('input');
    file.type = 'file'; file.style.display = 'none';
    file.addEventListener('change', async () => {
      const got = file.files?.[0];
      if (!got) return;
      let text = '';
      try { if (got.size < 5e6) text = await got.text(); } catch { /* unreadable: reported below */ }
      if (this.current !== 'newvillage') return;
      const r = store.restore(n, text);
      if (!r.ok) { audio.play('error'); this.newVillage(n, r.why === 'room' ? 'There is no room left on your phone for this village.' : 'That file is not a Hearthwood backup.'); return; }
      if (!g.playing) { g.leave(); }
      this.village(n, { text: `${r.name} is back!`, good: true });
    });
    this.open('newvillage', 'New village', [
      problem ? el('div', 'box', dtxt(problem, { wrap: contentW(false), color: '#b4453a' })) : null,
      this.cols([f.box], [
        btn([ico('play', 2), ltxt('Start')], () => {
          const name = f.get(), go = () => { this.close(); g.newGame(n, name); };
          if (g.playing && !g.save(true)) this.unsaved(go, () => this.villages()); else go();
        }, 'gold wide'),
        btn([ico('save', 2), ltxt('Open a backup')], () => file.click(), 'wide'), file,
      ]),
    ].filter((x): x is HTMLDivElement => !!x), { back: () => (store.any() ? this.villages() : this.title()) });
  }

  // ---------------------------------------------------------------- build catalogue
  build() {
    const w = this.game.world;
    const side = el('div', 'tabs');
    const grid = el('div', 'grid');
    const fill = () => {
      if (this.tab === 'rare' && w.rank < 4 && !w.finds.length) this.tab = 'homes';
      side.replaceChildren(...CATEGORIES.filter((c) => c.id !== 'rare' || w.rank >= 4 || w.finds.length).map((c) =>
        btn([ico(c.icon), txt(c.name)], () => { this.tab = c.id; fill(); }, 'tab' + (c.id === this.tab ? ' active' : ''))));
      grid.replaceChildren(...BUILDINGS.filter((b) => b.category === this.tab && !b.hidden).map((def) => {
        const locked = this.isLocked(def);
        const built = !!def.unique && w.count(def.id) > 0;
        const cost = w.price(def.cost);
        const can = !locked && !built && w.canAfford(cost);
        const pic = el('div', 'pic');
        if (def.tool && def.tool !== 'tree') pic.appendChild(ico(def.tool === 'bulldoze' ? 'shovel' : def.tool, 4));
        else pic.appendChild(fitSprite(this.game.renderer.previewFor(def), 74, 46));
        const card = el('div', 'card' + (can ? '' : ' cant') + (def.category === 'wonder' ? ' big' : ''), pic, dtxt(def.name, { center: true }));
        if (locked) card.appendChild(el('div', 'row', ico('lock'), dtxt(this.lockWord(def), { color: '#7a5a3a', wrap: 66 })));
        else if (built) card.appendChild(el('div', 'row', ico('check'), dtxt('Built', { color: '#3c6a2a' })));
        else card.appendChild(costRow(cost, w.res));
        // what it is for, not just how many jobs it has
        if (def.gives) card.appendChild(dtxt(def.gives, { color: '#7a5a3a', center: true, wrap: def.category === 'wonder' ? 120 : 72 }));
        const run = w.upkeepFor(def.id);
        if (run >= 0.05 && !locked) card.appendChild(el('div', 'row', ico('gold'), dtxt(`-${run.toFixed(1)} a day`, { color: '#b4453a' })));
        if (def.happiness && !/happy/.test(def.gives ?? '')) card.appendChild(el('div', 'row', ico('happy'), dtxt(`+${def.happiness}`, { color: '#7a5a3a' })));
        card.addEventListener('click', () => {
          if (locked || built) { this.info(def.id); return; }
          this.close();
          this.game.setMode(def.tool === 'move' ? { kind: 'move' } : def.tool ? { kind: 'paint', def } : { kind: 'place', def });
        });
        return card;
      }));
    };
    fill();
    const book = btn([ico('book', 2)], () => { this.chapter = this.tab === 'tools' ? 'civic' : this.tab; this.book(() => this.build()); }, 'bigbtn');
    this.open('build', 'Build', [grid], { side, wide: true, right: book });
  }

  private isLocked(def: BuildingDef) { return def.find ? !this.game.world.finds.includes(def.id) : def.rank > this.game.world.rank; }
  /** where a rare thing waits, or the rank that unlocks a building */
  private lockWord(def: BuildingDef) { return def.find ? PLACES.find((p) => p.find === def.id)!.name : RANKS[def.rank].name; }
  /** a building you can not place now: its page in the book says why */
  info(id: string) { this.page(id, () => this.build()); }

  // ---------------------------------------------------------------- the village book
  private chapter: Category = 'homes';
  /** every building in the game, by chapter */
  book(back: () => void = () => this.menu()) {
    const w = this.game.world, side = el('div', 'tabs'), grid = el('div', 'grid');
    // back from a page: the same chapter, at the same height
    let top = 0, from = this.chapter;
    const again = () => { this.book(back); this.root.querySelector('.scr-body')!.scrollTop = this.chapter === from ? top : 0; };
    const fill = () => {
      side.replaceChildren(...CATEGORIES.filter((c) => c.id !== 'tools').map((c) =>
        btn([ico(c.icon), txt(c.name)], () => { this.chapter = c.id; fill(); }, 'tab' + (c.id === this.chapter ? ' active' : ''))));
      grid.replaceChildren(...bookPages(this.chapter).map((def) => {
        const n = w.count(def.id);
        const card = el('div', 'card' + (def.category === 'wonder' ? ' big' : ''), el('div', 'pic', this.picture(def, 74, 46)), dtxt(def.name, { center: true, wrap: 72 }));
        if (this.isLocked(def)) card.appendChild(el('div', 'row', ico('lock'), dtxt(this.lockWord(def), { color: '#7a5a3a', wrap: 66 })));
        else if (n) card.appendChild(el('div', 'row', ico('check'), dtxt(`You have ${n}`, { color: '#3c6a2a' })));
        card.addEventListener('click', () => { uiHooks.click(); from = this.chapter; top = this.root.querySelector('.scr-body')!.scrollTop; this.page(def.id, again); });
        return card;
      }));
    };
    fill();
    this.open('book', 'Village Book', [grid], { side, wide: true, back });
  }

  private picture(def: BuildingDef, wide: number, high: number, scale = 3) {
    return def.tool === 'road' ? ico('road', 4) : fitSprite(this.game.renderer.previewFor(def), wide, high, scale);
  }
  /** a building at several levels, all drawn at the same scale so you see it grow */
  private looks(def: BuildingDef, levels: number[], path: 0 | 1 | undefined, wide: number, high = 84): HTMLElement[] {
    const all = levels.map((n) => trimmed(this.game.renderer.buildingSprite(def.id, FIELD_TYPES.has(def.id) ? 99 : 0, n, false, path).cv));
    const scale = all.every((c) => c.width * 2 <= wide && c.height * 2 <= high) ? 2 : 1;
    return all.map((c) => px(c, scale));
  }
  /** what each level of a path gives, one line for each */
  private pathLines(type: string, p: Path, now?: number): HTMLElement[] {
    const first = firstPathLevel(type);
    return p.steps.map((u, k) => dtxt(`Level ${first + k}: ${u.gives.charAt(0).toLowerCase()}${u.gives.slice(1)}${u.happiness && u.happiness !== UPGRADES[type]?.happiness && !/appiness/.test(u.gives) ? `, happiness +${u.happiness}` : ''}.`, { wrap: contentW(), color: first + k === now ? '#3c6a2a' : undefined }));
  }
  private pathLooks(def: BuildingDef, i: 0 | 1): HTMLElement {
    const first = firstPathLevel(def.id), small = def.w === 1 && first === 3, W = contentW();
    return el('div', 'hero trio', ...this.looks(def, small ? [3, 4, 5] : [first, MAX_LEVEL], i, Math.floor((W - 10) / (small ? 3 : 2))));
  }
  /** pictures side by side get the same height, so everything lines up */
  private even(heroes: HTMLElement[]) {
    const tall = Math.max(...heroes.map((h) => h.offsetHeight));
    for (const h of heroes) h.style.height = `${tall}px`;
  }

  /** one building in the book: what it is, what it does, how it grows and what belongs with it */
  page(id: string, back: () => void = () => this.book()) {
    const w = this.game.world, def = DEF.get(id)!, text = BOOK[id];
    if (!text) return;
    const W = contentW(), n = w.count(id), locked = this.isLocked(def), again = () => this.page(id, back);
    const box = (icon: string, title: string, ...kids: (HTMLElement | null)[]) => el('div', 'box', el('div', 'row', ico(icon), dtxt(title, { color: '#8a5a1c' })), ...kids);
    const say = (t: string, color?: string) => dtxt(t, { wrap: W, color });

    // left: the picture and the facts
    const facts: HTMLElement[] = [];
    const F = (i: string, l: string, v: string, c?: string) => facts.push(this.line(i, l, v, c));
    if (locked && def.find) facts.push(el('div', 'row', ico('lock'), dtxt(`Waits in ${this.lockWord(def).replace('The ', 'the ')}`, { wrap: W - 16, color: '#b4453a' })));
    else if (locked) F('lock', 'Unlocks at', RANKS[def.rank].name, '#b4453a');
    else if (!def.tool) F('check', def.unique ? 'You need only one' : 'You have', def.unique ? (n ? 'You have it' : 'Not yet') : n ? `${n}` : 'None yet', n ? '#3c6a2a' : undefined);
    const home = id === 'cottage' ? HOME_LEVELS : id === 'courtyard' ? COURTYARD_LEVELS : null;
    if (home) { F('pop', 'Homes for', `${home[0].housing} people`); F('gold', 'Tax a day', `${home[0].tax} gold each`); }
    if (def.workers) F('workers', 'Workers', `${def.workers}`);
    for (const k of RES_KEYS) if (def.consumes?.[k]) F(k, 'Uses a day', `${def.consumes[k]} ${RES_NAMES[k].toLowerCase()}`);
    for (const k of RES_KEYS) if (def.produces?.[k]) F(k, 'Makes a day', `${def.produces[k]} ${RES_NAMES[k].toLowerCase()}`);
    if (def.happiness) F('happy', 'Happiness', `+${def.happiness}`);
    if (def.radius) F('eye', 'Reaches', `${def.radius} tiles`);
    if (!def.tool) { F('home', 'Size', def.w * def.d === 1 ? '1 tile' : `${def.w} by ${def.d} tiles`); F('road', 'Needs a road', def.needsRoad ? 'Yes' : 'No'); }
    const run = w.upkeepFor(id, id in WONDERS ? WONDERS[id].length + 1 : 1);
    if (run >= 0.05) F('gold', 'Running costs', `${run.toFixed(1)} gold a day`);
    facts.push(el('div', 'row between', el('div', 'row', ico('build'), dtxt(id in WONDERS ? 'To begin' : def.tool ? 'Each' : 'Price')), costRow(w.price(def.cost), null)));

    // right: the words
    const friends = text.with.map(([other, why]) => {
      const d = DEF.get(other)!, card = el('div', 'card' + (d.category === 'wonder' ? ' big' : ''), el('div', 'pic', this.picture(d, 74, 46)), dtxt(d.name, { center: true, wrap: 72 }), dtxt(why, { center: true, wrap: 72, color: '#7a5a3a' }));
      card.addEventListener('click', () => { uiHooks.click(); this.page(other, again); });
      return card;
    });
    const parts: HTMLElement[] = [this.cols(
      [el('div', 'hero', this.picture(def, 150, 84, 4)), el('div', 'box', ...facts)],
      [box('book', 'What it is', say(text.is)), box('star', 'What it does', say(text.does)), box('hat', 'Good to know', ...text.tips.map((t) => el('div', 'row top', ico('leaf'), dtxt(t, { wrap: W - 16 }))))],
    )];
    const heading = (t: string) => el('div', 'center', dtxt(t, { scale: 2 }));

    // how it grows
    const first = PATHS[id] ? firstPathLevel(id) : 0, stairs: { name: string; gives: string; cost: Partial<Res>; rank?: number }[] = [];
    if (home) home.forEach((h) => stairs.push({ name: h.name, gives: `${h.housing} people, each pays ${h.tax} gold.`, cost: h.upgrade }));
    else if (id === 'grandhall') stairs.push({ name: def.name, gives: 'Two laws to choose from.', cost: {} }, ...HALL_STAGES.map((u) => ({ name: u.name, gives: `${u.gives}.`, cost: u.cost, rank: u.rank })));
    else if (id in WONDERS) WONDERS[id].forEach((s) => stairs.push({ name: s.stage, gives: '', cost: s.cost }));
    else if (UPGRADES[id]) { const u = UPGRADES[id]; stairs.push({ name: def.name, gives: `${def.gives}.`, cost: {} }, { name: u.name, gives: `${u.gives}.`, cost: u.cost, rank: u.rank }); }
    const wonder = id in WONDERS, rows: HTMLElement[][] = [];
    if (stairs.length) {
      parts.push(heading(wonder ? 'How it is built' : 'How it grows'));
      const pics = this.looks(def, stairs.map((_, i) => (wonder ? i + 2 : i + 1)), undefined, 90, 90).map((c) => el('div', 'pic', c));
      const cells = stairs.map((s, i) => el('div', 'box step', pics[i],
        dtxt(`${wonder ? 'Stage' : 'Level'} ${i + 1}: ${s.name}`, { wrap: 104, center: true }), s.gives ? dtxt(s.gives, { wrap: 104, center: true, color: '#7a5a3a' }) : null,
        s.rank && s.rank > w.rank ? el('div', 'row', ico('lock'), dtxt(RANKS[s.rank].name, { color: '#7a5a3a' })) : null,
        Object.keys(s.cost).length ? costRow(w.price(s.cost), null) : null));
      rows.push(pics);
      parts.push(el('div', `steps n${cells.length}`, ...cells));
      if (home) parts.push(el('div', 'box', dtxt('A home pays for this itself, from your stores, as soon as it has everything it needs.', { wrap: contentW(false), color: '#7a5a3a' })));
    }
    if (first) {
      const heroes: HTMLElement[] = [];
      parts.push(heading('Then you pick a path'));
      const col = (i: 0 | 1) => { const p = PATHS[id][i]; heroes.push(this.pathLooks(def, i)); return [el('div', 'box', el('div', 'row', ico(p.icon), dtxt(p.name)), say(p.about, '#7a5a3a')), heroes[i], el('div', 'box', ...this.pathLines(id, p))]; };
      parts.push(this.cols(col(0), col(1)));
      rows.push(heroes);
    }
    // who it likes to stand beside, and what both get out of it
    const likes = friendsFor(id, true);
    if (likes.length) {
      parts.push(heading('Good neighbours'), el('div', 'box', dtxt('These like to stand side by side, or with one tile between them. It is only a bonus: everything works anywhere. Each kind counts once.', { wrap: contentW(false), color: '#7a5a3a' })),
        el('div', 'cols', ...likes.map((f) => el('div', 'box', el('div', 'row', ico('happy'), dtxt(f.name)), dtxt(`${f.why}.`, { wrap: W, color: '#7a5a3a' }),
          dtxt(helps(f.help) ? `${def.name}: ${helps(f.help).toLowerCase()}` : `It is good for ${f.name.toLowerCase()}`, { wrap: W, color: '#3c6a2a' })))));
    }
    parts.push(heading('Works together with'), el('div', 'grid', ...friends));

    // turn the page
    const all = bookPages(), at = all.findIndex((d) => d.id === id), turn = (d: BuildingDef, next: boolean) => {
      const name = txt(d.name), arrow = ico('back', 1);
      if (next) arrow.style.transform = 'scaleX(-1)';
      return btn(next ? [name, arrow] : [arrow, name], () => { this.chapter = chapterOf(d); this.page(d.id, back); }, 'gold wide');
    };
    parts.push(el('div', 'cols turn', turn(all[(at + all.length - 1) % all.length], false), turn(all[(at + 1) % all.length], true)));
    this.open('page', def.name, parts, { back });
    for (const x of rows) this.even(x);
  }

  // ---------------------------------------------------------------- building details
  building(id: number) {
    const w = this.game.world;
    const b = w.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!;
    const lv = w.level(b);
    const isHome = w.isHome(b);
    const name = w.nameOf(b);
    const preview = FIELD_TYPES.has(b.type) ? 99 : b.variant;
    const hero = el('div', 'hero', fitSprite(this.game.renderer.buildingSprite(b.type, preview, lv, false, b.path).cv, 150, 84, 4));
    const lines: HTMLElement[] = [];
    const L = (i: string, l: string, v: string, c?: string) => lines.push(this.line(i, l, v, c));
    if (def.needsRoad) L('road', 'Road access', w.hasRoadAccess(b) ? 'Connected' : 'Needs a road!', w.hasRoadAccess(b) ? '#3c6a2a' : '#b4453a');
    if (isHome) {
      L('home', 'Homes for', `${w.housingOf(b)} villagers`);
      const kind = w.friendsOf(b).reduce((n, f) => n + (f.help.tax ?? 0), 0);
      L('gold', 'Taxes', `${+(w.taxOf(b) * (1 + kind)).toFixed(2)} gold each`);
      if (lv >= 2) L('bread', 'Bread', w.breadOk ? 'Well fed' : 'Out of bread!', w.breadOk ? '#3c6a2a' : '#b4453a');
      if (lv >= 3) L('cloth', 'Cloth', w.clothOk ? 'Well dressed' : 'Out of cloth!', w.clothOk ? '#3c6a2a' : '#b4453a');
    }
    const s = w.stats();
    const mine = w.staffMap().get(b.id) ?? 0;
    if (def.workers) L('workers', 'Workers', `${Math.round(mine * def.workers)} of ${def.workers}`, mine < 1 ? '#b4453a' : undefined);
    if (def.workers && mine < 1) lines.push(dtxt(w.pop < s.jobs ? 'Not enough villagers for every job. Food is always staffed first.' : 'Connect a road so workers can get here.', { wrap: contentW(), color: '#7a5a3a' }));
    if (w.joyOf(b)) L('happy', 'Happiness', `+${w.joyOf(b)}`);
    if (w.reach(b)) L('eye', 'Reaches', `${w.reach(b)} tiles`);
    const out = w.output(b);
    for (const k of RES_KEYS) if (out.consumes[k]) L(k, 'Uses', `${(out.consumes[k]! * (def.workers ? mine : 1)).toFixed(1)} ${RES_NAMES[k].toLowerCase()} / day`, w.res[k] < 0.5 ? '#b4453a' : undefined);
    for (const k of RES_KEYS) if (out.produces[k]) L(k, 'Makes', `${(out.produces[k]! * (def.workers ? mine : 1)).toFixed(1)} ${RES_NAMES[k].toLowerCase()} / day`);
    if (out.sells) L('gold', `Sells ${w.pathOf(b)!.goods}`, `${(out.sells * mine).toFixed(0)} gold / day`, '#3c6a2a');
    const season = w.season, sIcon = ['flower', 'sun', 'leaf', 'snow'][season];
    if (b.type === 'farm') L(sIcon, `${SEASONS[season]} harvest`, `x${w.farmSeason(b)}`);
    if (b.type === 'veg') L(sIcon, `${SEASONS[season]} harvest`, `x${w.vegSeason(b)}${w.vegSeason(b) > VEG_SEASON_MULT[season] ? ' (greenhouse)' : ''}`);
    if (b.type === 'fishing') L(sIcon, `${SEASONS[season]} catch`, `x${w.fishSeason(b)}`);
    const pct = (n: number) => `+${Math.round(n * 100)}%`, u = w.up(b);
    if (b.type === 'farm' || b.type === 'veg') {
      const g = w.growth(b);
      if (g.wizard) L('star', 'Wizard magic', pct(g.wizard));
      if (g.potion) L('leaf', 'Growing potions', pct(g.potion));
      if (g.water) L('water', 'Water Tower', pct(g.water));
      if (g.glass) L('leaf', 'Glass Garden', pct(g.glass));
    }
    if ((b.type === 'farm' || b.type === 'veg' || b.type === 'cattle') && w.best('farms')) L('book', 'Farm School', pct(w.best('farms')));
    if (b.type === 'wizard' || b.type === 'greenhouse' || u?.boost) L('wheat', b.type === 'greenhouse' ? 'Vegetable Farms in reach' : 'Farms in reach', `${w.farmsNear(b)}`, w.farmsNear(b) ? undefined : '#b4453a');
    if (b.type === 'library') { L('workers', 'All workshops', pct(u?.workshops ?? 0.1)); if (u?.farms) L('wheat', 'All farms', pct(u.farms)); }
    if (u?.trade) { L('cart', 'Better prices', pct(u.trade)); L('hat', 'Visitors come sooner', pct(u.visits!)); }
    if (b.type === 'market') L('gold', 'Tax bonus', pct(u?.taxes ?? 0.15));
    if (b.type === 'chapel') {
      const next = BELL_DAYS - (w.day % BELL_DAYS);
      L('bell', 'Bell rings', next === 1 ? 'Tomorrow' : `In ${next} days`);
      if (w.bellLog) L('gold', 'Last donation', `${w.bellLog} gold`);
    }
    if (b.type === 'trading') L('gold', 'Sold yesterday', `${w.tradeLog.toFixed(1)} gold`);
    if (b.type === 'cattle') {
      const m = w.meatPlan();
      L('happy', 'Varied diet', w.diet ? 'Yes, happiness +10' : 'Not yet', w.diet ? '#3c6a2a' : undefined);
      L('meat', 'Village makes / needs', `${m.made.toFixed(1)} / ${m.need.toFixed(1)} meat`);
    }

    if (w.upkeepOf(b) >= 0.05) L('gold', 'Running costs', `${w.upkeepOf(b).toFixed(1)} gold / day`);
    const right: HTMLElement[] = [el('div', 'box', ...lines)];
    const up = w.upgradeChecks(b);
    if (up) {
      right.push(el('div', 'box',
        el('div', 'row', ico('star'), dtxt(`Grows into ${/^[AE]/.test(up.to) ? 'an' : 'a'} ${up.to} when:`)),
        ...up.checks.map((c) => el('div', 'row between', el('div', 'row', ico(c.icon), dtxt(c.label)), ico(c.ok ? 'check' : 'cross')))));
    }

    // the trading post: tap a good to allow or forbid selling it
    if (b.type === 'trading') {
      const goods = (Object.keys(TRADE_PRICE) as (keyof Res)[]).filter((k) => RES_RANK[k] <= w.rank);
      right.push(el('div', 'box', dtxt('Tap to choose what it may sell. Green is for sale.', { wrap: contentW() }),
        el('div', 'goods', ...goods.map((k) => {
          const cell = btn([ico(k), txt(RES_NAMES[k])], () => {
            w.sells = w.sells.includes(k) ? w.sells.filter((x) => x !== k) : [...w.sells, k];
            cell.className = 'btn' + (w.sells.includes(k) ? ' green' : '');
          }, w.sells.includes(k) ? 'green' : '');
          return cell;
        }))));
    }
    if (w.isWonder(b)) right.unshift(this.wonderBox(id));
    const upgrade = this.upgradeBox(id);
    if (upgrade) right.unshift(upgrade);

    if (b.type === 'guild') right.unshift(btn([ico(w.trip?.open ? 'scroll' : 'compass', 2), ltxt(w.trip?.open ? 'Read the letter' : 'Expeditions')], () => { this.returnTo = () => this.building(id); this.journeys(); }, 'gold wide'));
    if (b.type === 'grandhall') right.unshift(this.lawBox(id));
    if (b.type === 'tavern') right.unshift(btn([ico('star', 2), ltxt('Play dice')], () => this.dice(id), 'gold wide'));

    // good neighbours: which ones it has, and which ones it would like
    const likes = friendsFor(b.type, true), has = new Set(w.friendsAt(b.type, b.tx, b.ty, b.w, b.d, b.id, true).friends.map((f) => f.side));
    if (likes.length) right.push(el('div', 'box', el('div', 'row', ico('happy'), dtxt('Good neighbours')),
      ...likes.map((f) => el('div', 'row between', el('div', 'row', ico(has.has(f.side) ? 'check' : 'plus'), dtxt(f.name, { color: has.has(f.side) ? undefined : '#7a5a3a' })), dtxt(helps(f.help) || 'You help them', { color: has.has(f.side) ? '#3c6a2a' : '#7a5a3a' })))));

    let armed = false;
    const refund = w.refundOf(b);
    if (w.isExtra(b)) right.unshift(el('div', 'box', dtxt(`You have ${w.count(b.type)}, but one is enough: the others only make people happy and cost gold. Demolish an extra one and you get everything you paid back.`, { wrap: contentW(), color: '#7a5a3a' })));
    const demo = btn([ltxt(def.find ? 'Put it away' : 'Demolish')], () => {
      if (!armed && !def.find) { armed = true; demo.replaceChildren(ltxt('Tap again to demolish')); return; }
      w.demolish(id);
      this.game.renderer.puff(b.tx, b.ty);
      this.close();
    }, 'red wide');
    right.push(el('div', 'section', def.find ? el('div', 'center', dtxt('You can place it again for free.', { wrap: contentW() })) : el('div', 'center', el('div', 'row', dtxt('Refund:'), costRow(refund, null))), demo));

    this.open('building', name, [this.cols([hero, el('div', 'box', dtxt(w.pathOf(b)?.about ?? def.desc, { wrap: contentW() })),
      btn([ico('move', 2), ltxt('Move it')], () => { this.close(); this.game.setMode({ kind: 'move', b }); }, 'wide'),
      BOOK[b.type] ? btn([ico('book', 2), ltxt('Read about it')], () => this.page(b.type, () => this.building(id)), 'wide') : el('div')], right)]);
  }

  /** two-tap buttons to pay for one building, or for as many of the same kind as you can */
  private payButtons(cost: Partial<Res>, count: number, words: string, run: (n: number) => void): HTMLElement[] {
    const w = this.game.world, can = w.affords(cost, count);
    let sure = false;
    const one = btn([ltxt(words)], () => {
      if (!w.affords(cost, 1)) { audio.play('error'); return; }
      if (!sure) { sure = true; one.replaceChildren(ltxt('Tap again to pay')); return; }
      run(1);
    }, (can ? 'green' : 'disabled') + ' wide');
    if (count < 2) return [one];
    // the full price shows first; the second tap pays it
    const n = can || count, note = el('div', 'col tight');
    let shown = false;
    const all = btn([ltxt(can && can < count ? `${words} ${can} of ${count}` : `${words} all ${count}`)], () => {
      if (!shown) { shown = true; note.replaceChildren(dtxt(can ? `${n} together cost:` : `All ${n} together cost:`, { color: '#7a5a3a' }), costRow(w.costOf(cost, n), w.res)); if (can) all.replaceChildren(ltxt(`Tap again to pay for ${n}`)); return; }
      const now = w.affords(cost, n);
      if (!now) { audio.play('error'); return; }
      run(n);
    }, (can ? 'gold' : 'disabled') + ' wide');
    return [one, note, all];
  }

  /** the next level of a building, or the way to its two paths */
  private upgradeBox(id: number): HTMLElement | null {
    const w = this.game.world, b = w.buildings.get(id)!, lv = w.level(b), max = w.maxLevel(b), W = contentW();
    if (max < 2 || w.isWonder(b)) return null;
    const now = w.up(b), level = (n: number) => el('div', 'row', ico('star'), dtxt(`Level ${n} of ${max}`)), other = w.pathOf(b) ? PATHS[b.type][b.path ? 0 : 1] : null;
    const change = other && btn([txt(`Change to ${other.name}`)], () => this.paths(id), 'wide');
    if (w.mustChoose(b)) return el('div', 'box', level(lv), dtxt('Ready for something bigger. Pick one of two paths. You can change it later.', { wrap: W, color: '#3c6a2a' }), btn([ltxt('Choose a path')], () => this.paths(id), 'gold wide'));
    const u = w.nextUpgrade(b);
    if (!u) return now && lv >= max ? el('div', 'box', level(lv), dtxt(now.sells ? `${now.gives}.` : `${now.gives}. It can not get any better!`, { wrap: W, color: '#3c6a2a' }), change) : null;
    const joy = (u.happiness ?? 0) - (now?.happiness ?? 0), problem = w.rank < u.rank ? w.buyProblem(b) : null;
    return el('div', 'box', level(lv),
      dtxt(now?.name === u.name ? `Upgrade to level ${lv + 1}` : `Upgrade to ${u.name}`),
      dtxt(`${u.gives}${u.mult ? ', with the same workers.' : '.'}${joy > 0 && !/appiness/.test(u.gives) ? ` Happiness +${joy}.` : ''}`, { wrap: W, color: '#3c6a2a' }),
      costRow(w.price(u.cost), w.res),
      ...(problem ? [el('div', 'row', ico('lock'), dtxt(problem, { wrap: W - 20, color: '#7a5a3a' }))] : this.payButtons(u.cost, w.sameAs(b).length, 'Upgrade', (n) => { if (w.buyMany(b, n)) this.building(id); })),
      change);
  }

  /** the two paths of a building side by side: what each does at every level, and what it costs to take it */
  paths(id: number) {
    const w = this.game.world, b = w.buildings.get(id);
    if (!b || !PATHS[b.type]) return;
    const lv = w.level(b), W = contentW(), def = DEF.get(b.type)!, count = w.sameAs(b).length;
    const heroes: HTMLElement[] = [];
    const col = (i: 0 | 1): HTMLElement[] => {
      const p = PATHS[b.type][i], mine = b.path === i, list = this.pathLines(b.type, p, mine ? lv : undefined);
      const box = el('div', 'box', ...list);
      if (mine) box.appendChild(el('div', 'row', ico('check'), dtxt(`This is your path, level ${lv}.`, { color: '#3c6a2a' })));
      else if (w.mustChoose(b)) box.append(costRow(w.price(p.steps[0].cost), w.res), ...this.payButtons(p.steps[0].cost, count, 'Choose', (n) => { if (w.buyMany(b, n, i)) this.building(id); }));
      else if (b.path !== undefined) box.append(dtxt(`Change and stay at level ${lv}:`, { wrap: W }), costRow(w.price(w.switchCost(b)), w.res), ...this.payButtons(w.switchCost(b), count, 'Change', (n) => { if (w.switchPath(b, n)) this.building(id); }));
      heroes.push(this.pathLooks(def, i));
      return [el('div', 'box', el('div', 'row', ico(p.icon), dtxt(p.name)), dtxt(p.about, { wrap: W, color: '#7a5a3a' })), heroes[i], box];
    };
    const page = this.cols(col(0), col(1));
    this.open('paths', b.path === undefined ? 'Choose a path' : 'Change path', [page], { back: () => this.building(id) });
    this.even(heroes);
  }

  /** a wonder's next stage, or what it does now that it stands */
  private wonderBox(id: number): HTMLElement {
    const w = this.game.world, b = w.buildings.get(id)!, def = DEF.get(b.type)!, total = WONDERS[b.type].length, lv = w.level(b);
    const bar = el('div', 'goods', ...WONDERS[b.type].map((_, i) => ico(i < lv - 1 ? 'star' : i === lv - 1 && b.done !== undefined ? 'build' : 'lock')));
    const st = w.nextStage(b);
    if (!st) return el('div', 'box', el('div', 'row', ico('crown', 2), dtxt('Finished!')), dtxt(def.gives!, { wrap: contentW(), color: '#3c6a2a' }), w.isActive(b) ? null : dtxt('Needs a road to work!', { color: '#b4453a' }));
    const box = el('div', 'box', el('div', 'row', ico('crown', 2), dtxt(`Stage ${lv} of ${total}`)), bar, dtxt(st.stage));
    if (b.done !== undefined) { const d = Math.max(1, b.done - w.day); box.appendChild(dtxt(`The builders are at work: ${d} day${d === 1 ? '' : 's'} left.`, { wrap: contentW(), color: '#3c6a2a' })); return box; }
    const cost = w.price(st.cost), can = w.canAfford(cost) && w.isActive(b);
    let sure = false;
    const go = btn([ltxt('Start this stage')], () => {
      if (!w.canAfford(cost) || !w.isActive(b)) { audio.play('error'); return; }
      if (!sure) { sure = true; go.replaceChildren(ltxt('Tap again to start')); return; }
      if (w.startStage(b)) { audio.play('place'); this.building(id); }
    }, (can ? 'green' : 'disabled') + ' wide');
    box.append(costRow(cost, w.res), dtxt(w.isActive(b) ? `Takes ${WONDER_DAYS} days. When it is finished: ${def.gives!.toLowerCase()}.` : 'Connect it to a road first.', { wrap: contentW(), color: '#7a5a3a' }), go);
    return box;
  }

  private pendingWonder: number[] = [];
  queueWonder(b: { id: number }) { if (this.current) this.pendingWonder.push(b.id); else this.wonder(b.id); }
  /** the full-screen celebration when a wonder is finished */
  wonder(id: number) {
    const w = this.game.world, b = w.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!;
    this.open('wonder', `The ${def.name}!`, [this.cols(
      [el('div', 'hero gold', fitSprite(this.game.renderer.previewFor(def), 150, 120, 2))],
      [el('div', 'box', dtxt(def.desc, { wrap: contentW() })), el('div', 'box', el('div', 'row', ico('crown'), dtxt(def.gives!, { wrap: contentW() - 20, color: '#3c6a2a' })), dtxt('The whole city celebrates for three days.', { wrap: contentW(), color: '#7a5a3a' })), btn([ltxt('Magnificent!')], () => this.close(), 'gold wide')],
    )]);
  }

  /** the hall's laws: one at a time, changed once a season */
  private lawBox(id: number): HTMLElement {
    const w = this.game.world, stage = w.hallStage(), wait = w.lawWait();
    const now = LAWS.find((l) => w.hasLaw(l.id));
    const rows = LAWS.map((l) => {
      const open = l.stage <= stage, on = now?.id === l.id;
      return el('div', 'col law' + (on ? ' on' : ''),
        el('div', 'row between', el('div', 'row', ico(open ? l.icon : 'lock'), dtxt(l.name, { color: open ? undefined : '#9a8a6a' })),
          on ? el('div', 'row', ico('check'), dtxt('In force', { color: '#3c6a2a' }))
            : open ? btn([txt('Choose')], () => { if (w.chooseLaw(l.id)) { audio.play('bell'); this.building(id); } else audio.play('error'); }, wait ? 'disabled' : 'green')
              : dtxt(l.stage === 2 ? 'Town Hall' : 'City Hall', { color: '#9a8a6a' })),
        dtxt(l.desc, { wrap: contentW(), color: open ? '#7a5a3a' : '#9a8a6a' }));
    });
    const box = el('div', 'box', el('div', 'row', ico('scroll', 2), dtxt('Laws')),
      dtxt(!stage ? 'Connect the hall to a road first.' : wait ? `You can change the law in ${wait} day${wait === 1 ? '' : 's'}.` : 'Choose one. You can change it again after a season.', { wrap: contentW() }), ...rows);
    if (now && !wait) box.appendChild(btn([txt('No law at all')], () => { w.chooseLaw(null); this.building(id); }, 'wide'));
    return box;
  }

  // ---------------------------------------------------------------- dice at the tavern
  private stake = DICE_STAKES[0];
  dice(id: number, last?: { a: number; b: number; won: number; stake: number }) {
    const w = this.game.world, left = w.diceLeft();
    if (w.res.gold < this.stake) this.stake = [...DICE_STAKES].reverse().find((s) => s <= w.res.gold) ?? DICE_STAKES[0];
    const table = el('div', 'hero dice', px(ART.dieSprite(last?.a ?? 3), 3), px(ART.dieSprite(last?.b ?? 4), 3));
    const say = !last ? '"Two dice, and you guess the total. Feeling lucky?"' : last.won ? `${last.a + last.b}! You win ${fmt(last.won)} gold.` : `${last.a + last.b}. You lose ${fmt(last.stake)} gold.`;
    let busy = false;
    const roll = (bet: Bet) => {
      if (busy) return;
      const stake = this.stake, r = w.rollDice(bet, stake);
      if (!r) { audio.play('error'); return; }
      busy = true;
      let n = 0;
      const spin = window.setInterval(() => {
        if (this.current !== 'dice') { clearInterval(spin); return; }
        if (++n > 8) { clearInterval(spin); audio.play(r.won ? 'coin' : 'dig'); this.dice(id, { ...r, stake }); return; }
        audio.play('road');
        table.replaceChildren(px(ART.dieSprite(1 + Math.floor(Math.random() * 6)), 3), px(ART.dieSprite(1 + Math.floor(Math.random() * 6)), 3));
      }, 80);
    };
    this.open('dice', 'Dice Night', [this.cols(
      [table, el('div', 'box', dtxt(say, { wrap: contentW(), color: last ? (last.won ? '#3c6a2a' : '#b4453a') : undefined }), this.line('gold', 'Your gold', fmt(w.res.gold)), this.line('star', 'Rolls left today', `${left}`))],
      [
        el('div', 'box', dtxt('How much do you bet?'), el('div', 'goods', ...DICE_STAKES.map((s) =>
          btn([ico('gold'), txt(fmt(s))], () => { if (busy || w.res.gold < s) { audio.play('error'); return; } this.stake = s; this.dice(id, last); }, s === this.stake ? 'gold' : w.res.gold < s ? 'disabled' : '')))),
        el('div', 'box', dtxt(left ? 'Tap your guess to roll:' : 'The dice are resting. Come back tomorrow.', { wrap: contentW() }),
          ...BETS.map((b) => btn([ltxt(`${b.name}  x${b.pays}`)], () => roll(b.id), (left && w.res.gold >= this.stake ? 'green' : 'disabled') + ' wide')),
          dtxt('The house wins a little more often than you do.', { wrap: contentW(), color: '#7a5a3a' })),
        btn([ltxt('Back to the tavern')], () => this.building(id), 'wide'),
      ],
    )]);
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
    const food = el('div', 'box', el('div', 'row', ico('food'), dtxt('Food & bread')),
      ...w.foodAdvice().lines.map((l) => dtxt(l.t, { wrap: contentW(), color: l.tone === 'bad' ? '#b4453a' : l.tone === 'good' ? '#3c6a2a' : '#7a5a3a' })));
    const sold = w.moneyLog.sold ?? 0, net = w.moneyLog.tax + sold - w.moneyLog.upkeep;
    const money = el('div', 'box', el('div', 'row', ico('gold'), dtxt('Money')),
      this.line('pop', 'Taxes', `+${w.moneyLog.tax.toFixed(0)} a day`, '#3c6a2a'),
      ...(sold >= 0.5 ? [this.line('cart', 'Goods and guests', `+${sold.toFixed(0)} a day`, '#3c6a2a')] : []),
      this.line('workers', 'Running costs', `-${w.upkeep().toFixed(0)} a day`, '#b4453a'),
      this.line('gold', 'Left over', `${net >= 0 ? '+' : ''}${net.toFixed(0)} a day`, net >= 0 ? '#3c6a2a' : '#b4453a'),
      ...(w.rank === 0 ? [dtxt('A Hamlet has no running costs. They start when you become a Village.', { wrap: contentW(), color: '#7a5a3a' })]
        : w.upkeepTop().slice(0, 3).map((t) => dtxt(`${t.n} x ${t.name}: ${t.gold.toFixed(0)} a day`, { color: '#7a5a3a' }))),
      ...(w.unpaid ? [dtxt('You can not pay! Workshops work at half speed. Build more homes, or demolish what you do not need.', { wrap: contentW(), color: '#b4453a' })] : []));
    const resLines = [dtxt('Tap one to see why it goes up or down:', { wrap: contentW(), color: '#7a5a3a' }), ...RES_KEYS.filter((k) => RES_RANK[k] <= w.rank).map((k) => {
      const r = report(w, k);
      const row = el('div', 'row between tapline', el('div', 'row', ico(k), dtxt(`${RES_NAMES[k]} ${tiny(w.res[k])}`)), el('div', 'row', dtxt(r.word, { color: TONE[r.tone] }), ico('play')));
      row.addEventListener('click', () => { audio.play('click'); this.resource(k); });
      return row;
    })];
    const rankBox = this.rankBox((n) => `${RANKS[w.rank].name}. To become a ${n}:`) ?? el('div', 'box', this.line('crown', RANKS[w.rank].name, 'Highest rank'), dtxt('The greatest place in the whole land!', { wrap: contentW() }));
    this.open('overview', 'Village', [
      this.cols(
        [food, money, el('div', 'box', ...resLines)],
        [
          rankBox,
          el('div', 'box',
            this.line('pop', 'Villagers', `${w.pop} / ${s.housing}`),
            this.line('home', 'In cottages', `${Math.round(s.popL[0])}`),
            this.line('home', 'In houses', `${Math.round(s.popL[1])}`),
            this.line('home', 'In manors and better', `${Math.round(s.popL[2])}`),
            this.line('workers', 'Jobs', `${s.jobs}  (${Math.round(s.staffing * 100)}% staffed)`),
            this.line('happy', 'Happiness', `${w.happiness}%`)),
          ...(w.treasures.length ? [el('div', 'box', el('div', 'row', ico('crown'), dtxt('Treasures')), ...TREASURES.filter((t) => w.hasTreasure(t.id)).map((t) => el('div', 'row', ico(t.icon), dtxt(t.name))))] : []),
          ...(w.finds.length ? [el('div', 'box', this.line('compass', 'Rare things', `${w.finds.length} of ${PLACES.length}`), ...(w.stars ? [this.line('star', 'Stars', `${w.stars}, everything +${w.stars}%`)] : []))] : []),
          ...(w.caravan ? [el('div', 'box', this.line('cart', 'Caravan', `${fmt(w.caravan.gold)} gold, back in ${Math.max(1, w.caravan.day - w.day)}d`))] : []),
          el('div', 'box', dtxt(this.tip(), { wrap: contentW() })),
        ],
      ),
    ]);
  }

  /** one resource, explained: is there enough, what adds and takes, what holds it up, and what to do */
  resource(k: keyof Res) {
    const w = this.game.world, r = report(w, k), f = flowsOf(w, k), W = contentW() - 22;
    const side = el('div', 'tabs', ...RES_KEYS.filter((x) => RES_RANK[x] <= w.rank).map((x) => {
      const t = report(w, x).tone;
      return btn([ico(x), txt(tiny(w.res[x]), { color: t === 'bad' ? '#ff8a7a' : undefined })], () => this.resource(x), 'tab' + (x === k ? ' active' : ''));
    }));
    const num = (n: number) => `${n > 0 ? '+' : '-'}${Math.abs(n) >= 100 ? Math.abs(n).toFixed(0) : Math.abs(n).toFixed(1)}`;
    const big = Math.max(1, ...f.in.map((x) => x.n), ...f.out.map((x) => -x.n));
    const bar = (x: { label: string; n: number }) => {
      const b = el('div', 'flowbar'); b.style.width = `${Math.max(2, (Math.abs(x.n) / big) * 100)}%`; b.style.background = x.n > 0 ? '#6a9a48' : '#c8665a';
      return el('div', 'col tight', el('div', 'row between', dtxt(x.label), dtxt(num(x.n), { color: x.n > 0 ? '#3c6a2a' : '#b4453a' })), b);
    };
    const left = [
      el('div', 'box', el('div', 'row between', el('div', 'row', ico(k, 2), dtxt(fmt(w.res[k]), { scale: 2 })), dtxt(r.word, { color: TONE[r.tone] })), dtxt(r.text, { wrap: W, color: TONE[r.tone] })),
      el('div', 'box', dtxt('On an average day', { wrap: W }), ...(f.in.length || f.out.length ? [...f.in, ...f.out].map(bar) : [dtxt('Nothing comes in or goes out.', { color: '#7a5a3a' })]),
        el('div', 'row between total', dtxt('Together'), dtxt(Math.abs(f.net) < 0.05 ? '0' : num(f.net), { color: f.net < -0.05 ? '#b4453a' : '#3c6a2a' })),
        Math.abs(f.you) * w.ledger.length >= 1 ? dtxt(`Not counted: ${f.you < 0 ? 'you spent' : 'you gained'} ${fmt(Math.abs(f.you) * w.ledger.length)} yourself by building, trading or gifts.`, { wrap: W, color: '#7a5a3a' }) : null),
    ];
    const right: HTMLElement[] = [];
    if (k !== 'gold') {
      if (r.tone !== 'good' && r.word !== 'Plenty') right.push(el('div', 'box', el('div', 'row', ico('star'), dtxt('What to do')), ...advise(w, k).slice(0, 4).map((a) => {
        const go = a.build ? btn([txt('Build')], () => { this.close(); this.game.setMode({ kind: 'place', def: DEF.get(a.build!)! }); }, 'gold')
          : a.show ? btn([txt('Show')], () => this.building(a.show!), '') : null;
        return el('div', 'row between', dtxt(a.t, { wrap: go ? W - 44 : W }), go);
      })));
      right.push(el('div', 'box', dtxt('How it is made'), ...steps(w, k).map((s) => el('div', 'row', ico(s.k), dtxt(s.t, { wrap: W - 16, color: TONE[s.tone] })))));
    }
    const waits = k === 'gold' ? 0 : waitingFor(w, k), need = wonderNeeds(w, k);
    right.push(el('div', 'box', dtxt('What it is for'), dtxt(FOR[k], { wrap: W, color: '#7a5a3a' }),
      waits ? dtxt(`${waits} home${waits === 1 ? ' is' : 's are'} ready to grow and only wait${waits === 1 ? 's' : ''} for this.`, { wrap: W, color: '#b4453a' }) : null,
      need ? dtxt(`Your wonder needs ${fmt(need)} for its next stage.`, { wrap: W, color: '#7a5a3a' }) : null));
    const y = this.current === 'resource' ? this.root.querySelector('.tabs')?.scrollTop ?? 0 : 0;
    this.open('resource', RES_NAMES[k], [this.cols(left, right)], { side });
    side.scrollTop = y;
    side.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  }

  /** what makes people happy, point by point */
  happiness() {
    const w = this.game.world, parts = w.joyParts(), sum = parts.reduce((a, p) => a + p.n, 0);
    this.open('happiness', 'Happiness', [this.cols(
      [el('div', 'box', el('div', 'row', ico('happy', 2), dtxt(`${w.happiness}%`, { scale: 2 })), ...parts.map((p) => this.line(p.icon, p.label, `${p.n >= 0 ? '+' : ''}${Math.round(p.n)}`, p.n >= 0 ? '#3c6a2a' : '#b4453a')),
        sum > 100 ? dtxt('It can not go above 100%.', { color: '#7a5a3a' }) : null)],
      [el('div', 'box', dtxt('What it does'), dtxt('Happy villagers pay more tax, and new ones move in faster.', { wrap: contentW(), color: '#7a5a3a' })),
        el('div', 'box', dtxt('How to raise it'), dtxt('Nice places count against how many people share them, so a growing city needs more wells, gardens, chapels and taverns.', { wrap: contentW(), color: '#7a5a3a' }))],
    )]);
  }

  private tip(): string {
    const w = this.game.world, s = w.stats();
    if (s.housing === 0) return 'Tip: build a Cottage next to a road so villagers can move in.';
    if (w.hungry) return 'Tip: the pantry is empty. Vegetable Farms, Fishing Huts and Cattle Farms feed the village. Fish and cattle work in winter too!';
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
    const unlocked = BUILDINGS.filter((b) => b.rank === rank && !b.hidden && !b.find);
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
    const saveBtn = btn([ico('save', 2), ltxt('Save village')], () => {
      const ok = this.game.save(true);
      if (!ok) audio.play('error');
      saveBtn.className = 'btn wide' + (ok ? '' : ' red');
      saveBtn.replaceChildren(ico(ok ? 'check' : 'warn', 2), ltxt(ok ? 'Saved!' : 'Could not save'));
    }, 'wide');
    this.open('menu', 'Menu', [
      ...(updateReady() ? [btn([ico('star', 2), ltxt('Update the game')], () => { if (this.game.save(true)) update(); else this.unsaved(() => update(), () => this.menu()); }, 'gold wide')] : []),
      el('div', 'cols',
        btn([ico('play', 2), ltxt('Back to village')], () => this.close(), 'gold wide'),
        btn([ico('pop', 2), ltxt('Overview')], () => this.overview(), 'wide'),
        btn([ico('star', 2), ltxt('How to play')], () => this.help(), 'wide'),
        btn([ico('book', 2), ltxt('Village Book')], () => this.book(), 'wide'),
        saveBtn,
        btn([ico('home', 2), ltxt('My villages')], () => this.villages(), 'wide'),
        btn([ico('flag', 2), ltxt(asksOpen(this.game.world) ? 'Requests' : 'Goals')], () => this.goals(), 'wide'),
        btn([ico('music', 2), ltxt('Settings')], () => this.settings(), 'wide'),
      ),
      el('div', 'center', dtxt(`Version ${VERSION}`, { color: '#7a5a3a' })),
    ]);
  }

  // ---------------------------------------------------------------- visitors
  visitor(said?: { text: string; good: boolean }) {
    const w = this.game.world, v = w.visitor;
    if (!v) { this.close(); return; }
    if (v.kind === 'merchant') {
      const again = (msg?: { text: string; good: boolean }) => this.visitor(msg);
      const y = this.root.querySelector('.scr-body')?.scrollTop ?? 0, same = this.current === 'visitor';
      const pct = (c: number) => `${Math.round(c * 100)}%`;
      const offers = (v.offers ?? []).map((t, i) => {
        const can = t.left > 0 && w.canAfford(t.o.give);
        return el('div', 'box offer',
          el('div', 'row', costRow(t.o.give, w.res), ico('play'), costRow(t.o.get, null)),
          t.note ? dtxt(t.note, { color: t.note.startsWith('G') ? '#3c6a2a' : '#b4453a' }) : null,
          t.left > 0
            ? btn([txt(`Trade (${t.left} left)`)], () => { if (w.trade(i)) { audio.play('coin'); again(); } else audio.play('error'); }, can ? 'green' : 'disabled')
            : dtxt('Sold out', { color: '#7a5a3a' }));
      });
      const left: HTMLElement[] = [
        el('div', 'hero', fitSprite(ART.merchantSprite().cv, 120, 70, 3)),
        el('div', 'box', dtxt(said ? said.text : `"I'll be in town for ${v.days} more day${v.days === 1 ? '' : 's'}. What do you need?"`, { wrap: contentW(), color: said ? (said.good ? '#3c6a2a' : '#7a5a3a') : undefined })),
      ];
      const t = TREASURES.find((x) => x.id === v.treasure);
      if (t) {
        let sure = false;
        const buy = btn([ltxt('Buy')], () => {
          if (w.res.gold < t.price) { audio.play('error'); return; }
          if (!sure) { sure = true; buy.replaceChildren(ltxt('Tap again to buy')); return; }
          if (w.buyTreasure()) { audio.play('magic'); again({ text: `The ${t.name} is yours! ${t.id === 'dragon' ? 'It cracks open... look up at the sky.' : t.desc}`, good: true }); }
        }, (w.res.gold >= t.price ? 'gold' : 'disabled') + ' wide');
        left.push(el('div', 'box', el('div', 'row', ico(t.icon, 2), dtxt(t.name)), dtxt(t.desc, { wrap: contentW(), color: '#7a5a3a' }), costRow({ gold: t.price }, w.res), buy));
      }
      const right: HTMLElement[] = [...offers];
      if (v.crate) {
        const c = v.crate;
        right.push(el('div', 'box', el('div', 'row', ico('lock', 2), dtxt('Mystery crate')),
          dtxt(`"No peeking!" ${pct(CRATE[0].chance)} are junk, ${pct(CRATE[2].chance + CRATE[3].chance)} are worth twice the price or more.`, { wrap: contentW(), color: '#7a5a3a' }),
          c.left > 0 ? el('div', 'offer', costRow({ gold: c.price }, w.res), btn([txt(`Open one (${c.left} left)`)], () => { const r = w.openCrate(); if (!r) { audio.play('error'); return; } audio.play(r.good ? 'goal' : 'dig'); again({ text: `You open the crate... ${r.text}`, good: r.good }); }, w.res.gold >= c.price ? 'green' : 'disabled')) : dtxt('No crates left', { color: '#7a5a3a' })));
      }
      // the caravan
      const odds = w.caravanOdds();
      const van = el('div', 'box', el('div', 'row', ico('cart', 2), dtxt('Send a caravan')));
      if (w.caravan) van.appendChild(dtxt(`${fmt(w.caravan.gold)} gold is on the road. Back in ${Math.max(1, w.caravan.day - w.day)} day${w.caravan.day - w.day <= 1 ? '' : 's'}.`, { wrap: contentW() }));
      else {
        van.appendChild(dtxt(`Gold leaves with my cousin and comes back in ${CARAVAN_DAYS} days. ${pct(odds[0].chance)}: bandits take ${odds[0].mult ? 'half' : 'it all'}. ${pct(odds[1].chance)}: x${odds[1].mult}. ${pct(odds[2].chance)}: x${odds[2].mult}. ${pct(odds[3].chance)}: x${odds[3].mult}. The carts hold up to ${fmt(w.caravanMax())} gold, and more as your village grows.`, { wrap: contentW(), color: '#7a5a3a' }));
        const most = Math.min(w.res.gold * 0.3, w.caravanMax());
        const sums = [1 / 6, 1 / 2, 1].map((f) => { const n = most * f, s = n >= 10000 ? 1000 : n >= 1000 ? 100 : 10; return Math.max(20, Math.floor(n / s) * s); }).filter((n, k, a) => n <= w.res.gold && a.indexOf(n) === k);
        van.appendChild(el('div', 'goods', ...sums.map((n) => btn([ico('gold'), txt(fmt(n))], () => { if (w.sendCaravan(n)) { audio.play('coin'); again({ text: `${fmt(n)} gold rolls out of town. Fingers crossed!`, good: true }); } }, 'gold'))));
      }
      right.push(van);
      this.open('visitor', 'Travelling Merchant', [this.cols(left, right)]);
      if (same && !said) this.root.querySelector('.scr-body')!.scrollTop = y;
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

  // ---------------------------------------------------------------- news
  /** everything that happened, newest first, and what is going on right now */
  news() {
    const w = this.game.world, fresh = w.news.filter((n) => n.tone !== 'info').slice(0, w.unread);
    w.readNews();
    const ago = (d: number) => (d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`);
    const now: HTMLElement[] = [this.line(['flower', 'sun', 'leaf', 'snow'][w.season], RANKS[w.rank].name, `${SEASONS[w.season]} ${w.dayOfSeason}, year ${w.year}`)];
    for (const b of w.buffs) { const bl = BLESSINGS.find((x) => x.id === b.id); now.push(this.line(bl?.icon ?? 'star', bl?.name ?? 'Festival', `${b.days} day${b.days === 1 ? '' : 's'} left`)); }
    if (w.caravan) { const d = Math.max(1, w.caravan.day - w.day); now.push(this.line('cart', `Caravan with ${fmt(w.caravan.gold)} gold`, `back in ${d} day${d === 1 ? '' : 's'}`)); }
    for (const b of w.buildings.values()) if (w.isWonder(b) && b.done !== undefined) { const d = Math.max(1, b.done - w.day); now.push(this.line('crown', w.nameOf(b), `${d} day${d === 1 ? '' : 's'} left`)); }
    const left: HTMLElement[] = [el('div', 'box', ...now)];
    if (w.visitor) left.push(btn([ico(w.visitor.kind === 'merchant' ? 'cart' : 'hat', 2), ltxt(w.visitor.kind === 'merchant' ? 'See the merchant' : 'See the wizard')], () => this.visitor(), 'gold wide'));
    const list = w.news.map((n) => el('div', 'row newsline' + (fresh.includes(n) ? ' new' : ''), ico(n.tone === 'bad' ? 'warn' : n.tone === 'good' ? 'star' : 'scroll'),
      el('div', 'col tight', dtxt(n.t, { wrap: contentW() - 20, color: n.tone === 'bad' ? '#b4453a' : undefined }), dtxt(ago(w.day - n.day), { color: '#7a5a3a' }))));
    this.open('news', 'News', [this.cols(left, [el('div', 'box', ...(list.length ? list : [dtxt('Nothing has happened yet. News about your village will show up here.', { wrap: contentW() })]))])]);
  }

  // ---------------------------------------------------------------- expeditions
  private scene(p: Place) { return el('div', 'scene', placePicture(p.id)); }
  /** the map of faraway places, or the trip that is under way */
  journeys() {
    const w = this.game.world, W = contentW();
    if (w.trip) { this.trip(); return; }
    const all = mapDone(w) ? [BEYOND_PLACE, ...PLACES] : PLACES;
    const cards = all.map((p) => {
      const got = p.id !== BEYOND && isFound(w, p), far = p.rank > w.rank;
      const card = el('div', 'card place' + (far ? ' cant' : ''), this.scene(p), dtxt(p.name, { center: true, wrap: W }),
        got ? el('div', 'row', ico('check'), dtxt(`You found: ${findName(p)}`, { color: '#3c6a2a', wrap: W - 16 }))
          : far ? el('div', 'row', ico('lock'), dtxt(RANKS[p.rank].name, { color: '#7a5a3a' })) : costRow(tripCost(w, p), w.res));
      card.addEventListener('click', () => { uiHooks.click(); this.place(p.id); });
      return card;
    });
    this.open('journeys', 'Expeditions', [
      el('div', 'box', dtxt(mapDone(w) ? 'You found every rare thing there is! Beyond the map, only stars are left. Each one makes everything 1% better.' : `Where should your explorers go? Each place hides one rare thing. You found ${w.finds.length} of ${PLACES.length}.`, { wrap: contentW(false) })),
      el('div', 'cols', ...cards)]);
  }

  /** one faraway place: what waits there and what the trip costs */
  place(id: string) {
    const w = this.game.world, p = placeOf(id), W = contentW(), cost = tripCost(w, p), star = p.id === BEYOND, def = DEF.get(p.find), got = !star && isFound(w, p), why = tripProblem(w, p);
    const pic = star ? ico('star', 5) : fitSprite(this.game.renderer.previewFor(def!), 60, 60, 2);
    this.open('place', p.name, [this.cols(
      [this.scene(p), el('div', 'box', el('div', 'row top', pic, el('div', 'col tight', dtxt(got ? 'You found:' : 'They say this is there:', { wrap: W - 70, color: '#7a5a3a' }), dtxt(findName(p), { wrap: W - 70 }), dtxt(star ? 'Everything +1%, forever' : def!.gives!, { wrap: W - 70, color: '#3c6a2a' })))),
        el('div', 'box', dtxt(p.about, { wrap: W }))],
      [got ? el('div', 'box', el('div', 'row', ico('check'), dtxt('Your explorers have been here.', { wrap: W - 16 })), dtxt(w.count(p.find) ? 'It stands in your village.' : 'It waits for a place: Build, Rare.', { wrap: W, color: '#7a5a3a' }))
        : el('div', 'box', el('div', 'row', ico('compass'), dtxt('The trip')), costRow(cost, w.res), w.knows.includes(p.id) ? dtxt('They know the way now, so it costs half.', { wrap: W, color: '#3c6a2a' }) : null,
          dtxt(`On the way they write ${LEGS} letters, and you decide what they do. They have ${HEARTS} hearts. If they lose both, they turn back.`, { wrap: W, color: '#7a5a3a' })),
      ...(got ? [] : [why ? el('div', 'box', el('div', 'row', ico(p.rank > w.rank ? 'lock' : 'warn'), dtxt(p.rank > w.rank ? `Unlocks at ${RANKS[p.rank].name}` : `${why}.`, { wrap: W - 16, color: '#b4453a' })))
        : btn([ico('compass', 2), ltxt('Off you go!')], () => { if (w.startTrip(p.id)) { audio.play('rank'); this.trip({ text: 'They wave, and off they go!', good: true }); } else audio.play('error'); }, 'green wide')])],
    )], { back: () => this.journeys() });
  }

  /** the trip under way: how far they are, and the letter to answer */
  trip(said?: { text: string; good: boolean }) {
    const w = this.game.world, t = w.trip, W = contentW();
    if (!t) { this.journeys(); return; }
    const p = placeOf(t.to), hearts = el('div', 'row', ...Array.from({ length: HEARTS }, (_, i) => { const h = ico('happy'); if (i >= t.hearts) h.classList.add('gone'); return h; }));
    const left: HTMLElement[] = [this.scene(p), el('div', 'box',
      el('div', 'row between', dtxt('The way'), dtxt(t.home ? 'Going home' : `${t.leg}/${LEGS}`)),
      el('div', 'dots', ...Array.from({ length: LEGS }, (_, i) => el('div', 'dot' + (i < t.leg ? ' on' : '')))),
      el('div', 'row between', dtxt('Hearts'), hearts),
      el('div', 'row between', dtxt('Gold they found'), el('div', 'row', ico('gold'), dtxt(fmt(t.gold)))))];
    const right: HTMLElement[] = [];
    if (said) right.push(el('div', 'box' + (said.good ? ' ready' : ' oops'), dtxt(said.text, { wrap: W, color: said.good ? '#3c6a2a' : '#b4453a' })));
    if (t.open) {
      const l = letterOf(t), cost = safeCost(w, t), can = w.canAfford(cost);
      const go = (brave: boolean) => { const r = w.answer(brave); if (!r) { audio.play('error'); return; } audio.play(!brave ? 'coin' : r.good ? 'goal' : 'error'); this.trip(r); };
      right.push(el('div', 'box', el('div', 'row', ico('scroll'), dtxt('Dear friends at home,', { color: '#8a5a1c' })), dtxt(l.text, { wrap: W }), dtxt('What should we do?', { wrap: W, color: '#7a5a3a' })),
        el('div', 'box', el('div', 'row between', dtxt('Safe', { color: '#3c6a2a' }), costRow(cost, w.res)), btn([ltxt(l.safe.label)], () => go(false), (can ? 'green' : 'disabled') + ' wide')),
        el('div', 'box', el('div', 'row between', dtxt('Brave', { color: '#b4453a' }), dtxt(`${Math.round(l.brave.chance * 100)}% to find gold`)), btn([ltxt(l.brave.label)], () => go(true), 'gold wide'), dtxt(t.hearts > 1 ? 'If it goes wrong, they lose a heart.' : 'If it goes wrong, they turn back.', { wrap: W, color: '#7a5a3a' })));
    } else {
      const d = Math.max(1, t.next - w.day), when = d === 1 ? 'tomorrow' : `in ${d} days`;
      right.push(el('div', 'box', dtxt(t.home === 'found' ? `They have it! They are on the way home and arrive ${when}.` : t.home === 'lost' ? `They have lost heart and turned back. They arrive ${when}, and next time it costs half.` : `They are walking. The next letter comes ${when}.`, { wrap: W })),
        btn([ltxt('Back to the village')], () => this.close(), 'gold wide'));
    }
    this.open('trip', p.name, [this.cols(left, right)]);
  }

  private pendingFind: string[] = [];
  queueFind(id: string) { if (this.current) this.pendingFind.push(id); else this.found(id); }
  /** they are home, and look what they brought */
  found(id: string) {
    const w = this.game.world, p = placeOf(id), W = contentW(), star = id === BEYOND, def = DEF.get(p.find);
    this.open('found', star ? 'A star!' : 'They are home!', [this.cols(
      [el('div', 'hero gold', el('div', 'center', star ? ico('star', 8) : fitSprite(this.game.renderer.previewFor(def!), 120, 84, 3)))],
      [el('div', 'box', dtxt(findName(p), { color: '#8a5a1c' }), dtxt(star ? `Everything in your village is 1% better now, forever. You have ${w.stars} star${w.stars === 1 ? '' : 's'}.` : def!.desc, { wrap: W }), star ? null : dtxt('It is yours. Place it wherever you like, for free. It works as long as it stands in your village.', { wrap: W, color: '#7a5a3a' })),
        ...(star ? [btn([ltxt('Wonderful!')], () => this.close(), 'gold wide')] : [btn([ico('build', 2), ltxt('Place it now', 80)], () => { this.pendingFind = []; this.close(); if (!this.current) this.game.setMode({ kind: 'place', def: def! }); }, 'gold wide'), btn([ltxt('Later')], () => this.close(), 'wide')])],
    )]);
  }

  // ---------------------------------------------------------------- what villagers ask for
  /** one request: who asks, what they say, how far it is and what they give */
  private askCard(a: Ask, i: number): HTMLElement {
    const w = this.game.world, st = askState(w, a), W = contentW();
    const act = () => {
      if (st.ok) {
        const done = w.finishAsk(i);
        if (!done) return;
        audio.play('goal');
        // a new rank or a finished gift comes first; otherwise say thank you on the same page
        this.goals(done);
        return;
      }
      this.returnTo = () => this.goals();
      if (a.kind === 'bring') this.resource(a.item as keyof Res);
      else if (a.kind === 'build') this.page(a.item, () => this.goals());
      else if (a.kind === 'raise') { const b = askTarget(w, a); if (b) this.building(b.id); }
      else if (a.kind === 'plant') { this.close(); this.game.setMode({ kind: 'paint', def: DEF.get('tree')! }); }
      else this.happiness();
    };
    const word = st.ok ? (a.kind === 'bring' ? 'Give' : 'Done!') : a.kind === 'plant' ? 'Plant' : a.kind === 'raise' || a.kind === 'build' ? 'Show me' : 'How?';
    return el('div', 'box' + (st.ok ? ' ready' : ''),
      el('div', 'row top', el('div', 'face', px(face(a.who), 1)), el('div', 'col tight', dtxt(askName(a), { color: '#8a5a1c' }), dtxt(askText(a), { wrap: W - 34 }))),
      el('div', 'row between', el('div', 'row', ico(st.icon), dtxt(st.todo, { wrap: W - 74 })), el('div', 'row', dtxt(st.need > 1 ? `${fmt(st.have)}/${fmt(st.need)}` : '', { color: st.ok ? '#3c6a2a' : '#b4453a' }), ico(st.ok ? 'check' : 'cross'))),
      el('div', 'row between', costRow({ gold: a.gold }, null), el('div', 'row', btn([txt('Not now')], () => { w.passAsk(i); this.goals(); }), btn([W < 180 ? txt(word) : ltxt(word)], act, st.ok ? 'green' : ''))));
  }

  /** a thank-you gift: pick one of four, they add up */
  gift() {
    const w = this.game.world, W = contentW();
    if (!w.giftsWaiting()) { this.goals(); return; }
    const cards = GIFTS.map((g) => {
      const n = w.gift(g.id), full = n >= GIFT_MAX;
      return el('div', 'box', el('div', 'row between', el('div', 'row', ico(g.icon, 2), dtxt(g.name)), dtxt(n ? g.total(n) : 'None yet', { color: '#7a5a3a' })), dtxt(g.each, { wrap: W }),
        btn([ltxt(full ? 'You have them all' : 'Choose this')], () => { if (!w.takeGift(g.id)) { audio.play('error'); return; } audio.play('magic'); if (w.giftsWaiting()) this.gift(); else this.goals(); }, full ? 'disabled wide' : 'gold wide'));
    });
    this.open('gift', 'A gift from everyone', [
      el('div', 'box', dtxt(`You helped ${w.asksDone} times! Your villagers want to give something back. Choose what you like best. Gifts add up, and you can pick the same one up to ${GIFT_MAX} times.`, { wrap: W * 2 })),
      this.cols([cards[0], cards[2]], [cards[1], cards[3]]),
    ], { back: () => this.goals() });
  }

  /** what is still needed for the next rank */
  private rankBox(title: (name: string) => string): HTMLElement | null {
    const w = this.game.world, list = rankChecks(w);
    if (!list) return null;
    return el('div', 'box', el('div', 'row', ico('crown'), dtxt(title(RANKS[w.rank + 1].name))),
      ...list.map((c) => el('div', 'row between', el('div', 'row', ico(c.icon), dtxt(`${fmt(Math.min(c.have, c.need))}/${fmt(c.need)} ${c.label}`)), ico(c.ok ? 'check' : 'cross'))));
  }

  // ---------------------------------------------------------------- goals
  /** the crown on the map: the first goals, and later what villagers ask for and the next rank */
  goals(thanks?: Ask) {
    const w = this.game.world;
    this.returnTo = null;
    // a new rank is celebrated right away
    if (this.pendingRank.length) { this.close(); return; }
    if (asksOpen(w)) {
      const left: HTMLElement[] = [], right: HTMLElement[] = [];
      if (thanks) left.push(el('div', 'box ready', el('div', 'row top', el('div', 'face', px(face(thanks.who), 1)), el('div', 'col tight', dtxt(`${askName(thanks)}: Thank you so much!`, { wrap: contentW() - 34, color: '#3c6a2a' }), costRow({ gold: thanks.gold }, null)))));
      left.push(...w.asks.map((a, i) => this.askCard(a, i)));
      if (!w.asks.length) left.push(el('div', 'box', dtxt('Everybody is happy with you! Somebody will think of something new very soon.', { wrap: contentW() })));
      const got = GIFTS.filter((g) => w.gift(g.id)), wait = w.giftsWaiting(), all = GIFTS.length * GIFT_MAX * GIFT_EVERY;
      if (w.trip?.open) right.push(btn([ico('scroll', 2), ltxt('Read the letter')], () => { this.returnTo = () => this.goals(); this.journeys(); }, 'gold wide'));
      else if (w.trip || w.countActive('guild')) right.push(btn([ico('compass', 2), ltxt('Expeditions')], () => { this.returnTo = () => this.goals(); this.journeys(); }, 'wide'));
      if (wait) right.push(btn([ico('star', 2), ltxt(wait > 1 ? `Choose ${wait} gifts` : 'Choose your gift')], () => this.gift(), 'gold wide'));
      right.push(el('div', 'box', el('div', 'row', ico('star'), dtxt('Thank-you gifts')),
        ...(w.asksDone < all ? [el('div', 'row between', dtxt('Until the next gift'), dtxt(`${w.asksDone % GIFT_EVERY}/${GIFT_EVERY}`)), el('div', 'dots', ...Array.from({ length: GIFT_EVERY }, (_, i) => el('div', 'dot' + (i < w.asksDone % GIFT_EVERY ? ' on' : ''))))] : [dtxt('You have every gift there is!', { wrap: contentW() })]),
        ...got.map((g) => el('div', 'row', ico(g.icon), dtxt(g.total(w.gift(g.id)))))));
      right.push(this.rankBox((n) => `Next: become a ${n}`) ?? el('div', 'box', el('div', 'row', ico('crown'), dtxt(`${RANKS[w.rank].name}: the highest rank`)), dtxt('There is no greater place in the whole land. Your villagers still have plenty of wishes, though.', { wrap: contentW() })));
      const wo = [...w.buildings.values()].filter((b) => w.isWonder(b) && w.nextStage(b));
      for (const b of wo) right.push(btn([ico('crown', 2), ltxt(w.nameOf(b))], () => { this.returnTo = () => this.goals(); this.building(b.id); }, 'wide'));
      right.push(...this.blessingBox());
      this.open('goals', 'Requests', [this.cols(left, right)]);
      return;
    }
    const list = GOALS.map((g, i) => {
      const done = i < w.goal, now = i === w.goal;
      const row = el('div', 'row between', el('div', 'row', ico(done ? 'check' : now ? 'flag' : 'lock'), dtxt(g.text + (now && g.progress ? '  ' + g.progress(w) : ''), { color: done ? '#7a8a6a' : undefined })),
        costRow(g.reward, null));
      return now ? el('div', 'col', row, dtxt(g.hint, { wrap: contentW(), color: '#7a5a3a' })) : row;
    });
    const right: HTMLElement[] = [];
    right.push(...[this.rankBox((n) => `Next: become a ${n}`)].filter((x) => !!x), ...this.blessingBox());
    right.push(el('div', 'box', dtxt(this.tip(), { wrap: contentW() })));
    this.open('goals', 'Goals', [this.cols([el('div', 'box', dtxt('Getting started'), ...list)], right)]);
  }

  private blessingBox(): HTMLElement[] {
    const w = this.game.world;
    return w.buffs.length ? [el('div', 'box', dtxt('Blessings & events:'), ...w.buffs.map((b) => {
      const bl = BLESSINGS.find((x) => x.id === b.id);
      return this.line(bl?.icon ?? 'star', bl?.name ?? 'Harvest Festival', `${b.days} day${b.days === 1 ? '' : 's'} left`);
    }))] : [];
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
          p('Want to know what a building does? Open the Village Book in the Menu.'),
          p('Tap any number at the top to see what adds to it, what uses it, and what to do.'),
        ],
        [
          p('Vegetable farms rest in winter, but fishing huts keep working. Stock up before the snow!'),
          p('Grow your hamlet into a Village to unlock wheat, windmills, bakeries and sawmills.'),
          p('With a well, a market, bread and planks, cottages grow into Houses that pay more tax. Sheep give wool, wool becomes cloth, and cloth turns Houses into Manors.'),
          p('Buildings cost a little gold to run every day, more as your village grows. Homes pay for them with taxes.'),
          p('Tap a building to upgrade it. At level 3 it picks one of two paths, up to level 5. Homes grow into Manors by themselves and then pick a path too.'),
          p('Tap the crown to see what villagers ask for. They pay you, and every fifth time you pick a gift that lasts forever.'),
          p('Move any building for free: Build, Tools, Move Buildings. While you hold one, hearts show who would be a good neighbour.'),
          p('Tap a signpost at the forest edge to clear more land.'),
          p('There is no rush. Hearthwood saves itself every day. In Menu, My villages, you can keep five villages and a backup file of each.'),
        ],
      ),
    ]);
  }
}
