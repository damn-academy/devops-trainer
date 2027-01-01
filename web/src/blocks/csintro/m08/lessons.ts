// Lessons 8.1–8.5, the stock lab and the final lesson of module 8 «Данные:
// строки, списки, словари и ссылки» (plan: foundations/intro/
// COURSE-PLAN.ru.md, module 8).

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { S, both } from '../sources';
import { code, editorProps, more, quiz, text } from '../shared';
import { DICT_PREDICT, EQ_IS, FINAL_ALIAS, FINAL_DICT_MCQ, FINAL_NESTED_STR, INDEX_PREDICT, KEY_BUG, LIST_PREDICT, MEM_A, MUT_MCQ, NESTED_PREDICT, SHARE_PREDICT, SLICE_MCQ } from './quiz';
import { R } from './refs';
import { CAP, CODE_PARTS, COUNT_DIGITS, DEEP_RUN, DICT_RUN, FILE_READ, FORECAST, LAB, LIST_RUN, LOW, MIRROR, PRICE, SET_RUN, SHARE_RUN, SHIP_FILE, STR_RUN, TOTAL_QTY, WORD_COUNTS } from './tasks';

const inQuiz = (id: string, items: string[], step: Section['step'] = 'look'): Section => ({ id, kind: 'quiz', step, items });

// ── 8.1 ──

const strings: Lesson = {
  id: 'csintro.strings',
  block: 'csintro',
  title: bi('Строки и индексы', 'Strings and indices'),
  summary: bi(
    'Строка — последовательность символов, и к каждому из них можно обратиться по номеру. Урок показывает линейку индексов, срезы и отрицательные номера и разбирает код товара на части.',
    'A string is a sequence of characters, and each of them can be reached by its number. The lesson shows the index ruler, slices and negative numbers, and takes an item code apart.',
  ),
  introduces: ['csintro.string', 'csintro.index', 'csintro.slice'],
  uses: ['csintro.value', 'csintro.type', 'csintro.for-loop', 'csintro.function', 'csintro.error-message'],
  tier: 'core',
  minutes: 30,
  sources: both(R.pyStrings, R.pySequence, R.composingSequences),
  sections: [
    text(
      'situation',
      'Склад в Брегенце-на-Лете хранит остатки товаров в программе. Вчера стажёр скопировал список остатков, чтобы посчитать прогноз на завтра, и прогноз вышел верным. Но вместе с копией изменился и исходный список, и утром склад отгрузил клиенту товар, которого на полках уже не было. Чтобы понять, как такое случилось, нужно знать, где программа хранит данные и что на самом деле делает присваивание. Этому посвящён модуль 8.\n\nНачнём с простого: с кодов товаров. Каждый код — строка вида `"BRG-0042-K"`, в которой три буквы называют категорию, четыре цифры задают номер, а последняя буква указывает полку. Программе склада нужно уметь доставать каждую из этих частей.',
      'The warehouse in Bregenz-on-Lethe keeps its stock in a program. Yesterday a trainee copied the list of stock to compute a forecast for tomorrow, and the forecast came out right. But the original list changed together with the copy, and in the morning the warehouse shipped a customer an item that was no longer on the shelves. To understand how this happened, you need to know where a program keeps data and what an assignment really does. Module 8 is about this.\n\nLet us start with something simple: item codes. Each code is a string like `"BRG-0042-K"`, in which three letters name the category, four digits the number, and the last letter the shelf. The warehouse program has to be able to take out each of these parts.',
      'hook',
    ),
    text(
      'string',
      'С текстом в кавычках вы работаете с первого модуля. Такое значение называется **строкой**, а её тип в Python — `str`. Строка — это последовательность символов, и функция `len(s)` возвращает, сколько их: в `"BRG-0042-K"` десять символов, считая дефисы. Символы в строке пронумерованы, и номер символа называется **индексом**. Нумерация начинается с нуля, поэтому первый символ — `s[0]`, а последний — `s[9]`, то есть `s[len(s) - 1]`.\n\nУдобнее всего представлять индексы как метки на линейке, которые стоят не на символах, а между ними: метка 0 стоит перед первым символом, а метка 10 — после последнего. Тогда `s[a]` означает символ справа от метки a. Отрицательные метки отсчитываются от конца строки: `s[-1]` даёт последний символ, а `s[-2]` — предпоследний.',
      'You have worked with text in quotes since the first module. Such a value is called a **string**, and its type in Python is `str`. A string is a sequence of characters, and the function `len(s)` returns how many there are: `"BRG-0042-K"` has ten characters, counting the hyphens. The characters in a string are numbered, and the number of a character is called its **index**. Numbering starts at zero, so the first character is `s[0]` and the last is `s[9]`, that is, `s[len(s) - 1]`.\n\nIt helps to picture indices as marks on a ruler that stand not on the characters but between them: mark 0 is before the first character, mark 10 after the last. Then `s[a]` is the character right of mark a. Negative marks count from the end: `s[-1]` is the last character, `s[-2]` the one before it.',
    ),
    text(
      'ruler-intro',
      'На схеме ниже код `"BRG-0042"` лежит в клетках, а под ним линейка с метками. Выберите индекс или срез, подвигайте метки и посмотрите, какие символы выражение берёт. Затем включите режим «Сломать»: он ставит границу за концом строки.',
      'In the diagram below the code `"BRG-0042"` lies in cells, with a ruler of marks under it. Choose an index or a slice, move the marks and see which characters the expression takes. Then turn on the Break mode: it puts a bound past the end of the string.',
      'look',
    ),
    { id: 'ruler', kind: 'explainer', step: 'look', explainer: 'csintro.ruler',
      howto: bi('Переключатель «Что записать» выбирает индекс или срез. Ручки «Метка a» и «Метка b» двигают границы, переключатели «Не писать a» и «Не писать b» убирают их из записи, а «Шаг среза» берёт каждый символ, каждый второй или идёт справа налево. Когда обе границы убраны и выбран шаг −1, схема спросит, что получится. Режим «Сломать» ставит границу на метку 10. Кнопка «Шаг вперёд» показывает результат.', 'The control “What to write” chooses an index or a slice. The controls “Mark a” and “Mark b” move the bounds, the toggles “Leave a out” and “Leave b out” remove them from the expression, and “The slice step” takes every character, every other one, or goes right to left. When both bounds are left out and the step is −1, the diagram asks what you will get. The Break mode puts a bound at mark 10. The Step forward button shows the result.') },
    text(
      'slice',
      'Запись `s[a:b]` называется **срезом**: она даёт новую строку из символов между метками a и b. Символ с индексом a в срез входит, а символ с индексом b уже нет, поэтому в срезе `b - a` символов: `s[4:8]` у кода `"BRG-0042-K"` — это `"0042"`. Пропущенная граница означает край строки: `s[:3]` даёт первые три символа, а `s[7:]` — всё от метки 7 до конца. Третье число задаёт шаг: `s[::2]` берёт каждый второй символ, а `s[::-1]` проходит строку справа налево и даёт её задом наперёд.\n\nИндекс и срез по-разному ведут себя у края. Индекс за пределами строки завершается ошибкой `IndexError`, потому что такого символа нет. Срез с той же границей ошибки не даёт: Python обрезает границы по строке и возвращает то, что есть, в крайнем случае пустую строку `""`.\n\nСтроку нельзя изменить на месте: присваивание `s[0] = "X"` завершается ошибкой. Индексы и срезы всегда создают новые строки, а исходная остаётся прежней.',
      'The notation `s[a:b]` is called a **slice**: it gives a new string of the characters between marks a and b. The character with index a is in the slice, and the character with index b is not, so the slice has `b - a` characters: `s[4:8]` of the code `"BRG-0042-K"` is `"0042"`. A missing bound means the edge of the string: `s[:3]` is the first three characters, `s[7:]` everything from mark 7 to the end. A third number sets the step: `s[::2]` takes every other character, and `s[::-1]` goes through the string right to left and gives it backwards.\n\nAn index and a slice behave differently at the edge. An index outside the string ends with an `IndexError`, because there is no such character. A slice with the same bound gives no error: Python cuts the bounds to the string and returns what is there, at worst the empty string `""`.\n\nA string cannot be changed in place: the assignment `s[0] = "X"` ends with an error. Indices and slices always make new strings, and the original stays as it was.',
    ),
    code('str-run', STR_RUN, { step: 'try' }),
    inQuiz('index-check', [INDEX_PREDICT.id, SLICE_MCQ.id], 'try'),
    code('code-parts', CODE_PARTS, { step: 'practice' }),
    code('mirror', MIRROR, { step: 'practice' }),
    code('count-digits', COUNT_DIGITS, { step: 'practice' }),
  ],
};

// ── 8.2 ──

const lists: Lesson = {
  id: 'csintro.lists',
  block: 'csintro',
  title: bi('Списки', 'Lists'),
  summary: bi(
    'Список хранит последовательность значений, и в отличие от строки его можно менять: дописывать, заменять и убирать элементы. Урок вводит полную картину памяти: список — это объект, к которому ведёт стрелка от имени.',
    'A list keeps a sequence of values, and unlike a string it can be changed: elements can be added, replaced and removed. The lesson brings in the full picture of memory: a list is an object, and an arrow leads to it from a name.',
  ),
  introduces: ['csintro.list', 'csintro.mutability', 'csintro.heap-object'],
  uses: ['csintro.string', 'csintro.index', 'csintro.slice', 'csintro.variable', 'csintro.assignment', 'csintro.trace', 'csintro.notional-machine', 'csintro.for-loop', 'csintro.range'],
  tier: 'core',
  minutes: 35,
  sources: both(R.pyLists, R.pyObjects, S.guo),
  sections: [
    text(
      'situation',
      'Остатки склада удобно хранить одним значением, а не тремя переменными: товаров могут быть тысячи. Для этого служит список, который вы уже встречали в модулях 6 и 7. Теперь пора разобраться, как он устроен, потому что от этого зависит ошибка стажёра.',
      'The warehouse stock is handier to keep as one value rather than three variables: there may be thousands of items. That is what a list is for, which you have already met in modules 6 and 7. Now it is time to see how it works, because the trainee’s bug depends on it.',
      'hook',
    ),
    text(
      'list',
      '**Список** — это последовательность значений в квадратных скобках: `counts = [120, 40, 7]`. Индексы, срезы, `len` и цикл `for` работают со списком так же, как со строкой. Главное отличие в том, что список можно менять на месте. Метод `counts.append(15)` дописывает элемент в конец, присваивание `counts[1] = 38` заменяет элемент, а `counts.pop()` убирает последний элемент и возвращает его. Такое свойство называется **изменяемостью**: список изменяемый, а строка и число — нет.\n\nЧтобы видеть эти изменения, нужна полная картина памяти. До сих пор трассировщик рисовал значения прямо в кадре, рядом с именами, и в модуле 5 мы предупреждали, что это упрощение. На самом деле каждое значение — это **объект**, который лежит в памяти отдельно от имён, а имя только указывает на него. С этого урока трассировщик рисует объекты справа от кадров и ведёт к ним стрелки от имён. Метод `append` меняет сам объект, и стрелка имени при этом никуда не переходит.',
      'A **list** is a sequence of values in square brackets: `counts = [120, 40, 7]`. Indices, slices, `len` and the `for` loop work with a list just as with a string. The main difference is that a list can be changed in place. The method `counts.append(15)` adds an element at the end, the assignment `counts[1] = 38` replaces an element, and `counts.pop()` removes the last element and returns it. This property is called **mutability**: a list is mutable, while a string and a number are not.\n\nTo see these changes, you need the full picture of memory. Until now the tracer drew values right in the frame, next to the names, and in module 5 we warned that this was a simplification. In fact every value is an **object** that lies in memory apart from the names, and a name only refers to it. From this lesson on the tracer draws objects to the right of the frames and leads arrows to them from the names. The method `append` changes the object itself, and the name’s arrow does not move.',
    ),
    code('list-run', LIST_RUN, { step: 'try' }),
    inQuiz('list-check', [LIST_PREDICT.id, MUT_MCQ.id], 'try'),
    text(
      'build',
      'Новый список часто собирают в цикле: начинают с пустого `result = []` и дописывают в него подходящие элементы через `append`. Когда нужны и элементы, и их места, цикл идёт по индексам: `for i in range(len(counts)):`. А если функция должна изменить сам список, который ей передали, она присваивает его ячейкам и ничего не возвращает: изменение увидит тот, кто её вызвал.',
      'A new list is often built in a loop: you start with an empty `result = []` and add the suitable elements to it with `append`. When both the elements and their places are needed, the loop goes over the indices: `for i in range(len(counts)):`. And if a function must change the very list it was given, it assigns to its cells and returns nothing: whoever called it will see the change.',
      'practice',
    ),
    code('low', LOW, { step: 'practice' }),
    code('cap', CAP, { step: 'practice' }),
  ],
};

// ── 8.3 ──

const references: Lesson = {
  id: 'csintro.references',
  block: 'csintro',
  title: bi('Ссылки и псевдонимы', 'References and aliasing'),
  summary: bi(
    'Присваивание копирует не список, а ссылку на него, поэтому у одного списка может быть несколько имён. Урок показывает это на схеме с ящиками и стрелками, чинит ошибку стажёра и объясняет разницу между `==` и `is`.',
    'An assignment copies not a list but a reference to it, so one list can have several names. The lesson shows this in a diagram of boxes and arrows, fixes the trainee’s bug and explains the difference between `==` and `is`.',
  ),
  introduces: ['csintro.reference', 'csintro.aliasing', 'csintro.copy-shallow-deep'],
  uses: ['csintro.list', 'csintro.mutability', 'csintro.heap-object', 'csintro.assignment', 'csintro.function', 'csintro.parameter', 'csintro.stack-frame'],
  tier: 'core',
  minutes: 40,
  sources: both(R.pyIdentity, R.pyCopy, R.composingMutable),
  sections: [
    text(
      'situation',
      'Вернёмся к стажёру. Его функция прогноза начиналась со строки `plan = counts`: он хотел получить копию остатков и уменьшать уже её. Прогноз вышел верным, но исходный список тоже уменьшился. Схема ниже показывает, что делает такое присваивание.',
      'Let us go back to the trainee. His forecast function started with the line `plan = counts`: he wanted a copy of the stock to reduce instead. The forecast came out right, but the original list went down too. The diagram below shows what such an assignment does.',
      'hook',
    ),
    text(
      'boxes-intro',
      'Слева на схеме записана программа, посередине показаны имена, а справа нарисованы объекты-списки в виде ящиков. Выберите первую программу и идите по шагам: перед строкой `b.append(5)` схема спросит, что напечатает `print(a)`. Затем выберите программу с `copy()` и сравните. Последняя программа в списке, со вложенным списком, показывает, что копирует `copy()`, а что нет.',
      'On the left is the program, in the middle the names, on the right the list objects as boxes. Choose the first program and step through it: before the line `b.append(5)` the diagram asks what `print(a)` will print. Then choose the program with `copy()` and compare. The last program in the list, with a nested list, shows what `copy()` copies and what it does not.',
      'look',
    ),
    { id: 'boxes', kind: 'explainer', step: 'look', explainer: 'csintro.boxes',
      howto: bi('Переключатель «Какую программу выполнить» выбирает одну из четырёх программ, а кнопка «Шаг вперёд» выполняет её по строке. Перед строкой `b.append(5)` схема спросит, что будет напечатано. В программах с `copy()` режим «Сломать» забывает вызов `.copy()`. Щелчок по имени, ящику или строке программы открывает карточку с объяснением.', 'The control “Which program to run” chooses one of four programs, and the Step forward button runs it line by line. Before the line `b.append(5)` the diagram asks what will be printed. In the programs with `copy()` the Break mode forgets the call `.copy()`. A click on a name, a box or a line of the program opens a card that explains it.') },
    text(
      'reference',
      'Имя хранит не сам объект, а **ссылку** на него — ту самую стрелку на схеме. Присваивание `b = a` копирует ссылку: после него оба имени ведут к одному списку. Когда у одного изменяемого объекта несколько имён, говорят о **псевдонимах**: изменение через одно имя видно через все остальные. Так и вышло у стажёра: `plan` и `counts` были двумя именами одного списка.\n\nЧтобы получить отдельный список, его копируют: `counts.copy()` или срез `counts[:]` создают новый список с теми же элементами. Псевдонимы появляются и при вызове функции: параметр получает ссылку на аргумент, поэтому функция, которая вызывает `append` у своего параметра, меняет список вызывающего. А присваивание параметру, например `items = []`, перенаправляет только стрелку внутри кадра функции и списка вызывающего не трогает.\n\nДва вопроса о паре списков звучат похоже, но спрашивают о разном. Оператор `==` сравнивает содержимое: `[1, 2] == [1, 2]` истинно. Оператор `is` проверяет, один ли это объект, то есть ведут ли стрелки к одному ящику: два списка, созданные двумя парами скобок, равны, но `a is b` для них ложно.',
      'A name holds not the object itself but a **reference** to it, the very arrow in the diagram. The assignment `b = a` copies the reference: after it both names lead to one list. When one mutable object has several names, this is called **aliasing**: a change through one name shows through all the others. That is what happened to the trainee: `plan` and `counts` were two names of one list.\n\nTo get a separate list, you copy it: `counts.copy()` or the slice `counts[:]` make a new list with the same elements. Aliasing also appears in a function call: a parameter gets a reference to the argument, so a function that calls `append` on its parameter changes the caller’s list. But an assignment to the parameter, such as `items = []`, redirects only the arrow inside the function’s frame and does not touch the caller’s list.\n\nTwo questions about two lists sound alike but answer different things. The operator `==` compares the contents: `[1, 2] == [1, 2]` is true. The operator `is` checks whether it is one object, that is, whether the arrows lead to one box: two lists made by two pairs of brackets are equal, but `a is b` is false for them.',
    ),
    code('forecast', FORECAST, { step: 'practice' }),
    code('share-run', SHARE_RUN, { step: 'try' }),
    inQuiz('share-check', [SHARE_PREDICT.id, EQ_IS.id], 'try'),
    ...more(
      text(
        'shallow-deep',
        'Список может хранить другие списки, и тогда в его ячейках лежат ссылки на них. Метод `copy()` создаёт новый внешний список, но копирует в него эти ссылки, а не сами внутренние списки, поэтому внутренние списки остаются общими. Такая копия называется **поверхностной**. Если нужна копия, которая ничего не делит с оригиналом, используют **глубокую копию**: функция `deepcopy` из модуля `copy` копирует и все вложенные объекты.',
        'A list can hold other lists, and then its cells hold references to them. The method `copy()` makes a new outer list but copies these references into it, not the inner lists themselves, so the inner lists stay shared. Such a copy is called **shallow**. If you need a copy that shares nothing with the original, you use a **deep copy**: the function `deepcopy` of the module `copy` copies every nested object too.',
      ),
      code('deep-run', DEEP_RUN, { step: 'try' }),
    ),
  ],
};

// ── 8.4 ──

const dictionaries: Lesson = {
  id: 'csintro.dictionaries',
  block: 'csintro',
  title: bi('Кортежи и словари', 'Tuples and dictionaries'),
  summary: bi(
    'Словарь находит значение по ключу, как склад находит остаток по названию товара, а кортеж хранит несколько значений, которые не меняются. Урок считает частоты слов и учит обходить ошибку `KeyError`.',
    'A dictionary finds a value by its key, as a warehouse finds the stock by an item’s name, and a tuple keeps several values that do not change. The lesson counts word frequencies and teaches how to avoid the error `KeyError`.',
  ),
  introduces: ['csintro.tuple', 'csintro.dictionary', 'csintro.key-value', 'csintro.set'],
  uses: ['csintro.list', 'csintro.string', 'csintro.mutability', 'csintro.heap-object', 'csintro.reference', 'csintro.for-loop'],
  tier: 'core',
  minutes: 35,
  sources: both(R.pyDicts, R.pyMapping, R.composingMutable),
  sections: [
    text(
      'situation',
      'Названия товаров и их остатки до сих пор хранились в двух списках, связанных только местами: остаток `names[i]` лежал в `counts[i]`. Стоит вставить товар в один список и забыть про другой, и все остатки сдвинутся. Складу нужна таблица, в которой остаток находится сразу по названию товара.',
      'The names of items and their stock have so far been kept in two lists tied only by their places: the stock of `names[i]` lay in `counts[i]`. Insert an item into one list and forget the other, and all the stock shifts. The warehouse needs a table in which the stock is found right by an item’s name.',
      'hook',
    ),
    text(
      'dictionary',
      '**Словарь** — это изменяемая таблица пар в фигурных скобках: `stock = {"bolts": 120, "nuts": 8}`. В каждой паре есть **ключ и значение**: по ключу `"bolts"` хранится значение 120. Запись `stock["bolts"]` возвращает значение по ключу, присваивание `stock["glue"] = 15` добавляет новую пару или заменяет значение у существующего ключа, а проверка `"glue" in stock` отвечает, есть ли такой ключ. Ключи в словаре не повторяются, и порядок пар совпадает с порядком, в котором их добавляли.\n\nЕсли ключа в словаре нет, запись `stock["tape"]` завершается ошибкой `KeyError`. Её обходят двумя способами: проверяют ключ через `in` или вызывают метод `stock.get("tape", 0)`, который возвращает второй аргумент, когда ключа нет. Так же устроен подсчёт частот: для каждого слова берут прежнее число через `get` со значением 0 по умолчанию и прибавляют единицу.\n\nКак словарь находит ключ так быстро, курс разберёт в модуле 11; пока достаточно знать, что он это умеет. Ключом может быть только значение, которое нельзя изменить: строка, число или кортеж, но не список.',
      'A **dictionary** is a mutable table of pairs in curly brackets: `stock = {"bolts": 120, "nuts": 8}`. Each pair has a **key and a value**: under the key `"bolts"` the value 120 is stored. `stock["bolts"]` returns the value by its key, the assignment `stock["glue"] = 15` adds a new pair or replaces the value of an existing key, and the test `"glue" in stock` tells whether there is such a key. Keys in a dictionary do not repeat, and the order of the pairs is the order in which they were added.\n\nIf a key is not in the dictionary, `stock["tape"]` ends with a `KeyError`. There are two ways around it: check the key with `in`, or call the method `stock.get("tape", 0)`, which returns its second argument when the key is missing. Counting frequencies works the same way: for each word you take the old number with `get` and a default of 0, and add one.\n\nHow a dictionary finds a key so fast, the course explains in module 11; for now it is enough to know that it can. Only a value that cannot be changed can be a key: a string, a number or a tuple, but not a list.',
    ),
    text(
      'tuple',
      '**Кортеж** — последовательность значений в круглых скобках, например место на складе `(3, 4)`, где первое число означает ряд, а второе — полку. Индексы и срезы работают с ним как со списком, но изменить кортеж нельзя. Кортеж удобно раскладывать на имена: `row, shelf = place`. Так же работает цикл по парам словаря: `for name, qty in stock.items():` получает на каждом шаге кортеж из ключа и значения и раскладывает его на два имени.',
      'A **tuple** is a sequence of values in round brackets, such as a place in the warehouse `(3, 4)`, where the first number is the row and the second is the shelf. Indices and slices work with it as with a list, but a tuple cannot be changed. A tuple is handy to unpack into names: `row, shelf = place`. A loop over the pairs of a dictionary works the same way: `for name, qty in stock.items():` gets a tuple of a key and a value at each step and unpacks it into two names.',
    ),
    code('dict-run', DICT_RUN, { step: 'try' }),
    inQuiz('dict-check', [DICT_PREDICT.id, KEY_BUG.id], 'try'),
    code('word-counts', WORD_COUNTS, { step: 'practice' }),
    code('price', PRICE, { step: 'practice' }),
    ...more(
      text(
        'set',
        'Иногда нужны не пары, а только ключи: например, какие товары отгружались хотя бы раз. Для этого есть **множество**: `set(shipped)` собирает из списка коллекцию, в которой каждое значение встречается один раз. Порядка у множества нет, а проверка `in` для него работает так же быстро, как для словаря.',
        'Sometimes you need not pairs but only keys: for example, which items were shipped at least once. That is what a **set** is for: `set(shipped)` builds from a list a collection in which each value occurs once. A set has no order, and the test `in` works on it as fast as on a dictionary.',
      ),
      code('set-run', SET_RUN, { step: 'try' }),
    ),
  ],
};

// ── 8.5 ──

const nested: Lesson = {
  id: 'csintro.nested-data',
  block: 'csintro',
  title: bi('Вложенные данные и файлы', 'Nested data and files'),
  summary: bi(
    'Таблицу удобно хранить списком словарей, в котором каждый словарь описывает одну строку с подписанными полями. Урок считает итоги по такой таблице и читает журнал отгрузок из текстового файла.',
    'A table is handy to keep as a list of dictionaries, in which each dictionary is a row with named fields. The lesson computes totals over such a table and reads a shipment log from a text file.',
  ),
  introduces: ['csintro.nested-data', 'csintro.file-io'],
  uses: ['csintro.list', 'csintro.dictionary', 'csintro.key-value', 'csintro.string', 'csintro.for-loop', 'csintro.reference'],
  tier: 'core',
  minutes: 30,
  sources: both(R.pyDataStructures, R.pyFiles),
  sections: [
    text(
      'situation',
      'У каждого товара на складе есть название, категория и остаток. Держать их в трёх словарях неудобно по той же причине, по которой неудобно было держать два списка: их легко рассогласовать. Лучше собрать всё, что известно о товаре, в одном месте.',
      'Each item in the warehouse has a name, a category and a stock. Keeping them in three dictionaries is awkward for the same reason two lists were: they are easy to get out of step. It is better to gather everything about an item in one place.',
      'hook',
    ),
    text(
      'nested',
      'Элементом списка может быть словарь, а значением словаря — список. Данные, элементами которых служат другие списки или словари, называют **вложенными данными**. Чаще всего встречается таблица в виде списка словарей: `rows[1]` даёт вторую строку таблицы, а `rows[1]["qty"]` — поле `"qty"` в этой строке. Читать такую запись удобно слева направо: сначала взять элемент списка, затем значение по ключу в нём.\n\nПомните про ссылки: список хранит ссылки на словари, поэтому `row = rows[1]` не копирует строку таблицы, и изменение `row["qty"]` видно через `rows`. Это свойство пригодится в лабораторной работе.',
      'An element of a list can be a dictionary, and a value of a dictionary can be a list. Data whose elements are lists or dictionaries themselves is called **nested data**. The most common case is a table as a list of dictionaries: `rows[1]` is the second row of the table, and `rows[1]["qty"]` is the field `"qty"` in it. Such an expression is easy to read left to right: first take an element of the list, then the value by a key in it.\n\nRemember the references: a list holds references to the dictionaries, so `row = rows[1]` does not copy a row of the table, and a change of `row["qty"]` shows through `rows`. This will come in handy in the lab.',
    ),
    inQuiz('nested-check', [NESTED_PREDICT.id], 'look'),
    code('total-qty', TOTAL_QTY, { step: 'practice' }),
    ...more(
      text(
        'files',
        'Данные склада не обязательно вписывать в программу: они могут лежать в текстовом файле. Работа программы с файлами называется **чтением и записью файлов**. Функция `open("shipments.txt")` открывает файл, а конструкция `with open(...) as f:` закрывает его сам, когда блок кончится. Цикл `for line in f:` получает файл строка за строкой, и метод `line.split()` делит каждую строку на слова. Файлы задания редактор кладёт рядом с программой перед каждым запуском.',
        'The warehouse data does not have to be written into the program: it can lie in a text file. A program’s work with files is called **file input and output**. The function `open("shipments.txt")` opens a file, and the construct `with open(...) as f:` closes it by itself when the block ends. The loop `for line in f:` gets the file line by line, and the method `line.split()` splits each line into words. The editor puts the task’s files next to the program before every run.',
      ),
      { id: 'file-read', kind: 'widget', step: 'practice', widget: 'code', props: { ...editorProps(FILE_READ), files: SHIP_FILE }, detail: true },
    ),
  ],
};

// ── lab ──

const lab: Lesson = {
  id: 'csintro.m08.lab-stock',
  block: 'csintro',
  title: bi('Лабораторная: остатки склада', 'Lab: the warehouse stock'),
  summary: bi(
    'В лабораторной работе вы напишете для склада три функции: прогноз остатков, который не трогает исходные данные, отчёт по категориям и частотный словарь по журналу отгрузок.',
    'In this lab you write three functions for the warehouse: a stock forecast that leaves the original data alone, a report by category and a frequency dictionary of the shipment log.',
  ),
  introduces: [],
  uses: ['csintro.list', 'csintro.dictionary', 'csintro.nested-data', 'csintro.reference', 'csintro.aliasing', 'csintro.key-value'],
  tier: 'core',
  minutes: 45,
  sources: both(R.pyDataStructures, R.pyCopy),
  sections: [
    text(
      'brief',
      'Склад просит переписать программу стажёра так, чтобы история с отгрузкой несуществующего товара не повторилась. Остатки хранятся списком словарей, заказы — словарём, а журнал отгрузок — списком строк.\n\nСамая важная из трёх функций — прогноз. Он должен вернуть новые остатки и не тронуть старые, и проверка следит за этим строго: она сравнивает вход до и после вызова и проверяет, что прогноз не делит с входом ни одного списка или словаря. Скопировать внешний список мало: если словари внутри остались общими, изменение прогноза изменит и склад.',
      'The warehouse asks for the trainee’s program to be rewritten so that the story of shipping a missing item does not happen again. The stock is kept as a list of dictionaries, the orders as a dictionary, and the shipment log as a list of strings.\n\nThe most important of the three functions is the forecast. It must return the new stock and leave the old one alone, and the check watches this strictly: it compares the input before and after the call and checks that the forecast shares no list or dictionary with the input. Copying the outer list is not enough: if the dictionaries inside stay shared, a change of the forecast changes the warehouse too.',
      'hook',
    ),
    code('stock', LAB, { step: 'practice' }),
  ],
};

// ── final ──

const final: Lesson = {
  id: 'csintro.m08.final',
  block: 'csintro',
  title: bi('Итоги модуля 8', 'Module 8 summary'),
  summary: bi('Перед экзаменом модуля четыре вопроса проверят, как вы разобрались в индексах, ссылках, словарях и состоянии памяти.', 'Before the module exam, four questions check how well you understand indices, references, dictionaries and the state of memory.'),
  introduces: [],
  uses: ['csintro.string', 'csintro.index', 'csintro.slice', 'csintro.list', 'csintro.reference', 'csintro.aliasing', 'csintro.dictionary', 'csintro.tuple'],
  tier: 'core',
  minutes: 15,
  sources: both(R.pyDataStructures, R.pyIdentity),
  sections: [
    text(
      'recap',
      'В этом модуле программа получила полную картину памяти. Строки и списки — последовательности с индексами и срезами, но строку изменить нельзя, а список можно. Каждое значение — объект в памяти, а имя хранит ссылку на него, поэтому присваивание копирует ссылку, и у одного списка может оказаться несколько имён. Словарь находит значение по ключу, кортеж хранит неизменяемую группу значений, а из списков и словарей складываются таблицы.\n\nПеред экзаменом проверьте себя: вопросы ниже касаются всех частей модуля.',
      'In this module the program got the full picture of memory. Strings and lists are sequences with indices and slices, but a string cannot be changed while a list can. Every value is an object in memory, and a name holds a reference to it, so an assignment copies the reference, and one list may end up with several names. A dictionary finds a value by its key, a tuple keeps an unchangeable group of values, and tables are built from lists and dictionaries.\n\nBefore the exam, check yourself: the questions below cover all parts of the module.',
      'review',
    ),
    quiz('final', [FINAL_ALIAS.id, MEM_A.id, FINAL_DICT_MCQ.id, FINAL_NESTED_STR.id]),
  ],
};

export const M08_CORE_LESSONS: Lesson[] = [strings, lists, references, dictionaries, nested];
export const M08_LAB: Lesson = lab;
export const M08_FINAL: Lesson = final;
