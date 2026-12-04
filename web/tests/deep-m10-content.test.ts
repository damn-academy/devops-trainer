// Module 10 «Цепочка поставок образов» of the course `deep`: the structure
// (six theory lessons with practice inline, two practice lessons without
// hints that give the answer, the final lesson), the module exam (every task
// in a pool of two, weights, the linter), the presenter layer (every note on
// an existing section), the living models of the module and the reference
// solutions (one for every lab, goals in the lab's order).

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Section } from '../src/core/types';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { DEEP_EXAMS, DEEP_LESSONS, DEEP_MODULES } from '../src/blocks/deep';
import { M10_LESSONS, M10_MODULE, M10_PRACTICE, M10_THEORY } from '../src/blocks/deep/m10';
import { M10_CONCEPTS } from '../src/blocks/deep/m10/concepts';
import { EXAM_LAB } from '../src/blocks/deep/m10/exam';
import { PRESENTER } from '../src/blocks/deep/m10/presenter';
import { M10_SCENES } from '../src/blocks/deep/m10/explainers';
import { runChain } from '../src/blocks/deep/m10/explainers/chain';
import { runStore } from '../src/blocks/deep/m10/explainers/store';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import type { DeepLabProps } from '../src/blocks/deep/lab';
import { SOL_M10 } from './deep-sol-m10';

function labsOf(s: Section): DeepLabProps[] {
  if (s.kind !== 'widget') return [];
  const p = s.props as Record<string, unknown>;
  if (s.widget === 'deep.step') return [p.lab as DeepLabProps];
  if (s.widget === 'linux.lab') return [p as unknown as DeepLabProps];
  return [];
}

describe('deep, module 10: the image supply chain', () => {
  it('lists the module after module 1: six theory lessons, two practice lessons, the final lesson', () => {
    expect(DEEP_MODULES).toContain(M10_MODULE);
    expect(M10_MODULE.lessons).toEqual([
      'deep.oci-image', 'deep.registry-tags', 'deep.multiarch', 'deep.signing', 'deep.attestations', 'deep.image-policy',
      'deep.m10.lab-release', 'deep.m10.lab-incident', 'deep.m10.final',
    ]);
    for (const id of M10_MODULE.lessons) expect(registry.lessons.has(id), id).toBe(true);
    expect(M10_THEORY.every((l) => l.sections.some((s) => s.kind === 'quiz'))).toBe(true);
  });

  it('introduces its concepts in its own lessons, each once', () => {
    const ids = M10_CONCEPTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of M10_CONCEPTS) {
      expect(M10_MODULE.lessons, c.id).toContain(c.introducedIn);
      expect(DEEP_CONCEPTS.filter((x) => x.id === c.id)).toHaveLength(1);
    }
  });

  it('gives every lesson its practice on a lab machine of the module', () => {
    for (const l of [...M10_THEORY, ...M10_PRACTICE]) {
      const labs = l.sections.flatMap(labsOf);
      expect(labs.length, l.id).toBeGreaterThan(0);
      for (const lab of labs) expect(lab.machines[0].setup, `${l.id}: ${lab.id}`).toContain('lab-oci up');
    }
  });

  it('gives the practice labs no hint and no chip that holds the answer', () => {
    for (const l of M10_PRACTICE) for (const lab of l.sections.flatMap(labsOf)) {
      for (const g of lab.tasks) {
        expect(g.hints, `${lab.id}/${g.id}`).toBeUndefined();
        expect((g as { chips?: unknown }).chips, `${lab.id}/${g.id}`).toBeUndefined();
      }
    }
  });

  it('has a module exam of pooled tasks, weights that add up to 100 and two variants at least', () => {
    const exam = DEEP_EXAMS.find((e) => e.id === M10_MODULE.exam)!;
    expect(exam).toBeTruthy();
    expect(lintExam(exam)).toEqual([]);
    const pools = new Map<string, number>();
    for (const t of exam.tasks) if (t.pool) pools.set(t.pool, (pools.get(t.pool) ?? 0) + 1);
    for (const [p, n] of pools) expect(n, p).toBeGreaterThanOrEqual(2);
    expect(exam.tasks.filter((t) => !t.pool).every((t) => t.beyond)).toBe(true);
    const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => pickTasks(exam, seed).map((t) => t.id).join(',')));
    expect(variants.size).toBeGreaterThan(1);
    for (const seed of ['a', 'b', 'c']) expect(pickTasks(exam, seed).reduce((n, t) => n + t.weight, 0)).toBe(100);
    const final = DEEP_LESSONS.find((l) => l.id === 'deep.m10.final')!;
    expect(JSON.stringify(final.sections)).toContain(`#/exam/${exam.id}`);
  });

  it('puts every presenter note on a section that exists', () => {
    for (const [lesson, notes] of Object.entries(PRESENTER)) {
      const l = M10_LESSONS.find((x) => x.id === lesson);
      expect(l, lesson).toBeTruthy();
      const ids = new Set(l!.sections.map((s) => s.id));
      for (const id of Object.keys(notes)) expect(ids.has(id), `${lesson}/${id}`).toBe(true);
    }
    for (const l of M10_LESSONS) expect(l.sections.filter((s) => s.presenter?.minutes).length, l.id).toBeGreaterThan(1);
  });

  it('registers its living models and shows them in the lessons', () => {
    const used = M10_LESSONS.flatMap((l) => l.sections).filter((s) => s.kind === 'explainer').map((s) => (s as { explainer: string }).explainer);
    expect(used.sort()).toEqual(M10_SCENES.map((s) => s.id).sort());
    for (const s of M10_SCENES) expect(registry.explainers.has(s.id), s.id).toBe(true);
  });

  it('runs the hash avalanche: a byte climbs to the image name, a tag move changes no fingerprint, a swapped layer is refused', () => {
    const start = runChain('app', new Set())[0].state;
    const app = runChain('app', new Set()).at(-1)!.state;
    expect(app.fp.app).not.toBe(start.fp.app);
    expect(app.fp.base).toBe(start.fp.base);
    expect(app.fp.manifest).not.toBe(start.fp.manifest);
    expect(app.sealed).toBe(false);
    const cfg = runChain('config', new Set()).at(-1)!.state;
    expect(cfg.fp.app).toBe(start.fp.app);
    expect(cfg.fp.config).not.toBe(start.fp.config);
    const tag = runChain('tag', new Set()).at(-1)!.state;
    expect(tag.fp).toEqual(start.fp);
    expect(tag.sealed).toBe(true);
    expect(runChain('app', new Set(['swap'])).at(-1)!.state.pull).toBe('refused');
  });

  it('runs the warehouse: by tag the node gets the new build, by digest the signed one, after the collector nothing', () => {
    expect(runStore(1, true, 'tag', new Set()).at(-1)!.state.running).not.toBe(runStore(0, false, 'tag', new Set())[0].state.running);
    const byDigest = runStore(2, true, 'digest', new Set()).at(-1)!.state;
    expect(byDigest.lists.find((l) => l.id === byDigest.running)!.signed).toBe(true);
    expect(runStore(1, true, 'digest', new Set(['gc'])).at(-1)!.state.pull).toBe('missing');
  });

  it('has a reference solution for every lab of the module, its goals in the lab’s order', () => {
    const labs = new Map<string, DeepLabProps>();
    for (const l of M10_LESSONS) for (const lab of l.sections.flatMap(labsOf)) labs.set(lab.id, lab);
    labs.set(EXAM_LAB.id, EXAM_LAB as DeepLabProps);
    expect([...labs.keys()].sort()).toEqual(Object.keys(SOL_M10).sort());
    for (const [id, lab] of labs) expect(SOL_M10[id].map((s) => s.goal), id).toEqual(lab.tasks.map((g) => g.id));
  });
});
