// Lessons of module 16 «Собственные векторы, SVD и главные компоненты»
// (plan §5, module 16) built in this wave: «Собственные векторы и
// собственные значения» with the model «векторы, которые не сворачивают»,
// «Симметричные матрицы и спектральная теорема» on the same model in its
// symmetric mode, and «Положительная определённость и квадратичные формы»
// with the model «чаша и седло». Lessons 16.2 and 16.3 come in a later wave,
// so these lessons use nothing of diagonalization, powers of matrices,
// Markov chains or PageRank.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from '../m13/kit';
import { M14 } from '../m14/kit';
import { charpoly2, eigvals2, eigvec2, pdBound, qformValue, symEigvals, symOther } from './problems/spectral';
import { EIG_ROOTS, PD_GRAM, SYM_ORTHO } from './proofs';
import { SYM_DEFAULT } from './eigen-grid';

const MOD = 'csmath.m16';

// ── 16.1 Eigenvectors and eigenvalues ─────────────────────────────────────

export const L161: Lesson = {
  id: 'csmath.eigen',
  block: 'csmath',
  title: bi('Собственные векторы и собственные значения', 'Eigenvectors and eigenvalues'),
  summary: bi(
    'Вы смотрите, как матрица поворачивает почти все стрелки плоскости, находите стрелки, которые она только растягивает, и выводите из определителя уравнение, корни которого — коэффициенты растяжения.',
    'You watch a matrix turn almost every arrow of the plane, find the arrows it only stretches, and derive from the determinant an equation whose roots are the stretch factors.',
  ),
  introduces: ['csmath.eigenvector', 'csmath.eigenvalue', 'csmath.characteristic-polynomial'],
  uses: ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-vector', 'csmath.determinant', 'csmath.null-space', 'csmath.linear-system', 'csmath.inverse-matrix'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'hook',
      'Матрица поворачивает и растягивает плоскость, и почти каждый вектор после неё смотрит в другую сторону. Но у многих матриц есть особые направления: вектор на таком направлении матрица не поворачивает, а только растягивает. Если найти эти направления, сложное действие матрицы распадается на несколько растяжений, и считать с ним становится легко. Как найти такие направления?',
      'A matrix turns and stretches the plane, and almost every vector points another way after it. But many matrices have special directions: a vector on such a direction is not turned by the matrix, only stretched. Once these directions are found, the complicated action of the matrix falls apart into a few stretches, and computing with it becomes easy. How can such directions be found?',
      'hook',
    ),
    model(
      'eigen-grid',
      'csmath.m16.eigen-grid',
      bi(
        'Модель сама проигрывает действие матрицы за четыре кадра; кнопка «Проиграть» повторяет его, а «▶» переходит на кадр вперёд. Ручки «a: куда попадёт î по x», «c: куда попадёт î по y», «b: куда попадёт ĵ по x» и «d: куда попадёт ĵ по y» задают матрицу A = [a b; c d]. Серые стрелки показывают, где стрелки были, бирюзовые — где они сейчас, а коричневые стрелки на пунктирных прямых — собственные направления; в углу подписаны A и коэффициенты растяжения λ. Кнопка «Сделать A поворотом на 90°» ставит поворот, а флажок в группе «Сломать поиск собственных векторов» берёт коэффициенты с диагонали и красит î и ĵ красным.',
        'The model plays the action of the matrix in four frames by itself; the button “Play” repeats it, and “▶” moves one frame forward. The knobs “a: where î lands in x”, “c: where î lands in y”, “b: where ĵ lands in x” and “d: where ĵ lands in y” set the matrix A = [a b; c d]. Grey arrows show where the arrows were, teal ones where they are now, and the brown arrows on the dashed lines are the eigen directions; the corner shows A and the stretch factors λ. The button “Make A a turn by 90°” sets a turn, and the checkbox in the group “Break the search for eigenvectors” takes the factors from the diagonal and paints î and ĵ red.',
      ),
      bi('Почти все стрелки по дороге поворачивались, а коричневые оставались на своих прямых и только растягивались. У поворота на 90° таких стрелок не нашлось, а диагональ давала верные направления только у диагональной матрицы.', 'Almost all the arrows turned on the way, while the brown ones stayed on their lines and only stretched. A turn by 90° had no such arrows, and the diagonal gave the right directions only for a diagonal matrix.'),
    ),
    text(
      'hook-more',
      'Этот модуль ведут две рабочие задачи. Первая — поисковик ранжирует восемь вымышленных сайтов по тому, как часто на них оказывается случайный посетитель, и ответ не зависит от того, с какой страницы посетитель начал. Вторая — картинку 256 × 256 нужно сжать в десять раз так, чтобы её можно было узнать. Обе задачи решаются через особые направления матриц, и этот урок учится их находить.',
      'Two working problems lead this module. In the first, a search engine ranks eight made-up sites by how often a random visitor ends up on each, and the answer does not depend on the page where the visitor started. In the second, a picture of 256 × 256 must be compressed ten times so that it can still be recognised. Both problems are solved through the special directions of matrices, and this lesson learns to find them.',
    ),
    text(
      'look-intro',
      'В модели выше шестнадцать стрелок смотрят во все стороны, и матрица $A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ переводит каждую стрелку $v$ в $Av$. Модель уже проиграла это движение: большинство стрелок повернулось, а две пары коричневых стрелок остались на своих пунктирных прямых. Начните с ручки «b: куда попадёт ĵ по x», отмеченной меткой, и посмотрите, куда переедут коричневые стрелки. Когда вы измените матрицу второй раз, модель спросит, по какому признаку она выбирает коричневые стрелки.\n\nПотом нажмите «Сделать A поворотом на 90°»: перед этим модель спросит, сколько стрелок окажутся коричневыми. Затем включите поломку и сравните красные стрелки î и ĵ с коричневыми.',
      'In the model above sixteen arrows point in all directions, and the matrix $A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ takes each arrow $v$ to $Av$. The model has already played this motion: most arrows turned, while two pairs of brown arrows stayed on their dashed lines. Start with the knob “b: where ĵ lands in x”, which carries a mark, and watch where the brown arrows move. When you change the matrix a second time, the model will ask by what sign it chooses the brown arrows.\n\nThen press “Make A a turn by 90°”: before that the model will ask how many arrows will be brown. Then turn on the break and compare the red arrows î and ĵ with the brown ones.',
      'look',
    ),
    text(
      'definition',
      'Ненулевой вектор $v$ называют [[csmath.eigenvector|собственным вектором]] матрицы $A$, если $Av = \\lambda v$ для какого-то числа $\\lambda$ (читается «лямбда»). Это число называют [[csmath.eigenvalue|собственным значением]]: во сколько раз матрица растягивает свой собственный вектор. Отрицательное $\\lambda$ переворачивает вектор, $\\lambda = 0$ сжимает его в ноль. Нулевой вектор из определения исключают, потому что $A \\cdot 0 = \\lambda \\cdot 0$ при любом $\\lambda$, и такое равенство ничего не говорит.\n\nУ матрицы модели $A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ вектор $(1; 0)$ переходит в $(3; 0)$, то есть растягивается в 3 раза, а вектор $(1; -1)$ переходит в $(3 - 1;\\ -2) = (2; -2)$, то есть растягивается в 2 раза. Любое кратное собственного вектора тоже собственное с тем же $\\lambda$, поэтому говорят о собственных направлениях, а в ответе записывают любой ненулевой вектор на нужной прямой.',
      'A nonzero vector $v$ is called an [[csmath.eigenvector|eigenvector]] of a matrix $A$ if $Av = \\lambda v$ for some number $\\lambda$ (read “lambda”). This number is called an [[csmath.eigenvalue|eigenvalue]]: how many times the matrix stretches its eigenvector. A negative $\\lambda$ flips the vector, and $\\lambda = 0$ shrinks it to zero. The zero vector is excluded from the definition, because $A \\cdot 0 = \\lambda \\cdot 0$ for every $\\lambda$, and such an equality says nothing.\n\nFor the matrix of the model $A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ the vector $(1, 0)$ goes to $(3, 0)$, so it is stretched 3 times, and the vector $(1, -1)$ goes to $(3 - 1,\\ -2) = (2, -2)$, so it is stretched 2 times. Every multiple of an eigenvector is an eigenvector with the same $\\lambda$, which is why one speaks of eigen directions and writes any nonzero vector on the right line as an answer.',
      'explain',
      bi('Определение', 'The definition'),
    ),
    text(
      'charpoly',
      'Угадывать направления не нужно: их находит определитель. Обозначим $I$ единичную матрицу, у которой на диагонали единицы, а вне её нули; $Iv = v$ для любого $v$. Равенство $Av = \\lambda v$ перепишем как $Av - \\lambda I v = 0$, то есть $(A - \\lambda I)\\,v = 0$. Нам нужно ненулевое решение этой однородной системы. Как показал урок о четырёх подпространствах, оно есть тогда и только тогда, когда у матрицы $A - \\lambda I$ нетривиальное ядро, а урок об определителях добавил, что это бывает тогда и только тогда, когда определитель равен нулю. Отсюда уравнение на $\\lambda$: $\\det(A - \\lambda I) = 0$.\n\nДля матрицы $2 \\times 2$ с элементами $a, b, c, d$ определитель $A - \\lambda I$ равен $(a - \\lambda)(d - \\lambda) - bc = \\lambda^2 - (a + d)\\lambda + (ad - bc)$. Этот многочлен называют [[csmath.characteristic-polynomial|характеристическим многочленом]] матрицы. Его коэффициенты — сумма диагональных элементов $a + d$ и определитель $ad - bc$, а корни — собственные значения. Когда $\\lambda$ найдено, собственный вектор находят из системы $(A - \\lambda I)\\,v = 0$ исключением Гаусса.',
      'There is no need to guess the directions: the determinant finds them. Let $I$ be the identity matrix, with ones on the diagonal and zeros elsewhere; $Iv = v$ for every $v$. Rewrite $Av = \\lambda v$ as $Av - \\lambda I v = 0$, that is, $(A - \\lambda I)\\,v = 0$. We need a nonzero solution of this homogeneous system. As the lesson on the four subspaces showed, it exists if and only if the matrix $A - \\lambda I$ has a nontrivial kernel, and the lesson on determinants added that this happens exactly when the determinant is zero. Hence the equation for $\\lambda$: $\\det(A - \\lambda I) = 0$.\n\nFor a $2 \\times 2$ matrix with entries $a, b, c, d$ the determinant of $A - \\lambda I$ is $(a - \\lambda)(d - \\lambda) - bc = \\lambda^2 - (a + d)\\lambda + (ad - bc)$. This polynomial is called the [[csmath.characteristic-polynomial|characteristic polynomial]] of the matrix. Its coefficients are the sum of the diagonal entries $a + d$ and the determinant $ad - bc$, and its roots are the eigenvalues. Once $\\lambda$ is found, the eigenvector comes from the system $(A - \\lambda I)\\,v = 0$ by Gaussian elimination.',
      'explain',
      bi('Характеристический многочлен', 'The characteristic polynomial'),
    ),
    formula('charpoly-f', 'Av = \\lambda v,\\ v \\ne 0 \\iff \\det(A - \\lambda I) = 0, \\qquad \\det(A - \\lambda I) = \\lambda^2 - (a + d)\\,\\lambda + (ad - bc)', bi('Собственные значения — корни характеристического многочлена; для матрицы 2 × 2 его коэффициенты — сумма диагонали и определитель', 'The eigenvalues are the roots of the characteristic polynomial; for a 2 × 2 matrix its coefficients are the sum of the diagonal and the determinant')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nНайдём собственные значения и векторы матрицы $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$.\n\nСумма диагонали $4 + 3 = 7$, определитель $4 \\cdot 3 - 1 \\cdot 2 = 10$, поэтому характеристический многочлен равен $\\lambda^2 - 7\\lambda + 10$.\n\nЕго корни $\\lambda_1 = 5$ и $\\lambda_2 = 2$.\n\nДля $\\lambda_1 = 5$ матрица $A - 5I = \\begin{pmatrix} -1 & 1 \\\\ 2 & -2 \\end{pmatrix}$, обе её строки дают уравнение $-x + y = 0$, и подходит $v_1 = (1; 1)$.\n\nДля $\\lambda_2 = 2$ матрица $A - 2I = \\begin{pmatrix} 2 & 1 \\\\ 2 & 1 \\end{pmatrix}$ даёт уравнение $2x + y = 0$, и подходит $v_2 = (1; -2)$.\n\nПроверка: $A v_2 = (4 - 2;\\ 2 - 6) = (2; -4) = 2 \\cdot (1; -2)$.',
        'Let us work through an example in full.\n\nFind the eigenvalues and eigenvectors of $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$.\n\nThe sum of the diagonal is $4 + 3 = 7$ and the determinant is $4 \\cdot 3 - 1 \\cdot 2 = 10$, so the characteristic polynomial is $\\lambda^2 - 7\\lambda + 10$.\n\nIts roots are $\\lambda_1 = 5$ and $\\lambda_2 = 2$.\n\nFor $\\lambda_1 = 5$ the matrix is $A - 5I = \\begin{pmatrix} -1 & 1 \\\\ 2 & -2 \\end{pmatrix}$, both its rows give the equation $-x + y = 0$, and $v_1 = (1, 1)$ fits.\n\nFor $\\lambda_2 = 2$ the matrix $A - 2I = \\begin{pmatrix} 2 & 1 \\\\ 2 & 1 \\end{pmatrix}$ gives the equation $2x + y = 0$, and $v_2 = (1, -2)$ fits.\n\nA check: $A v_2 = (4 - 2,\\ 2 - 6) = (2, -4) = 2 \\cdot (1, -2)$.',
      ),
    ),
    check('rot-check', [
      mcq(
        `${MOD}.q.rot-none`,
        bi('Почему у поворота на 90° нет вещественных собственных значений?', 'Why does a turn by 90° have no real eigenvalues?'),
        options(
          [bi('Его характеристический многочлен λ² + 1 не имеет вещественных корней', 'Its characteristic polynomial λ² + 1 has no real roots'), bi('Сумма диагонали равна 0, определитель равен 1, и λ² + 1 = 0 не решается в вещественных числах. Модель показала то же: каждая стрелка уходит на перпендикулярную прямую.', 'The sum of the diagonal is 0 and the determinant is 1, and λ² + 1 = 0 has no real solution. The model showed the same: every arrow moves to the perpendicular line.')],
          [bi('У поворота определитель равен нулю', 'The determinant of a turn is zero'), bi('Определитель поворота равен 1: поворот не меняет площадей.', 'The determinant of a turn is 1: a turn does not change areas.')],
          [bi('Поворот не меняет длину ни одного вектора', 'A turn changes the length of no vector'), bi('Сохранение длины не мешает: у единичной матрицы длины тоже сохраняются, а собственный вектор — любой.', 'Keeping lengths is no obstacle: the identity keeps lengths too, and every vector is its eigenvector.')],
        ),
        { concepts: ['csmath.eigenvalue', 'csmath.characteristic-polynomial'] },
      ),
    ]),
    text(
      'cases',
      'Модель показала три разных случая, и характеристический многочлен объясняет каждый. Если у него два разных вещественных корня, у матрицы два собственных направления, как у $\\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$. Если вещественных корней нет, нет и собственных направлений, как у поворота. Если корень один, но двукратный, направлений может оказаться одно: у сдвига $\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}$ многочлен равен $(\\lambda - 1)^2$, а система $(A - I)\\,v = 0$ даёт только прямую $(1; 0)$. Наконец, $\\lambda = 0$ значит, что $Av = 0$ при ненулевом $v$: собственные векторы с нулевым значением — это ненулевые векторы ядра, и такая матрица необратима.\n\nПоломка модели показала частую ошибку: собственные значения брать с диагонали. Это верно только для треугольной матрицы, потому что её определитель равен произведению диагональных элементов. Для остальных матриц на диагонали стоят другие числа, хотя их сумма и равна сумме собственных значений.',
      'The model showed three different cases, and the characteristic polynomial explains each. If it has two different real roots, the matrix has two eigen directions, as $\\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ does. If there are no real roots, there are no eigen directions, as for a turn. If there is one double root, there may be only one direction: for the shear $\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}$ the polynomial is $(\\lambda - 1)^2$, and the system $(A - I)\\,v = 0$ gives only the line through $(1, 0)$. Finally, $\\lambda = 0$ means $Av = 0$ for a nonzero $v$: the eigenvectors with value zero are the nonzero vectors of the kernel, and such a matrix is not invertible.\n\nThe break of the model showed a common mistake: taking the eigenvalues from the diagonal. This holds only for a triangular matrix, because its determinant is the product of the diagonal entries. For other matrices the diagonal holds different numbers, although their sum does equal the sum of the eigenvalues.',
      'explain',
      bi('Сколько бывает собственных направлений', 'How many eigen directions there can be'),
    ),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача одна для всех, остальные дают новые числа при каждой попытке. Множество собственных значений записывайте в фигурных скобках, например {2, 5}, а собственный вектор — любым ненулевым вектором на нужной прямой.', 'Now compute on your own. The first task is the same for everyone, and the others give new numbers on every attempt. Write a set of eigenvalues in braces, for example {2, 5}, and an eigenvector as any nonzero vector on the right line.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.eig-fixed`, title: bi('Собственные значения', 'Eigenvalues'), prompt: bi('Найдите собственные значения матрицы $A = \\begin{pmatrix} 2 & 3 \\\\ 1 & 4 \\end{pmatrix}$.', 'Find the eigenvalues of the matrix $A = \\begin{pmatrix} 2 & 3 \\\\ 1 & 4 \\end{pmatrix}$.'), spec: { type: 'set', value: ['1', '5'], mistakes: [{ id: 'diag', answer: '{2, 4}', why: bi('Это диагональ. Характеристический многочлен λ² − 6λ + 5 даёт корни 1 и 5.', 'This is the diagonal. The characteristic polynomial λ² − 6λ + 5 has the roots 1 and 5.') }] } }),
    task({ id: `${MOD}.t.charpoly`, title: bi('Характеристический многочлен', 'The characteristic polynomial'), prompt: bi('Дана {A}. Её характеристический многочлен равен $\\lambda^2 - t\\lambda + d$. Запишите пару $(t, d)$.', 'Given {A}. Its characteristic polynomial is $\\lambda^2 - t\\lambda + d$. Write the pair $(t, d)$.'), gen: charpoly2 }),
    task({ id: `${MOD}.t.eigvals`, title: bi('Корни многочлена', 'The roots of the polynomial'), prompt: bi('Найдите собственные значения матрицы {A}.', 'Find the eigenvalues of the matrix {A}.'), gen: eigvals2 }),
    task({ id: `${MOD}.t.eigvec`, title: bi('Собственный вектор', 'An eigenvector'), prompt: bi('Дана {A}, и {l} — её собственное значение. Найдите собственный вектор для этого значения.', 'Given {A}, and {l} is one of its eigenvalues. Find an eigenvector for this value.'), gen: eigvec2 }),
    text('proof-intro', 'Соберите доказательство того, что собственные значения — корни характеристического многочлена. Каждый шаг опирается на урок, который вы уже прошли.', 'Assemble the proof that the eigenvalues are the roots of the characteristic polynomial. Every step rests on a lesson you have already taken.', 'explain'),
    proof('eig-roots-proof', EIG_ROOTS, bi('Собственные значения и определитель', 'Eigenvalues and the determinant'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-161`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Найдите собственные значения матрицы $\\begin{pmatrix} 2 & 5 & -1 \\\\ 0 & -1 & 4 \\\\ 0 & 0 & 3 \\end{pmatrix}$ и собственный вектор для $\\lambda = -1$; запишите вектор.', 'Find the eigenvalues of the matrix $\\begin{pmatrix} 2 & 5 & -1 \\\\ 0 & -1 & 4 \\\\ 0 & 0 & 3 \\end{pmatrix}$ and an eigenvector for $\\lambda = -1$; write the vector.'), spec: { type: 'eigenvector', matrix: [['2', '5', '-1'], ['0', '-1', '4'], ['0', '0', '3']], eigenvalue: '-1', mistakes: [{ id: 'axis', answer: '(0, 1, 0)', why: bi('A·(0, 1, 0) = (5, −1, 0), это не −1·(0, 1, 0). Решите (A + I)v = 0: третья координата 0, а 3x + 5y = 0.', 'A·(0, 1, 0) = (5, −1, 0), which is not −1·(0, 1, 0). Solve (A + I)v = 0: the third coordinate is 0, and 3x + 5y = 0.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-161-zero`,
          bi('У матрицы есть собственное значение 0. Что это значит?', 'A matrix has the eigenvalue 0. What does this mean?'),
          options(
            [bi('Ядро матрицы ненулевое, и она необратима', 'The kernel of the matrix is nonzero, and it is not invertible'), bi('Av = 0·v = 0 для ненулевого v, то есть v лежит в ядре, а det A = 0.', 'Av = 0·v = 0 for a nonzero v, so v lies in the kernel, and det A = 0.')],
            [bi('Матрица нулевая: она переводит всё в ноль', 'The matrix is zero: it sends everything to zero'), bi('В ноль уходит только одно направление; у [1 0; 0 0] значение 0 есть, а î переходит в себя.', 'Only one direction goes to zero; [1 0; 0 0] has the value 0, while î goes to itself.')],
            [bi('У матрицы нет ни одного собственного вектора', 'The matrix has no eigenvector at all'), bi('Наоборот, у значения 0 есть собственные векторы — ненулевые векторы ядра.', 'On the contrary, the value 0 has eigenvectors: the nonzero vectors of the kernel.')],
          ),
          { concepts: ['csmath.eigenvalue'] },
        ),
        math(`${MOD}.q.exit-161-eig`, bi('Найдите собственные значения матрицы $\\begin{pmatrix} 1 & 2 \\\\ 2 & 1 \\end{pmatrix}$.', 'Find the eigenvalues of the matrix $\\begin{pmatrix} 1 & 2 \\\\ 2 & 1 \\end{pmatrix}$.'), { type: 'set', value: ['-1', '3'], mistakes: [{ id: 'diag', answer: '{1}', why: bi('Диагональ здесь не помогает: λ² − 2λ − 3 = 0 даёт −1 и 3.', 'The diagonal does not help here: λ² − 2λ − 3 = 0 gives −1 and 3.') }] }, { concepts: ['csmath.eigenvalue', 'csmath.characteristic-polynomial'] }),
        mcq(
          `${MOD}.q.exit-161-shear`,
          bi('Сколько собственных направлений у сдвига [1 1; 0 1]?', 'How many eigen directions does the shear [1 1; 0 1] have?'),
          options(
            [bi('Одно: прямая через (1; 0)', 'One: the line through (1, 0)'), bi('λ = 1 двукратный корень, а (A − I)v = 0 даёт только y = 0.', 'λ = 1 is a double root, and (A − I)v = 0 gives only y = 0.')],
            [bi('Два: корень двукратный, значит, направлений два', 'Two: the root is double, so there are two directions'), bi('Кратность корня не гарантирует двух направлений: у сдвига ĵ уходит со своей прямой.', 'A double root does not guarantee two directions: under the shear ĵ leaves its line.')],
            [bi('Ни одного: сдвиг наклоняет все векторы', 'None: the shear tilts every vector'), bi('Векторы оси x сдвиг оставляет на месте, это собственные векторы с λ = 1.', 'The shear keeps the vectors of the x axis in place; they are eigenvectors with λ = 1.')],
          ),
          { concepts: ['csmath.eigenvector'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 16.4a Symmetric matrices and the spectral theorem ────────────────────

export const L164A: Lesson = {
  id: 'csmath.symmetric-spectral',
  block: 'csmath',
  title: bi('Симметричные матрицы и спектральная теорема', 'Symmetric matrices and the spectral theorem'),
  summary: bi(
    'Вы меняете симметричную матрицу и видите, что её собственные направления всегда перпендикулярны, доказываете это и раскладываете симметричную матрицу в сумму проекций на собственные направления.',
    'You change a symmetric matrix and see that its eigen directions are always perpendicular, prove it, and split a symmetric matrix into a sum of projections onto its eigen directions.',
  ),
  introduces: ['csmath.symmetric-matrix', 'csmath.spectral-theorem'],
  uses: ['csmath.eigenvector', 'csmath.eigenvalue', 'csmath.characteristic-polynomial', 'csmath.orthogonality', 'csmath.projection', 'csmath.orthonormal-basis', 'csmath.normal-equations', 'csmath.dot-product'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'hook',
      'У матрицы $\\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ собственные направления стояли под углом 45°. Но у матриц, которые чаще всего встречаются в работе с данными, собственные направления всегда перпендикулярны. Такова, например, матрица $A^T A$ из нормальных уравнений метода наименьших квадратов. Что общего у этих матриц и почему углы у них прямые?',
      'For the matrix $\\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}$ the eigen directions stood at 45°. But for the matrices met most often in work with data, the eigen directions are always perpendicular. One of them is the matrix $A^T A$ of the normal equations of least squares. What do these matrices have in common, and why are their angles right?',
      'hook',
    ),
    model(
      'eigen-sym',
      'csmath.m16.eigen-grid',
      bi(
        'Это модель «Векторы, которые не сворачивают» в режиме, где ручка «Какая матрица» стоит на «симметричная: c всегда равно b». Модель сама проигрывает действие матрицы, кнопка «Проиграть» повторяет его, а «▶» переходит на кадр вперёд. Ручки «a: куда попадёт î по x», «b: куда попадёт ĵ по x» и «d: куда попадёт ĵ по y» задают матрицу A = [a b; b d]; в углу подписаны λ₁, λ₂ и угол между собственными направлениями. Режим «любая» возвращает отдельную ручку для c.',
        'This is the model “Vectors that do not turn” in the mode where the knob “Which matrix” is set to “symmetric: c always equals b”. The model plays the action of the matrix by itself, the button “Play” repeats it, and “▶” moves one frame forward. The knobs “a: where î lands in x”, “b: where ĵ lands in x” and “d: where ĵ lands in y” set the matrix A = [a b; b d]; the corner shows λ₁, λ₂ and the angle between the eigen directions. The mode “any” brings back a separate knob for c.',
      ),
      bi('При любых a, b и d угол между собственными направлениями оставался 90°, а в режиме «любая» он сразу становился другим.', 'For any a, b and d the angle between the eigen directions stayed 90°, while in the mode “any” it became different at once.'),
      { params: { sym: 'sym', ...SYM_DEFAULT } },
    ),
    text(
      'look-intro',
      'Сейчас в модели матрица $\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$: её элементы над и под диагональю равны. Модель уже проиграла преобразование, и коричневые стрелки легли на диагонали $y = x$ и $y = -x$, под прямым углом друг к другу. Измените ручку «b: куда попадёт ĵ по x», отмеченную меткой: элемент под диагональю изменится вместе с ним. Когда вы измените матрицу второй раз, модель спросит, каким будет угол между собственными направлениями. Потом переключите ручку «Какая матрица» на «любая» и измените c отдельно.',
      'The model now shows the matrix $\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$: its entries above and below the diagonal are equal. The model has already played the map, and the brown arrows lie on the diagonals $y = x$ and $y = -x$, at a right angle to each other. Change the knob “b: where ĵ lands in x”, which carries a mark: the entry below the diagonal changes with it. When you change the matrix a second time, the model will ask what the angle between the eigen directions will be. Then switch the knob “Which matrix” to “any” and change c separately.',
      'look',
    ),
    text(
      'symmetric',
      'Матрицу называют [[csmath.symmetric-matrix|симметричной]], если она не меняется при транспонировании: $A^T = A$, то есть элемент в строке $i$ и столбце $j$ равен элементу в строке $j$ и столбце $i$. Матрица $A^T A$ симметрична всегда, потому что $(A^T A)^T = A^T (A^T)^T = A^T A$. Её элементы — скалярные произведения столбцов $A$ друг с другом, а скалярное произведение от перестановки множителей не меняется.\n\nУ симметричной матрицы есть свойство, на котором держится всё остальное: $(Au) \\cdot v = u \\cdot (Av)$ для любых $u$ и $v$. Действительно, $(Au) \\cdot v = (Au)^T v = u^T A^T v = u^T A v = u \\cdot (Av)$. Если $u$ и $v$ — собственные векторы со значениями $\\lambda \\ne \\mu$, то левая часть равна $\\lambda\\,(u \\cdot v)$, а правая — $\\mu\\,(u \\cdot v)$. Разность $(\\lambda - \\mu)(u \\cdot v)$ равна нулю, а множитель $\\lambda - \\mu$ не ноль, поэтому $u \\cdot v = 0$: собственные векторы перпендикулярны. Это доказательство вы соберёте в конце урока.',
      'A matrix is called [[csmath.symmetric-matrix|symmetric]] if transposition does not change it: $A^T = A$, that is, the entry in row $i$ and column $j$ equals the entry in row $j$ and column $i$. The matrix $A^T A$ is always symmetric, because $(A^T A)^T = A^T (A^T)^T = A^T A$. Its entries are the dot products of the columns of $A$ with each other, and a dot product does not change when its factors are swapped.\n\nA symmetric matrix has a property on which everything else rests: $(Au) \\cdot v = u \\cdot (Av)$ for any $u$ and $v$. Indeed, $(Au) \\cdot v = (Au)^T v = u^T A^T v = u^T A v = u \\cdot (Av)$. If $u$ and $v$ are eigenvectors with values $\\lambda \\ne \\mu$, the left side equals $\\lambda\\,(u \\cdot v)$ and the right side $\\mu\\,(u \\cdot v)$. The difference $(\\lambda - \\mu)(u \\cdot v)$ is zero, and the factor $\\lambda - \\mu$ is not, so $u \\cdot v = 0$: the eigenvectors are perpendicular. You will assemble this proof at the end of the lesson.',
      'explain',
      bi('Симметричные матрицы', 'Symmetric matrices'),
    ),
    text(
      'spectral',
      'Модель показала больше: у симметричной матрицы собственные значения всегда вещественные, поворотов без собственных направлений не бывает. Для матрицы $2 \\times 2$ это видно из многочлена: у $\\begin{pmatrix} a & b \\\\ b & d \\end{pmatrix}$ дискриминант равен $(a + d)^2 - 4(ad - b^2) = (a - d)^2 + 4b^2 \\ge 0$. В общем виде это утверждает [[csmath.spectral-theorem|спектральная теорема]]: у симметричной матрицы $n \\times n$ все собственные значения вещественные, и из её собственных векторов можно составить ортонормированный базис. Полное доказательство для любого $n$ курс не приводит.\n\nВ таком базисе симметричная матрица делает самое простое, что может делать матрица: растягивает пространство вдоль $n$ перпендикулярных осей. Записать это можно через проекции из урока об ортогональности. Если $q_1, \\ldots, q_n$ — ортонормированные собственные векторы, то $A = \\lambda_1 q_1 q_1^T + \\ldots + \\lambda_n q_n q_n^T$. Каждое слагаемое $q_i q_i^T$ — матрица проекции на прямую $q_i$, и матрица $A$ проецирует вектор на собственные оси, растягивает каждую тень в $\\lambda_i$ раз и складывает. Если собрать $q_i$ в столбцы матрицы $Q$, получится запись $A = Q \\Lambda Q^T$, где $\\Lambda$ — диагональная матрица из собственных значений.',
      'The model showed more: a symmetric matrix always has real eigenvalues, and there are no turns without eigen directions. For a $2 \\times 2$ matrix this is seen from the polynomial: for $\\begin{pmatrix} a & b \\\\ b & d \\end{pmatrix}$ the discriminant is $(a + d)^2 - 4(ad - b^2) = (a - d)^2 + 4b^2 \\ge 0$. In general this is stated by the [[csmath.spectral-theorem|spectral theorem]]: a symmetric $n \\times n$ matrix has only real eigenvalues, and its eigenvectors can be chosen to form an orthonormal basis. The course does not give the full proof for every $n$.\n\nIn such a basis a symmetric matrix does the simplest thing a matrix can do: it stretches space along $n$ perpendicular axes. This can be written with the projections of the lesson on orthogonality. If $q_1, \\ldots, q_n$ are orthonormal eigenvectors, then $A = \\lambda_1 q_1 q_1^T + \\ldots + \\lambda_n q_n q_n^T$. Each term $q_i q_i^T$ is the matrix of the projection onto the line $q_i$, and the matrix $A$ projects a vector onto the eigen axes, stretches each shadow $\\lambda_i$ times and adds them up. Collecting the $q_i$ as the columns of a matrix $Q$ gives the form $A = Q \\Lambda Q^T$, where $\\Lambda$ is the diagonal matrix of the eigenvalues.',
      'explain',
      bi('Спектральная теорема', 'The spectral theorem'),
    ),
    formula('spectral-f', 'A = A^T \\;\\Rightarrow\\; A = Q \\Lambda Q^T = \\lambda_1 q_1 q_1^T + \\ldots + \\lambda_n q_n q_n^T, \\qquad Q^T Q = I', bi('Спектральное разложение: симметричная матрица — сумма проекций на перпендикулярные собственные оси, растянутых в λᵢ раз', 'The spectral decomposition: a symmetric matrix is a sum of projections onto perpendicular eigen axes, stretched λᵢ times')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nРазложим матрицу модели $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$.\n\nСумма диагонали 4, определитель 3, многочлен $\\lambda^2 - 4\\lambda + 3$, корни $\\lambda_1 = 3$ и $\\lambda_2 = 1$.\n\nСобственные векторы $(1; 1)$ и $(1; -1)$ перпендикулярны, как и обещает теорема; делим каждый на его длину $\\sqrt{2}$ и получаем $q_1$ и $q_2$.\n\nМатрицы проекций: $q_1 q_1^T = \\begin{pmatrix} 1/2 & 1/2 \\\\ 1/2 & 1/2 \\end{pmatrix}$ и $q_2 q_2^T = \\begin{pmatrix} 1/2 & -1/2 \\\\ -1/2 & 1/2 \\end{pmatrix}$.\n\nСумма $3\\, q_1 q_1^T + 1 \\cdot q_2 q_2^T = \\begin{pmatrix} 3/2 + 1/2 & 3/2 - 1/2 \\\\ 3/2 - 1/2 & 3/2 + 1/2 \\end{pmatrix} = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$, то есть исходная матрица.',
        'Let us work through an example in full.\n\nSplit the matrix of the model $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$.\n\nThe sum of the diagonal is 4, the determinant 3, the polynomial $\\lambda^2 - 4\\lambda + 3$, and the roots $\\lambda_1 = 3$ and $\\lambda_2 = 1$.\n\nThe eigenvectors $(1, 1)$ and $(1, -1)$ are perpendicular, as the theorem promises; dividing each by its length $\\sqrt{2}$ gives $q_1$ and $q_2$.\n\nThe projection matrices are $q_1 q_1^T = \\begin{pmatrix} 1/2 & 1/2 \\\\ 1/2 & 1/2 \\end{pmatrix}$ and $q_2 q_2^T = \\begin{pmatrix} 1/2 & -1/2 \\\\ -1/2 & 1/2 \\end{pmatrix}$.\n\nThe sum $3\\, q_1 q_1^T + 1 \\cdot q_2 q_2^T = \\begin{pmatrix} 3/2 + 1/2 & 3/2 - 1/2 \\\\ 3/2 - 1/2 & 3/2 + 1/2 \\end{pmatrix} = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$, that is, the original matrix.',
      ),
    ),
    check('sym-check', [
      mcq(
        `${MOD}.q.sym-ata`,
        bi('Почему у матрицы AᵀA из нормальных уравнений собственные направления перпендикулярны?', 'Why are the eigen directions of the matrix AᵀA of the normal equations perpendicular?'),
        options(
          [bi('AᵀA симметрична, а у симметричной матрицы они перпендикулярны', 'AᵀA is symmetric, and a symmetric matrix has them perpendicular'), bi('(AᵀA)ᵀ = AᵀA, и по спектральной теореме собственные векторы можно выбрать ортонормированными.', '(AᵀA)ᵀ = AᵀA, and by the spectral theorem the eigenvectors can be chosen orthonormal.')],
          [bi('У любой квадратной матрицы собственные направления перпендикулярны', 'Every square matrix has perpendicular eigen directions'), bi('У [3 1; 0 2] они стоят под углом 45°.', 'For [3 1; 0 2] they stand at 45°.')],
          [bi('Потому что столбцы матрицы A перпендикулярны друг другу', 'Because the columns of the matrix A are perpendicular to each other'), bi('Столбцы A могут стоять под любым углом; симметрия AᵀA есть всегда.', 'The columns of A can stand at any angle; AᵀA is symmetric always.')],
        ),
        { concepts: ['csmath.symmetric-matrix', 'csmath.spectral-theorem'] },
      ),
    ]),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача просит собрать симметричную матрицу по её собственным осям, остальные дают новые числа при каждой попытке. Матрицу записывайте по строкам: 1, 2; 3, 4.', 'Now compute on your own. The first task asks you to build a symmetric matrix from its eigen axes, and the others give new numbers on every attempt. Write a matrix by rows: 1, 2; 3, 4.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.build-sym`, title: bi('Матрица по собственным осям', 'A matrix from its eigen axes'), prompt: bi('Симметричная матрица растягивает направление $(1, 1)$ в 4 раза, а направление $(1, -1)$ в 2 раза. Найдите эту матрицу.', 'A symmetric matrix stretches the direction $(1, 1)$ by 4 and the direction $(1, -1)$ by 2. Find this matrix.'), spec: { type: 'matrix', value: [['3', '1'], ['1', '3']], mistakes: [{ id: 'diag', answer: '4, 0; 0, 2', why: bi('Диагональная матрица растягивает в 4 и 2 раза оси x и y, а не диагонали. Сложите 4·q₁q₁ᵀ и 2·q₂q₂ᵀ.', 'A diagonal matrix stretches the x and y axes by 4 and 2, not the diagonals. Add 4·q₁q₁ᵀ and 2·q₂q₂ᵀ.') }] } }),
    task({ id: `${MOD}.t.sym-eigvals`, title: bi('Собственные значения', 'Eigenvalues'), prompt: bi('Найдите собственные значения симметричной матрицы {A}.', 'Find the eigenvalues of the symmetric matrix {A}.'), gen: symEigvals }),
    task({ id: `${MOD}.t.sym-other`, title: bi('Второй собственный вектор', 'The second eigenvector'), prompt: bi('У симметричной матрицы {A} вектор {u} собственный со значением {l1}. Найдите собственный вектор для второго собственного значения, не решая систему.', 'For the symmetric matrix {A} the vector {u} is an eigenvector with the value {l1}. Find an eigenvector for the second eigenvalue without solving a system.'), gen: symOther }),
    text('proof-intro', 'Соберите доказательство того, что собственные векторы симметричной матрицы с разными значениями перпендикулярны. Обратите внимание, где используется симметрия, а где — то, что значения разные.', 'Assemble the proof that the eigenvectors of a symmetric matrix with different values are perpendicular. Note where the symmetry is used and where the fact that the values differ.', 'explain'),
    proof('sym-ortho-proof', SYM_ORTHO, bi('Собственные векторы симметричной матрицы', 'The eigenvectors of a symmetric matrix'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-164a`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Найдите матрицу проекции на собственное направление с наибольшим значением для $A = \\begin{pmatrix} 3 & 4 \\\\ 4 & -3 \\end{pmatrix}$ и запишите её по строкам.', 'Find the matrix of the projection onto the eigen direction with the largest value for $A = \\begin{pmatrix} 3 & 4 \\\\ 4 & -3 \\end{pmatrix}$ and write it by rows.'), spec: { type: 'matrix', value: [['4/5', '2/5'], ['2/5', '1/5']], mistakes: [{ id: 'other', answer: '1/5, -2/5; -2/5, 4/5', why: bi('Это проекция на направление (1, −2) со значением −5. Наибольшее значение 5, его направление (2, 1).', 'This is the projection onto the direction (1, −2) with the value −5. The largest value is 5, with the direction (2, 1).') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-164a-real`,
          bi('Может ли у симметричной матрицы 2 × 2 не быть вещественных собственных значений?', 'Can a symmetric 2 × 2 matrix have no real eigenvalues?'),
          options(
            [bi('Нет: дискриминант её многочлена равен (a − d)² + 4b² ≥ 0', 'No: the discriminant of its polynomial is (a − d)² + 4b² ≥ 0'), bi('Сумма квадратов неотрицательна, поэтому корни всегда вещественные.', 'A sum of squares is non-negative, so the roots are always real.')],
            [bi('Да, если b больше, чем a и d', 'Yes, if b is greater than a and d'), bi('Большое b делает собственные значения разных знаков, но они остаются вещественными.', 'A large b gives eigenvalues of different signs, but they stay real.')],
            [bi('Да, у поворота на 90°', 'Yes, a turn by 90°'), bi('Поворот на 90° [0 −1; 1 0] не симметричен: −1 ≠ 1.', 'The turn by 90° [0 −1; 1 0] is not symmetric: −1 ≠ 1.')],
          ),
          { concepts: ['csmath.spectral-theorem'] },
        ),
        math(`${MOD}.q.exit-164a-vec`, bi('У симметричной матрицы $2 \\times 2$ один собственный вектор равен $(3, 4)$. Запишите собственный вектор для другого собственного значения.', 'One eigenvector of a symmetric $2 \\times 2$ matrix is $(3, 4)$. Write an eigenvector for the other eigenvalue.'), { type: 'eigenvector', matrix: [['3', '4'], ['4', '-3']], eigenvalue: '-5', mistakes: [{ id: 'swap', answer: '(4, 3)', why: bi('(4, 3) не перпендикулярен (3, 4): скалярное произведение 24. Перпендикулярен (4, −3).', '(4, 3) is not perpendicular to (3, 4): the dot product is 24. The perpendicular one is (4, −3).') }] }, { concepts: ['csmath.symmetric-matrix', 'csmath.eigenvector'] }),
        mcq(
          `${MOD}.q.exit-164a-sum`,
          bi('Что делает слагаемое λᵢqᵢqᵢᵀ в спектральном разложении A?', 'What does the term λᵢqᵢqᵢᵀ of the spectral decomposition of A do?'),
          options(
            [bi('Проецирует вектор на ось qᵢ и растягивает тень в λᵢ раз', 'It projects a vector onto the axis qᵢ and stretches the shadow λᵢ times'), bi('qᵢqᵢᵀ — матрица проекции на прямую qᵢ, потому что |qᵢ| = 1.', 'qᵢqᵢᵀ is the matrix of the projection onto the line qᵢ, because |qᵢ| = 1.')],
            [bi('Поворачивает вектор на угол λᵢ вокруг оси qᵢ', 'It turns a vector by the angle λᵢ about the axis qᵢ'), bi('Слагаемое — матрица ранга 1, все её выходы лежат на прямой qᵢ; поворот так не устроен.', 'The term is a matrix of rank 1, and all its outputs lie on the line qᵢ; a turn does not work like that.')],
            [bi('Прибавляет к вектору λᵢ единиц вдоль qᵢ', 'It adds λᵢ units along qᵢ to a vector'), bi('Прибавление — сдвиг, а сдвиг не линейное отображение.', 'Adding is a shift, and a shift is not a linear map.')],
          ),
          { concepts: ['csmath.spectral-theorem'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 16.4b Positive definiteness and quadratic forms ──────────────────────

export const L164B: Lesson = {
  id: 'csmath.positive-definite-lesson',
  block: 'csmath',
  title: bi('Положительная определённость и квадратичные формы', 'Positive definiteness and quadratic forms'),
  summary: bi(
    'Вы меняете элементы симметричной матрицы и смотрите, как поверхность xᵀAx становится чашей, седлом или жёлобом, выводите из собственных значений и из определителя признак чаши и доказываете, что матрица AᵀA метода наименьших квадратов даёт чашу.',
    'You change the entries of a symmetric matrix and watch the surface xᵀAx become a bowl, a saddle or a trough, derive the sign of a bowl from the eigenvalues and from the determinant, and prove that the matrix AᵀA of least squares gives a bowl.',
  ),
  introduces: ['csmath.quadratic-form', 'csmath.positive-definite'],
  // The model «чаша и седло» of the plan shows level lines and a saddle: a
  // preliminary meeting with the terms of modules 17 and 22, without problems.
  previews: ['csmath.contour', 'csmath.saddle-point'],
  uses: ['csmath.symmetric-matrix', 'csmath.spectral-theorem', 'csmath.eigenvalue', 'csmath.eigenvector', 'csmath.determinant', 'csmath.least-squares', 'csmath.normal-equations', 'csmath.linear-independence'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M14.strang, M13.vmls),
  sections: [
    text(
      'hook',
      'Метод наименьших квадратов нашёл прямую, у которой сумма квадратов остатков наименьшая. Но почему найденная точка — дно, а не перевал, где в одну сторону сумма растёт, а в другую убывает? Ответ даёт свойство матрицы, похожее на положительность числа, и его видно на поверхности.',
      'Least squares found the line with the least sum of squared residuals. But why is the point found a bottom and not a pass, where the sum grows one way and falls the other? The answer is a property of a matrix that resembles the positivity of a number, and it can be seen on a surface.',
      'hook',
    ),
    model(
      'bowl',
      'csmath.m16.bowl',
      bi(
        'Ручки «a: элемент слева вверху, при x²», «b: элементы вне диагонали, при 2xy» и «d: элемент справа внизу, при y²» задают симметричную матрицу A = [a b; b d], а поверхность показывает высоту ax² + 2bxy + dy² над каждой точкой. Рисунок поворачивается мышью или ручками «Поворот рисунка» и «Наклон камеры». Ручка «Вид» переключает на вид сверху с линиями уровня и пунктирными собственными направлениями. Над рисунком подписаны матрица, собственные значения и вердикт критерия, а флажок в группе «Сломать проверку» выносит вердикт только по диагонали.',
        'The knobs “a: the top-left entry, at x²”, “b: the off-diagonal entries, at 2xy” and “d: the bottom-right entry, at y²” set the symmetric matrix A = [a b; b d], and the surface shows the height ax² + 2bxy + dy² above every point. The drawing turns with the mouse or with the knobs “Turn of the drawing” and “Camera tilt”. The knob “View” switches to the top view with level lines and the dashed eigen directions. Above the drawing the matrix, the eigenvalues and the verdict of the criterion are written, and the checkbox in the group “Break the test” gives the verdict from the diagonal alone.',
      ),
      bi('Пока оба собственных значения были положительны, поверхность оставалась чашей, а линии уровня — эллипсами с осями вдоль собственных векторов. Разные знаки давали седло, нулевое значение — жёлоб.', 'While both eigenvalues were positive, the surface stayed a bowl, and the level lines were ellipses with their axes along the eigenvectors. Different signs gave a saddle, and a zero value a trough.'),
    ),
    text(
      'look-intro',
      'Сейчас в модели матрица $\\begin{pmatrix} 2 & 0 \\\\ 0 & 1 \\end{pmatrix}$, и поверхность $z = 2x^2 + y^2$ — чаша с дном в нуле. Уменьшайте ручку «d: элемент справа внизу, при y²», отмеченную меткой, и следите, как чаша становится всё более плоской вдоль оси y. Когда определитель вот-вот станет отрицательным, модель спросит, какой станет поверхность.\n\nПотом верните чашу, задайте ненулевое b и переключите «Вид» на вид сверху: модель спросит, куда смотрят оси эллипсов. Наконец, включите поломку и найдите седло, которое она назовёт чашей.',
      'The model now shows the matrix $\\begin{pmatrix} 2 & 0 \\\\ 0 & 1 \\end{pmatrix}$, and the surface $z = 2x^2 + y^2$ is a bowl with its bottom at zero. Lower the knob “d: the bottom-right entry, at y²”, which carries a mark, and watch the bowl flatten along the y axis. When the determinant is about to become negative, the model will ask what the surface will become.\n\nThen bring the bowl back, set a nonzero b and switch “View” to the top view: the model will ask where the axes of the ellipses point. Finally, turn on the break and find a saddle that it calls a bowl.',
      'look',
    ),
    text(
      'form',
      'Выражение $x^T A x$ для симметричной матрицы $A$ называют [[csmath.quadratic-form|квадратичной формой]]. Для $A = \\begin{pmatrix} a & b \\\\ b & d \\end{pmatrix}$ и $x = (x_1; x_2)$ оно равно $a x_1^2 + 2b\\, x_1 x_2 + d x_2^2$: элемент $b$ стоит в матрице дважды, поэтому смешанный член удваивается. Сумма квадратов остатков в методе наименьших квадратов — тоже квадратичная форма от неизвестных коэффициентов, только с добавленными линейными членами и числом.\n\nСимметричную матрицу называют [[csmath.positive-definite|положительно определённой]], если $x^T A x > 0$ для любого ненулевого $x$. Это и есть чаша: в нуле высота 0, а в любом направлении от нуля поверхность поднимается. Если $x^T A x$ принимает значения разных знаков, поверхность — седло, и у неё в нуле нет ни дна, ни вершины.',
      'The expression $x^T A x$ for a symmetric matrix $A$ is called a [[csmath.quadratic-form|quadratic form]]. For $A = \\begin{pmatrix} a & b \\\\ b & d \\end{pmatrix}$ and $x = (x_1, x_2)$ it equals $a x_1^2 + 2b\\, x_1 x_2 + d x_2^2$: the entry $b$ appears in the matrix twice, so the mixed term is doubled. The sum of squared residuals of least squares is a quadratic form in the unknown coefficients too, only with linear terms and a number added.\n\nA symmetric matrix is called [[csmath.positive-definite|positive definite]] if $x^T A x > 0$ for every nonzero $x$. This is the bowl: at zero the height is 0, and in every direction from zero the surface rises. If $x^T A x$ takes values of both signs, the surface is a saddle, and it has neither a bottom nor a top at zero.',
      'explain',
      bi('Квадратичная форма', 'The quadratic form'),
    ),
    text(
      'criteria',
      'Спектральная теорема сразу даёт признак. В ортонормированном базисе из собственных векторов $q_1, q_2$ запишем $x = u\\, q_1 + w\\, q_2$. Тогда $Ax = \\lambda_1 u\\, q_1 + \\lambda_2 w\\, q_2$, и $x^T A x = \\lambda_1 u^2 + \\lambda_2 w^2$: смешанный член исчез. Отсюда видно, что форма положительно определена тогда и только тогда, когда все собственные значения положительны. Модель показала и остальное: разные знаки дают седло, а нулевое значение — жёлоб, ровный вдоль своего направления. Линия уровня $\\lambda_1 u^2 + \\lambda_2 w^2 = 1$ — эллипс с полуосями $1/\\sqrt{\\lambda_1}$ и $1/\\sqrt{\\lambda_2}$ вдоль собственных векторов.\n\nДля матрицы $2 \\times 2$ собственные значения можно не считать. Их произведение равно определителю $ad - b^2$, а сумма равна $a + d$. Если $ad - b^2 > 0$, значения одного знака, и знак показывает $a$: при $a > 0$ оба положительны. Поэтому критерий таков: $a > 0$ и $ad - b^2 > 0$. Поломка модели показала, почему одной диагонали мало: при $a = d = 1$ и $b = 1{,}5$ определитель равен $-1{,}25$, и вдоль направления $(1; -1)$ форма отрицательна. Для матриц $n \\times n$ работает похожий критерий: положительны должны быть определители всех левых верхних углов матрицы.',
      'The spectral theorem gives the sign at once. In the orthonormal basis of eigenvectors $q_1, q_2$ write $x = u\\, q_1 + w\\, q_2$. Then $Ax = \\lambda_1 u\\, q_1 + \\lambda_2 w\\, q_2$, and $x^T A x = \\lambda_1 u^2 + \\lambda_2 w^2$: the mixed term is gone. So the form is positive definite if and only if all the eigenvalues are positive. The model showed the rest: different signs give a saddle, and a zero value gives a trough, level along its direction. The level line $\\lambda_1 u^2 + \\lambda_2 w^2 = 1$ is an ellipse with semi-axes $1/\\sqrt{\\lambda_1}$ and $1/\\sqrt{\\lambda_2}$ along the eigenvectors.\n\nFor a $2 \\times 2$ matrix the eigenvalues need not be computed. Their product equals the determinant $ad - b^2$, and their sum equals $a + d$. If $ad - b^2 > 0$, the values have the same sign, and $a$ shows it: with $a > 0$ both are positive. Hence the criterion: $a > 0$ and $ad - b^2 > 0$. The break of the model showed why the diagonal alone is not enough: with $a = d = 1$ and $b = 1.5$ the determinant is $-1.25$, and along the direction $(1, -1)$ the form is negative. For $n \\times n$ matrices a similar criterion works: the determinants of all the top-left corners of the matrix must be positive.',
      'explain',
      bi('Признаки чаши', 'The signs of a bowl'),
    ),
    formula('pd-f', 'x^T A x = \\lambda_1 u^2 + \\lambda_2 w^2, \\qquad A \\succ 0 \\iff \\lambda_1, \\lambda_2 > 0 \\iff a > 0,\\ ad - b^2 > 0', bi('В собственном базисе форма — сумма квадратов с весами λᵢ; для матрицы 2 × 2 положительность проверяют по a и определителю', 'In the eigenbasis the form is a sum of squares with weights λᵢ; for a 2 × 2 matrix positivity is checked by a and the determinant')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём два примера.\n\nМатрица $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$: $a = 2 > 0$, определитель $4 - 1 = 3 > 0$, значит, форма $2x_1^2 + 2x_1 x_2 + 2x_2^2$ положительно определена.\n\nПроверка на векторе $(1; -1)$: $2 - 2 + 2 = 2 > 0$.\n\nМатрица $B = \\begin{pmatrix} 1 & 2 \\\\ 2 & 1 \\end{pmatrix}$: $a = 1 > 0$, но определитель $1 - 4 = -3 < 0$, значит, это седло.\n\nНа векторе $(1; -1)$ форма $x_1^2 + 4x_1 x_2 + x_2^2$ даёт $1 - 4 + 1 = -2 < 0$, а на векторе $(1; 1)$ даёт $6 > 0$.',
        'Let us work through two examples.\n\nThe matrix $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$: $a = 2 > 0$, the determinant is $4 - 1 = 3 > 0$, so the form $2x_1^2 + 2x_1 x_2 + 2x_2^2$ is positive definite.\n\nA check on the vector $(1, -1)$: $2 - 2 + 2 = 2 > 0$.\n\nThe matrix $B = \\begin{pmatrix} 1 & 2 \\\\ 2 & 1 \\end{pmatrix}$: $a = 1 > 0$, but the determinant is $1 - 4 = -3 < 0$, so this is a saddle.\n\nOn the vector $(1, -1)$ the form $x_1^2 + 4x_1 x_2 + x_2^2$ gives $1 - 4 + 1 = -2 < 0$, and on the vector $(1, 1)$ it gives $6 > 0$.',
      ),
    ),
    check('pd-check', [
      mcq(
        `${MOD}.q.pd-diag`,
        bi('У симметричной матрицы a = 3, d = 3, b = 4. Положительно ли она определена?', 'A symmetric matrix has a = 3, d = 3, b = 4. Is it positive definite?'),
        options(
          [bi('Нет: ad − b² = 9 − 16 < 0, и это седло', 'No: ad − b² = 9 − 16 < 0, and this is a saddle'), bi('Произведение собственных значений отрицательно, значит, одно из них отрицательно; на векторе (1; −1) форма равна 3 − 8 + 3 = −2.', 'The product of the eigenvalues is negative, so one of them is negative; on the vector (1, −1) the form equals 3 − 8 + 3 = −2.')],
          [bi('Да: оба диагональных элемента положительны', 'Yes: both diagonal entries are positive'), bi('Так рассуждала поломка модели; диагонали мало, нужен ещё определитель.', 'This is how the break of the model reasoned; the diagonal is not enough, the determinant is needed too.')],
          [bi('Да: все элементы матрицы положительны', 'Yes: all the entries of the matrix are positive'), bi('Положительные элементы ничего не гарантируют: важны собственные значения.', 'Positive entries guarantee nothing: the eigenvalues are what matters.')],
        ),
        { concepts: ['csmath.positive-definite'] },
      ),
    ]),
    text(
      'gram',
      'Теперь можно ответить на вопрос из начала урока. Матрица $A^T A$ нормальных уравнений положительно определена, если столбцы $A$ независимы: $x^T A^T A x = (Ax) \\cdot (Ax) = |Ax|^2$, а это больше нуля, когда $Ax \\ne 0$. Поэтому сумма квадратов остатков — чаша, и единственная точка, где она перестаёт убывать, — дно. Это доказательство вы соберёте ниже.',
      'Now the question from the start of the lesson can be answered. The matrix $A^T A$ of the normal equations is positive definite if the columns of $A$ are independent: $x^T A^T A x = (Ax) \\cdot (Ax) = |Ax|^2$, which is greater than zero when $Ax \\ne 0$. So the sum of squared residuals is a bowl, and the only point where it stops falling is the bottom. You will assemble this proof below.',
      'explain',
      bi('Почему наименьшие квадраты дают дно', 'Why least squares give a bottom'),
    ),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача одна для всех, остальные дают новые числа при каждой попытке.', 'Now compute on your own. The first task is the same for everyone, and the others give new numbers on every attempt.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.min-eig`, title: bi('Самое пологое направление', 'The flattest direction'), prompt: bi('Найдите наименьшее собственное значение матрицы $A = \\begin{pmatrix} 5 & 2 \\\\ 2 & 2 \\end{pmatrix}$.', 'Find the smallest eigenvalue of the matrix $A = \\begin{pmatrix} 5 & 2 \\\\ 2 & 2 \\end{pmatrix}$.'), spec: { type: 'number', value: '1', exact: true, mistakes: [{ id: 'diag', answer: '2', why: bi('Это наименьший диагональный элемент. Многочлен λ² − 7λ + 6 даёт корни 6 и 1.', 'This is the smallest diagonal entry. The polynomial λ² − 7λ + 6 has the roots 6 and 1.') }] } }),
    task({ id: `${MOD}.t.qform`, title: bi('Значение формы', 'The value of the form'), prompt: bi('Даны {A} и {x}. Найдите $x^T A x$.', 'Given {A} and {x}. Find $x^T A x$.'), gen: qformValue }),
    task({ id: `${MOD}.t.pd-bound`, title: bi('Граница чаши', 'The edge of the bowl'), prompt: bi('Матрица $\\begin{pmatrix} a & b \\\\ b & d \\end{pmatrix}$ имеет {a} и {d}. Найдите наибольшее целое $b$, при котором она положительно определена.', 'The matrix $\\begin{pmatrix} a & b \\\\ b & d \\end{pmatrix}$ has {a} and {d}. Find the largest integer $b$ for which it is positive definite.'), gen: pdBound }),
    text('proof-intro', 'Соберите доказательство того, что матрица BᵀB с независимыми столбцами B положительно определена. Следите, где нужна независимость столбцов.', 'Assemble the proof that the matrix BᵀB with independent columns of B is positive definite. Watch where the independence of the columns is needed.', 'explain'),
    proof('pd-gram-proof', PD_GRAM, bi('BᵀB положительно определена', 'BᵀB is positive definite'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-164b`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('При каком наибольшем целом $c$ матрица $\\begin{pmatrix} 2 & 1 & 0 \\\\ 1 & 2 & 1 \\\\ 0 & 1 & c \\end{pmatrix}$ не положительно определена? Воспользуйтесь определителями левых верхних углов.', 'For which largest integer $c$ is the matrix $\\begin{pmatrix} 2 & 1 & 0 \\\\ 1 & 2 & 1 \\\\ 0 & 1 & c \\end{pmatrix}$ not positive definite? Use the determinants of the top-left corners.'), spec: { type: 'number', value: '0', exact: true, mistakes: [{ id: 'one', answer: '1', why: bi('Определитель всей матрицы равен 3c − 2; при c = 1 он равен 1 > 0, и матрица положительно определена.', 'The determinant of the whole matrix is 3c − 2; at c = 1 it equals 1 > 0, and the matrix is positive definite.') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-164b-shape`,
          bi('Собственные значения симметричной матрицы равны 4 и 0. Какая у неё поверхность xᵀAx?', 'The eigenvalues of a symmetric matrix are 4 and 0. What is its surface xᵀAx?'),
          options(
            [bi('Жёлоб, ровный вдоль собственного направления значения 0', 'A trough, level along the eigen direction of the value 0'), bi('В собственном базисе форма равна 4u² + 0·w²: вдоль w высота не меняется.', 'In the eigenbasis the form is 4u² + 0·w²: along w the height does not change.')],
            [bi('Чаша, потому что 4 больше нуля', 'A bowl, because 4 is greater than zero'), bi('Для чаши нужны положительными оба значения, а здесь вдоль второго направления форма равна нулю.', 'A bowl needs both values positive, while here the form is zero along the second direction.')],
            [bi('Седло, потому что одно из значений не положительно', 'A saddle, because one of the values is not positive'), bi('Для седла нужны значения разных знаков, а 0 ни положителен, ни отрицателен.', 'A saddle needs values of different signs, and 0 is neither positive nor negative.')],
          ),
          { concepts: ['csmath.quadratic-form', 'csmath.positive-definite'] },
        ),
        math(`${MOD}.q.exit-164b-val`, bi('Найдите $x^T A x$ для $A = \\begin{pmatrix} 3 & -1 \\\\ -1 & 2 \\end{pmatrix}$ и $x = (2, 1)$.', 'Find $x^T A x$ for $A = \\begin{pmatrix} 3 & -1 \\\\ -1 & 2 \\end{pmatrix}$ and $x = (2, 1)$.'), { type: 'number', value: '10', exact: true, mistakes: [{ id: 'one-b', answer: '12', why: bi('Смешанный член равен 2b·x₁x₂ = 2·(−1)·2·1 = −4, а не −2.', 'The mixed term is 2b·x₁x₂ = 2·(−1)·2·1 = −4, not −2.') }] }, { concepts: ['csmath.quadratic-form'] }),
        mcq(
          `${MOD}.q.exit-164b-axes`,
          bi('Линии уровня положительно определённой формы — эллипсы. Какая ось эллипса короче?', 'The level lines of a positive definite form are ellipses. Which axis of an ellipse is shorter?'),
          options(
            [bi('Вдоль собственного вектора с бо́льшим значением', 'The one along the eigenvector with the larger value'), bi('Полуось равна 1/√λ: где форма растёт быстрее, там до уровня 1 ближе.', 'The semi-axis is 1/√λ: where the form grows faster, the level 1 is closer.')],
            [bi('Вдоль собственного вектора с меньшим значением', 'The one along the eigenvector with the smaller value'), bi('Вдоль малого λ форма растёт медленно, и до уровня 1 приходится идти дальше.', 'Along a small λ the form grows slowly, and the level 1 is farther away.')],
            [bi('Вдоль оси x, если элемент a больше d', 'The one along the x axis, if the entry a is greater than d'), bi('При b ≠ 0 оси эллипса не совпадают с осями координат.', 'With b ≠ 0 the axes of the ellipse do not coincide with the coordinate axes.')],
          ),
          { concepts: ['csmath.positive-definite'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
