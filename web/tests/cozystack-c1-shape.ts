// Shape checks shared by the module tests of «Cozystack для команд приложений»
// (cozystack-c1-mN.test.ts), after cozystack-c0-shape.ts: every lesson is
// bilingual with sources, a lab lesson shows its lab, the final lesson carries
// the module test of six to eight items of at least four kinds, every concept
// is introduced by a lesson of the module, and the Russian text passes the
// style linter and the owner's dictionary.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { Bi } from '../src/core/i18n';
import type { Concept, Lesson, QuizItem } from '../src/core/types';

/** Every Russian string of the lessons, quiz items and concepts, with code fences and inline code removed. */
export function ruStrings(lessons: Lesson[], bank: QuizItem[], concepts: Concept[]): { where: string; ru: string }[] {
  const out: { where: string; ru: string }[] = [];
  const add = (where: string, b: Bi | string | undefined) => {
    if (b && typeof b !== 'string' && b.ru) out.push({ where, ru: b.ru.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, 'код') });
  };
  for (const l of lessons) {
    add(`${l.id} title`, l.title);
    add(`${l.id} summary`, l.summary);
    for (const s of l.sections) {
      if (s.kind === 'text' || s.kind === 'callout') add(`${l.id} § ${s.id}`, s.body);
      if (s.kind === 'callout') add(`${l.id} § ${s.id} title`, s.title);
    }
  }
  for (const q of bank) {
    add(`${q.id} prompt`, q.prompt);
    add(`${q.id} explain`, q.explain);
    if (q.kind === 'mcq' || q.kind === 'multi') for (const o of q.options) { add(`${q.id}.${o.id}`, o.text as Bi); add(`${q.id}.${o.id} why`, o.why); }
    if (q.kind === 'order') for (const s of q.steps) add(`${q.id}.${s.id}`, s.text as Bi);
    if (q.kind === 'match') for (const p of q.pairs) { add(`${q.id}.${p.id} left`, p.left as Bi); add(`${q.id}.${p.id} right`, p.right as Bi); }
    if (q.kind === 'bugfind') for (const [n, w] of Object.entries(q.why)) add(`${q.id} line ${n}`, w);
    if (q.kind === 'fill-command') for (const m of q.misconceptions ?? []) add(`${q.id} misconception`, m.why);
  }
  for (const c of concepts) { add(`${c.id} term`, c.term); add(`${c.id} short`, c.short); }
  return out;
}

// The owner's dictionary (STYLE-RU.md and the global rules): forms that must not appear.
export const FORBIDDEN: [RegExp, string][] = [
  [/(^|[^а-яё])молча/i, '«молча» about programs'],
  [/(^|[^а-яё])против([^а-яё]|$)/i, '«против» for a comparison'],
  [/плоскост[ьи] управления|управляющ\w+ плоскост/i, 'control plane stays in English'],
  [/сервер\w* API/i, '«API-сервер», never «сервер API»'],
  [/планировщик/i, '«скедулер», not «планировщик»'],
  [/выпуск/i, '«версия», not «выпуск»'],
  [/(^|[^а-яё])(реально|по-настоящему|конкретно|ровно|по сути)([^а-яё]|$)/i, 'filler word'],
  [/облак[оа] Cozystack|Cozystack\s*—\s*облако/i, 'Cozystack is a platform for building clouds'],
  [/\d (ГиБ|МиБ|ГБ|МБ|мин|секунд|с\b|мс\b|процессор)/, 'a non-breaking space between a number and its unit'],
  // The caption of a Markdown image is a title in straight quotes by the syntax (core/markdown-image.ts).
  [/(?<!\.(?:png|jpg|gif|webp|mp4|webm) )"[а-яё]/i, '«ёлочки», not straight quotes'],
];

/** What differs between the courses of the line: the block, the id prefixes and the lab registry. */
export interface CourseShape { block: string; quizPrefix: string; labPrefix: string; labs: Record<string, unknown> }

export const C1_SHAPE: CourseShape = { block: 'cozystack-app-teams', quizPrefix: 'cozy.q.c1-', labPrefix: 'c1.', labs: C1_LABS };

export function checkModule(name: string, lessons: Lesson[], concepts: Concept[], bank: QuizItem[], labs: Record<string, string>, finalId: string, pendingLabs: readonly string[] = []) {
  checkCourseModule(C1_SHAPE, name, lessons, concepts, bank, labs, finalId, pendingLabs);
}

/** The module shape checks for any course of the line (C1, C2). */
export function checkCourseModule(course: CourseShape, name: string, lessons: Lesson[], concepts: Concept[], bank: QuizItem[], labs: Record<string, string>, finalId: string, pendingLabs: readonly string[] = []) {
  const REGISTRY = course.labs;
  describe(name, () => {
    const ids = new Set(bank.map((q) => q.id));

    it('has bilingual lessons with sources and a verified version', () => {
      for (const l of lessons) {
        expect(l.id.startsWith(`${course.block}.`), l.id).toBe(true);
        expect(l.block, l.id).toBe(course.block);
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

    it('gives every theory lesson at least two practice stops', () => {
      for (const l of lessons.filter((x) => !x.sections.some((s) => s.kind === 'widget') && x.id !== finalId)) {
        expect(l.sections.filter((s) => s.kind === 'quiz').length, `${l.id}: practice`).toBeGreaterThanOrEqual(2);
      }
    });

    it('shows its lab in every lab lesson, and the lab is registered or pending', () => {
      for (const [lesson, lab] of Object.entries(labs)) {
        const l = lessons.find((x) => x.id === lesson)!;
        expect(l, lesson).toBeTruthy();
        const w = l.sections.find((s) => s.kind === 'widget' && s.widget === 'cozystack.lab');
        expect(w && w.kind === 'widget' && (w.props as { lab: string }).lab, lesson).toBe(lab);
        expect(lab.startsWith(course.labPrefix), lab).toBe(true);
        expect(lab in REGISTRY || pendingLabs.includes(lab), `${lab} is neither registered nor pending`).toBe(true);
        const after = l.sections.slice(l.sections.indexOf(w!) + 1);
        expect(after.some((s) => s.kind === 'text'), `${lesson}: a text after the lab`).toBe(true);
      }
      for (const lab of pendingLabs) expect(lab in REGISTRY, `${lab} is registered: remove it from the pending list`).toBe(false);
    });

    it('ends with a module test of 6–8 items of at least four kinds, with an application item', () => {
      const l = lessons.at(-1)!;
      expect(l.id).toBe(finalId);
      const items = l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items : [])).map((it) => (typeof it === 'string' ? bank.find((q) => q.id === it)! : it));
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.length).toBeLessThanOrEqual(8);
      expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(4);
      expect(items.some((q) => q.kind === 'bugfind' || q.kind === 'predict-output' || q.kind === 'fill-command')).toBe(true);
      expect(items.some((q) => /```/.test(q.prompt.ru)), 'an item on real output').toBe(true);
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
        expect(q.id.startsWith(course.quizPrefix), q.id).toBe(true);
        if (q.kind === 'mcq' || q.kind === 'multi') for (const o of q.options) if (!o.correct) expect(o.why, `${q.id}.${o.id}`).toBeTruthy();
        // The engine's task guide tells the learner to mark every correct answer; the prompt does not repeat it,
        // so the instruction appears once in both languages (re-check 24.12.2026, Н-12; tests/cozystack-select-all-once.test.ts).
        if (q.kind === 'multi') for (const lang of ['ru', 'en'] as const) expect(q.prompt[lang], q.id).not.toMatch(/select all|mark all|отметьте все|выберите все/i);
      }
    });

    it('has Russian text with no style findings and no forbidden forms', () => {
      const findings: string[] = [];
      for (const { where, ru } of ruStrings(lessons, bank, concepts)) {
        for (const x of lintRuStyle(ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
        for (const [re, rule] of FORBIDDEN) if (re.test(ru)) findings.push(`${where}: ${rule}: ${ru.match(re)![0]}`);
        const yo = ru.match(/(^|[^а-яё])(еще|ее|все равно|расчет|отчет|счет|учет|черт|пришел|нашел|ушел|прошел)(?=[^а-яё]|$)/i);
        if (yo) findings.push(`${where}: ё is missing: ${yo[2]}`);
      }
      expect(findings).toEqual([]);
    });
  });
}

/** The name module 1 and 2 tests were written against. */
export const checkC1Module = checkModule;
