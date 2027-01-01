// Lesson «Производящие функции» of module 9. It opens with a count the
// learner does by hand (ways to pay 4 with coins of 1 and 2), then shows the
// same count as a coefficient of a product of two series, defines generating
// functions, derives the generating function of the Fibonacci numbers and
// Binet's formula from it, and counts change with three kinds of coins.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { math, mcq, only, options, quiz, task, text } from '../shared';
import * as G from './problems/gen';

export const GENFUN: Lesson = {
  id: 'csmath.generating-functions',
  block: 'csmath',
  title: bi('Производящие функции', 'Generating functions'),
  summary: bi(
    'Вы считаете вручную, сколькими способами заплатить 4 монетами 1 и 2, и видите тот же ответ коэффициентом произведения двух рядов. Затем вы определяете производящие функции, выводите из производящей функции чисел Фибоначчи их формулу и считаете размен тремя видами монет.',
    'You count by hand in how many ways 4 can be paid with coins of 1 and 2, and see the same answer as a coefficient of a product of two series. Then you define generating functions, derive the formula of the Fibonacci numbers from their generating function and count change with three kinds of coins.',
  ),
  introduces: ['csmath.generating-function'],
  previews: ['csmath.series'],
  uses: ['csmath.geometric-series', 'csmath.recurrence', 'csmath.linear-recurrence', 'csmath.sum-rule', 'csmath.product-rule', 'csmath.stars-and-bars', 'csmath.python-calc'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Начнём с подсчёта, который проще сделать руками. Монеты бывают достоинством 1 и 2, монет каждого вида сколько угодно, и важно только, сколько монет каждого вида взято, а не порядок.',
      'Let us start with a count that is easier to do by hand. Coins have the values 1 and 2, there are as many coins of each kind as needed, and only how many coins of each kind are taken matters, not the order.',
      'hook',
    ),
    check('first', [
      math(
        'csmath.generating-functions.s0',
        bi('Сколькими способами можно заплатить 4 монетами достоинством 1 и 2?', 'In how many ways can 4 be paid with coins of values 1 and 2?'),
        { type: 'number', value: '3', exact: true, mistakes: [
          { id: 'ordered', answer: '5', why: bi('5 — число последовательностей монет, где 1 + 1 + 2 и 2 + 1 + 1 разные. Здесь порядок не важен: 1 + 1 + 1 + 1, 1 + 1 + 2 и 2 + 2.', '5 is the number of sequences of coins, where 1 + 1 + 2 and 2 + 1 + 1 differ. Here order does not matter: 1 + 1 + 1 + 1, 1 + 1 + 2 and 2 + 2.') },
          { id: 'two', answer: '2', why: bi('Забыт способ из одних единиц или из одних двоек. Переберите, сколько двоек взято: 0, 1 или 2.', 'A way of ones only or of twos only is missing. Go through how many twos are taken: 0, 1 or 2.') },
        ] },
        { concepts: ['csmath.sum-rule'] },
      ),
    ]),
    text(
      'what',
      'Способов три: 1 + 1 + 1 + 1, 1 + 1 + 2 и 2 + 2. Теперь тот же подсчёт другим способом. Запишем все возможные суммы из одних единиц рядом\n\n1 + x + x² + x³ + x⁴ + …,\n\nгде xᵏ означает «единицами набрано k». Суммы из одних двоек запишем рядом 1 + x² + x⁴ + … Перемножим два ряда. Каждое слагаемое произведения — это xⁱ из первого ряда, умноженное на xʲ из второго, то есть выбор «единицами i, двойками j», и оно равно xⁱ⁺ʲ. Поэтому коэффициент при x⁴ в произведении равен числу способов набрать 4: x⁴·1, x²·x² и 1·x⁴, всего 3.\n\nРяд a₀ + a₁x + a₂x² + …, в котором последовательность a₀, a₁, a₂, … записана коэффициентами, называют её **[[csmath.generating-function|производящей функцией]]**. x здесь — только место для коэффициента, числа в него не подставляют. Произведение производящих функций отвечает выбору «одно из первого набора и одно из второго», сумма — выбору «одно из двух наборов».\n\nРяд из одних единиц можно записать коротко. Из формулы суммы степеней (1 − x)(1 + x + … + xⁿ) = 1 − xⁿ⁺¹, и если не обрывать ряд, получится\n\n1 + x + x² + x³ + … = 1/(1 − x).\n\nТак же 1 + x² + x⁴ + … = 1/(1 − x²), и способы заплатить n монетами 1 и 2 — коэффициенты 1/((1 − x)(1 − x²)). А коэффициент при xᵏ в 1/(1 − x)ᵐ — это число способов разложить k одинаковых шаров по m коробкам, то есть C(k + m − 1, m − 1).',
      'There are three ways: 1 + 1 + 1 + 1, 1 + 1 + 2 and 2 + 2. Now the same count another way. Write all possible sums made of ones as the series\n\n1 + x + x² + x³ + x⁴ + …,\n\nwhere xᵏ means “k paid with ones”. Write the sums made of twos as the series 1 + x² + x⁴ + … Multiply the two series. Every term of the product is xⁱ from the first series times xʲ from the second, that is the choice “i with ones, j with twos”, and it equals xⁱ⁺ʲ. So the coefficient of x⁴ in the product is the number of ways to make 4: x⁴·1, x²·x² and 1·x⁴, 3 in all.\n\nA series a₀ + a₁x + a₂x² + … in which the sequence a₀, a₁, a₂, … is written as coefficients is called its **[[csmath.generating-function|generating function]]**. Here x is only a place for a coefficient, and no numbers are substituted for it. The product of generating functions matches the choice “one from the first set and one from the second”, and the sum matches the choice “one from either of two sets”.\n\nThe series of ones can be written briefly. From the formula of the sum of powers, (1 − x)(1 + x + … + xⁿ) = 1 − xⁿ⁺¹, and if the series is not cut off, we get\n\n1 + x + x² + x³ + … = 1/(1 − x).\n\nLikewise 1 + x² + x⁴ + … = 1/(1 − x²), and the ways to pay n with coins of 1 and 2 are the coefficients of 1/((1 − x)(1 − x²)). And the coefficient of xᵏ in 1/(1 − x)ᵐ is the number of ways to put k identical balls into m boxes, that is C(k + m − 1, m − 1).',
    ),
    task({ id: 'coins', title: bi('Размен', 'Change'), prompt: bi('Сколькими способами можно заплатить {S} монетами достоинством {coins}, если монет каждого вида сколько угодно, а порядок не важен?', 'In how many ways can {S} be paid with coins of values {coins} if there are as many coins of each kind as needed and order does not matter?'), gen: G.coins }),
    text(
      'fibonacci',
      'Производящие функции решают и рекуррентности. Пусть F(x) = F₀ + F₁x + F₂x² + … — производящая функция чисел Фибоначчи, F₀ = 0, F₁ = 1 и Fₙ = Fₙ₋₁ + Fₙ₋₂. Сдвинем ряд на одну и на две позиции и вычтем:\n\nF(x) − x·F(x) − x²·F(x).\n\nПри xⁿ с n ≥ 2 стоит Fₙ − Fₙ₋₁ − Fₙ₋₂ = 0, при x стоит F₁ − F₀ = 1, свободный член равен F₀ = 0. Остаётся одно x:\n\n(1 − x − x²)·F(x) = x,\nF(x) = x/(1 − x − x²).\n\nЗнаменатель раскладывается на множители (1 − φx)(1 − ψx), где φ и ψ — корни характеристического уравнения r² = r + 1. Дробь разбивается на две простые:\n\nx/((1 − φx)(1 − ψx)) = (1/(1 − φx) − 1/(1 − ψx))/√5,\n\nпотому что φ − ψ = √5. Каждая простая дробь — ряд степеней: 1/(1 − φx) = 1 + φx + φ²x² + … Сравнивая коэффициенты при xⁿ, получаем ту же формулу Бине Fₙ = (φⁿ − ψⁿ)/√5, но без догадки о решениях вида rⁿ: производящая функция сама показала, какие степени нужны.',
      'Generating functions solve recurrences too. Let F(x) = F₀ + F₁x + F₂x² + … be the generating function of the Fibonacci numbers, F₀ = 0, F₁ = 1 and Fₙ = Fₙ₋₁ + Fₙ₋₂. Shift the series by one and by two places and subtract:\n\nF(x) − x·F(x) − x²·F(x).\n\nAt xⁿ with n ≥ 2 stands Fₙ − Fₙ₋₁ − Fₙ₋₂ = 0, at x stands F₁ − F₀ = 1, and the constant term is F₀ = 0. One x remains:\n\n(1 − x − x²)·F(x) = x,\nF(x) = x/(1 − x − x²).\n\nThe denominator factors as (1 − φx)(1 − ψx), where φ and ψ are the roots of the characteristic equation r² = r + 1. The fraction splits into two simple ones:\n\nx/((1 − φx)(1 − ψx)) = (1/(1 − φx) − 1/(1 − ψx))/√5,\n\nbecause φ − ψ = √5. Each simple fraction is a series of powers: 1/(1 − φx) = 1 + φx + φ²x² + … Comparing the coefficients of xⁿ gives the same Binet formula Fₙ = (φⁿ − ψⁿ)/√5, but without guessing solutions of the form rⁿ: the generating function itself showed which powers are needed.',
    ),
    task({ id: 'fibcoef', title: bi('Коэффициент ряда', 'A coefficient of a series'), prompt: bi('Найдите коэффициент при x{kUp} в ряде 1/(1 − x − x²) = 1 + x + 2x² + 3x³ + …', 'Find the coefficient of x{kUp} in the series 1/(1 − x − x²) = 1 + x + 2x² + 3x³ + …'), gen: G.fibCoef }),
    task({ id: 'twogeom', title: bi('Произведение двух рядов', 'A product of two series'), prompt: bi('Найдите коэффициент при x{kUp} в 1/((1 − {a}x)(1 − {b}x)).', 'Find the coefficient of x{kUp} in 1/((1 − {a}x)(1 − {b}x)).'), gen: G.twoGeom }),
    ...only(
      ['experienced'],
      text(
        'python',
        'Коэффициенты произведения рядов удобно считать списками. Список `ways` длины S + 1 хранит коэффициенты; умножение на ряд монеты c — это цикл `for s in range(c, S + 1): ways[s] += ways[s - c]`. После трёх таких циклов для монет 1, 2 и 5 элемент `ways[S]` равен числу способов заплатить S. Если цикл по монетам поставить внутрь цикла по суммам, получится число последовательностей, где порядок важен: другое произведение и другой ответ.',
        'The coefficients of a product of series are easy to compute with lists. A list `ways` of length S + 1 holds the coefficients; multiplying by the series of a coin c is the loop `for s in range(c, S + 1): ways[s] += ways[s - c]`. After three such loops for coins 1, 2 and 5 the item `ways[S]` is the number of ways to pay S. If the loop over coins is put inside the loop over sums, it counts sequences where order matters: a different product and a different answer.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.generating-functions.exit',
        bi('Почему число способов заплатить n монетами 1, 2 и 5 — коэффициент при xⁿ в 1/((1 − x)(1 − x²)(1 − x⁵))?', 'Why is the number of ways to pay n with coins 1, 2 and 5 the coefficient of xⁿ in 1/((1 − x)(1 − x²)(1 − x⁵))?'),
        options(
          [bi('Каждое слагаемое произведения — выбор суммы для каждого вида монет, и степени x складываются в общую сумму', 'Every term of the product is a choice of an amount for each kind of coin, and the powers of x add up to the total'), bi('Множитель 1/(1 − x⁵) = 1 + x⁵ + x¹⁰ + … перечисляет суммы, набранные пятёрками, и так для каждого вида.', 'The factor 1/(1 − x⁵) = 1 + x⁵ + x¹⁰ + … lists the amounts made with fives, and so for each kind.')],
          [bi('Потому что 1/(1 − x) = 1 + x + x² + … при x = 1', 'Because 1/(1 − x) = 1 + x + x² + … at x = 1'), bi('Числа в x не подставляют, а при x = 1 ряд и не сходится.', 'No numbers are substituted for x, and at x = 1 the series does not even converge.')],
          [bi('Это совпадение, верное только для маленьких n', 'It is a coincidence that holds only for small n'), bi('Это верно для каждого n: так устроено умножение рядов.', 'It holds for every n: this is how multiplication of series works.')],
        ),
        { concepts: ['csmath.generating-function'] },
      ),
    ]),
  ],
};
