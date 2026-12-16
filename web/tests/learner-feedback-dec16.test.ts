// Learner reports of 15–16 December 2026 (feedback/triage-2026-12-16.ru.md):
// the log rotation task that no command could pass, the batch practice after
// a reset of the machine, and review cards that began in the middle of a lab.

import { beforeAll, describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { evaluate } from '../src/core/predicate';
import { registry } from '../src/core/registry';
import type { Task, TerminalSetup } from '../src/core/types';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import { terminalRegistry, createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import dsim from '../src/engine/dsim/module';
import { flowCommand, flowFacts, flowSetup } from '../src/engine/flowlab/cli';
import containers from '../src/blocks/containers/index';
import { exams } from '../src/blocks/containers/block';
import '../src/blocks/methodology';

beforeAll(() => {
  for (const c of [...BUILTINS, ...BASIC_COMMANDS, ...(dsim.commands ?? [])]) if (!terminalRegistry.commands.get(c.name)) terminalRegistry.commands.add(c);
  for (const f of dsim.facts ?? []) if (!terminalRegistry.facts.some((x) => x.scope === f.scope)) terminalRegistry.facts.push(f);
  for (const s of dsim.setup ?? []) if (!terminalRegistry.setup.some((x) => x.key === s.key)) terminalRegistry.setup.push(s);
});

const fast = (s: TerminalSetup): TerminalSetup => ({ ...s, ext: { ...(s.ext ?? {}), docker: { ...((s.ext?.docker as object) ?? {}), timeScale: 0 } } });

describe('the predicate language reads a size or a duration fact written as text', () => {
  it('matches the string "10m" with the literal 10m and still compares numbers by value', () => {
    expect(evaluate("c['max-size']=10m", { c: { 'max-size': '10m' } }).pass).toBe(true);
    expect(evaluate("c['max-size']!=10m", { c: { 'max-size': '10m' } }).pass).toBe(false);
    expect(evaluate('t=10m', { t: 600_000 }).pass).toBe(true);
    expect(evaluate('m=512M', { m: 512 * 1024 * 1024 }).pass).toBe(true);
    expect(evaluate("c['max-size']=10m", { c: { 'max-size': '30m' } }).pass).toBe(false);
  });
});

describe('containers.boundaries, forcing: rotate the log of chatty', () => {
  const lesson = containers.lessons!.find((l) => l.id === 'containers.boundaries')!;
  const sec = lesson.sections.find((s) => s.id === 'forcing') as unknown as { terminal: { setup: TerminalSetup; task: Task } };
  const task = sec.terminal.task;

  async function run(lines: string[]) {
    const m = await createSimMachine(fast(sec.terminal.setup));
    const outs: string[] = [];
    for (const line of lines) {
      const r = await m.exec(line);
      outs.push(r.out);
    }
    const facts = await m.facts();
    return { r: evaluateCheck(task.check, facts), facts, outs };
  }

  it('starts with a running chatty whose log already holds requests, and the prompt names the image', async () => {
    const { r, facts } = await run([]);
    const chatty = (facts.containers as { name: string; state: string; image: string; logs: string }[]).find((c) => c.name === 'chatty')!;
    expect(chatty.state).toBe('running');
    expect(chatty.image).toBe('nginx:1.30-alpine');
    expect(chatty.logs.match(/GET \//g)?.length).toBeGreaterThanOrEqual(10);
    expect(r.pass).toBe(false);
    expect(task.prompt.ru).toContain('nginx:1.30-alpine');
    expect(task.prompt.en).toContain('nginx:1.30-alpine');
  });

  it('accepts the command the learner typed, which the old check refused', async () => {
    const { r } = await run(['docker rm -f chatty', 'docker run -d --name chatty -p 8080:80 --log-opt max-size=10m --log-opt max-file=3 nginx:1.30-alpine']);
    expect(r.pass).toBe(true);
  });

  it('accepts every way Docker writes 10 MiB, and the local driver', async () => {
    for (const size of ['10m', '10M', '10mb', '10MiB', '10240k']) {
      const { r } = await run(['docker rm -f chatty', `docker run -d --name chatty --log-opt max-size=${size} --log-opt max-file=3 nginx:1.30-alpine`]);
      expect(r.pass, size).toBe(true);
    }
    expect((await run(['docker rm -f chatty', 'docker run -d --name chatty --log-driver local --log-opt max-size=10m --log-opt max-file=3 nginx:1.30-alpine'])).r.pass).toBe(true);
  });

  it('says what is missing', async () => {
    expect((await run(['docker rm -f chatty'])).r.say?.ru).toContain('Контейнера `chatty` сейчас нет');
    expect((await run(['docker rm -f chatty', 'docker run -d --name chatty --log-opt max-size=10m --log-opt max-file=3 nginx:1.30-alpine', 'docker stop chatty'])).r.say?.ru).toContain('docker start chatty');
    expect((await run(['docker rm -f chatty', 'docker run -d --name chatty --log-opt max-size=30m --log-opt max-file=3 nginx:1.30-alpine'])).r.say?.ru).toContain('не десятью мегабайтами');
    expect((await run(['docker rm -f chatty', 'docker run -d --name chatty --log-opt max-size=10m nginx:1.30-alpine'])).r.say?.ru).toContain('число файлов журнала не задано');
    expect((await run(['docker rm -f chatty', 'docker run -d --name chatty --log-opt max-size=10m --log-opt max-file=10 nginx:1.30-alpine'])).r.say?.ru).toContain('не равно трём');
    expect((await run(['docker rm -f chatty', 'docker run -d --name chatty --log-driver journald nginx:1.30-alpine'])).r.say?.ru).toContain('json-file');
    // The old chatty without any log options is not mistaken for a solution.
    expect((await run([])).r.say?.ru).toContain('не ограничен размер');
  });

  it('refuses log options the driver does not know, as the daemon does', async () => {
    const { outs } = await run(['docker rm -f chatty', 'docker run -d --name chatty --log-driver journald --log-opt max-size=10m nginx:1.30-alpine', 'docker run -d --name chatty --log-opt max-size=10x nginx:1.30-alpine']);
    expect(outs[1]).toContain("unknown log opt 'max-size' for journald log driver");
    expect(outs[2]).toContain("invalid size: '10x'");
  });

  it('the exam task about front uses the same check', async () => {
    const t = exams[0].tasks.find((x) => x.id === 'logs')! as unknown as { setup: TerminalSetup; task: Task };
    const m = await createSimMachine(fast(t.setup));
    await m.exec('docker run -d --name front --log-opt max-size=10M --log-opt max-file=3 nginx:1.30-alpine');
    expect(evaluateCheck(t.task.check, await m.facts()).pass).toBe(true);
  });
});

describe('methodology.batch after a reset of the machine', () => {
  const reg = createTerminalRegistry();
  for (const c of [...BUILTINS, ...BASIC_COMMANDS, flowCommand]) reg.commands.add(c);
  reg.facts.push(flowFacts);
  reg.setup.push(flowSetup);
  const sec = registry.lessons.get('methodology.batch')!.sections.find((s) => s.id === 'practice')!;
  if (sec.kind !== 'terminal') throw new Error('not a terminal');

  it('a learner who resets after two tasks finishes the third by redoing the first two, as the lab now says', async () => {
    const m = await createSimMachine(sec.setup, { registry: reg });
    const snap = await m.snapshot();
    const start = await m.facts();
    for (const l of ['flow policy pull cd3', 'flow next 15', 'flow decide s1-promo top']) await m.exec(l);
    const after = await m.facts();
    expect(sec.tasks.filter((t) => evaluateCheck(t.check, after, start).pass).map((t) => t.id)).toEqual(['order', 'promo']);
    await m.restore(snap);
    // Without redoing the first task the run fails with fifo, and the message names the command.
    for (const l of ['flow next 15', 'flow decide s1-promo top', 'flow next 15']) await m.exec(l);
    const result = sec.tasks.find((t) => t.id === 'result')!;
    expect(evaluateCheck(result.check, await m.facts(), start).say?.ru).toContain('flow policy pull cd3');
    await m.restore(snap);
    for (const l of ['flow policy pull cd3', 'flow next 15', 'flow decide s1-promo top', 'flow next 15', 'flow metrics']) await m.exec(l);
    expect(evaluateCheck(result.check, await m.facts(), start).pass).toBe(true);
    // The intro says what a reset undoes, and every way back through `flow reset` names the CD3 order again.
    expect(sec.intro!.ru).toContain('снова наберите `flow policy pull cd3`');
    expect(sec.intro!.en).toContain('type `flow policy pull cd3` from the first task again');
    for (const t of sec.tasks) for (const f of t.check.fail ?? []) if (f.say.ru.includes('flow reset')) expect(f.say.ru, t.id).toContain('flow policy pull cd3');
  });
});

