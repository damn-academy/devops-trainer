// Problem generators of module 7 (the problems book csmath.m07.problems and
// lesson tasks): XOR and the one-time pad, Diffie–Hellman steps, textbook RSA
// keys, encryption, decryption and signatures, the small-modulus and
// broadcast attacks, and point addition on a curve over a small prime field.
// Each computes its reference in TypeScript and carries a SymPy check.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { crtBig, ecAddMod, exactRoot, inverse, isGenerator, powmod } from '../logic';

const pm = (a: number, k: number, n: number) => Number(powmod(BigInt(a), BigInt(k), BigInt(n)));
const bin8 = (x: number) => x.toString(2).padStart(8, '0');

/** Primes p ≡ 2 (mod 3): then 3 has an inverse modulo p − 1, and e = 3 works for products of them. */
export const P2MOD3 = [5, 11, 17, 23, 29, 41, 47, 53, 59];
const SMALL_PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
const DH_PRIMES = [23, 29, 31, 37, 41, 43, 47, 53, 59, 61];

/** The smallest generator modulo p. */
export const generatorOf = (p: number): number => {
  for (let g = 2; g < p; g++) if (isGenerator(g, p)) return g;
  return 1;
};

/** XOR of two bytes written in binary; the answer is a decimal number. */
export const xorByte: MathGenerator = {
  id: 'csmath.m07.xor-byte',
  generate(p) {
    const a = p.int(16, 255), b = p.int(16, 255);
    const r = a ^ b;
    return {
      vars: { a: bin8(a), b: bin8(b) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'or', answer: String(a | b), why: bi('Это «или»: в столбцах, где обе единицы, XOR даёт 0.', 'This is OR: in the columns where both bits are 1, XOR gives 0.') }, { id: 'sum', answer: String(a + b), why: bi('Это обычная сумма с переносами. XOR складывает биты по модулю 2 без переноса.', 'This is the ordinary sum with carries. XOR adds bits modulo 2 with no carry.') }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, b }, ref: String(r) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return (p['a'] ^ p['b']) == int(ref)
`,
};

/** The two-time pad: from c₁, c₂ and a known m₁ find m₂ = c₁ ⊕ c₂ ⊕ m₁. */
export const otpReuse: MathGenerator = {
  id: 'csmath.m07.otp-reuse',
  generate(p) {
    const k = p.int(1, 255), m1 = p.int(65, 90), m2 = p.int(65, 90);
    const c1 = m1 ^ k, c2 = m2 ^ k;
    return {
      vars: { c1: String(c1), c2: String(c2), m1: String(m1) },
      spec: { type: 'number', value: String(m2), exact: true, mistakes: [{ id: 'key', answer: String(k), why: bi('Это ключ, c₁ ⊕ m₁. Чтобы получить m₂, сложите ключ с c₂.', 'This is the key, c₁ ⊕ m₁. To get m₂, XOR the key with c₂.') }].filter((m) => m.answer !== String(m2)) },
      sympy: { params: { c1, c2, m1 }, ref: String(m2) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return (p['c1'] ^ p['c2'] ^ p['m1']) == int(ref)
`,
};

/** Alice’s public number A = g^a mod p. */
export const dhPublic: MathGenerator = {
  id: 'csmath.m07.dh-public',
  generate(p) {
    const P = p.one(DH_PRIMES), g = generatorOf(P), a = p.int(5, 15);
    const r = pm(g, a, P);
    return {
      vars: { p: String(P), g: String(g), a: String(a) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'mul', answer: String((g * a) % P), why: bi('Это g·a. Алиса возводит g в степень a, а не умножает.', 'This is g·a. Alice raises g to the power a, she does not multiply.') }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { P, g, a }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['g'], p['a'], p['P']) == int(ref)
`,
};

/** The shared secret K = B^a mod p. */
export const dhShared: MathGenerator = {
  id: 'csmath.m07.dh-shared',
  generate(p) {
    const P = p.one(DH_PRIMES), g = generatorOf(P), a = p.int(5, 15), b = p.int(5, 15);
    const B = pm(g, b, P), r = pm(B, a, P);
    return {
      vars: { p: String(P), g: String(g), a: String(a), B: String(B) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'ga', answer: String(pm(g, a, P)), why: bi('Это A = g^a, число, которое Алиса отправляет Бобу. Общий секрет получается из числа Боба: B^a.', 'This is A = g^a, the number Alice sends to Bob. The shared secret comes from Bob’s number: B^a.') }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { P, g, a, b, B }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['B'], p['a'], p['P']) == int(ref) == pow(pow(p['g'], p['a'], p['P']), p['b'], p['P'])
`,
};

/** A discrete logarithm modulo a small prime, by trying powers. */
export const dlogSmall: MathGenerator = {
  id: 'csmath.m07.dlog-small',
  generate(p) {
    const P = p.one([11, 13, 17, 19, 23]), g = generatorOf(P), x = p.int(2, P - 2);
    const h = pm(g, x, P);
    return {
      vars: { p: String(P), g: String(g), h: String(h) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [] },
      sympy: { params: { P, g, h }, ref: String(x) },
      difficulty: { steps: 3, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    x = int(ref)
    return 1 <= x < p['P'] - 1 and pow(p['g'], x, p['P']) == p['h'] and sp.discrete_log(p['P'], p['h'], p['g']) == x
`,
};

/** φ(n) for n = p·q. */
export const rsaPhi: MathGenerator = {
  id: 'csmath.m07.rsa-phi',
  generate(p) {
    const P = p.one(SMALL_PRIMES), Q = p.one(SMALL_PRIMES.filter((x) => x !== P));
    const r = (P - 1) * (Q - 1);
    return {
      vars: { p: String(P), q: String(Q) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'n1', answer: String(P * Q - 1), why: bi('n − 1 было бы ответом, если бы n было простым. У n = p·q не взаимно просты с n все кратные p и все кратные q.', 'n − 1 would be the answer if n were prime. For n = p·q all multiples of p and all multiples of q are not coprime to n.') }] },
      sympy: { params: { P, Q }, ref: String(r) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.totient(p['P'] * p['Q']) == int(ref)
`,
};

/** The private exponent d = e⁻¹ mod φ(n). */
export const rsaD: MathGenerator = {
  id: 'csmath.m07.rsa-d',
  generate(p) {
    const P = p.one(P2MOD3), Q = p.one(P2MOD3.filter((x) => x !== P));
    const f = (P - 1) * (Q - 1);
    const e = p.one([3, 5, 7].filter((x) => inverse(x, f) !== null));
    const d = inverse(e, f) as number;
    return {
      vars: { p: String(P), q: String(Q), e: String(e) },
      spec: { type: 'number', value: String(d), exact: true, mistakes: [{ id: 'modn', answer: String(inverse(e, P * Q) ?? 0), why: bi('Это обратный к e по модулю n. Нужен обратный по модулю φ(n) = (p − 1)(q − 1).', 'This is the inverse of e modulo n. The inverse modulo φ(n) = (p − 1)(q − 1) is needed.') }].filter((m) => m.answer !== String(d) && m.answer !== '0') },
      sympy: { params: { P, Q, e }, ref: String(d) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    f = (p['P'] - 1) * (p['Q'] - 1)
    d = int(ref)
    return 0 < d < f and (p['e'] * d) % f == 1
`,
};

/** Encryption c = m^e mod n. */
export const rsaEnc: MathGenerator = {
  id: 'csmath.m07.rsa-enc',
  generate(p) {
    const P = p.one(P2MOD3), Q = p.one(P2MOD3.filter((x) => x !== P)), n = P * Q;
    const m = p.int(2, Math.min(n - 1, 50));
    const r = pm(m, 3, n);
    return {
      vars: { n: String(n), m: String(m) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'nored', answer: String(m ** 3), why: bi(`Это m³ без остатка. Шифротекст — остаток от деления m³ на ${n}.`, `This is m³ without the remainder. The ciphertext is the remainder of m³ divided by ${n}.`) }].filter((x) => x.answer !== String(r)) },
      sympy: { params: { n, m }, ref: String(r) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['m'], 3, p['n']) == int(ref)
`,
};

/** Decryption of textbook RSA from p, q, e and c. */
export const rsaDec: MathGenerator = {
  id: 'csmath.m07.rsa-dec',
  generate(p) {
    const P = p.one(P2MOD3), Q = p.one(P2MOD3.filter((x) => x !== P)), n = P * Q, f = (P - 1) * (Q - 1);
    const m = p.int(2, n - 1);
    const c = pm(m, 3, n), d = inverse(3, f) as number;
    return {
      vars: { p: String(P), q: String(Q), c: String(c) },
      spec: { type: 'number', value: String(m), exact: true, mistakes: [{ id: 'd', answer: String(d), why: bi('Это закрытый показатель d. Сообщение получается возведением c в степень d по модулю n.', 'This is the private exponent d. The message is c raised to the power d modulo n.') }].filter((x) => x.answer !== String(m)) },
      sympy: { params: { P, Q, c }, ref: String(m) },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    n = p['P'] * p['Q']
    d = sp.mod_inverse(3, (p['P'] - 1) * (p['Q'] - 1))
    return pow(p['c'], int(d), n) == int(ref) and pow(int(ref), 3, n) == p['c']
`,
};

/** A signature s = h^d mod n. */
export const rsaSign: MathGenerator = {
  id: 'csmath.m07.rsa-sign',
  generate(p) {
    const P = p.one(P2MOD3), Q = p.one(P2MOD3.filter((x) => x !== P)), n = P * Q, f = (P - 1) * (Q - 1);
    const d = inverse(3, f) as number, h = p.int(2, n - 1);
    const s = pm(h, d, n);
    return {
      vars: { n: String(n), d: String(d), h: String(h) },
      spec: { type: 'number', value: String(s), exact: true, mistakes: [{ id: 'enc', answer: String(pm(h, 3, n)), why: bi('Это h³, то есть шифрование хеша открытым ключом. Подписывают закрытым: s = h^d mod n.', 'This is h³, that is, encrypting the hash with the public key. Signing uses the private one: s = h^d mod n.') }].filter((x) => x.answer !== String(s)) },
      sympy: { params: { n, d, h }, ref: String(s) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['h'], p['d'], p['n']) == int(ref) and pow(int(ref), 3, p['n']) == p['h'] % p['n']
`,
};

/** Checking a signature: s^e mod n is the hash the signer signed. */
export const rsaVerify: MathGenerator = {
  id: 'csmath.m07.rsa-verify',
  generate(p) {
    const P = p.one(P2MOD3), Q = p.one(P2MOD3.filter((x) => x !== P)), n = P * Q;
    const s = p.int(2, n - 1);
    const h = pm(s, 3, n);
    return {
      vars: { n: String(n), s: String(s) },
      spec: { type: 'number', value: String(h), exact: true, mistakes: [] },
      sympy: { params: { n, s }, ref: String(h) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['s'], 3, p['n']) == int(ref)
`,
};

/** The small-modulus attack: factor n by trial division, then decrypt. */
export const smallModulus: MathGenerator = {
  id: 'csmath.m07.small-modulus',
  generate(p) {
    const P = p.one([11, 17, 23, 29]), Q = p.one([41, 47, 53, 59]), n = P * Q, f = (P - 1) * (Q - 1);
    const m = p.int(2, 99);
    const c = pm(m, 3, n), d = inverse(3, f) as number;
    return {
      vars: { n: String(n), c: String(c) },
      spec: { type: 'number', value: String(m), exact: true, mistakes: [{ id: 'd', answer: String(d), why: bi('Это закрытый показатель d. Осталось возвести c в степень d по модулю n.', 'This is the private exponent d. It remains to raise c to the power d modulo n.') }].filter((x) => x.answer !== String(m)) },
      sympy: { params: { n, c }, ref: String(m) },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    f = sp.totient(p['n'])
    d = sp.mod_inverse(3, f)
    return pow(p['c'], int(d), p['n']) == int(ref)
`,
};

/** Håstad’s broadcast attack with three small moduli and e = 3. */
export const broadcast: MathGenerator = {
  id: 'csmath.m07.broadcast',
  generate(p) {
    const ps = [...P2MOD3];
    const pick = () => ps.splice(p.int(0, ps.length - 1), 1)[0];
    const ns = [pick() * pick(), pick() * pick(), pick() * pick()].sort((a, b) => a - b);
    const m = p.int(10, ns[0] - 1);
    const cs = ns.map((n) => pm(m, 3, n));
    const cube = crtBig(cs.map(BigInt), ns.map(BigInt));
    const root = exactRoot(cube, 3);
    return {
      vars: { n1: String(ns[0]), n2: String(ns[1]), n3: String(ns[2]), c1: String(cs[0]), c2: String(cs[1]), c3: String(cs[2]) },
      spec: { type: 'number', value: String(root ?? m), exact: true, mistakes: [{ id: 'cube', answer: String(cube), why: bi('Это m³, склеенное по китайской теореме. Осталось извлечь кубический корень.', 'This is m³, glued by the Chinese theorem. It remains to take the cube root.') }] },
      sympy: { params: { ns, cs }, ref: String(root ?? m) },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    from sympy.ntheory.modular import crt
    x, _ = crt(p['ns'], p['cs'])
    return int(ref) ** 3 == int(x) and all(pow(int(ref), 3, n) == c for n, c in zip(p['ns'], p['cs']))
`,
};

/** The curve y² = x³ + 2x + 2 over Z₁₇ and its points. */
export const CURVE = { a: 2, b: 2, p: 17 };

/** P + Q on y² = x³ + 2x + 2 over Z₁₇. */
export const ecAdd: MathGenerator = {
  id: 'csmath.m07.ec-add',
  generate(p) {
    const G: [number, number] = [5, 1];
    const mult = (k: number) => { let R: [number, number] | null = null; for (let i = 0; i < k; i++) R = ecAddMod(R, G, CURVE.a, CURVE.p) as [number, number] | null; return R as [number, number]; };
    let i = p.int(1, 7), j = p.int(1, 7);
    if (i === j) j = i === 7 ? 1 : i + 1;
    const P = mult(i), Q = mult(j), S = mult(i + j);
    return {
      vars: { px: String(P[0]), py: String(P[1]), qx: String(Q[0]), qy: String(Q[1]) },
      spec: { type: 'tuple', value: [String(S[0]), String(S[1])], mistakes: [{ id: 'noflip', answer: `(${S[0]}, ${(CURVE.p - S[1]) % CURVE.p})`, why: bi('Это третья точка пересечения прямой с кривой. Сумма — её отражение: y меняет знак, то есть заменяется на 17 − y.', 'This is the third point where the line meets the curve. The sum is its mirror image: y changes sign, that is, becomes 17 − y.') }] },
      sympy: { params: { P, Q }, ref: [String(S[0]), String(S[1])] },
      difficulty: { steps: 4, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    a, q = 2, 17
    (x1, y1), (x2, y2) = p['P'], p['Q']
    s = ((y2 - y1) * sp.mod_inverse((x2 - x1) % q, q)) % q
    x3 = (s * s - x1 - x2) % q
    y3 = (s * (x1 - x3) - y1) % q
    return [str(x3), str(y3)] == [str(r) for r in ref] and (y3 * y3 - (x3 ** 3 + a * x3 + 2)) % q == 0
`,
};

/** 2P on the same curve. */
export const ecDouble: MathGenerator = {
  id: 'csmath.m07.ec-double',
  generate(p) {
    const G: [number, number] = [5, 1];
    const k = p.int(1, 8);
    let R: [number, number] | null = null;
    for (let i = 0; i < k; i++) R = ecAddMod(R, G, CURVE.a, CURVE.p) as [number, number];
    const P = R as [number, number];
    const D = ecAddMod(P, P, CURVE.a, CURVE.p) as [number, number];
    return {
      vars: { px: String(P[0]), py: String(P[1]) },
      spec: { type: 'tuple', value: [String(D[0]), String(D[1])], mistakes: [] },
      sympy: { params: { P }, ref: [String(D[0]), String(D[1])] },
      difficulty: { steps: 4, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    a, q = 2, 17
    x1, y1 = p['P']
    s = ((3 * x1 * x1 + a) * sp.mod_inverse((2 * y1) % q, q)) % q
    x3 = (s * s - 2 * x1) % q
    y3 = (s * (x1 - x3) - y1) % q
    return [str(x3), str(y3)] == [str(r) for r in ref]
`,
};

/** Multiplying a ciphertext by 2^e: which plaintext does the changed ciphertext decrypt to? */
export const malleable: MathGenerator = {
  id: 'csmath.m07.malleable',
  generate(p) {
    const P = p.one(P2MOD3), Q = p.one(P2MOD3.filter((x) => x !== P)), n = P * Q;
    const m = p.int(2, Math.floor((n - 1) / 2));
    const r = (2 * m) % n;
    return {
      vars: { n: String(n), m: String(m) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'eight', answer: String((8 * m) % n), why: bi('Множитель 2³ уже стоит в шифротексте; после расшифрования остаётся 2, а не 8.', 'The factor 2³ sits in the ciphertext; after decryption it leaves 2, not 8.') }].filter((x) => x.answer !== String(r)) },
      sympy: { params: { n, m }, ref: String(r) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    n = p['n']
    d = sp.mod_inverse(3, sp.totient(n))
    c = (pow(p['m'], 3, n) * pow(2, 3, n)) % n
    return pow(c, int(d), n) == int(ref)
`,
};

export const generators: MathGenerator[] = [xorByte, otpReuse, dhPublic, dhShared, dlogSmall, rsaPhi, rsaD, rsaEnc, rsaDec, rsaSign, rsaVerify, smallModulus, broadcast, ecAdd, ecDouble, malleable];
