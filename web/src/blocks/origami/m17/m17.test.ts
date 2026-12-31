// Structure, quiz and exam rules and the Russian style of module 17
// «Оригами в инженерии» (plan §7 and §8, REVIEW-CRITERIA).

import { describe, expect, it } from 'vitest';
import type { Bi } from '../../../core/i18n';
import type { QuizItem, Section } from '../../../core/types';
import { lintRuStyle } from '../../../../scripts/lint-ru-style.mjs';
import { M17_CONCEPTS, M17_EXAMS, M17_EXPLAINERS, M17_LESSONS, M17_MODULE, M17_QUIZ } from './index';

const PLAN: [string, number][] = [
  ['origami.deployables', 30], ['origami.miura-space', 25], ['origami.telescopes', 25], ['origami.stents', 25],
  ['origami.airbags', 20], ['origami.dna', 30], ['origami.robots', 25], ['origami.metamaterials', 25], ['origami.m17.final', 15],
];
const EARLIER = new Set(['origami.miura-ori', 'origami.rigid-origami', 'origami.yoshimura-pattern', 'origami.maekawa', 'origami.mv-assignment', 'origami.pleat', 'origami.tessellation', 'origami.tree', 'origami.crease-pattern', 'origami.molecule', 'origami.collapse', 'origami.waterbomb-base', 'origami.waterbomb-tessellation', 'origami.mountain', 'origami.valley', 'origami.mechanism-hinge']);

const bis = (s: Section): Bi[] => {
  const out: Bi[] = [];
  const any = s as unknown as Record<string, unknown>;
  for (const k of ['body', 'howto', 'caption']) if (any[k] && typeof any[k] === 'object') out.push(any[k] as Bi);
  return out;
};
const quizBis = (q: QuizItem): Bi[] => {
  const any = q as unknown as Record<string, unknown>;
  const out: Bi[] = [q.prompt];
  if (any.explain) out.push(any.explain as Bi);
  for (const o of (any.options as { text: Bi; why?: Bi }[] | undefined) ?? []) { out.push(o.text); if (o.why) out.push(o.why); }
  for (const s of (any.steps as { text: Bi }[] | undefined) ?? []) out.push(s.text);
  for (const p of (any.pairs as { left: Bi; right: Bi }[] | undefined) ?? []) out.push(p.left, p.right);
  return out;
};

describe('module 17 «Оригами в инженерии»', () => {
  it('has the lessons and minutes of the plan, in order, and a module exam', () => {
    expect(M17_LESSONS.map((l) => [l.id, l.minutes])).toEqual(PLAN);
    expect(M17_MODULE.lessons).toEqual(PLAN.map(([id]) => id));
    expect(M17_MODULE.exam).toBe('origami.exam.m17');
    for (const l of M17_LESSONS) expect(l.block).toBe('origami');
  });

  it('introduces each of its six concepts in exactly one lesson and uses only known ones', () => {
    const ids = M17_CONCEPTS.map((c) => c.id).sort();
    expect(ids).toEqual(['origami.deployable-structure', 'origami.dna-origami', 'origami.kresling', 'origami.metamaterial', 'origami.self-folding', 'origami.stent']);
    for (const c of M17_CONCEPTS) {
      const by = M17_LESSONS.filter((l) => l.introduces.includes(c.id));
      expect(by.map((l) => l.id), c.id).toEqual([c.introducedIn]);
    }
    const seen = new Set(EARLIER);
    for (const l of M17_LESSONS) {
      for (const id of l.introduces) seen.add(id);
      for (const id of l.uses) expect(seen.has(id), `${l.id} uses ${id} before it is introduced`).toBe(true);
    }
  });

  it('gives every lesson sources in both languages and complete text in both languages', () => {
    for (const l of M17_LESSONS) {
      expect(l.sources?.ru.length, l.id).toBeGreaterThan(0);
      expect(l.sources?.en.length, l.id).toBeGreaterThan(0);
      for (const s of l.sections) for (const b of bis(s)) {
        expect(b.ru.trim().length, `${l.id}/${s.id} ru`).toBeGreaterThan(0);
        expect(b.en.trim().length, `${l.id}/${s.id} en`).toBeGreaterThan(0);
        expect(/[А-Яа-яЁё]/.test(b.en), `${l.id}/${s.id}: Cyrillic in English`).toBe(false);
      }
    }
  });

  it('places every living model with a lead and a how-to panel, and every quiz item exists', () => {
    const ex = new Set(M17_EXPLAINERS.map((e) => e.id));
    const bank = new Set(M17_QUIZ.map((q) => q.id));
    let models = 0;
    for (const l of M17_LESSONS) l.sections.forEach((s, i) => {
      if (s.kind === 'explainer') {
        models++;
        expect(ex.has(s.explainer), s.explainer).toBe(true);
        expect(s.howto, s.id).toBeTruthy();
        expect(l.sections[i - 1]?.kind, `${l.id}: a lead before ${s.id}`).toBe('text');
      }
      if (s.kind === 'quiz') for (const id of s.items) expect(typeof id === 'string' && bank.has(id), String(id)).toBe(true);
    });
    expect(models).toBe(8);
  });

  it('has a module quiz of 4–6 items of at least two kinds', () => {
    const final = M17_LESSONS.find((l) => l.id === 'origami.m17.final')!;
    const q = final.sections.find((s) => s.kind === 'quiz');
    const items = q && q.kind === 'quiz' ? q.items.map((id) => (typeof id === 'string' ? M17_QUIZ.find((x) => x.id === id)! : id)) : [];
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((x) => x.kind)).size).toBeGreaterThanOrEqual(2);
  });

  it('builds the exam by the rules: 100 points per variant, pass 0.7, a critical task, beyond ≥ 10 %, explain with key points', () => {
    const [exam] = M17_EXAMS;
    expect(exam.pass).toBe(0.7);
    const pools = new Map<string, number[]>();
    for (const t of exam.tasks) { const k = t.pool ?? t.id; pools.set(k, [...(pools.get(k) ?? []), t.weight]); }
    for (const [k, ws] of pools) expect(new Set(ws).size, `pool ${k} weights`).toBe(1);
    const total = [...pools.values()].reduce((a, ws) => a + ws[0], 0);
    expect(total).toBe(100);
    expect(exam.tasks.some((t) => t.critical)).toBe(true);
    expect([...pools.values()].some((ws) => ws.length > 1)).toBe(true);
    const beyond = exam.tasks.filter((t) => t.beyond).reduce((a, t) => a + t.weight, 0);
    expect(beyond).toBeGreaterThanOrEqual(10);
    expect(exam.explain?.length).toBeGreaterThan(0);
    for (const e of exam.explain ?? []) expect(e.keyPoints.length).toBeGreaterThanOrEqual(2);
    for (const t of exam.tasks) if (t.kind === 'quiz' && t.item.kind === 'mcq') expect(t.item.options.filter((o) => o.correct).length, t.id).toBe(1);
  });

  it('writes Russian by the style rules: the linter, ё in «её», a no-break space between a number and its unit', () => {
    const texts: [string, string][] = [];
    for (const l of M17_LESSONS) {
      texts.push([`${l.id}/title`, l.title.ru], [`${l.id}/summary`, l.summary?.ru ?? '']);
      for (const s of l.sections) for (const b of bis(s)) texts.push([`${l.id}/${s.id}`, b.ru]);
    }
    for (const q of [...M17_QUIZ, ...M17_EXAMS.flatMap((e) => e.tasks.flatMap((t) => (t.kind === 'quiz' ? [t.item] : [])))]) for (const b of quizBis(q)) texts.push([q.id, b.ru]);
    for (const e of M17_EXAMS) { texts.push([e.id, e.intro.ru]); if (e.story) texts.push([e.id, e.story.ru]); for (const x of e.explain ?? []) texts.push([x.id, x.prompt.ru], ...x.keyPoints.map((k) => [x.id, k.ru] as [string, string])); }
    for (const c of M17_CONCEPTS) texts.push([c.id, c.short.ru]);
    const findings: string[] = [];
    for (const [where, s] of texts) {
      for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
      if (/(^|[^а-яё])молча|\sпротив\s/i.test(s)) findings.push(`${where}: banned word`);
      if (/\d (м|см|мм|нм|°C|%|В|А|ч|мин|с)(?![а-яё])/.test(s)) findings.push(`${where}: a plain space before a unit: ${s.match(/\d (м|см|мм|нм|°C|%|В|А|ч|мин|с)(?![а-яё])/)?.[0]}`);
      if (/\bее\b|\bеще\b|\bвсе же\b/.test(s)) findings.push(`${where}: е instead of ё`);
      if (/"/.test(s)) findings.push(`${where}: straight quotes`);
    }
    expect(findings).toEqual([]);
  });
});
