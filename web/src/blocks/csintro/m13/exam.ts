// The exam of module 13 (csintro.exam.m13): a solution by dynamic
// programming with hidden tests (critical, 30), recognising the strategy a
// problem calls for (critical, 20), what a greedy algorithm or a search
// prints (20), the count of options against polynomial time (20) and
// itertools.permutations from the documentation (beyond, 10), plus an
// "explain" question on why checking is easier than finding. Every task has
// alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { EXAM_DP_A, EXAM_DP_B, EXAM_PERM_A, EXAM_PERM_B, EXAM_TASKS } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m13.e-strategy-a', bi('Типография печатает заказы на одном станке. У каждого заказа своё время печати в часах и оплата; за смену в 10 часов нужно выбрать заказы с наибольшей оплатой. Какая стратегия подходит?', 'A print shop prints orders on one press. Each order has its own printing time in hours and its payment; in a 10-hour shift the orders with the greatest payment have to be chosen. Which strategy suits it?'),
    options(
      [bi('Динамическое программирование, потому что это задача о рюкзаке', 'Dynamic programming, because this is the knapsack problem'), bi('Время печати играет роль веса, оплата играет роль ценности, а длина смены играет роль грузоподъёмности, поэтому таблица даёт точный ответ.', 'The printing time plays the role of weight, the payment plays the role of value and the length of the shift plays the role of capacity, so the table gives the exact answer.')],
      [bi('Жадно брать заказы с наибольшей оплатой за час', 'Greedily take the orders with the greatest payment per hour'), bi('Жадный выбор может оставить часы смены пустыми и принести меньшую оплату, как в модели рюкзака.', 'The greedy choice may leave hours of the shift empty and bring in less payment, as in the knapsack model.')],
      [bi('Поиск в ширину', 'Breadth-first search'), bi('В этой задаче нет ни графа, ни пути: нужно выбрать набор заказов.', 'This problem has neither a graph nor a path: a set of orders has to be chosen.')],
    ), { concepts: ['csintro.dynamic-programming', 'csintro.knapsack'] }),
  mcq('csintro.exam.m13.e-strategy-b', bi('Экскурсионный автобус каждый день объезжает 300 точек города, и маршрут нужен за несколько секунд; он может быть немного длиннее лучшего. Какая стратегия подходит?', 'A tour bus visits 300 points of a city every day, and the route is needed in a few seconds; it may be a little longer than the best. Which strategy suits it?'),
    options(
      [bi('Эвристика с локальным поиском: ближайший сосед и 2-opt', 'A heuristic with local search: nearest neighbour and 2-opt'), bi('Перед нами задача коммивояжёра: точный ответ за секунды не получить, а эвристика даёт маршрут немного длиннее лучшего.', 'This is the travelling salesman problem: an exact answer cannot be had in seconds, while the heuristic gives a route a little longer than the best.')],
      [bi('Полный перебор', 'Brute force'), bi('Маршрутов 299!/2, поэтому перебор не закончится никогда.', 'There are 299!/2 routes, so brute force would never finish.')],
      [bi('Алгоритм Дейкстры', 'Dijkstra’s algorithm'), bi('Алгоритм Дейкстры находит кратчайший путь между двумя точками, а не маршрут через все точки.', 'Dijkstra’s algorithm finds the shortest path between two points, not a route through all of them.')],
    ), { concepts: ['csintro.tsp', 'csintro.local-search'] }),
  predict('csintro.exam.m13.e-behave-a', bi('Что напечатает программа?', 'What will the program print?'),
    'best = [0] + [None] * 8\nfor s in range(1, 9):\n    for c in [1, 4, 5]:\n        if c <= s and best[s - c] is not None:\n            if best[s] is None or best[s - c] + 1 < best[s]:\n                best[s] = best[s - c] + 1\nprint(best[8], best[7])\n',
    {
      options: options(
        ['2 3', bi('Сумму 8 набирают две монеты, 4 + 4, а сумму 7 двумя монетами не набрать, и лучший размен состоит из трёх монет, например 5 + 1 + 1. Таблица находит наименьшее число монет для каждой суммы.', 'The amount 8 takes two coins, 4 + 4, while 7 cannot be made with two coins, and the best change has three, such as 5 + 1 + 1. The table finds the fewest coins for every amount.')],
        ['4 3', bi('Четыре монеты, 5 + 1 + 1 + 1, взял бы жадный алгоритм, а таблица находит размен 4 + 4.', 'Four coins, 5 + 1 + 1 + 1, is what the greedy algorithm would take, while the table finds the change 4 + 4.')],
        ['2 2', bi('Сумму 7 нельзя набрать двумя монетами из 1, 4 и 5: ближе всего подходят 5 + 1 = 6 и 4 + 4 = 8.', 'The amount 7 cannot be made with two of the coins 1, 4 and 5: the closest are 5 + 1 = 6 and 4 + 4 = 8.')],
      ),
      concepts: ['csintro.dynamic-programming'],
    }),
  predict('csintro.exam.m13.e-behave-b', bi('Что напечатает программа? Она строит маршрут ближайшим соседом для склада и трёх адресов.', 'What will the program print? It builds a route by nearest neighbour for the depot and three addresses.'),
    'import math\n\npts = [[0, 0], [5, 0], [0, 3], [6, 3]]\nleft = [1, 2, 3]\norder = [0]\nwhile left:\n    here = pts[order[-1]]\n    best = min(left, key=lambda j: math.dist(here, pts[j]))\n    left.remove(best)\n    order.append(best)\nprint(order)\n',
    {
      options: options(
        ['[0, 2, 1, 3]', bi('От склада ближе всего адрес 2, до него расстояние 3. От адреса 2 ближе адрес 1: до него √34 ≈ 5,8, а до адреса 3 расстояние 6. Последним остаётся адрес 3.', 'From the depot the nearest is address 2, at a distance of 3. From address 2 the nearer one is address 1: it is √34 ≈ 5.8 away, while address 3 is 6 away. Address 3 is left last.')],
        ['[0, 1, 3, 2]', bi('От склада до адреса 1 расстояние 5, а до адреса 2 только 3, поэтому первым алгоритм выберет адрес 2.', 'From the depot address 1 is 5 away and address 2 only 3, so the algorithm picks address 2 first.')],
        ['[0, 2, 3, 1]', bi('От адреса 2 до адреса 3 расстояние 6, а до адреса 1 расстояние √34 ≈ 5,8, то есть меньше.', 'From address 2 to address 3 the distance is 6, and to address 1 it is √34 ≈ 5.8, which is less.')],
      ),
      concepts: ['csintro.greedy', 'csintro.tsp'],
    }),
  mcq('csintro.exam.m13.e-cost-a', bi('Какой рост числа шагов считают полиномиальным?', 'Which growth of the number of steps counts as polynomial?'),
    options(
      [bi('n³', 'n³'), bi('Число n³ — степень размера входа.', 'n³ is a power of the input size.')],
      [bi('2ⁿ', '2ⁿ'), bi('Число 2ⁿ растёт экспоненциально и обгоняет любую степень.', '2ⁿ grows exponentially and overtakes any power.')],
      [bi('n!', 'n!'), bi('Факториал растёт даже быстрее 2ⁿ.', 'A factorial grows even faster than 2ⁿ.')],
    ), { concepts: ['csintro.polynomial-time'] }),
  mcq('csintro.exam.m13.e-cost-b', bi('Перебор маршрутов по 10 адресам занял секунду. Сколько примерно займёт перебор по 12 адресам?', 'Brute force on routes through 10 addresses took a second. About how long will brute force through 12 addresses take?'),
    options(
      [bi('Около двух минут', 'About two minutes'), bi('Маршрутов было 9!/2, а станет 11!/2, то есть в 10 · 11 = 110 раз больше.', 'There were 9!/2 routes, and there will be 11!/2, which is 10 · 11 = 110 times more.')],
      [bi('Около 1,2 секунды', 'About 1.2 seconds'), bi('Число маршрутов растёт не пропорционально числу адресов, а как факториал.', 'The number of routes grows not in proportion to the number of addresses but like a factorial.')],
      [bi('Около четырёх секунд', 'About four seconds'), bi('Так было бы, если бы число маршрутов росло как квадрат числа адресов. На деле каждый новый адрес умножает число маршрутов на число уже имеющихся адресов.', 'That would be so if the number of routes grew as the square of the number of addresses. In fact each new address multiplies the number of routes by the number of addresses already there.')],
    ), { concepts: ['csintro.tsp', 'csintro.brute-force'] }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M13: Exam = {
  id: 'csintro.exam.m13',
  block: 'csintro',
  title: bi('Экзамен модуля 13', 'Module 13 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы решить задачу динамическим программированием, узнать по описанию задачи подходящую стратегию, предсказать работу жадного алгоритма и таблицы и оценить, как растёт перебор. Код пишется в редакторах над списком заданий; проверка запускает его на скрытых тестах, поэтому решение, подогнанное под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по документации Python. Два задания обязательны: решение динамическим программированием и выбор стратегии. Без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can solve a problem by dynamic programming, recognise from a description the strategy a problem calls for, predict how a greedy algorithm and a table behave and estimate how brute force grows. Code is written in the editors above the list of tasks; the check runs it on hidden tests, so a solution fitted to an example will not pass. One task goes beyond the course: you solve it from the Python documentation. Two tasks are required: the solution by dynamic programming and the choice of a strategy. Without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 50,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_DP_A, { weight: 30, critical: true, pool: 'dp', prompt: EXAM_DP_A.prompt, concepts: ['csintro.dynamic-programming'] }),
    examTask(EXAM_DP_B, { weight: 30, critical: true, pool: 'dp', prompt: EXAM_DP_B.prompt, concepts: ['csintro.dynamic-programming'] }),
    quizTask('csintro.exam.m13.e-strategy-a', 'strategy', 20, true),
    quizTask('csintro.exam.m13.e-strategy-b', 'strategy', 20, true),
    quizTask('csintro.exam.m13.e-behave-a', 'behave', 20),
    quizTask('csintro.exam.m13.e-behave-b', 'behave', 20),
    quizTask('csintro.exam.m13.e-cost-a', 'cost', 20),
    quizTask('csintro.exam.m13.e-cost-b', 'cost', 20),
    examTask(EXAM_PERM_A, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_PERM_A.prompt, solutionTokens: ['permutations'] }),
    examTask(EXAM_PERM_B, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_PERM_B.prompt, solutionTokens: ['permutations', 'lexicographic'] }),
  ],
  explain: [
    {
      id: 'csintro.m13.x-check',
      prompt: bi('Раскраску карты из тысячи районов в три цвета проверить легко, а найти трудно. Объясните, почему проверка быстрая, почему поиск перебором медленный и что сказал бы о поиске ответ на вопрос P = NP.', 'Checking a three-colouring of a map of a thousand districts is easy, while finding one is hard. Explain why checking is fast, why finding by brute force is slow and what an answer to the question P = NP would say about finding.'),
      keyPoints: [
        bi('Проверка смотрит на каждую границу один раз и сравнивает цвета двух районов: число шагов растёт как число районов и границ, то есть за полиномиальное время.', 'The check looks at each border once and compares the colours of two districts: the number of steps grows like the number of districts and borders, that is, in polynomial time.'),
        bi('Перебор пробует раскраски, а их 3ⁿ: каждый новый район утраивает число вариантов.', 'Brute force tries colourings, and there are 3ⁿ of them: each new district triples the number of options.'),
        bi('Задачи, решение которых можно быстро проверить, образуют класс NP; раскраска в три цвета входит в него.', 'The problems whose solution can be checked fast form the class NP; three-colouring belongs to it.'),
        bi('Если P = NP, то и найти раскраску можно было бы за полиномиальное время; если P ≠ NP, то быстрого алгоритма нет ни для одной NP-полной задачи, а раскраска графа в заданное число цветов относится к NP-полным задачам. Вопрос P = NP остаётся открытым.', 'If P = NP, a colouring could also be found in polynomial time; if P ≠ NP, there is no fast algorithm for any NP-complete problem, and colouring a graph in a given number of colours is one of them. The question P = NP remains open.'),
      ],
    },
  ],
};
