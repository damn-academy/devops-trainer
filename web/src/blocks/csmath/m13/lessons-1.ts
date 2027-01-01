// Lessons 13.1–13.3 of module 13 «Векторы и пространства» (plan §5, module
// 13): a vector as an arrow and as a list with the model «вектор на
// плоскости», the span, independence and basis with the model «краски из
// двух векторов», and the dot product, length and angle with the model «тень
// вектора». The working problem of the module, product search by cosine,
// opens lesson 13.1 and comes back in 13.4 and in the final lesson.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { formula, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from './kit';
import { angleDeg, combo3, coords2, coords3, dimSpan, dot4, norm3, parallelK, perpK, shadowLen, unitVec } from './problems/vectors';
import { DISTRIB, PYTHAGORAS, SPAN_REDUNDANT } from './proofs';

const MOD = 'csmath.m13';

// ── 13.1 A vector as an arrow and as a list ──────────────────────────────

export const L131: Lesson = {
  id: 'csmath.vectors',
  block: 'csmath',
  title: bi('Вектор как стрелка и как список', 'A vector as an arrow and as a list'),
  summary: bi(
    'Вы узнаёте, почему поиск похожих товаров превращает каждый товар в список чисел, рисуете такие списки стрелками на плоскости, складываете их и умножаете на число и собираете из нескольких векторов новый — линейную комбинацию.',
    'You learn why the search for similar products turns every product into a list of numbers, draw such lists as arrows in the plane, add them and multiply them by numbers, and assemble a new vector from several — a linear combination.',
  ),
  introduces: ['csmath.vector', 'csmath.vector-ops', 'csmath.linear-combination'],
  uses: ['csmath.number-sets', 'csmath.cartesian-product', 'csmath.function'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M13.vmls, M13.essence),
  sections: [
    text(
      'hook',
      'Интернет-магазин хочет показывать под каждым товаром похожие. Покупатель смотрит на походный рюкзак, а внизу страницы должны появиться другие рюкзаки, а не кастрюли. Сравнивать названия бесполезно: «рюкзак туристический 40 л» и «заплечная сумка для походов» не имеют общих слов, хотя это почти одно и то же. Поэтому поиск устроен иначе. Отдельная программа читает описание, отзывы и историю покупок и выдаёт для каждого товара список из 300 чисел, и у похожих товаров эти списки оказываются похожими.',
      'An online shop wants to show similar products under each product. A customer looks at a hiking backpack, and the bottom of the page should show other backpacks, not saucepans. Comparing names is useless: “40 l touring backpack” and “rucksack for hikes” share no words, though they are almost the same thing. So the search works differently. A separate program reads the description, the reviews and the purchase history and produces a list of 300 numbers for every product, and similar products get similar lists.',
      'hook',
    ),
    model(
      'arrow',
      'csmath.m13.arrow',
      bi(
        'Тяните концы стрелок u и v мышью: точка встаёт только в узлы сетки. Ручки «Конец u: x», «Конец u: y», «Конец v: x» и «Конец v: y» делают то же с клавиатуры. Ручка «Число k» умножает u на k, переключатель «Сложить k·u и v» достраивает сумму по правилу параллелограмма. Щелчок по стрелке открывает карточку с объяснением. Переключатель «Сломать» моделирует ошибку в программе, которая умножает на число только первую координату.',
        'Drag the tips of the arrows u and v with the mouse: a point snaps only to grid nodes. The knobs “Tip of u: x”, “Tip of u: y”, “Tip of v: x” and “Tip of v: y” do the same from the keyboard. The knob “The number k” multiplies u by k, and the switch “Add k·u and v” builds the sum by the parallelogram rule. A click on an arrow opens a card with an explanation. The Break it switch models a bug in a program that multiplies only the first coordinate by the number.',
      ),
      bi('На модели сумма получалась сложением координат, а умножение на число растягивало стрелку, не меняя её прямой. В тексте ниже то же записано формулами.', 'On the model the sum came from adding coordinates, and multiplying by a number stretched the arrow without leaving its line. The text below writes the same as formulas.'),
    ),
    text(
      'hook-more',
      'Но что значит «похожие списки»? Поиск отвечает на это одним числом, которое называет косинусом угла между списками, и выбирает товары, у которых это число ближе всего к единице. Угол между стрелками на чертеже понятен, а угол между двумя наборами по 300 чисел звучит как бессмыслица. Модуль объясняет, откуда этот угол берётся и почему поиск сравнивает его, а не, скажем, разность чисел. В последнем уроке модуля вы посчитаете такое сходство сами. Начинается всё с того, что список чисел можно нарисовать.',
      'But what does “similar lists” mean? The search answers with a single number, which it calls the cosine of the angle between the lists, and picks the products for which this number is closest to one. An angle between arrows on a drawing is clear, while an angle between two sets of 300 numbers sounds like nonsense. The module explains where this angle comes from and why the search compares it rather than, say, the difference of the numbers. In the last lesson of the module you will compute such a similarity yourself. It all begins with the fact that a list of numbers can be drawn.',
    ),
    text(
      'vector',
      'Возьмём список из двух чисел, например $(2; 1)$. Его можно прочитать как указание: пройти 2 шага вправо и 1 шаг вверх. Если начать путь в начале координат, он закончится в точке $(2; 1)$, и путь удобно нарисовать стрелкой от начала к этой точке. Упорядоченный список чисел, который можно рисовать стрелкой, называют [[csmath.vector|вектором]], а сами числа — его координатами. Порядок важен: $(2; 1)$ и $(1; 2)$ — разные векторы, так же как разные пары декартова произведения.\n\nВектор из двух чисел — стрелка на плоскости, из трёх — стрелка в пространстве. Для списка из 300 чисел картинки уже нет, но правила счёта те же, что для двух и трёх координат. Поэтому всё, что видно на плоскости, переносится на длинные списки, и этим модуль пользуется постоянно: смотрит на картинку в двух измерениях, а считает в трёхстах. Множество всех векторов из $n$ вещественных чисел обозначают $\\mathbb{R}^n$: это декартово произведение $n$ копий $\\mathbb{R}$. Векторы обычно обозначают строчными буквами $u$, $v$, $w$, а вектор из одних нулей называют нулевым и пишут $0$.',
      'Take a list of two numbers, for example $(2; 1)$. It can be read as an instruction: go 2 steps right and 1 step up. If the walk starts at the origin, it ends at the point $(2; 1)$, and the walk is convenient to draw as an arrow from the origin to this point. An ordered list of numbers that can be drawn as an arrow is called a [[csmath.vector|vector]], and the numbers are its coordinates. The order matters: $(2; 1)$ and $(1; 2)$ are different vectors, just as they are different pairs of a Cartesian product.\n\nA vector of two numbers is an arrow in the plane, of three numbers an arrow in space. For a list of 300 numbers there is no picture any more, but the rules of computation are the same as for two and three coordinates. So everything visible in the plane carries over to long lists, and the module uses this all the time: it looks at the picture in two coordinates and computes in three hundred. The set of all vectors of $n$ real numbers is written $\\mathbb{R}^n$: it is the Cartesian product of $n$ copies of $\\mathbb{R}$. Vectors are usually written with lowercase letters $u$, $v$, $w$, and the vector of all zeros is called the zero vector and written $0$.',
      'explain',
      bi('Список чисел как стрелка', 'A list of numbers as an arrow'),
    ),
    text(
      'look-intro',
      'Живая модель выше показывает два вектора на плоскости, u и v. Их концы можно тянуть мышью, и координаты в подписях меняются вместе со стрелками. Ручка «Число k» растягивает u: при k = 2 стрелка становится вдвое длиннее, при k = 0,5 вдвое короче.\n\nСначала потяните концы стрелок и убедитесь, что подписи повторяют координаты точки. Затем включите «Сложить k·u и v» и посмотрите, где окажется конец суммы; когда вы после этого сдвинете одну из стрелок, модель спросит, куда переедет конец новой суммы. После этого сделайте k отрицательным и посмотрите, куда повернётся стрелка.',
      'The living model above shows two vectors in the plane, u and v. You can drag their tips with the mouse, and the coordinates in the labels change with the arrows. The knob “The number k” stretches u: at k = 2 the arrow becomes twice as long, at k = 0.5 half as long.\n\nFirst drag the tips of the arrows and make sure the labels repeat the coordinates of the point. Then turn on “Add k·u and v” and see where the tip of the sum lands; when you move one of the arrows after that, the model will ask where the tip of the new sum will go. After that make k negative and see where the arrow turns.',
      'look',
    ),
    text(
      'ops',
      'Модель делала с векторами два действия, и оба работают по координатам. Чтобы сложить векторы, складывают их координаты по порядку: $(2; 1) + (1; 3) = (3; 4)$. На картинке это значит пройти сначала по $u$, а потом от его конца по $v$; если достроить параллелограмм на $u$ и $v$, сумма окажется его диагональю. Чтобы умножить вектор на число $k$, умножают на $k$ каждую координату: $2 \\cdot (2; 1) = (4; 2)$. Стрелка остаётся на той же прямой через начало координат и растягивается в $|k|$ раз, а при отрицательном $k$ разворачивается в обратную сторону. Эти два действия называют [[csmath.vector-ops|сложением векторов и умножением на число]].\n\nСложение векторов подчиняется тем же законам, что и сложение чисел, потому что выполняется над числами по отдельности: $u + v = v + u$, $(u + v) + w = u + (v + w)$, $u + 0 = u$. У каждого вектора есть противоположный $-u = (-1) \\cdot u$, и $u + (-u) = 0$. Разность $v - u$ — это вектор, который ведёт из конца $u$ в конец $v$: если пройти по $u$, а потом по $v - u$, придёте туда же, куда ведёт $v$. Сломанная программа на модели умножала только первую координату, и стрелка сходила со своей прямой: умножение на число обязано действовать на все координаты сразу.',
      'The model did two things with vectors, and both work coordinate by coordinate. To add vectors, add their coordinates in order: $(2; 1) + (1; 3) = (3; 4)$. In the picture this means going first along $u$ and then from its tip along $v$; if you complete the parallelogram on $u$ and $v$, the sum is its diagonal. To multiply a vector by a number $k$, multiply each coordinate by $k$: $2 \\cdot (2; 1) = (4; 2)$. The arrow stays on the same line through the origin and is stretched $|k|$ times, and with a negative $k$ it turns to the opposite direction. These two actions are called [[csmath.vector-ops|vector addition and scaling]].\n\nVector addition obeys the same laws as addition of numbers, because it is done on the numbers one by one: $u + v = v + u$, $(u + v) + w = u + (v + w)$, $u + 0 = u$. Every vector has an opposite $-u = (-1) \\cdot u$, and $u + (-u) = 0$. The difference $v - u$ is the vector leading from the tip of $u$ to the tip of $v$: if you go along $u$ and then along $v - u$, you arrive where $v$ leads. The broken program on the model multiplied only the first coordinate, and the arrow left its line: scaling must act on all coordinates at once.',
      'explain',
      bi('Действия с векторами', 'Operations on vectors'),
    ),
    formula('ops-f', '(u_1, \\dots, u_n) + (v_1, \\dots, v_n) = (u_1 + v_1, \\dots, u_n + v_n), \\qquad k \\cdot (u_1, \\dots, u_n) = (k u_1, \\dots, k u_n)', bi('Оба действия выполняются по координатам, поэтому работают для списков любой длины', 'Both actions work coordinate by coordinate, so they work for lists of any length')),
    text(
      'combo',
      'Из двух действий складывается главное понятие модуля. Возьмём векторы $u$ и $v$ и числа $a$ и $b$, умножим $u$ на $a$, $v$ на $b$ и сложим. Получится вектор $au + bv$, который называют [[csmath.linear-combination|линейной комбинацией]] векторов $u$ и $v$ с коэффициентами $a$ и $b$. Так же строится комбинация любого числа векторов: $a_1 v_1 + a_2 v_2 + \\dots + a_k v_k$.\n\nВ задаче о товарах линейные комбинации появляются сами собой. Если у товаров есть векторы, то «средний» вектор корзины из рюкзака и палатки — это $\\tfrac12 u + \\tfrac12 v$, комбинация с коэффициентами по половине. Его можно сравнить со всеми товарами и предложить покупателю то, что подходит к корзине целиком.',
      'The main notion of the module is built from the two actions. Take vectors $u$ and $v$ and numbers $a$ and $b$, multiply $u$ by $a$ and $v$ by $b$, and add. The result is the vector $au + bv$, called a [[csmath.linear-combination|linear combination]] of the vectors $u$ and $v$ with coefficients $a$ and $b$. A combination of any number of vectors is built the same way: $a_1 v_1 + a_2 v_2 + \\dots + a_k v_k$.\n\nIn the product task linear combinations appear on their own. If products have vectors, then the “average” vector of a basket with a backpack and a tent is $\\tfrac12 u + \\tfrac12 v$, a combination with coefficients of one half each. It can be compared with all products, and the customer can be offered what suits the whole basket.',
      'explain',
      bi('Линейная комбинация', 'A linear combination'),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nПусть $u = (1, -2, 3)$ и $v = (4, 0, -1)$, и нужно найти $2u - 3v$.\n\nСначала умножим: $2u = (2, -4, 6)$ и $3v = (12, 0, -3)$.\n\nЗатем вычтем по координатам: $2u - 3v = (2 - 12, -4 - 0, 6 - (-3)) = (-10, -4, 9)$.\n\nЧаще всего ошибаются в последней координате: вычесть $-3$ — значит прибавить 3.',
        'Let us work through an example in full.\n\nLet $u = (1, -2, 3)$ and $v = (4, 0, -1)$, and find $2u - 3v$.\n\nFirst multiply: $2u = (2, -4, 6)$ and $3v = (12, 0, -3)$.\n\nThen subtract coordinate by coordinate: $2u - 3v = (2 - 12, -4 - 0, 6 - (-3)) = (-10, -4, 9)$.\n\nThe most common mistake is in the last coordinate: subtracting $-3$ means adding 3.',
      ),
    ),
    check('worked-why', [
      mcq(
        `${MOD}.q.scale-line`,
        bi('Почему вектор 3u лежит на той же прямой через начало координат, что и u?', 'Why does the vector 3u lie on the same line through the origin as u?'),
        options(
          [bi('Все его координаты в 3 раза больше, поэтому отношение координат то же', 'All its coordinates are 3 times larger, so the ratio of coordinates is the same'), bi('Точки (x; y) и (3x; 3y) лежат на одной прямой через начало, потому что их координаты пропорциональны.', 'The points (x; y) and (3x; 3y) lie on one line through the origin, because their coordinates are proportional.')],
          [bi('Потому что к каждой координате прибавили 3', 'Because 3 was added to every coordinate'), bi('Умножение на число не прибавляет, а умножает: к координатам (2; 1) прибавление 3 дало бы (5; 4), а это другая прямая.', 'Scaling multiplies, it does not add: adding 3 to the coordinates of (2; 1) would give (5; 4), which is another line.')],
          [bi('Это верно только для векторов с положительными координатами', 'This holds only for vectors with positive coordinates'), bi('Знак координат не важен: 3·(−1; 2) = (−3; 6) лежит на той же прямой, что (−1; 2).', 'The signs of the coordinates do not matter: 3·(−1; 2) = (−3; 6) lies on the same line as (−1; 2).')],
        ),
        { concepts: ['csmath.vector-ops'] },
      ),
    ]),
    text('practice-intro', 'Теперь посчитайте сами. Первые две задачи проверяют действия по координатам, третья просит найти коэффициенты линейной комбинации на плоскости, а четвёртая повторяет разобранный пример с новыми числами при каждой попытке.', 'Now compute on your own. The first two tasks check the coordinate operations, the third asks for the coefficients of a linear combination in the plane, and the fourth repeats the worked example with new numbers on every attempt.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.sum`, prompt: bi('Найдите $u + v$ и $u - v$ для $u = (3, -1, 4)$ и $v = (-2, 5, 4)$. Запишите оба вектора в скобках через запятую: сначала сумму, потом разность, например $(1, 2, 3), (4, 5, 6)$.', 'Find $u + v$ and $u - v$ for $u = (3, -1, 4)$ and $v = (-2, 5, 4)$. Write both vectors in brackets separated by commas: first the sum, then the difference, for example $(1, 2, 3), (4, 5, 6)$.'), spec: { type: 'matrix', value: [['1', '4', '8'], ['5', '-6', '0']], mistakes: [{ id: 'swap', answer: '(5, -6, 0), (1, 4, 8)', why: bi('Векторы переставлены: первой идёт сумма.', 'The vectors are swapped: the sum comes first.') }, { id: 'vu', answer: '(1, 4, 8), (-5, 6, 0)', why: bi('Это v − u. Разность u − v получают, вычитая координаты v из координат u.', 'This is v − u. The difference u − v comes from subtracting the coordinates of v from those of u.') }] } }),
    task({ id: `${MOD}.t.midpoint`, prompt: bi('Корзина состоит из рюкзака с вектором $(4, 0, 2, -2)$ и палатки с вектором $(2, 6, 0, 4)$. Найдите «средний» вектор корзины $\\tfrac12 u + \\tfrac12 v$.', 'A basket holds a backpack with the vector $(4, 0, 2, -2)$ and a tent with the vector $(2, 6, 0, 4)$. Find the “average” vector of the basket $\\tfrac12 u + \\tfrac12 v$.'), spec: { type: 'vector', value: ['3', '3', '1', '1'], mistakes: [{ id: 'sum', answer: '(6, 6, 2, 2)', why: bi('Это сумма u + v; коэффициенты по ½ делят её пополам.', 'This is the sum u + v; the coefficients ½ halve it.') }] } }),
    task({ id: `${MOD}.t.coef2`, title: bi('Коэффициенты на плоскости', 'Coefficients in the plane'), prompt: bi('Даны {u} и {v}. Найдите числа $a$ и $b$, для которых $au + bv = $ {w}. Запишите пару $(a, b)$.', 'Given {u} and {v}. Find the numbers $a$ and $b$ with $au + bv = $ {w}. Write the pair $(a, b)$.'), gen: coords2 }),
    task({ id: `${MOD}.t.combo3`, title: bi('Линейная комбинация', 'A linear combination'), prompt: bi('Даны {u} и {v}. Найдите вектор {expr}.', 'Given {u} and {v}. Find the vector {expr}.'), gen: combo3 }),
    text(
      'proof-intro',
      'Законы действий с векторами следуют из законов для чисел, потому что каждое действие выполняется по координатам. Соберите одно такое доказательство: что умножение на число можно внести в скобки с суммой. Оно пригодится в следующем уроке, где комбинации придётся раскрывать и собирать заново.',
      'The laws of vector operations follow from the laws for numbers, because every action works coordinate by coordinate. Assemble one such proof: that a number can be multiplied into a bracketed sum. It will be useful in the next lesson, where combinations have to be expanded and collected again.',
      'explain',
    ),
    proof('distrib-proof', DISTRIB, bi('k(u + v) = ku + kv', 'k(u + v) = ku + kv'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-131`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Векторы $u = (1, 2)$ и $v = (3, -1)$. Найдите число $k$, при котором вектор $u + kv$ лежит на оси $x$, то есть его вторая координата равна нулю.', 'The vectors $u = (1, 2)$ and $v = (3, -1)$. Find the number $k$ for which the vector $u + kv$ lies on the $x$ axis, that is, its second coordinate is zero.'), spec: { type: 'number', value: '2', exact: true, mistakes: [{ id: 'sign', answer: '-2', why: bi('Вторая координата равна 2 − k, и она обращается в ноль при k = 2.', 'The second coordinate is 2 − k, and it vanishes at k = 2.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-131-neg`,
          bi('Что происходит со стрелкой вектора при умножении на −2?', 'What happens to the arrow of a vector when it is multiplied by −2?'),
          options(
            [bi('Она разворачивается в обратную сторону и становится вдвое длиннее', 'It turns to the opposite direction and becomes twice as long'), bi('Множитель −2 — это разворот (−1) и растяжение в 2 раза.', 'The factor −2 is a turn (−1) and a stretch by 2.')],
            [bi('Она становится вдвое короче', 'It becomes half as long'), bi('Вдвое короче её сделал бы множитель ½ или −½; множитель −2 растягивает.', 'The factor ½ or −½ would halve it; the factor −2 stretches.')],
            [bi('Она поворачивается на прямой угол', 'It turns through a right angle'), bi('Умножение на число оставляет стрелку на её прямой: координаты меняются в одно и то же число раз.', 'Scaling keeps the arrow on its line: the coordinates change by the same factor.')],
          ),
          { concepts: ['csmath.vector-ops'] },
        ),
        math(`${MOD}.q.exit-131-combo`, bi('Найдите $3u - v$ для $u = (2, -1)$ и $v = (5, 4)$.', 'Find $3u - v$ for $u = (2, -1)$ and $v = (5, 4)$.'), { type: 'vector', value: ['1', '-7'], mistakes: [{ id: 'sign', answer: '(1, 1)', why: bi('Вторая координата: 3·(−1) − 4 = −7.', 'The second coordinate: 3·(−1) − 4 = −7.') }] }, { concepts: ['csmath.linear-combination'] }),
        mcq(
          `${MOD}.q.exit-131-list`,
          bi('Зачем поиск товаров превращает описание в список из 300 чисел?', 'Why does product search turn a description into a list of 300 numbers?'),
          options(
            [bi('Списки можно сравнивать арифметикой, а слова описаний — нет', 'Lists can be compared with arithmetic, and the words of descriptions cannot'), bi('Похожим товарам программа даёт похожие списки, и сходство становится вычислением.', 'The program gives similar products similar lists, and similarity becomes a computation.')],
            [bi('Так описания занимают меньше места на диске', 'This way descriptions take less disk space'), bi('Цель не в экономии места: 300 чисел нужны, чтобы похожесть можно было посчитать.', 'The goal is not saving space: the 300 numbers are there so that similarity can be computed.')],
            [bi('Чтобы покупатель мог прочитать характеристики товара', 'So that the customer can read the product’s specifications'), bi('Эти числа не предназначены для чтения человеком; отдельное число обычно ничего не значит.', 'These numbers are not meant for people to read; a single number usually means nothing.')],
          ),
          { concepts: ['csmath.vector'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 13.2 Span, independence and basis ────────────────────────────────────

export const L132: Lesson = {
  id: 'csmath.span-basis',
  block: 'csmath',
  title: bi('Линейная оболочка, независимость и базис', 'Span, independence and basis'),
  summary: bi(
    'Вы смешиваете два вектора как две краски и видите, какую часть плоскости закрывают все их смеси, узнаёте, когда лишний вектор ничего не добавляет, и выбираете из векторов минимальный набор, через который выражается всё остальное.',
    'You mix two vectors like two paints and see which part of the plane all their mixes cover, learn when an extra vector adds nothing, and pick from the vectors a smallest set through which everything else is expressed.',
  ),
  introduces: ['csmath.span', 'csmath.linear-independence', 'csmath.basis', 'csmath.dimension'],
  uses: ['csmath.vector', 'csmath.vector-ops', 'csmath.linear-combination', 'csmath.set'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M13.vmls, M13.essence),
  sections: [
    text(
      'hook',
      'Художник смешивает краски. С одной синей краской он получает только оттенки синего, светлее или темнее. Добавив жёлтую, он получает зелёные, а если взять ещё и красную, палитра становится почти полной. Но если вторая краска — та же синяя, только погуще, нового цвета не появится, сколько её ни добавляй. С векторами происходит то же самое. Векторы — краски, коэффициенты — количество каждой краски, а линейная комбинация — смесь. Вопрос урока: какие смеси можно получить из данного набора векторов и какие векторы в наборе лишние.',
      'A painter mixes paints. With one blue paint he gets only shades of blue, lighter or darker. Adding yellow, he gets greens, and with red as well the palette becomes almost complete. But if the second paint is the same blue, only thicker, no new colour appears however much of it he adds. The same happens with vectors. Vectors are the paints, coefficients are the amount of each paint, and a linear combination is a mix. The question of the lesson is which mixes a given set of vectors can produce and which vectors of the set are superfluous.',
      'hook',
    ),
    model(
      'paint',
      'csmath.m13.paint',
      bi(
        'Тяните концы стрелок u и v мышью или меняйте ручки «Конец u: x», «Конец u: y», «Конец v: x» и «Конец v: y». Ручки a и b задают, сколько взять каждой краски. «Набрызгать ещё 60 смесей» добавляет случайные смеси, «Стереть краску» убирает их. Подпись в углу говорит, независимы ли векторы. Переключатель «Сломать» моделирует случай, когда вторая краска кончилась и вектор v стал нулевым.',
        'Drag the tips of the arrows u and v with the mouse or change the knobs “Tip of u: x”, “Tip of u: y”, “Tip of v: x” and “Tip of v: y”. The knobs a and b set how much of each paint to take. “Spray 60 more mixes” adds random mixes, and “Wipe the paint” removes them. The label in the corner says whether the vectors are independent. The Break it switch models the case when the second paint ran out and the vector v became zero.',
      ),
      bi('Точки заполняли то всю плоскость, то одну прямую. Ниже у этой фигуры появляется имя, а у разницы между двумя случаями — точное определение.', 'The dots filled the whole plane or a single line. Below, this shape gets a name, and the difference between the two cases gets an exact definition.'),
    ),
    text(
      'look-intro',
      'Живая модель выше показывает две краски, векторы u и v, и коричневую ломаную к их смеси a·u + b·v. Ручки a и b меняют количество каждой краски, а концы стрелок можно тянуть. Кнопка «Набрызгать ещё 60 смесей» ставит точки в шестьдесят случайных смесей сразу.\n\nСначала подберите a и b так, чтобы смесь попала в точку (4; 5). Модель открывается с уже набрызганными смесями: посмотрите, какую фигуру они заполняют. Затем нажмите «Стереть краску», поставьте u и v на одну прямую, например u = (1; 2) и v = (2; 4), и брызните снова: перед этим модель спросит, какую фигуру теперь заполнят точки.',
      'The living model above shows two paints, the vectors u and v, and a brown path to their mix a·u + b·v. The knobs a and b change the amount of each paint, and the tips of the arrows can be dragged. The button “Spray 60 more mixes” puts dots at sixty random mixes at once.\n\nFirst choose a and b so that the mix lands at the point (4; 5). The model opens with mixes already sprayed: look at the shape they fill. Then press “Wipe the paint”, put u and v on one line, for example u = (1; 2) and v = (2; 4), and spray again: before that the model will ask what shape the dots will fill now.',
      'look',
    ),
    text(
      'span',
      'Множество всех линейных комбинаций векторов $v_1, \\dots, v_k$ называют их [[csmath.span|линейной оболочкой]] и обозначают $\\operatorname{span}(v_1, \\dots, v_k)$. Модель закрашивала оболочку по кусочку: каждая точка — одна смесь, и чем больше точек, тем лучше видна фигура. Оболочка двух векторов плоскости, которые смотрят в разные стороны, — вся плоскость. Оболочка двух векторов на одной прямой — эта прямая. Оболочка нулевого вектора — одна точка, начало координат. Оболочка всегда проходит через начало, потому что смесь с нулевыми коэффициентами даёт нулевой вектор.\n\nСпросить, лежит ли вектор $w$ в оболочке $u$ и $v$, — значит спросить, найдутся ли числа $a$ и $b$, для которых $au + bv = w$. Каждая координата даёт одно уравнение на $a$ и $b$. На плоскости уравнений два, и, если $u$ и $v$ не лежат на одной прямой, решение есть для любого $w$. В пространстве уравнений три, а неизвестных два, поэтому решение есть не всегда: оболочка двух векторов пространства — плоскость, и векторы вне её не собираются.',
      'The set of all linear combinations of vectors $v_1, \\dots, v_k$ is called their [[csmath.span|span]] and written $\\operatorname{span}(v_1, \\dots, v_k)$. The model coloured the span piece by piece: every dot is one mix, and the more dots, the better the shape shows. The span of two vectors of the plane pointing in different directions is the whole plane. The span of two vectors on one line is that line. The span of the zero vector is one point, the origin. A span always passes through the origin, because the mix with zero coefficients gives the zero vector.\n\nAsking whether a vector $w$ lies in the span of $u$ and $v$ means asking whether there are numbers $a$ and $b$ with $au + bv = w$. Each coordinate gives one equation in $a$ and $b$. In the plane there are two equations, and if $u$ and $v$ are not on one line, there is a solution for every $w$. In space there are three equations and two unknowns, so a solution does not always exist: the span of two vectors in space is a plane, and vectors outside it cannot be assembled.',
      'explain',
      bi('Линейная оболочка', 'The span'),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример.\n\nЛежит ли $w = (5, 1, 7)$ в оболочке $u = (1, 1, 1)$ и $v = (2, -1, 3)$? Ищем $a$ и $b$ с $a(1, 1, 1) + b(2, -1, 3) = (5, 1, 7)$.\n\nКоординаты дают три равенства: $a + 2b = 5$, $a - b = 1$, $a + 3b = 7$.\n\nВычтем второе равенство из первого: $(a + 2b) - (a - b) = 3b = 5 - 1 = 4$, откуда $b = 4/3$ и $a = 7/3$.\n\nПодставим в третье: $7/3 + 4 = 19/3$, а не 7.\n\nТретье равенство не выполняется, значит, $w$ в оболочку не входит.\n\nЕсли бы третья координата $w$ была $19/3$, вектор лежал бы в оболочке с коэффициентами $7/3$ и $4/3$.',
        'Let us work an example.\n\nDoes $w = (5, 1, 7)$ lie in the span of $u = (1, 1, 1)$ and $v = (2, -1, 3)$? We look for $a$ and $b$ with $a(1, 1, 1) + b(2, -1, 3) = (5, 1, 7)$.\n\nThe coordinates give three equalities: $a + 2b = 5$, $a - b = 1$, $a + 3b = 7$.\n\nSubtract the second from the first: $(a + 2b) - (a - b) = 3b = 5 - 1 = 4$, so $b = 4/3$ and $a = 7/3$.\n\nSubstitute into the third: $7/3 + 4 = 19/3$, not 7.\n\nThe third equality fails, so $w$ is not in the span.\n\nIf the third coordinate of $w$ were $19/3$, the vector would lie in the span with coefficients $7/3$ and $4/3$.',
      ),
    ),
    check('span-why', [
      mcq(
        `${MOD}.q.span-third`,
        bi('Чтобы проверить, лежит ли w ∈ ℝ³ в оболочке u и v, нашли a и b по первым двум координатам. Зачем подставлять их в третью?', 'To check whether w ∈ ℝ³ lies in the span of u and v, a and b were found from the first two coordinates. Why substitute them into the third?'),
        options(
          [bi('Два числа подобраны под два равенства, а третье может не выполниться', 'Two numbers were fitted to two equalities, and the third may fail'), bi('Если третье равенство нарушено, никакие другие a и b не помогут: первые два уже задали их однозначно.', 'If the third equality fails, no other a and b help: the first two already fixed them uniquely.')],
          [bi('Чтобы проверить арифметику: третье равенство выполняется всегда', 'To check the arithmetic: the third equality always holds'), bi('Не всегда: оболочка двух векторов пространства — плоскость, и векторы вне её дают противоречие в третьем равенстве.', 'Not always: the span of two vectors in space is a plane, and vectors outside it give a contradiction in the third equality.')],
          [bi('Третья координата нужна, чтобы найти ещё один коэффициент', 'The third coordinate is needed to find one more coefficient'), bi('Коэффициентов только два, по одному на каждый вектор; третье равенство их проверяет.', 'There are only two coefficients, one per vector; the third equality checks them.')],
        ),
        { concepts: ['csmath.span'] },
      ),
    ]),
    text(
      'independence',
      'На модели была важна одна подпись: «независимы» или «зависимы». Векторы $v_1, \\dots, v_k$ называют [[csmath.linear-independence|линейно независимыми]], если ни один из них не выражается линейной комбинацией остальных. Иначе они линейно зависимы, и хотя бы один вектор в наборе лишний: его можно убрать, и оболочка не уменьшится, потому что все его смеси уже собираются из остальных. Два вектора зависимы, когда лежат на одной прямой через начало. Нулевой вектор делает зависимым любой набор, потому что $0 = 0 \\cdot u$; это и показала сломанная модель.\n\nУдобнее проверять другое, равносильное условие: векторы независимы, если комбинация $a_1 v_1 + \\dots + a_k v_k$ равна нулю только при всех нулевых коэффициентах. Если какая-то комбинация с ненулевым коэффициентом даёт ноль, скажем $a_1 \\neq 0$, то из неё можно выразить $v_1$ через остальные. Ловушка подстерегает при трёх векторах: попарно они могут не лежать на одной прямой и всё равно быть зависимыми, если третий лежит в плоскости первых двух.',
      'One label on the model mattered: “independent” or “dependent”. Vectors $v_1, \\dots, v_k$ are called [[csmath.linear-independence|linearly independent]] if none of them is a linear combination of the others. Otherwise they are linearly dependent, and at least one vector of the set is superfluous: it can be removed, and the span does not shrink, because all its mixes are already assembled from the rest. Two vectors are dependent when they lie on one line through the origin. The zero vector makes any set dependent, because $0 = 0 \\cdot u$; this is what the broken model showed.\n\nIt is more convenient to check another, equivalent condition: the vectors are independent if the combination $a_1 v_1 + \\dots + a_k v_k$ equals zero only when all coefficients are zero. If some combination with a nonzero coefficient gives zero, say $a_1 \\neq 0$, then $v_1$ can be expressed from it through the others. The trap lies with three vectors: pairwise they may not lie on one line and still be dependent, if the third lies in the plane of the first two.',
      'explain',
      bi('Линейная независимость', 'Linear independence'),
    ),
    text(
      'look3-intro',
      'Вторая модель переносит краски в пространство. Две краски u и v закрашивают плоскость, она показана полупрозрачной, а третий вектор w можно поставить в эту плоскость или вывести из неё. Модель открывается со смесями при w в плоскости. Выберите «выходит из плоскости вверх» и набрызгайте ещё: смеси выйдут в объём. Когда вы вернёте w в плоскость, модель спросит, будут ли три вектора независимы. Рисунок поворачивается перетаскиванием.',
      'The second model takes the paints into space. Two paints u and v cover a plane, shown translucent, and the third vector w can be put into this plane or taken out of it. The model opens with mixes sprayed while w is in the plane. Choose “leaves the plane upwards” and spray more: the mixes leave the plane. When you put w back into the plane, the model will ask whether the three vectors will be independent. Drag the drawing to turn it.',
      'look',
    ),
    model(
      'paint3',
      'csmath.m13.paint3',
      bi(
        'Ручка «Где третий вектор w» ставит w в плоскость u и v, на прямую u или выводит его из плоскости. Переключатель «Подмешивать w» добавляет w в смеси. «Набрызгать ещё 60 смесей» добавляет случайные смеси. Перетащите рисунок, чтобы повернуть камеру; ручки поворота и наклона делают то же с клавиатуры.',
        'The knob “Where the third vector w is” puts w into the plane of u and v, onto the line of u, or takes it out of the plane. The switch “Mix in w” adds w to the mixes. “Spray 60 more mixes” adds random mixes. Drag the drawing to turn the camera; the turn and tilt knobs do the same from the keyboard.',
      ),
      bi('Пока w лежал в плоскости, смеси не покидали её; вышедший из плоскости w поднял их в объём. Число независимых векторов определило, что закрашивают смеси.', 'While w lay in the plane, the mixes did not leave it; once w left the plane, it lifted them into a volume. The number of independent vectors decided what the mixes cover.'),
    ),
    text(
      'basis',
      'Набор векторов, который одновременно независим и даёт в оболочке всё пространство, называют [[csmath.basis|базисом]]. В нём нет лишних векторов и хватает векторов для любой цели: каждый вектор пространства собирается из базиса, причём одним-единственным способом. Если бы было два способа, $\\sum a_i v_i = \\sum b_i v_i$, то разность дала бы $\\sum (a_i - b_i) v_i = 0$, и по независимости все разности нулевые. Коэффициенты этого единственного способа называют координатами вектора в базисе.\n\nПривычные координаты — тоже координаты в базисе, только в самом простом: $e_1 = (1, 0, 0)$, $e_2 = (0, 1, 0)$, $e_3 = (0, 0, 1)$, и $(5, 1, 7) = 5e_1 + 1e_2 + 7e_3$. Базисов у пространства много, но во всех одно и то же число векторов; это число называют [[csmath.dimension|размерностью]]. У плоскости размерность 2, у пространства 3, у $\\mathbb{R}^{300}$ — 300. Размерность оболочки набора векторов — число независимых среди них, и модель показала все три случая: точка, прямая и плоскость имеют размерность 0, 1 и 2.',
      'A set of vectors that is both independent and spans the whole space is called a [[csmath.basis|basis]]. It has no superfluous vectors and enough vectors for any target: every vector of the space is assembled from the basis, and in exactly one way. If there were two ways, $\\sum a_i v_i = \\sum b_i v_i$, the difference would give $\\sum (a_i - b_i) v_i = 0$, and by independence all differences are zero. The coefficients of this single way are called the coordinates of the vector in the basis.\n\nThe usual coordinates are coordinates in a basis too, the simplest one: $e_1 = (1, 0, 0)$, $e_2 = (0, 1, 0)$, $e_3 = (0, 0, 1)$, and $(5, 1, 7) = 5e_1 + 1e_2 + 7e_3$. A space has many bases, but all of them have the same number of vectors; this number is called the [[csmath.dimension|dimension]]. The plane has dimension 2, space 3, $\\mathbb{R}^{300}$ 300. The dimension of the span of a set of vectors is the number of independent ones among them, and the model showed all three cases: a point, a line and a plane have dimension 0, 1 and 2.',
      'explain',
      bi('Базис и размерность', 'Basis and dimension'),
    ),
    formula('basis-f', 'w = c_1 v_1 + c_2 v_2 + \\dots + c_n v_n', bi('Каждый вектор w раскладывается по базису v₁, …, vₙ единственным способом, и числа c₁, …, cₙ — его координаты в этом базисе', 'Every vector w is expanded in the basis v₁, …, vₙ in exactly one way, and the numbers c₁, …, cₙ are its coordinates in this basis')),
    text('practice-intro', 'Задачи идут от плоскости к пространству. В первой нужно поставить вектор на прямую другого, во второй — найти размерность оболочки трёх векторов, в третьей — координаты вектора в непривычном базисе.', 'The tasks go from the plane to space. In the first you put a vector on the line of another, in the second you find the dimension of the span of three vectors, and in the third the coordinates of a vector in an unusual basis.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.parallel`, title: bi('Векторы на одной прямой', 'Vectors on one line'), prompt: bi('Даны {u} и {v}. При каком $k$ векторы зависимы, то есть лежат на одной прямой через начало координат?', 'Given {u} and {v}. For which $k$ are the vectors dependent, that is, lie on one line through the origin?'), gen: parallelK }),
    task({ id: `${MOD}.t.dim`, title: bi('Размерность оболочки', 'The dimension of a span'), prompt: bi('Найдите размерность оболочки векторов {u}, {v} и {w}: это 1, 2 или 3.', 'Find the dimension of the span of the vectors {u}, {v} and {w}: it is 1, 2 or 3.'), gen: dimSpan }),
    task({ id: `${MOD}.t.coords3`, title: bi('Координаты в другом базисе', 'Coordinates in another basis'), prompt: bi('Векторы $(1, 0, 0)$, $(1, 1, 0)$, $(1, 1, 1)$ образуют базис. Найдите координаты вектора {w} в этом базисе и запишите тройку $(a, b, c)$.', 'The vectors $(1, 0, 0)$, $(1, 1, 0)$, $(1, 1, 1)$ form a basis. Find the coordinates of the vector {w} in this basis and write the triple $(a, b, c)$.'), gen: coords3 }),
    text(
      'proof-intro',
      'Утверждение «лишний вектор не расширяет оболочку» модель показала картинкой: при w в плоскости смеси оставались в плоскости. Докажите его для любых векторов.',
      'The model showed the claim “a superfluous vector does not widen the span” as a picture: with w in the plane, the mixes stayed in the plane. Prove it for any vectors.',
      'explain',
    ),
    proof('span-proof', SPAN_REDUNDANT, bi('Лишний вектор не расширяет оболочку', 'A superfluous vector does not widen the span'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-132`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('При каком $t$ векторы $(1, 2, 3)$, $(2, 3, 4)$ и $(3, 4, t)$ зависимы?', 'For which $t$ are the vectors $(1, 2, 3)$, $(2, 3, 4)$ and $(3, 4, t)$ dependent?'), spec: { type: 'number', value: '5', exact: true, mistakes: [{ id: 'six', answer: '6', why: bi('Ищите третий вектор как комбинацию первых двух: $a + 2b = 3$ и $2a + 3b = 4$ дают $a = -1$, $b = 2$, и третья координата $-3 + 8 = 5$.', 'Look for the third vector as a combination of the first two: $a + 2b = 3$ and $2a + 3b = 4$ give $a = -1$, $b = 2$, and the third coordinate is $-3 + 8 = 5$.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-132-span`,
          bi('Какую фигуру образует оболочка векторов (1, 2) и (−2, −4)?', 'What shape is the span of the vectors (1, 2) and (−2, −4)?'),
          options(
            [bi('Прямую через начало координат', 'A line through the origin'), bi('Второй вектор равен первому, умноженному на −2, и все смеси лежат на одной прямой.', 'The second vector is the first times −2, and all the mixes lie on one line.')],
            [bi('Всю плоскость', 'The whole plane'), bi('Для всей плоскости нужны векторы, которые смотрят в разные стороны, а эти лежат на одной прямой.', 'The whole plane needs vectors pointing in different directions, and these lie on one line.')],
            [bi('Отрезок между концами векторов', 'The segment between the tips of the vectors'), bi('Коэффициенты бывают любыми, поэтому смеси уходят по прямой в обе стороны без конца.', 'The coefficients can be anything, so the mixes run along the line endlessly in both directions.')],
          ),
          { concepts: ['csmath.span'] },
        ),
        math(`${MOD}.q.exit-132-dim`, bi('Какова размерность оболочки векторов $(1, 0, 1)$, $(0, 1, 1)$ и $(1, 1, 2)$?', 'What is the dimension of the span of the vectors $(1, 0, 1)$, $(0, 1, 1)$ and $(1, 1, 2)$?'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('Третий вектор — сумма первых двух, поэтому независимых только два.', 'The third vector is the sum of the first two, so only two are independent.') }] }, { concepts: ['csmath.dimension', 'csmath.linear-independence'] }),
        mcq(
          `${MOD}.q.exit-132-basis`,
          bi('Сколько векторов в любом базисе пространства ℝ⁴?', 'How many vectors does any basis of ℝ⁴ have?'),
          options(
            [bi('Четыре', 'Four'), bi('Размерность ℝ⁴ равна 4, и во всех базисах одно и то же число векторов.', 'The dimension of ℝ⁴ is 4, and all bases have the same number of vectors.')],
            [bi('Сколько угодно, лишь бы векторы были независимы', 'Any number, as long as the vectors are independent'), bi('Больше четырёх независимых векторов в ℝ⁴ не бывает, а трёх не хватит на всё пространство.', 'There are never more than four independent vectors in ℝ⁴, and three are not enough for the whole space.')],
            [bi('Шестнадцать: по одному на каждую пару координат', 'Sixteen: one for each pair of coordinates'), bi('Базис задаётся по вектору на каждое независимое направление, а не на пары координат.', 'A basis has one vector per independent direction, not per pair of coordinates.')],
          ),
          { concepts: ['csmath.basis', 'csmath.dimension'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 13.3 The dot product, length and angle ───────────────────────────────

export const L133: Lesson = {
  id: 'csmath.dot-product-lesson',
  block: 'csmath',
  title: bi('Скалярное произведение, длина и угол', 'The dot product, length and angle'),
  summary: bi(
    'Вы смотрите, какую тень один вектор отбрасывает на направление другого, узнаёте скалярное произведение двумя формулами, через координаты и через угол, и с его помощью измеряете длины векторов и углы между ними в пространстве любой размерности.',
    'You watch the shadow one vector casts on the direction of another, learn the dot product by two formulas, through coordinates and through the angle, and use it to measure the lengths of vectors and the angles between them in a space of any dimension.',
  ),
  introduces: ['csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine'],
  uses: ['csmath.vector', 'csmath.vector-ops', 'csmath.sine-cosine', 'csmath.root', 'csmath.basis'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M13.vmls, S.mcs),
  sections: [
    text(
      'hook',
      'В первом уроке поиск товаров сравнивал списки из 300 чисел по углу между ними. На плоскости угол меряют транспортиром, но в пространстве из 300 координат транспортира нет, и угол приходится вычислять по координатам. Для этого нужна одна операция, которая берёт два вектора и выдаёт число. На плоскости у неё есть наглядный смысл: она измеряет, какую тень один вектор отбрасывает на направление другого. А формула через координаты работает для списков любой длины, и из неё получаются и длина, и угол.',
      'In the first lesson product search compared lists of 300 numbers by the angle between them. In the plane an angle is measured with a protractor, but in a space of 300 coordinates there is no protractor, and the angle has to be computed from the coordinates. This needs one operation that takes two vectors and returns a number. In the plane it has a visual meaning: it measures the shadow one vector casts on the direction of another. The formula through coordinates works for lists of any length, and both the length and the angle come out of it.',
      'hook',
    ),
    model(
      'shadow',
      'csmath.m13.shadow',
      bi(
        'Тяните конец стрелки v мышью или меняйте ручки «Конец v: x» и «Конец v: y». Ручки «Угол θ между u и v, градусы» и «Длина u» задают вектор u относительно v. Пунктир — луч света от конца u, отрезок на прямой v — тень. Две строки внизу — скалярное произведение по координатам и через угол. Переключатель «Сломать» моделирует ошибку, при которой тень рисуют длиной u·v, забыв разделить на длину v.',
        'Drag the tip of the arrow v with the mouse or change the knobs “Tip of v: x” and “Tip of v: y”. The knobs “The angle θ between u and v, degrees” and “Length of u” set the vector u relative to v. The dashed line is the ray of light from the tip of u, and the segment on the line of v is the shadow. The two lines below are the dot product by coordinates and through the angle. The Break it switch models a bug that draws the shadow with length u·v, forgetting to divide by the length of v.',
      ),
      bi('Две строки внизу модели всегда давали одно и то же число, хотя одна умножала координаты, а другая — длины и косинус. Ниже объясняется, почему они совпадают.', 'The two lines at the bottom of the model always gave the same number, though one multiplied coordinates and the other lengths and a cosine. Below it is explained why they agree.'),
    ),
    text(
      'length',
      'Начнём с длины. Стрелка $v = (3; 4)$ — гипотенуза прямоугольного треугольника с катетами 3 и 4, и по теореме Пифагора её длина $\\sqrt{3^2 + 4^2} = 5$. В пространстве теорема применяется дважды и даёт $\\sqrt{x^2 + y^2 + z^2}$. Для вектора из $n$ чисел длину определяют той же формулой: корень из суммы квадратов координат. Её называют [[csmath.norm|нормой вектора]] и пишут $|v|$ или $\\|v\\|$. Длина равна нулю только у нулевого вектора, а умножение на число $k$ меняет её в $|k|$ раз. Вектор длины 1 называют единичным; чтобы получить единичный вектор того же направления, что $v$, делят $v$ на его длину.',
      'Let us start with length. The arrow $v = (3; 4)$ is the hypotenuse of a right triangle with legs 3 and 4, and by Pythagoras its length is $\\sqrt{3^2 + 4^2} = 5$. In space the theorem is applied twice and gives $\\sqrt{x^2 + y^2 + z^2}$. For a vector of $n$ numbers the length is defined by the same formula: the root of the sum of the squares of the coordinates. It is called the [[csmath.norm|vector norm]] and written $|v|$ or $\\|v\\|$. The length is zero only for the zero vector, and scaling by a number $k$ changes it $|k|$ times. A vector of length 1 is called a unit vector; to get a unit vector with the same direction as $v$, divide $v$ by its length.',
      'explain',
      bi('Длина вектора', 'The length of a vector'),
    ),
    formula('norm-f', '|v| = \\sqrt{v_1^2 + v_2^2 + \\dots + v_n^2}', bi('Теорема Пифагора, применённая столько раз, сколько нужно', 'The Pythagorean theorem applied as many times as needed')),
    text(
      'look-intro',
      'Теперь от длины перейдём к тени. Живая модель выше показывает вектор v, конец которого можно тянуть, и вектор u, заданный длиной и углом θ с v. Лампа светит перпендикулярно прямой v, и u отбрасывает на неё тень: бирюзовую, пока угол острый, и красную, когда он тупой. Внизу модель считает одно и то же число двумя способами.\n\nПроведите ручку угла от 0° до 180° и следите за тенью; когда угол перейдёт 90°, модель спросит, какой знак будет у числа внизу. Затем меняйте длину v и сравнивайте, что происходит с тенью, а что с числом.',
      'Now from length to the shadow. The living model above shows a vector v whose tip you can drag, and a vector u given by its length and the angle θ with v. A lamp shines perpendicular to the line of v, and u casts a shadow on it: teal while the angle is acute and red when it is obtuse. Below, the model computes the same number in two ways.\n\nRun the angle knob from 0° to 180° and watch the shadow; when the angle passes 90°, the model will ask what sign the number below will have. Then change the length of v and compare what happens to the shadow and what to the number.',
      'look',
    ),
    text(
      'dot',
      '[[csmath.dot-product|Скалярное произведение]] векторов $u$ и $v$ — число $u \\cdot v = u_1 v_1 + u_2 v_2 + \\dots + u_n v_n$: координаты перемножают попарно и складывают. Это первая строка модели. Вторая строка говорит, что то же число равно $|u|\\,|v| \\cos\\theta$, где $\\theta$ — угол между стрелками. Из второй формулы виден смысл: длина тени $u$ на направление $v$ равна $|u| \\cos\\theta$, а скалярное произведение — это длина тени, умноженная на $|v|$. Поэтому знак скалярного произведения совпадает со знаком тени. Оно положительно при остром угле, отрицательно при тупом и равно нулю, когда векторы перпендикулярны.\n\nПочему формулы совпадают? Скалярное произведение вектора на себя — сумма квадратов координат, то есть $v \\cdot v = |v|^2$. Раскроем $|u - v|^2 = (u - v) \\cdot (u - v) = |u|^2 - 2\\,u \\cdot v + |v|^2$; раскрывать скобки можно, потому что скалярное произведение по координатам подчиняется тем же законам, что умножение чисел. С другой стороны, $u - v$ — третья сторона треугольника со сторонами $u$ и $v$, и по теореме косинусов $|u - v|^2 = |u|^2 + |v|^2 - 2|u||v|\\cos\\theta$. Сравнив два равенства, получаем $u \\cdot v = |u||v|\\cos\\theta$.',
      'The [[csmath.dot-product|dot product]] of vectors $u$ and $v$ is the number $u \\cdot v = u_1 v_1 + u_2 v_2 + \\dots + u_n v_n$: the coordinates are multiplied in pairs and added up. This is the first line of the model. The second line says that the same number equals $|u|\\,|v| \\cos\\theta$, where $\\theta$ is the angle between the arrows. The second formula shows the meaning: the length of the shadow of $u$ on the direction of $v$ is $|u| \\cos\\theta$, and the dot product is the length of the shadow times $|v|$. So the sign of the dot product matches the sign of the shadow. It is positive at an acute angle, negative at an obtuse one, and zero when the vectors are perpendicular.\n\nWhy do the formulas agree? The dot product of a vector with itself is the sum of the squares of its coordinates, that is, $v \\cdot v = |v|^2$. Expand $|u - v|^2 = (u - v) \\cdot (u - v) = |u|^2 - 2\\,u \\cdot v + |v|^2$; the brackets may be expanded because the coordinate dot product obeys the same laws as multiplication of numbers. On the other hand, $u - v$ is the third side of the triangle with sides $u$ and $v$, and by the law of cosines $|u - v|^2 = |u|^2 + |v|^2 - 2|u||v|\\cos\\theta$. Comparing the two equalities gives $u \\cdot v = |u||v|\\cos\\theta$.',
      'explain',
      bi('Скалярное произведение', 'The dot product'),
    ),
    formula('dot-f', 'u \\cdot v = u_1 v_1 + \\dots + u_n v_n = |u|\\,|v|\\cos\\theta, \\qquad \\cos\\theta = \\frac{u \\cdot v}{|u|\\,|v|}', bi('Левая формула считается по координатам, правая объясняет смысл и даёт угол', 'The left formula computes from coordinates, the right one explains the meaning and gives the angle')),
    text(
      'angle',
      'Из последней формулы угол получается в любой размерности: $\\cos\\theta = \\dfrac{u \\cdot v}{|u||v|}$, и [[csmath.angle-cosine|угол между векторами]] — тот угол от 0° до 180°, у которого такой косинус. В пространстве из 300 координат стрелок не нарисуешь, но формула работает, и это определение угла там. Векторы с $u \\cdot v = 0$ называют перпендикулярными; на плоскости это обычный прямой угол. Сломанная модель показала, зачем делить на $|v|$: скалярное произведение растёт вместе с длиной $v$, а тень от длины $v$ не зависит, и совпадают они, только когда $|v| = 1$.',
      'The last formula gives the angle in any dimension: $\\cos\\theta = \\dfrac{u \\cdot v}{|u||v|}$, and the [[csmath.angle-cosine|angle between vectors]] is the angle from 0° to 180° with this cosine. In a space of 300 coordinates you cannot draw the arrows, but the formula works, and it is the definition of the angle there. Vectors with $u \\cdot v = 0$ are called perpendicular; in the plane this is the ordinary right angle. The broken model showed why one divides by $|v|$: the dot product grows with the length of $v$, while the shadow does not depend on the length of $v$, and they coincide only when $|v| = 1$.',
      'explain',
      bi('Угол в любой размерности', 'The angle in any dimension'),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример.\n\nНайдём угол между $u = (1, 1, 0)$ и $v = (1, 0, 1)$.\n\nСкалярное произведение $u \\cdot v = 1 \\cdot 1 + 1 \\cdot 0 + 0 \\cdot 1 = 1$.\n\nДлины векторов равны $|u| = \\sqrt{1 + 1 + 0} = \\sqrt2$ и $|v| = \\sqrt2$.\n\nКосинус $\\cos\\theta = \\dfrac{1}{\\sqrt2 \\cdot \\sqrt2} = \\dfrac12$, и угол равен 60°, потому что косинус 60° — это ½.\n\nПроверьте себя на круге из модуля 0: точка единичной окружности с абсциссой ½ лежит на 60° от оси.',
        'Let us work an example.\n\nFind the angle between $u = (1, 1, 0)$ and $v = (1, 0, 1)$.\n\nThe dot product is $u \\cdot v = 1 \\cdot 1 + 1 \\cdot 0 + 0 \\cdot 1 = 1$.\n\nThe lengths are $|u| = \\sqrt{1 + 1 + 0} = \\sqrt2$ and $|v| = \\sqrt2$.\n\nThe cosine is $\\cos\\theta = \\dfrac{1}{\\sqrt2 \\cdot \\sqrt2} = \\dfrac12$, and the angle is 60°, because the cosine of 60° is ½.\n\nCheck yourself on the circle of module 0: the point of the unit circle with abscissa ½ lies 60° from the axis.',
      ),
    ),
    check('dot-why', [
      mcq(
        `${MOD}.q.dot-sign`,
        bi('Скалярное произведение двух ненулевых векторов оказалось равным −6. Что можно сказать об угле между ними?', 'The dot product of two nonzero vectors came out as −6. What can be said about the angle between them?'),
        options(
          [bi('Он тупой, больше 90°', 'It is obtuse, greater than 90°'), bi('Длины положительны, поэтому знак произведения даёт косинус, а косинус отрицателен при углах больше 90°.', 'The lengths are positive, so the sign of the product comes from the cosine, and the cosine is negative for angles above 90°.')],
          [bi('Он равен −6 градусам', 'It is −6 degrees'), bi('Скалярное произведение — не угол, а число |u||v|cos θ; угол между векторами лежит от 0° до 180°.', 'The dot product is not an angle but the number |u||v|cos θ; the angle between vectors lies from 0° to 180°.')],
          [bi('Ничего: нужно знать длины векторов', 'Nothing: the lengths of the vectors are needed'), bi('Для величины угла длины нужны, а для того, острый он или тупой, хватает знака.', 'For the size of the angle the lengths are needed, but the sign is enough to tell acute from obtuse.')],
        ),
        { concepts: ['csmath.dot-product', 'csmath.angle-cosine'] },
      ),
    ]),
    text('practice-intro', 'В задачах сначала скалярное произведение и длина, затем угол, перпендикулярность и длина тени. Числа в каждой задаче меняются при новой попытке.', 'The tasks start with the dot product and the length, then the angle, perpendicularity and the length of a shadow. The numbers of each task change on a new attempt.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.dot4`, title: bi('Скалярное произведение', 'The dot product'), prompt: bi('Найдите скалярное произведение векторов {u} и {v}.', 'Find the dot product of the vectors {u} and {v}.'), gen: dot4 }),
    task({ id: `${MOD}.t.norm3`, title: bi('Длина', 'The length'), prompt: bi('Найдите длину вектора {v}.', 'Find the length of the vector {v}.'), gen: norm3 }),
    task({ id: `${MOD}.t.unit`, title: bi('Единичный вектор', 'A unit vector'), prompt: bi('Найдите единичный вектор того же направления, что {v}. Координаты можно записать дробями, например $(1/3, -2/3, 2/3)$.', 'Find the unit vector with the same direction as {v}. Coordinates may be written as fractions, for example $(1/3, -2/3, 2/3)$.'), gen: unitVec }),
    task({ id: `${MOD}.t.angle`, title: bi('Угол', 'The angle'), prompt: bi('Найдите угол между векторами {u} и {v} в градусах.', 'Find the angle between the vectors {u} and {v} in degrees.'), gen: angleDeg }),
    task({ id: `${MOD}.t.perp`, title: bi('Перпендикулярность', 'Perpendicularity'), prompt: bi('При каком $k$ векторы {u} и {v} перпендикулярны?', 'For which $k$ are the vectors {u} and {v} perpendicular?'), gen: perpK }),
    task({ id: `${MOD}.t.shadow`, title: bi('Длина тени', 'The length of a shadow'), prompt: bi('Найдите длину тени вектора {u} на направление вектора {v} со знаком, то есть $\\dfrac{u \\cdot v}{|v|}$. Ответ можно записать дробью.', 'Find the signed length of the shadow of the vector {u} on the direction of the vector {v}, that is, $\\dfrac{u \\cdot v}{|v|}$. The answer may be a fraction.'), gen: shadowLen }),
    text(
      'proof-intro',
      'Когда векторы перпендикулярны, средний член в раскрытии $|u + v|^2$ пропадает, и остаётся теорема Пифагора, теперь в любой размерности. Соберите это доказательство.',
      'When the vectors are perpendicular, the middle term in the expansion of $|u + v|^2$ vanishes, and the Pythagorean theorem remains, now in any dimension. Assemble this proof.',
      'explain',
    ),
    proof('pythagoras-proof', PYTHAGORAS, bi('Теорема Пифагора для векторов', 'The Pythagorean theorem for vectors'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-133`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Известно, что $|u| = 3$, $|v| = 5$ и $|u + v| = 7$. Найдите $u \\cdot v$.', 'It is known that $|u| = 3$, $|v| = 5$ and $|u + v| = 7$. Find $u \\cdot v$.'), spec: { type: 'number', value: '15/2', mistakes: [{ id: 'no-half', answer: '15', why: bi('$|u + v|^2 = |u|^2 + 2\\,u \\cdot v + |v|^2$: 49 = 9 + 25 + 2u·v, поэтому 2u·v = 15.', '$|u + v|^2 = |u|^2 + 2\\,u \\cdot v + |v|^2$: 49 = 9 + 25 + 2u·v, so 2u·v = 15.') }] } }),
    ),
    quiz(
      'exit',
      [
        math(`${MOD}.q.exit-133-dot`, bi('Найдите $u \\cdot v$ для $u = (2, -1, 3)$ и $v = (4, 5, -1)$.', 'Find $u \\cdot v$ for $u = (2, -1, 3)$ and $v = (4, 5, -1)$.'), { type: 'number', value: '0', exact: true, mistakes: [{ id: 'abs', answer: '16', why: bi('Знаки потеряны: 8 − 5 − 3 = 0.', 'The signs were lost: 8 − 5 − 3 = 0.') }] }, { concepts: ['csmath.dot-product'] }),
        mcq(
          `${MOD}.q.exit-133-perp`,
          bi('Скалярное произведение из предыдущего вопроса равно нулю. Что это значит для векторов?', 'The dot product in the previous question is zero. What does that mean for the vectors?'),
          options(
            [bi('Они перпендикулярны', 'They are perpendicular'), bi('Косинус угла равен нулю, и угол равен 90°.', 'The cosine of the angle is zero, and the angle is 90°.')],
            [bi('Один из них нулевой', 'One of them is zero'), bi('Оба вектора ненулевые; ноль дал косинус угла.', 'Both vectors are nonzero; the zero came from the cosine of the angle.')],
            [bi('Они лежат на одной прямой', 'They lie on one line'), bi('Для векторов на одной прямой косинус равен ±1, и произведение равно ±|u||v|, а не нулю.', 'For vectors on one line the cosine is ±1, and the product is ±|u||v|, not zero.')],
          ),
          { concepts: ['csmath.angle-cosine'] },
        ),
        math(`${MOD}.q.exit-133-norm`, bi('Найдите длину вектора $(1, 2, 2, 4)$.', 'Find the length of the vector $(1, 2, 2, 4)$.'), { type: 'number', value: '5', exact: true, mistakes: [{ id: 'no-root', answer: '25', why: bi('25 — сумма квадратов; длина — корень из неё.', '25 is the sum of squares; the length is its root.') }, { id: 'sum', answer: '9', why: bi('9 — сумма координат, а длина — корень из суммы их квадратов.', '9 is the sum of the coordinates, and the length is the root of the sum of their squares.') }] }, { concepts: ['csmath.norm'] }),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
