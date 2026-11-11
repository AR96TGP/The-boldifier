// World history: a short timeline of empires, wars, migrations and fallen
// cities, written back onto the map as ruins, old capitals and disputed land.
(function (root) {
  'use strict';
  const pick = (r, a) => a[(r() * a.length) | 0];

  const VOC = {
    modern: { now: [1650, 2080], era: ['BE', 'AE'], empire: (x) => `The ${x} Empire`, ruler: ['President', 'Chancellor', 'Premier', 'Queen', 'King', 'Governor'], founder: ['General', 'King', 'Queen', 'Chancellor'],
      fall: ['collapses in civil war', 'is broken up by treaty', 'falls to revolution'], disasters: ['a great earthquake', 'the Long Winter', 'a cholera epidemic', 'a great flood', 'a banking crash'], cause: ['Famine at home', 'A failed uprising', 'Years of drought'],
      war: [(a, b, n) => `the ${n} War`, (a, b) => `the ${a}–${b} Border War`, (a, b, n) => `the ${n} Crisis`], ruin: 'Abandoned town', fallen: 'Fallen capital',
      flavour: [(t, n) => `The first railway reaches ${t}.`, (t) => `${t} hosts the World Fair.`, (t) => `Oil is struck near ${t}.`, (t, n) => `${n} holds its first free election.`, (t) => `A university is founded at ${t}.`, (t) => `The harbour of ${t} is rebuilt in stone and steel.`] },
    medieval: { now: [720, 1380], era: ['BE', 'AE'], empire: (x) => `The ${x} Empire`, ruler: ['King', 'Queen', 'Duke', 'Duchess', 'Prince', 'Earl'], founder: ['King', 'Queen', 'Duke', 'Saint'],
      fall: ['is overrun from the north', 'splinters among rival heirs', 'starves through three failed harvests'], disasters: ['the Black Fever', 'a great fire', 'a winter that lasted two years', 'a river flood'], cause: ['The Black Fever', 'A burned harvest', 'A lost succession'],
      war: [(a, b, n) => `the War of ${n}`, (a, b) => `the Two Crowns War`, (a, b, n) => `the ${n} Feud`, () => `the War of the Salt Road`], ruin: 'Ruined town', fallen: 'Fallen capital',
      flavour: [(t) => `A cathedral is consecrated at ${t}.`, (t) => `The Black Fever empties half of ${t}.`, (t) => `${t} is granted a market charter.`, (t, n) => `A comet hangs over ${n}; the harvest fails.`, (t) => `The great bridge at ${t} is finished.`, (t) => `A tournament at ${t} ends in a riot.`] },
    fantasy: { now: [900, 2800], era: ['BE', 'AE'], empire: (x) => `The ${x} Empire`, ruler: ['King', 'Queen', 'Archmage', 'High Lord', 'Lady', 'Thane'], founder: ['King', 'Queen', 'Archmage', 'the hero'],
      fall: ['is shattered by its own sorcery', 'falls to the dragon-plague', 'is swallowed by the long night'], disasters: ['a dragon', 'a wizard’s folly', 'the walking dead', 'a blight on the fields'], cause: ['A dragon’s wrath', 'A cursed winter', 'The breaking of an oath'],
      war: [(a, b, n) => `the War of ${n}`, () => `the War of Broken Oaths`, () => `the Shadow War`, (a, b, n) => `the Siege of ${n}`], ruin: 'Ancient ruins', fallen: 'Fallen capital',
      flavour: [(t) => `A dragon is slain above ${t}.`, (t) => `The mage tower of ${t} is raised in a single night.`, (t, n) => `The dead walk in ${n} for one winter.`, (t) => `The Pact of ${t} is sworn between the peoples.`, (t) => `A star falls near ${t}; smiths forge blades from it.`, (t) => `The great library of ${t} opens its doors.`] },
    ancient: { now: [280, 820], era: ['BE', 'AE'], empire: (x) => `The ${x} Empire`, ruler: ['King', 'Queen', 'Archon', 'Satrap', 'Consul', 'High Priest'], founder: ['King', 'Queen', 'the lawgiver', 'the general'],
      fall: ['is sacked by the sea peoples', 'breaks apart after its last king dies childless', 'is buried by the mountain of fire'], disasters: ['a plague of locusts', 'an earthquake', 'a drought of seven years', 'a plague'], cause: ['A seven-year drought', 'A lost war', 'The anger of the gods'],
      war: [(a, b, n) => `the ${n} War`, (a, b) => `the War of the Two Thrones`, (a, b, n) => `the Siege of ${n}`], ruin: 'Ruins', fallen: 'Fallen capital',
      flavour: [(t) => `The great temple of ${t} is completed.`, (t) => `${t} holds the first sacred games.`, (t, n) => `Locusts strip the fields of ${n}.`, (t) => `A lighthouse is lit at ${t}.`, (t) => `The laws of ${t} are carved in stone.`, (t) => `An aqueduct brings mountain water to ${t}.`] },
    alien: { now: [300, 9000], era: ['pre-cycle', 'cycle'], empire: (x) => `The First Hive of ${x}`, ruler: ['Overmind', 'Speaker', 'Matriarch', 'Prime Node'], founder: ['Matriarch', 'the First Speaker', 'Overmind'],
      fall: ['falls silent in a single night', 'is consumed by the spore-plague', 'splits into warring broods'], disasters: ['a spore-plague', 'a sky-fall', 'a silence in the hive-mind', 'a crystal bloom'], cause: ['The Silence', 'A sky-fall', 'A poisoned spawning'],
      war: [(a, b, n) => `the ${n} Schism`, () => `the War of Many Voices`, (a, b, n) => `the Burning of ${n}`], ruin: 'Dead hive', fallen: 'First hive',
      flavour: [(t, n) => `The hive-mind of ${n} first wakes.`, (t) => `A starship falls near ${t}.`, (t) => `${t} begins to sing.`, (t, n) => `A spore-plague sweeps ${n}.`, (t) => `The great spire of ${t} pierces the cloud layer.`] },
    pirate: { now: [140, 330], era: ['BC', 'AC'], empire: (x) => `The ${x} Crown`, ruler: ['Governor', 'Captain', 'Admiral', 'Pirate Queen', 'Commodore'], founder: ['Captain', 'Admiral', 'the mutineer'],
      fall: ['loses its treasure fleet and its nerve', 'abandons the islands after the great hurricane', 'is driven out by its own privateers'], disasters: ['a hurricane', 'yellow fever', 'a powder-store fire', 'a mutiny'], cause: ['A hurricane', 'A purge of privateers', 'Yellow fever'],
      war: [(a, b, n) => `the ${n} Blockade`, () => `the Rum War`, (a, b, n) => `the Raid on ${n}`], ruin: 'Abandoned fort', fallen: 'Old colonial capital',
      flavour: [(t) => `${t} burns in one night of rum and powder.`, (t) => `The Brethren sign the Code at ${t}.`, (t) => `A treasure fleet is lost off ${t}.`, (t) => `The governor of ${t} is hanged by his own crew.`, (t) => `A lighthouse is raised at ${t}, and wreckers curse it.`] },
    wasteland: { now: [70, 240], era: ['before the Fall', 'AF'], empire: () => 'the Old World', ruler: ['Warlord', 'Mayor', 'Overseer', 'Boss', 'Elder'], founder: ['Overseer', 'the scavenger', 'Warlord', 'Doc'],
      fall: ['ends in fire and static'], disasters: ['a rad-storm', 'a raider siege', 'the Red Cough', 'a dry well'], cause: ['A rad-storm', 'A dry well', 'A raider purge'],
      war: [(a, b, n) => `the ${n} Water War`, () => `the Fuel War`, (a, b, n) => `the Siege of ${n}`], ruin: 'Old-world ruins', fallen: 'Dead city',
      flavour: [(t) => `Clean water is found under ${t}.`, (t) => `The reactor at ${t} is restarted.`, (t) => `Raiders hold ${t} for a season.`, (t, n) => `A caravan route opens across ${n}.`, (t) => `The radio tower at ${t} begins to broadcast.`] },
  };

  function build(o) {
    const { styleKey, rnd, nameRnd, regions, setl, pairs, deadLang, langs, uniq } = o;
    const depth = o.depth === undefined ? 0.7 : o.depth;
    const V = VOC[styleKey] || VOC.fantasy;
    const now = Math.round(V.now[0] + rnd() * (V.now[1] - V.now[0]));
    const fy = (y) => (y < 0 ? (V.era[0].length > 3 ? `${-y} years ${V.era[0]}` : `${-y} ${V.era[0]}`) : V.era[1] === 'cycle' ? `cycle ${y}` : `${y} ${V.era[1]}`);
    const events = [];
    // names read naturally in a sentence: "the Duchy of X", "the X Empire"
    const the = (n) => (/^The /.test(n) ? 'the ' + n.slice(4) : /^(Kingdom|Duchy|County|Principality|March|Earldom|Republic|Commonwealth|Empire|Queendom|Free|Elven|Dwarven|Under-Kingdom|Horde|Satrapy|League|Land|Hive|Brood|Sector|Crown|Brethren|Dominion)\b/.test(n) || / (Federation|Union|Republic|Collective|Concordance|Hegemony|Archipelago|Marches|Isles|Keys|Wastes|Badlands|Clans|Territory)$/.test(n) ? 'the ' + n : n);
    const up = (t) => t[0].toUpperCase() + t.slice(1);
    const ev = (year, text, type, refs, local) => {
      const e = { year: Math.round(year), when: fy(Math.round(year)), text: up(text), type };
      if (!local) events.push(e);
      for (const r of refs || []) if (r) (r.hist = r.hist || []).push(e);
      return e;
    };
    const out = { now, nowText: fy(now), events, zones: [], empire: null };
    if (depth <= 0 || !regions.length) return out;
    const person = (k) => (langs[k] || deadLang).word(nameRnd, 'person');

    // 1. the old empire and what is left of it
    const empName = V.empire(deadLang.word(nameRnd, 'region'));
    const oldCap = deadLang.word(nameRnd, 'place');
    const rise = styleKey === 'wasteland' ? -Math.round(200 + rnd() * 500) : -Math.round(now * (0.25 + rnd() * 0.35));
    out.empire = { name: empName, capital: oldCap, language: deadLang.demonym };
    ev(rise, styleKey === 'wasteland' ? `${oldCap} is the greatest city of ${empName}.` : `${empName} is founded at ${oldCap}.`, 'empire', [null]);
    const empMid = the(empName);
    const capSpot = o.findSpot(70);
    let capPoi = null;
    if (capSpot) capPoi = o.addPoi({ x: capSpot.x, y: capSpot.y, name: `Ruins of ${oldCap}`, kind: V.fallen, icon: 'ruin', big: true, culture: deadLang.demonym });
    if (capPoi) (capPoi.hist = capPoi.hist || []).push(events[0]);
    ev(0, `${empName} ${pick(rnd, V.fall)}. ${oldCap} is abandoned.`, 'fall', [capPoi]);
    const nRuins = Math.round((2 + rnd() * 3) * depth / 0.7);
    for (let k = 0; k < nRuins; k++) {
      const sp = o.findSpot(42);
      if (!sp) break;
      const nm = uniq(() => deadLang.word(nameRnd, 'place'));
      const poi = o.addPoi({ x: sp.x, y: sp.y, name: `Ruins of ${nm}`, kind: V.ruin, icon: 'ruin', culture: deadLang.demonym });
      ev(rise * rnd() * 0.9, `${nm} is built by ${empMid}.`, 'ruin', [poi], true);
      ev(0, `${nm} is abandoned when ${empMid} falls.`, 'ruin', [poi], true);
    }

    // 2. the nations of today
    regions.forEach((R, k) => {
      R.founded = Math.round(now * (0.06 + rnd() * 0.5));
      R.founder = `${pick(rnd, V.founder)} ${person(k)}`;
      R.ruler = `${pick(rnd, V.ruler)} ${person(k)}`;
      ev(R.founded, `${R.founder} founds ${the(R.name)} at ${R.capital.name}.`, 'founding', [R, R.capital]);
      R.capital.founded = R.founded - Math.round(rnd() * 30);
    });
    for (const s of setl) {
      if (s.founded !== undefined) continue;
      const R = regions[s.region];
      const base = R ? R.founded : now * 0.3;
      const f = s.tier === 1 ? rnd() * 0.5 : s.tier === 2 ? 0.2 + rnd() * 0.6 : 0.4 + rnd() * 0.57;
      s.founded = Math.min(now - 3, Math.round(base + (now - base) * f));
    }

    // 3. wars between neighbours; the most recent leaves a disputed border
    const cand = pairs.slice().sort((a, b) => b.len - a.len).slice(0, 6);
    const nW = Math.min(cand.length, Math.round((1 + rnd() * 2.2) * depth / 0.7));
    const wars = [];
    const years = []; for (let k = 0; k < nW; k++) years.push(now * (0.45 + rnd() * 0.5));
    years.sort((a, b) => a - b);
    for (let k = 0; k < nW; k++) {
      const pr = cand.splice((rnd() * Math.min(3, cand.length)) | 0, 1)[0];
      const A = regions[pr.a], B = regions[pr.b];
      const aWins = rnd() < 0.2 + 0.6 * A.cells / (A.cells + B.cells);
      const win = aWins ? A : B, lose = aWins ? B : A, loseIdx = aWins ? pr.b : pr.a;
      const near = o.nearest(pr.x, pr.y);
      const last = k === nW - 1;
      const start = Math.round(last ? Math.max(years[k], now - 25 - rnd() * 30) : years[k]);
      const end = Math.min(now - 1, start + 1 + Math.round(rnd() * 8));
      const short = (R) => R.short || R.name;
      const wn = pick(rnd, V.war)(short(A), short(B), near ? near.name : short(A));
      const battle = o.addPoi({ x: pr.x, y: pr.y, name: `Battle of ${near ? near.name : short(lose)}`, kind: 'Battlefield', icon: 'battle' });
      ev(start, `${wn} begins between ${the(A.name)} and ${the(B.name)}.`, 'war', [A, B]);
      ev((start + end) / 2, `${the(win.name)} wins the ${battle.name}.`, 'battle', [battle, near]);
      wars.push({ A, B, win, lose, pr, wn, end });
      if (last) {
        const zone = o.makeZone(pr, loseIdx);
        if (zone) {
          zone.a = win.name; zone.b = lose.name; zone.war = wn; zone.since = fy(end);
          zone.text = `Held by ${the(win.name)} and claimed by ${the(lose.name)} since ${wn}.`;
          out.zones.push(zone);
          ev(end, `${wn} ends without a treaty. The borderland stays disputed.`, 'dispute', [A, B]);
        } else ev(end, `${wn} ends in an uneasy truce.`, 'peace', [A, B]);
      } else {
        ev(end, `${wn} ends. ${up(the(lose.name))} gives up its borderlands to ${the(win.name)}.`, 'peace', [A, B]);
        if (rnd() < 0.7) {
          const sp = o.findSpotNear(pr.x, pr.y, 90, loseIdx);
          if (sp) {
            const nm = uniq(() => (langs[loseIdx] || deadLang).word(nameRnd, 'place'));
            const poi = o.addPoi({ x: sp.x, y: sp.y, name: `Ruins of ${nm}`, kind: 'Sacked town', icon: 'ruin', culture: (langs[loseIdx] || deadLang).demonym });
            ev((start + end) / 2 + 1, `${nm} is burned by the army of ${the(win.name)} and never rebuilt.`, 'ruin', [poi, lose]);
          }
        }
      }
    }

    // 4. a migration: border towns founded by refugees keep their own language
    if (pairs.length && rnd() < 0.5 + depth * 0.5) {
      const w = wars.length ? wars[0] : null;
      const pr = w ? w.pr : pick(rnd, pairs);
      const fromIdx = w ? (w.lose === regions[pr.a] ? pr.a : pr.b) : pr.a;
      const intoIdx = fromIdx === pr.a ? pr.b : pr.a;
      const from = regions[fromIdx], into = regions[intoIdx];
      const towns = setl.filter((s) => s.region === intoIdx && s.tier >= 2).sort((p, q) => Math.hypot(p.x - pr.x, p.y - pr.y) - Math.hypot(q.x - pr.x, q.y - pr.y)).slice(0, 2 + ((rnd() * 3) | 0));
      if (towns.length && langs[fromIdx]) {
        const yr = Math.round(w ? w.end + 1 + rnd() * 10 : now * (0.5 + rnd() * 0.4));
        for (const t of towns) { t.name = uniq(() => langs[fromIdx].word(nameRnd, 'place')); t.culture = langs[fromIdx].demonym; t.founded = Math.min(now - 2, yr + Math.round(rnd() * 6)); }
        const list = towns.map((t) => t.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
        ev(yr, `${pick(rnd, V.cause)} drives ${langs[fromIdx].demonym} families out of ${the(from.name)}. They settle in ${the(into.name)} and found ${list}.`, 'migration', [from, into, ...towns]);
      }
    }

    // 5. old capitals
    let moved = 0;
    regions.forEach((R, k) => {
      if (moved >= 2 || rnd() > 0.45 * depth / 0.7) return;
      const cities = setl.filter((s) => s.region === k && s.tier === 1 && !s.culture);
      if (!cities.length || now - R.founded < 80) return;
      const X = pick(rnd, cities);
      const yr = Math.round(R.founded + 30 + rnd() * (now - R.founded - 60));
      X.oldCapital = true; X.founded = R.founded - Math.round(10 + rnd() * 60);
      R.capital.founded = Math.min(R.capital.founded, yr - Math.round(rnd() * 100));
      // the founding really happened at the old seat
      const fe = (R.hist || []).find((e) => e.type === 'founding');
      if (fe) { fe.text = fe.text.replace(` at ${R.capital.name}.`, ` at ${X.name}.`); (X.hist = X.hist || []).push(fe); R.capital.hist = (R.capital.hist || []).filter((e) => e !== fe); }
      ev(yr, `After ${pick(rnd, V.disasters)}, ${pick(rnd, V.ruler)} ${person(k)} moves the seat of ${the(R.name)} from ${X.name} to ${R.capital.name}.`, 'capital', [R, X, R.capital]);
      moved++;
    });

    // 6. smaller moments
    const nF = Math.round((3 + rnd() * 3) * depth / 0.7);
    const big = setl.filter((s) => s.tier <= 2);
    for (let k = 0; k < nF && big.length; k++) {
      const t = pick(rnd, big), R = regions[t.region];
      const lo = Math.max(t.founded || 0, 0) + 5;
      if (lo >= now - 2) continue;
      ev(lo + rnd() * (now - lo - 2), pick(rnd, V.flavour)(t.name, R ? the(R.name) : 'the land'), 'note', [t, R]);
    }

    events.sort((a, b) => a.year - b.year);
    const sortHist = (x) => { if (x.hist) x.hist.sort((a, b) => a.year - b.year); };
    regions.forEach(sortHist); setl.forEach(sortHist);
    return out;
  }

  root.AtlasHistory = { build };
})(typeof self !== 'undefined' ? self : this);
