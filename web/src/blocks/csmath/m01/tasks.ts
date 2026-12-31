// The lab of module 1, `lab-sat`: brute force over the assignments of a
// formula in conjunctive normal form. A formula is a list of clauses, a clause
// a list of nonzero integers: 3 stands for the variable x3 and −3 for its
// negation, as in the DIMACS format of SAT solvers. The learner writes
// `satisfies(assignment, clauses)` and `count_models(n, clauses)`; the check
// runs them on 20 formulas with known answers (counted here by brute force)
// and on random formulas against a reference.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';

export type Cnf = number[][];

/** Satisfying assignments of a formula over x1..xn, by brute force. */
export function countModels(n: number, clauses: Cnf): number {
  let k = 0;
  for (let m = 0; m < 2 ** n; m++) {
    const val = (lit: number) => {
      const bit = ((m >> (Math.abs(lit) - 1)) & 1) === 1;
      return lit > 0 ? bit : !bit;
    };
    if (clauses.every((c) => c.some(val))) k++;
  }
  return k;
}

/** The 20 formulas of the check: small ones to reason about, an unsatisfiable one, a tautology, larger random ones. */
export const FORMULAS: [number, Cnf][] = [
  [1, [[1]]],
  [1, [[1], [-1]]],
  [2, [[1, 2]]],
  [2, [[1], [2]]],
  [2, [[-1, 2]]],
  [2, [[1, 2], [-1, -2]]],
  [2, [[1, 2], [-1, 2], [1, -2], [-1, -2]]],
  [3, [[1, 2, 3]]],
  [3, [[1], [-2], [3]]],
  [3, [[1, -1]]],
  [3, [[-1, 2], [-2, 3]]],
  [3, [[1, 2], [2, 3], [1, 3]]],
  [3, [[-1, -2], [-2, -3], [-1, -3]]],
  [4, [[1, 2, 3, 4]]],
  [4, [[1, -2], [2, -3], [3, -4], [4, -1]]],
  [4, [[1, 2], [-1, 3], [-3, 4], [-4, -2]]],
  [5, [[1, 2, -3], [-1, 4], [3, -5], [-2, 5, 4], [-4, -5]]],
  [5, [[1], [-1, 2], [-2, 3], [-3, 4], [-4, 5]]],
  [6, [[1, 2], [3, 4], [5, 6], [-1, -3], [-3, -5], [-1, -5]]],
  [6, [[1, -2, 3], [-1, 4, -5], [2, 5, -6], [-3, 6], [-4, -6, 1]]],
];

const SATISFIES_CASES: { args: [boolean[], Cnf]; expect: boolean }[] = [
  { args: [[true, false], [[1, 2]]], expect: true },
  { args: [[false, false], [[1, 2]]], expect: false },
  { args: [[true, true], [[-1, 2], [-2]]], expect: false },
  { args: [[false, true, true], [[-1], [2, 3], [-1, -3]]], expect: true },
  { args: [[true, false, true], [[1, -2], [2, 3], [-3, -1]]], expect: false },
];

const REF = `
def satisfies(assignment, clauses):
    for clause in clauses:
        if not any(assignment[abs(l) - 1] == (l > 0) for l in clause):
            return False
    return True

def count_models(n, clauses):
    k = 0
    for m in range(2 ** n):
        a = [(m >> i) & 1 == 1 for i in range(n)]
        if satisfies(a, clauses):
            k += 1
    return k
`;

const GEN = `
def gen(rng, i):
    n = rng.randint(1, 7)
    m = rng.randint(1, 7)
    clauses = []
    for _ in range(m):
        size = rng.randint(1, 3)
        clauses.append([rng.choice([1, -1]) * rng.randint(1, n) for _ in range(size)])
    return [n, clauses]
`;

const STARTER_GAPS = bi(
  `def satisfies(assignment, clauses):
    # В assignment[0] хранится значение x1, в assignment[1] — значение x2 и так далее.
    for clause in clauses:
        clause_true = False
        for lit in clause:
            value = assignment[abs(lit) - 1]
            # Литерал lit истинен, если lit > 0 и value истинно
            # или если lit < 0 и value ложно. Допишите условие.
            if ...:
                clause_true = True
        if not clause_true:
            return False
    return True


def count_models(n, clauses):
    count = 0
    # Переберите все 2 ** n наборов: бит i числа m задаёт значение переменной x(i+1).
    for m in range(2 ** n):
        assignment = [(m >> i) & 1 == 1 for i in range(n)]
        # Если набор выполняет формулу, увеличьте count.
        ...
    return count
`,
  `def satisfies(assignment, clauses):
    # assignment[0] is the value of x1, assignment[1] of x2, and so on.
    for clause in clauses:
        clause_true = False
        for lit in clause:
            value = assignment[abs(lit) - 1]
            # The literal lit is true if lit > 0 and value is true
            # or if lit < 0 and value is false. Complete the condition.
            if ...:
                clause_true = True
        if not clause_true:
            return False
    return True


def count_models(n, clauses):
    count = 0
    # Go through all 2 ** n assignments: bit i of m is the value of x(i+1).
    for m in range(2 ** n):
        assignment = [(m >> i) & 1 == 1 for i in range(n)]
        # If the assignment satisfies the formula, increase count.
        ...
    return count
`,
);

const STARTER_SIG = bi(
  `def satisfies(assignment, clauses):
    """True, если набор assignment (список из n значений True/False) выполняет все скобки."""
    pass


def count_models(n, clauses):
    """Число наборов из 2 ** n, выполняющих формулу clauses."""
    pass
`,
  `def satisfies(assignment, clauses):
    """True if the assignment (a list of n values True/False) satisfies every clause."""
    pass


def count_models(n, clauses):
    """The number of the 2 ** n assignments that satisfy the formula clauses."""
    pass
`,
);

const PASS = [
  REF,
  `import itertools

def satisfies(assignment, clauses):
    return all(any((l > 0) == assignment[abs(l) - 1] for l in c) for c in clauses)

def count_models(n, clauses):
    return sum(1 for a in itertools.product([False, True], repeat=n) if satisfies(list(a), clauses))
`,
];

const FAIL = [
  // a clause counts as true when any literal's variable is true, ignoring the sign
  `def satisfies(assignment, clauses):
    return all(any(assignment[abs(l) - 1] for l in c) for c in clauses)

def count_models(n, clauses):
    k = 0
    for m in range(2 ** n):
        if satisfies([(m >> i) & 1 == 1 for i in range(n)], clauses):
            k += 1
    return k
`,
  // the formula counts as true when any clause is true: «или» in place of «и»
  `def satisfies(assignment, clauses):
    return any(any((l > 0) == assignment[abs(l) - 1] for l in c) for c in clauses)

def count_models(n, clauses):
    k = 0
    for m in range(2 ** n):
        if satisfies([(m >> i) & 1 == 1 for i in range(n)], clauses):
            k += 1
    return k
`,
  // one assignment short: range(2 ** n - 1) skips the set where every variable is true
  `def satisfies(assignment, clauses):
    return all(any((l > 0) == assignment[abs(l) - 1] for l in c) for c in clauses)

def count_models(n, clauses):
    k = 0
    for m in range(2 ** n - 1):
        if satisfies([(m >> i) & 1 == 1 for i in range(n)], clauses):
            k += 1
    return k
`,
];

const TESTS: CsTask['tests'] = [
  { kind: 'structure', id: 'defines', rules: [{ rule: { defines: 'satisfies' }, say: bi('В решении нет функции satisfies, а проверка вызывает её по этому имени.', 'The solution does not define the function satisfies, and the check calls it by this name.') }, { rule: { defines: 'count_models' }, say: bi('В решении нет функции count_models, а проверка вызывает её по этому имени.', 'The solution does not define the function count_models, and the check calls it by this name.') }] },
  { kind: 'values', id: 'satisfies', fn: 'satisfies', cases: SATISFIES_CASES.map((c, i) => ({ args: c.args, expect: c.expect, ...(i >= 3 ? { hidden: true } : {}) })) },
  { kind: 'values', id: 'count-known', fn: 'count_models', cases: FORMULAS.map(([n, f], i) => ({ args: [n, f], expect: countModels(n, f), ...(i >= 6 ? { hidden: true } : {}) })) },
  { kind: 'property', id: 'count-random', fn: 'count_models', ref: REF, gen: GEN, count: 60 },
];

const prompt = bi(
  'Формула записана в конъюнктивной нормальной форме как список скобок, а каждая скобка — как список целых чисел: 3 означает переменную x3, а −3 — её отрицание. Напишите функцию `satisfies(assignment, clauses)`, которая проверяет, выполняет ли набор значений все скобки, и функцию `count_models(n, clauses)`, которая перебором считает, сколько из 2ⁿ наборов выполняют формулу. Проверка запустит count_models на 20 формулах с известными ответами, среди которых есть невыполнимая формула и тавтология, а потом на случайных формулах.',
  'A formula is written in conjunctive normal form as a list of clauses, and each clause as a list of integers: 3 means the variable x3 and −3 its negation. Write a function `satisfies(assignment, clauses)` that checks whether an assignment satisfies every clause, and a function `count_models(n, clauses)` that counts by brute force how many of the 2ⁿ assignments satisfy the formula. The check runs count_models on 20 formulas with known answers, among them an unsatisfiable formula and a tautology, and then on random formulas.',
);

export const LAB_SAT_GAPS: CsTask = { id: 'csmath.m01.lab-sat.gaps', title: bi('Перебор наборов: заполните пропуски', 'Brute force over assignments: fill in the gaps'), prompt, starter: STARTER_GAPS, tests: TESTS, pass: PASS, fail: FAIL };
export const LAB_SAT_SIG: CsTask = { id: 'csmath.m01.lab-sat.sig', title: bi('Перебор наборов', 'Brute force over assignments'), prompt, starter: STARTER_SIG, tests: TESTS, pass: PASS, fail: FAIL };

/** A playground for the end of the lab: the growth of the search. */
export const LAB_SAT_GROWTH: CsTask = {
  id: 'csmath.m01.lab-sat.growth',
  title: bi('Как растёт число наборов, которые проверяет перебор', 'How the number of assignments to check grows'),
  prompt: bi('Запустите программу: она печатает, сколько наборов придётся проверить при n переменных. Найдите, при каком n это число превышает миллиард.', 'Run the program: it prints how many assignments must be checked with n variables. Find the n at which this number exceeds a billion.'),
  starter: 'for n in [3, 10, 20, 30, 40]:\n    print(n, 2 ** n)\n',
};

export const M01_TASKS: CsTask[] = [LAB_SAT_GAPS, LAB_SAT_SIG, LAB_SAT_GROWTH];
