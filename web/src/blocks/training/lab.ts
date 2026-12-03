// Shared parts of the Kubernetes Deep Dive trainer labs: the machine of the
// `lab-deep` profile, the setup every lab repeats, the probes that read the
// kernel's view of processes, namespaces and cgroups, and the helpers that
// turn a probe's text into typed facts for the checks.
//
// Every check reads the machine: a probe is a root command run on the
// service channel (never in the learner's terminal), its output goes into
// `reach['<id>']`. Goals that also look at what a command printed (the
// learner read a file, saw an error) read `term.main[].out`, never the typed
// line. Such goals list a plain path in `watch` so that the widget collects
// the full facts (with the terminal) for them; see `deepLab()`.
//
// The machine is the profile lab-deep of branch feat/deep-platform
// (scripts/lab-deep): cgroup2 at /sys/fs/cgroup with +cpu +memory +pids +io
// in the root subtree_control, /c and /run on tmpfs, the root made rshared
// like systemd does, image layers /lab/img/base and /lab/img/app, the OCI
// bundle root /lab/bundle/rootfs, runc, capsh, conntrack, tini, BusyBox
// httpd, and the helpers alloc, lab-net, lab-break and forker-start.

import type { Bi } from '../../core/i18n';
import type { Facts, Level } from '../../core/types';
import type { LabGoal, LabMachine, LabProbe, LabProfile, RealLabProps } from '../linux/reallab/spec';

// TODO(feat/deep-platform): drop the cast once LabProfile has 'lab-deep'.
export const DEEP_PROFILE = 'lab-deep' as LabProfile;
export const HOST = 'host';
/** The neighbour that plays "a server outside" in the network labs (lab-node, nginx answers with the client's address). */
export const OUTSIDE = 'outside';
export const HOST_IP = '10.0.0.11';
export const OUTSIDE_IP = '10.0.0.12';

/**
 * Run as root once after boot, before the learner gets the prompt. The boot
 * service of lab-deep (scripts/lab-deep/setup.sh) already prepares cgroup v2
 * with +cpu +memory +pids +io, tmpfs on /c and /run, a shared root and the
 * image layers; running it again changes nothing. `alloc N` (holds N MiB
 * until Ctrl-C), `lab-net`, `lab-break net|app|zombies|reset` and
 * `forker-start` are in /usr/local/bin.
 */
export const BASE_SETUP: string[] = ['[ -x /usr/libexec/dt/lab-deep-setup ] && /usr/libexec/dt/lab-deep-setup; true'];

/** The bridge and NAT alone (`lab-net`): the starting point of the hand-made container and the homework. */
export const BRIDGE_SETUP: string[] = ['lab-net >/dev/null'];

/** The lesson network of the network lesson: red and blue on br-lab, NAT out (the end state of the net steps). */
export const NET_SETUP: string[] = [
  ...BRIDGE_SETUP,
  ...['red:2', 'blue:3'].map((x) => {
    const [n, a] = x.split(':');
    return `ip netns add ${n} && ip link add veth-${n} type veth peer name veth-${n}-br && ip link set veth-${n} netns ${n} && ip link set veth-${n}-br master br-lab && ip link set veth-${n}-br up && ip -n ${n} addr add 10.200.0.${a}/24 dev veth-${n} && ip -n ${n} link set veth-${n} up && ip -n ${n} link set lo up && ip -n ${n} route add default via 10.200.0.1`;
  }),
];

/** nginx on the outside machine answers every request with the client's address (as the network block's `peer`). */
export const ECHO_SERVER = `cat > /etc/nginx/http.d/default.conf <<'DT_EOF'
server {
    listen 80 default_server;
    location / { default_type text/plain; return 200 "$remote_addr"; }
}
DT_EOF
rc-service nginx start >/dev/null 2>&1 || nginx`;

export function hostMachine(role: Bi, setup: string[] = [], memoryMB = 256): LabMachine {
  return { name: HOST, role, profile: DEEP_PROFILE, memoryMB, setup: [...BASE_SETUP, ...setup] };
}

export function outsideMachine(role: Bi): LabMachine {
  return { name: OUTSIDE, role, ip: `${OUTSIDE_IP}/24`, setup: [ECHO_SERVER] };
}

// ── goals ───────────────────────────────────────────────────────────────

/**
 * A goal of a trainer lab. `reads` lists the probes its function check reads;
 * `term: true` says it also reads what commands printed; `after: true` makes
 * it wait its turn (a goal that passes on an absence — "the process is gone",
 * "nothing is left" — must not be judged before the goals in front of it);
 * `explain` is the lead's "Пояснение после выполнения", shown in a text
 * section after the lab.
 */
export interface DeepGoal extends LabGoal {
  reads?: string[];
  term?: boolean;
  after?: boolean;
  explain?: Bi;
}

/** A path the full facts read anyway; listing it in `watch` makes a goal "not probe-only". */
const FULL = '/proc/uptime';

export type DeepLabProps = RealLabProps & { id: string; tasks: DeepGoal[] };

/** Build the widget props of a lesson's lab: `watch` from each goal's probes and needs. */
export function deepLab(p: { id: string; machines: LabMachine[]; tasks: DeepGoal[]; probes: LabProbe[]; intro?: Bi; autostart?: boolean }): DeepLabProps {
  const watch: Record<string, string[]> = {};
  for (const g of p.tasks) {
    const w = (g.reads ?? []).map((id) => `probe:${id}`);
    if (g.term || g.after) w.push(FULL);
    if (w.length) watch[g.id] = w;
  }
  const ids = new Set(p.probes.map((x) => x.id));
  for (const g of p.tasks) for (const r of g.reads ?? []) if (!ids.has(r)) throw new Error(`deep lab ${p.id}: goal ${g.id} reads unknown probe ${r}`);
  return { id: p.id, machines: p.machines, tasks: p.tasks, probes: p.probes, watch, ...(p.intro ? { intro: p.intro } : {}), ...(p.autostart === false ? { autostart: false } : {}) };
}

/** A lab of only some goals of a lesson's lab (the same machines and probes). */
export function subLab(lab: DeepLabProps, id: string, goals: string[], extra: { intro?: Bi; autostart?: boolean; setup?: string[] } = {}): DeepLabProps {
  const tasks = goals.map((g) => {
    const x = lab.tasks.find((t) => t.id === g);
    if (!x) throw new Error(`deep lab ${lab.id}: no goal ${g}`);
    return x;
  });
  const machines = extra.setup ? lab.machines.map((m, i) => (i === 0 ? { ...m, setup: [...(m.setup ?? []), ...extra.setup!] } : m)) : lab.machines;
  return deepLab({ id, machines, tasks, probes: lab.probes ?? [], intro: extra.intro, autostart: extra.autostart });
}

export const labSection = (id: string, props: RealLabProps, levels?: Level[]) => ({ id, kind: 'widget' as const, step: 'practice' as const, widget: 'linux.lab', props, ...(levels ? { levels } : {}) });

// ── reading facts ───────────────────────────────────────────────────────

type Reach = { exit?: number; out?: string };
export const reach = (f: Facts, id: string): Reach => ((f.reach ?? {}) as Record<string, Reach>)[id] ?? {};
export const out = (f: Facts, id: string): string => String(reach(f, id).out ?? '');
export const ok = (f: Facts, id: string): boolean => reach(f, id).exit === 0;
/** Outputs of the learner's recent commands (never the typed lines). */
export const outs = (f: Facts): string[] => ((f.term?.main ?? []) as { out: string }[]).map((r) => r.out ?? '');
export const anyOut = (f: Facts, re: RegExp): boolean => outs(f).some((o) => re.test(o));
/** A tagged line of a probe: `@tag value`. */
export const tag = (f: Facts, id: string, t: string): string => (new RegExp(`^@${t} ?(.*)$`, 'm').exec(out(f, id))?.[1] ?? '').trim();
export const tags = (f: Facts, id: string, t: string): string[] => [...out(f, id).matchAll(new RegExp(`^@${t} ?(.*)$`, 'gm'))].map((m) => m[1].trim());

// ── the process probe ───────────────────────────────────────────────────

export interface ProcInfo {
  pid: number;
  ppid: number;
  name: string;
  state: string;
  uid: number;
  /** NSpid: the number in every PID namespace, from the host's down to its own. */
  nspid: number[];
  /** Namespace inode per type: pid, mnt, uts, ipc, net, user, cgroup. */
  ns: Record<string, string>;
  /** The cgroup v2 path, '/lab'. */
  cgroup: string;
  cmd: string;
  capEff: string;
  capBnd: string;
  seccomp: number;
  noNewPrivs: number;
}

/**
 * A probe that describes processes: every process in a nested PID namespace
 * plus the processes whose name matches `names` (a pgrep -x pattern), with
 * their status lines, namespaces, cgroup and command line, and the host's
 * namespaces (of PID 1). The trainer's own service shell and its children are
 * left out by `procs()`.
 */
export function psProbe(id: string, names = 'sleep|sh|ash|bash', on = HOST): LabProbe {
  const cmd = [
    `svc=$(cat /tmp/.dt-svc 2>/dev/null); echo "@svc $svc"`,
    `echo "@tree"; ps -eo pid=,ppid= 2>/dev/null`,
    `echo "@end"`,
    `for p in $( { grep -lE '^NSpid:[[:space:]]+[0-9]+[[:space:]]+[0-9]+' /proc/[0-9]*/status 2>/dev/null | cut -d/ -f3; pgrep -x '${names}'; } | sort -un); do`,
    `  [ -r /proc/$p/status ] || continue`,
    `  echo "@p $p"`,
    `  grep -E '^(Name|State|PPid|Uid|NSpid|CapEff|CapBnd|Seccomp|NoNewPrivs):' /proc/$p/status 2>/dev/null`,
    `  echo "ns $(ls -l /proc/$p/ns/ 2>/dev/null | sed -n 's/.* -> \\([a-z_]*\\):\\[\\([0-9]*\\)\\]$/\\1=\\2/p' | tr '\\n' ' ')"`,
    `  echo "cg $(sed -n 's/^0:://p' /proc/$p/cgroup 2>/dev/null)"`,
    `  echo "cmd $(tr '\\0' ' ' < /proc/$p/cmdline 2>/dev/null)"`,
    `done`,
    `echo "@host $(ls -l /proc/1/ns/ | sed -n 's/.* -> \\([a-z_]*\\):\\[\\([0-9]*\\)\\]$/\\1=\\2/p' | tr '\\n' ' ')"`,
  ].join('\n');
  return { id, on, cmd };
}

function parseNs(s: string): Record<string, string> {
  const ns: Record<string, string> = {};
  for (const kv of s.trim().split(/\s+/)) {
    const [k, v] = kv.split('=');
    if (k && v) ns[k] = v;
  }
  return ns;
}

/** The host's namespaces (those of PID 1). */
export const hostNs = (f: Facts, id = 'ps'): Record<string, string> => parseNs(tag(f, id, 'host'));

/** The processes a psProbe described, without the trainer's service shell and its children. */
export function procs(f: Facts, id = 'ps'): ProcInfo[] {
  const text = out(f, id);
  const svc = Number(tag(f, id, 'svc')) || -1;
  const parent = new Map<number, number>();
  const tree = /^@tree\n([\s\S]*?)^@end$/m.exec(text)?.[1] ?? '';
  for (const line of tree.split('\n')) {
    const [a, b] = line.trim().split(/\s+/).map(Number);
    if (a) parent.set(a, b);
  }
  const service = (pid: number): boolean => {
    for (let p = pid, n = 0; p > 1 && n < 64; p = parent.get(p) ?? 0, n++) if (p === svc) return true;
    return false;
  };
  const list: ProcInfo[] = [];
  for (const block of text.split(/^@p /m).slice(1)) {
    const lines = block.split('\n');
    const pid = Number(lines[0]);
    const field = (k: string) => (lines.find((l) => l.startsWith(`${k}:`)) ?? '').slice(k.length + 1).trim();
    const line = (k: string) => (lines.find((l) => l.startsWith(`${k} `)) ?? `${k} `).slice(k.length + 1).trim();
    const p: ProcInfo = {
      pid,
      ppid: Number(field('PPid')) || parent.get(pid) || 0,
      name: field('Name'),
      state: field('State').charAt(0),
      uid: Number(field('Uid').split(/\s+/)[0]) || 0,
      nspid: field('NSpid').split(/\s+/).filter(Boolean).map(Number),
      ns: parseNs(line('ns')),
      cgroup: line('cg'),
      cmd: line('cmd'),
      capEff: field('CapEff'),
      capBnd: field('CapBnd'),
      seccomp: Number(field('Seccomp')) || 0,
      noNewPrivs: Number(field('NoNewPrivs')) || 0,
    };
    if (pid && !service(pid)) list.push(p);
  }
  return list;
}

/** PID 1 of its own PID namespace: two or more numbers in NSpid, the last one 1. */
export const ownPid1 = (p: ProcInfo): boolean => p.nspid.length >= 2 && p.nspid[p.nspid.length - 1] === 1;
/** In its own namespace of this type (not the host's). */
export const ownNs = (f: Facts, p: ProcInfo, type: string, id = 'ps'): boolean => !!p.ns[type] && p.ns[type] !== hostNs(f, id)[type];

/** Bit n of a hex capability mask. */
export const capBit = (mask: string, bit: number): boolean => {
  try {
    return ((BigInt(`0x${mask || '0'}`) >> BigInt(bit)) & 1n) === 1n;
  } catch {
    return false;
  }
};

/** A probe that prints files with tags: `@<tag> <contents on one line>`; missing files print `@<tag>!`. */
export function filesProbe(id: string, files: Record<string, string>, on = HOST): LabProbe {
  const cmd = Object.entries(files)
    .map(([t, path]) => `if [ -e ${path} ]; then echo "@${t} $(tr '\\n' ' ' < ${path} 2>/dev/null)"; else echo "@${t}!"; fi`)
    .join('\n');
  return { id, on, cmd };
}

/** Whether a filesProbe saw the file. */
export const has = (f: Facts, id: string, t: string): boolean => new RegExp(`^@${t}( |$)`, 'm').test(out(f, id));
