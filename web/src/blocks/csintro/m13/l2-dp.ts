// Lesson 13.2 «Динамическое программирование» (csintro.dynamic-programming):
// the brute force of 13.1 recomputes the same remainders, memoization of
// module 7 as the way in, the table of answers to smaller problems filled
// from the smallest up, the fewest coins by a table, the knapsack problem
// with the table model whose cells show the two cells they come from, and
// the van-loading task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, predict, quiz, text } from '../shared';
import { S } from '../sources';
import { uses } from '../m09/uses';
import { KNAPSACK, MIN_COINS } from './tasks';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m13.q2-calls', bi('Сколько раз функция вызовет себя для суммы 0, когда считает `fewest(6)` перебором? Счётчик `calls` растёт при каждом таком вызове.', 'How many times will the function call itself for the amount 0 while computing `fewest(6)` by brute force? The counter `calls` grows on every such call.'),
    'calls = 0\n\n\ndef fewest(amount):\n    global calls\n    if amount == 0:\n        calls += 1\n        return 0\n    return 1 + min(fewest(amount - c) for c in [1, 3, 4] if c <= amount)\n\n\nfewest(6)\nprint(calls)\n',
    {
      options: options(
        ['9', bi('Каждый способ разложить 6 на слагаемые 1, 3 и 4 с учётом порядка заканчивается вызовом для суммы 0, и таких способов девять. Одну и ту же задачу перебор решает снова и снова.', 'Every way of splitting 6 into the parts 1, 3 and 4, with order counted, ends in a call for the amount 0, and there are nine such ways. Brute force solves the same problem again and again.')],
        ['1', bi('Так было бы, если бы ответ для каждой суммы запоминался. Перебор без памяти доходит до нуля по каждому пути заново.', 'That would be so if the answer for each amount were remembered. Brute force without memory reaches zero along every path anew.')],
        ['3', bi('Монет три, но вызовы для нуля приходят по всем цепочкам, а не по одной на монету.', 'There are three coins, but the calls for zero come along all chains, not one per coin.')],
      ),
      concepts: ['csintro.brute-force', 'csintro.dynamic-programming'],
    }),
  mcq('csintro.m13.q2-order', bi('Почему таблицу наименьшего числа монет заполняют от суммы 0 вверх?', 'Why is the table of the fewest coins filled from the amount 0 upwards?'),
    options(
      [bi('Ответ для суммы s собирается из ответов для меньших сумм s − c, и они должны быть уже готовы', 'The answer for the amount s is built from the answers for the smaller amounts s − c, and they have to be ready already'), bi('В этом и состоит динамическое программирование: каждая клетка опирается на уже заполненные.', 'This is what dynamic programming is: each cell relies on cells already filled.')],
      [bi('Так программа быстрее печатает таблицу', 'The program prints the table faster that way'), bi('Порядок нужен не для печати, а потому что клетки зависят друг от друга.', 'The order is needed not for printing but because the cells depend on each other.')],
      [bi('Порядок заполнения не важен', 'The order of filling does not matter'), bi('Если заполнять таблицу от больших сумм к меньшим, клетки, на которые опирается ответ, окажутся ещё пустыми.', 'If the table is filled from large amounts down to small ones, the cells the answer relies on are still empty.')],
    ), { concepts: ['csintro.dynamic-programming'] }),
  mcq('csintro.m13.q2-cell', bi('В таблице рюкзака товар строки весит 3 и стоит 4. В клетке сверху 7, а в клетке строкой выше и на 3 столбца левее 5. Что будет в этой клетке?', 'In the knapsack table the good of the row weighs 3 and is worth 4. The cell above holds 7, and the cell a row up and 3 columns to the left holds 5. What goes into this cell?'),
    options(
      [bi('9', '9'), bi('Если товар не брать, ценность равна 7, а если взять, она равна 5 + 4 = 9; из двух вариантов берётся больший.', 'Leaving the good out gives 7, and taking it gives 5 + 4 = 9; the larger of the two is taken.')],
      [bi('7', '7'), bi('Число 7 даёт вариант без товара, а с товаром ценность выходит больше.', 'The number 7 is the option without the good, and with the good the value comes out higher.')],
      [bi('11', '11'), bi('Складывать 7 и 4 нельзя: клетка сверху уже занимает всю ту же грузоподъёмность, и места для товара в ней не остаётся.', 'Adding 4 to 7 is not allowed: the cell above already uses the whole of the same capacity, and there is no room left in it for the good.')],
    ), { concepts: ['csintro.knapsack'] }),
];

export const L2: Lesson = {
  id: 'csintro.dynamic-programming',
  block: 'csintro',
  title: bi('Динамическое программирование', 'Dynamic programming'),
  summary: bi(
    'Перебор из урока 13.1 решает одни и те же маленькие задачи снова и снова. Динамическое программирование решает каждую маленькую задачу один раз, записывает ответ в таблицу и собирает из этих ответов ответ большой задачи. Вы увидите это на размене монет и на задаче о рюкзаке: на модели «Таблица рюкзака» каждая клетка показывает две клетки, из которых получена. Потом вы загрузите фургон товарами наибольшей ценности.',
    'The brute force of lesson 13.1 solves the same small problems again and again. Dynamic programming solves each small problem once, writes the answer into a table and builds the answer to the big problem from these answers. You will see this on making change and on the knapsack problem: on the model “The knapsack table” each cell shows the two cells it comes from. Then you will load a van with goods of the greatest value.'),
  introduces: ['csintro.dynamic-programming', 'csintro.knapsack'],
  uses: uses('brute-force', 'greedy', 'recursion', 'memoization', 'tree-recursion', 'list', 'big-o', 'for-loop', 'function'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [S.sedgewick], en: [S.sedgewick] },
  sections: [
    text('hook',
      'Функция `fewest_coins` из урока 13.1 перебирает все варианты, и на больших суммах её не дождаться. Причину показывает вопрос ниже: чтобы набрать 6 монетами 1, 3 и 4, она девять раз доходит до суммы 0 и снова и снова решает задачи для сумм 1, 2 и 3. Для суммы 40 функция приходит к нулю уже 119 814 916 раз. Это та же беда, что и у рекурсивного вычисления чисел Фибоначчи в модуле 7: дерево вызовов повторяет одни и те же поддеревья.',
      'The function `fewest_coins` from lesson 13.1 tries every option, and on large amounts nobody can wait for it to finish. The question below shows why: to make up 6 with the coins 1, 3 and 4, it reaches the amount 0 nine times and solves the problems for the amounts 1, 2 and 3 again and again. For the amount 40 it reaches zero 119,814,916 times. This is the same trouble as with the recursive computation of the Fibonacci numbers in module 7: the tree of calls repeats the same subtrees.',
      'hook'),
    quiz('calls-quiz', ['csintro.m13.q2-calls']),
    text('idea',
      'В модуле 7 от повторов спасала мемоизация: функция запоминает ответ для каждого аргумента и второй раз его не считает. **Динамическое программирование** доводит эту мысль до конца. Задачу разбивают на маленькие задачи того же вида, решают их от самых маленьких к большим и записывают ответы в таблицу, так что каждая следующая клетка собирается из уже готовых. Для размена таблицей служит список `best`, в котором `best[s]` хранит наименьшее число монет для суммы `s`. Клетка `best[0]` равна нулю, а для каждой следующей суммы достаточно посмотреть на все монеты `c`: последняя монета размена — одна из них, и до неё лучший размен суммы `s − c` уже записан. Всего клеток `amount + 1`, и каждую заполняют, глядя на все монеты, поэтому вместо экспоненциального перебора выходит O(amount · число монет).\n\nТак же решается **задача о рюкзаке**: из товаров с весом и ценностью выбрать набор наибольшей ценности, вес которого не больше грузоподъёмности. Каждый товар либо берут, либо нет, поэтому всего наборов 2ⁿ. Таблица здесь двумерная: клетка в строке `i` и столбце `w` хранит лучшую ценность из первых `i` товаров при грузоподъёмности `w`. Для товара строки есть два варианта. Если товар не брать, ответом служит число в клетке сверху. Если его взять, остаётся грузоподъёмность `w` минус вес товара, лучший ответ для неё без этого товара лежит строкой выше, и к нему прибавляется ценность товара. Из двух вариантов берут больший.',
      'In module 7 memoization saved us from repeats: a function remembers the answer for each argument and does not compute it a second time. **Dynamic programming** takes this thought to the end. The problem is split into small problems of the same kind, they are solved from the smallest to the larger ones, and the answers are written into a table, so that each next cell is built from cells already done. For change the table is the list `best`, where `best[s]` holds the fewest coins for the amount `s`. The cell `best[0]` is zero, and for each next amount it is enough to look at all coins `c`: the last coin of the change is one of them, and the best change for the amount `s − c` before it is already written down. There are `amount + 1` cells, and each is filled by looking at all the coins, so instead of exponential brute force the cost is O(amount · number of coins).\n\nThe **knapsack problem** is solved the same way: from goods with a weight and a value, choose the set of greatest value whose weight is no more than the capacity. Each good is either taken or not, so there are 2ⁿ sets in all. The table here is two-dimensional: the cell in row `i` and column `w` holds the best value from the first `i` goods with capacity `w`. For the good of the row there are two options. If it is left out, the answer is the number in the cell above. If it is taken, the capacity `w` minus the good’s weight is left, the best answer for it without this good lies a row up, and the good’s value is added to it. Of the two options the larger is taken.',
      'explain'),
    text('coins-intro',
      'Сначала перепишите размен таблицей. Проверка даёт суммы до 300: перебор на таких суммах не закончился бы, а таблица заполняется за доли секунды.',
      'First rewrite change with a table. The check gives amounts up to 300: brute force would not finish on such amounts, while the table fills in a fraction of a second.',
      'practice'),
    code('min-coins', MIN_COINS, { step: 'practice' }),
    text('model-intro',
      'Теперь перейдём к рюкзаку. В модели ниже есть фургон грузоподъёмностью 8 и четыре товара склада. Заполняйте таблицу по шагам и читайте подпись: она показывает, из каких двух клеток получена каждая клетка. Когда таблица будет заполнена, нажмите «Показать загрузку» и сравните лучшую загрузку с жадной.',
      'Now let us turn to the knapsack. In the model below there is a van of capacity 8 and four goods of the warehouse. Fill the table step by step and read the caption: it shows which two cells each one comes from. When the table is filled, press “Show the load” and compare the best load with the greedy one.',
      'try'),
    { id: 'knapsack', kind: 'widget', step: 'try', widget: 'csintro.knapsack', props: {} },
    howto('knapsack-howto',
      'Каждая строка таблицы соответствует первым товарам списка, а каждый столбец соответствует грузоподъёмности от 0 до 8. Кнопка «Шаг» заполняет одну клетку, а кнопка «Заполнить всё» заполняет все остальные. Щелчок по заполненной клетке выделяет её жёлтым, а две клетки, из которых она получена, выделяет зелёным; подпись под таблицей показывает сложение. Жирным набраны числа в клетках, где товар строки взят. «Показать загрузку» читает выбранные товары от правого нижнего угла.',
      'Each row of the table stands for the first goods of the list, and each column stands for a capacity from 0 to 8. The button Step fills one cell, and “Fill everything” fills all the others. A click on a filled cell highlights it in yellow and the two cells it comes from in green; the caption under the table shows the addition. Bold numbers mark the cells where the good of the row was taken. “Show the load” reads the chosen goods back from the bottom right corner.'),
    text('model-meaning',
      'В лучшую загрузку входят масло и посуда: их общий вес равен 8, а ценность равна 12. Жадный выбор по ценности на единицу веса сначала берёт масло, потом чай, и оставшаяся грузоподъёмность 1 пропадает впустую, так что ценность груза получается 11. Таблица ничего не угадывает: она сравнивает оба варианта для каждого товара и каждой грузоподъёмности, и в ней всего 5 × 9 = 45 клеток вместо перебора всех наборов. Для 100 товаров и грузоподъёмности 1000 клеток будет около ста тысяч, а наборов 2¹⁰⁰.',
      'The best load is oil and dishes, with a total weight of 8 and a value of 12. The greedy choice by value per unit of weight takes oil first, then tea, and the remaining capacity of 1 goes to waste, so the load is worth 11. The table guesses nothing: it compares both options for every good and every capacity, and it has only 5 × 9 = 45 cells instead of trying all the sets. For 100 goods and a capacity of 1000 there would be about a hundred thousand cells, while the sets number 2¹⁰⁰.',
      'explain'),
    text('knapsack-intro',
      'Напишите рюкзак таблицей. Проверка сравнит ответ с эталоном на 80 случайных наборах; жадное решение на них ошибается.',
      'Write the knapsack with a table. The check compares the answer with a reference on 80 random sets; a greedy solution goes wrong on them.',
      'practice'),
    code('knapsack-task', KNAPSACK, { step: 'practice' }),
    quiz('exit', ['csintro.m13.q2-order', 'csintro.m13.q2-cell']),
  ],
};
