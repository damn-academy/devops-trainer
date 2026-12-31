// Concepts of modules 11–13 in the `uses` of modules 14–16. Modules 11–13 are
// built by another package; the platform linter rejects `uses` of a concept
// whose lesson is not in the build, so these ids are listed only once the
// lesson that introduces them is present.

import { CSINTRO_CONCEPTS, moduleOfLesson } from '../concepts';

const parts = import.meta.glob<Record<string, unknown>>('../m1[123]/index.ts', { eager: true });
const built = new Set(
  Object.values(parts).flatMap((m) => Object.entries(m).flatMap(([n, v]) => (n.endsWith('_LESSONS') && Array.isArray(v) ? v.map((l) => (l as { id: string }).id) : []))),
);
const introducedIn = new Map(CSINTRO_CONCEPTS.map((c) => [c.id, c.introducedIn]));

/** The given concepts (short ids) whose introducing lesson is built; concepts of other modules pass as they are. */
export function uses(...ids: string[]): string[] {
  return ids.map((s) => `csintro.${s}`).filter((id) => {
    const lesson = introducedIn.get(id);
    if (!lesson) return true;
    const n = moduleOfLesson(lesson);
    return n < 11 || n > 13 || built.has(lesson);
  });
}
