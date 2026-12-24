// @vitest-environment jsdom
// Module 3 of «Оператор платформы Cozystack» (quotas): the module shape, and
// the live model «Квота в три уровня»: a stop on every break and refusal,
// every prediction resolving to the expected option, a card for every drawn
// element, stepping through every frame in both languages, captions that fit
// the reading time, and numbers and messages of stand-c2-2026-12-24/01.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M3_CONCEPTS, M3_EXPLAINERS, M3_LESSONS, M3_MODULE, M3_QUIZ } from '../src/blocks/cozystack/c2/m3';
import { levelsScene, pool, refusal, type LevelsState } from '../src/blocks/cozystack/c2/m3/explainers/levels';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M3_LABS = ['c2.quota-tickets'] as const;

checkCourseModule(C2_SHAPE, 'C2 module 3', M3_LESSONS, M3_CONCEPTS, M3_QUIZ, {
  'cozystack-platform-operator.lab-quota-tickets': 'c2.quota-tickets',
}, 'cozystack-platform-operator.m3-final', PENDING_C2_M3_LABS);

it('lists the module 3 lessons in order', () => {
  expect(M3_MODULE.lessons).toEqual(['quota-pool', 'refusals', 'shrink', 'lab-quota-tickets', 'm3-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M3_MODULE.title.ru).toBe('Модуль 3. Квоты');
  expect(M3_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 15, 45, 15]);
});

describe('the model «Квота в три уровня»', () => {
  const scene = levelsScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const orders = ['none', 'staging-2', 'staging-5', 'dev-3'];
  const cases: [Record<string, unknown>, Set<string>][] = [];
  for (const order of orders) for (const nordlineUsed of ['0', '3']) for (const b of [new Set<string>(), new Set(['shrink'])]) cases.push([{ order, nordlineUsed }, b]);
  const last = (p: Record<string, unknown>, b: Set<string>) => run(p, b).at(-1)!.state as LevelsState;

  it('is registered in the course block', () => {
    expect(M3_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.c2-quota-levels', 'cozystack-platform-operator']]);
  });

  it('stops on every break and refusal, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames = run(p, b);
      expect(frames.length).toBeGreaterThan(1);
      expect(new Set(frames.map((f) => f.id)).size).toBe(frames.length);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      if (frames.at(-1)!.state.order === 'refused') expect(frames.some((f) => f.stop), JSON.stringify(p)).toBe(true);
    }
    for (const b of breaks) expect(run({}, new Set([b])).some((f) => f.stop), b).toBe(true);
  });

  it('computes the pools and refusals of the reference platform', () => {
    const s = last({}, new Set());
    expect([s.vellum.quota, pool(s.vellum), s.nordline.quota, pool(s.nordline)]).toEqual([44, 32, 6, 4]);
    expect(last({ order: 'staging-5' }, new Set()).message).toBe(refusal('staging', 5, 6, 2, 0));
    expect(refusal('staging', 5, 6, 2, 0)).toBe('The Tenant "staging" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 5 exceeds the remaining "cpu" quota of 4 of the tenant owning namespace tenant-vellum-nordline (it allows 6, 2 already allocated to other sub-tenants, 0 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left');
    const shrunk = last({ order: 'dev-3' }, new Set(['shrink']));
    expect(pool(shrunk.nordline)).toBe(0);
    expect(shrunk.message).toContain('requested 3 exceeds the remaining "cpu" quota of 1 of the tenant owning namespace tenant-vellum-nordline (it allows 1, 0 already allocated to other sub-tenants, 0 currently in use by its pool)');
    const ok = last({ order: 'staging-2' }, new Set());
    expect([ok.order, pool(ok.nordline)]).toEqual(['accepted', 2]);
    expect(last({ order: 'staging-2', nordlineUsed: '3' }, new Set()).order).toBe('refused');
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, [Record<string, unknown>, Set<string>, string]> = {
      'staging-5': [{ order: 'staging-5' }, new Set(), 'refused'],
      'shrink-dev': [{ order: 'dev-3' }, new Set(['shrink']), 'refused'],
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

  it('Russian captions, notes and the scene texts have no style findings', () => {
    const findings: string[] = [];
    const lint = (where: string, ru: string) => { for (const x of lintRuStyle(ru.replace(/`[^`]*`/g, 'код'))) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const [p, b] of cases) for (const f of run(p, b)) { lint(f.id, f.caption.ru); if (f.stop) lint(`${f.id} stop`, f.stop.note.ru); }
    lint('summary', scene.summary.ru);
    for (const a of scene.asks ?? []) { lint(a.id, a.prompt.ru); lint(`${a.id} why`, a.why.ru); }
    for (const [id, c] of Object.entries(scene.cards)) { lint(`card ${id}`, c.what.ru); lint(`card ${id} who`, c.who.ru); }
    expect([...new Set(findings)]).toEqual([]);
  });
});
