// A still picture of a frame drawn by the fold stage's own renderer: one shared
// off-screen canvas renders the scene and hands back a PNG data URL, so a page
// with many thumbnails uses a single WebGL context (Canvas2D without WebGL2).

import type { Frame } from '../anim';
import { buildScene, type Paint } from './scene';
import { GlRenderer } from './gl';
import { CanvasRenderer } from './canvas2d';
import { lookAt, mul, perspective, type Vec3 } from './math';

export interface SnapshotView {
  /** Turn of the camera about the vertical axis, degrees: 0 looks from the sheet's bottom edge, positive turns towards its right edge. */
  yaw: number;
  /** Tilt of the camera from straight above, degrees: 0 looks down on the table, 90 looks along it. */
  pitch: number;
}

let shared: { canvas: HTMLCanvasElement; renderer: GlRenderer | CanvasRenderer } | null = null;

function rendererFor(size: number): { canvas: HTMLCanvasElement; renderer: GlRenderer | CanvasRenderer } | null {
  if (typeof document === 'undefined') return null;
  if (!shared) {
    let canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    let renderer: GlRenderer | CanvasRenderer | null = GlRenderer.create(canvas);
    if (!renderer) {
      canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      renderer = CanvasRenderer.create(canvas);
    }
    if (!renderer) return null;
    shared = { canvas, renderer };
  }
  if (shared.canvas.width !== size) shared.canvas.width = shared.canvas.height = size;
  return shared;
}

/** The frame drawn square, `size` pixels, framed on its own 3D extent; null where no canvas can draw. */
export function snapshot(frame: Frame, paint: Paint, view: SnapshotView, size = 440): string | null {
  const r = rendererFor(size);
  if (!r) return null;
  const b = buildScene(frame, { paint });
  if (!Number.isFinite(b.min[0])) return null;
  const c: Vec3 = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
  const rad = Math.max(0.1, Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) / 2);
  const fov = 0.6;
  const dist = (rad / Math.tan(fov / 2)) * 1.05;
  // Above the table (+z), tilted by pitch and turned about the vertical by yaw.
  const yaw = (view.yaw * Math.PI) / 180;
  const pitch = (Math.min(85, Math.max(0, view.pitch)) * Math.PI) / 180;
  const dir: Vec3 = [Math.sin(pitch) * Math.sin(yaw), -Math.sin(pitch) * Math.cos(yaw), Math.cos(pitch)];
  const eye: Vec3 = [c[0] + dist * dir[0], c[1] + dist * dir[1], c[2] + dist * dir[2]];
  // Up on the picture: the table's far side, tipped up with the tilt.
  const up: Vec3 = [-Math.cos(pitch) * Math.sin(yaw), Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch)];
  const mvp = mul(perspective(fov, 1, dist * 0.05, dist * 4), lookAt(eye, c, up));
  r.renderer.draw(b, { mvp, xray: false, background: [0, 0, 0, 0] });
  // Read back in the same task as the draw, before the browser may clear the buffer.
  return r.canvas.toDataURL('image/png');
}
