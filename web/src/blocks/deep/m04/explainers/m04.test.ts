// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { setLang } from '../../../../core/i18n';
import { lintRuStyle } from '../../../../../scripts/lint-ru-style.mjs';
import type { Frame, Params, Scene } from '../../explainers/kit';
import { explainersM04 } from './index';
import { tetrisScene, run as tetrisRun, zoneCounts, busyDay, pickPreemption, PAY, type TState } from './tetris';
import { drainScene, run as drainRun, allowedFor } from './drain';
import { pressureScene, run as pressureRun, rank, podsFor, kernelVictim, oomAdj } from './pressure';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));
const webEnd = (f: Frame<TState>[]) => f.filter((x) => x.state.act === 'web').at(-1)!.state;
const webCount = (st: TState) => st.nodes.reduce((n, ps) => n + ps.filter((x) => x.app === 'web').length, 0);

describe('deep.tetris model', () => {
  const d = defaults(tetrisScene);
  it('without rules the emptiest node by requests takes most replicas', () => {
    const st = webEnd(tetrisRun(d, new Set()));
    expect(webCount(st)).toBe(4);
    expect(st.nodes[0].filter((x) => x.app === 'web')).toHaveLength(2);
    expect(st.nodes[3].filter((x) => x.app === 'web')).toHaveLength(0);
  });
  it('required anti-affinity puts one web pod per node and leaves the extra ones Pending', () => {
    const f = tetrisRun(d, new Set(['anti']));
    const st = webEnd(f);
    expect(st.nodes.every((ps) => ps.filter((x) => x.app === 'web').length === 1)).toBe(true);
    expect(st.pending).toHaveLength(2);
    expect(f.find((x) => x.stop)!.stop!.tool).toContain("4 node(s) didn't match pod anti-affinity rules");
  });
  it('preferred anti-affinity spreads pods without leaving any Pending', () => {
    const st = webEnd(tetrisRun({ ...d, anti: 'preferred', replicas: 6 }, new Set()));
    expect(webCount(st)).toBe(6);
    expect(Math.max(...st.nodes.map((ps) => ps.filter((x) => x.app === 'web').length))).toBe(2);
  });
  it('a strict zone spread keeps the skew at one', () => {
    for (const n of [3, 4, 5, 6]) {
      const zc = zoneCounts(webEnd(tetrisRun({ ...d, spread: 'dns', replicas: n }, new Set())).nodes);
      expect(Math.abs(zc['zone-a'] - zc['zone-b'])).toBeLessThanOrEqual(1);
      expect(zc['zone-a'] + zc['zone-b']).toBe(n);
    }
  });
  it('a tainted zone-b with DoNotSchedule lets exactly one replica run', () => {
    const f = tetrisRun({ ...d, replicas: 6, spread: 'dns' }, new Set(['zoneb']));
    expect(webCount(webEnd(f))).toBe(1);
    const tool = f.find((x) => x.stop)!.stop!.tool;
    expect(tool).toContain("2 node(s) didn't match pod topology spread constraints, 2 node(s) had untolerated taint {maintenance: true}");
    expect(tool).toContain('2 Preemption is not helpful for scheduling');
    expect(tetrisScene.asks![0].resolve(f, d)).toBe('one');
  });
  it('a tainted zone-b with ScheduleAnyway places every replica in zone-a', () => {
    const zc = zoneCounts(webEnd(tetrisRun({ ...d, replicas: 6, spread: 'anyway' }, new Set(['zoneb']))).nodes);
    expect(zc).toEqual({ 'zone-a': 6, 'zone-b': 0 });
  });
  it('without requests every web pod lands on worker-1 and real usage overflows', () => {
    const f = tetrisRun(d, new Set(['noreq']));
    const st = webEnd(f);
    expect(st.nodes[0].filter((x) => x.app === 'web')).toHaveLength(4);
    expect(f.find((x) => x.id === 'w-overflow')!.stop!.tool).toContain('Attempting to reclaim memory');
  });
  it('large requests run out of CPU with the real reason', () => {
    const f = tetrisRun({ ...d, cpu: 1500, replicas: 3 }, new Set());
    expect(f.find((x) => x.stop)!.stop!.tool).toContain('Insufficient cpu');
  });
  it('payments preempts the single cheapest victim and binds after it is gone', () => {
    const pick = pickPreemption(busyDay(), { name: 'payments', app: 'payments', cpu: PAY.cpu, mem: PAY.mem, use: 0, prio: 10000 })!;
    expect(pick.node).toBe(2);
    expect(pick.victims.map((x) => x.name)).toEqual(['batch-8']);
    const f = tetrisRun(d, new Set());
    const ids = f.map((x) => x.id);
    expect(ids.indexOf('b-pick')).toBeLessThan(ids.indexOf('b-bind'));
    expect(f.find((x) => x.id === 'b-pick')!.state.nominated).toBe(2);
    expect(f.at(-1)!.state.nodes[2].some((x) => x.app === 'payments')).toBe(true);
  });
  it('Never and a low priority leave payments Pending with the real wording', () => {
    expect(tetrisRun({ ...d, never: true }, new Set()).at(-1)!.stop!.tool).toContain('not eligible due to preemptionPolicy=Never');
    expect(tetrisRun({ ...d, prio: 1000 }, new Set()).at(-1)!.stop!.tool).toContain('4 No preemption victims found for incoming pod');
  });
});

describe('deep.drain model', () => {
  const d = defaults(drainScene);
  const drain = (p: Params = {}, b: string[] = []) => drainRun({ ...d, phase: 2, ...p }, new Set(b));
  it('counts ALLOWED DISRUPTIONS for minAvailable and maxUnavailable', () => {
    expect(allowedFor({ replicas: 3, mode: 'min', val: 2 }, 3)).toBe(1);
    expect(allowedFor({ replicas: 3, mode: 'min', val: 2 }, 2)).toBe(0);
    expect(allowedFor({ replicas: 4, mode: 'max', val: 2 }, 4)).toBe(2);
  });
  it('one pod on worker-1 passes the turnstile at once, the counter recovers after the new pod is ready', () => {
    const f = drain();
    expect(f.some((x) => x.id.endsWith('-bounce'))).toBe(false);
    expect(f.find((x) => x.id === 'ev1-pass')!.state.allowed).toBe(0);
    expect(f.at(-1)!.state.allowed).toBe(1);
    expect(f.find((x) => x.id === 'drained')!.state.lines).toContain('node/worker-1 drained');
  });
  it('two pods with a budget of one: the second is refused with 429 until the first replacement is ready', () => {
    const f = drain({ replicas: 4, val: 3 });
    const ids = f.map((x) => x.id);
    expect(ids).toContain('ev2-bounce');
    expect(ids.indexOf('ev2-ready')).toBeLessThan(ids.indexOf('ev2-pass'));
    expect(f.find((x) => x.id === 'ev2-bounce')!.state.lines.join('\n')).toContain("Cannot evict pod as it would violate the pod's disruption budget.");
    expect(f.at(-1)!.stop).toBeUndefined();
  });
  it('the readiness delay decides how many times drain retries', () => {
    const lines = (delay: number) => drain({ replicas: 4, val: 3, delay }).find((x) => x.id === 'ev2-bounce')!.state.lines.filter((l) => l.startsWith('error when evicting')).length;
    expect(lines(0)).toBe(1);
    expect(lines(30)).toBe(6);
  });
  it('minAvailable equal to replicas blocks forever', () => {
    const f = drainRun(d, new Set(['minall']));
    expect(f.at(-1)!.id).toBe('ev1-stuck');
    expect(f.at(-1)!.state.allowed).toBe(0);
  });
  it('no room: the replacement stays Pending and the counter never recovers', () => {
    const f = drainRun(d, new Set(['noroom']));
    expect(f.at(-1)!.stop!.tool).toContain('1 node(s) were unschedulable');
    expect(f.at(-1)!.state.allowed).toBe(0);
    expect(drain({ replicas: 4, val: 3 }, ['noroom']).at(-1)!.id).toBe('ev2-stuck');
  });
  it('without --ignore-daemonsets drain refuses and evicts nothing', () => {
    const f = drainRun(d, new Set(['nods']));
    expect(f.at(-1)!.stop!.tool).toContain('cannot delete DaemonSet-managed Pods (use --ignore-daemonsets to ignore)');
    expect(f.at(-1)!.state.pods.filter((x) => x.state === 'term')).toHaveLength(0);
  });
  it('cordon alone keeps every pod in place', () => {
    const f = drainRun({ ...d, phase: 1 }, new Set());
    expect(f.at(-1)!.state.cordoned).toBe(true);
    expect(f.at(-1)!.state.healthy).toBe(3);
  });
});

describe('deep.pressure model', () => {
  const d = defaults(pressureScene);
  it('ranks by exceeding the request, then priority, then usage above the request', () => {
    const ps = podsFor(d, new Set()).map((x) => (x.name === 'hog' ? { ...x, use: 1256 } : x));
    expect(rank(ps).map((r) => r.name)).toEqual(['hog', 'cache', 'report', 'web', 'db']);
    const cheap = podsFor({ ...d, cacheReq: 128 }, new Set()).map((x) => (x.name === 'hog' ? { ...x, use: 1256 } : x));
    expect(rank(cheap)[0].name).toBe('cache');
    const prio = podsFor({ ...d, reportPrio: 1000 }, new Set()).map((x) => (x.name === 'hog' ? { ...x, use: 1256 } : x));
    expect(rank(prio).map((r) => r.name).indexOf('report')).toBe(2);
  });
  it('the default run evicts hog with the real message, then the replacement waits behind the taint', () => {
    const f = pressureRun(d, new Set());
    const ev = f.find((x) => x.id === 'evict')!;
    expect(ev.state.evicted).toBe('hog');
    expect(ev.state.message).toBe('The node was low on resource: memory. Threshold quantity: 100Mi, available: 40960Ki. Container hog was using 1286144Ki, request is 512Mi, has larger consumption of memory.');
    expect(f.find((x) => x.id === 'pending')!.state.taint).toBe(true);
    expect(f.at(-1)!.state.replacement).toBe('running');
    expect(pressureScene.asks![0].resolve(f, d)).toBe('hog');
  });
  it('a memory limit ends hog inside its own cgroup and the node never comes under pressure', () => {
    const f = pressureRun({ ...d, limit: true }, new Set());
    expect(f.some((x) => x.id === 'oom-own')).toBe(true);
    expect(f.some((x) => x.state.pressure)).toBe(false);
  });
  it('a small hog causes no eviction', () => {
    expect(pressureRun({ ...d, hog: 800 }, new Set()).some((x) => x.state.evicted)).toBe(false);
  });
  it('without requests everyone is BestEffort and the order is by usage', () => {
    const f = pressureRun(d, new Set(['noreq']));
    const rows = f.find((x) => x.id === 'rank')!.state.rows!;
    expect(rows.every((r) => r.exceeds)).toBe(true);
    expect(rows.map((r) => r.name)).toEqual(['hog', 'db', 'cache', 'web', 'report']);
    expect(f.find((x) => x.stop)!.stop!.tool).toContain('request is 0');
  });
  it('without a threshold the kernel OOM killer picks by oom_score with the real line', () => {
    const f = pressureRun(d, new Set(['nothreshold']));
    const stop = f.at(-1)!.stop!.tool;
    expect(stop).toMatch(/Out of memory: Killed process \d+ \(hog\)/);
    expect(stop).toContain('oom_score_adj:875');
    expect(oomAdj(podsFor(d, new Set()).find((x) => x.name === 'report')!)).toBe(1000);
    expect(kernelVictim(podsFor(d, new Set())).name).toBe('cache');
  });
});

const scenes: Scene<any>[] = [tetrisScene, drainScene, pressureScene];

describe('every module-4 model', () => {
  const scenarios = (sc: Scene<any>) => {
    const d = defaults(sc);
    const out: { p: Params; b: Set<string> }[] = [{ p: d, b: new Set() }];
    for (const k of sc.knobs) {
      const values = k.kind === 'choice' ? k.options!.map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 100];
      for (const v of values) out.push({ p: { ...d, [k.id]: v }, b: new Set() });
    }
    for (const b of sc.breaks ?? []) out.push({ p: d, b: new Set([b.id]) });
    return out;
  };

  it('is registered once each', () => {
    expect(explainersM04.map((e) => e.id)).toEqual(['deep.tetris', 'deep.drain', 'deep.pressure']);
  });

  for (const sc of scenes) {
    it(`${sc.id}: captions fit the reading time and every break stops with a tool message`, () => {
      for (const { p, b } of scenarios(sc)) {
        const frames: Frame<any>[] = sc.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long (${f.caption[lang].length})`).toBeLessThanOrEqual(22000);
            expect(f.caption[lang], `${sc.id} ${f.id} ${lang} placeholder`).not.toMatch(/\{\w+\}/);
          }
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
        const reg = explainersM04.find((e) => e.id === sc.id)!;
        const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
        const total = sc.run(defaults(sc), new Set()).length;
        for (let i = 0; i < total + 1; i++) {
          for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
        expect(done).toBe(1);
        // actions and breaks render too
        for (const b of Array.from(host.querySelectorAll<HTMLButtonElement>('.dx-knobs button'))) b.click();
        for (const opt of Array.from(host.querySelectorAll<HTMLButtonElement>('.dx-ask-opts button')).slice(0, 1)) opt.click();
        for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!]).toBeDefined();
        m.dispose();
        host.remove();
      }
      setLang('ru');
    });
  }

  it('Russian captions, cards, knobs and asks pass the style linter', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const sc of scenes) {
      for (const { p, b } of scenarios(sc)) for (const f of sc.run(p, b)) { lint(`${sc.id}/${f.id}`, f.caption.ru); lint(`${sc.id}/${f.id}/stop`, f.stop?.note.ru); }
      lint(sc.id, sc.summary.ru);
      for (const [id, c] of Object.entries(sc.cards)) { lint(`${sc.id}/card ${id}`, c.what.ru); lint(`${sc.id}/card ${id}`, c.who.ru); }
      for (const a of sc.asks ?? []) { lint(`${sc.id}/ask ${a.id}`, a.prompt.ru); lint(`${sc.id}/ask ${a.id}`, a.why.ru); }
    }
    expect([...new Set(findings)]).toEqual([]);
  });
});
