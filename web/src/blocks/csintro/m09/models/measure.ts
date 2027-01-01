// «Режим замера» (plan, module 9, lesson 9.1; §10.1 «Замер»): a panel under a
// code editor. The learner picks a function of their program and, where the
// lesson offers it, where the wanted item lies; «Замерить» runs the function
// on inputs of doubling size in the runner's growth test, which counts loop
// iterations and calls (ticks), and draws the points «размер — шаги» with a
// table of the counts and how many times each grew from the size before.
// A size that runs past the runner's five-second limit ends the measurement
// there, which is itself the lesson for exponential growth.

import { h, s } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { registerPanel, type PanelApi } from '../../../../engine/code/panels';
import type { CheckReport, GrowthTest } from '../../../../engine/code/types';
import './m09.css';

export interface MeasureCase {
  id: string;
  label: Bi;
  /** Python `gen(rng, n)` returning the argument list for size n. */
  gen: string;
}

export interface MeasureProps {
  /** Functions the learner may measure (the first is chosen). */
  fns: { name: string; label?: Bi }[];
  /** Where the wanted item lies, or what the input looks like; one generator each. */
  cases: MeasureCase[];
  sizes: number[];
  /** The case label of the choice, when the cases are about the input. */
  caseLabel?: Bi;
}

const T = {
  fn: bi('Какую функцию замерить', 'Which function to measure'),
  measure: bi('Замерить', 'Measure'),
  busy: bi('Идёт замер…', 'Measuring…'),
  idle: bi('Нажмите «Замерить»: функция выполнится на входах размером {sizes}, а панель посчитает её шаги.', 'Press Measure: the function runs on inputs of size {sizes}, and the panel counts its steps.'),
  n: bi('размер n', 'size n'),
  steps: bi('шагов', 'steps'),
  ratio: bi('во сколько раз больше, чем при n вдвое меньшем', 'how many times more than at half the n'),
  caption: bi('Шаги — это повторения циклов и вызовы функций вашей программы; встроенная функция вроде `len` считается за один шаг.', 'Steps are loop repetitions and function calls of your program; a built-in such as `len` counts as one step.'),
  stopped: bi('На n = {n} замер остановлен: {why}. Шаги для больших размеров не посчитаны.', 'At n = {n} the measurement stopped: {why}. Steps for larger sizes were not counted.'),
  timeout: bi('функция не уложилась в пять секунд', 'the function did not finish within five seconds'),
  summary: bi('При каждом удвоении n число шагов росло примерно в {r} раза.', 'Each time n doubled, the step count grew about {r} times.'),
  same: bi('При удвоении n число шагов почти не менялось.', 'As n doubled, the step count hardly changed.'),
  chart: bi('Точки «размер n — шаги»', 'The points “size n — steps”'),
};

const ru = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',');

function chart(sizes: number[], ops: number[]): SVGElement {
  const W = 320, H = 184, L = 52, B = 26, R = 12, TOP = 26;
  const xmax = sizes[sizes.length - 1] || 1;
  const ymax = Math.max(1, ...ops);
  const x = (n: number) => L + (n / xmax) * (W - L - R);
  const y = (v: number) => H - B - (v / ymax) * (H - B - TOP);
  const svg = s('svg.m9-chart', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${t(T.chart)}: ${sizes.slice(0, ops.length).map((n, i) => `${n} → ${ops[i]}`).join(', ')}` });
  svg.append(s('line.m9-axis', { x1: L, y1: H - B, x2: W - R, y2: H - B }), s('line.m9-axis', { x1: L, y1: TOP, x2: L, y2: H - B }));
  svg.append(s('text.m9-axis-t', { x: W - R, y: H - 6, 'text-anchor': 'end' }, `${t(T.n)} →`), s('text.m9-axis-t', { x: 4, y: 12 }, `${t(T.steps)} ↑`));
  // The axis name sits above the plot and the largest value beside the top of the axis, so they never overlap.
  svg.append(s('line.m9-axis', { x1: L - 3, y1: TOP, x2: L, y2: TOP }), s('text.m9-axis-t', { x: L - 6, y: TOP + 4, 'text-anchor': 'end' }, String(ymax)));
  if (ops.length > 1) svg.append(s('path.m9-line', { d: ops.map((v, i) => `${i ? 'L' : 'M'}${x(sizes[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ') }));
  ops.forEach((v, i) => svg.append(s('circle.m9-dot', { cx: x(sizes[i]), cy: y(v), r: 3.5 })));
  return svg;
}

function mountMeasure(host: HTMLElement, api: PanelApi, raw: unknown) {
  const p = raw as MeasureProps;
  let fn = p.fns[0].name;
  let cs = p.cases[0];
  // One name per panel, so the radio buttons of this panel form one group and only one of them stays checked.
  const group = `m9-case-${Math.random().toString(36).slice(2)}`;
  const status = h('p.m9-status', { role: 'status', 'aria-live': 'polite' }, t(fmt(T.idle, { sizes: p.sizes.join(', ') })));
  const result = h('div.m9-result');
  const pick = p.fns.length > 1 ? h('label.m9-pick', {}, t(T.fn), ' ', h('select', { onchange: (e: Event) => { fn = (e.target as HTMLSelectElement).value; } }, ...p.fns.map((f) => h('option', { value: f.name }, f.label ? `${f.name}: ${t(f.label)}` : f.name)))) : null;
  const cases = p.cases.length > 1
    ? h('fieldset.m9-cases', {}, h('legend', {}, t(p.caseLabel ?? bi('Где лежит искомое', 'Where the wanted item lies'))),
        ...p.cases.map((c, i) => h('label', {}, h('input', { type: 'radio', name: group, value: c.id, checked: i === 0, onchange: () => { cs = c; } }), ' ', t(c.label))))
    : null;
  const btn = h('button.btn', { type: 'button', onclick: () => void go() }, t(T.measure)) as HTMLButtonElement;
  host.append(h('div.m9-measure', {}, pick, cases, btn, status, result));

  async function go() {
    btn.disabled = true;
    status.textContent = t(T.busy);
    const test: GrowthTest = { kind: 'growth', id: 'measure', fn, gen: cs.gen, sizes: p.sizes, max: '2^n' };
    let r: CheckReport;
    try {
      r = await api.runner.check({ id: 'csintro-measure', lang: 'python', tests: [test], totalMs: 40_000 }, api.source(), `measure:${fn}:${cs.id}`);
    } catch (e) {
      status.textContent = String(e);
      btn.disabled = false;
      return;
    }
    btn.disabled = false;
    const g = r.tests[0];
    const ops = g?.growth?.ops ?? [];
    result.replaceChildren();
    if (!ops.length) {
      const err = g?.error ?? g?.cases.find((c) => c.error)?.error;
      status.textContent = err ? `${err.type}: ${err.message}` : t(fmt(T.stopped, { n: p.sizes[0], why: t(T.timeout) }));
      return;
    }
    const rows = ops.map((v, i) => h('tr', {}, h('td', {}, String(p.sizes[i])), h('td', {}, String(v)), h('td', {}, i ? `× ${ru(v / Math.max(1, ops[i - 1]))}` : '—')));
    result.append(
      chart(p.sizes, ops),
      h('table.m9-table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, t(T.n)), h('th', { scope: 'col' }, t(T.steps)), h('th', { scope: 'col' }, t(T.ratio)))), h('tbody', {}, ...rows)),
      h('p.m9-note', {}, t(T.caption)),
    );
    const ratios = ops.slice(1).map((v, i) => v / Math.max(1, ops[i]));
    const tail = ratios.slice(-2);
    const lines: string[] = [];
    const mean = tail.length ? tail.reduce((a, b) => a + b, 0) / tail.length : 0;
    if (tail.length) lines.push(mean < 1.1 ? t(T.same) : t(fmt(T.summary, { r: ru(mean) })));
    if (ops.length < p.sizes.length) {
      const err = g?.error ?? g?.cases.find((c) => c.error)?.error;
      lines.push(t(fmt(T.stopped, { n: p.sizes[ops.length], why: err && err.type !== 'TimeLimit' ? `${err.type}: ${err.message}` : t(T.timeout) })));
    }
    status.textContent = lines.join(' ');
  }
  return { dispose: () => host.replaceChildren() };
}

registerPanel({ id: 'csintro.measure', title: bi('Замер шагов', 'Measuring steps'), mount: mountMeasure });
