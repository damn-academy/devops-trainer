// Lessons 13.4 and 13.5 of module 13 (plan §5, module 13): cosine similarity
// on made-up word vectors and the ℓ₁, ℓ₂, ℓ∞ norms with the model «единичные
// шары»; the vector space with polynomials, functions and signals, the
// subspace, the model «функции как векторы» and the story of Grassmann and
// Peano (MacTutor, checked in build/log-w2-b.md).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from './kit';
import { cosSim3, distances, lpNorms, polyCoords } from './problems/vectors';
import { COS_SCALE, SOLUTIONS_SUBSPACE } from './proofs';

const MOD = 'csmath.m13';

// ── 13.4 Cosine similarity and different norms ───────────────────────────

export const L134: Lesson = {
  id: 'csmath.similarity-norms',
  block: 'csmath',
  title: bi('Косинусное сходство и разные нормы', 'Cosine similarity and different norms'),
  summary: bi(
    'Вы сравниваете вымышленные векторы товаров по косинусу угла и по расстоянию, видите, почему поиск выбирает косинус, и знакомитесь с тремя способами мерить длину вектора, у каждого из которых свой «единичный круг».',
    'You compare made-up product vectors by the cosine of the angle and by distance, see why search chooses the cosine, and meet three ways to measure the length of a vector, each with its own “unit circle”.',
  ),
  introduces: ['csmath.cosine-similarity', 'csmath.lp-norms'],
  uses: ['csmath.vector', 'csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine', 'csmath.vector-ops'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M13.vmls),
  sections: [
    text(
      'hook',
      'Вернёмся к поиску товаров. Пусть программа описывает каждый товар не тремястами, а четырьмя числами: насколько он походный, носят ли его на себе, относится ли он к кухне и насколько он вместительный. Рюкзак получил вектор $r = (2, 2, 0, 1)$, сумка $s = (1, 2, 0, 2)$, кастрюля $k = (0, 0, 4, 3)$. Рюкзак и сумка похожи, кастрюля на них не похожа, и мера сходства должна это показать.\n\nСамая простая мысль — мерить расстояние между концами стрелок, длину разности. От рюкзака до сумки $|r - s| = |(1, 0, 0, -1)| = \\sqrt2 \\approx 1{,}4$, до кастрюли $|(2, 2, -4, -2)| = \\sqrt{28} \\approx 5{,}3$, и пока всё верно. Но у рюкзака с длинным подробным описанием программа выдаёт те же числа, только крупнее, скажем $2r = (4, 4, 0, 2)$. Его расстояние до сумки $|(3, 2, 0, 0)| = \\sqrt{13} \\approx 3{,}6$ — больше, чем у простого рюкзака, хотя товар тот же. Расстояние путает «другой товар» и «то же самое, только подробнее».',
      'Back to product search. Let the program describe each product not with three hundred but with four numbers: how much it is for hiking, whether it is carried on the body, whether it belongs to the kitchen, and how roomy it is. The backpack got the vector $r = (2, 2, 0, 1)$, the bag $s = (1, 2, 0, 2)$, the saucepan $k = (0, 0, 4, 3)$. The backpack and the bag are similar, the saucepan is not like them, and a measure of similarity must show this.\n\nThe simplest idea is to measure the distance between the tips of the arrows, the length of the difference. From the backpack to the bag $|r - s| = |(1, 0, 0, -1)| = \\sqrt2 \\approx 1.4$, to the saucepan $|(2, 2, -4, -2)| = \\sqrt{28} \\approx 5.3$, and so far all is well. But for a backpack with a long detailed description the program produces the same numbers, only larger, say $2r = (4, 4, 0, 2)$. Its distance to the bag $|(3, 2, 0, 0)| = \\sqrt{13} \\approx 3.6$ is larger than for the plain backpack, although the product is the same. Distance confuses “another product” with “the same, only in more detail”.',
      'hook',
    ),
    text(
      'cosine',
      'Угол этого недостатка лишён. Стрелки $r$ и $2r$ смотрят в одну сторону, и угол между ними нулевой, а угол от $2r$ до сумки тот же, что от $r$. Поэтому поиск сравнивает направления, а не концы стрелок: число $\\cos\\theta = \\dfrac{u \\cdot v}{|u||v|}$ называют [[csmath.cosine-similarity|косинусным сходством]]. Оно лежит от $-1$ до $1$: единица значит «смотрят в одну сторону», ноль — «ничего общего», минус единица — «противоположны».\n\nПосчитаем для наших товаров. $|r| = \\sqrt{4 + 4 + 0 + 1} = 3$, $|s| = 3$, $|k| = 5$. Сходство рюкзака и сумки $\\dfrac{2 + 4 + 0 + 2}{3 \\cdot 3} = \\dfrac89 \\approx 0{,}89$, рюкзака и кастрюли $\\dfrac{0 + 0 + 0 + 3}{3 \\cdot 5} = 0{,}2$. Для подробного рюкзака $2r$ числитель и знаменатель удваиваются, и сходство с сумкой остаётся $\\tfrac89$. Длина описания на ответ не влияет, а это и нужно поиску.',
      'The angle does not have this flaw. The arrows $r$ and $2r$ point the same way, and the angle between them is zero, while the angle from $2r$ to the bag is the same as from $r$. So search compares directions, not tips of arrows: the number $\\cos\\theta = \\dfrac{u \\cdot v}{|u||v|}$ is called [[csmath.cosine-similarity|cosine similarity]]. It lies from $-1$ to $1$: one means “point the same way”, zero means “nothing in common”, minus one means “opposite”.\n\nLet us compute for our products. $|r| = \\sqrt{4 + 4 + 0 + 1} = 3$, $|s| = 3$, $|k| = 5$. The similarity of the backpack and the bag is $\\dfrac{2 + 4 + 0 + 2}{3 \\cdot 3} = \\dfrac89 \\approx 0.89$, of the backpack and the saucepan $\\dfrac{0 + 0 + 0 + 3}{3 \\cdot 5} = 0.2$. For the detailed backpack $2r$ the numerator and the denominator double, and the similarity with the bag stays $\\tfrac89$. The length of the description does not affect the answer, which is what search needs.',
      'explain',
      bi('Косинусное сходство', 'Cosine similarity'),
    ),
    formula('cos-f', '\\operatorname{sim}(u, v) = \\frac{u \\cdot v}{|u|\\,|v|} = \\frac{u}{|u|} \\cdot \\frac{v}{|v|}', bi('Сходство — скалярное произведение единичных векторов: длины выброшены заранее', 'The similarity is the dot product of unit vectors: the lengths are thrown away in advance')),
    check('cos-why', [
      mcq(
        `${MOD}.q.cos-long`,
        bi('Описание сумки дописали, и программа выдала для неё вектор $3s$ вместо $s$. Как изменится косинусное сходство сумки с рюкзаком?', 'The bag’s description was extended, and the program produced the vector $3s$ for it instead of $s$. How will the cosine similarity of the bag and the backpack change?'),
        options(
          [bi('Не изменится', 'It will not change'), bi('Скалярное произведение и длина сумки выросли втрое, и множитель 3 сократился.', 'The dot product and the length of the bag tripled, and the factor 3 cancelled.')],
          [bi('Вырастет втрое', 'It will triple'), bi('Втрое вырастет скалярное произведение, но и знаменатель вырастет втрое; к тому же сходство не бывает больше 1.', 'The dot product triples, but so does the denominator; besides, similarity is never above 1.')],
          [bi('Уменьшится втрое', 'It will drop to a third'), bi('Направление вектора не изменилось, а сходство зависит только от направлений.', 'The direction of the vector did not change, and the similarity depends only on directions.')],
        ),
        { concepts: ['csmath.cosine-similarity'] },
      ),
    ]),
    text(
      'norms',
      'Длина вектора как корень из суммы квадратов — не единственная разумная мера величины. Курьер в городе с прямоугольной сеткой улиц не может пройти по диагонали, и путь от $(0; 0)$ до $(3; 4)$ для него равен $3 + 4 = 7$ кварталам, а не 5. Сумму модулей координат $|v_1| + \\dots + |v_n|$ называют нормой $\\ell_1$, а расстояние по ней — манхэттенским расстоянием. Привычная длина — норма $\\ell_2$. Третья мера берёт наибольший модуль координаты, $\\max |v_i|$, и называется нормой $\\ell_\\infty$: так считает время король на шахматной доске, который ходит и по прямой, и по диагонали, и тратит на дорогу столько ходов, сколько клеток по более длинному направлению.\n\nВсе три — [[csmath.lp-norms|нормы ℓ₁, ℓ₂ и ℓ∞]] из одного семейства $\\ell_p$ с формулой $\\left(|v_1|^p + \\dots + |v_n|^p\\right)^{1/p}$. При $p = 1$ это сумма модулей, при $p = 2$ — обычная длина, а при росте $p$ наибольшая координата всё сильнее перевешивает остальные, и в пределе остаётся только она. У любой нормы три свойства: она равна нулю только у нулевого вектора, умножение на $k$ меняет её в $|k|$ раз, и выполняется неравенство треугольника $|u + v| \\le |u| + |v|$: обходной путь не короче прямого.',
      'The length of a vector as the root of the sum of squares is not the only reasonable measure of size. A courier in a city with a rectangular street grid cannot walk diagonally, and the way from $(0; 0)$ to $(3; 4)$ is $3 + 4 = 7$ blocks for him, not 5. The sum of the absolute values of the coordinates $|v_1| + \\dots + |v_n|$ is called the $\\ell_1$ norm, and the distance by it the Manhattan distance. The familiar length is the $\\ell_2$ norm. The third measure takes the largest absolute value of a coordinate, $\\max |v_i|$, and is called the $\\ell_\\infty$ norm: this is how a king on a chessboard counts time, moving both straight and diagonally and spending as many moves as there are squares in the longer direction.\n\nAll three are [[csmath.lp-norms|ℓ₁, ℓ₂ and ℓ∞ norms]] from one family $\\ell_p$ with the formula $\\left(|v_1|^p + \\dots + |v_n|^p\\right)^{1/p}$. At $p = 1$ it is the sum of absolute values, at $p = 2$ the ordinary length, and as $p$ grows, the largest coordinate outweighs the others more and more, until in the limit only it remains. Every norm has three properties: it is zero only for the zero vector, scaling by $k$ changes it $|k|$ times, and the triangle inequality $|u + v| \\le |u| + |v|$ holds: a detour is no shorter than the direct way.',
      'explain',
      bi('Три нормы', 'Three norms'),
    ),
    formula('lp-f', '\\|v\\|_1 = \\sum |v_i|, \\qquad \\|v\\|_2 = \\sqrt{\\sum v_i^2}, \\qquad \\|v\\|_\\infty = \\max_i |v_i|', bi('Сумма модулей, корень из суммы квадратов и наибольший модуль', 'The sum of absolute values, the root of the sum of squares and the largest absolute value')),
    text(
      'look-intro',
      'Как выглядят точки на расстоянии 1 от начала в каждой норме? Живая модель ниже рисует такую кривую для выбранного $p$ и закрашивает точки внутри неё. Начните с $p = 2$, где получается обычный круг, и переключайте $p$ на 1 и на ∞. Потом тяните точку P и сравнивайте три её нормы. В конце включите прямую x + 2y = 2 и посмотрите, где её касается круг $\\ell_2$; когда вы после этого выберете $p = 1$, модель спросит, где раздуваемый ромб впервые коснётся прямой.',
      'What do the points at distance 1 from the origin look like in each norm? The living model below draws this curve for the chosen $p$ and shades the points inside it. Start with $p = 2$, where you get an ordinary circle, and switch $p$ to 1 and to ∞. Then drag the point P and compare its three norms. At the end turn on the line x + 2y = 2 and see where the $\\ell_2$ circle touches it; when you then choose $p = 1$, the model will ask where the inflating diamond will first touch the line.',
      'look',
    ),
    model(
      'balls',
      'csmath.m13.unit-balls',
      bi(
        'Ручка «Норма ℓp» выбирает показатель p. Точку P можно тянуть мышью или ручками «Точка P»; рядом с ней три её нормы, а внизу они записаны строкой. Переключатель «Прямая» раздувает шар, пока он не коснётся прямой x + 2y = 2, и отмечает точку касания. Переключатель «Сломать» берёт p = 1/2 — формулу, которая уже не задаёт норму.',
        'The knob “The ℓp norm” chooses the exponent p. The point P can be dragged with the mouse or moved with the knobs “Point P”; its three norms are next to it and also written in a line at the bottom. The Line switch inflates the ball until it touches the line x + 2y = 2 and marks the point of contact. The Break it switch takes p = 1/2, a formula that no longer gives a norm.',
      ),
      bi('Ромб касался прямой вершиной, где одна координата нулевая, а круг — в точке, где обе координаты ненулевые. Ниже объясняется, почему эта разница важна.', 'The diamond touched the line with a corner, where one coordinate is zero, and the circle at a point where both coordinates are nonzero. Below it is explained why this difference matters.'),
    ),
    text(
      'sparse',
      'Касание с прямой — модель задачи, которая встретится в курсе ещё не раз: среди всех векторов, удовлетворяющих условию, найти самый короткий. Ответ зависит от того, какой нормой мерить. Круг $\\ell_2$ касается прямой x + 2y = 2 в точке $(0{,}4; 0{,}8)$, где обе координаты ненулевые. Ромб $\\ell_1$ касается её вершиной $(0; 1)$, где первая координата равна нулю. У ромба острые углы на осях, поэтому норма $\\ell_1$ охотно выбирает ответы с нулями. В задачах с тысячами координат это значит, что большинство из них обнуляется, и ответ получается разреженным; модуль об оптимизации вернётся к этому.\n\nСломанная модель с $p = 1/2$ показала, где кончаются нормы. Её «шар» вогнут, как звезда, и неравенство треугольника нарушается: векторы $(1; 0)$ и $(0; 1)$ имеют «длину» 1, а их сумма $(1; 1)$ — длину $(1 + 1)^2 = 4$. Формула с $p < 1$ нормой не является, и пользоваться ею как расстоянием нельзя.',
      'The contact with the line models a problem the course will meet more than once: among all vectors that satisfy a condition, find the shortest. The answer depends on which norm measures. The $\\ell_2$ circle touches the line x + 2y = 2 at $(0.4; 0.8)$, where both coordinates are nonzero. The $\\ell_1$ diamond touches it with the corner $(0; 1)$, where the first coordinate is zero. The diamond has sharp corners on the axes, so the $\\ell_1$ norm readily picks answers with zeros. In problems with thousands of coordinates this means that most of them become zero, and the answer is sparse; the module on optimization comes back to this.\n\nThe broken model with $p = 1/2$ showed where norms end. Its “ball” is caved in like a star, and the triangle inequality fails: the vectors $(1; 0)$ and $(0; 1)$ have “length” 1, and their sum $(1; 1)$ has length $(1 + 1)^2 = 4$. A formula with $p < 1$ is not a norm, and it cannot be used as a distance.',
      'explain',
      bi('Почему ℓ₁ любит нули', 'Why ℓ₁ likes zeros'),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример. Для $v = (3, -4, 12)$ норма $\\ell_1$ равна $3 + 4 + 12 = 19$, норма $\\ell_2$ равна $\\sqrt{9 + 16 + 144} = \\sqrt{169} = 13$, норма $\\ell_\\infty$ равна 12. Обратите внимание на порядок: $\\ell_\\infty \\le \\ell_2 \\le \\ell_1$. Так бывает для любого вектора, потому что наибольшая координата входит во все три меры, а остальные добавляют к ней всё больше при переходе от $\\ell_\\infty$ к $\\ell_1$.',
        'Let us work an example. For $v = (3, -4, 12)$ the $\\ell_1$ norm is $3 + 4 + 12 = 19$, the $\\ell_2$ norm is $\\sqrt{9 + 16 + 144} = \\sqrt{169} = 13$, and the $\\ell_\\infty$ norm is 12. Note the order: $\\ell_\\infty \\le \\ell_2 \\le \\ell_1$. This holds for every vector, because the largest coordinate enters all three measures, and the others add more and more to it on the way from $\\ell_\\infty$ to $\\ell_1$.',
      ),
    ),
    text('practice-intro', 'Задачи: косинусное сходство, три нормы одного вектора и два расстояния между точками города.', 'The tasks: cosine similarity, three norms of one vector, and two distances between points of a city.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.cos`, title: bi('Косинусное сходство', 'Cosine similarity'), prompt: bi('Найдите косинусное сходство векторов {u} и {v}. Ответ можно записать дробью.', 'Find the cosine similarity of the vectors {u} and {v}. The answer may be a fraction.'), gen: cosSim3 }),
    task({ id: `${MOD}.t.lp`, title: bi('Три нормы', 'Three norms'), prompt: bi('Найдите нормы $\\ell_1$, $\\ell_2$ и $\\ell_\\infty$ вектора {v} и запишите их тройкой в этом порядке.', 'Find the $\\ell_1$, $\\ell_2$ and $\\ell_\\infty$ norms of the vector {v} and write them as a triple in this order.'), gen: lpNorms }),
    task({ id: `${MOD}.t.dist`, title: bi('Два расстояния', 'Two distances'), prompt: bi('Курьер едет из точки {a} в точку {b} по сетке улиц. Найдите манхэттенское расстояние и обычное расстояние по прямой и запишите пару в этом порядке.', 'A courier rides from the point {a} to the point {b} along a street grid. Find the Manhattan distance and the ordinary straight-line distance and write the pair in this order.'), gen: distances }),
    task({ id: `${MOD}.t.rank`, title: bi('Какой товар ближе', 'Which product is closer'), prompt: bi('У запроса покупателя вектор $q = (1, 0, 1)$. У товаров векторы $a = (2, 0, 2)$, $b = (1, 1, 0)$ и $c = (0, 0, 5)$. Запишите косинусные сходства $q$ с $a$, $b$ и $c$ тройкой в этом порядке; можно с корнями, например sqrt(2)/2.', 'A customer’s query has the vector $q = (1, 0, 1)$. The products have the vectors $a = (2, 0, 2)$, $b = (1, 1, 0)$ and $c = (0, 0, 5)$. Write the cosine similarities of $q$ with $a$, $b$ and $c$ as a triple in this order; roots are allowed, for example sqrt(2)/2.'), spec: { type: 'tuple', value: ['1', '1/2', 'sqrt(2)/2'], tol: { abs: 1e-3 }, mistakes: [{ id: 'dot', answer: '(4, 1, 5)', why: bi('Это скалярные произведения. Сходство получают делением на произведение длин.', 'These are the dot products. The similarity comes from dividing by the product of the lengths.') }] } }),
    text(
      'proof-intro',
      'Пример с подробным рюкзаком показал, что сходство не меняется при удлинении вектора. Докажите это для любого положительного множителя.',
      'The example with the detailed backpack showed that the similarity does not change when a vector is lengthened. Prove it for any positive factor.',
      'explain',
    ),
    proof('cos-proof', COS_SCALE, bi('Сходство не зависит от длины', 'Similarity does not depend on length'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-134`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Чему равно косинусное сходство векторов $u$ и $-3u$ для ненулевого $u$?', 'What is the cosine similarity of the vectors $u$ and $-3u$ for a nonzero $u$?'), spec: { type: 'number', value: '-1', exact: true, mistakes: [{ id: 'abs', answer: '1', why: bi('Длина $-3u$ равна $3|u|$, но скалярное произведение $u \\cdot (-3u) = -3|u|^2$ отрицательно.', 'The length of $-3u$ is $3|u|$, but the dot product $u \\cdot (-3u) = -3|u|^2$ is negative.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-134-why`,
          bi('Почему поиск похожих товаров сравнивает косинусы углов, а не расстояния между концами векторов?', 'Why does similar-product search compare cosines of angles rather than distances between the tips of vectors?'),
          options(
            [bi('Косинус не меняется, когда вектор товара удлиняется', 'The cosine does not change when a product vector gets longer'), bi('Подробное описание удлиняет вектор, не меняя направления, а сходство зависит только от направления.', 'A detailed description lengthens the vector without changing its direction, and similarity depends only on direction.')],
            [bi('Косинус считается быстрее расстояния', 'The cosine is faster to compute than distance'), bi('По числу действий они почти одинаковы; дело в том, что расстояние зависит от длины векторов.', 'They take almost the same number of operations; the point is that distance depends on the length of the vectors.')],
            [bi('Расстояние не определено для векторов из 300 чисел', 'Distance is not defined for vectors of 300 numbers'), bi('Длина разности определена в любой размерности; она отвечает не на тот вопрос.', 'The length of the difference is defined in any dimension; it answers the wrong question.')],
          ),
          { concepts: ['csmath.cosine-similarity'] },
        ),
        math(`${MOD}.q.exit-134-l1`, bi('Найдите норму $\\ell_1$ вектора $(-2, 5, 0, -1)$.', 'Find the $\\ell_1$ norm of the vector $(-2, 5, 0, -1)$.'), { type: 'number', value: '8', exact: true, mistakes: [{ id: 'signed', answer: '2', why: bi('Норма складывает модули: 2 + 5 + 0 + 1 = 8.', 'The norm adds absolute values: 2 + 5 + 0 + 1 = 8.') }] }, { concepts: ['csmath.lp-norms'] }),
        mcq(
          `${MOD}.q.exit-134-ball`,
          bi('Какую форму имеет единичный шар нормы $\\ell_\\infty$ на плоскости?', 'What shape is the unit ball of the $\\ell_\\infty$ norm in the plane?'),
          options(
            [bi('Квадрат со сторонами вдоль осей', 'A square with sides along the axes'), bi('Условие max(|x|, |y|) ≤ 1 значит −1 ≤ x ≤ 1 и −1 ≤ y ≤ 1.', 'The condition max(|x|, |y|) ≤ 1 means −1 ≤ x ≤ 1 and −1 ≤ y ≤ 1.')],
            [bi('Ромб с вершинами на осях', 'A diamond with corners on the axes'), bi('Ромб — шар нормы ℓ₁, где |x| + |y| ≤ 1.', 'The diamond is the ball of the ℓ₁ norm, where |x| + |y| ≤ 1.')],
            [bi('Круг', 'A disc'), bi('Круг — шар нормы ℓ₂, обычной длины.', 'The disc is the ball of the ℓ₂ norm, the ordinary length.')],
          ),
          { concepts: ['csmath.lp-norms'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 13.5 The vector space ────────────────────────────────────────────────

export const L135: Lesson = {
  id: 'csmath.vector-spaces',
  block: 'csmath',
  title: bi('Векторное пространство', 'The vector space'),
  summary: bi(
    'Вы видите, что многочлены, функции и записанные сигналы складываются и умножаются на число так же, как списки, узнаёте, что такое векторное пространство и подпространство, и находите базис решений одного уравнения.',
    'You see that polynomials, functions and recorded signals add and scale just like lists, learn what a vector space and a subspace are, and find a basis of the solutions of one equation.',
  ),
  introduces: ['csmath.vector-space', 'csmath.subspace'],
  uses: ['csmath.vector', 'csmath.vector-ops', 'csmath.linear-combination', 'csmath.span', 'csmath.linear-independence', 'csmath.basis', 'csmath.dimension', 'csmath.function', 'csmath.set'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(M13.vmls, M13.linearSpaces),
  sections: [
    text(
      'hook',
      'Звук в компьютере хранится списком чисел: микрофон, например, сорок восемь тысяч раз в секунду записывает, насколько сжат воздух. Чтобы смешать голос и музыку, программа складывает два списка по числам, а чтобы сделать музыку тише, умножает её список на 0,3. Это сложение векторов и умножение на число, только векторы очень длинные. Но тот же звук можно описать и функцией времени, и тогда смешивание — сложение функций. Получается, что функции ведут себя как векторы. Этот урок выясняет, что общего у списков, функций и многочленов и что из этого следует.',
      'Sound in a computer is stored as a list of numbers: a microphone records, for example, forty-eight thousand times a second how much the air is compressed. To mix a voice and music, a program adds the two lists number by number, and to make the music quieter, it multiplies its list by 0.3. This is vector addition and scaling, only the vectors are very long. But the same sound can also be described by a function of time, and then mixing is adding functions. It turns out that functions behave like vectors. This lesson finds out what lists, functions and polynomials have in common and what follows from it.',
      'hook',
    ),
    text(
      'look-intro',
      'Живая модель показывает две функции, f и g, и их комбинацию a·f + b·g. Сначала меняйте коэффициенты и смотрите, как бирюзовая кривая собирается из двух коричневых. Затем включите «Показать отсчёты»: функция превратится в девять чисел, как звук в компьютере. После этого выберите набор «с условием f(0) = 0» и посмотрите, где окажется красная точка при x = 0. Затем при a = b = 1 переключите набор на «с условием f(0) = 1»: модель спросит, чему теперь равна сумма при x = 0.',
      'The living model shows two functions, f and g, and their combination a·f + b·g. First change the coefficients and watch the teal curve assemble from the two brown ones. Then turn on “Show samples”: the function turns into nine numbers, like sound in a computer. After that choose the set “with f(0) = 0” and see where the red point lands at x = 0. Then, at a = b = 1, switch the set to “with f(0) = 1”: the model will ask what the sum is now at x = 0.',
      'look',
    ),
    model(
      'signals',
      'csmath.m13.signals',
      bi(
        'Ручка «Какие функции взяты» выбирает пару f и g из одного из трёх наборов. Ручки a и b задают коэффициенты комбинации. Переключатель «Показать отсчёты» рисует значения комбинации в девяти точках. Красная точка на вертикальной оси — значение комбинации при x = 0. Переключатель «Сломать» заменяет сложение функций на f + g + 1.',
        'The knob “Which functions are taken” picks the pair f and g from one of three sets. The knobs a and b set the coefficients of the combination. The switch “Show samples” draws the values of the combination at nine points. The red point on the vertical axis is the value of the combination at x = 0. The Break it switch replaces the addition of functions by f + g + 1.',
      ),
      bi('Функции складывались по точкам, как координаты, а набор с условием f(0) = 1 выпустил сумму наружу. Ниже это становится определениями.', 'The functions added point by point, like coordinates, and the set with f(0) = 1 let the sum escape. Below, this becomes definitions.'),
    ),
    text(
      'space',
      'Всё, что мы делали с векторами, опиралось на два действия и на законы, которым они подчиняются: сложение не зависит от порядка и расстановки скобок, есть нулевой элемент и противоположный к каждому, умножение на число вносится в скобки, $k(u + v) = ku + kv$ и $(k + m)u = ku + mu$, а умножение на 1 ничего не меняет. Любое множество, где определены сложение и умножение на число с этими законами, называют [[csmath.vector-space|векторным пространством]], а его элементы — векторами, даже если это вовсе не стрелки.\n\nФункции на отрезке образуют векторное пространство: $(f + g)(x) = f(x) + g(x)$ и $(kf)(x) = k \\cdot f(x)$, а нулём служит функция, которая всюду равна нулю. Многочлены степени не выше 2 тоже образуют пространство: многочлен $c_2 x^2 + c_1 x + c_0$ задаётся тройкой коэффициентов $(c_2, c_1, c_0)$, и складываются многочлены так же, как тройки. Базис этого пространства — $x^2$, $x$, $1$, и его размерность равна 3. Сломанная модель показала, что законы не формальность: с «сложением» $f \\oplus g = f + g + 1$ нулевая функция перестаёт быть нулём, и всё, что мы знаем о комбинациях, ломается.',
      'Everything we did with vectors rested on two actions and the laws they obey: addition does not depend on order or brackets, there is a zero element and an opposite for each element, scaling can be multiplied into brackets, $k(u + v) = ku + kv$ and $(k + m)u = ku + mu$, and multiplying by 1 changes nothing. Any set with addition and scaling obeying these laws is called a [[csmath.vector-space|vector space]], and its elements are called vectors, even if they are not arrows at all.\n\nFunctions on an interval form a vector space: $(f + g)(x) = f(x) + g(x)$ and $(kf)(x) = k \\cdot f(x)$, and the zero is the function that equals zero everywhere. Polynomials of degree at most 2 form a space too: the polynomial $c_2 x^2 + c_1 x + c_0$ is given by the triple of coefficients $(c_2, c_1, c_0)$, and polynomials add just like triples. A basis of this space is $x^2$, $x$, $1$, and its dimension is 3. The broken model showed that the laws are not a formality: with the “addition” $f \\oplus g = f + g + 1$ the zero function stops being zero, and everything we know about combinations breaks.',
      'explain',
      bi('Векторное пространство', 'The vector space'),
    ),
    ...history(
      'history',
      bi('Откуда взялось векторное пространство', 'Where the vector space came from'),
      bi('Идею векторов с независимостью и числом измерений изложил Герман Грассман в 1844 году в книге «Учение о протяжённости», которую почти никто не смог прочесть. Первое определение через законы действий дал Джузеппе Пеано в 1888 году.', 'The idea of vectors with independence and a number of dimensions was set out by Hermann Grassmann in 1844 in the book Die Ausdehnungslehre, which almost no one managed to read. The first definition through the laws of the operations was given by Giuseppe Peano in 1888.'),
      bi(
        'В 1844 году немецкий математик Герман Грассман выпустил книгу «Die Ausdehnungslehre», «Учение о протяжённости». В ней были сложение и умножение на число для величин любой природы, линейно независимые и зависимые наборы и идея числа измерений, хотя самого слова «размерность» Грассман не употреблял. Книга была написана так трудно, что математики её не приняли, и в 1862 году Грассман издал переработанную, более понятную версию.\n\nОпределение, которое по существу используется и сегодня, появилось через сорок четыре года после первой книги. В 1888 году итальянский математик Джузеппе Пеано выпустил в Турине книгу «Calcolo geometrico secondo l’Ausdehnungslehre di H. Grassmann», «Геометрическое исчисление по Учению о протяжённости Грассмана». В ней он перечислил законы сложения и умножения на число и назвал всякое множество, где они выполняются, «линейной системой». Число измерений Пеано определил как наибольшее число линейно независимых элементов и показал, что многочлены степени n образуют систему с n + 1 измерениями, а многочлены любой степени — систему с бесконечным числом измерений.',
        'In 1844 the German mathematician Hermann Grassmann published the book Die Ausdehnungslehre, “The theory of extension”. It had addition and scaling for quantities of any kind, linearly independent and dependent sets, and the idea of a number of dimensions, although Grassmann did not use the word “dimension” itself. The book was written so obscurely that mathematicians did not accept it, and in 1862 Grassmann published a reworked, clearer version.\n\nThe definition that is essentially still used today appeared forty-four years after the first book. In 1888 the Italian mathematician Giuseppe Peano published in Turin the book Calcolo geometrico secondo l’Ausdehnungslehre di H. Grassmann, “Geometric calculus according to Grassmann’s theory of extension”. In it he listed the laws of addition and scaling and called every set where they hold a “sistema lineare”. Peano defined the number of dimensions as the largest number of linearly independent elements and showed that polynomials of degree n form a system with n + 1 dimensions, and polynomials of any degree a system with infinitely many dimensions.',
      ),
    ),
    text(
      'subspace',
      'Внутри пространства бывают части, которые сами являются пространствами. Множество $W$ векторов пространства называют [[csmath.subspace|подпространством]], если оно содержит нулевой вектор, а сумма двух векторов из $W$ и произведение вектора из $W$ на число снова лежат в $W$. Законы действий в $W$ выполняются сами, потому что выполняются во всём пространстве; проверять нужно только, что действия не выводят наружу.\n\nНа модели функции с $f(0) = 0$ образовали подпространство: если $f(0) = 0$ и $g(0) = 0$, то $(af + bg)(0) = 0$. Функции с $f(0) = 1$ подпространства не образовали, потому что $(f + g)(0) = 2$, и к тому же в этом наборе нет нулевой функции. На плоскости подпространства — это начало координат, прямые через начало и вся плоскость. Прямая, которая не проходит через начало, подпространством не является. Оболочка любого набора векторов — подпространство: комбинация комбинаций снова комбинация.',
      'Inside a space there are parts that are spaces themselves. A set $W$ of vectors of a space is called a [[csmath.subspace|subspace]] if it contains the zero vector, and the sum of two vectors of $W$ and the product of a vector of $W$ by a number lie in $W$ again. The laws of the operations hold in $W$ on their own, because they hold in the whole space; one only needs to check that the operations do not lead outside.\n\nOn the model the functions with $f(0) = 0$ formed a subspace: if $f(0) = 0$ and $g(0) = 0$, then $(af + bg)(0) = 0$. The functions with $f(0) = 1$ did not form a subspace, because $(f + g)(0) = 2$, and moreover this set has no zero function. In the plane the subspaces are the origin, the lines through the origin and the whole plane. A line that does not pass through the origin is not a subspace. The span of any set of vectors is a subspace: a combination of combinations is again a combination.',
      'explain',
      bi('Подпространство', 'The subspace'),
    ),
    text(
      'solutions',
      'Важнейший пример подпространства — решения однородного уравнения, у которого справа ноль. Возьмём векторы $(x, y, z)$ с $x + 2y - z = 0$. Ноль уравнению удовлетворяет, сумма решений и решение, умноженное на число, тоже, поэтому решения образуют подпространство. Какое это подпространство? Переменные $y$ и $z$ можно выбрать любыми, а $x$ тогда равен $-2y + z$. Значит, каждое решение имеет вид $(-2y + z, y, z) = y(-2, 1, 0) + z(1, 0, 1)$. Векторы $(-2, 1, 0)$ и $(1, 0, 1)$ независимы и порождают все решения, то есть образуют базис подпространства, и это плоскость размерности 2. Так же решается одно уравнение с любым числом неизвестных: каждая свободная переменная даёт один вектор базиса.',
      'The most important example of a subspace is the solutions of a homogeneous equation, one with zero on the right. Take the vectors $(x, y, z)$ with $x + 2y - z = 0$. Zero satisfies the equation, and so do the sum of solutions and a solution multiplied by a number, so the solutions form a subspace. Which subspace is it? The variables $y$ and $z$ can be chosen freely, and then $x$ equals $-2y + z$. So every solution has the form $(-2y + z, y, z) = y(-2, 1, 0) + z(1, 0, 1)$. The vectors $(-2, 1, 0)$ and $(1, 0, 1)$ are independent and span all solutions, that is, they form a basis of the subspace, and it is a plane of dimension 2. One equation with any number of unknowns is solved the same way: every free variable gives one basis vector.',
      'explain',
      bi('Решения уравнения как подпространство', 'Solutions of an equation as a subspace'),
    ),
    formula('sol-f', 'x + 2y - z = 0 \\iff (x, y, z) = y\\,(-2, 1, 0) + z\\,(1, 0, 1)', bi('Каждая свободная переменная даёт свой вектор базиса', 'Every free variable gives its own basis vector')),
    check('sub-why', [
      mcq(
        `${MOD}.q.sub-plane`,
        bi('Почему множество векторов $(x, y)$ с $x + y = 1$ не является подпространством?', 'Why is the set of vectors $(x, y)$ with $x + y = 1$ not a subspace?'),
        options(
          [bi('В нём нет нулевого вектора', 'It does not contain the zero vector'), bi('0 + 0 = 0 ≠ 1; к тому же сумма двух его векторов даёт x + y = 2.', '0 + 0 = 0 ≠ 1; besides, the sum of two of its vectors gives x + y = 2.')],
          [bi('Это прямая, а прямая не бывает подпространством', 'It is a line, and a line is never a subspace'), bi('Прямая через начало координат — подпространство; эта прямая через начало не проходит.', 'A line through the origin is a subspace; this line does not pass through the origin.')],
          [bi('В нём бесконечно много векторов', 'It has infinitely many vectors'), bi('Подпространства тоже бесконечны, кроме одного только нуля.', 'Subspaces are infinite too, except the one consisting of zero alone.')],
        ),
        { concepts: ['csmath.subspace'] },
      ),
    ]),
    text('practice-intro', 'Задачи: разложить многочлен по двум другим, найти размерность пространства многочленов и базис решений одного уравнения.', 'The tasks: expand a polynomial in two others, find the dimension of a space of polynomials, and find a basis of the solutions of one equation.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.poly`, title: bi('Многочлен как комбинация', 'A polynomial as a combination'), prompt: bi('Даны {p1} и {p2}. Найдите числа $a$ и $b$, для которых $a p_1 + b p_2 = $ {q}, и запишите пару $(a, b)$.', 'Given {p1} and {p2}. Find the numbers $a$ and $b$ with $a p_1 + b p_2 = $ {q}, and write the pair $(a, b)$.'), gen: polyCoords }),
    task({ id: `${MOD}.t.poly-dim`, prompt: bi('Какова размерность пространства многочленов степени не выше 4?', 'What is the dimension of the space of polynomials of degree at most 4?'), spec: { type: 'number', value: '5', exact: true, mistakes: [{ id: 'four', answer: '4', why: bi('Базис — $x^4, x^3, x^2, x, 1$: свободный член тоже коэффициент.', 'A basis is $x^4, x^3, x^2, x, 1$: the constant term is a coefficient too.') }] } }),
    task({ id: `${MOD}.t.sol-basis`, prompt: bi('Найдите базис подпространства решений уравнения $x - 3y + 2z = 0$ и запишите векторы через запятую, например $(1, 2, 3), (4, 5, 6)$.', 'Find a basis of the subspace of solutions of the equation $x - 3y + 2z = 0$ and write the vectors separated by commas, for example $(1, 2, 3), (4, 5, 6)$.'), spec: { type: 'kernel-basis', matrix: [['1', '-3', '2']], mistakes: [{ id: 'sign', answer: '(-3, 1, 0), (2, 0, 1)', why: bi('Подставьте первый вектор: −3 − 3 = −6 ≠ 0. Из уравнения x = 3y − 2z.', 'Substitute the first vector: −3 − 3 = −6 ≠ 0. From the equation x = 3y − 2z.') }, { id: 'one', answer: '(3, 1, 0)', why: bi('Свободных переменных две, y и z, поэтому в базисе два вектора.', 'There are two free variables, y and z, so the basis has two vectors.') }] } }),
    text(
      'proof-intro',
      'Рассуждение о решениях уравнения стоит записать строго: оно повторится в следующих модулях для уравнений с любым числом неизвестных.',
      'The argument about the solutions of an equation is worth writing strictly: it will recur in the following modules for equations with any number of unknowns.',
      'explain',
    ),
    proof('sub-proof', SOLUTIONS_SUBSPACE, bi('Решения однородного уравнения — подпространство', 'The solutions of a homogeneous equation form a subspace'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-135`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Многочлены степени не выше 3 с $p(1) = 0$ образуют подпространство. Какова его размерность?', 'Polynomials of degree at most 3 with $p(1) = 0$ form a subspace. What is its dimension?'), spec: { type: 'number', value: '3', exact: true, mistakes: [{ id: 'four', answer: '4', why: bi('Условие $p(1) = c_3 + c_2 + c_1 + c_0 = 0$ — одно уравнение на четыре коэффициента, и свободных остаётся три.', 'The condition $p(1) = c_3 + c_2 + c_1 + c_0 = 0$ is one equation on four coefficients, and three remain free.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-135-space`,
          bi('Что делает многочлены степени не выше 2 векторным пространством?', 'What makes the polynomials of degree at most 2 a vector space?'),
          options(
            [bi('Их можно складывать и умножать на число, и выполняются законы этих действий', 'They can be added and scaled, and the laws of these operations hold'), bi('Сумма и кратное многочлена степени не выше 2 снова такие же, а законы наследуются от чисел.', 'Sums and multiples of polynomials of degree at most 2 are again such polynomials, and the laws are inherited from numbers.')],
            [bi('Их графики — стрелки на плоскости', 'Their graphs are arrows in the plane'), bi('Графики — кривые, а не стрелки; векторами многочлены делают действия и законы.', 'Graphs are curves, not arrows; the operations and laws are what make polynomials vectors.')],
            [bi('У каждого из них ровно три корня', 'Each of them has exactly three roots'), bi('Корней у многочлена степени 2 не больше двух, и к векторному пространству это отношения не имеет.', 'A polynomial of degree 2 has at most two roots, and this has nothing to do with a vector space.')],
          ),
          { concepts: ['csmath.vector-space'] },
        ),
        math(`${MOD}.q.exit-135-dim`, bi('Какова размерность подпространства решений уравнения $x_1 + x_2 + x_3 + x_4 = 0$ в $\\mathbb{R}^4$?', 'What is the dimension of the subspace of solutions of the equation $x_1 + x_2 + x_3 + x_4 = 0$ in $\\mathbb{R}^4$?'), { type: 'number', value: '3', exact: true, mistakes: [{ id: 'four', answer: '4', why: bi('Одно уравнение связывает четыре переменные, и свободных остаётся три.', 'One equation ties four variables, and three remain free.') }] }, { concepts: ['csmath.subspace', 'csmath.dimension'] }),
        mcq(
          `${MOD}.q.exit-135-sub`,
          bi('Какое из множеств — подпространство плоскости?', 'Which of these sets is a subspace of the plane?'),
          options(
            [bi('Все векторы $(x, y)$ с $y = 3x$', 'All vectors $(x, y)$ with $y = 3x$'), bi('Это прямая через начало: она содержит ноль, и суммы и кратные остаются на ней.', 'It is a line through the origin: it contains zero, and sums and multiples stay on it.')],
            [bi('Все векторы $(x, y)$ с $y = 3x + 1$', 'All vectors $(x, y)$ with $y = 3x + 1$'), bi('Эта прямая не проходит через начало координат.', 'This line does not pass through the origin.')],
            [bi('Все векторы с $x \\ge 0$', 'All vectors with $x \\ge 0$'), bi('Умножение на −1 выводит из этого множества.', 'Multiplying by −1 leads out of this set.')],
          ),
          { concepts: ['csmath.subspace'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
