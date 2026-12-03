// The throttling task of deep.cgroups on the simulated machine: the learner's
// commands, then the task's own check on the machine's facts.
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/core/registry';
import { evaluateCheck } from '../src/core/check';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import { terminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import dsim from '../src/engine/dsim/module';
import { THROTTLE_SECTION } from '../src/blocks/training/tasks-cgroups';

beforeAll(() => {
  for (const c of [...BUILTINS, ...BASIC_COMMANDS, ...(dsim.commands ?? [])]) if (!terminalRegistry.commands.get(c.name)) terminalRegistry.commands.add(c);
  for (const f of dsim.facts ?? []) if (!terminalRegistry.facts.some((x) => x.scope === f.scope)) terminalRegistry.facts.push(f);
  for (const s of dsim.setup ?? []) if (!terminalRegistry.setup.some((x) => x.key === s.key)) terminalRegistry.setup.push(s);
});

const task = THROTTLE_SECTION.tasks[0];

describe('the throttling task on the simulator', () => {
  it('passes once the shell is in lab and burner has run for a while', async () => {
    const m = await createSimMachine(THROTTLE_SECTION.setup);
    expect(evaluateCheck(task.check, await m.facts()).pass).toBe(false);
    await m.exec('echo $$ > /sys/fs/cgroup/lab/cgroup.procs');
    await m.exec('burner &');
    await m.exec('sleep 2');
    const r = evaluateCheck(task.check, await m.facts());
    expect(r.pass, JSON.stringify(r.say)).toBe(true);
  });

  it('says so when burner runs outside the group', async () => {
    const m = await createSimMachine(THROTTLE_SECTION.setup);
    await m.exec('burner &');
    await m.exec('sleep 2');
    const r = evaluateCheck(task.check, await m.facts());
    expect(r.pass).toBe(false);
    expect(r.say?.ru).toMatch(/не в группе `lab`/);
  });
});
