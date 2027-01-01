// Lessons 4.1 «Индукция как цепочка домино» and 4.2 «Сильная индукция».
// Words of later lessons (invariant, state machine, recursive definition,
// strong induction in 4.1) are not used before their lessons: the
// concept-order test forbids them.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { math, mcq, model, only, options, proof, quiz, text } from '../shared';
import { check, M4 } from './kit';
import { COINS, T_POWERS } from './proofs';

export const INDUCTION: Lesson = {
  id: 'csmath.induction-dominoes',
  block: 'csmath',
  title: bi('Индукция как цепочка домино', 'Induction as a chain of dominoes'),
  summary: bi(
    'Вы роняете ряд костяшек домино и видите, какие две части нужны доказательству обо всех натуральных n: база и шаг. Затем вы разбираете доказательство формулы суммы 1 + 2 + … + n по шаблону из пяти частей, покрываете доску уголками и доказываете формулу сами.',
    'You knock over a row of dominoes and see which two parts a proof about every natural n needs: the base and the step. Then you study the proof of the formula for 1 + 2 + … + n in a five-part template, tile a board with L-shaped pieces and prove a formula yourself.',
  ),
  introduces: ['csmath.induction'],
  uses: ['csmath.sum-notation', 'csmath.power', 'csmath.predicate', 'csmath.theorem', 'csmath.direct-proof'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.cs103induction, M4.golomb),
  sections: [
    text(
      'hook',
      'Сумму всех чисел от 1 до n можно не складывать по одному: она равна $\\dfrac{n(n+1)}{2}$, то есть $1 + 2 + \\dots + n = \\dfrac{n(n+1)}{2}$. Эту формулу программа проверит для первого миллиона n за секунду, но, как вы видели в модуле 2, миллион проверок ничего не доказывает про миллион первое число. Нужен способ доказать утверждение сразу для всех натуральных n, и он похож на ряд костяшек домино. Если толкнуть первую костяшку и каждая достаёт до следующей, упадут все костяшки, сколько бы их ни было, и модель ниже показывает это на тридцати костяшках.',
      'The sum of all numbers from 1 to n need not be added up one by one: it equals $\\dfrac{n(n+1)}{2}$, that is, $1 + 2 + \\dots + n = \\dfrac{n(n+1)}{2}$. A program checks this formula for the first million values of n in a second, but, as you saw in module 2, a million checks prove nothing about the million and first number. We need a way to prove the statement for every natural n at once, and that way resembles a row of dominoes. If the first domino is pushed and each one reaches the next, all of them fall, however many there are, and the model below shows this on thirty dominoes.',
      'hook',
    ),
    model(
      'dominoes',
      'csmath.m04.dominoes',
      bi(
        'Нажмите «Проиграть», чтобы падение прошло по ряду, или кнопку «Шаг вперёд» со значком ▶, чтобы перейти к нему одним шагом. Затем выключите ручку «База проверена»: перед этим модель спросит, сколько костяшек упадёт. Ручка «Шаг доказан для всех k» делает костяшки высокими или низкими, а режим поломки отодвигает 18-ю костяшку и тоже начинается с вопроса.',
        'Press Play to let the fall run along the row, or the Step forward button with the ▶ sign to go to it in one step. Then turn off the Base checked knob: before that the model asks how many dominoes will fall. The Step proved for every k knob makes the dominoes tall or short, and the break mode moves the 18th domino away and also starts with a question.',
      ),
    ),
    text(
      'what',
      'Модель показала, что цепочке нужны обе части. Без толчка не падает ни одна костяшка, даже если все они стоят как надо; без правильной расстановки падает только первая костяшка; а один зазор останавливает все костяшки, которые стоят за ним. Доказательство по [[csmath.induction|математической индукции]] устроено так же. Чтобы доказать предикат P(n), то есть утверждение, которое зависит от числа n, для всех целых n ≥ n₀, доказывают две вещи. **База индукции:** утверждение P(n₀) верно; обычно его проверяют вычислением. **Шаг индукции:** для произвольного k ≥ n₀ из P(k) следует P(k + 1); коротко это записывают P(k) ⇒ P(k + 1), и стрелка ⇒ читается «следует». В шаге утверждение P(k) считают верным (это допущение называют предположением индукции) и выводят из него P(k + 1). После этого P(n) верно для всех n ≥ n₀: база роняет первую костяшку, а шаг передаёт падение от каждой костяшки к следующей.\n\nНа этом приёме держится весь модуль. Функция двоичного поиска в сервисе иногда работает бесконечно, а иногда возвращает неверный индекс, и тесты на десятке массивов этого не ловят. К концу модуля вы запишете утверждение, которое функция сохраняет на каждом шаге, докажете по нему, что она отвечает верно и останавливается, и по доказательству найдёте строку с ошибкой.',
      'The model showed that the chain needs both parts. Without a push nothing falls, even if the dominoes are placed right; without the right placement only the first one falls; and one gap stops everything behind it. A proof by [[csmath.induction|mathematical induction]] works the same way. To prove a predicate P(n), that is, a statement that depends on the number n, for all integers n ≥ n₀, you prove two things. **The base case:** P(n₀) holds, usually checked by computation. **The inductive step:** for an arbitrary k ≥ n₀, P(k) implies P(k + 1); for short this is written P(k) ⇒ P(k + 1), and the arrow ⇒ reads “implies”. In the step P(k) is assumed (this is the induction hypothesis), and P(k + 1) is derived from it. After that P(n) holds for all n ≥ n₀: the base knocks over the first domino, and the step passes the fall from each domino to the next.\n\nThe whole module rests on this device. A binary search function in a service sometimes runs forever and sometimes returns a wrong index, and tests on a dozen arrays do not catch it. By the end of the module you will write down a statement the function keeps at every step, prove from it that the function answers correctly and stops, and find the line with the bug through the proof.',
    ),
    text(
      'example',
      'Разберём доказательство формулы суммы. Обозначим S(n) = 1 + 2 + … + n; по определению S(1) = 1 и S(n) = S(n − 1) + n.\n\n**1. Утверждение.** P(n): $S(n) = \\dfrac{n(n+1)}{2}$.\n\n**2. Индукция.** Ведём индукцию по n, начиная с n = 1.\n\n**3. База.** При n = 1 слева S(1) = 1, справа 1·2/2 = 1. Стороны равны, P(1) верно.\n\n**4. Шаг.** Пусть k ≥ 1 и P(k) верно: $S(k) = \\dfrac{k(k+1)}{2}$. Докажем P(k + 1), то есть $S(k+1) = \\dfrac{(k+1)(k+2)}{2}$. Цепочка равенств ниже записана по одному преобразованию в строке, и после каждой строки сказано, на чём она держится.',
      'Let us study the proof of the sum formula. Write S(n) = 1 + 2 + … + n; by definition S(1) = 1 and S(n) = S(n − 1) + n.\n\n**1. The statement.** P(n): $S(n) = \\dfrac{n(n+1)}{2}$.\n\n**2. Induction.** We use induction on n, starting at n = 1.\n\n**3. Base.** At n = 1 the left side is S(1) = 1 and the right side is 1·2/2 = 1. The sides are equal, so P(1) holds.\n\n**4. Step.** Let k ≥ 1 and suppose P(k): $S(k) = \\dfrac{k(k+1)}{2}$. We prove P(k + 1), that is, $S(k+1) = \\dfrac{(k+1)(k+2)}{2}$. The chain of equalities below takes one transformation per line, and each line says what it rests on.',
    ),
    // One transformation per line, so the chain can be copied step by step (UX report 31.12.2026, #18).
    text(
      'example-chain',
      'Шаг записывается цепочкой равенств, и каждая её строка делает одно преобразование и называет его причину:\n\n$S(k+1) = S(k) + (k+1)$ по определению суммы;\n\n$\\phantom{S(k+1)} = \\dfrac{k(k+1)}{2} + (k+1)$ по предположению индукции;\n\n$\\phantom{S(k+1)} = \\dfrac{k(k+1)}{2} + \\dfrac{2(k+1)}{2}$, потому что k + 1 записали дробью со знаменателем 2;\n\n$\\phantom{S(k+1)} = \\dfrac{k(k+1) + 2(k+1)}{2}$, потому что дроби с одним знаменателем складывают по числителям;\n\n$\\phantom{S(k+1)} = \\dfrac{(k+1)(k+2)}{2}$, потому что общий множитель k + 1 вынесли за скобку.\n\nПоследняя строка и есть P(k + 1).\n\n**5. Заключение.** По индукции P(n) верно для каждого целого n ≥ 1.',
      'The step is written as a chain of equalities, and each line of it makes one transformation and names its reason:\n\n$S(k+1) = S(k) + (k+1)$ by the definition of the sum;\n\n$\\phantom{S(k+1)} = \\dfrac{k(k+1)}{2} + (k+1)$ by the induction hypothesis;\n\n$\\phantom{S(k+1)} = \\dfrac{k(k+1)}{2} + \\dfrac{2(k+1)}{2}$, because k + 1 was written as a fraction with denominator 2;\n\n$\\phantom{S(k+1)} = \\dfrac{k(k+1) + 2(k+1)}{2}$, because fractions with one denominator add by their numerators;\n\n$\\phantom{S(k+1)} = \\dfrac{(k+1)(k+2)}{2}$, because the common factor k + 1 was taken out of the brackets.\n\nThe last line is P(k + 1).\n\n**5. Conclusion.** By induction P(n) holds for every integer n ≥ 1.',
    ),
    check('why-step', [
      mcq(
        'csmath.induction-dominoes.why-ih',
        bi('В шаге S(k) заменили на k(k + 1)/2. Почему так можно?', 'In the step S(k) was replaced by k(k + 1)/2. Why is that allowed?'),
        options(
          [bi('Предположение индукции', 'The induction hypothesis'), bi('Это предположение индукции: в шаге P(k) считается верным.', 'It is the induction hypothesis: in the step P(k) is taken as true.')],
          [bi('Это проверено в базе', 'It was checked in the base'), bi('База проверила только случай n = 1, а k в шаге произвольно.', 'The base checked only n = 1, and k is arbitrary.')],
          [bi('Так мы и хотим доказать', 'That is what we want to prove'), bi('Доказать нужно P(k + 1). Утверждение P(k) в шаге предполагается, а не доказывается, и порочного круга здесь нет, потому что k меньше k + 1.', 'What must be proved is P(k + 1); in the step P(k) is assumed, not proved, and that is not circular, because k is less than k + 1.')],
        ),
        { concepts: ['csmath.induction'] },
      ),
    ]),
    text(
      'tromino-intro',
      'Индукция годится не только для формул. Возьмём квадратную доску со стороной 2ⁿ и вырежем из неё одну клетку где угодно. Можно ли покрыть остальные клетки уголками — фигурами из трёх клеток в форме буквы Г? Соломон Голомб доказал в 1954 году, что это можно сделать всегда, и построил доказательство как индукцию по n. Утверждение P(n): доску 2ⁿ × 2ⁿ с любой вырезанной клеткой можно покрыть уголками. База индукции: при n = 0 доска 1 × 1 состоит из одной вырезанной клетки, и покрывать нечего. Шаг индукции показан на модели ниже: доска делится на четыре четверти, один уголок кладётся в центр, и каждая четверть превращается в такую же задачу на доске 2ᵏ × 2ᵏ, которую решает P(k).',
      'Induction is not only for formulas. Take a square board with side 2ⁿ and cut one cell out of it anywhere. Can the other cells be covered by L-shaped pieces of three cells? Solomon Golomb proved in 1954 that they always can, and his proof is an induction on n. The statement P(n): a 2ⁿ × 2ⁿ board with any cell cut out can be covered by pieces. Base: at n = 0 the 1 × 1 board consists of the one cut-out cell, and there is nothing to cover. The step is shown on the model below: the board splits into four quarters, one piece goes in the centre, and every quarter becomes the same problem on a 2ᵏ × 2ᵏ board, which P(k) solves.',
    ),
    model(
      'tromino',
      'csmath.m04.tromino',
      bi(
        'Модель открыта на доске 8 × 8, где первый уголок уже лежит в центре. Кнопка «Шаг вперёд» со значком ▶ кладёт уголки следующего уровня, а «Проиграть» проходит все уровни сама; перед вторым уровнем модель спросит, сколько уголков понадобится на всю доску. Ручка «Показатель n» меняет размер доски от 2 × 2 до 32 × 32, а ручка «Где вырезана клетка» переносит вырезанную клетку, тёмную в красной рамке.',
        'The model opens on an 8 × 8 board with the first piece already in the centre. The Step forward button with the ▶ sign places the pieces of the next level, and Play goes through all the levels by itself; before the second level the model asks how many pieces the whole board will need. The Exponent n knob changes the board size from 2 × 2 to 32 × 32, and the Where the cell is cut out knob moves the cut-out cell, the dark one in a red frame.',
      ),
    ),
    check('tromino-tasks', [
      math(
        'csmath.induction-dominoes.tromino-count',
        bi('Сколько уголков нужно, чтобы покрыть доску 16 × 16 с одной вырезанной клеткой?', 'How many pieces are needed to cover a 16 × 16 board with one cell cut out?'),
        { type: 'number', value: '85', exact: true, mistakes: [{ id: 'no-hole', answer: '256/3', why: bi('Одна клетка вырезана, поэтому покрыть нужно 255 клеток, а 255 / 3 = 85.', 'One cell is cut out: 255 cells must be covered, and 255 / 3 = 85.') }] },
        { concepts: ['csmath.induction'] },
      ),
      mcq(
        'csmath.induction-dominoes.tromino-ih',
        bi('В шаге доказательства про уголки к каждой четверти применяют P(k). Почему это законно для трёх четвертей, в которых ничего не вырезано?', 'In the step of the tromino proof P(k) is applied to each quarter. Why is that legitimate for the three quarters in which nothing is cut out?'),
        options(
          [bi('Центральный уголок вырезает в них клетку', 'The centre piece cuts a cell from each'), bi('Уголок в центре занимает в каждой из них одну клетку, и её можно считать вырезанной.', 'The centre piece takes one cell in each of them, and that cell can be treated as cut out.')],
          [bi('Для них P(k) не нужно: они покрываются и так', 'They do not need P(k): they are covered anyway'), bi('Доску 2ᵏ × 2ᵏ без вырезанной клетки уголками покрыть нельзя, потому что число её клеток 4ᵏ не делится на 3.', 'A 2ᵏ × 2ᵏ board with no cell cut out cannot be covered by pieces: 4ᵏ is not divisible by 3.')],
          [bi('P(k) говорит о любой доске любого размера', 'P(k) speaks about any board of any size'), bi('P(k) говорит только о доске 2ᵏ × 2ᵏ с одной вырезанной клеткой.', 'P(k) speaks only about a 2ᵏ × 2ᵏ board with one cell cut out.')],
        ),
        { concepts: ['csmath.induction'] },
      ),
    ]),
    ...only(
      ['beginner', 'intermediate'],
      text(
        'template',
        'Оба доказательства уложились в одни и те же пять частей. Курс CS103 Стэнфордского университета советует писать каждое доказательство по индукции по этому шаблону, и автоматическая проверка ниже требует того же. Во-первых, запишите, что такое P(n): утверждение о числе n, а не число и не формула без знака равенства. Во-вторых, назовите переменную и значение, с которого идёт индукция. В-третьих, проверьте базу вычислением. В-четвёртых, в шаге предположите P(k), докажите P(k + 1) и обязательно сошлитесь на предположение: шаг, который его не использует, обычно означает, что доказательство на самом деле прямое или в нём ошибка. Самая частая ошибка состоит в том, чтобы предположить P(k + 1), то есть то, что нужно доказать. В-пятых, сделайте заключение обо всех n от базы и дальше.',
        'Both proofs fitted the same five parts. Stanford’s CS103 course recommends writing every proof by induction in this template, and the automatic check below requires the same. First, write what P(n) is: a statement about the number n, not a number and not an expression without an equals sign. Second, name the variable and the value the induction starts from. Third, check the base by computation. Fourth, in the step assume P(k), prove P(k + 1) and be sure to cite the hypothesis: a step that does not use it usually means that the proof is in fact direct or has a mistake. The most common mistake is to assume P(k + 1), that is, what must be proved. Fifth, conclude about every n from the base on.',
      ),
    ),
    ...only(
      ['experienced'],
      text(
        'template-short',
        'Проверка ниже требует шаблона CS103 из пяти частей: P(n) равенством, переменная и начало, база вычислением, шаг «P(k) ⇒ P(k + 1)» цепочкой равенств с хотя бы одной ссылкой на предположение и заключение обо всех n ≥ n₀.',
        'The check below requires the five-part CS103 template: P(n) as an equation, the variable and the start, the base by computation, the step “P(k) ⇒ P(k + 1)” as a chain of equalities with at least one citation of the hypothesis, and a conclusion about every n ≥ n₀.',
      ),
    ),
    proof(
      'prove-powers',
      T_POWERS,
      bi('Сумма степеней двойки', 'The sum of powers of two'),
      bi('Докажите по шаблону, что 1 + 2 + 4 + … + 2ⁿ⁻¹ = 2ⁿ − 1. Пишите W(k) для суммы первых k слагаемых и ^ для степени: 2^(k+1). Цепочка шага начинается с левой части P(k + 1), то есть с W(k + 1), и каждой строкой преобразует её, пока не получится правая часть 2^(k+1) − 1. В цепочке отметьте переход, который опирается на предположение индукции.', 'Prove in the template that 1 + 2 + 4 + … + 2ⁿ⁻¹ = 2ⁿ − 1. Write W(k) for the sum of the first k terms and ^ for a power: 2^(k+1). The chain of the step starts with the left side of P(k + 1), that is, with W(k + 1), and transforms it line by line until it reaches the right side 2^(k+1) − 1. In the chain mark the link that rests on the induction hypothesis.'),
    ),
    check('missing', [
      mcq(
        'csmath.induction-dominoes.missing-base',
        bi('«Докажем, что n² + n + 1 чётно. Шаг: если k² + k + 1 чётно, то (k + 1)² + (k + 1) + 1 = (k² + k + 1) + 2(k + 1) тоже чётно». Шаг верен. Что не так с доказательством?', '“We prove that n² + n + 1 is even. Step: if k² + k + 1 is even, then (k + 1)² + (k + 1) + 1 = (k² + k + 1) + 2(k + 1) is even too.” The step is valid. What is wrong with the proof?'),
        options(
          [bi('Нет базы, и проверить её не удастся', 'There is no base, and it cannot be checked'), bi('Верно: шаг без базы ничего не доказывает, а базу здесь не проверить ни при каком n. Уже при n = 1 получается 3, и вообще n² + n всегда чётно, поэтому n² + n + 1 всегда нечётно.', 'Right: a step without a base proves nothing, and here the base fails at every n. Already at n = 1 we get 3, and in general n² + n is always even, so n² + n + 1 is always odd.')],
          [bi('Шаг не ссылается на предположение', 'The step does not cite the hypothesis'), bi('Шаг ссылается на предположение: k² + k + 1 чётно по предположению индукции.', 'It does: k² + k + 1 is even by the hypothesis.')],
          [bi('Ничего: утверждение доказано', 'Nothing: the statement is proved'), bi('n² + n всегда чётно, поэтому n² + n + 1 всегда нечётно. Шаг без базы похож на ряд костяшек, который никто не толкнул.', 'n² + n is always even, so n² + n + 1 is always odd. A step without a base is dominoes nobody pushed.')],
        ),
        { concepts: ['csmath.induction'] },
      ),
    ]),
    quiz('exit', [
      mcq(
        'csmath.induction-dominoes.exit',
        bi('Из чего состоит доказательство P(n) для всех n ≥ n₀ по индукции?', 'What does a proof of P(n) for all n ≥ n₀ by induction consist of?'),
        options(
          [bi('Из базы P(n₀) и шага P(k) ⇒ P(k + 1)', 'Base P(n₀), step P(k) ⇒ P(k + 1)'), bi('Из проверки P(n₀) и доказательства «P(k) ⇒ P(k + 1)» для произвольного k ≥ n₀.', 'A check of P(n₀) and a proof of “P(k) ⇒ P(k + 1)” for an arbitrary k ≥ n₀.')],
          [bi('Из проверки P(n) для первых нескольких n', 'Checks of P(n) for the first few n'), bi('Проверка первых случаев даёт только базу, а без шага о следующих n ничего не известно.', 'Checks are only the base; without the step nothing is known about further n.')],
          [bi('Из доказательства P(k + 1) в предположении P(k + 1)', 'A proof of P(k + 1) assuming P(k + 1)'), bi('Это порочный круг: предполагается то, что доказывается.', 'That is circular: it assumes what it proves.')],
        ),
        { concepts: ['csmath.induction'], explain: bi('В следующем уроке шагу понадобится опора не на одно P(k), а на несколько предыдущих случаев сразу.', 'In the next lesson the step will need to rest not on P(k) alone but on several earlier cases at once.') },
      ),
    ]),
  ],
};

export const STRONG: Lesson = {
  id: 'csmath.strong-induction-coins',
  block: 'csmath',
  title: bi('Сильная индукция', 'Strong induction'),
  summary: bi(
    'Вы набираете суммы монетами по 3 и 5 и замечаете, что каждая следующая сумма получается из суммы на 3 меньше. Это шаг, который опирается не на предыдущий случай, а на случай тремя раньше, и для него нужна сильная индукция с несколькими базами.',
    'You pay amounts with coins of 3 and 5 and notice that each next amount comes from the amount 3 less. This is a step that rests not on the previous case but on the case three back, and it needs strong induction with several base cases.',
  ),
  introduces: ['csmath.strong-induction'],
  uses: ['csmath.induction', 'csmath.prime', 'csmath.well-ordering'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.cs103induction),
  sections: [
    text(
      'hook',
      'Касса на парковке выдаёт сдачу только монетами по 3 и по 5 кредитов. Сумму 7 касса выдать не может: 3 + 3 = 6, одной монеты 5 мало, а 3 + 5 уже 8. С какой суммы касса справится с любой сдачей? Попробуйте ответить сами, прежде чем читать дальше: наберите несколько сумм от 8 до 15 и посмотрите, как одна получается из другой.',
      'A parking pay station gives change only in coins of 3 and 5 credits. It cannot give 7: 3 + 3 = 6, one coin of 5 is too little, and 3 + 5 is already 8. From which amount on can the pay station give any change? Try to answer yourself before reading on: pay a few amounts from 8 to 15 and see how one comes from another.',
      'hook',
    ),
    check('pay', [
      math('csmath.strong-induction-coins.pay-11', bi('Сколько монет по 3 нужно для суммы 11, если взять одну монету 5?', 'How many coins of 3 are needed for the amount 11 if one coin of 5 is used?'), { type: 'number', value: '2', exact: true }, { concepts: ['csmath.strong-induction'] }),
      math('csmath.strong-induction-coins.pay-14', bi('Сумма 11 = 5 + 3 + 3. Сколько всего монет нужно для суммы 14, если к набору для 11 добавить одну монету?', 'The amount 11 = 5 + 3 + 3. How many coins in all are needed for 14 if one coin is added to the set for 11?'), { type: 'number', value: '4', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('К трём монетам для суммы 11 добавляется ещё одна монета 3, и всего получается четыре монеты.', 'One more coin of 3 is added to the three coins for 11: four in all.') }] }, { concepts: ['csmath.strong-induction'] }),
    ]),
    text(
      'table',
      'Вот таблица первых сумм: 8 = 3 + 5, 9 = 3 + 3 + 3, 10 = 5 + 5, 11 = 8 + 3, 12 = 9 + 3, 13 = 10 + 3, 14 = 11 + 3, и так далее. Каждая сумма, начиная с 11, получается из суммы на 3 меньше добавлением одной монеты 3. Это похоже на шаг индукции, только опирается он не на P(k), а на P(k − 2): чтобы набрать k + 1, нужна сумма (k + 1) − 3. Обычная индукция предполагает лишь P(k), и про P(k − 2) ей сказать нечего.',
      'Here is a table of the first amounts: 8 = 3 + 5, 9 = 3 + 3 + 3, 10 = 5 + 5, 11 = 8 + 3, 12 = 9 + 3, 13 = 10 + 3, 14 = 11 + 3, and so on. Each amount from 11 on comes from the amount 3 less by adding one coin of 3. This resembles an inductive step, only it rests not on P(k) but on P(k − 2): to pay k + 1 you need the amount (k + 1) − 3. Ordinary induction assumes only P(k) and has nothing to say about P(k − 2).',
    ),
    text(
      'strong',
      '[[csmath.strong-induction|Сильная индукция]] разрешает шагу опираться на все предыдущие случаи сразу. Чтобы доказать P(n) для всех n ≥ n₀, доказывают базы и шаг: для произвольного k из того, что верны P(n₀), P(n₀ + 1), …, P(k), следует P(k + 1). По доказательной силе она не превосходит обычную индукцию: предикат Q(k) = «P(n₀), …, P(k) все верны» превращает сильную индукцию в обычную. Но доказательство удобнее записывать сильной индукцией, когда шаг опирается на случаи, отстоящие от k + 1 больше чем на один.\n\nДля монет шаг опирается на k − 2, и здесь кроется ловушка. Если проверить только базу 8, шаг для k + 1 = 9 сошлётся на сумму 6, а шаг для 10 сошлётся на сумму 7, но эти суммы набрать нельзя. Поэтому баз нужно столько, на сколько случаев шаг отступает назад, то есть три: 8, 9 и 10. С k + 1 = 11 шаг уже ссылается только на доказанные суммы.',
      '[[csmath.strong-induction|Strong induction]] lets the step rest on all earlier cases at once. To prove P(n) for all n ≥ n₀, you prove the base cases and the step: for an arbitrary k, if P(n₀), P(n₀ + 1), …, P(k) all hold, then P(k + 1) holds. It proves nothing ordinary induction cannot: the predicate Q(k) = “P(n₀), …, P(k) all hold” turns strong induction into ordinary induction. But it is more convenient to write when the step reaches back further than one case.\n\nFor the coins the step rests on k − 2, and there is a trap here. If only the base 8 is checked, the step for k + 1 = 9 cites 6, and for 10 it cites 7, and these amounts cannot be paid. So there must be as many base cases as the step reaches back: 8, 9 and 10. From k + 1 = 11 on the step cites only amounts already proved.',
    ),
    check('why-bases', [
      mcq(
        'csmath.strong-induction-coins.why-bases',
        bi('Почему в доказательстве про монеты нужны три базы, а не одна?', 'Why does the coin proof need three base cases rather than one?'),
        options(
          [bi('Шаг отступает на три случая назад', 'The step reaches three back'), bi('Шаг для k + 1 опирается на k − 2, поэтому для 9 и 10 ему нужны были бы 6 и 7, а их набрать нельзя.', 'The step for k + 1 rests on k − 2, so for 9 and 10 it would need 6 and 7, which cannot be paid.')],
          [bi('Три базы надёжнее одной', 'Three base cases are safer than one'), bi('Число баз не дело вкуса: их нужно столько, на сколько случаев шаг отступает назад.', 'The number of base cases is not a matter of taste: there are as many as the step reaches back.')],
          [bi('Так требует сильная индукция в любом доказательстве', 'Strong induction always requires three'), bi('Сильная индукция не задаёт число баз: в разложении на простые хватает одной базы n = 2.', 'Strong induction does not fix the number of base cases: the prime factorization proof needs only the base n = 2.')],
        ),
        { concepts: ['csmath.strong-induction'] },
      ),
    ]),
    proof(
      'prove-coins',
      COINS.blocks,
      bi('Сдача монетами по 3 и 5', 'Change in coins of 3 and 5'),
      bi('Соберите доказательство из блоков. Среди блоков есть два лишних: у каждого своя ошибка.', 'Assemble the proof from blocks. Two blocks are extra: each has its own mistake.'),
    ),
    ...only(
      ['beginner', 'intermediate'],
      text(
        'primes',
        'Второй пример сильной индукции вы уже встречали в модуле 2, только там он был записан через наименьший контрпример. Утверждение: каждое целое число n ≥ 2 раскладывается в произведение простых. База: 2 простое. Шаг: пусть все числа от 2 до k раскладываются. Если k + 1 простое, оно само и есть разложение. Если нет, то k + 1 = a·b, где 2 ≤ a, b ≤ k, и по предположению сильной индукции a и b раскладываются; перемножив разложения, получим разложение k + 1. Здесь шаг опирается на a и b, которые могут оказаться где угодно ниже k, поэтому обычной индукции с одним P(k) не хватает.',
        'You have met a second example of strong induction in module 2, only there it was written through the least counterexample. The statement: every integer n ≥ 2 is a product of primes. Base: 2 is prime. Step: suppose all numbers from 2 to k are products of primes. If k + 1 is prime, it is its own product. If not, k + 1 = a·b with 2 ≤ a, b ≤ k, and by the strong induction hypothesis a and b are products of primes; multiplying them gives a product for k + 1. Here the step rests on a and b, which may be anywhere below k, so ordinary induction with one P(k) is not enough.',
      ),
    ),
    ...only(
      ['experienced'],
      text(
        'primes-short',
        'Тот же приём доказывает разложение на простые: шаг для составного k + 1 = ab опирается на P(a) и P(b) при 2 ≤ a, b ≤ k. Сильная индукция и принцип наименьшего элемента из модуля 2 равносильны: одно доказательство переписывается в другое.',
        'The same device proves factorization into primes: the step for a composite k + 1 = ab rests on P(a) and P(b) with 2 ≤ a, b ≤ k. Strong induction and the well-ordering principle of module 2 are equivalent: one proof rewrites into the other.',
      ),
    ),
    check('tasks', [
      math('csmath.strong-induction-coins.four-seven', bi('Есть монеты по 4 и по 7. Какую наибольшую сумму ими набрать нельзя?', 'Coins of 4 and 7. What is the largest amount that cannot be paid with them?'), { type: 'number', value: '17', exact: true, mistakes: [{ id: 'thirteen', answer: '13', why: bi('13 набрать нельзя, но и 17 нельзя: 17 − 7 = 10 и 17 − 14 = 3 не делятся на 4.', '13 cannot be paid, but neither can 17: 17 − 7 = 10 and 17 − 14 = 3 are not divisible by 4.') }] }, { concepts: ['csmath.strong-induction'] }),
      math('csmath.strong-induction-coins.bases-4-7', bi('Для монет 4 и 7 шаг сильной индукции добавляет монету 4 к сумме (k + 1) − 4. Сколько баз подряд нужно проверить, начиная с 18?', 'For coins of 4 and 7 the strong induction step adds a coin of 4 to the amount (k + 1) − 4. How many consecutive base cases must be checked, starting at 18?'), { type: 'number', value: '4', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('Шаг отступает назад на 4, поэтому суммы 18, 19, 20 и 21 нужно проверить отдельно, а 22 уже получается из 18.', 'The step reaches back by 4: the amounts 18, 19, 20 and 21 must be checked separately, and 22 already comes from 18.') }] }, { concepts: ['csmath.strong-induction'] }),
    ]),
    quiz('exit', [
      mcq(
        'csmath.strong-induction-coins.exit',
        bi('Чем шаг сильной индукции отличается от шага обычной?', 'How does the step of strong induction differ from that of ordinary induction?'),
        options(
          [bi('Опирается на все P(n₀), …, P(k)', 'It rests on P(n₀), …, P(k)'), bi('Он может опираться на все случаи от базы до k, а не только на P(k).', 'It may rest on all cases from the base to k, not only on P(k).')],
          [bi('Он доказывает P(k + 2) вместо P(k + 1)', 'It proves P(k + 2) instead of P(k + 1)'), bi('Шаг сильной индукции по-прежнему доказывает P(k + 1).', 'It still proves P(k + 1).')],
          [bi('Он обходится без базы', 'It needs no base'), bi('Сильной индукции тоже нужна база, а иногда и несколько баз.', 'Base cases are needed, sometimes several.')],
        ),
        { concepts: ['csmath.strong-induction'], explain: bi('Следующий урок переносит индукцию с чисел на предметы, которые строятся по правилам: скобки, деревья, формулы.', 'The next lesson carries induction from numbers over to objects built by rules: brackets, trees, formulas.') },
      ),
    ]),
  ],
};
