// Lab 13.L «Курьер» (csintro.m13.lab-courier): brute force finds the
// shortest route on sets of 8 addresses (goal 1), a heuristic route through
// 200 addresses is at most 1.25 times the reference and takes at most 2
// seconds, measured by the layer csintro.tour (goal 2), and the knapsack by
// dynamic programming matches the reference on 20 random sets (goal 3).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, text } from '../shared';
import { S } from '../sources';
import { uses } from '../m09/uses';
import { LAB_BRUTE, LAB_KNAP, LAB_ROUTE } from './tasks';

export const LAB: Lesson = {
  id: 'csintro.m13.lab-courier',
  block: 'csintro',
  title: bi('Лабораторная: курьер', 'Lab: the courier'),
  summary: bi('Курьерской службе склада нужны три программы: перебор, который находит кратчайший маршрут по восьми адресам, быстрая эвристика для пятничных двухсот адресов и загрузка фургона самыми ценными посылками. Перебор и рюкзак сверяют с эталоном на случайных наборах, а эвристику — по длине маршрута и времени работы.', 'The warehouse’s courier service needs three programs: brute force that finds the shortest route through eight addresses, a fast heuristic for the two hundred addresses of a Friday, and loading the van with the most valuable parcels. Brute force and the knapsack are compared with a reference on random sets, and the heuristic by the length of the route and the running time.'),
  introduces: [],
  uses: uses('brute-force', 'greedy', 'dynamic-programming', 'knapsack', 'tsp', 'polynomial-time', 'local-search', 'heuristic', 'recursion', 'list', 'function'),
  tier: 'core',
  minutes: 60,
  sources: { ru: [S.sedgewick], en: [S.sedgewick] },
  sections: [
    text('situation',
      'Курьерская служба «Северной пристани» переходит с бумажных маршрутных листов на программу, и расчёты поручили вам. По будням у курьера до восьми адресов, и диспетчер хочет для них лучший маршрут без всяких оговорок. По пятницам адресов около двухсот, и маршрут нужен за пару секунд, пусть и не самый лучший, но не намного длиннее. А перед выездом фургон загружают посылками наибольшей ценности, которые он может увезти.\n\nДля каждой задачи в модуле была своя стратегия: перебор, эвристика с распутыванием и динамическое программирование. Подумайте, какая стратегия подходит к какой задаче и почему.',
      'The North Pier courier service is moving from paper route sheets to a program, and the calculations have been given to you. On weekdays a courier has up to eight addresses, and the dispatcher wants the best route for them without any reservations. On Fridays there are about two hundred addresses, and a route is needed in a couple of seconds; it need not be the very best, but it should not be much longer. And before leaving, the van is loaded with the most valuable parcels it can carry.\n\nThe module had a strategy for each of these problems: brute force, a heuristic with untangling and dynamic programming. Think about which strategy suits which problem and why.',
      'hook'),
    howto('howto-goals',
      'В лабораторной три цели, и каждая засчитывается проверкой своего редактора. Первая цель засчитывается, когда функция перебора на примере и на 10 случайных наборах из 8 адресов возвращает маршрут той же длины, что кратчайший. Вторая цель засчитывается, когда функция маршрута на каждом из трёх наборов по 200 адресов не дольше чем за 2 секунды строит маршрут, длина которого не больше 1,25 эталонной; эталоны посчитаны заранее, а время и длину измеряет сама проверка. Третья цель засчитывается, когда функция загрузки фургона совпадает с эталоном на 20 случайных наборах товаров.',
      'The lab has three goals, and each counts by the check of its own editor. The first counts when the brute-force function returns, on an example and on 10 random sets of 8 addresses, a route of the same length as the shortest. The second counts when the route function builds, on each of three sets of 200 addresses, a route at most 1.25 times the reference length in at most 2 seconds; the references were computed in advance, and the check measures the time and the length itself. The third counts when the van-loading function matches the reference on 20 random sets of goods.'),
    text('brute-intro',
      'Начните с будничных маршрутов. Через восемь адресов проходит 7!/2 = 2520 разных маршрутов, и перебор справится с ними мгновенно. Здесь удобна рекурсия: она добавляет в маршрут по одному ещё не посещённому адресу, а когда адреса кончились, сравнивает длину маршрута с лучшей найденной.',
      'Start with the weekday routes. Eight addresses make 7!/2 = 2520 different routes, and brute force will deal with them in an instant. Recursion is handy: it adds one unvisited address at a time to the route, and when the addresses run out, it compares the length of the route with the best found so far.',
      'practice'),
    code('brute', LAB_BRUTE, { step: 'practice' }),
    text('route-intro',
      'Теперь перейдём к пятничному маршруту. Перебор 200 адресов не закончится никогда, поэтому нужна эвристика. Вспомните, на сколько процентов маршрут ближайшего соседа был длиннее эталона в уроке 13.3 и что помогало сократить маршрут.',
      'Now turn to the Friday route. Brute force on 200 addresses would never finish, so a heuristic is needed. Recall by how many per cent the nearest neighbour route was longer than the reference in lesson 13.3 and what helped to shorten the route.',
      'practice'),
    code('route', LAB_ROUTE, { step: 'practice' }),
    text('knapsack-intro',
      'Последняя программа загружает фургон. Жадная загрузка по ценности на единицу веса здесь проверку не пройдёт: вспомните, чем кончилось сравнение в модели «Таблица рюкзака».',
      'The last program loads the van. A greedy load by value per unit of weight will not pass the check here: recall how the comparison ended in the model “The knapsack table”.',
      'practice'),
    code('knapsack', LAB_KNAP, { step: 'practice' }),
  ],
};
