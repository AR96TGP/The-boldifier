/* Glam Dash: synthesized sound effects (no audio files needed) */
(function () {
  const last = {};
  const A = GD.Audio = {
    ctx: null, out: null, nb: null,
    init() {
      if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        A.ctx = new AC();
        A.out = A.ctx.createGain();
        A.out.gain.value = GD.Save.data.muted ? 0 : 0.5;
        A.out.connect(A.ctx.destination);
        const len = Math.floor(A.ctx.sampleRate * 0.6);
        A.nb = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
        const d = A.nb.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { A.ctx = null; }
    },
    mute(m) { if (A.out) A.out.gain.value = m ? 0 : 0.5; },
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
      o.connect(g); g.connect(A.out);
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
      s.connect(f); f.connect(g); g.connect(A.out);
      s.start(t); s.stop(t + dur + 0.05);
    },
    play(n) {
      if (!A.ctx) return;
      const now = A.ctx.currentTime;
      if (last[n] && now - last[n] < 0.04) return;
      last[n] = now;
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
  };
})();
