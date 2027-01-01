// The clock steps view of the editor: a table of a sequential spec, one row
// per step of a clock sequence (the inputs the step sets, whether a clock
// edge comes, the inputs changed while the clock is high), with the outputs
// after the step. On a wide screen it shows the outputs the specification
// requires, so the learner can compare them with the circuit step by step;
// on a phone it is the phone task of a sequential circuit: the learner fills
// in the outputs after every step (plan §9.1, the «fill in the table» tasks
// of the narrow screen, for circuits with memory). The expected values come
// from the spec's own model, run here on plain word arrays, so the view
// needs neither the worker nor the simulators.

import { clear, h } from '../../../core/dom';
import { bi, fmt, t } from '../../../core/i18n';
import type { ChipSpec, SeqStep } from '../spec';
import type { PortDecl } from '../types';
import type { Panel } from './views';

export interface SeqOpts {
  spec: ChipSpec;
  /** The steps to show (default: the first clock sequence of the spec, up to 10 steps). */
  steps?: SeqStep[];
  /** The learner fills in the outputs instead of reading them (the phone task). */
  fill?: boolean;
  onFilled?(): void;
}

export interface SeqRow {
  /** The inputs after the step, the clock left out. */
  inputs: Record<string, number>;
  /** The inputs the step changed while the clock was high. */
  high?: Record<string, number>;
  edge: boolean;
  outputs: Record<string, number>;
}

const w = (p: PortDecl) => Math.max(1, Math.min(32, p.width ?? 1));
const mask = (n: number) => (n >= 32 ? 0xffffffff : 2 ** n - 1);

/** Runs a spec's model through steps, as the check does, and returns the outputs after each step. */
export function seqRows(spec: ChipSpec, steps: SeqStep[]): SeqRow[] {
  const ins = new Uint32Array(spec.inputs.length);
  const outs = new Uint32Array(spec.outputs.length);
  const st = new Uint32Array(Math.max(1, spec.state ?? 0));
  spec.init?.(st);
  const cur: Record<string, number> = {};
  const set = (v: Record<string, number> = {}) => spec.inputs.forEach((p, i) => {
    if (v[p.name] === undefined) return;
    ins[i] = (v[p.name] & mask(w(p))) >>> 0;
    if (p.name !== spec.clock) cur[p.name] = ins[i];
  });
  spec.inputs.forEach((p) => { if (p.name !== spec.clock) cur[p.name] = 0; });
  return steps.map((s) => {
    set(s.set);
    const edge = !!spec.clock && (s.tick ?? true);
    if (!spec.clock) spec.tick?.(ins, st);
    else if (edge) { spec.tick?.(ins, st); if (s.high) set(s.high); }
    spec.comb(ins, outs, st);
    return { inputs: { ...cur }, ...(edge && s.high ? { high: s.high } : {}), edge, outputs: Object.fromEntries(spec.outputs.map((p, i) => [p.name, (outs[i] & mask(w(p))) >>> 0])) };
  });
}

/** The steps a view shows: the given ones or the first sequence of the spec. */
export const seqSteps = (spec: ChipSpec, steps?: SeqStep[]): SeqStep[] => steps ?? (spec.tests?.sequences?.[0] ?? []).slice(0, 10);

const fmtV = (x: number, width: number) => (width <= 4 ? String(x) : `0x${x.toString(16).toUpperCase()}`);

export function mountSeqTable(el: HTMLElement, o: SeqOpts): Panel {
  const box = h('div.le-table-box.le-seq');
  el.append(box);
  const steps = seqSteps(o.spec, o.steps);
  const rows = seqRows(o.spec, steps);
  const ins = o.spec.inputs.filter((p) => p.name !== o.spec.clock);
  const outs = o.spec.outputs;
  const guesses = new Map<string, number>();

  function render() {
    clear(box);
    box.append(h('p.small', {}, t(o.fill
      ? bi('Задание для телефона: схема проходит шаги сверху вниз, начиная с нулей в памяти. Для каждого шага решите, что покажут выходы после него, и нажимайте на клетку со знаком вопроса, пока в ней не окажется нужное значение, а числа из нескольких битов впишите.', 'The phone task: the circuit goes through the steps from top to bottom, starting with zeros in its memory. For each step decide what the outputs show after it, and tap the cell with the question mark until it holds the value you need; type numbers of several bits.')
      : o.spec.clock
        ? bi('Шаги проверки сверху вниз, начиная с нулей в памяти: какие входы подаёт шаг, приходит ли фронт такта и что по условию должны показать выходы после шага. Повторите шаги кнопкой «Шаг такта» и сравните выходы своей схемы.', 'The steps of the check from top to bottom, starting with zeros in memory: which inputs a step sets, whether a clock edge comes, and what the outputs must show after the step by the specification. Repeat the steps with the “Clock step” button and compare your circuit’s outputs.')
        : bi('Шаги проверки сверху вниз, начиная с нулей в памяти: какие входы подаёт шаг и что по условию должны показать выходы после него. Переключайте входы своей схемы в том же порядке и сравнивайте выходы.', 'The steps of the check from top to bottom, starting with zeros in memory: which inputs a step sets and what the outputs must show after it by the specification. Switch your circuit’s inputs in the same order and compare the outputs.'))));
    const table = h('table.le-table');
    table.append(h('thead', {}, h('tr', {},
      h('th', { scope: 'col' }, t(bi('Шаг', 'Step'))),
      ...ins.map((p) => h('th.in', { scope: 'col' }, p.name)),
      ...(o.spec.clock ? [h('th', { scope: 'col' }, t(bi('Фронт', 'Edge')))] : []),
      ...outs.map((p) => h('th.out', { scope: 'col' }, o.fill ? `${p.name}?` : p.name)),
    )));
    const body = h('tbody');
    rows.forEach((r, i) => {
      const tr = h('tr');
      tr.append(h('td', {}, String(i + 1)));
      for (const p of ins) {
        const hv = r.high?.[p.name];
        tr.append(h('td.in', {}, fmtV(r.inputs[p.name] ?? 0, w(p)), hv !== undefined ? h('span.le-seq-high', { title: t(bi('значение после фронта, пока такт равен 1', 'the value after the edge, while the clock is 1')) }, ` → ${fmtV(hv, w(p))}`) : ''));
      }
      if (o.spec.clock) tr.append(h('td', {}, r.edge ? '↑' : '—'));
      for (const p of outs) {
        if (!o.fill) { tr.append(h('td.out', {}, fmtV(r.outputs[p.name], w(p)))); continue; }
        const k = `${i}/${p.name}`;
        const g = guesses.get(k);
        if (w(p) > 1) {
          // A number: decimal or 0x… hexadecimal, as the table writes it.
          const inp = h('input.le-seq-num', { type: 'text', inputmode: 'text', size: 4, value: g === undefined ? '' : fmtV(g, w(p)), placeholder: '?', 'aria-label': t(fmt(bi('Шаг {r}, выход {n}', 'Step {r}, output {n}'), { r: i + 1, n: p.name })) }) as HTMLInputElement;
          inp.addEventListener('change', () => { const x = inp.value.trim(); const n = /^0x[0-9a-f]+$/i.test(x) ? parseInt(x, 16) : /^\d+$/.test(x) ? Number(x) : NaN; if (Number.isFinite(n)) guesses.set(k, (n & mask(w(p))) >>> 0); else guesses.delete(k); });
          tr.append(h('td.out', {}, inp));
          continue;
        }
        const btn = h('button.le-cell', { type: 'button', 'aria-label': t(fmt(bi('Шаг {r}, выход {n}: {v}. Нажмите, чтобы изменить.', 'Step {r}, output {n}: {v}. Press to change.'), { r: i + 1, n: p.name, v: g === undefined ? '?' : fmtV(g, w(p)) })) }, g === undefined ? '?' : fmtV(g, w(p)));
        btn.addEventListener('click', () => { guesses.set(k, g === undefined ? 0 : g ? 0 : 1); render(); });
        tr.append(h('td.out', {}, btn));
      }
      body.append(tr);
    });
    table.append(body);
    box.append(h('div.le-table-scroll', {}, table));
    if (o.spec.clock && rows.some((r) => r.high)) box.append(h('p.muted.small', {}, t(bi('Стрелка → у входа значит, что вход изменился уже после фронта, пока такт ещё равен единице.', 'An arrow → at an input means the input changed after the edge, while the clock is still 1.'))));
    if (!o.fill) return;
    const res = h('p.le-result', { role: 'status' });
    box.append(h('button.btn.primary', {
      type: 'button',
      onclick: () => {
        if (rows.some((_r, i) => outs.some((p) => !guesses.has(`${i}/${p.name}`)))) { res.textContent = t(bi('Заполните все клетки со знаком вопроса: для каждого шага решите, что покажет выход.', 'Fill in every cell with a question mark: for each step decide what the output shows.')); return; }
        const wrong = rows.findIndex((r, i) => outs.some((p) => guesses.get(`${i}/${p.name}`) !== r.outputs[p.name]));
        if (wrong < 0) { res.className = 'le-result ok'; res.textContent = t(bi('Все шаги заполнены верно.', 'Every step is right.')); o.onFilled?.(); return; }
        res.className = 'le-result bad';
        res.textContent = t(fmt(bi('На шаге {r} выход другой. Вспомните, что схема хранила после шага {p}, и что с этим сделает фронт такта.', 'Step {r} has a different output. Recall what the circuit stored after step {p} and what the clock edge does with it.'), { r: wrong + 1, p: Math.max(1, wrong) }));
      },
    }, t(bi('Проверить шаги', 'Check the steps'))), res);
  }

  render();
  return { id: 'steps', dispose: () => box.remove() };
}
