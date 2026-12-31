// Practice lessons of module 13: the problems book (generated tasks that mix
// the lessons and climb from one coordinate operation to «find the error»),
// the lab «Векторы без библиотек» and the closing lesson with the module
// quiz, the answer to the working problem and the way to the exam.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { S, both } from '../sources';
import { M13 } from './kit';
import { angleDeg, combo3, coords2, coords3, cosSim3, dimSpan, distances, dot4, inSpan3, lpNorms, norm3, parallelK, perpK, polyCoords, shadowLen, unitVec } from './problems/vectors';
import { FIND_LENGTHS, FIND_PAIRWISE, FIND_SUBSPACE } from './proofs';
import { LAB_NEAREST_BEGINNER, LAB_NEAREST_EXPERIENCED, LAB_NORMS_BEGINNER, LAB_NORMS_EXPERIENCED } from './tasks';
import { M13_EXAM } from './exam';

const MOD = 'csmath.m13';

const gen = (id: string, title: Bi, prompt: Bi, g: MathGenerator): Section => task({ id: `${MOD}.p.${id}`, title, prompt, gen: g });

// ── problems book ──

export const PROBLEMS: Lesson = {
  id: 'csmath.m13.problems',
  block: 'csmath',
  title: bi('Задачник модуля 13', 'Problems book of module 13'),
  summary: bi(
    'Шестнадцать задач на векторы вперемешку: комбинации и координаты, оболочка и независимость, скалярное произведение, угол, нормы и многочлены как векторы, а в конце три чужих рассуждения с ошибкой. Числа в каждой задаче меняются при каждой новой попытке.',
    'Sixteen mixed problems on vectors: combinations and coordinates, span and independence, the dot product, the angle, norms and polynomials as vectors, and at the end three arguments by someone else with an error. The numbers of each problem change with every new attempt.',
  ),
  introduces: [],
  uses: ['csmath.vector-ops', 'csmath.linear-combination', 'csmath.span', 'csmath.linear-independence', 'csmath.basis', 'csmath.dimension', 'csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine', 'csmath.cosine-similarity', 'csmath.lp-norms', 'csmath.vector-space', 'csmath.subspace'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(M13.vmls),
  sections: [
    text(
      'intro',
      'Задачи идут не по урокам, а вперемешку, потому что так их проще запомнить надолго: каждый раз приходится сначала понять, какой инструмент нужен. Первые задачи решаются в одно действие, дальше действий становится больше, а последние три просят найти ошибку в чужом рассуждении. Векторы записывайте в круглых скобках через запятую, например (1, −2, 3). Если задача не получается, кнопка «Другой вариант» даёт те же шаги с другими числами.',
      'The problems do not follow the lessons but come mixed together, because that makes them easier to remember for long: each time you first have to see which tool is needed. The first problems take one step, then the steps multiply, and the last three ask you to find the error in someone else’s argument. Write vectors in round brackets separated by commas, for example (1, −2, 3). If a problem does not work out, the Another variant button gives the same steps with other numbers.',
      'explain',
    ),
    gen('dot', bi('Скалярное произведение', 'The dot product'), bi('Найдите скалярное произведение векторов {u} и {v}.', 'Find the dot product of the vectors {u} and {v}.'), dot4),
    gen('combo', bi('Линейная комбинация', 'A linear combination'), bi('Даны {u} и {v}. Найдите вектор {expr}.', 'Given {u} and {v}. Find the vector {expr}.'), combo3),
    gen('norm', bi('Длина', 'The length'), bi('Найдите длину вектора {v}.', 'Find the length of the vector {v}.'), norm3),
    gen('lp', bi('Три нормы', 'Three norms'), bi('Запишите тройкой нормы $\\ell_1$, $\\ell_2$ и $\\ell_\\infty$ вектора {v}.', 'Write the $\\ell_1$, $\\ell_2$ and $\\ell_\\infty$ norms of the vector {v} as a triple.'), lpNorms),
    gen('parallel', bi('На одной прямой', 'On one line'), bi('Даны {u} и {v}. При каком $k$ векторы лежат на одной прямой через начало координат?', 'Given {u} and {v}. For which $k$ do the vectors lie on one line through the origin?'), parallelK),
    gen('perp', bi('Перпендикулярность', 'Perpendicularity'), bi('При каком $k$ векторы {u} и {v} перпендикулярны?', 'For which $k$ are the vectors {u} and {v} perpendicular?'), perpK),
    gen('coords2', bi('Коэффициенты на плоскости', 'Coefficients in the plane'), bi('Даны {u} и {v}. Найдите пару $(a, b)$, для которой $au + bv = $ {w}.', 'Given {u} and {v}. Find the pair $(a, b)$ with $au + bv = $ {w}.'), coords2),
    gen('unit', bi('Единичный вектор', 'A unit vector'), bi('Найдите единичный вектор того же направления, что {v}.', 'Find the unit vector with the same direction as {v}.'), unitVec),
    gen('angle', bi('Угол', 'The angle'), bi('Найдите угол между векторами {u} и {v} в градусах.', 'Find the angle between the vectors {u} and {v} in degrees.'), angleDeg),
    gen('dist', bi('Два расстояния', 'Two distances'), bi('Найдите манхэттенское и обычное расстояние между точками {a} и {b} и запишите пару в этом порядке.', 'Find the Manhattan and the ordinary distance between the points {a} and {b} and write the pair in this order.'), distances),
    gen('cos', bi('Косинусное сходство', 'Cosine similarity'), bi('Найдите косинусное сходство векторов {u} и {v}.', 'Find the cosine similarity of the vectors {u} and {v}.'), cosSim3),
    gen('shadow', bi('Длина тени', 'The length of a shadow'), bi('Найдите длину тени вектора {u} на направление вектора {v} со знаком.', 'Find the signed length of the shadow of the vector {u} on the direction of the vector {v}.'), shadowLen),
    gen('dim', bi('Размерность оболочки', 'The dimension of a span'), bi('Найдите размерность оболочки векторов {u}, {v} и {w}.', 'Find the dimension of the span of the vectors {u}, {v} and {w}.'), dimSpan),
    gen('in-span', bi('Вектор в оболочке', 'A vector in a span'), bi('Вектор {w} лежит в оболочке {u} и {v}. Найдите коэффициенты: пару $(a, b)$ с $au + bv = w$.', 'The vector {w} lies in the span of {u} and {v}. Find the coefficients: the pair $(a, b)$ with $au + bv = w$.'), inSpan3),
    gen('coords3', bi('Координаты в другом базисе', 'Coordinates in another basis'), bi('Найдите координаты вектора {w} в базисе $(1, 0, 0)$, $(1, 1, 0)$, $(1, 1, 1)$.', 'Find the coordinates of the vector {w} in the basis $(1, 0, 0)$, $(1, 1, 0)$, $(1, 1, 1)$.'), coords3),
    gen('poly', bi('Многочлен как комбинация', 'A polynomial as a combination'), bi('Даны {p1} и {p2}. Найдите пару $(a, b)$, для которой $a p_1 + b p_2 = $ {q}.', 'Given {p1} and {p2}. Find the pair $(a, b)$ with $a p_1 + b p_2 = $ {q}.'), polyCoords),
    text('errors-intro', 'Последние три задачи — чужие рассуждения с ошибкой. Найдите первый неверный шаг и объясните, что в нём не так: выберите причину из списка или напишите своими словами.', 'The last three problems are someone else’s arguments with an error. Find the first wrong step and explain what is wrong with it: pick a reason from the list or write it in your own words.', 'explain'),
    proof('err-pairwise', FIND_PAIRWISE, bi('Найдите ошибку: попарно непараллельные векторы', 'Find the error: pairwise non-parallel vectors')),
    proof('err-lengths', FIND_LENGTHS, bi('Найдите ошибку: длина суммы', 'Find the error: the length of a sum')),
    proof('err-subspace', FIND_SUBSPACE, bi('Найдите ошибку: прямая x + y = 1', 'Find the error: the line x + y = 1')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m13.lab-vectors',
  block: 'csmath',
  title: bi('Лабораторная: векторы без библиотек', 'Lab: vectors without libraries'),
  summary: bi(
    'Вы пишете на Python скалярное произведение и три нормы на обычных списках, а затем поиск ближайшего товара по косинусному сходству. Проверка сравнивает ваши функции с эталоном на примерах и на случайных векторах.',
    'You write the dot product and three norms in Python on plain lists, and then a search for the nearest product by cosine similarity. The check compares your functions with a reference on examples and on random vectors.',
  ),
  introduces: [],
  uses: ['csmath.dot-product', 'csmath.norm', 'csmath.lp-norms', 'csmath.cosine-similarity', 'csmath.python-calc'],
  tier: 'core',
  minutes: 50,
  math: true,
  sources: both(M13.vmls, S.pythonTutorial),
  sections: [
    text(
      'task',
      'Поиск похожих товаров из рабочей задачи модуля держится на трёх операциях: скалярном произведении, длине и делении одного на другое. В настоящих системах их считают специальные библиотеки, но внутри библиотек та же арифметика, что и в уроках, и её стоит один раз написать самому. Сначала напишите четыре маленькие функции, `dot`, `l1`, `l2` и `linf`. Затем соберите из них поиск: функция получает вектор запроса и список векторов товаров и возвращает номер самого похожего товара. Векторы здесь — обычные списки Python, и каждая функция укладывается в несколько строк.',
      'The search for similar products in the working problem of the module rests on three operations: the dot product, the length and dividing one by the other. Real systems compute them with special libraries, but inside the libraries is the same arithmetic as in the lessons, and it is worth writing it yourself once. First write four small functions, `dot`, `l1`, `l2` and `linf`. Then assemble the search from them: the function receives the query vector and the list of product vectors and returns the number of the most similar product. Vectors here are plain Python lists, and every function fits into a few lines.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает функции на примерах, на скрытых случаях и на случайных векторах и показывает первый, на котором ответ разошёлся с эталоном. Перед запуском проверка читает синтаксическое дерево программы и не принимает решение, которое импортирует numpy или вызывает готовые функции вроде `math.hypot`.',
      'The Run button runs the code, and Check runs the functions on examples, on hidden cases and on random vectors and shows the first one on which the answer differs from the reference. Before running, the check reads the syntax tree of the program and does not accept a solution that imports numpy or calls ready-made functions like `math.hypot`.',
    ),
    code('norms-b', LAB_NORMS_BEGINNER, { levels: ['beginner'] }),
    code('norms-x', LAB_NORMS_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'nearest',
      'Теперь соберите из этих функций поиск. Косинусное сходство — скалярное произведение, делённое на произведение длин, и его нужно посчитать для запроса и каждого товара, запоминая лучший номер. Обратите внимание на третий пример проверки: товар $(0{,}1; 0)$ смотрит в ту же сторону, что запрос $(1; 0)$, но очень короткий, а товар $(3; 4)$ длиннее и смотрит в сторону. Решение, которое сравнивает скалярные произведения без деления на длины, выберет длинный товар и не пройдёт проверку, и это та ошибка, от которой косинус защищает поиск.',
      'Now assemble the search from these functions. Cosine similarity is the dot product divided by the product of the lengths, and it has to be computed for the query and every product while remembering the best number. Note the third example of the check: the product $(0.1; 0)$ points the same way as the query $(1; 0)$ but is very short, while the product $(3; 4)$ is longer and points elsewhere. A solution that compares dot products without dividing by the lengths will pick the long product and fail the check, and this is exactly the mistake the cosine protects the search from.',
      'explain',
    ),
    code('nearest-b', LAB_NEAREST_BEGINNER, { levels: ['beginner'], step: 'practice' }),
    code('nearest-x', LAB_NEAREST_EXPERIENCED, { levels: ['intermediate', 'experienced'], step: 'practice' }),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m13.final',
  block: 'csmath',
  title: bi('Итоги модуля 13', 'Summary of module 13'),
  summary: bi('Ответ на рабочую задачу модуля, пять вопросов на весь модуль и переход к экзамену.', 'The answer to the working problem of the module, five questions on the whole module and the way to the exam.'),
  introduces: [],
  uses: ['csmath.linear-combination', 'csmath.span', 'csmath.linear-independence', 'csmath.basis', 'csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine', 'csmath.cosine-similarity', 'csmath.lp-norms', 'csmath.subspace'],
  tier: 'core',
  minutes: 15,
  math: true,
  sources: both(M13.vmls),
  sections: [
    text(
      'recap',
      'Модуль начался с вопроса, что значит угол между двумя списками из 300 чисел и почему поиск товаров сравнивает этот угол. Теперь ответ складывается из трёх шагов. Список чисел — вектор, и с ним можно делать то же, что со стрелками: складывать, умножать на число, строить комбинации. Скалярное произведение по координатам равно $|u||v|\\cos\\theta$, поэтому косинус угла вычисляется в любой размерности, и угол между списками из 300 чисел определён той же формулой, что на плоскости. А длину векторов поиск выбрасывает потому, что подробное описание удлиняет вектор товара, не меняя его направления: расстояние такую разницу заметило бы, а косинус нет.\n\nПо дороге появились линейная оболочка и базис, разные нормы и векторные пространства, в которых векторами оказываются многочлены и функции. Пять вопросов ниже проверяют весь модуль, а после них можно переходить к экзамену.',
      'The module began with the question of what the angle between two lists of 300 numbers means and why product search compares this angle. Now the answer takes three steps. A list of numbers is a vector, and you can do with it what you do with arrows: add, scale, build combinations. The coordinate dot product equals $|u||v|\\cos\\theta$, so the cosine of the angle is computed in any dimension, and the angle between lists of 300 numbers is defined by the same formula as in the plane. And search throws away the length of vectors because a detailed description lengthens a product vector without changing its direction: distance would notice such a difference, and the cosine does not.\n\nAlong the way came the span and the basis, different norms, and vector spaces in which polynomials and functions turn out to be vectors. The five questions below check the whole module, and after them you can go on to the exam.',
      'review',
    ),
    quiz('final-quiz', [
      math(`${MOD}.f.cos`, bi('Векторы двух товаров $u = (1, 2, 2)$ и $v = (2, 1, 2)$. Найдите их косинусное сходство.', 'The vectors of two products are $u = (1, 2, 2)$ and $v = (2, 1, 2)$. Find their cosine similarity.'), { type: 'number', value: '8/9', tol: { abs: 1e-3 }, mistakes: [{ id: 'dot', answer: '8', why: bi('8 — скалярное произведение; его делят на произведение длин 3 · 3.', '8 is the dot product; it is divided by the product of the lengths 3 · 3.') }] }, { concepts: ['csmath.cosine-similarity'] }),
      mcq(
        `${MOD}.f.length`,
        bi('Почему поиск похожих товаров не учитывает длину векторов?', 'Why does similar-product search ignore the length of vectors?'),
        options(
          [bi('Длина отражает подробность описания, а не то, что это за товар', 'The length reflects how detailed the description is, not what the product is'), bi('Удлинение вектора не меняет направления, а сходство товаров — это сходство направлений.', 'Lengthening a vector does not change its direction, and similarity of products is similarity of directions.')],
          [bi('Длину вектора из 300 чисел нельзя вычислить', 'The length of a vector of 300 numbers cannot be computed'), bi('Длина считается в любой размерности: корень из суммы квадратов.', 'The length is computed in any dimension: the root of the sum of squares.')],
          [bi('У всех векторов товаров одинаковая длина', 'All product vectors have the same length'), bi('Длины разные, и как раз поэтому их нужно исключить из сравнения.', 'The lengths differ, and that is exactly why they must be excluded from the comparison.')],
        ),
        { concepts: ['csmath.cosine-similarity', 'csmath.norm'] },
      ),
      math(`${MOD}.f.span`, bi('Найдите $c$, при котором вектор $(3, 5, c)$ лежит в оболочке векторов $(1, 1, 0)$ и $(1, 2, 1)$.', 'Find $c$ for which the vector $(3, 5, c)$ lies in the span of the vectors $(1, 1, 0)$ and $(1, 2, 1)$.'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'swap', answer: '1', why: bi('По первым двум координатам a + b = 3 и a + 2b = 5, откуда b = 2, а третья координата равна b.', 'From the first two coordinates a + b = 3 and a + 2b = 5, so b = 2, and the third coordinate equals b.') }] }, { concepts: ['csmath.span'] }),
      mcq(
        `${MOD}.f.indep`,
        bi('Векторы $u$, $v$, $w$ попарно не лежат на одной прямой. Следует ли отсюда, что они независимы?', 'The vectors $u$, $v$, $w$ do not lie on one line pairwise. Does it follow that they are independent?'),
        options(
          [bi('Нет: третий может лежать в плоскости первых двух', 'No: the third may lie in the plane of the first two'), bi('Например, $w = u + v$ не лежит на прямой ни с u, ни с v, но выражается через них.', 'For example, $w = u + v$ is on a line with neither u nor v but is expressed through them.')],
          [bi('Да: зависимость бывает только у векторов на одной прямой', 'Yes: only vectors on one line are dependent'), bi('Это верно для двух векторов; для трёх зависимость — это лежать в одной плоскости.', 'This holds for two vectors; for three, dependence means lying in one plane.')],
          [bi('Да, если ни один из них не нулевой', 'Yes, if none of them is zero'), bi('Нулевой вектор — лишь одна из причин зависимости; $w = u + v$ — другая.', 'The zero vector is only one cause of dependence; $w = u + v$ is another.')],
        ),
        { concepts: ['csmath.linear-independence'] },
      ),
      math(`${MOD}.f.norms`, bi('Запишите тройкой нормы $\\ell_1$, $\\ell_2$ и $\\ell_\\infty$ вектора $(4, -4, 2)$.', 'Write the $\\ell_1$, $\\ell_2$ and $\\ell_\\infty$ norms of the vector $(4, -4, 2)$ as a triple.'), { type: 'tuple', value: ['10', '6', '4'], mistakes: [{ id: 'signed', answer: '(2, 6, 4)', why: bi('Норма ℓ₁ складывает модули: 4 + 4 + 2 = 10.', 'The ℓ₁ norm adds absolute values: 4 + 4 + 2 = 10.') }] }, { concepts: ['csmath.lp-norms'] }),
    ]),
    toExam('to-exam', M13_EXAM.id, 'Экзамен модуля проверяет, умеете ли вы находить коэффициенты разложения вектора по двум другим и считать косинусное сходство: это критические задания. Кроме них в экзамене независимость и размерность, длина и угол, программа для выдачи поиска и задание за пределами уроков. Справочник курса открыт.', 'The module exam checks whether you can find the coefficients of a vector in terms of two others and compute cosine similarity: these are the critical tasks. Besides them the exam has independence and dimension, length and angle, a program for search results and a task beyond the lessons. The course handbook is open.'),
  ],
};
