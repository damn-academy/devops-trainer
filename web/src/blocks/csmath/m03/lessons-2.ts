// Lessons 3.3б, 3.4 and 3.5 of module 3 (plan §5, module 3): the inverse
// function and composition on the arrows model, infinite sets with Hilbert's
// hotel and Cantor's diagonal, and Russell's paradox with the halting problem.
// Historical claims are checked in foundations/math/build/log-w1-b.md.

import { bi } from '../../../core/i18n';
import type { Lesson, SourceLink } from '../../../core/types';
import { S, both } from '../sources';
import { formula, history, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { INVERSE_BIJ, RUSSELL } from './proofs';

const MOD = 'csmath.m03';

const src = (title: string, url: string): SourceLink => ({ title, url });
const CANTOR_1874 = src('Cantor G. Ueber eine Eigenschaft des Inbegriffes aller reellen algebraischen Zahlen. J. reine angew. Math. 77 (1874), 258–262', 'https://eudml.org/doc/148238');
const CANTOR_1891 = src('Cantor G. Ueber eine elementare Frage der Mannigfaltigkeitslehre. Jahresbericht der DMV 1 (1890/91), 75–78', 'https://eudml.org/doc/144383');
const KRAGH = src('Kragh H. The True (?) Story of Hilbert’s Infinite Hotel (2014), arXiv:1403.0059', 'https://arxiv.org/abs/1403.0059');
const RUSSELL_SEP = src('Irvine A. D., Deutsch H. Russell’s Paradox. Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/russell-paradox/');
const RUSSELL_1919 = src('Russell B. The Philosophy of Logical Atomism, VII. The Monist 29 (1919), 345–380', 'https://archive.org/details/jstor-27900748');
const TURING = src('Turing A. M. On Computable Numbers, with an Application to the Entscheidungsproblem. Proc. London Math. Soc. (2) 42 (1936–37), 230–265', 'https://doi.org/10.1112/plms/s2-42.1.230');
const TM_SEP = src('De Mol L. Turing Machines. Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/turing-machine/');

// ── 3.3б Inverse function and composition ────────────────────────────────

export const L33b: Lesson = {
  id: 'csmath.inverse-composition',
  block: 'csmath',
  title: bi('Обратная функция и композиция', 'Inverse function and composition'),
  summary: bi(
    'Вы обращаете стрелки сопоставления на живой модели и видите, что обратная функция есть только у биекции, учитесь выполнять функции одну за другой и проверять, какие свойства переходят на композицию.',
    'You turn round the arrows of a mapping on a living model and see that only a bijection has an inverse function, learn to apply functions one after another and check which properties pass to the composition.',
  ),
  introduces: ['csmath.inverse-function', 'csmath.composition'],
  uses: ['csmath.function-formal', 'csmath.injection', 'csmath.surjection', 'csmath.bijection', 'csmath.function', 'csmath.linear-function', 'csmath.direct-proof'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.bookOfProof, S.levin),
  sections: [
    text(
      'hook',
      'Компания объединила почту и календарь, и сопоставление записей работает. Через месяц приходит обратная задача: служба поддержки получает жалобу от владельца записи календаря и хочет найти его почтовый ящик. Нужна функция, которая идёт в обратную сторону. Вторая задача приходит одновременно: календарь связан с диском, и, зная почтовый ящик, нужно найти папку человека на диске, пройдя через календарь. Обе задачи решаются операциями над функциями, которые вводит этот урок.',
      'The company has joined mail and the calendar, and the mapping of accounts works. A month later the reverse task arrives: support gets a complaint from the owner of a calendar account and wants to find their mailbox. One needs a function that goes the other way. A second task arrives at the same time: the calendar is linked to the drive, and given a mailbox one has to find the person’s folder on the drive by going through the calendar. Both tasks are solved by operations on functions that this lesson introduces.',
      'hook',
    ),
    text(
      'look-intro',
      'Вернитесь к модели стрелок из прошлого урока. Пройдите исходное сопоставление до вердикта и нажмите «Обратить»: модель развернёт каждую стрелку и спросит, получится ли снова функция. Затем испортите сопоставление, направив две записи почты в одну запись календаря, или увеличьте второй сервис до пяти записей, и обратите стрелки ещё раз. Смотрите на правый столбик: из каждой его точки теперь должна выходить ровно одна стрелка.',
      'Go back to the arrows model of the last lesson. Step through the initial mapping to the verdict and press Turn round: the model reverses every arrow and asks whether the result is again a function. Then spoil the mapping by sending two mail accounts to one calendar account, or grow the second service to five accounts, and turn the arrows round again. Watch the right column: exactly one arrow must now leave each of its points.',
      'look',
    ),
    model(
      'arrows-back',
      'csmath.m03.arrows',
      bi(
        'Кнопка «Обратить» разворачивает все стрелки, кнопка «Вернуть» возвращает исходные. Поля под схемой меняют стрелки, а ручка «Сколько записей во втором сервисе» меняет число записей во втором сервисе. Шаги и карточки работают так же, как в прошлом уроке.',
        'The Turn round button reverses every arrow, the Back button restores the original ones. The fields under the diagram change the arrows, and the knob “How many accounts the second service has” changes the number of accounts in the second service. Steps and cards work as in the last lesson.',
      ),
      bi('Модель показала, когда разворот стрелок даёт функцию. Ниже это записано определением, и видно, почему нужны оба свойства биекции.', 'The model showed when reversing the arrows gives a function. Below it is written as a definition, and it is clear why both properties of a bijection are needed.'),
    ),
    text(
      'inverse',
      'Развёрнутые стрелки всегда образуют отношение из $B$ в $A$, но функцией оно бывает не всегда. Если $f$ склеивала два входа, то из их общего выхода выходят две обратные стрелки, и это не функция. Если $f$ пропускала элемент $B$, то из него не выходит ни одной стрелки, и это тоже не функция. Значит, развернуть стрелки и получить функцию можно тогда и только тогда, когда $f$ — биекция. Такую развёрнутую функцию называют [[csmath.inverse-function|обратной функцией]] и обозначают $f^{-1}$: $f^{-1}(b) = a$ тогда и только тогда, когда $f(a) = b$.\n\nЧтобы найти обратную функцию к функции, заданной формулой, решают уравнение $f(x) = y$ относительно $x$. Для $f(x) = 2x + 3$ получаем $x = (y - 3)/2$, то есть $f^{-1}(y) = (y - 3)/2$. Действия $f$ отменяются в обратном порядке: $f$ сначала умножает на 2 и потом прибавляет 3, а $f^{-1}$ сначала вычитает 3 и потом делит на 2.',
      'The reversed arrows always form a relation from $B$ to $A$, but it is not always a function. If $f$ glued two inputs together, two reversed arrows leave their common output, and that is not a function. If $f$ missed an element of $B$, no arrow leaves it, and that is not a function either. So reversing the arrows gives a function if and only if $f$ is a bijection. This reversed function is called the [[csmath.inverse-function|inverse function]] and written $f^{-1}$: $f^{-1}(b) = a$ if and only if $f(a) = b$.\n\nTo find the inverse of a function given by a formula, one solves the equation $f(x) = y$ for $x$. For $f(x) = 2x + 3$ we get $x = (y - 3)/2$, that is, $f^{-1}(y) = (y - 3)/2$. The steps of $f$ are undone in reverse order: $f$ first multiplies by 2 and then adds 3, while $f^{-1}$ first subtracts 3 and then divides by 2.',
      'explain',
      bi('Обратная функция существует только у биекции', 'Only a bijection has an inverse function'),
    ),
    quiz('inverse-why', [
      mcq(
        `${MOD}.q.inverse-why`,
        bi('В примере $f^{-1}(y) = (y - 3)/2$ сначала вычитается 3, а потом идёт деление. Почему не наоборот?', 'In the example $f^{-1}(y) = (y - 3)/2$ one first subtracts 3 and then divides. Why not the other way round?'),
        options(
          [bi('Последнее действие f нужно отменить первым', 'The last step of f must be undone first'), bi('f прибавляла 3 последней, поэтому f⁻¹ убирает слагаемое 3 первым, как одежду снимают в обратном порядке.', 'f added 3 last, so f⁻¹ removes this 3 first, the way clothes come off in reverse order.')],
          [bi('Порядок не важен, (y − 3)/2 = y/2 − 3', 'The order does not matter, (y − 3)/2 = y/2 − 3'), bi('Подставьте y = 5: (5 − 3)/2 = 1, а 5/2 − 3 = −0,5, и числа получились разные.', 'Substitute y = 5: (5 − 3)/2 = 1, while 5/2 − 3 = −0.5. These are different numbers.')],
          [bi('Так принято записывать дроби', 'That is the custom for writing fractions'), bi('Дело не в записи: другой порядок даёт другую функцию, и она не отменяет f.', 'It is not about notation: the other order gives another function, which does not undo f.')],
        ),
        { concepts: ['csmath.inverse-function'] },
      ),
    ]),
    task({ id: `${MOD}.t.inverse`, prompt: bi('Найдите обратную функцию к $f(x) = 4x - 7$. Запишите $f^{-1}(x)$ формулой от $x$.', 'Find the inverse of $f(x) = 4x - 7$. Write $f^{-1}(x)$ as a formula in $x$.'), spec: { type: 'expr', value: '(x + 7)/4', vars: { x: { min: -10, max: 10 } }, mistakes: [{ id: 'order', answer: 'x/4 + 7', why: bi('Действия отменены не в том порядке: f сначала умножает на 4, потом вычитает 7, значит, f⁻¹ сначала прибавляет 7, потом делит на 4.', 'The steps are undone in the wrong order: f first multiplies by 4, then subtracts 7, so f⁻¹ first adds 7, then divides by 4.') }, { id: 'recip', answer: '1/(4*x - 7)', why: bi('f⁻¹ — обратная функция, а не дробь 1/f(x). Проверьте: f(f⁻¹(x)) должно равняться x.', 'f⁻¹ is the inverse function, not the fraction 1/f(x). Check: f(f⁻¹(x)) must equal x.') }] }, keyboard: ['variables', 'numbers'] }),
    text(
      'composition',
      'Вторая задача поддержки состоит в том, чтобы пройти от почты через календарь к диску. Пусть $f: A \\to B$ сопоставляет почтовому ящику запись календаря, а $g: B \\to C$ сопоставляет записи календаря папку на диске. Функцию, которая сначала применяет $f$, а затем $g$ к её результату, называют [[csmath.composition|композицией]] $g$ и $f$ и обозначают $g \\circ f$: $(g \\circ f)(x) = g(f(x))$. Запись читается справа налево, как и $g(f(x))$: первой работает функция, которая стоит ближе к $x$.\n\nПорядок в композиции важен. Если $f(x) = x + 1$ и $g(x) = x^2$, то $(g \\circ f)(x) = (x + 1)^2$, а $(f \\circ g)(x) = x^2 + 1$, и при $x = 1$ первая композиция даёт 4, а вторая даёт 2. Обратная функция связана с композицией так: $f^{-1} \\circ f$ возвращает каждый вход на место, то есть $(f^{-1} \\circ f)(x) = x$ для всех $x \\in A$.',
      'The second support task is to go from mail through the calendar to the drive. Let $f: A \\to B$ map a mailbox to a calendar account, and $g: B \\to C$ map a calendar account to a folder on the drive. The function that applies $f$ first and then $g$ to its result is called the [[csmath.composition|composition]] of $g$ and $f$ and written $g \\circ f$: $(g \\circ f)(x) = g(f(x))$. It reads from right to left, like $g(f(x))$: the function closer to $x$ works first.\n\nThe order in a composition matters. If $f(x) = x + 1$ and $g(x) = x^2$, then $(g \\circ f)(x) = (x + 1)^2$, while $(f \\circ g)(x) = x^2 + 1$, and at $x = 1$ the first composition gives 4 and the second gives 2. The inverse function is tied to composition this way: $f^{-1} \\circ f$ returns every input to its place, that is, $(f^{-1} \\circ f)(x) = x$ for all $x \\in A$.',
      'explain',
      bi('Композиция функций', 'Composition of functions'),
    ),
    formula('comp', '(g \\circ f)(x) = g(f(x)), \\qquad (f^{-1} \\circ f)(x) = x, \\qquad (f \\circ f^{-1})(y) = y', bi('Композиция выполняется справа налево; обратная функция отменяет f с обеих сторон', 'A composition runs from right to left; the inverse undoes f from both sides')),
    ...only(
      ['beginner'],
      text(
        'read-comp',
        'Как читать знак композиции. Запись $g \\circ f$ читается «g после f» или «композиция g и f»; кружок пишется на средней линии, это не буква o и не умножение. Запись $f^{-1}$ читается «f в минус первой» или «обратная к f», и здесь минус первая степень означает обратную функцию, а не дробь.',
        'How to read the composition sign. The line $g \\circ f$ reads “g after f” or “the composition of g and f”; the small circle sits on the middle line and is neither the letter o nor multiplication. The line $f^{-1}$ reads “f inverse”, and here the power minus one means the inverse function, not a fraction.',
      ),
    ),
    task({ id: `${MOD}.t.compose`, prompt: bi('Пусть $f(x) = 3x - 1$ и $g(x) = x^2 + 2$. Запишите $(g \\circ f)(x)$.', 'Let $f(x) = 3x - 1$ and $g(x) = x^2 + 2$. Write $(g \\circ f)(x)$.'), spec: { type: 'expr', value: '(3*x - 1)^2 + 2', vars: { x: { min: -5, max: 5 } }, mistakes: [{ id: 'order', answer: '3*(x^2 + 2) - 1', why: bi('Это f(g(x)), то есть f ∘ g. В g ∘ f первой работает f, и g получает её результат 3x − 1.', 'This is f(g(x)), that is f ∘ g. In g ∘ f the function f works first, and g gets its result 3x − 1.') }] }, keyboard: ['variables', 'numbers'] }),
    text(
      'proof-intro',
      'Модель показала, что обратить стрелки можно только у биекции. Обратное тоже верно: если у $f$ есть функция $g$, которая отменяет её с обеих сторон, то $f$ — биекция. Соберите это доказательство из блоков. Инъективность получается, если применить $g$ к равенству выходов, а сюръективность получается, если взять вход $g(y)$ для произвольного $y$. Два блока среди предложенных лишние: в них функция применяется к элементу не того множества.',
      'The model showed that only a bijection can have its arrows turned round. The converse holds as well: if $f$ has a function $g$ that undoes it from both sides, then $f$ is a bijection. Assemble this proof from blocks. Injectivity comes from applying $g$ to the equality of outputs, and surjectivity from taking the input $g(y)$ for an arbitrary $y$. Two of the offered blocks are superfluous: they apply a function to an element of the wrong set.',
      'explain',
      bi('Доказательство: функция с обратной — биекция', 'Proof: a function with an inverse is a bijection'),
    ),
    proof('inverse-proof', INVERSE_BIJ, bi('Функция с обратной — биекция', 'A function with an inverse is a bijection'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-33b`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Пусть $f(x) = 2x + 1$ и $g(x) = x - 5$ на $\\mathbb{R}$. Найдите $(g \\circ f)^{-1}(x)$.', 'Let $f(x) = 2x + 1$ and $g(x) = x - 5$ on $\\mathbb{R}$. Find $(g \\circ f)^{-1}(x)$.'), spec: { type: 'expr', value: '(x + 4)/2', vars: { x: { min: -10, max: 10 } }, mistakes: [{ id: 'order', answer: '(x - 1)/2 + 5', why: bi('Это f⁻¹ ∘ g⁻¹ в неверном порядке: обратная к g ∘ f равна f⁻¹ ∘ g⁻¹, то есть сначала отменяется g, а потом f.', 'This applies the inverses in the wrong order: the inverse of g ∘ f is f⁻¹ ∘ g⁻¹, so g is undone first and f second.') }] }, keyboard: ['variables', 'numbers'] }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-33b`,
          bi('У функции $f: \\{1, 2, 3\\} \\to \\{a, b, c, d\\}$ разные входы дают разные выходы. Есть ли у неё обратная функция из $\\{a, b, c, d\\}$ в $\\{1, 2, 3\\}$?', 'The function $f: \\{1, 2, 3\\} \\to \\{a, b, c, d\\}$ sends different inputs to different outputs. Does it have an inverse function from $\\{a, b, c, d\\}$ to $\\{1, 2, 3\\}$?'),
          options(
            [bi('Нет: один из четырёх элементов останется без стрелки', 'No: one of the four elements is left without an arrow'), bi('Три входа дают только три выхода, а обратная функция должна быть определена на всех четырёх элементах.', 'Three inputs give only three outputs, while an inverse function must be defined on all four elements.')],
            [bi('Да, потому что f инъективна', 'Yes, because f is injective'), bi('Инъективности мало: нужна ещё сюръективность, иначе у обратной функции не будет значения в пропущенной точке.', 'Injectivity is not enough: surjectivity is needed too, or the inverse has no value at the missed point.')],
            [bi('Да, если отправить лишний элемент куда угодно', 'Yes, if the extra element is sent anywhere'), bi('Тогда два элемента придут в одну точку, и такая функция не отменяет f с обеих сторон.', 'Then two elements arrive at one point, and such a function does not undo f from both sides.')],
          ),
          { concepts: ['csmath.inverse-function'] },
        ),
      ],
      bi('Выход', 'Exit'),
    ),
    text('next', 'Биекция оказалась точным способом сказать «в двух множествах поровну элементов», не пересчитывая их. В следующем уроке этот способ применяется к бесконечным множествам, и в бесконечной гостинице выясняется, что некоторые бесконечности больше других.', 'The bijection turned out to be an exact way to say “two sets have equally many elements” without counting them. The next lesson applies this to infinite sets, and an infinite hotel shows that some infinities are larger than others.', 'exit'),
  ],
};

// ── 3.4 Infinite sets ────────────────────────────────────────────────────

export const L34: Lesson = {
  id: 'csmath.infinite-sets',
  block: 'csmath',
  title: bi('Бесконечные множества: счётные и несчётные', 'Infinite sets: countable and uncountable'),
  summary: bi(
    'Вы сравниваете бесконечные множества биекциями, расселяете бесконечные автобусы в гостинице Гильберта, доказываете, что пар натуральных чисел столько же, сколько чисел, и диагональным аргументом Кантора показываете, что бесконечных двоичных строк больше.',
    'You compare infinite sets through bijections, settle endless buses in Hilbert’s hotel, prove that there are as many pairs of natural numbers as numbers, and use Cantor’s diagonal argument to show that there are more infinite binary strings.',
  ),
  introduces: ['csmath.cardinality', 'csmath.countable', 'csmath.diagonal-argument'],
  uses: ['csmath.bijection', 'csmath.injection', 'csmath.surjection', 'csmath.inverse-function', 'csmath.cartesian-product', 'csmath.power-set', 'csmath.set', 'csmath.number-sets', 'csmath.contradiction-proof', 'csmath.binary'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: { ru: [S.mcs, S.levin, S.bookOfProof, CANTOR_1874, CANTOR_1891, KRAGH], en: [S.mcs, S.levin, S.bookOfProof, CANTOR_1874, CANTOR_1891, KRAGH] },
  sections: [
    text(
      'hook',
      'У каждой учётной записи компании есть номер, и номера раздаются подряд: 1, 2, 3 и так далее. Пока людей конечное число, вопрос «хватит ли номеров» не стоит. Но программисту полезно знать, можно ли занумеровать объекты другого рода: все пары номеров, все конечные строки, которые пользователь может ввести, все бесконечные потоки битов. Если можно, объекты удаётся перебрать по одному, сохранить в таблице с числовым ключом и обойти циклом. Если нельзя, никакой перебор не обойдёт их все. Ответ на этот вопрос даёт сравнение множеств с помощью биекций.',
      'Every account of the company has a number, and numbers are handed out in a row: 1, 2, 3 and so on. While the number of people is finite, the question “will there be enough numbers” does not arise. But a programmer benefits from knowing whether objects of another kind can be numbered: all pairs of numbers, all finite strings a user may type, all infinite streams of bits. If they can, the objects can be gone through one by one, stored in a table with a numeric key and visited in turn. If they cannot, no enumeration reaches them all. Comparing sets through bijections answers this question.',
      'hook',
    ),
    text(
      'card',
      'Для конечных множеств биекция $A \\to B$ существует тогда и только тогда, когда в $A$ и $B$ поровну элементов: каждый элемент $A$ стоит в паре ровно с одним элементом $B$. Это свойство берут за определение и для бесконечных множеств. Говорят, что у множеств $A$ и $B$ одинаковая [[csmath.cardinality|мощность]], если между ними есть биекция. Множество называют [[csmath.countable|счётным]], если оно конечно или равномощно $\\mathbb{N} = \\{1, 2, 3, \\dots\\}$, то есть его элементы можно занумеровать: биекция $\\mathbb{N} \\to A$ и есть нумерация, у которой каждый элемент получает ровно один номер.\n\nПервое удивительное следствие этого определения обнаруживается сразу: чётных чисел столько же, сколько натуральных. Функция $n \\mapsto 2n$ задаёт биекцию $\\mathbb{N}$ на чётные числа, хотя чётные числа составляют только часть $\\mathbb{N}$. У бесконечного множества может быть столько же элементов, сколько у его собственной части, и это не противоречие, а признак бесконечности.',
      'For finite sets a bijection $A \\to B$ exists if and only if $A$ and $B$ have equally many elements: each element of $A$ stands in a pair with exactly one element of $B$. This property is taken as the definition for infinite sets too. Sets $A$ and $B$ are said to have the same [[csmath.cardinality|cardinality]] if there is a bijection between them. A set is called [[csmath.countable|countable]] if it is finite or has the same cardinality as $\\mathbb{N} = \\{1, 2, 3, \\dots\\}$, that is, its elements can be numbered: a bijection $\\mathbb{N} \\to A$ is a numbering in which each element gets exactly one number.\n\nThe first surprising consequence of this definition shows up at once: there are as many even numbers as natural numbers. The function $n \\mapsto 2n$ is a bijection from $\\mathbb{N}$ onto the even numbers, although the even numbers are only part of $\\mathbb{N}$. An infinite set may have as many elements as a proper part of itself, and this is not a contradiction but a mark of infinity.',
      'explain',
      bi('Мощность и счётность', 'Cardinality and countability'),
    ),
    quiz('card-check', [
      mcq(
        `${MOD}.q.odd`,
        bi('Какая функция показывает, что нечётных натуральных чисел столько же, сколько всех натуральных?', 'Which function shows that there are as many odd natural numbers as natural numbers?'),
        options(
          [bi('n ↦ 2n − 1', 'n ↦ 2n − 1'), bi('Функция даёт 1, 3, 5, …; разные n переходят в разные числа, и каждое нечётное число получено.', 'The function gives 1, 3, 5, …; different n go to different numbers, and every odd number is hit.')],
          [bi('n ↦ 2n', 'n ↦ 2n'), bi('Эта функция даёт чётные числа, а не нечётные.', 'This function gives even numbers, not odd ones.')],
          [bi('n ↦ n + 2', 'n ↦ n + 2'), bi('Эта функция даёт и чётные числа, например 4, а в нечётное число 1 не переходит ни одно n.', 'This function gives even numbers too, such as 4, and no n goes to the odd number 1.')],
        ),
        { concepts: ['csmath.cardinality'] },
      ),
    ]),
    text(
      'look-hotel',
      'Живая модель показывает этот признак бесконечности на примере гостиницы с бесконечным числом комнат, в каждой из которых живёт гость. Свободных комнат нет, но к гостинице подъезжают новые гости: один человек, автобус с бесконечным числом мест или бесконечная колонна таких автобусов. Портье не выгоняет жильцов, а объявляет правило переезда, и модель проверяет, хватает ли комнат всем и не оказываются ли двое в одной комнате. Начните с одного гостя и правила «n → n + 1», затем выберите автобус и подумайте перед вопросом модели, подойдёт ли то же правило. Для колонны автобусов найдите правило, при котором проверка проходит.',
      'The living model shows this mark of infinity on a hotel with infinitely many rooms, each with a guest. There are no free rooms, but new guests arrive: one person, a bus with infinitely many seats, or an endless column of such buses. The porter turns no one out but announces a moving rule, and the model checks whether there are rooms for everyone and whether two people end up in one room. Start with one guest and the rule “n → n + 1”, then choose the bus and think before the model’s question whether the same rule will do. For the column of buses find the rule under which the check passes.',
      'look',
    ),
    model(
      'hotel',
      'csmath.m03.hotel',
      bi(
        'Ручка «Кто приехал» выбирает новых гостей, ручка «Правило переезда» выбирает правило портье. Кнопки «Шаг вперёд» и «Проиграть» показывают переезд жильцов, заселение новых гостей и проверку. Красная комната означает, что в ней оказались два гостя, а красный гость в очереди означает, что ему не хватило комнаты. Щелчок по комнате или по гостю открывает карточку.',
        'The knob “Who has arrived” picks the new guests, the knob “Moving rule” picks the porter’s rule. Step forward and Play show the residents moving, the new guests checking in and the check. A red room means two guests ended up in it, and a red guest in the queue means there was no room for them. A click on a room or a guest opens a card.',
      ),
      bi('Обход по диагоналям расселил колонну автобусов. Тот же обход нумерует любые пары натуральных чисел, и ниже это записано формулой.', 'The walk along the diagonals settled the column of buses. The same walk numbers any pairs of natural numbers, and below it is written as a formula.'),
    ),
    text(
      'pairs',
      'Пассажир колонны задаётся парой: номером автобуса $b$ и номером места $s$, а старых жильцов можно считать автобусом с номером 0. Обход по диагоналям выстраивает все пары в одну очередь: сначала пары с $b + s = 1$, потом пары с $b + s = 2$ и так далее, а на каждой диагонали по возрастанию $b$. Каждая диагональ конечна, поэтому любая пара получает конечный номер, и разные пары получают разные номера. Значит, множество $\\mathbb{N} \\times \\mathbb{N}$ счётно.\n\nИз этого следует, что счётно и множество положительных рациональных чисел: дробь $p/q$ задаётся парой $(p, q)$, и, пропуская при обходе сократимые дроби вроде $2/4$, которые повторяют уже встреченные, получаем нумерацию всех дробей. Множество всех конечных строк над конечным алфавитом тоже счётно, и это вы докажете на экзамене модуля.',
      'A passenger of the column is given by a pair: the bus number $b$ and the seat number $s$, and the old residents can be taken as bus number 0. The walk along the diagonals lines up all pairs in one queue: first the pairs with $b + s = 1$, then the pairs with $b + s = 2$ and so on, and along each diagonal by increasing $b$. Every diagonal is finite, so every pair gets a finite number, and different pairs get different numbers. Hence $\\mathbb{N} \\times \\mathbb{N}$ is countable.\n\nIt follows that the set of positive rational numbers is countable too: the fraction $p/q$ is given by the pair $(p, q)$, and by skipping during the walk reducible fractions such as $2/4$, which repeat ones already met, one gets a numbering of all fractions. The set of all finite strings over a finite alphabet is countable as well, and you will prove it in the module exam.',
      'explain',
      bi('Пары натуральных чисел счётны', 'Pairs of natural numbers are countable'),
    ),
    formula('diag-room', '\\text{room}(b, s) = \\frac{d(d + 1)}{2} + b + 1, \\qquad d = b + s - 1', bi('Номер комнаты пассажира с места s автобуса b: на диагоналях до него d(d + 1)/2 клеток, а на своей диагонали он стоит на месте b + 1', 'The room of the passenger in seat s of bus b: the diagonals before it hold d(d + 1)/2 cells, and on its own diagonal it is in place b + 1')),
    task({ id: `${MOD}.t.room`, prompt: bi('В какую комнату обход по диагоналям поселит пассажира с места 3 автобуса 2?', 'Which room does the walk along the diagonals give to the passenger in seat 3 of bus 2?'), spec: { type: 'number', value: '13', exact: true, mistakes: [{ id: 'start', answer: '10', why: bi('10 — число клеток на диагоналях до нужной. Осталось пройти по самой диагонали: пассажир автобуса 2 стоит на ней третьим.', '10 is the number of cells on the diagonals before the one you need. You still have to walk along that diagonal: the passenger of bus 2 is third on it.') }], hints: [bi('Здесь d = 2 + 3 − 1 = 4.', 'Here d = 2 + 3 − 1 = 4.')] } }),
    text(
      'look-diag',
      'Кажется, что обход по диагоналям занумерует что угодно. Следующая модель показывает множество, для которого это невозможно: бесконечные строки из нулей и единиц. Нам предъявляют список таких строк, будто бы полный, и модель строит строку, которой в нём нет. Она идёт по диагонали: в строке 1 смотрит на первый разряд, в строке 2 на второй и так далее, и каждую увиденную цифру переворачивает. Пройдите построение по шагам, на третьем шаге ответьте на вопрос модели, а в конце поставьте найденную строку в начало списка и проверьте, спасает ли это список.',
      'It seems that the walk along the diagonals will number anything. The next model shows a set for which this is impossible: infinite strings of zeros and ones. We are shown a list of such strings, supposedly complete, and the model builds a string that is not on it. It walks along the diagonal: in row 1 it looks at the first place, in row 2 at the second, and so on, and it turns over every digit it sees. Step through the construction, answer the model’s question at the third step, and at the end put the string found at the head of the list and check whether that saves the list.',
      'look',
    ),
    model(
      'diagonal',
      'csmath.m03.diagonal',
      bi(
        'Ручка «Какой список нам предъявили» выбирает список строк. Кнопки «Шаг вперёд» и «Проиграть» строят новую строку по одному разряду; цифры диагонали выделены, новая строка растёт внизу. Кнопка «Поставить новую строку в начало списка» добавляет найденную строку первой, и диагональ строится заново. Щелчок по клетке или строке открывает карточку.',
        'The knob “Which list we were shown” picks the list of strings. Step forward and Play build the new string one place at a time; the digits of the diagonal are marked, and the new string grows at the bottom. The button “Put the new string at the head of the list” adds the string found as the first one, and the diagonal is built again. A click on a cell or a row opens a card.',
      ),
      bi('Модель опровергла два конкретных списка. Ниже то же построение превращается в доказательство для любого списка.', 'The model refuted two particular lists. Below the same construction becomes a proof for any list.'),
    ),
    text(
      'diag',
      'Построение модели работает для любого списка. Предположим, что все бесконечные двоичные строки занумерованы: $s_1, s_2, s_3, \\dots$. Строка $d$, у которой $k$-я цифра противоположна $k$-й цифре строки $s_k$, отличается от каждой $s_k$ хотя бы в разряде $k$, поэтому её нет в списке. Это противоречит предположению, значит, множество бесконечных двоичных строк несчётно. Такое рассуждение называют [[csmath.diagonal-argument|диагональным аргументом]].\n\nДиагональный аргумент не говорит, что список был плохо составлен: если поставить $d$ в начало, диагональ нового списка даст новую строку, которой нет уже в нём. Аргумент говорит, что полного списка не существует. Бесконечная двоичная строка задаёт подмножество $\\mathbb{N}$: в разряде $k$ стоит 1, если $k$ входит в подмножество. Поэтому то же рассуждение показывает, что $\\mathcal{P}(\\mathbb{N})$ несчётно, а значит, бесконечности бывают разной мощности.',
      'The construction of the model works for any list. Suppose all infinite binary strings are numbered: $s_1, s_2, s_3, \\dots$. The string $d$ whose $k$-th digit is the opposite of the $k$-th digit of $s_k$ differs from each $s_k$ at least in place $k$, so it is not on the list. This contradicts the assumption, so the set of infinite binary strings is uncountable. This argument is called the [[csmath.diagonal-argument|diagonal argument]].\n\nThe diagonal argument does not say that the list was badly made: if $d$ is put at the head, the diagonal of the new list gives a new string that is not on it. The argument says that no complete list exists. An infinite binary string describes a subset of $\\mathbb{N}$: place $k$ holds 1 if $k$ belongs to the subset. So the same argument shows that $\\mathcal{P}(\\mathbb{N})$ is uncountable, which means that infinities come in different sizes.',
      'explain',
      bi('Диагональный аргумент', 'The diagonal argument'),
    ),
    task({ id: `${MOD}.t.flip`, prompt: bi('Первые пять строк списка начинаются так: `10110…`, `01101…`, `11000…`, `00011…`, `10101…`. Запишите первые пять цифр диагональной строки через запятую.', 'The first five rows of a list start like this: `10110…`, `01101…`, `11000…`, `00011…`, `10101…`. Write the first five digits of the diagonal string, separated by commas.'), spec: { type: 'sequence', value: ['0', '0', '1', '0', '0'], mistakes: [{ id: 'diag', answer: '1, 1, 0, 1, 1', why: bi('Вы выписали саму диагональ, а каждую её цифру нужно перевернуть.', 'You wrote down the diagonal itself, and every digit of it must be turned over.') }] } }),
    ...history(
      'history',
      bi('Откуда взялись счётность и гостиница', 'Where countability and the hotel came from'),
      bi(
        'Георг Кантор доказал несчётность вещественных чисел в 1874 году другим способом, а диагональный аргумент опубликовал в 1891 году. Гостиницу придумал Давид Гильберт для лекций 1924/25 учебного года, а прославил её Георгий Гамов в книге 1947 года.',
        'Georg Cantor proved in 1874, by another method, that the real numbers are uncountable, and published the diagonal argument in 1891. David Hilbert invented the hotel for lectures in the 1924/25 academic year, and George Gamow made it famous in a book of 1947.',
      ),
      bi(
        'Георг Кантор первым стал сравнивать бесконечные множества взаимно однозначными соответствиями. В статье 1874 года в журнале Крелле он показал, что алгебраические числа можно занумеровать, а вещественные нельзя, но доказательство было устроено иначе, через вложенные отрезки. Диагональный аргумент появился семнадцатью годами позже, в короткой заметке «Об одном элементарном вопросе учения о многообразиях» в первом томе ежегодника Немецкого математического общества за 1890/91 год. В ней Кантор рассматривает последовательности из двух символов и строит последовательность, которая отличается от каждой из перечисленных, то есть делает то, что вы видели на модели.\n\nГостиница с бесконечным числом комнат появилась позже и устно. Давид Гильберт рассказал о ней в полупопулярном курсе лекций в Гёттингене в зимнем семестре 1924/25 года; в его истории портье освобождает комнату для одного гостя правилом n → n + 1, а для бесконечного числа гостей переселяет жильцов из комнаты n в комнату 2n. Гильберт эту историю не публиковал, и текст лекций вышел только в 2013 году. Широкую известность гостинице принёс физик Георгий Гамов, который пересказал её в книге «Раз, два, три… бесконечность» 1947 года и сослался на Гильберта. Правила обхода по диагоналям в рассказе Гильберта не было: модель берёт его из современной нумерации пар.',
        'Georg Cantor was the first to compare infinite sets through one-to-one correspondences. In an 1874 paper in Crelle’s journal he showed that the algebraic numbers can be numbered while the real numbers cannot, but that proof worked differently, through nested intervals. The diagonal argument appeared seventeen years later, in the short note “On an elementary question of the theory of manifolds” in the first volume of the yearbook of the German Mathematical Society for 1890/91. In it Cantor takes sequences of two symbols and builds a sequence that differs from each of those listed, which is what you saw on the model.\n\nThe hotel with infinitely many rooms came later and by word of mouth. David Hilbert told it in a semi-popular lecture course in Göttingen in the winter semester of 1924/25; in his story the porter frees a room for one guest with the rule n → n + 1, and for infinitely many guests moves the residents from room n to room 2n. Hilbert did not publish the story, and the text of the lectures came out only in 2013. The physicist George Gamow made the hotel widely known by retelling it in his 1947 book “One, Two, Three… Infinity” and crediting Hilbert. Hilbert’s story had no walk along the diagonals: the model takes it from the numbering of pairs used today.',
      ),
    ),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-34`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Какая пара $(b, s)$ получит комнату 20 при обходе по диагоналям (автобус 0 — старые жильцы)? Запишите пару $(b, s)$.', 'Which pair $(b, s)$ gets room 20 in the walk along the diagonals (bus 0 is the old residents)? Write the pair $(b, s)$.'), spec: { type: 'tuple', value: ['4', '2'], mistakes: [{ id: 'swap', answer: '(2, 4)', why: bi('Координаты перепутаны: на диагонали обход идёт по возрастанию номера автобуса.', 'The coordinates are swapped: along a diagonal the walk goes by increasing bus number.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-34`,
          bi('Почему диагональный аргумент не работает для множества всех конечных двоичных строк?', 'Why does the diagonal argument not work for the set of all finite binary strings?'),
          options(
            [bi('Построенная строка бесконечна, поэтому она не элемент этого множества', 'The string built is infinite, so it is not an element of this set'), bi('Диагональ даёт по цифре на каждую строку списка, а список бесконечен, так что противоречия нет.', 'The diagonal gives one digit per row of the list, and the list is infinite, so there is no contradiction.')],
            [bi('Он работает: конечных строк тоже несчётно много', 'It does work: finite strings are uncountable too'), bi('Конечные строки можно перечислить по длине, и каждая получит номер.', 'Finite strings can be listed by length, and each gets a number.')],
            [bi('Потому что у коротких строк нет k-го разряда', 'Because short strings have no k-th place'), bi('Короткие строки можно дополнить нулями; настоящая причина в том, что результат перестаёт быть конечной строкой.', 'Short strings can be padded with zeros; the real reason is that the result stops being a finite string.')],
          ),
          { concepts: ['csmath.diagonal-argument'] },
        ),
      ],
      bi('Выход', 'Exit'),
    ),
    text('next', 'Диагональ строит предмет, который отличается от каждого предмета списка в одном выбранном месте. В следующем уроке тот же приём применяется к множеству, которое пытается содержать себя, и к программе, которая пытается предсказать саму себя.', 'The diagonal builds an object that differs from each object on a list in one chosen place. The next lesson applies the same trick to a set that tries to contain itself and to a program that tries to predict itself.', 'exit'),
  ],
};

// ── 3.5 Russell's paradox and the halting problem ────────────────────────

export const L35: Lesson = {
  id: 'csmath.russell-halting',
  block: 'csmath',
  title: bi('Парадокс Рассела и проблема остановки', 'Russell’s paradox and the halting problem'),
  summary: bi(
    'Вы видите, как диагональный приём ломает «множество всех множеств, не содержащих себя», и доказываете тем же приёмом, что никакая программа не может по тексту любой программы сказать, остановится ли она.',
    'You see how the diagonal trick breaks “the set of all sets that do not contain themselves”, and prove with the same trick that no program can tell from the text of any program whether it will halt.',
  ),
  introduces: ['csmath.russell-paradox', 'csmath.halting-problem'],
  uses: ['csmath.diagonal-argument', 'csmath.countable', 'csmath.set', 'csmath.contradiction-proof', 'csmath.cases-proof', 'csmath.function-formal'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: { ru: [S.mcs, S.cs103, RUSSELL_SEP, RUSSELL_1919, TURING, TM_SEP], en: [S.mcs, S.cs103, RUSSELL_SEP, RUSSELL_1919, TURING, TM_SEP] },
  sections: [
    text(
      'hook',
      'Команда компании хочет добавить в систему сборки проверку, которая до запуска любого скрипта скажет, не зависнет ли он навсегда. Такая проверка сэкономила бы много ночных вызовов дежурных. Этот урок показывает, что написать её для всех скриптов невозможно, причём не из-за нехватки времени или памяти, а по той же причине, по которой диагональ находит строку вне любого списка. Сначала этот приём появился в теории множеств и едва не разрушил её основания.',
      'The company’s team wants to add a check to the build system that, before any script runs, says whether it will hang forever. Such a check would save on-call engineers many night calls. This lesson shows that writing it for all scripts is impossible, and not for lack of time or memory, but for the same reason that the diagonal finds a string outside any list. The trick first appeared in set theory and nearly wrecked its foundations.',
      'hook',
    ),
    text(
      'russell',
      'До сих пор множество задавалось условием: «все пользователи с почтой», «все чётные числа». Кажется естественным считать, что любое условие задаёт множество. Некоторые множества содержат сами себя: множество всех множеств, в котором больше трёх элементов, само содержит больше трёх элементов. Большинство множеств себя не содержат: множество пользователей почты само почтой не пользуется. Возьмём условие «$X$ не содержит себя» и соберём множество $R = \\{X : X \\notin X\\}$.\n\nСпросим, лежит ли $R$ в $R$. Если $R \\in R$, то $R$ удовлетворяет условию, то есть $R \\notin R$. Если $R \\notin R$, то $R$ удовлетворяет условию и поэтому $R \\in R$. Оба случая приводят к противоречию, а третьего случая нет. Это рассуждение называют [[csmath.russell-paradox|парадоксом Рассела]], и из него следует, что не всякое условие задаёт множество. В парадоксе работает та же диагональ: множество $R$ отличается от каждого множества $X$ в одном вопросе, а именно в том, лежит ли $X$ в $X$, и поэтому не может совпасть ни с одним из них, в том числе с самим собой.',
      'So far a set was given by a condition: “all users with mail”, “all even numbers”. It seems natural that any condition gives a set. Some sets contain themselves: the set of all sets with more than three elements itself has more than three elements. Most sets do not contain themselves: the set of mail users does not itself use mail. Take the condition “$X$ does not contain itself” and gather the set $R = \\{X : X \\notin X\\}$.\n\nAsk whether $R$ lies in $R$. If $R \\in R$, then $R$ satisfies the condition, that is, $R \\notin R$. If $R \\notin R$, then $R$ satisfies the condition and therefore $R \\in R$. Both cases lead to a contradiction, and there is no third case. This argument is called [[csmath.russell-paradox|Russell’s paradox]], and it shows that not every condition gives a set. The same diagonal is at work here: the set $R$ differs from every set $X$ in one question, namely whether $X$ lies in $X$, and so it cannot equal any of them, itself included.',
      'explain',
      bi('Множество всех множеств, не содержащих себя', 'The set of all sets that do not contain themselves'),
    ),
    quiz('barber', [
      mcq(
        `${MOD}.q.barber`,
        bi('В деревне брадобрей бреет всех мужчин, которые не бреются сами, и только их. Бреет ли он себя? Что из этого следует?', 'In a village the barber shaves all men who do not shave themselves, and only them. Does he shave himself? What follows?'),
        options(
          [bi('Такого брадобрея не может быть', 'Such a barber cannot exist'), bi('Оба ответа ведут к противоречию, значит, ложна сама посылка: человека с таким правилом нет.', 'Both answers lead to a contradiction, so the premise itself is false: no person follows such a rule.')],
          [bi('Бреет: он же брадобрей', 'He does: he is the barber'), bi('Тогда он бреется сам, и по правилу брить себя не должен.', 'Then he shaves himself, and by the rule he must not shave himself.')],
          [bi('Не бреет, и противоречия нет', 'He does not, and there is no contradiction'), bi('Тогда он не бреется сам, и по правилу должен себя брить.', 'Then he does not shave himself, and by the rule he must shave himself.')],
        ),
        { concepts: ['csmath.russell-paradox'] },
      ),
    ]),
    text(
      'proof-intro',
      'Задачу о брадобрее часто выдают за парадокс Рассела, но сам Рассел в лекциях о логическом атомизме, напечатанных в 1919 году, назвал её формой, которую ему однажды предложили и которая не годится: противоречие в ней разрешается сразу, потому что такого брадобрея нет. С множеством $R$ так выйти из положения нельзя. Если любое условие задаёт множество, то $R$ обязано существовать, и противоречие опровергает само правило. Поэтому теория множеств ограничивает способы задавать множества, и условие можно применять только к элементам уже известного множества: $\\{x \\in A : P(x)\\}$.\n\nСоберите доказательство того, что множества $R$ не существует, из блоков. Это доказательство от противного с разбором двух случаев. Обратите внимание на лишние блоки: один из них делает вид, что в случае $R \\in R$ противоречия нет, а другой предлагает спасти положение, объявив $R$ пустым.',
      'The barber puzzle is often passed off as Russell’s paradox, but Russell himself, in his lectures on logical atomism printed in 1919, called it a form that had once been suggested to him and that was not valid: the contradiction in it is resolved at once, because no such barber exists. With the set $R$ this does not work. If every condition gives a set, then $R$ must exist, and the contradiction refutes the rule itself. That is why set theory restricts the ways of giving sets, and a condition may be applied only to elements of an already known set: $\\{x \\in A : P(x)\\}$.\n\nAssemble the proof that the set $R$ does not exist from blocks. It is a proof by contradiction with two cases. Watch the superfluous blocks: one of them pretends that the case $R \\in R$ has no contradiction, and another offers to save the day by declaring $R$ empty.',
      'explain',
      bi('Доказательство: множества R нет', 'Proof: the set R does not exist'),
    ),
    proof('russell-proof', RUSSELL, bi('Множества R не существует', 'The set R does not exist'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    text(
      'halting',
      'Вернёмся к проверке скриптов. Пусть существует программа `halts(P, x)`, которая по тексту любой программы $P$ и входу $x$ за конечное время отвечает «да», если $P$ на $x$ остановится, и «нет», если $P$ будет работать вечно. Напишем программу `trouble(P)`: она спрашивает `halts(P, P)` и поступает наоборот, то есть на ответ «да» уходит в вечный цикл, а на ответ «нет» останавливается. Что делает `trouble(trouble)`? Если `halts` отвечает, что `trouble(trouble)` остановится, то `trouble` уходит в вечный цикл; если `halts` отвечает, что `trouble(trouble)` будет работать вечно, то `trouble` останавливается. Программа `halts` ошибается на этом входе в любом случае, а значит, такой программы нет.\n\nЗадачу «остановится ли программа» называют [[csmath.halting-problem|проблемой остановки]], и доказанное утверждение означает, что она неразрешима: нет программы, которая верно решает её для всех программ и входов. Здесь работает та же диагональ: если выписать все программы в строки, а все входы в столбцы, программа `trouble` отличается от каждой программы $P$ поведением на её собственном тексте. Неразрешимость не мешает проверять отдельные скрипты: многие зависания находят анализаторы кода, но любой такой анализатор на каких-то программах либо ошибается, либо не даёт ответа.',
      'Back to checking scripts. Suppose there is a program `halts(P, x)` that, from the text of any program $P$ and an input $x$, answers in finite time “yes” if $P$ halts on $x$ and “no” if $P$ runs forever. Write a program `trouble(P)`: it asks `halts(P, P)` and does the opposite, that is, on “yes” it goes into an endless loop and on “no” it halts. What does `trouble(trouble)` do? If `halts` answers that `trouble(trouble)` will halt, `trouble` goes into an endless loop; if `halts` answers that `trouble(trouble)` will run forever, `trouble` halts. The program `halts` is wrong on this input in either case, so no such program exists.\n\nThe task “will a program halt” is called the [[csmath.halting-problem|halting problem]], and the statement just proved means that it is undecidable: no program solves it correctly for all programs and inputs. The same diagonal is at work: if all programs are written as rows and all inputs as columns, the program `trouble` differs from each program $P$ in its behaviour on $P$’s own text. Undecidability does not prevent checking particular scripts: code analysers find many hangs, but any such analyser, on some programs, is either wrong or gives no answer.',
      'explain',
      bi('Проблема остановки', 'The halting problem'),
    ),
    quiz('halt-check', [
      mcq(
        `${MOD}.q.halt-self`,
        bi('Почему в доказательстве программа `trouble` получает на вход свой собственный текст?', 'Why does the program `trouble` get its own text as input in the proof?'),
        options(
          [bi('Так устроена диагональ: trouble расходится с каждой программой P на её собственном тексте, в том числе с собой', 'This is how the diagonal works: trouble differs from every program P on P’s own text, itself included'), bi('Противоречие возникает только на входе (trouble, trouble), где ответ halts обращается против неё самой.', 'The contradiction arises only on the input (trouble, trouble), where the answer of halts is turned against itself.')],
          [bi('Чтобы trouble работала быстрее', 'To make trouble run faster'), bi('Скорость здесь ни при чём: доказательство не считает шагов программы.', 'Speed has nothing to do with it: the proof does not count the program’s steps.')],
          [bi('Потому что halts умеет проверять только саму себя', 'Because halts can check only itself'), bi('По предположению halts отвечает для любой программы и любого входа.', 'By assumption halts answers for any program and any input.')],
        ),
        { concepts: ['csmath.halting-problem'] },
      ),
    ]),
    ...history(
      'history',
      bi('Рассел, Фреге и Тьюринг', 'Russell, Frege and Turing'),
      bi(
        'Рассел нашёл свой парадокс в 1901 году и 16 июня 1902 года написал о нём Готлобу Фреге, который в 1903 году добавил ко второму тому своих «Основных законов арифметики» поспешное приложение. Алан Тьюринг в 1936 году доказал, что некоторые вопросы о поведении вычислительных машин не решаются никакой машиной.',
        'Russell found his paradox in 1901 and on 16 June 1902 wrote about it to Gottlob Frege, who in 1903 added a hasty appendix to the second volume of his “Basic Laws of Arithmetic”. In 1936 Alan Turing proved that some questions about the behaviour of computing machines cannot be answered by any machine.',
      ),
      bi(
        'Бертран Рассел наткнулся на противоречие поздней весной или в июне 1901 года, когда работал над книгой «Принципы математики». Готлоб Фреге в это время заканчивал второй том «Основных законов арифметики», где строил арифметику на логике, и одно из его основных правил разрешало образовывать множество по любому условию. Рассел написал Фреге 16 июня 1902 года и показал, что из этого правила выводится противоречие. Второй том вышел в 1903 году с поспешно написанным приложением, где Фреге признал удар и попытался ослабить правило. Задачу о брадобрее Рассел упомянул позже, в лекциях о логическом атомизме, напечатанных в 1919 году, как неудачную форму своего парадокса.\n\nАлан Тьюринг в статье «О вычислимых числах» 1936 года описал вычисляющую машину, которую теперь называют его именем, и доказал диагональным рассуждением, что не существует машины, которая по описанию любой машины определит, обладает ли та некоторыми свойствами поведения. Тьюринг рассматривал не остановку, а близкие вопросы: например, будет ли машина печатать цифры без конца. Сегодняшняя формулировка через остановку программы появилась позже и доказывается тем же рассуждением.',
        'Bertrand Russell came upon the contradiction in late spring or June 1901, while working on his book “The Principles of Mathematics”. Gottlob Frege was then finishing the second volume of his “Basic Laws of Arithmetic”, in which he built arithmetic on logic, and one of his basic rules allowed a set to be formed from any condition. Russell wrote to Frege on 16 June 1902 and showed that a contradiction follows from this rule. The second volume came out in 1903 with a hastily written appendix in which Frege acknowledged the blow and tried to weaken the rule. Russell mentioned the barber puzzle later, in his lectures on logical atomism printed in 1919, as an unsuccessful form of his paradox.\n\nIn his 1936 paper “On Computable Numbers” Alan Turing described the computing machine that now bears his name and proved by a diagonal argument that there is no machine which, given the description of any machine, decides whether that machine has certain properties of behaviour. Turing considered not halting but related questions: for example, whether a machine goes on printing digits without end. Today’s formulation through a program halting came later and is proved by the same argument.',
      ),
    ),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-35`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Программы счётны, потому что каждая из них — конечная строка символов. Сколько существует строк длины ровно 10 из символов 0 и 1? Это число программ такой длины на воображаемом языке из двух символов.', 'Programs are countable, because each of them is a finite string of symbols. How many strings of length exactly 10 of the symbols 0 and 1 are there? This is the number of programs of that length in an imaginary language of two symbols.'), spec: { type: 'number', value: '1024', exact: true, mistakes: [{ id: 'twenty', answer: '20', why: bi('Выборы для разных позиций перемножаются, а не складываются: в каждой из десяти позиций два варианта, всего 2¹⁰.', 'The choices for different positions multiply rather than add: each of the ten positions has two options, 2¹⁰ in all.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-35`,
          bi('Что общего у диагонального аргумента, парадокса Рассела и проблемы остановки?', 'What do the diagonal argument, Russell’s paradox and the halting problem have in common?'),
          options(
            [bi('Строится предмет, который расходится с каждым предметом набора в его собственном месте, и поэтому не входит в набор', 'An object is built that differs from every object of a collection at its own place, so it is not in the collection'), bi('Строка d расходится с s_k в разряде k, множество R расходится с X в вопросе «X ∈ X», а программа trouble расходится с P на тексте P.', 'The string d differs from s_k in place k, the set R differs from X on the question “X ∈ X”, and the program trouble differs from P on the text of P.')],
            [bi('Все три доказывают, что некоторое множество счётно', 'All three prove that some set is countable'), bi('Все три рассуждения доказывают невозможность: несчётность множества строк, отсутствие множества R и отсутствие программы halts.', 'All three arguments prove an impossibility: the uncountability of the set of strings, the non-existence of the set R and the non-existence of the program halts.')],
            [bi('Все три опираются на перебор всех случаев компьютером', 'All three rely on a computer trying every case'), bi('Ни одно из них не перебирает случаи: каждое из них представляет собой короткое рассуждение от противного.', 'None of them tries cases: each is a short proof by contradiction.')],
          ),
          { concepts: ['csmath.diagonal-argument', 'csmath.halting-problem'] },
        ),
      ],
      bi('Выход', 'Exit'),
    ),
    text('next', 'На этом теория модуля закончена, и дальше идут задачник, где операции, отношения и функции встречаются вперемешку, мастерская доказательств и итоговый урок со входом на экзамен модуля.', 'This completes the theory of the module, and next come the problems book, where operations, relations and functions appear mixed together, the proof workshop, and the closing lesson with the entry to the module exam.', 'exit'),
  ],
};
