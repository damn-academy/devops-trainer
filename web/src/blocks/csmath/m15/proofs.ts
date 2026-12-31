// Proof problems of module 15 with right and wrong answers (ProofCase), so
// the course test runs each through proofsteps: the short proofs of lessons
// 15.1–15.3 (the projection is the closest point, the normal equations come
// from the perpendicular error, Q has orthonormal columns exactly when
// QᵀQ = I) and the «find the error» tasks of the problems book. The plan
// gives module 15 no proof workshop.

import { bi } from '../../../core/i18n';
import type { ProofCase } from '../shared';

// ── 15.1: the projection is the closest point ──

export const CLOSEST: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m15.closest',
    statement: bi('Пусть p лежит в подпространстве V, а e = b − p перпендикулярна каждому вектору V. Тогда для любого другого вектора v из V расстояние |b − v| больше |b − p|.', 'Let p lie in a subspace V, and let e = b − p be perpendicular to every vector of V. Then for any other vector v of V the distance |b − v| is greater than |b − p|.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Запишем b − v = (b − p) + (p − v) = e + (p − v).', 'Write b − v = (b − p) + (p − v) = e + (p − v).') },
      { id: 'b', text: bi('Вектор p − v лежит в V как разность двух векторов V, поэтому e·(p − v) = 0.', 'The vector p − v lies in V as the difference of two vectors of V, so e·(p − v) = 0.') },
      { id: 'c', text: bi('По теореме Пифагора для перпендикулярных векторов |b − v|² = |e|² + |p − v|².', 'By Pythagoras for perpendicular vectors, |b − v|² = |e|² + |p − v|².'), need: { all: ['a', 'b'] } },
      { id: 'g', text: bi('Если v ≠ p, то |p − v|² > 0, и |b − v|² > |e|² = |b − p|².', 'If v ≠ p, then |p − v|² > 0, and |b − v|² > |e|² = |b − p|².'), need: 'c' },
      { id: 'x1', text: bi('По неравенству треугольника |b − v| ≤ |b − p| + |p − v|, значит, |b − v| > |b − p|.', 'By the triangle inequality |b − v| ≤ |b − p| + |p − v|, so |b − v| > |b − p|.'), distractor: bi('неравенство треугольника оценивает |b − v| сверху, а нужна оценка снизу; из «не больше» не следует «больше».', 'the triangle inequality bounds |b − v| from above, while a bound from below is needed; “at most” does not give “greater”.') },
      { id: 'x2', text: bi('Вектор p − v перпендикулярен V, поэтому он перпендикулярен e.', 'The vector p − v is perpendicular to V, so it is perpendicular to e.'), distractor: bi('p − v лежит в V, а не перпендикулярен ему; перпендикулярна V ошибка e.', 'p − v lies in V, it is not perpendicular to it; the error e is the one perpendicular to V.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['b', 'a', 'c', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'x2', 'c', 'g'], ['a', 'c', 'g']],
};

// ── 15.2: the normal equations ──

export const NORMAL: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m15.normal',
    statement: bi('Если x̂ — решение по наименьшим квадратам системы Ax = b, то AᵀAx̂ = Aᵀb.', 'If x̂ is the least-squares solution of the system Ax = b, then AᵀAx̂ = Aᵀb.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Векторы Ax пробегают пространство столбцов A, и ближайший к b среди них — проекция p = Ax̂.', 'The vectors Ax run over the column space of A, and the one closest to b is the projection p = Ax̂.') },
      { id: 'b', text: bi('Ошибка b − Ax̂ перпендикулярна пространству столбцов, значит, каждому столбцу aᵢ: aᵢ·(b − Ax̂) = 0.', 'The error b − Ax̂ is perpendicular to the column space, so to every column aᵢ: aᵢ·(b − Ax̂) = 0.'), need: 'a' },
      { id: 'c', text: bi('Скалярные произведения со всеми столбцами сразу — это строки Aᵀ, умноженные на вектор: Aᵀ(b − Ax̂) = 0.', 'The dot products with all the columns at once are the rows of Aᵀ times the vector: Aᵀ(b − Ax̂) = 0.'), need: 'b' },
      { id: 'g', text: bi('Раскроем скобки: Aᵀb − AᵀAx̂ = 0, то есть AᵀAx̂ = Aᵀb.', 'Expand: Aᵀb − AᵀAx̂ = 0, that is, AᵀAx̂ = Aᵀb.'), need: 'c' },
      { id: 'x1', text: bi('Умножим Ax = b слева на Aᵀ: получим AᵀAx = Aᵀb, и это уравнение решения.', 'Multiply Ax = b on the left by Aᵀ: this gives AᵀAx = Aᵀb, and this is the equation of the solution.'), distractor: bi('у системы Ax = b решения нет, поэтому умножать её не на что; нужно объяснить, почему x̂ удовлетворяет новому уравнению.', 'the system Ax = b has no solution, so there is nothing to multiply; the point is to explain why x̂ satisfies the new equation.') },
      { id: 'x2', text: bi('Ошибка b − Ax̂ параллельна пространству столбцов.', 'The error b − Ax̂ is parallel to the column space.'), distractor: bi('тогда её можно было бы уменьшить, сдвинув Ax̂ вдоль неё; у ближайшей точки ошибка перпендикулярна.', 'then it could be made smaller by moving Ax̂ along it; at the closest point the error is perpendicular.') },
    ],
  },
  right: [['a', 'b', 'c', 'g']],
  wrong: [['x1', 'g'], ['a', 'x2', 'c', 'g'], ['a', 'c', 'g']],
};

// ── 15.3: orthonormal columns ──

export const QTQ: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m15.qtq',
    statement: bi('Столбцы матрицы Q ортонормированы тогда и только тогда, когда QᵀQ = I.', 'The columns of a matrix Q are orthonormal if and only if QᵀQ = I.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Элемент (i, j) произведения QᵀQ — это строка i матрицы Qᵀ, умноженная на столбец j матрицы Q, то есть qᵢ·qⱼ.', 'The entry (i, j) of the product QᵀQ is row i of Qᵀ times column j of Q, that is, qᵢ·qⱼ.') },
      { id: 'b', text: bi('Ортонормированность означает qᵢ·qᵢ = 1 (длина 1) и qᵢ·qⱼ = 0 при i ≠ j (перпендикулярны).', 'Orthonormality means qᵢ·qᵢ = 1 (length 1) and qᵢ·qⱼ = 0 for i ≠ j (perpendicular).') },
      { id: 'c', text: bi('У единичной матрицы на диагонали единицы, а вне диагонали нули.', 'The identity matrix has ones on the diagonal and zeros off it.') },
      { id: 'g', text: bi('Условия на qᵢ·qⱼ совпадают поэлементно с QᵀQ = I, поэтому одно равносильно другому.', 'The conditions on qᵢ·qⱼ coincide entry by entry with QᵀQ = I, so one is equivalent to the other.'), need: { all: ['a', 'b', 'c'] } },
      { id: 'x1', text: bi('Поэтому и QQᵀ = I для любой такой Q.', 'Hence QQᵀ = I as well for any such Q.'), distractor: bi('для Q размера 3 × 2 произведение QQᵀ — матрица проекции на плоскость столбцов, а не I; QQᵀ = I только у квадратной Q.', 'for a 3 × 2 Q the product QQᵀ is the projection matrix onto the plane of the columns, not I; QQᵀ = I only for a square Q.') },
    ],
  },
  right: [['a', 'b', 'c', 'g'], ['b', 'a', 'c', 'g'], ['c', 'a', 'b', 'g']],
  wrong: [['a', 'b', 'x1', 'g'], ['a', 'b', 'g'], ['x1', 'g']],
};

// ── find the error ──

export const FIND_SUM_PROJ: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m15.find-sum-proj',
    claim: bi('«Решение»: проекция b = (1, 1) на плоскость, натянутую на a₁ = (1, 0) и a₂ = (1, 1)', 'A “solution”: the projection of b = (1, 1) onto the plane spanned by a₁ = (1, 0) and a₂ = (1, 1)'),
    steps: [
      bi('Проекция b на прямую a₁: (a₁·b / a₁·a₁) a₁ = (1, 0).', 'The projection of b onto the line of a₁: (a₁·b / a₁·a₁) a₁ = (1, 0).'),
      bi('Проекция b на прямую a₂: (a₂·b / a₂·a₂) a₂ = (1, 1).', 'The projection of b onto the line of a₂: (a₂·b / a₂·a₂) a₂ = (1, 1).'),
      bi('Проекция на плоскость — сумма проекций на a₁ и a₂: (2, 1).', 'The projection onto the plane is the sum of the projections on a₁ and a₂: (2, 1).'),
    ],
    wrong: 2,
    reasons: [
      { id: 'orth', text: bi('Складывать проекции можно, только если a₁ и a₂ перпендикулярны', 'Projections may be added only if a₁ and a₂ are perpendicular'), correct: true },
      { id: 'formula', text: bi('Формула проекции на прямую в первом шаге неверна', 'The formula of the projection onto a line in the first step is wrong'), why: bi('Формула (a·b / a·a) a верна, и (1, 0) — правильная тень b на ось x.', 'The formula (a·b / a·a) a is right, and (1, 0) is the correct shadow of b on the x axis.') },
      { id: 'second', text: bi('Во втором шаге проекция должна быть короче b', 'In the second step the projection must be shorter than b'), why: bi('b = (1, 1) уже лежит на прямой a₂, поэтому его проекция на неё — он сам.', 'b = (1, 1) already lies on the line of a₂, so its projection onto it is b itself.') },
    ],
    keys: { ru: [['перпендикуляр'], ['ортогональн']], en: [['perpendicular'], ['orthogonal']] },
    explain: bi('Плоскость, натянутая на (1, 0) и (1, 1), — вся плоскость, и b лежит в ней, так что его проекция — сам b = (1, 1), а не (2, 1). Проекции на отдельные прямые складываются в проекцию на плоскость, только когда направляющие векторы перпендикулярны; иначе их тени перекрываются. Поэтому сначала базис выпрямляют процессом Грама — Шмидта или решают нормальные уравнения.', 'The plane spanned by (1, 0) and (1, 1) is the whole plane, and b lies in it, so its projection is b = (1, 1) itself, not (2, 1). Projections onto separate lines add up to the projection onto the plane only when the direction vectors are perpendicular; otherwise their shadows overlap. That is why the basis is first straightened by the Gram–Schmidt process, or the normal equations are solved.'),
  },
  right: [{ step: 2, reason: 'orth' }, { step: 2, text: 'векторы a₁ и a₂ не перпендикулярны' }],
  wrong: [{ step: 0, reason: 'formula' }, { step: 1, reason: 'second' }],
};

export const FIND_CANCEL_AT: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m15.find-cancel-at',
    claim: bi('«Доказательство», что решение по наименьшим квадратам всегда решает систему Ax = b точно', 'A “proof” that the least-squares solution always solves the system Ax = b exactly'),
    steps: [
      bi('Решение x̂ удовлетворяет нормальным уравнениям AᵀAx̂ = Aᵀb.', 'The solution x̂ satisfies the normal equations AᵀAx̂ = Aᵀb.'),
      bi('Перенесём всё в одну сторону: Aᵀ(Ax̂ − b) = 0.', 'Move everything to one side: Aᵀ(Ax̂ − b) = 0.'),
      bi('Сократим на Aᵀ: Ax̂ − b = 0, то есть Ax̂ = b.', 'Cancel Aᵀ: Ax̂ − b = 0, that is, Ax̂ = b.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'kernel', text: bi('Aᵀ отправляет в ноль любой вектор, перпендикулярный столбцам A', 'Aᵀ sends to zero any vector perpendicular to the columns of A'), correct: true },
      { id: 'normal', text: bi('Нормальные уравнения записаны неверно', 'The normal equations are written wrongly'), why: bi('AᵀAx̂ = Aᵀb — верная запись нормальных уравнений.', 'AᵀAx̂ = Aᵀb is the right form of the normal equations.') },
      { id: 'move', text: bi('Выносить Aᵀ за скобку нельзя', 'Aᵀ cannot be taken out of the brackets'), why: bi('Можно: AᵀAx̂ − Aᵀb = Aᵀ(Ax̂ − b) по распределительному закону.', 'It can: AᵀAx̂ − Aᵀb = Aᵀ(Ax̂ − b) by the distributive law.') },
    ],
    keys: { ru: [['левое', 'ядр'], ['перпендикуляр'], ['ортогональн'], ['необрат']], en: [['left', 'null'], ['perpendicular'], ['orthogonal'], ['not', 'invertible']] },
    explain: bi('Aᵀ — прямоугольная матрица, и её ядро — левое ядро A, все векторы, перпендикулярные столбцам A. Равенство Aᵀ(Ax̂ − b) = 0 говорит только, что ошибка Ax̂ − b лежит в этом ядре, то есть перпендикулярна столбцам; нулевой она становится, лишь когда b уже лежит в пространстве столбцов.', 'Aᵀ is a rectangular matrix, and its null space is the left null space of A, all vectors perpendicular to the columns of A. The equality Aᵀ(Ax̂ − b) = 0 only says that the error Ax̂ − b lies in that null space, that is, is perpendicular to the columns; it becomes zero only when b already lies in the column space.'),
  },
  right: [{ step: 2, reason: 'kernel' }, { step: 2, text: 'ошибка перпендикулярна столбцам, но не обязана быть нулём' }],
  wrong: [{ step: 0, reason: 'normal' }, { step: 1, reason: 'move' }],
};

export const FIND_QQT: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m15.find-qqt',
    claim: bi('«Решение»: проекция b на плоскость столбцов A = QR, где Q размера 3 × 2 с ортонормированными столбцами', 'A “solution”: the projection of b onto the column plane of A = QR, where Q is 3 × 2 with orthonormal columns'),
    steps: [
      bi('Плоскость столбцов A совпадает с плоскостью столбцов Q, потому что R обратима.', 'The column plane of A is the column plane of Q, because R is invertible.'),
      bi('Проекция на плоскость столбцов Q равна QQᵀb, так как QᵀQ = I.', 'The projection onto the column plane of Q is QQᵀb, since QᵀQ = I.'),
      bi('Столбцы Q ортонормированы, поэтому QQᵀ = I, и проекция b равна самому b.', 'The columns of Q are orthonormal, so QQᵀ = I, and the projection of b is b itself.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'square', text: bi('QQᵀ = I только для квадратной Q; для 3 × 2 это матрица проекции', 'QQᵀ = I only for a square Q; for 3 × 2 it is a projection matrix'), correct: true },
      { id: 'plane', text: bi('Плоскости столбцов A и Q разные', 'The column planes of A and Q are different'), why: bi('A = QR с обратимой R: каждый столбец A — комбинация столбцов Q и наоборот.', 'A = QR with an invertible R: every column of A is a combination of the columns of Q and back.') },
      { id: 'formula', text: bi('Проекция на плоскость столбцов Q — это QᵀQb', 'The projection onto the column plane of Q is QᵀQb'), why: bi('QᵀQb = b имеет размер 2 и даже не лежит в ℝ³; проекция — Q(Qᵀb), комбинация столбцов с коэффициентами qᵢ·b.', 'QᵀQb = b has size 2 and does not even lie in ℝ³; the projection is Q(Qᵀb), the combination of the columns with coefficients qᵢ·b.') },
    ],
    keys: { ru: [['квадрат'], ['проекц'], ['3 × 2'], ['прямоугольн']], en: [['square'], ['projection'], ['3 × 2'], ['rectangular']] },
    explain: bi('Из QᵀQ = I следует QQᵀ = I только для квадратной Q. У Q размера 3 × 2 произведение QQᵀ — матрица 3 × 3 ранга 2, она проецирует на плоскость столбцов и отправляет в ноль перпендикуляр к ней, поэтому QQᵀb равно b, только если b уже лежит в плоскости.', 'QᵀQ = I implies QQᵀ = I only for a square Q. For a 3 × 2 Q the product QQᵀ is a 3 × 3 matrix of rank 2: it projects onto the plane of the columns and sends the perpendicular to zero, so QQᵀb equals b only if b already lies in the plane.'),
  },
  right: [{ step: 2, reason: 'square' }, { step: 2, text: 'Q не квадратная, поэтому QQᵀ — проекция, а не I' }],
  wrong: [{ step: 0, reason: 'plane' }, { step: 1, reason: 'formula' }],
};

export const M15_PROOFS: ProofCase[] = [CLOSEST, NORMAL, QTQ, FIND_SUM_PROJ, FIND_CANCEL_AT, FIND_QQT];
