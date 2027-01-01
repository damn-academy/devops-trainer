// Lab 10.L «Сортировочный центр» (csintro.m10.lab-sorting): a stable merge
// sort of orders checked on 500 random lists (goal 1) and within
// n·log₂ n = 49 152 comparisons on 4096 orders (goal 2), a quicksort that
// stays under 60 000 comparisons on 2000 sorted orders (goal 3), and the
// choice of an algorithm for the centre's day after the race of all the
// module's sorts (goal 4, a quiz item answered after the race).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { race } from './models/race';
import { R } from './refs';
import { LAB_MERGE, LAB_QUICK, LAB_RACE, raced } from './tasks';

export const LAB_QUIZ: QuizItem[] = [
  mcq('csintro.m10.lab-choice', bi('Цель 4. Каждое утро сортировочный центр получает вчерашний упорядоченный список из 50 000 заказов, к которому за ночь в конец дописано около сотни новых. Заказы с одинаковым временем должны остаться в порядке поступления. Какую сортировку выбрать?', 'Goal 4. Every morning the sorting centre gets yesterday’s sorted list of 50,000 orders, with about a hundred new ones added at the end overnight. Orders with the same time must stay in the order in which they arrived. Which sort should be chosen?'),
    options(
      [bi('Встроенную `sorted`: она устойчива и почти упорядоченные данные обрабатывает примерно за n сравнений', 'The built-in `sorted`: it is stable and handles nearly sorted data in about n comparisons'), bi('Верно: Timsort найдёт длинный упорядоченный кусок, отсортирует короткий хвост и сольёт эти куски, а устойчивость сортировки гарантирует документация Python.', 'Right: Timsort finds the long sorted run, sorts the short tail and merges them, and stability is guaranteed by the documentation.')],
      [bi('Быструю сортировку с первым элементом в качестве опорного', 'Quicksort with the first pivot'), bi('Если опорным берётся первый элемент, на почти упорядоченном списке сортировка делает порядка n² сравнений, и к тому же такая быстрая сортировка неустойчива.', 'On a nearly sorted list the first pivot gives on the order of n² comparisons, and such a quicksort is unstable besides.')],
      [bi('Сортировку выбором: она делает мало перемещений', 'Selection sort: it makes few moves'), bi('Сортировка выбором делает около 1,25 миллиарда сравнений на 50 000 элементах при любом порядке, и к тому же она неустойчива.', 'Selection sort makes about 1.25 billion comparisons on 50,000 elements in any order, and it is unstable.')],
    ), { concepts: ['csintro.stability', 'csintro.insertion-sort', 'csintro.merge-sort'] }),
];

export const LAB: Lesson = {
  id: 'csintro.m10.lab-sorting',
  block: 'csintro',
  title: bi('Лабораторная: сортировочный центр', 'Lab: the sorting centre'),
  summary: bi('Сортировочному центру нужны устойчивая сортировка слиянием, которая укладывается в n·log₂ n сравнений, и быстрая сортировка, которая не замедляется резко на упорядоченных заказах. После гонки всех сортировок модуля вы выбираете алгоритм для утренней сортировки заказов.', 'The sorting centre needs a stable merge sort that stays within n·log₂ n comparisons and a quicksort that does not slow down badly on sorted orders. After a race of all the sorts of the module you choose the algorithm for the morning sort of orders.'),
  introduces: [],
  uses: uses('sorting', 'selection-sort', 'insertion-sort', 'merge-sort', 'divide-and-conquer', 'quicksort', 'pivot', 'stability', 'counting-sort', 'timsort', 'comparison-lower-bound', 'worst-case', 'recursion', 'function', 'list'),
  tier: 'core',
  minutes: 50,
  sources: { ru: [R.pyListSort], en: [R.pyListSort] },
  sections: [
    text('situation',
      'Сортировочный центр переходит на новую систему, и вам поручили сортировку заказов. Заказ сравнивается с другими по времени доставки, у многих заказов время совпадает, и диспетчеры требуют, чтобы такие заказы оставались в порядке поступления: так проще разбирать жалобы. Каждый день приходит несколько тысяч заказов, часть дня они поступают уже упорядоченными, а часть — вперемешку.\n\nВам нужно сделать четыре вещи: написать устойчивую сортировку слиянием, которая укладывается в n·log₂ n сравнений; написать быструю сортировку, которая не замедляется резко на упорядоченных заказах; прогнать все сортировки модуля в гонке на разных начальных порядках; и по итогам гонки выбрать, чем сортировать заказы по утрам.',
      'The sorting centre is moving to a new system, and you have been put in charge of sorting the orders. An order is compared with others by delivery time, many orders share the same time, and the dispatchers require such orders to stay in the order in which they arrived: this makes complaints easier to sort out. Several thousand orders arrive every day; for part of the day they come in already sorted, and for part of it all mixed up.\n\nYou need to do four things: write a stable merge sort that stays within n·log₂ n comparisons; write a quicksort that does not slow down badly on sorted orders; run all the sorts of the module in the race on different starting orders; and, from the results of the race, choose what to sort the orders with in the morning.',
      'hook'),
    ...more(text('howto-goals',
      'В лабораторной четыре цели. Первая засчитывается, когда сортировка слиянием верно упорядочивает 500 случайных списков с повторами, среди которых есть пустой список, и сохраняет порядок равных элементов. Вторая засчитывается, когда на 4096 заказах в случайном порядке она делает не больше 49 152 сравнений. Третья засчитывается, когда быстрая сортировка на 2000 уже упорядоченных заказах делает меньше 60 000 сравнений. Четвёртая цель засчитывается за верный ответ на вопрос после гонки. Встроенными `sorted` и `sort` в первых трёх целях пользоваться нельзя.',
      'The lab has four goals. The first counts when the merge sort correctly orders 500 random lists with repeats, the empty one among them, and keeps the order of equal elements. The second counts when it makes at most 49,152 comparisons on 4096 orders in random order. The third counts when the quicksort makes fewer than 60,000 comparisons on 2000 already sorted orders. The fourth counts for the right answer to a question after the race. The built-in `sorted` and `sort` may not be used in the first three goals.')),
    raced('merge', LAB_MERGE, { fn: 'merge_sort', lanes: ['insertion', 'merge'], size: 2000, order: 'random' }),
    text('quick-intro',
      'Теперь напишите быструю сортировку. Вспомните модель из урока 10.3: какой опорный элемент превращает упорядоченный вход в худший случай, а какой не превращает.',
      'Now write the quicksort. Recall the model from lesson 10.3: which pivot turns a sorted input into the worst case, and which does not.',
      'practice'),
    raced('quick', LAB_QUICK, { fn: 'quick_sort', lanes: ['quick-first', 'quick'], size: 500, order: 'nearly' }),
    text('race-intro',
      'Перед выбором посмотрите на все сортировки модуля вместе. Поставьте на три дорожки сортировку вставками, сортировку слиянием и быструю сортировку, переберите четыре начальных порядка на 500 элементах и замените одну из дорожек на сортировку подсчётом. Перед каждым стартом предсказывайте победителя.',
      'Before choosing, look at all the sorts of the module together. Put insertion sort, merge sort and quicksort on the three lanes, go through the four starting orders on 500 elements and replace one of the lanes with counting sort. Before each start forecast the winner.',
      'look'),
    race('race', LAB_RACE),
    quiz('choice', LAB_QUIZ.map((q) => q.id), bi('Выбор для утренней сортировки', 'The choice for the morning sort')),
  ],
};
