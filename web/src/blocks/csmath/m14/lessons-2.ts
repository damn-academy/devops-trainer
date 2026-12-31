// Lessons 14.4–14.6 of module 14 «Матрицы как преобразования» (plan §5,
// module 14): the inverse matrix and the rank, with the grid model set to a
// squashing matrix; the four fundamental subspaces after Strang with the
// model «большая картина»; and the determinant as the signed area of the
// image of the unit square with the model «площадь единичного квадрата».

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { formula, math, mcq, model, only, options, proof, quiz, task, text } from '../shared';
import { check, M13 } from '../m13/kit';
import { M14 } from './kit';
import { areaImage, det2g, det3g, detScale, dims4, inColSpace, inverse2, kernel24, rank3, singularParam } from './problems/matrices';
import { DET_ZERO, INV_PRODUCT, NULL_PERP } from './proofs';

const MOD = 'csmath.m14';

// ── 14.4 The inverse matrix and the rank ─────────────────────────────────

export const L144: Lesson = {
  id: 'csmath.inverse-rank',
  block: 'csmath',
  title: bi('Обратная матрица и ранг', 'The inverse matrix and the rank'),
  summary: bi(
    'Вы выясняете, когда кнопка «Отменить» в редакторе может вернуть картинку назад, находите матрицу, которая отменяет действие, и измеряете, сколько направлений матрица сохраняет, — её ранг.',
    'You find out when the “Undo” button of the editor can bring a picture back, find the matrix that undoes an action, and measure how many directions a matrix keeps, its rank.',
  ),
  introduces: ['csmath.inverse-matrix', 'csmath.rank'],
  uses: ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-multiplication', 'csmath.gaussian-elimination', 'csmath.dimension', 'csmath.linear-independence', 'csmath.span'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M13.essence, M14.strang),
  sections: [
    text(
      'hook',
      'После каждого действия в редакторе есть кнопка «Отменить». Для поворота она работает: картинку поворачивают на тот же угол в другую сторону. Для растяжения вдвое тоже: картинку сжимают вдвое. Но в редакторе есть и эффект «тень на полу», который сплющивает картинку в полоску: все точки ложатся на одну прямую. Отменить его по одной полоске нельзя, потому что разные точки картинки попали в одно место, и по результату уже не понять, откуда пришла каждая.',
      'Every action in the editor has an “Undo” button. For a turn it works: the picture is turned by the same angle the other way. For a stretch by two it works too: the picture is shrunk by two. But the editor also has a “shadow on the floor” effect that squashes the picture into a strip: all points fall onto one line. It cannot be undone from the strip alone, because different points of the picture landed in the same place, and from the result one can no longer tell where each came from.',
      'hook',
    ),
    model(
      'grid-flat',
      'csmath.m14.grid',
      bi(
        'Тяните концы î и ĵ. Пока они лежат на одной прямой через начало координат, бирюзовая сетка сплющена в линию, и флажок — в отрезок. Стоит увести один конец с этой прямой, и сетка снова покрывает всю плоскость. Матрица подписана в левом верхнем углу.',
        'Drag the tips of î and ĵ. While they lie on one line through the origin, the teal grid is squashed into a line and the flag into a segment. Move one tip off that line, and the grid covers the whole plane again. The matrix is written in the top left corner.',
      ),
      bi('Сплющенную плоскость нельзя расправить обратно: точки, которые слились, уже не различить. Если же сетка покрывает плоскость, каждая точка результата пришла только из одной точки, и действие можно отменить.', 'A squashed plane cannot be spread out again: the points that merged can no longer be told apart. If the grid covers the plane, every point of the result came from exactly one point, and the action can be undone.'),
      { params: { ax: 1, ay: 1, bx: 2, by: 2 } },
    ),
    text(
      'hook-more',
      'Урок отвечает на два вопроса. Как найти матрицу, которая отменяет действие, если это возможно? И как по самой матрице понять, сплющивает ли она пространство и насколько сильно?',
      'The lesson answers two questions. How to find the matrix that undoes an action when this is possible? And how to tell from the matrix itself whether it squashes space and how badly?',
    ),
    text(
      'look-intro',
      'Модель с сеткой открыта в сплющенном состоянии: $\\hat\\imath$ и $\\hat\\jmath$ лежат на одной прямой, и вся плоскость ушла на неё. Отметьте, что флажок превратился в отрезок, а точка $x$ легла на ту же прямую. Затем отведите конец $\\hat\\jmath$ с прямой в сторону: сетка снова заполнит плоскость, и разные точки снова будут попадать в разные места.',
      'The grid model opens in a squashed state: $\\hat\\imath$ and $\\hat\\jmath$ lie on one line, and the whole plane has gone onto it. Note that the flag has turned into a segment and the point $x$ lies on the same line. Then move the tip of $\\hat\\jmath$ off the line: the grid fills the plane again, and different points land in different places again.',
      'look',
    ),
    text(
      'inverse',
      'Матрица, которая ничего не делает, переводит $\\hat\\imath$ в $\\hat\\imath$ и $\\hat\\jmath$ в $\\hat\\jmath$; её называют единичной и обозначают $I = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$. Для любой матрицы $AI = IA = A$. [[csmath.inverse-matrix|Обратная матрица]] $A^{-1}$ отменяет действие $A$: если сначала применить $A$, а потом $A^{-1}$, всё вернётся на место, то есть $A^{-1}A = I$, и так же $AA^{-1} = I$. Матрицу, у которой есть обратная, называют обратимой, а у которой нет — вырожденной.\n\nДля матрицы $2 \\times 2$ обратную можно выписать сразу: $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\dfrac{1}{ad - bc} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$. На диагонали числа меняются местами, вне диагонали меняют знак, и всё делится на $ad - bc$. Перемножьте и проверьте, что получается $I$. Формула работает, только когда $ad - bc \\ne 0$, и это не случайность: у сплющивающих матриц $ad - bc = 0$. Через два урока это число получит своё имя и геометрический смысл.\n\nДля больших матриц обратную находят методом Гаусса. Справа к $A$ приписывают единичную матрицу, $[A \\mid I]$, и исключают до тех пор, пока слева не получится $I$. Тогда справа окажется $A^{-1}$, потому что те же операции, применённые к $I$, записывают всё, что пришлось сделать с $A$. Если же слева появляется нулевая строка, обратной нет.',
      'The matrix that does nothing sends $\\hat\\imath$ to $\\hat\\imath$ and $\\hat\\jmath$ to $\\hat\\jmath$; it is called the identity matrix and written $I = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$. For any matrix $AI = IA = A$. The [[csmath.inverse-matrix|inverse matrix]] $A^{-1}$ undoes the action of $A$: if you apply $A$ first and then $A^{-1}$, everything returns to its place, that is, $A^{-1}A = I$, and likewise $AA^{-1} = I$. A matrix that has an inverse is called invertible, and one that has none is called singular.\n\nFor a $2 \\times 2$ matrix the inverse can be written down at once: $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\dfrac{1}{ad - bc} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$. On the diagonal the numbers swap places, off the diagonal they change sign, and everything is divided by $ad - bc$. Multiply and check that you get $I$. The formula works only when $ad - bc \\ne 0$, and this is no accident: squashing matrices have $ad - bc = 0$. Two lessons later this number will get its own name and a geometric meaning.\n\nFor larger matrices the inverse is found by elimination. The identity matrix is written to the right of $A$, $[A \\mid I]$, and elimination goes on until the left part becomes $I$. Then the right part holds $A^{-1}$, because the same operations applied to $I$ record everything that had to be done to $A$. If a zero row appears on the left, there is no inverse.',
      'explain',
      bi('Матрица, которая отменяет действие', 'The matrix that undoes an action'),
    ),
    formula('inverse-f', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\frac{1}{ad - bc} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}, \\qquad ad - bc \\ne 0', bi('Обратная матрица 2 × 2 существует, только когда ad − bc не равно нулю', 'The inverse of a 2 × 2 matrix exists only when ad − bc is not zero')),
    text(
      'rank',
      'Сплющивание бывает разной силы. Матрица $3 \\times 3$ может отправить всё пространство на плоскость, на прямую или в одну точку. Мерой служит размерность множества всех выходов $Ax$. Это множество — оболочка столбцов, потому что $Ax$ — комбинация столбцов, а его размерность равна числу независимых столбцов. Это число называют [[csmath.rank|рангом матрицы]].\n\nРанг удобно находить методом Гаусса. Операции со строками не меняют числа независимых направлений, а в ступенчатом виде оно видно сразу: ранг равен числу ненулевых строк, то есть числу ведущих элементов. Например, у матрицы $\\begin{pmatrix} 1 & 2 \\\\ 2 & 4 \\end{pmatrix}$ вторая строка обнуляется вычитанием удвоенной первой, и ранг равен 1: модель только что показала такую матрицу, сплющивающую плоскость в прямую.\n\nДля квадратной матрицы $n \\times n$ всё сходится в одно условие. Она обратима, когда её ранг равен $n$: ни одно направление не теряется, столбцы независимы, и система $Ax = b$ имеет единственное решение при любой правой части. Если ранг меньше $n$, матрица вырождена, и это видно по нулевой строке в конце исключения.',
      'Squashing comes in different strengths. A $3 \\times 3$ matrix can send the whole of space onto a plane, onto a line or into a single point. The measure is the dimension of the set of all outputs $Ax$. This set is the span of the columns, because $Ax$ is a combination of the columns, and its dimension equals the number of independent columns. This number is called the [[csmath.rank|rank of a matrix]].\n\nThe rank is convenient to find by elimination. Row operations do not change the number of independent directions, and in echelon form it is visible at once: the rank equals the number of nonzero rows, that is, the number of pivots. For example, in the matrix $\\begin{pmatrix} 1 & 2 \\\\ 2 & 4 \\end{pmatrix}$ the second row becomes zero after subtracting twice the first, and the rank is 1: the model has just shown such a matrix squashing the plane into a line.\n\nFor a square $n \\times n$ matrix everything comes together in one condition. It is invertible when its rank is $n$: no direction is lost, the columns are independent, and the system $Ax = b$ has exactly one solution for every right-hand side. If the rank is less than $n$, the matrix is singular, and this shows as a zero row at the end of elimination.',
      'explain',
      bi('Ранг: сколько направлений сохраняется', 'The rank: how many directions survive'),
    ),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример.\n\nНайдём обратную к $A = \\begin{pmatrix} 2 & 1 \\\\ 5 & 3 \\end{pmatrix}$.\n\nЗдесь $ad - bc = 2 \\cdot 3 - 1 \\cdot 5 = 1$, поэтому делить ни на что не придётся: $A^{-1} = \\begin{pmatrix} 3 & -1 \\\\ -5 & 2 \\end{pmatrix}$.\n\nПроверка: первая строка $A^{-1}$ на первый столбец $A$ даёт $3 \\cdot 2 + (-1) \\cdot 5 = 1$, на второй столбец — $3 \\cdot 1 + (-1) \\cdot 3 = 0$; вторая строка даёт $-5 \\cdot 2 + 2 \\cdot 5 = 0$ и $-5 \\cdot 1 + 2 \\cdot 3 = 1$.\n\nПолучилась $I$, значит, обратная найдена верно.',
        'Let us work through an example.\n\nFind the inverse of $A = \\begin{pmatrix} 2 & 1 \\\\ 5 & 3 \\end{pmatrix}$.\n\nHere $ad - bc = 2 \\cdot 3 - 1 \\cdot 5 = 1$, so there is nothing to divide by: $A^{-1} = \\begin{pmatrix} 3 & -1 \\\\ -5 & 2 \\end{pmatrix}$.\n\nA check: the first row of $A^{-1}$ times the first column of $A$ gives $3 \\cdot 2 + (-1) \\cdot 5 = 1$, times the second column $3 \\cdot 1 + (-1) \\cdot 3 = 0$; the second row gives $-5 \\cdot 2 + 2 \\cdot 5 = 0$ and $-5 \\cdot 1 + 2 \\cdot 3 = 1$.\n\nThe result is $I$, so the inverse is right.',
      ),
    ),
    check('rank-check', [
      mcq(
        `${MOD}.q.rank-meaning`,
        bi('Матрица 3 × 3 имеет ранг 2. Что она делает с пространством?', 'A 3 × 3 matrix has rank 2. What does it do to space?'),
        options(
          [bi('Сплющивает всё пространство в плоскость через начало координат', 'It squashes the whole of space into a plane through the origin'), bi('Выходы Ax заполняют оболочку двух независимых столбцов, а это плоскость.', 'The outputs Ax fill the span of two independent columns, which is a plane.')],
          [bi('Сохраняет пространство, но поворачивает его на два угла', 'It keeps space but turns it by two angles'), bi('Ранг говорит о размерности выходов, а не об углах; при ранге 3 пространство сохранялось бы.', 'The rank tells the dimension of the outputs, not angles; with rank 3 space would be kept.')],
          [bi('Отправляет всё пространство в две точки', 'It sends the whole of space to two points'), bi('Множество выходов линейного отображения — подпространство, а две точки им не бывают.', 'The set of outputs of a linear map is a subspace, and two points never are.')],
        ),
        { concepts: ['csmath.rank'] },
      ),
    ]),
    text('practice-intro', 'Первая задача — кнопка «Отменить» для поворота. Дальше три задачи с новыми числами при каждой попытке: обратная матрица, ранг и параметр, при котором матрица вырождается.', 'The first task is the “Undo” button for a turn. Then come three tasks with new numbers on every attempt: an inverse matrix, a rank and a parameter at which the matrix becomes singular.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.undo`, title: bi('Отменить поворот', 'Undo a turn'), prompt: bi('Редактор повернул картинку матрицей $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$. Найдите матрицу, которая отменит поворот, и запишите её по строкам.', 'The editor turned the picture with the matrix $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$. Find the matrix that undoes the turn and write it by rows.'), spec: { type: 'matrix', value: [['0', '1'], ['-1', '0']], mistakes: [{ id: 'same', answer: '(0, -1), (1, 0)', why: bi('Это сам поворот: повторить его — повернуть ещё на 90°. Отменяет поворот на 90° в обратную сторону.', 'This is the turn itself: repeating it turns another 90°. A turn by 90° the other way undoes it.') }] } }),
    task({ id: `${MOD}.t.inverse`, title: bi('Обратная матрица', 'An inverse matrix'), prompt: bi('Найдите обратную к {A} и запишите её по строкам.', 'Find the inverse of {A} and write it by rows.'), gen: inverse2 }),
    task({ id: `${MOD}.t.rank`, title: bi('Ранг', 'The rank'), prompt: bi('Найдите ранг матрицы {A}.', 'Find the rank of the matrix {A}.'), gen: rank3 }),
    task({ id: `${MOD}.t.singular`, title: bi('Когда матрица вырождается', 'When a matrix becomes singular'), prompt: bi('При каком $k$ матрица {A} вырождена?', 'For which $k$ is the matrix {A} singular?'), gen: singularParam }),
    text(
      'proof-intro',
      'В рабочей задаче действия редактора идут одно за другим, и отменять их тоже нужно по очереди. Соберите доказательство того, в каком порядке это делается: обратная к произведению — произведение обратных в обратном порядке.',
      'In the working problem the editor’s actions follow one another, and they have to be undone in turn too. Assemble the proof of the order in which this happens: the inverse of a product is the product of the inverses in reverse order.',
      'explain',
    ),
    proof('inv-proof', INV_PRODUCT, bi('(AB)⁻¹ = B⁻¹A⁻¹', '(AB)⁻¹ = B⁻¹A⁻¹'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишний оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous one aside.')),
    quiz(
      'exit',
      [
        mcq(
          `${MOD}.q.exit-144-undo`,
          bi('Почему эффект «тень на полу», сплющивающий картинку в полоску, нельзя отменить?', 'Why can the “shadow on the floor” effect, which squashes a picture into a strip, not be undone?'),
          options(
            [bi('Разные точки попали в одно место, и по результату не восстановить, откуда каждая', 'Different points landed in the same place, and from the result one cannot recover where each came from'), bi('Матрица вырождена: её ранг меньше 2, и обратной нет.', 'The matrix is singular: its rank is below 2, and there is no inverse.')],
            [bi('Отменить можно, если применить ту же матрицу ещё раз', 'It can be undone by applying the same matrix once more'), bi('Повторное сплющивание оставит полоску полоской.', 'Squashing again leaves the strip a strip.')],
            [bi('Редактор не хранит матрицу эффекта', 'The editor does not store the matrix of the effect'), bi('Дело не в хранении: даже зная матрицу, нельзя расправить слившиеся точки.', 'Storage is not the issue: even knowing the matrix, merged points cannot be spread out.')],
          ),
          { concepts: ['csmath.inverse-matrix'] },
        ),
        math(`${MOD}.q.exit-144-inv`, bi('Найдите обратную к $\\begin{pmatrix} 1 & 2 \\\\ 0 & 1 \\end{pmatrix}$.', 'Find the inverse of $\\begin{pmatrix} 1 & 2 \\\\ 0 & 1 \\end{pmatrix}$.'), { type: 'matrix', value: [['1', '-2'], ['0', '1']], mistakes: [{ id: 'same', answer: '(1, 2), (0, 1)', why: bi('Это сама матрица. Сдвиг на 2 отменяет сдвиг на −2.', 'This is the matrix itself. A shear by 2 is undone by a shear by −2.') }] }, { concepts: ['csmath.inverse-matrix'] }),
        math(`${MOD}.q.exit-144-rank`, bi('Найдите ранг матрицы $\\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 0 & 1 \\end{pmatrix}$.', 'Find the rank of the matrix $\\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 0 & 1 \\end{pmatrix}$.'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('Вторая строка — удвоенная первая и после исключения обнулится.', 'The second row is twice the first and becomes zero after elimination.') }] }, { concepts: ['csmath.rank'] }),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 14.5 The four fundamental subspaces ──────────────────────────────────

export const L145: Lesson = {
  id: 'csmath.four-subspaces-lesson',
  block: 'csmath',
  title: bi('Четыре фундаментальных подпространства', 'The four fundamental subspaces'),
  summary: bi(
    'Вы раскладываете вход матрицы на часть, которая доходит до выхода, и часть, которая пропадает, знакомитесь с ядром и пространством столбцов, видите четыре подпространства матрицы на одной картинке и доказываете, что их размерности связаны рангом.',
    'You split the input of a matrix into a part that reaches the output and a part that vanishes, meet the null space and the column space, see the four subspaces of a matrix on one picture, and prove that their dimensions are tied together by the rank.',
  ),
  introduces: ['csmath.four-subspaces', 'csmath.null-space', 'csmath.column-space'],
  uses: ['csmath.rank', 'csmath.matrix-vector', 'csmath.subspace', 'csmath.span', 'csmath.dimension', 'csmath.dot-product', 'csmath.linear-system', 'csmath.gaussian-elimination', 'csmath.basis'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M14.strang),
  sections: [
    text(
      'hook',
      'Вернёмся к серверам из урока о методе Гаусса и представим, что инженер перепутал настройку: третий сервер на самом деле берёт столько же, сколько первые два вместе, а счётчик электричества вместо своего показания повторил сумму первых двух уравнений. Тогда третье уравнение ничего не добавляет, и система имеет бесконечно много решений. Какие именно? И при каких показаниях счётчиков у системы вообще есть решения?',
      'Back to the servers from the lesson on elimination, and suppose the engineer mixed up a setting: the third server really takes as much as the first two together, and the electricity meter, instead of its own reading, repeated the sum of the first two equations. Then the third equation adds nothing, and the system has infinitely many solutions. Which ones? And for which meter readings does the system have solutions at all?',
      'hook',
    ),
    model(
      'big-picture',
      'csmath.m14.big-picture',
      bi(
        'Тяните точку x по левой плоскости входов; она встаёт в узлы сетки. Коричневая стрелка слева — сам вход x. Бирюзовая стрелка — его часть из пространства строк, она лежит на сплошной бирюзовой прямой; серая стрелка от её конца до x — часть из ядра, она параллельна серой пунктирной прямой. Справа коричневая стрелка — выход Ax, а красная точка в начале координат — то, во что матрица переводит часть из ядра. Серый пунктир между плоскостями ведёт от части из пространства строк к Ax. Щелчок по подписи прямой открывает карточку с её размерностью. Ручка «Матрица» выбирает одну из трёх матриц, а флажок в группе «Сломать разложение» раскладывает x по неверному направлению.',
        'Drag the point x over the left plane of inputs; it snaps to grid nodes. The brown arrow on the left is the input x itself. The teal arrow is its row-space part and lies on the solid teal line; the grey arrow from its tip to x is the null-space part and runs parallel to the grey dashed line. On the right the brown arrow is the output Ax, and the red point at the origin is what the matrix makes of the null-space part. The grey dashed line between the planes leads from the row-space part to Ax. A click on the label of a line opens a card with its dimension. The knob “Matrix” chooses one of three matrices, and the checkbox in the group “Break the split” splits x along a wrong direction.',
      ),
      bi('Каждый вход распадался на две перпендикулярные части. Часть из ядра пропадала, а часть из пространства строк целиком переходила в выход, и все выходы ложились на одну прямую.', 'Every input fell apart into two perpendicular parts. The null-space part vanished, while the row-space part went entirely to the output, and all outputs lay on one line.'),
    ),
    text(
      'hook-more',
      'Оба вопроса — о том, что матрица делает с входами. Одни входы она отправляет в ноль, и их можно прибавлять к любому решению, не меняя результата. Другие выходы она не может получить ни из какого входа, и тогда решений нет. Этот урок раскладывает всё, что делает матрица, на четыре части.',
      'Both questions are about what the matrix does to its inputs. Some inputs it sends to zero, and these can be added to any solution without changing the result. Some outputs it cannot produce from any input, and then there are no solutions. This lesson splits everything a matrix does into four parts.',
    ),
    text(
      'look-intro',
      'Модель выше — «большая картина» Стрэнга для матрицы $2 \\times 2$ ранга 1. Слева плоскость входов, справа плоскость выходов. Сдвиньте точку $x$ и посмотрите, куда попала $Ax$. Перед вторым движением модель спросит, куда может попасть $Ax$; ответьте, глядя на прямые справа.\n\nПотом проведите $x$ вдоль пунктирной прямой слева и посмотрите, что происходит с $Ax$. Проведите вдоль сплошной прямой и снова посмотрите. Наконец, выберите матрицу ранга 2 и сравните.',
      'The model above is Strang’s “big picture” for a $2 \\times 2$ matrix of rank 1. On the left is the plane of inputs, on the right the plane of outputs. Move the point $x$ and see where $Ax$ lands. Before the second move the model will ask where $Ax$ can land; answer by looking at the lines on the right.\n\nThen move $x$ along the dashed line on the left and watch what happens to $Ax$. Move it along the solid line and watch again. Finally, choose the matrix of rank 2 and compare.',
      'look',
    ),
    text(
      'spaces',
      'У каждой матрицы $A$ размера $m \\times n$ есть четыре подпространства. Два живут среди входов, векторов из $n$ чисел, и два — среди выходов, векторов из $m$ чисел.\n\n[[csmath.column-space|Пространство столбцов]] — оболочка столбцов $A$, то есть все выходы $Ax$. Система $Ax = b$ разрешима, только когда $b$ лежит в пространстве столбцов. Его размерность равна рангу $r$. [[csmath.null-space|Ядро матрицы]] — все входы $x$ с $Ax = 0$. Это подпространство: сумма двух векторов ядра снова в ядре, и кратное тоже, это доказывается в мастерской модуля. Пространство строк — оболочка строк $A$, его размерность тоже $r$, потому что исключение показывает одно и то же число ведущих элементов и для строк, и для столбцов. Левое ядро — векторы $y$ из $m$ чисел, у которых $y_1 \\cdot (\\text{строка 1}) + \\dots + y_m \\cdot (\\text{строка } m) = 0$: оно описывает зависимости между строками.\n\nВместе их называют [[csmath.four-subspaces|четырьмя фундаментальными подпространствами]]. Модель показала главное в их устройстве. Ядро перпендикулярно пространству строк: $Ax = 0$ значит, что скалярное произведение каждой строки на $x$ равно нулю. Точно так же левое ядро перпендикулярно пространству столбцов. Поэтому каждый вход раскладывается на часть из пространства строк и часть из ядра, и матрица переводит пространство строк в пространство столбцов без потерь, а ядро — в ноль.',
      'Every matrix $A$ of size $m \\times n$ has four subspaces. Two live among the inputs, vectors of $n$ numbers, and two among the outputs, vectors of $m$ numbers.\n\nThe [[csmath.column-space|column space]] is the span of the columns of $A$, that is, all outputs $Ax$. The system $Ax = b$ is solvable only when $b$ lies in the column space. Its dimension equals the rank $r$. The [[csmath.null-space|null space]] is all inputs $x$ with $Ax = 0$. It is a subspace: the sum of two vectors of the null space is again in it, and so is a multiple; this is proved in the workshop of the module. The row space is the span of the rows of $A$, and its dimension is $r$ too, because elimination shows the same number of pivots for the rows and for the columns. The left null space is the vectors $y$ of $m$ numbers with $y_1 \\cdot (\\text{row 1}) + \\dots + y_m \\cdot (\\text{row } m) = 0$: it describes the dependencies among the rows.\n\nTogether they are called the [[csmath.four-subspaces|four fundamental subspaces]]. The model showed the main thing about their structure. The null space is perpendicular to the row space: $Ax = 0$ means that the dot product of every row with $x$ is zero. In the same way the left null space is perpendicular to the column space. So every input splits into a row-space part and a null-space part, and the matrix takes the row space onto the column space without loss and the null space to zero.',
      'explain',
      bi('Две пары подпространств', 'Two pairs of subspaces'),
    ),
    text(
      'theorem',
      'Размерности четырёх подпространств связаны. Теорема о ранге утверждает: размерность ядра плюс ранг равны числу столбцов, $\\dim N(A) + r = n$. Причина видна из исключения. В ступенчатом виде $r$ столбцов содержат ведущие элементы, и соответствующие неизвестные определяются остальными. Оставшиеся $n - r$ неизвестных свободны: их можно выбрать как угодно, и каждая свободная неизвестная даёт одно направление ядра. Точно так же размерность левого ядра равна $m - r$.\n\nОтсюда же способ найти базис ядра. Приведите $A$ к ступенчатому виду, по очереди положите одну свободную неизвестную равной 1, а остальные свободные — нулю, и найдите ведущие. Получится $n - r$ векторов, и они образуют базис ядра.\n\nТеперь можно ответить на вопрос о серверах. Если $x_0$ — одно решение системы $Ax = b$, то все решения имеют вид $x_0 + z$, где $z$ — любой вектор ядра: $A(x_0 + z) = b + 0 = b$. Решение одно, когда ядро состоит из одного нуля; решений бесконечно много, когда ядро больше нуля; а решений нет, когда $b$ не лежит в пространстве столбцов.',
      'The dimensions of the four subspaces are tied together. The rank theorem says: the dimension of the null space plus the rank equals the number of columns, $\\dim N(A) + r = n$. The reason is visible from elimination. In echelon form $r$ columns hold pivots, and the corresponding unknowns are determined by the rest. The remaining $n - r$ unknowns are free: they can be chosen at will, and each free unknown gives one direction of the null space. In the same way the dimension of the left null space is $m - r$.\n\nThis also gives a way to find a basis of the null space. Bring $A$ to echelon form, set one free unknown to 1 at a time and the other free ones to zero, and find the pivot unknowns. This gives $n - r$ vectors, and they form a basis of the null space.\n\nNow the question about the servers can be answered. If $x_0$ is one solution of the system $Ax = b$, then all solutions have the form $x_0 + z$, where $z$ is any vector of the null space: $A(x_0 + z) = b + 0 = b$. The solution is unique when the null space is only zero; there are infinitely many solutions when the null space is larger than zero; and there are no solutions when $b$ does not lie in the column space.',
      'explain',
      bi('Теорема о ранге', 'The rank theorem'),
    ),
    formula('rank-f', '\\dim C(A) = \\dim C(A^{T}) = r, \\qquad \\dim N(A) = n - r, \\qquad \\dim N(A^{T}) = m - r', bi('Пространство столбцов, пространство строк, ядро и левое ядро матрицы m × n ранга r', 'The column space, the row space, the null space and the left null space of an m × n matrix of rank r')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример.\n\nПусть $A = \\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\end{pmatrix}$.\n\nВторая строка — удвоенная первая, после исключения остаётся одна строка $(1, 2, 3)$, и ранг равен 1.\n\nВедущая неизвестная — $x_1$, свободные — $x_2$ и $x_3$, поэтому ядро двумерно: $3 - 1 = 2$.\n\nПоложим $x_2 = 1$, $x_3 = 0$: из $x_1 + 2x_2 + 3x_3 = 0$ получаем $x_1 = -2$, вектор $(-2, 1, 0)$.\n\nПоложим $x_2 = 0$, $x_3 = 1$: $x_1 = -3$, вектор $(-3, 0, 1)$.\n\nЭто базис ядра.\n\nПространство столбцов — прямая через $(1; 2)$, потому что все три столбца ей кратны, а левое ядро — прямая через $(2; -1)$: дважды первая строка минус вторая дают ноль.',
        'Let us work through an example.\n\nLet $A = \\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\end{pmatrix}$.\n\nThe second row is twice the first, after elimination one row $(1, 2, 3)$ remains, and the rank is 1.\n\nThe pivot unknown is $x_1$, the free ones are $x_2$ and $x_3$, so the null space is two-dimensional: $3 - 1 = 2$.\n\nSet $x_2 = 1$, $x_3 = 0$: from $x_1 + 2x_2 + 3x_3 = 0$ we get $x_1 = -2$, the vector $(-2, 1, 0)$.\n\nSet $x_2 = 0$, $x_3 = 1$: $x_1 = -3$, the vector $(-3, 0, 1)$.\n\nThis is a basis of the null space.\n\nThe column space is the line through $(1, 2)$, because all three columns are multiples of it, and the left null space is the line through $(2, -1)$: twice the first row minus the second gives zero.',
      ),
    ),
    check('spaces-check', [
      mcq(
        `${MOD}.q.solutions-shape`,
        bi('У системы Ax = b нашлось решение x₀, а ядро A — прямая. Как устроены все решения?', 'The system Ax = b has a solution x₀, and the null space of A is a line. What do all solutions look like?'),
        options(
          [bi('Это прямая: x₀ плюс любой вектор ядра', 'A line: x₀ plus any vector of the null space'), bi('A(x₀ + z) = b + 0 = b для любого z из ядра, и других решений нет.', 'A(x₀ + z) = b + 0 = b for any z in the null space, and there are no other solutions.')],
          [bi('Только x₀ и ноль', 'Only x₀ and zero'), bi('Ноль — решение только при b = 0; к x₀ прибавляется вся прямая ядра.', 'Zero is a solution only when b = 0; the whole line of the null space is added to x₀.')],
          [bi('Это само ядро', 'The null space itself'), bi('Ядро решает Ax = 0; решения Ax = b — ядро, сдвинутое на x₀.', 'The null space solves Ax = 0; the solutions of Ax = b are the null space shifted by x₀.')],
        ),
        { concepts: ['csmath.null-space'] },
      ),
    ]),
    text('practice-intro', 'Задачи идут с новыми числами при каждой попытке: базис ядра, размерности четырёх подпространств и координата, при которой правая часть попадает в пространство столбцов. Базис ядра проверяется по существу: каждый вектор должен лежать в ядре, и их должно быть столько, сколько нужно; совпадать с чьим-то ответом они не обязаны.', 'The tasks come with new numbers on every attempt: a basis of the null space, the dimensions of the four subspaces and the coordinate at which the right-hand side lands in the column space. A basis of the null space is checked on its merits: every vector must lie in the null space, and there must be as many as needed; they need not match anyone’s answer.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.kernel`, title: bi('Базис ядра', 'A basis of the null space'), prompt: bi('Найдите базис ядра матрицы {A} и запишите векторы через запятую, например $(1, 0, 0, 0), (0, 1, 0, 0)$.', 'Find a basis of the null space of the matrix {A} and write the vectors separated by commas, for example $(1, 0, 0, 0), (0, 1, 0, 0)$.'), gen: kernel24 }),
    task({ id: `${MOD}.t.dims`, title: bi('Четыре размерности', 'Four dimensions'), prompt: bi('Матрица размера ${m} \\times {n}$ имеет ранг {r}. Запишите четвёрку размерностей: пространства столбцов, ядра, пространства строк, левого ядра.', 'A matrix of size ${m} \\times {n}$ has rank {r}. Write the four dimensions: of the column space, the null space, the row space, the left null space.'), gen: dims4 }),
    task({ id: `${MOD}.t.col-space`, title: bi('В пространстве столбцов', 'In the column space'), prompt: bi('Даны {A} и {b}. При каком $z$ система $Ax = b$ разрешима?', 'Given {A} and {b}. For which $z$ is the system $Ax = b$ solvable?'), gen: inColSpace }),
    text(
      'proof-intro',
      'Перпендикулярность ядра и пространства строк модель показала прямым углом между прямыми. Соберите доказательство для любой матрицы: нужно перейти от отдельных строк ко всем их комбинациям.',
      'The model showed the perpendicularity of the null space and the row space as a right angle between lines. Assemble the proof for any matrix: you need to pass from the separate rows to all their combinations.',
      'explain',
    ),
    proof('perp-proof', NULL_PERP, bi('Ядро перпендикулярно пространству строк', 'The null space is perpendicular to the row space'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишний оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous one aside.')),
    quiz(
      'exit',
      [
        math(`${MOD}.q.exit-145-dim`, bi('Матрица $3 \\times 5$ имеет ранг 3. Найдите размерность её ядра.', 'A $3 \\times 5$ matrix has rank 3. Find the dimension of its null space.'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'rows', answer: '0', why: bi('Ядро считают по столбцам: 5 − 3 = 2. Ноль — размерность левого ядра, 3 − 3.', 'The null space is counted by columns: 5 − 3 = 2. Zero is the dimension of the left null space, 3 − 3.') }] }, { concepts: ['csmath.four-subspaces'] }),
        mcq(
          `${MOD}.q.exit-145-solvable`,
          bi('Когда у системы Ax = b есть хотя бы одно решение?', 'When does the system Ax = b have at least one solution?'),
          options(
            [bi('Когда b лежит в пространстве столбцов A', 'When b lies in the column space of A'), bi('Ax — комбинация столбцов, поэтому получить можно только векторы их оболочки.', 'Ax is a combination of the columns, so only vectors of their span can be produced.')],
            [bi('Когда b лежит в ядре A', 'When b lies in the null space of A'), bi('Ядро состоит из входов x, которые дают ноль; к разрешимости это не относится.', 'The null space consists of inputs x that give zero; it has nothing to do with solvability.')],
            [bi('Всегда, если матрица квадратная', 'Always, if the matrix is square'), bi('Квадратная вырожденная матрица даёт не все b: например, 0 = 5 после исключения.', 'A square singular matrix does not give every b: for example, 0 = 5 after elimination.')],
          ),
          { concepts: ['csmath.column-space'] },
        ),
        mcq(
          `${MOD}.q.exit-145-free`,
          bi('Откуда в теореме о ранге берётся число n − r?', 'Where does the number n − r in the rank theorem come from?'),
          options(
            [bi('Это число свободных неизвестных после исключения', 'It is the number of free unknowns after elimination'), bi('Ведущих элементов r, остальные n − r неизвестных свободны, и каждая даёт направление ядра.', 'There are r pivots, the other n − r unknowns are free, and each gives a direction of the null space.')],
            [bi('Это число строк, которые обнулились', 'It is the number of rows that became zero'), bi('Нулевых строк m − r; это размерность левого ядра, а не ядра.', 'There are m − r zero rows; that is the dimension of the left null space, not the null space.')],
            [bi('Это число столбцов, равных нулю', 'It is the number of zero columns'), bi('Нулевых столбцов может не быть совсем, а ядро при этом ненулевое.', 'There may be no zero columns at all while the null space is nonzero.')],
          ),
          { concepts: ['csmath.null-space'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};

// ── 14.6 The determinant ─────────────────────────────────────────────────

export const L146: Lesson = {
  id: 'csmath.determinants',
  block: 'csmath',
  title: bi('Определитель', 'The determinant'),
  summary: bi(
    'Вы тянете единичный квадрат и видите, во сколько раз матрица меняет площадь и когда она переворачивает картинку, получаете из этого формулу ad − bc и узнаёте, почему нулевой определитель означает сплющенное пространство.',
    'You pull the unit square and see by how much a matrix changes area and when it turns a picture over, get the formula ad − bc from this, and learn why a zero determinant means squashed space.',
  ),
  introduces: ['csmath.determinant'],
  uses: ['csmath.matrix', 'csmath.linear-map', 'csmath.inverse-matrix', 'csmath.rank', 'csmath.matrix-multiplication', 'csmath.gaussian-elimination'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(M13.essence, M14.strang, M14.matrices),
  sections: [
    text(
      'hook',
      'Редактор показывает рядом с каждым действием, во сколько раз оно меняет площадь картинки: при растяжении вдвое по одной оси площадь удваивается, при повороте не меняется. Ещё он предупреждает, если действие переворачивает картинку как отражение в зеркале, потому что надписи на ней станут читаться задом наперёд. Оба числа редактор берёт из одной формулы, и она же говорит, можно ли действие отменить. Эта формула — тема последнего урока модуля.',
      'Next to every action the editor shows by how much it changes the area of the picture: a stretch by two along one axis doubles the area, a turn does not change it. It also warns when an action turns the picture over like a mirror image, because the text on it would read backwards. Both numbers come from one formula, and the same formula tells whether the action can be undone. This formula is the subject of the last lesson of the module.',
      'hook',
    ),
    model(
      'area',
      'csmath.m14.area',
      bi(
        'Тяните концы î и ĵ; шаг — половина клетки. Закрашенный параллелограмм — образ серого единичного квадрата, надпись внизу считает его площадь со знаком: ad − bc. Треугольник в углу показывает ориентацию: если он перевернулся, а фигура покраснела, определитель отрицательный. Лампа в правом верхнем углу горит, пока фигура не сплющена. Флажок в группе «Сломать формулу» заменяет формулу на a·d.',
        'Drag the tips of î and ĵ; the step is half a cell. The filled parallelogram is the image of the grey unit square, and the label at the bottom computes its signed area: ad − bc. The corner triangle shows the orientation: if it has flipped and the shape has turned red, the determinant is negative. The lamp in the top right corner is lit while the shape is not squashed. The checkbox in the group “Break the formula” replaces the formula by a·d.',
      ),
      bi('Площадь образа менялась вместе с ad − bc, знак говорил, перевёрнут ли квадрат, а ноль означал, что квадрат сплющен в отрезок и действие отменить нельзя.', 'The area of the image changed together with ad − bc, the sign told whether the square was turned over, and zero meant that the square was squashed into a segment and the action could not be undone.'),
    ),
    text(
      'look-intro',
      'В модели выше единичный квадрат со стороной 1 и его образ под матрицей, концы $\\hat\\imath$ и $\\hat\\jmath$ можно тянуть. Сейчас $\\hat\\imath = (2; 0)$, и площадь фигуры равна 2. Сдвиньте конец $\\hat\\jmath$ вбок и посмотрите на площадь. Перед вторым движением модель спросит, где он может оказаться, чтобы площадь осталась прежней.\n\nПосле ответа переверните квадрат, поменяв $\\hat\\imath$ и $\\hat\\jmath$ местами, и следите за треугольником в углу. Затем поставьте их на одну прямую и посмотрите на лампу.',
      'In the model above there is the unit square with side 1 and its image under a matrix, and the tips of $\\hat\\imath$ and $\\hat\\jmath$ can be dragged. Now $\\hat\\imath = (2, 0)$, and the area of the shape is 2. Move the tip of $\\hat\\jmath$ sideways and watch the area. Before the second move the model will ask where it can go so that the area stays the same.\n\nAfter the answer turn the square over by swapping $\\hat\\imath$ and $\\hat\\jmath$, and watch the triangle in the corner. Then put them on one line and look at the lamp.',
      'look',
    ),
    text(
      'det',
      'Линейное отображение меняет площади всех фигур в одно и то же число раз, потому что сетка переходит в сетку: каждая клетка превращается в одинаковый параллелограмм. Значит, достаточно знать, во что переходит единичный квадрат. Его образ — параллелограмм на векторах $(a; c)$ и $(b; d)$, столбцах матрицы. Площадь этого параллелограмма со знаком называют [[csmath.determinant|определителем]] матрицы и обозначают $\\det A$.\n\nФормулу видно из модели. Если $\\hat\\imath = (a; 0)$ лежит на оси, площадь равна основанию $a$ на высоту $d$, и сдвиг конца $\\hat\\jmath$ вбок её не меняет. Общую матрицу можно свести к этому случаю таким же сдвигом, и получится $\\det \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc$. Это число и стояло в знаменателе формулы обратной матрицы.\n\nЗнак определителя говорит об ориентации. Если идти от $\\hat\\imath$ к $\\hat\\jmath$ против часовой стрелки, а после преобразования их образы идут по часовой, картинка перевернулась, и определитель отрицателен. Например, отражение $\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$ не меняет площади, но его определитель равен $-1$.\n\nНулевой определитель означает, что площадь образа равна нулю: столбцы лежат на одной прямой, и плоскость сплющена. Это то же самое, что ранг меньше 2 и отсутствие обратной матрицы. Для квадратной матрицы любого размера условия «обратима», «ранг равен $n$» и «$\\det A \\ne 0$» равносильны.',
      'A linear map changes the areas of all shapes by the same factor, because the grid goes to a grid: every cell becomes the same parallelogram. So it is enough to know what the unit square becomes. Its image is the parallelogram on the vectors $(a, c)$ and $(b, d)$, the columns of the matrix. The signed area of this parallelogram is called the [[csmath.determinant|determinant]] of the matrix and written $\\det A$.\n\nThe formula is visible from the model. If $\\hat\\imath = (a, 0)$ lies on the axis, the area is the base $a$ times the height $d$, and moving the tip of $\\hat\\jmath$ sideways does not change it. A general matrix can be reduced to this case by the same kind of shear, and the result is $\\det \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc$. This number is the one that stood in the denominator of the formula for the inverse matrix.\n\nThe sign of the determinant tells the orientation. If going from $\\hat\\imath$ to $\\hat\\jmath$ is anticlockwise, while after the map their images go clockwise, the picture has turned over, and the determinant is negative. For example, the mirror image $\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$ does not change area, but its determinant is $-1$.\n\nA zero determinant means the area of the image is zero: the columns lie on one line, and the plane is squashed. This is the same as a rank below 2 and the absence of an inverse matrix. For a square matrix of any size the conditions “invertible”, “the rank equals $n$” and “$\\det A \\ne 0$” are equivalent.',
      'explain',
      bi('Площадь со знаком', 'Signed area'),
    ),
    text(
      'det3',
      'Для матрицы $3 \\times 3$ определитель — объём со знаком параллелепипеда на трёх столбцах. Считают его двумя способами. Первый — разложение по первой строке: $\\det A = a_{11}(a_{22}a_{33} - a_{23}a_{32}) - a_{12}(a_{21}a_{33} - a_{23}a_{31}) + a_{13}(a_{21}a_{32} - a_{22}a_{31})$, где в скобках стоят определители $2 \\times 2$, оставшиеся после вычёркивания строки и столбца.\n\nВторой способ — метод Гаусса, и для больших матриц он единственный разумный. Вычитание из строки кратного другой строки — это сдвиг, он не меняет объёма. Перестановка двух строк меняет ориентацию, и определитель меняет знак. А у треугольной матрицы определитель равен произведению диагонали. Поэтому матрицу приводят к ступенчатому виду, перемножают ведущие элементы и меняют знак столько раз, сколько было перестановок.\n\nНаконец, определитель согласован с умножением матриц: $\\det(AB) = \\det A \\cdot \\det B$. Если $B$ увеличивает площади в 3 раза, а $A$ — в 2, то «сначала $B$, потом $A$» увеличивает их в 6 раз. Для матриц $2 \\times 2$ это равенство доказывается прямым вычислением в мастерской модуля. С суммой так не получается: $\\det(A + B)$ в общем случае не равен $\\det A + \\det B$.',
      'For a $3 \\times 3$ matrix the determinant is the signed volume of the parallelepiped on the three columns. It is computed in two ways. The first is expansion along the first row: $\\det A = a_{11}(a_{22}a_{33} - a_{23}a_{32}) - a_{12}(a_{21}a_{33} - a_{23}a_{31}) + a_{13}(a_{21}a_{32} - a_{22}a_{31})$, where the brackets hold the $2 \\times 2$ determinants left after crossing out a row and a column.\n\nThe second way is elimination, and for large matrices it is the only reasonable one. Subtracting a multiple of one row from another is a shear, and it does not change the volume. Swapping two rows changes the orientation, and the determinant changes sign. And the determinant of a triangular matrix equals the product of its diagonal. So the matrix is brought to echelon form, the pivots are multiplied, and the sign is changed as many times as there were swaps.\n\nFinally, the determinant agrees with matrix multiplication: $\\det(AB) = \\det A \\cdot \\det B$. If $B$ scales areas by 3 and $A$ by 2, then “first $B$, then $A$” scales them by 6. For $2 \\times 2$ matrices this equality is proved by direct computation in the workshop of the module. With a sum this does not work: $\\det(A + B)$ is in general not equal to $\\det A + \\det B$.',
      'explain',
      bi('Объём и вычисление', 'Volume and computation'),
    ),
    formula('det-f', '\\det \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc, \\qquad \\det(AB) = \\det A \\cdot \\det B', bi('Площадь образа единичного квадрата со знаком ориентации', 'The area of the image of the unit square, signed by orientation')),
    ...only(
      ['beginner'],
      text(
        'worked',
        'Разберём пример.\n\nНайдём определитель $A = \\begin{pmatrix} 2 & 1 & 0 \\\\ 1 & 3 & 1 \\\\ 0 & 1 & 2 \\end{pmatrix}$ разложением по первой строке.\n\nПервое слагаемое: $2 \\cdot (3 \\cdot 2 - 1 \\cdot 1) = 2 \\cdot 5 = 10$.\n\nВторое берётся со знаком минус: $-1 \\cdot (1 \\cdot 2 - 1 \\cdot 0) = -2$.\n\nТретье равно нулю, потому что $a_{13} = 0$.\n\nИтого $\\det A = 10 - 2 = 8$: матрица увеличивает объёмы в 8 раз и сохраняет ориентацию.',
        'Let us work through an example.\n\nFind the determinant of $A = \\begin{pmatrix} 2 & 1 & 0 \\\\ 1 & 3 & 1 \\\\ 0 & 1 & 2 \\end{pmatrix}$ by expansion along the first row.\n\nThe first term: $2 \\cdot (3 \\cdot 2 - 1 \\cdot 1) = 2 \\cdot 5 = 10$.\n\nThe second comes with a minus sign: $-1 \\cdot (1 \\cdot 2 - 1 \\cdot 0) = -2$.\n\nThe third is zero, because $a_{13} = 0$.\n\nSo $\\det A = 10 - 2 = 8$: the matrix scales volumes by 8 and keeps the orientation.',
      ),
    ),
    check('det-check', [
      mcq(
        `${MOD}.q.det-swap`,
        bi('В матрице 3 × 3 с определителем 5 переставили две строки. Чему равен новый определитель?', 'Two rows of a 3 × 3 matrix with determinant 5 were swapped. What is the new determinant?'),
        options(
          [bi('−5', '−5'), bi('Перестановка строк меняет ориентацию, объём остаётся тем же, а знак меняется.', 'Swapping rows changes the orientation: the volume stays, the sign changes.')],
          [bi('5', '5'), bi('Объём тот же, но ориентация сменилась, поэтому знак другой.', 'The volume is the same, but the orientation has changed, so the sign differs.')],
          [bi('0', '0'), bi('Ноль получился бы, если бы строки совпали; переставленные строки остаются независимыми.', 'Zero would come if the rows coincided; swapped rows stay independent.')],
        ),
        { concepts: ['csmath.determinant'] },
      ),
    ]),
    text('practice-intro', 'Задачи идут с новыми числами при каждой попытке: определители $2 \\times 2$ и $3 \\times 3$, площадь образа прямоугольника и то, как определитель меняется при умножении матрицы на число.', 'The tasks come with new numbers on every attempt: $2 \\times 2$ and $3 \\times 3$ determinants, the area of the image of a rectangle and how the determinant changes when a matrix is multiplied by a number.', 'explain', bi('Задачи', 'Tasks')),
    task({ id: `${MOD}.t.det2`, title: bi('Определитель 2 × 2', 'A 2 × 2 determinant'), prompt: bi('Найдите определитель {A}.', 'Find the determinant of {A}.'), gen: det2g }),
    task({ id: `${MOD}.t.det3`, title: bi('Определитель 3 × 3', 'A 3 × 3 determinant'), prompt: bi('Найдите определитель {A}.', 'Find the determinant of {A}.'), gen: det3g }),
    task({ id: `${MOD}.t.area`, title: bi('Площадь образа', 'The area of the image'), prompt: bi('Прямоугольник со сторонами {w} и {h} преобразовали матрицей {A}. Найдите площадь получившейся фигуры.', 'A rectangle with sides {w} and {h} was transformed by the matrix {A}. Find the area of the resulting shape.'), gen: areaImage }),
    task({ id: `${MOD}.t.scale`, title: bi('Матрица, умноженная на число', 'A matrix times a number'), prompt: bi('Определитель матрицы $A$ размера $3 \\times 3$ равен {d}. Найдите $\\det({k}A)$.', 'The determinant of a $3 \\times 3$ matrix $A$ is {d}. Find $\\det({k}A)$.'), gen: detScale }),
    text(
      'proof-intro',
      'Модель показала, что фигура сплющивается в тот момент, когда стороны ложатся на одну прямую. Соберите доказательство того, что зависимые столбцы дают нулевой определитель. Не забудьте, что кратным может оказаться любой из двух столбцов.',
      'The model showed that the shape squashes at the moment the sides fall on one line. Assemble the proof that dependent columns give a zero determinant. Do not forget that either of the two columns may be the multiple.',
      'explain',
    ),
    proof('det-zero-proof', DET_ZERO, bi('Зависимые столбцы дают нулевой определитель', 'Dependent columns give a zero determinant'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишний оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous one aside.')),
    quiz(
      'exit',
      [
        math(`${MOD}.q.exit-146-det`, bi('Найдите определитель $\\begin{pmatrix} 3 & 2 \\\\ 4 & 1 \\end{pmatrix}$.', 'Find the determinant of $\\begin{pmatrix} 3 & 2 \\\\ 4 & 1 \\end{pmatrix}$.'), { type: 'number', value: '-5', exact: true, mistakes: [{ id: 'plus', answer: '11', why: bi('Произведение побочной диагонали вычитают: 3·1 − 2·4 = −5.', 'The product of the other diagonal is subtracted: 3·1 − 2·4 = −5.') }] }, { concepts: ['csmath.determinant'] }),
        mcq(
          `${MOD}.q.exit-146-neg`,
          bi('Определитель матрицы действия в редакторе равен −2. Что это действие делает с картинкой?', 'The determinant of the matrix of an action in the editor is −2. What does the action do to the picture?'),
          options(
            [bi('Удваивает площадь и переворачивает картинку, как зеркало', 'It doubles the area and turns the picture over like a mirror'), bi('Модуль определителя — коэффициент площади, минус — смена ориентации.', 'The absolute value of the determinant is the area factor, the minus is the change of orientation.')],
            [bi('Уменьшает площадь вдвое', 'It halves the area'), bi('Уменьшение вдвое дало бы определитель ±1/2.', 'Halving would give the determinant ±1/2.')],
            [bi('Его нельзя отменить', 'It cannot be undone'), bi('Отменить нельзя только при нулевом определителе; −2 ≠ 0.', 'Only a zero determinant prevents undoing; −2 ≠ 0.')],
          ),
          { concepts: ['csmath.determinant'] },
        ),
        mcq(
          `${MOD}.q.exit-146-zero`,
          bi('Что из перечисленного не равносильно условию det A = 0 для квадратной матрицы A?', 'Which of the following is not equivalent to det A = 0 for a square matrix A?'),
          options(
            [bi('Все элементы A равны нулю', 'All entries of A are zero'), bi('Это лишь один частный случай: у ((1, 2), (2, 4)) определитель ноль, хотя элементы ненулевые.', 'This is only one special case: ((1, 2), (2, 4)) has determinant zero although its entries are nonzero.')],
            [bi('Столбцы A зависимы', 'The columns of A are dependent'), bi('Это равносильно: зависимые столбцы сплющивают пространство.', 'This is equivalent: dependent columns squash space.')],
            [bi('У A нет обратной матрицы', 'A has no inverse matrix'), bi('Это равносильно: сплющенное пространство не расправить.', 'This is equivalent: squashed space cannot be spread out.')],
          ),
          { concepts: ['csmath.determinant', 'csmath.inverse-matrix'] },
        ),
      ],
      bi('Проверьте себя', 'Check yourself'),
    ),
  ],
};
