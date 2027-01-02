// arch.m10.stored — «Машина с хранимой программой» (lesson arch.stored-program).
// Twelve memory cells of four bytes hold a program and its numbers side by
// side, and every cell shows its word both ways: as a number and as the
// instruction the processor would read in it. The counter pc points at the
// cell to fetch; the word flies to the processor, which carries it out, and a
// result flies back into memory. The action «Записать команду в ячейку 16»
// turns the two empty commands at 8 and 12 into a load and a store that copy
// the word of cell 44 over the instruction in cell 16: the program rewrites
// itself, and the same add becomes a sub. Every frame comes from the rvlab
// machine (RAM at address 0) stepping the assembled program.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { hex8, REG, type RvEngine } from '../rv';
import '../kinds';

/** The program; with `patch` the two empty commands copy cell 44 over the instruction in cell 16. */
export function storedSource(patch: boolean): string {
  return [
    '    lw   a0, 32(zero)',
    '    lw   a1, 36(zero)',
    patch ? '    lw   t0, 44(zero)' : '    nop',
    patch ? '    sw   t0, 16(zero)' : '    nop',
    '    add  a2, a0, a1',
    '    sw   a2, 40(zero)',
    '    ebreak',
    '    nop',
    '    .word 7',
    '    .word 5',
    '    .word 0',
    '    .word 0x40b50633',
  ].join('\n');
}

const CELLS = 12;
/** The word of cell 44, the code of sub a2, a0, a1, read as a number. */
const WORD44 = 0x40b50633;
const SHOWN = [10, 11, 12, 5] as const; // a0, a1, a2, t0

export interface SState {
  /** Memory words after this frame. */
  mem: number[];
  regs: number[];
  pc: number;
  /** `fetch`: the word is on its way to the processor; `exec`: it has been carried out. */
  phase: 'start' | 'fetch' | 'exec' | 'end';
  /** The cell fetched, the cell read as data, the cell written. */
  at: number;
  read: number;
  wrote: number;
  insn: string;
  /** Memory transfers so far: every fetch and every load or store. */
  bus: number;
  patch: boolean;
}

export const STORED_META = {
  id: 'arch.m10.stored',
  title: bi('Машина с хранимой программой', 'The stored-program machine'),
  summary: bi(
    'Двенадцать ячеек памяти по четыре байта. В одних лежит программа, в других числа, и каждая ячейка показывает своё слово двумя способами: как число и как команду. Под памятью процессор со счётчиком команд pc и четырьмя регистрами.',
    'Twelve memory cells of four bytes. Some hold the program, others hold numbers, and every cell shows its word two ways: as a number and as an instruction. Under the memory is the processor with the program counter pc and four registers.',
  ),
};

export function storedRun(rv: RvEngine, patch: boolean): Frame<SState>[] {
  const asm = rv.assemble(storedSource(patch), { textBase: 0 });
  if (!asm.ok) throw new Error(`stored model: ${asm.errors.map((e) => e.msg.en).join('; ')}`);
  const m = new rv.Machine({ ramBase: 0, ramSize: 4096 });
  rv.loadProgram(m, asm);
  const memOf = () => Array.from({ length: CELLS }, (_, i) => m.peek(i * 4) ?? 0);
  const regsOf = () => Array.from(m.harts[0].x);
  const frames: Frame<SState>[] = [];
  let bus = 0;
  const base = { read: -1, wrote: -1, insn: '', patch };
  frames.push({
    id: 'start', focus: 'pc',
    caption: patch
      ? bi('Программа та же, но на месте двух пустых команд теперь загрузка и запись: они скопируют слово из ячейки 44 в ячейку 16, где лежит команда сложения. Счётчик pc стоит на нуле.', 'The program is the same, but the two empty commands are now a load and a store: they will copy the word of cell 44 into cell 16, where the add instruction lies. The counter pc is at zero.')
      : bi('В ячейках 0–28 лежит программа, в ячейках 32–44 лежат числа. Процессор различает их только по тому, куда указывает счётчик команд pc: сейчас он указывает на ячейку 0.', 'Cells 0–28 hold the program, cells 32–44 hold numbers. The processor tells them apart only by where the program counter pc points: now it points at cell 0.'),
    state: { ...base, mem: memOf(), regs: regsOf(), pc: 0, phase: 'start', at: 0, bus },
  });
  for (let guard = 0; guard < 20 && !m.halted; guard++) {
    const pc = m.harts[0].pc >>> 0;
    const word = m.peek(pc) ?? 0;
    const insn = rv.disasm(word, pc) ?? '?';
    bus++;
    const before = memOf();
    frames.push({
      id: `f${pc}`, focus: 'bus',
      caption: fmt(bi('При выборке процессор читает слово из ячейки {a}, на которую указывает pc, и понимает его как команду {i}. Это обращение к памяти номер {n}.', 'Fetch: the processor reads the word of cell {a}, where pc points, and takes it as the instruction {i}. This is memory transfer number {n}.'), { a: pc, i: insn, n: bus }),
      state: { ...base, mem: before, regs: regsOf(), pc, phase: 'fetch', at: pc / 4, insn, bus },
    });
    const r = m.step();
    if (!r) break;
    const read = r.reads.length ? r.reads[0].addr / 4 : -1;
    const wrote = r.writes.length ? r.writes[0].addr / 4 : -1;
    bus += r.reads.length + r.writes.length;
    let cap: Bi;
    if (r.trap || m.halted) cap = bi('Команда ebreak останавливает машину. Программа закончилась, и результат лежит в ячейке 40.', 'The instruction ebreak stops the machine. The program is over, and the result lies in cell 40.');
    else if (insn === 'nop') cap = bi('Пустая команда nop ничего не меняет, только счётчик pc переходит к следующей ячейке.', 'The empty command nop changes nothing; only the counter pc moves to the next cell.');
    else if (wrote >= 0 && wrote < 7) cap = fmt(bi('Команда записи отправила слово из регистра t0 в ячейку {c}, где лежала команда add, и теперь там лежит sub. Память не отличает команду от числа, поэтому программа только что переписала сама себя.', 'Store: the word from register t0 went into cell {c}. The add instruction lay there; now sub lies there. Memory does not tell an instruction from a number, so the program has just rewritten itself.'), { c: wrote * 4 });
    else if (wrote >= 0) cap = fmt(bi('Команда записи отправила результат {v} из регистра a2 обратно в память, в ячейку {c}, и это ещё одно обращение к памяти.', 'Store: the result {v} from register a2 went back to memory, into cell {c}. This is one more memory transfer.'), { v: r.writes[0].value | 0, c: wrote * 4 });
    else if (read >= 0) cap = fmt(bi('Команда загрузки прочитала ячейку {c} уже как число и положила {v} в регистр {r}. Та же шина памяти понадобилась второй раз за одну команду.', 'Load: the instruction read cell {c}, this time as a number, and put {v} into register {r}. The same memory bus was needed a second time for one instruction.'), { c: read * 4, v: r.rdValue | 0, r: REG[r.rd] });
    else cap = fmt(bi('На исполнении команда {i} записала в регистр {r} число {v}, а счётчик pc перешёл к следующей ячейке.', 'Execute: the instruction {i} wrote {v} into register {r}. The counter pc moved to the next cell.'), { i: insn, r: REG[r.rd], v: r.rdValue | 0 });
    frames.push({
      id: `x${pc}`, focus: wrote >= 0 ? `cell-${wrote}` : read >= 0 ? `cell-${read}` : 'cpu',
      caption: cap,
      state: { ...base, mem: memOf(), regs: regsOf(), pc: m.halted ? pc : m.harts[0].pc >>> 0, phase: m.halted ? 'end' : 'exec', at: pc / 4, read, wrote, insn, bus },
    });
  }
  return frames;
}

export function storedScene(rv: RvEngine): Scene<SState> {
  const cache = new Map<boolean, Frame<SState>[]>();
  const run = (p: Params) => {
    const patch = p.patch === true;
    if (!cache.has(patch)) cache.set(patch, storedRun(rv, patch));
    return cache.get(patch)!;
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    cell: card(bi('Ячейка памяти', 'A memory cell'), bi('Четыре байта с адресом над ними. Верхняя строка показывает слово в шестнадцатеричной записи, средняя показывает команду, которой это слово было бы для процессора, нижняя показывает то же слово как число. Какой из смыслов верен, решает только то, как слово используют.', 'Four bytes with the address above them. The top line shows the word in hex, the middle line the instruction this word would be for the processor, the bottom line the same word as a number. Which meaning is right depends only on how the word is used.'), bi('Программу и числа положил в память загрузчик курса.', 'The course loader put the program and the numbers into memory.')),
    pc: card(bi('Счётчик команд pc', 'The program counter pc'), bi('Регистр с адресом следующей команды. После каждой команды он увеличивается на 4, потому что команда занимает четыре байта.', 'A register with the address of the next instruction. After every instruction it grows by 4, because an instruction takes four bytes.'), bi('Процессор.', 'The processor.')),
    cpu: card(bi('Процессор', 'The processor'), bi('Повторяет один цикл: прочитать слово по адресу из pc, понять его как команду, выполнить и перейти к следующей.', 'It repeats one cycle: read the word at the address in pc, take it as an instruction, carry it out and move on to the next.'), bi('Движок rvlab исполняет настоящий машинный код RISC-V.', 'The rvlab engine runs real RISC-V machine code.')),
    reg: card(bi('Регистры', 'Registers'), bi('Несколько ячеек внутри процессора. Команды складывают числа в регистрах, а с памятью обмениваются только загрузкой и записью.', 'A few cells inside the processor. Instructions add numbers in registers and exchange them with memory only by loads and stores.'), bi('Процессор.', 'The processor.')),
    bus: card(bi('Шина памяти', 'The memory bus'), bi('Единственный путь между памятью и процессором. По нему идут и команды, и числа, поэтому каждая выборка и каждая загрузка или запись ждут своей очереди. Счётчик справа считает все обращения.', 'The only path between memory and the processor. Both instructions and numbers travel along it, so every fetch and every load or store waits its turn. The counter on the right counts every transfer.'), bi('Устройство машины фон Неймана.', 'The design of the von Neumann machine.')),
    word: card(bi('Слово в пути', 'A word on its way'), bi('Слово, которое сейчас читает процессор. В момент выборки это команда, но в памяти оно было обычным числом.', 'The word the processor is reading now. At fetch time it is an instruction, but in memory it was just a number.'), bi('Процессор при выборке.', 'The processor at fetch.')),
  };
  return {
    ...STORED_META,
    knobs: [{ id: 'patch', label: bi('Программа переписывает себя', 'The program rewrites itself'), kind: 'toggle', default: false, hidden: true }],
    actions: [
      { id: 'patch', label: bi('Записать команду в ячейку 16', 'Write an instruction into cell 16'), apply: (p) => ({ ...p, patch: true }), when: (p) => p.patch !== true },
      { id: 'plain', label: bi('Вернуть исходную программу', 'Restore the original program'), apply: (p) => ({ ...p, patch: false }), when: (p) => p.patch === true },
    ],
    asks: [{
      id: 'patch',
      prompt: bi(`Команды по адресам 8 и 12 скопируют слово из ячейки 44 в ячейку 16, на место команды add. В ячейке 44 лежит число ${WORD44}. Что окажется в ячейке 40 в конце?`, `The instructions at 8 and 12 will copy the word of cell 44 into cell 16, over the add instruction. Cell 44 holds the number ${WORD44}. What will cell 40 hold at the end?`),
      options: [{ id: 'sum', text: bi('12, как раньше', '12, as before') }, { id: 'diff', text: bi('2, потому что add станет вычитанием', '2, because add becomes a subtraction') }, { id: 'big', text: bi(`Само число ${WORD44}`, `The number ${WORD44} itself`) }],
      trigger: (c) => c.kind === 'action' && c.id === 'patch',
      resolve: (f) => { const v = (f[f.length - 1] as Frame<SState>).state.mem[10] | 0; return v === 2 ? 'diff' : v === 12 ? 'sum' : 'big'; },
      why: bi(`Число ${WORD44} в шестнадцатеричной записи равно 40b50633, а это код команды sub a2, a0, a1. Процессор дошёл до ячейки 16 и выполнил то, что там лежало к этому моменту: 7 − 5 = 2.`, `The number ${WORD44} is 40b50633 in hex, which is the code of sub a2, a0, a1. The processor reached cell 16 and carried out whatever lay there by then: 7 − 5 = 2.`),
    }],
    cards,
    autoplay: true,
    firstTouch: 'act-patch',
    firstTouchLabel: bi('Перепишите программу', 'Rewrite the program'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 360 }),
    run,
    objects(f) {
      const s = f.state;
      const out: Obj[] = [];
      for (let i = 0; i < CELLS; i++) {
        const w = s.mem[i] | 0;
        const code = i < 8 || (s.patch && i === 11);
        const st = s.wrote === i && s.phase !== 'fetch' ? 'write' : s.at === i && s.phase === 'fetch' ? 'hot' : s.read === i && s.phase === 'exec' ? 'hot' : '';
        out.push({
          key: `cell-${i}`, kind: 'm10-cell', x: 10 + (i % 6) * 104, y: 4 + Math.floor(i / 6) * 84, w: 98, h: 74, state: st, card: 'cell',
          props: { addr: t(bi(`адрес ${i * 4}`, `address ${i * 4}`)), hex: `0x${hex8(w)}`, insn: rv.disasm(w, i * 4) ?? '—', num: String(w), kind: code ? 'code' : 'data' },
        });
      }
      const pcCell = s.pc / 4;
      out.push({ key: 'pc-mark', kind: 'text', x: 10 + (pcCell % 6) * 104 + 60, y: 4 + Math.floor(pcCell / 6) * 84 - 2, w: 40, label: '← pc', props: { size: 'small' }, state: 'ok', card: 'pc' });
      out.push({ key: 'bus', kind: 'line', props: { pa: [320, 176], pb: [320, 222] }, state: s.phase === 'fetch' || s.read >= 0 || s.wrote >= 0 ? 'live' : 'wire', card: 'bus' });
      out.push({ key: 'bus-n', kind: 'counter', x: 334, y: 180, w: 200, h: 38, label: t(bi('обращений к памяти', 'memory transfers')), props: { n: s.bus }, card: 'bus' });
      out.push({ key: 'cpu', kind: 'box', x: 10, y: 226, w: 620, h: 128, label: t(bi('Процессор', 'Processor')), props: { fam: 'cp' }, card: 'cpu' });
      out.push({ key: 'pc', kind: 'text', x: 26, y: 256, w: 140, label: `pc = ${s.pc}`, props: { size: 'big', mono: true }, card: 'pc' });
      SHOWN.forEach((r, k) => out.push({ key: `r-${r}`, kind: 'text', x: 26 + k * 110, y: 300, w: 100, label: `${REG[r]} = ${s.regs[r] | 0}`, props: { mono: true }, state: 'ok', card: 'reg' }));
      if (s.phase === 'fetch' || s.phase === 'exec') {
        const from = s.phase === 'fetch';
        out.push({ key: 'word', kind: 'envelope', x: from ? 10 + (s.at % 6) * 104 : 500, y: from ? 4 + Math.floor(s.at / 6) * 84 + 18 : 262, w: from ? 98 : 118, h: 44, label: s.insn, props: {}, card: 'word' });
      }
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'action') return null;
      const v = (next[next.length - 1].state.mem[10] | 0);
      return fmt(bi('Машина заново прошла программу: в ячейке 40 теперь {v}.', 'The machine has run the program again: cell 40 now holds {v}.'), { v });
    },
    done: bi('Сравните два прогона: с исходной программой и с программой, которая переписала команду в ячейке 16. Посмотрите, сколько обращений к памяти понадобилось в каждом.', 'Compare the two runs: with the original program and with the one that rewrote the instruction in cell 16. See how many memory transfers each one needed.'),
  };
}
