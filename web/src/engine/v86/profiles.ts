// Machine profiles: which image a real machine boots and how (design 00 §6.13).
//
//   buildroot      the v86 demo kernel with BusyBox (the first wave; 32 MB)
//   lab-node       the trainer's Alpine Linux x86 image on a 9p root: bash,
//                  OpenRC, sshd, nginx, iproute2, nftables/iptables, dnsmasq,
//                  LVM, parted, git, OpenTofu, man pages (scripts/build-lab-image.mjs)
//   lab-installer  the same distribution as installer media: a small live
//                  system, the package repository at /media/cdrom/apks and a
//                  blank disk to install onto; after `reboot` the machine
//                  starts from that disk through its own boot loader
//   lab-editors    lab-node's toolbox plus Vim, Neovim, Emacs (no X), tmux and
//                  ripgrep, with the trainer's read-only editor agents
//                  (scripts/lab-editors) and the training files in /srv/train
//   lab-deep       lab-node's toolbox plus the container kit (course
//                  Kubernetes Deep Dive): cgroup v2 mounted with its
//                  controllers, tmpfs /c and /run, image layers in /lab/img,
//                  runc, capsh, conntrack, tini, lab-net and lab-break, PSI
//                  on (kernel parameter psi=1) (scripts/lab-deep)
//   lab-kube       a single Kubernetes node (course Kubernetes Deep Dive,
//                  module 2): containerd with crun, the kubelet with
//                  staticPodPath, crictl, the CNI bridge, local images, and
//                  `lab-api up` for etcd and kube-apiserver (scripts/lab-kube)
//   lab-asm        lab-node's toolbox plus NASM, GCC, binutils, the musl
//                  headers, GDB and xxd (course «Архитектура компьютера»,
//                  modules 13 and 26)
//   lab-kube-api   the same node with etcd and kube-apiserver started at boot
//                  (`lab-api plane`), so its boot snapshot holds a ready API
//                  server and `lab-api up` only attaches the kubelet
//
// Lessons pick a profile by id; the files come from public/v86/lab/manifest.json.

import { bi, type Bi } from '../../core/i18n';

export type ProfileId = 'buildroot' | 'lab-node' | 'lab-installer' | 'lab-editors' | 'lab-deep' | 'lab-kube' | 'lab-kube-api' | 'lab-asm';

export interface DiskSpec {
  /** IDE slot: hda is /dev/sda in the guest, hdb is /dev/sdb. */
  slot?: 'hda' | 'hdb';
  sizeMB: number;
}

export interface MachineProfile {
  id: ProfileId;
  title: Bi;
  /** Which image family: the Buildroot bzImage or the lab Alpine image. */
  image: 'buildroot' | 'alpine';
  memoryMB: number;
  nic: 'ne2k' | 'virtio';
  /** Disks attached when the lesson does not say otherwise. */
  disks: DiskSpec[];
  hostname: string;
  /** sshd runs on boot (host keys are regenerated for every clone). */
  sshd: boolean;
  /** Part of the boot-snapshot key: bump when the bootstrap or identity of this profile changes. */
  version: number;
}

export const PROFILES: Record<ProfileId, MachineProfile> = {
  buildroot: {
    id: 'buildroot',
    title: bi('Linux 5.6 и BusyBox', 'Linux 5.6 and BusyBox'),
    image: 'buildroot',
    memoryMB: 32,
    nic: 'ne2k',
    disks: [],
    hostname: 'linux',
    sshd: false,
    version: 3,
  },
  'lab-node': {
    id: 'lab-node',
    title: bi('Alpine Linux: машина лаборатории', 'Alpine Linux: a lab machine'),
    image: 'alpine',
    memoryMB: 128,
    nic: 'virtio',
    disks: [],
    hostname: 'lab',
    sshd: true,
    version: 1,
  },
  'lab-installer': {
    id: 'lab-installer',
    title: bi('Alpine Linux: установочный носитель и чистый диск', 'Alpine Linux: installer media and a blank disk'),
    image: 'alpine',
    memoryMB: 160,
    nic: 'virtio',
    disks: [{ slot: 'hda', sizeMB: 2048 }],
    hostname: 'localhost',
    sshd: false,
    version: 1,
  },
  'lab-editors': {
    id: 'lab-editors',
    title: bi('Alpine Linux: Vim, Neovim и Emacs', 'Alpine Linux: Vim, Neovim and Emacs'),
    image: 'alpine',
    // Neovim and Emacs need more than the 128 MB of lab-node (design: start at 256, measure 128 and 384).
    memoryMB: 256,
    nic: 'virtio',
    disks: [],
    hostname: 'editors',
    sshd: false,
    version: 1,
  },
  'lab-deep': {
    id: 'lab-deep',
    title: bi('Alpine Linux: машина для контейнеров', 'Alpine Linux: a machine for containers'),
    image: 'alpine',
    // Containers, cgroup limits up to 128 MiB and the OOM homework need room above lab-node's 128 MB.
    memoryMB: 256,
    nic: 'virtio',
    disks: [],
    hostname: 'lab',
    sshd: false,
    version: 1,
  },
  'lab-kube': {
    id: 'lab-kube',
    title: bi('Alpine Linux: узел Kubernetes', 'Alpine Linux: a Kubernetes node'),
    image: 'alpine',
    // containerd and the kubelet take about 70 MB; with etcd and kube-apiserver about 290 MB (module-02 feasibility).
    memoryMB: 768,
    nic: 'virtio',
    disks: [],
    hostname: 'node-1',
    sshd: false,
    version: 1,
  },
  'lab-kube-api': {
    id: 'lab-kube-api',
    title: bi('Alpine Linux: узел Kubernetes с управляющим слоем', 'Alpine Linux: a Kubernetes node with its control plane'),
    image: 'alpine',
    memoryMB: 768,
    nic: 'virtio',
    disks: [],
    hostname: 'node-1',
    sshd: false,
    version: 1,
  },
  'lab-asm': {
    id: 'lab-asm',
    title: bi('Alpine Linux: ассемблер, компилятор и отладчик', 'Alpine Linux: an assembler, a compiler and a debugger'),
    image: 'alpine',
    // gcc and gdb need more room than lab-node's 128 MB.
    memoryMB: 256,
    nic: 'virtio',
    disks: [],
    hostname: 'asm',
    sshd: false,
    version: 1,
  },
};

export function profile(id: ProfileId | undefined): MachineProfile {
  return PROFILES[id ?? 'buildroot'] ?? PROFILES.buildroot;
}
