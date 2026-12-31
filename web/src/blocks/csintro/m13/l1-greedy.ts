// Lesson 13.1 «Перебор и жадность» (csintro.greedy): the courier's twelve
// addresses and the dispatcher's idea to try every route, brute force as a
// strategy that is always right and often too slow, the greedy strategy that
// takes the best-looking step and never looks back, change-making with the
// coins 1, 2, 5, 10 (greedy is right) and 1, 3, 4 (greedy is wrong for 6),
// the Huffman code of module 3 as a greedy algorithm that is right, and two
// tasks: greedy change and the fewest coins by brute force.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, quiz, text } from '../shared';
import { S } from '../sources';
import { uses } from '../m09/uses';
import { BRUTE_COINS, GREEDY, LARGEST_FIT } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m13.q1-greedy', bi('Какой выбор делает жадный алгоритм на каждом шаге?', 'What choice does a greedy algorithm make at each step?'),
    options(
      [bi('Тот, что выглядит лучшим сейчас, и больше к нему не возвращается', 'The one that looks best right now, and it never comes back to it'), bi('Жадный алгоритм не пересматривает сделанных шагов, поэтому он быстрый, но может ошибиться.', 'A greedy algorithm does not reconsider the steps it made, so it is fast but may go wrong.')],
      [bi('Перебирает все варианты и берёт лучший', 'It tries every option and takes the best'), bi('Так поступает перебор, а не жадный алгоритм.', 'That is what brute force does, not a greedy algorithm.')],
      [bi('Выбирает случайный вариант', 'It picks a random option'), bi('Жадный выбор не случаен: алгоритм берёт вариант, лучший по простому правилу.', 'The greedy choice is not random: the algorithm takes the option that is best by a simple rule.')],
    ), { concepts: ['csintro.greedy'] }),
  mcq('csintro.m13.q1-coins', bi('В кассе есть монеты 1, 5 и 6. Сколько монет возьмёт жадный алгоритм для суммы 10 и сколько нужно на самом деле?', 'The till has coins of 1, 5 and 6. How many coins will the greedy algorithm take for the amount 10, and how many are really needed?'),
    options(
      [bi('Жадный алгоритм возьмёт 5 монет (6 + 1 + 1 + 1 + 1), а хватит двух (5 + 5)', 'The greedy algorithm takes 5 coins (6 + 1 + 1 + 1 + 1), while two are enough (5 + 5)'), bi('Взяв 6, алгоритм оставил остаток 4, который набирается только единицами.', 'Having taken 6, the algorithm left a remainder of 4, which can be made up only with ones.')],
      [bi('И жадному алгоритму, и наилучшему размену нужно по две монеты', 'Both the greedy algorithm and the best change need two coins'), bi('Жадный алгоритм первой берёт самую крупную монету, 6, а не 5.', 'The greedy algorithm first takes the largest coin, 6, not 5.')],
      [bi('Жадный алгоритм возьмёт 2 монеты, а нужно 5', 'The greedy algorithm takes 2 coins, while 5 are needed'), bi('Жадный алгоритм не может взять меньше монет, чем наилучший размен.', 'The greedy algorithm cannot take fewer coins than the best change.')],
    ), { concepts: ['csintro.greedy'] }),
  mcq('csintro.m13.q1-brute', bi('Чем плох перебор всех вариантов?', 'What is wrong with trying every option?'),
    options(
      [bi('Вариантов бывает так много, что перебор не закончится за разумное время', 'There may be so many options that the search will not finish in reasonable time'), bi('Ответ перебора всегда верен, но число вариантов часто растёт экспоненциально.', 'The answer of brute force is always right, but the number of options often grows exponentially.')],
      [bi('Он иногда находит не лучший вариант', 'It sometimes finds a worse option'), bi('Перебор смотрит все варианты, поэтому лучший он не пропустит.', 'Brute force looks at every option, so it will not miss the best one.')],
      [bi('Его нельзя запрограммировать', 'It cannot be programmed'), bi('Перебор как раз программируется проще всего, например рекурсией.', 'Brute force is in fact the easiest to program, for example with recursion.')],
    ), { concepts: ['csintro.brute-force'] }),
];

export const L1: Lesson = {
  id: 'csintro.greedy',
  block: 'csintro',
  title: bi('Перебор и жадность', 'Brute force and greed'),
  summary: bi(
    'Курьер склада «Северная пристань» объезжает 12 адресов, и диспетчер предлагает перебрать все маршруты. Урок вводит две простейшие стратегии решения задач: полный перебор, который всегда находит лучший ответ, но может работать вечно, и жадный алгоритм, который быстро делает шаг, выглядящий лучшим, и никогда его не пересматривает. На модели «Размен» вы увидите, когда жадность верна, а когда ошибается.',
    'A courier of the North Pier warehouse visits 12 addresses, and the dispatcher proposes to try every route. The lesson introduces the two simplest strategies for solving problems: brute force, which always finds the best answer but may run forever, and the greedy algorithm, which quickly takes the step that looks best and never reconsiders it. On the model “Change” you will see when greed is right and when it goes wrong.'),
  introduces: ['csintro.brute-force', 'csintro.greedy'],
  uses: uses('algorithm', 'recursion', 'big-o', 'exponential-growth', 'huffman-code', 'list', 'for-loop', 'function'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [S.sedgewick], en: [S.sedgewick] },
  sections: [
    text('hook',
      'Кассир выдаёт сдачу и хочет обойтись наименьшим числом монет. Простое правило подсказывает каждый раз брать самую крупную монету, которая помещается в остаток. Алгоритм, который на каждом шаге берёт то, что выглядит лучшим сейчас, и никогда не пересматривает выбор, называют **жадным алгоритмом**. Наберите сумму в модели сами, затем пройдите это правило по шагам и сравните число монет. Потом выберите сломанный набор монет 1, 3 и 4 и сумму 6.',
      'A cashier gives change and wants to use the fewest coins. A simple rule says to take, each time, the largest coin that fits into the remainder. An algorithm that at each step takes what looks best right now and never reconsiders its choice is called a **greedy algorithm**. Make up the amount in the model yourself, then go through this rule step by step and compare the numbers of coins. Then choose the broken coin set 1, 3 and 4 and the amount 6.',
      'hook'),
    { id: 'change', kind: 'widget', step: 'try', widget: 'csintro.change', props: {} },
    howto('change-howto',
      'Кнопки с монетами кладут монету в вашу руку, а кнопка «Шаг жадного алгоритма» показывает, какую монету правило берёт следующей.',
      'The coin buttons put a coin into your hand, and the button “Greedy algorithm step” shows which coin the rule takes next.'),
    text('model-meaning',
      'С монетами 1, 2, 5 и 10 жадный алгоритм для любой суммы берёт наименьшее число монет. С монетами 1, 3 и 4 для суммы 6 он берёт 4, а потом вынужден добрать остаток 2 двумя единицами. В итоге выходит три монеты, хотя хватило бы двух: 3 + 3. Самая крупная монета выглядела лучшим выбором, но лишила алгоритм лучшего продолжения. Чтобы доказать, что жадный алгоритм верен, нужно отдельное рассуждение для этой задачи; для набора 1, 2, 5, 10 оно есть, а для произвольного набора монет жадность не годится.\n\nБывают и жадные алгоритмы, верные всегда. Код Хаффмана из модуля 3, который даёт частым символам короткие коды, а редким длинные, строится жадно: каждый раз дерево объединяет два самых редких символа, и Хаффман доказал, что так получается самый экономный префиксный код; его статья так и называлась: «Метод построения кодов с минимальной избыточностью». Жадность хороша, когда у задачи есть такое доказательство, а без него она остаётся быстрой догадкой.',
      'With the coins 1, 2, 5 and 10 the greedy algorithm takes the fewest coins for any amount. With the coins 1, 3 and 4 for the amount 6 it takes 4 and then has to make up the remainder 2 with two ones. That makes three coins, although two would do: 3 + 3. The largest coin looked like the best choice but cut the algorithm off from the better continuation. To prove that a greedy algorithm is right, one needs an argument for that particular problem; for the set 1, 2, 5, 10 there is one, while for an arbitrary set of coins greed will not do.\n\nThere are also greedy algorithms that are always right. The Huffman code of module 3, which gives short codes to frequent symbols and long ones to rare symbols, is built greedily: each time the tree merges the two rarest symbols, and Huffman proved that this gives the most economical prefix code; his paper was called just that, “A Method for the Construction of Minimum-Redundancy Codes”. Greed is good when the problem has such a proof, and without one it remains a fast guess.',
      'explain'),
    text('courier',
      'Курьер склада «Северная пристань» каждое утро объезжает 12 адресов и возвращается на склад. Диспетчер хочет самый короткий маршрут и предлагает простое решение: перебрать все маршруты и выбрать кратчайший. Сколько их? Начало у маршрута одно, склад, а 11 остальных адресов можно объехать в 11! порядках; каждый маршрут при этом посчитан дважды, в прямую и в обратную сторону. Выходит 11!/2 = 19 958 400, почти 20 миллионов маршрутов. Для 20 адресов маршрутов уже 19!/2, около 6·10¹⁶. Почему для одних задач есть быстрый алгоритм, а для других его никто не нашёл, и что делают на практике, отвечает этот модуль.',
      'Every morning a courier of the North Pier warehouse visits 12 addresses and returns to the warehouse. The dispatcher wants the shortest route and proposes a simple solution: try every route and pick the shortest. How many are there? A route has one start, the warehouse, and the other 11 addresses can be visited in 11! orders; each route is then counted twice, forwards and backwards. That makes 11!/2 = 19,958,400, almost 20 million routes. For 20 addresses there are already 19!/2 routes, about 6·10¹⁶. This module answers why some problems have a fast algorithm while for others nobody has found one, and what is done in practice.',
      'explain'),
    text('brute',
      'Диспетчер предлагает стратегию, которую называют **полным перебором**: перечислить все возможные решения задачи, оценить каждое и выбрать лучшее. Перебор надёжен, потому что лучший вариант он не пропустит, и его просто запрограммировать, часто рекурсией из модуля 7. Беда перебора в том, что вариантов слишком много. Число порядков растёт как факториал, число подмножеств растёт как 2ⁿ, и уже при нескольких десятках элементов перебор не закончится за время жизни Вселенной.\n\nПротивоположная стратегия — это жадный алгоритм, который вы видели на размене. Он строит решение по шагам и на каждом шаге берёт то, что выглядит лучшим сейчас, а сделанный выбор больше не пересматривает. Курьер, который всегда едет к ближайшему ещё не посещённому адресу, рассуждает жадно. Жадный алгоритм быстрый, но выбор, лучший сейчас, может испортить продолжение, и тогда ответ выходит хуже лучшего.',
      'The dispatcher proposes a strategy called **brute force**: list all possible solutions of a problem, evaluate each and pick the best. Brute force is reliable, because it will not miss the best option, and it is simple to program, often with the recursion of module 7. Its trouble is that there are far too many options. The number of orders grows like a factorial, the number of subsets like 2ⁿ, and with just a few dozen elements brute force will not finish within the lifetime of the Universe.\n\nThe opposite strategy is the greedy algorithm you saw on making change. It builds a solution in steps and at each step takes what looks best right now, and it never reconsiders a choice once made. A courier who always drives to the nearest address not yet visited reasons greedily. A greedy algorithm is fast, but a choice that is best now may spoil what follows, and then the answer comes out worse than the best.',
      'explain'),
    text('largest-intro',
      'Жадный размен начинается с одного вопроса: какая самая крупная монета ещё помещается в остаток. В первом редакторе функция почти готова, и в ней не хватает одного условия.',
      'Greedy change starts with one question: which is the largest coin that still fits into the remainder. In the first editor the function is almost ready, and one condition is missing in it.',
      'practice'),
    code('largest-fit', LARGEST_FIT, { step: 'practice' }),
    text('greedy-intro',
      'Теперь соберите жадный размен целиком. Монеты могут прийти в любом порядке, поэтому заготовка уже перебирает их от крупной к мелкой, и вам остаётся брать каждую монету, пока она помещается в остаток.',
      'Now put greedy change together. The coins may come in any order, so the starter already goes through them from the largest to the smallest, and you only have to take each coin while it fits into the remainder.',
      'practice'),
    code('greedy', GREEDY, { step: 'practice' }),
    text('brute-intro',
      'Теперь найдите наименьшее число монет перебором. Рекурсия здесь естественна: чтобы набрать сумму, нужно выбрать первую монету и наилучшим образом набрать остаток, а это та же задача, только меньше.',
      'Now find the fewest coins by brute force. Recursion is natural here: to make up an amount, one has to choose the first coin and make up the remainder in the best way, and that is the same problem, only smaller.',
      'practice'),
    code('brute-coins', BRUTE_COINS, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
