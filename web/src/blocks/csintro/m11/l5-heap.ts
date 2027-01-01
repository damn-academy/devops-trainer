// Lesson 11.5 «Куча и очередь с приоритетом» (csintro.heap, plus): urgent
// orders that jump the queue, the priority queue as an abstract data type,
// the binary heap kept in a list (children of k at 2k+1 and 2k+2, as the
// heapq docs state), the model «Куча срочных заказов» with rising and
// sinking and the «сломай» without them, the module heapq, and the urgent
// orders task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { URGENT } from './tasks';

export const L5_QUIZ: QuizItem[] = [
  predict('csintro.m11.q5-heapq', bi('Что напечатает программа?', 'What will the program print?'),
    'import heapq\n\nh = []\nfor x in [5, 3, 8, 1]:\n    heapq.heappush(h, x)\nprint(heapq.heappop(h), heapq.heappop(h), h[0])\n',
    {
      options: options(
        ['1 3 5', bi('`heappop` каждый раз забирает наименьший элемент, а после двух взятий наименьшим остаётся 5, и он лежит в `h[0]`.', '`heappop` takes the smallest element each time, and after two pops the smallest left is 5, which lies in `h[0]`.')],
        ['5 3 8', bi('Куча выдаёт элементы не в порядке прихода, а начиная с наименьшего.', 'A heap gives elements out not in the order of arrival but starting from the smallest.')],
        ['1 3 8', bi('После взятия 1 и 3 в куче остаются 5 и 8, и в корне лежит меньший из них, 5.', 'After 1 and 3 are taken, 5 and 8 remain in the heap, and the root holds the smaller of them, 5.')],
      ),
      concepts: ['csintro.heap'],
    }),
  mcq('csintro.m11.q5-children', bi('Куча хранится в списке так же, как в модуле heapq. На каких местах лежат дети элемента на месте 3?', 'A heap is stored in a list as in the module heapq. In which places do the children of the element in place 3 lie?'),
    options(
      [bi('7 и 8', '7 and 8'), bi('Дети места k лежат на местах 2k + 1 и 2k + 2: 2 · 3 + 1 = 7 и 2 · 3 + 2 = 8.', 'The children of place k lie in places 2k + 1 and 2k + 2: 2 · 3 + 1 = 7 and 2 · 3 + 2 = 8.')],
      [bi('4 и 5', '4 and 5'), bi('Места 4 и 5 идут в списке сразу за местом 3, но дети элемента лежат дальше, на следующем уровне дерева.', 'Places 4 and 5 come right after place 3 in the list, but the children lie further on, at the next level of the tree.')],
      [bi('6 и 7', '6 and 7'), bi('Места 6 и 7 дают формулы 2k и 2k + 1, которые верны при счёте мест с единицы, а Python считает места с нуля.', 'Places 6 and 7 come from the formulas 2k and 2k + 1, which hold if places are counted from one, while Python counts from zero.')],
    ), { concepts: ['csintro.heap'] }),
  mcq('csintro.m11.q5-why', bi('Почему для очереди с приоритетом берут кучу, а не упорядоченный список?', 'Why is a heap used for a priority queue rather than a sorted list?'),
    options(
      [bi('В куче и вставка, и взятие наименьшего стоят O(log n), а в упорядоченном списке вставка стоит O(n)', 'In a heap both insertion and taking the smallest cost O(log n), while in a sorted list an insertion costs O(n)'), bi('Новый элемент в упорядоченном массиве нужно вставить на место, сдвинув остальные, а куче достаточно поднять его на несколько уровней.', 'A new element of a sorted array has to be inserted into its place by shifting the others, while a heap only needs to raise it a few levels.')],
      [bi('Куча хранит элементы полностью упорядоченными', 'A heap keeps the elements fully sorted'), bi('Нет: куча обещает только, что каждый родитель не больше своих детей. Этого хватает, чтобы наименьший элемент лежал в корне.', 'No: a heap promises only that every parent is no greater than its children. This is enough for the smallest element to be at the root.')],
      [bi('В куче поиск любого элемента стоит O(1)', 'In a heap the lookup of any element costs O(1)'), bi('За O(1) куча выдаёт только наименьший элемент, а чтобы найти произвольный, приходится перебрать все элементы.', 'A heap gives only the smallest element in O(1); finding an arbitrary one means going through them.')],
    ), { concepts: ['csintro.priority-queue', 'csintro.heap'] }),
];

export const L5: Lesson = {
  id: 'csintro.heap',
  block: 'csintro',
  title: bi('Куча и очередь с приоритетом', 'Heaps and priority queues'),
  summary: bi(
    'Срочные заказы склада обслуживают раньше обычных, сколько бы обычные ни ждали. Для этого нужна очередь с приоритетом, а строят её на куче, то есть на дереве, в котором каждый родитель срочнее своих детей. Само дерево хранится в обычном списке Python. На модели «Куча срочных заказов» вы увидите, как новый заказ поднимается, а после взятия самого срочного последний заказ опускается. Потом вы обслужите срочные заказы модулем heapq.',
    'The warehouse serves urgent orders before ordinary ones, however long the ordinary ones have waited. This needs a priority queue, and it is built on a heap, a tree in which every parent is more urgent than its children. The tree itself is kept in an ordinary Python list. On the model “A heap of urgent orders” you will see a new order rise, and after the most urgent one is taken, the last order sink. Then you will serve urgent orders with the module heapq.'),
  introduces: ['csintro.heap', 'csintro.priority-queue'],
  uses: uses('queue', 'abstract-data-type', 'binary-tree', 'tree', 'array', 'list', 'index', 'logarithm', 'big-o', 'tuple', 'for-loop', 'function'),
  tier: 'plus',
  minutes: 30,
  sources: { ru: [R.pyHeapq], en: [R.pyHeapq] },
  sections: [
    text('hook',
      'Лента заказов из урока 11.2 обслуживает всех строго по порядку, но у части заказов срочность выше: доставка в тот же день, лекарства, замена сломанного товара. Каждый заказ получает число от 1 до 9, и чем меньше число, тем раньше заказ нужно собрать. Сборщик, освободившись, должен взять самый срочный из ждущих, а новые заказы продолжают приходить.',
      'The order belt from lesson 11.2 serves everyone strictly in order, but some orders are more urgent: same-day delivery, medicines, a replacement for a broken product. Each order gets a number from 1 to 9, and the smaller the number, the sooner the order has to be picked. A picker who becomes free must take the most urgent of the waiting orders, while new orders keep coming.',
      'hook'),
    text('defs',
      'Абстрактный тип данных, из которого первым забирают элемент с наивысшим приоритетом, а не самый ранний, называют **очередью с приоритетом**. Построить её на упорядоченном массиве можно, но тогда каждая вставка сдвигает элементы и стоит O(n). На неупорядоченном списке вставка дешёвая, зато поиск самого срочного проходит весь список.\n\nПромежуточное решение называют **кучей**: это двоичное дерево, в котором каждый родитель не больше своих детей. Полного порядка куча не обещает, но наименьший элемент всегда лежит в корне. Дерево заполняется по уровням слева направо, без дыр, поэтому его удобно хранить в обычном списке: корень лежит на месте 0, а дети элемента с места k лежат на местах 2k + 1 и 2k + 2. Документация модуля heapq описывает кучу так же: `heap[k] <= heap[2*k+1]` и `heap[k] <= heap[2*k+2]`. Высота такого дерева из n элементов составляет около log₂ n.',
      'An abstract data type from which the element with the highest priority is taken first, rather than the earliest one, is called a **priority queue**. It can be built on a sorted array, but then every insertion shifts elements and costs O(n). On an unsorted list an insertion is cheap, but finding the most urgent element walks the whole list.\n\nThe middle way is a **heap**: a binary tree in which every parent is no greater than its children. A heap does not promise a full order, but the smallest element always lies at the root. The tree fills level by level from left to right, without gaps, so it is convenient to keep in an ordinary list: the root in place 0, and the children of the element in place k in places 2k + 1 and 2k + 2. The documentation of the module heapq describes a heap exactly this way: `heap[k] <= heap[2*k+1]` and `heap[k] <= heap[2*k+2]`. The height of such a tree of n elements is about log₂ n.',
      'explain'),
    text('model-intro',
      'В модели ниже семь заказов приходят в кучу, а потом сборщики трижды берут самый срочный. Над списком нарисовано то же самое в виде дерева. Пройдите все шаги, следя, как заказ поднимается или опускается, а потом включите поломку, при которой заказы не поднимаются и не опускаются.',
      'In the model below seven orders arrive in the heap, and then pickers take the most urgent one three times. Above the list the same thing is drawn as a tree. Go through all the steps, watching an order rise or sink, then turn on the break in which orders neither rise nor sink.',
      'look'),
    { id: 'heap', kind: 'explainer', step: 'look', explainer: 'csintro.heap',
      howto: bi('Кнопка «Шаг вперёд» добавляет следующий заказ или забирает самый срочный, а подпись объясняет, с кем заказ поменялся местами. Вверху куча нарисована деревом, а ниже показана тем же списком, и под каждой клеткой списка стоит её номер. Зелёным выделен корень, а жёлтым выделен заказ, который только что поднялся или опустился. Внизу выписаны взятые заказы и число обменов. Поломка «Не поднимать и не опускать заказы» оставляет каждый заказ там, куда он попал.', 'The “Step forward” button adds the next order or takes the most urgent one, and the caption explains which order it swapped places with. At the top the heap is drawn as a tree, below as the same list, with the number of each cell under it. Green marks the root, and yellow marks the order that has just risen or sunk. At the bottom are the orders taken and the number of swaps. The break “Do not raise or sink the orders” leaves every order where it landed.') },
    text('model-meaning',
      'Новый заказ встаёт в конец списка, то есть на первое свободное место нижнего уровня, и меняется с родителем, пока родитель менее срочный. Чтобы взять самый срочный заказ, его забирают из корня, на его место ставят последний заказ списка, и тот опускается, каждый раз меняясь с более срочным из двух детей. И подъём, и спуск проходят не больше уровней, чем есть в дереве, поэтому обе операции стоят O(log n). Без подъёма и спуска список остаётся списком в порядке прихода, и первым берут заказ, пришедший раньше всех, а не самый срочный.',
      'A new order goes to the end of the list, that is, into the first free place of the bottom level, and swaps with its parent while the parent is less urgent. To take the most urgent order, it is taken from the root, the last order of the list is put in its place, and that one sinks, each time swapping with the more urgent of its two children. Both rising and sinking pass through at most as many levels as the tree has, so both operations cost O(log n). Without them the list stays a list in the order of arrival, and the order that arrived first is taken, not the most urgent one.',
      'explain'),
    text('heapq',
      'Писать подъём и спуск самому не нужно: в Python есть модуль `heapq`, который работает с обычным списком. `heapq.heappush(h, x)` кладёт элемент и поднимает его, `heapq.heappop(h)` забирает наименьший и опускает последний, а `h[0]` показывает наименьший, не забирая его. Если у заказа, кроме срочности, есть номер, в кучу кладут кортеж `(срочность, номер)`: кортежи сравниваются по первому элементу, а при равенстве по второму.',
      'You do not need to write the rising and sinking yourself: Python has the module `heapq`, which works with an ordinary list. `heapq.heappush(h, x)` puts an element in and raises it, `heapq.heappop(h)` takes the smallest and sinks the last one, and `h[0]` shows the smallest without taking it. If an order has a number besides its urgency, the heap gets a tuple `(urgency, number)`: tuples are compared by the first element, and when it is equal, by the second.',
      'explain'),
    text('task-intro',
      'Обслужите срочные заказы кучей. Проверка сравнит ваш ответ с эталоном на случайных последовательностях из прихода заказов и освобождения сборщиков.',
      'Serve the urgent orders with a heap. The check compares your answer with a reference on random sequences of order arrivals and pickers becoming free.',
      'practice'),
    code('urgent', URGENT, { step: 'practice' }),
    quiz('exit', L5_QUIZ.map((q) => q.id)),
  ],
};
