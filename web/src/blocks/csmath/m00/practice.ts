// Practice lessons of module 0: the problems book (csmath.m00.problems, 19
// tasks: 16 generated tasks that interleave the lessons and climb from S1
// to S5, then three «find the error in someone else's solution»), the lab
// «Когда заполнится хранилище» (csmath.m00.lab-growth) and the final lesson
// (csmath.m00.final) with the module quiz and the way to the exam.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, type ProofCase } from '../shared';
import { M0 } from './kit';
import * as G from './problems/gen';
import { LAB_FORMULA_BEGINNER, LAB_FORMULA_EXPERIENCED, LAB_LOOP_BEGINNER, LAB_LOOP_EXPERIENCED } from './tasks';

// ── find the error ──

const reasonsLog = [
  { id: 'sum', text: bi('Логарифм суммы заменён суммой логарифмов, а такого правила нет', 'The logarithm of a sum was replaced by a sum of logarithms, and there is no such rule'), correct: true },
  { id: 'base', text: bi('Перепутано основание логарифма', 'The base of the logarithm was mixed up'), why: bi('Основание везде одно и то же и равно 10.', 'The base is the same everywhere, 10.') },
  { id: 'arith', text: bi('Ошибка в сложении 2 + 3', 'A mistake in adding 2 + 3'), why: bi('Сложение 2 + 3 = 5 выполнено верно, а ошибка сделана раньше.', '2 + 3 = 5 is right; the mistake is earlier.') },
];

export const FIND_LOG: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m00.find-log-sum',
    claim: bi('«Доказательство», что log₁₀ 1100 = 5', 'A “proof” that log₁₀ 1100 = 5'),
    steps: [
      bi('1100 = 100 + 1000.', '1100 = 100 + 1000.'),
      bi('log₁₀ 1100 = log₁₀ (100 + 1000) = log₁₀ 100 + log₁₀ 1000.', 'log₁₀ 1100 = log₁₀ (100 + 1000) = log₁₀ 100 + log₁₀ 1000.'),
      bi('log₁₀ 100 = 2 и log₁₀ 1000 = 3.', 'log₁₀ 100 = 2 and log₁₀ 1000 = 3.'),
      bi('Значит, log₁₀ 1100 = 2 + 3 = 5.', 'So log₁₀ 1100 = 2 + 3 = 5.'),
    ],
    wrong: 1,
    reasons: reasonsLog,
    keys: { ru: [['сумм', 'логарифм'], ['сумм', 'лог']], en: [['sum', 'log']] },
    explain: bi('Правило о сумме логарифмов относится к произведению: log(xy) = log x + log y. Для суммы такого правила нет: 1100 лежит между 10³ и 10⁴, поэтому log₁₀ 1100 ≈ 3,04, а значение 5 получилось бы у произведения 100·1000 = 10⁵.', 'The sum-of-logarithms rule applies to a product: log(xy) = log x + log y. There is no rule for a sum: 1100 lies between 10³ and 10⁴, so log₁₀ 1100 ≈ 3.04, while 5 would belong to 100·1000 = 10⁵.'),
  },
  right: [{ step: 1, reason: 'sum' }, { step: 1, text: 'логарифм суммы не равен сумме логарифмов' }],
  wrong: [{ step: 3, reason: 'arith' }, { step: 1, reason: 'base' }, { step: 0, reason: 'sum' }],
};

export const FIND_EXP: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m00.find-exp-divide',
    claim: bi('«Решение» уравнения 2ˣ = 32', 'A “solution” of the equation 2ˣ = 32'),
    steps: [
      bi('Нужно найти x, при котором 2ˣ = 32.', 'We need x with 2ˣ = 32.'),
      bi('Разделим обе части на 2: x = 32 / 2.', 'Divide both sides by 2: x = 32 / 2.'),
      bi('Значит, x = 16.', 'So x = 16.'),
    ],
    wrong: 1,
    reasons: [
      { id: 'divide', text: bi('2ˣ не равно 2, умноженному на x, поэтому деление на 2 не отделяет x', '2ˣ is not 2 times x, so dividing by 2 does not free x'), correct: true },
      { id: 'sign', text: bi('Потерян знак при делении', 'A sign was lost in dividing'), why: bi('Все числа здесь положительные, знак ни при чём.', 'All the numbers here are positive; the sign has nothing to do with it.') },
      { id: 'arith', text: bi('32 / 2 посчитано неверно', '32 / 2 was computed wrongly'), why: bi('Деление 32 / 2 = 16 выполнено верно, а неверен сам шаг.', '32 / 2 = 16 is right; the step itself is wrong.') },
    ],
    keys: { ru: [['степен', 'умнож'], ['показател']], en: [['power', 'multipl'], ['exponent']] },
    explain: bi('Неизвестное x стоит в показателе степени, а не множителем: 2ˣ — это произведение x двоек. Чтобы найти показатель, берут логарифм: x = log₂ 32 = 5. Проверка: 2⁵ = 32, а 2¹⁶ = 65 536.', 'The x is in the exponent, not a factor: 2ˣ is x twos multiplied together. To find the exponent, take a logarithm: x = log₂ 32 = 5. Check: 2⁵ = 32, while 2¹⁶ = 65,536.'),
  },
  right: [{ step: 1, reason: 'divide' }, { step: 1, text: 'x стоит в показателе степени' }],
  wrong: [{ step: 2, reason: 'arith' }, { step: 1, reason: 'sign' }],
};

export const FIND_DOMAIN: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m00.find-domain',
    claim: bi('«Решение»: найти область определения f(x) = √(6 − 2x)', 'A “solution”: find the domain of f(x) = √(6 − 2x)'),
    steps: [
      bi('Под корнем должно стоять неотрицательное число: 6 − 2x ≥ 0.', 'The number under the root must be non-negative: 6 − 2x ≥ 0.'),
      bi('Перенесём 6 вправо: −2x ≥ −6.', 'Move 6 to the right: −2x ≥ −6.'),
      bi('Разделим на −2: x ≥ 3.', 'Divide by −2: x ≥ 3.'),
      bi('Ответ: [3, +∞).', 'Answer: [3, +∞).'),
    ],
    wrong: 2,
    reasons: [
      { id: 'flip', text: bi('При делении неравенства на отрицательное число знак неравенства должен поменяться', 'Dividing an inequality by a negative number must flip the inequality'), correct: true },
      { id: 'move', text: bi('6 перенесено вправо с неверным знаком', '6 was moved to the right with the wrong sign'), why: bi('Из 6 − 2x ≥ 0 следует −2x ≥ −6, и этот шаг верен.', '6 − 2x ≥ 0 gives −2x ≥ −6, which is right.') },
      { id: 'zero', text: bi('Под корнем может стоять и отрицательное число', 'A negative number may also stand under the root'), why: bi('Среди вещественных чисел квадратного корня из отрицательного числа нет, поэтому первый шаг верен.', 'Among the reals there is no root of a negative number; the first step is right.') },
    ],
    keys: { ru: [['отрицат', 'знак']], en: [['negative', 'flip'], ['negative', 'sign']] },
    explain: bi('Деление на −2 меняет знак неравенства: x ≤ 3, и ответ (−∞, 3]. Проверим: при x = 4 под корнем стоит −2, и корень извлечь нельзя.', 'Dividing by −2 flips the inequality: x ≤ 3, and the answer is (−∞, 3]. Check: at x = 4 the number under the root is −2, and there is no root.'),
  },
  right: [{ step: 2, reason: 'flip' }],
  wrong: [{ step: 3, reason: 'flip' }, { step: 1, reason: 'move' }],
};

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });

const PROBLEMS: Section[] = [
  g('p01', bi('Вычислите {expr}. Ответ запишите дробью.', 'Compute {expr}. Write the answer as a fraction.'), G.negPower, bi('Задача 1. Степень', 'Problem 1. A power')),
  g('p02', bi('Найдите остаток от деления числа {a} на {b}.', 'Find the remainder when {a} is divided by {b}.'), G.remainder, bi('Задача 2. Остаток', 'Problem 2. A remainder')),
  g('p03', bi('Вычислите {expr}.', 'Compute {expr}.'), G.logValue, bi('Задача 3. Логарифм', 'Problem 3. A logarithm')),
  g('p04', bi('Найдите область определения функции {f}. Запишите её промежутком, например [1, inf).', 'Find the domain of the function {f}. Write it as an interval, for example [1, inf).'), G.domainFrac, bi('Задача 4. Где определена дробь', 'Problem 4. Where a fraction is defined')),
  g('p05', bi('Вычислите {sum}.', 'Compute {sum}.'), G.sumPowers, bi('Задача 5. Сумма степеней', 'Problem 5. A sum of powers')),
  g('p06', bi('Запишите число {n} в двоичной записи.', 'Write the number {n} in binary.'), G.toBinary, bi('Задача 6. В двоичную запись', 'Problem 6. Into binary')),
  g('p07', bi('Прямая проходит через точки {a} и {b}. Найдите её угловой коэффициент.', 'A line passes through {a} and {b}. Find its slope.'), G.slope, bi('Задача 7. Наклон прямой', 'Problem 7. The slope of a line')),
  g('p08', bi('Вычислите {expr}.', 'Compute {expr}.'), G.fracPower, bi('Задача 8. Дробный показатель', 'Problem 8. A fractional exponent')),
  g('p09', bi('Решите уравнение {eq}. Ответ дайте с точностью до сотых.', 'Solve {eq}. Give the answer to two decimal places.'), G.solveExp, bi('Задача 9. Показательное уравнение', 'Problem 9. An exponential equation')),
  g('p10', bi('Переведите {d}° в радианы. Ответ запишите через pi.', 'Convert {d}° into radians. Write the answer with pi.'), G.degToRad, bi('Задача 10. Радианы', 'Problem 10. Radians')),
  g('p11', bi('Найдите область определения функции {f}. Запишите её промежутком.', 'Find the domain of the function {f}. Write it as an interval.'), G.domainRoot, bi('Задача 11. Где определён корень', 'Problem 11. Where a root is defined')),
  g('p12', bi('Какое число записано в двоичной записи как {b}?', 'Which number is written in binary as {b}?'), G.fromBinary, bi('Задача 12. Из двоичной записи', 'Problem 12. Out of binary')),
  g('p13', bi('Вычислите {sum}.', 'Compute {sum}.'), G.sumLinear, bi('Задача 13. Разверните сумму', 'Problem 13. Unroll the sum')),
  g('p14', bi('Найдите вершину параболы {f}. Ответ запишите парой (x, y).', 'Find the vertex of the parabola {f}. Write the answer as a pair (x, y).'), G.vertex, bi('Задача 14. Вершина', 'Problem 14. The vertex')),
  g('p15', bi('Решите уравнение {eq}. Ответ дайте с точностью до сотых.', 'Solve {eq}. Give the answer to two decimal places.'), G.solveLn, bi('Задача 15. Уравнение с e', 'Problem 15. An equation with e')),
  g('p16', bi('Вычислите {prod}. Ответ запишите несократимой дробью.', 'Compute {prod}. Write the answer as a fraction in lowest terms.'), G.productTelescope, bi('Задача 16. Произведение', 'Problem 16. A product')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m00.problems',
  block: 'csmath',
  title: bi('Задачник модуля 0', 'Problems of module 0'),
  summary: bi('В задачнике шестнадцать задач по всему модулю, перемешанных между собой и упорядоченных от простых к составным, и три чужих решения, в которых нужно найти ошибку. Числа в задачах у каждого ученика свои.', 'Sixteen problems on the whole module, mixed together, from simple to compound, and three solutions by someone else in which you find the mistake. Every learner gets their own numbers.'),
  introduces: [],
  uses: ['csmath.power', 'csmath.root', 'csmath.logarithm', 'csmath.natural-log', 'csmath.domain', 'csmath.sum-notation', 'csmath.product-notation', 'csmath.binary', 'csmath.division-remainder', 'csmath.linear-function', 'csmath.quadratic', 'csmath.angle-radian'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs),
  sections: [
    text(
      'intro',
      'Задачник собирает задачи всех уроков модуля, от степеней и логарифмов до двоичной записи и окружности, поэтому решать его стоит после уроков. Задачи идут не по урокам, а вперемешку: так тренируется главное умение — по виду задачи понять, какой приём нужен. Первые задачи решаются в один шаг, последние составные, а в конце три чужих решения, где нужно найти первый неверный шаг и назвать причину. Если задача не выходит, кнопка «Другой вариант» даст те же действия с другими числами, а после каждой неверной попытки под задачей появляется очередная подсказка, всего их две.',
      'The problem book collects problems from all the lessons of the module, from powers and logarithms to binary notation and the circle, so it is best solved after the lessons. The problems do not follow the lessons but are mixed together: this trains the main skill, seeing from the look of a problem which method it needs. The first problems take one step, the last ones are compound, and at the end there are three solutions by someone else in which you find the first wrong step and name the reason. If a problem does not work out, the Another variant button gives the same steps with other numbers, and after each wrong attempt the next hint appears under the problem, two in all.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние три задачи содержат чужие решения. В каждом из них выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last three problems are someone else’s solutions. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_LOG, bi('Задача 17. Найдите ошибку', 'Problem 17. Find the error')),
    proof('f2', FIND_EXP, bi('Задача 18. Найдите ошибку', 'Problem 18. Find the error')),
    proof('f3', FIND_DOMAIN, bi('Задача 19. Найдите ошибку', 'Problem 19. Find the error')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m00.lab-growth',
  block: 'csmath',
  title: bi('Лабораторная: когда заполнится хранилище', 'Lab: when the storage fills up'),
  summary: bi('Вы пишете на Python решение рабочей задачи модуля двумя способами: перебором месяцев в цикле и одной формулой с логарифмом. Проверка сравнивает оба ответа с эталоном на 50 случайных входах и убеждается, что во второй версии нет цикла.', 'You write the solution of the module’s working problem in Python in two ways: going through the months in a loop and with one formula with a logarithm. The check compares both answers with a reference on 50 random inputs and makes sure the second version has no loop.'),
  introduces: [],
  uses: ['csmath.python-calc', 'csmath.logarithm', 'csmath.exponent-growth', 'csmath.natural-log'],
  tier: 'core',
  minutes: 50,
  math: true,
  sources: both(S.pythonMath, S.pythonTutorial),
  sections: [
    text(
      'task',
      'Сервис хранит фотографии. Сейчас занято used терабайт из total, и каждый месяц объём умножается на 1 + rate. В уроке «Экспонента и логарифм» вы нашли ответ для used = 1,2, total = 10 и rate = 0,08: хранилище заполнится через 28 месяцев. Теперь сделайте из этого расчёта функцию, которую можно вызвать для любого хранилища. Сначала напишите медленную, но очевидно верную версию с циклом, а потом быструю версию одной формулой; проверка сравнит обе версии с эталоном.',
      'A service stores photos. used terabytes of total are taken now, and every month the volume is multiplied by 1 + rate. In the lesson «Exponential and logarithm» you found the answer for used = 1.2, total = 10 and rate = 0.08: the storage fills up in 28 months. Now turn this calculation into a function that can be called for any storage. First write a slow but obviously correct version with a loop, then a fast version with one formula; the check compares both versions with a reference.',
      'try',
    ),
    howto(
      'editor-howto',
      'Последняя строка каждой заготовки вызывает функцию для хранилища из рабочей задачи и печатает ответ, поэтому кнопка «Запустить» показывает, что функция вернула: у верной функции это 28. Кнопка «Проверить» запускает функцию на примерах, на скрытых случаях и на 50 случайных входах и показывает первый вход, на котором ответ разошёлся с эталоном. Вторую версию проверка ещё и разбирает как синтаксическое дерево программы и не примет решение с циклом или рекурсией. Дробные числа в Python пишутся через точку, 1.2, а не 1,2: запятая в Python разделяет аргументы.',
      'The last line of each starter calls the function for the storage of the module problem and prints the answer, so the Run button shows what the function returned: for a correct function it is 28. The Check button runs the function on the examples, on hidden cases and on 50 random inputs and shows the first input on which the answer differs from the reference. For the second version the check also parses the syntax tree of the program and does not accept a solution with a loop or recursion. Fractions in Python are written with a point, 1.2: a comma in Python separates arguments.',
    ),
    code('loop-b', LAB_LOOP_BEGINNER, { levels: ['beginner'] }),
    code('loop-x', LAB_LOOP_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'formula',
      'Цикл делает столько шагов, сколько месяцев в ответе, и при медленном росте шагов может быть несколько тысяч. Формула даёт ответ сразу, и вывести её можно за три шага.\n\nЧерез n месяцев объём равен $\\text{used} \\cdot (1 + \\text{rate})^n$, и нужно найти наименьшее целое n, при котором этот объём не меньше total. Сначала разделим обе части неравенства на used и получим $(1 + \\text{rate})^n \\ge \\text{total}/\\text{used}$. Неизвестное n стоит в показателе степени, и достать его оттуда помогает [[csmath.logarithm|логарифм]]. Напомним, что логарифм числа x — это показатель, в который нужно возвести основание, чтобы получить x, а натуральный логарифм ln берёт основанием число e ≈ 2,718. Из урока «Экспонента и логарифм» нам понадобится одно правило: логарифм степени равен показателю, умноженному на логарифм основания, то есть $\\ln(a^n) = n \\ln a$. Например, $\\ln(1{,}08^2) = 2 \\ln 1{,}08$.\n\nТеперь возьмём ln от обеих частей неравенства. Логарифм растёт вместе с числом, поэтому знак ≥ сохраняется: $\\ln((1 + \\text{rate})^n) \\ge \\ln(\\text{total}/\\text{used})$. По правилу логарифма степени левая часть равна $n \\ln(1 + \\text{rate})$. Число $\\ln(1 + \\text{rate})$ положительно, потому что 1 + rate больше единицы, поэтому на него можно разделить обе части, не меняя знака: $n \\ge \\ln(\\text{total}/\\text{used}) / \\ln(1 + \\text{rate})$. Для рабочей задачи получается $n \\ge \\ln 8{,}333 / \\ln 1{,}08 \\approx 27{,}6$, а наименьшее целое число, которое не меньше 27,6, равно 28. Такое округление называют округлением вверх.\n\nВ Python натуральный логарифм ln записывается как `math.log`, а округление вверх как `math.ceil`. Обе функции входят в стандартный модуль `math`, и программа может ими пользоваться только после строки `import math`. Если написать просто `log(...)`, Python остановится с ошибкой NameError, потому что имени `log` без модуля он не знает. Есть одна тонкость: когда частное логарифмов оказывается целым числом, ошибка округления может сдвинуть его на волосок вверх или вниз. Проверка это учитывает и в таком случае принимает оба соседних ответа.',
      'The loop takes as many steps as the answer has months, and for slow growth there can be several thousand steps. The formula gives the answer at once, and it can be derived in three steps.\n\nAfter n months the volume is $\\text{used} \\cdot (1 + \\text{rate})^n$, and we need the smallest whole n for which this volume is at least total. First divide both sides of the inequality by used to get $(1 + \\text{rate})^n \\ge \\text{total}/\\text{used}$. The unknown n sits in the exponent, and the [[csmath.logarithm|logarithm]] gets it out of there. Recall that the logarithm of a number x is the exponent to which the base must be raised to give x, and the natural logarithm ln has the number e ≈ 2.718 as its base. We need one rule from the lesson «Exponential and logarithm»: the logarithm of a power equals the exponent times the logarithm of the base, that is $\\ln(a^n) = n \\ln a$. For example, $\\ln(1.08^2) = 2 \\ln 1.08$.\n\nNow take ln of both sides of the inequality. The logarithm grows together with the number, so the sign ≥ stays: $\\ln((1 + \\text{rate})^n) \\ge \\ln(\\text{total}/\\text{used})$. By the rule for the logarithm of a power the left side equals $n \\ln(1 + \\text{rate})$. The number $\\ln(1 + \\text{rate})$ is positive because 1 + rate is greater than one, so both sides can be divided by it without changing the sign: $n \\ge \\ln(\\text{total}/\\text{used}) / \\ln(1 + \\text{rate})$. For the module problem this gives $n \\ge \\ln 8.333 / \\ln 1.08 \\approx 27.6$, and the smallest whole number that is not below 27.6 is 28. This kind of rounding is called rounding up.\n\nIn Python the natural logarithm ln is written `math.log`, and rounding up is `math.ceil`. Both functions belong to the standard module `math`, and a program can use them only after the line `import math`. If you write just `log(...)`, Python stops with a NameError, because it does not know the name `log` without the module. There is one subtlety: when the quotient of logarithms is a whole number, rounding error may shift it a hair up or down. The check allows for this and in that case accepts both neighbouring answers.',
      'explain',
    ),
    code('formula-b', LAB_FORMULA_BEGINNER, { levels: ['beginner'], step: 'practice' }),
    code('formula-x', LAB_FORMULA_EXPERIENCED, { levels: ['intermediate', 'experienced'], step: 'practice' }),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m00.final',
  block: 'csmath',
  title: bi('Итог модуля 0', 'Module 0 summary'),
  summary: bi('В уроке пять вопросов по всему модулю и переход к экзамену.', 'Five questions on the whole module and the way to the exam.'),
  introduces: [],
  uses: ['csmath.logarithm', 'csmath.domain', 'csmath.sum-notation', 'csmath.floating-point', 'csmath.sine-cosine', 'csmath.exponent-growth'],
  tier: 'core',
  minutes: 15,
  math: true,
  sources: both(S.mcs, M0.e),
  sections: [
    text(
      'recap',
      'Модуль начался с вопроса, через сколько месяцев заполнится хранилище, и теперь вы отвечаете на него одной строкой: n = ⌈ln(total/used) / ln(1 + rate)⌉. По дороге появились числа, степени, функции и их графики, логарифм и число e, знаки ∑ и ∏, Python и то, как компьютер хранит числа. Пять вопросов ниже проверяют, что из этого осталось в памяти, а после них вас ждёт экзамен модуля.',
      'The module began with the question of how many months it takes the storage to fill up, and now you answer it with one line: n = ⌈ln(total/used) / ln(1 + rate)⌉. Along the way came numbers, powers, functions and their graphs, the logarithm and the number e, the ∑ and ∏ signs, Python and the way a computer stores numbers. The five questions below check what has stayed in memory; then comes the module exam.',
      'review',
    ),
    quiz('final-quiz', [
      math(
        'csmath.m00.final-traffic',
        bi('Число запросов к сервису удваивается каждые 3 месяца. Через сколько месяцев оно вырастет в 1000 раз? Ответ дайте с точностью до десятых.', 'The number of requests to a service doubles every 3 months. In how many months will it grow 1000 times? Give the answer to one decimal place.'),
        { type: 'number', value: '3*log(1000)/log(2)', tol: { abs: 0.05 }, mistakes: [{ id: 'no-three', answer: 'log(1000)/log(2)', why: bi('log₂ 1000 ≈ 9,97 — это число удвоений, а каждое занимает 3 месяца.', 'log₂ 1000 ≈ 9.97 is the number of doublings, and each takes 3 months.') }] },
        { concepts: ['csmath.logarithm', 'csmath.exponent-growth'] },
      ),
      math(
        'csmath.m00.final-domain',
        bi('Найдите область определения функции $f(x) = \\ln(x + 4)$. Запишите её промежутком.', 'Find the domain of $f(x) = \\ln(x + 4)$. Write it as an interval.'),
        { type: 'interval', value: '(-4, inf)', mistakes: [{ id: 'closed', answer: '[-4, inf)', why: bi('ln 0 не определён: логарифм берут только от положительного числа, поэтому −4 не входит.', 'ln 0 is undefined: the logarithm is taken only of a positive number, so −4 is not included.') }] },
        { concepts: ['csmath.domain', 'csmath.natural-log'] },
      ),
      math(
        'csmath.m00.final-sum',
        bi('Вычислите $\\sum_{i=1}^{4} (-1)^i \\, i^2$.', 'Compute $\\sum_{i=1}^{4} (-1)^i \\, i^2$.'),
        { type: 'number', value: '10', exact: true, mistakes: [{ id: 'no-sign', answer: '30', why: bi('Множитель (−1)ⁱ меняет знак у нечётных i: −1 + 4 − 9 + 16.', 'The factor (−1)ⁱ flips the sign for odd i: −1 + 4 − 9 + 16.') }] },
        { concepts: ['csmath.sum-notation'] },
      ),
      mcq(
        'csmath.m00.final-float',
        bi('Программа проверяет `if total == 0.3:` после того, как сложила 0,1 и 0,2. Как исправить проверку?', 'A program checks `if total == 0.3:` after adding 0.1 and 0.2. How should the check be fixed?'),
        options(
          [bi('Сравнивать с допуском: `abs(total - 0.3) < 1e-9`', 'Compare with a tolerance: `abs(total - 0.3) < 1e-9`'), bi('Верно: сумма хранится с крошечной ошибкой, и сравнение с допуском считает равными числа, которые отличаются меньше чем на одну миллиардную.', 'Right: the sum is stored with a tiny error, and a comparison with a tolerance treats numbers that differ by less than a billionth as equal.')],
          [bi('Писать `0.30000000000000004` вместо `0.3`', 'Write `0.30000000000000004` instead of `0.3`'), bi('Это сработает только для этой суммы: при другом порядке сложения или других слагаемых ошибка будет другой.', 'This works only for this sum: with another order of addition or other terms the error is different.')],
          [bi('Проверку исправлять не нужно, она верна', 'The check needs no fixing; it is correct'), bi('0,1 и 0,2 хранятся с ошибкой, и сумма не совпадает с сохранённым 0,3, поэтому сравнение даёт `False`.', '0.1 and 0.2 are stored with an error, and the sum does not match the stored 0.3, so the comparison gives `False`.')],
        ),
        { concepts: ['csmath.floating-point'] },
      ),
      mcq(
        'csmath.m00.final-cos',
        bi('Точка окружности радиуса 1 повёрнута на угол 2π/3. Какой знак у её координат?', 'A point of the circle of radius 1 is turned by the angle 2π/3. What signs do its coordinates have?'),
        options(
          [bi('Косинус отрицателен, синус положителен', 'The cosine is negative and the sine positive'), bi('Верно: угол 2π/3 равен 120°, поэтому точка лежит левее вертикальной оси, где косинус отрицателен, и выше горизонтальной оси, где синус положителен.', 'Right: 2π/3 is 120°, so the point lies left of the vertical axis, where the cosine is negative, and above the horizontal axis, where the sine is positive.')],
          [bi('Оба положительны', 'Both are positive'), bi('Угол 2π/3 = 120° больше прямого, поэтому точка лежит левее вертикальной оси и косинус отрицателен.', '2π/3 = 120° is more than a right angle; the point is left of the vertical axis.')],
          [bi('Оба отрицательны', 'Both are negative'), bi('Оба отрицательны при углах от 180° до 270°, а точка на 120° лежит выше горизонтальной оси.', 'Both are negative for angles from 180° to 270°, while 120° is above the horizontal axis.')],
        ),
        { concepts: ['csmath.sine-cosine'] },
      ),
    ]),
    {
        id: 'to-exam',
        kind: 'callout',
        tone: 'note',
        title: bi('Экзамен модуля 0', 'The module 0 exam'),
        body: bi('Экзамен проверяет то же, что задачник, но на новых задачах: решить показательное уравнение логарифмом, посчитать сумму по знаку ∑, найти область определения и написать короткую функцию на Python. Справочник курса открыт всё время экзамена. Проходной балл — 70 из 100, и два задания обязательны.', 'The exam checks the same as the problems book, but on new problems: solve an exponential equation with a logarithm, compute a sum by the ∑ sign, find a domain and write a short Python function. The course handbook is open for the whole exam. The pass mark is 70 out of 100, and two tasks are required.'),
        action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/csmath.exam.m00' },
    },
  ],
};

export const M00_PROOFS: ProofCase[] = [FIND_LOG, FIND_EXP, FIND_DOMAIN];
