// Lesson 16.4 «Рекурсия без имён» (csintro.fixed-point): why a definition
// may not mention its own name, the Y combinator (Curry's paradoxical
// combinator, SEP) unfolded step by step on `Y g`, the factorial of 3
// through Y (694 beta steps in normal order, checked in
// tests/csintro-m16-lambda.test.ts), Z for applicative order, McCarthy's
// Lisp (CACM 3(4), 1960) and, for the curious, closures in Python.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, more, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { lam, lamTask } from '../m14/tm';
import { uses } from '../m14/uses';
import { FACT } from './defs';
import { CLOSURE } from './tasks';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m16.q4-y', bi('Какое равенство описывает работу комбинатора Y?', 'Which equation describes the work of the combinator Y?'),
    options(
      [bi('`Y F = F (Y F)`', '`Y F = F (Y F)`'), bi('Y передаёт функции F её же «развёрнутую» копию, и F может вызвать её, когда нужно продолжить рекурсию.', 'Y passes the function F an “unfolded” copy of itself, and F can call it when the recursion has to go on.')],
      [bi('`Y F = F`', '`Y F = F`'), bi('При таком равенстве Y ничего бы не делал, а его задача — дать функции F её саму.', 'With such an equation Y would do nothing, while its job is to give F itself.')],
      [bi('`Y F = Y`', '`Y F = Y`'), bi('Результат зависит от F: это сама функция F, получившая доступ к собственной копии.', 'The result depends on F: it is F that has got access to its own copy.')],
    ), { concepts: ['csintro.fixed-point-combinator'] }),
  mcq('csintro.m16.q4-z', bi('Почему в Python факториал строят через Z, а не через Y?', 'Why is the factorial in Python built with Z rather than Y?'),
    options(
      [bi('Python вычисляет аргументы до вызова, и Y разворачивался бы бесконечно', 'Python computes the arguments before a call, and Y would unfold forever'), bi('Так работает аппликативный порядок вычисления, а Z прячет самоприменение `x x` за λv и откладывает его, пока функцию не вызовут.', 'This is applicative order, and Z hides the self-application `x x` behind λv and delays it until the function is called.')],
      [bi('В Python нет функций высшего порядка', 'Python has no higher-order functions'), bi('Функции высшего порядка в Python есть, и сам Z записан с их помощью.', 'Python has them, and Z itself is written with higher-order functions.')],
      [bi('Z работает быстрее', 'Z is faster'), bi('Дело не в скорости: с Y программа на Python никогда не дойдёт до ответа.', 'Speed is not the point: with Y a Python program never reaches the answer at all.')],
    ), { concepts: ['csintro.fixed-point-combinator', 'csintro.evaluation-order'] }),
];

export const L4: Lesson = {
  id: 'csintro.fixed-point',
  block: 'csintro',
  title: bi('Рекурсия без имён', 'Recursion without names'),
  summary: bi(
    'Как написать факториал, если функция не может сослаться на своё имя? Урок показывает комбинатор Y, который даёт функции её собственную копию, в редукторе развернёт его на несколько шагов и вычислит факториал трёх на числах Чёрча, а затем объяснит, почему в Python нужен вариант Z и как идеи лямбда-исчисления попали в Лисп и современные языки.',
    'How do you write a factorial if a function cannot refer to its own name? The lesson shows the combinator Y, which gives a function its own copy, unfolds it in the reducer for a few steps and computes the factorial of three on Church numerals, then explains why Python needs the variant Z and how the ideas of the lambda calculus reached Lisp and modern languages.'),
  introduces: ['csintro.fixed-point-combinator', 'csintro.closure'],
  uses: uses('lambda-term', 'beta-reduction', 'normal-form', 'evaluation-order', 'church-numeral', 'church-boolean', 'currying', 'recursion', 'function', 'higher-order-function'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.sepLambda, R.mccarthy1960, R.pyLambda], en: [R.sepLambda, R.mccarthy1960, R.pyLambda] },
  sections: [
    text('hook',
      'В модуле 7 факториал записывался рекурсией: функция `factorial` вызывала `factorial`. В лямбда-исчислении так нельзя, потому что у функций нет имён. Определения вроде `FACT = …` в редукторе — только сокращения для записи, и если `FACT` упомянуть внутри его же определения, развернуть его будет невозможно: каждый раз на месте имени появлялось бы то же имя. Редуктор такое определение отвергает. Нужен способ дать функции саму себя, не называя её.',
      'In module 7 the factorial was written with recursion: the function `factorial` called `factorial`. In the lambda calculus this is impossible, because functions have no names. Definitions like `FACT = …` in the reducer are only abbreviations, and if `FACT` were mentioned inside its own definition, it could never be unfolded: each time the same name would appear in place of the name. The reducer rejects such a definition. We need a way to give a function itself without naming it.',
      'hook'),
    text('y',
      'Идея состоит в том, чтобы написать функцию, которая получает «себя» первым параметром: `F = λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n)))`. Здесь `f` обозначает функцию, которую нужно вызвать для n − 1. Остаётся передать F такую функцию, которая ведёт себя как F, получившая саму себя. Эту работу выполняет **комбинатор неподвижной точки** Y = `λf.(λx.f (x x)) (λx.f (x x))`, который называют парадоксальным комбинатором Карри. Для любой F терм `Y F` сводится к `F (…)`, где на месте многоточия стоит терм, снова равный `Y F`: Y F = F (Y F). Узнаёте самоприменение `x x`? Здесь работает тот же приём, что у Ω и у программы `trouble` из модуля 15, только теперь он приносит пользу.',
      'The idea is to write a function that gets “itself” as its first parameter: `F = λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n)))`. Here `f` is what has to be called for n − 1. It remains to pass F a function that behaves like F having received itself. This is done by the **fixed-point combinator** Y = `λf.(λx.f (x x)) (λx.f (x x))`, known as Curry’s paradoxical combinator. For any F the term `Y F` reduces to `F (…)`, where the dots stand for a term again equal to `Y F`: Y F = F (Y F). Do you recognise the self-application `x x`? It is the same trick as in Ω and in the program `trouble` of module 15, only put to work.',
      'explain'),
    howto('unfold-howto',
      'В редукторе уже введён терм `Y g`, где g — свободная переменная, которая может обозначать любую функцию. Нажимайте кнопку «Шаг». Первое нажатие развернёт определение Y, второе применит его к g, а дальше каждый шаг добавляет слева ещё одно применение g: `g (g (g …))`. Нормальной формы у этого терма нет, поэтому кнопку «До нормальной формы» здесь не нажимайте: редуктор остановится только на пределе в 10 000 шагов.',
      'The reducer holds the term `Y g`, where g is a free variable, that is, any function. Press “Step”. The first press unfolds the definition of Y, the second applies it to g, and from then on each step adds one more application of g on the left: `g (g (g …))`. This term has no normal form, so do not press “To normal form” here: the reducer would stop only at its limit of 10,000 steps.'),
    lam('unfold', { title: bi('Развёртка Y g', 'Unfolding Y g'), term: 'Y g', strategy: 'normal' }),
    text('fact-intro',
      'С функцией g рекурсия бесконечна, потому что g никогда не перестаёт вызывать свою копию. В факториале остановку обеспечивает IF: при n = 0 ветвь с вызовом `f` отбрасывается, и копий больше не нужно. Допишите определение FACT в редукторе. Вычисление `FACT 3` в нормальном порядке занимает 694 шага бета-редукции, поэтому смотрите на счётчик, а не на каждый шаг.',
      'With the function g the recursion is endless, because g never stops calling its copy. In the factorial, IF makes it stop: when n = 0, the branch with the call of `f` is thrown away, and no more copies are needed. Complete the definition of FACT in the reducer. Computing `FACT 3` in normal order takes 694 steps of beta reduction, so watch the counter rather than every step.',
      'practice'),
    lamTask('fact', FACT, {
      title: bi('Задача: факториал через Y', 'Task: the factorial through Y'),
      prompt: bi('Допишите FACT так, чтобы `FACT n` давало n! для n от 0 до 3. FACT не может упоминать себя: рекурсию даёт Y, а «себя» функция получает параметром f.', 'Complete FACT so that `FACT n` gives n! for n from 0 to 3. FACT may not mention itself: Y provides the recursion, and the function gets “itself” as the parameter f.'),
      term: 'FACT 3',
    }),
    text('z',
      'В аппликативном порядке Y не работает: прежде чем применить F, он пытается вычислить аргумент `Y F`, а этот аргумент снова сводится к `F (Y F)`, и так без конца. Python вычисляет аргументы до вызова, поэтому для него берут вариант Z = `λf.(λx.f (λv.x x v)) (λx.f (λv.x x v))`. Обёртка `λv.… v` откладывает самоприменение `x x`, пока функцию не вызовут с настоящим аргументом. В лабораторной вы построите через Z факториал на Python.',
      'In applicative order Y does not work: before applying F it tries to compute the argument `Y F`, which is again `F (Y F)`, and so on without end. Python computes arguments before a call, so it uses the variant Z = `λf.(λx.f (λv.x x v)) (λx.f (λv.x x v))`. The wrapper `λv.… v` delays the self-application `x x` until the function is called with a real argument. In the lab you will build a factorial in Python with Z.',
      'explain'),
    text('legacy',
      'Лямбда-исчисление не осталось упражнением для логиков. В 1960 году Джон Маккарти описал в журнале Communications of the ACM язык Лисп в статье «Recursive Functions of Symbolic Expressions and Their Computation by Machine» и взял для записи функций λ-нотацию Чёрча. От Лиспа идут функциональные языки, а функции без имени, функции высшего порядка и каррирование есть теперь в большинстве распространённых языков, например `lambda` в Python и стрелочные функции в JavaScript. Подробно о них пойдёт речь в следующих курсах школы.',
      'The lambda calculus did not remain an exercise for logicians. In 1960 John McCarthy described the language Lisp in Communications of the ACM in the paper “Recursive Functions of Symbolic Expressions and Their Computation by Machine” and took Church’s λ-notation for writing functions. Functional languages descend from Lisp, and functions without names, higher-order functions and currying now exist in most widely used languages, for example `lambda` in Python and arrow functions in JavaScript. They are covered in detail in later courses of the school.',
      'explain'),
    ...more(
      text('closure',
        'У функций Python есть свойство, которого нет в чистом лямбда-исчислении, где вместо переменной подставляют значение. Функция, созданная внутри другой функции, запоминает значения переменных того места, где её создали, даже когда внешняя функция уже закончилась. Функцию вместе с запомненными значениями называют **замыканием**. Запустите пример.',
        'Python functions have a property that the pure lambda calculus lacks, since there a value is substituted for a variable. A function made inside another function remembers the values of the variables of the place where it was made, even when the outer function has already finished. A function together with the remembered values is called a **closure**. Run the example.'),
      code('closure-play', CLOSURE),
    ),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
