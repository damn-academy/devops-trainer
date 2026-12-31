// Code tasks of module 7: the lab «Учебный RSA и четыре атаки»
// (csmath.m07.lab-rsa) in a beginner and an experienced version. The
// Miller–Rabin test is given ready. The learner finds primes, builds a key,
// encrypts, decrypts, signs and checks signatures, and writes the four
// attacks of lesson 7.4: a small modulus, e = 3 and three recipients, a
// common modulus and multiplying the ciphertext by 2ᵉ. The check runs the
// functions on hidden keys and compares the recovered messages.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

export const MILLER_RABIN = `def is_prime(n):
    """Miller–Rabin with the first twelve primes as witnesses: exact for n < 3·10^23."""
    if n < 2:
        return False
    small = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]
    for p in small:
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for a in small:
        x = pow(a, d, n)
        if x == 1 or x == n - 1:
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True
`;

const REF = `${MILLER_RABIN}

def next_prime(x):
    while not is_prime(x):
        x += 1
    return x


def make_key(p, q, e):
    phi = (p - 1) * (q - 1)
    a, b = e, phi
    while b:
        a, b = b, a % b
    if a != 1:
        return None
    return [p * q, pow(e, -1, phi)]


def encrypt(m, e, n):
    return pow(m, e, n)


def decrypt(c, d, n):
    return pow(c, d, n)


def sign(h, d, n):
    return pow(h, d, n)


def check(h, s, e, n):
    return pow(s, e, n) == h % n


def attack_small(n, e, c):
    p = 2
    while n % p:
        p += 1
    q = n // p
    d = pow(e, -1, (p - 1) * (q - 1))
    return pow(c, d, n)


def icbrt(x):
    lo, hi = 0, 1
    while hi ** 3 <= x:
        hi *= 2
    while lo < hi - 1:
        mid = (lo + hi) // 2
        if mid ** 3 <= x:
            lo = mid
        else:
            hi = mid
    return lo


def attack_broadcast(cs, ns):
    N = ns[0] * ns[1] * ns[2]
    x = 0
    for c, n in zip(cs, ns):
        M = N // n
        x += c * M * pow(M, -1, n)
    return icbrt(x % N)


def attack_common(n, e1, e2, c1, c2):
    r0, r1, s0, s1, t0, t1 = e1, e2, 1, 0, 0, 1
    while r1:
        q = r0 // r1
        r0, r1 = r1, r0 - q * r1
        s0, s1 = s1, s0 - q * s1
        t0, t1 = t1, t0 - q * t1
    return pow(c1, s0, n) * pow(c2, t0, n) % n


def attack_double(c, e, n):
    return c * pow(2, e, n) % n


def recover(x, n):
    return x * pow(2, -1, n) % n
`;

/** Python helpers for the generators: primes of a given size and keys with e = 3. */
const GEN_HELPERS = `${MILLER_RABIN}
def prime_near(rng, lo, hi, mod3=False):
    while True:
        x = rng.randint(lo, hi)
        if is_prime(x) and (not mod3 or x % 3 == 2):
            return x
`;

const SMALL_GEN = `${GEN_HELPERS}
def gen(rng, i):
    p = prime_near(rng, 1000, 30000, True)
    q = prime_near(rng, 1000, 30000, True)
    while q == p:
        q = prime_near(rng, 1000, 30000, True)
    n = p * q
    m = rng.randint(2, n - 1)
    return [n, 3, pow(m, 3, n)]
`;

const BROADCAST_GEN = `${GEN_HELPERS}
def gen(rng, i):
    ps = set()
    while len(ps) < 6:
        ps.add(prime_near(rng, 10**19, 10**20, True))
    ps = sorted(ps)
    ns = [ps[0] * ps[1], ps[2] * ps[3], ps[4] * ps[5]]
    m = rng.randint(10**30, min(ns) - 1)
    return [[pow(m, 3, n) for n in ns], ns]
`;

const COMMON_GEN = `${GEN_HELPERS}
def gen(rng, i):
    from math import gcd
    while True:
        p = prime_near(rng, 1000, 30000)
        q = prime_near(rng, 1000, 30000)
        phi = (p - 1) * (q - 1)
        es = [e for e in [3, 5, 7, 11, 13, 17, 65537] if gcd(e, phi) == 1]
        if p != q and len(es) >= 2:
            break
    e1, e2 = rng.sample(es, 2)
    n = p * q
    m = rng.randint(2, n - 1)
    while gcd(m, n) != 1:
        m = rng.randint(2, n - 1)
    return [n, e1, e2, pow(m, e1, n), pow(m, e2, n)]
`;

const KEY_GEN = `${GEN_HELPERS}
def gen(rng, i):
    p = prime_near(rng, 100, 5000)
    q = prime_near(rng, 100, 5000)
    while q == p:
        q = prime_near(rng, 100, 5000)
    return [p, q, rng.choice([3, 5, 7, 17, 65537])]
`;

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'structure',
    id: 'rules',
    rules: [
      { rule: { import: 'sympy' }, must: false, say: bi('Библиотека SymPy сделает всю работу за вас: разложение и корни нужно написать самим.', 'The SymPy library would do all the work for you: write the factoring and the roots yourself.') },
      { rule: { import: 'gmpy2' }, must: false, say: bi('gmpy2 здесь не нужен: хватит целых чисел Python.', 'gmpy2 is not needed here: Python integers are enough.') },
      { rule: 'loop', fn: 'attack_small', say: bi('`attack_small` должна искать делитель n перебором в цикле.', '`attack_small` must search for a divisor of n in a loop.') },
    ],
  },
  { kind: 'values', id: 'primes', fn: 'next_prime', cases: [{ args: [14], expect: 17 }, { args: [17], expect: 17 }, { args: [1000], expect: 1009 }, { args: [10 ** 9], expect: 1000000007, hidden: true }] },
  { kind: 'values', id: 'key', fn: 'make_key', cases: [{ args: [11, 17, 3], expect: [187, 107] }, { args: [61, 53, 17], expect: [3233, 2753] }, { args: [11, 17, 5], expect: null }, { args: [7, 13, 3], expect: null, hidden: true }] },
  { kind: 'property', id: 'key-random', fn: 'make_key', ref: REF, gen: KEY_GEN, count: 30, shrink: false },
  { kind: 'values', id: 'enc-dec', fn: 'decrypt', cases: [{ args: [45, 107, 187], expect: 12 }, { args: [2790, 2753, 3233], expect: 65 }, { args: [8, 107, 187], expect: 2, hidden: true }] },
  { kind: 'values', id: 'enc', fn: 'encrypt', cases: [{ args: [12, 3, 187], expect: 45 }, { args: [65, 17, 3233], expect: 2790 }] },
  { kind: 'values', id: 'sign', fn: 'sign', cases: [{ args: [100, 107, 187], expect: 111 }, { args: [123, 2753, 3233], expect: 2746, hidden: true }] },
  { kind: 'values', id: 'check', fn: 'check', cases: [{ args: [100, 111, 3, 187], expect: true }, { args: [100, 112, 3, 187], expect: false }, { args: [287, 111, 3, 187], expect: true, hidden: true }] },
  { kind: 'property', id: 'small', fn: 'attack_small', ref: REF, gen: SMALL_GEN, count: 20, shrink: false },
  { kind: 'values', id: 'broadcast-example', fn: 'attack_broadcast', cases: [{ args: [[140, 89, 1023], [253, 493, 1927]], expect: 200 }] },
  { kind: 'property', id: 'broadcast', fn: 'attack_broadcast', ref: REF, gen: BROADCAST_GEN, count: 20, shrink: false },
  { kind: 'property', id: 'common', fn: 'attack_common', ref: REF, gen: COMMON_GEN, count: 20, shrink: false },
  { kind: 'values', id: 'double', fn: 'attack_double', cases: [{ args: [45, 3, 187], expect: 173 }] },
  { kind: 'values', id: 'recover', fn: 'recover', cases: [{ args: [24, 187], expect: 12 }, { args: [1, 187], expect: 94, hidden: true }] },
];

const LAB_PROMPT = bi(
  'Функция `is_prime(n)` (тест Миллера — Рабина) уже написана. Напишите `next_prime(x)` — наименьшее простое число не меньше x; `make_key(p, q, e)` — список `[n, d]` или `None`, если у e нет обратного по модулю φ(n); `encrypt`, `decrypt`, `sign(h, d, n)` и `check(h, s, e, n)`. Затем четыре атаки: `attack_small(n, e, c)` раскладывает n перебором и расшифровывает c; `attack_broadcast(cs, ns)` восстанавливает m по трём шифротекстам с e = 3; `attack_common(n, e1, e2, c1, c2)` восстанавливает m по общему модулю; `attack_double(c, e, n)` возвращает шифротекст сообщения 2m, а `recover(x, n)` делит расшифрованное 2m на 2 по модулю n. Проверка запустит функции на скрытых ключах: атаку на общий модуль — на 20 случайных ключах с модулями до 10⁹, атаку на трёх получателей — на 20 наборах с модулями около 10³⁹, разложение — на 20 модулях до 10⁹.',
  'The function `is_prime(n)` (the Miller–Rabin test) is already written. Write `next_prime(x)`, the smallest prime not below x; `make_key(p, q, e)`, the list `[n, d]` or `None` if e has no inverse modulo φ(n); `encrypt`, `decrypt`, `sign(h, d, n)` and `check(h, s, e, n)`. Then four attacks: `attack_small(n, e, c)` factors n by trial division and decrypts c; `attack_broadcast(cs, ns)` recovers m from three ciphertexts with e = 3; `attack_common(n, e1, e2, c1, c2)` recovers m through the common modulus; `attack_double(c, e, n)` returns the ciphertext of the message 2m, and `recover(x, n)` divides the decrypted 2m by 2 modulo n. The check runs the functions on hidden keys: the common-modulus attack on 20 random keys with moduli up to 10⁹, the three-recipient attack on 20 sets with moduli around 10³⁹, factoring on 20 moduli up to 10⁹.',
);

const LAB_FAIL = [
  // d taken modulo n instead of φ(n).
  REF.replace('return [p * q, pow(e, -1, phi)]', 'return [p * q, pow(e, -1, p * q)]'),
  // The cube root through floats loses precision for large numbers.
  REF.replace('return icbrt(x % N)', 'return round((x % N) ** (1 / 3))'),
  // The signature check forgets to raise s to the power e.
  REF.replace('return pow(s, e, n) == h % n', 'return s == h % n'),
  // next_prime looks strictly above x.
  REF.replace('def next_prime(x):\n    while', 'def next_prime(x):\n    x += 1\n    while'),
  // The common-modulus attack uses only c1.
  REF.replace('return pow(c1, s0, n) * pow(c2, t0, n) % n', 'return pow(c1, s0, n) % n'),
];

const PASS2 = REF.replace(`def icbrt(x):
    lo, hi = 0, 1
    while hi ** 3 <= x:
        hi *= 2
    while lo < hi - 1:
        mid = (lo + hi) // 2
        if mid ** 3 <= x:
            lo = mid
        else:
            hi = mid
    return lo`, `def icbrt(x):
    if x < 2:
        return x
    r = 1 << ((x.bit_length() + 2) // 3)
    while True:
        y = (2 * r + x // (r * r)) // 3
        if y >= r:
            return r
        r = y`);

const BEGINNER_STARTER = (ru: boolean) => `${MILLER_RABIN}

def next_prime(x):
    # ${ru ? 'увеличивайте x, пока is_prime(x) не станет True' : 'increase x until is_prime(x) is True'}
    ...


def make_key(p, q, e):
    phi = (p - 1) * (q - 1)
    # ${ru ? 'если НОД(e, phi) не 1, верните None' : 'if gcd(e, phi) is not 1, return None'}
    ...
    return [p * q, pow(e, -1, phi)]


def encrypt(m, e, n):
    return ...


def decrypt(c, d, n):
    return ...


def sign(h, d, n):
    return ...


def check(h, s, e, n):
    # ${ru ? 'подпись верна, если s в степени e по модулю n равно h' : 'the signature is valid if s to the power e modulo n equals h'}
    return ...


def attack_small(n, e, c):
    p = 2
    while n % p:
        p += 1
    # ${ru ? 'теперь известны p и q = n // p: посчитайте d и расшифруйте c' : 'now p and q = n // p are known: compute d and decrypt c'}
    ...


def icbrt(x):
    # ${ru ? 'целый кубический корень двоичным поиском: наибольшее r с r³ ≤ x' : 'the integer cube root by binary search: the largest r with r³ ≤ x'}
    ...


def attack_broadcast(cs, ns):
    N = ns[0] * ns[1] * ns[2]
    x = 0
    for c, n in zip(cs, ns):
        M = N // n
        x += c * M * pow(M, -1, n)
    # ${ru ? 'x % N равно m³ как целое число' : 'x % N equals m³ as a whole number'}
    return ...


def attack_common(n, e1, e2, c1, c2):
    # ${ru ? 'найдите s и t с s·e1 + t·e2 = 1 расширенным алгоритмом Евклида' : 'find s and t with s·e1 + t·e2 = 1 by the extended Euclidean algorithm'}
    ...


def attack_double(c, e, n):
    return ...


def recover(x, n):
    return ...
`;

export const LAB_RSA_BEGINNER: CsTask = {
  id: 'csmath.m07.lab-rsa-b',
  title: bi('Учебный RSA и четыре атаки', 'Textbook RSA and four attacks'),
  prompt: LAB_PROMPT,
  starter: { ru: BEGINNER_STARTER(true), en: BEGINNER_STARTER(false) },
  tests: LAB_TESTS,
  pass: [REF, PASS2],
  fail: LAB_FAIL,
};

export const LAB_RSA_EXPERIENCED: CsTask = {
  ...LAB_RSA_BEGINNER,
  id: 'csmath.m07.lab-rsa-x',
  starter: `${MILLER_RABIN}

def next_prime(x):
    pass


def make_key(p, q, e):
    pass


def encrypt(m, e, n):
    pass


def decrypt(c, d, n):
    pass


def sign(h, d, n):
    pass


def check(h, s, e, n):
    pass


def attack_small(n, e, c):
    pass


def attack_broadcast(cs, ns):
    pass


def attack_common(n, e1, e2, c1, c2):
    pass


def attack_double(c, e, n):
    pass


def recover(x, n):
    pass
`,
};

export const M07_TASKS: CsTask[] = [LAB_RSA_BEGINNER, LAB_RSA_EXPERIENCED];
