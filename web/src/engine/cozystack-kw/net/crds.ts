// Reduced structural schemas for the simulated resources. Field names and printer
// columns: Cozystack v1.8.0 packages/system/metallb/charts/metallb/charts/crds,
// cert-manager v1.20.2 deploy/crds/cert-manager.io_{certificates,issuers,clusterissuers}.yaml.
// The Issuers are here because charts of v1.8.0 create them: Redis with tls.enabled
// renders a self-signed Issuer and a CA Issuer (packages/apps/redis/templates/certmanager.yaml).
import type { Obj } from '../client';

function crd(group: string, version: string, plural: string, kind: string, columns: Obj[]): Obj {
  return {
    apiVersion: 'apiextensions.k8s.io/v1', kind: 'CustomResourceDefinition',
    metadata: { name: `${plural}.${group}` },
    spec: { group, scope: 'Namespaced', names: { plural, singular: plural.slice(0, -1), kind }, versions: [{
      name: version, served: true, storage: true, subresources: { status: {} }, additionalPrinterColumns: columns,
      schema: { openAPIV3Schema: { type: 'object', properties: {
        spec: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true },
        status: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true },
      } } },
    }] },
  };
}
const ISSUER_COLUMNS: Obj[] = [
  { name: 'Ready', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].status' },
  { name: 'Status', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].message', priority: 1 },
  { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' },
];
export const NETWORK_CRDS = [
  crd('metallb.io', 'v1beta1', 'ipaddresspools', 'IPAddressPool', [
    { name: 'Auto Assign', type: 'boolean', jsonPath: '.spec.autoAssign' },
    { name: 'Avoid Buggy IPs', type: 'boolean', jsonPath: '.spec.avoidBuggyIPs' },
    { name: 'Addresses', type: 'string', jsonPath: '.spec.addresses' },
  ]),
  crd('cert-manager.io', 'v1', 'certificates', 'Certificate', [
    { name: 'Ready', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].status' },
    { name: 'Secret', type: 'string', jsonPath: '.spec.secretName' },
    { name: 'Issuer', type: 'string', jsonPath: '.spec.issuerRef.name', priority: 1 },
    { name: 'Status', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].message', priority: 1 },
    { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' },
  ]),
  crd('cert-manager.io', 'v1', 'issuers', 'Issuer', ISSUER_COLUMNS),
  { ...crd('cert-manager.io', 'v1', 'clusterissuers', 'ClusterIssuer', ISSUER_COLUMNS), spec: { ...crd('cert-manager.io', 'v1', 'clusterissuers', 'ClusterIssuer', ISSUER_COLUMNS).spec as Obj, scope: 'Cluster' } },
];
