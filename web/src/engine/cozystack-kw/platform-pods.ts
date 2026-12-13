// The platform's own workloads on the three nodes: the network, storage,
// virtualization and monitoring agents that run on every server
// (DaemonSets), and the controllers and services that run once (Deployments).
// Their pods carry resource requests, so `kubectl describe node` (Allocated
// resources) and the Servers panel show what the platform itself takes before
// any client orders anything: about 11.5, 9.5 and 10.5 GiB of memory on
// srv1, srv2 and srv3, the numbers the order diagram of module 4 uses.
//
// The pods run no containers (nodes.ts reports them Running). The kinds,
// namespaces and names follow the packages of Cozystack 1.8 (packages/system);
// the requests are rounded figures for a three-node installation, not values
// read from the charts. A Deployment prefers its node, so a drain moves it to
// another node as on a real cluster.

interface Workload {
  ns: string;
  name: string;
  image: string;
  cpu: string;
  memory: string;
  /** A Deployment that prefers this node; a DaemonSet when absent. */
  node?: 'srv1' | 'srv2' | 'srv3';
}

/** On every node: 8 GiB of memory requests. */
const DAEMONS: Workload[] = [
  { ns: 'cozy-cilium', name: 'cilium', image: 'quay.io/cilium/cilium:v1.20.2', cpu: '100m', memory: '1Gi' },
  { ns: 'cozy-cilium', name: 'cilium-envoy', image: 'quay.io/cilium/cilium-envoy', cpu: '50m', memory: '384Mi' },
  { ns: 'cozy-kubeovn', name: 'ovs-ovn', image: 'ghcr.io/cozystack/cozystack/kubeovn:v1.15.26', cpu: '200m', memory: '2Gi' },
  { ns: 'cozy-kubeovn', name: 'kube-ovn-cni', image: 'ghcr.io/cozystack/cozystack/kubeovn:v1.15.26', cpu: '100m', memory: '512Mi' },
  { ns: 'cozy-kubeovn', name: 'kube-ovn-pinger', image: 'ghcr.io/cozystack/cozystack/kubeovn:v1.15.26', cpu: '20m', memory: '128Mi' },
  { ns: 'cozy-linstor', name: 'linstor-satellite', image: 'ghcr.io/cozystack/cozystack/piraeus-server:v1.24.2', cpu: '200m', memory: '2Gi' },
  { ns: 'cozy-linstor', name: 'linstor-csi-node', image: 'quay.io/piraeusdatastore/piraeus-csi', cpu: '50m', memory: '512Mi' },
  { ns: 'cozy-kubevirt', name: 'virt-handler', image: 'quay.io/kubevirt/virt-handler:v1.9.0', cpu: '100m', memory: '1Gi' },
  { ns: 'cozy-metallb', name: 'metallb-speaker', image: 'quay.io/metallb/speaker:v0.16.1', cpu: '50m', memory: '256Mi' },
  { ns: 'cozy-monitoring', name: 'fluent-bit', image: 'cr.fluentbit.io/fluent/fluent-bit:3.2.8', cpu: '50m', memory: '256Mi' },
];

/** Once per platform: 3.5, 1.5 and 2.5 GiB on srv1, srv2 and srv3. */
const SERVICES: Workload[] = [
  { ns: 'cozy-system', name: 'cozystack-operator', image: 'ghcr.io/cozystack/cozystack/cozystack-operator:v1.8.0', cpu: '100m', memory: '256Mi', node: 'srv1' },
  { ns: 'cozy-system', name: 'cozystack-api', image: 'ghcr.io/cozystack/cozystack/cozystack-api:v1.8.0', cpu: '200m', memory: '512Mi', node: 'srv1' },
  { ns: 'cozy-fluxcd', name: 'helm-controller', image: 'ghcr.io/fluxcd/helm-controller', cpu: '200m', memory: '512Mi', node: 'srv1' },
  { ns: 'cozy-fluxcd', name: 'source-controller', image: 'ghcr.io/fluxcd/source-controller', cpu: '100m', memory: '256Mi', node: 'srv1' },
  { ns: 'cozy-keycloak', name: 'keycloak', image: 'quay.io/keycloak/keycloak:26.8.2', cpu: '500m', memory: '2Gi', node: 'srv1' },
  { ns: 'cozy-system', name: 'cozystack-controller', image: 'ghcr.io/cozystack/cozystack/cozystack-controller:v1.8.0', cpu: '100m', memory: '256Mi', node: 'srv2' },
  { ns: 'cozy-dashboard', name: 'cozystack-console', image: 'ghcr.io/cozystack/cozystack/console:v1.8.0', cpu: '100m', memory: '256Mi', node: 'srv2' },
  { ns: 'cozy-linstor', name: 'linstor-controller', image: 'ghcr.io/cozystack/cozystack/piraeus-server:v1.24.2', cpu: '200m', memory: '1Gi', node: 'srv2' },
  { ns: 'cozy-kubevirt', name: 'virt-api', image: 'quay.io/kubevirt/virt-api:v1.9.0', cpu: '100m', memory: '512Mi', node: 'srv3' },
  { ns: 'cozy-kubevirt', name: 'virt-controller', image: 'quay.io/kubevirt/virt-controller:v1.9.0', cpu: '100m', memory: '512Mi', node: 'srv3' },
  { ns: 'cozy-kubevirt-cdi', name: 'cdi-deployment', image: 'quay.io/kubevirt/cdi-controller:v1.66.1', cpu: '100m', memory: '256Mi', node: 'srv3' },
  { ns: 'cozy-postgres-operator', name: 'postgres-operator', image: 'ghcr.io/cloudnative-pg/cloudnative-pg:1.30.0', cpu: '100m', memory: '256Mi', node: 'srv3' },
  { ns: 'cozy-cert-manager', name: 'cert-manager', image: 'quay.io/jetstack/cert-manager-controller:v1.20.2', cpu: '50m', memory: '256Mi', node: 'srv3' },
  { ns: 'kube-system', name: 'coredns', image: 'registry.k8s.io/coredns/coredns:v1.13.1', cpu: '100m', memory: '256Mi', node: 'srv3' },
  { ns: 'cozy-victoria-metrics-operator', name: 'victoria-metrics-operator', image: 'victoriametrics/operator:v0.68.4', cpu: '100m', memory: '512Mi', node: 'srv3' },
];

function workload(w: Workload): string {
  const labels = `app.kubernetes.io/name: ${w.name}\n        app.kubernetes.io/part-of: cozystack`;
  const affinity = w.node ? `
      affinity:
        nodeAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
          - weight: 100
            preference:
              matchExpressions:
              - key: kubernetes.io/hostname
                operator: In
                values: [${w.node}]` : '';
  return `apiVersion: apps/v1
kind: ${w.node ? 'Deployment' : 'DaemonSet'}
metadata:
  name: ${w.name}
  namespace: ${w.ns}
  labels:
    app.kubernetes.io/name: ${w.name}
    app.kubernetes.io/part-of: cozystack
spec:${w.node ? '\n  replicas: 1' : ''}
  selector:
    matchLabels:
      app.kubernetes.io/name: ${w.name}
  template:
    metadata:
      labels:
        ${labels}
    spec:${affinity}
      containers:
      - name: ${w.name}
        image: ${w.image}
        resources:
          requests:
            cpu: ${w.cpu}
            memory: ${w.memory}`;
}

/** The namespaces and workloads, as one multi-document manifest for kubectl apply. */
export function platformWorkloads(): string {
  const all = [...DAEMONS, ...SERVICES];
  const namespaces = [...new Set(all.map((w) => w.ns))].filter((n) => n !== 'kube-system' && n !== 'cozy-system');
  return [...namespaces.map((n) => `apiVersion: v1\nkind: Namespace\nmetadata:\n  name: ${n}`), ...all.map(workload)].join('\n---\n');
}

/** How many pods the platform's own workloads make on three nodes. */
export const PLATFORM_PODS = DAEMONS.length * 3 + SERVICES.length;
