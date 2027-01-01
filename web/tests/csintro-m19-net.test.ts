// Module 19 of csintro: every terminal task of the lessons and the exam is
// solved on the weather network of net.ts by its reference commands and
// passes its check, the untouched network fails it, and the messages the
// lessons, the scenes and the quiz quote are what the simulated commands
// print. The scenes give the outcomes the lessons describe.

import { describe, expect, it } from 'vitest';
import '../src/core/registry';
import { evaluateCheck } from '../src/core/check';
import type { Facts, Section, Task, TerminalSetup } from '../src/core/types';
import { createSimMachine, stripAnsi } from '../src/engine/terminal/shell';
import { L1 } from '../src/blocks/csintro/m19/l1-packets';
import { L2 } from '../src/blocks/csintro/m19/l2-routing';
import { L4 } from '../src/blocks/csintro/m19/l4-web';
import { EXAM_M19 } from '../src/blocks/csintro/m19/exam';
import { postRun } from '../src/blocks/csintro/m19/models/post';
import { routesFrames } from '../src/blocks/csintro/m19/models/routes';
import { lossyRun } from '../src/blocks/csintro/m19/models/lossy';
import { NOT_RESOLVED, REFUSED, webFrames } from '../src/blocks/csintro/m19/models/web';
import { weatherLab } from '../src/blocks/csintro/m19/net';

async function run(setup: TerminalSetup, cmds: string[]) {
  const m = await createSimMachine(setup);
  let last = '';
  const outs: string[] = [];
  for (const c of cmds) { last = stripAnsi((await m.exec(c)).out); outs.push(last); }
  return { facts: (await m.facts()) as Facts, last, outs };
}

async function judge(setup: TerminalSetup, task: Task, cmds: string[]) {
  const before = await run(setup, []);
  const after = await run(setup, cmds);
  const pass = (r: { facts: Facts; last: string }) => {
    const res = evaluateCheck({ when: task.check.when }, r.facts);
    const out = task.check.stdout;
    const okOut = !out || (typeof out === 'string' ? r.last.includes(out) : out.test(r.last));
    return (task.check.when ? res.pass : true) && okOut && !!(task.check.when || out);
  };
  return { before: pass(before), after: pass(after), outs: after.outs };
}

const terminals = (sections: Section[]) => sections.filter((s): s is Extract<Section, { kind: 'terminal' }> => s.kind === 'terminal');

const SOLUTIONS: Record<string, string[]> = {
  addr: ['echo 192.0.2.10 > ~/ip.txt'],
  ping: ['ping -c 3 203.0.113.10'],
  stop: ['traceroute -n 203.0.113.10', 'echo 192.0.2.1 > ~/stop.txt'],
  route: ['ip route add 203.0.113.0/24 via 198.51.100.2'],
  dig: ['dig +short weather.example > ~/addr.txt'],
  save: ['curl http://weather.example/today > ~/today.txt'],
  code: ['curl -i http://weather.example/missing', 'echo 404 > ~/code.txt'],
  'fix-gw': ['ip route del default', 'ip route add default via 192.0.2.1'],
  'fix-back': ['ip route add 192.0.2.0/24 via 198.51.100.1'],
  report: ['curl -s http://weather.example/today > ~/report.txt'],
  ns: ['dig +short NS weather.example > ~/ns.txt'],
};

describe('terminal tasks pass with the reference commands', () => {
  for (const lesson of [L1, L2, L4])
    for (const sec of terminals(lesson.sections))
      for (const task of sec.tasks)
        it(`${lesson.id} ${task.id}`, async () => {
          const r = await judge(sec.setup!, task, SOLUTIONS[task.id]);
          expect(r.after, r.outs.join('\n')).toBe(true);
          expect(r.before).toBe(false);
        });
  for (const t of EXAM_M19.tasks)
    if (t.kind === 'task')
      it(`exam ${t.id}`, async () => {
        const r = await judge(t.setup, t.task, SOLUTIONS[t.id]);
        expect(r.after, r.outs.join('\n')).toBe(true);
        expect(r.before).toBe(false);
      });
});

describe('quoted outputs are what the commands print', () => {
  it('curl errors, 404 and the trace through r1', async () => {
    const ok = await run(weatherLab(), ['curl http://wether.example/', 'curl -i http://weather.example/missing', 'curl -i http://weather.example/tomorrow']);
    expect(ok.outs[0].trim()).toBe(NOT_RESOLVED);
    expect(ok.outs[1]).toMatch(/^HTTP\/1\.1 404 Not Found/);
    expect(ok.outs[2]).toMatch(/^HTTP\/1\.1 404 Not Found/);
    const down = await run(weatherLab({ fault: 'server-down' }), ['curl http://weather.example/']);
    expect(down.last.trim()).toBe(REFUSED);
    const r1 = await run(weatherLab({ fault: 'r1-no-route' }), ['traceroute -n 203.0.113.10']);
    expect(r1.last).toMatch(/192\.0\.2\.1 .*!N/);
    const back = await run(weatherLab({ fault: 'r2-no-return' }), ['traceroute -n 203.0.113.10']);
    expect(back.last).toMatch(/ 1 {2}192\.0\.2\.1/);
    expect(back.last).toMatch(/\* \* \*/);
  });
});

describe('scenes', () => {
  it('post: busy lower way reorders, a lost packet leaves a gap', () => {
    const s = postRun(4, true, false);
    expect(s[s.length - 1].arrived).toEqual([1, 3, 2, 4]);
    expect(postRun(4, false, false).at(-1)!.arrived).toEqual([1, 2, 3, 4]);
    expect(postRun(4, true, true).at(-1)!.arrived).not.toContain(3);
  });
  it('routes: r1 without the route stops there, r2 without the return loses the reply', () => {
    expect(routesFrames({}, new Set()).at(-1)!.state.result).toBe('ok');
    const a = routesFrames({}, new Set(['r1'])).at(-1)!.state;
    expect([a.at, a.result]).toEqual(['r1', 'unreachable']);
    const b = routesFrames({}, new Set(['r2'])).at(-1)!.state;
    expect([b.at, b.result]).toEqual(['r2', 'lost']);
  });
  it('lossy: a lost or damaged segment is resent, a lost acknowledgement is not', () => {
    expect(lossyRun(null).at(-1)!.resent).toEqual([]);
    expect(lossyRun('lose').at(-1)!.resent).toEqual([3]);
    expect(lossyRun('bad').at(-1)!.resent).toEqual([3]);
    expect(lossyRun('ack').at(-1)!.resent).toEqual([]);
    for (const f of [null, 'lose', 'bad', 'ack']) expect(lossyRun(f).at(-1)!.done).toBe(true);
  });
  it('web: a typo stops at DNS, a stopped server at the connection, a missing page gets 404', () => {
    expect(webFrames({ name: 'wether.example' }, new Set()).at(-1)!.state.out).toBe(NOT_RESOLVED);
    expect(webFrames({}, new Set(['down'])).at(-1)!.state.out).toBe(REFUSED);
    expect(webFrames({ path: '/missing' }, new Set()).at(-1)!.state.note[0]).toBe('HTTP/1.1 404 Not Found');
    expect(webFrames({}, new Set()).at(-1)!.state.out).toContain('station 7');
  });
});
