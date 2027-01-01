// Lesson 11.1 «Абстрактные типы и структуры данных» (csintro.adt): the
// warehouse of the module (a returns pile, an order queue, a lookup by
// article code among a million), the difference between what a data type
// promises (operations) and how it is laid out (a data structure), the array
// and the linked list on the model «Память как улица», the Python list as an
// array, and the linked-list insertion task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { INSERT_AT } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m11.q1-adt', bi('Что из этого описывает абстрактный тип данных, а не структуру данных?', 'Which of these describes an abstract data type rather than a data structure?'),
    options(
      [bi('«Можно положить элемент и взять тот, что положили последним»', '“You can put an element in and take out the one put in last”'), bi('Такая фраза обещает операции и описывает их поведение, но ничего не говорит о том, как элементы лежат в памяти.', 'This is a promise about operations and their behaviour, and it says nothing about how the elements lie in memory.')],
      [bi('«Элементы лежат в памяти подряд, начиная с адреса 100»', '“The elements lie in memory one after another, starting at address 100”'), bi('Такая фраза описывает расположение элементов в памяти, то есть структуру данных.', 'This describes the layout in memory, that is, a data structure.')],
      [bi('«Каждый узел хранит ссылку на следующий»', '“Each node holds a reference to the next one”'), bi('Такая фраза тоже описывает расположение в памяти: так устроен связный список.', 'This is a layout too: this is how a linked list is arranged.')],
    ), { concepts: ['csintro.abstract-data-type', 'csintro.data-structure'] }),
  mcq('csintro.m11.q1-insert', bi('В массиве 1000 элементов. Сколько элементов сдвинется при вставке нового на место 0?', 'An array holds 1000 elements. How many elements shift when a new one is inserted into place 0?'),
    options(
      [bi('Все 1000', 'All 1000'), bi('Элементы массива стоят вплотную, поэтому каждый из них переезжает на одно место вправо.', 'The elements of an array stand side by side, so each of them moves one place to the right.')],
      [bi('Ни одного', 'None'), bi('Так было бы в связном списке, где при вставке меняется одна ссылка.', 'That would be the case in a linked list: there one reference changes.')],
      [bi('Один', 'One'), bi('Освободить место 0 можно, только сдвинув всё, что стоит после него.', 'Place 0 can be freed only by shifting everything after it.')],
    ), { concepts: ['csintro.array'] }),
  predict('csintro.m11.q1-chain', bi('Узлы связного списка — словари. Что напечатает программа?', 'The nodes of a linked list are dictionaries. What will the program print?'),
    'c = {"value": 3, "next": None}\nb = {"value": 2, "next": c}\na = {"value": 1, "next": b}\na["next"] = c\nnode = a\nwhile node is not None:\n    print(node["value"], end=" ")\n    node = node["next"]\nprint()\n',
    {
      options: options(
        ['1 3', bi('Ссылка в узле `a` теперь ведёт сразу к `c`, поэтому узел `b` выпал из цепочки, хотя сам словарь никуда не делся.', 'The reference in node `a` now leads straight to `c`, so node `b` has dropped out of the chain, although the dictionary itself has not gone anywhere.')],
        ['1 2 3', bi('Так было бы до присваивания `a["next"] = c`, которое направило ссылку в обход узла `b`.', 'That would be so before the assignment `a["next"] = c`, which redirected the reference around `b`.')],
        ['1 3 2', bi('Обход идёт только по ссылкам `"next"`, и к узлу `b` ни одна из них больше не ведёт.', 'The walk follows only the `"next"` references, and none of them leads to node `b` any more.')],
      ),
      concepts: ['csintro.linked-list'],
    }),
];

export const L1: Lesson = {
  id: 'csintro.adt',
  block: 'csintro',
  title: bi('Абстрактные типы и структуры данных', 'Abstract data types and data structures'),
  summary: bi(
    'На складе этого модуля есть стопка возвратов, очередь заказов и поиск товара по артикулу среди миллиона. Урок отделяет то, что обещает тип данных, от того, как данные разложены в памяти, и сравнивает два способа разложить ряд элементов: массив и связный список. На модели «Память как улица» вы вставите товар в середину обоих и посчитаете, сколько работы это стоит, а потом напишете вставку в связный список.',
    'The warehouse of this module has a returns pile, an order queue and a lookup of a product by article code among a million. The lesson separates what a data type promises from how the data is laid out in memory and compares two ways to lay out a row of elements: the array and the linked list. On the model “Memory as a street” you insert a product into the middle of both and count how much work it costs, and then you write an insertion into a linked list.'),
  introduces: ['csintro.data-structure', 'csintro.abstract-data-type', 'csintro.array', 'csintro.linked-list'],
  uses: uses('list', 'index', 'dictionary', 'reference', 'heap-object', 'big-o', 'step-count', 'while-loop', 'function'),
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pyFaqLists], en: [R.pyFaqLists] },
  sections: [
    text('hook',
      'В этом модуле вы работаете на складе интернет-магазина. У стойки возвратов вещи складывают одну на другую, и работник берёт верхнюю. Заказы со всего города встают в очередь, и сборщики берут их в порядке поступления. А когда покупатель спрашивает о товаре, его нужно найти по артикулу среди миллиона позиций, причём сразу, а не через минуту. Во всех трёх случаях программа хранит много значений, но делает с ними разные вещи, и от того, как значения разложены в памяти, зависит, сколько шагов займёт каждая операция. В модуле 9 вы научились считать шаги, а в модуле 10 видели, как сильно они зависят от способа. Теперь вы увидите, как они зависят от того, где и как лежат данные.',
      'In this module you work at the warehouse of an online shop. At the returns desk items are put one on top of another, and a worker takes the top one. Orders from all over the city join a queue, and pickers take them in the order they arrived. And when a customer asks about a product, it has to be found by article code among a million items, at once rather than in a minute. In all three cases the program keeps many values but does different things with them, and how many steps each operation takes depends on how the values are laid out in memory. In module 9 you learned to count steps, and in module 10 you saw how strongly they depend on the method. Now you will see how they depend on where and how the data lies.',
      'hook'),
    text('adt',
      'Начнём с двух слов, которые легко спутать. Работнику у стойки возвратов не важно, как устроена стопка: ему нужно лишь положить вещь и взять ту, что положили последней. Описание данных через операции с ними и через то, как эти операции себя ведут, называют **абстрактным типом данных**. Оно ничего не говорит о памяти: стопку можно сложить из коробок, записать в тетрадь или хранить в списке Python, и обещание «последнюю положенную вещь берут первой» от этого не изменится.\n\nА способ разложить данные в памяти так, чтобы нужные операции выполнялись быстро, называют **структурой данных**. Один абстрактный тип можно построить на разных структурах, и операции на них будут стоить разное число шагов. Поэтому разговор о любой коллекции значений идёт в два этапа: сначала решают, какие операции нужны, а потом выбирают структуру, на которой эти операции дешевле всего.',
      'Let us start with two terms that are easy to confuse. The worker at the returns desk does not care how the pile is made: all they need is to put an item down and to take the one put down last. A description of data through its operations and through how these operations behave is called an **abstract data type**. It says nothing about memory: the pile can be made of boxes, written down in a notebook or kept in a Python list, and the promise “the item put down last is taken first” will not change.\n\nThe way to lay out data in memory so that the needed operations run fast is called a **data structure**. One abstract data type can be built on different data structures, and the operations on them will cost different numbers of steps. So any discussion of a collection of values has two stages: first decide which operations are needed, then choose the structure on which these operations are cheapest.',
      'explain'),
    text('two-ways',
      'Самый простой способ хранить ряд значений — положить их в памяти подряд, одно за другим. Так устроен **массив**. У каждой ячейки памяти есть адрес, номер, и если первый элемент лежит по адресу 100, то элемент номер k лежит по адресу 100 + k. Поэтому массив находит любой элемент по номеру за один шаг, не перебирая предыдущие. Цена этого порядка проявляется при вставке: чтобы поставить новый элемент в середину, все элементы после него нужно сдвинуть на одно место.\n\nДругой способ называется **связным списком**. Его элементы, которые называют узлами, лежат в памяти где придётся, а каждый узел хранит, кроме значения, ссылку на следующий узел. Вставка в середину меняет одну-две ссылки и никого не сдвигает. Зато вычислить адрес k-го узла нельзя: до него приходится идти от начала по ссылкам, k шагов.',
      'The simplest way to keep a row of values is to put them in memory one after another. This is how an **array** is arranged. Every memory cell has an address, a number, and if the first element lies at address 100, then element number k lies at address 100 + k. So an array finds any element by its number in one step, without going through the earlier ones. The price of this order shows when inserting: to put a new element in the middle, all elements after it have to shift by one place.\n\nThe other way is a **linked list**. Its elements, called nodes, lie in memory wherever there is room, and each node holds, besides its value, a reference to the next node. An insertion in the middle changes one or two references and shifts nothing. On the other hand, the address of the k-th node cannot be computed: you have to walk to it from the start along the references, k steps.',
      'explain'),
    text('street-intro',
      'Модель ниже рисует память двумя улицами с пронумерованными участками. На верхней улице товары лежат в домах подряд, как в массиве, на нижней разбросаны, и в каждом доме записка с адресом следующего, как в связном списке. Вставьте товар X на место 3 и пройдите вставку по шагам, следя за счётчиками внизу, а потом выберите вставку в начало и перед последним.',
      'The model below draws memory as two streets of numbered lots. On the upper street the products lie in houses one after another, as in an array; on the lower street they are scattered, and each house holds a note with the address of the next, as in a linked list. Insert product X into place 3 and go through the insertion step by step, watching the counters at the bottom, then choose an insertion at the start and before the last element.',
      'look'),
    { id: 'street', kind: 'explainer', step: 'look', explainer: 'csintro.street',
      howto: bi('Ручка «На какое место вставить новый товар» выбирает место 0, 3 или 7. Кнопка «Шаг вперёд» выполняет один шаг вставки, а подпись над моделью объясняет, что изменилось. Жёлтым выделен дом, с которым работают сейчас, а зелёным выделен новый товар X. Под каждым домом списка написан адрес следующего дома, а дуга ведёт к нему; щелчок по улице или по счётчикам открывает карточку с объяснением.', 'The knob “Which place to insert the new product into” picks place 0, 3 or 7. The “Step forward” button performs one step of the insertion, and the caption above the model explains what changed. Yellow marks the house being worked on now, and green marks the new product X. Under each house of the list the address of the next house is written, and an arc leads to it; a click on a street or on the counters opens a card with an explanation.') },
    text('street-meaning',
      'Вставка на место 3 из восьми заставила массив перевезти пять товаров, а связный список прошёл три дома и переписал две записки. При вставке в начало массив перевозит все восемь товаров, а список меняет одну записку. При вставке перед последним массиву почти нечего сдвигать, а списку приходится пройти почти всю улицу. В общем виде вставка на место k в массив из n элементов стоит n − k переездов, то есть O(n) в худшем случае, а в связном списке, если узел перед местом вставки уже найден, она стоит O(1). Чтение элемента по номеру обходится наоборот: O(1) у массива и O(k) у списка.\n\nМодель упрощает одну вещь: на настоящей машине соседние ячейки памяти читаются быстрее, чем разбросанные, поэтому проход по массиву выгоднее прохода по связному списку даже при равном числе шагов. Почему так происходит, вы узнаете в модуле 17.',
      'The insertion into place 3 of eight made the array move five products, while the linked list visited three houses and rewrote two notes. When inserting at the start, the array moves all eight products, and the list changes one note. When inserting before the last element, the array has almost nothing to shift, while the list has to walk almost the whole street. In general an insertion into place k of an array of n elements costs n − k moves, that is, O(n) in the worst case, while in a linked list, if the node before the place of insertion has already been found, it costs O(1). Reading an element by its number is the other way round: O(1) for the array and O(k) for the list.\n\nThe model simplifies one thing: on a real machine neighbouring memory cells are read faster than scattered ones, so a walk along an array is cheaper than a walk along a linked list even with an equal number of steps. Why this happens you will learn in module 17.',
      'explain'),
    text('python-list',
      'Список Python, которым вы пользуетесь с модуля 8, устроен как массив. Документация Python объясняет, что в CPython список хранит подряд ссылки на объекты, поэтому `xs[i]` стоит одинаково при любом `i` и любой длине списка, а `xs.insert(0, x)` сдвигает все ссылки. Когда в списке кончается место, Python заводит массив побольше с запасом, поэтому `append` в среднем остаётся дешёвым. Готового связного списка в Python нет, но построить его легко: узел — это словарь со значением и ссылкой на следующий узел, а ссылки из модуля 8 и есть те самые записки с адресами.',
      'The Python list you have used since module 8 is an array. The Python documentation explains that in CPython a list keeps references to objects one after another, so `xs[i]` costs the same for any `i` and any length of the list, while `xs.insert(0, x)` shifts every reference. When a list runs out of room, Python sets up a larger array with some spare space, so `append` stays cheap on average. Python has no ready-made linked list, but it is easy to build: a node is a dictionary with a value and a reference to the next node, and the references from module 8 are exactly those notes with addresses.',
      'explain'),
    text('task-intro',
      'Напишите вставку в связный список. Проверка прогонит функцию на случайных цепочках длиной от нуля до семи узлов и сравнит результат с эталоном, вставляя и в начало, и в конец.',
      'Write an insertion into a linked list. The check runs the function on random chains from zero to seven nodes long and compares the result with a reference, inserting both at the start and at the end.',
      'practice'),
    code('insert-at', INSERT_AT, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
