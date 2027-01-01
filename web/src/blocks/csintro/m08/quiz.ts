// Bank items of module 8: the quizzes inside lessons 8.1–8.5, the final
// quiz, the quiz tasks of the exam and the placement items. "What will it
// print" items are checked against real Python by the course test.

import { bi, type Bi } from '../../../core/i18n';
import type { LabelItem, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';

const L = (id: string) => `csintro.m08.${id}`;

// ── 8.1 ──

export const INDEX_PREDICT = predict(
  L('index-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  's = "LETHE-7"\nprint(s[1], s[-1], s[2:5], s[:2])\n',
  {
    options: options(
      'E 7 THE LE',
      ['L 7 THE LE', bi('Нумерация начинается с нуля: `s[0]` — это L, а `s[1]` — E.', 'Numbering starts at zero: `s[0]` is L, and `s[1]` is E.')],
      ['E 7 THE- LE', bi('Срез `s[2:5]` берёт символы с индексами 2, 3 и 4; символ с индексом 5 в него не входит.', 'The slice `s[2:5]` takes the characters with indices 2, 3 and 4; the character with index 5 is not included.')],
      ['E - THE LE', bi('`s[-1]` даёт последний символ строки, а это цифра 7.','`s[-1]` is the last character of the string, which is 7.')],
    ),
    explain: bi('Индекс написан над клеткой символа, а метки линейки стоят на границах между символами. Срез `s[a:b]` берёт символы между метками a и b, а `s[-1]` даёт последний символ строки.', 'An index is written above the cell of its character, and the marks of the ruler stand on the boundaries between characters. A slice `s[a:b]` takes the characters between marks a and b, and `s[-1]` is the last character of the string.'),
    concepts: ['csintro.index', 'csintro.slice'],
  },
);

export const SLICE_PICK = mcq(
  L('slice-pick'),
  bi('В коде товара `s = "BRG-0042-K"` номер — это четыре цифры `0042`. Какая запись достаёт номер из строки?', 'In the item code `s = "BRG-0042-K"` the number is the four digits `0042`. Which expression takes the number out of the string?'),
  options(
    '`s[4:8]`',
    ['`s[4:7]`', bi('Символ с индексом 7 в срез не входит, поэтому `s[4:7]` даёт только три цифры: `"004"`.', 'The character with index 7 is not in the slice, so `s[4:7]` gives only three digits: `"004"`.')],
    ['`s[5:9]`', bi('Нумерация начинается с нуля, поэтому первая цифра стоит в клетке с индексом 4. Срез `s[5:9]` даёт `"042-"`.', 'Numbering starts at zero, so the first digit is in the cell with index 4. The slice `s[5:9]` gives `"042-"`.')],
    ['`s[4]`', bi('Индекс даёт один символ, `"0"`. Чтобы взять несколько символов подряд, нужен срез.', 'An index gives one character, `"0"`. To take several characters in a row you need a slice.')],
  ),
  { concepts: ['csintro.index', 'csintro.slice'], explain: bi('Цифры номера стоят в клетках с индексами 4, 5, 6 и 7. Срез `s[a:b]` берёт символы от индекса a до индекса b, не включая b, поэтому нужен срез `s[4:8]`.', 'The digits of the number are in the cells with indices 4, 5, 6 and 7. A slice `s[a:b]` takes the characters from index a up to index b, not including b, so the slice you need is `s[4:8]`.') },
);

export const SLICE_MCQ = mcq(
  L('slice-mcq'),
  bi('В строке `s` десять символов. Что даст `s[7:20]`?', 'The string `s` has ten characters. What will `s[7:20]` give?'),
  options(
    bi('Последние три символа строки', 'The last three characters of the string'),
    [bi('Ошибку `IndexError`: индекса 20 нет', 'An `IndexError`: there is no index 20'), bi('Срез обрезает границы по строке и ошибок не даёт; ошибку дал бы индекс `s[20]`.', 'A slice cuts its bounds to the string and gives no error; the index `s[20]` would.')],
    [bi('Пустую строку', 'An empty string'), bi('Между меткой 7 и концом строки три символа, и срез их берёт.', 'There are three characters between mark 7 and the end of the string, and the slice takes them.')],
  ),
  { concepts: ['csintro.slice'] },
);

// ── 8.2 ──

export const LIST_PREDICT = predict(
  L('list-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'counts = [5, 8, 2]\ncounts.append(4)\ncounts[0] = counts[-1]\nx = counts.pop()\nprint(counts, x)\n',
  {
    options: options(
      '[4, 8, 2] 4',
      ['[5, 8, 2] 4', bi('Присваивание `counts[0] = counts[-1]` записало в первую ячейку последнее число, 4.', 'The assignment `counts[0] = counts[-1]` wrote the last number, 4, into the first cell.')],
      ['[4, 8, 2, 4] 4', bi('`pop()` не только возвращает последний элемент, но и убирает его из списка.', '`pop()` not only returns the last element but also removes it from the list.')],
      ['[8, 2, 4] 5', bi('`pop()` без аргумента убирает из списка последний элемент, а не первый.', '`pop()` without an argument removes the last element, not the first.')],
    ),
    concepts: ['csintro.list', 'csintro.mutability'],
  },
);

export const MUT_MCQ = mcq(
  L('mut-mcq'),
  bi('Что произойдёт при выполнении `s = "BRG"` и затем `s[0] = "X"`?', 'What happens on `s = "BRG"` followed by `s[0] = "X"`?'),
  options(
    bi('Ошибка `TypeError`: строку нельзя изменить на месте', 'A `TypeError`: a string cannot be changed in place'),
    [bi('`s` станет `"XRG"`', '`s` becomes `"XRG"`'), bi('Так можно изменить список, но строка неизменяема; новую строку строят, например, так: `"X" + s[1:]`.', 'A list can be changed that way, but a string is immutable; a new string is built instead, for example `"X" + s[1:]`.')],
    [bi('Python создаст новую строку и свяжет её с `s`', 'Python makes a new string and binds `s` to it'), bi('Присваивание ячейке строки не создаёт новую строку, а завершается ошибкой.', 'Assigning to a cell of a string does not make a new string; it ends with an error.')],
  ),
  { concepts: ['csintro.mutability', 'csintro.string'] },
);

// ── 8.3 ──

export const SHARE_PREDICT = predict(
  L('share-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'def reserve(items):\n    items.append("tape")\n    items = ["glue"]\n    return items\n\ncart = ["bolts"]\nr = reserve(cart)\nprint(cart, r)\n',
  {
    options: options(
      "['bolts', 'tape'] ['glue']",
      ["['bolts'] ['glue']", bi('`append` меняет тот самый список, на который указывают и `items`, и `cart`, поэтому строка `"tape"` попадает в корзину `cart`.', '`append` changes the very list both `items` and `cart` refer to, so `"tape"` ends up in `cart`.')],
      ["['glue'] ['glue']", bi('Присваивание `items = ["glue"]` перенаправляет только стрелку локального имени `items`; `cart` по-прежнему указывает на старый список.', 'The assignment `items = ["glue"]` redirects only the arrow of the local name `items`; `cart` still refers to the old list.')],
      ["['bolts', 'tape'] ['bolts', 'tape']", bi('Функция возвращает новый список `["glue"]`, созданный присваиванием.', 'The function returns the new list `["glue"]` made by the assignment.')],
    ),
    explain: bi('Метод `append` меняет сам объект, а присваивание меняет только стрелку имени. Изменение объекта видно через все ссылки на него, а новая стрелка существует только внутри кадра функции.', 'The method `append` changes the object itself, while an assignment changes only a name’s arrow. A change to the object shows through every reference to it, and the new arrow exists only inside the function’s frame.'),
    concepts: ['csintro.reference', 'csintro.aliasing'],
  },
);

export const EQ_IS = mcq(
  L('eq-is'),
  bi('После `a = [1, 2]` и `b = [1, 2]` чему равны `a == b` и `a is b`?', 'After `a = [1, 2]` and `b = [1, 2]`, what are `a == b` and `a is b`?'),
  options(
    bi('`True` и `False`', '`True` and `False`'),
    [bi('`True` и `True`', '`True` and `True`'), bi('Каждая пара квадратных скобок создаёт свой список: содержимое равно, но объекты разные.', 'Each pair of square brackets makes its own list: the contents are equal, but the objects are different.')],
    [bi('`False` и `False`', '`False` and `False`'), bi('Оператор `==` сравнивает содержимое списков, а оно у них одинаковое, поэтому `a == b` истинно.', 'The operator `==` compares the contents of the lists, and they are the same, so `a == b` is true.')],
  ),
  { concepts: ['csintro.reference'] },
);

type Slot = { id: string; answer: string };
const memLabel = (id: string, prompt: Bi, slots: Slot[], labels: LabelItem['labels']): LabelItem => ({
  id,
  kind: 'label',
  prompt,
  diagram: {
    width: 420,
    height: 70 + 75 * (slots.length - 1),
    slots: slots.map((s, i) => ({ id: s.id, x: 30, y: 10 + i * 75, w: 360, h: 60, answer: s.answer, family: 'process' as const })),
  },
  labels,
  concepts: ['csintro.reference', 'csintro.aliasing', 'csintro.heap-object'],
});

export const MEM_A = memLabel(
  L('mem-a'),
  bi(
    'Программа ниже выполнилась до конца. Подпишите, куда ведёт стрелка каждого имени: сверху `a`, затем `b`, внизу `c`.\n\n```python\na = [1, 2]\nb = a\nc = a.copy()\nb.append(5)\nc.append(7)\n```',
    'The program below has run to the end. Label where the arrow of each name leads: `a` at the top, then `b`, `c` at the bottom.\n\n```python\na = [1, 2]\nb = a\nc = a.copy()\nb.append(5)\nc.append(7)\n```',
  ),
  [{ id: 'a', answer: 'a1' }, { id: 'b', answer: 'b1' }, { id: 'c', answer: 'c2' }],
  [
    { id: 'a1', text: bi('a → первый список: [1, 2, 5]', 'a → the first list: [1, 2, 5]') },
    { id: 'b1', text: bi('b → тот же первый список, что у a', 'b → the same first list as a') },
    { id: 'c2', text: bi('c → второй список: [1, 2, 7]', 'c → the second list: [1, 2, 7]') },
    { id: 'aold', text: bi('a → первый список: [1, 2]', 'a → the first list: [1, 2]'), why: bi('`b.append(5)` меняет тот же список, на который указывает `a`: после `b = a` у списка два имени.', '`b.append(5)` changes the same list `a` refers to: after `b = a` the list has two names.') },
    { id: 'bown', text: bi('b → свой список: [1, 2, 5]', 'b → a list of its own: [1, 2, 5]'), why: bi('`b = a` не создаёт список, а копирует ссылку.', '`b = a` makes no list; it copies the reference.') },
    { id: 'call', text: bi('c → второй список: [1, 2, 5, 7]', 'c → the second list: [1, 2, 5, 7]'), why: bi('Копия сделана до `b.append(5)`, и изменения через `b` её уже не затрагивают.', 'The copy was made before `b.append(5)`, and changes through `b` no longer reach it.') },
  ],
);

export const MEM_B = memLabel(
  L('mem-b'),
  bi(
    'Программа ниже выполнилась до конца. Подпишите, куда ведёт стрелка каждого имени: сверху `x`, затем `y`, внизу `z`.\n\n```python\nx = [[0], [1]]\ny = x.copy()\nz = x\ny[0].append(9)\nz.append([2])\n```',
    'The program below has run to the end. Label where the arrow of each name leads: `x` at the top, then `y`, `z` at the bottom.\n\n```python\nx = [[0], [1]]\ny = x.copy()\nz = x\ny[0].append(9)\nz.append([2])\n```',
  ),
  [{ id: 'x', answer: 'x1' }, { id: 'y', answer: 'y2' }, { id: 'z', answer: 'z1' }],
  [
    { id: 'x1', text: bi('x → внешний список: [[0, 9], [1], [2]]', 'x → an outer list: [[0, 9], [1], [2]]') },
    { id: 'y2', text: bi('y → другой внешний список: [[0, 9], [1]]', 'y → another outer list: [[0, 9], [1]]') },
    { id: 'z1', text: bi('z → тот же внешний список, что у x', 'z → the same outer list as x') },
    { id: 'xno9', text: bi('x → внешний список: [[0], [1], [2]]', 'x → an outer list: [[0], [1], [2]]'), why: bi('Метод `copy` делает поверхностную копию: внутренний список `[0]` общий для `x` и `y`, и девятка видна через оба.', 'The method `copy` makes a shallow copy: the inner list `[0]` is shared by `x` and `y`, and the nine shows through both.') },
    { id: 'y2all', text: bi('y → другой внешний список: [[0, 9], [1], [2]]', 'y → another outer list: [[0, 9], [1], [2]]'), why: bi('`z.append([2])` меняет внешний список `x`, а у `y` свой внешний список.', '`z.append([2])` changes the outer list of `x`, and `y` has an outer list of its own.') },
    { id: 'zown', text: bi('z → третий внешний список: [[0, 9], [1], [2]]', 'z → a third outer list: [[0, 9], [1], [2]]'), why: bi('`z = x` копирует ссылку, а не список.', '`z = x` copies the reference, not the list.') },
  ],
);

export const MEM_C = memLabel(
  L('mem-c'),
  bi(
    'Программа ниже выполнилась до конца. Подпишите, куда ведёт стрелка каждого имени: сверху `stock`, внизу `plan`.\n\n```python\ndef forecast(items):\n    items.append(0)\n    items = items + [1]\n    return items\n\nstock = [4]\nplan = forecast(stock)\n```',
    'The program below has run to the end. Label where the arrow of each name leads: `stock` at the top, `plan` at the bottom.\n\n```python\ndef forecast(items):\n    items.append(0)\n    items = items + [1]\n    return items\n\nstock = [4]\nplan = forecast(stock)\n```',
  ),
  [{ id: 'stock', answer: 's1' }, { id: 'plan', answer: 'p2' }],
  [
    { id: 's1', text: bi('stock → первый список: [4, 0]', 'stock → the first list: [4, 0]') },
    { id: 'p2', text: bi('plan → второй список: [4, 0, 1]', 'plan → the second list: [4, 0, 1]') },
    { id: 's4', text: bi('stock → первый список: [4]', 'stock → the first list: [4]'), why: bi('`items.append(0)` меняет список вызывающего: `items` и `stock` указывают на один объект.', '`items.append(0)` changes the caller’s list: `items` and `stock` refer to one object.') },
    { id: 'psame', text: bi('plan → тот же первый список, что у stock', 'plan → the same first list as stock'), why: bi('`items + [1]` создаёт новый список, и функция возвращает его.', '`items + [1]` makes a new list, and the function returns it.') },
  ],
);

// ── 8.4 ──

export const DICT_PREDICT = predict(
  L('dict-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'stock = {"bolts": 3, "nuts": 2}\nstock["glue"] = 1\nstock["bolts"] = stock["bolts"] + 10\nprint(len(stock), stock["bolts"], stock.get("tape", 0))\n',
  {
    options: options(
      '3 13 0',
      ['3 3 0', bi('Присваивание по существующему ключу заменяет значение: болтов стало 13.', 'Assigning to an existing key replaces the value: there are now 13 bolts.')],
      ['4 13 0', bi('Ключ `"bolts"` в словаре уже был, поэтому новой пары не появилось, и пар в словаре три.', 'The key `"bolts"` was already in the dictionary, so no new pair appeared, and the dictionary has three pairs.')],
      ['3 13 None', bi('Метод `get` со вторым аргументом возвращает этот аргумент, когда ключа нет, поэтому напечатается 0, а не None.', 'The method `get` with a second argument returns that argument when the key is missing, so it prints 0, not None.')],
    ),
    concepts: ['csintro.dictionary', 'csintro.key-value'],
  },
);

export const KEY_BUG: QuizItem = {
  id: L('key-bug'),
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Программа должна посчитать, сколько раз встречается каждое слово, но завершается ошибкой `KeyError`. В какой строке ошибка?', 'The program must count how many times each word occurs, but it ends with a `KeyError`. Which line has the mistake?'),
  code: 'counts = {}\nfor word in "bolts nuts bolts".split():\n    counts[word] = counts[word] + 1\nprint(counts)',
  bug: [3],
  why: {
    3: bi('При первой встрече слова ключа в словаре ещё нет, и `counts[word]` справа завершается ошибкой. Нужно `counts.get(word, 0) + 1` или проверка `if word in counts`.', 'The first time a word is met its key is not in the dictionary yet, and `counts[word]` on the right ends with an error. It must be `counts.get(word, 0) + 1` or a test `if word in counts`.'),
    2: bi('Эта строка верна: `split()` возвращает список слов.', 'This line is correct: `split()` returns a list of words.'),
  },
  concepts: ['csintro.dictionary', 'csintro.key-value'],
};

// ── 8.5 ──

export const NESTED_PREDICT = predict(
  L('nested-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'rows = [{"name": "bolts", "qty": 3}, {"name": "nuts", "qty": 5}]\nrows[1]["qty"] = rows[1]["qty"] - 1\nprint(rows[1]["name"], rows[1]["qty"], len(rows))\n',
  {
    options: options(
      'nuts 4 2',
      ['bolts 2 2', bi('`rows[1]` — второй словарь списка, то есть строка с гайками.', '`rows[1]` is the second dictionary of the list, the row with nuts.')],
      ['nuts 5 2', bi('Присваивание `rows[1]["qty"] = …` меняет словарь внутри списка, поэтому гаек становится 4.', 'The assignment `rows[1]["qty"] = …` changes the dictionary inside the list, so the nuts go down to 4.')],
      ['nuts 4 4', bi('`len(rows)` считает элементы списка, а их два; ключи словарей не считаются.', '`len(rows)` counts the elements of the list, and there are two; the keys of the dictionaries do not count.')],
    ),
    concepts: ['csintro.nested-data'],
  },
);

// ── final ──

export const FINAL_ALIAS = predict(
  L('final-alias'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'a = [1, 2, 3]\nb = a\nc = a[:]\nb[0] = 9\nc[1] = 8\nprint(a, b is a, c == a)\n',
  {
    options: options(
      '[9, 2, 3] True False',
      ['[9, 8, 3] True False', bi('Срез `a[:]` создаёт новый список, поэтому `c[1] = 8` не трогает `a`.', 'The slice `a[:]` makes a new list, so `c[1] = 8` does not touch `a`.')],
      ['[1, 2, 3] True False', bi('`b = a` даёт списку второе имя, и `b[0] = 9` меняет тот же список.', '`b = a` gives the list a second name, and `b[0] = 9` changes the same list.')],
      ['[9, 2, 3] True True', bi('В `c` лежит `[1, 8, 3]`, а в `a` — `[9, 2, 3]`, поэтому содержимое разное и `c == a` ложно.', '`c` holds `[1, 8, 3]` and `a` holds `[9, 2, 3]`, so the contents differ and `c == a` is false.')],
    ),
    concepts: ['csintro.aliasing', 'csintro.slice'],
  },
);

export const FINAL_DICT_MCQ = mcq(
  L('final-dict'),
  bi('Нужно по коду товара быстро находить его остаток. Что подходит лучше всего?', 'You need to find an item’s stock by its code quickly. What fits best?'),
  options(
    bi('Словарь: ключ — код, значение — остаток', 'A dictionary: the key is the code, the value is the stock'),
    [bi('Строка, в которой коды и остатки записаны подряд', 'A string with codes and stock written one after another'), bi('В строке пришлось бы искать код по символам и разбирать число каждый раз.', 'In a string you would have to search for the code character by character and parse the number each time.')],
    [bi('Кортеж пар (код, остаток)', 'A tuple of (code, stock) pairs'), bi('Кортеж нельзя изменить, а остатки меняются; к тому же пары пришлось бы просматривать по одной.', 'A tuple cannot be changed, and stock changes; besides, a pair would have to be searched for one by one.')],
  ),
  { concepts: ['csintro.dictionary', 'csintro.tuple'] },
);

export const FINAL_NESTED_STR = predict(
  L('final-nested-str'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'codes = ["BRG-1", "TXL-22"]\nprint(codes[1][:3], len(codes[0]), codes[-1][-1])\n',
  {
    options: options(
      'TXL 5 2',
      ['BRG 5 2', bi('`codes[1]` — второй элемент списка, строка "TXL-22".', '`codes[1]` is the second element of the list, the string "TXL-22".')],
      ['TXL 2 2', bi('`len(codes[0])` считает символы строки "BRG-1", а их пять.', '`len(codes[0])` counts the characters of the string "BRG-1", and there are five.')],
      ['TXL 5 TXL-22', bi('`codes[-1][-1]` — последний символ последней строки, а не сама строка.', '`codes[-1][-1]` is the last character of the last string, not the string itself.')],
    ),
    concepts: ['csintro.index', 'csintro.list'],
  },
);

export const M08_QUIZ_ITEMS: QuizItem[] = [INDEX_PREDICT, SLICE_PICK, SLICE_MCQ, LIST_PREDICT, MUT_MCQ, SHARE_PREDICT, EQ_IS, MEM_A, DICT_PREDICT, KEY_BUG, NESTED_PREDICT, FINAL_ALIAS, FINAL_DICT_MCQ, FINAL_NESTED_STR, MEM_B, MEM_C, { ...INDEX_PREDICT, id: L('pl-index') }, { ...DICT_PREDICT, id: L('pl-dict') }];

export const M08_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m08.pl-memory-t', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.reference', 'csintro.aliasing'], item: MEM_C },
  { id: 'csintro.m08.pl-index-t', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.index', 'csintro.slice'], item: { ...INDEX_PREDICT, id: L('pl-index') } },
  { id: 'csintro.m08.pl-dict-t', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.dictionary'], item: { ...DICT_PREDICT, id: L('pl-dict') } },
];
