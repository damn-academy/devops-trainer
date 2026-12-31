// Pure mathematics of the coordinate scene `plane` (plane.ts): the map from
// mathematical coordinates to the drawing, tick steps, adaptive sampling of
// graphs with breaks, marching squares for level lines and implicit curves,
// and the projection of 3D objects. No DOM here, so the tests run it directly.

export type V2 = [number, number];
export type V3 = [number, number, number];

/** The window of the plane and the box it is drawn in (local pixels). */
export interface Frame2 {
  x: V2;
  y: V2;
  w: number;
  h: number;
}

/** Mathematical point → local pixel (y grows upwards in mathematics, downwards on screen). */
export function toPx(f: Frame2, p: V2): V2 {
  return [((p[0] - f.x[0]) / (f.x[1] - f.x[0])) * f.w, f.h - ((p[1] - f.y[0]) / (f.y[1] - f.y[0])) * f.h];
}

/** Local pixel → mathematical point. */
export function fromPx(f: Frame2, q: V2): V2 {
  return [f.x[0] + (q[0] / f.w) * (f.x[1] - f.x[0]), f.y[0] + ((f.h - q[1]) / f.h) * (f.y[1] - f.y[0])];
}

/** A tick step of 1, 2 or 5 times a power of ten that gives about `target` ticks over the span. */
export function niceStep(span: number, target = 8): number {
  if (!(span > 0) || !Number.isFinite(span)) return 1;
  const raw = span / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Multiples of `step` inside [lo, hi], rounded so that 0.30000000000000004 prints as 0.3. */
export function ticks(lo: number, hi: number, step: number): number[] {
  if (!(step > 0)) return [];
  const out: number[] = [];
  const first = Math.ceil(lo / step - 1e-9);
  for (let k = first; k * step <= hi + 1e-9 && out.length < 400; k++) out.push(round(k * step));
  return out;
}

export function round(v: number, digits = 10): number {
  const r = Number(v.toFixed(digits));
  return Object.is(r, -0) ? 0 : r;
}

/** A number for a label: up to three decimals, a minus sign instead of a hyphen. */
export function fmtNum(v: number): string {
  const r = round(v, 3);
  return (r < 0 ? '−' : '') + String(Math.abs(r));
}

// ── graphs ─────────────────────────────────────────────────────────────────

/**
 * Samples y = f(x) over [a, b] adaptively: a segment is split while its middle
 * point lies off the chord by more than `tol` (in the units of y) and the depth
 * allows. A segment where the function is not finite, or jumps by more than
 * `jump` between neighbours that do not converge on splitting, breaks the line.
 * Returns polylines (a function with a pole gives several).
 */
export function sampleFn(f: (x: number) => number, a: number, b: number, opts: { n?: number; tol?: number; depth?: number; jump?: number } = {}): V2[][] {
  const n = opts.n ?? 64;
  const tol = opts.tol ?? (b - a) / 2000;
  const depth = opts.depth ?? 8;
  const jump = opts.jump ?? Infinity;
  const ev = (x: number): number => {
    try {
      const y = f(x);
      return typeof y === 'number' ? y : NaN;
    } catch {
      return NaN;
    }
  };
  const lines: V2[][] = [];
  let cur: V2[] = [];
  const flush = () => {
    if (cur.length > 1) lines.push(cur);
    cur = [];
  };
  const push = (p: V2) => {
    if (!Number.isFinite(p[1])) return flush();
    const last = cur[cur.length - 1];
    if (!last || last[0] !== p[0]) cur.push(p);
  };
  // Recursion between two finite points; a break is detected when the jump
  // does not shrink with the interval.
  const seg = (x0: number, y0: number, x1: number, y1: number, d: number) => {
    const xm = (x0 + x1) / 2;
    const ym = ev(xm);
    if (!Number.isFinite(ym)) {
      if (d < depth) {
        seg(x0, y0, xm, ym, d + 1);
        seg(xm, ym, x1, y1, d + 1);
      } else flush();
      return;
    }
    if (!Number.isFinite(y0) || !Number.isFinite(y1)) {
      if (d < depth) {
        seg(x0, y0, xm, ym, d + 1);
        seg(xm, ym, x1, y1, d + 1);
      } else push([xm, ym]);
      return;
    }
    const off = Math.abs(ym - (y0 + y1) / 2);
    if (d >= depth) {
      // At the finest level a jump that is still large is a break (a pole or a step).
      if (Math.abs(y1 - y0) > Math.min(jump, 1000 * tol)) {
        push([x0, y0]);
        flush();
        return;
      }
      push([xm, ym]);
      return;
    }
    if (off > tol || Math.abs(y1 - y0) > jump) {
      seg(x0, y0, xm, ym, d + 1);
      push([xm, ym]);
      seg(xm, ym, x1, y1, d + 1);
    }
  };
  let px = a;
  let py = ev(a);
  push([px, py]);
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = ev(x);
    seg(px, py, x, y, 0);
    push([x, y]);
    px = x;
    py = y;
  }
  flush();
  return lines;
}

/** Samples a parametric curve t ↦ (x, y) over [t0, t1]; non-finite points break it. */
export function sampleParam(f: (t: number) => V2, t0: number, t1: number, n = 240): V2[][] {
  const lines: V2[][] = [];
  let cur: V2[] = [];
  for (let i = 0; i <= n; i++) {
    let p: V2;
    try {
      p = f(t0 + ((t1 - t0) * i) / n);
    } catch {
      p = [NaN, NaN];
    }
    if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) cur.push([p[0], p[1]]);
    else {
      if (cur.length > 1) lines.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) lines.push(cur);
  return lines;
}

// ── marching squares ───────────────────────────────────────────────────────

/**
 * Segments of the level line f(x, y) = level over the window, on an n × n grid
 * of cells (marching squares with linear interpolation on the cell edges; the
 * saddle case is resolved by the value in the centre of the cell).
 */
export function contour(f: (x: number, y: number) => number, x: V2, y: V2, level: number, n = 48): [V2, V2][] {
  const dx = (x[1] - x[0]) / n;
  const dy = (y[1] - y[0]) / n;
  const v: number[][] = [];
  for (let j = 0; j <= n; j++) {
    const row: number[] = [];
    for (let i = 0; i <= n; i++) {
      let z: number;
      try {
        z = f(x[0] + i * dx, y[0] + j * dy) - level;
      } catch {
        z = NaN;
      }
      row.push(z);
    }
    v.push(row);
  }
  const out: [V2, V2][] = [];
  const lerp = (a: V2, za: number, b: V2, zb: number): V2 => {
    const t = za / (za - zb);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const z = [v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]]; // bl, br, tr, tl
      if (z.some((q) => !Number.isFinite(q))) continue;
      const c: V2[] = [
        [x[0] + i * dx, y[0] + j * dy],
        [x[0] + (i + 1) * dx, y[0] + j * dy],
        [x[0] + (i + 1) * dx, y[0] + (j + 1) * dy],
        [x[0] + i * dx, y[0] + (j + 1) * dy],
      ];
      const pts: V2[] = [];
      for (let e = 0; e < 4; e++) {
        const a = e, b = (e + 1) % 4;
        if ((z[a] < 0) !== (z[b] < 0)) pts.push(lerp(c[a], z[a], c[b], z[b]));
      }
      if (pts.length === 2) out.push([pts[0], pts[1]]);
      else if (pts.length === 4) {
        // A saddle: pair the crossings by the sign at the centre of the cell.
        const centre = (z[0] + z[1] + z[2] + z[3]) / 4;
        if ((centre < 0) === (z[0] < 0)) {
          out.push([pts[0], pts[1]], [pts[2], pts[3]]);
        } else {
          out.push([pts[3], pts[0]], [pts[1], pts[2]]);
        }
      }
    }
  }
  return out;
}

// ── 3D ─────────────────────────────────────────────────────────────────────

export interface View3 {
  /** Rotation about the vertical axis z, in degrees. */
  yaw: number;
  /** Tilt of the camera above the xy-plane, in degrees. */
  pitch: number;
  /** Distance of the eye in units of the scene radius for a perspective view; 0 or absent is orthographic. */
  persp?: number;
  /** The half-size of the box the scene fits in (mathematical units). */
  radius: number;
}

/**
 * Projects a 3D point to the drawing plane of a w × h box: returns the screen
 * point and the depth (larger is nearer to the eye), so a painter can sort.
 */
export function project(v: View3, p: V3, w: number, h: number): { at: V2; depth: number } {
  const a = (v.yaw * Math.PI) / 180;
  const b = (v.pitch * Math.PI) / 180;
  // Rotate about z by −yaw, then tilt about x so that the camera looks down by pitch.
  const x1 = p[0] * Math.cos(a) - p[1] * Math.sin(a);
  const y1 = p[0] * Math.sin(a) + p[1] * Math.cos(a);
  const z1 = p[2];
  const sx = x1;
  const sy = y1 * Math.sin(b) + z1 * Math.cos(b);
  const depth = -y1 * Math.cos(b) + z1 * Math.sin(b);
  let k = 1;
  if (v.persp && v.persp > 0) {
    const d = v.persp * v.radius;
    k = d / Math.max(1e-6, d - depth);
  }
  const s = (Math.min(w, h) / 2 / (v.radius * 1.75)) * k;
  return { at: [w / 2 + sx * s, h / 2 - sy * s], depth };
}

export interface Quad {
  pts: V2[];
  depth: number;
  /** The mean height of the face, 0…1 over the surface's range (for colour). */
  level: number;
}

/**
 * The faces of the surface z = f(x, y) over the square [-r, r]² on an n × n grid
 * (n is capped at 60), projected and sorted far to near (painter's algorithm).
 */
export function surfaceQuads(f: (x: number, y: number) => number, v: View3, w: number, h: number, n = 30, range?: V2): Quad[] {
  const m = Math.max(2, Math.min(60, Math.round(n)));
  const r = v.radius;
  const zs: number[][] = [];
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= m; j++) {
    const row: number[] = [];
    for (let i = 0; i <= m; i++) {
      let z: number;
      try {
        z = f(-r + (2 * r * i) / m, -r + (2 * r * j) / m);
      } catch {
        z = NaN;
      }
      row.push(z);
      if (Number.isFinite(z)) {
        lo = Math.min(lo, z);
        hi = Math.max(hi, z);
      }
    }
    zs.push(row);
  }
  const zr: V2 = range ?? [lo, hi];
  const span = zr[1] - zr[0] || 1;
  const quads: Quad[] = [];
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < m; i++) {
      const c = [zs[j][i], zs[j][i + 1], zs[j + 1][i + 1], zs[j + 1][i]];
      if (c.some((z) => !Number.isFinite(z))) continue;
      const xy: V2[] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [-r + (2 * r * a) / m, -r + (2 * r * b) / m]);
      const pr = xy.map((q, k) => project(v, [q[0], q[1], c[k]], w, h));
      const mean = (c[0] + c[1] + c[2] + c[3]) / 4;
      quads.push({ pts: pr.map((q) => q.at), depth: pr.reduce((s, q) => s + q.depth, 0) / 4, level: Math.max(0, Math.min(1, (mean - zr[0]) / span)) });
    }
  }
  return quads.sort((a, b) => a.depth - b.depth);
}

// ── linear algebra helpers for models ──────────────────────────────────────

export const det2 = (a: V2, b: V2): number => a[0] * b[1] - a[1] * b[0];
export const dot2 = (a: V2, b: V2): number => a[0] * b[0] + a[1] * b[1];
/** The matrix with columns i ↦ (a, c), j ↦ (b, d) applied to a point. */
export const apply2 = (m: [number, number, number, number], p: V2): V2 => [m[0] * p[0] + m[1] * p[1], m[2] * p[0] + m[3] * p[1]];
