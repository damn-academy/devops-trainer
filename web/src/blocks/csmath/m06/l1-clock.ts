// Lessons 6.1 «Сравнения и арифметика остатков» and 6.2 «Обратный по модулю,
// группа, поле Z_p». Words of later lessons (Fermat, Euler, the Chinese
// theorem, hashing) are not used before their lessons; the working problem
// about buckets is shown in 6.1 as a preview of lesson 6.6.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { NTS } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check } from '../m05/kit';
import * as G from './problems/gen';
import { CONG_MUL, INV_IFF } from './proofs';

export const CLOCK: Lesson = {
  id: 'csmath.clock-arithmetic',
  block: 'csmath',
  title: bi('Сравнения и арифметика остатков', 'Congruences and the arithmetic of remainders'),
  summary: bi(
    'Вы крутите стрелку циферблата и видите, что после полного оборота она возвращается на то же деление. Затем вы записываете это сравнением по модулю, складываете и умножаете остатки вместо огромных чисел и доказываете, что так можно.',
    'You turn the hand of a dial and see that after a full turn it comes back to the same mark. Then you write this down as a congruence, add and multiply remainders instead of huge numbers and prove that this is allowed.',
  ),
  introduces: ['csmath.congruence', 'csmath.modular-arithmetic'],
  uses: ['csmath.division-theorem', 'csmath.divisibility', 'csmath.equivalence-relation', 'csmath.python-calc', 'csmath.direct-proof'],
  previews: ['csmath.hash-modular'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, NTS.gaussSymbols, S.levin),
  sections: [
    text(
      'hook',
      'Рабочая задача модуля пришла из эксплуатации. Сервис раскладывает записи по таблице из 1000 корзин: номер корзины — остаток от деления ключа записи на 1000. Ключи выдаёт другой сервис, и все они оказались кратны 8. Через неделю выяснилось, что поиск работает медленно: записи скопились лишь в части корзин. В части, которую часто называют хеш-таблицей, такое скопление и есть главная беда. Сколько корзин на самом деле занято, почему так вышло и какой размер таблицы спасёт положение? Ответ даст арифметика остатков, которой посвящён этот модуль, а сама задача вернётся в уроке 6.6.\n\nНачнём с часов. Если сейчас 9 часов, то через 5 часов будет 2 часа, а не 14: на циферблате 12 делений, и после 11 снова идёт 0. Модель ниже — такой циферблат с любым числом делений.',
      'The working problem of the module comes from operations. A service sorts records into a table of 1000 buckets: the bucket number is the remainder of the record’s key divided by 1000. Another service issues the keys, and all of them turned out to be multiples of 8. A week later it became clear that lookups were slow: the records had piled up in only some of the buckets. In the kind of table often called a hash table, such piling up is the main trouble. How many buckets are really taken, why did this happen and what table size will fix it? The arithmetic of remainders, which this module is about, gives the answer, and the problem itself returns in lesson 6.6.\n\nLet us start with clocks. If it is 9 o’clock now, then in 5 hours it will be 2 o’clock, not 14: the dial has 12 marks, and after 11 comes 0 again. The model below is such a dial with any number of marks.',
      'hook',
    ),
    model(
      'clock',
      'csmath.m06.clock',
      bi(
        'Ручка «Делений на циферблате» задаёт n. Ручки a и b задают числа, а «Действие» — сложить, вычесть или умножить. Кнопки шагов ведут стрелку: сначала на a делений, потом на результат действия. Справа счётчик полных оборотов. Режим поломки берёт остаток так, как это делают C и Java. Поставьте n = 12, a = 5, b = 7, выберите умножение и посмотрите, где остановилась стрелка. Затем передвиньте a на 17, и модель спросит, где стрелка остановится теперь.',
        'The Marks on the dial knob sets n. The a and b knobs set the numbers, and Operation chooses add, subtract or multiply. The step buttons move the hand: first by a marks, then to the result of the operation. On the right is the counter of full turns. The break mode takes the remainder the way C and Java do. Set n = 12, a = 5, b = 7, choose multiplication and see where the hand stopped. Then move a to 17, and the model asks where the hand will stop now.',
      ),
    ),
    text(
      'what',
      'Стрелка указывает на остаток, а полные обороты ей безразличны. Числа 35 и 11 на циферблате из 12 делений неразличимы: 35 = 12·2 + 11. Про такие числа говорят, что они **[[csmath.congruence|сравнимы по модулю]]** 12, и пишут 35 ≡ 11 (mod 12). Определение: a ≡ b (mod n), если n делит a − b; по теореме о делении это то же самое, что одинаковые остатки при делении на n.\n\nСравнение по модулю n — [[csmath.equivalence-relation|отношение эквивалентности]] из модуля 3: оно рефлексивно (n делит a − a = 0), симметрично (если n делит a − b, то делит и b − a) и транзитивно (сумма двух кратных n кратна n). Его классы — n наборов чисел с одинаковым остатком, и каждый класс удобно представлять самым маленьким неотрицательным числом из него, то есть остатком от 0 до n − 1. Работа с этими представителями и есть **[[csmath.modular-arithmetic|арифметика остатков]]**, или модулярная арифметика: сложили или умножили, а затем взяли остаток.',
      'The hand points at the remainder, and full turns do not matter to it. The numbers 35 and 11 cannot be told apart on a dial of 12 marks: 35 = 12·2 + 11. Such numbers are called **[[csmath.congruence|congruent modulo]]** 12, written 35 ≡ 11 (mod 12). The definition: a ≡ b (mod n) if n divides a − b; by the division theorem this is the same as leaving equal remainders on division by n.\n\nCongruence modulo n is an [[csmath.equivalence-relation|equivalence relation]] from module 3: it is reflexive (n divides a − a = 0), symmetric (if n divides a − b, it divides b − a) and transitive (the sum of two multiples of n is a multiple of n). Its classes are n sets of numbers with the same remainder, and each class is conveniently represented by its smallest non-negative number, the remainder from 0 to n − 1. Working with these representatives is the **[[csmath.modular-arithmetic|arithmetic of remainders]]**, also called clock arithmetic or modular arithmetic: add or multiply, then take the remainder.',
    ),
    text(
      'example',
      'Главное свойство: сравнения можно складывать и умножать. Если a ≡ a′ и b ≡ b′ по модулю n, то a + b ≡ a′ + b′ и a·b ≡ a′·b′. Поэтому любое число в выражении можно заменить его остатком заранее, и числа не разрастаются.\n\nПример: какой остаток даёт 1234·5678 при делении на 9? Перемножать не нужно. 1234 = 9·137 + 1, а 5678 = 9·630 + 8, поэтому 1234·5678 ≡ 1·8 = 8 (mod 9). Проверка в Python: `1234 * 5678 % 9` даёт 8. Второй пример: какой сегодня день недели будет через 1000 дней, если сегодня среда? 1000 = 7·142 + 6, поэтому через 1000 дней будет то же, что через 6 дней, — вторник.\n\nДелить сравнения так же нельзя: 2·3 ≡ 2·8 (mod 10), но 3 и 8 не сравнимы по модулю 10. Когда деление всё-таки возможно, разберёт следующий урок.',
      'The main property: congruences can be added and multiplied. If a ≡ a′ and b ≡ b′ modulo n, then a + b ≡ a′ + b′ and a·b ≡ a′·b′. So any number in an expression can be replaced by its remainder in advance, and the numbers do not grow.\n\nAn example: what remainder does 1234·5678 leave on division by 9? There is no need to multiply. 1234 = 9·137 + 1 and 5678 = 9·630 + 8, so 1234·5678 ≡ 1·8 = 8 (mod 9). A check in Python: `1234 * 5678 % 9` gives 8. A second example: what day of the week will it be in 1000 days if today is Wednesday? 1000 = 7·142 + 6, so in 1000 days it will be the same as in 6 days: Tuesday.\n\nCongruences cannot be divided in the same way: 2·3 ≡ 2·8 (mod 10), but 3 and 8 are not congruent modulo 10. The next lesson works out when division is possible after all.',
    ),
    check('tries', [
      math('csmath.clock-arithmetic.s0', bi('Сейчас 9 часов. Сколько будет на 12-часовом циферблате через 100 часов?', 'It is 9 o’clock now. What will a 12-hour dial show in 100 hours?'), { type: 'number', value: '1', exact: true, mistakes: [{ id: 'nored', answer: '109', why: bi('109 часов на циферблате нет. 109 = 12·9 + 1, поэтому стрелка покажет 1.', 'A dial has no mark 109. 109 = 12·9 + 1, so the hand shows 1.') }, { id: 'only100', answer: '4', why: bi('4 — остаток самого числа 100. К нему нужно прибавить 9 и снова взять остаток.', '4 is the remainder of 100 alone. Add 9 to it and take the remainder again.') }] }, { concepts: ['csmath.modular-arithmetic'] }),
      mcq(
        'csmath.clock-arithmetic.s1',
        bi('Какое из сравнений верно?', 'Which congruence is true?'),
        options(
          bi('−3 ≡ 17 (mod 10)', '−3 ≡ 17 (mod 10)'),
          [bi('17 ≡ 3 (mod 10)', '17 ≡ 3 (mod 10)'), bi('17 − 3 = 14, и 10 не делит 14.', '17 − 3 = 14, and 10 does not divide 14.')],
          [bi('−3 ≡ 3 (mod 10)', '−3 ≡ 3 (mod 10)'), bi('−3 − 3 = −6, и 10 не делит −6.', '−3 − 3 = −6, and 10 does not divide −6.')],
        ),
        { concepts: ['csmath.congruence'] },
      ),
    ]),
    task({ id: 'product-mod', title: bi('Остаток произведения', 'The remainder of a product'), prompt: bi('Найдите остаток от деления {a}·{b} на {n}.', 'Find the remainder of {a}·{b} divided by {n}.'), gen: G.productMod }),
    task({ id: 'neg-mod', title: bi('Остаток отрицательного числа', 'The remainder of a negative number'), prompt: bi('Найдите число r от 0 до {n} − 1, для которого −{a} ≡ r (mod {n}).', 'Find the number r from 0 to {n} − 1 with −{a} ≡ r (mod {n}).'), gen: G.negMod }),
    check('tries-2', [
      math('csmath.clock-arithmetic.s3', bi('Какой остаток даёт 10¹⁰⁰ при делении на 9?', 'What remainder does 10¹⁰⁰ leave on division by 9?'), { type: 'number', value: '1', exact: true, mistakes: [{ id: 'zero', answer: '0', why: bi('10 ≡ 1 (mod 9), поэтому 10¹⁰⁰ ≡ 1¹⁰⁰ = 1, а не 0.', '10 ≡ 1 (mod 9), so 10¹⁰⁰ ≡ 1¹⁰⁰ = 1, not 0.') }] }, { concepts: ['csmath.modular-arithmetic'] }),
      math('csmath.clock-arithmetic.s4', bi('Число записано цифрами 7, 3, 8, 5, 2. Какой остаток оно даёт при делении на 9? Подсказка: 10 ≡ 1 (mod 9).', 'A number is written with the digits 7, 3, 8, 5, 2. What remainder does it leave on division by 9? Hint: 10 ≡ 1 (mod 9).'), { type: 'number', value: '7', exact: true, mistakes: [{ id: 'sum', answer: '25', why: bi('25 — сумма цифр, а нужен её остаток при делении на 9: 25 = 9·2 + 7.', '25 is the sum of the digits; its remainder on division by 9 is needed: 25 = 9·2 + 7.') }] }, { concepts: ['csmath.modular-arithmetic'] }),
    ]),
    task({ id: 'weekday', title: bi('День недели', 'The day of the week'), prompt: bi('Дни недели пронумерованы от 0 (понедельник) до 6 (воскресенье). Сегодня день номер {d}. Какой номер будет у дня через {N} дней?', 'The days of the week are numbered from 0 (Monday) to 6 (Sunday). Today is day number {d}. What number will the day in {N} days have?'), gen: G.weekday }),
    ...history(
      'history',
      bi('Откуда знак ≡', 'Where the sign ≡ comes from'),
      bi('Знак ≡ и само слово «модуль» ввёл Гаусс в книге «Арифметические исследования», вышедшей летом 1801 года.', 'Gauss introduced the sign ≡ and the word “modulus” in the Disquisitiones Arithmeticae, published in the summer of 1801.'),
      bi(
        'Остатки считали задолго до Нового времени: календари, циклы планет и задачи о числах, которые при делении на несколько чисел дают заданные остатки, встречаются у китайских и индийских математиков за много веков до Европы. Единую запись дал Карл Фридрих Гаусс. Книга «Арифметические исследования» (Disquisitiones Arithmeticae) вышла летом 1801 года и начинается с определения: если число n делит разность a − b, то a и b называют сравнимыми по модулю n, а знак ≡ выбран потому, что сравнение очень похоже на равенство. С этой книги теория чисел стала отдельной областью математики, а запись Гаусса используется без изменений до сих пор.',
        'Remainders were computed long before modern times: calendars, planetary cycles and problems about numbers that leave given remainders on division by several numbers appear in Chinese and Indian mathematics many centuries before Europe. Carl Friedrich Gauss gave the common notation. The Disquisitiones Arithmeticae came out in the summer of 1801 and opens with the definition: if a number n divides the difference a − b, then a and b are called congruent modulo n, and the sign ≡ was chosen because congruence is very much like equality. With this book number theory became a separate field of mathematics, and Gauss’s notation is used unchanged to this day.',
      ),
    ),
    proof('prove-mul', CONG_MUL.blocks, bi('Сравнения можно перемножать', 'Congruences can be multiplied'), bi('Соберите из блоков доказательство того, что из a ≡ a′ и b ≡ b′ (mod n) следует a·b ≡ a′·b′ (mod n). Одна строка лишняя.', 'Assemble from blocks the proof that a ≡ a′ and b ≡ b′ (mod n) imply a·b ≡ a′·b′ (mod n). One line is extra.')),
    ...only(
      ['experienced'],
      text(
        'python',
        'В Python оператор `%` всегда возвращает остаток со знаком делителя, поэтому `-7 % 3` равно 2, как в теореме о делении. В C, C++, Java и Go остаток берёт знак делимого, и `-7 % 3` там равно −1. Код, который считает номер корзины как `key % n` для отрицательных ключей, при переносе из Python в эти языки начнёт обращаться к корзине с отрицательным номером.',
        'In Python the `%` operator always returns a remainder with the sign of the divisor, so `-7 % 3` is 2, as in the division theorem. In C, C++, Java and Go the remainder takes the sign of the dividend, and `-7 % 3` is −1 there. Code that computes a bucket number as `key % n` for negative keys starts addressing a bucket with a negative number when moved from Python to those languages.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.clock-arithmetic.exit',
        bi('Почему 3¹⁰⁰⁰ mod 7 можно считать, не вычисляя число 3¹⁰⁰⁰ целиком?', 'Why can 3¹⁰⁰⁰ mod 7 be computed without computing the whole number 3¹⁰⁰⁰?'),
        options(
          [bi('Остаток можно брать после каждого умножения', 'The remainder can be taken after every multiplication'), bi('Сравнения можно перемножать, поэтому после каждого умножения число заменяют его остатком, и оно не превышает 6.', 'Congruences can be multiplied, so after every multiplication the number is replaced by its remainder and never exceeds 6.')],
          [bi('Показатель можно заменить его остатком при делении на 7', 'The exponent can be replaced by its remainder on division by 7'), bi('Нет: 3¹ ≡ 3, а 3⁸ ≡ 2 (mod 7). Какой остаток можно брать у показателя, покажет урок 6.3.', 'No: 3¹ ≡ 3, while 3⁸ ≡ 2 (mod 7). Lesson 6.3 shows what remainder of the exponent may be taken.')],
          [bi('Python хранит только последние цифры', 'Python keeps only the last digits'), bi('Python хранит целые числа полностью; экономия даёт математика, а не язык.', 'Python keeps integers in full; the saving comes from mathematics, not the language.')],
        ),
        { concepts: ['csmath.modular-arithmetic'], explain: bi('Даже так нужна тысяча умножений. В уроке 6.4 вы сократите их до полутора десятков.', 'Even this takes a thousand multiplications. In lesson 6.4 you will cut them down to about fifteen.') },
      ),
    ]),
  ],
};

export const INVERSE: Lesson = {
  id: 'csmath.inverse-group-field',
  block: 'csmath',
  title: bi('Обратный по модулю, группа и поле остатков', 'The inverse modulo n, groups and the field of remainders'),
  summary: bi(
    'Вы смотрите на таблицу умножения остатков и находите строки, где встречается единица. Затем вы доказываете, что обратный по модулю n есть ровно у чисел без общих делителей с n, находите его расширенным алгоритмом Евклида и узнаёте, почему при простом модуле остатки образуют поле.',
    'You look at the multiplication table of remainders and find the rows that contain a one. Then you prove that exactly the numbers with no common divisors with n have an inverse modulo n, find it with the extended Euclidean algorithm and learn why the remainders modulo a prime form a field.',
  ),
  introduces: ['csmath.modular-inverse', 'csmath.group', 'csmath.field-zp'],
  uses: ['csmath.congruence', 'csmath.modular-arithmetic', 'csmath.gcd', 'csmath.bezout', 'csmath.extended-euclid', 'csmath.prime', 'csmath.python-calc'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, NTS.pythonPow, S.levin),
  sections: [
    text(
      'hook',
      'В прошлом уроке остатки складывались и умножались, а делить сравнения было нельзя: 2·3 ≡ 2·8 (mod 10), но 3 и 8 не сравнимы. Однако деление нужно постоянно. Чтобы решить 7x ≡ 3 (mod 26), хочется «разделить на 7». В обычных числах делить на 7 — значит умножать на 1/7, то есть на число, которое в произведении с 7 даёт 1. Есть ли такое число среди остатков? Модель ниже — таблица умножения остатков, и единица в ней видна сразу.',
      'In the last lesson remainders were added and multiplied, but congruences could not be divided: 2·3 ≡ 2·8 (mod 10), but 3 and 8 are not congruent. Yet division is needed all the time. To solve 7x ≡ 3 (mod 26) we want to “divide by 7”. With ordinary numbers dividing by 7 means multiplying by 1/7, the number that gives 1 in a product with 7. Is there such a number among the remainders? The model below is the multiplication table of remainders, and a one stands out in it at once.',
      'hook',
    ),
    model(
      'table',
      'csmath.m06.table',
      bi(
        'Ручка «Модуль n» задаёт размер таблицы, ручка «Строка a» обводит строку. Зелёные клетки — единицы, красноватые — нули. Кнопки действий ставят простой модуль 13 и составной 12. Режим поломки забывает взять остаток. Когда вы выберете модуль 12, модель спросит, сколько строк содержат единицу.',
        'The Modulus n knob sets the size of the table, and the Row a knob outlines a row. Green cells are ones, and reddish cells are zeros. The action buttons set the prime modulus 13 and the composite modulus 12. The break mode forgets to take the remainder. When you choose modulus 12, the model asks how many rows contain a one.',
      ),
    ),
    text(
      'what',
      'Число x называют **[[csmath.modular-inverse|обратным по модулю]]** n к числу a, если a·x ≡ 1 (mod n). В таблице это единица в строке a. По модулю 12 единица есть только в строках 1, 5, 7 и 11: например, 5·5 = 25 ≡ 1, поэтому 5 обратно само себе. В строке 4 единицы нет и быть не может: все числа 4·b − 12·k делятся на 4, и 1 среди них не встречается.\n\nТак устроено всегда: обратный к a по модулю n существует тогда и только тогда, когда НОД(a, n) = 1. Если НОД равен 1, то по [[csmath.bezout|соотношению Безу]] a·x + n·y = 1 для некоторых целых x и y, и тогда a·x ≡ 1 (mod n). Если же НОД равен d > 1, то d делит a·x − n·k при любых x и k, и это число не может равняться 1. Обратный находят тем же [[csmath.extended-euclid|расширенным алгоритмом Евклида]], который в модуле 5 давал коэффициенты Безу.',
      'A number x is called the **[[csmath.modular-inverse|inverse modulo]]** n of a number a if a·x ≡ 1 (mod n). In the table it is a one in row a. Modulo 12 a one appears only in rows 1, 5, 7 and 11: for example, 5·5 = 25 ≡ 1, so 5 is its own inverse. Row 4 has no one and cannot have one: all numbers 4·b − 12·k are divisible by 4, and 1 is not among them.\n\nThis is how it always works: an inverse of a modulo n exists if and only if gcd(a, n) = 1. If the gcd is 1, then by [[csmath.bezout|Bézout’s identity]] a·x + n·y = 1 for some integers x and y, and then a·x ≡ 1 (mod n). If the gcd is d > 1, then d divides a·x − n·k for any x and k, and that number cannot equal 1. The inverse is found with the same [[csmath.extended-euclid|extended Euclidean algorithm]] that gave Bézout coefficients in module 5.',
    ),
    text(
      'example',
      'Решим 7x ≡ 3 (mod 26). Сначала найдём обратный к 7. Расширенный алгоритм Евклида на паре (26, 7): 26 = 7·3 + 5, 7 = 5·1 + 2, 5 = 2·2 + 1. Обратный ход даёт 1 = 5 − 2·2 = 5 − 2·(7 − 5) = 3·5 − 2·7 = 3·(26 − 3·7) − 2·7 = 3·26 − 11·7. Значит, 7·(−11) ≡ 1, и обратный к 7 равен −11 ≡ 15 (mod 26). Проверка: 7·15 = 105 = 26·4 + 1. Теперь умножим обе части сравнения на 15: x ≡ 15·3 = 45 ≡ 19 (mod 26). Проверка: 7·19 = 133 = 26·5 + 3.\n\nВ Python с версии 3.8 обратный по модулю даёт `pow(a, -1, n)`: например, `pow(38, -1, 97)` возвращает 23, потому что 38·23 = 874 = 97·9 + 1. Если обратного нет, Python сообщает об ошибке ValueError.',
      'Let us solve 7x ≡ 3 (mod 26). First find the inverse of 7. The extended Euclidean algorithm on the pair (26, 7): 26 = 7·3 + 5, 7 = 5·1 + 2, 5 = 2·2 + 1. Going back gives 1 = 5 − 2·2 = 5 − 2·(7 − 5) = 3·5 − 2·7 = 3·(26 − 3·7) − 2·7 = 3·26 − 11·7. So 7·(−11) ≡ 1, and the inverse of 7 is −11 ≡ 15 (mod 26). A check: 7·15 = 105 = 26·4 + 1. Now multiply both sides of the congruence by 15: x ≡ 15·3 = 45 ≡ 19 (mod 26). A check: 7·19 = 133 = 26·5 + 3.\n\nIn Python, since version 3.8, `pow(a, -1, n)` gives the inverse modulo n: for example, `pow(38, -1, 97)` returns 23, because 38·23 = 874 = 97·9 + 1. If there is no inverse, Python reports a ValueError.',
    ),
    check('tries', [
      math('csmath.inverse-group-field.s0', bi('Найдите обратный к 3 по модулю 7.', 'Find the inverse of 3 modulo 7.'), { type: 'number', value: '5', exact: true, mistakes: [{ id: 'neg', answer: '4', why: bi('4 — это −3: 3 + 4 = 7 ≡ 0. Обратный должен давать 1 в произведении: 3·5 = 15 ≡ 1.', '4 is −3: 3 + 4 = 7 ≡ 0. The inverse must give 1 in a product: 3·5 = 15 ≡ 1.') }] }, { concepts: ['csmath.modular-inverse'] }),
      mcq(
        'csmath.inverse-group-field.s1',
        bi('У какого числа нет обратного по модулю 15?', 'Which number has no inverse modulo 15?'),
        options(
          bi('6', '6'),
          [bi('7', '7'), bi('НОД(7, 15) = 1, и 7·13 = 91 ≡ 1 (mod 15).', 'gcd(7, 15) = 1, and 7·13 = 91 ≡ 1 (mod 15).')],
          [bi('14', '14'), bi('14 ≡ −1, и 14·14 = 196 ≡ 1 (mod 15).', '14 ≡ −1, and 14·14 = 196 ≡ 1 (mod 15).')],
        ),
        { concepts: ['csmath.modular-inverse'] },
      ),
    ]),
    task({ id: 'inverse-small', title: bi('Обратный по простому модулю', 'The inverse modulo a prime'), prompt: bi('Найдите обратный к {a} по модулю {n}: число x от 1 до {n} − 1, для которого {a}·x ≡ 1 (mod {n}).', 'Find the inverse of {a} modulo {n}: the number x from 1 to {n} − 1 with {a}·x ≡ 1 (mod {n}).'), gen: G.inverseSmall }),
    task({ id: 'linear-cong', title: bi('Линейное сравнение', 'A linear congruence'), prompt: bi('Решите {a}·x ≡ {b} (mod {p}): найдите x от 0 до {p} − 1.', 'Solve {a}·x ≡ {b} (mod {p}): find x from 0 to {p} − 1.'), gen: G.linearCong }),
    text(
      'structure',
      'Остатки по модулю n, у которых есть обратный, обладают тремя свойствами. Произведение двух обратимых обратимо: обратный к a·b — это произведение их обратных. Среди них есть единица, которая ничего не меняет при умножении. И у каждого есть обратный. Вместе с ассоциативностью умножения это определение **[[csmath.group|группы]]**: множество с операцией, где операция ассоциативна, есть нейтральный элемент и у каждого элемента есть обратный. Группы встретятся снова: на них держатся обмен ключами в модуле 7 и симметрии в линейной алгебре.\n\nЕсли модуль p простой, НОД(a, p) = 1 для любого a от 1 до p − 1, и обратный есть у каждого ненулевого остатка. Тогда остатки по модулю p можно складывать, вычитать, умножать и делить на ненулевое, и все привычные правила алгебры выполняются. Такую систему называют полем, а остатки по простому модулю — **[[csmath.field-zp|полем вычетов]]** и обозначают Z_p. В поле линейное уравнение a·x = b с a ≠ 0 всегда имеет ровно одно решение, как и в обычных числах.',
      'The remainders modulo n that have an inverse have three properties. The product of two of them has an inverse too: the inverse of a·b is the product of their inverses. Among them is a one, which changes nothing in a product. And each of them has an inverse. Together with the associativity of multiplication this is the definition of a **[[csmath.group|group]]**: a set with an operation that is associative, has a neutral element and gives every element an inverse. Groups will come back: key exchange in module 7 and symmetries in linear algebra rest on them.\n\nIf the modulus p is prime, gcd(a, p) = 1 for every a from 1 to p − 1, and every nonzero remainder has an inverse. Then the remainders modulo p can be added, subtracted, multiplied and divided by a nonzero one, and all the usual rules of algebra hold. Such a system is called a field, and the remainders modulo a prime are called the **[[csmath.field-zp|field of residues]]**, written Z_p. In a field a linear equation a·x = b with a ≠ 0 always has exactly one solution, as with ordinary numbers.',
    ),
    check('tries-2', [
      math('csmath.inverse-group-field.s3', bi('Сколько остатков от 1 до 11 обратимы по модулю 12?', 'How many remainders from 1 to 11 have an inverse modulo 12?'), { type: 'number', value: '4', exact: true, mistakes: [{ id: 'all', answer: '11', why: bi('Все ненулевые обратимы только при простом модуле. 12 составное: обратимы лишь 1, 5, 7 и 11.', 'All nonzero ones have an inverse only for a prime modulus. 12 is composite: only 1, 5, 7 and 11 have one.') }] }, { concepts: ['csmath.modular-inverse'] }),
      mcq(
        'csmath.inverse-group-field.s4',
        bi('Сколько решений имеет 4x ≡ 2 (mod 6) среди x = 0, 1, …, 5?', 'How many solutions does 4x ≡ 2 (mod 6) have among x = 0, 1, …, 5?'),
        options(
          bi('Два: x = 2 и x = 5', 'Two: x = 2 and x = 5'),
          [bi('Ни одного: у 4 нет обратного', 'None: 4 has no inverse'), bi('Обратного нет, но решения есть: 4·2 = 8 ≡ 2 и 4·5 = 20 ≡ 2.', 'There is no inverse, but there are solutions: 4·2 = 8 ≡ 2 and 4·5 = 20 ≡ 2.')],
          [bi('Одно, как в поле', 'One, as in a field'), bi('6 не простое, и остатки по модулю 6 не поле; решений два.', '6 is not prime, and the remainders modulo 6 are not a field; there are two solutions.')],
        ),
        { concepts: ['csmath.field-zp'] },
      ),
    ]),
    task({ id: 'no-inverse', title: bi('Необратимые числа', 'Numbers without an inverse'), prompt: bi('Какие из чисел {list} не имеют обратного по модулю {n}? Запишите их множеством в фигурных скобках через запятую.', 'Which of the numbers {list} have no inverse modulo {n}? Write them as a set in curly brackets, separated by commas.'), gen: G.noInverse }),
    proof('prove-inv', INV_IFF.steps, bi('Когда существует обратный', 'When the inverse exists'), bi('Докажите по шагам: обратный к a по модулю n есть тогда и только тогда, когда НОД(a, n) = 1. У каждого шага укажите, на что он опирается.', 'Prove step by step: a has an inverse modulo n if and only if gcd(a, n) = 1. For each step say what it rests on.')),
    quiz('exit', [
      mcq(
        'csmath.inverse-group-field.exit',
        bi('Почему по простому модулю p сравнение a·x ≡ b с a ≢ 0 всегда имеет ровно одно решение среди 0, …, p − 1?', 'Why does a·x ≡ b with a ≢ 0 always have exactly one solution among 0, …, p − 1 modulo a prime p?'),
        options(
          [bi('У a есть обратный, и x ≡ a⁻¹·b', 'a has an inverse, and x ≡ a⁻¹·b'), bi('НОД(a, p) = 1, поэтому обратный существует; умножив на него, получаем единственный остаток x.', 'gcd(a, p) = 1, so the inverse exists; multiplying by it gives a single remainder x.')],
          [bi('Потому что p нечётное', 'Because p is odd'), bi('Дело не в чётности: 2 тоже простое, и по модулю 2 решение тоже единственно; по модулю 9 оно бывает не единственным.', 'Parity is not the point: 2 is prime too, and modulo 2 the solution is unique as well; modulo 9 it may not be unique.')],
          [bi('Потому что b меньше p', 'Because b is less than p'), bi('По составному модулю b тоже меньше модуля, но решений может не быть или быть несколько.', 'With a composite modulus b is less than the modulus too, but there may be no solutions or several.')],
        ),
        { concepts: ['csmath.field-zp', 'csmath.modular-inverse'], explain: bi('Следующий урок продолжит таблицу: если умножать одно и то же обратимое число на себя, степени по кругу вернутся к единице.', 'The next lesson continues the table: if the same number with an inverse is multiplied by itself, the powers come back round to one.') },
      ),
    ]),
  ],
};
