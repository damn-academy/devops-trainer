// Module 9 of the origami course (package P5): the lessons are well formed
// (unique ids, concepts introduced before use, sources in both languages),
// the quiz bank answers every quiz section, the exam weights sum to 100 per
// variant with a critical task, the microscope model behaves as the lessons
// say (along the grain fewer fibres cross the fold, thick dry paper across the
// grain cracks, damp paper sets, soaked paper tears), and the Russian prose
// passes the heuristic style linter of STYLE-RU.md.

import { describe, expect, it } from 'vitest';
import { M09_CONCEPTS, M09_EXAMS, M09_EXPLAINERS, M09_LESSONS, M09_MODULE, M09_QUIZ } from '../src/blocks/origami/m09';
import { outcome } from '../src/blocks/origami/m09/microscope';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';

const PRIOR = new Set(['origami.crease', 'origami.valley']);

describe('origami module 9', () => {
  it('has unique lesson ids listed in the module, in order', () => {
    const ids = M09_LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(M09_MODULE.lessons).toEqual(ids);
    expect(M09_MODULE.exam).toBe('origami.exam.m09');
  });

  it('introduces every concept of the module exactly once and uses only what came before', () => {
    const known = new Set(PRIOR);
    const introduced: string[] = [];
    for (const l of M09_LESSONS) {
      for (const u of l.uses) expect(known.has(u), `${l.id} uses ${u} before it is introduced`).toBe(true);
      for (const c of l.introduces) { known.add(c); introduced.push(c); }
    }
    expect(introduced.sort()).toEqual(M09_CONCEPTS.map((c) => c.id).sort());
    for (const c of M09_CONCEPTS) expect(M09_LESSONS.find((l) => l.id === c.introducedIn)?.introduces).toContain(c.id);
  });

  it('cites sources in both languages in every lesson', () => {
    for (const l of M09_LESSONS) {
      expect(l.sources.en.length, l.id).toBeGreaterThan(0);
      expect(l.sources.ru.length, l.id).toBeGreaterThan(0);
    }
  });

  it('finds every quiz item a section names in the bank', () => {
    const bank = new Set(M09_QUIZ.map((q) => q.id));
    expect(bank.size).toBe(M09_QUIZ.length);
    for (const l of M09_LESSONS) for (const s of l.sections) if (s.kind === 'quiz') for (const it of s.items) if (typeof it === 'string') expect(bank.has(it), `${l.id}: ${it}`).toBe(true);
  });

  it('closes with a quiz of 4–6 items of at least two kinds', () => {
    const fin = M09_LESSONS[M09_LESSONS.length - 1];
    const q = fin.sections.find((s) => s.kind === 'quiz');
    expect(q && q.kind === 'quiz').toBe(true);
    if (!q || q.kind !== 'quiz') return;
    const items = q.items.map((id) => M09_QUIZ.find((x) => x.id === id)!);
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((i) => i.kind)).size).toBeGreaterThanOrEqual(2);
  });

  it('has an exam whose pools weigh 100, with a critical pool and two variants each', () => {
    const [exam] = M09_EXAMS;
    expect(exam.pass).toBe(0.7);
    const pools = new Map<string, number[]>();
    for (const t of exam.tasks) pools.set(t.pool ?? t.id, [...(pools.get(t.pool ?? t.id) ?? []), t.weight]);
    let sum = 0;
    for (const [pool, ws] of pools) {
      expect(new Set(ws).size, pool).toBe(1);
      expect(ws.length, pool).toBeGreaterThanOrEqual(2);
      sum += ws[0];
    }
    expect(sum).toBe(100);
    expect(exam.tasks.some((t) => t.critical)).toBe(true);
  });

  it('registers the microscope model for the origami block', () => {
    expect(M09_EXPLAINERS.map((e) => e.id)).toEqual(['origami.paper-microscope']);
    expect(M09_EXPLAINERS[0].block).toBe('origami');
  });

  it('folds along the grain through fewer fibres than across it', () => {
    for (const paper of ['kami', 'tant', 'elephant']) {
      const along = outcome({ dir: 'along', paper, wet: false });
      const across = outcome({ dir: 'across', paper, wet: false });
      expect(along.crossing, paper).toBeLessThan(across.crossing / 2);
    }
  });

  it('cracks thick dry paper across the grain and keeps a clean crease along it', () => {
    expect(outcome({ dir: 'across', paper: 'elephant', wet: false }).verdict).toBe('cracked');
    expect(outcome({ dir: 'along', paper: 'kami', wet: false }).verdict).toBe('crisp');
  });

  it('lets damp paper set and soaked paper tear', () => {
    const damp = outcome({ dir: 'across', paper: 'elephant', wet: true, water: 'damp' });
    const dry = outcome({ dir: 'across', paper: 'elephant', wet: true, water: 'dry' });
    expect(damp.verdict).toBe('soft-set');
    expect(damp.broken).toBeLessThan(dry.broken / 4);
    expect(outcome({ dir: 'across', paper: 'elephant', wet: true, water: 'soaked' }).verdict).toBe('torn');
  });

  it('keeps the Russian prose clear of calques', () => {
    const strings: string[] = [];
    const walk = (x: unknown) => {
      if (!x || typeof x !== 'object') return;
      if ('ru' in (x as Record<string, unknown>) && typeof (x as { ru: unknown }).ru === 'string') strings.push((x as { ru: string }).ru);
      for (const v of Object.values(x as Record<string, unknown>)) walk(v);
    };
    walk(M09_LESSONS);
    walk(M09_QUIZ);
    walk(M09_EXAMS);
    const findings = strings.flatMap((s) => (lintRuStyle(s) as { sentence: string; rules: string[] }[]).filter((f) => f.rules.includes('calque')).map((f) => f.sentence));
    expect(findings).toEqual([]);
    for (const s of strings) {
      expect(s, s).not.toMatch(/\bмолча\b/i);
      expect(s, s).not.toMatch(/\bпротив\b/i);
    }
  });
});
