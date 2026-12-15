// Shape checks shared by the module tests of «Cozystack для команд приложений»
// (cozystack-c1-mN.test.ts), after cozystack-c0-shape.ts: every lesson is
// bilingual with sources, a lab lesson shows its lab (a lab id still in the
// test's pending list may be unregistered), the final lesson carries a module
// test of six to eight items of at least four kinds, and every concept is
// introduced by a lesson of the module.

import { describe, expect, it } from 'vitest';
import type { Concept, Lesson, QuizItem } from '../src/core/types';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';

export function checkC1Module(name: string, lessons: Lesson[], concepts: Concept[], bank: QuizItem[], labs: Record<string, string>, finalId: string, pendingLabs: readonly string[] = []) {
  describe(name, () => {
    const ids = new Set(bank.map((q) => q.id));

    it('has bilingual lessons with sources and a verified version', () => {
      for (const l of lessons) {
        expect(l.block, l.id).toBe('cozystack-app-teams');
        expect(l.id.startsWith('cozystack-app-teams.'), l.id).toBe(true);
        expect(l.title.ru && l.title.en, l.id).toBeTruthy();
        expect(l.summary?.ru && l.summary?.en, l.id).toBeTruthy();
        expect(l.sources.en.length, l.id).toBeGreaterThan(0);
        expect(l.sources.ru.length, l.id).toBeGreaterThan(0);
        expect(l.verifiedVersion, l.id).toBe('Cozystack 1.8.0');
        for (const s of l.sections) {
          if (s.kind === 'text' || s.kind === 'callout') {
            expect(s.body.ru.trim(), `${l.id} § ${s.id}`).not.toBe('');
            expect(s.body.en.trim(), `${l.id} § ${s.id}`).not.toBe('');
          }
          if (s.kind === 'quiz') for (const it of s.items) if (typeof it === 'string') expect(ids.has(it), `${l.id} § ${s.id}: ${it}`).toBe(true);
        }
      }
    });

    it('shows its lab in every lab lesson, registered or pending', () => {
      for (const [lesson, lab] of Object.entries(labs)) {
        const l = lessons.find((x) => x.id === lesson)!;
        expect(l, lesson).toBeTruthy();
        const w = l.sections.find((s) => s.kind === 'widget' && s.widget === 'cozystack.lab');
        expect(w && w.kind === 'widget' && (w.props as { lab: string }).lab, lesson).toBe(lab);
        expect(lab in C1_LABS || pendingLabs.includes(lab), `${lab} is neither registered nor pending`).toBe(true);
        const after = l.sections.slice(l.sections.indexOf(w!) + 1);
        expect(after.some((s) => s.kind === 'text'), `${lesson}: a text after the lab`).toBe(true);
      }
    });

    it('ends with a module test of 6–8 items of at least four kinds', () => {
      const l = lessons.at(-1)!;
      expect(l.id).toBe(finalId);
      const items = l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items : [])).map((it) => (typeof it === 'string' ? bank.find((q) => q.id === it)! : it));
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.length).toBeLessThanOrEqual(8);
      expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(4);
      expect(items.some((q) => q.kind === 'bugfind' || q.kind === 'predict-output' || q.kind === 'fill-command')).toBe(true);
      for (const q of items) expect(q.explain || ('options' in q && q.options.some((o) => o.why)) || q.kind === 'bugfind', `${q.id}: explanation`).toBeTruthy();
    });

    it('introduces every concept in an existing lesson of the module', () => {
      for (const c of concepts) {
        const l = lessons.find((x) => x.id === c.introducedIn);
        expect(l, c.id).toBeTruthy();
        expect(l!.introduces, c.id).toContain(c.id);
        expect(c.short.ru && c.short.en, c.id).toBeTruthy();
      }
      for (const l of lessons) for (const c of l.introduces) expect(concepts.some((x) => x.id === c), `${l.id} introduces ${c}`).toBe(true);
    });

    it('gives every distractor a reason and every quiz id the course prefix', () => {
      for (const q of bank) {
        expect(q.id.startsWith('cozy.q.c1-'), q.id).toBe(true);
        if (q.kind === 'mcq' || q.kind === 'multi') for (const o of q.options) if (!o.correct) expect(o.why, `${q.id}.${o.id}`).toBeTruthy();
      }
    });
  });
}
