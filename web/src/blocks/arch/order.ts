// The concept-order check of the course (plan §3, rules 1, 2 and 5), as a
// pure function so the course test can run it on the real course and on
// small bad examples.
//
// A lesson of module M at position p (modules in plan order, lessons in the
// module's order) may rely on a concept of the course only if the concept
// was introduced before it: by an earlier module, or by an earlier (or, for
// links and prose, the same) lesson of module M. Relying on a concept means:
//   - listing it in `uses` (must be introduced by an earlier lesson);
//   - a glossary link [[arch.x]] in the text;
//   - its term or a word form in plain prose (the glossary scan; concepts
//     with `scan: false` are skipped, and code, links and URLs are not prose).
// A lesson introduces only concepts of its own module, each exactly once.
//
// Two exemptions, both only for the prose scan:
//   - the «машина урока» section (plan §3, rule 5): a section whose id is
//     `story` or starts with `story-` (make it with `story()` from
//     shared.ts). It names a historical or modern machine in a sentence or
//     two («ENIAC считал десятичными счётчиками») before module 24 or 25
//     introduces that machine as a concept. Links and `uses` still count
//     there, so a story section cannot [[link]] a concept of a later module;
//   - a concept listed in the lesson's `previews` (shown on a model before
//     the lesson that defines it), which must belong to a later lesson.

import { collectBis, wordRe } from '../../core/lint';
import { conceptLinks, plainText } from '../../core/markdown';
import type { Lesson, QuizItem, Section } from '../../core/types';
import type { ArchConcept } from './concepts';

export interface OrderModule {
  n: number;
  lessons: Lesson[];
}

/** The «машина урока» section: its prose may name machines of later modules. */
export const isStorySection = (s: Pick<Section, 'id'>): boolean => s.id === 'story' || s.id.startsWith('story-');

/** Every order problem of the built modules, one line each. `quiz` resolves bank items referenced by id. */
export function conceptOrderIssues(modules: OrderModule[], concepts: ArchConcept[], quiz: (id: string) => QuizItem | undefined = () => undefined): string[] {
  const issues: string[] = [];
  const byId = new Map<string, ArchConcept>(concepts.map((c) => [c.id, c]));
  const ordered = [...modules].sort((a, b) => a.n - b.n);
  const at = new Map<string, { pos: number; lesson: string }>();
  const pos = new Map<string, number>();
  let i = 0;
  for (const m of ordered)
    for (const l of m.lessons) {
      pos.set(l.id, i);
      for (const id of l.introduces) {
        const c = byId.get(id);
        if (!c) {
          if (id.startsWith('arch.')) issues.push(`${l.id} introduces unknown ${id}`);
          continue;
        }
        if (c.module !== m.n) issues.push(`${l.id} (module ${m.n}) introduces ${id}, which belongs to module ${c.module}`);
        const before = at.get(id);
        if (before) issues.push(`${id} is introduced twice: ${before.lesson} and ${l.id}`);
        else at.set(id, { pos: i, lesson: l.id });
      }
      i++;
    }
  const earlier = (c: ArchConcept, m: number, here: number, same: boolean): boolean => {
    if (c.module < m) return true;
    if (c.module > m) return false;
    const a = at.get(c.id);
    return !!a && (same ? a.pos <= here : a.pos < here);
  };
  const where = (c: ArchConcept) => at.get(c.id)?.lesson ?? `module ${c.module}`;
  const scanned = concepts.filter((c) => c.scan !== false).map((c) => ({ c, ru: wordRe([c.term.ru, ...(c.forms?.ru ?? [])]), en: wordRe([c.term.en, ...(c.forms?.en ?? [])]) }));

  for (const m of ordered)
    for (const l of m.lessons) {
      const here = pos.get(l.id)!;
      for (const u of l.uses) {
        if (!u.startsWith('arch.')) continue;
        const c = byId.get(u);
        if (!c) issues.push(`${l.id} uses unknown ${u}`);
        else if (!earlier(c, m.n, here, false)) issues.push(`${l.id} uses ${u} before ${where(c)}`);
      }
      for (const p of l.previews ?? []) {
        const c = byId.get(p);
        if (!c) issues.push(`${l.id} previews unknown ${p}`);
        else if (earlier(c, m.n, here, true)) issues.push(`${l.id} previews ${p}, which is already introduced`);
      }
      const bank = l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((it) => (typeof it === 'string' ? quiz(it) : it)).filter(Boolean) : []));
      const texts: { path: string; bi: { ru: string; en: string }; story: boolean }[] = [
        ...collectBis({ title: l.title, summary: l.summary }).map((t) => ({ ...t, story: false })),
        ...l.sections.flatMap((s, k) => collectBis(s, `sections[${k}]`).map((t) => ({ ...t, story: isStorySection(s) }))),
        ...collectBis({ bank }).map((t) => ({ ...t, story: false })),
      ];
      for (const t of texts)
        for (const txt of [t.bi.ru, t.bi.en])
          for (const link of conceptLinks(txt)) {
            if (!link.id.startsWith('arch.')) continue;
            const c = byId.get(link.id);
            if (!c) issues.push(`${l.id} ${t.path} links unknown [[${link.id}]]`);
            else if (!earlier(c, m.n, here, true)) issues.push(`${l.id} ${t.path} links [[${link.id}]] before ${where(c)}`);
          }
      const prose = texts.filter((t) => !t.story).map((t) => ({ path: t.path, ru: plainText(t.bi.ru), en: plainText(t.bi.en) }));
      for (const { c, ru, en } of scanned) {
        if (earlier(c, m.n, here, true) || l.previews?.includes(c.id)) continue;
        for (const t of prose) {
          const hit = ru?.exec(t.ru)?.[0] ?? en?.exec(t.en)?.[0];
          if (hit) {
            issues.push(`${l.id} ${t.path}: "${hit}" (${c.id}, introduced in ${where(c)})`);
            break;
          }
        }
      }
    }
  return issues;
}
