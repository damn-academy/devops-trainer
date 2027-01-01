// Code tasks of module 9 «Цена алгоритма»: the editors of lessons 9.1–9.4,
// the reconciliation lab and the module exam. Each checked task carries its
// reference solutions (`pass`) and typical wrong ones (`fail`); the course
// test runs all of them through the Node twin of the runner. Counting tests
// that the runner's ticks cannot do (looks at boxes, the real cost of `in`
// on a list, growth rates named by the learner) are kinds of the csintro
// cost layer (cost-layer.ts).

import { bi } from '../../../core/i18n';
import type { Section } from '../../../core/types';
import type { TestSpec } from '../../../engine/code/types';
import { editorProps, type CsTask } from '../shared';
import type { DeclaredTest, DoublingTest, ProbesTest } from './cost-layer';
import type { MeasureCase, MeasureProps } from './models/measure';

export const COST = ['csintro.cost'];

/** An editor with the measuring panel under it (lessons 9.1 and 9.2). */
export function measured(id: string, t: CsTask, props: MeasureProps, step: Section['step'] = 'try'): Section {
  return { id, kind: 'widget', step, widget: 'code', props: { ...editorProps(t), panels: ['csintro.measure'], panelProps: props } };
}

// ── 9.1 ──

export const STEPS_RUN: CsTask = {
  id: 'csintro-m09-steps-run',
  title: bi('Сколько шагов делает поиск', 'How many steps the search takes'),
  prompt: bi(
    'Функция `steps_to_find` ищет код на полке, просматривая коробки по очереди с начала, и возвращает, сколько коробок она открыла. Предскажите, что напечатают три строки внизу, затем запустите программу и пройдите её кнопкой «По шагам».',
    'The function `steps_to_find` looks for a code on a shelf by going through the boxes one by one from the start and returns how many boxes it opened. Predict what the three lines at the bottom print, then run the program and walk through it with Step by step.'),
  starter: 'def steps_to_find(shelf, code):\n    steps = 0\n    for box in shelf:\n        steps = steps + 1\n        if box == code:\n            return steps\n    return steps\n\n\nshelf = [42, 17, 8, 99, 23, 4, 15, 16]\nprint(steps_to_find(shelf, 42))\nprint(steps_to_find(shelf, 16))\nprint(steps_to_find(shelf, 7))\n',
};

export const FIND_LINEAR = 'def find(shelf, code):\n    for i in range(len(shelf)):\n        if shelf[i] == code:\n            return i\n    return -1\n';

export const MEASURE_FIND_CASES: MeasureCase[] = [
  { id: 'first', label: bi('первым на полке', 'first on the shelf'), gen: 'def gen(rng, n):\n    return [list(range(n)), 0]\n' },
  { id: 'middle', label: bi('в случайном месте', 'in a random place'), gen: 'def gen(rng, n):\n    return [list(range(n)), rng.randrange(n)]\n' },
  { id: 'last', label: bi('последним', 'last'), gen: 'def gen(rng, n):\n    return [list(range(n)), n - 1]\n' },
  { id: 'missing', label: bi('кода на полке нет', 'the code is not on the shelf'), gen: 'def gen(rng, n):\n    return [list(range(n)), -1]\n' },
];

export const MEASURE_FIND: CsTask = {
  id: 'csintro-m09-measure-find',
  title: bi('Замер поиска', 'Measuring the search'),
  prompt: bi(
    'Под редактором находится панель замера. Выберите, где лежит искомый код, и нажмите «Замерить»: функция `find` выполнится на полках из 1000, 2000, 4000, 8000 и 16 000 коробок. Сравните четыре случая: в каком шагов меньше всего и не зависит ли их число от размера полки, а в каком их больше всего.',
    'Under the editor is the measuring panel. Choose where the wanted code lies and press Measure: the function `find` runs on shelves of 1000, 2000, 4000, 8000 and 16,000 boxes. Compare the four cases: in which there are fewest steps and whether their number depends on the size of the shelf, and in which there are the most.'),
  starter: FIND_LINEAR,
};

export const MEASURE_FIND_PROPS: MeasureProps = { fns: [{ name: 'find' }], cases: MEASURE_FIND_CASES, sizes: [1000, 2000, 4000, 8000, 16000] };

const FIRST_OVER_REF = 'def first_over(prices, limit):\n    for i in range(len(prices)):\n        if prices[i] > limit:\n            return i\n    return -1\n';
const PRICES_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 30)\n    prices = [rng.randint(1, 100) for _ in range(n)]\n    return [prices, rng.randint(0, 110)]\n';
const WORST_GEN = 'def gen(rng, n):\n    return [[rng.randint(1, 50) for _ in range(n)], 100]\n';

export const FIRST_OVER: CsTask = {
  id: 'csintro-m09-first-over',
  title: bi('Первый дорогой товар', 'The first expensive item'),
  prompt: bi(
    'Допишите функцию `first_over(prices, limit)`, которая возвращает номер первой цены в списке `prices`, строго большей `limit`, или -1, если таких цен нет. Проверка сравнит ответы с эталоном на случайных списках и замерит шаги в худшем случае, когда дорогих товаров нет вовсе: если список удлиняется вдвое, число шагов должно вырасти не больше чем примерно вдвое.',
    'Complete the function `first_over(prices, limit)` that returns the position of the first price in the list `prices` strictly greater than `limit`, or -1 if there is no such price. The check compares the answers with a reference on random lists and measures the steps in the worst case, when there are no expensive items at all: on a list twice as long there should be at most about twice as many steps.'),
  starter: {
    ru: 'def first_over(prices, limit):\n    # 1. Пройдите по номерам цен от первого до последнего, как функция find\n    for i in range(len(prices)):\n        # 2. Если цена с номером i больше limit, сразу верните i\n        ...\n    # 3. Если такой цены нет, верните -1\n    return ...\n\n\nprint(first_over([30, 80, 120, 95], 100))\n',
    en: 'def first_over(prices, limit):\n    # 1. Go through the positions of the prices from the first to the last, as the function find does\n    for i in range(len(prices)):\n        # 2. If the price at position i is greater than limit, return i at once\n        ...\n    # 3. If there is no such price, return -1\n    return ...\n\n\nprint(first_over([30, 80, 120, 95], 100))\n',
  },
  tests: [
    { kind: 'values', id: 'examples', fn: 'first_over', cases: [{ args: [[30, 80, 120, 95], 100], expect: 2 }, { args: [[30, 80], 100], expect: -1 }, { args: [[], 5], expect: -1 }, { args: [[100, 101], 100], expect: 1 }] },
    { kind: 'property', id: 'random', fn: 'first_over', ref: FIRST_OVER_REF, gen: PRICES_GEN, count: 60 },
    { kind: 'growth', id: 'steps', fn: 'first_over', gen: WORST_GEN, sizes: [500, 1000, 2000, 4000], max: 'n' },
  ],
  pass: [
    `${FIRST_OVER_REF}\nprint(first_over([30, 80, 120, 95], 100))\n`,
    'def first_over(prices, limit):\n    i = 0\n    while i < len(prices):\n        if prices[i] > limit:\n            return i\n        i = i + 1\n    return -1\n',
  ],
  fail: [
    'def first_over(prices, limit):\n    for i in range(len(prices)):\n        if prices[i] >= limit:\n            return i\n    return -1\n',
    'def first_over(prices, limit):\n    answer = -1\n    for i in range(len(prices)):\n        if prices[i] > limit:\n            answer = i\n    return answer\n',
    'def first_over(prices, limit):\n    for i in range(len(prices)):\n        if prices[i] > limit:\n            return prices[i]\n    return -1\n',
    'def first_over(prices, limit):\n    for i in range(len(prices)):\n        bigger = True\n        for j in range(i):\n            bigger = bigger and prices[j] <= limit\n        if prices[i] > limit and bigger:\n            return i\n    return -1\n',
  ],
};

// ── 9.2 ──

export const SIX_FUNCTIONS = 'def f1(n):\n    return n * (n + 1) // 2\n\n\ndef f2(n):\n    count = 0\n    while n > 1:\n        n = n // 2\n        count = count + 1\n    return count\n\n\ndef f3(n):\n    total = 0\n    for i in range(n):\n        total = total + i\n    return total\n\n\ndef f4(n):\n    count = 0\n    for i in range(n):\n        j = 1\n        while j < n:\n            j = j * 2\n            count = count + 1\n    return count\n\n\ndef f5(n):\n    count = 0\n    for i in range(n):\n        for j in range(n):\n            count = count + 1\n    return count\n\n\ndef f6(n):\n    if n <= 1:\n        return 1\n    return f6(n - 1) + f6(n - 1)\n';

export const SIX_MEASURE: CsTask = {
  id: 'csintro-m09-six',
  title: bi('Шесть функций на замере', 'Six functions measured'),
  prompt: bi(
    'В редакторе записаны те же шесть функций, что и в задании на сопоставление. Выберите функцию на панели под редактором и нажмите «Замерить»: она выполнится для n = 2, 4, 8 и так далее до 1024, а таблица покажет, во сколько раз выросло число шагов при каждом удвоении n. Проверьте свои ответы: у постоянной функции рост около 1, у n — около 2, у n² — около 4, у n log n — чуть больше 2, у log n шаги прибавляются по одному, а 2ⁿ остановится на первых десятках, не уложившись в пять секунд.',
    'The editor holds the same six functions as the matching task. Choose a function on the panel under the editor and press Measure: it runs for n = 2, 4, 8 and so on up to 1024, and the table shows how many times the step count grew at each doubling of n. Check your answers: a constant function grows by about 1, n by about 2, n² by about 4, n log n by a little more than 2, log n adds one step at a time, and 2ⁿ stops in the first few dozen, not finishing within five seconds.'),
  starter: SIX_FUNCTIONS,
};

export const SIX_PROPS: MeasureProps = {
  fns: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].map((name) => ({ name })),
  cases: [{ id: 'n', label: bi('n', 'n'), gen: 'def gen(rng, n):\n    return [n]\n' }],
  sizes: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024],
};

// ── 9.3 ──

export const BS_REF = 'def find(shelf, code):\n    lo = 0\n    hi = len(shelf) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if shelf[mid] == code:\n            return mid\n        if shelf[mid] < code:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n';

const probes = (id: string, fn: string, mode: ProbesTest['mode'] = 'find'): ProbesTest => ({ kind: 'layer:csintro.cost.probes', id, fn, count: 500, maxn: 200, mode });

export const BINARY_SEARCH: CsTask = {
  id: 'csintro-m09-binary-search',
  title: bi('Двоичный поиск по полке', 'Binary search on a shelf'),
  prompt: bi(
    'Допишите функцию `find(shelf, code)`: полка `shelf` упорядочена по возрастанию, коды на ней не повторяются, и функция должна вернуть номер коробки с кодом `code` или -1, если такого кода нет. Используйте двоичный поиск с указателями `lo` и `hi`. Проверка пройдёт по 500 случайным полкам, среди которых есть пустая полка и полка из одной коробки, и на каждой проследит, чтобы функция заглянула не больше чем в ⌈log₂(n + 1)⌉ коробок: на полке из 200 коробок это 8.',
    'Complete the function `find(shelf, code)`: the shelf `shelf` is sorted in ascending order, its codes do not repeat, and the function must return the position of the box with the code `code`, or -1 if there is no such code. Use binary search with the pointers `lo` and `hi`. The check goes through 500 random shelves, including an empty shelf and a shelf of one box, and on each makes sure the function looks into no more than ⌈log₂(n + 1)⌉ boxes: on a shelf of 200 boxes that is 8.'),
  starter: 'def find(shelf, code):\n    lo = 0\n    hi = len(shelf) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        ...\n    return -1\n\n\nprint(find([3, 8, 15, 23, 42], 23))\n',
  tests: [{ kind: 'values', id: 'examples', fn: 'find', cases: [{ args: [[3, 8, 15, 23, 42], 23], expect: 3 }, { args: [[3, 8, 15, 23, 42], 4], expect: -1 }, { args: [[], 4], expect: -1 }] }, probes('shelves', 'find')],
  layers: COST,
  pass: [
    `${BS_REF}\nprint(find([3, 8, 15, 23, 42], 23))\n`,
    'def find(shelf, code):\n    return search(shelf, code, 0, len(shelf) - 1)\n\n\ndef search(shelf, code, lo, hi):\n    if lo > hi:\n        return -1\n    mid = (lo + hi) // 2\n    if shelf[mid] < code:\n        return search(shelf, code, mid + 1, hi)\n    if shelf[mid] > code:\n        return search(shelf, code, lo, mid - 1)\n    return mid\n',
  ],
  fail: [
    FIND_LINEAR,
    'def find(shelf, code):\n    lo = 0\n    hi = len(shelf) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if shelf[mid] == code:\n            return mid\n        if shelf[mid] < code:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n',
    'def find(shelf, code):\n    lo = 0\n    hi = len(shelf)\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if shelf[mid] == code:\n            return mid\n        if shelf[mid] < code:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n',
    'def find(shelf, code):\n    if code in shelf:\n        return shelf.index(code)\n    return -1\n',
  ],
};

// ── 9.4 ──

export const TIMING: CsTask = {
  id: 'csintro-m09-timing',
  title: bi('Секундомер и две сверки', 'A stopwatch and two reconciliations'),
  prompt: bi(
    'Программа сверяет учётную книгу с полкой двумя способами и замеряет время каждого функцией `time.perf_counter()`, которая возвращает показание секундомера в секундах. Запустите её два-три раза подряд и сравните числа: как растёт время медленной сверки при удвоении n, как растёт время быстрой и одинаковы ли числа от запуска к запуску.',
    'The program reconciles the ledger with the shelf in two ways and times each with the function `time.perf_counter()`, which returns a stopwatch reading in seconds. Run it two or three times in a row and compare the numbers: how the time of the slow reconciliation grows when n doubles, how the time of the fast one grows, and whether the numbers stay the same from run to run.'),
  starter: {
    ru: 'import time\n\n\ndef missing_slow(book, shelf):\n    result = []\n    for code in book:\n        if code not in shelf:\n            result.append(code)\n    return result\n\n\ndef missing_fast(book, shelf):\n    seen = {}\n    for code in shelf:\n        seen[code] = True\n    result = []\n    for code in book:\n        if code not in seen:\n            result.append(code)\n    return result\n\n\nfor n in [1000, 2000, 4000, 8000]:\n    book = list(range(n))\n    shelf = list(range(0, 2 * n, 2))\n    t0 = time.perf_counter()\n    missing_slow(book, shelf)\n    t1 = time.perf_counter()\n    missing_fast(book, shelf)\n    t2 = time.perf_counter()\n    print("n =", n, "медленная:", round((t1 - t0) * 1000, 1), "мс, быстрая:", round((t2 - t1) * 1000, 2), "мс")\n',
    en: 'import time\n\n\ndef missing_slow(book, shelf):\n    result = []\n    for code in book:\n        if code not in shelf:\n            result.append(code)\n    return result\n\n\ndef missing_fast(book, shelf):\n    seen = {}\n    for code in shelf:\n        seen[code] = True\n    result = []\n    for code in book:\n        if code not in seen:\n            result.append(code)\n    return result\n\n\nfor n in [1000, 2000, 4000, 8000]:\n    book = list(range(n))\n    shelf = list(range(0, 2 * n, 2))\n    t0 = time.perf_counter()\n    missing_slow(book, shelf)\n    t1 = time.perf_counter()\n    missing_fast(book, shelf)\n    t2 = time.perf_counter()\n    print("n =", n, "slow:", round((t1 - t0) * 1000, 1), "ms, fast:", round((t2 - t1) * 1000, 2), "ms")\n',
  },
};

export const MISSING_REF = 'def missing(book, shelf):\n    seen = {}\n    for code in shelf:\n        seen[code] = True\n    result = []\n    for code in book:\n        if code not in seen:\n            result.append(code)\n    return result\n';
const MISSING_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 25)\n    book = rng.sample(range(1, 200), n)\n    shelf = [c for c in book if rng.random() < 0.6] + [rng.randint(200, 300) for _ in range(rng.randint(0, 3))]\n    rng.shuffle(shelf)\n    return [book, shelf]\n';
const MISSING_BIG = 'def gen(rng, n):\n    book = list(range(n))\n    rng.shuffle(book)\n    shelf = [c for c in book if c % 3]\n    rng.shuffle(shelf)\n    return [book, shelf]\n';

export const doublingTest = (id: string, fn: string, gen: string): DoublingTest => ({ kind: 'layer:csintro.cost.doubling', id, fn, gen, sizes: [1000, 2000, 4000, 8000], maxRatio: 2.3 });

const MISSING_SLOW = 'def missing(book, shelf):\n    result = []\n    for code in book:\n        if code not in shelf:\n            result.append(code)\n    return result\n';

export const MISSING: CsTask = {
  id: 'csintro-m09-missing',
  title: bi('Сверка за один проход', 'Reconciliation in one pass'),
  prompt: bi(
    'Функция `missing(book, shelf)` возвращает коды из учётной книги `book`, которых нет на полке `shelf`, в порядке книги. Сейчас она для каждого кода книги просматривает всю полку. Перепишите её так, чтобы она сначала один раз прошла по полке и записала её коды в словарь, а потом проверяла коды книги по словарю. Проверка сравнит ответы с эталоном и посчитает операции на 1000, 2000, 4000 и 8000 кодах: каждое повторение цикла, каждый вызов и каждую коробку, которую просматривает `in` по списку. При удвоении n число операций должно расти не больше чем в 2,3 раза.',
    'The function `missing(book, shelf)` returns the codes of the ledger `book` that are not on the shelf `shelf`, in the order of the ledger. Now it looks through the whole shelf for every code of the ledger. Rewrite it so that it first goes over the shelf once and writes its codes into a dictionary, and then checks the codes of the ledger against the dictionary. The check compares the answers with a reference and counts the operations on 1000, 2000, 4000 and 8000 codes: every repetition of a loop, every call and every box that `in` looks at in a list. When n doubles, the operations must grow at most 2.3 times.'),
  starter: `${MISSING_SLOW}\nprint(missing([5, 8, 13, 21], [21, 5]))\n`,
  tests: [
    { kind: 'property', id: 'same', fn: 'missing', ref: MISSING_REF, gen: MISSING_GEN, count: 60, edge: [[[], []], [[1, 2], []], [[], [1]]] },
    doublingTest('linear', 'missing', MISSING_BIG),
  ],
  layers: COST,
  pass: [
    `${MISSING_REF}\nprint(missing([5, 8, 13, 21], [21, 5]))\n`,
    'def missing(book, shelf):\n    on_shelf = set(shelf)\n    return [code for code in book if code not in on_shelf]\n',
  ],
  fail: [
    MISSING_SLOW,
    'def missing(book, shelf):\n    seen = {}\n    for code in shelf:\n        seen[code] = True\n    result = []\n    for code in book:\n        if code in seen:\n            result.append(code)\n    return result\n',
    'def missing(book, shelf):\n    seen = {}\n    for code in shelf:\n        seen[code] = True\n    result = []\n    for code in sorted(book):\n        if code not in seen:\n            result.append(code)\n    return result\n',
  ],
};

// ── lab 9.L ──

export const RECONCILE_SLOW = 'def reconcile(book, counted):\n    result = []\n    for code, qty in book:\n        if counted.count(code) != qty:\n            result.append(code)\n    return result\n';
export const RECONCILE_REF = 'def reconcile(book, counted):\n    scans = {}\n    for code in counted:\n        scans[code] = scans.get(code, 0) + 1\n    result = []\n    for code, qty in book:\n        if scans.get(code, 0) != qty:\n            result.append(code)\n    return result\n';
const RECONCILE_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 20)\n    codes = rng.sample(range(100, 400), n)\n    book = [[c, rng.randint(0, 4)] for c in codes]\n    counted = []\n    for c, q in book:\n        counted += [c] * max(0, q + rng.choice([0, 0, 0, -1, 1]))\n    counted += [rng.randint(400, 450) for _ in range(rng.randint(0, 2))]\n    rng.shuffle(counted)\n    return [book, counted]\n';
const RECONCILE_BIG = 'def gen(rng, n):\n    book = [[c, rng.randint(0, 3)] for c in range(n)]\n    rng.shuffle(book)\n    counted = []\n    for c, q in book:\n        counted += [c] * max(0, q + rng.choice([0, 0, 0, -1, 1]))\n    rng.shuffle(counted)\n    return [book, counted]\n';

export const LAB_RECONCILE: CsTask = {
  id: 'csintro-m09-lab-reconcile',
  title: bi('Сверка остатков', 'Stock reconciliation'),
  prompt: bi(
    'Учётная книга `book` — это список пар `[код, количество]`, где количество показывает, сколько единиц товара должно лежать на складе. Список `counted` содержит коды, которые сканер прочитал при пересчёте, по одному на каждую найденную единицу. Функция `reconcile` возвращает коды из книги, у которых число сканов не совпадает с количеством, в порядке книги. Сейчас для каждого кода она пересчитывает весь список сканов методом `count`, и на тысяче товаров это 12 секунд. Перепишите её так, чтобы сканы считались за один проход по `counted`.',
    'The ledger `book` is a list of pairs `[code, quantity]`: that many units of the item should be in the warehouse. The list `counted` holds the codes the scanner read during the stocktake, one for each unit found. The function `reconcile` returns the codes of the ledger whose number of scans does not match the quantity, in the order of the ledger. Now it recounts the whole list of scans with the method `count` for every code, and on a thousand items that takes 12 seconds. Rewrite it so that the scans are counted in one pass over `counted`.'),
  starter: `${RECONCILE_SLOW}\nprint(reconcile([[101, 2], [102, 1], [103, 0]], [101, 102, 102]))\n`,
  tests: [
    { kind: 'property', id: 'same', fn: 'reconcile', ref: RECONCILE_REF, gen: RECONCILE_GEN, count: 80, edge: [[[], []], [[[5, 0]], []], [[[5, 1]], [5, 5]]] },
    doublingTest('linear', 'reconcile', RECONCILE_BIG),
  ],
  layers: COST,
  goals: [
    { id: 'same', label: bi('Цель 1: новая сверка даёт тот же результат, что и эталон, на скрытых тестах', 'Goal 1: the new reconciliation gives the same result as the reference on hidden tests'), check: { when: "code.tasks[id=csintro-m09-lab-reconcile].tests[id=same].pass = true" } },
    { id: 'linear', label: bi('Цель 2: на 1000, 2000, 4000 и 8000 товарах число операций при каждом удвоении растёт не больше чем в 2,3 раза', 'Goal 2: on 1000, 2000, 4000 and 8000 items the operations grow at most 2.3 times per doubling'), check: { when: "code.tasks[id=csintro-m09-lab-reconcile].tests[id=linear].pass = true" } },
  ],
  pass: [
    `${RECONCILE_REF}\nprint(reconcile([[101, 2], [102, 1], [103, 0]], [101, 102, 102]))\n`,
    'def reconcile(book, counted):\n    scans = {}\n    for code in counted:\n        if code in scans:\n            scans[code] += 1\n        else:\n            scans[code] = 1\n    return [code for code, qty in book if scans.get(code, 0) != qty]\n',
  ],
  fail: [
    RECONCILE_SLOW,
    'def reconcile(book, counted):\n    scans = {}\n    for code in counted:\n        scans[code] = 1\n    result = []\n    for code, qty in book:\n        if scans.get(code, 0) != qty:\n            result.append(code)\n    return result\n',
    'def reconcile(book, counted):\n    result = []\n    for code, qty in book:\n        n = 0\n        for c in counted:\n            if c == code:\n                n += 1\n        if n != qty:\n            result.append(code)\n    return result\n',
  ],
};

export const LAB_GROWTH_FNS = 'def f(n):\n    pairs = 0\n    for i in range(n):\n        for j in range(i):\n            pairs = pairs + 1\n    return pairs\n\n\ndef g(n):\n    boxes = 0\n    while n > 0:\n        n = n // 2\n        boxes = boxes + 1\n    return boxes\n\n\ndef h(n):\n    rows = 0\n    for i in range(0, n, 3):\n        rows = rows + 1\n    return rows\n';

const declared: DeclaredTest = { kind: 'layer:csintro.cost.declared', id: 'growth', key: { f: 'n^2', g: 'log n', h: 'n' }, sizes: { f: [250, 500, 1000, 2000], g: [1000, 2000, 4000, 8000], h: [1000, 2000, 4000, 8000] } };

export const LAB_GROWTH: CsTask = {
  id: 'csintro-m09-lab-growth',
  title: bi('Три функции отчёта', 'Three report functions'),
  prompt: bi(
    'Отчёт склада вызывает три функции: `f` считает пары товаров для сравнения, `g` считает, сколько раз партию можно разделить пополам, а `h` считает строки сводки, по одной на три товара. Прочитайте их код и запишите в словарь `answer` порядок роста каждой: `"1"`, `"log n"`, `"n"`, `"n log n"`, `"n^2"` или `"2^n"`. Проверка замерит шаги каждой функции на удвоенных размерах и покажет замер рядом с вашим ответом.',
    'The warehouse report calls three functions: `f` counts pairs of items to compare, `g` counts how many times a batch can be split in half, and `h` counts the rows of a summary, one per three items. Read their code and write into the dictionary `answer` the growth rate of each: `"1"`, `"log n"`, `"n"`, `"n log n"`, `"n^2"` or `"2^n"`. The check measures the steps of each function on doubling sizes and shows the measurement next to your answer.'),
  starter: `${LAB_GROWTH_FNS}\n\nanswer = {"f": "?", "g": "?", "h": "?"}\n`,
  tests: [declared],
  layers: COST,
  goals: [{ id: 'growth', label: bi('Цель 3: порядок роста трёх функций назван верно и подтверждён замером', 'Goal 3: the growth rate of the three functions is named correctly and confirmed by measurement'), check: { when: "code.tasks[id=csintro-m09-lab-growth].tests[id=growth].pass = true" } }],
  pass: [`${LAB_GROWTH_FNS}\n\nanswer = {"f": "n^2", "g": "log n", "h": "n"}\n`, `${LAB_GROWTH_FNS}\n\nanswer = {"f": "n²", "g": "log(n)", "h": "O(n)"}\n`],
  fail: [`${LAB_GROWTH_FNS}\n\nanswer = {"f": "n^2", "g": "n", "h": "n"}\n`, `${LAB_GROWTH_FNS}\n\nanswer = {"f": "n", "g": "log n", "h": "n / 3"}\n`],
};

// ── exam ──

export const EXAM_BS_FIND: CsTask = {
  id: 'csintro.exam.m09.bs-find',
  title: bi('Поиск номера читательского билета', 'Finding a library card number'),
  prompt: bi(
    'Номера читательских билетов библиотеки хранятся в упорядоченном списке без повторов. Напишите функцию `find(cards, number)`, которая возвращает позицию номера в списке или -1, если его нет, и заглядывает не больше чем в ⌈log₂(n + 1)⌉ элементов.',
    'The numbers of the library’s cards are kept in a sorted list without repeats. Write a function `find(cards, number)` that returns the position of the number in the list, or -1 if it is not there, and looks at no more than ⌈log₂(n + 1)⌉ elements.'),
  starter: 'def find(cards, number):\n    ...\n',
  tests: [probes('cards', 'find')],
  layers: COST,
  pass: [BS_REF.replace(/shelf/g, 'cards').replace(/code/g, 'number')],
  fail: ['def find(cards, number):\n    for i in range(len(cards)):\n        if cards[i] == number:\n            return i\n    return -1\n', BS_REF.replace('hi = len(shelf) - 1', 'hi = len(shelf) - 2')],
};

const LOWER_REF = 'def count_less(prices, x):\n    lo = 0\n    hi = len(prices)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if prices[mid] < x:\n            lo = mid + 1\n        else:\n            hi = mid\n    return lo\n';

export const EXAM_BS_LOWER: CsTask = {
  id: 'csintro.exam.m09.bs-lower',
  title: bi('Сколько цен ниже порога', 'How many prices are below a threshold'),
  prompt: bi(
    'Цены каталога лежат в упорядоченном по возрастанию списке без повторов. Напишите функцию `count_less(prices, x)`, которая возвращает, сколько цен строго меньше `x`, и заглядывает не больше чем в ⌈log₂(n + 1)⌉ элементов.',
    'The catalogue prices lie in a list sorted in ascending order without repeats. Write a function `count_less(prices, x)` that returns how many prices are strictly less than `x` and looks at no more than ⌈log₂(n + 1)⌉ elements.'),
  starter: 'def count_less(prices, x):\n    ...\n',
  tests: [probes('prices', 'count_less', 'lower')],
  layers: COST,
  pass: [LOWER_REF],
  fail: ['def count_less(prices, x):\n    return len([p for p in prices if p < x])\n', LOWER_REF.replace('prices[mid] < x', 'prices[mid] <= x')],
};

const COMMON_REF = 'def common(a, b):\n    in_b = {}\n    for code in b:\n        in_b[code] = True\n    return [code for code in a if code in in_b]\n';
const REPEAT_REF = 'def first_repeat(codes):\n    seen = {}\n    for code in codes:\n        if code in seen:\n            return code\n        seen[code] = True\n    return None\n';

export const EXAM_COMMON: CsTask = {
  id: 'csintro.exam.m09.common',
  title: bi('Общие коды двух складов', 'Codes common to two warehouses'),
  prompt: bi(
    'Напишите функцию `common(a, b)`, которая возвращает коды из списка `a`, которые есть и в списке `b`, в порядке списка `a`. Коды внутри каждого списка не повторяются. При удвоении длины списков число операций должно расти не больше чем в 2,3 раза; `in` по списку считается за столько операций, сколько элементов он просмотрел.',
    'Write a function `common(a, b)` that returns the codes of the list `a` that are also in the list `b`, in the order of `a`. The codes within each list do not repeat. When the lists double in length, the operation count must grow at most 2.3 times; `in` on a list counts as many operations as the elements it looked at.'),
  starter: 'def common(a, b):\n    ...\n',
  tests: [
    { kind: 'property', id: 'same', fn: 'common', ref: COMMON_REF, gen: 'def gen(rng, i):\n    a = rng.sample(range(100), rng.randint(0, 20))\n    b = rng.sample(range(100), rng.randint(0, 20))\n    return [a, b]\n', count: 50 },
    doublingTest('linear', 'common', 'def gen(rng, n):\n    a = rng.sample(range(3 * n), n)\n    b = rng.sample(range(3 * n), n)\n    return [a, b]\n'),
  ],
  layers: COST,
  pass: [COMMON_REF],
  fail: ['def common(a, b):\n    return [code for code in a if code in b]\n', 'def common(a, b):\n    in_b = set(b)\n    return [code for code in b if code in set(a)]\n'],
};

export const EXAM_REPEAT: CsTask = {
  id: 'csintro.exam.m09.repeat',
  title: bi('Первый повторный скан', 'The first repeated scan'),
  prompt: bi(
    'Сканер на кассе иногда читает товар дважды. Напишите функцию `first_repeat(codes)`, которая возвращает первый код, встретившийся в списке второй раз, или `None`, если повторов нет. При удвоении длины списка число операций должно расти не больше чем в 2,3 раза; `in` по списку считается за столько операций, сколько элементов он просмотрел.',
    'The scanner at the till sometimes reads an item twice. Write a function `first_repeat(codes)` that returns the first code met in the list for the second time, or `None` if there are no repeats. When the list doubles in length, the operation count must grow at most 2.3 times; `in` on a list counts as many operations as the elements it looked at.'),
  starter: 'def first_repeat(codes):\n    ...\n',
  tests: [
    { kind: 'property', id: 'same', fn: 'first_repeat', ref: REPEAT_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(0, 30) for _ in range(rng.randint(0, 15))]]\n', count: 60 },
    doublingTest('linear', 'first_repeat', 'def gen(rng, n):\n    codes = list(range(n))\n    rng.shuffle(codes)\n    return [codes + [codes[n // 2]]]\n'),
  ],
  layers: COST,
  pass: [REPEAT_REF],
  fail: ['def first_repeat(codes):\n    for i in range(len(codes)):\n        if codes[i] in codes[:i]:\n            return codes[i]\n    return None\n', 'def first_repeat(codes):\n    seen = {}\n    for code in codes:\n        seen[code] = True\n        if code in seen:\n            return code\n    return None\n'],
};

const BETWEEN_REF = 'import bisect\n\n\ndef count_between(prices, lo, hi):\n    return bisect.bisect_right(prices, hi) - bisect.bisect_left(prices, lo)\n';
const bisectRule: TestSpec = { kind: 'structure', id: 'bisect', rules: [{ rule: { import: 'bisect' }, say: bi('В этой задаче нужно разобраться с модулем `bisect` по документации, поэтому решение должно им пользоваться.', 'The task is to learn the module `bisect` from the documentation, so the solution has to use it.') }] };

export const EXAM_BETWEEN: CsTask = {
  id: 'csintro.exam.m09.between',
  title: bi('Цены в диапазоне', 'Prices in a range'),
  prompt: bi(
    'Модуль `bisect` стандартной библиотеки, который в курсе не разбирали, ищет место в упорядоченном списке двоичным поиском. Найдите в документации Python его функции и напишите функцию `count_between(prices, lo, hi)`, которая возвращает, сколько цен в упорядоченном списке `prices` (цены могут повторяться) лежит в диапазоне от `lo` до `hi` включительно.',
    'The standard library module `bisect`, which the course has not covered, finds a place in a sorted list by binary search. Find its functions in the Python documentation and write a function `count_between(prices, lo, hi)` that returns how many prices in the sorted list `prices` (prices may repeat) lie between `lo` and `hi` inclusive.'),
  starter: 'import bisect\n\n\ndef count_between(prices, lo, hi):\n    ...\n',
  tests: [
    { kind: 'property', id: 'same', fn: 'count_between', ref: BETWEEN_REF, gen: 'def gen(rng, i):\n    prices = sorted(rng.randint(1, 50) for _ in range(rng.randint(0, 30)))\n    lo = rng.randint(0, 50)\n    return [prices, lo, lo + rng.randint(0, 20)]\n', count: 80, edge: [[[], 1, 5], [[3, 3, 3], 3, 3], [[1, 2, 3], 4, 9]] },
    bisectRule,
  ],
  pass: [BETWEEN_REF, 'from bisect import bisect_left, bisect_right\n\n\ndef count_between(prices, lo, hi):\n    return bisect_right(prices, hi) - bisect_left(prices, lo)\n'],
  fail: ['import bisect\n\n\ndef count_between(prices, lo, hi):\n    return bisect.bisect_left(prices, hi) - bisect.bisect_left(prices, lo)\n', 'def count_between(prices, lo, hi):\n    return len([p for p in prices if lo <= p <= hi])\n'],
};

const INSERT_REF = 'import bisect\n\n\ndef add_card(cards, number):\n    bisect.insort(cards, number)\n    return cards\n';

export const EXAM_INSORT: CsTask = {
  id: 'csintro.exam.m09.insort',
  title: bi('Новый читательский билет', 'A new library card'),
  prompt: bi(
    'Модуль `bisect` стандартной библиотеки, который в курсе не разбирали, вставляет элемент в упорядоченный список так, что порядок не нарушается. Найдите нужную функцию в документации Python и напишите функцию `add_card(cards, number)`, которая вставляет номер в упорядоченный список `cards` на своё место и возвращает этот же список.',
    'The standard library module `bisect`, which the course has not covered, can insert an element into a sorted list so that the order is kept. Find the right function in the Python documentation and write a function `add_card(cards, number)` that inserts the number into the sorted list `cards` at its place and returns that same list.'),
  starter: 'import bisect\n\n\ndef add_card(cards, number):\n    ...\n',
  tests: [
    { kind: 'property', id: 'same', fn: 'add_card', ref: INSERT_REF, gen: 'def gen(rng, i):\n    return [sorted(rng.sample(range(1, 100), rng.randint(0, 20))), rng.randint(0, 101)]\n', count: 60, edge: [[[], 5], [[1, 2], 0], [[1, 2], 9]] },
    bisectRule,
  ],
  pass: [INSERT_REF, 'from bisect import bisect_left\n\n\ndef add_card(cards, number):\n    cards.insert(bisect_left(cards, number), number)\n    return cards\n'],
  fail: ['import bisect\n\n\ndef add_card(cards, number):\n    cards.append(number)\n    return cards\n', 'def add_card(cards, number):\n    cards.append(number)\n    cards.sort()\n    return cards\n'],
};

export const EXAM_TASKS: CsTask[] = [EXAM_BS_FIND, EXAM_BS_LOWER, EXAM_COMMON, EXAM_REPEAT, EXAM_BETWEEN, EXAM_INSORT];

export const M09_TASK_LIST: CsTask[] = [STEPS_RUN, MEASURE_FIND, FIRST_OVER, SIX_MEASURE, BINARY_SEARCH, TIMING, MISSING, LAB_RECONCILE, LAB_GROWTH, ...EXAM_TASKS];
