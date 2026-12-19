// Touch-first orbit camera + tap / drag routing.
import * as THREE from './three.module.min.js';

export class Orbit {
  constructor(camera, { target = new THREE.Vector3(), radius = 20, theta = 0.7, phi = 0.9, minR = 6, maxR = 40, minPhi = 0.3, maxPhi = 1.38 } = {}) {
    this.camera = camera;
    this.target = target.clone();
    this.radius = radius; this.theta = theta; this.phi = phi;
    this.minR = minR; this.maxR = maxR; this.minPhi = minPhi; this.maxPhi = maxPhi;
    this.vTheta = 0; this.vPhi = 0;
    this.goal = null;
    this.update(0);
  }
  rotate(dx, dy) {
    this.theta -= dx * 0.0085;
    this.phi = THREE.MathUtils.clamp(this.phi - dy * 0.0065, this.minPhi, this.maxPhi);
    this.vTheta = -dx * 0.0085; this.vPhi = -dy * 0.0065;
  }
  pan(dx, dy) {
    // move the target across the ground, relative to the camera's heading
    const k = this.radius * 0.0022;
    const sx = Math.cos(this.theta), sz = -Math.sin(this.theta);
    const fx = Math.sin(this.theta), fz = Math.cos(this.theta);
    this.target.x += (-dx * sx - dy * fx) * k;
    this.target.z += (-dx * sz - dy * fz) * k;
    const lim = this.panLimit ?? 0;
    this.target.x = THREE.MathUtils.clamp(this.target.x, -lim, lim);
    this.target.z = THREE.MathUtils.clamp(this.target.z, -lim, lim);
  }
  zoom(f) { this.radius = THREE.MathUtils.clamp(this.radius * f, this.minR, this.maxR); }
  animateTo(o) { this.goal = o; this.goalT = 0; }
  update(dt) {
    if (this.goal) {
      const k = 1 - Math.pow(0.0025, dt);
      for (const key of ['radius', 'theta', 'phi']) if (this.goal[key] !== undefined) this[key] += (this.goal[key] - this[key]) * k;
      if (this.goal.target) this.target.lerp(this.goal.target, k);
      this.goalT += dt;
      const near = ['radius', 'theta', 'phi'].every(key => this.goal[key] === undefined || Math.abs(this.goal[key] - this[key]) < 0.01);
      if (near || this.goalT > 2.5) this.goal = null;
    } else if (!this.held) {
      // gentle inertia after a flick
      this.theta += this.vTheta; this.phi = THREE.MathUtils.clamp(this.phi + this.vPhi, this.minPhi, this.maxPhi);
      const damp = Math.pow(0.002, dt);
      this.vTheta *= damp; this.vPhi *= damp;
    }
    const sp = Math.sin(this.phi);
    this.camera.position.set(
      this.target.x + this.radius * sp * Math.sin(this.theta),
      this.target.y + this.radius * Math.cos(this.phi),
      this.target.z + this.radius * sp * Math.cos(this.theta));
    this.camera.lookAt(this.target);
  }
}

// Routes pointer input: taps, captured drags (game objects) and camera gestures.
export class Input {
  constructor(el) {
    this.el = el;
    this.pointers = new Map();
    this.handler = null;   // { onDown(p)->bool capture, onDrag(p), onUp(p), onTap(p), orbit }
    this.captured = false;
    this.moved = false;
    this.pinchDist = 0;
    el.addEventListener('pointerdown', e => this.down(e));
    window.addEventListener('pointermove', e => this.move(e));
    window.addEventListener('pointerup', e => this.up(e));
    window.addEventListener('pointercancel', e => this.up(e, true));
    el.addEventListener('wheel', e => { e.preventDefault(); this.handler?.orbit?.zoom(e.deltaY > 0 ? 1.08 : 0.93); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  pt(e) {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, nx: ((e.clientX - r.left) / r.width) * 2 - 1, ny: -((e.clientY - r.top) / r.height) * 2 + 1, id: e.pointerId };
  }
  down(e) {
    if (!this.handler) return;
    this.el.setPointerCapture?.(e.pointerId);
    const p = this.pt(e);
    this.pointers.set(e.pointerId, { start: p, last: p });
    if (this.pointers.size === 1) {
      this.moved = false;
      this.captured = !!this.handler.onDown?.(p);
      if (this.handler.orbit) { this.handler.orbit.held = true; this.handler.orbit.vTheta = this.handler.orbit.vPhi = 0; this.handler.orbit.goal = null; }
    } else if (this.pointers.size === 2) {
      if (this.captured) { this.handler.onCancel?.(); this.captured = false; }
      this.moved = true;
      const [a, b] = [...this.pointers.values()];
      this.pinchDist = Math.hypot(a.last.x - b.last.x, a.last.y - b.last.y);
    }
  }
  move(e) {
    const rec = this.pointers.get(e.pointerId);
    if (!rec || !this.handler) return;
    const p = this.pt(e);
    const dx = p.x - rec.last.x, dy = p.y - rec.last.y;
    rec.last = p;
    if (this.pointers.size === 1) {
      if (!this.moved && Math.hypot(p.x - rec.start.x, p.y - rec.start.y) > 9) this.moved = true;
      if (!this.moved) return;
      if (this.captured) this.handler.onDrag?.(p);
      else this.handler.orbit?.rotate(dx, dy);
    } else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.last.x - b.last.x, a.last.y - b.last.y);
      if (this.pinchDist > 0 && d > 0) this.handler.orbit?.zoom(this.pinchDist / d);
      this.pinchDist = d;
      // two-finger drag pans (half the delta, since each finger reports it)
      this.handler.orbit?.pan(dx / 2, dy / 2);
    }
  }
  up(e, cancel = false) {
    const rec = this.pointers.get(e.pointerId);
    if (!rec) return;
    this.pointers.delete(e.pointerId);
    if (!this.handler) return;
    const p = this.pt(e);
    if (this.pointers.size === 0) {
      if (this.handler.orbit) this.handler.orbit.held = false;
      if (this.captured) { this.captured = false; cancel ? this.handler.onCancel?.() : this.handler.onUp?.(p); }
      else if (!this.moved && !cancel) this.handler.onTap?.(p);
      this.moved = false;
    }
  }
  reset() { this.pointers.clear(); this.captured = false; this.moved = false; }
}
