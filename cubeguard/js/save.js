// Local save: blueprints, layout and progress live in localStorage.
import { STARTERS, START_BUDGET } from './data.js';
import { sanitizeCubes } from './blueprint.js';

const KEY = 'cubeguard_save_v1';

function fresh() {
  return {
    v: 1,
    blueprints: STARTERS.map((s, i) => ({ id: 'bp' + (i + 1), name: s.name, cubes: s.cubes.map(c => c.slice()) })),
    placed: [],          // { uid, bp, gx, gz, rot }
    wave: 1,
    budget: START_BUDGET,
    best: 0,             // highest wave survived
    muted: false,
    musicVol: 0.55,
    nextId: 3,
    tutorial: true,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = Object.assign(fresh(), JSON.parse(raw));
    s.blueprints = (s.blueprints || []).filter(b => b && b.id).map(b => ({ id: String(b.id), name: String(b.name || 'Block').slice(0, 16), cubes: sanitizeCubes(b.cubes) }));
    const ids = new Set(s.blueprints.map(b => b.id));
    s.placed = (s.placed || []).filter(p => p && ids.has(p.bp)).map((p, i) => ({ uid: p.uid || 'p' + i + '_' + Date.now(), bp: p.bp, gx: p.gx | 0, gz: p.gz | 0, rot: (p.rot | 0) & 3 }));
    s.wave = Math.max(1, s.wave | 0);
    s.budget = Math.max(START_BUDGET, s.budget | 0);
    s.best = Math.max(0, s.best | 0);
    return s;
  } catch (e) {
    return fresh();
  }
}

export function writeSave(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or private mode */ }
}

export function resetSave() {
  const s = fresh();
  writeSave(s);
  return s;
}
