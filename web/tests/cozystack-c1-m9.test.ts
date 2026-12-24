// @vitest-environment jsdom
// Module 9 of «Cozystack для команд приложений» (the team's own Kubernetes
// cluster): the module shape, the order and minutes of its lessons, the names
// the 1.8.0 charts give, and the living model «Два кластера»: every
// prediction resolving to the answer the real system gives, the pool of one
// machine left to KubeVirt (maxUnhealthy 50% of one is zero), a card for
// every drawn element in both layouts, stepping through every frame in both
// languages, clean Russian captions.

import { describe, expect, it } from 'vitest';
import { setLang } from '../src/core/i18n';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { M9_CONCEPTS, M9_EXPLAINERS, M9_LESSONS, M9_MODULE, M9_QUIZ } from '../src/blocks/cozystack/c1/m9';
import { twoScene, type TwoState } from '../src/blocks/cozystack/c1/m9/explainers/two-clusters';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c1/labs/index.ts. */
export const PENDING_C1_LABS = [] as const;

checkModule('C1 module 9', M9_LESSONS, M9_CONCEPTS, M9_QUIZ, { 'cozystack-app-teams.lab-order-cluster': 'c1.order-cluster', 'cozystack-app-teams.lab-front-cluster': 'c1.front-cluster' }, 'cozystack-app-teams.m9-final', PENDING_C1_LABS);

it('lists the module 9 lessons in order with the minutes of the design (~180 min with practice)', () => {
  expect(M9_MODULE.lessons).toEqual([
    'cozystack-app-teams.own-cluster',
    'cozystack-app-teams.lab-order-cluster',
    'cozystack-app-teams.inside-cluster',
    'cozystack-app-teams.lab-front-cluster',
    'cozystack-app-teams.node-groups',
    'cozystack-app-teams.m9-final',
  ]);
  expect(M9_MODULE.title.ru).toBe('Модуль 9. Свой кластер Kubernetes');
  expect(M9_LESSONS.map((l) => l.minutes)).toEqual([20, 35, 20, 35, 20, 15]);
});

it('shows the living model «Два кластера» in the first lesson', () => {
  const l = M9_LESSONS[0];
  expect(l.sections.some((s) => s.kind === 'explainer' && s.explainer === 'cozy.x.two-clusters')).toBe(true);
});

it('names the objects as the 1.8.0 charts do', () => {
  const all = JSON.stringify(M9_LESSONS) + JSON.stringify(M9_QUIZ);
  for (const name of ['kubernetes-front-admin-kubeconfig', 'super-admin.conf', 'kubernetes-front-etcd', 'front-workers', 'tenantsecret', 'minReplicas', 'maxReplicas', 'u1.medium', 'controlPlane.replicas', 'must start with', 'runStrategy: Always', 'maxUnhealthy']) expect(all, name).toContain(name);
});

describe('the model «Два кластера»', () => {
  const scene = twoScene;
  const breaks = (scene.breaks ?? []).map((b) => b.id);
  const defaults = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  const run = (p: Record<string, unknown>, b: Set<string>) => scene.run({ ...defaults, ...p } as never, b);
  const params: Record<string, unknown>[] = [{}, { cp: '1' }, { workers: 1 }, { workers: 3 }, { web: 1 }, { web: 4 }, { cp: '1', workers: 1, web: 3 }];
  const cases: [Record<string, unknown>, Set<string>][] = params.flatMap((p) => [[p, new Set<string>()] as [Record<string, unknown>, Set<string>], ...breaks.map((b): [Record<string, unknown>, Set<string>] => [p, new Set([b])])]);

  it('is registered in the course block', () => {
    expect(M9_EXPLAINERS.map((e) => [e.id, e.block])).toEqual([['cozy.x.two-clusters', 'cozystack-app-teams']]);
  });

  it('builds the cluster up to the pods of web and leaves the API answering when nothing breaks', () => {
    const last = run({}, new Set()).at(-1)!.state;
    expect(last.api).toBe(true);
    expect(last.nodes).toEqual(['ready', 'ready']);
    expect(last.pods.every((n) => n >= 0)).toBe(true);
  });

  it('stops kubectl only with a single control plane instance', () => {
    const one = run({ cp: '1' }, new Set(['cp-node']));
    const lost = one.find((f) => f.id === 'cp-lost')!;
    expect(lost.state.api).toBe(false);
    expect(one.find((f) => f.id === 'cp-gone')!.stop?.tool).toContain('WorkloadsReady=False');
    expect(run({}, new Set(['cp-node'])).find((f) => f.id === 'cp-lost')!.state.api).toBe(true);
    for (const p of [{}, { cp: '1' }]) expect(run(p, new Set(['cp-node'])).at(-1)!.state.api).toBe(true);
  });

  it('shows the same chain in a pool of any size: KubeVirt restarts the machine, the MachineHealthCheck replaces it only when maxUnhealthy allows', () => {
    for (const workers of [1, 2, 3]) {
      const frames = run({ workers }, new Set(['worker']));
      expect(frames.map((f) => f.id).slice(-5), String(workers)).toEqual(['vm-lost', 'evict', 'kubevirt', 'mhc', 'rejoin']);
      expect(frames.find((f) => f.id === 'kubevirt')!.caption.en).toContain('runStrategy: Always');
      expect(frames.find((f) => f.id === 'vm-lost')!.state.platDown).toBe(2);
    }
    for (const workers of [2, 3]) {
      const mhc = run({ workers }, new Set(['worker'])).find((f) => f.id === 'mhc')!.state;
      expect(mhc.nodes[0]).toBe('new');
      // the new machine registers under a new name, and the old node is gone from the output
      expect(mhc.names[0]).not.toBe('kubernetes-front-workers-7b9f6-k2x4q');
      expect(mhc.names).not.toContain('kubernetes-front-workers-7b9f6-k2x4q');
    }
    const one = run({ workers: 1 }, new Set(['worker']));
    expect(one.find((f) => f.id === 'evict')!.state.pods.every((n) => n < 0)).toBe(true);
    const mhc = one.find((f) => f.id === 'mhc')!;
    expect(mhc.state.nodes[0]).toBe('ready');
    expect(mhc.state.names[0]).toBe('kubernetes-front-workers-7b9f6-k2x4q');
    expect(one.at(-1)!.state.pods.every((n) => n >= 0)).toBe(true);
  });

  it('puts the platform nodes under everything: a node going down stops what ran on it', () => {
    const frames = run({ cp: '2' }, new Set(['cp-node']));
    expect(frames.map((f) => f.id).slice(0, 4)).toEqual(['platform', 'etcd', 'cp', 'api']);
    const lost = frames.find((f) => f.id === 'cp-lost')!;
    expect(lost.state.platDown).toBe(0);
    expect(lost.state.cpNode[0]).toBe(0);
    expect(frames.at(-1)!.state.cpNode[0]).not.toBe(0);
  });

  it('prints kubectl as it prints, with AGE and aligned columns, and a real error without an API server', () => {
    const below = (f: Frame<TwoState>) => (scene.below!(f, defaults as never, {} as never, [], 0) as HTMLElement).textContent!;
    const ok = run({}, new Set()).at(-1)!;
    const text = below(ok);
    expect(text).toMatch(/NAME\s+STATUS\s+ROLES\s+AGE\s+VERSION/);
    const lines = text.split('\n');
    const head = lines.find((l) => l.startsWith('NAME'))!;
    const row = lines.find((l) => l.startsWith('kubernetes-front-workers'))!;
    expect(row.indexOf('Ready')).toBe(head.indexOf('STATUS'));
    const down = run({ cp: '1' }, new Set(['cp-node'])).find((f) => f.id === 'cp-lost')!;
    expect(below(down)).toContain('Unable to connect to the server');
  });

  // goldens/1.8.0/live-2026-12-17/claim1-tenant-apiserver-eof.txt: a ready endpoint that does not answer gives a TLS
  // handshake timeout, an endpoint that is not ready (or no pod) gives EOF.
  it('times kubectl out while the endpoint is still ready, and prints EOF once it is gone', () => {
    const below = (f: Frame<TwoState>) => (scene.below!(f, defaults as never, {} as never, [], 0) as HTMLElement).textContent!;
    const frames = run({ cp: '1' }, new Set(['cp-node']));
    const ids = frames.map((f) => f.id);
    expect(ids.indexOf('cp-gone')).toBe(ids.indexOf('cp-lost') + 1);
    const hang = below(frames.find((f) => f.id === 'cp-lost')!);
    expect(hang).toContain('Unable to connect to the server: net/http: TLS handshake timeout');
    expect(hang).not.toContain('EOF');
    const gone = below(frames.find((f) => f.id === 'cp-gone')!);
    expect(gone).toContain('Unable to connect to the server: EOF');
    expect(frames.find((f) => f.id === 'cp-lost')!.caption.en).toContain('TLS handshake timeout');
    expect(frames.find((f) => f.id === 'cp-gone')!.caption.ru).toContain('`Unable to connect to the server: EOF`');
  });

  it('resolves every prediction to the answer of the real system', () => {
    const when: Record<string, [Record<string, unknown>, string, string]> = {
      'cp-one': [{ cp: '1' }, 'cp-node', 'api-down'],
      'cp-two': [{ cp: '2' }, 'cp-node', 'works'],
      'worker-many': [{ workers: 2 }, 'worker', 'moved'],
      'worker-one': [{ workers: 1 }, 'worker', 'restart'],
    };
    expect(Object.keys(when).sort()).toEqual((scene.asks ?? []).map((a) => a.id).sort());
    for (const a of scene.asks ?? []) {
      const [p, b, want] = when[a.id];
      const pp = { ...defaults, ...p };
      expect(a.trigger({ kind: 'break', id: b, on: true } as never, pp as never), a.id).toBe(true);
      const r = a.resolve(run(p, new Set([b])), pp as never);
      expect(a.options.map((o) => o.id), a.id).toContain(r);
      expect(r, a.id).toBe(want);
    }
  });

  it('asks the prediction when the number of instances changes with the break on (СХЕ-3/2)', () => {
    const ask = (id: string) => (scene.asks ?? []).find((a) => a.id === id)!;
    const on = new Set(['cp-node']);
    expect(ask('cp-one').trigger({ kind: 'param', id: 'cp', value: 1 } as never, { ...defaults, cp: 2 } as never, on)).toBe(true);
    expect(ask('cp-two').trigger({ kind: 'param', id: 'cp', value: 2 } as never, { ...defaults, cp: 1 } as never, on)).toBe(true);
    expect(ask('cp-one').trigger({ kind: 'param', id: 'cp', value: 1 } as never, { ...defaults, cp: 2 } as never, new Set())).toBe(false);
  });

  it('stops with a tool message where a break stops the team, and captions fit the reading time', () => {
    for (const [p, b] of cases) {
      const frames: Frame<TwoState>[] = run(p, b);
      expect(frames.length).toBeGreaterThan(5);
      for (const f of frames) for (const lang of ['ru', 'en'] as const) {
        expect(f.caption[lang].length, `${f.id} ${lang}`).toBeGreaterThan(20);
        expect(3000 + 45 * f.caption[lang].length, `${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
      }
      for (const f of frames) if (f.stop) expect(f.stop.tool, f.id).toBeTruthy();
      if (b.has('worker')) expect(frames.some((f) => f.stop?.tool?.includes('NotReady'))).toBe(true);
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
      const m = M9_EXPLAINERS[0].mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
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

  it('Russian captions, cards, knobs and predictions have no style findings', () => {
    const texts: [string, string][] = [];
    for (const [p, b] of cases) for (const f of run(p, b)) {
      texts.push([f.id, f.caption.ru]);
      if (f.stop?.note) texts.push([`${f.id} note`, f.stop.note.ru]);
    }
    for (const [id, c] of Object.entries(scene.cards)) { texts.push([`card ${id}`, c.what.ru]); texts.push([`card ${id} who`, c.who.ru]); }
    for (const a of scene.asks ?? []) { texts.push([`ask ${a.id}`, a.prompt.ru]); texts.push([`ask ${a.id} why`, a.why.ru]); for (const o of a.options) texts.push([`ask ${a.id}.${o.id}`, o.text.ru]); }
    for (const k of scene.knobs) texts.push([`knob ${k.id}`, k.label.ru]);
    for (const b of scene.breaks ?? []) texts.push([`break ${b.id}`, b.label.ru]);
    texts.push(['summary', scene.summary.ru]);
    const findings: string[] = [];
    for (const [id, ru] of texts) {
      for (const x of lintRuStyle(ru.replace(/`[^`]*`/g, 'код'))) findings.push(`${id}: [${x.rules.join(',')}] ${x.sentence}`);
      if (/(^|[^а-яё])(молча|против)([^а-яё]|$)|планировщик|выпуск|сервер\w* API/i.test(ru)) findings.push(`${id}: forbidden form`);
    }
    expect([...new Set(findings)]).toEqual([]);
  });
});
