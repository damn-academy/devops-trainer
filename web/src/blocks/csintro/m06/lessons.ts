// Lessons 6.1–6.4, the timetable lab and the final lesson of module 6
// «Функции и абстракция» (plan: foundations/intro/COURSE-PLAN.ru.md,
// module 6). Lesson 6.5 lives in babbage.ts.

import { bi } from '../../../core/i18n';
import type { Lesson, Section, SourceLink } from '../../../core/types';
import { S, both } from '../sources';
import { code, howto, more, quiz, text } from '../shared';
import { ABSTRACTION_MCQ, ASSERT_PREDICT, EDGE_MCQ, FARE_PREDICT, FINAL_CALL_ORDER, FINAL_PRINT, FINAL_SCOPE_MCQ, FINAL_SHADOW, FINAL_TESTS_MCQ, GLOBAL_READ, KEY_PREDICT, PARAM_ARG, PARSONS, PRINT_BUG, PRINT_NONE, SHADOW_PREDICT, STACK_LABEL, TRY_PREDICT, UNBOUND_PREDICT } from './quiz';
import { ASSERT_PLAY, BOARD, BY_WAIT, EXTRACT, FARE_RUN, FARE_TEEN, LAB_FUNCTIONS, LAB_TESTS, MINUTES_BETWEEN, READ_AGE, STACK_MODEL, TEST_FARE } from './tasks';

const s = (title: string, url: string): SourceLink => ({ title, url });
const DOC = {
  defining: s('Python documentation: Defining Functions', 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions'),
  docstrings: s('Python documentation: Documentation Strings', 'https://docs.python.org/3/tutorial/controlflow.html#documentation-strings'),
  execModel: s('Python documentation: Execution model, naming and binding', 'https://docs.python.org/3/reference/executionmodel.html'),
  assert: s('Python documentation: The assert statement', 'https://docs.python.org/3/reference/simple_stmts.html#the-assert-statement'),
  sorted: s('Python documentation: sorted()', 'https://docs.python.org/3/library/functions.html#sorted'),
  sortingHowto: s('Python documentation: Sorting Techniques, Key Functions', 'https://docs.python.org/3/howto/sorting.html#key-functions'),
  composingFns: s('DeNero J. Composing Programs, 1.3 Defining New Functions', 'https://composingprograms.com/pages/13-defining-new-functions.html'),
  composingHof: s('DeNero J. Composing Programs, 1.6 Higher-Order Functions', 'https://composingprograms.com/pages/16-higher-order-functions.html'),
};

const inQuiz = (id: string, items: string[], step: Section['step'] = 'look'): Section => ({ id, kind: 'quiz', step, items });

// ── 6.1 ──

const functions: Lesson = {
  id: 'csintro.functions',
  block: 'csintro',
  title: bi('Функция: имя для работы', 'A function: a name for a piece of work'),
  summary: bi(
    'Повторяющееся вычисление получает имя и становится функцией: её вызывают с аргументами, а она возвращает значение в место вызова. Урок разбирает, чем `return` отличается от `print`.',
    'A repeated calculation gets a name and becomes a function: it is called with arguments and returns a value to the place of the call. The lesson shows how `return` differs from `print`.',
  ),
  introduces: ['csintro.function', 'csintro.parameter', 'csintro.argument', 'csintro.return-value'],
  uses: ['csintro.program', 'csintro.print', 'csintro.value', 'csintro.variable', 'csintro.assignment', 'csintro.condition', 'csintro.if-else', 'csintro.expression', 'csintro.trace'],
  tier: 'core',
  minutes: 35,
  sources: both(DOC.defining, DOC.composingFns, S.primm, S.guo),
  sections: [
    text(
      'situation',
      'Программа трамвайного депо Брегенца-на-Лете за год выросла до двухсот строк. Цену билета по возрасту пассажира она считает в пяти местах: на кассе, в турникете, в отчёте за смену, в расчёте дневного билета и в табло. Однажды депо ввело бесплатный проезд для детей до семи лет, и программист исправил формулу на кассе, но забыл про четыре других места. Неделю турникет брал с детей деньги, которые касса им не начисляла.\n\nЭта ошибка возникла не от невнимательности: одна и та же работа была записана пять раз, и пять копий разошлись. В этом уроке мы дадим вычислению цены имя и запишем его один раз, а все пять мест будут обращаться к нему по этому имени.',
      'The program of the tram depot of Bregenz-on-Lethe has grown to two hundred lines in a year. It computes the ticket price from the passenger’s age in five places: at the ticket office, in the turnstile, in the shift report, in the day ticket calculation and on the station screen. One day the depot made travel free for children under seven, and the programmer fixed the formula at the ticket office but forgot the four other places. For a week the turnstile charged children money that the ticket office did not charge them.\n\nThis mistake did not come from carelessness: one and the same piece of work was written five times, and the five copies drifted apart. In this lesson we give the price calculation a name and write it once, and all five places will refer to it by that name.',
      'hook',
    ),
    text(
      'predict-intro',
      'Ниже программа, в которой цена билета записана один раз, в строках после слова `def`. Прежде чем запускать её, предскажите, что она напечатает. Пока достаточно догадки: строка `def fare(age):` объявляет, что дальше идёт работа по имени `fare`, а запись `fare(5)` просит выполнить эту работу для возраста 5.',
      'Below is a program in which the ticket price is written once, in the lines after the word `def`. Before running it, predict what it will print. A guess is enough for now: the line `def fare(age):` declares that what follows is a piece of work named `fare`, and `fare(5)` asks to do that work for the age 5.',
      'look',
    ),
    inQuiz('predict', [FARE_PREDICT.id]),
    text(
      'frames-intro',
      'Когда вы нажмёте под редактором «По шагам», появится схема «Кадры». **Кадр** — это табличка, в которой записаны имена программы и их значения на текущем шаге. Нижний кадр подписан «глобальный кадр»: он принадлежит всей программе, и в нём лежат имена, созданные вне функций. Пока программа не создала ни одного имени, в кадре написано «пока нет имён». На время вызова функции над глобальным кадром появляется кадр этой функции с её собственными именами. Кнопку «Объекты и ссылки» рядом с кнопками ▶ и ◀ пока не трогайте: она показывает, как устроены списки, и пригодится в модуле 8.',
      'When you press Step by step under the editor, a Frames picture appears. A **frame** is a small table that holds the program’s names and their values at the current step. The bottom frame is labelled “global frame”: it belongs to the whole program and holds the names made outside functions. While the program has made no names yet, the frame says “no names yet”. For the time of a function call, the frame of that function with its own names appears above the global frame. Leave the button Objects and references next to the ▶ and ◀ buttons alone for now: it shows how lists are built and will come in handy in module 8.',
      'look',
    ),
    code('run', FARE_RUN, { step: 'try' }),
    howto(
      'run-howto',
      '«Запустить» выполняет программу и показывает вывод под редактором. «По шагам» записывает выполнение, а кнопки ▶ и ◀ проходят его по одной строке.',
      'Run runs the program and shows the output under the editor. Step by step records the run, and the ▶ and ◀ buttons walk through it one line at a time.',
    ),
    text(
      'what-happened',
      'Пройдя программу по шагам, вы видели, что Python сначала прочитал строки `def` и ничего не напечатал. Инструкция `def` создаёт **функцию**: именованный кусок программы, который выполняется не сразу, а тогда, когда его позовут. Тело функции, то есть строки с отступом под `def`, Python в этот момент только запоминает.\n\nЗатем Python дошёл до `print(fare(5))`. Запись `fare(5)` означает вызов функции. При вызове Python переходит к первой строке тела функции и на время вызова заводит для неё отдельный кадр. В этом кадре имя `age` связано с числом 5. Имя `age` в заголовке функции называется **параметром**, а значение 5, которое передали при вызове, называется **аргументом**. При следующем вызове, `fare(40)`, параметр получит другой аргумент, и тело функции выполнится заново уже для 40.\n\nКогда Python доходит до инструкции `return`, он заканчивает вызов: кадр функции исчезает, а значение после `return` становится **возвращаемым значением** и встаёт на место записи `fare(5)`. Поэтому `print(fare(5))` превращается в `print(0)`, а `fare(70) + fare(30)` превращается в `15 + 30`. Как только выполнился один `return`, остальные строки функции уже не выполняются, и поэтому для пятилетнего пассажира проверка `age >= 65` не понадобилась.',
      'Walking through the program step by step, you saw that Python first read the `def` lines and printed nothing. The `def` statement creates a **function**: a named piece of a program that runs not at once but when it is called. The body of the function, the indented lines under `def`, is only remembered by Python at this moment.\n\nThen Python reached `print(fare(5))`. `fare(5)` is a call of the function. At a call, Python goes to the first line of the function’s body and, for the time of the call, sets up a separate frame for it. In this frame the name `age` is bound to the number 5. The name `age` in the function’s header is called a **parameter**, and the value 5 passed in the call is called an **argument**. At the next call, `fare(40)`, the parameter gets another argument, and the body of the function runs again, this time for 40.\n\nWhen Python reaches the `return` statement, it finishes the call: the function’s frame disappears, and the value after `return` becomes the **return value** and takes the place of `fare(5)`. So `print(fare(5))` turns into `print(0)`, and `fare(70) + fare(30)` turns into `15 + 30`. Once one `return` has run, the remaining lines of the function do not run, which is why the check `age >= 65` was not needed for the five-year-old.',
    ),
    inQuiz('terms', [PARAM_ARG.id], 'explain'),
    text(
      'modify-intro',
      'Теперь, когда цена записана в одном месте, изменить тариф можно одной правкой. Депо ввело детский тариф, и его нужно добавить в функцию. Все места программы, которые вызывают `fare`, получат новую цену сами, хотя ни одно из них вы не трогали.',
      'Now that the price is written in one place, a fare can be changed with one edit. The depot has introduced a youth fare, and it has to be added to the function. All the places of the program that call `fare` get the new price by themselves, although you did not touch any of them.',
      'practice',
    ),
    code('modify', FARE_TEEN, { step: 'practice' }),
    text(
      'print-return',
      'Самая частая ошибка в первых функциях состоит в том, что результат печатают вместо того, чтобы его вернуть. Эти две инструкции делают разную работу. `print` показывает значение человеку: число появляется в выводе, но программа его не получает. `return` отдаёт значение программе: оно встаёт на место вызова, и с ним можно считать дальше, складывать, умножать, передавать в другую функцию. Функция, в которой не выполнился ни один `return`, возвращает особое значение `None`, то есть «ничего».\n\nКогда функция печатает вместо того, чтобы вернуть, ошибка обычно проявляется не в ней самой, а в строке, которая пытается воспользоваться результатом. Python сообщает об ошибке там, где `None` попал в вычисление, поэтому искать причину приходится выше по программе.',
      'The most common mistake in first functions is to print a result instead of returning it. The difference is this. `print` shows a value to a person: the number appears in the output, but the program does not get it. `return` gives the value to the program: it takes the place of the call, and you can go on computing with it, add it, multiply it, pass it to another function. A function in which no `return` ran returns a special value `None`, which means “nothing”.\n\nWhen a function prints instead of returning, the mistake usually shows not in the function itself but in the line that tries to use the result. Python reports the error where `None` got into a calculation, so the cause has to be looked for higher up in the program.',
    ),
    inQuiz('print-return-check', [PRINT_NONE.id, PRINT_BUG.id], 'practice'),
    text(
      'make-intro',
      'Последний шаг урока — написать функции самому. Табло депо пишет время как часы и минуты, а чтобы считать разницу между двумя временами, удобнее перевести каждое в минуты от полуночи. Одна функция будет переводить, а вторая будет вызывать первую. Одна функция часто вызывает другую, и так большая работа собирается из маленьких.',
      'The last step of the lesson is to write functions yourself. The depot’s screen writes time as hours and minutes, and to compute the difference between two times it is easier to turn each into minutes since midnight. One function will convert, and the second will call the first. Calling one function from another is common: that is how a large piece of work is built from small ones.',
      'practice',
    ),
    code('make', MINUTES_BETWEEN, { step: 'practice' }),
  ],
};

// ── 6.2 ──

const callStack: Lesson = {
  id: 'csintro.call-stack',
  block: 'csintro',
  title: bi('Стек вызовов и области видимости', 'The call stack and scopes'),
  summary: bi(
    'Каждый вызов функции получает свой кадр с параметрами и именами, кадры складываются стопкой и снимаются после возврата. Поэтому одинаковые имена в разных функциях друг другу не мешают.',
    'Each call of a function gets its own frame with parameters and names; frames pile up and are taken off after the return. That is why the same names in different functions do not get in each other’s way.',
  ),
  introduces: ['csintro.local-scope', 'csintro.global-scope', 'csintro.call-stack', 'csintro.stack-frame'],
  uses: ['csintro.function', 'csintro.parameter', 'csintro.argument', 'csintro.return-value', 'csintro.variable', 'csintro.assignment', 'csintro.trace', 'csintro.notional-machine'],
  tier: 'core',
  minutes: 35,
  sources: both(DOC.execModel, DOC.composingFns, S.guo, S.sorva),
  sections: [
    text(
      'situation',
      'В программе депо две функции считают пассажиров: одна на входе в вагон, другая на выходе, и обе называют счётчик `count`. Новый программист боится, что функции перепутают счётчики, и предлагает переименовать один из них. Нужно ли это? Чтобы ответить, посмотрим, где Python хранит имена, пока работает функция, и что с ними происходит, когда одна функция вызывает другую.',
      'In the depot program two functions count passengers: one at the entrance of a car, the other at the exit, and both call their counter `count`. A new programmer fears the functions will mix up the counters and suggests renaming one of them. Is that necessary? To answer, let us see where Python keeps names while a function runs and what happens to them when one function calls another.',
      'hook',
    ),
    code('model', STACK_MODEL, { step: 'look' }),
    howto(
      'model-howto',
      'Нажмите «По шагам» и идите кнопкой ▶. Дойдите до строки `return price` и сделайте ещё один шаг: верхний кадр исчезнет, а число 30 появится в кадре `trip` под именем `one`.',
      'Press Step by step and move with the ▶ button. Go as far as the line `return price` and take one more step: the top frame disappears, and the number 30 appears in the frame of `trip` under the name `one`.',
    ),
    text(
      'frames',
      'Каждый вызов функции получает свой **кадр**: место, где лежат её параметры и имена, которые она создаёт присваиванием. Кадр появляется при вызове и исчезает, когда функция возвращает значение. Если функция во время работы вызывает другую, новый кадр кладётся сверху, и работает всегда верхний кадр, а те, что под ним, ждут. Эта стопка кадров называется **стеком вызовов**: последним в неё кладут кадр того вызова, который начался последним, и снимают его первым, потому что он и заканчивается первым.\n\nИмена, которые функция создаёт в своём кадре, видны только ей и только пока идёт вызов. Говорят, что они находятся в **локальной области видимости** функции, а сами такие имена называют локальными переменными. В нашей программе `price` хранится в кадре `fare`, а `one` и `total` хранятся в кадре `trip`, и после возврата их уже нет. Параметры тоже локальны: у `fare` и у `trip` есть по своему `age`, и это два разных имени в двух кадрах, которые лишь случайно совпали по написанию.\n\nНижний кадр принадлежит всей программе. Имена, созданные на верхнем уровне программы, вне функций, находятся в **глобальной области видимости**: здесь это `fare`, `trip` и позже `cost`. Функция может читать глобальные имена, если у неё нет своего имени с тем же написанием, и тогда Python ищет имя сначала в верхнем кадре, а потом в глобальном.',
      'Each call of a function gets its own **frame**: the place that holds its parameters and the names it makes by assignment. The frame appears at the call and disappears when the function returns a value. If a function calls another while it runs, the new frame goes on top, and the top frame is always the one that runs while those under it wait. This pile of frames is called the **call stack**: the frame of the call that began last goes on it last and comes off first, because that call also ends first.\n\nThe names a function makes in its frame are visible only to it and only while the call lasts. They are said to be in the function’s **local scope**, and such names are called local variables. In our program `price` is kept in the frame of `fare`, and `one` and `total` are kept in the frame of `trip`, and after the return they are gone. Parameters are local too: `fare` and `trip` each have their own `age`, and these are two different names in two frames that only happen to be spelled the same.\n\nThe bottom frame belongs to the whole program. The names made at the top level of the program, outside functions, are in the **global scope**: here these are `fare`, `trip` and later `cost`. A function may read global names if it has no name of its own spelled the same, and then Python looks for a name first in the top frame and then in the global one.',
    ),
    text(
      'predict-intro',
      'Вернёмся к вопросу о двух счётчиках. В программе ниже имя `x` встречается трижды: в глобальной области видимости и в двух функциях. Предскажите, что она напечатает, а затем проверьте ответ в редакторе выше, вставив туда эту программу и пройдя её по шагам.',
      'Back to the question of the two counters. In the program below the name `x` appears three times: in the global scope and in two functions. Predict what it prints, and then check your answer in the editor above by pasting this program there and walking through it step by step.',
      'try',
    ),
    inQuiz('predict', [SHADOW_PREDICT.id], 'try'),
    text(
      'answer',
      'Переименовывать счётчики в программе депо не нужно: у каждой функции свой `count` в своём кадре, и они друг о друге не знают. Это и есть главная польза локальных имён: функцию можно писать, не заглядывая в чужие функции и не боясь задеть их имена.\n\nУ этой пользы есть обратная сторона: функция не может изменить глобальное имя одним присваиванием. Если внутри функции есть присваивание имени, Python считает это имя локальным во всём теле функции, даже в строках до присваивания. Изменить глобальное имя изнутри функции позволяет инструкция `global`, но ею почти не пользуются: функция, которая меняет глобальные имена, зависит от всей остальной программы, и её трудно проверить отдельно. Обычно поступают иначе: передают значение параметром, а новое значение возвращают через `return`.',
      'There is no need to rename the counters in the depot program: each function has its own `count` in its own frame, and they know nothing about each other. This is the main benefit of local names: a function can be written without looking into other functions and without fear of touching their names.\n\nThe other side is that a function cannot change a global name with a plain assignment. If a function assigns to a name, Python treats that name as local in the whole body of the function, even in the lines before the assignment. The `global` statement lets a function change a global name, but it is rarely used: a function that changes global names depends on the whole rest of the program and is hard to check on its own. The usual way is different: pass the value as a parameter and return the new one with `return`.',
    ),
    code('board', BOARD, { step: 'practice' }),
    quiz('exit', [GLOBAL_READ.id, STACK_LABEL.id, UNBOUND_PREDICT.id]),
  ],
};

// ── 6.3 ──

const ONE_PIECE = '```python\nh, m = 7, 3\nnow = h * 60 + m\nt = 5 * 60 + 40\nwhile t < now:\n    t = t + 12\nif t > 23 * 60 + 10:\n    print("—")\nelse:\n    w = t - now\n    a = t + 6 * 3\n    print(str(t // 60) + ":" + str(t % 60 // 10) + str(t % 10), w)\n    print(str(a // 60) + ":" + str(a % 60 // 10) + str(a % 10))\n```';

const decomposition: Lesson = {
  id: 'csintro.decomposition',
  block: 'csintro',
  title: bi('Декомпозиция и абстракция', 'Decomposition and abstraction'),
  summary: bi(
    'Программа расписания одним куском переписывается в шесть функций. Урок показывает, как делить задачу на части и почему функцией можно пользоваться, зная только, что она делает.',
    'A timetable program written as one piece is rewritten as six functions. The lesson shows how to split a problem into parts and why a function can be used by knowing only what it does.',
  ),
  introduces: ['csintro.decomposition', 'csintro.abstraction', 'csintro.docstring', 'csintro.higher-order-function'],
  uses: ['csintro.function', 'csintro.parameter', 'csintro.return-value', 'csintro.local-scope', 'csintro.while-loop', 'csintro.if-else'],
  tier: 'core',
  minutes: 30,
  sources: both(DOC.docstrings, DOC.composingFns, DOC.composingHof, DOC.sortingHowto, S.sicp),
  sections: [
    text(
      'situation',
      'Вот программа, которая печатает для остановки «Северная пристань», когда уйдёт ближайший трамвай, сколько его ждать и когда он доедет до депо. Она работает, но прочитайте её и попробуйте ответить, что означает число `23 * 60 + 10` и что нужно поменять, чтобы интервал между трамваями стал 10\u00a0минут, а не 12.\n\n' + ONE_PIECE + '\n\nОтветить непросто: смысл каждого числа приходится восстанавливать по вычислениям вокруг него, а запись времени повторяется дважды. Такую программу трудно менять, и ошибиться в ней легко.',
      'Here is a program that prints, for the stop “North Pier”, when the nearest tram leaves, how long to wait for it and when it reaches the depot. It works, but read it and try to answer what the number `23 * 60 + 10` means and what has to change for the interval between trams to be 10\u00a0minutes instead of 12.\n\n' + ONE_PIECE + '\n\nIt is not easy to answer: the meaning of each number has to be pieced together from the calculations around it, and writing out the time is repeated twice. A program like this is hard to change and easy to get wrong.',
      'hook',
    ),
    text(
      'split',
      'Разделим программу на части и каждой части дадим имя. Функция `minutes` переводит часы и минуты в минуты от полуночи, а функция `clock` записывает минуты от полуночи в виде 7:05. Функция `next_departure` находит ближайший трамвай. Функция `wait` считает время ожидания, функция `travel` считает время в пути, а функция `arrival` считает время прибытия. Получилось шесть функций, и нижняя часть программы теперь читается как текст: найти ближайший трамвай, напечатать его время и ожидание, напечатать время прибытия.\n\nРазбиение задачи на части, каждую из которых решает своя функция, называется **декомпозицией**. Хорошая часть делает одно дело, которое можно назвать коротко, и её можно проверить отдельно от остальных. Если в программе одно и то же вычисление встречается дважды, ему почти наверняка нужна своя функция. Так, в нашей программе запись времени появляется в двух местах, а функция `clock` записывает его один раз.',
      'Let us split the program into parts and give each part a name. The function `minutes` turns hours and minutes into minutes since midnight, and the function `clock` writes minutes since midnight as 7:05. The function `next_departure` finds the nearest tram. The function `wait` computes the waiting time, `travel` computes the travel time, and `arrival` computes the arrival time. That makes six functions, and the bottom part of the program now reads like text: find the nearest tram, print its time and the wait, print the arrival time.\n\nSplitting a problem into parts, each solved by its own function, is called **decomposition**. A good part does one thing that can be named briefly, and it can be checked separately from the others. If the same calculation appears twice in a program, that is a sure sign it needs its own function: in our program the time is written out in two places, and the function `clock` writes it out once.',
    ),
    code('extract', EXTRACT, { step: 'practice' }),
    text(
      'abstraction',
      'Посмотрите на функции, которые уже были в редакторе. Под строкой `def` у каждой функции стоит строка в тройных кавычках, которая описывает, что функция получает и что возвращает. Такая строка называется **строкой документации**: Python хранит её вместе с функцией, и вызов `help(clock)` её печатает. Строка документации обращается к тому, кто будет функцией пользоваться, поэтому в ней сказано, что функция делает, а не как она это делает.\n\nЧтобы вызвать `clock`, не нужно читать её тело. Достаточно знать, что она получает минуты от полуночи и возвращает запись вида 7:05. Умение пользоваться частью программы, зная, что она делает, и не думая, как она это делает, называется **абстракцией**. Благодаря абстракции тело функции можно переписать, например сделать быстрее или понятнее, и ни одно место, где её вызывают, этого не заметит, если функция по-прежнему делает то же самое. Абстракция работает и в обратную сторону: пока вы писали `next_departure`, вам не нужно было думать о том, как устроено табло, которое напечатает её результат.',
      'Look at the functions that were already in the editor. Under its `def` line, each has a string in triple quotes that describes what the function takes and what it returns. This is a **docstring**: Python keeps it with the function, and the call `help(clock)` prints it. A docstring speaks to whoever will use the function, so it says what the function does, not how it does it.\n\nTo call `clock`, you do not need to read its body. It is enough to know that it takes minutes since midnight and returns text like 7:05. Using a part of a program by knowing what it does, without thinking about how it does it, is called **abstraction**. Thanks to abstraction, the body of a function can be rewritten, for example to make it faster or clearer, and no place that calls it will notice, as long as the function still does the same thing. Abstraction works the other way too: while you were writing `next_departure`, you did not have to think about how the screen that prints its result works.',
    ),
    inQuiz('abstraction-check', [ABSTRACTION_MCQ.id], 'explain'),
    text(
      'parsons-intro',
      'Собирать функцию из готовых строк полезно, когда вы пишете такую функцию впервые: внимание уходит на порядок шагов, а не на набор текста. Соберите `next_departure` из перемешанных строк. Если вы уже написали её в редакторе выше, сравните свой порядок с тем, что получится здесь.',
      'Assembling a function from ready-made lines is useful when you write it for the first time: your attention goes to the order of the steps rather than to entering the text. Assemble `next_departure` from shuffled lines. If you have already written it in the editor above, compare your order with what you get here.',
      'practice',
    ),
    inQuiz('parsons', [PARSONS.id], 'practice'),
    ...more(
      text(
        'hof',
        'Функция в Python тоже служит значением, как число или строка. Её можно связать с другим именем или передать аргументом в другую функцию, и тогда та вызовет её, когда понадобится. Функция, которая получает другую функцию как аргумент или возвращает её, называется **функцией высшего порядка**.\n\nХорошим примером служит встроенная функция `sorted`. Она получает набор значений в квадратных скобках (такой набор называется списком, и курс разберёт его в модуле 8) и возвращает те же значения по порядку. Параметром `key` ей можно передать функцию, и тогда `sorted` упорядочит значения не по ним самим, а по тому, что эта функция для каждого из них вернёт. Сама `sorted` ничего не знает о трамваях: что считать «меньшим», ей сообщает функция `key`. Здесь работает та же абстракция, только направленная в другую сторону: теперь вы пишете часть, а пользуется ею чужая функция.',
        'In Python a function is a value too. It can be bound to another name or passed as an argument to another function, which then calls it when needed. A function that takes another function as an argument or returns one is called a **higher-order function**.\n\nA good example is the built-in function `sorted`. It takes a collection of values in square brackets (such a collection is called a list, and the course covers it in module 8) and returns the same values in order. A function can be passed to it as the parameter `key`, and then `sorted` orders the values not by themselves but by what that function returns for each of them. `sorted` itself knows nothing about trams: the `key` function tells it what counts as “smaller”. This is the same abstraction pointed the other way: now you write the part, and someone else’s function uses it.',
      ),
      inQuiz('key-predict', [KEY_PREDICT.id], 'try'),
      code('by-wait', BY_WAIT, { step: 'practice' }),
    ),
  ],
};

// ── 6.4 ──

const testing: Lesson = {
  id: 'csintro.testing',
  block: 'csintro',
  title: bi('Тесты', 'Tests'),
  summary: bi(
    'Инструкция `assert` проверяет, что функция возвращает ожидаемое. Урок учит писать тесты на границах, где ошибки встречаются чаще всего, и показывает, как программа справляется с неверным вводом.',
    'The `assert` statement checks that a function returns what is expected. The lesson teaches writing tests at the edges, where mistakes are most common, and shows how a program copes with bad input.',
  ),
  introduces: ['csintro.assert', 'csintro.test-case', 'csintro.exception'],
  uses: ['csintro.function', 'csintro.return-value', 'csintro.condition', 'csintro.off-by-one', 'csintro.error-message', 'csintro.input'],
  tier: 'core',
  minutes: 30,
  sources: both(DOC.assert, S.pythonErrors, DOC.composingFns),
  sections: [
    text(
      'situation',
      'Программист депо переписал функцию тарифа, чтобы она стала короче, и проверил её на двух пассажирах: взрослом и пенсионере. Обе цены совпали, и он выложил программу. Через неделю выяснилось, что семнадцатилетние платят как взрослые: в новой версии вместо `age < 18` оказалось `age < 17`. Проверка на двух случаях эту ошибку пропустила, потому что ни один из них не стоял на границе тарифа.\n\nЧтобы такое не повторялось, проверки записывают в саму программу и запускают после каждой правки. Тогда переписанная функция сразу показывает, где она разошлась с прежней.',
      'The depot programmer rewrote the fare function to make it shorter and checked it on two passengers: an adult and a pensioner. Both prices matched, and he released the program. A week later it turned out that seventeen-year-olds were paying like adults: the new version had `age < 17` instead of `age < 18`. The check on two cases missed the mistake, because neither of them stood at the edge of a fare.\n\nTo keep this from happening again, checks are written into the program itself and run after every edit. Then a rewritten function shows at once where it has parted ways with the old one.',
      'hook',
    ),
    text(
      'assert',
      'Инструкция `assert` проверяет условие. Если оно верно, `assert` ничего не делает, и программа идёт дальше. Если условие ложно, программа останавливается с ошибкой `AssertionError`. Через запятую после условия можно написать сообщение, и Python покажет его вместе с ошибкой, например `assert fare(17) == 20, fare(17)` покажет, какую цену функция вернула на самом деле.\n\nПроверка одного случая, то есть описание того, какие данные подать функции и какой результат от неё ждать, называется **тестом**. Строка `assert fare(17) == 20` и есть тест: она подаёт функции возраст 17 и ждёт 20.',
      'The `assert` statement checks a condition. If it holds, `assert` does nothing, and the program goes on. If the condition is false, the program stops with an `AssertionError`. After a comma following the condition you can write a message, and Python shows it with the error; for example, `assert fare(17) == 20, fare(17)` shows which price the function actually returned.\n\nA check of one case, which data to give a function and which result to expect from it, is called a **test**. The line `assert fare(17) == 20` is a test: it gives the function the age 17 and expects 20.',
    ),
    code('assert-play', ASSERT_PLAY, { step: 'try' }),
    inQuiz('assert-check', [ASSERT_PREDICT.id], 'try'),
    text(
      'edges',
      'Какие случаи проверять? Ошибки в программах прячутся там, где поведение меняется: на границах тарифов, на последнем трамвае, в полночь. Ошибка на единицу, которую мы видели в модуле 5, тоже возникает на границе: если написать `<` вместо `<=`, ответ изменится ровно в одной точке. Поэтому тесты пишут прежде всего для значений на самой границе и рядом с ней: для тарифа это 6 и 7, 17 и 18, 64 и 65. Кроме границ, стоит проверить крайние случаи: ноль, пустые данные и отрицательные числа, если они возможны.\n\nДаже много пройденных тестов не доказывают, что функция верна: тест проверяет только записанные в нём случаи. Но хорошие тесты делают ошибку маловероятной и сразу ловят её, когда кто-то перепишет функцию.',
      'Which cases should be checked? Mistakes in programs hide where the behaviour changes: at the edges of fares, at the last tram, at midnight. The off-by-one error we saw in module 5 also happens at an edge: `<` instead of `<=` changes the answer at exactly one point. So tests are written first of all for values right at the edge and next to it: for the fare these are 6 and 7, 17 and 18, 64 and 65. Besides edges, it is worth checking the extreme cases: zero, empty data, negative numbers if they are possible.\n\nEven many passed tests do not prove that a function is correct: a test checks only the cases written in it. But good tests make a mistake unlikely and catch it at once when someone rewrites the function.',
    ),
    inQuiz('edge-check', [EDGE_MCQ.id], 'explain'),
    text(
      'mutation-intro',
      'Как понять, что тесты хороши? Для этого их проверяют на неверных версиях функции: хороший набор тестов пропускает верную версию и ловит каждую неверную. В следующем задании так и устроена проверка. Вы пишете функцию `test_fare(f)`, которая получает функцию тарифа параметром `f` и проверяет её через `assert`, а проверка передаёт ей сначала верный тариф, а затем несколько неверных.',
      'How can you tell that tests are good? Check them on wrong versions of the function: a good set of tests lets the correct version pass and catches every wrong one. The check of the next task works that way. You write a function `test_fare(f)` that takes a fare function as the parameter `f` and checks it with `assert`, and the check gives it first the correct fare and then several wrong ones.',
      'practice',
    ),
    code('test-fare', TEST_FARE, { step: 'practice' }),
    ...more(
      text(
        'exceptions',
        'Не всякая ошибка возникает по вине программиста. Пассажир может набрать на табло возраста `abc`, и тогда `int("abc")` завершится ошибкой `ValueError`. Ошибка во время выполнения называется **исключением**: она прерывает обычный ход программы, и если её не перехватить, программа останавливается и печатает сообщение об ошибке.\n\nПерехватить исключение позволяет конструкция `try`/`except`. Python выполняет строки под `try`, и если в них возникает исключение названного типа, он не останавливает программу, а переходит к строкам под `except`. Перехватывать стоит только те исключения, которые вы ожидаете и знаете, как обработать, например неверный ввод в этом примере. Ошибку в собственной логике перехватывать не нужно: её нужно увидеть и исправить.',
        'Not every error is a programmer’s mistake. A passenger may enter `abc` as the age on the screen, and then `int("abc")` ends with a `ValueError`. An error during the run is called an **exception**: it interrupts the normal course of the program, and if it is not caught, the program stops and prints an error message.\n\nThe `try`/`except` construct lets you catch an exception. Python runs the lines under `try`, and if an exception of the named type happens in them, it does not stop the program but goes to the lines under `except`. Catch only the exceptions you expect and know how to handle, like bad input here. A mistake in your own logic should not be caught: it should be seen and fixed.',
      ),
      inQuiz('try-check', [TRY_PREDICT.id], 'try'),
      code('read-age', READ_AGE, { step: 'practice' }),
    ),
  ],
};

// ── lab ──

const lab: Lesson = {
  id: 'csintro.m06.lab-timetable',
  block: 'csintro',
  title: bi('Лабораторная: расписание трамваев', 'Lab: the tram timetable'),
  summary: bi(
    'Вы пишете пять функций расписания по их строкам документации, а затем тесты, которые ловят три подложенные неверные реализации.',
    'You write five timetable functions from their docstrings, and then tests that catch three planted wrong implementations.',
  ),
  introduces: [],
  uses: ['csintro.function', 'csintro.docstring', 'csintro.decomposition', 'csintro.abstraction', 'csintro.assert', 'csintro.test-case', 'csintro.while-loop'],
  tier: 'core',
  minutes: 45,
  sources: both(DOC.docstrings, DOC.assert, DOC.composingFns),
  sections: [
    text(
      'brief',
      'Депо заказало новое табло для всех остановок линии. Программа табло уже написана, но ей нужны пять функций, и для каждой известно только то, что сказано в её строке документации: что функция получает и что возвращает. Так выглядит обычная работа программиста: другая команда пользуется вашими функциями, полагаясь на описание, и не читает их тела.\n\nВ первом редакторе напишите тела пяти функций. Во втором напишите тесты к трём из них. Тесты проверяются так же, как в уроке о тестах: сначала на верных реализациях, затем на подложенных неверных, и каждая неверная должна быть поймана.',
      'The depot has ordered a new screen for all stops of the line. The screen program is already written, but it needs five functions, and for each of them only what its docstring says is known: what the function takes and what it returns. This is ordinary programming work: another team uses your functions relying on the description and does not read their bodies.\n\nIn the first editor, write the bodies of the five functions. In the second, write tests for three of them. The tests are checked as in the lesson on tests: first on correct implementations, then on planted wrong ones, and each wrong one must be caught.',
      'hook',
    ),
    code('functions', LAB_FUNCTIONS, { step: 'practice' }),
    text(
      'tests-intro',
      'Теперь представьте, что функции пишет другая команда, а вы отвечаете за проверку. Ваши тесты будут запускать на каждой новой версии, поэтому они должны пропускать верную работу и останавливать неверную. Подумайте, где в каждой функции проходит граница: например, пассажир пришёл ровно к отправлению, число минут меньше десяти или поездка идёт через полночь.',
      'Now imagine that another team writes the functions and you are responsible for checking them. Your tests will be run on every new version, so they must let correct work through and stop wrong work. Think about where the edge lies in each function: a passenger who comes exactly at a departure, minutes below ten, a ride across midnight.',
      'practice',
    ),
    code('tests', LAB_TESTS, { step: 'practice' }),
  ],
};

// ── final ──

const final: Lesson = {
  id: 'csintro.m06.final',
  block: 'csintro',
  title: bi('Итоги модуля 6', 'Module 6 summary'),
  summary: bi('Пять вопросов по функциям, стеку вызовов, абстракции и тестам перед экзаменом модуля.', 'Five questions on functions, the call stack, abstraction and tests before the module exam.'),
  introduces: [],
  uses: ['csintro.function', 'csintro.return-value', 'csintro.call-stack', 'csintro.local-scope', 'csintro.abstraction', 'csintro.test-case'],
  tier: 'core',
  minutes: 15,
  sources: both(DOC.defining, DOC.execModel, DOC.assert),
  sections: [
    text(
      'recap',
      'В этом модуле повторяющаяся работа получила имена. Функция получает аргументы в свои параметры и возвращает значение в место вызова, а `print` только показывает значение человеку. Каждый вызов работает в своём кадре, кадры складываются в стек вызовов, и поэтому одинаковые имена в разных функциях не мешают друг другу. Большую программу делят на функции, каждая из которых делает одно дело, а пользуются функцией, зная только то, что она делает. Тесты на границах ловят ошибки, когда функцию переписывают.\n\nПеред экзаменом проверьте себя: вопросы ниже касаются всех частей модуля.',
      'In this module repeated work got names. A function takes arguments into its parameters and returns a value to the place of the call, while `print` only shows a value to a person. Each call works in its own frame, frames pile up into the call stack, and that is why the same names in different functions do not get in each other’s way. A large program is split into functions, each doing one thing, and a function is used by knowing only what it does. Tests at the edges catch mistakes when a function is rewritten.\n\nBefore the exam, check yourself: the questions below cover all parts of the module.',
      'review',
    ),
    quiz('final', [FINAL_SHADOW.id, FINAL_PRINT.id, FINAL_CALL_ORDER.id, FINAL_TESTS_MCQ.id, FINAL_SCOPE_MCQ.id]),
  ],
};

export const M06_CORE_LESSONS: Lesson[] = [functions, callStack, decomposition, testing];
export const M06_LAB: Lesson = lab;
export const M06_FINAL: Lesson = final;
