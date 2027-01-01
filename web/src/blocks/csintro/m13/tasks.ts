// Code tasks of module 13 «Стратегии и трудные задачи»: the editors of
// lessons 13.1–13.4, the courier lab, the module exam and the placement
// check. Coins are lists of positive integers that always contain 1, so
// every amount can be made; goods are [weight, value] pairs; addresses are
// [x, y] pairs of integers, and a route is a list of address numbers that
// returns to its start. Float answers are judged by a checker with a
// tolerance of 10⁻⁶.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { RouteTest } from './tour-layer';

const TOUR = ['csintro.tour'];

const COINS_GEN = 'def gen(rng, i):\n    coins = sorted(set([1] + [rng.randint(2, 25) for _ in range(rng.randint(1, 4))]))\n    rng.shuffle(coins)\n    return [coins, rng.randint(0, 60)]\n';

// ── 13.1 ──

const LARGEST_REF = 'def largest_fit(coins, rest):\n    best = 0\n    for c in coins:\n        if c <= rest and c > best:\n            best = c\n    return best\n';

/** The step before greedy change: the largest coin that fits, one condition to add. */
export const LARGEST_FIT: CsTask = {
  id: 'csintro-m13-largest-fit',
  title: bi('Самая крупная монета, которая помещается', 'The largest coin that fits'),
  prompt: bi(
    'Функция `largest_fit(coins, rest)` возвращает самую крупную монету из `coins`, которая не больше остатка `rest`, или 0, если ни одна не помещается. Цикл уже перебирает монеты и запоминает лучшую в `best`, но условие в строке с `if` не дописано. Монета подходит, если она помещается в остаток и крупнее той, что запомнена сейчас. Замените `...` этим условием.',
    'The function `largest_fit(coins, rest)` returns the largest coin of `coins` that is not greater than the remainder `rest`, or 0 if none fits. The loop already goes through the coins and remembers the best one in `best`, but the condition in the line with `if` is not finished. A coin suits if it fits into the remainder and is larger than the one remembered now. Replace `...` with this condition.'),
  starter: {
    ru: 'def largest_fit(coins, rest):\n    best = 0\n    for c in coins:\n        # монета подходит, если c не больше\n        # rest и больше best\n        if ...:\n            best = c\n    return best\n\n\nprint(largest_fit([1, 2, 5, 10], 8))\nprint(largest_fit([4, 1, 3], 6))\n',
    en: 'def largest_fit(coins, rest):\n    best = 0\n    for c in coins:\n        # a coin suits if c is not greater\n        # than rest and greater than best\n        if ...:\n            best = c\n    return best\n\n\nprint(largest_fit([1, 2, 5, 10], 8))\nprint(largest_fit([4, 1, 3], 6))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'largest_fit', cases: [{ args: [[1, 2, 5, 10], 8], expect: 5 }, { args: [[4, 1, 3], 6], expect: 4 }, { args: [[4, 1, 3], 2], expect: 1 }, { args: [[2, 5], 1], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'largest_fit', ref: LARGEST_REF, gen: 'def gen(rng, i):\n    coins = [rng.randint(1, 25) for _ in range(rng.randint(1, 5))]\n    rng.shuffle(coins)\n    return [coins, rng.randint(0, 30)]\n', count: 40 },
  ],
  pass: [LARGEST_REF + '\n\nprint(largest_fit([1, 2, 5, 10], 8))\n', 'def largest_fit(coins, rest):\n    best = 0\n    for c in coins:\n        if c <= rest and c > best:\n            best = c\n    return best\n'],
  fail: [
    'def largest_fit(coins, rest):\n    best = 0\n    for c in coins:\n        if c > best:\n            best = c\n    return best\n',
    'def largest_fit(coins, rest):\n    best = 0\n    for c in coins:\n        if c <= rest:\n            best = c\n    return best\n',
  ],
};

const GREEDY_REF = 'def greedy_change(coins, amount):\n    taken = []\n    for c in sorted(coins, reverse=True):\n        while amount >= c:\n            taken.append(c)\n            amount -= c\n    return taken\n';

export const GREEDY: CsTask = {
  id: 'csintro-m13-greedy',
  title: bi('Жадный размен', 'Greedy change'),
  prompt: bi(
    'Напишите функцию `greedy_change(coins, amount)`, которая набирает сумму `amount` жадно: каждый раз берёт самую крупную монету из `coins`, которая ещё помещается в остаток. Верните список взятых монет в том порядке, в каком их брали. Монеты в `coins` могут идти в любом порядке, и среди них всегда есть 1.',
    'Write a function `greedy_change(coins, amount)` that makes up the amount `amount` greedily: each time it takes the largest coin of `coins` that still fits into the remainder. Return the list of coins taken in the order they were taken. The coins in `coins` may come in any order, and there is always a 1 among them.'),
  starter: {
    ru: 'def greedy_change(coins, amount):\n    taken = []\n    # 1. sorted(..., reverse=True) упорядочивает\n    #    монеты от самой крупной к самой мелкой\n    for c in sorted(coins, reverse=True):\n        # 2. пока монета c помещается в amount,\n        #    берите её: taken.append(c)\n        #    и уменьшите amount на c\n        ...\n    return taken\n\n\nprint(greedy_change([1, 2, 5, 10], 18))\nprint(greedy_change([1, 3, 4], 6))\n',
    en: 'def greedy_change(coins, amount):\n    taken = []\n    # 1. sorted(..., reverse=True) orders\n    #    the coins from the largest to the smallest\n    for c in sorted(coins, reverse=True):\n        # 2. while the coin c fits into amount,\n        #    take it: taken.append(c)\n        #    and decrease amount by c\n        ...\n    return taken\n\n\nprint(greedy_change([1, 2, 5, 10], 18))\nprint(greedy_change([1, 3, 4], 6))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'greedy_change', cases: [{ args: [[1, 2, 5, 10], 18], expect: [10, 5, 2, 1] }, { args: [[4, 1, 3], 6], expect: [4, 1, 1] }, { args: [[1, 2], 0], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'greedy_change', ref: GREEDY_REF, gen: COINS_GEN, count: 80 },
  ],
  pass: [GREEDY_REF + '\n\nprint(greedy_change([1, 2, 5, 10], 18))\n'],
  fail: [
    'def greedy_change(coins, amount):\n    taken = []\n    for c in coins:\n        while amount >= c:\n            taken.append(c)\n            amount -= c\n    return taken\n',
    'def greedy_change(coins, amount):\n    taken = []\n    for c in sorted(coins, reverse=True):\n        if amount >= c:\n            taken.append(c)\n            amount -= c\n    return taken\n',
  ],
};

const BRUTE_REF = 'def fewest_coins(coins, amount):\n    if amount == 0:\n        return 0\n    best = None\n    for c in coins:\n        if c <= amount:\n            n = 1 + fewest_coins(coins, amount - c)\n            if best is None or n < best:\n                best = n\n    return best\n';

export const BRUTE_COINS: CsTask = {
  id: 'csintro-m13-brute-coins',
  title: bi('Наименьшее число монет перебором', 'The fewest coins by brute force'),
  prompt: bi(
    'Жадный размен не всегда даёт наименьшее число монет. Напишите рекурсивную функцию `fewest_coins(coins, amount)`, которая возвращает наименьшее число монет для суммы `amount`, перебирая все варианты: для каждой монеты, которая помещается, она пробует взять её первой и набрать остаток наилучшим образом, а из всех попыток выбирает лучшую. Для суммы 0 ответ 0. Суммы в проверке небольшие, до 15, потому что время перебора растёт стремительно.',
    'Greedy change does not always give the fewest coins. Write a recursive function `fewest_coins(coins, amount)` that returns the fewest coins for the amount `amount` by trying every option: for each coin that fits, it tries taking that coin first and making up the remainder in the best way, and of all the attempts it picks the best. For the amount 0 the answer is 0. The amounts in the check are small, up to 15, because the time of brute force grows rapidly.'),
  starter: {
    ru: 'def fewest_coins(coins, amount):\n    # сумму 0 набирают без монет\n    if amount == 0:\n        return 0\n    best = None\n    for c in coins:\n        # 1. пропустите монету, которая\n        #    не помещается в amount\n        # 2. возьмите её первой:\n        #    n = 1 + fewest_coins(coins, amount - c)\n        # 3. если best ещё None или n < best,\n        #    запомните n в best\n        ...\n    return best\n\n\nprint(fewest_coins([1, 3, 4], 6))\n',
    en: 'def fewest_coins(coins, amount):\n    # the amount 0 is made up with no coins\n    if amount == 0:\n        return 0\n    best = None\n    for c in coins:\n        # 1. skip a coin that does not\n        #    fit into amount\n        # 2. take it first:\n        #    n = 1 + fewest_coins(coins, amount - c)\n        # 3. if best is still None or n < best,\n        #    remember n in best\n        ...\n    return best\n\n\nprint(fewest_coins([1, 3, 4], 6))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'fewest_coins', cases: [{ args: [[1, 3, 4], 6], expect: 2 }, { args: [[1, 2, 5, 10], 18], expect: 4 }, { args: [[1, 5], 0], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'fewest_coins', ref: BRUTE_REF, gen: 'def gen(rng, i):\n    coins = sorted(set([1] + [rng.randint(2, 9) for _ in range(rng.randint(1, 3))]))\n    return [coins, rng.randint(0, 15)]\n', count: 60 },
    { kind: 'structure', id: 'recursive', rules: [{ rule: 'recursion', fn: 'fewest_coins', say: bi('Функция `fewest_coins` должна вызывать сама себя: остаток после первой монеты набирается той же задачей, только меньшей.', 'The function `fewest_coins` must call itself: the remainder after the first coin is made up by the same problem, only smaller.') }] },
  ],
  pass: [BRUTE_REF + '\n\nprint(fewest_coins([1, 3, 4], 6))\n'],
  fail: [
    'def fewest_coins(coins, amount):\n    if amount == 0:\n        return 0\n    c = max(x for x in coins if x <= amount)\n    return 1 + fewest_coins(coins, amount - c)\n',
    BRUTE_REF.replace('if best is None or n < best:', 'if best is None:'),
  ],
};

// ── 13.2 ──

const DP_REF = 'def min_coins(coins, amount):\n    best = [0] + [None] * amount\n    for s in range(1, amount + 1):\n        for c in coins:\n            if c <= s and best[s - c] is not None:\n                if best[s] is None or best[s - c] + 1 < best[s]:\n                    best[s] = best[s - c] + 1\n    return best[amount]\n';

export const MIN_COINS: CsTask = {
  id: 'csintro-m13-min-coins',
  title: bi('Наименьшее число монет таблицей', 'The fewest coins with a table'),
  prompt: bi(
    'Перебор из урока 13.1 пересчитывает одни и те же остатки снова и снова. Напишите функцию `min_coins(coins, amount)`, которая заполняет список `best` для сумм от 0 до `amount`, где `best[s]` хранит наименьшее число монет для суммы `s`. Клетка `best[0]` равна нулю, а для каждой следующей суммы функция смотрит на все монеты `c` и берёт наименьшее значение `best[s - c] + 1`. Верните `best[amount]`. Проверка даёт суммы до 300, на которых перебор не успел бы закончить работу.',
    'The brute force of lesson 13.1 recomputes the same remainders again and again. Write a function `min_coins(coins, amount)` that fills a list `best` for the amounts from 0 to `amount`, where `best[s]` holds the fewest coins for the amount `s`. The cell `best[0]` is zero, and for each next amount the function looks at all coins `c` and takes the smallest value of `best[s - c] + 1`. Return `best[amount]`. The check gives amounts up to 300, on which brute force would not finish in time.'),
  starter: {
    ru: 'def min_coins(coins, amount):\n    best = [0] + [None] * amount\n    for s in range(1, amount + 1):\n        # для каждой монеты c, которая не больше s и для которой best[s - c] не None,\n        # попробуйте best[s - c] + 1 и оставьте в best[s] наименьшее\n        ...\n    return best[amount]\n\n\nprint(min_coins([1, 3, 4], 6))\nprint(min_coins([1, 7, 10, 23], 280))\n',
    en: 'def min_coins(coins, amount):\n    best = [0] + [None] * amount\n    for s in range(1, amount + 1):\n        # for every coin c not greater than s for which best[s - c] is not None,\n        # try best[s - c] + 1 and keep the smallest in best[s]\n        ...\n    return best[amount]\n\n\nprint(min_coins([1, 3, 4], 6))\nprint(min_coins([1, 7, 10, 23], 280))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'min_coins', cases: [{ args: [[1, 3, 4], 6], expect: 2 }, { args: [[1, 7, 10, 23], 280], expect: 14 }, { args: [[1], 0], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'min_coins', ref: DP_REF, gen: 'def gen(rng, i):\n    coins = sorted(set([1] + [rng.randint(2, 40) for _ in range(rng.randint(1, 4))]))\n    return [coins, rng.randint(0, 300)]\n', count: 60 },
  ],
  pass: [DP_REF + '\n\nprint(min_coins([1, 3, 4], 6))\n'],
  fail: [
    'def min_coins(coins, amount):\n    n = 0\n    for c in sorted(coins, reverse=True):\n        n += amount // c\n        amount %= c\n    return n\n',
    DP_REF.replace('if best[s] is None or best[s - c] + 1 < best[s]:', 'if best[s] is None:'),
  ],
};

const KNAP_REF = 'def knapsack(items, capacity):\n    best = [[0] * (capacity + 1) for _ in range(len(items) + 1)]\n    for i in range(1, len(items) + 1):\n        weight, value = items[i - 1]\n        for w in range(capacity + 1):\n            best[i][w] = best[i - 1][w]\n            if weight <= w and best[i - 1][w - weight] + value > best[i][w]:\n                best[i][w] = best[i - 1][w - weight] + value\n    return best[len(items)][capacity]\n';
const KNAP_GEN = 'def gen(rng, i):\n    items = [[rng.randint(1, 9), rng.randint(1, 20)] for _ in range(rng.randint(0, 9))]\n    return [items, rng.randint(0, 25)]\n';
const KNAP_FAIL = [
  'def knapsack(items, capacity):\n    total = 0\n    for weight, value in sorted(items, key=lambda it: it[1] / it[0], reverse=True):\n        if weight <= capacity:\n            capacity -= weight\n            total += value\n    return total\n',
  'def knapsack(items, capacity):\n    best = [0] * (capacity + 1)\n    for w in range(capacity + 1):\n        for weight, value in items:\n            if weight <= w:\n                best[w] = max(best[w], best[w - weight] + value)\n    return best[capacity]\n',
];

export const KNAPSACK: CsTask = {
  id: 'csintro-m13-knapsack',
  title: bi('Загрузить фургон', 'Load the van'),
  prompt: bi(
    'Фургон увозит груз весом не больше `capacity`. Товары даны списком пар `[вес, ценность]`, и каждый товар можно взять только один раз. Напишите функцию `knapsack(items, capacity)`, которая возвращает наибольшую суммарную ценность груза. Постройте таблицу, как в модели: клетка `best[i][w]` хранит лучшую ценность из первых `i` товаров при грузоподъёмности `w`.',
    'The van carries a load weighing at most `capacity`. The goods are given as a list of pairs `[weight, value]`, and each good can be taken only once. Write a function `knapsack(items, capacity)` that returns the largest total value of the load. Build a table as in the model: the cell `best[i][w]` holds the best value from the first `i` goods with capacity `w`.'),
  starter: {
    ru: 'def knapsack(items, capacity):\n    best = [[0] * (capacity + 1) for _ in range(len(items) + 1)]\n    for i in range(1, len(items) + 1):\n        weight, value = items[i - 1]\n        for w in range(capacity + 1):\n            # без товара i: best[i - 1][w]\n            # с товаром i, если weight <= w: best[i - 1][w - weight] + value\n            # в best[i][w] запишите большее из двух\n            ...\n    return best[len(items)][capacity]\n\n\nprint(knapsack([[2, 3], [3, 4], [4, 5], [5, 8]], 8))\n',
    en: 'def knapsack(items, capacity):\n    best = [[0] * (capacity + 1) for _ in range(len(items) + 1)]\n    for i in range(1, len(items) + 1):\n        weight, value = items[i - 1]\n        for w in range(capacity + 1):\n            # without the item i: best[i - 1][w]\n            # with the item i, if weight <= w: best[i - 1][w - weight] + value\n            # write the larger of the two into best[i][w]\n            ...\n    return best[len(items)][capacity]\n\n\nprint(knapsack([[2, 3], [3, 4], [4, 5], [5, 8]], 8))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'knapsack', cases: [{ args: [[[2, 3], [3, 4], [4, 5], [5, 8]], 8], expect: 12 }, { args: [[], 10], expect: 0 }, { args: [[[5, 10]], 4], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'knapsack', ref: KNAP_REF, gen: KNAP_GEN, count: 80 },
  ],
  pass: [KNAP_REF + '\n\nprint(knapsack([[2, 3], [3, 4], [4, 5], [5, 8]], 8))\n'],
  fail: KNAP_FAIL,
};

// ── 13.3 ──

const LEN_REF = 'import math\n\n\ndef tour_length(points, order):\n    total = 0\n    for k in range(len(order)):\n        a = points[order[k]]\n        b = points[order[(k + 1) % len(order)]]\n        total += math.dist(a, b)\n    return total\n';
const FLOAT_CHECK = 'def check(args, got, expected):\n    return isinstance(got, (int, float)) and abs(got - expected) < 1e-6\n';
const POINTS_GEN = (lo: number, hi: number) => `def gen(rng, i):\n    n = rng.randint(${lo}, ${hi})\n    pts = [[rng.randint(0, 99), rng.randint(0, 99)] for _ in range(n)]\n`;

export const TOUR_LEN: CsTask = {
  id: 'csintro-m13-tour-length',
  title: bi('Длина маршрута', 'The length of a route'),
  prompt: bi(
    'Адреса курьера даны списком пар `[x, y]`, а маршрут задан списком номеров адресов в порядке объезда. После последнего адреса курьер возвращается к первому. Напишите функцию `tour_length(points, order)`, которая возвращает длину такого замкнутого маршрута; расстояние между двумя точками даёт `math.dist(a, b)`.',
    'The courier’s addresses are given as a list of pairs `[x, y]`, and a route is given as a list of address numbers in the order of the visits. After the last address the courier returns to the first. Write a function `tour_length(points, order)` that returns the length of such a closed route; the distance between two points is given by `math.dist(a, b)`.'),
  starter: {
    ru: 'import math\n\n\ndef tour_length(points, order):\n    total = 0\n    # сложите расстояния между соседними адресами маршрута math.dist(...)\n    # и не забудьте отрезок от последнего адреса обратно к первому\n    ...\n    return total\n\n\nprint(tour_length([[0, 0], [3, 0], [3, 4]], [0, 1, 2]))\n',
    en: 'import math\n\n\ndef tour_length(points, order):\n    total = 0\n    # add up the distances between neighbouring addresses of the route with math.dist(...)\n    # and do not forget the segment from the last address back to the first\n    ...\n    return total\n\n\nprint(tour_length([[0, 0], [3, 0], [3, 4]], [0, 1, 2]))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'tour_length', compare: { checker: FLOAT_CHECK }, cases: [{ args: [[[0, 0], [3, 0], [3, 4]], [0, 1, 2]], expect: 12 }, { args: [[[0, 0], [0, 2], [2, 2], [2, 0]], [0, 2, 1, 3]], expect: 4 + 4 * Math.SQRT2 }] },
    { kind: 'property', id: 'random', fn: 'tour_length', ref: LEN_REF, gen: POINTS_GEN(2, 9) + '    order = list(range(n))\n    rng.shuffle(order)\n    return [pts, order]\n', count: 60, compare: { checker: FLOAT_CHECK } },
  ],
  pass: [LEN_REF + '\n\nprint(tour_length([[0, 0], [3, 0], [3, 4]], [0, 1, 2]))\n'],
  fail: [
    LEN_REF.replace('order[(k + 1) % len(order)]', 'order[min(k + 1, len(order) - 1)]'),
    'import math\n\n\ndef tour_length(points, order):\n    total = 0\n    for k in range(len(points)):\n        total += math.dist(points[k], points[(k + 1) % len(points)])\n    return total\n',
  ],
};

const NN_REF = 'import math\n\n\ndef nearest_neighbour(points):\n    left = list(range(1, len(points)))\n    order = [0]\n    while left:\n        here = points[order[-1]]\n        best = left[0]\n        for j in left:\n            if math.dist(here, points[j]) < math.dist(here, points[best]):\n                best = j\n        left.remove(best)\n        order.append(best)\n    return order\n';

export const NN: CsTask = {
  id: 'csintro-m13-nearest',
  title: bi('Ближайший сосед', 'Nearest neighbour'),
  prompt: bi(
    'Напишите функцию `nearest_neighbour(points)`, которая строит маршрут курьера эвристикой «ближайший сосед»: маршрут начинается на складе, в адресе 0, и каждый раз курьер едет к ближайшему ещё не посещённому адресу. Если два адреса одинаково близки, выбирается адрес с меньшим номером. Верните список номеров адресов в порядке объезда.',
    'Write a function `nearest_neighbour(points)` that builds the courier’s route with the nearest neighbour heuristic: the route starts at the depot, address 0, and each time the courier drives to the nearest address not yet visited. If two addresses are equally near, the one with the smaller number is chosen. Return the list of address numbers in the order of the visits.'),
  starter: {
    ru: 'import math\n\n\ndef nearest_neighbour(points):\n    left = list(range(1, len(points)))\n    order = [0]\n    while left:\n        # найдите в left адрес, ближайший к последнему адресу order,\n        # добавьте его в order и уберите из left\n        ...\n    return order\n\n\nprint(nearest_neighbour([[0, 0], [10, 0], [1, 1], [9, 1]]))\n',
    en: 'import math\n\n\ndef nearest_neighbour(points):\n    left = list(range(1, len(points)))\n    order = [0]\n    while left:\n        # find the address in left nearest to the last address of order,\n        # append it to order and remove it from left\n        ...\n    return order\n\n\nprint(nearest_neighbour([[0, 0], [10, 0], [1, 1], [9, 1]]))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'nearest_neighbour', cases: [{ args: [[[0, 0], [10, 0], [1, 1], [9, 1]]], expect: [0, 2, 3, 1] }, { args: [[[0, 0], [2, 0], [0, 2]]], expect: [0, 1, 2] }, { args: [[[5, 5]]], expect: [0] }] },
    { kind: 'property', id: 'random', fn: 'nearest_neighbour', ref: NN_REF, gen: POINTS_GEN(1, 12) + '    return [pts]\n', count: 60 },
  ],
  pass: [NN_REF + '\n\nprint(nearest_neighbour([[0, 0], [10, 0], [1, 1], [9, 1]]))\n'],
  fail: [
    'import math\n\n\ndef nearest_neighbour(points):\n    left = list(range(1, len(points)))\n    order = [0]\n    while left:\n        best = min(left, key=lambda j: math.dist(points[0], points[j]))\n        left.remove(best)\n        order.append(best)\n    return order\n',
    'def nearest_neighbour(points):\n    return list(range(len(points)))\n',
  ],
};

// ── 13.4 ──

const PROPER_REF = 'def is_proper(borders, colours, k):\n    for c in colours:\n        if c < 0 or c >= k:\n            return False\n    for a, b in borders:\n        if colours[a] == colours[b]:\n            return False\n    return True\n';

export const PROPER: CsTask = {
  id: 'csintro-m13-proper',
  title: bi('Проверить раскраску', 'Check a colouring'),
  prompt: bi(
    'Районы города пронумерованы с нуля. Границы даны списком пар `[a, b]`, где каждая пара означает, что районы `a` и `b` соседние. Раскраска задана списком `colours`, в котором `colours[v]` хранит номер цвета района `v`. Напишите функцию `is_proper(borders, colours, k)`, которая возвращает `True`, если каждый цвет задан числом от 0 до `k − 1`, а соседние районы раскрашены в разные цвета, и `False` в противном случае. Заметьте, сколько шагов делает ваша проверка.',
    'The districts of a city are numbered from zero. The borders are given as a list of pairs `[a, b]`, where each pair means that districts `a` and `b` are neighbours. A colouring is given as a list `colours`, where `colours[v]` holds the colour number of district `v`. Write a function `is_proper(borders, colours, k)` that returns `True` if every colour is a number from 0 to `k − 1` and neighbouring districts have different colours, and `False` otherwise. Notice how many steps your check takes.'),
  starter: {
    ru: 'def is_proper(borders, colours, k):\n    # 1. каждый цвет в colours должен быть от 0 до k - 1\n    # 2. у каждой границы [a, b] цвета colours[a] и colours[b] должны различаться\n    ...\n\n\nborders = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]]\nprint(is_proper(borders, [0, 1, 2, 0], 3))\nprint(is_proper(borders, [0, 1, 2, 1], 3))\n',
    en: 'def is_proper(borders, colours, k):\n    # 1. every colour in colours must be from 0 to k - 1\n    # 2. for every border [a, b] the colours colours[a] and colours[b] must differ\n    ...\n\n\nborders = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]]\nprint(is_proper(borders, [0, 1, 2, 0], 3))\nprint(is_proper(borders, [0, 1, 2, 1], 3))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'is_proper', cases: [{ args: [[[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]], [0, 1, 2, 0], 3], expect: true }, { args: [[[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]], [0, 1, 2, 1], 3], expect: false }, { args: [[[0, 1]], [0, 3], 3], expect: false }] },
    { kind: 'property', id: 'random', fn: 'is_proper', ref: PROPER_REF, gen: 'def gen(rng, i):\n    n = rng.randint(1, 9)\n    borders = [[a, b] for a in range(n) for b in range(a + 1, n) if rng.random() < 0.3]\n    k = rng.randint(2, 4)\n    colours = [rng.randint(0, k - 1) for _ in range(n)]\n    if rng.random() < 0.15:\n        colours[rng.randrange(n)] = k\n    return [borders, colours, k]\n', count: 80 },
  ],
  pass: [PROPER_REF + '\n\nprint(is_proper([[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]], [0, 1, 2, 0], 3))\n'],
  fail: [
    'def is_proper(borders, colours, k):\n    for a, b in borders:\n        if colours[a] == colours[b]:\n            return False\n    return True\n',
    'def is_proper(borders, colours, k):\n    return len(set(colours)) <= k\n',
  ],
};

// ── lab 13.L ──

const BEST_REF = 'import math\n\n\ndef best_tour(points):\n    n = len(points)\n    best = None\n    best_len = None\n\n    def go(order, used, length):\n        nonlocal best, best_len\n        if len(order) == n:\n            total = length + math.dist(points[order[-1]], points[order[0]])\n            if best_len is None or total < best_len:\n                best, best_len = order[:], total\n            return\n        for j in range(n):\n            if not used[j]:\n                used[j] = True\n                order.append(j)\n                go(order, used, length + math.dist(points[order[-2]], points[j]))\n                order.pop()\n                used[j] = False\n\n    used = [True] + [False] * (n - 1)\n    go([0], used, 0)\n    return best\n';
const TOUR_CHECK = 'import math\n\n\ndef check(args, got, expected):\n    pts = args[0]\n    n = len(pts)\n    if not isinstance(got, list) or sorted(got) != list(range(n)):\n        return False\n    length = lambda o: sum(math.dist(pts[o[k]], pts[o[(k + 1) % n]]) for k in range(n))\n    return abs(length(got) - length(expected)) < 1e-6\n';

export const LAB_BRUTE: CsTask = {
  id: 'csintro-m13-lab-brute',
  title: bi('Лучший маршрут перебором', 'The best route by brute force'),
  prompt: bi(
    'Напишите функцию `best_tour(points)`, которая перебирает все порядки объезда адресов и возвращает порядок кратчайшего замкнутого маршрута: список номеров, где каждый адрес встречается ровно один раз. Начинать можно с любого адреса. Проверка даст 10 наборов по 8 адресов и сравнит длину вашего маршрута с длиной кратчайшего.',
    'Write a function `best_tour(points)` that tries every order of visiting the addresses and returns the order of the shortest closed route: a list of numbers in which each address occurs exactly once. You may start at any address. The check gives 10 sets of 8 addresses and compares the length of your route with the length of the shortest one.'),
  starter: 'import math\n\n\ndef best_tour(points):\n    ...\n\n\nprint(best_tour([[0, 0], [5, 9], [9, 1], [4, 4], [1, 8]]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'best_tour', compare: { checker: TOUR_CHECK }, cases: [{ args: [[[0, 0], [10, 10], [10, 0], [0, 10]]], expect: [0, 2, 1, 3] }] },
    { kind: 'property', id: 'eight', fn: 'best_tour', ref: BEST_REF, gen: POINTS_GEN(8, 8) + '    return [pts]\n', count: 10, compare: { checker: TOUR_CHECK } },
  ],
  goals: [{ id: 'brute', label: bi('Цель 1: перебор находит кратчайший маршрут на наборах из 8 адресов', 'Goal 1: brute force finds the shortest route on sets of 8 addresses'), check: { when: 'code.tasks[id=csintro-m13-lab-brute].tests[id=eight].pass = true && code.tasks[id=csintro-m13-lab-brute].tests[id=example].pass = true' } }],
  pass: [BEST_REF + '\n\nprint(best_tour([[0, 0], [5, 9], [9, 1], [4, 4], [1, 8]]))\n'],
  fail: [
    NN_REF.replace('def nearest_neighbour', 'def best_tour'),
    'def best_tour(points):\n    return list(range(len(points)))\n',
  ],
};

/** Reference lengths of the three 200-address sets (random.Random(seed), randint(0, 999) for x then y); how they were found is in log-w3-a.md. */
export const ROUTE_REFS = [
  { seed: 1301, ref: 10782.643 },
  { seed: 1302, ref: 10561.003 },
  { seed: 1303, ref: 11034.747 },
];

const ROUTE_PASS = 'import math\n\n\ndef route(points):\n    n = len(points)\n    left = set(range(1, n))\n    tour = [0]\n    while left:\n        here = points[tour[-1]]\n        nxt = min(left, key=lambda j: math.dist(here, points[j]))\n        left.remove(nxt)\n        tour.append(nxt)\n    improved = True\n    while improved:\n        improved = False\n        for i in range(n - 1):\n            for j in range(i + 2, n if i > 0 else n - 1):\n                a, b = points[tour[i]], points[tour[i + 1]]\n                c, d = points[tour[j]], points[tour[(j + 1) % n]]\n                if math.dist(a, c) + math.dist(b, d) < math.dist(a, b) + math.dist(c, d) - 1e-9:\n                    tour[i + 1:j + 1] = reversed(tour[i + 1:j + 1])\n                    improved = True\n    return tour\n';
const ROUTE_NN_ONLY = 'import math\n\n\ndef route(points):\n    left = set(range(1, len(points)))\n    tour = [0]\n    while left:\n        here = points[tour[-1]]\n        nxt = min(left, key=lambda j: math.dist(here, points[j]))\n        left.remove(nxt)\n        tour.append(nxt)\n    return tour\n';

export const LAB_ROUTE: CsTask = {
  id: 'csintro-m13-lab-route',
  title: bi('Маршрут на 200 адресов', 'A route for 200 addresses'),
  prompt: bi(
    'В пятницу у курьеров 200 адресов, и перебор здесь не закончится никогда. Напишите функцию `route(points)`, которая быстро строит хороший замкнутый маршрут: список номеров всех адресов, каждый ровно один раз. Проверка запустит её на трёх наборах по 200 адресов и для каждого набора сравнит длину маршрута с эталонной: маршрут должен быть не длиннее 1,25 эталонной длины и строиться не дольше 2 секунд.',
    'On Friday the couriers have 200 addresses, and brute force would never finish here. Write a function `route(points)` that quickly builds a good closed route: a list of the numbers of all addresses, each exactly once. The check runs it on three sets of 200 addresses and for each set compares the length of the route with the reference length: the route must be at most 1.25 times the reference length and must be built in at most 2 seconds.'),
  starter: 'import math\n\n\ndef route(points):\n    ...\n',
  tests: [{ kind: 'layer:csintro.tour.route', id: 'friday', instances: ROUTE_REFS, n: 200, ratio: 1.25, seconds: 2 } satisfies RouteTest],
  layers: TOUR,
  goals: [{ id: 'route', label: bi('Цель 2: маршрут на 200 адресов не длиннее 1,25 эталона и строится не дольше 2 секунд', 'Goal 2: the route for 200 addresses is at most 1.25 times the reference and is built in at most 2 seconds'), check: { when: 'code.tasks[id=csintro-m13-lab-route].tests[id=friday].pass = true' } }],
  pass: [ROUTE_PASS],
  fail: [ROUTE_NN_ONLY, 'def route(points):\n    return list(range(len(points)))\n'],
};

export const LAB_KNAP: CsTask = {
  ...KNAPSACK,
  id: 'csintro-m13-lab-knapsack',
  title: bi('Загрузка фургона на маршрут', 'Loading the van for the route'),
  prompt: bi(
    'Перед выездом фургон загружают самыми ценными посылками, которые он может увезти. Напишите функцию `knapsack(items, capacity)`, как в уроке 13.2: товары заданы парами `[вес, ценность]`, каждый товар берётся не больше одного раза, а функция возвращает наибольшую суммарную ценность. Проверка сравнит ответы с эталоном на 20 случайных наборах.',
    'Before leaving, the van is loaded with the most valuable parcels it can carry. Write the function `knapsack(items, capacity)` as in lesson 13.2: the goods are given as pairs `[weight, value]`, each good is taken at most once, and the function returns the largest total value. The check compares the answers with a reference on 20 random sets.'),
  starter: 'def knapsack(items, capacity):\n    ...\n',
  tests: [{ kind: 'property', id: 'sets', fn: 'knapsack', ref: KNAP_REF, gen: KNAP_GEN, count: 20 }],
  goals: [{ id: 'knapsack', label: bi('Цель 3: рюкзак динамическим программированием совпадает с эталоном на 20 случайных наборах', 'Goal 3: the knapsack by dynamic programming matches the reference on 20 random sets'), check: { when: 'code.tasks[id=csintro-m13-lab-knapsack].tests[id=sets].pass = true' } }],
  pass: [KNAP_REF],
  fail: KNAP_FAIL,
};

// ── exam ──

const WAYS_REF = 'def ways(coins, amount):\n    count = [1] + [0] * amount\n    for c in coins:\n        for s in range(c, amount + 1):\n            count[s] += count[s - c]\n    return count[amount]\n';

export const EXAM_DP_A: CsTask = {
  id: 'csintro.exam.m13.dp-a',
  title: bi('Сколько способов разменять', 'How many ways to make change'),
  prompt: bi(
    'Напишите функцию `ways(coins, amount)`, которая возвращает число способов набрать сумму `amount` из монет `coins`, если каждую монету можно брать сколько угодно раз, а порядок монет не важен: 2 + 1 и 1 + 2 — один и тот же способ. Для суммы 0 способ один: не брать ничего. Суммы в проверке до 500.',
    'Write a function `ways(coins, amount)` that returns the number of ways to make up the amount `amount` from the coins `coins`, if each coin can be taken any number of times and the order of the coins does not matter: 2 + 1 and 1 + 2 are the same way. For the amount 0 there is one way: take nothing. The amounts in the check go up to 500.'),
  starter: 'def ways(coins, amount):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'ways', cases: [{ args: [[1, 2, 5], 5], expect: 4 }, { args: [[2], 3], expect: 0 }, { args: [[3, 7], 0], expect: 1 }] },
    { kind: 'property', id: 'random', fn: 'ways', ref: WAYS_REF, gen: 'def gen(rng, i):\n    coins = sorted(set(rng.randint(1, 30) for _ in range(rng.randint(1, 4))))\n    return [coins, rng.randint(0, 500)]\n', count: 60 },
  ],
  pass: [WAYS_REF],
  fail: [
    'def ways(coins, amount):\n    count = [1] + [0] * amount\n    for s in range(1, amount + 1):\n        for c in coins:\n            if c <= s:\n                count[s] += count[s - c]\n    return count[amount]\n',
    'def ways(coins, amount):\n    return 1 if amount == 0 else sum(1 for c in coins if amount % c == 0)\n',
  ],
};

const CLIMB_REF = 'def climb(n, steps):\n    count = [1] + [0] * n\n    for s in range(1, n + 1):\n        for k in steps:\n            if k <= s:\n                count[s] += count[s - k]\n    return count[n]\n';

export const EXAM_DP_B: CsTask = {
  id: 'csintro.exam.m13.dp-b',
  title: bi('Лестница склада', 'The warehouse staircase'),
  prompt: bi(
    'Грузчик поднимается по лестнице из `n` ступенек, шагая за раз на одно из чисел ступенек из списка `steps`. Напишите функцию `climb(n, steps)`, которая возвращает число разных последовательностей шагов, приводящих ровно на верхнюю ступеньку; здесь порядок шагов важен: 1 + 2 и 2 + 1 — разные подъёмы. Для `n = 0` подъём один: не шагать. В проверке `n` до 300.',
    'A loader climbs a staircase of `n` steps, going up by one of the numbers of steps in the list `steps` at a time. Write a function `climb(n, steps)` that returns the number of different sequences of moves that end exactly on the top step; here the order matters: 1 + 2 and 2 + 1 are different climbs. For `n = 0` there is one climb: not moving. In the check `n` goes up to 300.'),
  starter: 'def climb(n, steps):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'climb', cases: [{ args: [4, [1, 2]], expect: 5 }, { args: [3, [2]], expect: 0 }, { args: [0, [1, 3]], expect: 1 }] },
    { kind: 'property', id: 'random', fn: 'climb', ref: CLIMB_REF, gen: 'def gen(rng, i):\n    steps = sorted(set(rng.randint(1, 6) for _ in range(rng.randint(1, 3))))\n    return [rng.randint(0, 300), steps]\n', count: 60 },
  ],
  pass: [CLIMB_REF],
  fail: [WAYS_REF.replace('def ways(coins, amount)', 'def climb(amount, coins)'), 'def climb(n, steps):\n    return n // min(steps) if n % min(steps) == 0 else 0\n'],
};

const PERM_A_REF = 'import itertools\nimport math\n\n\ndef shortest_round(points):\n    best = None\n    for rest in itertools.permutations(range(1, len(points))):\n        order = (0,) + rest\n        total = sum(math.dist(points[order[k]], points[order[(k + 1) % len(order)]]) for k in range(len(order)))\n        if best is None or total < best:\n            best = total\n    return round(best, 3)\n';

export const EXAM_PERM_A: CsTask = {
  id: 'csintro.exam.m13.perm-a',
  title: bi('Кратчайший объезд перебором', 'The shortest round by brute force'),
  prompt: bi(
    'Напишите функцию `shortest_round(points)`, которая возвращает длину кратчайшего замкнутого маршрута через все адреса, округлённую до трёх знаков функцией `round`. Адресов не больше семи. Переберите порядки объезда функцией `permutations` из модуля `itertools`. В курсе эта функция не встречалась, поэтому найдите в документации, что она возвращает.',
    'Write a function `shortest_round(points)` that returns the length of the shortest closed route through all the addresses, rounded to three digits with the function `round`. There are at most seven addresses. Go through the orders of the visits with the function `permutations` from the module `itertools`: the course did not cover it, so find in the documentation what it returns.'),
  starter: 'import itertools\nimport math\n\n\ndef shortest_round(points):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'shortest_round', cases: [{ args: [[[0, 0], [10, 10], [10, 0], [0, 10]]], expect: 40 }, { args: [[[0, 0], [3, 4]]], expect: 10 }] },
    { kind: 'property', id: 'random', fn: 'shortest_round', ref: PERM_A_REF, gen: POINTS_GEN(2, 7) + '    return [pts]\n', count: 30 },
    { kind: 'structure', id: 'perm', rules: [{ rule: { call: 'itertools.permutations' }, say: bi('Задание требует разобраться с `itertools.permutations` по документации, поэтому порядки объезда нужно получать вызовом этой функции.', 'The task is to work out `itertools.permutations` from the documentation, so the orders of the visits have to come from a call of it.') }] },
  ],
  pass: [PERM_A_REF],
  fail: ['import itertools\nimport math\n\n\ndef shortest_round(points):\n    order = list(range(len(points)))\n    return round(sum(math.dist(points[order[k]], points[order[(k + 1) % len(order)]]) for k in range(len(order))), 3)\n'],
};

const PERM_B_REF = 'import itertools\n\n\ndef schedules(jobs):\n    return ["-".join(p) for p in itertools.permutations(jobs)]\n';

export const EXAM_PERM_B: CsTask = {
  id: 'csintro.exam.m13.perm-b',
  title: bi('Все расписания', 'All schedules'),
  prompt: bi(
    'Диспетчер хочет видеть все порядки, в которых можно выполнить задания из списка `jobs`. Напишите функцию `schedules(jobs)`, которая возвращает список строк, где каждая строка описывает один порядок, а названия заданий записаны через дефис, например `"wash-oil"`; порядки идут в том порядке, в каком их выдаёт функция `permutations` из модуля `itertools`. В курсе эта функция не встречалась, поэтому найдите в документации, в каком порядке она выдаёт перестановки.',
    'The dispatcher wants to see every order in which the jobs of the list `jobs` can be done. Write a function `schedules(jobs)` that returns a list of strings in which each string is one order, the names joined by hyphens, such as `"wash-oil"`; the orders come in the order the function `permutations` from the module `itertools` produces them. The course did not cover this function, so find in the documentation in what order it produces the permutations.'),
  starter: 'import itertools\n\n\ndef schedules(jobs):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'schedules', cases: [{ args: [['wash', 'oil', 'paint']], expect: ['wash-oil-paint', 'wash-paint-oil', 'oil-wash-paint', 'oil-paint-wash', 'paint-wash-oil', 'paint-oil-wash'] }, { args: [[]], expect: [''] }] },
    { kind: 'property', id: 'random', fn: 'schedules', ref: PERM_B_REF, gen: 'def gen(rng, i):\n    names = ["wash", "oil", "paint", "seat", "lamp", "door"]\n    rng.shuffle(names)\n    return [names[:rng.randint(1, 5)]]\n', count: 30 },
    { kind: 'structure', id: 'perm', rules: [{ rule: { call: 'itertools.permutations' }, say: bi('Задание требует разобраться с `itertools.permutations` по документации, поэтому порядки нужно получать вызовом этой функции.', 'The task is to work out `itertools.permutations` from the documentation, so the orders have to come from a call of it.') }] },
  ],
  pass: [PERM_B_REF],
  fail: ['import itertools\n\n\ndef schedules(jobs):\n    return sorted("-".join(p) for p in itertools.permutations(jobs))\n'],
};

// ── placement ──

export const PLACE_MIN_COINS: CsTask = {
  ...MIN_COINS,
  id: 'csintro-m13-place-min-coins',
  prompt: bi(
    'Напишите функцию `min_coins(coins, amount)`, которая возвращает наименьшее число монет из `coins`, которыми можно набрать сумму `amount`; каждую монету можно брать сколько угодно раз, и среди монет всегда есть 1. Суммы в проверке до 300, поэтому перебор всех вариантов не успеет.',
    'Write a function `min_coins(coins, amount)` that returns the fewest coins of `coins` with which the amount `amount` can be made up; each coin can be taken any number of times, and there is always a 1 among the coins. The amounts in the check go up to 300, so trying every option will not finish in time.'),
  starter: 'def min_coins(coins, amount):\n    ...\n',
  pass: [DP_REF],
};

export const EXAM_TASKS: CsTask[] = [EXAM_DP_A, EXAM_DP_B, EXAM_PERM_A, EXAM_PERM_B];

export const M13_TASK_LIST: CsTask[] = [LARGEST_FIT, GREEDY, BRUTE_COINS, MIN_COINS, KNAPSACK, TOUR_LEN, NN, PROPER, LAB_BRUTE, LAB_ROUTE, LAB_KNAP, ...EXAM_TASKS, PLACE_MIN_COINS];
