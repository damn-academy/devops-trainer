// The page side of the layer `csintro.canvas` (layer.ts): a panel under the
// editor that draws the lines of the last run on a <canvas>, scaled to fit,
// with y pointing up as in the turtle's world. With `knob` in its props the
// panel also has a depth slider: moving it rewrites the line `depth = N` of
// the program and runs it again, so the learner sees the fractal grow level
// by level without editing the code.

import { bi, fmt, t } from '../../../core/i18n';
import { h } from '../../../core/dom';
import { registerPanel } from '../../../engine/code/panels';
import type { RunResult } from '../../../engine/code/types';
import type { CanvasDrawing } from './layer';
import './m07.css';

export interface CanvasPanelProps {
  /** The variable assigned in a line of its own that the slider rewrites (`depth`). */
  knob?: string;
  min?: number;
  max?: number;
}

const T = {
  empty: bi('Холст пуст: программа ещё не запускалась или её черепаха ничего не нарисовала. Нажмите «Запустить».', 'The canvas is empty: the program has not run yet, or its turtle drew nothing. Press Run.'),
  count: bi('Число отрезков, которые нарисовала черепаха: {n}.', 'The turtle drew {n} lines.'),
  cut: bi('Рисунок обрезан, потому что холст хранит не больше 40 000 отрезков.', 'The drawing is cut short: the canvas keeps at most 40,000 lines.'),
  knob: bi('Глубина рекурсии (строка {name} = …)', 'Recursion depth (the line {name} = …)'),
  noLine: bi('В программе нет строки «{name} = …», и ручке нечего менять.', 'The program has no line “{name} = …”, so the slider has nothing to change.'),
  label: bi('Рисунок программы', 'The program’s drawing'),
};

/** Draws the segments into a 2D context of w × h pixels, fitted with a margin. */
export function paint(ctx: CanvasRenderingContext2D, d: CanvasDrawing, w: number, hgt: number): void {
  ctx.clearRect(0, 0, w, hgt);
  if (!d.segs.length) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [a, b, c, e] of d.segs) {
    x0 = Math.min(x0, a, c); x1 = Math.max(x1, a, c);
    y0 = Math.min(y0, b, e); y1 = Math.max(y1, b, e);
  }
  const pad = 12;
  const k = Math.min((w - 2 * pad) / Math.max(x1 - x0, 1e-9), (hgt - 2 * pad) / Math.max(y1 - y0, 1e-9));
  const ox = (w - (x1 - x0) * k) / 2, oy = (hgt - (y1 - y0) * k) / 2;
  ctx.lineCap = 'round';
  for (const [a, b, c, e, ci, lw] of d.segs) {
    ctx.strokeStyle = d.colours[ci] ?? '#1f6feb';
    ctx.lineWidth = Math.max(0.6, lw);
    ctx.beginPath();
    ctx.moveTo(ox + (a - x0) * k, hgt - (oy + (b - y0) * k));
    ctx.lineTo(ox + (c - x0) * k, hgt - (oy + (e - y0) * k));
    ctx.stroke();
  }
}

registerPanel({
  id: 'csintro.canvas',
  title: bi('Холст черепахи', 'The turtle’s canvas'),
  mount(host, api, raw) {
    const props = (raw ?? {}) as CanvasPanelProps;
    const canvas = h('canvas.cs-canvas', { role: 'img', 'aria-label': t(T.label) }) as HTMLCanvasElement;
    const note = h('p.cs-canvas-note', { 'aria-live': 'polite' }, t(T.empty));
    let last: CanvasDrawing | null = null;
    const draw = () => {
      const w = Math.max(200, Math.min(host.clientWidth || 600, 640));
      const hgt = Math.round(w * 0.75);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hgt * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${hgt}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (last) paint(ctx, last, w, hgt);
      else ctx.clearRect(0, 0, w, hgt);
      note.textContent = !last || !last.segs.length ? t(T.empty) : `${t(fmt(T.count, { n: last.segs.length }))}${last.cut ? ` ${t(T.cut)}` : ''}`;
    };
    const show = (r: RunResult) => {
      last = (r.extra?.['csintro.canvas'] as CanvasDrawing | null | undefined) ?? null;
      draw();
    };
    const kids: HTMLElement[] = [];
    if (props.knob) {
      const name = props.knob;
      const pat = new RegExp(`^${name}\\s*=.*$`, 'm');
      const cur = () => Number(pat.exec(api.source())?.[0].split('=')[1]) || 0;
      const out = h('output.cs-canvas-val', {}, String(cur()));
      const input = h('input', { type: 'range', min: String(props.min ?? 0), max: String(props.max ?? 5), step: '1', value: String(cur()), 'aria-label': t(fmt(T.knob, { name })) }) as HTMLInputElement;
      let busy = false;
      input.addEventListener('change', async () => {
        const src = api.source();
        if (!pat.test(src)) {
          note.textContent = t(fmt(T.noLine, { name }));
          return;
        }
        out.textContent = input.value;
        api.setSource(src.replace(pat, `${name} = ${input.value}`));
        if (busy) return;
        busy = true;
        try {
          show(await api.runner.run({ lang: api.lang(), src: api.source(), layers: ['csintro.canvas'] }));
        } finally {
          busy = false;
        }
      });
      input.addEventListener('input', () => { out.textContent = input.value; });
      kids.push(h('label.cs-canvas-knob', {}, h('span', {}, t(fmt(T.knob, { name }))), input, out));
    }
    host.append(...kids, canvas, note);
    draw();
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return {
      onRun: show,
      dispose: () => window.removeEventListener('resize', onResize),
      describe: () => note.textContent ?? '',
    };
  },
});
