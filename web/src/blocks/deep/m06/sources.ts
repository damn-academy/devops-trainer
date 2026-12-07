// Primary sources of module 6 «Хранение данных и резервные копии»: the
// Kubernetes documentation (English and, where it exists, Russian), the CSI
// specification, the CSI sidecars and drivers, external-snapshotter and Velero.

import type { SourceLink, Sources } from '../../../core/types';

const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes`, url: `https://kubernetes.io/docs/${path}` });
const ru = (title: string, path: string): SourceLink => ({ title: `${title} — документация Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });

export const V = {
  volumes: k('Volumes', 'concepts/storage/volumes/'),
  ruVolumes: ru('Тома', 'concepts/storage/volumes/'),
  ephemeral: k('Ephemeral Volumes', 'concepts/storage/ephemeral-volumes/'),
  pv: k('Persistent Volumes', 'concepts/storage/persistent-volumes/'),
  ruPv: ru('Постоянные тома', 'concepts/storage/persistent-volumes/'),
  storageClasses: k('Storage Classes', 'concepts/storage/storage-classes/'),
  dynamic: k('Dynamic Volume Provisioning', 'concepts/storage/dynamic-provisioning/'),
  statefulset: k('StatefulSets', 'concepts/workloads/controllers/statefulset/'),
  snapshots: k('Volume Snapshots', 'concepts/storage/volume-snapshots/'),
  snapshotClasses: k('Volume Snapshot Classes', 'concepts/storage/volume-snapshot-classes/'),
  groupSnapshots: k('Volume Group Snapshots', 'concepts/storage/volume-group-snapshots/'),
  groupSnapshotGa: { title: 'Kubernetes v1.36: Moving Volume Group Snapshots to GA — Kubernetes blog', url: 'https://kubernetes.io/blog/2026/05/08/kubernetes-v1-36-volume-group-snapshot-ga/' },
  topology: k('Storage Classes: volume binding mode', 'concepts/storage/storage-classes/#volume-binding-mode'),
  csiVolumes: k('Volumes: csi', 'concepts/storage/volumes/#csi'),
  csiSpec: { title: 'Container Storage Interface (CSI) Specification', url: 'https://github.com/container-storage-interface/spec/blob/master/spec.md' },
  csiDocs: { title: 'Kubernetes CSI Developer Documentation', url: 'https://kubernetes-csi.github.io/docs/' },
  csiSidecars: { title: 'Kubernetes CSI Sidecar Containers', url: 'https://kubernetes-csi.github.io/docs/sidecar-containers.html' },
  hostpath: { title: 'CSI Hostpath Driver (kubernetes-csi/csi-driver-host-path)', url: 'https://github.com/kubernetes-csi/csi-driver-host-path' },
  snapshotter: { title: 'external-snapshotter (kubernetes-csi)', url: 'https://github.com/kubernetes-csi/external-snapshotter' },
  propagation: k('Volumes: mount propagation', 'concepts/storage/volumes/#mount-propagation'),
  velero: { title: 'Velero Documentation', url: 'https://velero.io/docs/main/' },
  veleroFsb: { title: 'Velero: File System Backup', url: 'https://velero.io/docs/main/file-system-backup/' },
  veleroCsi: { title: 'Velero: CSI Snapshot Data Movement', url: 'https://velero.io/docs/main/csi-snapshot-data-movement/' },
  veleroRestore: { title: 'Velero: Restore Reference', url: 'https://velero.io/docs/main/restore-reference/' },
  etcdBackup: k('Operating etcd clusters for Kubernetes: backing up an etcd cluster', 'tasks/administer-cluster/configure-upgrade-etcd/#backing-up-an-etcd-cluster'),
  losetup: { title: 'losetup(8) — Linux manual page', url: 'https://man7.org/linux/man-pages/man8/losetup.8.html' },
  mount: { title: 'mount(8) — Linux manual page', url: 'https://man7.org/linux/man-pages/man8/mount.8.html' },
  sharedSubtree: { title: 'Shared Subtrees — The Linux Kernel documentation', url: 'https://docs.kernel.org/filesystems/sharedsubtree.html' },
};

/** Sources of a lesson: the same English pages on both sides, the Russian page first where it exists. */
export const srcs = (en: SourceLink[], ruFirst: SourceLink[] = []): Sources => ({ en, ru: [...ruFirst, ...en] });
