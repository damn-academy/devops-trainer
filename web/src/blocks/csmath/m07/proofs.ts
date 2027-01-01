// Proofs of module 7: the one-time pad decrypts (7.1), Diffie–Hellman gives
// both sides one secret (7.2), RSA decryption returns m — first for m coprime
// to n through Euler's theorem, then for every m through Fermat's little
// theorem modulo p and modulo q and the Chinese remainder theorem (7.3), the
// broadcast attack recovers m³ exactly (7.4), the third point of a chord
// (7.5), and three «find the error» problems: a reused pad, Eve's product
// A·B, and an exponent e that shares a divisor with φ(n).

import { bi } from '../../../core/i18n';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { ProofCase } from '../shared';
import { both, NT } from '../m05/prove';

const P = (x: string) => `csmath-m07-${x}`;

const XOR = { id: 'xor', text: bi('x ⊕ x = 0, x ⊕ 0 = x, а порядок и расстановка скобок в XOR не важны', 'x ⊕ x = 0, x ⊕ 0 = x, and the order and grouping in XOR do not matter') };
const POW = { id: 'pow', text: bi('(xᵃ)ᵇ = xᵃᵇ = (xᵇ)ᵃ для натуральных a и b', '(xᵃ)ᵇ = xᵃᵇ = (xᵇ)ᵃ for natural a and b') };
const CONG_MUL = { id: 'cong-mul', text: bi('сравнения по одному модулю можно перемножать и возводить в степень', 'congruences modulo one number can be multiplied and raised to powers') };
const EULER = { id: 'euler', text: bi('теорема Эйлера: если НОД(m, n) = 1, то mᵠ⁽ⁿ⁾ ≡ 1 (mod n)', 'Euler’s theorem: if gcd(m, n) = 1, then mᵠ⁽ⁿ⁾ ≡ 1 (mod n)') };
const FERMAT = { id: 'fermat', text: bi('малая теорема Ферма: для простого p и любого целого m верно mᵖ ≡ m (mod p), а если p не делит m, то mᵖ⁻¹ ≡ 1 (mod p)', 'Fermat’s little theorem: for a prime p and any integer m, mᵖ ≡ m (mod p), and if p does not divide m, then mᵖ⁻¹ ≡ 1 (mod p)') };
const CRT = { id: 'crt', text: bi('китайская теорема об остатках: если числа попарно взаимно просты и каждое делит x − y, то их произведение делит x − y; решение системы единственно по модулю произведения', 'the Chinese remainder theorem: if pairwise coprime numbers each divide x − y, their product divides x − y; a system has one solution modulo the product') };
const RSA_KEY = { id: 'rsa-key', text: bi('ключ RSA: n = p·q для разных простых p и q, φ(n) = (p − 1)(q − 1), e·d = 1 + k·φ(n) для целого k ≥ 0', 'an RSA key: n = p·q for different primes p and q, φ(n) = (p − 1)(q − 1), e·d = 1 + k·φ(n) for an integer k ≥ 0') };
const DH = { id: 'dh', text: bi('обмен Диффи — Хеллмана: A = gᵃ mod p, B = gᵇ mod p; Алиса считает Bᵃ mod p, Боб считает Aᵇ mod p', 'the Diffie–Hellman exchange: A = gᵃ mod p, B = gᵇ mod p; Alice computes Bᵃ mod p, Bob computes Aᵇ mod p') };

// ── 7.1: the one-time pad decrypts ──

export const OTP = both(P('otp'), bi('Если c = m ⊕ k, то c ⊕ k = m.', 'If c = m ⊕ k, then c ⊕ k = m.'), [
  { id: 'given', text: bi('Пусть c = m ⊕ k.', 'Let c = m ⊕ k.') },
  { id: 'sub', text: bi('c ⊕ k = (m ⊕ k) ⊕ k.', 'c ⊕ k = (m ⊕ k) ⊕ k.'), need: ['given'], by: 'algebra' },
  { id: 'assoc', text: bi('(m ⊕ k) ⊕ k = m ⊕ (k ⊕ k).', '(m ⊕ k) ⊕ k = m ⊕ (k ⊕ k).'), need: ['sub'], by: 'lemma', ref: 'xor' },
  { id: 'zero', text: bi('k ⊕ k = 0, поэтому m ⊕ (k ⊕ k) = m ⊕ 0 = m.', 'k ⊕ k = 0, so m ⊕ (k ⊕ k) = m ⊕ 0 = m.'), need: ['assoc'], by: 'lemma', ref: 'xor' },
  { id: 'g', text: bi('Значит, c ⊕ k = m.', 'So c ⊕ k = m.'), need: ['zero'], by: 'step' },
], [
  { id: 'x-sum', text: bi('c ⊕ k = m + 2k.', 'c ⊕ k = m + 2k.'), why: bi('XOR — сложение битов по модулю 2 без переноса, поэтому k ⊕ k даёт 0, а не 2k.', 'XOR adds bits modulo 2 with no carry, so k ⊕ k gives 0, not 2k.') },
], { lemmas: [XOR] });

// ── 7.2: Diffie–Hellman gives one secret ──

export const DH_CORRECT = both(P('dh'), bi('В обмене Диффи — Хеллмана Алиса и Боб получают одно и то же число gᵃᵇ mod p.', 'In the Diffie–Hellman exchange Alice and Bob get one and the same number gᵃᵇ mod p.'), [
  { id: 'given', text: bi('Алиса получила B ≡ gᵇ, Боб получил A ≡ gᵃ (mod p).', 'Alice received B ≡ gᵇ, Bob received A ≡ gᵃ (mod p).'), by: 'def', ref: 'dh' },
  { id: 'alice', text: bi('Алиса считает Bᵃ ≡ (gᵇ)ᵃ (mod p).', 'Alice computes Bᵃ ≡ (gᵇ)ᵃ (mod p).'), need: ['given'], by: 'lemma', ref: 'cong-mul' },
  { id: 'bob', text: bi('Боб считает Aᵇ ≡ (gᵃ)ᵇ (mod p).', 'Bob computes Aᵇ ≡ (gᵃ)ᵇ (mod p).'), need: ['given'], by: 'lemma', ref: 'cong-mul' },
  { id: 'same', text: bi('(gᵇ)ᵃ = gᵃᵇ = (gᵃ)ᵇ.', '(gᵇ)ᵃ = gᵃᵇ = (gᵃ)ᵇ.'), need: ['alice', 'bob'], by: 'lemma', ref: 'pow' },
  { id: 'g', text: bi('Значит, Bᵃ ≡ Aᵇ ≡ gᵃᵇ (mod p): у обоих одно число.', 'So Bᵃ ≡ Aᵇ ≡ gᵃᵇ (mod p): both have one number.'), need: ['same'], by: 'step' },
], [
  { id: 'x-prod', text: bi('Алиса и Боб могли бы просто перемножить A и B.', 'Alice and Bob could simply multiply A and B.'), why: bi('A·B ≡ gᵃ⁺ᵇ, а не gᵃᵇ; к тому же A·B может посчитать и Ева, у которой есть оба числа.', 'A·B ≡ gᵃ⁺ᵇ, not gᵃᵇ; besides, Eve, who has both numbers, can compute A·B too.') },
], { defs: [DH], lemmas: [CONG_MUL, POW] });

// ── 7.3: RSA decryption for m coprime to n ──

export const RSA_COPRIME = both(P('rsa-coprime'), bi('Если НОД(m, n) = 1 и c ≡ mᵉ (mod n), то cᵈ ≡ m (mod n).', 'If gcd(m, n) = 1 and c ≡ mᵉ (mod n), then cᵈ ≡ m (mod n).'), [
  { id: 'given', text: bi('Пусть НОД(m, n) = 1 и c ≡ mᵉ (mod n).', 'Let gcd(m, n) = 1 and c ≡ mᵉ (mod n).') },
  { id: 'pow', text: bi('cᵈ ≡ (mᵉ)ᵈ = mᵉᵈ (mod n).', 'cᵈ ≡ (mᵉ)ᵈ = mᵉᵈ (mod n).'), need: ['given'], by: 'lemma', ref: 'cong-mul' },
  { id: 'ed', text: bi('По построению ключа e·d = 1 + k·φ(n), поэтому mᵉᵈ = m·(mᵠ⁽ⁿ⁾)ᵏ.', 'By the construction of the key e·d = 1 + k·φ(n), so mᵉᵈ = m·(mᵠ⁽ⁿ⁾)ᵏ.'), need: ['pow'], by: 'def', ref: 'rsa-key' },
  { id: 'euler', text: bi('По теореме Эйлера mᵠ⁽ⁿ⁾ ≡ 1 (mod n), так как НОД(m, n) = 1.', 'By Euler’s theorem mᵠ⁽ⁿ⁾ ≡ 1 (mod n), since gcd(m, n) = 1.'), need: ['given'], by: 'lemma', ref: 'euler' },
  { id: 'g', text: bi('Значит, cᵈ ≡ m·1ᵏ = m (mod n).', 'So cᵈ ≡ m·1ᵏ = m (mod n).'), need: ['ed', 'euler'], by: 'lemma', ref: 'cong-mul' },
], [
  { id: 'x-n', text: bi('По теореме Эйлера mⁿ ≡ 1 (mod n).', 'By Euler’s theorem mⁿ ≡ 1 (mod n).'), why: bi('в теореме Эйлера показатель φ(n), а не n: например, 2¹⁵ mod 15 = 8.', 'in Euler’s theorem the exponent is φ(n), not n: for example, 2¹⁵ mod 15 = 8.') },
], { defs: [RSA_KEY], lemmas: [CONG_MUL, EULER] });

// ── 7.3: RSA decryption for every m ──

export const RSA_ANY = both(P('rsa-any'), bi('Для любого целого m верно mᵉᵈ ≡ m (mod n), даже если m делится на p или на q.', 'For every integer m, mᵉᵈ ≡ m (mod n), even if m is divisible by p or by q.'), [
  { id: 'key', text: bi('Пусть n = p·q, e·d = 1 + k·(p − 1)(q − 1).', 'Let n = p·q, e·d = 1 + k·(p − 1)(q − 1).'), by: 'def', ref: 'rsa-key' },
  { id: 'pdiv', text: bi('Если p делит m, то обе части mᵉᵈ и m делятся на p, и mᵉᵈ ≡ m ≡ 0 (mod p).', 'If p divides m, both mᵉᵈ and m are divisible by p, and mᵉᵈ ≡ m ≡ 0 (mod p).'), need: ['key'], by: 'def', ref: 'div' },
  { id: 'pnot', text: bi('Если p не делит m, то mᵖ⁻¹ ≡ 1 (mod p), и mᵉᵈ = m·(mᵖ⁻¹)ʲ ≡ m (mod p), где j = k(q − 1).', 'If p does not divide m, then mᵖ⁻¹ ≡ 1 (mod p), and mᵉᵈ = m·(mᵖ⁻¹)ʲ ≡ m (mod p), where j = k(q − 1).'), need: ['key'], by: 'lemma', ref: 'fermat' },
  { id: 'modp', text: bi('В обоих случаях p делит mᵉᵈ − m.', 'In both cases p divides mᵉᵈ − m.'), need: ['pdiv', 'pnot'], by: 'step' },
  { id: 'modq', text: bi('Те же рассуждения с q вместо p: q делит mᵉᵈ − m.', 'The same argument with q instead of p: q divides mᵉᵈ − m.'), need: ['key'], by: 'lemma', ref: 'fermat' },
  { id: 'g', text: bi('p и q — разные простые, они взаимно просты, поэтому n = p·q делит mᵉᵈ − m, то есть mᵉᵈ ≡ m (mod n).', 'p and q are different primes, so they are coprime, and n = p·q divides mᵉᵈ − m, that is, mᵉᵈ ≡ m (mod n).'), need: ['modp', 'modq'], by: 'lemma', ref: 'crt' },
], [
  { id: 'x-euler', text: bi('По теореме Эйлера mᵠ⁽ⁿ⁾ ≡ 1 (mod n) для любого m.', 'By Euler’s theorem mᵠ⁽ⁿ⁾ ≡ 1 (mod n) for every m.'), why: bi('теорема Эйлера требует НОД(m, n) = 1; для m = p она неверна, и именно поэтому этот случай разбирают отдельно.', 'Euler’s theorem needs gcd(m, n) = 1; for m = p it fails, and that is exactly why this case is treated separately.') },
], { defs: [RSA_KEY, NT.div], lemmas: [FERMAT, CRT] });

// ── 7.4: the broadcast attack recovers m³ exactly ──

export const BROADCAST = both(P('broadcast'), bi('Если m < n₁, n₂, n₃ (попарно взаимно простых) и cᵢ ≡ m³ (mod nᵢ), то решение x системы x ≡ cᵢ (mod nᵢ) от 0 до n₁n₂n₃ − 1 равно m³.', 'If m < n₁, n₂, n₃ (pairwise coprime) and cᵢ ≡ m³ (mod nᵢ), then the solution x of the system x ≡ cᵢ (mod nᵢ) from 0 to n₁n₂n₃ − 1 equals m³.'), [
  { id: 'given', text: bi('Пусть cᵢ ≡ m³ (mod nᵢ) для i = 1, 2, 3 и m меньше каждого nᵢ.', 'Let cᵢ ≡ m³ (mod nᵢ) for i = 1, 2, 3, with m smaller than each nᵢ.') },
  { id: 'sol', text: bi('Число m³ — решение системы x ≡ cᵢ (mod nᵢ).', 'The number m³ is a solution of the system x ≡ cᵢ (mod nᵢ).'), need: ['given'], by: 'step' },
  { id: 'small', text: bi('m³ = m·m·m < n₁·n₂·n₃.', 'm³ = m·m·m < n₁·n₂·n₃.'), need: ['given'], by: 'algebra' },
  { id: 'uniq', text: bi('Решение от 0 до n₁n₂n₃ − 1 единственно по китайской теореме.', 'The solution from 0 to n₁n₂n₃ − 1 is unique by the Chinese theorem.'), need: ['sol'], by: 'lemma', ref: 'crt' },
  { id: 'g', text: bi('m³ лежит в этом промежутке, поэтому x = m³, и m = ∛x — обычный кубический корень из целого числа.', 'm³ lies in that range, so x = m³, and m = ∛x is the ordinary cube root of a whole number.'), need: ['small', 'uniq'], by: 'step' },
], [
  { id: 'x-mod', text: bi('Кубический корень по модулю n₁n₂n₃ трудно извлечь, поэтому атака не работает.', 'A cube root modulo n₁n₂n₃ is hard to take, so the attack does not work.'), why: bi('корень по модулю и не нужен: x равно m³ как целое число, а кубический корень из целого числа считается за доли секунды.', 'no modular root is needed: x equals m³ as a whole number, and the cube root of a whole number takes a fraction of a second.') },
], { lemmas: [CRT] });

// ── 7.5: the third point of a chord ──

const CURVE = { id: 'curve', text: bi('кривая y² = x³ + ax + b; прямая через P = (x₁, y₁) и Q = (x₂, y₂), x₁ ≠ x₂, — это y = y₁ + s(x − x₁), где s = (y₂ − y₁)/(x₂ − x₁)', 'the curve y² = x³ + ax + b; the line through P = (x₁, y₁) and Q = (x₂, y₂), x₁ ≠ x₂, is y = y₁ + s(x − x₁), where s = (y₂ − y₁)/(x₂ − x₁)') };
const VIETA = { id: 'vieta', text: bi('сумма корней многочлена x³ + c₂x² + c₁x + c₀ равна −c₂', 'the sum of the roots of x³ + c₂x² + c₁x + c₀ is −c₂') };

export const CHORD = both(P('chord'), bi('Прямая через две точки P и Q кривой (x₁ ≠ x₂) пересекает её ещё в одной точке с x₃ = s² − x₁ − x₂.', 'The line through two points P and Q of the curve (x₁ ≠ x₂) meets it at one more point with x₃ = s² − x₁ − x₂.'), [
  { id: 'line', text: bi('Подставим y = y₁ + s(x − x₁) в уравнение кривой.', 'Substitute y = y₁ + s(x − x₁) into the equation of the curve.'), by: 'def', ref: 'curve' },
  { id: 'cubic', text: bi('Получим x³ − s²x² + (…)x + (…) = 0: многочлен третьей степени со старшим коэффициентом 1.', 'We get x³ − s²x² + (…)x + (…) = 0: a cubic with leading coefficient 1.'), need: ['line'], by: 'algebra' },
  { id: 'roots', text: bi('x₁ и x₂ — его корни, потому что P и Q лежат и на прямой, и на кривой.', 'x₁ and x₂ are its roots, because P and Q lie on both the line and the curve.'), need: ['cubic'], by: 'step' },
  { id: 'third', text: bi('Сумма трёх корней равна s², поэтому третий корень x₃ = s² − x₁ − x₂.', 'The sum of the three roots is s², so the third root is x₃ = s² − x₁ − x₂.'), need: ['roots'], by: 'lemma', ref: 'vieta' },
  { id: 'g', text: bi('Точка (x₃, y₁ + s(x₃ − x₁)) лежит на прямой и на кривой: это третья точка пересечения.', 'The point (x₃, y₁ + s(x₃ − x₁)) lies on the line and on the curve: it is the third intersection.'), need: ['third'], by: 'step' },
], [
  { id: 'x-two', text: bi('У многочлена третьей степени может быть только два вещественных корня, поэтому третьей точки может не быть.', 'A cubic may have only two real roots, so there may be no third point.'), why: bi('если два корня x₁ и x₂ вещественные, то третий равен s² − x₁ − x₂ и тоже вещественный.', 'if two roots x₁ and x₂ are real, the third equals s² − x₁ − x₂ and is real too.') },
], { defs: [CURVE], lemmas: [VIETA] });

// ── find the error ──

export const FIND_REUSE: FindErrorProblem = {
  id: P('find-reuse'),
  claim: bi('«Теорема»: одним ключом одноразового блокнота можно зашифровать два сообщения. «Доказательство».', '“Theorem”: one key of a one-time pad can encrypt two messages. “Proof”.'),
  steps: [
    bi('Ключ k случаен и той же длины, что каждое сообщение.', 'The key k is random and as long as each message.'),
    bi('Поэтому c₁ = m₁ ⊕ k по отдельности выглядит случайным, и c₂ = m₂ ⊕ k тоже.', 'So c₁ = m₁ ⊕ k on its own looks random, and so does c₂ = m₂ ⊕ k.'),
    bi('Значит, вместе c₁ и c₂ тоже ничего не говорят о сообщениях.', 'So together c₁ and c₂ tell nothing about the messages either.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'pair', correct: true, text: bi('Пара шифротекстов выдаёт c₁ ⊕ c₂ = m₁ ⊕ m₂: ключ сокращается.', 'The pair of ciphertexts gives away c₁ ⊕ c₂ = m₁ ⊕ m₂: the key cancels.') },
    { id: 'alone', text: bi('c₁ сам по себе не выглядит случайным.', 'c₁ on its own does not look random.'), why: bi('выглядит: для любого сообщения той же длины найдётся ровно один ключ, который переводит его в c₁, поэтому по одному c₁ сообщение не угадать.', 'it does: for every message of the same length there is exactly one key that turns it into c₁, so c₁ alone gives no clue to the message.') },
    { id: 'len', text: bi('Ключ должен быть длиннее сообщения.', 'The key must be longer than the message.'), why: bi('достаточно той же длины; ошибка не в длине, а в повторе.', 'the same length suffices; the mistake is the reuse, not the length.') },
  ],
  keys: { ru: [['ключ', 'сокращ'], ['ключ', 'исчеза'], ['пар', 'шифротекст']], en: [['key', 'cancel'], ['key', 'disappear'], ['pair', 'ciphertext']] },
  explain: bi('Шаг 3 переносит свойство каждого шифротекста на пару. По отдельности c₁ и c₂ случайны, но c₁ ⊕ c₂ = m₁ ⊕ m₂ от ключа не зависит, и на модели «Ленты XOR» в нём проступают обе картинки.', 'Step 3 carries a property of each ciphertext over to the pair. Separately c₁ and c₂ are random, but c₁ ⊕ c₂ = m₁ ⊕ m₂ does not depend on the key, and on the XOR tapes model both pictures show through it.'),
};
export const FIND_REUSE_CASE: ProofCase = { mode: 'finderror', problem: FIND_REUSE, right: [{ step: 2, reason: 'pair' }, { step: 2, text: 'при сложении двух шифротекстов ключ сокращается' }], wrong: [{ step: 1, reason: 'alone' }, { step: 0, reason: 'len' }] };

export const FIND_EVE: FindErrorProblem = {
  id: P('find-eve'),
  claim: bi('«Теорема»: Ева, подслушав обмен Диффи — Хеллмана, узнаёт общий секрет. «Доказательство».', '“Theorem”: Eve, listening to a Diffie–Hellman exchange, learns the shared secret. “Proof”.'),
  steps: [
    bi('Ева видит A ≡ gᵃ и B ≡ gᵇ (mod p).', 'Eve sees A ≡ gᵃ and B ≡ gᵇ (mod p).'),
    bi('Она перемножает их: A·B ≡ gᵃ·gᵇ (mod p).', 'She multiplies them: A·B ≡ gᵃ·gᵇ (mod p).'),
    bi('gᵃ·gᵇ = gᵃᵇ, а это и есть общий секрет.', 'gᵃ·gᵇ = gᵃᵇ, and that is the shared secret.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'sum', correct: true, text: bi('gᵃ·gᵇ = gᵃ⁺ᵇ, а не gᵃᵇ: при умножении степеней показатели складываются.', 'gᵃ·gᵇ = gᵃ⁺ᵇ, not gᵃᵇ: multiplying powers adds the exponents.') },
    { id: 'see', text: bi('Ева не видит A и B.', 'Eve does not see A and B.'), why: bi('видит: их передают по открытому каналу.', 'she does: they travel over an open channel.') },
    { id: 'mul', text: bi('Сравнения нельзя перемножать.', 'Congruences cannot be multiplied.'), why: bi('можно: это свойство доказано в уроке «Сравнения и арифметика остатков».', 'they can: this property was proved in the lesson “Congruences and the arithmetic of remainders”.') },
  ],
  keys: { ru: [['показател', 'склад'], ['сумм', 'показател'], ['a', 'b', 'сумм']], en: [['exponent', 'add'], ['sum', 'exponent']] },
  explain: bi('Шаг 3 путает gᵃ·gᵇ = gᵃ⁺ᵇ с gᵃᵇ. Чтобы получить gᵃᵇ, Еве нужно знать a или b, то есть решить задачу дискретного логарифма. На модели красок то же видно цветом: в смеси двух смесей лишняя жёлтая краска.', 'Step 3 confuses gᵃ·gᵇ = gᵃ⁺ᵇ with gᵃᵇ. To get gᵃᵇ, Eve has to know a or b, that is, solve the discrete logarithm problem. On the paint model the same shows as colour: a mixture of the two mixtures has extra yellow.'),
};
export const FIND_EVE_CASE: ProofCase = { mode: 'finderror', problem: FIND_EVE, right: [{ step: 2, reason: 'sum' }, { step: 2, text: 'показатели складываются: a + b' }], wrong: [{ step: 0, reason: 'see' }, { step: 1, reason: 'mul' }] };

export const FIND_E: FindErrorProblem = {
  id: P('find-e'),
  claim: bi('«Теорема»: для p = 7, q = 13 подходит открытый показатель e = 3. «Доказательство».', '“Theorem”: for p = 7, q = 13 the public exponent e = 3 works. “Proof”.'),
  steps: [
    bi('n = 7·13 = 91, и НОД(3, 91) = 1.', 'n = 7·13 = 91, and gcd(3, 91) = 1.'),
    bi('Раз 3 и n взаимно просты, у 3 есть обратный d, и ключ построен.', 'Since 3 and n are coprime, 3 has an inverse d, and the key is built.'),
    bi('Шифруем c = m³ mod 91 и расшифровываем cᵈ mod 91.', 'We encrypt c = m³ mod 91 and decrypt cᵈ mod 91.'),
  ],
  wrong: 1,
  reasons: [
    { id: 'phi', correct: true, text: bi('Обратный нужен по модулю φ(n) = 6·12 = 72, а НОД(3, 72) = 3: такого d нет.', 'The inverse is needed modulo φ(n) = 6·12 = 72, and gcd(3, 72) = 3: no such d exists.') },
    { id: 'n', text: bi('n посчитано неверно.', 'n is computed wrongly.'), why: bi('7·13 = 91 верно.', '7·13 = 91 is right.') },
    { id: 'enc', text: bi('Шифруют не m³, а 3ᵐ.', 'One encrypts 3ᵐ, not m³.'), why: bi('в RSA сообщение возводят в степень e: c = mᵉ mod n.', 'in RSA the message is raised to the power e: c = mᵉ mod n.') },
  ],
  keys: { ru: [['72'], ['функци', 'эйлер'], ['обратн', 'фи']], en: [['72'], ['totient'], ['euler', 'function'], ['inverse', 'phi']] },
  explain: bi('Шаг 2 ищет обратный не по тому модулю. Корректность расшифрования опирается на e·d ≡ 1 (mod φ(n)), а φ(91) = 72 делится на 3. Тогда разные сообщения дают один шифротекст: 2³ ≡ 15³ ≡ 18³ ≡ 8 (mod 91), и по c = 8 нельзя понять, какое из них отправили.', 'Step 2 looks for the inverse modulo the wrong number. Correct decryption rests on e·d ≡ 1 (mod φ(n)), and φ(91) = 72 is divisible by 3. Then different messages give one ciphertext: 2³ ≡ 15³ ≡ 18³ ≡ 8 (mod 91), and from c = 8 one cannot tell which of them was sent.'),
};
export const FIND_E_CASE: ProofCase = { mode: 'finderror', problem: FIND_E, right: [{ step: 1, reason: 'phi' }, { step: 1, text: 'нужен обратный по модулю φ(n) = 72' }], wrong: [{ step: 0, reason: 'n' }, { step: 2, reason: 'enc' }] };

export const M07_PROOFS: ProofCase[] = [
  OTP.blocks, OTP.steps, DH_CORRECT.blocks, DH_CORRECT.steps, RSA_COPRIME.blocks, RSA_COPRIME.steps, RSA_ANY.blocks, RSA_ANY.steps, BROADCAST.blocks, BROADCAST.steps, CHORD.blocks, CHORD.steps,
  FIND_REUSE_CASE, FIND_EVE_CASE, FIND_E_CASE,
];
