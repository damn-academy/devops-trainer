// Flux's two CRDs used by the lab, as flux install puts them in the cluster:
// source.toolkit.fluxcd.io GitRepository and kustomize.toolkit.fluxcd.io
// Kustomization, version v1, with the schema trimmed to the fields the
// controllers of the tab read (descriptions dropped). The controllers'
// Deployments are created as well, so the student sees Flux in flux-system.

import type { Obj } from '../../cozystack-kw/client';

export const FLUX_VERSION = 'v2.7.5';
export const SOURCE = 'source.toolkit.fluxcd.io/v1';
export const KUSTOMIZE = 'kustomize.toolkit.fluxcd.io/v1';
export const FLUX_NS = 'flux-system';

const str = { type: 'string' };
const bool = { type: 'boolean' };
const duration = { type: 'string', pattern: '^([0-9]+(\\.[0-9]+)?(ms|s|m|h))+$' };
const status = { type: 'object', 'x-kubernetes-preserve-unknown-fields': true };
const anyList = { type: 'array', items: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } };
const ready = [
  { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' },
  { name: 'Ready', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].status' },
  { name: 'Status', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].message' },
];

const labels = { 'app.kubernetes.io/component': '', 'app.kubernetes.io/instance': FLUX_NS, 'app.kubernetes.io/part-of': 'flux', 'app.kubernetes.io/version': FLUX_VERSION };

function crd(group: string, kind: string, plural: string, shortNames: string[], component: string, spec: Obj, required: string[], columns: Obj[]): Obj {
  return {
    apiVersion: 'apiextensions.k8s.io/v1',
    kind: 'CustomResourceDefinition',
    metadata: { name: `${plural}.${group}`, labels: { ...labels, 'app.kubernetes.io/component': component }, annotations: { 'controller-gen.kubebuilder.io/version': 'v0.19.0' } },
    spec: {
      group,
      names: { kind, listKind: `${kind}List`, plural, singular: kind.toLowerCase(), shortNames },
      scope: 'Namespaced',
      versions: [{
        name: 'v1', served: true, storage: true,
        subresources: { status: {} },
        additionalPrinterColumns: columns,
        schema: { openAPIV3Schema: { type: 'object', properties: { apiVersion: str, kind: str, metadata: { type: 'object' }, spec: { type: 'object', properties: spec, required }, status } } },
      }],
    },
  };
}

export const CRDS: Obj[] = [
  crd('source.toolkit.fluxcd.io', 'GitRepository', 'gitrepositories', ['gitrepo'], 'source-controller', {
    url: { type: 'string', pattern: '^(http|https|ssh)://.*$' },
    interval: duration,
    timeout: { ...duration, default: '60s' },
    ref: { type: 'object', properties: { branch: str, tag: str, semver: str, name: str, commit: str } },
    secretRef: { type: 'object', properties: { name: str }, required: ['name'] },
    suspend: bool,
    ignore: str,
  }, ['interval', 'url'], [{ name: 'URL', type: 'string', jsonPath: '.spec.url' }, ...ready]),
  crd('kustomize.toolkit.fluxcd.io', 'Kustomization', 'kustomizations', ['ks'], 'kustomize-controller', {
    sourceRef: { type: 'object', properties: { apiVersion: str, kind: { type: 'string', enum: ['OCIRepository', 'GitRepository', 'Bucket', 'ExternalArtifact'] }, name: str, namespace: str }, required: ['kind', 'name'] },
    path: str,
    interval: duration,
    retryInterval: duration,
    timeout: duration,
    prune: bool,
    wait: bool,
    force: { type: 'boolean', default: false },
    suspend: bool,
    targetNamespace: { type: 'string', maxLength: 63, minLength: 1 },
    dependsOn: anyList,
    patches: anyList,
    images: anyList,
    healthChecks: anyList,
    postBuild: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true },
  }, ['interval', 'prune', 'sourceRef'], ready),
];

export const CONTROLLERS: { name: string; image: string }[] = [
  { name: 'helm-controller', image: 'ghcr.io/fluxcd/helm-controller:v1.4.5' },
  { name: 'kustomize-controller', image: 'ghcr.io/fluxcd/kustomize-controller:v1.7.3' },
  { name: 'notification-controller', image: 'ghcr.io/fluxcd/notification-controller:v1.7.5' },
  { name: 'source-controller', image: 'ghcr.io/fluxcd/source-controller:v1.7.4' },
];

export function controllerDeployment(c: { name: string; image: string }): Obj {
  return {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: { name: c.name, namespace: FLUX_NS, labels: { ...labels, 'app.kubernetes.io/component': c.name, 'control-plane': 'controller' } },
    spec: {
      replicas: 1,
      selector: { matchLabels: { app: c.name } },
      template: {
        metadata: { labels: { app: c.name }, annotations: { 'prometheus.io/port': '8080', 'prometheus.io/scrape': 'true' } },
        spec: {
          serviceAccountName: c.name,
          terminationGracePeriodSeconds: 10,
          containers: [{
            name: 'manager',
            image: c.image,
            args: ['--events-addr=http://notification-controller.flux-system.svc.cluster.local./', '--watch-all-namespaces=true', '--log-level=info', '--log-encoding=json', '--enable-leader-election'],
            ports: [{ containerPort: 8080, name: 'http-prom', protocol: 'TCP' }, { containerPort: 9440, name: 'healthz', protocol: 'TCP' }],
            resources: { limits: { cpu: '1000m', memory: '1Gi' }, requests: { cpu: '100m', memory: '64Mi' } },
          }],
        },
      },
    },
  };
}
