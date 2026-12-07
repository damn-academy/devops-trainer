// @vitest-environment jsdom
// Module 5 of the course `deep`: the trainer lessons and homework labs, the
// reference solutions of every real-machine lab, the simulator setups of the
// trainer, and the living model deep.gateway («Розетки Gateway»).

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { setLang } from '../src/core/i18n';
import type { Section } from '../src/core/types';
import { DEEP_LESSONS, DEEP_MODULES } from '../src/blocks/deep';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { M05_LESSONS, M05_MODULE, M05_PRACTICE, M05_THEORY } from '../src/blocks/deep/m05';
import { EXAM_LAB } from '../src/blocks/deep/m05/exam';
import type { DeepLabProps } from '../src/blocks/deep/lab';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import { explainers } from '../src/blocks/deep/explainers';
import { gatewayRun, gatewayScene, gatewayStatus } from '../src/blocks/deep/explainers/m05-gateway';
import type { Params } from '../src/blocks/deep/explainers/kit';
import { SOL_M05 } from './deep-sol-m05';
import { SIM_SOLUTIONS } from './deep-m05-sim.test';

function labOf(s: Section): DeepLabProps | null {
  if (s.kind !== 'widget') return null;
  const p = s.props as Record<string, unknown>;
  return (s.widget === 'deep.step' ? p.lab : s.widget === 'linux.lab' ? p : null) as DeepLabProps | null;
}

describe('module 5: one course module', () => {
  const all = M05_LESSONS;

  // The kernel's namespace and the cgroup controller of module 1 share words
  // with the Kubernetes namespace and controller of module 3. A lesson at the
  // Kubernetes layer (one that works in the cluster simulator) must not link
  // the kernel ones, and every concept a lesson uses must come from a module
  // before it or from an earlier lesson of its own module.
  it('links only concepts introduced before it, and no kernel namespace or cgroup controller in the cluster lessons', () => {
    const KERNEL = ['deep.namespace', 'deep.controller'];
    const at = new Map(DEEP_LESSONS.map((l, i) => [l.id, i]));
    const moduleOf = new Map(DEEP_MODULES.flatMap((m, i) => m.lessons.map((id) => [id, i] as const)));
    for (const l of DEEP_LESSONS) {
      const links = [...JSON.stringify(l.sections).matchAll(/\[\[(deep\.[a-z0-9-]+)/g)].map((m) => m[1]);
      const used = new Set([...l.uses, ...links]);
      for (const id of used) {
        const c = DEEP_CONCEPTS.find((x) => x.id === id);
        expect(c, `${l.id}: unknown concept ${id}`).toBeDefined();
        const from = c!.introducedIn;
        const ok = (moduleOf.get(from) ?? -1) < (moduleOf.get(l.id) ?? -1) || at.get(from)! <= at.get(l.id)!;
        expect(ok, `${l.id} uses ${id}, introduced later in ${from}`).toBe(true);
      }
      // Module 5's own rule; module 6 (CSI) links the mount namespace on purpose.
      const cluster = all.some((x) => x.id === l.id) && l.sections.some((s) => s.kind === 'terminal' && s.machine === 'sim');
      if (cluster) for (const id of KERNEL) expect(used.has(id), `${l.id} works in the cluster and links the kernel concept ${id}`).toBe(false);
    }
  });

  it('is a module of the course deep: theory, practice lessons, the final lesson, the exam', () => {
    expect(DEEP_MODULES).toContain(M05_MODULE);
    expect(M05_MODULE.title.ru).toMatch(/^Модуль 5\. /);
    expect(M05_MODULE.lessons).toEqual([...M05_THEORY, ...M05_PRACTICE].map((l) => l.id).concat('deep.m05.final'));
    for (const l of all) expect(registry.lessons.get(l.id)?.block, l.id).toBe('deep');
    for (const l of M05_PRACTICE) expect(l.id).toMatch(/^deep\.m05\.lab-[a-z]+$/);
  });

  it('practises every goal of a theory lesson inline, on one machine per lesson', () => {
    for (const l of M05_THEORY) {
      const labs = l.sections.flatMap((s) => (s.kind === 'widget' && s.widget === 'deep.step' ? [s.props as { lab: DeepLabProps; tasks: string[] }] : []));
      if (!labs.length) continue;
      expect(new Set(labs.map((x) => x.lab.id)).size, l.id).toBe(1);
      const done = new Set(labs.flatMap((x) => x.tasks));
      for (const g of labs[0].lab.tasks) expect(done.has(g.id), `${l.id}: goal ${g.id} has no step`).toBe(true);
    }
  });

  it('links every practice lesson back to its theory lesson and gives it a machine or a cluster', () => {
    for (const l of M05_PRACTICE) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && registry.lessons.has(back), `${l.id} → ${back}`).toBe(true);
      expect(l.sections.some((s) => s.kind === 'terminal' || (s.kind === 'widget' && s.widget === 'linux.lab')), l.id).toBe(true);
    }
  });

  it('ends with the module quiz and a module exam that passes the exam linter', () => {
    const final = all.at(-1)!;
    expect(final.id).toBe('deep.m05.final');
    const quiz = final.sections.find((s) => s.kind === 'quiz');
    const items = quiz && quiz.kind === 'quiz' ? quiz.items.map((x) => registry.quiz.get(typeof x === 'string' ? x : x.id)!) : [];
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
    expect(items.some((q) => ['fill-command', 'predict-output', 'bugfind'].includes(q.kind))).toBe(true);
    const exam = registry.exams.get(M05_MODULE.exam!)!;
    expect(exam.id).toBe('deep.exam.m05');
    expect(JSON.stringify(final.sections)).toContain(`#/exam/${exam.id}`);
    expect(lintExam(exam)).toEqual([]);
    const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => pickTasks(exam, seed).map((t) => t.id).join(',')));
    expect(variants.size).toBeGreaterThan(1);
    expect(exam.inTab?.widget).toBe('linux.lab');
  });

  it('gives every goal of every real-machine lab a check, a prompt and probes on its machine', () => {
    for (const l of all) {
      for (const s of l.sections) {
        const lab = labOf(s);
        if (!lab) continue;
        for (const g of lab.tasks) {
          expect(g.check, `${lab.id}/${g.id}`).toBeTruthy();
          expect(g.prompt.ru.trim() && g.prompt.en.trim(), `${lab.id}/${g.id}`).toBeTruthy();
        }
        for (const p of lab.probes ?? []) expect(lab.machines.some((m) => m.name === p.on), `${lab.id}: ${p.id}`).toBe(true);
      }
    }
  });

  it('has a reference solution for every real-machine lab and the exam, covering every goal in order', () => {
    const labs = new Map<string, DeepLabProps>([[EXAM_LAB.id, EXAM_LAB]]);
    for (const l of all) for (const s of l.sections) { const lab = labOf(s); if (lab) labs.set(lab.id, lab); }
    expect([...labs.keys()].sort()).toEqual(Object.keys(SOL_M05).sort());
    for (const [id, lab] of labs) expect(SOL_M05[id].map((x) => x.goal), id).toEqual(lab.tasks.map((t) => t.id));
  });

  it('solves every simulator section of the module with the tested reference lines', () => {
    const tested = new Set(Object.values(SIM_SOLUTIONS).flatMap((x) => x.tasks));
    for (const l of all) for (const s of l.sections) if (s.kind === 'terminal') for (const t of s.tasks) expect(tested.has(t), `${l.id}/${s.id}/${t.id}`).toBe(true);
  });
});

describe('deep.gateway model', () => {
  const d: Params = { host: 'shop.example', allowed: 'All' };
  const last = (p: Params, b: string[] = []) => gatewayRun(p, new Set(b)).at(-1)!;

  it('answers 200 for each site once both routes are accepted and resolved', () => {
    expect(last(d).state.status).toBe(200);
    expect(last({ ...d, host: 'blog.example' }).state.answer).toMatch(/1\.1/);
    expect(last({ ...d, host: 'other.example' }).state.status).toBe(404);
  });

  it('follows allowedRoutes: Same refuses both routes, shop admits only the shop', () => {
    expect(gatewayStatus({ ...d, allowed: 'Same' }, new Set()).routes.shop.why).toBe('NotAllowedByListeners');
    expect(last({ ...d, allowed: 'Same' }).state.status).toBe(404);
    expect(last({ host: 'blog.example', allowed: 'shop' }).state.status).toBe(404);
    expect(last({ host: 'shop.example', allowed: 'shop' }).state.status).toBe(200);
  });

  it('stops every break where the real system stops, with the matching condition', () => {
    expect(last(d, ['backend']).state.status).toBe(500);
    expect(gatewayStatus(d, new Set(['backend'])).routes.shop).toMatchObject({ accepted: true, resolved: false, why: 'BackendNotFound' });
    expect(last(d, ['parent']).state.status).toBe(404);
    expect(last(d, ['noclass']).stop?.tool).toMatch(/PROGRAMMED/);
    for (const b of gatewayScene.breaks!) expect(gatewayRun(d, new Set([b.id])).some((f) => f.stop), b.id).toBe(true);
  });

  it('keeps captions within the reading time in every scenario', () => {
    for (const host of ['shop.example', 'blog.example', 'other.example'])
      for (const allowed of ['All', 'shop', 'Same'])
        for (const b of [[], ...gatewayScene.breaks!.map((x) => [x.id])])
          for (const f of gatewayRun({ host, allowed }, new Set(b)))
            for (const lang of ['ru', 'en'] as const) {
              expect(f.caption[lang].length, `${host} ${allowed} ${b} ${f.id}`).toBeGreaterThan(20);
              expect(3000 + 65 * f.caption[lang].length, `${host} ${allowed} ${b} ${f.id} ${lang}`).toBeLessThanOrEqual(22000);
            }
  });

  it('mounts, steps through every frame and has a card for every element', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      let done = 0;
      const reg = explainers.find((e) => e.id === 'deep.gateway')!;
      const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
      const total = gatewayRun(d, new Set()).length;
      for (let i = 0; i < total + 1; i++) {
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(gatewayScene.cards[node.getAttribute('data-card')!], node.getAttribute('data-card')!).toBeDefined();
        host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      }
      expect(done).toBe(1);
      m.dispose();
      host.remove();
    }
    setLang('ru');
  });
});
