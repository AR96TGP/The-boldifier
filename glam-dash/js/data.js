/* Glam Dash: items, challenges and tuning data.
   g: 'f' or 'm' limits an item to one character; items without g fit both. price 0 = a starter item. */
window.GD = window.GD || {};
(function () {
  const I = [];
  const add = (slot, arr) => arr.forEach(a => I.push(Object.assign({ slot, price: 0 }, a)));

  add('hair', [
    { id: 'braids', name: 'Long braids', kind: 'braids', g: 'f' },
    { id: 'straight', name: 'Straight long', kind: 'straight', g: 'f' },
    { id: 'pony', name: 'Braided ponytail', kind: 'pony', g: 'f', price: 250 },
    { id: 'buns', name: 'Space buns', kind: 'buns', g: 'f', price: 200 },
    { id: 'twists', name: 'Short twists', kind: 'twists', g: 'm' },
    { id: 'fade', name: 'Clean fade', kind: 'fade', g: 'm' },
    { id: 'locs', name: 'Short locs', kind: 'locs', g: 'm' },
    { id: 'cornrows', name: 'Cornrows', kind: 'cornrows', g: 'm', price: 200 }
  ]);
  add('hairColor', [
    ['hc_black', 'Black', '#1b1420'], ['hc_brown', 'Dark brown', '#3b2418'], ['hc_burgundy', 'Burgundy', '#6b1f2e'], ['hc_blonde', 'Blonde', '#f2c94c'],
    ['hc_green', 'Green', '#2fd17a'], ['hc_red', 'Red', '#e8333f'], ['hc_pink', 'Pink', '#ff6fb5'],
    ['hc_blue', 'Blue', '#3b82f6'], ['hc_purple', 'Purple', '#9b5cf6'], ['hc_white', 'Silver', '#e6e3ef', 150]
  ].map(([id, name, color, price]) => ({ id, name, color, price: price || 0 })));
  add('head', [
    { id: 'head_none', name: 'Nothing', kind: 'none' },
    { id: 'cap_pink', name: 'Pink cap', kind: 'cap', color: '#ff5fa8', g: 'f' },
    { id: 'cap_blue', name: 'Blue cap', kind: 'cap', color: '#4f8dff', g: 'm' },
    { id: 'bow_pink', name: 'Hair bow', kind: 'bow', color: '#ff4fa3', g: 'f' },
    { id: 'butterflies', name: 'Butterfly clips', kind: 'butterfly', color: '#b79cff', g: 'f' },
    { id: 'durag_black', name: 'Black durag', kind: 'durag', color: '#26222e', g: 'm' },
    { id: 'cap_black', name: 'Black cap', kind: 'cap', color: '#26222e', price: 100 },
    { id: 'cap_lilac', name: 'Lilac cap', kind: 'cap', color: '#b79cff', price: 100 },
    { id: 'durag_red', name: 'Red durag', kind: 'durag', color: '#d8323f', g: 'm', price: 120 },
    { id: 'beanie_lilac', name: 'Lilac beanie', kind: 'beanie', color: '#c9a7ff', price: 150 },
    { id: 'beanie_green', name: 'Green beanie', kind: 'beanie', color: '#3fbf7f', price: 150 },
    { id: 'cat_ears', name: 'Cat ears', kind: 'ears', color: '#2a2633', price: 300 },
    { id: 'crown', name: 'Gold crown', kind: 'crown', color: '#f5c542', price: 600 }
  ]);
  add('face', [
    { id: 'face_none', name: 'No glasses', kind: 'none' },
    { id: 'shades', name: 'Sleek shades', kind: 'shades', color: '#15121c' },
    { id: 'tint_pink', name: 'Pink tints', kind: 'tint', color: '#ff6fb5', g: 'f' },
    { id: 'heart_pink', name: 'Heart glasses', kind: 'heart', color: '#ff4fa3', g: 'f' },
    { id: 'tint_amber', name: 'Amber tints', kind: 'tint', color: '#ffb340', g: 'm' },
    { id: 'tint_blue', name: 'Blue tints', kind: 'tint', color: '#5bc8ff', price: 120 },
    { id: 'star_gold', name: 'Star glasses', kind: 'star', color: '#ffd23f', price: 250 }
  ]);
  add('piercing', [
    { id: 'pc_none', name: 'None', kind: 'none' },
    { id: 'pc_hoops_stud', name: 'Hoops + nose stud', kind: 'hoops_stud', color: '#f5c542', g: 'f' },
    { id: 'pc_hoops', name: 'Gold hoops', kind: 'hoops', color: '#f5c542' },
    { id: 'pc_studs', name: 'Studs', kind: 'studs', color: '#f5c542' },
    { id: 'pc_septum', name: 'Hoops + septum', kind: 'septum', color: '#f5c542', price: 100 },
    { id: 'pc_stack', name: 'Stacked earrings', kind: 'stack', color: '#f5c542', g: 'f', price: 150 }
  ]);
  add('top', [
    { id: 'hoodie_lav', name: 'Lavender hoodie', kind: 'hoodie', color: '#b79cff', g: 'f' },
    { id: 'oversize_white', name: 'Oversized tee', kind: 'oversized', color: '#f4f1f8' },
    { id: 'tee_pink', name: 'Pink tee', kind: 'tee', color: '#ffb3d1', g: 'f' },
    { id: 'baby_blue', name: 'Baby tee', kind: 'baby', color: '#9fe3ff', g: 'f' },
    { id: 'blazer_black', name: 'Black blazer', kind: 'blazer', color: '#2b2440' },
    { id: 'tee_white', name: 'White tee', kind: 'tee', color: '#f6f4fa', g: 'm' },
    { id: 'hoodie_grey', name: 'Grey hoodie', kind: 'hoodie', color: '#9a96a6', g: 'm' },
    { id: 'tee_navy', name: 'Navy tee', kind: 'tee', color: '#2f3d7a', g: 'm' },
    { id: 'hoodie_black', name: 'Black hoodie', kind: 'hoodie', color: '#2a2633', price: 150 },
    { id: 'hoodie_mint', name: 'Mint hoodie', kind: 'hoodie', color: '#7fe3c0', price: 150 },
    { id: 'oversize_black', name: 'Black oversized tee', kind: 'oversized', color: '#26222e', price: 150 },
    { id: 'baby_pink', name: 'Pink baby tee', kind: 'baby', color: '#ff9ccc', g: 'f', price: 120 },
    { id: 'varsity_red', name: 'Varsity jacket', kind: 'varsity', color: '#d8323f', price: 250 },
    { id: 'varsity_purple', name: 'Purple varsity', kind: 'varsity', color: '#7b4dff', price: 250 },
    { id: 'blazer_pink', name: 'Pink blazer', kind: 'blazer', color: '#ff6fb5', price: 250 }
  ]);
  add('bottom', [
    { id: 'cargo_grey', name: 'Grey cargos', kind: 'cargo', color: '#6b7280' },
    { id: 'flares_blue', name: 'Flared jeans', kind: 'flares', color: '#5b8fd6', g: 'f' },
    { id: 'pleats_lilac', name: 'Pleated skirt', kind: 'pleats', color: '#c9a7ff', g: 'f' },
    { id: 'mini_black', name: 'Black mini skirt', kind: 'mini', color: '#2b2440', g: 'f' },
    { id: 'joggers_black', name: 'Black joggers', kind: 'joggers', color: '#2a2633', g: 'm' },
    { id: 'jeans_blue', name: 'Blue jeans', kind: 'cargo', color: '#4f78c4', g: 'm' },
    { id: 'cargo_beige', name: 'Beige cargos', kind: 'cargo', color: '#cdb48f', price: 120 },
    { id: 'joggers_grey', name: 'Grey joggers', kind: 'joggers', color: '#9a96a6', price: 120 },
    { id: 'shorts_denim', name: 'Denim shorts', kind: 'shorts', color: '#5b8fd6', price: 120 },
    { id: 'flares_pink', name: 'Pink flares', kind: 'flares', color: '#ff8cc6', g: 'f', price: 150 },
    { id: 'pleats_black', name: 'Black pleated skirt', kind: 'pleats', color: '#2a2633', g: 'f', price: 150 }
  ]);
  add('shoes', [
    { id: 'sneaker_white', name: 'Chunky sneakers', kind: 'sneaker', color: '#ffffff', sole: '#b79cff' },
    { id: 'platform_pink', name: 'Pink platforms', kind: 'platform', color: '#ff6fb5', sole: '#ffffff', g: 'f' },
    { id: 'boot_black', name: 'Black boots', kind: 'boot', color: '#1c1726', sole: '#111018' },
    { id: 'sneaker_red', name: 'Red sneakers', kind: 'sneaker', color: '#e8333f', sole: '#ffffff', g: 'm' },
    { id: 'sneaker_black', name: 'Black sneakers', kind: 'sneaker', color: '#2a2633', sole: '#ff5fa8', price: 120 },
    { id: 'platform_white', name: 'White platforms', kind: 'platform', color: '#ffffff', sole: '#ff8cc6', g: 'f', price: 120 },
    { id: 'boot_white', name: 'White boots', kind: 'boot', color: '#f5f5f5', sole: '#d0c8e0', price: 180 }
  ]);
  add('back', [
    { id: 'back_none', name: 'Nothing', kind: 'none' },
    { id: 'backpack', name: 'Mini backpack', kind: 'backpack', color: '#ff6fb5', price: 200 },
    { id: 'backpack_blue', name: 'Blue backpack', kind: 'backpack', color: '#4f8dff', price: 200 },
    { id: 'wings_butterfly', name: 'Butterfly wings', kind: 'bwings', color: '#ff8cc6', price: 450 },
    { id: 'wings_angel', name: 'Angel wings', kind: 'wings', color: '#ffffff', price: 500 }
  ]);
  add('trail', [
    { id: 'trail_pink', name: 'Pink sparkle', fx: 'spark', colors: ['#ff4fa3', '#ffd1ea', '#ffffff'] },
    { id: 'trail_blue', name: 'Blue spark', fx: 'spark', colors: ['#3bb8ff', '#bfe9ff', '#ffffff'] },
    { id: 'trail_gold', name: 'Gold glitter', fx: 'glitter', colors: ['#ffd23f', '#fff3b0', '#ffb800'], price: 200 },
    { id: 'trail_hearts', name: 'Love hearts', fx: 'hearts', colors: ['#ff2e63', '#ff9ab8', '#ffffff'], price: 350 },
    { id: 'trail_rainbow', name: 'Rainbow', fx: 'rainbow', colors: ['#ff4f5e', '#ffb84f', '#ffe94f', '#4fe39a', '#4fb2ff', '#b56bff'], price: 400 }
  ]);
  add('skin', [
    ['skin_0', 'Light', '#e8bb92'], ['skin_1', 'Light brown', '#d9a37a'], ['skin_2', 'Light-medium brown', '#c48a5f'],
    ['skin_3', 'Medium brown', '#a8714a'], ['skin_4', 'Deep brown', '#8a5a3b'], ['skin_5', 'Rich deep brown', '#5e3a26']
  ].map(([id, name, color]) => ({ id, name, color })));

  GD.ITEMS = I;
  GD.itemById = {};
  I.forEach(i => { GD.itemById[i.id] = i; });
  GD.fits = (it, g) => !!it && (!it.g || it.g === g);

  GD.SLOTS = [
    ['top', 'Tops'], ['bottom', 'Bottoms'], ['shoes', 'Shoes'], ['hair', 'Hair'], ['hairColor', 'Hair color'],
    ['head', 'Hats & clips'], ['face', 'Glasses'], ['piercing', 'Piercings'], ['back', 'Back'],
    ['trail', 'Dash trail'], ['skin', 'Skin tone']
  ];
  /* what a new character can pick from before playing */
  GD.CREATE_SLOTS = ['skin', 'hair', 'hairColor', 'top', 'bottom', 'shoes', 'head', 'face', 'piercing'];

  const LOOKS = {
    f: { hair: 'braids', hairColor: 'hc_black', head: 'cap_pink', capBack: true, face: 'face_none', piercing: 'pc_hoops_stud', top: 'hoodie_lav', bottom: 'cargo_grey', shoes: 'sneaker_white', back: 'back_none', trail: 'trail_pink', skin: 'skin_2' },
    m: { hair: 'twists', hairColor: 'hc_black', head: 'head_none', capBack: false, face: 'face_none', piercing: 'pc_none', top: 'tee_white', bottom: 'joggers_black', shoes: 'sneaker_white', back: 'back_none', trail: 'trail_blue', skin: 'skin_3' }
  };
  GD.defaultLook = g => Object.assign({}, LOOKS[g === 'm' ? 'm' : 'f']);
  GD.DEFAULT_LOOK = LOOKS.f;

  GD.PORTAL_GOAL = 400;

  /* ---------- worlds ----------
     shape: the arena floor (circle, ellipse, hex, ring with a hole, rounded square)
     sky: CSS gradient stops; light: hemisphere sky/ground/intensity, sun colour/intensity/position, rim colour/intensity
     foes: [type, seconds before it can appear, weight]; hazards: start times in seconds (0 = from the start)
     elite: chance that a spawn is an elite once the round passes eliteFrom seconds
     goal: portal energy needed to fight the boss; beating the boss unlocks the next world */
  GD.WORLDS = [
    {
      id: 'meadow', name: 'Meadow Isle', sub: 'Sunny day · Round island', music: 'meadow', bossMusic: 'boss',
      boss: 'jelly', bossName: 'King Jelly', goal: 400, speed: 1, elite: 0,
      shape: { type: 'circle', r: 13 },
      sky: ['#5ec8ff', '#a7b8ff', '#ffc2e2'], fog: '#cfe3ff',
      light: { hemi: ['#ffffff', '#8a6fc0', 0.65], sun: ['#fff4ea', 0.85, [5, 10, 7]], rim: ['#ffb3e0', 0.45] },
      floor: ['#7ddc5a', '#69c94b'], bomb: 'bomb', spikes: '#e6e1f0',
      foes: [['bouncer', 0, 1], ['slimer', 15, 0.6], ['dasher', 30, 0.6]],
      hazards: { sweepers: 20, spikes: 45 },
      tip: 'Lure enemies into bombs and the spinning sweepers!'
    },
    {
      id: 'coral', name: 'Coral Cove', sub: 'Golden sunset · Oval beach', music: 'coral', bossMusic: 'boss_coral',
      boss: 'crab', bossName: 'Captain Clawdia', goal: 450, speed: 1.05, elite: 0.03, eliteFrom: 60,
      shape: { type: 'ellipse', rx: 17, rz: 10.5 },
      sky: ['#6a5acd', '#ff8fa3', '#ffc46b'], fog: '#ffb38a',
      light: { hemi: ['#ffd2a8', '#8a5a7a', 0.72], sun: ['#ffb070', 1.0, [-9, 6, 6]], rim: ['#ff7fb0', 0.6] },
      floor: ['#f6d58e', '#efc97c'], bomb: 'coconut', spikes: '#3b2a5a',
      foes: [['bouncer', 0, 1], ['spitter', 8, 0.7], ['bomber', 25, 0.55], ['dasher', 45, 0.4]],
      hazards: { waves: 18, spikes: 50 },
      tip: 'Spitters shoot slime. Make them hit their friends!'
    },
    {
      id: 'grotto', name: 'Glitter Grotto', sub: 'Glowing night · Hexagon cave', music: 'grotto', bossMusic: 'boss_grotto',
      boss: 'golem', bossName: 'Crystal Golem', goal: 500, speed: 1.1, elite: 0.06, eliteFrom: 25,
      shape: { type: 'hex', r: 12.5 },
      sky: ['#140b30', '#3b1f6b', '#6a2a7a'], fog: '#2a1650',
      light: { hemi: ['#a898ff', '#2a1650', 0.6], sun: ['#c9b8ff', 0.5, [4, 10, 6]], rim: ['#4fffe0', 0.7] },
      floor: ['#55438a', '#4a3a7c'], bomb: 'crystal', spikes: '#ff7ad9', glow: true,
      foes: [['bouncer', 0, 0.8], ['splitter', 5, 0.7], ['blinker', 20, 0.6], ['dasher', 35, 0.5], ['spitter', 50, 0.4]],
      hazards: { lasers: 12, spikes: 40 },
      tip: 'Laser gates switch on and off. Watch the flicker!'
    },
    {
      id: 'frost', name: 'Frosty Peaks', sub: 'Pink dawn · Ring around a frozen fountain', music: 'frost', bossMusic: 'boss_frost',
      boss: 'snowman', bossName: 'King Blizzo', goal: 550, speed: 1.15, elite: 0.09, eliteFrom: 20,
      shape: { type: 'ring', r: 14, hole: 4.2 },
      sky: ['#8fb8ff', '#ffc8e0', '#ffe6c8'], fog: '#f4e6f4',
      light: { hemi: ['#eef4ff', '#9a8ac0', 0.78], sun: ['#ffd0e0', 0.85, [7, 7, -5]], rim: ['#9ad8ff', 0.55] },
      floor: ['#f4f8ff', '#e4eefb'], bomb: 'icicle', spikes: '#bfe8ff',
      foes: [['bouncer', 0, 0.8], ['roller', 6, 0.7], ['buzzer', 15, 0.6], ['blinker', 30, 0.5], ['bomber', 45, 0.4]],
      hazards: { ice: 0, avalanche: 15 },
      tip: 'Ice is slippery! Snowballs crush anything in their way.'
    },
    {
      id: 'neon', name: 'Neon Rooftop', sub: 'Midnight party · Square dance floor', music: 'neon', bossMusic: 'boss_neon',
      boss: 'disco', bossName: 'Disco Duke', goal: 600, speed: 1.2, elite: 0.12, eliteFrom: 15,
      shape: { type: 'square', h: 12, c: 2.5 },
      sky: ['#0b0620', '#2a0f4f', '#6a1a6a'], fog: '#1a0b35',
      light: { hemi: ['#8a7aff', '#220a40', 0.55], sun: ['#c0a0ff', 0.5, [4, 10, 6]], rim: ['#ff3fd0', 0.85] },
      floor: ['#2c2250', '#251c46'], bomb: 'mirror', spikes: '#4ff0ff', glow: true,
      foes: [['bouncer', 0, 0.7], ['buzzer', 5, 0.7], ['bomber', 15, 0.5], ['splitter', 25, 0.5], ['spitter', 35, 0.5], ['dasher', 45, 0.5], ['roller', 60, 0.4]],
      hazards: { tiles: 8, pulses: 30 },
      tip: 'Floor tiles flash before they zap. Dash through speaker waves!'
    }
  ];
  GD.worldById = {};
  GD.WORLDS.forEach((w, i) => { w.index = i; GD.worldById[w.id] = w; });

  /* stat: a value from one round's result, or a running total (total: true). icon: ui/ach/<id>.webp */
  GD.CHALLENGES = [
    { id: 'surv60', name: 'Survive 60 seconds in one round', goal: 60, stat: 'time', energy: 30, coins: 30 },
    { id: 'gems40', name: 'Collect 40 gems in one round', goal: 40, stat: 'gems', energy: 30, coins: 30 },
    { id: 'trick5', name: 'Trick 5 enemies in one round', goal: 5, stat: 'tricks', energy: 40, coins: 40 },
    { id: 'combo10', name: 'Reach a 10x combo', goal: 10, stat: 'maxCombo', energy: 30, coins: 30 },
    { id: 'blast3', name: 'Use Glam Blast 3 times in one round', goal: 3, stat: 'specials', energy: 30, coins: 30 },
    { id: 'dash15', name: 'Pop 15 enemies with Dash in one round', goal: 15, stat: 'dashKills', energy: 30, coins: 40 },
    { id: 'nohit45', name: 'Go 45 seconds without getting hit', goal: 45, stat: 'noHit', energy: 30, coins: 40 },
    { id: 'bomb5', name: 'Blow up 5 enemies with bombs in one round', goal: 5, stat: 'bombKills', energy: 30, coins: 40 },
    { id: 'surv120', name: 'Survive 2 minutes in one round', goal: 120, stat: 'time', energy: 50, coins: 60 },
    { id: 'score5k', name: 'Score 5,000 points in one round', goal: 5000, stat: 'score', energy: 40, coins: 50 },
    { id: 'rounds10', name: 'Play 10 rounds', goal: 10, stat: 'rounds', energy: 20, coins: 40, total: true },
    { id: 'pops100', name: 'Pop 100 enemies in total', goal: 100, stat: 'totalPops', energy: 40, coins: 50, total: true },
    { id: 'gems500', name: 'Collect 500 gems in total', goal: 500, stat: 'totalGems', energy: 30, coins: 60, total: true },
    { id: 'coins1k', name: 'Earn 1,000 coins in total', goal: 1000, stat: 'totalCoins', energy: 20, coins: 80, total: true },
    { id: 'buy1', name: 'Buy your first item', goal: 1, stat: 'bought', energy: 10, coins: 30, total: true },
    { id: 'buy8', name: 'Own 8 shop items', goal: 8, stat: 'bought', energy: 20, coins: 120, total: true },
    { id: 'combo25', name: 'Reach a 25x combo', goal: 25, stat: 'maxCombo', energy: 30, coins: 80 },
    { id: 'score20k', name: 'Score 20,000 points in one round', goal: 20000, stat: 'score', energy: 30, coins: 100 },
    { id: 'surv180', name: 'Survive 3 minutes in one round', goal: 180, stat: 'time', energy: 30, coins: 100 },
    { id: 'boss', name: 'Beat King Jelly', goal: 1, stat: 'bossWins', energy: 10, coins: 150, total: true },
    { id: 'elite3', name: 'Pop 3 elites in one round', goal: 3, stat: 'elites', energy: 40, coins: 120 },
    { id: 'boss3', name: 'Beat the bosses of 3 worlds', goal: 3, stat: 'bossWins', energy: 10, coins: 300, total: true },
    { id: 'boss5', name: 'Beat every world boss', goal: 5, stat: 'bossWins', energy: 10, coins: 600, total: true }
  ];
})();
