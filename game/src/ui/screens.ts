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
import { px, btn, uiHooks, costRow, el, fmt, ico, say, thumb, txt, fitSprite, trimmed, tiny, sideInsets, uiScale } from './dom';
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

/** every page the back arrow can return to */
const PAGES = ['villages', 'village', 'unsaved', 'remove', 'rename', 'newVillage', 'book', 'page', 'building', 'paths', 'wonder', 'dice', 'plot', 'overview', 'resource', 'happiness', 'rankUp', 'menu',
  'visitor', 'news', 'journeys', 'place', 'trip', 'found', 'gift', 'goals', 'settings', 'help'];
/** pages opened with a message to show once; with a + the first word says which page it is */
const SAYS = new Set(['visitor', 'trip', 'goals', 'village+', 'newVillage+', 'dice+']);

export class Screens {
  root: HTMLElement;
  current: string | null = null;
  private pendingRank: number[] = [];
  /** the pages behind the one on the screen, oldest first, and how far down each was read */
  private trail: { key: string; name: string; show: () => void; top: number }[] = [];
  /** the page being opened, and the one that is on the screen */
  private visit = { key: '', name: '', show: () => {} };
  private shown = '';

  constructor(private game: Game) {
    this.root = document.getElementById('screen')!;
    // every page notes how to open it again, so the back arrow can go back one step at a time
    const me = this as unknown as Record<string, (...a: unknown[]) => void>;
    for (const name of PAGES) {
      const run = me[name].bind(this);
      me[name] = (...args: unknown[]) => {
        // what was said last time ("Thank you!") is not said again on the way back
        const keep = SAYS.has(name) ? [] : SAYS.has(name + '+') ? args.slice(0, 1) : args;
        this.visit = { name, key: [name, ...keep.filter((x) => typeof x !== 'function')].join(':'), show: () => me[name](...keep) };
        run(...args);
      };
    }
  }

  /** the back arrow: one step back, to where you were on that page; from the first page, back to the village */
  back() {
    const left = this.shown;
    this.trail.pop();
    // every round takes a page off the trail, so this always ends
    while (this.trail.length) {
      const to = this.trail[this.trail.length - 1];
      to.show();
      if (!this.current || this.shown === to.key) return;
      // it is gone (a merchant who left, a building that was demolished), or it leads on to another page
      this.trail = this.trail.filter((t) => t !== to);
      if (this.trail[this.trail.length - 1]?.key !== this.shown) continue;
      if (this.shown !== left) return;
      this.trail.pop();
    }
    if (this.game.playing) this.close(); else this.title();
  }

  close() {
    this.root.classList.remove('open');
    this.root.style.background = '';
    this.root.replaceChildren();
    this.current = null;
    this.trail = [];
    this.shown = '';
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

  // ---------------------------------------------------------------- how a page is put together
  /** a slim title bar and one calm sheet under it, with a panel or a list of groups on its left when there is one */
  private open(name: string, title: string, body: Kid[], opts: { side?: HTMLElement; cls?: string; /** start at the top, also when this page was already open */ top?: boolean } = {}) {
    const v = this.visit, last = this.trail[this.trail.length - 1], at = this.trail.findIndex((t) => t.key === v.key);
    const read = this.root.querySelector('.scr-body')?.scrollTop ?? 0;
    if (last && this.shown === last.key) last.top = read;
    // the same kind of page takes the place of the one before: turning pages in the book is one step, not twenty
    if (at >= 0) this.trail.length = at + 1;
    else { if (last?.name === v.name) this.trail.pop(); this.trail.push({ ...v, top: 0 }); }
    const top = opts.top ? 0 : this.trail[this.trail.length - 1].top;
    this.shown = v.key;
    this.current = name;
    this.root.style.background = '';
    const back = btn([ico('back', 1.5)], () => this.back(), 'backbtn');
    back.setAttribute('aria-label', 'Back');
    const scroll = el('div', 'scr-body ' + (opts.cls ?? ''), el('div', 'sheet', ...body));
    this.root.replaceChildren(el('div', 'scr-head', back, el('div', 'title', txt(title, { scale: 1.5 }))), el('div', 'scr-main', opts.side ?? null, scroll));
    this.root.classList.add('open');
    this.game.hud.setVisible(false);
    scroll.scrollTop = top;
  }

  /** the panel on the left: a picture that fills it, a few words, and things to do at the bottom */
  private panel(pic: HTMLElement, words: Kid[] = [], acts: Kid[] = []) {
    return el('div', 'panel-left', pic, el('div', 'words', ...words), acts.length ? el('div', 'acts', ...acts) : null);
  }
  private act(icon: string, label: string, run: () => void, cls = '') {
    const b = el('button', 'act ' + cls, ico(icon, 0.9), say(label, 'b'));
    b.addEventListener('click', () => { uiHooks.click(); run(); });
    return b;
  }
  /** the groups of a page, down its left side */
  private groups(list: { id: string; name: string; icon: string; badge?: string }[], on: string, pick: (id: string) => void) {
    return el('div', 'groups', ...list.map((g) => {
      const b = el('button', 'group' + (g.id === on ? ' on' : ''), ico(g.icon, 0.85), say(g.name, 'b'), g.badge ? el('span', 'dotnum', say(g.badge, 'num')) : null);
      b.addEventListener('click', () => { uiHooks.click(); pick(g.id); });
      return b;
    }));
  }
  /** a part of the sheet; a thin line keeps it apart from the one before */
  private sec(title: string | null, ...kids: Kid[]) { return el('section', 'sec', title ? say(title, 'h') : null, ...kids); }
  /** one line: what it is on the left, how much on the right */
  private line(icon: string, label: string, value: string, tone: Tone | '' = '') {
    return el('div', 'ln', ico(icon, 0.75), say(label, 'grow'), say(value, `num ${tone}`));
  }
  /** one line with a name, a few words under it, and something to tap at the end */
  private item(pic: HTMLElement, name: string, words: Kid[], end: Kid = null, cls = '') {
    return el('div', 'item ' + cls, el('div', 'pic', pic), el('div', 'grow', say(name, 'b'), ...words), end ? el('div', 'end', end) : null);
  }
  private go(label: string, run: () => void, cls = 'green', icon = '') { return btn([icon ? ico(icon) : null, say(label, 'b')], run, cls); }
  /** what is still missing to pay this, and where to read how to get it */
  private missing(cost: Partial<Res>): HTMLElement | null {
    const w = this.game.world, short = RES_KEYS.filter((k) => (cost[k] ?? 0) > w.res[k]);
    if (!short.length) return null;
    const p = el('div', 'why', say(`${w.missing(cost)}. `, 'bad'));
    for (const k of short.slice(0, 2)) { const a = el('button', 'link', say(`How to get ${RES_NAMES[k].toLowerCase()}`, 'b')); a.addEventListener('click', () => { uiHooks.click(); this.resource(k); }); p.append(a); }
    return p;
  }
  private hero(cv: HTMLElement, cls = '') { return el('div', 'hero ' + cls, cv); }
  private preview(def: BuildingDef, wide: number, high: number, scale = 3) { return def.tool === 'road' ? ico('road', 3) : fitSprite(this.game.renderer.previewFor(def), wide, high, scale); }
  private small(def: BuildingDef) { return def.tool === 'road' ? ico('road', 1.7) : thumb(this.game.renderer.previewFor(def), 40, 26); }

  // ---------------------------------------------------------------- title
  title() {
    const g = this.game, any = store.any();
    this.current = 'title';
    this.trail = [];
    this.shown = '';
    g.hud.setVisible(false);
    const small = window.innerHeight < 500;
    this.root.replaceChildren(el('div', 'title-scr',
      txt('Hearthwood', { scale: small ? 4 : 6, color: '#f4d27a' }),
      say(g.slot && store.name(g.slot) !== 'Hearthwood' ? store.name(g.slot) : 'a cozy village in the woods', 'sub'),
      el('div', 'start',
        g.slot ? this.go('Continue', () => { this.close(); g.resume(); }, 'gold wide') : null,
        any ? this.go('My villages', () => this.villages(), (g.slot ? '' : 'gold ') + 'wide') : this.go('Begin', () => { this.close(); g.newGame(); }, 'gold wide'),
        any ? null : this.go('Open a backup', () => this.newVillage(1), 'wide')),
      el('div', 'version', updateReady() ? this.go('Update the game', () => update(), 'gold') : say(`Version ${VERSION}`, 'num'))));
    this.root.classList.add('open');
    this.root.style.background = 'transparent';
  }

  // ---------------------------------------------------------------- the five villages
  villages() {
    const g = this.game;
    if (g.playing) g.save(true);
    const cards = store.list().map((s) => {
      const now = g.playing && s.n === g.slot, card = el('button', 'card' + (now ? ' now' : ''));
      if (s.state === 'empty') card.append(el('div', 'view none', ico('plus', 1.5)), say('New village', 'b'), say('Empty place', 'q'));
      else card.append(this.shot(s), say(s.name, 'b'), s.state === 'bad' ? say('Can\'t be opened', 'bad') : say(`${RANKS[s.rank].name}, ${fmt(s.pop)} people`, 'q'));
      card.addEventListener('click', () => { audio.play('click'); if (s.state === 'empty') this.newVillage(s.n); else this.village(s.n); });
      return card;
    });
    this.open('villages', 'My villages', [
      g.saveBad ? this.sec(null, say('Your phone could not save your village just now. Open it below and keep a backup file.', 'p bad')) : null,
      this.sec(null, el('div', 'slots', ...cards), say('Every village is saved on its own. Tap one to play it, rename it or keep a backup.', 'p q'))], { cls: 'wide' });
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
    const backup = () => {
      if (now) g.save(true);
      const f = store.backup(n);
      if (!f) return;
      giveFile(f).then((r) => {
        if (this.current !== 'village') return;
        if (r === 'cancelled') this.village(n, { text: 'No backup was kept.', good: false });
        else this.village(n, r === 'done' ? { text: 'The backup file is on its way. If you chose Save to Files, you will find it there. To bring it back, open it from an empty place.', good: true } : { text: 'The backup did not work on this device.', good: false });
      });
    };
    this.open('village', s.name, [
      said ? this.sec(null, say(said.text, 'p ' + (said.good ? 'good' : 'bad'))) : null,
      s.state === 'bad' ? this.sec(null, say('This save is damaged and can\'t be opened. It is still here, and nothing will write over it.', 'p bad'))
        : this.sec(null, this.go(now ? 'Back to village' : 'Play', () => {
          if (now) { this.close(); return; }
          if (g.playing && !g.save(true)) { this.unsaved(() => this.play(n)); return; }
          this.play(n);
        }, 'gold wide', 'play')),
      this.sec(null,
        this.item(ico('save'), 'Keep a backup', [say('A file you can save on your phone, just in case.', 'q')], this.go('Back up', backup, '')),
        this.item(ico('scroll'), 'Name', [say(s.name, 'q')], this.go('Rename', () => this.rename(n), '')),
        this.item(ico('shovel'), 'Delete village', [say('Gone for good.', 'q')], this.go('Delete', () => this.remove(n), 'danger'))),
    ], { side: this.panel(this.shot(s, 'hero shot'), s.state === 'ok' ? [say(`${RANKS[s.rank].name}`, 'b'), say(`${fmt(s.pop)} people, ${fmt(s.gold)} gold`, 'q'), say(`Year ${s.year}, ${SEASONS[s.season].toLowerCase()}`, 'q'), s.at ? say(`Saved: ${ago(s.at).toLowerCase()}`, 'q') : null] : []) });
  }

  private play(n: number) {
    this.close();
    if (!this.game.openSlot(n)) this.village(n);
  }

  /** a question with two answers */
  private ask(name: string, title: string, words: string, stay: string, no: () => void, leave: string, yes: () => void) {
    this.open(name, title, [this.sec(null, say(words, 'p'), el('div', 'two', this.go(stay, no, 'gold'), this.go(leave, yes, 'danger')))], { cls: 'narrow' });
  }
  /** moving to another village while the phone refuses to save this one */
  private unsaved(go: () => void) {
    this.ask('unsaved', 'Not saved', `Your phone could not save ${store.name(this.game.slot)} just now. If you leave, what you did since the last save is lost.`, 'Stay here', () => this.villages(), 'Leave anyway', go);
  }
  private remove(n: number) {
    const g = this.game;
    this.ask('confirm', 'Delete village', `Delete ${store.name(n)} for good? This can't be undone. Your other villages stay as they are.`, 'Keep it', () => this.village(n), 'Yes, delete it', () => {
      store.remove(n);
      if (n === g.slot) g.leave();
      this.villages();
    });
  }

  /** a field for a name and a button for another idea */
  private nameField(value: string): { box: HTMLElement; get: () => string } {
    const input = el('input', 'name');
    input.type = 'text'; input.maxLength = NAME_MAX; input.value = value; input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('autocapitalize', 'words'); input.setAttribute('autocorrect', 'off'); input.setAttribute('enterkeyhint', 'done'); input.setAttribute('aria-label', 'Name of the village');
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    // iPhone slides the page up for the keyboard: put it back
    input.addEventListener('blur', () => { input.value = cleanName(input.value) || value; window.scrollTo(0, 0); });
    const box = el('div', 'namebox', input, this.go('Another idea', () => { value = store.freshName(input.value); input.value = value; }, ''));
    return { box, get: () => cleanName(input.value) || value };
  }

  private rename(n: number) {
    const f = this.nameField(store.name(n));
    this.open('rename', 'Rename village', [this.sec('What is it called?', f.box, this.go('Save name', () => { store.rename(n, f.get()); this.village(n); }, 'gold wide', 'check'))], { cls: 'narrow' });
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
      problem ? this.sec(null, say(problem, 'p bad')) : null,
      this.sec('What is it called?', f.box, this.go('Start', () => {
        const name = f.get(), go = () => { this.close(); g.newGame(n, name); };
        if (g.playing && !g.save(true)) this.unsaved(go); else go();
      }, 'gold wide', 'play')),
      this.sec(null, this.item(ico('save'), 'Do you have a backup?', [say('Bring back a village you saved as a file.', 'q')], this.go('Open a backup', () => file.click(), '')), file)], { cls: 'narrow' });
  }

  // ---------------------------------------------------------------- building
  /** building happens on the map, from the shelf */
  build(tab?: Category) { this.close(); if (!this.current) this.game.openShelf(tab); }
  isLocked(def: BuildingDef) { return def.find ? !this.game.world.finds.includes(def.id) : def.rank > this.game.world.rank; }
  /** where a rare thing waits, or the rank that unlocks a building */
  lockWord(def: BuildingDef) { return def.find ? PLACES.find((p) => p.find === def.id)!.name : RANKS[def.rank].name; }

  // ---------------------------------------------------------------- the village book
  private chapter: Category = 'homes';
  /** every building in the game, by chapter */
  book() {
    const w = this.game.world;
    const cards = bookPages(this.chapter).map((def) => {
      const n = w.count(def.id), card = el('button', 'card', el('div', 'pic', this.small(def)), say(def.name, 'b'),
        this.isLocked(def) ? el('div', 'row', ico('lock', 0.6), say(def.find ? 'Not found yet' : RANKS[def.rank].name, 'q')) : say(n ? `You have ${n}` : 'None yet', n ? 'good' : 'q'));
      card.addEventListener('click', () => { uiHooks.click(); this.page(def.id); });
      return card;
    });
    this.open('book', 'Village Book', [el('div', 'cards', ...cards)], { cls: 'wide', side: this.groups(CATEGORIES.filter((c) => c.id !== 'tools'), this.chapter, (id) => { this.chapter = id as Category; for (const t of this.trail) t.top = 0; this.book(); this.top(); }) });
  }
  private top() { const e = this.root.querySelector('.scr-body'); if (e) e.scrollTop = 0; }

  /** a building at several levels, all drawn at the same scale so you see it grow */
  private looks(def: BuildingDef, levels: number[], path: 0 | 1 | undefined, wide: number, high = 60): HTMLElement[] {
    const all = levels.map((n) => trimmed(this.game.renderer.buildingSprite(def.id, FIELD_TYPES.has(def.id) ? 99 : 0, n, false, path).cv));
    const scale = [1.5, 1, 0.75, 0.5].find((k) => all.every((c) => c.width * k <= wide && c.height * k <= high)) ?? 0.5;
    return all.map((c) => px(c, scale));
  }
  /** what each level of a path gives, one line for each */
  private pathLines(type: string, p: Path, now?: number): HTMLElement[] {
    const first = firstPathLevel(type);
    return p.steps.map((u, k) => el('div', 'lvl' + (first + k === now ? ' on' : ''), say(`${first + k}`, 'num'), say(`${u.gives}${u.happiness && u.happiness !== UPGRADES[type]?.happiness && !/appiness/.test(u.gives) ? `, happiness +${u.happiness}` : ''}`)));
  }
  /** two paths side by side; every part of one stands level with the same part of the other */
  private pathDuo(def: BuildingDef, now: number | undefined, mine: 0 | 1 | undefined, foot?: (i: 0 | 1) => HTMLElement): HTMLElement {
    // half of the sheet; on a page with a panel at its side there is less
    const wide = Math.min(foot ? 400 : 300, (window.innerWidth - sideInsets()) / uiScale() - (foot ? 14 : 146)) / 2 - 12;
    const first = firstPathLevel(def.id), show = def.w === 1 && first === 3 ? [3, 4, 5] : [first, MAX_LEVEL], both = [0, 1] as const, P = PATHS[def.id];
    return el('div', 'duo',
      ...both.map((i) => el('div', 'dname', el('div', 'row', ico(P[i].icon), say(P[i].name, 'h')), say(P[i].about, 'q'))),
      ...both.map((i) => el('div', 'trio', ...this.looks(def, show, i, wide / show.length - 3, 60))),
      ...both.map((i) => el('div', 'lvls', ...this.pathLines(def.id, P[i], mine === i ? now : undefined))),
      ...(foot ? both.map(foot) : []));
  }

  /** one building in the book: what it is, what it does, how it grows and what belongs with it */
  page(id: string) {
    const w = this.game.world, def = DEF.get(id)!, text = BOOK[id];
    if (!text) return;
    const n = w.count(id), locked = this.isLocked(def), why = this.game.whyNot(def), wonder = id in WONDERS;

    // the facts
    const facts: HTMLElement[] = [], F = (i: string, l: string, v: string) => facts.push(this.line(i, l, v));
    const home = id === 'cottage' ? HOME_LEVELS : id === 'courtyard' ? COURTYARD_LEVELS : null;
    if (home) { F('pop', 'Homes for', `${home[0].housing} people`); F('gold', 'Tax a day', `${home[0].tax} gold each`); }
    for (const k of RES_KEYS) if (def.produces?.[k]) F(k, 'Makes a day', `${def.produces[k]} ${RES_NAMES[k].toLowerCase()}`);
    for (const k of RES_KEYS) if (def.consumes?.[k]) F(k, 'Uses a day', `${def.consumes[k]} ${RES_NAMES[k].toLowerCase()}`);
    if (def.workers) F('workers', 'Workers', `${def.workers}`);
    if (def.happiness) F('happy', 'Happiness', `+${def.happiness}`);
    if (def.radius) F('eye', 'Reaches', `${def.radius} tiles`);
    if (!def.tool) { F('home', 'Size', def.w * def.d === 1 ? '1 tile' : `${def.w} by ${def.d} tiles`); F('road', 'Needs a road', def.needsRoad ? 'Yes' : 'No'); }
    const run = w.upkeepFor(id, wonder ? WONDERS[id].length + 1 : 1);
    if (run >= 0.05) F('gold', 'Running costs', `${run.toFixed(1)} gold a day`);

    const parts: Kid[] = [this.sec(null, say(text.is, 'p q'), say(text.does, 'p')),
      this.sec('Good to know', ...text.tips.map((t) => el('div', 'tip', ico('leaf', 0.7), say(t))))];
    if (facts.length) parts.push(this.sec('At a glance', el('div', 'lines2', ...facts)));

    // how it grows
    const first = PATHS[id] ? firstPathLevel(id) : 0, stairs: { name: string; gives: string; cost: Partial<Res>; rank?: number }[] = [];
    if (home) home.forEach((h) => stairs.push({ name: h.name, gives: `${h.housing} people, each pays ${h.tax} gold`, cost: h.upgrade }));
    else if (id === 'grandhall') stairs.push({ name: def.name, gives: 'Two laws to choose from', cost: {} }, ...HALL_STAGES.map((u) => ({ name: u.name, gives: u.gives, cost: u.cost, rank: u.rank })));
    else if (wonder) WONDERS[id].forEach((s) => stairs.push({ name: s.stage, gives: '', cost: s.cost }));
    else if (UPGRADES[id]) { const u = UPGRADES[id]; stairs.push({ name: def.name, gives: def.gives ?? '', cost: {} }, { name: u.name, gives: u.gives, cost: u.cost, rank: u.rank }); }
    if (stairs.length) {
      const pics = this.looks(def, stairs.map((_, i) => (wonder ? i + 2 : i + 1)), undefined, 62, 46);
      parts.push(this.sec(wonder ? 'How it is built' : 'How it grows', ...stairs.map((s, i) => this.item(pics[i], `${wonder ? 'Stage' : 'Level'} ${i + 1}: ${s.name}`,
        [s.gives ? say(s.gives, 'q') : null, s.rank && s.rank > w.rank ? el('div', 'row', ico('lock', 0.6), say(RANKS[s.rank].name, 'q')) : null], Object.keys(s.cost).length ? costRow(w.price(s.cost), null) : null, 'tall')),
        home ? say('A home pays for this itself, from your stores, as soon as it has everything it needs.', 'p q') : null));
    }
    if (first) parts.push(this.sec('Then you pick one of two paths', this.pathDuo(def, undefined, undefined)));

    // who it likes to stand beside, and who it works with
    const likes = friendsFor(id, true), open = (e: HTMLElement, other: string) => { e.classList.add('tapline'); e.addEventListener('click', () => { uiHooks.click(); this.page(other); }); return e; };
    if (likes.length) parts.push(this.sec('Good neighbours', say('Side by side, or with one tile between them. It is only a bonus: everything works anywhere, and each kind counts once.', 'p q'),
      ...likes.map((f) => { const d = DEF.get(f.side === 'home' ? 'cottage' : f.side)!; return open(this.item(this.small(d), f.name, [say(`${f.why}.`, 'q')], say(helps(f.help) || 'You help them', 'num good')), d.id); })));
    parts.push(this.sec('Works together with', ...text.with.map(([other, how]) => { const d = DEF.get(other)!; return open(this.item(this.small(d), d.name, [say(how, 'q')], ico('play', 0.8)), other); })));

    // turn the page
    const all = bookPages(), at = all.findIndex((d) => d.id === id), turn = (d: BuildingDef, next: boolean) => {
      const a = ico('back', 0.9);
      if (next) a.style.transform = 'scaleX(-1)';
      const b = el('button', 'act turn', ...(next ? [say('Next', 'b'), a] : [a, say('Before', 'b')]));
      b.setAttribute('aria-label', d.name);
      b.addEventListener('click', () => { uiHooks.click(); if (chapterOf(d) !== this.chapter) { this.chapter = chapterOf(d); for (const t of this.trail) if (t.name === 'book') t.top = 0; } this.page(d.id); });
      return b;
    };
    const state = locked ? el('div', 'row', ico('lock', 0.7), say(def.find ? `Waits in ${this.lockWord(def).replace('The ', 'the ')}` : `Unlocks when you become a ${RANKS[def.rank].name}`, 'bad'))
      : def.unique ? say(n ? 'You have it, and one is enough' : 'You need only one', n ? 'good' : 'q') : def.tool ? null : say(n ? `You have ${n}` : 'You have none yet', n ? 'good' : 'q');
    this.open('page', def.name, parts, { side: this.panel(this.hero(this.preview(def, 104, 66, 3)),
      [state, why ? null : costRow(w.price(def.cost), w.res), why ? null : this.go(def.find ? 'Place it' : 'Build it', () => { this.close(); if (!this.current) this.game.pick(def); }, 'gold wide', 'build')],
      [turn(all[(at + all.length - 1) % all.length], false), turn(all[(at + 1) % all.length], true)]) });
  }

  // ---------------------------------------------------------------- building details
  building(id: number) {
    const w = this.game.world, b = w.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!, lv = w.level(b), max = w.maxLevel(b), isHome = w.isHome(b);
    const lines: HTMLElement[] = [];
    const L = (i: string, l: string, v: string, tone: Tone | '' = '') => lines.push(this.line(i, l, v, tone));
    const pct = (n: number) => `+${Math.round(n * 100)}%`, u = w.up(b), s = w.stats(), mine = w.staffMap().get(b.id) ?? 0, road = w.hasRoadAccess(b);

    // what is wrong comes first, in words
    const wrong: Kid[] = [];
    if (def.needsRoad && !road) wrong.push(say('It needs a road beside it, or it does nothing.', 'p bad'));
    else if (def.workers && mine < 1) wrong.push(say(w.pop < s.jobs ? 'Not enough villagers for every job. Food is always staffed first, so more homes will help.' : 'Connect a road so workers can get here.', 'p bad'));
    if (w.isExtra(b)) wrong.push(say(`You have ${w.count(b.type)}, but one is enough: the others only make people happy and cost gold. Remove an extra one and you get everything you paid back.`, 'p bad'));

    // then what it does
    const out = w.output(b), part = def.workers ? mine : 1;
    for (const k of RES_KEYS) if (out.produces[k]) L(k, 'Makes a day', `${+(out.produces[k]! * part).toFixed(1)} ${RES_NAMES[k].toLowerCase()}`);
    for (const k of RES_KEYS) if (out.consumes[k]) L(k, 'Uses a day', `${+(out.consumes[k]! * part).toFixed(1)} ${RES_NAMES[k].toLowerCase()}`, w.res[k] < 0.5 ? 'bad' : '');
    if (out.sells) L('gold', `Sells ${w.pathOf(b)!.goods}`, `${(out.sells * mine).toFixed(0)} gold a day`, 'good');
    if (isHome) {
      const kind = w.friendsOf(b).reduce((n, f) => n + (f.help.tax ?? 0), 0);
      L('pop', 'Homes for', `${w.housingOf(b)} people`);
      L('gold', 'Taxes', `${+(w.taxOf(b) * (1 + kind)).toFixed(2)} gold each`);
      if (lv >= 2) L('bread', 'Bread', w.breadOk ? 'Well fed' : 'Out of bread', w.breadOk ? 'good' : 'bad');
      if (lv >= 3) L('cloth', 'Cloth', w.clothOk ? 'Well dressed' : 'Out of cloth', w.clothOk ? 'good' : 'bad');
    }
    if (def.workers) L('workers', 'Workers', `${Math.round(mine * def.workers)} of ${def.workers}`, mine < 1 ? 'bad' : '');
    if (w.joyOf(b)) L('happy', 'Happiness', `+${w.joyOf(b)}`);
    if (w.reach(b)) L('eye', 'Reaches', `${w.reach(b)} tiles`);
    const season = w.season, sIcon = ['flower', 'sun', 'leaf', 'snow'][season];
    if (b.type === 'farm') L(sIcon, `${SEASONS[season]} harvest`, `x${w.farmSeason(b)}`);
    if (b.type === 'veg') L(sIcon, `${SEASONS[season]} harvest`, `x${w.vegSeason(b)}${w.vegSeason(b) > VEG_SEASON_MULT[season] ? ' (greenhouse)' : ''}`);
    if (b.type === 'fishing') L(sIcon, `${SEASONS[season]} catch`, `x${w.fishSeason(b)}`);
    if (b.type === 'farm' || b.type === 'veg') {
      const g = w.growth(b);
      if (g.wizard) L('star', 'Wizard magic', pct(g.wizard), 'good');
      if (g.potion) L('leaf', 'Growing potions', pct(g.potion), 'good');
      if (g.water) L('water', 'Water Tower', pct(g.water), 'good');
      if (g.glass) L('leaf', 'Glass Garden', pct(g.glass), 'good');
    }
    if ((b.type === 'farm' || b.type === 'veg' || b.type === 'cattle') && w.best('farms')) L('book', 'Farm School', pct(w.best('farms')), 'good');
    if (b.type === 'wizard' || b.type === 'greenhouse' || u?.boost) L('wheat', b.type === 'greenhouse' ? 'Vegetable Farms in reach' : 'Farms in reach', `${w.farmsNear(b)}`, w.farmsNear(b) ? '' : 'bad');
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
      L('happy', 'Varied diet', w.diet ? 'Yes, happiness +10' : 'Not yet', w.diet ? 'good' : '');
      L('meat', 'All farms make / need', `${m.made.toFixed(1)} / ${m.need.toFixed(1)}`);
    }
    if (w.upkeepOf(b) >= 0.05) L('gold', 'Running costs', `${w.upkeepOf(b).toFixed(1)} gold a day`);

    const parts: Kid[] = [wrong.length ? this.sec(null, ...wrong) : null];
    if (b.type === 'guild') parts.push(this.sec(null, this.go(w.trip?.open ? 'Read the letter' : 'Expeditions', () => this.journeys(), 'gold wide', w.trip?.open ? 'scroll' : 'compass')));
    if (b.type === 'tavern') parts.push(this.sec(null, this.go('Play dice', () => this.dice(id), 'gold wide', 'star')));
    if (w.isWonder(b)) parts.push(this.wonderPart(id));
    if (b.type === 'grandhall') parts.push(this.lawPart(id));
    parts.push(this.upgradePart(id));
    const up = w.upgradeChecks(b);
    if (up) parts.push(this.sec(`Grows into ${/^[AE]/.test(up.to) ? 'an' : 'a'} ${up.to} by itself`, say(up.checks.every((c) => c.ok) ? 'It has everything it needs. One moment!' : 'What it still needs:', 'p q'),
      ...up.checks.map((c) => el('div', 'ln', ico(c.icon, 0.75), say(c.label, 'grow'), c.ok ? ico('check', 0.8) : say('not yet', 'q')))));
    if (b.type === 'trading') {
      // tap a good to allow or forbid selling it
      const goods = (Object.keys(TRADE_PRICE) as (keyof Res)[]).filter((k) => RES_RANK[k] <= w.rank);
      parts.push(this.sec('What may it sell?', say('Tap to choose. Green is for sale.', 'p q'), el('div', 'chips', ...goods.map((k) => {
        const cell = btn([ico(k, 0.8), say(RES_NAMES[k], 'b')], () => {
          w.sells = w.sells.includes(k) ? w.sells.filter((x) => x !== k) : [...w.sells, k];
          cell.className = 'btn' + (w.sells.includes(k) ? ' green' : '');
        }, w.sells.includes(k) ? 'green' : '');
        return cell;
      }))));
    }
    // good neighbours: which ones it has, and which ones it would like
    const likes = friendsFor(b.type, true), has = new Set(w.friendsAt(b.type, b.tx, b.ty, b.w, b.d, b.id, true).friends.map((f) => f.side));
    if (lines.length) parts.push(this.sec(null, ...lines));
    if (likes.length) parts.push(this.sec('Good neighbours', ...likes.map((f) => el('div', 'ln' + (has.has(f.side) ? '' : ' dim'), ico(has.has(f.side) ? 'happy' : 'plus', 0.75), say(f.name, 'grow'), say(helps(f.help) || 'You help them', 'num ' + (has.has(f.side) ? 'good' : ''))))));

    // the first tap on Remove says what you get back
    const words = el('div', 'col'), refund = w.refundOf(b), about = say(brief(w.pathOf(b)?.about ?? def.desc), 'q');
    const calm = () => { words.closest('.panel-left')?.classList.remove('asking'); words.replaceChildren(...[max > 1 && !w.isWonder(b) ? el('div', 'lvbar', say(`Level ${lv} of ${max}`, 'num'), el('div', 'dots', ...Array.from({ length: max }, (_, i) => el('i', i < lv ? 'on' : '')))) : null, about].filter((x): x is HTMLElement => !!x)); };
    calm();
    const gone = () => { w.demolish(id); this.game.renderer.puff(b.tx, b.ty); this.close(); };
    this.open('building', w.nameOf(b), parts, { side: this.panel(
      this.hero(fitSprite(this.game.renderer.buildingSprite(b.type, FIELD_TYPES.has(b.type) ? 99 : b.variant, lv, false, b.path).cv, 118, 66, 3)), [words],
      [this.act('move', 'Move', () => { this.close(); this.game.setMode({ kind: 'move', b }); }), BOOK[b.type] ? this.act('book', 'Read', () => this.page(b.type)) : null,
        this.act('shovel', def.find ? 'Put away' : 'Remove', () => {
          if (def.find) { gone(); return; }
          words.closest('.panel-left')!.classList.add('asking');
          words.replaceChildren(say('Remove it for good?', 'b'), Object.keys(refund).length ? el('div', 'row wrap', say('You get back', 'q'), costRow(refund, null)) : say('You get nothing back.', 'q'), el('div', 'two', this.go('Keep it', calm, ''), this.go('Remove', gone, 'danger sure')));
        }, 'danger')]) });
  }

  /** pay for one building, or for as many of the same kind as you can: the first tap shows the price, the second pays */
  private payPart(cost: Partial<Res>, count: number, words: string, run: (n: number) => void): Kid[] {
    const w = this.game.world, can = w.affords(cost, count), note = el('div', 'note'), why = this.missing(w.price(cost));
    let sure = false, shown = false;
    const one = this.go(words, () => {
      if (!w.affords(cost, 1)) { audio.play('error'); return; }
      if (!sure) { sure = true; one.replaceChildren(say('Tap again to pay', 'b')); return; }
      run(1);
    }, can ? 'green' : 'disabled');
    const n = can || count;
    const all = count < 2 || can < 2 ? null : this.go(can < count ? `${words} ${can} of ${count}` : `${words} all ${count}`, () => {
      if (!shown) { shown = true; note.replaceChildren(say(`${n} together cost`, 'q'), costRow(w.costOf(cost, n), w.res)); all!.replaceChildren(say(`Tap again to pay for ${n}`, 'b')); return; }
      const now = w.affords(cost, n);
      if (!now) { audio.play('error'); return; }
      run(n);
    }, '');
    return [el('div', 'pay', costRow(w.price(cost), w.res), el('div', 'paybtns', all, one)), note, why];
  }

  /** the next level of a building, or the way to its two paths */
  private upgradePart(id: number): Kid {
    const w = this.game.world, b = w.buildings.get(id)!, lv = w.level(b), max = w.maxLevel(b);
    if (max < 2 || w.isWonder(b)) return null;
    const now = w.up(b), other = w.pathOf(b) ? PATHS[b.type][b.path ? 0 : 1] : null;
    const change = other && this.go(`Change to ${other.name}`, () => this.paths(id), 'text');
    if (w.mustChoose(b)) return this.sec('Ready for something bigger', say('Pick one of two paths. You can change it later.', 'p'), this.go('Choose a path', () => this.paths(id), 'gold wide', 'star'));
    const u = w.nextUpgrade(b);
    if (!u) return now && lv >= max ? this.sec('As good as it gets', say(`${now.gives}.`, 'p'), change) : null;
    const joy = (u.happiness ?? 0) - (now?.happiness ?? 0), problem = w.rank < u.rank ? w.buyProblem(b) : null;
    return this.sec(now?.name === u.name ? `Upgrade to level ${lv + 1}` : `Upgrade to ${u.name}`,
      say(`${u.gives}${u.mult ? ', with the same workers.' : '.'}${joy > 0 && !/appiness/.test(u.gives) ? ` Happiness +${joy}.` : ''}`, 'p'),
      ...(problem ? [costRow(w.price(u.cost), null), el('div', 'row', ico('lock', 0.7), say(problem, 'q'))] : this.payPart(u.cost, w.sameAs(b).length, 'Upgrade', (n) => { if (w.buyMany(b, n)) this.building(id); })),
      change);
  }

  /** the two paths of a building side by side: what each does at every level, and what it costs to take it */
  paths(id: number) {
    const w = this.game.world, b = w.buildings.get(id);
    if (!b || !PATHS[b.type]) return;
    const lv = w.level(b), def = DEF.get(b.type)!, count = w.sameAs(b).length;
    const foot = (i: 0 | 1): HTMLElement => {
      const p = PATHS[b.type][i];
      if (b.path === i) return el('div', 'foot', el('div', 'row', ico('check', 0.8), say(`This is your path, level ${lv}`, 'good')));
      if (w.mustChoose(b)) return el('div', 'foot', ...this.payPart(p.steps[0].cost, count, 'Choose', (n) => { if (w.buyMany(b, n, i)) this.building(id); }));
      return el('div', 'foot', say(`Change and stay at level ${lv}:`, 'q'), ...this.payPart(w.switchCost(b), count, 'Change', (n) => { if (w.switchPath(b, n)) this.building(id); }));
    };
    this.open('paths', b.path === undefined ? 'Choose a path' : 'Change path', [this.sec(null, this.pathDuo(def, lv, b.path, foot))], { cls: 'wide' });
  }

  /** a wonder's next stage, or what it does now that it stands */
  private wonderPart(id: number): HTMLElement {
    const w = this.game.world, b = w.buildings.get(id)!, def = DEF.get(b.type)!, total = WONDERS[b.type].length, lv = w.level(b), st = w.nextStage(b);
    if (!st) return this.sec('It is finished!', say(`${def.gives!}.`, 'p good'), w.isActive(b) ? null : say('It needs a road to work.', 'p bad'));
    const bar = el('div', 'lvbar', say(`Stage ${lv} of ${total}`, 'num'), el('div', 'dots', ...WONDERS[b.type].map((_, i) => el('i', i < lv - 1 ? 'on' : i === lv - 1 && b.done !== undefined ? 'now' : ''))));
    if (b.done !== undefined) { const d = Math.max(1, b.done - w.day); return this.sec(st.stage, bar, say(`The builders are at work: ${d} day${d === 1 ? '' : 's'} left.`, 'p good')); }
    const cost = w.price(st.cost), can = w.canAfford(cost) && w.isActive(b);
    let sure = false;
    const go = this.go('Start this stage', () => {
      if (!w.canAfford(cost) || !w.isActive(b)) { audio.play('error'); return; }
      if (!sure) { sure = true; go.replaceChildren(say('Tap again to start', 'b')); return; }
      if (w.startStage(b)) { audio.play('place'); this.building(id); }
    }, can ? 'green' : 'disabled');
    return this.sec(st.stage, bar, say(`Takes ${WONDER_DAYS} days. When it is all finished: ${def.gives!.charAt(0).toLowerCase()}${def.gives!.slice(1)}.`, 'p'), el('div', 'pay', costRow(cost, w.res), el('div', 'paybtns', go)), this.missing(cost));
  }

  private pendingWonder: number[] = [];
  queueWonder(b: { id: number }) { if (this.current) this.pendingWonder.push(b.id); else this.wonder(b.id); }
  /** the full-screen celebration when a wonder is finished */
  wonder(id: number) {
    const w = this.game.world, b = w.buildings.get(id);
    if (!b) return;
    const def = DEF.get(b.type)!;
    this.open('wonder', `The ${def.name}!`, [this.sec(null, say(def.desc, 'p')), this.sec('What it brings', say(`${def.gives!}.`, 'p good'), say('The whole city celebrates for three days.', 'p q'), this.go('Magnificent!', () => this.close(), 'gold wide'))],
      { side: this.panel(this.hero(fitSprite(this.game.renderer.previewFor(def), 118, 130, 2), 'gold tall')) });
  }

  /** the hall's laws: one at a time, changed once a season */
  private lawPart(id: number): HTMLElement {
    const w = this.game.world, stage = w.hallStage(), wait = w.lawWait(), now = LAWS.find((l) => w.hasLaw(l.id));
    return this.sec('Laws', say(!stage ? 'Connect the hall to a road first.' : wait ? `You can change the law in ${wait} day${wait === 1 ? '' : 's'}.` : 'Choose one. You can change it again after a season.', 'p q'),
      ...LAWS.map((l) => {
        const open = l.stage <= stage, on = now?.id === l.id;
        return this.item(ico(open ? l.icon : 'lock'), l.name, [say(l.desc, 'q')], on ? (wait ? say('In force', 'good b') : this.go('Cancel', () => { w.chooseLaw(null); this.building(id); }, ''))
          : open ? this.go('Choose', () => { if (w.chooseLaw(l.id)) { audio.play('bell'); this.building(id); } else audio.play('error'); }, wait ? 'disabled' : 'green')
            : say(l.stage === 2 ? 'Town Hall' : 'City Hall', 'q'), on ? 'on' : open ? '' : 'dim');
      }));
  }

  // ---------------------------------------------------------------- dice at the tavern
  private stake = DICE_STAKES[0];
  dice(id: number, last?: { a: number; b: number; won: number; stake: number }) {
    const w = this.game.world, left = w.diceLeft();
    if (w.res.gold < this.stake) this.stake = [...DICE_STAKES].reverse().find((s) => s <= w.res.gold) ?? DICE_STAKES[0];
    const table = this.hero(el('div', 'pair', px(ART.dieSprite(last?.a ?? 3), 2.5), px(ART.dieSprite(last?.b ?? 4), 2.5)), 'dice');
    const words = !last ? 'Two dice, and you guess the total. Feeling lucky?' : last.won ? `${last.a + last.b}! You win ${fmt(last.won)} gold.` : `${last.a + last.b}. You lose ${fmt(last.stake)} gold.`;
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
        table.firstElementChild!.replaceChildren(px(ART.dieSprite(1 + Math.floor(Math.random() * 6)), 2.5), px(ART.dieSprite(1 + Math.floor(Math.random() * 6)), 2.5));
      }, 80);
    };
    this.open('dice', 'Dice Night', [
      this.sec('How much do you bet?', el('div', 'even four', ...DICE_STAKES.map((s) =>
        btn([ico('gold', 0.7), say(fmt(s), 'num')], () => { if (busy || w.res.gold < s) { audio.play('error'); return; } this.stake = s; this.dice(id, last); }, s === this.stake ? 'gold' : w.res.gold < s ? 'disabled' : '')))),
      this.sec(left ? 'Tap your guess to roll' : 'The dice are resting. Come back tomorrow.', el('div', 'even three', ...BETS.map((b) => btn([el('div', 'col mid', say(b.name, 'b'), say(`pays ${b.pays} times`, 'num'))], () => roll(b.id), left && w.res.gold >= this.stake ? 'green' : 'disabled'))),
        say('The house wins a little more often than you do.', 'p q')),
    ], { side: this.panel(table, [say(words, last ? (last.won ? 'good b' : 'bad b') : ''), this.line('gold', 'Your gold', fmt(w.res.gold)), this.line('star', 'Rolls left today', `${left}`)]) });
  }

  // ---------------------------------------------------------------- forest plots
  plot(px_: number, py: number) {
    const w = this.game.world, cost = w.nextPlotCost(), info = w.plotInfo(px_, py), can = w.canAfford(cost), r = this.game.renderer;
    const trees = el('div', 'pair');
    for (let i = 0; i < 3; i++) trees.appendChild(fitSprite(r.clumps[(px_ * 3 + py + i * 5) % 16].cv, 40, 60, 1));
    this.open('plot', 'Wild Forest', [
      this.sec('Clear this land', el('div', 'pay', costRow(cost, w.res), el('div', 'paybtns', this.go('Clear the forest', () => { if (w.unlockPlot(px_, py)) this.close(); else audio.play('error'); }, can ? 'green' : 'disabled', 'tree'))), this.missing(cost)),
      this.sec('What you will find', this.line('tree', 'Wood from the trees', `about ${Math.round(info.timber * 0.78 * 0.4)}`), this.line('water', 'Water', info.water ? `${info.water} tiles` : 'none'), this.line('stone', 'Rocks, just for looks', info.rocks ? `${info.rocks}` : 'none')),
    ], { side: this.panel(this.hero(trees, 'forest'), [say('Old trees crowd this patch of land. Clear them to make room for your village to grow.', 'q')]) });
  }

  // ---------------------------------------------------------------- overview
  private view: 'goods' | 'money' | 'people' | 'treasures' = 'goods';
  overview() {
    const w = this.game.world, s = w.stats(), parts: Kid[] = [];
    const rare = w.treasures.length + w.finds.length + w.stars > 0 || !!w.caravan;
    if (this.view === 'treasures' && !rare) this.view = 'goods';
    if (this.view === 'goods') {
      parts.push(this.sec(null, ...w.foodAdvice().lines.map((l) => say(l.t, 'p ' + (l.tone === 'info' ? 'q' : l.tone)))));
      parts.push(this.sec('Everything you have', say('Tap one to see why it goes up or down.', 'p q'), ...RES_KEYS.filter((k) => RES_RANK[k] <= w.rank).map((k) => {
        const r = report(w, k), row = el('button', 'ln tapline', ico(k, 0.85), say(RES_NAMES[k], 'grow'), say(tiny(w.res[k]), 'num'), say(r.word, 'state ' + r.tone), ico('play', 0.6));
        row.addEventListener('click', () => { audio.play('click'); this.resource(k); });
        return row;
      })));
    } else if (this.view === 'money') {
      const sold = w.moneyLog.sold ?? 0, net = w.moneyLog.tax + sold - w.moneyLog.upkeep;
      parts.push(this.sec(null, w.unpaid ? say('You can not pay! Workshops work at half speed. Build more homes, or remove what you do not need.', 'p bad') : null,
        el('div', 'big', ico('gold', 1.5), say(`${net >= 0 ? '+' : '-'}${fmt(Math.abs(net))}`, 'num ' + (net >= 0 ? 'good' : 'bad')), say('gold a day left over', 'q'))),
        this.sec('Where it comes from', this.line('pop', 'Taxes', `+${fmt(w.moneyLog.tax)} a day`, 'good'), sold >= 0.5 ? this.line('cart', 'Goods and guests', `+${fmt(sold)} a day`, 'good') : null),
        this.sec('Where it goes', this.line('workers', 'Running costs', `-${fmt(w.upkeep())} a day`, 'bad'),
          ...(w.rank === 0 ? [say('A Hamlet has no running costs. They start when you become a Village.', 'p q')] : w.upkeepTop().slice(0, 5).map((t) => el('div', 'ln sub', say(`${t.n} x ${t.name}`, 'grow q'), say(t.gold.toFixed(0), 'num q'))))));
    } else if (this.view === 'people') {
      const homes = this.line('home', 'In Cottages', `${Math.round(s.popL[0])}`);
      parts.push(this.sec(null, el('div', 'big', ico('pop', 1.5), say(`${w.pop}`, 'num'), say(`people, and room for ${s.housing}`, 'q'))),
        this.sec('Where they live', homes, this.line('home', 'In Houses', `${Math.round(s.popL[1])}`), this.line('home', 'In Manors and better', `${Math.round(s.popL[2])}`)),
        this.sec('How they are', this.line('workers', 'Jobs', `${s.jobs}, ${Math.round(s.staffing * 100)}% filled`, s.staffing < 1 ? 'bad' : ''), (() => { const l = this.line('happy', 'Happiness', `${w.happiness}%`); l.classList.add('tapline'); l.append(ico('play', 0.6)); l.addEventListener('click', () => { uiHooks.click(); this.happiness(); }); return l; })()),
        this.sec('A tip', say(this.tip(), 'p q')));
    } else parts.push(
      w.caravan ? this.sec('On the road', this.line('cart', `Caravan with ${fmt(w.caravan.gold)} gold`, `back in ${days(w.caravan.day - w.day)}`)) : null,
      w.finds.length || w.stars ? this.sec(`Rare things: ${w.finds.length} of ${PLACES.length}`, ...w.finds.map((f) => { const d = DEF.get(f)!; return this.item(this.small(d), d.name, [say(d.gives!, 'q')], w.count(f) ? null : say('not placed', 'bad')); }), w.stars ? this.line('star', `${w.stars} star${w.stars === 1 ? '' : 's'}`, `everything +${w.stars}%`, 'good') : null) : null,
      w.treasures.length ? this.sec('Treasures from the merchant', ...TREASURES.filter((t) => w.hasTreasure(t.id)).map((t) => this.item(ico(t.icon), t.name, [say(t.desc, 'q')]))) : null);
    this.open('overview', 'Your village', parts, { side: this.groups([{ id: 'goods', name: 'Goods', icon: 'food' }, { id: 'money', name: 'Money', icon: 'gold' }, { id: 'people', name: 'People', icon: 'pop' }, ...(rare ? [{ id: 'treasures', name: 'Treasures', icon: 'crown' }] : [])], this.view, (id) => { this.view = id as typeof this.view; this.overview(); this.top(); }) });
  }

  /** one resource, explained: is there enough, what to do, what adds and takes, what holds it up */
  resource(k: keyof Res) {
    const w = this.game.world, r = report(w, k), f = flowsOf(w, k), tone = (t: Tone) => (t === 'info' ? 'q' : t);
    const y = this.current === 'resource' ? this.root.querySelector('.groups')?.scrollTop ?? 0 : 0;
    const side = el('div', 'groups', ...RES_KEYS.filter((x) => RES_RANK[x] <= w.rank).map((x) => {
      const b = el('button', 'group' + (x === k ? ' on' : ''), ico(x, 0.85), say(RES_NAMES[x], 'b'), report(w, x).tone === 'bad' ? el('span', 'dotnum bad', say('!', 'num')) : null);
      b.addEventListener('click', () => { uiHooks.click(); this.resource(x); });
      return b;
    }));
    const num = (n: number) => `${n > 0 ? '+' : '-'}${Math.abs(n) >= 100 ? Math.abs(n).toFixed(0) : Math.abs(n).toFixed(1)}`;
    const big = Math.max(1, ...f.in.map((x) => x.n), ...f.out.map((x) => -x.n));
    const bar = (x: { label: string; n: number }) => {
      const b = el('div', 'flowbar ' + (x.n > 0 ? 'in' : 'out')); b.style.width = `${Math.max(2, (Math.abs(x.n) / big) * 100)}%`;
      return el('div', 'flow', el('div', 'ln', say(x.label, 'grow'), say(num(x.n), 'num ' + (x.n > 0 ? 'good' : 'bad'))), b);
    };
    const parts: Kid[] = [this.sec(null, el('div', 'big', ico(k, 1.5), say(fmt(w.res[k]), 'num'), say(r.word, 'b ' + tone(r.tone))), say(r.text, 'p'))];
    if (k !== 'gold' && r.tone !== 'good' && r.word !== 'Plenty') parts.push(this.sec('What to do', ...advise(w, k).slice(0, 4).map((a) => el('div', 'todo', say(a.t, 'grow'),
      a.build ? this.go('Build', () => { this.close(); if (!this.current) this.game.pick(DEF.get(a.build!)!); }, 'gold') : a.show ? this.go('Show', () => this.building(a.show!), '') : null))));
    parts.push(this.sec('On an average day', ...(f.in.length || f.out.length ? [...f.in, ...f.out].map(bar) : [say('Nothing comes in or goes out.', 'p q')]),
      el('div', 'ln total', say('Together', 'grow b'), say(Math.abs(f.net) < 0.05 ? '0' : num(f.net), 'num ' + (f.net < -0.05 ? 'bad' : 'good'))),
      Math.abs(f.you) * w.ledger.length >= 1 ? say(`Not counted: ${f.you < 0 ? 'you spent' : 'you gained'} ${fmt(Math.abs(f.you) * w.ledger.length)} yourself by building, trading or gifts.`, 'p q') : null));
    if (k !== 'gold') parts.push(this.sec('How it is made', ...steps(w, k).map((s) => el('div', 'ln', ico(s.k, 0.75), say(s.t, 'grow ' + tone(s.tone))))));
    const waits = k === 'gold' ? 0 : waitingFor(w, k), need = wonderNeeds(w, k);
    parts.push(this.sec('What it is for', say(FOR[k], 'p'),
      waits ? say(`${waits} home${waits === 1 ? ' is' : 's are'} ready to grow and only wait${waits === 1 ? 's' : ''} for this.`, 'p bad') : null,
      need ? say(`Your wonder needs ${fmt(need)} for its next stage.`, 'p q') : null));
    this.open('resource', RES_NAMES[k], parts, { side });
    side.scrollTop = y;
    side.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }

  /** what makes people happy, point by point */
  happiness() {
    const w = this.game.world, parts = w.joyParts(), sum = parts.reduce((a, p) => a + p.n, 0);
    this.open('happiness', 'Happiness', [
      this.sec(null, el('div', 'big', ico('happy', 1.5), say(`${w.happiness}%`, 'num'), say(w.happiness >= 80 ? 'Everybody hums on the way to work.' : w.happiness >= 50 ? 'People like it here.' : 'People are a bit gloomy.', 'q'))),
      this.sec('Where it comes from', ...parts.map((p) => this.line(p.icon, p.label, `${p.n >= 0 ? '+' : ''}${Math.round(p.n)}`, p.n >= 0 ? 'good' : 'bad')), sum > 100 ? say('It can not go above 100%.', 'p q') : null),
      this.sec('What it does', say('Happy villagers pay more tax, and new ones move in faster.', 'p')),
      this.sec('How to raise it', say('Nice places count against how many people share them, so a growing city needs more wells, gardens, chapels and taverns.', 'p')),
    ], { cls: 'narrow' });
  }

  private tip(): string {
    const w = this.game.world, s = w.stats();
    if (s.housing === 0) return 'Build a Cottage next to a road so villagers can move in.';
    if (w.hungry) return 'The pantry is empty. Vegetable Farms, Fishing Huts and Cattle Farms feed the village. Fish and cattle work in winter too!';
    if (s.staffing < 1) return 'There are more jobs than villagers. Build more homes so every workplace is staffed.';
    if (w.rank >= 1 && s.houses === 0) return 'Cottages grow into Houses when they have a well and a market nearby, bread in the larder and planks to build with.';
    if (!w.breadOk) return 'Houses need bread. Wheat farms feed the windmill, the windmill feeds the bakery.';
    if (w.happiness < 60) return 'Wells, gardens, shrines and chapels make villagers happier, so they move in faster and pay more tax.';
    if (w.season === 2 && w.res.food < w.pop * 3) return 'Winter is coming and vegetable farms rest in the cold. Stock up on food!';
    return 'Tap the signposts at the forest edge to clear new land for your village.';
  }

  // ---------------------------------------------------------------- rank up
  queueRankUp(rank: number) {
    if (this.current) this.pendingRank.push(rank);
    else this.rankUp(rank);
  }
  rankUp(rank: number) {
    const r = RANKS[rank], fresh = BUILDINGS.filter((b) => b.rank === rank && !b.hidden && !b.find);
    this.open('rank', `A new ${r.name}!`, [this.sec(null, say(r.blurb, 'p')),
      this.sec('You can build these now', el('div', 'cards', ...fresh.map((d) => { const c = el('button', 'card', el('div', 'pic', this.small(d)), say(d.name, 'b')); c.addEventListener('click', () => { uiHooks.click(); this.page(d.id); }); return c; }))),
      this.sec(null, this.go('Wonderful!', () => this.close(), 'gold wide'))], { side: this.panel(this.hero(ico('crown', 5), 'gold tall')) });
  }

  // ---------------------------------------------------------------- menu
  menu() {
    const tile = (icon: string, label: string, run: () => void) => { const b = el('button', 'tile', ico(icon, 1.25), say(label, 'b')); b.addEventListener('click', () => { uiHooks.click(); run(); }); return b; };
    const save = tile('save', 'Save now', () => {
      const ok = this.game.save(true);
      if (!ok) audio.play('error');
      save.classList.toggle('bad', !ok);
      save.replaceChildren(ico(ok ? 'check' : 'warn', 1.25), say(ok ? 'Saved!' : 'Could not save', 'b'));
    });
    const asks = asksOpen(this.game.world);
    this.open('menu', 'Menu', [
      updateReady() ? this.sec(null, this.go('Update the game', () => { if (this.game.save(true)) update(); else this.unsaved(() => update()); }, 'gold wide', 'star')) : null,
      el('div', 'tiles',
        tile('pop', 'Your village', () => this.overview()), tile('crown', asks ? 'Your villagers' : 'Goals', () => this.goals()),
        tile('book', 'Village Book', () => this.book()), tile('scroll', 'News', () => this.news()),
        tile('star', 'How to play', () => this.help()), tile('home', 'My villages', () => this.villages()),
        tile('music', 'Settings', () => this.settings()), save),
      say(`Version ${VERSION}. Your village saves itself every day.`, 'p q mid')], { cls: 'wide' });
  }

  // ---------------------------------------------------------------- visitors
  private stall: 'trade' | 'treasure' | 'crate' | 'caravan' = 'trade';
  visitor(said?: { text: string; good: boolean }) {
    const w = this.game.world, v = w.visitor;
    if (!v) { this.close(); return; }
    const again = (msg?: { text: string; good: boolean }) => this.visitor(msg), told = said ? this.sec(null, say(said.text, 'p ' + (said.good ? 'good' : 'q'))) : null;
    if (v.kind === 'wizard') {
      this.open('visitor', 'The Wandering Wizard', [this.sec('Choose a small blessing', ...(v.blessings ?? []).map((id) => {
        const b = BLESSINGS.find((x) => x.id === id)!;
        return this.item(ico(b.icon, 1.5), b.name, [say(`${b.desc} Lasts ${BLESSING_DAYS} days.`)], this.go('Choose', () => { w.chooseBlessing(id); audio.play('magic'); this.close(); this.game.hud.toast(`${b.name}! ${b.desc}`); }, 'gold'), 'mid');
      }))], { side: this.panel(this.hero(fitSprite(ART.wizardSprite().cv, 60, 74, 3), 'gold'), [say('"Ah, what a charming little place! Choose wisely... or don\'t, it\'s all rather fun."', 'q')]) });
      return;
    }
    const pct = (c: number) => `${Math.round(c * 100)}%`, t = TREASURES.find((x) => x.id === v.treasure), parts: Kid[] = [told];
    if ((this.stall === 'treasure' && !t) || (this.stall === 'crate' && !v.crate)) this.stall = 'trade';
    if (this.stall === 'trade') parts.push(this.sec('You give, you get', ...(v.offers ?? []).map((o, i) => {
      const can = o.left > 0 && w.canAfford(o.o.give);
      return el('div', 'deal', costRow(o.o.give, w.res), ico('play', 0.8), costRow(o.o.get, null), el('div', 'grow', say(o.left ? `${o.left} left` : 'sold out', 'q'), o.note ? say(o.note, o.note.startsWith('G') ? 'good' : 'bad') : null),
        o.left ? this.go('Trade', () => { if (w.trade(i)) { audio.play('coin'); again(); } else audio.play('error'); }, can ? 'green' : 'disabled') : null);
    }), (v.offers ?? []).some((o) => o.left && !w.canAfford(o.o.give)) ? say('Red numbers are more than you have.', 'p q') : null));
    if (this.stall === 'treasure' && t) {
      let sure = false;
      const buy = this.go('Buy it', () => {
        if (w.res.gold < t.price) { audio.play('error'); return; }
        if (!sure) { sure = true; buy.replaceChildren(say('Tap again to buy', 'b')); return; }
        if (w.buyTreasure()) { audio.play('magic'); again({ text: `The ${t.name} is yours! ${t.id === 'dragon' ? 'It cracks open... look up at the sky.' : t.desc}`, good: true }); }
      }, w.res.gold >= t.price ? 'gold' : 'disabled');
      parts.push(this.sec(t.name, el('div', 'row top', ico(t.icon, 2), say(t.desc, 'p')), say('There is only one, and it works forever.', 'p q'), el('div', 'pay', costRow({ gold: t.price }, w.res), el('div', 'paybtns', buy)), this.missing({ gold: t.price })));
    }
    if (this.stall === 'crate' && v.crate) {
      const c = v.crate;
      parts.push(this.sec('Mystery crate', say('"No peeking!"', 'p q'), this.line('cross', 'Junk', pct(CRATE[0].chance), 'bad'), this.line('star', 'Worth about the price', pct(CRATE[1].chance)), this.line('crown', 'Worth twice the price or more', pct(CRATE[2].chance + CRATE[3].chance), 'good'),
        c.left > 0 ? el('div', 'pay', costRow({ gold: c.price }, w.res), el('div', 'paybtns', this.go(`Open one (${c.left} left)`, () => { const r = w.openCrate(); if (!r) { audio.play('error'); return; } audio.play(r.good ? 'goal' : 'dig'); again({ text: `You open the crate... ${r.text}`, good: r.good }); }, w.res.gold >= c.price ? 'green' : 'disabled'))) : say('No crates left.', 'p q'), c.left > 0 ? this.missing({ gold: c.price }) : null));
    }
    if (this.stall === 'caravan') {
      const odds = w.caravanOdds();
      if (w.caravan) parts.push(this.sec('Your caravan', say(`${fmt(w.caravan.gold)} gold is on the road. It is back in ${days(w.caravan.day - w.day)}.`, 'p')));
      else {
        const most = Math.min(w.res.gold * 0.3, w.caravanMax());
        const sums = [1 / 6, 1 / 2, 1].map((f) => { const n = most * f, s = n >= 10000 ? 1000 : n >= 1000 ? 100 : 10; return Math.max(20, Math.floor(n / s) * s); }).filter((n, k, a) => n <= w.res.gold && a.indexOf(n) === k);
        parts.push(this.sec('Send a caravan', say(`Your gold leaves with my cousin and comes back in ${CARAVAN_DAYS} days. This is what happens on the road:`, 'p'),
          this.line('warn', odds[0].mult ? 'Bandits take half' : 'Bandits take it all', pct(odds[0].chance), 'bad'), ...odds.slice(1).map((o) => this.line('gold', `You get ${o.mult} times as much`, pct(o.chance), 'good'))),
          this.sec('How much do you send?', sums.length ? el('div', 'even three', ...sums.map((n) => btn([ico('gold', 0.7), say(fmt(n), 'num')], () => { if (w.sendCaravan(n)) { audio.play('coin'); again({ text: `${fmt(n)} gold rolls out of town. Fingers crossed!`, good: true }); } }, 'gold'))) : say('You need at least 20 gold.', 'p bad'), say(`The carts hold up to ${fmt(w.caravanMax())} gold, and more as your village grows.`, 'p q')));
      }
    }
    const tabs = this.groups([{ id: 'trade', name: 'Trade', icon: 'cart' }, ...(t ? [{ id: 'treasure', name: 'Treasure', icon: 'crown' }] : []), ...(v.crate ? [{ id: 'crate', name: 'Crate', icon: 'lock' }] : []), { id: 'caravan', name: 'Caravan', icon: 'gold' }], this.stall, (id) => { this.stall = id as typeof this.stall; this.visitor(); this.top(); });
    tabs.append(say(`"I stay for ${days(v.days, true)}."`, 'q foot'));
    this.open('visitor', 'Travelling Merchant', parts, { side: tabs, top: !!said });
  }

  // ---------------------------------------------------------------- news
  /** everything that happened, newest first, and what is going on right now */
  news() {
    const w = this.game.world, fresh = w.news.filter((n) => n.tone !== 'info').slice(0, w.unread);
    w.readNews();
    const when = (d: number) => (d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`);
    const now: HTMLElement[] = [];
    for (const b of w.buffs) { const bl = BLESSINGS.find((x) => x.id === b.id); now.push(this.line(bl?.icon ?? 'star', bl?.name ?? 'Harvest Festival', `${days(b.days, true)} left`)); }
    if (w.caravan) now.push(this.line('cart', `Caravan with ${fmt(w.caravan.gold)} gold`, `back in ${days(w.caravan.day - w.day)}`));
    for (const b of w.buildings.values()) if (w.isWonder(b) && b.done !== undefined) now.push(this.line('crown', w.nameOf(b), `${days(b.done - w.day)} left`));
    this.open('news', 'News', [
      this.sec(null, this.line(['flower', 'sun', 'leaf', 'snow'][w.season], `${SEASONS[w.season]}, day ${w.dayOfSeason}`, `Year ${w.year}`), ...now),
      w.visitor ? this.sec(null, this.go(w.visitor.kind === 'merchant' ? 'See the merchant' : 'See the wizard', () => this.visitor(), 'gold wide', w.visitor.kind === 'merchant' ? 'cart' : 'hat')) : null,
      w.trip?.open ? this.sec(null, this.go('Read the letter from your explorers', () => this.journeys(), 'gold wide', 'scroll')) : null,
      this.sec('What happened', ...(w.news.length ? w.news.map((n) => el('div', 'ln news' + (fresh.includes(n) ? ' new' : ''), ico(n.tone === 'bad' ? 'warn' : n.tone === 'good' ? 'star' : 'scroll', 0.75), say(n.t, 'grow ' + (n.tone === 'bad' ? 'bad' : '')), say(when(w.day - n.day), 'q date')))
        : [say('Nothing yet. News about your village will show up here.', 'p q')])),
    ], { cls: 'narrow' });
  }

  // ---------------------------------------------------------------- expeditions
  private scene(p: Place) { return el('div', 'scene', placePicture(p.id)); }
  /** the map of faraway places, or the trip that is under way */
  journeys() {
    const w = this.game.world;
    if (w.trip) { this.trip(); return; }
    const cards = (mapDone(w) ? [BEYOND_PLACE, ...PLACES] : PLACES).map((p) => {
      const got = p.id !== BEYOND && isFound(w, p), far = p.rank > w.rank;
      const card = el('button', 'card place' + (far ? ' far' : ''), this.scene(p), say(p.name, 'b'),
        got ? el('div', 'row', ico('check', 0.7), say(findName(p), 'good')) : far ? el('div', 'row', ico('lock', 0.6), say(RANKS[p.rank].name, 'q')) : costRow(tripCost(w, p), w.res));
      card.addEventListener('click', () => { uiHooks.click(); this.place(p.id); });
      return card;
    });
    this.open('journeys', 'Expeditions', [
      say(mapDone(w) ? 'You found every rare thing there is! Beyond the map, only stars are left. Each one makes everything 1% better.' : `Where should your explorers go? Each place hides one rare thing. You found ${w.finds.length} of ${PLACES.length}.`, 'p mid'),
      el('div', 'cards places', ...cards)], { cls: 'wide' });
  }

  /** one faraway place: what waits there and what the trip costs */
  place(id: string) {
    const w = this.game.world, p = placeOf(id), cost = tripCost(w, p), star = p.id === BEYOND, def = DEF.get(p.find), got = !star && isFound(w, p), why = tripProblem(w, p), poor = why === 'Not enough to pay for it';
    const pic = star ? ico('star', 3) : fitSprite(this.game.renderer.previewFor(def!), 44, 50, 1.5);
    this.open('place', p.name, [
      this.sec(got ? 'You found it' : 'They say this is there', this.item(pic, findName(p), [say(star ? 'Everything +1%, forever' : def!.gives!, 'good')], null, 'tall')),
      got ? this.sec(null, say('Your explorers have been here.', 'p'), w.count(p.find) ? say('It stands in your village.', 'p q') : this.go('Place it', () => { this.close(); if (!this.current) this.game.pick(def!); }, 'gold wide', 'build'))
        : this.sec('The trip', w.knows.includes(p.id) ? say('They know the way now, so it costs half.', 'p good') : null,
          say(`On the way they write ${LEGS} letters, and you decide what they do. They have ${HEARTS} hearts. If they lose both, they turn back.`, 'p q'),
          el('div', 'pay', costRow(cost, w.res), el('div', 'paybtns', this.go('Off you go!', () => {
            if (why || !w.startTrip(p.id)) { audio.play('error'); return; }
            audio.play('rank');
            this.trail = this.trail.filter((t) => t.name !== 'place' && t.name !== 'journeys');
            this.trip({ text: 'They wave, and off they go!', good: true });
          }, why ? 'disabled' : 'green', 'compass'))),
          poor ? this.missing(cost) : why ? say(p.rank > w.rank ? `Too far for now. Become a ${RANKS[p.rank].name} first.` : `${why}.`, 'p bad') : null),
    ], { side: this.panel(this.scene(p), [say(p.about, 'q')]) });
  }

  /** the trip under way: how far they are, and the letter to answer */
  trip(said?: { text: string; good: boolean }) {
    const w = this.game.world, t = w.trip;
    if (!t) { this.journeys(); return; }
    const p = placeOf(t.to), hearts = el('div', 'row', ...Array.from({ length: HEARTS }, (_, i) => { const h = ico('happy', 0.8); if (i >= t.hearts) h.classList.add('gone'); return h; }));
    const parts: Kid[] = [];
    if (t.open) {
      const l = letterOf(t), cost = safeCost(w, t), can = w.canAfford(cost);
      const choice = (kind: string, head: HTMLElement, label: string, foot: HTMLElement, run: () => void) => { const b = el('button', 'choice ' + kind, head, say(label, 'h'), foot); b.addEventListener('click', () => { uiHooks.click(); run(); }); return b; };
      const go = (brave: boolean) => { const r = w.answer(brave); if (!r) { audio.play('error'); return; } audio.play(!brave ? 'coin' : r.good ? 'goal' : 'error'); this.trip(r); };
      parts.push(this.sec(null, say('Dear friends at home,', 'letter q'), say(l.text, 'letter'), say('What should we do?', 'letter q')),
        el('div', 'choices',
          choice(can ? 'safe' : 'safe off', say('The safe way', 'b good'), l.safe.label, el('div', 'row wrap', costRow(cost, w.res), can ? null : say('You do not have that', 'bad')), () => go(false)),
          choice('brave', say('The brave way', 'b bad'), l.brave.label, say(`${Math.round(l.brave.chance * 100)}% to find gold. If not, ${t.hearts > 1 ? 'they lose a heart' : 'they turn back'}.`, 'q'), () => go(true))));
    } else {
      const when = t.next - w.day <= 1 ? 'tomorrow' : `in ${t.next - w.day} days`;
      parts.push(said ? this.sec(null, say(said.text, 'letter ' + (said.good ? 'good' : 'bad'))) : null,
        this.sec(null, say(t.home === 'found' ? `They have it! They are on the way home and arrive ${when}.` : t.home === 'lost' ? `They have lost heart and turned back. They arrive ${when}, and next time it costs half.` : `They are walking. The next letter comes ${when}.`, 'p'), this.go('Back to the village', () => this.close(), 'gold wide')));
    }
    this.open('trip', p.name, parts, { top: true, side: this.panel(this.scene(p), [
      el('div', 'lvbar', say(t.home ? 'Going home' : `Letter ${Math.min(LEGS, t.leg + 1)} of ${LEGS}`, 'num'), el('div', 'dots', ...Array.from({ length: LEGS }, (_, i) => el('i', i < t.leg ? 'on' : '')))),
      el('div', 'ln', say('Hearts', 'grow'), hearts), this.line('gold', 'Gold they found', fmt(t.gold))]) });
  }

  private pendingFind: string[] = [];
  queueFind(id: string) { if (this.current) this.pendingFind.push(id); else this.found(id); }
  /** they are home, and look what they brought */
  found(id: string) {
    const w = this.game.world, p = placeOf(id), star = id === BEYOND, def = DEF.get(p.find);
    this.open('found', star ? 'A star!' : 'They are home!', [
      this.sec(findName(p), say(star ? `Everything in your village is 1% better now, forever. You have ${w.stars} star${w.stars === 1 ? '' : 's'}.` : def!.desc, 'p'), star ? null : say('It is yours. Place it wherever you like, for free. It works as long as it stands in your village.', 'p q')),
      this.sec(null, star ? this.go('Wonderful!', () => this.close(), 'gold wide') : el('div', 'two', this.go('Place it now', () => { this.pendingFind = []; this.close(); if (!this.current) this.game.pick(def!); }, 'gold', 'build'), this.go('Later', () => this.close(), ''))),
    ], { side: this.panel(this.hero(star ? ico('star', 6) : fitSprite(this.game.renderer.previewFor(def!), 100, 110, 3), 'gold tall')) });
  }

  // ---------------------------------------------------------------- your villagers
  private folk: 'asks' | 'rank' | 'gifts' = 'asks';
  /** one request: who asks, what they say, how far it is and what they give */
  private askRow(a: Ask, i: number): HTMLElement {
    const w = this.game.world, st = askState(w, a);
    const act = () => {
      if (st.ok) {
        const done = w.finishAsk(i);
        if (!done) return;
        audio.play('goal');
        // a new rank comes first; otherwise they say thank you on the same page
        this.goals(done);
        return;
      }
      if (a.kind === 'bring') this.resource(a.item as keyof Res);
      else if (a.kind === 'build') { this.close(); if (!this.current) this.game.pick(DEF.get(a.item)!); }
      else if (a.kind === 'raise') { const b = askTarget(w, a); if (b) this.building(b.id); }
      else if (a.kind === 'plant') { this.close(); if (!this.current) this.game.pick(DEF.get('tree')!); }
      else this.happiness();
    };
    const word = st.ok ? (a.kind === 'bring' ? 'Give' : 'Done!') : a.kind === 'plant' ? 'Plant' : a.kind === 'build' ? 'Build it' : a.kind === 'raise' ? 'Show me' : 'How?';
    return el('div', 'askrow' + (st.ok ? ' ready' : ''), el('div', 'face', px(face(a.who), 1)),
      el('div', 'grow', say(askName(a), 'b who'), say(askText(a)), el('div', 'row', ico(st.ok ? 'check' : st.icon, 0.75), say(st.todo + (st.need > 1 ? `: ${fmt(st.have)} of ${fmt(st.need)}` : ''), 'num ' + (st.ok ? 'good' : 'q')))),
      el('div', 'askend', this.go(word, act, st.ok ? 'green' : 'gold'), el('div', 'row', costRow({ gold: a.gold }, null), this.go('Not now', () => { w.passAsk(i); this.goals(); }, 'text'))));
  }

  /** choose a thank-you gift */
  gift() { this.folk = 'gifts'; this.goals(); }
  private giftPart(): Kid[] {
    const w = this.game.world, wait = w.giftsWaiting(), all = GIFTS.length * GIFT_MAX * GIFT_EVERY, more = w.asksDone < all, n = w.asksDone % GIFT_EVERY;
    return [this.sec(wait ? (wait > 1 ? `Choose ${wait} gifts` : 'Choose a gift') : more ? 'Your next gift' : 'You have every gift there is!', say('Every fifth time you help, your villagers give something back that lasts forever. You choose what.', 'p q'),
      more && !wait ? el('div', 'lvbar', say(`${n} of ${GIFT_EVERY}`, 'num'), el('div', 'dots', ...Array.from({ length: GIFT_EVERY }, (_, i) => el('i', i < n ? 'on' : '')))) : null),
    this.sec(null, ...GIFTS.map((g) => {
      const got = w.gift(g.id), full = got >= GIFT_MAX;
      return this.item(ico(g.icon, 1.25), g.name, [say(g.each, 'q'), say(got ? `You have: ${g.total(got).toLowerCase()}` : 'None yet', got ? 'num good' : 'num q')],
        full ? say('All ten', 'q') : wait ? this.go('Choose', () => { if (!w.takeGift(g.id)) { audio.play('error'); return; } audio.play('magic'); this.goals(); }, 'gold') : null, 'mid');
    }))];
  }

  /** what is still needed for the next rank, as bars that fill up */
  private rankPart(): Kid[] {
    const w = this.game.world, list = rankChecks(w), now = RANKS[w.rank].name;
    if (!list) return [this.sec(`${now}: the highest rank`, say('There is no greater place in the whole land. Your villagers still have plenty of wishes, though.', 'p'))];
    const next = RANKS[w.rank + 1], fresh = BUILDINGS.filter((b) => b.rank === w.rank + 1 && !b.hidden && !b.find);
    return [this.sec(`From ${now} to ${next.name}`, ...list.map((c) => {
      const bar = el('div', 'bar', el('i')); (bar.firstElementChild as HTMLElement).style.width = `${Math.min(100, (c.have / c.need) * 100)}%`;
      return el('div', 'goalrow' + (c.ok ? ' ok' : ''), ico(c.icon, 0.85), el('div', 'grow', el('div', 'ln', say(c.label.charAt(0).toUpperCase() + c.label.slice(1), 'grow'), say(`${fmt(Math.min(c.have, c.need))} of ${fmt(c.need)}`, 'num ' + (c.ok ? 'good' : ''))), bar), c.ok ? ico('check', 0.85) : null);
    })), fresh.length ? this.sec('Then you can build', el('div', 'cards', ...fresh.map((d) => { const c = el('button', 'card', el('div', 'pic', this.small(d)), say(d.name, 'b')); c.addEventListener('click', () => { uiHooks.click(); this.page(d.id); }); return c; }))) : null,
    this.wonderList()];
  }
  private wonderList(): Kid {
    const w = this.game.world, wo = [...w.buildings.values()].filter((b) => w.isWonder(b) && w.nextStage(b));
    return wo.length ? this.sec('Wonders you have begun', ...wo.map((b) => this.item(this.small(DEF.get(b.type)!), w.nameOf(b), [say(b.done !== undefined ? 'The builders are at work' : `Next: ${w.nextStage(b)!.stage.toLowerCase()}`, 'q')], this.go('Show me', () => this.building(b.id), '')))) : null;
  }

  /** the crown on the map: the first goals, and later what villagers ask for, gifts and the next rank */
  goals(thanks?: Ask) {
    const w = this.game.world, open = asksOpen(w);
    // a new rank is celebrated right away
    if (this.pendingRank.length) { this.close(); return; }
    if (!open && this.folk === 'gifts') this.folk = 'asks';
    const parts: Kid[] = [];
    if (this.folk === 'gifts') parts.push(...this.giftPart());
    else if (this.folk === 'rank') parts.push(...this.rankPart());
    else if (open) {
      if (thanks) parts.push(el('div', 'askrow thanks', el('div', 'face', px(face(thanks.who), 1)), el('div', 'grow', say(`${askName(thanks)}: Thank you so much!`, 'b good'), costRow({ gold: thanks.gold }, null)), w.giftsWaiting() ? el('div', 'askend', this.go('Choose a gift', () => this.gift(), 'gold', 'star')) : null));
      parts.push(...w.asks.map((a, i) => this.askRow(a, i)));
      if (!w.asks.length) parts.push(this.sec(null, say('Everybody is happy with you! Somebody will think of something new very soon.', 'p')));
    } else {
      const g = GOALS[w.goal];
      if (g) parts.push(this.sec(g.text + (g.progress ? `: ${g.progress(w).replace('/', ' of ')}` : ''), say(g.hint, 'p'), el('div', 'row', say('You get', 'q'), costRow(g.reward, null))));
      parts.push(this.sec('Getting started', ...GOALS.map((x, i) => el('div', 'ln' + (i === w.goal ? ' new' : i < w.goal ? '' : ' dim'), ico(i < w.goal ? 'check' : i === w.goal ? 'flag' : 'lock', 0.7), say(x.text, 'grow ' + (i < w.goal ? 'q' : '')), costRow(x.reward, null)))));
    }
    const ready = open ? w.asks.filter((a) => askState(w, a).ok).length : 0, wait = w.giftsWaiting(), trips = !!w.trip || w.countActive('guild') > 0;
    this.open('goals', open ? 'Your villagers' : 'Goals', parts, { top: !!thanks, side: this.groups([
      { id: 'asks', name: open ? 'Requests' : 'Goals', icon: open ? 'scroll' : 'flag', badge: ready ? `${ready}` : undefined }, { id: 'rank', name: 'Next rank', icon: 'crown' },
      ...(open ? [{ id: 'gifts', name: 'Gifts', icon: 'star', badge: wait ? `${wait}` : undefined }] : []), ...(trips ? [{ id: 'trips', name: w.trip?.open ? 'A letter!' : 'Expeditions', icon: 'compass', badge: w.trip?.open ? '!' : undefined }] : [])], this.folk,
    (id) => { if (id === 'trips') { this.journeys(); return; } this.folk = id as typeof this.folk; this.goals(); this.top(); }) });
  }

  // ---------------------------------------------------------------- settings
  settings() {
    const toggle = (label: string, icon: string, words: string, get: () => boolean, set: (v: boolean) => void) => {
      const sw = el('button', 'switch' + (get() ? ' on' : ''), el('i'), say(get() ? 'On' : 'Off', 'num'));
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-label', label);
      sw.addEventListener('click', () => { uiHooks.click(); set(!get()); sw.className = 'switch' + (get() ? ' on' : ''); sw.lastElementChild!.textContent = get() ? 'On' : 'Off'; });
      return this.item(ico(icon, 1.25), label, [say(words, 'q')], sw, 'mid');
    };
    this.open('settings', 'Settings', [this.sec(null,
      toggle('Music', 'music', 'A quiet tune for every season.', () => audio.musicOn, (v) => audio.setMusic(v)),
      toggle('Sounds', 'sound', 'Hammers, bells and coins.', () => audio.sfxOn, (v) => audio.setSfx(v)),
      // an iPhone has no full screen button for pages: there the Home Screen icon does it
      document.fullscreenEnabled ? this.item(ico('fast', 1.25), 'Full screen', [say('Hide the bars of the browser.', 'q')], this.go('Full screen', () => this.game.goFullscreen(), ''), 'mid') : null),
    this.sec('About', say('Every pixel, note and sound of Hearthwood is made in code. The text is set in Alegreya and Alegreya Sans by Juan Pablo del Peral.', 'p q'), say(`Version ${VERSION}`, 'p q'))], { cls: 'narrow' });
  }

  private topic = 'start';
  help() {
    const T: Record<string, [string, string, [string, string, string][]]> = {
      start: ['Building', 'build', [
        ['eye', 'Look around', 'Drag with one finger. Pinch with two to zoom.'], ['build', 'Build', 'Tap Build and choose something. Tap or drag on the map to move it, then tap the tick.'],
        ['road', 'Roads', 'Most buildings need a road beside them. You find roads in the Tools group.'], ['move', 'Move', 'You can move any building for free, as often as you like: Tools, Move.'],
        ['happy', 'Good neighbours', 'While you hold a building, hearts show who would like it as a neighbour.'], ['tree', 'More land', 'Tap a signpost at the edge of the forest to clear more land.']]],
      people: ['People', 'pop', [
        ['home', 'Homes', 'Cottages bring villagers. They pay taxes and work in farms and workshops.'], ['bread', 'Growing homes', 'With a well, a market, bread and planks, Cottages grow into Houses that pay more.'],
        ['cloth', 'Manors', 'Sheep give wool, wool becomes cloth, and cloth turns Houses into Manors.'], ['happy', 'Happiness', 'Happy people pay more tax, and new ones move in faster.'], ['crown', 'Requests', 'Tap the crown to see what villagers ask for. Every fifth time you help, you choose a gift.']]],
      goods: ['Goods', 'food', [
        ['food', 'Food', 'Vegetable Farms rest in winter, Fishing Huts keep working. Stock up before the snow!'], ['warn', 'Bubbles', 'A thought bubble over a building shows what it is missing.'],
        ['stone', 'Numbers at the top', 'Tap any of them to see what adds to it, what uses it, and what to do.'], ['gold', 'Running costs', 'Buildings cost a little gold every day, more as your village grows. Homes pay for them.']]],
      grow: ['Growing', 'star', [
        ['star', 'Upgrades', 'Tap a building to upgrade it. At level 3 it picks one of two paths, up to level 5.'], ['crown', 'Ranks', 'A bigger village becomes a Town, a City and more. Every rank brings new buildings.'],
        ['compass', 'Expeditions', 'A Great City can build the Explorers\' Guild and send people to faraway places.'], ['book', 'Village Book', 'Everything about every building, in the Menu.'], ['save', 'Saving', 'There is no rush. Your village saves itself every day, and you can keep five of them.']]],
    };
    this.open('help', 'How to play', [this.sec(null, ...T[this.topic][2].map(([i, n, t]) => this.item(ico(i), n, [say(t)])))], { side: this.groups(Object.entries(T).map(([id, t]) => ({ id, name: t[0], icon: t[1] })), this.topic, (id) => { this.topic = id; this.help(); this.top(); }) });
  }
}

type Kid = HTMLElement | null | false;
/** the first sentence or two: enough for the side of a page, the rest is in the book */
const brief = (t: string) => { const l = t.match(/[^.!?]+[.!?]+/g) ?? [t]; let out = l[0]; for (const s of l.slice(1)) { if (out.length + s.length > 95) break; out += s; } return out.trim(); };
/** "3 days", and never less than one */
const days = (n: number, exact = false) => { const d = exact ? n : Math.max(1, n); return `${d} day${d === 1 ? '' : 's'}`; };
