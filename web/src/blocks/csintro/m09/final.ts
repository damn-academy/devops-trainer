// The final lesson of module 9 (csintro.m09.final): a quiz of five items on
// the whole module, the growth-rate-by-code items shared with the exam and
// the placement check, and the placement items of the module.

import { bi, type Bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { uses } from './uses';

const RATES: Record<string, Bi> = {
  '1': bi('O(1): число шагов не зависит от n', 'O(1): the same number of steps for any n'),
  'log n': bi('O(log n): при удвоении n добавляется один шаг', 'O(log n): doubling n adds one step'),
  n: bi('O(n): при удвоении n шагов вдвое больше', 'O(n): doubling n doubles the steps'),
  'n log n': bi('O(n log n): при удвоении n шагов становится чуть больше чем вдвое больше', 'O(n log n): doubling n gives a little more than twice the steps'),
  'n^2': bi('O(n²): при удвоении n шагов вчетверо больше', 'O(n²): doubling n gives four times the steps'),
};

export interface GrowthFragment {
  id: string;
  code: string;
  right: keyof typeof RATES;
  why: Bi;
  wrong: [keyof typeof RATES, Bi][];
}

/** Fragments for «the growth rate by the code»; the course test measures each and checks the right rate (tests/csintro-m09-cost.test.ts). */
export const FRAGMENTS: GrowthFragment[] = [
  {
    id: 'pairs', right: 'n^2',
    code: 'def f(codes):\n    same = 0\n    for i in range(len(codes)):\n        for j in range(i + 1, len(codes)):\n            if codes[i] == codes[j]:\n                same = same + 1\n    return same\n',
    why: bi('Для каждого i внутренний цикл проходит по всем элементам правее: всего n(n − 1)/2 сравнений, а это порядок n².', 'For each i the inner loop goes over all the elements to its right: n(n − 1)/2 comparisons in all, which grows as n².'),
    wrong: [['n', bi('Внутренний цикл короче внешнего, но в среднем проходит половину списка, и n/2 повторений на каждый из n элементов дают порядок n².', 'The inner loop is shorter than the outer one, but on average it covers half the list, and n/2 repetitions for each of n elements grow as n².')], ['n log n', bi('Внутренний цикл не делит отрезок пополам, а идёт по элементам подряд.', 'The inner loop does not halve a range; it goes through the elements one by one.')]],
  },
  {
    id: 'halves', right: 'log n',
    code: 'def f(codes):\n    size = len(codes)\n    rounds = 0\n    while size > 1:\n        size = size // 2\n        rounds = rounds + 1\n    return rounds\n',
    why: bi('Цикл делит размер пополам, пока не останется 1: столько раз, сколько n можно разделить пополам, то есть около log₂ n.', 'The loop halves the size until 1 is left: as many times as n can be halved, that is, about log₂ n.'),
    wrong: [['n', bi('Цикл не проходит по элементам, он делит число пополам, и удвоение n добавляет ему одно повторение.', 'The loop does not go over the elements; it halves a number, and doubling n adds one repetition.')], ['1', bi('Число повторений зависит от n, хотя и медленно: для 8 элементов три, для 1024 — десять.', 'The number of repetitions depends on n, if slowly: three for 8 elements, ten for 1024.')]],
  },
  {
    id: 'twice', right: 'n',
    code: 'def f(codes):\n    total = 0\n    for c in codes:\n        total = total + c\n    biggest = 0\n    for c in codes:\n        if c > biggest:\n            biggest = c\n    return total, biggest\n',
    why: bi('Два цикла идут друг за другом, а не один внутри другого: всего получается 2n шагов, а это порядок n.', 'The two loops come one after the other, not one inside the other: 2n steps, which grows as n.'),
    wrong: [['n^2', bi('n² получилось бы, если бы второй цикл был вложен в первый. Здесь циклы идут по очереди, и их шаги складываются.', 'n² would come from the second loop being nested in the first. Here the loops run in turn, and their steps add up.')], ['n log n', bi('Ни один из циклов не делит данные пополам: оба проходят список подряд.', 'Neither loop halves the data; both simply go through the list.')]],
  },
  {
    id: 'inlist', right: 'n^2',
    code: 'def f(codes):\n    unique = []\n    for c in codes:\n        if c not in unique:\n            unique.append(c)\n    return unique\n',
    why: bi('`c not in unique` просматривает список `unique` по очереди, а он растёт до n элементов: получается цикл внутри цикла и порядок n², если коды почти не повторяются.', '`c not in unique` looks through the list `unique` one by one, and it grows up to n elements: a loop inside a loop, which grows as n² when the codes hardly repeat.'),
    wrong: [['n', bi('В коде виден один цикл, но `in` по списку — это скрытый второй цикл.', 'Only one loop is visible, but `in` on a list is a hidden second loop.')], ['log n', bi('`in` по списку не делит его пополам: он просматривает элементы подряд.', '`in` on a list does not halve it: it looks at the elements one by one.')]],
  },
];

export const growthItem = (id: string, f: GrowthFragment): QuizItem =>
  mcq(id, bi(`Как растёт число шагов этой функции, когда растёт длина списка \`codes\` (это n)?\n\n\`\`\`python\n${f.code}\`\`\``, `How does the step count of this function grow as the length of the list \`codes\` (that is, n) grows?\n\n\`\`\`python\n${f.code}\`\`\``),
    options([RATES[f.right], f.why], ...f.wrong.map(([r, w]) => [RATES[r], w] as [Bi, Bi])),
    { concepts: ['csintro.growth-rate', 'csintro.big-o'] });

export const RECONCILE_BUG: BugfindItem = {
  id: 'csintro.m09.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Сверка должна считать сканы каждого кода за один проход и возвращать коды, у которых число сканов не совпадает с количеством в книге. На книге `[[5, 2]]` и сканах `[5, 5]` она возвращает `[5]`, хотя расхождения нет. В какой строке ошибка?', 'The reconciliation should count the scans of each code in one pass and return the codes whose scan count differs from the quantity in the ledger. On the ledger `[[5, 2]]` and the scans `[5, 5]` it returns `[5]`, although there is no mismatch. Which line has the bug?'),
  code: 'def reconcile(book, counted):\n    scans = {}\n    for code in counted:\n        scans[code] = 1\n    result = []\n    for code, qty in book:\n        if scans.get(code, 0) != qty:\n            result.append(code)\n    return result',
  bug: [4],
  why: {
    4: bi('Каждый скан записывает в словарь единицу, поэтому повторные сканы не считаются. Нужно `scans[code] = scans.get(code, 0) + 1`.', 'Each scan writes a one into the dictionary, so repeated scans are not counted. It must be `scans[code] = scans.get(code, 0) + 1`.'),
    7: bi('Эта строка верна: `scans.get(code, 0)` даёт 0 для кода без сканов.', 'This line is correct: `scans.get(code, 0)` gives 0 for a code without scans.'),
    3: bi('Эта строка верна: один проход по сканам и нужен для линейной сверки.', 'This line is correct: one pass over the scans is what a linear reconciliation needs.'),
  },
  concepts: ['csintro.step-count'],
};

export const FINAL_QUIZ: QuizItem[] = [
  growthItem('csintro.m09.qf-growth', FRAGMENTS[3]),
  predict('csintro.m09.qf-halvings', bi('Что напечатает эта программа?', 'What will this program print?'),
    'def halvings(n):\n    count = 0\n    while n > 1:\n        n = n // 2\n        count = count + 1\n    return count\n\n\nprint(halvings(1024))\nprint(halvings(1000))\nprint(halvings(2048))\n',
    {
      options: options(
        ['10\n9\n11', bi('1024 = 2¹⁰ делится пополам ровно десять раз. 1000 меньше 1024, и деление с отбрасыванием остатка доходит до 1 за девять шагов: 500, 250, 125, 62, 31, 15, 7, 3, 1. Удвоение до 2048 добавляет один шаг.', '1024 = 2¹⁰ halves exactly ten times. 1000 is less than 1024, and division that drops the remainder reaches 1 in nine steps: 500, 250, 125, 62, 31, 15, 7, 3, 1. Doubling to 2048 adds one step.')],
        ['10\n10\n20', bi('Удвоение n добавляет логарифму единицу, а не удваивает его.', 'Doubling n adds one to the logarithm; it does not double it.')],
        ['512\n500\n1024', bi('Функция возвращает не n после деления, а число делений.', 'The function returns not n after halving but the number of halvings.')],
      ),
      concepts: ['csintro.logarithm'],
    }),
  RECONCILE_BUG,
  mcq('csintro.m09.qf-choose', bi('В упорядоченном списке 10 000 000 номеров. Сколько сравнений с элементами нужно в худшем случае двоичному поиску и сколько линейному?', 'A sorted list holds 10,000,000 numbers. In the worst case, how many comparisons with elements does binary search need, and how many does linear search?'),
    options(
      [bi('Двоичному — 24, линейному — 10 000 000', 'Binary 24, linear 10,000,000'), bi('2²⁴ = 16 777 216 больше десяти миллионов, а 2²³ = 8 388 608 меньше, поэтому двоичному поиску хватает 24 сравнений. Линейный в худшем случае просматривает все элементы.', '2²⁴ = 16,777,216 is more than ten million, while 2²³ = 8,388,608 is less, so binary search needs 24 comparisons. Linear search looks at all the elements in the worst case.')],
      [bi('Обоим около 5 000 000', 'Both about 5,000,000'), bi('Половину списка линейный поиск просматривает в среднем, а двоичный поиск каждым сравнением отбрасывает половину.', 'Linear search looks at half the list on average, while binary search throws away half with each comparison.')],
      [bi('Двоичному — 3162, линейному — 10 000 000', 'Binary 3162, linear 10,000,000'), bi('3162 — квадратный корень из десяти миллионов. Двоичный поиск делит отрезок пополам, поэтому ему нужен логарифм, а не корень.', '3162 is the square root of ten million. Binary search halves the range, so it needs the logarithm, not the root.')],
    ), { concepts: ['csintro.binary-search', 'csintro.linear-search', 'csintro.logarithm'] }),
  mcq('csintro.m09.qf-factor', bi('Программа A делает 50 · n · log₂ n шагов, программа B — n² шагов. Какая из них быстрее при n = 1 000 000?', 'Program A takes 50 · n · log₂ n steps, program B takes n² steps. Which of them is faster at n = 1,000,000?'),
    options(
      [bi('A: около 10⁹ шагов, а у B — 10¹²', 'A: about 10⁹ steps, while B takes 10¹²'), bi('log₂ 1 000 000 ≈ 20, поэтому A делает около 50 · 10⁶ · 20 = 10⁹ шагов, а B — 10¹², в тысячу раз больше. Множитель 50 проигрывает порядку роста.', 'log₂ 1,000,000 ≈ 20, so A takes about 50 · 10⁶ · 20 = 10⁹ steps, and B takes 10¹², a thousand times more. The factor 50 loses to the growth rate.')],
      [bi('B, потому что у A множитель 50', 'B, because A has a factor of 50'), bi('Множитель 50 важен только при малых n: здесь n² в тысячу раз больше.', 'The factor 50 matters only for small n: here n² is a thousand times larger.')],
      [bi('Одинаково', 'The same'), bi('Число шагов у программ совпадает около n = 440, а при миллионе разница тысячекратная.', 'They are equal around n = 440; at a million the difference is a thousandfold.')],
    ), { concepts: ['csintro.constant-factor', 'csintro.big-o'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  growthItem('csintro.m09.pl-growth-q', FRAGMENTS[0]),
  { ...FINAL_QUIZ[3], id: 'csintro.m09.pl-binary-q' },
  mcq('csintro.m09.pl-dict-q', bi('Нужно для каждого из n заказов проверить, есть ли его код среди n кодов склада. Как сделать проверку линейной по n?', 'For each of n orders you must check whether its code is among the n codes of the warehouse. How do you make the check linear in n?'),
    options(
      [bi('Один раз положить коды склада в словарь или множество и проверять заказы по нему', 'Put the warehouse codes into a dictionary or a set once and check the orders against it'), bi('Заполнение — n шагов, а каждая проверка по словарю не растёт с n, поэтому всего порядок n.', 'Filling it takes n steps, and each check against the dictionary does not grow with n, so the total grows as n.')],
      [bi('Проверять `code in codes` по списку кодов склада', 'Check `code in codes` against the list of warehouse codes'), bi('`in` по списку просматривает его по очереди, и для n заказов это n · n операций.', '`in` on a list looks through it one by one, and for n orders that is n · n operations.')],
      [bi('Для каждого заказа вызывать `codes.count(code)`', 'Call `codes.count(code)` for each order'), bi('`count` всегда просматривает весь список, так что это тоже n · n операций.', '`count` always looks through the whole list, so this is n · n operations too.')],
    ), { concepts: ['csintro.step-count', 'csintro.growth-rate'] }),
];

export const M09_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m09.pl-growth', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.growth-rate', 'csintro.big-o'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m09.pl-binary', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.binary-search', 'csintro.logarithm'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m09.pl-dict', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.step-count'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m09.final',
  block: 'csintro',
  title: bi('Итог модуля 9', 'Module 9 summary'),
  summary: bi('Квиз по всему модулю проверяет, умеете ли вы определить порядок роста по коду, предсказать число делений пополам, найти ошибку в сверке, сравнить двоичный и линейный поиск и решить, что важнее: множитель или порядок роста.', 'A quiz on the whole module checks whether you can find the growth rate from code, predict the number of halvings, find the bug in a reconciliation, compare binary and linear search and decide what matters more: the factor or the growth rate.'),
  introduces: [],
  uses: uses('step-count', 'input-size', 'worst-case', 'growth-rate', 'big-o', 'constant-factor', 'logarithm', 'linear-search', 'binary-search', 'benchmark', 'dictionary'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.pyDict], en: [R.pyDict] },
  sections: [
    text('recap',
      'В этом модуле вы научились оценивать программу до запуска. Число шагов от машины не зависит, а худший случай гарантирует, что медленнее программа не будет. Порядок роста показывает, как шаги меняются с ростом n, и запись O-большое отбрасывает множители, которые с ростом n перестают что-то значить. Двоичный поиск обходится log₂ n сравнениями там, где линейному нужно n, а словарь убирает скрытый цикл, который `in` по списку прячет внутри одной строки. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you learned to estimate a program before running it. The step count does not depend on the machine, and the worst case guarantees that the program will not be slower. The growth rate shows how the steps change as n grows, and big O notation drops the factors that stop mattering as n grows. Binary search manages with log₂ n comparisons where linear search needs n, and a dictionary removes the hidden loop that `in` on a list hides inside one line. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
