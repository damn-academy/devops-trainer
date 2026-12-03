// @vitest-environment jsdom
// Module 5 of the course `deep`: the trainer lessons and homework labs, the
// reference solutions of every real-machine lab, the simulator setups of the
// trainer, and the living model deep.gateway («Розетки Gateway»).

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { setLang } from '../src/core/i18n';
import type { Section } from '../src/core/types';
import { M05_LESSONS } from '../src/blocks/deep/m05';
import { M05_HOMEWORK, M05_PRACTICE } from '../src/blocks/deep/m05/practice';
import type { DeepLabProps } from '../src/blocks/training/lab';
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

describe('module 5: practice lessons and homework', () => {
  const all = M05_LESSONS;

  it('registers every lesson in the course deep and links every practice lesson to an existing theory lesson', () => {
    for (const l of all) expect(registry.lessons.get(l.id)?.block, l.id).toBe('deep');
    expect(registry.blocks.get('training')?.lessons.some((id) => id.includes('m05'))).toBe(false);
    for (const l of [...M05_PRACTICE, ...M05_HOMEWORK]) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && registry.lessons.has(back), `${l.id} → ${back}`).toBe(true);
    }
    for (const l of all.slice(0, 7)) {
      const to = /#\/lesson\/(deep\.m05\.[a-z-]+)/.exec(JSON.stringify(l.sections.at(-1)))?.[1];
      expect(to && registry.lessons.has(to), `${l.id} → ${to}`).toBe(true);
    }
  });

  it('ends with the module quiz and registers the module exam with critical tasks and two variants', () => {
    expect(all.at(-1)!.id).toBe('deep.m05.quiz');
    const exam = registry.exams.get('deep.m05.exam')!;
    expect(exam.block).toBe('deep');
    expect(exam.tasks.filter((t) => t.critical).length).toBeGreaterThanOrEqual(3);
    expect(exam.tasks.filter((t) => t.pool === 'svc')).toHaveLength(2);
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

  it('has a reference solution for every real-machine lab, covering every goal in order', () => {
    const labs = new Map<string, DeepLabProps>();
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
