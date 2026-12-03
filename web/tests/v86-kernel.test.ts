// The lab's own kernels on the real emulator (workflow "lab kernel",
// .github/workflows/lab-kernel.yml). Boots lab-node of the built image with
// the kernel its manifest names and checks what the kernel is for, plus the
// module set the container lessons lean on. Needs `npm run fetch:v86` and
// `npm run build:lab-image`; heavy, so only on request (CI, not a laptop):
//
//   V86_KERNEL=stock          npx vitest run tests/v86-kernel.test.ts
//   LAB_PROFILE_KERNELS=lab-node=cfs-bandwidth npm run build:lab-image
//   V86_KERNEL=cfs-bandwidth  npx vitest run tests/v86-kernel.test.ts
//
// V86_KERNEL_LOG=<file> also writes the transcript (Markdown) there.

import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import type { LabManifest } from '../src/engine/v86/assets';
import { createHost } from '../src/engine/v86/host';
import { V86Machine, type MachineAssets, type TransportFactory } from '../src/engine/v86/machine';

const root = fileURLToPath(new URL('..', import.meta.url));
const lab = `${root}public/v86/lab/`;
const mode = process.env.V86_KERNEL;
const enabled = !!mode && existsSync(`${lab}manifest.json`);

const inProcess: TransportFactory = (onMessage) => {
  const host = createHost((m) => setTimeout(() => onMessage(m), 0));
  return { post: (m) => void host(m), terminate() {} };
};

const log: string[] = [];
const note = (s: string) => {
  log.push(s);
  console.log(s);
};
const cleanup: (() => void)[] = [];
afterEach(() => {
  cleanup.splice(0).forEach((f) => f());
  if (process.env.V86_KERNEL_LOG) appendFileSync(process.env.V86_KERNEL_LOG, log.splice(0).join('\n') + '\n');
});

/** A script through the service channel, sent as base64 so quoting and newlines survive. */
async function run(m: V86Machine, script: string): Promise<{ out: string; exit: number }> {
  const b64 = Buffer.from(script.trim() + '\n').toString('base64');
  const r = await m.exec(`echo ${b64} | base64 -d > /tmp/t.sh && sh /tmp/t.sh 2>&1`);
  note('```\n$ ' + script.trim().split('\n').join('\n$ ') + '\n' + r.out.trimEnd() + `\n[exit ${r.exit}]\n` + '```');
  return r;
}

const num = (text: string, key: string) => Number(new RegExp(`^${key} (\\d+)`, 'm').exec(text)?.[1] ?? NaN);

describe.skipIf(!enabled)('the lab kernel in v86', () => {
  it(`lab-node on ${mode}: cpu.max throttles, the modules load`, async () => {
    const manifest = JSON.parse(readFileSync(`${lab}manifest.json`, 'utf8')) as LabManifest;
    const p = manifest.profiles['lab-node'];
    const kernel = p.kernel ?? manifest.kernel;
    const initrd = p.initrd ?? manifest.initrd;
    const own = mode !== 'stock';
    expect(p.kernel?.id).toBe(own ? mode : undefined);
    const assets: MachineAssets = {
      wasm: `${root}node_modules/v86/build/v86.wasm`,
      bios: `${root}public/v86/seabios.bin`,
      vgaBios: `${root}public/v86/vgabios.bin`,
      bzimage: `${lab}${kernel.file}`,
      initrd: `${lab}${initrd.file}`,
      fsJson: `${lab}${p.fsJson}`,
      filesBase: `${lab}files/`,
      // The course image turns pressure stall information on from the command line.
      cmdline: `${manifest.cmdline} psi=1`,
      kernelSha: 'test',
    };
    note(`## lab-node on ${own ? `our kernel \`${mode}\`` : "Alpine's kernel"}\n`);
    note(`kernel ${kernel.file}: ${statSync(assets.bzimage).size} bytes; initramfs ${initrd.file}: ${statSync(assets.initrd!).size} bytes; root ${p.rootBytes} bytes\n`);

    const m = new V86Machine({ transport: inProcess, assets, profile: 'lab-node', bootCache: false, identity: { hostname: 'lab' } });
    cleanup.push(() => m.dispose());
    const boot = await m.start();
    const { state } = await m.snapshot();
    note(`cold boot ${boot.ms} ms; boot state ${state.byteLength} bytes, gzip ${gzipSync(Buffer.from(state)).length} bytes\n`);

    const id = await run(m, 'uname -r\nuname -v\ngrep -E "CONFIG_(CFS_BANDWIDTH|FAIR_GROUP_SCHED)[= ]" /boot/config-$(uname -r)\ncat /proc/cmdline\ncat /proc/pressure/cpu');
    expect(id.out).toContain(own ? 'CONFIG_CFS_BANDWIDTH=y' : '# CONFIG_CFS_BANDWIDTH is not set');
    expect(id.out).toMatch(/^some avg10=/m);

    const cg = await run(m, [
      'grep -q "^cgroup2 /sys/fs/cgroup " /proc/mounts || mount -t cgroup2 cgroup2 /sys/fs/cgroup',
      'cat /sys/fs/cgroup/cgroup.controllers',
      'echo "+cpu +memory +pids" > /sys/fs/cgroup/cgroup.subtree_control',
      'mkdir -p /sys/fs/cgroup/lab',
      'ls /sys/fs/cgroup/lab | grep "^cpu\\." | tr "\\n" " "; echo',
    ].join('\n'));
    expect(cg.exit).toBe(0);
    expect(cg.out).toContain('cpu.weight');
    if (!own) {
      expect(cg.out).not.toContain('cpu.max');
    } else {
      expect(cg.out).toContain('cpu.max');
      const set = await run(m, 'cat /sys/fs/cgroup/lab/cpu.max\necho "20000 100000" > /sys/fs/cgroup/lab/cpu.max\ncat /sys/fs/cgroup/lab/cpu.max');
      expect(set.out).toContain('max 100000');
      expect(set.out).toContain('20000 100000');
      // A busy loop in the group for 10 s of guest time; the uptime counter gives the guest's wall clock.
      const busy = await run(m, [
        'cat /sys/fs/cgroup/lab/cpu.stat',
        't0=$(cut -d" " -f1 /proc/uptime)',
        'sh -c \'echo $$ > /sys/fs/cgroup/lab/cgroup.procs && exec timeout 10 sh -c "while :; do :; done"\'; echo "busy loop exit $?"',
        't1=$(cut -d" " -f1 /proc/uptime)',
        'echo "wall $(awk -v a=$t0 -v b=$t1 \'BEGIN{printf "%d", (b-a)*1000000}\')"',
        'cat /sys/fs/cgroup/lab/cpu.stat',
      ].join('\n'));
      const after = busy.out.slice(busy.out.lastIndexOf('usage_usec'));
      const usage = num(after, 'usage_usec');
      const wall = num(busy.out, 'wall');
      const throttled = num(after, 'nr_throttled');
      const throttledUsec = num(after, 'throttled_usec');
      note(`usage ${usage} µs of ${wall} µs = ${((100 * usage) / wall).toFixed(1)} %; nr_throttled ${throttled}; throttled_usec ${throttledUsec}\n`);
      expect(busy.out).toContain('busy loop exit 124');
      expect(throttled).toBeGreaterThan(0);
      expect(throttledUsec).toBeGreaterThan(0);
      expect(usage / wall).toBeGreaterThan(0.12);
      expect(usage / wall).toBeLessThan(0.3);
    }

    // What the container lessons do with the kernel's modules: two netns on a bridge, NAT to a
    // routed neighbour that has no route back, netem delay, overlayfs on tmpfs.
    const net = await run(m, `
set -e
ip link add br-lab type bridge
ip addr add 10.10.0.1/24 dev br-lab
ip link set br-lab up
for n in red blue; do ip netns add $n; ip link add v-$n type veth peer name eth0 netns $n; ip link set v-$n master br-lab up; ip -n $n link set lo up; ip -n $n link set eth0 up; done
ip -n red addr add 10.10.0.2/24 dev eth0
ip -n blue addr add 10.10.0.3/24 dev eth0
ip -n red route add default via 10.10.0.1
ip netns exec red ping -c2 -W2 10.10.0.3 | tail -2
ip netns add outside
ip link add v-out type veth peer name eth0 netns outside
ip addr add 192.168.77.1/24 dev v-out
ip link set v-out up
ip -n outside addr add 192.168.77.2/24 dev eth0
ip -n outside link set eth0 up
sysctl -qw net.ipv4.ip_forward=1
nft add table ip nat
nft add chain ip nat post '{ type nat hook postrouting priority 100; }'
nft add rule ip nat post ip saddr 10.10.0.0/24 oifname v-out counter masquerade
ip netns exec red ping -c2 -W2 192.168.77.2 | tail -2
nft list chain ip nat post | grep masquerade
tc qdisc add dev v-blue root netem delay 200ms
tc qdisc show dev v-blue
ip netns exec red ping -c3 -W3 10.10.0.3 | tail -1
mkdir -p /run/ov && mount -t tmpfs tmpfs /run/ov && mkdir /run/ov/lower /run/ov/upper /run/ov/work /run/ov/merged
echo lower > /run/ov/lower/f
mount -t overlay overlay -o lowerdir=/run/ov/lower,upperdir=/run/ov/upper,workdir=/run/ov/work /run/ov/merged
echo changed > /run/ov/merged/f
echo "lower: $(cat /run/ov/lower/f), upper: $(cat /run/ov/upper/f)"
lsmod | awk 'NR>1{print $1}' | sort | tr '\\n' ' '; echo
dmesg | grep -iE 'unknown symbol|disagrees about version|module verification|taint' || echo 'no module errors in dmesg'
`);
    expect(net.exit).toBe(0);
    expect(net.out).toMatch(/2 packets transmitted, 2 (packets )?received[\s\S]*2 packets transmitted, 2 (packets )?received/);
    expect(net.out).toMatch(/counter packets [1-9]/);
    expect(net.out).toContain('netem');
    const avg = Number(/= [\d.]+\/([\d.]+)\//.exec(net.out.slice(net.out.indexOf('qdisc netem')))?.[1] ?? 0);
    expect(avg).toBeGreaterThanOrEqual(190);
    expect(net.out).toContain('lower: lower, upper: changed');
    for (const mod of ['veth', 'bridge', 'overlay', 'sch_netem', 'nf_conntrack', 'nf_nat']) expect(net.out).toContain(mod);
    expect(net.out).not.toMatch(/unknown symbol|disagrees about version/i);
  }, 1_200_000);
});
