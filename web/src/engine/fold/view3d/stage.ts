// The fold stage: a canvas with an orbit camera that draws frames of the
// paper. Drag orbits, the wheel and pinch zoom; the player adds keyboard
// control through the public methods. WebGL2 when available, Canvas2D
// otherwise.

import type { Frame } from '../anim';
import type { FlatState } from '../types';
import { buildCreaseView, buildScene, type Paint, type SceneBuffers } from './scene';
import { GlRenderer } from './gl';
import { CanvasRenderer } from './canvas2d';
import { lookAt, mul, perspective, type Vec3 } from './math';

export interface StageOptions {
  paint: Paint;
  /** Start tilted so that folds read as 3D (build mode), or straight from above (diagram thumbnails). */
  tilt?: boolean;
  /** Force the Canvas2D renderer (tests, very old browsers). */
  canvas2d?: boolean;
  /** Accessible name of the canvas. */
  label?: string;
}

interface Camera {
  yaw: number;
  pitch: number;
  zoom: number;
}

const DEFAULT_PITCH = -0.5;

export class Stage {
  readonly el: HTMLDivElement;
  canvas: HTMLCanvasElement;
  private renderer: GlRenderer | CanvasRenderer;
  readonly webgl: boolean;
  private cam: Camera;
  private target: Camera;
  private frame: Frame | null = null;
  private crease: { s: FlatState; step: number } | null = null;
  private buffers: SceneBuffers | null = null;
  private fit: { c: Vec3; r: number } = { c: [0.5, 0.5, 0], r: 0.75 };
  private fitTarget: { c: Vec3; r: number } = { c: [0.5, 0.5, 0], r: 0.75 };
  private raf = 0;
  private ro: ResizeObserver | null = null;
  private opts: StageOptions;
  xray = false;
  private noOrbit = false;
  private noZoom = false;
  private framed = false;
  private off: (() => void)[] = [];
  /** The last view-projection matrix and canvas size in CSS pixels, for project(). */
  private lastMvp: Float32Array | number[] | null = null;
  /** Called after every drawn frame: overlays (the guided task's markers) follow the camera. */
  onRender: (() => void) | null = null;

  constructor(opts: StageOptions) {
    this.opts = opts;
    this.el = document.createElement('div');
    this.el.className = 'fold-stage';
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('role', 'img');
    if (opts.label) this.canvas.setAttribute('aria-label', opts.label);
    this.el.append(this.canvas);
    const gl = opts.canvas2d ? null : GlRenderer.create(this.canvas);
    if (gl) {
      this.renderer = gl;
      this.webgl = true;
    } else {
      // A canvas that refused WebGL2 cannot give a 2D context: swap it for a fresh one.
      const fresh = document.createElement('canvas');
      fresh.setAttribute('role', 'img');
      if (opts.label) fresh.setAttribute('aria-label', opts.label);
      this.canvas.replaceWith(fresh);
      this.canvas = fresh;
      this.renderer = CanvasRenderer.create(fresh)!;
      this.webgl = false;
    }
    const pitch = opts.tilt === false ? 0 : DEFAULT_PITCH;
    this.cam = { yaw: 0, pitch, zoom: 1 };
    this.target = { ...this.cam };
    this.bindInput();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.request());
      this.ro.observe(this.el);
    }
  }

  /** Show a frame of the paper. */
  show(frame: Frame): void {
    this.frame = frame;
    this.crease = null;
    this.buffers = null;
    this.request();
  }

  /** Show the crease view of a state: the sheet unfolded with every crease, the creases of `step` glowing. */
  showCreases(s: FlatState, step: number): void {
    this.crease = { s, step };
    this.buffers = null;
    this.request();
  }

  /** Frame the camera on a state's extent (call once per model, so the view does not jump between steps). */
  frameOn(states: FlatState[]): void {
    let lo: Vec3 = [Infinity, Infinity, 0];
    let hi: Vec3 = [-Infinity, -Infinity, 0];
    for (const s of states)
      for (const p of s.Vf) {
        lo = [Math.min(lo[0], p[0]), Math.min(lo[1], p[1]), 0];
        hi = [Math.max(hi[0], p[0]), Math.max(hi[1], p[1]), 0];
      }
    if (!Number.isFinite(lo[0])) return;
    this.fitTarget = { c: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0], r: Math.max(0.25, Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2) };
    if (!this.framed) this.fit = { c: [this.fitTarget.c[0], this.fitTarget.c[1], 0], r: this.fitTarget.r };
    this.framed = true;
    this.request();
  }

  orbit(dyaw: number, dpitch: number): void {
    this.target.yaw += dyaw;
    this.target.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.target.pitch + dpitch));
    this.request();
  }

  zoomBy(f: number): void {
    this.target.zoom = Math.max(0.4, Math.min(6, this.target.zoom * f));
    this.request();
  }

  /** Look at the other side of the model (the camera goes round; the paper does not change). */
  turnOver(): void {
    this.target.yaw += Math.PI;
    this.request();
  }

  /** True when the camera looks at the model from behind. */
  get behind(): boolean {
    const y = ((this.target.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return y > Math.PI / 2 && y < (3 * Math.PI) / 2;
  }

  resetView(): void {
    this.target = { yaw: 0, pitch: this.opts.tilt === false ? 0 : DEFAULT_PITCH, zoom: 1 };
    this.request();
  }

  /**
   * Where a 3D point of the paper is drawn, in CSS pixels from the stage's top
   * left corner, or null before the first frame and behind the camera.
   */
  project(p: Vec3): [number, number] | null {
    const m = this.lastMvp;
    if (!m) return null;
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    if (w <= 1e-9) return null;
    return [((x / w + 1) / 2) * this.el.clientWidth, ((1 - y / w) / 2) * this.el.clientHeight];
  }

  /** Turn orbiting by drag on or off (the guided task keeps the camera still while the learner taps). */
  set orbitEnabled(on: boolean) {
    this.noOrbit = !on;
    // A stage that does not orbit lets a finger scroll the page across it.
    this.el.classList.toggle('fold-stage-still', !on);
  }

  /** Turn zoom by the mouse wheel and pinch on or off (off on stages inside the reading flow, so the wheel scrolls the page). */
  set zoomEnabled(on: boolean) {
    this.noZoom = !on;
  }

  /** Set the camera at once, without easing (yaw and pitch in radians). */
  setView(yaw: number, pitch: number): void {
    this.target = { ...this.target, yaw, pitch };
    this.cam = { ...this.cam, yaw, pitch };
    this.request();
  }

  setXray(on: boolean): void {
    this.xray = on;
    this.request();
  }

  /** Triangles drawn in the current frame. */
  triangles(): number {
    this.ensureBuffers();
    return this.buffers ? this.buffers.meshes.reduce((n, m) => n + m.pos.length / 9, 0) : 0;
  }

  private ensureBuffers(): void {
    if (this.buffers) return;
    if (this.crease) this.buffers = buildCreaseView(this.crease.s, this.crease.step, { paint: this.opts.paint });
    else if (this.frame) this.buffers = buildScene(this.frame, { paint: this.opts.paint });
  }

  private request(): void {
    if (this.raf || typeof requestAnimationFrame === 'undefined') return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.render();
    });
  }

  private render(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.el.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.el.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    // Ease the camera toward its target; keep drawing until it arrives.
    let moving = false;
    for (const k of ['yaw', 'pitch', 'zoom'] as const) {
      const d = this.target[k] - this.cam[k];
      if (Math.abs(d) > 1e-4) {
        this.cam[k] += d * 0.25;
        moving = true;
      } else this.cam[k] = this.target[k];
    }
    const df = this.fitTarget.r - this.fit.r;
    const dc = [0, 1].map((i) => this.fitTarget.c[i] - this.fit.c[i]);
    if (Math.abs(df) + Math.abs(dc[0]) + Math.abs(dc[1]) > 1e-4) {
      this.fit = { c: [this.fit.c[0] + dc[0] * 0.15, this.fit.c[1] + dc[1] * 0.15, 0], r: this.fit.r + df * 0.15 };
      moving = true;
    } else this.fit = { c: [this.fitTarget.c[0], this.fitTarget.c[1], 0], r: this.fitTarget.r };
    this.ensureBuffers();
    if (!this.buffers) return;
    const fit = this.crease ? { c: [0.5, 0.5, 0] as Vec3, r: 0.75 } : { c: this.fit.c, r: this.fit.r };
    if (this.crease) {
      const b = this.buffers;
      fit.c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, 0];
      fit.r = Math.max(0.3, Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1]) / 2);
    }
    const aspect = w / h;
    const fov = 0.6;
    const dist = (fit.r / Math.tan(fov / 2) / Math.min(1, aspect)) * 1.12 / this.cam.zoom;
    const { yaw, pitch } = this.crease ? { yaw: 0, pitch: 0 } : this.cam;
    // The camera starts above the paper (+z) looking down, the sheet's bottom edge nearest.
    const eye: Vec3 = [
      fit.c[0] + dist * Math.sin(yaw) * Math.cos(pitch),
      fit.c[1] + dist * Math.sin(pitch),
      fit.c[2] + dist * Math.cos(yaw) * Math.cos(pitch),
    ];
    const up: Vec3 = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
    const mvp = mul(perspective(fov, aspect, dist * 0.05, dist * 4), lookAt(eye, fit.c, up));
    this.renderer?.draw(this.buffers, { mvp, xray: this.xray && !this.crease, background: [0, 0, 0, 0] });
    this.lastMvp = mvp;
    this.onRender?.();
    if (moving) this.request();
  }

  private bindInput(): void {
    const el = this.el;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => {
      el.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const cur = { x: e.clientX, y: e.clientY };
      pointers.set(e.pointerId, cur);
      if (this.noOrbit && this.noZoom) return;
      if (pointers.size === 1) {
        if (this.noOrbit) return;
        const k = 4 / Math.max(200, el.clientWidth);
        this.orbit((cur.x - prev.x) * k, (cur.y - prev.y) * k);
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && !this.noZoom) this.zoomBy(d / pinch);
        pinch = d;
      }
      e.preventDefault();
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
    };
    const wheel = (e: WheelEvent) => {
      if (this.noZoom) return;
      e.preventDefault();
      this.zoomBy(Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    this.off.push(() => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    });
  }

  dispose(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.off.forEach((f) => f());
    this.renderer?.dispose();
    this.el.remove();
  }
}
