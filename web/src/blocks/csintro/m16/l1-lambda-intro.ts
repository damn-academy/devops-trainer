// Lesson 16.1 «Функции без имён» (csintro.lambda-intro): Python's `lambda`
// as the way in, the syntax of the lambda calculus (variable, abstraction,
// application, the conventions on brackets) in the reducer's tree, free and
// bound variables, and the history: Church's logic of the early 1930s,
// shown inconsistent by Kleene and Rosser (1935), its pure part as a model
// of computation, Church's paper of April 1936 and Turing's thesis at
// Princeton under Church (1938).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, howto, mcq, options, quiz, text } from '../shared';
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
      'Слово `lambda` взято из математики. В 1930-х годах Алонзо Чёрч придумал систему, в которой всё — функции, и записывал функцию греческой буквой λ. Выражения этой системы называют **лямбда-термами**, или коротко термами, и их всего три вида. Переменная, например `x`, уже считается термом. Запись `λx.M` называется **лямбда-абстракцией** и означает функцию с параметром `x` и телом `M`, то же самое, что `lambda x: M` в Python. Запись `M N` называется **применением**: функцию `M` применяют к аргументу `N`, как при вызове `M(N)`.\n\nЧтобы не тонуть в скобках, договорились о двух правилах. Тело λ тянется вправо как можно дальше, поэтому `λx.f x` значит `λx.(f x)`. Применение группируется слева, поэтому `f x y` значит `(f x) y`: сначала `f` применяют к `x`, а потом результат применяют к `y`. У функции здесь всегда один параметр, и функция двух аргументов записывается как функция, которая возвращает функцию: `λx.λy.x`.',
      'The word `lambda` was taken from mathematics. In the 1930s Alonzo Church devised a system in which everything is a function, and he wrote a function with the Greek letter λ. The expressions of this system are called **lambda terms**, or just terms, and there are only three kinds of them. A variable, such as `x`, is a term. The notation `λx.M` is a **lambda abstraction**: a function with the parameter `x` and the body `M`, the same as `lambda x: M` in Python. The notation `M N` is an **application**: the function `M` is applied to the argument `N`, like the call `M(N)`.\n\nTo avoid drowning in brackets, two rules were agreed. The body of λ extends to the right as far as possible, so `λx.f x` means `λx.(f x)`. Application groups to the left, so `f x y` means `(f x) y`: first `f` is applied to `x`, then the result is applied to `y`. A function here always has one parameter, and a function of two arguments is written as a function that returns a function: `λx.λy.x`.',
      'explain'),
    howto('tree-howto',
      'Модель ниже — редуктор, с которым вы будете работать весь модуль. Сейчас смотрите только на дерево под строкой терма: узел λ показывает абстракцию и её параметр, узел применения показывает функцию слева и аргумент справа, а листья дерева соответствуют переменным. Введите в поле свой терм, например `λx.f x y` или `(λx.x) (λy.y y)`, нажмите «Ввести терм» и сравните дерево с правилами о скобках. Кнопки вычисления понадобятся в следующем уроке.',
      'The model below is the reducer you will work with throughout the module. For now look only at the tree under the line of the term: a λ node shows an abstraction and its parameter, an application node shows the function on the left and the argument on the right, and the leaves are variables. Type your own term into the field, for example `λx.f x y` or `(λx.x) (λy.y y)`, press “Enter the term” and compare the tree with the rules on brackets. The evaluation buttons will be needed in the next lesson.'),
    lam('tree', { title: bi('Дерево терма', 'The tree of a term'), term: 'λx.f x y' }),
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
        'В начале 1930-х годов Алонзо Чёрч, логик из Принстонского университета, строил основание математики, в котором главным понятием была функция, а не множество. Вместе со своими учениками Стивеном Клини и Джоном Баркли Россером он определял в этой системе числа и логические связки. В 1935 году Клини и Россер опубликовали в журнале Annals of Mathematics доказательство того, что исходная система Чёрча противоречива: в ней можно вывести всё что угодно. Позже Хаскелл Карри отточил это рассуждение до знаменитого парадокса Карри.\n\nОднако часть системы, в которой есть только функции, применение и подстановка, без логических утверждений, оказалась непротиворечивой и при этом выразительной. Эту часть и называют лямбда-исчислением. Чёрч и Клини показали, что функции, которые можно записать в лямбда-исчислении, совпадают с рекурсивными функциями Эрбрана и Гёделя, другим определением вычислимого, и Чёрч предложил считать вычислимым ровно то, что выражается в лямбда-исчислении. В статье «An Unsolvable Problem of Elementary Number Theory», вышедшей в American Journal of Mathematics в апреле 1936 года, он показал, что есть задача, которую этим способом не решить, а в короткой заметке того же года вывел отсюда ответ на вопрос Гильберта и Аккермана. Вы уже знаете из прошлых модулей, что Тьюринг получил тот же результат независимо и доказал, что два определения вычислимости равносильны. В сентябре 1936 года Тьюринг приехал в Принстон и в 1938 году защитил там диссертацию под руководством Чёрча.',
        'In the early 1930s Alonzo Church, a logician at Princeton University, was building a foundation of mathematics in which the main notion was the function rather than the set. Together with his students Stephen Kleene and John Barkley Rosser he defined numbers and logical connectives in this system. In 1935 Kleene and Rosser published in the Annals of Mathematics a proof that Church’s original system was inconsistent: anything at all could be derived in it. Later Haskell Curry polished this argument into the famous Curry’s paradox.\n\nHowever, the part of the system that has only functions, application and substitution, without logical statements, proved consistent and highly expressive. This part is what we call the lambda calculus. Church and Kleene showed that the functions that can be written in the lambda calculus coincide with the recursive functions of Herbrand and Gödel, another definition of the computable, and Church proposed to call computable exactly what can be expressed in the lambda calculus. In the paper “An Unsolvable Problem of Elementary Number Theory”, published in the American Journal of Mathematics in April 1936, he showed that there is a problem that cannot be solved this way, and in a short note of the same year he derived from it the answer to the question of Hilbert and Ackermann. You already know from the previous modules that Turing obtained the same result independently and proved that the two definitions of computability are equivalent. In September 1936 Turing arrived at Princeton, and in 1938 he defended his thesis there under Church’s supervision.')),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
