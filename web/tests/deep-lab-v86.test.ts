// The lab-deep machine on the real emulator: boots the profile in-process
// with the outside host at 10.0.0.1 on its switch and runs, as root, every
// mechanism the containers module of Kubernetes Deep Dive leans on: cgroup v2
// and its controllers, PID namespaces and NSpid, mount propagation, overlayfs
// with tmpfs upper and 9p lower layers, pivot_root, persistent namespaces,
// IPC, OOM and pids limits, PSI, network namespaces with a bridge and NAT,
// conntrack, netem, runc with a memory limit, capabilities and seccomp, and
// the homework scenes of lab-break. Each check prints PASS or FAIL with what
// the machine answered; DEEP_LAB_REPORT=<file> also writes the report there.
// It needs `npm run fetch:v86` and `npm run build:lab-image`, boots Alpine
// and takes several minutes (the app scene waits for its OOM), so it runs
// only on request, best in CI or on a build machine:
//
//   DEEP_LAB=1 npx vitest run tests/deep-lab-v86.test.ts --silent=false
//   DEEP_LAB=quick …   everything except the slow homework scenes

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { attachOutside } from '../src/engine/labhost/outside';
import { createHost } from '../src/engine/v86/host';
import { V86Lab } from '../src/engine/v86/lab';
import type { MachineAssets, TransportFactory } from '../src/engine/v86/machine';

const root = fileURLToPath(new URL('..', import.meta.url));
const lab = `${root}public/v86/lab/`;
/** The kernel and initramfs the image's manifest names for lab-deep (the lab kernel with CFS bandwidth control). */
type Boot = { kernel?: { file: string }; initrd?: { file: string } };
const manifest = existsSync(`${lab}manifest.json`) ? (JSON.parse(readFileSync(`${lab}manifest.json`, 'utf8')) as Boot & { profiles: Record<string, Boot> }) : null;
const bootFile = (what: 'kernel' | 'initrd', fallback: string): string => manifest?.profiles['lab-deep']?.[what]?.file ?? manifest?.[what]?.file ?? fallback;
const assets: MachineAssets = {
  wasm: `${root}node_modules/v86/build/v86.wasm`,
  bios: `${root}public/v86/seabios.bin`,
  vgaBios: `${root}public/v86/vgabios.bin`,
  bzimage: `${lab}${bootFile('kernel', 'vmlinuz-virt')}`,
  initrd: `${lab}${bootFile('initrd', 'initramfs-lab')}`,
  fsJson: `${lab}lab-deep.fs.json`,
  filesBase: `${lab}files/`,
  cmdline: 'rw root=host9p rootfstype=9p console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on psi=1',
  kernelSha: 'test',
};
const mode = process.env.DEEP_LAB ?? '';
const enabled = !!mode && existsSync(assets.fsJson!);
const slow = mode !== 'quick';
/** DEEP_LAB_ONLY=pids,net: run only these checks. */
const only = process.env.DEEP_LAB_ONLY ? new Set(process.env.DEEP_LAB_ONLY.split(',')) : null;

const inProcess: TransportFactory = (onMessage) => {
  const host = createHost((m) => setTimeout(() => onMessage(m), 0));
  return { post: (m) => void host(m), terminate() {} };
};
const cleanup: (() => void)[] = [];
afterAll(() => cleanup.forEach((f) => f()));

interface Check {
  id: string;
  /** What the check shows, for the report. */
  what: string;
  cmd: string;
  ok: (out: string, exit: number) => boolean;
  slow?: boolean;
}

const CG = '/sys/fs/cgroup';
const CHECKS: Check[] = [
  {
    id: 'cgroup2',
    what: 'cgroup2 at /sys/fs/cgroup; cpu memory pids io in the root subtree_control',
    cmd: `findmnt -n -o FSTYPE ${CG}; cat ${CG}/cgroup.subtree_control`,
    ok: (o) => /^cgroup2/m.test(o) && ['cpu', 'memory', 'pids', 'io'].every((c) => new RegExp(`\\b${c}\\b`).test(o.split('\n')[1] ?? '')),
  },
  {
    id: 'tmpfs',
    what: '/c and /run are tmpfs, the root is 9p and shared',
    cmd: 'findmnt -n -o FSTYPE /c; findmnt -n -o FSTYPE /run; findmnt -n -o FSTYPE,PROPAGATION /',
    ok: (o) => /^tmpfs\ntmpfs\n9p\s+shared/m.test(o),
  },
  {
    id: 'psi',
    what: 'PSI on (psi=1): /proc/pressure/cpu and cpu.pressure of a child group are readable',
    cmd: `grep -o 'psi=1' /proc/cmdline; mkdir -p ${CG}/psi && cat ${CG}/psi/cpu.pressure ${CG}/psi/memory.pressure && cat /proc/pressure/cpu; rmdir ${CG}/psi`,
    ok: (o) => /psi=1/.test(o) && (o.match(/some avg10=/g) ?? []).length >= 3,
  },
  {
    id: 'pidns',
    what: 'unshare --pid --fork --mount-proc: NSpid has two numbers, the inner one is 1',
    cmd: 'unshare --pid --fork --mount-proc sleep 1000 >/dev/null 2>&1 & sleep 1; p=$(pgrep -x -n sleep); grep NSpid /proc/$p/status; pstree -p -s $p; kill -9 $p',
    ok: (o) => /NSpid:\s+\d+\s+1\s*$/m.test(o) && /unshare/.test(o),
  },
  {
    id: 'propagation',
    what: 'findmnt PROPAGATION: shared on the host, private in unshare --mount',
    cmd: 'findmnt -n -o PROPAGATION /; unshare --mount findmnt -n -o PROPAGATION /',
    ok: (o) => /^shared\s*\nprivate/m.test(o),
  },
  {
    id: 'layers',
    what: 'image layers: busybox applets, httpd, motd/issue/os-release in base, /app/server and motd in app',
    cmd: 'ls /lab/img/base/bin/sh /lab/img/base/sbin/ip /lab/img/base/bin/hostname /lab/img/base/bin/ping /lab/img/base/bin/sleep /lab/img/base/usr/sbin/httpd /lab/img/base/etc/motd /lab/img/base/etc/issue /lab/img/base/etc/os-release /lab/img/app/app/server && cat /lab/img/app/etc/motd',
    ok: (o, e) => e === 0 && /app image/.test(o),
  },
  {
    id: 'overlay',
    what: 'overlay of app over base (9p lowers) with a tmpfs upper: copy-up and a 0,0 whiteout; base untouched',
    cmd: 'mkdir -p /c/upper /c/work /c/merged && mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=/c/upper,workdir=/c/work /c/merged && cat /c/merged/etc/motd && echo extra >> /c/merged/etc/motd && rm /c/merged/etc/issue && stat -c "%F %t,%T" /c/upper/etc/issue && ls /lab/img/base/etc/issue && grep -c extra /lab/img/app/etc/motd /lab/img/base/etc/motd; findmnt -n -o FSTYPE,OPTIONS /c/merged',
    ok: (o) => /app image/.test(o) && /character special file 0,0/.test(o) && /\/lab\/img\/base\/etc\/issue/.test(o) && /lowerdir=\/lab\/img\/app:\/lab\/img\/base/.test(o),
  },
  {
    id: 'whiteout-9p',
    what: 'a learner-made layer on 9p (/root/layers) with mknod c 0 0 works as a lowerdir whiteout',
    cmd: 'mkdir -p /root/layers/config/etc /c/u6 /c/w6 /c/m6 && printf "mine\\n" > /root/layers/config/etc/motd && rm -f /root/layers/config/etc/issue && mknod /root/layers/config/etc/issue c 0 0 && mount -t overlay overlay -o lowerdir=/root/layers/config:/lab/img/base,upperdir=/c/u6,workdir=/c/w6 /c/m6 && cat /c/m6/etc/motd && ls /c/m6/etc/issue; echo issue=$?',
    ok: (o) => /^mine$/m.test(o) && /issue=[12]/.test(o),
  },
  {
    id: 'pivot_root',
    what: 'pivot_root into the overlay inside unshare --mount --pid --fork, old root unmounted',
    cmd: `unshare --mount --pid --fork sh -c 'mount --bind /c/merged /c/merged && mkdir -p /c/merged/.oldroot && cd /c/merged && pivot_root . .oldroot && cd / && umount -l /.oldroot && mount -t proc proc /proc && cat /etc/os-release && echo oldroot=$(ls -A /.oldroot | wc -l) && echo pid=$$ && cat /proc/self/mountinfo | wc -l'`,
    ok: (o, e) => e === 0 && /dt base image/.test(o) && /oldroot=0/.test(o) && /pid=1/.test(o),
  },
  {
    id: 'uts-persist',
    what: 'unshare --uts=/run/ns/uts keeps the namespace on an nsfs mount; nsenter sees the name',
    cmd: 'mkdir -p /run/ns && touch /run/ns/uts && unshare --uts=/run/ns/uts hostname keeper && nsenter --uts=/run/ns/uts hostname && findmnt -n -o FSTYPE /run/ns/uts && hostname',
    ok: (o) => /^keeper\s*\nnsfs\s*\n(?!keeper)\S+/m.test(o),
  },
  {
    id: 'ipc',
    what: 'ipcmk -Q is seen by ipcs on the host and not in unshare --ipc',
    cmd: 'ipcmk -Q; ipcs -q | grep -c 0x; unshare --ipc ipcs -q | grep -c 0x',
    ok: (o) => /Message queue id: \d+/.test(o) && /^[1-9]\d*\s*\n0\s*$/m.test(o),
  },
  {
    id: 'oom',
    what: 'memory.max 50M: alloc 20 lives, alloc 200 and tail /dev/zero are OOM-killed; memory.events oom_kill grows',
    cmd: `mkdir -p ${CG}/lab && echo 50M > ${CG}/lab/memory.max && echo 0 > ${CG}/lab/memory.swap.max && cat ${CG}/lab/memory.max && sh -c 'echo $$ > ${CG}/lab/cgroup.procs; exec timeout 6 alloc 20' >/dev/null 2>&1; echo alloc20=$?; sh -c 'echo $$ > ${CG}/lab/cgroup.procs; exec alloc 200' >/dev/null 2>&1; echo alloc200=$?; sh -c 'echo $$ > ${CG}/lab/cgroup.procs; exec tail /dev/zero' >/dev/null 2>&1; echo tail=$?; grep oom_kill ${CG}/lab/memory.events; dmesg | grep -c 'Memory cgroup out of memory'`,
    ok: (o) => /^52428800$/m.test(o) && /alloc20=124/.test(o) && /alloc200=137/.test(o) && /tail=137/.test(o) && /^oom_kill 2$/m.test(o),
  },
  {
    id: 'pids',
    what: 'pids.max 20 and a fork loop: pids.events max > 0',
    cmd: `mkdir -p ${CG}/lab && echo 20 > ${CG}/lab/pids.max && sh -c 'echo $$ > ${CG}/lab/cgroup.procs; for i in $(seq 30); do sleep 60 & done' 2>/dev/null; sleep 1; echo current=$(cat ${CG}/lab/pids.current); cat ${CG}/lab/pids.events; echo 1 > ${CG}/lab/cgroup.kill`,
    ok: (o) => /^max [1-9]\d*$/m.test(o) && /^current=(19|20)$/m.test(o),
  },
  {
    id: 'cpu.max',
    what: 'cpu.max 20000 100000 and a busy loop for 3 s: cpu.stat nr_throttled and throttled_usec > 0 (the lab kernel has CONFIG_CFS_BANDWIDTH)',
    cmd: `ls ${CG}/lab/cpu.max && echo "20000 100000" > ${CG}/lab/cpu.max && cat ${CG}/lab/cpu.max && sh -c 'echo $$ > ${CG}/lab/cgroup.procs; exec timeout 3 sh -c "while :; do :; done"'; grep -E 'usage_usec|nr_throttled|throttled_usec' ${CG}/lab/cpu.stat; ls ${CG}/lab/ | grep '^cpu\\.'`,
    ok: (o) => /^20000 100000$/m.test(o) && /^nr_throttled [1-9]/m.test(o) && /^throttled_usec [1-9]/m.test(o),
  },
  {
    id: 'net',
    what: 'lab-net, netns red and blue on br-lab, ping the bridge and each other, NAT to the outside host',
    cmd: [
      'lab-net',
      'ip netns add red && ip netns add blue',
      'for n in red:2 blue:3; do ns=${n%:*}; a=${n#*:}; ip link add veth-$ns type veth peer name veth-$ns-br && ip link set veth-$ns netns $ns && ip link set veth-$ns-br master br-lab && ip link set veth-$ns-br up && ip -n $ns addr add 10.200.0.$a/24 dev veth-$ns && ip -n $ns link set veth-$ns up && ip -n $ns link set lo up && ip -n $ns route add default via 10.200.0.1; done',
      'ip netns exec red ping -c 2 -W 2 10.200.0.1 | grep -o "[0-9]*% packet loss"',
      'ip netns exec red ping -c 2 -W 2 10.200.0.3 | grep -o "[0-9]*% packet loss"',
      'ip netns exec red curl -s -m 5 http://10.0.0.1/',
      'ip netns exec red ping -c 2 -W 2 10.0.0.1 | grep -o "[0-9]*% packet loss"',
      'iptables -t nat -S POSTROUTING | grep MASQUERADE',
    ].join('; '),
    ok: (o) => (o.match(/ 0% packet loss|^0% packet loss/gm) ?? []).length === 3 && /hello from outside, you came from 10\.0\.0\.11/.test(o) && /10\.200\.0\.0\/24.*MASQUERADE/.test(o),
  },
  {
    id: 'conntrack',
    what: 'conntrack -L shows the NATed flow from 10.200.0.2',
    cmd: '(ip netns exec red ping -c 4 10.0.0.1 >/dev/null 2>&1 &); sleep 1; conntrack -L 2>/dev/null | grep 10.200.0.2',
    ok: (o) => /src=10\.200\.0\.2 dst=10\.0\.0\.1/.test(o) && /dst=10\.0\.0\.11/.test(o),
  },
  {
    id: 'netem',
    what: 'tc netem delay 100ms on veth-red-br raises the RTT red → blue to about 100 ms',
    cmd: 'tc qdisc add dev veth-red-br root netem delay 100ms && tc qdisc show dev veth-red-br && ip netns exec red ping -c 3 10.200.0.3 | tail -1; tc qdisc del dev veth-red-br root',
    ok: (o) => /netem.*delay 100ms/.test(o) && Number(/= [\d.]+\/([\d.]+)\//.exec(o)?.[1] ?? 0) >= 90,
  },
  {
    id: 'httpd-netns',
    what: 'BusyBox httpd from the image root in netns blue answers the host on 10.200.0.3:8080',
    cmd: '(ip netns exec blue chroot /c/merged /usr/sbin/httpd -p 8080 -h /www >/dev/null 2>&1 &); sleep 1; curl -s -m 5 http://10.200.0.3:8080/',
    ok: (o) => /hello from app/.test(o),
  },
  {
    id: 'runc',
    what: 'runc spec + run -d of the busybox bundle with a 64 MiB limit: memory.max in its cgroup, hostname, namespaces',
    cmd: [
      'cd /lab/bundle && runc spec && jq \'.process.terminal=false | .process.args=["sh","-c","hostname; sleep 1000"] | .hostname="prior-box" | .linux.resources.memory={"limit":67108864}\' config.json > c.json && mv c.json config.json',
      'runc run -d prior-box </dev/null >/tmp/prior.log 2>&1; echo run=$?',
      'runc list',
      'p=$(runc state prior-box | jq .pid); cg=$(sed -n "s/^0:://p" /proc/$p/cgroup); echo cg=$cg; cat /sys/fs/cgroup$cg/memory.max; lsns -p $p -o TYPE | tail -n +2 | sort | tr "\\n" " "; echo; grep -E "^(CapEff|Seccomp|NoNewPrivs):" /proc/$p/status; nsenter -t $p -u hostname',
    ].join('; '),
    ok: (o) => /run=0/.test(o) && /prior-box\s+\d+\s+running/.test(o) && /^67108864$/m.test(o) && /NoNewPrivs:\s+1/.test(o) && /^prior-box$/m.test(o),
  },
  {
    id: 'caps',
    what: 'capsh --decode; capsh --drop=cap_net_admin -- then ip link set lo down fails; Seccomp and NoNewPrivs in status',
    cmd: 'grep -E "^(CapEff|Seccomp|NoNewPrivs):" /proc/self/status; capsh --decode=$(awk \'/^CapEff/{print $2}\' /proc/self/status) | head -c 80; echo; capsh --drop=cap_net_admin -- -c "ip link set lo down" 2>&1; echo drop=$?; ip link show lo | grep -o "state [A-Z]*"; tini --version',
    ok: (o) => /0x[0-9a-f]+=cap_chown/.test(o) && /Operation not permitted/.test(o) && /drop=[12]/.test(o) && /^Seccomp:\s+0/m.test(o) && /tini version/.test(o),
  },
  {
    id: 'lab-break-net',
    what: 'lab-break net: both complaints reproduce; the four fixes repair them without re-creating anything',
    cmd: [
      'lab-break net',
      'ip netns exec shop ping -c 1 -W 2 10.210.0.3 >/dev/null 2>&1; echo db-before=$?',
      'ip netns exec shop curl -s -m 3 http://10.0.0.1/ >/dev/null 2>&1; echo out-before=$?',
      'cat /var/lib/lab-break/net',
      'sysctl -qw net.ipv4.ip_forward=1; ip -n shop route add default via 10.210.0.1; ip link set db-br up; ip -n db addr del 10.210.0.3/32 dev eth0; ip -n db addr add 10.210.0.3/24 dev eth0',
      'sleep 2; ip netns exec shop ping -c 3 -W 2 10.210.0.3 >/dev/null 2>&1; echo db-after=$?',
      'ip -n db -br addr; ip -br link show master br-shop; ip -n shop neigh; bridge link | grep br-shop',
      'ip netns exec shop curl -s -m 3 http://10.0.0.1/',
      'echo netns.shop=$(stat -L -c %i /run/netns/shop)',
      'lab-break net >/dev/null; lab-break reset',
    ].join('; '),
    ok: (o) => /db-before=1/.test(o) && /out-before=[1-9]/.test(o) && /db-after=0/.test(o) && /you came from 10\.0\.0\.11/.test(o),
  },
  {
    id: 'lab-break-zombies',
    what: 'lab-break zombies: zombies pile up under forker; with a reaping init (forker-start --init) they do not',
    cmd: [
      'lab-break zombies; sleep 25',
      `echo zombies=$(ps -eo stat= | grep -c '^Z'); cat ${CG}/forker/pids.current`,
      `echo 1 > ${CG}/forker/cgroup.kill; sleep 1`,
      `printf '%s\\n' '"$@" & child=$!' 'trap "kill -TERM \\$child" TERM INT' 'while :; do wait; [ -e /proc/$child ] || exit 0; done' > /root/mini-init.sh`,
      'forker-start --init /root/mini-init.sh; sleep 25',
      `echo zombies2=$(ps -eo stat= | grep -c '^Z'); lab-break reset >/dev/null`,
    ].join('; '),
    ok: (o) => Number(/zombies=(\d+)/.exec(o)?.[1]) >= 3 && Number(/zombies2=(\d+)/.exec(o)?.[1] ?? 9) <= 1,
    slow: true,
  },
  {
    id: 'lab-break-app',
    what: 'lab-break app: cache outgrows memory.max 64M, the OOM killer ends it, the watchdog restarts it',
    cmd: [
      'lab-break app; sleep 5',
      `cat ${CG}/shop/cgroup.procs | wc -l`,
      'sleep 200',
      `grep oom_kill ${CG}/shop/memory.events; dmesg | grep 'Killed process' | tail -1; tail -2 /var/log/shop-watchdog.log; pgrep -x cache >/dev/null && echo cache=up`,
      'lab-break reset >/dev/null',
    ].join('; '),
    ok: (o) => /^oom_kill [1-9]/m.test(o) && /\(cache\)/.test(o) && /cache=up/.test(o),
    slow: true,
  },
];

describe.skipIf(!enabled)('lab-deep on the real emulator', () => {
  it('runs every check of the containers module', async () => {
    const l = new V86Lab({ transport: inProcess, assets, bootCache: false, nodes: [{ name: 'host', profile: 'lab-deep', ip: '10.0.0.11/24' }] });
    cleanup.push(() => l.dispose());
    cleanup.push(attachOutside(l.switch));
    const t0 = performance.now();
    await l.start();
    const lines = [`boot ${Math.round(performance.now() - t0)} ms`];
    const results: { id: string; pass: boolean }[] = [];
    for (const c of CHECKS) {
      if ((c.slow && !slow) || (only && !only.has(c.id))) continue;
      const t = performance.now();
      const r = await l.exec('host', c.cmd);
      const pass = c.ok(r.out, r.exit);
      results.push({ id: c.id, pass });
      lines.push(`${pass ? 'PASS' : 'FAIL'} ${c.id} (${Math.round(performance.now() - t)} ms) — ${c.what}`, `  $ ${c.cmd}`, ...r.out.trimEnd().split('\n').map((x) => `  | ${x}`), `  exit ${r.exit}`);
    }
    const report = lines.join('\n') + '\n';
    console.log(report);
    if (process.env.DEEP_LAB_REPORT) writeFileSync(process.env.DEEP_LAB_REPORT, report);
    expect(results.filter((r) => !r.pass).map((r) => r.id)).toEqual([]);
  }, 40 * 60_000);
});
