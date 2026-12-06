/* Glam Dash: menus, HUD, controls, wardrobe/shop and progression */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const D = () => GD.Save.data;
  const sfx = n => GD.Audio.play(n);
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  const UI = GD.UI = {};
  let screen = 'home', wardMode = 'closet', wardSlot = 'top', lastBoss = false;
  const SCREENS = ['home', 'hud', 'wardrobe', 'over', 'pause', 'chal'];

  function show(id) {
    SCREENS.forEach(s => { $(s).hidden = s !== id; });
    screen = id;
    if (id === 'home') renderHome();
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
    $('hCoins').textContent = fmt(d.coins);
    $('hBest').textContent = fmt(d.best);
    $('soundTxt').textContent = d.muted ? 'Sound off' : 'Sound on';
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
    lastBoss = !!isBoss;
    resetHud();
    show('hud');
    GD.Game.start(isBoss);
    const tip = $('tip');
    if (innerHeight > innerWidth) { tip.textContent = 'Tip: turn your phone sideways for the best view'; tip.hidden = false; setTimeout(() => { tip.hidden = true; }, 3500); }
    else if (D().rounds === 0 && !isBoss) { tip.textContent = 'Drag on the left to move. DASH pops enemies!'; tip.hidden = false; setTimeout(() => { tip.hidden = true; }, 4500); }
  }

  /* ---------- HUD ---------- */
  let last = {};
  function resetHud() {
    last = {};
    $('hearts').innerHTML = '<img src="ui/heart.webp" alt="Heart"><img src="ui/heart.webp" alt="Heart"><img src="ui/heart.webp" alt="Heart">';
    $('banner').hidden = true;
    $('floats').innerHTML = '';
  }
  GD.Game.on('hud', s => {
    if (s.hearts !== last.hearts) {
      [...$('hearts').children].forEach((h, i) => h.classList.toggle('lost', i >= s.hearts));
      last.hearts = s.hearts;
    }
    const sc = fmt(s.score); if (sc !== last.sc) { $('score').textContent = sc; last.sc = sc; }
    const sec = Math.floor(s.time), tm = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    const sub = tm + '|' + (s.combo >= 2 ? s.combo : 0);
    if (sub !== last.sub) { $('sub').innerHTML = tm + (s.combo >= 2 ? ' · <span class="combo">COMBO x' + s.combo + '</span>' : ''); last.sub = sub; }
    const g = Math.round(s.glam * 100); if (g !== last.g) { $('glamFill').style.width = g + '%'; $('glamFill').parentElement.parentElement.classList.toggle('ready', g >= 100); $('specialBtn').classList.toggle('ready', g >= 100); last.g = g; }
    const cd = Math.round(s.dashCd * 50) / 50; if (cd !== last.cd) { $('dashBtn').style.setProperty('--cd', cd); last.cd = cd; }
    if (s.coins !== last.coins) { $('rCoins').textContent = s.coins; last.coins = s.coins; }
    if (s.isBoss !== last.isBoss) { $('bossbar').hidden = !s.isBoss; last.isBoss = s.isBoss; }
    if (s.isBoss) { const b = Math.round(s.bossHp * 100); if (b !== last.b) { $('bossFill').style.width = b + '%'; last.b = b; } }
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
    const b = $('banner'); $('bannerText').textContent = text; b.hidden = true; void b.offsetWidth; b.hidden = false;
    clearTimeout(bannerT); bannerT = setTimeout(() => { b.hidden = true; }, 1700);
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
    $('stats').innerHTML = st.map(([l, v, big]) => '<div class="stat' + (big ? ' big' : '') + '"><b>' + v + '</b><span>' + l + '</span></div>').join('');
    $('earn').innerHTML = '<div><img src="ui/coin.webp" alt="">+' + fmt(coins) + '</div>' + (energy ? '<div><img src="ui/portal.webp" alt="">+' + energy + ' energy</div>' : '');
    $('newCh').innerHTML = newly.map(c => '<div class="nch"><img src="ui/star.webp" alt="">Challenge done: ' + c.name + '</div>').join('') +
      (charged ? '<div class="nch"><img src="ui/portal.webp" alt="">The portal is charged! Fight the boss from the home screen.</div>' : '') +
      (res.win ? '<div class="nch"><img src="ui/crown.webp" alt="">You beat King Jelly! Meadow Isle is cleared.</div>' : '');
    $('againBtn').querySelector('span').textContent = res.boss ? 'TRY AGAIN' : 'PLAY AGAIN';
    if (res.win) $('againBtn').querySelector('span').textContent = 'REMATCH';
    setTimeout(() => show('over'), 150);
  });
  $('againBtn').addEventListener('click', () => startGame(lastBoss));
  $('homeBtn').addEventListener('click', () => { sfx('click'); GD.Game.quit(); show('home'); });

  /* ---------- wardrobe and shop ---------- */
  function swatch(it) {
    const look = D().look;
    if (it.kind === 'none') return '<span class="sw none"></span>';
    let bg = it.color || '#ccc';
    if (it.slot === 'trail') bg = 'linear-gradient(135deg,' + it.colors.join(',') + ')';
    else if (it.slot === 'hair') bg = GD.itemById[look.hairColor].color;
    else if (it.slot === 'shoes') bg = 'linear-gradient(180deg,' + it.color + ' 60%,' + it.sole + ' 60%)';
    else if (it.slot === 'piercing' || it.kind === 'crown') bg = 'radial-gradient(circle at 35% 30%,#fff6c8,#f5c542 55%,#b8860b)';
    return '<span class="sw" style="background:' + bg + '"></span>';
  }
  const shopHas = slot => GD.ITEMS.some(i => i.slot === slot && i.price && !GD.Save.owns(i.id));
  function renderWard() {
    const d = D();
    $('wmode').innerHTML = '<button type="button" class="ib pink' + (wardMode === 'closet' ? ' on' : '') + '" data-m="closet"><span class="gt">CLOSET</span></button>' +
      '<button type="button" class="ib purple' + (wardMode === 'shop' ? ' on' : '') + '" data-m="shop"><span class="gt">SHOP</span></button>';
    let slots = GD.SLOTS.filter(([s]) => wardMode === 'closet' || shopHas(s));
    if (!slots.length) slots = [];
    if (!slots.find(x => x[0] === wardSlot) && slots.length) wardSlot = slots[0][0];
    $('wtabs').innerHTML = slots.map(([s, n]) => '<button type="button" class="tab' + (s === wardSlot ? ' on' : '') + '" data-s="' + s + '">' + n + '</button>').join('');
    const items = !slots.length ? [] : GD.ITEMS.filter(i => i.slot === wardSlot && (wardMode === 'closet' ? GD.Save.owns(i.id) : (i.price && !GD.Save.owns(i.id))));
    $('witems').innerHTML = items.length ? items.map(i => {
      const on = d.look[i.slot] === i.id, shop = wardMode === 'shop';
      return '<button type="button" class="card' + (on ? ' on' : '') + (shop && d.coins < i.price ? ' locked' : '') + '" data-id="' + i.id + '">' + swatch(i) +
        '<span class="nm">' + i.name + '</span>' + (shop ? '<span class="price"><img src="ui/coin.webp" alt="">' + i.price + '</span>' : '') + (on ? '<span class="eq">✓</span>' : '') + '</button>';
    }).join('') : '<p class="empty">' + (wardMode === 'shop' ? 'You own everything in the shop. Amazing!' : 'Nothing here yet.') + '</p>';
    $('wCoins').textContent = fmt(d.coins);
    const head = GD.itemById[d.look.head];
    const cb = $('capBtn'); cb.hidden = !(head && head.kind === 'cap');
    cb.textContent = d.look.capBack ? 'Cap: backwards' : 'Cap: forward';
  }
  function openWard(m) {
    GD.Audio.init(); sfx('click');
    wardMode = m; if (m === 'shop') wardSlot = (GD.SLOTS.find(([s]) => shopHas(s)) || ['top'])[0];
    show('wardrobe'); GD.Game.setView('wardrobe'); renderWard();
  }
  $('wmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sfx('click'); wardMode = b.dataset.m; renderWard(); });
  $('wtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sfx('click'); wardSlot = b.dataset.s; renderWard(); });
  $('witems').addEventListener('click', e => {
    const b = e.target.closest('button.card'); if (!b) return;
    const d = D(), it = GD.itemById[b.dataset.id]; if (!it) return;
    if (!GD.Save.owns(it.id)) {
      if (d.coins < it.price) { sfx('nope'); toast('You need ' + (it.price - d.coins) + ' more coins'); return; }
      d.coins -= it.price; d.owned.push(it.id); sfx('buy'); toast(it.name + ' unlocked!');
    } else sfx('click');
    d.look[it.slot] = it.id; GD.Save.save(); GD.Game.setLook(d.look); renderWard();
  });
  $('capBtn').addEventListener('click', () => { const d = D(); d.look.capBack = !d.look.capBack; GD.Save.save(); GD.Game.setLook(d.look); sfx('click'); renderWard(); });
  $('wDone').addEventListener('click', () => { sfx('click'); GD.Game.setView('menu'); show('home'); });

  /* drag to spin her on the menu and wardrobe */
  let dragId = null, dragX = 0;
  const cv = $('gl');
  cv.addEventListener('pointerdown', e => { if (screen !== 'home' && screen !== 'wardrobe') return; dragId = e.pointerId; dragX = e.clientX; });
  addEventListener('pointermove', e => { if (e.pointerId !== dragId) return; GD.Game.rotateChar((e.clientX - dragX) * 0.012); dragX = e.clientX; });
  addEventListener('pointerup', e => { if (e.pointerId === dragId) dragId = null; });

  /* ---------- challenges ---------- */
  function renderChal() {
    const d = D();
    $('chList').innerHTML = GD.CHALLENGES.map(c => {
      const done = !!d.done[c.id];
      const v = c.total ? (d[c.stat] || 0) : (d.bestStats[c.stat] || 0);
      const pct = Math.min(100, Math.round(v / c.goal * 100));
      return '<div class="ch' + (done ? '' : ' todo') + '"><img src="ui/star.webp" alt=""><div class="cb"><span class="cn">' + c.name + '</span>' +
        '<span class="cr">+' + c.energy + ' energy · +' + c.coins + ' coins</span>' + (done ? '' : '<div class="bar"><i style="width:' + pct + '%"></i></div>') +
        '</div>' + (done ? '<span class="done">Done!</span>' : '') + '</div>';
    }).join('');
  }
  $('chalBtn').addEventListener('click', () => { GD.Audio.init(); sfx('click'); renderChal(); show('chal'); });
  $('chClose').addEventListener('click', () => { sfx('click'); show('home'); });

  /* ---------- home buttons ---------- */
  $('playBtn').addEventListener('click', () => startGame(false));
  $('bossBtn').addEventListener('click', () => startGame(true));
  $('wardBtn').addEventListener('click', () => openWard('closet'));
  $('shopBtn').addEventListener('click', () => openWard('shop'));
  $('soundBtn').addEventListener('click', () => { const d = D(); d.muted = !d.muted; GD.Save.save(); GD.Audio.init(); GD.Audio.mute(d.muted); renderHome(); sfx('click'); });
  document.addEventListener('pointerdown', () => GD.Audio.init(), { passive: true });

  UI.init = function () {
    show('home');
    GD.Game.setView('menu');
  };
  UI.show = show;
})();
