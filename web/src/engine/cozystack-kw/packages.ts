// The cozystack-operator of Cozystack v1.8.0, emulated: its Package
// reconciler (internal/operator/package_reconciler.go) and the status it
// writes on the platform's PackageSources (packagesource_reconciler.go).
//
// A Package names a PackageSource of the same name and one of its variants.
// The operator checks the variant's dependsOn Packages and records each in
// status.dependencies; while one of them is not Ready the Package gets
// Ready=False with the reason DependenciesNotReady and the message «One or
// more dependencies are not ready», and no HelmRelease is created
// (package_reconciler.go:236–247). Otherwise every installed, enabled
// component becomes a Flux HelmRelease named after its install.releaseName in
// install.namespace, labelled cozystack.io/package (and
// cozystack.io/privileged), owned by the Package, with chartRef
// ExternalArtifact <source>-<variant>-<component> and dependsOn built from the
// component's own dependsOn and every installed component of the variant's
// dependency Packages (buildDependsOn, :550–655). The Package then reports
// «reconciliation succeeded, generated N helmrelease(s)», and HelmReleases of
// the Package that its variant no longer installs are deleted
// (cleanupOrphanedHelmReleases, :1523). The Package's readiness is the
// operator's, not the releases': a Package is Ready once its releases exist,
// and the waiting for a dependency that is installed but not ready is
// Flux's, on the HelmRelease (goldens/1.8.0/stand-c2-2026-12-24/
// 06-package-dependencies.txt: «dependency 'cozy-cilium/cilium' is not
// ready»). helm.ts plays helm-controller for these releases.
//
// Deleting a Package deletes its HelmReleases through their owner reference
// (the real garbage collector of kube.wasm does it), and helm.ts uninstalls
// them: for a *-rd release that removes the kind's ApplicationDefinition
// (golden 07). The platform Package cozystack.cozystack-platform has the
// PackageSource the operator creates at start (cmd/cozystack-operator/main.go
// installPlatformPackageSource): one component, the platform chart, whose
// release helm.ts renders with real Helm; the Packages that chart renders
// carry helm.sh/resource-policy: keep (packages/core/platform/templates/
// _helpers.tpl:23, :109), so taking one out of bundles leaves it in place.
//
// A fresh tab writes the healthy platform of transcript 01 in bulk: one
// kubectl call for all releases, their statuses as a finished install, so the
// boot does not pay a request per object per step. After that the operator
// works on events, like the real one.

import { apiPath, Kube, setCondition, type Obj } from './client';

const condition = (message: string) => ({
  type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message, lastTransitionTime: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
});

const SOURCES = '/apis/cozystack.io/v1alpha1/packagesources';
const PACKAGES = '/apis/cozystack.io/v1alpha1/packages';
const HRS = '/apis/helm.toolkit.fluxcd.io/v2/helmreleases';
const HR = (ns: string, name?: string) => `/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases${name ? `/${name}` : ''}`;
export const PLATFORM_PACKAGE = 'cozystack.cozystack-platform';
/** internal/operator: AnnotationSkipCozystackValues. */
export const SKIP_VALUES = 'operator.cozystack.io/skip-cozystack-values';
/** The annotation the operator puts on a release whose component lists valuesFiles (package_reconciler.go). */
export const VALUES_FILES = 'cozyhr.cozystack.io/values-files';

/**
 * The PackageSource cozystack-operator applies at start for the platform
 * chart (cmd/cozystack-operator/main.go:770–860, --platform-source-name
 * cozystack-platform): a variant per values file, one component each.
 */
export function platformPackageSource(): Obj {
  const variants: [string, string[]][] = [
    ['default', ['values.yaml']], ['isp-full', ['values.yaml', 'values-isp-full.yaml']], ['isp-hosted', ['values.yaml', 'values-isp-hosted.yaml']],
    ['isp-full-generic', ['values.yaml', 'values-isp-full-generic.yaml']], ['isp-slim', ['values.yaml', 'values-isp-slim.yaml']],
    ['isp-slim-generic', ['values.yaml', 'values-isp-slim-generic.yaml']], ['isp-hosted-slim', ['values.yaml', 'values-isp-hosted-slim.yaml']],
  ];
  return {
    apiVersion: 'cozystack.io/v1alpha1', kind: 'PackageSource',
    metadata: { name: PLATFORM_PACKAGE, annotations: { [SKIP_VALUES]: 'true' } },
    spec: {
      sourceRef: { kind: 'OCIRepository', name: 'cozystack-platform', namespace: 'cozy-system', path: '/' },
      variants: variants.map(([name, valuesFiles]) => ({ name, components: [{ name: 'platform', path: 'core/platform', install: { namespace: 'cozy-system', releaseName: 'cozystack-platform' }, valuesFiles }] })),
    },
  };
}

/** The status of a PackageSource: its variant names and the artifacts of all variants. */
export function sourceStatus(src: Obj): Obj {
  const variants: Obj[] = src.spec?.variants ?? [];
  const artifacts = variants.reduce((n, v) => n + (v.components ?? []).length, 0);
  return { variants: variants.map((v) => v.name).join(','), conditions: [condition(`reconciliation succeeded, generated ${artifacts} artifact(s)`)] };
}

const variantName = (pkg: Obj | undefined): string => pkg?.spec?.variant || 'default';
const variantOf = (pkg: Obj | undefined, src: Obj | undefined): Obj | undefined => (src?.spec?.variants ?? []).find((v: Obj) => v.name === variantName(pkg));
const dash = (s: string) => s.replace(/\./g, '-');
/** componentInstallable: an install section, not disabled in the Package. Platform Packages never carry the tap label, so a privileged install counts as confirmed. */
const installable = (pkg: Obj | undefined, c: Obj): boolean => !!c.install && pkg?.spec?.components?.[c.name]?.enabled !== false;
const releaseOf = (c: Obj) => ({ name: c.install.releaseName || c.name, namespace: c.install.namespace as string });
const isReady = (pkg: Obj | undefined): boolean => (pkg?.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');

/**
 * The chart name helm-controller reports for a component: the name in the
 * component's Chart.yaml. In 1.8.0 that is cozy-<directory>, except the
 * charts named after their directory (the *-rd charts, application-definition-crd,
 * monitoring and a few more) and cozystack-basics, which is cozy-basics
 * (packages/system/<dir>/Chart.yaml; goldens 06 and 07: cozy-keycloak,
 * nats-rd, cozy-platform).
 */
export function componentChart(c: Obj): string {
  const dir = String(c.path ?? c.name).split('/').pop()!;
  if (dir === 'platform') return 'cozy-platform';
  if (dir === 'cozystack-basics') return 'cozy-basics';
  if (/-rd$/.test(dir) || ['application-definition-crd', 'cozyplane-cilium-crds', 'kubernetes-worker-image', 'monitoring', 'vm-default-images'].includes(dir)) return dir;
  return `cozy-${dir}`;
}

/** `<namespace>/<name>` of a component release → its chart name, filled as the operator builds releases (helm.ts reads it). */
export const COMPONENT_CHARTS = new Map<string, string>();

export interface Desired { ns: string; name: string; labels: Obj; annotations?: Obj; spec: Obj; chart: string }
export interface Reconciled {
  /** The Package's new status (conditions and dependencies). */
  status: Obj;
  /** The releases the Package must have; undefined when the operator stops before creating them. */
  releases?: Desired[];
  /** The namespaces of the installed components (reconcileNamespaces). */
  namespaces: string[];
}

/** buildHelmReleaseSpec with the operator's default flags (cmd/cozystack-operator/main.go:123–141: interval 5m, retry 30s, timeouts 10m, history 5). */
function releaseSpec(artifact: string, install: Obj = {}): Obj {
  const exprs: Obj[] = install.healthCheckExprs ?? [];
  // config.ResolveWaitStrategy: health expressions imply the poller when no strategy is named.
  const wait = install.waitStrategy || (exprs.length ? 'poller' : '');
  return {
    interval: '5m0s', maxHistory: 5,
    chartRef: { kind: 'ExternalArtifact', name: artifact, namespace: 'cozy-system' },
    install: { timeout: '10m0s', strategy: { name: 'RetryOnFailure', retryInterval: '30s' } },
    upgrade: { timeout: '10m0s', strategy: { name: 'RetryOnFailure', retryInterval: '30s' }, ...(install.upgradeCRDs ? { crds: install.upgradeCRDs } : {}) },
    ...(exprs.length ? { healthCheckExprs: exprs } : {}),
    ...(wait ? { waitStrategy: { name: wait } } : {}),
  };
}

const failed = (pkg: Obj, reason: string, message: string, deps?: Obj): Reconciled => ({
  status: { conditions: setCondition(pkg.status?.conditions, { type: 'Ready', status: 'False', reason, message }), ...(deps ? { dependencies: deps } : {}) },
  namespaces: [],
});

/**
 * One pass of PackageReconciler.Reconcile for `pkg`, reading the other
 * Packages and the PackageSources as the operator's cache has them.
 */
export function reconcilePackage(pkg: Obj, sources: Map<string, Obj>, packages: Map<string, Obj>): Reconciled {
  const name: string = pkg.metadata.name;
  const src = sources.get(name);
  if (!src) return failed(pkg, 'PackageSourceNotFound', `PackageSource ${name} not found`);
  const variant = variantOf(pkg, src);
  if (!variant) return failed(pkg, 'VariantNotFound', `Variant ${variantName(pkg)} not found in PackageSource ${name}`);
  const ignored: string[] = pkg.spec?.ignoreDependencies ?? [];
  const comps: Obj[] = variant.components ?? [];
  const namespaces = [...new Set(comps.filter((c) => installable(pkg, c)).map((c) => c.install.namespace as string).filter(Boolean))];

  // updateDependenciesStatus: one entry per dependency that is not ignored.
  const deps: Obj = {};
  for (const d of variant.dependsOn ?? []) if (!ignored.includes(d)) deps[d] = { ready: isReady(packages.get(d)) };
  if (Object.values(deps).some((d: Obj) => !d.ready)) {
    return { ...failed(pkg, 'DependenciesNotReady', 'One or more dependencies are not ready', deps), namespaces };
  }

  // buildDependsOn: the component's own dependsOn, then every installed component of each dependency Package.
  const local = new Map<string, { name: string; namespace: string }>();
  for (const c of comps) if (c.install) {
    if (!c.install.namespace) return { ...failed(pkg, 'InvalidConfiguration', `Component ${c.name} has empty namespace in Install section`, deps), namespaces };
    local.set(c.name, releaseOf(c));
  }
  const releases: Desired[] = [];
  for (const c of comps) {
    if (!installable(pkg, c)) continue;
    const dependsOn: Obj[] = [];
    for (const d of c.install.dependsOn ?? []) {
      const r = local.get(d);
      if (!r) return { ...failed(pkg, 'DependsOnFailed', `Failed to build DependsOn for component ${c.name}: component ${d} not found in variant for dependency ${c.name}`, deps), namespaces };
      dependsOn.push(r);
    }
    for (const d of variant.dependsOn ?? []) {
      if (ignored.includes(d)) continue;
      const dp = packages.get(d);
      const dv = variantOf(dp, sources.get(d));
      if (!dp) return { ...failed(pkg, 'DependsOnFailed', `Failed to build DependsOn for component ${c.name}: dependent Package ${d} not found`, deps), namespaces };
      if (!dv) return { ...failed(pkg, 'DependsOnFailed', `Failed to build DependsOn for component ${c.name}: failed to get variant for dependent Package ${d}: ${sources.get(d) ? `variant ${variantName(dp)} not found in PackageSource ${d}` : `PackageSource ${d} not found`}`, deps), namespaces };
      for (const dc of dv.components ?? []) if (dc.install && dp.spec?.components?.[dc.name]?.enabled !== false) dependsOn.push(releaseOf(dc));
    }
    const { name: release, namespace } = releaseOf(c);
    const labels: Obj = { 'cozystack.io/package': name };
    if (c.install.privileged) labels['cozystack.io/privileged'] = 'true';
    const spec = releaseSpec(`${dash(src.metadata.name)}-${dash(variant.name)}-${dash(c.name)}`, c.install);
    if (src.metadata.annotations?.[SKIP_VALUES] !== 'true') spec.valuesFrom = [{ kind: 'Secret', name: 'cozystack-values' }];
    const values = pkg.spec?.components?.[c.name]?.values;
    if (values !== undefined && values !== null) spec.values = values;
    if (dependsOn.length) spec.dependsOn = dependsOn.map((d) => ({ name: d.name, namespace: d.namespace }));
    const annotations = (c.valuesFiles ?? []).length ? { [VALUES_FILES]: c.valuesFiles.join(',') } : undefined;
    releases.push({ ns: namespace, name: release, labels, ...(annotations ? { annotations } : {}), spec, chart: componentChart(c) });
  }
  const message = `reconciliation succeeded, generated ${releases.length} helmrelease(s)`;
  return { status: { conditions: setCondition(pkg.status?.conditions, { type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message }), dependencies: deps }, releases, namespaces };
}

/** The status of a Package on a healthy platform, every dependency Ready (transcript 01). */
export function packageStatus(pkg: Obj, src: Obj | undefined): Obj {
  const variant = variantOf(pkg, src);
  const releases = (variant?.components ?? []).filter((c: Obj) => installable(pkg, c)).length;
  const dependencies = Object.fromEntries((variant?.dependsOn ?? []).filter((d: string) => !(pkg.spec?.ignoreDependencies ?? []).includes(d)).map((d: string) => [d, { ready: true }]));
  return { conditions: [condition(`reconciliation succeeded, generated ${releases} helmrelease(s)`)], dependencies };
}

/**
 * The releases a healthy 1.8.0 platform has for its packages, plus the root
 * tenant's monitoring (created by the tenant chart, not by the operator).
 * Packages are taken in dependency order, each Ready once its own
 * dependencies are.
 */
export function plannedReleases(sources: Obj[], packages: Obj[]): Desired[] {
  const bySource = new Map(sources.map((s) => [s.metadata.name, s]));
  const done = new Map<string, Obj>();
  const out: Desired[] = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const p of packages) {
      if (done.has(p.metadata.name)) continue;
      const r = reconcilePackage(p, bySource, done);
      if (!r.releases) {
        // A missing source or variant never becomes ready; a dependency may.
        if (r.status.conditions[0]?.reason !== 'DependenciesNotReady') { done.set(p.metadata.name, { ...p, status: r.status }); progress = true; }
        continue;
      }
      done.set(p.metadata.name, { ...p, status: r.status });
      out.push(...r.releases);
      progress = true;
    }
  }
  // packages/apps/tenant/templates/monitoring.yaml: the root tenant of the reference installation has monitoring on.
  const vmo = out.find((r) => r.name === 'victoria-metrics-operator');
  if (vmo) {
    out.push({ ns: 'tenant-root', name: 'monitoring', chart: 'monitoring', labels: { 'internal.cozystack.io/tenantmodule': 'true', 'apps.cozystack.io/application.kind': 'Monitoring', 'apps.cozystack.io/application.group': 'apps.cozystack.io', 'apps.cozystack.io/application.name': 'monitoring' },
      spec: { interval: '5m', dependsOn: [{ name: vmo.name, namespace: vmo.ns }], chartRef: { kind: 'ExternalArtifact', name: 'cozystack-monitoring-application-default-monitoring', namespace: 'cozy-system' } } });
  }
  return out;
}

/** A stable 12-digit hex suffix, standing in for the digest of the chart's artifact. */
function digest(s: string): string {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b ^ s.charCodeAt(i), 0x5bd1e995) >>> 0; }
  return (a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0')).slice(0, 12);
}
/** Chart revisions the goldens printed (07: nats-rd, cozy-platform; 06: cozy-keycloak; transcript 01: the others are digests of their own). */
const KNOWN_REVISIONS: Record<string, string> = { 'nats-rd': '0.0.0+e4f0d0efaf58', 'cozy-keycloak': '0.0.0+4c67e0f165c9', 'cozy-platform': '0.0.0+17515699007d' };
/** The chart version helm-controller reports for a component release. */
export function componentVersion(chart: string, artifact: string): string {
  return KNOWN_REVISIONS[chart] ?? `0.0.0+${digest(`${chart}/${artifact}`)}`;
}

/** Keys `<ns>/<name>` of releases a fresh tab creates installed; helm.ts leaves them until their status is written. */
export const BOOT_PENDING = new Set<string>();

type Kubectl = (args: string[], stdin?: string) => Promise<{ stdout: string; stderr: string; code: number }>;

const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const MANAGED_SPEC = ['interval', 'maxHistory', 'chartRef', 'install', 'upgrade', 'valuesFrom', 'values', 'dependsOn', 'healthCheckExprs', 'waitStrategy'];
/** The merge patch that brings an existing release to the desired one (createOrUpdateHelmRelease), or undefined when nothing differs. */
export function releasePatch(existing: Obj, want: Desired, owner: Obj): Obj | undefined {
  const spec: Obj = {};
  for (const k of MANAGED_SPEC) {
    const a = existing.spec?.[k], b = want.spec[k];
    if (stable(a ?? null) !== stable(b ?? null)) spec[k] = b ?? null;
  }
  const labels = Object.fromEntries(Object.entries(want.labels).filter(([k, v]) => existing.metadata.labels?.[k] !== v));
  const annotations = Object.fromEntries(Object.entries(want.annotations ?? {}).filter(([k, v]) => existing.metadata.annotations?.[k] !== v));
  const owners = [owner];
  const ownerDiff = stable(existing.metadata.ownerReferences ?? []) !== stable(owners);
  if (!Object.keys(spec).length && !Object.keys(labels).length && !Object.keys(annotations).length && !ownerDiff) return undefined;
  return {
    metadata: { ...(Object.keys(labels).length ? { labels } : {}), ...(Object.keys(annotations).length ? { annotations } : {}), ...(ownerDiff ? { ownerReferences: owners } : {}) },
    ...(Object.keys(spec).length ? { spec } : {}),
  };
}

/** The owner reference the operator sets on its HelmReleases. */
export const ownerOf = (pkg: Obj): Obj => ({ apiVersion: 'cozystack.io/v1alpha1', kind: 'Package', name: pkg.metadata.name, uid: pkg.metadata.uid, controller: true });

const sameStatus = (a: Obj | undefined, b: Obj): boolean => {
  const strip = (s: Obj | undefined) => ({ conditions: (s?.conditions ?? []).map((c: Obj) => ({ type: c.type, status: c.status, reason: c.reason, message: c.message })), dependencies: s?.dependencies ?? {} });
  return stable(strip(a)) === stable(strip(b));
};

/**
 * Writes a fresh platform at once: the healthy packages' statuses and
 * releases (one kubectl create, owned by their Packages, as installed), the
 * root tenant's monitoring and the ConfigMap cozystack-version.
 */
export async function bootPackages(client: Kube, kubectl: Kubectl): Promise<void> {
  const [sources, packages, existing] = await Promise.all([client.get(SOURCES), client.get(PACKAGES), client.get(HRS)]);
  const pkgs: Obj[] = packages.items ?? [];
  const byName = new Map(pkgs.map((p) => [p.metadata.name, p]));
  const have = new Set<string>((existing.items ?? []).map((x: Obj) => `${x.metadata.namespace}/${x.metadata.name}`));
  const planned = plannedReleases(sources.items ?? [], pkgs);
  for (const r of planned) COMPONENT_CHARTS.set(`${r.ns}/${r.name}`, r.chart);
  const todo = planned.filter((r) => !have.has(`${r.ns}/${r.name}`));
  for (const r of todo) BOOT_PENDING.add(`${r.ns}/${r.name}`);
  const nsHave = new Set<string>(((await client.get('/api/v1/namespaces')).items ?? []).map((x: Obj) => x.metadata.name));
  const docs: Obj[] = [
    // The last applied migration (transcript 01: 65 on 1.8.0).
    { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: 'cozystack-version', namespace: 'cozy-system' }, data: { version: '65' } },
    // reconcileNamespaces: system namespaces labelled, kept by Helm.
    ...[...new Set(todo.map((r) => r.ns))].filter((ns) => !nsHave.has(ns)).map((ns) => ({ apiVersion: 'v1', kind: 'Namespace', metadata: { name: ns, annotations: { 'helm.sh/resource-policy': 'keep' }, labels: ns.startsWith('tenant-') ? {} : { 'cozystack.io/system': 'true' } } })),
  ];
  // One kubectl call for everything: a request per object costs the tab seconds.
  await kubectl(['create', '-f', '-'], docs.map((d) => JSON.stringify(d)).join('\n---\n'));
  await kubectl(['create', '-f', '-'], todo.map((r) => {
    const pkg = byName.get(r.labels['cozystack.io/package']);
    return JSON.stringify({ apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease',
      metadata: { name: r.name, namespace: r.ns, labels: r.labels, ...(r.annotations ? { annotations: r.annotations } : {}), finalizers: ['finalizers.fluxcd.io'], ...(pkg ? { ownerReferences: [ownerOf(pkg)] } : {}) }, spec: r.spec });
  }).join('\n---\n'));
  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const queue: (() => Promise<unknown>)[] = [];
  // Statuses in dependency order are all Ready on a healthy platform.
  for (const s of sources.items ?? []) queue.push(() => client.merge(`${SOURCES}/${s.metadata.name}/status`, { status: sourceStatus(s) }));
  const bySrc = new Map<string, Obj>((sources.items ?? []).map((s: Obj) => [s.metadata.name, s]));
  for (const p of pkgs) {
    const st = packageStatus(p, bySrc.get(p.metadata.name));
    queue.push(() => client.merge(`${PACKAGES}/${p.metadata.name}/status`, { status: st }));
  }
  for (const r of todo) {
    queue.push(async () => {
      const key = `${r.ns}/${r.name}`;
      const version = componentVersion(r.chart, r.spec.chartRef.name);
      const message = `Helm install succeeded for release ${key}.v1 with chart ${r.chart}@${version}`;
      await client.merge(`${HR(r.ns, r.name)}/status`, { status: {
        observedGeneration: 1,
        conditions: [
          { type: 'Ready', status: 'True', reason: 'InstallSucceeded', message, lastTransitionTime: at, observedGeneration: 1 },
          { type: 'Released', status: 'True', reason: 'InstallSucceeded', message, lastTransitionTime: at, observedGeneration: 1 },
        ],
        history: [{ action: 'install', apiVersion: 'v2', chartName: r.chart, chartVersion: version, appVersion: '', configDigest: `sha256:${'0'.repeat(64)}`, digest: `sha256:${'0'.repeat(64)}`, firstDeployed: at, lastDeployed: at, name: r.name, namespace: r.ns, status: 'deployed', version: 1 }],
        lastAppliedRevision: version, lastAttemptedRevision: version, lastAttemptedGeneration: 1, lastAttemptedReleaseAction: 'install',
      } });
      BOOT_PENDING.delete(key);
    });
  }
  let failedWith: string | undefined;
  const worker = async () => { for (let job = queue.shift(); job; job = queue.shift()) await job().catch((e) => { failedWith ??= String(e); }); };
  await Promise.all(Array.from({ length: 6 }, worker));
  for (const r of todo) BOOT_PENDING.delete(`${r.ns}/${r.name}`);
  if (failedWith) throw new Error(`package statuses: ${failedWith}`);
}

export interface PackageOperator { stop(): void; /** Resolves when the queue is empty. */ idle(): Promise<void> }

/**
 * The Package reconciler on events: a Package or its PackageSource changed,
 * a dependency's readiness changed, or one of its releases was changed or
 * deleted by someone else.
 */
export function startPackageOperator(client: Kube, log: (s: string) => void = () => {}): PackageOperator {
  const packages = new Map<string, Obj>();
  const sources = new Map<string, Obj>();
  const releases = new Map<string, Obj>();
  // The namespaces the API server has, kept by an informer, so a reconcile
  // does not read every component namespace again; one the informer has not
  // seen yet is still read before it is created.
  const namespacesSeen = new Set<string>();
  const queue = new Set<string>();
  let running = false;
  let stopped = false;
  const idleWaiters: (() => void)[] = [];
  const dependents = (name: string) => [...packages.values()].filter((p) => (variantOf(p, sources.get(p.metadata.name))?.dependsOn ?? []).includes(name) && !(p.spec?.ignoreDependencies ?? []).includes(name)).map((p) => p.metadata.name as string);
  const enqueue = (...names: string[]) => {
    for (const n of names) queue.add(n);
    if (!running) { running = true; setTimeout(() => void drain(), 20); }
  };
  const drain = async () => {
    while (queue.size && !stopped) {
      const name = queue.values().next().value as string;
      queue.delete(name);
      await reconcile(name).catch((e) => log(`package ${name}: ${String(e)}`));
    }
    running = false;
    if (!queue.size) for (const w of idleWaiters.splice(0)) w();
  };
  const reconcile = async (name: string) => {
    const pkg = packages.get(name);
    if (!pkg || pkg.metadata.deletionTimestamp) return;
    const r = reconcilePackage(pkg, sources, packages);
    for (const ns of r.namespaces) {
      if (namespacesSeen.has(ns) || await client.getOr(`/api/v1/namespaces/${ns}`)) continue;
      await client.create('/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: ns, annotations: { 'helm.sh/resource-policy': 'keep' }, labels: ns.startsWith('tenant-') ? {} : { 'cozystack.io/system': 'true' } } }).catch(() => {});
    }
    if (r.releases) {
      const want = new Set<string>();
      for (const d of r.releases) {
        const key = `${d.ns}/${d.name}`;
        want.add(key);
        COMPONENT_CHARTS.set(key, d.chart);
        const cur = releases.get(key) ?? await client.getOr(HR(d.ns, d.name));
        if (!cur) {
          await client.create(HR(d.ns), { apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', metadata: { name: d.name, namespace: d.ns, labels: d.labels, ...(d.annotations ? { annotations: d.annotations } : {}), ownerReferences: [ownerOf(pkg)] }, spec: d.spec });
          log(`package ${name}: created HelmRelease ${key}`);
          continue;
        }
        const patch = releasePatch(cur, d, ownerOf(pkg));
        if (patch) { await client.merge(HR(d.ns, d.name), patch); log(`package ${name}: updated HelmRelease ${key}`); }
      }
      // cleanupOrphanedHelmReleases
      for (const [key, hr] of releases) {
        if (hr.metadata.labels?.['cozystack.io/package'] !== name || want.has(key) || hr.metadata.deletionTimestamp) continue;
        await client.del(HR(hr.metadata.namespace, hr.metadata.name));
        log(`package ${name}: deleted orphaned HelmRelease ${key}`);
      }
    }
    if (!sameStatus(pkg.status, r.status)) {
      const removed = Object.fromEntries(Object.keys(pkg.status?.dependencies ?? {}).filter((k) => !(k in (r.status.dependencies ?? {}))).map((k) => [k, null]));
      const written = await client.merge(`${PACKAGES}/${name}/status`, { status: { conditions: r.status.conditions, dependencies: { ...removed, ...(r.status.dependencies ?? {}) } } });
      const wasReady = isReady(pkg);
      packages.set(name, written);
      // updateDependentPackagesDependencies: the dependents see the new readiness.
      if (wasReady !== isReady(written)) enqueue(...dependents(name));
    }
  };

  const stops = [
    client.informer('/api/v1/namespaces', (type, n) => {
      if (type === 'DELETED') namespacesSeen.delete(n.metadata.name);
      else namespacesSeen.add(n.metadata.name);
    }),
    client.informer(SOURCES, (type, s) => {
      if (type === 'DELETED') sources.delete(s.metadata.name);
      else {
        const before = sources.get(s.metadata.name);
        sources.set(s.metadata.name, s);
        if (before && before.metadata.generation === s.metadata.generation) return;
        // packagesource_reconciler.go: the status lists the variants and the artifacts.
        const st = sourceStatus(s);
        if (s.status?.variants !== st.variants || !(s.status?.conditions ?? []).some((c: Obj) => c.message === st.conditions[0].message)) void client.merge(`${SOURCES}/${s.metadata.name}/status`, { status: st }).catch(() => {});
      }
      enqueue(s.metadata.name);
    }),
    client.informer(PACKAGES, (type, p) => {
      const name: string = p.metadata.name;
      const before = packages.get(name);
      if (type === 'DELETED') { packages.delete(name); enqueue(...dependents(name)); return; }
      packages.set(name, p);
      if (!before || before.metadata.generation !== p.metadata.generation) enqueue(name);
      if (isReady(before) !== isReady(p)) enqueue(...dependents(name));
    }),
    client.informer(`${HRS}?labelSelector=${encodeURIComponent('cozystack.io/package')}`, (type, hr) => {
      const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
      const owner: string = hr.metadata.labels?.['cozystack.io/package'];
      const before = releases.get(key);
      if (type === 'DELETED') { releases.delete(key); if (owner && packages.has(owner)) enqueue(owner); return; }
      releases.set(key, hr);
      // Owns(&HelmRelease{}): a release changed by someone else is set back.
      if (before && before.metadata.generation !== hr.metadata.generation && owner) enqueue(owner);
    }),
  ];
  return {
    stop() { stopped = true; for (const s of stops) s(); },
    idle: () => (running || queue.size ? new Promise<void>((r) => idleWaiters.push(r)) : Promise.resolve()),
  };
}

/** Docs of the platform chart's Packages and PackageSources as Helm leaves them in the cluster: its labels and release annotations (golden 07). */
export function asHelmManaged(doc: Obj): Obj {
  const meta = doc.metadata ?? {};
  return { ...doc, metadata: { ...meta,
    labels: { ...meta.labels, 'app.kubernetes.io/managed-by': 'Helm', 'helm.toolkit.fluxcd.io/name': 'cozystack-platform', 'helm.toolkit.fluxcd.io/namespace': 'cozy-system' },
    annotations: { ...meta.annotations, 'meta.helm.sh/release-name': 'cozystack-platform', 'meta.helm.sh/release-namespace': 'cozy-system' } } };
}

export { apiPath };
