// Primary sources of module 2: the Kubernetes documentation on pods, the
// kubelet and the CRI, in English and, where it exists, in Russian.

import type { SourceLink } from '../../../core/types';
import { S } from '../sources';

const k8s = (path: string, title: string): SourceLink => ({ title: `${title} — Kubernetes`, url: `https://kubernetes.io/docs/${path}` });
const ru = (path: string, title: string): SourceLink => ({ title: `${title} — документация Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });

export const M = {
  ...S,
  staticPod: k8s('tasks/configure-pod-container/static-pod/', 'Create static Pods'),
  crictl: k8s('tasks/debug/debug-cluster/crictl/', 'Debugging Kubernetes nodes with crictl'),
  logging: k8s('concepts/cluster-administration/logging/', 'Logging Architecture'),
  lifecycle: k8s('concepts/workloads/pods/pod-lifecycle/', 'Pod Lifecycle'),
  probes: k8s('tasks/configure-pod-container/configure-liveness-readiness-startup-probes/', 'Configure Liveness, Readiness and Startup Probes'),
  events: k8s('reference/kubernetes-api/core/event-v1/', 'Event'),
  configMap: k8s('concepts/configuration/configmap/', 'ConfigMaps'),
  secret: k8s('concepts/configuration/secret/', 'Secrets'),
  volumes: k8s('concepts/storage/volumes/', 'Volumes'),
  init: k8s('concepts/workloads/pods/init-containers/', 'Init Containers'),
  sidecar: k8s('concepts/workloads/pods/sidecar-containers/', 'Sidecar Containers'),
  hooks: k8s('concepts/containers/container-lifecycle-hooks/', 'Container Lifecycle Hooks'),
  ephemeral: k8s('concepts/workloads/pods/ephemeral-containers/', 'Ephemeral Containers'),
  debugPod: k8s('tasks/debug/debug-application/debug-running-pod/', 'Debug Running Pods'),
  // The Russian site has no translation of these pages: the Russian lists show the English ones.
  ruLifecycle: k8s('concepts/workloads/pods/pod-lifecycle/', 'Pod Lifecycle'),
  ruProbes: ru('tasks/configure-pod-container/configure-liveness-readiness-startup-probes/', 'Настройка liveness-, readiness- и startup-проверок'),
  ruConfigMap: k8s('concepts/configuration/configmap/', 'ConfigMaps'),
  ruSecret: k8s('concepts/configuration/secret/', 'Secrets'),
  ruInit: k8s('concepts/workloads/pods/init-containers/', 'Init Containers'),
  ruStaticPod: k8s('tasks/configure-pod-container/static-pod/', 'Create static Pods'),
} satisfies Record<string, SourceLink>;

export { src } from '../sources';
