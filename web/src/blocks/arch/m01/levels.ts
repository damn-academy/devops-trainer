// arch.m01.levels — «Одна строка на шести уровнях» (lesson
// arch.levels-of-machines). The line `total = total + price;` goes down
// Tanenbaum's six levels and one step below them: the C line (level 5),
// what the clang compiler made of it (level 4: `add a2, a3, a2`, taken from
// clang 22.1.0 for rv32i at -O1, with total in a2 and price in a3), the
// operating system machine that passes the instruction through (level 3),
// the 32-bit machine word with its coloured fields (level 2; the test
// assembles the same instruction with the course's RISC-V assembler and
// compares the word), the micro-operations of the datapath (level 1: read
// two registers, add, write back), the one-bit adders with running zeros
// and ones (level 0) and the four transistors of one NAND element (the
// device level under level 0). The ladder on the left shows the level the
// learner stands on; the knob «Уровень» moves down and up the ladder.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import '../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../deep/explainers/kit';
import './kinds';
import type { Field } from './kinds';

export const TOTAL = 120;
export const PRICE = 45;
export const SUM = TOTAL + PRICE;
/** The instruction clang 22.1.0 (--target=riscv32 -march=rv32i -O1) emitted for the line, with total in a2 and price in a3. */
export const ASM = 'add a2, a3, a2';
/** Its R-type fields, most significant first: funct7, rs2 = a2 (x12), rs1 = a3 (x13), funct3, rd = a2 (x12), opcode OP. */
export const FIELDS: Field[] = [
  { bits: '0000000', name: 'funct7', cls: 'fn' },
  { bits: '01100', name: 'rs2 = x12 (a2)', cls: 'rs2' },
  { bits: '01101', name: 'rs1 = x13 (a3)', cls: 'rs1' },
  { bits: '000', name: 'funct3', cls: 'fn' },
  { bits: '01100', name: 'rd = x12 (a2)', cls: 'rd' },
  { bits: '0110011', name: 'opcode', cls: 'op' },
];
export const WORD = parseInt(FIELDS.map((f) => f.bits).join(''), 2) >>> 0;
export const hex8 = (n: number) => (n >>> 0).toString(16).toUpperCase().padStart(8, '0');

export type LevelId = 'l5' | 'l4' | 'l3' | 'l2' | 'l1' | 'l0' | 'dev';
export const LEVELS: { id: LevelId; n: string; name: Bi }[] = [
  { id: 'l5', n: '5', name: bi('язык программирования', 'programming language') },
  { id: 'l4', n: '4', name: bi('язык ассемблера', 'assembly language') },
  { id: 'l3', n: '3', name: bi('операционная система', 'operating system') },
  { id: 'l2', n: '2', name: bi('система команд', 'instruction set') },
  { id: 'l1', n: '1', name: bi('микроархитектура', 'microarchitecture') },
  { id: 'l0', n: '0', name: bi('цифровая логика', 'digital logic') },
  { id: 'dev', n: '−1', name: bi('транзисторы', 'transistors') },
];

/** Eight low bits of the two numbers, the carries and the sum, bit 0 first. */
export function addBits(a: number, b: number, width = 8): { a: number[]; b: number[]; carry: number[]; sum: number[] } {
  const A: number[] = [], B: number[] = [], C: number[] = [], S: number[] = [];
  let c = 0;
  for (let i = 0; i < width; i++) {
    const x = (a >> i) & 1, y = (b >> i) & 1;
    A.push(x);
    B.push(y);
    C.push(c);
    S.push(x ^ y ^ c);
    c = (x & y) | (x & c) | (y & c);
  }
  return { a: A, b: B, carry: C, sum: S };
}

export interface LState {
  level: LevelId;
  /** The phase inside a level (micro-operations, bits running). */
  phase: number;
}

const F = (id: string, level: LevelId, phase: number, caption: Bi, focus: string): Frame<LState> => ({ id, caption, focus, state: { level, phase } });

export function levelsRun(): Frame<LState>[] {
  return [
    F('l5', 'l5', 0, bi(
      'Уровень 5. Программист написал на языке C строку `total = total + price;`: к сумме прибавить цену. Процессор такого языка не понимает, поэтому программа-компилятор заранее переводит всю программу на язык уровня ниже. Компилятор написали люди, и сам он тоже программа.',
      'Level 5. A programmer has written the C line `total = total + price;`: add the price to the total. The processor does not understand such a language, so a program called a compiler translates the whole program into the language of the level below in advance. People wrote the compiler, and it is a program itself.',
    ), 'code'),
    F('l4', 'l4', 0, bi(
      'Уровень 4. Компилятор clang превратил строку в команду `add a2, a3, a2`. Он решил хранить сумму в регистре a2, а цену в регистре a3, то есть в двух ячейках внутри процессора, и команда велит сложить их и записать результат в a2. Дальше программа-ассемблер заранее переведёт такой текст в числа.',
      'Level 4. The clang compiler has turned the line into the instruction `add a2, a3, a2`. It decided to keep the total in register a2 and the price in register a3, two cells inside the processor, and the instruction says to add them and write the result into a2. Next, a program called an assembler translates such text into numbers in advance.',
    ), 'asm'),
    F('l3', 'l3', 0, bi(
      'Уровень 3. Машину этого уровня образуют процессор вместе с операционной системой: она добавляет к командам процессора свои услуги, например чтение файла. Команда сложения в таких услугах не нуждается, поэтому проходит этот уровень без изменений. Остальные команды система частично исполняет сама своей программой.',
      'Level 3. The machine of this level is the processor together with the operating system: the system adds its own services to the processor’s instructions, such as reading a file. The add instruction needs no such service, so it passes this level unchanged. The system carries out its other commands partly itself, with its own program.',
    ), 'os'),
    F('l2', 'l2', 0, fmt(bi(
      'Уровень 2. Та же команда в памяти выглядит как 32 нуля и единицы, в шестнадцатеричной записи {h}. Каждое цветное поле что-то значит: код операции говорит «сложить регистры», поле rd называет регистр для результата, а поля rs1 и rs2 называют два слагаемых. Этот язык понимает сам процессор.',
      'Level 2. The same instruction in memory is 32 zeros and ones, {h} in hexadecimal. Each coloured field means something: the opcode says “add registers”, the rd field names the register for the result, and the rs1 and rs2 fields name the two numbers to add. The processor itself understands this language.',
    ), { h: `0x${hex8(WORD)}` }), 'word'),
    F('l1a', 'l1', 0, fmt(bi(
      'Уровень 1. Внутри процессора команда распадается на шаги. На первом шаге из набора регистров одновременно читаются два числа, {p} из a3 и {s} из a2, и по проводам уходят к блоку, который складывает.',
      'Level 1. Inside the processor the instruction breaks up into steps. In the first step two numbers are read from the set of registers at once, {p} from a3 and {s} from a2, and travel along wires to the block that adds.',
    ), { p: PRICE, s: TOTAL }), 'regs'),
    F('l1b', 'l1', 1, fmt(bi(
      'На втором шаге арифметический блок складывает {p} и {s} и получает {r}. Одновременно счётчик команд прибавляет 4, чтобы указать на следующую команду: каждая команда занимает 4 байта.',
      'In the second step the arithmetic block adds {p} and {s} and gets {r}. At the same time the instruction counter adds 4 to point at the next instruction: each instruction takes 4 bytes.',
    ), { p: PRICE, s: TOTAL, r: SUM }), 'alu'),
    F('l1c', 'l1', 2, fmt(bi(
      'На третьем шаге результат {r} записывается обратно в регистр a2. Эти шаги выполняет схема процессора, которую спроектировали инженеры; в модуле 11 вы соберёте такую схему сами.',
      'In the third step the result {r} is written back into register a2. The processor’s circuit, designed by engineers, carries out these steps; in module 11 you will build such a circuit yourself.',
    ), { r: SUM }), 'regs'),
    F('l0a', 'l0', 0, bi(
      'Уровень 0. Складывающий блок собран из одинаковых маленьких схем, по одной на каждый разряд числа. Каждая получает один разряд первого числа и один разряд второго, здесь показаны восемь младших разрядов 120 и 45.',
      'Level 0. The adding block is built from identical small circuits, one for each digit of the number. Each gets one binary digit of the first number and one of the second; here are the eight lowest digits of 120 and 45.',
    ), 'adders'),
    F('l0b', 'l0', 1, bi(
      'Схема каждого разряда выдаёт цифру суммы и перенос в следующий разряд, совсем как при сложении столбиком. Переносы бегут справа налево, и на выходе получается 10100101, то есть 165. Эти маленькие схемы составлены из логических элементов, а их, в свою очередь, делают из транзисторов.',
      'Each digit’s circuit gives a digit of the sum and a carry into the next digit, just as in column addition. The carries run from right to left, and the output is 10100101, that is, 165. These small circuits are made of logic elements, which in turn are made of transistors.',
    ), 'carry'),
    F('dev', 'dev', 0, bi(
      'Под уровнем 0 лежат транзисторы, ключи, которыми управляет напряжение. Здесь показан один элемент из четырёх транзисторов: на оба входа пришли единицы, два нижних ключа открыты и соединяют выход с минусом, два верхних закрыты, поэтому на выходе 0. Из таких элементов собраны все схемы уровня 0.',
      'Under level 0 lie transistors, switches controlled by a voltage. Here is one element of four transistors: ones have come to both inputs, the two lower switches are on and join the output to the minus, the two upper ones are off, so the output is 0. All the circuits of level 0 are built from such elements.',
    ), 'fets'),
  ];
}

const card = (title: Bi, what: Bi, who: Bi, see?: string): Card => ({ title, what, who, ...(see ? { see } : {}) });

const WHO: Record<LevelId, Bi> = {
  l5: bi('Язык придумали люди, а исполняет его компилятор, который переводит программу на уровень 4 заранее.', 'People invented the language; a compiler carries it out by translating the program to level 4 in advance.'),
  l4: bi('Этот уровень исполняет ассемблер, который заранее переводит текст в машинные слова уровня 2.', 'An assembler carries it out: it translates the text into the machine words of level 2 in advance.'),
  l3: bi('Операционная система частично исполняет свои команды сама, а остальные передаёт процессору.', 'The operating system carries out its own commands partly itself and passes the others to the processor.'),
  l2: bi('Слова исполняет процессор, причём либо сама его схема, либо микропрограмма внутри него.', 'The processor carries out the words: either the circuit itself or a microprogram inside the processor.'),
  l1: bi('Шаги выполняет схема процессора, которую спроектировали инженеры.', 'The processor’s circuit, designed by engineers, carries out the steps.'),
  l0: bi('Схемы работают сами по законам электричества; их спроектировали инженеры.', 'The circuits work by themselves by the laws of electricity; engineers designed them.'),
  dev: bi('Транзисторы делают на заводе из кремния; как, объясняют модули 3–5.', 'Transistors are made from silicon at a factory; modules 3–5 explain how.'),
};

const CARDS: Record<string, Card> = {
  ...Object.fromEntries(LEVELS.map((l) => [`rung-${l.id}`, card(fmt(bi('Уровень {n}: {name}', 'Level {n}: {name}'), { n: l.n, name: t(l.name) }), fmt(bi('Ступень лестницы машин. Нажмите на неё или выберите уровень ручкой «Уровень», и справа появится та же строка на языке этого уровня.', 'A rung of the ladder of machines. Tap it or choose the level with the knob “Level”, and the same line appears on the right in the language of that level.'), {}), WHO[l.id])])),
  code: card(bi('Строка на языке C', 'A line of C'), bi('Программа на языке уровня 5: к переменной total прибавить переменную price. Такой язык удобен людям и ничего не говорит о регистрах и проводах.', 'A program in the language of level 5: add the variable price to the variable total. Such a language is convenient for people and says nothing about registers and wires.'), WHO.l5),
  compiler: card(bi('Компилятор', 'The compiler'), bi('Программа, которая заранее переводит весь текст программы на язык уровня ниже. Здесь это clang 22.1 с настройками для простого процессора RISC-V.', 'A program that translates the whole text of a program into the language of the level below in advance. Here it is clang 22.1 set up for a simple RISC-V processor.'), bi('Компилятор clang написало сообщество проекта LLVM.', 'The LLVM project community wrote the clang compiler.')),
  asm: card(bi('Команда на языке ассемблера', 'An instruction in assembly language'), bi('Это команда процессора, записанная словами: `add` значит «сложить», а a2 и a3 — имена регистров. Строка выше бледная: это команда, которая перед сложением загрузила цену из памяти в a3.', 'The processor’s instruction written in words: `add` means “add”, a2 and a3 are register names. The pale line above is the instruction that loaded the price from memory into a3 before the addition.'), WHO.l4),
  assembler: card(bi('Ассемблер', 'The assembler'), bi('Программа, которая переводит каждую строку языка ассемблера в одно машинное слово.', 'A program that translates each line of assembly language into one machine word.'), bi('Ассемблер входит в набор программ разработчика вместе с компилятором.', 'The assembler comes in the developer’s toolset together with the compiler.')),
  os: card(bi('Операционная система', 'The operating system'), bi('Программа, которая добавляет к командам процессора свои услуги: открыть файл, получить время, запустить программу. Команду сложения она пропускает без изменений.', 'A program that adds its own services to the processor’s instructions: open a file, get the time, start a program. It passes the add instruction through unchanged.'), WHO.l3),
  word: card(bi('Машинное слово', 'The machine word'), fmt(bi('32 нуля и единицы, которые процессор читает из памяти. Цвета показывают поля слова, то есть код операции, регистр результата и два регистра слагаемых. В шестнадцатеричной записи это {h}.', '32 zeros and ones the processor reads from memory. The colours show the fields: the opcode, the result register and the two registers to add. In hexadecimal it is {h}.'), { h: `0x${hex8(WORD)}` }), WHO.l2),
  regs: card(bi('Набор регистров', 'The set of registers'), bi('Несколько десятков ячеек внутри процессора, каждая хранит одно число. За один шаг из них можно прочитать два числа и записать одно.', 'A few dozen cells inside the processor, each holding one number. In one step two numbers can be read from them and one written.'), WHO.l1),
  alu: card(bi('Арифметический блок', 'The arithmetic block'), bi('Схема, которая складывает, вычитает и сравнивает два числа. Какое действие выполнить, ей говорят поля машинного слова.', 'A circuit that adds, subtracts and compares two numbers. The fields of the machine word tell it what to do.'), WHO.l1),
  pc: card(bi('Счётчик команд', 'The instruction counter'), bi('Регистр, в котором хранится адрес следующей команды. После каждой команды он увеличивается на 4.', 'A register that holds the address of the next instruction. After each instruction it grows by 4.'), WHO.l1),
  val: card(bi('Число на проводах', 'A number on the wires'), bi('Значение, которое переходит от одного блока процессора к другому.', 'A value passing from one block of the processor to another.'), WHO.l1),
  adders: card(bi('Схемы одного разряда', 'One-digit circuits'), bi('Каждая складывает две двоичные цифры и перенос из соседнего разряда и выдаёт цифру суммы и перенос дальше. Справа стоит младший разряд.', 'Each adds two binary digits and the carry from the neighbouring digit and gives a digit of the sum and a carry onwards. The lowest digit is on the right.'), WHO.l0),
  carry: card(bi('Перенос', 'The carry'), bi('Единица, которая переходит в следующий разряд, когда сумма в разряде больше 1, как при сложении столбиком.', 'A one that passes into the next digit when the sum in a digit is more than 1, as in column addition.'), WHO.l0),
  fets: card(bi('Транзистор', 'A transistor'), bi('Ключ, которым управляет напряжение на его входе. Зелёный ключ открыт и проводит ток, серый закрыт. Буква p или n обозначает один из двух видов транзисторов: они открываются противоположными сигналами.', 'A switch controlled by the voltage at its input. A green switch is on and conducts, a grey one is off. The letter p or n marks one of the two kinds of transistors: they open on opposite signals.'), WHO.dev),
  out: card(bi('Выход элемента', 'The element’s output'), bi('Провод, который соединяется либо с плюсом через верхние ключи, либо с минусом через нижние. Здесь он соединён с минусом, и на выходе 0.', 'A wire that is joined either to the plus through the upper switches or to the minus through the lower ones. Here it is joined to the minus, and the output is 0.'), WHO.dev),
};

const LADDER = { x: 14, y: 20, w: 200, h: 44, gap: 8 };

export const levelsScene: Scene<LState> = {
  id: 'arch.m01.levels',
  title: bi('Одна строка на шести уровнях', 'One line on six levels'),
  summary: bi(
    'Слева лестница уровней, подсвечен тот, на котором вы стоите. Справа одна и та же строка программы на языке этого уровня: текст на C, команда процессора, машинное слово с цветными полями, шаги внутри процессора, схемы, по которым бегут нули и единицы, и транзисторы.',
    'On the left is the ladder of levels, with the one you stand on highlighted. On the right is the same line of a program in the language of that level: C text, a processor instruction, a machine word with coloured fields, the steps inside the processor, circuits with zeros and ones running through them, and transistors.',
  ),
  knobs: [{ id: 'level', label: bi('Уровень', 'Level'), kind: 'choice', default: 'l5', options: LEVELS.map((l) => ({ id: l.id, label: fmt(bi('{n}: {name}', '{n}: {name}'), { n: l.n, name: t(l.name) }) })) }],
  cards: CARDS,
  autoplay: true,
  firstTouch: 'knob-level',
  firstTouchLabel: bi('Вернитесь на любой уровень', 'Go back to any level'),
  size: (n) => (n ? { w: 390, h: 720 } : { w: 900, h: 420 }),
  run: () => levelsRun(),
  knobsFor: (f, p) => ({ ...p, level: f.state.level }),
  jump: (c, frames) => (c.kind === 'param' && c.id === 'level' ? Math.max(0, frames.findIndex((f) => f.state.level === c.value)) : undefined),
  tap: (id) => (id.startsWith('rung-') ? `knob:level=${id.slice(5)}` : null),
  objects(f, v) {
    const N = v.narrow;
    const s = f.state;
    const out: Obj[] = [];
    // The ladder: a column on a wide screen, two rows of rungs on a phone.
    LEVELS.forEach((l, i) => {
      const on = l.id === s.level;
      const x = N ? 6 + (i % 3) * 127 : LADDER.x, y = N ? 8 + Math.floor(i / 3) * 42 : LADDER.y + i * (LADDER.h + LADDER.gap);
      out.push({ key: `rung-${l.id}`, kind: 'chip', x, y, w: N ? 122 : LADDER.w, h: N ? 36 : LADDER.h, label: `${l.n} · ${t(l.name)}`, props: { fam: on ? 'flow' : 'neutral' }, card: `rung-${l.id}` });
    });
    const X = N ? 10 : 250, Y = N ? 150 : 30, W = N ? 370 : 630;
    const bits = addBits(TOTAL, PRICE);
    if (s.level === 'l5') {
      out.push({ key: 'code', kind: 'box', x: X, y: Y + 20, w: W, h: 60, label: 'total = total + price;', props: { fam: 'obj' }, card: 'code' });
      out.push({ key: 'compiler', kind: 'box', x: X + 40, y: Y + 140, w: 240, h: 56, label: t(bi('компилятор', 'compiler')), sub: t(bi('переводит заранее', 'translates in advance')), props: { fam: 'cp' }, card: 'compiler' });
      out.push({ key: 'c-arrow', kind: 'line', props: { pa: [X + 160, Y + 80], pb: [X + 160, Y + 140], head: true }, card: 'compiler' });
    }
    if (s.level === 'l4') {
      out.push({ key: 'asm-prev', kind: 'text', x: X + 10, y: Y + 10, w: W - 20, label: 'lw   a3, 0(a0)', props: { mono: true }, state: 'muted', card: 'asm' });
      out.push({ key: 'asm', kind: 'box', x: X, y: Y + 34, w: W, h: 56, label: ASM, sub: t(bi('a2 = total, a3 = price', 'a2 = total, a3 = price')), props: { fam: 'obj' }, card: 'asm' });
      out.push({ key: 'assembler', kind: 'box', x: X + 40, y: Y + 150, w: 240, h: 56, label: t(bi('ассемблер', 'assembler')), sub: t(bi('переводит заранее', 'translates in advance')), props: { fam: 'cp' }, card: 'assembler' });
      out.push({ key: 'a-arrow', kind: 'line', props: { pa: [X + 160, Y + 90], pb: [X + 160, Y + 150], head: true }, card: 'assembler' });
    }
    if (s.level === 'l3') {
      out.push({ key: 'os', kind: 'box', x: X, y: Y + 20, w: W, h: 120, label: t(bi('операционная система', 'operating system')), sub: t(bi('открыть файл, узнать время, запустить программу…', 'open a file, get the time, start a program…')), props: { fam: 'cp' }, card: 'os' });
      out.push({ key: 'asm-pass', kind: 'chip', x: X + 20, y: Y + 160, w: 200, h: 32, label: `${ASM} ↓`, props: { fam: 'obj' }, card: 'asm' });
      out.push({ key: 'pass-label', kind: 'text', x: X + 230, y: Y + 168, w: W - 240, label: t(bi('проходит без изменений', 'passes through unchanged')), props: { size: 'small', wrap: N ? 18 : 0 }, state: 'muted', card: 'os' });
    }
    if (s.level === 'l2') {
      out.push({ key: 'word', kind: 'arch-word', x: X, y: Y + 30, w: W, h: 70, props: { fields: FIELDS }, card: 'word' });
      out.push({ key: 'hex', kind: 'text', x: X, y: Y + 130, w: W, label: `= 0x${hex8(WORD)}`, props: { mono: true, size: 'big' }, card: 'word' });
    }
    if (s.level === 'l1') {
      const rx = X, ry = Y + 10, ax = N ? X + 200 : X + 330, ay = Y + 40;
      const result = s.phase === 2;
      out.push({ key: 'regs', kind: 'box', x: rx, y: ry, w: N ? 170 : 220, h: 130, label: t(bi('регистры', 'registers')), sub: `a2 = ${result ? SUM : TOTAL}\na3 = ${PRICE}`, props: { fam: 'store' }, card: 'regs' });
      out.push({ key: 'alu', kind: 'box', x: ax, y: ay, w: N ? 160 : 200, h: 80, label: t(bi('арифметический блок', 'arithmetic block')), sub: s.phase >= 1 ? `${PRICE} + ${TOTAL} = ${SUM}` : t(bi('ждёт числа', 'waiting for numbers')), props: { fam: 'cp' }, card: 'alu' });
      out.push({ key: 'pc', kind: 'box', x: rx, y: ry + 160, w: N ? 170 : 220, h: 56, label: t(bi('счётчик команд', 'instruction counter')), sub: s.phase >= 1 ? 'PC + 4' : 'PC', props: { fam: 'store' }, card: 'pc' });
      if (s.phase === 0) {
        out.push({ key: 'v-p', kind: 'chip', x: ax - 70, y: ay, w: 56, h: 26, label: String(PRICE), props: { fam: 'flow' }, from: 'regs', card: 'val' });
        out.push({ key: 'v-t', kind: 'chip', x: ax - 70, y: ay + 40, w: 56, h: 26, label: String(TOTAL), props: { fam: 'flow' }, from: 'regs', card: 'val' });
      }
      if (s.phase === 2) out.push({ key: 'v-r', kind: 'chip', x: rx + 20, y: ry + 92, w: 60, h: 26, label: String(SUM), props: { fam: 'flow' }, from: 'alu', card: 'val' });
    }
    if (s.level === 'l0') {
      const n = 8, cw = N ? 45 : 76;
      for (let i = 0; i < n; i++) {
        const bit = n - 1 - i;
        const x = X + i * cw;
        const sum = s.phase === 1 ? String(bits.sum[bit]) : '?';
        out.push({ key: `add-${bit}`, kind: 'chip', x, y: Y + 50, w: cw - 8, h: 66, label: `${bits.a[bit]}\n${bits.b[bit]}\n= ${sum}`, props: { fam: s.phase === 1 ? 'flow' : 'neutral' }, card: 'adders' });
        if (s.phase === 1 && bits.carry[bit]) out.push({ key: `carry-${bit}`, kind: 'chip', x: x + cw - 20, y: Y + 20, w: 24, h: 22, label: '1', props: { fam: 'cp' }, card: 'carry', seq: bit });
      }
      out.push({ key: 'bits-a', kind: 'text', x: X, y: Y + 130, w: W, label: `120 = ${bits.a.slice().reverse().join('')}   45 = ${bits.b.slice().reverse().join('')}`, props: { mono: true, size: 'small' }, card: 'adders' });
      if (s.phase === 1) out.push({ key: 'bits-s', kind: 'text', x: X, y: Y + 152, w: W, label: `165 = ${bits.sum.slice().reverse().join('')}`, props: { mono: true, size: 'big' }, state: 'ok', card: 'adders' });
    }
    if (s.level === 'dev') {
      const cx = N ? X + 110 : X + 200;
      out.push({ key: 'plus', kind: 'text', x: cx - 80, y: Y, w: 200, label: t(bi('плюс', 'plus')), props: { size: 'small' }, state: 'muted', card: 'fets' });
      out.push({ key: 'p1', kind: 'arch-fet', x: cx - 90, y: Y + 20, state: 'off', label: 'A=1', props: { type: 'p' }, card: 'fets' });
      out.push({ key: 'p2', kind: 'arch-fet', x: cx + 10, y: Y + 20, state: 'off', label: 'B=1', props: { type: 'p' }, card: 'fets' });
      out.push({ key: 'outw', kind: 'line', props: { pa: [cx - 44, Y + 90], pb: [cx + 140, Y + 90] }, state: 'wire', card: 'out' });
      out.push({ key: 'outl', kind: 'text', x: cx + 90, y: Y + 70, w: 120, label: t(bi('выход = 0', 'output = 0')), props: { mono: true }, state: 'ok', card: 'out' });
      out.push({ key: 'n1', kind: 'arch-fet', x: cx - 90, y: Y + 110, state: 'on', label: 'A=1', props: { type: 'n' }, card: 'fets' });
      out.push({ key: 'n2', kind: 'arch-fet', x: cx - 90, y: Y + 176, state: 'on', label: 'B=1', props: { type: 'n' }, card: 'fets' });
      out.push({ key: 'minus', kind: 'text', x: cx - 80, y: Y + 240, w: 200, label: t(bi('минус', 'minus')), props: { size: 'small' }, state: 'muted', card: 'fets' });
    }
    return out;
  },
  delta(_prev, _next, c, _p0, p1: Params) {
    if (c.kind !== 'param') return null;
    const l = LEVELS.find((x) => x.id === p1.level);
    return l ? fmt(bi('Вы перешли на уровень {n}, «{name}».', 'You have moved to level {n}, “{name}”.'), { n: l.n, name: t(l.name) }) : null;
  },
  done: bi('Нажимайте на ступени лестницы и сравнивайте, как одна и та же строка выглядит на каждом уровне и какая машина её исполняет.', 'Tap the rungs of the ladder and compare how the same line looks on each level and which machine carries it out.'),
};
