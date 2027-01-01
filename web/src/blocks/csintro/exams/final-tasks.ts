// The practical tasks of the final exam (csintro.exam.final, plan §7.2):
// code tasks for positions 5, 7, 8 and 14, Turing machines for position 10
// and definitions in the reducer for position 12, four variants each. Every
// code task has reference solutions that pass, typical wrong ones that fail
// and a starter that fails (tests/csintro-content.test.ts runs them on real
// Python); the machines and the definitions are run through their engines in
// tests/csintro-m14-machines.test.ts and tests/csintro-m16-lambda.test.ts.
//
// Positions 5 and 7 each require a standard library function that the
// course never taught (plan §7.2: «входит в позиции 5 и 7 как обязательная
// функция из документации»); a structure rule checks the call, and the
// offline pages are in final-docs.ts. Position 7 also checks the cost: the
// layer csintro.cost (m09/cost-layer.ts) counts loop steps and every
// element a list built-in looks at, so a solution that searches a list
// inside a loop grows about four times when the input doubles and fails.

import { bi, type Bi } from '../../../core/i18n';
import type { StructCheck, TestSpec } from '../../../engine/code/types';
import type { TmTaskSet } from '../m14/machines';
import type { LambdaTaskSet } from '../m16/defs';
import { COST, doublingTest } from '../m09/tasks';
import type { CsTask } from '../shared';

const id = (s: string) => `csintro.exam.final.${s}`;

const needs = (call: string, name: Bi): TestSpec => ({
  kind: 'structure',
  id: 'doc',
  rules: [{ rule: { call }, say: bi(`Задача проверяет, умеете ли вы разобраться по справке с ${name.ru}, поэтому в решении должен быть вызов \`${call.replace(/^\./, '')}\`.`, `The task checks whether you can learn ${name.en} from the documentation, so the solution must call \`${call.replace(/^\./, '')}\`.`) } as StructCheck],
});

// ── position 5: a program by its specification, with a function from the documentation ──

const MEDIAN_REF = `import statistics


def median_minutes(log):
    times = {}
    for courier, minutes in log:
        times.setdefault(courier, []).append(minutes)
    return {c: statistics.median(m) for c, m in times.items()}
`;

export const F_MEDIAN: CsTask = {
  id: id('median'),
  title: bi('Медиана времени доставки', 'The median delivery time'),
  prompt: bi(
    'Служба доставки ведёт журнал `log`: список пар `[курьер, минуты]`, по паре на каждую доставку. Напишите функцию `median_minutes(log)`, которая возвращает словарь: каждому курьеру из журнала соответствует медиана его минут. Медиана — это среднее по порядку значение: у `[30, 12, 45]` она равна 30, а у `[10, 20, 40, 50]` она равна среднему двух средних значений, то есть 30,0. Посчитайте её функцией `statistics.median` из стандартной библиотеки. В курсе её не было: что она делает, расскажут `help(statistics.median)` и справка Python.',
    'A delivery service keeps a log `log`: a list of pairs `[courier, minutes]`, one pair for each delivery. Write a function `median_minutes(log)` that returns a dictionary: each courier in the log is mapped to the median of their minutes. The median is the middle value in order: for `[30, 12, 45]` it is 30, and for `[10, 20, 40, 50]` it is the mean of the two middle values, that is 30.0. Compute it with the function `statistics.median` from the standard library. The course has not covered it: `help(statistics.median)` and the Python documentation tell you what it does.'),
  starter: 'import statistics\n\n\ndef median_minutes(log):\n    ...\n\n\nprint(median_minutes([["A17", 30], ["B04", 12], ["A17", 45], ["A17", 12]]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'median_minutes', cases: [
      { args: [[['A17', 30], ['B04', 12], ['A17', 45], ['A17', 12]]], expect: { A17: 30, B04: 12 } },
      { args: [[['C1', 10], ['C1', 50], ['C1', 20], ['C1', 40]]], expect: { C1: 30.0 } },
      { args: [[]], expect: {} },
    ] },
    { kind: 'property', id: 'random', fn: 'median_minutes', ref: MEDIAN_REF, gen: 'def gen(rng, i):\n    names = ["A17", "B04", "C22", "D09"]\n    return [[[rng.choice(names), rng.randint(5, 90)] for _ in range(rng.randint(0, 14))]]\n', count: 60 },
    needs('statistics.median', bi('функцией `statistics.median`', 'the function `statistics.median`')),
  ],
  pass: [
    MEDIAN_REF,
    'from statistics import median\n\n\ndef median_minutes(log):\n    out = {}\n    for name in {c for c, _ in log}:\n        out[name] = median([m for c, m in log if c == name])\n    return out\n',
  ],
  fail: [
    // The mean instead of the median.
    'import statistics\n\n\ndef median_minutes(log):\n    times = {}\n    for c, m in log:\n        times.setdefault(c, []).append(m)\n    return {c: sum(m) / len(m) for c, m in times.items()}\n',
    // The middle element of the unsorted list.
    'import statistics\n\n\ndef median_minutes(log):\n    times = {}\n    for c, m in log:\n        times.setdefault(c, []).append(m)\n    return {c: m[len(m) // 2] for c, m in times.items()}\n',
    // One median over all couriers.
    'import statistics\n\n\ndef median_minutes(log):\n    if not log:\n        return {}\n    mid = statistics.median([m for _, m in log])\n    return {c: mid for c, _ in log}\n',
  ],
};

const LATE_REF = `from datetime import date


def days_late(orders):
    total = 0
    for promised, delivered in orders:
        d = (date.fromisoformat(delivered) - date.fromisoformat(promised)).days
        if d > 0:
            total += d
    return total
`;

export const F_LATE: CsTask = {
  id: id('late'),
  title: bi('Дни опоздания', 'Days of delay'),
  prompt: bi(
    'Склад записывает по каждому заказу две даты в виде строк `"ГГГГ-ММ-ДД"`: обещанную и настоящую дату доставки. Напишите функцию `days_late(orders)`, которая получает список пар `[обещано, доставлено]` и возвращает, сколько всего дней опоздания набралось по всем заказам. Заказ, доставленный в срок или раньше, опоздания не добавляет. Даты разбирайте методом `date.fromisoformat` из модуля `datetime`: разность двух дат — это промежуток, у которого есть поле `days`. В курсе этого модуля не было: что он делает, расскажут `help(date.fromisoformat)` и справка Python.',
    'A warehouse records two dates for each order as strings `"YYYY-MM-DD"`: the promised and the real delivery date. Write a function `days_late(orders)` that gets a list of pairs `[promised, delivered]` and returns how many days of delay there are in all over all the orders. An order delivered on time or early adds no delay. Parse the dates with the method `date.fromisoformat` from the module `datetime`: the difference of two dates is a time span with a field `days`. The course has not covered this module: `help(date.fromisoformat)` and the Python documentation tell you what it does.'),
  starter: 'from datetime import date\n\n\ndef days_late(orders):\n    ...\n\n\nprint(days_late([["2026-02-27", "2026-03-02"], ["2026-03-10", "2026-03-08"]]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'days_late', cases: [
      { args: [[['2026-02-27', '2026-03-02'], ['2026-03-10', '2026-03-08']]], expect: 3 },
      { args: [[['2024-02-28', '2024-03-01']]], expect: 2 },
      { args: [[['2025-12-30', '2026-01-02'], ['2026-05-01', '2026-05-01']]], expect: 3 },
      { args: [[]], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'days_late', ref: LATE_REF, gen: 'import datetime\n\n\ndef gen(rng, i):\n    out = []\n    for _ in range(rng.randint(0, 8)):\n        p = datetime.date(2024, 1, 1) + datetime.timedelta(days=rng.randint(0, 900))\n        d = p + datetime.timedelta(days=rng.randint(-10, 40))\n        out.append([p.isoformat(), d.isoformat()])\n    return [out]\n', count: 60 },
    needs('.fromisoformat', bi('методом `date.fromisoformat`', 'the method `date.fromisoformat`')),
  ],
  pass: [
    LATE_REF,
    'import datetime\n\n\ndef days_late(orders):\n    total = 0\n    for promised, delivered in orders:\n        gap = datetime.date.fromisoformat(delivered) - datetime.date.fromisoformat(promised)\n        total += max(0, gap.days)\n    return total\n',
  ],
  fail: [
    // Early deliveries subtract from the delay.
    'from datetime import date\n\n\ndef days_late(orders):\n    return sum((date.fromisoformat(d) - date.fromisoformat(p)).days for p, d in orders)\n',
    // Compares only the day of the month.
    'from datetime import date\n\n\ndef days_late(orders):\n    total = 0\n    for p, d in orders:\n        x = date.fromisoformat(d).day - date.fromisoformat(p).day\n        if x > 0:\n            total += x\n    return total\n',
    // Counts late orders, not days.
    'from datetime import date\n\n\ndef days_late(orders):\n    return sum(1 for p, d in orders if date.fromisoformat(d) > date.fromisoformat(p))\n',
  ],
};

const JUMP_REF = `from itertools import pairwise


def biggest_jump(readings):
    return max((abs(b - a) for a, b in pairwise(readings)), default=0)
`;

export const F_JUMP: CsTask = {
  id: id('jump'),
  title: bi('Самый резкий скачок', 'The sharpest jump'),
  prompt: bi(
    'Метеостанция записывает температуру раз в час в список `readings`. Напишите функцию `biggest_jump(readings)`, которая возвращает самое большое изменение температуры между двумя соседними записями, без знака: у `[3, 5, -2, -1]` это 7. Если записей меньше двух, функция возвращает 0. Соседние пары выдаёт функция `itertools.pairwise` из стандартной библиотеки, и решение должно ею пользоваться. В курсе её не было: что она делает, расскажут `help(itertools.pairwise)` и справка Python.',
    'A weather station records the temperature once an hour in a list `readings`. Write a function `biggest_jump(readings)` that returns the largest change of temperature between two neighbouring records, without its sign: for `[3, 5, -2, -1]` it is 7. If there are fewer than two records, the function returns 0. The neighbouring pairs come from the function `itertools.pairwise` of the standard library, and the solution must use it. The course has not covered it: `help(itertools.pairwise)` and the Python documentation tell you what it does.'),
  starter: 'from itertools import pairwise\n\n\ndef biggest_jump(readings):\n    ...\n\n\nprint(biggest_jump([3, 5, -2, -1]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'biggest_jump', cases: [
      { args: [[3, 5, -2, -1]], expect: 7 },
      { args: [[10, 4]], expect: 6 },
      { args: [[7]], expect: 0 },
      { args: [[]], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'biggest_jump', ref: JUMP_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(-20, 30) for _ in range(rng.randint(0, 12))]]\n', count: 60 },
    needs('itertools.pairwise', bi('функцией `itertools.pairwise`', 'the function `itertools.pairwise`')),
  ],
  pass: [
    JUMP_REF,
    'import itertools\n\n\ndef biggest_jump(readings):\n    best = 0\n    for a, b in itertools.pairwise(readings):\n        if abs(a - b) > best:\n            best = abs(a - b)\n    return best\n',
  ],
  fail: [
    // Keeps the sign: a fall never counts.
    'from itertools import pairwise\n\n\ndef biggest_jump(readings):\n    return max((b - a for a, b in pairwise(readings)), default=0)\n',
    // The spread of the whole day instead of neighbours.
    'from itertools import pairwise\n\n\ndef biggest_jump(readings):\n    if len(readings) < 2:\n        return 0\n    list(pairwise(readings))\n    return max(readings) - min(readings)\n',
  ],
};

const RUNS_REF = `from itertools import groupby


def runs(states):
    return [[k, len(list(g))] for k, g in groupby(states)]
`;

export const F_RUNS: CsTask = {
  id: id('runs'),
  title: bi('Журнал состояний по сериям', 'A log of states in runs'),
  prompt: bi(
    'Датчик двери раз в секунду пишет букву своего состояния: `O` — открыта, `C` — закрыта. Строку `"OOOCCO"` удобнее хранить сериями, как в кодировании длин серий из модуля 3: `[["O", 3], ["C", 2], ["O", 1]]`. Напишите функцию `runs(states)`, которая возвращает такой список серий для любой строки, а для пустой строки возвращает пустой список. Серии выделяет функция `itertools.groupby` из стандартной библиотеки, и решение должно ею пользоваться. В курсе её не было: что она делает, расскажут `help(itertools.groupby)` и справка Python.',
    'A door sensor writes the letter of its state once a second: `O` for open, `C` for closed. The string `"OOOCCO"` is easier to keep as runs, as in the run-length encoding of module 3: `[["O", 3], ["C", 2], ["O", 1]]`. Write a function `runs(states)` that returns such a list of runs for any string and an empty list for an empty string. The runs come from the function `itertools.groupby` of the standard library, and the solution must use it. The course has not covered it: `help(itertools.groupby)` and the Python documentation tell you what it does.'),
  starter: 'from itertools import groupby\n\n\ndef runs(states):\n    ...\n\n\nprint(runs("OOOCCO"))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'runs', cases: [
      { args: ['OOOCCO'], expect: [['O', 3], ['C', 2], ['O', 1]] },
      { args: ['C'], expect: [['C', 1]] },
      { args: [''], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'runs', ref: RUNS_REF, gen: 'def gen(rng, i):\n    return ["".join(rng.choice("OOCCX") for _ in range(rng.randint(0, 16)))]\n', count: 60 },
    needs('itertools.groupby', bi('функцией `itertools.groupby`', 'the function `itertools.groupby`')),
  ],
  pass: [
    RUNS_REF,
    'import itertools\n\n\ndef runs(states):\n    out = []\n    for key, group in itertools.groupby(states):\n        out.append([key, sum(1 for _ in group)])\n    return out\n',
  ],
  fail: [
    // Counts every letter over the whole string, not consecutive runs.
    'from itertools import groupby\n\n\ndef runs(states):\n    return [[k, len(list(g))] for k, g in groupby(sorted(states))]\n',
    // Forgets the length of each run.
    'from itertools import groupby\n\n\ndef runs(states):\n    return [[k, 1] for k, g in groupby(states)]\n',
  ],
};

export const F_SPEC: CsTask[] = [F_MEDIAN, F_LATE, F_JUMP, F_RUNS];

// ── position 7: choose a structure for the load and implement it ──

const LRU_REF = `from collections import OrderedDict


def lru_misses(requests, capacity):
    cache = OrderedDict()
    misses = 0
    for page in requests:
        if page in cache:
            cache.move_to_end(page)
        else:
            misses += 1
            cache[page] = True
            if len(cache) > capacity:
                cache.popitem(last=False)
    return misses
`;

const LRU_GEN = 'def gen(rng, n):\n    return [[rng.randint(0, n // 2) for _ in range(n)], n // 4]\n';

export const F_LRU: CsTask = {
  id: id('lru'),
  title: bi('Кеш последних страниц', 'A cache of the latest pages'),
  prompt: bi(
    'Сервер каталога держит в памяти не больше `capacity` страниц. Когда приходит запрос страницы, которой в памяти нет, это промах: страницу читают с диска и кладут в память, а если места не хватает, из памяти выбрасывают ту страницу, к которой дольше всех не обращались. Запрос страницы, которая уже в памяти, делает её самой свежей. Напишите функцию `lru_misses(requests, capacity)`, которая возвращает число промахов для списка номеров страниц `requests`. Запросов бывают сотни тысяч, а `capacity` бывает в тысячи страниц, поэтому проверка удваивает длину списка и требует, чтобы число операций росло не больше чем в 2,3 раза. Храните страницы в `collections.OrderedDict` и пользуйтесь его методами `move_to_end` и `popitem`. В курсе их не было: что они делают, расскажут `help(OrderedDict.move_to_end)` и справка Python.',
    'A catalogue server keeps at most `capacity` pages in memory. When a request comes for a page that is not in memory, it is a miss: the page is read from disk and put into memory, and if there is no room, the page that has gone unused the longest is thrown out of memory. A request for a page already in memory makes it the freshest. Write a function `lru_misses(requests, capacity)` that returns the number of misses for the list of page numbers `requests`. There can be hundreds of thousands of requests and `capacity` can be thousands of pages, so the check doubles the length of the list and requires the number of operations to grow at most 2.3 times. Keep the pages in a `collections.OrderedDict` and use its methods `move_to_end` and `popitem`. The course has not covered them: `help(OrderedDict.move_to_end)` and the Python documentation tell you what they do.'),
  starter: 'from collections import OrderedDict\n\n\ndef lru_misses(requests, capacity):\n    ...\n\n\nprint(lru_misses([1, 2, 1, 3, 2, 4, 1], 2))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'lru_misses', cases: [
      { args: [[1, 2, 1, 3, 2, 4, 1], 2], expect: 6 },
      { args: [[1, 2, 1, 3, 1, 4, 1], 2], expect: 4 },
      { args: [[5, 5, 5], 1], expect: 1 },
      { args: [[], 3], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'lru_misses', ref: LRU_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(0, 6) for _ in range(rng.randint(0, 25))], rng.randint(1, 4)]\n', count: 80 },
    doublingTest('cost', 'lru_misses', LRU_GEN),
    needs('.move_to_end', bi('методом `OrderedDict.move_to_end`', 'the method `OrderedDict.move_to_end`')),
  ],
  layers: COST,
  pass: [
    LRU_REF,
    'import collections\n\n\ndef lru_misses(requests, capacity):\n    memory = collections.OrderedDict()\n    misses = 0\n    for p in requests:\n        if p in memory:\n            memory.move_to_end(p)\n            continue\n        misses += 1\n        if len(memory) == capacity:\n            memory.popitem(last=False)\n        memory[p] = 1\n    return misses\n',
  ],
  fail: [
    // Right answers, but a list scanned on every request: the operations grow about four times on each doubling.
    'from collections import OrderedDict\n\n\ndef lru_misses(requests, capacity):\n    cache = []\n    misses = 0\n    for p in requests:\n        if p in cache:\n            cache.remove(p)\n        else:\n            misses += 1\n            if len(cache) == capacity:\n                cache.pop(0)\n        cache.append(p)\n    OrderedDict().move_to_end\n    return misses\n',
    // Throws out the oldest loaded page, not the least recently used one.
    'from collections import OrderedDict\n\n\ndef lru_misses(requests, capacity):\n    cache = OrderedDict()\n    misses = 0\n    for p in requests:\n        if p in cache:\n            continue\n        misses += 1\n        cache[p] = True\n        cache.move_to_end(p)\n        if len(cache) > capacity:\n            cache.popitem(last=False)\n    return misses\n',
    // Throws out the freshest page.
    'from collections import OrderedDict\n\n\ndef lru_misses(requests, capacity):\n    cache = OrderedDict()\n    misses = 0\n    for p in requests:\n        if p in cache:\n            cache.move_to_end(p)\n        else:\n            misses += 1\n            if len(cache) == capacity:\n                cache.popitem()\n            cache[p] = True\n    return misses\n',
  ],
};

const SUMS_REF = `from itertools import accumulate


def range_sums(values, queries):
    prefix = [0] + list(accumulate(values))
    return [prefix[r + 1] - prefix[l] for l, r in queries]
`;

export const F_SUMS: CsTask = {
  id: id('sums'),
  title: bi('Выручка за отрезок дней', 'Takings over a range of days'),
  prompt: bi(
    'Магазин хранит выручку по дням в списке `values`. Бухгалтерия присылает запросы `[l, r]`: какая выручка набралась с дня `l` по день `r` включительно, если дни нумеруются с нуля. Напишите функцию `range_sums(values, queries)`, которая возвращает список ответов в порядке запросов. Дней и запросов бывают сотни тысяч, поэтому складывать заново каждый отрезок слишком долго: проверка удваивает число дней и запросов и требует, чтобы число операций росло не больше чем в 2,3 раза. Заранее посчитайте суммы с начала списка функцией `itertools.accumulate`, а каждый ответ получайте вычитанием двух таких сумм. В курсе этой функции не было: что она делает, расскажут `help(itertools.accumulate)` и справка Python.',
    'A shop keeps its takings by day in a list `values`. The accounts department sends queries `[l, r]`: what were the takings from day `l` to day `r` inclusive, with days numbered from zero. Write a function `range_sums(values, queries)` that returns the list of answers in the order of the queries. There can be hundreds of thousands of days and queries, so adding up each range afresh takes too long: the check doubles the number of days and queries and requires the number of operations to grow at most 2.3 times. Compute the sums from the start of the list beforehand with the function `itertools.accumulate` and get each answer by subtracting two such sums. The course has not covered this function: `help(itertools.accumulate)` and the Python documentation tell you what it does.'),
  starter: 'from itertools import accumulate\n\n\ndef range_sums(values, queries):\n    ...\n\n\nprint(range_sums([5, 3, 8, 1], [[0, 1], [1, 3], [2, 2]]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'range_sums', cases: [
      { args: [[5, 3, 8, 1], [[0, 1], [1, 3], [2, 2]]], expect: [8, 12, 8] },
      { args: [[4], [[0, 0]]], expect: [4] },
      { args: [[1, 2, 3], []], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'range_sums', ref: SUMS_REF, gen: 'def gen(rng, i):\n    n = rng.randint(1, 12)\n    vals = [rng.randint(0, 50) for _ in range(n)]\n    qs = []\n    for _ in range(rng.randint(0, 6)):\n        l = rng.randint(0, n - 1)\n        qs.append([l, rng.randint(l, n - 1)])\n    return [vals, qs]\n', count: 80 },
    doublingTest('cost', 'range_sums', 'def gen(rng, n):\n    vals = [rng.randint(0, 50) for _ in range(n)]\n    qs = []\n    for _ in range(n):\n        l = rng.randint(0, n // 2)\n        qs.append([l, rng.randint(n // 2, n - 1)])\n    return [vals, qs]\n'),
    needs('itertools.accumulate', bi('функцией `itertools.accumulate`', 'the function `itertools.accumulate`')),
  ],
  layers: COST,
  pass: [
    SUMS_REF,
    'import itertools\n\n\ndef range_sums(values, queries):\n    prefix = list(itertools.accumulate(values, initial=0))\n    out = []\n    for l, r in queries:\n        out.append(prefix[r + 1] - prefix[l])\n    return out\n',
  ],
  fail: [
    // Right answers, but every range is added up afresh.
    'from itertools import accumulate\n\n\ndef range_sums(values, queries):\n    accumulate([])\n    return [sum(values[l:r + 1]) for l, r in queries]\n',
    // Off by one: the day r is left out.
    'from itertools import accumulate\n\n\ndef range_sums(values, queries):\n    prefix = [0] + list(accumulate(values))\n    return [prefix[r] - prefix[l] for l, r in queries]\n',
  ],
};

const BASKETS_REF = `def distinct_baskets(baskets):
    return len({frozenset(b) for b in baskets})
`;

export const F_BASKETS: CsTask = {
  id: id('baskets'),
  title: bi('Разные корзины покупок', 'Different shopping baskets'),
  prompt: bi(
    'Отдел аналитики хочет знать, сколько разных наборов товаров покупали в магазине. Чек — это список названий товаров без повторов, и порядок в нём не важен: `["milk", "tea"]` и `["tea", "milk"]` — один и тот же набор. Напишите функцию `distinct_baskets(baskets)`, которая возвращает число разных наборов в списке чеков. Чеков бывают сотни тысяч, поэтому проверка удваивает их число и требует, чтобы число операций росло не больше чем в 2,3 раза. Множество не может быть элементом другого множества или ключом словаря, а неизменяемое множество `frozenset` может; решение должно им пользоваться. В курсе его не было: что оно умеет, расскажут `help(frozenset)` и справка Python.',
    'The analytics department wants to know how many different sets of goods were bought in the shop. A receipt is a list of names of goods without repeats, and its order does not matter: `["milk", "tea"]` and `["tea", "milk"]` are the same set. Write a function `distinct_baskets(baskets)` that returns the number of different sets in the list of receipts. There can be hundreds of thousands of receipts, so the check doubles their number and requires the number of operations to grow at most 2.3 times. A set cannot be an element of another set or a dictionary key, while the immutable set `frozenset` can; the solution must use it. The course has not covered it: `help(frozenset)` and the Python documentation tell you what it can do.'),
  starter: 'def distinct_baskets(baskets):\n    ...\n\n\nprint(distinct_baskets([["milk", "tea"], ["tea", "milk"], ["bread"]]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'distinct_baskets', cases: [
      { args: [[['milk', 'tea'], ['tea', 'milk'], ['bread']]], expect: 2 },
      { args: [[['a', 'b', 'c'], ['c', 'a', 'b'], ['a', 'b'], []]], expect: 3 },
      { args: [[]], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'distinct_baskets', ref: BASKETS_REF, gen: 'def gen(rng, i):\n    goods = ["milk", "tea", "bread", "jam", "salt"]\n    return [[rng.sample(goods, rng.randint(0, 3)) for _ in range(rng.randint(0, 12))]]\n', count: 80 },
    doublingTest('cost', 'distinct_baskets', 'def gen(rng, n):\n    goods = [str(k) for k in range(40)]\n    return [[rng.sample(goods, 3) for _ in range(n)]]\n'),
    needs('frozenset', bi('типом `frozenset`', 'the type `frozenset`')),
  ],
  layers: COST,
  pass: [
    BASKETS_REF,
    'def distinct_baskets(baskets):\n    seen = set()\n    for b in baskets:\n        seen.add(frozenset(b))\n    return len(seen)\n',
  ],
  fail: [
    // Right answers, but a list searched for every receipt.
    'def distinct_baskets(baskets):\n    seen = []\n    for b in baskets:\n        key = frozenset(b)\n        if key not in seen:\n            seen.append(key)\n    return len(seen)\n',
    // The order of goods is taken into account.
    'def distinct_baskets(baskets):\n    frozenset()\n    return len({tuple(b) for b in baskets})\n',
    // Counts different goods instead of different sets.
    'def distinct_baskets(baskets):\n    return len(frozenset(x for b in baskets for x in b))\n',
  ],
};

const EMAILS_REF = `def first_emails(emails):
    seen = set()
    out = []
    for e in emails:
        key = e.casefold()
        if key not in seen:
            seen.add(key)
            out.append(e)
    return out
`;

export const F_EMAILS: CsTask = {
  id: id('emails'),
  title: bi('Адреса без повторов', 'Addresses without repeats'),
  prompt: bi(
    'Рассылка собрала список адресов `emails`, и один адрес мог попасть в него несколько раз в разном написании: `Ann@Mail.example` и `ann@mail.example` — один адрес. Напишите функцию `first_emails(emails)`, которая возвращает список без повторов: каждый адрес остаётся в том написании и на том месте, где он встретился впервые. Сравнивайте адреса без учёта регистра методом `str.casefold`: он убирает различия регистра надёжнее, чем `lower`, в том числе для немецкой буквы ß. В курсе его не было: что он делает, расскажут `help(str.casefold)` и справка Python. Адресов бывают сотни тысяч, поэтому проверка удваивает их число и требует, чтобы число операций росло не больше чем в 2,3 раза.',
    'A mailing collected a list of addresses `emails`, and one address could get into it several times in different spellings: `Ann@Mail.example` and `ann@mail.example` are one address. Write a function `first_emails(emails)` that returns the list without repeats: each address stays in the spelling and at the place where it first occurred. Compare the addresses regardless of case with the method `str.casefold`: it removes case differences more reliably than `lower`, including for the German letter ß. The course has not covered it: `help(str.casefold)` and the Python documentation tell you what it does. There can be hundreds of thousands of addresses, so the check doubles their number and requires the number of operations to grow at most 2.3 times.'),
  starter: 'def first_emails(emails):\n    ...\n\n\nprint(first_emails(["Ann@Mail.example", "bo@mail.example", "ann@mail.example"]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'first_emails', cases: [
      { args: [['Ann@Mail.example', 'bo@mail.example', 'ann@mail.example']], expect: ['Ann@Mail.example', 'bo@mail.example'] },
      { args: [['STRASSE@post.example', 'straße@post.example', 'x@y.example']], expect: ['STRASSE@post.example', 'x@y.example'] },
      { args: [[]], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'first_emails', ref: EMAILS_REF, gen: 'def gen(rng, i):\n    names = ["ann", "bo", "cy", "strasse", "straße"]\n    out = []\n    for _ in range(rng.randint(0, 10)):\n        s = rng.choice(names) + "@mail.example"\n        out.append("".join(ch.upper() if rng.random() < 0.3 else ch for ch in s))\n    return [out]\n', count: 80 },
    doublingTest('cost', 'first_emails', 'def gen(rng, n):\n    return [["u" + str(rng.randint(0, n)) + "@mail.example" for _ in range(n)]]\n'),
    needs('.casefold', bi('методом `str.casefold`', 'the method `str.casefold`')),
  ],
  layers: COST,
  pass: [
    EMAILS_REF,
    'def first_emails(emails):\n    first = {}\n    for e in emails:\n        first.setdefault(e.casefold(), e)\n    return list(first.values())\n',
  ],
  fail: [
    // Right answers, but a list searched for every address.
    'def first_emails(emails):\n    keys = []\n    out = []\n    for e in emails:\n        if e.casefold() not in keys:\n            keys.append(e.casefold())\n            out.append(e)\n    return out\n',
    // lower() keeps ß and ss apart.
    'def first_emails(emails):\n    seen = set()\n    out = []\n    "".casefold()\n    for e in emails:\n        if e.lower() not in seen:\n            seen.add(e.lower())\n            out.append(e)\n    return out\n',
    // Keeps the last spelling instead of the first.
    'def first_emails(emails):\n    last = {}\n    for e in emails:\n        last[e.casefold()] = e\n    return list(last.values())\n',
  ],
};

export const F_LOAD: CsTask[] = [F_LRU, F_SUMS, F_BASKETS, F_EMAILS];

// ── position 8: a graph task on a new map ──

const GEN_MAP = `
def _map(rng, lo=2, hi=11, p=0.28, weighted=False):
    n = rng.randint(lo, hi)
    names = ["P" + str(k) for k in range(n)]
    g = {v: [] for v in names}
    for a in range(n):
        for b in range(a + 1, n):
            if rng.random() < p:
                w = rng.randint(1, 9)
                g[names[a]].append([names[b], w] if weighted else names[b])
                g[names[b]].append([names[a], w] if weighted else names[a])
    return g, names
`;

const HOPS_REF = `from collections import deque


def hops(graph, start, goal):
    dist = {start: 0}
    q = deque([start])
    while q:
        v = q.popleft()
        if v == goal:
            return dist[v]
        for u in graph[v]:
            if u not in dist:
                dist[u] = dist[v] + 1
                q.append(u)
    return -1
`;

const ISLE: [Bi, Bi] = [
  bi('Острова архипелага соединены паромными переправами в обе стороны. Карта задана словарём `graph`: каждому острову соответствует список островов, куда с него ходит паром.', 'The islands of an archipelago are joined by ferry crossings both ways. The map is a dictionary `graph`: each island is mapped to the list of islands a ferry goes to from it.'),
  bi('Острова архипелага соединены платными переправами в обе стороны. Карта задана словарём `graph`: каждому острову соответствует список пар `[остров, цена]`.', 'The islands of an archipelago are joined by toll crossings both ways. The map is a dictionary `graph`: each island is mapped to a list of pairs `[island, price]`.'),
];

const EXAMPLE_MAP = '{"P0": ["P1", "P2"], "P1": ["P0", "P3"], "P2": ["P0", "P3"], "P3": ["P1", "P2", "P4"], "P4": ["P3"], "P5": []}';
const EXAMPLE_WMAP = '{"P0": [["P1", 4], ["P2", 1]], "P1": [["P0", 4], ["P3", 1]], "P2": [["P0", 1], ["P3", 7]], "P3": [["P1", 1], ["P2", 7]], "P4": []}';
const M1 = { P0: ['P1', 'P2'], P1: ['P0', 'P3'], P2: ['P0', 'P3'], P3: ['P1', 'P2', 'P4'], P4: ['P3'], P5: [] };
const W1 = { P0: [['P1', 4], ['P2', 1]], P1: [['P0', 4], ['P3', 1]], P2: [['P0', 1], ['P3', 7]], P3: [['P1', 1], ['P2', 7]], P4: [] };

export const F_HOPS: CsTask = {
  id: id('hops'),
  title: bi('Меньше всего переправ', 'The fewest crossings'),
  prompt: bi(
    `${ISLE[0].ru} Напишите функцию \`hops(graph, start, goal)\`, которая возвращает наименьшее число переправ от острова \`start\` до острова \`goal\`, или −1, если до него не добраться. От острова до него самого переправ ноль.`,
    `${ISLE[0].en} Write a function \`hops(graph, start, goal)\` that returns the smallest number of crossings from the island \`start\` to the island \`goal\`, or −1 if it cannot be reached. From an island to itself there are zero crossings.`),
  starter: `def hops(graph, start, goal):\n    ...\n\n\nprint(hops(${EXAMPLE_MAP}, "P0", "P4"))\n`,
  tests: [
    { kind: 'values', id: 'example', fn: 'hops', cases: [
      { args: [M1, 'P0', 'P4'], expect: 3 },
      { args: [M1, 'P0', 'P5'], expect: -1 },
      { args: [M1, 'P2', 'P2'], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'hops', ref: HOPS_REF, gen: `${GEN_MAP}\ndef gen(rng, i):\n    g, names = _map(rng)\n    return [g, rng.choice(names), rng.choice(names)]\n`, count: 80 },
  ],
  pass: [
    HOPS_REF,
    'def hops(graph, start, goal):\n    level = [start]\n    seen = {start}\n    d = 0\n    while level:\n        if goal in level:\n            return d\n        nxt = []\n        for v in level:\n            for u in graph[v]:\n                if u not in seen:\n                    seen.add(u)\n                    nxt.append(u)\n        level = nxt\n        d += 1\n    return -1\n',
  ],
  fail: [
    // A depth-first walk finds a path, not the shortest one.
    'def hops(graph, start, goal):\n    seen = {start}\n    def walk(v, d):\n        if v == goal:\n            return d\n        for u in graph[v]:\n            if u not in seen:\n                seen.add(u)\n                r = walk(u, d + 1)\n                if r != -1:\n                    return r\n        return -1\n    return walk(start, 0)\n',
    // Counts islands on the way instead of crossings.
    HOPS_REF.replace('return dist[v]\n', 'return dist[v] + 1\n'),
  ],
};

const CHEAP_REF = `import heapq


def cheapest(graph, start, goal):
    best = {start: 0}
    heap = [(0, start)]
    while heap:
        d, v = heapq.heappop(heap)
        if v == goal:
            return d
        if d > best[v]:
            continue
        for u, w in graph[v]:
            if d + w < best.get(u, float("inf")):
                best[u] = d + w
                heapq.heappush(heap, (d + w, u))
    return -1
`;

export const F_CHEAP: CsTask = {
  id: id('cheap'),
  title: bi('Самый дешёвый путь', 'The cheapest way'),
  prompt: bi(
    `${ISLE[1].ru} Напишите функцию \`cheapest(graph, start, goal)\`, которая возвращает наименьшую общую цену переправ от острова \`start\` до острова \`goal\`, или −1, если до него не добраться. Путь от острова до него самого стоит 0.`,
    `${ISLE[1].en} Write a function \`cheapest(graph, start, goal)\` that returns the smallest total price of crossings from the island \`start\` to the island \`goal\`, or −1 if it cannot be reached. The way from an island to itself costs 0.`),
  starter: `def cheapest(graph, start, goal):\n    ...\n\n\nprint(cheapest(${EXAMPLE_WMAP}, "P0", "P3"))\n`,
  tests: [
    { kind: 'values', id: 'example', fn: 'cheapest', cases: [
      { args: [W1, 'P0', 'P3'], expect: 5 },
      { args: [W1, 'P2', 'P1'], expect: 5 },
      { args: [W1, 'P0', 'P4'], expect: -1 },
      { args: [W1, 'P1', 'P1'], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'cheapest', ref: CHEAP_REF, gen: `${GEN_MAP}\ndef gen(rng, i):\n    g, names = _map(rng, weighted=True)\n    return [g, rng.choice(names), rng.choice(names)]\n`, count: 80 },
  ],
  pass: [
    CHEAP_REF,
    'def cheapest(graph, start, goal):\n    dist = {start: 0}\n    done = set()\n    while True:\n        left = [v for v in dist if v not in done]\n        if not left:\n            return -1\n        v = min(left, key=lambda x: dist[x])\n        if v == goal:\n            return dist[v]\n        done.add(v)\n        for u, w in graph[v]:\n            if u not in dist or dist[v] + w < dist[u]:\n                dist[u] = dist[v] + w\n',
  ],
  fail: [
    // Fewest crossings instead of the lowest price.
    'from collections import deque\n\n\ndef cheapest(graph, start, goal):\n    cost = {start: 0}\n    q = deque([start])\n    while q:\n        v = q.popleft()\n        for u, w in graph[v]:\n            if u not in cost:\n                cost[u] = cost[v] + w\n                q.append(u)\n    return cost.get(goal, -1)\n',
    // Greedy: always takes the cheapest next crossing.
    'def cheapest(graph, start, goal):\n    v, total, seen = start, 0, {start}\n    while v != goal:\n        nxt = [(w, u) for u, w in graph[v] if u not in seen]\n        if not nxt:\n            return -1\n        w, v = min(nxt)\n        seen.add(v)\n        total += w\n    return total\n',
  ],
};

const WITHIN_REF = `from collections import deque


def within(graph, start, k):
    dist = {start: 0}
    q = deque([start])
    while q:
        v = q.popleft()
        if dist[v] == k:
            continue
        for u in graph[v]:
            if u not in dist:
                dist[u] = dist[v] + 1
                q.append(u)
    return sorted(dist)
`;

export const F_WITHIN: CsTask = {
  id: id('within'),
  title: bi('Куда успеть за k переправ', 'Where to get in k crossings'),
  prompt: bi(
    `${ISLE[0].ru} Напишите функцию \`within(graph, start, k)\`, которая возвращает отсортированный список островов, до которых от острова \`start\` можно добраться не больше чем за \`k\` переправ. Сам остров \`start\` в список входит.`,
    `${ISLE[0].en} Write a function \`within(graph, start, k)\` that returns the sorted list of islands that can be reached from the island \`start\` in at most \`k\` crossings. The island \`start\` itself is in the list.`),
  starter: `def within(graph, start, k):\n    ...\n\n\nprint(within(${EXAMPLE_MAP}, "P0", 2))\n`,
  tests: [
    { kind: 'values', id: 'example', fn: 'within', cases: [
      { args: [M1, 'P0', 2], expect: ['P0', 'P1', 'P2', 'P3'] },
      { args: [M1, 'P4', 1], expect: ['P3', 'P4'] },
      { args: [M1, 'P5', 3], expect: ['P5'] },
      { args: [M1, 'P0', 0], expect: ['P0'] },
    ] },
    { kind: 'property', id: 'random', fn: 'within', ref: WITHIN_REF, gen: `${GEN_MAP}\ndef gen(rng, i):\n    g, names = _map(rng)\n    return [g, rng.choice(names), rng.randint(0, 3)]\n`, count: 80 },
  ],
  pass: [
    WITHIN_REF,
    'def within(graph, start, k):\n    reached = {start}\n    level = {start}\n    for _ in range(k):\n        level = {u for v in level for u in graph[v]} - reached\n        reached |= level\n    return sorted(reached)\n',
  ],
  fail: [
    // A depth-first walk with a step limit marks an island as seen through a long path and misses short ones.
    'def within(graph, start, k):\n    seen = {start}\n    def walk(v, d):\n        if d == k:\n            return\n        for u in graph[v]:\n            if u not in seen:\n                seen.add(u)\n                walk(u, d + 1)\n    walk(start, 0)\n    return sorted(seen)\n',
    // Exactly k crossings instead of at most k.
    'def within(graph, start, k):\n    level = {start}\n    for _ in range(k):\n        level = {u for v in level for u in graph[v]}\n    return sorted(level)\n',
  ],
};

const ISLANDS_REF = `def groups(graph):
    seen = set()
    count = 0
    for s in graph:
        if s in seen:
            continue
        count += 1
        stack = [s]
        seen.add(s)
        while stack:
            v = stack.pop()
            for u in graph[v]:
                if u not in seen:
                    seen.add(u)
                    stack.append(u)
    return count
`;

export const F_GROUPS: CsTask = {
  id: id('groups'),
  title: bi('Отдельные группы островов', 'Separate groups of islands'),
  prompt: bi(
    `${ISLE[0].ru} Напишите функцию \`groups(graph)\`, которая возвращает, на сколько групп распадается архипелаг: внутри группы с любого острова можно добраться до любого другого, а между группами паромов нет. Остров без переправ — отдельная группа.`,
    `${ISLE[0].en} Write a function \`groups(graph)\` that returns how many groups the archipelago falls into: within a group any island can be reached from any other, and there are no ferries between groups. An island without crossings is a group of its own.`),
  starter: `def groups(graph):\n    ...\n\n\nprint(groups(${EXAMPLE_MAP}))\n`,
  tests: [
    { kind: 'values', id: 'example', fn: 'groups', cases: [
      { args: [M1], expect: 2 },
      { args: [{ P0: [] }], expect: 1 },
      { args: [{}], expect: 0 },
      { args: [{ A: ['B'], B: ['A'], C: ['D'], D: ['C'], E: [] }], expect: 3 },
    ] },
    { kind: 'property', id: 'random', fn: 'groups', ref: ISLANDS_REF, gen: `${GEN_MAP}\ndef gen(rng, i):\n    g, names = _map(rng, 1, 12, 0.15)\n    return [g]\n`, count: 80 },
  ],
  pass: [
    ISLANDS_REF,
    'def groups(graph):\n    parent = {v: v for v in graph}\n    def root(v):\n        while parent[v] != v:\n            v = parent[v]\n        return v\n    for v in graph:\n        for u in graph[v]:\n            parent[root(u)] = root(v)\n    return len({root(v) for v in graph})\n',
  ],
  fail: [
    // Counts islands without crossings only.
    'def groups(graph):\n    return sum(1 for v in graph if not graph[v]) + (1 if any(graph.values()) else 0)\n',
    // Counts crossings instead of groups.
    'def groups(graph):\n    return sum(len(n) for n in graph.values()) // 2\n',
  ],
};

export const F_GRAPH: CsTask[] = [F_HOPS, F_CHEAP, F_WITHIN, F_GROUPS];

// ── position 14: a standard library function the course never taught ──

export const F_ZFILL: CsTask = {
  id: id('zfill'),
  title: bi('Номер билета', 'A ticket number'),
  prompt: bi(
    'Кассовый аппарат печатает номер билета `n` шестью цифрами, дополняя его нулями слева: 42 становится `"000042"`. Напишите функцию `ticket(n)`, которая возвращает такую строку для любого номера от 0 до 999 999. Решите задачу методом строк `str.zfill`, которого в курсе не было: что он делает, расскажут `help(str.zfill)` и справка Python.',
    'A ticket machine prints the ticket number `n` with six digits, padding it with zeros on the left: 42 becomes `"000042"`. Write a function `ticket(n)` that returns such a string for any number from 0 to 999,999. Solve the task with the string method `str.zfill`, which the course has not covered: `help(str.zfill)` and the Python documentation tell you what it does.'),
  starter: 'def ticket(n):\n    ...\n\n\nprint(ticket(42))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'ticket', cases: [{ args: [42], expect: '000042' }, { args: [0], expect: '000000' }, { args: [999999], expect: '999999' }, { args: [1234], expect: '001234', hidden: true }] },
    needs('.zfill', bi('методом `str.zfill`', 'the method `str.zfill`')),
  ],
  pass: ['def ticket(n):\n    return str(n).zfill(6)\n', 'def ticket(n):\n    s = str(n)\n    return s.zfill(6)\n'],
  fail: ['def ticket(n):\n    return str(n).zfill(5)\n', 'def ticket(n):\n    return "0" * 6 + str(n)\n', 'def ticket(n):\n    return str(n).ljust(6, "0")\n'],
};

export const F_PROD: CsTask = {
  id: id('prod'),
  title: bi('Объём коробки', 'The volume of a box'),
  prompt: bi(
    'Склад описывает коробку списком её размеров в сантиметрах, например `[20, 30, 15]`, а у плоских образцов размеров бывает два. Напишите функцию `volume(sizes)`, которая возвращает произведение всех чисел списка, а для пустого списка возвращает 1. Решите задачу функцией `math.prod`, которой в курсе не было: что она делает, расскажут `help(math.prod)` и справка Python.',
    'A warehouse describes a box by the list of its sizes in centimetres, such as `[20, 30, 15]`, and flat samples have two sizes. Write a function `volume(sizes)` that returns the product of all the numbers in the list, and 1 for an empty list. Solve the task with the function `math.prod`, which the course has not covered: `help(math.prod)` and the Python documentation tell you what it does.'),
  starter: 'import math\n\n\ndef volume(sizes):\n    ...\n\n\nprint(volume([20, 30, 15]))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'volume', cases: [{ args: [[20, 30, 15]], expect: 9000 }, { args: [[7, 3]], expect: 21 }, { args: [[]], expect: 1 }, { args: [[4, 0, 9]], expect: 0, hidden: true }] },
    needs('math.prod', bi('функцией `math.prod`', 'the function `math.prod`')),
  ],
  pass: ['import math\n\n\ndef volume(sizes):\n    return math.prod(sizes)\n', 'from math import prod\n\n\ndef volume(sizes):\n    return prod(sizes)\n'],
  fail: ['import math\n\n\ndef volume(sizes):\n    return math.prod(sizes, start=0)\n', 'import math\n\n\ndef volume(sizes):\n    return sum(sizes)\n'],
};

export const F_WRAP: CsTask = {
  id: id('wrap'),
  title: bi('Строки этикетки', 'The lines of a label'),
  prompt: bi(
    'Принтер этикеток печатает строки не длиннее `width` знаков и переносит текст только между словами. Напишите функцию `label_lines(text, width)`, которая возвращает список строк этикетки. Решите задачу функцией `textwrap.wrap`, которой в курсе не было: что она делает, расскажут `help(textwrap.wrap)` и справка Python.',
    'A label printer prints lines at most `width` characters long and breaks the text only between words. Write a function `label_lines(text, width)` that returns the list of lines of the label. Solve the task with the function `textwrap.wrap`, which the course has not covered: `help(textwrap.wrap)` and the Python documentation tell you what it does.'),
  starter: 'import textwrap\n\n\ndef label_lines(text, width):\n    ...\n\n\nprint(label_lines("keep dry and away from sunlight", 12))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'label_lines', cases: [
      { args: ['keep dry and away from sunlight', 12], expect: ['keep dry and', 'away from', 'sunlight'] },
      { args: ['fragile', 10], expect: ['fragile'] },
      { args: ['this side up please', 9], expect: ['this side', 'up please'], hidden: true },
      { args: ['top lid', 6], expect: ['top', 'lid'], hidden: true },
    ] },
    needs('textwrap.wrap', bi('функцией `textwrap.wrap`', 'the function `textwrap.wrap`')),
  ],
  pass: ['import textwrap\n\n\ndef label_lines(text, width):\n    return textwrap.wrap(text, width)\n', 'from textwrap import wrap\n\n\ndef label_lines(text, width):\n    return wrap(text, width=width)\n'],
  fail: [
    // Cuts the text every width characters, in the middle of words.
    'import textwrap\n\n\ndef label_lines(text, width):\n    return [text[i:i + width] for i in range(0, len(text), width)]\n',
    // Off by one: allows lines one character longer than width.
    'import textwrap\n\n\ndef label_lines(text, width):\n    return textwrap.wrap(text, width + 1)\n',
  ],
};

export const F_CENTER: CsTask = {
  id: id('center'),
  title: bi('Заголовок отчёта', 'A report heading'),
  prompt: bi(
    'Отчёт склада начинается строкой шириной `width` знаков, в середине которой стоит слово `word`, а по бокам — звёздочки: для `"STOCK"` и ширины 11 это `"***STOCK***"`. Напишите функцию `banner(word, width)`, которая возвращает такую строку. Решите задачу методом строк `str.center`, которого в курсе не было: что он делает, расскажут `help(str.center)` и справка Python.',
    'A warehouse report begins with a line `width` characters wide with the word `word` in its middle and asterisks on both sides: for `"STOCK"` and width 11 it is `"***STOCK***"`. Write a function `banner(word, width)` that returns such a line. Solve the task with the string method `str.center`, which the course has not covered: `help(str.center)` and the Python documentation tell you what it does.'),
  starter: 'def banner(word, width):\n    ...\n\n\nprint(banner("STOCK", 11))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'banner', cases: [{ args: ['STOCK', 11], expect: '***STOCK***' }, { args: ['OK', 6], expect: '**OK**' }, { args: ['LONGWORD', 4], expect: 'LONGWORD' }, { args: ['MAY', 8], expect: '**MAY***', hidden: true }] },
    needs('.center', bi('методом `str.center`', 'the method `str.center`')),
  ],
  pass: ['def banner(word, width):\n    return word.center(width, "*")\n', 'def banner(word, width):\n    return str.center(word, width, "*")\n'],
  fail: ['def banner(word, width):\n    return word.center(width)\n', 'def banner(word, width):\n    side = "*" * ((width - len(word)) // 2)\n    return side + word + side\n'],
};

export const F_BEYOND: CsTask[] = [F_ZFILL, F_PROD, F_WRAP, F_CENTER];

export const FINAL_CODE_TASKS: CsTask[] = [...F_SPEC, ...F_LOAD, ...F_GRAPH, ...F_BEYOND];

// ── position 10: Turing machines ──

const bits = (n: number, w: number) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);

export const F_DEC: TmTaskSet = {
  task: {
    id: id('dec'),
    mode: 'tm',
    limit: 1000,
    cases: [
      { input: '100', tape: '011', halt: true },
      { input: '1', tape: '0', halt: true },
      { input: '1011', tape: '1010', halt: true },
      { input: '0110', tape: '0101', halt: true },
    ],
    gen: (rng) => {
      const w = rng.int(1, 8);
      const n = rng.int(1, 2 ** w - 1);
      return { input: bits(n, w), tape: bits(n - 1, w), halt: true };
    },
    genCount: 6,
  },
  starter: `input: '100'
blank: ' '
start state: right
table:
  right:
  done:
`,
  pass: [`input: '100'
blank: ' '
start state: right
table:
  right:
    [0, 1]: R
    ' ': {L: borrow}
  borrow:
    '0': {write: '1', L}
    '1': {write: '0', N: done}
  done:
`],
  // Adds one instead of subtracting it.
  fail: [`input: '100'
blank: ' '
start state: right
table:
  right:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    '1': {write: '0', L}
    '0': {write: '1', N: done}
    ' ': {write: '1', N: done}
  done:
`],
};

export const F_NEG: TmTaskSet = {
  task: {
    id: id('neg'),
    mode: 'tm',
    limit: 1000,
    cases: [
      { input: '0110', tape: '1010', halt: true },
      { input: '0001', tape: '1111', halt: true },
      { input: '0100', tape: '1100', halt: true },
      { input: '0000', tape: '0000', halt: true },
    ],
    gen: (rng) => {
      const w = rng.int(2, 8);
      const n = rng.int(0, 2 ** w - 1);
      return { input: bits(n, w), tape: bits(2 ** w - n, w), halt: true };
    },
    genCount: 6,
  },
  starter: `input: '0110'
blank: ' '
start state: right
table:
  right:
  done:
`,
  pass: [`input: '0110'
blank: ' '
start state: right
table:
  right:
    [0, 1]: R
    ' ': {L: keep}
  keep:
    '0': L
    '1': {L: flip}
    ' ': {R: done}
  flip:
    '0': {write: '1', L}
    '1': {write: '0', L}
    ' ': {R: done}
  done:
`],
  // Inverts every bit and forgets to add one.
  fail: [`input: '0110'
blank: ' '
start state: flip
table:
  flip:
    '0': {write: '1', R}
    '1': {write: '0', R}
    ' ': {L: done}
  done:
`],
};

export const F_SORT: TmTaskSet = {
  task: {
    id: id('sort'),
    mode: 'tm',
    limit: 4000,
    cases: [
      { input: 'bab', tape: 'abb', halt: true },
      { input: 'bbaa', tape: 'aabb', halt: true },
      { input: 'aab', tape: 'aab', halt: true },
      { input: '', tape: '', halt: true },
    ],
    gen: (rng) => {
      const s = Array.from({ length: rng.int(1, 7) }, () => rng.choice(['a', 'b'])).join('');
      return { input: s, tape: [...s].sort().join(''), halt: true };
    },
    genCount: 6,
  },
  starter: `input: 'bab'
blank: ' '
start state: scan
table:
  scan:
  done:
`,
  pass: [`input: 'bab'
blank: ' '
start state: scan
table:
  scan:
    a: R
    b: {R: seenb}
    ' ': {N: done}
  seenb:
    b: R
    a: {write: b, L: swap}
    ' ': {N: done}
  swap:
    b: {write: a, L: back}
  back:
    [a, b]: L
    ' ': {R: scan}
  done:
`],
  // Writes the a over the b but loses the b it replaced.
  fail: [`input: 'bab'
blank: ' '
start state: scan
table:
  scan:
    a: R
    b: {R: seenb}
    ' ': {N: done}
  seenb:
    b: R
    a: {L: swap}
    ' ': {N: done}
  swap:
    b: {write: a, L: back}
  back:
    [a, b]: L
    ' ': {R: scan}
  done:
`],
};

const ones = (n: number) => '1'.repeat(n);

export const F_SUB: TmTaskSet = {
  task: {
    id: id('sub'),
    mode: 'tm',
    limit: 4000,
    cases: [
      { input: '111-1', tape: '11', halt: true },
      { input: '11-', tape: '11', halt: true },
      { input: '1-1', tape: '', halt: true },
      { input: '1111-11', tape: '11', halt: true },
    ],
    gen: (rng) => {
      const a = rng.int(0, 7);
      const b = rng.int(0, a);
      return { input: `${ones(a)}-${ones(b)}`, tape: ones(a - b), halt: true };
    },
    genCount: 6,
  },
  starter: `input: '111-1'
blank: ' '
start state: right
table:
  right:
  done:
`,
  pass: [`input: '111-1'
blank: ' '
start state: right
table:
  right:
    ['1', '-']: R
    ' ': {L: take}
  take:
    '1': {write: ' ', L: back}
    '-': {write: ' ', N: done}
  back:
    '1': L
    '-': {L: find}
  find:
    '1': L
    ' ': {R: erase}
  erase:
    '1': {write: ' ', R: right}
  done:
`],
  // Erases the ones of the second number but never takes them from the first.
  fail: [`input: '111-1'
blank: ' '
start state: right
table:
  right:
    ['1', '-']: R
    ' ': {L: take}
  take:
    '1': {write: ' ', L}
    '-': {write: ' ', N: done}
  done:
`],
};

export const FINAL_TM_SETS: TmTaskSet[] = [F_DEC, F_NEG, F_SORT, F_SUB];

// ── position 12: definitions in the reducer ──

const BOOL = (b: boolean) => (b ? 'TRUE' : 'FALSE');
const TF = [true, false];

export const F_NOR: LambdaTaskSet = {
  task: {
    id: id('nor'),
    define: ['NOR'],
    allowed: ['TRUE', 'FALSE'],
    cases: TF.flatMap((p) => TF.map((q) => ({ expr: `NOR ${BOOL(p)} ${BOOL(q)}`, expect: BOOL(!(p || q)) }))),
  },
  starter: 'NOR = λp.λq.FALSE',
  pass: ['NOR = λp.λq.p FALSE (q FALSE TRUE)', 'NOR = λp.λq.λt.λf.p f (q f t)'],
  fail: ['NOR = λp.λq.p FALSE q'],
};

export const F_CUBE: LambdaTaskSet = {
  task: { id: id('cube'), define: ['CUBE'], allowed: ['MULT'], cases: [0, 1, 2, 3].map((n) => ({ expr: `CUBE ${n}`, expect: String(n ** 3) })) },
  starter: 'CUBE = λn.n',
  pass: ['CUBE = λn.MULT n (MULT n n)', 'CUBE = λn.λf.n (n (n f))'],
  fail: ['CUBE = λn.MULT n n'],
};

export const F_SWAP: LambdaTaskSet = {
  task: {
    id: id('swap'),
    define: ['SWAP'],
    allowed: ['PAIR', 'FST', 'SND', 'TRUE', 'FALSE'],
    cases: [
      { expr: 'FST (SWAP (PAIR 1 2))', expect: '2' },
      { expr: 'SND (SWAP (PAIR 1 2))', expect: '1' },
      { expr: 'FST (SWAP (PAIR 3 4))', expect: '4' },
      { expr: 'SND (SWAP (SWAP (PAIR 3 4)))', expect: '4' },
    ],
  },
  starter: 'SWAP = λp.p',
  pass: ['SWAP = λp.PAIR (SND p) (FST p)', 'SWAP = λp.λf.f (p FALSE) (p TRUE)'],
  fail: ['SWAP = λp.PAIR (FST p) (SND p)'],
};

export const F_MAJ: LambdaTaskSet = {
  task: {
    id: id('maj'),
    define: ['MAJ'],
    allowed: ['TRUE', 'FALSE'],
    cases: TF.flatMap((a) => TF.flatMap((b) => TF.map((c) => ({ expr: `MAJ ${BOOL(a)} ${BOOL(b)} ${BOOL(c)}`, expect: BOOL(Number(a) + Number(b) + Number(c) >= 2) })))),
  },
  starter: 'MAJ = λa.λb.λc.a',
  pass: ['MAJ = λa.λb.λc.a (b TRUE c) (b c FALSE)', 'MAJ = λa.λb.λc.b (a TRUE c) (a c FALSE)'],
  fail: ['MAJ = λa.λb.λc.a (b TRUE c) FALSE'],
};

export const FINAL_LAMBDA_SETS: LambdaTaskSet[] = [F_NOR, F_CUBE, F_SWAP, F_MAJ];
