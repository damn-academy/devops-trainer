// Lesson 10.1 «Простые сортировки» (csintro.simple-sorts): why sorting
// matters (binary search of module 9 needs an ordered list, the sorting
// centre of this module), sorting by hand with a balance and a weighing
// counter, selection sort with its n(n − 1)/2 comparisons, insertion sort
// and its best case on a nearly sorted list, sorting in place, the first
// race (selection against insertion) and the insertion sort task with the
// race panel under the editor.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { race } from './models/race';
import { R } from './refs';
import { INSERT_AT, INSERTION, INSERTION_RACE, raced } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  predict('csintro.m10.q1-selection', bi('Программа делает два первых прохода сортировки выбором и печатает список. Что она напечатает?', 'The program makes the first two passes of selection sort and prints the list. What will it print?'),
    'xs = [5, 3, 8, 1, 4]\nfor i in range(2):\n    m = i\n    for j in range(i + 1, len(xs)):\n        if xs[j] < xs[m]:\n            m = j\n    xs[i], xs[m] = xs[m], xs[i]\nprint(xs)\n',
    {
      options: options(
        ['[1, 3, 8, 5, 4]', bi('Первый проход находит наименьший элемент, 1, и меняет его местами с 5: получается [1, 3, 8, 5, 4]. Второй проход ищет наименьший элемент среди элементов с индексами 1–4. Это 3, а тройка уже стоит на индексе 1, поэтому обмен ничего не меняет.', 'The first pass finds the smallest element, 1, and swaps it with 5: [1, 3, 8, 5, 4]. The second pass looks for the smallest element among those with indices 1–4. That is 3, which already stands at index 1, so the swap changes nothing.')],
        ['[1, 3, 4, 5, 8]', bi('Так выглядит полностью упорядоченный список, а программа делает только два прохода из четырёх.', 'This is the fully sorted list, while the program makes only two passes out of four.')],
        ['[1, 5, 8, 3, 4]', bi('Сортировка выбором не вставляет наименьший элемент в начало со сдвигом остальных, а меняет его местами с элементом, который стоял на этом месте. Поэтому 5 переходит туда, где стояла 1, и порядок 3, 8 не меняется.', 'Selection sort does not insert the smallest element at the front by shifting the others; it swaps it with the element that stood in that place. So 5 moves to where 1 was, and 3, 8 keep their order.')],
      ),
      concepts: ['csintro.selection-sort'],
    }),
  mcq('csintro.m10.q1-count', bi('Сколько сравнений делает сортировка выбором на списке из 10 элементов?', 'How many comparisons does selection sort make on a list of 10 elements?'),
    options(
      [bi('45 на любом списке', '45 on any list'), bi('Первый проход сравнивает 9 пар, второй 8 и так далее до одной: 9 + 8 + … + 1 = 10 · 9 / 2 = 45. Порядок элементов на это число не влияет.', 'The first pass compares 9 pairs, the second 8, and so on down to one: 9 + 8 + … + 1 = 10 · 9 / 2 = 45. The order of the elements does not affect this number.')],
      [bi('9, если список уже упорядочен', '9, if the list is already sorted'), bi('Так бывает у сортировки вставками. Сортировка выбором не знает, что список упорядочен, и на каждом проходе всё равно ищет наименьший элемент среди всех оставшихся.', 'That happens with insertion sort. Selection sort does not know that the list is sorted and still looks for the smallest among all the remaining ones.')],
      [bi('100', '100'), bi('Число n² = 100 служит лишь оценкой сверху. Каждый проход смотрит только на оставшиеся элементы, поэтому сравнений получается меньше половины от 100, то есть 45.', 'n² = 100 is only an upper bound. Each pass looks only at the remaining elements, so there are fewer than half of 100 comparisons, namely 45.')],
    ), { concepts: ['csintro.selection-sort'] }),
  mcq('csintro.m10.q1-nearly', bi('Список из 10 000 заказов уже упорядочен по времени, но в конец добавили три новых. Какая из двух сортировок справится быстрее и почему?', 'A list of 10,000 orders is already sorted by time, but three new ones were added at the end. Which of the two sorts will be faster, and why?'),
    options(
      [bi('Вставками: почти каждый элемент остаётся на месте после одного сравнения', 'Insertion sort: almost every element stays in place after one comparison'), bi('Верно. Каждый старый заказ сортировка вставками проверяет одним сравнением, и влево сдвигаются только три новых заказа. Сортировка выбором при любом порядке сделает около 50 миллионов сравнений.', 'Right: the old orders take one comparison each, and only the three new ones are shifted left. Selection sort makes about 50 million comparisons on any order.')],
      [bi('Выбором: она делает меньше перемещений', 'Selection sort: it makes fewer moves'), bi('Перемещений у сортировки выбором в самом деле мало, но сравнений она делает около n²/2 на любом входе, и время работы здесь определяют сравнения.', 'It does make few moves, but about n²/2 comparisons on any input, and they decide the matter here.')],
      [bi('Одинаково: обе сортировки квадратичные', 'The same: both sorts are quadratic'), bi('Обе сортировки квадратичны в худшем случае, но на почти упорядоченном списке сортировка вставками делает всего около n шагов.', 'Both are quadratic in the worst case, but insertion sort takes about n steps on a nearly sorted list.')],
    ), { concepts: ['csintro.insertion-sort'] }),
];

export const L1: Lesson = {
  id: 'csintro.simple-sorts',
  block: 'csintro',
  title: bi('Простые сортировки', 'Simple sorts'),
  summary: bi(
    'Двоичный поиск из модуля 9 работает только на упорядоченном списке, а упорядочить его тоже стоит шагов. Урок начинается с коробок, которые нужно расставить по весу руками, затем разбирает сортировку выбором и сортировку вставками, считает их сравнения и запускает первую гонку, в которой на почти упорядоченном списке сортировка вставками обгоняет сортировку выбором во много раз. В конце вы пишете сортировку вставками и выпускаете её на дорожку гонки.',
    'Binary search from module 9 works only on a sorted list, and putting a list in order costs steps too. The lesson starts with boxes to be arranged by weight by hand, then walks through selection sort and insertion sort, counts their comparisons and runs the first race: on a nearly sorted list insertion sort overtakes selection sort many times over. At the end you write insertion sort and release it onto a lane of the race.'),
  introduces: ['csintro.sorting', 'csintro.selection-sort', 'csintro.insertion-sort', 'csintro.in-place'],
  uses: uses('step-count', 'input-size', 'worst-case', 'growth-rate', 'big-o', 'binary-search', 'for-loop', 'while-loop', 'range', 'function', 'list', 'index', 'mutability'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.pySorting], en: [R.pySorting] },
  sections: [
    text('hook',
      'Двоичный поиск из модуля 9 работает, только если полка заранее упорядочена. Расставить элементы по возрастанию называют **сортировкой**, и разные способы сортировки тратят очень разное число шагов. Начните руками: ниже стоят восемь коробок со скрытыми весами, а весы показывают, какая из двух тяжелее. Расставьте коробки от лёгкой к тяжёлой и постарайтесь обойтись меньшим числом взвешиваний.',
      'Binary search from module 9 works only if the shelf is sorted in advance. Putting elements in ascending order is called **sorting**, and different ways of sorting spend very different numbers of steps. Start by hand: below stand eight boxes with hidden weights, and the balance shows which of two is heavier. Put the boxes in order from light to heavy and try to use as few weighings as you can.',
      'try'),
    { id: 'hand', kind: 'widget', step: 'try', widget: 'csintro.handsort', props: {} },
    text('selection',
      'Многие ищут самую лёгкую коробку и ставят её первой, потом ищут самую лёгкую среди остальных и ставят второй. Это **сортировка выбором**: на восьми коробках она всегда делает 28 сравнений, а на тысяче заказов — 499 500. Другой способ знаком тем, кто держал в руках карты: берите элементы по одному слева направо и сдвигайте каждый влево, пока слева не окажется элемент не больше него. Это **сортировка вставками**. В гонке ниже обе сортировки упорядочивают один и тот же ряд, а каждое сравнение или перемещение элемента занимает один тик. Отметьте, кто придёт первым на почти упорядоченном ряду, затем переключите порядок на обратный.',
      'Many people look for the lightest box and put it first, then look for the lightest of the rest and put it second. This is **selection sort**: on eight boxes it always makes 28 comparisons, and on a thousand orders 499,500. Another way is familiar to anyone who has held playing cards: take the elements one by one from left to right and move each to the left until the element on its left is not greater. This is **insertion sort**. In the race below both sorts order the same row, and each comparison or move of an element takes one tick. Mark who will finish first on a nearly sorted row, then switch the order to reversed.',
      'explain'),
    race('race', { lanes: ['selection', 'insertion'], size: 100, order: 'nearly', offer: ['selection', 'insertion'] }),
    ...more(
      text('selection-more',
        'На первом проходе сортировка выбором сравнивает первый элемент со всеми остальными, то есть делает n − 1 сравнение, на втором n − 2 и так далее до одного. Всего выходит (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 сравнений. Число сравнений растёт как n² на любом входе: даже на упорядоченном списке сортировка выбором не может узнать, что он уже упорядочен, не просмотрев все оставшиеся элементы.',
        'On the first pass selection sort compares the first element with all the others, that is, it makes n − 1 comparisons, on the second n − 2, and so on down to one. In all that is (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 comparisons. The count grows as n² on any input: even on a sorted list selection sort cannot learn that it is sorted without looking at all the remaining elements.'),
      text('insertion-more',
        'В худшем случае, когда список упорядочен в обратном порядке, сортировка вставками сдвигает каждый новый элемент до самого начала, и сравнений снова получается n(n − 1)/2. На почти упорядоченном списке каждый элемент останавливается после одного-двух сравнений, и всего их около n. Обе сортировки переставляют элементы внутри самого списка и не заводят второго списка такой же длины. Такую сортировку называют **сортировкой на месте**.',
        'In the worst case, when the list is in reverse order, insertion sort moves every new element to the very start, and the comparisons again come to n(n − 1)/2. On a nearly sorted list each element stops after one or two comparisons, and there are about n in all. Both sorts rearrange the elements inside the list itself and do not set up a second list of the same length. Such a sort is called an **in-place sort**.'),
    ),
    text('race-meaning',
      'На почти упорядоченном ряду из 100 элементов сортировка вставками финиширует, сделав чуть больше сотни сравнений, а сортировка выбором делает все 4950. На обратном порядке сортировка вставками утрачивает преимущество: каждый элемент сдвигается в начало списка, сравнений у обеих сортировок становится одинаково много, а перемещений сортировка вставками делает даже больше. Порядок роста в худшем случае у них один и тот же, n², но на входах, которые встречаются на практике, они ведут себя по-разному. Сортировку вставками не зря выбирают для коротких и почти упорядоченных списков; в уроке 10.4 вы увидите, что ею пользуется и встроенная сортировка Python.',
      'On a nearly sorted row of 100 elements insertion sort finishes after a little more than a hundred comparisons, while selection sort makes all 4950. On the reversed order insertion sort loses its advantage: each element travels to the front, both make equally many comparisons, and insertion sort even makes more moves. Their growth rate in the worst case is the same, n², but on the inputs met in practice they behave differently. Insertion sort is chosen for short and nearly sorted lists for good reason; in lesson 10.4 you will see that the built-in sort of Python uses it too.',
      'explain'),
    text('insert-intro',
      'Прежде чем писать всю сортировку, запишите одно её действие: вставку одного элемента среди уже упорядоченных. В функции ниже готово всё, кроме одной строки.',
      'Before writing the whole sort, write down one of its actions: inserting one element among those already sorted. Everything in the function below is ready except one line.',
      'practice'),
    code('insert-at', INSERT_AT, { step: 'practice' }),
    text('task-intro',
      'Теперь соберите из этого действия всю сортировку вставками: шаги подписаны в заготовке комментариями. Проверка прогонит функцию на 300 случайных списках, в том числе на пустом. Когда она пройдёт, кнопка «Выпустить мою сортировку» выпустит вашу функцию на третью дорожку гонки.',
      'Now build the whole insertion sort from this action: the steps are written in the starter as comments. The check runs the function on 300 random lists, the empty one among them. When it passes, the button Release my sort sends your function onto the third lane of the race.',
      'practice'),
    raced('insertion-task', INSERTION, INSERTION_RACE),
    text('insertion-count',
      'Сравнением проверка считает каждое применение операторов `<`, `<=`, `>`, `>=` или `==` к двум элементам списка. Гонка под редактором запускает вашу функцию на том же ряду, что и остальные дорожки, и показывает каждое её сравнение и каждую запись в список.',
      'The check counts as a comparison every use of the operators `<`, `<=`, `>`, `>=` or `==` on two elements of the list. The race under the editor runs your function on the same row as the other lanes and shows each of its comparisons and each write into the list.',
      'explain'),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
