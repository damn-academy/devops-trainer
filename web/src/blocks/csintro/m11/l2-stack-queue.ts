// Lesson 11.2 «Стек и очередь» (csintro.stack-queue): the two abstract data
// types the warehouse needs most, the model «Стопка и лента» with the call
// stack of module 6 as a special case, why a list is a good stack but a poor
// queue (pop(0) shifts everything) and `collections.deque`, the bracket check
// with a stack and the order queue with a deque.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { BALANCED, SERVE } from './tasks';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m11.q2-stack', bi('Что напечатает программа?', 'What will the program print?'),
    'pile = []\nfor x in ["a", "b", "c"]:\n    pile.append(x)\nprint(pile.pop(), end=" ")\npile.append("d")\nprint(pile.pop(), pile.pop())\n',
    {
      options: options(
        ['c d b', bi('Первым снимается последний положенный элемент, `c`. Потом на верх ложится `d`, и его снимают раньше, чем `b`, который лежит под ним.', 'The element put in last, `c`, is taken first. Then `d` goes on top, and it is taken before `b`, which lies beneath it.')],
        ['a b c', bi('Так брали бы из очереди. `pop()` без аргумента снимает элемент с конца списка, то есть с верха стопки.', 'This is how a queue would give them out. `pop()` without an argument takes the element from the end of the list, that is, from the top of the pile.')],
        ['c b a', bi('Между снятиями в стопку положили `d`, и он оказался сверху.', 'Between the pops `d` was put into the pile, and it ended up on top.')],
      ),
      concepts: ['csintro.stack'],
    }),
  mcq('csintro.m11.q2-which', bi('Принтер склада печатает накладные в том порядке, в каком их отправили. Какой абстрактный тип данных нужен для ожидающих накладных?', 'The warehouse printer prints waybills in the order they were sent. Which abstract data type is needed for the waiting waybills?'),
    options(
      [bi('Очередь', 'A queue'), bi('Первой печатается накладная, отправленная раньше всех: первым пришёл — первым ушёл.', 'The waybill sent earliest is printed first: first in, first out.')],
      [bi('Стек', 'A stack'), bi('Стек выдал бы первой самую свежую накладную, и старые ждали бы, пока приходят новые.', 'A stack would give out the freshest waybill first, and the old ones would wait while new ones keep coming.')],
      [bi('Связный список', 'A linked list'), bi('Связный список — структура данных, на которой можно построить очередь, но сам он ничего не обещает о порядке выдачи.', 'A linked list is a data structure on which a queue can be built, but by itself it promises nothing about the order of giving out.')],
    ), { concepts: ['csintro.queue', 'csintro.abstract-data-type'] }),
  mcq('csintro.m11.q2-pop0', bi('Почему для длинной очереди берут `collections.deque`, а не список с `pop(0)`?', 'Why is `collections.deque` used for a long queue instead of a list with `pop(0)`?'),
    options(
      [bi('`pop(0)` сдвигает все оставшиеся элементы списка, а `popleft` у deque стоит O(1)', '`pop(0)` shifts all remaining elements of the list, while `popleft` of a deque costs O(1)'), bi('Список устроен как массив, поэтому взятие из начала освобождает место 0 и сдвигает все остальные элементы. Документация оценивает такую операцию в O(n).', 'A list is an array, and taking from the front frees place 0 by shifting everything else. The documentation names the cost O(n) for this.')],
      [bi('Список не позволяет брать элементы из начала', 'A list cannot take elements from the front'), bi('Позволяет: вызов `pop(0)` работает, но на длинных списках он медленный.', 'It can: `pop(0)` works, but it is slow on long lists.')],
      [bi('deque хранит элементы по порядку, а список нет', 'A deque keeps elements in order and a list does not'), bi('Список тоже хранит элементы по порядку, а различаются эти структуры стоимостью операций с началом.', 'A list keeps the order too; the two structures differ in the cost of operations at the front.')],
    ), { concepts: ['csintro.queue', 'csintro.array'] }),
];

export const L2: Lesson = {
  id: 'csintro.stack-queue',
  block: 'csintro',
  title: bi('Стек и очередь', 'Stacks and queues'),
  summary: bi(
    'Стопке возвратов и очереди заказов нужны всего две операции: положить и взять. Разница лишь в том, какой элемент берут, и она делает из них два разных абстрактных типа данных: стек и очередь. На модели «Стопка и лента» вы увидите обе структуры рядом, сломаете очередь и узнаете в стеке тот самый стек вызовов из модуля 6. Потом вы проверите скобки стеком и обслужите заказы очередью из модуля collections.',
    'The returns pile and the order queue need only two operations: put in and take out. The only difference is which element is taken, and it makes them two different abstract data types: the stack and the queue. On the model “The pile and the belt” you will see both structures side by side, break the queue and recognise in the stack the very call stack of module 6. Then you will check brackets with a stack and serve orders with a queue from the module collections.'),
  introduces: ['csintro.stack', 'csintro.queue'],
  uses: uses('abstract-data-type', 'data-structure', 'array', 'linked-list', 'call-stack', 'stack-frame', 'recursion', 'list', 'string', 'for-loop', 'function', 'big-o'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.pyDeque], en: [R.pyDeque] },
  sections: [
    text('hook',
      'У стойки возвратов вещи кладут друг на друга, и работник снимает верхнюю, то есть принесённую последней. На ленте заказов всё наоборот: новый заказ встаёт в хвост, а сборщик берёт тот, что ждёт дольше всех. Операций в обоих случаях две, «положить» и «взять», а поведение разное, и путать его нельзя: если обслуживать заказы как стопку, ранний покупатель может не дождаться посылки никогда.',
      'At the returns desk items are put one on top of another, and the worker takes the top one, that is, the one brought last. On the order belt it is the other way round: a new order joins the back, and a picker takes the one that has waited longest. There are two operations in both cases, put in and take out, but the behaviour differs, and it must not be confused: if orders are served like a pile, an early customer may never get the parcel.',
      'hook'),
    text('defs',
      'Абстрактный тип данных, в котором последним положенный элемент забирают первым, называют **стеком**. Его операции обычно называют push, положить на верх, и pop, снять с верха. Абстрактный тип, в котором элементы забирают в том порядке, в каком их добавили, называют **очередью**: первым пришёл — первым ушёл. Её операции добавляют элемент в конец и забирают из начала. Оба типа ничего не обещают о середине: стек не даёт взять вещь из-под низу, а очередь не даёт пропустить заказ вперёд.',
      'An abstract data type in which the element put in last is taken out first is called a **stack**. Its operations are usually called push, put on top, and pop, take off the top. An abstract data type in which elements are taken out in the order they were added is called a **queue**: first in, first out. Its operations add an element at the back and take one from the front. Neither type promises anything about the middle: a stack does not let you take an item from the bottom, and a queue does not let an order jump ahead.',
      'explain'),
    text('model-intro',
      'В модели ниже одна кнопка кладёт вещь сразу в обе структуры, а другая забирает по вещи из каждой. Положите четыре вещи и заберите три, сравнивая, что взяли из стопки и что с ленты. Затем включите поломку ленты и снова положите и заберите несколько вещей. В конце переключите стопку на вызовы функции fact и пройдите вычисление fact(4).',
      'In the model below one button puts an item into both structures at once, and the other takes one item from each. Put in four items and take out three, comparing what was taken from the pile and what from the belt. Then turn on the break of the belt and again put in and take out a few items. Finally switch the pile to calls of the function fact and go through the computation of fact(4).',
      'try'),
    { id: 'stackbelt', kind: 'widget', step: 'try', widget: 'csintro.stackbelt', props: {} },
    howto('stackbelt-howto',
      '«Пришла вещь» кладёт новую вещь на верх стопки и в конец ленты, «Работник берёт вещь» забирает по одной вещи из каждой структуры, а «Начать заново» очищает обе. Жёлтым выделено место, откуда возьмут следующую вещь, а зелёным выделена вещь, пришедшая последней. Под каждой структурой выписаны взятые вещи по порядку. Флажок «Сломать ленту» заставляет ленту брать заказ с конца. Список «Что лежит в стопке» переключает стопку на вызовы рекурсивной функции fact из модуля 7: кнопки тогда вызывают fact и возвращают результат.',
      'An item arrives puts a new item on top of the pile and at the back of the belt, A worker takes an item takes one item from each structure, and Start again empties both. Yellow marks the place the next item will be taken from, and green marks the item that arrived last. Under each structure the items taken are listed in order. The Break the belt checkbox makes the belt take an order from the back. The list What the pile holds switches the pile to calls of the recursive function fact from module 7: the buttons then call fact and return the result.'),
    text('model-meaning',
      'Исправная лента отдаёт вещи в том порядке, в каком они пришли, а стопка отдаёт их в обратном порядке. Сломанная лента ведёт себя как стопка, и самый ранний заказ остаётся лежать в начале, пока приходят новые: очередь, которую обслуживают с конца, перестаёт быть очередью. В режиме вызовов видно, что стек вызовов из модуля 6 — это стек в смысле этого урока: каждый новый вызов ложится на верх, а возвращаются вызовы в обратном порядке, начиная с последнего.',
      'The working belt gives items out in the order they came, and the pile in the reverse order. The broken belt behaves like a pile, and the earliest order stays at the front while new ones keep coming: a queue served from the back stops being a queue. The call mode shows that the call stack of module 6 is a stack in the sense of this lesson: each new call goes on top, and the calls return in reverse order, starting from the last.',
      'explain'),
    text('in-python',
      'В Python стек удобно держать в обычном списке: `append` кладёт на верх, `pop()` снимает с верха, и обе операции работают с концом массива, поэтому стоят O(1). Очередь на списке получается медленной. Брать из начала можно вызовом `pop(0)`, но список устроен как массив, и после такого вызова все остальные элементы сдвигаются на одно место, как дома на улице из урока 11.1. Для очереди в модуле `collections` есть `deque`: документация Python обещает, что добавление и взятие с любого конца стоят примерно O(1), а о списке пишет без оговорок, что `pop(0)` и `insert(0, v)` стоят O(n). Поэтому очередь пишут так: `from collections import deque`, затем `line = deque()`, `line.append(x)` ставит в конец, а `line.popleft()` забирает из начала.',
      'In Python a stack is easy to keep in an ordinary list: `append` puts on top, `pop()` takes off the top, and both operations work with the end of the array, so they cost O(1). A queue built on a list is slow. Taking from the front is possible with `pop(0)`, but a list is an array, and after that all the other elements shift by one place, like the houses on the street of lesson 11.1. For a queue the module `collections` has `deque`: the Python documentation promises that adding and taking at either end cost about O(1), and says plainly about lists that `pop(0)` and `insert(0, v)` cost O(n). So a queue is written like this: `from collections import deque`, then `line = deque()`, `line.append(x)` puts at the back, and `line.popleft()` takes from the front.',
      'explain'),
    text('brackets-intro',
      'Первое задание показывает, где стек нужен сам по себе. Скобки в формуле закрываются в обратном порядке: открытая последней закрывается первой. Это и есть поведение стека, поэтому проверка скобок пишется короткой: открывающие скобки кладутся в стек, а каждая закрывающая должна совпасть по виду с верхней.',
      'The first task shows where a stack is needed in its own right. The brackets of a formula close in reverse order: the one opened last is closed first. This is exactly the behaviour of a stack, so a bracket check is short to write: opening brackets go onto the stack, and each closing one must match the top one in kind.',
      'practice'),
    code('balanced', BALANCED, { step: 'practice' }),
    text('serve-intro',
      'Второе задание построено на очереди заказов. Проверка сравнит ваш ответ с эталоном на случайных последовательностях событий, в том числе таких, где сборщик освобождается раньше, чем приходит заказ.',
      'The second task is built on the order queue. The check compares your answer with a reference on random sequences of events, including those in which a picker becomes free before any order arrives.',
      'practice'),
    code('serve', SERVE, { step: 'practice' }),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
