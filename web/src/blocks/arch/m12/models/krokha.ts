// arch.m12.krokha — Krokha-8: one instruction in several clocks (lesson
// arch.multicycle). The machine of the module with its one bus: the units
// that can write the bus sit above it and below it, and at every microstep
// the one who writes lights up with an arrow up, the ones who read with an
// arrow down, and the value on the bus is written in large digits. The knob
// picks a program; every frame is one microstep, computed by the logic
// engine in cycle mode (machine.ts). Under the drawing the model counts the
// instructions and microsteps, so the learner sees how many clocks an
// instruction takes.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { assemble, controlStore, disasm, has, SIG, SIGNAL_INFO, type Signal } from '../isa';
import { runMachine, type Engine12, type Micro } from '../machine';
import { KROKHA_META } from '../meta';
import { microCaption } from '../say';
import '../kinds';

export const KROKHA_PROGRAMS: Record<string, { src: string; label: Bi }> = {
  add: { src: 'LDA 14; ADD 15; OUT; HLT; 14: .7; .5', label: bi('7 + 5: LDA, ADD, OUT, HLT', '7 + 5: LDA, ADD, OUT, HLT') },
  sta: { src: 'LDI 9; STA 15; HLT', label: bi('запись в память: LDI, STA, HLT', 'a store: LDI, STA, HLT') },
  jmp: { src: 'LDI 3; JMP 3; OUT; HLT', label: bi('переход: LDI, JMP, HLT', 'a jump: LDI, JMP, HLT') },
};

export interface KState { m: Micro; steps: Micro[]; n: number; insns: number }

/** The run of a program of the model: its microsteps and the number of instructions executed. */
export function krokhaRun(eng: Engine12, prog: string): { steps: Micro[]; insns: number } {
  const run = runMachine(eng, controlStore(), assemble(KROKHA_PROGRAMS[prog]?.src ?? KROKHA_PROGRAMS.add.src), 200);
  return { steps: run.steps, insns: run.steps.filter((m) => m.row === 0).length };
}

/** Microsteps of the instruction at address `at` (from its fetch to the next fetch or the halt). */
export const stepsOf = (steps: Micro[], at: number): number => {
  const i = steps.findIndex((m) => m.row === 0 && m.at === at);
  if (i < 0) return 0;
  const j = steps.findIndex((m, k) => k > i && m.row === 0);
  return (j < 0 ? steps.length : j) - i;
};

const U = (key: string, x: number, y: number, label: Bi, w = 80) => ({ key, x, y, w, label });
const TOP = 30, BUS = 150, BOT = 196;
const UNITS = [
  { ...U('pc', 20, TOP, bi('PC', 'PC')), out: 'pco', in: ['pci'] },
  { ...U('mar', 120, TOP, bi('MAR', 'MAR')), in: ['mari'] },
  { ...U('ram', 220, TOP, bi('ОЗУ', 'RAM')), out: 'ramo', in: ['rami'] },
  { ...U('ir', 320, TOP, bi('IR', 'IR'), 90), out: 'iro', in: ['iri'] },
  { ...U('a', 20, BOT, bi('A', 'A')), out: 'ao', in: ['ai'] },
  { ...U('alu', 120, BOT, bi('АЛУ Σ', 'ALU Σ')), out: 'alo', in: [] },
  { ...U('b', 220, BOT, bi('B', 'B')), out: 'bo', in: ['bi'] },
  { ...U('out', 320, BOT, bi('OUT', 'OUT'), 90), in: ['outi'] },
] as { key: string; x: number; y: number; w: number; label: Bi; out?: Signal; in?: Signal[] }[];

export function krokhaScene(eng: Engine12): Scene<KState> {
  const run = (p: Params): Frame<KState>[] => {
    const { steps, insns } = krokhaRun(eng, String(p.prog ?? 'add'));
    return steps.map((m, i) => ({ id: `s${i}`, caption: microCaption(m), focus: m.writers[0] ? UNITS.find((u) => u.out === m.writers[0])?.key : 'ctrl', state: { m, steps, n: i, insns } }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    pc: card(bi('Счётчик команд PC', 'The program counter PC'), bi('Четыре бита хранят адрес следующей команды в памяти. На выборке PC выдаёт адрес на шину и прибавляет единицу, а команда перехода записывает в него новый адрес с шины.', 'Four bits hold the address of the next instruction in memory. During the fetch PC puts the address on the bus and adds one, and a jump instruction stores a new address into it from the bus.'), bi('Триггеры D с разрешением записи и схема прибавления единицы.', 'D flip-flops with a write enable and an add-one circuit.')),
    mar: card(bi('Регистр адреса MAR', 'The memory address register MAR'), bi('Память читает и пишет только по адресу из MAR. Поэтому, прежде чем прочитать байт, адрес надо отдельным шагом записать в MAR с шины.', 'Memory reads and writes only at the address in MAR. So before a byte can be read, its address must be stored into MAR from the bus in a separate step.'), bi('Четыре триггера D: память на 16 байт.', 'Four D flip-flops: a memory of 16 bytes.')),
    ram: card(bi('Память на 16 байт', 'A 16-byte memory'), bi('В одной памяти лежат и команды, и данные. Она выдаёт байт на шину по адресу из MAR или записывает байт с шины.', 'One memory holds both the instructions and the data. It puts the byte at the address in MAR on the bus, or stores the byte from the bus.'), bi('ОЗУ из модуля 8.', 'The RAM of module 8.')),
    ir: card(bi('Регистр команды IR', 'The instruction register IR'), bi('Хранит текущую команду. Старшие четыре бита — код операции, по ним выбирается, какие шаги делать дальше. Младшие четыре бита — адрес или число, их IR может выдать на шину.', 'Holds the current instruction. The high four bits are the operation code, which picks the steps that follow. The low four bits are an address or a number, and IR can put them on the bus.'), bi('Восемь триггеров D.', 'Eight D flip-flops.')),
    a: card(bi('Аккумулятор A', 'Accumulator A'), bi('Главный регистр машины: в нём лежит первое слагаемое и в него же записывается результат. Признак Z = 1, когда в A ноль, по нему работает условный переход JZ.', 'The main register of the machine: it holds the first operand and receives the result. The flag Z = 1 when A holds zero, and the conditional jump JZ uses it.'), bi('Восемь триггеров D и вентиль НЕ-ИЛИ на восемь входов.', 'Eight D flip-flops and an eight-input NOR gate.')),
    b: card(bi('Регистр B', 'Register B'), bi('Второй вход АЛУ. Число из памяти сначала попадает в B, и только потом АЛУ может сложить его с A.', 'The second input of the ALU. A number from memory first goes into B, and only then can the ALU add it to A.'), bi('Восемь триггеров D.', 'Eight D flip-flops.')),
    alu: card(bi('АЛУ', 'The ALU'), bi('Складывает A и B или вычитает B из A. Результат АЛУ считает всё время, но на шину он попадает, только когда стоит сигнал Σ→.', 'Adds A and B or subtracts B from A. The ALU computes the result all the time, but it reaches the bus only when the signal Σ→ is on.'), bi('Сумматор из модуля 7.', 'The adder of module 7.')),
    out: card(bi('Регистр вывода OUT', 'The output register OUT'), bi('То, что машина показывает человеку. Команда OUT переписывает в него A.', 'What the machine shows a person. The OUT instruction copies A into it.'), bi('Восемь триггеров D и индикатор.', 'Eight D flip-flops and a display.')),
    bus: card(bi('Общая шина', 'The common bus'), bi('Восемь проводов, через которые регистры и память передают друг другу байты. В каждый такт на шину пишет только один источник через буфер с третьим состоянием, а читать могут сразу несколько.', 'Eight wires through which the registers and memory pass bytes to each other. In every clock only one source writes the bus through a tri-state buffer, while several may read it at once.'), bi('Буферы с третьим состоянием из модуля 6.', 'The tri-state buffers of module 6.')),
    stub: card(bi('Подключение к шине', 'A connection to the bus'), bi('Оранжевая линия со стрелкой вверх означает, что блок пишет на шину в этот такт, а зелёная со стрелкой вниз — что блок записывает байт с шины на фронте такта.', 'An orange line with an arrow up means the unit writes the bus in this clock, and a green one with an arrow down means the unit stores the byte from the bus on the clock edge.'), bi('Сигналы управления этого шага.', 'The control signals of this step.')),
    ctrl: card(bi('Устройство управления', 'The control unit'), bi('Решает, какие буферы открыть и какие регистры записать на каждом такте. Номер строки показывает, какой шаг команды идёт сейчас. Следующий урок покажет, что внутри.', 'Decides which buffers to open and which registers to write at every clock. The row number shows which step of the instruction is running now. The next lesson shows what is inside.'), bi('Таблица строк, по одной на шаг.', 'A table of rows, one per step.')),
    mem: card(bi('Содержимое памяти', 'The contents of memory'), bi('Шестнадцать байт с адресами от 0 до 15. Адрес в рамке — тот, что сейчас лежит в MAR.', 'Sixteen bytes with addresses from 0 to 15. The framed address is the one in MAR now.'), bi('Программа и её данные.', 'The program and its data.')),
  };
  return {
    ...KROKHA_META,
    knobs: [{ id: 'prog', label: bi('Программа', 'Program'), kind: 'choice', default: 'add', options: Object.entries(KROKHA_PROGRAMS).map(([id, p]) => ({ id, label: p.label })) }],
    asks: [{
      id: 'sta',
      prompt: bi('Сейчас машина выполнит программу LDI 9; STA 15; HLT. Сколько тактов займёт команда STA 15 вместе со своей выборкой?', 'Now the machine will run LDI 9; STA 15; HLT. How many clocks will STA 15 take together with its fetch?'),
      options: [{ id: '3', text: bi('Три такта', 'Three clocks') }, { id: '5', text: bi('Пять тактов', 'Five clocks') }, { id: '1', text: bi('Один такт', 'One clock') }],
      trigger: (c) => c.kind === 'param' && c.id === 'prog' && c.value === 'sta',
      resolve: (f) => String(stepsOf((f[0] as Frame<KState>).state.steps, 1)),
      why: bi('Выборка занимает три такта: адрес из PC в MAR, байт из памяти в IR, выбор строки по коду операции. Самой STA нужны ещё два: адрес из IR в MAR и байт из A в память. По одной шине за такт проходит один байт, поэтому шагов столько, сколько передач.', 'The fetch takes three clocks: the address from PC into MAR, the byte from memory into IR, the choice of the row by the operation code. STA itself needs two more: the address from IR into MAR and the byte from A into memory. One byte passes over the one bus per clock, so there are as many steps as transfers.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-prog',
    firstTouchLabel: bi('Выберите запись в память', 'Pick the store'),
    scrollOnPhone: true,
    size: () => ({ w: 540, h: 330 }),
    run,
    objects(f) {
      const { m } = f.state;
      const w = m.ctl;
      const out: Obj[] = [];
      const val: Record<string, string> = { pc: String(m.regs.pc), mar: String(m.regs.mar), ram: `M[${m.regs.mar}] = ${m.mem[m.regs.mar]}`, ir: `${m.regs.ir.toString(16).toUpperCase().padStart(2, '0')} ${disasm(m.regs.ir)}`, a: `${m.regs.a} · Z=${m.regs.z}`, alu: has(w, 'sub') ? `A−B` : `A+B`, b: String(m.regs.b), out: String(m.regs.out) };
      for (const u of UNITS) {
        const writes = !!u.out && has(w, u.out);
        const reads = (u.in ?? []).some((s) => has(w, s)) || (u.key === 'pc' && has(w, 'pcinc'));
        const x = writes && !!m.conflict && m.conflict.drivers.some((d) => d.sig === u.out);
        const st = x ? 'x' : writes ? 'w' : reads ? 'r' : undefined;
        out.push({ key: u.key, kind: 'm12-unit', x: u.x, y: u.y, w: u.w, h: 46, label: t(u.label), sub: val[u.key], state: st, card: u.key });
        const cx = u.x + u.w / 2;
        const y0 = u.y < BUS ? u.y + 46 : u.y, y1 = BUS + 34;
        const onBus = writes || (u.in ?? []).some((s) => has(w, s));
        out.push({ key: `${u.key}-s`, kind: 'm12-stub', props: { pa: [cx, y0], pb: [cx, y1] }, state: x ? 'x' : writes ? 'w' : onBus ? 'r' : undefined, card: 'stub' });
      }
      const busLabel = m.conflict ? 'X' : m.bus === null ? 'Z' : String(m.bus);
      const who = m.writers.map((x) => t(SIGNAL_INFO[SIG[x]].head)).join(' + ');
      out.push({ key: 'bus', kind: 'm12-bus', x: 10, y: BUS, w: 520, h: 40, label: busLabel, sub: who, props: { subRight: true }, state: m.conflict ? 'x' : undefined, card: 'bus' });
      out.push({ key: 'bus-t', kind: 'text', x: 440, y: BUS + 46, w: 80, label: t(bi('шина', 'bus')), props: { size: 'small' }, state: 'muted', card: 'bus' });
      out.push({ key: 'ctrl', kind: 'm12-unit', x: 430, y: TOP, w: 100, h: 46, label: t(bi('управление', 'control')), sub: t(fmt(bi('строка {r}', 'row {r}'), { r: m.row })), card: 'ctrl' });
      out.push({ key: 'mem', kind: 'm12-mem', x: 20, y: 270, w: 500, h: 34, props: { mem: m.mem, mar: m.regs.mar, role: has(w, 'ramo') ? 'w' : has(w, 'rami') ? 'r' : '' }, card: 'mem' });
      out.push({ key: 'mem-t', kind: 'text', x: 20, y: 252, w: 300, label: t(bi('память: адреса 0–15', 'memory: addresses 0–15')), props: { size: 'small' }, state: 'muted', card: 'mem' });
      return out;
    },
    below(f) {
      const { steps, n, insns } = f.state;
      const done = steps.slice(0, n + 1).filter((m) => m.row === 0).length;
      const per = insns ? (steps.length / insns).toFixed(2).replace('.', t(bi(',', '.'))) : '—';
      return h('div.dx-below', {}, h('p', {}, t(fmt(bi('Начато команд: {d} из {i}. Микрошаг {k} из {n}. Вся программа занимает {n} тактов, в среднем {p} такта на команду.', 'Instructions started: {d} of {i}. Microstep {k} of {n}. The whole program takes {n} clocks, {p} clocks per instruction on average.'), { d: done, i: insns, k: n + 1, n: steps.length, p: per }))));
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const s = next[0].state;
      return fmt(bi('Движок прогнал новую программу: {i} команды за {n} тактов.', 'The engine has run the new program: {i} instructions in {n} clocks.'), { i: s.insns, n: s.steps.length });
    },
    jump: () => 0,
    done: bi('Сравните программы: сколько тактов уходит на выборку и сколько на саму команду, и почему STA короче ADD.', 'Compare the programs: how many clocks go to the fetch and how many to the instruction itself, and why STA is shorter than ADD.'),
  };
}
