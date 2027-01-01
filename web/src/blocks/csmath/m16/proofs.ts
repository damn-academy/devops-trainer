// Proof problems of the built lessons of module 16 with right and wrong
// answers (ProofCase), so the course test runs each through proofsteps:
// eigenvalues are the roots of det(A − λI); eigenvectors of a symmetric matrix
// with different eigenvalues are perpendicular; BᵀB with independent columns
// of B is positive definite; the squared singular values are the eigenvalues
// of AᵀA; the condition number bounds the relative error of a solution. The
// proof workshop of the module comes with the later lessons of the module.

import { bi } from '../../../core/i18n';
import type { ProofCase } from '../shared';

export const EIG_ROOTS: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m16.eig-roots',
    statement: bi('Число λ — собственное значение квадратной матрицы A тогда и только тогда, когда det(A − λI) = 0.', 'A number λ is an eigenvalue of a square matrix A if and only if det(A − λI) = 0.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Равенство Av = λv с ненулевым v равносильно (A − λI)v = 0 с ненулевым v, потому что λv = λIv.', 'The equation Av = λv with a nonzero v is equivalent to (A − λI)v = 0 with a nonzero v, because λv = λIv.') },
      { id: 'b', text: bi('У однородной системы Mv = 0 есть ненулевое решение тогда и только тогда, когда квадратная матрица M вырождена.', 'A homogeneous system Mv = 0 has a nonzero solution if and only if the square matrix M is singular.') },
      { id: 'c', text: bi('Квадратная матрица вырождена тогда и только тогда, когда её определитель равен нулю.', 'A square matrix is singular if and only if its determinant is zero.') },
      { id: 'g', text: bi('Значит, λ — собственное значение тогда и только тогда, когда det(A − λI) = 0.', 'So λ is an eigenvalue if and only if det(A − λI) = 0.'), need: { all: ['a', 'b', 'c'] } },
      { id: 'x1', text: bi('Из (A − λI)v = 0 следует A − λI = 0, то есть A = λI.', 'From (A − λI)v = 0 it follows that A − λI = 0, that is, A = λI.'), distractor: bi('из Mv = 0 при одном ненулевом v не следует M = 0: матрица может обращать в ноль только одно направление.', 'Mv = 0 for one nonzero v does not give M = 0: the matrix may send only one direction to zero.') },
      { id: 'x2', text: bi('Поэтому собственные значения — это элементы главной диагонали A.', 'Hence the eigenvalues are the entries of the main diagonal of A.'), distractor: bi('это верно только для треугольных матриц; у A = [0 1; 1 0] на диагонали нули, а собственные значения 1 и −1.', 'this holds only for triangular matrices; A = [0 1; 1 0] has zeros on the diagonal, while its eigenvalues are 1 and −1.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['a', 'c', 'b', 'g'], ['b', 'c', 'a', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'b', 'g'], ['x2', 'g']],
};

export const SYM_ORTHO: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m16.sym-ortho',
    statement: bi('Пусть A симметрична, Au = λu и Av = μv, причём λ ≠ μ. Тогда u·v = 0.', 'Let A be symmetric, Au = λu and Av = μv with λ ≠ μ. Then u·v = 0.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Для симметричной A верно (Au)·v = u·(Av): (Au)·v = uᵀAᵀv, а Aᵀ = A.', 'For a symmetric A, (Au)·v = u·(Av): (Au)·v = uᵀAᵀv, and Aᵀ = A.') },
      { id: 'b', text: bi('Левая часть равна λ(u·v), а правая — μ(u·v).', 'The left side equals λ(u·v), and the right side μ(u·v).'), need: 'a' },
      { id: 'c', text: bi('Значит, (λ − μ)(u·v) = 0.', 'So (λ − μ)(u·v) = 0.'), need: 'b' },
      { id: 'g', text: bi('Так как λ ≠ μ, множитель λ − μ не ноль, и u·v = 0.', 'Since λ ≠ μ, the factor λ − μ is not zero, and u·v = 0.'), need: 'c' },
      { id: 'x1', text: bi('Векторы u и v разные, поэтому u·v = 0.', 'The vectors u and v are different, so u·v = 0.'), distractor: bi('разные векторы бывают под любым углом; перпендикулярность здесь следует из симметрии A и λ ≠ μ.', 'different vectors can be at any angle; here perpendicularity comes from the symmetry of A and λ ≠ μ.') },
      { id: 'x2', text: bi('Для любой матрицы (Au)·v = u·(Av).', 'For any matrix (Au)·v = u·(Av).'), distractor: bi('для A = [0 1; 0 0], u = (0; 1), v = (1; 0) левая часть равна 1, а правая 0; равенство держится, когда Aᵀ = A.', 'for A = [0 1; 0 0], u = (0, 1), v = (1, 0) the left side is 1 and the right side 0; the identity holds when Aᵀ = A.') },
    ],
  },
  right: [['a', 'b', 'c', 'g']],
  wrong: [['x1', 'g'], ['x2', 'b', 'c', 'g'], ['a', 'c', 'g']],
};

export const PD_GRAM: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m16.pd-gram',
    statement: bi('Если столбцы матрицы B линейно независимы, то A = BᵀB положительно определена.', 'If the columns of a matrix B are linearly independent, then A = BᵀB is positive definite.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('xᵀAx = xᵀBᵀBx = (Bx)ᵀ(Bx) = |Bx|².', 'xᵀAx = xᵀBᵀBx = (Bx)ᵀ(Bx) = |Bx|².') },
      { id: 'b', text: bi('Квадрат длины вектора неотрицателен и равен нулю только у нулевого вектора.', 'The squared length of a vector is non-negative and is zero only for the zero vector.') },
      { id: 'c', text: bi('Столбцы B независимы, поэтому Bx = 0 только при x = 0.', 'The columns of B are independent, so Bx = 0 only for x = 0.') },
      { id: 'g', text: bi('Значит, при x ≠ 0 число xᵀAx = |Bx|² больше нуля, и A положительно определена; симметрична она, потому что (BᵀB)ᵀ = BᵀB.', 'So for x ≠ 0 the number xᵀAx = |Bx|² is greater than zero, and A is positive definite; it is symmetric because (BᵀB)ᵀ = BᵀB.'), need: { all: ['a', 'b', 'c'] } },
      { id: 'x1', text: bi('Все элементы BᵀB — скалярные произведения столбцов, и если они положительны, A положительно определена.', 'All the entries of BᵀB are dot products of the columns, and if they are positive, A is positive definite.'), distractor: bi('положительные элементы ничего не гарантируют: у [1 2; 2 1] все элементы положительны, а собственное значение −1.', 'positive entries guarantee nothing: [1 2; 2 1] has all entries positive and the eigenvalue −1.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['a', 'c', 'b', 'g'], ['c', 'a', 'b', 'g']],
  wrong: [['x1', 'g'], ['a', 'b', 'g'], ['a', 'c', 'g']],
};

export const SVD_ATA: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m16.svd-ata',
    statement: bi('Если A = UΣVᵀ — сингулярное разложение, то каждый столбец vᵢ матрицы V — собственный вектор AᵀA с собственным значением σᵢ².', 'If A = UΣVᵀ is a singular value decomposition, then every column vᵢ of V is an eigenvector of AᵀA with the eigenvalue σᵢ².'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Aᵀ = VΣᵀUᵀ = VΣUᵀ, потому что Σ диагональна.', 'Aᵀ = VΣᵀUᵀ = VΣUᵀ, because Σ is diagonal.') },
      { id: 'b', text: bi('AᵀA = VΣUᵀUΣVᵀ = VΣ²Vᵀ, потому что столбцы U ортонормированы и UᵀU = I.', 'AᵀA = VΣUᵀUΣVᵀ = VΣ²Vᵀ, because the columns of U are orthonormal and UᵀU = I.'), need: 'a' },
      { id: 'c', text: bi('Vᵀvᵢ = eᵢ, i-й столбец единичной матрицы, потому что столбцы V ортонормированы.', 'Vᵀvᵢ = eᵢ, the i-th column of the identity, because the columns of V are orthonormal.') },
      { id: 'g', text: bi('Значит, AᵀAvᵢ = VΣ²eᵢ = σᵢ²Veᵢ = σᵢ²vᵢ.', 'So AᵀAvᵢ = VΣ²eᵢ = σᵢ²Veᵢ = σᵢ²vᵢ.'), need: { all: ['b', 'c'] } },
      { id: 'x1', text: bi('AᵀA = UΣ²Uᵀ.', 'AᵀA = UΣ²Uᵀ.'), distractor: bi('UΣ²Uᵀ — это AAᵀ; в AᵀA внутри сокращается UᵀU, а снаружи остаётся V.', 'UΣ²Uᵀ is AAᵀ; in AᵀA the product UᵀU cancels inside and V stays outside.') },
      { id: 'x2', text: bi('Значит, σᵢ — собственные значения самой A.', 'Hence σᵢ are the eigenvalues of A itself.'), distractor: bi('у поворота на 90° оба сингулярных числа равны 1, а вещественных собственных значений нет.', 'a turn by 90° has both singular values equal to 1 and no real eigenvalues.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['c', 'a', 'b', 'g'], ['a', 'c', 'b', 'g']],
  wrong: [['a', 'x1', 'c', 'g'], ['x2', 'g'], ['a', 'c', 'g']],
};

export const COND_BOUND: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m16.cond-bound',
    statement: bi('Пусть A обратима, Ax = b и A(x + Δx) = b + Δb, где b ≠ 0. Тогда |Δx|/|x| ≤ κ·|Δb|/|b|, где κ = σ₁/σ₂ для матрицы 2 × 2.', 'Let A be invertible, Ax = b and A(x + Δx) = b + Δb with b ≠ 0. Then |Δx|/|x| ≤ κ·|Δb|/|b|, where κ = σ₁/σ₂ for a 2 × 2 matrix.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Вычтем уравнения: AΔx = Δb, то есть Δx = A⁻¹Δb.', 'Subtract the equations: AΔx = Δb, that is, Δx = A⁻¹Δb.') },
      { id: 'b', text: bi('A⁻¹ растягивает любой вектор не больше чем в 1/σ₂ раз, поэтому |Δx| ≤ |Δb|/σ₂.', 'A⁻¹ stretches any vector at most 1/σ₂ times, so |Δx| ≤ |Δb|/σ₂.'), need: 'a' },
      { id: 'c', text: bi('A растягивает любой вектор не больше чем в σ₁ раз, поэтому |b| = |Ax| ≤ σ₁|x|, то есть 1/|x| ≤ σ₁/|b|.', 'A stretches any vector at most σ₁ times, so |b| = |Ax| ≤ σ₁|x|, that is, 1/|x| ≤ σ₁/|b|.') },
      { id: 'g', text: bi('Перемножим два неравенства: |Δx|/|x| ≤ (σ₁/σ₂)·|Δb|/|b| = κ·|Δb|/|b|.', 'Multiply the two inequalities: |Δx|/|x| ≤ (σ₁/σ₂)·|Δb|/|b| = κ·|Δb|/|b|.'), need: { all: ['b', 'c'] } },
      { id: 'x1', text: bi('A⁻¹ растягивает не больше чем в σ₂ раз, поэтому |Δx| ≤ σ₂|Δb|.', 'A⁻¹ stretches at most σ₂ times, so |Δx| ≤ σ₂|Δb|.'), distractor: bi('сингулярные числа A⁻¹ — это 1/σ₂ и 1/σ₁; сильнее всего A⁻¹ растягивает то направление, которое A сжимает сильнее всего.', 'the singular values of A⁻¹ are 1/σ₂ and 1/σ₁; A⁻¹ stretches most the direction that A shrinks most.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['c', 'a', 'b', 'g'], ['a', 'c', 'b', 'g']],
  wrong: [['a', 'x1', 'c', 'g'], ['a', 'b', 'g'], ['c', 'g']],
};

export const M16_PROOFS: ProofCase[] = [EIG_ROOTS, SYM_ORTHO, PD_GRAM, SVD_ATA, COND_BOUND];
