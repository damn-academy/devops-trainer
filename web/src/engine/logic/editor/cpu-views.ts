// The processor tab of the editor (module 11), loaded on first use. On a
// wide screen it runs one test program of the spec on the learner's
// processor and on the rvlab reference side by side (the worker's
// `cosim-trace`): for every completed instruction it shows the address, the
// instruction in text and in bits with the fields that go to the register
// file, the immediate generator and the control unit, the register write and
// the memory write of both machines, and it stops at the first difference
// with the sentence of the check. On a phone the same tab holds the phone
// task of a processor task: predicting the control signals of instructions
// (`signals`), stepping the reference processor through a program and
// predicting the next address at every jump (`trace`), or one question with
// options, such as which source a multiplexer should take (`choice`).
//
// The file does not import the rvlab engine: the worker assembles and runs
// the programs and returns rows of plain data.

import { clear, h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { ChipSpec } from '../spec';
import type { CircuitFile } from '../types';
import type { Engine } from './client';
import type { Panel } from './views';
import './cpu-views.css';

export interface SignalsTask {
  columns: { id: string; label: Bi; options: { v: number; label: Bi }[] }[];
  /** `want` null: the instruction does not use the signal, any value is accepted. */
  rows: { text: string; word: number; want: Record<string, number | null> }[];
}

export interface ChoiceTask {
  prompt: Bi;
  options: { id: string; text: Bi; correct?: boolean; why: Bi }[];
}

export interface CpuOpts {
  engine: Engine;
  spec: ChipSpec;
  file(): CircuitFile;
  narrow: boolean;
  phoneTask?: string;
  phoneSignals?: SignalsTask;
  phoneTrace?: { program: string };
  phoneChoice?: ChoiceTask;
  onFilled(text: Bi): void;
}

interface Step { cycle: number; pc: number; insn: number; text: string; rd: number; value: number; mem: { addr: number; value: number; size: number } | null }
interface Row { got: Step; want: Step }

const T = {
  program: bi('Программа', 'Program'),
  run: bi('Запустить рядом с эталоном', 'Run next to the reference'),
  running: bi('Идёт сверка…', 'Comparing…'),
  mine: bi('Ваш процессор', 'Your processor'),
  ref: bi('Эталон rvlab', 'The rvlab reference'),
  pc: bi('Адрес команды', 'Instruction address'),
  reg: bi('Запись в регистр', 'Register write'),
  mem: bi('Запись в память', 'Memory write'),
  none: bi('нет', 'none'),
  back: bi('Команда назад', 'Previous instruction'),
  fwd: bi('Команда вперёд', 'Next instruction'),
  of: bi('Команда {k} из {n}, такт {c}', 'Instruction {k} of {n}, clock {c}'),
  same: bi('Обе машины сделали одно и то же.', 'Both machines did the same thing.'),
  diff: bi('Здесь машины разошлись.', 'Here the machines differ.'),
  allOk: bi('Процессор выполнил всю программу так же, как эталон: {n} команд за {c} тактов.', 'The processor ran the whole program exactly like the reference: {n} instructions in {c} clock periods.'),
  intro: bi('Выберите программу и запустите её на своём процессоре и на эталоне одновременно. После каждой команды видно, что сделала каждая машина.', 'Choose a program and run it on your processor and on the reference at the same time. After every instruction you see what each machine did.'),
  toRf: bi('в регистровый файл', 'to the register file'),
  toImm: bi('в генератор констант', 'to the immediate generator'),
  toCtrl: bi('в блок управления', 'to the control unit'),
  check: bi('Проверить', 'Check'),
  signalsIntro: bi('Выберите для каждой команды значения сигналов управления, которые должен выдать блок управления. Серым помечены сигналы, которые команде не нужны: для них подходит любое значение.', 'For every instruction choose the values of the control signals the control unit must give out. Signals the instruction does not use are grey: any value fits them.'),
  signalsBad: bi('Неверных или незаполненных ячеек: {n}. Они подсвечены; посмотрите, что делает команда, и поправьте их.', 'Wrong or empty cells: {n}. They are highlighted; look at what the instruction does and fix them.'),
  signalsOk: bi('Все сигналы выбраны верно.', 'Every signal is chosen correctly.'),
  traceIntro: bi('Эталонный процессор идёт по программе по одной команде. Перед каждым переходом ответьте, по какому адресу окажется следующая команда.', 'The reference processor walks the program one instruction at a time. Before every jump, answer at which address the next instruction will be.'),
  step: bi('Выполнить команду', 'Execute the instruction'),
  where: bi('Куда перейдёт процессор после `{i}`?', 'Where will the processor go after `{i}`?'),
  next4: bi('на следующую команду, {a}', 'to the next instruction, {a}'),
  jump: bi('по адресу перехода, {a}', 'to the jump target, {a}'),
  right: bi('Верно.', 'Right.'),
  wrongJ: bi('Не так: посмотрите ещё раз на значения регистров и условие команды.', 'Not quite: look again at the register values and the condition of the instruction.'),
  traceOk: bi('Вы прошли программу до ebreak и верно предсказали все переходы.', 'You walked the program to ebreak and predicted every jump correctly.'),
  regs: bi('Регистры, которые уже записаны', 'Registers written so far'),
  choiceOk: bi('Верно.', 'Right.'),
};

const hex = (x: number) => `0x${(x >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
const sizeName = (n: number) => (n === 4 ? bi('слово', 'word') : n === 2 ? bi('полуслово', 'halfword') : bi('байт', 'byte'));
const memText = (m: Step['mem']) => (m ? `${t(sizeName(m.size))} ${hex(m.value & (m.size === 4 ? 0xffffffff : 2 ** (8 * m.size) - 1))} → ${hex(m.addr)}` : t(T.none));
const regText = (s: Step) => (s.rd ? `x${s.rd} ← ${hex(s.value)}` : t(T.none));

/** The fields of an instruction word, high bits first, with where each goes. */
export function fields(insn: number): { name: string; bits: string; to: 'rf' | 'imm' | 'ctrl' | 'imm+ctrl' }[] {
  const b = (insn >>> 0).toString(2).padStart(32, '0');
  const seg = (hi: number, lo: number) => b.slice(31 - hi, 32 - lo);
  const op = insn & 0x7f;
  const R = [{ name: 'funct7', bits: seg(31, 25), to: 'ctrl' as const }, { name: 'rs2', bits: seg(24, 20), to: 'rf' as const }, { name: 'rs1', bits: seg(19, 15), to: 'rf' as const }, { name: 'funct3', bits: seg(14, 12), to: 'ctrl' as const }, { name: 'rd', bits: seg(11, 7), to: 'rf' as const }, { name: 'opcode', bits: seg(6, 0), to: 'ctrl' as const }];
  switch (op) {
    case 0x33: return R;
    case 0x13: case 0x03: case 0x67: return [{ name: 'imm[11:0]', bits: seg(31, 20), to: op === 0x13 && ((insn >>> 12) & 7) === 5 ? 'imm+ctrl' : 'imm' }, R[2], R[3], R[4], R[5]];
    case 0x23: return [{ name: 'imm[11:5]', bits: seg(31, 25), to: 'imm' }, R[1], R[2], R[3], { name: 'imm[4:0]', bits: seg(11, 7), to: 'imm' }, R[5]];
    case 0x63: return [{ name: 'imm[12|10:5]', bits: seg(31, 25), to: 'imm' }, R[1], R[2], R[3], { name: 'imm[4:1|11]', bits: seg(11, 7), to: 'imm' }, R[5]];
    case 0x37: case 0x17: return [{ name: 'imm[31:12]', bits: seg(31, 12), to: 'imm' }, R[4], R[5]];
    case 0x6f: return [{ name: 'imm[20|10:1|11|19:12]', bits: seg(31, 12), to: 'imm' }, R[4], R[5]];
    default: return [{ name: 'word', bits: b, to: 'ctrl' }];
  }
}

function fieldsView(insn: number): HTMLElement {
  const to = { rf: T.toRf, imm: T.toImm, ctrl: T.toCtrl, 'imm+ctrl': bi('в генератор констант и блок управления', 'to the immediate generator and the control unit') };
  return h('div.le-fields', {}, ...fields(insn).map((f) => h(`span.le-field-b.to-${f.to.replace('+', '-')}`, { title: t(to[f.to]) }, h('b', {}, f.name), h('code', {}, f.bits), h('small', {}, t(to[f.to])))));
}

export function mountCpu(el: HTMLElement, o: CpuOpts): Panel {
  let gone = false;
  const phone = o.narrow && (o.phoneTask === 'signals' || o.phoneTask === 'trace' || o.phoneTask === 'choice');
  if (phone && o.phoneTask === 'signals' && o.phoneSignals) return signals(el, o.phoneSignals, o.onFilled);
  if (phone && o.phoneTask === 'choice' && o.phoneChoice) return choice(el, o.phoneChoice, o.onFilled);
  if (phone && o.phoneTask === 'trace') return trace(el, o);

  const programs = o.spec.cosim?.programs ?? [];
  let program = programs[0]?.id ?? '';
  let rows: Row[] = [];
  let k = 0;
  let message: Bi | null = null;
  let summary: { retired: number; cycles: number; pass: boolean } | null = null;
  let busy = false;

  const render = () => {
    if (gone) return;
    clear(el);
    el.append(h('p.small', {}, t(T.intro)));
    const sel = h('select', { 'aria-label': t(T.program) }, ...programs.map((p) => h('option', { value: p.id, selected: p.id === program }, t(p.name)))) as HTMLSelectElement;
    sel.addEventListener('change', () => { program = sel.value; rows = []; message = null; summary = null; render(); });
    el.append(h('label.le-field', {}, t(T.program), ' ', sel), h('button.btn.primary.le-cpu-run', { type: 'button', disabled: busy, onclick: () => void run() }, t(busy ? T.running : T.run)));
    if (!rows.length) { if (message) el.append(h('p.le-result.bad', { role: 'status' }, t(message))); return; }
    const r = rows[Math.min(k, rows.length - 1)];
    const differs = r.got.pc !== r.want.pc || r.got.rd !== r.want.rd || r.got.value !== r.want.value || memText(r.got.mem) !== memText(r.want.mem);
    el.append(
      h('div.le-cpu-nav', {},
        h('button.btn.ghost', { type: 'button', disabled: k === 0, onclick: () => { k--; render(); } }, t(T.back)),
        h('span.small', { 'aria-live': 'polite' }, t(fmt(T.of, { k: k + 1, n: rows.length, c: r.want.cycle }))),
        h('button.btn.ghost', { type: 'button', disabled: k >= rows.length - 1, onclick: () => { k++; render(); } }, t(T.fwd))),
      h('p.le-cpu-insn', {}, h('code', {}, `${hex(r.want.pc)}  ${r.want.text}`)),
      fieldsView(r.want.insn),
      h('table.le-table.le-cpu-table', {},
        h('tr', {}, h('th', {}, ''), h('th', {}, t(T.mine)), h('th', {}, t(T.ref))),
        ...([[T.pc, hex(r.got.pc), hex(r.want.pc)], [T.reg, regText(r.got), regText(r.want)], [T.mem, memText(r.got.mem), memText(r.want.mem)]] as [Bi, string, string][]).map(([label, a, b]) =>
          h('tr', {}, h('th', {}, t(label)), h(`td${a !== b ? '.bad' : ''}`, {}, a), h('td', {}, b)))),
      h(`p.small${differs ? '.le-result.bad' : ''}`, {}, t(differs ? T.diff : T.same)),
    );
    const list = h('ol.le-cpu-list', { start: 1 }, ...rows.map((x, i) => {
      const bad = x.got.pc !== x.want.pc || x.got.rd !== x.want.rd || x.got.value !== x.want.value || memText(x.got.mem) !== memText(x.want.mem);
      return h(`li${i === k ? '.cur' : ''}${bad ? '.bad' : ''}`, {}, h('button.le-cpu-row', { type: 'button', onclick: () => { k = i; render(); } }, `${hex(x.want.pc)} ${x.want.text}`));
    }));
    el.append(h('div.le-cpu-scroll', {}, list));
    if (message) el.append(h('p.le-result.bad', { role: 'status' }, t(message)));
    else if (summary?.pass) el.append(h('p.le-result.ok', { role: 'status' }, t(fmt(T.allOk, { n: summary.retired, c: summary.cycles }))));
  };

  async function run() {
    busy = true;
    render();
    try {
      const r = await o.engine.call<{ rows: Row[]; result: { pass: boolean; retired: number; cycles: number }; message?: Bi }>({ type: 'cosim-trace', file: o.file(), chip: o.file().main, spec: o.spec.id, program, n: 400 });
      rows = r.rows;
      message = r.message ?? null;
      summary = r.result;
      k = message ? Math.max(0, rows.length - 1) : 0;
    } catch (e) {
      rows = [];
      message = (e as { info?: { message?: Bi } }).info?.message ?? bi('Процессор не удалось запустить.', 'The processor could not be run.');
    }
    busy = false;
    render();
  }

  render();
  return { id: 'cpu', dispose() { gone = true; } };
}

function signals(el: HTMLElement, task: SignalsTask, onFilled: (b: Bi) => void): Panel {
  const chosen: Record<string, number>[] = task.rows.map(() => ({}));
  let bad = new Set<string>();
  let done = false;
  let note: Bi | null = null;
  const render = () => {
    clear(el);
    el.append(h('p.small', {}, t(T.signalsIntro)));
    task.rows.forEach((row, i) => {
      const card = h('fieldset.le-sig-card', {}, h('legend', {}, h('code', {}, row.text)), fieldsView(row.word));
      for (const c of task.columns) {
        const dc = row.want[c.id] === null;
        const key = `${i}:${c.id}`;
        const s = h('select', { 'aria-label': `${row.text}: ${t(c.label)}`, disabled: done }, h('option', { value: '' }, '?'), ...c.options.map((op) => h('option', { value: String(op.v), selected: chosen[i][c.id] === op.v }, t(op.label)))) as HTMLSelectElement;
        s.addEventListener('change', () => { if (s.value === '') delete chosen[i][c.id]; else chosen[i][c.id] = Number(s.value); bad.delete(key); });
        card.append(h(`label.le-sig${dc ? '.dc' : ''}${bad.has(key) ? '.bad' : ''}`, {}, h('span', {}, t(c.label)), s));
      }
      el.append(card);
    });
    el.append(h('button.btn.primary', { type: 'button', disabled: done, onclick: check }, t(T.check)));
    if (note) el.append(h(`p.le-result${done ? '.ok' : '.bad'}`, { role: 'status' }, t(note)));
  };
  const check = () => {
    bad = new Set();
    task.rows.forEach((row, i) => { for (const c of task.columns) { const w = row.want[c.id]; if (w !== null && chosen[i][c.id] !== w) bad.add(`${i}:${c.id}`); } });
    if (bad.size) note = fmt(T.signalsBad, { n: bad.size });
    else { done = true; note = T.signalsOk; onFilled(T.signalsOk); }
    render();
  };
  render();
  return { id: 'cpu', dispose() { /* nothing to stop */ } };
}

function choice(el: HTMLElement, task: ChoiceTask, onFilled: (b: Bi) => void): Panel {
  let picked: string | null = null;
  const render = () => {
    clear(el);
    el.append(h('p', {}, t(task.prompt)));
    const opts = h('div.le-choice', { role: 'group' });
    for (const op of task.options) {
      opts.append(h(`button.btn${picked === op.id ? (op.correct ? '.ok' : '.bad') : ''}`, { type: 'button', 'aria-pressed': String(picked === op.id), onclick: () => { picked = op.id; if (op.correct) onFilled(T.choiceOk); render(); } }, t(op.text)));
    }
    el.append(opts);
    const op = task.options.find((x) => x.id === picked);
    if (op) el.append(h(`p.le-result${op.correct ? '.ok' : '.bad'}`, { role: 'status' }, t(op.why)));
  };
  render();
  return { id: 'cpu', dispose() { /* nothing to stop */ } };
}

function trace(el: HTMLElement, o: CpuOpts): Panel {
  let gone = false;
  let steps: Step[] = [];
  let k = 0;
  let asked: 'none' | 'wrong' | 'right' = 'none';
  let done = false;
  const regs = new Map<number, number>();
  const isJump = (s: Step) => [0x63, 0x6f, 0x67].includes(s.insn & 0x7f);
  const render = () => {
    if (gone) return;
    clear(el);
    el.append(h('p.small', {}, t(T.traceIntro)));
    if (!steps.length) { el.append(h('p.muted.small', {}, t(T.running))); return; }
    const cur = steps[Math.min(k, steps.length - 1)];
    if (!done) {
      el.append(h('p.le-cpu-insn', {}, h('code', {}, `${hex(cur.pc)}  ${cur.text}`)), fieldsView(cur.insn));
      const next = steps[k + 1];
      if (isJump(cur) && asked !== 'right' && next) {
        const seq = (cur.pc + 4) >>> 0;
        const target = next.pc === seq ? jumpTarget(cur) : next.pc;
        el.append(h('p', {}, t(fmt(T.where, { i: cur.text }))));
        const pick = (a: number) => { asked = a === next.pc ? 'right' : 'wrong'; render(); };
        el.append(h('div.le-choice', {},
          h('button.btn', { type: 'button', onclick: () => pick(seq) }, t(fmt(T.next4, { a: hex(seq) }))),
          h('button.btn', { type: 'button', onclick: () => pick(target) }, t(fmt(T.jump, { a: hex(target) })))));
        if (asked === 'wrong') el.append(h('p.le-result.bad', { role: 'status' }, t(T.wrongJ)));
      } else {
        if (asked === 'right') el.append(h('p.le-result.ok', { role: 'status' }, t(T.right)));
        el.append(h('button.btn.primary', { type: 'button', onclick: () => {
          if (cur.rd) regs.set(cur.rd, cur.value);
          asked = 'none';
          if (k >= steps.length - 1) { done = true; o.onFilled(T.traceOk); } else k++;
          render();
        } }, t(T.step)));
      }
    } else el.append(h('p.le-result.ok', { role: 'status' }, t(T.traceOk)));
    if (regs.size) el.append(h('p.small', {}, t(T.regs), ': ', h('code', {}, [...regs].sort((a, b) => a[0] - b[0]).map(([r, v]) => `x${r} = ${v | 0}`).join(', '))));
  };
  const spec = o.spec.id;
  const program = o.phoneTrace?.program ?? o.spec.cosim?.programs[0]?.id ?? '';
  void o.engine.call<Step[]>({ type: 'ref-trace', spec, program }).then((s) => { steps = s; render(); }).catch(() => render());
  render();
  return { id: 'cpu', dispose() { gone = true; } };
}

/** The target of a jump that was not taken in the trace, from the fields of the instruction. */
function jumpTarget(s: Step): number {
  const w = s.insn;
  const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);
  if ((w & 0x7f) === 0x63) return (s.pc + sx((((w >>> 31) & 1) << 12) | (((w >>> 7) & 1) << 11) | (((w >>> 25) & 63) << 5) | (((w >>> 8) & 15) << 1), 13)) >>> 0;
  if ((w & 0x7f) === 0x6f) return (s.pc + sx((((w >>> 31) & 1) << 20) | (((w >>> 12) & 255) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 1023) << 1), 21)) >>> 0;
  return (s.pc + 8) >>> 0;
}
