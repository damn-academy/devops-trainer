// cert-manager inside a tenant cluster, installed by the addon
// `addons.certManager.enabled` of the kubernetes chart (Cozystack v1.8.0
// templates/helmreleases/cert-manager.yaml: release cert-manager in the
// namespace cozy-cert-manager of the tenant cluster). It models what the
// addon gives a team: the Certificate, Issuer and ClusterIssuer kinds, the
// ingress-shim (an Ingress with `cert-manager.io/cluster-issuer` and a `tls`
// section gets a Certificate named after its secret) and the CA issuer
// (`spec.ca.secretName`, a Secret in cozy-cert-manager with tls.crt). An
// issued certificate is a TLS Secret whose `ca.crt` is the issuer's CA; the
// tab's curl trusts it only with that CA file (`--cacert`). ACME issuers
// stay pending: the tab has no internet.
// Condition texts: cert-manager v1.20.2 pkg/controller/certificates
// (readiness, issuing) and pkg/controller/clusterissuers.

import { apiPath, now, setCondition, type Kube, type Obj } from '../client';
import { TAB_CERTIFICATE, TAB_PRIVATE_KEY } from '../net/tls';

const CM = 'cert-manager.io/v1';
export const CERT_MANAGER_NS = 'cozy-cert-manager';

function crd(plural: string, kind: string, scope: 'Namespaced' | 'Cluster', columns: Obj[]): Obj {
  return {
    apiVersion: 'apiextensions.k8s.io/v1', kind: 'CustomResourceDefinition', metadata: { name: `${plural}.cert-manager.io` },
    spec: { group: 'cert-manager.io', scope, names: { plural, singular: plural.slice(0, -1), kind, listKind: `${kind}List` }, versions: [{
      name: 'v1', served: true, storage: true, subresources: { status: {} }, additionalPrinterColumns: columns,
      schema: { openAPIV3Schema: { type: 'object', properties: { spec: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true }, status: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } } } },
    }] },
  };
}

// Printer columns of cert-manager v1.20.2 deploy/crds.
const READY = { name: 'Ready', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].status' };
const AGE = { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' };
const STATUS = { name: 'Status', type: 'string', jsonPath: '.status.conditions[?(@.type=="Ready")].message', priority: 1 };
export const CERT_MANAGER_CRDS = [
  crd('certificates', 'Certificate', 'Namespaced', [READY, { name: 'Secret', type: 'string', jsonPath: '.spec.secretName' }, { name: 'Issuer', type: 'string', jsonPath: '.spec.issuerRef.name', priority: 1 }, STATUS, AGE]),
  crd('issuers', 'Issuer', 'Namespaced', [READY, STATUS, AGE]),
  crd('clusterissuers', 'ClusterIssuer', 'Cluster', [READY, STATUS, AGE]),
];

/** The CA a Ready certificate was issued by, by `<ns>/<secret>`, for the routes of tenantk8s/ingress.ts. */
export async function issuedCa(kube: Kube, ns: string, secretName: string): Promise<string | undefined> {
  const cert = ((await kube.getOr(apiPath(CM, 'certificates', ns)))?.items ?? []).find((c: Obj) => c.spec?.secretName === secretName);
  if (!cert?.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True')) return undefined;
  const secret = await kube.getOr(apiPath('v1', 'secrets', ns, secretName));
  const ca = secret?.data?.['ca.crt'];
  return ca ? atob(ca) : undefined;
}

/** Installs or removes the addon and runs one round of the controllers. */
export async function syncCertManager(kube: Kube, enabled: boolean): Promise<void> {
  if (!enabled) {
    await kube.del(apiPath('apps/v1', 'deployments', CERT_MANAGER_NS, 'cert-manager'));
    return;
  }
  for (const c of CERT_MANAGER_CRDS) await kube.ensure('/apis/apiextensions.k8s.io/v1/customresourcedefinitions', c);
  await kube.ensure('/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: CERT_MANAGER_NS } });
  const labels = { 'app.kubernetes.io/name': 'cert-manager', 'app.kubernetes.io/component': 'controller', 'app.kubernetes.io/instance': 'cert-manager' };
  await kube.ensure(apiPath('apps/v1', 'deployments', CERT_MANAGER_NS), { apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'cert-manager', namespace: CERT_MANAGER_NS, labels }, spec: { replicas: 1, selector: { matchLabels: labels }, template: { metadata: { labels }, spec: { containers: [{ name: 'cert-manager-controller', image: 'quay.io/jetstack/cert-manager-controller:v1.20.2' }] } } } });
  const established = await kube.getOr(`/apis/${CM}/clusterissuers`);
  if (!established) return;
  const running = ((await kube.getOr(apiPath('v1', 'pods', CERT_MANAGER_NS)))?.items ?? []).some((p: Obj) => p.status?.phase === 'Running');
  if (!running) return;
  await issuers(kube);
  await ingressShim(kube);
  await certificates(kube);
}

/** The CA content of a ready issuer, or the reason it is not ready. */
async function caOf(kube: Kube, issuer: Obj, ns: string): Promise<{ ca?: string; reason: string; message: string }> {
  const secretName = issuer.spec?.ca?.secretName;
  if (!secretName) {
    // ACME needs the internet; the tab has none.
    if (issuer.spec?.acme) return { reason: 'ErrRegisterACMEAccount', message: 'Failed to register ACME account: Get "' + (issuer.spec.acme.server ?? '') + '": dial tcp: lookup failed: no such host' };
    return { reason: 'IssuerNotReady', message: 'issuer has no ca.secretName' };
  }
  const secret = await kube.getOr(apiPath('v1', 'secrets', ns, secretName));
  if (!secret) return { reason: 'ErrGetKeyPair', message: `Error getting keypair for CA issuer: secrets "${secretName}" not found` };
  if (!secret.data?.['tls.crt'] || !secret.data?.['tls.key']) return { reason: 'ErrInvalidKeyPair', message: 'Error getting keypair for CA issuer: tls.crt or tls.key missing' };
  return { ca: atob(secret.data['tls.crt']), reason: 'KeyPairVerified', message: 'Signing CA verified' };
}

async function issuers(kube: Kube): Promise<void> {
  const all = [
    ...((await kube.getOr(`/apis/${CM}/clusterissuers`))?.items ?? []).map((i: Obj) => ({ i, ns: CERT_MANAGER_NS, path: `/apis/${CM}/clusterissuers/${i.metadata.name}/status` })),
    ...((await kube.getOr(`/apis/${CM}/issuers`))?.items ?? []).map((i: Obj) => ({ i, ns: i.metadata.namespace, path: apiPath(CM, 'issuers', i.metadata.namespace, i.metadata.name, 'status') })),
  ];
  for (const { i, ns, path } of all) {
    const r = await caOf(kube, i, ns);
    const conditions = setCondition(i.status?.conditions, { type: 'Ready', status: r.ca ? 'True' : 'False', reason: r.reason, message: r.message, observedGeneration: i.metadata.generation });
    if (JSON.stringify(conditions.map((c) => [c.status, c.reason])) !== JSON.stringify((i.status?.conditions ?? []).map((c: Obj) => [c.status, c.reason]))) await kube.merge(path, { status: { conditions } });
  }
}

async function ingressShim(kube: Kube): Promise<void> {
  for (const ingress of (await kube.getOr('/apis/networking.k8s.io/v1/ingresses'))?.items ?? []) {
    const a = ingress.metadata.annotations ?? {};
    const issuer = a['cert-manager.io/cluster-issuer'] ?? a['cert-manager.io/issuer'];
    if (!issuer) continue;
    for (const tls of ingress.spec?.tls ?? []) {
      if (!tls.secretName) continue;
      const ns = ingress.metadata.namespace;
      const spec = { secretName: tls.secretName, dnsNames: tls.hosts ?? [], issuerRef: { name: issuer, kind: a['cert-manager.io/cluster-issuer'] ? 'ClusterIssuer' : 'Issuer', group: 'cert-manager.io' }, usages: ['digital signature', 'key encipherment'] };
      const owner = [{ apiVersion: 'networking.k8s.io/v1', kind: 'Ingress', name: ingress.metadata.name, uid: ingress.metadata.uid, controller: true, blockOwnerDeletion: true }];
      const current = await kube.getOr(apiPath(CM, 'certificates', ns, tls.secretName));
      if (!current) await kube.ensure(apiPath(CM, 'certificates', ns), { apiVersion: CM, kind: 'Certificate', metadata: { name: tls.secretName, namespace: ns, ownerReferences: owner }, spec });
      else if (JSON.stringify(current.spec?.dnsNames) !== JSON.stringify(spec.dnsNames) || current.spec?.issuerRef?.name !== issuer) await kube.merge(apiPath(CM, 'certificates', ns, tls.secretName), { spec });
    }
  }
}

async function certificates(kube: Kube): Promise<void> {
  for (const cert of (await kube.getOr(`/apis/${CM}/certificates`))?.items ?? []) {
    if (cert.metadata.deletionTimestamp || !cert.spec?.secretName) continue;
    const ns = cert.metadata.namespace;
    const ref = cert.spec.issuerRef ?? {};
    const issuer = ref.kind === 'Issuer' ? await kube.getOr(apiPath(CM, 'issuers', ns, ref.name)) : await kube.getOr(`/apis/${CM}/clusterissuers/${ref.name}`);
    const r = issuer ? await caOf(kube, issuer, ref.kind === 'Issuer' ? ns : CERT_MANAGER_NS) : undefined;
    const secretPath = apiPath('v1', 'secrets', ns, cert.spec.secretName);
    const secret = await kube.getOr(secretPath);
    const fresh = !!r?.ca && secret?.data?.['ca.crt'] === btoa(r.ca) && secret?.metadata?.annotations?.['cert-manager.io/alt-names'] === (cert.spec.dnsNames ?? []).join(',');
    if (r?.ca && !fresh) {
      const body = { apiVersion: 'v1', kind: 'Secret', type: 'kubernetes.io/tls', metadata: { name: cert.spec.secretName, namespace: ns, annotations: { 'cert-manager.io/certificate-name': cert.metadata.name, 'cert-manager.io/issuer-name': ref.name, 'cert-manager.io/issuer-kind': ref.kind ?? 'Issuer', 'cert-manager.io/alt-names': (cert.spec.dnsNames ?? []).join(',') } }, data: { 'tls.crt': btoa(TAB_CERTIFICATE), 'tls.key': btoa(TAB_PRIVATE_KEY), 'ca.crt': btoa(r.ca) } };
      if (secret) await kube.req('PUT', secretPath, { ...body, metadata: { ...body.metadata, resourceVersion: secret.metadata.resourceVersion } });
      else await kube.ensure(apiPath('v1', 'secrets', ns), body);
    }
    const ready = !!r?.ca;
    const message = ready ? 'Certificate is up to date and has not expired' : !issuer ? `Referenced ${ref.kind ?? 'Issuer'} not found: ${ref.kind === 'ClusterIssuer' ? 'clusterissuer' : 'issuer'}.cert-manager.io "${ref.name}" not found` : 'Issuing certificate as Secret does not exist';
    const was = cert.status?.conditions?.find((c: Obj) => c.type === 'Ready');
    if (was?.status === (ready ? 'True' : 'False') && was?.message === message && cert.status?.observedGeneration === cert.metadata.generation) continue;
    const conditions = setCondition(cert.status?.conditions, { type: 'Ready', status: ready ? 'True' : 'False', reason: ready ? 'Ready' : 'DoesNotExist', message, observedGeneration: cert.metadata.generation });
    await kube.merge(apiPath(CM, 'certificates', ns, cert.metadata.name, 'status'), { status: { observedGeneration: cert.metadata.generation, conditions, ...(ready ? { notBefore: now(), notAfter: new Date(Date.now() + 90 * 86400000).toISOString(), revision: (cert.status?.revision ?? 0) + 1 } : {}) } });
  }
}
