// The final lesson of module 4 (csintro.m04.final): a quiz of five items on
// the whole module, and the placement items of the module.

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const STEPS_BUG_CODE = 'p = False\nd = True\nm = False\ng = False\nprint(not (g or not (p and d)) or not (g or not m))\nprint((not g and not not (p and d)) or (not g and not not m))\nprint((not g and (p and d)) or (not g and m))\nprint(not g or ((p and d) or m))\n';

/** The full adder built from two half adders: slots 1–5, edges between gates. */
export const FULL_ADDER_DIAGRAM = {
  width: 520,
  height: 240,
  slots: [
    { id: 'x1', x: 30, y: 30, w: 120, h: 44, answer: 'xor', family: 'obj' as const },
    { id: 'a1', x: 30, y: 160, w: 120, h: 44, answer: 'and', family: 'obj' as const },
    { id: 'x2', x: 210, y: 30, w: 120, h: 44, answer: 'xor', family: 'obj' as const },
    { id: 'a2', x: 210, y: 110, w: 120, h: 44, answer: 'and', family: 'obj' as const },
    { id: 'o1', x: 380, y: 150, w: 120, h: 44, answer: 'or', family: 'obj' as const },
  ],
  edges: [{ from: 'x1', to: 'x2' }, { from: 'x1', to: 'a2' }, { from: 'a1', to: 'o1' }, { from: 'a2', to: 'o1' }],
};

export const GATE_LABELS = [
  { id: 'and', text: bi('И', 'AND') },
  { id: 'or', text: bi('ИЛИ', 'OR') },
  { id: 'xor', text: bi('исключающее ИЛИ', 'XOR') },
  { id: 'nand', text: bi('И-НЕ', 'NAND'), why: bi('Вентиль И-НЕ в полном сумматоре не нужен: сумму в нём даёт исключающее ИЛИ, перенос даёт И, а два переноса объединяет ИЛИ.', 'A NAND gate is not needed in a full adder: the sum is XOR, the carry is AND, and OR joins the two carries.') },
];

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m04.f-predict', ask, 'print(not True or True and False)\nprint(not (True or True) and False)\n', {
    options: options('False\nFalse', ['True\nFalse', bi('В первой строке сначала вычисляются `not True` (False) и `True and False` (False), а False or False тоже даёт False, поэтому первая строка напечатает False.', 'In the first line `not True` (False) and `True and False` (False) are worked out first, and False or False is False.')], ['False\nTrue', bi('Во второй строке `not (True or True)` даёт False, а False and False тоже даёт False.', 'In the second line `not (True or True)` gives False, and False and False is False.')]),
    concepts: ['csintro.and-or-not', 'csintro.boolean-value'],
    key: true,
  }),
  {
    id: 'csintro.m04.f-steps-bug',
    kind: 'bugfind',
    lang: 'python',
    concepts: ['csintro.boolean-algebra-laws', 'csintro.de-morgan'],
    key: true,
    prompt: bi('Стажёр упрощал формулу правила света шаг за шагом и печатал каждый шаг. Все строки с `print` должны давать одинаковый ответ при любых значениях букв, но при p = False, d = True, m = False и g = False последняя строка напечатала другое. Где впервые нарушен закон?', 'An intern simplified the light rule step by step and printed each step. All the lines with `print` should give the same answer for any values of the letters, yet with p = False, d = True, m = False and g = False the last line printed something else. Where is a law broken for the first time?'),
    code: STEPS_BUG_CODE,
    bug: [8],
    why: {
      1: bi('Строка задаёт значение буквы p, закон здесь не применяется.', 'The line sets the value of p; no law is applied here.'),
      2: bi('Строка задаёт значение буквы d, закон здесь не применяется.', 'The line sets the value of d; no law is applied here.'),
      3: bi('Строка задаёт значение буквы m, закон здесь не применяется.', 'The line sets the value of m; no law is applied here.'),
      4: bi('Строка задаёт значение буквы g, закон здесь не применяется.', 'The line sets the value of g; no law is applied here.'),
      5: bi('В этой строке стоит исходная формула, и с ней сравниваются все шаги.', 'This is the starting formula; every step is compared with it.'),
      6: bi('Закон де Моргана применён верно: НЕ вошло в скобки, а ИЛИ сменилось на И.', 'De Morgan’s law is applied correctly: the NOT went into the brackets and OR changed to AND.'),
      7: bi('Двойное отрицание `not not` убрано верно, и таблица истинности от этого не изменилась.', 'The double negation `not not` is removed correctly, and the truth table has not changed.'),
      8: bi('Общую часть `not g` вынесли за скобки, но между ней и скобкой должно остаться И: `not g and ((p and d) or m)`. Здесь стоит ИЛИ, и при g = False формула становится истинной всегда.', 'The common part `not g` was taken out of the brackets, but AND must stay between it and the bracket: `not g and ((p and d) or m)`. Here there is OR, and with g = False the formula is always true.'),
    },
  },
  {
    id: 'csintro.m04.f-full-adder',
    kind: 'label',
    concepts: ['csintro.full-adder', 'csintro.half-adder'],
    prompt: bi(
      'На схеме полный сумматор из двух полусумматоров. Вентиль 1 получает входы A и B, и вентиль 2 получает те же входы A и B. Вентили 3 и 4 получают выход вентиля 1 и перенос Cin. Выход вентиля 3 даёт сумму S, а вентиль 5 объединяет выходы вентилей 2 и 4 в перенос Cout. Подпишите каждый вентиль.',
      'The diagram shows a full adder made of two half adders. Gate 1 gets the inputs A and B, and so does gate 2. Gates 3 and 4 get the output of gate 1 and the carry Cin. The output of gate 3 is the sum S, and gate 5 joins the outputs of gates 2 and 4 into the carry Cout. Label each gate.'),
    diagram: FULL_ADDER_DIAGRAM,
    labels: GATE_LABELS,
  },
  mcq('csintro.m04.f-nand', bi('Почему вентиль И-НЕ называют универсальным?', 'Why is the NAND gate called universal?'),
    options(
      [bi('Из одних вентилей И-НЕ можно собрать НЕ, И и ИЛИ, а значит, и любую схему', 'NOT, AND and OR can be built from NAND gates alone, and so can any circuit'), bi('Верно: НЕ получается из И-НЕ с соединёнными входами, И получается из И-НЕ, за которым стоит ещё одно НЕ, а ИЛИ собирается по закону де Моргана.', 'Correct: NOT is a NAND with its inputs joined, AND is a NAND and one more NOT, and OR comes from De Morgan’s law.')],
      [bi('Он работает и с реле, и с транзисторами', 'It works with relays and with transistors'), bi('Так можно сказать о любом вентиле: вентиль описывается таблицей истинности, а не тем, из чего он сделан.', 'This is true of any gate: a gate is described by its truth table, not by what it is made of.')],
      [bi('У него больше всего входов', 'It has the most inputs'), bi('У вентиля И-НЕ два входа, столько же, сколько у И и ИЛИ.', 'A NAND has two inputs, like AND and OR.')],
    ),
    { concepts: ['csintro.universal-gate-nand'] }),
  mcq('csintro.m04.f-overflow', bi('Четырёхразрядный сумматор сложил 1001 и 1000. Что он покажет на выходах?', 'A 4-bit adder added 1001 and 1000. What does it show on its outputs?'),
    options(
      [bi('Сумму 0001 и перенос C4 = 1', 'The sum 0001 and the carry C4 = 1'), bi('9 + 8 = 17 = 10001: в четыре бита помещается 0001, а пятая единица выходит переносом C4, то есть переполнением.', '9 + 8 = 17 = 10001: four bits hold 0001, and the fifth one comes out as the carry C4, that is, overflow.')],
      [bi('Сумму 10001', 'The sum 10001'), bi('У четырёхразрядного сумматора четыре выхода суммы, пятой цифре там не поместиться.', 'A 4-bit adder has four sum outputs; a fifth digit does not fit there.')],
      [bi('Сумму 0001 и перенос C4 = 0', 'The sum 0001 and the carry C4 = 0'), bi('Тогда сумма была бы равна 1, а 9 + 8 = 17, и разница уходит в перенос.', 'Then the sum would be 1, but 9 + 8 is 17; the difference goes into the carry.')],
    ),
    { concepts: ['csintro.full-adder', 'csintro.overflow'] }),
];

/** «Схема по таблице» (the key placement item and the exam's critical pool): three gates in a fixed layout, the table in the prompt. */
export interface ByTable {
  id: string;
  /** The gate of slot 1 (inputs A and B), slot 2 (inputs B and C) and slot 3 (outputs of 1 and 2 → Y). */
  answer: [string, string, string];
  /** Y for A B C = 000, 001, …, 111. */
  column: string;
}

export const BY_TABLE: ByTable[] = [
  { id: 'v1', answer: ['xor', 'and', 'or'], column: '00111101' },
  { id: 'v2', answer: ['or', 'xor', 'and'], column: '00100110' },
  { id: 'v3', answer: ['nand', 'xor', 'and'], column: '01100100' },
];

const tableMd = (column: string) => '| A | B | C | Y |\n|---|---|---|---|\n' + [...column].map((y, i) => `| ${(i >> 2) & 1} | ${(i >> 1) & 1} | ${i & 1} | ${y} |`).join('\n');

export function byTableItem(v: ByTable, id: string): QuizItem {
  return {
    id,
    kind: 'label',
    concepts: ['csintro.logic-gate', 'csintro.truth-table'],
    key: true,
    prompt: bi(
      `Схема из трёх вентилей должна выдавать Y по этой таблице:\n\n${tableMd(v.column)}\n\nВентиль 1 получает входы A и B, вентиль 2 получает входы B и C, а вентиль 3 получает выходы вентилей 1 и 2 и выдаёт Y. Выберите для каждого вентиля его вид. Подходит ровно один набор.`,
      `A circuit of three gates must give Y by this table:\n\n${tableMd(v.column)}\n\nGate 1 gets the inputs A and B, gate 2 the inputs B and C, and gate 3 gets the outputs of gates 1 and 2 and gives Y. Choose the kind of each gate. Exactly one set fits.`),
    diagram: {
      width: 420,
      height: 200,
      slots: [
        { id: 'g1', x: 30, y: 30, w: 120, h: 44, answer: v.answer[0], family: 'obj' },
        { id: 'g2', x: 30, y: 126, w: 120, h: 44, answer: v.answer[1], family: 'obj' },
        { id: 'g3', x: 260, y: 78, w: 120, h: 44, answer: v.answer[2], family: 'obj' },
      ],
      edges: [{ from: 'g1', to: 'g3' }, { from: 'g2', to: 'g3' }],
    },
    labels: GATE_LABELS.map((l) => ({ id: l.id, text: l.text })),
  };
}

export const PLACEMENT_QUIZ: QuizItem[] = [
  byTableItem(BY_TABLE[0], 'csintro.m04.pl-by-table-q'),
  mcq('csintro.m04.pl-demorgan-q', bi('Какая формула равносильна `not (a and b)`?', 'Which formula is equivalent to `not (a and b)`?'),
    options(
      [bi('`not a or not b`', '`not a or not b`'), bi('По закону де Моргана НЕ входит в скобку, а И сменяется на ИЛИ.', 'By De Morgan’s law the NOT goes into the bracket and AND changes to OR.')],
      [bi('`not a and not b`', '`not a and not b`'), bi('При a = True и b = False `not (a and b)` истинно, а `not a and not b` ложно.', 'With a = True and b = False, `not (a and b)` is true, but `not a and not b` is false.')],
      [bi('`a or b`', '`a or b`'), bi('При a = b = True `not (a and b)` ложно, а `a or b` истинно.', 'With a = b = True, `not (a and b)` is false, but `a or b` is true.')],
    ), { concepts: ['csintro.de-morgan'] }),
  { ...FINAL_QUIZ[4], id: 'csintro.m04.pl-overflow-q' },
];

export const M04_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m04.pl-by-table', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.logic-gate', 'csintro.truth-table'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m04.pl-demorgan', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.de-morgan'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m04.pl-overflow', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.full-adder'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m04.final',
  block: 'csintro',
  title: bi('Итог модуля 4', 'Module 4 summary'),
  summary: bi('Квиз по всему модулю, в котором нужно предсказать значение формулы, найти шаг упрощения с ошибкой, подписать вентили полного сумматора и объяснить переполнение.', 'A quiz on the whole module: predict the value of a formula, find the simplification step with a mistake, label the gates of a full adder and explain overflow.'),
  introduces: [],
  uses: ['csintro.boolean-value', 'csintro.and-or-not', 'csintro.truth-table', 'csintro.boolean-algebra-laws', 'csintro.de-morgan', 'csintro.logic-gate', 'csintro.universal-gate-nand', 'csintro.half-adder', 'csintro.full-adder', 'csintro.overflow'],
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.pyBool], en: [R.pyBool] },
  sections: [
    text('recap',
      'В этом модуле вы прошли путь от слов «и», «или» и «не» до устройства, которое складывает числа. Логические значения и таблицы истинности позволили записать правило точно. Законы Буля и де Моргана позволили упрощать формулы, не меняя их таблиц. Работа Шеннона связала эти формулы с релейными схемами, а вентили позволили собрать из формул сумматор. Пять вопросов ниже проверяют каждый из этих шагов.',
      'In this module you went from the words “and”, “or” and “not” to a device that adds numbers. Boolean values and truth tables let you write a rule exactly. The laws of Boole and De Morgan let you simplify formulas without changing their tables. Shannon’s work tied these formulas to relay circuits, and gates let you build an adder from formulas. The five questions below check each of these steps.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
