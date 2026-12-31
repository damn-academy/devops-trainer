// Concepts of modules 7 and 8 in the `uses` of modules 9 and 10. Modules 7
// and 8 are built by another package; the platform linter rejects `uses` of
// a concept whose lesson is not in the build, so these ids are listed only
// once the lesson that introduces them is present.

import { CSINTRO_CONCEPTS } from '../concepts';

const parts = import.meta.glob<Record<string, unknown>>('../m0[78]/index.ts', { eager: true });
const built = new Set(
  Object.values(parts).flatMap((m) => Object.entries(m).flatMap(([n, v]) => (n.endsWith('_LESSONS') && Array.isArray(v) ? v.map((l) => (l as { id: string }).id) : []))),
);
const introducedIn = new Map(CSINTRO_CONCEPTS.map((c) => [c.id, c.introducedIn]));
const isM0708 = (lesson: string | undefined) => !!lesson && /^csintro\.(recursion|recursion-depth|tree-recursion|structural-recursion|strings|lists|references|dictionaries|nested-data)$/.test(lesson);

/** The given concepts (short ids) whose introducing lesson is built; concepts of other modules pass as they are. */
export function uses(...ids: string[]): string[] {
  return ids.map((s) => `csintro.${s}`).filter((id) => {
    const lesson = introducedIn.get(id);
    return !isM0708(lesson) || built.has(lesson!);
  });
}
