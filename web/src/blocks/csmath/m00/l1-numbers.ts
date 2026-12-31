// Lesson 0.1 «Какие бывают числа и зачем их столько» (csmath.numbers): the
// hook 0.1 + 0.2, the number line under a magnifier, the number sets through
// the problems each one solves, divisibility, division with remainder and
// primes in the school definition. Words of later lessons (powers, roots,
// functions, binary notation) are not used here: the concept-order test
// forbids them.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { math, mcq, model, only, options, quiz, task, text } from '../shared';
import { check } from './kit';

export const NUMBERS: Lesson = {
  id: 'csmath.numbers',
  block: 'csmath',
  title: bi('Какие бывают числа и зачем их столько', 'Which numbers there are and why there are so many'),
  summary: bi(
    'Натуральные, целые, рациональные и вещественные числа появляются одно за другим, потому что каждое следующее множество решает задачу, с которой не справляется предыдущее. В уроке вы рассматриваете числовую прямую под лупой, делите с остатком и находите простые числа.',
    'Natural numbers, integers, rationals and reals appear one after another, because each next set solves a problem the previous one cannot. In this lesson you look at the number line under a magnifier, divide with remainder and find primes.',
  ),
  introduces: ['csmath.number-sets', 'csmath.divisibility', 'csmath.division-remainder', 'csmath.prime'],
  uses: [],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.pythonFloat),
  sections: [
    text(
      'hook',
      'Попросите компьютер сложить 0,1 и 0,2, и он ответит 0,30000000000000004. Компьютер не сломан: он хранит числа иначе, чем мы пишем их на бумаге, и в уроке «Как компьютер хранит числа» вы увидите, где возникает эта лишняя четвёрка в семнадцатом знаке. Чтобы это понять, сначала нужно разобраться, какие бывают числа.\n\nВесь модуль держится на одной рабочей задаче. Сервис хранит фотографии пользователей, и каждый месяц их становится на 8\u00a0% больше. Сейчас занято 1,2\u00a0ТБ из 10\u00a0ТБ. Через сколько месяцев хранилище заполнится? Сегодня вы ответили бы перебором месяцев в таблице, а к концу модуля ответите одной строкой.\n\nНиже стоит отрезок числовой прямой под лупой, а на нём коричневая точка, число 3/7. Красная чёрточка отмечает ближайшую к нему дробь, а надпись над ней показывает, на сколько эта дробь промахивается. Сдвигайте ручку «Знаменатель дробей не больше N» вправо, пока промах не станет нулевым, а потом поставьте на прямую √2 и попробуйте добиться того же.',
      'Ask a computer to add 0.1 and 0.2, and it answers 0.30000000000000004. The computer is not broken: it stores numbers differently from the way we write them on paper, and in the lesson “How a computer stores numbers” you will see where the stray 4 in the seventeenth digit comes from. To understand that, you first need to sort out which numbers there are at all.\n\nThe whole module rests on one working problem. A service stores its users’ photos, and every month there are 8\u00a0% more of them. Right now 1.2\u00a0TB of 10\u00a0TB is used. In how many months will the storage be full? Today you would answer by going through the months in a table; by the end of the module you will answer with one line.\n\nBelow is a piece of the number line under a magnifier, with a brown point on it, the number 3/7. The red tick marks the fraction closest to it, and the label over the tick shows by how much that fraction misses. Move the Denominator of the fractions at most N knob to the right until the miss is zero, then put √2 on the line and try to do the same.',
      'hook',
    ),
    model(
      'zoom',
      'csmath.m00.zoom-line',
      bi(
        'Список «Какое число стоит на прямой» меняет коричневую точку, ручка «Знаменатель дробей не больше N» решает, какие дроби отмечены, а список «Увеличение лупы» показывает отрезок крупнее. Под моделью две задачи, и каждая отмечается галочкой, когда её условие выполнено.',
        'The Which number stands on the line list changes the brown point, the Denominator of the fractions at most N knob decides which fractions are marked, and the Magnification list shows the piece larger. Under the model are two tasks, and each is ticked once its condition holds.',
      ),
      undefined,
      { params: { target: 'frac' } },
    ),
    ...only(
      ['beginner', 'intermediate'],
      text(
        'sets',
        'Модель показала разницу между двумя числами. Для 3/7 дробь нашлась сразу, как только знаменатель дошёл до 7, а для √2 ближайшая дробь подбирается всё ближе, но не попадает. Так устроены все числа: каждое следующее их множество появилось, когда людям понадобилось действие, которое в предыдущем множестве выполнить было нельзя.\n\n[[csmath.number-sets|Натуральные числа]] 1, 2, 3, … считают предметы: три сервера, сто фотографий. Их можно складывать и умножать, но вычесть 5 из 3 нельзя, потому что такого натурального числа нет. **Целые числа** добавляют к ним ноль и отрицательные числа: …, −2, −1, 0, 1, 2, … Теперь вычитание возможно всегда, но с делением возникает та же трудность: 1 на 3 нацело не делится. **Рациональные числа** — это все дроби p/q с целыми p и q ≠ 0; среди них деление на любое ненулевое число возможно всегда. Наконец, **вещественные числа** заполняют всю прямую без дыр. В неё входят и числа вроде √2 и π, которые никакой дробью не записываются; их называют иррациональными.',
        'The model showed a difference between two numbers. For 3/7 a fraction turned up as soon as the denominator reached 7, while for √2 the closest fraction creeps ever closer but never lands. All numbers are arranged this way: each next set of them appeared when people needed something the previous set could not do.\n\n[[csmath.number-sets|Natural numbers]] 1, 2, 3, … count things: three servers, a hundred photos. You can add and multiply them, but you cannot take 5 from 3, because there is no such natural number. **Integers** add zero and the negatives: …, −2, −1, 0, 1, 2, … Now subtraction always works, but division has the same trouble: 1 is not divisible by 3. **Rational numbers** are all fractions p/q with integers p and q ≠ 0; among them you can always divide by any non-zero number. Finally, **real numbers** fill the whole line without holes. They include numbers like √2 and π, which no fraction can write; these are called irrational.',
      ),
    ),
    ...only(
      ['experienced'],
      text(
        'sets-short',
        'Модель показала, что 3/7 записывается дробью, а √2 нет. Коротко перечислим то, что понадобится дальше. [[csmath.number-sets|Множества чисел]] вложены друг в друга, $\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R}$; целые числа замкнуты относительно вычитания, рациональные числа замкнуты относительно деления на ненулевое число, вещественные заполняют прямую без дыр, и среди них есть иррациональные числа вроде √2 и π.',
        'The model showed that 3/7 is a fraction and √2 is not. Briefly, what you will need later: the [[csmath.number-sets|number sets]] are nested, $\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R}$; integers are closed under subtraction, rationals under division by a non-zero number, reals fill the line without holes, and among them are irrational numbers like √2 and π.',
      ),
    ),
    check('sets-check', [
      mcq(
        'csmath.numbers.smallest-set',
        bi('Температура за ночь опустилась на 7 градусов и стала −3. Какое наименьшее из четырёх множеств содержит число −3?', 'Overnight the temperature fell by 7 degrees and became −3. Which is the smallest of the four sets that contains −3?'),
        options(
          [bi('Целые числа', 'Integers'), bi('Верно: −3 не натуральное число, а целые числа уже содержат отрицательные, и это наименьшее из четырёх множеств, в котором −3 есть.', 'Right: −3 is not a natural number, the integers already contain the negatives, and they are the smallest of the four sets that contains −3.')],
          [bi('Натуральные числа', 'Natural numbers'), bi('Натуральные числа начинаются с 1 и отрицательных среди них нет.', 'Natural numbers start at 1 and contain no negatives.')],
          [bi('Рациональные числа', 'Rational numbers'), bi('Рациональные числа содержат −3, но это множество больше целых, а спрашивали наименьшее.', 'The rationals contain −3, but that set is larger than the integers, and the question asks for the smallest.')],
          [bi('Вещественные числа', 'Real numbers'), bi('Вещественные числа содержат −3, но это самое большое из четырёх множеств.', 'The reals contain −3, but that is the largest of the four sets.')],
        ),
        { concepts: ['csmath.number-sets'] },
      ),
    ]),
    text(
      'divide',
      'Целые числа делятся друг на друга не всегда, и это свойство само по себе полезно. Говорят, что целое a [[csmath.divisibility|делится на]] целое b, если a = b·k для некоторого целого k: 91 делится на 7, потому что 91 = 7·13. Когда одно число не делится на другое нацело, остаётся остаток. [[csmath.division-remainder|Деление с остатком]] записывают так: a = b·q + r, где q — неполное частное, а остаток r удовлетворяет условию 0 ≤ r < b. Например, 47 = 6·7 + 5: в 47 шесть помещается 7 раз, и остаётся 5. Чётными называют числа, которые делятся на 2, то есть дают при делении на 2 остаток 0.\n\nЧисло больше 1, у которого нет делителей, кроме 1 и самого себя, называется [[csmath.prime|простым]]: 2, 3, 5, 7, 11, 13, … Остальные числа больше 1 составные, их можно разложить на меньшие множители: 91 = 7·13. Почему остаток всегда находится и единственен и почему разложение на простые множители одно, докажет модуль 5, а здесь вы пользуетесь этими фактами так, как их знают со школы.\n\nВот разобранный пример. Делится ли 221 на какое-нибудь число, кроме 1 и самого себя? Пробуем делители по порядку: 221 нечётно, сумма цифр 5 не делится на 3, на 5 не оканчивается, 221 = 7·31 + 4, 221 = 11·20 + 1, а 221 = 13·17. Значит, 221 составное, и проверять делители дальше не нужно.',
      'Integers do not always divide one another, and this property is useful in itself. An integer a is said to be [[csmath.divisibility|divisible]] by an integer b if a = b·k for some integer k: 91 is divisible by 7 because 91 = 7·13. When the division is not exact, a remainder is left. [[csmath.division-remainder|Division with remainder]] is written as a = b·q + r, where q is the quotient and the remainder r satisfies 0 ≤ r < b. For example, 47 = 6·7 + 5: six fits into 47 seven times, and 5 is left. Even numbers are those divisible by 2, that is, with remainder 0.\n\nA number greater than 1 with no divisors other than 1 and itself is called [[csmath.prime|prime]]: 2, 3, 5, 7, 11, 13, … The other numbers greater than 1 are composite; they split into smaller factors: 91 = 7·13. Why the remainder always exists and is unique, and why the splitting into prime factors is unique, module 5 will prove; here you use these facts as they are known from school.\n\nHere is a worked example. Is 221 divisible by some number other than 1 and itself? Try the divisors in order: 221 is odd, its digit sum 5 is not divisible by 3, it does not end in 0 or 5, 221 = 7·31 + 4, 221 = 11·20 + 1, and 221 = 13·17. So 221 is composite, and there is no need to try further divisors.',
    ),
    check('why-step', [
      mcq(
        'csmath.numbers.why-stop',
        bi('В примере проверку остановили на 13. Почему этого достаточно, чтобы назвать 221 составным?', 'In the example the search stopped at 13. Why is that enough to call 221 composite?'),
        options(
          [bi('Потому что 221 делится на 13 нацело', 'Because 221 is divisible by 13 exactly'), bi('Нашёлся делитель, отличный от 1 и от самого числа, а для составного числа достаточно одного такого делителя.', 'A divisor other than 1 and the number itself was found, and one such divisor is enough for a composite number.')],
          [bi('Потому что 13 — простое число', 'Because 13 is prime'), bi('Простота самого делителя ничего не решает: составным 221 делает то, что 13 делит его нацело.', 'Whether the divisor is prime decides nothing: what makes 221 composite is that 13 divides it at all.')],
          [bi('Потому что делители больше 13 проверять запрещено', 'Because divisors above 13 must not be tried'), bi('Запрета нет: проверять дальше не нужно, потому что ответ уже получен.', 'There is no ban: there is no need to go on, because the answer is already found.')],
        ),
        { concepts: ['csmath.prime', 'csmath.divisibility'] },
      ),
    ]),
    task({
      id: 'remainder-47',
      title: bi('Остаток', 'The remainder'),
      prompt: bi('Найдите остаток от деления 83 на 9.', 'Find the remainder when 83 is divided by 9.'),
      spec: {
        type: 'number',
        value: '2',
        exact: true,
        mistakes: [{ id: 'quotient', answer: '9', why: bi('Число 9 здесь неполное частное: 83 = 9·9 + 2. Остаток равен тому, что осталось после вычитания, то есть 2.', '9 is the quotient: 83 = 9·9 + 2. The remainder is what is left, that is 2.') }],
        hints: [bi('Сколько раз 9 помещается в 83 целиком? Умножьте 9 на это число и вычтите произведение из 83.', 'How many whole times does 9 fit into 83? Multiply 9 by that number and subtract the product from 83.')],
      },
    }),
    task({
      id: 'negative-remainder',
      title: bi('Остаток у отрицательного числа', 'The remainder of a negative number'),
      prompt: bi('Запишите −17 в виде 5·q + r с остатком 0 ≤ r < 5. Чему равен r?', 'Write −17 as 5·q + r with remainder 0 ≤ r < 5. What is r?'),
      spec: {
        type: 'number',
        value: '3',
        exact: true,
        mistakes: [
          { id: 'minus-two', answer: '-2', why: bi('Остаток не может быть отрицательным: условие 0 ≤ r < 5. Возьмите q = −4: −17 = 5·(−4) + 3. Ответ −2 даёт оператор % в JavaScript, C и Java, потому что там частное округляется к нулю; в математике и в Python, где `-17 % 5` равно 3, частное округляется вниз, и остаток всегда лежит между 0 и делителем.', 'The remainder cannot be negative: the condition is 0 ≤ r < 5. Take q = −4: −17 = 5·(−4) + 3. The answer −2 is what the % operator gives in JavaScript, C and Java, because there the quotient is rounded towards zero; in mathematics and in Python, where `-17 % 5` is 3, the quotient is rounded down, and the remainder always lies between 0 and the divisor.') },
          { id: 'two', answer: '2', why: bi('Остаток 2 получается при делении 17 на 5, а для −17 он не подходит: 5·(−3) + 2 = −13.', 'That is the remainder for 17, not −17: 5·(−3) + 2 = −13.') },
        ],
        hints: [bi('Возьмите q таким, чтобы 5·q было чуть меньше −17.', 'Pick q so that 5·q is just below −17.')],
      },
    }),
    task({
      id: 'smallest-divisor',
      title: bi('Наименьший делитель', 'The smallest divisor'),
      prompt: bi('Найдите наименьший делитель числа 323, который больше 1.', 'Find the smallest divisor of 323 that is greater than 1.'),
      spec: {
        type: 'number',
        value: '17',
        exact: true,
        mistakes: [
          { id: 'itself', answer: '323', why: bi('323 делится на себя, но у него есть делитель меньше: 323 = 17·19.', '323 divides itself, but it has a smaller divisor: 323 = 17·19.') },
          { id: 'nineteen', answer: '19', why: bi('19 делит 323, но 17 меньше и тоже делит: 323 = 17·19.', '19 divides 323, but 17 is smaller and divides it too: 323 = 17·19.') },
        ],
        hints: [bi('Пробуйте 2, 3, 5, 7, 11, 13 и дальше по порядку.', 'Try 2, 3, 5, 7, 11, 13 and on in order.')],
      },
    }),
    quiz('exit', [
      mcq(
        'csmath.numbers.exit-irrational',
        bi('Что показала модель для √2, когда предел знаменателя N рос?', 'What did the model show for √2 as the denominator limit N grew?'),
        options(
          [bi('Ближайшая дробь подходила всё ближе, но ни при каком N не попала в точку', 'The closest fraction came ever closer but landed on the point at no N'), bi('Верно: промах уменьшался с ростом N, но не исчезал, потому что √2 нельзя записать дробью.', 'Right: the miss shrank as N grew but never vanished, because √2 cannot be written as a fraction.')],
          [bi('При N = 7 дробь попала в точку', 'At N = 7 a fraction landed on the point'), bi('Так было с числом 3/7, у которого знаменатель 7.', 'That happened with the number 3/7, whose denominator is 7.')],
          [bi('Ближайшая дробь отходила всё дальше', 'The closest fraction moved ever further away'), bi('С ростом N дробей становится больше, и ближайшая может только приблизиться.', 'As N grows there are more fractions, and the closest one can only come nearer.')],
        ),
        { concepts: ['csmath.number-sets'] },
      ),
      math(
        'csmath.numbers.exit-prime',
        bi('Сколько простых чисел между 20 и 40?', 'How many primes are there between 20 and 40?'),
        { type: 'number', value: '4', exact: true, mistakes: [{ id: 'with-39', answer: '5', why: bi('Простые числа там такие: 23, 29, 31, 37. Число 39 = 3·13 составное.', 'The primes there are 23, 29, 31 and 37. The number 39 = 3·13 is composite.') }] },
        { concepts: ['csmath.prime'] },
      ),
      mcq(
        'csmath.numbers.exit-next',
        bi('Следующий урок начнётся с вопроса, как коротко записать 2·2·2·2·2. Какая запись подойдёт, если договориться, что маленькая цифра сверху считает одинаковые множители?', 'The next lesson starts with the question of how to write 2·2·2·2·2 briefly. Which notation fits, if we agree that a small raised digit counts equal factors?'),
        options('2⁵', ['5²', bi('5² означает 5·5 = 25, а у нас пять двоек: 2·2·2·2·2 = 32.', '5² means 5·5 = 25, but we have five twos: 2·2·2·2·2 = 32.')], ['2·5', bi('2·5 = 10 — это сумма пяти двоек, а не их произведение.', '2·5 = 10 is the sum of five twos, not their product.')]),
      ),
    ]),
  ],
};
