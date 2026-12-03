// Sources of module 3: the Kubernetes documentation (English pages, and the
// Russian translation where kubernetes.io has one), the API reference and the
// etcd and Raft documentation.

import type { SourceLink, Sources } from '../../../core/types';

const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes documentation`, url: `https://kubernetes.io/docs/${path}` });
const kru = (title: string, path: string): SourceLink => ({ title: `${title} — документация Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });

export const M = {
  objects: k('Objects In Kubernetes', 'concepts/overview/working-with-objects/'),
  apiConcepts: k('Kubernetes API Concepts', 'reference/using-api/api-concepts/'),
  apiOverview: k('The Kubernetes API', 'concepts/overview/kubernetes-api/'),
  namespaces: k('Namespaces', 'concepts/overview/working-with-objects/namespaces/'),
  labels: k('Labels and Selectors', 'concepts/overview/working-with-objects/labels/'),
  components: k('Kubernetes Components', 'concepts/overview/components/'),
  controlling: k('Controlling Access to the Kubernetes API', 'concepts/security/controlling-access/'),
  apiserver: k('kube-apiserver', 'reference/command-line-tools-reference/kube-apiserver/'),
  kubectlVerbosity: k('kubectl reference: verbosity and debugging', 'reference/kubectl/'),
  controllers: k('Controllers', 'concepts/architecture/controller/'),
  replicaset: k('ReplicaSet', 'concepts/workloads/controllers/replicaset/'),
  deployment: k('Deployments', 'concepts/workloads/controllers/deployment/'),
  owners: k('Owners and Dependents', 'concepts/overview/working-with-objects/owners-dependents/'),
  gc: k('Garbage Collection', 'concepts/architecture/garbage-collection/'),
  scheduler: k('Kubernetes Scheduler', 'concepts/scheduling-eviction/kube-scheduler/'),
  assignPod: k('Assigning Pods to Nodes', 'concepts/scheduling-eviction/assign-pod-node/'),
  leases: k('Leases', 'concepts/architecture/leases/'),
  ssa: k('Server-Side Apply', 'reference/using-api/server-side-apply/'),
  etcd: { title: 'etcd documentation — Data model', url: 'https://etcd.io/docs/v3.6/learning/data_model/' } as SourceLink,
  etcdApi: { title: 'etcd documentation — API guarantees and revisions', url: 'https://etcd.io/docs/v3.6/learning/api/' } as SourceLink,
  etcdFaq: { title: 'etcd documentation — FAQ: why an odd number of members', url: 'https://etcd.io/docs/v3.6/faq/' } as SourceLink,
  raft: { title: 'The Raft Consensus Algorithm', url: 'https://raft.github.io/' } as SourceLink,
  ruObjects: kru('Объекты в Kubernetes', 'concepts/overview/working-with-objects/kubernetes-objects/'),
  ruNamespaces: kru('Пространства имён', 'concepts/overview/working-with-objects/namespaces/'),
  ruLabels: kru('Метки и селекторы', 'concepts/overview/working-with-objects/labels/'),
  ruComponents: kru('Компоненты Kubernetes', 'concepts/overview/components/'),
  ruControllers: kru('Контроллеры', 'concepts/architecture/controller/'),
  ruDeployment: kru('Deployment', 'concepts/workloads/controllers/deployment/'),
};

export const src = (en: SourceLink[], ru: SourceLink[] = en): Sources => ({ en, ru });
