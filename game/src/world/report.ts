// Turns the daily ledger into plain answers: is there enough of this, why not, and what to build.
import { BUILDINGS, DEF, RES_NAMES, RANKS, UPGRADES, WONDERS, BREAD_PER_PERSON, CLOTH_PER_PERSON, MEAT_SHARE, type BuildingDef, type ResKey } from './defs';
import { PATHS, firstPathLevel } from './paths';
import type { World, Building } from './world';

/** names for the reasons in the ledger */
const WHY: Record<string, string> = {
  you: 'Your building and trading', people: 'Eaten by villagers', houses: 'Bread for Houses and better', manors: 'Clothes for Manors and better',
  upgrades: 'Homes growing bigger', sold: 'Trading Post', tax: 'Taxes from homes', upkeep: 'Running costs', donations: 'Chapel donations',
  chapel: 'Monastery', greenhouse: 'Orangery', kitchen: 'City Kitchens', pilgrims: 'Pilgrims', caravan: 'Caravans', dragonstone: 'Dragon Hoard',
};
for (const [type, two] of Object.entries(PATHS)) for (const p of two) if (p.goods) WHY[`sells-${type}`] = `${p.goods.charAt(0).toUpperCase()}${p.goods.slice(1)}`;
const plural = (name: string, n: number) => (n === 1 ? name : name.endsWith('y') ? `${name.slice(0, -1)}ies` : /(s|ch|x)$/.test(name) ? `${name}es` : `${name}s`);
export const FOR: Record<ResKey, string> = {
  gold: 'Pays for buildings, upgrades and wonders, and for running them every day.',
  food: 'Every villager eats each day. Without enough food nobody new moves in, and some leave.',
  meat: 'Part of a varied diet, which makes everyone happier. It also fills stomachs when other food is short.',
  wood: 'For building almost everything. The Sawmill turns it into planks.',
  stone: 'For building, for home upgrades and most of all for wonders.',
  planks: 'For better buildings, and for Cottages to grow into Houses and Manors.',
  wheat: 'Feeds the Windmill, for bread, and the Cattle Farm, for meat. Nobody eats it as it is.',
  flour: 'Only for the Bakery, which bakes it into bread.',
  bread: 'Houses and Manors need it every day. Without it they pay only as much tax as a Cottage. Spare bread is eaten when food runs out.',
  wool: 'Only for the Weaver, who turns it into cloth.',
  cloth: 'A House needs it to become a Manor, and Manors use a little every day. Without it they pay less tax.',
};

export interface Flow { why: string; label: string; n: number }
/** average comings and goings a day over the last days. 'you' (one-off spending) is kept apart. */
export function flowsOf(w: World, k: ResKey): { in: Flow[]; out: Flow[]; you: number; made: number; used: number; net: number } {
  const days = Math.max(1, w.ledger.length), sum = new Map<string, number>();
  for (const d of w.ledger) for (const [why, n] of Object.entries(d[k] ?? {})) sum.set(why, (sum.get(why) ?? 0) + n / days);
  const you = sum.get('you') ?? 0;
  sum.delete('you');
  const all = [...sum].filter(([, n]) => Math.abs(n) >= 0.05).map(([why, n]) => ({ why, n, label: WHY[why] ?? plural(DEF.get(why)?.name ?? why, w.count(why)) }));
  const ins = all.filter((f) => f.n > 0).sort((a, b) => b.n - a.n), out = all.filter((f) => f.n < 0).sort((a, b) => a.n - b.n);
  const made = ins.reduce((a, f) => a + f.n, 0), used = -out.reduce((a, f) => a + f.n, 0);
  return { in: ins, out, you, made, used, net: made - used };
}

/** how much would be used a day if there were plenty */
export function wanted(w: World, k: ResKey): number {
  const s = w.stats(), eat = w.pop * w.appetite;
  if (k === 'gold') return w.upkeep();
  let n = 0;
  if (k === 'food') n += Math.max(0, eat - Math.min(flowsOf(w, 'meat').made, eat * MEAT_SHARE));
  if (k === 'bread') n += (s.popL[1] + s.popL[2]) * BREAD_PER_PERSON;
  if (k === 'cloth') n += s.popL[2] * CLOTH_PER_PERSON;
  for (const b of w.buildings.values()) if (DEF.get(b.type)!.consumes?.[k]) n += w.output(b).consumes[k] ?? 0;
  return n;
}

const left = (d: number) => { const n = Math.max(1, Math.floor(d)); return `${n} day${n === 1 ? '' : 's'} left`; };
export type Tone = 'good' | 'bad' | 'info';
export interface Report { k: ResKey; stock: number; made: number; used: number; net: number; want: number; days: number; tone: Tone; word: string; text: string }
export function report(w: World, k: ResKey): Report {
  const f = flowsOf(w, k), want = wanted(w, k), stock = w.res[k], name = RES_NAMES[k].toLowerCase();
  const r = (tone: Tone, word: string, text: string): Report => ({ k, stock, made: f.made, used: f.used, net: f.net, want, days: f.net < -0.05 ? stock / -f.net : Infinity, tone, word, text });
  const N = (n: number) => (n >= 100 ? n.toFixed(0) : n.toFixed(1));
  if (!w.ledger.length) return r('info', '...', 'Let one day pass to see how this is doing.');
  if (k === 'gold') {
    if (w.unpaid) return r('bad', 'Can not pay', `Running costs are ${N(want)} a day and you earn ${N(f.made)}. Workshops work at half speed until you can pay.`);
    if (f.net < -0.05) { const d = stock / -f.net; return r(d < 16 ? 'bad' : 'info', d < 60 ? left(d) : 'Shrinking', `You lose ${N(-f.net)} gold a day. It lasts about ${left(d).replace(' left', '')}.`); }
    return r('good', 'Growing', `You earn ${N(f.net)} gold a day after paying all running costs.`);
  }
  const eaten = k === 'food' || k === 'bread' || k === 'cloth';
  if (want > 0.05 && stock < want && f.made < want * 0.97)
    return r(eaten || k === 'wool' || k === 'wheat' || k === 'flour' ? 'bad' : 'info', 'Too little', `Your village could use ${N(want)} ${name} a day, but only ${N(f.made)} comes in. All of it is used at once, that is why you see ${Math.floor(stock)}.`);
  // the makers are there but stand still
  const last = w.ledger[w.ledger.length - 1][k] ?? {}, own = makersOf(k).filter((d) => w.count(d.id));
  if (own.length && f.net > -0.05 && !own.some((d) => (last[d.id] ?? 0) > 0.05))
    return r('bad', 'Stopped', `No ${name} was made yesterday. You still have ${Math.floor(stock)}.`);
  if (f.net < -0.05) {
    const d = stock / -f.net;
    return r(d < 10 ? 'bad' : 'info', d < 60 ? left(d) : 'Plenty', `${N(f.used)} is used a day and ${N(f.made)} comes in. What you have lasts ${d < 200 ? `about ${left(d).replace(' left', '')}` : 'more than 200 days'}.`);
  }
  if (f.made < 0.05 && stock < 1) return r('info', 'None yet', `Nothing in your village makes ${name} yet.`);
  if (f.net > 0.05) return r('good', 'Growing', `${N(f.made)} comes in a day and ${N(f.used)} is used, so you gain ${N(f.net)} a day.`);
  return r('good', 'Steady', `${f.made < 0.05 ? 'Nothing is used or made' : `${N(f.made)} comes in a day and all of it is used`}. Your stock stays at ${Math.floor(stock)}.`);
}

/** the buildings that make something, best first; the last-resort ones are left out */
export const makersOf = (k: ResKey): BuildingDef[] => BUILDINGS.filter((d) => d.produces?.[k] && !d.hidden && !(k === 'gold'));

export interface Todo { t: string; build?: string; show?: number }
/** what to do to get more of this, following the chain back to the real problem */
export function advise(w: World, k: ResKey, depth = 0): Todo[] {
  if (depth > 4) return [];
  const makers = makersOf(k), open = makers.filter((d) => d.rank <= w.rank), name = RES_NAMES[k].toLowerCase();
  if (!open.length) return [{ t: `${makers[0]?.name ?? 'This'} unlocks when you become a ${RANKS[makers[0]?.rank ?? 0].name}.` }];
  const own: Building[] = [...w.buildings.values()].filter((b) => makers.some((d) => d.id === b.type));
  if (!own.length) return [{ t: `Build ${/^[AEIOU]/.test(open[0].name) ? 'an' : 'a'} ${open[0].name}. It makes ${name}.`, build: open[0].id }];
  const out: Todo[] = [];
  const lost = own.find((b) => !w.isActive(b));
  if (lost) out.push({ t: `A ${w.nameOf(lost)} has no road, so it does nothing.`, show: lost.id });
  let blocked = false;
  for (const d of makers) {
    const wk = w.work[d.id];
    if (!wk || wk.n === wk.noRoad) continue;
    if (wk.staffed < (wk.n - wk.noRoad) * 0.9) { blocked = true; out.push({ t: w.unpaid ? 'Running costs are not paid, so it works slowly. Tap the gold at the top.' : `${plural(d.name, 2)} do not have enough workers. More homes bring more workers.`, build: w.unpaid ? undefined : 'cottage' }); }
    if (wk.short && wk.done < wk.staffed * 0.95) {
      blocked = true;
      const input = RES_NAMES[wk.short].toLowerCase();
      out.push({ t: `${plural(d.name, wk.n)} ${wk.n === 1 ? 'is' : 'are'} waiting for ${input}: only ${Math.round((wk.done / Math.max(0.01, wk.staffed)) * 100)}% busy.` });
      for (const t of advise(w, wk.short, depth + 1)) if (!out.some((o) => o.t === t.t)) out.push(t);
    }
  }
  if (blocked) return out;
  // everything runs well: grow
  const upg = own.find((b) => w.isActive(b) && w.level(b) < 2 && UPGRADES[b.type] && UPGRADES[b.type].rank <= w.rank);
  // then the path that makes more of it
  const grow = upg ? undefined : own.find((b) => w.isActive(b) && (w.mustChoose(b) || (b.path === 0 && w.nextUpgrade(b))));
  if (upg) out.push({ t: `Upgrade a ${w.nameOf(upg)}. ${UPGRADES[upg.type].gives}.`, show: upg.id });
  else if (grow) { const p = PATHS[grow.type][0], u = p.steps[w.level(grow) + 1 - firstPathLevel(grow.type)]; out.push({ t: `${grow.path === undefined ? `Turn a ${w.nameOf(grow)} into a ${p.name}` : `Upgrade a ${p.name}`}. ${u.gives}.`, show: grow.id }); }
  const best = open.find((d) => own.some((b) => b.type === d.id)) ?? open[0];
  const each = own.filter((b) => b.type === best.id).reduce((a, b) => Math.max(a, w.output(b).produces[k] ?? 0), 0) || (best.produces?.[k] ?? 1);
  const miss = Math.max(0, wanted(w, k) - flowsOf(w, k).made), n = Math.min(30, Math.max(1, Math.ceil(miss / each)));
  out.push({ t: miss > 0.05 ? `Build about ${n} more ${plural(best.name, n)}.` : `Build another ${best.name} if you want more.`, build: best.id });
  return out;
}

/** each step of making something: who makes it, how busy they are, and what stops them */
export function steps(w: World, k: ResKey, seen = new Set<ResKey>()): { k: ResKey; t: string; tone: Tone }[] {
  if (seen.has(k)) return [];
  seen.add(k);
  const out: { k: ResKey; t: string; tone: Tone }[] = [];
  const makers = makersOf(k);
  for (const d of makers) for (const i of Object.keys(d.consumes ?? {}) as ResKey[]) out.push(...steps(w, i, seen));
  for (const d of makers) {
    const wk = w.work[d.id], n = w.count(d.id);
    if (!n) { if (makers.every((m) => !w.count(m.id))) out.push({ k, t: `No ${d.name} yet`, tone: 'bad' }); continue; }
    const busy = wk ? Math.round((wk.done / wk.n) * 100) : 100;
    const why = !wk ? '' : wk.noRoad ? `, ${wk.noRoad} without a road` : wk.short && wk.done < wk.staffed * 0.95 ? `, waiting for ${RES_NAMES[wk.short].toLowerCase()}` : wk.staffed < wk.n * 0.9 ? ', short of workers' : '';
    out.push({ k, t: `${n} ${plural(d.name, n)}: ${busy}% busy${why}`, tone: busy >= 90 ? 'good' : busy >= 50 ? 'info' : 'bad' });
  }
  return out;
}

/** homes that would grow today if only there were more of this */
export function waitingFor(w: World, k: ResKey): number {
  let n = 0;
  for (const b of w.buildings.values()) {
    const u = w.upgradeChecks(b);
    if (!u) continue;
    const bad = u.checks.filter((c) => !c.ok);
    if (bad.length && bad.every((c) => c.icon === k)) n++;
  }
  return n;
}
/** what a wonder's next stage still needs */
export function wonderNeeds(w: World, k: ResKey): number {
  let n = 0;
  for (const b of w.buildings.values()) if (b.type in WONDERS && b.done === undefined) n = Math.max(n, w.nextStage(b)?.cost[k] ?? 0);
  return n;
}
