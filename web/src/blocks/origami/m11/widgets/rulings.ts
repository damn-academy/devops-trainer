// Living model `origami.m11.rulings` of lesson `origami.curved`: a paper strip
// folded along one curved crease, drawn in 3D by our own canvas projection
// (painter's order, flat shading), with the straight rulings on both sides of
// the crease and the flat sheet beside it. The geometry is exact and lives in
// ./rulings-geom.ts (the reflection construction of curved folding).
//
// Controls: the slider «Насколько согнута складка», the choice of the curve
// drawn on the flat sheet (arc, parabola, sine wave), the switch of the
// rulings, «Согнуть с нуля» (animated unless the learner asked for calm
// motion), and rotation by drag or by the arrow keys on the focused stage
// (0 resets the view). Every change is told in a full sentence in a live
// region; describe() returns the same picture in words.
//
// Props: none are required. `{ curve?: 'arc' | 'parabola' | 'sine', bend?: 0..1 }`
// set the starting state.

import { bi, t } from '../../../../core/i18n';
import { calm, h } from '../../../../core/dom';
import type { Bi, Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { CURVES, foldStrip, gridIndex, HALF_HEIGHT, type CurveKind, type FoldedStrip, type Vec3 } from './rulings-geom';

export interface RulingsProps {
  curve?: CurveKind;
  bend?: number;
}

const CURVE_NAMES: Record<CurveKind, Bi> = {
  arc: bi('дуга окружности', 'circular arc'),
  parabola: bi('парабола', 'parabola'),
  sine: bi('синусоида', 'sine wave'),
};

type Rgb = [number, number, number];

const COLORS = {
  front: [233, 196, 106] as Rgb, // the coloured front side of the sheet
  back: [246, 243, 236] as Rgb, // the white back side
  rulingA: '#2f6fdd',
  rulingB: '#2e9d6e',
  crease: '#c4553a',
  edge: 'rgba(40, 40, 40, 0.55)',
};

const css = `
.m11r { display: grid; gap: 12px; font-family: var(--font-ui, system-ui); }
.m11r-stage { position: relative; border: 1px solid var(--line, #d8dee9); border-radius: 10px; background: var(--bg-2, #fbfaf7); }
.m11r-stage canvas.m11r-3d { display: block; width: 100%; height: 360px; touch-action: none; cursor: grab; border-radius: 10px; }
.m11r-stage canvas.m11r-3d:focus-visible { outline: 3px solid var(--accent, #2f6fdd); outline-offset: 2px; }
.m11r-flat { position: absolute; left: 10px; bottom: 10px; background: rgba(255,255,255,0.92); border: 1px solid var(--line, #d8dee9); border-radius: 8px; padding: 4px 6px 2px; font-size: 12px; color: var(--muted, #5a6577); }
.m11r-flat canvas { display: block; width: 168px; height: 108px; }
.m11r-row { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; font-size: 14px; }
.m11r-row label { display: inline-flex; gap: 6px; align-items: center; min-height: 28px; }
.m11r-row fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; }
.m11r-row legend { float: left; margin-right: 10px; font-weight: 600; }
.m11r-slider { display: flex; align-items: center; gap: 12px; font-size: 14px; }
.m11r-slider input[type=range] { flex: 1; min-height: 28px; }
.m11r-slider output { min-width: 48px; text-align: right; font-variant-numeric: tabular-nums; }
.m11r-btn { font: inherit; font-size: 14px; border: 1px solid var(--accent, #2f6fdd); color: var(--accent, #2f6fdd); background: transparent; border-radius: 8px; padding: 6px 12px; min-height: 32px; cursor: pointer; }
.m11r-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13px; color: var(--ink-2, #43506b); margin: 0; padding: 0; list-style: none; }
.m11r-legend i { display: inline-block; width: 18px; height: 0; border-top: 3px solid; vertical-align: middle; margin-right: 6px; }
.m11r-legend i.sw { height: 12px; border: 1px solid #999; border-radius: 2px; }
.m11r-say { margin: 0; font-family: var(--font-text, Georgia, serif); font-size: 15px; line-height: 1.5; min-height: 3em; }
.m11r-readout { font-size: 13px; color: var(--muted, #5a6577); font-variant-numeric: tabular-nums; }
`;

const deg = (x: number) => Math.round(x);
const pct = (x: number) => Math.round(x * 100);

/** Front or back side, the bend senses and the fold angles in one or two sentences. */
export function sayState(strip: FoldedStrip): Bi {
  const name = CURVE_NAMES[strip.curve];
  if (strip.bend === 0) {
    return bi(
      `Лист лежит плоско, и кривая складка «${name.ru}» лишь намечена: пока бумага не изогнётся, сложить по кривой нельзя.`,
      `The sheet lies flat, and the curved crease, a ${name.en}, is only marked so far: until the paper bends, it cannot fold along a curve.`,
    );
  }
  const mid = deg(strip.foldDeg[Math.floor(strip.foldDeg.length / 2)]!);
  const lo = deg(Math.min(...strip.foldDeg));
  const hi = deg(Math.max(...strip.foldDeg));
  const sign = strip.bendSignA[Math.floor(strip.bendSignA.length / 4)]!;
  const sides =
    strip.curve === 'sine'
      ? bi(
          'Вдоль синусоиды изгиб меняет направление, но у каждой линейчатой линии бумага по обе стороны складки изогнута в противоположные стороны.',
          'Along the sine wave the bend changes direction, but at every ruling the paper on the two sides of the crease bends in opposite senses.',
        )
      : sign >= 0
        ? bi(
            'Половина с синими линиями изогнулась лицевой стороной внутрь, а половина с зелёными — лицевой стороной наружу: по обе стороны кривой складки бумага гнётся в противоположные стороны.',
            'The half with the blue lines has bent with its front side inwards, and the half with the green lines with its front side outwards: on the two sides of a curved crease the paper bends in opposite senses.',
          )
        : bi(
            'Половина с синими линиями изогнулась лицевой стороной наружу, а половина с зелёными — лицевой стороной внутрь: по обе стороны кривой складки бумага гнётся в противоположные стороны.',
            'The half with the blue lines has bent with its front side outwards, and the half with the green lines with its front side inwards: on the two sides of a curved crease the paper bends in opposite senses.',
          );
  return bi(
    `Складка «${name.ru}» согнута на ${pct(strip.bend)}\u00a0%. ${sides.ru} Угол складки посередине равен ${mid}°, а вдоль всей складки меняется от ${lo}° до ${hi}°, потому что кривая изогнута в разных местах по-разному.`,
    `The ${name.en} crease is ${pct(strip.bend)}\u00a0% folded. ${sides.en} The fold angle is ${mid}° in the middle and changes from ${lo}° to ${hi}° along the crease, because the curve is bent differently in different places.`,
  );
}

interface Quad {
  pts: [number, number, number][]; // camera space
  depth: number;
  front: boolean; // the front side of the paper faces the camera
  shade: number;
  ruling: 0 | 1 | 2; // 0 none, 1 side A ruling on the left edge, 2 side B ruling on the left edge
  crease: boolean; // the quad's crease edge (top of side A, bottom of side B)
  side: 'a' | 'b';
}

function mountRulings(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = (rawProps ?? {}) as RulingsProps;
  let curve: CurveKind = props.curve && props.curve in CURVES ? props.curve : 'arc';
  let bend = typeof props.bend === 'number' ? Math.min(1, Math.max(0, props.bend)) : 0.5;
  let showRulings = true;
  let yaw = -0.55;
  let pitch = 0.62;
  let strip = foldStrip(curve, bend);
  let anim = 0;
  const tried = new Set<CurveKind>([curve]);
  let bentFar = bend >= 0.6;
  let done = false;

  const style = h('style', {}, css);
  const canvas = h('canvas', {
    class: 'm11r-3d',
    tabindex: 0,
    role: 'img',
    'aria-label': t(bi('Полоска бумаги с кривой складкой в объёме. Стрелки поворачивают вид, клавиша 0 возвращает исходный.', 'A paper strip with a curved crease in 3D. The arrow keys turn the view, the 0 key resets it.')),
  });
  const flat = h('canvas', { 'aria-hidden': 'true' });
  const flatBox = h('div.m11r-flat', {}, t(bi('Развёртка: тот же лист плоско', 'Unfolded: the same sheet flat')), flat);
  const stage = h('div.m11r-stage', {}, canvas, flatBox);

  const out = h('output', {}, `${pct(bend)}\u00a0%`);
  const range = h('input', { type: 'range', min: 0, max: 100, step: 1, value: pct(bend), id: `m11r-bend-${ctx.sectionId ?? 'x'}` });
  const rangeLabel = h('label', { for: range.id }, t(bi('Насколько согнута складка', 'How far the crease is folded')));
  const slider = h('div.m11r-slider', {}, rangeLabel, range, out);

  const group = `m11r-curve-${ctx.sectionId ?? 'x'}`;
  const radios = (Object.keys(CURVES) as CurveKind[]).map((k) => {
    const input = h('input', { type: 'radio', name: group, value: k });
    input.checked = k === curve;
    input.addEventListener('change', () => {
      if (!input.checked) return;
      curve = k;
      tried.add(k);
      update(true);
    });
    return h('label', {}, input, t(CURVE_NAMES[k]));
  });
  const fieldset = h('fieldset', {}, h('legend', {}, t(bi('Кривая на листе', 'Curve on the sheet'))), ...radios);

  const toggle = h('input', { type: 'checkbox' });
  toggle.checked = true;
  toggle.addEventListener('change', () => {
    showRulings = toggle.checked;
    draw();
  });
  const again = h('button.m11r-btn', { type: 'button' }, t(bi('Согнуть с нуля', 'Fold from flat')));
  const reset = h('button.m11r-btn', { type: 'button' }, t(bi('Вернуть вид', 'Reset the view')));
  const controls = h('div.m11r-row', {}, fieldset, h('label', {}, toggle, t(bi('Показать линейчатые линии', 'Show the rulings'))), again, reset);

  const legend = h(
    'ul.m11r-legend',
    {},
    h('li', {}, h('i', { style: `border-color:${COLORS.crease}` }), t(bi('кривая складка (долина с лицевой стороны)', 'the curved crease (a valley seen from the front)'))),
    h('li', {}, h('i', { style: `border-color:${COLORS.rulingA}` }), t(bi('линейчатые линии по одну сторону складки', 'rulings on one side of the crease'))),
    h('li', {}, h('i', { style: `border-color:${COLORS.rulingB}` }), t(bi('линейчатые линии по другую сторону', 'rulings on the other side'))),
    h('li', {}, h('i.sw', { style: `background:rgb(${COLORS.front.join(',')})` }), t(bi('лицевая сторона', 'front side'))),
    h('li', {}, h('i.sw', { style: `background:rgb(${COLORS.back.join(',')})` }), t(bi('изнанка', 'back side'))),
  );
  const say = h('p.m11r-say', { 'aria-live': 'polite' });
  const readout = h('div.m11r-readout');
  const root = h('div.m11r', {}, stage, slider, controls, legend, say, readout);
  el.append(style, root);

  // ── projection ──
  const project = (p: Vec3, cx: number, cy: number, cz: number): [number, number, number] => {
    const x = p[0] - cx;
    const y = p[1] - cy;
    const z = p[2] - cz;
    const cyw = Math.cos(yaw);
    const syw = Math.sin(yaw);
    const x1 = cyw * x + syw * y;
    const y1 = -syw * x + cyw * y;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    // Pitch 0 looks straight down on the sheet; pitch π/2 looks along +y. The
    // camera sits on the +z2 side, so a larger z2 is nearer.
    const y2 = cp * y1 + sp * z;
    const z2 = -sp * y1 + cp * z;
    return [x1, y2, z2];
  };

  const sizeCanvas = (c: HTMLCanvasElement, w: number, hh: number) => {
    const r = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    if (c.width !== Math.round(w * r) || c.height !== Math.round(hh * r)) {
      c.width = Math.round(w * r);
      c.height = Math.round(hh * r);
    }
    const g = c.getContext('2d');
    g?.setTransform(r, 0, 0, r, 0, 0);
    return g;
  };

  const RULING_EVERY = 3;

  function quadsOf(side: 'a' | 'b', pts: Vec3[], cx: number, cy: number, cz: number): Quad[] {
    const qs: Quad[] = [];
    const cam = pts.map((p) => project(p, cx, cy, cz));
    const light: Vec3 = [0.35, -0.45, 0.82];
    for (let i = 0; i < strip.nu; i++) {
      for (let j = 0; j < strip.nv; j++) {
        const i00 = gridIndex(strip, i, j);
        const i10 = gridIndex(strip, i + 1, j);
        const i11 = gridIndex(strip, i + 1, j + 1);
        const i01 = gridIndex(strip, i, j + 1);
        const p = [cam[i00]!, cam[i10]!, cam[i11]!, cam[i01]!];
        // Normal in camera space from the paper parameterisation (u along i, v along j).
        const du: Vec3 = [p[1]![0] - p[0]![0], p[1]![1] - p[0]![1], p[1]![2] - p[0]![2]];
        const dv: Vec3 = [p[3]![0] - p[0]![0], p[3]![1] - p[0]![1], p[3]![2] - p[0]![2]];
        // The cross product of the paper-coordinate derivatives is the front normal
        // on both sides: on the reflected side (R a) × (R b) = −R(a × b), and −R
        // of side A's front normal is the front normal of side B, which is what
        // keeps the colours of the paper continuous across the crease.
        let n: Vec3 = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        n = [n[0] / len, n[1] / len, n[2] / len];
        const front = n[2] > 0;
        const lit = Math.abs(n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
        qs.push({
          pts: p,
          depth: (p[0]![2] + p[1]![2] + p[2]![2] + p[3]![2]) / 4,
          front,
          shade: 0.55 + 0.45 * lit,
          ruling: i % RULING_EVERY === 0 && i > 0 ? (side === 'a' ? 1 : 2) : 0,
          crease: side === 'a' ? j === strip.nv - 1 : j === 0,
          side,
        });
      }
    }
    return qs;
  }

  function draw(): void {
    const w = canvas.clientWidth || 600;
    const hh = canvas.clientHeight || 360;
    const g = sizeCanvas(canvas, w, hh);
    if (!g) return;
    g.clearRect(0, 0, w, hh);
    // Fit: the centre of the bounding box at the centre of the stage.
    const all = [...strip.a, ...strip.b];
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const p of all) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k]!, p[k]!); hi[k] = Math.max(hi[k]!, p[k]!); }
    const cx = (lo[0]! + hi[0]!) / 2;
    const cy = (lo[1]! + hi[1]!) / 2;
    const cz = (lo[2]! + hi[2]!) / 2;
    const scale = Math.min(w, hh * 1.6) * 0.78;
    const D = 3.2;
    const toScreen = (p: [number, number, number]): [number, number] => {
      const f = D / (D - p[2]);
      return [w / 2 + p[0] * scale * f, hh / 2 - p[1] * scale * f];
    };
    const quads = [...quadsOf('a', strip.a, cx, cy, cz), ...quadsOf('b', strip.b, cx, cy, cz)].sort((q1, q2) => q1.depth - q2.depth);
    for (const q of quads) {
      const s = q.pts.map(toScreen);
      const base: Rgb = q.front ? COLORS.front : COLORS.back;
      const tint = q.side === 'a' ? [0.97, 0.99, 1.04] : [0.97, 1.04, 0.98];
      const rgb = base.map((v, k) => Math.max(0, Math.min(255, Math.round(v * q.shade * tint[k]!))));
      g.beginPath();
      g.moveTo(s[0]![0], s[0]![1]);
      for (let k = 1; k < 4; k++) g.lineTo(s[k]![0], s[k]![1]);
      g.closePath();
      g.fillStyle = `rgb(${rgb.join(',')})`;
      g.strokeStyle = g.fillStyle;
      g.lineWidth = 0.6;
      g.fill();
      g.stroke();
      if (showRulings && q.ruling) {
        g.beginPath();
        g.moveTo(s[0]![0], s[0]![1]);
        g.lineTo(s[3]![0], s[3]![1]);
        g.strokeStyle = q.ruling === 1 ? COLORS.rulingA : COLORS.rulingB;
        g.lineWidth = 1.6;
        g.stroke();
      }
      if (q.crease) {
        const [e0, e1] = q.side === 'a' ? [s[3]!, s[2]!] : [s[0]!, s[1]!];
        g.beginPath();
        g.moveTo(e0[0], e0[1]);
        g.lineTo(e1[0], e1[1]);
        g.strokeStyle = COLORS.crease;
        g.lineWidth = 2.6;
        g.stroke();
      }
    }
    drawFlat();
  }

  function drawFlat(): void {
    const w = 168;
    const hh = 108;
    const g = sizeCanvas(flat, w, hh);
    if (!g) return;
    g.clearRect(0, 0, w, hh);
    const pad = 6;
    const sx = (u: number) => pad + (u + 0.5) * (w - 2 * pad);
    const sy = (v: number) => hh / 2 - (v / HALF_HEIGHT) * (hh / 2 - pad);
    g.fillStyle = `rgb(${COLORS.front.join(',')})`;
    g.fillRect(sx(-0.5), sy(HALF_HEIGHT), w - 2 * pad, hh - 2 * pad);
    const c = CURVES[curve];
    if (showRulings) {
      for (let i = RULING_EVERY; i < strip.nu; i += RULING_EVERY) {
        const u = -0.5 + i / strip.nu;
        g.lineWidth = 1.2;
        g.strokeStyle = COLORS.rulingA;
        g.beginPath();
        g.moveTo(sx(u), sy(-HALF_HEIGHT));
        g.lineTo(sx(u), sy(c.g(u)));
        g.stroke();
        g.strokeStyle = COLORS.rulingB;
        g.beginPath();
        g.moveTo(sx(u), sy(c.g(u)));
        g.lineTo(sx(u), sy(HALF_HEIGHT));
        g.stroke();
      }
    }
    g.strokeStyle = COLORS.crease;
    g.lineWidth = 2;
    g.setLineDash([5, 3]); // a valley line in the notation of the course
    g.beginPath();
    for (let k = 0; k <= 60; k++) {
      const u = -0.5 + k / 60;
      if (k === 0) g.moveTo(sx(u), sy(c.g(u)));
      else g.lineTo(sx(u), sy(c.g(u)));
    }
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = COLORS.edge;
    g.lineWidth = 1;
    g.strokeRect(sx(-0.5), sy(HALF_HEIGHT), w - 2 * pad, hh - 2 * pad);
  }

  function update(announce: boolean): void {
    strip = foldStrip(curve, bend);
    out.textContent = `${pct(bend)}\u00a0%`;
    const mid = strip.foldDeg[Math.floor(strip.foldDeg.length / 2)] ?? 0;
    readout.textContent = t(
      bi(
        `Угол складки посередине: ${deg(mid)}°. Угол у краёв полоски: ${deg(strip.foldDeg[0] ?? 0)}° и ${deg(strip.foldDeg[strip.foldDeg.length - 1] ?? 0)}°.`,
        `Fold angle in the middle: ${deg(mid)}°. Fold angle at the ends of the strip: ${deg(strip.foldDeg[0] ?? 0)}° and ${deg(strip.foldDeg[strip.foldDeg.length - 1] ?? 0)}°.`,
      ),
    );
    if (announce) say.textContent = t(sayState(strip));
    draw();
    if (bend >= 0.6) bentFar = true;
    if (!done && bentFar && tried.size >= 2) {
      done = true;
      ctx.record({ kind: 'x.origami.rulings', curves: [...tried], bend: pct(bend) });
      ctx.complete();
    }
  }

  range.addEventListener('input', () => {
    bend = Number(range.value) / 100;
    update(true);
  });

  again.addEventListener('click', () => {
    const target = bend > 0 ? bend : 1;
    cancelAnimationFrame(anim);
    if (calm()) {
      bend = target;
      range.value = String(pct(bend));
      update(true);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 1600);
      bend = target * k;
      range.value = String(pct(bend));
      update(k === 1);
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  });

  const resetView = () => {
    yaw = -0.55;
    pitch = 0.62;
    draw();
  };
  reset.addEventListener('click', resetView);

  canvas.addEventListener('keydown', (e: KeyboardEvent) => {
    const k = e.key;
    if (k === 'ArrowLeft') yaw -= 0.17;
    else if (k === 'ArrowRight') yaw += 0.17;
    else if (k === 'ArrowUp') pitch = Math.max(-1.5, pitch - 0.17);
    else if (k === 'ArrowDown') pitch = Math.min(1.5, pitch + 0.17);
    else if (k === '0') {
      resetView();
      e.preventDefault();
      return;
    } else return;
    e.preventDefault();
    draw();
  });

  let drag: { x: number; y: number; yaw: number; pitch: number } | null = null;
  canvas.addEventListener('pointerdown', (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e: PointerEvent) => {
    if (!drag) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
    pitch = Math.max(-1.5, Math.min(1.5, drag.pitch + (e.clientY - drag.y) * 0.01));
    draw();
  });
  const endDrag = () => {
    drag = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => draw()) : null;
  ro?.observe(stage);

  update(false);
  say.textContent = t(
    bi(
      'Перед вами полоска бумаги, сложенная по одной кривой складке. Подвигайте ползунок «Насколько согнута складка» и посмотрите, как вместе со складкой изгибается бумага по обе её стороны.',
      'This is a paper strip folded along one curved crease. Move the slider «How far the crease is folded» and watch the paper on both sides bend together with the crease.',
    ),
  );

  return {
    dispose() {
      cancelAnimationFrame(anim);
      ro?.disconnect();
      root.remove();
      style.remove();
    },
    describe: () =>
      t(
        bi(
          `Живая модель кривой складки. На листе проведена кривая «${CURVE_NAMES[curve].ru}». ${sayState(strip).ru} Линейчатые линии ${showRulings ? 'показаны' : 'скрыты'}: синие идут по одну сторону складки, зелёные по другую, и вдоль каждой из них бумага остаётся прямой. В углу показана развёртка того же листа, на которой все линейчатые линии параллельны.`,
          `A living model of a curved crease. The curve on the sheet is a ${CURVE_NAMES[curve].en}. ${sayState(strip).en} The rulings are ${showRulings ? 'shown' : 'hidden'}: the blue ones run on one side of the crease and the green ones on the other, and along each of them the paper stays straight. The corner shows the same sheet unfolded, where all the rulings are parallel.`,
        ),
      ),
  };
}

export const rulingsWidget: WidgetReg = { id: 'origami.m11.rulings', mount: mountRulings };
