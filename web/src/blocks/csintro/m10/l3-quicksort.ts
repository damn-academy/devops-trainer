// Lesson 10.3 «Быстрая сортировка» (csintro.quicksort): partition around a
// pivot, the two-list quicksort written with list comprehensions, the pivot
// model with its break (first pivot on a sorted row → n(n − 1)/2), the
// race of the middle and the first pivot, the history of Hoare's invention
// (a visiting student at Moscow State University, the dictionary on tape,
// the sixpence bet, ALGOL 60 and recursion) and the pivot task checked on
// 2000 sorted elements.

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, QuizItem } from '../../../core/types';
import { history, mcq, more, options, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { race } from './models/race';
import { R } from './refs';
import { QUICK, raced } from './tasks';

export const QUICK_BUG: BugfindItem = {
  id: 'csintro.m10.q3-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Быстрая сортировка должна вернуть упорядоченный список, но на списке `[3, 1, 3, 2, 3]` возвращает `[1, 2, 3]`. В какой строке ошибка?', 'Quicksort should return a sorted list, but on the list `[3, 1, 3, 2, 3]` it returns `[1, 2, 3]`. Which line has the bug?'),
  code: 'def quick_sort(xs):\n    if len(xs) <= 1:\n        return xs\n    pivot = xs[len(xs) // 2]\n    less = [x for x in xs if x < pivot]\n    more = [x for x in xs if x > pivot]\n    return quick_sort(less) + [pivot] + quick_sort(more)',
  bug: [6],
  why: {
    6: bi('Элементы, равные опорному, не попадают ни в `less`, ни в `more`, и от них остаётся только сам опорный. Вторая часть должна собирать всё, что не меньше опорного, кроме него самого, как в уроке: опорный вынимают из списка, а остальные делят на `x < pivot` и `not x < pivot`.', 'Elements equal to the pivot get into neither `less` nor `more`, and only the pivot itself is left of them. The second part has to collect everything not less than the pivot except the pivot itself, as in the lesson: the pivot is taken out of the list, and the rest are split into `x < pivot` and `not x < pivot`.'),
    4: bi('Эта строка верна: опорный элемент из середины спасает сортировку от худшего случая на упорядоченных данных.', 'This line is correct: a pivot from the middle is what saves the sort on sorted data.'),
    2: bi('Эта строка верна: список длиной 0 или 1 уже упорядочен.', 'This line is correct: a list of length 0 or 1 is already sorted.'),
  },
  concepts: ['csintro.quicksort', 'csintro.pivot'],
};

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m10.q3-partition', bi('Быстрая сортировка из урока берёт опорным элемент из середины списка `[7, 2, 9, 4, 1, 8, 3]`. Какие списки получатся после первого разбиения?', 'The quicksort of the lesson takes the middle element of the list `[7, 2, 9, 4, 1, 8, 3]` as the pivot. Which lists come out of the first partition?'),
    options(
      [bi('Меньшие [2, 1, 3], опорный 4, остальные [7, 9, 8]', 'Smaller [2, 1, 3], pivot 4, the rest [7, 9, 8]'), bi('Серединой списка из семи элементов служит элемент с индексом 3, и это 4. Меньше четырёх числа 2, 1 и 3, и они сохраняют исходный порядок, а не меньше четырёх числа 7, 9 и 8.', 'The middle of a list of seven elements is the element with index 3, which is 4. Less than four are 2, 1 and 3, and they keep their original order; not less are 7, 9 and 8.')],
      [bi('Меньшие [1, 2, 3], опорный 4, остальные [7, 8, 9]', 'Smaller [1, 2, 3], pivot 4, the rest [7, 8, 9]'), bi('Разбиение не упорядочивает части, оно только раскладывает элементы по две стороны от опорного. Части упорядочат следующие вызовы.', 'Partitioning does not sort the parts; it only places the elements on the two sides of the pivot. The next calls sort the parts.')],
      [bi('Меньшие [2, 4, 1, 3], опорный 7, остальные [9, 8]', 'Smaller [2, 4, 1, 3], pivot 7, the rest [9, 8]'), bi('Так разбился бы список, если бы опорным был первый элемент. Сортировка из урока берёт опорным элемент из середины.', 'That would be with the first element as the pivot. The lesson takes the middle element.')],
    ), { concepts: ['csintro.pivot', 'csintro.quicksort'] }),
  mcq('csintro.m10.q3-worst', bi('Опорным всегда берётся первый элемент куска. На каком входе из 1000 элементов быстрая сортировка сделает больше всего сравнений?', 'The pivot is always the first element of the piece. On which input of 1000 elements will quicksort make the most comparisons?'),
    options(
      [bi('На уже упорядоченном списке', 'On an already sorted list'), bi('Первый элемент упорядоченного куска оказывается наименьшим, и каждое разбиение отделяет только его. Куски уменьшаются на один элемент, и сравнений набирается n(n − 1)/2 = 499 500, если считать по одному сравнению каждого элемента с опорным.', 'The first element of a sorted piece is the smallest, and each partition splits off only that element. The pieces shrink by one, and the comparisons come to n(n − 1)/2 = 499,500, counting one comparison of each element with the pivot.')],
      [bi('На случайном списке', 'On a random list'), bi('На случайном входе первый элемент обычно делит кусок на две заметные части, и число сравнений растёт как n log n.', 'On a random input the first element usually splits the piece into two sizeable parts, and the comparisons grow as n log n.')],
      [bi('Число сравнений не зависит от входа', 'The number of comparisons does not depend on the input'), bi('От входа зависит, насколько поровну опорный элемент делит куски, а от этого зависит число сравнений.', 'The input decides how evenly the pivot splits the pieces, and that decides the number of comparisons.')],
    ), { concepts: ['csintro.quicksort', 'csintro.pivot', 'csintro.worst-case'] }),
  QUICK_BUG,
];

export const L3: Lesson = {
  id: 'csintro.quicksort',
  block: 'csintro',
  title: bi('Быстрая сортировка', 'Quicksort'),
  summary: bi(
    'Быстрая сортировка тоже делит задачу на части, но по-другому: она выбирает опорный элемент и раскладывает остальные на меньшие и не меньшие него. Урок показывает разбиение в модели, затем ломает модель, подавая ей упорядоченный ряд и беря опорным первый элемент, сравнивает два правила выбора опорного в гонке, рассказывает, как Хоар придумал эту сортировку во время стажировки в Москве, и предлагает починить сортировку, которая не укладывается в предел на упорядоченных данных.',
    'Quicksort also splits the problem into parts, but differently: it chooses a pivot and places the other elements into those smaller and those not smaller than it. The lesson shows partitioning in a model, breaks it with a sorted row and the first pivot, compares two rules for choosing the pivot in a race, tells how Hoare came up with this sort while studying in Moscow and has you fix a sort that exceeds its limit on sorted data.'),
  introduces: ['csintro.quicksort', 'csintro.pivot'],
  uses: uses('sorting', 'merge-sort', 'divide-and-conquer', 'insertion-sort', 'worst-case', 'growth-rate', 'big-o', 'logarithm', 'recursion', 'base-case', 'recursion-depth', 'function', 'list', 'slice'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.hoareOral, R.hoare1961, R.hoare1962, R.hoareTuring], en: [R.hoareOral, R.hoare1961, R.hoare1962, R.hoareTuring] },
  sections: [
    text('hook',
      'Сортировка слиянием делит список пополам, не глядя на элементы, а всю работу делает потом, при слиянии. Можно поступить наоборот: всю работу сделать при делении, чтобы потом собирать было нечего. Если заранее разложить заказы на «раньше полудня» и «после полудня», каждую пачку можно сортировать отдельно, а потом положить одну пачку за другой.',
      'Merge sort splits the list in half without looking at the elements and does all the work later, when merging. You can do the opposite: do all the work while splitting, so that later there is nothing to assemble. If you first divide the orders into “before noon” and “after noon”, each stack can be sorted separately and then put one after the other.',
      'hook'),
    text('partition',
      '**Быстрая сортировка** выбирает **опорный элемент** и раскладывает остальные на меньшие его и не меньшие; этот шаг называют разбиением. После разбиения опорный уже стоит на своём месте, а каждую часть сортируют так же, и ответ складывается из левой части, опорного и правой.',
      '**Quicksort** picks a **pivot** and splits the rest into the elements less than it and the others; this step is called a partition. After a partition the pivot already stands in its final place, each part is sorted the same way, and the answer is the left part, the pivot and the right part.', 'explain'),
    ...more(text('partition-more',
      'На этом построена **быстрая сортировка**. Она выбирает в списке один элемент, **опорный элемент**, и раскладывает остальные на две части: элементы меньше опорного и элементы не меньше него. Такой шаг называют разбиением. После разбиения опорный элемент уже стоит на своём окончательном месте: слева от него стоят все меньшие элементы, а справа все остальные. Затем быстрая сортировка так же сортирует каждую часть, и ответом служат левая часть, опорный элемент и правая часть, записанные подряд. Это та же стратегия «разделяй и властвуй», что и у сортировки слиянием, только трудная работа перенесена с конца в начало.\n\nВ Python разбиение удобно записать двумя выражениями-списками: `less = [x for x in rest if x < pivot]` и `other = [x for x in rest if not x < pivot]`, где `rest` — список без опорного. Так каждый элемент сравнивается с опорным дважды, зато код короткий и сразу видно, что элементы, равные опорному, не пропадают. Хоар в своей статье раскладывал элементы внутри самого списка, на месте, но идея разбиения та же.',
      'This is what **quicksort** is built on. It chooses one element of the list, the **pivot**, and places the others into two parts: those smaller than the pivot and those not smaller. This is called partitioning. After partitioning the pivot already stands in its final place: all smaller elements are to its left and all the others to its right. Then quicksort sorts each part the same way, and the answer is the left part, the pivot and the right part in a row. This is the same divide-and-conquer strategy as in merging, only the hard work is moved from the end to the start.\n\nIn Python partitioning is easy to write with two list comprehensions: `less = [x for x in rest if x < pivot]` and `other = [x for x in rest if not x < pivot]`, where `rest` is the list without the pivot. This way each element is compared with the pivot twice, but the code is short, and it is plain that elements equal to the pivot are not lost. Hoare in his paper placed the elements inside the list itself, in place, but the idea of partitioning is the same.')),
    text('pivot-intro',
      'Модель ниже показывает каждое разбиение одним шагом. Пройдите сортировку с опорным из середины, затем включите поломку, при которой ряд упорядочен, а опорным берётся первый элемент, и следите за счётчиком.',
      'The model below shows each partition as one step. Walk through the sort with the pivot from the middle, then turn on the break in which the row is sorted and the pivot is the first element, and watch the counter.', 'look'),
    { id: 'pivot', kind: 'explainer', step: 'look', explainer: 'csintro.pivot' },
    text('pivot-meaning',
      'С опорным из середины каждое разбиение делит кусок примерно пополам, и сравнений в среднем около n log n. Но если опорным берётся первый элемент, а ряд уже упорядочен, разбиение каждый раз отделяет только один элемент, и сравнений становится n(n − 1)/2: для 2000 чисел почти два миллиона. Поэтому опорный выбирают из середины куска или случайно.',
      'With the pivot from the middle each partition splits a piece roughly in half, and there are about n log n comparisons on average. But if the pivot is the first element and the row is already sorted, each partition splits off only one element, and the comparisons come to n(n − 1)/2: almost two million for 2000 numbers. That is why the pivot is taken from the middle of the piece or at random.', 'explain'),
    ...more(text('pivot-meaning-more',
      'С опорным элементом из середины каждое разбиение делит кусок примерно пополам, уровней получается около log₂ n, и на каждом уровне сравнений меньше n. Отсюда в среднем число сравнений растёт как n log n, как у сортировки слиянием. Но гарантии здесь нет: всё зависит от того, насколько удачно выбран опорный. Если опорным всегда берётся первый элемент, а ряд уже упорядочен, первый элемент каждого куска оказывается наименьшим, и разбиение отделяет только его. Куски уменьшаются на один элемент за шаг, и сравнений становится (n − 1) + (n − 2) + … + 1 = n(n − 1)/2: для 16 чисел 120, а для 2000 почти два миллиона. Такое число растёт как n², как у простых сортировок, причём на самом безобидном входе, ведь упорядоченные данные встречаются постоянно.\n\nВ коде из урока такой случай опасен ещё и глубиной рекурсии. Каждое разбиение вызывает сортировку для куска, который короче всего на один элемент, поэтому на 2000 упорядоченных элементах глубина дошла бы до 2000, а Python по умолчанию разрешает около тысячи вложенных вызовов. Отсюда правило: опорный выбирают так, чтобы упорядоченный вход не был худшим, например из середины куска или случайно.',
      'With the middle pivot each partition splits the piece roughly in half, there are about log₂ n levels, and each level takes fewer than n comparisons. Hence on average the growth is n log n, as with merging. But there is no guarantee here: everything depends on how well the pivot is chosen. If the pivot is always the first element and the row is already sorted, the first element of each piece turns out to be the smallest, and the partition splits off only that element. The pieces shrink by one element per step, and the comparisons come to (n − 1) + (n − 2) + … + 1 = n(n − 1)/2: 120 for 16 numbers and almost two million for 2000. This grows as n², like the simple sorts, and on the most harmless-looking input at that, since sorted data turns up all the time.\n\nIn the code of the lesson this case is dangerous because of the recursion depth as well. Each partition calls the sort for a piece just one element shorter, so on 2000 sorted elements the depth would reach 2000, while Python allows about a thousand nested calls by default. Hence the rule: the pivot is chosen so that a sorted input is not the worst one, for example from the middle of the piece or at random.')),
    text('race-intro',
      'Запустите в одной гонке быструю сортировку с опорным элементом из середины, быструю сортировку с первым элементом в качестве опорного и сортировку слиянием. Сначала выберите 500 элементов в случайном порядке, потом переключите начальный порядок на почти упорядоченный, и перед каждым стартом предскажите, кто придёт последним.',
      'Run quicksort with the middle pivot, quicksort with the first pivot and merge sort in one race. First choose 500 elements in random order, then switch to the nearly sorted order, and before each start forecast who will arrive last.',
      'look'),
    race('race', { lanes: ['quick', 'quick-first', 'merge'], size: 500, order: 'random', offer: ['selection', 'insertion', 'merge', 'quick', 'quick-first'] }),
    text('race-meaning',
      'На случайном порядке все три сортировки финишируют почти одновременно: в перемешанном ряду любой элемент, первый он или средний, оказывается случайным числом и обычно делит кусок неплохо. На почти упорядоченном ряду первый элемент становится плохим опорным, и быстрая сортировка с таким правилом идёт вровень с простыми сортировками, а с опорным элементом из середины остаётся быстрой. В модели гонки разбиение идёт на месте, как у Хоара, поэтому сравнений на дорожке меньше, чем насчитает проверка у кода из урока.',
      'On the random order all three sorts finish close together: in a shuffled row any element, first or middle, is a random number and usually splits the piece well. On the nearly sorted row the first element makes a bad pivot, and quicksort with it runs alongside the simple sorts, while with the middle pivot it stays fast. In the race model partitioning works in place, as Hoare’s did, so a lane shows fewer comparisons than the check counts for the code of the lesson.',
      'explain'),
    ...more(history('history',
      bi('Словарь на магнитной ленте', 'A dictionary on magnetic tape'),
      bi(
        'Тони Хоар придумал быструю сортировку во время стажировки в Московском государственном университете в 1959–1960 годах, когда занимался машинным переводом с русского на английский. В 1961 году он записал её на ALGOL 60 рекурсивной процедурой и опубликовал как «Алгоритм 64».',
        'Tony Hoare came up with quicksort while he was a visiting student at Moscow State University in 1959–1960, working on the automatic translation of Russian into English. In 1961 he wrote it in ALGOL 60 as a recursive procedure and published it as Algorithm 64.'),
      bi(
        'В 1959–1960 годах английский выпускник Тони Хоар провёл год в Московском государственном университете. Его пригласили работать в Национальную физическую лабораторию Великобритании над машинным переводом с русского на английский, и он изучал, как устроена эта работа в Москве. Словарь для перевода хранился на длинной магнитной ленте, которую машина читала от начала до конца несколько минут, а слова в нём шли по алфавиту. Поэтому слова предложения выгодно было сначала упорядочить по алфавиту: тогда все их можно найти за один проход ленты, не перематывая её. Как рассказывал Хоар в интервью Музею компьютерной истории, сначала ему пришёл в голову простой и медленный способ, а вторым — быстрая сортировка.\n\nВернувшись в Англию, Хоар поступил на работу в компанию Elliott Brothers, и первым его заданием там стала подпрограмма сортировки для машины Elliott 803 по только что придуманному методу Шелла. В своей тьюринговской лекции он вспоминал, что сказал начальнику, будто знает способ, который обычно работает быстрее, и тот поспорил с ним на шесть пенсов, что это не так. Объяснить метод оказалось трудно, но спор Хоар выиграл. Лёгким объяснение стало весной 1961 года, на курсах по языку ALGOL 60, где Хоар узнал о рекурсивных процедурах и записал быструю сортировку рекурсией. В том же году процедура вышла в журнале Communications of the ACM как «Алгоритм 64», а в 1962 году Хоар подробно разобрал метод в статье в The Computer Journal.',
        'In 1959–1960 the young English graduate Tony Hoare spent a year at Moscow State University as a visiting student. The National Physical Laboratory of Britain had invited him to work on the automatic translation of Russian into English, and he studied how this work was done in Moscow. The dictionary for translation was kept on a long magnetic tape, which the machine took several minutes to read from beginning to end, and the words in it were in alphabetical order. So it paid to put the words of a sentence into alphabetical order first: then all of them could be found in one pass of the tape, without rewinding it. As Hoare told the Computer History Museum in an interview, a simple and slow method came to his mind first, and quicksort second.\n\nBack in England, Hoare joined the company Elliott Brothers, and his first task there was a sorting subroutine for the Elliott 803 computer using the method just invented by Shell. In his Turing Award lecture he recalled telling his boss that he thought he knew a method that would usually run faster, and his boss bet him sixpence that he did not. The method proved hard to explain, but Hoare won the bet. The explanation became easy in the spring of 1961, at a course on ALGOL 60, where Hoare learned about recursive procedures and wrote quicksort as a recursion. That same year the procedure appeared in the journal Communications of the ACM as Algorithm 64, and in 1962 Hoare analysed the method in detail in a paper in The Computer Journal.'))),
    text('task-intro',
      'Теперь перейдите к заданию. Функция в редакторе написана верно, но берёт опорным первый элемент, и на упорядоченных данных проверка её остановит. Выберите опорный элемент по-другому, чтобы упорядоченный вход перестал быть худшим случаем.',
      'Now to the task. The function in the editor is written correctly, but it takes the first element as the pivot, and on sorted data the check stops it. Choose the pivot differently, so that a sorted input stops being the worst case.',
      'practice'),
    raced('quick', QUICK, { fn: 'quick_sort', lanes: ['quick-first', 'quick'], size: 500, order: 'nearly' }),
    text('quick-check',
      'Проверка считает сравнения так же, как в предыдущих уроках: каждое сравнение двух элементов списка, в том числе внутри выражений-списков. Если предел превышен, проверка останавливает функцию, не дожидаясь, пока Python упрётся в предел глубины рекурсии.',
      'Comparisons are counted as in the previous lessons: every comparison of two elements of the list, including those inside list comprehensions. If the limit is exceeded, the check stops the function without waiting for Python to hit the recursion depth limit.',
      'explain'),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
