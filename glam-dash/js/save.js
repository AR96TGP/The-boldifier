/* Glam Dash: up to five saves in this browser, each with its own character and progress.
   Sound settings are shared by every save. */
(function () {
  const KEY = 'glamdash_saves_v2', PREFS = 'glamdash_prefs', OLD = 'glamdash_save_v1', MAX = 5;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable: play without saving */ } }
  };
  const S = GD.Save = {
    MAX, data: null, active: null, list: [], prefs: null,
    /* settings shared by every save */
    PREF_DEF: { muted: false, musicOff: false, musicVol: 0.9, sfxVol: 1, shake: true, vibrate: true, gfx: 'normal', lefty: false, floats: true, m3d: false },
    cleanPrefs(p) {
      const d = Object.assign({}, S.PREF_DEF);
      if (p && typeof p === 'object') for (const k in d) if (typeof p[k] === typeof d[k]) d[k] = p[k];
      /* the old sound button's off states become volume 0 on the sliders */
      if (d.muted) { d.musicVol = 0; d.sfxVol = 0; d.muted = false; }
      if (d.musicOff) { d.musicVol = 0; d.musicOff = false; }
      d.musicVol = Math.min(1, Math.max(0, d.musicVol)); d.sfxVol = Math.min(1, Math.max(0, d.sfxVol));
      if (!['low', 'normal', 'high'].includes(d.gfx)) d.gfx = 'normal';
      return d;
    },
    savePrefs() { store.set(PREFS, S.prefs); },
    defaults(gender) {
      return {
        name: '', gender: gender === 'm' ? 'm' : 'f', created: Date.now(), updated: Date.now(),
        coins: 0, best: 0, owned: [], look: GD.defaultLook(gender), energy: 0, bossBeaten: false, world: 'meadow', worlds: {},
        done: {}, bestStats: {}, totalPops: 0, totalCoins: 0, totalGems: 0, rounds: 0, muted: false, musicOff: false
      };
    },
    /* repair a stored save: unknown fields dropped, missing ones filled, look checked against what she owns */
    clean(s) {
      const d = S.defaults(s && s.gender);
      if (s && typeof s === 'object') {
        for (const k in d) if (k in s && typeof s[k] === typeof d[k] && s[k] !== null) d[k] = s[k];
        d.look = Object.assign({}, GD.defaultLook(d.gender), (s.look && typeof s.look === 'object') ? s.look : {});
        if (typeof s.id === 'string') d.id = s.id;
      }
      if (!Array.isArray(d.owned)) d.owned = [];
      if (!d.done || Array.isArray(d.done)) d.done = {};
      if (!d.bestStats || Array.isArray(d.bestStats)) d.bestStats = {};
      const def = GD.defaultLook(d.gender);
      for (const k in def) {
        if (k === 'capBack') { d.look.capBack = !!d.look.capBack; continue; }
        const it = GD.itemById[d.look[k]];
        if (!it || it.slot !== k || !S.ownsIn(d, it.id) || !GD.fits(it, d.gender)) d.look[k] = def[k];
      }
      d.name = String(d.name || '').slice(0, 14);
      /* progress per world: portal energy, boss beaten, best score. Saves from before worlds keep their Meadow progress. */
      const raw = d.worlds && typeof d.worlds === 'object' && !Array.isArray(d.worlds) ? d.worlds : {};
      d.worlds = {};
      GD.WORLDS.forEach(w => {
        const o = raw[w.id] && typeof raw[w.id] === 'object' ? raw[w.id] : {};
        d.worlds[w.id] = { energy: Math.max(0, +o.energy || 0), beaten: !!o.beaten, best: Math.max(0, +o.best || 0) };
      });
      if (!raw.meadow) { d.worlds.meadow.energy = d.energy; d.worlds.meadow.beaten = d.bossBeaten; d.worlds.meadow.best = d.best; }
      if (!GD.worldById[d.world] || !S.unlockedIn(d, d.world)) d.world = 'meadow';
      return d;
    },
    /* a world opens once the boss of the world before it is beaten */
    unlockedIn(d, id) {
      const w = GD.worldById[id]; if (!w) return false;
      return w.index === 0 || !!(d.worlds && d.worlds[GD.WORLDS[w.index - 1].id] && d.worlds[GD.WORLDS[w.index - 1].id].beaten);
    },
    unlocked(id) { return S.unlockedIn(S.data, id); },
    wp(id) { return S.data.worlds[id || S.data.world]; },
    load() {
      S.prefs = S.cleanPrefs(store.get(PREFS));
      let w = store.get(KEY);
      if (!w || !Array.isArray(w.slots)) {
        w = { slots: [], last: null };
        /* bring an earlier single save over as the first slot */
        const old = store.get(OLD);
        if (old && typeof old === 'object') {
          const d = S.clean(Object.assign({}, old, { gender: 'f' }));
          d.name = 'Glam Queen'; d.id = 's' + Date.now();
          if (typeof old.muted === 'boolean') S.prefs = S.cleanPrefs({ muted: old.muted, musicOff: !!old.musicOff });
          w.slots.push(d); w.last = d.id;
          store.set(KEY, w); store.set(PREFS, S.prefs);
        }
      }
      S.list = w.slots.slice(0, MAX).map(S.clean).filter(d => d.id);
      S.last = w.last;
      /* until a save is chosen, a stand-in keeps the menus and the 3D scene working */
      const last = S.list.find(d => d.id === S.last) || null;
      S.data = last || S.clean(null); S.active = null;
      S.sync();
    },
    sync() { if (S.data) { S.data.muted = S.prefs.muted; S.data.musicOff = S.prefs.musicOff; } },
    write() { store.set(KEY, { slots: S.list, last: S.last }); },
    has() { return S.list.length > 0; },
    full() { return S.list.length >= MAX; },
    pick(id) {
      const d = S.list.find(x => x.id === id); if (!d) return false;
      S.data = d; S.active = id; S.last = id; d.updated = Date.now(); S.sync(); S.write();
      return true;
    },
    create(name, gender, look) {
      if (S.full()) return null;
      const d = S.defaults(gender);
      d.id = 's' + Date.now() + Math.floor(Math.random() * 1000);
      d.name = String(name || '').trim().slice(0, 14) || (gender === 'm' ? 'Glam King' : 'Glam Queen');
      d.look = Object.assign(d.look, look || {});
      S.list.push(S.clean(d));
      S.pick(d.id);
      return S.data;
    },
    remove(id) {
      S.list = S.list.filter(d => d.id !== id);
      if (S.last === id) S.last = S.list.length ? S.list[S.list.length - 1].id : null;
      if (S.active === id) { S.active = null; S.data = S.clean(null); S.sync(); }
      S.write();
    },
    ownsIn(d, id) {
      const it = GD.itemById[id];
      return !!it && (!it.price || d.owned.includes(id));
    },
    owns(id) { return S.ownsIn(S.data, id); },
    save() {
      if (!S.data) return;
      S.prefs.muted = !!S.data.muted; S.prefs.musicOff = !!S.data.musicOff;
      store.set(PREFS, S.prefs);
      /* keep the old fields in step with Meadow Isle so earlier code and challenges still read them */
      if (S.data.worlds && S.data.worlds.meadow) { S.data.energy = S.data.worlds.meadow.energy; S.data.bossBeaten = S.data.worlds.meadow.beaten; }
      if (!S.active) return;
      S.data.updated = Date.now();
      S.write();
    }
  };
})();
