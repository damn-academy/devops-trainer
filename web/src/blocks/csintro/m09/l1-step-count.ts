// Lesson 9.1 «Считаем шаги» (csintro.step-count): the module's situation (a
// reconciliation that takes 12 seconds on a thousand items and more than a
// day on a hundred thousand), steps counted by hand and by the measuring
// panel, the input size, the best and the worst case; the average case is
// the plus part. Searching a shelf box by box is the running example; its
// name comes in lesson 9.3.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, more, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { FIRST_OVER, MEASURE_FIND, MEASURE_FIND_PROPS, STEPS_RUN, measured } from './tasks';
import { uses } from './uses';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m09.q1-worst', bi('На полке 1000 коробок, и функция ищет код, открывая коробки по очереди с первой. Сколько коробок она откроет в худшем случае?', 'A shelf holds 1000 boxes, and the function looks for a code by opening the boxes one by one from the first. How many boxes will it open in the worst case?'),
    options(
      [bi('1000', '1000'), bi('Худший случай — код в последней коробке или кода нет вовсе: тогда функция открывает все 1000 коробок.', 'The worst case is a code in the last box or no code at all: then the function opens all 1000 boxes.')],
      [bi('500', '500'), bi('Около 500 коробок функция открывает в среднем, если код есть и лежит в случайном месте. Худший случай хуже среднего.', 'About 500 boxes is what the function opens on average, if the code is there and lies in a random place. The worst case is worse than the average.')],
      [bi('1', '1'), bi('Одну коробку функция откроет в лучшем случае, когда код лежит первым. Оценка по лучшему случаю ничего не гарантирует.', 'One box is the best case, when the code lies first. An estimate by the best case guarantees nothing.')],
    ), { concepts: ['csintro.worst-case', 'csintro.input-size'] }),
  predict('csintro.m09.q1-predict', ask,
    'def steps_to_find(shelf, code):\n    steps = 0\n    for box in shelf:\n        steps = steps + 1\n        if box == code:\n            return steps\n    return steps\n\n\nprint(steps_to_find([5, 3, 9, 3], 3))\nprint(steps_to_find([5, 3, 9, 3], 4))\n',
    {
      options: options(
        ['2\n4', bi('Код 3 впервые встречается во второй коробке, и функция сразу возвращает 2. Кода 4 на полке нет, поэтому она открывает все четыре коробки.', 'The code 3 first appears in the second box, and the function returns 2 at once. The code 4 is not on the shelf, so it opens all four boxes.')],
        ['4\n4', bi('Функция возвращает число шагов, как только нашла код, и не доходит до второй тройки.', 'The function returns the step count as soon as it finds the code and does not reach the second 3.')],
        ['2\n0', bi('Если кода нет, цикл проходит всю полку, и `steps` к концу равно 4, а не 0.', 'If the code is missing, the loop goes over the whole shelf, and `steps` is 4 at the end, not 0.')],
      ),
      concepts: ['csintro.step-count'],
    }),
  mcq('csintro.m09.q1-size', bi('Скрипт сверяет учётную книгу склада со списком отсканированных кодов. Что разумно взять за размер входа n?', 'A script reconciles the warehouse ledger with the list of scanned codes. What is a sensible choice for the input size n?'),
    options(
      [bi('Число товаров в книге (и сканов в списке)', 'The number of items in the ledger (and of scans in the list)'), bi('Да: от длины списков зависит, сколько раз выполнятся циклы скрипта.', 'Yes: the length of the lists decides how many times the script’s loops run.')],
      [bi('Число строк в тексте скрипта', 'The number of lines in the script'), bi('Длина программы не меняется от запуска к запуску, а число шагов меняется вместе с данными.', 'The length of the program stays the same from run to run, while the step count changes with the data.')],
      [bi('Самый большой код товара', 'The largest item code'), bi('Величина кода не влияет на то, сколько раз повторяются циклы: важно, сколько кодов, а не какие они.', 'The size of a code does not affect how many times the loops repeat: what matters is how many codes there are, not which.')],
    ), { concepts: ['csintro.input-size'] }),
];

export const L1: Lesson = {
  id: 'csintro.step-count',
  block: 'csintro',
  title: bi('Считаем шаги', 'Counting steps'),
  summary: bi(
    'Скрипт сверки остатков, которому хватает 12 секунд на тысяче товаров, на ста тысячах работает больше суток. Урок учит считать шаги программы, а не секунды: вы посчитаете их руками, затем замерите поиск на полках растущего размера и увидите лучший и худший случаи.',
    'A stock reconciliation script that needs 12 seconds for a thousand items runs for more than a day on a hundred thousand. The lesson teaches you to count a program’s steps rather than seconds: you count them by hand, then measure a search on shelves of growing size and see the best and the worst cases.'),
  introduces: ['csintro.step-count', 'csintro.input-size', 'csintro.worst-case', 'csintro.average-case'],
  uses: uses('algorithm', 'for-loop', 'while-loop', 'function', 'return-value', 'list', 'index'),
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pySeqOps], en: [R.pySeqOps] },
  sections: [
    text('situation',
      'На складе Брегенца-на-Лете каждый вечер сверяют остатки: скрипт сравнивает учётную книгу со сканами, которые кладовщики сделали за день. Пока товаров была тысяча, скрипт работал 12 секунд, и никто о нём не думал. Потом склад принял товары трёх соседних магазинов, позиций стало сто тысяч, и скрипт не закончил работу ни к утру, ни к следующему вечеру. Данных стало в сто раз больше, а скрипт стал работать дольше примерно в десять тысяч раз.\n\nЭтот модуль учит предсказывать такие вещи до запуска. Для этого время программы измеряют не секундами, а шагами, и в первом уроке вы научитесь их считать.',
      'At the warehouse of Bregenz-on-Lethe the stock is reconciled every evening: a script compares the ledger with the scans the storekeepers made during the day. While there were a thousand items, the script ran for 12 seconds, and nobody thought about it. Then the warehouse took over the goods of three neighbouring shops, the number of items grew to a hundred thousand, and the script had not finished by the next morning, nor by the next evening. There was a hundred times more data, while the script ran about ten thousand times longer.\n\nThis module teaches you to predict such things before a run. For this, a program’s time is measured not in seconds but in steps, and in the first lesson you learn to count them.',
      'hook'),
    text('steps',
      'Секунды зависят от машины: тот же скрипт на новом ноутбуке идёт быстрее, чем на старом, а в браузере медленнее, чем в терминале. Число действий, которые выполняет программа, от машины не зависит. Поэтому стоимость алгоритма описывают **числом шагов** — сколько простых действий он выполняет на заданном входе. Простое действие — это сравнение, сложение, присваивание, обращение к элементу списка по номеру: каждое из них машина выполняет за небольшое и примерно одинаковое время.\n\nСчитать каждое сложение не нужно: достаточно понять, сколько раз повторяется тело самого частого цикла. В программе ниже функция ищет код на полке, открывая коробки по очереди с первой, и сама считает, сколько коробок открыла. Предскажите, что она напечатает в трёх строках, а потом запустите программу и пройдите её кнопкой «По шагам».',
      'Seconds depend on the machine: the same script runs faster on a new laptop than on an old one, and slower in a browser than in a terminal. The number of actions a program performs does not depend on the machine. That is why the cost of an algorithm is described by its **step count**: how many simple actions it performs on a given input. A simple action is a comparison, an addition, an assignment, a look-up of a list element by its position: the machine performs each of them in a short and roughly equal time.\n\nThere is no need to count every addition: it is enough to understand how many times the body of the most frequent loop repeats. In the program below a function looks for a code on a shelf by opening the boxes one by one from the first, and counts for itself how many boxes it has opened. Predict what it prints on its three lines, then run the program and walk through it with Step by step.',
      'explain'),
    code('steps-run', STEPS_RUN),
    text('cases',
      'Код 42 лежит в первой коробке, и поиск закончился за один шаг. Код 16 лежит в последней коробке, и понадобилось восемь шагов. Кода 7 на полке нет, и поиск тоже открыл все восемь коробок, потому что убедиться в отсутствии кода можно, только просмотрев всё. Значит, число шагов зависит не только от программы, но и от входа.\n\nВо-первых, оно зависит от того, сколько данных: на полке из тысячи коробок шагов будет больше, чем на полке из восьми. Это количество называют **размером входа** и обозначают буквой n: длина списка, число товаров, число коробок. Во-вторых, при одном и том же n шаги зависят от того, какие данные: где лежит искомый код и есть ли он на полке.\n\nВход, на котором алгоритм делает больше всего шагов при заданном n, называют **худшим случаем**. Для поиска по очереди это код в последней коробке или код, которого нет: в обоих случаях нужно n шагов. В лучшем случае код лежит в первой коробке, и хватает одного шага. Оценки обычно дают по худшему случаю, потому что такая оценка гарантирует: медленнее программа не будет ни на каком входе такого размера. Оценка по лучшему случаю ничего не обещает, ведь везёт не всегда.',
      'The code 42 lies in the first box, and the search finished in one step. The code 16 lies in the last, and eight steps were needed. The code 7 is not on the shelf, and the search also opened all eight boxes, because the only way to be sure a code is missing is to look at everything. So the step count depends not only on the program but also on the input.\n\nFirst, it depends on how much data there is: a shelf of a thousand boxes takes more steps than a shelf of eight. This amount is called the **input size** and is written with the letter n: the length of a list, the number of items, the number of boxes. Second, for the same n the steps depend on which data it is: where the wanted code lies and whether it is there at all.\n\nThe input on which an algorithm takes the most steps for a given n is called the **worst case**. For a search box by box it is a code in the last box or a code that is missing: both take n steps. In the best case the code lies in the first box, and one step is enough. Estimates are usually given for the worst case, because it guarantees that the program will not be slower on any input of that size. An estimate by the best case promises nothing, since you are not always lucky.',
      'explain'),
    text('measure-intro',
      'Считать шаги руками на полке из восьми коробок легко, а на полке из шестнадцати тысяч уже нет. Для этого у редактора есть панель замера: она запускает выбранную функцию на входах растущего размера и считает за неё шаги. Шагом панель считает каждое повторение цикла и каждый вызов функции, то есть то же, что вы считали выше. Выберите, где лежит искомый код, нажмите «Замерить» и посмотрите на точки: как растёт число шагов, когда полка становится вдвое длиннее.',
      'Counting steps by hand on a shelf of eight boxes is easy, but on a shelf of sixteen thousand it is not. For this the editor has a measuring panel: it runs the chosen function on inputs of growing size and counts the steps for you. The panel counts as a step every repetition of a loop and every call of a function, that is, the same things you counted above. Choose where the wanted code lies, press Measure and look at the points: how the step count grows when the shelf becomes twice as long.',
      'look'),
    measured('measure-find', MEASURE_FIND, MEASURE_FIND_PROPS, 'look'),
    howto('measure-howto',
      'Переключатель «Где лежит искомое» выбирает, какой вход панель подаст функции `find`: код первым на полке, в случайном месте, последним или код, которого на полке нет. Кнопка «Замерить» запускает функцию на полках из 1000, 2000, 4000, 8000 и 16 000 коробок. На графике по горизонтали отложен размер полки, по вертикали — число шагов, а таблица под ним показывает те же числа и во сколько раз шагов стало больше по сравнению с полкой вдвое короче. Функцию в редакторе можно менять: панель замеряет ту версию, которая сейчас написана.',
      'The switch “Where the wanted item lies” chooses which input the panel gives the function `find`: the code first on the shelf, in a random place, last, or a code that is not on the shelf. The Measure button runs the function on shelves of 1000, 2000, 4000, 8000 and 16,000 boxes. On the chart the shelf size runs across and the step count runs up, and the table under it shows the same numbers and how many times more steps there were than on a shelf half as long. You may change the function in the editor: the panel measures the version that is written now.'),
    text('measure-meaning',
      'Когда код лежит первым, шагов два при любом размере полки: один вызов функции и одно повторение цикла. Когда код последний или его нет, шагов на одну больше, чем коробок, и при удвоении полки их становится вдвое больше. Для кода в случайном месте точки прыгают, но в среднем шагов около половины полки. Худший случай растёт вместе с n, и его вы будете оценивать дальше.',
      'When the code lies first, there are two steps for any shelf size: one call of the function and one repetition of the loop. When the code is last or missing, there is one step more than there are boxes, and when the shelf doubles, so do the steps. For a code in a random place the points jump about, but on average the steps come to about half the shelf. The worst case grows in step with n, and it is the worst case you will be estimating from now on.',
      'explain'),
    ...more(
      text('average',
        'Кроме худшего и лучшего, бывает **средний случай** — среднее число шагов по всем входам заданного размера. Чтобы его посчитать, нужно знать, как часто встречается каждый вход. Если искомый код всегда есть на полке и с равной вероятностью лежит в любой из n коробок, поиск по очереди открывает в среднем (1 + 2 + … + n) / n = (n + 1) / 2 коробок, то есть около половины полки. Если же код часто отсутствует, среднее приближается к n. Поэтому средний случай всегда указывают вместе с предположением о данных, а худший случай ни в каких предположениях не нуждается.',
        'Besides the worst and the best, there is the **average case**: the average number of steps over all inputs of a given size. To work it out, you need to know how often each input occurs. If the wanted code is always on the shelf and is equally likely to lie in any of the n boxes, a search box by box opens on average (1 + 2 + … + n) / n = (n + 1) / 2 boxes, that is, about half the shelf. If the code is often missing, the average comes close to n. That is why the average case is always stated together with an assumption about the data, while the worst case needs no assumptions.'),
    ),
    text('practice-intro',
      'Теперь напишите функцию сами и проверьте её худший случай. Проверка сначала сравнит её ответы с эталоном на случайных списках цен, а потом подаст списки, где дорогих товаров нет вовсе, и посчитает шаги.',
      'Now write a function yourself and check its worst case. The check first compares its answers with a reference on random price lists, then gives it lists with no expensive items at all and counts the steps.',
      'practice'),
    code('first-over', FIRST_OVER, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
