// Two views of the editor's side panel added by module 9 of the course arch:
// «Verilog», the learner's circuit as structural Verilog (verilog.ts) with a
// line per part, where pressing a line selects its part on the schematic and
// selecting a part lights its lines; and «ПЛИС», the circuit mapped onto
// four-input lookup tables (fpga.ts) with the contents of every table and
// the wire length of its placement on a grid of logic blocks.

import { clear, h } from '../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../core/i18n';
import type { Mapping, Placement } from '../fpga';
import type { CircuitFile, EngineError } from '../types';
import { toVerilog } from '../verilog';
import type { Engine } from './client';
import type { Panel } from './views';

const T = {
  verilogNote: bi('Так ваша схема выглядит на языке Verilog: каждая деталь занимает строку, каждый провод получил имя. Нажмите на строку, чтобы выделить её деталь на схеме, или на деталь, чтобы подсветить её строку.', 'This is your circuit in the Verilog language: each part takes a line, and each wire has a name. Press a line to select its part on the schematic, or a part to light its line.'),
  fpgaSum: bi('Движок разложил схему по таблицам на {k} входа и получил {n}, а самый длинный путь от входа к выходу проходит через {d}. После размещения на сетке блоков провода проходят {l}.', 'The engine laid the circuit out on tables of {k} inputs and got {n}, and the longest path from an input to an output goes through {d}. After placement on the grid of blocks the wires pass {l}.'),
  fpgaRow: bi('{id} выдаёт {s}; входы: {i}; строки 0–{last}: {rows}', '{id} puts out {s}; inputs: {i}; rows 0–{last}: {rows}'),
  fpgaNone: bi('В схеме нет ни одного вентиля, которому нужна таблица: выходы подключены прямо ко входам или к константам.', 'The circuit has no gate that needs a table: the outputs are wired straight to inputs or constants.'),
  fpgaOut: bi('Выход {o} берёт значение из {f}.', 'Output {o} takes its value from {f}.'),
};

/** A count with its word in both languages: «3 таблицы», «1 таблицу», «26 переключателей». */
const tables = (n: number): Bi => bi(`${n} ${pluralRu(n, ['таблицу', 'таблицы', 'таблиц'])}`, `${n} table${n === 1 ? '' : 's'}`);
const boxes = (n: number): Bi => bi(`${n} ${pluralRu(n, ['переключатель', 'переключателя', 'переключателей'])}`, `${n} switch box${n === 1 ? '' : 'es'}`);
const fill = (b: Bi, vars: Record<string, string | number | Bi>): Bi => {
  const one = (lang: 'ru' | 'en') => b[lang].replace(/\{(\w+)\}/g, (m, k) => { const v = vars[k]; return v === undefined ? m : typeof v === 'object' ? v[lang] : String(v); });
  return { ru: one('ru'), en: one('en') };
};

export interface VerilogOpts {
  file(): CircuitFile;
  /** The part selected on the schematic, if any. */
  selected(): string | null;
  /** Select a part of the main chip (from a line). */
  select(part: string): void;
}

export function mountVerilog(el: HTMLElement, o: VerilogOpts): Panel {
  const box = h('div.le-verilog');
  el.append(h('p.muted.small', {}, t(T.verilogNote)), box);
  function update() {
    clear(box);
    const f = o.file();
    const v = toVerilog(f);
    const sel = o.selected();
    const pre = h('pre.le-vl', { 'aria-label': 'Verilog' });
    let first: HTMLElement | null = null;
    v.lines.forEach((l, i) => {
      const on = !!sel && l.chip === f.main && l.part === sel;
      const clickable = l.chip === f.main && !!l.part;
      const row = h(`span.le-vl-line${on ? '.on' : ''}${clickable ? '.link' : ''}`, { 'data-line': String(i), ...(clickable ? { role: 'button', tabindex: 0 } : {}) }, `${l.text}\n`);
      if (clickable) {
        const go = () => o.select(l.part!);
        row.addEventListener('click', go);
        row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      }
      if (on && !first) first = row;
      pre.append(row);
    });
    box.append(pre);
    (first as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' });
  }
  return { id: 'verilog', update, dispose: () => el.replaceChildren() };
}

export interface FpgaOpts { engine: Engine; file(): CircuitFile; k?: number }

export function mountFpga(el: HTMLElement, o: FpgaOpts): Panel {
  const box = h('div.le-fpga');
  el.append(box);
  async function update() {
    let r: { mapping: Mapping; placement: Placement };
    try {
      r = await o.engine.call<{ mapping: Mapping; placement: Placement }>({ type: 'fpga', file: o.file(), k: o.k ?? 4 });
    } catch (e) {
      clear(box);
      const info = (e as { info?: EngineError }).info;
      box.append(h('p.err', {}, t(info?.message ?? bi('Схему не удалось разложить по таблицам.', 'The circuit could not be laid out on tables.'))));
      return;
    }
    clear(box);
    const m = r.mapping;
    if (!m.luts.length) box.append(h('p', {}, t(T.fpgaNone)));
    else box.append(h('p', {}, t(fill(T.fpgaSum, { k: m.k, n: tables(m.luts.length), d: tables(m.depth), l: boxes(r.placement.length) }))));
    const list = h('ul.le-fpga-list');
    for (const l of m.luts) {
      const n = 1 << m.k;
      const rows = Array.from({ length: n }, (_, a) => l.table[a % l.table.length]).join('');
      list.append(h('li.small', {}, t(fmt(T.fpgaRow, { id: l.id, s: l.signal, i: l.inputs.map((x, j) => `i${j} = ${x}`).join(', '), last: n - 1, rows: rows.replace(/(.{4})/g, '$1 ').trim() }))));
    }
    box.append(list);
    for (const out of m.outputs) box.append(h('p.small.muted', {}, t(fmt(T.fpgaOut, { o: out.name, f: out.from }))));
  }
  return { id: 'fpga', update, dispose: () => el.replaceChildren() };
}
