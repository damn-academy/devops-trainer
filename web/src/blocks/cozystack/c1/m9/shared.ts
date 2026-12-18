// Helpers of module 9 «Свой кластер Kubernetes»: the section builders and
// sources of modules 10–12 (../m10/shared), plus the sources only this module
// cites, and the objects of cluster front as the 1.8.0 charts name them.

import { S as S10 } from '../m10/shared';
import type { SourceLink } from '../../../../core/types';

export { after, figure, finalTitle, howto, lab, lesson, look, mcq, moduleQuiz, more, options, quiz, src, summary, text } from '../m10/shared';

const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  ...S10,
  kubernetesReadme: gh('The kubernetes chart: README and NOTES.txt', 'packages/apps/kubernetes'),
  kubernetesCluster: gh('The kubernetes chart: cluster.yaml (KamajiControlPlane, WorkloadMonitor) and etcd.yaml', 'packages/apps/kubernetes/templates'),
  kubernetesAddons: gh('The kubernetes chart: addon HelmReleases', 'packages/apps/kubernetes/templates/helmreleases'),
  autoscaler: gh('The kubernetes chart: cluster-autoscaler', 'packages/apps/kubernetes/templates/cluster-autoscaler/deployment.yaml'),
  nodesReadme: gh('The kubernetes-nodes chart: README', 'packages/apps/kubernetes-nodes/README.md'),
  nodesTemplates: gh('The kubernetes-nodes chart: nodegroup.yaml and _helpers.tpl', 'packages/apps/kubernetes-nodes/templates'),
  presets: gh('Resource presets of cozy-lib', 'packages/library/cozy-lib/templates/_resourcepresets.tpl'),
  instancetypes: gh('KubeVirt instance types of the platform', 'packages/system/kubevirt-instancetypes/templates/instancetypes.yaml'),
  kamaji: ext('Kamaji documentation', 'https://kamaji.clastix.io/'),
  capiMhc: ext('Cluster API: MachineHealthCheck', 'https://cluster-api.sigs.k8s.io/tasks/automated-machine-management/healthchecking'),
  capiAutoscaler: ext('Cluster API: autoscaling with cluster-autoscaler', 'https://cluster-api.sigs.k8s.io/tasks/automated-machine-management/autoscaling'),
  kubeconfig: ext('Organizing cluster access using kubeconfig files — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/'),
  kubectlLogs: ext('kubectl logs — Kubernetes documentation', 'https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/'),
  scale: ext('Deployments: scaling a Deployment — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#scaling-a-deployment'),
};
