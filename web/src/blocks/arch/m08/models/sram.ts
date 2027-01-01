// arch.m08.sram — «Ячейка SRAM» (lesson arch.sram-cell). Six transistors:
// two CMOS inverters in a ring hold a bit on nodes Q and ¬Q, and two access
// transistors on the word line connect the nodes to the bit lines. A write
// drives the bit lines to opposite values and opens the word line: the
// access transistors are stronger than the inverters and turn the ring
// over. A read first charges both bit lines to 1, disconnects them, and
// opens the word line: the bit line on the side that holds 0 is pulled to
// 0, and the difference between the lines is the bit. A disconnected line
// is shown without a value: the switch-level simulator does not keep the
// charge of an input line, so the model does not claim one. Every value and every
// transistor's state comes from the switch-level simulator of the engine.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { Engine8 } from '../engine';
import '../kinds';
import { SRAM_META } from '../meta';


export const sramCell = () => circuit('sram6', chipDef('sram6', ['wl', 'bl', 'blb'], ['q', 'qb'], [
  part('vdd', 'power'), part('gnd', 'ground'),
  part('p1', 'pmos'), part('n1', 'nmos'), part('p2', 'pmos'), part('n2', 'nmos'),
  part('ax1', 'nmos', { params: { strength: 'strong' } }), part('ax2', 'nmos', { params: { strength: 'strong' } }),
], `qb p1.g; qb n1.g; vdd.y p1.a; p1.b q; q n1.a; n1.b gnd.y
   q p2.g; q n2.g; vdd.y p2.a; p2.b qb; qb n2.a; n2.b gnd.y
   wl ax1.g; bl ax1.a; ax1.b q; wl ax2.g; blb ax2.a; ax2.b qb`));

type Op = 'write1' | 'write0' | 'read';
type Lv = number | 'z';

export interface SramFrame {
  wl: number;
  bl: Lv;
  blb: Lv;
  /** The values of the nodes after the step (-1 unknown). */
  v: { q: number; qb: number; bl: number; blb: number };
  on: Record<string, number>;
  note: 'hold' | 'drive' | 'open' | 'close' | 'pre' | 'float' | 'sense';
}

const TR = ['p1', 'n1', 'p2', 'n2', 'ax1', 'ax2'];

/** Runs the cell through one operation, starting from stored bit `init`. */
export { SRAM_META };

export function sramRun(eng: Engine8, op: Op, init: number): SramFrame[] {
  const sim = new eng.SwitchSim(eng.flatten(sramCell()));
  const read = (n: string) => { const x = sim.get(n); return x.d & 1 ? x.v & 1 : -1; };
  const out: SramFrame[] = [];
  const step = (wl: number, bl: Lv, blb: Lv, note: SramFrame['note'], record = true) => {
    sim.set('wl', wl); sim.set('bl', bl === 'z' ? 'z' : bl); sim.set('blb', blb === 'z' ? 'z' : blb);
    sim.settle();
    if (!record) return;
    const sw = sim.switches();
    out.push({ wl, bl, blb, note, v: { q: read('q'), qb: read('qb'), bl: read('bl'), blb: read('blb') }, on: Object.fromEntries(TR.map((id) => [id, sw.find((s) => s.path.endsWith(id))?.state ?? 2])) });
  };
  // Store the initial bit with a write, then let the lines float.
  step(1, init, init ^ 1, 'drive', false);
  step(0, 'z', 'z', 'hold', false);
  step(0, 'z', 'z', 'hold');
  if (op === 'read') {
    step(0, 1, 1, 'pre');
    step(0, 'z', 'z', 'float');
    step(1, 'z', 'z', 'sense');
    step(0, 'z', 'z', 'close');
  } else {
    const b = op === 'write1' ? 1 : 0;
    step(0, b, b ^ 1, 'drive');
    step(1, b, b ^ 1, 'open');
    step(0, 'z', 'z', 'close');
  }
  return out;
}

export interface SramState { i: number; frames: SramFrame[]; op: Op }

const v01 = (x: number) => (x < 0 ? '?' : String(x));

function caption(f: SramFrame, op: Op): Bi {
  const q = v01(f.v.q);
  switch (f.note) {
    case 'hold': return fmt(bi('Линия слова выключена, оба ключа доступа закрыты, и ячейка отрезана от линий бита. Кольцо из двух инверторов держит Q = {q}: каждый инвертор поддерживает вход другого.', 'The word line is off, both access switches are closed, and the cell is cut off from the bit lines. The ring of two inverters holds Q = {q}: each inverter keeps up the other’s input.'), { q });
    case 'drive': return fmt(bi('Схема записи выставила на линии бита противоположные значения: bl = {b}, ¬bl = {nb}. Линия слова пока выключена, и ячейка их не видит.', 'The write circuit has driven opposite values onto the bit lines: bl = {b}, ¬bl = {nb}. The word line is still off, and the cell does not see them.'), { b: String(f.bl), nb: String(f.blb) });
    case 'open': return fmt(bi('Линию слова включили. Ключи доступа сильнее транзисторов инверторов, поэтому линии бита перебили кольцо, и теперь Q = {q}.', 'The word line is on. The access switches are stronger than the inverters’ transistors, so the bit lines have overpowered the ring, and now Q = {q}.'), { q });
    case 'close': return op === 'read'
      ? fmt(bi('Линию слова выключили. Чтение не изменило ячейку, и в ней по-прежнему Q = {q}.', 'The word line is off. The read has not changed the cell: it still holds Q = {q}.'), { q })
      : fmt(bi('Линию слова выключили, и линии бита отпустили. Кольцо само держит новое значение Q = {q}, пока есть питание.', 'The word line is off, and the bit lines are released. The ring holds the new value Q = {q} on its own while there is power.'), { q });
    case 'pre': return bi('Перед чтением обе линии бита заряжают до единицы.', 'Before a read both bit lines are charged to 1.');
    case 'float': return bi('Линии бита отключили от схемы заряда. В настоящей памяти единицу на них держит заряд длинного провода, а в модели отключённая линия показана без значения.', 'The bit lines are disconnected from the charging circuit. In real memory the charge of the long wire holds the 1 on them, while the model shows a disconnected line without a value.');
    case 'sense': return fmt(bi('Линию слова включили. На той стороне, где ячейка хранит ноль, линия соединилась через ключ и открытый транзистор инвертора с землёй: bl = {b}, ¬bl = {nb}. Усилитель читает бит по тому, какая линия опустилась, и прочитал {q}.', 'The word line is on. On the side where the cell holds 0, the line has been joined to ground through the switch and the inverter’s open transistor: bl = {b}, ¬bl = {nb}. The sense amplifier reads the bit by which line went down: it has read {q}.'), { b: v01(f.v.bl), nb: v01(f.v.blb), q: f.v.bl === 1 && f.v.blb === 0 ? '1' : f.v.bl === 0 && f.v.blb === 1 ? '0' : '?' });
  }
}

export function sramScene(eng: Engine8): Scene<SramState> {
  const run = (p: Params): Frame<SramState>[] => {
    const op = (p.op as Op) ?? 'write1';
    const frames = sramRun(eng, op, p.init === true ? 1 : 0);
    return frames.map((f, i) => ({ id: `s${i}`, caption: caption(f, op), focus: f.note === 'open' || f.note === 'sense' ? 'ax1' : f.note === 'hold' ? 'ring' : 'bl', state: { i, frames, op } }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    ring: card(bi('Кольцо из двух инверторов', 'The ring of two inverters'), bi('Транзисторы p1 и n1 образуют инвертор с выходом Q, p2 и n2 — инвертор с выходом ¬Q. Выход каждого идёт на вход другого, это обратная связь из первого урока, собранная на транзисторах.', 'Transistors p1 and n1 form an inverter with output Q, p2 and n2 an inverter with output ¬Q. Each output goes to the other’s input: this is the feedback of the first lesson, built from transistors.'), bi('КМОП-инвертор из модуля 4.', 'The CMOS inverter of module 4.')),
    tr: card(bi('Транзистор', 'A transistor'), bi('n-канальный открыт, когда на затворе 1; p-канальный открыт, когда на затворе 0. Подпись «откр.» или «закр.» показывает его состояние сейчас.', 'An n-channel one is open when its gate is 1; a p-channel one is open when its gate is 0. The label “on” or “off” shows its state now.'), bi('Модуль 4.', 'Module 4.')),
    ax1: card(bi('Ключи доступа', 'The access switches'), bi('Два n-канальных транзистора на линии слова. Они сделаны сильнее транзисторов инверторов, поэтому при записи линии бита перебивают кольцо.', 'Two n-channel transistors on the word line. They are made stronger than the inverters’ transistors, so during a write the bit lines overpower the ring.'), bi('Ручка «Что сделать».', 'The knob “What to do”.')),
    wl: card(bi('Линия слова', 'The word line'), bi('Одна линия на строку ячеек: её включает дешифратор адреса, и все ячейки строки подключаются к своим линиям бита.', 'One line per row of cells: the address decoder turns it on, and every cell of the row connects to its bit lines.'), bi('Дешифратор из модуля 6.', 'The decoder of module 6.')),
    bl: card(bi('Линии бита', 'The bit lines'), bi('Две линии на столбец ячеек, bl и ¬bl. При записи на них подают бит и его отрицание, при чтении их заряжают и смотрят, какая опустится.', 'Two lines per column of cells, bl and ¬bl. A write puts the bit and its negation on them; a read charges them and watches which one goes down.'), bi('Схема записи и усилитель чтения.', 'The write circuit and the sense amplifier.')),
  };
  return {
    ...SRAM_META,
    knobs: [
      { id: 'op', label: bi('Что сделать', 'What to do'), kind: 'choice', default: 'write1', options: [
        { id: 'write1', label: bi('записать 1', 'write 1') }, { id: 'write0', label: bi('записать 0', 'write 0') }, { id: 'read', label: bi('прочитать', 'read') },
      ] },
      { id: 'init', label: bi('Ячейка хранит 1 в начале', 'The cell holds 1 at the start'), kind: 'toggle', default: false },
    ],
    asks: [{
      id: 'read',
      prompt: bi('Ячейка хранит 0, обе линии бита заряжены до единицы и отключены. Какая линия опустится, когда включат линию слова?', 'The cell holds 0, both bit lines are charged to 1 and disconnected. Which line goes down when the word line turns on?'),
      options: [{ id: 'bl', text: bi('bl, со стороны Q', 'bl, on the side of Q') }, { id: 'blb', text: bi('¬bl, со стороны ¬Q', '¬bl, on the side of ¬Q') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'op' && c.value === 'read' && p.init !== true,
      resolve: (f) => { const s = (f[f.length - 1] as Frame<SramState>).state.frames.find((x) => x.note === 'sense')!; return s.v.bl === 0 ? 'bl' : 'blb'; },
      why: bi('Ноль хранится на узле Q, и транзистор n1 соединяет этот узел с землёй. Когда ключ доступа открылся, линия bl соединилась через него и n1 с землёй и опустилась в ноль, а линия ¬bl осталась в единице.', 'The 0 is stored on node Q, and transistor n1 connects that node to ground. When the access switch opened, line bl was joined through it and n1 to ground and went down to 0, while line ¬bl stayed at 1.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-op',
    firstTouchLabel: bi('Прочитайте ячейку', 'Read the cell'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 380 }),
    run,
    objects(fr) {
      const f = fr.state.frames[fr.state.i];
      const out: Obj[] = [];
      const st = (x: number) => (x === 1 ? 'live' : 'wire');
      const line = (key: string, pa: [number, number], pb: [number, number], x: number, card: string) => out.push({ key, kind: 'line', props: { pa, pb }, state: st(x), card });
      const tr = (id: string, x: number, y: number, label: string) => out.push({ key: id, kind: 'chip', x, y, w: 74, h: 38, label: `${label}\n${f.on[id] === 1 ? t(bi('откр.', 'on')) : f.on[id] === 0 ? t(bi('закр.', 'off')) : '?'}`, state: f.on[id] === 1 ? undefined : undefined, props: { fam: f.on[id] === 1 ? 'flow' : 'neutral' }, card: id.startsWith('ax') ? 'ax1' : 'tr' });
      // Supply and ground rails.
      out.push({ key: 'vdd', kind: 'text', x: 250, y: 14, w: 140, label: t(bi('питание (1)', 'supply (1)')), props: { size: 'small' }, card: 'ring' });
      out.push({ key: 'gnd', kind: 'text', x: 250, y: 352, w: 140, label: t(bi('земля (0)', 'ground (0)')), props: { size: 'small' }, card: 'ring' });
      line('rail-v', [200, 30], [440, 30], 1, 'ring');
      line('rail-g', [200, 336], [440, 336], 0, 'ring');
      tr('p1', 200, 70, 'p1'); tr('n1', 200, 250, 'n1'); tr('p2', 366, 70, 'p2'); tr('n2', 366, 250, 'n2');
      line('q-node', [237, 108], [237, 250], f.v.q, 'ring');
      line('qb-node', [403, 108], [403, 250], f.v.qb, 'ring');
      line('x1', [237, 180], [380, 150], f.v.q, 'ring');
      line('x2', [403, 180], [260, 150], f.v.qb, 'ring');
      out.push({ key: 'q', kind: 'text', x: 244, y: 168, w: 70, label: `Q = ${v01(f.v.q)}`, props: { size: 'small' }, state: f.v.q === 1 ? 'ok' : 'muted', card: 'ring' });
      out.push({ key: 'qb', kind: 'text', x: 410, y: 196, w: 70, label: `¬Q = ${v01(f.v.qb)}`, props: { size: 'small' }, state: f.v.qb === 1 ? 'ok' : 'muted', card: 'ring' });
      tr('ax1', 100, 161, 'ax1'); tr('ax2', 466, 161, 'ax2');
      line('ax1-q', [174, 180], [237, 180], f.v.q, 'ax1');
      line('ax2-qb', [466, 180], [403, 180], f.v.qb, 'ax1');
      line('bl', [60, 40], [60, 330], f.v.bl, 'bl');
      line('blb', [580, 40], [580, 330], f.v.blb, 'bl');
      line('bl-ax', [60, 180], [100, 180], f.v.bl, 'bl');
      line('blb-ax', [540, 180], [580, 180], f.v.blb, 'bl');
      const lv = (x: Lv, v: number) => (x !== 'z' ? String(x) : v < 0 ? t(bi('отключена', 'disconnected')) : v01(v));
      out.push({ key: 'bl-t', kind: 'text', x: 4, y: 340, w: 130, label: `bl = ${lv(f.bl, f.v.bl)}`, props: { size: 'small' }, state: f.v.bl === 1 ? 'ok' : 'muted', card: 'bl' });
      out.push({ key: 'blb-t', kind: 'text', x: 500, y: 340, w: 136, label: `¬bl = ${lv(f.blb, f.v.blb)}`, props: { size: 'small' }, state: f.v.blb === 1 ? 'ok' : 'muted', card: 'bl' });
      line('wl', [90, 130], [550, 130], f.wl, 'wl');
      out.push({ key: 'wl-t', kind: 'text', x: 470, y: 110, w: 160, label: `${t(bi('линия слова', 'word line'))} = ${f.wl}`, props: { size: 'small' }, state: f.wl ? 'ok' : 'muted', card: 'wl' });
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const last = next[next.length - 1].state.frames.at(-1)!;
      return fmt(bi('Движок заново прогнал ячейку на уровне транзисторов: в конце в ней Q = {q}.', 'The engine has run the cell again at the level of transistors: at the end it holds Q = {q}.'), { q: v01(last.v.q) });
    },
    jump: () => 0,
    done: bi('Запишите в ячейку 0 и прочитайте её, потом включите «Ячейка хранит 1» и прочитайте снова: опускается другая линия бита.', 'Write 0 into the cell and read it, then turn on “The cell holds 1” and read again: the other bit line goes down.'),
  };
}
