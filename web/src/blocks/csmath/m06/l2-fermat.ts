// Lessons 6.3 «Малая теорема Ферма и теорема Эйлера» and 6.4 «Быстрое
// возведение в степень». The lesson 6.3 does not use the words of 6.4
// («возведение в квадрат»), and neither lesson names the cryptography of
// module 7 by its terms.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check, NTS } from '../m05/kit';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import * as G from './problems/gen';
import { FERMAT, POW_LOOP } from './proofs';

export const FERMAT_EULER: Lesson = {
  id: 'csmath.fermat-euler',
  block: 'csmath',
  title: bi('Малая теорема Ферма и теорема Эйлера', 'Fermat’s little theorem and Euler’s theorem'),
  summary: bi(
    'Вы раскладываете цветные бусы по кучкам поворотов и видите, что при простом числе бусин кучки всегда одного размера. Из этого вы получаете малую теорему Ферма, обобщаете её на составной модуль через функцию Эйлера и сокращаете огромные показатели степеней.',
    'You sort coloured necklaces into heaps of rotations and see that with a prime number of beads the heaps always have the same size. From this you get Fermat’s little theorem, generalise it to a composite modulus with Euler’s function and cut huge exponents down to size.',
  ),
  introduces: ['csmath.fermat-little', 'csmath.euler-phi', 'csmath.euler-theorem'],
  uses: ['csmath.congruence', 'csmath.modular-arithmetic', 'csmath.modular-inverse', 'csmath.prime', 'csmath.gcd', 'csmath.direct-proof'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, NTS.golombFermat, NTS.pengelley, NTS.eulerE54),
  sections: [
    text(
      'hook',
      'Какая последняя цифра у 7²⁰²⁷? Последняя цифра — это остаток при делении на 10, и после урока 6.1 его можно считать, беря остаток после каждого умножения. Но умножений всё равно две тысячи. Посмотрим на последние цифры степеней семёрки: 7, 9, 3, 1, 7, 9, 3, 1… Через четыре шага они повторяются, потому что 7⁴ = 2401 ≡ 1 (mod 10). Значит, показатель можно сократить: 2027 = 4·506 + 3, и 7²⁰²⁷ оканчивается так же, как 7³ = 343, то есть на 3. Почему степень возвращается к единице и через сколько шагов? Неожиданный ответ дают ожерелья.',
      'What is the last digit of 7²⁰²⁷? The last digit is the remainder on division by 10, and after lesson 6.1 it can be computed by taking the remainder after every multiplication. But that is still two thousand multiplications. Look at the last digits of the powers of seven: 7, 9, 3, 1, 7, 9, 3, 1… They repeat after four steps, because 7⁴ = 2401 ≡ 1 (mod 10). So the exponent can be cut down: 2027 = 4·506 + 3, and 7²⁰²⁷ ends like 7³ = 343, that is, in 3. Why does the power come back to one, and after how many steps? Necklaces give an unexpected answer.',
      'hook',
    ),
    model(
      'necklace',
      'csmath.m06.necklace',
      bi(
        'Ручка «Бусин в ожерелье» задаёт простое p, ручка «Цветов» — число цветов a. Кнопки шагов сначала показывают все строки бусин, потом одноцветные кольца, потом кучки поворотов. Режим поломки делает число бусин составным. Когда вы выберете три цвета при пяти бусинах, модель спросит, сколько получится кучек.',
        'The Beads in a necklace knob sets a prime p, and the Colours knob sets the number of colours a. The step buttons first show all strings of beads, then the one-colour rings, then the heaps of rotations. The break mode makes the number of beads composite. When you choose three colours with five beads, the model asks how many heaps there will be.',
      ),
    ),
    text(
      'what',
      'Модель доказала теорему, не прибегая к алгебре. Строк из p бусин a цветов aᵖ: цвет каждой бусины выбирают из a независимо от остальных. Одноцветных строк a. Каждую из остальных aᵖ − a строк можно повернуть p способами, и при простом p все p поворотов разные: если бы поворот на k бусин, 0 < k < p, не менял строку, то её не менял бы и поворот на одну бусину, ведь некоторое кратное k даёт остаток 1 при делении на p, а значит, строка была бы одноцветной. Поэтому aᵖ − a строк делятся на кучки ровно по p, и p делит aᵖ − a. Это **[[csmath.fermat-little|малая теорема Ферма]]**: aᵖ ≡ a (mod p). Если a не делится на p, у a есть обратный по модулю p, и, умножив на него, получаем aᵖ⁻¹ ≡ 1 (mod p).\n\nДля составного модуля нужен другой показатель. **[[csmath.euler-phi|Функция Эйлера]]** φ(n) — это количество чисел от 1 до n, у которых нет общих делителей с n, кроме 1; такие числа называют взаимно простыми с n. Например, φ(12) = 4: это 1, 5, 7 и 11, ровно обратимые строки таблицы из урока 6.2. Для простого p φ(p) = p − 1, для произведения двух разных простых φ(p·q) = (p − 1)(q − 1), для степени простого φ(pᵏ) = pᵏ − pᵏ⁻¹. **[[csmath.euler-theorem|Теорема Эйлера]]**: если НОД(a, n) = 1, то a^φ(n) ≡ 1 (mod n). Малая теорема Ферма — её частный случай n = p.',
      'The model proved the theorem without any algebra. There are aᵖ strings of p beads in a colours: the colour of each bead is chosen out of a independently of the others. There are a one-colour strings. Each of the other aᵖ − a strings can be rotated in p ways, and for a prime p all p rotations are different: if a rotation by k beads, 0 < k < p, did not change a string, neither would the rotation by one bead, since some multiple of k leaves the remainder 1 on division by p, and the string would have one colour. So the aᵖ − a strings fall into heaps of exactly p, and p divides aᵖ − a. This is **[[csmath.fermat-little|Fermat’s little theorem]]**: aᵖ ≡ a (mod p). If a is not divisible by p, a has an inverse modulo p, and multiplying by it gives aᵖ⁻¹ ≡ 1 (mod p).\n\nA composite modulus needs another exponent. **[[csmath.euler-phi|Euler’s function]]** φ(n) is the number of integers from 1 to n that share no divisor with n other than 1; such numbers are called coprime to n. For example, φ(12) = 4: these are 1, 5, 7 and 11, exactly the rows with a one in the table from lesson 6.2. For a prime p, φ(p) = p − 1; for a product of two different primes, φ(p·q) = (p − 1)(q − 1); for a prime power, φ(pᵏ) = pᵏ − pᵏ⁻¹. **[[csmath.euler-theorem|Euler’s theorem]]**: if gcd(a, n) = 1, then a^φ(n) ≡ 1 (mod n). Fermat’s little theorem is its special case n = p.',
    ),
    text(
      'example',
      'Найдём 3¹⁰⁰ mod 7. Число 7 простое, 3 на него не делится, поэтому 3⁶ ≡ 1 (mod 7). 100 = 6·16 + 4, и 3¹⁰⁰ = (3⁶)¹⁶·3⁴ ≡ 1·81 ≡ 4 (mod 7). Показатель сократили по модулю p − 1 = 6, а не по модулю 7.\n\nТеперь вернёмся к 7²⁰²⁷ mod 10. Модуль 10 составной, φ(10) = (2 − 1)(5 − 1) = 4, и НОД(7, 10) = 1, поэтому 7⁴ ≡ 1 (mod 10), как мы и видели. Показатель сокращаем по модулю 4: 2027 ≡ 3, ответ 7³ = 343 ≡ 3. Если же НОД(a, n) > 1, теорема ничего не обещает: все степени 6 оканчиваются на 6, и ни одна не сравнима с 1 по модулю 10.\n\nОбратная теорема неверна. 2³⁴⁰ ≡ 1 (mod 341), хотя 341 = 11·31 составное. Поэтому тест Ферма, который проверяет aⁿ⁻¹ ≡ 1, может доказать, что число составное, но не может доказать, что оно простое.',
      'Let us find 3¹⁰⁰ mod 7. The number 7 is prime and 3 is not divisible by it, so 3⁶ ≡ 1 (mod 7). 100 = 6·16 + 4, and 3¹⁰⁰ = (3⁶)¹⁶·3⁴ ≡ 1·81 ≡ 4 (mod 7). The exponent was reduced modulo p − 1 = 6, not modulo 7.\n\nNow back to 7²⁰²⁷ mod 10. The modulus 10 is composite, φ(10) = (2 − 1)(5 − 1) = 4, and gcd(7, 10) = 1, so 7⁴ ≡ 1 (mod 10), as we saw. The exponent is reduced modulo 4: 2027 ≡ 3, and the answer is 7³ = 343 ≡ 3. If gcd(a, n) > 1, the theorem promises nothing: all powers of 6 end in 6, and none is congruent to 1 modulo 10.\n\nThe converse is false. 2³⁴⁰ ≡ 1 (mod 341), although 341 = 11·31 is composite. So the Fermat test, which checks aⁿ⁻¹ ≡ 1, can prove that a number is composite but cannot prove that it is prime.',
    ),
    check('tries', [
      math('csmath.fermat-euler.s0', bi('Найдите 2¹⁰⁰ mod 11.', 'Find 2¹⁰⁰ mod 11.'), { type: 'number', value: '1', exact: true, mistakes: [{ id: 'mod11', answer: '2', why: bi('Показатель сокращают по модулю 10, а не 11: 2¹⁰ ≡ 1, и 100 делится на 10.', 'The exponent is reduced modulo 10, not 11: 2¹⁰ ≡ 1, and 100 is divisible by 10.') }] }, { concepts: ['csmath.fermat-little'] }),
      math('csmath.fermat-euler.s1', bi('Найдите φ(15).', 'Find φ(15).'), { type: 'number', value: '8', exact: true, mistakes: [{ id: 'prime', answer: '14', why: bi('15 = 3·5 составное, поэтому φ(15) = (3 − 1)(5 − 1) = 8.', '15 = 3·5 is composite, so φ(15) = (3 − 1)(5 − 1) = 8.') }] }, { concepts: ['csmath.euler-phi'] }),
    ]),
    task({ id: 'fermat-pow', title: bi('Степень по простому модулю', 'A power modulo a prime'), prompt: bi('Найдите {a}^{k} mod {p}.', 'Find {a}^{k} mod {p}.'), gen: G.fermatPow }),
    task({ id: 'phi', title: bi('Функция Эйлера', 'Euler’s function'), prompt: bi('Найдите φ({n}).', 'Find φ({n}).'), gen: G.phiOf }),
    check('tries-2', [
      mcq(
        'csmath.fermat-euler.s3',
        bi('Можно ли по теореме Эйлера утверждать, что 4²⁰ ≡ 1 (mod 10)?', 'Can Euler’s theorem be used to claim that 4²⁰ ≡ 1 (mod 10)?'),
        options(
          bi('Нет: НОД(4, 10) = 2', 'No: gcd(4, 10) = 2'),
          [bi('Да: 20 делится на φ(10) = 4', 'Yes: 20 is divisible by φ(10) = 4'), bi('Теорема требует НОД(a, n) = 1. На деле 4²⁰ оканчивается на 6.', 'The theorem requires gcd(a, n) = 1. In fact 4²⁰ ends in 6.')],
          [bi('Да: 10 составное', 'Yes: 10 is composite'), bi('Составной модуль не повод: важно, нет ли общих делителей у основания и модуля.', 'A composite modulus is no reason: what matters is whether the base and the modulus share a divisor.')],
        ),
        { concepts: ['csmath.euler-theorem'] },
      ),
      math('csmath.fermat-euler.s4', bi('Найдите последние две цифры числа 3⁴⁰³. Подсказка: φ(100) = 40.', 'Find the last two digits of 3⁴⁰³. Hint: φ(100) = 40.'), { type: 'number', value: '27', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('403 = 40·10 + 3, поэтому 3⁴⁰³ ≡ 3³ = 27 (mod 100), а не 3.', '403 = 40·10 + 3, so 3⁴⁰³ ≡ 3³ = 27 (mod 100), not 3.') }] }, { concepts: ['csmath.euler-theorem'] }),
    ]),
    task({ id: 'euler-pow', title: bi('Степень по составному модулю', 'A power modulo a composite number'), prompt: bi('Найдите {a}^{k} mod {n}.', 'Find {a}^{k} mod {n}.'), gen: G.eulerPow }),
    task({ id: 'last-digit', title: bi('Последняя цифра степени', 'The last digit of a power'), prompt: bi('Какой цифрой оканчивается {a}^{k}?', 'What digit does {a}^{k} end in?'), gen: G.lastDigit }),
    ...history(
      'history',
      bi('Письмо Ферма и доказательство Эйлера', 'Fermat’s letter and Euler’s proof'),
      bi('Пьер Ферма сообщил теорему в письме Бернару Френиклю 18 октября 1640 года без доказательства; первое опубликованное доказательство дал Леонард Эйлер, а доказательство через ожерелья — Соломон Голомб в 1956 году.', 'Pierre de Fermat stated the theorem in a letter to Bernard Frénicle on 18 October 1640 without a proof; Leonhard Euler gave the first published proof, and Solomon Golomb gave the proof by necklaces in 1956.'),
      bi(
        'Пьер Ферма, юрист из Тулузы, занимался математикой в свободное время и делился открытиями в письмах. 18 октября 1640 года он написал Бернару Френиклю, что простое число p делит aᵖ⁻¹ − 1, если a на p не делится, и добавил, что прислал бы доказательство, если бы не боялся оказаться слишком длинным. Доказательства он так и не опубликовал. Первое опубликованное доказательство написал Леонард Эйлер в 1736 году, а напечатано оно было в 1741 году; позже Эйлер ввёл функцию, которую теперь обозначают φ, и обобщил теорему на составной модуль. Доказательство через ожерелья, которое вы видели на модели, опубликовал американский математик Соломон Голомб в журнале American Mathematical Monthly в 1956 году; оно занимает одну страницу и не использует ничего, кроме подсчёта.',
        'Pierre de Fermat, a lawyer from Toulouse, did mathematics in his spare time and shared his discoveries in letters. On 18 October 1640 he wrote to Bernard Frénicle that a prime p divides aᵖ⁻¹ − 1 if a is not divisible by p, and added that he would send a proof if he were not afraid of being too long. He never published a proof. Leonhard Euler wrote the first published proof in 1736, and it was printed in 1741; later Euler introduced the function now written φ and generalised the theorem to a composite modulus. The proof by necklaces you saw on the model was published by the American mathematician Solomon Golomb in the American Mathematical Monthly in 1956; it takes one page and uses nothing but counting.',
      ),
    ),
    proof('prove-fermat', FERMAT.blocks, bi('Малая теорема Ферма через ожерелья', 'Fermat’s little theorem by necklaces'), bi('Соберите из блоков доказательство Голомба: p делит aᵖ − a для простого p. Одна строка лишняя.', 'Assemble Golomb’s proof from blocks: p divides aᵖ − a for a prime p. One line is extra.')),
    ...only(
      ['experienced'],
      text(
        'python',
        'Проверить теорему на больших числах можно одной строкой: `pow(a, p - 1, p)` для простого p и любого a, не кратного p, вернёт 1. На этом основан быстрый отсев составных чисел при поиске больших простых: число, для которого `pow(2, n - 1, n) != 1`, точно составное. Числа вроде 341, которые проходят проверку, будучи составными, называют псевдопростыми, поэтому настоящие проверки берут несколько оснований и усиленный вариант теста.',
        'The theorem can be checked on large numbers in one line: `pow(a, p - 1, p)` returns 1 for a prime p and any a not divisible by p. Fast weeding out of composite numbers when searching for large primes rests on this: a number with `pow(2, n - 1, n) != 1` is certainly composite. Numbers like 341 that pass the check while being composite are called pseudoprimes, so real checks take several values of a and a stronger version of the test.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.fermat-euler.exit',
        bi('Почему у 3²⁰²⁷ mod 11 показатель можно заменить на 2027 mod 10?', 'Why can the exponent of 3²⁰²⁷ mod 11 be replaced with 2027 mod 10?'),
        options(
          [bi('3¹⁰ ≡ 1 (mod 11), и полные десятки множителей дают 1', '3¹⁰ ≡ 1 (mod 11), and full tens of factors give 1'), bi('11 простое, 3 на него не делится, поэтому по теореме Ферма 3¹⁰ ≡ 1, и 3²⁰²⁷ = (3¹⁰)²⁰²·3⁷ ≡ 3⁷.', '11 is prime and 3 is not divisible by it, so by Fermat’s theorem 3¹⁰ ≡ 1, and 3²⁰²⁷ = (3¹⁰)²⁰²·3⁷ ≡ 3⁷.')],
          [bi('Потому что показатели всегда сокращают по модулю 10', 'Because exponents are always reduced modulo 10'), bi('Модуль для показателя — φ(n); здесь φ(11) = 10, а для модуля 7 было бы 6.', 'The modulus for the exponent is φ(n); here φ(11) = 10, while for modulus 7 it would be 6.')],
          [bi('Потому что 2027 оканчивается на 7', 'Because 2027 ends in 7'), bi('Последняя цифра показателя важна лишь потому, что φ(11) = 10; при другом модуле она ничего не скажет.', 'The last digit of the exponent matters only because φ(11) = 10; with another modulus it would say nothing.')],
        ),
        { concepts: ['csmath.fermat-little', 'csmath.euler-theorem'], explain: bi('Остаётся посчитать 3⁷ mod 11, и для таких степеней следующий урок даст способ, которому хватает горстки умножений даже для показателя из сотен цифр.', 'What is left is 3⁷ mod 11, and for such powers the next lesson gives a method that needs only a handful of multiplications even for an exponent of hundreds of digits.') },
      ),
    ]),
  ],
};

export const FAST_POWER: Lesson = {
  id: 'csmath.fast-power',
  block: 'csmath',
  title: bi('Быстрое возведение в степень', 'Fast exponentiation'),
  summary: bi(
    'Вы читаете показатель степени бит за битом и видите, что умножений нужно столько, сколько битов, а не сколько единиц в самом показателе. Затем вы доказываете алгоритм через инвариант цикла и считаете, сколько умножений нужно для показателя из 2048 битов.',
    'You read the exponent bit by bit and see that the number of multiplications follows the number of bits, not the size of the exponent itself. Then you prove the algorithm with a loop invariant and count how many multiplications an exponent of 2048 bits needs.',
  ),
  introduces: ['csmath.fast-exponentiation'],
  uses: ['csmath.modular-arithmetic', 'csmath.binary', 'csmath.logarithm', 'csmath.euler-theorem', 'csmath.loop-invariant', 'csmath.python-calc'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, NTS.pythonPow),
  sections: [
    text(
      'hook',
      'Теорема Эйлера сокращает показатель до φ(n), но для модуля из сотен цифр φ(n) тоже число из сотен цифр. В модуле 7 вы будете возводить в степени с показателем из 2048 битов, а такой показатель больше 10⁶¹⁶. Если умножать подряд, не хватит времени жизни Вселенной. Python при этом считает `pow(3, 2**2048 - 1, 2**2048 - 159)` за миллисекунды: в поде курса это заняло около 17 мс. Секрет в двоичной записи показателя.',
      'Euler’s theorem reduces the exponent to φ(n), but for a modulus of hundreds of digits φ(n) is a number of hundreds of digits too. In module 7 you will raise numbers to powers with an exponent of 2048 bits, and such an exponent is greater than 10⁶¹⁶. Multiplying in a row would outlast the universe. Yet Python computes `pow(3, 2**2048 - 1, 2**2048 - 159)` in milliseconds: on the course machine it took about 17 ms. The secret is the binary notation of the exponent.',
      'hook',
    ),
    model(
      'bits',
      'csmath.m06.bits',
      bi(
        'Ручка «Показатель e» выбирает показатель, «Основание» — число, которое возводят в степень. Кнопки шагов читают биты показателя слева направо; под лентой видно значение степени по модулю 1000. Справа два счётчика умножений. Режим поломки пропускает возведение в квадрат. Когда вы выберете показатель 1000, модель спросит, сколько понадобится умножений.',
        'The Exponent e knob chooses the exponent, and Base chooses the number being raised to the power. The step buttons read the bits of the exponent from left to right; under the tape you see the value of the power modulo 1000. On the right are two counters of multiplications. The break mode skips the squaring. When you choose the exponent 1000, the model asks how many multiplications it will take.',
      ),
    ),
    text(
      'what',
      'Прочитать ещё один бит показателя — значит удвоить прочитанную часть и, если бит равен 1, прибавить к ней единицу. Для степени это значит: возвести текущее значение в квадрат и, если бит равен 1, умножить на основание, ведь a^(2k) = (aᵏ)² и a^(2k+1) = (aᵏ)²·a. После каждого умножения берётся остаток, поэтому числа не растут. Это **[[csmath.fast-exponentiation|быстрое возведение в степень]]**, по-английски square-and-multiply. Для показателя из L битов оно делает L − 1 возведений в квадрат и не больше L − 1 умножений на основание, всего не больше 2(L − 1) умножений. Число битов показателя e равно ⌊log₂ e⌋ + 1, поэтому умножений порядка [[csmath.logarithm|логарифма]] показателя, а не самого показателя.\n\nВерсия, которую удобно писать в коде, читает биты справа налево: пока e > 0, если e нечётно, результат умножается на a; затем a возводится в квадрат, а e делится пополам. Её правильность доказывается [[csmath.loop-invariant|инвариантом цикла]] из модуля 4: произведение result·aᵉ по модулю n остаётся равным исходной степени, а когда e становится нулём, оно равно result.',
      'Reading one more bit of the exponent means doubling the part read so far and, if the bit is 1, adding one to it. For the power this means squaring the current value and, if the bit is 1, multiplying by the base, since a^(2k) = (aᵏ)² and a^(2k+1) = (aᵏ)²·a. The remainder is taken after every multiplication, so the numbers do not grow. This is **[[csmath.fast-exponentiation|fast exponentiation]]**, also called square-and-multiply. For an exponent of L bits it makes L − 1 squarings and at most L − 1 multiplications by the base, at most 2(L − 1) multiplications in all. The number of bits of an exponent e is ⌊log₂ e⌋ + 1, so the multiplications grow like the [[csmath.logarithm|logarithm]] of the exponent, not like the exponent itself.\n\nThe version that is convenient to write in code reads the bits from right to left: while e > 0, if e is odd, the result is multiplied by a; then a is squared and e is halved. Its correctness is proved by a [[csmath.loop-invariant|loop invariant]] from module 4: the product result·aᵉ modulo n stays equal to the original power, and when e becomes zero it equals result.',
    ),
    text(
      'example',
      'Найдём 3¹³ mod 1000. В двоичной записи 13 = 1101. Читаем слева направо. Первый бит 1: начинаем с 3. Второй бит 1: 3² = 9, умножаем на 3, получаем 27. Третий бит 0: 27² = 729, умножать не нужно. Четвёртый бит 1: 729² = 531 441 ≡ 441, умножаем на 3: 1323 ≡ 323. Ответ: 3¹³ = 1 594 323 оканчивается на 323. Понадобилось 3 возведения в квадрат и 2 умножения на основание, всего 5 умножений вместо 12.\n\nДля показателя из 2048 битов умножений не больше 2·2047 = 4094, а умножение подряд потребовало бы 2²⁰⁴⁸ − 2 умножений, это число из 617 цифр. Python делает то же самое: документация обещает, что `pow(base, exp, mod)` вычисляется эффективнее, чем `pow(base, exp) % mod`.',
      'Let us find 3¹³ mod 1000. In binary 13 = 1101. We read from left to right. The first bit is 1: start with 3. The second bit is 1: 3² = 9, multiply by 3 and get 27. The third bit is 0: 27² = 729, no multiplication needed. The fourth bit is 1: 729² = 531 441 ≡ 441, multiply by 3: 1323 ≡ 323. The answer: 3¹³ = 1 594 323 ends in 323. It took 3 squarings and 2 multiplications by the base, 5 multiplications in all instead of 12.\n\nFor an exponent of 2048 bits there are at most 2·2047 = 4094 multiplications, while multiplying in a row would take 2²⁰⁴⁸ − 2 multiplications, a number of 617 digits. Python does the same: the documentation promises that `pow(base, exp, mod)` is computed more efficiently than `pow(base, exp) % mod`.',
    ),
    check('tries', [
      math('csmath.fast-power.s0', bi('Сколько битов в двоичной записи числа 100?', 'How many bits does the binary notation of 100 have?'), { type: 'number', value: '7', exact: true, mistakes: [{ id: 'log10', answer: '3', why: bi('3 — число десятичных цифр. В двоичной записи 100 = 1100100, это 7 битов.', '3 is the number of decimal digits. In binary 100 = 1100100, which is 7 bits.') }] }, { concepts: ['csmath.fast-exponentiation'] }),
      mcq(
        'csmath.fast-power.s1',
        bi('Текущее значение — a⁵. Следующий бит показателя равен 1. Какая степень получится после шага?', 'The current value is a⁵. The next bit of the exponent is 1. What power do we get after the step?'),
        options(
          bi('a¹¹', 'a¹¹'),
          [bi('a⁶', 'a⁶'), bi('Чтение бита удваивает прочитанную часть показателя: 5 → 10, и только потом прибавляет 1.', 'Reading a bit doubles the part of the exponent read so far: 5 → 10, and only then adds 1.')],
          [bi('a¹⁰', 'a¹⁰'), bi('a¹⁰ получится, если бит равен 0; при бите 1 нужно ещё умножить на a.', 'a¹⁰ comes out if the bit is 0; with bit 1 one more multiplication by a is needed.')],
        ),
        { concepts: ['csmath.fast-exponentiation'] },
      ),
    ]),
    task({ id: 'mult-count', title: bi('Число умножений', 'The number of multiplications'), prompt: bi('Показатель e = {e}, в двоичной записи {bin}. Сколько умножений сделает быстрое возведение в степень, если читать биты слева направо: одно возведение в квадрат на каждый бит после первого и одно умножение на основание на каждую единицу после первой?', 'The exponent is e = {e}, in binary {bin}. How many multiplications will fast exponentiation make reading the bits from left to right: one squaring for every bit after the first and one multiplication by the base for every one after the first?'), gen: G.multCount }),
    check('tries-2', [
      math('csmath.fast-power.s3', bi('Найдите 2¹⁰ mod 1000 и затем 2²⁰ mod 1000, возведя первый ответ в квадрат по модулю 1000. Введите второй ответ.', 'Find 2¹⁰ mod 1000 and then 2²⁰ mod 1000 by squaring the first answer modulo 1000. Enter the second answer.'), { type: 'number', value: '576', exact: true, mistakes: [{ id: 'nored', answer: '1048576', why: bi('Это само 2²⁰; нужен остаток при делении на 1000: 024² = 1 048 576 ≡ 576.', 'This is 2²⁰ itself; the remainder on division by 1000 is needed: 024² = 1 048 576 ≡ 576.') }] }, { concepts: ['csmath.fast-exponentiation'] }),
      mcq(
        'csmath.fast-power.s4',
        bi('Показатель удвоился: был из 1024 битов, стал из 2048. Как изменится число умножений?', 'The exponent has doubled in length: it had 1024 bits and now has 2048. How does the number of multiplications change?'),
        options(
          bi('Примерно удвоится', 'It roughly doubles'),
          [bi('Возрастёт в 2¹⁰²⁴ раз', 'It grows 2¹⁰²⁴ times'), bi('Так рос бы показатель и умножение подряд. Быстрый способ зависит от числа битов, а оно удвоилось.', 'That is how the exponent, and multiplying in a row, would grow. The fast way depends on the number of bits, and that has doubled.')],
          [bi('Не изменится', 'It does not change'), bi('Битов стало вдвое больше, и на каждый бит приходится хотя бы одно возведение в квадрат.', 'There are twice as many bits, and every bit costs at least one squaring.')],
        ),
        { concepts: ['csmath.fast-exponentiation'] },
      ),
    ]),
    proof('prove-loop', POW_LOOP.steps, bi('Почему цикл возводит в степень', 'Why the loop raises to the power'), bi('Докажите по шагам, что цикл справа налево по битам заканчивается с result ≡ A^E (mod n). У каждого шага укажите, на что он опирается.', 'Prove step by step that the right-to-left loop over the bits ends with result ≡ A^E (mod n). For each step say what it rests on.')),
    ...only(
      ['experienced'],
      text(
        'python',
        'Встроенная `pow` с тремя аргументами принимает и отрицательный показатель: `pow(a, -k, n)` с версии 3.8 возводит в степень k обратный к a по модулю n. Оператор `**` без модуля вычисляет степень целиком: `3 ** (2 ** 64)` не закончится, потому что в результате около 9·10¹⁸ цифр. В лабораторной модуля вы напишете собственную `modpow` и сравните её со встроенной `pow` на числах до 2²⁰⁴⁸.',
        'The built-in three-argument `pow` also accepts a negative exponent: since version 3.8 `pow(a, -k, n)` raises the inverse of a modulo n to the power k. The `**` operator without a modulus computes the whole power: `3 ** (2 ** 64)` will not finish, because the result has about 9·10¹⁸ digits. In the lab of the module you will write your own `modpow` and compare it with the built-in `pow` on numbers up to 2²⁰⁴⁸.',
      ),
    ),
    quiz('exit', [
      math('csmath.fast-power.exit', bi('Сколько умножений сделает быстрое возведение в степень для показателя 1000 = 1111101000 в двоичной записи, если читать биты слева направо?', 'How many multiplications does fast exponentiation make for the exponent 1000 = 1111101000 in binary, reading the bits from left to right?'), { type: 'number', value: '14', exact: true, mistakes: [{ id: 'naive', answer: '999', why: bi('999 умножений нужно, если умножать подряд. Здесь 9 возведений в квадрат и 5 умножений на основание.', '999 multiplications are needed to multiply in a row. Here there are 9 squarings and 5 multiplications by the base.') }, { id: 'bits', answer: '10', why: bi('10 — число битов. Возведений в квадрат 9, по одному на бит после первого, и ещё 5 умножений на единицы после первой.', '10 is the number of bits. There are 9 squarings, one per bit after the first, and 5 more multiplications for the ones after the first.') }] }, { concepts: ['csmath.fast-exponentiation'], explain: bi('Возводить в степень по модулю вы теперь умеете быстро. Следующий урок решает обратную задачу: собрать число по его остаткам от деления на несколько модулей.', 'You can now raise to a power modulo n fast. The next lesson solves a reverse problem: assembling a number from its remainders on division by several moduli.') }),
    ]),
  ],
};
