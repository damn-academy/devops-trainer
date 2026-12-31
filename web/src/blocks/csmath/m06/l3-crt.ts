// Lessons 6.5 «Китайская теорема об остатках» and 6.6 «Хеширование по
// модулю». Lesson 6.6 closes the working problem of the module (1000
// buckets, keys multiples of 8) and uses no probability: the probabilistic
// side of hashing belongs to module 11 and is left out.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check, NTS } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import * as G from './problems/gen';
import { BUCKETS, CRT_UNIQUE } from './proofs';

export const CRT: Lesson = {
  id: 'csmath.chinese-remainder',
  block: 'csmath',
  title: bi('Китайская теорема об остатках', 'The Chinese remainder theorem'),
  summary: bi(
    'Вы водите фишку по таблице остатков и видите, что при модулях без общих делителей она обходит все клетки. Затем вы восстанавливаете число по его остаткам, доказываете, что ответ единственный, и решаете задачу из китайского трактата, которой больше полутора тысяч лет.',
    'You move a token across a table of remainders and see that for moduli with no common divisors it visits every cell. Then you recover a number from its remainders, prove that the answer is unique and solve a problem from a Chinese treatise more than fifteen hundred years old.',
  ),
  introduces: ['csmath.crt'],
  uses: ['csmath.congruence', 'csmath.modular-inverse', 'csmath.gcd', 'csmath.lcm', 'csmath.euler-phi', 'csmath.direct-proof'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, NTS.sunzi, S.levin),
  sections: [
    text(
      'hook',
      'Задача 26 третьей главы китайского трактата «Сунь-цзы суань цзин» звучит так: есть предметы, число которых неизвестно; если считать их тройками, остаётся 2, если пятёрками — 3, если семёрками — 2. Сколько предметов? Тот же вопрос возникает в информатике: если число известно лишь по остаткам от деления на несколько модулей, можно ли восстановить его целиком и однозначно? Модель ниже показывает, когда это возможно.',
      'Problem 26 of chapter 3 of the Chinese treatise Sunzi Suanjing reads: there are things whose number is unknown; counted by threes, 2 are left; counted by fives, 3 are left; counted by sevens, 2 are left. How many things are there? The same question comes up in computer science: if a number is known only by its remainders on division by several moduli, can it be recovered in full and uniquely? The model below shows when this is possible.',
      'hook',
    ),
    model(
      'torus',
      'csmath.m06.torus',
      bi(
        'Ручки «Строк m» и «Столбцов n» задают размер таблицы. Кнопки шагов ведут фишку: число k стоит в клетке (k mod m, k mod n). Кнопки действий ставят таблицы 3 × 5 и 4 × 6. Режим поломки двигает фишку на два столбца за шаг. Когда вы выберете 4 × 6, модель спросит, сколько клеток обойдёт фишка.',
        'The Rows m and Columns n knobs set the size of the table. The step buttons move the token: the number k stands in the cell (k mod m, k mod n). The action buttons set the 3 × 5 and 4 × 6 tables. The break mode moves the token two columns per step. When you choose 4 × 6, the model asks how many cells the token will visit.',
      ),
    ),
    text(
      'what',
      'В таблице 3 × 5 фишка обходит все 15 клеток, прежде чем вернуться в начало: каждая пара остатков (r, s) встречается ровно у одного числа от 0 до 14. В таблице 4 × 6 фишка возвращается уже через 12 шагов, и половина клеток остаётся пустой: число не может давать остаток 1 при делении на 4 и остаток 2 при делении на 6, потому что тогда оно было бы одновременно нечётным и чётным.\n\n**[[csmath.crt|Китайская теорема об остатках]]**: если НОД(m, n) = 1, то для любых остатков r и s система x ≡ r (mod m), x ≡ s (mod n) имеет решение, и оно единственно по модулю m·n. Единственность следует из того, что разность двух решений делится и на m, и на n, а при НОД(m, n) = 1 — и на их произведение. Существование следует из подсчёта: m·n чисел от 0 до mn − 1 дают попарно разные пары остатков, а всего пар как раз m·n, значит, каждая пара встречается. Теорема переносится на любое число попарно взаимно простых модулей.',
      'In the 3 × 5 table the token visits all 15 cells before returning to the start: every pair of remainders (r, s) belongs to exactly one number from 0 to 14. In the 4 × 6 table the token is back after only 12 steps, and half the cells stay empty: a number cannot leave the remainder 1 on division by 4 and the remainder 2 on division by 6, because it would then be odd and even at once.\n\n**[[csmath.crt|The Chinese remainder theorem]]**: if gcd(m, n) = 1, then for any remainders r and s the system x ≡ r (mod m), x ≡ s (mod n) has a solution, and it is unique modulo m·n. Uniqueness follows because the difference of two solutions is divisible by both m and n, and with gcd(m, n) = 1 by their product as well. Existence follows by counting: the m·n numbers from 0 to mn − 1 give pairwise different pairs of remainders, and there are exactly m·n pairs, so every pair occurs. The theorem extends to any number of pairwise coprime moduli.',
    ),
    text(
      'example',
      'Решение можно не искать перебором. Решим x ≡ 2 (mod 3), x ≡ 3 (mod 5). Первое сравнение означает x = 2 + 3t. Подставим во второе: 2 + 3t ≡ 3, то есть 3t ≡ 1 (mod 5). Обратный к 3 по модулю 5 равен 2, поэтому t ≡ 2, и x = 2 + 3·2 = 8. Проверка: 8 = 3·2 + 2 = 5·1 + 3. Все решения — 8, 23, 38, …, то есть x ≡ 8 (mod 15).\n\nТеперь задача Сунь-цзы. Добавим третье сравнение x ≡ 2 (mod 7) к найденному x ≡ 8 (mod 15): x = 8 + 15u, и 8 + 15u ≡ 2 (mod 7), то есть 1 + u ≡ 2 и u ≡ 1. Ответ: x = 23, и все решения отличаются на кратные 105. Сам трактат решает задачу иначе: остаток по 3 умножают на 70, по 5 — на 21, по 7 — на 15, складывают и вычитают кратные 105. Здесь 70·2 + 21·3 + 15·2 = 233 = 105·2 + 23. Множители выбраны так, что 70 ≡ 1 (mod 3) и делится на 5 и 7, 21 ≡ 1 (mod 5) и делится на 3 и 7, 15 ≡ 1 (mod 7) и делится на 3 и 5.',
      'The solution need not be found by trial. Let us solve x ≡ 2 (mod 3), x ≡ 3 (mod 5). The first congruence means x = 2 + 3t. Substitute into the second: 2 + 3t ≡ 3, that is, 3t ≡ 1 (mod 5). The inverse of 3 modulo 5 is 2, so t ≡ 2, and x = 2 + 3·2 = 8. A check: 8 = 3·2 + 2 = 5·1 + 3. All solutions are 8, 23, 38, …, that is, x ≡ 8 (mod 15).\n\nNow the problem of Sunzi. Add the third congruence x ≡ 2 (mod 7) to x ≡ 8 (mod 15) found above: x = 8 + 15u, and 8 + 15u ≡ 2 (mod 7), that is, 1 + u ≡ 2 and u ≡ 1. The answer: x = 23, and all solutions differ by multiples of 105. The treatise itself solves the problem differently: the remainder by 3 is multiplied by 70, by 5 by 21, by 7 by 15, the products are added and multiples of 105 are subtracted. Here 70·2 + 21·3 + 15·2 = 233 = 105·2 + 23. The multipliers are chosen so that 70 ≡ 1 (mod 3) and is divisible by 5 and 7, 21 ≡ 1 (mod 5) and is divisible by 3 and 7, and 15 ≡ 1 (mod 7) and is divisible by 3 and 5.',
    ),
    check('tries', [
      math('csmath.chinese-remainder.s0', bi('Найдите наименьшее x ≥ 0, для которого x ≡ 1 (mod 4) и x ≡ 2 (mod 3).', 'Find the smallest x ≥ 0 with x ≡ 1 (mod 4) and x ≡ 2 (mod 3).'), { type: 'number', value: '5', exact: true, mistakes: [{ id: 'sum', answer: '3', why: bi('3 = 1 + 2, но 3 при делении на 4 даёт остаток 3, а нужен 1.', '3 = 1 + 2, but 3 leaves the remainder 3 on division by 4, while 1 is needed.') }] }, { concepts: ['csmath.crt'] }),
      mcq(
        'csmath.chinese-remainder.s1',
        bi('Есть ли решение у системы x ≡ 1 (mod 6), x ≡ 2 (mod 4)?', 'Does the system x ≡ 1 (mod 6), x ≡ 2 (mod 4) have a solution?'),
        options(
          bi('Нет: первое требует нечётного x, второе — чётного', 'No: the first requires an odd x, the second an even one'),
          [bi('Да, единственное по модулю 24', 'Yes, unique modulo 24'), bi('Теорема требует НОД(6, 4) = 1, а он равен 2; здесь остатки по 2 противоречат друг другу.', 'The theorem requires gcd(6, 4) = 1, but it is 2; here the remainders by 2 contradict each other.')],
          [bi('Да, x = 2', 'Yes, x = 2'), bi('2 при делении на 6 даёт остаток 2, а не 1.', '2 leaves the remainder 2 on division by 6, not 1.')],
        ),
        { concepts: ['csmath.crt'] },
      ),
    ]),
    task({ id: 'crt-two', title: bi('Система из двух сравнений', 'A system of two congruences'), prompt: bi('Найдите наименьшее x ≥ 0, для которого x ≡ {r1} (mod {m1}) и x ≡ {r2} (mod {m2}).', 'Find the smallest x ≥ 0 with x ≡ {r1} (mod {m1}) and x ≡ {r2} (mod {m2}).'), gen: G.crtTwo }),
    check('tries-2', [
      math('csmath.chinese-remainder.s3', bi('Сколько чисел от 0 до 104 дают остатки 1, 2 и 3 при делении на 3, 5 и 7 соответственно?', 'How many numbers from 0 to 104 leave the remainders 1, 2 and 3 on division by 3, 5 and 7 respectively?'), { type: 'number', value: '1', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('3·5·7 = 105, и по теореме решение единственно по модулю 105: среди 0, …, 104 оно ровно одно (это 52).', '3·5·7 = 105, and by the theorem the solution is unique modulo 105: among 0, …, 104 there is exactly one (it is 52).') }] }, { concepts: ['csmath.crt'] }),
      mcq(
        'csmath.chinese-remainder.s4',
        bi('Задание по расписанию запускается каждые 6 часов начиная с 2 часов ночи, другое — каждые 4 часа начиная с 1 часа ночи. Совпадут ли когда-нибудь их запуски?', 'A scheduled job runs every 6 hours starting at 2 a.m., and another runs every 4 hours starting at 1 a.m. Will their runs ever coincide?'),
        options(
          bi('Никогда: первое запускается в чётные часы, второе — в нечётные', 'Never: the first runs at even hours, the second at odd ones'),
          [bi('Да, через 12 часов', 'Yes, after 12 hours'), bi('12 = НОК(6, 4), но это период повторения, а не момент совпадения; остатки по 2 у моментов запуска разные.', '12 = lcm(6, 4), but that is the period of repetition, not a moment of coincidence; the start times have different remainders by 2.')],
          [bi('Да, через 24 часа', 'Yes, after 24 hours'), bi('Через 24 часа первое снова в 2 часа, второе снова в 1 час: совпадения нет.', 'After 24 hours the first is again at 2 and the second again at 1: no coincidence.')],
        ),
        { concepts: ['csmath.crt'] },
      ),
    ]),
    task({ id: 'crt-sunzi', title: bi('Задача Сунь-цзы', 'The problem of Sunzi'), prompt: bi('Найдите наименьшее x ≥ 0, которое даёт остаток {a} при делении на 3, остаток {b} при делении на 5 и остаток {c} при делении на 7.', 'Find the smallest x ≥ 0 that leaves the remainder {a} on division by 3, the remainder {b} on division by 5 and the remainder {c} on division by 7.'), gen: G.crtSunzi }),
    ...history(
      'history',
      bi('Сунь-цзы и Цинь Цзюшао', 'Sunzi and Qin Jiushao'),
      bi('Задача о предметах, которые считают тройками, пятёрками и семёрками, есть в трактате «Сунь-цзы суань цзин»; его датируют III–V веками, а общий метод дал Цинь Цзюшао в 1247 году.', 'The problem of things counted by threes, fives and sevens is in the treatise Sunzi Suanjing, dated to the 3rd–5th centuries; Qin Jiushao gave the general method in 1247.'),
      bi(
        'Об авторе трактата «Сунь-цзы суань цзин» («Математический канон Сунь-цзы») почти ничего не известно, и его не следует путать с автором «Искусства войны». Датировка спорна: историки относят текст к III–V векам. Задача 26 третьей главы — та самая, что открывает урок, с ответом 23 и с множителями 70, 21 и 15. Общий способ для любых модулей описал Цинь Цзюшао в трактате «Математика в девяти разделах» в 1247 году. В Европе общее доказательство дал Гаусс в «Арифметических исследованиях» 1801 года.',
        'Almost nothing is known about the author of the Sunzi Suanjing (“The Mathematical Classic of Sunzi”), who should not be confused with the author of The Art of War. The dating is disputed: historians place the text in the 3rd to 5th centuries. Problem 26 of chapter 3 is the very one that opens the lesson, with the answer 23 and the multipliers 70, 21 and 15. Qin Jiushao described a general method for any moduli in his Mathematical Treatise in Nine Sections in 1247. In Europe Gauss gave a general proof in the Disquisitiones Arithmeticae of 1801.',
      ),
    ),
    proof('prove-unique', CRT_UNIQUE.steps, bi('Решение единственно', 'The solution is unique'), bi('Докажите по шагам: если НОД(m, n) = 1 и x ≡ y по модулям m и n, то x ≡ y (mod m·n). У каждого шага укажите, на что он опирается.', 'Prove step by step: if gcd(m, n) = 1 and x ≡ y modulo m and modulo n, then x ≡ y (mod m·n). For each step say what it rests on.')),
    ...only(
      ['experienced'],
      text(
        'why',
        'Теорема позволяет заменить вычисление по большому модулю m·n двумя вычислениями по модулям m и n и собрать ответ в конце. Числа вдвое короче, а умножение длинных чисел дорожает быстрее, чем растёт их длина, поэтому такая замена ускоряет работу с большими модулями. В модуле 7 этот приём ускорит самую дорогую операцию с ключом из двух простых множителей.',
        'The theorem lets a computation modulo a large m·n be replaced by two computations modulo m and n, with the answer assembled at the end. The numbers are half as long, and multiplying long numbers gets dearer faster than their length grows, so the replacement speeds up work with large moduli. In module 7 this trick will speed up the most expensive operation with a key made of two prime factors.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.chinese-remainder.exit',
        bi('Почему в таблице 3 × 5 фишка обходит все 15 клеток, а в таблице 4 × 6 — только 12 из 24?', 'Why does the token visit all 15 cells in the 3 × 5 table but only 12 of 24 in the 4 × 6 table?'),
        options(
          [bi('Фишка возвращается через НОК(m, n) шагов, а НОК(3, 5) = 15, НОК(4, 6) = 12', 'The token returns after lcm(m, n) steps, and lcm(3, 5) = 15, lcm(4, 6) = 12'), bi('Фишка снова в (0, 0), когда k делится на m и на n. При НОД = 1 НОК равен m·n, и все клетки заняты.', 'The token is back at (0, 0) when k is divisible by m and n. With gcd = 1 the lcm equals m·n, and all cells are taken.')],
          [bi('Потому что 24 чётное', 'Because 24 is even'), bi('Таблица 2 × 5 тоже чётного размера, но обходится целиком: важен НОД модулей.', 'A 2 × 5 table also has an even size but is visited in full: what matters is the gcd of the moduli.')],
          [bi('Потому что 3 и 5 простые', 'Because 3 and 5 are prime'), bi('Простота не нужна: таблица 4 × 9 обходится целиком, хотя ни 4, ни 9 не простые.', 'Primality is not needed: a 4 × 9 table is visited in full, although neither 4 nor 9 is prime.')],
        ),
        { concepts: ['csmath.crt'], explain: bi('Та же картина с пустыми клетками вернётся в следующем уроке: ключи с общим делителем заполнят лишь часть корзин таблицы.', 'The same picture with empty cells comes back in the next lesson: keys with a common divisor fill only some of the buckets of a table.') },
      ),
    ]),
  ],
};

export const HASHING: Lesson = {
  id: 'csmath.modular-hashing',
  block: 'csmath',
  title: bi('Хеширование по модулю', 'Modular hashing'),
  summary: bi(
    'Вы бросаете ключи в корзины таблицы и видите, как общий делитель шага ключей и размера таблицы оставляет корзины пустыми. Затем вы решаете рабочую задачу модуля, доказываете, какие корзины заняты, и считаете хеш строки по модулю схемой Горнера.',
    'You drop keys into the buckets of a table and see how a common divisor of the key step and the table size leaves buckets empty. Then you solve the working problem of the module, prove which buckets are taken and compute the hash of a string modulo a prime with Horner’s scheme.',
  ),
  introduces: ['csmath.hash-modular'],
  uses: ['csmath.congruence', 'csmath.modular-arithmetic', 'csmath.modular-inverse', 'csmath.gcd', 'csmath.prime', 'csmath.crt', 'csmath.binary'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, NTS.algs4hash),
  sections: [
    text(
      'hook',
      'Пора вернуться к рабочей задаче модуля. Таблица из 1000 корзин, номер корзины — ключ mod 1000, и все ключи кратны 8. Записи скопились в части корзин, поиск замедлился. Модель ниже бросает ключи 0, s, 2s, … в таблицу на m корзин; начните с m = 1000 и шага 8.',
      'Time to return to the working problem of the module. A table of 1000 buckets, the bucket number is key mod 1000, and all keys are multiples of 8. The records have piled up in some of the buckets, and lookups have slowed down. The model below drops the keys 0, s, 2s, … into a table of m buckets; start with m = 1000 and step 8.',
      'hook',
    ),
    model(
      'buckets',
      'csmath.m06.buckets',
      bi(
        'Ручка «Корзин m» выбирает размер таблицы, ручка «Шаг ключей s» — шаг, с которым идут ключи. Кнопки шагов бросают ключи порциями. Справа счётчик занятых корзин и НОД шага и размера. Режим поломки увеличивает таблицу до ближайшей степени двойки. Когда вы переключите m на 1009, модель спросит, сколько корзин займут ключи.',
        'The Buckets m knob chooses the size of the table, and the Step of the keys s knob chooses the step of the keys. The step buttons drop the keys in portions. On the right are the count of taken buckets and the gcd of the step and the size. The break mode grows the table to the nearest power of two. When you switch m to 1009, the model asks how many buckets the keys will take.',
      ),
    ),
    text(
      'what',
      'Функцию, которая по ключу вычисляет номер корзины, называют хеш-функцией, а сам способ хранения — хешированием. **[[csmath.hash-modular|Хеш-функция по модулю]]** берёт h(k) = k mod m, где m — число корзин. Два ключа с одним номером корзины образуют коллизию, и поиск в такой корзине идёт перебором. Поэтому хорошая хеш-функция раскладывает ключи по корзинам равномерно.\n\nМодель показала, что ключи с шагом s занимают ровно m / НОД(s, m) корзин. Номер корзины ключа k·s делится на d = НОД(s, m), потому что k·s и m делятся на d; это вы докажете сами. Обратно, каждая корзина с номером, кратным d, занята: s/d обратимо по модулю m/d, и ключи k·s при k от 0 до m/d − 1 дают все кратные d остатки. Для рабочей задачи НОД(8, 1000) = 8, поэтому заняты 1000 / 8 = 125 корзин из 1000, и в каждой занятой корзине в 8 раз больше записей, чем могло бы быть.',
      'A function that computes a bucket number from a key is called a hash function, and this way of storing data is called hashing. A **[[csmath.hash-modular|modular hash function]]** takes h(k) = k mod m, where m is the number of buckets. Two keys with the same bucket number form a collision, and a lookup in such a bucket goes through its records one by one. So a good hash function spreads keys over the buckets evenly.\n\nThe model showed that keys with step s take exactly m / gcd(s, m) buckets. The bucket number of the key k·s is divisible by d = gcd(s, m), because k·s and m are divisible by d; you will prove this yourself. Conversely, every bucket whose number is a multiple of d is taken: s/d has an inverse modulo m/d, and the keys k·s for k from 0 to m/d − 1 give all remainders that are multiples of d. For the working problem gcd(8, 1000) = 8, so 1000 / 8 = 125 buckets of 1000 are taken, and each taken bucket holds 8 times as many records as it could.',
    ),
    text(
      'example',
      'Как это исправить? Нужен размер таблицы, у которого нет общих делителей с шагом ключей. Шаг заранее неизвестен, поэтому размер берут простым: простое число 1009 не делится на 8, НОД(8, 1009) = 1, и ключи с шагом 8 займут все 1009 корзин. Такой совет дают Седжвик и Уэйн в учебнике «Алгоритмы»: при хешировании делением размер массива берут простым.\n\nСтепень двойки — худший выбор. Остаток от деления на 2¹⁰ = 1024 — это младшие 10 битов ключа, и если ключи кратны 8, их младшие 3 бита всегда нули: заняты только 128 корзин из 1024. Если таблица растёт удвоением, её размер всегда степень двойки, и такую таблицу нужно дополнительно защищать, перемешивая биты ключа перед взятием остатка.\n\nСтроки тоже хешируют по модулю. Строку c₀c₁…cₖ₋₁ читают как число в системе с основанием B и берут остаток: h = (c₀·Bᵏ⁻¹ + c₁·Bᵏ⁻² + … + cₖ₋₁) mod p. Считают по схеме Горнера: h ← (B·h + cᵢ) mod p для каждого символа, и числа не превышают B·p. Для строки «cat» с кодами символов 99, 97, 116, основанием 31 и p = 101: h = 99, затем (31·99 + 97) mod 101 = 3166 mod 101 = 35, затем (31·35 + 116) mod 101 = 1201 mod 101 = 90.',
      'How can this be fixed? We need a table size that shares no divisor with the key step. The step is not known in advance, so the size is taken prime: the prime 1009 is not divisible by 8, gcd(8, 1009) = 1, and keys with step 8 take all 1009 buckets. Sedgewick and Wayne give this advice in the textbook Algorithms: for hashing by division, the array size is taken prime.\n\nA power of two is the worst choice. The remainder on division by 2¹⁰ = 1024 is the lowest 10 bits of the key, and if the keys are multiples of 8, their lowest 3 bits are always zeros: only 128 buckets of 1024 are taken. If a table grows by doubling, its size is always a power of two, and such a table needs extra protection by mixing the bits of the key before taking the remainder.\n\nStrings are hashed modulo a prime too. A string c₀c₁…cₖ₋₁ is read as a number in base B and its remainder is taken: h = (c₀·Bᵏ⁻¹ + c₁·Bᵏ⁻² + … + cₖ₋₁) mod p. It is computed by Horner’s scheme: h ← (B·h + cᵢ) mod p for each character, and the numbers never exceed B·p. For the string “cat” with character codes 99, 97, 116, base 31 and p = 101: h = 99, then (31·99 + 97) mod 101 = 3166 mod 101 = 35, then (31·35 + 116) mod 101 = 1201 mod 101 = 90.',
    ),
    check('tries', [
      math('csmath.modular-hashing.s0', bi('Ключи кратны 6, таблица на 100 корзин, номер корзины — ключ mod 100. Сколько корзин будет занято?', 'The keys are multiples of 6, the table has 100 buckets, and the bucket number is key mod 100. How many buckets will be taken?'), { type: 'number', value: '50', exact: true, mistakes: [{ id: 'div', answer: '16', why: bi('Ключи не кончаются на первом круге: НОД(6, 100) = 2, и заняты 100 / 2 = 50 корзин, все чётные.', 'The keys do not stop after the first round: gcd(6, 100) = 2, and 100 / 2 = 50 buckets are taken, all the even ones.') }] }, { concepts: ['csmath.hash-modular'] }),
      mcq(
        'csmath.modular-hashing.s1',
        bi('Какой размер таблицы лучше всего для ключей, шаг которых заранее неизвестен?', 'Which table size is best for keys whose step is not known in advance?'),
        options(
          bi('Простое число, например 1009', 'A prime, for example 1009'),
          [bi('1024, степень двойки', '1024, a power of two'), bi('Любой чётный шаг займёт не больше половины корзин, а шаг 8 — восьмую часть.', 'Any even step takes at most half the buckets, and step 8 takes an eighth.')],
          [bi('1000, круглое число', '1000, a round number'), bi('1000 = 2³·5³: шаги, кратные 2 или 5, оставят корзины пустыми.', '1000 = 2³·5³: steps that are multiples of 2 or 5 leave buckets empty.')],
        ),
        { concepts: ['csmath.hash-modular'] },
      ),
    ]),
    task({ id: 'buckets-used', title: bi('Занятые корзины', 'Taken buckets'), prompt: bi('Ключи кратны {s}, таблица на {m} корзин, номер корзины — ключ mod {m}. Сколько корзин займут ключи, если их очень много?', 'The keys are multiples of {s}, the table has {m} buckets, and the bucket number is key mod {m}. How many buckets will the keys take if there are very many of them?'), gen: G.bucketsUsed }),
    check('tries-2', [
      math('csmath.modular-hashing.s3', bi('Посчитайте хеш строки «act» по схеме Горнера с основанием 31 и модулем 101. Коды символов: a = 97, c = 99, t = 116.', 'Compute the hash of the string “act” by Horner’s scheme with base 31 and modulus 101. Character codes: a = 97, c = 99, t = 116.'), { type: 'number', value: '48', exact: true, mistakes: [{ id: 'cat', answer: '90', why: bi('90 — хеш строки «cat». Порядок символов важен: начните с 97, затем (31·97 + 99) mod 101, затем добавьте 116.', '90 is the hash of “cat”. The order of characters matters: start with 97, then (31·97 + 99) mod 101, then add 116.') }] }, { concepts: ['csmath.hash-modular'] }),
      mcq(
        'csmath.modular-hashing.s4',
        bi('Таблица на 1009 корзин выросла удвоением до 2018 корзин. Ключи кратны 8. Сколько корзин теперь занято?', 'A table of 1009 buckets has doubled to 2018 buckets. The keys are multiples of 8. How many buckets are taken now?'),
        options(
          bi('1009: НОД(8, 2018) = 2', '1009: gcd(8, 2018) = 2'),
          [bi('Все 2018', 'All 2018'), bi('2018 = 2·1009 чётное, и чётные ключи попадают только в чётные корзины.', '2018 = 2·1009 is even, and even keys land only in even buckets.')],
          [bi('252', '252'), bi('Так было бы при НОД 8; но 2018 делится на 2 и не делится на 4.', 'That would be with gcd 8; but 2018 is divisible by 2 and not by 4.')],
        ),
        { concepts: ['csmath.hash-modular'] },
      ),
    ]),
    proof('prove-buckets', BUCKETS.blocks, bi('Какие корзины заняты', 'Which buckets are taken'), bi('Соберите из блоков доказательство того, что номер каждой занятой корзины делится на НОД(s, m). Одна строка лишняя.', 'Assemble from blocks the proof that the number of every bucket taken is divisible by gcd(s, m). One line is extra.')),
    ...only(
      ['experienced'],
      text(
        'python',
        'Встроенная функция `hash` в Python для небольших целых чисел возвращает само число, поэтому словарь с ключами 0, 8, 16, … полагается не на остаток от деления на размер, а на собственное перемешивание битов при поиске свободного места. Хеш строк в Python по умолчанию зависит от случайного значения, выбранного при запуске интерпретатора, чтобы злоумышленник не мог заранее подобрать ключи с одинаковым номером корзины.',
        'Python’s built-in `hash` returns the number itself for small integers, so a dictionary with the keys 0, 8, 16, … relies not on the remainder by its size but on its own mixing of bits while probing for a free slot. By default the hash of strings in Python depends on a random value chosen when the interpreter starts, so that an attacker cannot pick keys with the same bucket number in advance.',
      ),
    ),
    quiz('exit', [
      math('csmath.modular-hashing.exit', bi('Таблица на 1000 корзин, ключи кратны 8. Сколько корзин займут ключи?', 'A table of 1000 buckets, keys that are multiples of 8. How many buckets will the keys take?'), { type: 'number', value: '125', exact: true, mistakes: [{ id: 'all', answer: '1000', why: bi('Все корзины заняты, только если НОД(8, 1000) = 1, а он равен 8.', 'All buckets are taken only if gcd(8, 1000) = 1, and it is 8.') }, { id: 'eighth', answer: '8', why: bi('8 — это НОД. Заняты корзины 0, 8, 16, …, 992: их 1000 / 8 = 125.', '8 is the gcd. The taken buckets are 0, 8, 16, …, 992: there are 1000 / 8 = 125 of them.') }] }, { concepts: ['csmath.hash-modular', 'csmath.gcd'], explain: bi('Рабочая задача решена: 125 корзин, причина — общий делитель 8, лекарство — простой размер вроде 1009. В итоговом уроке модуля вы соберёте всё вместе.', 'The working problem is solved: 125 buckets, the cause is the common divisor 8, and the cure is a prime size such as 1009. In the final lesson of the module you will put it all together.') }),
    ]),
  ],
};
