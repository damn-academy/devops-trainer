// The level check of part 5 (plan §4.1), interim version: while only module
// 13 of the part is built, the check uses its tasks, two of them key (the
// coefficients of a vector in the span of two others and cosine similarity).
// The full check with the key tasks of the plan (rank and the solutions of a
// 3×3 system, a projection, the eigenvalues of a 2×2 matrix) replaces it when
// lessons 16.x are built (build/log-w2-b.md). The tasks are new: none repeats
// a lesson or exam task.

import { bi } from '../../../core/i18n';
import type { PlacementTask } from '../../../core/types';
import { math, mcq, options } from '../shared';

export const M13_PLACEMENT: PlacementTask[] = [
  {
    id: 'csmath.p5.span-coef',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.span', 'csmath.linear-combination'],
    kind: 'quiz',
    item: math('csmath.p5.span-coef-q', bi('Вектор $(1, 7, 3)$ лежит в оболочке векторов $(1, 1, 0)$ и $(0, 2, 1)$. Найдите коэффициенты $a$ и $b$, для которых $a(1, 1, 0) + b(0, 2, 1) = (1, 7, 3)$, и запишите пару $(a, b)$.', 'The vector $(1, 7, 3)$ lies in the span of the vectors $(1, 1, 0)$ and $(0, 2, 1)$. Find the coefficients $a$ and $b$ with $a(1, 1, 0) + b(0, 2, 1) = (1, 7, 3)$ and write the pair $(a, b)$.'), { type: 'tuple', value: ['1', '3'], mistakes: [{ id: 'swap', answer: '(3, 1)', why: bi('Первой идёт коэффициент при $(1, 1, 0)$; он равен первой координате, 1.', 'The coefficient of $(1, 1, 0)$ comes first; it equals the first coordinate, 1.') }] }),
  },
  {
    id: 'csmath.p5.cos',
    level: 'intermediate',
    key: true,
    concepts: ['csmath.cosine-similarity'],
    kind: 'quiz',
    item: math('csmath.p5.cos-q', bi('Найдите косинусное сходство векторов $(2, 1, 2)$ и $(0, 3, 4)$.', 'Find the cosine similarity of the vectors $(2, 1, 2)$ and $(0, 3, 4)$.'), { type: 'number', value: '11/15', tol: { abs: 1e-3 }, mistakes: [{ id: 'dot', answer: '11', why: bi('11 — скалярное произведение; его делят на произведение длин 3 · 5.', '11 is the dot product; it is divided by the product of the lengths 3 · 5.') }] }),
  },
  {
    id: 'csmath.p5.dim',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.dimension', 'csmath.linear-independence'],
    kind: 'quiz',
    item: math('csmath.p5.dim-q', bi('Какова размерность оболочки векторов $(1, 2, 0)$, $(0, 1, 1)$ и $(2, 5, 1)$?', 'What is the dimension of the span of the vectors $(1, 2, 0)$, $(0, 1, 1)$ and $(2, 5, 1)$?'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'three', answer: '3', why: bi('$(2, 5, 1) = 2 \\cdot (1, 2, 0) + (0, 1, 1)$, поэтому независимых векторов два.', '$(2, 5, 1) = 2 \\cdot (1, 2, 0) + (0, 1, 1)$, so two vectors are independent.') }] }),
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
    id: 'csmath.p5.norms',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.lp-norms', 'csmath.norm'],
    kind: 'quiz',
    item: math('csmath.p5.norms-q', bi('Запишите тройкой нормы $\\ell_1$, $\\ell_2$ и $\\ell_\\infty$ вектора $(-6, 2, 3)$.', 'Write the $\\ell_1$, $\\ell_2$ and $\\ell_\\infty$ norms of the vector $(-6, 2, 3)$ as a triple.'), { type: 'tuple', value: ['11', '7', '6'], mistakes: [{ id: 'signed', answer: '(-1, 7, 3)', why: bi('Нормы работают с модулями координат: ℓ₁ = 6 + 2 + 3, ℓ∞ = 6.', 'Norms work with absolute values: ℓ₁ = 6 + 2 + 3, ℓ∞ = 6.') }] }),
  },
  {
    id: 'csmath.p5.subspace',
    level: 'intermediate',
    key: false,
    concepts: ['csmath.subspace'],
    kind: 'quiz',
    item: mcq(
      'csmath.p5.subspace-q',
      bi('Какое из множеств векторов $(x, y, z)$ — подпространство $\\mathbb{R}^3$?', 'Which of these sets of vectors $(x, y, z)$ is a subspace of $\\mathbb{R}^3$?'),
      options(
        [bi('Все векторы с $x = 2z$', 'All vectors with $x = 2z$'), bi('Это решения однородного уравнения: ноль в них есть, суммы и кратные не выходят наружу.', 'These are the solutions of a homogeneous equation: zero is among them, and sums and multiples stay inside.')],
        [bi('Все векторы с $x + y + z = 1$', 'All vectors with $x + y + z = 1$'), bi('Нулевого вектора здесь нет: 0 + 0 + 0 ≠ 1.', 'There is no zero vector here: 0 + 0 + 0 ≠ 1.')],
        [bi('Все векторы с целыми координатами', 'All vectors with whole coordinates'), bi('Умножение на ½ выводит из этого множества.', 'Multiplying by ½ leads out of this set.')],
      ),
    ),
  },
];
