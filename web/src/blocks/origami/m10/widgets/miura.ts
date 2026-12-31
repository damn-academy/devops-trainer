// Living model origami.m10.miura (lesson origami.miura): a sheet of Miura
// fold, m × n parallelograms, folded by the rigid Miura kinematics and drawn
// in 3D by our own projection on a canvas.
//
// Geometry (Schenk & Guest, PNAS 110 (2013) 3276–3281). A parallelogram has
// sides a (along the straight creases) and b (along the zigzag creases) and
// the acute angle γ between them. The fold angle θ runs from 0 (flat) to 90°
// (folded to a stack). With
//   H = a·sinθ·sinγ                 height of the folded sheet,
//   L = a·sqrt(1 − sin²θ·sin²γ)     x-step of a straight crease,
//   V = b·cosγ / sqrt(1 − sin²θ·sin²γ)   x-offset of a zigzag step,
//   S = sqrt(b² − V²)               y-step of a zigzag crease,
// the vertex (i, j) sits at (i·L + (j odd ? V : 0), j·S, (i odd ? H : 0)).
// These relations follow from the facet geometry alone (a row edge of length
// a meets a zigzag edge of length b at the angle γ); they are the unit-cell
// dimensions of the standard rigid Miura kinematics. P8 checked numerically
// that every facet stays a planar parallelogram with the sides a, b and the
// angle γ at every θ (deviation below 1e-15), which is why the sheet folds
// rigidly.
//
// Readouts: the share of the flat sheet's area the sheet covers seen from
// above; the side face of the fully folded pack as a share of the sheet; the
// most layers stacked at one point of the fully folded pack.

import { bi, t, type Bi } from '../../../../core/i18n';
import { calm, h } from '../../../../core/dom';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';

export type V3 = [number, number, number];

export interface MiuraSheet {
  m: number;
  n: number;
  a: number;
  b: number;
  /** Acute angle of the parallelogram, radians. */
  gamma: number;
}

export const SHEET: Omit<MiuraSheet, 'gamma'> = { m: 8, n: 6, a: 1, b: 1 };

export interface MiuraPose {
  /** Vertex (i, j) at index j * (m + 1) + i. */
  pts: V3[];
  H: number;
  L: number;
  V: number;
  S: number;
}

/** The pose at fold angle θ (radians, 0 flat … π/2 folded). */
export function pose(sh: MiuraSheet, theta: number): MiuraPose {
  const sg = Math.sin(sh.gamma);
  const st = Math.sin(theta);
  const H = sh.a * st * sg;
  const root = Math.sqrt(Math.max(1e-12, 1 - st * st * sg * sg));
  const L = sh.a * root;
  const V = Math.min(sh.b, (sh.b * Math.cos(sh.gamma)) / root);
  const S = Math.sqrt(Math.max(0, sh.b * sh.b - V * V));
  const pts: V3[] = [];
  for (let j = 0; j <= sh.n; j++) for (let i = 0; i <= sh.m; i++) pts.push([i * L + (j % 2 ? V : 0), j * S, i % 2 ? H : 0]);
  return { pts, H, L, V, S };
}

export const at = (sh: MiuraSheet, p: MiuraPose, i: number, j: number): V3 => p.pts[j * (sh.m + 1) + i]!;

/** Area of the flat sheet (m·n parallelograms). */
export const flatArea = (sh: MiuraSheet): number => sh.m * sh.n * sh.a * sh.b * Math.sin(sh.gamma);

/** The rectangle the sheet covers seen from above, as a share of the flat sheet's own bounding rectangle. */
export function footprintShare(sh: MiuraSheet, theta: number): number {
  const p = pose(sh, theta);
  const flat = pose(sh, 0);
  const box = (q: MiuraPose) => (sh.m * q.L + q.V) * (sh.n * q.S);
  return box(p) / box(flat);
}

function inQuad(x: number, y: number, q: [number, number][]): boolean {
  let inside = false;
  for (let k = 0, l = q.length - 1; k < q.length; l = k++) {
    const [x1, y1] = q[k]!;
    const [x2, y2] = q[l]!;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

/** The fully folded pack: its side face as a share of the sheet's area, and the most layers at one point. */
export function pack(sh: MiuraSheet): { faceShare: number; layers: number } {
  const p = pose(sh, Math.PI / 2);
  const xs = p.pts.map((v) => v[0]);
  const zs = p.pts.map((v) => v[2]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  const quads: [number, number][][] = [];
  for (let j = 0; j < sh.n; j++)
    for (let i = 0; i < sh.m; i++) quads.push([at(sh, p, i, j), at(sh, p, i + 1, j), at(sh, p, i + 1, j + 1), at(sh, p, i, j + 1)].map((v) => [v[0], v[2]] as [number, number]));
  let layers = 0;
  const NX = 64;
  const NZ = 9;
  for (let u = 0; u < NX; u++)
    for (let w = 0; w < NZ; w++) {
      // Off-grid sample points, so that no point falls on a crease.
      const x = x0 + ((u + 0.437) / NX) * (x1 - x0);
      const z = z0 + ((w + 0.613) / NZ) * (z1 - z0);
      let c = 0;
      for (const q of quads) if (inQuad(x, z, q)) c++;
      layers = Math.max(layers, c);
    }
  return { faceShare: ((x1 - x0) * (z1 - z0)) / flatArea(sh), layers };
}

/**
 * Mountain or valley of every interior crease as seen from the front side
 * (the side whose normal points to +z when the sheet is flat), from a
 * half-folded pose: a crease is a valley when the facet beyond it bends
 * towards the front normal of the facet before it. The zigzag creases come
 * out all mountain or all valley, alternating, and the straight creases
 * alternate along their length, as in the Miura pattern.
 */
export function assignments(sh: MiuraSheet): { rows: ('M' | 'V')[][]; cols: ('M' | 'V')[][] } {
  const p = pose(sh, 0.6);
  const sub = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const dot = (u: V3, v: V3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const normal = (i: number, j: number): V3 => {
    const e1 = sub(at(sh, p, i + 1, j), at(sh, p, i, j));
    const e2 = sub(at(sh, p, i, j + 1), at(sh, p, i, j));
    return [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  };
  const rows: ('M' | 'V')[][] = [];
  for (let j = 1; j < sh.n; j++) {
    const r: ('M' | 'V')[] = [];
    for (let i = 0; i < sh.m; i++) r.push(dot(sub(at(sh, p, i, j + 1), at(sh, p, i, j)), normal(i, j - 1)) > 0 ? 'V' : 'M');
    rows.push(r);
  }
  const cols: ('M' | 'V')[][] = [];
  for (let i = 1; i < sh.m; i++) {
    const c: ('M' | 'V')[] = [];
    for (let j = 0; j < sh.n; j++) c.push(dot(sub(at(sh, p, i + 1, j), at(sh, p, i, j)), normal(i - 1, j)) > 0 ? 'V' : 'M');
    cols.push(c);
  }
  return { rows, cols };
}

// ── the widget ─────────────────────────────────────────────────────────────

const css = `
.m10m { display: grid; gap: 12px; font-family: var(--font-ui); font-size: 14px; }
.m10m canvas { width: 100%; height: auto; display: block; border-radius: 10px; background: var(--panel, #f4f1ea); touch-action: none; cursor: grab; }
.m10m canvas:focus-visible, .m10m input:focus-visible, .m10m button:focus-visible { outline: 2px solid var(--accent, #2f6fdd); outline-offset: 2px; }
.m10m-ctl { display: grid; gap: 8px; }
.m10m-ctl label { display: grid; grid-template-columns: minmax(180px, 260px) 1fr 64px; gap: 10px; align-items: center; }
.m10m-ctl output { text-align: right; font-variant-numeric: tabular-nums; }
.m10m-btn { justify-self: start; font: inherit; border: 0; border-radius: 8px; padding: 8px 16px; min-height: 32px; background: var(--accent, #2f6fdd); color: #fff; cursor: pointer; }
.m10m-read { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
.m10m-read div { border: 1px solid var(--line, #d8dee9); border-radius: 10px; padding: 8px 12px; }
.m10m-read b { display: block; font-size: 20px; font-variant-numeric: tabular-nums; }
.m10m-legend { display: flex; flex-wrap: wrap; gap: 14px; color: var(--muted, #5a6577); font-size: 13px; }
.m10m-legend i { display: inline-block; width: 16px; height: 4px; vertical-align: middle; margin-right: 6px; }
`;

const MOUNTAIN = '#c4553a';
const VALLEY = '#2f6fdd';
const FRONT: V3 = [233, 196, 106];
const BACK: V3 = [244, 241, 232];
const pct = (x: number) => `${Math.round(x * 100)}\u00a0%`;
const fill = (b: Bi, vars: Record<string, string | number>): Bi => {
  const f = (x: string) => x.replace(/\{(\w+)\}/g, (m0, k: string) => (k in vars ? String(vars[k]) : m0));
  return { ru: f(b.ru), en: f(b.en) };
};

export function mountMiura(el: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const style = h('style', {}, css);
  const root = h('div.m10m');
  el.append(style, root);

  let percent = 40;
  let gammaDeg = 76;
  let yaw = -0.55;
  let pitch = 0.75;
  let anim = 0;
  let done = false;
  const sheet = (): MiuraSheet => ({ ...SHEET, gamma: (gammaDeg * Math.PI) / 180 });
  let packInfo = pack(sheet());
  let mv = assignments(sheet());

  const descId = `m10m-${Math.random().toString(36).slice(2)}`;
  const canvas = h('canvas', {
    width: 720,
    height: 440,
    tabindex: 0,
    role: 'img',
    'aria-describedby': descId,
    'aria-label': t(bi('Лист со складкой Миуры в объёме. Поворачивайте его мышью или стрелками.', 'A sheet with the Miura fold in 3D. Turn it with the mouse or the arrow keys.')),
  });
  const desc = h('p', { id: descId, class: 'visually-hidden', style: 'position:absolute;left:-9999px' });

  const foldOut = h('output', {}, pct(percent / 100));
  const foldIn = h('input', { type: 'range', min: '0', max: '100', step: '1', value: String(percent) });
  const angOut = h('output', {}, `${gammaDeg}°`);
  const angIn = h('input', { type: 'range', min: '60', max: '88', step: '1', value: String(gammaDeg) });
  const openBtn = h('button.m10m-btn', { type: 'button' }, t(bi('Раскрыть одним движением', 'Open in one motion')));

  const readTop = h('b');
  const readFace = h('b');
  const readLayers = h('b');
  const reads = h(
    'div.m10m-read',
    { 'aria-live': 'polite' },
    h('div', {}, t(bi('Сверху лист занимает от площади раскрытого', 'Seen from above, the sheet covers of its open area')), readTop),
    h('div', {}, t(bi('Боковая грань пачки после полного складывания', 'Side face of the pack when fully folded')), readFace),
    h('div', {}, t(bi('Слоёв в самом толстом месте пачки', 'Layers at the thickest point of the pack')), readLayers),
  );
  const legend = h(
    'div.m10m-legend',
    {},
    h('span', {}, h('i', { style: `background:${MOUNTAIN}` }), t(bi('гора, если смотреть на жёлтую сторону', 'mountain, seen from the yellow side'))),
    h('span', {}, h('i', { style: `background:${VALLEY}` }), t(bi('долина, если смотреть на жёлтую сторону', 'valley, seen from the yellow side'))),
    h('span', {}, t(bi('жёлтая сторона листа — лицевая, белая — изнанка', 'the yellow side of the sheet is the front, the white side the back'))),
  );
  root.append(
    canvas,
    desc,
    h(
      'div.m10m-ctl',
      {},
      h('label', {}, t(bi('Насколько сложен лист', 'How far the sheet is folded')), foldIn, foldOut),
      h('label', {}, t(bi('Угол параллелограмма', 'Angle of the parallelogram')), angIn, angOut),
      openBtn,
    ),
    reads,
    legend,
  );

  const touch = () => {
    if (done) return;
    done = true;
    ctx.complete();
  };

  function draw(): void {
    const g = canvas.getContext('2d');
    if (!g) return;
    const W = canvas.width;
    const Hc = canvas.height;
    g.clearRect(0, 0, W, Hc);
    const sh = sheet();
    const theta = (percent / 100) * (Math.PI / 2);
    const p = pose(sh, theta);
    // A fixed scale fitted to the flat sheet, so the folding visibly shrinks the sheet.
    const flat = pose(sh, 0);
    const span = Math.max(sh.m * flat.L + flat.V, sh.n * flat.S);
    const k = (Math.min(W, Hc * 1.5) / span) * 0.62;
    const cx = (sh.m * p.L + p.V) / 2;
    const cy = (sh.n * p.S) / 2;
    const cy0 = Math.cos(yaw);
    const sy0 = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const view = (v: V3): { x: number; y: number; d: number } => {
      const x = v[0] - cx;
      const y = v[1] - cy;
      const z = v[2] - p.H / 2;
      const x1 = cy0 * x - sy0 * y;
      const y1 = sy0 * x + cy0 * y;
      return { x: W / 2 + k * x1, y: Hc / 2 - k * (z * cp + y1 * sp), d: y1 * cp - z * sp };
    };
    const faces: { q: { x: number; y: number }[]; d: number; front: boolean; shade: number }[] = [];
    for (let j = 0; j < sh.n; j++)
      for (let i = 0; i < sh.m; i++) {
        const v = [at(sh, p, i, j), at(sh, p, i + 1, j), at(sh, p, i + 1, j + 1), at(sh, p, i, j + 1)];
        const e1: V3 = [v[1]![0] - v[0]![0], v[1]![1] - v[0]![1], v[1]![2] - v[0]![2]];
        const e2: V3 = [v[3]![0] - v[0]![0], v[3]![1] - v[0]![1], v[3]![2] - v[0]![2]];
        const nrm: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const len = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
        const n0: V3 = [nrm[0] / len, nrm[1] / len, nrm[2] / len];
        // The normal in view space: its component towards the viewer decides which side shows.
        const ny1 = sy0 * n0[0] + cy0 * n0[1];
        const towards = -(ny1 * cp - n0[2] * sp);
        const light = Math.abs(n0[0] * -0.35 + n0[1] * -0.45 + n0[2] * 0.82);
        const q = v.map(view);
        faces.push({ q, d: q.reduce((s, x) => s + x.d, 0) / 4, front: towards > 0, shade: 0.62 + 0.38 * light });
      }
    faces.sort((A, B) => B.d - A.d);
    for (const f of faces) {
      const c = f.front ? FRONT : BACK;
      g.beginPath();
      f.q.forEach((pt, n) => (n ? g.lineTo(pt.x, pt.y) : g.moveTo(pt.x, pt.y)));
      g.closePath();
      g.fillStyle = `rgb(${Math.round(c[0] * f.shade)},${Math.round(c[1] * f.shade)},${Math.round(c[2] * f.shade)})`;
      g.fill();
      g.strokeStyle = 'rgba(60,60,60,0.35)';
      g.lineWidth = 0.8;
      g.stroke();
    }
    // Creases on top, coloured by their assignment, so the zigzag lines read as all-mountain or all-valley.
    g.lineWidth = 2;
    const line = (a: V3, b: V3, colour: string) => {
      const A = view(a);
      const B = view(b);
      g.strokeStyle = colour;
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.stroke();
    };
    mv.rows.forEach((r, jj) => r.forEach((s, i) => line(at(sh, p, i, jj + 1), at(sh, p, i + 1, jj + 1), s === 'M' ? MOUNTAIN : VALLEY)));
    mv.cols.forEach((c, ii) => c.forEach((s, j) => line(at(sh, p, ii + 1, j), at(sh, p, ii + 1, j + 1), s === 'M' ? MOUNTAIN : VALLEY)));
  }

  function readouts(): void {
    const sh = sheet();
    const share = footprintShare(sh, (percent / 100) * (Math.PI / 2));
    readTop.textContent = pct(share);
    readFace.textContent = pct(packInfo.faceShare);
    readLayers.textContent = String(packInfo.layers);
    desc.textContent = describe();
  }

  function describe(): string {
    return t(
      fill(
        bi(
          'Лист из {m} на {n} параллелограммов с острым углом {g}° сложен на {p}. Сверху он занимает {s} площади раскрытого листа. Если сложить его до конца, получится пачка, боковая грань которой занимает {f} площади листа, а в самом толстом месте пачки лежит {l} слоёв.',
          'A sheet of {m} by {n} parallelograms with an acute angle of {g}° is folded to {p}. Seen from above, it covers {s} of its open area. Folded all the way, it becomes a pack whose side face is {f} of the sheet’s area, with {l} layers at its thickest point.',
        ),
        { m: SHEET.m, n: SHEET.n, g: gammaDeg, p: pct(percent / 100), s: pct(footprintShare(sheet(), (percent / 100) * (Math.PI / 2))), f: pct(packInfo.faceShare), l: packInfo.layers },
      ),
    );
  }

  const setPercent = (v: number) => {
    percent = Math.max(0, Math.min(100, v));
    foldIn.value = String(Math.round(percent));
    foldOut.textContent = pct(percent / 100);
    draw();
    readouts();
  };

  foldIn.addEventListener('input', () => {
    cancelAnimationFrame(anim);
    setPercent(Number(foldIn.value));
    touch();
  });
  angIn.addEventListener('input', () => {
    gammaDeg = Number(angIn.value);
    angOut.textContent = `${gammaDeg}°`;
    packInfo = pack(sheet());
    mv = assignments(sheet());
    draw();
    readouts();
    touch();
  });
  openBtn.addEventListener('click', () => {
    cancelAnimationFrame(anim);
    touch();
    ctx.record({ kind: 'x.origami.m10.miura-open', gamma: gammaDeg });
    if (calm()) {
      setPercent(0);
      return;
    }
    // From folded to flat: one parameter drives every crease at once.
    const t0 = performance.now();
    const ms = 2600;
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / ms);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      setPercent(100 * (1 - ease));
      if (u < 1) anim = requestAnimationFrame(tick);
    };
    setPercent(100);
    anim = requestAnimationFrame(tick);
  });

  // Orbit: drag or arrow keys.
  let drag: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    yaw += (e.clientX - drag.x) * 0.01;
    pitch = Math.max(0.05, Math.min(Math.PI / 2, pitch + (e.clientY - drag.y) * 0.01));
    drag = { x: e.clientX, y: e.clientY };
    draw();
  });
  const endDrag = () => (drag = null);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', (e) => {
    const step = 0.08;
    if (e.key === 'ArrowLeft') yaw -= step;
    else if (e.key === 'ArrowRight') yaw += step;
    else if (e.key === 'ArrowUp') pitch = Math.min(Math.PI / 2, pitch + step);
    else if (e.key === 'ArrowDown') pitch = Math.max(0.05, pitch - step);
    else return;
    e.preventDefault();
    draw();
  });

  draw();
  readouts();

  return {
    dispose() {
      cancelAnimationFrame(anim);
      root.remove();
      style.remove();
    },
    describe,
  };
}

export const miuraWidget: WidgetReg = { id: 'origami.m10.miura', mount: mountMiura };
