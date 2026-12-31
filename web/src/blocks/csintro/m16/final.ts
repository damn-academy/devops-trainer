// The final lesson of module 16 (csintro.m16.final): a quiz of five items
// on the whole module (a predicted Python output among them), and the
// placement items of the module, whose key item is a lambda definition
// (IMPLIES) solved in the reducer.

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeWidget, predict, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { lamProps } from '../m14/tm';
import { uses } from '../m14/uses';
import { PL_IMPLIES } from './defs';

export const CURRY_PROGRAM = 'add = lambda a: lambda b: a + b\ninc = add(1)\nprint(inc(41), add(2)(3))\n';

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m16.qf-curry', bi('Что напечатает программа?', 'What will the program print?'), CURRY_PROGRAM, {
    options: options(
      ['42 5', bi('`add(1)` возвращает функцию, которая прибавляет единицу, а `add(2)(3)` применяет каррированную функцию к двум аргументам по очереди.', '`add(1)` returns a function that adds one, and `add(2)(3)` applies the curried function to two arguments in turn.')],
      ['42 2', bi('`add(2)(3)` применяет к 3 функцию, полученную из `add(2)`, и получается 5.', '`add(2)(3)` applies the function obtained from `add(2)` to 3, which gives 5.')],
      [bi('Ошибка: функции `add` нужны два аргумента', 'An error: the function `add` needs two arguments'), bi('У функции `add` один параметр `a`, и она возвращает функцию от `b`.', 'The function `add` has one parameter `a`, and it returns a function of `b`.')],
    ), concepts: ['csintro.currying'] }),
  mcq('csintro.m16.qf-nf', bi('Какова нормальная форма терма `(λx.λy.y x) a (λz.z)`?', 'What is the normal form of the term `(λx.λy.y x) a (λz.z)`?'),
    options(
      [bi('`a`', '`a`'), bi('Первый шаг даёт `(λy.y a) (λz.z)`, второй шаг даёт `(λz.z) a`, а третий даёт `a`.', 'The first step gives `(λy.y a) (λz.z)`, the second gives `(λz.z) a`, and the third gives `a`.')],
      [bi('`λz.z`', '`λz.z`'), bi('Функция λz.z применяется к a и возвращает a.', 'The function λz.z is applied to a and returns a.')],
      [bi('`a (λz.z)`', '`a (λz.z)`'), bi('Тело `y x` применяет второй аргумент к первому, а не наоборот.', 'The body `y x` applies the second argument to the first, not the other way round.')],
    ), { concepts: ['csintro.beta-reduction', 'csintro.normal-form'] }),
  mcq('csintro.m16.qf-num', bi('Чему равно `2 SUCC 3` для чисел Чёрча?', 'What is `2 SUCC 3` for Church numerals?'),
    options(
      [bi('5', '5'), bi('Число 2 применяет SUCC к 3 два раза.', 'The numeral 2 applies SUCC to 3 twice.')],
      [bi('6', '6'), bi('Шесть получилось бы при умножении, а здесь SUCC прибавляет по единице.', 'Six would come from multiplication, while here SUCC adds one each time.')],
      [bi('8', '8'), bi('Восемь получилось бы при возведении 2 в куб, а число 2 лишь дважды применяет функцию.', 'Eight would be 2 cubed, while the numeral 2 only applies a function twice.')],
    ), { concepts: ['csintro.church-numeral'] }),
  mcq('csintro.m16.qf-order', bi('Какой порядок вычисления гарантированно находит нормальную форму, если она есть?', 'Which evaluation order is guaranteed to find the normal form if there is one?'),
    options(
      [bi('Нормальный: самый левый внешний редекс первым', 'Normal: the leftmost outermost redex first'), bi('Нормальный порядок не вычисляет аргументы, которые функция отбросит, и поэтому не застревает в них.', 'It does not compute the arguments that a function throws away, and so it does not get stuck in them.')],
      [bi('Аппликативный: сначала аргументы', 'Applicative: arguments first'), bi('На терме `K I Ω` аппликативный порядок бесконечно вычисляет Ω, хотя нормальная форма I существует.', 'On `K I Ω` it computes Ω forever, although the normal form I exists.')],
      [bi('Любой: результат не зависит от порядка', 'Any: the result does not depend on the order'), bi('Нормальная форма, если её удалось получить, всегда одна и та же, но получить её удаётся не при любом порядке.', 'The normal form, once reached, is the same, but not every order reaches it.')],
    ), { concepts: ['csintro.evaluation-order', 'csintro.normal-form'] }),
  mcq('csintro.m16.qf-y', bi('Определение `FACT = λn.IF (ISZERO n) 1 (MULT n (FACT (PRED n)))` редуктор отвергает. Как получить факториал?', 'The reducer rejects the definition `FACT = λn.IF (ISZERO n) 1 (MULT n (FACT (PRED n)))`. How do you get a factorial?'),
    options(
      [bi('Передать «себя» параметром и применить Y: `FACT = Y (λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n))))`', 'Pass “itself” as a parameter and apply Y: `FACT = Y (λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n))))`'), bi('Y даёт функции её копию, и имя для рекурсии не нужно.', 'Y gives the function its copy, and no name is needed for recursion.')],
      [bi('Переименовать FACT в другое имя', 'Rename FACT to another name'), bi('Определение по-прежнему ссылалось бы само на себя.', 'The definition would still refer to itself.')],
      [bi('Никак: рекурсия в лямбда-исчислении невозможна', 'There is no way: recursion is impossible in the lambda calculus'), bi('Рекурсия в лямбда-исчислении возможна: её даёт комбинатор неподвижной точки.', 'Recursion is possible in the lambda calculus: a fixed-point combinator provides it.')],
    ), { concepts: ['csintro.fixed-point-combinator'] }),
];

const IMPLIES_PROMPT = bi('Определите IMPLIES: `IMPLIES p q` даёт FALSE, только если p истинно, а q ложно, и TRUE в остальных случаях. Из библиотеки доступны TRUE, FALSE, NOT и IF.', 'Define IMPLIES: `IMPLIES p q` gives FALSE only if p is true and q is false, and TRUE otherwise. TRUE, FALSE, NOT and IF are available from the library.');

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[1], id: 'csintro.m16.pl-nf-q' },
  { ...FINAL_QUIZ[0], id: 'csintro.m16.pl-curry-q' },
];

export const M16_PLACEMENT: PlacementTask[] = [
  placeWidget('csintro.m16.pl-implies', 'lambda', lamProps(PL_IMPLIES.task.id, PL_IMPLIES, { title: bi('Импликация', 'Implication'), prompt: IMPLIES_PROMPT, term: 'IMPLIES TRUE FALSE' }), IMPLIES_PROMPT, { level: 'intermediate', key: true, concepts: ['csintro.church-boolean', 'csintro.lambda-term'] }),
  { id: 'csintro.m16.pl-nf', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.beta-reduction'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m16.pl-curry', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.currying'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m16.final',
  block: 'csintro',
  title: bi('Итог модуля 16', 'Module 16 summary'),
  summary: bi('В квизе по всему модулю вы предскажете вывод программы с каррированной функцией, сведёте терм к нормальной форме, вычислите выражение на числах Чёрча, выберете порядок вычисления и построите рекурсию без имени.', 'In the quiz on the whole module you will predict the output of a program with a curried function, reduce a term to normal form, compute an expression on Church numerals, choose an evaluation order and build recursion without a name.'),
  introduces: [],
  uses: uses('lambda-term', 'beta-reduction', 'normal-form', 'evaluation-order', 'church-numeral', 'church-boolean', 'currying', 'fixed-point-combinator'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.sepLambda], en: [R.sepLambda] },
  sections: [
    text('recap',
      'В этом модуле вы увидели вычисление, в котором есть только функции и подстановка. Из функций выросли логические значения, числа, арифметика и рекурсия, а значит, лямбда-исчисление вычисляет всё то же, что машина Тьюринга, как и утверждали Чёрч и Тьюринг в 1936 году. Пять вопросов ниже проверяют весь модуль.',
      'In this module you saw a computation that has only functions and substitution. Booleans, numbers, arithmetic and recursion grew out of functions, which means that the lambda calculus computes everything a Turing machine does, as Church and Turing stated in 1936. The five questions below check the whole module.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
