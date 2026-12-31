// Practice lessons of module 14: the problems book (generated tasks that mix
// the lessons and end with three «find the error» arguments), the proof
// workshop, the lab «Метод Гаусса» on plain Python lists and the closing
// lesson with the module quiz, the answers to the working problems and the
// way to the exam.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { S, both } from '../sources';
import { M13 } from '../m13/kit';
import { M14 } from './kit';
import { M14_EXAM } from './exam';
import { areaImage, colImage, compose2, det2g, det3g, detScale, dims4, inColSpace, inverse2, kernel24, luMult, matMul2, matMul23, matVec3, noSolParam, rank3, singularParam, solve3 } from './problems/matrices';
import { COMP_LINEAR, DET_PRODUCT, FIND_CANCEL, FIND_DET_SUM, FIND_INV_ORDER, FIND_SQUARE, KERNEL_SUBSPACE, RANK_THEOREM } from './proofs';
import { LAB_GAUSS_BEGINNER, LAB_GAUSS_EXPERIENCED } from './tasks';

const MOD = 'csmath.m14';

const gen = (id: string, title: Bi, prompt: Bi, g: MathGenerator): Section => task({ id: `${MOD}.p.${id}`, title, prompt, gen: g });

// ── problems book ──

export const PROBLEMS: Lesson = {
  id: 'csmath.m14.problems',
  block: 'csmath',
  title: bi('Задачник модуля 14', 'Problems book of module 14'),
  summary: bi(
    'Восемнадцать задач на матрицы вперемешку: умножение на вектор и друг на друга, системы и метод Гаусса, обратная матрица и ранг, ядро и размерности, определители, а в конце три чужих рассуждения с ошибкой. Числа в каждой задаче меняются при каждой новой попытке.',
    'Eighteen mixed problems on matrices: multiplying by a vector and by each other, systems and elimination, the inverse and the rank, the null space and dimensions, determinants, and at the end three arguments by someone else with an error. The numbers of each problem change with every new attempt.',
  ),
  introduces: [],
  uses: ['csmath.matrix-vector', 'csmath.matrix-multiplication', 'csmath.composition-maps', 'csmath.linear-system', 'csmath.gaussian-elimination', 'csmath.lu', 'csmath.inverse-matrix', 'csmath.rank', 'csmath.null-space', 'csmath.column-space', 'csmath.four-subspaces', 'csmath.determinant'],
  tier: 'core',
  minutes: 70,
  math: true,
  sources: both(M14.strang),
  sections: [
    text(
      'intro',
      'Задачи идут не по урокам, а вперемешку, потому что так их проще запомнить надолго: каждый раз приходится сначала понять, какой инструмент нужен. Первые задачи решаются в одно действие, дальше действий становится больше, а последние три просят найти ошибку в чужом рассуждении. Векторы записывайте в круглых скобках через запятую, например $(1, -2, 3)$, а матрицы — по строкам, например $(1, 2), (3, 4)$. Если задача не получается, кнопка «Другой вариант» даёт те же шаги с другими числами.',
      'The problems do not follow the lessons but come mixed together, because that makes them easier to remember for long: each time you first have to see which tool is needed. The first problems take one step, then the steps multiply, and the last three ask you to find the error in someone else’s argument. Write vectors in round brackets separated by commas, for example $(1, -2, 3)$, and matrices by rows, for example $(1, 2), (3, 4)$. If a problem does not work out, the “Another variant” button gives the same steps with other numbers.',
      'explain',
    ),
    gen('det2', bi('Определитель 2 × 2', 'A 2 × 2 determinant'), bi('Найдите определитель {A}.', 'Find the determinant of {A}.'), det2g),
    gen('col-image', bi('Образ точки', 'The image of a point'), bi('Линейное отображение переводит $\\hat\\imath$ в {u}, а $\\hat\\jmath$ в {w}. Куда оно переводит точку {x}?', 'A linear map sends $\\hat\\imath$ to {u} and $\\hat\\jmath$ to {w}. Where does it send the point {x}?'), colImage),
    gen('mat-vec', bi('Матрица на вектор', 'A matrix times a vector'), bi('Даны {A} и {v}. Найдите $Av$.', 'Given {A} and {v}. Find $Av$.'), matVec3),
    gen('dims', bi('Четыре размерности', 'Four dimensions'), bi('Матрица размера ${m} \\times {n}$ имеет ранг {r}. Запишите размерности пространства столбцов, ядра, пространства строк и левого ядра.', 'A matrix of size ${m} \\times {n}$ has rank {r}. Write the dimensions of the column space, the null space, the row space and the left null space.'), dims4),
    gen('mul2', bi('Произведение матриц', 'A matrix product'), bi('Даны {A} и {B}. Найдите $AB$.', 'Given {A} and {B}. Find $AB$.'), matMul2),
    gen('det-scale', bi('Определитель кратной матрицы', 'The determinant of a multiple'), bi('Определитель матрицы $A$ размера $3 \\times 3$ равен {d}. Найдите $\\det({k}A)$.', 'The determinant of a $3 \\times 3$ matrix $A$ is {d}. Find $\\det({k}A)$.'), detScale),
    gen('compose', bi('Порядок композиции', 'The order of a composition'), bi('Сначала действует отображение с матрицей {F}, затем отображение с матрицей {G}. Найдите матрицу композиции.', 'First the map with matrix {F} acts, then the map with matrix {G}. Find the matrix of the composition.'), compose2),
    gen('inverse', bi('Обратная матрица', 'An inverse matrix'), bi('Найдите обратную к {A}.', 'Find the inverse of {A}.'), inverse2),
    gen('mul23', bi('Прямоугольные матрицы', 'Rectangular matrices'), bi('Даны {A} и {B}. Найдите $AB$.', 'Given {A} and {B}. Find $AB$.'), matMul23),
    gen('lu', bi('Множители LU', 'The LU multipliers'), bi('Для {A} найдите множители первого шага исключения $l_{21}$ и $l_{31}$ и запишите пару.', 'For {A} find the multipliers of the first elimination step $l_{21}$ and $l_{31}$ and write the pair.'), luMult),
    gen('area', bi('Площадь образа', 'The area of an image'), bi('Прямоугольник со сторонами {w} и {h} преобразовали матрицей {A}. Найдите площадь получившейся фигуры.', 'A rectangle with sides {w} and {h} was transformed by the matrix {A}. Find the area of the resulting shape.'), areaImage),
    gen('singular', bi('Вырожденная матрица', 'A singular matrix'), bi('При каком $k$ матрица {A} вырождена?', 'For which $k$ is the matrix {A} singular?'), singularParam),
    gen('rank', bi('Ранг', 'The rank'), bi('Найдите ранг матрицы {A}.', 'Find the rank of the matrix {A}.'), rank3),
    gen('solve3', bi('Система трёх уравнений', 'A system of three equations'), bi('Решите систему {sys} и запишите тройку $(x, y, z)$.', 'Solve the system {sys} and write the triple $(x, y, z)$.'), solve3),
    gen('no-sol', bi('Параметр без решений', 'A parameter without solutions'), bi('При каком значении $a$ система {sys} не имеет решений?', 'For which value of $a$ does the system {sys} have no solutions?'), noSolParam),
    gen('det3', bi('Определитель 3 × 3', 'A 3 × 3 determinant'), bi('Найдите определитель {A}.', 'Find the determinant of {A}.'), det3g),
    gen('col-space', bi('Разрешимость', 'Solvability'), bi('Даны {A} и {b}. При каком $z$ система $Ax = b$ разрешима?', 'Given {A} and {b}. For which $z$ is the system $Ax = b$ solvable?'), inColSpace),
    gen('kernel', bi('Базис ядра', 'A basis of the null space'), bi('Найдите базис ядра матрицы {A} и запишите векторы через запятую.', 'Find a basis of the null space of the matrix {A} and write the vectors separated by commas.'), kernel24),
    text('errors-intro', 'Последние три задачи — чужие рассуждения с ошибкой. Найдите первый неверный шаг и объясните, что в нём не так: выберите причину из списка или напишите своими словами.', 'The last three problems are someone else’s arguments with an error. Find the first wrong step and explain what is wrong with it: pick a reason from the list or write it in your own words.', 'explain'),
    proof('err-cancel', FIND_CANCEL, bi('Найдите ошибку: сокращение в AB = AC', 'Find the error: cancelling in AB = AC')),
    proof('err-det-sum', FIND_DET_SUM, bi('Найдите ошибку: определитель суммы', 'Find the error: the determinant of a sum')),
    proof('err-square', FIND_SQUARE, bi('Найдите ошибку: квадрат суммы матриц', 'Find the error: the square of a sum of matrices')),
  ],
};

// ── proof workshop ──

export const PROOFS: Lesson = {
  id: 'csmath.m14.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 14', 'Proof workshop of module 14'),
  summary: bi(
    'Пять доказательств модуля: композиция линейных отображений линейна, ядро — подпространство, теорема о ранге для ступенчатой матрицы, определитель произведения и поиск ошибки в том, как отменить два действия редактора.',
    'Five proofs of the module: a composition of linear maps is linear, the null space is a subspace, the rank theorem for an echelon matrix, the determinant of a product, and finding the error in how to undo two actions of the editor.',
  ),
  introduces: [],
  uses: ['csmath.linear-map', 'csmath.composition-maps', 'csmath.null-space', 'csmath.subspace', 'csmath.rank', 'csmath.determinant', 'csmath.matrix-multiplication', 'csmath.inverse-matrix'],
  tier: 'core',
  minutes: 50,
  math: true,
  sources: both(M14.strang, S.proofBlocks),
  sections: [
    text(
      'intro',
      'Доказательства идут от простых к сложным. В первых двух нужно проверить определения, линейности и подпространства, на новых объектах. Третье сводит теорему о ранге к одному примеру ступенчатой матрицы, где все рассуждения видны целиком. Четвёртое доказывает формулу для определителя произведения прямым вычислением, а пятое предлагает найти ошибку в рассуждении о том, в каком порядке отменять действия редактора.',
      'The proofs go from simple to hard. In the first two you check definitions, of linearity and of a subspace, on new objects. The third reduces the rank theorem to one example of an echelon matrix, where the whole argument is visible. The fourth proves the formula for the determinant of a product by direct computation, and the fifth asks you to find the error in an argument about the order in which to undo the editor’s actions.',
      'explain',
    ),
    proof('comp-linear', COMP_LINEAR, bi('Композиция линейных отображений линейна', 'A composition of linear maps is linear'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    proof('kernel-subspace', KERNEL_SUBSPACE, bi('Ядро — подпространство', 'The null space is a subspace'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    proof('rank-theorem', RANK_THEOREM, bi('Теорема о ранге на ступенчатой матрице', 'The rank theorem on an echelon matrix'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    proof('det-product', DET_PRODUCT, bi('det(AB) = det A · det B', 'det(AB) = det A · det B'), bi('Перетащите нужные блоки в доказательство в правильном порядке; лишние оставьте в стороне.', 'Drag the needed blocks into the proof in the right order; leave the superfluous ones aside.')),
    proof('err-inv-order', FIND_INV_ORDER, bi('Найдите ошибку: как отменить поворот и растяжение', 'Find the error: how to undo a turn and a stretch')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m14.lab-gauss',
  block: 'csmath',
  title: bi('Лабораторная: метод Гаусса', 'Lab: Gaussian elimination'),
  summary: bi(
    'Вы пишете на Python решение системы методом Гаусса на обычных списках, с перестановкой строк по наибольшему коэффициенту и проверкой вырожденности. Проверка сравнивает вашу функцию с эталоном на примерах, на скрытых трудных системах и на сорока случайных.',
    'You write in Python the solution of a system by Gaussian elimination on plain lists, with swapping rows by the largest coefficient and a check for singularity. The check compares your function with a reference on examples, on hidden hard systems and on forty random ones.',
  ),
  introduces: [],
  uses: ['csmath.gaussian-elimination', 'csmath.linear-system', 'csmath.inverse-matrix', 'csmath.python-calc'],
  tier: 'core',
  minutes: 50,
  math: true,
  sources: both(M14.strang, S.pythonTutorial),
  sections: [
    text(
      'task',
      'В уроке о методе Гаусса ведущий элемент меняли, только когда он оказывался нулём. На бумаге этого хватает, а в программе нет. Компьютер хранит числа с ограниченной точностью, и деление на очень маленький ведущий элемент даёт огромный множитель, после которого ошибки округления съедают весь ответ. Например, в системе $10^{-20} x + y = 1$, $x + y = 2$ решение близко к $(1; 1)$, но программа, которая делит на $10^{-20}$, получит $x = 0$.\n\nЗащита простая: в каждом столбце выбирать ведущим элементом наибольший по модулю коэффициент среди строк, которые ещё не обработаны, и переставлять его строку наверх. Этот приём называют выбором главного элемента. Напишите функцию `solve(A, b)` с таким выбором: она приводит систему к ступенчатому виду, решает её снизу вверх и возвращает `None`, если матрица вырождена.',
      'In the lesson on elimination the pivot was changed only when it turned out to be zero. On paper this is enough, in a program it is not. A computer stores numbers with limited precision, and dividing by a very small pivot gives a huge multiplier, after which rounding errors eat up the whole answer. For example, in the system $10^{-20} x + y = 1$, $x + y = 2$ the solution is close to $(1, 1)$, but a program that divides by $10^{-20}$ gets $x = 0$.\n\nThe defence is simple: in every column choose as the pivot the coefficient largest in absolute value among the rows not yet processed, and swap its row to the top. This technique is called partial pivoting. Write a function `solve(A, b)` with this choice: it brings the system to echelon form, solves it from the bottom up and returns `None` if the matrix is singular.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает функцию на примерах, на скрытых системах и на сорока случайных системах и показывает первую, на которой ответ разошёлся с эталоном. Перед запуском проверка читает синтаксическое дерево программы и не принимает решение без циклов или с импортом numpy, scipy, fractions или decimal.',
      'The “Run” button runs the code, and “Check” runs the function on examples, on hidden systems and on forty random systems and shows the first one on which the answer differs from the reference. Before running, the check reads the syntax tree of the program and does not accept a solution without loops or one that imports numpy, scipy, fractions or decimal.',
    ),
    code('gauss-b', LAB_GAUSS_BEGINNER, { levels: ['beginner'] }),
    code('gauss-x', LAB_GAUSS_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Посмотрите, что ловит скрытая проверка. Система с коэффициентом $10^{-20}$ отсекает решение без выбора главного элемента. Системы $x + y = 1$, $2x + 2y = 3$ и $x + y = 1$, $2x + 2y = 2$ вырождены: у первой решений нет, у второй их бесконечно много, и в обоих случаях правильный ответ — `None`. Система с нулём в левом верхнем углу проверяет, что перестановка строк вообще есть. Ту же функцию с небольшими изменениями можно использовать, чтобы найти обратную матрицу: решить $n$ систем $Ax = e_i$ со столбцами единичной матрицы в правой части.',
      'Look at what the hidden check catches. The system with the coefficient $10^{-20}$ rejects a solution without partial pivoting. The systems $x + y = 1$, $2x + 2y = 3$ and $x + y = 1$, $2x + 2y = 2$ are singular: the first has no solutions, the second infinitely many, and in both cases the right answer is `None`. The system with a zero in the top left corner checks that row swapping exists at all. With small changes the same function can find an inverse matrix: solve $n$ systems $Ax = e_i$ with the columns of the identity matrix on the right.',
      'explain',
      bi('Что проверяет проверка', 'What the check checks'),
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m14.final',
  block: 'csmath',
  title: bi('Итоги модуля 14', 'Summary of module 14'),
  summary: bi('Ответы на рабочие задачи модуля, пять вопросов на весь модуль и переход к экзамену.', 'The answers to the working problems of the module, five questions on the whole module and the way to the exam.'),
  introduces: [],
  uses: ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-multiplication', 'csmath.composition-maps', 'csmath.gaussian-elimination', 'csmath.inverse-matrix', 'csmath.rank', 'csmath.null-space', 'csmath.four-subspaces', 'csmath.determinant'],
  tier: 'core',
  minutes: 15,
  math: true,
  sources: both(M14.strang, M13.essence),
  sections: [
    text(
      'recap',
      'Модуль начался с двух задач. Первая — графический редактор, которому нужно одной таблицей описать поворот, растяжение и их сочетания. Ответ на неё — матрица, столбцы которой показывают, куда переходят $\\hat\\imath$ и $\\hat\\jmath$. Четырёх чисел хватает потому, что преобразование сохраняет сетку, и образ любой точки собирается из образов базиса. Два действия подряд — это произведение матриц, и «повернуть, потом растянуть» записывается как $SR = \\begin{pmatrix} 0 & -2 \\\\ 1 & 0 \\end{pmatrix}$, а в обратном порядке получается другая матрица $RS$. Отменять действия нужно в обратном порядке: $(SR)^{-1} = R^{-1}S^{-1}$, сначала сжать, потом повернуть назад. А эффект, у которого определитель равен нулю, отменить нельзя вовсе.\n\nВторая задача — нагрузка трёх серверов. Метод Гаусса дал ответ $(1; 2; 3)$, а если бы данные противоречили друг другу, последняя строка показала бы $0 = c$. Четыре подпространства объяснили, как устроены решения в общем случае: одно частное решение плюс любой вектор ядра. Пять вопросов ниже проверяют весь модуль, а после них можно переходить к экзамену.',
      'The module began with two problems. The first was a picture editor that has to describe a turn, a stretch and their combinations with one table. The answer is a matrix whose columns show where $\\hat\\imath$ and $\\hat\\jmath$ go. Four numbers are enough because the map keeps the grid, and the image of any point is assembled from the images of the basis. Two actions in a row are a product of matrices, and “turn, then stretch” is written $SR = \\begin{pmatrix} 0 & -2 \\\\ 1 & 0 \\end{pmatrix}$, while the reverse order gives another matrix, $RS$. Actions have to be undone in reverse order: $(SR)^{-1} = R^{-1}S^{-1}$, first shrink, then turn back. And an effect whose determinant is zero cannot be undone at all.\n\nThe second problem was the load of three servers. Elimination gave the answer $(1, 2, 3)$, and had the data contradicted each other, the last row would have shown $0 = c$. The four subspaces explained what solutions look like in general: one particular solution plus any vector of the null space. The five questions below check the whole module, and after them you can go on to the exam.',
      'review',
    ),
    quiz('final-quiz', [
      math(`${MOD}.f.editor`, bi('Редактор отражает картинку относительно оси $x$ (матрица $M = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$), а затем растягивает её втрое по вертикали ($S = \\begin{pmatrix} 1 & 0 \\\\ 0 & 3 \\end{pmatrix}$). Во сколько раз со знаком меняется площадь картинки? Найдите определитель матрицы общего действия.', 'The editor mirrors the picture in the $x$ axis (the matrix $M = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$) and then stretches it three times vertically ($S = \\begin{pmatrix} 1 & 0 \\\\ 0 & 3 \\end{pmatrix}$). By what signed factor does the area of the picture change? Find the determinant of the matrix of the total action.'), { type: 'number', value: '-3', exact: true, mistakes: [{ id: 'abs', answer: '3', why: bi('Площадь растёт втрое, но отражение меняет ориентацию: det(SM) = 3 · (−1) = −3.', 'The area triples, but the mirror image changes the orientation: det(SM) = 3 · (−1) = −3.') }] }, { concepts: ['csmath.determinant', 'csmath.matrix-multiplication'] }),
      mcq(
        `${MOD}.f.order`,
        bi('Картинку повернули матрицей $R$, а потом растянули матрицей $S$. Какая матрица вернёт её в исходное положение?', 'A picture was turned with the matrix $R$ and then stretched with the matrix $S$. Which matrix brings it back to where it was?'),
        options(
          [bi('R⁻¹S⁻¹', 'R⁻¹S⁻¹'), bi('Действие записано как SR, и его отменяют в обратном порядке: сначала S⁻¹, потом R⁻¹.', 'The action is written SR, and it is undone in reverse order: first S⁻¹, then R⁻¹.')],
          [bi('S⁻¹R⁻¹', 'S⁻¹R⁻¹'), bi('Эта матрица сначала отменяет поворот, который был сделан первым, а растяжение отменяет уже после.', 'This matrix first undoes the turn, which was done first, and only then the stretch.')],
          [bi('RS', 'RS'), bi('Это те же действия в другом порядке, они ничего не отменяют.', 'These are the same actions in another order; they undo nothing.')],
        ),
        { concepts: ['csmath.inverse-matrix', 'csmath.composition-maps'] },
      ),
      math(`${MOD}.f.solve`, bi('Решите систему $x + 2y = 7$, $3x - y = 0$ и запишите пару $(x, y)$.', 'Solve the system $x + 2y = 7$, $3x - y = 0$ and write the pair $(x, y)$.'), { type: 'tuple', value: ['1', '3'], mistakes: [{ id: 'swap', answer: '(3, 1)', why: bi('Проверьте второе уравнение: 3 · 3 − 1 ≠ 0. Из него y = 3x.', 'Check the second equation: 3 · 3 − 1 ≠ 0. It gives y = 3x.') }] }, { concepts: ['csmath.gaussian-elimination'] }),
      mcq(
        `${MOD}.f.many`,
        bi('Матрица $A$ размера $3 \\times 3$ имеет ранг 2. Что можно сказать о системе $Ax = b$?', 'A $3 \\times 3$ matrix $A$ has rank 2. What can be said about the system $Ax = b$?'),
        options(
          [bi('У неё либо нет решений, либо их бесконечно много', 'It has either no solutions or infinitely many'), bi('Ядро — прямая, поэтому решение, если оно есть, не одно; а b вне плоскости столбцов даёт 0 = c.', 'The null space is a line, so a solution, if there is one, is not unique; and b outside the plane of the columns gives 0 = c.')],
          [bi('У неё всегда единственное решение', 'It always has a unique solution'), bi('Одно решение бывает только при ранге 3: тогда ядро состоит из нуля.', 'A unique solution happens only at rank 3: then the null space is zero.')],
          [bi('У неё всегда есть решения', 'It always has solutions'), bi('Выходы заполняют только плоскость, и b вне неё не получить.', 'The outputs fill only a plane, and b outside it cannot be produced.')],
        ),
        { concepts: ['csmath.rank', 'csmath.null-space'] },
      ),
      math(`${MOD}.f.det`, bi('Найдите определитель $\\begin{pmatrix} 1 & 2 & 0 \\\\ 0 & 1 & 3 \\\\ 2 & 0 & 1 \\end{pmatrix}$.', 'Find the determinant of $\\begin{pmatrix} 1 & 2 & 0 \\\\ 0 & 1 & 3 \\\\ 2 & 0 & 1 \\end{pmatrix}$.'), { type: 'number', value: '13', exact: true, mistakes: [{ id: 'sign', answer: '-11', why: bi('Второе слагаемое разложения берётся со знаком минус: 1·(1 − 0) − 2·(0 − 6) + 0 = 13.', 'The second term of the expansion has a minus sign: 1·(1 − 0) − 2·(0 − 6) + 0 = 13.') }] }, { concepts: ['csmath.determinant'] }),
    ]),
    toExam('to-exam', M14_EXAM.id, 'Экзамен модуля проверяет, умеете ли вы решать систему с параметром и находить базис ядра: это критические задания. Кроме них в экзамене произведение матриц, обратная матрица или ранг, определитель или размерности подпространств, программа для ранга и задание за пределами уроков. Справочник курса открыт.', 'The module exam checks whether you can solve a system with a parameter and find a basis of the null space: these are the critical tasks. Besides them the exam has a matrix product, an inverse or a rank, a determinant or the dimensions of subspaces, a program for the rank and a task beyond the lessons. The course handbook is open.'),
  ],
};
