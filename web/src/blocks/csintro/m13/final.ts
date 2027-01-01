// The final lesson of module 13 (csintro.m13.final): a quiz of five items on
// the whole module, and the placement items of the module (the key one is
// the fewest coins by dynamic programming, solved in an editor).

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { PLACE_MIN_COINS } from './tasks';

export const KNAP_BUG: BugfindItem = {
  id: 'csintro.m13.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Функция должна вернуть наибольшую ценность груза, где каждый товар берётся не больше одного раза, но на товарах `[[2, 3]]` и грузоподъёмности 4 она возвращает 6, будто взяла товар дважды. В какой строке ошибка?', 'The function should return the largest value of a load in which each good is taken at most once, but on the goods `[[2, 3]]` and a capacity of 4 it returns 6, as if it took the good twice. Which line has the bug?'),
  code: 'def knapsack(items, capacity):\n    best = [[0] * (capacity + 1) for _ in range(len(items) + 1)]\n    for i in range(1, len(items) + 1):\n        weight, value = items[i - 1]\n        for w in range(capacity + 1):\n            best[i][w] = best[i - 1][w]\n            if weight <= w:\n                best[i][w] = max(best[i][w], best[i][w - weight] + value)\n    return best[len(items)][capacity]',
  bug: [8],
  why: {
    8: bi('Вариант «взять товар» должен опираться на строку выше, `best[i - 1][w - weight]`, где этого товара ещё нет. Строка `i` уже может содержать этот товар, поэтому он берётся снова.', 'The option “take the good” has to rely on the row above, `best[i - 1][w - weight]`, where this good is not yet present. Row `i` may already contain this good, so it gets taken again.'),
    6: bi('Эта строка верна: вариант «не брать товар» берёт значение из клетки сверху.', 'This line is correct: the option “leave the good out” takes the value from the cell above.'),
    7: bi('Эта строка верна: взять товар можно, только если он помещается.', 'This line is correct: the good can be taken only if it fits.'),
  },
  concepts: ['csintro.knapsack', 'csintro.dynamic-programming'],
};

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m13.qf-greedy', bi('Что напечатает программа?', 'What will the program print?'),
    'coins = [1, 7, 10]\namount = 14\ntaken = []\nfor c in sorted(coins, reverse=True):\n    while amount >= c:\n        taken.append(c)\n        amount -= c\nprint(len(taken), taken)\n',
    {
      options: options(
        ['5 [10, 1, 1, 1, 1]', bi('Жадный алгоритм берёт 10, и остаток 4 набирается только единицами, хотя 7 + 7 обошлись бы двумя монетами.', 'The greedy algorithm takes 10, and the remainder 4 can be made up only with ones, although 7 + 7 would take two coins.')],
        ['2 [7, 7]', bi('Такой размен наилучший, но жадный алгоритм первой берёт самую крупную монету, 10.', 'This is the best change, but the greedy algorithm first takes the largest coin, 10.')],
        ['3 [10, 1, 1]', bi('После монеты 10 остаётся 4, а не 2, поэтому нужны четыре единицы.', 'After the coin 10 there is 4 left, not 2, so four ones are needed.')],
      ),
      concepts: ['csintro.greedy'],
    }),
  KNAP_BUG,
  {
    id: 'csintro.m13.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу со стратегией, которая подходит для неё лучше всего.', 'Match each problem with the strategy that suits it best.'),
    pairs: [
      { id: 'a', left: bi('Лучший маршрут по семи адресам, без оговорок', 'The best route through seven addresses, without reservations'), right: bi('полный перебор', 'brute force'), why: bi('Маршрутов всего 360, и перебор гарантирует лучший.', 'There are only 360 routes, and brute force guarantees the best.') },
      { id: 'b', left: bi('Хороший маршрут по тысяче адресов за секунду', 'A good route through a thousand addresses in a second'), right: bi('эвристика и локальный поиск', 'a heuristic and local search'), why: bi('Перебор не закончится, а ближайший сосед вместе с 2-opt даёт маршрут немного длиннее лучшего.', 'Brute force would never finish, while nearest neighbour together with 2-opt gives a route a little longer than the best.') },
      { id: 'c', left: bi('Наибольшая ценность груза с ограничением по весу', 'The greatest value of a load with a weight limit'), right: bi('динамическое программирование', 'dynamic programming'), why: bi('Таблица перебирает варианты для каждой грузоподъёмности один раз.', 'The table goes through the options for each capacity once.') },
      { id: 'd', left: bi('Сдача монетами 1, 2, 5, 10', 'Change in coins 1, 2, 5, 10'), right: bi('жадный алгоритм', 'a greedy algorithm'), why: bi('Для этого набора монет жадный выбор всегда даёт наименьшее число монет.', 'For this set of coins the greedy choice always gives the fewest coins.') },
    ],
    concepts: ['csintro.brute-force', 'csintro.local-search', 'csintro.dynamic-programming', 'csintro.greedy'],
  } as QuizItem,
  mcq('csintro.m13.qf-check', bi('Почему задача «можно ли раскрасить карту в три цвета» входит в NP?', 'Why is the problem “can the map be coloured in three colours” in NP?'),
    options(
      [bi('Предложенную раскраску можно проверить, посмотрев на каждую границу один раз', 'A proposed colouring can be checked by looking at each border once'), bi('Проверка идёт за полиномиальное время, а этого и требует определение NP.', 'The check runs in polynomial time, which is exactly what the definition of NP requires.')],
      [bi('Её нельзя решить за полиномиальное время', 'It cannot be solved in polynomial time'), bi('Такое утверждение не доказано, а определение NP говорит не о трудности решения, а о лёгкости проверки.', 'That has not been proved, and the definition of NP speaks not of the difficulty of solving but of the ease of checking.')],
      [bi('Существует всего три раскраски', 'There are only three colourings'), bi('Раскрасок существует 3ⁿ, где n — число районов.', 'There are 3ⁿ colourings, where n is the number of districts.')],
    ), { concepts: ['csintro.class-np'] }),
  mcq('csintro.m13.qf-tsp', bi('Курьеру нужен маршрут по 25 адресам. Как разумнее всего его построить?', 'A courier needs a route through 25 addresses. What is the most sensible way to build it?'),
    options(
      [bi('Построить маршрут ближайшим соседом и улучшить его 2-opt', 'Build a route with nearest neighbour and improve it with 2-opt'), bi('Маршрутов 24!/2 ≈ 3·10²³, поэтому перебор невозможен, а эвристика за мгновение даёт маршрут немного длиннее лучшего.', 'There are 24!/2 ≈ 3·10²³ routes, so brute force is impossible, and the heuristic gives in an instant a route a little longer than the best.')],
      [bi('Перебрать все маршруты на быстром компьютере', 'Try every route on a fast computer'), bi('Даже при миллиарде маршрутов в секунду перебор занял бы около десяти миллионов лет.', 'Even at a billion routes a second, the search would take about ten million years.')],
      [bi('Взять первый попавшийся порядок', 'Take the first order that comes'), bi('Случайный порядок обычно в разы длиннее хорошего маршрута.', 'A random order is usually several times longer than a good route.')],
    ), { concepts: ['csintro.tsp', 'csintro.local-search'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  mcq('csintro.m13.pl-q-strategy', bi('Из 40 заказов нужно выбрать набор с наибольшей выручкой и уложиться в 8 часов работы; у каждого заказа своё время в целых часах. Какая стратегия подходит?', 'From 40 orders, you need to choose the set with the greatest revenue that fits into 8 hours of work; each order takes its own time in whole hours. Which strategy suits the problem?'),
    options(
      [bi('Динамическое программирование, как в задаче о рюкзаке', 'Dynamic programming, as in the knapsack problem'), bi('Время заказа играет роль веса, а выручка играет роль ценности, поэтому хватит таблицы 41 × 9 вместо перебора 2⁴⁰ наборов.', 'The time of an order plays the role of weight and the revenue plays the role of value, so a 41 × 9 table is enough instead of trying 2⁴⁰ sets.')],
      [bi('Полный перебор всех наборов', 'Brute force over all sets'), bi('Наборов 2⁴⁰, то есть больше триллиона, и перебор не закончится за разумное время.', 'There are 2⁴⁰ sets, more than a trillion, and brute force will not finish in reasonable time.')],
      [bi('Жадно брать самые выгодные в час заказы', 'Greedily take the orders that pay most per hour'), bi('Как в модели рюкзака, жадный выбор может оставить часы незанятыми и дать меньшую выручку.', 'As in the knapsack model, the greedy choice may leave hours unused and bring in less revenue.')],
    ), { concepts: ['csintro.dynamic-programming', 'csintro.knapsack'] }),
  mcq('csintro.m13.pl-q-np', bi('Что означало бы доказательство P = NP?', 'What would a proof of P = NP mean?'),
    options(
      [bi('Каждую задачу, решение которой быстро проверяется, можно было бы и быстро решить', 'Every problem whose solution is quickly checked could also be quickly solved'), bi('Так и формулируется вопрос P = NP.', 'That is how the question P = NP is stated.')],
      [bi('Все задачи стали бы решаемы', 'All problems would become solvable'), bi('Вопрос P = NP касается только задач из NP и времени их решения.', 'The question P = NP concerns only the problems in NP and the time to solve them.')],
      [bi('Проверять решения стало бы труднее', 'Checking solutions would become harder'), bi('Проверка осталась бы быстрой, а изменилось бы только время поиска решения.', 'Checking would stay fast, and only the time to find a solution would change.')],
    ), { concepts: ['csintro.p-vs-np'] }),
];

export const M13_PLACEMENT: PlacementTask[] = [
  placeCode(PLACE_MIN_COINS, { id: 'csintro.m13.pl-min-coins', level: 'intermediate', key: true, concepts: ['csintro.dynamic-programming'] }),
  { id: 'csintro.m13.pl-strategy', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.dynamic-programming'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m13.pl-np', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.p-vs-np'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m13.final',
  block: 'csintro',
  title: bi('Итог модуля 13', 'Module 13 summary'),
  summary: bi('Квиз по всему модулю предлагает предсказать жадный размен, найти ошибку в таблице рюкзака, подобрать стратегию к задаче, объяснить, почему раскраска входит в NP, и выбрать способ построить маршрут по 25 адресам.', 'A quiz on the whole module asks you to predict greedy change, find a bug in the knapsack table, match a strategy to a problem, explain why colouring is in NP and choose how to build a route through 25 addresses.'),
  introduces: [],
  uses: uses('brute-force', 'greedy', 'dynamic-programming', 'knapsack', 'tsp', 'polynomial-time', 'local-search', 'class-p', 'class-np', 'reduction', 'np-complete', 'sat', 'p-vs-np'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.clayPnp], en: [R.clayPnp] },
  sections: [
    text('recap',
      'В этом модуле вы сравнили стратегии решения задач. Полный перебор всегда находит лучший ответ, но число вариантов растёт как факториал или 2ⁿ. Жадный алгоритм быстр, но верен только там, где его правильность доказана. Динамическое программирование решает каждую маленькую задачу один раз и собирает ответ из таблицы. Для задачи коммивояжёра быстрого точного алгоритма не знают, и на практике её решают эвристиками и локальным поиском. В конце модуля вы увидели, что проверить решение часто проще, чем найти его, что этим различаются классы P и NP и что вопрос, совпадают ли они, до сих пор открыт. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you compared strategies for solving problems. Brute force always finds the best answer, but the number of options grows like a factorial or 2ⁿ. A greedy algorithm is fast but right only where its correctness is proved. Dynamic programming solves each small problem once and builds the answer from a table. For the travelling salesman problem no fast exact algorithm is known, and in practice it is solved with heuristics and local search. At the end of the module you saw that checking a solution is often easier than finding one, that this is what tells the classes P and NP apart, and that the question whether they are equal is still open. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
