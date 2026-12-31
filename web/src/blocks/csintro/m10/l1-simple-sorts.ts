// Lesson 10.1 «Простые сортировки» (csintro.simple-sorts): why sorting
// matters (binary search of module 9 needs an ordered list, the sorting
// centre of this module), sorting by hand with a balance and a weighing
// counter, selection sort with its n(n − 1)/2 comparisons, insertion sort
// and its best case on a nearly sorted list, sorting in place, the first
// race (selection against insertion) and the insertion sort task with the
// race panel under the editor.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { race } from './models/race';
import { R } from './refs';
import { INSERTION, INSERTION_RACE, raced } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  predict('csintro.m10.q1-selection', bi('Программа делает два первых прохода сортировки выбором и печатает список. Что она напечатает?', 'The program makes the first two passes of selection sort and prints the list. What will it print?'),
    'xs = [5, 3, 8, 1, 4]\nfor i in range(2):\n    m = i\n    for j in range(i + 1, len(xs)):\n        if xs[j] < xs[m]:\n            m = j\n    xs[i], xs[m] = xs[m], xs[i]\nprint(xs)\n',
    {
      options: options(
        ['[1, 3, 8, 5, 4]', bi('Первый проход находит наименьший элемент, 1, и меняет его местами с 5: получается [1, 3, 8, 5, 4]. Второй проход ищет наименьший элемент на местах 1–4. Это 3, а тройка уже стоит на месте 1, поэтому обмен ничего не меняет.', 'The first pass finds the smallest element, 1, and swaps it with 5: [1, 3, 8, 5, 4]. The second pass looks for the smallest element in places 1–4. That is 3, which already stands in place 1, so the swap changes nothing.')],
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
      'В модуле 9 двоичный поиск находил код среди миллиона кодов за двадцать сравнений, но с условием: полка должна быть упорядочена заранее. В этом модуле вы работаете в сортировочном центре службы доставки. За день туда приходят десятки тысяч заказов, и курьерам нужен список, упорядоченный по времени доставки, чтобы по нему искать и раздавать маршруты. Расставить элементы по возрастанию — задача настолько частая, что у неё есть своё имя: **сортировка**. Сортировка тоже стоит шагов, и число шагов у разных способов сортировки сильно различается.',
      'In module 9 binary search found a code among a million in twenty comparisons, but on one condition: the shelf had to be ordered beforehand. In this module you work at the sorting centre of a delivery service. Tens of thousands of orders arrive there in a day, and the couriers need a list ordered by delivery time to search it and hand out routes. Arranging elements in ascending order is such a frequent task that it has a name of its own: **sorting**. Sorting costs steps too, and different ways cost very different amounts.',
      'hook'),
    text('hand-intro',
      'Начните с сортировки руками. Ниже восемь коробок, веса которых не видны, и весы: за одно взвешивание весы говорят, какая из двух коробок тяжелее. Расставьте коробки от лёгкой к тяжёлой и следите за счётчиком взвешиваний. Взвешивание здесь играет роль сравнения в программе, потому что сортировка тоже узнаёт порядок, только сравнивая элементы попарно.',
      'Start by sorting by hand. Below are eight boxes whose weights are hidden, and a balance: one weighing tells which of two boxes is heavier. Arrange the boxes from the lightest to the heaviest and watch the weighing counter. A weighing here plays the part of a comparison in a program: a sort also learns the order only by comparing two elements.',
      'try'),
    { id: 'hand', kind: 'widget', step: 'try', widget: 'csintro.handsort', props: {} },
    howto('hand-howto',
      'Нажмите на две коробки, чтобы выбрать их, а затем нажмите «Взвесить», и более тяжёлая коробка получит метку. Кнопка «Поменять местами» переставляет две выбранные коробки. Когда решите, что коробки стоят по порядку, нажмите «Готово»: если порядок верный, веса откроются и вы увидите, сколько взвешиваний понадобилось бы двум сортировкам этого урока. Кнопка «Новые коробки» перемешивает веса.',
      'Press two boxes to choose them, then Weigh: the heavier box gets a mark. Swap exchanges the two chosen boxes. When you decide the boxes stand in order, press Done: if the order is right, the weights open and you see how many weighings the two sorts of this lesson would have needed. New boxes shuffles the weights.'),
    text('selection',
      'Многие, сортируя руками, ищут самую лёгкую коробку и ставят её первой, потом ищут самую лёгкую среди остальных и ставят второй. Это **сортировка выбором**. На первом проходе она сравнивает первый элемент со всеми остальными, то есть делает n − 1 сравнение, на втором n − 2 и так далее до одного. Всего выходит (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 сравнений: для восьми коробок это 28 сравнений, а для тысячи заказов 499 500. Число сравнений растёт как n², причём на любом входе: даже на упорядоченном списке сортировка выбором не может узнать, что он уже упорядочен, не просмотрев все оставшиеся элементы.',
      'Many people sorting by hand look for the lightest box and put it first, then look for the lightest among the rest and put it second. This is **selection sort**. On the first pass it compares the first element with all the others, that is, it makes n − 1 comparisons, on the second n − 2, and so on down to one. In all this makes (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 comparisons: 28 for eight boxes and 499,500 for a thousand orders. This grows as n², and, importantly, on any input: even on a sorted list selection sort cannot learn that it is already sorted without looking at all the remaining elements.',
      'explain'),
    text('insertion',
      'Другой способ знаком тем, кто держал в руках карты. Берите элементы по одному слева направо и вставляйте каждый на своё место среди уже упорядоченных: сдвигайте его влево, пока слева не окажется элемент не больше него. Это **сортировка вставками**. В худшем случае, когда список упорядочен в обратном порядке, каждый новый элемент сдвигается до самого начала списка, и сравнений снова получается n(n − 1)/2. Зато на почти упорядоченном списке каждый элемент останавливается после одного-двух сравнений, и всего их около n. Списки, которые уже почти упорядочены, на практике встречаются часто: так бывает, когда к вчерашнему упорядоченному списку дописывают несколько новых заказов.\n\nОбе сортировки переставляют элементы внутри самого списка и не заводят второго списка такой же длины. Такую сортировку называют **сортировкой на месте**: ей нужно лишь несколько переменных дополнительной памяти, сколько бы элементов ни было в списке.',
      'Another way is familiar to anyone who has held a hand of cards. Take the elements one by one from left to right and insert each into its place among those already sorted: shift it to the left until the element to its left is not greater than it. This is **insertion sort**. In the worst case, when the list is in reverse order, each new element travels all the way to the front, and there are again n(n − 1)/2 comparisons. On a nearly sorted list, however, each element stops after one or two comparisons, and in all there are about n of them. Lists that are already nearly sorted are common in practice: a few new orders were added to yesterday’s sorted list.\n\nBoth sorts rearrange the elements inside the list itself and set up no second list of the same length. Such a sort is called **in-place sorting**: it needs just a few variables of extra memory, however many elements the list has.',
      'explain'),
    text('race-intro',
      'Теперь посмотрите на обе сортировки в гонке. На каждой дорожке своя сортировка упорядочивает один и тот же ряд, а модельные часы считают время в тиках: каждая операция, то есть сравнение или перемещение элемента, занимает один тик. Начните со 100 почти упорядоченных элементов, предскажите победителя, а затем переключите порядок на обратный и предскажите снова.',
      'Now look at both sorts in a race. On each lane its own sort puts the same row in order, and the model clock runs in ticks: one operation, a comparison or a move of an element, is one tick. Start with 100 nearly sorted elements, forecast the winner, then switch the order to reversed and forecast again.',
      'look'),
    race('race', { lanes: ['selection', 'insertion'], size: 100, order: 'nearly', offer: ['selection', 'insertion'] }),
    howto('race-howto',
      'Над дорожками вы выбираете число элементов, начальный порядок, сортировку для каждой дорожки и скорость. Перед стартом отметьте, какая дорожка, по-вашему, придёт первой: без ответа «Старт» не запускает гонку. «Шаг» выполняет одну операцию на каждой дорожке и подписывает, что произошло. Пока элементов не больше 100, каждый из них нарисован столбиком, высота которого равна значению. При 500 и 2000 элементах каждый элемент нарисован точкой, и упорядоченный ряд выглядит как прямая линия из нижнего левого угла в верхний правый. Под каждой дорожкой показано, сколько сравнений и перемещений сделала её сортировка.',
      'Above the lanes you choose the number of elements, the starting order, the sort of each lane and the speed. Before the start mark which lane you think will finish first: without an answer Start does not run the race. Step performs one operation on every lane and says what happened. Up to 100 elements each element is a bar whose height equals its value; with 500 and 2000 elements each element is a dot, and a sorted row looks like a straight line from bottom left to top right. Under each lane are its comparisons and moves.'),
    text('race-meaning',
      'На почти упорядоченном ряду из 100 элементов сортировка вставками финиширует, сделав чуть больше сотни сравнений, а сортировка выбором делает все 4950. На обратном порядке сортировка вставками утрачивает преимущество: каждый элемент сдвигается в начало списка, сравнений у обеих сортировок становится одинаково много, а перемещений сортировка вставками делает даже больше. Порядок роста в худшем случае у них один и тот же, n², но на входах, которые встречаются на практике, они ведут себя по-разному. Сортировку вставками не зря выбирают для коротких и почти упорядоченных списков; в уроке 10.4 вы увидите, что ею пользуется и встроенная сортировка Python.',
      'On a nearly sorted row of 100 elements insertion sort finishes after a little more than a hundred comparisons, while selection sort makes all 4950. On the reversed order insertion sort loses its advantage: each element travels to the front, both make equally many comparisons, and insertion sort even makes more moves. Their growth rate in the worst case is the same, n², but on the inputs met in practice they behave differently. Insertion sort is chosen for short and nearly sorted lists for good reason; in lesson 10.4 you will see that the built-in sort of Python uses it too.',
      'explain'),
    text('task-intro',
      'Напишите сортировку вставками сами. Проверка не ограничится примером: она прогонит функцию на 300 случайных списках, среди которых есть пустой список, список из одного элемента и списки с повторами, а потом посчитает сравнения на почти упорядоченном списке. Когда проверка пройдёт, нажмите под редактором кнопку «Выпустить мою сортировку», и ваша функция выйдет на третью дорожку гонки.',
      'Write insertion sort yourself. The check will not stop at an example: it runs the function on 300 random lists, among them the empty one, a list of one element and lists with repeats, and then counts the comparisons on a nearly sorted list. When the check passes, press Release my sort under the editor: your function goes out onto the third lane of the race.',
      'practice'),
    raced('insertion-task', INSERTION, INSERTION_RACE),
    howto('insertion-howto',
      'Сравнением проверка считает каждое применение операторов `<`, `<=`, `>`, `>=` или `==` к двум элементам списка. Гонка под редактором запускает вашу функцию на том же ряду, что и остальные дорожки, и записывает каждое её сравнение и каждую запись в список; если операций больше 200 000, журнал обрезается, а счётчики показывают полные числа.',
      'The check counts as a comparison every use of the operators `<`, `<=`, `>`, `>=` or `==` on two elements of the list. The race under the editor runs your function on the same row as the other lanes and records each of its comparisons and each write into the list; if there are more than 200,000 operations, the log is cut, while the counters show the full numbers.'),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
