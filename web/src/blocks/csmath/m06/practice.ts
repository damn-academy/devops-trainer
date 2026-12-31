// Practice lessons of module 6: the problems book (csmath.m06.problems:
// fifteen generated tasks mixed together and three «find the error»), the
// proof workshop (csmath.m06.proofs), the lab «Быстрое возведение в степень
// и китайская теорема» (csmath.m06.lab-modpow) and the final lesson, where
// the working problem about buckets returns.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { NTS } from '../m05/kit';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import * as G from './problems/gen';
import { BUCKETS, CONG_MUL, CRT_UNIQUE, FERMAT, FIND_CANCEL_CASE, FIND_CONVERSE_CASE, FIND_EULER_CASE, INV_IFF, POW_LOOP } from './proofs';
import { LAB_MODPOW_BEGINNER, LAB_MODPOW_EXPERIENCED } from './tasks';

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });

const PROBLEMS: Section[] = [
  g('p01', bi('Найдите остаток от деления {a}·{b} на {n}.', 'Find the remainder of {a}·{b} divided by {n}.'), G.productMod, bi('Задача 1. Остаток произведения', 'Problem 1. The remainder of a product')),
  g('p02', bi('Найдите обратный к {a} по модулю {n}: число x от 1 до {n} − 1, для которого {a}·x ≡ 1 (mod {n}).', 'Find the inverse of {a} modulo {n}: the number x from 1 to {n} − 1 with {a}·x ≡ 1 (mod {n}).'), G.inverseSmall, bi('Задача 2. Обратный', 'Problem 2. The inverse')),
  g('p03', bi('Найдите {a}^{k} mod {p}.', 'Find {a}^{k} mod {p}.'), G.fermatPow, bi('Задача 3. Степень по простому модулю', 'Problem 3. A power modulo a prime')),
  g('p04', bi('Найдите наименьшее x ≥ 0, для которого x ≡ {r1} (mod {m1}) и x ≡ {r2} (mod {m2}).', 'Find the smallest x ≥ 0 with x ≡ {r1} (mod {m1}) and x ≡ {r2} (mod {m2}).'), G.crtTwo, bi('Задача 4. Система сравнений', 'Problem 4. A system of congruences')),
  g('p05', bi('Найдите число r от 0 до {n} − 1, для которого −{a} ≡ r (mod {n}).', 'Find the number r from 0 to {n} − 1 with −{a} ≡ r (mod {n}).'), G.negMod, bi('Задача 5. Отрицательное число', 'Problem 5. A negative number')),
  g('p06', bi('Найдите φ({n}).', 'Find φ({n}).'), G.phiOf, bi('Задача 6. Функция Эйлера', 'Problem 6. Euler’s function')),
  g('p07', bi('Ключи кратны {s}, таблица на {m} корзин, номер корзины — ключ mod {m}. Сколько корзин займут ключи, если их очень много?', 'The keys are multiples of {s}, the table has {m} buckets, and the bucket number is key mod {m}. How many buckets will the keys take if there are very many of them?'), G.bucketsUsed, bi('Задача 7. Корзины', 'Problem 7. Buckets')),
  g('p08', bi('Какой цифрой оканчивается {a}^{k}?', 'What digit does {a}^{k} end in?'), G.lastDigit, bi('Задача 8. Последняя цифра', 'Problem 8. The last digit')),
  g('p09', bi('Решите {a}·x ≡ {b} (mod {p}): найдите x от 0 до {p} − 1.', 'Solve {a}·x ≡ {b} (mod {p}): find x from 0 to {p} − 1.'), G.linearCong, bi('Задача 9. Линейное сравнение', 'Problem 9. A linear congruence')),
  g('p10', bi('Показатель e = {e}, в двоичной записи {bin}. Сколько умножений сделает быстрое возведение в степень, если читать биты слева направо?', 'The exponent is e = {e}, in binary {bin}. How many multiplications will fast exponentiation make reading the bits from left to right?'), G.multCount, bi('Задача 10. Число умножений', 'Problem 10. The number of multiplications')),
  g('p11', bi('Дни недели пронумерованы от 0 (понедельник) до 6 (воскресенье). Сегодня день номер {d}. Какой номер будет у дня через {N} дней?', 'The days of the week are numbered from 0 (Monday) to 6 (Sunday). Today is day number {d}. What number will the day in {N} days have?'), G.weekday, bi('Задача 11. День недели', 'Problem 11. The day of the week')),
  g('p12', bi('Найдите {a}^{k} mod {n}.', 'Find {a}^{k} mod {n}.'), G.eulerPow, bi('Задача 12. Степень по составному модулю', 'Problem 12. A power modulo a composite number')),
  g('p13', bi('Какие из чисел {list} не имеют обратного по модулю {n}? Запишите их множеством в фигурных скобках через запятую.', 'Which of the numbers {list} have no inverse modulo {n}? Write them as a set in curly brackets, separated by commas.'), G.noInverse, bi('Задача 13. Необратимые числа', 'Problem 13. Numbers without an inverse')),
  g('p14', bi('Найдите наименьшее x ≥ 0, которое даёт остаток {a} при делении на 3, остаток {b} при делении на 5 и остаток {c} при делении на 7.', 'Find the smallest x ≥ 0 that leaves the remainder {a} on division by 3, the remainder {b} on division by 5 and the remainder {c} on division by 7.'), G.crtSunzi, bi('Задача 14. Задача Сунь-цзы', 'Problem 14. The problem of Sunzi')),
  g('p15', bi('Найдите остаток от деления {a} + {b} + {c} на {n}.', 'Find the remainder of {a} + {b} + {c} divided by {n}.'), G.sumMod, bi('Задача 15. Остаток суммы', 'Problem 15. The remainder of a sum')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m06.problems',
  block: 'csmath',
  title: bi('Задачник модуля 6', 'Problems of module 6'),
  summary: bi('Пятнадцать задач на весь модуль вперемешку: остатки, обратный по модулю, степени по теоремам Ферма и Эйлера, быстрое возведение в степень, системы сравнений и корзины, — и три чужих доказательства с ошибкой. Числа в задачах у каждого ученика свои.', 'Fifteen problems on the whole module, mixed together: remainders, the inverse modulo n, powers by Fermat’s and Euler’s theorems, fast exponentiation, systems of congruences and buckets, and three proofs by someone else that contain a mistake. Every learner gets their own numbers.'),
  introduces: [],
  uses: ['csmath.congruence', 'csmath.modular-arithmetic', 'csmath.modular-inverse', 'csmath.field-zp', 'csmath.fermat-little', 'csmath.euler-phi', 'csmath.euler-theorem', 'csmath.fast-exponentiation', 'csmath.crt', 'csmath.hash-modular'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, и по виду задачи приходится решать, какой приём нужен: заменить числа остатками, найти обратный расширенным алгоритмом Евклида, сократить показатель по модулю p − 1 или φ(n), собрать число по остаткам или посчитать НОД шага и размера таблицы. Если задача не выходит, кнопка «Другой вариант» даст те же действия с другими числами.',
      'The problems are mixed, and the look of a problem tells you which method it needs: replace numbers by remainders, find an inverse with the extended Euclidean algorithm, reduce an exponent modulo p − 1 or φ(n), assemble a number from its remainders or compute the gcd of the step and the table size. If a problem does not work out, the Another variant button gives the same steps with other numbers.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние три задачи — чужие доказательства. В каждом выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last three problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_CANCEL_CASE, bi('Задача 16. Найдите ошибку', 'Problem 16. Find the error')),
    proof('f2', FIND_CONVERSE_CASE, bi('Задача 17. Найдите ошибку', 'Problem 17. Find the error')),
    proof('f3', FIND_EULER_CASE, bi('Задача 18. Найдите ошибку', 'Problem 18. Find the error')),
  ],
};

// ── workshop ──

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не годится. Годится любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Обоснование «по определению», «по лемме» или «по правилу» требует выбрать, какое именно определение, лемма или правило имеется в виду; их список стоит над полем доказательства.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. The justification “by definition”, “by a lemma” or “by a rule” requires choosing which definition, lemma or rule is meant; their list stands above the proof field.',
);

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m06.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 6', 'Proof workshop of module 6'),
  summary: bi('Шесть доказательств об остатках: сравнения можно перемножать, обратный существует ровно при НОД 1, малая теорема Ферма через ожерелья, правильность быстрого возведения в степень, единственность решения в китайской теореме и корзины, которые занимают ключи с общим шагом.', 'Six proofs about remainders: congruences can be multiplied, the inverse exists exactly when the gcd is 1, Fermat’s little theorem by necklaces, the correctness of fast exponentiation, uniqueness in the Chinese theorem and the buckets that keys with a common step take.'),
  introduces: [],
  uses: ['csmath.congruence', 'csmath.modular-inverse', 'csmath.bezout', 'csmath.fermat-little', 'csmath.fast-exponentiation', 'csmath.crt', 'csmath.hash-modular', 'csmath.loop-invariant', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, NTS.golombFermat, S.proofBlocks),
  sections: [
    text(
      'intro',
      'В каждом доказательстве одна главная идея, и её стоит назвать себе до того, как собирать строки: сравнение — это делимость разности; соотношение Безу даёт обратный; кольцо из простого числа бусин совпадает с собой только при одном цвете; произведение result·aᵉ не меняется; разность двух решений делится на оба модуля; номер корзины — разность кратных общего делителя.',
      'Each proof has one main idea, and it is worth naming it to yourself before assembling the lines: a congruence is divisibility of the difference; Bézout’s identity gives the inverse; a ring of a prime number of beads matches itself only with one colour; the product result·aᵉ does not change; the difference of two solutions is divisible by both moduli; a bucket number is a difference of multiples of the common divisor.',
      'explain',
    ),
    BLOCKS_HOWTO,
    proof('w1', INV_IFF.blocks, bi('Доказательство 1. Когда существует обратный', 'Proof 1. When the inverse exists'), bi('Соберите из блоков доказательство того, что у a есть обратный по модулю n тогда и только тогда, когда НОД(a, n) = 1. Одна строка лишняя.', 'Assemble from blocks the proof that a has an inverse modulo n if and only if gcd(a, n) = 1. One line is extra.')),
    proof('w2', POW_LOOP.blocks, bi('Доказательство 2. Цикл быстрого возведения в степень', 'Proof 2. The loop of fast exponentiation'), bi('Соберите из блоков доказательство того, что цикл по битам справа налево заканчивается с result ≡ A^E (mod n). Одна строка лишняя.', 'Assemble from blocks the proof that the right-to-left loop over the bits ends with result ≡ A^E (mod n). One line is extra.')),
    proof('w3', CRT_UNIQUE.blocks, bi('Доказательство 3. Единственность в китайской теореме', 'Proof 3. Uniqueness in the Chinese theorem'), bi('Соберите из блоков доказательство того, что при НОД(m, n) = 1 из x ≡ y по модулям m и n следует x ≡ y (mod m·n). Одна строка лишняя.', 'Assemble from blocks the proof that with gcd(m, n) = 1, x ≡ y modulo m and modulo n implies x ≡ y (mod m·n). One line is extra.')),
    STEPS_HOWTO,
    proof('w4', CONG_MUL.steps, bi('Доказательство 4. Произведение сравнений', 'Proof 4. The product of congruences'), bi('Запишите шагами доказательство того, что из a ≡ a′ и b ≡ b′ (mod n) следует a·b ≡ a′·b′ (mod n).', 'Write in steps the proof that a ≡ a′ and b ≡ b′ (mod n) imply a·b ≡ a′·b′ (mod n).')),
    proof('w5', FERMAT.steps, bi('Доказательство 5. Малая теорема Ферма', 'Proof 5. Fermat’s little theorem'), bi('Запишите шагами доказательство Голомба: p делит aᵖ − a для простого p.', 'Write in steps Golomb’s proof: p divides aᵖ − a for a prime p.')),
    proof('w6', BUCKETS.steps, bi('Доказательство 6. Занятые корзины', 'Proof 6. Taken buckets'), bi('Запишите шагами доказательство того, что номер каждой занятой корзины делится на НОД(s, m).', 'Write in steps the proof that the number of every taken bucket is divisible by gcd(s, m).')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m06.lab-modpow',
  block: 'csmath',
  title: bi('Лабораторная: быстрое возведение в степень и китайская теорема', 'Lab: fast exponentiation and the Chinese theorem'),
  summary: bi('Вы пишете на Python функцию `modpow` без встроенной `pow` и оператора `**` и функцию `crt` для двух модулей. Проверка сравнивает `modpow` со встроенной `pow` на числах до 2²⁰⁴⁸ и убеждается, что число шагов растёт как число битов показателя.', 'You write the Python function `modpow` without the built-in `pow` and the `**` operator, and the function `crt` for two moduli. The check compares `modpow` with the built-in `pow` on numbers up to 2²⁰⁴⁸ and makes sure the number of steps grows like the number of bits of the exponent.'),
  introduces: [],
  uses: ['csmath.fast-exponentiation', 'csmath.crt', 'csmath.modular-inverse', 'csmath.extended-euclid', 'csmath.binary', 'csmath.python-calc'],
  tier: 'core',
  minutes: 45,
  sources: both(S.pythonTutorial, NTS.pythonPow),
  sections: [
    text(
      'task',
      'В уроке «Быстрое возведение в степень» вы читали биты показателя на модели, в уроке «Китайская теорема об остатках» собирали число по остаткам на бумаге. Теперь это станет программой. Функция `modpow` идёт по битам показателя справа налево: если младший бит равен 1, умножает результат на основание, затем возводит основание в квадрат и сдвигает показатель на бит вправо, и после каждого умножения берёт остаток. Функция `crt` ищет x вида r1 + m1·t; подобрать t можно перебором, а быстрее — через обратный к m1 по модулю m2. Проверка подаст `modpow` показатели вида n для n до 64 000 и посчитает шаги: при умножении подряд их будет 64 000, а у быстрого способа — несколько десятков.',
      'In the lesson “Fast exponentiation” you read the bits of an exponent on the model, and in the lesson “The Chinese remainder theorem” you assembled a number from remainders on paper. Now this becomes a program. The function `modpow` goes over the bits of the exponent from right to left: if the lowest bit is 1, it multiplies the result by the base, then squares the base and shifts the exponent one bit to the right, taking the remainder after every multiplication. The function `crt` looks for x of the form r1 + m1·t; t can be found by trial, or faster through the inverse of m1 modulo m2. The check gives `modpow` exponents n for n up to 64 000 and counts the steps: multiplying in a row takes 64 000, while the fast way takes a few dozen.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает все проверки: правила оформления кода, примеры для `modpow` и `crt`, 100 наборов чисел до 2²⁰⁴⁸ для `modpow`, 300 случайных систем для `crt` и замер роста числа шагов. Если проверка нашла входные данные, на которых функция ошибается, она покажет их.',
      'The Run button runs the code, and Check runs every check: the rules on the shape of the code, examples for `modpow` and `crt`, 100 sets of numbers up to 2²⁰⁴⁸ for `modpow`, 300 random systems for `crt`, and a measurement of how the number of steps grows. If the check finds inputs on which a function is wrong, it shows them.',
    ),
    code('lab-b', LAB_MODPOW_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_MODPOW_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Сравните `modpow(2, 340, 341)` с ответом теоремы Ферма: получится 1, хотя 341 = 11·31 составное. Теперь вы умеете проверять это за доли секунды для чисел из сотен цифр, и именно так ищут большие простые числа для модуля 7: берут случайное нечётное число и отбрасывают его, если проверка по теореме Ферма или её усиленному варианту не проходит.',
      'Compare `modpow(2, 340, 341)` with the answer of Fermat’s theorem: it gives 1, although 341 = 11·31 is composite. You can now check this in a fraction of a second for numbers of hundreds of digits, and this is how large primes are searched for in module 7: take a random odd number and discard it if the check by Fermat’s theorem or its stronger version fails.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m06.final',
  block: 'csmath',
  title: bi('Итог модуля 6', 'Module 6 summary'),
  summary: bi('Рабочая задача о корзинах решается целиком. Затем пять вопросов об остатках, обратном по модулю, теоремах Ферма и Эйлера, быстром возведении в степень и китайской теореме и переход к экзамену модуля 6.', 'The working problem about buckets is solved in full. Then five questions on remainders, the inverse modulo n, Fermat’s and Euler’s theorems, fast exponentiation and the Chinese theorem, and the way to the module 6 exam.'),
  introduces: [],
  uses: ['csmath.congruence', 'csmath.modular-inverse', 'csmath.fermat-little', 'csmath.euler-theorem', 'csmath.fast-exponentiation', 'csmath.crt', 'csmath.hash-modular', 'csmath.gcd'],
  tier: 'core',
  minutes: 20,
  math: true,
  sources: both(S.mcs, NTS.algs4hash),
  sections: [
    text(
      'recap',
      'Вернёмся к рабочей задаче. Таблица из 1000 корзин, номер корзины — ключ mod 1000, все ключи кратны 8. Номер корзины ключа 8k равен 8k − 1000q, и он делится на НОД(8, 1000) = 8, поэтому заняты только корзины 0, 8, 16, …, 992 — их 125, восьмая часть таблицы, и в каждой в восемь раз больше записей, чем могло бы быть. Лекарство — размер без общих делителей с шагом: при 1009 корзинах НОД(8, 1009) = 1, 8 обратимо по модулю 1009, и ключи займут все корзины. Удвоение таблицы до 1024 вернуло бы беду: остаток от деления на степень двойки — это младшие биты ключа. Вопросы ниже проверяют весь модуль; затем экзамен.',
      'Let us return to the working problem. A table of 1000 buckets, the bucket number is key mod 1000, and all keys are multiples of 8. The bucket number of the key 8k is 8k − 1000q, and it is divisible by gcd(8, 1000) = 8, so only the buckets 0, 8, 16, …, 992 are taken: 125 of them, an eighth of the table, each holding eight times as many records as it could. The cure is a size with no common divisors with the step: with 1009 buckets gcd(8, 1009) = 1, 8 has an inverse modulo 1009, and the keys take all the buckets. Doubling the table to 1024 would bring the trouble back: the remainder on division by a power of two is the lowest bits of the key. The questions below check the whole module; then comes the exam.',
      'review',
    ),
    quiz('final-quiz', [
      math('csmath.m06.final-inverse', bi('Найдите обратный к 7 по модулю 26.', 'Find the inverse of 7 modulo 26.'), { type: 'number', value: '15', exact: true, mistakes: [{ id: 'neg', answer: '11', why: bi('Расширенный алгоритм даёт 1 = 3·26 − 11·7, то есть обратный равен −11, а это 15 по модулю 26.', 'The extended algorithm gives 1 = 3·26 − 11·7, so the inverse is −11, which is 15 modulo 26.') }] }, { concepts: ['csmath.modular-inverse'] }),
      math('csmath.m06.final-euler', bi('Найдите 3¹⁰⁰⁰ mod 7.', 'Find 3¹⁰⁰⁰ mod 7.'), { type: 'number', value: '4', exact: true, mistakes: [{ id: 'mod7', answer: '1', why: bi('Показатель сокращают по модулю 6, а не 7: 1000 = 6·166 + 4, и 3⁴ = 81 ≡ 4.', 'The exponent is reduced modulo 6, not 7: 1000 = 6·166 + 4, and 3⁴ = 81 ≡ 4.') }] }, { concepts: ['csmath.fermat-little'] }),
      mcq(
        'csmath.m06.final-fast',
        bi('Сколько умножений по модулю нужно быстрому возведению в степень для показателя из 2048 битов?', 'How many modular multiplications does fast exponentiation need for an exponent of 2048 bits?'),
        options(
          [bi('Не больше 4094', 'At most 4094'), bi('2047 возведений в квадрат и не больше 2047 умножений на основание.', '2047 squarings and at most 2047 multiplications by the base.')],
          [bi('Около 2²⁰⁴⁸', 'About 2²⁰⁴⁸'), bi('Столько нужно, если умножать подряд; быстрый способ зависит от числа битов.', 'That is what multiplying in a row needs; the fast way depends on the number of bits.')],
          [bi('Ровно 2048', 'Exactly 2048'), bi('На каждый бит после первого — возведение в квадрат и, если бит равен 1, ещё одно умножение.', 'Every bit after the first costs a squaring and, if the bit is 1, one more multiplication.')],
        ),
        { concepts: ['csmath.fast-exponentiation'] },
      ),
      mcq(
        'csmath.m06.final-crt',
        bi('Число даёт остаток 3 при делении на 4 и остаток 2 при делении на 9. Что можно сказать о его остатке при делении на 36?', 'A number leaves the remainder 3 on division by 4 and the remainder 2 on division by 9. What can be said about its remainder on division by 36?'),
        options(
          [bi('Он однозначно определён и равен 11', 'It is determined uniquely and equals 11'), bi('НОД(4, 9) = 1, и по китайской теореме решение единственно по модулю 36: 11 = 4·2 + 3 = 9·1 + 2.', 'gcd(4, 9) = 1, and by the Chinese theorem the solution is unique modulo 36: 11 = 4·2 + 3 = 9·1 + 2.')],
          [bi('Он может быть любым нечётным', 'It may be any odd number'), bi('Китайская теорема определяет остаток по модулю 4·9 = 36 однозначно.', 'The Chinese theorem determines the remainder modulo 4·9 = 36 uniquely.')],
          [bi('Такого числа нет', 'No such number exists'), bi('Есть: 11, 47, 83 и так далее.', 'It exists: 11, 47, 83 and so on.')],
        ),
        { concepts: ['csmath.crt'] },
      ),
      mcq(
        'csmath.m06.final-hash',
        bi('Ключи кратны 6. Какой размер таблицы займёт все корзины?', 'The keys are multiples of 6. Which table size gets all buckets taken?'),
        options(
          [bi('101', '101'), bi('101 простое и не делит 6, поэтому НОД(6, 101) = 1.', '101 is prime and does not divide 6, so gcd(6, 101) = 1.')],
          [bi('128', '128'), bi('НОД(6, 128) = 2: заняты будут только чётные корзины.', 'gcd(6, 128) = 2: only the even buckets will be taken.')],
          [bi('99', '99'), bi('НОД(6, 99) = 3: занята будет лишь треть корзин.', 'gcd(6, 99) = 3: only a third of the buckets will be taken.')],
        ),
        { concepts: ['csmath.hash-modular'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m06', 'В экзамене модуля шесть заданий: обратный по модулю, степень по теореме Эйлера или Ферма, система сравнений, доказательство шагами, задача о корзинах и задание за пределами уроков. Первые два задания критические. Справочник курса открыт всё время экзамена.', 'The module exam has six tasks: an inverse modulo n, a power by Euler’s or Fermat’s theorem, a system of congruences, a proof in steps, a bucket problem and a task beyond the lessons. The first two tasks are critical. The course handbook is open for the whole exam.'),
  ],
};
