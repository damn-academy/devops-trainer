// A small Canvas2D stage for solver poses and modular assemblies: triangles
// sorted back to front, flat shading, the two paper sides in their colours,
// orbit by drag or arrow keys, zoom by wheel or +/−, reset by 0. Used by
// fold.sim and fold.assembly, which show shapes the flat-state player does
// not draw (bent paper, polyhedra).

export type V3 = [number, number, number];

export interface Tri {
  a: V3;
  b: V3;
  c: V3;
  /** Fill of the side whose normal (counter-clockwise a→b→c) faces the viewer. */
  front: string;
  /** Fill of the other side. */
  back: string;
  /** Picking id (unit index), or -1. */
  id: number;
  /** Outline colour, or none. */
  stroke?: string;
  alpha?: number;
}

export interface Line3 {
  a: V3;
  b: V3;
  colour: string;
  width?: number;
  dash?: number[];
}

export interface Stage {
  canvas: HTMLCanvasElement;
  draw(tris: Tri[], lines?: Line3[]): void;
  /** Id of the triangle under a client point (top-most), or -1. */
  pick(x: number, y: number): number;
  setView(yaw: number, pitch: number, zoom?: number): void;
  /** Fit the camera to these points. */
  fit(points: V3[]): void;
  dispose(): void;
}

const light: V3 = norm([0.3, 0.5, 1]);

function norm(v: V3): V3 {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function shade(hex: string, k: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const f = (c: number) => Math.round(Math.min(255, c * k));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function createStage(host: HTMLElement, label: string, onChange?: () => void): Stage {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  canvas.tabIndex = 0;
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let yaw = -0.5;
  let pitch = 0.6;
  let zoom = 1;
  let centre: V3 = [0.5, 0.5, 0];
  let radius = 0.8;
  let last: { tris: Tri[]; lines: Line3[] } = { tris: [], lines: [] };
  let projected: { pts: [number, number][]; id: number; depth: number }[] = [];

  const project = (p: V3, w: number, h: number): [number, number, number] => {
    const x = p[0] - centre[0], y = p[1] - centre[1], z = p[2] - centre[2];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // Yaw about the vertical (z up in model space shown as screen y), then pitch.
    const x1 = cy * x - sy * y;
    const y1 = sy * x + cy * y;
    const y2 = cp * y1 - sp * z;
    const z2 = sp * y1 + cp * z;
    const s = (Math.min(w, h) / (2.2 * radius)) * zoom;
    return [w / 2 + x1 * s, h / 2 - z2 * s, y2];
  };

  const draw = (tris: Tri[], lines: Line3[] = []) => {
    last = { tris, lines };
    if (!ctx) return;
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 240;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const items = tris.map((t) => {
      const A = project(t.a, w, h), B = project(t.b, w, h), C = project(t.c, w, h);
      return { t, A, B, C, depth: (A[2] + B[2] + C[2]) / 3 };
    });
    // Larger depth = farther from the viewer (y2 grows into the screen).
    items.sort((p, q) => q.depth - p.depth);
    projected = [];
    for (const it of items) {
      const { t, A, B, C } = it;
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      // Screen y points down, so a counter-clockwise triangle seen from the front has negative area.
      const facing = area < 0;
      const n = norm(cross(sub(t.b, t.a), sub(t.c, t.a)));
      const lit = 0.55 + 0.45 * Math.abs(n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
      ctx.globalAlpha = t.alpha ?? 1;
      ctx.fillStyle = shade(facing ? t.front : t.back, lit);
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.lineTo(C[0], C[1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = t.stroke ?? ctx.fillStyle;
      ctx.lineWidth = t.stroke ? 1.2 : 0.6;
      ctx.stroke();
      projected.push({ pts: [[A[0], A[1]], [B[0], B[1]], [C[0], C[1]]], id: t.id, depth: it.depth });
    }
    ctx.globalAlpha = 1;
    for (const l of lines) {
      const A = project(l.a, w, h), B = project(l.b, w, h);
      ctx.strokeStyle = l.colour;
      ctx.lineWidth = l.width ?? 2;
      ctx.setLineDash(l.dash ?? []);
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };

  const redraw = () => {
    draw(last.tris, last.lines);
    onChange?.();
  };

  let drag: { x: number; y: number } | null = null;
  const down = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    yaw += (e.clientX - drag.x) * 0.01;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.clientY - drag.y) * 0.01));
    drag = { x: e.clientX, y: e.clientY };
    redraw();
  };
  const up = () => {
    drag = null;
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    zoom = Math.max(0.3, Math.min(5, zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    redraw();
  };
  const key = (e: KeyboardEvent) => {
    const k = e.key;
    if (k === 'ArrowLeft') yaw -= 0.15;
    else if (k === 'ArrowRight') yaw += 0.15;
    else if (k === 'ArrowUp') pitch = Math.max(-1.5, pitch - 0.15);
    else if (k === 'ArrowDown') pitch = Math.min(1.5, pitch + 0.15);
    else if (k === '+' || k === '=') zoom = Math.min(5, zoom * 1.15);
    else if (k === '-') zoom = Math.max(0.3, zoom / 1.15);
    else if (k === '0') {
      yaw = -0.5;
      pitch = 0.6;
      zoom = 1;
    } else return;
    e.preventDefault();
    redraw();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('keydown', key);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => draw(last.tris, last.lines)) : null;
  ro?.observe(canvas);

  return {
    canvas,
    draw,
    pick(x, y) {
      const r = canvas.getBoundingClientRect();
      const px = x - r.left, py = y - r.top;
      for (let i = projected.length - 1; i >= 0; i--) {
        const [a, b, c] = projected[i].pts;
        const s1 = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]);
        const s2 = (c[0] - b[0]) * (py - b[1]) - (c[1] - b[1]) * (px - b[0]);
        const s3 = (a[0] - c[0]) * (py - c[1]) - (a[1] - c[1]) * (px - c[0]);
        if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) return projected[i].id;
      }
      return -1;
    },
    setView(y, p, z) {
      yaw = y;
      pitch = p;
      if (z !== undefined) zoom = z;
      draw(last.tris, last.lines);
    },
    fit(points) {
      if (!points.length) return;
      const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
      for (const p of points)
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k], p[k]);
          hi[k] = Math.max(hi[k], p[k]);
        }
      centre = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
      radius = Math.max(0.05, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
    },
    dispose() {
      ro?.disconnect();
      canvas.remove();
    },
  };
}

function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Triangles of a solver pose, in the colours of the two paper sides. */
export function poseTris(pos: ArrayLike<number>, tris: ArrayLike<number>, startSide: string, otherSide: string): Tri[] {
  const out: Tri[] = [];
  for (let t = 0; t < tris.length / 3; t++) {
    const v = (k: number): V3 => {
      const i = 3 * tris[3 * t + k];
      return [pos[i], pos[i + 1], pos[i + 2]];
    };
    out.push({ a: v(0), b: v(1), c: v(2), front: startSide, back: otherSide, id: -1 });
  }
  return out;
}
