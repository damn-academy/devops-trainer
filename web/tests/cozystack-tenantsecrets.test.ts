import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { matchesSecretSelector, reconcileTenantSecrets, secretSelected, TENANT_RESOURCE } from '../src/engine/cozystack-kw/state/tenantsecrets';

// Cozystack 1.8.0 packages/system/{kubernetes,bucket,postgres}-rd/cozyrds.
const definitions: Obj[] = [
  { metadata: { name: 'kubernetes' }, spec: { application: { kind: 'Kubernetes' }, secrets: { include: [{ resourceNames: ['kubernetes-{{ .name }}-admin-kubeconfig', 'kubernetes-{{ .name }}-oidc-kubeconfig'] }], exclude: [] } } },
  { metadata: { name: 'bucket' }, spec: { application: { kind: 'Bucket' }, secrets: { include: [{ resourceNames: ['bucket-{{ .name }}-credentials'] }, { matchLabels: { 'apps.cozystack.io/user-secret': 'true' } }], exclude: [] } } },
  { metadata: { name: 'postgres' }, spec: { application: { kind: 'Postgres' }, secrets: { include: [{ matchLabels: { 'internal.cozystack.io/tenant-ca': 'true' } }], exclude: [] } } },
];
const labels = (kind: string, name: string) => ({ 'apps.cozystack.io/application.group': 'apps.cozystack.io', 'apps.cozystack.io/application.kind': kind, 'apps.cozystack.io/application.name': name });
const secret = (name: string, ls: Record<string, string> = {}): Obj => ({ apiVersion: 'v1', kind: 'Secret', metadata: { name, namespace: 'tenant-academy', labels: ls }, data: { value: btoa('must-not-change') } });
const app = { group: 'apps.cozystack.io', kind: 'Kubernetes', name: 'front' };

describe('tenantsecrets: release 1.8.0 lineage selectors', () => {
  it('matches names exactly with field substitution, never as wildcards', () => {
    const s = secret('kubernetes-front-admin-kubeconfig');
    expect(secretSelected(s, definitions[0], app)).toBe(true);
    expect(secretSelected(secret('kubernetes-other-admin-kubeconfig'), definitions[0], app)).toBe(false);
    expect(matchesSecretSelector(s, { resourceNames: [] }, app)).toBe(false);
    expect(matchesSecretSelector(s, { resourceNames: ['kubernetes-*-admin-kubeconfig'] }, app)).toBe(false);
    expect(matchesSecretSelector(s, { resourceNames: ['{{ printf "%s" .name }}'] }, app)).toBe(false);
  });

  it('applies exclude before include, combines name and label, implements label expressions', () => {
    const s = secret('private', { role: 'server' });
    const d = { spec: { secrets: { include: [{}], exclude: [{ resourceNames: ['private'] }] } } };
    expect(secretSelected(s, d, app)).toBe(false);
    expect(matchesSecretSelector(s, { resourceNames: ['private'], matchLabels: { role: 'other' } }, app)).toBe(false);
    expect(matchesSecretSelector(s, { matchExpressions: [{ key: 'role', operator: 'In', values: ['server'] }, { key: 'missing', operator: 'DoesNotExist' }] }, app)).toBe(true);
    expect(matchesSecretSelector(s, { matchExpressions: [{ key: 'missing', operator: 'NotIn', values: ['server'] }] }, app)).toBe(true);
    expect(matchesSecretSelector(s, { matchExpressions: [{ key: 'missing', operator: 'Exists' }] }, app)).toBe(false);
  });

  it('projects kubeconfigs and bucket keys, hides account verifiers, and does not guess ownership by name', async () => {
    const secrets = [
      secret('kubernetes-front-admin-kubeconfig', labels('Kubernetes', 'front')),
      secret('bucket-artifacts-web-credentials', { ...labels('Bucket', 'artifacts'), 'apps.cozystack.io/user-secret': 'true' }),
      secret('postgres-orders.web.account', { ...labels('Postgres', 'orders'), 'credentials.cozystack.io/account': 'true', [TENANT_RESOURCE]: 'true' }),
      secret('kubernetes-unowned-admin-kubeconfig'),
      secret('kubernetes-front-oidc-kubeconfig', { ...labels('Kubernetes', 'front'), [TENANT_RESOURCE]: 'false' }),
      secret('private', labels('Kubernetes', 'front')),
      secret('postgres-orders.tenant-ca', { ...labels('Postgres', 'orders'), 'internal.cozystack.io/tenant-ca': 'true' }),
    ];
    const data = secrets.map((s) => JSON.stringify(s.data));
    const patches: Record<string, Obj> = {};
    const kube = new Kube(async (path, init) => {
      if (init?.method === 'PATCH') { patches[path.split('/').at(-1)!] = JSON.parse(init.body!); return Response.json({}); }
      if (path === '/api/v1/secrets') return Response.json({ items: secrets });
      if (path.endsWith('/helmreleases')) return Response.json({ items: [] });
      return Response.json({}, { status: 404 });
    });
    await reconcileTenantSecrets(kube, definitions);
    expect(patches['kubernetes-front-admin-kubeconfig'].metadata.labels[TENANT_RESOURCE]).toBe('true');
    expect(patches['bucket-artifacts-web-credentials'].metadata.labels[TENANT_RESOURCE]).toBe('true');
    expect(patches['postgres-orders.web.account'].metadata.labels[TENANT_RESOURCE]).toBe('false');
    expect(patches['postgres-orders.tenant-ca'].metadata.labels[TENANT_RESOURCE]).toBe('true');
    expect(patches.private.metadata.labels[TENANT_RESOURCE]).toBe('false');
    expect(patches['kubernetes-unowned-admin-kubeconfig']).toBeUndefined();
    expect(patches['kubernetes-front-oidc-kubeconfig']).toBeUndefined();
    expect(secrets.map((s) => JSON.stringify(s.data))).toEqual(data);
  });

  it('finds Helm ownership through annotations and operator ownerReferences', async () => {
    const fromChart = secret('kubernetes-front-admin-kubeconfig');
    fromChart.metadata.annotations = { 'meta.helm.sh/release-name': 'kubernetes-front' };
    const fromOperator = secret('kubernetes-front-oidc-kubeconfig');
    fromOperator.metadata.ownerReferences = [{ apiVersion: 'kamaji.clastix.io/v1alpha1', kind: 'TenantControlPlane', name: 'front', uid: 'tcp' }];
    const releases = [{ metadata: { name: 'kubernetes-front', namespace: 'tenant-academy', labels: labels('Kubernetes', 'front') } }];
    const tcp = { metadata: { name: 'front', namespace: 'tenant-academy', uid: 'tcp', ownerReferences: [{ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Kubernetes', name: 'front' }] } };
    const patched: string[] = [];
    const kube = new Kube(async (path, init) => {
      if (init?.method === 'PATCH') { patched.push(path.split('/').at(-1)!); return Response.json({}); }
      if (path === '/api/v1/secrets') return Response.json({ items: [fromChart, fromOperator] });
      if (path.endsWith('/helmreleases')) return Response.json({ items: releases });
      if (path === '/apis/kamaji.clastix.io/v1alpha1') return Response.json({ resources: [{ kind: 'TenantControlPlane', name: 'tenantcontrolplanes', namespaced: true }] });
      if (path.endsWith('/tenantcontrolplanes/front')) return Response.json(tcp);
      return Response.json({}, { status: 404 });
    });
    await reconcileTenantSecrets(kube, definitions);
    expect(patched).toEqual(['kubernetes-front-admin-kubeconfig', 'kubernetes-front-oidc-kubeconfig']);
  });
  it('walks a chart-rendered HelmRelease up to the application release (pkg/lineage), so bucket keys reach tenantsecrets', async () => {
    // bucket-<name>-system is rendered by the bucket chart: it maps to no application itself.
    const releases: Obj[] = [
      { metadata: { name: 'bucket-exports', namespace: 'tenant-academy', uid: 'a', labels: labels('Bucket', 'exports') } },
      { metadata: { name: 'bucket-exports-system', namespace: 'tenant-academy', uid: 'b', labels: { 'helm.toolkit.fluxcd.io/name': 'bucket-exports' }, annotations: { 'meta.helm.sh/release-name': 'bucket-exports' } } },
    ];
    const keys = secret('bucket-exports-uploader-credentials', { 'apps.cozystack.io/user-secret': 'true', 'helm.toolkit.fluxcd.io/name': 'bucket-exports-system' });
    keys.metadata.annotations = { 'meta.helm.sh/release-name': 'bucket-exports-system' };
    const patches: Record<string, Obj> = {};
    const kube = new Kube(async (path, init) => {
      if (init?.method === 'PATCH') { patches[path.split('/').at(-1)!] = JSON.parse(init.body!); return Response.json({}); }
      if (path === '/api/v1/secrets') return Response.json({ items: [keys] });
      if (path.endsWith('/helmreleases')) return Response.json({ items: releases });
      return Response.json({}, { status: 404 });
    });
    await reconcileTenantSecrets(kube, definitions);
    expect(patches['bucket-exports-uploader-credentials'].metadata.labels).toMatchObject({ [TENANT_RESOURCE]: 'true', 'apps.cozystack.io/application.kind': 'Bucket', 'apps.cozystack.io/application.name': 'exports' });
  });
});
