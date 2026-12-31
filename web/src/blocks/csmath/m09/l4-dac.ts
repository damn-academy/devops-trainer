// Lesson «Разделяй и властвуй» of module 9. The recursion tree opens the
// lesson with merge sort, where every level does the same work; four calls
// instead of two move the work to the leaves. Then the recurrence
// T(n) = aT(n/b) + f(n), the master theorem for f(n) = Θ(nᵈ) read off the
// tree, Akra and Bazzi for parts of different sizes, and the end of the
// working problem: the comparisons of merge sort.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, mcq, model, options, proof, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { MERGE_EXACT } from './proofs';

export const DAC: Lesson = {
  id: 'csmath.divide-conquer',
  block: 'csmath',
  title: bi('Разделяй и властвуй', 'Divide and conquer'),
  summary: bi(
    'Вы смотрите на дерево вызовов сортировки слиянием и складываете работу его уровней. Затем вы меняете число вызовов и размер частей, видите три возможных картины и формулируете по ним основную теорему о рекуррентностях. В конце вы выводите число сравнений сортировки слиянием.',
    'You look at the call tree of merge sort and add up the work of its levels. Then you change the number of calls and the size of the parts, see the three possible pictures and state the master theorem from them. At the end you derive the number of comparisons of merge sort.',
  ),
  introduces: ['csmath.divide-and-conquer-recurrence', 'csmath.master-theorem'],
  previews: ['csmath.series'],
  uses: ['csmath.recurrence', 'csmath.asymptotic-notation', 'csmath.geometric-series', 'csmath.logarithm', 'csmath.induction'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin, CO.mergeSort, CO.bentley, CO.akraBazzi),
  sections: [
    text(
      'hook',
      'Сортировка слиянием делит список пополам, сортирует каждую половину тем же способом и сливает две отсортированные половины, сравнивая их первые элементы. Слияние двух половин общей длины n требует не больше n − 1 сравнений. Сколько сравнений нужно всей сортировке? Модель ниже рисует дерево её вызовов и складывает работу по уровням.',
      'Merge sort splits a list in half, sorts each half the same way and merges the two sorted halves by comparing their first items. Merging two halves of total length n takes at most n − 1 comparisons. How many comparisons does the whole sort need? The model below draws the tree of its calls and adds up the work level by level.',
      'hook',
    ),
    model(
      'tree',
      'csmath.m09.recursion-tree',
      bi(
        'Модель сама рисует дерево вызовов при a = 2, b = 2 и f(n) = n уровень за уровнем и пишет работу каждого уровня: все уровни делают по 16. Потом передвиньте отмеченную ручку «Вызовов на каждом шаге a» на 4: модель спросит, куда переместится работа. Ручки b и «Работа вызова f(n)» меняют размер частей и работу одного вызова.',
        'The model draws the call tree at a = 2, b = 2 and f(n) = n level by level and writes the work of each level: every level does 16. Then move the marked knob Calls at each step a to 4: the model asks where the work will move. The b and Work of a call f(n) knobs change the size of the parts and the work of one call.',
      ),
    ),
    text(
      'what',
      'Алгоритм, который делит задачу размера n на a частей размера n/b, решает каждую часть тем же способом и тратит f(n) на деление и сборку ответа, работает за время\n\nT(n) = a·T(n/b) + f(n).\n\nЭто **[[csmath.divide-and-conquer-recurrence|рекуррентность «разделяй и властвуй»]]**. У сортировки слиянием a = 2, b = 2 и f(n) = n, у двоичного поиска a = 1, b = 2 и f(n) = 1.\n\nМодель показала, как такую рекуррентность решать: нарисовать дерево вызовов и сложить работу уровней. На уровне j вызовов aʲ, каждый на части размера n/bʲ. Если f(n) = nᵈ, уровень j делает aʲ·(n/bʲ)ᵈ = nᵈ·(a/bᵈ)ʲ работы. Значит, работа уровней — геометрическая прогрессия со знаменателем q = a/bᵈ, а уровней около log_b n. Сумма такой прогрессии ведёт себя по-разному в трёх случаях, и это **[[csmath.master-theorem|основная теорема о рекуррентностях]]** для f(n) = Θ(nᵈ):\n\n• если a < bᵈ, то q < 1, сумму ограничивает первый член, и T(n) = Θ(nᵈ): вся работа в корне;\n• если a = bᵈ, то все уровни равны, и T(n) = Θ(nᵈ·log n);\n• если a > bᵈ, то q > 1, сумму определяет последний уровень, листья, и T(n) = Θ(n в степени log_b a).\n\nЛистьев a в степени log_b n, а это то же, что n в степени log_b a: обе величины равны 2 в степени log₂ a·log_b n.',
      'An algorithm that splits a problem of size n into a parts of size n/b, solves each part the same way and spends f(n) on splitting and assembling the answer runs in time\n\nT(n) = a·T(n/b) + f(n).\n\nThis is a **[[csmath.divide-and-conquer-recurrence|divide-and-conquer recurrence]]**. For merge sort a = 2, b = 2 and f(n) = n; for binary search a = 1, b = 2 and f(n) = 1.\n\nThe model showed how to solve such a recurrence: draw the call tree and add up the work of the levels. Level j has aʲ calls, each on a part of size n/bʲ. If f(n) = nᵈ, level j does aʲ·(n/bʲ)ᵈ = nᵈ·(a/bᵈ)ʲ work. So the work of the levels is a geometric series with ratio q = a/bᵈ, and there are about log_b n levels. The sum of such a series behaves differently in three cases, and this is the **[[csmath.master-theorem|master theorem]]** for f(n) = Θ(nᵈ):\n\n• if a < bᵈ, then q < 1, the first term bounds the sum, and T(n) = Θ(nᵈ): all the work is in the root;\n• if a = bᵈ, then all levels are equal, and T(n) = Θ(nᵈ·log n);\n• if a > bᵈ, then q > 1, the last level, the leaves, decides the sum, and T(n) = Θ(n to the power log_b a).\n\nThere are a to the power log_b n leaves, which is the same as n to the power log_b a: both equal 2 to the power log₂ a·log_b n.',
    ),
    text(
      'example',
      'Три примера. Сортировка слиянием: a = 2, b = 2, d = 1, a = bᵈ, поэтому T(n) = Θ(n log n). Двоичный поиск: a = 1, b = 2, d = 0, снова a = bᵈ, и T(n) = Θ(log n). Два n-значных числа можно перемножить через три умножения чисел вдвое короче и линейную работу: a = 3, b = 2, d = 1, a > bᵈ, и T(n) = Θ(n в степени log₂ 3) ≈ Θ(n¹·⁵⁸⁵), меньше n² у умножения столбиком.\n\nТеорема требует, чтобы часть уменьшалась в b > 1 раз. Рекуррентность T(n) = T(n − 1) + n под неё не подходит: уровней n, а не log n, и T(n) = 1 + 2 + … + n = Θ(n²).',
      'Three examples. Merge sort: a = 2, b = 2, d = 1, a = bᵈ, so T(n) = Θ(n log n). Binary search: a = 1, b = 2, d = 0, again a = bᵈ, and T(n) = Θ(log n). Two n-digit numbers can be multiplied through three multiplications of numbers half as long and linear work: a = 3, b = 2, d = 1, a > bᵈ, and T(n) = Θ(n to the power log₂ 3) ≈ Θ(n¹·⁵⁸⁵), less than the n² of long multiplication.\n\nThe theorem requires the part to shrink b > 1 times. The recurrence T(n) = T(n − 1) + n does not fit it: there are n levels, not log n, and T(n) = 1 + 2 + … + n = Θ(n²).',
    ),
    check('tries', [
      mcq(
        'csmath.divide-conquer.s0',
        bi('Алгоритм делит задачу на 8 частей вдвое меньшего размера и тратит n² на деление и сборку: T(n) = 8T(n/2) + n². Чему равно T(n)?', 'An algorithm splits a problem into 8 parts of half the size and spends n² on splitting and assembling: T(n) = 8T(n/2) + n². What is T(n)?'),
        options(
          [bi('Θ(n³)', 'Θ(n³)'), bi('a = 8 > bᵈ = 2² = 4: работа растёт к листьям, листьев n в степени log₂ 8 = n³.', 'a = 8 > bᵈ = 2² = 4: the work grows towards the leaves, and there are n to the power log₂ 8 = n³ leaves.')],
          [bi('Θ(n²)', 'Θ(n²)'), bi('Θ(n²) было бы, если бы работа сосредоточилась в корне, но a > bᵈ.', 'Θ(n²) would hold if the work sat in the root, but a > bᵈ.')],
          [bi('Θ(n² log n)', 'Θ(n² log n)'), bi('Уровни равны только при a = bᵈ, а здесь 8 ≠ 4.', 'The levels are equal only when a = bᵈ, and here 8 ≠ 4.')],
        ),
        { concepts: ['csmath.master-theorem'] },
      ),
    ]),
    task({ id: 'leaves', title: bi('Листья дерева', 'The leaves of the tree'), prompt: bi('Алгоритм делит задачу размера n на {a} частей размера n/{b}, пока части не станут размера 1. Сколько вызовов на частях размера 1, если n = {n}?', 'An algorithm splits a problem of size n into {a} parts of size n/{b} until the parts have size 1. How many calls on parts of size 1 are there if n = {n}?'), gen: G.leaves }),
    task({ id: 'exact', title: bi('Значение рекуррентности', 'A value of the recurrence'), prompt: bi('T(1) = 1 и T(n) = {a}·T(n/2) + n. Найдите T({n}).', 'T(1) = 1 and T(n) = {a}·T(n/2) + n. Find T({n}).'), gen: G.dcExact }),
    text(
      'working',
      'Теперь конец рабочей задачи. Пусть сортировка слиянием на n = 2ᵏ элементах делает T(n) сравнений и при слиянии считаем по n сравнений, с небольшим запасом. Тогда T(1) = 0 и T(n) = 2T(n/2) + n. Дерево подсказывает ответ: уровней k = log₂ n, каждый делает n, поэтому T(n) = n·log₂ n. Точное доказательство — индукция по k, его вы соберёте ниже.\n\nТочный подсчёт для любого n даёт рекуррентность W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1, и её решение в худшем случае равно n·⌈log₂ n⌉ − 2 в степени ⌈log₂ n⌉ + 1, где ⌈x⌉ — x, округлённое вверх. При n = 10⁶ это 18 951 425 сравнений, около 0,02 секунды при 10⁹ сравнений в секунду. Оценка 20·n·log₂ n у второй сортировки рабочей задачи была взята с двадцатикратным запасом: сортировке слиянием хватает множителя около 1.',
      'Now the end of the working problem. Let merge sort on n = 2ᵏ items make T(n) comparisons, and count n comparisons per merge, with a small margin. Then T(1) = 0 and T(n) = 2T(n/2) + n. The tree suggests the answer: there are k = log₂ n levels, each doing n, so T(n) = n·log₂ n. The exact proof is an induction on k, which you will assemble below.\n\nAn exact count for any n gives the recurrence W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1, and its worst-case solution is n·⌈log₂ n⌉ − 2 to the power ⌈log₂ n⌉ + 1, where ⌈x⌉ is x rounded up. At n = 10⁶ this is 18 951 425 comparisons, about 0.02 seconds at 10⁹ comparisons a second. The estimate 20·n·log₂ n for the second sort of the working problem had a twentyfold margin: merge sort gets by with a factor of about 1.',
    ),
    proof('prove-merge', MERGE_EXACT.blocks, bi('Сравнения сортировки слиянием', 'The comparisons of merge sort'), bi('Соберите из блоков доказательство индукцией того, что при T(1) = 0 и T(n) = 2T(n/2) + n выполнено T(2ᵏ) = k·2ᵏ. Один блок лишний.', 'Assemble from blocks a proof by induction that T(1) = 0 and T(n) = 2T(n/2) + n give T(2ᵏ) = k·2ᵏ. One block is extra.')),
    ...history(
      'history',
      bi('Слияние и общий метод', 'Merging and a general method'),
      bi('Сортировку слиянием придумал Джон фон Нейман в 1945 году, общий метод решения рекуррентностей «разделяй и властвуй» описали Бентли, Хакен и Сакс в 1980 году, а Акра и Бацци в 1998 году распространили его на части разного размера.', 'Merge sort was invented by John von Neumann in 1945, a general method for divide-and-conquer recurrences was described by Bentley, Haken and Saxe in 1980, and Akra and Bazzi extended it to parts of different sizes in 1998.'),
      bi(
        'Сортировку слиянием придумал Джон фон Нейман в 1945 году. Общий метод решения рекуррентностей вида T(n) = aT(n/b) + f(n) опубликовали Джон Бентли, Доротея Хакен и Джеймс Сакс в 1980 году в статье «A general method for solving divide-and-conquer recurrences» в журнале SIGACT News; правило, которое дано выше, — его частный случай. Бывают алгоритмы, которые делят задачу на части разного размера. Для таких рекуррентностей Мохамад Акра и Луай Бацци в 1998 году нашли общий ответ, который сводится к одному уравнению на показатель степени.',
        'Merge sort was invented by John von Neumann in 1945. A general method for solving recurrences of the form T(n) = aT(n/b) + f(n) was published by Jon Bentley, Dorothea Haken and James Saxe in 1980 in the paper “A general method for solving divide-and-conquer recurrences” in SIGACT News; the rule given above is a special case of it. Some algorithms split a problem into parts of different sizes. For such recurrences Mohamad Akra and Louay Bazzi found a general answer in 1998, which comes down to one equation for the exponent.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.divide-conquer.exit',
        bi('T(n) = 2T(n/2) + n². Где сосредоточена работа и чему равно T(n)?', 'T(n) = 2T(n/2) + n². Where is the work and what is T(n)?'),
        options(
          [bi('В корне, T(n) = Θ(n²)', 'In the root, T(n) = Θ(n²)'), bi('a = 2 < bᵈ = 4: каждый уровень делает вдвое меньше предыдущего, и сумму ограничивает первый член n².', 'a = 2 < bᵈ = 4: every level does half the work of the previous one, and the first term n² bounds the sum.')],
          [bi('Поровну, T(n) = Θ(n² log n)', 'Evenly, T(n) = Θ(n² log n)'), bi('Поровну было бы при a = 4.', 'Evenly would need a = 4.')],
          [bi('В листьях, T(n) = Θ(n)', 'In the leaves, T(n) = Θ(n)'), bi('Листьев n, но уже корень делает n², больше всех листьев вместе.', 'There are n leaves, but the root alone does n², more than all the leaves together.')],
        ),
        { concepts: ['csmath.master-theorem'] },
      ),
    ]),
  ],
};
