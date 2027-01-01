// Code tasks of module 10 «Сортировка»: the editors of lessons 10.1–10.4,
// the sorting centre lab and the module exam. Sorts are checked by the cost
// layer of module 9 (m09/cost-layer.ts): `sorts` runs a function on random
// lists with repeats and on the edge cases, `compares` counts comparisons on
// a list of a given order. Editors with a race panel let the learner release
// their sort onto a lane of the race (models/race.ts).

import { bi } from '../../../core/i18n';
import type { Section } from '../../../core/types';
import type { TestSpec } from '../../../engine/code/types';
import { editorProps, type CsTask } from '../shared';
import type { ComparesTest, SortsTest } from '../m09/cost-layer';
import type { RaceProps } from './models/race';

export const COST = ['csintro.cost'];

/** An editor with the race panel under it. */
export function raced(id: string, t: CsTask, props: RaceProps, step: Section['step'] = 'practice'): Section {
  return { id, kind: 'widget', step, widget: 'code', props: { ...editorProps(t), panels: ['csintro.race'], panelProps: props } };
}

const sorts = (id: string, fn: string, stable = false, count = 300, maxn = 40): SortsTest => ({ kind: 'layer:csintro.cost.sorts', id, fn, count, maxn, ...(stable ? { stable: true } : {}) });
const compares = (id: string, fn: string, n: number, order: ComparesTest['order'], max: number): ComparesTest => ({ kind: 'layer:csintro.cost.compares', id, fn, n, order, max });
const noBuiltin = (id = 'own'): TestSpec => ({
  kind: 'structure', id,
  rules: [
    { rule: { call: 'sorted' }, must: false, say: bi('В этом задании нужно написать сортировку самому, поэтому встроенная функция `sorted` здесь не годится.', 'The task is to write the sort yourself, so the built-in `sorted` will not do here.') },
    { rule: { call: '.sort' }, must: false, say: bi('В этом задании нужно написать сортировку самому, поэтому метод `sort` здесь не годится.', 'The task is to write the sort yourself, so the method `sort` will not do here.') },
  ],
});

// ── 10.1 ──

export const INSERTION_REF = 'def insertion_sort(xs):\n    for i in range(1, len(xs)):\n        x = xs[i]\n        j = i - 1\n        while j >= 0 and x < xs[j]:\n            xs[j + 1] = xs[j]\n            j = j - 1\n        xs[j + 1] = x\n';
export const SELECTION_REF = 'def selection_sort(xs):\n    for i in range(len(xs) - 1):\n        m = i\n        for j in range(i + 1, len(xs)):\n            if xs[j] < xs[m]:\n                m = j\n        xs[i], xs[m] = xs[m], xs[i]\n';

const INSERT_AT_REF = 'def insert_at(xs, i):\n    x = xs[i]\n    j = i - 1\n    while j >= 0 and x < xs[j]:\n        xs[j + 1] = xs[j]\n        j = j - 1\n    xs[j + 1] = x\n    return xs\n';

/** The first rung before insertion sort: one insertion with one line missing. */
export const INSERT_AT: CsTask = {
  id: 'csintro-m10-insert-at',
  title: bi('Вставить один элемент', 'Insert one element'),
  prompt: bi(
    'Сортировка вставками повторяет одно и то же действие: берёт очередной элемент и вставляет его среди уже упорядоченных элементов слева. Функция `insert_at(xs, i)` делает это действие один раз: элементы `xs[0]` … `xs[i - 1]` уже стоят по возрастанию, а элемент `xs[i]` нужно поставить на своё место. В функции не хватает одной строки, которая сдвигает больший элемент на одну клетку вправо. Допишите её вместо `...` и запустите программу: она должна напечатать `[1, 3, 4, 6, 9]`. Если в ответе одно число повторяется, а другое пропало, значит, копирование идёт не в ту сторону: значение `xs[j]` нужно записать в клетку справа от него, `xs[j + 1]`.',
    'Insertion sort repeats one and the same action: it takes the next element and inserts it among the already sorted elements on its left. The function `insert_at(xs, i)` does this action once: the elements `xs[0]` … `xs[i - 1]` already stand in ascending order, and the element `xs[i]` has to be put into its place. The function lacks one line, the one that moves a greater element one cell to the right. Write it in place of `...` and run the program: it must print `[1, 3, 4, 6, 9]`. If one number in the answer repeats and another is gone, the copying goes the wrong way: the value `xs[j]` has to be written into the cell to its right, `xs[j + 1]`.'),
  starter: {
    ru: 'def insert_at(xs, i):\n    x = xs[i]  # вставляем x\n    j = i - 1  # клетка слева\n    while j >= 0 and x < xs[j]:\n        # xs[j] на клетку\n        # вправо\n        ...\n        j = j - 1\n    # x в свободную клетку\n    xs[j + 1] = x\n    return xs\n\n\nprint(insert_at([1, 4, 6, 9, 3], 4))\n',
    en: 'def insert_at(xs, i):\n    x = xs[i]  # we insert x\n    j = i - 1  # cell on left\n    while j >= 0 and x < xs[j]:\n        # xs[j] one cell\n        # to the right\n        ...\n        j = j - 1\n    # x into the free cell\n    xs[j + 1] = x\n    return xs\n\n\nprint(insert_at([1, 4, 6, 9, 3], 4))\n',
  },
  tests: [
    { kind: 'values', id: 'examples', fn: 'insert_at', cases: [{ args: [[3, 1], 1], expect: [1, 3] }, { args: [[1, 4, 6, 9, 3], 4], expect: [1, 3, 4, 6, 9] }, { args: [[2, 5, 0], 2], expect: [0, 2, 5] }, { args: [[2, 5, 7], 2], expect: [2, 5, 7] }, { args: [[4, 4, 1], 2], expect: [1, 4, 4] }, { args: [[8], 0], expect: [8] }] },
    { kind: 'property', id: 'random', fn: 'insert_at', ref: INSERT_AT_REF, shrink: false, gen: 'def gen(rng, k):\n    n = rng.randint(1, 2 + k // 6)\n    xs = sorted(rng.randint(0, 20) for _ in range(n - 1)) + [rng.randint(0, 20)]\n    return [xs, n - 1]\n', count: 60 },
  ],
  pass: [
    `${INSERT_AT_REF}\n\nprint(insert_at([1, 4, 6, 9, 3], 4))\n`,
    INSERT_AT_REF.replace('xs[j + 1] = xs[j]\n', 'xs[j + 1] = xs[j]  # shift\n'),
  ],
  fail: [
    INSERT_AT_REF.replace('xs[j + 1] = xs[j]\n', 'xs[j] = xs[j + 1]\n'),
    INSERT_AT_REF.replace('    xs[j + 1] = x\n', ''),
    INSERT_AT_REF.replace('xs[j + 1] = xs[j]\n', 'pass\n'),
  ],
};

export const INSERTION: CsTask = {
  id: 'csintro-m10-insertion',
  title: bi('Сортировка вставками', 'Insertion sort'),
  prompt: bi(
    'Допишите функцию `insertion_sort(xs)`: она упорядочивает список `xs` по возрастанию на месте, не создавая нового списка. Берите элементы по одному слева направо и сдвигайте каждый влево, пока слева от него не окажется элемент не больше него. Проверка прогонит функцию на 300 случайных списках с повторами и посчитает сравнения на 1000 почти упорядоченных элементах: их должно быть не больше 3000. Когда проверка пройдёт, выпустите сортировку на дорожку гонки под редактором.',
    'Complete the function `insertion_sort(xs)`: it sorts the list `xs` in ascending order in place, without creating a new one. Take the elements one by one from left to right and shift each to the left until the element to its left is not greater than it. The check runs the function on 300 random lists with repeats and counts the comparisons on 1000 nearly sorted elements: there must be at most 3000. When the check passes, release the sort onto a lane of the race under the editor.'),
  starter: {
    ru: 'def insertion_sort(xs):\n    # 1. Элементы по одному,\n    #    начиная с номера 1\n    for i in range(1, len(xs)):\n        # 2. x = xs[i],\n        #    j = клетка слева\n        x = xs[i]\n        j = i - 1\n        # 3. Как в insert_at:\n        #    пока j >= 0 и\n        #    x < xs[j], пишите\n        #    xs[j + 1] = xs[j]\n        #    и уменьшайте j\n        ...\n        # 4. x в свободную\n        #    клетку\n        ...\n\n\nnumbers = [5, 2, 8, 1, 9, 3]\ninsertion_sort(numbers)\nprint(numbers)\n',
    en: 'def insertion_sort(xs):\n    # 1. Elements one by one,\n    #    from number 1\n    for i in range(1, len(xs)):\n        # 2. x = xs[i],\n        #    j = cell on left\n        x = xs[i]\n        j = i - 1\n        # 3. As in insert_at:\n        #    while j >= 0 and\n        #    x < xs[j], write\n        #    xs[j + 1] = xs[j]\n        #    and decrease j\n        ...\n        # 4. x into the free\n        #    cell\n        ...\n\n\nnumbers = [5, 2, 8, 1, 9, 3]\ninsertion_sort(numbers)\nprint(numbers)\n',
  },
  tests: [sorts('random', 'insertion_sort'), compares('nearly', 'insertion_sort', 1000, 'nearly', 3000), noBuiltin()],
  layers: COST,
  pass: [
    `${INSERTION_REF}\n\nnumbers = [5, 2, 8, 1, 9, 3]\ninsertion_sort(numbers)\nprint(numbers)\n`,
    'def insertion_sort(xs):\n    for i in range(1, len(xs)):\n        j = i\n        while j > 0 and xs[j] < xs[j - 1]:\n            xs[j], xs[j - 1] = xs[j - 1], xs[j]\n            j = j - 1\n',
  ],
  fail: [
    SELECTION_REF.replace(/selection_sort/g, 'insertion_sort'),
    INSERTION_REF.replace('range(1, len(xs))', 'range(1, len(xs) - 1)'),
    INSERTION_REF.replace('x < xs[j]', 'x <= xs[j]').replace('while j >= 0 and', 'while j > 0 and'),
    'def insertion_sort(xs):\n    xs.sort()\n',
  ],
};

export const INSERTION_RACE: RaceProps = { fn: 'insertion_sort', lanes: ['selection', 'insertion'], size: 100, order: 'nearly', offer: ['selection', 'insertion'] };

// ── 10.2 ──

const MERGE_REF = 'def merge(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if b[j] < a[i]:\n            result.append(b[j])\n            j = j + 1\n        else:\n            result.append(a[i])\n            i = i + 1\n    return result + a[i:] + b[j:]\n';
const TWO_SORTED = 'def gen(rng, i):\n    a = sorted(rng.randint(0, 30) for _ in range(rng.randint(0, 12)))\n    b = sorted(rng.randint(0, 30) for _ in range(rng.randint(0, 12)))\n    return [a, b]\n';

export const MERGE_TWO: CsTask = {
  id: 'csintro-m10-merge-two',
  title: bi('Слияние двух упорядоченных списков', 'Merging two sorted lists'),
  prompt: bi(
    'Допишите функцию `merge(a, b)`: списки `a` и `b` упорядочены по возрастанию, а функция возвращает новый упорядоченный список из всех их элементов. Держите два указателя, по одному на каждый список, и на каждом шаге переносите в результат меньший из двух элементов под указателями; когда один список кончится, допишите остаток другого. При равных элементах первым берите элемент из `a`. Встроенными `sorted` и `sort` пользоваться нельзя.',
    'Complete the function `merge(a, b)`: the lists `a` and `b` are sorted in ascending order, and the function returns a new sorted list of all their elements. Keep two pointers, one on each list, and at each step move the smaller of the two elements under the pointers into the result; when one list runs out, append the rest of the other. With equal elements take the one from `a` first. The built-in `sorted` and `sort` may not be used.'),
  starter: {
    ru: 'def merge(a, b):\n    result = []\n    i = 0  # индекс в a\n    j = 0  # индекс в b\n    # 1. Пока оба не кончились,\n    #    берите в result\n    #    меньший из a[i], b[j]\n    #    и сдвигайте его индекс\n    ...\n    # 2. Допишите остатки\n    #    a[i:] и b[j:]\n    ...\n    return result\n\n\nprint(merge([1, 4, 9], [2, 3, 10, 11]))\n',
    en: 'def merge(a, b):\n    result = []\n    i = 0  # index in a\n    j = 0  # index in b\n    # 1. While both have items,\n    #    move the smaller of\n    #    a[i], b[j] to result\n    #    and advance its index\n    ...\n    # 2. Append the rests\n    #    a[i:] and b[j:]\n    ...\n    return result\n\n\nprint(merge([1, 4, 9], [2, 3, 10, 11]))\n',
  },
  tests: [
    { kind: 'values', id: 'examples', fn: 'merge', cases: [{ args: [[1, 4, 9], [2, 3, 10, 11]], expect: [1, 2, 3, 4, 9, 10, 11] }, { args: [[], [1, 2]], expect: [1, 2] }, { args: [[5], []], expect: [5] }] },
    { kind: 'property', id: 'random', fn: 'merge', ref: MERGE_REF, gen: TWO_SORTED, count: 80 },
    noBuiltin(),
  ],
  pass: [`${MERGE_REF}\n\nprint(merge([1, 4, 9], [2, 3, 10, 11]))\n`, 'def merge(a, b):\n    result = []\n    i = j = 0\n    while i < len(a) or j < len(b):\n        if j >= len(b) or (i < len(a) and a[i] <= b[j]):\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    return result\n'],
  fail: [
    'def merge(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if b[j] < a[i]:\n            result.append(b[j])\n            j = j + 1\n        else:\n            result.append(a[i])\n            i = i + 1\n    return result\n',
    'def merge(a, b):\n    return a + b\n',
    'def merge(a, b):\n    return sorted(a + b)\n',
  ],
};

export const MERGE_SORT_REF = `${MERGE_REF}\n\ndef merge_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    mid = len(xs) // 2\n    return merge(merge_sort(xs[:mid]), merge_sort(xs[mid:]))\n`;

export const MERGE_SORT: CsTask = {
  id: 'csintro-m10-merge-sort',
  title: bi('Сортировка слиянием', 'Merge sort'),
  prompt: bi(
    'Допишите функцию `merge_sort(xs)`: она возвращает новый упорядоченный список. Список из одного элемента или пустой уже упорядочен; иначе разделите его пополам, отсортируйте половины этой же функцией и слейте их функцией `merge`. Проверка прогонит функцию на 300 случайных списках и посчитает сравнения на 1024 элементах в случайном порядке: их должно быть не больше n·log₂ n = 10 240. Когда проверка пройдёт, выпустите сортировку на дорожку гонки рядом с сортировкой вставками на 2000 элементах.',
    'Complete the function `merge_sort(xs)`: it returns a new sorted list. A list of one element or an empty one is already sorted; otherwise split it in half, sort the halves with this same function and merge them with `merge`. The check runs the function on 300 random lists and counts the comparisons on 1024 elements in random order: there must be at most n·log₂ n = 10,240. When the check passes, release the sort onto a lane of the race next to insertion sort on 2000 elements.'),
  starter: {
    ru: `${MERGE_REF}\n\ndef merge_sort(xs):\n    # 1. Базовый случай: пустой список и список из одного элемента уже упорядочены\n    if len(xs) <= 1:\n        return xs\n    # 2. Найдите середину и отсортируйте половины xs[:mid] и xs[mid:] этой же функцией\n    ...\n    # 3. Слейте две упорядоченные половины функцией merge и верните результат\n    ...\n\n\nprint(merge_sort([5, 2, 8, 1, 9, 3]))\n`,
    en: `${MERGE_REF}\n\ndef merge_sort(xs):\n    # 1. Base case: an empty list and a list of one element are already sorted\n    if len(xs) <= 1:\n        return xs\n    # 2. Find the middle and sort the halves xs[:mid] and xs[mid:] with this same function\n    ...\n    # 3. Merge the two sorted halves with merge and return the result\n    ...\n\n\nprint(merge_sort([5, 2, 8, 1, 9, 3]))\n`,
  },
  tests: [sorts('random', 'merge_sort'), compares('count', 'merge_sort', 1024, 'random', 10240), noBuiltin()],
  layers: COST,
  pass: [`${MERGE_SORT_REF}\n\nprint(merge_sort([5, 2, 8, 1, 9, 3]))\n`],
  fail: [
    `${MERGE_REF}\n\ndef merge_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    mid = len(xs) // 2\n    return merge(xs[:mid], xs[mid:])\n`,
    `${MERGE_REF}\n\ndef merge_sort(xs):\n    result = []\n    for x in xs:\n        result = merge(result, [x])\n    return result\n`,
  ],
};

export const MERGE_RACE: RaceProps = { fn: 'merge_sort', lanes: ['insertion', 'merge'], size: 2000, order: 'random', offer: ['selection', 'insertion', 'merge'] };

// ── 10.3 ──

export const QUICK_REF = 'def quick_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    mid = len(xs) // 2\n    pivot = xs[mid]\n    rest = xs[:mid] + xs[mid + 1:]\n    less = [x for x in rest if x < pivot]\n    other = [x for x in rest if not x < pivot]\n    return quick_sort(less) + [pivot] + quick_sort(other)\n';
const QUICK_FIRST = 'def quick_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    pivot = xs[0]\n    rest = xs[1:]\n    less = [x for x in rest if x < pivot]\n    other = [x for x in rest if not x < pivot]\n    return quick_sort(less) + [pivot] + quick_sort(other)\n';

export const QUICK: CsTask = {
  id: 'csintro-m10-quick',
  title: bi('Быстрая сортировка', 'Quicksort'),
  prompt: bi(
    'Сейчас функция `quick_sort` берёт опорным первый элемент. На случайном списке она работает быстро, но проверка подаёт ей 2000 уже упорядоченных элементов и разрешает меньше 60 000 сравнений. Выберите опорный элемент по-другому, чтобы уложиться в предел, и проследите, чтобы функция по-прежнему верно упорядочивала 300 случайных списков с повторами.',
    'Now the function `quick_sort` takes the first element as the pivot. On a random list it is fast, but the check gives it 2000 already sorted elements and allows fewer than 60,000 comparisons. Choose the pivot differently to stay within the limit, and keep it correct on 300 random lists with repeats.'),
  starter: `${QUICK_FIRST}\n\nprint(quick_sort([5, 2, 8, 1, 9, 3]))\n`,
  tests: [sorts('random', 'quick_sort'), compares('sorted', 'quick_sort', 2000, 'sorted', 59999), noBuiltin()],
  layers: COST,
  pass: [
    `${QUICK_REF}\n\nprint(quick_sort([5, 2, 8, 1, 9, 3]))\n`,
    'import random\n\n\ndef quick_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    k = random.randrange(len(xs))\n    pivot = xs[k]\n    rest = xs[:k] + xs[k + 1:]\n    less = [x for x in rest if x < pivot]\n    other = [x for x in rest if not x < pivot]\n    return quick_sort(less) + [pivot] + quick_sort(other)\n',
  ],
  fail: [
    QUICK_FIRST,
    'def quick_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    mid = len(xs) // 2\n    pivot = xs[mid]\n    less = [x for x in xs if x < pivot]\n    more = [x for x in xs if pivot < x]\n    return quick_sort(less) + [pivot] + quick_sort(more)\n',
  ],
};

// ── 10.4 ──

const COUNTING_REF = 'def counting_sort(marks):\n    count = [0] * 6\n    for m in marks:\n        count[m] = count[m] + 1\n    result = []\n    for mark in range(6):\n        result = result + [mark] * count[mark]\n    return result\n';

export const COUNTING: CsTask = {
  id: 'csintro-m10-counting',
  title: bi('Сортировка подсчётом', 'Counting sort'),
  prompt: bi(
    'Оценки на экзамене выставляются целыми числами от 0 до 5. Допишите функцию `counting_sort(marks)`, которая возвращает новый список оценок по возрастанию, ни разу не сравнивая оценки между собой: посчитайте, сколько раз встречается каждая оценка, и выпишите их по порядку. Проверка сравнит ответы с эталоном и замерит число операций на 1000, 2000, 4000 и 8000 оценках: при каждом удвоении числа оценок число операций должно расти не больше чем в 2,3 раза.',
    'Exam marks are whole numbers from 0 to 5. Complete the function `counting_sort(marks)` that returns a new list of the marks in ascending order without ever comparing marks with each other: count how many times each mark occurs and write them out in order. The check compares the answers with a reference and measures the number of operations on 1000, 2000, 4000 and 8000 marks: each time the number of marks doubles, the operations must grow at most 2.3 times.'),
  starter: {
    ru: 'def counting_sort(marks):\n    # count[m]: сколько раз\n    # встретилась оценка m\n    count = [0] * 6\n    # 1. Для каждой оценки m\n    #    count[m] += 1\n    ...\n    # 2. Каждую оценку 0..5\n    #    допишите в result\n    #    count[m] раз\n    result = []\n    ...\n    return result\n\n\nprint(counting_sort([3, 5, 0, 3, 2, 5, 1]))\n',
    en: 'def counting_sort(marks):\n    # count[m]: how many times\n    # the mark m occurred\n    count = [0] * 6\n    # 1. For each mark m:\n    #    count[m] += 1\n    ...\n    # 2. Each mark 0..5:\n    #    append it to result\n    #    count[m] times\n    result = []\n    ...\n    return result\n\n\nprint(counting_sort([3, 5, 0, 3, 2, 5, 1]))\n',
  },
  tests: [
    { kind: 'property', id: 'same', fn: 'counting_sort', ref: COUNTING_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(0, 5) for _ in range(rng.randint(0, 30))]]\n', count: 60, edge: [[[]], [[5]], [[0, 0, 0]]] },
    { kind: 'layer:csintro.cost.doubling', id: 'linear', fn: 'counting_sort', gen: 'def gen(rng, n):\n    return [[rng.randint(0, 5) for _ in range(n)]]\n', sizes: [1000, 2000, 4000, 8000], maxRatio: 2.3 },
    noBuiltin(),
  ],
  layers: COST,
  pass: [`${COUNTING_REF}\n\nprint(counting_sort([3, 5, 0, 3, 2, 5, 1]))\n`, 'def counting_sort(marks):\n    count = {}\n    for m in marks:\n        count[m] = count.get(m, 0) + 1\n    result = []\n    for mark in range(6):\n        for _ in range(count.get(mark, 0)):\n            result.append(mark)\n    return result\n'],
  fail: [
    'def counting_sort(marks):\n    result = list(marks)\n    for i in range(len(result)):\n        for j in range(len(result) - 1):\n            if result[j] > result[j + 1]:\n                result[j], result[j + 1] = result[j + 1], result[j]\n    return result\n',
    'def counting_sort(marks):\n    count = [0] * 6\n    for m in marks:\n        count[m] = count[m] + 1\n    result = []\n    for mark in range(1, 6):\n        result = result + [mark] * count[mark]\n    return result\n',
  ],
};

// ── lab 10.L ──

const STABLE_MERGE = `${MERGE_REF}\n\ndef merge_sort(orders):\n    if len(orders) <= 1:\n        return orders\n    mid = len(orders) // 2\n    return merge(merge_sort(orders[:mid]), merge_sort(orders[mid:]))\n`;

export const LAB_MERGE: CsTask = {
  id: 'csintro-m10-lab-merge',
  title: bi('Слияние для сортировочного центра', 'Merge sort for the sorting centre'),
  prompt: bi(
    'Напишите функцию `merge_sort(orders)`, которая возвращает новый список заказов по возрастанию времени доставки. Заказы сравниваются операторами `<` и `<=`, как числа. Сортировка должна быть устойчивой: заказы с одинаковым временем остаются в том порядке, в каком пришли. Встроенными `sorted` и `sort` пользоваться нельзя.',
    'Write a function `merge_sort(orders)` that returns a new list of the orders in ascending order of delivery time. Orders are compared with the operators `<` and `<=`, like numbers. The sort must be stable: orders with the same time stay in the order in which they came. The built-in `sorted` and `sort` may not be used.'),
  starter: 'def merge(a, b):\n    ...\n\n\ndef merge_sort(orders):\n    ...\n\n\nprint(merge_sort([30, 10, 20, 10]))\n',
  tests: [sorts('correct', 'merge_sort', true, 500, 60), compares('compares', 'merge_sort', 4096, 'random', 49152), noBuiltin()],
  layers: COST,
  goals: [
    { id: 'correct', label: bi('Цель 1: сортировка верно упорядочивает 500 случайных списков с повторами и пустой список и при этом устойчива', 'Goal 1: the sort is correct on 500 random lists with repeats and on the empty list, and it is stable'), check: { when: 'code.tasks[id=csintro-m10-lab-merge].tests[id=correct].pass = true' } },
    { id: 'compares', label: bi('Цель 2: на 4096 заказах сортировка делает не больше n·log₂ n = 49 152 сравнений', 'Goal 2: the sort makes at most n·log₂ n = 49,152 comparisons on 4096 orders'), check: { when: 'code.tasks[id=csintro-m10-lab-merge].tests[id=compares].pass = true' } },
  ],
  pass: [`${STABLE_MERGE}\n\nprint(merge_sort([30, 10, 20, 10]))\n`],
  fail: [
    STABLE_MERGE.replace('if b[j] < a[i]:', 'if b[j] <= a[i]:'),
    `${MERGE_REF}\n\ndef merge_sort(orders):\n    result = []\n    for x in orders:\n        result = merge(result, [x])\n    return result\n`,
    'def merge_sort(orders):\n    return sorted(orders)\n',
  ],
};

export const LAB_QUICK: CsTask = {
  id: 'csintro-m10-lab-quick',
  title: bi('Быстрая сортировка на упорядоченных заказах', 'Quicksort on sorted orders'),
  prompt: bi(
    'Напишите функцию `quick_sort(orders)`, которая возвращает новый упорядоченный список. Правило выбора опорного элемента придумайте сами, но помните, что заказы часто приходят уже почти упорядоченными: проверка подаст функции 2000 упорядоченных заказов и разрешит меньше 60 000 сравнений.',
    'Write a function `quick_sort(orders)` that returns a new sorted list. Choose the rule for picking the pivot yourself, but remember that orders often arrive already nearly sorted: the check gives the function 2000 sorted orders, allowing fewer than 60,000 comparisons.'),
  starter: 'def quick_sort(orders):\n    ...\n\n\nprint(quick_sort([30, 10, 20, 10]))\n',
  tests: [sorts('correct', 'quick_sort'), compares('sorted', 'quick_sort', 2000, 'sorted', 59999), noBuiltin()],
  layers: COST,
  goals: [{ id: 'sorted', label: bi('Цель 3: на 2000 упорядоченных заказах быстрая сортировка делает меньше 60 000 сравнений', 'Goal 3: the quicksort makes fewer than 60,000 comparisons on 2000 sorted orders'), check: { when: 'code.tasks[id=csintro-m10-lab-quick].tests[id=sorted].pass = true' } }],
  pass: [QUICK_REF.replace(/xs/g, 'orders').replace(/quick_sort\(orders\)/g, 'quick_sort(orders)')],
  fail: [QUICK_FIRST.replace(/xs/g, 'orders')],
};

export const LAB_RACE: RaceProps = { lanes: ['insertion', 'merge', 'quick'], size: 500, order: 'nearly' };

// ── exam ──

export const EXAM_SORT_A: CsTask = {
  id: 'csintro.exam.m10.sort-a',
  title: bi('Сортировка результатов забега', 'Sorting race results'),
  prompt: bi(
    'Напишите функцию `sort_times(times)`, которая возвращает новый список времён по возрастанию. Встроенными `sorted` и `sort` пользоваться нельзя. На 2000 временах в случайном порядке функция должна сделать не больше 80 000 сравнений.',
    'Write a function `sort_times(times)` that returns a new list of the times in ascending order. The built-in `sorted` and `sort` may not be used. On 2000 times in random order the function must make at most 80,000 comparisons.'),
  starter: 'def sort_times(times):\n    ...\n',
  tests: [sorts('correct', 'sort_times'), compares('fast', 'sort_times', 2000, 'random', 80000), noBuiltin()],
  layers: COST,
  pass: [MERGE_SORT_REF.replace(/merge_sort/g, 'sort_times'), QUICK_REF.replace(/quick_sort/g, 'sort_times')],
  fail: [`${SELECTION_REF}\n\ndef sort_times(times):\n    xs = list(times)\n    selection_sort(xs)\n    return xs\n`, 'def sort_times(times):\n    return sorted(times)\n'],
};

export const EXAM_SORT_B: CsTask = {
  id: 'csintro.exam.m10.sort-b',
  title: bi('Устойчивая сортировка посылок', 'A stable sort of parcels'),
  prompt: bi(
    'Напишите функцию `sort_parcels(parcels)`, которая возвращает новый список посылок по возрастанию веса. Посылки сравниваются операторами `<` и `<=`. Посылки одного веса должны остаться в том порядке, в каком пришли. Встроенными `sorted` и `sort` пользоваться нельзя. На 2000 посылках в случайном порядке функция должна сделать не больше 80 000 сравнений.',
    'Write a function `sort_parcels(parcels)` that returns a new list of the parcels in ascending order of weight. Parcels are compared with the operators `<` and `<=`. Parcels of the same weight must stay in the order in which they came. The built-in `sorted` and `sort` may not be used. On 2000 parcels in random order the function must make at most 80,000 comparisons.'),
  starter: 'def sort_parcels(parcels):\n    ...\n',
  tests: [sorts('correct', 'sort_parcels', true), compares('fast', 'sort_parcels', 2000, 'random', 80000), noBuiltin()],
  layers: COST,
  pass: [MERGE_SORT_REF.replace(/merge_sort/g, 'sort_parcels')],
  fail: [MERGE_SORT_REF.replace(/merge_sort/g, 'sort_parcels').replace('if b[j] < a[i]:', 'if b[j] <= a[i]:'), `${INSERTION_REF}\n\ndef sort_parcels(parcels):\n    xs = list(parcels)\n    insertion_sort(xs)\n    return xs\n`],
};

const keyRule: TestSpec = { kind: 'structure', id: 'key', rules: [{ rule: { node: 'keyword' }, say: bi('В этом задании нужно разобраться с параметрами `key` и `reverse` по документации, поэтому решение должно передавать именованный аргумент.', 'The task is to learn the parameters `key` and `reverse` from the documentation, so the solution has to pass a keyword argument.') }] };
const LATEST_REF = 'def latest_first(orders):\n    orders.sort(key=lambda o: o[1], reverse=True)\n    return orders\n';

export const EXAM_KEY_A: CsTask = {
  id: 'csintro.exam.m10.key-a',
  title: bi('Сначала поздние заказы', 'Latest orders first'),
  prompt: bi(
    'Каждый заказ записан парой `[номер, время]`. Метод списка `sort` умеет сортировать по части элемента и в обратном порядке, но в курсе об этом не рассказывалось. Найдите в документации Python параметры `key` и `reverse` метода `list.sort` и напишите `latest_first(orders)`: упорядочьте список `orders` на месте по убыванию времени и верните его. Заказы с одинаковым временем должны остаться в исходном порядке.',
    'An order is a pair `[number, time]`. The list method `sort` can sort by part of an element and in reverse; the course has not covered this. Find the parameters `key` and `reverse` of the method `list.sort` in the Python documentation and write `latest_first(orders)`: sort the list `orders` in place by descending time and return it. Orders with the same time must stay in their original order.'),
  starter: 'def latest_first(orders):\n    ...\n',
  tests: [
    { kind: 'property', id: 'same', fn: 'latest_first', ref: LATEST_REF, gen: 'def gen(rng, i):\n    return [[[k, rng.randint(1, 6)] for k in range(rng.randint(0, 15))]]\n', count: 60, edge: [[[]], [[[1, 5], [2, 5], [3, 5]]]] },
    keyRule,
  ],
  pass: [LATEST_REF, 'def latest_first(orders):\n    orders.sort(key=lambda o: -o[1])\n    return orders\n'],
  fail: ['def latest_first(orders):\n    orders.sort(key=lambda o: o[1])\n    return orders\n', 'def latest_first(orders):\n    orders.sort(key=lambda o: o[1])\n    orders.reverse()\n    return orders\n'],
};

const DISTRICT_REF = 'def by_district(orders):\n    orders.sort(key=lambda o: o[2])\n    orders.sort(key=lambda o: o[1])\n    return orders\n';

export const EXAM_KEY_B: CsTask = {
  id: 'csintro.exam.m10.key-b',
  title: bi('Заказы по районам', 'Orders by district'),
  prompt: bi(
    'Каждый заказ записан тройкой `[номер, район, время]`. Метод списка `sort` умеет сортировать по части элемента, но в курсе об этом не рассказывалось. Найдите в документации Python описание параметра `key` метода `list.sort` и то, что документация говорит об устойчивости, а затем напишите `by_district(orders)`: упорядочьте `orders` на месте по району, а внутри района по времени, и верните список.',
    'An order is a triple `[number, district, time]`. The list method `sort` can sort by part of an element; the course has not covered this. Find the description of the parameter `key` of the method `list.sort` in the Python documentation and what the documentation says about stability, and write `by_district(orders)`: sort `orders` in place by district and, within a district, by time, and return the list.'),
  starter: 'def by_district(orders):\n    ...\n',
  tests: [
    { kind: 'property', id: 'same', fn: 'by_district', ref: DISTRICT_REF, gen: "def gen(rng, i):\n    return [[[k, rng.choice(['north', 'south', 'east']), rng.randint(1, 9)] for k in range(rng.randint(0, 15))]]\n", count: 60, edge: [[[]]] },
    keyRule,
  ],
  pass: [DISTRICT_REF, 'def by_district(orders):\n    orders.sort(key=lambda o: (o[1], o[2]))\n    return orders\n'],
  fail: ['def by_district(orders):\n    orders.sort(key=lambda o: o[1])\n    orders.sort(key=lambda o: o[2])\n    return orders\n', 'def by_district(orders):\n    orders.sort(key=lambda o: o[1])\n    return orders\n'],
};

export const EXAM_TASKS: CsTask[] = [EXAM_SORT_A, EXAM_SORT_B, EXAM_KEY_A, EXAM_KEY_B];

export const M10_TASK_LIST: CsTask[] = [INSERT_AT, INSERTION, MERGE_TWO, MERGE_SORT, QUICK, COUNTING, LAB_MERGE, LAB_QUICK, ...EXAM_TASKS];
