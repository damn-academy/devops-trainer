// The CA extraction of cozystack-controller 1.8.0: a chart declares a
// TenantProjection (postgres templates/tenant-projection.yaml: type CACert,
// sourceSecretName <release>-ca, sourceKey ca.crt) and the controller
// publishes the key-free Secret "<release>.tenant-ca" with ca.crt only, which
// the tenant reads through tenantsecrets (golden 04: postgres-orders.tenant-ca,
// Opaque), selected by the label internal.cozystack.io/tenant-ca of postgres-rd. CloudNativePG keeps its self-signed CA in <cluster>-ca (ca.crt and
// ca.key); the CNPG emulator runs no TLS, so the first projection of a cluster
// creates that Secret with a placeholder certificate.

import { apiPath, type Kube, type Obj } from '../client';
import { registerEmulator } from '../ext';

const PREFIX = 'apps.cozystack.io/application.';
const PROJECTIONS = '/apis/internal.cozystack.io/v1alpha1/tenantprojections';

const b64 = (s: string) => btoa(s);
function placeholderPem(seed: string): string {
  const body = btoa(Array.from({ length: 96 }, (_, i) => String.fromCharCode((seed.charCodeAt(i % seed.length) * 31 + i * 17) % 256)).join(''));
  return `-----BEGIN CERTIFICATE-----\n${body.match(/.{1,64}/g)!.join('\n')}\n-----END CERTIFICATE-----\n`;
}

export async function reconcileProjections(kube: Kube): Promise<void> {
  const list = await kube.getOr(PROJECTIONS);
  for (const p of (list?.items ?? []) as Obj[]) {
    if (p.metadata.deletionTimestamp) continue;
    const ns = p.metadata.namespace;
    const release: string = p.metadata.name.replace(/-ca$/, '');
    for (const pr of (p.spec?.projections ?? []) as Obj[]) {
      if (pr.type !== 'CACert') continue;
      let source = await kube.getOr(apiPath('v1', 'secrets', ns, pr.sourceSecretName));
      const cluster = await kube.getOr(apiPath('postgresql.cnpg.io/v1', 'clusters', ns, release));
      if (!source && cluster) {
        const pem = placeholderPem(`${ns}/${release}`);
        source = await kube.ensure(apiPath('v1', 'secrets', ns), {
          apiVersion: 'v1', kind: 'Secret', type: 'Opaque',
          metadata: { name: pr.sourceSecretName, namespace: ns, labels: { 'cnpg.io/cluster': release }, ownerReferences: [{ apiVersion: 'postgresql.cnpg.io/v1', kind: 'Cluster', name: release, uid: cluster.metadata.uid, controller: true }] },
          data: { 'ca.crt': b64(pem), 'ca.key': b64(`-----BEGIN EC PRIVATE KEY-----\n${btoa(release)}\n-----END EC PRIVATE KEY-----\n`) },
        });
      }
      const crt = source?.data?.[pr.sourceKey ?? 'ca.crt'];
      if (!crt) continue;
      const name = `${release}.tenant-ca`;
      const existing = await kube.getOr(apiPath('v1', 'secrets', ns, name));
      if (existing && existing.data?.['ca.crt'] === crt) continue;
      const hr = await kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, release));
      const appLabels = Object.fromEntries(Object.entries(hr?.metadata?.labels ?? {}).filter(([k]) => k.startsWith(PREFIX)));
      const secret = {
        apiVersion: 'v1', kind: 'Secret', type: 'Opaque',
        metadata: { name, namespace: ns, labels: { ...appLabels, 'internal.cozystack.io/tenant-ca': 'true' }, ownerReferences: [{ apiVersion: 'internal.cozystack.io/v1alpha1', kind: 'TenantProjection', name: p.metadata.name, uid: p.metadata.uid, controller: true }] },
        data: { 'ca.crt': crt },
      };
      if (existing) await kube.merge(apiPath('v1', 'secrets', ns, name), { data: secret.data });
      else await kube.ensure(apiPath('v1', 'secrets', ns), secret);
    }
  }
}

registerEmulator('tenant-projection', ({ client, log, stepMs }) => {
  let busy = false;
  let stopped = false;
  const timer = setInterval(() => {
    if (busy || stopped) return;
    busy = true;
    reconcileProjections(client).catch((e) => { if (!stopped) log(`tenant-projection: ${String(e)}`); }).finally(() => { busy = false; });
  }, stepMs ?? 2000);
  return { name: 'tenant-projection', stop() { stopped = true; clearInterval(timer); } };
});
