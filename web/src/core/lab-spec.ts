// The lab spec (design/13-lab-contract.md): what machines a lesson or an exam
// needs, said without naming what runs them. The browser, dtlab, a company's
// Kubernetes and its own Linux servers all take the same spec; checks read
// dt.facts/v1 from whichever answered. Lesson descriptions that predate it
// (RealLabProps, NetLabSpec, RealLab) are mapped to it beside their own types.

import type { Bi } from './i18n';

/**
 * The class of system a machine runs: `alpine` is Alpine with OpenRC and the
 * lesson packages (the v86 lab-node image), `ubuntu` is Ubuntu 24.04 with
 * systemd (the real-machine exams), `installer` is a blank machine booted
 * from installer media.
 */
export type OsClass = 'alpine' | 'ubuntu' | 'installer';

/** A switch port: one untagged VLAN, or a trunk with a native VLAN and tagged ones. */
export type LabPort = { mode: 'access'; vlan: number } | { mode: 'trunk'; vlan: number; vlans: number[] };

export interface LabNic {
  network: string;
  /** '10.0.0.11/24'; left out with dhcp. */
  address?: string;
  dhcp?: boolean;
  mac?: string;
  gateway?: string;
  /** Default: an access port of VLAN 1. */
  port?: LabPort;
}

export interface LabSpecMachine {
  name: string;
  role?: Bi;
  os: OsClass;
  /**
   * What a container cannot give: its own kernel and boot, extra disks,
   * virtualisation inside. `containers`: the kit for building containers by
   * hand (cgroup v2 mounted with cpu, memory, pids and io for child groups,
   * PSI, tmpfs at /c and /run, the image layers in /lab/img, runc, capsh,
   * conntrack, tc netem, lab-net and lab-break; the v86 lab-deep image).
   * `kubelet`: a single Kubernetes node (containerd with crun, the kubelet with
   * staticPodPath, crictl, CNI bridge, local images, and `lab-api up` for etcd
   * and kube-apiserver on the same machine; the v86 lab-kube image).
   * `toolchain`: the kit for building and inspecting machine code (an
   * assembler, a C compiler with binutils and the libc headers, gdb, strace,
   * file and xxd; lab-rv on riscv64; the v86 lab-asm image for x86 is not
   * built yet, so the browser provider declines it).
   */
  needs?: { kernel?: boolean; disks?: { sizeMB: number }[]; nested?: boolean; containers?: boolean; kubelet?: boolean; controlPlane?: boolean; toolchain?: boolean };
  /**
   * The processor architecture the machine runs; default `x86` (what every
   * environment gives). `riscv64` runs in the rv64 engine (the lab-rv image:
   * Alpine riscv64 with clang, lld, binutils, gdb and strace), not in the v86
   * lab, so the browser provider declines it.
   */
  arch?: 'x86' | 'riscv64';
  cpus?: number;
  memoryMB?: number;
  nics?: LabNic[];
  /** Root shell lines run once when the machine is new. */
  setup?: string[];
  /**
   * Root shell lines run at every start, after setup, also on a machine a
   * returning learner gets back from its saved state. Each must be harmless
   * when repeated: state the kernel keeps only while the machine runs, such as
   * a serial line flag, which a machine saved before the line existed lacks.
   */
  everyStart?: string[];
}

export interface LabSpecNetwork {
  name: string;
  cidr: string;
  /**
   * The network has an outside host at its first address (10.0.0.1 in
   * 10.0.0.0/24): it answers ping and HTTP on port 80 with the client's
   * address, and stands in for the internet the lab machines do not have.
   */
  outside?: boolean;
}

export interface LabSpecCluster {
  /** kuberoot: a ready cluster; kubeadm: nodes the learner makes a cluster of. */
  flavour: 'kuberoot' | 'kubeadm';
  nodes: number;
  /** The machine kubectl runs on. */
  client?: string;
}

export interface LabSpecFacts {
  /** dt.facts/v1 scopes read per machine (net, listen, svc, blk, lvm, fw…). */
  scopes?: Record<string, string[]>;
  files?: Record<string, string[]>;
  /** The read-only collector of an exam: trainer-check-host.sh or trainer-check.sh. */
  collector?: string;
}

export interface LabSpec {
  /** Names the lab for logs and for finding the same machines again. */
  id: string;
  machines: LabSpecMachine[];
  networks?: LabSpecNetwork[];
  cluster?: LabSpecCluster;
  facts?: LabSpecFacts;
}

/** The address and MAC the browser's lab gives machine i (0-based) when the lesson names none. */
export const defaultAddress = (i: number) => `10.0.0.${11 + i}/24`;
export const defaultMac = (i: number) => `02:64:74:00:00:${(i + 1).toString(16).padStart(2, '0')}`;

/** Why the spec cannot be right, if it cannot. */
export function specProblems(spec: LabSpec): string[] {
  const out: string[] = [];
  const names = new Set<string>();
  const nets = new Set((spec.networks ?? []).map((n) => n.name));
  for (const m of spec.machines) {
    if (!/^[a-z]([a-z0-9-]{0,14}[a-z0-9])?$/.test(m.name)) out.push(`machine name ${m.name}`);
    if (names.has(m.name)) out.push(`machine ${m.name} twice`);
    names.add(m.name);
    for (const n of m.nics ?? []) if (!nets.has(n.network)) out.push(`${m.name}: no network ${n.network}`);
  }
  if (!spec.machines.length && !spec.cluster) out.push('no machines and no cluster');
  return out;
}

/** The spec as it travels to a server: plain JSON, without the bilingual roles. */
export function wireSpec(spec: LabSpec): LabSpec {
  return { ...spec, machines: spec.machines.map(({ role: _role, ...m }) => m) };
}

/** Machines that need more than a container: their own kernel, disks or virtualisation. */
export const needsVM = (m: LabSpecMachine) => m.os !== 'alpine' || !!m.needs?.kernel || !!m.needs?.disks?.length || !!m.needs?.nested || !!m.needs?.containers;
