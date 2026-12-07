/* Glam Dash: menus, HUD, controls, wardrobe/shop and progression */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const D = () => GD.Save.data;
  const sfx = n => GD.Audio.play(n);
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  const UI = GD.UI = {};
  let screen = 'home', wardFilter = 'all', wardSlot = null, preview = null, lastBoss = false;
  const SCREENS = ['home', 'hud', 'wardrobe', 'over', 'pause', 'chal'];

  function show(id) {
    SCREENS.forEach(s => { $(s).hidden = s !== id; });
    screen = id;
    if (id === 'home') renderHome();
    /* music: the menu theme everywhere outside a round, quieter while paused */
    if (id === 'home' || id === 'wardrobe' || id === 'chal') { GD.Audio.music('menu'); GD.Audio.duck(false); }
    else if (id === 'pause') GD.Audio.duck(true);
    else if (id === 'hud') GD.Audio.duck(false);
  }

  /* restart a one-shot CSS animation class */
  function kick(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  /* roll a number up to its new value */
  const counting = new WeakMap();
  function countTo(el, to, ms) {
    const from = parseInt(String(el.textContent).replace(/[^0-9]/g, ''), 10) || 0;
    cancelAnimationFrame(counting.get(el) || 0);
    if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = ms || 700;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) counting.set(el, requestAnimationFrame(tick)); else kick(el, 'bump');
    };
    counting.set(el, requestAnimationFrame(tick));
  }
  /* falling stars, hearts, gems and coins (the generated icons) for big moments */
  function confetti(n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = $('confetti'), pics = ['star', 'heart', 'gem', 'coin'];
    box.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const im = document.createElement('img');
      im.src = 'ui/' + pics[i % 4] + '.webp'; im.alt = '';
      im.style.left = (Math.random() * 100) + '%';
      im.style.width = (18 + Math.random() * 18) + 'px';
      im.style.setProperty('--d', (Math.random() * 0.9).toFixed(2) + 's');
      im.style.setProperty('--t', (1.8 + Math.random() * 1.4).toFixed(2) + 's');
      im.style.setProperty('--x', Math.round(Math.random() * 160 - 80) + 'px');
      im.style.setProperty('--r', Math.round(Math.random() * 900 - 450) + 'deg');
      box.appendChild(im);
    }
    clearTimeout(confetti.t); confetti.t = setTimeout(() => { box.innerHTML = ''; }, 4500);
  }

  let toastT = 0;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1900);
  }
  UI.toast = toast;

  /* ---------- home ---------- */
  function renderHome() {
    const d = D();
    countTo($('hCoins'), d.coins);
    countTo($('hBest'), d.best);
    $('soundTxt').textContent = d.muted ? 'Sound off' : d.musicOff ? 'Music off' : 'Sound on';
    const goal = GD.PORTAL_GOAL, e = Math.min(d.energy, goal);
    $('pFill').style.width = (e / goal * 100) + '%';
    const bb = $('bossBtn');
    if (d.bossBeaten) {
      $('pTitle').textContent = 'Meadow Isle cleared!';
      $('pTxt').textContent = 'A new world is coming in the next update.';
      bb.hidden = false; bb.querySelector('span').textContent = 'REMATCH';
    } else if (e >= goal) {
      $('pTitle').textContent = 'Portal charged!';
      $('pTxt').textContent = 'Beat King Jelly to open it.';
      bb.hidden = false; bb.querySelector('span').textContent = 'BOSS';
    } else {
      $('pTitle').textContent = 'Meadow Isle portal';
      $('pTxt').textContent = fmt(e) + ' / ' + goal + ' energy: play rounds and finish challenges';
      bb.hidden = true;
    }
  }

  function startGame(isBoss) {
    GD.Audio.init(); sfx('click');
    if (fsOK && coarse.matches && !isFs()) goFull(); /* phones that allow it: play full screen */
    lastBoss = !!isBoss;
    resetHud();
    show('hud');
    GD.Game.start(isBoss);
    GD.Audio.music(isBoss ? 'boss' : 'meadow'); /* each world has its own theme */
    const tip = $('tip');
    if (D().rounds === 0 && !isBoss) { tip.textContent = 'Drag on the left to move. DASH pops enemies!'; tip.hidden = false; setTimeout(() => { tip.hidden = true; }, 4500); }
  }

  /* ---------- HUD ---------- */
  let last = {};
  function resetHud() {
    last = {};
    $('hearts').innerHTML = [0, 1, 2, 3, 4].map(i => '<span class="hrt" style="--i:' + i + '"><img class="e" src="ui/heart.webp" alt=""><img class="f" src="ui/heart.webp" alt="Heart"></span>').join('');
    $('hearts').classList.remove('low');
    $('combo').hidden = true;
    $('banner').hidden = true;
    $('floats').innerHTML = '';
  }
  GD.Game.on('hud', s => {
    const hs = $('hearts').children;
    if (s.hearts !== last.hearts) {
      [...hs].forEach((h, i) => {
        const lost = i >= s.hearts;
        h.style.setProperty('--fill', lost ? 0 : 1);
        if (lost !== h.classList.contains('lost')) { h.classList.toggle('lost', lost); if (!lost && last.hearts !== undefined) kick(h, 'gain'); }
      });
      $('hearts').classList.toggle('low', s.hearts === 1);
      last.hearts = s.hearts; last.rg = -1;
    }
    /* the next empty heart fills up while she avoids getting hit */
    const rg = s.hearts < hs.length ? Math.round(s.regen * 40) / 40 : -1;
    if (rg !== last.rg) { if (s.hearts < hs.length) hs[s.hearts].style.setProperty('--fill', Math.max(0, rg)); last.rg = rg; }
    const sc = fmt(s.score); if (sc !== last.sc) { $('score').textContent = sc; last.sc = sc; }
    if (s.score - (last.scn || 0) >= 20) kick($('score'), 'bump');
    last.scn = s.score;
    const sec = Math.floor(s.time), tm = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    if (tm !== last.tm) { $('tm').textContent = tm; last.tm = tm; }
    const cmb = s.combo >= 2 ? s.combo : 0;
    if (cmb !== last.cmb) {
      const c = $('combo'); c.hidden = !cmb;
      if (cmb) { c.textContent = 'COMBO x' + cmb; if (cmb > (last.cmb || 0)) kick(c, 'bump'); }
      last.cmb = cmb;
    }
    const g = Math.round(s.glam * 100); if (g !== last.g) { $('glamFill').style.width = g + '%'; $('glamFill').parentElement.parentElement.classList.toggle('ready', g >= 100); $('specialBtn').classList.toggle('ready', g >= 100); last.g = g; }
    const cd = Math.round(s.dashCd * 50) / 50;
    if (cd !== last.cd) { $('dashBtn').style.setProperty('--cd', cd); if (cd === 0 && last.cd > 0) kick($('dashBtn'), 'ping'); last.cd = cd; }
    if (s.coins !== last.coins) { $('rCoins').textContent = s.coins; if (last.coins !== undefined) kick($('rCoins').parentElement, 'bump'); last.coins = s.coins; }
    if (s.isBoss !== last.isBoss) { $('bossbar').hidden = !s.isBoss; last.isBoss = s.isBoss; }
    if (s.isBoss) { const b = Math.round(s.bossHp * 100); if (b !== last.b) { $('bossFill').style.width = b + '%'; if (b < last.b) kick($('bossbar'), 'hit'); last.b = b; } }
  });
  GD.Game.on('float', (text, x, y, z, cls) => {
    const p = GD.Game.project(x, y, z); if (!p.vis) return;
    const box = $('floats'); if (box.children.length > 40) box.firstChild.remove();
    const el = document.createElement('div'); el.className = 'fl ' + (cls || 'score'); el.textContent = text;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; box.appendChild(el);
    setTimeout(() => el.remove(), 950);
  });
  let bannerT = 0;
  GD.Game.on('banner', text => {
    const b = $('banner'); $('bannerText').textContent = text; b.classList.remove('out'); b.hidden = true; void b.offsetWidth; b.hidden = false;
    clearTimeout(bannerT); bannerT = setTimeout(() => { b.classList.add('out'); bannerT = setTimeout(() => { b.hidden = true; }, 240); }, 1300);
  });
  GD.Game.on('hurt', () => { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* ignore */ } });

  /* ---------- controls ---------- */
  const joy = $('joy'), knob = $('knob'), JR = 52;
  let joyId = null, ox = 0, oy = 0;
  const kb = {};
  function setInput(x, y) { GD.Game.input.x = x; GD.Game.input.y = y; }
  function joyRest() { joy.style.left = ''; joy.style.top = ''; joy.style.bottom = ''; joy.classList.remove('on'); knob.style.transform = ''; }
  $('hud').addEventListener('pointerdown', e => {
    if (e.target.closest('button') || joyId !== null) return;
    if (e.clientX > innerWidth * 0.6) return;
    e.preventDefault();
    joyId = e.pointerId; ox = e.clientX; oy = e.clientY;
    joy.style.left = (ox - 65) + 'px'; joy.style.top = (oy - 65) + 'px'; joy.style.bottom = 'auto'; joy.classList.add('on');
    try { $('hud').setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  $('hud').addEventListener('pointermove', e => {
    if (e.pointerId !== joyId) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    if (d > JR) { dx *= JR / d; dy *= JR / d; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    setInput(dx / JR, -dy / JR);
  });
  const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; joyRest(); updKeys(); };
  $('hud').addEventListener('pointerup', joyEnd);
  $('hud').addEventListener('pointercancel', joyEnd);

  function actBtn(id, fn) {
    const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); fn(); });
    const up = () => b.classList.remove('down');
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('click', e => { if (e.detail === 0) fn(); });
  }
  actBtn('dashBtn', () => GD.Game.dash());
  actBtn('specialBtn', () => GD.Game.special());

  function updKeys() {
    if (joyId !== null) return;
    const x = (kb.KeyD || kb.ArrowRight ? 1 : 0) - (kb.KeyA || kb.ArrowLeft ? 1 : 0);
    const y = (kb.KeyW || kb.ArrowUp ? 1 : 0) - (kb.KeyS || kb.ArrowDown ? 1 : 0);
    setInput(x, y);
  }
  addEventListener('keydown', e => {
    kb[e.code] = true;
    if (screen === 'hud') {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) GD.Game.dash(); }
      if ((e.code === 'KeyE' || e.code === 'KeyK' || e.code === 'ShiftLeft') && !e.repeat) GD.Game.special();
      if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
    } else if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resumeGame();
    updKeys();
  });
  addEventListener('keyup', e => { kb[e.code] = false; updKeys(); });
  addEventListener('blur', () => { for (const k in kb) kb[k] = false; updKeys(); });

  function pauseGame() { if (GD.Game.pause()) { sfx('click'); joyId = null; joyRest(); setInput(0, 0); show('pause'); } }
  function resumeGame() { sfx('click'); show('hud'); GD.Game.resume(); }
  $('pauseBtn').addEventListener('click', pauseGame);
  $('resumeBtn').addEventListener('click', resumeGame);
  $('quitBtn').addEventListener('click', () => { sfx('click'); GD.Game.quit(); show('home'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'hud') pauseGame(); });
  /* phones held upright see the rotate screen; a round in progress pauses */
  const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
  const onTurn = () => { if (upright.matches && screen === 'hud') pauseGame(); };
  if (upright.addEventListener) upright.addEventListener('change', onTurn); else upright.addListener(onTurn);

  /* ---------- round end + progression ---------- */
  GD.Game.on('end', res => {
    const d = D();
    joyId = null; joyRest(); setInput(0, 0);
    const bonus = Math.floor(res.score / 150);
    let coins = res.coins + bonus, energy = res.boss ? 0 : Math.round(res.time * 0.5 + res.gems * 0.5 + res.kills);
    if (res.win && !d.bossBeaten) coins += 500;
    d.totalPops += res.kills; d.rounds++;
    for (const k of ['time', 'gems', 'tricks', 'maxCombo', 'specials', 'score']) d.bestStats[k] = Math.max(d.bestStats[k] || 0, res[k]);
    const stats = Object.assign({}, res, { totalPops: d.totalPops });
    const newly = [];
    for (const ch of GD.CHALLENGES) {
      if (!d.done[ch.id] && stats[ch.stat] >= ch.goal) { d.done[ch.id] = true; energy += ch.energy; coins += ch.coins; newly.push(ch); }
    }
    const newBest = res.score > d.best;
    if (newBest) d.best = res.score;
    d.coins += coins; d.totalCoins += coins;
    const before = d.energy;
    d.energy = Math.min(GD.PORTAL_GOAL, d.energy + energy);
    const charged = before < GD.PORTAL_GOAL && d.energy >= GD.PORTAL_GOAL;
    if (res.win) d.bossBeaten = true;
    GD.Save.save();

    $('overTitle').textContent = res.win ? 'VICTORY!' : res.boss ? 'SO CLOSE!' : newBest ? 'NEW BEST!' : 'ROUND OVER';
    const st = [['Score', fmt(res.score), true], ['Time', Math.floor(res.time / 60) + ':' + String(res.time % 60).padStart(2, '0')], ['Gems', res.gems],
      ['Pops', res.kills], ['Tricks', res.tricks], ['Best combo', 'x' + res.maxCombo]];
    $('stats').innerHTML = st.map(([l, v, big], i) => '<div class="stat' + (big ? ' big' : '') + '" style="--i:' + i + '"><b>' + v + '</b><span>' + l + '</span></div>').join('');
    $('earn').innerHTML = '<div><img src="ui/coin.webp" alt="">+<span id="earnC">0</span></div>' + (energy ? '<div><img src="ui/portal.webp" alt="">+' + energy + ' energy</div>' : '');
    $('newCh').innerHTML = newly.map(c => '<div class="nch"><img src="ui/star.webp" alt="">Challenge done: ' + c.name + '</div>').join('') +
      (charged ? '<div class="nch"><img src="ui/portal.webp" alt="">The portal is charged! Fight the boss from the home screen.</div>' : '') +
      (res.win ? '<div class="nch"><img src="ui/crown.webp" alt="">You beat King Jelly! Meadow Isle is cleared.</div>' : '');
    $('againBtn').querySelector('span').textContent = res.boss ? 'TRY AGAIN' : 'PLAY AGAIN';
    if (res.win) $('againBtn').querySelector('span').textContent = 'REMATCH';
    const party = res.win || newBest || newly.length || charged;
    setTimeout(() => {
      show('over');
      setTimeout(() => countTo($('earnC'), coins, 900), 500);
      if (party) { confetti(res.win ? 60 : 36); setTimeout(() => sfx(res.win ? 'buy' : 'ready'), 450); }
      setTimeout(() => { if (screen === 'over') GD.Audio.music('menu'); }, 1600);
    }, 150);
  });
  $('againBtn').addEventListener('click', () => startGame(lastBoss));
  $('homeBtn').addEventListener('click', () => { sfx('click'); GD.Game.quit(); show('home'); });

  /* ---------- wardrobe and shop ----------
     step 1: pick a category; step 2: tap an item. Owned items are put on straight away;
     anything else is tried on first, and the buy bar asks before spending coins. */
  const HEAD_SLOTS = { hair: 1, hairColor: 1, head: 1, face: 1, piercing: 1 };
  const slotName = s => (GD.SLOTS.find(x => x[0] === s) || [s, s])[1];
  const toBuy = s => GD.ITEMS.filter(i => i.slot === s && i.price && !GD.Save.owns(i.id));
  const itemsFor = s => GD.ITEMS.filter(i => i.slot === s && (wardFilter === 'all' || (i.price && !GD.Save.owns(i.id))));
  const lookNow = () => (preview ? Object.assign({}, D().look, { [GD.itemById[preview].slot]: preview }) : D().look);
  function swatch(it) {
    const look = lookNow();
    if (it.kind === 'none') return '<span class="sw none"></span>';
    let bg = it.color || '#ccc';
    if (it.slot === 'trail') bg = 'linear-gradient(135deg,' + it.colors.join(',') + ')';
    else if (it.slot === 'hair') bg = GD.itemById[look.hairColor].color;
    else if (it.slot === 'shoes') bg = 'linear-gradient(180deg,' + it.color + ' 60%,' + it.sole + ' 60%)';
    else if (it.slot === 'piercing' || it.kind === 'crown') bg = 'radial-gradient(circle at 35% 30%,#fff6c8,#f5c542 55%,#b8860b)';
    return '<span class="sw" style="background:' + bg + '"></span>';
  }
  function setPreview(id) { preview = id; GD.Game.setLook(lookNow()); }
  function renderWard(animate) {
    const d = D(), body = $('wbody');
    [...$('wfilter').children].forEach(b => b.classList.toggle('on', b.dataset.f === wardFilter));
    $('wBack').hidden = !wardSlot;
    $('wTitle').textContent = wardSlot ? slotName(wardSlot) : wardFilter === 'new' ? 'Shop' : 'Wardrobe';
    if (!wardSlot) {
      const slots = GD.SLOTS.filter(([sl]) => itemsFor(sl).length);
      body.className = 'wbody cats' + (animate ? ' anim' : '');
      body.innerHTML = slots.length ? slots.map(([sl, n], i) => {
        const cur = GD.itemById[d.look[sl]], fresh = toBuy(sl).length;
        return '<button type="button" class="cat" data-s="' + sl + '" style="--i:' + i + '"><img src="ui/c_' + sl + '.webp" alt="">' +
          '<span class="nm">' + n + '</span><span class="cur">' + (wardFilter === 'new' ? fresh + ' to buy' : cur.name) + '</span>' +
          (fresh && wardFilter === 'all' ? '<span class="badge">' + fresh + '</span>' : '') + '</button>';
      }).join('') : '<p class="empty">You own everything in the shop. Amazing!</p>';
    } else {
      const look = lookNow();
      body.className = 'wbody items' + (animate ? ' anim' : '');
      body.innerHTML = itemsFor(wardSlot).map((it, i) => {
        const owned = GD.Save.owns(it.id), on = look[it.slot] === it.id, trying = preview === it.id;
        const tag = owned ? (on ? '<span class="tag on">Wearing</span>' : '<span class="tag">Owned</span>')
          : '<span class="price' + (d.coins < it.price ? ' short' : '') + '"><img src="ui/coin.webp" alt="">' + it.price + '</span>';
        return '<button type="button" class="card' + (on ? ' on' : '') + (trying ? ' try' : '') + (owned ? '' : ' shopitem') + '" data-id="' + it.id + '" style="--i:' + Math.min(i, 14) + '">' +
          (owned ? '' : '<img class="lk" src="ui/lock.webp" alt="Not owned yet">') + swatch(it) + '<span class="nm">' + it.name + '</span>' + tag +
          (on && owned ? '<img class="eq" src="ui/check.webp" alt="">' : '') + '</button>';
      }).join('') || '<p class="empty">Nothing here yet.</p>';
    }
    const head = GD.itemById[lookNow().head];
    const cb = $('capBtn'); cb.hidden = !(wardSlot === 'head' && head && head.kind === 'cap');
    cb.textContent = d.look.capBack ? 'Cap: backwards' : 'Cap: forward';
    const bar = $('wbuy');
    if (preview) {
      const it = GD.itemById[preview], short = it.price - d.coins;
      if (bar.hidden) { bar.hidden = false; }
      $('bSw').innerHTML = swatch(it);
      $('bName').textContent = it.name;
      $('bNote').textContent = short > 0 ? 'You need ' + fmt(short) + ' more coins' : 'Trying it on. Like it?';
      $('bPrice').textContent = fmt(it.price);
      $('bBuy').classList.toggle('off', short > 0);
    } else bar.hidden = true;
    countTo($('wCoins'), d.coins, 500);
  }
  function openWard(m) {
    GD.Audio.init(); sfx('click');
    wardFilter = m === 'shop' ? 'new' : 'all'; wardSlot = null; preview = null;
    show('wardrobe'); GD.Game.setView('wardrobe'); renderWard(true);
  }
  function closeCategory() { preview = null; wardSlot = null; GD.Game.setLook(D().look); GD.Game.setFocus('body', 0); }
  $('wbody').addEventListener('click', e => {
    const cat = e.target.closest('button.cat');
    if (cat) {
      sfx('click'); wardSlot = cat.dataset.s; preview = null;
      GD.Game.setFocus(HEAD_SLOTS[wardSlot] ? 'head' : 'body', wardSlot === 'back' ? Math.PI : 0);
      renderWard(true); return;
    }
    const b = e.target.closest('button.card'); if (!b) return;
    const d = D(), it = GD.itemById[b.dataset.id]; if (!it) return;
    if (GD.Save.owns(it.id)) {
      sfx('click'); preview = null; d.look[it.slot] = it.id; GD.Save.save(); GD.Game.setLook(d.look);
    } else {
      if (preview === it.id) return;
      sfx('whoosh'); setPreview(it.id);
    }
    renderWard();
  });
  $('wBack').addEventListener('click', () => { sfx('click'); closeCategory(); renderWard(true); });
  $('wfilter').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.f === wardFilter) return;
    sfx('click'); wardFilter = b.dataset.f; preview = null; GD.Game.setLook(D().look);
    if (wardSlot && !itemsFor(wardSlot).length) closeCategory();
    renderWard(true);
  });
  $('bBuy').addEventListener('click', () => {
    const d = D(), it = preview && GD.itemById[preview]; if (!it) return;
    if (d.coins < it.price) { sfx('nope'); kick($('wbuy'), 'no'); toast('Play a few more rounds to earn ' + fmt(it.price - d.coins) + ' more coins'); return; }
    d.coins -= it.price; d.owned.push(it.id); d.look[it.slot] = it.id; preview = null;
    GD.Save.save(); GD.Game.setLook(d.look); sfx('buy'); confetti(28); toast(it.name + ' is yours!');
    if (wardFilter === 'new' && !itemsFor(wardSlot).length) closeCategory();
    renderWard();
  });
  $('bCancel').addEventListener('click', () => { sfx('click'); preview = null; GD.Game.setLook(D().look); renderWard(); });
  $('capBtn').addEventListener('click', () => { const d = D(); d.look.capBack = !d.look.capBack; GD.Save.save(); GD.Game.setLook(lookNow()); sfx('click'); renderWard(); });
  $('wDone').addEventListener('click', () => { sfx('click'); preview = null; GD.Game.setLook(D().look); GD.Game.setView('menu'); show('home'); });

  /* drag to spin her on the menu and wardrobe */
  let dragId = null, dragX = 0;
  const cv = $('gl');
  cv.addEventListener('pointerdown', e => { if (screen !== 'home' && screen !== 'wardrobe') return; dragId = e.pointerId; dragX = e.clientX; });
  addEventListener('pointermove', e => { if (e.pointerId !== dragId) return; GD.Game.rotateChar((e.clientX - dragX) * 0.012); dragX = e.clientX; });
  addEventListener('pointerup', e => { if (e.pointerId === dragId) dragId = null; });

  /* ---------- challenges ---------- */
  function renderChal() {
    const d = D();
    $('chList').innerHTML = GD.CHALLENGES.map((c, i) => {
      const done = !!d.done[c.id];
      const v = c.total ? (d[c.stat] || 0) : (d.bestStats[c.stat] || 0);
      const pct = Math.min(100, Math.round(v / c.goal * 100));
      return '<div class="ch' + (done ? '' : ' todo') + '" style="--i:' + i + '"><img src="ui/star.webp" alt=""><div class="cb"><span class="cn">' + c.name + '</span>' +
        '<span class="cr">+' + c.energy + ' energy · +' + c.coins + ' coins</span>' + (done ? '' : '<div class="bar"><i style="width:' + pct + '%"></i></div>') +
        '</div>' + (done ? '<span class="done">Done!</span>' : '') + '</div>';
    }).join('');
  }
  $('chalBtn').addEventListener('click', () => { GD.Audio.init(); sfx('click'); renderChal(); show('chal'); });
  $('chClose').addEventListener('click', () => { sfx('click'); show('home'); });

  /* ---------- full screen (Android, tablets, desktop; iPhone Safari does not allow it) ---------- */
  const coarse = matchMedia('(pointer: coarse)');
  const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const standalone = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function goFull() {
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      const pr = req.call(el, { navigationUI: 'hide' });
      const lock = () => { const o = window.screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); };
      if (pr && pr.then) pr.then(lock).catch(() => {}); else lock();
    } catch (e) { /* not allowed here */ }
  }
  $('fsBtn').hidden = !fsOK || standalone;
  $('fsBtn').addEventListener('click', () => {
    sfx('click');
    if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else goFull();
  });

  /* ---------- home buttons ---------- */
  $('playBtn').addEventListener('click', () => startGame(false));
  $('bossBtn').addEventListener('click', () => startGame(true));
  $('wardBtn').addEventListener('click', () => openWard('closet'));
  $('shopBtn').addEventListener('click', () => openWard('shop'));
  $('soundBtn').addEventListener('click', () => {
    const d = D();
    if (d.muted) { d.muted = false; d.musicOff = false; } else if (d.musicOff) { d.muted = true; d.musicOff = false; } else d.musicOff = true;
    GD.Save.save(); GD.Audio.init(); GD.Audio.settings(); renderHome(); sfx('click');
    toast(d.muted ? 'All sound off' : d.musicOff ? 'Music off, effects on' : 'Music and effects on');
  });

  UI.init = function () {
    show('home');
    GD.Game.setView('menu');
  };
  UI.show = show;
})();
