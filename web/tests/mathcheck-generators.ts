// Every problem generator of the courses (src/blocks/**/problems/*.ts that
// export `generators`) and the reference answer of a variant as the learner
// would type it. Shared by the generator tests and the SymPy comparison.

import type { GeneratedProblem, MathGenerator } from '../src/engine/mathcheck/gen';

const modules = import.meta.glob<{ generators?: MathGenerator[] }>('../src/blocks/**/problems/*.ts', { eager: true });

export const ALL_GENERATORS: MathGenerator[] = Object.values(modules).flatMap((m) => m.generators ?? []);

/** The reference of a variant written as an answer. */
export function referenceAnswer(p: GeneratedProblem): string {
  const ref = p.sympy.ref;
  if (typeof ref === 'string') return ref;
  if (ref.length && Array.isArray(ref[0])) return (ref as string[][]).map((v) => `(${v.join(', ')})`).join(', ');
  const flat = ref as string[];
  return p.spec.type === 'set' ? `{${flat.join(', ')}}` : `(${flat.join(', ')})`;
}
