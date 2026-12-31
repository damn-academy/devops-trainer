// Lessons of module 16 built in this wave, continued: «SVD» with the models
// «круг в эллипс» and «сжатие картинки» and the story of the theorem of
// Eckart and Young, and «Число обусловленности и численная устойчивость»
// with the model «почти параллельные прямые». The second working problem of
// the module, a picture of 256 × 256 compressed ten times, is counted in the
// SVD lesson; the first one, PageRank, comes with lesson 16.3.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from '../m13/kit';
import { M14 } from '../m14/kit';
import { M16 } from './kit';
import { condOrtho, errBound, singular2, storage } from './problems/spectral';
import { COND_BOUND, SVD_ATA } from './proofs';

const MOD = 'csmath.m16';

// ── 16.5 SVD ─────────────────────────────────────────────────────────────

export const L165: Lesson = {
  id: 'csmath.svd-lesson',
  block: 'csmath',
  title: bi('SVD', 'SVD'),
  summary: bi(
    'Вы смотрите, как любая матрица переводит круг в эллипс за поворот, растяжение и поворот, находите сингулярные числа через AᵀA и сжимаете картинку, оставляя первые слагаемые разложения.',
    'You watch any matrix take a circle to an ellipse by a turn, a stretch and a turn, find the singular values through AᵀA, and compress a picture by keeping the first terms of the decomposition.',
  ),
  introduces: ['csmath.svd', 'csmath.low-rank-approx'],
  uses: ['csmath.eigenvector', 'csmath.eigenvalue', 'csmath.symmetric-matrix', 'csmath.spectral-theorem', 'csmath.positive-definite', 'csmath.orthonormal-basis', 'csmath.rank', 'csmath.determinant', 'csmath.matrix-multiplication'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang, M13.vmls, M16.eckartYoung),
  sections: [
    text(
      'hook',
      'Картинку 256 × 256 в оттенках серого хранят как матрицу из 65 536 чисел яркости. Её нужно передать в десять раз меньшим числом чисел так, чтобы картинку можно было узнать. Выбрасывать каждый второй пиксель нельзя: картинка развалится. Нужен способ записать матрицу через немногие главные части и отбросить мелкие, а для этого надо понять, из каких частей состоит любая матрица.',
      'A grey picture of 256 × 256 is stored as a matrix of 65,536 brightness values. It has to be sent with ten times fewer numbers so that the picture can still be recognised. Dropping every second pixel will not do: the picture falls apart. We need a way to write the matrix through a few main parts and drop the small ones, and for that we have to understand what parts any matrix is made of.',
      'hook',
    ),
    model(
      'ellipse',
      'csmath.m16.ellipse',
      bi(
        'Модель сама проигрывает три шага разложения; кнопка «Проиграть» повторяет их, а «▶» переходит на шаг вперёд. Ручки «a: куда попадёт î по x», «c: куда попадёт î по y», «b: куда попадёт ĵ по x» и «d: куда попадёт ĵ по y» задают матрицу A = [a b; c d]. Бирюзовый контур — круг после сделанных шагов, пунктир и серая точка Ap — куда круг и точку p переводит сама A, коричневые стрелки — векторы v₁ и v₂. Флажок в группе «Сломать разложение» пропускает первый поворот.',
        'The model plays the three steps of the decomposition by itself; the button “Play” repeats them, and “▶” moves one step forward. The knobs “a: where î lands in x”, “c: where î lands in y”, “b: where ĵ lands in x” and “d: where ĵ lands in y” set the matrix A = [a b; c d]. The teal outline is the circle after the steps done so far, the dashed outline and the grey point Ap show where A itself takes the circle and the point p, and the brown arrows are the vectors v₁ and v₂. The checkbox in the group “Break the decomposition” skips the first turn.',
      ),
      bi('Любая матрица переводила круг в эллипс за поворот, растяжение вдоль осей и ещё один поворот. Полуоси эллипса равнялись сингулярным числам, а без первого поворота точка p попадала не туда.', 'Every matrix took the circle to an ellipse by a turn, a stretch along the axes and one more turn. The semi-axes of the ellipse equalled the singular values, and without the first turn the point p landed in the wrong place.'),
    ),
    text(
      'look-intro',
      'В модели выше матрица $A = \\begin{pmatrix} 2 & 1 \\\\ 0 & 1 \\end{pmatrix}$ уже провела единичный круг через три шага, и он лёг на пунктирный эллипс. Перпендикулярные векторы $v_1$ и $v_2$ сначала повернулись на оси, потом растянулись в $\\sigma_1$ и $\\sigma_2$ раз и стали полуосями эллипса. Измените ручку «b: куда попадёт ĵ по x», отмеченную меткой, и проиграйте шаги снова: при новом растяжении модель спросит, чему будут равны полуоси. Потом сделайте столбцы матрицы параллельными, например $a = 2$, $b = 1$, $c = 2$, $d = 1$, и включите поломку.',
      'In the model above the matrix $A = \\begin{pmatrix} 2 & 1 \\\\ 0 & 1 \\end{pmatrix}$ has already taken the unit circle through the three steps, and it landed on the dashed ellipse. The perpendicular vectors $v_1$ and $v_2$ first turned onto the axes, then stretched by $\\sigma_1$ and $\\sigma_2$ and became the semi-axes of the ellipse. Change the knob “b: where ĵ lands in x”, which carries a mark, and play the steps again: at the new stretch the model will ask what the semi-axes will be. Then make the columns of the matrix parallel, for example $a = 2$, $b = 1$, $c = 2$, $d = 1$, and turn on the break.',
      'look',
    ),
    text(
      'svd',
      'Спектральная теорема разложила симметричную матрицу на растяжения вдоль перпендикулярных осей. У несимметричной матрицы собственные направления не перпендикулярны или их нет совсем, но модель показала, что перпендикулярные направления есть у любой матрицы, только на входе и на выходе они разные. Это [[csmath.svd|сингулярное разложение]], по-английски singular value decomposition, или SVD: $A = U \\Sigma V^T$. Здесь столбцы $V$ — ортонормированные векторы $v_i$ на входе, столбцы $U$ — ортонормированные векторы $u_i$ на выходе, а $\\Sigma$ — диагональная матрица из неотрицательных чисел $\\sigma_1 \\ge \\sigma_2 \\ge \\ldots \\ge 0$, которые называют сингулярными числами. Разложение есть у любой матрицы, даже прямоугольной, и $A v_i = \\sigma_i u_i$: каждый $v_i$ матрица переводит в растянутый $u_i$.\n\nНайти разложение помогает уже знакомая матрица $A^T A$. Она симметрична, и $A^T A = V \\Sigma U^T U \\Sigma V^T = V \\Sigma^2 V^T$, потому что $U^T U = I$. Это спектральное разложение $A^T A$: векторы $v_i$ — её собственные векторы, а $\\sigma_i^2$ — её собственные значения. Отрицательными они быть не могут, потому что $x^T A^T A x = |Ax|^2 \\ge 0$. Остаётся найти $u_i = A v_i / \\sigma_i$ для ненулевых $\\sigma_i$. Число ненулевых сингулярных чисел равно рангу $A$, а $|\\det A| = \\sigma_1 \\sigma_2$ для матрицы $2 \\times 2$, потому что повороты площадь не меняют.',
      'The spectral theorem split a symmetric matrix into stretches along perpendicular axes. A non-symmetric matrix has eigen directions that are not perpendicular, or none at all, but the model showed that every matrix has perpendicular directions, only different ones at the input and at the output. This is the [[csmath.svd|singular value decomposition]], or SVD: $A = U \\Sigma V^T$. Here the columns of $V$ are the orthonormal vectors $v_i$ at the input, the columns of $U$ are the orthonormal vectors $u_i$ at the output, and $\\Sigma$ is a diagonal matrix of non-negative numbers $\\sigma_1 \\ge \\sigma_2 \\ge \\ldots \\ge 0$, called the singular values. Every matrix has this decomposition, even a rectangular one, and $A v_i = \\sigma_i u_i$: the matrix takes each $v_i$ to a stretched $u_i$.\n\nThe familiar matrix $A^T A$ helps to find the decomposition. It is symmetric, and $A^T A = V \\Sigma U^T U \\Sigma V^T = V \\Sigma^2 V^T$, because $U^T U = I$. This is the spectral decomposition of $A^T A$: the vectors $v_i$ are its eigenvectors, and the $\\sigma_i^2$ are its eigenvalues. They cannot be negative, because $x^T A^T A x = |Ax|^2 \\ge 0$. What remains is to find $u_i = A v_i / \\sigma_i$ for the nonzero $\\sigma_i$. The number of nonzero singular values equals the rank of $A$, and $|\\det A| = \\sigma_1 \\sigma_2$ for a $2 \\times 2$ matrix, because turns do not change areas.',
      'explain',
      bi('Поворот, растяжение, поворот', 'A turn, a stretch, a turn'),
    ),
    formula('svd-f', 'A = U \\Sigma V^T, \\qquad A v_i = \\sigma_i u_i, \\qquad A^T A\\, v_i = \\sigma_i^2 v_i', bi('Сингулярное разложение: векторы vᵢ — собственные векторы AᵀA, сингулярные числа σᵢ — корни её собственных значений', 'The singular value decomposition: the vectors vᵢ are the eigenvectors of AᵀA, and the singular values σᵢ are the square roots of its eigenvalues')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nНайдём SVD матрицы $A = \\begin{pmatrix} 3 & 0 \\\\ 4 & 5 \\end{pmatrix}$.\n\nСначала $A^T A = \\begin{pmatrix} 3 & 4 \\\\ 0 & 5 \\end{pmatrix} \\begin{pmatrix} 3 & 0 \\\\ 4 & 5 \\end{pmatrix} = \\begin{pmatrix} 25 & 20 \\\\ 20 & 25 \\end{pmatrix}$.\n\nЕё многочлен $\\lambda^2 - 50\\lambda + 225$ даёт собственные значения 45 и 5, поэтому $\\sigma_1 = \\sqrt{45} = 3\\sqrt{5}$ и $\\sigma_2 = \\sqrt{5}$.\n\nСобственные векторы $A^T A$: $v_1 = (1; 1)/\\sqrt{2}$ и $v_2 = (1; -1)/\\sqrt{2}$.\n\nДалее $A v_1 = (3; 9)/\\sqrt{2}$, его длина $\\sqrt{90}/\\sqrt{2} = \\sqrt{45}$, и $u_1 = (1; 3)/\\sqrt{10}$.\n\nТак же $A v_2 = (3; -1)/\\sqrt{2}$ с длиной $\\sqrt{5}$, и $u_2 = (3; -1)/\\sqrt{10}$.\n\nПроверка: $u_1 \\cdot u_2 = (3 - 3)/10 = 0$, а $\\sigma_1 \\sigma_2 = 15 = |\\det A|$.',
        'Let us work through an example in full.\n\nFind the SVD of the matrix $A = \\begin{pmatrix} 3 & 0 \\\\ 4 & 5 \\end{pmatrix}$.\n\nFirst $A^T A = \\begin{pmatrix} 3 & 4 \\\\ 0 & 5 \\end{pmatrix} \\begin{pmatrix} 3 & 0 \\\\ 4 & 5 \\end{pmatrix} = \\begin{pmatrix} 25 & 20 \\\\ 20 & 25 \\end{pmatrix}$.\n\nIts polynomial $\\lambda^2 - 50\\lambda + 225$ gives the eigenvalues 45 and 5, so $\\sigma_1 = \\sqrt{45} = 3\\sqrt{5}$ and $\\sigma_2 = \\sqrt{5}$.\n\nThe eigenvectors of $A^T A$ are $v_1 = (1, 1)/\\sqrt{2}$ and $v_2 = (1, -1)/\\sqrt{2}$.\n\nNext, $A v_1 = (3, 9)/\\sqrt{2}$, its length is $\\sqrt{90}/\\sqrt{2} = \\sqrt{45}$, and $u_1 = (1, 3)/\\sqrt{10}$.\n\nLikewise $A v_2 = (3, -1)/\\sqrt{2}$ with length $\\sqrt{5}$, and $u_2 = (3, -1)/\\sqrt{10}$.\n\nA check: $u_1 \\cdot u_2 = (3 - 3)/10 = 0$, and $\\sigma_1 \\sigma_2 = 15 = |\\det A|$.',
      ),
    ),
    check('svd-check', [
      mcq(
        `${MOD}.q.svd-eig`,
        bi('У поворота на 90° нет вещественных собственных значений. Какие у него сингулярные числа?', 'A turn by 90° has no real eigenvalues. What are its singular values?'),
        options(
          [bi('1 и 1: поворот переводит круг в такой же круг', '1 and 1: a turn takes the circle to the same circle'), bi('AᵀA = I, её собственные значения 1 и 1, и σ₁ = σ₂ = 1; эллипс совпадает с кругом.', 'AᵀA = I, its eigenvalues are 1 and 1, and σ₁ = σ₂ = 1; the ellipse is the circle itself.')],
          [bi('Их нет, как нет и собственных значений', 'There are none, as there are no eigenvalues'), bi('Сингулярное разложение есть у любой матрицы, и сингулярные числа всегда вещественные и неотрицательные.', 'Every matrix has a singular value decomposition, and the singular values are always real and non-negative.')],
          [bi('0 и 0, потому что на диагонали поворота стоят нули', '0 and 0, because the diagonal of the turn holds zeros'), bi('Нулевые сингулярные числа значили бы, что матрица всё сжимает в точку, а поворот ничего не сжимает.', 'Zero singular values would mean the matrix squashes everything to a point, while a turn squashes nothing.')],
        ),
        { concepts: ['csmath.svd'] },
      ),
    ]),
    text(
      'low-rank',
      'Перемножив $U \\Sigma V^T$ по столбцам, матрицу можно записать суммой: $A = \\sigma_1 u_1 v_1^T + \\sigma_2 u_2 v_2^T + \\ldots + \\sigma_r u_r v_r^T$, где $r$ — ранг. Каждое слагаемое — матрица ранга 1, столбец, умноженный на строку и на число, а сингулярные числа убывают. Если оставить первые $k$ слагаемых, получится матрица $A_k$ ранга $k$, и квадрат ошибки, сумма квадратов всех элементов $A - A_k$, равен $\\sigma_{k+1}^2 + \\ldots + \\sigma_r^2$. Теорема Эккарта — Янга утверждает, что никакая другая матрица ранга $k$ не подходит к $A$ ближе; её курс приводит без доказательства. Такое [[csmath.low-rank-approx|низкоранговое приближение]] и решает задачу о картинке: в модели ниже картинка 64 × 64 собирается из своих слагаемых.',
      'Multiplying $U \\Sigma V^T$ column by column, the matrix can be written as a sum: $A = \\sigma_1 u_1 v_1^T + \\sigma_2 u_2 v_2^T + \\ldots + \\sigma_r u_r v_r^T$, where $r$ is the rank. Each term is a matrix of rank 1, a column times a row and a number, and the singular values decrease. Keeping the first $k$ terms gives a matrix $A_k$ of rank $k$, and the squared error, the sum of the squares of all the entries of $A - A_k$, equals $\\sigma_{k+1}^2 + \\ldots + \\sigma_r^2$. The theorem of Eckart and Young states that no other matrix of rank $k$ comes closer to $A$; the course gives it without proof. Such a [[csmath.low-rank-approx|low-rank approximation]] solves the picture problem: in the model below a picture of 64 × 64 is assembled from its terms.',
      'explain',
      bi('Низкоранговое приближение', 'Low-rank approximation'),
    ),
    model(
      'compress',
      'csmath.m16.compress',
      bi(
        'Модель сама собирает картинку из первых слагаемых; кнопка «Проиграть» повторяет сборку, а «▶» добавляет следующий кадр. Кнопка «Добавить одно слагаемое» и ручка «Ранг k: сколько слагаемых оставить» задают, сколько слагаемых σᵢuᵢvᵢᵀ оставить. Справа столбики сингулярных чисел: бирюзовые оставлены, серые отброшены; под картинкой — сколько чисел хранится, доля сохранённой «энергии» Σσᵢ² и квадрат ошибки. Флажок в группе «Сломать выбор слагаемых» оставляет слагаемые с самыми маленькими σ.',
        'The model assembles the picture from the first terms by itself; the button “Play” repeats the assembly, and “▶” adds the next frame. The button “Add one term” and the knob “Rank k: how many terms to keep” set how many terms σᵢuᵢvᵢᵀ to keep. On the right are the bars of the singular values: teal ones are kept, grey ones dropped; under the picture are how many numbers are stored, the share of the kept “energy” Σσᵢ² and the squared error. The checkbox in the group “Break the choice of terms” keeps the terms with the smallest σ.',
      ),
      bi('Уже несколько первых слагаемых давали узнаваемую картинку, потому что сингулярные числа быстро убывали, а квадрат ошибки равнялся сумме квадратов отброшенных σᵢ. Слагаемые с конца списка почти ничего не несли.', 'A few first terms already gave a recognisable picture, because the singular values fell fast, and the squared error equalled the sum of the squares of the dropped σᵢ. The terms from the end of the list carried almost nothing.'),
    ),
    text(
      'compress-intro',
      'Картинка в модели нарисована программой: фон, который светлеет слева направо, круг, наклонная полоса, шахматный квадрат и буквы SVD. Модель уже собрала её из одного, двух, четырёх и восьми слагаемых. Нажмите «Добавить одно слагаемое», отмеченную меткой, и посмотрите на строку с ошибкой. Когда вы нажмёте её второй раз, модель спросит, на сколько уменьшится квадрат ошибки. Потом поднимите ранг ручкой выше 16 и сравните число хранимых чисел с 4096.\n\nКаждое слагаемое хранит столбец $u_i$ из $m$ чисел, строку $v_i^T$ из $n$ чисел и одно $\\sigma_i$, поэтому ранг $k$ стоит $k(m + n + 1)$ чисел. Для картинки 256 × 256 сжатие в десять раз требует $k \\cdot 513 \\le 6553{,}6$, то есть $k \\le 12$. Узнается ли картинка при двенадцати слагаемых, зависит от того, как быстро убывают её сингулярные числа.',
      'The picture in the model is drawn by a program: a background that grows lighter from left to right, a disc, a tilted bar, a chequered square and the letters SVD. The model has already assembled it from one, two, four and eight terms. Press “Add one term”, which carries a mark, and look at the line with the error. When you press it a second time, the model will ask by how much the squared error will drop. Then raise the rank with the knob above 16 and compare the count of stored numbers with 4096.\n\nEach term stores a column $u_i$ of $m$ numbers, a row $v_i^T$ of $n$ numbers and one $\\sigma_i$, so rank $k$ costs $k(m + n + 1)$ numbers. For a picture of 256 × 256, compression by ten requires $k \\cdot 513 \\le 6553.6$, that is, $k \\le 12$. Whether the picture is recognisable with twelve terms depends on how fast its singular values fall.',
      'look',
    ),
    ...history(
      'history',
      bi('Теорема Эккарта и Янга', 'The theorem of Eckart and Young'),
      bi('Статья 1936 года о приближении матрицы матрицей меньшего ранга.', 'A paper of 1936 on approximating a matrix by one of lower rank.'),
      bi(
        'Утверждение о лучшем приближении носит имена Карла Эккарта и Гейла Янга. В 1936 году они опубликовали статью «The Approximation of One Matrix by Another of Lower Rank» («Приближение одной матрицы другой матрицей меньшего ранга») в первом томе журнала Psychometrika, посвящённого методам измерения в психологии. Задача, которую они решали, совпадает с задачей этого урока: найти матрицу заданного ранга, у которой сумма квадратов отклонений от данной матрицы наименьшая. Ответ тот же, что показала модель: нужно оставить слагаемые разложения с наибольшими сингулярными числами.',
        'The statement about the best approximation bears the names of Carl Eckart and Gale Young. In 1936 they published the paper “The Approximation of One Matrix by Another of Lower Rank” in the first volume of the journal Psychometrika, devoted to methods of measurement in psychology. The problem they solved is the problem of this lesson: find a matrix of a given rank whose sum of squared deviations from a given matrix is the least. The answer is the one the model showed: keep the terms of the decomposition with the largest singular values.',
      ),
    ),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача — рабочая задача модуля о картинке, остальные дают новые числа при каждой попытке. Множество сингулярных чисел записывайте в фигурных скобках.', 'Now compute on your own. The first task is the working problem of the module about the picture, and the others give new numbers on every attempt. Write a set of singular values in braces.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.tenfold`, title: bi('Сжать в десять раз', 'Compress ten times'), prompt: bi('Картинка 256 × 256 хранится как матрица. При каком наибольшем ранге $k$ первые $k$ слагаемых её SVD займут не больше десятой доли исходного объёма?', 'A picture of 256 × 256 is stored as a matrix. For which largest rank $k$ do the first $k$ terms of its SVD take at most a tenth of the original size?'), spec: { type: 'number', value: '12', exact: true, mistakes: [{ id: 'no-sigma', answer: '25', why: bi('Слагаемое хранит не одно число и не 256 чисел, а столбец, строку и σ: 256 + 256 + 1 = 513 чисел. 12·513 = 6156 ≤ 6553,6, а 13·513 = 6669 уже больше.', 'A term stores not one number and not 256 numbers but a column, a row and σ: 256 + 256 + 1 = 513 numbers. 12·513 = 6156 ≤ 6553.6, while 13·513 = 6669 is already more.') }] } }),
    task({ id: `${MOD}.t.storage`, title: bi('Сколько чисел хранить', 'How many numbers to store'), prompt: bi('Картинка из $m = {m}$ строк и $n = {n}$ столбцов приближена суммой {k} слагаемых $\\sigma_i u_i v_i^T$. Сколько чисел нужно хранить?', 'A picture of $m = {m}$ rows and $n = {n}$ columns is approximated by a sum of {k} terms $\\sigma_i u_i v_i^T$. How many numbers have to be stored?'), gen: storage }),
    task({ id: `${MOD}.t.singular`, title: bi('Сингулярные числа', 'Singular values'), prompt: bi('Найдите сингулярные числа матрицы {A}.', 'Find the singular values of the matrix {A}.'), gen: singular2 }),
    text('proof-intro', 'Соберите доказательство того, что векторы vᵢ сингулярного разложения — собственные векторы AᵀA. Это то, на чём держится способ искать разложение.', 'Assemble the proof that the vectors vᵢ of the singular value decomposition are eigenvectors of AᵀA. This is what the way of finding the decomposition rests on.', 'explain'),
    proof('svd-ata-proof', SVD_ATA, bi('SVD и матрица AᵀA', 'The SVD and the matrix AᵀA'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-165`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Найдите наибольшее сингулярное число матрицы $\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}$.', 'Find the largest singular value of the matrix $\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}$.'), spec: { type: 'number', value: '(1 + sqrt(5))/2', tol: { abs: 1e-3 }, mistakes: [{ id: 'eig', answer: '1', why: bi('1 — собственное значение сдвига. Сингулярные числа — корни собственных значений AᵀA = [1 1; 1 2], то есть (3 ± √5)/2, и √((3 + √5)/2) = (1 + √5)/2.', '1 is the eigenvalue of the shear. The singular values are the square roots of the eigenvalues of AᵀA = [1 1; 1 2], that is, (3 ± √5)/2, and √((3 + √5)/2) = (1 + √5)/2.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-165-rank`,
          bi('У матрицы 3 × 3 сингулярные числа 7, 2 и 0. Каков её ранг?', 'A 3 × 3 matrix has the singular values 7, 2 and 0. What is its rank?'),
          options(
            [bi('2: число ненулевых сингулярных чисел', '2: the count of nonzero singular values'), bi('Нулевое σ значит, что одно направление сжимается в ноль, и образ — плоскость.', 'A zero σ means that one direction is squashed to zero, and the image is a plane.')],
            [bi('3: матрица квадратная', '3: the matrix is square'), bi('Квадратная матрица может быть вырожденной; здесь σ₃ = 0 и det A = 0.', 'A square matrix can be singular; here σ₃ = 0 and det A = 0.')],
            [bi('9: сумма ненулевых сингулярных чисел', '9: the sum of the nonzero singular values'), bi('Ранг — это размерность образа, а не сумма растяжений.', 'The rank is the dimension of the image, not a sum of stretches.')],
          ),
          { concepts: ['csmath.svd'] },
        ),
        math(`${MOD}.q.exit-165-err`, bi('Сингулярные числа матрицы равны 10, 4, 2 и 1. Найдите квадрат ошибки её лучшего приближения матрицей ранга 2.', 'The singular values of a matrix are 10, 4, 2 and 1. Find the squared error of its best approximation by a matrix of rank 2.'), { type: 'number', value: '5', exact: true, mistakes: [{ id: 'linear', answer: '3', why: bi('Ошибку складывают из квадратов отброшенных чисел: 2² + 1² = 5.', 'The error adds up the squares of the dropped values: 2² + 1² = 5.') }] }, { concepts: ['csmath.low-rank-approx'] }),
        mcq(
          `${MOD}.q.exit-165-why`,
          bi('Почему для сжатия оставляют слагаемые с наибольшими σ?', 'Why are the terms with the largest σ kept for compression?'),
          options(
            [bi('Квадрат ошибки равен сумме квадратов отброшенных σ, и так она наименьшая', 'The squared error is the sum of the squares of the dropped σ, and this way it is the least'), bi('Это теорема Эккарта — Янга; поломка модели показала, что слагаемые с малыми σ почти не несут картинки.', 'This is the theorem of Eckart and Young; the break of the model showed that the terms with small σ carry almost nothing of the picture.')],
            [bi('Слагаемые с большими σ занимают меньше места', 'The terms with large σ take less space'), bi('Все слагаемые занимают одинаково: m + n + 1 чисел.', 'All the terms take the same space: m + n + 1 numbers.')],
            [bi('Слагаемые с малыми σ нельзя вычислить точно', 'The terms with small σ cannot be computed exactly'), bi('Дело не в точности: их вклад в картинку мал.', 'Exactness is not the point: their share of the picture is small.')],
          ),
          { concepts: ['csmath.low-rank-approx'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 16.7 The condition number and numerical stability ────────────────────

export const L167: Lesson = {
  id: 'csmath.conditioning',
  block: 'csmath',
  title: bi('Число обусловленности и численная устойчивость', 'The condition number and numerical stability'),
  summary: bi(
    'Вы сдвигаете почти параллельные прямые на крошечную ошибку и видите, как далеко уходит их пересечение, измеряете эту чувствительность отношением сингулярных чисел и узнаёте, почему в коде системы решают, а не обращают матрицы.',
    'You shift nearly parallel lines by a tiny error and see how far their intersection moves, measure this sensitivity by the ratio of the singular values, and learn why code solves systems rather than inverting matrices.',
  ),
  introduces: ['csmath.condition-number', 'csmath.numerical-stability'],
  uses: ['csmath.svd', 'csmath.linear-system', 'csmath.gaussian-elimination', 'csmath.inverse-matrix', 'csmath.lu', 'csmath.qr', 'csmath.normal-equations', 'csmath.floating-point'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M14.strang, M13.vmls, M16.npSolve),
  sections: [
    text(
      'hook',
      'Программа решает систему из двух уравнений, коэффициенты которой измерены с точностью до третьего знака, а ответ меняется уже в первом знаке, стоит чуть поправить данные. Ошибки в программе нет. Откуда берётся такая чувствительность и как узнать о ней заранее?',
      'A program solves a system of two equations whose coefficients are measured to three digits, and the answer changes in the first digit as soon as the data are nudged slightly. There is no bug in the program. Where does such sensitivity come from, and how can it be known in advance?',
      'hook',
    ),
    model(
      'near-parallel',
      'csmath.m16.near-parallel',
      bi(
        'Модель сама сдвигает прямые за четыре кадра; кнопка «Проиграть» повторяет это, а «▶» добавляет следующие четыре сдвига. Кнопка «Сблизить прямые вдвое» и ручка «Угол между прямыми» меняют угол, ручка «Ошибка правых частей ±ε» — размер сдвигов. Бирюзовые прямые точные, серый пунктир — сдвинутые, красные точки — где сдвинутые прямые пересеклись; в углу подписаны число обусловленности κ и наибольший уход решения. Флажок в группе «Сломать данные» округляет коэффициенты прямых до одного знака.',
        'The model shifts the lines in four frames by itself; the button “Play” repeats it, and “▶” adds the next four shifts. The button “Bring the lines twice as close” and the knob “The angle between the lines” change the angle, and the knob “The error of the right-hand sides ±ε” changes the size of the shifts. The teal lines are exact, the grey dashes are shifted ones, and the red points are where the shifted lines met; the corner shows the condition number κ and the largest move of the solution. The checkbox in the group “Break the data” rounds the coefficients of the lines to one decimal place.',
      ),
      bi('Чем меньше был угол между прямыми, тем дальше от X уходили красные точки при той же ошибке данных, и разброс рос вместе с числом обусловленности. Округление коэффициентов уводило решение далеко, а при угле 2° сливало прямые в одну.', 'The smaller the angle between the lines, the farther the red points left X with the same data error, and the spread grew together with the condition number. Rounding the coefficients took the solution far away, and at 2° it merged the lines into one.'),
    ),
    text(
      'look-intro',
      'Каждая прямая в модели — одно уравнение, а их пересечение $X = (1; 1)$ — решение системы. Модель уже сдвинула прямые двенадцать раз на величину не больше 0,1, и при угле 60° красные точки легли рядом с $X$. Нажмите «Сблизить прямые вдвое», отмеченную меткой, и проиграйте сдвиги снова. Когда вы нажмёте кнопку второй раз, модель спросит, во сколько раз вырастет разброс. Потом измените ошибку правых частей и включите поломку.',
      'Each line in the model is one equation, and where they meet, $X = (1, 1)$, is the solution of the system. The model has already shifted the lines twelve times by at most 0.1, and at 60° the red points lay close to $X$. Press “Bring the lines twice as close”, which carries a mark, and play the shifts again. When you press the button a second time, the model will ask how many times the spread will grow. Then change the error of the right-hand sides and turn on the break.',
      'look',
    ),
    text(
      'kappa',
      'Модель показала, что одна и та же ошибка данных может дать ошибку решения любой величины, и всё решает матрица системы. Сингулярное разложение объясняет, почему так. Матрица $A$ растягивает векторы не больше чем в $\\sigma_1$ раз и не меньше чем в $\\sigma_n$ раз, а обратная матрица $A^{-1}$ растягивает в $1/\\sigma_n$ раз то направление, которое $A$ сжимает сильнее всего. Если правая часть $b$ получила ошибку $\\Delta b$, решение сдвигается на $\\Delta x = A^{-1} \\Delta b$, и относительная ошибка решения оценивается так: $\\dfrac{|\\Delta x|}{|x|} \\le \\dfrac{\\sigma_1}{\\sigma_n} \\cdot \\dfrac{|\\Delta b|}{|b|}$.\n\nОтношение $\\kappa = \\sigma_1 / \\sigma_n$ называют [[csmath.condition-number|числом обусловленности]] матрицы. Оно не меньше 1, равно 1 у поворотов и бесконечно у вырожденной матрицы. Матрицу с большим $\\kappa$ называют плохо обусловленной: почти параллельные прямые дают её, потому что их строки почти зависимы, и $\\sigma_n$ близко к нулю. Оценка достижима: для некоторых $b$ и $\\Delta b$ относительная ошибка возрастает в $\\kappa$ раз. Числа с плавающей точкой двойной точности хранят около 16 значащих десятичных цифр, поэтому при $\\kappa = 10^{10}$ в ответе останется около шести верных цифр, даже если программа считает безупречно.',
      'The model showed that the same data error can give a solution error of any size, and the matrix of the system decides it all. The singular value decomposition explains why. The matrix $A$ stretches vectors at most $\\sigma_1$ times and at least $\\sigma_n$ times, and the inverse matrix $A^{-1}$ stretches $1/\\sigma_n$ times the direction that $A$ shrinks most. If the right-hand side $b$ got an error $\\Delta b$, the solution moves by $\\Delta x = A^{-1} \\Delta b$, and the relative error of the solution is bounded as follows: $\\dfrac{|\\Delta x|}{|x|} \\le \\dfrac{\\sigma_1}{\\sigma_n} \\cdot \\dfrac{|\\Delta b|}{|b|}$.\n\nThe ratio $\\kappa = \\sigma_1 / \\sigma_n$ is called the [[csmath.condition-number|condition number]] of the matrix. It is at least 1, equals 1 for turns and is infinite for a singular matrix. A matrix with a large $\\kappa$ is called ill-conditioned: nearly parallel lines give one, because their rows are nearly dependent and $\\sigma_n$ is close to zero. The bound is attained: for some $b$ and $\\Delta b$ the relative error grows $\\kappa$ times. Double-precision floating-point numbers keep about 16 significant decimal digits, so with $\\kappa = 10^{10}$ the answer keeps only about six correct digits, even if the program computes flawlessly.',
      'explain',
      bi('Число обусловленности', 'The condition number'),
    ),
    formula('kappa-f', '\\kappa(A) = \\frac{\\sigma_1}{\\sigma_n} \\ge 1, \\qquad \\frac{|\\Delta x|}{|x|} \\le \\kappa(A)\\, \\frac{|\\Delta b|}{|b|}', bi('Число обусловленности — отношение наибольшего сингулярного числа к наименьшему; во столько раз может вырасти относительная ошибка', 'The condition number is the ratio of the largest singular value to the smallest; this is how many times the relative error may grow')),
    check('kappa-check', [
      mcq(
        `${MOD}.q.kappa-turn`,
        bi('Чему равно число обусловленности поворота на 30°?', 'What is the condition number of a turn by 30°?'),
        options(
          [bi('1: поворот одинаково растягивает все направления', '1: a turn stretches all directions equally'), bi('Оба сингулярных числа поворота равны 1, поэтому ошибки данных переходят в решение без усиления.', 'Both singular values of a turn equal 1, so data errors pass into the solution without amplification.')],
          [bi('30, как и угол поворота', '30, like the angle of the turn'), bi('Число обусловленности не зависит от угла поворота: длины векторов поворот не меняет.', 'The condition number does not depend on the angle of the turn: a turn does not change the lengths of vectors.')],
          [bi('Бесконечности, потому что вещественных собственных значений нет', 'Infinity, because there are no real eigenvalues'), bi('Обусловленность считают по сингулярным числам, а не по собственным значениям.', 'The condition is computed from the singular values, not from the eigenvalues.')],
        ),
        { concepts: ['csmath.condition-number'] },
      ),
    ]),
    text(
      'stability',
      'Плохая обусловленность — свойство задачи, и никакой алгоритм её не исправит. Но алгоритм может добавить ошибок сверх неё, и этим алгоритмы различаются. Алгоритм называют численно устойчивым, если ошибки округления в нём растут не больше, чем того требует обусловленность задачи; это [[csmath.numerical-stability|численная устойчивость]]. Пример неустойчивого алгоритма — исключение Гаусса без перестановки строк. Для системы $10^{-20} x + y = 1$, $x + y = 2$ точное решение близко к $(1; 1)$, а $\\kappa$ около 2,6. Если вычесть из второй строки первую, умноженную на $10^{20}$, то в числах двойной точности $1 - 10^{20}$ округляется до $-10^{20}$, и программа получает $y = 1$ и $x = 0$. Перестановка строк, при которой ведущим берут наибольший по модулю элемент столбца, даёт $(1; 1)$.\n\nОтсюда правило, которое удивляет новичков: в коде систему не решают как $x = A^{-1} b$. Обратная матрица требует больше действий, чем исключение, и ответ через неё обычно менее точен. Функция numpy.linalg.solve решает систему через LU-разложение (процедура gesv библиотеки LAPACK) и на системе выше возвращает $(1; 1)$. В методе наименьших квадратов так же избегают нормальных уравнений: сингулярные числа $A^T A$ — квадраты сингулярных чисел $A$, поэтому $\\kappa(A^T A) = \\kappa(A)^2$, и QR-разложение из урока об ортонормированных базисах работает с $\\kappa(A)$, не возводя его в квадрат.',
      'Ill-conditioning is a property of the problem, and no algorithm will fix it. But an algorithm can add errors beyond it, and this is where algorithms differ. An algorithm is called numerically stable if its rounding errors grow no more than the conditioning of the problem demands; this is [[csmath.numerical-stability|numerical stability]]. An example of an unstable algorithm is Gaussian elimination without row swaps. For the system $10^{-20} x + y = 1$, $x + y = 2$ the exact solution is close to $(1, 1)$, and $\\kappa$ is about 2.6. If the first row times $10^{20}$ is subtracted from the second, then in double precision $1 - 10^{20}$ rounds to $-10^{20}$, and the program gets $y = 1$ and $x = 0$. Swapping rows so that the pivot is the entry of the column largest in absolute value gives $(1, 1)$.\n\nHence a rule that surprises newcomers: code does not solve a system as $x = A^{-1} b$. The inverse matrix takes more operations than elimination, and the answer through it is usually less accurate. The function numpy.linalg.solve solves a system through the LU decomposition (the routine gesv of the LAPACK library) and returns $(1, 1)$ on the system above. Least squares avoids the normal equations for the same reason: the singular values of $A^T A$ are the squares of those of $A$, so $\\kappa(A^T A) = \\kappa(A)^2$, and the QR decomposition of the lesson on orthonormal bases works with $\\kappa(A)$ without squaring it.',
      'explain',
      bi('Численная устойчивость', 'Numerical stability'),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nНайдём число обусловленности матрицы $A = \\begin{pmatrix} 3 & -8 \\\\ 4 & 6 \\end{pmatrix}$.\n\nЕё столбцы $(3; 4)$ и $(-8; 6)$ перпендикулярны: $3 \\cdot (-8) + 4 \\cdot 6 = 0$.\n\nПоэтому $A^T A = \\begin{pmatrix} 25 & 0 \\\\ 0 & 100 \\end{pmatrix}$, её собственные значения 25 и 100, а сингулярные числа $\\sigma_1 = 10$ и $\\sigma_2 = 5$.\n\nЧисло обусловленности $\\kappa = 10 / 5 = 2$.\n\nЕсли правая часть известна с относительной ошибкой 1 %, ошибка решения не превысит 2 %.',
        'Let us work through an example in full.\n\nFind the condition number of the matrix $A = \\begin{pmatrix} 3 & -8 \\\\ 4 & 6 \\end{pmatrix}$.\n\nIts columns $(3, 4)$ and $(-8, 6)$ are perpendicular: $3 \\cdot (-8) + 4 \\cdot 6 = 0$.\n\nSo $A^T A = \\begin{pmatrix} 25 & 0 \\\\ 0 & 100 \\end{pmatrix}$, its eigenvalues are 25 and 100, and the singular values are $\\sigma_1 = 10$ and $\\sigma_2 = 5$.\n\nThe condition number is $\\kappa = 10 / 5 = 2$.\n\nIf the right-hand side is known with a relative error of 1 %, the error of the solution does not exceed 2 %.',
      ),
    ),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача одна для всех, остальные дают новые числа при каждой попытке. Проценты можно писать со знаком %.', 'Now compute on your own. The first task is the same for everyone, and the others give new numbers on every attempt. Percentages can be written with the sign %.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.kappa-ata`, title: bi('Нормальные уравнения', 'The normal equations'), prompt: bi('Число обусловленности матрицы $A$ равно 1000. Чему равно число обусловленности матрицы $A^T A$ нормальных уравнений?', 'The condition number of a matrix $A$ is 1000. What is the condition number of the matrix $A^T A$ of the normal equations?'), spec: { type: 'number', value: '1000000', exact: true, mistakes: [{ id: 'same', answer: '1000', why: bi('Сингулярные числа AᵀA — квадраты сингулярных чисел A, поэтому и их отношение возводится в квадрат.', 'The singular values of AᵀA are the squares of those of A, so their ratio is squared too.') }] } }),
    task({ id: `${MOD}.t.cond`, title: bi('Число обусловленности', 'The condition number'), prompt: bi('Найдите число обусловленности матрицы {A}.', 'Find the condition number of the matrix {A}.'), gen: condOrtho }),
    task({ id: `${MOD}.t.err-bound`, title: bi('Оценка ошибки', 'An error bound'), prompt: bi('Число обусловленности системы равно {k}, а правая часть известна с относительной ошибкой {e}. Какую наибольшую относительную ошибку решения допускает оценка? Ответ дайте долей или в процентах.', 'The condition number of a system is {k}, and the right-hand side is known with a relative error of {e}. What largest relative error of the solution does the bound allow? Give the answer as a fraction or in percent.'), gen: errBound }),
    text('proof-intro', 'Соберите вывод оценки ошибки для матрицы 2 × 2. Следите, какое сингулярное число отвечает за растяжение A, а какое — за растяжение A⁻¹.', 'Assemble the derivation of the error bound for a 2 × 2 matrix. Watch which singular value governs the stretch of A and which the stretch of A⁻¹.', 'explain'),
    proof('cond-bound-proof', COND_BOUND, bi('Оценка через число обусловленности', 'The bound through the condition number'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-167`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Найдите число обусловленности матрицы $\\begin{pmatrix} 1 & 1 \\\\ 1 & 1{,}01 \\end{pmatrix}$ с точностью до целого.', 'Find the condition number of the matrix $\\begin{pmatrix} 1 & 1 \\\\ 1 & 1.01 \\end{pmatrix}$ to the nearest whole number.'), spec: { type: 'number', value: '402', tol: { abs: 1 }, mistakes: [{ id: 'det', answer: '100', why: bi('100 — это 1/det A. Матрица симметрична и положительно определена, поэтому σ равны собственным значениям (2,01 ± √4,0001)/2, и их отношение около 402.', '100 is 1/det A. The matrix is symmetric and positive definite, so the σ equal the eigenvalues (2.01 ± √4.0001)/2, and their ratio is about 402.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-167-fix`,
          bi('Система плохо обусловлена: κ = 10⁸. Поможет ли более устойчивый алгоритм получить точный ответ из неточных данных?', 'A system is ill-conditioned: κ = 10⁸. Will a more stable algorithm get an exact answer from inexact data?'),
          options(
            [bi('Нет: обусловленность — свойство задачи, устойчивость только не добавляет ошибок сверх неё', 'No: conditioning is a property of the problem, and stability only adds no errors beyond it'), bi('Ошибку данных усиливает сама матрица, в κ раз; алгоритм тут ничего не изменит.', 'The matrix itself amplifies the data error κ times; the algorithm changes nothing here.')],
            [bi('Да: устойчивый алгоритм убирает влияние ошибок данных', 'Yes: a stable algorithm removes the effect of data errors'), bi('Устойчивость защищает от ошибок округления в самом алгоритме, а не от ошибок в данных.', 'Stability protects against rounding errors inside the algorithm, not against errors in the data.')],
            [bi('Да, если обратить матрицу вместо исключения Гаусса', 'Yes, if the matrix is inverted instead of Gaussian elimination'), bi('Обращение обычно точнее не делает, а действий требует больше.', 'Inversion usually does not make it more accurate, and it takes more operations.')],
          ),
          { concepts: ['csmath.condition-number', 'csmath.numerical-stability'] },
        ),
        math(`${MOD}.q.exit-167-kappa`, bi('Сингулярные числа матрицы равны 50 и 0,5. Найдите её число обусловленности.', 'The singular values of a matrix are 50 and 0.5. Find its condition number.'), { type: 'number', value: '100', exact: true, mistakes: [{ id: 'product', answer: '25', why: bi('25 — произведение σ₁σ₂ = |det A|. Число обусловленности — отношение 50 / 0,5.', '25 is the product σ₁σ₂ = |det A|. The condition number is the ratio 50 / 0.5.') }] }, { concepts: ['csmath.condition-number'] }),
        mcq(
          `${MOD}.q.exit-167-inv`,
          bi('Почему в коде пишут numpy.linalg.solve(A, b), а не numpy.linalg.inv(A) @ b?', 'Why does code use numpy.linalg.solve(A, b) rather than numpy.linalg.inv(A) @ b?'),
          options(
            [bi('Решение через LU требует меньше действий и обычно точнее', 'Solving through LU takes fewer operations and is usually more accurate'), bi('Обратная матрица — лишняя работа, и её ошибки округления потом умножаются на b.', 'The inverse matrix is extra work, and its rounding errors are then multiplied by b.')],
            [bi('Функция inv работает только для симметричных матриц', 'The function inv works only for symmetric matrices'), bi('inv обращает любую невырожденную квадратную матрицу.', 'inv inverts any nonsingular square matrix.')],
            [bi('Ответы этих двух способов всегда совпадают до последней цифры', 'The answers of the two ways always agree to the last digit'), bi('Если бы совпадали всегда, выбирать было бы не из чего; в числах с плавающей точкой они различаются.', 'If they always agreed, there would be nothing to choose; in floating point they differ.')],
          ),
          { concepts: ['csmath.numerical-stability'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
