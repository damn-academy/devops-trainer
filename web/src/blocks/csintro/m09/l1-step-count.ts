// Lesson 9.1 «Считаем шаги» (csintro.step-count): the module's situation (a
// reconciliation that takes 12 seconds on a thousand items and more than a
// day on a hundred thousand), steps counted by hand and by the measuring
// panel, the input size, the best and the worst case; the average case is
// the plus part. Searching a shelf box by box is the running example; its
// name comes in lesson 9.3.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, predict, quiz, text } from '../shared';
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

/** Asked right after the learner has run the search: why a missing code costs as much as the last one. */
export const STEPS_WHY = mcq('csintro.m09.q1-why', bi('Почему для кода 7 функция открыла столько же коробок, сколько для кода 16, который лежит последним?', 'Why did the function open as many boxes for the code 7 as for the code 16, which lies last?'),
  options(
    [bi('Кода 7 на полке нет, а убедиться в этом можно, только открыв все коробки', 'The code 7 is not on the shelf, and the only way to be sure is to open every box'), bi('Да: отсутствие кода можно доказать, только просмотрев всю полку, поэтому такой поиск стоит столько же, сколько поиск последнего кода.', 'Yes: a missing code can be proved only by looking at the whole shelf, so such a search costs as much as a search for the last code.')],
    [bi('Функция всегда открывает все коробки', 'The function always opens every box'), bi('Для кода 42 функция открыла одну коробку: она останавливается, как только нашла код.', 'For the code 42 the function opened one box: it stops as soon as it finds the code.')],
    [bi('Код 7 тоже лежит в последней коробке', 'The code 7 also lies in the last box'), bi('В последней коробке лежит 16, а кода 7 на полке нет совсем.', 'The last box holds 16, and the code 7 is not on the shelf at all.')],
  ), { concepts: ['csintro.step-count', 'csintro.worst-case'] });

/** Asked right after the measuring panel, instead of an analysis that would give the answer away. */
export const MEASURE_WHY = mcq('csintro.m09.q1-measure', bi('Посмотрите на замер, когда кода на полке нет. Что происходит с числом шагов, когда полка становится вдвое длиннее?', 'Look at the measurement when the code is not on the shelf. What happens to the step count when the shelf becomes twice as long?'),
  options(
    [bi('Шагов становится примерно вдвое больше', 'The steps roughly double'), bi('Да: без кода функция открывает все коробки, и шагов на одну больше, чем коробок. Это худший случай, и он растёт вместе с n.', 'Yes: without the code the function opens every box, and there is one step more than there are boxes. This is the worst case, and it grows in step with n.')],
    [bi('Число шагов не меняется', 'The step count does not change'), bi('Так ведёт себя только случай, когда код лежит первым: там два шага при любой длине полки.', 'Only the case with the code first behaves like this: it takes two steps for any shelf length.')],
    [bi('Шагов становится вчетверо больше', 'The steps quadruple'), bi('Вчетверо шаги росли бы у двух вложенных циклов. Здесь цикл один, и он проходит полку один раз.', 'The steps would quadruple with two nested loops. Here there is one loop, and it goes over the shelf once.')],
  ), { concepts: ['csintro.step-count', 'csintro.worst-case'] });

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
      'Скрипт склада сверял тысячу товаров за 12 секунд, а когда товаров стало сто тысяч, он не закончил работу и к следующему вечеру: данных стало в сто раз больше, а работы — в десять тысяч раз. Этот модуль учит предсказывать такое до запуска, считая шаги программы. Начнём с поиска кода на полке.',
      'The warehouse script reconciled a thousand items in 12 seconds, and when there were a hundred thousand it had not finished by the next evening: a hundred times more data made ten thousand times more work. This module teaches you to predict such things before a run by counting a program’s steps. We start with a search for a code on a shelf.',
      'hook'),
    code('steps-run', STEPS_RUN),
    quiz('steps-why', [STEPS_WHY.id]),
    text('steps',
      'Секунды зависят от машины, а число действий программы — нет. Поэтому стоимость алгоритма описывают **числом шагов**: сколько раз повторяется тело самого частого цикла. Число шагов зависит от того, сколько данных: длину полки, списка или числа товаров называют **размером входа** и обозначают буквой n. При одном и том же n шаги зависят ещё и от того, какие данные. Вход, на котором алгоритм делает больше всего шагов, называют **худшим случаем**: для поиска по очереди это код в последней коробке или код, которого нет, и оба требуют n шагов. Оценки обычно дают для худшего случая, потому что он гарантирует, что на любом входе такого размера программа не будет медленнее.',
      'Seconds depend on the machine, while the number of a program’s actions does not. That is why the cost of an algorithm is described by its **step count**: how many times the body of the most frequent loop repeats. The step count depends on how much data there is: the length of the shelf, of the list or the number of items is called the **input size** and written with the letter n. For the same n the steps also depend on which data it is. The input on which an algorithm takes the most steps is called the **worst case**: for a search box by box it is a code in the last box or a code that is missing, and both take n steps. Estimates are usually given for the worst case, because it guarantees that the program is not slower on any input of that size.',
      'explain'),
    ...more(
      text('steps-more',
        'Простое действие — это сравнение, сложение, присваивание, обращение к элементу списка по номеру: каждое из них машина выполняет за небольшое и примерно одинаковое время, поэтому считать каждое сложение не нужно. В лучшем случае код лежит в первой коробке, и хватает одного шага, но оценка по лучшему случаю ничего не обещает, потому что везёт не всегда.',
        'A simple action is a comparison, an addition, an assignment, a look-up of a list element by its position: the machine performs each in a short and roughly equal time, so there is no need to count every addition. In the best case the code lies in the first box and one step is enough, but an estimate by the best case promises nothing, since you are not always lucky.'),
    ),
    text('measure-intro',
      'На большой полке шаги руками не посчитать, и это делает панель замера: она запускает функцию на полках растущего размера. Выберите, где лежит искомый код, нажмите «Замерить» и посмотрите, как растёт число шагов, когда полка становится вдвое длиннее.',
      'On a big shelf the steps cannot be counted by hand, and the measuring panel does it: it runs the function on shelves of growing size. Choose where the wanted code lies, press Measure and see how the step count grows when the shelf becomes twice as long.', 'look'),
    measured('measure-find', MEASURE_FIND, MEASURE_FIND_PROPS, 'look'),
    quiz('measure-check', [MEASURE_WHY.id]),
    ...more(
      text('measure-meaning',
      'Когда код лежит первым, шагов два при любом размере полки: один вызов функции и одно повторение цикла. Когда код последний или его нет, шагов на одну больше, чем коробок, и при удвоении полки их становится вдвое больше. Худший случай растёт вместе с n, и его вы будете оценивать дальше.',
      'When the code lies first, there are two steps for any shelf size: one call of the function and one repetition of the loop. When the code is last or missing, there is one step more than there are boxes, and when the shelf doubles, so do the steps. The worst case grows in step with n, and it is the worst case you will be estimating from now on.',
      'explain')),
    ...more(
      text('measure-more',
        'Панель замеряет ту версию функции `find`, которая сейчас написана в редакторе, поэтому функцию можно изменить и замерить снова. Для кода в случайном месте точки прыгают, но в среднем шагов около половины полки.',
        'The panel measures the version of the function `find` that is written in the editor now, so you can change the function and measure it again. For a code in a random place the points jump about, but on average the steps come to about half the shelf.'),
      text('average',
        'Кроме худшего и лучшего, бывает **средний случай** — среднее число шагов по всем входам заданного размера. Чтобы его посчитать, нужно знать, как часто встречается каждый вход. Если искомый код всегда есть на полке и с равной вероятностью лежит в любой из n коробок, поиск по очереди открывает в среднем (1 + 2 + … + n) / n = (n + 1) / 2 коробок, то есть около половины полки. Если же код часто отсутствует, среднее приближается к n. Поэтому средний случай всегда указывают вместе с предположением о данных, а худший случай ни в каких предположениях не нуждается.',
        'Besides the worst and the best, there is the **average case**: the average number of steps over all inputs of a given size. To work it out, you need to know how often each input occurs. If the wanted code is always on the shelf and is equally likely to lie in any of the n boxes, a search box by box opens on average (1 + 2 + … + n) / n = (n + 1) / 2 boxes, that is, about half the shelf. If the code is often missing, the average comes close to n. That is why the average case is always stated together with an assumption about the data, while the worst case needs no assumptions.'),
    ),
    text('practice-intro',
      'Теперь напишите похожую функцию сами по образцу функции `find`: её заготовка уже содержит цикл и подписанные шаги. Затем проверьте её худший случай. Проверка сначала сравнит её ответы с эталоном на случайных списках цен, а потом подаст списки, где дорогих товаров нет вовсе, и посчитает шаги.',
      'Now write a similar function yourself, following the function `find`: its starter already holds the loop and the steps written as comments. Then check its worst case. The check first compares its answers with a reference on random price lists, then gives it lists with no expensive items at all and counts the steps.',
      'practice'),
    code('first-over', FIRST_OVER, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
