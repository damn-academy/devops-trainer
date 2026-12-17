// @vitest-environment jsdom
// Module 1 of «Cozystack для команд приложений» (the team's tenant): the module
// shape, and the live model «Квота тенанта»: a stop message on every break,
// every prediction resolving to the expected option, a card for every drawn
// element, stepping through every frame in both languages, clean captions,
// and quota numbers that match the reference platform.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { M1_CONCEPTS, M1_EXPLAINERS, M1_LESSONS, M1_MODULE, M1_QUIZ } from '../src/blocks/cozystack/c1/m1';
import { free, podRefusal, quotaOut, quotaScene, start, type QuotaState } from '../src/blocks/cozystack/c1/m1/explainers/quota';
import { checkC1Module } from './cozystack-c1-shape';

/** Labs whose lesson exists but whose steps are still a draft (c1/labs/<slug>.draft.md); phase 2 empties this list. */
export const PENDING_C1_LABS = ['c1.own-tenant'] as const;

checkC1Module('C1 module 1', M1_LESSONS, M1_CONCEPTS, M1_QUIZ, { 'cozystack-app-teams.lab-own-tenant': 'c1.own-tenant' }, 'cozystack-app-teams.m1-final', PENDING_C1_LABS);

it('lists the module 1 lessons in order', () => {
  expect(M1_MODULE.lessons).toEqual(['cozystack-app-teams.team-rights', 'cozystack-app-teams.sign-in', 'cozystack-app-teams.quota-refusals', 'cozystack-app-teams.lab-own-tenant', 'cozystack-app-teams.m1-final']);
  expect(M1_MODULE.title.ru).toBe('Модуль 1. Тенант команды');
  expect(M1_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 20, 35, 15]);
});

describe('the model «Квота тенанта»', () => {
  const scene = quotaScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const cases: [Record<string, unknown>, Set<string>][] = [
    [{}, new Set<string>()],
    ...breaks.map((b): [Record<string, unknown>, Set<string>] => [{}, new Set([b])]),
    [{ preset: 't1.large', replicas: 3 }, new Set<string>()], [{ where: 'teama', preset: 't1.large', replicas: 1 }, new Set<string>()], [{ where: 'teama', preset: 't1.micro', replicas: 3 }, new Set<string>()],
    [{ order: 'tenant', childCpu: 6 }, new Set<string>()], [{ order: 'tenant', childCpu: 3 }, new Set<string>()], [{ order: 'tenant', childCpu: 1 }, new Set(['own-full'])],
  ];

  it('is registered in the course block', () => {
    expect(M1_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.c1-quota', 'cozystack-app-teams']]);
  });

  it('stops with a tool message on every refusal, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames: Frame<QuotaState>[] = run(p, b);
      expect(frames.length).toBeGreaterThan(2);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      const last = frames.at(-1)!.state;
      if (last.order === 'refused' || last.pods.some((x) => !x.ok)) expect(frames.some((f) => f.stop), JSON.stringify(p)).toBe(true);
    }
    for (const b of breaks) expect(run({}, new Set([b])).some((f) => f.stop), b).toBe(true);
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, [Record<string, unknown>, Set<string>, string]> = {
      'child-grew': [{}, new Set(['child-grew']), 'second'],
      'own-full': [{}, new Set(['own-full']), 'first'],
      tenant: [{ order: 'tenant', childCpu: 6 }, new Set(), 'refused'],
    };
    for (const a of scene.asks ?? []) {
      const [p, b, want] = expected[a.id];
      const r = a.resolve(run(p, b), { ...defaults, ...p } as never);
      expect(a.options.map((o) => o.id), a.id).toContain(r);
      expect(r, a.id).toBe(want);
    }
  });

  it('gives every drawn element a card, in both layouts', () => {
    for (const [p, b] of cases) for (const narrow of [false, true]) for (const f of run(p, b)) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      scene.draw!(g, f, { narrow, p: { ...defaults, ...p }, animate: false } as never);
      for (const node of Array.from(g.querySelectorAll('[data-card]'))) expect(scene.cards[node.getAttribute('data-card')!], `${f.id} → ${node.getAttribute('data-card')}`).toBeDefined();
    }
  });

  it('mounts and steps through every frame in both languages', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      let done = 0;
      const m = M1_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
      const total = run({}, new Set()).length;
      for (let i = 0; i < total + 1; i++) {
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(scene.cards[node.getAttribute('data-card')!]).toBeDefined();
        host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      }
      expect(done).toBe(1);
      m.dispose();
      host.remove();
    }
    setLang('ru');
  });

  it('Russian captions have no style findings', () => {
    const findings: string[] = [];
    for (const [p, b] of cases) for (const f of run(p, b)) for (const x of lintRuStyle(f.caption.ru)) findings.push(`${f.id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});

describe('the quota model, details', () => {
  const defaults = Object.fromEntries(quotaScene.knobs.map((k) => [k.id, k.default]));
  it('starts from the reference tenant: 8 CPUs, 2 given to teama, 1 used by orders', () => {
    const s = start(new Set());
    expect([s.academy.cpu, s.academy.given.cpu, s.academy.used.cpu, free(s.academy).cpu]).toEqual([8, 2, 1, 5]);
  });
  it('writes the pod refusal in the words of transcript 08', () => {
    expect(podRefusal('postgres-big-1-initdb-jdrsv', 'tenant-quota', { cpu: 4, mem: 8192 }, { cpu: 0, mem: 0 }, { cpu: 2, mem: 4096 }))
      .toBe('Error creating: pods "postgres-big-1-initdb-jdrsv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4,limits.memory=8Gi,requests.cpu=400m,requests.memory=8Gi, used: limits.cpu=0,limits.memory=0,requests.cpu=0,requests.memory=0, limited: limits.cpu=2,limits.memory=4Gi,requests.cpu=200m,requests.memory=4Gi');
  });
  it('refuses a child tenant larger than what is left, and accepts one that fits', () => {
    expect(quotaScene.run({ ...defaults, order: 'tenant', childCpu: 6 } as never, new Set()).at(-1)!.state.order).toBe('refused');
    expect(quotaScene.run({ ...defaults, order: 'tenant', childCpu: 5 } as never, new Set()).at(-1)!.state.order).toBe('accepted');
  });
  it('lets an order stop halfway: one instance runs, the next is refused', () => {
    const last = quotaScene.run({ ...defaults, preset: 't1.large', replicas: 2 } as never, new Set()).at(-1)!.state;
    expect(last.pods.map((x) => x.ok)).toEqual([true, false]);
    expect(last.conditions.join('\n')).toContain('WorkloadsReady=True');
  });
  it('refuses the 1-CPU hook job of the chart when the instances leave less than a CPU', () => {
    const frames = quotaScene.run({ ...defaults, where: 'teama', preset: 't1.medium', replicas: 1 } as never, new Set());
    const last = frames.at(-1)!.state;
    expect(last.pods.map((x) => x.ok)).toEqual([true]);
    expect(frames.map((f) => f.id)).toContain('refused-hook');
    expect(last.conditions.join('\n')).toContain('postgres-reports-init-job');
    expect(last.conditions.join('\n')).toContain('WorkloadsReady=True');
  });
  it('prints teama\'s tenant-quota-allocated: storage from academy\'s pool', () => {
    const frames = quotaScene.run({ ...defaults, where: 'teama', preset: 't1.small', replicas: 1 } as never, new Set());
    expect(frames.find((f) => f.id === 'pod-1')!.state.out.join('\n')).toMatch(/tenant-quota-allocated\s+requests\.storage: 2Gi\/56Gi/);
  });
  it('sends the order through the HelmRelease, and the Helm controller starts the hook job', () => {
    const frames = quotaScene.run({ ...defaults } as never, new Set());
    expect(frames.map((f) => f.id)).toEqual(['start', 'order', 'accepted', 'install', 'pod-1', 'pod-2', 'hook', 'ready']);
    expect(frames.find((f) => f.id === 'install')!.state).toMatchObject({ from: 'helm', at: 'cnpg' });
    expect(frames.find((f) => f.id === 'hook')!.state).toMatchObject({ from: 'helm', hook: { st: 'running' } });
    const refused = quotaScene.run({ ...defaults, where: 'teama', preset: 't1.medium', replicas: 1 } as never, new Set());
    expect(refused.find((f) => f.id === 'refused-hook')!.state).toMatchObject({ from: 'helm', hook: { tenant: 'teama', st: 'refused' } });
    expect(refused.at(-1)!.focus).toBe('helm');
  });
  it('takes teama\'s volumes out of academy\'s storage pool', () => {
    const frames = quotaScene.run({ ...defaults, where: 'teama', preset: 't1.small', replicas: 1 } as never, new Set());
    const s = frames.find((f) => f.id === 'pod-1')!.state;
    expect(s.academy.childSto).toBe(2);
    expect(quotaOut(s, 'academy').join('\n')).toMatch(/tenant-quota-allocated\s+requests\.cpu.*requests\.storage: 4Gi\/58Gi/);
  });
  it('builds the completion line from the outcome, not from the walkthrough', () => {
    const line = (p: Record<string, unknown>, b = new Set<string>()) => quotaScene.doneFor!(quotaScene.run({ ...defaults, ...p } as never, b), { ...defaults, ...p } as never);
    expect(line({})).toBeNull();
    expect(line({}, new Set(['child-grew']))).toMatchObject({ ok: false });
    expect(line({}, new Set(['child-grew']))!.text.ru).toContain('postgres-reports-2');
    expect(line({ where: 'teama', preset: 't1.medium', replicas: 1 })!.text.ru).toContain('init-job');
    expect(line({ order: 'tenant', childCpu: 6 })).toMatchObject({ ok: false });
    expect(line({ order: 'tenant', childCpu: 3 })).toMatchObject({ ok: true });
  });
  it('jumps to the stop after a change', () => {
    const frames = quotaScene.run({ ...defaults, order: 'tenant', childCpu: 6 } as never, new Set());
    expect(frames[quotaScene.jump!({ kind: 'param', id: 'childCpu', value: 6 }, frames, defaults as never)!].state.order).toBe('refused');
  });
});
