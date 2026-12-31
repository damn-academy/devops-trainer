// Lessons 15.1–15.2 of module 15 «Ортогональность и наименьшие квадраты»
// (plan §5, module 15): orthogonality and the projection onto a line and a
// plane with the model «тень на плоскость», and least squares with the model
// «пружинки» and the normal equations as the condition «the error is
// perpendicular to the plane of the columns». The working problem of the
// module, the best line through measurements of a service's response time,
// opens lesson 15.1, is solved in 15.2 and comes back in the final lesson.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from '../m13/kit';
import { M14 } from '../m14/kit';
import { distLine2, gram32, lsLine4, lsSystem3, projLine3, projMatLine } from './problems/least-squares';
import { CLOSEST, NORMAL } from './proofs';

const MOD = 'csmath.m15';

// ── 15.1 Orthogonality and projection ────────────────────────────────────

export const L151: Lesson = {
  id: 'csmath.orthogonal-projection',
  block: 'csmath',
  title: bi('Ортогональность и проекция', 'Orthogonality and projection'),
  summary: bi(
    'Вы узнаёте, почему лучшую прямую через замеры ищут как ближайшую точку, двигаете вектор над плоскостью и видите, что ошибка от ближайшей точки всегда перпендикулярна плоскости, а затем выводите формулу проекции на прямую и её матрицу.',
    'You learn why the best line through measurements is looked for as a closest point, move a vector above a plane and see that the error from the closest point is always perpendicular to the plane, and then derive the formula of the projection onto a line and its matrix.',
  ),
  introduces: ['csmath.orthogonality', 'csmath.projection'],
  uses: ['csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine', 'csmath.subspace', 'csmath.basis', 'csmath.matrix', 'csmath.matrix-multiplication'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'hook',
      'Команда измеряет время ответа сервиса при разной нагрузке. При 100 запросах в секунду ответ приходит за 3 мс, при 200 — за 4 мс, при 300 снова за 4 мс, а дальше 6, 7 и 6 мс при нагрузке 400, 500 и 600 запросов в секунду. На графике точки лежат почти на прямой, но не точно: замеры шумят. Команде нужна одна прямая, чтобы предсказывать время ответа при нагрузке, которой ещё не было. Какая прямая лучшая, и можно ли найти её формулой, а не подбором на глаз?',
      'A team measures the response time of a service at different loads. At 100 requests per second the answer comes in 3 ms, at 200 in 4 ms, at 300 again in 4 ms, and then 6, 7 and 6 ms at loads of 400, 500 and 600 requests per second. On a chart the dots lie almost on a line, but not exactly: the measurements are noisy. The team needs one line to predict the response time at a load that has not happened yet. Which line is the best, and can it be found by a formula rather than by eye?',
      'hook',
    ),
    model(
      'shadow',
      'csmath.m15.shadow',
      bi(
        'Кнопки «Поднять конец b на 0,5» и «Наклонить плоскость ещё на 15°» делают первые шаги за вас. Ручки «Конец b: x», «Конец b: y» и «Конец b: z» двигают конец коричневого вектора b. Ручка «Наклон плоскости» поворачивает серую плоскость вокруг оси x, а «Поворот рисунка» и «Наклон камеры» меняют только точку зрения; рисунок можно и тянуть мышью. Бирюзовая стрелка p — тень b на плоскости, красная стрелка e идёт от тени к концу b, а бирюзовые точки у основания e отмечают прямой угол. Слева выписаны координаты и два скалярных произведения e·a₁ и e·a₂: зелёные нули значат, что e перпендикулярна плоскости. Флажок в группе «Сломать проекцию» опускает тень вертикально вниз, как свет лампы под потолком.',
        'The buttons “Raise the tip of b by 0.5” and “Tilt the plane by 15° more” take the first steps for you. The knobs “Tip of b: x”, “Tip of b: y” and “Tip of b: z” move the tip of the brown vector b. The knob “Tilt of the plane” turns the grey plane about the x axis, while “Turn of the drawing” and “Camera tilt” change only the point of view; you can also drag the drawing with the mouse. The teal arrow p is the shadow of b on the plane, the red arrow e goes from the shadow to the tip of b, and the teal dots at the foot of e mark the right angle. On the left the coordinates and two dot products e·a₁ and e·a₂ are written: green zeros mean that e is perpendicular to the plane. The checkbox in the group “Break the projection” drops the shadow straight down, like the light of a lamp under the ceiling.',
      ),
      bi('Пока тень падала по перпендикуляру, оба скалярных произведения e·a₁ и e·a₂ оставались нулями, и любая другая точка плоскости была дальше от b. Вертикальная тень на наклонной плоскости давала ошибку длиннее.', 'While the shadow fell along the perpendicular, both dot products e·a₁ and e·a₂ stayed zero, and every other point of the plane was farther from b. The vertical shadow on a tilted plane gave a longer error.'),
    ),
    text(
      'hook-more',
      'Этот модуль отвечает на вопрос в три шага. Сначала нужно решить более простую задачу: найти точку прямой или плоскости, ближайшую к данному вектору. В следующем уроке окажется, что лучшая прямая через замеры — это ответ на такую задачу в пространстве из шести измерений. Ближайшая точка находится одним условием, и этот урок его выводит.',
      'This module answers in three steps. First a simpler problem has to be solved: find the point of a line or a plane closest to a given vector. In the next lesson it turns out that the best line through the measurements is the answer to such a problem in a space of six dimensions. The closest point is found by one condition, and this lesson derives it.',
    ),
    text(
      'look-intro',
      'В модели выше серая плоскость натянута на два вектора a₁ и a₂, а коричневый вектор b висит над ней. Бирюзовый вектор p — точка плоскости, ближайшая к концу b, мы будем называть его тенью b. Красный вектор e = b − p соединяет тень с концом b. Начните с кнопки «Поднять конец b на 0,5» под рисунком и посмотрите, что происходит с тенью. Когда вы измените высоту второй раз, модель спросит, что станет с тенью, и ответ нужно дать по тому, что вы увидели.\n\nПотом сделайте три вещи. Поверните рисунок мышью и посмотрите на точки у основания e: они отмечают прямой угол. Наклоните плоскость ручкой «Наклон плоскости» и проверьте, что прямой угол сохранился. Затем включите поломку, при которой тень падает вертикально вниз, и сравните длину ошибки в подписи над рисунком.',
      'In the model above the grey plane is spanned by two vectors a₁ and a₂, and the brown vector b hangs above it. The teal vector p is the point of the plane closest to the tip of b; we will call it the shadow of b. The red vector e = b − p joins the shadow to the tip of b. Start with the button “Raise the tip of b by 0.5” under the drawing and watch what happens to the shadow. When you change the height a second time, the model will ask what happens to the shadow, and the answer should come from what you saw.\n\nThen do three things. Turn the drawing with the mouse and look at the dots at the foot of e: they mark the right angle. Tilt the plane with the knob “Tilt of the plane” and check that the right angle stays. Then turn on the break that drops the shadow straight down and compare the length of the error in the caption above the drawing.',
      'look',
    ),
    text(
      'orthogonality',
      'Как показал урок о скалярном произведении, произведение $u \\cdot v = |u|\\,|v| \\cos\\theta$ обращается в ноль, когда угол между векторами прямой. Векторы с нулевым скалярным произведением называют [[csmath.orthogonality|ортогональными]], это другое слово для «перпендикулярных», которое работает в пространстве любой размерности, где угол уже не нарисуешь. Нулевой вектор ортогонален любому.\n\nВектор ортогонален подпространству, если он ортогонален каждому вектору этого подпространства. Проверять все векторы не нужно: достаточно проверить базис. Если $e \\cdot a_1 = 0$ и $e \\cdot a_2 = 0$, то для любой комбинации $e \\cdot (x_1 a_1 + x_2 a_2) = x_1 (e \\cdot a_1) + x_2 (e \\cdot a_2) = 0$. Поэтому модель следила только за двумя числами, e·a₁ и e·a₂.\n\nМодель показала главное свойство: у ближайшей к $b$ точки $p$ подпространства ошибка $e = b - p$ ортогональна подпространству. Обратное тоже верно, и доказательство в конце урока опирается на теорему Пифагора: если $e$ ортогональна плоскости, то для любой другой точки $v$ плоскости $|b - v|^2 = |e|^2 + |p - v|^2$, а это больше $|e|^2$. Такую точку $p$ называют [[csmath.projection|ортогональной проекцией]] $b$ на подпространство.',
      'As the lesson on the dot product showed, the product $u \\cdot v = |u|\\,|v| \\cos\\theta$ becomes zero when the angle between the vectors is a right angle. Vectors with a zero dot product are called [[csmath.orthogonality|orthogonal]]; it is another word for “perpendicular” that works in a space of any dimension, where an angle can no longer be drawn. The zero vector is orthogonal to every vector.\n\nA vector is orthogonal to a subspace if it is orthogonal to every vector of that subspace. There is no need to check all the vectors: checking a basis is enough. If $e \\cdot a_1 = 0$ and $e \\cdot a_2 = 0$, then for any combination $e \\cdot (x_1 a_1 + x_2 a_2) = x_1 (e \\cdot a_1) + x_2 (e \\cdot a_2) = 0$. That is why the model watched only two numbers, e·a₁ and e·a₂.\n\nThe model showed the main property: for the point $p$ of a subspace closest to $b$, the error $e = b - p$ is orthogonal to the subspace. The converse holds too, and the proof at the end of the lesson rests on Pythagoras: if $e$ is orthogonal to the plane, then for any other point $v$ of the plane $|b - v|^2 = |e|^2 + |p - v|^2$, which is greater than $|e|^2$. Such a point $p$ is called the [[csmath.projection|orthogonal projection]] of $b$ onto the subspace.',
      'explain',
      bi('Ортогональность и ближайшая точка', 'Orthogonality and the closest point'),
    ),
    text(
      'line',
      'Самый простой случай — проекция на прямую, натянутую на один вектор $a$. Тень лежит на прямой, поэтому $p = k a$ для какого-то числа $k$. Условие ортогональности даёт уравнение на $k$: $a \\cdot (b - k a) = 0$, откуда $a \\cdot b - k\\, (a \\cdot a) = 0$ и $k = \\dfrac{a \\cdot b}{a \\cdot a}$. В уроке о скалярном произведении длина тени получалась делением $u \\cdot v$ на $|v|$; здесь делят на $a \\cdot a = |a|^2$, потому что нужна не длина, а сам вектор $p = k a$, и второе деление на $|a|$ превращает $a$ в вектор длины 1.\n\nЧастный случай легко проверить. Если $b$ уже лежит на прямой, то $b = m a$, и формула даёт $k = m$, то есть $p = b$ и ошибка нулевая. Если $b$ перпендикулярен $a$, то $a \\cdot b = 0$, и тень сжимается в ноль. Обе ситуации — задачи модели под рисунком.',
      'The simplest case is the projection onto a line spanned by one vector $a$. The shadow lies on the line, so $p = k a$ for some number $k$. The orthogonality condition gives an equation for $k$: $a \\cdot (b - k a) = 0$, so $a \\cdot b - k\\, (a \\cdot a) = 0$ and $k = \\dfrac{a \\cdot b}{a \\cdot a}$. In the lesson on the dot product the length of a shadow came from dividing $u \\cdot v$ by $|v|$; here we divide by $a \\cdot a = |a|^2$, because what is needed is not the length but the vector $p = k a$ itself, and the second division by $|a|$ turns $a$ into a vector of length 1.\n\nSpecial cases are easy to check. If $b$ already lies on the line, then $b = m a$, and the formula gives $k = m$, that is, $p = b$ and the error is zero. If $b$ is perpendicular to $a$, then $a \\cdot b = 0$, and the shadow shrinks to zero. Both situations are tasks of the model under the drawing.',
      'explain',
      bi('Проекция на прямую', 'The projection onto a line'),
    ),
    formula('proj-f', 'p = \\frac{a \\cdot b}{a \\cdot a}\\, a, \\qquad e = b - p, \\qquad a \\cdot e = 0', bi('Проекция b на прямую, натянутую на a, и ошибка, перпендикулярная этой прямой', 'The projection of b onto the line spanned by a, and the error perpendicular to that line')),
    text(
      'matrix',
      'Проекция на прямую — линейное отображение: тень суммы равна сумме теней, а тень вектора, умноженного на число, умножается на то же число. Значит, у неё есть матрица. Чтобы её записать, удобно новое обозначение. Вектор $a$ мы пишем столбцом, а $a^T$ — тот же вектор, записанный строкой; эту операцию называют транспонированием. Произведение строки на столбец $a^T b$ — одно число, скалярное произведение $a \\cdot b$, а произведение столбца на строку $a a^T$ — квадратная матрица, у которой в строке $i$ и столбце $j$ стоит $a_i a_j$.\n\nТеперь $p = a \\dfrac{a^T b}{a^T a} = \\dfrac{a a^T}{a^T a}\\, b$, и матрица проекции на прямую равна $P = \\dfrac{a a^T}{a^T a}$. Для $a = (1; 2)$ получается $a^T a = 5$ и $P = \\frac{1}{5}\\begin{pmatrix} 1 & 2 \\\\ 2 & 4 \\end{pmatrix}$. У неё два заметных свойства. Её ранг равен 1, потому что все выходы лежат на одной прямой. И $P^2 = P$: тень тени — она сама, второй раз проецировать уже нечего.',
      'The projection onto a line is a linear map: the shadow of a sum is the sum of the shadows, and the shadow of a vector times a number is multiplied by the same number. So it has a matrix. To write it, a new notation helps. We write the vector $a$ as a column, and $a^T$ is the same vector written as a row; this operation is called transposition. The product of a row and a column $a^T b$ is one number, the dot product $a \\cdot b$, while the product of a column and a row $a a^T$ is a square matrix with $a_i a_j$ in row $i$ and column $j$.\n\nNow $p = a \\dfrac{a^T b}{a^T a} = \\dfrac{a a^T}{a^T a}\\, b$, and the matrix of the projection onto a line is $P = \\dfrac{a a^T}{a^T a}$. For $a = (1, 2)$ this gives $a^T a = 5$ and $P = \\frac{1}{5}\\begin{pmatrix} 1 & 2 \\\\ 2 & 4 \\end{pmatrix}$. It has two notable properties. Its rank is 1, because all the outputs lie on one line. And $P^2 = P$: the shadow of a shadow is itself, and there is nothing left to project the second time.',
      'explain',
      bi('Матрица проекции', 'The projection matrix'),
    ),
    formula('pmat-f', 'P = \\frac{a a^T}{a^T a}, \\qquad P^2 = P', bi('Матрица проекции на прямую, натянутую на a; повторная проекция ничего не меняет', 'The matrix of the projection onto the line spanned by a; projecting again changes nothing')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nСпроецируем $b = (2; 3)$ на прямую, натянутую на $a = (1; 1)$.\n\nСкалярные произведения: $a \\cdot b = 2 + 3 = 5$ и $a \\cdot a = 2$, поэтому $k = 5/2$ и $p = (2{,}5;\\ 2{,}5)$.\n\nОшибка $e = b - p = (-0{,}5;\\ 0{,}5)$.\n\nПроверка: $a \\cdot e = -0{,}5 + 0{,}5 = 0$, то есть ошибка перпендикулярна прямой, как и должна.\n\nМатрица той же проекции: $a a^T = \\begin{pmatrix} 1 & 1 \\\\ 1 & 1 \\end{pmatrix}$, делим на $a^T a = 2$ и получаем $P = \\begin{pmatrix} 1/2 & 1/2 \\\\ 1/2 & 1/2 \\end{pmatrix}$.\n\nУмножение $P b$ даёт те же $(2{,}5;\\ 2{,}5)$.',
        'Let us work through an example in full.\n\nProject $b = (2, 3)$ onto the line spanned by $a = (1, 1)$.\n\nThe dot products are $a \\cdot b = 2 + 3 = 5$ and $a \\cdot a = 2$, so $k = 5/2$ and $p = (2.5,\\ 2.5)$.\n\nThe error is $e = b - p = (-0.5,\\ 0.5)$.\n\nA check: $a \\cdot e = -0.5 + 0.5 = 0$, so the error is perpendicular to the line, as it must be.\n\nThe matrix of the same projection: $a a^T = \\begin{pmatrix} 1 & 1 \\\\ 1 & 1 \\end{pmatrix}$, divided by $a^T a = 2$, gives $P = \\begin{pmatrix} 1/2 & 1/2 \\\\ 1/2 & 1/2 \\end{pmatrix}$.\n\nThe product $P b$ gives the same $(2.5,\\ 2.5)$.',
      ),
    ),
    check('pmat-check', [
      mcq(
        `${MOD}.q.p-squared`,
        bi('Почему для матрицы проекции P² = P?', 'Why does a projection matrix satisfy P² = P?'),
        options(
          [bi('Тень уже на прямой, и её тень — она сама', 'The shadow is already on the line, and its shadow is itself'), bi('Pb лежит на прямой, а проекция точки прямой оставляет её на месте, поэтому P(Pb) = Pb.', 'Pb lies on the line, and the projection of a point of the line leaves it in place, so P(Pb) = Pb.')],
          [bi('Потому что у матрицы P на главной диагонали стоят одни единицы', 'Because the matrix P has nothing but ones on its main diagonal'), bi('У P для a = (1; 1) на диагонали стоят 1/2, а P² = P всё равно верно.', 'For a = (1, 1) the diagonal of P holds 1/2, and P² = P is still true.')],
          [bi('Потому что любая матрица в квадрате равна себе', 'Because any matrix squared equals itself'), bi('Уже поворот на 90° даёт в квадрате поворот на 180°, а не себя.', 'A turn by 90° squared already gives a turn by 180°, not itself.')],
        ),
        { concepts: ['csmath.projection'] },
      ),
    ]),
    text(
      'plane',
      'На плоскость, натянутую на два вектора, проецируют так же: тень — комбинация $p = x_1 a_1 + x_2 a_2$, а ошибка $b - p$ должна быть ортогональна и $a_1$, и $a_2$. Это два уравнения на два неизвестных $x_1$ и $x_2$. Если $a_1$ и $a_2$ ортогональны друг другу, уравнения распадаются, и проекция на плоскость равна сумме проекций на две прямые. В модели так и было: a₁ и a₂ перпендикулярны при любом наклоне. Если векторы не ортогональны, складывать тени нельзя, они перекрываются, и уравнения нужно решать вместе. Следующий урок записывает их для любого числа векторов одной формулой.',
      'Onto a plane spanned by two vectors the projection goes the same way: the shadow is a combination $p = x_1 a_1 + x_2 a_2$, and the error $b - p$ must be orthogonal to both $a_1$ and $a_2$. These are two equations in two unknowns $x_1$ and $x_2$. If $a_1$ and $a_2$ are orthogonal to each other, the equations split, and the projection onto the plane equals the sum of the projections onto the two lines. In the model this was the case: a₁ and a₂ are perpendicular at any tilt. If the vectors are not orthogonal, the shadows cannot be added, they overlap, and the equations must be solved together. The next lesson writes them for any number of vectors in one formula.',
      'explain',
      bi('Проекция на плоскость', 'The projection onto a plane'),
    ),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача просит проекцию на плоскость с перпендикулярным базисом, остальные идут с новыми числами при каждой попытке: проекция на прямую в пространстве, матрица проекции на прямую в плоскости и квадрат расстояния от точки до прямой. Дроби записывайте как 3/2.', 'Now compute on your own. The first task asks for a projection onto a plane with a perpendicular basis, and the others come with new numbers on every attempt: a projection onto a line in space, the matrix of the projection onto a line in the plane and the squared distance from a point to a line. Write fractions as 3/2.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.proj-plane`, title: bi('Тень на плоскость', 'A shadow on a plane'), prompt: bi('Плоскость натянута на перпендикулярные векторы $a_1 = (1, 1, 0)$ и $a_2 = (0, 0, 1)$. Найдите проекцию $b = (3, 1, 2)$ на эту плоскость.', 'The plane is spanned by the perpendicular vectors $a_1 = (1, 1, 0)$ and $a_2 = (0, 0, 1)$. Find the projection of $b = (3, 1, 2)$ onto this plane.'), spec: { type: 'vector', value: ['2', '2', '2'], mistakes: [{ id: 'one', answer: '(2, 2, 0)', why: bi('Это тень только на a₁. Плоскость натянута на оба вектора, и к ней нужно прибавить тень на a₂, (0, 0, 2).', 'This is the shadow on a₁ only. The plane is spanned by both vectors, and the shadow on a₂, (0, 0, 2), must be added.') }] } }),
    task({ id: `${MOD}.t.proj-line3`, title: bi('Проекция на прямую', 'A projection onto a line'), prompt: bi('Даны {a} и {b}. Найдите проекцию $b$ на прямую, натянутую на $a$.', 'Given {a} and {b}. Find the projection of $b$ onto the line spanned by $a$.'), gen: projLine3 }),
    task({ id: `${MOD}.t.proj-mat`, title: bi('Матрица проекции', 'A projection matrix'), prompt: bi('Найдите матрицу проекции на прямую, натянутую на {a}, и запишите её по строкам.', 'Find the matrix of the projection onto the line spanned by {a} and write it by rows.'), gen: projMatLine }),
    task({ id: `${MOD}.t.dist`, title: bi('Расстояние до прямой', 'The distance to a line'), prompt: bi('Даны {a} и {b}. Найдите квадрат расстояния от конца $b$ до прямой, натянутой на $a$, то есть $|e|^2$.', 'Given {a} and {b}. Find the squared distance from the tip of $b$ to the line spanned by $a$, that is, $|e|^2$.'), gen: distLine2 }),
    text(
      'proof-intro',
      'Модель показала, что точка с перпендикулярной ошибкой — ближайшая. Соберите доказательство этого для любого подпространства. Обратите внимание, какой вектор лежит в подпространстве, а какой перпендикулярен ему.',
      'The model showed that the point with a perpendicular error is the closest one. Assemble the proof of this for any subspace. Pay attention to which vector lies in the subspace and which is perpendicular to it.',
      'explain',
    ),
    proof('closest-proof', CLOSEST, bi('Проекция — ближайшая точка', 'The projection is the closest point'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-151`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Найдите матрицу проекции пространства на прямую, натянутую на $a = (1, 2, 2)$, и запишите её по строкам.', 'Find the matrix of the projection of space onto the line spanned by $a = (1, 2, 2)$ and write it by rows.'), spec: { type: 'matrix', value: [['1/9', '2/9', '2/9'], ['2/9', '4/9', '4/9'], ['2/9', '4/9', '4/9']], mistakes: [{ id: 'no-divide', answer: '(1, 2, 2), (2, 4, 4), (2, 4, 4)', why: bi('Это a·aᵀ без деления на aᵀa = 9.', 'This is a·aᵀ without dividing by aᵀa = 9.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-151-perp`,
          bi('Точка p плоскости — ближайшая к b. Что можно сказать о векторе b − p?', 'The point p of a plane is the closest to b. What can be said about the vector b − p?'),
          options(
            [bi('Он перпендикулярен каждому вектору плоскости', 'It is perpendicular to every vector of the plane'), bi('Это главное свойство проекции: ошибка ортогональна подпространству.', 'This is the main property of the projection: the error is orthogonal to the subspace.')],
            [bi('Он вертикален', 'It is vertical'), bi('Вертикален он только у горизонтальной плоскости; поломка модели показала, что вертикальная тень на наклонной плоскости дальше.', 'It is vertical only for a horizontal plane; the break of the model showed that a vertical shadow on a tilted plane is farther.')],
            [bi('Он параллелен вектору p, лежащему в плоскости', 'It is parallel to the vector p that lies in the plane'), bi('Ошибка перпендикулярна плоскости, а p лежит в ней, поэтому они перпендикулярны.', 'The error is perpendicular to the plane, and p lies in it, so they are perpendicular.')],
          ),
          { concepts: ['csmath.orthogonality', 'csmath.projection'] },
        ),
        math(`${MOD}.q.exit-151-proj`, bi('Найдите проекцию $b = (4, 2)$ на прямую, натянутую на $a = (1, 1)$.', 'Find the projection of $b = (4, 2)$ onto the line spanned by $a = (1, 1)$.'), { type: 'vector', value: ['3', '3'], mistakes: [{ id: 'no-divide', answer: '(6, 6)', why: bi('Вы умножили a на a·b = 6 и не разделили на a·a = 2.', 'You multiplied a by a·b = 6 and did not divide by a·a = 2.') }] }, { concepts: ['csmath.projection'] }),
        mcq(
          `${MOD}.q.exit-151-check`,
          bi('Как проверить, что вектор e ортогонален плоскости, натянутой на a₁ и a₂?', 'How do you check that a vector e is orthogonal to the plane spanned by a₁ and a₂?'),
          options(
            [bi('Проверить, что e·a₁ = 0 и e·a₂ = 0', 'Check that e·a₁ = 0 and e·a₂ = 0'), bi('Любой вектор плоскости — комбинация a₁ и a₂, и скалярное произведение с ним тоже ноль.', 'Every vector of the plane is a combination of a₁ and a₂, and the dot product with it is zero too.')],
            [bi('Проверить, что e·(a₁ + a₂) = 0', 'Check that e·(a₁ + a₂) = 0'), bi('Одного условия мало: e = a₁ − a₂ при |a₁| = |a₂| ему удовлетворяет, хотя лежит в плоскости.', 'One condition is not enough: e = a₁ − a₂ with |a₁| = |a₂| satisfies it while lying in the plane.')],
            [bi('Проверить, что |e| меньше |a₁| и |a₂|', 'Check that |e| is smaller than |a₁| and |a₂|'), bi('Длина ничего не говорит о направлении.', 'The length says nothing about the direction.')],
          ),
          { concepts: ['csmath.orthogonality'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 15.2 Least squares ───────────────────────────────────────────────────

export const L152: Lesson = {
  id: 'csmath.least-squares-lesson',
  block: 'csmath',
  title: bi('Наименьшие квадраты', 'Least squares'),
  summary: bi(
    'Вы подбираете прямую через замеры времени ответа руками и пружинками, видите, что сумма квадратов остатков — квадрат длины вектора ошибки, и выводите нормальные уравнения из условия «ошибка перпендикулярна плоскости столбцов».',
    'You fit a line through the measurements of the response time by hand and with springs, see that the sum of squared residuals is the squared length of the error vector, and derive the normal equations from the condition “the error is perpendicular to the plane of the columns”.',
  ),
  introduces: ['csmath.least-squares', 'csmath.normal-equations'],
  uses: ['csmath.projection', 'csmath.orthogonality', 'csmath.linear-system', 'csmath.column-space', 'csmath.matrix-vector', 'csmath.norm', 'csmath.gaussian-elimination'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'hook',
      'Вернёмся к замерам сервиса. Обозначим нагрузку $t$ в сотнях запросов в секунду и время ответа $y$ в миллисекундах: точки $(1; 3)$, $(2; 4)$, $(3; 4)$, $(4; 6)$, $(5; 7)$ и $(6; 6)$. Прямая $y = c + d t$ прошла бы через все точки, если бы выполнялись шесть равенств $c + d \\cdot 1 = 3$, $c + d \\cdot 2 = 4$ и так далее. Это система из шести уравнений с двумя неизвестными, и у неё нет решения: уже по первым двум $d = 1$ и $c = 2$, а третья точка дала бы 5 вместо 4.',
      'Back to the measurements of the service. Let $t$ be the load in hundreds of requests per second and $y$ the response time in milliseconds: the points $(1, 3)$, $(2, 4)$, $(3, 4)$, $(4, 6)$, $(5, 7)$ and $(6, 6)$. The line $y = c + d t$ would pass through all the points if the six equalities $c + d \\cdot 1 = 3$, $c + d \\cdot 2 = 4$ and so on held. This is a system of six equations in two unknowns, and it has no solution: the first two already give $d = 1$ and $c = 2$, and the third point would then give 5 instead of 4.',
      'hook',
    ),
    model(
      'springs',
      'csmath.m15.springs',
      bi(
        'Тяните мышью коричневые ручки на прямой: левая задаёт высоту прямой при t = 1, правая — при t = 6; ручки «Левая ручка» и «Правая ручка» делают то же с клавиатуры. Красные отрезки — пружинки от точек к прямой, красные квадраты построены на них. Слева записаны уравнение прямой, сумма квадратов сейчас, наименьшая возможная сумма и два числа Σr и Σt·r. Кнопка «Наклонить прямую круче» поднимает правый конец прямой и опускает левый, а «Отпустить прямую» ставит прямую в равновесие. Ручка «Замеры» подменяет пятый замер испорченным, а флажок «Пружинки по перпендикуляру» меряет расстояние до прямой по кратчайшему пути; тогда пунктиром остаётся прежнее решение для сравнения.',
        'Drag the brown handles on the line with the mouse: the left one sets the height of the line at t = 1, the right one at t = 6; the knobs “Left handle” and “Right handle” do the same from the keyboard. The red segments are springs from the dots to the line, and the red squares are built on them. On the left the equation of the line, the sum of squares now, the least possible sum and two numbers Σr and Σt·r are written. The button “Tilt the line steeper” raises the right end of the line and lowers the left one, and “Release the line” puts the line at rest. The knob “Measurements” replaces the fifth measurement with a spoilt one, and the checkbox “Springs along the perpendicular” measures the distance to the line along the shortest way; then the earlier solution stays as a dashed line for comparison.',
      ),
      bi('В равновесии с вертикальными пружинками красная площадь была наименьшей, а Σr и Σt·r обращались в ноль. Испорченный замер со своим огромным квадратом перетягивал прямую, а перпендикулярные пружинки давали другую прямую.', 'At rest with vertical springs the red area was the least, and Σr and Σt·r became zero. The spoilt measurement with its huge square pulled the line over, and the perpendicular springs gave another line.'),
    ),
    text(
      'hook-more',
      'Раз точного решения нет, нужно договориться, какое решение считать лучшим. Для каждой точки прямая ошибается на величину $r_i = y_i - (c + d t_i)$, её называют остатком, или [[csmath.least-squares|невязкой]]. Лучшей назовём прямую, у которой сумма квадратов остатков наименьшая. Модель выше показала, что это значит физически.',
      'Since there is no exact solution, we must agree on which solution counts as best. At each point the line misses by $r_i = y_i - (c + d t_i)$, called the [[csmath.least-squares|residual]]. We call best the line with the least sum of squared residuals. The model above showed what this means physically.',
    ),
    text(
      'look-intro',
      'В модели шесть тёмных точек — те же замеры, а бирюзовая прямая — модель $y = c + d t$, которую тянут за две коричневые ручки. От каждой точки к прямой идёт пружинка, и на ней построен красный квадрат. Площадь квадрата — квадрат остатка, поэтому вся красная площадь и есть сумма квадратов. Когда вы подвигаете прямую руками и нажмёте «Отпустить прямую», модель спросит, где она остановится.\n\nСначала нажмите «Наклонить прямую круче» несколько раз и попробуйте подобрать прямую руками, чтобы красная площадь стала меньше 2,5. Потом нажмите «Отпустить прямую» и посмотрите на числа Σr и Σt·r в левой колонке. Затем выберите испорченный замер и включите пружинки по перпендикуляру: оба раза прямая встаёт в другое место.',
      'In the model the six dark dots are the same measurements, and the teal line is the model $y = c + d t$, dragged by two brown handles. From every dot a spring goes to the line, and a red square is built on it. The area of a square is the squared residual, so the whole red area is the sum of squares. After you have moved the line by hand, the model will ask where it stops when released.\n\nFirst press “Tilt the line steeper” a few times and try to find a line by hand so that the red area falls below 2.5. Then press “Release the line” and look at the numbers Σr and Σt·r in the left column. Then choose the spoilt measurement and turn on the perpendicular springs: both times the line settles somewhere else.',
      'look',
    ),
    text(
      'geometry',
      'Запишем систему матрицей. Неизвестные — вектор $x = (c; d)$, правые части — вектор замеров $b = (3; 4; 4; 6; 7; 6)$, а матрица $A$ размера $6 \\times 2$ имеет первым столбцом шесть единиц, а вторым — нагрузки $(1; 2; 3; 4; 5; 6)$. Тогда предсказания прямой — это вектор $Ax$, остатки — вектор $b - Ax$, а сумма квадратов остатков — квадрат его длины $|b - Ax|^2$.\n\nТеперь задача стала геометрической. Векторы $Ax$ для всех $c$ и $d$ заполняют пространство столбцов $A$ — плоскость в шестимерном пространстве. Система $Ax = b$ не решается, потому что $b$ не лежит в этой плоскости. Наименьшая сумма квадратов — это наименьшее расстояние от $b$ до плоскости, а ближайшая точка плоскости — проекция $b$ из прошлого урока. Решить задачу [[csmath.least-squares|методом наименьших квадратов]] значит спроецировать $b$ на пространство столбцов.',
      'Let us write the system with a matrix. The unknowns are the vector $x = (c, d)$, the right-hand sides are the vector of measurements $b = (3, 4, 4, 6, 7, 6)$, and the $6 \\times 2$ matrix $A$ has six ones as its first column and the loads $(1, 2, 3, 4, 5, 6)$ as its second. Then the predictions of the line are the vector $Ax$, the residuals are the vector $b - Ax$, and the sum of squared residuals is its squared length $|b - Ax|^2$.\n\nNow the problem has become geometric. The vectors $Ax$ for all $c$ and $d$ fill the column space of $A$, a plane in six-dimensional space. The system $Ax = b$ cannot be solved because $b$ does not lie in this plane. The least sum of squares is the least distance from $b$ to the plane, and the closest point of the plane is the projection of $b$ from the previous lesson. Solving the problem by [[csmath.least-squares|least squares]] means projecting $b$ onto the column space.',
      'explain',
      bi('Сумма квадратов — это длина', 'The sum of squares is a length'),
    ),
    text(
      'normal',
      'Ближайшую точку $A\\hat x$ выделяет одно условие: ошибка $b - A\\hat x$ ортогональна каждому столбцу $A$. Скалярные произведения со всеми столбцами сразу удобно записать матрицей $A^T$, транспонированной к $A$: её строки — столбцы $A$. Условие превращается в $A^T (b - A\\hat x) = 0$, то есть $A^T A \\hat x = A^T b$. Это [[csmath.normal-equations|нормальные уравнения]]; слово «нормальный» здесь значит «перпендикулярный».\n\nДля замеров сервиса $A^T A$ — матрица $2 \\times 2$ из сумм: $\\begin{pmatrix} n & \\sum t_i \\\\ \\sum t_i & \\sum t_i^2 \\end{pmatrix} = \\begin{pmatrix} 6 & 21 \\\\ 21 & 91 \\end{pmatrix}$, а $A^T b = (\\sum y_i;\\ \\sum t_i y_i) = (30;\\ 118)$. Шесть уравнений без решения превратились в два уравнения с единственным решением. Два числа Σr и Σt·r в модели и были двумя строками условия $A^T(b - A\\hat x) = 0$: скалярные произведения вектора остатков со столбцом единиц и со столбцом нагрузок.',
      'The closest point $A\\hat x$ is singled out by one condition: the error $b - A\\hat x$ is orthogonal to every column of $A$. The dot products with all the columns at once are handy to write with the matrix $A^T$, the transpose of $A$: its rows are the columns of $A$. The condition turns into $A^T (b - A\\hat x) = 0$, that is, $A^T A \\hat x = A^T b$. These are the [[csmath.normal-equations|normal equations]]; the word “normal” here means “perpendicular”.\n\nFor the measurements of the service $A^T A$ is a $2 \\times 2$ matrix of sums: $\\begin{pmatrix} n & \\sum t_i \\\\ \\sum t_i & \\sum t_i^2 \\end{pmatrix} = \\begin{pmatrix} 6 & 21 \\\\ 21 & 91 \\end{pmatrix}$, and $A^T b = (\\sum y_i,\\ \\sum t_i y_i) = (30,\\ 118)$. Six equations without a solution have turned into two equations with exactly one solution. The two numbers Σr and Σt·r in the model were the two rows of the condition $A^T(b - A\\hat x) = 0$: the dot products of the residual vector with the column of ones and with the column of loads.',
      'explain',
      bi('Нормальные уравнения', 'The normal equations'),
    ),
    formula('normal-f', 'A^T (b - A\\hat x) = 0 \\quad\\Longleftrightarrow\\quad A^T A\\, \\hat x = A^T b', bi('Ошибка перпендикулярна столбцам A, и отсюда нормальные уравнения', 'The error is perpendicular to the columns of A, and this gives the normal equations')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Решим нормальные уравнения для сервиса до конца.\n\nСистема $6c + 21d = 30$, $21c + 91d = 118$.\n\nОпределитель $6 \\cdot 91 - 21 \\cdot 21 = 546 - 441 = 105$.\n\nПо правилу для системы $2 \\times 2$: $c = (91 \\cdot 30 - 21 \\cdot 118)/105 = 252/105 = 2{,}4$ и $d = (6 \\cdot 118 - 21 \\cdot 30)/105 = 78/105 \\approx 0{,}743$.\n\nПрямая $y = 2{,}4 + 0{,}743\\, t$ — та, на которой остановилась модель.\n\nПо ней сервис без нагрузки отвечал бы за 2,4 мс, а каждая сотня запросов в секунду добавляет около 0,74 мс; при 800 запросах в секунду прогноз равен $2{,}4 + 0{,}743 \\cdot 8 \\approx 8{,}3$ мс.',
        'Let us solve the normal equations for the service to the end.\n\nThe system is $6c + 21d = 30$, $21c + 91d = 118$.\n\nThe determinant is $6 \\cdot 91 - 21 \\cdot 21 = 546 - 441 = 105$.\n\nBy the rule for a $2 \\times 2$ system: $c = (91 \\cdot 30 - 21 \\cdot 118)/105 = 252/105 = 2.4$ and $d = (6 \\cdot 118 - 21 \\cdot 30)/105 = 78/105 \\approx 0.743$.\n\nThe line $y = 2.4 + 0.743\\, t$ is the one the model stopped at.\n\nBy it the service with no load would answer in 2.4 ms, and each hundred requests per second adds about 0.74 ms; at 800 requests per second the forecast is $2.4 + 0.743 \\cdot 8 \\approx 8.3$ ms.',
      ),
    ),
    text(
      'why-squares',
      'Почему квадраты, а не, скажем, модули остатков? Первая причина видна из вывода: квадрат длины связан со скалярным произведением, и условие минимума получилось линейным уравнением, которое решается в одно действие. С суммой модулей так не выходит, и её минимум ищут перебором или итерациями. Вторая причина — у квадратов есть цена: большой остаток весит непропорционально много. Испорченный замер в модели перетягивал прямую на себя, потому что его квадрат был больше всех остальных вместе. Перед подгонкой такие замеры стоит найти и объяснить.\n\nПерпендикулярные пружинки решают другую задачу. Вертикальный остаток — это ошибка предсказания $y$ при известной нагрузке $t$, и его нужно уменьшать, когда прямую используют для прогноза. Перпендикулярное расстояние считает ошибку и в $t$, и в $y$; такую задачу называют полными наименьшими квадратами, и её ответ — другая прямая.',
      'Why squares and not, say, absolute values of the residuals? The first reason is visible from the derivation: the squared length is tied to the dot product, and the condition for the minimum came out as a linear equation that is solved in one step. With the sum of absolute values this does not work, and its minimum is found by search or iterations. The second reason is that squares have a price: a large residual weighs disproportionately much. The spoilt measurement in the model pulled the line towards itself because its square was larger than all the others together. Before fitting, such measurements are worth finding and explaining.\n\nPerpendicular springs solve another problem. The vertical residual is the error of predicting $y$ at a known load $t$, and that is what must be reduced when the line is used for forecasts. The perpendicular distance counts the error in both $t$ and $y$; this problem is called total least squares, and its answer is another line.',
      'explain',
      bi('Почему квадраты', 'Why squares'),
    ),
    check('squares-check', [
      mcq(
        `${MOD}.q.outlier`,
        bi('Один замер записали с ошибкой: он лежит далеко от остальных. Что сделает с ним метод наименьших квадратов?', 'One measurement was recorded wrongly: it lies far from the others. What does least squares do with it?'),
        options(
          [bi('Сильно наклонит прямую к нему', 'It tilts the line strongly towards it'), bi('Квадрат большого остатка весит больше всех остальных, и прямая жертвует остальными точками, чтобы его уменьшить.', 'The square of a large residual outweighs all the others, and the line sacrifices the other points to reduce it.')],
          [bi('Не заметит его, потому что точек много', 'It ignores it, because there are many points'), bi('Каждая точка входит в сумму, и далёкая входит своим большим квадратом.', 'Every point enters the sum, and a far one enters with its large square.')],
          [bi('Проведёт прямую точно через него', 'It draws the line exactly through it'), bi('Тогда выросли бы остатки всех других точек; равновесие лежит между ними.', 'Then the residuals of all the other points would grow; the rest position lies in between.')],
        ),
        { concepts: ['csmath.least-squares'] },
      ),
    ]),
    text('practice-intro', 'Задачи идут от простого к сложному. Сначала постройте матрицу $A^T A$, потом найдите прямую через три точки, а дальше решите несовместную систему и подгоните прямую к четырём точкам с новыми числами при каждой попытке.', 'The tasks go from simple to hard. First build the matrix $A^T A$, then find the line through three points, and then solve an inconsistent system and fit a line to four points with new numbers on every attempt.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.gram`, title: bi('Матрица нормальных уравнений', 'The matrix of the normal equations'), prompt: bi('Найдите $A^T A$ для {A} и запишите по строкам.', 'Find $A^T A$ for {A} and write it by rows.'), gen: gram32 }),
    task({ id: `${MOD}.t.line3`, title: bi('Прямая через три точки', 'A line through three points'), prompt: bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек $(0, 1)$, $(1, 1)$, $(2, 3)$, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points $(0, 1)$, $(1, 1)$, $(2, 3)$, and write the pair $(c, d)$.'), spec: { type: 'tuple', value: ['2/3', '1'], mistakes: [{ id: 'ends', answer: '(1, 1)', why: bi('Это прямая через первую и последнюю точки. Средняя точка тоже входит в сумму квадратов и тянет прямую вниз.', 'This is the line through the first and the last points. The middle point also enters the sum of squares and pulls the line down.') }] } }),
    task({ id: `${MOD}.t.ls-system`, title: bi('Несовместная система', 'An inconsistent system'), prompt: bi('Система $Ax = b$ с {A} и {b} не имеет решения. Найдите её решение по методу наименьших квадратов.', 'The system $Ax = b$ with {A} and {b} has no solution. Find its least-squares solution.'), gen: lsSystem3 }),
    task({ id: `${MOD}.t.line4`, title: bi('Прямая через четыре точки', 'A line through four points'), prompt: bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points {pts}, and write the pair $(c, d)$.'), gen: lsLine4 }),
    text(
      'proof-intro',
      'Соберите вывод нормальных уравнений. Он опирается на прошлый урок: решение по наименьшим квадратам даёт проекцию, а у проекции ошибка перпендикулярна.',
      'Assemble the derivation of the normal equations. It rests on the previous lesson: the least-squares solution gives the projection, and the projection has a perpendicular error.',
      'explain',
    ),
    proof('normal-proof', NORMAL, bi('AᵀAx̂ = Aᵀb', 'AᵀAx̂ = Aᵀb'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-152`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Подгоните к точкам $(t_i, y_i)$ модель $y = d t$, прямую через начало координат. Найдите $d$ для точек $(1, 2)$, $(2, 3)$, $(3, 7)$.', 'Fit the model $y = d t$, a line through the origin, to the points $(t_i, y_i)$. Find $d$ for the points $(1, 2)$, $(2, 3)$, $(3, 7)$.'), spec: { type: 'number', value: '29/14', tol: { abs: 0.01 }, mistakes: [{ id: 'sums', answer: '2', why: bi('Это Σy / Σt = 12/6. У матрицы из одного столбца t нормальное уравнение (t·t) d = t·y, то есть d = 29/14.', 'This is Σy / Σt = 12/6. For the one-column matrix t the normal equation is (t·t) d = t·y, so d = 29/14.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-152-why`,
          bi('Почему решение по наименьшим квадратам удовлетворяет AᵀAx̂ = Aᵀb?', 'Why does the least-squares solution satisfy AᵀAx̂ = Aᵀb?'),
          options(
            [bi('Ошибка b − Ax̂ перпендикулярна каждому столбцу A', 'The error b − Ax̂ is perpendicular to every column of A'), bi('Строки Aᵀ — столбцы A, и Aᵀ(b − Ax̂) = 0 записывает эти скалярные произведения.', 'The rows of Aᵀ are the columns of A, and Aᵀ(b − Ax̂) = 0 writes these dot products.')],
            [bi('Это то же уравнение Ax = b, только обе части умножены на Aᵀ', 'It is the same equation Ax = b with both sides multiplied by Aᵀ'), bi('У Ax = b решения нет, и умножение само по себе не объясняет, почему x̂ лучший.', 'Ax = b has no solution, and the multiplication alone does not explain why x̂ is the best.')],
            [bi('Потому что AᵀA всегда единичная', 'Because AᵀA is always the identity'), bi('Для замеров сервиса AᵀA = ((6, 21), (21, 91)), это не единичная матрица.', 'For the measurements of the service AᵀA = ((6, 21), (21, 91)), which is not the identity.')],
          ),
          { concepts: ['csmath.normal-equations'] },
        ),
        math(`${MOD}.q.exit-152-line`, bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек $(-1, 0)$, $(0, 2)$, $(1, 1)$, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points $(-1, 0)$, $(0, 2)$, $(1, 1)$, and write the pair $(c, d)$.'), { type: 'tuple', value: ['1', '1/2'], mistakes: [{ id: 'swap', answer: '(1/2, 1)', why: bi('Первым числом идёт c, высота прямой при t = 0, а вторым — наклон d.', 'The first number is c, the height of the line at t = 0, and the second is the slope d.') }] }, { concepts: ['csmath.least-squares'] }),
        mcq(
          `${MOD}.q.exit-152-sum`,
          bi('Прямую подогнали по методу наименьших квадратов, и в модели есть свободный член c. Чему равна сумма остатков?', 'A line with an intercept c was fitted by least squares. What is the sum of the residuals?'),
          options(
            [bi('Нулю', 'Zero'), bi('Первый столбец A — единицы, и ошибка перпендикулярна ему: 1·r₁ + … + 1·rₙ = 0.', 'The first column of A is ones, and the error is perpendicular to it: 1·r₁ + … + 1·rₙ = 0.')],
            [bi('Наименьшей сумме квадратов', 'The least sum of squares'), bi('Это сумма квадратов остатков, а сумма самих остатков другая.', 'That is the sum of the squared residuals; the sum of the residuals themselves is different.')],
            [bi('Числу точек', 'The number of points'), bi('Сумма остатков не зависит от того, сколько точек; она нулевая.', 'The sum of the residuals does not depend on the number of points; it is zero.')],
          ),
          { concepts: ['csmath.least-squares', 'csmath.normal-equations'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
