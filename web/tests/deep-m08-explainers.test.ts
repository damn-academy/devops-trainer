// @vitest-environment jsdom
// The living models of module 8: their logic against the facts recorded on
// kube-apiserver 1.37.2, and the same frame checks as the module-1 models
// (caption length, a stop with a tool message on every break, a card for
// every element, keyboard stepping in both languages).
import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { m08Explainers, M08_SCENES } from '../src/blocks/deep/m08/explainers';
import { queueRun } from '../src/blocks/deep/m08/explainers/queue';
import { convert } from '../src/blocks/deep/m08/explainers/versions';
import { gateOutcome } from '../src/blocks/deep/m08/explainers/finalizer';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));

describe('deep.work-queue model', () => {
  it('merges a burst into one reconcile and runs once per edit when they come apart', () => {
    expect(queueRun({ burst: 5, timing: 'together', owned: true }, new Set())).toMatchObject({ calls: 1, edits: 5, writes: 1 });
    expect(queueRun({ burst: 3, timing: 'apart', owned: false }, new Set())).toMatchObject({ calls: 3, writes: 3 });
  });
  it('a status write on every pass never settles', () => {
    expect(queueRun({ burst: 1, timing: 'together', owned: false }, new Set(['noisy'])).endless).toBe(true);
  });
});

describe('deep.version-roundtrip model', () => {
  it('with strategy None a field missing from the storage version is pruned, as on kube-apiserver 1.37.2', () => {
    const w = { image: 'trainer/web:1.0', replicas: '1', host: 'old.example.com' };
    const stored = convert(w, 'v1alpha1', 'v1', 'None');
    expect(stored.lost).toEqual(['host']);
    expect(convert(stored.fields, 'v1', 'v1alpha1', 'None').fields).not.toHaveProperty('host');
    // Stored in v1alpha1: host survives in etcd, reading v1 drops it, reading v1alpha1 keeps it.
    expect(convert(w, 'v1alpha1', 'v1alpha1', 'None').fields).toHaveProperty('host');
    expect(convert(w, 'v1alpha1', 'v1', 'None').fields).not.toHaveProperty('domain');
  });
  it('a webhook renames host to domain and back', () => {
    const v1 = convert({ host: 'a' }, 'v1alpha1', 'v1', 'Webhook').fields;
    expect(v1).toEqual({ domain: 'a' });
    expect(convert(v1, 'v1', 'v1alpha1', 'Webhook').fields).toEqual({ host: 'a' });
  });
});

describe('deep.finalizer-gate model', () => {
  it('without a finalizer the record outlives the site; with it nothing is left', () => {
    expect(gateOutcome({ finalizer: false, scope: 'object' }, new Set())).toMatchObject({ recordLeft: true, siteGone: true });
    expect(gateOutcome({ finalizer: true, scope: 'object' }, new Set())).toMatchObject({ recordLeft: false, siteGone: true });
  });
  it('a stopped operator leaves the object Terminating with the real namespace conditions', () => {
    expect(gateOutcome({ finalizer: true, scope: 'namespace' }, new Set(['down'])).stuck).toBe(true);
    const sc = M08_SCENES[2];
    const f = sc.run({ finalizer: true, scope: 'namespace' }, new Set(['down']));
    expect(f[f.length - 1].stop?.tool).toContain('web.example.com/dns-record in 1 resource instances');
  });
});

describe('every module-8 model', () => {
  const scenarios = (sc: Scene<any>) => {
    const d = defaults(sc);
    const out: { p: Params; b: Set<string> }[] = [{ p: d, b: new Set() }];
    for (const k of sc.knobs.filter((x) => !x.hidden)) {
      const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
      for (const v of values) out.push({ p: { ...d, [k.id]: v }, b: new Set() });
    }
    for (const b of sc.breaks ?? []) out.push({ p: d, b: new Set([b.id]) });
    return out;
  };

  for (const sc of M08_SCENES) {
    it(`${sc.id}: captions fit the reading time and every break stops with a tool message`, () => {
      for (const { p, b } of scenarios(sc)) {
        const frames: Frame<any>[] = sc.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) for (const lang of ['ru', 'en'] as const) {
          expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
          expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
        }
        if (b.size) expect(frames.some((f) => f.stop), `${sc.id} ${[...b]}`).toBe(true);
      }
    });

    it(`${sc.id}: mounts, steps through every frame, every element has a card`, () => {
      for (const lang of ['ru', 'en'] as const) {
        setLang(lang);
        const host = document.createElement('div');
        document.body.append(host);
        let done = 0;
        const reg = m08Explainers.find((e) => e.id === sc.id)!;
        const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
        const total = sc.run(defaults(sc), new Set()).length;
        for (let i = 0; i < total + 1; i++) {
          for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
        expect(done).toBe(1);
        m.dispose();
        host.remove();
      }
      setLang('ru');
    });
  }

  it('Russian captions have no style findings', () => {
    const findings: string[] = [];
    for (const sc of M08_SCENES) for (const { p, b } of scenarios(sc)) for (const f of sc.run(p, b)) for (const x of lintRuStyle(f.caption.ru)) findings.push(`${sc.id}/${f.id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});
