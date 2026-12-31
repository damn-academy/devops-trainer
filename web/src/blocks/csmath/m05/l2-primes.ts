// Lessons 5.3 «Соотношение Безу и расширенный алгоритм», 5.4 «Простые числа
// и единственность разложения» and 5.5 «Как распределены простые числа».
// Lesson 5.5 names RSA as a preview of module 7; nothing in it uses
// probability (module 11): the density of primes is stated as a count.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, NTS } from './kit';
import * as G from './problems/gen';
import { COMBO, INFINITE } from './proofs';

export const BEZOUT: Lesson = {
  id: 'csmath.bezout-extended',
  block: 'csmath',
  title: bi('Соотношение Безу и расширенный алгоритм', 'Bézout’s identity and the extended algorithm'),
  summary: bi(
    'Вы переливаете воду между кружками без делений и видите, что получаются только кратные НОД. Затем вы узнаёте, что НОД сам записывается как a·x + b·y, находите x и y расширенным алгоритмом Евклида в таблице, решаете вторую часть рабочей задачи и доказываете, что все числа вида a·x + b·y делятся на НОД.',
    'You pour water between unmarked jugs and see that only multiples of the gcd appear. Then you learn that the gcd itself is written as a·x + b·y, find x and y with the extended Euclidean algorithm in a table, solve the second part of the working problem and prove that every number of the form a·x + b·y is divisible by the gcd.',
  ),
  introduces: ['csmath.bezout', 'csmath.extended-euclid'],
  uses: ['csmath.gcd', 'csmath.euclid-algorithm', 'csmath.division-theorem', 'csmath.invariant', 'csmath.state-machine', 'csmath.loop-invariant'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Вторая часть рабочей задачи: кружки на 21 и 15 литров без делений, кран и раковина. Можно ли отмерить 3 литра? Делений нет, поэтому каждый ход доводит кружку либо до края, либо до дна: наполнить из крана, вылить в раковину или переливать из одной кружки в другую, пока одна не наполнится или другая не опустеет. В учебнике MCS эту головоломку разбирают дважды: как [[csmath.state-machine|конечный автомат]] и как задачу теории чисел. Попробуйте сначала руками на модели с кружками поменьше, 3 и 5 литров, — это та самая задача из фильма.',
      'The second part of the working problem: jugs of 21 and 15 litres without marks, a tap and a sink. Can you measure 3 litres? There are no marks, so every move brings a jug either to the brim or to the bottom: fill it from the tap, empty it into the sink, or pour from one jug into the other until one is full or the other is empty. The MCS textbook treats this puzzle twice: as a [[csmath.state-machine|state machine]] and as a number theory problem. Try it by hand first on the model with smaller jugs, 3 and 5 litres: this is the very problem from the film.',
      'hook',
    ),
    model(
      'jugs',
      'csmath.m05.jugs',
      bi(
        'Ручка «Кружки» выбирает пару объёмов. Шесть кнопок действий — шесть ходов: наполнить, вылить, перелить в одну или в другую сторону; последняя кнопка начинает заново. Под кружками числовая прямая: зелёная точка ставится на каждый объём, который побывал в кружке. Режим поломки делает кружку B протекающей. Когда вы выберете пару 6 и 9, модель спросит, удастся ли получить 4 литра.',
        'The Jugs knob chooses a pair of sizes. The six action buttons are the six moves: fill, empty, pour one way or the other; the last button starts again. Under the jugs is a number line: a green dot goes on every amount that has stood in a jug. The break mode makes jug B leak. When you choose the pair 6 and 9, the model asks whether 4 litres can be obtained.',
      ),
    ),
    text(
      'what',
      'Каждый ход прибавляет к воде в кружках целую кружку A, отнимает её, или делает то же с кружкой B. Поэтому объём в каждой кружке всегда имеет вид A·x + B·y с целыми x и y, а такое число делится на НОД(A, B). Это [[csmath.invariant|инвариант]] автомата с кружками, и он объясняет, почему у пары 6 и 9 получаются только 0, 3, 6 и 9 литров. Протечка ломает его: она отнимает литр, который не равен ни A, ни B.\n\nОбратное тоже верно, и это главная теорема урока, **[[csmath.bezout|соотношение Безу]]**: для любых целых a и b, не равных нулю одновременно, существуют целые x и y, такие что a·x + b·y = НОД(a, b). Отсюда числа вида a·x + b·y — это в точности все кратные НОД, и самое маленькое положительное из них — сам НОД. В учебнике MCS это теорема 9.2.5: кружкой на a литров можно получить c литров при 0 ≤ c ≤ a тогда и только тогда, когда c кратно НОД(a, b). Значит, 3 литра из кружек 21 и 15 получить можно, потому что НОД(21, 15) = 3.',
      'Every move adds a whole jug A to the water in the jugs, takes one away, or does the same with jug B. So the amount in each jug always has the form A·x + B·y with integers x and y, and such a number is divisible by gcd(A, B). This is an [[csmath.invariant|invariant]] of the jug machine, and it explains why the pair 6 and 9 gives only 0, 3, 6 and 9 litres. The leak breaks it: it takes away a litre, which is neither A nor B.\n\nThe converse holds too, and it is the main theorem of the lesson, **[[csmath.bezout|Bézout’s identity]]**: for any integers a and b, not both zero, there are integers x and y such that a·x + b·y = gcd(a, b). Hence the numbers of the form a·x + b·y are exactly all the multiples of the gcd, and the smallest positive one is the gcd itself. In MCS this is Theorem 9.2.5: a jug of a litres can hold c litres, 0 ≤ c ≤ a, if and only if c is a multiple of gcd(a, b). So 3 litres can be obtained from the 21 and 15 litre jugs, because gcd(21, 15) = 3.',
    ),
    text(
      'table',
      'Как найти x и y? Их находит **[[csmath.extended-euclid|расширенный алгоритм Евклида]]**. Он ведёт таблицу строк (r, x, y), в каждой из которых r = a·x + b·y. Первые две строки очевидны: (a, 1, 0) и (b, 0, 1). Каждая следующая строка — предыдущая минус q раз текущая, где q — частное от деления предыдущего r на текущее. Столбец r повторяет обычный алгоритм Евклида, а равенство r = a·x + b·y сохраняется, потому что из двух верных равенств вычитание даёт верное: это [[csmath.loop-invariant|инвариант цикла]]. Последняя строка с ненулевым r даёт НОД и его коэффициенты.\n\nДля a = 21, b = 15:\n\n| r | x | y | q |\n|---|---|---|---|\n| 21 | 1 | 0 | |\n| 15 | 0 | 1 | 1 |\n| 6 | 1 | −1 | 2 |\n| 3 | −2 | 3 | 2 |\n| 0 | 5 | −7 | |\n\nОтвет: 3 = 21·(−2) + 15·3. Коэффициенты читаются как рецепт: трижды наполнить кружку на 15 литров и переливать её в кружку на 21, а кружку на 21 дважды вылить. Из 45 литров уйдут 42, и в маленькой кружке останется 3. Учебник MCS называет этот метод «пульверизатором» и пишет, что он восходит к индийской математике VI века, где назывался «куттака».',
      'How do we find x and y? The **[[csmath.extended-euclid|extended Euclidean algorithm]]** finds them. It keeps a table of rows (r, x, y), each with r = a·x + b·y. The first two rows are obvious: (a, 1, 0) and (b, 0, 1). Each next row is the previous one minus q times the current one, where q is the quotient of the previous r divided by the current one. The r column repeats the ordinary Euclidean algorithm, and the equation r = a·x + b·y is kept, because subtracting one true equation from another gives a true one: this is a [[csmath.loop-invariant|loop invariant]]. The last row with nonzero r gives the gcd and its coefficients.\n\nFor a = 21, b = 15:\n\n| r | x | y | q |\n|---|---|---|---|\n| 21 | 1 | 0 | |\n| 15 | 0 | 1 | 1 |\n| 6 | 1 | −1 | 2 |\n| 3 | −2 | 3 | 2 |\n| 0 | 5 | −7 | |\n\nThe answer: 3 = 21·(−2) + 15·3. The coefficients read as a recipe: fill the 15 litre jug three times and pour it into the 21 litre jug, and empty the 21 litre jug twice. Of 45 litres, 42 go away, and 3 are left in the small jug. MCS calls this method “the Pulverizer” and writes that it goes back to Indian mathematics of the sixth century, where it was called kuttaka.',
    ),
    check('tries', [
      mcq(
        'csmath.bezout-extended.s0',
        bi('Можно ли кружками без делений на 6 и 10 литров отмерить 7 литров?', 'Can unmarked jugs of 6 and 10 litres measure 7 litres?'),
        options(
          [bi('Нет', 'No'), bi('НОД(6, 10) = 2, а 7 не делится на 2.', 'gcd(6, 10) = 2, and 7 is not divisible by 2.')],
          [bi('Да, 10 − 6 + 3', 'Yes, 10 − 6 + 3'), bi('Трёх литров здесь не получить: все объёмы чётные.', 'Three litres cannot be obtained here: all amounts are even.')],
          [bi('Да, если ходов достаточно', 'Yes, with enough moves'), bi('Число ходов не поможет: каждый ход сохраняет чётность объёмов.', 'The number of moves does not help: every move keeps the amounts even.')],
        ),
        { concepts: ['csmath.bezout'] },
      ),
    ]),
    task({ id: 'jug-smallest', title: bi('Самый маленький объём', 'The smallest amount'), prompt: bi('Кружки на {A} и {B} литров без делений. Какой самый маленький положительный объём можно ими отмерить?', 'Jugs of {A} and {B} litres without marks. What is the smallest positive amount they can measure?'), gen: G.jugSmallest }),
    task({ id: 'bezout-pair', title: bi('Коэффициенты Безу', 'Bézout coefficients'), prompt: bi('Найдите целые x и y, для которых {a}·x + {b}·y = НОД({a}, {b}). Запишите x и y через запятую; годится любая верная пара.', 'Find integers x and y with {a}·x + {b}·y = gcd({a}, {b}). Write x and y separated by a comma; any correct pair will do.'), gen: G.bezoutPair }),
    task({ id: 'linear-solve', title: bi('Уравнение в целых числах', 'An equation in integers'), prompt: bi('Найдите целые x и y, для которых {a}·x + {b}·y = {c}. Запишите их через запятую.', 'Find integers x and y with {a}·x + {b}·y = {c}. Write them separated by a comma.'), gen: G.linearSolve }),
    check('tries-2', [
      math('csmath.bezout-extended.s4', bi('Сколько разных объёмов от 0 до 21 литра включительно можно получить в одной из кружек на 21 и 15 литров?', 'How many different amounts from 0 to 21 litres inclusive can be obtained in one of the jugs of 21 and 15 litres?'), { type: 'number', value: '8', exact: true, mistakes: [{ id: 'zero', answer: '7', why: bi('Пустая кружка — тоже объём: 0, 3, 6, …, 21 — это восемь чисел.', 'An empty jug is an amount too: 0, 3, 6, …, 21 are eight numbers.') }, { id: 'all', answer: '22', why: bi('Получаются только кратные НОД(21, 15) = 3.', 'Only multiples of gcd(21, 15) = 3 can be obtained.') }] }, { concepts: ['csmath.bezout'] }),
    ]),
    proof('prove-combo', COMBO.blocks, bi('Числа вида a·x + b·y делятся на НОД', 'Numbers of the form a·x + b·y are divisible by the gcd'), bi('Соберите из блоков доказательство того, что каждое число a·x + b·y с целыми x и y делится на d = НОД(a, b). Одна строка лишняя.', 'Assemble from blocks the proof that every number a·x + b·y with integers x and y is divisible by d = gcd(a, b). One line is extra.')),
    quiz('exit', [
      mcq(
        'csmath.bezout-extended.exit',
        bi('Почему в таблице расширенного алгоритма равенство r = a·x + b·y верно в каждой строке?', 'Why does the equation r = a·x + b·y hold in every row of the extended algorithm’s table?'),
        options(
          [bi('Каждая строка — разность двух верных строк', 'Each row is a difference of two true rows'), bi('Первые две строки верны, а новая строка — предыдущая минус q раз текущая, и разность двух верных равенств тоже верна.', 'The first two rows hold, and a new row is the previous one minus q times the current one, and the difference of two true equations is true as well.')],
          [bi('Так подобраны частные q', 'The quotients q are chosen that way'), bi('Частные выбирает деление с остатком в столбце r; равенство сохранится при любом целом q.', 'The quotients are chosen by division with remainder in the r column; the equation would survive any integer q.')],
          [bi('Это верно только для последней строки', 'It holds only for the last row'), bi('Верно для каждой: именно поэтому последняя строка с ненулевым r даёт ответ.', 'It holds for every row: that is exactly why the last row with nonzero r gives the answer.')],
        ),
        { concepts: ['csmath.extended-euclid'], explain: bi('В следующем уроке соотношение Безу докажет, что простое число, которое делит произведение, делит один из множителей, а из этого вырастет ответ на вопрос, почему разложение на простые одно.', 'In the next lesson Bézout’s identity proves that a prime dividing a product divides one of the factors, and from that grows the uniqueness of prime factorization.') },
      ),
    ]),
  ],
};

export const FACTORIZATION: Lesson = {
  id: 'csmath.unique-factorization',
  block: 'csmath',
  title: bi('Простые числа и единственность разложения', 'Primes and unique factorization'),
  summary: bi(
    'Вы просеиваете числа до 400 решетом Эратосфена и видите, почему хватает простых до 20. Затем вы доказываете по Евклиду, что простых бесконечно много, узнаёте, почему разложение на простые единственно и почему это нужно доказывать, и находите НОД и НОК по разложениям.',
    'You sift the numbers up to 400 with the sieve of Eratosthenes and see why the primes up to 20 suffice. Then you prove, following Euclid, that there are infinitely many primes, learn why prime factorization is unique and why that needs a proof, and find the gcd and the lcm from factorizations.',
  ),
  introduces: ['csmath.fundamental-theorem-arithmetic', 'csmath.sieve'],
  uses: ['csmath.prime', 'csmath.divisibility', 'csmath.bezout', 'csmath.gcd', 'csmath.lcm', 'csmath.contradiction-proof', 'csmath.strong-induction', 'csmath.well-ordering'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, NTS.elementsIX20, NTS.elementsVII30, NTS.mactutorEratosthenes, NTS.mactutorNicomachus),
  sections: [
    text(
      'hook',
      'В школе разложение на простые кажется очевидным: 360 = 2³·3²·5, и других разложений нет. Но очевидность обманчива. Возьмём числа, которые при делении на 4 дают остаток 1: 1, 5, 9, 13, 17, 21, 25, … Произведение двух таких чисел снова такое же. Назовём «простым» в этом мире число, которое не раскладывается в произведение меньших чисел этого же мира. Тогда 9, 21 и 49 «простые», потому что 3 и 7 в этот мир не входят. А 441 = 9·49 = 21·21 раскладывается на «простые» двумя разными способами. Значит, единственность разложения — свойство, которое следует из чего-то конкретного в обычных целых числах, и его нужно доказать. Начнём с того, как простые числа вообще найти.',
      'At school prime factorization seems obvious: 360 = 2³·3²·5, and there is no other factorization. But the obviousness is misleading. Take the numbers that leave remainder 1 when divided by 4: 1, 5, 9, 13, 17, 21, 25, … The product of two such numbers is again such a number. Call a number of this world “prime” if it is not a product of smaller numbers of the same world. Then 9, 21 and 49 are “prime”, because 3 and 7 do not belong to this world. And 441 = 9·49 = 21·21 splits into “primes” in two different ways. So uniqueness of factorization is a property that follows from something specific about ordinary integers, and it has to be proved. Let us start with how to find primes at all.',
      'hook',
    ),
    model(
      'sieve',
      'csmath.m05.sieve',
      bi(
        'Кнопка «Вычеркнуть кратные следующего простого» берёт первое невычеркнутое число и вычёркивает его кратные волной. Кнопка «Дойти до 20» обрабатывает все простые до 20, «До конца таблицы» — все остальные. Режим поломки забывает вычеркнуть кратные 7. Когда вы обработаете простые до 19 и нажмёте кнопку ещё раз, модель спросит, сколько чисел вычеркнет 23.',
        'The Cross out the multiples of the next prime button takes the first number not crossed out and crosses out its multiples in a wave. The Go up to 20 button processes all primes up to 20, and To the end of the table all the rest. The break mode forgets to cross out the multiples of 7. When you have processed the primes up to 19 and press the button once more, the model asks how many numbers 23 will cross out.',
      ),
    ),
    text(
      'what',
      'Это **[[csmath.sieve|решето Эратосфена]]**. Первое невычеркнутое число всегда простое: если бы у него был меньший делитель больше 1, то у этого делителя был бы простой делитель, и число вычеркнули бы раньше. Новые вычеркивания простого p начинаются с p², потому что меньшие кратные p·k с k < p уже вычеркнуты простыми делителями k. Поэтому, чтобы найти все простые до N, хватает простых до √N: у каждого составного n ≤ N есть простой делитель не больше √n. После 20 в таблице до 400 остаются невычеркнутыми 78 чисел, и все они простые.\n\nПоломка показывает, почему пропуск одного простого опасен: числа 49, 77, 91, 119 и другие кратные 7 без меньших простых делителей остаются в таблице и выглядят простыми.',
      'This is the **[[csmath.sieve|sieve of Eratosthenes]]**. The first number not crossed out is always prime: if it had a smaller divisor greater than 1, that divisor would have a prime divisor, and the number would have been crossed out earlier. New crossings by a prime p start at p², because the smaller multiples p·k with k < p are already crossed out by the prime divisors of k. So to find all primes up to N, the primes up to √N suffice: every composite n ≤ N has a prime divisor no greater than √n. After 20 the table up to 400 has 78 numbers left uncrossed, and all of them are prime.\n\nThe break shows why skipping a single prime is dangerous: the numbers 49, 77, 91, 119 and the other multiples of 7 without smaller prime divisors stay in the table and look prime.',
    ),
    task({ id: 'sieve-last', title: bi('Последнее нужное простое', 'The last prime needed'), prompt: bi('Решетом ищут все простые до {N}. Каким будет последнее простое, кратные которого ещё нужно вычёркивать?', 'The sieve looks for all primes up to {N}. What is the last prime whose multiples still have to be crossed out?'), gen: G.sieveLast }),
    task({ id: 'smallest-divisor', title: bi('Простое или нет', 'Prime or not'), prompt: bi('Найдите наименьший делитель числа {n}, больший 1. Если число простое, ответом будет оно само.', 'Find the smallest divisor of {n} greater than 1. If the number is prime, the answer is the number itself.'), gen: G.smallestDivisor }),
    text(
      'infinite',
      'Сколько всего простых? Ответ дал Евклид в предложении IX.20 «Начал»: «простых чисел больше любого заданного их количества». Доказательство идёт [[csmath.contradiction-proof|от противного]]. Пусть простых конечное число, p₁, …, pₙ. Число N = p₁·…·pₙ + 1 при делении на каждое pᵢ даёт остаток 1, поэтому ни одно pᵢ его не делит. Но у N, как у любого числа больше 1, есть простой делитель, и его нет в списке всех простых. Противоречие. Обратите внимание: само N не обязано быть простым. 2·3·5·7·11·13 + 1 = 30 031 = 59·509, и доказательству достаточно простого делителя N, которого нет в списке.',
      'How many primes are there? Euclid gave the answer in Proposition IX.20 of the Elements: “prime numbers are more than any assigned multitude of prime numbers”. The proof goes [[csmath.contradiction-proof|by contradiction]]. Suppose there are finitely many primes, p₁, …, pₙ. The number N = p₁·…·pₙ + 1 leaves remainder 1 when divided by each pᵢ, so no pᵢ divides it. But N, like every number greater than 1, has a prime divisor, and it is not in the list of all primes. A contradiction. Note that N itself need not be prime. 2·3·5·7·11·13 + 1 = 30 031 = 59·509, and the proof only needs a prime divisor of N that is not in the list.',
    ),
    proof('prove-infinite', INFINITE.blocks, bi('Простых бесконечно много', 'There are infinitely many primes'), bi('Соберите из блоков доказательство Евклида. Одна строка лишняя, и это частая ошибка в пересказах.', 'Assemble Euclid’s proof from blocks. One line is extra, and it is a common mistake in retellings.')),
    text(
      'fta',
      '**[[csmath.fundamental-theorem-arithmetic|Основная теорема арифметики]]**: каждое натуральное число больше 1 раскладывается в произведение простых, и это разложение единственно с точностью до порядка множителей. Существование доказывается [[csmath.strong-induction|сильной индукцией]]: простое число — уже разложение, а составное n = a·b с меньшими a и b раскладывается, потому что раскладываются a и b.\n\nЕдинственность держится на лемме Евклида (предложение VII.30 «Начал»): если простое p делит a·b, то p делит a или b. Доказательство использует соотношение Безу из прошлого урока. Если p не делит a, то НОД(p, a) = 1, поэтому p·x + a·y = 1 для некоторых целых x и y. Умножим на b: b = p·b·x + a·b·y, и оба слагаемых делятся на p. В мире чисел с остатком 1 при делении на 4 лемма не работает: 21 делит 9·49 = 441, но не делит ни 9, ни 49. Имея лемму, единственность получают через наименьший контрпример: если у какого-то числа два разных разложения, простой множитель первого делит произведение второго, а значит, по лемме совпадает с одним из его множителей; сократим его и получим меньшее число с двумя разложениями.',
      '**[[csmath.fundamental-theorem-arithmetic|The fundamental theorem of arithmetic]]**: every natural number greater than 1 is a product of primes, and this factorization is unique up to the order of the factors. Existence is proved by [[csmath.strong-induction|strong induction]]: a prime is already a factorization, and a composite n = a·b with smaller a and b factors because a and b do.\n\nUniqueness rests on Euclid’s lemma (Proposition VII.30 of the Elements): if a prime p divides a·b, then p divides a or b. The proof uses Bézout’s identity from the previous lesson. If p does not divide a, then gcd(p, a) = 1, so p·x + a·y = 1 for some integers x and y. Multiply by b: b = p·b·x + a·b·y, and both terms are divisible by p. In the world of numbers with remainder 1 on division by 4 the lemma fails: 21 divides 9·49 = 441 but divides neither 9 nor 49. With the lemma, uniqueness follows from a least counterexample: if some number had two different factorizations, a prime factor of the first divides the product of the second, so by the lemma it equals one of its factors; cancel it and get a smaller number with two factorizations.',
    ),
    text(
      'gcd-from',
      'Разложение даёт второй способ найти НОД и НОК. Если a = 2³·3·5² и b = 2·3²·7, то в НОД каждое простое входит с меньшим из двух показателей, а в НОК — с большим: НОД = 2·3 = 6, НОК = 2³·3²·5²·7 = 12 600. Отсюда и формула НОД·НОК = a·b из урока 5.2: для каждого простого меньший показатель плюс больший равно сумме двух показателей. Для больших чисел этот способ бесполезен, потому что раскладывать их трудно, а алгоритм Евклида быстр. На этой разнице держится криптография модуля 7.',
      'Factorization gives a second way to find the gcd and the lcm. If a = 2³·3·5² and b = 2·3²·7, then in the gcd every prime enters with the smaller of its two exponents, and in the lcm with the larger one: gcd = 2·3 = 6, lcm = 2³·3²·5²·7 = 12 600. This also gives the formula gcd·lcm = a·b from lesson 5.2: for every prime the smaller exponent plus the larger one is the sum of the two exponents. For large numbers this way is useless, because factoring them is hard, while the Euclidean algorithm is fast. The cryptography of module 7 rests on this difference.',
    ),
    task({ id: 'factor-exps', title: bi('Разложение на простые', 'Prime factorization'), prompt: bi('Разложите {n} на простые и запишите показатели при 2, 3, 5 и 7 через запятую, например 3, 0, 1, 2 для 2³·5·7².', 'Factor {n} into primes and write the exponents of 2, 3, 5 and 7 separated by commas, for example 3, 0, 1, 2 for 2³·5·7².'), gen: G.factorExps }),
    task({ id: 'gcd-factored', title: bi('НОД по разложениям', 'The gcd from factorizations'), prompt: bi('a = {a}, b = {b}. Найдите НОД(a, b) и запишите его числом.', 'a = {a}, b = {b}. Find gcd(a, b) and write it as a number.'), gen: G.gcdFactored }),
    ...history(
      'history',
      bi('Решето', 'The sieve'),
      bi('Эратосфен из Кирены (276–194 до н. э.) работал в Александрии; решето, названное его именем, описано во «Введении в арифметику» Никомаха Герасского.', 'Eratosthenes of Cyrene (276–194 BC) worked in Alexandria; the sieve named after him is described in the Introduction to Arithmetic by Nicomachus of Gerasa.'),
      bi(
        'Эратосфен родился в Кирене в 276 году до н. э. и умер в Александрии в 194 году до н. э. Его собственные сочинения о числах не сохранились, а решето, названное его именем, дошло до нас во «Введении в арифметику» Никомаха Герасского — учебнике, по которому арифметику учили больше тысячи лет.',
        'Eratosthenes was born in Cyrene in 276 BC and died in Alexandria in 194 BC. His own writings on numbers have not survived, and the sieve named after him has come down to us in the Introduction to Arithmetic by Nicomachus of Gerasa, a textbook from which arithmetic was taught for more than a thousand years.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.unique-factorization.exit',
        bi('Какой факт доказательство единственности разложения берёт из соотношения Безу?', 'Which fact does the proof of unique factorization take from Bézout’s identity?'),
        options(
          [bi('Простое, делящее произведение, делит множитель', 'A prime dividing a product divides a factor'), bi('Если p не делит a, то p·x + a·y = 1, и после умножения на b видно, что p делит b.', 'If p does not divide a, then p·x + a·y = 1, and multiplying by b shows that p divides b.')],
          [bi('Простых бесконечно много', 'There are infinitely many primes'), bi('Это верно, но единственности разложения отдельного числа не касается.', 'This is true, but it does not concern the uniqueness of one number’s factorization.')],
          [bi('Каждое число раскладывается на простые', 'Every number factors into primes'), bi('Это существование разложения; его даёт сильная индукция без Безу.', 'This is existence of a factorization; strong induction gives it without Bézout.')],
        ),
        { concepts: ['csmath.fundamental-theorem-arithmetic'], explain: bi('Следующий урок спрашивает, сколько простых среди первых N чисел и как часто они встречаются среди больших чисел.', 'The next lesson asks how many primes there are among the first N numbers and how often they occur among large numbers.') },
      ),
    ]),
  ],
};

export const DISTRIBUTION: Lesson = {
  id: 'csmath.prime-distribution-lesson',
  block: 'csmath',
  title: bi('Как распределены простые числа', 'How the primes are distributed'),
  summary: bi(
    'Вы смотрите на график числа простых до x вплоть до десяти миллионов и сравниваете его с кривой x/ln x. Затем вы узнаёте теорему о распределении простых без доказательства и считаете, сколько чисел нужно перебрать, чтобы найти простое из трёхсот цифр.',
    'You look at the graph of the number of primes up to x as far as ten million and compare it with the curve x/ln x. Then you learn the prime number theorem without proof and count how many numbers must be tried to find a prime of three hundred digits.',
  ),
  introduces: ['csmath.prime-distribution'],
  uses: ['csmath.prime', 'csmath.sieve', 'csmath.natural-log', 'csmath.logarithm'],
  previews: ['csmath.rsa'],
  tier: 'plus',
  minutes: 25,
  math: true,
  sources: both(S.mcs, NTS.mactutorPrimes),
  sections: [
    text(
      'hook',
      'В модуле 7 вы построите RSA, и для него понадобятся два простых числа примерно по 1024 двоичных разряда, то есть по 309 десятичных цифр. Решето до таких чисел не дойдёт никогда. Остаётся брать случайные числа нужной длины и проверять их по одному. Но хватит ли на это жизни? Если простые среди больших чисел встречаются редко, перебор не кончится. Модель ниже показывает, как часто они встречаются.',
      'In module 7 you will build RSA, and it needs two primes of about 1024 binary digits each, that is, 309 decimal digits. The sieve will never reach such numbers. What remains is to take numbers of the right length and test them one by one. But is a lifetime enough for that? If primes are rare among large numbers, the search will never end. The model below shows how often they occur.',
      'hook',
    ),
    model(
      'count',
      'csmath.m05.prime-count',
      bi(
        'Ручка «До какого x» меняет масштаб графика от 100 до 10 000 000. Тёмная ступенчатая линия — число простых до x, бирюзовая кривая — x/ln x. Под графиком модель пишет оба числа и их отношение. Режим поломки подставляет десятичный логарифм вместо натурального. Когда вы перейдёте от миллиона к десяти миллионам, модель спросит, куда сдвинется отношение.',
        'The Up to which x knob changes the scale of the graph from 100 to 10 000 000. The dark step line is the number of primes up to x, and the teal curve is x/ln x. Under the graph the model writes both numbers and their ratio. The break mode puts the decimal logarithm in place of the natural one. When you go from a million to ten million, the model asks where the ratio will move.',
      ),
    ),
    text(
      'what',
      'Обозначим через π(x) число простых, не превосходящих x: π(10) = 4, π(100) = 25, π(1000) = 168, а до десяти миллионов простых 664 579. Ступеньки становятся всё реже, но кривая x/ln x идёт рядом с ними, и отношение π(x)/(x/ln x) на шести масштабах модели равно 1,15, 1,16, 1,13, 1,10, 1,08 и 1,07. Это и утверждает **[[csmath.prime-distribution|теорема о распределении простых]]**: отношение π(x) к x/ln x стремится к 1, когда x растёт.\n\nДоказательство теоремы выходит за рамки курса, и учебник MCS тоже его не приводит. По MCS, Лежандр высказал эту догадку в 1798 году; к тому же выводу независимо пришёл и Гаусс. Доказали её Жак Адамар и Шарль-Жан де ла Валле-Пуссен в 1896 году методами комплексного анализа. Вместо неё MCS доказывает более слабую, но элементарную оценку Чебышёва: π(n) > n/(3 ln n) при n > 1.',
      'Write π(x) for the number of primes not exceeding x: π(10) = 4, π(100) = 25, π(1000) = 168, and there are 664 579 primes up to ten million. The steps get sparser, but the curve x/ln x runs alongside them, and on the model’s six scales the ratio π(x)/(x/ln x) is 1.15, 1.16, 1.13, 1.10, 1.08 and 1.07. This is what the **[[csmath.prime-distribution|prime number theorem]]** states: the ratio of π(x) to x/ln x tends to 1 as x grows.\n\nThe proof of the theorem is beyond this course, and MCS does not give it either. According to MCS, Legendre stated the conjecture in 1798; Gauss independently came to the same conclusion. Jacques Hadamard and Charles-Jean de la Vallée Poussin proved it in 1896 with methods of complex analysis. Instead, MCS proves Chebyshev’s weaker but elementary bound: π(n) > n/(3 ln n) for n > 1.',
    ),
    text(
      'example',
      'Теорема отвечает на вопрос урока. Среди чисел около N простые встречаются примерно раз в ln N чисел. Для 1024-битных чисел ln 2¹⁰²⁴ = 1024·ln 2 ≈ 710, поэтому среди чисел такого размера простое примерно каждое 710-е, а если перебирать только нечётные — каждое 355-е. Проверка одного 1024-битного числа на простоту занимает даже на Python около двух миллисекунд (как её делают, вы узнаете в модуле 6), поэтому 355 проверок укладываются примерно в секунду. Поломка модели показывает, почему важен именно натуральный логарифм: с десятичным оценка промахивается в ln 10 ≈ 2,3 раза.',
      'The theorem answers the question of the lesson. Among numbers near N, primes occur about once in ln N numbers. For 1024-bit numbers ln 2¹⁰²⁴ = 1024·ln 2 ≈ 710, so among numbers of that size roughly every 710th is prime, and if only odd numbers are tried, every 355th. Testing one 1024-bit number for primality takes about two milliseconds even in Python (how it is done you will learn in module 6), so 355 tests fit into about a second. The break of the model shows why the logarithm must be natural: with the decimal one the estimate misses by a factor of ln 10 ≈ 2.3.',
    ),
    task({ id: 'prime-count-small', title: bi('Сколько простых', 'How many primes'), prompt: bi('Сколько простых чисел не превосходят {N}?', 'How many primes do not exceed {N}?'), gen: G.primeCountSmall }),
    task({ id: 'pnt-estimate', title: bi('Оценка по теореме', 'The estimate from the theorem'), prompt: bi('Оцените число простых до N = {N} по формуле N / ln N. Округлите до целого; ответ принимается с точностью до процента.', 'Estimate the number of primes up to N = {N} by the formula N / ln N. Round to a whole number; the answer is accepted to within one percent.'), gen: G.pntEstimate }),
    ...only(
      ['experienced'],
      text(
        'li',
        'Точнее, чем x/ln x, число простых приближает функция Li(x), площадь под кривой 1/ln t от 2 до x: при x = 10⁷ он отличается от π(x) примерно на 340, а x/ln x — на 44 000. Обе формулы эквивалентны в смысле теоремы, то есть их отношение стремится к 1.',
        'The function Li(x), the area under the curve 1/ln t from 2 to x, approximates the number of primes better than x/ln x: at x = 10⁷ it differs from π(x) by about 340, while x/ln x differs by 44 000. Both formulas are equivalent in the sense of the theorem, that is, their ratio tends to 1.',
      ),
    ),
    quiz('exit', [
      math('csmath.prime-distribution-lesson.exit', bi('Примерно каждое какое число среди чисел около 10¹⁰⁰ простое? Ответ округлите до целого; принимается с точностью до процента.', 'Roughly every how-manyth number near 10¹⁰⁰ is prime? Round the answer to a whole number; it is accepted to within one percent.'), { type: 'number', value: '230', tol: { rel: 0.01 }, mistakes: [{ id: 'lg', answer: '100', why: bi('Это десятичный логарифм. В теореме натуральный: ln 10¹⁰⁰ = 100·ln 10 ≈ 230.', 'This is the decimal logarithm. The theorem uses the natural one: ln 10¹⁰⁰ = 100·ln 10 ≈ 230.') }] }, { concepts: ['csmath.prime-distribution'], explain: bi('Простых много даже среди огромных чисел, поэтому найти их легко; трудно другое — разложить произведение двух таких простых. Это различие станет основой модуля 7.', 'Primes are plentiful even among huge numbers, so finding them is easy; what is hard is factoring the product of two such primes. Module 7 is built on that difference.') }),
    ]),
  ],
};
