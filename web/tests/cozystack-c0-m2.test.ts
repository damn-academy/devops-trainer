// @vitest-environment jsdom
// Module 2 of «Основы Cozystack» (the layers of the platform): the module
// shape, and the layer-cake model: which layers stop and which freeze when
// one layer stops, a stop message on every break, a card for every element,
// stepping through every frame in both languages.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { M2_CONCEPTS, M2_EXPLAINERS, M2_LESSONS, M2_MODULE, M2_QUIZ } from '../src/blocks/cozystack/c0/m2';
import { BREAKS, cakeScene, stopped, type CakeState } from '../src/blocks/cozystack/c0/m2/explainers/cake';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 2', M2_LESSONS, M2_CONCEPTS, M2_QUIZ, { 'cozystack-fundamentals.lab-inspect': 'c0.inspect' }, 'cozystack-fundamentals.m2-final');

it('lists the module 2 lessons in order', () => {
  expect(M2_MODULE.lessons).toEqual(['cozystack-fundamentals.layers', 'cozystack-fundamentals.packages', 'cozystack-fundamentals.lab-inspect', 'cozystack-fundamentals.m2-final']);
  expect(M2_MODULE.title.ru).toBe('Модуль 2. Слои платформы');
});

describe('the layer cake', () => {
  it('stopping a control layer freezes the applications, stopping a data layer stops them', () => {
    expect(stopped(['k8s'])).toMatchObject({ read: true, order: false });
    expect(stopped(['k8s']).layers.apps).toBe('frozen');
    expect(stopped(['cozy'])).toMatchObject({ read: true, order: false });
    expect(stopped(['storage'])).toMatchObject({ read: false, order: false });
    expect(stopped(['storage']).parts.api).toBe('ok');
    expect(stopped(['network'])).toMatchObject({ read: false, order: false });
    expect(stopped(['network']).layers.k8s).toBe('ok');
    expect(stopped(['power']).layers.talos).toBe('down');
    expect(stopped([])).toMatchObject({ read: true, order: true });
  });

  it('is registered in the course block', () => {
    expect(M2_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.cake', 'cozystack-fundamentals']]);
  });

  const cases = [new Set<string>(), ...BREAKS.map((b) => new Set<string>([b])), new Set<string>(BREAKS)];

  it('stops with a tool message on every break, and captions fit the reading time', () => {
    for (const b of cases) {
      const frames: Frame<CakeState>[] = cakeScene.run({}, b);
      expect(frames.length).toBeGreaterThan(5);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      if (b.size) expect(frames.some((f) => f.stop), [...b].join()).toBe(true);
    }
  });

  it('resolves every prediction to one of its options', () => {
    for (const a of cakeScene.asks ?? []) {
      const b = BREAKS.find((x) => a.trigger?.({ kind: 'break', id: x, on: true } as never, {}));
      expect(b, a.id).toBeTruthy();
      const r = a.resolve?.(cakeScene.run({}, new Set([b!])), {});
      expect(a.options.map((o) => o.id), a.id).toContain(r);
    }
  });

  it('gives every drawn element a card, in both layouts', () => {
    for (const b of cases) for (const narrow of [false, true]) for (const f of cakeScene.run({}, b)) for (const o of cakeScene.objects!(f, { narrow } as never)) {
      if (o.card) expect(cakeScene.cards[o.card], `${f.id} ${o.key} → ${o.card}`).toBeDefined();
    }
  });

  it('mounts and steps through every frame in both languages', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const host = document.createElement('div');
      document.body.append(host);
      let done = 0;
      const m = M2_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
      const total = cakeScene.run({}, new Set()).length;
      for (let i = 0; i < total + 1; i++) {
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(cakeScene.cards[node.getAttribute('data-card')!]).toBeDefined();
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
    for (const b of cases) for (const f of cakeScene.run({}, b)) for (const x of lintRuStyle(f.caption.ru)) findings.push(`${f.id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});
