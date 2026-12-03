// Reference solution of the exam of module 1 (deep.exam.m01, lab exam.m01),
// typed into the learner's terminal by tests/deep-reallab-v86.test.ts. Both
// variants of every pool are solved in one run: the memory limit is set to
// 48 MiB and then to 80 MiB, and the test requires every goal to have passed
// at some point.

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

export const SOL_EXAM: Record<string, Sol> = {
  'exam.m01': [
    {
      goal: 'pid',
      lines: [
        "for q in $(pgrep -x httpd); do grep -q '^NSpid:.*[[:space:]]1$' /proc/$q/status && p=$q; done; echo $p",
        'echo $p > /root/shop.pid',
      ],
    },
    { goal: 'netns', lines: ['readlink /proc/$p/ns/net | tr -dc 0-9 > /root/shop.netns'] },
    { goal: 'mem-48', lines: ['mkdir /sys/fs/cgroup/shop && echo 48M > /sys/fs/cgroup/shop/memory.max && echo $p > /sys/fs/cgroup/shop/cgroup.procs'] },
    { goal: 'mem-80', lines: ['echo 80M > /sys/fs/cgroup/shop/memory.max'] },
    { goal: 'route', lines: ['nsenter -t $p -n ip route add default via 10.200.0.1'], waitMs: 1000 },
    { goal: 'ns', lines: ['for t in ipc mnt net pid uts; do echo $t; done > /root/shop.ns'] },
    { goal: 'freeze', lines: ['echo 1 > /sys/fs/cgroup/shop/cgroup.freeze'] },
  ],
};
