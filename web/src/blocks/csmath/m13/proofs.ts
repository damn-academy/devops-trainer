// Proof problems of module 13 with right and wrong answers (ProofCase), so
// the course test runs each through proofsteps: the short proof of every
// theory lesson (blocks with distractors) and the three «find the error»
// tasks of the problems book.

import { bi } from '../../../core/i18n';
import type { ProofCase } from '../shared';

// ── 13.1: a number can be multiplied into a sum ──

export const DISTRIB: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m13.distrib',
    statement: bi('Для любых векторов u, v плоскости и любого числа k выполнено k(u + v) = ku + kv.', 'For any vectors u, v of the plane and any number k, k(u + v) = ku + kv.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть u = (u₁; u₂), v = (v₁; v₂), а k — число.', 'Let u = (u₁; u₂), v = (v₁; v₂), and let k be a number.') },
      { id: 'b', text: bi('По правилу сложения u + v = (u₁ + v₁; u₂ + v₂).', 'By the rule of addition u + v = (u₁ + v₁; u₂ + v₂).'), need: 'a' },
      { id: 'c', text: bi('По правилу умножения на число k(u + v) = (k(u₁ + v₁); k(u₂ + v₂)).', 'By the rule of scaling k(u + v) = (k(u₁ + v₁); k(u₂ + v₂)).'), need: 'b' },
      { id: 'd', text: bi('Для чисел k(u₁ + v₁) = ku₁ + kv₁ и k(u₂ + v₂) = ku₂ + kv₂, поэтому k(u + v) = (ku₁ + kv₁; ku₂ + kv₂).', 'For numbers k(u₁ + v₁) = ku₁ + kv₁ and k(u₂ + v₂) = ku₂ + kv₂, so k(u + v) = (ku₁ + kv₁; ku₂ + kv₂).'), need: 'c' },
      { id: 'e', text: bi('С другой стороны, ku = (ku₁; ku₂), kv = (kv₁; kv₂), и ku + kv = (ku₁ + kv₁; ku₂ + kv₂).', 'On the other hand, ku = (ku₁; ku₂), kv = (kv₁; kv₂), and ku + kv = (ku₁ + kv₁; ku₂ + kv₂).'), need: 'a' },
      { id: 'g', text: bi('Координаты совпадают, значит, k(u + v) = ku + kv.', 'The coordinates agree, so k(u + v) = ku + kv.'), need: { all: ['d', 'e'] } },
      { id: 'x1', text: bi('Нарисуем пример с u = (1; 0), v = (0; 1) и k = 2: обе стороны дают (2; 2), значит, равенство верно всегда.', 'Draw an example with u = (1; 0), v = (0; 1) and k = 2: both sides give (2; 2), so the equality always holds.'), distractor: bi('один пример ничего не доказывает: нужно рассуждение для любых координат.', 'one example proves nothing: the argument must work for any coordinates.') },
      { id: 'x2', text: bi('По правилу умножения k(u + v) = (ku₁ + v₁; ku₂ + v₂).', 'By the rule of scaling k(u + v) = (ku₁ + v₁; ku₂ + v₂).'), distractor: bi('на k умножается вся координата u₁ + v₁, а не только её первое слагаемое.', 'k multiplies the whole coordinate u₁ + v₁, not only its first term.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'e', 'g'], ['a', 'e', 'b', 'c', 'd', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'b', 'x2', 'd', 'e', 'g'], ['a', 'b', 'c', 'e', 'g']],
};

// ── 13.2: a vector that is a combination of the others adds nothing to the span ──

export const SPAN_REDUNDANT: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m13.span-redundant',
    statement: bi('Если w = su + tv для некоторых чисел s и t, то каждая комбинация векторов u, v, w — это комбинация одних u и v.', 'If w = su + tv for some numbers s and t, then every combination of the vectors u, v, w is a combination of u and v alone.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть w = su + tv.', 'Let w = su + tv.') },
      { id: 'b', text: bi('Возьмём любую комбинацию x = au + bv + cw.', 'Take any combination x = au + bv + cw.'), need: 'a' },
      { id: 'c', text: bi('Подставим w: x = au + bv + c(su + tv).', 'Substitute w: x = au + bv + c(su + tv).'), need: 'b' },
      { id: 'd', text: bi('Раскроем скобки и соберём слагаемые: x = (a + cs)u + (b + ct)v.', 'Expand and collect the terms: x = (a + cs)u + (b + ct)v.'), need: 'c' },
      { id: 'g', text: bi('Числа a + cs и b + ct — коэффициенты, значит, x — комбинация u и v.', 'The numbers a + cs and b + ct are coefficients, so x is a combination of u and v.'), need: 'd' },
      { id: 'x1', text: bi('Значит, x = au + bv: слагаемое cw можно просто отбросить.', 'So x = au + bv: the term cw can simply be dropped.'), distractor: bi('отбросить cw нельзя, если c ≠ 0: оно сдвигает точку. Его нужно выразить через u и v.', 'cw cannot be dropped when c ≠ 0: it moves the point. It has to be expressed through u and v.') },
      { id: 'x2', text: bi('Раскроем скобки: x = (a + s)u + (b + t)v.', 'Expand: x = (a + s)u + (b + t)v.'), distractor: bi('множитель c потерян: c(su + tv) = (cs)u + (ct)v.', 'the factor c was lost: c(su + tv) = (cs)u + (ct)v.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g']],
  wrong: [['a', 'b', 'x1', 'g'], ['a', 'b', 'c', 'x2', 'g'], ['a', 'b', 'd', 'c', 'g']],
};

// ── 13.3: Pythagoras from the dot product ──

export const PYTHAGORAS: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m13.pythagoras',
    statement: bi('Если u · v = 0, то |u + v|² = |u|² + |v|².', 'If u · v = 0, then |u + v|² = |u|² + |v|².'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть u · v = 0.', 'Let u · v = 0.') },
      { id: 'b', text: bi('Квадрат длины — скалярное произведение вектора на себя: |u + v|² = (u + v) · (u + v).', 'The square of the length is the dot product of a vector with itself: |u + v|² = (u + v) · (u + v).'), need: 'a' },
      { id: 'c', text: bi('Раскроем скобки по правилам скалярного произведения: (u + v) · (u + v) = u · u + 2 u · v + v · v.', 'Expand by the rules of the dot product: (u + v) · (u + v) = u · u + 2 u · v + v · v.'), need: 'b' },
      { id: 'd', text: bi('Средний член равен нулю, потому что u · v = 0.', 'The middle term is zero, because u · v = 0.'), need: 'c' },
      { id: 'g', text: bi('Остаётся u · u + v · v = |u|² + |v|².', 'What remains is u · u + v · v = |u|² + |v|².'), need: 'd' },
      { id: 'x1', text: bi('|u + v| = |u| + |v|, поэтому |u + v|² = |u|² + |v|².', '|u + v| = |u| + |v|, so |u + v|² = |u|² + |v|².'), distractor: bi('длины не складываются: у катетов 3 и 4 гипотенуза 5, а не 7. И даже из |u + v| = |u| + |v| после возведения в квадрат вышел бы удвоенный член 2|u||v|.', 'lengths do not add: legs 3 and 4 give a hypotenuse of 5, not 7. And squaring |u + v| = |u| + |v| would produce the doubled term 2|u||v|.') },
      { id: 'x2', text: bi('Раскроем скобки: (u + v) · (u + v) = u · u + v · v.', 'Expand: (u + v) · (u + v) = u · u + v · v.'), distractor: bi('при раскрытии скобок пропали перекрёстные члены u · v + v · u = 2 u · v; без условия u · v = 0 они не исчезают.', 'expanding lost the cross terms u · v + v · u = 2 u · v; they do not vanish without the condition u · v = 0.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g']],
  wrong: [['a', 'x1', 'g'], ['a', 'b', 'x2', 'g'], ['a', 'b', 'd', 'c', 'g']],
};

// ── 13.4: cosine similarity ignores length ──

export const COS_SCALE: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m13.cos-scale',
    statement: bi('Если k > 0, то косинусное сходство векторов ku и v равно косинусному сходству u и v.', 'If k > 0, then the cosine similarity of ku and v equals the cosine similarity of u and v.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Пусть k > 0, а u и v ненулевые.', 'Let k > 0, and let u and v be nonzero.') },
      { id: 'b', text: bi('Скалярное произведение: (ku) · v = k (u · v).', 'The dot product: (ku) · v = k (u · v).'), need: 'a' },
      { id: 'c', text: bi('Длина: |ku| = √(k²(u · u)) = |k| · |u| = k|u|, потому что k > 0.', 'The length: |ku| = √(k²(u · u)) = |k| · |u| = k|u|, because k > 0.'), need: 'a' },
      { id: 'd', text: bi('Сходство: (ku) · v / (|ku||v|) = k(u · v) / (k|u||v|).', 'The similarity: (ku) · v / (|ku||v|) = k(u · v) / (k|u||v|).'), need: { all: ['b', 'c'] } },
      { id: 'g', text: bi('Множитель k сокращается, и остаётся u · v / (|u||v|), сходство u и v.', 'The factor k cancels, leaving u · v / (|u||v|), the similarity of u and v.'), need: 'd' },
      { id: 'x1', text: bi('Длина: |ku| = |u|, потому что умножение на число не меняет длину.', 'The length: |ku| = |u|, because scaling does not change the length.'), distractor: bi('умножение на k растягивает стрелку в k раз, и длина тоже растёт в k раз.', 'scaling by k stretches the arrow k times, and the length grows k times too.') },
      { id: 'x2', text: bi('Длина: |ku| = k²|u|.', 'The length: |ku| = k²|u|.'), distractor: bi('под корнем стоит k², но корень из него — |k|, а не k².', 'k² stands under the root, but its root is |k|, not k².') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['a', 'c', 'b', 'd', 'g']],
  wrong: [['a', 'b', 'x1', 'd', 'g'], ['a', 'b', 'x2', 'd', 'g'], ['a', 'b', 'd', 'g']],
};

// ── 13.5: the solutions of one homogeneous equation form a subspace ──

export const SOLUTIONS_SUBSPACE: ProofCase = {
  mode: 'blocks',
  problem: {
    id: 'csmath.m13.solutions-subspace',
    statement: bi('Множество S всех векторов (x; y; z), для которых x + 2y − z = 0, — подпространство.', 'The set S of all vectors (x; y; z) with x + 2y − z = 0 is a subspace.'),
    goal: 'g',
    blocks: [
      { id: 'a', text: bi('Нулевой вектор лежит в S: 0 + 2·0 − 0 = 0.', 'The zero vector lies in S: 0 + 2·0 − 0 = 0.') },
      { id: 'b', text: bi('Пусть p = (x₁; y₁; z₁) и q = (x₂; y₂; z₂) лежат в S, то есть x₁ + 2y₁ − z₁ = 0 и x₂ + 2y₂ − z₂ = 0.', 'Let p = (x₁; y₁; z₁) and q = (x₂; y₂; z₂) lie in S, that is, x₁ + 2y₁ − z₁ = 0 and x₂ + 2y₂ − z₂ = 0.'), group: 'add' },
      { id: 'c', text: bi('Для суммы: (x₁ + x₂) + 2(y₁ + y₂) − (z₁ + z₂) = 0 + 0 = 0, значит, p + q лежит в S.', 'For the sum: (x₁ + x₂) + 2(y₁ + y₂) − (z₁ + z₂) = 0 + 0 = 0, so p + q lies in S.'), need: 'b', group: 'add' },
      { id: 'd', text: bi('Для числа k: kx₁ + 2ky₁ − kz₁ = k·0 = 0, значит, kp лежит в S.', 'For a number k: kx₁ + 2ky₁ − kz₁ = k·0 = 0, so kp lies in S.'), need: 'b', group: 'scale' },
      { id: 'g', text: bi('S содержит ноль и не выпускает за свои пределы сложение и умножение на число, значит, S — подпространство.', 'S contains zero and keeps addition and scaling inside, so S is a subspace.'), need: { all: ['a', 'c', 'd'] } },
      { id: 'x1', text: bi('Вектор (1; 0; 1) лежит в S, и (2; 0; 2) тоже, значит, S замкнуто относительно сложения.', 'The vector (1; 0; 1) lies in S, and so does (2; 0; 2), so S is closed under addition.'), distractor: bi('два примера не доказывают замкнутость: нужно рассуждение для любых векторов из S.', 'two examples do not prove closure: the argument must work for any vectors of S.') },
      { id: 'x2', text: bi('Для суммы: (x₁ + x₂) + 2(y₁ + y₂) − (z₁ + z₂) = 1, потому что каждое слагаемое равно нулю или единице.', 'For the sum: (x₁ + x₂) + 2(y₁ + y₂) − (z₁ + z₂) = 1, because each term is zero or one.'), distractor: bi('сумма раскладывается на два выражения, каждое из которых равно нулю, и в итоге получается 0.', 'the sum splits into two expressions, each equal to zero, and the result is 0.') },
    ],
  },
  right: [['a', 'b', 'c', 'd', 'g'], ['b', 'c', 'd', 'a', 'g']],
  wrong: [['a', 'x1', 'd', 'g'], ['a', 'b', 'x2', 'd', 'g'], ['a', 'b', 'c', 'g']],
};

// ── problems book: find the error ──

export const FIND_PAIRWISE: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m13.find-pairwise',
    claim: bi('«Доказательство», что векторы (1; 2; 3), (4; 5; 6), (7; 8; 9) независимы', 'A “proof” that the vectors (1; 2; 3), (4; 5; 6), (7; 8; 9) are independent'),
    steps: [
      bi('Ни один из трёх векторов не равен нулю.', 'None of the three vectors is zero.'),
      bi('Ни один вектор не получается из другого умножением на число: отношения координат разные.', 'No vector is a multiple of another: the ratios of coordinates differ.'),
      bi('Если никакие два вектора не лежат на одной прямой, то вся тройка независима.', 'If no two vectors lie on one line, the whole triple is independent.'),
      bi('Значит, векторы независимы.', 'So the vectors are independent.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'pair', text: bi('Попарная непараллельность не исключает, что третий вектор — комбинация двух других', 'Being pairwise non-parallel does not rule out that the third vector is a combination of the other two'), correct: true },
      { id: 'zero', text: bi('Нулевой вектор здесь всё-таки есть', 'There is a zero vector here after all'), why: bi('Все три вектора ненулевые, первый шаг верен.', 'All three vectors are nonzero; the first step is right.') },
      { id: 'ratio', text: bi('Отношения координат посчитаны неверно', 'The ratios of coordinates were computed wrongly'), why: bi('1 : 4, 2 : 5 и 3 : 6 действительно разные, второй шаг верен.', '1 : 4, 2 : 5 and 3 : 6 really differ; the second step is right.') },
    ],
    keys: { ru: [['комбинац'], ['выража'], ['2', 'минус']], en: [['combination'], ['express'], ['2', 'minus']] },
    explain: bi('(7; 8; 9) = 2·(4; 5; 6) − (1; 2; 3): третий вектор — комбинация первых двух, и все три лежат в одной плоскости. Для независимости нужно, чтобы ни один вектор не выражался через остальные, а не только через какой-то один.', '(7; 8; 9) = 2·(4; 5; 6) − (1; 2; 3): the third vector is a combination of the first two, and all three lie in one plane. Independence needs that no vector is a combination of the others, not just of one other.'),
  },
  right: [{ step: 2, reason: 'pair' }, { step: 2, text: 'третий вектор — комбинация двух первых' }],
  wrong: [{ step: 1, reason: 'ratio' }, { step: 0, reason: 'zero' }, { step: 3, reason: 'pair' }],
};

export const FIND_LENGTHS: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m13.find-lengths',
    claim: bi('«Решение»: найти длину u + v для u = (3; 0) и v = (0; 4)', 'A “solution”: find the length of u + v for u = (3; 0) and v = (0; 4)'),
    steps: [
      bi('Длина u равна √(3² + 0²) = 3.', 'The length of u is √(3² + 0²) = 3.'),
      bi('Длина v равна √(0² + 4²) = 4.', 'The length of v is √(0² + 4²) = 4.'),
      bi('Длина суммы — сумма длин: |u + v| = 3 + 4 = 7.', 'The length of a sum is the sum of the lengths: |u + v| = 3 + 4 = 7.'),
    ],
    wrong: 2,
    reasons: [
      { id: 'add', text: bi('Длины не складываются, если векторы смотрят в разные стороны', 'Lengths do not add when the vectors point in different directions'), correct: true },
      { id: 'root', text: bi('Длина u посчитана неверно', 'The length of u was computed wrongly'), why: bi('√9 = 3, первый шаг верен.', '√9 = 3; the first step is right.') },
      { id: 'sq', text: bi('Нужно было складывать квадраты длин, а не сами длины, и ответ 25', 'The squares of the lengths should have been added, and the answer is 25'), why: bi('Квадраты складываются, но длина — корень из суммы: √25 = 5, а не 25.', 'The squares do add, but the length is the root of the sum: √25 = 5, not 25.') },
    ],
    keys: { ru: [['не', 'склады'], ['сумм', 'координат'], ['5']], en: [['not', 'add'], ['sum', 'coordinat'], ['5']] },
    explain: bi('u + v = (3; 4), его длина √(9 + 16) = 5. Длины складываются, только когда векторы смотрят в одну сторону; в остальных случаях длина суммы меньше суммы длин.', 'u + v = (3; 4), and its length is √(9 + 16) = 5. Lengths add only when the vectors point the same way; otherwise the length of the sum is less than the sum of the lengths.'),
  },
  right: [{ step: 2, reason: 'add' }, { step: 2, text: 'длина суммы не равна сумме длин, ответ 5' }],
  wrong: [{ step: 2, reason: 'sq' }, { step: 0, reason: 'root' }],
};

export const FIND_SUBSPACE: ProofCase = {
  mode: 'finderror',
  problem: {
    id: 'csmath.m13.find-subspace',
    claim: bi('«Доказательство», что векторы (x; y) с x + y = 1 образуют подпространство', 'A “proof” that the vectors (x; y) with x + y = 1 form a subspace'),
    steps: [
      bi('Векторы (1; 0) и (0; 1) лежат в множестве: 1 + 0 = 1 и 0 + 1 = 1.', 'The vectors (1; 0) and (0; 1) lie in the set: 1 + 0 = 1 and 0 + 1 = 1.'),
      bi('Множество — прямая на плоскости, а прямая — подпространство.', 'The set is a line in the plane, and a line is a subspace.'),
      bi('Значит, векторы с x + y = 1 образуют подпространство.', 'So the vectors with x + y = 1 form a subspace.'),
    ],
    wrong: 1,
    reasons: [
      { id: 'origin', text: bi('Подпространство обязано проходить через ноль, а эта прямая через (0; 0) не проходит', 'A subspace must pass through zero, and this line does not pass through (0; 0)'), correct: true },
      { id: 'points', text: bi('(1; 0) не лежит в множестве', '(1; 0) does not lie in the set'), why: bi('1 + 0 = 1, так что лежит; первый шаг верен.', '1 + 0 = 1, so it does; the first step is right.') },
      { id: 'notline', text: bi('Множество вовсе не прямая', 'The set is not a line at all'), why: bi('Множество — прямая y = 1 − x; ошибка в том, что не всякая прямая — подпространство.', 'The set is the line y = 1 − x; the mistake is that not every line is a subspace.') },
    ],
    keys: { ru: [['нол', 'проход'], ['нулев'], ['сумм', '2']], en: [['zero', 'not'], ['origin'], ['sum', '2']] },
    explain: bi('Подпространство — только прямая через начало координат. Здесь (1; 0) + (0; 1) = (1; 1), а 1 + 1 = 2 ≠ 1: сумма двух векторов множества из него выпала, и нулевого вектора в нём нет.', 'Only a line through the origin is a subspace. Here (1; 0) + (0; 1) = (1; 1), and 1 + 1 = 2 ≠ 1: the sum of two vectors of the set fell out of it, and the zero vector is not in it.'),
  },
  right: [{ step: 1, reason: 'origin' }, { step: 1, text: 'прямая не проходит через ноль' }],
  wrong: [{ step: 0, reason: 'points' }, { step: 1, reason: 'notline' }, { step: 2, reason: 'origin' }],
};

export const M13_PROOFS: ProofCase[] = [DISTRIB, SPAN_REDUNDANT, PYTHAGORAS, COS_SCALE, SOLUTIONS_SUBSPACE, FIND_PAIRWISE, FIND_LENGTHS, FIND_SUBSPACE];
