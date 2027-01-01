// The final lesson of module 10 (csintro.m10.final): a quiz of five items on
// the whole module, and the placement items of the module.

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';

export const INSERTION_BUG: BugfindItem = {
  id: 'csintro.m10.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Сортировка вставками должна упорядочить список на месте, но на списке `[3, 1, 2]` оставляет `[3, 1, 2]` без изменений, а на `[2, 1]` даёт `[2, 1]`. В какой строке ошибка?', 'Insertion sort should sort the list in place, but on the list `[3, 1, 2]` it leaves `[3, 1, 2]` unchanged, and on `[2, 1]` it gives `[2, 1]`. Which line has the bug?'),
  code: 'def insertion_sort(xs):\n    for i in range(1, len(xs)):\n        x = xs[i]\n        j = i - 1\n        while j > 0 and x < xs[j]:\n            xs[j + 1] = xs[j]\n            j = j - 1\n        xs[j + 1] = x',
  bug: [5],
  why: {
    5: bi('Условие `j > 0` не даёт сравнить элемент с самым первым элементом списка, у которого индекс 0, поэтому ничто не может встать в начало. Нужно `j >= 0`.', 'The condition `j > 0` never lets the element be compared with the very first element of the list, the one with index 0, so nothing can get to the front. It must be `j >= 0`.'),
    2: bi('Эта строка верна: элемент с индексом 0 сам по себе образует упорядоченную часть, поэтому вставлять начинают со второго элемента.', 'This line is correct: the element with index 0 is a sorted part by itself, and inserting starts from the second element.'),
    8: bi('Эта строка верна: элемент встаёт сразу за последним элементом, который не больше него.', 'This line is correct: the element goes right after the last element that is not greater than it.'),
  },
  concepts: ['csintro.insertion-sort'],
};

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m10.qf-insert', bi('Программа делает три первых шага сортировки вставками (вставляет элементы на местах 1, 2 и 3) и печатает список. Что она напечатает?', 'The program makes the first three steps of insertion sort (inserting the elements in places 1, 2 and 3) and prints the list. What will it print?'),
    'xs = [6, 2, 9, 1, 5]\nfor i in range(1, 4):\n    x = xs[i]\n    j = i - 1\n    while j >= 0 and x < xs[j]:\n        xs[j + 1] = xs[j]\n        j = j - 1\n    xs[j + 1] = x\nprint(xs)\n',
    {
      options: options(
        ['[1, 2, 6, 9, 5]', bi('Шаг 1 вставляет 2 перед 6, и получается [2, 6, 9, 1, 5]. На шаге 2 девятка больше шестёрки и остаётся на месте. Шаг 3 вставляет 1 в самое начало: [1, 2, 6, 9, 5]. До пятёрки на месте 4 очередь ещё не дошла.', 'Step 1 inserts 2 before 6: [2, 6, 9, 1, 5]. In step 2, 9 is greater than 6 and stays put. Step 3 inserts 1 at the very front: [1, 2, 6, 9, 5]. The five in place 4 has not had its turn yet.')],
        ['[1, 2, 5, 6, 9]', bi('Так выглядит полностью упорядоченный список, а цикл идёт по `range(1, 4)`, то есть по местам 1, 2 и 3, и пятёрку не трогает.', 'This is the fully sorted list, but the loop goes over `range(1, 4)`, that is, places 1, 2 and 3, and does not touch the five.')],
        ['[2, 6, 1, 9, 5]', bi('Единица не останавливается после одного сдвига: она сдвигается влево, пока слева есть элементы больше неё, то есть до самого начала.', 'The one does not stop after a single shift: it moves left while there are greater elements to its left, that is, all the way to the front.')],
      ),
      concepts: ['csintro.insertion-sort'],
    }),
  INSERTION_BUG,
  mcq('csintro.m10.qf-choose', bi('Нужно упорядочить 10 000 000 записей в случайном порядке, и сортировка должна работать одинаково быстро на любом входе. Какую из сортировок модуля выбрать?', 'You need to sort 10,000,000 records in random order, and the sort must be equally fast on any input. Which of the module’s sorts do you choose?'),
    options(
      [bi('Сортировку слиянием: порядка n log n сравнений на любом входе', 'Merge sort: on the order of n log n comparisons on any input'), bi('Верно: у дерева слияния всегда log₂ n уровней, а простые сортировки сделали бы около 5 · 10¹³ сравнений.', 'Right: the merge tree always has log₂ n levels, while the simple sorts would make about 5 · 10¹³ comparisons.')],
      [bi('Сортировку вставками', 'Insertion sort'), bi('Сортировка вставками хороша на почти упорядоченных данных, а на случайных делает около n²/4 сравнений.', 'Insertion sort is good on nearly sorted data, while on random data it makes about n²/4 comparisons.')],
      [bi('Быструю сортировку с первым элементом в качестве опорного', 'Quicksort with the first pivot'), bi('На случайных данных она быстра, но гарантии нет: на упорядоченном входе она делает порядка n² сравнений.', 'On random data it is fast, but there is no guarantee: on a sorted input it makes on the order of n² comparisons.')],
    ), { concepts: ['csintro.merge-sort', 'csintro.quicksort', 'csintro.insertion-sort'] }),
  {
    id: 'csintro.m10.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте сортировку с тем, сколько сравнений она делает на 1000 уже упорядоченных элементах.', 'Match each sort with how many comparisons it makes on 1000 already sorted elements.'),
    pairs: [
      { id: 'sel', left: bi('Сортировка выбором', 'Selection sort'), right: bi('499 500: она всегда ищет наименьший элемент среди всех оставшихся', '499,500: it always looks for the smallest element among all the remaining ones'), why: bi('Сортировка выбором делает n(n − 1)/2 = 1000 · 999 / 2 = 499 500 сравнений на любом входе.', 'Selection sort makes n(n − 1)/2 = 1000 · 999 / 2 = 499,500 comparisons on any input.') },
      { id: 'ins', left: bi('Сортировка вставками', 'Insertion sort'), right: bi('999: каждый элемент останавливается после одного сравнения', '999: each element stops after one comparison'), why: bi('На упорядоченном списке каждый из 999 вставляемых элементов сравнивается только с соседом слева.', 'On a sorted list each of the 999 inserted elements is compared only with its left neighbour.') },
      { id: 'qf', left: bi('Быстрая сортировка с первым элементом в качестве опорного и разбиением на месте', 'Quicksort with the first pivot and in-place partitioning'), right: bi('499 500: каждое разбиение отделяет только опорный элемент', '499,500: each partition splits off only the pivot'), why: bi('Куски уменьшаются на один элемент, и сравнений получается столько же, сколько у сортировки выбором.', 'The pieces shrink by one element, and there are as many comparisons as with selection sort.') },
      { id: 'cnt', left: bi('Сортировка подсчётом', 'Counting sort'), right: bi('0: она не сравнивает элементы', '0: it does not compare elements'), why: bi('Сортировка подсчётом только увеличивает счётчики значений и ни разу не сравнивает элементы между собой.', 'Counting sort only increases the counters of the values and never compares elements with each other.') },
    ],
    concepts: ['csintro.selection-sort', 'csintro.insertion-sort', 'csintro.quicksort', 'csintro.counting-sort'],
  } as QuizItem,
  mcq('csintro.m10.qf-stable', bi('Список посылок отсортировали устойчивой сортировкой сначала по весу, а потом по городу. Как теперь упорядочены посылки?', 'A list of parcels was sorted by a stable sort first by weight and then by city. How are the parcels ordered now?'),
    options(
      [bi('По городу, а внутри одного города — по весу', 'By city, and within one city by weight'), bi('Последняя сортировка задаёт главный ключ, а устойчивость сохраняет внутри одного города порядок, оставшийся от сортировки по весу.', 'The last sort sets the main key, and stability keeps, within equal cities, the order left over from sorting by weight.')],
      [bi('По весу, а внутри одного веса — по городу', 'By weight, and within one weight by city'), bi('Главный ключ задаёт последняя сортировка, а не первая.', 'The main key is set by the last sort, not the first.')],
      [bi('Только по городу, порядок внутри города случайный', 'Only by city, with a random order within a city'), bi('Так вышло бы, если бы сортировка была неустойчивой. Устойчивая сортировка сохраняет внутри каждого города порядок по весу.', 'That would happen with an unstable sort. A stable sort keeps the order by weight within each city.')],
    ), { concepts: ['csintro.stability'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[0], id: 'csintro.m10.pl-insert-q' },
  { ...FINAL_QUIZ[2], id: 'csintro.m10.pl-choose-q' },
  { ...FINAL_QUIZ[4], id: 'csintro.m10.pl-stable-q' },
];

export const M10_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m10.pl-choose', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.merge-sort', 'csintro.quicksort'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m10.pl-insert', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.insertion-sort'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m10.pl-stable', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.stability'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m10.final',
  block: 'csintro',
  title: bi('Итог модуля 10', 'Module 10 summary'),
  summary: bi('В квизе по всему модулю вы предскажете шаги сортировки вставками, найдёте в ней ошибку, выберете сортировку для большого случайного входа, сопоставите сортировки с числом сравнений на упорядоченном списке и разберётесь с сортировкой в два прохода.', 'In a quiz on the whole module you predict the steps of insertion sort, find a bug in it, choose a sort for a large random input, match sorts with their comparisons on a sorted list and work out a sort in two passes.'),
  introduces: [],
  uses: uses('sorting', 'selection-sort', 'insertion-sort', 'in-place', 'merge-sort', 'divide-and-conquer', 'quicksort', 'pivot', 'comparison-lower-bound', 'stability', 'counting-sort', 'timsort', 'worst-case', 'growth-rate'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.pyListSort], en: [R.pyListSort] },
  sections: [
    text('recap',
      'В этом модуле вы увидели, что одну и ту же задачу можно решить по-разному. Простые сортировки делают порядка n² сравнений, но сортировка вставками на почти упорядоченных данных работает почти линейно. Сортировка слиянием гарантирует порядка n log n сравнений на любом входе ценой дополнительной памяти, а быстрая сортировка достигает этого в среднем и резко замедляется при неудачном опорном элементе. Дерево решений показало, что сортировке сравнениями быстрее n log n не стать, а сортировка подсчётом обходит эту границу, потому что не сравнивает элементы. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you saw that the same problem can be solved in very different ways. The simple sorts make on the order of n² comparisons, but insertion sort is nearly linear on nearly sorted data. Merge sort guarantees n log n growth on any input at the cost of extra memory, while quicksort reaches it on average and slows down badly with an unlucky pivot. The decision tree showed that a comparison sort cannot become faster than n log n, while counting sort gets around this bound because it does not compare. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
