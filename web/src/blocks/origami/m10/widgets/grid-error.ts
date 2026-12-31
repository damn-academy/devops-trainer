// Living model origami.m10.grid-error (lesson origami.grid): how the error of
// one crease spreads over a grid folded in two ways. A strip 250 mm long is
// divided into 16, 32 or 64 parts. «Пополам» folds it in half, then each half
// in half and so on: every new crease lands midway between two creases that
// already exist (or the edges), plus its own small random error. «От
// предыдущей» lays every new crease one division width from the previous one,
// plus the same kind of error. The widget draws where the creases landed
// beside the ideal marks, magnifies each crease's drift in a bar row under the
// strip, and shows the worst drift of both methods side by side. «Сложить
// заново» draws new random errors. Halving keeps the drift near the error of
// one fold; measuring from the previous crease adds the errors up like a
// random walk, so the far end drifts most.

import { bi, t, type Bi } from '../../../../core/i18n';
import { h, s } from '../../../../core/dom';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';

export const STRIP_MM = 250;
export type Divisions = 16 | 32 | 64;

/** A small seeded generator (mulberry32), so a draw can be repeated in tests. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GridRun {
  ideal: number[];
  /** Crease positions in mm, index 0 and n are the edges of the strip. */
  halving: number[];
  measured: number[];
  worstHalving: number;
  worstMeasured: number;
}

/** Both methods on the same strip with the same error bound (mm), from one seed. */
export function simulate(n: Divisions, errMm: number, seed: number): GridRun {
  const r = rng(seed);
  const e = () => (r() * 2 - 1) * errMm;
  const step = STRIP_MM / n;
  const ideal = Array.from({ length: n + 1 }, (_, k) => k * step);
  const halving: number[] = new Array<number>(n + 1).fill(NaN);
  halving[0] = 0;
  halving[n] = STRIP_MM;
  for (let gap = n; gap >= 2; gap /= 2) {
    const half = gap / 2;
    for (let k = half; k < n; k += gap) halving[k] = (halving[k - half]! + halving[k + half]!) / 2 + e();
  }
  const measured: number[] = [0];
  for (let k = 1; k < n; k++) measured.push(measured[k - 1]! + step + e());
  measured.push(STRIP_MM);
  const worst = (p: number[]) => p.reduce((m, x, k) => Math.max(m, Math.abs(x - ideal[k]!)), 0);
  return { ideal, halving, measured, worstHalving: worst(halving), worstMeasured: worst(measured) };
}

const css = `
.m10g { display: grid; gap: 14px; font-family: var(--font-ui); font-size: 14px; }
.m10g-controls { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
.m10g-controls fieldset { border: 0; padding: 0; margin: 0; display: flex; gap: 10px; align-items: center; }
.m10g-controls legend { float: left; margin-right: 8px; }
.m10g-controls label { display: inline-flex; gap: 6px; align-items: center; min-height: 24px; }
.m10g-err { display: flex; gap: 10px; align-items: center; }
.m10g-err input { width: 180px; }
.m10g-btn { font: inherit; border: 0; border-radius: 8px; padding: 8px 16px; min-height: 32px; background: var(--accent, #2f6fdd); color: #fff; cursor: pointer; }
.m10g-btn:focus-visible, .m10g input:focus-visible { outline: 2px solid var(--accent, #2f6fdd); outline-offset: 2px; }
.m10g-row { display: grid; gap: 4px; }
.m10g-row h4 { margin: 0; font-size: 14px; }
.m10g svg { width: 100%; height: auto; display: block; }
.m10g-sum { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.m10g-sum div { border: 1px solid var(--line, #d8dee9); border-radius: 10px; padding: 10px 12px; }
.m10g-sum b { display: block; font-size: 22px; font-variant-numeric: tabular-nums; }
.m10g-legend { display: flex; flex-wrap: wrap; gap: 14px; color: var(--muted, #5a6577); font-size: 13px; }
.m10g-legend i { display: inline-block; width: 14px; height: 4px; vertical-align: middle; margin-right: 6px; }
`;

/** How much the bars under a strip magnify the drift relative to the strip itself. */
const MAGNIFY = 5;
const OK = '#3f9d6e';
const WARN = '#d49b2a';
const BAD = '#c4553a';
const colour = (d: number) => (d <= 0.5 ? OK : d <= 1.5 ? WARN : BAD);
const mm = (x: number) => `${x.toFixed(1).replace('.', t(bi(',', '.')))}\u00a0${t(bi('мм', 'mm'))}`;

function stripSvg(run: GridRun, which: 'halving' | 'measured', n: Divisions): SVGElement {
  const W = 660;
  const pad = 10;
  const x = (v: number) => pad + (v / STRIP_MM) * (W - 2 * pad);
  const pos = run[which];
  const kids: SVGElement[] = [s('rect', { x: pad, y: 6, width: W - 2 * pad, height: 34, rx: 3, fill: 'var(--paper, #fbf7ef)', stroke: 'var(--line, #b9c1cf)' })];
  for (let k = 1; k < n; k++) {
    kids.push(s('line', { x1: x(run.ideal[k]!), y1: 2, x2: x(run.ideal[k]!), y2: 8, stroke: 'var(--muted, #5a6577)', 'stroke-width': 1 }));
    const d = Math.abs(pos[k]! - run.ideal[k]!);
    kids.push(s('line', { x1: x(pos[k]!), y1: 8, x2: x(pos[k]!), y2: 38, stroke: colour(d), 'stroke-width': n === 64 ? 1 : 1.6 }));
  }
  // The drift of every crease, magnified 5 times, as a bar from the zero line;
  // a bar longer than the band is cut at its edge (its colour is red anyway).
  const zero = 82;
  const scale = MAGNIFY * ((W - 2 * pad) / STRIP_MM);
  kids.push(s('line', { x1: pad, y1: zero, x2: W - pad, y2: zero, stroke: 'var(--line, #b9c1cf)' }));
  for (let k = 1; k < n; k++) {
    const dev = pos[k]! - run.ideal[k]!;
    const len = Math.max(-36, Math.min(36, dev * scale));
    kids.push(s('line', { x1: x(run.ideal[k]!), y1: zero, x2: x(run.ideal[k]!), y2: zero - len, stroke: colour(Math.abs(dev)), 'stroke-width': n === 64 ? 2 : 4 }));
  }
  return s('svg', { viewBox: `0 0 ${W} 122`, role: 'img', 'aria-label': t(which === 'halving' ? bi('Полоса, сложенная делением пополам', 'The strip folded by halving') : bi('Полоса, сложенная отмериванием от предыдущей складки', 'The strip folded by measuring from the previous crease')) }, ...kids);
}

export function mountGridError(el: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const style = h('style', {}, css);
  const root = h('div.m10g');
  el.append(style, root);
  let n: Divisions = 32;
  let err = 0.4;
  let seed = 1;
  let touched = false;
  let run = simulate(n, err, seed);

  const touch = () => {
    if (touched) return;
    touched = true;
    ctx.complete();
  };

  const radios = ([16, 32, 64] as Divisions[]).map((v) => {
    const input = h('input', { type: 'radio', name: `m10g-n-${Math.random().toString(36).slice(2)}`, value: String(v) });
    input.checked = v === n;
    input.addEventListener('change', () => {
      n = v;
      update();
      touch();
    });
    return { v, input };
  });
  radios.forEach((r) => (r.input.name = radios[0]!.input.name));
  const errOut = h('output', {}, mm(err));
  const errInput = h('input', { type: 'range', min: '0.1', max: '1.5', step: '0.1', value: String(err), 'aria-label': t(bi('Неточность одной складки, мм', 'Error of one fold, mm')) });
  errInput.addEventListener('input', () => {
    err = Number(errInput.value);
    errOut.textContent = mm(err);
    update();
    touch();
  });
  const again = h('button.m10g-btn', { type: 'button' }, t(bi('Сложить заново', 'Fold again')));
  again.addEventListener('click', () => {
    seed += 1;
    update();
    touch();
    ctx.record({ kind: 'x.origami.m10.grid', n, err, worstHalving: run.worstHalving, worstMeasured: run.worstMeasured });
  });

  const controls = h(
    'div.m10g-controls',
    {},
    h('fieldset', {}, h('legend', {}, t(bi('На сколько частей делить', 'How many parts'))), ...radios.map((r) => h('label', {}, r.input, String(r.v)))),
    h('label.m10g-err', {}, t(bi('Неточность одной складки', 'Error of one fold')), errInput, errOut),
    again,
  );
  const rowHalving = h('div.m10g-row');
  const rowMeasured = h('div.m10g-row');
  const sum = h('div.m10g-sum', { 'aria-live': 'polite' });
  const legend = h(
    'div.m10g-legend',
    {},
    h('span', {}, h('i', { style: 'background: var(--muted, #5a6577)' }), t(bi('риска сверху показывает, где должна быть складка', 'a tick on top shows where the crease should be'))),
    h('span', {}, h('i', { style: `background:${OK}` }), t(bi('не дальше 0,5 мм от риски', 'within 0.5 mm of the tick'))),
    h('span', {}, h('i', { style: `background:${WARN}` }), t(bi('от 0,5 до 1,5 мм', '0.5 to 1.5 mm'))),
    h('span', {}, h('i', { style: `background:${BAD}` }), t(bi('дальше 1,5 мм', 'more than 1.5 mm'))),
    h('span', {}, t(bi('столбики под полосой показывают отклонение каждой складки, увеличенное в 5 раз', 'bars under the strip show the drift of each crease, magnified 5 times'))),
  );
  root.append(controls, rowHalving, rowMeasured, sum, legend);

  function update(): void {
    run = simulate(n, err, seed);
    rowHalving.replaceChildren(h('h4', {}, t(bi('Пополам: каждая складка ложится посередине между двумя готовыми', 'Halving: each crease lands midway between two finished ones'))), stripSvg(run, 'halving', n));
    rowMeasured.replaceChildren(h('h4', {}, t(bi('От предыдущей: каждая складка отмеряется от соседней', 'From the previous: each crease is measured from its neighbour'))), stripSvg(run, 'measured', n));
    const lastStrip = STRIP_MM - run.measured[n - 1]!;
    sum.replaceChildren(
      h('div', {}, t(bi('Самая большая ошибка при делении пополам', 'Worst drift when halving')), h('b', {}, mm(run.worstHalving))),
      h(
        'div',
        {},
        t(bi('Самая большая ошибка при отмеривании от предыдущей', 'Worst drift when measuring from the previous')),
        h('b', {}, mm(run.worstMeasured)),
        t(fmt2(bi('Последняя полоса вышла шириной {w} вместо {i}.', 'The last strip came out {w} wide instead of {i}.'), { w: mm(lastStrip), i: mm(STRIP_MM / n) })),
      ),
    );
  }
  update();

  return {
    dispose() {
      root.remove();
      style.remove();
    },
    describe: () =>
      t(
        fmt2(
          bi(
            'Полоса длиной 250 мм разделена на {n} частей двумя способами при неточности одной складки {e}. При делении пополам самая большая ошибка составила {a}, при отмеривании каждой складки от предыдущей — {b}.',
            'A 250 mm strip is divided into {n} parts in two ways with an error of {e} per fold. Halving gave a worst drift of {a}, measuring each crease from the previous one gave {b}.',
          ),
          { n, e: mm(err), a: mm(run.worstHalving), b: mm(run.worstMeasured) },
        ),
      ),
  };
}

function fmt2(b: Bi, vars: Record<string, string | number>): Bi {
  const fill = (x: string) => x.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  return { ru: fill(b.ru), en: fill(b.en) };
}

export const gridErrorWidget: WidgetReg = { id: 'origami.m10.grid-error', mount: mountGridError };
