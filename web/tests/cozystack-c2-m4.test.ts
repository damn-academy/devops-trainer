// @vitest-environment jsdom
// Module 4 of «Оператор платформы Cozystack» (access: Keycloak, groups and
// accounts): the module shape, and the live model «Права по дереву»: rights
// down the tree and never up or sideways, the level matrix of
// stand-c2-2026-12-24/02, a stop on every refusal and break, every prediction
// resolving to the expected option, a card for every drawn element, stepping
// through every frame in both languages and captions that fit the reading time.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from '../src/blocks/cozystack/c2/m4';
import { allowed, canI, GROUPS, holds, treeRightsScene, type Action, type RightsState, type TenantId } from '../src/blocks/cozystack/c2/m4/explainers/tree-rights';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M4_LABS = ['c2.onboard-team'] as const;

checkCourseModule(C2_SHAPE, 'C2 module 4', M4_LESSONS, M4_CONCEPTS, M4_QUIZ, {
  'cozystack-platform-operator.lab-onboard-team': 'c2.onboard-team',
}, 'cozystack-platform-operator.m4-final', PENDING_C2_M4_LABS);

it('lists the module 4 lessons in order', () => {
  expect(M4_MODULE.lessons).toEqual(['realm-groups', 'levels-inheritance', 'checking-access', 'lab-onboard-team', 'kubeconfigs', 'audit', 'm4-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M4_MODULE.title.ru).toBe('Модуль 4. Доступ: Keycloak, группы и учётные записи');
  expect(M4_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 20, 40, 20, 20, 15]);
});

it('uses the story customer Nordline, not ACME, in its own prose', () => {
  for (const l of M4_LESSONS) for (const s of l.sections) if (s.kind === 'text' || s.kind === 'callout') {
    const prose = s.body.ru.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    expect(prose, `${l.id} § ${s.id}`).not.toMatch(/ACME/i);
  }
});

describe('the model «Права по дереву»', () => {
  const scene = treeRightsScene;
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b = new Set<string>()) => scene.run({ ...defaults, ...p } as never, b);
  const tenants: TenantId[] = ['vellum', 'orders', 'analytics', 'nordline', 'dev'];
  const actions: Action[] = ['get', 'order', 'tenant', 'console', 'secrets', 'logs'];
  const cases: [Record<string, unknown>, Set<string>][] = [];
  for (const group of Object.keys(GROUPS)) for (const where of tenants) for (const action of actions) cases.push([{ group, where, action }, new Set()]);
  cases.push([{}, new Set(['contractor-wide'])]);

  it('is registered in the course block', () => {
    expect(M4_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.c2-tree-rights', 'cozystack-platform-operator']]);
  });

  it('gives the answers of the reference platform', () => {
    // stand-c2-2026-12-24/02: the matrix in the customer's child tenant.
    const row = (g: string) => (['order', 'tenant', 'secrets', 'logs'] as Action[]).map((a) => (allowed(g, a, 'dev') ? 'yes' : 'no'));
    expect(row('dev-admin')).toEqual(['yes', 'no', 'no', 'no']);
    expect(row('nordline-super-admin')).toEqual(['yes', 'yes', 'no', 'no']);
    expect(row('vellum-super-admin')).toEqual(['yes', 'yes', 'no', 'no']);
    // Up and sideways: the customer's super-admin in the parent and in a sibling.
    for (const a of actions) expect(allowed('nordline-super-admin', a, 'vellum') || allowed('nordline-super-admin', a, 'orders'), a).toBe(false);
    // The console from use upwards (SubjectAccessReview), not for view.
    expect([allowed('analytics-view', 'console', 'analytics'), allowed('analytics-use', 'console', 'analytics')]).toEqual([false, true]);
    expect(holds('nordline-admin', 'dev') && !holds('dev-admin', 'nordline')).toBe(true);
    expect(canI('dev-admin', 'tenant', 'dev')).toContain('--as-group=tenant-vellum-nordline-dev-admin');
    expect(canI('analytics-use', 'console', 'analytics')).toMatch(/subresource: console[\s\S]*\ntrue$/);
  });

  it('stops on every refusal and on the break, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames = run(p, b);
      expect(new Set(frames.map((f) => f.id)).size).toBe(frames.length);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long: ${f.caption[lang]}`).toBeLessThanOrEqual(22000);
      }
      const last = frames.at(-1)!.state as RightsState;
      if (last.answer === 'no') expect(frames.some((f) => f.stop), JSON.stringify(p)).toBe(true);
    }
    for (const b of scene.breaks ?? []) expect(run({}, new Set([b.id])).some((f) => f.stop), b.id).toBe(true);
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, [Record<string, unknown>, string]> = {
      up: [{ group: 'nordline-super-admin', where: 'vellum', action: 'get' }, 'no'],
      'console-use': [{ group: 'analytics-use', where: 'analytics', action: 'console' }, 'yes'],
    };
    for (const a of scene.asks ?? []) {
      const [p, want] = expected[a.id];
      const r = a.resolve(run(p), { ...defaults, ...p } as never);
      expect(a.options.map((o) => o.id), a.id).toContain(r);
      expect(r, a.id).toBe(want);
    }
  });

  it('gives every drawn element a card', () => {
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
      const total = run({}).length;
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
