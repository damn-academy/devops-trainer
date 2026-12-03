// Reference solutions of the labs of lessons 6, 8 and 9 (net, net-main,
// net-conntrack, hardening, by-hand): the lines a learner types into the
// terminal of the first machine, interactive shells included. Consumed by
// deep-reallab-v86.test.ts, which judges every goal after its lines.

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

const OUT = '10.0.0.12';

const NET: Record<string, Sol[number]> = {
  empty: { goal: 'empty', lines: ['ip netns add red', 'ip -netns red -brief link'] },
  bridge: { goal: 'bridge', lines: ['ip link add br-lab type bridge && ip addr add 10.200.0.1/24 dev br-lab && ip link set br-lab up'] },
  cable: { goal: 'cable', lines: ['ip link add veth-red type veth peer name veth-red-br && ip link set veth-red netns red && ip link set veth-red-br master br-lab && ip link set veth-red-br up'] },
  inside: {
    goal: 'inside',
    lines: [
      'ip -n red addr add 10.200.0.2/24 dev veth-red && ip -n red link set veth-red up && ip -n red link set lo up && ip -n red route add default via 10.200.0.1',
      'ip netns exec red ping -c 2 10.200.0.1',
    ],
  },
  blue: {
    goal: 'blue',
    lines: [
      'ip netns add blue && ip link add veth-blue type veth peer name veth-blue-br && ip link set veth-blue netns blue && ip link set veth-blue-br master br-lab && ip link set veth-blue-br up',
      'ip -n blue addr add 10.200.0.3/24 dev veth-blue && ip -n blue link set veth-blue up && ip -n blue link set lo up && ip -n blue route add default via 10.200.0.1',
      'ip netns exec red ping -c 2 10.200.0.3',
    ],
  },
  nat: {
    goal: 'nat',
    lines: ['sysctl -w net.ipv4.ip_forward=1 && iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE', `ip netns exec red curl -s http://${OUT}; echo`],
  },
  conntrack: { goal: 'conntrack', lines: [`ip netns exec red ping -c 3 ${OUT}`, 'conntrack -L'] },
  netem: { goal: 'netem', lines: ['tc qdisc add dev veth-red-br root netem delay 100ms', 'ip netns exec red ping -c 3 10.200.0.3'], waitMs: 1000 },
};

const status = "grep -E 'CapEff|Seccomp|NoNewPrivs'";

export const SOL_C: Record<string, Sol> = {
  net: ['empty', 'bridge', 'cable', 'inside', 'blue', 'nat', 'conntrack', 'netem'].map((g) => NET[g]),
  'net-main': ['empty', 'bridge', 'cable', 'inside', 'blue', 'nat', 'netem'].map((g) => NET[g]),
  'net-conntrack': [NET.conntrack],
  hardening: [
    { goal: 'mine', lines: ['grep Cap /proc/self/status', "capsh --decode=$(awk '/^CapEff/ {print $2}' /proc/self/status)"] },
    // The shell without CAP_NET_ADMIN stays open: the goal `drop` looks for it.
    { goal: 'drop', lines: ['capsh --drop=cap_net_admin --', 'ip link set lo down'] },
    {
      goal: 'compare',
      lines: [`${status} /proc/$(pgrep -x sleep)/status`, 'unshare --pid --fork --mount-proc sh', `${status} /proc/self/status`, 'exit'],
    },
  ],
  'by-hand': [
    {
      goal: 'rootfs',
      lines: ['mkdir -p /c/prior/upper /c/prior/work /c/prior/merged && mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=/c/prior/upper,workdir=/c/prior/work /c/prior/merged'],
    },
    {
      goal: 'cgroup',
      lines: [
        'mkdir /sys/fs/cgroup/prior-box && echo 64M > /sys/fs/cgroup/prior-box/memory.max && echo 32 > /sys/fs/cgroup/prior-box/pids.max',
        "[ ! -e /sys/fs/cgroup/prior-box/cpu.max ] || echo '50000 100000' > /sys/fs/cgroup/prior-box/cpu.max",
      ],
    },
    {
      goal: 'start',
      lines: ['mkfifo /c/prior/go', "unshare --pid --fork --mount --uts --ipc --net sh -c 'read go < /c/prior/go; exec sh /c/prior/init.sh' &"],
      waitMs: 1000,
    },
    { goal: 'attach', lines: ['pid=$(pgrep -P $(pgrep -x unshare))', 'echo $pid > /sys/fs/cgroup/prior-box/cgroup.procs'] },
    {
      goal: 'wire',
      lines: ['ip link add veth-prior type veth peer name veth-prior-br && ip link set veth-prior-br master br-lab && ip link set veth-prior-br up && ip link set veth-prior netns $pid'],
    },
    {
      goal: 'init',
      lines: [
        "cat > /c/prior/init.sh <<'EOF'",
        'set -e',
        'mount --make-rprivate /',
        'mount --bind /c/prior/merged /c/prior/merged',
        'mkdir -p /c/prior/merged/.oldroot',
        'cd /c/prior/merged',
        'pivot_root . .oldroot',
        'cd /',
        'umount -l /.oldroot',
        'mount -t proc proc /proc',
        'hostname prior-box',
        'ip link set lo up',
        'ip addr add 10.200.0.10/24 dev veth-prior',
        'ip link set veth-prior up',
        'ip route add default via 10.200.0.1',
        'exec sleep 100000',
        'EOF',
        'echo go > /c/prior/go',
      ],
      waitMs: 3000,
    },
    {
      goal: 'inspect',
      lines: ['grep NSpid /proc/$pid/status', 'lsns -p $pid', 'cat /proc/$pid/cgroup', 'nsenter --target $pid --net ip addr'],
    },
  ],
};
