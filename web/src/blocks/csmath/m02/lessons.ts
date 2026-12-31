// Lessons of module 2 «Что такое доказательство» (plan §5, module 2): the
// theorem and the direct proof, the contrapositive and proof by
// contradiction, cases, existence and counterexamples, the well-ordering
// principle and writing proofs that people read; then the proof workshop,
// the problems book and the final lesson.

import { bi } from '../../../core/i18n';
import type { Lesson, SourceLink } from '../../../core/types';
import { S, both } from '../sources';
import { history, howto, mcq, model, options, proof, quiz, task, text, toExam, math } from '../shared';
import { primeCounter } from './problems/counter';
import { EVEN_SQ, FACTOR, FE_CASES, FE_CONVERSE, FE_DIVIDE, ODD_SUM, SQ_PLUS, SQRT2, WORKSHOP } from './proofs';

const src = (title: string, url: string): SourceLink => ({ title, url });
const euler = src('Euler L. Extrait d’un lettre de M. Euler le père à M. Bernoulli (E461). Nouveaux Mémoires de l’Académie royale de Berlin, année 1772 (1774), 35–36', 'https://scholarlycommons.pacific.edu/euler-works/461/');
const miller = src('Miller S. J., Montague D. Irrationality From The Book. Mathematics Magazine 85 (2012), 110–114; arXiv:0909.4913', 'https://arxiv.org/abs/0909.4913');

const id = (x: string) => `csmath.m02.${x}`;
const L = (slug: string) => `csmath.${slug}`;

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние, которые выглядят правдоподобно, но неверны. Кнопка «В доказательство» переносит строку вниз, в собираемое доказательство, а стрелки ↑ и ↓ или Alt со стрелками меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не годится, и объясняет почему. Годится любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and among them are extra lines that look plausible but are wrong. The Add to the proof button moves a line down into the proof being built, and the arrows ↑ and ↓ or Alt with the arrow keys change its place. Check shows the first line that is out of place or does not fit and explains why. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'Доказательство пишется пронумерованными шагами. В каждом шаге выберите утверждение, затем обоснование: «предположим», определение, известный факт, правило или «следует из шагов», и номера шагов, на которые опирается этот шаг. «Проверить» отмечает каждый шаг и объясняет, чего не хватает в неверном. Последним шагом должно стоять утверждение теоремы.',
  'A proof is written in numbered steps. For each step choose the statement, then the justification: “assume”, a definition, a known fact, a rule or “follows from steps”, and the numbers of the steps it rests on. Check marks every step and explains what is missing in a wrong one. The last step must be the statement of the theorem.',
);
const MATH_HOWTO = howto(
  'math-howto',
  'Ответ вписывается в поле под задачей в виде n = 7 или одним числом, а кнопка «Проверить» подставляет его в утверждение и сообщает, опровергает ли он утверждение. Кнопка «Другой вариант» выдаёт задачу с другим выражением.',
  'The answer goes into the field under the task as n = 7 or as a bare number, and the Check button substitutes it into the claim and says whether it refutes the claim. The Another variant button gives a task with another expression.',
);

// ── 2.1 ──

const L21: Lesson = {
  id: L('what-is-proof'),
  block: 'csmath',
  title: bi('Теорема и прямое доказательство', 'The theorem and the direct proof'),
  summary: bi('Вы видите, почему даже длинная проверка случаев подряд ничего не доказывает, узнаёте, чем гипотеза отличается от теоремы, разбираете прямое доказательство и собираете своё из блоков.', 'You see why even a long run of checked cases proves nothing, learn how a conjecture differs from a theorem, study a direct proof and assemble your own from blocks.'),
  introduces: ['csmath.theorem', 'csmath.direct-proof'],
  uses: ['csmath.implication', 'csmath.quantifier', 'csmath.prime', 'csmath.divisibility'],
  tier: 'core',
  minutes: 35,
  sources: both(S.mcs, S.proofBlocks, euler),
  sections: [
    text(
      'hook',
      'Коллега Вера пишет генератор тестовых данных, и ей нужны большие простые числа. Она замечает, что выражение n² + n + 41 при n = 1 даёт 43, при n = 2 даёт 47, при n = 3 даёт 53, и все эти числа простые. Вера проверяет программой все n до 39, получает 39 простых чисел подряд и заключает, что выражение даёт простое число при любом натуральном n. Модель ниже повторяет проверку Веры, и в ней видно, права ли она.',
      'A colleague, Vera, is writing a test data generator and needs large primes. She notices that the expression n² + n + 41 gives 43 at n = 1, 47 at n = 2, 53 at n = 3, and all these numbers are prime. Vera checks every n up to 39 with a program, gets 39 primes in a row and concludes that the expression gives a prime for every natural n. The model below repeats Vera’s check, and it shows whether she is right.',
      'hook',
    ),
    model('vera', 'csmath.m02.hunter', bi(
      'Каждая точка на доске означает одно проверенное значение n: тёмная точка говорит, что число n² + n + 41 при этом n простое, а красная говорит, что составное. Ручка «Проверить до N» задаёт, до какого n идёт проверка. Сейчас она стоит на 39, как у Веры. Сдвиньте её на одно деление вправо и посмотрите на сороковую точку. Список «Утверждение» выбирает другие утверждения, к ним курс вернётся в уроке «Разбор случаев, существование и контрпример».',
      'Each dot on the board is one checked value of n: a dark dot says that n² + n + 41 is prime for this n, and a red dot says it is composite. The Check up to N knob sets how far the check goes. It now stands at 39, as Vera’s did. Move it one step to the right and look at the fortieth dot. The Claim list chooses other claims; the course returns to them in the lesson “Cases, existence and counterexamples”.',
    ), undefined, { params: { claim: 'euler', N: 39 } }),
    text(
      'theorem',
      'При n = 40 число равно 40² + 40 + 41 = 41 · 41, и оно составное: тридцать девять удачных проверок подряд не уберегли Веру от ошибки. Утверждение Веры имеет вид «для каждого натурального n число n² + n + 41 простое». Это высказывание с квантором всеобщности из урока «Предикаты и кванторы», и оно говорит о бесконечном количестве чисел. Проверка любого конечного числа случаев оставляет непроверенными бесконечно много остальных. Пока утверждение не доказано, его называют гипотезой. [[csmath.theorem|Теоремой]] утверждение становится тогда, когда для него есть доказательство: рассуждение, которое шаг за шагом выводит его из определений и уже доказанных фактов, причём каждый шаг можно проверить.',
      'At n = 40 the number is 40² + 40 + 41 = 41 · 41, and it is composite: thirty-nine successful checks in a row did not save Vera from the mistake. Vera’s claim has the form “for every natural n the number n² + n + 41 is prime”. This is a proposition with the universal quantifier of the lesson “Predicates and quantifiers”, and it speaks about infinitely many numbers. Checking any finite number of cases leaves infinitely many others unchecked. Until the claim is proved, it is called a conjecture. A claim becomes a [[csmath.theorem|theorem]] when it has a proof: an argument that derives it step by step from definitions and facts already proved, with every step checkable.',
    ),
    text(
      'direct',
      'Самый простой способ доказать утверждение вида P → Q — [[csmath.direct-proof|прямое доказательство]]: предположить, что P верно, и цепочкой верных шагов прийти к Q. Докажем так, что сумма двух нечётных чисел чётна. Здесь P — «m и n нечётны», а Q — «m + n чётно».\n\nСначала нужны определения. Целое число n нечётно, если n = 2k + 1 для некоторого целого k, и чётно, если n = 2k. Пусть m и n нечётны. По определению m = 2a + 1 и n = 2b + 1 для каких-то целых a и b; буквы разные, потому что числа могут быть разными. Сложим: m + n = 2a + 2b + 2 = 2(a + b + 1). Число a + b + 1 целое, поэтому m + n имеет вид 2·(целое) и по определению чётно. Обратите внимание, что доказательство не проверяло ни одного конкретного числа: оно работает для любых m и n сразу, потому что a и b ничем не ограничены.',
      'The simplest way to prove a claim of the form P → Q is a [[csmath.direct-proof|direct proof]]: assume P holds and reach Q by a chain of valid steps. Let us prove this way that the sum of two odd numbers is even. Here P is “m and n are odd” and Q is “m + n is even”.\n\nFirst we need definitions. An integer n is odd if n = 2k + 1 for some integer k, and even if n = 2k. Let m and n be odd. By definition m = 2a + 1 and n = 2b + 1 for some integers a and b; the letters differ because the numbers may differ. Add them: m + n = 2a + 2b + 2 = 2(a + b + 1). The number a + b + 1 is an integer, so m + n has the form 2·(an integer) and is even by definition. Note that the proof checked no particular number: it works for all m and n at once, because a and b are not restricted in any way.',
      'explain',
    ),
    quiz('q-letters', [
      mcq(id('q-letters'), bi('Почему в доказательстве нечётные числа записаны как 2a + 1 и 2b + 1, а не оба как 2a + 1?', 'Why does the proof write the odd numbers as 2a + 1 and 2b + 1 rather than both as 2a + 1?'), options(
        [bi('Одна буква значила бы m = n', 'One letter would mean m = n'), bi('Да: разные буквы оставляют числа независимыми.', 'Yes: different letters keep the numbers independent.')],
        [bi('Так короче, а результат от выбора букв не зависит', 'It is shorter, and the result does not depend on the letters'), bi('Дело не в краткости: с одной буквой доказательство говорило бы о сумме m + m.', 'It is not about brevity: with one letter the proof would speak about the sum m + m.')],
      ), { concepts: ['csmath.direct-proof'] }),
    ]),
    BLOCKS_HOWTO,
    proof('p-odd-sum', ODD_SUM.blocks, bi('Сумма двух нечётных чисел', 'The sum of two odd numbers'), bi('Соберите из блоков доказательство того, что сумма двух нечётных целых чисел чётна. Две строки лишние.', 'Assemble from blocks the proof that the sum of two odd integers is even. Two lines are extra.')),
    ...history(
      'euler',
      bi('Многочлен Эйлера', 'Euler’s polynomial'),
      bi('Выражение Веры знал Леонард Эйлер: в письме, напечатанном в 1774 году, он отметил, что 41 − x + x² простое при всех x от 0 до 40.', 'Vera’s expression was known to Leonhard Euler: in a letter printed in 1774 he noted that 41 − x + x² is prime for every x from 0 to 40.'),
      bi(
        'Это выражение известно давно. Леонард Эйлер в письме Бернулли, напечатанном в 1774 году в «Новых записках» Берлинской академии за 1772 год, привёл формулу 41 − x + x² и заметил, что при x = 0, 1, 2, … , 40 она даёт только простые числа. Если подставить x = n + 1, формула Эйлера превращается в n² + n + 41, так что Вера заново открыла его наблюдение. Эйлер не утверждал, что формула работает всегда: он говорил о сорока одном значении, которые проверил.',
        'This expression has been known for a long time. Leonhard Euler, in a letter to Bernoulli printed in 1774 in the Berlin Academy’s “Nouveaux Mémoires” for 1772, gave the formula 41 − x + x² and noted that for x = 0, 1, 2, …, 40 it yields only primes. Substituting x = n + 1 turns Euler’s expression into n² + n + 41, so Vera rediscovered his observation. Euler did not claim that the formula always works: he spoke of the forty-one values he had checked.',
      ),
    ),
    quiz('exit', [
      mcq(id('q-conj'), bi('Программа проверила утверждение «для каждого n…» на первом миллиарде n и не нашла исключений. Как называть это утверждение?', 'A program checked a claim “for every n…” on the first billion values of n and found no exceptions. What should the claim be called?'), options(
        [bi('Гипотезой: доказательства всё ещё нет', 'A conjecture: there is still no proof'), bi('Да: миллиард проверок оставляет непроверенными бесконечно много случаев.', 'Yes: a billion checks leave infinitely many cases unchecked.')],
        [bi('Теоремой, раз исключений не нашлось на миллиарде проверок', 'A theorem, since a billion checks found no exception'), bi('Теоремой утверждение становится только после доказательства.', 'A claim becomes a theorem only after a proof.')],
      ), { concepts: ['csmath.theorem'], key: true }),
    ]),
    text('next', 'Прямой путь от P к Q находится не всегда. Следующий урок показывает два обходных пути: можно доказать вместо утверждения равносильное ему, в котором посылка и заключение переставлены и взяты с отрицанием, а можно допустить, что утверждение ложно, и прийти к противоречию.', 'A direct route from P to Q cannot always be found. The next lesson shows two detours: you can prove an equivalent statement in which the premise and the conclusion are swapped and negated, or you can suppose the statement false and arrive at a contradiction.', 'exit'),
  ],
};

// ── 2.2 ──

const L22: Lesson = {
  id: L('contrapositive-contradiction'),
  block: 'csmath',
  title: bi('Контрапозиция и доказательство от противного', 'The contrapositive and proof by contradiction'),
  summary: bi('Вы узнаёте, какое из утверждений, составленных из импликации перестановкой и отрицанием её частей, равносильно исходному, доказываете от противного, что √2 нельзя записать дробью, и видите это доказательство на модели из квадратов.', 'You learn which of the statements built from an implication by swapping and negating its parts is equivalent to the original, prove by contradiction that √2 cannot be written as a fraction, and see the proof on a model of squares.'),
  introduces: ['csmath.contrapositive', 'csmath.contradiction-proof'],
  uses: ['csmath.implication', 'csmath.logical-equivalence', 'csmath.direct-proof', 'csmath.theorem'],
  tier: 'core',
  minutes: 40,
  sources: both(S.mcs, S.bookOfProof, miller),
  sections: [
    text(
      'hook',
      'Попробуйте доказать прямо: «если n² чётно, то n чётно». Из n² = 2k нужно получить что-то о самом n, а извлечь корень из 2k так, чтобы осталось целое число, не получается. Утверждение верное, но прямой путь упирается в стену. Этот урок даёт два обходных пути, и оба опираются на логику из модуля 1.',
      'Try to prove directly: “if n² is even, then n is even”. From n² = 2k you need something about n itself, and taking the square root of 2k so that an integer remains does not work. The claim is true, but the direct route runs into a wall. This lesson gives two detours, and both rest on the logic of module 1.',
      'hook',
    ),
    model('mirror', 'csmath.m02.mirror', bi(
      'Переключатели «Поменять таблички местами» и «Приписать «не» к обеим табличкам» превращают исходное утверждение в одно из трёх других. «Шаг вперёд» проходит по четырём картинкам погоды и отмечает, какую из них утверждение запрещает. Попробуйте все четыре сочетания переключателей.',
      'The Swap the plates and Add “not” to both plates toggles turn the original statement into one of three others. Step forward goes through the four weather pictures and marks the one the statement forbids. Try all four combinations of the toggles.',
    )),
    text(
      'contrapositive',
      'Из импликации P → Q можно составить три связанных с ней утверждения. Обратное утверждение Q → P меняет посылку и заключение местами. Противоположное утверждение ¬P → ¬Q отрицает обе части. [[csmath.contrapositive|Контрапозиция]] ¬Q → ¬P делает и то и другое. Модель показала, что равносильна исходному только контрапозиция: она запрещает ту же картинку «посылка истинна, а заключение ложно». Обратное утверждение не следует из исходного: асфальт бывает мокрым и без дождя.\n\nПоэтому вместо «если n² чётно, то n чётно» можно доказать контрапозицию «если n нечётно, то n² нечётно», а она доказывается прямо: n = 2k + 1, и n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.',
      'Three statements can be built from an implication P → Q. The converse Q → P swaps the premise and the conclusion. The inverse ¬P → ¬Q negates both parts. The [[csmath.contrapositive|contrapositive]] ¬Q → ¬P does both. The model showed that only the contrapositive is equivalent to the original: it forbids the same picture, “the premise is true and the conclusion false”. The converse does not follow from the original: the asphalt can be wet without rain.\n\nSo instead of “if n² is even, then n is even” one can prove the contrapositive “if n is odd, then n² is odd”, and that one is proved directly: n = 2k + 1, and n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.',
    ),
    BLOCKS_HOWTO,
    proof('p-even-square', EVEN_SQ.blocks, bi('Через контрапозицию', 'Through the contrapositive'), bi('Соберите доказательство того, что из чётности n² следует чётность n. Одна строка доказывает не то утверждение.', 'Assemble the proof that n² even implies n even. One line proves the wrong statement.')),
    text(
      'contradiction',
      'Второй обходной путь — [[csmath.contradiction-proof|доказательство от противного]]. Чтобы доказать утверждение S, допускают, что верно ¬S, и выводят из этого противоречие, то есть получают какое-то утверждение вместе с его отрицанием. Раз из допущения следует ложь, допущение ложно, и верно S. Это правило ¬I из урока «Вывод по правилам», только записанное словами.\n\nКлассический пример такого доказательства касается числа √2. Допустим, что √2 = p/q, где p и q целые и дробь несократима. Тогда p² = 2q², значит, p² чётно, и по только что доказанному p чётно: p = 2r. Подставим: 4r² = 2q², то есть q² = 2r², и q тоже чётно. Но тогда p и q оба делятся на 2, и дробь p/q можно сократить, а мы выбрали её несократимой. Противоречие показывает, что допущение ложно и √2 нельзя записать дробью.',
      'The second detour is [[csmath.contradiction-proof|proof by contradiction]]. To prove a claim S, one assumes ¬S and derives a contradiction from it, that is, obtains some statement together with its negation. Since the assumption leads to a falsehood, the assumption is false, and S holds. This is the rule ¬I of the lesson “Deduction by rules” written in words.\n\nThe classic example of such a proof concerns the number √2. Suppose √2 = p/q, where p and q are integers and the fraction is in lowest terms. Then p² = 2q², so p² is even, and by what we just proved p is even: p = 2r. Substitute: 4r² = 2q², that is, q² = 2r², and q is even too. But then p and q are both divisible by 2, and the fraction p/q can be reduced, while we chose it in lowest terms. The contradiction shows that the assumption is false and √2 cannot be written as a fraction.',
      'explain',
    ),
    text(
      'descent-intro',
      'У этого доказательства есть геометрический вариант, который Стивен Миллер и Дэвид Монтегю в статье 2012 года называют геометрическим доказательством Тенненбаума. Он показывает противоречие на картинке: если бы квадрат с целой стороной был равен по площади двум одинаковым квадратам с целой стороной, то нашлась бы такая же пара поменьше, затем ещё меньше, и так без конца. А бесконечно уменьшаться целые положительные числа не могут.',
      'This proof has a geometric version, which Steven Miller and David Montague in a 2012 paper call Tennenbaum’s geometric proof. It shows the contradiction in a picture: if a square with a whole side had the area of two equal squares with a whole side, there would be such a pair that is smaller, then smaller still, without end. And whole positive numbers cannot decrease forever.',
      'look',
    ),
    model('descent', 'csmath.m02.descent', bi(
      '«Шаг вперёд» кладёт два маленьких квадрата в углы большого, выделяет их перекрытие и пустые углы и складывает из них новую пару квадратов. Ручка «С чего начать» переключает модель между допущением о целых сторонах и почти точным решением со сторонами 17 и 12, при котором площади отличаются на одну клетку. Прежде чем построить перекрытие, модель спросит, какой будет его сторона.',
      'Step forward lays the two small squares into the corners of the big one, highlights their overlap and the empty corners and makes a new pair of squares from them. The Where to start knob switches the model between the assumption of whole sides and the near miss with sides 17 and 12, where the areas differ by one cell. Before building the overlap, the model asks what its side will be.',
    )),
    STEPS_HOWTO,
    proof('p-sqrt2', SQRT2.steps, bi('√2 иррационально', '√2 is irrational'), bi('Запишите доказательство от противного пронумерованными шагами. У каждого шага укажите обоснование и шаги, на которые он опирается.', 'Write the proof by contradiction in numbered steps. Give each step its justification and the steps it rests on.')),
    quiz('exit', [
      mcq(id('q-converse'), bi('Доказано: «если сервис прошёл нагрузочный тест, то он выдерживает 1000 запросов в секунду». Что из этого следует?', 'Proved: “if a service passed the load test, it handles 1000 requests per second”. What follows?'), options(
        [bi('Если сервис не выдерживает 1000 запросов в секунду, то он не прошёл тест', 'If a service does not handle 1000 requests per second, it did not pass the test'), bi('Да, это контрапозиция, и она равносильна доказанному.', 'Yes, this is the contrapositive, and it is equivalent to what was proved.')],
        [bi('Если сервис выдерживает 1000 запросов в секунду, то он прошёл тест', 'If a service handles 1000 requests per second, it passed the test'), bi('Это обратное утверждение, оно не следует из доказанного: сервис мог выдерживать такую нагрузку и ни разу не проходить тест.', 'This is the converse, and it does not follow: the service may never have taken the test.')],
        [bi('Если сервис не прошёл тест, то он не выдерживает 1000 запросов в секунду', 'If a service did not pass the test, it does not handle 1000 requests per second'), bi('Это противоположное утверждение, оно тоже не следует.', 'This is the inverse, and it does not follow either.')],
      ), { concepts: ['csmath.contrapositive'], key: true }),
    ]),
    text('next', 'Следующий урок разбирает ещё три приёма: делить все возможности на случаи, доказывать существование, не показывая предмета, и опровергать утверждение одним примером.', 'The next lesson takes up three more methods: splitting all possibilities into cases, proving existence without showing the object, and refuting a claim with a single example.', 'exit'),
  ],
};

// ── 2.3 ──

const L23: Lesson = {
  id: L('cases-counterexamples'),
  block: 'csmath',
  title: bi('Разбор случаев, существование и контрпример', 'Cases, existence and counterexamples'),
  summary: bi('Вы охотитесь за контрпримерами на модели, доказываете утверждение разбором случаев по остаткам и разбираете доказательство существования, которое не показывает искомые числа.', 'You hunt for counterexamples on a model, prove a claim by cases on remainders and study an existence proof that does not show the numbers it finds.'),
  introduces: ['csmath.cases-proof', 'csmath.existence-proof', 'csmath.counterexample'],
  uses: ['csmath.theorem', 'csmath.direct-proof', 'csmath.contradiction-proof', 'csmath.quantifier', 'csmath.negation-rules'],
  tier: 'core',
  minutes: 35,
  sources: both(S.mcs, S.bookOfProof),
  sections: [
    text(
      'hook',
      'Вернёмся к Вере и её выражению n² + n + 41. В первом уроке модуля сороковая точка оказалась красной, и одного этого n хватило, чтобы опровергнуть утверждение Веры, хотя тридцать девять проверок подряд его подтверждали. Так устроено любое утверждение «для каждого»: по правилу отрицания кванторов из урока «Предикаты и кванторы» отрицание «для каждого n» звучит как «существует n, для которого утверждение неверно». Модель ниже ищет такие n перебором уже для трёх утверждений.',
      'Back to Vera and her expression n² + n + 41. In the first lesson of the module the fortieth dot turned red, and that one n was enough to refute Vera’s claim, although thirty-nine checks in a row had confirmed it. Every “for every” claim works this way: by the rule of negating quantifiers of the lesson “Predicates and quantifiers”, the negation of “for every n” is “there exists an n for which the claim fails”. The model below looks for such n by brute force, now for three claims.',
      'hook',
    ),
    model('hunter', 'csmath.m02.hunter', bi(
      'Ручка «Утверждение» выбирает одно из трёх утверждений, а ручка «Проверить до N» задаёт, сколько случаев проверить. Модель ставит по точке на каждый случай: тёмную, если утверждение на нём верно, и красную, если нет. Начните с первого утверждения и N = 39, затем увеличьте N на единицу. Под моделью две задачи: найти первый контрпример к первому и ко второму утверждениям.',
      'The Claim knob chooses one of three claims, and the Check up to N knob sets how many cases to check. The model puts a dot for each case: dark if the claim holds on it and red if not. Start with the first claim and N = 39, then raise N by one. Under the model are two tasks: find the first counterexample to the first and to the second claim.',
    )),
    text(
      'counterexample',
      'Красная точка на n = 40 — это [[csmath.counterexample|контрпример]]: один предмет, на котором утверждение «для каждого» ложно. При n = 40 получается 40² + 40 + 41 = 40·41 + 41 = 41², а 41² составное. Одного контрпримера хватает, чтобы опровергнуть утверждение целиком, и никакое число подтверждений этого не отменит. У третьего утверждения модели, гипотезы Гольдбаха, все точки остаются тёмными, сколько бы случаев вы ни проверили, но и эта гипотеза не доказана: тёмные точки говорят лишь о том, что в проверенных случаях утверждение верно.',
      'The red dot at n = 40 is a [[csmath.counterexample|counterexample]]: one object on which a “for every” claim fails. At n = 40 we get 40² + 40 + 41 = 40·41 + 41 = 41², and 41² is composite. One counterexample is enough to refute the whole claim, and no number of confirmations cancels it. The third claim of the model, Goldbach’s conjecture, keeps all its dots dark however far you check, but it is not proved either: dark dots only say that the claim holds in the cases checked.',
    ),
    MATH_HOWTO,
    task({ id: id('t-counter'), title: bi('Найдите контрпример', 'Find a counterexample'), prompt: bi('Утверждение: «для каждого натурального n число {f} простое». Найдите n ≥ 1, при котором оно ложно.', 'Claim: “for every natural n the number {f} is prime”. Find an n ≥ 1 for which it fails.'), gen: primeCounter }),
    text(
      'cases',
      'Иногда утверждение легче доказать по частям. [[csmath.cases-proof|Разбор случаев]] делит все возможности на несколько случаев, которые вместе покрывают всё, и доказывает утверждение в каждом. Чаще всего случаи берут по остаткам: каждое целое число либо чётно, либо нечётно, и третьего не дано.\n\nДокажем так, что n² + n чётно для каждого целого n. Если n = 2k, то n² + n = 4k² + 2k = 2(2k² + k), и это чётное число. Если n = 2k + 1, то n² + n = n(n + 1) = (2k + 1)(2k + 2) = 2(2k + 1)(k + 1), и это тоже чётное число. Других случаев нет, значит, утверждение верно для всех n. Важно, что случаи покрывают все возможности: два случая «n = 0» и «n = 1» были бы двумя примерами, а не доказательством.',
      'Sometimes a claim is easier to prove in parts. [[csmath.cases-proof|Proof by cases]] splits all possibilities into several cases that together cover everything, and proves the claim in each. Most often the cases are taken by remainders: every integer is either even or odd, and there is no third option.\n\nLet us prove this way that n² + n is even for every integer n. If n = 2k, then n² + n = 4k² + 2k = 2(2k² + k), an even number. If n = 2k + 1, then n² + n = n(n + 1) = (2k + 1)(2k + 2) = 2(2k + 1)(k + 1), also an even number. There are no other cases, so the claim holds for all n. What matters is that the cases cover every possibility: two cases “n = 0” and “n = 1” would be two examples, not a proof.',
      'explain',
    ),
    BLOCKS_HOWTO,
    proof('p-square-plus', SQ_PLUS.blocks, bi('Разбор двух случаев', 'Two cases'), bi('Соберите доказательство того, что n² + n чётно для каждого целого n.', 'Assemble the proof that n² + n is even for every integer n.')),
    text(
      'existence',
      'Утверждение «существует x, такой что…» доказывают [[csmath.existence-proof|доказательством существования]]. Конструктивное доказательство предъявляет такой x. Неконструктивное доказательство устанавливает, что x есть, но не говорит, какой он. Пример из учебника MCS: существуют ли иррациональные a и b, для которых aᵇ рационально?\n\nРассмотрим число √2^√2. Если оно рационально, подходят a = b = √2. Если оно иррационально, возьмём a = √2^√2 и b = √2: тогда aᵇ = √2^(√2·√2) = √2² = 2, а это рациональное число. В обоих случаях нужная пара есть, хотя доказательство так и не сказало, какой из случаев верен. Здесь разбор случаев служит доказательству существования.',
      'A claim “there exists an x such that…” is proved by an [[csmath.existence-proof|existence proof]]. A constructive proof exhibits such an x. A non-constructive one proves that x exists without saying which it is. An example from the MCS textbook: are there irrational a and b such that aᵇ is rational?\n\nConsider the number √2^√2. If it is rational, a = b = √2 fit. If it is irrational, take a = √2^√2 and b = √2: then aᵇ = √2^(√2·√2) = √2² = 2, a rational number. In both cases the required pair exists, although the proof never said which case holds. Here a proof by cases serves an existence proof.',
    ),
    quiz('exit', [
      mcq(id('q-refute'), bi('Утверждение: «каждое число вида 2ⁿ + 1 при натуральном n простое». Что его опровергает?', 'Claim: “every number of the form 2ⁿ + 1 with natural n is prime”. What refutes it?'), options(
        [bi('n = 3: 2³ + 1 = 9 = 3·3', 'n = 3: 2³ + 1 = 9 = 3·3'), bi('Да: одного контрпримера достаточно.', 'Yes: one counterexample is enough.')],
        [bi('При n = 1, 2, 4 получаются простые числа 3, 5 и 17', 'n = 1, 2, 4 give 3, 5 and 17, which are prime'), bi('Подтверждающие примеры утверждение не опровергают, но и не доказывают.', 'Confirmations neither refute nor prove anything.')],
        [bi('Утверждение нельзя опровергнуть, не проверив все n', 'The claim cannot be refuted without checking every n'), bi('Для опровержения «для каждого» хватает одного случая.', 'One case is enough to refute a “for every” claim.')],
      ), { concepts: ['csmath.counterexample'], key: true }),
    ]),
    text('next', 'Следующий урок даёт ещё один приём, который понадобится в модуле 4: если у утверждения есть контрпримеры, среди них есть наименьший, и доказательство можно строить вокруг него.', 'The next lesson gives one more method, needed in module 4: if a claim has counterexamples, there is a least one among them, and the proof can be built around it.', 'exit'),
  ],
};

// ── 2.4 ──

const L24: Lesson = {
  id: L('least-element'),
  block: 'csmath',
  title: bi('Принцип наименьшего элемента', 'The well-ordering principle'),
  summary: bi('Вы узнаёте, почему у любого непустого множества натуральных чисел есть наименьший элемент, и доказываете с помощью этого принципа, что каждое число больше 1 раскладывается в произведение простых чисел.', 'You learn why every non-empty set of natural numbers has a least element, and use it to prove that every number greater than 1 is a product of primes.'),
  introduces: ['csmath.well-ordering'],
  uses: ['csmath.contradiction-proof', 'csmath.counterexample', 'csmath.prime', 'csmath.theorem'],
  tier: 'core',
  minutes: 30,
  sources: both(S.mcs),
  sections: [
    text(
      'hook',
      'Возьмите любой набор натуральных чисел: номера свободных портов, размеры файлов в байтах, номера версий. Среди них всегда есть наименьшее. С отрицательными числами так не выйдет: среди −1, −2, −3, … наименьшего нет. С положительными дробями тоже не выйдет: среди них нет наименьшей, потому что половина любой из них ещё меньше. Это различие кажется мелким, но на нём держится целый способ доказательства.',
      'Take any collection of natural numbers: numbers of free ports, file sizes in bytes, version numbers. There is always a least one among them. This does not work with negative numbers: among −1, −2, −3, … there is no least. Nor with fractions: there is no least positive fraction, because half of any of them is smaller still. The difference looks small, but a whole method of proof rests on it.',
      'hook',
    ),
    text(
      'principle',
      '[[csmath.well-ordering|Принцип наименьшего элемента]] говорит: у каждого непустого множества натуральных чисел есть наименьший элемент. Учебник MCS принимает его без доказательства как особое свойство неотрицательных целых чисел и называет его одним из важнейших правил доказательства в дискретной математике.\n\nДоказательство с этим принципом устроено так. Чтобы доказать, что утверждение верно для всех натуральных чисел, допускают противное: множество C контрпримеров не пусто. Тогда в C есть наименьший контрпример m. Затем показывают, что из m можно получить контрпример ещё меньше, и это противоречит тому, что m наименьший. Значит, C пусто.',
      'The [[csmath.well-ordering|well-ordering principle]] says: every non-empty set of natural numbers has a least element. The MCS textbook takes it without proof as a special property of the nonnegative integers and calls it one of the most important proof rules in discrete mathematics.\n\nA proof with this principle goes like this. To prove that a claim holds for all natural numbers, assume the opposite: the set C of counterexamples is not empty. Then C has a least counterexample m. Next show that m yields an even smaller counterexample, which contradicts m being the least. So C is empty.',
      'explain',
    ),
    text(
      'factor',
      'Так доказывают, что каждое целое число больше 1 можно записать произведением простых чисел; одно простое число считается произведением из одного множителя. Допустим, что есть числа, для которых это неверно, и пусть m — наименьшее из них. Число m не простое, иначе оно само было бы таким произведением. Значит, m = a·b, где a и b больше 1 и меньше m. Так как они меньше наименьшего контрпримера, сами они не контрпримеры и раскладываются в произведения простых чисел. Перемножив эти разложения, получим разложение m, а m было контрпримером. Противоречие показывает, что контрпримеров нет.',
      'This is how one proves that every integer greater than 1 can be written as a product of primes; a single prime counts as a product of one factor. Suppose there are numbers for which this fails, and let m be the least of them. The number m is not prime, otherwise it would itself be such a product. So m = a·b, where a and b are greater than 1 and less than m. Since they are less than the least counterexample, they are not counterexamples themselves and are products of primes. Multiplying these products gives a product for m, while m was a counterexample. The contradiction shows that there are no counterexamples.',
    ),
    BLOCKS_HOWTO,
    proof('p-factor', FACTOR.blocks, bi('Разложение на простые', 'Factoring into primes'), bi('Соберите доказательство через наименьший контрпример. Одна строка опирается на принцип, которого нет.', 'Assemble the proof through the least counterexample. One line relies on a principle that does not exist.')),
    quiz('q-where', [
      mcq(id('q-rational'), bi('Почему такое доказательство не сработало бы для положительных дробей?', 'Why would such a proof not work for positive fractions?'), options(
        [bi('У множества положительных дробей может не быть наименьшего элемента', 'A set of positive fractions may have no least element'), bi('Да: принцип верен для натуральных чисел, а для дробей нет.', 'Yes: the principle holds for natural numbers but not for fractions.')],
        [bi('Дроби нельзя перемножать', 'Fractions cannot be multiplied'), bi('Перемножать дроби можно; не хватает наименьшего элемента.', 'Fractions can be multiplied; what is missing is a least element.')],
      ), { concepts: ['csmath.well-ordering'] }),
    ]),
    task({ id: id('t-least'), title: bi('Наименьший элемент', 'The least element'), prompt: bi('Множество C состоит из натуральных n ≥ 1, для которых n² + n + 41 составное. Чему равен наименьший элемент C?', 'The set C consists of the natural numbers n ≥ 1 for which n² + n + 41 is composite. What is the least element of C?'), spec: { type: 'number', value: '40', hints: [bi('Вспомните, на каком n модель «Охотник за контрпримерами» поставила первую красную точку для этого выражения.', 'Recall at which n the Counterexample hunter model put the first red dot for this expression.')] } }),
    quiz('exit', [
      mcq(id('q-least-step'), bi('В доказательстве через наименьший контрпример m получено число k < m, для которого утверждение тоже ложно. Что из этого следует?', 'In a proof through the least counterexample m, a number k < m was found for which the claim also fails. What follows?'), options(
        [bi('Противоречие с выбором m', 'A contradiction with the choice of m'), bi('Да, и значит, контрпримеров нет вовсе.', 'Yes, and so there are no counterexamples at all.')],
        [bi('Нужно перейти к k и повторить', 'One should move to k and repeat'), bi('Повторять не нужно: противоречие уже получено.', 'No need to repeat: the contradiction is already there.')],
      ), { concepts: ['csmath.well-ordering'], key: true }),
    ]),
    text('next', 'Вы знаете уже пять способов доказательства. Последний урок модуля учит записывать доказательство так, чтобы его можно было проверить по шагам, и находить ошибки в чужих доказательствах.', 'You now know five methods of proof. The last lesson of the module teaches how to write a proof so that it can be checked step by step, and how to find mistakes in other people’s proofs.', 'exit'),
  ],
};

// ── 2.5 ──

const FE_HOWTO = howto(
  'fe-howto',
  'Прочитайте неверное доказательство, выберите шаг, в котором оно ломается, и причину из списка или напишите её своими словами. «Проверить» сообщает, найден ли шаг и верна ли причина.',
  'Read the false proof, choose the step where it breaks and the reason from the list, or write it in your own words. Check says whether the step was found and whether the reason is right.',
);

const L25: Lesson = {
  id: L('writing-proofs'),
  block: 'csmath',
  title: bi('Как писать доказательство, которое читают', 'Writing a proof people can read'),
  summary: bi('Вы осваиваете запись доказательства пронумерованными шагами с обоснованиями по Лэмпорту, список вопросов для проверки и находите ошибки в трёх неверных доказательствах.', 'You learn to write a proof in numbered steps with justifications after Lamport, a checklist of questions, and find the mistakes in three false proofs.'),
  introduces: ['csmath.proof-writing'],
  uses: ['csmath.direct-proof', 'csmath.contrapositive', 'csmath.contradiction-proof', 'csmath.cases-proof', 'csmath.counterexample'],
  tier: 'core',
  minutes: 30,
  sources: both(S.lamport, S.mcs),
  sections: [
    text(
      'hook',
      'Доказательство, записанное сплошным абзацем, трудно проверить: непонятно, на что опирается каждая фраза, и ошибка легко прячется в слове «очевидно». Ниже три таких доказательства, и каждое приходит к ложному выводу. Прежде чем искать ошибки, научимся записывать доказательства так, чтобы ошибкам негде было прятаться.',
      'A proof written as a solid paragraph is hard to check: it is unclear what each sentence rests on, and a mistake easily hides in the word “obviously”. Below are three such proofs, and each reaches a false conclusion. Before looking for the mistakes, let us learn to write proofs so that mistakes have nowhere to hide.',
      'hook',
    ),
    text(
      'lamport',
      'Информатик Лесли Лэмпорт в статье «How to Write a 21st Century Proof» предложил [[csmath.proof-writing|структурное доказательство]]: каждый шаг пронумерован, у каждого шага указано обоснование, то есть номера предыдущих шагов, определение или известный факт, на которые он опирается. Такую запись читатель проверяет шаг за шагом, как программу. Так же устроен режим «шаги с обоснованиями» в доказательствах этого модуля.\n\nПроверяя своё или чужое доказательство, задайте четыре вопроса. Что доказывается и не перепутаны ли местами посылка и заключение? Какие допущения сделаны и сняты ли они в конце? На что опирается каждый шаг, и названо ли это явно? Использовано ли каждое допущение, и не делится ли где-нибудь что-то на ноль?',
      'The computer scientist Leslie Lamport proposed in his paper “How to Write a 21st Century Proof” the [[csmath.proof-writing|structured proof]]: every step is numbered, and every step states its justification, that is, the numbers of earlier steps, the definition or the known fact it rests on. The reader checks such a proof step by step, like a program. The “steps with justifications” mode of this module’s proofs works the same way.\n\nWhen checking a proof, your own or someone else’s, ask four questions. What is being proved, and are the premise and the conclusion swapped? What assumptions are made, and are they discharged at the end? What does every step rest on, and is it named explicitly? Is every assumption used, and is nothing divided by zero anywhere?',
      'explain',
    ),
    FE_HOWTO,
    proof('fe-divide', FE_DIVIDE, bi('Ошибка 1. Единица равна двум', 'Mistake 1. One equals two'), bi('Найдите шаг, где доказательство ломается, и назовите причину.', 'Find the step where the proof breaks and name the reason.')),
    proof('fe-converse', FE_CONVERSE, bi('Ошибка 2. Делимость на 4', 'Mistake 2. Divisibility by 4'), bi('Найдите шаг, где доказательство ломается, и назовите причину.', 'Find the step where the proof breaks and name the reason.')),
    proof('fe-cases', FE_CASES, bi('Ошибка 3. Делимость на 6', 'Mistake 3. Divisibility by 6'), bi('Найдите шаг, где доказательство ломается, и назовите причину.', 'Find the step where the proof breaks and name the reason.')),
    quiz('exit', [
      mcq(id('q-check'), bi('Шаг доказательства звучит так: «очевидно, что n(n − 1) делится на 3». Какой вопрос из списка проверки здесь нужен?', 'A step of a proof reads: “obviously n(n − 1) is divisible by 3”. Which question of the checklist is needed here?'), options(
        [bi('Обоснование шага', 'Its justification'), bi('Да: слово «очевидно» не называет обоснования, а здесь обоснования и нет, потому что при n = 2 произведение n(n − 1) = 2 на 3 не делится.', 'Yes: “obviously” names no justification, and here there is none, because at n = 2 the product n(n − 1) = 2 is not divisible by 3.')],
        [bi('Сняты ли допущения', 'Whether the assumptions are discharged'), bi('Допущений этот шаг не вводит; вопрос в его обосновании.', 'This step introduces no assumptions; the question is its justification.')],
      ), { concepts: ['csmath.proof-writing'], key: true }),
    ]),
    text('next', 'Дальше вас ждут мастерская доказательств, где каждое из восьми доказательств нужно и собрать из блоков, и записать шагами, задачник и итоговый урок с экзаменом.', 'Next come the proof workshop, where each of eight proofs must be both assembled from blocks and written in steps, the problems book and the final lesson with the exam.', 'exit'),
  ],
};

// ── workshop ──

const W_TITLES = [
  bi('Произведение нечётных чисел', 'The product of odd numbers'),
  bi('Делимость суммы', 'Divisibility of a sum'),
  bi('Нечётная сумма', 'An odd sum'),
  bi('√3 иррационально', '√3 is irrational'),
  bi('Квадраты и остаток от деления на 4', 'Squares and the remainder mod 4'),
  bi('Простых чисел бесконечно много', 'There are infinitely many primes'),
  bi('Иррациональное в иррациональной степени', 'An irrational to an irrational power'),
  bi('Простой делитель', 'A prime divisor'),
];

const PROOFS: Lesson = {
  id: L('m02.proofs'),
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 2', 'Proof workshop of module 2'),
  summary: bi('В мастерской восемь доказательств, и каждое проходится в двух режимах: сначала его нужно собрать из блоков с лишними строками, затем записать пронумерованными шагами с обоснованиями.', 'The workshop has eight proofs, and each one goes through two modes: first you assemble it from blocks with extra lines, then you write it in numbered steps with justifications.'),
  introduces: [],
  uses: ['csmath.direct-proof', 'csmath.contrapositive', 'csmath.contradiction-proof', 'csmath.cases-proof', 'csmath.existence-proof', 'csmath.well-ordering', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 70,
  sources: both(S.mcs, S.proofBlocks, S.lamport),
  sections: [
    text('intro', 'Доказательства разложены по способам: сначала идут два прямых доказательства, затем доказательство через контрапозицию, два доказательства от противного, разбор случаев, доказательство существования и доказательство через наименьший контрпример. В каждом из них сначала соберите доказательство из блоков: так видна его структура. Затем запишите его шагами, выбирая обоснования сами: так проверяется, что вы понимаете, на что опирается каждый шаг.', 'The proofs are grouped by method: two direct proofs come first, then a proof by the contrapositive, two proofs by contradiction, a proof by cases, an existence proof and a proof through the least counterexample. In each, first assemble the proof from blocks: this shows its structure. Then write it in steps, choosing the justifications yourself: this checks that you understand what each step rests on.', 'explain'),
    BLOCKS_HOWTO,
    STEPS_HOWTO,
    ...WORKSHOP.flatMap((w, i) => [
      proof(`w${i + 1}-blocks`, w.blocks, bi(`Доказательство ${i + 1}. ${W_TITLES[i].ru}: из блоков`, `Proof ${i + 1}. ${W_TITLES[i].en}: from blocks`)),
      proof(`w${i + 1}-steps`, w.steps, bi(`Доказательство ${i + 1}. ${W_TITLES[i].ru}: шагами`, `Proof ${i + 1}. ${W_TITLES[i].en}: in steps`)),
    ]),
  ],
};

// ── problems ──

const method = (n: number, claim: ReturnType<typeof bi>, right: [ReturnType<typeof bi>, ReturnType<typeof bi>], ...wrong: [ReturnType<typeof bi>, ReturnType<typeof bi>][]) =>
  mcq(id(`pb-method-${n}`), bi(`Каким способом удобнее всего доказать или опровергнуть утверждение: «${claim.ru}»?`, `Which method suits best to prove or refute the claim: “${claim.en}”?`), options(right, ...wrong), { concepts: ['csmath.theorem'] });

const M_DIRECT = bi('прямое доказательство', 'a direct proof');
const M_CONTRA = bi('доказательство от противного', 'proof by contradiction');
const M_CASES = bi('разбор случаев', 'proof by cases');
const M_COUNTER = bi('контрпример', 'a counterexample');
const M_CONTRAPOS = bi('контрапозиция', 'the contrapositive');
const M_CHECK = bi('проверка всех чисел до миллиона', 'checking every number up to a million');

const PROBLEMS: Lesson = {
  id: L('m02.problems'),
  block: 'csmath',
  title: bi('Задачник модуля 2', 'Problems of module 2'),
  summary: bi('В задачнике вы ищете контрпримеры, которые проверка подставляет в утверждение, и выбираете, каким способом доказывать или опровергать утверждение.', 'In the problems you look for counterexamples, which the check substitutes into the claim, and choose the method by which a claim should be proved or refuted.'),
  introduces: [],
  uses: ['csmath.counterexample', 'csmath.direct-proof', 'csmath.contrapositive', 'csmath.contradiction-proof', 'csmath.cases-proof'],
  tier: 'core',
  minutes: 40,
  sources: both(S.mcs, S.bookOfProof),
  sections: [
    text('intro', 'Первые задачи просят опровергнуть утверждение: найдите n, при котором число составное, и проверка подставит его. Остальные спрашивают, каким способом удобнее доказывать утверждение; доказывать его самому не нужно.', 'The first problems ask you to refute a claim: find an n for which the number is composite, and the check substitutes it. The rest ask which method suits a claim best; you do not need to prove it yourself.', 'explain'),
    MATH_HOWTO,
    ...[1, 2, 3, 4].map((k) => task({ id: id(`pb-counter-${k}`), title: bi(`Контрпример ${k}`, `Counterexample ${k}`), prompt: bi('Утверждение: «для каждого натурального n число {f} простое». Найдите n ≥ 1, при котором оно ложно.', 'Claim: “for every natural n the number {f} is prime”. Find an n ≥ 1 for which it fails.'), gen: primeCounter })),
    quiz('pb-methods', [
      method(1, bi('√7 иррационально', '√7 is irrational'), [M_CONTRA, bi('Да: допускают √7 = p/q и приходят к противоречию с несократимостью.', 'Yes: assume √7 = p/q and reach a contradiction with lowest terms.')], [M_COUNTER, bi('Утверждение верно, контрпримера у него нет.', 'The claim is true; it has no counterexample.')], [M_CHECK, bi('Проверка конечного числа знаков ничего не доказывает.', 'Checking finitely many digits proves nothing.')]),
      method(2, bi('n³ − n делится на 2 для каждого целого n', 'n³ − n is divisible by 2 for every integer n'), [M_CASES, bi('Да: достаточно разобрать случаи «n чётно» и «n нечётно».', 'Yes: it is enough to consider the cases “n even” and “n odd”.')], [M_COUNTER, bi('Утверждение верно, поэтому контрпримера у него нет.', 'The claim is true, so it has no counterexample.')], [M_CONTRA, bi('Можно, но разбор двух случаев короче и прямее.', 'One could, but two cases are shorter and more direct.')]),
      method(3, bi('каждое нечётное число больше 1 простое', 'every odd number greater than 1 is prime'), [M_COUNTER, bi('Да: число 9 нечётное, но 9 = 3·3.', 'Yes: 9 is odd, but 9 = 3·3.')], [M_DIRECT, bi('Утверждение ложно, доказать его нельзя.', 'The claim is false, it cannot be proved.')]),
      method(4, bi('если n² нечётно, то n нечётно', 'if n² is odd, then n is odd'), [M_CONTRAPOS, bi('Да: «если n чётно, то n² чётно» доказывается прямо.', 'Yes: “if n is even, then n² is even” is proved directly.')], [M_COUNTER, bi('Утверждение верно, поэтому контрпримера у него нет.', 'The claim is true, so it has no counterexample.')], [M_CHECK, bi('Проверка конечного числа случаев не доказывает утверждение о всех n.', 'Checking finitely many cases does not prove a claim about all n.')]),
      method(5, bi('произведение двух чётных чисел чётно', 'the product of two even numbers is even'), [M_DIRECT, bi('Да: 2a·2b = 2(2ab).', 'Yes: 2a·2b = 2(2ab).')], [M_CONTRA, bi('Можно, но прямой путь короче.', 'One could, but the direct route is shorter.')]),
      method(6, bi('a² + b² ≥ 2ab для любых вещественных a и b', 'a² + b² ≥ 2ab for all real a and b'), [M_DIRECT, bi('Да: a² + b² − 2ab = (a − b)² ≥ 0.', 'Yes: a² + b² − 2ab = (a − b)² ≥ 0.')], [M_COUNTER, bi('Утверждение верно, поэтому контрпримера у него нет.', 'The claim is true, so it has no counterexample.')], [M_CONTRA, bi('Можно, но прямая выкладка в одну строку проще.', 'One could, but a one-line direct computation is simpler.')]),
    ]),
  ],
};

// ── final ──

const FINAL: Lesson = {
  id: L('m02.final'),
  block: 'csmath',
  title: bi('Итоги модуля 2', 'Module 2 summary'),
  summary: bi('Вы отвечаете Вере, повторяете способы доказательства и переходите к экзамену модуля.', 'You answer Vera, review the methods of proof and move on to the module exam.'),
  introduces: [],
  uses: ['csmath.counterexample', 'csmath.contrapositive', 'csmath.contradiction-proof', 'csmath.cases-proof', 'csmath.well-ordering', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 25,
  sources: both(S.mcs),
  sections: [
    text(
      'return',
      'Вера утверждала, что n² + n + 41 простое при любом натуральном n, и проверила это до n = 39. Теперь вы можете ответить ей. При n = 40 получается 40² + 40 + 41 = 40·41 + 41 = 41·41 = 1681, а это составное число. Утверждение ложно, и для опровержения хватило одного контрпримера. Тридцать девять удачных проверок ничего не доказывали, потому что утверждение говорило о каждом натуральном n, а проверено было конечное их количество. Если бы Вера хотела доказать своё утверждение, ей понадобилось бы рассуждение для всех n сразу, как в доказательствах этого модуля.',
      'Vera claimed that n² + n + 41 is prime for every natural n and checked it up to n = 39. Now you can answer her. At n = 40 we get 40² + 40 + 41 = 40·41 + 41 = 41·41 = 1681, a composite number. The claim is false, and one counterexample was enough to refute it. Thirty-nine successful checks proved nothing, because the claim spoke about every natural n, and only finitely many were checked. Had Vera wanted to prove her claim, she would have needed an argument for all n at once, as in the proofs of this module.',
      'hook',
    ),
    text('summary', 'В этом модуле вы узнали, чем теорема отличается от гипотезы, и освоили шесть способов: прямое доказательство, контрапозицию, доказательство от противного, разбор случаев, доказательство существования и наименьший контрпример. Вы научились записывать доказательство шагами с обоснованиями и находить ошибки в чужих доказательствах. Вопросы ниже проверяют всё это вместе.', 'In this module you learned how a theorem differs from a conjecture and mastered six methods: the direct proof, the contrapositive, proof by contradiction, proof by cases, the existence proof and the least counterexample. You learned to write a proof in steps with justifications and to find mistakes in other people’s proofs. The questions below check all of this together.'),
    quiz('final-quiz', [
      math(id('fq-counter'), bi('Утверждение: «для каждого натурального n число n² − n + 41 простое». Найдите n ≥ 1, при котором оно ложно.', 'Claim: “for every natural n the number n² − n + 41 is prime”. Find an n ≥ 1 for which it fails.'), { type: 'counterexample', claim: 'isprime(n^2 - n + 41)', vars: ['n'], where: ['n >= 1'], int: true }, { concepts: ['csmath.counterexample'] }),
      mcq(id('fq-vera'), bi('Почему проверка до n = 39 не доказывала утверждение Веры?', 'Why did checking up to n = 39 not prove Vera’s claim?'), options(
        [bi('Проверено конечное число случаев', 'Only finitely many cases were checked'), bi('Да: утверждение говорит о бесконечно многих n, а проверка охватила только тридцать девять из них.', 'Yes: the claim speaks about infinitely many n, and the check covered only thirty-nine of them.')],
        [bi('Нужно было проверить до n = 100', 'One should have checked up to n = 100'), bi('Любой конечный предел оставляет бесконечно много случаев непроверенными.', 'Any finite limit leaves infinitely many cases unchecked.')],
      ), { concepts: ['csmath.theorem'] }),
      mcq(id('fq-equiv'), bi('Какое утверждение равносильно «если тесты зелёные, то сборка прошла»?', 'Which statement is equivalent to “if the tests are green, the build passed”?'), options(
        [bi('Если сборка не прошла, то тесты не зелёные', 'If the build did not pass, the tests are not green'), bi('Да, это контрапозиция.', 'Yes, this is the contrapositive.')],
        [bi('Если сборка прошла, то тесты зелёные', 'If the build passed, the tests are green'), bi('Это обратное утверждение.', 'This is the converse.')],
      ), { concepts: ['csmath.contrapositive'] }),
      mcq(id('fq-contra'), bi('С чего начинается доказательство от противного утверждения «√11 иррационально»?', 'How does a proof by contradiction of “√11 is irrational” begin?'), options(
        [bi('Допустим, √11 = p/q, дробь несократима', 'Suppose √11 = p/q in lowest terms'), bi('Да: допускается отрицание доказываемого.', 'Yes: the negation of the claim is assumed.')],
        [bi('Допустим, что √11 иррационально', 'Suppose √11 is irrational'), bi('Это допущение того, что нужно доказать, а не его отрицания.', 'This assumes what must be proved rather than its negation.')],
      ), { concepts: ['csmath.contradiction-proof'] }),
      mcq(id('fq-cases'), bi('Доказательство разбирает случаи «n делится на 3» и «n даёт остаток 1 при делении на 3». Чего не хватает?', 'A proof considers the cases “n is divisible by 3” and “n leaves remainder 1 when divided by 3”. What is missing?'), options(
        [bi('Случая «остаток 2»', 'The case “remainder 2”'), bi('Да: при делении на 3 бывают остатки 0, 1 и 2, и случай с остатком 2 пропущен.', 'Yes: division by 3 leaves remainder 0, 1 or 2, and the case of remainder 2 is missing.')],
        [bi('Ничего', 'Nothing'), bi('Число 5 не попадает ни в один из двух случаев.', 'The number 5 falls into neither of the two cases.')],
      ), { concepts: ['csmath.cases-proof'] }),
    ]),
    toExam('to-exam', 'csmath.exam.m02', 'В экзамене модуля пять заданий: доказательство от противного шагами, контрпример с проверкой подстановкой, выбор способа доказательства, прямое доказательство из блоков и задание за пределами уроков. Первые два задания критические. Справочник курса открыт на всё время экзамена.', 'The module exam has five tasks: a proof by contradiction in steps, a counterexample checked by substitution, choosing a method of proof, a direct proof from blocks and a task beyond the lessons. The first two tasks are critical. The course handbook is open for the whole exam.'),
  ],
};

export const M02_LESSONS: Lesson[] = [L21, L22, L23, L24, L25, PROOFS, PROBLEMS, FINAL];
