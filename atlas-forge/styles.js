// Map styles: terrain settings, colour palettes, label look and name generators.
(function (root) {
  'use strict';
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pal = (o) => {
    const r = {};
    for (const k in o) r[k] = typeof o[k] === 'string' && o[k][0] === '#' ? hex(o[k]) : Array.isArray(o[k]) ? o[k].map((v) => (typeof v === 'string' ? hex(v) : v)) : o[k];
    return r;
  };
  const pick = (rnd, a) => a[(rnd() * a.length) | 0];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // Name builder: joins syllables, then cleans up awkward letter runs.
  function syl(rnd, starts, mids, ends, midChance) {
    let s = pick(rnd, starts);
    if (rnd() < midChance) s += pick(rnd, mids);
    s += pick(rnd, ends);
    s = s.replace(/([aeiou])\1\1+/g, '$1$1').replace(/([^aeiou'\- ])\1\1+/g, '$1$1');
    return cap(s);
  }

  const N = {};

  N.modern = {
    root(r) { return syl(r, ['ash', 'bel', 'bran', 'car', 'dal', 'fair', 'glen', 'hal', 'kings', 'lan', 'mar', 'or', 'red', 'wel', 'win', 'clif', 'dun', 'elm', 'fen', 'gran', 'hart', 'lex', 'mil', 'nor', 'pen', 'sel', 'tam', 'ver', 'cor', 'sav', 'mon', 'riv', 'ala', 'bra', 'del', 'esk', 'kal', 'tor'], ['a', 'e', 'i', 'o', 'er', 'an', 'el'], ['ton', 'ville', 'field', 'burg', 'wood', 'dale', 'ford', 'view', 'more', 'ston', 'ley', 'by', 'mont', 'ridge', 'haven', 'water', 'ia', 'ena', 'ado', 'ino'], 0.3); },
    place(r, kind, ctx) {
      const b = this.root(r), x = r();
      if (kind === 'port' && x < 0.4) return pick(r, ['Port ', 'Bay of ', 'Port ']) + b;
      if (x < 0.12) return pick(r, ['New ', 'East ', 'West ', 'North ', 'South ', 'Fort ', 'San ', 'St. ', 'Lake ', 'Mount ']) + b;
      if (x < 0.22) return b + pick(r, [' City', ' Springs', ' Heights', ' Falls', ' Junction', ' Hills', ' Park', ' Beach']);
      return b;
    },
    region(r) { const b = this.root(r, 'region'); return pick(r, [b, b, b, 'Republic of ' + b, b + ' Federation', 'Commonwealth of ' + b, 'Kingdom of ' + b, b + ' Union']); },
    sea(r, big) { const b = this.root(r); return big ? pick(r, [b + ' Ocean', 'The ' + b + ' Ocean']) : pick(r, [b + ' Sea', 'Gulf of ' + b, b + ' Bay', 'Sea of ' + b]); },
    lake(r) { return 'Lake ' + this.root(r); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, [b + ' Mountains', b + ' Range', 'Mount ' + b + ' Range', b + ' Highlands']); },
    forest(r) { return pick(r, ['', '']) + this.root(r) + pick(r, [' National Forest', ' Woods', ' Forest Reserve']); },
    desert(r) { return this.root(r) + pick(r, [' Desert', ' Basin', ' Flats']); },
    peak(r) { return 'Mount ' + this.root(r, 'mount'); },
    river(r) { return this.root(r, 'river') + ' River'; },
    world(r) { return pick(r, ['The ', '']) + this.root(r, 'region') + pick(r, [' Continent', '', ' Union']); },
  };

  N.medieval = {
    root(r) { return syl(r, ['ash', 'bal', 'bram', 'cal', 'dun', 'ely', 'gar', 'hol', 'kel', 'lang', 'mor', 'nor', 'pen', 'rad', 'sal', 'thorn', 'wyn', 'ald', 'bur', 'crow', 'dar', 'east', 'gil', 'har', 'lin', 'mal', 'ox', 'rother', 'stan', 'tew', 'wal', 'whit', 'brad', 'chel'], ['er', 'ing', 'el', 'an', 'e'], ['ford', 'bury', 'wick', 'ham', 'by', 'thorpe', 'ton', 'stead', 'worth', 'ley', 'mere', 'caster', 'minster', 'bridge', 'holm', 'dale', 'combe', 'hurst', 'field', 'wood', 'gate'], 0.25); },
    place(r, kind, ctx) {
      const b = this.root(r), x = r();
      if (x < 0.12 && ctx && ctx.river) return b + ' upon ' + ctx.river.replace(/^River /, '');
      if (x < 0.22) return pick(r, ['Market ', 'Kings ', 'Great ', 'Little ', 'Abbots ', 'Old ', 'Bishops ']) + b;
      if (x < 0.27) return b + pick(r, [' Abbey', ' Cross', ' Castle', ' Green']);
      return b;
    },
    region(r) { const b = this.root(r, 'region'); return pick(r, ['Kingdom of ' + b, 'Duchy of ' + b, 'County of ' + b, b + 'shire', 'Principality of ' + b, 'March of ' + b, 'Earldom of ' + b]); },
    sea(r, big) { const b = this.root(r); return big ? pick(r, ['The ' + b + ' Ocean', 'The Great Western Sea', 'The ' + b + ' Deep']) : pick(r, ['The ' + b + ' Sea', 'Bay of ' + b, b + ' Sound', 'The ' + b + ' Channel']); },
    lake(r) { return pick(r, [this.root(r) + ' Water', this.root(r) + ' Mere', 'Loch ' + this.root(r)]); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, [b + ' Fells', b + ' Peaks', 'The ' + b + ' Mountains', b + ' Moors', 'The ' + b + ' Crags']); },
    forest(r) { return pick(r, [this.root(r) + ' Forest', 'The ' + this.root(r) + ' Weald', this.root(r) + ' Chase', 'Royal Forest of ' + this.root(r)]); },
    desert(r) { return 'The ' + this.root(r) + ' Barrens'; },
    peak(r) { return pick(r, [this.root(r, 'mount') + ' Pike', this.root(r, 'mount') + ' Fell', 'Mount ' + this.root(r, 'mount')]); },
    river(r) { return 'River ' + this.root(r, 'river'); },
    world(r) { return 'The Kingdoms of ' + this.root(r); },
  };

  N.fantasy = {
    root(r) {
      if (r() < 0.32) return pick(r, ['Silver', 'Raven', 'Storm', 'Dragon', 'Shadow', 'Moon', 'Star', 'Frost', 'Iron', 'Elder', 'Thorn', 'Mist', 'Gold', 'Ember', 'Wolf', 'Ash', 'Sun', 'Winter', 'Dusk', 'Glimmer', 'Oak', 'Stone', 'Briar', 'Wyrm']) + pick(r, ['fall', 'hold', 'keep', 'spire', 'haven', 'reach', 'watch', 'gate', 'crest', 'vale', 'mere', 'wood', 'peak', 'hollow', 'barrow', 'shade', 'brook', 'helm']);
      let s = syl(r, ['ael', 'bel', 'cael', 'dor', 'eth', 'fal', 'gal', 'ith', 'kael', 'lor', 'mir', 'nar', 'or', 'quel', 'rin', 'sil', 'thal', 'ul', 'vael', 'wyn', 'yr', 'zan', 'ar', 'el', 'bal', 'gor', 'kha', 'dra', 'mor', 'tir'], ['a', 'e', 'i', 'o', 'an', 'en', 'ar', 'il', 'or', 'ae', 'th'], ['dor', 'wen', 'thil', 'mar', 'ion', 'eth', 'oria', 'ost', 'heim', 'grad', 'mere', 'fell', 'hold', 'dell', 'gard', 'wyn', 'rath', 'iel', 'as', 'ond', 'ur', 'ador', 'unn', 'ira'], 0.4);
      if (r() < 0.08) s = s.slice(0, 2) + "'" + s.slice(2).toLowerCase();
      return s;
    },
    place(r) { const b = this.root(r); return r() < 0.08 ? pick(r, ['Old ', 'High ', 'Fort ']) + b : b; },
    region(r) {
      const b = this.root(r, 'region'), f = this.lang ? this.lang.family : '';
      if (f === 'elvish') return pick(r, ['Elven Realm of ' + b, 'The ' + b + ' Greenwood', 'Queendom of ' + b]);
      if (f === 'dwarvish') return pick(r, ['Dwarven Holds of ' + b, 'Under-Kingdom of ' + b]);
      if (f === 'orcish') return pick(r, ['The Shadowlands of ' + b, 'Horde of ' + b, 'The ' + b + ' Dominion']);
      return pick(r, ['Kingdom of ' + b, 'The ' + b + ' Dominion', 'Free Cities of ' + b, 'Empire of ' + b, b + ' Marches', 'Queendom of ' + b]);
    },
    sea(r, big) { const b = this.root(r); return big ? pick(r, ['The Endless Sea', 'The ' + b + ' Ocean', 'Sea of ' + b, 'The Sundering Sea']) : pick(r, ['Sea of ' + b, 'The ' + b + ' Gulf', b + ' Bay', 'The Straits of ' + b, 'Mirror of ' + b]); },
    lake(r) { return pick(r, ['Lake ' + this.root(r), this.root(r) + ' Mere', 'The Tears of ' + this.root(r)]); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, ['The ' + b + ' Mountains', b + ' Peaks', 'Spine of ' + b, 'The Teeth of ' + b, b + ' Heights', 'The Dragonback']); },
    forest(r) { return pick(r, ['The ' + this.root(r) + ' Wood', this.root(r) + ' Forest', 'The Whispering Wood', 'Eldwood of ' + this.root(r), 'The Thornwild']); },
    desert(r) { return pick(r, ['The ' + this.root(r) + ' Wastes', 'Sands of ' + this.root(r), 'The Burning Waste']); },
    peak(r) { return pick(r, ['Mount ' + this.root(r, 'mount'), this.root(r, 'mount') + ' Peak', 'The ' + this.root(r, 'mount') + ' Horn']); },
    river(r) { return 'River ' + this.root(r, 'river'); },
    world(r) { return pick(r, ['The Realm of ', 'The Lands of ', 'The Known World of ']) + this.root(r); },
  };

  N.ancient = {
    root(r) { return syl(r, ['ae', 'al', 'an', 'ar', 'cor', 'del', 'eph', 'hel', 'kar', 'lyd', 'mem', 'nik', 'ost', 'pel', 'rha', 'sam', 'thes', 'tyr', 'ur', 'zan', 'bab', 'sid', 'kush', 'phar', 'ith', 'myr', 'ner', 'akh', 'sar', 'tar', 'cyr', 'per'], ['a', 'e', 'i', 'o', 'y', 'an', 'ar', 'ent'], ['os', 'on', 'ia', 'is', 'um', 'polis', 'ium', 'ara', 'eum', 'andria', 'ene', 'ippa', 'thos', 'assus', 'ur', 'ak', 'et', 'amun', 'ope', 'yra', 'eia', 'esh'], 0.35); },
    place(r) { const b = this.root(r), x = r(); if (x < 0.08) return 'Nea ' + b; if (x < 0.14) return 'Kar-' + b; return b; },
    region(r) { const b = this.root(r, 'region'); return pick(r, ['Empire of ' + b, 'Kingdom of ' + b, 'Satrapy of ' + b, 'League of ' + b, 'Republic of ' + b, b, 'Land of ' + b, 'The Two Lands of ' + b]); },
    sea(r, big) { const b = this.root(r); return big ? pick(r, ['Mare ' + b + 'um', 'The Outer Ocean', 'Oceanus ' + b]) : pick(r, ['Mare ' + b, 'The ' + b + 'ian Sea', 'Sinus ' + b, 'Gulf of ' + b]); },
    lake(r) { return 'Lacus ' + this.root(r); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, ['Montes ' + b, 'The ' + b + ' Mountains', b + ' Heights']); },
    forest(r) { return pick(r, ['Silva ' + this.root(r), 'The Sacred Grove of ' + this.root(r), 'Cedars of ' + this.root(r)]); },
    desert(r) { return pick(r, ['The ' + this.root(r) + ' Desert', 'The Red Land', 'Sands of ' + this.root(r)]); },
    peak(r) { return 'Mount ' + this.root(r, 'mount'); },
    river(r) { return 'River ' + this.root(r, 'river'); },
    world(r) { return pick(r, ['The Known World of ', 'Oikoumene of ', 'The Empire of ']) + this.root(r); },
  };

  N.alien = {
    root(r) {
      let s = syl(r, ['xy', 'zor', 'qu', 'vrr', 'kth', 'ix', 'ul', 'oth', 'vex', 'nyx', 'trz', 'aa', 'yl', 'gor', 'shk', 'plo', 'zeb', 'kri', 'ozz', 'thu', 'q\'', 'ee', 'mor', 'xa'], ['a', 'aa', 'i', 'o', 'u', 'y', '\'', 'th', 'x'], ['thar', 'lix', 'zun', 'qua', 'vok', 'ith', 'ex', 'orr', 'aal', 'yx', 'tek', 'nn', 'uun', 'zz', 'ari', 'oph'], 0.55);
      return s.replace(/''+/g, "'").replace(/'$/, '');
    },
    place(r, kind) { const b = this.root(r), x = r(); if (x < 0.15) return b + pick(r, [' Prime', ' Station', ' Hive', ' Spire', ' Nexus', ' Outpost']); if (x < 0.25) return b + '-' + ((r() * 90 + 2) | 0); return b; },
    region(r) { const b = this.root(r, 'region'); return pick(r, ['The ' + b + ' Collective', 'Hive Dominion of ' + b, b + ' Concordance', 'Sector ' + b, b + 'ian Hegemony', 'The ' + b + ' Swarm', 'Brood of ' + b]); },
    sea(r, big) { const b = this.root(r); return big ? pick(r, ['The ' + b + ' Ocean', 'Methane Sea of ' + b, 'The Great Brine']) : pick(r, ['Sea of ' + b, 'The ' + b + ' Shallows', b + ' Basin', 'Brine of ' + b]); },
    lake(r) { return pick(r, ['Pool of ' + this.root(r), this.root(r) + ' Lake', 'Acid Lake ' + this.root(r)]); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, [b + ' Ridges', 'The ' + b + ' Spikes', b + ' Crystal Range', 'Spines of ' + b]); },
    forest(r) { return pick(r, ['The ' + this.root(r) + ' Fungal Forest', this.root(r) + ' Spore Jungle', 'Glowwood of ' + this.root(r)]); },
    desert(r) { return pick(r, [this.root(r) + ' Dust Sea', 'The Glass Plains of ' + this.root(r), this.root(r) + ' Salt Flats']); },
    peak(r) { return pick(r, ['Spire ' + this.root(r, 'mount'), this.root(r, 'mount') + ' Mons']); },
    river(r) { return this.root(r, 'river') + ' Flow'; },
    world(r) { return 'Planet ' + this.root(r) + pick(r, [' IV', ' Prime', ' b', ' VII', ' II', '']); },
  };

  N.pirate = {
    root(r) {
      if (r() < 0.45) return pick(r, ['Skull', 'Rum', 'Cutlass', 'Barnacle', 'Driftwood', 'Gallows', 'Coral', 'Parrot', 'Kraken', 'Doubloon', 'Saltwater', 'Blackwater', 'Shark', 'Mermaid', 'Bones', 'Gunpowder', 'Lantern', 'Anchor', 'Siren', 'Cannon', 'Pearl', 'Turtle', 'Mango', 'Hangman', 'Jolly', 'Scurvy']) + pick(r, ['', ' Rock', ' Tooth', 'mouth', ' Spit', '']);
      return syl(r, ['mar', 'sal', 'cor', 'bel', 'rio', 'san', 'val', 'cruz', 'mor', 'del', 'esp', 'lu', 'tor', 'ca', 'ber', 'ja', 'ma'], ['a', 'i', 'o', 'e', 'an'], ['ena', 'ago', 'ita', 'ados', 'illa', 'uga', 'ique', 'esa', 'ada', 'ino', 'ía', 'ona'], 0.35);
    },
    place(r, kind) {
      const b = this.root(r), x = r();
      if (x < 0.3) return b + pick(r, [' Cove', ' Bay', ' Key', ' Point', ' Harbor', ' Haven', ' Landing', ' Hollow']);
      if (x < 0.42) return pick(r, ['Port ', 'Puerto ', 'Port Royal ', 'Fort ', 'San ']) + b;
      return b;
    },
    region(r) { const b = this.root(r, 'region'); return pick(r, ['The ' + b + ' Isles', b + ' Archipelago', 'Free Port of ' + b, 'Brethren of ' + b, 'Crown Colony of ' + b, 'The ' + b + ' Keys']); },
    sea(r, big) { const b = this.root(r); return big ? pick(r, ['The ' + b + ' Main', 'The Sea of Lost Ships', 'The ' + b + ' Ocean']) : pick(r, [b + ' Sound', 'The ' + b + ' Shoals', b + ' Passage', 'Devil\'s ' + pick(r, ['Reach', 'Gullet', 'Strait']), 'Bay of ' + b]); },
    lake(r) { return pick(r, ['Black Lagoon', this.root(r) + ' Lagoon', 'Lagoon of ' + this.root(r)]); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, [b + ' Peaks', 'Smoking ' + pick(r, ['Hills', 'Mountains']), b + ' Volcano', 'The ' + b + ' Bluffs']); },
    forest(r) { return pick(r, [this.root(r) + ' Jungle', 'The Green Hell', 'Monkey Woods of ' + this.root(r)]); },
    desert(r) { return this.root(r) + ' Scrub'; },
    peak(r) { return pick(r, ['Lookout Peak', this.root(r, 'mount') + ' Peak', 'Mount ' + this.root(r, 'mount')]); },
    river(r) { return this.root(r, 'river') + ' Creek'; },
    world(r) { return 'The ' + this.root(r) + ' ' + pick(r, ['Isles', 'Main', 'Archipelago', 'Keys']); },
  };

  N.wasteland = {
    root(r) {
      if (r() < 0.6) return pick(r, ['Rust', 'Ash', 'Scrap', 'Dust', 'Glow', 'Rad', 'Bone', 'Cinder', 'Toxic', 'Junk', 'Dead', 'Ruin', 'Salt', 'Burnt', 'Iron', 'Static', 'Rot', 'Slag', 'Grit', 'Smog', 'Hollow', 'Tin']) + pick(r, ['town', 'ville', 'yard', 'hole', 'pit', 'heap', 'haven', 'gate', 'flats', 'springs', 'creek', 'stop', 'dome', 'camp', 'fort', 'water', 'ridge']);
      return syl(r, ['bar', 'del', 'mac', 'nor', 'pel', 'ver', 'wal', 'chi', 'dal', 'hou', 'sac', 'tal'], ['a', 'e', 'o'], ['ton', 'ville', 'more', 'ford', 'ville', 'ster'], 0.2);
    },
    place(r, kind) { const b = this.root(r), x = r(); if (x < 0.1) return 'Vault ' + ((r() * 120) | 0); if (x < 0.2) return pick(r, ['New ', 'Old ', 'Fort ', 'Camp ']) + b; if (x < 0.27) return b + ' Ruins'; return b; },
    region(r) { const b = this.root(r, 'region'); return pick(r, ['The ' + b + ' Wastes', b + ' Raider Territory', 'Free State of ' + b, 'Dominion of ' + b, 'The ' + b + ' Badlands', b + ' Republic', 'The ' + b + ' Clans']); },
    sea(r, big) { const b = this.root(r); return big ? pick(r, ['The Dead Ocean', 'The ' + b + ' Ocean', 'The Sludge Sea']) : pick(r, ['The ' + b + ' Sludge', b + ' Bay', 'The Poisoned Gulf', 'Sea of ' + b]); },
    lake(r) { return pick(r, ['Glowing Lake', this.root(r) + ' Pond', 'Lake ' + this.root(r), 'The Puddle']); },
    range(r) { const b = this.root(r, 'mount'); return pick(r, [b + ' Ridge', 'The ' + b + ' Hills', 'Crater Range', b + ' Mesas']); },
    forest(r) { return pick(r, ['The Dead Woods', this.root(r) + ' Thicket', 'Mutant Forest']); },
    desert(r) { return pick(r, ['The Glass Desert', 'The ' + this.root(r) + ' Dunes', 'The Scorch']); },
    peak(r) { return pick(r, ['Mount ' + this.root(r, 'mount'), this.root(r, 'mount') + ' Peak']); },
    river(r) { return this.root(r, 'river') + ' Creek'; },
    world(r) { return 'The ' + this.root(r) + ' Wastes'; },
  };

  const lists = {
    modern: { kinds: ['Capital', 'City', 'Town', 'Village'], known: ['tech startups', 'its jazz festival', 'craft breweries', 'the national museum', 'a historic harbor', 'its football club', 'shipbuilding', 'wine tours', 'a famous university', 'ski resorts', 'night markets', 'car factories', 'the city marathon', 'pharmaceutical labs', 'fresh seafood', 'its film festival', 'a busy airport', 'farm-to-table food', 'a glass skyline', 'surf beaches'], people: 'residents', pop: [[900000, 9000000], [120000, 1500000], [8000, 120000], [300, 7000]] },
    medieval: { kinds: ['Royal Seat', 'City', 'Market Town', 'Hamlet'], known: ['the wool trade', 'its cathedral', 'a royal mint', 'horse fairs', 'ale and mead', 'master blacksmiths', 'a great castle', 'river tolls', 'its weekly market', 'salted fish', 'jousting tournaments', 'pilgrims', 'a scriptorium', 'cheese', 'stonemasons', 'the plague of 1340', 'a haunted mill', 'archers'], people: 'souls', pop: [[18000, 80000], [5000, 18000], [600, 4500], [40, 450]] },
    fantasy: { kinds: ['Capital', 'City', 'Town', 'Village'], known: ['elven glassworks', 'a wizard academy', 'dragon-bone relics', 'enchanted ale', 'the Moonwell', 'dwarven forges', 'griffin riders', 'an ancient library', 'haunted catacombs', 'a thieves guild', 'healing springs', 'crystal mines', 'potion markets', 'a sleeping giant', 'the Order of the Silver Rose', 'talking ravens', 'runestones', 'unicorn sightings'], people: 'folk', pop: [[30000, 160000], [6000, 30000], [700, 6000], [50, 600]] },
    ancient: { kinds: ['Capital', 'Polis', 'Town', 'Settlement'], known: ['its oracle', 'marble quarries', 'olive oil', 'the great amphitheater', 'papyrus', 'bronze casting', 'a lighthouse', 'chariot races', 'a temple to the sun god', 'philosophers', 'purple dye', 'vast granaries', 'mosaic workshops', 'the sacred games', 'war elephants', 'aqueducts', 'a royal library', 'cedar timber'], people: 'citizens', pop: [[120000, 600000], [10000, 90000], [1200, 9000], [80, 900]] },
    alien: { kinds: ['Hive Capital', 'Colony', 'Outpost', 'Pod'], known: ['spore farms', 'gravity wells', 'crystal resonance', 'the hive-mind relay', 'plasma refineries', 'glowing gardens', 'xeno-archaeology', 'antimatter docks', 'psionic monks', 'methane geysers', 'cloning vats', 'a crashed starship', 'the singing stones', 'zero-g arenas', 'larva nurseries', 'time-dilation baths'], people: 'beings', pop: [[4000000, 90000000], [200000, 4000000], [5000, 200000], [40, 5000]] },
    pirate: { kinds: ['Pirate Haven', 'Port', 'Cove', 'Hideout'], known: ['rum distilleries', 'the pirate council', 'buried treasure rumors', 'shipwrights', 'smuggler tunnels', 'the hanging tree', 'a crooked lighthouse', 'pearl diving', 'tavern brawls', 'the black market', 'a cannon foundry', 'a cursed shipwreck', 'parrot sellers', 'sea shanties', 'a one-eyed governor'], people: 'souls', pop: [[3000, 15000], [800, 3000], [80, 800], [8, 80]] },
    wasteland: { kinds: ['Stronghold', 'Settlement', 'Camp', 'Shack'], known: ['clean water', 'scrap trading', 'the arena', 'a working reactor', 'mutant hunting', 'bottled fuel', 'a radio tower', 'raider attacks', 'a seed vault', 'fortified walls', 'glowing mushrooms', 'an old-world library', 'cockroach stew', 'car parts', 'a doctor who still has antibiotics', 'cold beer'], people: 'survivors', pop: [[1500, 6000], [300, 1500], [30, 300], [2, 30]] },
  };

  const poiKinds = {
    modern: ['National Park', 'International Airport', 'Nuclear Plant', 'Observatory', 'Dam', 'Theme Park', 'Space Center', 'Wind Farm'],
    medieval: ['Abbey', 'Ruined Keep', 'Battlefield', 'Standing Stones', 'Hermitage', 'Watchtower', 'Monastery', 'Gallows Hill'],
    fantasy: ["Dragon's Lair", 'Wizard Tower', 'Ancient Ruins', 'Fairy Ring', 'Lich Tomb', 'Giant Bones', 'Crystal Cave', 'Portal Stone'],
    ancient: ['Oracle', 'Great Temple', 'Necropolis', 'Pyramid', 'Colossus', 'Sacred Spring', 'Ziggurat', 'Battlefield'],
    alien: ['Crash Site', 'The Spire', 'Hatchery', 'Psionic Rift', 'Ancient Monolith', 'Gravity Anomaly', 'Bio-Dome', 'Signal Beacon'],
    pirate: ['Buried Treasure', 'Shipwreck', 'Smugglers Cave', 'Skull Rock', 'Old Fort', 'Lighthouse', 'Mermaid Grotto', 'Gallows Point'],
    wasteland: ['Crater', 'Abandoned Vault', 'Radio Tower', 'Toxic Dump', 'Old Highway', 'Missile Silo', 'Dead Mall', 'Rad Zone'],
  };

  // Short descriptions for the info card.
  function describe(styleKey, s, w, rnd) {
    const L = lists[styleKey];
    const kind = L.kinds[s.tier].toLowerCase();
    const where = s.river ? `on the ${s.river}` : s.coastal ? `on the coast of ${s.sea || 'the sea'}` : s.highland ? 'in the hills' : 'inland';
    const reg = s.regionName || 'the wilds';
    const T = {
      modern: [
        `A ${s.tier === 0 ? 'busy capital' : kind} ${where}, part of ${reg}.`,
        `${s.name} grew fast after the railway arrived. Today it is ${s.tier < 2 ? 'a major hub' : 'a quiet place'} ${where}.`,
        `Locals say ${s.name} has the best coffee in ${reg}.`],
      medieval: [
        `A ${kind} ${where}, sworn to ${reg}.`,
        `${s.name} pays its taxes in grain and wool to the lords of ${reg}.`,
        `Travellers stop in ${s.name} on the road ${where}.`],
      fantasy: [
        `A ${kind} ${where}, under the banner of ${reg}.`,
        `Bards sing of ${s.name}, a ${kind} ${where}.`,
        `Old songs claim ${s.name} was founded by a wandering mage.`],
      ancient: [
        `A ${kind} ${where}, tributary to ${reg}.`,
        `Merchants from across the known world trade at ${s.name}.`,
        `${s.name} was founded, they say, by the son of a god.`],
      alien: [
        `A ${kind} ${where}, linked to the ${reg}.`,
        `${s.name} hums with signals no outsider understands.`,
        `Visitors to ${s.name} must pass the spore scan.`],
      pirate: [
        `A ${kind} ${where}, under the flag of ${reg}.`,
        `No honest sailor docks at ${s.name} after dark.`,
        `The governor of ${s.name} can be bought for a barrel of rum.`],
      wasteland: [
        `A ${kind} ${where}, claimed by ${reg}.`,
        `${s.name} was built from the wreck of an old-world town.`,
        `Trade your water before you trade your guns in ${s.name}.`],
    };
    return pick(rnd, T[styleKey]);
  }

  // Terrain + look per style. Colours are chosen to read like satellite
  // imagery for modern, and like painted or aged maps for the others.
  const STYLES = {
    modern: {
      label: 'Modern', land: 0.42, freq: 2.4, warp: 140, ridge: 0.62, edge: 0.9, center: 0.25, lat: [72, -58], humidity: 0.0, temp: 0.0, lapse: 0.61,
      counts: [7, 18, 46, 110], craters: 0, rivers: 26, roadRate: 0.35,
      pal: pal({ deep: '#0b2440', shallow: '#1f5a86', coast: '#3d8fae', beach: '#d9cc9f', desert: '#d6b67c', savanna: '#b5a45c', jungle: '#2b5222', steppe: '#b4ab76', grass: '#7f9a4c', forest: '#36592c', tundra: '#9c9a84', taiga: '#3b5640', swamp: '#4a5d3a', rock: '#857a6c', snow: '#f1f3f5', ice: '#dfe9ef', urban: '#9b958c', streetC: '#e9e5dc', street: 1, hedge: '#4c5f33', fieldCols: ['#93a35a', '#b6ad6b', '#7c9548', '#a99d5d', '#8a8f4f'], fields: true, paper: '#000000', ink: '#000000', aged: 0, coastInk: 0, ripples: 0, relief: 31, steepScale: 22, treeTex: 1 }),
      ui: { font: '"Barlow", "Helvetica Neue", Arial, sans-serif', labelFont: '"Barlow"', label: '#1b1f24', halo: 'rgba(255,255,255,0.85)', water: '#cfe6f5', waterHalo: 'rgba(10,40,70,0.55)', region: 'rgba(255,255,255,0.92)', regionHalo: 'rgba(0,0,0,0.45)', mountain: '#f3eee4', river: '#3d8fae', road: ['#f6c343', '#ffffff', '#e8e2d4'], roadCase: 'rgba(40,40,40,0.75)', border: 'rgba(255,255,255,0.85)', borderBand: 'rgba(190,80,180,0.25)', icon: 'modern', lake: '#2f7aa3', lakeEdge: '#9fd0e6', vignette: 0 },
    },
    medieval: {
      label: 'Medieval', land: 0.46, freq: 2.2, warp: 170, ridge: 0.55, edge: 0.9, center: 0.2, lat: [64, 30], humidity: 0.06, temp: -0.02, lapse: 0.66,
      counts: [6, 16, 42, 110], craters: 0, rivers: 26, roadRate: 0.3,
      pal: pal({ deep: '#3f5d66', shallow: '#6b8a8c', coast: '#93a89c', beach: '#cdbb8e', desert: '#cdb27e', savanna: '#b8a46a', jungle: '#556b3c', steppe: '#b9ac7c', grass: '#98a066', forest: '#5d6e3d', tundra: '#a9a68e', taiga: '#5f6c4c', swamp: '#7c8458', rock: '#8f8068', snow: '#efe9da', ice: '#d9d6c8', urban: '#8b7b63', streetC: '#cbb995', street: 1, hedge: '#5c5a34', fieldCols: ['#a9a467', '#bfb177', '#97965c', '#b3a066'], fields: true, paper: '#e9d9b0', ink: '#3b2a1a', aged: 0.5, coastInk: 0.85, ripples: 0.35, relief: 26, steepScale: 22, treeTex: 1.2 }),
      ui: { font: '"IM Fell English", Georgia, serif', labelFont: '"IM Fell English"', regionFont: '"IM Fell English SC"', label: '#2d1f12', halo: 'rgba(240,228,196,0.8)', water: '#2f4a4f', waterHalo: 'rgba(232,220,190,0.5)', region: 'rgba(110,30,25,0.82)', regionHalo: 'rgba(240,228,196,0.6)', mountain: '#3b2a1a', river: '#5f7a78', road: ['#7a3f22', '#7a3f22', '#8f6a4a'], roadCase: null, border: 'rgba(140,30,30,0.8)', borderBand: 'rgba(160,50,40,0.18)', icon: 'castle', lake: '#7d8f86', lakeEdge: '#3b2a1a', vignette: 0.55 },
    },
    fantasy: {
      label: 'Fantasy', land: 0.47, freq: 2.3, warp: 200, ridge: 0.75, edge: 0.9, center: 0.22, lat: [70, -8], humidity: 0.04, temp: 0.0, lapse: 0.61,
      counts: [7, 17, 44, 100], craters: 0, rivers: 28, roadRate: 0.3,
      pal: pal({ deep: '#1d3f5e', shallow: '#3b739a', coast: '#6aa6b8', beach: '#e2d29a', desert: '#dcb87a', savanna: '#c2ad62', jungle: '#2f6131', steppe: '#b9b277', grass: '#86ad57', forest: '#3a6a34', tundra: '#a8a894', taiga: '#3f5f4c', swamp: '#4f6b45', rock: '#8c7f74', snow: '#f4f5f6', ice: '#dbe8ee', urban: '#9a8a74', streetC: '#d8ccb0', street: 1, hedge: '#4b6430', fieldCols: ['#a3b165', '#c1b56f', '#8ea455', '#b5a35e'], fields: true, paper: '#f0e2bb', ink: '#2b2520', aged: 0.22, coastInk: 0.75, ripples: 0.28, relief: 34, steepScale: 20, treeTex: 1.3 }),
      ui: { font: '"Cinzel", Georgia, serif', labelFont: '"Cinzel"', label: '#24180f', halo: 'rgba(248,238,212,0.82)', water: '#163650', waterHalo: 'rgba(220,235,240,0.55)', region: 'rgba(125,25,35,0.88)', regionHalo: 'rgba(250,240,215,0.65)', mountain: '#2b2520', river: '#4f8fae', road: ['#7a4426', '#7a4426', '#8f6a4a'], roadCase: null, border: 'rgba(130,25,40,0.85)', borderBand: 'rgba(170,40,60,0.2)', icon: 'tower', lake: '#4a87a8', lakeEdge: '#2b2520', vignette: 0.35 },
    },
    ancient: {
      label: 'Ancient', land: 0.5, freq: 2.0, warp: 160, ridge: 0.5, edge: 0.9, center: 0.25, lat: [50, 8], humidity: -0.03, temp: 0.04, lapse: 0.66,
      counts: [6, 15, 40, 90], craters: 0, rivers: 20, roadRate: 0.45,
      pal: pal({ deep: '#3e6b77', shallow: '#6e9a9b', coast: '#94b5aa', beach: '#dcc79a', desert: '#d6b077', savanna: '#bfa060', jungle: '#5f7a3c', steppe: '#c0aa74', grass: '#a2a160', forest: '#66763f', tundra: '#b0a68c', taiga: '#6c7454', swamp: '#7f8a58', rock: '#9a8468', snow: '#efe6d4', ice: '#ddd6c4', urban: '#c8b490', streetC: '#e6d6b2', street: 1, hedge: '#6d6a3a', fieldCols: ['#b2a65f', '#c6b26e', '#a29c58', '#b99f5b'], fields: true, paper: '#e8d3a6', ink: '#4a2e17', aged: 0.48, coastInk: 0.7, ripples: 0.2, relief: 26, steepScale: 22, treeTex: 1 }),
      ui: { font: '"Cinzel", Georgia, serif', labelFont: '"Cinzel"', label: '#3a2412', halo: 'rgba(238,222,186,0.82)', water: '#244850', waterHalo: 'rgba(232,220,190,0.5)', region: 'rgba(120,50,20,0.8)', regionHalo: 'rgba(240,226,190,0.6)', mountain: '#4a2e17', river: '#5f8e93', road: ['#8a3c1c', '#8a3c1c', '#8f6a4a'], roadCase: null, border: 'rgba(130,60,20,0.75)', borderBand: 'rgba(170,90,40,0.2)', icon: 'temple', lake: '#6e9a9b', lakeEdge: '#4a2e17', vignette: 0.45 },
    },
    alien: {
      label: 'Alien', land: 0.5, freq: 2.6, warp: 150, ridge: 0.9, edge: 0.7, center: 0.1, lat: [80, -80], humidity: -0.02, temp: 0.0, lapse: 0.55,
      counts: [5, 13, 30, 70], craters: 34, rivers: 18, roadRate: 0.25,
      pal: pal({ deep: '#2a0d45', shallow: '#5b1f7a', coast: '#b13d9c', beach: '#e8c27a', desert: '#e0874f', savanna: '#c75d4d', jungle: '#0f6f6a', steppe: '#c98b5f', grass: '#3aa38d', forest: '#16655f', tundra: '#8f86a8', taiga: '#3d4f7a', swamp: '#5a2f6b', rock: '#4a3a52', snow: '#c9f3ff', ice: '#9fe2ff', urban: '#6be3ff', streetC: '#e8fbff', street: 1, hedge: '#1f3d50', fieldCols: ['#2fb39a', '#46c2a8', '#239185'], fields: false, paper: '#000000', ink: '#000000', aged: 0, coastInk: 0, ripples: 0, relief: 41, steepScale: 18, treeTex: 1.1 }),
      ui: { font: '"Exo 2", "Trebuchet MS", sans-serif', labelFont: '"Exo 2"', label: '#eafcff', halo: 'rgba(20,0,40,0.75)', water: '#f5b7ff', waterHalo: 'rgba(30,0,50,0.6)', region: 'rgba(130,255,230,0.92)', regionHalo: 'rgba(10,0,30,0.6)', mountain: '#ffd7f4', river: '#c855c0', road: ['#67f0ff', '#67f0ff', '#67f0ff'], roadCase: 'rgba(0,60,90,0.6)', border: 'rgba(255,120,240,0.85)', borderBand: 'rgba(255,90,220,0.18)', icon: 'hex', lake: '#9a2f8f', lakeEdge: '#ff9df0', vignette: 0.25 },
    },
    pirate: {
      label: 'Pirate', land: 0.26, freq: 4.2, warp: 120, ridge: 0.55, edge: 0.9, center: 0.0, lat: [30, 2], humidity: 0.12, temp: 0.05, lapse: 0.72,
      counts: [5, 12, 34, 70], craters: 0, rivers: 12, roadRate: 0.2,
      pal: pal({ deep: '#1d5f7d', shallow: '#2f9bb3', coast: '#6fd3cf', beach: '#f1dfa6', desert: '#dcc082', savanna: '#a8a457', jungle: '#2f6b2c', steppe: '#b0aa6a', grass: '#6c9e45', forest: '#38702f', tundra: '#a8a894', taiga: '#3f5f4c', swamp: '#3f6a45', rock: '#8a7b68', snow: '#f4f5f6', ice: '#dbe8ee', urban: '#a08a6c', streetC: '#e3d4b2', street: 1, hedge: '#4b6430', fieldCols: ['#8fae5c', '#a6b067'], fields: true, paper: '#efdcae', ink: '#3a2614', aged: 0.38, coastInk: 0.8, ripples: 0.4, relief: 31, steepScale: 20, treeTex: 1.3 }),
      ui: { font: '"IM Fell English", Georgia, serif', labelFont: '"IM Fell English"', regionFont: '"IM Fell English SC"', label: '#2d1c0e', halo: 'rgba(245,232,200,0.8)', water: '#163c4c', waterHalo: 'rgba(225,240,236,0.5)', region: 'rgba(120,28,20,0.85)', regionHalo: 'rgba(245,232,200,0.6)', mountain: '#3a2614', river: '#3f9fb0', road: ['#8a3c1c', '#8a3c1c', '#8f6a4a'], roadCase: null, border: 'rgba(130,30,20,0.75)', borderBand: 'rgba(160,50,40,0.16)', icon: 'pirate', lake: '#3f9fb0', lakeEdge: '#3a2614', vignette: 0.45 },
    },
    wasteland: {
      label: 'Wasteland', land: 0.55, freq: 2.2, warp: 150, ridge: 0.5, edge: 0.85, center: 0.2, lat: [52, 14], humidity: -0.13, temp: 0.08, lapse: 0.55,
      counts: [4, 10, 26, 60], craters: 26, rivers: 12, roadRate: 0.5,
      pal: pal({ deep: '#25302a', shallow: '#3e4d3a', coast: '#6f7f45', beach: '#a69a72', desert: '#b49a6c', savanna: '#9c8458', jungle: '#4a5532', steppe: '#a68f68', grass: '#7f7a4c', forest: '#4b4b33', tundra: '#8c8576', taiga: '#55553f', swamp: '#4d5a2c', rock: '#6e6359', snow: '#c9c4b8', ice: '#b8b8a8', urban: '#5a5650', streetC: '#3c3a37', street: 1, hedge: '#3a3a2c', fieldCols: ['#8a7e52'], fields: false, paper: '#000000', ink: '#000000', aged: 0, coastInk: 0, ripples: 0, relief: 36, steepScale: 20, treeTex: 0.9 }),
      ui: { font: '"Special Elite", "Courier New", monospace', labelFont: '"Special Elite"', label: '#f4ead2', halo: 'rgba(30,24,16,0.8)', water: '#c6ff6e', waterHalo: 'rgba(20,24,12,0.65)', region: 'rgba(255,170,60,0.92)', regionHalo: 'rgba(25,18,8,0.65)', mountain: '#f4ead2', river: '#7b9a3c', road: ['#d9c9a0', '#bfae86', '#9c8e6e'], roadCase: 'rgba(20,16,10,0.7)', border: 'rgba(255,160,40,0.8)', borderBand: 'rgba(255,140,30,0.15)', icon: 'waste', lake: '#7fa02c', lakeEdge: '#c6ff6e', vignette: 0.4 },
    },
  };
  // ui.region font defaults to label font
  for (const k in STYLES) { STYLES[k].names = N[k]; STYLES[k].lists = lists[k]; STYLES[k].poi = poiKinds[k]; STYLES[k].pal.urbanOn = true; }
  // Urban fabric only for modern-ish maps; old maps show fields instead.
  STYLES.medieval.pal.urban = null; STYLES.fantasy.pal.urban = null; STYLES.ancient.pal.urban = null; STYLES.pirate.pal.urban = null;

  root.AtlasStyles = { STYLES, describe, pick };
})(typeof self !== 'undefined' ? self : this);
