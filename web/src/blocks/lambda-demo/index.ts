// A hidden showcase of the lambda reducer (engine/lambda): arithmetic on
// Church numerals step by step, renaming that avoids capture, a term
// without a normal form, two orders of evaluation and tasks that check
// definitions. It is not on the route map; the intro course builds its own
// lessons on the same widget. Open it at /ru/lesson/lambda-demo.tour or
// /en/lesson/lambda-demo.tour.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';
import type { LambdaWidgetProps } from '../../engine/lambda/widget';
import { OR_STARTER, OR_TASK, SQUARE_STARTER, SQUARE_TASK } from './tasks';

const sources: Sources = {
  en: [
    { title: 'Alonzo Church. An Unsolvable Problem of Elementary Number Theory. American Journal of Mathematics 58(2), 1936', url: 'https://doi.org/10.2307/2371045' },
    { title: 'The Lambda Calculus — Stanford Encyclopedia of Philosophy', url: 'https://plato.stanford.edu/entries/lambda-calculus/' },
    { title: 'Church encoding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Church_encoding' },
  ],
  ru: [
    { title: 'Лямбда-исчисление — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9B%D1%8F%D0%BC%D0%B1%D0%B4%D0%B0-%D0%B8%D1%81%D1%87%D0%B8%D1%81%D0%BB%D0%B5%D0%BD%D0%B8%D0%B5' },
    { title: 'Alonzo Church. An Unsolvable Problem of Elementary Number Theory (1936), англ.', url: 'https://doi.org/10.2307/2371045' },
    { title: 'The Lambda Calculus — Стэнфордская философская энциклопедия, англ.', url: 'https://plato.stanford.edu/entries/lambda-calculus/' },
  ],
};

const lesson: Lesson = {
  id: 'lambda-demo.tour',
  block: 'lambda-demo',
  title: bi('Витрина лямбда-исчисления: вычисление подстановкой', 'Lambda calculus showcase: computing by substitution'),
  summary: bi('Скрытый урок ядра: бета-редукция по шагам, числа Чёрча, переименование связанных переменных, терм без нормальной формы и проверка определений.', 'A hidden lesson of the core: beta reduction step by step, Church numerals, renaming of bound variables, a term without a normal form and checking of definitions.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 35,
  sources,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      body: bi(
        'В лямбда-исчислении Алонзо Чёрча есть только переменные, функции вида λx.тело и применение функции к аргументу. Вычисление состоит из одного действия, бета-редукции: применение (λx.тело) аргумент заменяется телом, в котором каждое вхождение x заменено аргументом. Числа тоже записываются функциями: число Чёрча n — это функция, которая применяет f к x ровно n раз, поэтому 2 = λf.λx.f (f x). Ниже терм PLUS 2 3 сводится к 5, и каждый шаг можно сделать самому.',
        'Alonzo Church’s lambda calculus has only variables, functions of the form λx.body and the application of a function to an argument. Computation is a single action, beta reduction: the application (λx.body) argument is replaced with the body in which every occurrence of x is replaced with the argument. Numbers are functions too: the Church numeral n is the function that applies f to x exactly n times, so 2 = λf.λx.f (f x). Below, the term PLUS 2 3 reduces to 5, and every step can be done by hand.',
      ),
    },
    {
      id: 'howto',
      kind: 'text',
      role: 'howto',
      title: bi('Как пользоваться редуктором', 'How to use the reducer'),
      body: bi(
        'Подчёркнутые части терма — редексы, то есть применения, которые можно сократить; щелчок по редексу сокращает его, а копии аргумента перелетают на места переменной. Зелёные имена вроде PLUS — определения из библиотеки, и щелчок разворачивает определение в его тело. Кнопка «Шаг» выбирает редекс сама по выбранному порядку вычисления, «До нормальной формы» сокращает до конца, а «Назад» отменяет шаг. Терм можно ввести свой: λ пишется и как обратная косая черта.',
        'The underlined parts of the term are redexes, that is, applications that can be contracted; clicking a redex contracts it, and copies of the argument fly to the places of the variable. Green names such as PLUS are definitions from the library, and clicking one unfolds the definition into its body. The Step button picks a redex itself by the chosen evaluation order, To normal form reduces to the end, and Back undoes a step. You can enter your own term: λ can also be typed as a backslash.',
      ),
    },
    {
      id: 'plus',
      kind: 'widget',
      widget: 'lambda',
      props: { id: 'plus', term: 'PLUS 2 3', title: bi('Два плюс три', 'Two plus three') } satisfies LambdaWidgetProps,
    },
    {
      id: 'capture-text',
      kind: 'text',
      body: bi(
        'Подстановка не должна менять смысл терма. В терме (λx.λy.x) y свободная переменная y аргумента после простой подстановки оказалась бы связанной внутренней λy, и функция «верни y» превратилась бы в функцию «верни свой аргумент». Поэтому редуктор сначала переименовывает связанную переменную y и только потом подставляет аргумент.',
        'Substitution must not change the meaning of a term. In the term (λx.λy.x) y, plain substitution would put the free variable y of the argument under the inner λy, and the function “return y” would turn into the function “return your argument”. So the reducer first renames the bound variable y and only then substitutes the argument.',
      ),
    },
    {
      id: 'capture',
      kind: 'widget',
      widget: 'lambda',
      props: { id: 'capture', term: '(λx.λy.x) y', title: bi('Переименование перед подстановкой', 'Renaming before substitution') } satisfies LambdaWidgetProps,
    },
    {
      id: 'order-text',
      kind: 'text',
      body: bi(
        'Нормальный порядок всегда сокращает самый левый внешний редекс, а аппликативный сначала вычисляет аргументы. Разница видна на терме K I Ω, где Ω = (λx.x x) (λx.x x) сводится сама к себе бесконечно. Функция K отбрасывает второй аргумент, поэтому нормальный порядок приходит к ответу I, а аппликативный пытается сначала вычислить Ω и не останавливается.',
        'Normal order always contracts the leftmost outermost redex, while applicative order evaluates the arguments first. The difference shows on the term K I Ω, where Ω = (λx.x x) (λx.x x) reduces to itself forever. The function K drops its second argument, so normal order arrives at the answer I, while applicative order tries to evaluate Ω first and never stops.',
      ),
    },
    {
      id: 'order',
      kind: 'widget',
      widget: 'lambda',
      props: { id: 'order', term: 'K I OMEGA', strategy: 'applicative', title: bi('Два порядка вычисления', 'Two orders of evaluation') } satisfies LambdaWidgetProps,
    },
    {
      id: 'or',
      kind: 'widget',
      step: 'practice',
      widget: 'lambda',
      props: {
        id: 'or',
        term: 'OR FALSE TRUE',
        defs: OR_STARTER,
        library: ['TRUE', 'FALSE'],
        title: bi('Задача: логическое ИЛИ', 'Task: logical OR'),
        prompt: bi('Логические значения Чёрча выбирают один из двух аргументов: TRUE = λt.λf.t, FALSE = λt.λf.f. Определите OR так, чтобы OR p q давало TRUE, если хотя бы одно из p и q равно TRUE, и FALSE в остальных случаях.', 'Church booleans pick one of two arguments: TRUE = λt.λf.t, FALSE = λt.λf.f. Define OR so that OR p q gives TRUE if at least one of p and q is TRUE, and FALSE otherwise.'),
        task: OR_TASK,
      } satisfies LambdaWidgetProps,
    },
    {
      id: 'square',
      kind: 'widget',
      step: 'practice',
      widget: 'lambda',
      props: {
        id: 'square',
        term: 'SQUARE 3',
        defs: SQUARE_STARTER,
        library: ['MULT', 'PLUS'],
        title: bi('Задача: квадрат числа', 'Task: the square of a number'),
        prompt: bi('Определите SQUARE, который возводит число Чёрча в квадрат. Пользоваться можно определениями MULT и PLUS из библиотеки.', 'Define SQUARE, which squares a Church numeral. You may use the definitions MULT and PLUS from the library.'),
        task: SQUARE_TASK,
      } satisfies LambdaWidgetProps,
    },
  ],
};

const block: Block = {
  id: 'lambda-demo',
  order: 904,
  hidden: true,
  title: bi('Витрина лямбда-исчисления', 'Lambda calculus showcase'),
  summary: bi('Скрытый блок ядра платформы: редуктор лямбда-термов с двумя порядками вычисления и проверкой определений.', 'A hidden block of the platform core: a reducer of lambda terms with two evaluation orders and checking of definitions.'),
  checklistStep: null,
  levels: {
    beginner: bi('Не слышал о лямбда-исчислении', 'Has not heard of the lambda calculus'),
    intermediate: bi('Писал функции высшего порядка', 'Has written higher-order functions'),
    experienced: bi('Знает функциональное программирование', 'Knows functional programming'),
  },
  hours: { beginner: 0.8, intermediate: 0.6, experienced: 0.4 },
  lessons: ['lambda-demo.tour'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson] });
