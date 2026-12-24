// The status the Cozystack package operator (internal/operator,
// package_reconciler.go and packagesource_reconciler.go) writes on the
// platform's PackageSources and Packages. The tab applies those objects from
// the bundle and has no operator, so the status is written once at boot, the
// way transcript 01 shows it on a healthy 1.8.0 platform: a PackageSource
// lists its variants and generates one artifact per component of every
// variant; a Package generates one HelmRelease per installed component
// (one with `install`) of its variant.

import type { Kube, Obj } from './client';

const condition = (message: string) => ({
  type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message, lastTransitionTime: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
});

const SOURCES = '/apis/cozystack.io/v1alpha1/packagesources';
const PACKAGES = '/apis/cozystack.io/v1alpha1/packages';

/** The status of a PackageSource: its variant names and the artifacts of all variants. */
export function sourceStatus(src: Obj): Obj {
  const variants: Obj[] = src.spec?.variants ?? [];
  const artifacts = variants.reduce((n, v) => n + (v.components ?? []).length, 0);
  return { variants: variants.map((v) => v.name).join(','), conditions: [condition(`reconciliation succeeded, generated ${artifacts} artifact(s)`)] };
}

/** The status of a Package: the HelmReleases of its variant's installed components. */
export function packageStatus(pkg: Obj, src: Obj | undefined): Obj {
  const variant = (src?.spec?.variants ?? []).find((v: Obj) => v.name === (pkg.spec?.variant ?? 'default'));
  // The platform Package has no PackageSource among the platform's own; it renders one release (transcript 01).
  const releases = variant ? (variant.components ?? []).filter((c: Obj) => c.install).length : 1;
  return { conditions: [condition(`reconciliation succeeded, generated ${releases} helmrelease(s)`)] };
}

export async function packageStatuses(client: Kube): Promise<void> {
  const [sources, packages] = await Promise.all([client.get(SOURCES), client.get(PACKAGES)]);
  const byName = new Map<string, Obj>((sources.items ?? []).map((s: Obj) => [s.metadata.name, s]));
  for (const s of sources.items ?? []) await client.merge(`${SOURCES}/${s.metadata.name}/status`, { status: sourceStatus(s) });
  for (const p of packages.items ?? []) await client.merge(`${PACKAGES}/${p.metadata.name}/status`, { status: packageStatus(p, byName.get(p.metadata.name)) });
}

// ── The HelmReleases the operator generated ─────────────────────────────────
// The tab has no package operator and no charts of the platform's own
// components, but the lessons read their HelmReleases (`kubectl get hr -A`,
// the dependsOn of `monitoring`, a package's «generated N helmrelease(s)»).
// So they are written once at boot the way internal/operator/package_reconciler.go
// (v1.8.0) builds them: name and namespace from the component's install,
// chartRef ExternalArtifact <source>-<variant>-<component>, the label
// cozystack.io/package, dependsOn from the component and the variant, and a
// Ready status as on a healthy platform. The helm emulator leaves these
// releases alone (PREINSTALLED), as it has no chart to install for them.

const HR = (ns: string, name?: string) => `/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases${name ? `/${name}` : ''}`;
/** Keys `<ns>/<name>` of the releases written here: helm.ts does not reconcile them. */
export const PREINSTALLED = new Set<string>();

const dash = (s: string) => s.replace(/\./g, '-');
/** A stable 12-digit hex suffix, standing in for the digest of the chart's artifact. */
function digest(s: string): string {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b ^ s.charCodeAt(i), 0x5bd1e995) >>> 0; }
  return (a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0')).slice(0, 12);
}

interface Planned { ns: string; name: string; labels: Obj; spec: Obj; chart: string }

const installed = (v: Obj | undefined): Obj[] => (v?.components ?? []).filter((c: Obj) => c.install);
const releaseOf = (c: Obj) => ({ name: c.install.releaseName || c.name, namespace: c.install.namespace });

/** The releases a healthy 1.8.0 platform has for its packages, plus the root tenant's monitoring. */
export function plannedReleases(sources: Obj[], packages: Obj[]): Planned[] {
  const bySource = new Map(sources.map((s) => [s.metadata.name, s]));
  const variantOf = (pkgName: string): Obj | undefined => {
    const pkg = packages.find((p) => p.metadata.name === pkgName);
    const src = bySource.get(pkgName);
    return (src?.spec?.variants ?? []).find((v: Obj) => v.name === (pkg?.spec?.variant ?? 'default'));
  };
  const out: Planned[] = [];
  for (const pkg of packages) {
    const src = bySource.get(pkg.metadata.name);
    const variantName = pkg.spec?.variant ?? 'default';
    const variant = variantOf(pkg.metadata.name);
    if (!src) {
      // The platform Package renders the platform chart itself (transcript 01: cozy-system/cozystack-platform).
      if (pkg.metadata.name === 'cozystack.cozystack-platform') out.push({ ns: 'cozy-system', name: 'cozystack-platform', labels: { 'cozystack.io/package': pkg.metadata.name }, spec: { interval: '5m', chartRef: { kind: 'ExternalArtifact', name: 'cozystack-cozystack-platform', namespace: 'cozy-system' } }, chart: 'cozy-platform' });
      continue;
    }
    for (const c of installed(variant)) {
      const { name, namespace } = releaseOf(c);
      if (!namespace) continue;
      const deps: Obj[] = [];
      for (const d of c.install.dependsOn ?? []) {
        const dc = installed(variant).find((x) => x.name === d);
        if (dc) deps.push(releaseOf(dc));
      }
      for (const dp of variant?.dependsOn ?? []) for (const dc of installed(variantOf(dp))) deps.push(releaseOf(dc));
      const labels: Obj = { 'cozystack.io/package': pkg.metadata.name };
      if (c.install.privileged) labels['cozystack.io/privileged'] = 'true';
      out.push({
        ns: namespace, name, labels, chart: `cozy-${c.name}`,
        spec: {
          interval: '5m',
          chartRef: { kind: 'ExternalArtifact', name: `${dash(src.metadata.name)}-${dash(variantName)}-${dash(c.name)}`, namespace: 'cozy-system' },
          ...(deps.length ? { dependsOn: deps.filter((d) => d.namespace) } : {}),
          valuesFrom: [{ kind: 'Secret', name: 'cozystack-values' }],
        },
      });
    }
  }
  // packages/apps/tenant/templates/monitoring.yaml: the root tenant of the reference installation has monitoring on.
  if (out.some((r) => r.name === 'victoria-metrics-operator')) {
    const vmo = out.find((r) => r.name === 'victoria-metrics-operator')!;
    out.push({ ns: 'tenant-root', name: 'monitoring', chart: 'monitoring', labels: { 'internal.cozystack.io/tenantmodule': 'true', 'apps.cozystack.io/application.kind': 'Monitoring', 'apps.cozystack.io/application.group': 'apps.cozystack.io', 'apps.cozystack.io/application.name': 'monitoring' },
      spec: { interval: '5m', dependsOn: [{ name: vmo.name, namespace: vmo.ns }], chartRef: { kind: 'ExternalArtifact', name: 'cozystack-monitoring-application-default-monitoring', namespace: 'cozy-system' } } });
  }
  return out;
}

type Kubectl = (args: string[], stdin?: string) => Promise<{ stdout: string; stderr: string; code: number }>;

/** Writes the planned releases that do not exist yet, their namespaces and their Ready status, and the ConfigMap cozystack-version. */
export async function platformReleases(client: Kube, kubectl: Kubectl): Promise<void> {
  const [sources, packages, existing] = await Promise.all([client.get(SOURCES), client.get(PACKAGES), client.get('/apis/helm.toolkit.fluxcd.io/v2/helmreleases')]);
  const have = new Set<string>((existing.items ?? []).map((x: Obj) => `${x.metadata.namespace}/${x.metadata.name}`));
  const todo = plannedReleases(sources.items ?? [], packages.items ?? []).filter((r) => !have.has(`${r.ns}/${r.name}`));
  for (const r of todo) PREINSTALLED.add(`${r.ns}/${r.name}`);
  const nsHave = new Set<string>(((await client.get('/api/v1/namespaces')).items ?? []).map((x: Obj) => x.metadata.name));
  const docs: Obj[] = [
    // The last applied migration (transcript 01: 65 on 1.8.0).
    { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: 'cozystack-version', namespace: 'cozy-system' }, data: { version: '65' } },
    ...[...new Set(todo.map((r) => r.ns))].filter((ns) => !nsHave.has(ns)).map((ns) => ({ apiVersion: 'v1', kind: 'Namespace', metadata: { name: ns, labels: { 'cozystack.io/system': 'true' } } })),
  ];
  // One kubectl call for everything: a request per object costs the tab seconds.
  await kubectl(['create', '-f', '-'], docs.map((d) => JSON.stringify(d)).join('\n---\n'));
  await kubectl(['create', '-f', '-'], todo.map((r) => JSON.stringify({ apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', metadata: { name: r.name, namespace: r.ns, labels: r.labels }, spec: r.spec })).join('\n---\n'));
  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const queue = [...todo];
  let failed: string | undefined;
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const key = `${r.ns}/${r.name}`;
      const version = `0.0.0+${digest(`${r.chart}/${r.spec.chartRef.name}`)}`;
      const message = `Helm install succeeded for release ${key}.v1 with chart ${r.chart}@${version}`;
      await client.merge(`${HR(r.ns, r.name)}/status`, { status: {
        observedGeneration: 1,
        conditions: [
          { type: 'Ready', status: 'True', reason: 'InstallSucceeded', message, lastTransitionTime: at, observedGeneration: 1 },
          { type: 'Released', status: 'True', reason: 'InstallSucceeded', message, lastTransitionTime: at, observedGeneration: 1 },
        ],
        history: [{ action: 'install', apiVersion: 'v2', chartName: r.chart, chartVersion: version, appVersion: '', configDigest: `sha256:${'0'.repeat(64)}`, digest: `sha256:${'0'.repeat(64)}`, firstDeployed: at, lastDeployed: at, name: r.name, namespace: r.ns, status: 'deployed', version: 1 }],
        lastAppliedRevision: version, lastAttemptedRevision: version, lastAttemptedGeneration: 1, lastAttemptedReleaseAction: 'install',
      } }).catch((e) => { failed ??= String(e); });
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (failed) throw new Error(`release status: ${failed}`);
}
