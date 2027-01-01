// Lesson 9.2 «Порядок роста» (csintro.big-o): how the step count grows when
// n doubles, the race of functions n, n log₂ n, n² and 2ⁿ with multipliers,
// the growth rate and big O in words (the formal definition is folded),
// constant factors, exponential growth, then matching six fragments of code
// with their growth rates and checking the answers on the measuring panel.

import { bi } from '../../../core/i18n';
import type { Lesson, MatchItem, QuizItem } from '../../../core/types';
import { mcq, more, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { SIX_FUNCTIONS, SIX_MEASURE, SIX_PROPS, measured } from './tasks';
import { uses } from './uses';

export const SIX_MATCH: MatchItem = {
  id: 'csintro.m09.q2-six',
  kind: 'match',
  prompt: bi(
    `Вот шесть функций; у каждой один параметр n. Сопоставьте каждую с тем, как растёт число её шагов.\n\n\`\`\`python\n${SIX_FUNCTIONS}\`\`\``,
    `Here are six functions, each with one parameter n. Match each with how its step count grows.\n\n\`\`\`python\n${SIX_FUNCTIONS}\`\`\``),
  pairs: [
    { id: 'f1', left: '`f1`', right: 'O(1)', why: bi('`f1` считает сумму 1 + 2 + … + n по формуле одним выражением, без цикла, поэтому число шагов не зависит от n.', '`f1` computes the sum 1 + 2 + … + n by a formula in one expression, without a loop, so it takes the same number of steps for any n.') },
    { id: 'f2', left: '`f2`', right: 'O(log₂ n)', why: bi('`f2` делит n пополам, пока не останется 1, поэтому при удвоении n добавляется всего один шаг.', '`f2` halves n until 1 is left, so doubling n adds just one step.') },
    { id: 'f3', left: '`f3`', right: 'O(n)', why: bi('Единственный цикл функции `f3` повторяется n раз, поэтому число шагов растёт линейно.', 'The only loop of `f3` repeats n times, so the step count grows linearly.') },
    { id: 'f4', left: '`f4`', right: 'O(n log₂ n)', why: bi('Внешний цикл `f4` повторяется n раз, а внутренний удваивает j, пока j не дойдёт до n, то есть около log₂ n раз.', 'The outer loop of `f4` repeats n times, and the inner one doubles j until j reaches n, that is, about log₂ n times.') },
    { id: 'f5', left: '`f5`', right: 'O(n²)', why: bi('Два вложенных цикла по n повторений дают n · n шагов.', 'Two nested loops of n repetitions each give n · n steps.') },
    { id: 'f6', left: '`f6`', right: 'O(2ⁿ)', why: bi('Каждый вызов `f6` при n > 1 делает два вызова с n − 1, поэтому вызовов около 2ⁿ: каждое увеличение n на единицу удваивает работу.', 'Each call of `f6` with n > 1 makes two calls with n − 1, so there are about 2ⁿ calls: each increase of n by one doubles the work.') },
  ],
  concepts: ['csintro.growth-rate', 'csintro.big-o'],
};

export const L2_QUIZ: QuizItem[] = [
  SIX_MATCH,
  mcq('csintro.m09.q2-factor', bi('Алгоритм A делает 100 · n шагов, алгоритм B делает n² шагов. Какой из них быстрее при n = 10 000?', 'Algorithm A takes 100 · n steps, and algorithm B takes n² steps. Which of them is faster at n = 10,000?'),
    options(
      [bi('A: у него 1 000 000 шагов, а у B — 100 000 000', 'A: it takes 1,000,000 steps, and B takes 100,000,000'), bi('Множитель 100 перевешивает только при n < 100, а при больших n порядок роста оказывается важнее множителя.', 'The factor 100 only outweighs the square when n < 100, and for larger n the growth rate matters more than the factor.')],
      [bi('B, потому что у него нет множителя 100', 'B, because it has no factor 100'), bi('При n = 10 000 n² = 100 000 000, что в сто раз больше, чем 100 · n = 1 000 000.', 'At n = 10,000, n² = 100,000,000, which is a hundred times more than 100 · n = 1,000,000.')],
      [bi('Они одинаковы: число шагов у обоих растёт как степень n', 'They are the same: both step counts grow as a power of n'), bi('Одинаковы они только при n = 100. Квадрат растёт быстрее, и при n = 10 000 разница стократная.', 'They are equal only at n = 100. The square grows faster, and at n = 10,000 the difference is a hundredfold.')],
    ), { concepts: ['csintro.constant-factor', 'csintro.growth-rate'] }),
  predict('csintro.m09.q2-pairs', bi('Что напечатает эта программа?', 'What will this program print?'),
    'def pairs(n):\n    count = 0\n    for i in range(n):\n        for j in range(i):\n            count = count + 1\n    return count\n\n\nprint(pairs(5))\nprint(pairs(10))\n',
    {
      options: options(
        ['10\n45', bi('При i = 0, 1, 2, 3, 4 внутренний цикл повторяется 0, 1, 2, 3, 4 раза: всего 10. Для n = 10 получается 0 + 1 + … + 9 = 45, то есть n(n − 1)/2: это порядок n².', 'For i = 0, 1, 2, 3, 4 the inner loop repeats 0, 1, 2, 3, 4 times: 10 in all. For n = 10 it is 0 + 1 + … + 9 = 45, that is, n(n − 1)/2: this grows as n².')],
        ['25\n100', bi('Так было бы, если бы внутренний цикл всегда повторялся n раз. Здесь он идёт только до i.', 'That would be so if the inner loop always repeated n times. Here it goes only up to i.')],
        ['15\n55', bi('Это 1 + 2 + … + n. Но `range(i)` при i = 0 не даёт ни одного повторения, а при i = 4 даёт четыре, поэтому сумма идёт от 0 до n − 1.', 'This is 1 + 2 + … + n. But `range(i)` gives no repetitions for i = 0 and four for i = 4, so the sum goes from 0 to n − 1.')],
      ),
      concepts: ['csintro.growth-rate'],
    }),
  mcq('csintro.m09.q2-exp', bi('Алгоритм делает 2ⁿ шагов. Что происходит с его временем, когда n увеличивается на 10?', 'An algorithm takes 2ⁿ steps. What happens to its time when n grows by 10?'),
    options(
      [bi('Время растёт примерно в 1000 раз', 'The time grows about 1000 times'), bi('2¹⁰ = 1024: каждая единица к n удваивает работу, а десять единиц умножают её на 1024.', '2¹⁰ = 1024: each one added to n doubles the work, and ten of them multiply it by 1024.')],
      [bi('Время растёт в 10 раз', 'The time grows 10 times'), bi('В 10 раз выросло бы время линейного алгоритма при n, выросшем в 10 раз. Здесь n выросло на 10, а не в 10 раз.', 'A linear algorithm’s time would grow 10 times if n grew 10 times. Here n grew by 10, not 10 times.')],
      [bi('Время растёт на 10 шагов', 'The time grows by 10 steps'), bi('На столько же шагов растёт время, только если на каждый новый элемент приходится один шаг. При 2ⁿ каждый элемент удваивает всё, что было.', 'The time grows by the same number of steps only if each new element costs one step. With 2ⁿ each element doubles everything there was.')],
    ), { concepts: ['csintro.exponential-growth'] }),
];

export const L2: Lesson = {
  id: 'csintro.big-o',
  block: 'csintro',
  title: bi('Порядок роста', 'Growth rate'),
  summary: bi(
    'Точное число шагов важно меньше, чем то, как оно растёт вместе с n. Урок вводит порядок роста и запись O-большое, устраивает забег функций n, n·log₂n, n² и 2ⁿ с разными множителями и показывает, почему алгоритм на 2ⁿ шагов уже при n = 60 работает больше 36 лет.',
    'The exact step count matters less than how it grows with n. The lesson introduces the growth rate and big O notation, runs a race of the functions n, n·log₂n, n² and 2ⁿ with different multipliers and shows why an algorithm of 2ⁿ steps runs for more than 36 years already at n = 60.'),
  introduces: ['csintro.growth-rate', 'csintro.big-o', 'csintro.constant-factor', 'csintro.exponential-growth'],
  uses: uses('step-count', 'input-size', 'worst-case', 'for-loop', 'while-loop', 'function', 'tree-recursion'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.pySeqOps], en: [R.pySeqOps] },
  sections: [
    text('hook',
      'Сверка из начала модуля для каждого товара просматривает весь список сканов, поэтому её шаги растут как n · n: товаров стало в сто раз больше, а работы — в десять тысяч раз. Для прогноза важно не точное число шагов, а то, как оно меняется с ростом n. Это называют **порядком роста**.',
      'The reconciliation from the start of the module looks through the whole list of scans for every item, so its steps grow as n · n: a hundred times more items made ten thousand times more work. What matters for a forecast is not the exact step count but how it changes as n grows. This is called the **order of growth**.', 'hook'),
    ...more(text('hook-more',
      'В прошлом уроке худший случай поиска по полке занял n + 1 шаг. Сверка из начала модуля устроена иначе: для каждого товара книги она просматривает весь список сканов, и число её шагов растёт как n · n. При тысяче товаров это миллион шагов, при ста тысячах — десять миллиардов. Отсюда и рост в десять тысяч раз: n выросло в сто раз, а n² — в сто раз по сто.\n\nТочное число шагов зависит от мелочей: как написан цикл, считаем ли мы присваивания. Для прогноза важно другое — как число шагов меняется, когда растёт n. Это и называют **порядком роста**.',
      'In the last lesson the worst case of the shelf search took n + 1 steps. The reconciliation from the start of the module works differently: for each item of the ledger it looks through the whole list of scans, and its step count grows as n · n. With a thousand items that is a million steps, with a hundred thousand it is ten billion. That is where the ten thousand times come from: n grew a hundred times, and n² grew a hundred times a hundred.\n\nThe exact step count depends on details: how the loop is written, whether we count assignments. For a forecast something else matters: how the step count changes when n grows. This is what is called the **growth rate**.')),
    text('doubling',
      'Порядок роста узнают, удвоив n. Если шагов стало вдвое больше, рост линейный, и пишут O(n). Если вчетверо, рост квадратичный, O(n²), как у двух вложенных циклов. Если прибавился один шаг, число шагов растёт как log₂ n, то есть как число из урока 3.7 «сколько раз n можно разделить пополам», а если шагов не прибавилось совсем, пишут O(1).',
      'The order of growth is found by doubling n. If the steps doubled, growth is linear, written O(n). If they quadrupled, growth is quadratic, O(n²), as with two nested loops. If one step was added, the steps grow as log₂ n, the number from lesson 3.7 of how many times n can be halved, and if no steps were added at all, it is written O(1).', 'explain'),
    ...more(text('doubling-more',
      'Самый простой способ узнать порядок роста — удвоить n и посмотреть, во сколько раз выросло число шагов. Если шагов стало вдвое больше, рост линейный, и пишут O(n). Если вчетверо, рост квадратичный, и пишут O(n²): так растут два вложенных цикла по n. Если добавился всего один шаг, число шагов растёт как log₂ n, то есть как знакомое по уроку 3.7 число «сколько раз n можно разделить пополам». Если число шагов не меняется вовсе, пишут O(1). Между O(n) и O(n²) стоит O(n · log₂ n): при удвоении n шагов становится чуть больше чем вдвое.\n\nЗапись O(f(n)), которую читают «O-большое от f от n», говорит: при больших n число шагов растёт не быстрее f(n), если не обращать внимания на постоянный множитель. Поэтому 3n² + 5n + 7 шагов — это O(n²): при больших n слагаемые 5n и 7 ничтожны рядом с 3n², а тройка ничего не меняет в том, как ведёт себя алгоритм, когда данных становится больше.',
      'The simplest way to find the growth rate is to double n and see how many times the step count grew. If there are twice as many steps, the growth is linear, written O(n). If four times as many, it is quadratic, O(n²): this is how two nested loops of n each grow. If just one step was added, the step count grows as log₂ n, the “how many times n can be halved” you know from lesson 3.7. If the step count does not change at all, one writes O(1). Between O(n) and O(n²) stands O(n · log₂ n): when n doubles, the steps grow a little more than twice.\n\nThe notation O(f(n)), read “big O of f of n”, says: for large n the step count grows no faster than f(n), if you ignore the constant factor. So 3n² + 5n + 7 steps is O(n²): for large n the terms 5n and 7 are negligible next to 3n², and the 3 changes nothing in how the algorithm behaves when there is more data.')),
    text('race-intro',
      'В модели ниже четыре бегуна бегут по дорожкам длиной в столько шагов, сколько делает их алгоритм. Один шаг дорожки n стоит ста действий, а шаги остальных дорожек — одного. Начните с n = 20, пройдите забег кнопкой ▶ и увеличивайте размер задачи.',
      'In the model below four runners run along tracks as long as the number of steps their algorithm takes. One step of the track n costs a hundred actions, and a step of the other tracks costs one. Start with n = 20, run the race with the ▶ button and increase the size of the task.', 'look'),
    ...more(text('race-intro-more',
      'Почему множитель можно не замечать, проще увидеть, чем доказать. В модели ниже четыре бегуна делают по миллиарду шагов в секунду, но дорожки у них разной длины: столько шагов, сколько делает их алгоритм на задаче размера n. У каждой дорожки есть множитель — во сколько действий обходится один шаг её алгоритма. Сначала дорожка n стоит с множителем 100, а остальные с множителем 1. Начните с n = 20, пройдите забег кнопкой ▶ и затем увеличивайте размер задачи.',
      'Why the factor can be ignored is easier to see than to prove. In the model below four runners each make a billion steps a second, but their lanes differ in length: as many steps as their algorithm takes on a problem of size n. Each lane has a multiplier: how many actions one step of its algorithm costs. At first the lane n has the multiplier 100 and the others have 1. Start with n = 20, go through the race with ▶ and then increase the problem size.')),
    { id: 'runners', kind: 'explainer', step: 'look', explainer: 'csintro.runners' },
    text('race-meaning',
      'При n = 20 дорожка n² короче дорожки 100 · n: в ней 400 шагов, а в дорожке 100 · n — 2000. Множитель 100 перевешивает, пока n меньше 100. При n = 100 они сравниваются, а при n = 1000 квадратичная дорожка уже вдесятеро длиннее. Так бывает всегда: **постоянный множитель** важен при малых n, но с ростом n порядок роста его перевешивает. Поэтому из двух алгоритмов с разным порядком роста на больших данных выигрывает тот, у которого порядок меньше, каким бы большим ни был его множитель. Дорожка 2ⁿ растёт иначе: каждый новый элемент удваивает работу, и при n = 60 машине понадобилось бы больше 36 лет. Такой рост называют **экспоненциальным**.',
      'At n = 20 the lane n² is shorter than the lane 100 · n: it has 400 steps, while the lane 100 · n has 2000. The factor 100 outweighs while n is less than 100. At n = 100 they are equal, and at n = 1000 the quadratic lane is already ten times longer. This always happens: a **constant factor** matters for small n, but as n grows the growth rate outweighs it. That is why, of two algorithms with different growth rates, the one with the smaller rate wins on large data, however large its factor. The track 2ⁿ grows differently: each new element doubles the work, and at n = 60 the machine would need more than 36 years. Such growth is called **exponential**.', 'explain'),
    ...more(text('race-meaning-more',
      'При n = 20 дорожка n² короче дорожки 100 · n: в ней 400 шагов, а в дорожке 100 · n — 2000. Множитель 100 перевешивает, пока n меньше 100. При n = 100 они сравниваются, а при n = 1000 квадратичная дорожка уже вдесятеро длиннее. Так бывает всегда: **постоянный множитель** важен при малых n, но с ростом n порядок роста его перевешивает. Поэтому из двух алгоритмов с разным порядком роста на больших данных выигрывает тот, у которого порядок меньше, каким бы большим ни был его множитель.\n\nДорожка 2ⁿ ведёт себя по-другому. При n = 20 она проходит миллион шагов за миллисекунду, при n = 40 — около триллиона шагов примерно за 18 минут, а при n = 60 — 1,15 · 10¹⁸ шагов, на которые у машины с миллиардом шагов в секунду уйдёт больше 36 лет. Каждый новый элемент входа удваивает работу, и такой рост называют **экспоненциальным**. Алгоритм с экспоненциальным ростом годится только для маленьких n, и никакое ускорение машины этого не меняет: машина в тысячу раз быстрее за то же время справится с n всего на 10 больше.',
      'At n = 20 the lane n² is shorter than the lane 100 · n: it has 400 steps, while the lane 100 · n has 2000. The factor 100 outweighs while n is less than 100. At n = 100 they are equal, and at n = 1000 the quadratic lane is already ten times longer. This always happens: a **constant factor** matters for small n, but as n grows the growth rate outweighs it. That is why, of two algorithms with different growth rates, the one with the smaller rate wins on large data, however large its factor.\n\nThe lane 2ⁿ behaves differently. At n = 20 it runs a million steps in a millisecond, at n = 40 about a trillion steps in some 18 minutes, and at n = 60 it has 1.15 · 10¹⁸ steps, which a machine making a billion steps a second needs more than 36 years for. Every new element of the input doubles the work, and such growth is called **exponential**. An algorithm with exponential growth is only good for very small n, and no speed-up of the machine changes this: a machine a thousand times faster handles, in the same time, an n just 10 larger.')),
    ...more(
      text('formal',
        'Для тех, кто хочет знать строгое определение, приведём его. Говорят, что функция g(n) есть O(f(n)), если существуют положительное число c и номер n₀, такие что g(n) ≤ c · f(n) для всех n ≥ n₀. Число c поглощает постоянный множитель, а n₀ разрешает не смотреть на малые n, где множитель и мелкие слагаемые ещё перевешивают. Например, 3n² + 5n + 7 ≤ 4n² при всех n ≥ 7, поэтому c = 4 и n₀ = 7 подходят, и 3n² + 5n + 7 есть O(n²). Запись O говорит только «не быстрее», поэтому формально n тоже есть O(n²); на практике называют самую точную оценку.',
        'Here is the strict definition for those who want it. A function g(n) is said to be O(f(n)) if there are a positive number c and a threshold n₀ such that g(n) ≤ c · f(n) for all n ≥ n₀. The number c absorbs the constant factor, and n₀ lets you ignore small n, where the factor and small terms still outweigh. For example, 3n² + 5n + 7 ≤ 4n² for all n ≥ 7, so c = 4 and n₀ = 7 will do, and 3n² + 5n + 7 is O(n²). The O notation only says “no faster”, so formally n is also O(n²); in practice the tightest estimate is named.'),
    ),
    text('match-intro',
      'Теперь определите порядок роста по коду. Ниже шесть функций; сопоставьте каждую с порядком роста, а потом проверьте ответы замером в редакторе под заданием.',
      'Now find the growth rate from the code. Below are six functions; match each with its growth rate, then check your answers by measuring them in the editor under the task.',
      'practice'),
    { id: 'six-match', kind: 'quiz', step: 'practice', items: [SIX_MATCH.id] },
    measured('six-measure', SIX_MEASURE, SIX_PROPS, 'practice'),
    quiz('exit', L2_QUIZ.slice(1).map((q) => q.id)),
  ],
};
