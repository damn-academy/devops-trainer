// Lessons 3.1, 3.2 and 3.3а of module 3 «Множества, отношения и функции»
// (plan §5, module 3): sets and operations with the counting Venn diagram,
// relations with the arrows-and-matrix model, functions and their kinds with
// the arrows model.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { formula, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { BIJ_LESSON } from './proofs';

const MOD = 'csmath.m03';

// ── 3.1 Sets and operations ──────────────────────────────────────────────

export const L31: Lesson = {
  id: 'csmath.sets',
  block: 'csmath',
  title: bi('Множества и операции', 'Sets and operations'),
  summary: bi(
    'Вы записываете списки пользователей двух сервисов на языке множеств, считаете объединения, пересечения и разности на диаграмме Венна и узнаёте два способа строить из множеств новые: множество подмножеств и декартово произведение.',
    'You write the user lists of two services in the language of sets, compute unions, intersections and differences on a Venn diagram, and learn two ways to build new sets from old ones: the power set and the Cartesian product.',
  ),
  introduces: ['csmath.set', 'csmath.set-operations', 'csmath.power-set', 'csmath.cartesian-product'],
  uses: ['csmath.number-sets', 'csmath.proposition', 'csmath.connective', 'csmath.truth-table', 'csmath.logical-equivalence', 'csmath.predicate', 'csmath.quantifier'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.bookOfProof, S.levin),
  sections: [
    text(
      'hook',
      'Небольшая компания держит два сервиса, почту и календарь, и руководитель просит выяснить две вещи: кто пользуется только одним сервисом и можно ли объединить две базы так, чтобы каждому человеку из почты досталась ровно одна учётная запись в календаре. У обеих задач есть точный язык, язык множеств, на котором ответ записывается в одну строку и проверяется без сомнений, и этот модуль начинается с первой задачи. На схеме ниже пользователи компании нарисованы точками, пользователи каждого сервиса собраны в свой круг, а закрашенная область показывает, кто попал в ответ.',
      'A small company runs two services, mail and a calendar, and the manager asks for two things: who uses only one of the services, and whether the two user lists can be joined so that each person from mail gets exactly one calendar account. Both tasks have an exact language, the language of sets, in which the answer is written in one line and checked without doubt, and this module starts with the first task. On the diagram below the company’s users are drawn as dots, the users of each service are gathered into a circle of their own, and the shaded region shows who is in the answer.',
      'hook',
    ),
    model(
      'venn',
      'csmath.m03.venn',
      bi(
        'Кнопка «Шаг вперёд» со значком ▶ разбирает закрашенный ответ по частям, а кнопка «Проиграть» проходит все шаги сама. Кнопки готовых выражений под схемой подставляют другие операции, и рядом с каждой написано, что она означает. Точку можно перетащить пальцем или мышью в другую область, и модель пересчитает ответ. Нажатие на круг, точку или счётчик открывает карточку с объяснением.',
        'The Step forward button with the ▶ sign takes the shaded answer apart step by step, and the Play button runs all the steps by itself. The ready-expression buttons under the diagram insert other operations, each with its meaning written next to it. A dot can be dragged with a finger or the mouse to another region, and the model recomputes the answer. A tap on a circle, a dot or the counter opens a card with an explanation.',
      ),
      bi('Каждая операция закрашивала свои области. Чтобы говорить о них точно, нужны несколько определений.', 'Each operation shaded its own regions. To speak about them exactly, we need a few definitions.'),
      { params: { presets: 'basic', sets: '2', expr: 'A ∪ B' } },
    ),
    text(
      'set',
      'Начнём с того, что на схеме называется множеством. Выгрузка пользователей почты — это список номеров, например 3, 7, 12, 7, 5. Номер 7 встретился дважды, потому что человек заходил с двух устройств, но для вопроса «кто пользуется почтой» повтор ничего не меняет, и порядок строк тоже. Важно только одно: входит номер в список или нет. Совокупность предметов, у которой важно только, какие предметы в неё входят, называется [[csmath.set|множеством]], а сами предметы — его элементами. Множество записывают в фигурных скобках: $\\{3, 5, 7, 12\\}$, и это то же самое множество, что $\\{12, 7, 7, 5, 3\\}$.\n\nЧтобы сказать, что элемент входит в множество, пишут $7 \\in A$, а чтобы сказать, что не входит, пишут $8 \\notin A$. Если каждый элемент множества $A$ лежит и в $B$, то $A$ называют подмножеством $B$ и пишут $A \\subseteq B$. Множество без единого элемента называют пустым и обозначают $\\varnothing$. Вы уже встречали множества в начале курса: натуральные, целые, рациональные и вещественные числа — это множества $\\mathbb{N}$, $\\mathbb{Z}$, $\\mathbb{Q}$ и $\\mathbb{R}$.',
      'Let us start with what the diagram calls a set. The export of mail users is a list of numbers, for example 3, 7, 12, 7, 5. Number 7 appears twice because the person logged in from two devices, but for the question “who uses mail” the repeat changes nothing, and neither does the order of the lines. Only one thing matters: whether a number is on the list or not. A collection of objects in which only membership matters is called a [[csmath.set|set]], and the objects are its elements. A set is written in curly brackets: $\\{3, 5, 7, 12\\}$, and this is the same set as $\\{12, 7, 7, 5, 3\\}$.\n\nTo say that an element belongs to a set one writes $7 \\in A$, and to say that it does not, $8 \\notin A$. If every element of a set $A$ also lies in $B$, then $A$ is called a subset of $B$, written $A \\subseteq B$. The set with no elements at all is called empty and written $\\varnothing$. You met sets at the start of the course: the natural, integer, rational and real numbers are the sets $\\mathbb{N}$, $\\mathbb{Z}$, $\\mathbb{Q}$ and $\\mathbb{R}$.',
    ),
    ...only(
      ['beginner'],
      text(
        'read-aloud',
        'Как читать новые знаки. Запись $7 \\in A$ читается «семь принадлежит множеству A»; знак происходит от греческой буквы эпсилон, с которой начинается слово ἐστί, то есть «есть». Запись $8 \\notin A$ читается «восемь не принадлежит A». Запись $A \\subseteq B$ читается «A содержится в B» или «A — подмножество B», а знак $\\varnothing$ читается «пустое множество».',
        'How to read the new signs. The line $7 \\in A$ reads “seven belongs to the set A”; the sign comes from the Greek letter epsilon. The line $8 \\notin A$ reads “eight does not belong to A”. The line $A \\subseteq B$ reads “A is contained in B” or “A is a subset of B”, and the sign $\\varnothing$ reads “the empty set”.',
      ),
    ),
    quiz(
      'set-check',
      [
        mcq(
          `${MOD}.q.set-size`,
          bi('Выгрузка почты дала строки 4, 9, 4, 2, 9, 9. Сколько элементов в множестве пользователей почты, которое задаёт эта выгрузка, и почему?', 'The mail export gave the lines 4, 9, 4, 2, 9, 9. How many elements does the set of mail users given by this export have, and why?'),
          options(
            [bi('Три: {2, 4, 9}, потому что повторы не добавляют элементов', 'Three: {2, 4, 9}, because repeats add no elements'), bi('В множестве важно только, входит ли элемент, а не сколько раз его записали.', 'In a set only membership matters, not how many times an element was written.')],
            [bi('Шесть, по числу строк выгрузки', 'Six, as many as the lines of the export'), bi('Строки с одним номером описывают одного человека, а множество не считает повторы.', 'Lines with the same number describe one person, and a set does not count repeats.')],
            [bi('Два, потому что 4 и 9 повторяются', 'Two, because 4 and 9 repeat'), bi('Номер 2 встретился один раз, но он тоже элемент множества.', 'The number 2 appeared once, but it is an element of the set too.')],
          ),
          { concepts: ['csmath.set'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
    text(
      'operations',
      'Каждая операция, которую вы видели на схеме, отвечает на вопрос об одном элементе $x$, и ответ на этот вопрос записывается высказыванием. Объединение $A \\cup B$ состоит из элементов, которые лежат в $A$ или в $B$; пересечение $A \\cap B$ состоит из элементов, которые лежат и в $A$, и в $B$; разность $A \\setminus B$ состоит из элементов, которые лежат в $A$, но не лежат в $B$. Если все рассматриваемые элементы собраны в одну рамку $U$, то дополнение $A\'$ состоит из элементов $U$, которые не лежат в $A$. Дополнение записывают штрихом после буквы и читают «не A». Эти четыре действия называют [[csmath.set-operations|операциями над множествами]], а картинку с кругами называют диаграммой Венна. В программировании множества устроены так же: в Python тип `set` хранит каждый элемент один раз, а объединение, пересечение и разность записываются как `a | b`, `a & b` и `a - b`, и в JavaScript ту же роль играет объект `Set`.\n\nЗапись через связки показывает, что операции над множествами повторяют логику высказываний: объединение работает как связка «или», пересечение как связка «и», а дополнение как «не». Поэтому всё, что вы доказали о связках таблицами истинности, переносится на множества. Закон де Моргана $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$ (знак $\\equiv$ означает, что формулы равносильны, то есть верны на одних и тех же наборах) превращается в равенство $(A \\cup B)\' = A\' \\cap B\'$, и модель ниже позволяет проверить его на ваших точках.',
      'Each operation you saw on the diagram answers a question about one element $x$, and the answer is a proposition. The union $A \\cup B$ consists of the elements that lie in $A$ or in $B$; the intersection $A \\cap B$ of those that lie in $A$ and in $B$; the difference $A \\setminus B$ of those that lie in $A$ but not in $B$. If all the elements under discussion are gathered into one frame $U$, the complement $A\'$ consists of the elements of $U$ that do not lie in $A$. The complement is written with a prime after the letter and read “not A”. These four actions are called [[csmath.set-operations|set operations]], and the picture with circles is a Venn diagram. Sets work the same way in programming: in Python the `set` type keeps every element once, and union, intersection and difference are written `a | b`, `a & b` and `a - b`; in JavaScript the `Set` object plays the same role.\n\nWriting them with connectives shows that set operations repeat propositional logic: ∪ works like “or”, ∩ like “and”, the complement like “not”. So everything you proved about connectives with truth tables carries over to sets. De Morgan’s law $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$ (the sign $\\equiv$ means that the formulas are equivalent, that is, true on the same rows) turns into the equality $(A \\cup B)\' = A\' \\cap B\'$, and the model below lets you check it on your own dots.',
      'explain',
      bi('Операции как логические связки', 'Operations as logical connectives'),
    ),
    formula('ops', '\\begin{aligned} x \\in A \\cup B &\\iff x \\in A \\lor x \\in B \\\\ x \\in A \\cap B &\\iff x \\in A \\land x \\in B \\\\ x \\in A \\setminus B &\\iff x \\in A \\land x \\notin B \\end{aligned}', bi('Каждая операция определяется высказыванием о произвольном элементе x. Знак ⟺ читается «тогда и только тогда, когда»: высказывания слева и справа от него либо оба верны, либо оба ложны', 'Each operation is defined by a proposition about an arbitrary element x. The sign ⟺ reads “if and only if”: the propositions on its left and right are either both true or both false')),
    model(
      'venn-laws',
      'csmath.m03.venn',
      bi(
        'Модель открыта на дополнении объединения (A ∪ B)′. Нажмите готовые выражения A′ и B′, чтобы увидеть дополнение каждого круга, а затем A′ ∩ B′: перед вычислением модель спросит, что получится. После этого перетащите любую точку в другую область и проверьте, совпадают ли два выражения на новых данных. Выражение можно и набрать в поле под схемой. Кнопка «Шаг вперёд» со значком ▶ разбирает ответ по шагам.',
        'The model opens on the complement of the union, (A ∪ B)′. Press the ready expressions A′ and B′ to see the complement of each circle, then A′ ∩ B′: before computing it the model asks what will happen. After that drag any dot to another region and check whether the two expressions still match on the new data. You can also type an expression in the field under the diagram. The Step forward button with the ▶ sign takes the answer apart step by step.',
      ),
      bi('Два разных выражения закрасили одну и ту же область, и перенос точки этого не изменил: равенство множеств проверяется по областям, а не по точкам.', 'Two different expressions shaded the same region, and moving a dot did not change that: the equality of sets is a matter of regions, not of dots.'),
      { params: { presets: 'laws', sets: '2', expr: '(A ∪ B)′' } },
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком. Пусть почтой пользуются $A = \\{1, 2, 3, 4\\}$, а календарём $B = \\{3, 4, 5\\}$. Объединение $A \\cup B = \\{1, 2, 3, 4, 5\\}$: в него попадает каждый, кто есть хотя бы в одном списке, и номера 3 и 4 записываются по одному разу. Пересечение $A \\cap B = \\{3, 4\\}$: это люди с обоими сервисами. Разность $A \\setminus B = \\{1, 2\\}$: у этих людей есть почта, но нет календаря, и им стоит предложить календарь. Обратите внимание, что $B \\setminus A = \\{5\\}$, то есть разность зависит от порядка множеств.',
        'Let us work through an example in full. Let the mail users be $A = \\{1, 2, 3, 4\\}$ and the calendar users $B = \\{3, 4, 5\\}$. The union $A \\cup B = \\{1, 2, 3, 4, 5\\}$: everyone on at least one list gets in, and the numbers 3 and 4 are written once each. The intersection $A \\cap B = \\{3, 4\\}$: these are the people with both services. The difference $A \\setminus B = \\{1, 2\\}$: these people have mail but no calendar, and they should be offered the calendar. Note that $B \\setminus A = \\{5\\}$ is not the same: the difference depends on the order.',
        'explain',
      ),
    ),
    quiz('worked-why', [
      mcq(
        `${MOD}.q.diff-order`,
        bi('В разобранном примере A \\ B = {1, 2}, а B \\ A = {5}. Почему разность зависит от порядка, а объединение нет?', 'In the worked example A \\ B = {1, 2}, while B \\ A = {5}. Why does the difference depend on the order while the union does not?'),
        options(
          [bi('Условие «в A, но не в B» несимметрично, а «в A или в B» симметрично', 'The condition “in A but not in B” is not symmetric, while “in A or in B” is'), bi('Связка «или» не зависит от порядка частей, а «и не» зависит.', 'The connective “or” does not depend on the order of its parts, while “and not” does.')],
          [bi('Потому что в A больше элементов, чем в B', 'Because A has more elements than B'), bi('Порядок важен при любых размерах: даже для множеств одного размера A \\ B и B \\ A обычно различны.', 'The order matters for any sizes: even for sets of the same size, A \\ B and B \\ A are usually different.')],
          [bi('Это ошибка примера: разность тоже не зависит от порядка', 'It is a mistake in the example: the difference does not depend on the order either'), bi('Проверьте по определению: в B \\ A входят только элементы, которые лежат в B. Число 1 в B не лежит, поэтому в B \\ A его нет, хотя в A \\ B оно есть.', 'Check by the definition: B \\ A contains only elements that lie in B. The number 1 does not lie in B, so it is not in B \\ A, although it is in A \\ B.')],
        ),
        { concepts: ['csmath.set-operations'] },
      ),
    ]),
    text('practice-intro', 'Теперь посчитайте сами. Первое задание повторяет разобранный пример с другими числами, во втором нужно записать первую задачу руководителя одним выражением, а третье требует двух операций подряд.', 'Now compute on your own. The first task repeats the worked example with other numbers, in the second you write the manager’s first task as one expression, and the third needs two operations in a row.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.union`, prompt: bi('Почтой пользуются $A = \\{2, 5, 8, 11\\}$, календарём $B = \\{5, 6, 11, 14\\}$. Запишите множество $A \\cup B$ в фигурных скобках через запятую.', 'Mail users are $A = \\{2, 5, 8, 11\\}$, calendar users are $B = \\{5, 6, 11, 14\\}$. Write the set $A \\cup B$ in curly brackets, separated by commas.'), spec: { type: 'set', value: ['2', '5', '6', '8', '11', '14'], mistakes: [{ id: 'inter', answer: '{5, 11}', why: bi('Это пересечение: элементы, которые лежат в обоих множествах. Объединение собирает элементы, которые лежат хотя бы в одном.', 'This is the intersection: the elements that lie in both sets. The union gathers the elements that lie in at least one.') }], hints: [bi('Выпишите все элементы A, а затем допишите элементы B, которых ещё нет в списке. Общие элементы 5 и 11 записываются один раз.', 'Write down every element of A, then add the elements of B that are not in the list yet. The shared elements 5 and 11 are written once.')] }, keyboard: ['sets', 'numbers'] }),
    task({ id: `${MOD}.t.only-one`, prompt: bi('Множества остались те же: $A = \\{2, 5, 8, 11\\}$ и $B = \\{5, 6, 11, 14\\}$. Кто пользуется только одним сервисом? Это множество $(A \\setminus B) \\cup (B \\setminus A)$; запишите его.', 'The sets are the same: $A = \\{2, 5, 8, 11\\}$ and $B = \\{5, 6, 11, 14\\}$. Who uses only one service? This is the set $(A \\setminus B) \\cup (B \\setminus A)$; write it down.'), spec: { type: 'set', value: ['2', '6', '8', '14'], mistakes: [{ id: 'half', answer: '{2, 8}', why: bi('Это только A \\ B, люди с почтой без календаря. Нужны ещё те, у кого есть календарь без почты.', 'This is only A \\ B, the people with mail and no calendar. You also need those with the calendar and no mail.') }], hints: [bi('Посчитайте отдельно A \\ B и B \\ A, а потом объедините их.', 'Compute A \\ B and B \\ A separately, then take their union.')] }, keyboard: ['sets', 'numbers'] }),
    task({ id: `${MOD}.t.two-ops`, prompt: bi('Пусть $U = \\{1, 2, \\dots, 10\\}$, $A = \\{1, 2, 3, 4, 5\\}$, $B = \\{4, 5, 6, 7\\}$. Найдите $(A \\cap B)\'$, то есть дополнение пересечения до $U$.', 'Let $U = \\{1, 2, \\dots, 10\\}$, $A = \\{1, 2, 3, 4, 5\\}$, $B = \\{4, 5, 6, 7\\}$. Find $(A \\cap B)\'$, the complement of the intersection within $U$.'), spec: { type: 'set', value: ['1', '2', '3', '6', '7', '8', '9', '10'], mistakes: [{ id: 'demorgan', answer: '{8, 9, 10}', why: bi('Это A′ ∩ B′, то есть дополнение объединения. По закону де Моргана (A ∩ B)′ = A′ ∪ B′.', 'This is A′ ∩ B′, the complement of the union. By De Morgan’s law (A ∩ B)′ = A′ ∪ B′.') }, { id: 'frame', answer: '{1, 2, 3, 6, 7}', why: bi('Здесь не хватает чисел 8, 9 и 10. Они не лежат ни в A, ни в B, но лежат в рамке U, а дополнение берётся до всей рамки U, поэтому они тоже входят в ответ.', 'The numbers 8, 9 and 10 are missing. They lie neither in A nor in B, but they lie in the frame U, and the complement is taken within the whole frame U, so they belong to the answer too.') }], hints: [bi('Сначала найдите пересечение A ∩ B, а потом выпишите все числа от 1 до 10, которых в нём нет.', 'First find the intersection A ∩ B, then list every number from 1 to 10 that is not in it.')] }, keyboard: ['sets', 'numbers'] }),
    text(
      'power-set',
      'Множества можно не только сравнивать, но и строить из них новые. Первый способ возникает, когда вопрос задают о группах элементов. Пусть у компании три сервиса: почта, календарь и диск. Сколько разных наборов сервисов может быть у одного человека? Каждый такой набор — подмножество множества $\\{п, к, д\\}$. Подходят пустой набор, три набора из одного сервиса, три набора из двух сервисов и полный набор, всего восемь наборов. Множество всех подмножеств $A$ называют [[csmath.power-set|множеством подмножеств]] и обозначают $\\mathcal{P}(A)$.\n\nПочему наборов получилось восемь? Подмножество задаётся тем, что про каждый элемент решено «входит» или «не входит». Это то же самое, что строка таблицы истинности, где у каждой переменной значение «истина» или «ложь»: у $n$ переменных $2^n$ строк, и у множества из $n$ элементов $2^n$ подмножеств.',
      'Sets can not only be compared but also used to build new sets. The first way appears when the question is about groups of elements. Let the company have three services: mail, calendar and drive. How many different sets of services can one person have? Such a choice is a subset of $\\{m, c, d\\}$: the empty choice, three choices of one service, three of two, and the full choice, eight in all. The set of all subsets of $A$ is called the [[csmath.power-set|power set]] of $A$ and written $\\mathcal{P}(A)$.\n\nWhy eight? A subset is fixed by deciding “in” or “out” for every element. This is the same as a row of a truth table, where every variable is true or false: $n$ variables give $2^n$ rows, and a set of $n$ elements has $2^n$ subsets.',
      'explain',
      bi('Множество подмножеств', 'The power set'),
    ),
    formula('powerset', '\\begin{gathered} \\mathcal{P}(\\{a, b\\}) = \\{\\varnothing, \\{a\\}, \\{b\\}, \\{a, b\\}\\} \\\\ |\\mathcal{P}(A)| = 2^{|A|} \\end{gathered}', bi('Запись |A| читается «число элементов A»', 'The notation |A| reads “the number of elements of A”')),
    task({ id: `${MOD}.t.powerset`, prompt: bi('У компании пять сервисов. Сколько разных наборов сервисов может быть у одного пользователя, если пустой набор тоже считается?', 'The company has five services. How many different sets of services can one user have, counting the empty set too?'), spec: { type: 'number', value: '32', exact: true, mistakes: [{ id: 'five', answer: '25', why: bi('Здесь число 5 возведено в квадрат. Каждый из пяти сервисов либо входит в набор, либо нет: это 2 · 2 · 2 · 2 · 2 вариантов.', 'Here 5 was squared. Each of the five services is either in the set or not: that is 2 · 2 · 2 · 2 · 2 options.') }, { id: 'noempty', answer: '31', why: bi('Ответ 31 не учитывает пустой набор, а по условию он тоже считается.', 'The answer 31 leaves out the empty set, and the task says it counts too.') }] } }),
    text(
      'product',
      'Второй способ строит из двух множеств пары элементов. Каждая учётная запись почты может быть связана с записью календаря, и, чтобы говорить о всех возможных связях, нужен список всех пар «запись почты, запись календаря». Пару пишут в круглых скобках, и порядок в ней важен: $(3, 5)$ означает «почта 3, календарь 5», а $(5, 3)$ означает уже другую пару. Множество всех таких упорядоченных пар $(a, b)$ с $a \\in A$ и $b \\in B$ называют [[csmath.cartesian-product|декартовым произведением]] и обозначают $A \\times B$. В нём $|A| \\cdot |B|$ элементов: для каждого из $|A|$ первых элементов есть $|B|$ вторых. Плоскость с координатами, на которой вы рисовали графики в начале курса, — это $\\mathbb{R} \\times \\mathbb{R}$.',
      'The second way builds pairs. Every mail account may be linked to a calendar account, and to speak about all possible links one needs the list of all pairs “mail account, calendar account”. A pair is written in round brackets, and its order matters: $(3, 5)$ means “mail 3, calendar 5”, and $(5, 3)$ is another pair. The set of all such ordered pairs $(a, b)$ with $a \\in A$ and $b \\in B$ is called the [[csmath.cartesian-product|Cartesian product]] and written $A \\times B$. It has $|A| \\cdot |B|$ elements: each of the $|A|$ first elements has $|B|$ second ones. The coordinate plane on which you drew graphs at the start of the course is $\\mathbb{R} \\times \\mathbb{R}$.',
      'explain',
      bi('Декартово произведение', 'The Cartesian product'),
    ),
    task({ id: `${MOD}.t.product`, prompt: bi('$A = \\{1, 2, 3\\}$, $B = \\{2, 3, 4, 5\\}$. Сколько пар $(a, b) \\in A \\times B$, у которых $a < b$?', '$A = \\{1, 2, 3\\}$, $B = \\{2, 3, 4, 5\\}$. How many pairs $(a, b) \\in A \\times B$ have $a < b$?'), spec: { type: 'number', value: '9', exact: true, mistakes: [{ id: 'all', answer: '12', why: bi('12 — это число всех пар A × B, а условие a < b отбрасывает пары (2, 2), (3, 2) и (3, 3).', '12 is the number of all pairs of A × B, and the condition a < b drops the pairs (2, 2), (3, 2) and (3, 3).') }], hints: [bi('Для a = 1 подходят все четыре значения b, для a = 2 подходят три значения, для a = 3 подходят два.', 'For a = 1 all four b fit, for a = 2 three, for a = 3 two.')] } }),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-31`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Сколько элементов в $\\mathcal{P}(A \\times B)$, если $|A| = 2$ и $|B| = 3$?', 'How many elements does $\\mathcal{P}(A \\times B)$ have if $|A| = 2$ and $|B| = 3$?'), spec: { type: 'number', value: '64', exact: true, mistakes: [{ id: 'sep', answer: '32', why: bi('Это 2² · 2³ = 32, то есть число пар (подмножество A, подмножество B). Подмножество A × B может быть любым набором из шести пар, поэтому подмножеств 2⁶ = 64.', 'This is 2² · 2³ = 32, the number of pairs (subset of A, subset of B). A subset of A × B can be any collection of the six pairs, so there are 2⁶ = 64 subsets.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-31`,
          bi('Какое из высказываний о произвольном элементе x определяет множество (A ∪ B)⁠′?', 'Which proposition about an arbitrary element x defines the set (A ∪ B)⁠′?'),
          options(
            [bi('x не лежит в A и не лежит в B', 'x lies neither in A nor in B'), bi('По закону де Моргана «не (A или B)» равносильно «не A и не B».', 'By De Morgan’s law “not (A or B)” is equivalent to “not A and not B”.')],
            [bi('x не лежит в A или не лежит в B', 'x does not lie in A or does not lie in B'), bi('Так задаётся (A ∩ B)⁠′: отрицание «и» превращается в «или».', 'This defines (A ∩ B)⁠′: the negation of “and” turns into “or”.')],
            [bi('x лежит ровно в одном из множеств A и B', 'x lies in exactly one of the sets A and B'), bi('Так задаётся множество тех, кто пользуется только одним сервисом.', 'This defines the set of those who use only one service.')],
          ),
          { concepts: ['csmath.set-operations'] },
        ),
        math(`${MOD}.q.exit-31-count`, bi('Сколько элементов в $\\{1, 2\\} \\times \\{a, b, c\\}$?', 'How many elements does $\\{1, 2\\} \\times \\{a, b, c\\}$ have?'), { type: 'number', value: '6', exact: true, mistakes: [{ id: 'sum', answer: '5', why: bi('Число пар равно произведению, а не сумме: у каждого из двух первых элементов три вторых.', 'The number of pairs is the product, not the sum: each of the two first elements has three second ones.') }] }, { concepts: ['csmath.cartesian-product'] }),
      ],
      bi('Выход', 'Exit'),
    ),
    text('next', 'Пары из декартова произведения понадобятся в следующем уроке: подмножество $A \\times B$ записывает, какие элементы связаны друг с другом, и на этом построены и равенство остатков, и порядок установки пакетов.', 'The pairs of a Cartesian product are needed in the next lesson: a subset of $A \\times B$ records which elements are linked to each other, and both equal remainders and the order of installing packages are built on it.', 'exit'),
  ],
};

// ── 3.2 Relations: equivalence and order ─────────────────────────────────

export const L32: Lesson = {
  id: 'csmath.relations',
  block: 'csmath',
  title: bi('Отношения: эквивалентность и порядок', 'Relations: equivalence and order'),
  summary: bi(
    'Вы записываете связи между элементами как множество пар, проверяете на живой модели четыре свойства отношения и видите, как отношение эквивалентности разбивает множество на классы, а частичный порядок выстраивает пакеты программы по уровням.',
    'You write links between elements as a set of pairs, check four properties of a relation on a living model, and see how an equivalence relation splits a set into classes while a partial order lines up the packages of a program in levels.',
  ),
  introduces: ['csmath.relation', 'csmath.equivalence-relation', 'csmath.partial-order'],
  uses: ['csmath.set', 'csmath.cartesian-product', 'csmath.set-operations', 'csmath.division-remainder', 'csmath.quantifier', 'csmath.implication', 'csmath.counterexample'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin, S.bookOfProof),
  sections: [
    text(
      'hook',
      'Программа собирается из шести пакетов, и одни пакеты используют другие: пакет `web` вызывает `net`, а `net` опирается на `base`. Установщик должен поставить каждый пакет не раньше тех, от которых он зависит. Однажды кто-то добавил в `base` вызов из `app`, и установщик перестал понимать, с чего начинать. Чтобы увидеть, что сломалось, нужно говорить о самих связях «x нужен не позже y», а не о пакетах по отдельности. В прошлом уроке такие связи уже появились: это пары из декартова произведения.',
      'A program is assembled from six packages, and some packages use others: the package `web` calls `net`, and `net` relies on `base`. The installer has to install every package no earlier than those it depends on. One day someone added a call from `app` into `base`, and the installer no longer knew where to start. To see what broke, one has to talk about the links “x is needed no later than y” themselves, not about the packages one by one. In the last lesson such links already appeared: they are pairs of a Cartesian product.',
      'hook',
    ),
    text(
      'relation',
      'Связь между элементами множества $X$ записывается как множество пар: $(x, y)$ входит в него, если $x$ связан с $y$. Любое подмножество $R \\subseteq X \\times X$ называют [[csmath.relation|отношением]] на $X$, а вместо $(x, y) \\in R$ часто пишут $x \\, R \\, y$. Знакомые знаки сравнения тоже задают отношения: например, $\\le$ на числах задаёт множество всех пар $(a, b)$, у которых $a \\le b$. Отношение удобно рисовать стрелками между точками или записывать матрицей из нулей и единиц, где в строке $x$ и столбце $y$ стоит 1, если пара $(x, y)$ входит в отношение.',
      'A link between the elements of a set $X$ is written as a set of pairs: $(x, y)$ belongs to it if $x$ is linked to $y$. Any subset $R \\subseteq X \\times X$ is called a [[csmath.relation|relation]] on $X$, and instead of $(x, y) \\in R$ one often writes $x \\, R \\, y$. The familiar comparison signs are relations too: $\\le$ on numbers is the set of all pairs $(a, b)$ with $a \\le b$. A relation is handy to draw as arrows between points or to write as a matrix of zeros and ones, with 1 in row $x$ and column $y$ if the pair $(x, y)$ is in the relation.',
    ),
    quiz('relation-check', [
      math(`${MOD}.q.le-pairs`, bi('Сколько пар в отношении $\\le$ на множестве $\\{1, 2, 3\\}$?', 'How many pairs does the relation $\\le$ on the set $\\{1, 2, 3\\}$ have?'), { type: 'number', value: '6', exact: true, mistakes: [{ id: 'strict', answer: '3', why: bi('Три пары получаются, если взять только пары с a < b. Знак ≤ разрешает и равенство, поэтому пары (1, 1), (2, 2), (3, 3) тоже входят.', 'These are the pairs with a < b. The sign ≤ allows equality too, so the pairs (1, 1), (2, 2), (3, 3) are in as well.') }, { id: 'all', answer: '9', why: bi('Это все пары декартова произведения. Пара (3, 1) в отношение не входит, ведь 3 > 1.', 'This is every pair of the Cartesian product. The pair (3, 1) is not in the relation, since 3 > 1.') }] }, { concepts: ['csmath.relation'] }),
    ]),
    text(
      'look-intro',
      'Живая модель показывает отношение на шести точках сразу двумя способами: стрелками на схеме и матрицей под ней. Справа четыре лампы проверяют свойства отношения по очереди, и у погасшей лампы красным выделено, какая пара или тройка нарушила свойство. Сначала схема показывает отношение «одинаковый остаток при делении на 3»: пройдите его по шагам и посмотрите, что случится с точками, когда проверки закончатся. Перед последним шагом модель спросит, на сколько кучек они разобьются.\n\nЗатем переключите ручку на пакеты программы и пройдите их тоже, а после этого включите поломку «круговая зависимость» и проследите, какая лампа погаснет. Последний режим «Своё» даёт рисовать стрелки щелчками по матрице: попробуйте добиться, чтобы горели все лампы, кроме одной.',
      'The living model shows a relation on six points in two ways at once: as arrows on the diagram and as a matrix under it. On the right, four lamps check the properties of the relation one by one, and for an unlit lamp the pair or triple that broke the property is shown in red. First the diagram shows the relation “same remainder on division by 3”: step through it and see what happens to the points once the checks are over. Before the last step the model asks into how many heaps they will split.\n\nThen switch the knob to the packages of the program and step through them too, and after that turn on the break “a circular dependency” and watch which lamp goes off. The last mode, “My own”, lets you draw arrows by clicking the matrix: try to make every lamp light except one.',
      'look',
    ),
    model(
      'relation-model',
      'csmath.m03.relation',
      bi(
        'Ручка «Какое отношение на схеме» выбирает отношение. Кнопки «Шаг вперёд» и «Проиграть» проводят проверки по одной: сначала рефлексивность, потом симметричность, антисимметричность и транзитивность. Матрица под схемой состоит из кнопок: щелчок по клетке в строке a и столбце b рисует или стирает стрелку из a в b и переключает модель на ваше отношение. Переключатель «Сломать» есть у пакетов: он добавляет круговую зависимость. Щелчок по лампе или точке открывает карточку.',
        'The knob “Which relation is shown” picks the relation. Step forward and Play run the checks one at a time: reflexivity first, then symmetry, antisymmetry and transitivity. The matrix under the diagram is made of buttons: a click on the cell in row a and column b draws or erases the arrow from a to b and switches the model to your own relation. The packages have a Break it switch: it adds a circular dependency. A click on a lamp or a point opens a card.',
      ),
      bi('Лампы проверяли свойства, которые ниже записаны формулами с кванторами. Посмотрите, как каждая формула говорит то же самое, что лампа.', 'The lamps checked properties that are written below as formulas with quantifiers. See how each formula says the same as its lamp.'),
    ),
    text(
      'props',
      'Четыре лампы модели проверяют четыре высказывания с кванторами. Отношение $R$ на $X$ рефлексивно, если $\\forall x \\; x R x$, то есть у каждой точки есть петля. Оно симметрично, если $\\forall x, y \\; (x R y \\to y R x)$, то есть у каждой стрелки есть обратная стрелка. Оно антисимметрично, если $\\forall x, y \\; (x R y \\land y R x \\to x = y)$, то есть между разными точками нет встречных стрелок. Оно транзитивно, если $\\forall x, y, z \\; (x R y \\land y R z \\to x R z)$, то есть если есть две стрелки подряд, то есть и прямая стрелка из начала первой в конец второй.\n\nЧтобы опровергнуть свойство, достаточно одного контрпримера, и этот контрпример модель выделяла красным. Чтобы доказать свойство, нужно рассуждение о произвольных элементах, и его вы проведёте в мастерской доказательств для отношения «одинаковый остаток».',
      'The four lamps of the model are four propositions with quantifiers. A relation $R$ on $X$ is reflexive if $\\forall x \\; x R x$: every point has a loop. It is symmetric if $\\forall x, y \\; (x R y \\to y R x)$: every arrow has its reverse. It is antisymmetric if $\\forall x, y \\; (x R y \\land y R x \\to x = y)$: there are no opposite arrows between different points. It is transitive if $\\forall x, y, z \\; (x R y \\land y R z \\to x R z)$: two arrows in a row come with a direct one.\n\nTo refute a property one counterexample is enough, and that is what the model showed in red. To prove a property one needs an argument about arbitrary elements, and you will write one in the proof workshop for the relation “same remainder”.',
      'explain',
      bi('Свойства отношения', 'Properties of a relation'),
    ),
    task({ id: `${MOD}.t.props`, prompt: bi('На множестве $\\{1, 2, 3\\}$ задано отношение $R = \\{(1,1), (2,2), (3,3), (1,2), (2,1), (2,3)\\}$. Запишите тройку из нулей и единиц: рефлексивно ли $R$, симметрично ли, транзитивно ли (1 — да, 0 — нет). Например, $(1, 0, 0)$.', 'On the set $\\{1, 2, 3\\}$ the relation $R = \\{(1,1), (2,2), (3,3), (1,2), (2,1), (2,3)\\}$ is given. Write a triple of zeros and ones: is $R$ reflexive, symmetric, transitive (1 for yes, 0 for no). For example, $(1, 0, 0)$.'), spec: { type: 'tuple', value: ['1', '0', '0'], mistakes: [{ id: 'trans', answer: '(1, 0, 1)', why: bi('Есть стрелки 1 → 2 и 2 → 3, а стрелки 1 → 3 нет, поэтому транзитивность нарушена.', 'There are arrows 1 → 2 and 2 → 3 but no arrow 1 → 3, so transitivity fails.') }, { id: 'sym', answer: '(1, 1, 0)', why: bi('Пара (2, 3) есть, а (3, 2) нет, поэтому симметричность нарушена.', 'The pair (2, 3) is there but (3, 2) is not, so symmetry fails.') }], hints: [bi('Для каждой пары (a, b) проверьте, есть ли (b, a); для каждых двух пар (a, b) и (b, c) проверьте, есть ли (a, c).', 'For each pair (a, b) check whether (b, a) is there; for each two pairs (a, b) and (b, c) check whether (a, c) is there.')] } }),
    text(
      'equivalence',
      'Отношение «одинаковый остаток при делении на 3» на модели было рефлексивным, симметричным и транзитивным, и точки собрались в кучки. Так бывает с любым отношением, у которого есть эти три свойства, и такое отношение называют [[csmath.equivalence-relation|отношением эквивалентности]]: оно говорит, что два элемента «одинаковы» в каком-то одном смысле. Множество всех элементов, эквивалентных $x$, называют классом эквивалентности $x$. Любые два класса либо совпадают, либо не пересекаются, и вместе они покрывают всё множество, то есть отношение эквивалентности разбивает множество на части.\n\nДокажем, что два класса с общим элементом совпадают. Если $z$ лежит в классе $x$ и в классе $y$, то $x \\sim z$ и $y \\sim z$, по симметричности $z \\sim y$, а по транзитивности $x \\sim y$. Тогда любой элемент класса $y$ эквивалентен и $x$, и классы совпадают.',
      'The relation “same remainder on division by 3” was reflexive, symmetric and transitive on the model, and the points gathered into heaps. This always happens. A relation with these three properties is called an [[csmath.equivalence-relation|equivalence relation]]: it says that two elements are “the same” in one particular sense. The set of all elements equivalent to $x$ is called the equivalence class of $x$. Any two classes either coincide or do not meet, and together they cover the whole set, so an equivalence relation splits the set into parts.\n\nWhy do the classes not meet? If $z$ lies in the class of $x$ and in the class of $y$, then $x \\sim z$ and $y \\sim z$, by symmetry $z \\sim y$, and by transitivity $x \\sim y$. Then every element of the class of $y$ is equivalent to $x$ as well, and the classes coincide.',
      'explain',
      bi('Эквивалентность разбивает множество на классы', 'An equivalence splits a set into classes'),
    ),
    task({ id: `${MOD}.t.class`, prompt: bi('На множестве $\\{1, 2, \\dots, 12\\}$ числа $a$ и $b$ эквивалентны, если дают одинаковый остаток при делении на 4. Запишите класс эквивалентности числа 6.', 'On the set $\\{1, 2, \\dots, 12\\}$ the numbers $a$ and $b$ are equivalent if they leave the same remainder on division by 4. Write the equivalence class of 6.'), spec: { type: 'set', value: ['2', '6', '10'], mistakes: [{ id: 'self', answer: '{2, 10}', why: bi('Число 6 эквивалентно самому себе, ведь отношение рефлексивно, поэтому 6 лежит в своём классе.', 'The number 6 is equivalent to itself, since the relation is reflexive, so 6 lies in its own class.') }] }, keyboard: ['sets', 'numbers'] }),
    text(
      'order',
      'Пакеты программы вели себя иначе. Отношение «x нужен не позже y» рефлексивно и транзитивно, но не симметрично: `base` нужен раньше `web`, а не наоборот. Вместо симметричности у него антисимметричность: если два разных пакета нужны каждый раньше другого, порядок установки невозможен. Рефлексивное, антисимметричное и транзитивное отношение называют [[csmath.partial-order|частичным порядком]]. Слово «частичный» означает, что сравнимы не все пары: `text` и `net` друг от друга не зависят, и их можно ставить в любом порядке.\n\nЧастичный порядок рисуют диаграммой Хассе: элементы стоят по уровням, а линия соединяет $x$ с $y$, только если $x$ меньше $y$ и между ними нет третьего элемента. Петли и обходные стрелки не рисуют, потому что они восстанавливаются по рефлексивности и транзитивности. Когда вы включили круговую зависимость, погасла лампа антисимметричности: зависимости образуют порядок, только пока в них нет циклов.',
      'The packages of the program behaved differently. The relation “x is needed no later than y” is reflexive and transitive but not symmetric: `base` is needed before `web`, not the other way round. Instead of symmetry it has antisymmetry: if two different packages are each needed before the other, no installation order is possible. A reflexive, antisymmetric and transitive relation is called a [[csmath.partial-order|partial order]]. The word “partial” means that not every pair is comparable: `text` and `net` do not depend on each other and can be installed in either order.\n\nA partial order is drawn as a Hasse diagram: the elements stand in levels, and a line joins $x$ to $y$ only if $x$ is below $y$ with no third element between them. Loops and detour arrows are not drawn, since reflexivity and transitivity recover them. When you turned on the circular dependency, the antisymmetry lamp went off: dependencies form an order only while they have no cycles.',
      'explain',
      bi('Частичный порядок и диаграмма Хассе', 'Partial order and the Hasse diagram'),
    ),
    quiz('order-check', [
      mcq(
        `${MOD}.q.divides`,
        bi('Рассмотрим отношение «a делит b» на множестве {1, 2, 3, 4, 6, 12}. К какому виду оно относится?', 'Consider the relation “a divides b” on the set {1, 2, 3, 4, 6, 12}. What kind of relation is it?'),
        options(
          [bi('Частичный порядок: рефлексивно, антисимметрично, транзитивно', 'A partial order: reflexive, antisymmetric, transitive'), bi('Каждое число делит себя; если a делит b и b делит a, то a = b; делимость переходит по цепочке.', 'Every number divides itself; if a divides b and b divides a, then a = b; divisibility passes along a chain.')],
          [bi('Отношение эквивалентности', 'An equivalence relation'), bi('Число 2 делит 4, а 4 не делит 2, поэтому отношение не симметрично.', '2 divides 4, but 4 does not divide 2, so there is no symmetry.')],
          [bi('Ни то ни другое: нарушена транзитивность', 'Neither: transitivity fails'), bi('Если b = ak и c = bl, то c = a(kl), так что транзитивность выполнена.', 'If b = ak and c = bl, then c = a(kl), so transitivity holds.')],
        ),
        { concepts: ['csmath.partial-order'] },
      ),
    ]),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-32`,
          bi('Почему одной стрелки без обратной достаточно, чтобы отношение не было отношением эквивалентности?', 'Why is one arrow without its reverse enough for a relation not to be an equivalence relation?'),
          options(
            [bi('Такая стрелка — контрпример к симметричности, а эквивалентность требует симметричности для всех пар', 'Such an arrow is a counterexample to symmetry, and an equivalence needs symmetry for all pairs'), bi('Свойство с квантором «для всех» опровергается одним примером.', 'A property with the quantifier “for all” is refuted by one example.')],
            [bi('Потому что такая стрелка нарушает транзитивность', 'Because such an arrow breaks transitivity'), bi('Отношение ≤ полно стрелок без обратных и при этом транзитивно.', 'The relation ≤ is full of arrows without reverses and is still transitive.')],
            [bi('Одной стрелки недостаточно, нужно ещё нарушить рефлексивность', 'One arrow is not enough: reflexivity must fail as well'), bi('Эквивалентность требует всех трёх свойств, так что достаточно нарушить одно из них.', 'An equivalence needs all three properties, so breaking one is enough.')],
          ),
          { concepts: ['csmath.equivalence-relation'] },
        ),
      ],
      bi('Выход', 'Exit'),
    ),
    text('next', 'В следующем уроке появится особый вид отношения между двумя разными множествами, в котором у каждого элемента ровно одна стрелка. Вы уже знаете его по началу курса: это функция, и теперь можно точно сказать, что значит «сопоставление не теряет и не склеивает людей».', 'The next lesson brings a special kind of relation between two different sets in which every element has exactly one arrow. You know it from the start of the course: it is a function, and now one can say exactly what “the mapping loses no one and glues no one together” means.', 'exit'),
  ],
};

// ── 3.3а Functions and their kinds ───────────────────────────────────────

export const L33a: Lesson = {
  id: 'csmath.functions-kinds',
  block: 'csmath',
  title: bi('Функции и их виды', 'Functions and their kinds'),
  summary: bi(
    'Вы определяете функцию как отношение, в котором у каждого входа ровно одна пара, различаете на живой модели инъекции, сюръекции и биекции и доказываете, что линейная функция — биекция.',
    'You define a function as a relation in which every input has exactly one pair, tell injections, surjections and bijections apart on a living model, and prove that a linear function is a bijection.',
  ),
  introduces: ['csmath.function-formal', 'csmath.injection', 'csmath.surjection', 'csmath.bijection'],
  uses: ['csmath.function', 'csmath.domain', 'csmath.relation', 'csmath.cartesian-product', 'csmath.set', 'csmath.direct-proof', 'csmath.counterexample', 'csmath.linear-function'],
  previews: ['csmath.inverse-function'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.bookOfProof, S.levin, S.lamport),
  sections: [
    text(
      'hook',
      'Вернёмся ко второй задаче руководителя. Каждой учётной записи почты нужно сопоставить запись календаря, и у сопоставления есть два возможных изъяна. Оно может склеить двух людей, отдав им одну запись календаря, и тогда один увидит чужие встречи. Оно может кого-то потерять: запись календаря останется без хозяина, и человек не получит доступа к своим встречам. Нужно уметь сказать про сопоставление, что ни одного из этих изъянов в нём нет, и доказать это.',
      'Back to the manager’s second task. Every mail account has to be mapped to a calendar account, and the mapping has two possible flaws. It may glue two people together by giving them one calendar account, and then one of them sees someone else’s meetings. It may lose someone: a calendar account is left without an owner, and the person gets no access to their meetings. One needs to be able to say of a mapping that it has neither flaw, and to prove it.',
      'hook',
    ),
    text(
      'formal',
      'В начале курса функция была правилом, которое каждому допустимому входу сопоставляет ровно один выход. Теперь это правило можно записать без слова «правило»: функция $f$ из $A$ в $B$ — это отношение $f \\subseteq A \\times B$, в котором у каждого $a \\in A$ ровно одна пара $(a, b)$. Тогда $b$ называют значением $f$ в точке $a$ и пишут $f(a) = b$, а всю функцию записывают $f: A \\to B$. Это определение называют [[csmath.function-formal|функцией как отношением]]: на картинке из каждой точки $A$ выходит ровно одна стрелка, а в точки $B$ может входить сколько угодно стрелок, в том числе ни одной.',
      'At the start of the course a function was a rule that assigns exactly one output to every allowed input. Now the rule can be written without the word “rule”: a function $f$ from $A$ to $B$ is a relation $f \\subseteq A \\times B$ in which each $a \\in A$ has exactly one pair $(a, b)$. Then $b$ is called the value of $f$ at $a$, written $f(a) = b$, and the whole function is written $f: A \\to B$. This definition is called the [[csmath.function-formal|function as a relation]]: in the picture exactly one arrow leaves every point of $A$, and any number of arrows may enter the points of $B$, none included.',
    ),
    quiz('formal-check', [
      mcq(
        `${MOD}.q.is-function`,
        bi('Какое отношение из A = {1, 2, 3} в B = {a, b} — функция?', 'Which relation from A = {1, 2, 3} to B = {a, b} is a function?'),
        options(
          [bi('{(1, a), (2, a), (3, b)}', '{(1, a), (2, a), (3, b)}'), bi('У каждого входа ровно одна пара; то, что два входа ведут в a, функции не мешает.', 'Each input has exactly one pair; two inputs leading to a do not stop it being a function.')],
          [bi('{(1, a), (1, b), (2, a), (3, b)}', '{(1, a), (1, b), (2, a), (3, b)}'), bi('У входа 1 две пары, а функция даёт каждому входу один выход.', 'Input 1 has two pairs, while a function gives each input one output.')],
          [bi('{(1, a), (2, b)}', '{(1, a), (2, b)}'), bi('У входа 3 нет пары, а функция определена на всём A.', 'Input 3 has no pair, while a function is defined on all of A.')],
        ),
        { concepts: ['csmath.function-formal'] },
      ),
    ]),
    text(
      'look-intro',
      'Живая модель изображает сопоставление стрелками: слева столбик $A$ с записями почты, справа столбик $B$ с записями календаря. Справа от столбиков три лампы проверяют два изъяна, о которых шла речь, и их сочетание. Пройдите исходное сопоставление по шагам, а затем меняйте стрелки в полях под схемой и следите, какая лампа гаснет и что выделяется красным. Попробуйте изменить размер $B$ на пять записей: перед этим модель спросит, может ли сопоставление остаться без потерь. Переключатели «Сломать» показывают картины, в которых сопоставление перестаёт быть функцией. Кнопка «Обратить» понадобится в следующем уроке, поэтому пока её не нажимайте.',
      'The living model draws the mapping as arrows: on the left column $A$ with the mail accounts, on the right column $B$ with the calendar accounts. To the right of the columns three lamps check the two flaws we spoke of and their combination. Step through the initial mapping, then change the arrows in the fields under the diagram and watch which lamp goes off and what is shown in red. Try changing the size of $B$ to five accounts: before that the model asks whether the mapping can still lose no one. The Break it switches show pictures in which the mapping stops being a function. The Turn round button is for the next lesson, so leave it alone for now.',
      'look',
    ),
    model(
      'arrows',
      'csmath.m03.arrows',
      bi(
        'Кнопки «Шаг вперёд» и «Проиграть» проводят проверки по очереди. Поля «u1 →», «u2 →» и так далее под схемой выбирают, куда ведёт стрелка из каждой записи. Ручка «Сколько записей во втором сервисе» меняет размер B. Переключатели «Сломать» убирают стрелку или добавляют вторую. Щелчок по лампе, точке или стрелкам открывает карточку.',
        'Step forward and Play run the checks in turn. The fields “u1 →”, “u2 →” and so on under the diagram choose where the arrow from each account leads. The knob “How many accounts the second service has” changes the size of B. The Break it switches remove an arrow or add a second one. A click on a lamp, a point or the arrows opens a card.',
      ),
      bi('Лампы модели проверяли два свойства. Ниже они записаны определениями, с которыми работают доказательства.', 'The lamps of the model checked two properties. Below they are written as definitions that proofs work with.'),
    ),
    text(
      'kinds',
      'Функция $f: A \\to B$ называется [[csmath.injection|инъекцией]], если разные входы она переводит в разные выходы: из $f(a_1) = f(a_2)$ следует $a_1 = a_2$. Так записывается условие «не склеивает людей». Функция называется [[csmath.surjection|сюръекцией]], если каждый элемент $B$ — выход хотя бы для одного входа: для каждого $b \\in B$ есть $a \\in A$ с $f(a) = b$. Так записывается условие «никого не теряет в $B$». Функция, которая одновременно инъекция и сюръекция, называется [[csmath.bijection|биекцией]]: она разбивает $A$ и $B$ на пары, и каждый элемент обоих множеств стоит ровно в одной паре.\n\nИнъективность обычно доказывают через контрапозицию условия «разные входы дают разные выходы»: берут два входа с равными выходами и выводят, что входы равны. Сюръективность доказывают построением: берут произвольный $b$ и предъявляют вход, который в него переходит. Опровергают оба свойства контрпримером: двумя входами с одним выходом или элементом $B$, в который ничего не переходит.',
      'A function $f: A \\to B$ is called an [[csmath.injection|injection]] if it sends different inputs to different outputs: $f(a_1) = f(a_2)$ implies $a_1 = a_2$. This is the condition “glues no one together”. A function is called a [[csmath.surjection|surjection]] if every element of $B$ is the output of at least one input: for every $b \\in B$ there is $a \\in A$ with $f(a) = b$. This is the condition “misses no one in $B$”. A function that is both an injection and a surjection is called a [[csmath.bijection|bijection]]: it splits $A$ and $B$ into pairs, and every element of both sets stands in exactly one pair.\n\nInjectivity is usually proved through the contrapositive of “different inputs give different outputs”: take two inputs with equal outputs and derive that the inputs are equal. Surjectivity is proved by construction: take an arbitrary $b$ and present an input that goes to it. Both properties are refuted by a counterexample: two inputs with one output, or an element of $B$ that nothing goes to.',
      'explain',
      bi('Инъекция, сюръекция, биекция', 'Injection, surjection, bijection'),
    ),
    task({ id: `${MOD}.t.kind`, prompt: bi('Функция $f: \\{1, 2, 3, 4\\} \\to \\{1, 2, 3\\}$ задана таблицей: $f(1) = 2$, $f(2) = 3$, $f(3) = 1$, $f(4) = 3$. Запишите пару из нулей и единиц: инъекция ли $f$ и сюръекция ли (1 — да, 0 — нет).', 'The function $f: \\{1, 2, 3, 4\\} \\to \\{1, 2, 3\\}$ is given by a table: $f(1) = 2$, $f(2) = 3$, $f(3) = 1$, $f(4) = 3$. Write a pair of zeros and ones: is $f$ an injection, is it a surjection (1 for yes, 0 for no).'), spec: { type: 'tuple', value: ['0', '1'], mistakes: [{ id: 'swap', answer: '(1, 0)', why: bi('Пара перепутана: f(2) = f(4) = 3, значит, инъекции нет, а каждое из чисел 1, 2, 3 получено, значит, сюръекция есть.', 'The pair is swapped: f(2) = f(4) = 3, so it is not an injection, and each of 1, 2, 3 is hit, so it is a surjection.') }] } }),
    task({ id: `${MOD}.t.counter`, prompt: bi('Функция $g: \\mathbb{Z} \\to \\mathbb{Z}$, $g(n) = n^2$, не инъекция. Найдите контрпример: число $m \\ne 3$, для которого $g(m) = g(3)$.', 'The function $g: \\mathbb{Z} \\to \\mathbb{Z}$, $g(n) = n^2$, is not an injection. Find a counterexample: a number $m \\ne 3$ with $g(m) = g(3)$.'), spec: { type: 'number', value: '-3', exact: true, mistakes: [{ id: 'nine', answer: '9', why: bi('9 — это выход g(3), а нужен второй вход с тем же выходом.', '9 is the output g(3), and you need a second input with the same output.') }] } }),
    text(
      'proof-intro',
      'Теперь докажем, что функция $f: \\mathbb{R} \\to \\mathbb{R}$, $f(x) = 2x + 3$, — биекция. Доказательство собирается из шагов, и у каждого шага есть обоснование: определение, предположение, алгебра или ссылка на прошлые шаги. Начните с инъективности: предположите, что выходы равны, раскройте определение $f$ и выведите равенство входов. Для сюръективности возьмите произвольный $y$ и предъявите вход $x$: его находят, решая уравнение $2x + 3 = y$.',
      'Now let us prove that the function $f: \\mathbb{R} \\to \\mathbb{R}$, $f(x) = 2x + 3$, is a bijection. The proof is assembled from steps, and every step has a justification: a definition, an assumption, algebra or a reference to earlier steps. Start with injectivity: assume the outputs are equal, unfold the definition of $f$ and derive that the inputs are equal. For surjectivity take an arbitrary $y$ and present an input $x$: you find it by solving the equation $2x + 3 = y$.',
      'explain',
      bi('Доказательство: линейная функция — биекция', 'Proof: a linear function is a bijection'),
    ),
    proof('bij-proof', BIJ_LESSON, bi('f(x) = 2x + 3 — биекция', 'f(x) = 2x + 3 is a bijection'), bi('Соберите доказательство по шагам. У каждого шага выберите утверждение, обоснование и шаги, на которые оно опирается.', 'Build the proof step by step. For each step choose the statement, the justification and the steps it rests on.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-33`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Сколько существует биекций из множества $\\{1, 2, 3\\}$ в себя? Перечислите их мысленно таблицами и сосчитайте.', 'How many bijections are there from the set $\\{1, 2, 3\\}$ to itself? List them as tables in your head and count.'), spec: { type: 'number', value: '6', exact: true, mistakes: [{ id: 'all', answer: '27', why: bi('27 — это все функции из трёх элементов в три. Биекция не может повторять выход, поэтому для 1 есть три возможных выхода, для 2 остаются два, а для 3 остаётся один.', '27 is every function from three elements to three. A bijection cannot repeat an output, so 1 has three outputs, 2 has two, 3 has one.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-33`,
          bi('Сопоставление записей почты и календаря — функция. Что значит, что оно «никого не склеивает и никого не теряет»?', 'The mapping of mail and calendar accounts is a function. What does it mean that it “glues no one together and loses no one”?'),
          options(
            [bi('Что оно биекция', 'That it is a bijection'), bi('Условие «не склеивает» означает инъекцию, условие «не теряет записей календаря» означает сюръекцию, а вместе они дают биекцию.', '“Glues no one” is injection, “leaves no calendar account behind” is surjection, together a bijection.')],
            [bi('Что оно инъекция', 'That it is an injection'), bi('Инъекция никого не склеивает, но может оставить записи календаря без хозяина.', 'An injection glues no one together but may leave calendar accounts without an owner.')],
            [bi('Что оно функция', 'That it is a function'), bi('Функция даёт каждой записи почты одну запись календаря, но может давать одну запись двоим.', 'A function gives each mail account one calendar account, but may give one account to two people.')],
          ),
          { concepts: ['csmath.bijection'] },
        ),
      ],
      bi('Выход', 'Exit'),
    ),
    text('next', 'В следующем уроке вы нажмёте кнопку «Обратить» и увидите, почему вернуть каждой записи календаря её владельца можно только для биекции, а заодно научитесь выполнять функции одну за другой.', 'In the next lesson you will press the Turn round button and see why returning each calendar account to its owner is possible only for a bijection, and you will also learn to apply functions one after another.', 'exit'),
  ],
};
