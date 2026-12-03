// Primary sources of module 4: the Kubernetes documentation, English and,
// where it exists, Russian.

import type { SourceLink, Sources } from '../../../core/types';

const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes`, url: `https://kubernetes.io/docs/${path}` });
const ru = (title: string, path: string): SourceLink => ({ title: `${title} — документация Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });

export const M = {
  deployment: k('Deployments', 'concepts/workloads/controllers/deployment/'),
  ruDeployment: ru('Deployment', 'concepts/workloads/controllers/deployment/'),
  statefulset: k('StatefulSets', 'concepts/workloads/controllers/statefulset/'),
  daemonset: k('DaemonSet', 'concepts/workloads/controllers/daemonset/'),
  job: k('Jobs', 'concepts/workloads/controllers/job/'),
  cronjob: k('CronJob', 'concepts/workloads/controllers/cron-jobs/'),
  scheduler: k('Kubernetes Scheduler', 'concepts/scheduling-eviction/kube-scheduler/'),
  ruScheduler: ru('Планировщик Kubernetes', 'concepts/scheduling-eviction/kube-scheduler/'),
  framework: k('Scheduling Framework', 'concepts/scheduling-eviction/scheduling-framework/'),
  assign: k('Assigning Pods to Nodes', 'concepts/scheduling-eviction/assign-pod-node/'),
  taints: k('Taints and Tolerations', 'concepts/scheduling-eviction/taint-and-toleration/'),
  spread: k('Pod Topology Spread Constraints', 'concepts/scheduling-eviction/topology-spread-constraints/'),
  priority: k('Pod Priority and Preemption', 'concepts/scheduling-eviction/pod-priority-preemption/'),
  disruptions: k('Disruptions', 'concepts/workloads/pods/disruptions/'),
  pdbTask: k('Specifying a Disruption Budget for your Application', 'tasks/run-application/configure-pdb/'),
  drain: k('Safely Drain a Node', 'tasks/administer-cluster/safely-drain-node/'),
  eviction: k('API-initiated Eviction', 'concepts/scheduling-eviction/api-eviction/'),
  pressure: k('Node-pressure Eviction', 'concepts/scheduling-eviction/node-pressure-eviction/'),
};

/** Sources of a lesson: the same English pages on both sides, the Russian page first where it exists. */
export const srcs = (en: SourceLink[], ruFirst: SourceLink[] = []): Sources => ({ en, ru: [...ruFirst, ...en] });
