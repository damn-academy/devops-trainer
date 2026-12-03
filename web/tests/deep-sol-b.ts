// Reference solutions of the labs of lessons 4, 5 and 7 (boundaries,
// cgroups, cgroups-pressure, runtime): the lines a learner types into the
// terminal of the first machine, interactive shells included. Consumed by
// deep-reallab-v86.test.ts, which judges every goal after its lines; that is
// why a solution never leaves a shell a done goal still stands on.

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

/** The 19 background sleeps the pids goal leaves; job specs are shell builtins, so they work when fork fails. */
const KILL_JOBS = `kill ${Array.from({ length: 20 }, (_, i) => `%${i + 1}`).join(' ')} 2>/dev/null; wait`;

export const SOL_B: Record<string, Sol> = {
  boundaries: [
    {
      goal: 'userns',
      lines: ['adduser -D eve', 'su eve', 'unshare --user --map-root-user sh', 'id', 'cat /proc/self/uid_map'],
    },
    { goal: 'not-root', lines: ['echo prior > /etc/hostname'] },
    {
      goal: 'host-info',
      lines: ['exit', 'exit', 'unshare --pid --fork --mount-proc --uts --ipc --net sh', "grep -E 'vendor_id|model name' /proc/cpuinfo", 'grep MemTotal /proc/meminfo'],
    },
  ],
  cgroups: [
    { goal: 'create', lines: ['cat /sys/fs/cgroup/cgroup.subtree_control', 'echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control', 'mkdir /sys/fs/cgroup/lab'] },
    {
      goal: 'limits',
      lines: [
        'cd /sys/fs/cgroup/lab',
        'echo 50M > memory.max',
        '[ -e memory.swap.max ] && echo 0 > memory.swap.max',
        'echo "20000 100000" > cpu.max',
        'echo 20 > pids.max',
      ],
    },
    { goal: 'enter', lines: ['sh', 'echo $$ > /sys/fs/cgroup/lab/cgroup.procs', 'cat /proc/self/cgroup'] },
    { goal: 'oom', lines: ['timeout 2 alloc 20', 'alloc 200', 'cat /sys/fs/cgroup/lab/memory.events'], waitMs: 3000 },
    // burner runs at a fifth of a core for a few seconds of guest time, then stops so the next goals have the CPU.
    { goal: 'throttle', lines: ['burner &', 'top -b -n 1 | head -12', 'sleep 3', 'cat /sys/fs/cgroup/lab/cpu.stat', 'kill %1; wait'] },
    { goal: 'pids', lines: ['for i in $(seq 30); do sleep 100 & done', KILL_JOBS, 'cat /sys/fs/cgroup/lab/pids.events'] },
    { goal: 'pressure', lines: ['cat /sys/fs/cgroup/lab/cpu.pressure /sys/fs/cgroup/lab/memory.pressure'] },
  ],
  'cgroups-pressure': [{ goal: 'pressure', lines: ['cat /sys/fs/cgroup/lab/cpu.pressure /sys/fs/cgroup/lab/memory.pressure'] }],
  runtime: [
    { goal: 'spec', lines: ['cd /lab/bundle', 'runc spec', 'grep -A 8 -E \'"args"|"namespaces"\' config.json'] },
    {
      goal: 'edit',
      lines: [
        `sed -i 's/"terminal": true/"terminal": false/; s/"hostname": "runc"/"hostname": "prior-box"/' config.json`,
        `sed -i 's/^\\([[:space:]]*\\)"sh"$/\\1"sh", "-c", "hostname; sleep 1000"/' config.json`,
      ],
    },
    {
      goal: 'run',
      lines: [
        'runc run -d prior-box',
        'runc list',
        "pid=$(runc list | awk '$1 == \"prior-box\" { print $2 }')",
        'lsns -p $pid',
        'cat /proc/$pid/cgroup',
      ],
      waitMs: 1000,
    },
    {
      goal: 'limits',
      lines: [
        'runc delete -f prior-box',
        `sed -i 's/"resources": {/"resources": { "memory": { "limit": 67108864 },/' config.json`,
        'runc run -d prior-box',
        // The run goal reads the new container's process, so look at it again.
        'runc list',
        "pid=$(runc list | awk '$1 == \"prior-box\" { print $2 }')",
        'lsns -p $pid',
        'cat /proc/$pid/cgroup',
        'cat /sys/fs/cgroup$(sed -n "s/^0:://p" /proc/$pid/cgroup)/memory.max',
      ],
      waitMs: 1000,
    },
  ],
  // The simulator machine of THROTTLE_SECTION (tasks-cgroups.ts): `lab` exists with its quota.
};
