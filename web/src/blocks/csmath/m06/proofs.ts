// Proofs of module 6: congruences can be multiplied (6.1), an inverse
// exists exactly when the gcd is 1 (6.2), Fermat's little theorem by
// necklaces after Golomb (6.3), uniqueness in the Chinese remainder theorem
// (6.5), the buckets a step fills (6.6), and three «find the error»
// problems: cancelling a non-invertible factor, the converse of Fermat's
// theorem (341 = 11·31) and Euler's theorem without the gcd condition.

import { bi } from '../../../core/i18n';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { ProofCase } from '../shared';
import { both, NT } from '../m05/prove';

const P = (x: string) => `csmath-m06-${x}`;

const CONG = { id: 'cong', text: bi('a ≡ b (mod n) означает, что n делит a − b', 'a ≡ b (mod n) means that n divides a − b') };
const BEZOUT = { id: 'bezout', text: bi('если НОД(a, b) = d, то d = a·x + b·y для некоторых целых x и y', 'if gcd(a, b) = d, then d = a·x + b·y for some integers x and y') };
const EUCLID_LEMMA = { id: 'euclid-lemma', text: bi('если n делит m·k и НОД(n, m) = 1, то n делит k', 'if n divides m·k and gcd(n, m) = 1, then n divides k') };

// ── 6.1: congruences can be multiplied ──

export const CONG_MUL = both(P('cong-mul'), bi('Если a ≡ a′ (mod n) и b ≡ b′ (mod n), то a·b ≡ a′·b′ (mod n).', 'If a ≡ a′ (mod n) and b ≡ b′ (mod n), then a·b ≡ a′·b′ (mod n).'), [
  { id: 'given', text: bi('Пусть a ≡ a′ и b ≡ b′ по модулю n.', 'Let a ≡ a′ and b ≡ b′ modulo n.') },
  { id: 'forms', text: bi('Тогда a = a′ + n·s и b = b′ + n·t для некоторых целых s и t.', 'Then a = a′ + n·s and b = b′ + n·t for some integers s and t.'), need: ['given'], by: 'def', ref: 'cong' },
  { id: 'expand', text: bi('a·b = a′·b′ + n·(a′·t + b′·s + n·s·t).', 'a·b = a′·b′ + n·(a′·t + b′·s + n·s·t).'), need: ['forms'], by: 'algebra' },
  { id: 'int', text: bi('Число в скобках целое, поэтому n делит a·b − a′·b′.', 'The number in the brackets is an integer, so n divides a·b − a′·b′.'), need: ['expand'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Значит, a·b ≡ a′·b′ (mod n).', 'So a·b ≡ a′·b′ (mod n).'), need: ['int'], by: 'def', ref: 'cong' },
], [
  { id: 'x-div', text: bi('Разделим a ≡ a′ на b ≡ b′ и получим a/b ≡ a′/b′.', 'Divide a ≡ a′ by b ≡ b′ and get a/b ≡ a′/b′.'), why: bi('делить сравнения нельзя: 2·3 ≡ 2·8 (mod 10), но 3 и 8 не сравнимы по модулю 10.', 'congruences cannot be divided: 2·3 ≡ 2·8 (mod 10), but 3 ≢ 8 (mod 10).') },
], { defs: [CONG], lemmas: [NT.closed] });

// ── 6.2: an inverse exists exactly when gcd(a, n) = 1 ──

export const INV_IFF = both(P('inv-iff'), bi('У числа a есть обратный по модулю n тогда и только тогда, когда НОД(a, n) = 1.', 'A number a has an inverse modulo n if and only if gcd(a, n) = 1.'), [
  { id: 'g1', text: bi('Пусть НОД(a, n) = 1.', 'Let gcd(a, n) = 1.') },
  { id: 'bez', text: bi('По соотношению Безу a·x + n·y = 1 для некоторых целых x и y.', 'By Bézout’s identity a·x + n·y = 1 for some integers x and y.'), need: ['g1'], by: 'lemma', ref: 'bezout' },
  { id: 'inv', text: bi('Тогда a·x − 1 = −n·y делится на n, то есть a·x ≡ 1 (mod n): x — обратный к a.', 'Then a·x − 1 = −n·y is divisible by n, that is, a·x ≡ 1 (mod n): x is the inverse of a.'), need: ['bez'], by: 'def', ref: 'cong' },
  { id: 'has', text: bi('Обратно, пусть a·x ≡ 1 (mod n) для некоторого x, и d = НОД(a, n).', 'Conversely, let a·x ≡ 1 (mod n) for some x, and let d = gcd(a, n).') },
  { id: 'eq', text: bi('Тогда a·x − 1 = n·k для некоторого целого k, то есть 1 = a·x − n·k.', 'Then a·x − 1 = n·k for some integer k, that is, 1 = a·x − n·k.'), need: ['has'], by: 'def', ref: 'cong' },
  { id: 'd1', text: bi('d делит a и n, а значит, и a·x − n·k = 1; поэтому d = 1.', 'd divides a and n, and so it divides a·x − n·k = 1; therefore d = 1.'), need: ['eq'], by: 'lemma', ref: 'closed' },
  { id: 'g', text: bi('Обе стороны доказаны: обратный существует тогда и только тогда, когда НОД(a, n) = 1.', 'Both directions are proved: the inverse exists if and only if gcd(a, n) = 1.'), need: ['inv', 'd1'], by: 'step' },
], [
  { id: 'x-prime', text: bi('Если n простое, то обратный есть у любого a, поэтому НОД не важен.', 'If n is prime, every a has an inverse, so the gcd does not matter.'), why: bi('даже при простом n у a = 0 и у кратных n обратного нет; а для составного n утверждение о простом ничего не говорит.', 'even for a prime n, a = 0 and the multiples of n have no inverse; and for a composite n a statement about primes says nothing.') },
], { defs: [CONG], lemmas: [BEZOUT, NT.closed] });

// ── 6.3: Fermat's little theorem by necklaces ──

export const FERMAT = both(P('fermat'), bi('Для простого p и натурального a число aᵖ − a делится на p (доказательство Голомба через ожерелья, 1956).', 'For a prime p and a natural a, the number aᵖ − a is divisible by p (Golomb’s proof by necklaces, 1956).'), [
  { id: 'count', text: bi('Строк из p бусин a цветов aᵖ: цвет каждой бусины выбирается из a по очереди.', 'There are aᵖ strings of p beads in a colours: the colour of each bead is chosen out of a in turn.') },
  { id: 'mono', text: bi('Одноцветных строк ровно a; остальных aᵖ − a.', 'There are exactly a one-colour strings; the rest number aᵖ − a.'), need: ['count'], by: 'algebra' },
  { id: 'period', text: bi('Если поворот на k бусин, 0 < k < p, не меняет строку, то не меняет её и поворот на НОД(k, p) = 1 бусину, ведь p простое; такая строка одноцветная.', 'If a rotation by k beads, 0 < k < p, does not change a string, neither does the rotation by gcd(k, p) = 1 bead, since p is prime; such a string has one colour.'), need: ['count'], by: 'lemma', ref: 'bezout' },
  { id: 'groups', text: bi('Значит, у неодноцветной строки все p поворотов разные, и такие строки разбиваются на кучки ровно по p строк.', 'So a string with more than one colour has p different rotations, and such strings split into heaps of exactly p strings.'), need: ['period'], by: 'step' },
  { id: 'g', text: bi('aᵖ − a строк разбиты на кучки по p, поэтому aᵖ − a делится на p.', 'The aᵖ − a strings are split into heaps of p, so aᵖ − a is divisible by p.'), need: ['mono', 'groups'], by: 'def', ref: 'div' },
], [
  { id: 'x-any', text: bi('Поворот любой строки на одну бусину даёт новую строку, поэтому все кучки по p.', 'Rotating any string by one bead gives a new string, so every heap has p strings.'), why: bi('одноцветная строка при повороте не меняется, а при составном p строка 0101 совпадает с собой после поворота на две бусины.', 'a one-colour string does not change when rotated, and for a composite p the string 0101 matches itself after a rotation by two beads.') },
], { defs: [NT.div], lemmas: [BEZOUT] });

// ── 6.4: square-and-multiply keeps result·aᵉ ──

const INVARIANT = { id: 'invariant', text: bi('свойство, верное в начале и сохраняемое каждым шагом цикла, верно после любого числа шагов', 'a property that holds at the start and is kept by every step of the loop holds after any number of steps') };

export const POW_LOOP = both(P('pow-loop'), bi('Цикл «пока e > 0: если e нечётно, result ← result·a mod n; a ← a² mod n; e ← e // 2», начатый с result = 1, a = A, e = E, заканчивается с result ≡ A^E (mod n).', 'The loop “while e > 0: if e is odd, result ← result·a mod n; a ← a² mod n; e ← e // 2”, started with result = 1, a = A, e = E, ends with result ≡ A^E (mod n).'), [
  { id: 'start', text: bi('В начале result·aᵉ = 1·A^E = A^E.', 'At the start result·aᵉ = 1·A^E = A^E.') },
  { id: 'odd', text: bi('Если e = 2k + 1, то result·aᵉ = (result·a)·(a²)ᵏ: шаг заменяет result на result·a, a на a² и e на k, и произведение не меняется.', 'If e = 2k + 1, then result·aᵉ = (result·a)·(a²)ᵏ: the step replaces result with result·a, a with a² and e with k, and the product does not change.'), need: ['start'], by: 'algebra' },
  { id: 'even', text: bi('Если e = 2k, то result·aᵉ = result·(a²)ᵏ: шаг заменяет a на a² и e на k, и произведение не меняется.', 'If e = 2k, then result·aᵉ = result·(a²)ᵏ: the step replaces a with a² and e with k, and the product does not change.'), need: ['start'], by: 'algebra' },
  { id: 'mod', text: bi('Взятие остатка заменяет число сравнимым по модулю n, а сравнения можно перемножать, поэтому произведение result·aᵉ остаётся сравнимым с A^E.', 'Taking the remainder replaces a number with one congruent modulo n, and congruences can be multiplied, so the product result·aᵉ stays congruent to A^E.'), need: ['odd', 'even'], by: 'lemma', ref: 'cong-mul' },
  { id: 'kept', text: bi('Значит, после каждого шага result·aᵉ ≡ A^E (mod n).', 'So after every step result·aᵉ ≡ A^E (mod n).'), need: ['start', 'mod'], by: 'rule', ref: 'invariant' },
  { id: 'g', text: bi('e каждый раз уменьшается вдвое и становится 0; тогда aᵉ = 1, и result ≡ A^E (mod n).', 'e is halved every time and reaches 0; then aᵉ = 1, and result ≡ A^E (mod n).'), need: ['kept'], by: 'step' },
], [
  { id: 'x-bits', text: bi('Каждый шаг умножает result на a, поэтому после E шагов result = A^E.', 'Every step multiplies result by a, so after E steps result = A^E.'), why: bi('шагов не E, а столько, сколько битов в E, и на чётном шаге result не меняется.', 'there are not E steps but as many as E has bits, and on an even step result does not change.') },
], { lemmas: [{ id: 'cong-mul', text: bi('если a ≡ a′ и b ≡ b′ (mod n), то a·b ≡ a′·b′ (mod n)', 'if a ≡ a′ and b ≡ b′ (mod n), then a·b ≡ a′·b′ (mod n)') }], rules: [INVARIANT] });

// ── 6.5: the solution of the Chinese theorem is unique ──

export const CRT_UNIQUE = both(P('crt-unique'), bi('Если НОД(m, n) = 1, x ≡ y (mod m) и x ≡ y (mod n), то x ≡ y (mod m·n). Поэтому система x ≡ r (mod m), x ≡ s (mod n) имеет не больше одного решения среди 0, …, mn − 1.', 'If gcd(m, n) = 1, x ≡ y (mod m) and x ≡ y (mod n), then x ≡ y (mod m·n). Hence the system x ≡ r (mod m), x ≡ s (mod n) has at most one solution among 0, …, mn − 1.'), [
  { id: 'given', text: bi('Пусть НОД(m, n) = 1, x ≡ y (mod m) и x ≡ y (mod n).', 'Let gcd(m, n) = 1, x ≡ y (mod m) and x ≡ y (mod n).') },
  { id: 'm', text: bi('m делит x − y: x − y = m·k для некоторого целого k.', 'm divides x − y: x − y = m·k for some integer k.'), need: ['given'], by: 'def', ref: 'cong' },
  { id: 'n', text: bi('n делит x − y = m·k.', 'n divides x − y = m·k.'), need: ['given', 'm'], by: 'def', ref: 'cong' },
  { id: 'k', text: bi('НОД(n, m) = 1, поэтому n делит k: k = n·j.', 'gcd(n, m) = 1, so n divides k: k = n·j.'), need: ['n', 'given'], by: 'lemma', ref: 'euclid-lemma' },
  { id: 'g', text: bi('Тогда x − y = m·n·j, то есть x ≡ y (mod m·n).', 'Then x − y = m·n·j, that is, x ≡ y (mod m·n).'), need: ['m', 'k'], by: 'def', ref: 'cong' },
], [
  { id: 'x-mult', text: bi('m и n делят x − y, значит, их произведение тоже делит x − y.', 'm and n divide x − y, so their product divides x − y as well.'), why: bi('без условия НОД(m, n) = 1 это неверно: 4 и 6 делят 12, а 24 не делит.', 'without gcd(m, n) = 1 this is false: 4 and 6 divide 12, but 24 does not.') },
], { defs: [CONG], lemmas: [EUCLID_LEMMA] });

// ── 6.6: keys with step s fill exactly the multiples of gcd(s, m) ──

export const BUCKETS = both(P('buckets'), bi('Ключи 0, s, 2s, … попадают в таблицу на m корзин по правилу «ключ mod m». Пусть d = НОД(s, m). Тогда номер каждой занятой корзины делится на d.', 'The keys 0, s, 2s, … go into a table of m buckets by the rule “key mod m”. Let d = gcd(s, m). Then the number of every bucket taken is divisible by d.'), [
  { id: 'key', text: bi('Ключ k·s попадает в корзину r, где k·s = m·q + r.', 'The key k·s goes into the bucket r, where k·s = m·q + r.') },
  { id: 'd', text: bi('d делит s и m: s = d·u, m = d·w.', 'd divides s and m: s = d·u, m = d·w.') },
  { id: 'r', text: bi('r = k·s − m·q = d·(k·u − q·w).', 'r = k·s − m·q = d·(k·u − q·w).'), need: ['key', 'd'], by: 'algebra' },
  { id: 'g', text: bi('Число k·u − q·w целое, поэтому d делит r: заняты только корзины с номерами, кратными d.', 'The number k·u − q·w is an integer, so d divides r: only buckets with numbers divisible by d are taken.'), need: ['r'], by: 'lemma', ref: 'closed' },
], [
  { id: 'x-s', text: bi('Значит, номер корзины делится на s.', 'So the bucket number is divisible by s.'), why: bi('нет: при s = 6 и m = 1000 ключ 1002 попадает в корзину 2, а 2 на 6 не делится; номера делятся только на НОД(6, 1000) = 2.', 'no: with s = 6 and m = 1000 the key 1002 goes into bucket 2, which is not divisible by 6; the numbers are divisible only by gcd(6, 1000) = 2.') },
], { lemmas: [NT.closed] });

// ── find the error ──

export const FIND_CANCEL: FindErrorProblem = {
  id: P('find-cancel'),
  claim: bi('«Теорема»: если 4x ≡ 4y (mod 12), то x ≡ y (mod 12). «Доказательство».', '“Theorem”: if 4x ≡ 4y (mod 12), then x ≡ y (mod 12). “Proof”.'),
  steps: [
    bi('Пусть 4x ≡ 4y (mod 12).', 'Let 4x ≡ 4y (mod 12).'),
    bi('Умножим обе части на обратный к 4 по модулю 12.', 'Multiply both sides by the inverse of 4 modulo 12.'),
    bi('Получим x ≡ y (mod 12).', 'We get x ≡ y (mod 12).'),
  ],
  wrong: 1,
  reasons: [
    { id: 'noinv', text: bi('У 4 нет обратного по модулю 12, потому что НОД(4, 12) = 4. Контрпример: 4·1 ≡ 4·4 (mod 12), но 1 и 4 дают разные остатки.', '4 has no inverse modulo 12, because gcd(4, 12) = 4. A counterexample: 4·1 ≡ 4·4 (mod 12), but 1 and 4 leave different remainders.'), correct: true },
    { id: 'mul', text: bi('Сравнения нельзя умножать на число.', 'Congruences cannot be multiplied by a number.'), why: bi('можно: если a ≡ b, то c·a ≡ c·b.', 'they can: if a ≡ b, then c·a ≡ c·b.') },
    { id: 'end', text: bi('Шаг 3 не следует из шага 2.', 'Step 3 does not follow from step 2.'), why: bi('если бы обратный существовал, шаг 3 следовал бы; ошибка в том, что его нет.', 'if the inverse existed, step 3 would follow; the error is that it does not exist.') },
  ],
  keys: { ru: [['нет', 'обратн'], ['НОД', '4'], ['1', '4', 'остат']], en: [['no', 'inverse'], ['gcd', '4'], ['not', 'invertible']] },
  explain: bi('Шаг 2 опирается на обратный к 4, а его нет: НОД(4, 12) = 4. Поэтому сокращать на 4 нельзя: 4 ≡ 16 (mod 12), но 1 ≢ 4 (mod 12). Верно только x ≡ y (mod 3), то есть по модулю 12 / НОД(4, 12).', 'Step 2 rests on the inverse of 4, which does not exist: gcd(4, 12) = 4. So 4 cannot be cancelled: 4 ≡ 16 (mod 12), but 1 ≢ 4 (mod 12). Only x ≡ y (mod 3) holds, that is, modulo 12 / gcd(4, 12).'),
};
export const FIND_CANCEL_CASE: ProofCase = { mode: 'finderror', problem: FIND_CANCEL, right: [{ step: 1, reason: 'noinv' }, { step: 1, text: 'у 4 нет обратного, НОД(4, 12) = 4' }], wrong: [{ step: 0, reason: 'mul' }, { step: 2, reason: 'end' }] };

export const FIND_CONVERSE: FindErrorProblem = {
  id: P('find-converse'),
  claim: bi('«Теорема»: 341 — простое число. «Доказательство» через малую теорему Ферма.', '“Theorem”: 341 is prime. “Proof” through Fermat’s little theorem.'),
  steps: [
    bi('Вычислим 2³⁴⁰ mod 341 быстрым возведением в степень: получается 1.', 'Compute 2³⁴⁰ mod 341 by fast exponentiation: the result is 1.'),
    bi('По малой теореме Ферма для простого p верно 2ᵖ⁻¹ ≡ 1 (mod p).', 'By Fermat’s little theorem, for a prime p, 2ᵖ⁻¹ ≡ 1 (mod p).'),
    bi('Для p = 341 это равенство выполняется, значит, 341 простое.', 'For p = 341 the congruence holds, so 341 is prime.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'converse', text: bi('Теорема Ферма говорит «если p простое, то 2ᵖ⁻¹ ≡ 1», а не обратное. 341 = 11·31 составное, хотя сравнение для него выполняется.', 'Fermat’s theorem says “if p is prime, then 2ᵖ⁻¹ ≡ 1”, not the converse. 341 = 11·31 is composite, although the congruence holds for it.'), correct: true },
    { id: 'calc', text: bi('2³⁴⁰ mod 341 не равно 1.', '2³⁴⁰ mod 341 is not 1.'), why: bi('равно: 341 — наименьшее составное число, которое проходит эту проверку с основанием 2.', 'it is: 341 is the smallest composite number that passes this check with base 2.') },
    { id: 'thm', text: bi('Теорема Ферма сформулирована неверно.', 'Fermat’s theorem is stated wrongly.'), why: bi('для простого p и a, не делящегося на p, aᵖ⁻¹ ≡ 1; для a = 2 и нечётного p это верно.', 'for a prime p and a not divisible by p, aᵖ⁻¹ ≡ 1; for a = 2 and an odd p this holds.') },
  ],
  keys: { ru: [['обратн'], ['11', '31'], ['не следует']], en: [['converse'], ['11', '31'], ['does not follow']] },
  explain: bi('Шаг 3 обращает теорему. Из «p простое ⇒ 2ᵖ⁻¹ ≡ 1» не следует «2ᵖ⁻¹ ≡ 1 ⇒ p простое». 341 = 11·31, и всё же 2³⁴⁰ ≡ 1 (mod 341). Такие числа называют псевдопростыми, и поэтому проверка по теореме Ферма может только отбросить составное число, но не доказать простоту.', 'Step 3 reverses the theorem. “p is prime ⇒ 2ᵖ⁻¹ ≡ 1” does not give “2ᵖ⁻¹ ≡ 1 ⇒ p is prime”. 341 = 11·31, and still 2³⁴⁰ ≡ 1 (mod 341). Such numbers are called pseudoprimes, and that is why a check by Fermat’s theorem can only reject a composite number, not prove primality.'),
};
export const FIND_CONVERSE_CASE: ProofCase = { mode: 'finderror', problem: FIND_CONVERSE, right: [{ step: 2, reason: 'converse' }, { step: 2, text: '341 = 11 · 31' }], wrong: [{ step: 0, reason: 'calc' }, { step: 1, reason: 'thm' }] };

export const FIND_EULER: FindErrorProblem = {
  id: P('find-euler'),
  claim: bi('«Теорема»: 6¹⁰⁰ ≡ 1 (mod 10). «Доказательство» через теорему Эйлера.', '“Theorem”: 6¹⁰⁰ ≡ 1 (mod 10). “Proof” through Euler’s theorem.'),
  steps: [
    bi('φ(10) = 4: числа 1, 3, 7 и 9 не имеют общих делителей с 10.', 'φ(10) = 4: the numbers 1, 3, 7 and 9 have no common divisors with 10.'),
    bi('По теореме Эйлера 6⁴ ≡ 1 (mod 10).', 'By Euler’s theorem 6⁴ ≡ 1 (mod 10).'),
    bi('6¹⁰⁰ = (6⁴)²⁵ ≡ 1²⁵ = 1 (mod 10).', '6¹⁰⁰ = (6⁴)²⁵ ≡ 1²⁵ = 1 (mod 10).'),
  ],
  wrong: 1,
  reasons: [
    { id: 'gcd', text: bi('Теорема Эйлера требует НОД(a, n) = 1, а НОД(6, 10) = 2. На деле 6⁴ = 1296 ≡ 6 (mod 10).', 'Euler’s theorem requires gcd(a, n) = 1, while gcd(6, 10) = 2. In fact 6⁴ = 1296 ≡ 6 (mod 10).'), correct: true },
    { id: 'phi', text: bi('φ(10) посчитана неверно.', 'φ(10) is computed wrongly.'), why: bi('φ(10) = 4 верно.', 'φ(10) = 4 is right.') },
    { id: 'pow', text: bi('Нельзя возводить сравнение в степень.', 'A congruence cannot be raised to a power.'), why: bi('можно: это повторное умножение сравнений.', 'it can: this is repeated multiplication of congruences.') },
  ],
  keys: { ru: [['НОД', '2'], ['1296'], ['не взаимн']], en: [['gcd', '2'], ['1296'], ['not', 'coprime']] },
  explain: bi('Шаг 2 применяет теорему Эйлера к 6, хотя у 6 и 10 общий делитель 2. Любая степень 6 оканчивается на 6, поэтому 6¹⁰⁰ ≡ 6 (mod 10).', 'Step 2 applies Euler’s theorem to 6, although 6 and 10 share the divisor 2. Every power of 6 ends in 6, so 6¹⁰⁰ ≡ 6 (mod 10).'),
};
export const FIND_EULER_CASE: ProofCase = { mode: 'finderror', problem: FIND_EULER, right: [{ step: 1, reason: 'gcd' }, { step: 1, text: 'НОД(6, 10) = 2, 6^4 = 1296' }], wrong: [{ step: 0, reason: 'phi' }, { step: 2, reason: 'pow' }] };

export const M06_PROOFS: ProofCase[] = [
  CONG_MUL.blocks, CONG_MUL.steps, INV_IFF.blocks, INV_IFF.steps, FERMAT.blocks, FERMAT.steps, POW_LOOP.blocks, POW_LOOP.steps, CRT_UNIQUE.blocks, CRT_UNIQUE.steps, BUCKETS.blocks, BUCKETS.steps,
  FIND_CANCEL_CASE, FIND_CONVERSE_CASE, FIND_EULER_CASE,
];
