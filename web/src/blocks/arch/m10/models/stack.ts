// arch.m10.stack — «Стек вызовов» (lesson arch.stack-calls). On the left is
// the code of a recursive function sumto(n) = n + sumto(n − 1) with the line
// that runs next; on the right are the words of the stack, the highest
// address on top, with sp pointing at its word. Every call pushes a frame
// with the return address ra and the saved register s0, every return takes
// one off. The break «забыли сохранить ra» removes the two lines that save
// and restore ra: the innermost return still works, but the next ret jumps
// back into sumto instead of to its caller, and the model shows where pc
// went. Every frame comes from the rvlab machine running the program.

import { bi, fmt, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { StackRow } from '../kinds';
import { hex8, type RvEngine } from '../rv';
import '../kinds';

export const STACK_TOP = 0x80001000;
const ROWS = 18;

/** The program of the model: _start calls sumto(n); without ra the two lines that save and restore it are gone. */
export function stackSource(n: number, noRa: boolean): string[] {
  return [
    '_start:',
    `    li   a0, ${n}`,
    '    call sumto',
    '    ebreak',
    'sumto:',
    '    addi sp, sp, -16',
    ...(noRa ? [] : ['    sw   ra, 12(sp)']),
    '    sw   s0, 8(sp)',
    '    mv   s0, a0',
    '    beqz a0, done',
    '    addi a0, a0, -1',
    '    call sumto',
    '    add  a0, a0, s0',
    'done:',
    '    lw   s0, 8(sp)',
    ...(noRa ? [] : ['    lw   ra, 12(sp)']),
    '    addi sp, sp, 16',
    '    ret',
  ];
}

export interface KState {
  lines: string[];
  cur: number;
  bad: boolean;
  rows: StackRow[];
  sp: number;
  frames: { from: number; to: number; label: string }[];
  a0: number;
  spv: number;
  ra: number;
  s0: number;
}

export const STACK_META = {
  id: 'arch.m10.stack',
  title: bi('Стек вызовов', 'The call stack'),
  summary: bi(
    'Слева код рекурсивной функции sumto(n) = n + sumto(n − 1), строка, которая выполнится следующей, подсвечена. Справа показаны слова стека, причём старший адрес наверху, а стрелка показывает, куда указывает sp. Каждый вызов кладёт в стек кадр с адресом возврата ra и сохранённым регистром s0.',
    'On the left is the code of the recursive function sumto(n) = n + sumto(n − 1); the line that runs next is highlighted. On the right are the words of the stack: the highest address is on top, and the arrow shows where sp points. Every call puts a frame with the return address ra and the saved register s0 on the stack.',
  ),
};

export function stackRun(rv: RvEngine, n: number, noRa: boolean): Frame<KState>[] {
  const lines = stackSource(n, noRa);
  const asm = rv.assemble(lines.join('\n'));
  if (!asm.ok) throw new Error(`stack model: ${asm.errors.map((e) => e.msg.en).join('; ')}`);
  const m = new rv.Machine();
  rv.loadProgram(m, asm);
  m.harts[0].x[2] = STACK_TOP;
  const sumto = asm.symbols.sumto;
  const lineOf = (pc: number) => (asm.lines[pc] ?? 0) - 1;
  const fresh = new Set<number>();
  const note = new Map<number, string>();
  const calls: { sp: number; n: number; back: number }[] = [];
  const snap = (cur: number, bad = false): KState => {
    const x = m.harts[0].x;
    const sp = x[2] >>> 0;
    const rows: StackRow[] = [];
    for (let i = 0; i < ROWS; i++) {
      const a = STACK_TOP - 4 - i * 4;
      const live = a >= sp;
      rows.push({ addr: hex8(a), val: live && note.has(a) ? hex8(m.peek(a) ?? 0) : live ? '·' : '', note: live ? note.get(a) : undefined, fresh: fresh.has(a) });
    }
    const frames = calls.map((c) => ({ from: (STACK_TOP - c.sp) / 4 - 4, to: (STACK_TOP - c.sp) / 4 - 1, label: `sumto(${c.n})` })).filter((f) => f.from >= 0 && f.to < ROWS);
    const spRow = sp >= STACK_TOP ? -1 : (STACK_TOP - sp) / 4 - 1;
    return { lines, cur, bad, rows, sp: spRow, frames, a0: x[10] | 0, spv: sp, ra: x[1] >>> 0, s0: x[8] | 0 };
  };
  const out: Frame<KState>[] = [];
  out.push({ id: 'start', focus: 'code', caption: fmt(bi('Программа вызовет sumto({n}). Стек пуст: sp указывает на его верхний край, адрес 0x{a}.', 'The program will call sumto({n}). The stack is empty: sp points at its top edge, address 0x{a}.'), { n, a: hex8(STACK_TOP) }), state: snap(lineOf(m.harts[0].pc >>> 0)) });
  let pendingCall: number | null = null;
  for (let guard = 0; guard < 400 && !m.halted; guard++) {
    fresh.clear();
    const pc = m.harts[0].pc >>> 0;
    const r = m.step();
    if (!r) break;
    for (const w of r.writes) { fresh.add(w.addr); note.set(w.addr, w.addr % 16 === 12 ? 'ra' : 's0'); }
    const x = m.harts[0].x;
    // A call: jal with rd = ra into sumto.
    if (r.rd === 1 && r.branch && r.branch.target === sumto) pendingCall = pc + 4;
    // The frame is built once s0 is saved (the last store of the prologue).
    if (pendingCall !== null && r.writes.some((w) => (w.addr & 15) === 8)) {
      const sp = x[2] >>> 0;
      calls.push({ sp, n: x[10] | 0, back: pendingCall });
      pendingCall = null;
      out.push({
        id: `call${calls.length}`, focus: 'stack',
        caption: noRa
          ? fmt(bi('Вызов sumto({n}): функция отодвинула sp на 16 байт и сохранила s0, а ra не сохранила. Адрес возврата 0x{b} остался только в регистре ra, и следующий вызов его затрёт.', 'The call sumto({n}): the function moved sp down by 16 bytes and saved s0, but not ra. The return address 0x{b} stays only in register ra, and the next call will overwrite it.'), { n: x[10] | 0, b: hex8(calls[calls.length - 1].back) })
          : fmt(bi('Вызов sumto({n}): функция отодвинула sp на 16 байт вниз и положила в новый кадр адрес возврата ra = 0x{b} и старое значение s0. Стек растёт в сторону меньших адресов.', 'The call sumto({n}): the function moved sp 16 bytes down and put the return address ra = 0x{b} and the old value of s0 into the new frame. The stack grows towards lower addresses.'), { n: x[10] | 0, b: hex8(calls[calls.length - 1].back) }),
        state: snap(lineOf(m.harts[0].pc >>> 0)),
      });
      continue;
    }
    // A return: jalr x0, 0(ra).
    if (r.rd === 0 && r.branch && (r.insn & 0x7f) === 0x67) {
      const c = calls.pop();
      const to = r.branch.target >>> 0;
      if (c && to !== c.back) {
        const where = lineOf(to);
        out.push({
          id: 'wrong', focus: 'code',
          caption: fmt(bi('Команда ret перешла по адресу из ra, 0x{t}, а вызывающая функция ждала возврата на 0x{b}. В ra лежал адрес, который туда записал последний вызов, поэтому процессор вернулся в середину sumto, на строку «{l}», и будет ходить по кругу.', 'The instruction ret jumped to the address in ra, 0x{t}, while the caller expected a return to 0x{b}. ra held the address the last call had written there, so the processor went back into the middle of sumto, to the line “{l}”, and will go round in circles.'), { t: hex8(to), b: hex8(c.back), l: lines[where]?.trim() ?? '?' }),
          state: snap(where, true),
          stop: { tool: 'rvlab', note: bi('Возврат не туда: ra не сохранили в стеке.', 'A return to the wrong place: ra was not saved on the stack.') },
        });
        return out;
      }
      out.push({
        id: `ret${calls.length}`, focus: 'stack',
        caption: fmt(bi('Возврат: функция восстановила s0{ra}, вернула sp на 16 байт вверх и перешла по адресу 0x{t}. В a0 лежит ответ {v}.', 'Return: the function restored s0{ra}, moved sp 16 bytes up and jumped to 0x{t}. a0 holds the answer {v}.'), { ra: noRa ? '' : ' и ra', t: hex8(to), v: x[10] | 0 }),
        state: snap(lineOf(to)),
      });
      continue;
    }
    if (r.branch?.taken && (r.insn & 0x7f) === 0x63) out.push({ id: 'base', focus: 'code', caption: bi('Рекурсия дошла до sumto(0), условие beqz выполнилось, и функция идёт прямо к возврату. Дальше кадры начнут сниматься со стека по одному.', 'We reached sumto(0): the condition of beqz held, and the function goes straight to its return. From here the frames come off the stack one by one.'), state: snap(lineOf(m.harts[0].pc >>> 0)) });
  }
  out.push({ id: 'end', focus: 'regs', caption: fmt(bi('Команда ebreak остановила машину. Все кадры сняты, sp вернулся к 0x{a}, а в a0 лежит ответ {v}.', 'The instruction ebreak stopped the machine. All frames are gone, sp is back at 0x{a}, and a0 holds the answer {v}.'), { a: hex8(STACK_TOP), v: m.harts[0].x[10] | 0 }), state: snap(lineOf(m.harts[0].pc >>> 0)) });
  return out;
}

export function stackScene(rv: RvEngine): Scene<KState> {
  const run = (p: Params, broken: Set<string>) => stackRun(rv, Number(p.n ?? 3), broken.has('nora'));
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    code: card(bi('Код функции', 'The code of the function'), bi('Программа на языке ассемблера. Подсвечена строка, которая выполнится следующей; красным подсвечена строка, куда процессор попал по неверному адресу возврата.', 'The program in assembly. The highlighted line runs next; a red line is where the processor landed by a wrong return address.'), bi('Ассемблер курса превратил её в машинный код.', 'The course assembler turned it into machine code.')),
    stack: card(bi('Стек', 'The stack'), bi('Область памяти, которая растёт вниз: вызов отодвигает sp к меньшим адресам и кладёт свой кадр, возврат возвращает sp обратно. Рамка обводит кадр одного вызова.', 'An area of memory that grows down: a call moves sp to lower addresses and puts its frame there, a return moves sp back. A box surrounds the frame of one call.'), bi('Каждая функция сама строит и снимает свой кадр по соглашению о вызовах.', 'Every function builds and removes its own frame by the calling convention.')),
    sp: card(bi('Указатель стека sp', 'The stack pointer sp'), bi('Регистр x2 с адресом вершины стека. По соглашению о вызовах функция должна вернуть его таким, каким получила.', 'Register x2 with the address of the top of the stack. By the calling convention a function must return it as it got it.'), bi('Соглашение о вызовах RISC-V.', 'The RISC-V calling convention.')),
    regs: card(bi('Регистры a0, ra, s0', 'Registers a0, ra, s0'), bi('a0 несёт аргумент и ответ, ra несёт адрес возврата, s0 хранит n на время вложенного вызова. Регистр s0 вызываемая функция обязана восстановить, а ra затирает каждая команда call.', 'a0 carries the argument and the answer, ra the return address, s0 keeps n during the nested call. The called function must restore s0, while every call instruction overwrites ra.'), bi('Соглашение о вызовах RISC-V.', 'The RISC-V calling convention.')),
  };
  return {
    ...STACK_META,
    knobs: [{ id: 'n', label: bi('Аргумент n', 'The argument n'), kind: 'range', default: 3, min: 1, max: 3, step: 1 }],
    breaks: [{ id: 'nora', label: bi('Забыли сохранить ra', 'Forgot to save ra') }],
    breakTitle: bi('Сломать', 'Break it'),
    asks: [{
      id: 'nora',
      prompt: bi('Из функции убрали строки, которые сохраняют и восстанавливают ra. Куда перейдёт команда ret самого внешнего вызова sumto, того, который сделала _start?', 'The lines that save and restore ra were removed from the function. Where will the ret of the outermost call of sumto, the one _start made, go?'),
      options: [{ id: 'caller', text: bi('К вызывающей функции, как раньше', 'To the caller, as before') }, { id: 'inside', text: bi('Снова внутрь sumto', 'Back into sumto') }],
      trigger: (c) => c.kind === 'break' && c.id === 'nora' && c.on,
      resolve: (f) => ((f[f.length - 1] as Frame<KState>).stop ? 'inside' : 'caller'),
      why: bi('Каждая команда call записывает в ra свой адрес возврата. Вложенные вызовы сделаны из одного места внутри sumto, поэтому в ra остаётся адрес строки сразу после этого call, и без копии в стеке ret внешнего вызова уходит туда, а не в _start.', 'Every call instruction writes its own return address into ra. The nested calls are made from one place inside sumto, so ra keeps the address of the line right after that call, and without a copy on the stack the ret of the outer call goes there instead of to _start.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'brk-nora',
    firstTouchLabel: bi('Уберите сохранение ra', 'Remove the saving of ra'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 360 }),
    run,
    objects(f) {
      const s = f.state;
      const out: Obj[] = [
        { key: 'code', kind: 'm10-code', x: 6, y: 4, w: 250, h: 18 * 16 + 10, props: { lines: s.lines, cur: s.cur, bad: s.bad, lh: 16 }, card: 'code' },
        { key: 'stack', kind: 'm10-stack', x: 280, y: 4, w: 350, h: ROWS * 18, props: { rows: s.rows, sp: s.sp, frames: s.frames }, card: 'stack' },
        { key: 'a0', kind: 'text', x: 6, y: 310, w: 120, label: `a0 = ${s.a0}`, props: { mono: true }, card: 'regs' },
        { key: 'ra', kind: 'text', x: 130, y: 310, w: 170, label: `ra = 0x${hex8(s.ra)}`, props: { mono: true }, card: 'regs' },
        { key: 's0', kind: 'text', x: 320, y: 310, w: 120, label: `s0 = ${s.s0}`, props: { mono: true }, card: 'regs' },
        { key: 'sp', kind: 'text', x: 450, y: 310, w: 180, label: `sp = 0x${hex8(s.spv)}`, props: { mono: true }, card: 'sp' },
      ];
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind === 'break') return c.on ? bi('Машина заново прогнала программу без сохранения ra.', 'The machine has run the program again without saving ra.') : bi('Машина заново прогнала программу, где ra сохраняется в стеке.', 'The machine has run the program again with ra saved on the stack.');
      if (c.kind === 'param') return fmt(bi('Машина заново прогнала программу: ответ {v}.', 'The machine has run the program again: the answer is {v}.'), { v: next[next.length - 1].state.a0 });
      return null;
    },
    done: bi('Измените n и посмотрите, сколько кадров окажется в стеке. Потом включите поломку и найдите строку, куда попал процессор.', 'Change n and see how many frames end up on the stack. Then turn on the break and find the line where the processor landed.'),
  };
}
