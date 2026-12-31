// The exam of module 10 (csintro.exam.m10): a sort written to a
// specification with hidden tests and a cap on comparisons (critical, 30),
// the choice of an algorithm for a situation (critical, 20), the state of a
// list after k steps of a sort (20), the comparison count of a sort (20)
// and list.sort with key and reverse from the documentation (beyond, 10),
// plus an "explain" question. Every task has alternatives, so a retake
// draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { EXAM_KEY_A, EXAM_KEY_B, EXAM_SORT_A, EXAM_SORT_B } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m10.e-choice-a', bi('Список из 200 000 показаний датчиков почти упорядочен по времени: показания приходят с небольшими задержками, и каждое стоит не дальше чем в трёх местах от своего. Встроенной сортировки нет. Какую из сортировок модуля выбрать?', 'A list of 200,000 sensor readings is nearly sorted by time: readings arrive with small delays, and each stands no further than three places from its own. There is no built-in sort. Which of the module’s sorts should be chosen?'),
    options(
      [bi('Сортировку вставками: каждый элемент сдвинется не больше чем на три места', 'Insertion sort: each element moves at most three places'), bi('Да: на элемент приходится не больше четырёх сравнений, всего порядка n.', 'Yes: each element takes at most four comparisons, on the order of n in all.')],
      [bi('Сортировку выбором', 'Selection sort'), bi('Ей нужно n(n − 1)/2, около 20 миллиардов сравнений, на любом порядке.', 'It needs n(n − 1)/2, about 20 billion comparisons, on any order.')],
      [bi('Быструю сортировку с первым опорным', 'Quicksort with the first pivot'), bi('Почти упорядоченный вход — её худший случай: порядка n² сравнений.', 'A nearly sorted input is its worst case: on the order of n² comparisons.')],
    ), { concepts: ['csintro.insertion-sort', 'csintro.quicksort'] }),
  mcq('csintro.exam.m10.e-choice-b', bi('Нужно отсортировать 1 000 000 заказов по номеру магазина — целому числу от 1 до 50. Какой способ сделает меньше всего операций?', 'You need to sort 1,000,000 orders by store number, a whole number from 1 to 50. Which way takes the fewest operations?'),
    options(
      [bi('Сортировка подсчётом по номеру магазина', 'Counting sort by store number'), bi('Да: один проход по заказам и 50 счётчиков, порядка n операций без сравнений.', 'Yes: one pass over the orders and 50 counters, on the order of n operations without comparisons.')],
      [bi('Сортировка слиянием', 'Merge sort'), bi('Она сделает около n · log₂ n ≈ 20 миллионов сравнений, а подсчёту хватит примерно миллиона операций.', 'It makes about n · log₂ n ≈ 20 million comparisons, while counting needs about a million operations.')],
      [bi('Сортировка вставками', 'Insertion sort'), bi('На случайном порядке ей нужно порядка n² сравнений.', 'On a random order it needs on the order of n² comparisons.')],
    ), { concepts: ['csintro.counting-sort', 'csintro.merge-sort'] }),
  predict('csintro.exam.m10.e-steps-a', bi('Что напечатает программа после трёх проходов сортировки выбором?', 'What will the program print after three passes of selection sort?'),
    'xs = [4, 7, 1, 9, 2, 6]\nfor i in range(3):\n    m = i\n    for j in range(i + 1, len(xs)):\n        if xs[j] < xs[m]:\n            m = j\n    xs[i], xs[m] = xs[m], xs[i]\nprint(xs)\n',
    {
      options: options(
        ['[1, 2, 4, 9, 7, 6]', bi('Проход 1 меняет 1 и 4: [1, 7, 4, 9, 2, 6]. Проход 2 меняет 2 и 7: [1, 2, 4, 9, 7, 6]. Проход 3 находит, что 4 уже наименьшее среди оставшихся, и ничего не меняет.', 'Pass 1 swaps 1 and 4: [1, 7, 4, 9, 2, 6]. Pass 2 swaps 2 and 7: [1, 2, 4, 9, 7, 6]. Pass 3 finds that 4 is already the smallest of the rest and changes nothing.')],
        ['[1, 2, 4, 6, 7, 9]', bi('Это полностью упорядоченный список, а проходов три из пяти.', 'This is the fully sorted list, while there are three passes out of five.')],
        ['[1, 2, 4, 7, 9, 6]', bi('Обмен ставит прежний элемент на место найденного наименьшего, а не сдвигает остальные: после второго прохода 7 стоит там, где была 2.', 'A swap puts the old element into the place of the smallest found; it does not shift the rest: after the second pass 7 stands where 2 was.')],
      ),
      concepts: ['csintro.selection-sort'],
    }),
  predict('csintro.exam.m10.e-steps-b', bi('Что напечатает программа после одного уровня слияний: соседние пары сливаются в упорядоченные пары?', 'What will the program print after one level of merges, in which neighbouring pairs merge into sorted pairs?'),
    'xs = [8, 3, 5, 1, 9, 2, 4, 7]\nout = []\nfor k in range(0, len(xs), 2):\n    a, b = xs[k], xs[k + 1]\n    if b < a:\n        out = out + [b, a]\n    else:\n        out = out + [a, b]\nprint(out)\n',
    {
      options: options(
        ['[3, 8, 1, 5, 2, 9, 4, 7]', bi('Пары (8, 3), (5, 1), (9, 2), (4, 7) упорядочиваются каждая по отдельности; между парами порядок пока не наведён.', 'The pairs (8, 3), (5, 1), (9, 2), (4, 7) are each sorted separately; there is no order between the pairs yet.')],
        ['[1, 2, 3, 4, 5, 7, 8, 9]', bi('Это результат всех трёх уровней. После первого уровня упорядочены только пары.', 'That is the result of all three levels. After the first level only the pairs are sorted.')],
        ['[1, 3, 5, 8, 2, 4, 7, 9]', bi('Это результат второго уровня, где сливаются четвёрки.', 'That is the result of the second level, where fours are merged.')],
      ),
      concepts: ['csintro.merge-sort'],
    }),
  mcq('csintro.exam.m10.e-count-a', bi('Сколько сравнений сделает сортировка вставками на списке из 100 элементов, упорядоченном в обратном порядке?', 'How many comparisons will insertion sort make on a list of 100 elements in reverse order?'),
    options(
      [bi('4950', '4950'), bi('Каждый элемент на месте i проезжает до самого начала, сравниваясь со всеми i элементами слева: 1 + 2 + … + 99 = 4950.', 'Each element in place i travels to the very front, being compared with all i elements to its left: 1 + 2 + … + 99 = 4950.')],
      [bi('99', '99'), bi('Столько сравнений нужно на уже упорядоченном списке, а здесь худший случай.', 'That many comparisons are needed on an already sorted list, while here it is the worst case.')],
      [bi('664', '664'), bi('Это примерно n · log₂ n; простые сортировки так не умеют.', 'That is about n · log₂ n; the simple sorts cannot do that.')],
    ), { concepts: ['csintro.insertion-sort', 'csintro.worst-case'] }),
  mcq('csintro.exam.m10.e-count-b', bi('Какое наименьшее число сравнений в худшем случае нужно любой сортировке сравнениями, чтобы упорядочить 5 разных элементов?', 'What is the smallest worst-case number of comparisons any comparison sort needs to order 5 different elements?'),
    options(
      [bi('Не меньше 7', 'At least 7'), bi('5! = 120 перестановок, а 2⁶ = 64 < 120 ≤ 128 = 2⁷, поэтому дереву решений нужна глубина хотя бы 7.', '5! = 120 orders, and 2⁶ = 64 < 120 ≤ 128 = 2⁷, so the decision tree needs a depth of at least 7.')],
      [bi('Не меньше 5', 'At least 5'), bi('Пять сравнений различают не больше 2⁵ = 32 случаев, а перестановок 120.', 'Five comparisons tell apart at most 2⁵ = 32 cases, while there are 120 orders.')],
      [bi('Не меньше 10', 'At least 10'), bi('10 — это число сравнений сортировки выбором, n(n − 1)/2. Нижняя граница меньше: log₂ 120 ≈ 6,9.', '10 is the comparison count of selection sort, n(n − 1)/2. The lower bound is smaller: log₂ 120 ≈ 6.9.')],
    ), { concepts: ['csintro.comparison-lower-bound'] }),
];

export const EXAM_TASKS = [EXAM_SORT_A, EXAM_SORT_B, EXAM_KEY_A, EXAM_KEY_B];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M10: Exam = {
  id: 'csintro.exam.m10',
  block: 'csintro',
  title: bi('Экзамен модуля 10', 'Module 10 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы написать сортировку, которая укладывается в n log n сравнений, выбрать сортировку под задачу, проследить её шаги и посчитать её сравнения. Код пишется в редакторах над списком заданий; проверка гоняет его на скрытых тестах и считает сравнения, поэтому решение, подогнанное под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по документации Python. Два задания обязательны — сортировка по условию и выбор алгоритма: без них экзамен не засчитывается, даже если остальные решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can write a sort that stays within n log n comparisons, choose a sort for a task, trace its steps and count its comparisons. Code is written in the editors above the list of tasks; the check runs it on hidden tests and counts comparisons, so a solution fitted to an example will not pass. One task goes beyond the course: you solve it from the Python documentation. Two tasks are required, the sort to a specification and the choice of an algorithm: without them the exam does not count, even if the rest are solved. To pass you need 70 points out of 100.'),
  minutes: 50,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_SORT_A, { weight: 30, critical: true, pool: 'sort', prompt: EXAM_SORT_A.prompt, concepts: ['csintro.merge-sort', 'csintro.quicksort'] }),
    examTask(EXAM_SORT_B, { weight: 30, critical: true, pool: 'sort', prompt: EXAM_SORT_B.prompt, concepts: ['csintro.merge-sort', 'csintro.stability'] }),
    quizTask('csintro.exam.m10.e-choice-a', 'choice', 20, true),
    quizTask('csintro.exam.m10.e-choice-b', 'choice', 20, true),
    quizTask('csintro.exam.m10.e-steps-a', 'steps', 20),
    quizTask('csintro.exam.m10.e-steps-b', 'steps', 20),
    quizTask('csintro.exam.m10.e-count-a', 'count', 20),
    quizTask('csintro.exam.m10.e-count-b', 'count', 20),
    examTask(EXAM_KEY_A, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_KEY_A.prompt, solutionTokens: ['key='] }),
    examTask(EXAM_KEY_B, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_KEY_B.prompt, solutionTokens: ['key='] }),
  ],
  explain: [
    {
      id: 'csintro.m10.x-pivot',
      prompt: bi('Быстрая сортировка с первым опорным упорядочивает 10 000 случайных заказов за доли секунды, а на тех же заказах, уже упорядоченных, работает в сотни раз дольше. Объясните, почему так происходит и как это исправить.', 'Quicksort with the first pivot orders 10,000 random orders in a fraction of a second, but on the same orders, already sorted, it runs hundreds of times longer. Explain why this happens and how to fix it.'),
      keyPoints: [
        bi('На упорядоченном куске первый элемент — наименьший, и разбиение отделяет только его, а вторая часть короче куска всего на один элемент.', 'In a sorted piece the first element is the smallest, and the partition splits off only that element, while the other part is just one element shorter than the piece.'),
        bi('Поэтому сравнений становится (n − 1) + (n − 2) + … + 1 = n(n − 1)/2, порядок n², а на случайных данных — порядок n log n.', 'So the comparisons come to (n − 1) + (n − 2) + … + 1 = n(n − 1)/2, growing as n², while on random data they grow as n log n.'),
        bi('Глубина рекурсии при этом доходит до n, и Python может остановить программу, превысив предел глубины.', 'The recursion depth then reaches n, and Python may stop the program when the depth limit is exceeded.'),
        bi('Исправление — брать опорный из середины куска или случайно, чтобы упорядоченный вход не был худшим случаем.', 'The fix is to take the pivot from the middle of the piece or at random, so that a sorted input is not the worst case.'),
      ],
    },
  ],
};
