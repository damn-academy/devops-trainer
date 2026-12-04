// Sources of module 8: the Kubernetes documentation (task pages and the API
// reference), the Kubebuilder book and controller-runtime, the Operator
// Framework and Helm documentation. The facts of the lessons were checked
// against kube-apiserver and kube-controller-manager 1.37.2
// (~/projects/damn-academy/deep/module-08/real/).

import type { SourceLink, Sources } from '../../../core/types';

const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes documentation`, url: `https://kubernetes.io/docs/${path}` });
const kru = (title: string, path: string): SourceLink => ({ title: `${title} — документация Kubernetes`, url: `https://kubernetes.io/ru/docs/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const M = {
  crdConcept: k('Custom Resources', 'concepts/extend-kubernetes/api-extension/custom-resources/'),
  crdTask: k('Extend the Kubernetes API with CustomResourceDefinitions', 'tasks/extend-kubernetes/custom-resources/custom-resource-definitions/'),
  crdVersions: k('Versions in CustomResourceDefinitions', 'tasks/extend-kubernetes/custom-resources/custom-resource-definition-versioning/'),
  cel: k('Common Expression Language in Kubernetes', 'reference/using-api/cel/'),
  aggregation: k('Kubernetes API Aggregation Layer', 'concepts/extend-kubernetes/api-extension/apiserver-aggregation/'),
  operator: k('Operator pattern', 'concepts/extend-kubernetes/operator/'),
  controllers: k('Controllers', 'concepts/architecture/controller/'),
  finalizers: k('Finalizers', 'concepts/overview/working-with-objects/finalizers/'),
  owners: k('Owners and Dependents', 'concepts/overview/working-with-objects/owners-dependents/'),
  nsDelete: k('Namespaces Walkthrough', 'tasks/administer-cluster/namespaces/'),
  storageMigration: k('Migrate Kubernetes Objects Using Storage Version Migration', 'tasks/manage-kubernetes-objects/storage-version-migration/'),
  apiConventions: ext('Kubernetes API conventions — Typical status properties', 'https://github.com/kubernetes/community/blob/main/contributors/devel/sig-architecture/api-conventions.md#typical-status-properties'),
  kubebuilder: ext('The Kubebuilder Book', 'https://book.kubebuilder.io/'),
  controllerRuntime: ext('controller-runtime — package documentation', 'https://pkg.go.dev/sigs.k8s.io/controller-runtime'),
  workqueue: ext('client-go — package workqueue', 'https://pkg.go.dev/k8s.io/client-go/util/workqueue'),
  capability: ext('Operator Framework — Operator Capability Levels', 'https://sdk.operatorframework.io/docs/overview/operator-capabilities/'),
  helm: ext('Helm documentation — Using Helm', 'https://helm.sh/docs/intro/using_helm/'),
  helmCharts: ext('Helm documentation — Charts', 'https://helm.sh/docs/topics/charts/'),
  helmCrds: ext('Helm documentation — Custom Resource Definitions', 'https://helm.sh/docs/chart_best_practices/custom_resource_definitions/'),
  ruCrd: kru('Пользовательские ресурсы', 'concepts/extend-kubernetes/api-extension/custom-resources/'),
  ruOperator: kru('Паттерн «Оператор»', 'concepts/extend-kubernetes/operator/'),
  ruControllers: kru('Контроллеры', 'concepts/architecture/controller/'),
};

export const src = (links: SourceLink[]): Sources => {
  const ru = links.filter((l) => l.url.includes('/ru/'));
  const en = links.filter((l) => !l.url.includes('/ru/'));
  return { en, ru: [...ru, ...en] };
};
