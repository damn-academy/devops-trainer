// Lesson 11.3 «Хеш-таблица» (csintro.hash-table): the lookup by article
// code among a million, the idea of computing the place from the key (hash
// function), the table of slots with chains for collisions, the model
// «Хеш-шкаф» (good / first-letter / constant hash, growth at a load-factor
// threshold as the plus part), why a dict is fast and why a list cannot be a
// key, and the chained hash table task judged by the layer csintro.ds.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { HASH_TABLE } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m11.q3-const', bi('Хеш-функция всегда возвращает 0. Сколько сравнений в худшем случае сделает поиск в такой хеш-таблице из n ключей?', 'A hash function always returns 0. How many comparisons will a lookup in such a hash table of n keys make in the worst case?'),
    options(
      [bi('n', 'n'), bi('Все ключи попадают в ячейку 0 и выстраиваются в одну цепочку, и поиск идёт по ней, как линейный поиск по списку.', 'All keys land in slot 0 and line up in one chain, and the lookup walks along it, as a linear search along a list does.')],
      [bi('Одно', 'One'), bi('Номер ячейки вычисляется за один шаг, но в этой ячейке лежат все n ключей.', 'The slot number is computed in one step, but this slot holds all n keys.')],
      [bi('log₂ n', 'log₂ n'), bi('Цепочка не упорядочена, поэтому делить её пополам, как в двоичном поиске, нельзя.', 'The chain is not sorted, so it cannot be halved as in binary search.')],
    ), { concepts: ['csintro.hash-function', 'csintro.collision'] }),
  predict('csintro.m11.q3-key', bi('Что напечатает программа?', 'What will the program print?'),
    'stock = {}\ntry:\n    stock[["saw", "R7"]] = 3\n    print("ok")\nexcept TypeError:\n    print("TypeError")\nstock[("saw", "R7")] = 3\nprint(len(stock))\n',
    {
      options: options(
        ['TypeError\n1', bi('Список изменяемый, и у него нет хеша, поэтому ключом словаря он быть не может, и Python сообщает об ошибке TypeError. Кортеж неизменяемый, поэтому присваивание с ним выполняется без ошибки.', 'A list is mutable and has no hash, so it cannot be a dictionary key, and Python reports a TypeError. A tuple is immutable, so the assignment with it runs without an error.')],
        ['ok\n2', bi('Список не годится в ключи: если бы его содержимое поменялось, поменялся бы и хеш, и словарь искал бы ключ не в той ячейке.', 'A list will not do as a key: if its contents changed, so would its hash, and the dictionary would look for the key in the wrong slot.')],
        ['ok\n1', bi('Первое присваивание не выполнится: Python не может вычислить хеш списка.', 'The first assignment will not run: Python cannot compute the hash of a list.')],
      ),
      concepts: ['csintro.hash-table'],
    }),
  mcq('csintro.m11.q3-grow', bi('В хеш-таблице с цепочками 1000 ячеек и 50 000 ключей, а хеш-функция раскладывает ключи равномерно. Что сделать, чтобы поиск стал быстрее?', 'A chained hash table has 1000 slots and 50,000 keys, and the hash function spreads the keys evenly. What should be done to make lookups faster?'),
    options(
      [bi('Увеличить число ячеек и заново разложить ключи', 'Increase the number of slots and lay the keys out again'), bi('Сейчас в каждой цепочке около 50 ключей. Если ячеек станет, например, 64 000, цепочки сократятся до одного ключа в среднем.', 'Right now every chain holds about 50 keys. If there are, say, 64,000 slots, the chains shrink to one key on average.')],
      [bi('Взять хеш-функцию по первой букве', 'Take a hash function by the first letter'), bi('Такая функция кладёт ключи в немногие ячейки, и цепочки станут ещё длиннее.', 'Such a function puts the keys into a few slots, and the chains get even longer.')],
      [bi('Ничего: поиск в хеш-таблице всегда стоит один шаг', 'Nothing: a lookup in a hash table always costs one step'), bi('Один шаг стоит вычисление номера ячейки, а потом поиск идёт по цепочке, и длина цепочки зависит от заполнения.', 'Computing the slot number costs one step, and then the lookup walks along the chain, and the length of the chain depends on how full the table is.')],
    ), { concepts: ['csintro.load-factor', 'csintro.hash-table'] }),
];

export const L3: Lesson = {
  id: 'csintro.hash-table',
  block: 'csintro',
  title: bi('Хеш-таблица', 'Hash tables'),
  summary: bi(
    'Найти товар по артикулу среди миллиона можно быстрее двоичного поиска, если по самому артикулу вычислять, где он лежит. Урок объясняет хеш-функцию, хеш-таблицу и коллизии, а модель «Хеш-шкаф» показывает, что бывает с хорошей, плохой и сломанной хеш-функцией и как таблица расширяется, когда ключей становится слишком много. Отсюда видно, почему словарь Python работает быстро и почему список не может быть его ключом. В конце вы напишете свою хеш-таблицу с цепочками.',
    'Finding a product by article code among a million can be faster than binary search if the code itself is used to compute where it lies. The lesson explains the hash function, the hash table and collisions, and the model “The hash cabinet” shows what happens with a good, a poor and a broken hash function and how the table expands when there get to be too many keys. This shows why a Python dictionary is fast and why a list cannot be its key. At the end you write a hash table with chains of your own.'),
  introduces: ['csintro.hash-function', 'csintro.hash-table', 'csintro.collision', 'csintro.load-factor'],
  uses: uses('data-structure', 'array', 'abstract-data-type', 'dictionary', 'key-value', 'list', 'tuple', 'mutability', 'linear-search', 'binary-search', 'big-o', 'average-case', 'worst-case', 'string', 'ascii'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.pyFaqDict, R.pyFaqKeys, R.pyHashable], en: [R.pyFaqDict, R.pyFaqKeys, R.pyHashable] },
  sections: [
    text('hook',
      'Покупатель спрашивает о товаре с артикулом M-4821, а на складе миллион позиций. Линейный поиск из модуля 9 сравнит артикул в среднем с полумиллионом записей. Двоичный поиск справится за двадцать сравнений, но для него каталог нужно держать упорядоченным, а каждый новый товар тогда приходится вставлять в середину массива. Хотелось бы, чтобы по артикулу сразу было понятно, где лежит товар, как по номеру дома понятно, где его искать на улице.',
      'A customer asks about the product with article code M-4821, and the warehouse holds a million items. Linear search from module 9 would compare the code with half a million records on average. Binary search would manage in twenty comparisons, but it needs the catalogue to be kept sorted, and every new product then has to be inserted into the middle of an array. It would be better if the code itself told at once where the product lies, as a house number tells where to look for the house on a street.',
      'hook'),
    text('idea',
      'Для этого артикул превращают в число. Функцию, которая по ключу быстро вычисляет номер ячейки таблицы, называют **хеш-функцией**; главное её свойство в том, что равные ключи всегда дают равные номера. Например, можно пройти по символам артикула, взять их коды из модуля 3 и сложить их по правилу h = h · 31 + код символа, оставляя от суммы только остаток от деления на число ячеек. Сама таблица устроена как массив ячеек, и элемент кладут в ту ячейку, номер которой хеш-функция вычислила по его ключу. Такую структуру называют **хеш-таблицей**. Чтобы найти ключ, его снова пропускают через хеш-функцию и смотрят только в одну ячейку, а остальные даже не открывают.\n\nНо ячеек меньше, чем возможных артикулов, поэтому двум разным ключам может достаться один номер. Такой случай называют **коллизией**. Избежать коллизий нельзя, их можно только обработать. Самый простой способ — хранить в каждой ячейке цепочку, то есть список всех ключей, которые туда попали, и при поиске проходить по этой цепочке.',
      'For this the article code is turned into a number. A function that quickly computes a slot number of a table from a key is called a **hash function**; its main property is that equal keys always give equal numbers. For example, you can go through the characters of the code, take their codes from module 3 and combine them by the rule h = h · 31 + character code, keeping only the remainder of division by the number of slots. The table itself is an array of slots, and an element goes into the slot whose number the hash function computed from its key. Such a structure is called a **hash table**. To find a key, it is put through the hash function again, and only one slot is looked into, while the others are not even opened.\n\nBut there are fewer slots than possible codes, so two different keys may get the same number. This case is called a **collision**. Collisions cannot be avoided, only handled. The simplest way is to keep a chain in every slot, that is, a list of all keys that landed there, and to walk along this chain when looking up.',
      'explain'),
    text('cab-intro',
      'Модель ниже изображает шкаф с пронумерованными ящиками, в который кладут артикулы склада. Положите двадцать артикулов с хорошей хеш-функцией и найдите один из них. Затем, не очищая шкаф, переключите хеш-функцию на первую букву, а потом на сломанную, которая всегда называет ящик 0, и сравните длину цепочек и число сравнений при поиске. В конце включите расширение шкафа и положите ещё полсотни артикулов.',
      'The model below is a cabinet of numbered drawers into which the warehouse’s article codes are put. Put in twenty codes with the good hash function and look one of them up. Then, without emptying the cabinet, switch the hash function to the first letter, and then to the broken one, which always names drawer 0, and compare the lengths of the chains and the comparisons per lookup. Finally turn on the expansion of the cabinet and put in another fifty codes.',
      'try'),
    { id: 'hashcab', kind: 'widget', step: 'try', widget: 'csintro.hashcab', props: {} },
    howto('hashcab-howto',
      'Списки над шкафом выбирают число ящиков и хеш-функцию, а флажок включает расширение шкафа; при любой перемене шкаф заново раскладывает уже положенные артикулы, чтобы сразу было видно действие ручки. «Положить следующий артикул» и «Положить ещё 10» берут артикулы из списка склада по порядку. В поле поиска можно вписать любой артикул и нажать «Найти» или клавишу Enter: ящик, который назвала хеш-функция, обводится рамкой, артикулы, с которыми сравнивал поиск, выделяются жёлтым, а найденный артикул выделяется зелёным. Над шкафом выписаны число артикулов и ящиков, заполнение, самая длинная цепочка и среднее число сравнений при поиске.',
      'The lists above the cabinet choose the number of drawers and the hash function, and the checkbox turns on the expansion of the cabinet; on any change the cabinet lays out the codes already put in once again, so that the effect of the knob is seen at once. Put the next code in and Put 10 more in take codes from the warehouse’s list in order. Any code can be typed into the lookup field, then press Look up or the Enter key: the drawer the hash function named gets a frame, the codes the lookup compared with turn yellow, and the code found turns green. Above the cabinet are the number of codes and drawers, the fullness, the longest chain and the average comparisons per lookup.'),
    text('cab-meaning',
      'С хорошей хеш-функцией артикулы расходятся по всем ящикам, цепочки короткие, и поиск сравнивает искомый артикул с одним-двумя соседями по ящику. Функция по первой букве плоха: у артикулов склада всего четыре первые буквы, поэтому при восьми и шестнадцати ящиках заняты только четыре, а цепочки в них длинные. Сломанная функция складывает всё в ящик 0, и хеш-таблица превращается в один список, по которому поиск идёт линейно, за O(n). Значит, скорость хеш-таблицы держится на хеш-функции, которая разбрасывает ключи равномерно.\n\nДлина цепочек зависит ещё и от того, сколько ключей приходится на один ящик. Отношение числа ключей к числу ячеек называют **коэффициентом заполнения**. Если он растёт, цепочки удлиняются даже при хорошей хеш-функции, поэтому таблицу расширяют, когда коэффициент превышает порог: в модели шкаф удваивается, как только артикулов становится больше, чем ящиков. При расширении каждый ключ приходится заново пропустить через хеш-функцию, ведь номер ячейки равен остатку от деления на число ячеек, и при новом числе ячеек он получается другим. Расширение стоит O(n), но случается всё реже, потому что каждый раз ячеек становится вдвое больше, и в среднем на одну вставку приходится постоянное число шагов. В итоге при хорошей хеш-функции и ограниченном заполнении поиск, вставка и удаление в среднем стоят O(1), а в худшем случае, когда все ключи столкнулись, O(n).',
      'With the good hash function the codes spread over all drawers, the chains are short, and a lookup compares the code with one or two neighbours in the drawer. The function by the first letter is poor: the warehouse’s codes have only four first letters, so with eight and sixteen drawers only four are taken, and the chains in them are long. The broken function puts everything into drawer 0, and the hash table turns into one list along which the lookup goes linearly, in O(n). So the speed of a hash table rests on a hash function that scatters the keys evenly.\n\nThe length of the chains also depends on how many keys fall to one drawer. The ratio of the number of keys to the number of slots is called the **load factor**. As it grows, the chains get longer even with a good hash function, so the table is expanded when the load factor exceeds a threshold: in the model the cabinet doubles as soon as there are more codes than drawers. On expansion every key has to go through the hash function again, because the number is a remainder of division by the number of slots, and with the new number it is different. An expansion costs O(n), but it happens more and more rarely, because each time the slots double, and on average an insertion costs a constant number of steps. As a result, with a good hash function and a bounded load factor, lookup, insertion and deletion cost O(1) on average, and O(n) in the worst case, when all the keys have collided.',
      'explain'),
    text('dict',
      'Словарь Python из модуля 8 устроен как хеш-таблица. В разделе вопросов об устройстве языка документация Python говорит, что словари CPython устроены как хеш-таблицы, которые меняют размер, и что словарь вычисляет для каждого ключа хеш встроенной функцией `hash()`, а по хешу — место во внутреннем массиве. Этим объясняются и скорость проверки `key in d`, и ограничение на ключи. Ключом может быть только объект, хеш которого не меняется за время его жизни: документация называет такие объекты hashable. Список изменяемый: если бы список-ключ поменялся после вставки, его хеш стал бы другим, и словарь искал бы его не в той ячейке. Поэтому Python не вычисляет хеш списка и сообщает об ошибке TypeError, а кортеж из неизменяемых значений ключом быть может.',
      'The Python dictionary from module 8 is a hash table. In the section of questions about the design of the language, the Python documentation says that CPython dictionaries are implemented as resizable hash tables, and that a dictionary computes a hash for each key with the built-in function `hash()`, and from the hash a location in an internal array. Hence both the speed of `key in d` and the restriction on keys. A key can only be an object whose hash never changes during its lifetime: the documentation calls such objects hashable. A list is mutable: if a list used as a key changed after insertion, its hash would become different, and the dictionary would look for it in the wrong slot. So Python does not compute the hash of a list and reports a TypeError, while a tuple of immutable values can be a key.',
      'explain'),
    text('task-intro',
      'Теперь постройте хеш-таблицу сами, без словарей. Хеш-функция уже написана, а вам нужно разобраться с цепочками. Проверка создаст таблицу из восьми ячеек и выполнит на ней шестьдесят случайных последовательностей вставок и поисков, сравнивая каждый ответ со словарём Python.',
      'Now build a hash table yourself, without dictionaries. The hash function is already written, and your job is the chains. The check creates a table of eight slots and runs sixty random sequences of insertions and lookups on it, comparing every answer with a Python dictionary.',
      'practice'),
    code('hash-table', HASH_TABLE, { step: 'practice' }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
