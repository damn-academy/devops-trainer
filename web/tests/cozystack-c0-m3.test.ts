// @vitest-environment jsdom
// Module 3 of «Основы Cozystack» (tenants): the module shape, and the live
// model «Дерево тенантов»: a stop message on every break, every prediction resolving
// to one of its options with the expected answer, a card for every drawn
// element, stepping through every frame in both languages, clean captions.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { M3_CONCEPTS, M3_EXPLAINERS, M3_LESSONS, M3_MODULE, M3_QUIZ } from '../src/blocks/cozystack/c0/m3';
import { treeScene, type TreeState } from '../src/blocks/cozystack/c0/m3/explainers/tree';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 3', M3_LESSONS, M3_CONCEPTS, M3_QUIZ, { 'cozystack-fundamentals.lab-tenant': 'c0.tenant' }, 'cozystack-fundamentals.m3-final');

it('lists the module 3 lessons in order', () => {
  expect(M3_MODULE.lessons).toEqual(['cozystack-fundamentals.tenants', 'cozystack-fundamentals.quotas-access', 'cozystack-fundamentals.lab-tenant', 'cozystack-fundamentals.m3-final']);
  expect(M3_MODULE.title.ru).toBe('Модуль 3. Тенанты');
});

describe('the model «Дерево тенантов»', () => {
  const scene = treeScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const cases: [Record<string, unknown>, Set<string>][] = [
    [{}, new Set<string>()],
    ...breaks.map((b): [Record<string, unknown>, Set<string>] => [{}, new Set([b])]),
    [{ ingress: true }, new Set<string>()], [{ order: 'big', teamaCpu: 2 }, new Set<string>()], [{ teamaCpu: 8 }, new Set<string>()],
  ];

  it('is registered in the course block', () => {
    expect(M3_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.tenant-tree', 'cozystack-fundamentals']]);
  });

  it('stops with a tool message on every break, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames: Frame<TreeState>[] = run(p, b);
      expect(frames.length).toBeGreaterThan(3);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      if (b.size) expect(frames.some((f) => f.stop), [...b].join()).toBe(true);
    }
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, [Record<string, unknown>, Set<string>, string]> = { ingress: [{ ingress: true }, new Set(), 'tenant-academy'], big: [{ order: 'big', teamaCpu: 2 }, new Set(), 'pods'] };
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
      const m = M3_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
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

describe('the tree after a knob changes', () => {
  const defaults = Object.fromEntries(treeScene.knobs.map((k) => [k.id, k.default]));
  it('keeps the other knobs when the super-admin asks for toobig', () => {
    const frames = treeScene.run({ ...defaults, ingress: true } as never, new Set(['toobig']));
    const last = frames.at(-1)!;
    expect(last.id).toBe('toobig');
    expect(last.state.ingressOf).toBe('tenant-academy');
    expect(treeScene.jump!({ kind: 'break', id: 'toobig', on: true }, frames, {})).toBe(frames.length - 1);
  });
  it('jumps to the step that shows the effect of a knob', () => {
    const p = { ...defaults, order: 'big', teamaCpu: 2 };
    const frames = treeScene.run(p as never, new Set());
    expect(frames[treeScene.jump!({ kind: 'param', id: 'order', value: 'big' }, frames, p as never)!].state.order).toBe('refused');
  });
  it('uses the domain of the lab and keeps the root ingress lit', () => {
    const frames = treeScene.run({ ...defaults, ingress: true } as never, new Set());
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    treeScene.draw!(g, frames.find((f) => f.id === 'request')!, { narrow: false, p: { ...defaults, ingress: true }, animate: false } as never);
    expect(g.textContent).toContain('teama.academy.example.org');
    expect(g.querySelector('[data-card="ingress-root"]')!.getAttribute('class')).not.toContain('pale');
  });
});
