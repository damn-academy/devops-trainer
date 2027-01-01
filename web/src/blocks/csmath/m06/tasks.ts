// Code tasks of module 6: the lab «Быстрое возведение в степень и китайская
// теорема» (csmath.m06.lab-modpow) in a beginner and an experienced version.
// The learner writes modpow without the built-in three-argument pow and
// without **, and crt for two coprime moduli; the check compares modpow with
// pow on numbers up to 2²⁰⁴⁸ and measures that its steps grow like the
// number of bits of the exponent.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const MODPOW_REF = 'def modpow(a, e, n):\n    return pow(a, e, n)\n';
const CRT_REF = 'def crt(r1, m1, r2, m2):\n    x = r1\n    while x % m2 != r2 % m2:\n        x += m1\n    return x % (m1 * m2)\n';

const BIG_GEN = 'def gen(rng, i):\n    if i % 4 == 0:\n        return [rng.randint(0, 50), rng.randint(0, 200), rng.randint(2, 1000)]\n    bits = rng.choice([64, 256, 1024])\n    return [rng.getrandbits(bits), rng.getrandbits(bits), rng.getrandbits(bits) | 1]\n';
const CRT_GEN = 'def gen(rng, i):\n    def g(a, b):\n        while b:\n            a, b = b, a % b\n        return a\n    while True:\n        m1 = rng.randint(2, 3000)\n        m2 = rng.randint(2, 3000)\n        if g(m1, m2) == 1:\n            return [rng.randint(0, m1 - 1), m1, rng.randint(0, m2 - 1), m2]\n';

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'structure',
    id: 'rules',
    rules: [
      { rule: { call: 'pow' }, must: false, say: bi('Встроенная `pow` делает всю работу сама: напишите возведение в степень своими руками.', 'The built-in `pow` does all the work: write the exponentiation yourself.') },
      { rule: { node: 'Pow' }, must: false, say: bi('Оператор `**` вычисляет степень целиком и для показателя из сотен цифр не закончит работу: возводите в квадрат и умножайте по модулю.', 'The `**` operator computes the whole power and would never finish for an exponent of hundreds of digits: square and multiply modulo n.') },
      { rule: 'loop', fn: 'modpow', say: bi('`modpow` должна идти циклом по битам показателя.', '`modpow` must loop over the bits of the exponent.') },
    ],
  },
  { kind: 'values', id: 'modpow-examples', fn: 'modpow', cases: [{ args: [3, 13, 1000], expect: 323 }, { args: [7, 2027, 100], expect: 43 }, { args: [2, 340, 341], expect: 1 }, { args: [5, 0, 7], expect: 1 }, { args: [10, 5, 1], expect: 0, hidden: true }, { args: [7, 0, 1], expect: 0, hidden: true }] },
  { kind: 'property', id: 'modpow-big', fn: 'modpow', ref: MODPOW_REF, gen: BIG_GEN, count: 100, shrink: false, edge: [[0, 0, 5], [2, 2 ** 64, 2 ** 61 - 1], [123456789, 2 ** 2048 - 1, 2 ** 127 - 1]] },
  { kind: 'growth', id: 'modpow-fast', fn: 'modpow', max: 'log n', sizes: [1000, 4000, 16000, 64000], gen: 'def gen(rng, n):\n    return [3, n, 1000003]\n' },
  { kind: 'values', id: 'crt-examples', fn: 'crt', cases: [{ args: [2, 3, 3, 5], expect: 8 }, { args: [2, 3, 3, 7], expect: 17 }, { args: [0, 4, 0, 9], expect: 0 }, { args: [10, 11, 20, 21], expect: 230, hidden: true }] },
  { kind: 'property', id: 'crt-random', fn: 'crt', ref: CRT_REF, gen: CRT_GEN, count: 300, shrink: false },
];

const LAB_PROMPT = bi(
  'Напишите две функции. `modpow(a, e, n)` возвращает остаток от aᵉ при делении на n для целых a, e ≥ 0 и n ≥ 1, возводя в квадрат и умножая по битам показателя; встроенную `pow` и оператор `**` использовать нельзя. `crt(r1, m1, r2, m2)` для взаимно простых m1 и m2 возвращает наименьшее x ≥ 0, у которого остаток r1 при делении на m1 и r2 при делении на m2. Проверка сравнит `modpow` со встроенной `pow` на 100 наборах чисел до 2²⁰⁴⁸ и убедится, что число шагов растёт как число битов показателя, а `crt` — с эталоном на 300 случайных системах.',
  'Write two functions. `modpow(a, e, n)` returns the remainder of aᵉ divided by n for integers a, e ≥ 0 and n ≥ 1, by squaring and multiplying along the bits of the exponent; the built-in `pow` and the `**` operator are not allowed. `crt(r1, m1, r2, m2)`, for coprime m1 and m2, returns the smallest x ≥ 0 that leaves the remainder r1 on division by m1 and r2 on division by m2. The check compares `modpow` with the built-in `pow` on 100 sets of numbers up to 2²⁰⁴⁸ and makes sure its number of steps grows like the number of bits of the exponent, and compares `crt` with a reference on 300 random systems.',
);

const MODPOW_PASS = 'def modpow(a, e, n):\n    result = 1 % n\n    a = a % n\n    while e > 0:\n        if e & 1:\n            result = result * a % n\n        a = a * a % n\n        e >>= 1\n    return result\n';
const CRT_PASS = 'def inverse(a, n):\n    r0, x0 = n, 0\n    r1, x1 = a % n, 1\n    while r1:\n        q = r0 // r1\n        r0, r1 = r1, r0 - q * r1\n        x0, x1 = x1, x0 - q * x1\n    return x0 % n\n\n\ndef crt(r1, m1, r2, m2):\n    t = (r2 - r1) * inverse(m1, m2) % m2\n    return (r1 + m1 * t) % (m1 * m2)\n';

const LAB_PASS = [
  `${MODPOW_PASS}\n\n${CRT_PASS}`,
  // Left to right along the binary string; crt by walking r1, r1 + m1, …
  'def modpow(a, e, n):\n    result = 1 % n\n    for bit in bin(e)[2:]:\n        result = result * result % n\n        if bit == \'1\':\n            result = result * a % n\n    return result\n\n\ndef crt(r1, m1, r2, m2):\n    x = r1 % m1\n    while x % m2 != r2 % m2:\n        x += m1\n    return x\n',
];

const LAB_FAIL = [
  // Multiplying e times: right answers, but as many steps as e itself.
  'def modpow(a, e, n):\n    result = 1 % n\n    for _ in range(e):\n        result = result * a % n\n    return result\n\n\n' + CRT_PASS,
  // Forgot to reduce modulo n when e = 0 and n = 1.
  LAB_PASS[0].replace('result = 1 % n\n    a = a % n', 'result = 1\n    a = a % n'),
  // The base is not squared.
  LAB_PASS[0].replace('        a = a * a % n\n', '        a = a * 2 % n\n'),
  // crt returns a solution, but not the smallest one.
  LAB_PASS[0].replace('return (r1 + m1 * t) % (m1 * m2)', 'return r1 + m1 * t + m1 * m2'),
  // The built-in pow.
  'def modpow(a, e, n):\n    while False:\n        pass\n    return pow(a, e, n)\n\n\n' + CRT_PASS,
];

export const LAB_MODPOW_BEGINNER: CsTask = {
  id: 'csmath.m06.lab-modpow-b',
  title: bi('Быстрое возведение в степень и китайская теорема', 'Fast exponentiation and the Chinese theorem'),
  prompt: LAB_PROMPT,
  starter: {
    ru: 'def modpow(a, e, n):\n    result = 1 % n\n    a = a % n\n    while e > 0:\n        if e & 1:\n            # младший бит показателя равен 1: умножьте result на a по модулю n\n            result = ...\n        # возведите a в квадрат по модулю n\n        a = ...\n        e >>= 1\n    return result\n\n\ndef crt(r1, m1, r2, m2):\n    # ищем x = r1 + m1·t: подберите t так, чтобы остаток x при делении на m2 был r2\n    t = 0\n    while (r1 + m1 * t) % m2 != r2 % m2:\n        t += 1\n    return ...\n',
    en: 'def modpow(a, e, n):\n    result = 1 % n\n    a = a % n\n    while e > 0:\n        if e & 1:\n            # the lowest bit of the exponent is 1: multiply result by a modulo n\n            result = ...\n        # square a modulo n\n        a = ...\n        e >>= 1\n    return result\n\n\ndef crt(r1, m1, r2, m2):\n    # look for x = r1 + m1·t: choose t so that x leaves the remainder r2 on division by m2\n    t = 0\n    while (r1 + m1 * t) % m2 != r2 % m2:\n        t += 1\n    return ...\n',
  },
  tests: LAB_TESTS,
  pass: LAB_PASS,
  fail: LAB_FAIL,
};

export const LAB_MODPOW_EXPERIENCED: CsTask = {
  ...LAB_MODPOW_BEGINNER,
  id: 'csmath.m06.lab-modpow-x',
  starter: 'def modpow(a, e, n):\n    pass\n\n\ndef crt(r1, m1, r2, m2):\n    pass\n',
};

export const M06_TASKS: CsTask[] = [LAB_MODPOW_BEGINNER, LAB_MODPOW_EXPERIENCED];
