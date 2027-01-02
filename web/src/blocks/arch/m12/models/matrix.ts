// arch.m12.matrix — «Диодная матрица» (lesson arch.microcode-matrix). The
// control store of Krokha-8 drawn as Wilkes drew it: rows are
// microinstructions, columns are control signals, a dot at a crossing turns
// a signal on. Ten rows are shown: the fetch, LDA, ADD, OUT and HLT, which
// the program 7 + 5 uses. The cursor runs down the rows microstep by
// microstep, the active columns light up, and in the machine under the
// matrix the units of those columns light their wires to the bus. A tap on
// a crossing sets or clears a dot, and the logic engine runs the program
// again with the changed store (machine.ts); two dots in the group «write to
// the bus» in one row give the engine's bus conflict, drawn in red.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene, SceneApi } from '../../../deep/explainers/kit';
import { assemble, controlStore, has, NSIG, SIG, SIGNAL_INFO, type Signal, type SigGroup } from '../isa';
import { runMachine, type Engine12, type Micro } from '../machine';
import { MATRIX_META } from '../meta';
import { microCaption } from '../say';
import '../kinds';

export const MATRIX_ROWS = [0, 1, 2, 4, 5, 8, 9, 10, 56, 60];
export const MATRIX_PROGRAM = 'LDA 14; ADD 15; OUT; HLT; 14: .7; .5';
const ROW_NAME: Record<number, string> = { 0: 'fetch', 4: 'LDA', 8: 'ADD', 56: 'OUT', 60: 'HLT' };

/** The store of the model for a preset, or from the learner's dots (`mc`: the ten shown rows, in hex, joined by dots). */
export function matrixStore(p: Params): number[] {
  const rom = controlStore();
  const preset = String(p.preset ?? 'ready');
  if (preset === 'clash') rom[9] |= 1 << SIG.ao;
  if (preset === 'noend') rom[5] &= ~(1 << SIG.end);
  if (preset === 'custom' && typeof p.mc === 'string' && p.mc) p.mc.split('.').forEach((x, i) => { if (i < MATRIX_ROWS.length) rom[MATRIX_ROWS[i]] = parseInt(x, 16) || 0; });
  return rom;
}

const encode = (rom: number[]) => MATRIX_ROWS.map((r) => rom[r].toString(16)).join('.');

export interface MState { m: Micro; steps: Micro[]; rom: number[]; halted: boolean; out: number[] }

export function matrixRun(eng: Engine12, p: Params): MState[] {
  const rom = matrixStore(p);
  const run = runMachine(eng, rom, assemble(MATRIX_PROGRAM), 60);
  return run.steps.map((m) => ({ m, steps: run.steps, rom, halted: run.halted, out: run.final.out }));
}

const X0 = 96, CW = 24, Y0 = 44, RH = 22;
const GROUP_LABEL: Record<SigGroup, Bi> = { out: bi('пишут на шину', 'write the bus'), in: bi('читают с шины', 'read the bus'), alu: bi('АЛУ, PC, стоп', 'ALU, PC, halt'), seq: bi('переход', 'next row') };
const UNITS: { key: string; label: Bi; out?: Signal; in?: Signal[] }[] = [
  { key: 'u-pc', label: bi('PC', 'PC'), out: 'pco', in: ['pci', 'pcinc'] },
  { key: 'u-mar', label: bi('MAR', 'MAR'), in: ['mari'] },
  { key: 'u-ram', label: bi('ОЗУ', 'RAM'), out: 'ramo', in: ['rami'] },
  { key: 'u-ir', label: bi('IR', 'IR'), out: 'iro', in: ['iri'] },
  { key: 'u-a', label: bi('A', 'A'), out: 'ao', in: ['ai'] },
  { key: 'u-b', label: bi('B', 'B'), out: 'bo', in: ['bi'] },
  { key: 'u-alu', label: bi('Σ', 'Σ'), out: 'alo' },
  { key: 'u-out', label: bi('OUT', 'OUT'), in: ['outi'] },
];

export function matrixScene(eng: Engine12): Scene<MState> {
  const run = (p: Params): Frame<MState>[] => matrixRun(eng, p).map((s, i) => ({ id: `s${i}`, caption: microCaption(s.m), focus: `row-${s.m.row}`, state: s }));
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    dot: card(bi('Пересечение строки и столбца', 'A crossing of a row and a column'), bi('Точка в пересечении — диод у Уилкса — включает сигнал столбца, когда курсор стоит на этой строке. Нажмите на пересечение, чтобы поставить или снять точку, и движок прогонит программу заново.', 'A dot at a crossing, a diode in Wilkes’s matrix, turns on the signal of the column when the cursor is on this row. Tap a crossing to set or clear a dot, and the engine runs the program again.'), bi('Ваша правка памяти микропрограмм.', 'Your edit of the control store.')),
    col: card(bi('Столбец — управляющий сигнал', 'A column is a control signal'), bi('Каждый столбец — один провод, который открывает буфер на шину, разрешает запись в регистр, выбирает действие АЛУ или решает, какая строка будет следующей. Подсвечены столбцы, которые включены в текущей строке.', 'Each column is one wire that opens a buffer onto the bus, enables a register write, picks the action of the ALU or decides which row comes next. The columns on in the current row are lit.'), bi('Формат микрокоманды «Крохи-8», 21 сигнал.', 'The microinstruction format of Krokha-8, 21 signals.')),
    row: card(bi('Строка — микрокоманда', 'A row is a microinstruction'), bi('Одна строка задаёт набор сигналов на один такт. Строки 0–2 — выборка, общая для всех команд, дальше у каждой команды свои строки, начиная с четырёхкратного кода операции.', 'One row is the set of signals for one clock. Rows 0–2 are the fetch, shared by all instructions; after that each instruction has its own rows, starting at four times its operation code.'), bi('Память микропрограмм на 64 строки.', 'The control store of 64 rows.')),
    cursor: card(bi('Курсор микрокоманд', 'The microinstruction cursor'), bi('Регистр номера строки. На каждом фронте такта он переходит к следующей строке, к строке 0 по точке КОН или к строке команды по точке ДШ.', 'The register of the row number. On every clock edge it moves to the next row, to row 0 at an END dot, or to the row of the instruction at a DISP dot.'), bi('Шесть триггеров D.', 'Six D flip-flops.')),
    unit: card(bi('Блок машины', 'A unit of the machine'), bi('Когда в строке стоит точка его столбца «пишут на шину», блок выдаёт значение на шину и подсвечен оранжевым. Когда стоит точка в столбце «читают с шины», блок на фронте такта записывает байт с шины и подсвечен зелёным.', 'When the row has a dot in its column of “write the bus”, the unit puts its value on the bus and is lit orange. When the row has a dot in its column of “read the bus”, the unit stores the byte from the bus on the clock edge and is lit green.'), bi('«Кроха-8» из прошлого урока.', 'Krokha-8 of the previous lesson.')),
    bus: card(bi('Шина', 'The bus'), bi('Значение на шине в этом такте. Если на неё пишут два источника с разными значениями, движок отмечает конфликт на шине, и вместо числа стоит X.', 'The value on the bus in this clock. If two sources write it with different values, the engine reports a bus conflict, and X stands instead of a number.'), bi('Буферы с третьим состоянием.', 'Tri-state buffers.')),
    stub: card(bi('Провод к шине', 'A wire to the bus'), bi('Загорается вместе со столбцом, который его включает.', 'It lights up together with the column that turns it on.'), bi('Сигнал управления.', 'A control signal.')),
    mem: card(bi('Память', 'Memory'), bi('Программа 7 + 5: LDA 14, ADD 15, OUT, HLT, а в ячейках 14 и 15 лежат 7 и 5.', 'The program 7 + 5: LDA 14, ADD 15, OUT, HLT, with 7 and 5 in cells 14 and 15.'), bi('Шестнадцать байт ОЗУ.', 'Sixteen bytes of RAM.')),
    result: card(bi('Итог прогона', 'The result of the run'), bi('Что вывела программа и остановилась ли она. С верными точками она выводит 12.', 'What the program output and whether it stopped. With the right dots it outputs 12.'), bi('Движок логических схем.', 'The logic engine.')),
  };
  const setDots = (api: SceneApi, rom: number[]) => api.change({ kind: 'param', id: 'preset', value: 'custom' }, { mc: encode(rom) });
  return {
    ...MATRIX_META,
    knobs: [
      { id: 'preset', label: bi('Матрица', 'The matrix'), kind: 'choice', default: 'ready', options: [
        { id: 'ready', label: bi('верная', 'correct') },
        { id: 'clash', label: bi('лишняя точка A→ в строке 9', 'an extra A→ dot in row 9') },
        { id: 'noend', label: bi('нет точки КОН в строке 5', 'no END dot in row 5') },
        { id: 'custom', label: bi('ваши точки', 'your dots') },
      ] },
      { id: 'mc', label: bi('Точки', 'Dots'), kind: 'choice', default: '', hidden: true },
    ],
    asks: [{
      id: 'clash',
      prompt: bi('В строке 9 на шину уже пишет память. Вы добавили в эту строку точку A→. Что движок покажет на шине в этом такте?', 'In row 9 memory already writes the bus. You have added an A→ dot to this row. What will the engine show on the bus in this clock?'),
      options: [{ id: 'x', text: bi('Конфликт на шине и неизвестное значение X', 'A bus conflict and an unknown value X') }, { id: 'sum', text: bi('Сумму байта из памяти и A', 'The sum of the byte from memory and A') }, { id: 'first', text: bi('Байт из памяти, потому что его точка стоит левее', 'The byte from memory, because its dot is further left') }],
      trigger: (c) => c.kind === 'param' && c.id === 'preset' && c.value === 'clash',
      resolve: (f) => ((f as Frame<MState>[]).some((x) => x.state.m.row === 9 && x.state.m.conflict) ? 'x' : 'first'),
      why: bi('Память выдаёт 5, а A выдаёт 7, и оба буфера открыты на одни и те же провода. Где один тянет к единице, а другой к нулю, значение не определено, и в настоящей схеме через выходы течёт ток. Регистр B записал неизвестное значение, и сумма тоже стала неизвестной.', 'Memory puts out 5 and A puts out 7, and both buffers are open onto the same wires. Where one pulls to one and the other to zero, the value is undefined, and in a real circuit a current flows through the outputs. Register B stored an unknown value, and the sum became unknown too.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-preset',
    firstTouchLabel: bi('Поставьте лишнюю точку', 'Set an extra dot'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 456 }),
    run,
    tap(id, p, api, f) {
      const m = /^d-(\d+)-(\d+)$/.exec(id);
      if (!m || !api || !f) return null;
      const rom = [...matrixStore(p)];
      rom[Number(m[1])] ^= 1 << Number(m[2]);
      setDots(api, rom);
      return true;
    },
    objects(f) {
      const { m, rom, halted, out: printed } = f.state;
      const o: Obj[] = [];
      let x = X0;
      for (const g of ['out', 'in', 'alu', 'seq'] as SigGroup[]) {
        const n = SIGNAL_INFO.filter((s) => s.group === g).length;
        o.push({ key: `g-${g}`, kind: 'text', x, y: 0, w: n * CW, label: t(GROUP_LABEL[g]), props: { size: 'small', anchor: 'middle' }, state: 'muted', card: 'col' });
        x += n * CW;
      }
      SIGNAL_INFO.forEach((s, i) => o.push({ key: `h-${s.id}`, kind: 'text', x: X0 + i * CW - 8, y: i % 2 ? 28 : 15, w: CW + 16, label: t(s.head), props: { size: 'small', anchor: 'middle', mono: true }, state: has(m.ctl, s.id) ? 'ok' : 'muted', card: 'col' }));
      const shown = MATRIX_ROWS.includes(m.row) ? MATRIX_ROWS : [...MATRIX_ROWS, m.row];
      shown.forEach((r, k) => {
        const y = Y0 + k * RH;
        const name = r < 3 ? (r === 0 ? t(bi('0 выборка', '0 fetch')) : String(r)) : ROW_NAME[r] ? `${r} ${ROW_NAME[r]}` : String(r);
        o.push({ key: `row-${r}`, kind: 'text', x: 4, y: y + 3, w: 88, label: `${r === m.row ? '▶ ' : ''}${name}`, props: { size: 'small', mono: true }, state: r === m.row ? 'ok' : undefined, card: 'row' });
        for (let s = 0; s < NSIG; s++) {
          const on = ((rom[r] >>> s) & 1) === 1;
          const xcf = !!m.conflict && r === m.row && SIGNAL_INFO[s].group === 'out';
          o.push({ key: `d-${MATRIX_ROWS.includes(r) ? r : 'x'}-${s}`, kind: 'm12-dot', x: X0 + s * CW + 1, y, w: CW - 2, h: RH - 2, state: on ? 'on' : 'off', props: { cur: r === m.row, x: xcf }, card: 'dot' });
        }
      });
      const cy = Y0 + shown.indexOf(m.row) * RH - 1;
      o.push({ key: 'cursor', kind: 'm12-rowbar', x: X0 - 2, y: cy, w: NSIG * CW + 4, h: RH, card: 'cursor' });
      // The machine under the matrix.
      const UY = 292, BUSY = 350;
      UNITS.forEach((u, i) => {
        const ux = 8 + i * 78;
        const writes = !!u.out && has(m.ctl, u.out);
        const reads = (u.in ?? []).some((s) => has(m.ctl, s));
        const xx = writes && !!m.conflict;
        const val = u.key === 'u-pc' ? m.regs.pc : u.key === 'u-mar' ? m.regs.mar : u.key === 'u-ram' ? m.mem[m.regs.mar] : u.key === 'u-ir' ? m.regs.ir : u.key === 'u-a' ? m.regs.a : u.key === 'u-b' ? m.regs.b : u.key === 'u-out' ? m.regs.out : (has(m.ctl, 'sub') ? (m.regs.a - m.regs.b) & 255 : (m.regs.a + m.regs.b) & 255);
        o.push({ key: u.key, kind: 'm12-unit', x: ux, y: UY, w: 70, h: 46, label: t(u.label), sub: String(val), state: xx ? 'x' : writes ? 'w' : reads ? 'r' : undefined, card: 'unit' });
        o.push({ key: `${u.key}-s`, kind: 'm12-stub', props: { pa: [ux + 35, UY + 46], pb: [ux + 35, BUSY + 34] }, state: xx ? 'x' : writes ? 'w' : reads ? 'r' : undefined, card: 'stub' });
      });
      o.push({ key: 'bus', kind: 'm12-bus', x: 4, y: BUSY, w: 628, h: 40, label: m.conflict ? 'X' : m.bus === null ? 'Z' : String(m.bus), sub: t(bi('шина', 'bus')), state: m.conflict ? 'x' : undefined, card: 'bus' });
      o.push({ key: 'mem', kind: 'm12-mem', x: 8, y: 404, w: 400, h: 30, props: { mem: m.mem, mar: m.regs.mar, role: has(m.ctl, 'ramo') ? 'w' : has(m.ctl, 'rami') ? 'r' : '' }, card: 'mem' });
      const clashed = f.state.steps.some((x) => x.conflict);
      const res = clashed ? bi('конфликт на шине: вывод неизвестен', 'a bus conflict: the output is unknown') : halted ? fmt(bi('вывод: {o}', 'output: {o}'), { o: printed.join(', ') || '—' }) : bi('программа не остановилась', 'the program did not stop');
      o.push({ key: 'result', kind: 'text', x: 420, y: 412, w: 210, label: t(res), props: { size: 'small' }, state: !clashed && halted && printed[0] === 12 ? 'ok' : 'err', card: 'result' });
      return o;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const s = next[0].state;
      const clash = next.find((x) => x.state.m.conflict);
      if (clash) return fmt(bi('Движок прогнал программу с новой матрицей: на микрошаге {k} в строке {r} на шину пишут два источника, и движок отметил конфликт.', 'The engine has run the program with the new matrix: at microstep {k}, in row {r}, two sources write the bus, and the engine reports a conflict.'), { k: clash.state.m.k + 1, r: clash.state.m.row });
      if (!s.halted) return bi('Движок прогнал программу с новой матрицей: она не дошла до HLT, потому что курсор ушёл в строки другой команды.', 'The engine has run the program with the new matrix: it did not reach HLT, because the cursor ran into the rows of another instruction.');
      return fmt(bi('Движок прогнал программу с новой матрицей: {n} тактов, вывод {o}.', 'The engine has run the program with the new matrix: {n} clocks, output {o}.'), { n: s.steps.length, o: s.out.join(', ') || '—' });
    },
    jump(c, frames) {
      if (c.kind !== 'param') return undefined;
      const k = frames.findIndex((f) => f.state.m.conflict);
      return k >= 0 ? k : 0;
    },
    done: bi('Выберите матрицу без точки КОН в строке 5 и посмотрите, куда уходит курсор после LDA. Потом снимите точку →C в строке 10: вывод не изменится, но флаг C перестанет обновляться.', 'Choose the matrix without the END dot in row 5 and see where the cursor goes after LDA. Then clear the →C dot in row 10: the output does not change, but flag C stops being updated.'),
  };
}
