// Canvas2D fallback of the fold stage for browsers without WebGL2: the same
// buffers, projected on the CPU and painted back to front.

import type { SceneBuffers } from './scene';
import { project, type Mat4 } from './math';
import { css, type RGB } from './colors';

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;

  static create(canvas: HTMLCanvasElement): CanvasRenderer | null {
    const ctx = canvas.getContext('2d');
    return ctx ? new CanvasRenderer(ctx) : null;
  }

  private constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  draw(b: SceneBuffers, o: { mvp: Mat4; xray: boolean; background: [number, number, number, number] }): void {
    const c = this.ctx;
    const w = c.canvas.width;
    const h = c.canvas.height;
    c.clearRect(0, 0, w, h);
    if (o.background[3] > 0) {
      c.fillStyle = css([o.background[0], o.background[1], o.background[2]], o.background[3]);
      c.fillRect(0, 0, w, h);
    }
    const sx = (x: number) => ((x + 1) / 2) * w;
    const sy = (y: number) => ((1 - y) / 2) * h;
    type Tri = { pts: [number, number][]; depth: number; col: RGB; alpha: number };
    const tris: Tri[] = [];
    const push = (pos: Float32Array, front: Float32Array, back: Float32Array, alpha: number, bias: number) => {
      for (let i = 0; i + 8 < pos.length; i += 9) {
        const P = [0, 1, 2].map((k) => project(o.mvp, pos[i + k * 3], pos[i + k * 3 + 1], pos[i + k * 3 + 2]));
        const pts = P.map((p) => [sx(p[0]), sy(p[1])] as [number, number]);
        // Screen winding: counter-clockwise on screen (y down) means the front side faces the camera.
        const cr = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
        const src = cr < 0 ? front : back;
        tris.push({ pts, depth: (P[0][2] + P[1][2] + P[2][2]) / 3 - bias, col: [src[i], src[i + 1], src[i + 2]], alpha });
      }
    };
    for (const m of b.meshes) push(m.pos, m.front, m.back, o.xray ? Math.min(0.42, m.alpha) : m.alpha, 0);
    push(b.glow.pos, b.glow.front, b.glow.back, 1, 0.002);
    tris.sort((a, b2) => b2.depth - a.depth);
    for (const t of tris) {
      c.beginPath();
      c.moveTo(t.pts[0][0], t.pts[0][1]);
      c.lineTo(t.pts[1][0], t.pts[1][1]);
      c.lineTo(t.pts[2][0], t.pts[2][1]);
      c.closePath();
      c.fillStyle = css(t.col, t.alpha);
      c.strokeStyle = css(t.col, t.alpha);
      c.lineWidth = 0.6;
      c.fill();
      c.stroke();
    }
    c.lineWidth = 1;
    const L = b.lines;
    for (let i = 0; i + 5 < L.pos.length; i += 6) {
      const a = project(o.mvp, L.pos[i], L.pos[i + 1], L.pos[i + 2]);
      const d = project(o.mvp, L.pos[i + 3], L.pos[i + 4], L.pos[i + 5]);
      c.strokeStyle = css([L.col[i], L.col[i + 1], L.col[i + 2]], 0.55);
      c.beginPath();
      c.moveTo(sx(a[0]), sy(a[1]));
      c.lineTo(sx(d[0]), sy(d[1]));
      c.stroke();
    }
  }

  dispose(): void {}
}
