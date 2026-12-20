// Touch + mouse input: tap, one-finger drag (pan or paint), two-finger pinch zoom, mouse wheel.
export interface InputHandlers {
  tap(x: number, y: number): void;
  /** decide what a drag starting at (x,y) does */
  dragStart(x: number, y: number): 'pan' | 'paint' | 'ghost';
  drag(x: number, y: number, dx: number, dy: number, mode: 'pan' | 'paint' | 'ghost'): void;
  dragEnd(): void;
  pinch(factor: number, cx: number, cy: number, panDx: number, panDy: number): void;
  pinchEnd(): void;
  wheel(dir: number, x: number, y: number): void;
}

export function attachInput(canvas: HTMLCanvasElement, h: InputHandlers) {
  const dpr = () => window.devicePixelRatio || 1;
  const pts = new Map<number, { x: number; y: number; sx: number; sy: number }>();
  let mode: 'none' | 'pending' | 'pan' | 'paint' | 'ghost' | 'pinch' = 'none';
  let pinchStart = 0, pinchMid = { x: 0, y: 0 };
  const pos = (e: PointerEvent) => ({ x: e.clientX * dpr(), y: e.clientY * dpr() });

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    pts.set(e.pointerId, { ...p, sx: p.x, sy: p.y });
    if (pts.size === 1) mode = 'pending';
    else if (pts.size === 2) {
      if (mode === 'paint' || mode === 'ghost') h.dragEnd();
      mode = 'pinch';
      const [a, b] = [...pts.values()];
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      pinchMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const n = pos(e);
    const dx = n.x - p.x, dy = n.y - p.y;
    p.x = n.x; p.y = n.y;
    if (mode === 'pending') {
      if (Math.hypot(n.x - p.sx, n.y - p.sy) > 10 * dpr()) {
        mode = h.dragStart(p.sx, p.sy);
        h.drag(n.x, n.y, n.x - p.sx, n.y - p.sy, mode);
      }
    } else if (mode === 'pan' || mode === 'paint' || mode === 'ghost') {
      h.drag(n.x, n.y, dx, dy, mode);
    } else if (mode === 'pinch' && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      h.pinch(d / pinchStart, mid.x, mid.y, mid.x - pinchMid.x, mid.y - pinchMid.y);
      pinchMid = mid;
    }
  });

  const up = (e: PointerEvent) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    pts.delete(e.pointerId);
    if (mode === 'pending' && pts.size === 0) h.tap(p.x, p.y);
    else if ((mode === 'paint' || mode === 'ghost') && pts.size === 0) h.dragEnd();
    if (mode === 'pinch') {
      h.pinchEnd();
      if (pts.size === 1) {
        const [q] = [...pts.values()];
        q.sx = q.x; q.sy = q.y;
        mode = 'pan';
        return;
      }
    }
    if (pts.size === 0) mode = 'none';
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    h.wheel(Math.sign(e.deltaY), e.clientX * dpr(), e.clientY * dpr());
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
