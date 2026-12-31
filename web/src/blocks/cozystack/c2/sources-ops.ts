// Sources of modules 9–11 of course C2 (customers' clusters, customers'
// machines, tickets): the v1.8.0 charts the lessons quote and the KubeVirt
// v1.9.0 code that Cozystack 1.8.0 pins
// (packages/system/kubevirt-operator/Makefile: RELEASE = v1.9.0). Kept apart
// from shared.ts so that the modules written in parallel do not edit one list.

import type { SourceLink } from '../../../core/types';

const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const kv = (title: string, path: string): SourceLink => ({ title: `${title} — KubeVirt v1.9.0 source`, url: `https://github.com/kubevirt/kubevirt/blob/v1.9.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const OPS = {
  // Module 9: customers' Kubernetes clusters.
  k8sValues: gh('The Kubernetes application: version, addons, controlPlane and etcd', 'packages/apps/kubernetes/values.yaml'),
  k8sVersions: gh('The Kubernetes application: the minor-to-patch version map', 'packages/apps/kubernetes/files/versions.yaml'),
  k8sCluster: gh('The Kubernetes application: KamajiControlPlane and the cluster', 'packages/apps/kubernetes/templates/cluster.yaml'),
  nodesValues: gh('The KubernetesNodes application: size, roles, gpus, maxUnavailable and version', 'packages/apps/kubernetes-nodes/values.yaml'),
  nodesHelpers: gh('The KubernetesNodes application: the pool-ahead-of-parent check', 'packages/apps/kubernetes-nodes/templates/_helpers.tpl'),
  nodesGroup: gh('The KubernetesNodes application: the MachineDeployment and its rollout', 'packages/apps/kubernetes-nodes/templates/nodegroup.yaml'),
  iaasBundle: gh('The platform package: the iaas bundle (gpu-operator, HAMi)', 'packages/core/platform/templates/bundles/iaas.yaml'),
  versionSkew: ext('Version Skew Policy — Kubernetes documentation', 'https://kubernetes.io/releases/version-skew-policy/'),
  capiRollout: ext('The MachineDeployment controller: replacing machines through new MachineSets — Cluster API book', 'https://cluster-api.sigs.k8s.io/developer/core/controllers/machine-deployment'),
  hami: ext('HAMi: heterogeneous AI computing virtualization middleware (CNCF Sandbox)', 'https://project-hami.io/docs/'),
  k8sDocs: ext('Managed Kubernetes — Cozystack documentation v1.8', 'https://cozystack.io/docs/v1.8/kubernetes/'),
  // Module 10: customers' virtual machines.
  kubevirtCr: gh('The KubeVirt CR: evictionStrategy LiveMigrateIfPossible', 'packages/system/kubevirt/templates/kubevirt-cr.yaml'),
  kubevirtPin: gh('kubevirt-operator: the pinned KubeVirt release', 'packages/system/kubevirt-operator/Makefile'),
  vmInstanceValues: gh('The VMInstance application: runStrategy, instanceType and instanceProfile', 'packages/apps/vm-instance/values.yaml'),
  vmInstanceTpl: gh('The VMInstance application: the VirtualMachine and its preference', 'packages/apps/vm-instance/templates/vm.yaml'),
  preferences: gh('KubeVirt preferences of the platform', 'packages/system/kubevirt-instancetypes/templates/preferences.yaml'),
  evictionAdmitter: kv('The pod eviction admitter (virt-launcher-eviction-interceptor)', 'pkg/virt-api/webhooks/validating-webhook/admitters/pod-eviction-admitter.go'),
  migratableCondition: kv('virt-handler: the LiveMigratable condition', 'pkg/virt-handler/vm.go'),
  kubevirtMigration: ext('Live migration — KubeVirt user guide (describes the latest KubeVirt; the course is checked on v1.9.0)', 'https://kubevirt.io/user-guide/compute/live_migration/'),
  kubevirtEviction: ext('Node maintenance and eviction strategies — KubeVirt user guide (describes the latest KubeVirt; the course is checked on v1.9.0)', 'https://kubevirt.io/user-guide/cluster_admin/node_maintenance/'),
  upgradeDocs: ext('Upgrading to v1.7: drains stopped by PodDisruptionBudgets, LiveMigrateIfPossible — Cozystack documentation v1.8', 'https://cozystack.io/docs/v1.8/operations/cluster/upgrade-to-v1.7/'),
  storageClasses: ext('The storage classes local and replicated — Cozystack documentation v1.8', 'https://cozystack.io/docs/v1.8/install/cozystack/platform/'),
  drain: ext('Safely drain a node — Kubernetes documentation', 'https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/'),
  commonInstancetypes: ext('KubeVirt common-instancetypes', 'https://github.com/kubevirt/common-instancetypes'),
  // Module 11: tickets.
  kubeovnAlerts: gh('monitoring-agents: the OVN alert rules', 'packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml'),
  fluxAlerts: gh('monitoring-agents: HelmRelease alert rules', 'packages/system/monitoring-agents/alerts/flux.yaml'),
  debugApp: ext('Debug running pods — Kubernetes documentation', 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/'),
  googleSre: ext('Effective troubleshooting — Site Reliability Engineering (Google)', 'https://sre.google/sre-book/effective-troubleshooting/'),
  postmortem: ext('Postmortem culture: learning from failure — Site Reliability Engineering (Google)', 'https://sre.google/sre-book/postmortem-culture/'),
};
