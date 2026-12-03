// The simulated machine's additions for the containers module of Kubernetes
// Deep Dive: cpu.stat throttling counters, persistent namespaces
// (unshare --uts=FILE, nsenter --uts=FILE), pivot_root, and docker top.
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/core/registry';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import { terminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine, stripAnsi, type SimMachine } from '../src/engine/terminal/shell';
import dsim from '../src/engine/dsim/module';
import type { TerminalSetup } from '../src/core/types';

beforeAll(() => {
  for (const c of [...BUILTINS, ...BASIC_COMMANDS, ...(dsim.commands ?? [])]) if (!terminalRegistry.commands.get(c.name)) terminalRegistry.commands.add(c);
  for (const f of dsim.facts ?? []) if (!terminalRegistry.facts.some((x) => x.scope === f.scope)) terminalRegistry.facts.push(f);
  for (const s of dsim.setup ?? []) if (!terminalRegistry.setup.some((x) => x.key === s.key)) terminalRegistry.setup.push(s);
});

const run = async (m: SimMachine, line: string) => {
  const r = await m.exec(line);
  // The terminal has one stream: errors arrive in out too.
  return { ...r, out: stripAnsi(r.out), err: stripAnsi(r.out) };
};
const out = async (m: SimMachine, line: string) => (await run(m, line)).out;
const stat = (text: string) => Object.fromEntries(text.trim().split('\n').map((l) => l.split(' ')).map(([k, v]) => [k, Number(v)]));

describe('cpu.stat: usage and throttling from busy processes and cpu.max', () => {
  it('a busy process under a fifth of a CPU is throttled in nearly every period', async () => {
    const m = await createSimMachine({ script: ['mkdir /sys/fs/cgroup/lab', 'echo "20000 100000" > /sys/fs/cgroup/lab/cpu.max'] });
    await run(m, 'echo $$ | sudo tee /sys/fs/cgroup/lab/cgroup.procs');
    await run(m, 'burner &');
    await run(m, 'sleep 10');
    const s = stat(await out(m, 'cat /sys/fs/cgroup/lab/cpu.stat'));
    expect(Object.keys(s)).toEqual(['usage_usec', 'user_usec', 'system_usec', 'nr_periods', 'nr_throttled', 'throttled_usec', 'nr_bursts', 'burst_usec']);
    // Ten seconds of 100 ms periods; the quota of 20 ms runs out in each of them.
    expect(s.nr_periods).toBeGreaterThanOrEqual(99);
    expect(s.nr_throttled).toBe(s.nr_periods);
    expect(s.throttled_usec).toBeGreaterThanOrEqual(s.nr_throttled * 79_000);
    expect(s.usage_usec).toBeGreaterThanOrEqual(1_950_000);
    expect(s.usage_usec).toBeLessThan(2_300_000);
    // The root counts the usage of every group and has no period counters.
    const r = stat(await out(m, 'cat /sys/fs/cgroup/cpu.stat'));
    expect(r.usage_usec).toBeGreaterThanOrEqual(s.usage_usec);
    expect(r.nr_periods).toBeUndefined();
  });

  it('no quota, or a quota the process does not reach, throttles nothing', async () => {
    const m = await createSimMachine({ script: ['mkdir /sys/fs/cgroup/free /sys/fs/cgroup/roomy', 'echo "200000 100000" > /sys/fs/cgroup/roomy/cpu.max'] });
    await run(m, 'echo $$ | sudo tee /sys/fs/cgroup/free/cgroup.procs');
    await run(m, 'burner &');
    await run(m, 'echo $$ | sudo tee /sys/fs/cgroup/roomy/cgroup.procs');
    await run(m, 'burner &');
    await run(m, 'sleep 5');
    const free = stat(await out(m, 'cat /sys/fs/cgroup/free/cpu.stat'));
    const roomy = stat(await out(m, 'cat /sys/fs/cgroup/roomy/cpu.stat'));
    expect(free.usage_usec).toBeGreaterThan(0);
    expect(free.nr_periods).toBe(0);
    expect(roomy.nr_periods).toBeGreaterThan(40);
    expect(roomy.nr_throttled).toBe(0);
  });

  it('keeps the counters in a machine snapshot', async () => {
    const m = await createSimMachine({ script: ['mkdir /sys/fs/cgroup/lab', 'echo "20000 100000" > /sys/fs/cgroup/lab/cpu.max'] });
    await run(m, 'echo $$ | sudo tee /sys/fs/cgroup/lab/cgroup.procs');
    await run(m, 'burner &');
    await run(m, 'sleep 3');
    const before = stat(await out(m, 'cat /sys/fs/cgroup/lab/cpu.stat'));
    const k = m.kernel.snapshot();
    m.kernel.cpu.clear();
    m.kernel.restore(k);
    expect(m.kernel.cpu.get('/lab')!.throttled).toBe(before.nr_throttled);
  });
});

describe('persistent namespaces', () => {
  it('unshare --uts=FILE keeps the namespace on an nsfs mount, nsenter --uts=FILE enters it', async () => {
    const m = await createSimMachine();
    expect((await run(m, 'sudo unshare --uts=/run/ns/uts hostname keeper')).err).toContain('No such file or directory');
    await run(m, 'sudo mkdir -p /run/ns');
    await run(m, 'sudo touch /run/ns/uts');
    expect((await run(m, 'sudo unshare --uts=/run/ns/uts hostname keeper')).exit).toBe(0);
    expect(await out(m, 'hostname')).toBe('trainer\n');
    expect(await out(m, 'sudo nsenter --uts=/run/ns/uts hostname')).toBe('keeper\n');
    expect(await out(m, 'mount')).toContain('nsfs on /run/ns/uts type nsfs (rw)');
    expect((await run(m, 'sudo nsenter --net=/run/ns/uts true')).err).toContain('Invalid argument');
    await run(m, 'sudo umount /run/ns/uts');
    expect((await run(m, 'sudo nsenter --uts=/run/ns/uts hostname')).err).toContain('Invalid argument');
  });
});

describe('pivot_root', () => {
  const layers: TerminalSetup = {
    files: [
      { path: '/lab/img/base/etc/os-release', content: 'NAME="dt base"\n', owner: 'root' },
      // BusyBox applets of the image: the shell finds commands inside the new root.
      ...['sh', 'cat', 'mount', 'umount', 'ls'].map((a) => ({ path: `/lab/img/base/bin/${a}`, content: '#!/usr/bin/sim\n# busybox: applet\n', owner: 'root', mode: '0755' })),
      { path: '/c/upper', type: 'd', owner: 'root' },
      { path: '/c/work', type: 'd', owner: 'root' },
      { path: '/c/merged', type: 'd', owner: 'root' },
    ],
  };

  it('is refused on the host, whose root is shared', async () => {
    const m = await createSimMachine(layers);
    const r = await run(m, 'cd /c/merged && sudo pivot_root . .oldroot');
    expect(r.exit).toBe(1);
    expect(r.err).toMatch(/Invalid argument|No such file/);
  });

  it('swaps the root to the overlay in a new mount namespace and drops the old root on umount -l', async () => {
    const m = await createSimMachine(layers);
    await run(m, 'sudo mount -t overlay overlay -o lowerdir=/lab/img/base,upperdir=/c/upper,workdir=/c/work /c/merged');
    await run(m, 'sudo unshare --mount --pid --fork bash');
    await run(m, 'mount --bind /c/merged /c/merged');
    await run(m, 'mkdir -p /c/merged/.oldroot');
    await run(m, 'cd /c/merged');
    const r = await run(m, 'pivot_root . .oldroot');
    expect(r.err).toBe('');
    expect(r.exit).toBe(0);
    await run(m, 'cd /');
    expect(await out(m, 'cat /etc/os-release')).toContain('dt base');
    expect(await out(m, 'mount')).toContain(' on /c/merged/.oldroot ');
    expect((await run(m, 'umount -l /.oldroot')).exit).toBe(0);
    expect(await out(m, 'mount')).not.toContain('.oldroot');
    expect((await m.facts()).shell).toMatchObject({ root: '/c/merged' });
    await run(m, 'exit');
    expect(await out(m, 'cat /etc/hostname')).toBe('trainer\n');
  });

  it('needs a mount point as the new root and the old root under it', async () => {
    const m = await createSimMachine(layers);
    await run(m, 'sudo unshare --mount bash');
    expect((await run(m, 'pivot_root /c/merged /c/merged/.oldroot')).err).toContain('No such file or directory');
    await run(m, 'mkdir -p /c/merged/.oldroot');
    expect((await run(m, 'pivot_root /c/merged /c/merged/.oldroot')).err).toContain('Invalid argument');
  });
});

describe('docker top', () => {
  const fast: TerminalSetup = { ext: { docker: { timeScale: 0 } } };

  it('lists the container’s processes with host PIDs; PID 1’s parent is containerd-shim', async () => {
    const m = await createSimMachine(fast);
    await run(m, 'docker run -d --name web nginx:1.30-alpine');
    const shim = (await out(m, 'pgrep -f containerd-shim')).trim().split('\n')[0];
    const top = await out(m, 'docker top web');
    const lines = top.trim().split('\n');
    expect(lines[0].split(/\s+/)).toEqual(['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD']);
    expect(lines[1]).toContain('nginx: master process');
    expect(lines[1].split(/\s+/)[2]).toBe(shim);
    const master = lines[1].split(/\s+/)[1];
    expect(lines[2].split(/\s+/)[2]).toBe(master);
    expect(await out(m, 'docker inspect -f {{.State.Pid}} web')).toBe(`${master}\n`);
  });

  it('takes ps options: -o LIST, -eo LIST and aux', async () => {
    const m = await createSimMachine(fast);
    await run(m, 'docker run -d --name web nginx:1.30-alpine');
    const o = (await out(m, 'docker top web -o pid,ppid,comm')).trim().split('\n');
    expect(o[0].split(/\s+/)).toEqual(['PID', 'PPID', 'COMMAND']);
    expect(o[1]).toMatch(/^\d+\s+\d+\s+nginx$/);
    expect((await out(m, 'docker top web -eo pid,user')).split('\n')[0].split(/\s+/)).toEqual(['PID', 'USER']);
    expect((await out(m, 'docker top web aux')).split('\n')[0].split(/\s+/)).toEqual(['USER', 'PID', 'STAT', 'TIME', 'COMMAND']);
    expect((await run(m, 'docker top web -o pid,bogus')).err).toContain('unknown user-defined format specifier "bogus"');
    expect((await run(m, 'docker top nope')).err).toContain('No such container: nope');
    await run(m, 'docker stop web');
    expect((await run(m, 'docker top web')).err).toContain('is not running');
  });
});
