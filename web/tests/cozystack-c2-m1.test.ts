// @vitest-environment jsdom
// Module 1 of «Оператор платформы Cozystack» (how the platform is built): the
// module shape, and the live model «Цепочка пакетов»: a stop on every break,
// every prediction resolving to the expected option, a card for every drawn
// element, stepping through every frame in both languages, captions that fit
// the reading time, and messages in the words of stand-c2-2026-12-24/06.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { M1_CONCEPTS, M1_EXPLAINERS, M1_LESSONS, M1_MODULE, M1_QUIZ } from '../src/blocks/cozystack/c2/m1';
import { chainScene, FAIL, type ChainState } from '../src/blocks/cozystack/c2/m1/explainers/chain';
import { checkCourseModule, type CourseShape } from './cozystack-c1-shape';

export const C2_SHAPE: CourseShape = { block: 'cozystack-platform-operator', quizPrefix: 'cozy.q.c2-', labPrefix: 'c2.', labs: C2_LABS };

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M1_LABS = ['c2.trace-app', 'c2.stuck-package'] as const;

checkCourseModule(C2_SHAPE, 'C2 module 1', M1_LESSONS, M1_CONCEPTS, M1_QUIZ, {
  'cozystack-platform-operator.lab-trace-app': 'c2.trace-app',
  'cozystack-platform-operator.lab-stuck-package': 'c2.stuck-package',
}, 'cozystack-platform-operator.m1-final', PENDING_C2_M1_LABS);

it('lists the module 1 lessons in order', () => {
  expect(M1_MODULE.lessons).toEqual(['packages', 'package-helmrelease', 'appdef-to-pods', 'lab-trace-app', 'package-not-ready', 'lab-stuck-package', 'm1-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M1_MODULE.title.ru).toBe('Модуль 1. Как собрана платформа');
  expect(M1_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 20, 30, 25, 40, 15]);
});

describe('the model «Цепочка пакетов»', () => {
  const scene = chainScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const cases: [Record<string, unknown>, Set<string>][] = [
    [{}, new Set<string>()],
    [{ oidc: false }, new Set<string>()],
    ...breaks.map((b): [Record<string, unknown>, Set<string>] => [{}, new Set([b])]),
    [{ oidc: false }, new Set(['artifact'])],
    [{ fixed: true }, new Set(['no-sc'])],
  ];
  const last = (p: Record<string, unknown>, b: Set<string>) => run(p, b).at(-1)!.state as ChainState;

  it('is registered in the course block', () => {
    expect(M1_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.c2-package-chain', 'cozystack-platform-operator']]);
  });

  it('stops with a tool message on every break, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames = run(p, b);
      expect(frames.length).toBeGreaterThan(2);
      expect(new Set(frames.map((f) => f.id)).size, JSON.stringify(p)).toBe(frames.length);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 65 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
    }
    for (const b of breaks) expect(run({}, new Set([b])).some((f) => f.stop), b).toBe(true);
  });

  it('installs the whole chain without a break, and with OIDC off has no Keycloak', () => {
    expect(Object.values(last({}, new Set()).nodes).every((n) => n.st === 'ready')).toBe(true);
    const off = last({ oidc: false }, new Set());
    expect(off.nodes.keycloak).toBeUndefined();
    expect(Object.values(off.nodes).every((n) => n.st === 'ready')).toBe(true);
  });

  it('writes the messages of the reference platform', () => {
    const stall = run({}, new Set(['no-sc'])).find((f) => f.id === 'stall')!.state as ChainState;
    expect(stall.nodes.keycloak.msg).toBe(FAIL.keycloak);
    expect(stall.nodes.api.msg).toBe("dependency 'cozy-system/cozystack-controller' is not ready");
    expect(stall.nodes.controller.msg).toBe("dependency 'cozy-system/application-definition-crd' is not ready");
    expect(stall.nodes.adcrd.msg).toBe("dependency 'cozy-keycloak/keycloak' is not ready");
    expect(stall.nodes.rd.msg).toBe("dependency 'cozy-system/application-definition-crd' is not ready");
    expect(stall.pvc).toBe('pending');
    const gw = run({}, new Set(['artifact'])).find((f) => f.id === 'stall')!.state as ChainState;
    expect(gw.nodes.gateway.msg).toContain('ExternalArtifact.source.toolkit.fluxcd.io "cozystack-gateway-api-crds-default-gateway-api-crds" not found');
    expect(gw.nodes.cilium.msg).toBe("dependency 'cozy-gateway-api/gateway-api-crds' is not ready");
  });

  it('stands the chain back up after the storage classes are created', () => {
    const frames = run({ fixed: true }, new Set(['no-sc']));
    expect(frames.map((f) => f.id)).toContain('fix');
    const s = frames.at(-1)!.state as ChainState;
    expect(Object.values(s.nodes).every((n) => n.st === 'ready')).toBe(true);
    expect(s.pvc).toBe('bound');
    expect(frames[scene.jump!({ kind: 'action', id: 'fix-sc' }, frames, defaults as never)!].id).toBe('fix');
  });

  it('resolves every prediction to the expected option', () => {
    const expected: Record<string, [Record<string, unknown>, Set<string>, string]> = {
      'api-msg': [{}, new Set(['no-sc']), 'controller'],
      'artifact-count': [{}, new Set(['artifact']), 'none'],
      'oidc-off': [{ oidc: false }, new Set(), 'no'],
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
