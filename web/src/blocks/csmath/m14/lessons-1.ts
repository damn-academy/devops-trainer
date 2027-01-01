// Lessons 14.1–14.3 of module 14 «Матрицы как преобразования» (plan §5,
// module 14): a matrix as a map of the plane with the model «решётка,
// которую тянут за базис», the product of matrices as composition with the
// same model in the mode «сначала B, потом A», and systems of equations with
// Gaussian elimination and the model «исключение». The working problems of
// the module, the picture editor and the load of three servers, open lessons
// 14.1 and 14.3 and come back in the final lesson.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, history, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from '../m13/kit';
import { M14 } from './kit';
import { colImage, compose2, luMult, matMul2, matMul23, matVec3, noSolParam, solve3 } from './problems/matrices';
import { ASSOC, MATVEC_SUM, ROWOP } from './proofs';

const MOD = 'csmath.m14';

// ── 14.1 A matrix is a map ───────────────────────────────────────────────

export const L141: Lesson = {
  id: 'csmath.matrix-transform',
  block: 'csmath',
  title: bi('Матрица — это преобразование', 'A matrix is a map'),
  summary: bi(
    'Вы узнаёте, как графический редактор поворачивает и растягивает картинку одной таблицей из четырёх чисел, тянете сетку плоскости за базисные векторы и видите, что столбцы матрицы — это то, куда переходят î и ĵ, а умножение матрицы на вектор — комбинация этих столбцов.',
    'You learn how a picture editor turns and stretches a picture with one table of four numbers, pull the grid of the plane by its basis vectors, and see that the columns of a matrix are where î and ĵ go, while the product of a matrix and a vector is a combination of these columns.',
  ),
  introduces: ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-vector'],
  uses: ['csmath.vector', 'csmath.vector-ops', 'csmath.linear-combination', 'csmath.basis', 'csmath.function'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M13.essence, M14.strang),
  sections: [
    text(
      'hook',
      'Графический редактор умеет поворачивать картинку, растягивать её и отражать как в зеркале. В картинке миллионы точек, и для каждой нужно вычислить, куда она переедет. Писать отдельную программу для каждого действия неудобно, и редакторы поступают иначе: любое такое действие задают таблицей из четырёх чисел, а новое положение точки считают по одной и той же формуле. Поворот, растяжение и отражение отличаются только числами в таблице.',
      'A picture editor can turn a picture, stretch it and mirror it. A picture has millions of points, and for each one the editor must compute where it moves. Writing a separate program for each action is inconvenient, so editors do something else: every such action is given by a table of four numbers, and the new position of a point is computed by one and the same formula. A turn, a stretch and a mirror image differ only in the numbers of the table.',
      'hook',
    ),
    model(
      'grid',
      'csmath.m14.grid',
      bi(
        'Тяните мышью концы векторов î и ĵ: каждый встаёт только в узлы сетки. Серая сетка и серый флажок показывают плоскость до преобразования, а бирюзовая сетка и бирюзовый флажок — после него. Серая точка x — исходная точка, красная точка Ax — то место, куда она переехала; пока матрица единичная, они совпадают. Матрица из координат концов подписана в левом верхнем углу: её первый столбец — конец î, второй — конец ĵ. Ручки «Куда переходит î: x», «Куда переходит î: y», «Куда переходит ĵ: x» и «Куда переходит ĵ: y» делают то же с клавиатуры. Флажок в группе «Сломать линейность» добавляет после преобразования сдвиг, и видно, что сдвиг уводит начало координат.',
        'Drag the tips of the vectors î and ĵ with the mouse: each snaps to grid nodes only. The grey grid and the grey flag show the plane before the map, and the teal grid and the teal flag after it. The grey point x is the original point, and the red point Ax is where it went; while the matrix is the identity, they coincide. The matrix made of the coordinates of the tips is written in the top left corner: its first column is the tip of î, the second the tip of ĵ. The knobs “Where î goes: x”, “Where î goes: y”, “Where ĵ goes: x” and “Where ĵ goes: y” do the same from the keyboard. The checkbox in the group “Break linearity” adds a shift after the map, and you can see that the shift moves the origin.',
      ),
      bi('Сетка всегда оставалась сеткой: прямые линии переходили в прямые, параллельные в параллельные, а шаги вдоль линий оставались равными. Поэтому точка x всегда попадала в 1·î + 2·ĵ по новой сетке.', 'The grid always stayed a grid: straight lines went to straight lines, parallel ones to parallel ones, and the steps along the lines stayed equal. That is why the point x always landed at 1·î + 2·ĵ of the new grid.'),
    ),
    text(
      'hook-more',
      'У этой задачи есть продолжение. Пользователь сначала поворачивает картинку, а потом растягивает её, и редактор хочет применить к точкам одну таблицу вместо двух. Откуда её взять, и важно ли, в каком порядке шли действия? На первый вопрос ответит следующий урок, а этот урок объясняет, почему четырёх чисел вообще хватает, чтобы описать действие над всей плоскостью.',
      'The task goes on. A user first turns the picture and then stretches it, and the editor wants to apply one table to the points instead of two. Where does it come from, and does the order of the actions matter? The next lesson answers the first question, and this lesson explains why four numbers are enough to describe an action on the whole plane at all.',
    ),
    text(
      'look-intro',
      'Выше — плоскость с сеткой, флажком и двумя базисными векторами: î ведёт в точку (1; 0), ĵ — в точку (0; 1). Концы î и ĵ можно тянуть мышью, и вся сетка будет следовать за ними. Растяните сетку, отведя конец î в (2; 0), и посмотрите, куда переехала отмеченная точка x = (1; 2). Когда вы потянете базисный вектор второй раз, модель спросит, куда переедет точка: ответьте, глядя на то, как устроена сетка.\n\nПосле ответа сделайте ещё две вещи. Наклоните её, поставив ĵ в (1; 1). Затем попробуйте выполнить задачи под рисунком: повернуть флажок на прямой угол и отразить его.',
      'Above is a plane with a grid, a flag and two basis vectors: î leads to the point (1, 0), ĵ to the point (0, 1). You can drag the tips of î and ĵ with the mouse, and the whole grid will follow them. Stretch the grid by moving the tip of î to (2, 0), and see where the marked point x = (1, 2) went. When you drag a basis vector the second time, the model will ask where the point will go: answer by looking at how the grid is built.\n\nAfter the answer do two more things. Tilt it by putting ĵ at (1, 1). Then try the tasks under the drawing: turn the flag through a right angle and mirror it.',
      'look',
    ),
    text(
      'matrix',
      'Всё, что делала модель, определялось двумя точками: куда переходит $\\hat\\imath = (1; 0)$ и куда переходит $\\hat\\jmath = (0; 1)$. Любой вектор плоскости — комбинация базисных: $x = x_1 \\hat\\imath + x_2 \\hat\\jmath$. Если преобразование сохраняет сетку, оно сохраняет и эту запись, поэтому $x$ переходит в $x_1 \\cdot (\\text{образ } \\hat\\imath) + x_2 \\cdot (\\text{образ } \\hat\\jmath)$. Так четыре числа, две координаты образа $\\hat\\imath$ и две координаты образа $\\hat\\jmath$, описывают действие на всей плоскости.\n\nЭти четыре числа записывают таблицей, у которой первый столбец — образ $\\hat\\imath$, а второй — образ $\\hat\\jmath$. Такую прямоугольную таблицу чисел называют [[csmath.matrix|матрицей]]. Матрица $2 \\times 2$ описывает преобразование плоскости, матрица $3 \\times 3$ — преобразование пространства, а матрица из $m$ строк и $n$ столбцов переводит векторы из $n$ чисел в векторы из $m$ чисел.\n\nПреобразования, которые сохраняют сетку, называют [[csmath.linear-map|линейными отображениями]]. Точное определение звучит алгебраически: отображение $f$ линейно, если $f(u + v) = f(u) + f(v)$ и $f(ku) = k f(u)$ для любых векторов $u$, $v$ и числа $k$. Из второго условия при $k = 0$ следует, что ноль переходит в ноль. Сломанная модель добавляла после преобразования сдвиг, и начало координат уезжало: сдвиг не линеен, хотя тоже переводит прямые в прямые.',
      'Everything the model did was fixed by two points: where $\\hat\\imath = (1, 0)$ goes and where $\\hat\\jmath = (0, 1)$ goes. Every vector of the plane is a combination of the basis vectors: $x = x_1 \\hat\\imath + x_2 \\hat\\jmath$. If a map keeps the grid, it keeps this description too, so $x$ goes to $x_1 \\cdot (\\text{image of } \\hat\\imath) + x_2 \\cdot (\\text{image of } \\hat\\jmath)$. This way four numbers, two coordinates of the image of $\\hat\\imath$ and two of the image of $\\hat\\jmath$, describe the action on the whole plane.\n\nThese four numbers are written as a table whose first column is the image of $\\hat\\imath$ and whose second column is the image of $\\hat\\jmath$. Such a rectangular table of numbers is called a [[csmath.matrix|matrix]]. A $2 \\times 2$ matrix describes a map of the plane, a $3 \\times 3$ matrix a map of space, and a matrix with $m$ rows and $n$ columns takes vectors of $n$ numbers to vectors of $m$ numbers.\n\nMaps that keep the grid are called [[csmath.linear-map|linear maps]]. The exact definition is algebraic: a map $f$ is linear if $f(u + v) = f(u) + f(v)$ and $f(ku) = k f(u)$ for any vectors $u$, $v$ and any number $k$. The second condition with $k = 0$ shows that zero goes to zero. The broken model added a shift after the map, and the origin moved away: a shift is not linear, although it also takes lines to lines.',
      'explain',
      bi('Четыре числа на всю плоскость', 'Four numbers for the whole plane'),
    ),
    text(
      'matvec',
      'Действие матрицы $A$ на вектор $x$ записывают как произведение $Ax$, и правило уже получено: [[csmath.matrix-vector|умножение матрицы на вектор]] — это комбинация столбцов матрицы с коэффициентами, равными координатам вектора. Для матрицы со столбцами $(a; c)$ и $(b; d)$ получается $Ax = x_1 (a; c) + x_2 (b; d) = (a x_1 + b x_2;\\ c x_1 + d x_2)$.\n\nТо же число можно прочитать по строкам: первая координата $Ax$ — это скалярное произведение первой строки $(a, b)$ на $x$, вторая — второй строки $(c, d)$ на $x$. Считать по строкам удобнее рукой, а думать по столбцам полезнее: столбцы говорят, куда матрица отправляет базис, и из этого видна вся картина.',
      'The action of a matrix $A$ on a vector $x$ is written as a product $Ax$, and the rule is already found: the [[csmath.matrix-vector|matrix–vector product]] is the combination of the columns of the matrix with coefficients equal to the coordinates of the vector. For a matrix with columns $(a, c)$ and $(b, d)$ this gives $Ax = x_1 (a, c) + x_2 (b, d) = (a x_1 + b x_2,\\ c x_1 + d x_2)$.\n\nThe same numbers can be read by rows: the first coordinate of $Ax$ is the dot product of the first row $(a, b)$ with $x$, the second that of the second row $(c, d)$ with $x$. Computing by rows is handier by hand, while thinking by columns is more useful: the columns say where the matrix sends the basis, and from that the whole picture is visible.',
      'explain',
      bi('Матрица на вектор', 'A matrix times a vector'),
    ),
    formula('matvec-f', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} \\begin{pmatrix} x_1 \\\\ x_2 \\end{pmatrix} = x_1 \\begin{pmatrix} a \\\\ c \\end{pmatrix} + x_2 \\begin{pmatrix} b \\\\ d \\end{pmatrix} = \\begin{pmatrix} a x_1 + b x_2 \\\\ c x_1 + d x_2 \\end{pmatrix}', bi('Столбцы — образы базисных векторов, а Ax — их комбинация с координатами x', 'The columns are the images of the basis vectors, and Ax is their combination with the coordinates of x')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример целиком.\n\nНайдём матрицу поворота на 90° против часовой стрелки и то, куда она переводит точку $(3; 1)$.\n\nПри таком повороте $\\hat\\imath = (1; 0)$ переходит в $(0; 1)$, а $\\hat\\jmath = (0; 1)$ — в $(-1; 0)$.\n\nЭто и есть столбцы: $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$.\n\nТеперь $R(3; 1) = 3 \\cdot (0; 1) + 1 \\cdot (-1; 0) = (-1; 3)$.\n\nПроверка по картинке: точка $(3; 1)$ лежит справа и чуть выше оси $x$, после поворота она должна оказаться сверху и чуть левее оси $y$, и $(-1; 3)$ там и находится.',
        'Let us work through an example in full.\n\nFind the matrix of the turn by 90° anticlockwise and where it sends the point $(3, 1)$.\n\nUnder this turn $\\hat\\imath = (1, 0)$ goes to $(0, 1)$, and $\\hat\\jmath = (0, 1)$ goes to $(-1, 0)$.\n\nThese are the columns: $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$.\n\nNow $R(3, 1) = 3 \\cdot (0, 1) + 1 \\cdot (-1, 0) = (-1, 3)$.\n\nA check on the picture: the point $(3, 1)$ lies to the right and slightly above the $x$ axis, after the turn it must be at the top and slightly left of the $y$ axis, and $(-1, 3)$ is there.',
      ),
    ),
    check('worked-why', [
      mcq(
        `${MOD}.q.not-linear`,
        bi('Какое из действий над плоскостью нельзя записать матрицей 2 × 2?', 'Which action on the plane cannot be written as a 2 × 2 matrix?'),
        options(
          [bi('Сдвиг всех точек на вектор (1; 0)', 'Shifting all points by the vector (1, 0)'), bi('Матрица переводит ноль в ноль: A·0 = 0, а сдвиг уводит начало координат в (1; 0).', 'A matrix sends zero to zero: A·0 = 0, while the shift moves the origin to (1, 0).')],
          [bi('Поворот на 30° вокруг начала координат', 'A turn by 30° about the origin'), bi('Поворот вокруг начала сохраняет сетку; его столбцы — повёрнутые î и ĵ.', 'A turn about the origin keeps the grid; its columns are the turned î and ĵ.')],
          [bi('Сжатие всей плоскости в точку начала координат', 'Squashing the whole plane into the origin'), bi('Это нулевая матрица: оба столбца равны нулю.', 'This is the zero matrix: both columns are zero.')],
        ),
        { concepts: ['csmath.linear-map'] },
      ),
    ]),
    text('practice-intro', 'Теперь посчитайте сами. Первая задача просит матрицу поворота, вторая — растяжения с отражением, третья даёт образы базиса и спрашивает, куда попадёт точка, а четвёртая умножает матрицу $3 \\times 3$ на вектор с новыми числами при каждой попытке.', 'Now compute on your own. The first task asks for the matrix of a turn, the second for a stretch with a mirror image, the third gives the images of the basis and asks where a point lands, and the fourth multiplies a $3 \\times 3$ matrix by a vector with new numbers on every attempt.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.rot-cw`, prompt: bi('Найдите матрицу поворота плоскости на 90° по часовой стрелке. Запишите её по строкам, например $(1, 2), (3, 4)$ для матрицы с первой строкой 1, 2 и второй строкой 3, 4.', 'Find the matrix of the turn of the plane by 90° clockwise. Write it by rows, for example $(1, 2), (3, 4)$ for the matrix with first row 1, 2 and second row 3, 4.'), spec: { type: 'matrix', value: [['0', '1'], ['-1', '0']], mistakes: [{ id: 'ccw', answer: '(0, -1), (1, 0)', why: bi('Это поворот против часовой стрелки. По часовой î = (1; 0) уходит вниз, в (0; −1).', 'This is the anticlockwise turn. Clockwise, î = (1, 0) goes down, to (0, −1).') }] } }),
    task({ id: `${MOD}.t.stretch`, prompt: bi('Редактор растягивает картинку втрое по горизонтали и отражает её сверху вниз (ось $y$ меняет направление). Найдите матрицу этого действия и запишите её по строкам.', 'The editor stretches the picture three times horizontally and flips it upside down (the $y$ axis changes direction). Find the matrix of this action and write it by rows.'), spec: { type: 'matrix', value: [['3', '0'], ['0', '-1']], mistakes: [{ id: 'noflip', answer: '(3, 0), (0, 1)', why: bi('Отражение сверху вниз переводит ĵ = (0; 1) в (0; −1).', 'Flipping upside down sends ĵ = (0, 1) to (0, −1).') }] } }),
    task({ id: `${MOD}.t.col-image`, title: bi('Куда попадёт точка', 'Where the point lands'), prompt: bi('Линейное отображение переводит $\\hat\\imath$ в {u}, а $\\hat\\jmath$ в {w}. Куда оно переводит точку {x}?', 'A linear map sends $\\hat\\imath$ to {u} and $\\hat\\jmath$ to {w}. Where does it send the point {x}?'), gen: colImage }),
    task({ id: `${MOD}.t.mat-vec`, title: bi('Матрица на вектор', 'A matrix times a vector'), prompt: bi('Даны {A} и {v}. Найдите $Av$.', 'Given {A} and {v}. Find $Av$.'), gen: matVec3 }),
    text(
      'proof-intro',
      'Модель показала, что матрица сохраняет сетку, а определение линейности требует, чтобы сумма переходила в сумму. Соберите доказательство того, что умножение на матрицу это требование выполняет. Оно опирается только на правило «комбинация столбцов» и на законы действий с векторами из прошлого модуля.',
      'The model showed that a matrix keeps the grid, and the definition of linearity requires a sum to go to a sum. Assemble the proof that multiplication by a matrix meets this requirement. It rests only on the rule “a combination of the columns” and on the laws of vector operations from the previous module.',
      'explain',
    ),
    proof('matvec-proof', MATVEC_SUM, bi('A(u + v) = Au + Av', 'A(u + v) = Au + Av'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    ...only(
      ['experienced'],
      task({ id: `${MOD}.t.challenge-141`, title: bi('Задача-вызов', 'Challenge'), prompt: bi('Найдите матрицу отражения плоскости относительно прямой $y = x$ и запишите её по строкам.', 'Find the matrix of the mirror image of the plane in the line $y = x$ and write it by rows.'), spec: { type: 'matrix', value: [['0', '1'], ['1', '0']], mistakes: [{ id: 'neg', answer: '(0, -1), (-1, 0)', why: bi('Это отражение относительно прямой y = −x. Относительно y = x точка (1; 0) переходит в (0; 1).', 'This is the mirror image in the line y = −x. In y = x the point (1, 0) goes to (0, 1).') }] } }),
    ),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-141-cols`,
          bi('Что записано в первом столбце матрицы преобразования плоскости?', 'What is written in the first column of the matrix of a map of the plane?'),
          options(
            [bi('Координаты точки, в которую переходит î = (1; 0)', 'The coordinates of the point î = (1, 0) goes to'), bi('Столбцы матрицы — образы базисных векторов, первый столбец — образ î.', 'The columns of the matrix are the images of the basis vectors, the first column is the image of î.')],
            [bi('Координаты точки, в которую переходит (1; 1)', 'The coordinates of the point (1, 1) goes to'), bi('Образ (1; 1) — сумма двух столбцов, а не первый столбец.', 'The image of (1, 1) is the sum of the two columns, not the first column.')],
            [bi('Числа, на которые растягиваются оси x и y', 'The numbers by which the axes x and y are stretched'), bi('Так бывает только у растяжения вдоль осей; в общем случае столбец — целый вектор образа î.', 'This happens only for a stretch along the axes; in general a column is the whole image vector of î.')],
          ),
          { concepts: ['csmath.matrix'] },
        ),
        math(`${MOD}.q.exit-141-mv`, bi('Найдите $Ax$ для $A = \\begin{pmatrix} 2 & -1 \\\\ 0 & 3 \\end{pmatrix}$ и $x = (4, 1)$.', 'Find $Ax$ for $A = \\begin{pmatrix} 2 & -1 \\\\ 0 & 3 \\end{pmatrix}$ and $x = (4, 1)$.'), { type: 'vector', value: ['7', '3'], mistakes: [{ id: 'cols', answer: '(8, -1)', why: bi('Это 4·(2; −1) + 1·(0; 3) по строкам. Комбинируют столбцы: 4·(2; 0) + 1·(−1; 3) = (7; 3).', 'This combines the rows. Combine the columns: 4·(2, 0) + 1·(−1, 3) = (7, 3).') }] }, { concepts: ['csmath.matrix-vector'] }),
        mcq(
          `${MOD}.q.exit-141-editor`,
          bi('Почему редактору достаточно четырёх чисел, чтобы повернуть картинку из миллиона точек?', 'Why are four numbers enough for the editor to turn a picture of a million points?'),
          options(
            [bi('Поворот линеен, и образ любой точки собирается из образов î и ĵ', 'A turn is linear, and the image of any point is assembled from the images of î and ĵ'), bi('Точка x₁î + x₂ĵ переходит в x₁·(образ î) + x₂·(образ ĵ), а образы î и ĵ — это четыре числа.', 'The point x₁î + x₂ĵ goes to x₁·(image of î) + x₂·(image of ĵ), and the images of î and ĵ are four numbers.')],
            [bi('Редактор поворачивает только четыре угла картинки', 'The editor turns only the four corners of the picture'), bi('Поворачивается каждая точка, но формула для всех одна.', 'Every point is turned, but the formula is the same for all.')],
            [bi('Четыре числа — это синус и косинус угла, записанные дважды', 'The four numbers are the sine and cosine of the angle written twice'), bi('У поворота так и есть, но то же работает для растяжений и отражений, где синусов нет: дело в линейности.', 'For a turn this is so, but the same works for stretches and mirror images without any sines: the point is linearity.')],
          ),
          { concepts: ['csmath.linear-map'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 14.2 The product of matrices is composition ──────────────────────────

export const L142: Lesson = {
  id: 'csmath.matrix-multiply',
  block: 'csmath',
  title: bi('Умножение матриц — композиция', 'Matrix multiplication is composition'),
  summary: bi(
    'Вы применяете два преобразования подряд на модели, выводите из этого правило «строка на столбец», убеждаетесь, что порядок важен, и находите одну матрицу для действия «повернуть, потом растянуть» из рабочей задачи модуля.',
    'You apply two maps in a row on the model, derive the row-by-column rule from it, see that the order matters, and find one matrix for the action “turn, then stretch” from the working problem of the module.',
  ),
  introduces: ['csmath.matrix-multiplication', 'csmath.composition-maps'],
  uses: ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-vector', 'csmath.composition'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M13.essence, M14.strang, M14.matrices),
  sections: [
    text(
      'hook',
      'Вернёмся к редактору. Пользователь повернул картинку на 90° и затем растянул её вдвое по горизонтали. Редактор может пройти по всем точкам дважды, сначала поворачивая, потом растягивая, но выгоднее один раз вычислить матрицу общего действия и применить к каждой точке её. В этом уроке вы найдёте эту матрицу и заодно выясните, что будет, если пользователь сделает те же два действия в обратном порядке.',
      'Back to the editor. A user turned the picture by 90° and then stretched it twice horizontally. The editor could go over all points twice, first turning and then stretching, but it pays to compute the matrix of the total action once and apply that to every point. In this lesson you will find this matrix and also find out what happens if the user does the same two actions in reverse order.',
      'hook',
    ),
    model(
      'grid-ab',
      'csmath.m14.grid',
      bi(
        'Тяните концы î и ĵ: они задают второе преобразование A. Первое преобразование B выбирается ручкой «Преобразование B». Серый флажок B — картинка после первого шага, бирюзовая сетка показывает второй шаг A, а бирюзовый флажок AB — картинку после обоих шагов. Матрицы A, B и AB подписаны в левом верхнем углу. В режиме «сравнить AB и BA» красный флажок показывает обратный порядок: сначала A, потом B.',
        'Drag the tips of î and ĵ: they set the second map A. The first map B is chosen with the knob “The map B”. The grey flag B is the picture after the first step, the teal grid shows the second step A, and the teal flag AB is the picture after both steps. The matrices A, B and AB are written in the top left corner. In the mode “compare AB and BA” the red flag shows the reverse order: first A, then B.',
      ),
      bi('Общее действие двух преобразований снова сохраняло сетку, значит, у него тоже есть матрица. Её столбцы — то, куда два шага подряд переводят î и ĵ.', 'The total action of two maps kept the grid again, so it has a matrix too. Its columns are where the two steps in a row send î and ĵ.'),
      { params: { mode: 'ab', ax: 2, ay: 0, bx: 0, by: 1 } },
    ),
    text(
      'look-intro',
      'Модель та же, что в прошлом уроке, но теперь она применяет два преобразования подряд: сначала $B$, выбранное ручкой «Преобразование B», потом $A$, которое вы задаёте концами $\\hat\\imath$ и $\\hat\\jmath$. Серый флажок с подписью B показывает картинку после первого шага, а бирюзовый с подписью AB — после обоих. Поставьте $\\hat\\imath$ в (2; 0), чтобы $A$ растягивало вдвое по горизонтали, и посмотрите, куда попадает флажок после поворота и растяжения.\n\nЗатем переключите режим на «сравнить AB и BA». Модель спросит, совпадут ли два порядка; ответьте и посмотрите на два флажка.',
      'The model is the same as in the previous lesson, but now it applies two maps in a row: first $B$, chosen with the knob “The map B”, then $A$, which you set with the tips of $\\hat\\imath$ and $\\hat\\jmath$. The grey flag labelled B shows the picture after the first step, and the teal one labelled AB after both. Put $\\hat\\imath$ at (2, 0) so that $A$ stretches twice horizontally, and see where the flag lands after the turn and the stretch.\n\nThen switch the mode to “compare AB and BA”. The model will ask whether the two orders agree; answer and look at the two flags.',
      'look',
    ),
    text(
      'product',
      'Пусть сначала действует $B$, а потом $A$. Вектор $x$ переходит в $Bx$, а затем в $A(Bx)$. Такое последовательное применение называют [[csmath.composition-maps|композицией отображений]]: это та же композиция функций $g \\circ f$ из модуля о функциях, только функции здесь линейные. Композиция линейных отображений снова линейна, и её матрицу записывают как произведение $AB$, так что $(AB)x = A(Bx)$ для любого $x$. Обратите внимание на порядок: матрица, которая действует первой, стоит справа, ближе к вектору.\n\nСтолбцы $AB$ найти легко. Первый столбец — образ $\\hat\\imath$: сначала $B$ переводит $\\hat\\imath$ в свой первый столбец $b_1$, затем $A$ переводит $b_1$ в $Ab_1$. Значит, $AB$ состоит из столбцов $Ab_1$ и $Ab_2$: матрица $A$, умноженная на каждый столбец $B$ по отдельности. Это и есть [[csmath.matrix-multiplication|умножение матриц]].\n\nЕсли расписать $Ab_1$ по строкам, как в прошлом уроке, получится знакомое правило: элемент $AB$ в строке $i$ и столбце $j$ равен скалярному произведению $i$-й строки $A$ на $j$-й столбец $B$. Правило «строка на столбец» — не определение, а следствие того, что произведение означает «сначала одно, потом другое». Из него видно и требование к размерам: умножать $A$ на $B$ можно, только когда в строке $A$ столько чисел, сколько в столбце $B$, то есть число столбцов $A$ равно числу строк $B$.',
      'Let $B$ act first and then $A$. The vector $x$ goes to $Bx$ and then to $A(Bx)$. Such an application one after the other is called a [[csmath.composition-maps|composition of maps]]: it is the same composition of functions $g \\circ f$ from the module on functions, except that the functions here are linear. A composition of linear maps is linear again, and its matrix is written as the product $AB$, so that $(AB)x = A(Bx)$ for every $x$. Note the order: the matrix that acts first stands on the right, next to the vector.\n\nThe columns of $AB$ are easy to find. The first column is the image of $\\hat\\imath$: first $B$ sends $\\hat\\imath$ to its first column $b_1$, then $A$ sends $b_1$ to $Ab_1$. So $AB$ consists of the columns $Ab_1$ and $Ab_2$: the matrix $A$ times each column of $B$ separately. This is [[csmath.matrix-multiplication|matrix multiplication]].\n\nIf $Ab_1$ is written out by rows, as in the previous lesson, the familiar rule appears: the entry of $AB$ in row $i$ and column $j$ is the dot product of row $i$ of $A$ with column $j$ of $B$. The row-by-column rule is not a definition but a consequence of the product meaning “first one, then the other”. It also shows the requirement on the sizes: $A$ can be multiplied by $B$ only when a row of $A$ has as many numbers as a column of $B$, that is, when the number of columns of $A$ equals the number of rows of $B$.',
      'explain',
      bi('Произведение как «сначала B, потом A»', 'The product as “first B, then A”'),
    ),
    formula('product-f', '(AB)_{ij} = a_{i1} b_{1j} + a_{i2} b_{2j} + \\dots + a_{in} b_{nj}, \\qquad (AB)x = A(Bx)', bi('Строка A на столбец B; матрица, которая действует первой, стоит справа', 'A row of A times a column of B; the matrix acting first stands on the right')),
    text(
      'order',
      'Модель в режиме сравнения показала, что порядок важен. Возьмём поворот $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$ и растяжение $S = \\begin{pmatrix} 2 & 0 \\\\ 0 & 1 \\end{pmatrix}$. «Сначала повернуть, потом растянуть» — это $SR = \\begin{pmatrix} 0 & -2 \\\\ 1 & 0 \\end{pmatrix}$, а «сначала растянуть, потом повернуть» — это $RS = \\begin{pmatrix} 0 & -1 \\\\ 2 & 0 \\end{pmatrix}$. В первом случае растягивается уже повёрнутый флажок, и растяжение приходится на его древко, а во втором растягивается полотнище, и только потом флажок поворачивается. Поэтому в общем случае $AB \\ne BA$: умножение матриц не перестановочно.\n\nЗато скобки расставлять можно как угодно: $(AB)C = A(BC)$, потому что обе стороны означают «сначала $C$, потом $B$, потом $A$». Это свойство называют сочетательным законом, и его доказательство ниже собирается из одного наблюдения о композиции.',
      'The model in the compare mode showed that the order matters. Take the turn $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$ and the stretch $S = \\begin{pmatrix} 2 & 0 \\\\ 0 & 1 \\end{pmatrix}$. “First turn, then stretch” is $SR = \\begin{pmatrix} 0 & -2 \\\\ 1 & 0 \\end{pmatrix}$, and “first stretch, then turn” is $RS = \\begin{pmatrix} 0 & -1 \\\\ 2 & 0 \\end{pmatrix}$. In the first case the stretch acts on the already turned flag and falls on its pole, while in the second the cloth is stretched and only then the flag is turned. So in general $AB \\ne BA$: matrix multiplication does not commute.\n\nOn the other hand, brackets can be placed freely: $(AB)C = A(BC)$, because both sides mean “first $C$, then $B$, then $A$”. This property is called associativity, and its proof below is assembled from one observation about composition.',
      'explain',
      bi('Порядок важен, скобки — нет', 'The order matters, the brackets do not'),
    ),
    ...history(
      'story',
      bi('Как таблицы чисел стали действиями', 'How tables of numbers became actions'),
      bi(
        'Таблицы коэффициентов появились задолго до слова «матрица»: китайский трактат «Девять глав о математическом искусстве», составленный между 200 и 100 годами до нашей эры, решал системы уравнений, раскладывая коэффициенты на счётной доске. Гаусс в 1801 году описал умножение таких таблиц как композицию, слово «матрица» ввёл Сильвестр в 1850 году, а Кэли в 1858 году построил алгебру матриц со сложением и умножением.',
        'Tables of coefficients appeared long before the word “matrix”: the Chinese treatise Nine Chapters on the Mathematical Art, compiled between 200 and 100 BC, solved systems of equations by laying out the coefficients on a counting board. Gauss described the multiplication of such tables as composition in 1801, Sylvester introduced the word “matrix” in 1850, and Cayley built an algebra of matrices with addition and multiplication in 1858.',
      ),
      bi(
        'Таблицы коэффициентов появились задолго до слова «матрица». Китайский трактат «Девять глав о математическом искусстве», составленный между 200 и 100 годами до нашей эры, решал систему из трёх уравнений с тремя неизвестными, раскладывая коэффициенты таблицей на счётной доске и вычитая столбцы друг из друга. Это тот же способ, который вы увидите в следующем уроке.\n\nМысль о том, что такую таблицу можно умножать, пришла из теории чисел. Гаусс в «Арифметических исследованиях» 1801 года описал умножение таблиц коэффициентов как композицию двух замен переменных, хотя самостоятельной алгебры матриц у него ещё не было. Эйзенштейн в 1844 году стал обозначать такие замены одной буквой и обращаться с ними почти как с числами, с единственной оговоркой: порядок множителей менять нельзя. Это та самая некоммутативность, которую показала модель.\n\nСлово «матрица» ввёл Сильвестр в 1850 году. Он понимал под ним продолговатую таблицу чисел, из которой можно вырезать меньшие квадратные таблицы. Кэли в 1858 году опубликовал «Мемуар о теории матриц», где определил сложение и умножение матриц и умножение матрицы на число. С этого момента матрица стала самостоятельным объектом, а не способом записать систему.',
        'Tables of coefficients appeared long before the word “matrix”. The Chinese treatise Nine Chapters on the Mathematical Art, compiled between 200 and 100 BC, solved a system of three equations in three unknowns by laying out the coefficients as a table on a counting board and subtracting columns from each other. This is the same method you will see in the next lesson.\n\nThe idea that such a table can be multiplied came from number theory. Gauss, in his Disquisitiones Arithmeticae of 1801, described the multiplication of tables of coefficients as the composition of two changes of variables, although he did not yet have an independent algebra of matrices. Eisenstein in 1844 began to denote such changes by a single letter and to handle them almost like numbers, with one proviso: the order of the factors may not be altered. This is the very non-commutativity the model showed.\n\nThe word “matrix” was introduced by Sylvester in 1850. He meant by it an oblong arrangement of terms from which smaller square tables can be cut out. Cayley published his Memoir on the Theory of Matrices in 1858, defining the addition and multiplication of matrices and the multiplication of a matrix by a number. From that moment the matrix became an object in its own right rather than a way of writing down a system.',
      ),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём произведение по правилу «строка на столбец».\n\nПусть $A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 0 \\end{pmatrix}$ и $B = \\begin{pmatrix} 4 & -1 \\\\ 1 & 2 \\end{pmatrix}$.\n\nЭлемент в первой строке и первом столбце: первая строка $A$ на первый столбец $B$, $1 \\cdot 4 + 2 \\cdot 1 = 6$.\n\nВ первой строке и втором столбце: $1 \\cdot (-1) + 2 \\cdot 2 = 3$.\n\nВо второй строке: $3 \\cdot 4 + 0 \\cdot 1 = 12$ и $3 \\cdot (-1) + 0 \\cdot 2 = -3$.\n\nИтого $AB = \\begin{pmatrix} 6 & 3 \\\\ 12 & -3 \\end{pmatrix}$.\n\nПроверка по столбцам: первый столбец $AB$ должен быть $A \\cdot (4; 1) = 4 \\cdot (1; 3) + 1 \\cdot (2; 0) = (6; 12)$, и он такой.',
        'Let us compute a product by the row-by-column rule.\n\nLet $A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 0 \\end{pmatrix}$ and $B = \\begin{pmatrix} 4 & -1 \\\\ 1 & 2 \\end{pmatrix}$.\n\nThe entry in the first row and first column: the first row of $A$ times the first column of $B$, $1 \\cdot 4 + 2 \\cdot 1 = 6$.\n\nIn the first row and second column: $1 \\cdot (-1) + 2 \\cdot 2 = 3$.\n\nIn the second row: $3 \\cdot 4 + 0 \\cdot 1 = 12$ and $3 \\cdot (-1) + 0 \\cdot 2 = -3$.\n\nSo $AB = \\begin{pmatrix} 6 & 3 \\\\ 12 & -3 \\end{pmatrix}$.\n\nA check by columns: the first column of $AB$ must be $A \\cdot (4, 1) = 4 \\cdot (1, 3) + 1 \\cdot (2, 0) = (6, 12)$, and it is.',
      ),
    ),
    text('practice-intro', 'Первая задача — рабочая задача урока: одна матрица для двух действий редактора. Дальше три задачи с новыми числами при каждой попытке: произведение двух матриц $2 \\times 2$, произведение прямоугольных матриц и матрица композиции, где важно не перепутать порядок.', 'The first task is the working problem of the lesson: one matrix for two actions of the editor. Then come three tasks with new numbers on every attempt: the product of two $2 \\times 2$ matrices, the product of rectangular matrices and the matrix of a composition, where the order must not be mixed up.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.editor`, title: bi('Повернуть, потом растянуть', 'Turn, then stretch'), prompt: bi('Редактор поворачивает картинку на 90° против часовой стрелки, а затем растягивает её вдвое по горизонтали. Найдите одну матрицу для этих двух действий и запишите её по строкам.', 'The editor turns the picture by 90° anticlockwise and then stretches it twice horizontally. Find one matrix for these two actions and write it by rows.'), spec: { type: 'matrix', value: [['0', '-2'], ['1', '0']], mistakes: [{ id: 'rs', answer: '(0, -1), (2, 0)', why: bi('Это RS: сначала растяжение, потом поворот. Первым действует поворот, поэтому он стоит справа: SR.', 'This is RS: first the stretch, then the turn. The turn acts first, so it stands on the right: SR.') }] } }),
    task({ id: `${MOD}.t.mul2`, title: bi('Произведение матриц', 'A matrix product'), prompt: bi('Даны {A} и {B}. Найдите $AB$ и запишите по строкам.', 'Given {A} and {B}. Find $AB$ and write it by rows.'), gen: matMul2 }),
    task({ id: `${MOD}.t.mul23`, title: bi('Прямоугольные матрицы', 'Rectangular matrices'), prompt: bi('Даны {A} и {B}. Найдите $AB$; какого она размера, подскажет правило «строка на столбец».', 'Given {A} and {B}. Find $AB$; the row-by-column rule tells its size.'), gen: matMul23 }),
    task({ id: `${MOD}.t.compose`, title: bi('Матрица композиции', 'The matrix of a composition'), prompt: bi('Отображение с матрицей {F} действует первым, отображение с матрицей {G} — вторым. Найдите матрицу их композиции.', 'The map with matrix {F} acts first, the map with matrix {G} second. Find the matrix of their composition.'), gen: compose2 }),
    text(
      'proof-intro',
      'Сочетательный закон можно проверить, расписав все элементы трёх произведений, но это долго и ничего не объясняет. Короче доказать его через композицию: обе стороны действуют на любой вектор одинаково. Соберите это доказательство.',
      'Associativity can be checked by writing out all entries of three products, but that is long and explains nothing. It is shorter to prove it through composition: both sides act on every vector in the same way. Assemble this proof.',
      'explain',
    ),
    proof('assoc-proof', ASSOC, bi('(AB)C = A(BC)', '(AB)C = A(BC)'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишний оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous one aside.')),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-142-order`,
          bi('Картинку сначала отразили (матрица M), потом повернули (матрица R). Какой матрицей это записать?', 'A picture was first mirrored (matrix M), then turned (matrix R). Which matrix records this?'),
          options(
            [bi('RM', 'RM'), bi('Первым действует M, поэтому она стоит справа: (RM)x = R(Mx).', 'M acts first, so it stands on the right: (RM)x = R(Mx).')],
            [bi('MR', 'MR'), bi('MR означает «сначала повернуть, потом отразить».', 'MR means “first turn, then mirror”.')],
            [bi('Любой из двух: результат одинаков', 'Either: the result is the same'), bi('Для отражения и поворота порядок обычно важен.', 'For a mirror image and a turn the order usually matters.')],
          ),
          { concepts: ['csmath.composition-maps'] },
        ),
        math(`${MOD}.q.exit-142-mul`, bi('Найдите $AB$ для $A = \\begin{pmatrix} 1 & 1 \\\\ 0 & 2 \\end{pmatrix}$ и $B = \\begin{pmatrix} 3 & 0 \\\\ 1 & 1 \\end{pmatrix}$.', 'Find $AB$ for $A = \\begin{pmatrix} 1 & 1 \\\\ 0 & 2 \\end{pmatrix}$ and $B = \\begin{pmatrix} 3 & 0 \\\\ 1 & 1 \\end{pmatrix}$.'), { type: 'matrix', value: [['4', '1'], ['2', '2']], mistakes: [{ id: 'ba', answer: '(3, 3), (1, 3)', why: bi('Это BA. В AB строки берут из A: первая строка (1, 1) на столбцы B даёт 4 и 1.', 'This is BA. In AB the rows come from A: the first row (1, 1) times the columns of B gives 4 and 1.') }] }, { concepts: ['csmath.matrix-multiplication'] }),
        mcq(
          `${MOD}.q.exit-142-rule`,
          bi('Откуда берётся правило «строка на столбец»?', 'Where does the row-by-column rule come from?'),
          options(
            [bi('Столбцы AB — это A, применённая к столбцам B, а каждое Ab считается по строкам A', 'The columns of AB are A applied to the columns of B, and each Ab is computed by the rows of A'), bi('Произведение — матрица действия «сначала B, потом A», и правило следует из этого.', 'The product is the matrix of “first B, then A”, and the rule follows from that.')],
            [bi('Это договорённость, выбранная потому, что её удобно считать', 'It is a convention chosen because it is handy to compute'), bi('Правило выведено из композиции: другое правило не давало бы матрицу действия «сначала B, потом A».', 'The rule is derived from composition: another rule would not give the matrix of “first B, then A”.')],
            [bi('Из того, что матрицы умножают поэлементно', 'From multiplying matrices entry by entry'), bi('Поэлементное произведение — другая операция, у неё нет смысла композиции.', 'The entrywise product is another operation without the meaning of composition.')],
          ),
          { concepts: ['csmath.matrix-multiplication'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 14.3 Systems of equations and Gaussian elimination ──────────────────

export const L143: Lesson = {
  id: 'csmath.gauss',
  block: 'csmath',
  title: bi('Системы уравнений и метод Гаусса', 'Systems of equations and Gaussian elimination'),
  summary: bi(
    'Вы видите систему из трёх уравнений двумя способами — как пересечение плоскостей и как комбинацию столбцов, — решаете её исключением на живой модели, узнаёте по последней строке, что решений нет или их бесконечно много, и записываете сделанные шаги как LU-разложение.',
    'You see a system of three equations in two ways, as an intersection of planes and as a combination of columns, solve it by elimination on a living model, tell from the last row that there are no solutions or infinitely many, and record the steps taken as an LU decomposition.',
  ),
  introduces: ['csmath.linear-system', 'csmath.gaussian-elimination', 'csmath.lu'],
  uses: ['csmath.matrix', 'csmath.matrix-vector', 'csmath.linear-combination', 'csmath.span', 'csmath.matrix-multiplication'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang, M14.matrices),
  sections: [
    text(
      'hook',
      'Три сервера делят между собой входящие запросы, и инженеру нужно узнать нагрузку каждого: $x$, $y$ и $z$ тысяч запросов в секунду. Прямо её никто не измерял, зато известны три факта. Всего приходит 6 тысяч запросов в секунду, поэтому $x + y + z = 6$. Третий сервер настроен брать столько же, сколько первые два вместе: $z = x + y$, то есть $x + y - z = 0$. Наконец, счётчик электричества показывает 7 условных единиц, а первый сервер тратит на тысячу запросов вдвое больше остальных: $2x + y + z = 7$.',
      'Three servers share incoming requests, and an engineer needs the load of each: $x$, $y$ and $z$ thousand requests per second. Nobody measured it directly, but three facts are known. In total 6 thousand requests per second arrive, so $x + y + z = 6$. The third server is set to take as much as the first two together: $z = x + y$, that is, $x + y - z = 0$. Finally, the electricity meter shows 7 units, and the first server spends twice as much per thousand requests as the others: $2x + y + z = 7$.',
      'hook',
    ),
    model(
      'elimination',
      'csmath.m14.elimination',
      bi(
        'Выберите ручками, из какой строки вычитать, какую строку и с каким множителем k, и нажмите «Вычесть». Кнопка «Поменять эти две строки местами» переставляет выбранные строки, «Следующий шаг за меня» делает очередной шаг метода, «Начать заново» отменяет все шаги. Слева смотрите на числа: цель — нули под диагональю. Справа смотрите на плоскости, номер строки подписан на каждой из них: при вычитании поворачивается плоскость изменённой строки, а красная общая точка стоит на месте. Полоса шагов над рисунком прокручивает сделанные операции. Рисунок поворачивается перетаскиванием. Флажок в группе «Сломать исключение» моделирует программу, которая забывает менять правую часть.',
        'Choose with the knobs which row to subtract from, which row to subtract and with what factor k, and press “Subtract”. The button “Swap these two rows” swaps the chosen rows, “Next step for me” performs the next step of the method, and “Start over” cancels all steps. On the left watch the numbers: the goal is zeros below the diagonal. On the right watch the planes, each labelled with its row number: on a subtraction the plane of the changed row turns, while the red common point stays put. The step bar above the drawing replays the operations done. Drag the drawing to turn it. The checkbox in the group “Break the elimination” models a program that forgets to change the right-hand side.',
      ),
      bi('Вычитание строк меняло уравнения, но не меняло решений: плоскости поворачивались вокруг общих точек. Когда общих точек не было, исключение приводило к уравнению 0 = 5.', 'Subtracting rows changed the equations but not the solutions: the planes turned about the common points. When there were no common points, elimination led to the equation 0 = 5.'),
    ),
    text(
      'hook-more',
      'Такой набор уравнений — система, и у неё есть решение. Но иногда данные противоречат друг другу, например счётчик врёт, и решения нет вовсе; а иногда третье условие ничего не добавляет к первым двум, и решений бесконечно много. Урок даёт способ, который в любом случае приводит к ответу и сам показывает, какой из трёх случаев перед вами.',
      'Such a set of equations is a system, and it has a solution. But sometimes the data contradict each other, for example the meter is wrong, and there is no solution at all; and sometimes the third condition adds nothing to the first two, and there are infinitely many solutions. The lesson gives a method that leads to the answer in every case and shows by itself which of the three cases you face.',
    ),
    text(
      'pictures',
      'Набор уравнений вида $a_1 x + a_2 y + a_3 z = b$ называют [[csmath.linear-system|системой линейных уравнений]] и коротко записывают как $Ax = b$: коэффициенты собраны в матрицу $A$, неизвестные — в вектор $x$, правые части — в вектор $b$. Для серверов $A = \\begin{pmatrix} 1 & 1 & 1 \\\\ 1 & 1 & -1 \\\\ 2 & 1 & 1 \\end{pmatrix}$ и $b = (6; 0; 7)$.\n\nСистему можно увидеть двумя способами, и Гилберт Стрэнг в своём учебнике называет их картиной строк и картиной столбцов. В картине строк каждое уравнение с тремя неизвестными задаёт плоскость в пространстве, а решение — точка, общая для всех трёх плоскостей. Три плоскости обычно пересекаются в одной точке, но могут и не иметь общей точки, а могут проходить через общую прямую.\n\nВ картине столбцов то же уравнение читается как $x \\cdot a_1 + y \\cdot a_2 + z \\cdot a_3 = b$, где $a_1$, $a_2$, $a_3$ — столбцы $A$. Тогда вопрос звучит так: с какими коэффициентами нужно смешать три столбца, чтобы попасть в $b$? Это вопрос о линейной оболочке из прошлого модуля: решение есть, когда $b$ лежит в оболочке столбцов.',
      'A set of equations of the form $a_1 x + a_2 y + a_3 z = b$ is called a [[csmath.linear-system|system of linear equations]] and is written briefly as $Ax = b$: the coefficients are gathered in the matrix $A$, the unknowns in the vector $x$, and the right-hand sides in the vector $b$. For the servers $A = \\begin{pmatrix} 1 & 1 & 1 \\\\ 1 & 1 & -1 \\\\ 2 & 1 & 1 \\end{pmatrix}$ and $b = (6, 0, 7)$.\n\nA system can be seen in two ways, which Gilbert Strang in his textbook calls the row picture and the column picture. In the row picture each equation in three unknowns defines a plane in space, and a solution is a point common to all three planes. Three planes usually meet in one point, but they may also have no common point, or pass through a common line.\n\nIn the column picture the same equation reads as $x \\cdot a_1 + y \\cdot a_2 + z \\cdot a_3 = b$, where $a_1$, $a_2$, $a_3$ are the columns of $A$. Then the question becomes: with which coefficients should the three columns be mixed to reach $b$? This is the question about the span from the previous module: a solution exists when $b$ lies in the span of the columns.',
      'explain',
      bi('Картина строк и картина столбцов', 'The row picture and the column picture'),
    ),
    text(
      'look-intro',
      'Модель выше показывает картину строк. Слева записаны коэффициенты системы, справа нарисованы три её плоскости. Вычтите из второй строки первую, умноженную на 2, и посмотрите на плоскости и на точку их пересечения. Перед следующей операцией модель спросит, что станет с этой точкой. Затем доведите систему до вида, где под диагональю одни нули; если не знаете, какой шаг сделать, нажмите «Следующий шаг за меня».\n\nПосле этого переключите систему на «две параллельные плоскости» и «прямую решений» и снова доведите исключение до конца. Последняя строка сама скажет, есть ли решения.',
      'The model above shows the row picture. On the left are the coefficients of the system, on the right its three planes. Subtract the first row times 2 from the second, and look at the planes and the point where they meet. Before the next operation the model will ask what happens to that point. Then bring the system to a form with only zeros below the diagonal; if you do not know which step to take, press “Next step for me”.\n\nAfter that switch the system to “two parallel planes” and to “a line of solutions”, and again take the elimination to the end. The last row will tell you by itself whether there are solutions.',
      'look',
    ),
    text(
      'gauss',
      '[[csmath.gaussian-elimination|Метод Гаусса]] приводит систему к ступенчатому виду двумя операциями: вычесть из строки другую строку, умноженную на число, и переставить две строки. Ни одна из них не меняет множества решений, это доказано ниже. Сначала первой строкой убирают первую неизвестную из всех строк ниже, потом второй строкой — вторую неизвестную из строк ниже второй, и так далее. Число, на которое умножают строку, называют множителем, а элемент, на который делят, — ведущим. Если ведущий элемент равен нулю, строку меняют местами с одной из нижних.\n\nКогда под диагональю одни нули, систему решают снизу вверх: последнее уравнение даёт последнюю неизвестную, её подставляют в предпоследнее, и так до первого. Возможны три исхода. Если на диагонали нет нулей, решение одно. Если появилась строка $0 = c$ с $c \\ne 0$, решений нет. Если появилась строка $0 = 0$ и противоречий нет, одна неизвестная остаётся свободной, и решений бесконечно много.\n\nДля серверов: вычтем первую строку из второй и удвоенную первую из третьей. Получим $-2z = -6$ и $-y - z = -5$. Во второй строке пропала и неизвестная $y$, поэтому строки 2 и 3 меняют местами. Снизу вверх: $z = 3$, затем $y = 5 - 3 = 2$, затем $x = 6 - 2 - 3 = 1$.',
      '[[csmath.gaussian-elimination|Gaussian elimination]] brings a system to echelon form with two operations: subtract another row times a number from a row, and swap two rows. Neither changes the set of solutions; this is proved below. First the first row removes the first unknown from all rows below it, then the second row removes the second unknown from the rows below the second, and so on. The number the row is multiplied by is called the multiplier, and the entry divided by is called the pivot. If the pivot is zero, the row is swapped with one of the rows below.\n\nWhen there are only zeros below the diagonal, the system is solved from the bottom up: the last equation gives the last unknown, it is substituted into the one before, and so on up to the first. There are three outcomes. If there are no zeros on the diagonal, the solution is unique. If a row $0 = c$ with $c \\ne 0$ appears, there are no solutions. If a row $0 = 0$ appears and there are no contradictions, one unknown stays free, and there are infinitely many solutions.\n\nFor the servers: subtract the first row from the second and twice the first from the third. This gives $-2z = -6$ and $-y - z = -5$. In the second row the unknown $y$ has vanished too, so rows 2 and 3 are swapped. From the bottom up: $z = 3$, then $y = 5 - 3 = 2$, then $x = 6 - 2 - 3 = 1$.',
      'explain',
      bi('Исключение и обратный ход', 'Elimination and back substitution'),
    ),
    text(
      'lu',
      'Множители, которые понадобились при исключении, можно не выбрасывать. Возьмём $A = \\begin{pmatrix} 2 & 1 \\\\ 6 & 8 \\end{pmatrix}$. Чтобы обнулить 6, из второй строки вычитают первую, умноженную на $l_{21} = 3$, и получают верхнюю треугольную матрицу $U = \\begin{pmatrix} 2 & 1 \\\\ 0 & 5 \\end{pmatrix}$. Если записать множитель под диагональю матрицы $L = \\begin{pmatrix} 1 & 0 \\\\ 3 & 1 \\end{pmatrix}$, получится $A = LU$: умножение на $L$ возвращает вычтенное назад. Это [[csmath.lu|LU-разложение]], то есть метод Гаусса, записанный произведением нижней и верхней треугольных матриц.\n\nПользу от него видно, когда систему с той же матрицей нужно решить много раз с разными правыми частями, например каждую минуту с новыми показаниями счётчиков. Исключение делают один раз, а потом для каждого $b$ решают две треугольные системы: $Ly = b$ сверху вниз и $Ux = y$ снизу вверх. Это намного быстрее, чем исключать заново.',
      'The multipliers used in elimination need not be thrown away. Take $A = \\begin{pmatrix} 2 & 1 \\\\ 6 & 8 \\end{pmatrix}$. To make the 6 zero, the first row times $l_{21} = 3$ is subtracted from the second, giving the upper triangular matrix $U = \\begin{pmatrix} 2 & 1 \\\\ 0 & 5 \\end{pmatrix}$. If the multiplier is written below the diagonal of the matrix $L = \\begin{pmatrix} 1 & 0 \\\\ 3 & 1 \\end{pmatrix}$, then $A = LU$: multiplying by $L$ adds back what was subtracted. This is the [[csmath.lu|LU decomposition]], Gaussian elimination written as a product of a lower and an upper triangular matrix.\n\nIts use shows when a system with the same matrix has to be solved many times with different right-hand sides, for example every minute with new meter readings. Elimination is done once, and then for each $b$ two triangular systems are solved: $Ly = b$ from the top down and $Ux = y$ from the bottom up. This is much faster than eliminating again.',
      'explain',
      bi('LU: записанные шаги', 'LU: the steps written down'),
    ),
    check('lu-check', [
      mcq(
        `${MOD}.q.zero-row`,
        bi('После исключения последняя строка расширенной матрицы стала (0, 0, 0 | 0), а противоречий нет. Что это значит?', 'After elimination the last row of the augmented matrix became (0, 0, 0 | 0), and there are no contradictions. What does this mean?'),
        options(
          [bi('Решений бесконечно много: одно уравнение следовало из остальных', 'There are infinitely many solutions: one equation followed from the others'), bi('Осталось два независимых уравнения на три неизвестные, и одна неизвестная свободна.', 'Two independent equations remain for three unknowns, and one unknown is free.')],
          [bi('Решений нет', 'There are no solutions'), bi('Решений нет при строке 0 = c с ненулевым c; 0 = 0 выполняется всегда.', 'There are no solutions with a row 0 = c with nonzero c; 0 = 0 always holds.')],
          [bi('Решение одно, и последняя неизвестная равна нулю', 'The solution is unique, and the last unknown is zero'), bi('Строка 0 = 0 ничего не говорит о последней неизвестной: она может быть любой.', 'The row 0 = 0 says nothing about the last unknown: it can be anything.')],
        ),
        { concepts: ['csmath.gaussian-elimination'] },
      ),
    ]),
    text('practice-intro', 'Первая задача — рабочая задача урока, нагрузка серверов. Дальше три задачи с новыми числами при каждой попытке: система с одним решением, параметр, при котором решений нет, и множители первого шага LU-разложения.', 'The first task is the working problem of the lesson, the load of the servers. Then come three tasks with new numbers on every attempt: a system with one solution, a parameter at which there are no solutions, and the multipliers of the first step of the LU decomposition.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.servers`, title: bi('Нагрузка серверов', 'The load of the servers'), prompt: bi('Решите систему из вступления: $x + y + z = 6$, $x + y - z = 0$, $2x + y + z = 7$. Запишите тройку $(x, y, z)$.', 'Solve the system from the introduction: $x + y + z = 6$, $x + y - z = 0$, $2x + y + z = 7$. Write the triple $(x, y, z)$.'), spec: { type: 'vector', value: ['1', '2', '3'], mistakes: [{ id: 'swap', answer: '(1, 3, 2)', why: bi('Проверьте второе уравнение: 1 + 3 − 2 ≠ 0. Третий сервер берёт столько же, сколько первые два вместе, z = 3.', 'Check the second equation: 1 + 3 − 2 ≠ 0. The third server takes as much as the first two together, z = 3.') }] } }),
    task({ id: `${MOD}.t.solve3`, title: bi('Система с одним решением', 'A system with one solution'), prompt: bi('Решите систему {sys} и запишите тройку $(x, y, z)$.', 'Solve the system {sys} and write the triple $(x, y, z)$.'), gen: solve3 }),
    task({ id: `${MOD}.t.no-sol`, title: bi('Когда решений нет', 'When there are no solutions'), prompt: bi('При каком значении $a$ система {sys} не имеет решений?', 'For which value of $a$ does the system {sys} have no solutions?'), gen: noSolParam }),
    task({ id: `${MOD}.t.lu`, title: bi('Множители LU', 'The LU multipliers'), prompt: bi('Для {A} найдите множители первого шага исключения $l_{21}$ и $l_{31}$: во сколько раз первую строку вычитают из второй и из третьей. Запишите пару $(l_{21}, l_{31})$.', 'For {A} find the multipliers of the first elimination step $l_{21}$ and $l_{31}$: how many times the first row is subtracted from the second and from the third. Write the pair $(l_{21}, l_{31})$.'), gen: luMult }),
    text(
      'proof-intro',
      'Весь метод держится на одном факте: вычитание строки не меняет решений. Модель это показала, а доказательство объясняет почему. Обратите внимание, что нужно проверить два включения: что старые решения остались решениями и что новых не появилось.',
      'The whole method rests on one fact: subtracting a row does not change the solutions. The model showed it, and the proof explains why. Note that two inclusions must be checked: that the old solutions remain solutions and that no new ones have appeared.',
      'explain',
    ),
    proof('rowop-proof', ROWOP, bi('Вычитание строки не меняет решений', 'Subtracting a row does not change the solutions'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишний оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous one aside.')),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-143-contra`,
          bi('Исключение дало строку (0, 0, 0 | 5). Как выглядит такая система в картине строк?', 'Elimination gave the row (0, 0, 0 | 5). What does such a system look like in the row picture?'),
          options(
            [bi('У трёх плоскостей нет общей точки', 'The three planes have no common point'), bi('Уравнение 0 = 5 не выполняется нигде, значит, общих точек нет: плоскости параллельны или образуют «призму».', 'The equation 0 = 5 holds nowhere, so there are no common points: the planes are parallel or form a “prism”.')],
            [bi('Плоскости проходят через одну прямую', 'The planes pass through one line'), bi('Общая прямая даёт строку 0 = 0, а не 0 = 5.', 'A common line gives the row 0 = 0, not 0 = 5.')],
            [bi('Одна из плоскостей исчезла', 'One of the planes has disappeared'), bi('Плоскости не исчезают: исключение только выявляет, что общих точек нет.', 'Planes do not disappear: elimination only reveals that there are no common points.')],
          ),
          { concepts: ['csmath.linear-system'] },
        ),
        math(`${MOD}.q.exit-143-solve`, bi('Решите систему $x + y = 5$, $x - y = 1$ и запишите пару $(x, y)$.', 'Solve the system $x + y = 5$, $x - y = 1$ and write the pair $(x, y)$.'), { type: 'tuple', value: ['3', '2'], mistakes: [{ id: 'swap', answer: '(2, 3)', why: bi('Проверьте второе уравнение: 2 − 3 = −1, а нужно 1.', 'Check the second equation: 2 − 3 = −1, while 1 is needed.') }] }, { concepts: ['csmath.gaussian-elimination'] }),
        mcq(
          `${MOD}.q.exit-143-lu`,
          bi('Зачем хранить LU-разложение, если систему уже можно решить методом Гаусса?', 'Why keep the LU decomposition if the system can already be solved by elimination?'),
          options(
            [bi('Чтобы быстро решать системы с той же матрицей и новыми правыми частями', 'To solve systems with the same matrix and new right-hand sides quickly'), bi('Исключение делается один раз, а для каждой правой части решаются две треугольные системы.', 'Elimination is done once, and for each right-hand side two triangular systems are solved.')],
            [bi('Чтобы узнать, есть ли у системы решение', 'To find out whether the system has a solution'), bi('Это видно уже после исключения; LU нужно для повторных решений.', 'This is visible after elimination already; LU is for repeated solving.')],
            [bi('Потому что без него метод Гаусса не работает', 'Because elimination does not work without it'), bi('Метод работает и без записи множителей; LU лишь сохраняет сделанную работу.', 'The method works without recording the multipliers; LU only saves the work done.')],
          ),
          { concepts: ['csmath.lu'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
