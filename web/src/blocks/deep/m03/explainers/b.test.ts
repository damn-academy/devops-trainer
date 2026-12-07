// @vitest-environment jsdom
// Living models of module 3, part B: deep.loops, deep.owner-threads,
// deep.lease-race, deep.field-owners.
import { describe, expect, it } from 'vitest';
import { setLang } from '../../../../core/i18n';
import { lintRuStyle } from '../../../../../scripts/lint-ru-style.mjs';
import { register, type Frame, type Params, type Scene } from '../../explainers/kit';
import { healed, loopsRun, loopsScene, total } from './loops';
import { ownersRun, ownersScene, podsAlive } from './owners';
import { CONFLICT, leaders, leaseRun, leaseScene } from './lease';
import { CONFLICT_MSG, fieldsRun, fieldsScene, ownersOf } from './fields';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));
const none = new Set<string>();

describe('deep.loops model', () => {
  it('starts with three running pods and matching dials', () => {
    const f = loopsRun({ events: '' }, none);
    expect(total(f[f.length - 1].state)).toBe(3);
    expect(healed(f)).toBe(true);
  });
  it('a deleted pod is replaced by a new pod with another name', () => {
    const before = loopsRun({ events: '' }, none);
    const f = loopsRun({ events: ';kill' }, none);
    expect(healed(f)).toBe(true);
    const names = (x: Frame<any>) => x.state.rss[0].pods.map((p: { name: string }) => p.name);
    expect(names(f[f.length - 1])).not.toEqual(names(before[before.length - 1]));
  });
  it('replicas: 4 goes through the ReplicaSet to a fourth pod', () => {
    const f = loopsRun({ events: ';scale' }, none);
    expect(total(f[f.length - 1].state)).toBe(4);
  });
  it('a new image makes a second ReplicaSet and moves all pods to it', () => {
    const f = loopsRun({ events: ';image' }, none);
    const s = f[f.length - 1].state;
    expect(s.rss).toHaveLength(2);
    expect(s.rss[0].want).toBe(0);
    expect(s.rss[1].pods).toHaveLength(3);
    // never fewer than three pods during the rollout
    for (const x of f.slice(3)) expect(total(x.state)).toBeGreaterThanOrEqual(3);
  });
  it('with kube-controller-manager stopped nobody replaces the pod', () => {
    const f = loopsRun({ events: ';kill' }, new Set(['kcm']));
    expect(healed(f)).toBe(false);
    expect(f.some((x) => x.stop)).toBe(true);
  });
});

describe('deep.owner-threads model', () => {
  it('background and foreground delete the pods, orphan keeps them', () => {
    expect(podsAlive(ownersRun({ cascade: 'background', events: ';delete' }, none))).toBe(0);
    expect(podsAlive(ownersRun({ cascade: 'foreground', events: ';delete' }, none))).toBe(0);
    expect(podsAlive(ownersRun({ cascade: 'orphan', events: ';delete' }, none))).toBe(3);
  });
  it('foreground deletes the pods first and the Deployment last', () => {
    const f = ownersRun({ cascade: 'foreground', events: ';delete' }, none);
    const podsGone = f.findIndex((x) => x.state.pods.every((p) => p.life === 'gone'));
    const deployGone = f.findIndex((x) => x.state.deploy.life === 'gone');
    expect(podsGone).toBeGreaterThan(0);
    expect(deployGone).toBeGreaterThan(podsGone);
  });
  it('a new Deployment adopts the orphaned ReplicaSet with its new uid', () => {
    const f = ownersRun({ cascade: 'orphan', events: ';delete;recreate' }, none);
    const s = f[f.length - 1].state;
    expect(s.rs.owner).toBe(s.deploy.uid);
    expect(s.deploy.uid).not.toBe(f[0].state.deploy.uid);
    expect(podsAlive(f)).toBe(3);
  });
  it('without the garbage collector the dependents stay', () => {
    for (const cascade of ['background', 'foreground', 'orphan']) {
      const f = ownersRun({ cascade, events: '' }, new Set(['gc']));
      expect(podsAlive(f)).toBe(3);
      expect(f.some((x) => x.stop)).toBe(true);
    }
  });
});

describe('deep.lease-race model', () => {
  it('exactly one copy leads at any time', () => {
    for (const hang of [false, true]) for (const f of leaseRun(15, hang)) expect(leaders(f)).toBeLessThanOrEqual(1);
    const won = leaseRun(15, false).find((x) => x.id === 'won')!;
    expect(won.state.writes.filter((w) => w.ok)).toHaveLength(1);
    expect(won.state.writes.filter((w) => !w.ok)).toHaveLength(2);
  });
  it('a hung leader is replaced after the lease term', () => {
    for (const d of [10, 15, 30]) {
      const f = leaseRun(d, true);
      const hang = f.find((x) => x.id === 'hang')!;
      const take = f.find((x) => x.id === 'takeover')!;
      expect(take.state.holder).toBe('b');
      expect(take.state.renew! - hang.state.renew!).toBe(d);
      expect(take.state.transitions).toBe(2);
    }
  });
  it('the conflict text is the real one', () => {
    expect(CONFLICT).toMatch(/^Error from server \(Conflict\): Operation cannot be fulfilled on leases.coordination.k8s.io/);
  });
});

describe('deep.field-owners model', () => {
  it('the old manifest conflicts with the autoscaler and changes nothing', () => {
    const f = fieldsRun('plain', false);
    const last = f[f.length - 1];
    expect(last.stop?.tool).toBe(CONFLICT_MSG);
    expect(ownersOf(last, 'spec.replicas')).toEqual(['autoscaler']);
  });
  it('force takes the field, drop leaves it, the same value shares it', () => {
    const last = (x: Frame<any>[]) => x[x.length - 1];
    expect(ownersOf(last(fieldsRun('force', false)), 'spec.replicas')).toEqual(['kubectl']);
    expect(ownersOf(last(fieldsRun('drop', false)), 'spec.replicas')).toEqual(['autoscaler']);
    expect(ownersOf(last(fieldsRun('same', false)), 'spec.replicas').sort()).toEqual(['autoscaler', 'kubectl']);
  });
  it('client-side apply overwrites the field without a conflict', () => {
    const last = fieldsRun('plain', true).at(-1)!;
    expect(ownersOf(last, 'spec.replicas')).toEqual(['csa']);
    expect(last.stop?.tool).toContain('deployment.apps/shop configured');
  });
  it('status is owned by kube-controller-manager through the status subresource', () => {
    const f = fieldsRun('drop', false);
    expect(f[f.length - 1].state.fields.find((x) => x.path === 'status.replicas')!.owners[0]).toEqual({ m: 'kcm', op: 'Update', sub: 'status' });
  });
});

const scenes: Scene<any>[] = [loopsScene, ownersScene, leaseScene, fieldsScene];

describe('module 3 explainers, part B', () => {
  const scenarios = (sc: Scene<any>) => {
    const d = defaults(sc);
    const out: { p: Params; b: Set<string> }[] = [{ p: d, b: new Set() }];
    for (const k of sc.knobs.filter((x) => !x.hidden)) {
      const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
      for (const v of values) out.push({ p: { ...d, [k.id]: v }, b: new Set() });
    }
    for (const a of sc.actions ?? []) out.push({ p: a.apply({ ...d }), b: new Set() });
    for (const b of sc.breaks ?? []) {
      out.push({ p: d, b: new Set([b.id]) });
      for (const a of sc.actions ?? []) out.push({ p: a.apply({ ...d }), b: new Set([b.id]) });
    }
    return out;
  };

  for (const sc of scenes) {
    it(`${sc.id}: captions fit the reading time and every break stops with a tool message`, () => {
      for (const { p, b } of scenarios(sc)) {
        const frames: Frame<any>[] = sc.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        expect(new Set(frames.map((f) => f.id)).size, `${sc.id} unique frame ids`).toBe(frames.length);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
          }
        }
        if (b.size) expect(frames.some((f) => f.stop), `${sc.id} ${[...b]}`).toBe(true);
      }
    });

    it(`${sc.id}: mounts, steps through every frame, every element has a card, actions work`, () => {
      const reg = register(sc);
      for (const lang of ['ru', 'en'] as const) {
        for (const narrow of [false, true]) {
          setLang(lang);
          const host = document.createElement('div');
          document.body.append(host);
          let done = 0;
          const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
          const total = sc.run(defaults(sc), new Set()).length;
          const check = () => {
            for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          };
          for (let i = 0; i < total + 1; i++) {
            check();
            const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
            if (opt) opt.click();
            host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
          }
          expect(done).toBe(1);
          // every action button and every break, with its prediction answered
          for (const key of Array.from(host.querySelectorAll<HTMLElement>('[data-dx-key^="act-"], [data-dx-key^="brk-"]')).map((x) => x.dataset.dxKey!)) {
            const b = host.querySelector<HTMLElement>(`[data-dx-key="${key}"]`);
            if (!b) continue;
            b.click();
            host.querySelector<HTMLButtonElement>('.dx-ask-opts button')?.click();
            check();
            for (let i = 0; i < 12; i++) host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
            host.querySelector<HTMLButtonElement>('.dx-ask-opts button')?.click();
            check();
          }
          expect(host.querySelector('.dx-count')).not.toBeNull();
          void narrow;
          m.dispose();
          host.remove();
        }
      }
      setLang('ru');
    });
  }

  it('every card names who creates the element', () => {
    for (const sc of scenes) for (const [id, c] of Object.entries(sc.cards)) {
      expect(c.what.ru.length, `${sc.id}/${id}`).toBeGreaterThan(40);
      expect(c.who.en.length, `${sc.id}/${id}`).toBeGreaterThan(10);
    }
  });

  it('Russian captions pass the style linter', () => {
    const findings: string[] = [];
    for (const sc of scenes) for (const { p, b } of scenarios(sc)) for (const f of sc.run(p, b)) for (const x of lintRuStyle(f.caption.ru)) findings.push(`${sc.id}/${f.id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});
