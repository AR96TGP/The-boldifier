/* Glam Dash: sound effects and music.
   Sounds and music are ElevenLabs recordings in audio/. If a file can't load, a synthesized
   version of the same sound plays instead, so the game is never silent by accident. */
(function () {
  /* per-sound volume; sounds marked in VARY get a small random pitch so repeats don't feel robotic */
  const SFX = { pop: 0.8, coin: 0.5, gem: 0.55, hurt: 0.95, dash: 0.6, whoosh: 0.5, blast: 0.85, boom: 0.7, warn: 0.4,
    click: 0.5, buy: 0.8, nope: 0.65, ready: 0.75, heart: 0.75, hit: 0.85, banner: 0.55, win: 0.9, ko: 0.85, rembe: 0.9 };
  /* long sounds that should wait for their file rather than fall back to a synth blip */
  const WAIT = { rembe: 1 };
  const VARY = { pop: 1, coin: 1, gem: 1, hit: 1, dash: 1, boom: 1, click: 1, hurt: 1 };
  /* one track per world plus the menu and boss themes; loop = [start, end] in seconds, bar-aligned */
  const MUSIC = {
    menu: [4, 125.26617], meadow: [16, 108.89687], boss: [30, 102.0],
    coral: [7.4804, 127.4804], grotto: [13.3680, 114.0823], frost: [42.7119, 132.2034], neon: [6.3660, 112.5955],
    boss_coral: [10.8527, 116.9397], boss_grotto: [5.5608, 115.2751], boss_frost: [52.0614, 112.0614], boss_neon: [9.8162, 174.8162]
  };
  /* full volume for each slider; the settings page scales these */
  const MUSIC_VOL = 0.5, SFX_VOL = 0.9;

  const raw = {}, bufs = {}, last = {}, live = {}, cancelled = {};
  let want = null, cur = null, duck = false, voices = 0;
  const fetchFile = f => (raw[f] = raw[f] || fetch('audio/' + f + '.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  /* start downloading straight away so sounds are ready by the first tap */
  Object.keys(SFX).forEach(fetchFile);
  fetchFile('music_menu');

  const A = GD.Audio = {
    ctx: null, out: null, sfx: null, mus: null, nb: null,
    init() {
      if (A.ctx) { if (A.ctx.state !== 'running' && !document.hidden) A.ctx.resume().catch(() => {}); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const c = A.ctx = new AC();
        A.out = c.createGain(); A.out.connect(c.destination);
        A.sfx = c.createGain(); A.sfx.gain.value = SFX_VOL; A.sfx.connect(A.out);
        A.mus = c.createGain(); A.mus.connect(A.out);
        applyGains(true);
        /* iPhone: a silent one-sample sound inside the tap unlocks audio for the rest of the visit */
        const blip = c.createBufferSource(); blip.buffer = c.createBuffer(1, 1, 22050); blip.connect(c.destination); blip.start(0);
        const len = Math.floor(c.sampleRate * 0.6);
        A.nb = c.createBuffer(1, len, c.sampleRate);
        const d = A.nb.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        Object.keys(SFX).forEach(n => load(n));
        /* music: the menu first, then the chosen world's two themes; other worlds load when picked */
        const w = GD.worldById[(GD.Save.data && GD.Save.data.world) || 'meadow'] || GD.WORLDS[0];
        load('music_menu').then(() => load('music_' + w.music)).then(() => load('music_' + w.bossMusic));
      } catch (e) { A.ctx = null; }
    },
    /* kept for older callers: re-reads the saved settings */
    mute() { applyGains(); },
    settings() { applyGains(); },
    /* name: 'menu', a world id such as 'meadow', 'boss', or null for silence */
    music(name) { want = name || null; if (A.ctx) startMusic(); },
    /* start fetching a track early (when a world is picked) so it is ready by the time the round starts */
    prefetch(name) { if (!name) return; if (A.ctx) { if (!bufs['m:' + name]) load('music_' + name); } else fetchFile('music_' + name); },
    duck(on) { duck = !!on; applyGains(); },
    /* for testing: what is loaded and playing */
    _state: () => ({ ctx: A.ctx && A.ctx.state, loaded: Object.keys(bufs), music: cur && cur.name, want, voices }),
    play(n) {
      const c = A.ctx; if (!c || document.hidden) return;
      const now = c.currentTime;
      if (last[n] && now - last[n] < 0.045) return;
      last[n] = now;
      const b = bufs[n];
      if (b) {
        if (voices > 20) return;
        const s = c.createBufferSource(), g = c.createGain();
        s.buffer = b;
        if (VARY[n]) s.playbackRate.value = 0.94 + Math.random() * 0.12;
        g.gain.value = SFX[n];
        s.connect(g); g.connect(A.sfx);
        voices++; s.onended = () => { voices--; if (live[n] && live[n].s === s) delete live[n]; };
        if (WAIT[n]) live[n] = { s, g };
        s.start(now);
        return;
      }
      if (WAIT[n]) { load(n).then(() => { if (bufs[n] && !cancelled[n]) { last[n] = 0; A.play(n); } }); return; }
      synth(n);
    },
    /* fade out a long sound (the studio theme) over t seconds; also stops it starting if it is still loading */
    fadeOut(n, t) {
      cancelled[n] = 1;
      const v = live[n]; if (!v || !A.ctx) return;
      const now = A.ctx.currentTime;
      v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now);
      v.g.gain.linearRampToValueAtTime(0, now + t);
      try { v.s.stop(now + t + 0.05); } catch (e) { /* already stopped */ }
      delete live[n];
    },
    tone(f, dur, type, vol, slide, delay) {
      const c = A.ctx; if (!c) return;
      const t = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(A.sfx);
      o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur, vol, freq, type, delay) {
      const c = A.ctx; if (!c || !A.nb) return;
      const t = c.currentTime + (delay || 0);
      const s = c.createBufferSource(); s.buffer = A.nb;
      const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq || 1000;
      const g = c.createGain();
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(A.sfx);
      s.start(t); s.stop(t + dur + 0.05);
    }
  };

  function decode(ab) {
    return new Promise(res => {
      try {
        const p = A.ctx.decodeAudioData(ab, res, () => res(null));
        if (p && p.catch) p.catch(() => res(null));
      } catch (e) { res(null); }
    });
  }
  function load(f) {
    const key = f.replace(/^music_/, '');
    return fetchFile(f).then(ab => (ab ? decode(ab) : null)).then(b => {
      if (!b) return;
      bufs[f.startsWith('music_') ? 'm:' + key : key] = b;
      if (f.startsWith('music_') && want === key && (!cur || cur.name !== key)) startMusic();
    });
  }

  /* iPhone (iOS 17+): with sound on, play even when the ring/silent switch is on silent.
     With music off or all sound off, mix with her own music instead of stopping it. */
  function audioSession() {
    const d = GD.Save.data || {};
    try { if (navigator.audioSession) navigator.audioSession.type = (d.muted || d.musicOff) ? 'ambient' : 'playback'; } catch (e) { /* not supported */ }
  }
  function applyGains(instant) {
    audioSession();
    if (!A.ctx) return;
    const d = GD.Save.data || {}, p = GD.Save.prefs || {}, t = A.ctx.currentTime;
    const mv = p.musicVol === undefined ? 0.9 : p.musicVol, sv = p.sfxVol === undefined ? 1 : p.sfxVol;
    const out = d.muted ? 0 : 1, mus = d.musicOff ? 0 : MUSIC_VOL * mv * mv * (duck ? 0.35 : 1), fx = SFX_VOL * sv * sv;
    if (instant) { A.out.gain.value = out; A.mus.gain.value = mus; A.sfx.gain.value = fx; return; }
    A.out.gain.setTargetAtTime(out, t, 0.04);
    A.mus.gain.setTargetAtTime(mus, t, 0.15);
    A.sfx.gain.setTargetAtTime(fx, t, 0.04);
  }

  function startMusic() {
    const c = A.ctx, t = c.currentTime;
    if (cur && cur.name === want) return;
    if (cur) {
      const o = cur; cur = null;
      o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + 0.7);
      try { o.src.stop(t + 0.75); } catch (e) { /* already stopped */ }
    }
    if (!want) return;
    const b = bufs['m:' + want];
    if (!b) { load('music_' + want); return; } /* starts as soon as it has loaded */
    const s = c.createBufferSource(), g = c.createGain(), L = MUSIC[want] || [0, b.duration];
    s.buffer = b; s.loop = true;
    s.loopStart = Math.min(L[0], b.duration - 1); s.loopEnd = Math.min(L[1], b.duration);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.8);
    s.connect(g); g.connect(A.mus); s.start(t);
    cur = { name: want, src: s, g };
  }

  /* stop all sound while the page is in the background */
  document.addEventListener('visibilitychange', () => {
    if (!A.ctx) return;
    if (document.hidden) A.ctx.suspend().catch(() => {});
    else A.ctx.resume().catch(() => {});
  });
  /* iPhone only treats some events as a real tap for audio, and a call or another app can interrupt it:
     every tap tries to start or resume */
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, () => A.init(), { passive: true, capture: true }));

  function synth(n) {
    const T = A.tone, N = A.noise;
    switch (n) {
      case 'pop': T(520, 0.12, 'sine', 0.28, 2.4); T(900, 0.08, 'triangle', 0.12, 1.6, 0.03); break;
      case 'coin': T(988, 0.07, 'square', 0.08); T(1319, 0.14, 'square', 0.08, 1, 0.06); break;
      case 'gem': T(1175, 0.09, 'triangle', 0.16); T(1568, 0.09, 'triangle', 0.14, 1, 0.05); T(2093, 0.16, 'triangle', 0.12, 1, 0.1); break;
      case 'hurt': T(240, 0.3, 'sawtooth', 0.2, 0.45); N(0.15, 0.15, 900); break;
      case 'dash': N(0.22, 0.22, 2600, 'bandpass'); T(400, 0.18, 'sine', 0.1, 2.5); break;
      case 'whoosh': N(0.3, 0.14, 1400, 'bandpass'); break;
      case 'blast': N(0.6, 0.35, 700); T(140, 0.6, 'sine', 0.35, 0.3); T(880, 0.4, 'triangle', 0.12, 2, 0.05); break;
      case 'boom': N(0.45, 0.35, 450); T(95, 0.4, 'sine', 0.35, 0.4); break;
      case 'warn': T(660, 0.07, 'square', 0.05); break;
      case 'click': T(720, 0.05, 'triangle', 0.14); break;
      case 'buy': [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.12, 'triangle', 0.14, 1, i * 0.07)); break;
      case 'nope': T(300, 0.12, 'square', 0.08, 0.8); T(220, 0.16, 'square', 0.08, 0.8, 0.1); break;
      case 'ready': [880, 1109, 1319].forEach((f, i) => T(f, 0.14, 'triangle', 0.14, 1, i * 0.06)); break;
      case 'heart': T(660, 0.1, 'sine', 0.2); T(990, 0.18, 'sine', 0.18, 1, 0.08); break;
      case 'hit': T(180, 0.2, 'square', 0.2, 0.5); N(0.2, 0.25, 1200); break;
      case 'banner': T(523, 0.1, 'triangle', 0.12); T(784, 0.16, 'triangle', 0.12, 1, 0.08); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.22, 'triangle', 0.16, 1, i * 0.1)); break;
      case 'ko': [440, 370, 311, 262].forEach((f, i) => T(f, 0.2, 'triangle', 0.15, 1, i * 0.12)); break;
    }
  }
})();
