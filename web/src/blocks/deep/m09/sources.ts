// Sources of module 9: the Kubernetes documentation (kubeadm, the kubelet,
// certificates, the version skew policy, etcd operations), the etcd
// documentation, Cluster API and kuberoot. The facts of the lessons were
// checked on a kubeadm cluster upgraded from v1.36.7 to v1.37.3 with etcd
// 3.6 (~/projects/damn-academy/deep/module-09/real/).

import type { SourceLink, Sources } from '../../../core/types';

const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes documentation`, url: `https://kubernetes.io/docs/${path}` });
const kru = (title: string, path: string): SourceLink => ({ title: `${title} — документация Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const M = {
  nodes: k('Nodes', 'concepts/architecture/nodes/'),
  heartbeats: k('Node heartbeats', 'concepts/architecture/leases/#node-heartbeats'),
  kubelet: k('kubelet', 'reference/command-line-tools-reference/kubelet/'),
  kubeletConfig: k('Set Kubelet Parameters Via A Configuration File', 'tasks/administer-cluster/kubelet-config-file/'),
  taintEviction: k('Taint based Evictions', 'concepts/scheduling-eviction/taint-and-toleration/#taint-based-evictions'),
  kubeadm: k('Creating a cluster with kubeadm', 'setup/production-environment/tools/kubeadm/create-cluster-kubeadm/'),
  kubeadmJoin: k('kubeadm join', 'reference/setup-tools/kubeadm/kubeadm-join/'),
  kubeadmToken: k('kubeadm token', 'reference/setup-tools/kubeadm/kubeadm-token/'),
  bootstrapTokens: k('Authenticating with Bootstrap Tokens', 'reference/access-authn-authz/bootstrap-tokens/'),
  tlsBootstrap: k('TLS bootstrapping', 'reference/access-authn-authz/kubelet-tls-bootstrapping/'),
  certRotation: k('Configure Certificate Rotation for the Kubelet', 'tasks/tls/certificate-rotation/'),
  kubeadmCerts: k('Certificate Management with kubeadm', 'tasks/administer-cluster/kubeadm/kubeadm-certs/'),
  pki: k('PKI certificates and requirements', 'setup/best-practices/certificates/'),
  skew: ext('Version Skew Policy — Kubernetes', 'https://kubernetes.io/releases/version-skew-policy/'),
  kubeadmUpgrade: k('Upgrading kubeadm clusters', 'tasks/administer-cluster/kubeadm/kubeadm-upgrade/'),
  drain: k('Safely Drain a Node', 'tasks/administer-cluster/safely-drain-node/'),
  etcdOps: k('Operating etcd clusters for Kubernetes', 'tasks/administer-cluster/configure-upgrade-etcd/'),
  etcdRecovery: ext('etcd — Disaster recovery', 'https://etcd.io/docs/v3.6/op-guide/recovery/'),
  etcdutl: ext('etcdutl — etcd documentation', 'https://github.com/etcd-io/etcd/blob/main/etcdutl/README.md'),
  staticPods: k('Create static Pods', 'tasks/configure-pod-container/static-pod/'),
  clusterApi: ext('The Cluster API Book — Introduction', 'https://cluster-api.sigs.k8s.io/introduction'),
  capiConcepts: ext('The Cluster API Book — Concepts', 'https://cluster-api.sigs.k8s.io/user/concepts'),
  kuberoot: ext('kuberoot — a Kubernetes distribution with its own kernel and installer', 'https://github.com/kuberoot-dev'),
  talos: ext('Talos Linux — What is Talos', 'https://docs.siderolabs.com/talos/v1.14/overview/what-is-talos'),
  ruNodes: kru('Узлы', 'concepts/architecture/nodes/'),
};

export const src = (links: SourceLink[]): Sources => {
  const ru = links.filter((l) => l.url.includes('/ru/'));
  const en = links.filter((l) => !l.url.includes('/ru/'));
  return { en, ru: [...ru, ...en] };
};
