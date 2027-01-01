// The exam of module 14 (plan §5, module 14). Every task serves goal 9 of the
// course (linear algebra); ExamTask has no field for it, so it is recorded
// here. Critical: a system with a parameter that has infinitely many
// solutions (25) and a basis of the null space (20). Then a matrix product
// or composition (10), an inverse or a rank (10), a determinant or the
// dimensions of the four subspaces (10), a program for the rank (15), and the
// beyond task, the matrix of the mirror image in the line y = kx (10). Every
// slot except the program and the beyond task is a pool of two variants with
// numbers from generators, so a retake gives other tasks.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { codeTask, examTab, math, mathTask } from '../shared';
import { compose2, det3g, dims4, examKernel, examParamSys, examReflect, inverse2, kernel24, matMul2, rank3 } from './problems/matrices';
import { EXAM_RANK } from './tasks';

const E = 'csmath.exam.m14';

const RANK = codeTask(`${E}.rank`, EXAM_RANK, EXAM_RANK.prompt, { weight: 15, concepts: ['csmath.rank', 'csmath.gaussian-elimination', 'csmath.python-calc'] });

export const M14_EXAM: Exam = {
  id: E,
  block: 'csmath',
  title: bi('Экзамен модуля 14', 'Module 14 exam'),
  intro: bi(
    'В экзамене семь заданий. Нужно найти параметры, при которых система имеет бесконечно много решений, найти базис ядра, перемножить матрицы, найти обратную матрицу или ранг, посчитать определитель или размерности подпространств, написать программу для ранга и, в задании за пределами уроков, найти матрицу отражения относительно прямой. Первые два задания критические: без них экзамен не засчитывается, даже если остальные решены. Справочник курса открыт на всё время экзамена.',
    'The exam has seven tasks. You find the parameters at which a system has infinitely many solutions, find a basis of the null space, multiply matrices, find an inverse or a rank, compute a determinant or the dimensions of subspaces, write a program for the rank and, in a task beyond the lessons, find the matrix of the mirror image in a line. The first two tasks are critical: without them the exam does not count even if the others are solved. The course handbook is open for the whole exam.',
  ),
  minutes: 75,
  pass: 0.7,
  allowedDocs: ['csmath-handbook'],
  inTab: examTab([RANK]),
  tasks: [
    mathTask(`${E}.param-sys-a`, math(`${E}.param-sys-a-q`, bi('При каких $a$ и $c$ система {sys} имеет бесконечно много решений? Запишите пару $(a, c)$.', 'For which $a$ and $c$ does the system {sys} have infinitely many solutions? Write the pair $(a, c)$.'), examParamSys, { concepts: ['csmath.linear-system', 'csmath.gaussian-elimination'] }), { weight: 25, critical: true, pool: 'param' }),
    mathTask(`${E}.param-sys-b`, math(`${E}.param-sys-b-q`, bi('Три датчика дают уравнения {sys}, где $a$ и $c$ — настройки третьего датчика. При каких $a$ и $c$ третье уравнение не добавляет ничего нового и решений бесконечно много? Запишите пару $(a, c)$.', 'Three sensors give the equations {sys}, where $a$ and $c$ are the settings of the third sensor. For which $a$ and $c$ does the third equation add nothing new, so that there are infinitely many solutions? Write the pair $(a, c)$.'), examParamSys, { concepts: ['csmath.linear-system', 'csmath.gaussian-elimination'] }), { weight: 25, critical: true, pool: 'param' }),
    mathTask(`${E}.kernel-a`, math(`${E}.kernel-a-q`, bi('Найдите базис ядра матрицы {A} и запишите векторы через запятую, например $(1, 0, 0, 0), (0, 1, 0, 0)$.', 'Find a basis of the null space of the matrix {A} and write the vectors separated by commas, for example $(1, 0, 0, 0), (0, 1, 0, 0)$.'), examKernel, { concepts: ['csmath.null-space', 'csmath.rank'] }), { weight: 20, critical: true, pool: 'kernel' }),
    mathTask(`${E}.kernel-b`, math(`${E}.kernel-b-q`, bi('Найдите базис ядра матрицы {A} и запишите векторы через запятую, например $(1, 0, 0, 0), (0, 1, 0, 0)$.', 'Find a basis of the null space of the matrix {A} and write the vectors separated by commas, for example $(1, 0, 0, 0), (0, 1, 0, 0)$.'), kernel24, { concepts: ['csmath.null-space', 'csmath.rank'] }), { weight: 20, critical: true, pool: 'kernel' }),
    mathTask(`${E}.mul`, math(`${E}.mul-q`, bi('Даны {A} и {B}. Найдите $AB$ и запишите по строкам.', 'Given {A} and {B}. Find $AB$ and write it by rows.'), matMul2, { concepts: ['csmath.matrix-multiplication'] }), { weight: 10, pool: 'product' }),
    mathTask(`${E}.compose`, math(`${E}.compose-q`, bi('Сначала действует отображение с матрицей {F}, затем отображение с матрицей {G}. Найдите матрицу композиции и запишите по строкам.', 'First the map with matrix {F} acts, then the map with matrix {G}. Find the matrix of the composition and write it by rows.'), compose2, { concepts: ['csmath.composition-maps', 'csmath.matrix-multiplication'] }), { weight: 10, pool: 'product' }),
    mathTask(`${E}.inverse`, math(`${E}.inverse-q`, bi('Найдите обратную к {A} и запишите по строкам.', 'Find the inverse of {A} and write it by rows.'), inverse2, { concepts: ['csmath.inverse-matrix'] }), { weight: 10, pool: 'inverse' }),
    mathTask(`${E}.rank3`, math(`${E}.rank3-q`, bi('Найдите ранг матрицы {A}.', 'Find the rank of the matrix {A}.'), rank3, { concepts: ['csmath.rank'] }), { weight: 10, pool: 'inverse' }),
    mathTask(`${E}.det3`, math(`${E}.det3-q`, bi('Найдите определитель {A}.', 'Find the determinant of {A}.'), det3g, { concepts: ['csmath.determinant'] }), { weight: 10, pool: 'det' }),
    mathTask(`${E}.dims`, math(`${E}.dims-q`, bi('Матрица размера ${m} \\times {n}$ имеет ранг {r}. Запишите размерности пространства столбцов, ядра, пространства строк и левого ядра.', 'A matrix of size ${m} \\times {n}$ has rank {r}. Write the dimensions of the column space, the null space, the row space and the left null space.'), dims4, { concepts: ['csmath.four-subspaces'] }), { weight: 10, pool: 'det' }),
    RANK.task,
    mathTask(`${E}.reflect`, math(`${E}.reflect-q`, bi('Найдите матрицу отражения плоскости относительно прямой {line} и запишите её по строкам; дроби допустимы. В уроках была прямая $y = x$; здесь подумайте, куда переходят вектор вдоль прямой и вектор, перпендикулярный ей.', 'Find the matrix of the mirror image of the plane in the line {line} and write it by rows; fractions are allowed. The lessons had the line $y = x$; here think about where a vector along the line and a vector perpendicular to it go.'), examReflect, { concepts: ['csmath.linear-map', 'csmath.matrix'] }), { weight: 10, beyond: true }),
  ],
  explain: [
    {
      id: `${E}.explain-order`,
      prompt: bi('Редактор сначала повернул картинку, а потом растянул её. Объясните, почему эти действия нельзя переставить и в каком порядке их нужно отменять.', 'The editor first turned a picture and then stretched it. Explain why these actions cannot be swapped and in which order they must be undone.'),
      keyPoints: [
        bi('Два действия подряд записываются произведением SR, где первое действие стоит справа.', 'Two actions in a row are written as the product SR, where the first action stands on the right.'),
        bi('Умножение матриц в общем случае не перестановочно: SR ≠ RS, растяжение повёрнутой картинки и поворот растянутой дают разные результаты.', 'Matrix multiplication does not commute in general: SR ≠ RS, stretching a turned picture and turning a stretched one give different results.'),
        bi('Отменять нужно в обратном порядке: (SR)⁻¹ = R⁻¹S⁻¹, сначала отменить растяжение, потом поворот.', 'They must be undone in reverse order: (SR)⁻¹ = R⁻¹S⁻¹, first undo the stretch, then the turn.'),
      ],
    },
  ],
};

export const M14_EXAMS: Exam[] = [M14_EXAM];
