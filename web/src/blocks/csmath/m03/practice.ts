// Practice lessons of module 3: the problems book (generated tasks that mix
// the lessons and climb from one-step to «find the error»), the proof
// workshop (plan §5, module 3) and the closing lesson with the module quiz
// and the way to the exam.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { math, mcq, options, proof, quiz, task, text } from '../shared';
import { BOOK } from './problems/sets';
import { DIAG_UNCOUNT, HALTING, INJ_COMP, ROWS_UNCOUNT, SAME_REM, SQUARE_BIJ, SURJ_COMP, SYM_TRANS } from './proofs';

const MOD = 'csmath.m03';

const gen = (id: string, title: Bi, prompt: Bi, g: MathGenerator, keyboard?: ('sets' | 'numbers' | 'variables')[]): Section =>
  task({ id: `${MOD}.p.${id}`, title, prompt, gen: g, ...(keyboard ? { keyboard } : {}) });

const SETS: ('sets' | 'numbers')[] = ['sets', 'numbers'];

// ── problems book ──

export const PROBLEMS: Lesson = {
  id: 'csmath.m03.problems',
  block: 'csmath',
  title: bi('Задачник модуля 3', 'Problems book of module 3'),
  summary: bi(
    'Шестнадцать задач на множества, отношения, функции и бесконечные множества вперемешку: от одной операции до поиска ошибки в чужом доказательстве. Числа в каждой задаче свои при каждой новой попытке.',
    'Sixteen problems on sets, relations, functions and infinite sets mixed together: from a single operation to finding the error in someone else’s proof. The numbers of each problem change with every new attempt.',
  ),
  introduces: [],
  uses: ['csmath.set-operations', 'csmath.power-set', 'csmath.cartesian-product', 'csmath.relation', 'csmath.equivalence-relation', 'csmath.injection', 'csmath.surjection', 'csmath.bijection', 'csmath.inverse-function', 'csmath.composition', 'csmath.countable', 'csmath.diagonal-argument'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, S.bookOfProof, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут не по урокам, а вперемешку, потому что так их проще запомнить надолго: каждый раз приходится сначала понять, какой инструмент нужен. Первые задачи решаются в одно действие, дальше действий становится больше, а последние две предлагают найти ошибку в чужом доказательстве. Если задача не получается, кнопка «Другой вариант» даёт те же действия с другими числами.',
      'The problems do not follow the lessons but come mixed together, because that makes them easier to remember for long: each time you first have to see which tool is needed. The first problems take one step, then the steps multiply, and the last two ask you to find the error in someone else’s proof. If a problem does not work out, the Another variant button gives the same steps with other numbers.',
      'explain',
    ),
    gen('power', bi('Число наборов', 'The number of choices'), bi('Сколько подмножеств у множества {A}? Пустое множество и само множество тоже считаются.', 'How many subsets does the set {A} have? The empty set and the set itself count too.'), BOOK.powerSetSize),
    gen('fn-kind', bi('Вид функции по таблице', 'The kind of a function from a table'), bi('Функция $f: \\{1, 2, 3, 4\\} \\to \\{1, \\dots, {m}\\}$ задана таблицей: {table}. Запишите пару из нулей и единиц: инъекция ли $f$, сюръекция ли (1 — да, 0 — нет).', 'The function $f: \\{1, 2, 3, 4\\} \\to \\{1, \\dots, {m}\\}$ is given by a table: {table}. Write a pair of zeros and ones: is $f$ an injection, is it a surjection (1 for yes, 0 for no).'), BOOK.fnKindGen),
    gen('set-ops', bi('Две операции', 'Two operations'), bi('Даны {A}, {B}, {C}. Найдите {expr} и запишите результат в фигурных скобках через запятую.', 'Given {A}, {B}, {C}. Find {expr} and write it in curly brackets, separated by commas.'), BOOK.setOps, SETS),
    gen('class', bi('Класс эквивалентности', 'An equivalence class'), bi('На множестве $\\{1, 2, \\dots, {N}\\}$ числа эквивалентны, если дают одинаковый остаток при делении на {k}. Запишите класс эквивалентности числа {x}.', 'On the set $\\{1, 2, \\dots, {N}\\}$ numbers are equivalent if they leave the same remainder on division by {k}. Write the equivalence class of {x}.'), BOOK.eqClass, SETS),
    gen('pairs', bi('Пары с условием', 'Pairs with a condition'), bi('Даны {A} и {B}. Сколько пар $(a, b) \\in A \\times B$, {cond}?', 'Given {A} and {B}. How many pairs $(a, b) \\in A \\times B$ are there {condEn}?'), BOOK.pairsCount),
    gen('inverse', bi('Обратная функция', 'The inverse function'), bi('Найдите обратную функцию к {f}. Запишите $f^{-1}(x)$ формулой от $x$.', 'Find the inverse of {f}. Write $f^{-1}(x)$ as a formula in $x$.'), BOOK.inverseLinear, ['variables', 'numbers']),
    gen('complement', bi('Дополнение', 'The complement'), bi('Пусть $U = \\{1, 2, \\dots, 10\\}$, {A}, {B}. Найдите {expr}, где штрих означает дополнение до $U$.', 'Let $U = \\{1, 2, \\dots, 10\\}$, {A}, {B}. Find {expr}, where the prime means the complement within $U$.'), BOOK.complement, SETS),
    gen('rel-props', bi('Свойства отношения', 'Properties of a relation'), bi('На множестве $\\{1, 2, 3, 4\\}$ задано отношение {R}. Запишите тройку из нулей и единиц: рефлексивно ли оно, симметрично ли, транзитивно ли.', 'On the set $\\{1, 2, 3, 4\\}$ the relation {R} is given. Write a triple of zeros and ones: is it reflexive, symmetric, transitive.'), BOOK.relProps3),
    gen('compose', bi('Композиция', 'Composition'), bi('Пусть {f} и {g}. Запишите $(g \\circ f)(x)$.', 'Let {f} and {g}. Write $(g \\circ f)(x)$.'), BOOK.composeGen, ['variables', 'numbers']),
    gen('room', bi('Комната в гостинице', 'A room in the hotel'), bi('Портье расселяет колонну автобусов обходом по диагоналям (автобус 0 — старые жильцы). В какую комнату попадёт пассажир с места {s} автобуса {b}?', 'The porter settles a column of buses with the walk along the diagonals (bus 0 is the old residents). Which room does the passenger in seat {s} of bus {b} get?'), BOOK.pairRoom),
    gen('set-ops-2', bi('Две операции, второй набор', 'Two operations, second set'), bi('Даны {A}, {B}, {C}. Найдите {expr}.', 'Given {A}, {B}, {C}. Find {expr}.'), BOOK.setOps, SETS),
    gen('diag', bi('Диагональная строка', 'The diagonal string'), bi('Первые шесть строк списка начинаются так:  \n{rows}  \nЗапишите через запятую первые шесть цифр строки, которую строит диагональный аргумент.', 'The first six rows of a list start like this:  \n{rowsEn}  \nWrite, separated by commas, the first six digits of the string built by the diagonal argument.'), BOOK.diagFlip),
    gen('rel-props-2', bi('Свойства отношения, второй набор', 'Properties of a relation, second set'), bi('На множестве $\\{1, 2, 3, 4\\}$ задано отношение {R}. Запишите тройку из нулей и единиц: рефлексивно ли оно, симметрично ли, транзитивно ли.', 'On the set $\\{1, 2, 3, 4\\}$ the relation {R} is given. Write a triple of zeros and ones: is it reflexive, symmetric, transitive.'), BOOK.relProps3),
    gen('fn-kind-2', bi('Вид функции, второй набор', 'The kind of a function, second set'), bi('Функция $f: \\{1, 2, 3, 4\\} \\to \\{1, \\dots, {m}\\}$ задана таблицей: {table}. Запишите пару из нулей и единиц: инъекция ли $f$ и сюръекция ли.', 'The function $f: \\{1, 2, 3, 4\\} \\to \\{1, \\dots, {m}\\}$ is given by a table: {table}. Write a pair of zeros and ones: is $f$ an injection, is it a surjection.'), BOOK.fnKindGen),
    text('errors-intro', 'В последних двух задачах даны чужие доказательства с ошибкой. Найдите первый неверный шаг и объясните, что в нём не так: выберите причину из списка или напишите своими словами.', 'The last two problems give someone else’s proofs with an error. Find the first wrong step and explain what is wrong with it: choose a reason from the list or write it in your own words.', 'explain'),
    proof('err-square', SQUARE_BIJ, bi('Найдите ошибку: x² — биекция', 'Find the error: x² is a bijection')),
    proof('err-rows', ROWS_UNCOUNT, bi('Найдите ошибку: пары несчётны', 'Find the error: pairs are uncountable')),
  ],
};

// ── proof workshop ──

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m03.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 3', 'Proof workshop of module 3'),
  summary: bi(
    'Шесть доказательств модуля: композиция инъекций, отношение «одинаковый остаток», композиция сюръекций, диагональный аргумент, проблема остановки и поиск ошибки в ложной теореме об отношениях.',
    'Six proofs of the module: a composition of injections, the relation “same remainder”, a composition of surjections, the diagonal argument, the halting problem, and finding the error in a false theorem about relations.',
  ),
  introduces: [],
  uses: ['csmath.injection', 'csmath.surjection', 'csmath.composition', 'csmath.equivalence-relation', 'csmath.diagonal-argument', 'csmath.countable', 'csmath.halting-problem', 'csmath.contradiction-proof', 'csmath.cases-proof'],
  tier: 'core',
  minutes: 50,
  sources: both(S.mcs, S.bookOfProof, S.proofBlocks, S.lamport),
  sections: [
    text(
      'intro',
      'Доказательства идут от простых к сложным. В первых двух нужно расставить готовые блоки и отбросить лишние, а в третьем нужно собрать шаги и указать, на что опирается каждый из них. Четвёртое и пятое повторяют главные рассуждения модуля, диагональ и проблему остановки, а шестое предлагает найти ошибку в доказательстве неверной теоремы.',
      'The proofs go from simple to hard. In the first two you arrange ready blocks and discard the superfluous ones, in the third you assemble steps and say what each one rests on. The fourth and fifth repeat the main arguments of the module, the diagonal and the halting problem, and the sixth asks you to find the error in the proof of a false theorem.',
      'explain',
    ),
    proof('w-inj', INJ_COMP, bi('Композиция инъекций — инъекция', 'A composition of injections is an injection'), bi('Начните с предположения, что выходы композиции равны, и снимайте функции по одной, начиная с внешней.', 'Start from the assumption that the outputs of the composition are equal, and peel the functions off one at a time, starting with the outer one.')),
    proof('w-rem', SAME_REM, bi('«Одинаковый остаток» — отношение эквивалентности', '“Same remainder” is an equivalence relation'), bi('Проверьте три свойства по очереди; порядок проверок не важен, но вывод идёт последним.', 'Check the three properties one by one; the order of the checks does not matter, but the conclusion comes last.')),
    proof('w-surj', SURJ_COMP, bi('Композиция сюръекций — сюръекция', 'A composition of surjections is a surjection'), bi('Возьмите произвольный элемент C и найдите для него прообраз сначала в B, потом в A.', 'Take an arbitrary element of C and find a preimage for it first in B, then in A.')),
    proof('w-diag', DIAG_UNCOUNT, bi('Бесконечные двоичные строки несчётны', 'Infinite binary strings are uncountable')),
    proof('w-halt', HALTING, bi('Проблема остановки неразрешима', 'The halting problem is undecidable')),
    proof('w-err', SYM_TRANS, bi('Найдите ошибку: симметрия и транзитивность дают рефлексивность', 'Find the error: symmetry and transitivity give reflexivity')),
  ],
};

// ── closing lesson ──

export const FINAL: Lesson = {
  id: 'csmath.m03.final',
  block: 'csmath',
  title: bi('Итоги модуля 3', 'Summary of module 3'),
  summary: bi('Короткий тест по всему модулю и вход на экзамен.', 'A short quiz on the whole module and the entry to the exam.'),
  introduces: [],
  uses: ['csmath.set-operations', 'csmath.equivalence-relation', 'csmath.partial-order', 'csmath.bijection', 'csmath.composition', 'csmath.countable', 'csmath.diagonal-argument', 'csmath.halting-problem'],
  tier: 'core',
  minutes: 15,
  math: true,
  sources: both(S.mcs, S.bookOfProof),
  sections: [
    text(
      'recap',
      'Модуль начался с двух задач руководителя небольшой компании. Первую, о том, кто пользуется только одним сервисом, решили операции над множествами. Вторую, о сопоставлении записей без потерь и склеек, решило понятие биекции, а отношения эквивалентности и порядка объяснили, как разбивать элементы на классы и выстраивать пакеты по уровням. Затем биекции позволили сравнивать бесконечные множества, а диагональ показала, что некоторые бесконечности больше других и что некоторые задачи не решает никакая программа. Тест ниже проверяет все части модуля.',
      'The module began with two tasks from the manager of a small company. The first, about who uses only one service, was solved by set operations. The second, about mapping accounts without losses or glued pairs, was solved by the notion of a bijection, while equivalence relations and orders explained how to split elements into classes and line packages up in levels. Then bijections made it possible to compare infinite sets, and the diagonal showed that some infinities are larger than others and that some tasks are solved by no program. The quiz below checks every part of the module.',
      'review',
    ),
    quiz(
      'module-quiz',
      [
        math(`${MOD}.f.only-one`, bi('Почтой пользуются $A = \\{1, 3, 4, 7, 9\\}$, календарём $B = \\{3, 5, 7, 8\\}$. Запишите множество людей, которые пользуются только одним сервисом.', 'Mail users are $A = \\{1, 3, 4, 7, 9\\}$, calendar users are $B = \\{3, 5, 7, 8\\}$. Write the set of people who use only one service.'), { type: 'set', value: ['1', '4', '5', '8', '9'], mistakes: [{ id: 'inter', answer: '{3, 7}', why: bi('Вы записали людей с обоими сервисами, то есть A ∩ B, а нужно множество (A \\ B) ∪ (B \\ A).', 'You wrote the people with both services, A ∩ B, and the task needs (A \\ B) ∪ (B \\ A).') }, { id: 'half', answer: '{1, 4, 9}', why: bi('Вы записали только A \\ B; добавьте тех, у кого есть календарь без почты.', 'This is only A \\ B; add those with the calendar and no mail.') }] }, { keyboard: ['sets', 'numbers'], concepts: ['csmath.set-operations'] }),
        mcq(
          `${MOD}.f.order`,
          bi('Пакеты зависят друг от друга, и кто-то добавил зависимость, которая замкнула цикл из трёх пакетов. Какое свойство отношения «нужен не позже» перестало выполняться?', 'Packages depend on each other, and someone added a dependency that closed a cycle of three packages. Which property of the relation “needed no later than” stopped holding?'),
          options(
            [bi('Антисимметричность', 'Antisymmetry'), bi('По транзитивности каждый пакет цикла нужен раньше другого и наоборот, хотя пакеты разные.', 'By transitivity each package of the cycle is needed before another and vice versa, although the packages differ.')],
            [bi('Транзитивность', 'Transitivity'), bi('Транзитивное замыкание зависимостей по-прежнему транзитивно; ломается то, что разные пакеты оказались взаимно зависимы.', 'The transitive closure of the dependencies stays transitive; what breaks is that different packages become mutually dependent.')],
            [bi('Рефлексивность', 'Reflexivity'), bi('Каждый пакет по-прежнему нужен не позже самого себя.', 'Every package is still needed no later than itself.')],
          ),
          { concepts: ['csmath.partial-order'] },
        ),
        math(`${MOD}.f.inverse-comp`, bi('Пусть $f(x) = 5x + 2$ и $g(x) = x - 4$. Найдите $(g \\circ f)(x)$.', 'Let $f(x) = 5x + 2$ and $g(x) = x - 4$. Find $(g \\circ f)(x)$.'), { type: 'expr', value: '5*x - 2', vars: { x: { min: -5, max: 5 } }, mistakes: [{ id: 'order', answer: '5*x - 18', why: bi('Это f(g(x)) = 5(x − 4) + 2. В g ∘ f первой работает f.', 'This is f(g(x)) = 5(x − 4) + 2. In g ∘ f the function f works first.') }] }, { keyboard: ['variables', 'numbers'], concepts: ['csmath.composition'] }),
        mcq(
          `${MOD}.f.countable`,
          bi('Какое из множеств несчётно?', 'Which of these sets is uncountable?'),
          options(
            [bi('Все бесконечные последовательности из нулей и единиц', 'All infinite sequences of zeros and ones'), bi('Несчётность этого множества доказал диагональный аргумент: любой список таких последовательностей пропускает диагональную строку.', 'The diagonal argument proved that this set is uncountable: any list of such sequences misses the diagonal string.')],
            [bi('Все пары натуральных чисел', 'All pairs of natural numbers'), bi('Обход по диагоналям нумерует все пары.', 'The walk along the diagonals numbers all pairs.')],
            [bi('Все конечные строки из букв a и b', 'All finite strings of the letters a and b'), bi('Конечные строки можно перечислить по длине, и каждая получит конечный номер.', 'Finite strings can be listed by length, and each gets a finite number.')],
          ),
          { concepts: ['csmath.countable', 'csmath.diagonal-argument'] },
        ),
        mcq(
          `${MOD}.f.halting`,
          bi('Коллега говорит, что напишет анализатор, который для любого скрипта верно скажет, зависнет ли тот. Что ему ответить?', 'A colleague says he will write an analyser that correctly tells for any script whether it will hang. What do you answer?'),
          options(
            [bi('Для всех скриптов это невозможно, но для многих конкретных скриптов анализ полезен', 'For all scripts this is impossible, but for many particular scripts analysis is useful'), bi('Проблема остановки неразрешима: любой такой анализатор на каких-то программах ошибается или не отвечает.', 'The halting problem is undecidable: any such analyser is wrong or gives no answer on some programs.')],
            [bi('Это возможно, если дать анализатору достаточно памяти', 'It is possible if the analyser gets enough memory'), bi('Доказательство не зависит от памяти и времени: противоречие возникает на программе trouble.', 'The proof does not depend on memory or time: the contradiction arises on the program trouble.')],
            [bi('Это возможно, если запускать скрипт и ждать', 'It is possible by running the script and waiting'), bi('Если скрипт ещё работает, ожидание не скажет, остановится ли он позже.', 'If the script is still running, waiting does not tell whether it will stop later.')],
          ),
          { concepts: ['csmath.halting-problem'] },
        ),
      ],
      bi('Тест модуля', 'Module quiz'),
    ),
    {
      id: 'to-exam',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы докажете, что заданная функция — биекция, определите свойства отношения, вычислите выражения с множествами и докажете утверждения о композиции. Одна задача выходит за пределы уроков: в ней нужно доказать счётность множества конечных строк. Справочник курса открыт на всё время экзамена.',
        'In the exam you will prove that a given function is a bijection, determine the properties of a relation, compute set expressions and prove statements about composition. One task goes beyond the lessons: it asks you to prove that the set of finite strings is countable. The course handbook is open for the whole exam.',
      ),
      action: { label: bi('Перейти к экзамену модуля', 'Go to the module exam'), href: '#/exam/csmath.exam.m03' },
    },
  ],
};
