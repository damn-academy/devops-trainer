// The exam of module 16 (csintro.exam.m16): reduce a term to normal form
// (critical, 30), encode a new operation on Church numerals or Booleans in
// the reducer (critical, 30; judged by `lambda.passed` in the mixed exam
// widget), predict the output of Python lambdas (20), recursion through a
// fixed-point combinator (10) and functools.reduce from the offline page
// (beyond, 10), plus the "explain" question on Church numerals.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTask, mcq, options, predict } from '../shared';
import { codeEditor, mixedTab } from '../m14/exam-widget';
import { engineExamTask, lamProps } from '../m14/tm';
import { EX_DOUBLE, EX_EVEN, type LambdaTaskSet } from './defs';
import { EX_REDUCE } from './tasks';

interface LamExam { set: LambdaTaskSet; title: ReturnType<typeof bi>; prompt: ReturnType<typeof bi>; term: string }

const DOUBLE: LamExam = {
  set: EX_DOUBLE,
  title: bi('Удвоение числа', 'Doubling a number'),
  prompt: bi('Определите в редукторе DOUBLE так, чтобы `DOUBLE n` давало 2 × n для чисел Чёрча. Из библиотеки доступны только SUCC и PLUS.', 'Define DOUBLE in the reducer so that `DOUBLE n` gives 2 × n for Church numerals. Only SUCC and PLUS are available from the library.'),
  term: 'DOUBLE 3',
};
const EVEN: LamExam = {
  set: EX_EVEN,
  title: bi('Чётность числа', 'Whether a number is even'),
  prompt: bi('Определите в редукторе ISEVEN так, чтобы `ISEVEN n` давало TRUE для чётных чисел Чёрча и FALSE для нечётных. Из библиотеки доступны только TRUE, FALSE и NOT.', 'Define ISEVEN in the reducer so that `ISEVEN n` gives TRUE for even Church numerals and FALSE for odd ones. Only TRUE, FALSE and NOT are available from the library.'),
  term: 'ISEVEN 3',
};

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m16.e-nf-a', bi('Какова нормальная форма терма `(λx.λy.x y) (λz.z) w`?', 'What is the normal form of the term `(λx.λy.x y) (λz.z) w`?'),
    options(
      [bi('`w`', '`w`'), bi('Редукция проходит через `(λy.(λz.z) y) w` и `(λz.z) w` и заканчивается термом `w`.', 'The reduction goes through `(λy.(λz.z) y) w` and `(λz.z) w` and ends with `w`.')],
      [bi('`λz.z`', '`λz.z`'), bi('Тождественная функция применяется к w и возвращает w.', 'The identity function is applied to w and returns w.')],
      [bi('`(λz.z) w`', '`(λz.z) w`'), bi('В терме `(λz.z) w` ещё есть редекс, и он сокращается до w.', 'There is still a redex here: `(λz.z) w` reduces to w.')],
    ), { concepts: ['csintro.beta-reduction', 'csintro.normal-form'] }),
  mcq('csintro.exam.m16.e-nf-b', bi('Какова нормальная форма терма `(λf.λx.f (f x)) (λy.y y) a`?', 'What is the normal form of the term `(λf.λx.f (f x)) (λy.y y) a`?'),
    options(
      [bi('`a a (a a)`', '`a a (a a)`'), bi('Получается `(λy.y y) ((λy.y y) a)`: функция λy.y y удваивает свой аргумент, а сам аргумент `(λy.y y) a` сводится к `a a`, поэтому в итоге выходит `(a a) (a a)`.', 'You get `(λy.y y) ((λy.y y) a)`: the function λy.y y doubles its argument, and the argument `(λy.y y) a` itself reduces to `a a`, so the result is `(a a) (a a)`.')],
      [bi('`a a`', '`a a`'), bi('Функция λy.y y применяется дважды, а не один раз.', 'The function λy.y y is applied twice, not once.')],
      [bi('Нормальной формы нет', 'There is no normal form'), bi('Самоприменение здесь касается переменной a, а не λ-терма, и вычисление заканчивается.', 'The self-application here concerns the variable a, not a λ-term, and the computation ends.')],
    ), { concepts: ['csintro.beta-reduction', 'csintro.normal-form'] }),
  predict('csintro.exam.m16.e-py-a', bi('Что напечатает программа?', 'What will the program print?'),
    'compose = lambda f: lambda g: lambda x: f(g(x))\nprint(compose(lambda x: x + 1)(lambda x: x * 2)(5))\n',
    { options: options(
      ['11', bi('`compose(f)(g)(x)` вычисляет f(g(x)): сначала 5 × 2 = 10, затем 10 + 1.', '`compose(f)(g)(x)` computes f(g(x)): first 5 × 2 = 10, then 10 + 1.')],
      ['12', bi('Число 12 получилось бы при вычислении g(f(x)), а `compose` применяет f последней.', '12 would come from g(f(x)), but `compose` applies f last.')],
      [bi('Ошибка: у `compose` три параметра', 'An error: `compose` has three parameters'), bi('Функция каррирована: каждый вызов принимает один аргумент.', 'The function is curried: each call takes one argument.')],
    ), concepts: ['csintro.currying'] }),
  predict('csintro.exam.m16.e-py-b', bi('Что напечатает программа?', 'What will the program print?'),
    'two = lambda f: lambda x: f(f(x))\nprint(two(two)(lambda k: k + 1)(0))\n',
    { options: options(
      ['4', bi('`two(two)` применяет «применить дважды» дважды, то есть применяет функцию четыре раза.', '`two(two)` applies “apply twice” twice, that is, applies the function four times.')],
      ['2', bi('Внешнее `two` дважды применяет не прибавление единицы, а саму функцию `two`, поэтому повторений становится больше.', 'The outer `two` applies `two` rather than the function itself, so there are more repetitions.')],
      ['3', bi('Тройка получилась бы при сложении 2 + 1, а здесь одно число применяют к другому, и получается степень.', '3 would come from the addition 2 + 1, but here one numeral is applied to another, which gives a power.')],
    ), concepts: ['csintro.church-numeral'] }),
  mcq('csintro.exam.m16.e-fix-a', bi('Программа на Python строит факториал через Y = `lambda f: (lambda x: f(x(x)))(lambda x: f(x(x)))`. Что произойдёт при вызове `Y(step)`?', 'A Python program builds a factorial through Y = `lambda f: (lambda x: f(x(x)))(lambda x: f(x(x)))`. What happens on the call `Y(step)`?'),
    options(
      [bi('Бесконечная рекурсия и ошибка RecursionError ещё до вычисления факториала', 'Endless recursion and a RecursionError before any factorial is computed'), bi('Python вычисляет аргумент `x(x)` до вызова f, а это вычисление снова вызывает `x(x)`. Поэтому нужен комбинатор Z, который откладывает самоприменение.', 'Python computes the argument `x(x)` before calling f, and it calls `x(x)` again; Z is needed, which delays this computation.')],
      [bi('Получится работающая функция факториала', 'A working factorial function comes out'), bi('Так было бы в нормальном порядке, а Python вычисляет аргументы заранее.', 'That would happen in normal order, but Python computes arguments in advance.')],
      [bi('Синтаксическая ошибка', 'A syntax error'), bi('Запись синтаксически верна, а ошибка возникает из-за порядка вычисления.', 'The code is syntactically correct; the trouble is the evaluation order.')],
    ), { concepts: ['csintro.fixed-point-combinator', 'csintro.evaluation-order'] }),
  mcq('csintro.exam.m16.e-fix-b', bi('Что делает комбинатор неподвижной точки с функцией F?', 'What does a fixed-point combinator do with a function F?'),
    options(
      [bi('Возвращает терм, который равен F, применённой к нему самому: Y F = F (Y F)', 'It returns a term equal to F applied to that term itself: Y F = F (Y F)'), bi('Благодаря этому функция F получает свою «рекурсивную» копию параметром.', 'So F gets its “recursive” copy as a parameter.')],
      [bi('Вычисляет F до нормальной формы', 'It computes F to normal form'), bi('Нормальную форму ищет редукция, а Y даёт F доступ к самой себе.', 'Reduction looks for the normal form, while Y gives F access to itself.')],
      [bi('Даёт F имя, по которому её можно вызвать', 'It gives F a name to call it by'), bi('Имён в лямбда-исчислении нет, и Y обходится без них.', 'There are no names in the lambda calculus; Y does without them.')],
    ), { concepts: ['csintro.fixed-point-combinator'] }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });
const lamTaskOf = (x: LamExam): ExamTask => engineExamTask('lambda', x.set.task.id, x.title, { weight: 30, critical: true, pool: 'encode', prompt: x.prompt, concepts: ['csintro.church-numeral', 'csintro.church-boolean'] });

export const EXAM_TASKS = [EX_REDUCE];

export const EXAM_M16: Exam = {
  id: 'csintro.exam.m16',
  block: 'csintro',
  title: bi('Экзамен модуля 16', 'Module 16 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы свести терм к нормальной форме, закодировать новую операцию функциями, предсказать поведение функций без имени в Python и построить рекурсию через комбинатор неподвижной точки. Определения пишутся в редукторе над списком заданий, и проверка вычисляет их на нескольких числах. Одно задание выходит за пределы курса: его нужно решить по справке Python. Сведение терма и кодирование операции обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can reduce a term to normal form, encode a new operation with functions, predict the behaviour of functions without names in Python and build recursion through a fixed-point combinator. Definitions are written in the reducer above the list of tasks, and the check computes them on several numbers. One task goes beyond the course: you solve it from the Python help. Reducing a term and encoding an operation are required: without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: mixedTab({
    ...Object.fromEntries([DOUBLE, EVEN].map((x) => [x.set.task.id, { widget: 'lambda' as const, props: lamProps(x.set.task.id, x.set, x) }])),
    ...Object.fromEntries(EXAM_TASKS.map((t) => [t.id, codeEditor(t)])),
  }),
  tasks: [
    quizTask('csintro.exam.m16.e-nf-a', 'nf', 30, true),
    quizTask('csintro.exam.m16.e-nf-b', 'nf', 30, true),
    lamTaskOf(DOUBLE),
    lamTaskOf(EVEN),
    quizTask('csintro.exam.m16.e-py-a', 'py', 20),
    quizTask('csintro.exam.m16.e-py-b', 'py', 20),
    quizTask('csintro.exam.m16.e-fix-a', 'fix', 10),
    quizTask('csintro.exam.m16.e-fix-b', 'fix', 10),
    examTask(EX_REDUCE, { weight: 10, beyond: true, prompt: EX_REDUCE.prompt, concepts: ['csintro.higher-order-function'] }),
  ],
  explain: [
    {
      id: 'csintro.m16.x-numerals',
      prompt: bi('Объясните, как в лямбда-исчислении, где есть только функции, записываются натуральные числа и как устроено сложение.', 'Explain how natural numbers are written in the lambda calculus, where there are only functions, and how addition works.'),
      keyPoints: [
        bi('Число n записывается функцией, которая получает f и x и применяет f к x n раз: 0 = λf.λx.x, 2 = λf.λx.f (f x).', 'The number n is written as a function that takes f and x and applies f to x n times: 0 = λf.λx.x, 2 = λf.λx.f (f x).'),
        bi('Число определяется не тем, из чего оно сделано, а тем, что оно делает: повторяет действие n раз.', 'A number is defined not by what it is made of but by what it does: it repeats an action n times.'),
        bi('Сложение m + n применяет f сначала n раз, а затем ещё m раз: PLUS = λm.λn.λf.λx.m f (n f x).', 'Addition m + n applies f first n times and then m more times: PLUS = λm.λn.λf.λx.m f (n f x).'),
        bi('Результат вычисляется бета-редукцией до нормальной формы, в которой f применено m + n раз.', 'The result is computed by beta reduction to the normal form, in which f is applied m + n times.'),
      ],
    },
  ],
};
