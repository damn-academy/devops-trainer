// Lesson 0.6 «Python как калькулятор» (csmath.python-calculator): the
// subset of Python the course labs use, on three examples of the module
// (growth by a factor, a sum by ∑, a logarithm to any base). Editors run on
// the shared code runner, as in csintro.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { code, howto, mcq, options, quiz, text } from '../shared';
import { check } from './kit';
import { PY_GROWTH, PY_LOG, PY_PLAY, PY_SUM } from './tasks';

export const PYTHON_CALCULATOR: Lesson = {
  id: 'csmath.python-calculator',
  block: 'csmath',
  title: bi('Python как калькулятор', 'Python as a calculator'),
  summary: bi(
    'Урок знакомит с тем подмножеством Python, на котором написаны лабораторные работы курса: с переменными, арифметикой, возведением в степень `**`, модулем `math`, циклом `for` и функциями. Вы пересчитаете на Python рабочую задачу модуля, сумму по знаку ∑ и логарифм по любому основанию.',
    'The lesson introduces the subset of Python the course labs are written in: variables, arithmetic, the power operator `**`, the `math` module, the `for` loop and functions. You recompute in Python the working problem of the module, a sum by the ∑ sign and a logarithm to any base.',
  ),
  introduces: ['csmath.python-calc'],
  uses: ['csmath.power', 'csmath.logarithm', 'csmath.natural-log', 'csmath.sum-notation', 'csmath.exponent-growth', 'csmath.function'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.pythonTutorial, S.pythonMath),
  sections: [
    text(
      'hook',
      'Рабочую задачу модуля вы уже решили на бумаге: хранилище заполнится через 28 месяцев. Пересчитывать её для каждого нового прироста вручную скучно, а в лабораторных работах курса формулы придётся проверять на тысячах входов. Для этого нужен [[csmath.python-calc|Python как калькулятор]]: небольшая часть языка, которой хватает для всех расчётов курса. Ниже приведена программа, которая решает рабочую задачу; запустите её.',
      'You have already solved the working problem of the module on paper: the storage fills up in 28 months. Recomputing it by hand for every new growth rate is dull, and in the course labs formulas must be checked on thousands of inputs. For that you need [[csmath.python-calc|Python as a calculator]]: a small part of the language that is enough for every computation in the course. Below is a program that computes the working problem; run it.',
      'hook',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет программу и показывает в панели под редактором всё, что она напечатала. У заданий есть кнопка «Проверить»: она запускает вашу функцию на примерах из условия и на скрытых входах и объясняет, что не совпало. Код сохраняется в браузере, а кнопка «Сбросить» возвращает исходный текст.',
      'The Run button runs the program and shows what it printed in the panel under the editor. Tasks have a Check button: it runs your function on the examples from the task and on hidden inputs and explains what did not match. The code is saved in the browser, and the Reset button brings back the original text.',
    ),
    code('play', PY_PLAY, { step: 'hook' }),
    text(
      'basics',
      'В программе используются пять приёмов, и других в лабораторных работах почти не понадобится. Строка `used = 1.2` создаёт переменную: имя, под которым хранится число. Дробную часть Python отделяет точкой, а не запятой. Знаки `+ - * /` работают как на калькуляторе, а `**` возводит в степень: `rate ** 12` — это 1,08¹². Строка `import math` подключает модуль с математическими функциями: `math.log(x)` вычисляет натуральный логарифм, `math.log(x, b)` вычисляет логарифм по основанию b, `math.sqrt(x)` извлекает квадратный корень, а `math.e` хранит число e. Всё, что стоит после знака `#`, считается комментарием, и Python его не выполняет.\n\nЧтобы посчитать то же самое для другого объёма, удобно завернуть формулу в функцию. Строка `def volume(used, rate, months):` объявляет функцию с тремя входами, а `return` отдаёт её выход. Функция в Python устроена как машина из урока «Функция как машина и её график»: у неё есть вход, правило и выход.',
      'The program uses five devices, and the labs need hardly any others. The line `used = 1.2` creates a variable: a name under which a number is stored. Python separates the fractional part with a point, not a comma. The signs `+ - * /` work as on a calculator, and `**` raises to a power: `rate ** 12` is 1.08¹². The line `import math` brings in the module of mathematical functions: `math.log(x)` is the natural logarithm, `math.log(x, b)` the logarithm to base b, `math.sqrt(x)` the square root, and `math.e` the number e. Everything after the `#` sign is a comment, and Python does not run it.\n\nTo compute the same for another volume, it is convenient to wrap the formula in a function. The line `def volume(used, rate, months):` declares a function with three inputs, and `return` gives back its output. A function in Python is the same machine as in the lesson “The function as a machine and its graph”: an input, a rule, an output.',
    ),
    code('growth', PY_GROWTH),
    text(
      'loop',
      'Сумму по знаку ∑ Python считает циклом `for`. Запись `for i in range(1, n + 1):` по очереди присваивает переменной i значения 1, 2, …, n и для каждого выполняет строки с отступом под ней. Это прямой перевод записи $\\sum_{i=1}^{n}$: `range(1, n + 1)` перечисляет значения индекса, а тело цикла прибавляет очередное слагаемое к накопленной сумме. Обратите внимание на `n + 1`: `range` не включает свой правый конец, и `range(1, n)` остановится на n − 1.',
      'Python computes a sum by the ∑ sign with a `for` loop. The line `for i in range(1, n + 1):` gives the variable i the values 1, 2, …, n in turn and for each runs the indented lines below it. It is a direct translation of $\\sum_{i=1}^{n}$: `range(1, n + 1)` lists the values of the index, and the loop body adds the next term to the running total. Note the `n + 1`: `range` does not include its right end, and `range(1, n)` stops at n − 1.',
    ),
    check('range-check', [
      mcq(
        'csmath.python-calculator.range',
        bi('Какие значения пробегает i в цикле `for i in range(2, 6):`?', 'Which values does i take in the loop `for i in range(2, 6):`?'),
        options(
          '2, 3, 4, 5',
          ['2, 3, 4, 5, 6', bi('Правый конец `range` не входит: цикл останавливается перед 6.', 'The right end of `range` is not included: the loop stops before 6.')],
          ['3, 4, 5, 6', bi('Левый конец входит: первое значение i равно 2.', 'The left end is included: the first value of i is 2.')],
        ),
      ),
    ]),
    code('sum', PY_SUM),
    text(
      'log-text',
      'Последний пример возвращает к логарифмам. В Python есть `math.log2` и `math.log10`, а логарифм по любому основанию b получается делением натуральных логарифмов: $\\log_b x = \\ln x / \\ln b$. Это та же формула замены основания, что и в уроке «Экспонента и логарифм», только вместо log₁₀ стоит ln: основание, через которое считают, может быть любым, если оно одно и то же в числителе и знаменателе.',
      'The last example returns to logarithms. Python has `math.log2` and `math.log10`, and the logarithm to any base b is a quotient of natural logarithms: $\\log_b x = \\ln x / \\ln b$. It is the same change-of-base formula as in the lesson “Exponential and logarithm”, only with ln in place of log₁₀: the base you compute through can be any, as long as it is the same in the numerator and the denominator.',
    ),
    code('log', PY_LOG),
    quiz('exit', [
      mcq(
        'csmath.python-calculator.exit-power',
        bi('Что вернёт выражение `2 ** 10` в Python?', 'What does the expression `2 ** 10` return in Python?'),
        options('1024', ['20', bi('`**` — возведение в степень, а не умножение: 2¹⁰ = 1024.', '`**` is raising to a power, not multiplication: 2¹⁰ = 1024.')], ['100', bi('Число 100 равно 10², а здесь основание 2 и показатель 10.', 'That is 10², but here the base is 2 and the exponent 10.')]),
        { concepts: ['csmath.python-calc'] },
      ),
      mcq(
        'csmath.python-calculator.exit-next',
        bi('Python печатает `0.1 + 0.2` как `0.30000000000000004`. Следующий урок объяснит почему. Как вы думаете, где возникает лишняя четвёрка?', 'Python prints `0.1 + 0.2` as `0.30000000000000004`. The next lesson explains why. Where do you think the stray 4 comes from?'),
        options(
          [bi('Числа хранятся неточно', 'The numbers are stored inexactly'), bi('Компьютер хранит 0,1 и 0,2 не точно, а в виде ближайших чисел, которые он может записать.', 'The computer stores 0.1 and 0.2 not exactly but as the nearest numbers it can write.')],
          [bi('В Python ошибка в сложении', 'Python has a bug in addition'), bi('Сложение работает правильно; неточны уже сами слагаемые, сохранённые в памяти.', 'Addition works correctly; the stored terms themselves are already inexact.')],
          [bi('Компьютер случайно добавляет шум к результату', 'The computer adds random noise to the result'), bi('Результат всегда один и тот же, случайности здесь нет.', 'The result is always the same; there is no randomness here.')],
        ),
      ),
    ]),
  ],
};
