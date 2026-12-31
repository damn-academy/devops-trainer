// Lesson 16.3 «Числа и логика из функций» (csintro.church-encoding): TRUE,
// FALSE and IF as functions of choice, Church numerals, PLUS 2 3 (6 beta
// steps) and MULT 2 3 (7 beta steps) in the reducer, currying, the tasks
// SQUARE and XOR, and the same definitions in Python with `to_int`.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { lam, lamTask } from '../m14/tm';
import { uses } from '../m14/uses';
import { SQUARE, XOR } from './defs';
import { CHURCH_PY } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m16.q3-num', bi('Какое число Чёрча записано термом `λf.λx.f (f (f x))`?', 'Which Church numeral is the term `λf.λx.f (f (f x))`?'),
    options(
      [bi('3', '3'), bi('Функция f применена к x три раза.', 'The function f is applied to x three times.')],
      [bi('2', '2'), bi('Посчитайте вхождения f: их три.', 'Count the occurrences of f: there are three.')],
      [bi('Это не число, а функция', 'It is not a number but a function'), bi('В лямбда-исчислении числа и есть функции: число n означает «применить f n раз».', 'In the lambda calculus numbers are functions: n is “apply f n times”.')],
    ), { concepts: ['csintro.church-numeral'] }),
  mcq('csintro.m16.q3-bool', bi('Пусть TRUE = `λt.λf.t`, а FALSE = `λt.λf.f`. Что даёт терм `FALSE x y`?', 'Let TRUE = `λt.λf.t` and FALSE = `λt.λf.f`. What does the term `FALSE x y` give?'),
    options(
      [bi('`y`', '`y`'), bi('FALSE выбирает второй из двух аргументов.', 'FALSE chooses the second of its two arguments.')],
      [bi('`x`', '`x`'), bi('Первый аргумент выбирает TRUE.', 'TRUE is the one that chooses the first argument.')],
      [bi('`FALSE`', '`FALSE`'), bi('Логическое значение здесь — функция выбора, и её применяют к двум аргументам.', 'A Boolean here is a function of choice, and it is applied to two arguments.')],
    ), { concepts: ['csintro.church-boolean'] }),
];

export const L3: Lesson = {
  id: 'csintro.church-encoding',
  block: 'csintro',
  title: bi('Числа и логика из функций', 'Numbers and logic from functions'),
  summary: bi(
    'В лямбда-исчислении нет ни чисел, ни истины и лжи, и всё это приходится строить из функций. Урок показывает, как Чёрч записал логические значения функциями выбора, а числа записал функциями «применить n раз», и как в редукторе сумма 2 + 3 превращается в 5, а произведение 2 × 3 превращается в 6. Вы сами определите возведение в квадрат и исключающее «или», а затем запишете те же числа на Python.',
    'The lambda calculus has no numbers and no true or false, and all of this has to be built from functions. The lesson shows how Church wrote Booleans as functions of choice and numbers as functions “apply n times”, and how in the reducer 2 + 3 turns into 5 and 2 × 3 into 6. You will define squaring and exclusive “or” yourself and then write the same numbers in Python.'),
  introduces: ['csintro.church-boolean', 'csintro.church-numeral', 'csintro.currying'],
  uses: uses('lambda-term', 'abstraction-lambda', 'application', 'beta-reduction', 'normal-form', 'evaluation-order', 'if-else', 'boolean-value', 'function'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.sepLambda, R.church1936a], en: [R.sepLambda, R.church1936a] },
  sections: [
    text('hook',
      'Если всё — функции, где взять истину, ложь и числа? Ответ в том, чтобы определять вещь не тем, из чего она сделана, а тем, что с ней можно делать. Логическое значение нужно, чтобы выбирать одно из двух. Число нужно, чтобы повторять что-то столько-то раз. С обеими задачами функции справляются.',
      'If everything is a function, where do true, false and numbers come from? The answer is to define a thing not by what it is made of but by what can be done with it. A Boolean is needed to choose one of two things. A number is needed to repeat something so many times. Functions can do both of these jobs.',
      'hook'),
    text('bool',
      '**Логические значения Чёрча** устроены как функции двух аргументов: TRUE = `λt.λf.t` выбирает первый аргумент, а FALSE = `λt.λf.f` выбирает второй. Условие тогда записывается коротко: IF = `λb.λt.λf.b t f` применяет логическое значение к двум ветвям, и оно само выбирает нужную. NOT = `λp.λt.λf.p f t` меняет ветви местами. Все эти имена уже есть в библиотеке редуктора, а щелчок по имени разворачивает определение.',
      '**Church Booleans** are functions of two arguments: TRUE = `λt.λf.t` chooses the first argument, and FALSE = `λt.λf.f` chooses the second. A condition is then short to write: IF = `λb.λt.λf.b t f` applies the Boolean to the two branches, and the Boolean itself chooses the right one. NOT = `λp.λt.λf.p f t` swaps the branches. All these names are already in the reducer’s library, and a click on a name unfolds the definition.',
      'explain'),
    text('num',
      '**Число Чёрча** n — функция, которая получает функцию `f` и значение `x` и применяет `f` к `x` n раз: 0 = `λf.λx.x`, 1 = `λf.λx.f x`, 2 = `λf.λx.f (f x)`. Прибавить единицу — значит применить `f` ещё один раз: SUCC = `λn.λf.λx.f (n f x)`. Сложение m + n применяет `f` сначала n раз, а потом ещё m раз: PLUS = `λm.λn.λf.λx.m f (n f x)`. Умножение m × n повторяет «применить `f` n раз» m раз: MULT = `λm.λn.λf.m (n f)`. Вычислите в редукторе `PLUS 2 3` до нормальной формы, затем введите `MULT 2 3`.',
      'A **Church numeral** n is a function that takes a function `f` and a value `x` and applies `f` to `x` n times: 0 = `λf.λx.x`, 1 = `λf.λx.f x`, 2 = `λf.λx.f (f x)`. Adding one means applying `f` once more: SUCC = `λn.λf.λx.f (n f x)`. Addition m + n applies `f` first n times and then m more times: PLUS = `λm.λn.λf.λx.m f (n f x)`. Multiplication m × n repeats “apply `f` n times” m times: MULT = `λm.λn.λf.m (n f)`. Compute `PLUS 2 3` in the reducer to normal form, then enter `MULT 2 3`.',
      'look'),
    lam('arith', { title: bi('Арифметика Чёрча', 'Church arithmetic'), term: 'PLUS 2 3', strategy: 'normal' }),
    text('arith-meaning',
      'Сложение заняло шесть шагов бета-редукции, а умножение заняло семь, и в конце редуктор узнал в нормальной форме числа 5 и 6. Обратите внимание, что числа в строке терма тоже служат определениями: цифра 2 разворачивается в `λf.λx.f (f x)`.\n\nВ этих определениях функция двух аргументов, например PLUS, записана как функция одного аргумента, которая возвращает ещё одну функцию. Такую запись называют **каррированием**. Каррированную функцию можно применить к одному аргументу и получить полезную функцию: `PLUS 1` — это то же, что SUCC. В Python то же самое выглядит как `add = lambda a: lambda b: a + b`, и `add(1)` прибавляет единицу.',
      'Addition took six steps of beta reduction and multiplication seven, and at the end the reducer recognised the numbers 5 and 6 in the normal form. Note that the numbers in the line of the term are definitions too: the digit 2 unfolds into `λf.λx.f (f x)`.\n\nIn these definitions a function of two arguments, such as PLUS, is written as a function of one argument that returns another function. This notation is called **currying**. A curried function can be applied to one argument to get a useful function: `PLUS 1` is the same as SUCC. In Python the same thing looks like `add = lambda a: lambda b: a + b`, and `add(1)` adds one.',
      'explain'),
    lamTask('square', SQUARE, {
      title: bi('Задача: квадрат числа', 'Task: the square of a number'),
      prompt: bi('Определите SQUARE так, чтобы `SQUARE n` давало n × n для чисел Чёрча. Можно пользоваться определениями из библиотеки.', 'Define SQUARE so that `SQUARE n` gives n × n for Church numerals. You may use the definitions from the library.'),
      term: 'SQUARE 3',
    }),
    lamTask('xor', XOR, {
      title: bi('Задача: исключающее «или»', 'Task: exclusive or'),
      prompt: bi('Определите XOR: `XOR p q` даёт TRUE, если ровно одно из p и q истинно, и FALSE в остальных случаях. Из библиотеки здесь доступны только TRUE, FALSE, IF и NOT.', 'Define XOR: `XOR p q` gives TRUE if exactly one of p and q is true and FALSE otherwise. Only TRUE, FALSE, IF and NOT are available from the library here.'),
      term: 'XOR TRUE FALSE',
    }),
    text('python',
      'Те же определения можно записать на Python, потому что `lambda` в Python — та же лямбда-абстракция. Чтобы посмотреть на число Чёрча как на обычное число, достаточно применить его к функции «прибавить единицу» и к нулю: функция `to_int` в редакторе так и поступает.',
      'The same definitions can be written in Python, because `lambda` in Python is the same lambda abstraction. To see a Church numeral as an ordinary number, it is enough to apply it to the function “add one” and to zero: the function `to_int` in the editor does exactly that.',
      'practice'),
    code('church-py', CHURCH_PY, { step: 'practice' }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
