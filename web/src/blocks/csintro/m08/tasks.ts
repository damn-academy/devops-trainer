// Code tasks of module 8 «Данные: строки, списки, словари и ссылки»: the
// editors of lessons 8.1–8.5, the stock lab and the module exam. Each checked
// task carries reference solutions (`pass`) and typical wrong ones (`fail`);
// the course test runs all of them on real Python through the Node twin of
// the runner. From lesson 8.2 on the editors trace in the full mode, with
// arrows from names and cells to objects (plan §10.1).

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { PureTest } from './layer';

const PURE = ['csintro.pure'];

// ── 8.1 ──

export const STR_RUN: CsTask = {
  id: 'csintro-m08-str-run',
  title: bi('Части кода товара', 'Parts of an item code'),
  prompt: bi(
    'Запустите программу и сравните каждую напечатанную строку с линейкой из схемы выше. Затем замените `s[4:8]` на `s[-6:-2]` и убедитесь, что результат тот же.',
    'Run the program and compare each printed line with the ruler in the diagram above. Then replace `s[4:8]` with `s[-6:-2]` and make sure the result is the same.',
  ),
  starter: 's = "BRG-0042-K"\nprint(len(s))\nprint(s[0])\nprint(s[-1])\nprint(s[4:8])\nprint(s[:3])\nprint(s[::-1])\n',
  trace: 'full',
};

const CODE_REF = 'def category(code):\n    return code[:3]\n\n\ndef number(code):\n    return int(code[4:8])\n\n\ndef shelf(code):\n    return code[-1]\n';
const CODE_GEN = 'def gen(rng, i):\n    letters = "ABCDEFGHKLMNPRSTXZ"\n    head = "".join(rng.choice(letters) for _ in range(3))\n    digits = "".join(rng.choice("0123456789") for _ in range(4))\n    return [head + "-" + digits + "-" + rng.choice(letters)]\n';

export const CODE_PARTS: CsTask = {
  id: 'csintro-m08-code-parts',
  title: bi('Разобрать код товара', 'Take an item code apart'),
  prompt: bi(
    'Каждый код товара на складе записан строкой из десяти символов, например `"BRG-0042-K"`: три буквы категории, дефис, четыре цифры номера, дефис и буква полки. Нужны три функции. Функция `category(code)` возвращает три буквы категории, и она уже написана как пример. Допишите функцию `number(code)`, которая возвращает номер как целое число (для примера 42), и функцию `shelf(code)`, которая возвращает букву полки.',
    'Each item code in the warehouse is a string of ten characters, such as `"BRG-0042-K"`: three letters of the category, a hyphen, four digits of the number, a hyphen and the letter of the shelf. Three functions are needed. The function `category(code)` returns the three letters of the category, and it is already written as an example. Complete the function `number(code)`, which returns the number as a whole number (42 for the example), and the function `shelf(code)`, which returns the letter of the shelf.',
  ),
  starter: {
    ru: 'def category(code):\n    # Готовый пример: три буквы категории стоят между метками 0 и 3\n    return code[0:3]\n\n\ndef number(code):\n    # 1. Возьмите срезом четыре цифры номера: найдите их метки на линейке\n    # 2. Превратите строку цифр в число вызовом int(...) и верните его\n    return 0\n\n\ndef shelf(code):\n    # Буква полки стоит последней: подойдёт отрицательный индекс\n    return ""\n\n\nprint(category("BRG-0042-K"), number("BRG-0042-K"), shelf("BRG-0042-K"))\n',
    en: 'def category(code):\n    # A ready example: the three letters of the category stand between marks 0 and 3\n    return code[0:3]\n\n\ndef number(code):\n    # 1. Take the four digits of the number with a slice: find their marks on the ruler\n    # 2. Turn the string of digits into a number with int(...) and return it\n    return 0\n\n\ndef shelf(code):\n    # The shelf letter stands last: a negative index will do\n    return ""\n\n\nprint(category("BRG-0042-K"), number("BRG-0042-K"), shelf("BRG-0042-K"))\n',
  },
  tests: [
    { kind: 'values', id: 'category', fn: 'category', cases: [{ args: ['BRG-0042-K'], expect: 'BRG' }, { args: ['TXL-1900-A'], expect: 'TXL', hidden: true }] },
    { kind: 'values', id: 'number', fn: 'number', cases: [{ args: ['BRG-0042-K'], expect: 42 }, { args: ['TXL-1900-A'], expect: 1900 }, { args: ['ABC-0000-Z'], expect: 0, hidden: true }] },
    { kind: 'values', id: 'shelf', fn: 'shelf', cases: [{ args: ['BRG-0042-K'], expect: 'K' }, { args: ['TXL-1900-A'], expect: 'A', hidden: true }] },
    { kind: 'property', id: 'random-number', fn: 'number', ref: CODE_REF, gen: CODE_GEN, count: 30 },
  ],
  trace: 'full',
  pass: [`${CODE_REF}\nprint(category("BRG-0042-K"), number("BRG-0042-K"), shelf("BRG-0042-K"))\n`, 'def category(code):\n    return code[0:3]\n\n\ndef number(code):\n    return int(code[-6:-2])\n\n\ndef shelf(code):\n    return code[9]\n'],
  fail: [
    'def category(code):\n    return code[:3]\n\n\ndef number(code):\n    return code[4:8]\n\n\ndef shelf(code):\n    return code[-1]\n',
    'def category(code):\n    return code[1:4]\n\n\ndef number(code):\n    return int(code[4:8])\n\n\ndef shelf(code):\n    return code[-1]\n',
    'def category(code):\n    return code[:3]\n\n\ndef number(code):\n    return int(code[5:9])\n\n\ndef shelf(code):\n    return code[-1]\n',
  ],
};

const MIRROR_REF = 'def is_mirror(s):\n    return s == s[::-1]\n';

export const MIRROR: CsTask = {
  id: 'csintro-m08-mirror',
  title: bi('Код-перевёртыш', 'A code that reads the same backwards'),
  prompt: bi(
    'Напишите функцию `is_mirror(s)`, которая возвращает `True`, если строка читается одинаково слева направо и справа налево, как `"ABBA"` или `"7-0-7"`, и `False` иначе. Пустая строка и строка из одного символа читаются одинаково в обе стороны.',
    'Write a function `is_mirror(s)` that returns `True` if the string reads the same left to right and right to left, like `"ABBA"` or `"7-0-7"`, and `False` otherwise. An empty string and a string of one character read the same both ways.',
  ),
  starter: {
    ru: 'def is_mirror(s):\n    # 1. Получите строку s задом наперёд: срез с шагом −1\n    backwards = ...\n    # 2. Верните True, если s совпадает с backwards, и False иначе\n    return ...\n\n\nprint(is_mirror("ABBA"), is_mirror("BRG-0042"))\n',
    en: 'def is_mirror(s):\n    # 1. Get the string s backwards: a slice with a step of −1\n    backwards = ...\n    # 2. Return True if s equals backwards, and False otherwise\n    return ...\n\n\nprint(is_mirror("ABBA"), is_mirror("BRG-0042"))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'is_mirror', cases: [{ args: ['ABBA'], expect: true }, { args: ['BRG-0042'], expect: false }, { args: [''], expect: true }, { args: ['x'], expect: true }, { args: ['ab'], expect: false, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'is_mirror', ref: MIRROR_REF, gen: 'def gen(rng, i):\n    half = "".join(rng.choice("AB0-") for _ in range(rng.randint(0, 5)))\n    if i % 2 == 0:\n        return [half + rng.choice(["", "K"]) + half[::-1]]\n    return [half + "".join(rng.choice("AB0-") for _ in range(rng.randint(1, 4)))]\n', count: 40 },
  ],
  trace: 'full',
  pass: [`${MIRROR_REF}\nprint(is_mirror("ABBA"), is_mirror("BRG-0042"))\n`, 'def is_mirror(s):\n    for i in range(len(s) // 2):\n        if s[i] != s[-1 - i]:\n            return False\n    return True\n'],
  fail: ['def is_mirror(s):\n    return s[0] == s[-1]\n', 'def is_mirror(s):\n    return s == s[::-2]\n'],
};

const DIGITS_REF = 'def count_digits(s):\n    total = 0\n    for ch in s:\n        if ch in "0123456789":\n            total = total + 1\n    return total\n';

export const COUNT_DIGITS: CsTask = {
  id: 'csintro-m08-count-digits',
  title: bi('Сколько цифр в строке', 'How many digits a string has'),
  prompt: bi(
    'Напишите функцию `count_digits(s)`, которая возвращает, сколько цифр в строке `s`: в `"BRG-0042-K"` их четыре. Цикл `for ch in s:` проходит по символам строки один за другим, а проверка `ch in "0123456789"` истинна, когда символ — одна из цифр.',
    'Write a function `count_digits(s)` that returns how many digits the string `s` has: `"BRG-0042-K"` has four. The loop `for ch in s:` goes through the characters of a string one by one, and the test `ch in "0123456789"` is true when the character is one of the digits.',
  ),
  starter: {
    ru: 'def count_digits(s):\n    total = 0\n    for ch in s:\n        # если символ ch — цифра, прибавьте к total единицу\n        ...\n    return total\n\n\nprint(count_digits("BRG-0042-K"))\n',
    en: 'def count_digits(s):\n    total = 0\n    for ch in s:\n        # if the character ch is a digit, add one to total\n        ...\n    return total\n\n\nprint(count_digits("BRG-0042-K"))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'count_digits', cases: [{ args: ['BRG-0042-K'], expect: 4 }, { args: [''], expect: 0 }, { args: ['no digits'], expect: 0 }, { args: ['2026-12-31'], expect: 8, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'count_digits', ref: DIGITS_REF, gen: 'def gen(rng, i):\n    return ["".join(rng.choice("AB-09 x5") for _ in range(rng.randint(0, 20)))]\n', count: 40 },
  ],
  trace: 'full',
  pass: [`${DIGITS_REF}\nprint(count_digits("BRG-0042-K"))\n`, 'def count_digits(s):\n    return sum(1 for ch in s if ch.isdigit())\n'],
  fail: ['def count_digits(s):\n    total = 0\n    for ch in s:\n        if ch in "123456789":\n            total = total + 1\n    return total\n', 'def count_digits(s):\n    return len(s)\n'],
};

// ── 8.2 ──

export const LIST_RUN: CsTask = {
  id: 'csintro-m08-list-run',
  title: bi('Список остатков по шагам', 'The stock list step by step'),
  prompt: bi(
    'Нажмите «По шагам» и пройдите программу до конца. С этого урока трассировщик рисует каждый список отдельным объектом в колонке «Объекты», а от имени к нему ведёт стрелка. Следите, как `append`, присваивание `counts[1] = 38` и `pop` меняют один и тот же объект, а стрелка `counts` при этом остаётся на месте.',
    'Press Step by step and walk through the program to the end. From this lesson on the tracer draws each list as an object of its own in the Objects column, with an arrow from the name to it. Watch how `append`, the assignment `counts[1] = 38` and `pop` change the same object while the arrow of `counts` stays where it is.',
  ),
  starter: 'counts = [120, 40, 7]\ncounts.append(15)\ncounts[1] = 38\nlast = counts.pop()\nprint(counts, last, len(counts))\n',
  trace: 'full',
};

const LOW_REF = 'def low(names, counts, limit):\n    result = []\n    for i in range(len(counts)):\n        if counts[i] < limit:\n            result.append(names[i])\n    return result\n';

export const LOW: CsTask = {
  id: 'csintro-m08-low',
  title: bi('Что пора заказать', 'What to order'),
  prompt: bi(
    'Названия товаров лежат в списке `names`, а их остатки — в списке `counts` на тех же местах: остаток товара `names[i]` равен `counts[i]`. Напишите функцию `low(names, counts, limit)`, которая возвращает новый список названий тех товаров, которых осталось меньше `limit`, в том же порядке.',
    'The names of items lie in the list `names`, and their stock in the list `counts` at the same places: the stock of the item `names[i]` is `counts[i]`. Write a function `low(names, counts, limit)` that returns a new list of the names of the items with less than `limit` left, in the same order.',
  ),
  starter: {
    ru: 'def low(names, counts, limit):\n    result = []\n    return result\n\n\nprint(low(["болты", "гайки", "шайбы"], [120, 8, 40], 50))\n',
    en: 'def low(names, counts, limit):\n    result = []\n    return result\n\n\nprint(low(["bolts", "nuts", "washers"], [120, 8, 40], 50))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'low', cases: [{ args: [['bolts', 'nuts', 'washers'], [120, 8, 40], 50], expect: ['nuts', 'washers'] }, { args: [[], [], 10], expect: [] }, { args: [['a', 'b'], [10, 9], 10], expect: ['b'] }, { args: [['a', 'b', 'c'], [0, 0, 0], 1], expect: ['a', 'b', 'c'], hidden: true }] },
    { kind: 'property', id: 'random', fn: 'low', ref: LOW_REF, gen: 'def gen(rng, i):\n    n = rng.randint(0, 8)\n    return [["item" + str(k) for k in range(n)], [rng.randint(0, 100) for _ in range(n)], rng.randint(0, 100)]\n', count: 40 },
  ],
  trace: 'full',
  pass: [`${LOW_REF}\nprint(low(["bolts", "nuts", "washers"], [120, 8, 40], 50))\n`, 'def low(names, counts, limit):\n    return [names[i] for i in range(len(names)) if counts[i] < limit]\n'],
  fail: [LOW_REF.replace('counts[i] < limit', 'counts[i] <= limit'), LOW_REF.replace('result.append(names[i])', 'result.append(counts[i])')],
};

const CAP_HELP = {
  ru: '\n\ndef capped(counts, limit):\n    """Готовая функция для проверки: вызывает cap и возвращает тот же список."""\n    cap(counts, limit)\n    return counts\n',
  en: '\n\ndef capped(counts, limit):\n    """A ready function for the check: calls cap and returns the same list."""\n    cap(counts, limit)\n    return counts\n',
};
const CAP_REF = 'def cap(counts, limit):\n    for i in range(len(counts)):\n        if counts[i] > limit:\n            counts[i] = limit\n';

export const CAP: CsTask = {
  id: 'csintro-m08-cap',
  title: bi('Обрезать остатки на месте', 'Cap the stock in place'),
  prompt: bi(
    'В каждую ячейку стеллажа помещается не больше `limit` коробок, и лишние коробки отправляют на другой склад. Напишите функцию `cap(counts, limit)`, которая меняет сам список `counts`: каждое число больше `limit` заменяется на `limit`. Функция ничего не возвращает и нового списка не создаёт, поэтому изменение должно быть видно через имя списка, который ей передали при вызове. Готовую функцию `capped` не меняйте, через неё работает проверка.',
    'Each rack cell holds at most `limit` boxes, and the extra boxes are sent to another warehouse. Write a function `cap(counts, limit)` that changes the list `counts` itself: every number above `limit` is replaced with `limit`. The function returns nothing and makes no new list, so the change must show through the name of the list passed to it. Do not change the ready function `capped`; the check works through it.',
  ),
  starter: { ru: `def cap(counts, limit):\n    pass\n${CAP_HELP.ru}\n\nstock = [120, 8, 40]\ncap(stock, 50)\nprint(stock)\n`, en: `def cap(counts, limit):\n    pass\n${CAP_HELP.en}\n\nstock = [120, 8, 40]\ncap(stock, 50)\nprint(stock)\n` },
  tests: [
    { kind: 'values', id: 'cases', fn: 'capped', cases: [{ args: [[120, 8, 40], 50], expect: [50, 8, 40] }, { args: [[], 5], expect: [] }, { args: [[5, 6], 5], expect: [5, 5] }, { args: [[100, 100], 0], expect: [0, 0], hidden: true }] },
    { kind: 'values', id: 'returns-none', fn: 'cap', cases: [{ args: [[120, 8, 40], 50], expect: null }] },
  ],
  trace: 'full',
  pass: [`${CAP_REF}${CAP_HELP.ru}\n\nstock = [120, 8, 40]\ncap(stock, 50)\nprint(stock)\n`, `def cap(counts, limit):\n    for i, c in enumerate(counts):\n        counts[i] = min(c, limit)\n${CAP_HELP.en}`],
  fail: [
    `def cap(counts, limit):\n    counts = [min(c, limit) for c in counts]\n${CAP_HELP.en}`,
    `def cap(counts, limit):\n    for i in range(len(counts)):\n        if counts[i] > limit:\n            counts[i] = limit\n    return counts\n${CAP_HELP.en}`,
  ],
};

// ── 8.3 ──

const FORECAST_BUG = 'def forecast(counts, orders):\n    plan = counts\n    for i in range(len(plan)):\n        plan[i] = plan[i] - orders[i]\n    return plan\n';
const FORECAST_REF = 'def forecast(counts, orders):\n    plan = counts.copy()\n    for i in range(len(plan)):\n        plan[i] = plan[i] - orders[i]\n    return plan\n';
const FORECAST_GEN = 'def gen(rng, i):\n    n = rng.randint(1, 8)\n    return [[rng.randint(0, 200) for _ in range(n)], [rng.randint(0, 50) for _ in range(n)]]\n';

export const FORECAST: CsTask = {
  id: 'csintro-m08-forecast',
  title: bi('Ошибка стажёра', 'The trainee’s bug'),
  prompt: bi(
    'Это функция стажёра из истории в начале модуля. Она должна вернуть прогноз остатков после заказов и оставить исходный список нетронутым. Запустите программу: вторая строка вывода показывает, что исходный список тоже изменился. Исправьте функцию так, чтобы прогноз был верен, а `stock` остался прежним. Проверка вызывает функцию на случайных данных, сравнивает вход до и после вызова и следит, чтобы прогноз не оказался тем же объектом, что и входной список.',
    'This is the trainee’s function from the story at the start of the module. It must return the forecast of the stock after the orders and leave the original list untouched. Run the program: the second line of the output shows that the original list has changed too. Fix the function so that the forecast is right and `stock` stays as it was. The check calls the function on random data, compares the input before and after the call, and makes sure the forecast is not the same object as the input.',
  ),
  starter: `${FORECAST_BUG}\n\nstock = [120, 8, 40]\nprint(forecast(stock, [20, 8, 5]))\nprint(stock)\n`,
  tests: [
    { kind: 'property', id: 'values', fn: 'forecast', ref: FORECAST_REF, gen: FORECAST_GEN, count: 20 },
    { kind: 'layer:csintro.pure', id: 'pure', fn: 'forecast', gen: FORECAST_GEN, count: 10 } satisfies PureTest,
  ],
  layers: PURE,
  trace: 'full',
  pass: [`${FORECAST_REF}\n\nstock = [120, 8, 40]\nprint(forecast(stock, [20, 8, 5]))\nprint(stock)\n`, 'def forecast(counts, orders):\n    plan = []\n    for i in range(len(counts)):\n        plan.append(counts[i] - orders[i])\n    return plan\n'],
  fail: [FORECAST_BUG, 'def forecast(counts, orders):\n    plan = counts.copy()\n    for i in range(len(plan)):\n        counts[i] = plan[i] - orders[i]\n    return counts\n'],
};

export const SHARE_RUN: CsTask = {
  id: 'csintro-m08-share-run',
  title: bi('Функция меняет чужой список', 'A function changes someone else’s list'),
  prompt: bi(
    'Пройдите программу по шагам и посмотрите на стрелки в момент, когда работает `add_order`: параметр `items` в кадре функции и имя `cart` в глобальном кадре ведут к одному списку. Затем замените строку `add_order(cart, "nuts")` на `add_order(cart.copy(), "nuts")` и сравните вывод.',
    'Step through the program and look at the arrows while `add_order` runs: the parameter `items` in the function’s frame and the name `cart` in the global frame lead to one list. Then replace the line `add_order(cart, "nuts")` with `add_order(cart.copy(), "nuts")` and compare the output.',
  ),
  starter: 'def add_order(items, name):\n    items.append(name)\n    return len(items)\n\n\ncart = ["bolts"]\nadd_order(cart, "nuts")\nprint(cart)\nprint(cart == ["bolts", "nuts"], cart is cart.copy())\n',
  trace: 'full',
};

export const DEEP_RUN: CsTask = {
  id: 'csintro-m08-deep-run',
  title: bi('Поверхностная и глубокая копия', 'Shallow and deep copy'),
  prompt: bi(
    'Пройдите программу по шагам. После `a.copy()` внешние списки разные, а внутренние общие, поэтому девятка видна через оба имени. Функция `deepcopy` из модуля `copy` копирует и внутренние списки: после неё изменение через `c` не видно через `a`.',
    'Step through the program. After `a.copy()` the outer lists are different and the inner ones are shared, so the nine shows through both names. The function `deepcopy` of the module `copy` copies the inner lists too: after it, a change through `c` does not show through `a`.',
  ),
  starter: 'import copy\n\na = [[1, 2], [3]]\nb = a.copy()\nb[0].append(9)\nc = copy.deepcopy(a)\nc[1].append(7)\nprint(a)\nprint(b)\nprint(c)\n',
  trace: 'full',
};

// ── 8.4 ──

const WORDS_REF = 'def word_counts(text):\n    counts = {}\n    for word in text.split():\n        if word in counts:\n            counts[word] = counts[word] + 1\n        else:\n            counts[word] = 1\n    return counts\n';

export const WORD_COUNTS: CsTask = {
  id: 'csintro-m08-word-counts',
  title: bi('Частоты слов', 'Word frequencies'),
  prompt: bi(
    'Напишите функцию `word_counts(text)`, которая возвращает словарь, в котором ключами служат слова текста, а значениями — сколько раз каждое слово встретилось. Слова разделены пробелами, и метод `text.split()` возвращает их списком. Для `"bolts nuts bolts"` ответ `{"bolts": 2, "nuts": 1}`.',
    'Write a function `word_counts(text)` that returns a dictionary whose keys are the words of the text and whose values are how many times each word occurs. The words are separated by spaces, and the method `text.split()` returns them as a list. For `"bolts nuts bolts"` the answer is `{"bolts": 2, "nuts": 1}`.',
  ),
  starter: 'def word_counts(text):\n    counts = {}\n    return counts\n\n\nprint(word_counts("bolts nuts bolts"))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'word_counts', cases: [{ args: ['bolts nuts bolts'], expect: { bolts: 2, nuts: 1 } }, { args: [''], expect: {} }, { args: ['a  a   a'], expect: { a: 3 } }, { args: ['x y z x'], expect: { x: 2, y: 1, z: 1 }, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'word_counts', ref: WORDS_REF, gen: 'def gen(rng, i):\n    return [" ".join(rng.choice(["bolts", "nuts", "glue", "tape"]) for _ in range(rng.randint(0, 15)))]\n', count: 40 },
    { kind: 'structure', id: 'no-counter', rules: [{ rule: { import: 'collections' }, must: false, say: bi('В этой задаче словарь собирается вручную; готовый счётчик из модуля collections здесь не нужен.', 'In this task the dictionary is built by hand; the ready counter of the module collections is not needed here.') }] },
  ],
  trace: 'full',
  pass: [`${WORDS_REF}\nprint(word_counts("bolts nuts bolts"))\n`, 'def word_counts(text):\n    counts = {}\n    for word in text.split():\n        counts[word] = counts.get(word, 0) + 1\n    return counts\n'],
  fail: ['def word_counts(text):\n    counts = {}\n    for word in text.split():\n        counts[word] = 1\n    return counts\n', 'def word_counts(text):\n    counts = {}\n    for word in text.split(" "):\n        counts[word] = counts.get(word, 0) + 1\n    return counts\n'],
};

const PRICE_REF = 'def price_of(prices, name):\n    if name in prices:\n        return prices[name]\n    return 0\n';

export const PRICE: CsTask = {
  id: 'csintro-m08-price',
  title: bi('Цена товара, которого нет', 'The price of an item that is not there'),
  prompt: bi(
    'Функция `price_of(prices, name)` должна вернуть цену товара из словаря `prices`, а для товара, которого в словаре нет, вернуть 0. Сейчас для неизвестного товара программа завершается ошибкой `KeyError`. Исправьте функцию: проверьте ключ через `in` или воспользуйтесь методом `get`.',
    'The function `price_of(prices, name)` must return the price of an item from the dictionary `prices`, and 0 for an item the dictionary does not have. Right now the program ends with a `KeyError` for an unknown item. Fix the function: check the key with `in` or use the method `get`.',
  ),
  starter: 'def price_of(prices, name):\n    return prices[name]\n\n\nprices = {"bolts": 3, "nuts": 2}\nprint(price_of(prices, "bolts"))\nprint(price_of(prices, "glue"))\n',
  tests: [{ kind: 'values', id: 'cases', fn: 'price_of', cases: [{ args: [{ bolts: 3, nuts: 2 }, 'bolts'], expect: 3 }, { args: [{ bolts: 3, nuts: 2 }, 'glue'], expect: 0 }, { args: [{}, 'x'], expect: 0 }, { args: [{ free: 0 }, 'free'], expect: 0, hidden: true }] }],
  trace: 'full',
  pass: [`${PRICE_REF}\nprices = {"bolts": 3, "nuts": 2}\nprint(price_of(prices, "bolts"))\nprint(price_of(prices, "glue"))\n`, 'def price_of(prices, name):\n    return prices.get(name, 0)\n'],
  fail: ['def price_of(prices, name):\n    return prices[name]\n', 'def price_of(prices, name):\n    return prices.get(name)\n'],
};

export const DICT_RUN: CsTask = {
  id: 'csintro-m08-dict-run',
  title: bi('Словарь остатков', 'A dictionary of stock'),
  prompt: bi(
    'Пройдите программу по шагам. Словарь хранится в памяти одним объектом, и присваивание по ключу меняет его так же, как присваивание ячейке меняет список. Цикл по `stock.items()` получает пары-кортежи и сразу раскладывает каждую на два имени, `name` и `qty`.',
    'Step through the program. A dictionary is one object, and assigning by a key changes it just as assigning to a cell changes a list. The loop over `stock.items()` gets tuple pairs and unpacks each into two names at once, `name` and `qty`.',
  ),
  starter: 'stock = {"bolts": 120, "nuts": 8}\nstock["glue"] = 15\nstock["nuts"] = stock["nuts"] + 40\nfor name, qty in stock.items():\n    print(name, qty)\nplace = (3, 4)\nrow, shelf = place\nprint(row, shelf, len(stock))\n',
  trace: 'full',
};

export const SET_RUN: CsTask = {
  id: 'csintro-m08-set-run',
  title: bi('Множество без повторов', 'A set without repeats'),
  prompt: bi(
    'Запустите программу. Вызов `set(...)` собирает из списка множество: каждое значение попадает в него один раз, а порядок элементов не сохраняется. Проверка `in` работает с множеством так же, как со словарём, и отвечает, есть ли в нём такое значение.',
    'Run the program. The call `set(...)` builds a set from a list: each value gets into it once, and the order of elements is not kept. The test `in` works on a set just as on a dictionary and tells whether the value is in it.',
  ),
  starter: 'shipped = ["bolts", "nuts", "bolts", "glue", "nuts"]\nkinds = set(shipped)\nprint(len(shipped), len(kinds))\nprint("glue" in kinds, "tape" in kinds)\nprint(sorted(kinds))\n',
  trace: 'full',
};

// ── 8.5 ──

const TOTAL_REF = 'def total_qty(rows, category):\n    total = 0\n    for row in rows:\n        if row["category"] == category:\n            total = total + row["qty"]\n    return total\n';
const ROWS_GEN = 'def gen(rng, i):\n    rows = []\n    for k in range(rng.randint(0, 8)):\n        rows.append({"name": "item" + str(k), "category": rng.choice(["fasteners", "glue", "tools"]), "qty": rng.randint(0, 100)})\n    return [rows, rng.choice(["fasteners", "glue", "tools", "paint"])]\n';

export const TOTAL_QTY: CsTask = {
  id: 'csintro-m08-total-qty',
  title: bi('Таблица остатков', 'The stock table'),
  prompt: bi(
    'Склад хранит остатки списком словарей: каждый словарь описывает строку таблицы с ключами `"name"`, `"category"` и `"qty"`. Напишите функцию `total_qty(rows, category)`, которая возвращает, сколько всего единиц товаров заданной категории лежит на складе. Если товаров такой категории на складе нет, функция возвращает 0.',
    'The warehouse keeps its stock as a list of dictionaries: each dictionary is a row of the table with the keys `"name"`, `"category"` and `"qty"`. Write a function `total_qty(rows, category)` that returns how many units of the given category the warehouse has in all. If the warehouse has no items of that category, the function returns 0.',
  ),
  starter: 'def total_qty(rows, category):\n    return 0\n\n\nrows = [\n    {"name": "bolts", "category": "fasteners", "qty": 120},\n    {"name": "nuts", "category": "fasteners", "qty": 8},\n    {"name": "glue", "category": "glue", "qty": 15},\n]\nprint(total_qty(rows, "fasteners"))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'total_qty', cases: [{ args: [[{ name: 'bolts', category: 'fasteners', qty: 120 }, { name: 'nuts', category: 'fasteners', qty: 8 }, { name: 'glue', category: 'glue', qty: 15 }], 'fasteners'], expect: 128 }, { args: [[], 'glue'], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'total_qty', ref: TOTAL_REF, gen: ROWS_GEN, count: 40 },
  ],
  trace: 'full',
  pass: [`${TOTAL_REF}\nprint(total_qty([], "glue"))\n`, 'def total_qty(rows, category):\n    return sum(r["qty"] for r in rows if r["category"] == category)\n'],
  fail: ['def total_qty(rows, category):\n    return sum(r["qty"] for r in rows)\n', 'def total_qty(rows, category):\n    total = 0\n    for row in rows:\n        if row["name"] == category:\n            total = total + row["qty"]\n    return total\n'],
};

export const SHIP_FILE = { 'shipments.txt': '2026-12-01 bolts 20\n2026-12-01 nuts 5\n2026-12-02 bolts 15\n2026-12-03 glue 2\n2026-12-03 bolts 10\n' };
const SHIP_FILE2 = { 'shipments.txt': '2026-12-05 tape 1\n2026-12-05 tape 3\n2026-12-06 nuts 9\n' };
const FILE_REF = 'counts = {}\nwith open("shipments.txt") as f:\n    for line in f:\n        parts = line.split()\n        name = parts[1]\n        counts[name] = counts.get(name, 0) + 1\nfor name in counts:\n    print(name, counts[name])\n';

export const FILE_READ: CsTask = {
  id: 'csintro-m08-file-read',
  title: bi('Журнал отгрузок из файла', 'The shipment log from a file'),
  prompt: bi(
    'Рядом с программой лежит файл `shipments.txt`: каждая его строка описывает одну отгрузку в виде «дата название количество». Программа открывает файл через `open`, и цикл `for line in f:` читает его строку за строкой. Допишите программу так, чтобы она посчитала, сколько раз отгружали каждый товар, и напечатала по строке на товар: название и число отгрузок через пробел, в порядке первого появления. Проверка запустит программу и на другом файле.',
    'Next to the program lies the file `shipments.txt`: each of its lines is one shipment written as “date name quantity”. The program opens the file with `open`, and the loop `for line in f:` reads it line by line. Finish the program so that it counts how many times each item was shipped and prints one line per item: the name and the number of shipments separated by a space, in the order of first appearance. The check runs the program on another file as well.',
  ),
  starter: 'counts = {}\nwith open("shipments.txt") as f:\n    for line in f:\n        parts = line.split()\n        print(parts)\n',
  tests: [{ kind: 'io', id: 'files', cases: [{ stdin: [], files: SHIP_FILE, expect: 'bolts 3\nnuts 1\nglue 1\n' }, { stdin: [], files: SHIP_FILE2, expect: 'tape 2\nnuts 1\n', hidden: true }] }],
  trace: false,
  pass: [FILE_REF],
  fail: ['counts = {}\nwith open("shipments.txt") as f:\n    for line in f:\n        parts = line.split()\n        name = parts[1]\n        counts[name] = counts.get(name, 0) + int(parts[2])\nfor name in counts:\n    print(name, counts[name])\n', 'print("bolts 3")\nprint("nuts 1")\nprint("glue 1")\n'],
};

// ── Lab 8.L: the warehouse stock ──

const LAB_FORECAST = 'def forecast(stock, orders):\n    result = []\n    for row in stock:\n        new_row = row.copy()\n        new_row["qty"] = row["qty"] - orders.get(row["name"], 0)\n        result.append(new_row)\n    return result\n';
const LAB_CATEGORY = 'def by_category(stock):\n    totals = {}\n    for row in stock:\n        totals[row["category"]] = totals.get(row["category"], 0) + row["qty"]\n    return totals\n';
const LAB_SHIP = 'def ship_counts(lines):\n    counts = {}\n    for line in lines:\n        name = line.split()[1]\n        counts[name] = counts.get(name, 0) + 1\n    return counts\n';
const LAB_REF = `${LAB_FORECAST}\n\n${LAB_CATEGORY}\n\n${LAB_SHIP}`;
const STOCK_GEN = 'def gen(rng, i):\n    names = ["bolts", "nuts", "glue", "tape", "paint", "saws"]\n    rng.shuffle(names)\n    stock = []\n    for name in names[:rng.randint(0, 6)]:\n        stock.append({"name": name, "category": rng.choice(["fasteners", "glue", "tools"]), "qty": rng.randint(0, 200)})\n    orders = {}\n    for name in rng.sample(names, rng.randint(0, 4)):\n        orders[name] = rng.randint(0, 50)\n    return [stock, orders]\n';
const CAT_GEN = 'def gen(rng, i):\n    stock = []\n    for k in range(rng.randint(0, 8)):\n        stock.append({"name": "item" + str(k), "category": rng.choice(["fasteners", "glue", "tools"]), "qty": rng.randint(0, 200)})\n    return [stock]\n';
const LOG_GEN = 'def gen(rng, i):\n    lines = []\n    for k in range(rng.randint(0, 12)):\n        lines.append("2026-12-" + str(rng.randint(10, 31)) + " " + rng.choice(["bolts", "nuts", "glue", "tape"]) + " " + str(rng.randint(1, 30)))\n    return [lines]\n';
const LAB_MAIN = {
  ru: '\n\nstock = [\n    {"name": "bolts", "category": "fasteners", "qty": 120},\n    {"name": "nuts", "category": "fasteners", "qty": 8},\n    {"name": "glue", "category": "glue", "qty": 15},\n]\nlog = ["2026-12-01 bolts 20", "2026-12-01 nuts 5", "2026-12-02 bolts 15"]\nprint(forecast(stock, {"bolts": 30}))\nprint(stock)\nprint(by_category(stock))\nprint(ship_counts(log))\n',
};
const LAB_STARTER_BODY = 'def forecast(stock, orders):\n    return stock\n\n\ndef by_category(stock):\n    return {}\n\n\ndef ship_counts(lines):\n    return {}\n';
const LABT = 'csintro-m08-lab-stock';

export const LAB: CsTask = {
  id: LABT,
  title: bi('Остатки склада', 'The warehouse stock'),
  prompt: bi(
    'Остатки склада хранятся списком словарей с ключами `"name"`, `"category"` и `"qty"`, заказы — словарём «название — количество», а журнал отгрузок — списком строк вида `"2026-12-01 bolts 20"`. Напишите три функции. `forecast(stock, orders)` возвращает новый список остатков после заказов: у каждого товара количество уменьшено на заказ, а товары без заказа не меняются. Сами `stock` и `orders` функция менять не должна. `by_category(stock)` возвращает словарь «категория — сумма остатков». `ship_counts(lines)` возвращает словарь «название — сколько раз товар отгружали».',
    'The warehouse stock is kept as a list of dictionaries with the keys `"name"`, `"category"` and `"qty"`, the orders as a dictionary of “name and quantity”, and the shipment log as a list of strings like `"2026-12-01 bolts 20"`. Write three functions. `forecast(stock, orders)` returns a new list of stock after the orders: each item’s quantity is reduced by its order, and items without an order stay the same. The function must not change `stock` and `orders` themselves. `by_category(stock)` returns a dictionary of “category and total stock”. `ship_counts(lines)` returns a dictionary of “name and how many times the item was shipped”.',
  ),
  starter: `${LAB_STARTER_BODY}${LAB_MAIN.ru}`,
  tests: [
    { kind: 'property', id: 'forecast', fn: 'forecast', ref: LAB_REF, gen: STOCK_GEN, count: 20 },
    { kind: 'layer:csintro.pure', id: 'pure', fn: 'forecast', gen: STOCK_GEN, count: 15 } satisfies PureTest,
    { kind: 'property', id: 'category', fn: 'by_category', ref: LAB_REF, gen: CAT_GEN, count: 30 },
    { kind: 'property', id: 'ships', fn: 'ship_counts', ref: LAB_REF, gen: LOG_GEN, count: 30 },
  ],
  layers: PURE,
  trace: 'full',
  goals: [
    { id: 'pure', label: bi('Прогноз верен и не меняет входные данные: проверка сравнивает вход до и после вызова и следит, чтобы прогноз не делил с ним ни одного списка или словаря', 'The forecast is right and does not change its input: the check compares the input before and after the call and makes sure the forecast shares no list or dictionary with it'), check: { when: `code.tasks[id="${LABT}"].tests[id=forecast].pass = true && code.tasks[id="${LABT}"].tests[id=pure].pass = true` } },
    { id: 'category', label: bi('Отчёт по категориям верен на скрытых данных', 'The category report is right on hidden data'), check: { when: `code.tasks[id="${LABT}"].tests[id=category].pass = true` } },
    { id: 'ships', label: bi('Частотный словарь по журналу отгрузок совпадает с эталоном', 'The frequency dictionary of the shipment log matches the reference'), check: { when: `code.tasks[id="${LABT}"].tests[id=ships].pass = true` } },
  ],
  pass: [`${LAB_REF}${LAB_MAIN.ru}`, `def forecast(stock, orders):\n    return [{"name": r["name"], "category": r["category"], "qty": r["qty"] - orders.get(r["name"], 0)} for r in stock]\n\n\n${LAB_CATEGORY}\n\n${LAB_SHIP}`],
  fail: [
    `def forecast(stock, orders):\n    for row in stock:\n        row["qty"] = row["qty"] - orders.get(row["name"], 0)\n    return stock\n\n\n${LAB_CATEGORY}\n\n${LAB_SHIP}`,
    `def forecast(stock, orders):\n    result = stock.copy()\n    for row in result:\n        row["qty"] = row["qty"] - orders.get(row["name"], 0)\n    return result\n\n\n${LAB_CATEGORY}\n\n${LAB_SHIP}`,
    `def forecast(stock, orders):\n    result = []\n    for row in stock:\n        result.append(row)\n    return result\n\n\n${LAB_CATEGORY}\n\n${LAB_SHIP}`,
    `${LAB_FORECAST}\n\ndef by_category(stock):\n    totals = {}\n    for row in stock:\n        totals[row["category"]] = row["qty"]\n    return totals\n\n\n${LAB_SHIP}`,
  ],
};

// ── the exam ──

const COUNTER_TEXT = 'def top_words(text, n):\n    ...\n\n\nprint(top_words("bolts nuts bolts glue bolts nuts", 2))\n';
export const EXAM_COUNTER: CsTask[] = [
  {
    id: 'csintro-m08-exam-counter',
    title: bi('Самые частые слова', 'The most common words'),
    prompt: bi(
      'Напишите функцию `top_words(text, n)`, которая возвращает список из `n` самых частых слов текста вместе с числом их появлений, от самого частого к самому редкому, в виде пар-кортежей: для `"bolts nuts bolts glue bolts nuts"` и `n = 2` ответ `[("bolts", 3), ("nuts", 2)]`. Слова с одинаковым числом появлений идут в порядке первого появления. В модуле `collections` стандартной библиотеки есть класс `Counter`, с которым это занимает две строки; найдите его в документации.',
      'Write a function `top_words(text, n)` that returns a list of the `n` most common words of the text with the number of times each occurs, from the most common to the least, as tuple pairs: for `"bolts nuts bolts glue bolts nuts"` and `n = 2` the answer is `[("bolts", 3), ("nuts", 2)]`. Words with the same count go in the order of first appearance. The module `collections` of the standard library has a class `Counter` that does this in two lines; find it in the documentation.',
    ),
    starter: COUNTER_TEXT,
    tests: [
      { kind: 'values', id: 'cases', fn: 'top_words', cases: [{ args: ['bolts nuts bolts glue bolts nuts', 2], expect: [{ $tuple: ['bolts', 3] }, { $tuple: ['nuts', 2] }] }, { args: ['a b c', 2], expect: [{ $tuple: ['a', 1] }, { $tuple: ['b', 1] }] }, { args: ['', 3], expect: [] }] },
      { kind: 'property', id: 'random', fn: 'top_words', ref: 'from collections import Counter\n\n\ndef top_words(text, n):\n    return Counter(text.split()).most_common(n)\n', gen: 'def gen(rng, i):\n    return [" ".join(rng.choice(["bolts", "nuts", "glue", "tape", "saws"]) for _ in range(rng.randint(0, 25))), rng.randint(1, 5)]\n', count: 30 },
    ],
    pass: ['from collections import Counter\n\n\ndef top_words(text, n):\n    return Counter(text.split()).most_common(n)\n'],
    fail: ['def top_words(text, n):\n    words = text.split()\n    return [(w, words.count(w)) for w in words[:n]]\n'],
  },
  {
    id: 'csintro-m08-exam-counter-letters',
    title: bi('Буквы, которых не хватает', 'The letters that are missing'),
    prompt: bi(
      'Для вывески склада вырезают буквы из набора. Напишите функцию `missing(sign, kit)`, которая возвращает, сколько букв не хватает в строке `kit`, чтобы набрать строку `sign` (пробелы не считаются): для `"BRG STORE"` и `"BRGSTOR"` не хватает одной `E`, ответ 1. В модуле `collections` стандартной библиотеки есть класс `Counter`, который считает символы строки и позволяет вычесть один счётчик из другого; найдите его в документации.',
      'Letters for the warehouse sign are cut from a kit. Write a function `missing(sign, kit)` that returns how many letters the string `kit` lacks to spell the string `sign` (spaces do not count): for `"BRG STORE"` and `"BRGSTOR"` one `E` is missing, so the answer is 1. The module `collections` of the standard library has a class `Counter` that counts the characters of a string and can subtract one counter from another; find it in the documentation.',
    ),
    starter: 'def missing(sign, kit):\n    ...\n\n\nprint(missing("BRG STORE", "BRGSTOR"))\n',
    tests: [
      { kind: 'values', id: 'cases', fn: 'missing', cases: [{ args: ['BRG STORE', 'BRGSTOR'], expect: 1 }, { args: ['AAA', 'A'], expect: 2 }, { args: ['AB', 'ABBA'], expect: 0 }, { args: ['', ''], expect: 0 }] },
      { kind: 'property', id: 'random', fn: 'missing', ref: 'from collections import Counter\n\n\ndef missing(sign, kit):\n    need = Counter(sign.replace(" ", ""))\n    need.subtract(Counter(kit))\n    return sum(v for v in need.values() if v > 0)\n', gen: 'def gen(rng, i):\n    return ["".join(rng.choice("ABC ") for _ in range(rng.randint(0, 12))), "".join(rng.choice("ABCD") for _ in range(rng.randint(0, 12)))]\n', count: 30 },
    ],
    pass: ['from collections import Counter\n\n\ndef missing(sign, kit):\n    need = Counter(sign.replace(" ", "")) - Counter(kit)\n    return need.total()\n'],
    fail: ['def missing(sign, kit):\n    return max(0, len(sign.replace(" ", "")) - len(kit))\n'],
  },
];

export const M08_TASK_LIST: CsTask[] = [STR_RUN, CODE_PARTS, MIRROR, COUNT_DIGITS, LIST_RUN, LOW, CAP, FORECAST, SHARE_RUN, DEEP_RUN, WORD_COUNTS, PRICE, DICT_RUN, SET_RUN, TOTAL_QTY, FILE_READ, LAB, ...EXAM_COUNTER];
