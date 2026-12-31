// Concepts of modules 17–22 in the `uses` of module 23. The platform linter
// rejects `uses` of a concept whose lesson is not in the build, so these ids
// are listed only once the lesson that introduces them is present; concepts
// of modules 1–16 pass as they are.

import { CSINTRO_CONCEPTS, moduleOfLesson } from '../concepts';

const parts = import.meta.glob<Record<string, unknown>>(['../m1[789]/index.ts', '../m2[012]/index.ts'], { eager: true });
const built = new Set(
  Object.values(parts).flatMap((m) => Object.entries(m).flatMap(([n, v]) => (n.endsWith('_LESSONS') && Array.isArray(v) ? v.map((l) => (l as { id: string }).id) : []))),
);
const introducedIn = new Map(CSINTRO_CONCEPTS.map((c) => [c.id, c.introducedIn]));

/** The given concepts (short ids) whose introducing lesson is built. */
export function uses(...ids: string[]): string[] {
  return ids.map((s) => `csintro.${s}`).filter((id) => {
    const lesson = introducedIn.get(id);
    if (!lesson) return false;
    const n = moduleOfLesson(lesson);
    return n < 17 || built.has(lesson);
  });
}
