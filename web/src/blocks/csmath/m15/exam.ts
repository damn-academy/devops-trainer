// The exam of module 15 (plan §5, module 15). Every task serves goal 9 of the
// course (linear algebra); ExamTask has no field for it, so it is recorded
// here. Critical: the least-squares solution of an inconsistent system (25)
// and the matrix of the projection onto a line (20). Then a projection onto a
// line or a Gram–Schmidt step (10), fitting a line or a parabola (10), a
// program for the projection matrix (15), the QR decomposition (10) and the
// beyond task, fitting a circle to four points as a linear least-squares
// problem (10). Every slot except the program and the beyond task is a pool
// of two variants with numbers from generators, so a retake gives other tasks.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { codeTask, examTab, math, mathTask } from '../shared';
import { examCircle, examLs, examProjMat, gsStep, lsLine4, lsSystem3, orthoCoords, parabola5, projLine3, projMatLine, qrR } from './problems/least-squares';
import { EXAM_PROJ } from './tasks';

const E = 'csmath.exam.m15';

const PROJ = codeTask(`${E}.proj-matrix`, EXAM_PROJ, EXAM_PROJ.prompt, { weight: 15, concepts: ['csmath.projection', 'csmath.python-calc'] });

export const M15_EXAM: Exam = {
  id: E,
  block: 'csmath',
  title: bi('Экзамен модуля 15', 'Module 15 exam'),
  intro: bi(
    'В экзамене семь заданий. Нужно решить несовместную систему методом наименьших квадратов, построить матрицу проекции на прямую, найти проекцию или остаток процесса Грама — Шмидта, подогнать прямую или параболу к точкам, найти матрицу R разложения QR, написать программу для матрицы проекции и, в задании за пределами уроков, подобрать окружность по точкам. Первые два задания критические: без них экзамен не засчитывается, даже если остальные решены. Справочник курса открыт на всё время экзамена.',
    'The exam has seven tasks. You solve an inconsistent system by least squares, build the matrix of the projection onto a line, find a projection or the rest of a Gram–Schmidt step, fit a line or a parabola to points, find the matrix R of a QR decomposition, write a program for the projection matrix and, in a task beyond the lessons, fit a circle to points. The first two tasks are critical: without them the exam does not count even if the others are solved. The course handbook is open for the whole exam.',
  ),
  minutes: 75,
  pass: 0.7,
  allowedDocs: ['csmath-handbook'],
  inTab: examTab([PROJ]),
  tasks: [
    mathTask(`${E}.ls-a`, math(`${E}.ls-a-q`, bi('Система $Ax = b$ с {A} и {b} не имеет решения. Найдите её решение по методу наименьших квадратов.', 'The system $Ax = b$ with {A} and {b} has no solution. Find its least-squares solution.'), examLs, { concepts: ['csmath.least-squares', 'csmath.normal-equations'] }), { weight: 25, critical: true, pool: 'ls' }),
    mathTask(`${E}.ls-b`, math(`${E}.ls-b-q`, bi('Три датчика дают несовместные уравнения $Ax = b$ с {A} и {b}. Найдите $x$, при котором сумма квадратов невязок наименьшая.', 'Three sensors give the inconsistent equations $Ax = b$ with {A} and {b}. Find the $x$ with the least sum of squared residuals.'), lsSystem3, { concepts: ['csmath.least-squares', 'csmath.normal-equations'] }), { weight: 25, critical: true, pool: 'ls' }),
    mathTask(`${E}.proj-mat-a`, math(`${E}.proj-mat-a-q`, bi('Найдите матрицу проекции на прямую, натянутую на {a}, и запишите её по строкам.', 'Find the matrix of the projection onto the line spanned by {a} and write it by rows.'), examProjMat, { concepts: ['csmath.projection'] }), { weight: 20, critical: true, pool: 'proj-mat' }),
    mathTask(`${E}.proj-mat-b`, math(`${E}.proj-mat-b-q`, bi('Камера проецирует точки плоскости на прямую, натянутую на {a}. Найдите матрицу этой проекции и запишите её по строкам.', 'A camera projects the points of the plane onto the line spanned by {a}. Find the matrix of this projection and write it by rows.'), projMatLine, { concepts: ['csmath.projection'] }), { weight: 20, critical: true, pool: 'proj-mat' }),
    mathTask(`${E}.proj`, math(`${E}.proj-q`, bi('Даны {a} и {b}. Найдите проекцию $b$ на прямую, натянутую на $a$.', 'Given {a} and {b}. Find the projection of $b$ onto the line spanned by $a$.'), projLine3, { concepts: ['csmath.projection'] }), { weight: 10, pool: 'shadow' }),
    mathTask(`${E}.gs`, math(`${E}.gs-q`, bi('Даны {a1} и {a2}. Найдите остаток $w_2$ процесса Грама — Шмидта, перпендикулярный $a_1$.', 'Given {a1} and {a2}. Find the rest $w_2$ of the Gram–Schmidt process, perpendicular to $a_1$.'), gsStep, { concepts: ['csmath.gram-schmidt'] }), { weight: 10, pool: 'shadow' }),
    mathTask(`${E}.line`, math(`${E}.line-q`, bi('Найдите прямую $y = c + d t$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите пару $(c, d)$.', 'Find the line $y = c + d t$ that is best by least squares for the points {pts}, and write the pair $(c, d)$.'), lsLine4, { concepts: ['csmath.least-squares', 'csmath.regression-as-projection'] }), { weight: 10, pool: 'fit' }),
    mathTask(`${E}.parabola`, math(`${E}.parabola-q`, bi('Найдите параболу $y = c + d t + e t^2$, наилучшую по методу наименьших квадратов для точек {pts}, и запишите тройку $(c, d, e)$.', 'Find the parabola $y = c + d t + e t^2$ that is best by least squares for the points {pts}, and write the triple $(c, d, e)$.'), parabola5, { concepts: ['csmath.least-squares', 'csmath.regression-as-projection'] }), { weight: 10, pool: 'fit' }),
    mathTask(`${E}.qr`, math(`${E}.qr-q`, bi('Найдите верхнюю треугольную матрицу $R$ с положительной диагональю в разложении $A = QR$ для {A} и запишите её по строкам.', 'Find the upper triangular matrix $R$ with a positive diagonal in the decomposition $A = QR$ for {A} and write it by rows.'), qrR, { concepts: ['csmath.qr'] }), { weight: 10, pool: 'qr' }),
    mathTask(`${E}.coords`, math(`${E}.coords-q`, bi('Даны ортонормированный базис {q1}, {q2} и вектор {b}. Найдите координаты $b$ в этом базисе.', 'Given the orthonormal basis {q1}, {q2} and the vector {b}. Find the coordinates of $b$ in this basis.'), orthoCoords, { concepts: ['csmath.orthonormal-basis'] }), { weight: 10, pool: 'qr' }),
    PROJ.task,
    mathTask(`${E}.circle`, math(`${E}.circle-q`, bi('Окружность $x^2 + y^2 + Dx + Ey + F = 0$ нужно подобрать по точкам {pts}, которые лежат на ней не точно. Уравнение линейно по $D$, $E$, $F$: каждая точка даёт строку $D x_i + E y_i + F = -(x_i^2 + y_i^2)$. Найдите решение по методу наименьших квадратов и запишите тройку $(D, E, F)$.', 'A circle $x^2 + y^2 + Dx + Ey + F = 0$ must be fitted to the points {pts}, which do not lie on it exactly. The equation is linear in $D$, $E$, $F$: each point gives the row $D x_i + E y_i + F = -(x_i^2 + y_i^2)$. Find the least-squares solution and write the triple $(D, E, F)$.'), examCircle, { concepts: ['csmath.least-squares', 'csmath.regression-as-projection'] }), { weight: 10, beyond: true }),
  ],
  explain: [
    {
      id: `${E}.explain-perp`,
      prompt: bi('Объясните, почему наилучшая по методу наименьших квадратов прямая через замеры находится из уравнений $A^T A \\hat x = A^T b$, а не подбором.', 'Explain why the best least-squares line through measurements is found from the equations $A^T A \\hat x = A^T b$ rather than by trial.'),
      keyPoints: [
        bi('Сумма квадратов остатков — квадрат длины вектора ошибки b − Ax, а векторы Ax заполняют пространство столбцов A.', 'The sum of squared residuals is the squared length of the error vector b − Ax, and the vectors Ax fill the column space of A.'),
        bi('Ближайшая к b точка пространства столбцов — проекция, и у неё ошибка перпендикулярна каждому столбцу.', 'The point of the column space closest to b is the projection, and its error is perpendicular to every column.'),
        bi('Перпендикулярность всем столбцам записывается как Aᵀ(b − Ax̂) = 0, то есть AᵀAx̂ = Aᵀb: это система с единственным решением при независимых столбцах.', 'Perpendicularity to all the columns is written as Aᵀ(b − Ax̂) = 0, that is, AᵀAx̂ = Aᵀb: a system with a unique solution when the columns are independent.'),
      ],
    },
  ],
};

export const M15_EXAMS: Exam[] = [M15_EXAM];
