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
  expect(M2_MODULE.lessons).toEqual(['cozystack-fundamentals.layers', 'cozystack-fundamentals.packages', 'cozystack-fundamentals.variants', 'cozystack-fundamentals.lab-inspect', 'cozystack-fundamentals.m2-final']);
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

describe('the cake controls', () => {
  const mount = () => {
    setLang('ru');
    const host = document.createElement('div');
    document.body.append(host);
    const m = M2_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} });
    return { host, m };
  };
  const radios = (host: HTMLElement) => Array.from(host.querySelectorAll<HTMLInputElement>('.dx-breaks input'));

  it('locks the stops until the cake is built, then offers exactly one stop at a time', () => {
    const { host, m } = mount();
    expect(radios(host).every((r) => r.type === 'radio' && r.disabled)).toBe(true);
    expect(host.querySelector('.dx-lock')).not.toBeNull();
    const total = cakeScene.run({}, new Set()).length;
    for (let i = 0; i < total; i++) host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(radios(host).every((r) => !r.disabled)).toBe(true);
    expect(host.querySelector('.dx-lock')).toBeNull();
    // Choose «network», which asks no prediction, then «cozy»: only one stop stays on.
    const pick = (id: string) => {
      const r = host.querySelector<HTMLInputElement>(`[data-dx-key="brk-${id}"]`)!;
      r.checked = true;
      r.dispatchEvent(new Event('change'));
    };
    pick('network');
    pick('cozy');
    expect(radios(host).filter((r) => r.checked).map((r) => r.dataset.dxKey)).toEqual(['brk-cozy']);
    // The stopped run shows the administrator's output once, in the «Stopped» block.
    expect(host.querySelectorAll('.dx-term').length).toBe(0);
    m.dispose();
    host.remove();
  });

  it('names the stopped part of a layer that keeps running', () => {
    const f = cakeScene.run({}, new Set(['k8s'])).find((x) => x.id === 'above')!;
    const services = cakeScene.objects!(f, { narrow: false } as never).find((o) => o.key === 'services')!;
    expect(services.label).toContain('не меняется');
    expect(services.label).toContain('операторы');
  });

  it('keeps the parts of every layer inside it on a phone', () => {
    const f = cakeScene.run({}, new Set(['cozy'])).at(-1)!;
    const objs = cakeScene.objects!(f, { narrow: true } as never);
    for (const o of objs.filter((x) => x.key.startsWith('part-'))) {
      const layer = objs.find((x) => x.kind === 'box' && (o.y ?? 0) >= (x.y ?? 0) && (o.y ?? 0) + (o.h ?? 0) <= (x.y ?? 0) + (x.h ?? 0));
      expect(layer, o.key).toBeDefined();
      expect((o.x ?? 0) + (o.w ?? 0), o.key).toBeLessThanOrEqual(390);
    }
    expect(objs.some((o) => o.key.startsWith('who-'))).toBe(false);
  });

  it('gives a part with a long name a whole row on a phone, so the name fits its plate', () => {
    // About 7 pixels a character at the chip font: 25 characters do not fit a half-width plate of 176 pixels.
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      const f = cakeScene.run({}, new Set()).at(-1)!;
      const objs = cakeScene.objects!(f, { narrow: true } as never);
      for (const key of ['part-cp', 'part-operator']) {
        const o = objs.find((x) => x.key === key)!;
        expect(o.w, `${lang} ${key}`).toBeGreaterThan(300);
        expect((o.label ?? '').length * 7, `${lang} ${key}`).toBeLessThan(o.w ?? 0);
      }
      const parts = objs.filter((x) => x.key.startsWith('part-'));
      for (const a of parts) for (const b of parts) if (a !== b && a.y === b.y) {
        expect((a.x ?? 0) + (a.w ?? 0) <= (b.x ?? 0) || (b.x ?? 0) + (b.w ?? 0) <= (a.x ?? 0), `${a.key} overlaps ${b.key}`).toBe(true);
      }
    }
    setLang('ru');
  });
});
