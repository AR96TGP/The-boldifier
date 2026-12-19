// Object Builder: sculpt a defense object inside a GRID^3 cube grid.
import * as THREE from './three.module.min.js';
import { GRID, MATERIALS, ACCENT } from './data.js';
import { buildGeometry, bpStats } from './blueprint.js';
import { sfx } from './audio.js';

const H = (GRID - 1) / 2; // grid is centred on the origin

export class Builder {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3ede2);
    this.cubes = [];
    this.material = 0;
    this.erase = false;
    this.undo = [];
    this.onChange = null;
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xffffff, 0xd9cdb8, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(-6, 12, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    sun.shadow.normalBias = 0.03;
    s.add(sun);

    // base plate with one tile per column
    const plate = new THREE.Group();
    const a = new THREE.MeshLambertMaterial({ color: 0xf7f2e8 }), b = new THREE.MeshLambertMaterial({ color: 0xebe3d4 });
    const tg = new THREE.BoxGeometry(0.98, 0.12, 0.98);
    this.tiles = [];
    for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
      const t = new THREE.Mesh(tg, (x + z) % 2 ? b : a);
      t.position.set(x - H, -0.06, z - H); t.receiveShadow = true;
      t.userData = { x, z };
      plate.add(t); this.tiles.push(t);
    }
    const base = new THREE.Mesh(new THREE.BoxGeometry(GRID + 0.5, 0.3, GRID + 0.5), new THREE.MeshLambertMaterial({ color: 0xd8cbb4 }));
    base.position.y = -0.27; base.receiveShadow = true; plate.add(base);
    s.add(plate);
    // grid limit box
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(GRID, GRID, GRID)), new THREE.LineBasicMaterial({ color: 0x9aa7b5, transparent: true, opacity: 0.45 }));
    box.position.y = GRID / 2;
    s.add(box);

    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.position.set(-H, 0, -H);
    s.add(this.mesh);

    // tap marker (brief pulse on the cell you just touched)
    this.marker = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.04, 1.04), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, depthWrite: false }));
    s.add(this.marker);
    this.markerT = 0;
    this.raycaster = new THREE.Raycaster();
  }

  open(cubes) {
    this.cubes = (cubes || []).map(c => c.slice());
    this.undo = [];
    this.erase = false;
    this.rebuild();
  }

  rebuild() {
    this.mesh.geometry.dispose();
    this.mesh.geometry = buildGeometry(this.cubes, { gap: 0.03 });
    this.onChange?.(bpStats(this.cubes));
  }

  has(x, y, z) { return this.cubes.findIndex(c => c[0] === x && c[1] === y && c[2] === z); }

  tap(p, camera) {
    this.raycaster.setFromCamera({ x: p.nx, y: p.ny }, camera);
    const hits = this.raycaster.intersectObjects([this.mesh, ...this.tiles], false);
    if (!hits.length) return;
    const h = hits[0];
    if (h.object === this.mesh) {
      const n = h.face.normal;
      // point slightly inside the cube that was hit (mesh space)
      const lp = this.mesh.worldToLocal(h.point.clone());
      const inside = lp.clone().addScaledVector(n, -0.2);
      const cx = Math.round(inside.x), cy = Math.floor(inside.y), cz = Math.round(inside.z);
      if (this.erase) return this.removeAt(cx, cy, cz);
      return this.addAt(cx + Math.round(n.x), cy + Math.round(n.y), cz + Math.round(n.z));
    }
    const { x, z } = h.object.userData;
    if (this.erase) {
      // erase the top cube of that column
      let top = -1;
      for (const c of this.cubes) if (c[0] === x && c[2] === z) top = Math.max(top, c[1]);
      if (top >= 0) this.removeAt(x, top, z);
      return;
    }
    let y = 0;
    while (this.has(x, y, z) >= 0) y++;
    this.addAt(x, y, z);
  }

  addAt(x, y, z) {
    if (x < 0 || y < 0 || z < 0 || x >= GRID || y >= GRID || z >= GRID) { sfx('tap', { vol: 0.4, rate: 0.6 }); this.flash(x, y, z, 0xff4a4a); return; }
    if (this.has(x, y, z) >= 0) return;
    this.undo.push(this.cubes.map(c => c.slice()));
    if (this.undo.length > 60) this.undo.shift();
    this.cubes.push([x, y, z, this.material]);
    sfx('place', { vol: 0.8, rate: 0.95 + y * 0.05 + Math.random() * 0.06 });
    this.flash(x, y, z, ACCENT);
    this.rebuild();
  }

  removeAt(x, y, z) {
    const i = this.has(x, y, z);
    if (i < 0) return;
    this.undo.push(this.cubes.map(c => c.slice()));
    // removing a cube also removes anything floating above it in that column? keep simple: allow floating
    this.cubes.splice(i, 1);
    sfx('erase', { vol: 0.8, rate: 0.9 + Math.random() * 0.15 });
    this.flash(x, y, z, 0xffffff);
    this.rebuild();
  }

  paintAll(m) {
    if (!this.cubes.length) return;
    this.undo.push(this.cubes.map(c => c.slice()));
    for (const c of this.cubes) c[3] = m;
    this.rebuild();
  }

  undoLast() {
    if (!this.undo.length) return false;
    this.cubes = this.undo.pop();
    sfx('erase', { vol: 0.6, rate: 1.2 });
    this.rebuild();
    return true;
  }

  clear() {
    if (!this.cubes.length) return;
    this.undo.push(this.cubes.map(c => c.slice()));
    this.cubes = [];
    this.rebuild();
  }

  flash(x, y, z, color) {
    this.marker.position.set(x - H, y + 0.5, z - H);
    this.marker.material.color.setHex(color);
    this.markerT = 0.25;
  }

  frame(dt) {
    if (this.markerT > 0) {
      this.markerT -= dt;
      this.marker.material.opacity = Math.max(0, this.markerT / 0.25) * 0.45;
      this.marker.scale.setScalar(1 + (0.25 - this.markerT) * 0.6);
    } else this.marker.material.opacity = 0;
  }
}

export { MATERIALS };
