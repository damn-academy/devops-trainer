// Python editors of module 17: the dis playground of lesson 17.3, which
// shows the commands CPython really runs for a function, and the shelf of
// lesson 17.4 written as a function that counts hits, which the module exam
// asks for again with another rule of removal.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';

// ── 17.3 ──

export const DIS_PLAY: CsTask = {
  id: 'csintro-m17-dis',
  title: bi('Что выполняет CPython', 'What CPython runs'),
  prompt: bi(
    'Модуль `dis` показывает, на какие простые команды CPython разложил функцию. Запустите программу и найдите в выводе строку `BINARY_OP 0 (+)`: это сложение из строки `total = total + price`. Потом допишите в функцию цикл или условие, запустите снова и посмотрите, какие команды появились.',
    'The module `dis` shows which simple commands CPython broke a function into. Run the program and find the line `BINARY_OP 0 (+)` in the output: this is the addition from the line `total = total + price`. Then add a loop or a condition to the function, run it again and see which commands appeared.'),
  starter: 'import dis\n\n\ndef add(total, price):\n    total = total + price\n    return total\n\n\ndis.dis(add)\n',
};

// ── 17.4 ──

const HITS_REF = 'def count_hits(requests, size):\n    shelf = []\n    hits = 0\n    for item in requests:\n        if item in shelf:\n            hits += 1\n            shelf.remove(item)\n            shelf.append(item)\n        elif size > 0:\n            if len(shelf) == size:\n                shelf.pop(0)\n            shelf.append(item)\n    return hits\n';
const HITS_GEN = 'def gen(rng, i):\n    alphabet = "ABCDEFG"[: rng.randint(2, 7)]\n    return [[rng.choice(alphabet) for _ in range(rng.randint(0, 16))], rng.randint(0, 4)]\n';

export const COUNT_HITS: CsTask = {
  id: 'csintro-m17-count-hits',
  title: bi('Сколько деталей нашлось на полке', 'How many parts were on the shelf'),
  prompt: bi(
    'Запишите полку из модели функцией. `count_hits(requests, size)` получает список нужных деталей по порядку и число мест на полке и возвращает, сколько раз деталь нашлась на полке. Правила те же, что в модели: найденная деталь становится самой свежей; деталь, которой не было, кладут на полку, а если полка заполнена, сначала убирают ту, которой дольше всех не пользовались. При `size == 0` полки нет совсем.',
    'Write the shelf of the model as a function. `count_hits(requests, size)` gets the list of needed parts in order and the number of places on the shelf and returns how many times a part was found on the shelf. The rules are those of the model: a part that was found becomes the freshest one; a part that was missing goes onto the shelf, and if the shelf is full, the part unused for the longest time is removed first. With `size == 0` there is no shelf at all.'),
  starter: {
    ru: 'def count_hits(requests, size):\n    shelf = []   # в начале самая давняя деталь, в конце самая свежая\n    hits = 0\n    for item in requests:\n        ...\n    return hits\n\n\nprint(count_hits(["A", "B", "A", "C", "A"], 2))   # должно быть 2\n',
    en: 'def count_hits(requests, size):\n    shelf = []   # the oldest part first, the freshest last\n    hits = 0\n    for item in requests:\n        ...\n    return hits\n\n\nprint(count_hits(["A", "B", "A", "C", "A"], 2))   # should be 2\n',
  },
  tests: [
    { kind: 'values', id: 'model', fn: 'count_hits', cases: [
      { args: [['A', 'B', 'A', 'C', 'A'], 2], expect: 2 },
      { args: [['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], 3], expect: 0 },
      { args: [['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], 4], expect: 8 },
      { args: [['A', 'A', 'A'], 0], expect: 0 },
      { args: [[], 3], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'count_hits', ref: HITS_REF, gen: HITS_GEN, count: 80 },
  ],
  pass: [
    HITS_REF,
    'def count_hits(requests, size):\n    last = {}\n    hits = 0\n    for t, item in enumerate(requests):\n        if item in last:\n            hits += 1\n        elif size > 0 and len(last) == size:\n            del last[min(last, key=last.get)]\n        if item in last or size > 0:\n            last[item] = t\n    return hits\n',
  ],
  fail: [
    // Removes the part that came first, not the one unused longest.
    'def count_hits(requests, size):\n    shelf = []\n    hits = 0\n    for item in requests:\n        if item in shelf:\n            hits += 1\n        elif size > 0:\n            if len(shelf) == size:\n                shelf.pop(0)\n            shelf.append(item)\n    return hits\n',
    // Never removes anything: an endless shelf.
    'def count_hits(requests, size):\n    shelf = []\n    hits = 0\n    for item in requests:\n        if item in shelf:\n            hits += 1\n        elif size > 0:\n            shelf.append(item)\n    return hits\n',
    // Forgets that there may be no shelf.
    HITS_REF.replace('        elif size > 0:\n            if len(shelf) == size:\n                shelf.pop(0)\n            shelf.append(item)\n', '        else:\n            if len(shelf) >= max(size, 1):\n                shelf.pop(0)\n            shelf.append(item)\n'),
  ],
};

// ── the module exam ──

const TIME_REF = 'def order_time(requests, size):\n    shelf = []\n    total = 0\n    for item in requests:\n        if item in shelf:\n            total += 7\n            shelf.remove(item)\n            shelf.append(item)\n        else:\n            total += 100\n            if size > 0:\n                if len(shelf) == size:\n                    shelf.pop(0)\n                shelf.append(item)\n    return total\n';

export const ORDER_TIME: CsTask = {
  id: 'csintro-m17-ex-time',
  title: bi('Время заказа', 'The time of an order'),
  prompt: bi(
    'Напишите функцию `order_time(requests, size)`, которая возвращает, сколько секунд займёт заказ на складе из урока 17.4: деталь с полки стоит 7 секунд, деталь со склада — 100 секунд. Полка вмещает `size` деталей и, когда заполнена, убирает ту, которой дольше всех не пользовались; найденная на полке деталь становится самой свежей. При `size == 0` полки нет.',
    'Write a function `order_time(requests, size)` that returns how many seconds an order takes in the warehouse of lesson 17.4: a part from the shelf costs 7 seconds, a part from the warehouse 100 seconds. The shelf holds `size` parts and, when full, removes the one unused longest; a part found on the shelf becomes the freshest. With `size == 0` there is no shelf.'),
  starter: 'def order_time(requests, size):\n    ...\n',
  tests: [
    { kind: 'values', id: 'lesson', fn: 'order_time', cases: [
      { args: [['A', 'B', 'A', 'C', 'A'], 2], expect: 314 },
      { args: [['A', 'B', 'C', 'A'], 0], expect: 400 },
      { args: [['A', 'B', 'C', 'A', 'B', 'C'], 2], expect: 600 },
    ] },
    { kind: 'property', id: 'random', fn: 'order_time', ref: TIME_REF, gen: HITS_GEN, count: 80 },
  ],
  pass: [TIME_REF],
  fail: [
    TIME_REF.replace('            shelf.remove(item)\n            shelf.append(item)\n', ''),
    'def order_time(requests, size):\n    return 100 * len(requests)\n',
  ],
};
