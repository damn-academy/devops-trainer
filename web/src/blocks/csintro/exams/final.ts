// The final exam of the course (csintro.exam.final, plan §7.2): fourteen
// positions, one task drawn from each pool of four variants, in situations
// the lessons did not show. Weights and critical positions follow the plan:
//
//   1  overflow and two's complement in a new width   typed answer   6
//   2  UTF-8 by hand or a Hamming correction          typed answer   7  critical
//   3  a circuit from a description in words          gate labels    6
//   4  memory after a program with references         labels         8  critical
//   5  a program by its specification                 code          12  critical
//   6  growth rates of three functions and a benchmark match          8
//   7  a structure chosen for the load, implemented   code          12  critical
//   8  a graph task on a new map                      code           8
//   9  strategy and class of a problem                choice         6
//  10  a Turing machine for a new task                machines       9  critical
//  11  is a property of programs decidable, and why   choice         6
//  12  a Church encoding of an operation              reducer        5
//  13  from a line of Python to the processor and OS  order          5
//  14  beyond the course: a standard library function code           2
//
// Critical positions weigh 48, the rest 52, so the 70% threshold cannot be
// reached without them. Positions 5 and 7 also require a function from the
// documentation (final-tasks.ts), so material beyond the course is 26 of the
// 100 points; the exam is of kind 'capstone', for which the engine does not
// count the beyond share from the `beyond` flags alone.
//
// Deviations from the plan:
// the typed answers are mathcheck number fields; the circuit is the gate
// labelling of module 4 on a fixed layout of three gates, described in words
// instead of by a table; position 6 gives the benchmark as measured counts
// to match instead of a code run; positions 11 and 13 are choice and order
// items, and their written part is an "explain" question with key points.
// The counts of position 6 were measured by running the functions with a
// counter in the innermost loop; tests/csintro-final-exam.test.ts measures
// them again on every run.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, LabelItem, MatchItem, MathItem, OrderItem, QuizItem } from '../../../core/types';
import { GATE_LABELS } from '../m04/final';
import { codeEditor, mixedTab, type ExamEditor } from '../m14/exam-widget';
import { engineExamTask, lamProps, tmProps } from '../m14/tm';
import type { TmTaskSet } from '../m14/machines';
import type { LambdaTaskSet } from '../m16/defs';
import { examTask, mcq, options, type CsTask } from '../shared';
import {
  F_BEYOND, F_CUBE, F_DEC, F_GRAPH, F_LOAD, F_MAJ, F_NEG, F_NOR, F_SORT, F_SPEC, F_SUB, F_SWAP,
} from './final-tasks';

const id = (s: string) => `csintro.exam.final.${s}`;

// ── 1. overflow in a new width ──

const tc = (b: string) => (b[0] === '1' ? parseInt(b, 2) - 2 ** b.length : parseInt(b, 2));
const addBits = (a: string, b: string) => ((parseInt(a, 2) + parseInt(b, 2)) % 2 ** a.length).toString(2).padStart(a.length, '0');
const num = (n: number) => (n < 0 ? `−${-n}` : String(n));

function overflowItem(k: string, a: string, b: string): MathItem {
  const w = a.length;
  const s = addBits(a, b);
  const right = tc(s);
  const sum = tc(a) + tc(b);
  const unsigned = parseInt(s, 2);
  const mistakes = [
    ...(unsigned !== right ? [{ id: 'unsigned', answer: String(unsigned), why: bi(`${unsigned} получится, если прочитать биты ${s} как число без знака. В дополнительном коде старший бит ${w}-битного регистра весит −${2 ** (w - 1)}, поэтому ${s} означает ${num(right)}.`, `${unsigned} is what you get reading the bits ${s} as an unsigned number. In two’s complement the top bit of a ${w}-bit register weighs −${2 ** (w - 1)}, so ${s} means ${num(right)}.`) }] : []),
    ...(sum !== right && sum !== unsigned ? [{ id: 'true-sum', answer: String(sum), why: bi(`${num(sum)} — настоящая сумма ${num(tc(a))} и ${num(tc(b))}, но в ${w} битах помещаются числа только от −${2 ** (w - 1)} до ${2 ** (w - 1) - 1}: перенос из старшего разряда пропадает, и в регистре остаётся ${s}.`, `${num(sum)} is the real sum of ${num(tc(a))} and ${num(tc(b))}, but ${w} bits hold only numbers from −${2 ** (w - 1)} to ${2 ** (w - 1) - 1}: the carry out of the top place is lost, and the register keeps ${s}.`) }] : []),
  ];
  return {
    id: id(`overflow-${k}`),
    kind: 'math',
    prompt: bi(
      `Регистр шириной ${w} бит хранит целые числа в дополнительном коде. Процессор складывает в нём \`${a}\` и \`${b}\` и оставляет в регистре только ${w} младших битов суммы. Какое число в десятичной записи означает то, что осталось в регистре? Отрицательное число запишите со знаком минус.`,
      `A register ${w} bits wide holds integers in two’s complement. The processor adds \`${a}\` and \`${b}\` in it and keeps only the ${w} lowest bits of the sum in the register. What number in decimal does what is left in the register mean? Write a negative number with a minus sign.`),
    spec: { type: 'number', value: String(right), exact: true, mistakes },
    explain: bi(`Сумма битов даёт ${s}. ${s[0] === '1' ? `Старший бит равен 1, поэтому число отрицательное: ${parseInt(s, 2)} − ${2 ** w} = ${num(right)}.` : `Старший бит равен 0, поэтому число неотрицательное и равно ${right}.`} Настоящая сумма ${num(sum)} не помещается в ${w} бит: это переполнение.`, `The bits add up to ${s}. ${s[0] === '1' ? `The top bit is 1, so the number is negative: ${parseInt(s, 2)} − ${2 ** w} = ${num(right)}.` : `The top bit is 0, so the number is non-negative and equals ${right}.`} The real sum ${num(sum)} does not fit into ${w} bits: this is an overflow.`),
    concepts: ['csintro.overflow', 'csintro.twos-complement'],
  };
}

export const OVERFLOW_ITEMS: MathItem[] = [
  overflowItem('a', '011010', '001011'),
  overflowItem('b', '01101', '00110'),
  overflowItem('c', '1011000', '1100000'),
  overflowItem('d', '011111111', '000000001'),
];

// ── 2. UTF-8 by hand or a Hamming correction ──

function utf8Item(k: string, hex: string): MathItem {
  const bytes = hex.split(' ').map((x) => parseInt(x, 16));
  const cp = new TextDecoder().decode(new Uint8Array(bytes)).codePointAt(0)!;
  const whole = parseInt(hex.replace(/ /g, ''), 16);
  const lead = bytes.length === 2 ? '110' : '1110';
  return {
    id: id(`utf8-${k}`),
    kind: 'math',
    prompt: bi(
      `В файле в кодировке UTF-8 один знак записан байтами \`${hex}\` (шестнадцатеричная запись). Какой номер Unicode у этого знака? Введите его десятичной записью.`,
      `In a file in UTF-8 one character is written as the bytes \`${hex}\` (hexadecimal). What is the Unicode code point of this character? Type it in decimal.`),
    spec: {
      type: 'number', value: String(cp), exact: true,
      mistakes: [{ id: 'whole', answer: String(whole), why: bi(`${whole} — это все байты, прочитанные как одно число вместе со служебными битами. Номер знака составляют только биты после приставок ${lead} и 10.`, `${whole} is all the bytes read as one number together with the marker bits. The code point is made only of the bits after the prefixes ${lead} and 10.`) }],
    },
    explain: bi(`Первый байт начинается с ${lead}, значит знак занимает ${bytes.length} байта. Биты после приставок ${lead} и 10, записанные подряд, дают число ${cp.toString(2)}, то есть ${cp}.`, `The first byte starts with ${lead}, so the character takes ${bytes.length} bytes. The bits after the prefixes ${lead} and 10, written in a row, give ${cp.toString(2)}, that is ${cp}.`),
    concepts: ['csintro.utf8', 'csintro.unicode-code-point'],
  };
}

const HAM_RULE = bi('p1 проверяет позиции 1, 3, 5, 7, p2 проверяет позиции 2, 3, 6, 7, а p3 проверяет позиции 4, 5, 6, 7.', 'p1 checks positions 1, 3, 5, 7; p2 checks positions 2, 3, 6, 7; p3 checks positions 4, 5, 6, 7.');

function hammingItem(k: string, word: string): MathItem {
  const b = [...word].map(Number);
  let pos = 0;
  for (const [p, idx] of [[1, [1, 3, 5, 7]], [2, [2, 3, 6, 7]], [4, [4, 5, 6, 7]]] as [number, number[]][]) if (idx.reduce((s, i) => s + b[i - 1], 0) % 2) pos += p;
  const fixed = [...b];
  if (pos) fixed[pos - 1] ^= 1;
  const data = (xs: number[]) => [3, 5, 6, 7].map((i) => xs[i - 1]).join('');
  return {
    id: id(`hamming-${k}`),
    kind: 'math',
    prompt: bi(
      `Получатель кода Хэмминга (7,4) принял слово \`p1 p2 d1 p3 d2 d3 d4\` = \`${word}\`, и известно, что в пути перевернулся не больше чем один бит. ${HAM_RULE.ru} Какие четыре бита данных d1 d2 d3 d4 были отправлены? Введите четыре цифры подряд.`,
      `The receiver of the Hamming (7,4) code got the word \`p1 p2 d1 p3 d2 d3 d4\` = \`${word}\`, and at most one bit is known to have flipped on the way. ${HAM_RULE.en} Which four data bits d1 d2 d3 d4 were sent? Type the four digits in a row.`),
    spec: {
      type: 'number', value: data(fixed), exact: true,
      mistakes: [{ id: 'raw', answer: data(b), why: bi(`${data(b)} — биты данных принятого слова до исправления. Проверки с нечётным числом единиц указывают на позицию ${pos}, и этот бит нужно перевернуть.`, `${data(b)} are the data bits of the received word before correction. The checks with an odd count of ones point to position ${pos}, and that bit must be flipped.`) }],
    },
    explain: bi(`Нечётное число единиц дают проверки, номера которых в сумме равны ${pos}. Перевернув бит ${pos}, получаем слово ${fixed.join('')}, и его биты данных на позициях 3, 5, 6 и 7 равны ${data(fixed)}.`, `The checks with an odd count of ones have numbers adding up to ${pos}. Flipping bit ${pos} gives the word ${fixed.join('')}, whose data bits at positions 3, 5, 6 and 7 are ${data(fixed)}.`),
    concepts: ['csintro.hamming-code'],
  };
}

export const CODE_ITEMS: MathItem[] = [utf8Item('a', 'CE A9'), utf8Item('b', 'E2 86 92'), hammingItem('a', '1011110'), hammingItem('b', '0001001')];

// ── 3. a circuit from a description in words ──

function circuitItem(k: string, answer: [string, string, string], cond: Bi): LabelItem {
  return {
    id: id(`circuit-${k}`),
    kind: 'label',
    prompt: bi(
      `${cond.ru}\n\nСхема собрана из трёх вентилей: вентиль 1 получает входы A и B, вентиль 2 получает входы B и C, а вентиль 3 получает выходы вентилей 1 и 2 и выдаёт Y. Выберите для каждого вентиля его вид. Подходит только один набор.`,
      `${cond.en}\n\nThe circuit is made of three gates: gate 1 gets the inputs A and B, gate 2 gets the inputs B and C, and gate 3 gets the outputs of gates 1 and 2 and gives Y. Choose the kind of each gate. Exactly one set fits.`),
    diagram: {
      width: 420,
      height: 200,
      slots: [
        { id: 'g1', x: 30, y: 30, w: 120, h: 44, answer: answer[0], family: 'obj' },
        { id: 'g2', x: 30, y: 126, w: 120, h: 44, answer: answer[1], family: 'obj' },
        { id: 'g3', x: 260, y: 78, w: 120, h: 44, answer: answer[2], family: 'obj' },
      ],
      edges: [{ from: 'g1', to: 'g3' }, { from: 'g2', to: 'g3' }],
    },
    labels: GATE_LABELS.map((l) => ({ id: l.id, text: l.text })),
    concepts: ['csintro.logic-gate', 'csintro.truth-table'],
  };
}

/** The circuits; tests/csintro-final-exam.test.ts checks that each description fits exactly one set of gates. */
export const CIRCUITS: { k: string; answer: [string, string, string]; y: (a: number, b: number, c: number) => number; cond: Bi }[] = [
  { k: 'a', answer: ['and', 'xor', 'or'], y: (a, b, c) => (a & b) | (b ^ c),
    cond: bi('Насос в теплице включается (Y = 1), когда сработали оба датчика A и B или когда сработал только один из датчиков B и C.', 'The pump in a greenhouse switches on (Y = 1) when both sensors A and B have fired or when exactly one of the sensors B and C has fired.') },
  { k: 'b', answer: ['xor', 'or', 'and'], y: (a, b, c) => (a ^ b) & (b | c),
    cond: bi('Звонок звенит (Y = 1), когда нажата только одна из кнопок A и B и при этом нажата хотя бы одна из кнопок B и C.', 'A bell rings (Y = 1) when exactly one of the buttons A and B is pressed and at least one of the buttons B and C is pressed as well.') },
  { k: 'c', answer: ['xor', 'xor', 'or'], y: (a, b, c) => (a ^ b) | (b ^ c),
    cond: bi('Три датчика A, B и C измеряют одно и то же. Лампа рассогласования горит (Y = 1), когда показания датчиков не совпадают, а когда все три показания одинаковы, лампа погашена.', 'Three sensors A, B and C measure the same thing. A mismatch lamp is lit (Y = 1) when the readings of the sensors differ, and it is off when all three readings are the same.') },
  { k: 'd', answer: ['nand', 'nand', 'and'], y: (a, b, c) => (1 - (a & b)) & (1 - (b & c)),
    cond: bi('Станок разрешает пуск (Y = 1), когда не нажаты одновременно педали A и B и не нажаты одновременно педали B и C.', 'A machine allows a start (Y = 1) when the pedals A and B are not both pressed and the pedals B and C are not both pressed.') },
];

export const CIRCUIT_ITEMS: LabelItem[] = CIRCUITS.map((c) => circuitItem(c.k, c.answer, c.cond));

// ── 4. memory after a program with references and calls ──

interface MemSlot { id: string; answer: string }

function memItem(k: string, names: Bi, src: string, slots: MemSlot[], labels: LabelItem['labels']): LabelItem {
  return {
    id: id(`memory-${k}`),
    kind: 'label',
    prompt: bi(
      `Программа ниже выполнилась до конца. Подпишите, куда ведёт стрелка каждого имени: ${names.ru}.\n\n\`\`\`python\n${src}\`\`\``,
      `The program below has run to the end. Label where the arrow of each name leads: ${names.en}.\n\n\`\`\`python\n${src}\`\`\``),
    diagram: {
      width: 420,
      height: 70 + 75 * (slots.length - 1),
      slots: slots.map((s, i) => ({ id: s.id, x: 30, y: 10 + i * 75, w: 360, h: 60, answer: s.answer, family: 'process' as const })),
    },
    labels,
    concepts: ['csintro.reference', 'csintro.aliasing', 'csintro.heap-object'],
  };
}

export const MEMORY_ITEMS: LabelItem[] = [
  memItem('a', bi('сверху `a`, затем `b`, внизу `c`', '`a` at the top, then `b`, `c` at the bottom'),
    'def restock(shelf, extra):\n    shelf += extra\n    extra = [0]\n    return shelf\n\n\na = [1]\nb = [2]\nc = restock(a, b)\n',
    [{ id: 'a', answer: 'a1' }, { id: 'b', answer: 'b2' }, { id: 'c', answer: 'csame' }],
    [
      { id: 'a1', text: bi('a → первый список: [1, 2]', 'a → the first list: [1, 2]') },
      { id: 'b2', text: bi('b → второй список: [2]', 'b → the second list: [2]') },
      { id: 'csame', text: bi('c → тот же первый список, что у a', 'c → the same first list as a') },
      { id: 'aold', text: bi('a → первый список: [1]', 'a → the first list: [1]'), why: bi('`shelf += extra` меняет список на месте, а `shelf` и `a` указывают на один объект.', '`shelf += extra` changes the list in place, and `shelf` and `a` refer to one object.') },
      { id: 'cnew', text: bi('c → новый список: [1, 2]', 'c → a new list: [1, 2]'), why: bi('`+=` у списка не создаёт нового объекта, и функция возвращает тот же список, который получила.', '`+=` on a list makes no new object, and the function returns the same list it got.') },
      { id: 'bzero', text: bi('b → список [0]', 'b → the list [0]'), why: bi('`extra = [0]` привязывает к новому списку только локальное имя `extra`, а `b` по-прежнему указывает на [2].', '`extra = [0]` binds only the local name `extra` to a new list, and `b` still refers to [2].') },
    ]),
  memItem('b', bi('сверху `p`, затем `q`, внизу `r`', '`p` at the top, then `q`, `r` at the bottom'),
    'def tag(items):\n    items = items + ["x"]\n    items.append("y")\n    return items\n\n\np = ["a"]\nq = tag(p)\nr = q\nr.append("z")\n',
    [{ id: 'p', answer: 'p1' }, { id: 'q', answer: 'q2' }, { id: 'r', answer: 'rsame' }],
    [
      { id: 'p1', text: bi("p → первый список: ['a']", "p → the first list: ['a']") },
      { id: 'q2', text: bi("q → второй список: ['a', 'x', 'y', 'z']", "q → the second list: ['a', 'x', 'y', 'z']") },
      { id: 'rsame', text: bi('r → тот же второй список, что у q', 'r → the same second list as q') },
      { id: 'py', text: bi("p → первый список: ['a', 'y']", "p → the first list: ['a', 'y']"), why: bi("`items + ['x']` создаёт новый список, и `append` меняет уже его, а не список `p`.", "`items + ['x']` makes a new list, and `append` changes that one, not the list of `p`.") },
      { id: 'rown', text: bi("r → свой список: ['a', 'x', 'y', 'z']", "r → a list of its own: ['a', 'x', 'y', 'z']"), why: bi('`r = q` копирует ссылку, а не список.', '`r = q` copies the reference, not the list.') },
      { id: 'qold', text: bi("q → второй список: ['a', 'x', 'y']", "q → the second list: ['a', 'x', 'y']"), why: bi('`r.append("z")` меняет тот же список, на который указывает `q`.', '`r.append("z")` changes the same list that `q` refers to.') },
    ]),
  memItem('c', bi('сверху `order["items"]`, внизу `part["items"]`', '`order["items"]` at the top, `part["items"]` at the bottom'),
    'def split(order):\n    first = order["items"]\n    first.append("tape")\n    return {"items": first[:1]}\n\n\norder = {"items": ["glue"]}\npart = split(order)\n',
    [{ id: 'o', answer: 'o2' }, { id: 'p', answer: 'pnew' }],
    [
      { id: 'o2', text: bi("order[\"items\"] → первый список: ['glue', 'tape']", "order[\"items\"] → the first list: ['glue', 'tape']") },
      { id: 'pnew', text: bi("part[\"items\"] → второй список: ['glue']", "part[\"items\"] → the second list: ['glue']") },
      { id: 'oold', text: bi("order[\"items\"] → первый список: ['glue']", "order[\"items\"] → the first list: ['glue']"), why: bi('`first` — второе имя того же списка, поэтому `append` меняет список заказа.', '`first` is a second name of the same list, so `append` changes the order’s list.') },
      { id: 'psame', text: bi('part["items"] → тот же список, что у order["items"]', 'part["items"] → the same list as order["items"]'), why: bi('Срез `first[:1]` создаёт новый список.', 'The slice `first[:1]` makes a new list.') },
    ]),
  memItem('d', bi('сверху `grid`, затем `first`, внизу `empty`', '`grid` at the top, then `first`, `empty` at the bottom'),
    'def grow(rows):\n    for row in rows:\n        row.append(0)\n    rows = []\n    return rows\n\n\ngrid = [[1], [2]]\nfirst = grid[0]\nempty = grow(grid)\n',
    [{ id: 'g', answer: 'gout' }, { id: 'f', answer: 'fsame' }, { id: 'e', answer: 'enew' }],
    [
      { id: 'gout', text: bi('grid → внешний список с рядами [1, 0] и [2, 0]', 'grid → the outer list with the rows [1, 0] and [2, 0]') },
      { id: 'fsame', text: bi('first → тот же ряд, что grid[0]: [1, 0]', 'first → the same row as grid[0]: [1, 0]') },
      { id: 'enew', text: bi('empty → новый пустой список', 'empty → a new empty list') },
      { id: 'gempty', text: bi('grid → пустой список', 'grid → an empty list'), why: bi('`rows = []` привязывает к новому списку только локальное имя `rows`, а список `grid` остаётся прежним.', '`rows = []` binds only the local name `rows` to a new list, and the list of `grid` stays as it was.') },
      { id: 'fold', text: bi('first → ряд [1]', 'first → the row [1]'), why: bi('`row.append(0)` меняет сам ряд, а `first` указывает на тот же ряд.', '`row.append(0)` changes the row itself, and `first` refers to that same row.') },
      { id: 'egrid', text: bi('empty → тот же список, что у grid', 'empty → the same list as grid'), why: bi('Функция возвращает новый пустой список, к которому она привязала имя `rows`.', 'The function returns the new empty list it bound the name `rows` to.') },
    ]),
];

// ── 6. growth rates confirmed by a benchmark ──

/** Function name → its code and the measured counts of its innermost loop body at n = 1 000, 2 000 and 4 000 (re-measured by tests/csintro-final-exam.test.ts). */
export const GROWTH_FNS: Record<string, { code: string; counts: [number, number, number]; rate: Bi }> = {
  cut: { code: 'def cut(items):\n    left, right = 0, len(items)\n    while right - left > 1:\n        left = (left + right) // 2\n    return left\n', counts: [10, 11, 12], rate: bi('log n', 'log n') },
  peak: { code: 'def peak(items):\n    best = items[0]\n    for x in items:\n        if x > best:\n            best = x\n    return best\n', counts: [1000, 2000, 4000], rate: bi('n', 'n') },
  close_pairs: { code: 'def close_pairs(items):\n    close = 0\n    for i in range(len(items)):\n        for j in range(len(items)):\n            if abs(items[i] - items[j]) < 3:\n                close += 1\n    return close\n', counts: [1000000, 4000000, 16000000], rate: bi('n²', 'n²') },
  weighted: { code: 'def weighted(items):\n    total = 0\n    for x in items:\n        step = 1\n        while step < len(items):\n            total += x\n            step = step * 2\n    return total\n', counts: [10000, 22000, 48000], rate: bi('n log n', 'n log n') },
  spread: { code: 'def spread(items):\n    low = min(items)\n    high = 0\n    for x in items:\n        high = max(high, x)\n    for x in items:\n        low = min(low, x)\n    return high - low\n', counts: [2000, 4000, 8000], rate: bi('n', 'n') },
  width: { code: 'def width(items):\n    n = len(items)\n    digits = 0\n    while n > 0:\n        n = n // 10\n        digits += 1\n    return digits\n', counts: [4, 4, 4], rate: bi('log n', 'log n') },
  repeats: { code: 'def repeats(items):\n    same = 0\n    for i in range(len(items)):\n        for j in range(i):\n            if items[i] == items[j]:\n                same += 1\n    return same\n', counts: [499500, 1999000, 7998000], rate: bi('n²', 'n²') },
  layers: { code: 'def layers(items):\n    count = 0\n    size = len(items)\n    while size > 1:\n        for x in items:\n            count += 1\n        size = size // 2\n    return count\n', counts: [9000, 20000, 44000], rate: bi('n log n', 'n log n') },
};

const fmtRu = (n: number) => n.toLocaleString('en-US').replace(/,/g, '\u00a0');
const fmtEn = (n: number) => n.toLocaleString('en-US');
const WHY_RATE: Record<string, Bi> = {
  'log n': bi('Число шагов растёт на единицу или не растёт вовсе, когда n удваивается: это порядок log n.', 'The step count grows by one or not at all as n doubles: this is order log n.'),
  n: bi('Удвоение n удваивает число шагов: это порядок n.', 'Doubling n doubles the step count: this is order n.'),
  'n log n': bi('Удвоение n чуть больше чем удваивает число шагов: n раз повторяется цикл длиной около log n.', 'Doubling n a little more than doubles the step count: a loop of about log n steps runs n times.'),
  'n²': bi('Удвоение n учетверяет число шагов: цикл по n вложен в другой цикл по n.', 'Doubling n quadruples the step count: a loop over n is nested in another loop over n.'),
};

function growthItem(k: string, fns: [string, string, string]): MatchItem {
  const code = fns.map((f) => `\`\`\`python\n${GROWTH_FNS[f].code}\`\`\``).join('\n\n');
  return {
    id: id(`growth-${k}`),
    kind: 'match',
    prompt: bi(
      `Каждая из трёх функций получает список \`items\` длины n. Замер посчитал, сколько раз выполнилось тело самого внутреннего цикла при n = 1\u00a0000, 2\u00a0000 и 4\u00a0000. Сопоставьте каждой функции её замер.\n\n${code}`,
      `Each of the three functions gets a list \`items\` of length n. A benchmark counted how many times the body of the innermost loop ran at n = 1,000, 2,000 and 4,000. Match each function with its measurement.\n\n${code}`),
    pairs: fns.map((f) => {
      const g = GROWTH_FNS[f];
      return {
        id: f,
        left: `\`${f}\``,
        right: bi(g.counts.map(fmtRu).join(' → '), g.counts.map(fmtEn).join(' → ')),
        why: WHY_RATE[g.rate.en],
      };
    }),
    concepts: ['csintro.growth-rate', 'csintro.big-o', 'csintro.benchmark'],
  };
}

export const GROWTH_ITEMS: MatchItem[] = [
  growthItem('a', ['cut', 'peak', 'close_pairs']),
  growthItem('b', ['spread', 'weighted', 'repeats']),
  growthItem('c', ['width', 'layers', 'close_pairs']),
  growthItem('d', ['cut', 'spread', 'layers']),
];

// ── 9. strategy and class of a problem ──

export const STRATEGY_ITEMS: QuizItem[] = [
  mcq(id('strategy-a'),
    bi('Автомат выдаёт сдачу монетами достоинством 1, 3 и 4. Для любой суммы до 10\u00a0000 он должен выдать её наименьшим числом монет. Какой подход выбрать?', 'A machine gives change in coins of 1, 3 and 4. For any amount up to 10,000 it must give it in the fewest coins. Which approach should be chosen?'),
    options(
      [bi('Динамическое программирование по всем суммам', 'Dynamic programming over all the amounts'), bi('Жадный выбор на сумме 6 даёт 4 + 1 + 1, три монеты, а таблица лучших ответов для всех меньших сумм находит 3 + 3. Таблица заполняется за 3 × 10\u00a0000 шагов.', 'The greedy choice gives 4 + 1 + 1 for 6, three coins, while a table of the best answers for all the smaller amounts finds 3 + 3. The table fills in 3 × 10,000 steps.')],
      [bi('Жадный выбор: брать самую крупную монету', 'A greedy choice: take the largest coin'), bi('На сумме 6 жадный выбор даёт три монеты (4 + 1 + 1), хотя хватит двух (3 + 3).', 'For 6 the greedy choice gives three coins (4 + 1 + 1), though two (3 + 3) are enough.')],
      [bi('Перебор всех наборов монет, потому что эта задача NP-полная', 'Trying every set of coins, because the problem is NP-complete'), bi('Таблица решает задачу за время, пропорциональное сумме, а перебор наборов растёт экспоненциально.', 'A table solves the problem in time proportional to the amount, while trying the sets grows exponentially.')],
    ), { concepts: ['csintro.dynamic-programming', 'csintro.greedy'] }),
  mcq(id('strategy-b'),
    bi('Зал совещаний нужно отдать под наибольшее число встреч. У каждой заявки есть время начала и конца, и встречи в зале не должны пересекаться. Какой подход даёт наилучший ответ?', 'A meeting room must be given to the largest number of meetings. Each request has a start and an end time, and the meetings in the room must not overlap. Which approach gives the best answer?'),
    options(
      [bi('Брать встречу, которая раньше всех заканчивается', 'Take the meeting that ends the earliest'), bi('Встреча, которая раньше всех освобождает зал, оставляет больше всего времени остальным; этот жадный выбор доказуемо лучший и после сортировки заявок работает за n log n.', 'The meeting that frees the room first leaves the most time for the others; this greedy choice is provably the best and runs in n log n after sorting the requests.')],
      [bi('Брать самую короткую встречу', 'Take the shortest meeting'), bi('Короткая встреча [4, 7] пересекается с двумя встречами [1, 5] и [6, 10], которые друг другу не мешают, и выбор короткой оставит одну встречу вместо двух.', 'The short meeting [4, 7] overlaps both [1, 5] and [6, 10], which do not clash with each other, so choosing the short one leaves one meeting instead of two.')],
      [bi('Перебрать все наборы встреч, потому что жадный выбор тут всегда ошибается', 'Try every set of meetings, because a greedy choice always goes wrong here'), bi('Выбор встречи с самым ранним концом всегда даёт наилучший набор, поэтому перебор с его экспоненциальным временем не нужен.', 'Choosing the meeting with the earliest end always gives the best set, so trying everything, with its exponential time, is not needed.')],
    ), { concepts: ['csintro.greedy'] }),
  mcq(id('strategy-c'),
    bi('Курьеру нужен самый короткий объезд 60 адресов с возвратом на склад. Что верно про эту задачу?', 'A courier needs the shortest round of 60 addresses returning to the depot. What is true about this problem?'),
    options(
      [bi('Это задача коммивояжёра: быстрого точного алгоритма для неё не знают', 'It is the travelling salesman problem: no fast exact algorithm is known for it'), bi('Задача коммивояжёра NP-трудна, поэтому на практике строят маршрут эвристикой, например ближайшим соседом с распутыванием пересечений, и принимают почти лучший ответ.', 'The travelling salesman problem is NP-hard, so in practice the route is built by a heuristic, such as nearest neighbour with untangling of crossings, and an almost best answer is accepted.')],
      [bi('Алгоритм Дейкстры', 'Dijkstra’s algorithm'), bi('Дейкстра ищет кратчайший путь между двумя вершинами, а здесь нужен кратчайший обход всех адресов.', 'Dijkstra finds the shortest path between two vertices, while here the shortest round of all addresses is needed.')],
      [bi('Перебор всех порядков объезда, который закончится за несколько минут', 'Trying every order of the round, which will finish in a few minutes'), bi('Порядков объезда 59!/2, это число с 80 цифрами, и никакой компьютер их не переберёт.', 'There are 59!/2 orders of the round, a number with 80 digits, and no computer can try them all.')],
    ), { concepts: ['csintro.tsp', 'csintro.np-complete'] }),
  mcq(id('strategy-d'),
    bi('Система расписания получает 300 условий вида «x или не y или z» над 200 переменными, которые принимают значения «истина» и «ложь». Нужно найти значения, при которых выполнены все условия. Что верно?', 'A scheduling system gets 300 conditions of the form “x or not y or z” over 200 variables that take the values true and false. It must find values that satisfy all the conditions. What is true?'),
    options(
      [bi('Это задача SAT: проверить готовый ответ легко, а быстро найти его не умеют', 'It is the SAT problem: a ready answer is easy to check, but no one knows how to find one fast'), bi('SAT — первая задача, у которой доказана NP-полнота: предложенные значения проверяются за один проход по условиям, а быстрого алгоритма поиска не знают.', 'SAT is the first problem proved NP-complete: proposed values are checked in one pass over the conditions, but no fast algorithm for finding them is known.')],
      [bi('Это простая задача: хватит перебрать 2²⁰⁰ наборов', 'It is an easy problem: trying 2²⁰⁰ sets is enough'), bi('2²⁰⁰ наборов — это число с 61 цифрой, а такой перебор растёт экспоненциально с числом переменных.', '2²⁰⁰ sets is a number with 61 digits, and such a search grows exponentially with the number of variables.')],
      [bi('Задача неразрешима', 'The problem is undecidable'), bi('Наборов значений конечно много, поэтому перебор всегда заканчивается: задача разрешима, хотя и трудна.', 'There are finitely many sets of values, so trying them always ends: the problem is decidable, though hard.')],
    ), { concepts: ['csintro.sat', 'csintro.class-np'] }),
];

// ── 11. is a property of programs decidable ──

const HALT_RED = bi('Нельзя: к этому вопросу сводится проблема остановки', 'No: the halting problem reduces to this question');

export const DECIDE_ITEMS: QuizItem[] = [
  mcq(id('decide-a'),
    bi('Можно ли написать программу, которая по тексту любой программы на Python, запускаемой без входа, верно отвечает, напечатает ли та хоть что-нибудь?', 'Can one write a program that, given the text of any Python program run without input, answers correctly whether it prints anything at all?'),
    options(
      [HALT_RED, bi('По любой программе src строим новую: выполнить src, ничего не выводя на экран, а затем напечатать слово. Новая программа печатает что-то тогда и только тогда, когда src останавливается, поэтому проверка печати решала бы проблему остановки.', 'From any program src build a new one: run src printing nothing, then print a word. The new program prints something exactly when src halts, so a print checker would solve the halting problem.')],
      [bi('Можно: достаточно найти в тексте вызов `print`', 'Yes: it is enough to find a call of `print` in the text'), bi('Вызов может никогда не выполниться, а печатать можно и без слова `print`.', 'The call may never run, and one can print without the word `print`.')],
      [bi('Можно: запустить программу и ждать', 'Yes: run the program and wait'), bi('Если программа ничего не печатает и не останавливается, ожидание никогда не закончится ответом «не напечатает».', 'If the program prints nothing and never halts, the waiting never ends with the answer “it will not print”.')],
    ), { concepts: ['csintro.reduction-undecidability', 'csintro.halting-problem'] }),
  mcq(id('decide-b'),
    bi('Можно ли написать программу, которая по тексту любой программы на Python верно отвечает, больше ли в нём 100 строк?', 'Can one write a program that, given the text of any Python program, answers correctly whether it has more than 100 lines?'),
    options(
      [bi('Можно: это свойство текста, а не поведения', 'Yes: this is a property of the text, not of the behaviour'), bi('Строки можно посчитать, не запуская программу, и подсчёт всегда заканчивается. Неразрешимость касается того, что программа делает при запуске.', 'The lines can be counted without running the program, and the count always ends. Undecidability is about what a program does when run.')],
      [bi('Нельзя: по теореме Райса любое свойство программ неразрешимо', 'No: by Rice’s theorem every property of programs is undecidable'), bi('Теорема Райса говорит о свойствах того, что программа вычисляет, а число строк видно в тексте без запуска.', 'Rice’s theorem is about properties of what a program computes, while the number of lines is visible in the text without running it.')],
      [bi('Нельзя: к этому сводится проблема остановки', 'No: the halting problem reduces to this'), bi('Сведение требует, чтобы ответ зависел от того, остановится ли программа, а число строк от этого не зависит.', 'A reduction needs the answer to depend on whether the program halts, and the number of lines does not.')],
    ), { concepts: ['csintro.decidable', 'csintro.decision-problem'] }),
  mcq(id('decide-c'),
    bi('Можно ли написать программу, которая по тексту любой программы, запускаемой без входа, верно отвечает, остановится ли та не позже чем за миллион шагов?', 'Can one write a program that, given the text of any program run without input, answers correctly whether it halts within a million steps?'),
    options(
      [bi('Можно: выполнить не больше миллиона шагов', 'Yes: run at most a million steps'), bi('Достаточно выполнить программу шаг за шагом: если она остановилась за миллион шагов, ответ «да», а если нет, после миллионного шага ответ «нет». Предел делает вопрос разрешимым.', 'It is enough to run the program step by step: if it halted within a million steps, the answer is yes, and if not, the answer after the millionth step is no. The limit makes the question decidable.')],
      [bi('Нельзя: это и есть проблема остановки', 'No: this is exactly the halting problem'), bi('Проблема остановки спрашивает, остановится ли программа когда-нибудь; с пределом шагов ждать бесконечно не придётся.', 'The halting problem asks whether a program halts ever; with a step limit there is no endless wait.')],
      [bi('Нельзя: по тексту нельзя узнать число шагов', 'No: the number of steps cannot be found from the text'), bi('Число шагов узнаётся запуском, а запуск с пределом всегда заканчивается.', 'The number of steps is found by running, and a run with a limit always ends.')],
    ), { concepts: ['csintro.decidable', 'csintro.halting-problem'] }),
  mcq(id('decide-d'),
    bi('Можно ли написать программу, которая по тексту любой функции на Python с одним числовым параметром верно отвечает, завершается ли эта функция хотя бы на одном входе?', 'Can one write a program that, given the text of any Python function with one numeric parameter, answers correctly whether the function finishes on at least one input?'),
    options(
      [HALT_RED, bi('По программе src строим функцию f(x): она не смотрит на x и выполняет src. Тогда f завершается хоть на одном входе тогда и только тогда, когда src останавливается, и такая проверка решала бы проблему остановки.', 'From a program src build a function f(x) that ignores x and runs src. Then f finishes on some input exactly when src halts, and such a checker would solve the halting problem.')],
      [bi('Можно: вызвать функцию с числом 0', 'Yes: call the function with 0'), bi('Функция может не завершиться на 0 и завершиться на 1, а может не завершиться вовсе, и тогда вызов не закончится.', 'The function may not finish on 0 and finish on 1, or it may never finish, and then the call never ends.')],
      [bi('Можно: перебрать входы по очереди', 'Yes: try the inputs one by one'), bi('Входов бесконечно много, и если функция не завершается ни на одном, перебор с ожиданием никогда не даст ответа «нет».', 'There are infinitely many inputs, and if the function finishes on none, trying them and waiting never gives the answer no.')],
    ), { concepts: ['csintro.reduction-undecidability', 'csintro.halting-problem'] }),
];

// ── 13. from a line of Python to the machine ──

function orderItem(k: string, prompt: Bi, steps: [string, Bi][]): OrderItem {
  return { id: id(`trace-${k}`), kind: 'order', prompt, steps: steps.map(([sid, text]) => ({ id: sid, text })), concepts: ['csintro.bytecode', 'csintro.system-call', 'csintro.fetch-decode-execute'] };
}

export const TRACE_ITEMS: OrderItem[] = [
  orderItem('a',
    bi('Программа выполняет строку `urlopen("http://203.0.113.5/")` и скачивает страницу с сервера по этому IP-адресу. Расставьте события в том порядке, в котором они происходят.', 'A program runs the line `urlopen("http://203.0.113.5/")` and downloads a page from the server at that IP address. Put the events in the order in which they happen.'),
    [
      ['bytecode', bi('Интерпретатор переводит строку в байт-код, и его виртуальная машина выполняет команды этого байт-кода', 'The interpreter turns the line into bytecode, and its virtual machine runs the instructions of that bytecode')],
      ['syscall', bi('Процесс делает системный вызов и просит ядро отправить запрос HTTP по соединению TCP', 'The process makes a system call and asks the kernel to send an HTTP request over a TCP connection')],
      ['packets', bi('Ядро разбивает данные на пакеты с адресами отправителя и получателя', 'The kernel splits the data into packets with the addresses of the sender and the receiver')],
      ['routers', bi('Маршрутизаторы передают пакеты от сети к сети, пока те не дойдут до сервера', 'Routers pass the packets from network to network until they reach the server')],
      ['reply', bi('Сервер собирает пакеты по порядку и отправляет ответ, который проходит тот же путь назад', 'The server puts the packets in order and sends a reply that takes the same way back')],
    ]),
  orderItem('b',
    bi('Программа выполняет строку `log.write("ok\\n")` для открытого файла. Расставьте события в том порядке, в котором они происходят.', 'A program runs the line `log.write("ok\\n")` on an open file. Put the events in the order in which they happen.'),
    [
      ['bytecode', bi('Интерпретатор переводит строку в байт-код', 'The interpreter turns the line into bytecode')],
      ['vm', bi('Процессор выполняет машинные команды виртуальной машины Python, и она вызывает метод записи', 'The processor runs the machine instructions of the Python virtual machine, and it calls the write method')],
      ['syscall', bi('Процесс делает системный вызов записи и передаёт управление ядру', 'The process makes a write system call and hands control to the kernel')],
      ['fs', bi('Файловая система ядра решает, в какие блоки диска лягут новые байты', 'The kernel’s file system decides which disk blocks the new bytes go to')],
      ['disk', bi('Ядро передаёт данные устройству хранения, а процесс продолжает работу', 'The kernel hands the data to the storage device, and the process goes on')],
    ]),
  orderItem('c',
    bi('Программа выполняет строку `name = input()`, и человек набирает имя на клавиатуре. Расставьте события в том порядке, в котором они происходят.', 'A program runs the line `name = input()`, and a person types a name on the keyboard. Put the events in the order in which they happen.'),
    [
      ['call', bi('Виртуальная машина Python выполняет вызов `input`, и процесс делает системный вызов чтения', 'The Python virtual machine runs the call of `input`, and the process makes a read system call')],
      ['wait', bi('Ядро переводит процесс в ожидание, и планировщик отдаёт процессор другим процессам', 'The kernel puts the process into waiting, and the scheduler gives the processor to other processes')],
      ['keys', bi('Человек нажимает клавиши, и ядро получает набранные знаки', 'The person presses keys, and the kernel receives the typed characters')],
      ['wake', bi('После нажатия Enter ядро будит процесс, и планировщик снова даёт ему процессор', 'After Enter is pressed the kernel wakes the process, and the scheduler gives it the processor again')],
      ['bind', bi('Вызов `input` возвращает строку, и имя `name` привязывается к ней', 'The call of `input` returns a string, and the name `name` is bound to it')],
    ]),
  orderItem('d',
    bi('Программа выполняет строку `total = price * count`. Расставьте события в том порядке, в котором они происходят.', 'A program runs the line `total = price * count`. Put the events in the order in which they happen.'),
    [
      ['bytecode', bi('Интерпретатор переводит строку в байт-код с командой умножения', 'The interpreter turns the line into bytecode with a multiplication instruction')],
      ['fetch', bi('Виртуальная машина Python берёт из байт-кода очередную команду и выбирает код, который её выполняет', 'The Python virtual machine takes the next instruction from the bytecode and picks the code that carries it out')],
      ['load', bi('Процессор в цикле выборки и исполнения загружает значения из памяти в регистры', 'In its fetch and execute cycle the processor loads the values from memory into registers')],
      ['alu', bi('Арифметико-логическое устройство перемножает числа в регистрах', 'The arithmetic logic unit multiplies the numbers in the registers')],
      ['store', bi('Результат записывается в память, и имя `total` привязывается к новому объекту', 'The result is written to memory, and the name `total` is bound to the new object')],
    ]),
];

export const FINAL_EXAM_QUIZ: QuizItem[] = [...OVERFLOW_ITEMS, ...CODE_ITEMS, ...CIRCUIT_ITEMS, ...MEMORY_ITEMS, ...GROWTH_ITEMS, ...STRATEGY_ITEMS, ...DECIDE_ITEMS, ...TRACE_ITEMS];

// ── the practical blocks ──

interface Machine { set: TmTaskSet; title: Bi; prompt: Bi; inputs: string[] }
interface Definition { set: LambdaTaskSet; title: Bi; prompt: Bi; term: string }

const MACHINES: Machine[] = [
  { set: F_DEC, title: bi('Вычитание единицы', 'Subtracting one'),
    prompt: bi('На ленте записано двоичное число больше нуля, возможно с нулями в начале. Напишите машину Тьюринга, которая вычитает из него единицу, сохраняет число цифр и останавливается в состоянии `done`. `100` должно стать `011`, `1011` должно стать `1010`, а `1` должно стать `0`.', 'The tape holds a binary number greater than zero, possibly with leading zeros. Write a Turing machine that subtracts one from it, keeps the number of digits and halts in the state `done`. `100` must become `011`, `1011` must become `1010`, and `1` must become `0`.'),
    inputs: ['100', '1011', '1'] },
  { set: F_NEG, title: bi('Число с обратным знаком', 'The number with the opposite sign'),
    prompt: bi('На ленте записано число в дополнительном коде, и ширина регистра равна числу цифр. Напишите машину Тьюринга, которая заменяет его числом с обратным знаком в той же ширине и останавливается в состоянии `done`. Вспомните правило из модуля 2: инвертировать все биты и прибавить единицу; справа налево оно означает «оставить нули и первую единицу, а все биты левее перевернуть». `0110` должно стать `1010`, `0001` должно стать `1111`, а `0000` должно остаться `0000`.', 'The tape holds a number in two’s complement, and the register is as wide as the number of digits. Write a Turing machine that replaces it with the number of the opposite sign in the same width and halts in the state `done`. Recall the rule of module 2: invert all the bits and add one; from right to left it means “keep the zeros and the first one, and flip every bit to their left”. `0110` must become `1010`, `0001` must become `1111`, and `0000` must stay `0000`.'),
    inputs: ['0110', '0001', '0000'] },
  { set: F_SORT, title: bi('Буквы a перед буквами b', 'The letters a before the letters b'),
    prompt: bi('На ленте записана строка из букв `a` и `b`. Напишите машину Тьюринга, которая переставляет буквы так, чтобы все `a` стояли перед всеми `b`, и останавливается в состоянии `done`. `bab` должно стать `abb`, `bbaa` должно стать `aabb`, а пустая лента должна остаться пустой.', 'The tape holds a string of the letters `a` and `b`. Write a Turing machine that rearranges the letters so that all the `a` come before all the `b`, and halts in the state `done`. `bab` must become `abb`, `bbaa` must become `aabb`, and an empty tape must stay empty.'),
    inputs: ['bab', 'bbaa', ''] },
  { set: F_SUB, title: bi('Вычитание в единичной записи', 'Subtraction in unary'),
    prompt: bi('На ленте записаны два числа в единичной записи, разделённые знаком `-`, и первое не меньше второго. Напишите машину Тьюринга, которая оставляет на ленте их разность в той же записи и останавливается в состоянии `done`. `111-1` должно стать `11`, `11-` должно стать `11`, а `1-1` должно дать пустую ленту.', 'The tape holds two numbers in unary separated by the sign `-`, and the first is not less than the second. Write a Turing machine that leaves their difference on the tape in the same notation and halts in the state `done`. `111-1` must become `11`, `11-` must become `11`, and `1-1` must give an empty tape.'),
    inputs: ['111-1', '11-', '1-1'] },
];

const DEFINITIONS: Definition[] = [
  { set: F_NOR, title: bi('Ни то ни другое', 'Neither one nor the other'),
    prompt: bi('Определите в редукторе NOR так, чтобы `NOR p q` давало TRUE, только когда p и q оба равны FALSE, а во всех остальных случаях давало FALSE. Из библиотеки доступны только TRUE и FALSE.', 'Define NOR in the reducer so that `NOR p q` gives TRUE only when p and q are both FALSE, and FALSE in every other case. Only TRUE and FALSE are available from the library.'),
    term: 'NOR FALSE FALSE' },
  { set: F_CUBE, title: bi('Куб числа', 'The cube of a number'),
    prompt: bi('Определите в редукторе CUBE так, чтобы `CUBE n` давало n × n × n для чисел Чёрча. Из библиотеки доступно только MULT.', 'Define CUBE in the reducer so that `CUBE n` gives n × n × n for Church numerals. Only MULT is available from the library.'),
    term: 'CUBE 2' },
  { set: F_SWAP, title: bi('Пара наоборот', 'A pair the other way round'),
    prompt: bi('Определите в редукторе SWAP так, чтобы `SWAP (PAIR x y)` давало пару, в которой первым стоит y, а вторым стоит x. Из библиотеки доступны PAIR, FST, SND, TRUE и FALSE.', 'Define SWAP in the reducer so that `SWAP (PAIR x y)` gives a pair with y first and x second. PAIR, FST, SND, TRUE and FALSE are available from the library.'),
    term: 'FST (SWAP (PAIR 1 2))' },
  { set: F_MAJ, title: bi('Большинство из трёх', 'The majority of three'),
    prompt: bi('Определите в редукторе MAJ так, чтобы `MAJ a b c` давало TRUE, когда TRUE равны хотя бы два из трёх аргументов, и FALSE в остальных случаях. Из библиотеки доступны только TRUE и FALSE.', 'Define MAJ in the reducer so that `MAJ a b c` gives TRUE when at least two of the three arguments are TRUE, and FALSE otherwise. Only TRUE and FALSE are available from the library.'),
    term: 'MAJ TRUE FALSE TRUE' },
];

const codePrompt = (t: CsTask): Bi => t.prompt;

const editors: Record<string, ExamEditor> = {
  ...Object.fromEntries([...F_SPEC, ...F_LOAD, ...F_GRAPH, ...F_BEYOND].map((t) => [t.id, codeEditor(t)])),
  ...Object.fromEntries(MACHINES.map((x) => [x.set.task.id, { widget: 'tm' as const, props: tmProps(x.set, x) }])),
  ...Object.fromEntries(DEFINITIONS.map((x) => [x.set.task.id, { widget: 'lambda' as const, props: lamProps(x.set.task.id, x.set, x) }])),
};

const quizTask = (item: QuizItem, pool: string, weight: number, critical = false): ExamTask => ({ id: item.id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item });

const DOC_TOKEN: Record<string, string> = {
  [F_SPEC[0].id]: 'median', [F_SPEC[1].id]: 'fromisoformat', [F_SPEC[2].id]: 'pairwise', [F_SPEC[3].id]: 'groupby',
  [F_LOAD[0].id]: 'move_to_end', [F_LOAD[1].id]: 'accumulate', [F_LOAD[2].id]: 'frozenset', [F_LOAD[3].id]: 'casefold',
  [F_BEYOND[0].id]: 'zfill', [F_BEYOND[1].id]: 'prod', [F_BEYOND[2].id]: 'wrap', [F_BEYOND[3].id]: 'center',
};

export const EXAM_FINAL: Exam = {
  id: 'csintro.exam.final',
  block: 'csintro',
  kind: 'capstone',
  title: bi('Итоговый экзамен курса', 'The final exam of the course'),
  intro: bi(
    'Итоговый экзамен проверяет на новых задачах всё, чему учит курс: как машина хранит числа и текст, как собрать схему из вентилей, как ведёт себя память программы, как написать программу по условию и выбрать для неё структуру данных, как искать на графе, какие задачи трудны или вовсе неразрешимы, как написать машину Тьюринга и закодировать операцию функциями и что происходит в машине, когда выполняется строка Python. В экзамене четырнадцать заданий, и каждое выпадает в одном из четырёх вариантов, поэтому пересдача через сутки даёт другие задачи. Программы, машины и определения пишутся в блоках над списком заданий, а проверка запускает их на скрытых входах, часть которых выбирается случайно. В трёх заданиях с кодом нужна функция стандартной библиотеки, которой не было в курсе: её описание есть во встроенной справке и в справке Python. Пять заданий обязательны: кодирование текста или исправление ошибки, память программы, программа по условию, структура данных под нагрузку и машина Тьюринга. Без них экзамен не засчитывается, даже если остальные задания решены. Чтобы сдать, нужно набрать 70 баллов из 100. Экзамен рассчитан на два часа, но время только записывается в протокол.',
    'The final exam checks on new tasks everything the course teaches: how a machine stores numbers and text, how to build a circuit of gates, how a program’s memory behaves, how to write a program from a specification and choose a data structure for it, how to search a graph, which problems are hard or not decidable at all, how to write a Turing machine and encode an operation with functions, and what happens in the machine when a line of Python runs. The exam has fourteen tasks, and each comes in one of four variants, so a retake a day later gives other tasks. Programs, machines and definitions are written in the blocks above the list of tasks, and the check runs them on hidden inputs, some of them chosen at random. Three code tasks need a standard library function the course has not covered: it is described in the built-in help and in the Python documentation. Five tasks are required: encoding text or correcting an error, a program’s memory, a program from a specification, a data structure under load and the Turing machine. Without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100. The exam is meant for two hours, but the time only goes into the record.'),
  minutes: 120,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: mixedTab(editors, [
    bi('Если ответ в задании — число, его вводят в поле под заданием, а отрицательное число пишут со знаком минус.', 'Tasks answered with a number are typed into the task’s field; a negative number is written with a minus sign.'),
    bi('Встроенную справку Python можно вызвать в самом редакторе: команда `help(abs)` печатает описание функции `abs`.', 'You can call Python’s built-in help in the editor itself: `help(abs)` prints the description of the function `abs`.'),
  ]),
  tasks: [
    ...OVERFLOW_ITEMS.map((x) => quizTask(x, 'overflow', 6)),
    ...CODE_ITEMS.map((x) => quizTask(x, 'code', 7, true)),
    ...CIRCUIT_ITEMS.map((x) => quizTask(x, 'circuit', 6)),
    ...MEMORY_ITEMS.map((x) => quizTask(x, 'memory', 8, true)),
    ...F_SPEC.map((t) => examTask(t, { weight: 12, critical: true, pool: 'spec', prompt: codePrompt(t), concepts: ['csintro.function', 'csintro.test-case'], solutionTokens: [DOC_TOKEN[t.id]] })),
    ...GROWTH_ITEMS.map((x) => quizTask(x, 'growth', 8)),
    ...F_LOAD.map((t) => examTask(t, { weight: 12, critical: true, pool: 'load', prompt: codePrompt(t), concepts: ['csintro.data-structure', 'csintro.hash-table', 'csintro.growth-rate'], solutionTokens: [DOC_TOKEN[t.id]] })),
    ...F_GRAPH.map((t) => examTask(t, { weight: 8, pool: 'graph', prompt: codePrompt(t), concepts: ['csintro.graph', 'csintro.bfs', 'csintro.dijkstra'] })),
    ...STRATEGY_ITEMS.map((x) => quizTask(x, 'strategy', 6)),
    ...MACHINES.map((x) => engineExamTask('tm', x.set.task.id, x.title, { weight: 9, critical: true, pool: 'machine', prompt: x.prompt, concepts: ['csintro.turing-machine'] })),
    ...DECIDE_ITEMS.map((x) => quizTask(x, 'decide', 6)),
    ...DEFINITIONS.map((x) => engineExamTask('lambda', x.set.task.id, x.title, { weight: 5, pool: 'church', prompt: x.prompt, concepts: ['csintro.church-numeral', 'csintro.church-boolean'] })),
    ...TRACE_ITEMS.map((x) => quizTask(x, 'trace', 5)),
    ...F_BEYOND.map((t) => examTask(t, { weight: 2, beyond: true, pool: 'beyond', prompt: codePrompt(t), concepts: ['csintro.function'], solutionTokens: [DOC_TOKEN[t.id]] })),
  ],
  explain: [
    {
      id: 'csintro.final.x-decide',
      prompt: bi(
        'Объясните, почему никакая программа не может по тексту любой программы ответить, напечатает ли та что-нибудь, а ответить, напечатает ли она что-нибудь за первый миллион шагов, может.',
        'Explain why no program can tell from the text of any program whether it prints anything, while it can tell whether it prints anything within the first million steps.'),
      keyPoints: [
        bi('Если бы такая проверка существовала, ею можно было бы решить проблему остановки: по программе src строится новая, которая выполняет src, ничего не печатая, а потом печатает слово.', 'If such a checker existed, it would solve the halting problem: from a program src one builds a new one that runs src printing nothing and then prints a word.'),
        bi('Новая программа печатает что-то тогда и только тогда, когда src останавливается, а проблема остановки неразрешима, значит, и проверка печати невозможна.', 'The new program prints something exactly when src halts, and the halting problem is undecidable, so the print checker is impossible too.'),
        bi('С пределом в миллион шагов программу можно просто выполнить: запуск с пределом всегда заканчивается, и по нему виден ответ.', 'With a limit of a million steps the program can simply be run: a run with a limit always ends, and it shows the answer.'),
        bi('Неразрешимость возникает из вопроса о поведении «когда-нибудь», на который ожидание не может ответить «нет».', 'Undecidability comes from a question about behaviour “ever”, to which waiting cannot answer no.'),
      ],
    },
    {
      id: 'csintro.final.x-trace',
      prompt: bi(
        'Объясните, что происходит в машине, когда программа на Python выполняет `print("готово")`, от текста программы до букв на экране: что делают интерпретатор, процессор и операционная система.',
        'Explain what happens in the machine when a Python program runs `print("done")`, from the text of the program to the letters on the screen: what the interpreter, the processor and the operating system do.'),
      keyPoints: [
        bi('Интерпретатор разбирает текст программы и переводит строку в байт-код, а его виртуальная машина выполняет команды байт-кода.', 'The interpreter parses the program’s text and turns the line into bytecode, and its virtual machine runs the bytecode instructions.'),
        bi('Сама виртуальная машина — это машинный код, который процессор выполняет в цикле выборки, декодирования и исполнения.', 'The virtual machine itself is machine code that the processor runs in its fetch, decode and execute cycle.'),
        bi('Строку знаков `print` кодирует в байты и через системный вызов записи передаёт ядру операционной системы.', '`print` encodes the string into bytes and hands them to the kernel of the operating system through a write system call.'),
        bi('Ядро передаёт байты терминалу, и тот рисует буквы; программа сама не обращается к экрану напрямую.', 'The kernel passes the bytes to the terminal, which draws the letters; the program never reaches the screen directly.'),
      ],
    },
    {
      id: 'csintro.final.x-structure',
      prompt: bi(
        'Объясните, почему для кеша последних страниц на сотни тысяч запросов список не годится, а упорядоченный словарь годится, и как это видно на замере с удвоением входа.',
        'Explain why a list will not do for a cache of the latest pages over hundreds of thousands of requests while an ordered dictionary will, and how this shows in a benchmark that doubles the input.'),
      keyPoints: [
        bi('Проверка `page in cache` и удаление из списка просматривают элементы по очереди, так что каждый запрос стоит порядка размера кеша.', 'The check `page in cache` and removal from a list look through the elements one by one, so each request costs on the order of the cache size.'),
        bi('Словарь находит ключ по хеш-функции в среднем за постоянное время, а упорядоченный словарь ещё и помнит порядок, поэтому перенос в конец и удаление самого старого тоже быстрые.', 'A dictionary finds a key by its hash function in constant time on average, and an ordered dictionary also keeps the order, so moving to the end and removing the oldest are fast too.'),
        bi('Со списком число операций растёт как произведение числа запросов на размер кеша, а со словарём растёт как число запросов.', 'With a list the operation count grows as the number of requests times the cache size, and with a dictionary it grows as the number of requests.'),
        bi('Если удвоить и запросы, и размер кеша, то со списком операций станет примерно вчетверо больше, а со словарём примерно вдвое.', 'If both the requests and the cache size double, the list takes about four times as many operations, and the dictionary about twice as many.'),
      ],
    },
  ],
};
