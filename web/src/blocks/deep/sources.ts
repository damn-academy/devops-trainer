// Primary sources of the Kubernetes Deep Dive course: the Linux manual pages,
// the kernel documentation, the OCI runtime specification, the Kubernetes
// documentation and the runc repository. Russian sources are given where a
// Russian version exists (the Russian Kubernetes documentation, ArchWiki,
// Wikipedia); otherwise the Russian side cites the same primary sources.

import type { SourceLink, Sources } from '../../core/types';

const man7 = (name: string, sec: number | string): SourceLink => ({ title: `${name}(${sec}) — Linux manual page`, url: `https://man7.org/linux/man-pages/man${String(sec)[0]}/${name}.${sec}.html` });

export const S = {
  namespaces: man7('namespaces', 7),
  pidNs: man7('pid_namespaces', 7),
  mountNs: man7('mount_namespaces', 7),
  userNs: man7('user_namespaces', 7),
  utsNs: man7('uts_namespaces', 7),
  netNs: man7('network_namespaces', 7),
  cgroupsMan: man7('cgroups', 7),
  capabilities: man7('capabilities', 7),
  seccomp: man7('seccomp', 2),
  unshare: man7('unshare', 1),
  nsenter: man7('nsenter', 1),
  lsns: man7('lsns', 8),
  pivotRoot: man7('pivot_root', 2),
  chroot: man7('chroot', 2),
  signal: man7('signal', 7),
  wait: man7('wait', 2),
  veth: man7('veth', 4),
  ipNetns: man7('ip-netns', 8),
  tcNetem: man7('tc-netem', 8),
  conntrack: { title: 'conntrack-tools user manual — netfilter.org', url: 'https://conntrack-tools.netfilter.org/manual.html' },
  cgroupV2: { title: 'Control Group v2 — The Linux Kernel documentation', url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html' },
  overlayfs: { title: 'Overlay Filesystem — The Linux Kernel documentation', url: 'https://docs.kernel.org/filesystems/overlayfs.html' },
  psi: { title: 'PSI — Pressure Stall Information — The Linux Kernel documentation', url: 'https://docs.kernel.org/accounting/psi.html' },
  sharedSubtree: { title: 'Shared Subtrees — The Linux Kernel documentation', url: 'https://docs.kernel.org/filesystems/sharedsubtree.html' },
  ociRuntime: { title: 'OCI Runtime Specification', url: 'https://github.com/opencontainers/runtime-spec/blob/main/spec.md' },
  ociConfig: { title: 'OCI Runtime Specification — Configuration (config.json)', url: 'https://github.com/opencontainers/runtime-spec/blob/main/config.md' },
  ociBundle: { title: 'OCI Runtime Specification — Filesystem Bundle', url: 'https://github.com/opencontainers/runtime-spec/blob/main/bundle.md' },
  runc: { title: 'runc — CLI tool for spawning and running containers (GitHub)', url: 'https://github.com/opencontainers/runc' },
  containerd: { title: 'containerd — Getting started', url: 'https://github.com/containerd/containerd/blob/main/docs/getting-started.md' },
  tini: { title: 'tini — A tiny but valid init for containers (GitHub)', url: 'https://github.com/krallin/tini' },
  k8sPods: { title: 'Pods — Kubernetes documentation', url: 'https://kubernetes.io/docs/concepts/workloads/pods/' },
  k8sResources: { title: 'Resource Management for Pods and Containers — Kubernetes', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' },
  k8sQos: { title: 'Pod Quality of Service Classes — Kubernetes', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/' },
  k8sCri: { title: 'Container Runtime Interface (CRI) — Kubernetes', url: 'https://kubernetes.io/docs/concepts/architecture/cri/' },
  k8sTermination: { title: 'Pod Lifecycle — Termination of Pods — Kubernetes', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination' },
  k8sUserNs: { title: 'User Namespaces — Kubernetes', url: 'https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/' },
  k8sSecurityContext: { title: 'Configure a Security Context for a Pod or Container — Kubernetes', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/security-context/' },
  k8sSeccomp: { title: 'Restrict a Container’s Syscalls with seccomp — Kubernetes', url: 'https://kubernetes.io/docs/tutorials/security/seccomp/' },
  k8sRuntimeClass: { title: 'Runtime Class — Kubernetes', url: 'https://kubernetes.io/docs/concepts/containers/runtime-class/' },
  k8sNetworkPlugins: { title: 'Network Plugins — Kubernetes', url: 'https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/' },
  cniBridge: { title: 'bridge plugin — CNI', url: 'https://www.cni.dev/plugins/current/main/bridge/' },
  dockerRunInit: { title: 'docker container run — Docker Docs', url: 'https://docs.docker.com/reference/cli/docker/container/run/' },
  dirtyPipe: { title: 'The Dirty Pipe Vulnerability (CVE-2022-0847)', url: 'https://dirtypipe.cm4all.com/' },
  gvisor: { title: 'gVisor — What is gVisor?', url: 'https://gvisor.dev/docs/' },
  kata: { title: 'Kata Containers — About', url: 'https://katacontainers.io/learn/' },
  // Russian
  ruK8sPods: { title: 'Поды — документация Kubernetes', url: 'https://kubernetes.io/ru/docs/concepts/workloads/pods/' },
  ruK8sContainers: { title: 'Контейнеры — документация Kubernetes', url: 'https://kubernetes.io/ru/docs/concepts/containers/' },
  ruDockerWiki: { title: 'Docker — Википедия', url: 'https://ru.wikipedia.org/wiki/Docker' },
  ruChrootWiki: { title: 'chroot — Википедия', url: 'https://ru.wikipedia.org/wiki/Chroot' },
  ruCgroupsWiki: { title: 'cgroups — Википедия', url: 'https://ru.wikipedia.org/wiki/Cgroups' },
  ruCapsArch: { title: 'Capabilities (Русский) — ArchWiki', url: 'https://wiki.archlinux.org/title/Capabilities_(%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9)' },
  ruNamespacesWiki: { title: 'Пространство имён (Linux) — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9F%D1%80%D0%BE%D1%81%D1%82%D1%80%D0%B0%D0%BD%D1%81%D1%82%D0%B2%D0%BE_%D0%B8%D0%BC%D1%91%D0%BD_(Linux)' },
  ruNatWiki: { title: 'NAT — Википедия', url: 'https://ru.wikipedia.org/wiki/NAT' },
} satisfies Record<string, SourceLink>;

export const src = (en: SourceLink[], ru: SourceLink[]): Sources => ({ en, ru: ru.length ? ru : en });
