/* Glam Dash: progress saved in this browser */
(function () {
  const KEY = 'glamdash_save_v1';
  const S = GD.Save = {
    data: null,
    defaults() {
      return {
        coins: 0, best: 0, owned: [], look: Object.assign({}, GD.DEFAULT_LOOK), energy: 0, bossBeaten: false,
        done: {}, bestStats: {}, totalPops: 0, totalCoins: 0, rounds: 0, muted: false, musicOff: false
      };
    },
    load() {
      const d = S.defaults();
      try {
        const s = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (s && typeof s === 'object') {
          for (const k in d) if (k in s && typeof s[k] === typeof d[k] && s[k] !== null) d[k] = s[k];
          d.look = Object.assign({}, GD.DEFAULT_LOOK, (s.look && typeof s.look === 'object') ? s.look : {});
        }
      } catch (e) { /* storage unavailable: play without saving */ }
      if (!Array.isArray(d.owned)) d.owned = [];
      if (!d.done || Array.isArray(d.done)) d.done = {};
      if (!d.bestStats || Array.isArray(d.bestStats)) d.bestStats = {};
      for (const k in GD.DEFAULT_LOOK) {
        if (k === 'capBack') { d.look.capBack = !!d.look.capBack; continue; }
        const it = GD.itemById[d.look[k]];
        if (!it || it.slot !== k || !S.ownsIn(d, it.id)) d.look[k] = GD.DEFAULT_LOOK[k];
      }
      S.data = d;
    },
    ownsIn(d, id) {
      const it = GD.itemById[id];
      return !!it && (!it.price || d.owned.includes(id));
    },
    owns(id) { return S.ownsIn(S.data, id); },
    save() { try { localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { /* ignore */ } }
  };
})();
