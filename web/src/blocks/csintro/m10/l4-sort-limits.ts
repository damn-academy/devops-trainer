// Lesson 10.4 «Пределы сортировки» (csintro.sort-limits): the decision tree
// of a comparison sort and the lower bound of log₂(n!) comparisons, with the
// decision model and its break (a tree of depth 2 for three elements);
// counting sort (plus) as a sort that does not compare; stability; and how
// Python sorts: Timsort (plus) with runs, binary insertion sort and, since
// Python 3.11, the powersort merge policy. The counting sort task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { COUNTING } from './tasks';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m10.q4-bound', bi('Кто-то утверждает, что придумал сортировку, которая только сравнивает элементы и упорядочивает любые 4 разных числа не больше чем за 4 сравнения. Почему это невозможно?', 'Someone claims to have invented a sort that only compares elements and orders any 4 different numbers in at most 4 comparisons. Why is this impossible?'),
    options(
      [bi('Четыре числа можно расставить 24 способами, а 4 сравнения различают не больше 2⁴ = 16 случаев', 'Four numbers can be arranged in 24 ways, while 4 comparisons tell apart at most 2⁴ = 16 cases'), bi('Верно: у дерева решений глубины 4 не больше 16 листьев, а нужно 24, по одному на каждую перестановку. Нужно хотя бы 5 сравнений, ведь log₂ 24 ≈ 4,58.', 'Right: a decision tree of depth 4 has at most 16 leaves, while 24 are needed, one for each order. At least 5 comparisons are needed, since log₂ 24 ≈ 4.58.')],
      [bi('Потому что сортировка выбором делает 6 сравнений', 'Because selection sort makes 6 comparisons'), bi('Число сравнений одной конкретной сортировки не доказывает, что меньше сделать нельзя. Невозможность доказывают через число перестановок: их больше, чем случаев, которые различают четыре сравнения.', 'What one particular sort makes does not prove that fewer is impossible. The proof rests on the number of orders: there are more of them than four comparisons can tell apart.')],
      [bi('Это возможно, если числа почти упорядочены', 'It is possible if the numbers are nearly sorted'), bi('Утверждение было про любые четыре числа, а значит, и про худший случай.', 'The claim was about any four numbers, and so about the worst case too.')],
    ), { concepts: ['csintro.comparison-lower-bound'] }),
  predict('csintro.m10.q4-stable', bi('Встроенная сортировка Python устойчива. Что напечатает программа?', 'The built-in sort of Python is stable. What will the program print?'),
    "orders = [['Ann', 2], ['Bob', 1], ['Cid', 2], ['Dee', 1]]\norders.sort(key=lambda o: o[1])\nprint([o[0] for o in orders])\n",
    {
      options: options(
        ["['Bob', 'Dee', 'Ann', 'Cid']", bi('Заказы сортируются по второму полю: сначала идут заказы с единицей, потом заказы с двойкой. Внутри каждой группы устойчивая сортировка сохраняет исходный порядок: Bob был раньше Dee, а Ann раньше Cid.', 'The orders are sorted by the second field: those with one first, then those with two. Within each group a stable sort keeps the original order: Bob came before Dee, and Ann before Cid.')],
        ["['Dee', 'Bob', 'Cid', 'Ann']", bi('Устойчивая сортировка не переворачивает равные элементы, а сохраняет их исходный порядок.', 'A stable sort does not reverse equal elements; it keeps their original order.')],
        ["['Ann', 'Bob', 'Cid', 'Dee']", bi('Такой порядок получился бы при сортировке по имени, а здесь ключом служит второе поле, `o[1]`.', 'That would be sorting by name. Here the key is the second field, `o[1]`.')],
      ),
      concepts: ['csintro.stability'],
    }),
  mcq('csintro.m10.q4-counting', bi('Почему сортировка подсчётом упорядочивает миллион оценок от 0 до 5 быстрее, чем позволяет нижняя граница log₂(n!)?', 'Why does counting sort order a million marks from 0 to 5 faster than the lower bound of log₂(n!) allows?'),
    options(
      [bi('Граница относится только к сортировкам, которые узнают порядок сравнениями, а сортировка подсчётом не сравнивает элементы', 'The bound applies only to sorts that learn the order by comparisons, and counting does not compare elements'), bi('Верно: сортировка подсчётом пользуется тем, что ключей всего шесть, и сразу относит каждую оценку к её счётчику.', 'Right: counting sort uses the fact that there are only six keys and puts each mark straight into its counter.')],
      [bi('Граница неверна для больших n', 'The bound is wrong for large n'), bi('Граница верна при любом n, но только для сортировок сравнениями.', 'The bound holds for any n, but only for comparison sorts.')],
      [bi('Сортировка подсчётом тоже делает n log n операций', 'Counting also makes n log n operations'), bi('Сортировка подсчётом проходит оценки один раз и потом выписывает шесть счётчиков, поэтому число операций растёт как n.', 'Counting goes over the marks once and then writes out six counters: the operations grow as n.')],
    ), { concepts: ['csintro.counting-sort', 'csintro.comparison-lower-bound'] }),
];

export const L4: Lesson = {
  id: 'csintro.sort-limits',
  block: 'csintro',
  title: bi('Пределы сортировки', 'The limits of sorting'),
  summary: bi(
    'Можно ли сортировать сравнениями быстрее, чем за n log n сравнений? Урок рисует сортировку трёх элементов деревом решений и показывает, почему трёх сравнений в худшем случае не избежать, а для n элементов нужно не меньше log₂(n!) сравнений. Затем он показывает сортировку подсчётом, которая обходит эту границу, объясняет устойчивость и рассказывает, как сортирует сам Python.',
    'Can comparisons sort faster than n log n? The lesson draws the sort of three elements as a decision tree and shows why three comparisons cannot be avoided in the worst case, while n elements need at least log₂(n!) comparisons. Then it shows counting sort, which gets around this bound, explains stability and tells how Python itself sorts.'),
  introduces: ['csintro.comparison-lower-bound', 'csintro.stability', 'csintro.counting-sort', 'csintro.timsort'],
  uses: uses('sorting', 'selection-sort', 'insertion-sort', 'merge-sort', 'quicksort', 'worst-case', 'growth-rate', 'big-o', 'logarithm', 'function', 'list', 'dictionary'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.pyListSort, R.pySorting, R.listsort, R.powersort], en: [R.pyListSort, R.pySorting, R.listsort, R.powersort] },
  sections: [
    text('hook',
      'Сортировка слиянием и быстрая сортировка с удачным опорным элементом делают порядка n log n сравнений. Естественно спросить, можно ли быстрее: вдруг есть хитрая сортировка, которой хватает, скажем, 3n сравнений? Чтобы ответить, нужно рассуждать не об одной сортировке, а сразу обо всех, которые узнают порядок только сравнениями. Для такого рассуждения есть удобная картинка.',
      'Merge sort and quicksort with a good pivot make on the order of n log n comparisons. It is natural to ask whether it can be done faster: what if there is a clever sort that needs, say, 3n comparisons? To answer, you have to reason not about one sort but about all sorts at once that learn the order only by comparisons. There is a handy picture for this.',
      'hook'),
    text('tree',
      'Любую сортировку, которая только сравнивает элементы, можно нарисовать деревом решений. В каждой развилке стоит вопрос «a < b?», ответ «да» ведёт в одну ветку, «нет» — в другую, а в каждом листе записан порядок, который сортировка выдаст. Путь от корня до листа состоит из сравнений, которые сортировка сделала на одном входе, а самый длинный путь, то есть глубина дерева, равен числу сравнений в худшем случае.\n\nТри разных элемента можно расставить шестью способами, и каждому нужен свой лист: если бы две перестановки привели в один лист, сортировка выдала бы для одной из них неверный ответ. У дерева глубины 2 не больше четырёх листьев, поэтому трёх элементов двумя сравнениями не упорядочить. Модель ниже показывает это на деле.',
      'Any sort that only compares elements can be drawn as a decision tree. Each fork holds a question “a < b?”, the answer “yes” leads into one branch and “no” into the other, and each leaf holds the order the sort will give. A path from the root to a leaf is the comparisons the sort made on one input, and the longest path, the depth of the tree, is the number of comparisons in the worst case.\n\nThree different elements can be arranged in six ways, and each needs a leaf of its own: if two orders led to one leaf, the sort would give a wrong answer for one of them. A tree of depth 2 has at most four leaves, so three elements cannot be sorted with two comparisons. The model below shows this in practice.',
      'explain'),
    { id: 'decision', kind: 'explainer', step: 'look', explainer: 'csintro.decision' },
    text('bound',
      'То же рассуждение работает для любого n: у n элементов n! перестановок, поэтому глубина дерева не меньше log₂(n!). Это **нижняя граница сравнений**: любой сортировке сравнениями в худшем случае нужно около n log₂ n сравнений, и сортировку слиянием почти не обогнать.',
      'The same argument works for any n: n elements have n! orders, so the depth of the tree is at least log₂(n!). This is the **lower bound on comparisons**: any comparison sort needs about n log₂ n comparisons in the worst case, and merge sort can hardly be beaten.', 'explain'),
    ...more(text('bound-more',
      'То же рассуждение работает для любого n. У n элементов n! = 1 · 2 · … · n перестановок, у дерева глубины d не больше 2ᵈ листьев, а листьев должно быть не меньше n!. Значит, 2ᵈ ≥ n!, то есть d ≥ log₂(n!). Это **нижняя граница сравнений**: любой сортировке, которая только сравнивает элементы, в худшем случае нужно не меньше log₂(n!) сравнений. При больших n величина log₂(n!) растёт как n log₂ n: для 4096 элементов это около 43 250, а n · log₂ n = 49 152. Сортировка слиянием из урока 10.2 делает на 4096 случайных элементах около 44 000 сравнений, так что её почти не обогнать. Поэтому хитрой сортировки сравнениями, которой хватало бы 3n сравнений, не существует.',
      'The same reasoning works for any n. There are n! = 1 · 2 · … · n orders of n elements, a tree of depth d has at most 2ᵈ leaves, and there must be at least n! leaves. So 2ᵈ ≥ n!, that is, d ≥ log₂(n!). This is the **comparison lower bound**: any sort that only compares needs at least log₂(n!) comparisons in the worst case. For large n the quantity log₂(n!) grows as n log₂ n: for 4096 elements it is about 43,250, while n · log₂ n = 49,152. Merge sort from lesson 10.2 makes about 44,000 comparisons on 4096 random elements, so it can hardly be beaten. So no clever comparison sort that needs only 3n comparisons exists.')),
    ...more(
      text('counting',
        'Граница говорит только о сортировках, которые узнают порядок сравнениями. Если ключами служат небольшие целые числа, например оценки от 0 до 5, сравнивать их не нужно вовсе. **Сортировка подсчётом** заводит по счётчику на каждое возможное значение, проходит список один раз и увеличивает счётчик каждого встреченного значения, а потом выписывает значения по порядку столько раз, сколько их насчитала. Число операций растёт как n плюс число возможных значений, то есть линейно. В гонке лабораторной работы у дорожки «подсчётом» счётчик сравнений всё время стоит на нуле. Платить за это приходится памятью на счётчики, поэтому для ключей от 0 до миллиарда сортировка подсчётом уже не годится.',
        'The bound speaks only of sorts that learn the order by comparisons. If the keys are small whole numbers, such as marks from 0 to 5, there is no need to compare them at all. **Counting sort** sets up a counter for every possible value, goes over the list once and increases the counter of each value it meets, and then writes the values out in order as many times as it counted them. The operations come to n plus the number of possible values, that is, linear. In the race of the lab, the lane “counting” keeps its comparison counter at zero all the time. The price is memory for the counters: for keys from 0 to a billion counting no longer works.'),
    ),
    text('stability',
      'Заказы часто сортируют по одному полю, например по времени доставки, а у многих заказов время одинаковое. **Устойчивость сортировки** — это обещание не менять исходный порядок элементов с равными ключами: если заказ А пришёл раньше заказа Б и время у них одно, после устойчивой сортировки А по-прежнему стоит раньше Б.',
      'Orders are often sorted by one field, such as delivery time, and many orders share the same time. **Stability** of a sort is the promise not to change the original order of elements with equal keys: if order A arrived before order B and their times are equal, after a stable sort A still stands before B.', 'explain'),
    ...more(text('stability-full',
      'У сортировок есть ещё одно свойство, о котором легко забыть. Заказы часто сортируют по одному полю, например по времени доставки, а у многих заказов время одинаковое. **Устойчивость сортировки** — это обещание не менять исходный порядок элементов с равными ключами: если заказ А пришёл раньше заказа Б и время у них одно, после устойчивой сортировки А по-прежнему стоит раньше Б. Это позволяет сортировать в несколько проходов: сначала по времени, затем по району, и внутри района заказы останутся упорядоченными по времени.',
      'Sorts have one more property that is easy to forget. Orders are often sorted by one field, such as delivery time, and many orders share the same time. **Stability** is the promise not to change the original order of elements with equal keys: if order A came before order B and they have the same time, after a stable sort A still stands before B. This makes it possible to sort in several passes: first by time, then by district, and within a district the orders stay sorted by time.')),
    ...more(
      text(
        'stability-more',
        'Сортировка вставками из урока 10.1 устойчива, потому что сдвигает элемент влево только мимо строго больших элементов. Сортировка слиянием устойчива, если при равенстве брать элемент из левой половины, как делает `merge` из урока 10.2. Сортировка выбором, которая меняет элементы местами через весь список, и быстрая сортировка с разбиением на месте обычно неустойчивы.',
        'Insertion sort from lesson 10.1 is stable, because it shifts an element to the left only past strictly greater ones. Merge sort is stable if, on equality, it takes the element from the left half, as `merge` from lesson 10.2 does. Selection sort, which swaps elements across the whole list, and quicksort with in-place partitioning are usually unstable.',
      ),
    ),
    ...more(
      text('timsort',
        'Встроенные `sorted` и `list.sort` в Python работают по алгоритму **Timsort**, который Тим Петерс написал для Python 2.3 в 2002 году. Документация Python гарантирует, что эта сортировка устойчива. Timsort проходит список слева направо и ищет в нём уже упорядоченные куски; слишком короткие куски он дополняет сортировкой вставками с двоичным поиском места, а затем сливает куски попарно. Поэтому на почти упорядоченных данных ему хватает около n сравнений, как сортировке вставками, а на случайных он ведёт себя как сортировка слиянием. Порядок, в котором сливаются куски, с Python 3.11 выбирается по правилу powersort Иэна Манро и Себастьяна Вильда. Так в одном алгоритме соединены почти все идеи этого модуля.',
        'The built-in `sorted` and `list.sort` in Python work by the **Timsort** algorithm, which Tim Peters wrote for Python 2.3 in 2002. The Python documentation guarantees that this sort is stable. Timsort goes over the list from left to right and looks for runs that are already in order; runs that are too short it extends with insertion sort that finds the place by binary search, and then it merges the runs in pairs. So on nearly sorted data it needs about n comparisons, like insertion sort, while on random data it behaves like merge sort. The order in which runs are merged has been chosen since Python 3.11 by the powersort rule of Ian Munro and Sebastian Wild. In this way one algorithm brings together almost all the ideas of this module.'),
    ),
    text('task-intro',
      'Напишите сортировку подсчётом для экзаменационных оценок. Проверка сравнит ответы с эталоном и замерит, как растёт число операций при удвоении числа оценок; сортировка, которая сравнивает оценки попарно, предел не пройдёт.',
      'Write counting sort for exam marks. The check compares the answers with a reference and measures how the operations grow as the number of marks doubles; a sort that compares marks in pairs will not pass the limit.',
      'practice'),
    code('counting-task', COUNTING, { step: 'practice' }),
    text('counting-check',
      'Проверка считает операции так же, как в модуле 9: каждое повторение цикла, каждый вызов функции и каждый элемент списка, который просматривают `in`, `count` и `index`. Список счётчиков из шести элементов не растёт с числом оценок, поэтому обращения к нему по номеру дёшевы.',
      'Operations are counted as in module 9: every repetition of a loop, every function call and the elements that `in`, `count` and `index` look at in a list. The list of six counters does not grow with the number of marks, so access to it by position is cheap.',
      'explain'),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
