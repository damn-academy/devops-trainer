// @vitest-environment jsdom
// Living models of module 3, part A: the request desk, the revision ledger and
// the etcd quorum. Model rules first, then the checks every deep explainer
// passes (captions fit the reading time, breaks stop with a tool message,
// every element has a card, the mount steps through to the end).
import { describe, expect, it } from 'vitest';
import { setLang } from '../../../../core/i18n';
import { lintRuStyle } from '../../../../../scripts/lint-ru-style.mjs';
import { register, type Frame, type Params, type Scene } from '../../explainers/kit';
import { MSG, pathOf, requestScene } from './request';
import { CONFLICT, accepts, canResume, expired, revisionsScene } from './revisions';
import { NO_LEADER, TIMEOUT, quorumOf, quorumScene, tolerates } from './quorum';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));
const scenes: Scene<any>[] = [requestScene, revisionsScene, quorumScene];

describe('deep.request-desk model', () => {
  it('a write passes rights, defaults and the schema before etcd; a read skips the middle', () => {
    expect(pathOf('create')).toEqual(['kubectl', 'gate', 'defaults', 'validate', 'etcd', 'watch']);
    expect(pathOf('get')).toEqual(['kubectl', 'gate', 'etcd']);
    expect(pathOf('dry')).not.toContain('etcd');
  });
  it('a create stores the object with a resourceVersion and wakes the controller', () => {
    const f = requestScene.run(defaults(requestScene), new Set());
    expect(f.at(-1)!.state.notified).toBe(true);
    expect(f.some((x) => x.state.stored && x.state.rv)).toBe(true);
  });
  it('dry-run never stores', () => {
    const f = requestScene.run({ ...defaults(requestScene), verb: 'dry' }, new Set());
    expect(f.some((x) => x.state.stored)).toBe(false);
  });
  it('replicas -1 stops at the schema check with the real 422 text, before etcd', () => {
    const f = requestScene.run(defaults(requestScene), new Set(['invalid']));
    const stop = f.find((x) => x.stop)!;
    expect(stop.state.failed).toBe('validate');
    expect(stop.stop!.tool).toContain(MSG.invalid);
    expect(stop.stop!.tool).toContain('must be greater than or equal to 0');
    expect(f.some((x) => x.state.stored)).toBe(false);
  });
  it('a user without rights stops at the first window with 403', () => {
    const f = requestScene.run(defaults(requestScene), new Set(['forbidden']));
    expect(f.find((x) => x.stop)!.state.failed).toBe('gate');
    expect(f.find((x) => x.stop)!.stop!.tool).toMatch(/Forbidden.*User "developer" cannot create resource "deployments" in API group "apps"/);
  });
});

describe('deep.revisions model', () => {
  it('the optimistic lock accepts only the current resourceVersion, or none', () => {
    expect(accepts(356, 356)).toBe(true);
    expect(accepts(356, 354)).toBe(false);
    expect(accepts(356, null)).toBe(true);
    expect(CONFLICT).toContain('the object has been modified; please apply your changes to the latest version and try again');
  });
  it('one shared counter: a write to another object does not move a’s resourceVersion', () => {
    const f = revisionsScene.run(defaults(revisionsScene), new Set());
    const other = f.find((x) => x.id === 'other')!.state;
    expect(other.ledger.at(-1)!.rev).toBe(355);
    expect(other.a!.rv).toBe(354);
  });
  it('Bob with a stale number gets 409, then retries; the watcher catches up from its bookmark', () => {
    const f = revisionsScene.run(defaults(revisionsScene), new Set());
    expect(f.find((x) => x.id === 'bob')!.state.conflict).toBe('409 Conflict');
    const last = f.at(-1)!.state;
    expect(last.a).toEqual({ rv: 357, color: 'red' });
    expect(last.watcher.got).toEqual(['MODIFIED a 354', 'MODIFIED a 356', 'MODIFIED a 357']);
  });
  it('without resourceVersion Alice’s edit is silently lost', () => {
    const f = revisionsScene.run(defaults(revisionsScene), new Set(['norv']));
    expect(f.at(-1)!.stop).toBeTruthy();
    expect(f.at(-1)!.state.a!.color).toBe('red');
  });
  it('after compaction the old bookmark gets 410 Expired with the real Status', () => {
    expect(canResume(354, 357)).toBe(false);
    expect(canResume(357, 357)).toBe(true);
    const f = revisionsScene.run(defaults(revisionsScene), new Set(['compacted']));
    expect(f.at(-1)!.stop!.tool).toContain(expired(354, 357));
    expect(expired(354, 357)).toContain('"reason":"Expired","code":410');
  });
  it('a connected watcher is not hurt by compaction', () => {
    const f = revisionsScene.run({ ...defaults(revisionsScene), away: false }, new Set(['compacted']));
    expect(f.some((x) => x.stop)).toBe(false);
  });
});

describe('deep.quorum model', () => {
  it('quorum is half plus one, and four members survive no more than three', () => {
    expect([1, 2, 3, 4, 5].map(quorumOf)).toEqual([1, 2, 2, 3, 3]);
    expect([1, 3, 4, 5].map(tolerates)).toEqual([0, 1, 1, 2]);
  });
  const run = (p: Partial<Params>, b: string[] = []) => quorumScene.run({ ...defaults(quorumScene), ...p } as Params, new Set(b));
  it('three members commit with one down and time out with two down', () => {
    expect(run({ down: 1 }).some((f) => f.state.committed)).toBe(true);
    const two = run({ down: 2 });
    expect(two.some((f) => f.state.committed)).toBe(false);
    expect(two.at(-1)!.stop!.tool).toBe(TIMEOUT);
  });
  it('a stopped leader is replaced when the rest are a majority, otherwise no leader', () => {
    const ok = run({ members: '5', leaderDown: true, down: 1 });
    expect(ok.find((f) => f.id === 'elect')!.state.members[1].role).toBe('leader');
    expect(ok.some((f) => f.state.committed)).toBe(true);
    const bad = run({ members: '3', leaderDown: true, down: 1 });
    expect(bad.at(-1)!.stop!.tool).toBe(NO_LEADER);
  });
  it('a split leaves the old leader in the minority unable to commit', () => {
    const f = run({ members: '5' }, ['split']);
    expect(f.find((x) => x.id === 'far')!.state.members[2].role).toBe('leader');
    expect(f.at(-1)!.stop!.tool).toBe(TIMEOUT);
  });
});

describe('module 3 explainers, part A', () => {
  const scenarios = (sc: Scene<any>) => {
    const d = defaults(sc);
    const out: { p: Params; b: Set<string> }[] = [{ p: d, b: new Set() }];
    for (const k of sc.knobs.filter((x) => !x.hidden)) {
      const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
      for (const v of values) out.push({ p: { ...d, [k.id]: v }, b: new Set() });
    }
    for (const a of sc.actions ?? []) out.push({ p: a.apply({ ...d }), b: new Set() });
    for (const b of sc.breaks ?? []) out.push({ p: d, b: new Set([b.id]) });
    return out;
  };

  for (const sc of scenes) {
    it(`${sc.id}: captions fit the reading time and every break stops with a tool message`, () => {
      for (const { p, b } of scenarios(sc)) {
        const frames: Frame<any>[] = sc.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
          }
        }
        if (b.size) expect(frames.some((f) => f.stop), `${sc.id} ${[...b]}`).toBe(true);
      }
    });

    it(`${sc.id}: every ask resolves to one of its options`, () => {
      for (const a of sc.asks ?? []) for (const { p, b } of scenarios(sc)) expect(a.options.map((o) => o.id)).toContain(a.resolve(sc.run(p, b), p));
    });

    it(`${sc.id}: mounts, steps through every frame, every element has a card`, () => {
      for (const lang of ['ru', 'en'] as const) {
        setLang(lang);
        for (const narrow of [false, true]) {
          const host = document.createElement('div');
          if (narrow) Object.defineProperty(host, 'clientWidth', { value: 360 });
          document.body.append(host);
          let done = 0;
          const m = register(sc).mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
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
      }
      setLang('ru');
    });
  }

  it('Russian captions pass the style linter', () => {
    const findings: string[] = [];
    const all = (sc: Scene<any>) => [
      ...scenarios(sc).flatMap(({ p, b }) => sc.run(p, b).flatMap((f) => [f.caption.ru, f.stop?.note.ru ?? ''])),
      sc.title.ru, sc.summary.ru,
      ...Object.values(sc.cards).flatMap((c) => [c.what.ru, c.who.ru]),
      ...(sc.asks ?? []).flatMap((a) => [a.prompt.ru, a.why.ru, ...a.options.map((o) => o.text.ru)]),
    ];
    for (const sc of scenes) for (const s of all(sc)) for (const x of lintRuStyle(s)) findings.push(`${sc.id}: [${x.rules.join(',')}] ${x.sentence}`);
    expect([...new Set(findings)]).toEqual([]);
  });
});
