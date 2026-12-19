// Blueprint helpers: stats, footprint, rotation and merged geometry.
import * as THREE from './three.module.min.js';
import { GRID, MATERIALS } from './data.js';

export function bpStats(cubes) {
  let hp = 0, cost = 0;
  const cols = new Map();
  for (const [x, y, z, m] of cubes) {
    hp += MATERIALS[m].hp;
    cost += MATERIALS[m].cost;
    cols.set(x + ',' + z, true);
  }
  let minX = 9, maxX = -1, minZ = 9, maxZ = -1;
  for (const k of cols.keys()) {
    const [x, z] = k.split(',').map(Number);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const w = cubes.length ? maxX - minX + 1 : 0;
  const d = cubes.length ? maxZ - minZ + 1 : 0;
  return { hp, cost, count: cubes.length, tiles: cols.size, w, d };
}

// Rotate cubes r quarter turns around the grid centre.
export function rotateCubes(cubes, r) {
  let out = cubes.map(c => c.slice());
  for (let i = 0; i < ((r % 4) + 4) % 4; i++) {
    out = out.map(([x, y, z, m]) => [GRID - 1 - z, y, x, m]);
  }
  return out;
}

// Columns (local x,z) the blueprint covers, after rotation.
export function footprint(cubes, r = 0) {
  const set = new Set();
  for (const [x, , z] of rotateCubes(cubes, r)) set.add(x + ',' + z);
  return [...set].map(k => k.split(',').map(Number));
}

const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], shade: 0.86 },
  { n: [-1, 0, 0], v: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], shade: 0.86 },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0 },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.6 },
  { n: [0, 0, 1], v: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], shade: 0.93 },
  { n: [0, 0, -1], v: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], shade: 0.93 },
];

// One merged BufferGeometry, only exposed faces, vertex colours per material.
// Cube (x,y,z) spans [x-0.5,x+0.5] x [y,y+1] x [z-0.5,z+0.5] in local space.
export function buildGeometry(cubes, { gap = 0.035, tint = null } = {}) {
  const occ = new Set(cubes.map(([x, y, z]) => x + ',' + y + ',' + z));
  const pos = [], nor = [], col = [], idx = [];
  const c = new THREE.Color();
  let vi = 0;
  for (const [x, y, z, m] of cubes) {
    c.setHex(tint ?? MATERIALS[m].color);
    // tiny per-cube variation so walls read as cubes
    const v = 1 + (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) % 7) / 260;
    for (const f of FACES) {
      const [nx, ny, nz] = f.n;
      if (occ.has((x + nx) + ',' + (y + ny) + ',' + (z + nz))) continue;
      for (const [a, b, d] of f.v) {
        pos.push(x - 0.5 + gap + a * (1 - 2 * gap), y + gap + b * (1 - 2 * gap), z - 0.5 + gap + d * (1 - 2 * gap));
        nor.push(nx, ny, nz);
        col.push(c.r * v, c.g * v, c.b * v);
      }
      idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
      vi += 4;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

export function sanitizeCubes(cubes) {
  const seen = new Set();
  const out = [];
  for (const c of cubes || []) {
    if (!Array.isArray(c) || c.length < 4) continue;
    const [x, y, z, m] = c.map(n => n | 0);
    if (x < 0 || y < 0 || z < 0 || x >= GRID || y >= GRID || z >= GRID || m < 0 || m > 2) continue;
    const k = x + ',' + y + ',' + z;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([x, y, z, m]);
  }
  return out;
}
