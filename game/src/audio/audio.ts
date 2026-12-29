// Procedural chiptune music and sound effects with the Web Audio API. No audio files.
// Each season has its own key, chords and tempo; melodies are generated from a seed so they
// repeat like a real tune (A A B A) and gently vary every few loops.
import { rng } from '../gfx/pixel';

type Wave = OscillatorType;
const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note → Hz

interface SeasonTune { root: number; scale: number[]; chords: number[][]; bpm: number; lead: Wave; bell: boolean }
const TUNES: SeasonTune[] = [
  // spring: C major, bright and bouncy
  { root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], bpm: 92, lead: 'square', bell: false },
  // summer: D major, warm
  { root: 62, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], bpm: 96, lead: 'triangle', bell: false },
  // autumn: A minor, wistful
  { root: 57, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], bpm: 84, lead: 'square', bell: false },
  // winter: E minor, slow with bells
  { root: 64, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [5, 8, 12], [0, 3, 7], [7, 10, 14]], bpm: 72, lead: 'sine', bell: true },
];

export class Audio {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  musicOn = true;
  sfxOn = true;
  season = 0;
  private nextTime = 0;
  private step = 0;
  private timer = 0;
  private melody: (number | null)[] = [];
  private loops = 0;
  private birdTimer = 0;
  ambient = true; // birds in spring/summer when the game runs

  constructor() {
    try {
      const s = JSON.parse(localStorage.getItem('hearthwood-audio') ?? '{}');
      if (s.music === false) this.musicOn = false;
      if (s.sfx === false) this.sfxOn = false;
    } catch { /* ignore */ }
  }

  private persist() {
    try { localStorage.setItem('hearthwood-audio', JSON.stringify({ music: this.musicOn, sfx: this.sfxOn })); } catch { /* ignore */ }
  }

  /** must be called from a user gesture */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = this.musicOn ? 0.32 : 0; this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = this.sfxOn ? 0.55 : 0; this.sfxBus.connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.makeMelody();
    this.nextTime = ctx.currentTime + 0.2;
    this.timer = window.setInterval(() => this.schedule(), 100);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
    });
  }

  setMusic(on: boolean) { this.musicOn = on; this.persist(); if (this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.3); }
  setSfx(on: boolean) { this.sfxOn = on; this.persist(); if (this.ctx) this.sfxBus.gain.value = on ? 0.55 : 0; }

  setSeason(s: number) {
    if (s === this.season) return;
    this.season = s;
    this.makeMelody();
  }

  // ------------------------------------------------------------ music
  private makeMelody() {
    const t = TUNES[this.season];
    const r = rng(1000 + this.season * 77 + Math.floor(this.loops / 4));
    // a 2-bar motif (16 eighth notes), then build A A' B A (64 steps)
    const motif = (variation: number): (number | null)[] => {
      const out: (number | null)[] = [];
      let deg = 2 + Math.floor(r() * 3);
      for (let i = 0; i < 16; i++) {
        const strong = i % 4 === 0;
        if (!strong && r() < 0.45) { out.push(null); continue; }
        deg += Math.floor(r() * 3) - 1 + (variation && i > 11 ? 1 : 0);
        deg = Math.max(0, Math.min(9, deg));
        out.push(deg);
      }
      if (variation === 2) out[15] = 0;
      return out;
    };
    const A = motif(0), A2 = motif(1), B = motif(0);
    this.melody = [...A, ...A2, ...B, ...A.slice(0, 15), 0].map((d) =>
      d === null ? null : t.root + 12 + t.scale[d % 5] + 12 * Math.floor(d / 5));
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = TUNES[this.season];
    const eighth = 60 / t.bpm / 2;
    while (this.nextTime < ctx.currentTime + 0.3) {
      if (this.musicOn) this.playStep(this.step, this.nextTime, eighth, t);
      this.nextTime += eighth;
      this.step++;
      if (this.step % 64 === 0) { this.loops++; if (this.loops % 4 === 0) this.makeMelody(); }
    }
    // ambient birdsong
    if (this.ambient && this.sfxOn && this.season < 2) {
      this.birdTimer -= 0.1;
      if (this.birdTimer <= 0) { this.birdTimer = 5 + Math.random() * 9; this.bird(); }
    }
  }

  private playStep(step: number, time: number, eighth: number, t: SeasonTune) {
    const bar = Math.floor(step / 8) % 4;
    const chord = t.chords[bar];
    const inBar = step % 8;
    // bass on beats 1 and 3
    if (inBar === 0 || inBar === 4) this.tone(NOTE(t.root - 24 + chord[0] + (inBar === 4 ? 7 : 0)), time, eighth * 3.5, 'triangle', 0.22, this.musicBus);
    // soft arpeggio
    const arp = chord[[0, 1, 2, 1][inBar % 4]];
    this.tone(NOTE(t.root + arp), time, eighth * 0.9, t.bell ? 'sine' : 'square', t.bell ? 0.05 : 0.025, this.musicBus, 2400);
    // melody
    const m = this.melody[step % 64];
    if (m !== null && m !== undefined) {
      this.tone(NOTE(m), time, eighth * 1.8, t.lead, t.lead === 'square' ? 0.05 : 0.09, this.musicBus, 3200);
      if (t.bell && step % 2 === 0) this.tone(NOTE(m + 12), time, eighth * 4, 'sine', 0.025, this.musicBus);
    }
  }

  private tone(freq: number, time: number, dur: number, type: Wave, vol: number, bus: AudioNode, lowpass = 0, slideTo = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    let node: AudioNode = o;
    if (lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass; o.connect(f); node = f; }
    node.connect(g); g.connect(bus);
    o.start(time); o.stop(time + dur + 0.05);
  }

  private noiseHit(time: number, dur: number, vol: number, type: BiquadFilterType, freq: number, freqEnd = 0) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, time);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, time + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus);
    src.start(time, Math.random() * 0.5); src.stop(time + dur + 0.05);
  }

  private bird() {
    const ctx = this.ctx!;
    let t = ctx.currentTime;
    const base = 2200 + Math.random() * 1400;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      this.tone(base, t, 0.08, 'sine', 0.025, this.sfxBus, 0, base * (1.3 + Math.random() * 0.4));
      t += 0.1 + Math.random() * 0.06;
    }
  }

  // ------------------------------------------------------------ sound effects
  play(name: 'click' | 'place' | 'road' | 'dig' | 'coin' | 'upgrade' | 'rank' | 'clear' | 'season' | 'error' | 'bell' | 'magic' | 'goal') {
    const ctx = this.ctx;
    if (!ctx || !this.sfxOn) return;
    const t = ctx.currentTime + 0.01;
    const B = this.sfxBus;
    switch (name) {
      case 'click': this.tone(990, t, 0.05, 'square', 0.04, B, 3000); break;
      case 'place':
        this.tone(170, t, 0.18, 'sine', 0.35, B, 0, 55);
        this.noiseHit(t, 0.12, 0.25, 'lowpass', 900);
        this.tone(660, t + 0.08, 0.08, 'triangle', 0.06, B);
        break;
      case 'road': this.noiseHit(t, 0.06, 0.12, 'bandpass', 1800); break;
      case 'dig': this.noiseHit(t, 0.14, 0.2, 'lowpass', 700, 200); this.tone(120, t, 0.12, 'sine', 0.2, B, 0, 60); break;
      case 'coin': this.tone(1320, t, 0.08, 'square', 0.05, B, 4000); this.tone(1760, t + 0.07, 0.18, 'square', 0.05, B, 4000); break;
      case 'goal': [72, 76, 79].forEach((n, i) => this.tone(NOTE(n), t + i * 0.08, 0.25, 'triangle', 0.12, B)); this.tone(NOTE(84), t + 0.24, 0.4, 'square', 0.04, B, 3000); break;
      case 'upgrade': [60, 64, 67, 72].forEach((n, i) => this.tone(NOTE(n + 12), t + i * 0.07, 0.3, 'triangle', 0.12, B)); break;
      case 'rank':
        [[60, 0], [64, 0.15], [67, 0.3], [72, 0.45], [67, 0.7], [72, 0.85]].forEach(([n, d]) => {
          this.tone(NOTE(n + 12), t + d, 0.35, 'square', 0.05, B, 3500);
          this.tone(NOTE(n), t + d, 0.35, 'triangle', 0.12, B);
        });
        this.tone(NOTE(84), t + 1.0, 1.0, 'triangle', 0.12, B);
        break;
      case 'clear':
        for (let i = 0; i < 5; i++) { this.noiseHit(t + i * 0.12, 0.25, 0.18, 'lowpass', 1600, 300); this.tone(140 - i * 10, t + i * 0.12, 0.1, 'sine', 0.15, B, 0, 70); }
        break;
      case 'season': [79, 76, 72, 74, 79].forEach((n, i) => this.tone(NOTE(n), t + i * 0.16, 0.6, 'sine', 0.08, B)); break;
      case 'error': this.tone(330, t, 0.1, 'square', 0.05, B, 1500); this.tone(247, t + 0.1, 0.16, 'square', 0.05, B, 1500); break;
      case 'bell': [88, 84, 88].forEach((n, i) => this.tone(NOTE(n), t + i * 0.18, 0.7, 'sine', 0.09, B)); break;
      case 'magic': for (let i = 0; i < 8; i++) this.tone(NOTE(84 + [0, 4, 7, 11, 12, 16, 19, 24][i]), t + i * 0.05, 0.3, 'sine', 0.05, B); break;
    }
  }
}

export const audio = new Audio();
