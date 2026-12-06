/* Glam Dash: items, challenges and tuning data */
window.GD = window.GD || {};
(function () {
  const I = [];
  const add = (slot, arr) => arr.forEach(a => I.push(Object.assign({ slot, price: 0 }, a)));

  add('hair', [
    { id: 'braids', name: 'Long braids', kind: 'braids' },
    { id: 'straight', name: 'Straight long', kind: 'straight' },
    { id: 'pony', name: 'Braided ponytail', kind: 'pony', price: 250 }
  ]);
  add('hairColor', [
    ['hc_black', 'Black', '#1b1420'], ['hc_burgundy', 'Burgundy', '#6b1f2e'], ['hc_blonde', 'Blonde', '#f2c94c'],
    ['hc_green', 'Green', '#2fd17a'], ['hc_red', 'Red', '#e8333f'], ['hc_pink', 'Pink', '#ff6fb5'],
    ['hc_blue', 'Blue', '#3b82f6'], ['hc_purple', 'Purple', '#9b5cf6']
  ].map(([id, name, color]) => ({ id, name, color })));
  add('head', [
    { id: 'head_none', name: 'Nothing', kind: 'none' },
    { id: 'cap_pink', name: 'Pink cap', kind: 'cap', color: '#ff5fa8' },
    { id: 'bow_pink', name: 'Hair bow', kind: 'bow', color: '#ff4fa3' },
    { id: 'butterflies', name: 'Butterfly clips', kind: 'butterfly', color: '#b79cff' },
    { id: 'cap_black', name: 'Black cap', kind: 'cap', color: '#26222e', price: 100 },
    { id: 'cap_lilac', name: 'Lilac cap', kind: 'cap', color: '#b79cff', price: 100 },
    { id: 'beanie_lilac', name: 'Lilac beanie', kind: 'beanie', color: '#c9a7ff', price: 150 },
    { id: 'cat_ears', name: 'Cat ears', kind: 'ears', color: '#2a2633', price: 300 },
    { id: 'crown', name: 'Gold crown', kind: 'crown', color: '#f5c542', price: 600 }
  ]);
  add('face', [
    { id: 'face_none', name: 'No glasses', kind: 'none' },
    { id: 'shades', name: 'Sleek shades', kind: 'shades', color: '#15121c' },
    { id: 'tint_pink', name: 'Pink tints', kind: 'tint', color: '#ff6fb5' },
    { id: 'heart_pink', name: 'Heart glasses', kind: 'heart', color: '#ff4fa3' },
    { id: 'tint_blue', name: 'Blue tints', kind: 'tint', color: '#5bc8ff', price: 120 },
    { id: 'star_gold', name: 'Star glasses', kind: 'star', color: '#ffd23f', price: 250 }
  ]);
  add('piercing', [
    { id: 'pc_none', name: 'None', kind: 'none' },
    { id: 'pc_hoops_stud', name: 'Hoops + nose stud', kind: 'hoops_stud', color: '#f5c542' },
    { id: 'pc_hoops', name: 'Gold hoops', kind: 'hoops', color: '#f5c542' },
    { id: 'pc_studs', name: 'Studs', kind: 'studs', color: '#f5c542' },
    { id: 'pc_septum', name: 'Hoops + septum', kind: 'septum', color: '#f5c542', price: 100 },
    { id: 'pc_stack', name: 'Stacked earrings', kind: 'stack', color: '#f5c542', price: 150 }
  ]);
  add('top', [
    { id: 'hoodie_lav', name: 'Lavender hoodie', kind: 'hoodie', color: '#b79cff' },
    { id: 'oversize_white', name: 'Oversized tee', kind: 'oversized', color: '#f4f1f8' },
    { id: 'tee_pink', name: 'Pink tee', kind: 'tee', color: '#ffb3d1' },
    { id: 'baby_blue', name: 'Baby tee', kind: 'baby', color: '#9fe3ff' },
    { id: 'blazer_black', name: 'Black blazer', kind: 'blazer', color: '#2b2440' },
    { id: 'hoodie_black', name: 'Black hoodie', kind: 'hoodie', color: '#2a2633', price: 150 },
    { id: 'hoodie_mint', name: 'Mint hoodie', kind: 'hoodie', color: '#7fe3c0', price: 150 },
    { id: 'oversize_black', name: 'Black oversized tee', kind: 'oversized', color: '#26222e', price: 150 },
    { id: 'baby_pink', name: 'Pink baby tee', kind: 'baby', color: '#ff9ccc', price: 120 },
    { id: 'blazer_pink', name: 'Pink blazer', kind: 'blazer', color: '#ff6fb5', price: 250 }
  ]);
  add('bottom', [
    { id: 'cargo_grey', name: 'Grey cargos', kind: 'cargo', color: '#6b7280' },
    { id: 'flares_blue', name: 'Flared jeans', kind: 'flares', color: '#5b8fd6' },
    { id: 'pleats_lilac', name: 'Pleated skirt', kind: 'pleats', color: '#c9a7ff' },
    { id: 'mini_black', name: 'Black mini skirt', kind: 'mini', color: '#2b2440' },
    { id: 'cargo_beige', name: 'Beige cargos', kind: 'cargo', color: '#cdb48f', price: 120 },
    { id: 'flares_pink', name: 'Pink flares', kind: 'flares', color: '#ff8cc6', price: 150 },
    { id: 'pleats_black', name: 'Black pleated skirt', kind: 'pleats', color: '#2a2633', price: 150 }
  ]);
  add('shoes', [
    { id: 'sneaker_white', name: 'Chunky sneakers', kind: 'sneaker', color: '#ffffff', sole: '#b79cff' },
    { id: 'platform_pink', name: 'Pink platforms', kind: 'platform', color: '#ff6fb5', sole: '#ffffff' },
    { id: 'boot_black', name: 'Black boots', kind: 'boot', color: '#1c1726', sole: '#111018' },
    { id: 'sneaker_black', name: 'Black sneakers', kind: 'sneaker', color: '#2a2633', sole: '#ff5fa8', price: 120 },
    { id: 'platform_white', name: 'White platforms', kind: 'platform', color: '#ffffff', sole: '#ff8cc6', price: 120 },
    { id: 'boot_white', name: 'White boots', kind: 'boot', color: '#f5f5f5', sole: '#d0c8e0', price: 180 }
  ]);
  add('back', [
    { id: 'back_none', name: 'Nothing', kind: 'none' },
    { id: 'backpack', name: 'Mini backpack', kind: 'backpack', color: '#ff6fb5', price: 200 },
    { id: 'wings_butterfly', name: 'Butterfly wings', kind: 'bwings', color: '#ff8cc6', price: 450 },
    { id: 'wings_angel', name: 'Angel wings', kind: 'wings', color: '#ffffff', price: 500 }
  ]);
  add('trail', [
    { id: 'trail_pink', name: 'Pink sparkle', colors: ['#ff4fa3', '#ffd1ea', '#ffffff'] },
    { id: 'trail_gold', name: 'Gold glitter', colors: ['#ffd23f', '#fff3b0', '#ffb800'], price: 200 },
    { id: 'trail_hearts', name: 'Love hearts', colors: ['#ff2e63', '#ff9ab8', '#ffffff'], price: 350 },
    { id: 'trail_rainbow', name: 'Rainbow', colors: ['#ff4f5e', '#ffb84f', '#ffe94f', '#4fe39a', '#4fb2ff', '#b56bff'], price: 400 }
  ]);
  add('skin', [
    ['skin_1', 'Light brown', '#d9a37a'], ['skin_2', 'Light-medium brown', '#c48a5f'],
    ['skin_3', 'Medium brown', '#a8714a'], ['skin_4', 'Deep brown', '#8a5a3b']
  ].map(([id, name, color]) => ({ id, name, color })));

  GD.ITEMS = I;
  GD.itemById = {};
  I.forEach(i => { GD.itemById[i.id] = i; });

  GD.SLOTS = [
    ['top', 'Tops'], ['bottom', 'Bottoms'], ['shoes', 'Shoes'], ['hair', 'Hair'], ['hairColor', 'Hair color'],
    ['head', 'Hats & clips'], ['face', 'Glasses'], ['piercing', 'Piercings'], ['back', 'Back'],
    ['trail', 'Dash trail'], ['skin', 'Skin tone']
  ];

  GD.DEFAULT_LOOK = {
    hair: 'braids', hairColor: 'hc_black', head: 'cap_pink', capBack: true, face: 'face_none',
    piercing: 'pc_hoops_stud', top: 'hoodie_lav', bottom: 'cargo_grey', shoes: 'sneaker_white',
    back: 'back_none', trail: 'trail_pink', skin: 'skin_2'
  };

  GD.PORTAL_GOAL = 400;

  /* stat: a value from one round's result, or a running total (total: true) */
  GD.CHALLENGES = [
    { id: 'surv60', name: 'Survive 60 seconds in one round', goal: 60, stat: 'time', energy: 60, coins: 30 },
    { id: 'gems40', name: 'Collect 40 gems in one round', goal: 40, stat: 'gems', energy: 60, coins: 30 },
    { id: 'trick5', name: 'Trick 5 enemies in one round', goal: 5, stat: 'tricks', energy: 80, coins: 40 },
    { id: 'combo10', name: 'Reach a 10x combo', goal: 10, stat: 'maxCombo', energy: 60, coins: 30 },
    { id: 'blast3', name: 'Use Glam Blast 3 times in one round', goal: 3, stat: 'specials', energy: 60, coins: 30 },
    { id: 'surv120', name: 'Survive 2 minutes in one round', goal: 120, stat: 'time', energy: 100, coins: 60 },
    { id: 'score5k', name: 'Score 5,000 points in one round', goal: 5000, stat: 'score', energy: 80, coins: 50 },
    { id: 'pops100', name: 'Pop 100 enemies in total', goal: 100, stat: 'totalPops', energy: 80, coins: 50, total: true }
  ];
})();
