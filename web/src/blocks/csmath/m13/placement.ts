// The level check of part 5 (plan §4.1: modules 13–16). The key tasks are
// the ones the plan names: the rank and the kernel of a 3×3 matrix, the
// projection of a vector and the eigenvalues of a 2×2 matrix; three more
// tasks on vectors complete the check. None repeats a lesson or exam task.
// It replaces the interim check that used only module 13
// (build/log-w2-b.md).

import { bi } from '../../../core/i18n';
import type { PlacementTask } from '../../../core/types';
import { math, mcq, options } from '../shared';

export const M13_PLACEMENT: PlacementTask[] = [
  {
    id: 'csmath.p5.rank',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.rank', 'csmath.gaussian-elimination'],
    kind: 'quiz',
    item: math('csmath.p5.rank-q', bi('Найдите ранг матрицы $\\begin{pmatrix} 1 & 2 & 1 \\\\ 2 & 5 & 3 \\\\ 1 & 3 & 2 \\end{pmatrix}$.', 'Find the rank of the matrix $\\begin{pmatrix} 1 & 2 & 1 \\\\ 2 & 5 & 3 \\\\ 1 & 3 & 2 \\end{pmatrix}$.'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('Третья строка равна второй минус первая, поэтому после исключения она обнуляется.', 'The third row equals the second minus the first, so it becomes zero after elimination.') }] }),
  },
  {
    id: 'csmath.p5.kernel',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.null-space', 'csmath.linear-system'],
    kind: 'quiz',
    item: math('csmath.p5.kernel-q', bi('Найдите базис ядра той же матрицы $\\begin{pmatrix} 1 & 2 & 1 \\\\ 2 & 5 & 3 \\\\ 1 & 3 & 2 \\end{pmatrix}$: все решения $Ax = 0$.', 'Find a basis of the kernel of the same matrix $\\begin{pmatrix} 1 & 2 & 1 \\\\ 2 & 5 & 3 \\\\ 1 & 3 & 2 \\end{pmatrix}$: all the solutions of $Ax = 0$.'), { type: 'kernel-basis', matrix: [['1', '2', '1'], ['2', '5', '3'], ['1', '3', '2']], mistakes: [{ id: 'ones', answer: '(1, 1, 1)', why: bi('Первая строка даёт 1 + 2 + 1 = 4 ≠ 0. Из уравнений x + 2y + z = 0 и y + z = 0 получается x = z, y = −z.', 'The first row gives 1 + 2 + 1 = 4 ≠ 0. The equations x + 2y + z = 0 and y + z = 0 give x = z, y = −z.') }] }),
  },
  {
    id: 'csmath.p5.proj',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.projection'],
    kind: 'quiz',
    item: math('csmath.p5.proj-q', bi('Найдите проекцию вектора $b = (3, 3, 0)$ на прямую, натянутую на $a = (2, 1, 2)$.', 'Find the projection of the vector $b = (3, 3, 0)$ onto the line spanned by $a = (2, 1, 2)$.'), { type: 'vector', value: ['2', '1', '2'], mistakes: [{ id: 'no-divide', answer: '(18, 9, 18)', why: bi('Это (a·b)·a без деления на a·a = 9.', 'This is (a·b)·a without dividing by a·a = 9.') }] }),
  },
  {
    id: 'csmath.p5.eig',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.eigenvalue', 'csmath.characteristic-polynomial'],
    kind: 'quiz',
    item: math('csmath.p5.eig-q', bi('Найдите собственные значения матрицы $\\begin{pmatrix} 6 & -2 \\\\ 2 & 1 \\end{pmatrix}$ и запишите их множеством, например {1, 2}.', 'Find the eigenvalues of the matrix $\\begin{pmatrix} 6 & -2 \\\\ 2 & 1 \\end{pmatrix}$ and write them as a set, for example {1, 2}.'), { type: 'set', value: ['2', '5'], mistakes: [{ id: 'diag', answer: '{1, 6}', why: bi('Это диагональ. Характеристический многочлен λ² − 7λ + 10 даёт 2 и 5.', 'This is the diagonal. The characteristic polynomial λ² − 7λ + 10 gives 2 and 5.') }] }),
  },
  {
    id: 'csmath.p5.cos',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.cosine-similarity'],
    kind: 'quiz',
    item: math('csmath.p5.cos-q', bi('Найдите косинусное сходство векторов $(2, 1, 2)$ и $(0, 3, 4)$.', 'Find the cosine similarity of the vectors $(2, 1, 2)$ and $(0, 3, 4)$.'), { type: 'number', value: '11/15', tol: { abs: 1e-3 }, mistakes: [{ id: 'dot', answer: '11', why: bi('11 — скалярное произведение; его делят на произведение длин 3 · 5.', '11 is the dot product; it is divided by the product of the lengths 3 · 5.') }] }),
  },
  {
    id: 'csmath.p5.angle',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.angle-cosine', 'csmath.dot-product'],
    kind: 'quiz',
    item: math('csmath.p5.angle-q', bi('Найдите угол между векторами $(1, 0, 1)$ и $(0, -1, -1)$ в градусах.', 'Find the angle between the vectors $(1, 0, 1)$ and $(0, -1, -1)$ in degrees.'), { type: 'number', value: '120', tol: { abs: 0.5 }, mistakes: [{ id: 'acute', answer: '60', why: bi('Скалярное произведение равно −1, косинус −½, и угол тупой.', 'The dot product is −1, the cosine is −½, and the angle is obtuse.') }] }),
  },
  {
    id: 'csmath.p5.subspace',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.subspace'],
    kind: 'quiz',
    item: mcq(
      'csmath.p5.subspace-q',
      bi('Какое из множеств векторов (x, y, z) — подпространство ℝ³?', 'Which of these sets of vectors (x, y, z) is a subspace of ℝ³?'),
      options(
        [bi('Все векторы с x = 2z', 'All vectors with x = 2z'), bi('Это решения однородного уравнения: ноль в них есть, суммы и кратные не выходят наружу.', 'These are the solutions of a homogeneous equation: zero is among them, and sums and multiples stay inside.')],
        [bi('Все векторы с x + y + z = 1', 'All vectors with x + y + z = 1'), bi('Нулевого вектора здесь нет: 0 + 0 + 0 ≠ 1.', 'There is no zero vector here: 0 + 0 + 0 ≠ 1.')],
        [bi('Все векторы с целыми координатами', 'All vectors with whole coordinates'), bi('Умножение на ½ выводит из этого множества.', 'Multiplying by ½ leads out of this set.')],
      ),
    ),
  },
];
