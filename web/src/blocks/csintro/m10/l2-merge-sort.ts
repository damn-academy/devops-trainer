// Lesson 10.2 «Сортировка слиянием» (csintro.merge-sort): merging two
// sorted lists with two pointers, divide and conquer built on the recursion
// of module 7, the merge tree model and its log₂ n levels of at most n
// comparisons, the race of insertion and merge sort on 2000 elements, the
// history of the first merging program (von Neumann, 1945, after Knuth
// 1970), and the merge and merge sort tasks.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { race } from './models/race';
import { R } from './refs';
import { MERGE_RACE, MERGE_SORT, MERGE_TWO, raced } from './tasks';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m10.q2-merge', bi('Функция `merge` из урока печатает каждое число, которое переносит в результат после сравнения. Что напечатает программа?', 'The function `merge` from the lesson prints every number it moves into the result after a comparison. What will the program print?'),
    'def merge(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if b[j] < a[i]:\n            print(b[j])\n            result.append(b[j])\n            j = j + 1\n        else:\n            print(a[i])\n            result.append(a[i])\n            i = i + 1\n    return result + a[i:] + b[j:]\n\n\nmerge([2, 9], [1, 5, 7, 12])\n',
    {
      options: options(
        ['1\n2\n5\n7\n9', bi('Функция сравнивает 2 и 1 (берёт 1), 2 и 5 (берёт 2), 9 и 5 (берёт 5), 9 и 7 (берёт 7), 9 и 12 (берёт 9). После этого список `a` кончается, и 12 переходит в результат срезом без сравнения, поэтому его программа не печатает.', 'The function compares 2 and 1 (takes 1), 2 and 5 (takes 2), 9 and 5 (takes 5), 9 and 7 (takes 7), 9 and 12 (takes 9). Then the list `a` runs out, and 12 goes into the result by a slice without a comparison, so the program does not print it.')],
        ['1\n2\n5\n7\n9\n12', bi('Последнее число, 12, попадает в результат через `b[j:]` после цикла, и `print` для него не вызывается.', 'The last number, 12, gets into the result through `b[j:]` after the loop, and `print` is not called for it.')],
        ['2\n9\n1\n5\n7\n12', bi('Слияние не переписывает сначала один список, а потом другой: на каждом шаге оно берёт меньшее из двух чисел под указателями.', 'Merging does not copy one list and then the other: at each step it takes the smaller of the two numbers under the pointers.')],
      ),
      concepts: ['csintro.merge-sort'],
    }),
  mcq('csintro.m10.q2-levels', bi('Сортировка слиянием упорядочивает 1024 элемента. Сколько уровней у дерева деления и сколько сравнений она сделает самое большее?', 'Merge sort orders 1024 elements. How many levels does the splitting tree have, and how many comparisons will it make at most?'),
    options(
      [bi('10 уровней и не больше 10 240 сравнений', '10 levels and at most 10,240 comparisons'), bi('Число 1024 = 2¹⁰ делится пополам десять раз, а на каждом уровне все слияния вместе делают меньше 1024 сравнений. Поэтому всего сравнений не больше 1024 · 10 = 10 240.', '1024 = 2¹⁰ halves ten times, and on each level all the merges together make fewer than 1024 comparisons, so there are at most 1024 · 10 = 10,240 in all.')],
      [bi('512 уровней и около 523 776 сравнений', '512 levels and about 523,776 comparisons'), bi('Число 523 776 равно n(n − 1)/2, то есть столько сравнений делают простые сортировки. Деление пополам даёт log₂ n уровней, а не n/2.', '523,776 is n(n − 1)/2, the number of comparisons the simple sorts make. Halving gives log₂ n levels, not n/2.')],
      [bi('10 уровней и ровно 1024 сравнения', '10 levels and exactly 1024 comparisons'), bi('Не больше 1024 сравнений приходится на каждый уровень, а уровней десять, так что за всю сортировку сравнений набирается до 10 240.', 'There are at most 1024 comparisons on each level, and there are ten levels, so the whole sort can make up to 10,240.')],
    ), { concepts: ['csintro.merge-sort', 'csintro.logarithm'] }),
  mcq('csintro.m10.q2-memory', bi('Чем сортировка слиянием из урока платит за свою скорость по сравнению с сортировкой вставками?', 'What does merge sort from the lesson pay for its speed compared with insertion sort?'),
    options(
      [bi('Памятью: слияние складывает результат в новый список, так что это не сортировка на месте', 'Memory: merging builds the result in a new list, so it is not in-place sorting'), bi('Верно: на каждом уровне функция создаёт новые списки общей длиной n.', 'Yes: on each level new lists with a total length of n are created.')],
      [bi('На упорядоченном списке она делает n² сравнений', 'On a sorted list it makes n² comparisons'), bi('Сортировка слиянием делает порядка n log n сравнений на любом входе, в том числе на упорядоченном.', 'Merge sort makes on the order of n log n comparisons on any input, a sorted one included.')],
      [bi('Ничем: она во всём лучше сортировки вставками', 'Nothing: it beats insertion sort in every way'), bi('На почти упорядоченном списке сортировка вставками делает около n сравнений и обгоняет сортировку слиянием.', 'On a nearly sorted list insertion sort makes about n comparisons and overtakes merge sort.')],
    ), { concepts: ['csintro.merge-sort', 'csintro.in-place'] }),
];

export const L2: Lesson = {
  id: 'csintro.merge-sort',
  block: 'csintro',
  title: bi('Сортировка слиянием', 'Merge sort'),
  summary: bi(
    'Два упорядоченных списка можно слить в один за один проход двумя указателями. На этом шаге строится сортировка слиянием: список делится пополам до одиночных элементов, а затем половины сливаются обратно. Урок показывает дерево слияния, считает его уровни и сравнения, запускает гонку на 2000 элементах, рассказывает о первой программе слияния, а в конце предлагает вам написать слияние и саму сортировку.',
    'Two sorted lists can be merged into one in a single pass with two pointers. Merge sort is built on this step: the list is split in half down to single elements, and then the halves are merged back. The lesson shows the merge tree, counts its levels and comparisons, runs a race on 2000 elements, tells the story of the first merging program and has you write merging and the sort.'),
  introduces: ['csintro.merge-sort', 'csintro.divide-and-conquer'],
  uses: uses('sorting', 'insertion-sort', 'selection-sort', 'in-place', 'step-count', 'growth-rate', 'big-o', 'logarithm', 'recursion', 'base-case', 'recursive-case', 'function', 'list', 'slice', 'while-loop'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.knuth1970], en: [R.knuth1970] },
  sections: [
    text('hook',
      'Простым сортировкам на 50 000 случайных заказов нужно больше миллиарда сравнений. Чтобы сделать меньше, нужен способ, который не сравнивает каждый элемент почти с каждым, и начинается он с дешёвого шага — слияния.',
      'The simple sorts need more than a billion comparisons on 50,000 random orders. To do fewer, you need a way that does not compare each element with nearly every other, and it starts with a cheap step: merging.', 'hook'),
    ...more(text('hook-more',
      'В сортировочный центр за день приходит 50 000 заказов. Простым сортировкам из урока 10.1 на случайном порядке нужно около n²/2 сравнений, то есть больше миллиарда. Чтобы сделать меньше, нужен способ, который не сравнивает каждый элемент почти с каждым. Такой способ начинается с простого наблюдения: если две пачки заказов уже упорядочены, сложить из них одну упорядоченную пачку можно дёшево.',
      'The sorting centre receives 50,000 orders a day. The simple sorts of lesson 10.1 need about n²/2 comparisons on a random order, that is, more than a billion. To do fewer, you need a way that does not compare each element with almost every other. Such a way starts with a simple observation: if two stacks of orders are already sorted, making one sorted stack of them is cheap.')),
    text('merge',
      'Слить две упорядоченные пачки легко: смотрите только на их верхние заказы и отправляйте меньший в общую пачку. Каждое сравнение отправляет в результат один заказ, поэтому на пачки общей длиной n уходит не больше n − 1 сравнения. **Сортировка слиянием** делит список пополам, сортирует каждую половину этой же функцией и сливает половины, а список из одного элемента упорядочен сам по себе.',
      'Merging two sorted piles is easy: look only at their top orders and send the smaller into the common pile. Each comparison sends one order into the result, so piles of total length n take at most n − 1 comparisons. **Merge sort** splits a list in half, sorts each half with the same function and merges the halves, and a list of one element is sorted by itself.', 'explain'),
    ...more(text('merge-more',
      'Положите две упорядоченные пачки рядом и смотрите только на их верхние заказы. Меньший из двух уходит в общую пачку, и под ним открывается следующий. Каждое сравнение отправляет в результат один заказ, поэтому слияние двух пачек общей длиной n делает не больше n − 1 сравнения; когда одна пачка кончится, остаток другой переносится без сравнений, ведь он уже упорядочен. В программе роль верхних заказов играют два указателя, `i` и `j`, по одному на каждый список.\n\nИз слияния получается **сортировка слиянием**. Список из одного элемента упорядочен сам по себе. Любой более длинный список делится пополам, каждая половина сортируется этой же функцией, а затем две упорядоченные половины сливаются. Это рекурсия из модуля 7: базовым случаем служит список длиной 0 или 1, а в рекурсивном случае функция вызывает себя для двух половин. Такую стратегию, при которой задача делится на части того же вида, части решаются отдельно, а ответ собирается из их решений, называют **«разделяй и властвуй»**.',
      'Put two sorted stacks side by side and look only at their top orders. The smaller of the two goes to the common stack, and the next one shows under it. Each comparison sends one order into the result, so merging two stacks with a total length of n makes at most n − 1 comparisons; when one stack runs out, the rest of the other moves over without comparisons, since it is already sorted. In a program two pointers, `i` and `j`, one on each list, play the part of the top orders.\n\nMerging gives **merge sort**. A list of one element is sorted by itself. Any longer list is split in half, each half is sorted by this same function, and then the two sorted halves are merged. This is the recursion of module 7: the base case is a list of length 0 or 1, the recursive case is the two halves. Such a strategy, in which a problem is split into parts of the same kind, the parts are solved separately and the answer is built from their solutions, is called **divide and conquer**.')),
    text('tree-intro',
      'Модель ниже рисует сортировку слиянием деревом. Следите за счётчиком сравнений и посчитайте уровни дерева.',
      'The model below draws merge sort as a tree. Watch the comparison counter and count the levels of the tree.', 'look'),
    { id: 'tree', kind: 'explainer', step: 'look', explainer: 'csintro.mergetree' },
    text(
      'tree-meaning',
      'Посмотрите на дерево по уровням. Ряд из n чисел делится пополам log₂ n раз: у восьми чисел три уровня, у шестнадцати четыре, у 1024 десять. На каждом уровне все слияния вместе обрабатывают каждый элемент один раз и делают меньше n сравнений. Поэтому всего сравнений не больше n · log₂ n, и это верно на любом входе: дереву всё равно, был ли ряд перемешан или упорядочен. Для 50 000 заказов это меньше 800 000 сравнений вместо миллиарда.',
      'Look at the tree level by level. A row of n numbers is halved log₂ n times: eight numbers have three levels, sixteen have four, and 1024 have ten. On each level all the merges together handle every element once and make fewer than n comparisons. So in all there are at most n · log₂ n comparisons, and this holds on any input: the tree does not care whether the row was shuffled or sorted. For 50,000 orders that is fewer than 800,000 comparisons instead of a billion.', 'explain',
    ),
    ...more(
      text(
        'tree-meaning-more',
        'За скорость приходится платить памятью. Слияние складывает результат в новый список, поэтому сортировка слиянием из этого урока не относится к сортировкам на месте: ей нужен дополнительный список длиной порядка n.',
        'The speed is paid for with memory. Merging builds the result in a new list, so the merge sort of this lesson is not in-place sorting: it needs an extra list of a length on the order of n.',
      ),
    ),
    text('race-intro',
      'Проверьте это в гонке. На 2000 элементах в случайном порядке запустите в одной гонке сортировку вставками и сортировку слиянием и предскажите, во сколько раз раньше финиширует сортировка слиянием. Потом переключите начальный порядок на почти упорядоченный и предскажите снова.',
      'Check this in the race. On 2000 elements in random order run insertion sort and merge sort in one race and forecast how many times sooner merge sort will finish. Then switch the starting order to nearly sorted and forecast again.',
      'look'),
    race('race', { lanes: ['insertion', 'merge'], size: 2000, order: 'random', offer: ['selection', 'insertion', 'merge'] }),
    text('race-meaning',
      'На случайном порядке сортировка слиянием финиширует, когда сортировка вставками не прошла и десятой части пути: слиянию нужно около 20 000 сравнений, а вставкам около миллиона. На почти упорядоченном ряду картина обратная: сортировка вставками делает около 2000 сравнений, а сортировка слиянием по-прежнему проходит все уровни дерева. Порядок роста говорит, кто выиграет на больших случайных данных, а устройство входа может изменить исход.',
      'On the random order merge sort finishes before insertion sort has covered a tenth of the way: it needs about 20,000 comparisons, insertion sort about a million. On the nearly sorted row the picture is reversed: insertion sort makes about 2000 comparisons, while merging still goes through every level of the tree. The growth rate tells who will win on large random data, and the shape of the input can change the outcome.',
      'explain'),
    ...more(history('history',
      bi('Первая программа слияния', 'The first merging program'),
      bi(
        'В 1945 году Джон фон Нейман написал от руки программу слияния двух упорядоченных последовательностей для вычислительной машины EDVAC, которую тогда ещё только проектировали. В 1970 году Дональд Кнут разобрал рукопись и назвал её, вероятно, самой ранней сохранившейся программой для вычислительной машины.',
        'In 1945 John von Neumann wrote by hand a program that merges two sorted sequences, for the EDVAC computer, which was then still being designed. In 1970 Donald Knuth studied the manuscript and called it probably the earliest surviving program for a computer.'),
      bi(
        'В 1945 году математик Джон фон Нейман работал над набором команд вычислительной машины EDVAC, которую тогда ещё только проектировали. В том, что машина справится с арифметикой, сомнений не было, а вот годятся ли её команды для управления сложным процессом, нужно было проверить. Для такой проверки фон Нейман выбрал сортировку, главный в то время пример невычислительной задачи, и начал писать от руки программу «для сортировки и для слияния». До сортировки целиком он в рукописи так и не дошёл: в ней закодировано только слияние двух упорядоченных последовательностей в одну, тот самый шаг, из которого складывается сортировка слиянием. Рукопись сохранилась, и в 1970 году её разобрал Дональд Кнут. В статье «Первая программа фон Неймана для вычислительной машины» он назвал её, вероятно, самой ранней сохранившейся программой для вычислительной машины.',
        'In 1945 the mathematician John von Neumann was working on the instruction set of the EDVAC computer, which was then still being designed. Nobody doubted that the machine would cope with arithmetic, but whether its instructions could control a complex process had to be checked. For this check von Neumann chose sorting, the main example of a non-numerical task at the time, and began writing by hand a program “for sorting and for meshing”. He never got as far as the whole sort in the manuscript: only the merging of two sorted sequences into one is coded there, the very step from which merge sort is built. The manuscript survived, and in 1970 Donald Knuth studied it. In the paper “Von Neumann’s First Computer Program” he called it probably the earliest surviving program for a computer.'))),
    text('task-intro',
      'Сначала напишите само слияние: от него зависит и скорость, и правильность всей сортировки. Затем соберите из него сортировку слиянием и выпустите её на дорожку гонки рядом с сортировкой вставками.',
      'First write the merging itself: both the speed and the correctness of the whole sort depend on it. Then build merge sort from it and release it onto a lane of the race next to insertion sort.',
      'practice'),
    code('merge-two', MERGE_TWO, { step: 'practice' }),
    raced('merge-sort', MERGE_SORT, MERGE_RACE),
    text('merge-sort-check',
      'Проверка считает сравнения элементов так же, как в уроке 10.1. Если сравнений больше предела, проверка останавливает функцию и сообщает об этом: обычно это значит, что функция сливает куски не попарно, а добавляет элементы по одному.',
      'The check counts comparisons of elements as in lesson 10.1. If there are more comparisons than the limit, the check stops the function and says so: usually this means the function does not merge the pieces in pairs but adds the elements one at a time.',
      'explain'),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
