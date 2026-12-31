// Lessons 5.1 «Делимость и деление с остатком» and 5.2 «НОД и алгоритм
// Евклида». Words of later lessons (Bézout, the sieve, congruences of module
// 6) are not used before their lessons: the concept-order test forbids them.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, NTS } from './kit';
import * as G from './problems/gen';
import { EUCLID_STEP, UNIQUE } from './proofs';

export const REMAINDERS: Lesson = {
  id: 'csmath.remainders',
  block: 'csmath',
  title: bi('Делимость и деление с остатком', 'Divisibility and division with remainder'),
  summary: bi(
    'Вы режете ленту мерками и видите, что от деления всегда остаётся кусок короче мерки, причём ровно один. Затем вы разбираете теорему о делении с остатком, делите отрицательные числа так же, как это делает Python, и доказываете, что частное и остаток единственны.',
    'You cut a ribbon with a measure and see that division always leaves a piece shorter than the measure, and exactly one such piece. Then you study the division theorem, divide negative numbers the way Python does, and prove that the quotient and the remainder are unique.',
  ),
  introduces: ['csmath.division-theorem'],
  uses: ['csmath.divisibility', 'csmath.division-remainder', 'csmath.well-ordering', 'csmath.python-calc', 'csmath.direct-proof'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Весь модуль держится на рабочей задаче из двух частей. Первая: в системе работают два фоновых процесса, один просыпается каждые 84 секунды, другой каждые 126, и оба впервые проснулись в момент запуска. Через сколько секунд они снова проснутся одновременно? Вторая: у вас есть только две мерные кружки на 21 и 15 литров, без делений, и кран. Можно ли отмерить ровно 3 литра? Эту вторую задачу авторы учебника MCS взяли из фильма «Крепкий орешек 3», где героям нужно было отмерить 4 галлона кувшинами на 3 и 5 галлонов. К концу модуля вы решите обе части и объясните, почему одно и то же число отвечает на оба вопроса.\n\nНачнём с самого простого действия с целыми числами — деления с остатком. В модуле 0 оно уже встречалось для положительных чисел. Теперь нам понадобится точная формулировка, которая работает для любых целых, в том числе отрицательных, потому что на ней держится всё остальное в модуле.',
      'The whole module rests on a two-part working problem. Part one: two background processes run in a system, one wakes up every 84 seconds and the other every 126, and both first woke up at start time. After how many seconds will they wake up together again? Part two: you have only two measuring jugs of 21 and 15 litres, with no marks, and a tap. Can you measure exactly 3 litres? The authors of the MCS textbook took this second problem from the film Die Hard 3, where the heroes had to measure 4 gallons with jugs of 3 and 5 gallons. By the end of the module you will solve both parts and explain why the same number answers both questions.\n\nLet us start with the simplest operation on integers: division with remainder. It already came up in module 0 for positive numbers. Now we need an exact statement that works for all integers, negative ones included, because everything else in the module rests on it.',
      'hook',
    ),
    model(
      'ribbon',
      'csmath.m05.ribbon',
      bi(
        'Ручки «Длина ленты» и «Длина мерки» задают делимое и делитель. Кнопки шагов над рисунком отрезают мерки по одной. Переключатель «Лента в долг» делает длину ленты отрицательной: тогда мерки кладутся поверх долга, пока не покроют его. Режим поломки делает мерку нулевой. Когда вы включите долг при ленте 47 и мерке 6, модель спросит, каким будет остаток.',
        'The Ribbon length and Measure length knobs set the dividend and the divisor. The step buttons above the drawing cut off the measures one at a time. The Ribbon in debt switch makes the length negative: then the measures are laid over the debt until they cover it. The break mode makes the measure zero long. When you turn on the debt with ribbon 47 and measure 6, the model asks what the remainder will be.',
      ),
    ),
    text(
      'what',
      'Модель показала три вещи. Сколько бы ни была длинна лента, мерки рано или поздно кончаются, и остаётся кусок короче мерки. Если лента в долг, мерки закрывают долг с небольшим запасом, и этот запас тоже короче мерки. А мерка нулевой длины не укорачивает ленту никогда. Это и утверждает **[[csmath.division-theorem|теорема о делении с остатком]]**: для любых целых a и b > 0 существуют единственные целые q и r, такие что a = b·q + r и 0 ≤ r < b. Число q называют неполным частным, r — остатком.\n\nСуществование доказывается через [[csmath.well-ordering|принцип наименьшего элемента]] из модуля 4: среди неотрицательных чисел вида a − b·k есть наименьшее, оно и есть r, и оно меньше b, иначе можно было бы вычесть ещё одну мерку. Единственность вы докажете сами в конце урока. Отрицательное a ничего не меняет: остаток по-прежнему от 0 до b − 1, а частное становится отрицательным. Python устроен так же: `-47 // 6` даёт −8, `-47 % 6` даёт 1, и всегда `a == b * (a // b) + a % b`.',
      'The model showed three things. However long the ribbon, the measures run out sooner or later, and a piece shorter than the measure is left. If the ribbon is in debt, the measures close the debt with a little to spare, and that spare part is also shorter than the measure. And a measure of zero length never shortens the ribbon. This is what the **[[csmath.division-theorem|division theorem]]** states: for any integers a and b > 0 there are unique integers q and r such that a = b·q + r and 0 ≤ r < b. The number q is called the quotient, and r the remainder.\n\nExistence is proved with the [[csmath.well-ordering|well-ordering principle]] from module 4: among the non-negative numbers of the form a − b·k there is a least one, that is r, and it is less than b, or else one more measure could be subtracted. You will prove uniqueness yourself at the end of the lesson. A negative a changes nothing: the remainder is still from 0 to b − 1, and the quotient becomes negative. Python works the same way: `-47 // 6` gives −8, `-47 % 6` gives 1, and always `a == b * (a // b) + a % b`.',
    ),
    text(
      'example',
      'Разберём два примера. Первый: a = 126, b = 84. Мерка помещается один раз, и остаётся 42: 126 = 84·1 + 42, остаток 42 меньше 84. Второй: a = −23, b = 5. Пять мерок закрывают 25 сантиметров долга, запас 2 сантиметра, поэтому −23 = 5·(−5) + 2. Частное −4 не подходит: −23 = 5·(−4) − 3, и остаток −3 отрицательный. Так делят некоторые языки, например C и Java, где `-23 % 5` равно −3, поэтому код, который берёт остаток отрицательного числа, при переносе между языками ведёт себя по-разному.\n\nОстаток 0 означает [[csmath.divisibility|делимость]]: b делит a тогда и только тогда, когда a = b·q для целого q. Поэтому вопрос «делится ли» сводится к вопросу «равен ли остаток нулю».',
      'Let us study two examples. The first: a = 126, b = 84. The measure fits once, and 42 is left: 126 = 84·1 + 42, and the remainder 42 is less than 84. The second: a = −23, b = 5. Five measures close 25 centimetres of debt with 2 centimetres to spare, so −23 = 5·(−5) + 2. The quotient −4 does not fit: −23 = 5·(−4) − 3, and the remainder −3 is negative. Some languages divide that way, for example C and Java, where `-23 % 5` is −3, so code that takes the remainder of a negative number behaves differently when moved between languages.\n\nRemainder 0 means [[csmath.divisibility|divisibility]]: b divides a if and only if a = b·q for an integer q. So the question “does it divide” comes down to the question “is the remainder zero”.',
    ),
    check('tries', [
      math('csmath.remainders.s0', bi('Найдите остаток от деления 100 на 7.', 'Find the remainder of 100 divided by 7.'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'q', answer: '14', why: bi('14 — неполное частное: 7·14 = 98. Остаток — то, что осталось: 100 − 98 = 2.', '14 is the quotient: 7·14 = 98. The remainder is what is left: 100 − 98 = 2.') }] }, { concepts: ['csmath.division-theorem'] }),
      mcq(
        'csmath.remainders.s1',
        bi('Какое из равенств — запись деления −17 на 4 по теореме о делении с остатком?', 'Which equation is the division of −17 by 4 according to the division theorem?'),
        options(
          bi('−17 = 4·(−5) + 3', '−17 = 4·(−5) + 3'),
          [bi('−17 = 4·(−4) − 1', '−17 = 4·(−4) − 1'), bi('Остаток должен быть от 0 до 3, а −1 отрицательный.', 'The remainder must be from 0 to 3, and −1 is negative.')],
          [bi('−17 = 4·(−3) − 5', '−17 = 4·(−3) − 5'), bi('Остаток −5 отрицательный и по модулю больше делителя.', 'The remainder −5 is negative and larger in size than the divisor.')],
        ),
        { concepts: ['csmath.division-theorem'] },
      ),
    ]),
    task({ id: 'div-neg', title: bi('Частное и остаток отрицательного числа', 'The quotient and remainder of a negative number'), prompt: bi('Разделите {a} на {b} с остатком по теореме. Запишите пару (q, r) через запятую.', 'Divide {a} by {b} with remainder according to the theorem. Write the pair (q, r) separated by a comma.'), gen: G.divNeg }),
    check('tries-2', [
      math('csmath.remainders.s3', bi('Число n при делении на 6 даёт остаток 5. Какой остаток даёт при делении на 6 число 4n?', 'A number n leaves remainder 5 when divided by 6. What remainder does 4n leave when divided by 6?'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'times', answer: '20', why: bi('20 больше 6, это ещё не остаток. n = 6q + 5, поэтому 4n = 6·(4q + 3) + 2.', '20 is greater than 6; it is not a remainder yet. n = 6q + 5, so 4n = 6·(4q + 3) + 2.') }] }, { concepts: ['csmath.division-theorem'] }),
      math('csmath.remainders.s4', bi('Сколько целых чисел от 1 до 1000 делятся на 7?', 'How many integers from 1 to 1000 are divisible by 7?'), { type: 'number', value: '142', exact: true, mistakes: [{ id: 'round', answer: '143', why: bi('1000 = 7·142 + 6, поэтому последнее кратное 7 в этом промежутке — 994 = 7·142; 7·143 = 1001 уже больше 1000.', '1000 = 7·142 + 6, so the last multiple of 7 in this range is 994 = 7·142; 7·143 = 1001 is already greater than 1000.') }] }, { concepts: ['csmath.division-theorem'] }),
    ]),
    proof('prove-unique', UNIQUE.blocks, bi('Частное и остаток единственны', 'The quotient and the remainder are unique'), bi('Соберите из блоков доказательство того, что если a = b·q + r = b·q′ + r′ и оба остатка от 0 до b − 1, то q = q′ и r = r′. Одна строка лишняя.', 'Assemble from blocks the proof that if a = b·q + r = b·q′ + r′ and both remainders are from 0 to b − 1, then q = q′ and r = r′. One line is extra.')),
    quiz('exit', [
      mcq(
        'csmath.remainders.exit',
        bi('Зачем теореме о делении с остатком условие 0 ≤ r < b?', 'Why does the division theorem need the condition 0 ≤ r < b?'),
        options(
          [bi('Без него частное и остаток не единственны', 'Without it q and r are not unique'), bi('Без этого условия a = b·q + r выполняется для любого q при подходящем r, и пара (q, r) не определена однозначно.', 'Without this condition a = b·q + r holds for any q with a suitable r, and the pair (q, r) is not determined uniquely.')],
          [bi('Без него деление на отрицательное b невозможно', 'Without it division by a negative b is impossible'), bi('Теорема вообще говорит только о b > 0; условие на r нужно не для этого.', 'The theorem speaks only about b > 0 anyway; the condition on r is not for that.')],
          [bi('Без него не будет работать Python', 'Without it Python would not work'), bi('Python лишь следует этому соглашению; C и Java выбирают другое, и это не мешает им работать.', 'Python only follows this convention; C and Java choose another, and that does not stop them from working.')],
        ),
        { concepts: ['csmath.division-theorem'], explain: bi('В следующем уроке деление с остатком повторяется много раз подряд и находит самое большое число, на которое делятся оба данных числа.', 'In the next lesson division with remainder is repeated many times in a row and finds the largest number that both given numbers are divisible by.') },
      ),
    ]),
  ],
};

export const EUCLID: Lesson = {
  id: 'csmath.euclid',
  block: 'csmath',
  title: bi('НОД и алгоритм Евклида', 'The gcd and the Euclidean algorithm'),
  summary: bi(
    'Вы режете прямоугольник на квадраты и видите, что последний квадрат даёт наибольший общий делитель сторон. Затем вы доказываете, почему шаг деления не меняет НОД, считаете шаги алгоритма Евклида, находите самые неудобные для него числа и узнаёте, как алгоритм описан в «Началах».',
    'You cut a rectangle into squares and see that the last square gives the greatest common divisor of the sides. Then you prove why a division step does not change the gcd, count the steps of the Euclidean algorithm, find the numbers it likes least and learn how the algorithm is described in the Elements.',
  ),
  introduces: ['csmath.gcd', 'csmath.euclid-algorithm', 'csmath.lcm'],
  uses: ['csmath.division-theorem', 'csmath.divisibility', 'csmath.termination-variant', 'csmath.loop-invariant', 'csmath.recursive-definition', 'csmath.logarithm'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, NTS.elementsVII1, NTS.mactutorEuclid, NTS.mactutorLame, NTS.dupre, S.pythonMath),
  sections: [
    text(
      'hook',
      'Вернёмся к процессам из рабочей задачи: 84 и 126 секунд. Они проснутся вместе в момент, который делится и на 84, и на 126. Самое маленькое такое число можно искать перебором кратных 126, но для чисел из сотни цифр, с которыми работает криптография в модуле 7, перебор не годится. Короткий путь идёт через другое число: самое большое, на которое делятся оба. Его ищут алгоритмом, которому больше двух тысяч лет. Модель ниже показывает его как нарезку прямоугольника на квадраты.',
      'Let us return to the processes of the working problem: 84 and 126 seconds. They wake up together at a moment divisible by both 84 and 126. The smallest such number can be found by going through the multiples of 126, but for numbers of a hundred digits, which the cryptography of module 7 works with, going through them is hopeless. The short way goes through another number: the largest one that divides both. It is found by an algorithm more than two thousand years old. The model below shows it as cutting a rectangle into squares.',
      'hook',
    ),
    model(
      'squares',
      'csmath.m05.squares',
      bi(
        'Ручки «Сторона a» и «Сторона b» задают прямоугольник. Кнопки шагов над рисунком отрезают за шаг все одинаковые квадраты, какие помещаются. Кнопки действий ставят готовые пары: соседние числа Фибоначчи 89 и 55 и круглые 80 и 50. Режим поломки отрезает по одному квадрату за шаг. Перед парой 89 и 55 модель спросит, сколько шагов понадобится.',
        'The Side a and Side b knobs set the rectangle. The step buttons above the drawing cut off, in one step, all the equal squares that fit. The action buttons set ready pairs: the neighbouring Fibonacci numbers 89 and 55 and the round numbers 80 and 50. The break mode cuts one square per step. Before the pair 89 and 55 the model asks how many steps it will take.',
      ),
    ),
    text(
      'what',
      'Квадрат со стороной d замостит прямоугольник a × b без остатка тогда и только тогда, когда d делит и a, и b. Самый большой такой квадрат имеет сторону **[[csmath.gcd|наибольший общий делитель]]** НОД(a, b), по-английски gcd. Модель находит его так: отрезает от прямоугольника квадраты b × b, сколько поместится, и остаётся полоса b × r, где r — остаток от деления a на b. Затем то же повторяется с полосой. Это и есть **[[csmath.euclid-algorithm|алгоритм Евклида]]**: пара (a, b) заменяется на (b, a mod b), пока второе число не станет нулём, и тогда первое число — ответ. Запись a mod b означает остаток от деления a на b, в Python это `a % b`.\n\nПочему ответ верный, видно из одного шага. Если a = b·q + r, то каждое число, которое делит a и b, делит и r = a − b·q, а каждое, которое делит b и r, делит и a = b·q + r. Значит, у пар (a, b) и (b, r) одни и те же общие делители, и наибольший у них общий. Это [[csmath.loop-invariant|инвариант цикла]]: НОД текущей пары равен НОД исходной. Остановку гарантирует [[csmath.termination-variant|убывающая величина]]: второе число пары каждый раз становится меньше, пока не дойдёт до нуля, а НОД(g, 0) = g.',
      'A square of side d tiles an a × b rectangle exactly if and only if d divides both a and b. The largest such square has side the **[[csmath.gcd|greatest common divisor]]** gcd(a, b). The model finds it like this: it cuts b × b squares off the rectangle, as many as fit, and a b × r strip is left, where r is the remainder of a divided by b. Then the same is repeated with the strip. This is the **[[csmath.euclid-algorithm|Euclidean algorithm]]**: the pair (a, b) is replaced with (b, a mod b) until the second number becomes zero, and then the first number is the answer. The notation a mod b means the remainder of a divided by b; in Python it is `a % b`.\n\nWhy the answer is right is seen from one step. If a = b·q + r, then every number dividing a and b divides r = a − b·q as well, and every number dividing b and r divides a = b·q + r. So the pairs (a, b) and (b, r) have the same common divisors, and the largest of them is shared. This is a [[csmath.loop-invariant|loop invariant]]: the gcd of the current pair equals the gcd of the original one. Stopping is guaranteed by a [[csmath.termination-variant|termination measure]]: the second number of the pair gets smaller every time until it reaches zero, and gcd(g, 0) = g.',
    ),
    text(
      'example',
      'Найдём НОД(126, 84):\n\n126 = 84·1 + 42,\n84 = 42·2 + 0.\n\nВторое число стало нулём, ответ 42. Процессы из рабочей задачи просыпаются вместе через **[[csmath.lcm|наименьшее общее кратное]]** НОК(84, 126). Его дают формула НОД·НОК = a·b и уже найденный НОД: НОК = 84·126 / 42 = 252 секунды. Формула верна потому, что a·b / НОД(a, b) = a·(b / НОД) делится на a и, симметрично, на b, а меньшего общего кратного нет; доказательство через разложение на простые будет в уроке 5.4.\n\nДругой пример — НОД(1071, 462): 1071 = 462·2 + 147, 462 = 147·3 + 21, 147 = 21·7 + 0, ответ 21. Три деления вместо перебора сотен делителей.',
      'Let us find gcd(126, 84):\n\n126 = 84·1 + 42,\n84 = 42·2 + 0.\n\nThe second number has become zero, and the answer is 42. The processes of the working problem wake up together after the **[[csmath.lcm|least common multiple]]** lcm(84, 126). The formula gcd·lcm = a·b and the gcd already found give it: lcm = 84·126 / 42 = 252 seconds. The formula holds because a·b / gcd(a, b) = a·(b / gcd) is divisible by a and, by symmetry, by b, and there is no smaller common multiple; the proof through prime factorization comes in lesson 5.4.\n\nAnother example is gcd(1071, 462): 1071 = 462·2 + 147, 462 = 147·3 + 21, 147 = 21·7 + 0, and the answer is 21. Three divisions instead of going through hundreds of divisors.',
    ),
    task({ id: 'gcd-pair', title: bi('НОД двух чисел', 'The gcd of two numbers'), prompt: bi('Найдите НОД({a}, {b}) алгоритмом Евклида.', 'Find gcd({a}, {b}) with the Euclidean algorithm.'), gen: G.gcdPair }),
    task({ id: 'lcm-pair', title: bi('НОК двух чисел', 'The lcm of two numbers'), prompt: bi('Найдите НОК({a}, {b}).', 'Find lcm({a}, {b}).'), gen: G.lcmPair }),
    text(
      'steps',
      'Сколько делений делает алгоритм? Модель подсказала: больше всего шагов у соседних чисел Фибоначчи, у которых каждое частное равно 1 и остатки убывают медленнее всего. Эти числа вы видели в модуле 4, где их задавало [[csmath.recursive-definition|рекурсивное определение]] Fₙ = Fₙ₋₁ + Fₙ₋₂. Габриэль Ламе в октябре 1844 года доказал, что число делений не больше пятикратного числа цифр меньшего из двух чисел, и худший случай — как раз соседние числа Фибоначчи. Числа Фибоначчи растут как степень числа около 1,618, поэтому число шагов растёт как [[csmath.logarithm|логарифм]] чисел: для чисел из ста цифр это сотни делений, а не 10¹⁰⁰ проверок.',
      'How many divisions does the algorithm make? The model gave a hint: neighbouring Fibonacci numbers take the most steps, because every quotient is 1 and the remainders shrink as slowly as possible. You saw these numbers in module 4, where the [[csmath.recursive-definition|recursive definition]] Fₙ = Fₙ₋₁ + Fₙ₋₂ set them. In October 1844 Gabriel Lamé proved that the number of divisions is at most five times the number of digits of the smaller of the two numbers, and the worst case is exactly neighbouring Fibonacci numbers. Fibonacci numbers grow like a power of a number close to 1.618, so the number of steps grows like the [[csmath.logarithm|logarithm]] of the numbers: for hundred-digit numbers it is hundreds of divisions, not 10¹⁰⁰ checks.',
    ),
    task({ id: 'euclid-count', title: bi('Число делений', 'The number of divisions'), prompt: bi('Сколько делений с остатком сделает алгоритм Евклида на паре ({a}, {b}), считая последнее, с остатком 0?', 'How many divisions with remainder does the Euclidean algorithm make on the pair ({a}, {b}), counting the last one, with remainder 0?'), gen: G.euclidCount }),
    ...history(
      'history',
      bi('Откуда алгоритм', 'Where the algorithm comes from'),
      bi('Алгоритм описан в VII книге «Начал» Евклида, который жил в Александрии при Птолемее I; там он вычитает меньшее число из большего.', 'The algorithm is described in Book VII of the Elements by Euclid, who lived in Alexandria under Ptolemy I; there it subtracts the smaller number from the larger one.'),
      bi(
        'Алгоритм описан в VII книге «Начал» Евклида. О жизни Евклида известно мало: по сообщению Прокла, он жил в Александрии во времена первого Птолемея. Предложение VII.1 описывает процедуру: из большего числа постоянно вычитают меньшее, и если остаток ни разу не измерит предыдущее число, пока не останется единица, то исходные числа не имеют общей меры, кроме единицы. Предложение VII.2 ставит задачу «найти наибольшую общую меру двух данных чисел» и решает её тем же вычитанием. Деление с остатком — это много вычитаний за раз, поэтому медленный вариант модели и есть алгоритм в изложении Евклида.',
        'The algorithm is described in Book VII of Euclid’s Elements. Little is known about Euclid’s life: according to Proclus, he lived in Alexandria in the time of the first Ptolemy. Proposition VII.1 describes the procedure: the less number is continually subtracted from the greater, and if the number left never measures the one before it until a unit is left, the original numbers have no common measure except the unit. Proposition VII.2 poses the problem “to find the greatest common measure of two given numbers” and solves it by the same subtraction. Division with remainder is many subtractions at once, so the slow version of the model is the algorithm as Euclid put it.',
      ),
    ),
    proof('prove-step', EUCLID_STEP.blocks, bi('Шаг алгоритма не меняет общих делителей', 'A step of the algorithm keeps the common divisors'), bi('Соберите из блоков доказательство того, что при a = b·q + r общие делители пар (a, b) и (b, r) совпадают. Одна строка лишняя.', 'Assemble from blocks the proof that for a = b·q + r the pairs (a, b) and (b, r) have the same common divisors. One line is extra.')),
    ...only(
      ['experienced'],
      text(
        'python',
        'В Python есть `math.gcd` с версии 3.5 и `math.lcm` с версии 3.9; с версии 3.9 `math.gcd` принимает любое число аргументов. В лабораторной модуля эти функции запрещены: вы напишете их сами и проверите на случайных парах.',
        'Python has `math.gcd` since version 3.5 and `math.lcm` since version 3.9; since version 3.9 `math.gcd` takes any number of arguments. The lab of the module forbids these functions: you will write them yourself and check them on random pairs.',
      ),
    ),
    quiz('exit', [
      math('csmath.euclid.exit', bi('Процессы просыпаются каждые 84 и каждые 126 секунд и впервые проснулись вместе в момент 0. Через сколько секунд они снова проснутся одновременно?', 'Processes wake up every 84 and every 126 seconds and first woke up together at time 0. After how many seconds will they wake up together again?'), { type: 'number', value: '252', exact: true, mistakes: [{ id: 'gcd', answer: '42', why: bi('42 — наибольший общий делитель периодов. Совпадение наступает в момент, кратный обоим периодам, то есть через НОК = 84·126 / 42.', '42 is the greatest common divisor of the periods. They coincide at a moment that is a multiple of both periods, that is, after lcm = 84·126 / 42.') }, { id: 'product', answer: '10584', why: bi('84·126 делится на оба периода, но совпадение наступит раньше: у периодов есть общий делитель 42.', '84·126 is divisible by both periods, but they coincide sooner: the periods share the divisor 42.') }] }, { concepts: ['csmath.lcm', 'csmath.gcd'], explain: bi('Первая часть рабочей задачи решена. Вторая, про кружки, ждёт следующего урока: там НОД окажется самым маленьким объёмом, который можно отмерить.', 'The first part of the working problem is solved. The second, about the jugs, waits for the next lesson: there the gcd turns out to be the smallest amount that can be measured.') }),
    ]),
  ],
};
