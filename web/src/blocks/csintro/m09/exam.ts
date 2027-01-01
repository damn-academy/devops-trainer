// The exam of module 9 (csintro.exam.m09): binary search with hidden tests
// and a cap on the elements looked at (critical, 30), the growth rate by
// the code (20), a linear rewrite with a dictionary (20), a time forecast
// from the growth rate (10), the worst case (10) and the module bisect from
// the documentation (beyond, 10), plus an "explain" question. Every task
// has alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options } from '../shared';
import { FRAGMENTS, growthItem } from './final';
import { EXAM_BETWEEN, EXAM_BS_FIND, EXAM_BS_LOWER, EXAM_COMMON, EXAM_INSORT, EXAM_REPEAT } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  growthItem('csintro.exam.m09.e-growth-a', FRAGMENTS[1]),
  growthItem('csintro.exam.m09.e-growth-b', FRAGMENTS[2]),
  mcq('csintro.exam.m09.e-time-a', bi('Программа с порядком роста n² обрабатывает 5000 заказов за 2 секунды. Сколько примерно она будет обрабатывать 20 000 заказов?', 'A program with growth rate n² processes 5000 orders in 2 seconds. About how long will it take for 20,000 orders?'),
    options(
      [bi('32 секунды', '32 seconds'), bi('n выросло в 4 раза, n² — в 16 раз, и 2 с · 16 = 32 с.', 'n grew 4 times, n² grew 16 times, and 2 s · 16 = 32 s.')],
      [bi('8 секунд', '8 seconds'), bi('Так выросло бы время линейной программы. У квадратичной программы время растёт как квадрат роста n.', 'That is how a linear program’s time would grow. A quadratic one’s time grows as the square of the growth of n.')],
      [bi('4 секунды', '4 seconds'), bi('Время не растёт на столько, на сколько выросло n: n выросло вчетверо, а не вдвое, и рост квадратичный.', 'The time does not grow by as much as n did: n grew four times, not twice, and the growth is quadratic.')],
    ), { concepts: ['csintro.growth-rate'] }),
  mcq('csintro.exam.m09.e-time-b', bi('Программа с порядком роста n обрабатывает 10 000 строк журнала за 3 секунды. Сколько примерно она будет обрабатывать 100 000 строк?', 'A program with growth rate n processes 10,000 log lines in 3 seconds. About how long will it take for 100,000 lines?'),
    options(
      [bi('30 секунд', '30 seconds'), bi('n выросло в 10 раз, и при линейном росте время тоже выросло в 10 раз.', 'n grew 10 times, and with linear growth the time grew 10 times too.')],
      [bi('300 секунд', '300 seconds'), bi('Время выросло бы в сто раз, если бы рост был квадратичным.', 'A hundredfold growth of the time would come with quadratic growth.')],
      [bi('3 секунды', '3 seconds'), bi('Время не зависело бы от n только при O(1), а здесь каждая строка обрабатывается отдельно.', 'The time would not depend on n only with O(1), while here every line is processed separately.')],
    ), { concepts: ['csintro.growth-rate'] }),
  mcq('csintro.exam.m09.e-worst-a', bi('Функция проверяет, есть ли в списке из n цен хотя бы одна отрицательная, просматривая цены по очереди и останавливаясь на первой отрицательной. Какой вход — худший случай?', 'A function checks whether a list of n prices has at least one negative price by going through the prices one by one and stopping at the first negative one. Which input is the worst case?'),
    options(
      [bi('Список, где отрицательных цен нет вовсе или единственная стоит последней', 'A list with no negative prices at all, or with the only one last'), bi('Тогда функция просматривает все n цен, прежде чем ответить.', 'Then the function looks at all n prices before answering.')],
      [bi('Список, где первая цена отрицательная', 'A list whose first price is negative'), bi('Это лучший случай: функция останавливается на первом же элементе.', 'This is the best case: the function stops at the very first element.')],
      [bi('Пустой список', 'An empty list'), bi('На пустом списке функции нечего просматривать, это самый быстрый вход.', 'On an empty list the function has nothing to look at; this is the fastest input.')],
    ), { concepts: ['csintro.worst-case'] }),
  mcq('csintro.exam.m09.e-worst-b', bi('Почему оценки времени программ обычно дают по худшему случаю, а не по лучшему?', 'Why are estimates of a program’s time usually given for the worst case rather than the best?'),
    options(
      [bi('Худший случай гарантирует, что ни на одном входе такого размера программа не будет медленнее', 'The worst case guarantees that on no input of that size will the program be slower'), bi('Да: на такую оценку можно опереться, а лучший случай бывает, только когда повезёт.', 'Yes: such an estimate can be relied on, while the best case happens only with luck.')],
      [bi('Худший случай встречается чаще всех остальных', 'The worst case occurs more often than all the others'), bi('Худший случай может встречаться редко; его берут не за частоту, а за гарантию.', 'It may be rare; it is taken not for its frequency but for its guarantee.')],
      [bi('Лучший случай нельзя посчитать', 'The best case cannot be worked out'), bi('Лучший случай считается так же легко, но он ничего не обещает.', 'The best case is just as easy to work out; it simply promises nothing.')],
    ), { concepts: ['csintro.worst-case'] }),
];

export const EXAM_TASKS = [EXAM_BS_FIND, EXAM_BS_LOWER, EXAM_COMMON, EXAM_REPEAT, EXAM_BETWEEN, EXAM_INSORT];

const quizTask = (id: string, pool: string, weight: number): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M09: Exam = {
  id: 'csintro.exam.m09',
  block: 'csintro',
  title: bi('Экзамен модуля 9', 'Module 9 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы оценить программу до запуска: написать двоичный поиск, определить порядок роста по коду, убрать скрытый цикл с помощью словаря, предсказать время по порядку роста и назвать худший случай. Код пишется в редакторах над списком заданий, и проверка запускает его на скрытых тестах и считает операции, поэтому решение, подогнанное под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по документации Python. Двоичный поиск обязателен: без него экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can estimate a program before running it: write binary search, find the growth rate from code, remove a hidden loop with a dictionary, predict the time from the growth rate and name the worst case. Code is written in the editors above the list of tasks, and the check runs it on hidden tests and counts operations, so a solution fitted to an example will not pass. One task goes beyond the course: you solve it from the Python documentation. Binary search is required: without it the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_BS_FIND, { weight: 30, critical: true, pool: 'bs', prompt: EXAM_BS_FIND.prompt, concepts: ['csintro.binary-search'] }),
    examTask(EXAM_BS_LOWER, { weight: 30, critical: true, pool: 'bs', prompt: EXAM_BS_LOWER.prompt, concepts: ['csintro.binary-search'] }),
    quizTask('csintro.exam.m09.e-growth-a', 'growth', 20),
    quizTask('csintro.exam.m09.e-growth-b', 'growth', 20),
    examTask(EXAM_COMMON, { weight: 20, pool: 'dict', prompt: EXAM_COMMON.prompt, concepts: ['csintro.step-count', 'csintro.growth-rate'] }),
    examTask(EXAM_REPEAT, { weight: 20, pool: 'dict', prompt: EXAM_REPEAT.prompt, concepts: ['csintro.step-count', 'csintro.growth-rate'] }),
    quizTask('csintro.exam.m09.e-time-a', 'time', 10),
    quizTask('csintro.exam.m09.e-time-b', 'time', 10),
    quizTask('csintro.exam.m09.e-worst-a', 'worst', 10),
    quizTask('csintro.exam.m09.e-worst-b', 'worst', 10),
    examTask(EXAM_BETWEEN, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_BETWEEN.prompt, solutionTokens: ['bisect'] }),
    examTask(EXAM_INSORT, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_INSORT.prompt, solutionTokens: ['bisect'] }),
  ],
  explain: [
    {
      id: 'csintro.m09.x-day',
      prompt: bi('Сверка работает 12 секунд на тысяче товаров и больше суток на ста тысячах. Объясните, почему так получилось и что нужно изменить, чтобы на ста тысячах она работала минуты, а не сутки.', 'A reconciliation runs for 12 seconds on a thousand items and more than a day on a hundred thousand. Explain why this happened and what must change for it to run minutes, not a day, on a hundred thousand.'),
      keyPoints: [
        bi('Для каждого товара сверка просматривает весь список сканов (`in` или `count` по списку), поэтому операций порядка n².', 'For each item the reconciliation looks through the whole list of scans (`in` or `count` on a list), so there are on the order of n² operations.'),
        bi('При росте n в 100 раз n² растёт в 10 000 раз: 12 секунд превращаются примерно в 120 000 секунд, а это больше суток.', 'When n grows 100 times, n² grows 10,000 times: 12 seconds turn into about 120,000 seconds, more than a day.'),
        bi('Нужно посчитать сканы за один проход в словарь и проверять товары по словарю: проверка по словарю не растёт с n, и сверка становится линейной.', 'The scans must be counted in one pass into a dictionary and the items checked against the dictionary: a check against a dictionary does not grow with n, and the reconciliation becomes linear.'),
        bi('Время линейной сверки при росте n в 100 раз растёт примерно в 100 раз, то есть сверка займёт минуты, а не сутки.', 'The time of a linear reconciliation grows about 100 times when n grows 100 times, so the reconciliation takes minutes, not a day.'),
      ],
    },
  ],
};
