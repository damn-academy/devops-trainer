// Code tasks of module 4. Loops and names come only in module 5, so the
// tasks are built the way module 1 built its own: the learner writes one
// formula in a print line, and the check `layer:csintro.inputs` puts every
// combination of True and False into the first lines of the program
// (`p = True`) and compares what it prints with the author's formula. A
// formula passes only when its truth table matches on all combinations.
// The truth-table templates of lesson 4.1 have the repetition written in
// advance; the learner changes only the formula.

import { bi } from '../../../core/i18n';
import type { InputsTest } from '../layer';
import type { CsTask } from '../shared';
import { combos } from './expr';

const L = ['csintro'];
const inputs = (id: string, names: string[], sets: (number | string)[][], ref: string): InputsTest => ({ kind: 'layer:csintro.inputs', id, names, sets, ref });
/** All combinations of 0 and 1 as value sets for `inputs`, the first letter most significant. */
const bitSets = (names: string[]): number[][] => combos(names).map((e) => names.map((n) => (e[n] ? 1 : 0)));

/**
 * The head of a formula program. The layer puts numbers into the first
 * lines (`p = 1`), so each letter is first written as 1 or 0, as Boole
 * wrote them, and the line after the letters turns 1 into True and 0 into
 * False; the learner changes neither. Without that line a formula would
 * print 1 or 0 for some combinations and True or False for others, and two
 * formulas with the same truth table would print differently.
 */
function head(names: string[], meaning: Record<string, [string, string]>, first: Record<string, number>): { ru: string; en: string } {
  const line = (n: string, lang: 0 | 1) => `${n} = ${first[n]}   # ${meaning[n][lang]} (1 — ${lang ? 'yes' : 'да'}, 0 — ${lang ? 'no' : 'нет'})`;
  const conv = (lang: 0 | 1) => `${names.join(', ')} = ${names.map((n) => `${n} == 1`).join(', ')}   # ${lang ? '1 becomes True, 0 becomes False' : '1 становится True, а 0 становится False'}`;
  return { ru: [...names.map((n) => line(n, 0)), conv(0)].join('\n') + '\n', en: [...names.map((n) => line(n, 1)), conv(1)].join('\n') + '\n' };
}

export interface FormulaSpec {
  id: string;
  title: [string, string];
  prompt: [string, string];
  names: string[];
  meaning: Record<string, [string, string]>;
  /** The reference formula in Python notation. */
  ref: string;
  /** What the starter prints (a wrong or empty formula). */
  start: string;
  pass: string[];
  fail: string[];
  rules?: CsTask['tests'];
}

/** A formula task: the head lines, then `print(<formula>)`; checked on every combination of the letters. */
export function formulaTask(f: FormulaSpec): CsTask {
  const first = Object.fromEntries(f.names.map((n, i) => [n, i % 2 === 0 ? 1 : 0]));
  const h = head(f.names, f.meaning, first);
  const refHead = f.names.map((n) => `${n} = 0`).join('\n') + `\n${f.names.join(', ')} = ${f.names.map((n) => `${n} == 1`).join(', ')}\n`;
  return {
    id: f.id,
    trace: false,
    title: bi(...f.title),
    prompt: bi(...f.prompt),
    starter: { ru: `${h.ru}print(${f.start})\n`, en: `${h.en}print(${f.start})\n` },
    tests: [inputs('table', f.names, bitSets(f.names), `${refHead}print(${f.ref})\n`), ...(f.rules ?? [])],
    layers: L,
    pass: f.pass.map((x) => `${refHead}print(${x})\n`),
    fail: f.fail.map((x) => `${refHead}print(${x})\n`),
  };
}

// ── Lesson 4.1 ──

export const T41_RUN: CsTask = {
  id: 'csintro.m04.run-bool',
  trace: false,
  title: bi('Истина и ложь в Python', 'True and false in Python'),
  prompt: bi('Запустите программу и сравните каждую строку вывода с тем, что вы ожидали.', 'Run the program and compare each line of the output with what you expected.'),
  starter: 'print(3 > 2)\nprint(2 > 3)\nprint(True and False)\nprint(True or False)\nprint(not True)\n',
};

const TABLE_HEAD = 'for a in [False, True]:\n    for b in [False, True]:\n';
const tableOut = (f: (a: boolean, b: boolean) => boolean) => [false, true].flatMap((a) => [false, true].map((b) => `${a ? 'True' : 'False'} ${b ? 'True' : 'False'} ${f(a, b) ? 'True' : 'False'}`)).join('\n');

export const T41_OR: CsTask = {
  id: 'csintro.m04.table-or',
  trace: false,
  title: bi('Таблица для ИЛИ', 'A table for OR'),
  prompt: bi(
    'Две первые строки программы перебирают все четыре сочетания значений `a` и `b`; как они это делают, курс объяснит в модуле 5. Третья строка печатает `a`, `b` и формулу. Сейчас программа печатает таблицу для И. Измените в третьей строке только формулу, чтобы получилась таблица для ИЛИ.',
    'The first two lines of the program go through all four combinations of the values of `a` and `b`; how they do it, the course explains in module 5. The third line prints `a`, `b` and the formula. Now the program prints the table for AND. Change only the formula in the third line so that you get the table for OR.'),
  starter: `${TABLE_HEAD}        print(a, b, a and b)\n`,
  tests: [{ kind: 'io', id: 'table', cases: [{ stdin: [], expect: tableOut((a, b) => a || b) }] }],
  pass: [`${TABLE_HEAD}        print(a, b, a or b)\n`, `${TABLE_HEAD}        print(a, b, b or a)\n`],
  fail: [`${TABLE_HEAD}        print(a, b, a and b)\n`, `${TABLE_HEAD}        print(a, b, not a or b)\n`],
};

export const T41_NAND: CsTask = {
  id: 'csintro.m04.table-not-and',
  trace: false,
  title: bi('Таблица для «не оба сразу»', 'A table for “not both at once”'),
  prompt: bi(
    'В читальном зале два обогревателя на одной розетке: включать оба сразу нельзя, а включить один обогреватель или не включать ни одного можно. Напишите в третьей строке формулу, которая истинна, когда сочетание разрешено, и ложна, когда включены оба обогревателя. Подсказка: условие «оба сразу» записывается как `a and b`, а запретить его можно словом `not`. Слово `not` действует только на ближайшее значение справа, поэтому `not a and b` значит `(not a) and b`, а чтобы отрицание относилось к обоим обогревателям, условие нужно взять в скобки: `not (…)`.',
    'The reading room has two heaters on one socket: both at once is forbidden, one or none is allowed. Write a formula in the third line that is true for an allowed combination and false when both are on. Hint: “both at once” is `a and b`, and `not` forbids it. `not` applies only to the nearest value on its right, so `not a and b` means `(not a) and b`; for the negation to cover both heaters, put the condition in brackets: `not (…)`.'),
  starter: `${TABLE_HEAD}        print(a, b, a and b)\n`,
  tests: [{ kind: 'io', id: 'table', cases: [{ stdin: [], expect: tableOut((a, b) => !(a && b)) }] }],
  pass: [`${TABLE_HEAD}        print(a, b, not (a and b))\n`, `${TABLE_HEAD}        print(a, b, not a or not b)\n`],
  fail: [`${TABLE_HEAD}        print(a, b, not a and b)\n`, `${TABLE_HEAD}        print(a, b, not a and not b)\n`],
};

// ── Lesson 4.2 ──

const BOOLE_REF = 'x = 0\nprint(x * (1 - x))\nprint(x * x == x)\n';
export const T42_BOOLE: CsTask = {
  id: 'csintro.m04.boole',
  trace: false,
  title: bi('Закон Буля x² = x', 'Boole’s law x² = x'),
  prompt: bi(
    'Первая строка задаёт x, вторая печатает x(1 − x). Допишите третью строку: пусть она печатает, верно ли, что `x * x == x`. Проверка подставит в первую строку 0, 1 и 2 и сравнит вывод с эталоном: при 0 и 1 закон выполняется, а при 2 не выполняется, и поэтому Буль оставил в своей алгебре только два числа.',
    'The first line sets x, the second prints x(1 − x). Add a third line: let it print whether `x * x == x` holds. The check will put 0, 1 and 2 into the first line and compare the output with the reference: for 0 and 1 the law holds, for 2 it does not, and this is exactly why Boole kept only two numbers in his algebra.'),
  starter: 'x = 0\nprint(x * (1 - x))\n',
  tests: [inputs('boole', ['x'], [[0], [1], [2]], BOOLE_REF)],
  layers: L,
  pass: [BOOLE_REF, 'x = 0\nprint(x * (1 - x))\nprint(x ** 2 == x)\n'],
  fail: ['x = 0\nprint(x * (1 - x))\nprint(True)\n', 'x = 0\nprint(x * (1 - x))\n', 'x = 0\nprint(x * (1 - x))\nprint(x * x)\n'],
};

const LIGHT_NAMES = ['p', 'd', 'm', 'g'];
const LIGHT_MEANING: Record<string, [string, string]> = {
  p: ['в зале есть люди', 'there are people in the room'],
  d: ['на улице темно', 'it is dark outside'],
  m: ['нажат ручной выключатель', 'the manual switch is pressed'],
  g: ['идёт ночная охрана', 'the night guard is on'],
};
export const LIGHT_REF = '(p and d or m) and not g';

export const T42_FIX = formulaTask({
  id: 'csintro.m04.fix-demorgan',
  title: ['Свет во время охраны', 'Light during the guard'],
  prompt: [
    'Правило читального зала гласит, что свет включается, если в зале есть люди и на улице темно, или если нажат ручной выключатель, но никогда во время ночной охраны. Стажёр упрощал длинную формулу и применил неверный «закон» `not (x or y) = not x or not y`, и теперь свет иногда загорается во время охраны. Исправьте формулу в строке с `print` так, чтобы она подчинялась правилу. Проверка подставит в первые четыре строки все 16 сочетаний единиц и нулей.',
    'The rule of the reading room says that the light comes on if there are people in the room and it is dark outside, or if the manual switch is pressed, but never during the night guard. An intern was simplifying a long formula and used a wrong “law”, `not (x or y) = not x or not y`, and now the light sometimes comes on during the guard. Fix the formula in the line with `print` so that it follows the rule. The check will put all 16 combinations of ones and zeros into the first four lines.',
  ],
  names: LIGHT_NAMES,
  meaning: LIGHT_MEANING,
  ref: LIGHT_REF,
  start: '(not g or (p and d)) or (not g or m)',
  pass: [LIGHT_REF, 'not g and (p and d or m)', '(p and d and not g) or (m and not g)', 'not (g or not (p and d)) or not (g or not m)'],
  fail: ['(not g or (p and d)) or (not g or m)', 'p and d or m and not g', '(p or d or m) and not g'],
});

// ── Lab 4.L ──

export const LAB_FORMULA = formulaTask({
  id: 'csintro.m04.lab-formula',
  title: ['Формула света', 'The light formula'],
  prompt: [
    'Запишите правило читального зала одной формулой в строке с `print`: свет включается, если в зале есть люди и на улице темно, или если нажат ручной выключатель, но никогда во время ночной охраны. Значения букв подписаны в первых строках. Проверка подставит туда все 16 сочетаний единиц и нулей и сравнит таблицу истинности вашей формулы с эталоном.',
    'Write the rule of the reading room as one formula in the line with `print`: the light comes on if there are people in the room and it is dark outside, or if the manual switch is pressed, but never during the night guard. The meaning of each letter is written in the first lines. The check will put all 16 combinations of ones and zeros there and compare the truth table of your formula with the reference.',
  ],
  names: LIGHT_NAMES,
  meaning: LIGHT_MEANING,
  ref: LIGHT_REF,
  start: 'False',
  pass: [LIGHT_REF, '(m or d and p) and not g', 'not g and (m or p and d)'],
  fail: ['p and d or m and not g', 'p and d or m', '(p and d or m) and g', '(p or d or m) and not g'],
});

// ── Exam ──

export const EXAM_FORMULA: CsTask[] = [
  formulaTask({
    id: 'csintro.exam.m04.formula-vault',
    title: ['Дверь хранилища', 'The vault door'],
    prompt: [
      'Дверь архива библиотеки открывается, если введён код и приложена карта, или если пришёл директор, но никогда во время пожарной тревоги. Запишите это правило формулой в строке с `print`.',
      'The door of the library archive opens if the code is entered and the card is shown, or if the director has come, but never during a fire alarm. Write this rule as a formula in the line with `print`.',
    ],
    names: ['k', 'c', 'h', 'f'],
    meaning: { k: ['код введён', 'the code is entered'], c: ['карта приложена', 'the card is shown'], h: ['пришёл директор', 'the director has come'], f: ['пожарная тревога', 'a fire alarm'] },
    ref: '(k and c or h) and not f',
    start: 'False',
    pass: ['(k and c or h) and not f', 'not f and (h or c and k)'],
    fail: ['k and c or h and not f', '(k or c or h) and not f', '(k and c or h) and f'],
  }),
  formulaTask({
    id: 'csintro.exam.m04.formula-water',
    title: ['Полив сада', 'Watering the garden'],
    prompt: [
      'Полив во дворе библиотеки включается, если почва сухая и дождя нет, или если нажата кнопка ручного полива. Запишите это правило формулой в строке с `print`.',
      'The watering in the library yard comes on if the soil is dry and it is not raining, or if the manual watering button is pressed. Write this rule as a formula in the line with `print`.',
    ],
    names: ['s', 'r', 'b'],
    meaning: { s: ['почва сухая', 'the soil is dry'], r: ['идёт дождь', 'it is raining'], b: ['нажата кнопка полива', 'the watering button is pressed'] },
    ref: 's and not r or b',
    start: 'False',
    pass: ['s and not r or b', 'b or (not r and s)'],
    fail: ['s and not (r or b)', '(s or b) and not r', 's and r or b'],
  }),
  formulaTask({
    id: 'csintro.exam.m04.formula-alarm',
    title: ['Сигнализация', 'The alarm'],
    prompt: [
      'Сигнализация библиотеки звонит, если открыто окно или дверь и охрана включена, но не звонит, пока вставлен сервисный ключ. Запишите это правило формулой в строке с `print`.',
      'The library alarm rings if a window or the door is open and the guard is switched on, but it does not ring while the service key is inserted. Write this rule as a formula in the line with `print`.',
    ],
    names: ['w', 'd', 'a', 'k'],
    meaning: { w: ['открыто окно', 'a window is open'], d: ['открыта дверь', 'the door is open'], a: ['охрана включена', 'the guard is on'], k: ['вставлен сервисный ключ', 'the service key is inserted'] },
    ref: '(w or d) and a and not k',
    start: 'False',
    pass: ['(w or d) and a and not k', 'a and not k and (d or w)'],
    fail: ['w or d and a and not k', '(w or d) and a', '(w and d) and a and not k'],
  }),
];

export const EXAM_BEYOND: CsTask[] = [
  formulaTask({
    id: 'csintro.exam.m04.beyond-xor',
    title: ['Лампа на лестнице', 'The staircase lamp'],
    prompt: [
      'Над лестницей библиотеки висит лампа с двумя выключателями, внизу и наверху. Лампа горит, когда выключатели стоят в разных положениях. Запишите формулу с помощью оператора `^`, которого в уроках не было: что он делает с True и False, найдите в документации Python (раздел о битовых операциях) или проверьте в редакторе.',
      'A lamp hangs over the library staircase with two switches, at the bottom and at the top. The lamp is lit when the switches are in different positions. Write the formula with the operator `^`, which the lessons did not cover: find what it does with True and False in the Python documentation (the section on bitwise operations) or try it in the editor.',
    ],
    names: ['a', 'b'],
    meaning: { a: ['нижний выключатель', 'the bottom switch'], b: ['верхний выключатель', 'the top switch'] },
    ref: 'a != b',
    start: 'False',
    pass: ['a ^ b', 'b ^ a'],
    fail: ['a != b', 'a or b', 'a ^ a'],
    rules: [{ kind: 'structure', id: 'xor-op', rules: [{ rule: { node: 'BitXor' }, say: bi('Цель задачи в том, чтобы разобраться с оператором `^` по документации, поэтому формула должна его использовать.', 'The task is to learn the operator `^` from the documentation, so the formula has to use it.') }] }],
  }),
  formulaTask({
    id: 'csintro.exam.m04.beyond-any',
    title: ['Открытые окна', 'Open windows'],
    prompt: [
      'В читальном зале три окна. Датчик на пульте должен показывать True, если открыто хотя бы одно окно. Запишите формулу с помощью встроенной функции `any`, которой в уроках не было: как ей передать несколько значений, расскажет `help(any)` или документация Python.',
      'The reading room has three windows. The indicator on the desk should show True if at least one window is open. Write the formula with the built-in function `any`, which the lessons did not cover: `help(any)` or the Python documentation will tell you how to pass it several values.',
    ],
    names: ['w1', 'w2', 'w3'],
    meaning: { w1: ['открыто первое окно', 'the first window is open'], w2: ['открыто второе окно', 'the second window is open'], w3: ['открыто третье окно', 'the third window is open'] },
    ref: 'w1 or w2 or w3',
    start: 'False',
    pass: ['any([w1, w2, w3])', 'any((w3, w2, w1))'],
    fail: ['w1 or w2 or w3', 'any([w1, w2])', 'all([w1, w2, w3])'],
    rules: [{ kind: 'structure', id: 'any-call', rules: [{ rule: { call: 'any' }, say: bi('Цель задачи в том, чтобы разобраться с функцией `any` по документации, поэтому формула должна её вызывать.', 'The task is to learn the function `any` from the documentation, so the formula has to call it.') }] }],
  }),
];

export const M04_TASK_LIST: CsTask[] = [T41_RUN, T41_OR, T41_NAND, T42_BOOLE, T42_FIX, LAB_FORMULA, ...EXAM_FORMULA, ...EXAM_BEYOND];
