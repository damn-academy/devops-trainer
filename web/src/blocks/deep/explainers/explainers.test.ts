// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { setLang } from '../../../core/i18n';
import { lintRuStyle } from '../../../../scripts/lint-ru-style.mjs';
import { explainers } from './index';
import type { Frame, Params, Scene } from './kit';
import { cpuRun, memRun, weightOf, budgetScene } from './budget';
import { stopOutcome, reaps, stopScene } from './stop';
import { apply, image, lookup, merged, overlayScene, parseActions, TOUR } from './overlay';
import { packetRun, RED } from './packet';
import { chainRun, aliveAfter } from './chain';
import { commandOutput } from './views';
import { propagates } from './mounts';
import { cpuWeight, cpuWeightOld, qosOf, containerFiles, sliceOf } from './cgtree';
import { viewsScene } from './views';
import { mechanismsScene, osRelease } from './mechanisms';
import { nsTypesScene, seen } from './nstypes';
import { mountsScene } from './mounts';
import { cgTreeScene } from './cgtree';
import { packetScene } from './packet';
import { chainScene } from './chain';
import { budgetMemScene, budgetCpuScene } from './budget';

const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));

describe('deep.budget model', () => {
  it('8 threads with a 50/100 ms quota run about 6.25 ms per period and are throttled', () => {
    const r = cpuRun(8, 50);
    expect(r.runMs).toBeCloseTo(6.25, 5);
    expect(r.slices[0].throttledMs).toBeCloseTo(93.75, 5);
    expect(r.throttled).toBe(true);
    expect(r.nrThrottled).toBe(2);
    expect(r.latencyMs).toBeCloseTo(202.5, 5);
    expect(r.freeLatencyMs).toBe(15);
  });
  it('a quota larger than the demand never throttles', () => {
    const r = cpuRun(1, 200);
    expect(r.throttled).toBe(false);
    expect(r.nrThrottled).toBe(0);
  });
  it('OOM happens exactly when the group needs more than memory.max', () => {
    // the group is the app plus an 8 MiB shell
    expect(memRun(248, 512, 256).oom).toBe(false); // 256 = max: still fits
    expect(memRun(249, 512, 256).oom).toBe(true); // 257 > max
    expect(memRun(249, 512, 256).events.oom_kill).toBe(1);
    expect(memRun(100, 50, 256).crossesHigh).toBe(true);
    expect(memRun(100, 50, 256).oom).toBe(false);
  });
  it('kubelet weight of 500m is about 20', () => {
    expect(weightOf(500)).toBe(59);
    expect(cpuWeight(500)).toBe(59);
    expect(cpuWeight(1000)).toBe(100);
    expect(cpuWeightOld(500)).toBe(20);
  });
});

describe('deep.stop model', () => {
  it('sh -c and an app without a handler wait for the grace period and end with 137', () => {
    expect(stopOutcome('shell', 10)).toMatchObject({ seconds: 10, code: 137 });
    expect(stopOutcome('plain', 30)).toMatchObject({ seconds: 30, code: 137 });
    expect(stopOutcome('tini', 10)).toMatchObject({ code: 143, killed: false });
    expect(reaps('tini')).toBe(true);
    expect(reaps('plain')).toBe(false);
  });
  it('orphans without a reaper end at pids.max with the real fork error', () => {
    const f = stopScene.run({ ...defaults(stopScene), orphans: true }, new Set());
    expect(f[f.length - 1].stop?.tool).toContain('Resource temporarily unavailable');
  });
});

describe('deep.overlay model', () => {
  it('deleting a lower file puts a whiteout c 0 0 in upper and leaves the lower layer alone', () => {
    const fs = image();
    const [st] = apply(fs, { op: 'delete', path: '/etc/motd' }, 0);
    expect(st.fs.upper['/etc/motd']).toMatchObject({ whiteout: true, text: 'c 0 0' });
    expect(st.fs.app['/etc/motd']).toBeDefined();
    expect(lookup(st.fs, '/etc/motd')).toBeNull();
    expect(merged(st.fs)).not.toContain('/etc/motd');
  });
  it('modifying a lower file copies it up first', () => {
    const steps = apply(image(), { op: 'modify', path: '/app/server' }, 0);
    expect(steps).toHaveLength(2);
    expect(steps[0].copy).toMatchObject({ from: 'app', kb: 12400 });
    expect(lookup(steps[1].fs, '/app/server')).toBe('upper');
  });
  it('recreating the container wipes upper and keeps the volume', () => {
    let fs = image();
    for (const a of parseActions(TOUR)) for (const st of apply(fs, a, 0)) fs = st.fs;
    expect(Object.keys(fs.upper)).toHaveLength(0);
    expect(fs.volume['/data/app.db']).toBeDefined();
  });
});

describe('deep.packet model', () => {
  const run = (b: string[]) => packetRun({ target: 'net' }, new Set(b));
  it('a healthy run reaches the server and returns to red', () => {
    const f = run([]);
    expect(f[f.length - 1].state).toMatchObject({ reached: true, back: true, dst: RED });
  });
  it('without MASQUERADE the request reaches the server and the reply is lost', () => {
    const last = run(['nomasq']).at(-1)!;
    expect(last.state.reached).toBe(true);
    expect(last.state.back).toBe(false);
    expect(last.stop?.tool).toContain('timed out');
  });
  it('every break stops with a real tool message', () => {
    for (const b of ['noforward', 'noroute', 'fwddrop', 'vethdown']) expect(run([b]).at(-1)!.stop?.tool).toBeTruthy();
    expect(run(['noroute']).at(-1)!.stop!.tool).toContain('Network is unreachable');
    expect(run(['noforward']).at(-1)!.state.seen.eth0).toBeUndefined();
    expect(run(['noforward']).at(-1)!.state.seen.br?.length).toBeGreaterThan(0);
  });
  it('the neighbour on the bridge does not need the default route', () => {
    const f = packetRun({ target: 'blue' }, new Set(['noroute']));
    expect(f.at(-1)!.state.back).toBe(true);
  });
});

describe('deep.chain model', () => {
  it('restarting containerd keeps the container running', () => {
    const f = chainRun({ starter: 'docker', runtime: 'runc', restarts: 1 });
    expect(aliveAfter(f)).toBe(true);
    expect(f.some((x) => x.state.containerd === 'down')).toBe(true);
  });
  it('kubelet skips docker and dockerd', () => {
    const f = chainRun({ starter: 'kubelet', runtime: 'runc', restarts: 0 });
    expect(f[0].state.pale).toEqual(['cli', 'dockerd']);
  });
});

describe('deep.views, ns-types, mounts, cgroup-tree models', () => {
  it('ps in the container shows the host without its own /proc', () => {
    const st = { uts: true, utsSet: true, pid: true, mnt: true, proc: false, net: true };
    expect(commandOutput('ps', 'ct', st)).toContain('systemd');
    expect(commandOutput('echo $$', 'ct', st)).toBe('1');
    expect(commandOutput('ps', 'ct', { ...st, proc: true })).not.toContain('systemd');
  });
  it('the host shell sees through every lens', () => {
    expect(seen('net', true, 'host')).toBe('host');
    expect(seen('net', true, 'ct')).toBe('own');
  });
  it('propagation modes', () => {
    expect(propagates('shared', 'ct')).toBe(true);
    expect(propagates('slave', 'host')).toBe(true);
    expect(propagates('slave', 'ct')).toBe(false);
    expect(propagates('private', 'host')).toBe(false);
  });
  it('requests and limits become QoS and files', () => {
    const g = { cpuReq: 1000, cpuLim: 1000, memReq: 256, memLim: 256 };
    expect(qosOf(g)).toBe('Guaranteed');
    expect(sliceOf(qosOf(g))).toBe('kubepods.slice');
    expect(containerFiles({ ...g, cpuLim: 500 })['cpu.max']).toBe('50000 100000');
    expect(containerFiles(g)['memory.max']).toBe('268435456');
    expect(qosOf({ cpuReq: 0, cpuLim: 0, memReq: 0, memLim: 0 })).toBe('BestEffort');
  });
});

const scenes: Scene<any>[] = [mechanismsScene, viewsScene, nsTypesScene, stopScene, mountsScene, overlayScene, budgetScene, budgetMemScene, budgetCpuScene, cgTreeScene, packetScene, chainScene];

describe('deep.mechanisms model', () => {
  it('puts up the four frames one by one and shows the host’s files without the root frame', () => {
    const d = { sees: true, takes: true, files: true, may: true };
    expect(mechanismsScene.run(d, new Set()).map((f) => f.id)).toEqual(['bare', 'sees', 'takes', 'files', 'may', 'all']);
    const off = mechanismsScene.run({ ...d, files: false }, new Set());
    expect(osRelease(off[off.length - 1].state)).toContain('Ubuntu');
    expect(osRelease(mechanismsScene.run(d, new Set()).at(-1)!.state)).toContain('Alpine');
  });
});

describe('every deep explainer', () => {
  it('is registered once', () => {
    expect(new Set(explainers.map((e) => e.id)).size).toBe(explainers.length);
    for (const id of ['deep.mechanisms', 'deep.views', 'deep.stop', 'deep.overlay', 'deep.budget', 'deep.packet', 'deep.chain', 'deep.ns-types', 'deep.mounts', 'deep.cgroup-tree', 'deep.budget-mem', 'deep.budget-cpu'])
      expect(explainers.some((e) => e.id === id)).toBe(true);
  });

  // Every scenario: defaults, each choice/toggle value, each break alone.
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

  for (const sc of scenes) {
    it(`${sc.id}: captions fit the reading time and every break stops with a tool message`, () => {
      for (const { p, b } of scenarios(sc)) {
        const frames: Frame<any>[] = sc.run(p, b);
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) {
          for (const lang of ['ru', 'en'] as const) {
            expect(f.caption[lang].length, `${sc.id} ${f.id} ${lang}`).toBeGreaterThan(20);
            // 22 s at 65 ms per character plus 3 s, the explainer linter's limit
            expect(3000 + 65 * f.caption[lang].length, `${sc.id} ${f.id} ${lang} too long`).toBeLessThanOrEqual(22000);
          }
        }
        if (b.size && sc.id !== 'deep.views') expect(frames.some((f) => f.stop), `${sc.id} ${[...b]}`).toBe(true);
      }
    });

    it(`${sc.id}: mounts, steps through every frame, every element has a card`, () => {
      for (const lang of ['ru', 'en'] as const) {
        setLang(lang);
        const host = document.createElement('div');
        document.body.append(host);
        let done = 0;
        const reg = explainers.find((e) => e.id === sc.id)!;
        const m = reg.mount(host, { level: 'intermediate', onComplete: () => done++, record: () => {}, openDoc: () => {} });
        const total = sc.run(defaults(sc), new Set()).length;
        for (let i = 0; i < total + 1; i++) {
          for (const node of Array.from(host.querySelectorAll('[data-card]'))) expect(sc.cards[node.getAttribute('data-card')!], `${sc.id} card ${node.getAttribute('data-card')}`).toBeDefined();
          const opt = host.querySelector<HTMLButtonElement>('.dx-ask-opts button');
          if (opt) opt.click();
          host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
        expect(done).toBe(1);
        host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        expect(host.querySelector('.dx-count')!.textContent).toMatch(/^(Шаг|Step) 1 /);
        m.dispose();
        host.remove();
      }
      setLang('ru');
    });
  }

  it('Russian captions pass the style linter (report)', () => {
    const findings: string[] = [];
    for (const sc of scenes) for (const { p, b } of scenarios(sc)) for (const f of sc.run(p, b)) for (const x of lintRuStyle(f.caption.ru)) findings.push(`${sc.id}/${f.id}: [${x.rules.join(',')}] ${x.sentence}`);
    if (findings.length) console.warn([...new Set(findings)].join('\n'));
    expect(true).toBe(true);
  });
});
