// @vitest-environment jsdom
// Module 4 of «Основы Cozystack» (the catalog): the module shape, and the live
// model «Путь заказа»: a stop message on every break, every prediction resolving
// to one of its options with the expected answer, a card for every drawn
// element, stepping through every frame in both languages, clean captions.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from '../src/blocks/cozystack/c0/m4';
import { orderScene, place, type OrderState } from '../src/blocks/cozystack/c0/m4/explainers/order';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 4', M4_LESSONS, M4_CONCEPTS, M4_QUIZ, { 'cozystack-fundamentals.lab-postgres-console': 'c0.postgres-console', 'cozystack-fundamentals.lab-postgres-kubectl': 'c0.postgres-kubectl' }, 'cozystack-fundamentals.m4-final');

it('lists the module 4 lessons in order', () => {
  expect(M4_MODULE.lessons).toEqual(['cozystack-fundamentals.order-path', 'cozystack-fundamentals.lab-postgres-console', 'cozystack-fundamentals.lab-postgres-kubectl', 'cozystack-fundamentals.app-status', 'cozystack-fundamentals.m4-final']);
  expect(M4_MODULE.title.ru).toBe('Модуль 4. Как заказать базу данных из каталога');
});

describe('the model «Путь заказа»', () => {
  const scene = orderScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const cases: [Record<string, unknown>, Set<string>][] = [
    [{}, new Set<string>()],
    ...breaks.map((b): [Record<string, unknown>, Set<string>] => [{}, new Set([b])]),
    [{ door: 'terraform', replicas: 3, preset: 't1.large' }, new Set<string>()], [{ door: 'kubectl', replicas: 1 }, new Set<string>()],
  ];

  it('is registered in the course block', () => {
    expect(M4_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.order-path', 'cozystack-fundamentals']]);
  });

  it('stops with a tool message on every break, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames: Frame<OrderState>[] = run(p, b);
      expect(frames.length).toBeGreaterThan(3);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      if (b.size) expect(frames.some((f) => f.stop), [...b].join()).toBe(true);
    }
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, [Record<string, unknown>, Set<string>, string]> = { operator: [{}, new Set(['operator']), 'hr'], quota: [{}, new Set(['quota']), 'accepted'] };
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
      const m = M4_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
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

it('spreads the instances over different nodes', () => {
  for (const n of [1, 2, 3]) expect(new Set(place(n)).size).toBe(n);
});

describe('the order path, details', () => {
  const defaults = Object.fromEntries(orderScene.knobs.map((k) => [k.id, k.default]));
  it('shows t1.large in the size knob when the instance is larger than the quota', () => {
    const frames = orderScene.run(defaults as never, new Set(['quota']));
    expect(orderScene.knobsFor!(frames.at(-1)!, defaults as never)).toEqual({ preset: 't1.large' });
  });
  it('labels an instance with its CPU and memory, and names the console door in the last step', () => {
    const frames = orderScene.run(defaults as never, new Set());
    expect(frames.find((f) => f.id === 'pod-1')!.state.card!.join(' ')).toMatch(/(CPU|процессор).*(ГиБ|GiB)/);
    expect(frames.at(-1)!.caption.ru).toContain('нажатия кнопки создания');
  });
  it('speaks of more than one instance when there are three instances', () => {
    const frames = orderScene.run({ ...defaults, replicas: 3 } as never, new Set());
    expect(frames.find((f) => f.id === 'pod-3')!.caption.ru).toContain('больше одного экземпляра');
  });
});
