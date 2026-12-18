/* Glam Dash: opening, saves, character creation, menus, HUD, controls, wardrobe, shop and challenges */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const D = () => GD.Save.data;
  const sfx = n => GD.Audio.play(n);
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const UI = GD.UI = {};
  let screen = '', lastBoss = false;
  const SCREENS = ['intro', 'title', 'saves', 'create', 'home', 'hud', 'wardrobe', 'chal', 'worlds', 'settings', 'over', 'pause'];
  const MENU_MUSIC = { title: 1, saves: 1, create: 1, home: 1, wardrobe: 1, chal: 1, worlds: 1, settings: 1 };
  const W = () => GD.worldById[D().world] || GD.WORLDS[0];
  const cleared = d => GD.WORLDS.filter(w => d.worlds && d.worlds[w.id] && d.worlds[w.id].beaten).length;

  function show(id) {
    SCREENS.forEach(s => { $(s).hidden = s !== id; });
    screen = id;
    if (id === 'home') renderHome();
    if (MENU_MUSIC[id]) { GD.Audio.music('menu'); GD.Audio.duck(false); }
    else if (id === 'pause') GD.Audio.duck(true);
    else if (id === 'hud') GD.Audio.duck(false);
    requestAnimationFrame(fitPanel);
  }
  /* a soft flash of colour hides the camera jumping between the arena and the dressing room */
  function veil(fn) {
    const v = $('veil'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
    setTimeout(fn, 160);
  }
  /* tell the 3D camera how much of the screen the right-hand page covers */
  function fitPanel() {
    const sec = $(screen), sh = sec && sec.querySelector('.sheet');
    GD.Game.setPanel(sh && innerWidth > innerHeight ? sh.getBoundingClientRect().width / innerWidth : 0);
  }
  addEventListener('resize', () => requestAnimationFrame(fitPanel));

  /* restart a one-shot CSS animation class */
  function kick(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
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
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2100);
  }
  UI.toast = toast;
  /* a generated icon, with the star as a stand-in if the picture is missing */
  const icon = (src, cls) => '<img class="' + (cls || '') + '" src="' + src + '" alt="" onerror="this.onerror=null;this.src=\'ui/star.webp\'">';
  /* a 3D picture of an item: the image arrives a moment later */
  function thumbHTML(slot, it, look, g) {
    if (it && it.kind === 'none') return '<span class="th none"></span>';
    const id = 't' + Math.random().toString(36).slice(2, 9);
    GD.Game.thumb(slot, it, look, g).then(url => { const el = document.getElementById(id); if (el && url) { el.style.backgroundImage = 'url(' + url + ')'; el.classList.add('in'); } });
    return '<span class="th" id="' + id + '"></span>';
  }
  function confirmBox(title, text, yes, onYes) {
    $('cfTitle').textContent = title; $('cfText').textContent = text; $('cfYes').querySelector('span').textContent = yes;
    $('confirm').hidden = false;
    $('cfYes').onclick = () => { $('confirm').hidden = true; onYes(); };
    $('cfNo').onclick = () => { sfx('click'); $('confirm').hidden = true; };
  }

  /* ---------- opening: the Rembe Interactive opener, then the title ----------
     The first tap unlocks sound (phones need one) and starts the studio theme; a later tap skips ahead. */
  let introOn = false, introDone = false, introT = 0;
  function playIntro() {
    if (introOn) return; introOn = true;
    GD.Audio.init(); GD.Audio.play('rembe');
    $('introTap').hidden = true;
    $('intro').classList.add('go');
    introT = setTimeout(endIntro, 5750);
  }
  function endIntro() {
    if (introDone) return; introDone = true; clearTimeout(introT);
    $('intro').classList.add('out');
    setTimeout(() => { $('intro').classList.remove('out', 'go'); toTitle(); }, 600);
  }
  /* one handler for the whole screen: the first tap starts the opener, a tap after that skips it */
  $('intro').addEventListener('click', () => { if (!introOn) playIntro(); else endIntro(); });

  function toTitle() {
    GD.Game.quit(); GD.Game.setLook(D().look, D().gender); GD.Game.setView('title');
    GD.Audio.fadeOut('rembe', 1.6);
    show('title');
  }
  $('title').addEventListener('click', () => {
    if ($('title').classList.contains('leaving')) return;
    GD.Audio.init(); sfx('click');
    $('title').classList.add('leaving');
    setTimeout(() => { $('title').classList.remove('leaving'); GD.Save.has() ? openSaves() : openCreate(); }, 260);
  });

  /* ---------- saves ---------- */
  function ago(ts) {
    const m = Math.round((Date.now() - ts) / 60000);
    if (m < 2) return 'just now'; if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    const d = Math.round(h / 24); return d + (d === 1 ? ' day ago' : ' days ago');
  }
  function renderSaves() {
    const L = GD.Save.list;
    $('slotList').innerHTML = L.map((d, i) =>
      '<div class="slot" style="--i:' + i + '" data-id="' + d.id + '">' +
        '<button type="button" class="slotpick" data-id="' + d.id + '">' + thumbHTML('portrait', null, d.look, d.gender) +
          '<span class="snm">' + icon(d.gender === 'm' ? 'ui/boy.webp' : 'ui/girl.webp', 'sg') + esc(d.name) + '</span>' +
          '<span class="sst">' + icon('ui/coin.webp') + fmt(d.coins) + '<i></i>' + icon('ui/trophy.webp') + fmt(d.best) + '</span>' +
          '<span class="sago">' + (cleared(d) ? cleared(d) + (cleared(d) === 1 ? ' world' : ' worlds') + ' cleared · ' : '') + 'played ' + ago(d.updated) + '</span>' +
          '<span class="splay gt">PLAY</span></button>' +
        '<button type="button" class="sdel" data-id="' + d.id + '" aria-label="Delete ' + esc(d.name) + '">' + icon('ui/trash.webp') + '</button>' +
      '</div>').join('') +
      (GD.Save.full() ? '' : '<button type="button" class="slot newslot" id="newSlot" style="--i:' + L.length + '">' + icon('ui/plus.webp', 'plus') + '<span class="snm">New game</span><span class="sago">' + (GD.Save.MAX - L.length) + ' of ' + GD.Save.MAX + ' slots free</span></button>');
    $('svNote').textContent = GD.Save.full() ? 'All five slots are used. Delete one to start a new game.' : '';
  }
  function openSaves() { GD.Game.setView('title'); renderSaves(); show('saves'); }
  $('slotList').addEventListener('click', e => {
    const del = e.target.closest('.sdel'), pick = e.target.closest('.slotpick'), nw = e.target.closest('#newSlot');
    if (del) {
      const d = GD.Save.list.find(x => x.id === del.dataset.id); if (!d) return;
      sfx('nope');
      confirmBox('Delete ' + d.name + '?', 'Their coins, clothes and progress will be gone for good.', 'DELETE', () => {
        GD.Save.remove(d.id); sfx('boom'); renderSaves(); toast(d.name + ' was deleted');
        GD.Game.setLook(D().look, D().gender);
      });
    } else if (pick) {
      sfx('click'); GD.Save.pick(pick.dataset.id); GD.Audio.settings(); enterHome();
    } else if (nw) { sfx('click'); openCreate(); }
  });
  $('svBack').addEventListener('click', () => { sfx('click'); show('title'); });
  function enterHome() {
    veil(() => { GD.Game.quit(); GD.Game.setLook(D().look, D().gender); GD.Game.setWorld(D().world); GD.Game.setView('menu'); show('home'); });
  }

  /* ---------- create a character ---------- */
  const NAMES = { f: ['Nia', 'Zuri', 'Amara', 'Kiki', 'Imani', 'Jada', 'Ayo', 'Lulu', 'Nala', 'Dani'], m: ['Kofi', 'Jay', 'Malik', 'Theo', 'Zion', 'Kai', 'Andre', 'Leo', 'Omar', 'Nico'] };
  const cr = { step: 0, g: 'f', name: '', look: null, slot: 'skin' };
  function openCreate() {
    if (GD.Save.full()) { toast('All five slots are used. Delete one first.'); openSaves(); return; }
    cr.step = 0; cr.g = 'f'; cr.name = ''; cr.look = GD.defaultLook('f'); cr.slot = 'skin';
    veil(() => { GD.Game.setLook(cr.look, cr.g); GD.Game.setView('room'); show('create'); renderCreate(true); });
  }
  function renderCreate(anim) {
    const body = $('crBody'), steps = ['Who are you?', 'What is your name?', 'Pick your style'];
    $('crTitle').textContent = steps[cr.step];
    [...$('crDots').children].forEach((d, i) => d.classList.toggle('on', i <= cr.step));
    $('crNext').querySelector('span').textContent = cr.step === 2 ? "LET'S GO!" : 'NEXT';
    body.className = 'sbody s' + cr.step + (anim ? ' anim' : '');
    if (cr.step === 0) {
      body.innerHTML = ['f', 'm'].map((g, i) => '<button type="button" class="gpick' + (cr.g === g ? ' on' : '') + '" data-g="' + g + '" style="--i:' + i + '">' +
        icon(g === 'm' ? 'ui/boy.webp' : 'ui/girl.webp', 'gi') + '<b>' + (g === 'm' ? 'Boy' : 'Girl') + '</b></button>').join('');
      GD.Game.setFocus('body', 0);
    } else if (cr.step === 1) {
      body.innerHTML = '<label class="namebox"><span class="small">Your name shows on your save</span>' +
        '<span class="nrow"><input id="crName" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Type a name" value="' + esc(cr.name) + '">' +
        '<button type="button" id="crDice" class="dice" aria-label="Random name">' + icon('ui/dice.webp') + '</button></span></label>';
      $('crName').addEventListener('input', e => { cr.name = e.target.value; });
      $('crName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); nextCreate(); } });
      $('crDice').addEventListener('click', () => { sfx('pop'); cr.name = NAMES[cr.g][Math.floor(Math.random() * NAMES[cr.g].length)]; $('crName').value = cr.name; });
      GD.Game.setFocus('head', 0);
    } else {
      const slots = GD.CREATE_SLOTS;
      body.innerHTML = '<div class="split"><div class="rail' + (anim ? ' anim' : '') + '" id="crRail">' + slots.map((s, i) => railBtn(s, s === cr.slot, i)).join('') + '</div><div class="grid" id="crGrid"></div></div>';
      renderCreateGrid(anim);
    }
  }
  function renderCreateGrid(anim) {
    const grid = $('crGrid'); if (!grid) return;
    const items = GD.ITEMS.filter(i => i.slot === cr.slot && !i.price && GD.fits(i, cr.g));
    grid.className = 'grid' + (anim ? ' anim' : '');
    grid.innerHTML = items.map((it, i) => card(it, { on: cr.look[it.slot] === it.id, look: Object.assign({}, cr.look, { [it.slot]: it.id }), g: cr.g, i })).join('');
    [...$('crRail').children].forEach(b => b.classList.toggle('on', b.dataset.s === cr.slot));
    camFor(cr.slot);
  }
  $('crBody').addEventListener('click', e => {
    const gp = e.target.closest('.gpick');
    if (gp) {
      if (cr.g === gp.dataset.g) return;
      sfx('whoosh'); cr.g = gp.dataset.g; cr.look = GD.defaultLook(cr.g); GD.Game.setLook(cr.look, cr.g);
      renderCreate(); return;
    }
    const rb = e.target.closest('.railb');
    if (rb) { if (rb.dataset.s !== cr.slot) { sfx('click'); cr.slot = rb.dataset.s; renderCreateGrid(true); } return; }
    const c = e.target.closest('.card');
    if (c) {
      const it = GD.itemById[c.dataset.id]; if (!it || cr.look[it.slot] === it.id) return;
      sfx('pop'); cr.look[it.slot] = it.id; GD.Game.setLook(cr.look, cr.g); renderCreateGrid();
    }
  });
  function nextCreate() {
    if (cr.step === 1 && !cr.name.trim()) { cr.name = NAMES[cr.g][Math.floor(Math.random() * NAMES[cr.g].length)]; toast('We picked a name for you: ' + cr.name); }
    if (cr.step < 2) { sfx('click'); cr.step++; renderCreate(true); return; }
    const d = GD.Save.create(cr.name, cr.g, cr.look);
    if (!d) { toast('All five slots are used'); openSaves(); return; }
    sfx('buy'); confetti(30); GD.Audio.settings();
    toast('Welcome, ' + d.name + '!');
    enterHome();
  }
  $('crNext').addEventListener('click', nextCreate);
  $('crBack').addEventListener('click', () => {
    sfx('click');
    if (cr.step > 0) { cr.step--; renderCreate(true); return; }
    veil(() => { GD.Game.setLook(D().look, D().gender); GD.Save.has() ? openSaves() : (GD.Game.setView('title'), show('title')); });
  });

  /* ---------- home ---------- */
  function renderHome() {
    const d = D();
    countTo($('hCoins'), d.coins);
    countTo($('hBest'), d.best);
    $('profName').textContent = d.name || 'Player';
    GD.Game.thumb('portrait', null, d.look, d.gender).then(u => { if (u) $('profPic').src = u; });
    const w = W(), wp = d.worlds[w.id], goal = w.goal, e = Math.min(wp.energy, goal);
    $('pPic').src = 'ui/worlds/' + w.id + '.webp'; $('pName').textContent = w.name;
    $('pFill').style.width = (e / goal * 100) + '%';
    const bb = $('bossBtn'), bar = $('pBar');
    if (wp.beaten) {
      $('pTitle').textContent = w.name + ' cleared!'; bar.hidden = true;
      bb.hidden = false; bb.querySelector('span').textContent = 'REMATCH';
    } else if (e >= goal) {
      $('pTitle').textContent = 'Portal charged!'; bar.hidden = false;
      bb.hidden = false; bb.querySelector('span').textContent = 'BOSS';
    } else {
      $('pTitle').textContent = 'Portal ' + fmt(e) + ' / ' + goal; bar.hidden = false;
      bb.hidden = true;
    }
  }
  $('profBtn').addEventListener('click', () => { GD.Audio.init(); sfx('click'); openSaves(); });

  function startGame(isBoss) {
    GD.Audio.init(); sfx('click');
    if (fsOK && coarse.matches && !isFs()) goFull();
    lastBoss = !!isBoss;
    const w = W();
    resetHud();
    $('bossName').textContent = w.bossName.toUpperCase();
    show('hud');
    GD.Game.setWorld(w.id);
    GD.Game.start(isBoss);
    GD.Audio.music(isBoss ? w.bossMusic : w.music);
    const tip = $('tip'), wp = D().worlds[w.id];
    const lefty = GD.Save.prefs.lefty;
    const pc = document.documentElement.classList.contains('pc');
    const text = D().rounds === 0 && !isBoss ? (pc ? 'Move with WASD or the arrows. SPACE dashes and pops enemies!' : 'Drag on the ' + (lefty ? 'right' : 'left') + ' to move. DASH pops enemies!') : !isBoss && !wp.best && w.tip ? w.tip : '';
    if (text) { tip.textContent = text; tip.hidden = false; clearTimeout(tip.t); tip.t = setTimeout(() => { tip.hidden = true; }, 5000); }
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
    if (!GD.Save.prefs.floats && (cls || 'score') === 'score') return;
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
  GD.Game.on('hurt', () => { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (navigator.vibrate && GD.Save.prefs.vibrate) try { navigator.vibrate(60); } catch (e) { /* ignore */ } });

  /* ---------- controls ---------- */
  const joy = $('joy'), knob = $('knob'), JR = 52;
  let joyId = null, ox = 0, oy = 0;
  const kb = {};
  function setInput(x, y) { GD.Game.input.x = x; GD.Game.input.y = y; }
  function joyRest() { joy.style.left = ''; joy.style.top = ''; joy.style.bottom = ''; joy.classList.remove('on'); knob.style.transform = ''; }
  $('hud').addEventListener('pointerdown', e => {
    if (e.target.closest('button') || joyId !== null) return;
    if (GD.Save.prefs.lefty ? e.clientX < innerWidth * 0.4 : e.clientX > innerWidth * 0.6) return;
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
  $('dashBtn').insertAdjacentHTML('beforeend', '<span class="key">SPACE</span>'); $('specialBtn').insertAdjacentHTML('beforeend', '<span class="key">E</span>');
  function updKeys() {
    if (joyId !== null) return;
    const x = (kb.KeyD || kb.ArrowRight ? 1 : 0) - (kb.KeyA || kb.ArrowLeft ? 1 : 0);
    const y = (kb.KeyW || kb.ArrowUp ? 1 : 0) - (kb.KeyS || kb.ArrowDown ? 1 : 0);
    setInput(x, y);
  }
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    kb[e.code] = true;
    if (screen === 'hud') {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) GD.Game.dash(); }
      if ((e.code === 'KeyE' || e.code === 'KeyK' || e.code === 'ShiftLeft') && !e.repeat) GD.Game.special();
      if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
    } else if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resumeGame();
    else if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) $('title').click();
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
  const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
  const onTurn = () => { if (upright.matches && screen === 'hud') pauseGame(); };
  if (upright.addEventListener) upright.addEventListener('change', onTurn); else upright.addListener(onTurn);

  /* ---------- challenges ---------- */
  const totals = d => ({ rounds: d.rounds, totalPops: d.totalPops, totalGems: d.totalGems, totalCoins: d.totalCoins, bought: d.owned.length, bossWins: cleared(d) });
  const chalValue = (c, d) => c.total ? (totals(d)[c.stat] || 0) : (d.bestStats[c.stat] || 0);
  /* marks newly finished challenges and hands out their coins and energy */
  function checkChallenges(round) {
    const d = D(), tt = totals(d), newly = [];
    for (const c of GD.CHALLENGES) {
      if (d.done[c.id]) continue;
      const v = c.total ? tt[c.stat] : (round ? round[c.stat] || 0 : 0);
      if (v >= c.goal) { d.done[c.id] = true; newly.push(c); }
    }
    return newly;
  }
  function renderChal() {
    const d = D(), done = GD.CHALLENGES.filter(c => d.done[c.id]).length;
    $('chCount').textContent = done + ' / ' + GD.CHALLENGES.length;
    $('chList').innerHTML = GD.CHALLENGES.map((c, i) => {
      const ok = !!d.done[c.id], v = chalValue(c, d), pct = Math.min(100, Math.round(v / c.goal * 100));
      return '<div class="ach' + (ok ? ' ok' : '') + '" style="--i:' + Math.min(i, 16) + '">' + icon('ui/ach/' + c.id + '.webp', 'ai') +
        '<span class="an">' + c.name + '</span>' +
        '<span class="ar">' + icon('ui/coin.webp') + c.coins + (c.energy ? ' · +' + c.energy + ' energy' : '') + '</span>' +
        (ok ? '<span class="adone gt">DONE!</span>' : '<div class="bar"><i style="width:' + pct + '%"></i></div><span class="ap">' + fmt(Math.min(v, c.goal)) + ' / ' + fmt(c.goal) + '</span>') +
        '</div>';
    }).join('');
  }
  $('chalBtn').addEventListener('click', () => {
    GD.Audio.init(); sfx('click'); renderChal();
    GD.Game.setView('side'); show('chal');
  });
  $('chClose').addEventListener('click', () => { sfx('click'); GD.Game.setView('menu'); show('home'); });

  /* ---------- round end + progression ---------- */
  GD.Game.on('end', res => {
    const d = D(), w = GD.worldById[res.world] || W(), wp = d.worlds[w.id];
    joyId = null; joyRest(); setInput(0, 0);
    const bonus = Math.floor(res.score / 150);
    let coins = res.coins + bonus, energy = res.boss ? 0 : Math.round(res.time * 0.5 + res.gems * 0.5 + res.kills + res.elites * 10);
    const firstWin = res.win && !wp.beaten;
    if (firstWin) coins += 500 + 250 * w.index;
    d.totalPops += res.kills; d.totalGems += res.gems; d.rounds++;
    for (const k of ['time', 'gems', 'tricks', 'maxCombo', 'specials', 'score', 'dashKills', 'bombKills', 'noHit', 'elites']) d.bestStats[k] = Math.max(d.bestStats[k] || 0, res[k] || 0);
    if (res.win) wp.beaten = true;
    const next = GD.WORLDS[w.index + 1], opened = firstWin && next;
    d.totalCoins += coins;
    const newly = checkChallenges(res);
    newly.forEach(c => { energy += c.energy; coins += c.coins; d.totalCoins += c.coins; });
    const newBest = res.score > wp.best;
    if (newBest) wp.best = res.score;
    d.best = Math.max(d.best, res.score);
    d.coins += coins;
    const before = wp.energy;
    wp.energy = Math.min(w.goal, wp.energy + energy);
    const charged = !wp.beaten && before < w.goal && wp.energy >= w.goal;
    GD.Save.save();

    $('overTitle').textContent = res.win ? 'VICTORY!' : res.boss ? 'SO CLOSE!' : newBest ? 'NEW BEST!' : 'ROUND OVER';
    const st = [['Score', fmt(res.score), true], ['Time', Math.floor(res.time / 60) + ':' + String(res.time % 60).padStart(2, '0')], ['Gems', res.gems],
      ['Pops', res.kills], ['Tricks', res.tricks], ['Best combo', 'x' + res.maxCombo]];
    $('stats').innerHTML = st.map(([l, v, big], i) => '<div class="stat' + (big ? ' big' : '') + '" style="--i:' + i + '"><b>' + v + '</b><span>' + l + '</span></div>').join('');
    $('earn').innerHTML = '<div><img src="ui/coin.webp" alt="">+<span id="earnC">0</span></div>' + (energy ? '<div><img src="ui/portal.webp" alt="">+' + energy + ' energy</div>' : '');
    $('newCh').innerHTML = newly.map(c => '<div class="nch">' + icon('ui/ach/' + c.id + '.webp') + 'Challenge done: ' + c.name + '</div>').join('') +
      (charged ? '<div class="nch"><img src="ui/portal.webp" alt="">The portal is charged! Fight ' + esc(w.bossName) + ' from the home screen.</div>' : '') +
      (res.win ? '<div class="nch"><img src="ui/crown.webp" alt="">You beat ' + esc(w.bossName) + '! ' + esc(w.name) + ' is cleared.</div>' : '') +
      (opened ? '<div class="nch"><img src="ui/map.webp" alt="">New world unlocked: ' + esc(next.name) + '!</div>' : '');
    $('againBtn').querySelector('span').textContent = res.win ? 'REMATCH' : res.boss ? 'TRY AGAIN' : 'PLAY AGAIN';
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
     Wardrobe: only what she owns, put on straight away.
     Shop: only what she can still buy; tap to try it on, then the buy bar asks before spending coins. */
  const HEAD_SLOTS = { hair: 1, hairColor: 1, head: 1, face: 1, piercing: 1 };
  const slotName = s => (GD.SLOTS.find(x => x[0] === s) || [s, s])[1];
  let wMode = 'closet', wSlot = 'top', preview = null, railAnim = false;
  const g = () => D().gender;
  const shopItems = s => GD.ITEMS.filter(i => i.slot === s && i.price && !GD.Save.owns(i.id) && GD.fits(i, g()));
  const ownedItems = s => GD.ITEMS.filter(i => i.slot === s && GD.Save.owns(i.id) && GD.fits(i, g()));
  const itemsFor = s => (wMode === 'shop' ? shopItems(s) : ownedItems(s));
  const lookNow = () => (preview ? Object.assign({}, D().look, { [GD.itemById[preview].slot]: preview }) : D().look);
  function camFor(slot) {
    GD.Game.setShowTrail(slot === 'trail');
    GD.Game.setFocus(HEAD_SLOTS[slot] ? 'head' : slot === 'trail' ? 'far' : 'body', slot === 'back' ? Math.PI : 0);
  }
  function railBtn(s, on, i, badge) {
    return '<button type="button" class="railb' + (on ? ' on' : '') + '" data-s="' + s + '" style="--i:' + i + '">' + icon('ui/c_' + s + '.webp') +
      '<span>' + slotName(s) + '</span>' + (badge ? '<i class="badge">' + badge + '</i>' : '') + '</button>';
  }
  function card(it, o) {
    const tag = o.shop ? '<span class="price' + (D().coins < it.price ? ' short' : '') + '"><img src="ui/coin.webp" alt="">' + it.price + '</span>'
      : o.on ? '<span class="tag on">Wearing</span>' : '';
    return '<button type="button" class="card' + (o.on ? ' on' : '') + (o.trying ? ' try' : '') + '" data-id="' + it.id + '" style="--i:' + Math.min(o.i, 14) + '">' +
      thumbHTML(it.slot, it, o.look, o.g) + '<span class="nm">' + it.name + '</span>' + tag + (o.on ? '<img class="eq" src="ui/check.webp" alt="">' : '') + '</button>';
  }
  function renderWard(animate) {
    const d = D();
    $('wTitle').textContent = wMode === 'shop' ? 'Shop' : 'Wardrobe';
    const slots = GD.SLOTS.map(x => x[0]).filter(s => itemsFor(s).length);
    if (!slots.includes(wSlot)) wSlot = slots[0] || null;
    $('wRail').innerHTML = slots.map((s, i) => railBtn(s, s === wSlot, i, wMode === 'shop' ? itemsFor(s).length : 0)).join('');
    $('wRail').className = 'rail' + (railAnim ? ' anim' : ''); railAnim = false;
    const grid = $('wGrid');
    grid.className = 'grid' + (animate ? ' anim' : '');
    if (!wSlot) {
      grid.innerHTML = '<p class="empty">' + (wMode === 'shop' ? 'You own everything in the shop. Amazing!' : 'Nothing here yet.') + '</p>';
    } else {
      const look = lookNow();
      grid.innerHTML = itemsFor(wSlot).map((it, i) => card(it, {
        shop: wMode === 'shop', on: wMode !== 'shop' && look[it.slot] === it.id, trying: preview === it.id,
        look: Object.assign({}, look, { [it.slot]: it.id }), g: d.gender, i
      })).join('');
    }
    const head = GD.itemById[lookNow().head];
    const cb = $('capBtn'); cb.hidden = !(wSlot === 'head' && head && head.kind === 'cap');
    cb.textContent = d.look.capBack ? 'Cap: backwards' : 'Cap: forward';
    const bar = $('wbuy');
    if (preview) {
      const it = GD.itemById[preview], short = it.price - d.coins;
      bar.hidden = false;
      $('bTh').innerHTML = thumbHTML(it.slot, it, lookNow(), d.gender);
      $('bName').textContent = it.name;
      $('bNote').textContent = short > 0 ? 'You need ' + fmt(short) + ' more coins' : 'Trying it on. Like it?';
      $('bPrice').textContent = fmt(it.price);
      $('bBuy').classList.toggle('off', short > 0);
    } else bar.hidden = true;
    countTo($('wCoins'), d.coins, 500);
    if (wSlot) camFor(wSlot);
  }
  function openWard(m) {
    GD.Audio.init(); sfx('click');
    wMode = m; preview = null; wSlot = 'top'; railAnim = true;
    veil(() => { GD.Game.setLook(D().look, D().gender); GD.Game.setView('room'); show('wardrobe'); renderWard(true); });
  }
  $('wRail').addEventListener('click', e => {
    const b = e.target.closest('.railb'); if (!b || b.dataset.s === wSlot) return;
    sfx('click'); wSlot = b.dataset.s;
    if (preview) { preview = null; GD.Game.setLook(D().look); }
    renderWard(true);
  });
  $('wGrid').addEventListener('click', e => {
    const b = e.target.closest('button.card'); if (!b) return;
    const d = D(), it = GD.itemById[b.dataset.id]; if (!it) return;
    if (wMode !== 'shop') {
      if (d.look[it.slot] === it.id) return;
      sfx('pop'); d.look[it.slot] = it.id; GD.Save.save(); GD.Game.setLook(d.look);
    } else {
      if (preview === it.id) return;
      sfx('whoosh'); preview = it.id; GD.Game.setLook(lookNow());
    }
    renderWard();
  });
  $('bBuy').addEventListener('click', () => {
    const d = D(), it = preview && GD.itemById[preview]; if (!it) return;
    if (d.coins < it.price) { sfx('nope'); kick($('wbuy'), 'no'); toast('Play a few more rounds to earn ' + fmt(it.price - d.coins) + ' more coins'); return; }
    d.coins -= it.price; d.owned.push(it.id); d.look[it.slot] = it.id; preview = null;
    const newly = checkChallenges(null);
    newly.forEach(c => { const wp = d.worlds[W().id]; d.coins += c.coins; d.totalCoins += c.coins; wp.energy = Math.min(W().goal, wp.energy + c.energy); });
    GD.Save.save(); GD.Game.setLook(d.look); sfx('buy'); confetti(28);
    toast(newly.length ? 'Challenge done: ' + newly[0].name + '! +' + newly[0].coins + ' coins' : it.name + ' is in your wardrobe!');
    renderWard(true);
  });
  $('bCancel').addEventListener('click', () => { sfx('click'); preview = null; GD.Game.setLook(D().look); renderWard(); });
  $('capBtn').addEventListener('click', () => { const d = D(); d.look.capBack = !d.look.capBack; GD.Save.save(); GD.Game.setLook(lookNow()); sfx('click'); renderWard(); });
  $('wDone').addEventListener('click', () => {
    sfx('click'); preview = null; GD.Game.setShowTrail(false);
    veil(() => { GD.Game.setLook(D().look); GD.Game.setView('menu'); show('home'); });
  });

  /* drag to spin her on the menu, wardrobe, shop, challenges and creation pages */
  let dragId = null, dragX = 0;
  const cv = $('gl');
  const SPIN = { home: 1, wardrobe: 1, create: 1, chal: 1, settings: 1 };
  [cv, $('home'), $('wardrobe'), $('create'), $('chal'), $('settings')].forEach(el => el.addEventListener('pointerdown', e => {
    if (!SPIN[screen] || (e.target !== cv && e.target !== el && !e.target.classList.contains('hint'))) return;
    dragId = e.pointerId; dragX = e.clientX;
  }));
  addEventListener('pointermove', e => { if (e.pointerId !== dragId) return; GD.Game.rotateChar((e.clientX - dragX) * 0.012); dragX = e.clientX; });
  addEventListener('pointerup', e => { if (e.pointerId === dragId) dragId = null; });

  /* ---------- full screen (Android, tablets, desktop; iPhone Safari does not allow it) ---------- */
  const coarse = matchMedia('(pointer: coarse)');
  /* on a computer (mouse, no touch screen): hide the phone joystick and show keyboard keys instead */
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const setPc = on => document.documentElement.classList.toggle('pc', on);
  setPc(fine.matches && !coarse.matches);
  addEventListener('touchstart', () => setPc(false), { passive: true, once: true });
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
  $('worldsBtn').addEventListener('click', openWorlds);
  $('pWorld').addEventListener('click', openWorlds);
  $('setBtn').addEventListener('click', openSettings);

  /* ---------- worlds ---------- */
  function renderWorlds() {
    const d = D();
    $('wlCount').textContent = cleared(d) + ' / ' + GD.WORLDS.length + ' cleared';
    $('wlList').innerHTML = GD.WORLDS.map((w, i) => {
      const wp = d.worlds[w.id], open = GD.Save.unlocked(w.id), cur = d.world === w.id, prev = GD.WORLDS[i - 1];
      const e = Math.min(wp.energy, w.goal), ready = wp.beaten || e >= w.goal;
      const stars = '<span class="wdiff" aria-label="Difficulty ' + (i + 1) + ' of 5">' + [0, 1, 2, 3, 4].map(k => '<i class="' + (k <= i ? 'on' : '') + '"></i>').join('') + '</span>';
      return '<div class="wcard' + (open ? '' : ' locked') + (cur ? ' cur' : '') + (wp.beaten ? ' done' : '') + '" data-id="' + w.id + '" style="--i:' + i + ';--a:' + w.sky[0] + ';--b:' + w.sky[2] + '">' +
        '<button type="button" class="wart" data-act="play" data-id="' + w.id + '" aria-label="Play ' + esc(w.name) + '"><img src="ui/worlds/' + w.id + '.webp" alt="">' +
          (open ? '' : '<span class="wlock">' + icon('ui/lock.webp') + '</span>') +
          (wp.beaten ? '<span class="wclear gt">' + icon('ui/crown.webp') + 'CLEARED</span>' : '') +
          (w.elite && open ? '<span class="welite" title="Elites appear here">' + icon('ui/elite.webp') + 'Elites</span>' : '') + '</button>' +
        '<div class="winfo">' +
          '<b class="wname gt">' + esc(w.name) + '</b>' + stars +
          '<span class="wsub">' + esc(w.sub) + '</span>' +
          (open ? '<span class="wboss">' + icon('ui/skull.webp') + 'Boss: ' + esc(w.bossName) + '</span>' +
            '<span class="wbest">' + icon('ui/trophy.webp') + (wp.best ? fmt(wp.best) : 'Not played yet') + '</span>' +
            (wp.beaten ? '' : '<div class="wportal">' + icon('ui/portal.webp') + '<div class="bar"><i style="width:' + (e / w.goal * 100) + '%"></i></div><span>' + fmt(e) + '/' + w.goal + '</span></div>')
            : '<span class="wneed">' + icon('ui/lock.webp') + 'Beat ' + esc(prev.bossName) + ' in ' + esc(prev.name) + ' to unlock</span>') +
        '</div>' +
        (open ? '<div class="wbtns"><button type="button" class="ib pink small" data-act="play" data-id="' + w.id + '"><span class="gt">PLAY</span></button>' +
          (ready ? '<button type="button" class="ib purple small" data-act="boss" data-id="' + w.id + '"><span class="gt">' + (wp.beaten ? 'REMATCH' : 'BOSS') + '</span></button>' : '') + '</div>' : '') +
      '</div>';
    }).join('');
    requestAnimationFrame(() => { const c = $('wlList').querySelector('.cur'); if (c) c.scrollIntoView({ inline: 'center', block: 'nearest' }); });
  }
  function openWorlds() {
    GD.Audio.init(); sfx('click');
    W().id && GD.WORLDS.forEach(w => { if (GD.Save.unlocked(w.id)) GD.Audio.prefetch(w.music); });
    renderWorlds(); show('worlds');
  }
  $('wlList').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'), card = e.target.closest('.wcard');
    if (!card) return;
    const id = card.dataset.id;
    if (!GD.Save.unlocked(id)) { sfx('nope'); kick(card, 'no'); const w = GD.worldById[id], p = GD.WORLDS[w.index - 1]; toast('Beat ' + p.bossName + ' to open ' + w.name); return; }
    if (!b) return; /* only the picture and the PLAY / BOSS buttons start a round */
    const d = D(); d.world = id; GD.Save.save();
    const w = GD.worldById[id];
    GD.Audio.prefetch(w.music); GD.Audio.prefetch(w.bossMusic);
    GD.Game.setWorld(id);
    startGame(!!b && b.dataset.act === 'boss');
  });
  $('wlBack').addEventListener('click', () => { sfx('click'); show('home'); });

  /* ---------- settings ---------- */
  const SETS = [
    { k: 'musicVol', type: 'range', name: 'Music', ic: 'music' },
    { k: 'sfxVol', type: 'range', name: 'Sound effects', ic: 'speaker' },
    { k: 'shake', type: 'toggle', name: 'Screen shake', ic: 'bolt' },
    { k: 'vibrate', type: 'toggle', name: 'Vibration', ic: 'vibrate', note: 'Phones that support it' },
    { k: 'floats', type: 'toggle', name: 'Score numbers', ic: 'star', note: 'The +50 pop-ups over enemies' },
    { k: 'gfx', type: 'seg', name: 'Graphics', ic: 'gfx', opts: [['low', 'Fast'], ['normal', 'Normal'], ['high', 'Sharp']] },
    { k: 'lefty', type: 'seg', name: 'Controls', ic: 'hand', opts: [[false, 'Stick left'], [true, 'Stick right']] },
    { k: 'm3d', type: 'toggle', name: '3D girl (test)', ic: 'hanger', note: 'Early test of the new 3D model' }
  ];
  function renderSettings() {
    const p = GD.Save.prefs;
    $('stList').innerHTML = SETS.map((s, i) => {
      let ctl = '';
      if (s.type === 'range') {
        const v = Math.round(p[s.k] * 100);
        ctl = '<input type="range" min="0" max="100" step="5" value="' + v + '" data-k="' + s.k + '" aria-label="' + s.name + ' volume" style="--v:' + v + '%"><span class="sv">' + (v ? v + '%' : 'Off') + '</span>';
      } else if (s.type === 'toggle') {
        ctl = '<button type="button" class="tgl' + (p[s.k] ? ' on' : '') + '" data-k="' + s.k + '" role="switch" aria-checked="' + !!p[s.k] + '" aria-label="' + s.name + '"><i></i></button>';
      } else {
        ctl = '<div class="seg">' + s.opts.map(([v, l]) => '<button type="button" class="' + (p[s.k] === v ? 'on' : '') + '" data-k="' + s.k + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
      }
      return '<div class="set" style="--i:' + i + '">' + icon('ui/' + s.ic + '.webp', 'si') + '<span class="sn">' + s.name + (s.note ? '<small>' + s.note + '</small>' : '') + '</span>' + ctl + '</div>';
    }).join('') + '<p class="small setnote">Settings are shared by every save on this device.</p>';
  }
  function applyPrefs() {
    const p = GD.Save.prefs, d = D();
    d.musicOff = false; d.muted = false;
    GD.Save.savePrefs(); GD.Save.save(); GD.Audio.settings();
    document.getElementById('app').classList.toggle('lefty', !!p.lefty);
  }
  UI.applyPrefs = applyPrefs;
  function openSettings() { GD.Audio.init(); sfx('click'); renderSettings(); GD.Game.setView('side'); show('settings'); }
  $('stList').addEventListener('input', e => {
    const r = e.target.closest('input[type=range]'); if (!r) return;
    const p = GD.Save.prefs, v = +r.value / 100;
    p[r.dataset.k] = v; p.muted = false; p.musicOff = false;
    r.style.setProperty('--v', r.value + '%'); r.nextElementSibling.textContent = v ? r.value + '%' : 'Off';
    applyPrefs();
  });
  $('stList').addEventListener('change', e => { if (e.target.matches('input[type=range]') && e.target.dataset.k === 'sfxVol') sfx('coin'); });
  $('stList').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const p = GD.Save.prefs, k = b.dataset.k;
    if (b.classList.contains('tgl')) p[k] = !p[k];
    else p[k] = k === 'lefty' ? b.dataset.v === 'true' : b.dataset.v;
    if (k === 'gfx') GD.Game.setQuality(p.gfx);
    if (k === 'vibrate' && p.vibrate && navigator.vibrate) try { navigator.vibrate(40); } catch (err) { /* ignore */ }
    if (k === 'm3d') {
      const re = () => GD.Game.setLook(D().look, D().gender);
      if (p.m3d) GD.Model3D.load().then(re); else re();
    }
    applyPrefs(); sfx('click'); renderSettings();
  });
  $('stBack').addEventListener('click', () => { sfx('click'); GD.Game.setView('menu'); show('home'); });

  UI.init = function () {
    document.getElementById('app').classList.toggle('lefty', !!GD.Save.prefs.lefty);
    GD.Game.setFadeCanvas($('dissolve'));
    GD.Game.setView('title');
    show('intro');
  };
  UI.show = show;
  UI._dbg = { openCreate, openSaves, openWard, toTitle, enterHome, endIntro, openWorlds, openSettings };
})();
