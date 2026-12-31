// Generators of module 2: a counterexample to the claim «the number f(n) is
// prime for every natural n». The learner gives any n ≥ 1 for which f(n) is
// not prime, and the check substitutes it. The reference is the least such n,
// found by the TypeScript search; the Python check recomputes it with SymPy.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { isPrime } from '../hunter';

interface Template { f: string; claim: string; js: (n: number) => number; py: string }

export const COUNTER: Template[] = [
  { f: 'n² + n + 11', claim: 'n^2 + n + 11', js: (n) => n * n + n + 11, py: 'n**2 + n + 11' },
  { f: 'n² + n + 17', claim: 'n^2 + n + 17', js: (n) => n * n + n + 17, py: 'n**2 + n + 17' },
  { f: 'n² + n + 41', claim: 'n^2 + n + 41', js: (n) => n * n + n + 41, py: 'n**2 + n + 41' },
  { f: 'n² − n + 11', claim: 'n^2 - n + 11', js: (n) => n * n - n + 11, py: 'n**2 - n + 11' },
  { f: 'n² − n + 17', claim: 'n^2 - n + 17', js: (n) => n * n - n + 17, py: 'n**2 - n + 17' },
  { f: 'n² + n + 1', claim: 'n^2 + n + 1', js: (n) => n * n + n + 1, py: 'n**2 + n + 1' },
  { f: '3ⁿ + 2', claim: '3^n + 2', js: (n) => 3 ** n + 2, py: '3**n + 2' },
  { f: '6n + 1', claim: '6*n + 1', js: (n) => 6 * n + 1, py: '6*n + 1' },
  { f: '2n + 1', claim: '2*n + 1', js: (n) => 2 * n + 1, py: '2*n + 1' },
];

/** The least n ≥ 1 on which the template is not prime. */
export const leastCounter = (t: Template) => { let n = 1; while (isPrime(t.js(n))) n++; return n; };

export const primeCounter: MathGenerator = {
  id: 'csmath.m02.prime-counter',
  generate(p) {
    const t = p.int(0, COUNTER.length - 1);
    const tp = COUNTER[t];
    const n = leastCounter(tp);
    return {
      vars: { f: tp.f },
      spec: {
        type: 'counterexample', claim: `isprime(${tp.claim})`, vars: ['n'], where: ['n >= 1'], int: true,
        mistakes: [{ id: 'holds', answer: 'n = 1', why: bi('При n = 1 число простое, и утверждение в этом случае верно. Контрпримером служит такое n, при котором число составное.', 'At n = 1 the number is prime, so the claim holds in this case. A counterexample is an n for which the number is composite.') }],
        hints: [bi('Подставляйте n = 1, 2, 3 и так далее и раскладывайте результат на множители. Для выражений вида n² + n + p попробуйте n, при котором каждое слагаемое делится на p.', 'Substitute n = 1, 2, 3 and so on and factor the result. For expressions like n² + n + p try an n at which every term is divisible by p.')],
      },
      sympy: { params: { t }, ref: `n = ${n}` },
      difficulty: { steps: 2, magnitude: 1 },
    };
  },
  python: `
TEMPLATES = ${JSON.stringify(COUNTER.map((x) => x.py))}
def verify(p, ref):
    n = sp.Symbol('n')
    f = sp.sympify(TEMPLATES[p['t']], locals={'n': n})
    k = 1
    while sp.isprime(int(f.subs(n, k))):
        k += 1
    return int(str(ref).split('=')[1]) == k and not sp.isprime(int(f.subs(n, k)))
`,
};

export const generators: MathGenerator[] = [primeCounter];
