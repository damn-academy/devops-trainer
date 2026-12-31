// The gate editor «Вентили» (csintro.gates): lessons 4.3 and 4.4 and lab
// 4.L. The learner adds gates from a palette, joins an output to an input
// by two clicks (or Enter on the focused pins), flips the input switches
// and sees every wire carry 1 (green, thick) or 0. A truth table under the
// drawing runs the circuit on all combinations of inputs; in a task it
// stands beside the target column and the editor counts the section done
// when the circuit computes the target on every combination and keeps
// within the gate limit. The logic lives in gates-core.ts.

import { clear, h, s } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { renderInline } from '../../../../core/markdown';
import type { Mounted, WidgetReg } from '../../../../core/types';
import { PINS, TASKS, addGate, check, columns, connect, disconnect, emptyCircuit, inputCombos, removeGate, simulate, type Circuit, type Env, type GateKind, type Sig } from './gates-core';
import './gates.css';

export interface GatesProps {
  /** Where the circuit is kept in this browser; unique in the course. */
  id: string;
  /** A task of gates-core TASKS. */
  task: string;
  title: Bi;
  prompt: Bi;
  /** What each input and output means here («в зале есть люди»). */
  names?: Record<string, Bi>;
}

export const KIND_NAME: Record<GateKind, Bi> = {
  AND: bi('И', 'AND'),
  OR: bi('ИЛИ', 'OR'),
  NOT: bi('НЕ', 'NOT'),
  NAND: bi('И-НЕ', 'NAND'),
  XOR: bi('исключающее ИЛИ', 'XOR'),
  FA: bi('полный сумматор', 'full adder'),
};
const KIND_MARK: Record<GateKind, Bi> = {
  AND: bi('И', 'AND'),
  OR: bi('ИЛИ', 'OR'),
  NOT: bi('НЕ', 'NOT'),
  NAND: bi('И-НЕ', 'NAND'),
  XOR: bi('искл. ИЛИ', 'XOR'),
  FA: bi('сумматор', 'adder'),
};
const FA_IN = ['A', 'B', 'Cin'];
const FA_OUT = ['S', 'Cout'];

const U = {
  add: bi('Добавить вентиль:', 'Add a gate:'),
  del: bi('Удалить выбранный вентиль', 'Delete the selected gate'),
  clearAll: bi('Очистить схему', 'Clear the circuit'),
  idle: bi('Нажмите на кружок выхода (справа у переключателя или у вентиля), а затем на кружок входа вентиля или лампы: между ними протянется провод. Нажатие на занятый вход снимает провод.', 'Press an output circle (to the right of a switch or of a gate), then an input circle of a gate or a lamp: a wire runs between them. Pressing an input that already has a wire takes the wire off.'),
  picked: bi('Выбран выход «{name}». Теперь нажмите вход вентиля или лампы, куда должен идти сигнал. Esc отменяет выбор.', 'The output “{name}” is selected. Now press the input of a gate or a lamp where the signal should go. Esc cancels the choice.'),
  loop: bi('Этот провод замкнул бы сигнал в петлю: выход вентиля вернулся бы на его собственный вход. В этих задачах петли не нужны.', 'This wire would feed the signal back: the output of a gate would come back to its own input. These tasks need no feedback.'),
  wired: bi('Провод протянут: {from} → {to}.', 'Wire laid: {from} → {to}.'),
  unwired: bi('Провод к «{to}» снят.', 'The wire to “{to}” is taken off.'),
  gateSel: bi('Выбран вентиль {name}. Кнопка «Удалить выбранный вентиль» или клавиша Delete уберёт его вместе с проводами.', 'The gate {name} is selected. The button “Delete the selected gate” or the Delete key removes it with its wires.'),
  table: bi('Таблица истинности схемы', 'Truth table of the circuit'),
  target: bi('нужно', 'target'),
  got: bi('схема', 'circuit'),
  many: bi('Сочетаний входов {n}, поэтому таблица целиком не показана. Совпало с нужным: {m} из {n}.', 'There are {n} combinations of inputs, so the table is not shown in full. Matching the target: {m} of {n}.'),
  firstBad: bi('Первое расхождение найдено при {env}: схема даёт {got}, а нужно {want}.', 'First mismatch: with {env} the circuit gives {got}, while the target is {want}.'),
  goalWorks: bi('Схема даёт нужный ответ на всех {n} сочетаниях входов', 'The circuit gives the target answer on all {n} combinations of inputs'),
  goalLimit: bi('В схеме не больше {n} вентилей (сейчас {k})', 'The circuit has at most {n} gates (now {k})'),
  solved: bi('Готово: схема вычисляет нужную функцию на всех сочетаниях входов.', 'Done: the circuit computes the target function on every combination of inputs.'),
  over: bi('Схема работает, но вентилей больше, чем разрешено. Попробуйте обойтись меньшим числом.', 'The circuit works, but it has more gates than allowed. Try to do with fewer.'),
  unconnected: bi('не подключено', 'not connected'),
  sw: bi('Переключатель {name}: сейчас {v}. Нажмите, чтобы переключить.', 'Switch {name}: now {v}. Press to flip it.'),
  pinOut: bi('Выход {name}', 'Output {name}'),
  pinIn: bi('Вход {k} вентиля {name}', 'Input {k} of the gate {name}'),
  lamp: bi('Лампа {name}', 'Lamp {name}'),
  constant: bi('постоянный 0', 'constant 0'),
};

const vtxt = (v: Sig) => (v === null ? '?' : v ? '1' : '0');
const cls = (v: Sig) => (v === null ? 'gw-x' : v ? 'gw-1' : 'gw-0');

function load(id: string): Circuit | null {
  try { return JSON.parse(localStorage.getItem(`csintro.gates.${id}`) ?? 'null') as Circuit | null; } catch { return null; }
}
function save(id: string, c: Circuit): void {
  try { localStorage.setItem(`csintro.gates.${id}`, JSON.stringify(c)); } catch { /* private mode */ }
}

interface Geo {
  w: number;
  h: number;
  src: Record<string, [number, number]>;
  sink: Record<string, [number, number]>;
  gate: Record<string, { x: number; y: number; h: number }>;
  input: Record<string, number>;
  konst: Record<string, number>;
  out: Record<string, number>;
  outX: number;
}

const GW = 92, COL = 160, X0 = 14;

function layout(c: Circuit): Geo {
  const src: Geo['src'] = {}, sink: Geo['sink'] = {}, gate: Geo['gate'] = {}, input: Geo['input'] = {}, konst: Geo['konst'] = {}, out: Geo['out'] = {};
  let y = 34;
  for (const i of c.inputs) { input[i] = y; src[`in:${i}`] = [X0 + 96, y]; y += 48; }
  for (const k of c.consts ?? []) { konst[k] = y; src[`k:${k}`] = [X0 + 96, y]; y += 48; }
  let bottom = y;
  const col = columns(c);
  const maxCol = Math.max(0, ...Object.values(col));
  const used: Record<number, number> = {};
  for (const g of c.gates) {
    const cc = col[g.id];
    const p = PINS[g.kind];
    const gh = Math.max(p.ins, p.outs) * 30 + 14;
    const gy = used[cc] ?? 16;
    const gx = X0 + 96 + 50 + (cc - 1) * COL;
    gate[g.id] = { x: gx, y: gy, h: gh };
    for (let k = 0; k < p.ins; k++) sink[`${g.id}:${k}`] = [gx, gy + (gh * (k + 1)) / (p.ins + 1)];
    for (let k = 0; k < p.outs; k++) src[`${g.id}.${k}`] = [gx + GW, gy + (gh * (k + 1)) / (p.outs + 1)];
    used[cc] = gy + gh + 26;
    bottom = Math.max(bottom, used[cc]);
  }
  const outX = X0 + 96 + 50 + maxCol * COL + (maxCol ? 10 : 30);
  let oy = 34;
  for (const o of c.outputs) { out[o] = oy; sink[`out:${o}`] = [outX, oy]; oy += 48; }
  bottom = Math.max(bottom, oy);
  return { w: outX + 130, h: bottom + 6, src, sink, gate, input, konst, out, outX };
}

function srcName(c: Circuit, src: string): string {
  if (src.startsWith('in:')) return src.slice(3);
  if (src.startsWith('k:')) return t(U.constant);
  const id = src.slice(0, src.indexOf('.'));
  const g = c.gates.find((x) => x.id === id);
  if (!g) return src;
  const k = Number(src.slice(id.length + 1));
  return `${t(KIND_MARK[g.kind])} ${id.slice(1)}${g.kind === 'FA' ? ` ${FA_OUT[k]}` : ''}`;
}
function sinkName(c: Circuit, sink: string): string {
  if (sink.startsWith('out:')) return sink.slice(4);
  const id = sink.slice(0, sink.indexOf(':'));
  const g = c.gates.find((x) => x.id === id);
  const k = Number(sink.slice(id.length + 1));
  return g ? `${t(KIND_MARK[g.kind])} ${id.slice(1)}, ${g.kind === 'FA' ? FA_IN[k] : k + 1}` : sink;
}

export function mountGates(root: HTMLElement, props: GatesProps, ctx: { complete(): void; record?(ev: { kind: `x.${string}`; [k: string]: unknown }): void }): Mounted {
  const task = TASKS[props.task] ?? TASKS.sandbox;
  let c: Circuit = load(props.id) ?? emptyCircuit(task);
  // A save from another version of the task (other inputs) starts afresh.
  if (c.inputs.join() !== task.inputs.join() || c.outputs.join() !== task.outputs.join()) c = emptyCircuit(task);
  const env: Env = Object.fromEntries(task.inputs.map((i) => [i, false]));
  let picked: string | null = null;
  let selGate: string | null = null;
  let status: string = t(U.idle);
  let completed = false;
  let focusKey: string | null = null;

  const wrap = h('div.gw');
  root.append(wrap);

  const setC = (next: Circuit) => { c = next; save(props.id, c); };

  const press = (key: string) => {
    focusKey = key;
    if (key.startsWith('sw:')) {
      const n = key.slice(3);
      env[n] = !env[n];
      return draw();
    }
    if (key.startsWith('src:')) {
      const src = key.slice(4);
      picked = picked === src ? null : src;
      selGate = null;
      status = picked ? t(fmt(U.picked, { name: srcName(c, picked) })) : t(U.idle);
      return draw();
    }
    if (key.startsWith('sink:')) {
      const sink = key.slice(5);
      if (picked) {
        const next = connect(c, sink, picked);
        if (!next) status = t(U.loop);
        else { status = t(fmt(U.wired, { from: srcName(c, picked), to: sinkName(c, sink) })); setC(next); picked = null; }
      } else if (c.wires[sink]) {
        status = t(fmt(U.unwired, { to: sinkName(c, sink) }));
        setC(disconnect(c, sink));
      } else status = t(U.idle);
      return draw();
    }
    if (key.startsWith('gate:')) {
      const id = key.slice(5);
      selGate = selGate === id ? null : id;
      const g = c.gates.find((x) => x.id === id);
      status = selGate && g ? t(fmt(U.gateSel, { name: `${t(KIND_MARK[g.kind])} ${id.slice(1)}` })) : t(U.idle);
      return draw();
    }
  };

  const button = (key: string, label: string, ...kids: SVGElement[]): SVGElement => {
    const g = s('g', { role: 'button', tabindex: 0, 'aria-label': label, 'data-key': key }, ...kids);
    g.addEventListener('click', (e) => { e.stopPropagation(); press(key); });
    g.addEventListener('keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      if (k === 'Enter' || k === ' ') { e.preventDefault(); press(key); }
    });
    return g;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && (picked || selGate)) { picked = null; selGate = null; status = t(U.idle); draw(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && selGate) { e.preventDefault(); deleteGate(); }
  };
  wrap.addEventListener('keydown', onKey);

  const deleteGate = () => {
    if (!selGate) return;
    setC(removeGate(c, selGate));
    selGate = null;
    status = t(U.idle);
    draw();
  };

  function drawSvg(): SVGElement {
    const geo = layout(c);
    const { sources, outs } = simulate(c, env);
    const svg = s('svg', { class: 'gw-svg', width: geo.w, height: geo.h, viewBox: `0 0 ${geo.w} ${geo.h}`, role: 'group', 'aria-label': t(props.title) });
    // wires first, under the pins
    for (const [sink, src] of Object.entries(c.wires)) {
      const a = geo.src[src], b2 = geo.sink[sink];
      if (!a || !b2) continue;
      const v = sources[src] ?? null;
      const mx = (a[0] + b2[0]) / 2;
      svg.append(s('path', { class: `gw-wire ${cls(v)}`, d: `M${a[0]},${a[1]} C${mx},${a[1]} ${mx},${b2[1]} ${b2[0]},${b2[1]}` }));
      svg.append(s('text', { x: b2[0] - 12, y: b2[1] - 5, class: 'gw-small', 'text-anchor': 'end' }, vtxt(v)));
    }
    for (const i of c.inputs) {
      const y = geo.input[i];
      const v = env[i];
      const name = props.names?.[i] ? `${i} (${t(props.names[i])})` : i;
      svg.append(button(`sw:${i}`, t(fmt(U.sw, { name, v: v ? '1' : '0' })),
        s('rect', { x: X0, y: y - 17, width: 70, height: 34, rx: 6 }),
        s('text', { x: X0 + 35, y: y + 5, 'text-anchor': 'middle' }, `${i} = ${v ? 1 : 0}`)));
      const sw = svg.lastElementChild as SVGElement;
      sw.setAttribute('class', `gw-switch ${v ? 'gw-1' : ''}`);
      svg.append(s('line', { x1: X0 + 70, y1: y, x2: X0 + 89, y2: y, class: `gw-wire ${cls(v)}` }));
      svg.append(button(`src:in:${i}`, t(fmt(U.pinOut, { name })), s('circle', { cx: X0 + 96, cy: y, r: 8, class: `gw-pin ${cls(v)} ${picked === `in:${i}` ? 'gw-picked' : ''}` })));
    }
    for (const k of c.consts ?? []) {
      const y = geo.konst[k];
      svg.append(s('text', { x: X0 + 35, y: y + 5, 'text-anchor': 'middle' }, `0`));
      svg.append(s('text', { x: X0 + 35, y: y + 19, 'text-anchor': 'middle', class: 'gw-small' }, t(U.constant)));
      svg.append(button(`src:k:${k}`, t(fmt(U.pinOut, { name: t(U.constant) })), s('circle', { cx: X0 + 96, cy: y, r: 8, class: `gw-pin gw-0 ${picked === `k:${k}` ? 'gw-picked' : ''}` })));
    }
    for (const g of c.gates) {
      const at = geo.gate[g.id];
      const p = PINS[g.kind];
      const label = `${t(KIND_NAME[g.kind])} ${g.id.slice(1)}`;
      const body = button(`gate:${g.id}`, label,
        s('rect', { x: at.x, y: at.y, width: GW, height: at.h, rx: 8 }),
        s('text', { x: at.x + GW / 2, y: at.y + at.h / 2 + 4, 'text-anchor': 'middle' }, t(KIND_MARK[g.kind])),
        s('text', { x: at.x + GW - 6, y: at.y + 12, 'text-anchor': 'end', class: 'gw-small' }, g.id.slice(1)));
      body.setAttribute('class', `gw-gate ${selGate === g.id ? 'gw-sel' : ''}`);
      svg.append(body);
      for (let k = 0; k < p.ins; k++) {
        const key = `${g.id}:${k}`;
        const [x, y] = geo.sink[key];
        const v = c.wires[key] ? sources[c.wires[key]] ?? null : null;
        if (g.kind === 'FA') svg.append(s('text', { x: x + 6, y: y + 4, class: 'gw-small' }, FA_IN[k]));
        svg.append(button(`sink:${key}`, t(fmt(U.pinIn, { k: g.kind === 'FA' ? FA_IN[k] : k + 1, name: label })), s('circle', { cx: x, cy: y, r: 7, class: `gw-pin ${c.wires[key] ? cls(v) : ''}` })));
      }
      for (let k = 0; k < p.outs; k++) {
        const key = `${g.id}.${k}`;
        const [x, y] = geo.src[key];
        if (g.kind === 'FA') svg.append(s('text', { x: x - 6, y: y + 4, class: 'gw-small', 'text-anchor': 'end' }, FA_OUT[k]));
        svg.append(button(`src:${key}`, t(fmt(U.pinOut, { name: srcName(c, key) })), s('circle', { cx: x, cy: y, r: 7, class: `gw-pin ${cls(sources[key] ?? null)} ${picked === key ? 'gw-picked' : ''}` })));
      }
    }
    const want = task.target?.(env);
    for (const o of c.outputs) {
      const y = geo.out[o];
      const v = outs[o];
      const bad = !!want && v !== null && v !== want[o];
      const name = props.names?.[o] ? `${o} (${t(props.names[o])})` : o;
      svg.append(button(`sink:out:${o}`, t(fmt(U.lamp, { name })), s('circle', { cx: geo.outX, cy: y, r: 7, class: `gw-pin ${c.wires[`out:${o}`] ? cls(v) : ''}` })));
      svg.append(s('line', { x1: geo.outX + 7, y1: y, x2: geo.outX + 22, y2: y, class: `gw-wire ${cls(v)}` }));
      svg.append(s('circle', { cx: geo.outX + 36, cy: y, r: 13, class: `gw-lamp ${v ? 'gw-1' : ''} ${bad ? 'gw-bad' : ''}` }));
      svg.append(s('text', { x: geo.outX + 56, y: y + 5 }, `${o} = ${vtxt(v)}`));
    }
    return svg;
  }

  function drawTable(): HTMLElement {
    const all = inputCombos(task.inputs);
    const res = check(c, task);
    const box = h('div.gw-truth');
    if (all.length > 16) {
      box.append(h('p', {}, t(fmt(U.many, { n: all.length, m: res.matched }))));
      if (res.bad) {
        const show = (e: Record<string, Sig>, keys: string[]) => keys.map((k) => `${k} = ${vtxt(e[k] ?? null)}`).join(', ');
        box.append(h('p', {}, t(fmt(U.firstBad, { env: show(res.bad.env, task.inputs), got: show(res.bad.got, task.outputs), want: show(res.bad.want, task.outputs) }))));
      }
      return box;
    }
    const head = h('tr', {}, ...task.inputs.map((i) => h('th', { scope: 'col' }, i)), ...task.outputs.map((o) => h('th', { scope: 'col' }, `${o} (${t(U.got)})`)), ...(task.target ? task.outputs.map((o) => h('th', { scope: 'col' }, `${o} (${t(U.target)})`)) : []));
    const rows = all.map((e) => {
      const { outs } = simulate(c, e);
      const want = task.target?.(e);
      const now = task.inputs.every((i) => e[i] === env[i]);
      return h(`tr${now ? '.gw-now' : ''}`, {},
        ...task.inputs.map((i) => h('td', {}, e[i] ? '1' : '0')),
        ...task.outputs.map((o) => h(`td${want && outs[o] !== want[o] ? '.gw-miss' : ''}`, {}, vtxt(outs[o]))),
        ...(want ? task.outputs.map((o) => h('td', {}, want[o] ? '1' : '0')) : []));
    });
    box.append(h('table.gw-table', { 'aria-label': t(U.table) }, h('caption', {}, t(U.table)), h('thead', {}, head), h('tbody', {}, ...rows)));
    return box;
  }

  function draw(): void {
    const res = check(c, task);
    clear(wrap);
    wrap.append(h('p.gw-title', {}, t(props.title)));
    wrap.append(h('div.gw-prompt', {}, ...renderInline(t(props.prompt))));
    wrap.append(h('div.gw-palette', {}, h('span', {}, t(U.add)), ...task.kinds.map((k) => h('button', { type: 'button', onclick: () => { setC(addGate(c, k)); status = t(U.idle); draw(); } }, `+ ${t(KIND_NAME[k])}`))));
    wrap.append(h('div.gw-tools', {},
      h('button', { type: 'button', disabled: !selGate, onclick: deleteGate }, t(U.del)),
      h('button', { type: 'button', disabled: !c.gates.length && !Object.keys(c.wires).length, onclick: () => { setC(emptyCircuit(task)); picked = null; selGate = null; status = t(U.idle); draw(); } }, t(U.clearAll))));
    wrap.append(h('p.gw-status', { role: 'status', 'aria-live': 'polite' }, status));
    wrap.append(h('div.gw-scroll', {}, drawSvg()));
    wrap.append(drawTable());
    if (task.target) {
      wrap.append(h('ul.gw-goals', {},
        h(`li${res.works ? '.gw-done' : ''}`, {}, t(fmt(U.goalWorks, { n: res.rows }))),
        ...(task.limit !== undefined ? [h(`li${res.works && !res.overLimit ? '.gw-done' : ''}`, {}, t(fmt(U.goalLimit, { n: task.limit, k: res.gates })))] : [])));
      if (res.ok) wrap.append(h('p.gw-verdict.gw-ok', { 'data-solved': 'true' }, t(U.solved)));
      else if (res.works && res.overLimit) wrap.append(h('p.gw-verdict', {}, t(U.over)));
      if (res.ok && !completed) {
        completed = true;
        ctx.record?.({ kind: 'x.csintro.gates.solved', task: props.task, gates: res.gates });
        ctx.complete();
      }
    }
    if (focusKey) (wrap.querySelector(`[data-key="${CSS.escape(focusKey)}"]`) as SVGElement | null)?.focus();
  }

  draw();
  return {
    dispose: () => { wrap.removeEventListener('keydown', onKey); wrap.remove(); },
    describe: () => {
      const res = check(c, task);
      const wires = Object.entries(c.wires).map(([sink, src]) => `${srcName(c, src)} → ${sinkName(c, sink)}`).join('; ');
      return `${t(props.title)}: ${c.gates.map((g) => `${t(KIND_NAME[g.kind])} ${g.id.slice(1)}`).join(', ') || '—'}. ${wires}. ${res.matched}/${res.rows}.`;
    },
  };
}

export const gatesWidget: WidgetReg = {
  id: 'csintro.gates',
  mount: (el, props, ctx) => mountGates(el, props as GatesProps, ctx),
};

/** A gate editor section in a lesson. */
export function gates(id: string, p: GatesProps, step: 'try' | 'practice' = 'practice') {
  return { id, kind: 'widget' as const, step, widget: 'csintro.gates', props: p };
}
