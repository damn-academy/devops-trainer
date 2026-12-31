// Lesson 0.2 «Дроби, степени и корни как правила, а не фокусы»
// (csmath.powers): why 2⁰ = 1, the staircase of powers (a step down divides
// by the base, so fractions and negative exponents come below one), fractions
// as parts, roots as fractional exponents. The word «функция» and its English
// form belong to lesson 0.3а and are not used here.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { formula, math, mcq, only, options, quiz, task, text } from '../shared';
import { check } from './kit';

export const POWERS: Lesson = {
  id: 'csmath.powers',
  block: 'csmath',
  title: bi('Дроби, степени и корни как правила, а не фокусы', 'Fractions, powers and roots as rules, not tricks'),
  summary: bi(
    'Урок объясняет, почему 2⁰ = 1, а 2⁻³ = 1/8, и почему корень — это степень с дробным показателем. Все правила урока выводятся из одного: шаг вниз по лестнице степеней делит на основание.',
    'The lesson explains why 2⁰ = 1 and 2⁻³ = 1/8, and why a root is a power with a fractional exponent. Every rule of the lesson follows from one: a step down the staircase of powers divides by the base.',
  ),
  introduces: ['csmath.fraction', 'csmath.power', 'csmath.root'],
  uses: ['csmath.number-sets', 'csmath.divisibility'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.pythonMath),
  sections: [
    text(
      'hook',
      'В прошлом уроке вы записали пять двоек, перемноженных друг с другом, как 2⁵. Такая запись называется [[csmath.power|степенью]]: в ней 2 служит основанием, 5 служит показателем, а читается запись «два в пятой степени». Пока показатель считает множители, всё понятно: 2³ = 2·2·2 = 8. Но калькулятор так же уверенно отвечает, что 2⁰ = 1 и 2⁻³ = 0,125, хотя ноль множителей и минус три множителя не перемножишь. Ответ кажется фокусом, пока не увидишь правило, из которого он следует. Прежде чем читать дальше, попробуйте угадать ответ сами.',
      'In the previous lesson you wrote five twos multiplied together as 2⁵. Such notation is called a [[csmath.power|power]]: 2 is the base, 5 is the exponent, and it is read “two to the fifth power”. While the exponent counts factors, everything is clear: 2³ = 2·2·2 = 8. But a calculator answers just as confidently that 2⁰ = 1 and 2⁻³ = 0.125, although you cannot multiply zero factors or minus three factors. The answer looks like a trick until you see the rule it follows from. Before reading on, try to guess the answer yourself.',
      'hook',
    ),
    check('guess', [
      mcq(
        'csmath.powers.guess-zero',
        bi('2⁴ = 16, 2³ = 8, 2² = 4, 2¹ = 2. Каждый раз, когда показатель уменьшается на 1, что происходит с результатом и чему тогда должно равняться 2⁰?', '2⁴ = 16, 2³ = 8, 2² = 4, 2¹ = 2. Each time the exponent drops by 1, what happens to the result, and what must 2⁰ then be?'),
        options(
          [bi('Результат делится на 2, поэтому 2⁰ = 2 : 2 = 1', 'The result is divided by 2, so 2⁰ = 2 : 2 = 1'), bi('Верно: каждый шаг вниз по показателю делит результат на 2, и после 2¹ = 2 следующий шаг даёт 2 : 2 = 1.', 'Right: each step down in the exponent divides the result by 2, and after 2¹ = 2 the next step gives 2 : 2 = 1.')],
          [bi('Результат уменьшается на 2, поэтому 2⁰ = 0', 'The result drops by 2, so 2⁰ = 0'), bi('Числа 16, 8, 4, 2 уменьшаются не на одно и то же число, а в одно и то же число раз: 16 − 8 = 8, а 4 − 2 = 2.', '16, 8, 4, 2 do not drop by the same amount but by the same factor: 16 − 8 = 8, while 4 − 2 = 2.')],
          [bi('Ноль множителей дают ноль, поэтому 2⁰ = 0', 'Zero factors give zero, so 2⁰ = 0'), bi('Пустое произведение ничего не умножает, и результат остаётся тем, с чего умножение начинается, то есть единицей. Лестница ниже показывает то же.', 'An empty product multiplies nothing, and the result stays where multiplication starts, that is, at one. The staircase below shows the same.')],
        ),
        { concepts: ['csmath.power'] },
      ),
    ]),
    text(
      'staircase',
      'Выпишем степени двойки лесенкой: на каждой ступени сверху вниз число делится на основание 2, а показатель уменьшается на 1. Эта лестница и есть всё правило; продолжим её ниже единицы:\n\n| показатель | 3 | 2 | 1 | 0 | −1 | −2 | −3 |\n|---|---|---|---|---|---|---|---|\n| $2^n$ | 8 | 4 | 2 | 1 | 1/2 | 1/4 | 1/8 |\n\nСтупень ниже 2¹ = 2 даёт 2 : 2 = 1, поэтому 2⁰ = 1. Следующая даёт 1 : 2 = 1/2, поэтому 2⁻¹ = 1/2, а 2⁻³ = 1/8 = 0,125. Отрицательный показатель означает дробь: $a^{-n} = 1/a^n$ для любого основания a ≠ 0. Здесь понадобились [[csmath.fraction|дроби]]: число p/q — это p частей размером 1/q, и складывают дроби, приводя их к общему знаменателю: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.\n\nИз той же лестницы следуют три правила, которые дальше будут нужны постоянно. Перемножить степени с одним основанием — значит сложить показатели: $a^m \\cdot a^n = a^{m+n}$, потому что m множителей и ещё n множителей дают m + n множителей. Разделить степени с одним основанием — значит вычесть показатели: $a^m / a^n = a^{m-n}$. Возвести степень в степень — значит перемножить показатели: $(a^m)^n = a^{mn}$.',
      'Let us write the powers of two as a staircase: at each step from top to bottom the number is divided by the base, which is 2, and the exponent drops by 1. This staircase is the whole rule; let us continue it below one:\n\n| exponent | 3 | 2 | 1 | 0 | −1 | −2 | −3 |\n|---|---|---|---|---|---|---|---|\n| $2^n$ | 8 | 4 | 2 | 1 | 1/2 | 1/4 | 1/8 |\n\nThe step below 2¹ = 2 gives 2 : 2 = 1, so 2⁰ = 1. The next one gives 1 : 2 = 1/2, so 2⁻¹ = 1/2, and 2⁻³ = 1/8 = 0.125. A negative exponent means a fraction: $a^{-n} = 1/a^n$ for any base a ≠ 0. This is where [[csmath.fraction|fractions]] came in: the number p/q is p parts of size 1/q, and fractions are added over a common denominator: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.\n\nThree rules that you will need all the time follow from the same staircase. Multiplying powers with one base means adding the exponents: $a^m \\cdot a^n = a^{m+n}$, because m factors and n more factors make m + n factors. Dividing means subtracting: $a^m / a^n = a^{m-n}$. Raising a power to a power means multiplying: $(a^m)^n = a^{mn}$.',
    ),
    formula('rules', 'a^m \\cdot a^n = a^{m+n} \\qquad \\frac{a^m}{a^n} = a^{m-n} \\qquad (a^m)^n = a^{mn} \\qquad a^0 = 1 \\qquad a^{-n} = \\frac{1}{a^n}', bi('Правила степеней для любого основания a ≠ 0', 'The power rules for any base a ≠ 0')),
    task({
      id: 'neg-power',
      title: bi('Отрицательный показатель', 'A negative exponent'),
      prompt: bi('Вычислите $3^{-2}$. Ответ запишите дробью.', 'Compute $3^{-2}$. Write the answer as a fraction.'),
      spec: {
        type: 'number',
        value: '1/9',
        exact: true,
        mistakes: [
          { id: 'negative', answer: '-9', why: bi('Отрицательный показатель даёт дробь, а не отрицательное число: $3^{-2} = 1/3^2$.', 'A negative exponent gives a fraction, not a negative number: $3^{-2} = 1/3^2$.') },
          { id: 'times', answer: '-6', why: bi('Показатель не умножают на основание: $3^{-2}$ — это 1/(3·3).', 'The exponent is not multiplied by the base: $3^{-2}$ is 1/(3·3).') },
        ],
        hints: [bi('Спуститесь по лестнице степеней тройки: 3¹ = 3, 3⁰ = 1, 3⁻¹ = …', 'Walk down the staircase of powers of three: 3¹ = 3, 3⁰ = 1, 3⁻¹ = …')],
      },
    }),
    text(
      'worked',
      'Разберём пример: вычислим $2^{-3} \\cdot 2^5$. По первому правилу показатели складываются: −3 + 5 = 2, поэтому произведение равно 2² = 4. Проверим по лестнице: 2⁻³ = 1/8, 2⁵ = 32, и 32/8 = 4. Оба пути дали одно и то же, и это не совпадение: правила выведены из той же лестницы.',
      'Here is a worked example: compute $2^{-3} \\cdot 2^5$. By the first rule the exponents add: −3 + 5 = 2, so the product is 2² = 4. Check it on the staircase: 2⁻³ = 1/8, 2⁵ = 32, and 32/8 = 4. Both ways gave the same, and this is no coincidence: the rules come from the same staircase.',
    ),
    check('why-add', [
      mcq(
        'csmath.powers.why-add',
        bi('Почему в разобранном примере показатели −3 и 5 можно сложить, хотя −3 множителей не бывает?', 'Why could the exponents −3 and 5 be added in the worked example, although there is no such thing as −3 factors?'),
        options(
          [bi('2⁻³ — три деления на 2', '2⁻³ is three divisions by 2'), bi('Отрицательный показатель означает деление: умножить на 2⁻³ — значит трижды разделить на 2, и каждое деление отменяет одно умножение из пяти.', 'A negative exponent means division: multiplying by 2⁻³ means dividing by 2 three times, and each division cancels one of the five multiplications.')],
          [bi('Правило сложения показателей доказано только для положительных показателей, а здесь его применили наудачу', 'The rule of adding exponents is proven only for positive exponents and was applied here at random'), bi('Правило годится для всех целых показателей: лестница определяет отрицательные показатели так, чтобы оно сохранилось.', 'The rule holds for all integer exponents: the staircase defines negative exponents so that it keeps holding.')],
          [bi('Потому что 2⁻³ — отрицательное число', 'Because 2⁻³ is a negative number'), bi('2⁻³ = 1/8 положительно: отрицательный показатель даёт дробь, а не отрицательное число.', '2⁻³ = 1/8 is positive: a negative exponent gives a fraction, not a negative number.')],
        ),
        { concepts: ['csmath.power'] },
      ),
    ]),
    text(
      'roots',
      'Осталось разобраться с дробным показателем. Каким должно быть $9^{1/2}$, чтобы правило $(a^m)^n = a^{mn}$ продолжало работать? Возведём его в квадрат: $(9^{1/2})^2 = 9^1 = 9$. Значит, $9^{1/2}$ — это число, квадрат которого равен 9, то есть 3. Такое число называется [[csmath.root|квадратным корнем]] и записывается $\\sqrt{9}$. Так же $a^{1/n}$ — корень n-й степени из a, число, n-я степень которого равна a: $8^{1/3} = \\sqrt[3]{8} = 2$, потому что 2³ = 8. А $a^{m/n}$ — это корень n-й степени, возведённый в m-ю: $8^{2/3} = (8^{1/3})^2 = 2^2 = 4$.\n\nУ квадратного корня есть одно ограничение. Квадрат любого вещественного числа не меньше нуля, поэтому из отрицательного числа квадратный корень среди вещественных чисел не извлекается. В уроке «Функция как машина и её график» это ограничение превратится в шарик, который застревает в воронке.',
      'The fractional exponent remains. What must $9^{1/2}$ be for the rule $(a^m)^n = a^{mn}$ to keep working? Square it: $(9^{1/2})^2 = 9^1 = 9$. So $9^{1/2}$ is the number whose square is 9, that is 3. Such a number is called the [[csmath.root|square root]] and is written $\\sqrt{9}$. In the same way $a^{1/n}$ is the n-th root of a, the number whose n-th power is a: $8^{1/3} = \\sqrt[3]{8} = 2$, because 2³ = 8. And $a^{m/n}$ is the n-th root raised to the m-th power: $8^{2/3} = (8^{1/3})^2 = 2^2 = 4$.\n\nThe square root has one limitation. The square of any real number is at least zero, so among the real numbers there is no square root of a negative number. In the lesson “The function as a machine and its graph” this limitation will turn into a ball stuck in a funnel.',
    ),
    task({
      id: 'simplify-powers',
      title: bi('Упростите', 'Simplify'),
      prompt: bi('Упростите выражение $\\dfrac{x^3 \\cdot x^5}{x^2}$ и запишите его как одну степень x.', 'Simplify $\\dfrac{x^3 \\cdot x^5}{x^2}$ and write it as a single power of x.'),
      spec: {
        type: 'expr',
        value: 'x^6',
        vars: { x: { min: 0.5, max: 3 } },
        mistakes: [
          { id: 'mult', answer: 'x^13', why: bi('При умножении показатели складывают, а не перемножают: 3 + 5 = 8, а не 15.', 'When multiplying, exponents add, they do not multiply: 3 + 5 = 8, not 15.') },
          { id: 'div', answer: 'x^4', why: bi('Деление на x² вычитает 2 из суммы показателей 3 + 5 = 8, а не делит её пополам.', 'Dividing by x² subtracts 2 from the sum of exponents 3 + 5 = 8; it does not halve it.') },
        ],
        hints: [bi('Начните с числителя: сколько всего множителей x в нём?', 'Numerator first: how many factors of x does it have in all?')],
      },
    }),
    task({
      id: 'fractional-power',
      title: bi('Дробный показатель', 'A fractional exponent'),
      prompt: bi('Вычислите $27^{2/3}$.', 'Compute $27^{2/3}$.'),
      spec: {
        type: 'number',
        value: '9',
        exact: true,
        mistakes: [
          { id: 'times', answer: '18', why: bi('Дробный показатель не умножает основание: 27·2/3 = 18, а $27^{2/3}$ — это корень третьей степени из 27, возведённый в квадрат.', 'A fractional exponent does not multiply the base: 27·2/3 = 18, while $27^{2/3}$ is the cube root of 27, squared.') },
          { id: 'cube', answer: '3', why: bi('3 — это $27^{1/3}$; осталось возвести его в квадрат.', '3 is $27^{1/3}$; it remains to square it.') },
        ],
        hints: [bi('Какое число в кубе даёт 27?', 'Which number cubed gives 27?')],
      },
    }),
    task({
      id: 'add-fractions',
      title: bi('Сложение дробей', 'Adding fractions'),
      prompt: bi('Вычислите $\\dfrac{1}{4} + \\dfrac{1}{6}$. Ответ запишите несократимой дробью.', 'Compute $\\dfrac{1}{4} + \\dfrac{1}{6}$. Write the answer as a fraction in lowest terms.'),
      spec: {
        type: 'number',
        value: '5/12',
        exact: true,
        mistakes: [{ id: 'add-tops', answer: '2/10', why: bi('Числители и знаменатели не складывают по отдельности: сначала обе дроби приводят к общему знаменателю 12 и получают 3/12 + 2/12.', 'Numerators and denominators are not added separately: first bring both to the common denominator 12, getting 3/12 + 2/12.') }],
      },
    }),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'Если вы всё это помните, задержитесь на одной мысли: правила степеней не выучены, а выведены. Отрицательный и дробный показатели определены так, чтобы правило $a^m a^n = a^{m+n}$ осталось верным. Когда понадобится показатель вроде √2, его определят тем же приёмом: через дроби, которые подходят к √2 всё ближе, как в модели прошлого урока.',
        'If you remember all this, dwell on one idea: the power rules are not memorised but derived. Negative and fractional exponents are defined so that the rule $a^m a^n = a^{m+n}$ stays true. When an exponent like √2 is needed, it is defined by the same move: through fractions that come ever closer to √2, as in the model of the previous lesson.',
      ),
    ),
    quiz('exit', [
      math(
        'csmath.powers.exit-half',
        bi('Вычислите $16^{-1/2}$.', 'Compute $16^{-1/2}$.'),
        { type: 'number', value: '1/4', mistakes: [{ id: 'minus-four', answer: '-4', why: bi('Минус в показателе даёт дробь: $16^{-1/2} = 1/\\sqrt{16}$.', 'The minus in the exponent gives a fraction: $16^{-1/2} = 1/\\sqrt{16}$.') }] },
        { concepts: ['csmath.power', 'csmath.root'] },
      ),
      mcq(
        'csmath.powers.exit-next',
        bi('В следующем уроке числа будут попадать в ящик, который делает с каждым числом одно и то же. Ящик извлекает квадратный корень. Какое число он не сможет обработать?', 'In the next lesson numbers will go into a box that does the same thing to each of them. The box takes the square root. Which number can it not handle?'),
        options('−4', ['0', bi('√0 = 0, потому что 0² = 0.', '√0 = 0, because 0² = 0.')], ['1/4', bi('√(1/4) = 1/2, потому что (1/2)² = 1/4.', '√(1/4) = 1/2, because (1/2)² = 1/4.')]),
        { concepts: ['csmath.root'] },
      ),
    ]),
  ],
};
