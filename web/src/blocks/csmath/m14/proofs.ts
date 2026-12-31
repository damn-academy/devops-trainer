// Proof problems of module 14 with right and wrong answers (ProofCase), so
// the course test runs each through proofsteps: the short proof of every
// theory lesson, the four proofs of the proof workshop the plan lists
// (composition is linear, the null space is a subspace, the rank theorem for
// a special case, det(AB) = det A · det B for 2 × 2), and the «find the error»
// tasks of the problems book and the workshop.

import { bi } from '../../../core/i18n';
import type { ProofCase } from '../shared';

// ── 14.1: the matrix–vector product respects sums ──

export const MATVEC_SUM: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.matvec-sum',
    statement: bi('Для матрицы A со столбцами a₁, a₂ и любых векторов u, v плоскости A(u + v) = Au + Av.', 'For a matrix A with columns a₁, a₂ and any vectors u, v of the plane, A(u + v) = Au + Av.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('По определению Ax = x₁a₁ + x₂a₂: комбинация столбцов с координатами x.', 'By definition Ax = x₁a₁ + x₂a₂: the combination of the columns with the coordinates of x.') },
      { id: 'b', text: bi('Координаты u + v равны u₁ + v₁ и u₂ + v₂, поэтому A(u + v) = (u₁ + v₁)a₁ + (u₂ + v₂)a₂.', 'The coordinates of u + v are u₁ + v₁ and u₂ + v₂, so A(u + v) = (u₁ + v₁)a₁ + (u₂ + v₂)a₂.'), need: 'a' },
      { id: 'c', text: bi('Раскроем скобки: (u₁a₁ + u₂a₂) + (v₁a₁ + v₂a₂).', 'Expand the brackets: (u₁a₁ + u₂a₂) + (v₁a₁ + v₂a₂).'), need: 'b' },
      { id: 'g', text: bi('Первая скобка — это Au, вторая — Av, значит, A(u + v) = Au + Av.', 'The first bracket is Au, the second is Av, so A(u + v) = Au + Av.'), need: 'c' },
      { id: 'x1', text: bi('Проверим на u = (1; 0) и v = (0; 1): обе стороны равны a₁ + a₂, значит, равенство верно всегда.', 'Check on u = (1, 0) and v = (0, 1): both sides equal a₁ + a₂, so the equality always holds.'), distractor: bi('один пример ничего не доказывает: нужно рассуждение для любых u и v.', 'one example proves nothing: the argument must work for any u and v.') },
      { id: 'x2', text: bi('Раскроем скобки: (u₁ + v₁)a₁ + (u₂ + v₂)a₂ = u₁v₁a₁ + u₂v₂a₂.', 'Expand: (u₁ + v₁)a₁ + (u₂ + v₂)a₂ = u₁v₁a₁ + u₂v₂a₂.'), distractor: bi('сумма координат умножается на столбец, а не координаты друг на друга.', 'the sum of the coordinates multiplies the column; the coordinates are not multiplied together.') },
    ],
  },
  right: [['a', 'b', 'c', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'b', 'x2', 'g'], ['b', 'a', 'c', 'g']],
};

// ── 14.2: the product of matrices is associative, because composition is ──

export const ASSOC: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.assoc',
    statement: bi('Для квадратных матриц одного размера (AB)C = A(BC).', 'For square matrices of the same size, (AB)C = A(BC).'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Матрица MN — это матрица преобразования «сначала N, потом M»: (MN)x = M(Nx) для любого x.', 'The matrix MN is the matrix of the map “first N, then M”: (MN)x = M(Nx) for every x.') },
      { id: 'b', text: bi('Для любого x: ((AB)C)x = (AB)(Cx) = A(B(Cx)).', 'For any x: ((AB)C)x = (AB)(Cx) = A(B(Cx)).'), need: 'a' },
      { id: 'c', text: bi('Для любого x: (A(BC))x = A((BC)x) = A(B(Cx)).', 'For any x: (A(BC))x = A((BC)x) = A(B(Cx)).'), need: 'a' },
      { id: 'd', text: bi('Две матрицы, которые одинаково действуют на каждый вектор, равны: их столбцы — образы î, ĵ, …, и они совпадают.', 'Two matrices acting the same way on every vector are equal: their columns are the images of î, ĵ, …, and these agree.') },
      { id: 'g', text: bi('Обе матрицы переводят x в A(B(Cx)), значит, (AB)C = A(BC).', 'Both matrices send x to A(B(Cx)), so (AB)C = A(BC).'), need: { all: ['b', 'c', 'd'] } },
      { id: 'x1', text: bi('Умножение матриц перестановочно, поэтому скобки можно переставлять как угодно.', 'Matrix multiplication commutes, so the brackets can be moved freely.'), distractor: bi('умножение матриц не перестановочно, AB ≠ BA; а здесь и не нужна перестановка множителей, порядок A, B, C сохраняется.', 'matrix multiplication does not commute, AB ≠ BA; and no swapping of factors is needed here, the order A, B, C is kept.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['a', 'c', 'b', 'd', 'g'], ['d', 'a', 'b', 'c', 'g']],
  wrong: [['x1', 'g'], ['a', 'b', 'c', 'g'], ['a', 'b', 'x1', 'g']],
};

// ── 14.3: a row operation does not change the solutions ──

export const ROWOP: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.rowop',
    statement: bi('Если из уравнения E₂ вычесть уравнение E₁, умноженное на k, множество решений системы {E₁, E₂} не изменится.', 'If equation E₁ times k is subtracted from equation E₂, the set of solutions of the system {E₁, E₂} does not change.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть точка x удовлетворяет E₁ и E₂. Тогда она удовлетворяет и E₂ − kE₁: из верного равенства вычли верное.', 'Let a point x satisfy E₁ and E₂. Then it satisfies E₂ − kE₁ too: a true equality minus a true one.') },
      { id: 'b', text: bi('Значит, каждое решение старой системы — решение новой системы {E₁, E₂ − kE₁}.', 'So every solution of the old system is a solution of the new system {E₁, E₂ − kE₁}.'), need: 'a' },
      { id: 'c', text: bi('Обратно, пусть x удовлетворяет E₁ и E₂ − kE₁. Прибавим k·E₁: получим E₂, и оно тоже выполняется.', 'Conversely, let x satisfy E₁ and E₂ − kE₁. Add k·E₁: this gives E₂, and it holds too.') },
      { id: 'd', text: bi('Значит, каждое решение новой системы — решение старой.', 'So every solution of the new system is a solution of the old one.'), need: 'c' },
      { id: 'g', text: bi('Включения в обе стороны дают равенство множеств решений.', 'Inclusions both ways give equal sets of solutions.'), need: { all: ['b', 'd'] } },
      { id: 'x1', text: bi('Новая система следует из старой, значит, решения те же.', 'The new system follows from the old one, so the solutions are the same.'), distractor: bi('из «следует» получается только одно включение: решений могло стать больше. Нужен и обратный шаг.', '“follows” gives only one inclusion: the solutions could have multiplied. The reverse step is needed too.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['c', 'd', 'a', 'b', 'g']],
  wrong: [['a', 'b', 'g'], ['a', 'x1', 'g'], ['a', 'b', 'd', 'c', 'g']],
};

// ── 14.4: the inverse of a product ──

export const INV_PRODUCT: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.inv-product',
    statement: bi('Если A и B обратимы, то AB обратима и (AB)⁻¹ = B⁻¹A⁻¹.', 'If A and B are invertible, then AB is invertible and (AB)⁻¹ = B⁻¹A⁻¹.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Проверим, что B⁻¹A⁻¹ отменяет AB, если подействовать им после AB.', 'Check that B⁻¹A⁻¹ undoes AB when applied after AB.') },
      { id: 'b', text: bi('(B⁻¹A⁻¹)(AB) = B⁻¹(A⁻¹A)B по сочетательному закону.', '(B⁻¹A⁻¹)(AB) = B⁻¹(A⁻¹A)B by associativity.'), need: 'a' },
      { id: 'c', text: bi('A⁻¹A = I, поэтому выражение равно B⁻¹IB = B⁻¹B = I.', 'A⁻¹A = I, so the expression equals B⁻¹IB = B⁻¹B = I.'), need: 'b' },
      { id: 'd', text: bi('Точно так же (AB)(B⁻¹A⁻¹) = A(BB⁻¹)A⁻¹ = AA⁻¹ = I.', 'In the same way (AB)(B⁻¹A⁻¹) = A(BB⁻¹)A⁻¹ = AA⁻¹ = I.'), need: 'a' },
      { id: 'g', text: bi('B⁻¹A⁻¹ отменяет AB с обеих сторон, значит, это её обратная.', 'B⁻¹A⁻¹ undoes AB on both sides, so it is its inverse.'), need: { all: ['c', 'd'] } },
      { id: 'x1', text: bi('(A⁻¹B⁻¹)(AB) = A⁻¹AB⁻¹B = I.', '(A⁻¹B⁻¹)(AB) = A⁻¹AB⁻¹B = I.'), distractor: bi('B⁻¹ и A нельзя переставить: AB ≠ BA. Снимать преобразования нужно в обратном порядке, как снимают носки после ботинок.', 'B⁻¹ and A cannot be swapped: AB ≠ BA. The maps are undone in reverse order, like taking off shoes before socks.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['a', 'd', 'b', 'c', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'b', 'c', 'g'], ['a', 'c', 'b', 'd', 'g']],
};

// ── 14.5: the null space is perpendicular to the rows ──

export const NULL_PERP: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.null-perp',
    statement: bi('Каждый вектор ядра матрицы A перпендикулярен каждому вектору её пространства строк.', 'Every vector of the null space of a matrix A is perpendicular to every vector of its row space.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть Ax = 0, а строки A — r₁, …, rₘ.', 'Let Ax = 0, and let the rows of A be r₁, …, rₘ.') },
      { id: 'b', text: bi('i-я координата Ax равна скалярному произведению rᵢ · x, поэтому rᵢ · x = 0 для каждой строки.', 'The i-th coordinate of Ax is the dot product rᵢ · x, so rᵢ · x = 0 for every row.'), need: 'a' },
      { id: 'c', text: bi('Вектор y пространства строк — комбинация y = c₁r₁ + … + cₘrₘ.', 'A vector y of the row space is a combination y = c₁r₁ + … + cₘrₘ.') },
      { id: 'd', text: bi('Тогда y · x = c₁(r₁ · x) + … + cₘ(rₘ · x) = 0.', 'Then y · x = c₁(r₁ · x) + … + cₘ(rₘ · x) = 0.'), need: { all: ['b', 'c'] } },
      { id: 'g', text: bi('Скалярное произведение равно нулю, значит, x ⟂ y.', 'The dot product is zero, so x ⟂ y.'), need: 'd' },
      { id: 'x1', text: bi('x перпендикулярен каждой строке, а других векторов в пространстве строк нет.', 'x is perpendicular to each row, and the row space has no other vectors.'), distractor: bi('в пространстве строк лежат все комбинации строк, а не только сами строки; их нужно разобрать отдельно.', 'the row space contains all combinations of the rows, not only the rows themselves; they must be handled separately.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['c', 'a', 'b', 'd', 'g']],
  wrong: [['a', 'b', 'x1', 'g'], ['a', 'c', 'd', 'g'], ['a', 'b', 'c', 'g']],
};

// ── 14.6: a zero determinant means dependent columns (2 × 2) ──

export const DET_ZERO: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.det-zero',
    statement: bi('Если у матрицы ((a, b), (c, d)) столбцы зависимы, то ad − bc = 0.', 'If the matrix ((a, b), (c, d)) has dependent columns, then ad − bc = 0.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Столбцы зависимы, значит, один из них — кратное другого. Пусть (b; d) = k(a; c).', 'The columns are dependent, so one of them is a multiple of the other. Let (b, d) = k(a, c).') },
      { id: 'b', text: bi('Тогда b = ka и d = kc.', 'Then b = ka and d = kc.'), need: 'a' },
      { id: 'c', text: bi('Подставим: ad − bc = a(kc) − (ka)c = 0.', 'Substitute: ad − bc = a(kc) − (ka)c = 0.'), need: 'b' },
      { id: 'd', text: bi('Если же первый столбец — кратное второго, (a; c) = k(b; d), то ad − bc = kbd − bkd = 0.', 'If instead the first column is a multiple of the second, (a, c) = k(b, d), then ad − bc = kbd − bkd = 0.') },
      { id: 'g', text: bi('В обоих случаях определитель равен нулю.', 'In both cases the determinant is zero.'), need: { all: ['c', 'd'] } },
      { id: 'x1', text: bi('Подставим: ad − bc = a(kc) − (ka)c = k(ac − ac) + 1 = 1.', 'Substitute: ad − bc = a(kc) − (ka)c = k(ac − ac) + 1 = 1.'), distractor: bi('откуда взялась единица? a(kc) − (ka)c = 0 без остатка.', 'where did the one come from? a(kc) − (ka)c = 0 exactly.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['d', 'a', 'b', 'c', 'g']],
  wrong: [['a', 'b', 'c', 'g'], ['a', 'b', 'x1', 'd', 'g'], ['b', 'a', 'c', 'd', 'g']],
};

// ── proof workshop ──

export const COMP_LINEAR: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.comp-linear',
    statement: bi('Если f и g — линейные отображения, то их композиция g ∘ f тоже линейна.', 'If f and g are linear maps, their composition g ∘ f is linear too.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Линейность — два условия: h(u + v) = h(u) + h(v) и h(ku) = k·h(u). Проверим их для h = g ∘ f.', 'Linearity is two conditions: h(u + v) = h(u) + h(v) and h(ku) = k·h(u). Check them for h = g ∘ f.') },
      { id: 'b', text: bi('g(f(u + v)) = g(f(u) + f(v)), потому что f линейно.', 'g(f(u + v)) = g(f(u) + f(v)), because f is linear.'), need: 'a' },
      { id: 'c', text: bi('g(f(u) + f(v)) = g(f(u)) + g(f(v)), потому что g линейно.', 'g(f(u) + f(v)) = g(f(u)) + g(f(v)), because g is linear.'), need: 'b' },
      { id: 'd', text: bi('g(f(ku)) = g(k·f(u)) = k·g(f(u)), по линейности f, затем g.', 'g(f(ku)) = g(k·f(u)) = k·g(f(u)), by the linearity of f, then of g.'), need: 'a' },
      { id: 'g', text: bi('Оба условия выполнены, значит, g ∘ f линейна.', 'Both conditions hold, so g ∘ f is linear.'), need: { all: ['c', 'd'] } },
      { id: 'x1', text: bi('g(f(u + v)) = g(f(u)) + f(v).', 'g(f(u + v)) = g(f(u)) + f(v).'), distractor: bi('g действует на всю сумму f(u) + f(v), а не только на первое слагаемое.', 'g acts on the whole sum f(u) + f(v), not only on the first term.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['a', 'd', 'b', 'c', 'g']],
  wrong: [['a', 'x1', 'd', 'g'], ['a', 'b', 'c', 'g'], ['a', 'c', 'b', 'd', 'g']],
};

export const KERNEL_SUBSPACE: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.kernel-subspace',
    statement: bi('Ядро матрицы A — подпространство.', 'The null space of a matrix A is a subspace.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('A·0 = 0, поэтому нулевой вектор лежит в ядре.', 'A·0 = 0, so the zero vector lies in the null space.') },
      { id: 'b', text: bi('Пусть Au = 0 и Av = 0. Тогда A(u + v) = Au + Av = 0, и u + v в ядре.', 'Let Au = 0 and Av = 0. Then A(u + v) = Au + Av = 0, and u + v is in the null space.') },
      { id: 'c', text: bi('Для числа k: A(ku) = k·Au = k·0 = 0, и ku в ядре.', 'For a number k: A(ku) = k·Au = k·0 = 0, and ku is in the null space.') },
      { id: 'g', text: bi('Ядро содержит ноль и замкнуто относительно сложения и умножения на число, значит, это подпространство.', 'The null space contains zero and is closed under addition and scaling, so it is a subspace.'), need: { all: ['a', 'b', 'c'] } },
      { id: 'x1', text: bi('Пусть Au = 0 и Av = 0. Тогда A(u + v) = 0 + 0 = 0, потому что любая сумма векторов ядра равна нулю.', 'Let Au = 0 and Av = 0. Then A(u + v) = 0 + 0 = 0, because any sum of vectors of the null space is zero.'), distractor: bi('сумма векторов ядра — не нулевой вектор; нулю равен её образ, и это следует из A(u + v) = Au + Av.', 'a sum of vectors of the null space is not the zero vector; its image is zero, and that follows from A(u + v) = Au + Av.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['b', 'c', 'a', 'g'], ['c', 'a', 'b', 'g']],
  wrong: [['a', 'b', 'g'], ['a', 'x1', 'c', 'g']],
};

export const RANK_THEOREM: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.rank-theorem',
    statement: bi('Для матрицы в ступенчатом виде A = ((1, 0, p), (0, 1, q)) размерность ядра плюс ранг равны числу столбцов 3.', 'For the echelon matrix A = ((1, 0, p), (0, 1, q)) the dimension of the null space plus the rank equal the number of columns, 3.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Строки (1, 0, p) и (0, 1, q) независимы: первые две координаты не дают одной стать кратным другой. Ранг равен 2.', 'The rows (1, 0, p) and (0, 1, q) are independent: their first two coordinates prevent one from being a multiple of the other. The rank is 2.') },
      { id: 'b', text: bi('Ax = 0 означает x₁ + p·x₃ = 0 и x₂ + q·x₃ = 0, то есть x₁ = −p·x₃, x₂ = −q·x₃.', 'Ax = 0 means x₁ + p·x₃ = 0 and x₂ + q·x₃ = 0, that is, x₁ = −p·x₃, x₂ = −q·x₃.') },
      { id: 'c', text: bi('x₃ можно выбрать любым, а остальные координаты им определены: ядро — прямая из векторов x₃·(−p, −q, 1), его размерность 1.', 'x₃ can be chosen freely, and the other coordinates are fixed by it: the null space is the line of vectors x₃·(−p, −q, 1), and its dimension is 1.'), need: 'b' },
      { id: 'g', text: bi('1 + 2 = 3: размерность ядра плюс ранг равны числу столбцов.', '1 + 2 = 3: the dimension of the null space plus the rank equal the number of columns.'), need: { all: ['a', 'c'] } },
      { id: 'x1', text: bi('Ядро — прямая, потому что у матрицы две строки, а 3 − 2 = 1.', 'The null space is a line because the matrix has two rows, and 3 − 2 = 1.'), distractor: bi('это и есть утверждение, которое доказывают; его нельзя брать за довод. Размерность ядра нужно найти из уравнений Ax = 0.', 'this is the very claim being proved; it cannot serve as a reason. The dimension of the null space has to come from the equations Ax = 0.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['b', 'c', 'a', 'g']],
  wrong: [['a', 'x1', 'g'], ['b', 'c', 'g'], ['a', 'c', 'b', 'g']],
};

export const DET_PRODUCT: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m14.det-product',
    statement: bi('Для матриц 2 × 2 det(AB) = det A · det B.', 'For 2 × 2 matrices det(AB) = det A · det B.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть A = ((a, b), (c, d)) и B = ((e, f), (g, h)).', 'Let A = ((a, b), (c, d)) and B = ((e, f), (g, h)).') },
      { id: 'b', text: bi('AB = ((ae + bg, af + bh), (ce + dg, cf + dh)).', 'AB = ((ae + bg, af + bh), (ce + dg, cf + dh)).'), need: 'a' },
      { id: 'c', text: bi('det(AB) = (ae + bg)(cf + dh) − (af + bh)(ce + dg).', 'det(AB) = (ae + bg)(cf + dh) − (af + bh)(ce + dg).'), need: 'b' },
      { id: 'd', text: bi('После раскрытия скобок слагаемые acef и bdgh сокращаются, остаётся adeh + bcfg − adfg − bceh.', 'After expanding, the terms acef and bdgh cancel, leaving adeh + bcfg − adfg − bceh.'), need: 'c' },
      { id: 'e', text: bi('Это выражение раскладывается как (ad − bc)(eh − fg).', 'This expression factors as (ad − bc)(eh − fg).'), need: 'd' },
      { id: 'g', text: bi('(ad − bc)(eh − fg) = det A · det B.', '(ad − bc)(eh − fg) = det A · det B.'), need: 'e' },
      { id: 'x1', text: bi('det(AB) = (ae)(dh) − (bg)(cf), потому что определитель берут от диагоналей A и B по отдельности.', 'det(AB) = (ae)(dh) − (bg)(cf), because the determinant is taken from the diagonals of A and B separately.'), distractor: bi('определитель берут от элементов самой матрицы AB, а их нужно сначала вычислить.', 'the determinant is taken from the entries of AB itself, and these must be computed first.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'b', 'c', 'e', 'g'], ['a', 'c', 'b', 'd', 'e', 'g']],
};

// ── find the error ──

export const FIND_CANCEL: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m14.find-cancel',
    claim: bi('«Доказательство», что из AB = AC следует B = C', 'A “proof” that AB = AC implies B = C'),
    steps: [
      bi('Пусть AB = AC для матриц 2 × 2.', 'Let AB = AC for 2 × 2 matrices.'),
      bi('Перенесём всё в одну сторону: A(B − C) = 0.', 'Move everything to one side: A(B − C) = 0.'),
      bi('Произведение равно нулю, значит, один из множителей нулевой; A не нулевая, поэтому B − C = 0.', 'The product is zero, so one of the factors is zero; A is not zero, so B − C = 0.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'zero', text: bi('Произведение ненулевых матриц может быть нулевым', 'A product of nonzero matrices can be zero'), correct: true },
      { id: 'move', text: bi('Переносить AC в другую сторону нельзя', 'AC cannot be moved to the other side'), why: bi('Можно: AB − AC = A(B − C) по распределительному закону, второй шаг верен.', 'It can: AB − AC = A(B − C) by the distributive law; the second step is right.') },
      { id: 'size', text: bi('Утверждение неверно только для матриц больше 2 × 2', 'The claim fails only for matrices larger than 2 × 2'), why: bi('Уже для 2 × 2 есть пример: A = ((1, 0), (0, 0)) и B − C = ((0, 0), (0, 1)) дают ноль.', 'There is an example already for 2 × 2: A = ((1, 0), (0, 0)) and B − C = ((0, 0), (0, 1)) give zero.') },
    ],
    keys: { ru: [['ненулев', 'ноль'], ['сплющ'], ['необрат']], en: [['nonzero', 'zero'], ['squash'], ['not', 'invertible']] },
    explain: bi('Если A сплющивает плоскость, она может отправить в ноль ненулевую матрицу B − C, например A = ((1, 0), (0, 0)) и B − C = ((0, 0), (0, 1)). Сокращать на A можно, только когда A обратима: тогда B − C = A⁻¹·0 = 0.', 'If A squashes the plane, it can send the nonzero matrix B − C to zero, for example A = ((1, 0), (0, 0)) and B − C = ((0, 0), (0, 1)). One may cancel A only when A is invertible: then B − C = A⁻¹·0 = 0.'),
  },
  right: [{ step: 2, reason: 'zero' }, { step: 2, text: 'произведение ненулевых матриц может дать ноль' }],
  wrong: [{ step: 1, reason: 'move' }, { step: 2, reason: 'size' }],
};

export const FIND_DET_SUM: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m14.find-det-sum',
    claim: bi('«Решение»: найти det(A + B) для A = I и B = I (матрицы 2 × 2)', 'A “solution”: find det(A + B) for A = I and B = I (2 × 2 matrices)'),
    steps: [
      bi('det A = 1 и det B = 1.', 'det A = 1 and det B = 1.'),
      bi('Определитель суммы — сумма определителей: det(A + B) = 1 + 1 = 2.', 'The determinant of a sum is the sum of the determinants: det(A + B) = 1 + 1 = 2.'),
    ],
    wrong: 1,
    reasons: [
      { id: 'sum', text: bi('Определитель не складывается: A + B = 2I, и его определитель 2 · 2 = 4', 'The determinant does not add: A + B = 2I, and its determinant is 2 · 2 = 4'), correct: true },
      { id: 'one', text: bi('det I равен 2, а не 1', 'det I equals 2, not 1'), why: bi('det I = 1·1 − 0·0 = 1, первый шаг верен.', 'det I = 1·1 − 0·0 = 1; the first step is right.') },
      { id: 'prod', text: bi('Нужно было перемножить определители: 1 · 1 = 1', 'The determinants should have been multiplied: 1 · 1 = 1'), why: bi('Перемножаются определители произведения AB, а здесь сумма; ответ 4.', 'The determinants multiply for the product AB, and here it is a sum; the answer is 4.') },
    ],
    keys: { ru: [['не', 'склады'], ['4']], en: [['not', 'add'], ['4']] },
    explain: bi('A + B = 2I растягивает обе стороны квадрата вдвое, и площадь растёт в 4 раза: det(2I) = 4. Определитель согласован с произведением матриц, а не с суммой.', 'A + B = 2I stretches both sides of the square twice, and the area grows 4 times: det(2I) = 4. The determinant agrees with the product of matrices, not with their sum.'),
  },
  right: [{ step: 1, reason: 'sum' }, { step: 1, text: 'определитель суммы не равен сумме, ответ 4' }],
  wrong: [{ step: 0, reason: 'one' }, { step: 1, reason: 'prod' }],
};

export const FIND_SQUARE: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m14.find-square',
    claim: bi('«Доказательство», что (A + B)² = A² + 2AB + B² для любых матриц 2 × 2', 'A “proof” that (A + B)² = A² + 2AB + B² for any 2 × 2 matrices'),
    steps: [
      bi('(A + B)² = (A + B)(A + B).', '(A + B)² = (A + B)(A + B).'),
      bi('Раскроем скобки: (A + B)(A + B) = A² + AB + BA + B².', 'Expand: (A + B)(A + B) = A² + AB + BA + B².'),
      bi('AB + BA = 2AB, поэтому (A + B)² = A² + 2AB + B².', 'AB + BA = 2AB, so (A + B)² = A² + 2AB + B².'),
    ],
    wrong: 2,
    reasons: [
      { id: 'comm', text: bi('BA не равно AB в общем случае, поэтому их нельзя сложить в 2AB', 'BA is not equal to AB in general, so they cannot be added into 2AB'), correct: true },
      { id: 'expand', text: bi('Скобки раскрыты неверно: должно быть A² + 2AB + B² сразу', 'The brackets were expanded wrongly: it should be A² + 2AB + B² at once'), why: bi('Раскрытие во втором шаге верное и аккуратно сохраняет порядок множителей.', 'The expansion in the second step is right and keeps the order of the factors carefully.') },
      { id: 'square', text: bi('Квадрат матрицы не определён', 'The square of a matrix is not defined'), why: bi('Для квадратных матриц A² = AA определён.', 'For square matrices A² = AA is defined.') },
    ],
    keys: { ru: [['ab', 'ba'], ['перестанов'], ['порядок']], en: [['ab', 'ba'], ['commut'], ['order']] },
    explain: bi('Раскрытие скобок даёт A² + AB + BA + B², и это всё, что можно сказать в общем случае. Формула A² + 2AB + B² верна, только если AB = BA; например, для поворота и растяжения вдоль одной оси она неверна.', 'Expanding gives A² + AB + BA + B², and that is all one can say in general. The formula A² + 2AB + B² holds only when AB = BA; for example, it fails for a turn and a stretch along one axis.'),
  },
  right: [{ step: 2, reason: 'comm' }, { step: 2, text: 'AB и BA не равны, порядок важен' }],
  wrong: [{ step: 1, reason: 'expand' }, { step: 0, reason: 'square' }],
};

export const FIND_INV_ORDER: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m14.find-inv-order',
    claim: bi('«Решение»: картинку повернули (матрица R), потом растянули (матрица S). Как вернуть её назад?', 'A “solution”: a picture was turned (matrix R) and then stretched (matrix S). How to bring it back?'),
    steps: [
      bi('Оба действия вместе — матрица SR: сначала R, потом S.', 'Both actions together are the matrix SR: first R, then S.'),
      bi('Чтобы отменить SR, нужна её обратная (SR)⁻¹.', 'To undo SR one needs its inverse (SR)⁻¹.'),
      bi('(SR)⁻¹ = S⁻¹R⁻¹: сначала отменяем поворот, потом растяжение.', '(SR)⁻¹ = S⁻¹R⁻¹: first undo the turn, then the stretch.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'order', text: bi('Отменять нужно в обратном порядке: (SR)⁻¹ = R⁻¹S⁻¹, сначала снимаем растяжение', 'The undoing goes in reverse order: (SR)⁻¹ = R⁻¹S⁻¹, the stretch comes off first'), correct: true },
      { id: 'sr', text: bi('Оба действия вместе — RS, а не SR', 'Both actions together are RS, not SR'), why: bi('Первым действует R, поэтому она стоит справа: SR. Первый шаг верен.', 'R acts first, so it stands on the right: SR. The first step is right.') },
      { id: 'noinv', text: bi('Поворот необратим', 'A turn is not invertible'), why: bi('Поворот отменяется поворотом в обратную сторону; его определитель 1.', 'A turn is undone by a turn the other way; its determinant is 1.') },
    ],
    keys: { ru: [['обратн', 'порядк'], ['r⁻¹s⁻¹'], ['сначала', 'растяж']], en: [['reverse', 'order'], ['r⁻¹s⁻¹'], ['first', 'stretch']] },
    explain: bi('Последнее действие отменяют первым: картинка сейчас растянута, поэтому сначала S⁻¹ снимает растяжение, а затем R⁻¹ поворачивает назад. Вместе это R⁻¹S⁻¹, и в произведении первым справа стоит S⁻¹.', 'The last action is undone first: the picture is stretched now, so first S⁻¹ removes the stretch and then R⁻¹ turns it back. Together this is R⁻¹S⁻¹, and in the product S⁻¹ stands first on the right.'),
  },
  right: [{ step: 2, reason: 'order' }, { step: 2, text: 'обратный порядок: сначала снять растяжение' }],
  wrong: [{ step: 0, reason: 'sr' }, { step: 1, reason: 'noinv' }],
};

export const M14_PROOFS: ProofCase[] = [MATVEC_SUM, ASSOC, ROWOP, INV_PRODUCT, NULL_PERP, DET_ZERO, COMP_LINEAR, KERNEL_SUBSPACE, RANK_THEOREM, DET_PRODUCT, FIND_CANCEL, FIND_DET_SUM, FIND_SQUARE, FIND_INV_ORDER];
