// @vitest-environment jsdom
// The three living models of course C2 against the findings of the diagram
// review of 29.12.2026 (reviews/C2/round-2026-12-29/r07-diagrams.ru.md) and
// the fact check of the package chain (r04-factcheck, m1-2/1): every class a
// model draws and every legend swatch has a CSS rule, the colour of a group
// fills exactly the tenants where it holds, the group chip covers no tenant
// and no answer, an order lies on Nordline's bar, the shrink break shows the
// shrink first, an application order ends at its pods, the `*-rd`
// HelmReleases wait for the whole engine, and the answer of the chain's
// prediction is not on screen while the question is open.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { M1_EXPLAINERS } from '../src/blocks/cozystack/c2/m1';
import { chainScene, NODES, threadCls, type ChainState } from '../src/blocks/cozystack/c2/m1/explainers/chain';
import { levelsScene, podsRefusal, type LevelsState } from '../src/blocks/cozystack/c2/m3/explainers/levels';
import { treeRightsScene } from '../src/blocks/cozystack/c2/m4/explainers/tree-rights';

const css = ['src/blocks/deep/explainers/explainers.css', 'src/blocks/cozystack/c2/explainers.css'].map((f) => readFileSync(f, 'utf8')).join('\n');
const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));
const drawn = (sc: Scene<any>, f: Frame<any>, p: Params = defaults(sc)) => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  sc.draw!(g, f, { narrow: false, p, animate: false } as never);
  return g;
};
const rectOf = (r: Element) => ({ x: Number(r.getAttribute('x')), y: Number(r.getAttribute('y')), w: Number(r.getAttribute('width')), h: Number(r.getAttribute('height')) });
const overlap = (a: ReturnType<typeof rectOf>, b: ReturnType<typeof rectOf>) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('the colours of the C2 models have rules', () => {
  // Classes the shared kit gives meaning without a rule of their own.
  const BARE = new Set(['dx-pop', 'dx-focus', 'pale']);
  for (const sc of [chainScene, levelsScene, treeRightsScene] as Scene<any>[]) {
    it(`${sc.id}: every drawn class and every legend swatch is styled`, () => {
      const seen = new Set<string>();
      const p = defaults(sc);
      const runs: [Params, Set<string>][] = [[p, new Set()], ...(sc.breaks ?? []).map((b) => [p, new Set([b.id])] as [Params, Set<string>])];
      if (sc === levelsScene) for (const order of ['staging-5', 'app-2', 'dev-3']) runs.push([{ ...p, order, nordlineUsed: '3' }, new Set()], [{ ...p, order }, new Set(['shrink'])]);
      for (const [pp, b] of runs) for (const f of sc.run(pp, b)) for (const node of Array.from(drawn(sc, f, pp).querySelectorAll('[class]'))) for (const c of node.getAttribute('class')!.split(/\s+/)) if (c) seen.add(c);
      for (const c of seen) if (!BARE.has(c)) expect(css, `.${c}`).toMatch(new RegExp(`\\.${c.replace(/-/g, '\\-')}(?![\\w-])`));
      for (const l of sc.legend ?? []) expect(css, l.cls).toMatch(new RegExp(`\\.dx-sw\\.${l.cls}(?![\\w-])`));
    });
  }
});

describe('«Права по дереву»', () => {
  const sc = treeRightsScene;
  const run = (p: Params, b = new Set<string>()) => sc.run({ ...defaults(sc), ...p }, b);
  it('fills with the group’s colour exactly the tenants where it holds (СХЕ-2/1)', () => {
    const f = run({ group: 'nordline-admin', where: 'dev', action: 'order' }).find((x) => x.id === 'flow')!;
    const g = drawn(sc, f);
    const cls = (id: string) => g.querySelector(`[data-card="${id}"] rect`)!.getAttribute('class');
    expect(cls('nordline')).toBe('box x2-run');
    expect(cls('dev')).toBe('box x2-run');
    for (const id of ['vellum', 'orders', 'analytics', 'root']) expect(cls(id), id).toBe('box');
  });
  it('puts the group chip where it covers no tenant and no answer (СХЕ-4/1)', () => {
    for (const group of ['vellum-super-admin', 'nordline-super-admin', 'nordline-admin', 'dev-admin', 'analytics-use', 'analytics-view']) {
      const frames = run({ group, where: 'dev', action: 'get' });
      const g = drawn(sc, frames.at(-1)!);
      const chip = rectOf(g.querySelector('[data-card="group"] rect')!);
      expect(chip.x + chip.w, group).toBeLessThanOrEqual(sc.size(false).w);
      for (const node of Array.from(g.querySelectorAll('[data-card]'))) {
        const id = node.getAttribute('data-card')!;
        if (id === 'group') continue;
        expect(overlap(chip, rectOf(node.querySelector('rect')!)), `${group} covers ${id}`).toBe(false);
      }
    }
  });
  it('shows the break’s group, action and tenant on the controls while the break is on (СХЕ-7/1)', () => {
    const f = run({ group: 'analytics-view', where: 'analytics', action: 'get' }, new Set(['contractor-wide'])).at(-1)!;
    expect(sc.knobsFor!(f, defaults(sc))).toEqual({ group: 'nordline-admin', where: 'nordline', action: 'order' });
  });
});

describe('«Квота в три уровня»', () => {
  const sc = levelsScene;
  const run = (p: Params, b = new Set<string>()) => sc.run({ ...defaults(sc), ...p }, b);
  it('lays the order on Nordline’s bar, the part past the remainder in red (СХЕ-2/2)', () => {
    const frames = run({ order: 'staging-5' });
    const f = frames.find((x) => x.id === 'refused')! as Frame<LevelsState>;
    expect(f.state.want).toEqual({ name: 'staging', n: 5, start: 2, left: 4 });
    const bar = drawn(sc, f).querySelector('[data-card="nordline"]')!;
    expect(bar.querySelector('.x2-want')).not.toBeNull();
    expect(bar.querySelector('.x2-over')).not.toBeNull();
    expect(bar.textContent).toContain('4');
  });
  it('accepts an application and refuses its pods by the pool quota, as transcripts/10 recorded it (СХЕ-2/2)', () => {
    const frames = run({ order: 'app-2', nordlineUsed: '3' });
    const last = frames.at(-1)! as Frame<LevelsState>;
    expect(frames.map((f) => f.id)).toEqual(['vellum', 'nordline', 'used', 'order', 'pods-refused']);
    expect(last.state.message).toBe(podsRefusal(2, 3, 4));
    expect(last.state.message).toMatch(/forbidden: exceeded quota: tenant-quota-allocated, requested: limits\.cpu=2, used: limits\.cpu=3, limited: limits\.cpu=4$/);
    expect(last.stop).toBeTruthy();
    expect((run({ order: 'app-2' }).at(-1)! as Frame<LevelsState>).state).toMatchObject({ order: 'running', nordline: { used: 2 } });
  });
  it('shows the shrink first when the break is turned on with an order chosen, and names a negative remainder (СХЕ-3/1)', () => {
    const p = { ...defaults(sc), order: 'staging-5' };
    const frames = sc.run(p, new Set(['shrink']));
    expect(frames[sc.jump!({ kind: 'break', id: 'shrink', on: true }, frames, p)!].id).toBe('shrink');
    const refused = frames.find((f) => f.id === 'refused')!;
    // The negative remainder is printed with the minus sign, like the other signs of the sum (v07 Н-6).
    expect(refused.caption.ru).toMatch(/1 − 2 − 0 = −1/);
    expect(refused.caption.ru).toMatch(/Остаток отрицательный/);
    expect(drawn(sc, refused).querySelector('[data-card="nordline"]')!.textContent).toContain('остаток −1');
  });
  it('says «до 1 процессора» after «до» (v07 Н-6)', () => {
    const shrink = run({}, new Set(['shrink'])).find((f) => f.id === 'shrink')!;
    expect(shrink.caption.ru).toContain('до 1\u00a0процессора,');
  });
  it('says that the quota of `dev` is raised, not that a tenant is created (v07 Н-8)', () => {
    const accepted = run({ order: 'dev-3' }).find((f) => f.id === 'accepted')!;
    expect(accepted.caption.ru).toContain('квота `dev` увеличена');
    expect(accepted.caption.ru).not.toContain('тенант создан');
    expect(accepted.caption.en).toContain('the quota of `dev` is raised');
    expect(run({ order: 'staging-2' }).find((f) => f.id === 'accepted')!.caption.ru).toContain('тенант создан');
  });
  it('stacks the labels of narrow shares above the bar instead of printing them over each other (v07 Н-2)', () => {
    const f = run({}, new Set(['shrink'])).find((x) => x.id === 'shrink')!;
    const above = Array.from(drawn(sc, f).querySelectorAll('[data-card="vellum"] text')).filter((t) => /^(orders|analytics|nordline) \d+$/.test(t.textContent ?? ''));
    expect(above).toHaveLength(3);
    // Estimated at 6.4 px a sign: no two labels on one row share any width.
    const boxes = above.map((t) => ({ x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')) - 10, w: (t.textContent ?? '').length * 6.4, h: 12 }));
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(overlap(a, b)).toBe(false);
  });
});

describe('«Цепочка пакетов»', () => {
  const sc = chainScene;
  const run = (p: Params, b = new Set<string>()) => sc.run({ ...defaults(sc), ...p }, b);
  it('makes the *-rd HelmReleases wait for the whole engine, the console included (r04 m1-2/1)', () => {
    expect(NODES.find((n) => n.id === 'rd')!.deps).toEqual(expect.arrayContaining(['adcrd', 'controller', 'api', 'dashboard']));
    const frames = run({});
    const readyAt = (id: string) => frames.findIndex((f) => (f.state as ChainState).nodes[id].st === 'ready');
    expect(readyAt('rd')).toBeGreaterThan(readyAt('dashboard'));
    expect(readyAt('api')).toBeLessThan(readyAt('rd'));
  });
  it('installs Keycloak after the CloudNativePG operator, as keycloak.yaml at v1.8.0 says (v03-04 m1-2/3)', () => {
    expect(NODES.find((n) => n.id === 'keycloak')!.deps).toEqual(expect.arrayContaining(['cilium', 'pgop']));
    const frames = run({});
    const readyAt = (id: string) => frames.findIndex((f) => (f.state as ChainState).nodes[id].st === 'ready');
    expect(readyAt('keycloak')).toBeGreaterThan(readyAt('pgop'));
    expect(readyAt('pgop')).toBeGreaterThan(readyAt('certmgr'));
  });
  it('draws a waiting thread differently from one held by an error (СХЕ-4/3)', () => {
    const stall = run({}, new Set(['no-sc'])).find((f) => f.id === 'stall')!.state as ChainState;
    expect(threadCls(stall, 'keycloak', 'kcop')).toBe('wire-err');
    expect(threadCls(stall, 'adcrd', 'controller')).toBe('wire-thin');
    expect(threadCls(stall, 'pgop', 'keycloak')).toBe('wire-dash');
    expect(threadCls(stall, 'gateway', 'cilium')).toBe('wire');
  });
  it('keeps the answer of its prediction off the screen while the question is open (СХЕ-6/1)', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const m = M1_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => {}, record: () => {}, openDoc: () => {} });
    const brk = [...host.querySelectorAll<HTMLInputElement>('.dx-breaks input')].find((i) => i.getAttribute('data-dx-key') === 'brk-no-sc')!;
    brk.checked = true;
    brk.dispatchEvent(new Event('change'));
    const ask = host.querySelector('.dx-ask:not(.dx-verdict)')!;
    expect(ask).not.toBeNull();
    const right = sc.asks!.find((a) => a.id === 'keycloak-msg')!;
    expect(ask.textContent!.replace(/\u00a0/g, ' ')).toContain(right.prompt.ru.slice(0, 30));
    const copy = host.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('.dx-ask').forEach((x) => x.remove());
    const outside = copy.textContent ?? '';
    expect(outside).toContain('dependency');
    expect(outside).not.toMatch(/stalled resources/);
    m.dispose();
    host.remove();
  });
});
