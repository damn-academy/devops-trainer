// The widget `machine`: a stored-program computer the learner can touch.
// Memory is a grid of cells, each with its bits, its number and, if it is
// an instruction, its mnemonic; the processor shows its registers, the
// instruction being decoded and the ALU. One instruction can be played by
// phases (fetch, decode, execute): a card with the instruction travels from
// memory to the instruction register, the instruction splits into its
// fields, and the ALU opens into a chain of full adders. The learner edits
// cells directly (a number, 0b… bits or an instruction such as ADD 5) or
// writes the program in assembly. Every step is described by a full
// sentence. A lesson section:
//
//   { kind: 'widget', widget: 'machine', props: { id: 'sum', profile: 'toycpu', program: '…', task: { … } } }
//
// Facts (facts.ts) go to ctx.reportFacts; goals are judged on them.

import { evaluateCheck } from '../../core/check';
import { calm, h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { renderMd } from '../../core/markdown';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import { assemble, parseNumber, type AsmError } from './asm';
import { checkProgram, type MachineTask, type TaskReport } from './check';
import { compile, createState, decode, disasm, instrOf, signed, step, undo, wrap, type MachineState, type TraceEntry } from './core';
import { machineFacts, type TaskSummary } from './facts';
import { profileById } from './profiles';
import { nextSeed } from './seed';
import './machine.css';

export interface MachineGoal {
  id: string;
  label: Bi;
  check: Check;
}

export interface MachineWidgetProps {
  id: string;
  profile: string;
  title?: Bi;
  prompt?: Bi;
  /** The program in assembly; loaded into memory at the start. */
  program?: string;
  /** Or the memory as numbers. */
  cells?: number[];
  input?: number[];
  /** What the learner may edit: the assembly text, the cells, both (default) or nothing. */
  edit?: 'asm' | 'cells' | 'both' | 'none';
  /** Play instructions by phases (fetch, decode, execute); default true when the word has at most 8 bits. */
  phases?: boolean;
  /** Open the ALU into a chain of full adders; default true when the word has at most 8 bits. */
  alu?: boolean;
  task?: MachineTask;
  goals?: MachineGoal[];
  machine?: string;
  /** Step limit of a run (default 5,000,000). */
  limit?: number;
}

const T = {
  phase: bi('Фаза такта', 'One phase'),
  step: bi('Команда целиком', 'Whole instruction'),
  back: bi('Назад', 'Back'),
  run: bi('Пуск', 'Run'),
  pause: bi('Пауза', 'Pause'),
  toHalt: bi('До остановки', 'Run to halt'),
  reset: bi('Сброс', 'Reset'),
  check: bi('Проверить', 'Check'),
  speed: bi('Скорость', 'Speed'),
  perSec: bi('команд в секунду', 'instructions per second'),
  assemble: bi('Собрать в память', 'Assemble into memory'),
  asm: bi('Программа на ассемблере', 'Program in assembly'),
  memory: bi('Память', 'Memory'),
  cpu: bi('Процессор', 'Processor'),
  addr: bi('адрес', 'address'),
  bits: bi('биты', 'bits'),
  num: bi('число', 'number'),
  instr: bi('команда', 'instruction'),
  input: bi('Вход', 'Input'),
  output: bi('Вывод', 'Output'),
  none: bi('пусто', 'empty'),
  steps: bi('Выполнено команд: {n}', 'Instructions executed: {n}'),
  fetch: bi('Выборка', 'Fetch'),
  decodeP: bi('Декодирование', 'Decode'),
  execute: bi('Исполнение', 'Execute'),
  alu: bi('АЛУ: цепочка полных сумматоров', 'ALU: a chain of full adders'),
  aluHint: bi('Каждый сумматор складывает два бита и перенос справа и передаёт свой перенос налево.', 'Each adder adds two bits and the carry from the right and passes its own carry to the left.'),
  subHint: bi('Вычитание: АЛУ прибавляет инвертированное второе число и единицу на входе переноса.', 'Subtraction: the ALU adds the inverted second number and a one on the carry input.'),
  start: bi('Машина готова: счётчик команд указывает на ячейку {pc}. Нажмите «Фаза такта», чтобы увидеть, как машина берёт первую команду.', 'The machine is ready: the program counter points at cell {pc}. Press “One phase” to see the machine take its first instruction.'),
  startPre: bi('Машина готова: CI равен {pc}, и перед выборкой машина прибавит к нему единицу. Нажмите «Команда целиком», чтобы выполнить первую команду.', 'The machine is ready: CI is {pc}, and the machine adds one to it before each fetch. Press “Whole instruction” to execute the first instruction.'),
  sayFetchPost: bi('Выборка: счётчик команд указывал на ячейку {addr}, и число {bits} из неё пришло по шине в регистр команд; счётчик команд увеличился до {pc}.', 'Fetch: the program counter pointed at cell {addr}, and the number {bits} came from it over the bus into the instruction register; the program counter went up to {pc}.'),
  sayFetchPre: bi('Выборка: машина прибавила единицу к счётчику команд CI, получила {addr} и взяла команду {bits} из строки {addr}.', 'Fetch: the machine added one to the program counter CI, got {addr} and took the instruction {bits} from line {addr}.'),
  sayDecode: bi('Декодирование: биты кода операции означают команду {mnem}{fields}.', 'Decode: the operation bits mean the instruction {mnem}{fields}.'),
  sayIllegal: bi('В ячейке {addr} лежит число {v}, которое не является командой этой машины, поэтому машина остановилась.', 'Cell {addr} holds the number {v}, which is not an instruction of this machine, so the machine stopped.'),
  sayInput: bi('Программа попросила число на входе, а входные числа закончились, поэтому машина остановилась.', 'The program asked for an input number, but the input ran out, so the machine stopped.'),
  sayLimit: bi('Число выполненных команд достигло предела {n}, а машина так и не остановилась, поэтому запуск прерван.', 'The number of executed instructions reached the limit of {n}, and the machine still had not stopped, so the run was interrupted.'),
  sayRan: bi('Машина работала без показа шагов, и число выполненных команд составило {n}.', 'The machine ran without showing the steps and executed {n} instructions.'),
  selfMod: bi(' Эта запись изменила команду программы: программа переписала сама себя.', ' This write changed an instruction of the program: the program rewrote itself.'),
  jzYes: bi('флаг Z равен 1, поэтому машина перешла к команде в ячейке {a}.', 'the flag Z is 1, so the machine jumped to the instruction in cell {a}.'),
  jzNo: bi('флаг Z равен 0, поэтому машина перешла к следующей команде в ячейке {pc}.', 'the flag Z is 0, so the machine went on to the next instruction in cell {pc}.'),
  jnYes: bi('флаг N равен 1, то есть число в аккумуляторе отрицательное, поэтому машина перешла к команде в ячейке {a}.', 'the flag N is 1, that is, the accumulator is negative, so the machine jumped to the instruction in cell {a}.'),
  jnNo: bi('флаг N равен 0, поэтому машина перешла к следующей команде в ячейке {pc}.', 'the flag N is 0, so the machine went on to the next instruction in cell {pc}.'),
  cmpYes: bi('в аккумуляторе отрицательное число, поэтому машина пропустит следующую команду.', 'the accumulator is negative, so the machine skips the next instruction.'),
  cmpNo: bi('в аккумуляторе неотрицательное число, поэтому следующая команда выполнится.', 'the accumulator is not negative, so the next instruction runs.'),
  edited: bi('Ячейка {addr} теперь содержит {v}. История шагов сброшена, потому что память изменилась вручную.', 'Cell {addr} now holds {v}. The step history was cleared because the memory was changed by hand.'),
  badCell: bi('«{s}» — не число и не команда этой машины.', '“{s}” is neither a number nor an instruction of this machine.'),
  cellHelp: bi('Чтобы изменить ячейку, щёлкните по её числу и введите число, биты в виде 0b1010 или команду, например ADD 5.', 'To change a cell, click its number and type a number, bits such as 0b1010 or an instruction such as ADD 5.'),
  asmOk: bi('Программа собрана, заполнено ячеек: {n}.', 'The program is assembled: {n} cells filled.'),
  asmErr: bi('Строка {line}: {msg}', 'Line {line}: {msg}'),
  goals: bi('Цели', 'Goals'),
  allDone: bi('Все цели выполнены.', 'All goals are done.'),
  passed: bi('Проверка пройдена: {p} из {n} случаев.', 'Check passed: {p} of {n} cases.'),
  failed: bi('Проверка не пройдена: {p} из {n} случаев.', 'Check failed: {p} of {n} cases.'),
  caseIn: bi('вход: {v}', 'input: {v}'),
  caseMem: bi('ячейки: {v}', 'cells: {v}'),
  backGone: bi('Назад после запуска без показа шагов нельзя: история не записывалась. Нажмите «Сброс».', 'Back is not available after a run without the steps shown: no history was kept. Press Reset.'),
  flagsNote: bi('флаги', 'flags'),
  haltedBy: bi('Последней выполнилась команда остановки.', 'The last instruction was the halt instruction.'),
  illegalShort: bi('Машина встретила число, которое не является командой, и остановилась.', 'The machine met a number that is not an instruction and stopped.'),
};

const fmt = (b: Bi, v: Record<string, string | number>) => t(b).replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? `{${k}}`));
const SPEEDS = [1, 2, 5, 20, 100, 1000];
const HISTORY = 100_000;

export function mountMachine(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = rawProps as MachineWidgetProps;
  const p = profileById(props.profile);
  const c = compile(p);
  const small = p.wordBits <= 8;
  const phasesOn = props.phases ?? small;
  const aluOn = props.alu ?? small;
  const edit = props.edit ?? 'both';
  const limit = props.limit ?? 5_000_000;
  const machineId = props.machine ?? props.id;

  let source = props.program ?? '';
  let image: number[] = props.program ? assemble(p, props.program).cells : (props.cells ?? []);
  let s: MachineState = createState(p, image, props.input ?? []);
  let history: TraceEntry[] = [];
  let historyLost = false;
  let pending: TraceEntry | null = null;
  let phase = 0; // 0: between instructions; 1: fetched; 2: decoded
  let timer: number | null = null;
  let speed = 2;
  let caption = '';
  let report: TaskReport | null = null;
  const passedGoals = new Set<string>();
  let lastEntry: TraceEntry | null = null;

  // ── layout ──
  const live = h('p.mc-caption', { 'aria-live': 'polite' });
  const btn = (label: Bi, on: () => void, cls = '') => h(`button.btn${cls}`, { type: 'button', onclick: on }, t(label));
  const bPhase = btn(T.phase, () => doPhase());
  const bStep = btn(T.step, () => doStep(), '.primary');
  const bBack = btn(T.back, () => doBack());
  const bRun = btn(T.run, () => toggleRun());
  const bHalt = btn(T.toHalt, () => runToHalt());
  const bReset = btn(T.reset, () => doReset());
  const bCheck = props.task ? btn(T.check, () => doCheck()) : null;
  const speedSel = h('select.mc-speed', { 'aria-label': t(T.speed), onchange: (e: Event) => (speed = +(e.target as HTMLSelectElement).value) }, ...SPEEDS.map((v) => h('option', { value: v, ...(v === speed ? { selected: true } : {}) }, `${v} ${t(T.perSec)}`)));
  const toolbar = h('div.mc-toolbar', {}, phasesOn ? bPhase : null, bStep, bBack, bRun, speedSel, bHalt, bReset, bCheck);

  const phaseChips = h('ol.mc-phases', { 'aria-label': t(T.phase) });
  const memGrid = h('div.mc-mem', { role: 'table', 'aria-label': t(T.memory) });
  // One column width for every row, so the header and the cells line up whatever a row holds.
  memGrid.style.setProperty('--mc-bitsw', p.cellBits <= 8 ? '5.4rem' : p.cellBits <= 16 ? '9rem' : '11rem');
  const regsBox = h('div.mc-regs');
  const decodeBox = h('div.mc-decode');
  const aluBox = h('div.mc-alu');
  const ioBox = h('div.mc-io');
  const counter = h('p.mc-counter.muted');
  const cpu = h('section.mc-cpu', { 'aria-label': t(T.cpu) }, h('h4', {}, t(T.cpu)), phasesOn ? phaseChips : null, regsBox, decodeBox, aluOn ? aluBox : null, ioBox, counter);
  const memSec = h('section.mc-memsec', { 'aria-label': t(T.memory) }, h('h4', {}, t(T.memory)), edit === 'cells' || edit === 'both' ? h('p.mc-hint.muted', {}, t(T.cellHelp)) : null, memGrid);
  const board = h('div.mc-board', {}, memSec, cpu);

  const asmArea = h('textarea.mc-asm', { 'aria-label': t(T.asm), spellcheck: 'false', rows: Math.min(22, Math.max(8, source.split('\n').length + 1)) }) as HTMLTextAreaElement;
  asmArea.value = source;
  const asmMsg = h('div.mc-asm-msg', { 'aria-live': 'polite' });
  const asmBox = edit === 'asm' || edit === 'both' ? h('details.mc-asmbox', { open: true }, h('summary', {}, t(T.asm)), asmArea, h('div.mc-toolbar', {}, btn(T.assemble, () => doAssemble())), asmMsg) : null;
  const reportBox = h('div.mc-report', { 'aria-live': 'polite' });
  const goalsBox = h('div.mc-goals');
  el.append(
    h('div.mc', { 'data-profile': p.id },
      props.title ? h('h3.mc-title', {}, t(props.title)) : null,
      props.prompt ? h('div.mc-prompt') : null,
      toolbar, live, board, asmBox, reportBox, goalsBox),
  );
  if (props.prompt) (el.querySelector('.mc-prompt') as HTMLElement).replaceChildren(renderMd(t(props.prompt)));

  // ── view ──
  const num = (v: number, bits = p.cellBits) => (p.signed ? signed(v, bits) : wrap(v, bits));
  const bitsOf = (v: number, bits = p.cellBits) => {
    const b = wrap(v, bits).toString(2).padStart(bits, '0');
    return p.bitOrder === 'lsb' ? [...b].reverse().join('') : b;
  };

  /** Registers and memory as the learner should see them in the current phase. */
  function shown(): { regs: Record<string, number>; mem: Uint32Array } {
    if (!pending || phase === 0) return { regs: s.regs, mem: s.mem };
    const regs = { ...s.regs };
    const mem = s.mem.slice();
    for (let i = pending.writes.length - 1; i >= pending.fetchWrites; i--) {
      const w = pending.writes[i];
      if (w.kind === 'mem') mem[w.index] = w.old;
      else if (w.kind === 'reg') regs[w.name] = w.old;
    }
    return { regs, mem };
  }

  function render(): void {
    const view = shown();
    const cur = phase > 0 ? pending : lastEntry;
    const execShown = phase === 0 && !!lastEntry;
    // phases
    if (phasesOn) {
      const names = [T.fetch, T.decodeP, T.execute];
      const active = phase === 1 ? 0 : phase === 2 ? 1 : lastEntry && !pending ? 2 : -1;
      phaseChips.replaceChildren(...names.map((n, i) => h('li', { class: i === active ? 'on' : '', 'aria-current': i === active ? 'step' : undefined }, t(n))));
    }
    // memory
    const pcNow = view.regs[c.pc] % p.cells;
    const nextAddr = p.fetch === 'pre' ? (pcNow + p.pcStep) % p.cells : pcNow;
    const writtenNow = new Set(execShown && cur ? cur.writes.filter((w) => w.kind === 'mem').map((w) => w.index) : []);
    const readNow = new Set(execShown && cur ? cur.reads.map((r) => r.addr) : []);
    memGrid.replaceChildren(
      h('div.mc-row.mc-head', { role: 'row' }, ...[T.addr, T.bits, T.num, T.instr].map((x) => h('span', { role: 'columnheader' }, t(x)))),
      ...Array.from({ length: p.cells }, (_, a) => {
        const v = view.mem[a];
        const ins = instrOf(p, v);
        const isFetch = cur && phase > 0 && cur.addr === a;
        const cls = [
          a === nextAddr && phase === 0 && s.halted === 'running' ? 'next' : '',
          isFetch ? 'fetch' : '',
          writtenNow.has(a) ? 'written' : '',
          readNow.has(a) ? 'read' : '',
          s.executed[a] ? 'code' : '',
        ].filter(Boolean).join(' ');
        const numCell = edit === 'cells' || edit === 'both'
          ? h('button.mc-num', { type: 'button', 'aria-label': `${t(T.addr)} ${a}: ${num(v)}`, onclick: (e: Event) => editCell(a, e.currentTarget as HTMLElement) }, String(num(v)))
          : h('span.mc-num', {}, String(num(v)));
        return h('div.mc-row', { role: 'row', class: cls, 'data-addr': a },
          h('span.mc-a', { role: 'cell' }, String(a)),
          h('span.mc-bits', { role: 'cell' }, bitsOf(v)),
          h('span', { role: 'cell' }, numCell),
          h('span.mc-ins', { role: 'cell' }, ins ? disasm(p, v, a) ?? '' : ''));
      }),
    );
    // registers
    const changed = new Set(execShown && cur ? cur.writes.filter((w) => w.kind === 'reg').map((w) => w.name) : phase === 1 && cur ? cur.writes.slice(0, cur.fetchWrites).map((w) => w.name) : []);
    const flags = p.regs.filter((r) => r.role === 'flag');
    regsBox.replaceChildren(
      ...p.regs.filter((r) => r.role !== 'flag').map((r) => {
        const v = view.regs[r.name];
        const shownNum = r.role === 'pc' || r.role === 'ir' ? wrap(v, r.bits) : num(v, r.bits);
        const extra = r.role === 'ir' && (phase > 0 || lastEntry) ? disasm(p, v, cur?.addr ?? 0) : null;
        return h('div.mc-reg', { class: changed.has(r.name) ? 'changed' : '', 'data-reg': r.name, title: r.doc ? t(r.doc) : '' },
          h('span.mc-reg-n', {}, r.name), h('span.mc-reg-t', {}, r.title ? t(r.title) : ''),
          h('span.mc-reg-v', {}, String(shownNum)), r.bits <= 16 ? h('span.mc-reg-b', {}, bitsOf(v, r.bits)) : null,
          extra ? h('span.mc-reg-i', {}, extra) : null);
      }),
      ...(flags.length ? [h('div.mc-flags', { 'aria-label': t(T.flagsNote) }, ...flags.map((r) => h('span.mc-flag', { class: [view.regs[r.name] ? 'on' : '', changed.has(r.name) ? 'changed' : ''].join(' '), title: r.doc ? t(r.doc) : '' }, `${r.name} = ${view.regs[r.name]}`)))] : []),
    );
    // decode
    decodeBox.replaceChildren();
    if (cur && (phase === 2 || (phase === 0 && lastEntry && phasesOn))) {
      const idx = decode(c, cur.ir);
      if (idx >= 0) {
        const d = c.instrs[idx].def;
        const bits = wrap(cur.ir, p.wordBits).toString(2).padStart(p.wordBits, '0');
        const roleOf = (bit: number) => {
          if ((d.mask >>> bit) & 1) return 'op';
          for (const f of Object.keys(cur.fields)) if (c.fields[f].parts.some(([hi, lo]) => bit <= hi && bit >= lo)) return 'field';
          return 'free';
        };
        const order = [...Array(p.wordBits).keys()].map((i) => p.wordBits - 1 - i);
        const ordered = p.bitOrder === 'lsb' ? [...order].reverse() : order;
        decodeBox.append(
          h('div.mc-decode-bits', { 'aria-hidden': 'true' }, ...ordered.map((bit) => h('span', { class: roleOf(bit) }, bits[p.wordBits - 1 - bit]))),
          h('p.mc-decode-t', {}, `${d.mnem}${Object.keys(cur.fields).length ? ' · ' + Object.entries(cur.fields).map(([k, v]) => `${k} = ${v}`).join(', ') : ''} — ${t(d.doc)}`),
        );
      }
    }
    // ALU
    if (aluOn) {
      aluBox.replaceChildren();
      const e = execShown ? cur : null;
      if (e?.alu && e.alu.bits <= 16) aluBox.append(...adderChain(e.alu.op, e.alu.a, e.alu.b, e.alu.bits));
      else aluBox.append(h('p.mc-alu-idle.muted', {}, t(T.alu)));
    }
    // IO
    const ins = s.input;
    ioBox.replaceChildren(
      h('div.mc-iorow', {}, h('span.mc-io-h', {}, t(T.input)), ins.length ? ins.map((v, i) => h('span.mc-chip', { class: i < s.inputPos ? 'used' : '' }, String(v))) : h('span.muted', {}, t(T.none))),
      h('div.mc-iorow', {}, h('span.mc-io-h', {}, t(T.output)), s.out.length ? s.out.map((v) => h('span.mc-chip', {}, String(num(v, c.acc ? c.regBits[c.acc] : p.wordBits)))) : h('span.muted', {}, t(T.none))),
    );
    counter.textContent = fmt(T.steps, { n: s.steps.toLocaleString(t(bi('ru-RU', 'en-US'))) });
    live.textContent = caption;
    bBack.toggleAttribute('disabled', !(phase > 0 || history.length));
    const running = s.halted === 'running';
    for (const b of [bPhase, bStep, bHalt]) b.toggleAttribute('disabled', !running && phase === 0);
    bRun.toggleAttribute('disabled', !running && phase === 0);
    bRun.textContent = t(timer !== null ? T.pause : T.run);
  }

  function adderChain(op: 'add' | 'sub', a: number, b: number, bits: number): HTMLElement[] {
    const b2 = op === 'sub' ? wrap(~b, bits) : b;
    let carry = op === 'sub' ? 1 : 0;
    const cellsOut: HTMLElement[] = [];
    for (let i = 0; i < bits; i++) {
      const x = (a >>> i) & 1;
      const y = (b2 >>> i) & 1;
      const sum = x ^ y ^ carry;
      const cout = (x & y) | (x & carry) | (y & carry);
      cellsOut.unshift(
        h('div.mc-fa', { style: calm() ? '' : `animation-delay:${i * 90}ms`, 'aria-label': `${i}: ${x} + ${y} + ${carry} = ${sum}, ${cout}` },
          h('span.mc-fa-in', {}, `${x}+${y}`), h('span.mc-fa-c', { class: carry ? 'on' : '' }, `c${carry}`), h('span.mc-fa-s', {}, String(sum)), h('span.mc-fa-o', { class: cout ? 'on' : '' }, `→${cout}`)),
      );
      carry = cout;
    }
    return [h('p.mc-alu-h', {}, t(T.alu)), h('div.mc-chain', {}, ...cellsOut), h('p.mc-alu-hint.muted', {}, t(op === 'sub' ? T.subHint : T.aluHint))];
  }

  // ── captions ──
  function execSentence(e: TraceEntry): string {
    if (e.halted === 'illegal') return fmt(T.sayIllegal, { addr: e.addr, v: num(e.ir, p.wordBits) });
    if (e.halted === 'input') return t(T.sayInput);
    const d = instrOf(p, e.ir);
    if (!d) return '';
    const pcAfter = s.regs[c.pc];
    const taken = e.writes.slice(e.fetchWrites).some((w) => w.kind === 'reg' && w.name === c.pc);
    const accBits = c.acc ? c.regBits[c.acc] : p.wordBits;
    const vals: Record<string, string | number> = {
      ...e.fields,
      ia: e.addr,
      pc: pcAfter,
      acc: c.acc ? num(s.regs[c.acc], accBits) : '',
      m: e.reads.length ? num(e.reads[0].value) : '',
      p: e.reads.length ? e.reads[0].addr : '',
      out: e.out !== undefined ? num(e.out, accBits) : '',
      in: e.input !== undefined ? e.input : '',
      next: (pcAfter + p.pcStep) % p.cells,
    };
    if (e.alu) Object.assign(vals, { x: signed(e.alu.a, e.alu.bits), y: signed(e.alu.b, e.alu.bits), r: signed(e.alu.r, e.alu.bits) });
    vals.jz = fmt(taken ? T.jzYes : T.jzNo, vals);
    vals.jn = fmt(taken ? T.jnYes : T.jnNo, vals);
    vals.cmp = t(taken ? T.cmpYes : T.cmpNo);
    let out = fmt(d.say, vals);
    if (e.alu?.overflow && p.regs.some((r) => r.name === 'V')) out += t(bi(' Результат не поместился в восемь бит со знаком, поэтому флаг V стал равен 1.', ' The result did not fit in eight signed bits, so the flag V became 1.'));
    if (e.selfModify) out += t(T.selfMod);
    return out;
  }
  function fetchSentence(e: TraceEntry): string {
    return fmt(p.fetch === 'pre' ? T.sayFetchPre : T.sayFetchPost, { addr: e.addr, bits: bitsOf(e.ir, p.wordBits), pc: s.regs[c.pc] });
  }
  function decodeSentence(e: TraceEntry): string {
    const d = instrOf(p, e.ir);
    if (!d) return fmt(T.sayIllegal, { addr: e.addr, v: num(e.ir, p.wordBits) });
    const fs = Object.entries(e.fields).map(([k, v]) => `${k} = ${v}`).join(', ');
    return fmt(T.sayDecode, { mnem: d.mnem, fields: fs ? `, ${t(bi('поля', 'fields'))}: ${fs}` : '' });
  }

  // ── animation ──
  function fly(fromSel: string, toSel: string, label: string): void {
    if (calm()) return;
    const from = el.querySelector(fromSel) as HTMLElement | null;
    const to = el.querySelector(toSel) as HTMLElement | null;
    if (!from || !to || typeof from.animate !== 'function') return;
    const fr = from.getBoundingClientRect();
    const tr = to.getBoundingClientRect();
    const card = h('div.mc-card', { 'aria-hidden': 'true' }, label);
    document.body.append(card);
    card.style.left = `${fr.left + window.scrollX}px`;
    card.style.top = `${fr.top + window.scrollY}px`;
    const anim = card.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${tr.left - fr.left}px, ${tr.top - fr.top}px)` }], { duration: 650, easing: 'cubic-bezier(.3,.7,.3,1)' });
    anim.onfinish = () => card.remove();
    anim.oncancel = () => card.remove();
  }

  // ── actions ──
  function pushHistory(e: TraceEntry) {
    history.push(e);
    if (history.length > HISTORY) history.splice(0, history.length - HISTORY);
  }

  function doPhase(): void {
    stopRun();
    if (phase === 0) {
      if (s.halted !== 'running') return;
      const e = step(s);
      if (!e) return;
      pending = e;
      pushHistory(e);
      if (e.halted === 'illegal') {
        finishStep(e);
        return;
      }
      phase = 1;
      caption = fetchSentence(e);
      render();
      fly(`.mc-row[data-addr="${e.addr}"] .mc-bits`, `.mc-reg[data-reg="${c.ir}"]`, bitsOf(e.ir, p.wordBits));
    } else if (phase === 1) {
      phase = 2;
      caption = decodeSentence(pending!);
      render();
    } else finishStep(pending!);
  }

  function finishStep(e: TraceEntry): void {
    phase = 0;
    pending = null;
    lastEntry = e;
    caption = execSentence(e);
    render();
    const memW = e.writes.slice(e.fetchWrites).find((w) => w.kind === 'mem');
    if (memW && c.acc) fly(`.mc-reg[data-reg="${c.acc}"]`, `.mc-row[data-addr="${memW.index}"] .mc-num`, String(num(memW.value)));
    else if (e.reads.length && !calm() && c.acc) fly(`.mc-row[data-addr="${e.reads[0].addr}"] .mc-num`, aluOn && e.alu ? '.mc-alu' : `.mc-reg[data-reg="${c.acc}"]`, String(num(e.reads[0].value)));
    afterChange();
  }

  function doStep(): void {
    stopRun();
    if (phase > 0) {
      finishStep(pending!);
      return;
    }
    if (s.halted !== 'running') return;
    const e = step(s);
    if (!e) return;
    pushHistory(e);
    fly(`.mc-row[data-addr="${e.addr}"] .mc-bits`, `.mc-reg[data-reg="${c.ir ?? c.pc}"]`, bitsOf(e.ir, p.wordBits));
    finishStep(e);
  }

  function doBack(): void {
    stopRun();
    if (phase > 0 && pending) {
      undo(s, pending);
      history.pop();
      pending = null;
      phase = 0;
      lastEntry = history[history.length - 1] ?? null;
      caption = '';
      render();
      return;
    }
    const e = history.pop();
    if (!e) {
      if (historyLost) {
        caption = t(T.backGone);
        render();
      }
      return;
    }
    undo(s, e);
    lastEntry = history[history.length - 1] ?? null;
    caption = lastEntry ? execSentence(lastEntry) : '';
    render();
  }

  function stopRun(): void {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function toggleRun(): void {
    if (timer !== null) {
      stopRun();
      render();
      return;
    }
    if (phase > 0) finishStep(pending!);
    if (s.halted !== 'running') return;
    const period = Math.max(16, Math.round(1000 / speed));
    const batch = Math.max(1, Math.round(speed / (1000 / period)));
    timer = window.setInterval(() => {
      let e: TraceEntry | null = null;
      for (let i = 0; i < batch && s.halted === 'running'; i++) {
        if (s.steps >= limit) {
          s.halted = 'limit';
          break;
        }
        e = step(s);
        if (e) pushHistory(e);
      }
      if (e) {
        lastEntry = e;
        caption = execSentence(e);
      }
      if (s.halted !== 'running') {
        stopRun();
        if (s.halted === 'limit') caption = fmt(T.sayLimit, { n: s.steps });
        afterChange();
      }
      render();
    }, period);
    render();
  }

  function runToHalt(): void {
    stopRun();
    if (phase > 0) finishStep(pending!);
    if (s.halted !== 'running') return;
    // Runs in slices so the page stays responsive; no history is kept.
    history = [];
    historyLost = true;
    lastEntry = null;
    const slice = () => {
      const end = Math.min(limit, s.steps + 200_000);
      while (s.halted === 'running' && s.steps < end) step(s, false);
      if (s.halted === 'running' && s.steps >= limit) s.halted = 'limit';
      counter.textContent = fmt(T.steps, { n: s.steps.toLocaleString(t(bi('ru-RU', 'en-US'))) });
      if (s.halted === 'running') {
        timer = window.setTimeout(slice, 0) as unknown as number;
        return;
      }
      timer = null;
      const ran = fmt(T.sayRan, { n: s.steps.toLocaleString(t(bi('ru-RU', 'en-US'))) });
      caption = s.halted === 'limit' ? fmt(T.sayLimit, { n: s.steps }) : s.halted === 'halt' ? `${ran} ${t(T.haltedBy)}` : s.halted === 'input' ? `${ran} ${t(T.sayInput)}` : `${ran} ${t(T.illegalShort)}`;
      afterChange();
      render();
    };
    slice();
  }

  function doReset(): void {
    stopRun();
    s = createState(p, image, props.input ?? []);
    history = [];
    historyLost = false;
    pending = null;
    phase = 0;
    lastEntry = null;
    caption = fmt(p.fetch === 'pre' ? T.startPre : T.start, { pc: s.regs[c.pc] });
    render();
  }

  function editCell(a: number, anchor: HTMLElement): void {
    stopRun();
    const inp = h('input.mc-cell-input', { type: 'text', value: String(num(s.mem[a])), 'aria-label': `${t(T.addr)} ${a}` }) as HTMLInputElement;
    anchor.replaceWith(inp);
    inp.focus();
    inp.select();
    let done = false;
    const commit = (save: boolean) => {
      if (done) return;
      done = true;
      if (save) {
        const txt = inp.value.trim();
        let v = parseNumber(txt);
        if (v === null) {
          const r = assemble(p, txt);
          v = r.errors.length || !txt ? null : r.cells[0];
        }
        if (v === null) caption = fmt(T.badCell, { s: txt });
        else {
          if (phase > 0 && pending) {
            phase = 0;
            pending = null;
          }
          s.mem[a] = wrap(v, p.cellBits);
          image = [...s.mem];
          history = [];
          lastEntry = null;
          caption = fmt(T.edited, { addr: a, v: num(s.mem[a]) });
        }
      }
      render();
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') commit(true);
      if (e.key === 'Escape') commit(false);
    });
    inp.addEventListener('blur', () => commit(true));
  }

  function doAssemble(): void {
    source = asmArea.value;
    const r = assemble(p, source);
    asmMsg.replaceChildren();
    if (r.errors.length) {
      asmMsg.append(...r.errors.map((e: AsmError) => h('p.mc-err', {}, fmt(T.asmErr, { line: e.line, msg: t(e.msg) }))));
      return;
    }
    image = r.cells;
    asmMsg.append(h('p.mc-ok', {}, fmt(T.asmOk, { n: r.lineOf.filter((x) => x !== undefined).length })));
    doReset();
  }

  // ── checks, facts and goals ──
  function summaries(): TaskSummary[] {
    return report ? [{ id: report.id, pass: report.pass, passed: report.passed, total: report.total }] : [];
  }

  function doCheck(): void {
    if (!props.task) return;
    const program = edit === 'cells' ? image : asmBox ? asmArea.value : image;
    report = checkProgram(props.task, program, nextSeed('machine', `${ctx.lessonId ?? 'free'}/${props.id}/${props.task.id}`));
    reportBox.replaceChildren(
      h('p.mc-verdict', { class: report.pass ? 'ok' : 'fail' }, fmt(report.pass ? T.passed : T.failed, { p: report.passed, n: report.total })),
      ...report.errors.map((e) => h('p.mc-err', {}, fmt(T.asmErr, { line: e.line, msg: t(e.msg) }))),
      ...report.cases.filter((x) => !x.pass).slice(0, ctx.exam ? 1 : 3).map((x) =>
        h('div.mc-case', {},
          x.label ? h('p', {}, t(x.label)) : null,
          x.input ? h('p.muted', {}, fmt(T.caseIn, { v: x.input.join(', ') })) : null,
          x.mem ? h('p.muted', {}, fmt(T.caseMem, { v: Object.entries(x.mem).map(([k, v]) => `${k} = ${v}`).join(', ') })) : null,
          x.why ? h('p', {}, t(x.why)) : null)),
    );
    afterChange();
  }

  function goals(): MachineGoal[] {
    if (props.goals) return props.goals;
    if (props.task) return [{ id: props.task.id, label: bi('Проверка задания пройдена', 'The task check passes'), check: { when: `machine.passed has '${props.task.id}'` } }];
    return [];
  }

  function afterChange(): void {
    const facts = machineFacts(machineId, s, summaries(), { source });
    ctx.reportFacts?.({ [machineId]: facts });
    const gs = goals();
    for (const g of gs) if (evaluateCheck(g.check, facts).pass) passedGoals.add(g.id);
    goalsBox.replaceChildren();
    if (gs.length) {
      goalsBox.append(h('h4', {}, t(T.goals)), h('ul', {}, ...gs.map((g) => h('li', { class: passedGoals.has(g.id) ? 'done' : '' }, `${passedGoals.has(g.id) ? '✓' : '○'} ${t(g.label)}`))));
      if (gs.every((g) => passedGoals.has(g.id))) {
        goalsBox.append(h('p.mc-ok', {}, t(T.allDone)));
        ctx.complete();
      }
    } else if (s.halted === 'halt') ctx.complete();
  }

  doReset();
  afterChange();

  return {
    dispose() {
      stopRun();
      document.querySelectorAll('.mc-card').forEach((x) => x.remove());
    },
    describe() {
      const view = shown();
      return `${t(p.title)}. ${caption} PC = ${view.regs[c.pc]}${c.acc ? `, ${c.acc} = ${num(view.regs[c.acc], c.regBits[c.acc])}` : ''}.`;
    },
  };
}

