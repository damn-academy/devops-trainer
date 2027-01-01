// The exam of part 4 (csintro.exam.part4), after module 16: what can be
// computed at all. Seven tasks are drawn, one from each pool, in new
// wordings: a Turing machine (critical, 25), the proof that the halting
// problem is undecidable (critical, 20), a reduction for a new question about
// programs (critical, 15), a new operation defined in the reducer (15), a
// normal form (10), the model a language needs (5) and functools.partial from
// the offline page (beyond, 10), plus an "explain" question that ties the
// three modules together. The machines and the definitions are solved in the
// mixed exam widget `csintro.exam` (m14/exam-widget.ts).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';
import { mixedTab, type ExamEditor } from '../m14/exam-widget';
import { engineExamTask, lamProps, tmProps } from '../m14/tm';
import type { TmTaskSet } from '../m14/machines';
import type { LambdaTaskSet } from '../m16/defs';
import { P4_ADD, P4_NAND, P4_PARITY, P4_TRIPLE } from './part4-tasks';

interface Machine { set: TmTaskSet; title: Bi; prompt: Bi; inputs: string[] }
interface Definition { set: LambdaTaskSet; title: Bi; prompt: Bi; term: string }

const ADD: Machine = {
  set: P4_ADD,
  title: bi('Сложение в единичной записи', 'Addition in unary'),
  prompt: bi(
    'На ленте записаны два числа в единичной записи, разделённые знаком `+`: число n — это n единиц подряд. Напишите машину Тьюринга, которая оставляет на ленте их сумму в той же записи и останавливается в конечном состоянии `done`. Из `11+111` должно получиться `11111`, из `+1` должна получиться `1`, а из одного знака `+` должна получиться пустая лента.',
    'The tape holds two numbers in unary separated by the sign `+`: the number n is n ones in a row. Write a Turing machine that leaves their sum on the tape in the same notation and halts in the final state `done`. `11+111` must become `11111`, `+1` must become `1`, and a lone `+` must become an empty tape.'),
  inputs: ['11+111', '+1', '+'],
};
const PARITY: Machine = {
  set: P4_PARITY,
  title: bi('Чётность числа', 'Whether a number is even'),
  prompt: bi(
    'На ленте записано число в единичной записи: n единиц подряд. Напишите машину Тьюринга, которая дописывает после числа букву `E`, если n чётное, и букву `O`, если n нечётное, и останавливается в конечном состоянии `done`. Из `111` должно получиться `111O`, из `11` должно получиться `11E`, а из пустой ленты должно получиться `E`.',
    'The tape holds a number in unary: n ones in a row. Write a Turing machine that writes the letter `E` after the number if n is even and the letter `O` if it is odd, and halts in the final state `done`. `111` must become `111O`, `11` must become `11E`, and an empty tape must become `E`.'),
  inputs: ['111', '11', ''],
};

const TRIPLE: Definition = {
  set: P4_TRIPLE,
  title: bi('Утроение числа', 'Tripling a number'),
  prompt: bi('Определите в редукторе TRIPLE так, чтобы `TRIPLE n` давало 3 × n для чисел Чёрча. Из библиотеки доступны только SUCC и PLUS.', 'Define TRIPLE in the reducer so that `TRIPLE n` gives 3 × n for Church numerals. Only SUCC and PLUS are available from the library.'),
  term: 'TRIPLE 2',
};
const NAND: Definition = {
  set: P4_NAND,
  title: bi('Отрицание конъюнкции', 'Not both'),
  prompt: bi('Определите в редукторе NAND так, чтобы `NAND p q` давало FALSE, только когда p и q оба равны TRUE, а во всех остальных случаях давало TRUE. Из библиотеки доступны только TRUE и FALSE.', 'Define NAND in the reducer so that `NAND p q` gives FALSE only when p and q are both TRUE and gives TRUE in every other case. Only TRUE and FALSE are available from the library.'),
  term: 'NAND TRUE FALSE',
};

export const PART4_QUIZ: QuizItem[] = [
  {
    id: 'csintro.exam.part4.proof-a',
    kind: 'order',
    prompt: bi(
      'Расставьте в правильном порядке шаги доказательства того, что нельзя написать функцию на Python, которая по любой программе и её входу верно говорит, остановится ли программа.',
      'Put in the right order the steps of the proof that no Python function can tell correctly, for any program and its input, whether the program halts.'),
    steps: [
      { id: 'assume', text: bi('Допустим, функция `halts(p, d)` для любой программы p и входа d всегда завершается и верно отвечает, остановится ли p на входе d', 'Suppose the function `halts(p, d)` always finishes for any program p and input d and answers correctly whether p halts on input d') },
      { id: 'build', text: bi('Напишем программу `trouble(p)`: она вызывает `halts(p, p)` и зацикливается, если ответ «остановится», а если ответ «зависнет», завершается', 'Write a program `trouble(p)`: it calls `halts(p, p)` and loops forever if the answer is “halts”, and finishes if the answer is “hangs”') },
      { id: 'self', text: bi('Запустим `trouble` на её собственном тексте, то есть вычислим `trouble(trouble)`', 'Run `trouble` on its own text, that is, compute `trouble(trouble)`') },
      { id: 'cases', text: bi('Если `halts` ответит, что `trouble(trouble)` остановится, программа зациклится; если ответит, что зависнет, программа завершится', 'If `halts` answers that `trouble(trouble)` halts, the program loops forever; if it answers that it hangs, the program finishes') },
      { id: 'end', text: bi('В обоих случаях ответ `halts` неверен, значит, такой функции не существует', 'In both cases the answer of `halts` is wrong, so no such function exists') },
    ],
    concepts: ['csintro.halting-problem', 'csintro.self-reference', 'csintro.undecidable'],
  } as QuizItem,
  mcq('csintro.exam.part4.proof-b',
    bi('В доказательстве неразрешимости проблемы остановки строят программу `trouble`, которая поступает вопреки ответу `halts(p, p)`. Зачем программе `trouble` подают её собственный текст?', 'The proof that the halting problem is undecidable builds a program `trouble` that does the opposite of what `halts(p, p)` answers. Why is `trouble` given its own text?'),
    options(
      [bi('Чтобы `halts` предсказывала поведение самой `trouble`, а та поступала наоборот', 'So that `halts` predicts the behaviour of `trouble` itself, which does the opposite'), bi('Противоречие возникает потому, что предсказание и поведение относятся к одной и той же программе: любой ответ `halts` оказывается неверным.', 'The contradiction arises because the prediction and the behaviour concern the same program: any answer of `halts` turns out wrong.')],
      [bi('Чтобы программа `trouble` наверняка завершилась и доказательству хватило одного случая', 'So that `trouble` is sure to finish and the proof needs only one case'), bi('Доказательство разбирает оба случая, завершается программа или нет, и ни один из них не гарантирован заранее.', 'The proof looks at both cases, whether the program finishes or not, and neither is guaranteed in advance.')],
      [bi('Чтобы проверить `halts` на самом длинном входе, какой можно построить из текста программы', 'To test `halts` on the longest input that can be built from the program’s text'), bi('Длина входа роли не играет: важно, что программа спрашивает о себе самой.', 'The length of the input does not matter: what matters is that the program asks about itself.')],
      [bi('Чтобы `halts` не смогла прочитать собственный текст и ошиблась', 'So that `halts` cannot read its own text and errs'), bi('`halts` получает текст `trouble`, а не свой, и читает его без труда; ошибка следует из того, что `trouble` поступает наоборот.', '`halts` gets the text of `trouble`, not its own, and reads it easily; the error follows from `trouble` doing the opposite.')],
    ), { concepts: ['csintro.halting-problem', 'csintro.self-reference'] }),
  mcq('csintro.exam.part4.reduce-a',
    bi('Нужно доказать, что задача «напечатает ли программа когда-нибудь слово `done`» неразрешима. Какое построение подходит?', 'You need to prove that the problem “will the program ever print the word `done`” is undecidable. Which construction fits?'),
    options(
      [bi('Построить программу, которая выполняет src, ничего не печатая, а потом печатает `done`', 'Build a program that runs src printing nothing and then prints `done`'), bi('Новая программа печатает `done` тогда и только тогда, когда src останавливается, поэтому проверка печати решила бы проблему остановки.', 'The new program prints `done` if and only if src halts, so a check for printing would solve the halting problem.')],
      [bi('Найти в тексте программы вызов `print("done")` и ответить «да», если такой вызов там есть', 'Look for a call `print("done")` in the program’s text and answer “yes” if it is there'), bi('Вызов может никогда не выполниться, а слово можно собрать из частей, ведь вопрос задан о поведении программы, а не о её тексте.', 'The call may never execute, and the word can be put together from parts; the question is about behaviour, not about the text.')],
      [bi('Запустить программу и ждать, пока она напечатает `done`, а если не напечатает, ответить «нет»', 'Run the program and wait until it prints `done`, and answer “no” if it does not'), bi('Если программа так и не напечатает слово, ожидание не кончится, и момента для ответа «нет» не наступит.', 'If the program never prints the word, the wait never ends, and the moment for the answer “no” never comes.')],
      [bi('Посчитать, сколько строк программы печатают текст', 'Count how many lines of the program print text'), bi('Число строк с печатью ничего не говорит о том, выполнится ли хоть одна из них и что она напечатает.', 'The number of printing lines says nothing about whether any of them runs and what it prints.')],
    ), { concepts: ['csintro.reduction-undecidability'] }),
  mcq('csintro.exam.part4.reduce-b',
    bi('Нужно доказать, что задача «вернёт ли функция 0, если её вызвать с числом 5» неразрешима. Какое рассуждение верно?', 'You need to prove that the problem “will the function return 0 when it is called with the number 5” is undecidable. Which argument is right?'),
    options(
      [bi('Функция, которая выполняет src и возвращает 0, вернёт 0 на входе 5, только если src остановится', 'A function that runs src and returns 0 returns 0 on input 5 only if src halts'), bi('По любой программе src так строится функция, поэтому проверка «вернёт ли 0 на входе 5» решила бы проблему остановки, и такой проверки не существует.', 'Such a function can be built from any program src, so a check “does it return 0 on input 5” would solve the halting problem, and there is none.')],
      [bi('Задача разрешима: вход всего один, поэтому достаточно вызвать функцию с числом 5 и дождаться результата', 'The problem is decidable: there is only one input, so it is enough to call the function with 5 and wait for the result'), bi('Вызов может никогда не закончиться, и тогда ответа не будет.', 'The call may never finish, and then there is no answer.')],
      [bi('Задача разрешима, потому что 0 — конкретное число, а неразрешимыми бывают только свойства всех входов', 'The problem is decidable because 0 is a specific number, and only properties of all inputs can be undecidable'), bi('Неразрешимость не требует вопроса обо всех входах: хватает того, что вопрос касается поведения программы.', 'Undecidability does not need a question about all inputs: it is enough that the question concerns the behaviour of the program.')],
      [bi('Задача неразрешима, потому что число 5 может оказаться слишком большим', 'The problem is undecidable because the number 5 may turn out too large'), bi('Величина входа здесь ни при чём: неразрешимость следует из сведения к проблеме остановки.', 'The size of the input has nothing to do with it: undecidability follows from the reduction to the halting problem.')],
    ), { concepts: ['csintro.reduction-undecidability'] }),
  mcq('csintro.exam.part4.nf-a', bi('Какова нормальная форма терма `(λx.λy.x) b ((λz.z) c)`?', 'What is the normal form of the term `(λx.λy.x) b ((λz.z) c)`?'),
    options(
      [bi('`b`', '`b`'), bi('Первый шаг даёт `(λy.b) ((λz.z) c)`, второй шаг даёт `b`: функция λy.b отбрасывает свой аргумент, и сокращать его не нужно.', 'The first step gives `(λy.b) ((λz.z) c)`, the second gives `b`: the function λy.b throws its argument away, and there is no need to reduce it.')],
      [bi('`c`', '`c`'), bi('Терм λx.λy.x возвращает первый аргумент, а не второй.', 'The term λx.λy.x returns the first argument, not the second.')],
      [bi('`b c`', '`b c`'), bi('Второй аргумент отбрасывается целиком и к b не применяется.', 'The second argument is thrown away completely and is not applied to b.')],
    ), { concepts: ['csintro.beta-reduction', 'csintro.normal-form'] }),
  mcq('csintro.exam.part4.nf-b', bi('Какова нормальная форма терма `(λf.f (f a)) (λx.x b)`?', 'What is the normal form of the term `(λf.f (f a)) (λx.x b)`?'),
    options(
      [bi('`a b b`', '`a b b`'), bi('Редукция проходит через `(λx.x b) ((λx.x b) a)` и `(λx.x b) a b` и заканчивается термом `a b b`, потому что функция λx.x b дописывает b справа и применяется дважды.', 'The reduction goes through `(λx.x b) ((λx.x b) a)` and `(λx.x b) a b` and ends with `a b b`, because the function λx.x b adds b on the right and is applied twice.')],
      [bi('`a b`', '`a b`'), bi('Функция f применяется к a два раза, а не один раз.', 'The function f is applied to a twice, not once.')],
      [bi('`a (b b)`', '`a (b b)`'), bi('Применение группируется слева: сначала получается `a b`, и уже к нему применяется b.', 'Application groups to the left: first `a b` comes out, and b is applied to it.')],
    ), { concepts: ['csintro.beta-reduction', 'csintro.normal-form'] }),
  mcq('csintro.exam.part4.model-a', bi('Нужно проверять, что в строке из букв a и b чётное число букв a, а строки могут быть любой длины. Какой самой простой модели из курса для этого достаточно?', 'You need to check that a string of the letters a and b has an even number of the letter a, and the strings may be of any length. Which simplest model of the course is enough for this?'),
    options(
      [bi('Конечный автомат с двумя состояниями', 'A finite automaton with two states'), bi('Помнить нужно только чётность прочитанных a, а для этого хватает двух состояний.', 'Only the parity of the a letters read so far must be remembered, and two states are enough for that.')],
      [bi('Машина Тьюринга, потому что строки могут быть любой длины', 'A Turing machine, because the strings may be of any length'), bi('Длина строки не требует памяти: автомат читает строку один раз и хранит одну из двух возможностей.', 'The length of the string does not need memory: the automaton reads the string once and keeps one of two possibilities.')],
      [bi('Только универсальная машина Тьюринга', 'Only the universal Turing machine'), bi('Универсальная машина нужна, чтобы выполнять другие машины по их записи, а для этой задачи хватает автомата с двумя состояниями.', 'The universal machine is needed to run other machines from their records, while an automaton with two states is enough for this task.')],
    ), { concepts: ['csintro.finite-automaton'] }),
  mcq('csintro.exam.part4.model-b', bi('Нужно проверять, что строка имеет вид aⁿbⁿ: сначала n букв a, затем столько же букв b, при любом n. Какой самой простой модели из курса для этого достаточно?', 'You need to check that a string has the form aⁿbⁿ: first n letters a, then as many letters b, for any n. Which simplest model of the course is enough for this?'),
    options(
      [bi('Машина Тьюринга', 'A Turing machine'), bi('Нужно помнить число a, которое растёт вместе со входом; у автомата такой памяти нет, а лента машины Тьюринга её даёт.', 'The number of a letters must be remembered, and it grows with the input; an automaton has no such memory, and the tape of a Turing machine provides it.')],
      [bi('Конечный автомат с большим числом состояний', 'A finite automaton with many states'), bi('Любой автомат с k состояниями ошибается на строке, где букв a больше k.', 'Any automaton with k states is wrong on a string with more than k letters a.')],
      [bi('Конечный автомат с двумя состояниями: «читаю a» и «читаю b»', 'A finite automaton with two states: “reading a” and “reading b”'), bi('Такой автомат проверит порядок букв, но не их число: он примет и `aab`.', 'Such an automaton checks the order of the letters but not their number: it would accept `aab` too.')],
    ), { concepts: ['csintro.finite-automaton', 'csintro.turing-machine'] }),
  predict('csintro.exam.part4.partial',
    bi('Этой темы не было в основной части курса. По справке Python о `functools.partial` определите, что напечатает программа.', 'This was not in the main part of the course. Using the Python help on `functools.partial`, work out what the program will print.'),
    'from functools import partial\n\n\ndef label(code, prefix="ID", sep="-"):\n    return prefix + sep + str(code)\n\n\ntag = partial(label, prefix="BOX", sep=":")\nprint(tag(7), tag(7, sep="/"))\n',
    { options: options(
      ['BOX:7 BOX/7', bi('`partial` заранее подставляет prefix и sep, а именованный аргумент, переданный при вызове, заменяет заранее заданный.', '`partial` fills in prefix and sep in advance, and a keyword argument passed in the call replaces the one given in advance.')],
      ['BOX:7 BOX:7', bi('Справка говорит, что новые именованные аргументы дополняют и переопределяют заданные заранее, так что sep="/" действует.', 'The help says that new keyword arguments extend and override the ones given in advance, so sep="/" takes effect.')],
      [bi('Ошибка TypeError: sep передан дважды', 'A TypeError: sep is passed twice'), bi('Ошибки нет: именованные аргументы вызова объединяются с заданными заранее, и побеждает аргумент вызова.', 'There is no error: the keyword arguments of the call are merged with the ones given in advance, and the call’s argument wins.')],
    ), concepts: ['csintro.higher-order-function', 'csintro.currying'] }),
];

const quizTask = (id: string, pool: string | undefined, weight: number, o: { critical?: boolean; beyond?: boolean } = {}): ExamTask => ({
  id,
  weight,
  ...(pool ? { pool } : {}),
  kind: 'quiz',
  ...(o.critical ? { critical: true } : {}),
  ...(o.beyond ? { beyond: true } : {}),
  item: PART4_QUIZ.find((q) => q.id === id)!,
});
const machineTask = (x: Machine): ExamTask => engineExamTask('tm', x.set.task.id, x.title, { weight: 25, critical: true, pool: 'machine', prompt: x.prompt, concepts: ['csintro.turing-machine'] });
const defTask = (x: Definition): ExamTask => engineExamTask('lambda', x.set.task.id, x.title, { weight: 15, pool: 'encode', prompt: x.prompt, concepts: ['csintro.church-numeral', 'csintro.church-boolean'] });

const editors: Record<string, ExamEditor> = {
  ...Object.fromEntries([ADD, PARITY].map((x) => [x.set.task.id, { widget: 'tm' as const, props: tmProps(x.set, x) }])),
  ...Object.fromEntries([TRIPLE, NAND].map((x) => [x.set.task.id, { widget: 'lambda' as const, props: lamProps(x.set.task.id, x.set, x) }])),
};

export const EXAM_PART4: Exam = {
  id: 'csintro.exam.part4',
  block: 'csintro',
  title: bi('Экзамен части 4: что можно вычислить', 'Part 4 exam: what can be computed'),
  intro: bi(
    'Экзамен подводит итог модулям 14–16. Он проверяет, умеете ли вы написать машину Тьюринга для новой задачи, доказать, что проблема остановки неразрешима, перенести это доказательство на новый вопрос о программах сведением, закодировать операцию функциями в редукторе, свести терм к нормальной форме и выбрать модель, которой хватает для языка. Машины и определения пишутся в блоках над списком заданий, а проверка запускает их на скрытых входах, часть которых выбирается случайно, так что решение, подогнанное под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по справке Python. Машина Тьюринга, доказательство и сведение обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam sums up modules 14–16. It checks whether you can write a Turing machine for a new task, prove that the halting problem is undecidable, carry this proof over to a new question about programs by reduction, encode an operation with functions in the reducer, reduce a term to normal form and choose a model that is enough for a language. The machines and definitions are written in the blocks above the list of tasks, and the check runs them on hidden inputs, some of them chosen at random, so a solution fitted to an example will not pass. One task goes beyond the course: you solve it from the Python help. The Turing machine, the proof and the reduction are required: without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: mixedTab(editors),
  tasks: [
    machineTask(ADD),
    machineTask(PARITY),
    quizTask('csintro.exam.part4.proof-a', 'proof', 20, { critical: true }),
    quizTask('csintro.exam.part4.proof-b', 'proof', 20, { critical: true }),
    quizTask('csintro.exam.part4.reduce-a', 'reduce', 15, { critical: true }),
    quizTask('csintro.exam.part4.reduce-b', 'reduce', 15, { critical: true }),
    defTask(TRIPLE),
    defTask(NAND),
    quizTask('csintro.exam.part4.nf-a', 'nf', 10),
    quizTask('csintro.exam.part4.nf-b', 'nf', 10),
    quizTask('csintro.exam.part4.model-a', 'model', 5),
    quizTask('csintro.exam.part4.model-b', 'model', 5),
    quizTask('csintro.exam.part4.partial', undefined, 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'csintro.part4.x-models',
      prompt: bi(
        'Машина Тьюринга работает с лентой и таблицей правил, а в лямбда-исчислении есть только функции. Объясните, почему эти две модели вычисляют одно и то же и что из этого следует для вопроса, есть ли у терма нормальная форма.',
        'A Turing machine works with a tape and a table of rules, while the lambda calculus has only functions. Explain why these two models compute the same things and what follows from this for the question whether a term has a normal form.'),
      keyPoints: [
        bi('Каждая модель может имитировать другую: машина Тьюринга может по шагам выполнять бета-редукцию терма, записанного на ленте, а ленту и таблицу машины можно закодировать термами.', 'Each model can imitate the other: a Turing machine can carry out the beta reduction of a term written on its tape step by step, and the tape and table of a machine can be encoded as terms.'),
        bi('Поэтому функции, которые вычисляет машина Тьюринга, и функции, которые задаются термами, совпадают, и на этом совпадении держится тезис Чёрча — Тьюринга.', 'So the functions a Turing machine computes and the functions terms define are the same; the Church–Turing thesis rests on this agreement.'),
        bi('В лямбда-исчислении остановке соответствует получение нормальной формы, а редукция терма вроде `(λx.x x) (λx.x x)` никогда не заканчивается.', 'In the lambda calculus halting corresponds to reaching a normal form, and the reduction of a term like `(λx.x x) (λx.x x)` never ends.'),
        bi('Если бы алгоритм решал, есть ли у терма нормальная форма, им можно было бы решить проблему остановки, закодировав машину термом; значит, такого алгоритма нет.', 'If an algorithm decided whether a term has a normal form, it could solve the halting problem by encoding a machine as a term; so there is no such algorithm.'),
      ],
    },
  ],
};
