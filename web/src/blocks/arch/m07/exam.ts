// The exam of module 7 (plan §6, module 7): build a block from a spec (one of
// three, critical, checked by the logic engine: a signed comparison, a
// subtractor with a borrow flag, a saturating incrementer), predict the flags
// of five additions, take an IEEE 754 number apart by its bits, and, beyond
// the course, explain round to nearest even from an open description of the
// standard.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import type { Inputs } from '../../../engine/logic/spec';
import { mcq, options } from '../m02/kit';

const PALETTE = ['not', 'and', 'or', 'xor', 'nand', 'nor', 'mux', 'split', 'merge', 'const', 'chip:ADD4', 'chip:ADDSUB4', 'chip:ALU4', 'chip:FA', 'chip:HA'];

const examEditor = (id: string, spec: string, task: Bi, phoneRows: Inputs[]): LogicEditorProps => ({
  id, spec, task, noDemo: true, phoneTask: 'table', phoneRows, palette: PALETTE, library: ['ADD4', 'ADDSUB4', 'ALU4', 'FA', 'HA'],
});

export const CMP_EDITOR = examEditor('arch.m07.x.cmp4', 'arch.m07.cmp4', bi(
  'Соберите блок сравнения двух четырёхразрядных чисел со знаком в дополнительном коде: выход lt равен 1, когда a < b, а выход eq равен 1, когда a = b.',
  'Build a block that compares two 4-bit signed numbers in two’s complement: output lt is 1 when a < b, and output eq is 1 when a = b.',
), [{ a: 3, b: 5 }, { a: 5, b: 3 }, { a: 15, b: 1 }, { a: 1, b: 15 }, { a: 8, b: 7 }, { a: 6, b: 6 }]);

export const BORROW_EDITOR = examEditor('arch.m07.x.borrow4', 'arch.m07.borrow4', bi(
  'Соберите четырёхразрядный вычитатель с флагом заимствования: выход d = a − b по модулю 16, а выход borrow равен 1, когда a < b как числа без знака, то есть вычитанию понадобился заём.',
  'Build a 4-bit subtractor with a borrow flag: output d = a − b modulo 16, and output borrow is 1 when a < b as unsigned numbers, that is when the subtraction needed a borrow.',
), [{ a: 9, b: 4 }, { a: 4, b: 9 }, { a: 0, b: 1 }, { a: 7, b: 7 }, { a: 15, b: 0 }, { a: 8, b: 12 }]);

export const SATINC_EDITOR = examEditor('arch.m07.x.satinc4', 'arch.m07.satinc4', bi(
  'Соберите четырёхразрядный инкрементор с насыщением: выход y = a + 1, но при a = 15 выход остаётся 15, а не переходит через ноль.',
  'Build a 4-bit saturating incrementer: output y = a + 1, but at a = 15 the output stays 15 instead of wrapping round to zero.',
), [{ a: 0 }, { a: 7 }, { a: 9 }, { a: 14 }, { a: 15 }]);

const BLOCKS: { id: string; editor: LogicEditorProps; label: Bi; solution: Bi }[] = [
  {
    id: 'cmp4', editor: CMP_EDITOR,
    label: bi('Блок сравнения прошёл проверку на всех 256 парах.', 'The comparison block passed the check on all 256 pairs.'),
    solution: bi('Вычитатель ADDSUB4 считает a − b; lt = N ⊕ V, где N — старший разряд разности, а V = 1, когда знаки a и b различаются и знак разности не совпадает со знаком a. Выход eq даёт вентиль ИЛИ-НЕ всех разрядов разности.', 'The ADDSUB4 subtractor computes a − b; lt = N ⊕ V, where N is the top bit of the difference and V = 1 when the signs of a and b differ and the sign of the difference differs from the sign of a. eq is a NOR of all the bits of the difference.'),
  },
  {
    id: 'borrow4', editor: BORROW_EDITOR,
    label: bi('Вычитатель прошёл проверку на всех 256 парах.', 'The subtractor passed the check on all 256 pairs.'),
    solution: bi('ADDSUB4 с sub = 1 даёт d = a + ¬b + 1, а его перенос cout равен 1, когда заёма не было. Поэтому borrow = ¬cout: один вентиль НЕ.', 'ADDSUB4 with sub = 1 gives d = a + ¬b + 1, and its carry cout is 1 when there was no borrow. So borrow = ¬cout: one NOT gate.'),
  },
  {
    id: 'satinc4', editor: SATINC_EDITOR,
    label: bi('Инкрементор прошёл проверку на всех 16 входах.', 'The incrementer passed the check on all 16 inputs.'),
    solution: bi('ADD4 прибавляет 1 (b = 0, cin = 1); его перенос cout равен 1 только при a = 15. Мультиплексор по cout выбирает между суммой и константой 15.', 'ADD4 adds 1 (b = 0, cin = 1); its carry cout is 1 only at a = 15. A multiplexer chooses between the sum and the constant 15 by cout.'),
  },
];

/** Five additions in 4 or 8 bits: the module test recomputes every right option from arith.ts. */
export const FLAG_CASES: { id: string; w: number; a: number; b: number; right: string; slot: number }[] = [
  { id: 'f1', w: 4, a: 0b0111, b: 0b0001, right: 'VN', slot: 0 },
  { id: 'f2', w: 4, a: 0b1111, b: 0b0001, right: 'CZ', slot: 1 },
  { id: 'f3', w: 4, a: 0b1000, b: 0b1000, right: 'CVZ', slot: 2 },
  { id: 'f4', w: 8, a: 0xf0, b: 0x20, right: 'C', slot: 3 },
  { id: 'f5', w: 8, a: 0x30, b: 0x40, right: 'none', slot: 0 },
];

const FLAG_TEXT: Record<string, Bi> = {
  VN: bi('V и N', 'V and N'), CZ: bi('C и Z', 'C and Z'), CVZ: bi('C, V и Z', 'C, V and Z'), C: bi('только C', 'only C'), N: bi('только N', 'only N'), none: bi('никакие', 'none'),
};

const WHY: Record<string, Bi> = {
  f1: bi('0111 + 0001 = 1000: со знаком 7 + 1 = 8 не помещается, и слово читается как −8, поэтому V = 1 и N = 1; переноса из старшего разряда нет.', '0111 + 0001 = 1000: signed, 7 + 1 = 8 does not fit, and the word reads as −8, so V = 1 and N = 1; there is no carry out of the top bit.'),
  f2: bi('1111 + 0001 = 1 0000: перенос уходит за край, C = 1, а в четырёх разрядах остался ноль, Z = 1. Со знаком это −1 + 1 = 0, переполнения нет.', '1111 + 0001 = 1 0000: the carry goes over the edge, C = 1, and zero is left in four bits, Z = 1. Signed, this is −1 + 1 = 0, no overflow.'),
  f3: bi('1000 + 1000 = 1 0000: C = 1 и Z = 1, а со знаком −8 + (−8) = −16 не помещается, и два отрицательных слагаемых дали неотрицательный ноль, V = 1.', '1000 + 1000 = 1 0000: C = 1 and Z = 1, and signed, −8 + (−8) = −16 does not fit: two negative addends gave a non-negative zero, V = 1.'),
  f4: bi('0xF0 + 0x20 = 0x110: перенос из старшего разряда, C = 1, в байте осталось 0x10. Со знаком −16 + 32 = 16, всё верно.', '0xF0 + 0x20 = 0x110: a carry out of the top bit, C = 1, and 0x10 is left in the byte. Signed, −16 + 32 = 16, which is right.'),
  f5: bi('0x30 + 0x40 = 0x70: 48 + 64 = 112 помещается и без знака, и со знаком, старший разряд 0. Ни один флаг не поднят.', '0x30 + 0x40 = 0x70: 48 + 64 = 112 fits both unsigned and signed, and the top bit is 0. No flag rises.'),
};

const show = (w: number, x: number) => (w === 4 ? x.toString(2).padStart(4, '0') : `0x${x.toString(16).toUpperCase().padStart(2, '0')}`);

export const FLAG_ITEMS: QuizItem[] = FLAG_CASES.map((c) => {
  const keys = ['VN', 'CZ', 'CVZ', 'C', 'N', 'none'];
  const right = c.right;
  const wrong = keys.filter((k) => k !== right).slice(0, 3);
  return mcq(
    `arch.m07.x.${c.id}`,
    bi(`${c.w}-разрядный сумматор складывает ${show(c.w, c.a)} и ${show(c.w, c.b)}. Какие флаги из C, V, N, Z поднимутся?`, `A ${c.w}-bit adder adds ${show(c.w, c.a)} and ${show(c.w, c.b)}. Which of the flags C, V, N, Z will rise?`),
    options([FLAG_TEXT[right], WHY[c.id]], ...wrong.map((k): [Bi, Bi] => [FLAG_TEXT[k], WHY[c.id]])),
    { concepts: ['arch.flags', 'arch.twos-complement', 'arch.unsigned-overflow'], slot: c.slot },
  );
});

export const DECODE_X: QuizItem = mcq(
  'arch.m07.x.decode',
  bi('Тридцать два разряда числа одинарной точности IEEE 754 записаны как 0xC1200000. Какое это число?', 'The thirty-two bits of an IEEE 754 single-precision number are written as 0xC1200000. Which number is it?'),
  options(
    ['−10', bi('0xC1200000 = 1 10000010 0100…0: знак −, порядок 130 − 127 = 3, мантисса 1.01₂ = 1,25. Значение −1,25 × 2³ = −10.', '0xC1200000 = 1 10000010 0100…0: sign −, exponent 130 − 127 = 3, mantissa 1.01₂ = 1.25. The value is −1.25 × 2³ = −10.')],
    ['10', bi('Старшая цифра 0xC = 1100, и её первый разряд — знак, равный 1.', 'The top digit 0xC = 1100, and its first bit is the sign, equal to 1.')],
    ['−2.5', bi('Так выйдет, если взять порядок 1 вместо 3: записанный порядок 1000 0010 = 130, а смещение 127.', 'This is what you get with an exponent of 1 instead of 3: the stored exponent 1000 0010 = 130, and the bias is 127.')],
    ['−0.25', bi('0,25 — это дробь мантиссы без скрытой единицы и без порядка.', '0.25 is the fraction of the mantissa without the hidden one and without the exponent.')],
  ),
  { concepts: ['arch.ieee754', 'arch.hex'], slot: 1 },
);

export const EVEN_X: QuizItem = mcq(
  'arch.m07.x.even',
  bi(
    'Этого не было в курсе подробно. IEEE 754 по умолчанию округляет к ближайшему числу формата, а при ничьей выбирает режим «к ближайшему чётному». По открытому описанию стандарта в статье Голдберга «What Every Computer Scientist Should Know About Floating-Point Arithmetic»: зачем при ничьей округлять к чётному, а не всегда вверх, как учат в школе?',
    'This was not covered in detail in the course. By default IEEE 754 rounds to the nearest number of the format, and on a tie it uses the mode “to nearest even”. By the open description of the standard in Goldberg’s paper “What Every Computer Scientist Should Know About Floating-Point Arithmetic”: why round to even on a tie, instead of always up as taught at school?',
  ),
  options(
    [bi('Округление вверх при каждой ничьей сдвигает результаты в одну сторону, а округление к чётному идёт вверх и вниз поровну, и ошибки не накапливаются', 'Rounding up on every tie pushes results one way, while rounding to even goes up and down equally often, so the errors do not pile up'), bi('Голдберг объясняет, что число, которое оканчивается на 5, стоит посередине между двумя вариантами, поэтому его разумно округлять вниз в половине случаев и вверх в другой половине. Округление к чётному даёт такое поведение: 12,5 округляется к 12, потому что 2 чётное. Голдберг приводит довод Райзера и Кнута: если много раз прибавлять и вычитать одно и то же число с округлением вверх, результат постепенно уходит вверх, а при округлении к чётному этого не происходит.', 'Goldberg explains that a number ending in 5 lies halfway between two roundings, so it makes sense to round it down half the time and up the other half. Round to even gives this behaviour: 12.5 rounds to 12 because 2 is even. Goldberg cites the argument of Reiser and Knuth: if the same number is added and subtracted many times with rounding up, the result gradually drifts upward, while with round to even this cannot happen.')],
    [bi('Чётные числа формат хранит точно, а нечётные приближённо', 'The format stores even numbers exactly and odd ones approximately'), bi('Все числа формата хранятся точно; «чётное» здесь значит, что последний разряд мантиссы равен 0.', 'Every number of the format is stored exactly; “even” here means that the last bit of the mantissa is 0.')],
    [bi('Так дешевле схема: к чётному округлять проще, чем вверх', 'The circuit is cheaper: rounding to even is simpler than rounding up'), bi('Схема округления к чётному не проще, она следит ещё и за последним разрядом. Выбор сделан ради точности вычислений.', 'A round-to-even circuit is not simpler, since it also watches the last bit. The choice was made for the accuracy of computations.')],
  ),
  { concepts: ['arch.ieee754'], slot: 0 },
);

const tasks: ExamTask[] = [
  ...BLOCKS.map((b): ExamTask => ({
    id: `block-${b.id}`,
    weight: 40,
    critical: true,
    pool: 'block',
    kind: 'real',
    real: {
      prompt: b.editor.task!,
      concepts: ['arch.twos-complement', 'arch.full-adder', 'arch.flags'],
      goals: [{ id: b.id, label: b.label, on: b.editor.id, check: { when: `logic.passed has '${b.editor.spec}'` } }],
      solution: b.solution,
    },
  })),
  ...FLAG_ITEMS.map((item, i): ExamTask => ({ id: `flags-${i + 1}`, weight: 6, kind: 'quiz', item })),
  { id: 'decode', weight: 20, kind: 'quiz', item: DECODE_X },
  { id: 'even', weight: 10, beyond: true, kind: 'quiz', item: EVEN_X },
];

const explain: ExamExplain[] = [
  {
    id: 'arch.m07.x-explain-store',
    prompt: bi('Счётчик склада в одном байте со знаком показал −56 коробок после того, как к 100 коробкам привезли ещё 100. Объясните, что произошло в сумматоре и как это можно было заметить.', 'A warehouse counter in one signed byte showed −56 boxes after another 100 boxes arrived on top of 100. Explain what happened in the adder and how it could have been noticed.'),
    keyPoints: [
      bi('Байт со знаком хранит числа от −128 до 127, а 200 в него не помещается: сумма 1100 1000 читается в дополнительном коде как −56.', 'A signed byte holds the numbers −128 to 127, and 200 does not fit: the sum 1100 1000 reads in two’s complement as −56.'),
      bi('Оба слагаемых положительны, а результат отрицателен, поэтому сумматор поднял флаг переполнения V; программа могла его проверить или взять слово шире.', 'Both addends are positive and the result is negative, so the adder raised the overflow flag V; the program could have checked it or taken a wider word.'),
    ],
  },
  {
    id: 'arch.m07.x-explain-carry',
    prompt: bi('Объясните, почему 32-разрядный сумматор с последовательным переносом медленный и как ускоренный перенос сокращает его задержку.', 'Explain why a 32-bit ripple-carry adder is slow and how carry lookahead cuts its delay.'),
    keyPoints: [
      bi('Перенос каждого разряда ждёт перенос соседа, поэтому в худшем случае он проходит все 32 разряда, и задержка растёт вместе с шириной.', 'The carry of each place waits for its neighbour’s carry, so in the worst case it passes all 32 places, and the delay grows with the width.'),
      bi('Сигналы g = a·b и p = a ⊕ b позволяют записать каждый перенос суммой произведений и вычислить все переносы сразу, группами, за число уровней, растущее как логарифм ширины.', 'The signals g = a·b and p = a ⊕ b let every carry be written as a sum of products and all carries be computed at once, in groups, in a number of levels that grows as the logarithm of the width.'),
    ],
  },
];

export const EXAM_M07: Exam = {
  id: 'arch.exam.m07',
  block: 'arch',
  title: bi('Экзамен модуля 7', 'Module 7 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы строить арифметику из вентилей и читать числа так, как их хранит железо. Первое задание даёт один блок из трёх, и его схему вы собираете в редакторе по спецификации; это задание обязательно, без него экзамен не засчитывается. Затем вы предскажете флаги в пяти сложениях и разберёте число IEEE 754 по разрядам, а последнее задание выходит за пределы курса, и ответ на него есть в открытом описании стандарта. В конце вы объясните два вывода модуля своими словами. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can build arithmetic from gates and read numbers the way the hardware stores them. The first task gives one block of three, and you build its circuit in the editor from a spec; this task is required, and without it the exam does not count. Then you predict the flags of five additions and take an IEEE 754 number apart by its bits, and the last task goes beyond the course, with its answer in an open description of the standard. At the end you explain two conclusions of the module in your own words. To pass you need 70 points out of 100.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'docs.oracle.com', 'archive.org', 'ti.com'],
  inTab: {
    widget: 'logic.exam',
    props: { editors: Object.fromEntries(BLOCKS.map((b) => [`block-${b.id}`, b.editor])) },
  },
  tasks,
  explain,
};

export const M07_EXAMS: Exam[] = [EXAM_M07];
export { BLOCKS };
