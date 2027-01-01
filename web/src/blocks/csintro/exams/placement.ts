// The placement checks of csintro by parts (plan §2): module 1, part 1
// (modules 2–4), part 2 (5–8), part 3 (9–13), part 4 (14–16) and part 5
// with the synthesis module (17–23). Each module folder exports its own
// placement tasks (M<NN>_PLACEMENT); blocks/csintro/index.ts hands them here
// by module, and `assemblePlacement` puts every task into the check of its
// part, sets the key tasks the plan names and, where a part has more than
// ten tasks, splits the rest into variants so that one attempt has 5–10
// tasks (a retake takes the next variant).
//
// This file adds the tasks the module folders do not have: the program of
// module 1, a trace question of module 5, a function with hidden tests
// (module 6) and a recursive function with hidden tests (module 7).

import { bi } from '../../../core/i18n';
import type { ConceptId, CourseModule, PlacementPart, PlacementTask, QuizItem } from '../../../core/types';
import type { InputsTest } from '../layer';
import { options, placeCode, predict, type CsTask } from '../shared';

// ── module 1: a program that computes from the values in its first lines ──

const UNLOAD_HEAD = 'trucks = 6\nper_truck = 18\nspeed = 24\n';
const UNLOAD_REF = 'print(trucks * per_truck / speed)\n';
const unloadInputs: InputsTest = {
  kind: 'layer:csintro.inputs',
  id: 'sets',
  names: ['trucks', 'per_truck', 'speed'],
  sets: [[6, 18, 24], [3, 20, 30], [10, 12, 16], [1, 7, 2]],
  ref: UNLOAD_HEAD + UNLOAD_REF,
};

export const PL_UNLOAD: CsTask = {
  id: 'csintro-pl-unload',
  title: bi('Разгрузка грузовиков', 'Unloading the trucks'),
  prompt: bi(
    'К складу приехали `trucks` грузовиков, и каждый привёз `per_truck` палет. Склад разгружает `speed` палет в час. Допишите программу так, чтобы она печатала, сколько часов займёт разгрузка всех грузовиков. Программа должна вычислять это число из значений в первых строках: проверка подставит в них другие числа.',
    'There are `trucks` trucks at the warehouse, and each has brought `per_truck` pallets. The warehouse unloads `speed` pallets an hour. Finish the program so that it prints how many hours it takes to unload all the trucks. The program must compute the number from the values in the first lines: the check puts other numbers into them.',
  ),
  starter: UNLOAD_HEAD,
  tests: [unloadInputs],
  layers: ['csintro'],
  pass: [UNLOAD_HEAD + UNLOAD_REF, UNLOAD_HEAD + 'pallets = trucks * per_truck\nprint(pallets / speed)\n'],
  fail: [UNLOAD_HEAD + 'print(4.5)\n', UNLOAD_HEAD + 'print(trucks * per_truck // speed)\n', UNLOAD_HEAD + 'print(trucks * speed / per_truck)\n'],
};

// ── module 5: the state of a loop, step by step ──

export const PL_TRACE: QuizItem = predict(
  'csintro.pl.trace-q',
  bi('Проследите значения переменных по шагам. Что напечатает эта программа?', 'Follow the values of the variables step by step. What will this program print?'),
  'total = 0\nn = 5\nwhile n > 1:\n    total = total + n\n    n = n - 2\nprint(total, n)\n',
  {
    options: options(
      '8 1',
      ['9 -1', bi('После двух проходов `n` равно 1, условие `n > 1` ложно, и третьего прохода с прибавлением единицы уже нет.', 'After two passes `n` is 1, the condition `n > 1` is false, and there is no third pass that would add the one.')],
      ['8 3', bi('Цикл печатает значения после последнего прохода, а во втором проходе `n` уменьшилось с 3 до 1.', 'The loop prints the values after the last pass, and in the second pass `n` went down from 3 to 1.')],
      ['5 3', bi('Цикл проходит два раза, а не один: после первого прохода `n` равно 3, и условие `3 > 1` ещё истинно.', 'The loop runs twice, not once: after the first pass `n` is 3, and the condition `3 > 1` still holds.')],
    ),
    concepts: ['csintro.trace', 'csintro.while-loop'],
  },
);

// ── module 6: a function by its description, judged by hidden tests ──

const POST_REF = 'def postage(weight):\n    if weight <= 1:\n        return 5\n    if weight <= 5:\n        return 9\n    return 9 + 2 * (weight - 5)\n';

export const PL_POSTAGE: CsTask = {
  id: 'csintro-pl-postage',
  title: bi('Цена посылки', 'The price of a parcel'),
  prompt: bi(
    'Напишите функцию `postage(weight)`, которая получает вес посылки в целых килограммах и возвращает цену доставки в монетах. Посылка весом до 1 кг включительно стоит 5 монет, посылка до 5 кг включительно стоит 9 монет, а за каждый килограмм сверх пяти к цене добавляются ещё 2 монеты, так что посылка в 7 кг стоит 13 монет.',
    'Write a function `postage(weight)` that takes the weight of a parcel in whole kilograms and returns the price of delivery in coins. A parcel of up to 1 kg inclusive costs 5 coins, up to 5 kg inclusive 9 coins, and every kilogram over five adds 2 coins more: a parcel of 7 kg costs 13 coins.',
  ),
  starter: 'def postage(weight):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'postage', cases: [{ args: [1], expect: 5, hidden: true }, { args: [2], expect: 9, hidden: true }, { args: [5], expect: 9, hidden: true }, { args: [6], expect: 11, hidden: true }, { args: [7], expect: 13, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'postage', ref: POST_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 40)]\n', count: 40 },
  ],
  pass: [POST_REF, 'def postage(weight):\n    if weight > 5:\n        return 9 + (weight - 5) * 2\n    elif weight > 1:\n        return 9\n    else:\n        return 5\n'],
  fail: [
    'def postage(weight):\n    if weight < 1:\n        return 5\n    if weight < 5:\n        return 9\n    return 9 + 2 * (weight - 5)\n',
    'def postage(weight):\n    if weight <= 1:\n        print(5)\n    elif weight <= 5:\n        print(9)\n    else:\n        print(9 + 2 * (weight - 5))\n',
    'def postage(weight):\n    if weight <= 1:\n        return 5\n    if weight <= 5:\n        return 9\n    return 9 + 2 * weight\n',
  ],
};

// ── module 7: a recursive function, judged by hidden tests and by its shape ──

const STEPS_REF = 'def steps(n):\n    if n == 1:\n        return 0\n    if n % 2 == 0:\n        return 1 + steps(n // 2)\n    return 1 + steps(3 * n + 1)\n';

export const PL_STEPS: CsTask = {
  id: 'csintro-pl-steps',
  title: bi('Шаги до единицы', 'Steps down to one'),
  prompt: bi(
    'Возьмём целое число n ≥ 1 и будем повторять шаг: чётное число делим пополам, а нечётное умножаем на 3 и прибавляем 1. Напишите рекурсивную функцию `steps(n)`, которая возвращает, за сколько шагов число дойдёт до 1. Например, `steps(1)` равно 0, а `steps(6)` равно 8: 6, 3, 10, 5, 16, 8, 4, 2, 1. Функция должна вызывать сама себя и обходиться без циклов.',
    'Take a whole number n ≥ 1 and repeat a step: halve an even number, and multiply an odd number by 3 and add 1. Write a recursive function `steps(n)` that returns how many steps it takes the number to reach 1. For example, `steps(1)` is 0 and `steps(6)` is 8: 6, 3, 10, 5, 16, 8, 4, 2, 1. The function must call itself and do without loops.',
  ),
  starter: 'def steps(n):\n    ...\n',
  tests: [
    {
      kind: 'structure',
      id: 'shape',
      rules: [
        { rule: 'recursion', fn: 'steps', say: bi('Функция `steps` должна вызывать сама себя.', 'The function `steps` has to call itself.') },
        { rule: 'loop', must: false, say: bi('Задание просит обойтись без циклов `for` и `while`.', 'The task asks you to do without `for` and `while` loops.') },
      ],
    },
    { kind: 'values', id: 'hidden', fn: 'steps', cases: [{ args: [1], expect: 0, hidden: true }, { args: [2], expect: 1, hidden: true }, { args: [6], expect: 8, hidden: true }, { args: [7], expect: 16, hidden: true }, { args: [27], expect: 111, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'steps', ref: STEPS_REF, gen: 'def gen(rng, i):\n    return [rng.randint(1, 500)]\n', count: 40 },
  ],
  pass: [STEPS_REF, 'def steps(n):\n    if n == 1:\n        return 0\n    nxt = n // 2 if n % 2 == 0 else 3 * n + 1\n    return steps(nxt) + 1\n'],
  fail: [
    'def steps(n):\n    count = 0\n    while n != 1:\n        n = n // 2 if n % 2 == 0 else 3 * n + 1\n        count += 1\n    return count\n',
    'def steps(n):\n    if n == 1:\n        return 1\n    if n % 2 == 0:\n        return 1 + steps(n // 2)\n    return 1 + steps(3 * n + 1)\n',
    'def steps(n):\n    if n <= 2:\n        return 0\n    if n % 2 == 0:\n        return 1 + steps(n // 2)\n    return 1 + steps(3 * n + 1)\n',
  ],
};

export const PLACEMENT_TASKS: CsTask[] = [PL_UNLOAD, PL_POSTAGE, PL_STEPS];
export const PLACEMENT_QUIZ: QuizItem[] = [PL_TRACE];

/** The tasks this file adds, by the module they belong to. */
export const EXTRA_PLACEMENT: Record<number, PlacementTask[]> = {
  1: [placeCode(PL_UNLOAD, { id: 'csintro.pl.unload', level: 'intermediate', key: true, concepts: ['csintro.program', 'csintro.computation'] })],
  5: [{ id: 'csintro.pl.trace', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.trace', 'csintro.while-loop'], item: PL_TRACE }],
  6: [placeCode(PL_POSTAGE, { id: 'csintro.pl.postage', level: 'intermediate', key: true, concepts: ['csintro.function', 'csintro.return-value', 'csintro.if-else'] })],
  7: [placeCode(PL_STEPS, { id: 'csintro.pl.steps', level: 'intermediate', key: true, concepts: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case'] })],
};

// ── the parts ──

interface PartDef {
  id: string;
  title: PlacementPart['title'];
  modules: number[];
  /** The key tasks of the check (plan §2); every other task of the part is not key. */
  keys: string[];
  /** Tasks every variant has besides the keys. */
  always?: string[];
  keysPerModule?: boolean;
}

export const PARTS: PartDef[] = [
  { id: 'start', title: bi('Модуль 1. Первая программа', 'Module 1. The first program'), modules: [1], keys: ['csintro.m01.pl-algorithm', 'csintro.pl.unload'] },
  { id: 'part1', title: bi('Часть 1. Информация: модули 2–4', 'Part 1. Information: modules 2–4'), modules: [2, 3, 4], keys: ['csintro.m02.pl-overflow', 'csintro.m03.pl-utf8', 'csintro.m04.pl-by-table'] },
  { id: 'part2', title: bi('Часть 2. Программирование: модули 5–8', 'Part 2. Programming: modules 5–8'), modules: [5, 6, 7, 8], keys: ['csintro.pl.postage', 'csintro.pl.steps', 'csintro.m08.pl-memory-t'] },
  {
    id: 'part3',
    title: bi('Часть 3. Алгоритмы: модули 9–13', 'Part 3. Algorithms: modules 9–13'),
    modules: [9, 10, 11, 12, 13],
    keys: ['csintro.m09.pl-growth', 'csintro.m12.pl-bfs', 'csintro.m11.pl-balanced'],
    always: ['csintro.m10.pl-choose', 'csintro.m13.pl-min-coins'],
  },
  { id: 'part4', title: bi('Часть 4. Пределы вычислимого: модули 14–16', 'Part 4. The limits of computation: modules 14–16'), modules: [14, 15, 16], keys: ['csintro.m14.pl-swap', 'csintro.m15.pl-proof', 'csintro.m16.pl-implies'] },
  {
    id: 'part5',
    title: bi('Части 5 и 6. Карта информатики и линия идей: модули 17–23', 'Parts 5 and 6. The map of computer science and the line of ideas: modules 17–23'),
    modules: [17, 18, 19, 20, 21, 22, 23],
    keys: ['csintro.m17.pl-min', 'csintro.m18.pl-rr', 'csintro.m19.pl-hop', 'csintro.m20.pl-evaluate', 'csintro.m21.pl-train-step', 'csintro.m22.pl-sql', 'csintro.m23.pl-define'],
    keysPerModule: true,
  },
];

const MAX_TASKS = 10;

/**
 * The placement of the whole course: every module task with its part, the
 * plan's key tasks, variants where a part has more than ten tasks, and in a
 * part with keys per module the key task of each module names all the
 * concepts the module introduces, so that failing it leaves the whole module
 * open.
 */
export function assemblePlacement(
  byModule: Record<number, PlacementTask[]>,
  modules: Record<number, CourseModule>,
  introducedBy: (lesson: string) => ConceptId[],
): { parts: PlacementPart[]; tasks: PlacementTask[] } {
  const parts: PlacementPart[] = [];
  const tasks: PlacementTask[] = [];
  for (const def of PARTS) {
    const lessons = def.modules.flatMap((n) => modules[n]?.lessons ?? []);
    if (!lessons.length) continue;
    parts.push({ id: def.id, title: def.title, lessons, ...(def.keysPerModule ? { keysPerModule: true } : {}) });
    const own = def.modules.flatMap((n) =>
      [...(byModule[n] ?? []), ...(EXTRA_PLACEMENT[n] ?? [])].map((t) => {
        const key = def.keys.includes(t.id);
        const concepts = key && def.keysPerModule ? [...new Set([...t.concepts, ...(modules[n]?.lessons ?? []).flatMap(introducedBy)])] : t.concepts;
        return { ...t, part: def.id, key, concepts };
      }),
    );
    const fixed = own.filter((t) => t.key || def.always?.includes(t.id));
    const rest = own.filter((t) => !fixed.includes(t));
    const room = MAX_TASKS - fixed.length;
    const variants = rest.length > room ? Math.ceil(rest.length / room) : 1;
    tasks.push(...fixed, ...rest.map((t, i) => (variants > 1 ? { ...t, variant: (i % variants) + 1 } : t)));
  }
  return { parts, tasks };
}
