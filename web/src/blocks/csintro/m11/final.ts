// The final lesson of module 11 (csintro.m11.final): a quiz of five items on
// the whole module, and the placement items of the module (the key one is
// the bracket check solved in an editor).

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { PLACE_BALANCED } from './tasks';

export const GET_BUG: BugfindItem = {
  id: 'csintro.m11.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('В хеш-таблице с цепочками функция `put` кладёт пары верно, но `get` иногда возвращает `None` для ключа, который точно есть в таблице. В какой строке ошибка?', 'In a hash table with chains, `put` puts the pairs in correctly, but `get` sometimes returns `None` for a key that is definitely in the table. Which line has the bug?'),
  code: 'def get(table, key):\n    bucket = table[my_hash(key, len(table))]\n    for pair in bucket:\n        if pair[0] == key:\n            return pair[1]\n        return None\n    return None',
  bug: [6],
  why: {
    6: bi('`return None` стоит внутри цикла, поэтому поиск прекращается после первой пары цепочки, если ключ в ней не совпал. Эту строку нужно убрать: ответ `None` верен только после того, как пройдена вся цепочка.', '`return None` sits inside the loop, so the lookup gives up after the very first pair of the chain if the key did not match. This line has to go: the answer `None` is right only after the whole chain has been walked.'),
    2: bi('Эта строка верна: ячейка выбирается той же хеш-функцией, что и при вставке.', 'This line is correct: the slot is chosen with the same hash function as on insertion.'),
    4: bi('Эта строка верна: ключи цепочки сравниваются с искомым на равенство.', 'This line is correct: the keys of the chain are compared with the one sought for equality.'),
  },
  concepts: ['csintro.hash-table', 'csintro.collision'],
};

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m11.qf-deque', bi('Что напечатает программа?', 'What will the program print?'),
    'from collections import deque\n\nline = deque()\npile = []\nfor x in [1, 2, 3, 4]:\n    line.append(x)\n    pile.append(x)\nprint(line.popleft(), pile.pop(), line.popleft(), pile.pop())\n',
    {
      options: options(
        ['1 4 2 3', bi('Очередь выдаёт элементы в порядке прихода, 1 и 2, а стек выдаёт их начиная с последнего, 4 и 3. Вызовы внутри `print` выполняются по очереди слева направо.', 'The queue gives elements in the order of arrival, 1 and 2, and the stack gives them starting from the last, 4 and 3. The calls inside `print` run in turn from left to right.')],
        ['1 1 2 2', bi('Очередь и стек — разные объекты, и взятие из одного не меняет другой, но стек отдаёт последний элемент, а не первый.', 'The queue and the stack are different objects, and taking from one does not change the other, but the stack gives the last element, not the first.')],
        ['4 1 3 2', bi('`popleft` берёт из начала очереди, где лежит 1, а `pop` берёт с конца списка, где лежит 4.', '`popleft` takes from the front of the queue, where 1 lies, and `pop` from the end of the list, where 4 lies.')],
      ),
      concepts: ['csintro.stack', 'csintro.queue'],
    }),
  GET_BUG,
  {
    id: 'csintro.m11.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу склада со структурой данных, которая подходит для неё лучше всего.', 'Match each task of the warehouse with the data structure that suits it best.'),
    pairs: [
      { id: 'a', left: bi('Найти товар по артикулу среди миллиона', 'Find a product by article code among a million'), right: bi('хеш-таблица', 'a hash table'), why: bi('Хеш-функция сразу называет ячейку, и поиск в среднем стоит O(1).', 'The hash function names the slot at once, and a lookup costs O(1) on average.') },
      { id: 'b', left: bi('Обслуживать заказы в порядке поступления', 'Serve orders in the order of arrival'), right: bi('очередь', 'a queue'), why: bi('Очередь отдаёт заказы в том порядке, в каком они пришли: первым пришёл, первым ушёл.', 'A queue gives out orders in the order they came: first in, first out.') },
      { id: 'c', left: bi('Выдавать артикулы по возрастанию, добавляя новые', 'List codes in ascending order while adding new ones'), right: bi('дерево поиска', 'a search tree'), why: bi('Обход по порядку выдаёт ключи отсортированными, а вставка не сдвигает остальные.', 'An in-order walk gives the keys sorted, and an insertion does not shift the others.') },
      { id: 'd', left: bi('Отменять последние действия по одному', 'Undo the last actions one by one'), right: bi('стек', 'a stack'), why: bi('Первым отменяется действие, сделанное последним, и так ведёт себя стек.', 'The action done last is undone first, which is how a stack behaves.') },
    ],
    concepts: ['csintro.data-structure', 'csintro.hash-table', 'csintro.queue', 'csintro.stack', 'csintro.binary-search-tree'],
  } as QuizItem,
  mcq('csintro.m11.qf-array', bi('Программе нужно часто читать элемент по номеру и редко вставлять в середину. Что выбрать: массив или связный список?', 'A program often needs to read an element by its number and rarely inserts in the middle. Which should be chosen: an array or a linked list?'),
    options(
      [bi('Массив: чтение по номеру стоит O(1)', 'An array: reading by number costs O(1)'), bi('Адрес элемента массива вычисляется сразу, а редкие вставки со сдвигом можно потерпеть.', 'The address of an array element is computed at once, and rare insertions with a shift can be tolerated.')],
      [bi('Связный список: вставка в нём дешевле', 'A linked list: insertion is cheaper there'), bi('Вставок мало, а каждое чтение по номеру в связном списке стоит прохода от начала.', 'Insertions are few, while every read by number in a linked list costs a walk from the start.')],
      [bi('Всё равно', 'It does not matter'), bi('Разница есть: чтение по номеру стоит O(1) у массива и O(n) у связного списка.', 'It does matter: reading by number costs O(1) in an array and O(n) in a linked list.')],
    ), { concepts: ['csintro.array', 'csintro.linked-list'] }),
  mcq('csintro.m11.qf-tree', bi('Почему поиск в двоичном дереве поиска может стоить O(n), хотя в среднем он быстрый?', 'Why can a lookup in a binary search tree cost O(n) although it is fast on average?'),
    options(
      [bi('Если ключи вставлялись по порядку, дерево вытягивается в цепочку высотой n', 'If the keys were inserted in order, the tree stretches into a chain of height n'), bi('Число сравнений не больше высоты, а высота зависит от порядка вставки; сбалансированные деревья держат её около log n.', 'The comparisons are at most the height, and the height depends on the order of insertion; balanced trees keep it about log n.')],
      [bi('Из-за коллизий', 'Because of collisions'), bi('Коллизии бывают в хеш-таблицах, а в дереве поиска у каждого ключа своё место.', 'Collisions happen in hash tables, while in a search tree every key has its own place.')],
      [bi('Потому что дерево нужно сортировать перед поиском', 'Because the tree has to be sorted before a lookup'), bi('Дерево поиска упорядочено самим правилом вставки.', 'A search tree is kept in order by the very rule of insertion.')],
    ), { concepts: ['csintro.binary-search-tree'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  mcq('csintro.m11.pl-q-hash', bi('Почему список нельзя сделать ключом словаря Python, а кортеж из чисел можно?', 'Why can a list not be made a key of a Python dictionary, while a tuple of numbers can?'),
    options(
      [bi('Список изменяемый, и его хеш мог бы поменяться после вставки', 'A list is mutable, and its hash could change after insertion'), bi('Словарь ищет ключ по хешу, и ключ с изменившимся хешем оказался бы не в той ячейке; поэтому Python требует неизменяемый хеш.', 'A dictionary finds a key by its hash, and a key whose hash had changed would end up in the wrong slot; so Python requires a hash that does not change.')],
      [bi('Списки слишком длинные', 'Lists are too long'), bi('Длина тут ни при чём: кортеж может быть длиннее списка.', 'Length has nothing to do with it: a tuple can be longer than a list.')],
      [bi('Словарь хранит ключи по порядку и не может сравнивать списки', 'A dictionary keeps its keys in order and cannot compare lists'), bi('Python сравнивает списки без труда, а причина в хеше.', 'Python compares lists without trouble; the reason is the hash.')],
    ), { concepts: ['csintro.hash-table'] }),
  mcq('csintro.m11.pl-q-queue', bi('Очередь из миллиона заказов держат в списке Python и берут заказы вызовом `pop(0)`. Что не так?', 'A queue of a million orders is kept in a Python list, and orders are taken with `pop(0)`. What is wrong?'),
    options(
      [bi('Каждый `pop(0)` сдвигает все оставшиеся элементы, лучше `deque.popleft()`', 'Every `pop(0)` shifts all remaining elements; `deque.popleft()` is better'), bi('Список устроен как массив, поэтому взятие из начала стоит O(n), а у deque оно стоит O(1).', 'A list is an array, so taking from the front costs O(n), while for a deque it costs O(1).')],
      [bi('Ничего: `pop(0)` стоит O(1)', 'Nothing: `pop(0)` costs O(1)'), bi('O(1) стоит `pop()` с конца, а не с начала.', '`pop()` from the end costs O(1), not from the front.')],
      [bi('Список отдаёт заказы в обратном порядке', 'A list gives the orders in reverse order'), bi('`pop(0)` берёт заказ из начала, поэтому порядок верный, но операция дорогая.', '`pop(0)` takes from the front, so the order is right, but the operation is expensive.')],
    ), { concepts: ['csintro.queue', 'csintro.array'] }),
];

export const M11_PLACEMENT: PlacementTask[] = [
  placeCode(PLACE_BALANCED, { id: 'csintro.m11.pl-balanced', level: 'intermediate', key: true, concepts: ['csintro.stack'] }),
  { id: 'csintro.m11.pl-hash', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.hash-table'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m11.pl-queue', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.queue'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m11.final',
  block: 'csintro',
  title: bi('Итог модуля 11', 'Module 11 summary'),
  summary: bi('В квизе по всему модулю нужно предсказать работу стека и очереди, найти ошибку в поиске по хеш-таблице, подобрать структуру данных к задаче склада, выбрать между массивом и связным списком и объяснить худший случай дерева поиска.', 'In the quiz on the whole module you predict how a stack and a queue behave, find a bug in a hash table lookup, match a data structure to a task of the warehouse, choose between an array and a linked list and explain the worst case of a search tree.'),
  introduces: [],
  uses: uses('data-structure', 'abstract-data-type', 'array', 'linked-list', 'stack', 'queue', 'hash-function', 'hash-table', 'collision', 'tree', 'binary-tree', 'binary-search-tree', 'big-o'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.pyFaqDict], en: [R.pyFaqDict] },
  sections: [
    text('recap',
      'В этом модуле вы увидели, что абстрактный тип данных обещает операции, а структура данных решает, сколько они стоят. Массив быстро читает по номеру, а связный список быстро вставляет. Стек и очередь отличаются только тем, какой элемент отдают. Хеш-таблица находит ключ в среднем за постоянное время, если хеш-функция разбрасывает ключи равномерно, а таблица расширяется вовремя. Дерево поиска находит ключ за число шагов, равное его высоте, и выдаёт ключи по порядку, но вытягивается в цепочку на упорядоченных данных. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you saw that an abstract data type promises operations, and a data structure decides how much they cost. An array reads by number fast, while a linked list inserts fast. A stack and a queue differ only in which element they give out. A hash table finds a key in constant time on average if the hash function scatters the keys evenly and the table expands in time. A search tree finds a key in as many steps as its height and lists the keys in order, but stretches into a chain on sorted data. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
