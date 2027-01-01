// Lesson 16.1 «Функции без имён» (csintro.lambda-intro): Python's `lambda`
// as the way in, the syntax of the lambda calculus (variable, abstraction,
// application, the conventions on brackets) in the reducer's tree, free and
// bound variables, and the history: Church's logic of the early 1930s,
// shown inconsistent by Kleene and Rosser (1935), its pure part as a model
// of computation, Church's paper of April 1936 and Turing's thesis at
// Princeton under Church (1938).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { lam } from '../m14/tm';
import { uses } from '../m14/uses';
import { PY_LAMBDA } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m16.q1-parse', bi('Как расставлены скобки в терме `λx.f x y`?', 'How are the brackets placed in the term `λx.f x y`?'),
    options(
      [bi('`λx.((f x) y)`', '`λx.((f x) y)`'), bi('Тело λ тянется вправо до конца, а применение группируется слева: сначала f применяется к x, затем результат к y.', 'The body of λ extends to the right as far as possible, and application groups to the left: first f is applied to x, then the result to y.')],
      [bi('`(λx.f) x y`', '`(λx.f) x y`'), bi('Тело λ не обрывается после f: оно продолжается до конца терма.', 'The body of λ does not stop after f: it continues to the end of the term.')],
      [bi('`λx.(f (x y))`', '`λx.(f (x y))`'), bi('Применение группируется слева, а не справа: `f x y` значит `(f x) y`.', 'Application groups to the left, not to the right: `f x y` means `(f x) y`.')],
    ), { concepts: ['csintro.lambda-term', 'csintro.application'] }),
  mcq('csintro.m16.q1-free', bi('Какие переменные свободны в терме `λx.x y (λy.y z)`?', 'Which variables are free in the term `λx.x y (λy.y z)`?'),
    options(
      [bi('y (первое вхождение) и z', 'y (its first occurrence) and z'), bi('Переменная x связана внешней λ, второе вхождение y связано внутренней λy, а первое вхождение y и переменная z не связаны никакой λ.', 'x is bound by the outer λ, the second y is bound by the inner λy, and the first y and z are bound by no λ.')],
      [bi('Только z', 'Only z'), bi('Первое вхождение y стоит вне λy и не связано ни одной λ.', 'The first y stands outside λy and is bound by nothing.')],
      [bi('x, y и z', 'x, y and z'), bi('Переменная x связана, потому что стоит в теле λx.', 'x is bound: it stands in the body of λx.')],
    ), { concepts: ['csintro.free-bound-variable'] }),
];

export const L1: Lesson = {
  id: 'csintro.lambda-intro',
  block: 'csintro',
  title: bi('Функции без имён', 'Functions without names'),
  summary: bi(
    'В Python есть слово `lambda`, которое создаёт функцию без имени. Оно пришло из лямбда-исчисления, системы Алонзо Чёрча, в которой нет ни ленты, ни памяти, ни присваивания, а есть только функции, применённые к функциям. Урок показывает, как записываются выражения этой системы, как читать их дерево и какие переменные в них свободны, а также рассказывает, откуда система взялась.',
    'Python has the word `lambda`, which makes a function without a name. It came from the lambda calculus, Alonzo Church’s system that has no tape, no memory and no assignment, only functions applied to functions. The lesson shows how the expressions of this system are written, how to read their tree and which variables in them are free, and tells where the system came from.'),
  introduces: ['csintro.lambda-term', 'csintro.abstraction-lambda', 'csintro.application', 'csintro.free-bound-variable'],
  uses: uses('function', 'higher-order-function', 'return-value', 'church-turing-thesis', 'turing-machine', 'decision-problem', 'undecidable'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.sepLambda, R.church1936a, R.kleeneRosser, R.sepTuring, R.pyLambda], en: [R.sepLambda, R.church1936a, R.kleeneRosser, R.sepTuring, R.pyLambda] },
  sections: [
    text('hook',
      'В модуле 6 вы передавали функции другим функциям, например ключ сортировки. Иногда такую функцию незачем называть: она нужна один раз. Для этого в Python есть выражение `lambda`. Запустите программу и посмотрите, на что способна функция без имени.',
      'In module 6 you passed functions to other functions, for example a sort key. Sometimes there is no point in naming such a function: it is needed only once. For this Python has the expression `lambda`. Run the program and see what a function without a name can do.',
      'hook'),
    code('py-lambda', PY_LAMBDA),
    text('terms',
      'Слово `lambda` взято из математики. В 1930-х годах Алонзо Чёрч придумал систему, в которой всё состоит из функций, и записывал функцию греческой буквой λ. Выражения этой системы называют **лямбда-термами**, или коротко термами, и каждый из трёх видов термов похож на знакомую запись Python. Простое имя, например `x`, уже считается термом. Запись `λx.M` читается как «функция с параметром x, которая возвращает M» и значит то же, что `lambda x: M` в Python; такую запись называют **лямбда-абстракцией**. Запись `f x` значит то же, что вызов `f(x)`: функцию `f` применяют к аргументу `x`, и такую запись называют **применением**.',
      'The word `lambda` comes from mathematics. In the 1930s Alonzo Church devised a system in which everything is made of functions, and he wrote a function with the Greek letter λ. The expressions of this system are called **lambda terms**, or terms for short, and each of the three kinds of terms resembles a familiar piece of Python. A plain name such as `x` is already a term. The notation `λx.M` reads as “the function with parameter x that returns M” and means the same as `lambda x: M` in Python; it is called a **lambda abstraction**. The notation `f x` means the same as the call `f(x)`: the function `f` is applied to the argument `x`, and this is called an **application**.',
      'explain'),
    text('tree-intro',
      'Скобок в термах обычно не пишут, и понять, как читается терм, помогает его дерево. В модели ниже впишите в поле терм `f x y` и нажмите «Ввести терм». Дерево покажет, что сначала `f` применяется к `x`, а потом результат применяется к `y`, то есть в Python это был бы вызов `f(x)(y)`. Потом впишите `λx.f x y`: всё, что стоит после точки, становится телом функции.',
      'Terms are usually written without brackets, and the tree of a term helps to see how it reads. In the model below, type the term `f x y` into the field and press «Enter the term». The tree shows that `f` is applied to `x` first and the result is then applied to `y`, so in Python this would be the call `f(x)(y)`. Then type `λx.f x y`: everything after the dot becomes the body of the function.',
      'look'),
    lam('tree', { title: bi('Дерево терма', 'The tree of a term'), term: 'f x y', view: 'tree' }),
    text('free',
      'Переменная в терме бывает связанной и свободной. Вхождение `x` **связано**, если оно стоит в теле какой-нибудь `λx`: тогда это параметр той функции. Если ни одна λ над ним не вводит `x`, вхождение **свободно**, как имя, которое функция берёт снаружи. В терме `λx.x y` переменная `x` связана, а `y` свободна. Одна и та же буква может встречаться в обеих ролях: в терме `y (λy.y)` первое `y` свободно, а второе связано. Различие понадобится в следующем уроке, когда мы начнём подставлять аргументы вместо параметров.',
      'A variable in a term is either bound or free. An occurrence of `x` is **bound** if it stands in the body of some `λx`: then it is the parameter of that function. If no λ above it introduces `x`, the occurrence is **free**, like a name the function takes from outside. In the term `λx.x y` the variable `x` is bound and `y` is free. The same letter can occur both ways: in the term `y (λy.y)` the first `y` is free and the second is bound. The distinction will be needed in the next lesson, when we start substituting arguments for parameters.',
      'explain'),
    ...history('history',
      bi('Откуда взялось лямбда-исчисление', 'Where the lambda calculus came from'),
      bi(
        'Чёрч в Принстоне строил на функциях основание логики, и эта логика оказалась противоречивой: в 1935 году это доказали его ученики Клини и Россер. Уцелевшая «чистая» часть, лямбда-исчисление, стала точной моделью вычисления, и в апреле 1936 года Чёрч с её помощью показал, что задача разрешения неразрешима.',
        'Church at Princeton was building a foundation of logic on functions, and this logic proved inconsistent: his students Kleene and Rosser proved it in 1935. The surviving “pure” part, the lambda calculus, became an exact model of computation, and in April 1936 Church used it to show that the Entscheidungsproblem is undecidable.'),
      bi(
        'Чёрч строил основание математики, в котором главным понятием была функция, а не множество. В 1935 году его ученики Стивен Клини и Джон Баркли Россер доказали, что эта система противоречива: в ней можно вывести что угодно. Часть системы, в которой есть только функции, применение и подстановка, оказалась непротиворечивой, и её назвали лямбда-исчислением. Чёрч предложил считать вычислимым то, что выражается в лямбда-исчислении, и в 1936 году показал с его помощью, что задача разрешения неразрешима. Тьюринг получил тот же результат независимо, а потом доказал, что машины Тьюринга и лямбда-исчисление вычисляют одно и то же.',
        'Church was building a foundation of mathematics in which the main notion was the function rather than the set. In 1935 his students Stephen Kleene and John Barkley Rosser proved that this system was inconsistent: anything at all could be derived in it. The part of the system that has only functions, application and substitution proved consistent, and it was named the lambda calculus. Church proposed to call computable what can be expressed in the lambda calculus, and in 1936 he used it to show that the Entscheidungsproblem is undecidable. Turing reached the same result independently and then proved that Turing machines and the lambda calculus compute the same things.')),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
