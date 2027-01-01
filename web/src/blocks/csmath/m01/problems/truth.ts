// Generators of module 1: the last column of a truth table, and the number
// of rows on which a formula is true. Rows go in the course order: 1 before
// 0, the first variable changing slowest. The reference is computed by the
// TypeScript evaluator (m01/logic.ts); the Python check recomputes it with
// SymPy's logic module from a twin of each formula.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { column } from '../logic';

interface Template { f: string; py: string }

/** Two variables, two connectives each. */
export const TT2: Template[] = [
  { f: 'A ∧ ¬B', py: 'A & ~B' },
  { f: '¬A ∨ B', py: '~A | B' },
  { f: '¬(A ∧ B)', py: '~(A & B)' },
  { f: '¬(A ∨ B)', py: '~(A | B)' },
  { f: '¬A → B', py: 'Implies(~A, B)' },
  { f: 'A → ¬B', py: 'Implies(A, ~B)' },
  { f: '(A → B) ∧ A', py: 'Implies(A, B) & A' },
  { f: '(A ∨ B) → A', py: 'Implies(A | B, A)' },
  { f: '¬A ∧ ¬B', py: '~A & ~B' },
  { f: 'A ↔ ¬B', py: 'Equivalent(A, ~B)' },
];

/**
 * Two variables with only «не», «и», «или»: the first lesson of the module
 * teaches these three, and «если…, то» comes in the next lesson. A ∧ ¬B is left
 * out because the lesson asks for it right before.
 */
export const TT2_BASIC: Template[] = [
  { f: '¬A ∨ B', py: '~A | B' },
  { f: '¬(A ∧ B)', py: '~(A & B)' },
  { f: '¬(A ∨ B)', py: '~(A | B)' },
  { f: '¬A ∧ ¬B', py: '~A & ~B' },
  { f: '¬A ∧ B', py: '~A & B' },
  { f: 'A ∨ ¬B', py: 'A | ~B' },
  { f: '(A ∨ B) ∧ ¬B', py: '(A | B) & ~B' },
];

/** Three variables, two connectives each. */
export const TT3: Template[] = [
  { f: '(A ∧ B) ∨ C', py: '(A & B) | C' },
  { f: 'A ∧ (B ∨ C)', py: 'A & (B | C)' },
  { f: '(A ∨ B) → C', py: 'Implies(A | B, C)' },
  { f: 'A → (B ∧ C)', py: 'Implies(A, B & C)' },
  { f: '(A → B) ∨ C', py: 'Implies(A, B) | C' },
  { f: 'A ∨ (B → C)', py: 'A | Implies(B, C)' },
  { f: '(A ∧ B) → C', py: 'Implies(A & B, C)' },
  { f: 'A ∧ (B → C)', py: 'A & Implies(B, C)' },
];

/** Three variables with only «не», «и», «или», for the first lesson. */
export const TT3_BASIC: Template[] = [
  { f: '(A ∧ B) ∨ C', py: '(A & B) | C' },
  { f: 'A ∧ (B ∨ C)', py: 'A & (B | C)' },
  { f: '¬A ∧ (B ∨ C)', py: '~A & (B | C)' },
  { f: '(A ∨ B) ∧ ¬C', py: '(A | B) & ~C' },
  { f: 'A ∨ (B ∧ ¬C)', py: 'A | (B & ~C)' },
  { f: '¬(A ∧ B) ∨ C', py: '~(A & B) | C' },
];

const VARS2 = ['A', 'B'];
const VARS3 = ['A', 'B', 'C'];

const PY = (templates: Template[], vars: string[]) => `
import itertools
TEMPLATES = ${JSON.stringify(templates.map((x) => x.py))}
def verify(p, ref):
    syms = sp.symbols(${JSON.stringify(vars.join(' '))})
    env = dict(zip(${JSON.stringify(vars)}, syms))
    f = sp.sympify(TEMPLATES[p['t']], locals={**env, 'Implies': sp.Implies, 'Equivalent': sp.Equivalent})
    col = []
    for vals in itertools.product([True, False], repeat=len(syms)):
        col.append('1' if bool(f.subs(dict(zip(syms, vals)))) else '0')
    return col == list(ref)
`;

const columnGen = (id: string, templates: Template[], vars: string[]): MathGenerator => ({
  id,
  generate(p) {
    const t = p.int(0, templates.length - 1);
    const col = column(templates[t].f, vars).map(String);
    const flipped = col.map((x) => (x === '1' ? '0' : '1'));
    return {
      vars: { f: templates[t].f, n: String(col.length) },
      spec: {
        type: 'sequence',
        value: col,
        mistakes: [{ id: 'flipped', answer: flipped.join(', '), why: bi('Все значения в столбце заменены на противоположные: вы отметили строки, где формула ложна, а не строки, где она истинна. Ставьте 1 в тех строках, где формула истинна.', 'All the values in the column are flipped: you marked the rows where the formula is false rather than the rows where it is true. Put 1 in the rows where the formula is true.') }],
        hints: [bi('Сначала выпишите столбцы промежуточных частей формулы, например скобки или отрицания, а потом соедините их главной связкой.', 'First write the columns of the inner parts of the formula, such as the brackets or the negations, then combine them with the main connective.')],
      },
      sympy: { params: { t }, ref: col },
      difficulty: { steps: 2, magnitude: col.length },
    };
  },
  python: PY(templates, vars),
});

export const ttColumn2 = columnGen('csmath.m01.tt-column-2', TT2, VARS2);
export const ttColumn2Basic = columnGen('csmath.m01.tt-column-2-basic', TT2_BASIC, VARS2);
export const ttColumn3Basic = columnGen('csmath.m01.tt-column-3-basic', TT3_BASIC, VARS3);
export const ttColumn3 = columnGen('csmath.m01.tt-column-3', TT3, VARS3);

/** On how many rows of its table a three-variable formula is true. */
export const trueRows: MathGenerator = {
  id: 'csmath.m01.true-rows',
  generate(p) {
    const t = p.int(0, TT3.length - 1);
    const k = column(TT3[t].f, VARS3).reduce((s, x) => s + x, 0);
    return {
      vars: { f: TT3[t].f },
      spec: { type: 'number', value: String(k), mistakes: [{ id: 'false-rows', answer: String(8 - k), why: bi('Вы посчитали строки, в которых формула ложна, а вопрос спрашивает о строках, в которых она истинна.', 'You counted the rows where the formula is false, but the question asks about the rows where it is true.') }].filter(() => 8 - k !== k) },
      sympy: { params: { t }, ref: String(k) },
      difficulty: { steps: 2, magnitude: 8 },
    };
  },
  python: `
import itertools
TEMPLATES = ${JSON.stringify(TT3.map((x) => x.py))}
def verify(p, ref):
    A, B, C = sp.symbols('A B C')
    f = sp.sympify(TEMPLATES[p['t']], locals={'A': A, 'B': B, 'C': C, 'Implies': sp.Implies})
    k = sum(1 for v in itertools.product([True, False], repeat=3) if bool(f.subs({A: v[0], B: v[1], C: v[2]})))
    return k == int(ref)
`,
};

export const generators: MathGenerator[] = [ttColumn2, ttColumn2Basic, ttColumn3, ttColumn3Basic, trueRows];
