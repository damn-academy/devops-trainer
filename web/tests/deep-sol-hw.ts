// Reference solutions of the six homework labs of the trainer course
// (training.hw.*), typed into the learner's terminal by
// tests/deep-reallab-v86.test.ts. Steps are keyed by goal; a step may have no
// lines when an earlier step already made its goal hold. Long scripts go in
// as heredocs. `alloc` is not used here; where a lab waits for a time window,
// the waiting is a `sleep` in a step of its own with a matching waitMs.

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

/** /root/my-container.sh: start `<name> <address> <memory> <cpu quota in µs per 100 ms> <pids>`, or `--rm <name>`. */
const MY_CONTAINER = [
  "cat > /root/my-container.sh <<'EOF'",
  '#!/bin/sh',
  'set -e',
  'if [ "$1" = --rm ]; then',
  '  n=$2; d=/c/$n; g=/sys/fs/cgroup/$n',
  '  [ -d $g ] && echo 1 > $g/cgroup.kill',
  '  i=0; while [ -d $g ] && [ -s $g/cgroup.procs ] && [ $i -lt 30 ]; do sleep 0.1; i=$((i + 1)); done',
  '  rmdir $g 2>/dev/null || true',
  '  ip link del h$n 2>/dev/null || true',
  '  umount $d/merged 2>/dev/null || true',
  '  rm -rf $d',
  '  exit 0',
  'fi',
  'n=$1; addr=$2; mem=$3; cpu=$4; pids=$5; d=/c/$n; g=/sys/fs/cgroup/$n',
  'mkdir -p $d/upper $d/work $d/merged',
  'mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=$d/upper,workdir=$d/work $d/merged',
  'mkdir -p $g',
  'echo $mem > $g/memory.max',
  '[ -e $g/cpu.max ] && echo "$cpu 100000" > $g/cpu.max',
  'echo $pids > $g/pids.max',
  'cat > $d/init.sh <<INIT',
  'set -e',
  'mount --make-rprivate /',
  'cd $d/merged',
  'mkdir -p .oldroot proc',
  'pivot_root . .oldroot',
  'cd /',
  'umount -l /.oldroot',
  'rmdir /.oldroot',
  'mount -t proc proc /proc',
  'hostname $n',
  'ip link set lo up',
  'ip addr add $addr/24 dev c$n',
  'ip link set c$n up',
  'ip route add default via 10.200.0.1',
  'exec sleep 100000',
  'INIT',
  'rm -f $d/go; mkfifo $d/go',
  'setsid unshare --pid --fork --mount --uts --ipc --net sh -c "read go < $d/go; exec sh $d/init.sh" </dev/null >$d/log 2>&1 &',
  'u=$!',
  'i=0; pid=; while [ -z "$pid" ] && [ $i -lt 50 ]; do pid=$(pgrep -P $u || true); sleep 0.1; i=$((i + 1)); done',
  'echo $pid > $g/cgroup.procs',
  'echo $pid > $d/pid',
  'ip link add h$n type veth peer name c$n',
  'ip link set c$n netns $pid',
  'ip link set h$n master br-lab up',
  'echo go > $d/go',
  'echo "$n: pid $pid"',
  'EOF',
  'chmod +x /root/my-container.sh',
];

/** /root/mini-init.sh: runs its arguments, forwards TERM and INT, reaps every child (ash `wait` reaps orphans too). */
const MINI_INIT = [
  "cat > /root/mini-init.sh <<'EOF'",
  '#!/bin/sh',
  '"$@" &',
  'child=$!',
  "trap 'kill -TERM $child 2>/dev/null' TERM INT",
  'code=0',
  'while kill -0 $child 2>/dev/null; do wait $child; code=$?; done',
  'exit $code',
  'EOF',
];

export const SOL_HW: Record<string, Sol> = {
  'hw.script': [
    { goal: 'run', lines: [...MY_CONTAINER, '/root/my-container.sh hw-box 10.200.0.20 128M 25000 32', 'sleep 1'] },
    { goal: 'root', lines: [] },
    { goal: 'limits', lines: [] },
    { goal: 'net', lines: ['ping -c1 -W2 10.200.0.20'] },
    { goal: 'second', lines: ['/root/my-container.sh hw-box2 10.200.0.21 64M 50000 16', 'sleep 1', 'ping -c1 -W2 10.200.0.21'] },
    { goal: 'rm', lines: ['/root/my-container.sh --rm hw-box2', 'sleep 1'] },
  ],

  'hw.pod': [
    {
      goal: 'holder',
      lines: [
        "unshare --net --uts --ipc sh -c 'hostname pod-a; exec sleep infinity' </dev/null >/dev/null 2>&1 &",
        'sleep 1; H=$(pgrep -nx sleep); echo holder $H',
        'ip link add vpod type veth peer name eth0 netns $H',
        'ip link set vpod master br-lab up',
        'nsenter -t $H -n ip link set lo up',
        'nsenter -t $H -n ip addr add 10.200.0.30/24 dev eth0',
        'nsenter -t $H -n ip link set eth0 up',
        'nsenter -t $H -n ip route add default via 10.200.0.1',
      ],
    },
    {
      goal: 'containers',
      lines: [
        'for c in web side; do mkdir -p /c/$c/upper /c/$c/work /c/$c/merged; mount -t overlay overlay -o lowerdir=/lab/img/base,upperdir=/c/$c/upper,workdir=/c/$c/work /c/$c/merged; done',
        'mkdir -p /c/web/merged/www /c/side/merged/log',
        'echo hello from web > /c/web/merged/www/index.html',
        "echo '127.0.0.1 localhost' > /c/side/merged/etc/hosts",
        'nsenter -t $H -n -u -i unshare --pid --mount --fork chroot /c/web/merged /usr/sbin/httpd -f -p 8080 -h /www </dev/null >/dev/null 2>&1 &',
        'sleep 1',
        "nsenter -t $H -n -u -i unshare --pid --mount --fork chroot /c/side/merged sh -c 'while :; do wget -qO- http://localhost:8080/ >> /log/out.txt; sleep 5; done' </dev/null >/dev/null 2>&1 &",
        'sleep 2',
      ],
    },
    { goal: 'curl', lines: ['curl -s 10.200.0.30:8080'] },
    {
      goal: 'restart',
      lines: [
        // httpd is PID 1 of its namespace and has no TERM handler: only KILL ends it.
        'pkill -KILL -x httpd; sleep 1',
        'nsenter -t $H -n -u -i unshare --pid --mount --fork chroot /c/web/merged /usr/sbin/httpd -f -p 8080 -h /www </dev/null >/dev/null 2>&1 &',
        'sleep 12',
        'tail -n 3 /c/side/merged/log/out.txt',
      ],
    },
  ],

  'hw.netdebug': [
    { goal: 'ext', lines: ['ip -n shop route add default via 10.210.0.1', 'sysctl -w net.ipv4.ip_forward=1', 'ip netns exec shop wget -qO- -T 3 http://10.0.0.1/'] },
    { goal: 'db', lines: ['ip link set db-br up', 'ip -n db addr del 10.210.0.3/32 dev eth0', 'ip -n db addr add 10.210.0.3/24 dev eth0', 'ip netns exec shop ping -c1 -W2 10.210.0.3'] },
    { goal: 'kept', lines: [] },
    {
      goal: 'notes',
      lines: [
        "cat > /root/netdebug.txt <<'EOF'",
        'shop had no default route: ip -n shop route',
        'the host did not forward packets, ip_forward was 0: sysctl net.ipv4.ip_forward',
        'the host end of db cable db-br was down: ip link show master br-shop',
        'db had a /32 mask and no route back to shop: ip -n db addr',
        'EOF',
      ],
    },
  ],

  'hw.oom': [
    {
      goal: 'notes',
      lines: [
        'cat /sys/fs/cgroup/shop/memory.events',
        'echo 96M > /sys/fs/cgroup/shop/memory.max',
        "cat > /root/oom.txt <<'EOF'",
        'cache grows to 56 MiB and the OOM killer ends it: oom_kill in /sys/fs/cgroup/shop/memory.events and dmesg.',
        'api, worker and cache need about 80 MiB together, the group had 64M; memory.max of shop is now 96M.',
        'EOF',
      ],
    },
    { goal: 'stable', lines: ['sleep 200'], waitMs: 215_000 },
    { goal: 'limit', lines: [] },
  ],

  'hw.init': [
    { goal: 'init', lines: [...MINI_INIT, 'echo 1 > /sys/fs/cgroup/forker/cgroup.kill', 'sleep 1', 'forker-start --init /root/mini-init.sh'] },
    { goal: 'zombies', lines: ['sleep 135'], waitMs: 150_000 },
    { goal: 'pids', lines: [] },
    { goal: 'term', lines: ['sleep 3'] },
  ],

  'hw.layers': [
    {
      goal: 'overlay',
      lines: [
        'mkdir -p /root/layers/tools/usr/local/bin /root/layers/config/etc',
        "printf '#!/bin/sh\\necho hello from my layer\\n' > /root/layers/tools/usr/local/bin/hello",
        'chmod +x /root/layers/tools/usr/local/bin/hello',
        'echo my own motd > /root/layers/config/etc/motd',
        'mknod /root/layers/config/etc/issue c 0 0',
        'mkdir -p /c/l/upper /c/l/work /c/l/merged',
        'mount -t overlay overlay -o lowerdir=/root/layers/config:/root/layers/tools:/lab/img/base,upperdir=/c/l/upper,workdir=/c/l/work /c/l/merged',
        'chroot /c/l/merged /usr/local/bin/hello',
      ],
    },
    { goal: 'hello', lines: [] },
    { goal: 'motd', lines: [] },
    { goal: 'issue', lines: [] },
    { goal: 'whiteout', lines: [] },
    { goal: 'base', lines: [] },
  ],
};
