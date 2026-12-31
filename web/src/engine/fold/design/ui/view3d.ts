// A small 3D stage for the solid models of module 16: flat-shaded polygons
// sorted back to front on a Canvas 2D, an orbit camera (drag or arrow keys
// to turn, wheel or +/− to zoom). The fold engine's WebGL renderer is for
// folded paper; these few dozen faces need no more than this.

import { h } from '../../../../core/dom';
import { t, bi } from '../../../../core/i18n';
import type { V3 } from '../solids';

export interface Face { pts: V3[]; fill: string; stroke?: string; tag?: string }

export function stage3d(label: string): { el: HTMLElement; canvas: HTMLCanvasElement; draw(faces: Face[]): void; pick(x: number, y: number): string | undefined; dispose(): void } {
  const canvas = h('canvas.fd-3d', { width: 640, height: 420, role: 'img', 'aria-label': label, tabindex: 0 }) as HTMLCanvasElement;
  let yaw = -0.7, pitch = 0.6, zoom = 1;
  let faces: Face[] = [];
  let projected: { poly: [number, number][]; tag?: string }[] = [];
  const el = h('div.fd-3d-wrap', {}, canvas, h('p.fd-hint', {}, t(bi('Перетащите модель мышью, чтобы повернуть её; колесо мыши или клавиши + и − приближают и отдаляют модель.', 'Drag the model to turn it; the mouse wheel or the + and − keys zoom in and out.'))));
  const draw = (fs: Faces) => { faces = fs; render(); };
  type Faces = Face[];
  function render() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!faces.length) return;
    const all = faces.flatMap((f) => f.pts);
    const c: V3 = [0, 1, 2].map((k) => (Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2) as V3;
    const span = Math.max(...[0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k]))), 1e-6);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const view = (p: V3): V3 => {
      const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
      const x1 = x * cy - y * sy, y1 = x * sy + y * cy;
      return [x1, y1 * cp - z * sp, y1 * sp + z * cp]; // x right, y depth, z up
    };
    const k = (Math.min(W, H) * 0.8 * zoom) / span;
    const list = faces.map((f) => {
      const v = f.pts.map(view);
      const depth = v.reduce((s, p) => s + p[1], 0) / v.length;
      const a = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]];
      const b = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const nl = Math.hypot(n[0], n[1], n[2]) || 1;
      const light = Math.abs((n[0] * -0.3 + n[1] * -0.6 + n[2] * 0.75) / nl);
      return { f, v, depth, light };
    });
    list.sort((p, q) => q.depth - p.depth);
    projected = [];
    for (const { f, v, light } of list) {
      const poly = v.map((p): [number, number] => [W / 2 + p[0] * k, H / 2 - p[2] * k]);
      ctx.beginPath();
      poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.fill();
      ctx.fillStyle = `rgba(0,0,0,${(0.35 * (1 - light)).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = f.stroke ?? 'rgba(40,40,60,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      projected.push({ poly, tag: f.tag });
    }
  }
  let drag: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
  const onMove = (e: PointerEvent) => {
    if (!drag) return;
    yaw += (e.clientX - drag.x) * 0.01;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.clientY - drag.y) * 0.01));
    drag = { x: e.clientX, y: e.clientY };
    render();
  };
  const onUp = () => { drag = null; };
  const onWheel = (e: WheelEvent) => { e.preventDefault(); zoom = Math.max(0.3, Math.min(4, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); render(); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') yaw -= 0.1;
    else if (e.key === 'ArrowRight') yaw += 0.1;
    else if (e.key === 'ArrowUp') pitch = Math.max(-1.5, pitch - 0.1);
    else if (e.key === 'ArrowDown') pitch = Math.min(1.5, pitch + 0.1);
    else if (e.key === '+' || e.key === '=') zoom = Math.min(4, zoom * 1.1);
    else if (e.key === '-') zoom = Math.max(0.3, zoom / 1.1);
    else return;
    e.preventDefault();
    render();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('keydown', onKey);
  const pick = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    const px = ((x - r.left) / r.width) * canvas.width, py = ((y - r.top) / r.height) * canvas.height;
    for (let i = projected.length - 1; i >= 0; i--) {
      const p = projected[i].poly;
      let inside = false;
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > py !== p[b][1] > py && px < ((p[b][0] - p[a][0]) * (py - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]) inside = !inside;
      if (inside) return projected[i].tag;
    }
    return undefined;
  };
  return { el, canvas, draw, pick, dispose() { canvas.removeEventListener('wheel', onWheel); } };
}
