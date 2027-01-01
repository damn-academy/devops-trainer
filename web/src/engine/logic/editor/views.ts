// The views of the side panel: the truth table (built from the spec's test
// vectors or from every combination of the inputs, the row of the current
// inputs highlighted, mismatches with the spec marked), the waveform of the
// ports in event mode (from the engine's trace, with two cursors and the
// interval between them) and the virtual VGA monitor.

import { clear, h, s } from '../../../core/dom';
import { bi, fmt, t } from '../../../core/i18n';
import type { ChipSpec, Inputs } from '../spec';
import type { ChipDef, Val } from '../types';
import { maskOf, toNumber } from '../values';
import { total, VGA_MODES, type VgaReport } from '../vga';
import type { TableRow, TraceResult } from '../worker';
import type { Engine } from './client';

export interface Panel {
  id: string;
  update?(): Promise<void> | void;
  reset?(): void;
  dispose(): void;
}

const show = (x: Val | undefined, w: number): string => {
  if (!x) return '?';
  const n = toNumber(x, w);
  if (n !== null) return w > 4 ? `0x${n.toString(16).toUpperCase()}` : String(n);
  return (x.d & maskOf(w)) === 0 && !x.v ? 'Z' : 'X';
};

// ── truth table ──

export interface TableOpts {
  engine: Engine;
  spec?: ChipSpec;
  def: ChipDef;
  current(): Record<string, number>;
  /** The learner fills in the outputs instead of reading them (the phone task). */
  fill?: boolean;
  onFilled?(): void;
  /** The rows to show instead of the spec's test vectors (a short phone table for wide inputs). */
  rows?: Inputs[];
}

const CLOCKS = ['clk', 'clock', 'CLK'];

export function mountTable(el: HTMLElement, o: TableOpts): Panel {
  const box = h('div.le-table-box');
  el.append(box);
  let rows: TableRow[] = [];
  const guesses = new Map<string, number>();
  const ins = (o.spec?.inputs ?? o.def.inputs).filter((p) => !CLOCKS.includes(p.name));
  const outs = o.spec?.outputs ?? o.def.outputs;
  const sequential = !!(o.spec?.clock || o.spec?.tick) || o.def.inputs.some((p) => CLOCKS.includes(p.name));
  const bits = ins.reduce((a, p) => a + (p.width ?? 1), 0);

  async function update() {
    clear(box);
    if (sequential) {
      box.append(h('p.muted', {}, t(bi('У схемы с памятью выход зависит не только от входов, но и от того, что она хранит, поэтому таблица истинности для неё не строится: смотрите осциллограмму и шаги такта.', 'In a circuit with memory the output depends on what it stores, not only on the inputs, so it has no truth table: watch the waveform and the clock steps.'))));
      return;
    }
    if (!o.spec && bits > 6) {
      box.append(h('p.muted', {}, t(fmt(bi('У схемы {n} входных битов, это {r} строк: такая таблица не помещается на экран.', 'The circuit has {n} input bits, which makes {r} rows: such a table does not fit the screen.'), { n: bits, r: 2 ** bits }))));
      return;
    }
    const list = o.spec ? undefined : Array.from({ length: 2 ** bits }, (_, k) => {
      const v: Record<string, number> = {};
      let off = 0;
      for (const p of ins) { const w = p.width ?? 1; v[p.name] = Math.floor(k / 2 ** off) % 2 ** w; off += w; }
      return v;
    });
    try {
      rows = await o.engine.call<TableRow[]>({ type: 'table', ...(o.spec ? { spec: o.spec.id } : { rows: list }), ...(o.rows ? { rows: o.rows } : {}), outputs: outs.map((p) => p.name) });
    } catch (e) {
      box.append(h('p.err', {}, t((e as { info?: { message?: { ru: string; en: string } } }).info?.message ?? bi('Таблицу построить не удалось: схема не запускается.', 'The table could not be built: the circuit does not run.'))));
      return;
    }
    const cur = o.current();
    const table = h('table.le-table');
    const head = h('tr', {}, ...ins.map((p) => h('th.in', { scope: 'col' }, p.name)), ...outs.map((p) => h('th.out', { scope: 'col' }, o.fill ? `${p.name}?` : p.name)), ...(!o.fill && rows.some((r) => r.want) ? outs.map((p) => h('th.want', { scope: 'col' }, t(fmt(bi('{n} по условию', '{n} required'), { n: p.name })))) : []));
    table.append(h('thead', {}, head));
    const body = h('tbody');
    rows.forEach((r, i) => {
      const isCur = ins.every((p) => (cur[p.name] ?? 0) === r.inputs[p.name]);
      const tr = h(`tr${isCur ? '.cur' : ''}`, isCur ? { 'aria-current': 'true' } : {});
      for (const p of ins) tr.append(h('td.in', {}, (p.width ?? 1) > 4 ? `0x${(r.inputs[p.name] >>> 0).toString(16).toUpperCase()}` : String(r.inputs[p.name])));
      for (const p of outs) {
        const w = p.width ?? 1;
        if (o.fill && w > 1) {
          // A wide output is typed as a number (decimal or 0x…): a 0/1 toggle cannot hold it.
          const k = `${i}/${p.name}`;
          const g = guesses.get(k);
          const inp = h('input.le-cell.le-cell-num', { type: 'text', inputmode: 'text', autocomplete: 'off', size: w > 4 ? 10 : 3, value: g === undefined ? '' : w > 4 ? `0x${g.toString(16).toUpperCase()}` : String(g), placeholder: '?', 'aria-label': t(fmt(bi('Строка {r}, выход {n}: число', 'Row {r}, output {n}: a number'), { r: i + 1, n: p.name })) }) as HTMLInputElement;
          inp.addEventListener('change', () => { const x = inp.value.trim(); const n = /^0x[0-9a-f]+$/i.test(x) ? parseInt(x.slice(2), 16) : /^-?\d+$/.test(x) ? Number(x) : NaN; if (Number.isNaN(n)) guesses.delete(k); else guesses.set(k, (n & maskOf(w)) >>> 0); });
          tr.append(h('td.out', {}, inp));
        } else if (o.fill) {
          const k = `${i}/${p.name}`;
          const g = guesses.get(k);
          const btn = h('button.le-cell', { type: 'button', 'aria-label': t(fmt(bi('Строка {r}, выход {n}: {v}. Нажмите, чтобы изменить.', 'Row {r}, output {n}: {v}. Press to change.'), { r: i + 1, n: p.name, v: g === undefined ? '?' : String(g) })) }, g === undefined ? '?' : String(g));
          btn.addEventListener('click', () => { guesses.set(k, g === undefined ? 0 : g === 0 ? 1 : 0); void update(); });
          tr.append(h('td.out', {}, btn));
        } else {
          const bad = r.want && toNumber(r.got[p.name], w) !== r.want[p.name];
          tr.append(h(`td.out${bad ? '.bad' : ''}`, {}, show(r.got[p.name], w), bad ? ' ≠' : ''));
        }
      }
      if (!o.fill && r.want) for (const p of outs) tr.append(h('td.want', {}, String(r.want[p.name])));
      body.append(tr);
    });
    table.append(body);
    box.append(h('div.le-table-scroll', {}, table));
    if (o.fill) {
      const res = h('p.le-result', { role: 'status' });
      box.append(h('button.btn.primary', { type: 'button', onclick: () => {
        const missing = rows.some((_r, i) => outs.some((p) => !guesses.has(`${i}/${p.name}`)));
        if (missing) { res.textContent = t(bi('Заполните все клетки со знаком вопроса: для каждой строки решите, что покажет выход.', 'Fill in every cell with a question mark: for each row decide what the output shows.')); return; }
        const wrong = rows.findIndex((r, i) => outs.some((p) => guesses.get(`${i}/${p.name}`) !== (r.want?.[p.name] ?? toNumber(r.got[p.name], p.width ?? 1))));
        if (wrong < 0) { res.className = 'le-result ok'; res.textContent = t(bi('Все строки заполнены верно.', 'Every row is right.')); o.onFilled?.(); }
        else { res.className = 'le-result bad'; res.textContent = t(fmt(bi('В строке {r} выход другой. Переключите входы схемы так же, как в этой строке, и посмотрите на выход.', 'Row {r} has a different output. Set the circuit’s inputs as in that row and look at the output.'), { r: wrong + 1 })); }
      } }, t(bi('Проверить таблицу', 'Check the table'))), res);
    }
  }

  return { id: 'table', update, dispose: () => box.remove() };
}

// ── waveform ──

export interface WaveOpts { engine: Engine; def: ChipDef }

interface Series { name: string; width: number; dir: 'in' | 'out'; pts: { t: number; v: number; d: number }[] }

export function mountWave(el: HTMLElement, o: WaveOpts): Panel {
  const box = h('div.le-wave-box');
  el.append(box);
  let next = 0;
  let now = 0;
  let series: Series[] = [];
  let byNet = new Map<number, Series[]>();
  let curA: number | null = null;
  let curB: number | null = null;

  function valueAt(se: Series, time: number): { v: number; d: number } {
    let last = { v: 0, d: 0 };
    for (const p of se.pts) { if (p.t > time) break; last = p; }
    return last;
  }

  async function update() {
    try {
      const r = await o.engine.call<TraceResult>({ type: 'trace', since: next });
      if (!series.length || next === 0) {
        series = r.ports.map((p) => ({ name: p.name, width: p.width, dir: p.dir, pts: [] }));
        byNet = new Map();
        r.ports.forEach((p, i) => byNet.set(p.net, [...(byNet.get(p.net) ?? []), series[i]]));
      }
      for (const e of r.log) for (const se of byNet.get(e.net) ?? []) se.pts.push({ t: e.t, v: e.v, d: e.d });
      next = r.next;
      now = r.now;
    } catch { /* not loaded */ }
    draw();
  }

  function draw() {
    clear(box);
    if (!series.length) { box.append(h('p.muted', {}, t(bi('Переключите вход схемы, и здесь появятся сигналы во времени.', 'Switch an input of the circuit, and the signals over time appear here.')))); return; }
    const W = 520; const rowH = 34; const left = 56;
    const H = series.length * rowH + 30;
    const t1 = Math.max(4, now + 2);
    const x = (tm: number) => left + (tm / t1) * (W - left - 8);
    const svg = s('svg', { class: 'le-wave', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': t(bi('Осциллограмма входов и выходов', 'Waveform of the inputs and outputs')) });
    series.forEach((se, i) => {
      const y0 = 10 + i * rowH;
      svg.append(s('text', { x: 4, y: y0 + 18, class: 'le-t' }, se.name));
      let d = '';
      const pts = se.pts.length ? se.pts : [{ t: 0, v: 0, d: 0 }];
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k];
        const tEnd = k + 1 < pts.length ? pts[k + 1].t : t1;
        if (se.width === 1) {
          const known = p.d & 1;
          const y = known ? (p.v & 1 ? y0 + 4 : y0 + 24) : y0 + 14;
          d += `${k === 0 ? 'M' : 'L'}${x(p.t)},${y} L${x(tEnd)},${y} `;
          if (!known) svg.append(s('rect', { x: x(p.t), y: y0 + 4, width: Math.max(1, x(tEnd) - x(p.t)), height: 20, class: 'le-wave-x' }));
        } else {
          svg.append(s('path', { d: `M${x(p.t)},${y0 + 14} l4,-10 H${x(tEnd) - 4} l4,10 l-4,10 H${x(p.t) + 4} Z`, class: 'le-wave-bus' }));
          svg.append(s('text', { x: x(p.t) + 6, y: y0 + 18, class: 'le-name' }, show({ v: p.v, d: p.d }, se.width)));
        }
      }
      if (d) svg.append(s('path', { d, class: 'le-wave-line' }));
    });
    for (let tm = 0; tm <= t1; tm += Math.max(1, Math.ceil(t1 / 10))) {
      svg.append(s('line', { x1: x(tm), y1: H - 18, x2: x(tm), y2: H - 14, class: 'le-line' }), s('text', { x: x(tm), y: H - 4, class: 'le-name', 'text-anchor': 'middle' }, String(tm)));
    }
    for (const [c, cls] of [[curA, 'a'], [curB, 'b']] as const) if (c !== null) svg.append(s('line', { x1: x(c), y1: 4, x2: x(c), y2: H - 18, class: `le-cursor ${cls}` }));
    svg.addEventListener('click', (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const tm = Math.max(0, Math.round(((px - left) / (W - left - 8)) * t1));
      if (curA === null || curB !== null) { curA = tm; curB = null; } else curB = tm;
      draw();
    });
    box.append(svg);
    const info = h('p.small.le-wave-info');
    if (curA !== null) {
      const vals = series.map((se) => `${se.name}=${show(valueAt(se, curA!), se.width)}`).join(', ');
      info.append(t(fmt(bi('Курсор A в момент {a}: {v}.', 'Cursor A at time {a}: {v}.'), { a: curA, v: vals })));
      if (curB !== null) info.append(' ', t(fmt(bi('Курсор B в момент {b}, между курсорами {d} единиц времени.', 'Cursor B at time {b}; {d} time units between the cursors.'), { b: curB, d: Math.abs(curB - curA) })));
    } else info.append(t(bi('Нажмите на осциллограмму, чтобы поставить курсор A, и ещё раз, чтобы поставить курсор B: под осциллограммой появятся значения и интервал между курсорами. Единица времени — задержка одного вентиля.', 'Press the waveform to place cursor A and press again to place cursor B: the values and the interval between them appear below. One time unit is the delay of one gate.')));
    box.append(info);
  }

  return { id: 'wave', update, reset: () => { next = 0; series = []; curA = curB = null; }, dispose: () => box.remove() };
}

// ── virtual monitor ──

export interface VgaOpts { engine: Engine; part?: string; mode?: string; onFrame?(hash: string): void }

export function mountVga(el: HTMLElement, o: VgaOpts): Panel {
  const box = h('div.le-vga-box');
  el.append(box);
  const mode = VGA_MODES.find((m) => m.id === (o.mode ?? 'course-32x24')) ?? VGA_MODES[2];
  const scale = Math.max(1, Math.floor(320 / mode.h.visible));
  const canvas = h('canvas.le-vga', { width: mode.h.visible, height: mode.v.visible, style: `width:${mode.h.visible * scale}px;max-width:100%;image-rendering:pixelated`, role: 'img', 'aria-label': t(bi('Экран виртуального монитора', 'The screen of the virtual monitor')) }) as HTMLCanvasElement;
  const status = h('p.le-vga-status', { 'aria-live': 'polite' });
  let running = false;
  let lastHash = '';
  const frameTicks = total(mode.h) * total(mode.v);

  function paint(r: VgaReport) {
    const c2 = canvas.getContext?.('2d');
    if (c2) {
      const img = c2.createImageData(r.w, r.h);
      for (let i = 0; i < r.px.length; i++) {
        const v = r.px[i];
        // One bit: white on black; eight bits: 3-3-2 RGB; otherwise shades of grey.
        const [R, G, B] = v === 0 ? [0, 0, 0] : v === 1 ? [235, 235, 235] : [((v >> 5) & 7) * 36, ((v >> 2) & 7) * 36, (v & 3) * 85];
        img.data.set([R, G, B, 255], i * 4);
      }
      c2.putImageData(img, 0, 0);
    }
    status.textContent = r.status === 'locked'
      ? t(fmt(bi('Монитор синхронизировался с режимом {m} и показал кадров: {f}. Хэш последнего кадра {h}.', 'The monitor locked on the {m} mode and has shown {f} frames. The hash of the last frame is {h}.'), { m: t(mode.title), f: r.frames, h: r.hash ?? '—' }))
      : t(r.message ?? bi('', ''));
    if (r.hash && r.hash !== lastHash) { lastHash = r.hash; o.onFrame?.(r.hash); }
  }

  async function frame() {
    if (!o.part) return;
    try { paint(await o.engine.call<VgaReport>({ type: 'vga', part: o.part, mode: mode.id, n: frameTicks })); }
    catch (e) { status.textContent = t((e as { info?: { message?: { ru: string; en: string } } }).info?.message ?? bi('Схема не запускается.', 'The circuit does not run.')); running = false; }
  }

  async function loop() { if (!running) return; await frame(); if (running) setTimeout(() => void loop(), 100); }

  if (!o.part) box.append(h('p.muted', {}, t(bi('Добавьте в схему монитор VGA из палитры и подключите к нему провода hs, vs и c.', 'Add a VGA monitor from the palette and connect wires hs, vs and c to it.'))));
  else {
    const runBtn = h('button.btn', { type: 'button' }, t(bi('Запустить', 'Run')));
    runBtn.addEventListener('click', () => { running = !running; runBtn.textContent = t(running ? bi('Остановить', 'Stop') : bi('Запустить', 'Run')); void loop(); });
    box.append(canvas, status, h('div.le-tools', {}, h('button.btn', { type: 'button', onclick: () => void frame() }, t(bi('Показать один кадр', 'Show one frame'))), runBtn));
    box.append(h('p.muted.small', {}, t(fmt(bi('Один кадр режима {m} — это {n} тактов пиксельной частоты: строка из {hw} тактов, повторённая {vh} раз.', 'One frame of the {m} mode is {n} pixel clock periods: a line of {hw} periods repeated {vh} times.'), { m: t(mode.title), n: frameTicks, hw: total(mode.h), vh: total(mode.v) }))));
  }

  return { id: 'vga', dispose: () => { running = false; box.remove(); } };
}
