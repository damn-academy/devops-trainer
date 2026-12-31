// Helm-controller emulator: cozy.wasm runs Helm's loader/chartutil/engine with
// every release's current values. Applies manifests with SSA, runs hook Jobs,
// prunes the previous inventory, and retains Flux conditions/history.
// Older published token bundles remain readable through renderRelease below.

import { parse, stringify } from 'yaml';
import { apiPath, Kube, now, setCondition, type Obj } from './client';
import { milliOf } from './quota';
import { parseNamespaceValues, tenantNamespace, tenantObjects } from './tenant';
import { accountName } from './credentials';
import { chartRevision, manifestIdentity, releaseAnnotations, renderChart, validateStorage, validateVirtualMachines } from './helm-render';
import { registerState } from './ext';
import { kafkaPoolManifests } from './apps/kafka-hooks';
import { runHookScripts } from './hook-scripts';
import { vmChartDocuments } from './vm/chart';
import { CHART_GROUPS, type LazyCrds } from './crd-families';
import { BOOT_PENDING, COMPONENT_CHARTS, componentVersion } from './packages';
import { COMPONENT_OBJECTS, definitionsByRelease, waitComponent } from './platform-components';
import { renderPlatform } from './helm-render';

/** A value of a chart the emulator substitutes: `token` in the manifest becomes the value at `path` of the release's values. */
export interface ChartSubst {
  token: string;
  /** Dot path into the values, e.g. `disks.0.name`. */
  path: string;
  default: string;
  /** How the value is written in place of the token, `{}` being the value (default: the value itself). */
  template?: string;
  /** The token is a rendered line, not a value helm was given. */
  fixed?: boolean;
}

export interface BundleChart {
  /** Base64 chart files including dependencies, loaded by Helm in cozy.wasm. */
  files?: Record<string, string>;
  prefix: string;
  manifest: string;
  subst?: ChartSubst[];
  /** The chart's name, and its version as helm-controller reports it (0.0.0+<digest>). */
  chart?: string;
  version?: string;
  appVersion?: string;
}
export interface Bundle {
  defaultValues?: Obj;
  format: 'dt.cozystack-bundle/v1';
  cozystack: string;
  tokens: { name: string; namespace: string; replicas: string; size: string };
  crds: string;
  platform: string;
  definitions: string;
  /** The cluster instance types and preferences of KubeVirt (kubevirt-instancetypes). */
  kubevirt?: string;
  /** The platform's PackageSources and Packages (packages/core/platform with the isp-full values) and the platform Package itself. */
  packages?: string;
  charts: Record<string, BundleChart>;
}

type Kubectl = (args: string[], stdin?: string) => Promise<{ stdout: string; stderr: string; code: number }>;

const FINALIZER = 'finalizers.fluxcd.io';
const inventories = new Map<string, string[]>();
registerState('helm-inventories', {
  async save() { return [...inventories]; },
  async load(data) { inventories.clear(); for (const [key, value] of data as [string, string[]][]) inventories.set(key, value); },
});
/** The manifest of a release installed without the emulator (the platform release of a fresh tab, packages.ts). */
export function seedInventory(key: string, manifest: string[]): void {
  if (!inventories.has(key)) inventories.set(key, manifest);
}
/** helm.sh/resource-policy: keep — Helm neither prunes nor uninstalls the object (pkg/action: resource policy). */
export const keepsResource = (doc: string): boolean => /^\s+helm\.sh\/resource-policy:\s*["']?keep["']?\s*$/m.test(doc);
/** The platform chart of the tab's bundle, or the copy kept in the web tree for bundles published before C2. */
export async function ensurePlatformChart(bundle: Bundle): Promise<void> {
  if (bundle.charts['cozy-platform']) return;
  bundle.charts['cozy-platform'] = (await import('./platform-chart.json')).default as BundleChart;
}
/** The charts of kinds the published bundles do not carry (apps/extra-charts.json, tools/cozy-wasm/extra-charts.mjs): NATS for the C2 catalog lab. */
const EXTRA_CHART = /^cozystack-nats-application-default-(nats|nats-system)$/;
/** Loads the extra charts into the bundle when a release names one of them and the bundle lacks it. */
export async function ensureExtraCharts(bundle: Bundle, hr: Obj): Promise<void> {
  const m = EXTRA_CHART.exec(hr.spec?.chartRef?.name ?? '');
  if (!m || bundle.charts[m[1]]) return;
  const extra = (await import('./apps/extra-charts.json')).default as Record<string, BundleChart>;
  for (const [name, chart] of Object.entries(extra)) bundle.charts[name] ??= chart;
}

/*
 * Adoption. helm-controller v1.5.0 of Cozystack 1.8.0 links the Helm v4.1.1
 * library with TakeOwnership on, so an object the release is about to create
 * that already exists is taken into the release whatever metadata it carries:
 * the upgrade or install succeeds, the object gets the release's annotations
 * meta.helm.sh/release-name and release-namespace and the chart's labels, and
 * labels written by hand stay (stand-c2-2026-12-30/02-helm-adopts-hand-made-object.txt:
 * a ServiceAccount made by hand without Helm metadata, adopted on upgrade and
 * on install, no «invalid ownership metadata»). The rendered documents carry
 * the release annotations (helm-render.ts releaseAnnotations) and the labels
 * (withLabels), so the patch below writes them onto the adopted object.
 */
/**
 * The JSON merge patch Helm 3.20.1 sends for a custom resource that exists
 * (pkg/kube/client.go createPatch, CreateThreeWayJSONMergePatch with the
 * previous manifest as original, the new manifest as modified and the live
 * object as current): what the chart dropped since the previous manifest is
 * deleted, what it renders is set, and fields only the live object has (a
 * Package's components the platform team wrote) stay. An adopted object has
 * itself as original (action/upgrade.go appends it to the current list), so
 * nothing is deleted from it. Server-side apply would differ: kubectl moves
 * the fields of a client-side `kubectl apply` to the applying manager
 * (csaupgrade) and the next apply removes them.
 */
export function threeWayPatch(original: Obj | undefined, modified: Obj): Obj {
  const isMap = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
  const walk = (o: Obj | undefined, m: Obj): Obj => {
    const out: Obj = {};
    for (const k of Object.keys(o ?? {})) if (!(k in m)) out[k] = null;
    for (const [k, v] of Object.entries(m)) out[k] = isMap(v) ? walk(isMap(o?.[k]) ? o![k] : undefined, v) : v;
    return out;
  };
  const patch = walk(original ?? modified, modified);
  delete patch.status;
  return patch;
}
const docs = (t: string) => t.split(/^---\s*$/m).map((d) => d.trim()).filter((d) => /^kind:/m.test(d));
const isHook = (d: string) => /^\s+helm\.sh\/hook:\s*(\S+)/m.exec(d)?.[1];
const hookPolicy = (d: string) => /^\s+helm\.sh\/hook-delete-policy:\s*(.+)$/m.exec(d)?.[1] ?? '';
const hookWeight = (d: string) => Number(/^\s+helm\.sh\/hook-weight:\s*["']?(-?\d+)/m.exec(d)?.[1] ?? 0);
/** The hooks of one phase in the order Helm 3 runs them: by weight, then by name (pkg/action/hooks.go hookByWeight). */
export function orderedHooks(set: string[]): string[] {
  const name = (d: string) => metadataField(d, 'name') ?? '';
  return [...set].sort((a, b) => hookWeight(a) - hookWeight(b) || (name(a) < name(b) ? -1 : name(a) > name(b) ? 1 : 0));
}

/** How long a tenant's new SeaweedFS takes to come up (workshop-labs-2026-12-24/02 B2: bucket claim provisioned at +137 s). */
export const STORE_START_MS = 120_000;

/** The longest the install of a <bucket>-system release waits for its BucketAccess Secrets (see bucketSecretsLatency). */
export const BUCKET_INSTALL_LATENCY_MS = 30_000;

/** Which bundled chart a HelmRelease installs. */
export function chartFor(hr: Obj, bundle: Bundle): string | undefined {
  if (hr.metadata.name === 'tenant-root' && hr.metadata.namespace === 'tenant-root') return 'tenant-root';
  // The platform chart, installed by the cozystack-operator emulator from Package cozystack.cozystack-platform.
  if (hr.metadata.name === 'cozystack-platform' && hr.metadata.namespace === 'cozy-system' && /^cozystack-cozystack-platform-/.test(hr.spec?.chartRef?.name ?? '')) return bundle.charts['cozy-platform'] ? 'cozy-platform' : undefined;
  if (hr.metadata.name === 'info' && bundle.charts.info && /-info-application-/.test(hr.spec?.chartRef?.name ?? '')) return 'info';
  const ref: string = hr.spec?.chartRef?.name ?? '';
  // ExternalArtifact cozystack-<package>-application-<variant>-<component>:
  // the component names the chart (bucket-system, kubernetes-cilium, ...).
  const m = /^cozystack-[a-z0-9-]+?-application-[a-z0-9]+-([a-z0-9-]+)$/.exec(ref);
  return m && bundle.charts[m[1]] ? m[1] : undefined;
}

/** A value at a dot path (`disks.0.name`) of the release's values. */
function valueAt(values: Obj, path: string): unknown {
  let v: unknown = values;
  for (const k of path.split('.')) v = v && typeof v === 'object' ? (v as Obj)[k] : undefined;
  return v;
}

/** The chart's manifest for this release: tokens replaced by its name, namespace and values. */
export function renderRelease(hr: Obj, chart: BundleChart, tokens: Bundle['tokens']): string {
  const name = String(hr.metadata.name).slice(chart.prefix.length);
  const ns: string = hr.metadata.namespace;
  const v = hr.spec?.values ?? {};
  let m = chart.manifest;
  for (const s of chart.subst ?? []) {
    const raw = valueAt(v, s.path);
    const val = raw === undefined || raw === null ? s.default : String(raw);
    m = m.replaceAll(s.token, s.template ? s.template.replace('{}', val) : val);
  }
  // The tenant chart was rendered in namespace tenant-<token>: its own namespace follows the chart's naming rule.
  return uniqueSubjects(m
    .replaceAll(`tenant-${tokens.namespace}-${tokens.name}`, tenantNamespace(name, ns))
    .replaceAll(`tenant-${tokens.namespace}`, ns)
    .replaceAll(tokens.namespace, ns)
    .replaceAll(tokens.name, name)
    .replaceAll(tokens.size, String(v.size ?? '10Gi'))
    .replaceAll(tokens.replicas, String(v.replicas ?? 2)));
}

/**
 * The subjects of a RoleBinding, each once. The tenant chart was rendered
 * for a tenant two levels below root, so its bindings name the parent, the
 * tenant and root; for a tenant directly in root the parent becomes root,
 * which cozy-lib (allParentTenantsAndThis) would have listed only once, at
 * the end. A repeated subject keeps its last place, as in goldens 09.
 */
export function uniqueSubjects(manifest: string): string {
  return manifest.split('\n---').map((doc) => {
    if (!/^kind: (Cluster)?RoleBinding$/m.test(doc)) return doc;
    const lines = doc.split('\n');
    const at = lines.findIndex((l) => /^subjects:\s*$/.test(l));
    if (at < 0) return doc;
    let end = at + 1;
    while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]) || /^- /.test(lines[end]))) end++;
    const items: string[][] = [];
    for (const l of lines.slice(at + 1, end)) {
      if (/^\s*- /.test(l)) items.push([l]);
      else if (items.length && l.trim()) items[items.length - 1].push(l);
    }
    const key = (it: string[]) => it.map((l) => l.trim().replace(/^- /, '')).sort().join('|');
    const keep = items.filter((it, i) => !items.slice(i + 1).some((later) => key(later) === key(it)));
    if (keep.length === items.length) return doc;
    return [...lines.slice(0, at + 1), ...keep.flat(), ...lines.slice(end)].join('\n');
  }).join('\n---');
}

/**
 * Adds labels to a rendered object, as helm-controller (managed-by, release
 * name) and Cozystack's lineage webhook (the owning application) do on a
 * real cluster. Works on helm's own output format (two-space indentation).
 */
export function withLabels(doc: string, labels: Record<string, string>): string {
  const lines = doc.split('\n');
  const mi = lines.findIndex((l) => l === 'metadata:');
  if (mi < 0 || !Object.keys(labels).length) return doc;
  let end = mi + 1;
  while (end < lines.length && (lines[end].startsWith(' ') || lines[end] === '')) end++;
  const li = lines.slice(mi + 1, end).findIndex((l) => /^  labels:\s*$/.test(l));
  const add = Object.entries(labels).filter(([k]) => !lines.slice(mi + 1, end).some((l) => l.trimStart().startsWith(`${k}:`))).map(([k, v]) => `    ${k}: ${JSON.stringify(v)}`);
  if (li >= 0) lines.splice(mi + 2 + li, 0, ...add);
  else lines.splice(mi + 1, 0, '  labels:', ...add);
  return lines.join('\n');
}

/**
 * A top-level field of an object's metadata (name, namespace) in helm's
 * output, read line by line: a regular expression over the whole block
 * backtracks exponentially on large documents.
 */
export function metadataField(doc: string, field: string): string | undefined {
  const lines = doc.split('\n');
  const at = lines.indexOf('metadata:');
  if (at < 0) return undefined;
  const prefix = `  ${field}:`;
  for (let i = at + 1; i < lines.length && (lines[i].startsWith(' ') || lines[i] === ''); i++) {
    if (lines[i].startsWith(prefix)) return lines[i].slice(prefix.length).trim().replace(/^["']|["']$/g, '') || undefined;
  }
  return undefined;
}

/**
 * templates/credentials.yaml of the postgres chart: one CredentialTemplate per
 * user, named <release>.<account>. The bundle renders the chart without
 * users, so these come from the release's values here; helm's release
 * annotations are what cozystack-api finds the release by.
 */
export function credentialTemplates(hr: Obj): string[] {
  const users = Object.keys(hr.spec?.values?.users ?? {});
  return users.map((u) => `apiVersion: cozystack.io/v1alpha1
kind: CredentialTemplate
metadata:
  name: ${JSON.stringify(`${hr.metadata.name}.${accountName(u)}`)}
  annotations:
    meta.helm.sh/release-name: ${JSON.stringify(hr.metadata.name)}
    meta.helm.sh/release-namespace: ${JSON.stringify(hr.metadata.namespace)}
spec:
  username: ${JSON.stringify(u)}
  format:
    name: scram-sha-256
  secret:
    labels:
      cnpg.io/reload: "true"`);
}

export interface HelmEmulator { stop(): void }

export function startHelmEmulator(kube: Kube, kubectl: Kubectl, bundle: Bundle, chartVersion: string, onLog: (s: string) => void = () => {}, crds?: LazyCrds): HelmEmulator {
  const busy = new Set<string>();
  const releases = new Map<string, Obj>();
  const attempted = new Map<string, number>();
  // Failed attempts of the current generation. helm-controller requeues a
  // failed release with a growing delay (controller-runtime's per-item
  // exponential backoff); retrying a broken chart every few seconds would
  // re-render and re-apply it without end and starve the tab's one thread.
  const failures = new Map<string, { gen: number; count: number }>();
  const retryDelay = (key: string, gen: number) => {
    const f = failures.get(key);
    return f && f.gen === gen ? Math.min(10_000 * 2 ** (f.count - 1), 300_000) : 10_000;
  };
  // Like controller-runtime's workqueue, retain changes received while a key
  // is in flight. Dropping a deletion here leaves Helm's finalizer and all
  // children alive until the next informer relist; dropping a forced
  // reconcile loses a `flux reconcile --force` or a valuesFrom change.
  const pending = new Map<string, { hr: Obj; force: boolean }>();
  let stopped = false;
  // A Helm action in flight is not cancelled by the deletion of its release:
  // helm-controller finishes (or times out) the running install or upgrade and
  // only then uninstalls. On the live platform a stuck database deleted during
  // its 'upgrade' action stayed listed, with `kubectl apply` answering
  // "unchanged" and "currently being deleted", for six more minutes
  // (golden workshop-2026-12-23/02-oversized-order-fix.txt). Only stopping
  // the emulator cancels the wait.
  const cancelled = (_hr: Obj) => stopped;
  const release = (hr: Obj) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    busy.delete(key);
    const next = pending.get(key);
    if (!pending.delete(key) || stopped) return;
    void kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name))
      .then((fresh) => { if (fresh && !stopped) return reconcile(fresh, next!.force); })
      .catch((error) => onLog(`${key}: requeue: ${String(error)}`));
  };
  // The release's documents. A tenant's namespace, values Secret and quota
  // depend on the parent (its cozystack-values Secret, as the HelmRelease's
  // valuesFrom hands it to the chart) and are written by tenant.ts.
  const releaseDocs = async (hr: Obj, chartName: string): Promise<string[]> => {
    if (chartName === 'cozy-platform') return (await renderPlatform(hr, bundle.charts[chartName])).map((doc) => releaseAnnotations(doc, hr));
    if (bundle.charts[chartName].files) {
      return docs(await renderChart(kube, hr, bundle.charts[chartName], bundle)).map((doc) => releaseAnnotations(doc, hr));
    }
    const all = docs(renderRelease(hr, bundle.charts[chartName], bundle.tokens));
    if (chartName === 'postgres') return [...all, ...credentialTemplates(hr)];
    // E5: preserve the real chart while expanding its variable VM sections.
    if (chartName === 'vm-disk' || chartName === 'vm-instance') return vmChartDocuments(kube, hr, chartName, all);
    if (chartName !== 'tenant') return all;
    const ns: string = hr.metadata.namespace;
    const own = tenantNamespace(String(hr.metadata.name).replace(/^tenant-/, ''), ns);
    const secret = await kube.getOr(`/api/v1/namespaces/${ns}/secrets/cozystack-values`);
    const yaml = secret?.data?.['values.yaml'] ? atob(secret.data['values.yaml']) : '';
    const parentNs = await kube.getOr(`/api/v1/namespaces/${ns}`);
    const mine = tenantObjects(hr, parseNamespaceValues(yaml), parentNs?.metadata?.uid);
    const replaced = all.filter((d) => !(/^kind:\s*Namespace\s*$/m.test(d) && metadataField(d, 'name') === own) && !(/^kind:\s*Secret\s*$/m.test(d) && metadataField(d, 'name') === 'cozystack-values'));
    return [...mine, ...replaced];
  };
  // A user taken out of the values loses its template (helm deletes what the new manifest no longer has).
  const pruneTemplates = async (hr: Obj, applied: string[]) => {
    const keep = new Set(applied.filter((d) => /^kind:\s*CredentialTemplate\s*$/m.test(d)).map((d) => metadataField(d, 'name')));
    const list = ((await kube.get(apiPath('cozystack.io/v1alpha1', 'credentialtemplates', hr.metadata.namespace)).catch(() => ({ items: [] }))).items ?? []) as Obj[];
    for (const t of list) {
      if (t.metadata.annotations?.['meta.helm.sh/release-name'] === hr.metadata.name && !keep.has(t.metadata.name)) await kube.del(apiPath('cozystack.io/v1alpha1', 'credentialtemplates', t.metadata.namespace, t.metadata.name));
    }
  };
  // helm waits for each hook Job until its Complete or Failed condition; the first failure fails the hook phase.
  const waitJobs = async (hr: Obj, ns: string, set: string[], ms: number): Promise<string | undefined> => {
    const jobs = set.filter((d) => /^kind:\s*Job\s*$/m.test(d)).map((d) => ({ ns: metadataField(d, 'namespace') ?? ns, name: metadataField(d, 'name') ?? '' }));
    const deadline = Date.now() + ms;
    for (const j of jobs) {
      for (;;) {
        if (cancelled(hr)) throw new Error('release reconciliation cancelled');
        const r = hookJobResult(await kube.getOr(apiPath('batch/v1', 'jobs', j.ns, j.name)), j.name);
        if (r.done) {
          if (r.error) return r.error;
          break;
        }
        if (Date.now() > deadline) return 'timed out waiting for the condition';
        await new Promise((r2) => setTimeout(r2, 1000));
      }
    }
    return undefined;
  };
  /**
   * On a live v1.8.0 stand the <bucket>-system release of a bucket ordered into a ready store was
   * installed after the COSI sidecar had written the BucketAccess Secrets (2–3 s after the order;
   * flux picks the new HelmRelease up and fetches its artifact in that time), so its lookup found
   * them and the tenantsecrets bucket-<name>-<user>-credentials appeared at once (goldens 1.8.0
   * workshop-labs-2026-12-24/02-bucket-credentials.txt, scenarios A1, A2, B). The tab installs a
   * new release at once, so the install waits for those Secrets, for at most as long as a ready
   * store takes. A store that does not exist yet keeps them away for minutes: the release is
   * installed without them and the chart skips the credentials for good (scenario B2).
   */
  const bucketSecretsLatency = async (hr: Obj) => {
    const ns: string = hr.metadata.namespace;
    const bucket = String(hr.spec?.values?.bucketName ?? String(hr.metadata.name).replace(/-system$/, ''));
    const users = Object.keys(hr.spec?.values?.users ?? {});
    const deadline = Date.now() + BUCKET_INSTALL_LATENCY_MS;
    while (!cancelled(hr) && Date.now() < deadline) {
      const present = await Promise.all(users.map((u) => kube.getOr(apiPath('v1', 'secrets', ns, `${bucket}-${u}`))));
      if (present.every(Boolean)) return;
      await new Promise((r) => setTimeout(r, 1000));
    }
  };
  const status = (hr: Obj, patch: Obj) => kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name, 'status'), { status: patch });

  // ── Releases of the platform's own components (packages.ts creates them) ──
  void ensurePlatformChart(bundle).catch((e) => onLog(`platform chart: ${String(e)}`));
  let definitions: Map<string, Obj[]> | undefined;
  const definitionsOf = (release: string) => (definitions ??= definitionsByRelease(bundle.definitions ?? '')).get(release) ?? [];
  const isComponent = (hr: Obj) => (!!hr.metadata.labels?.['cozystack.io/package'] && !(hr.metadata.namespace === 'cozy-system' && hr.metadata.name === 'cozystack-platform'))
    // The root tenant's monitoring, created installed with the platform (packages.ts): no chart in the tab.
    || /-monitoring-application-/.test(hr.spec?.chartRef?.name ?? '');
  const ensureFinalizer = async (hr: Obj) => {
    if ((hr.metadata.finalizers ?? []).includes(FINALIZER)) return;
    await kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name), { metadata: { finalizers: [...(hr.metadata.finalizers ?? []), FINALIZER] } });
  };
  /** spec.install.strategy RetryOnFailure: a failed attempt of this generation is retried after its retryInterval. */
  const componentRetry = (hr: Obj, gen: number) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    return failures.get(key)?.gen === gen ? durationMs(hr.spec?.install?.strategy?.retryInterval ?? '30s') : 0;
  };
  const markDependency = async (hr: Obj, message: string) => {
    await ensureFinalizer(hr);
    const ready = (hr.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');
    if (ready?.status === 'False' && ready.reason === 'DependencyNotReady' && ready.message === message) return;
    const conds = setCondition(hr.status?.conditions, { type: 'Ready', status: 'False', reason: 'DependencyNotReady', message }).filter((c) => c.type !== 'Reconciling');
    await status(hr, { conditions: conds });
  };
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** Installs (or upgrades) a component release: its objects, if the tab models any, then Flux's conditions and history. */
  const installComponent = async (hr: Obj) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    const gen: number = hr.metadata.generation ?? 1;
    await ensureFinalizer(hr);
    const artifact: string = hr.spec?.chartRef?.name ?? '';
    const chart = COMPONENT_CHARTS.get(key) ?? `cozy-${artifact.split('-').slice(-1)[0]}`;
    const version = componentVersion(chart, artifact);
    const action: 'install' | 'upgrade' = (hr.status?.history ?? []).length ? 'upgrade' : 'install';
    const timeout: string = hr.spec?.[action]?.timeout ?? '10m0s';
    let conds = setCondition(hr.status?.conditions, { type: 'Ready', status: 'Unknown', reason: 'Progressing', message: `Running '${action}' action with timeout of ${timeout}`, observedGeneration: gen });
    conds = setCondition(conds, { type: 'Reconciling', status: 'True', reason: 'Progressing', message: `Running '${action}' action with timeout of ${timeout}`, observedGeneration: gen });
    await status(hr, { conditions: conds, lastAttemptedRevision: version, lastAttemptedGeneration: gen, lastAttemptedReleaseAction: action });
    const labels = { 'app.kubernetes.io/managed-by': 'Helm', 'helm.toolkit.fluxcd.io/name': hr.metadata.name, 'helm.toolkit.fluxcd.io/namespace': hr.metadata.namespace };
    const objs: Obj[] = (COMPONENT_OBJECTS[key]?.(hr) ?? []).map((o) => ({ ...o, metadata: { ...o.metadata, labels: { ...o.metadata.labels, ...labels }, annotations: { ...o.metadata.annotations, 'meta.helm.sh/release-name': hr.metadata.name, 'meta.helm.sh/release-namespace': hr.metadata.namespace } } }));
    let error: string | undefined;
    if (objs.length) {
      const manifest = objs.map((o) => stringify(o));
      await crds?.ensureFor(manifest);
      // The Secret keeps the password it got first (the chart looks it up).
      const fresh: Obj[] = [];
      for (const o of objs) if (o.kind !== 'Secret' || !(await kube.getOr(apiPath('v1', 'secrets', o.metadata.namespace, o.metadata.name)))) fresh.push(o);
      const r = await kubectl(['apply', '--server-side', '--force-conflicts', '--field-manager=helm-controller', '-f', '-'], fresh.map((o) => JSON.stringify(o)).join('\n---\n'));
      if (r.code) error = (r.stderr || r.stdout).trim();
      // Helm deletes what the previous manifest had and the new one does not (an image taken out of vm-default-images).
      const keepIds = new Set(manifest.map((d) => manifestIdentity(d, hr.metadata.namespace)));
      const gone = (inventories.get(key) ?? []).filter((d) => !keepIds.has(manifestIdentity(d, hr.metadata.namespace)) && !keepsResource(d));
      if (!error && gone.length) await kubectl(['delete', '--ignore-not-found', '--wait=false', '-f', '-'], gone.join('\n---\n'));
      inventories.set(key, manifest);
      error ??= await waitComponent(kube, objs, Date.now() + durationMs(timeout), () => stopped);
    } else await sleep(1000);
    if (stopped) return;
    const previous = hr.status?.history?.[0];
    const n = (previous?.version ?? 0) + 1;
    const at = now();
    const entry = { action, apiVersion: 'v2', chartName: chart, chartVersion: version, appVersion: '', configDigest: `sha256:${'0'.repeat(64)}`, digest: `sha256:${'0'.repeat(64)}`, firstDeployed: previous?.firstDeployed ?? at, lastDeployed: at, name: hr.metadata.name, namespace: hr.metadata.namespace, status: error ? 'failed' : 'deployed', version: n };
    if (error) {
      const reason = action === 'install' ? 'InstallFailed' : 'UpgradeFailed';
      const message = `Helm ${action} failed for release ${key} with chart ${chart}@${version}: ${error}`;
      conds = setCondition(conds, { type: 'Released', status: 'False', reason, message, observedGeneration: gen });
      conds = setCondition(conds, { type: 'Ready', status: 'False', reason, message, observedGeneration: gen }).filter((c) => c.type !== 'Reconciling');
      await status(hr, { conditions: conds, observedGeneration: gen, history: [entry, ...(hr.status?.history ?? [])].slice(0, 5), failures: (hr.status?.failures ?? 0) + 1, [action === 'install' ? 'installFailures' : 'upgradeFailures']: ((action === 'install' ? hr.status?.installFailures : hr.status?.upgradeFailures) ?? 0) + 1 });
      failures.set(key, { gen, count: (failures.get(key)?.gen === gen ? failures.get(key)!.count : 0) + 1 });
      onLog(`${key}: ${message}`);
      await helmEvent(kube, hr, reason, message);
      return;
    }
    // A *-rd release installs its kind's ApplicationDefinition (packages/system/<kind>-rd).
    const defs = definitionsOf(hr.metadata.name);
    if (defs.length) {
      const missing: Obj[] = [];
      for (const d of defs) if (!(await kube.getOr(apiPath('cozystack.io/v1alpha1', 'applicationdefinitions', undefined, d.metadata.name)))) missing.push(d);
      if (missing.length) await kubectl(['create', '-f', '-'], missing.map((d) => JSON.stringify({ ...d, metadata: { ...d.metadata, labels: { ...d.metadata.labels, ...labels }, annotations: { ...d.metadata.annotations, 'meta.helm.sh/release-name': hr.metadata.name, 'meta.helm.sh/release-namespace': hr.metadata.namespace } } })).join('\n---\n'));
    }
    const done = `Helm ${action} succeeded for release ${key}.v${n} with chart ${chart}@${version}`;
    const reason = action === 'install' ? 'InstallSucceeded' : 'UpgradeSucceeded';
    conds = setCondition(conds, { type: 'Released', status: 'True', reason, message: done, observedGeneration: gen });
    conds = setCondition(conds, { type: 'Ready', status: 'True', reason, message: done, observedGeneration: gen }).filter((c) => c.type !== 'Reconciling');
    await status(hr, { conditions: conds, observedGeneration: gen, history: [entry, ...(hr.status?.history ?? [])].slice(0, 5), lastAppliedRevision: version });
    failures.delete(key);
    onLog(`${key}: ${done}`);
    await helmEvent(kube, hr, reason, done);
  };
  /** helm uninstall of a component release: its kind's ApplicationDefinition and the objects it created go. */
  const uninstallComponent = async (hr: Obj) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    const names = definitionsOf(hr.metadata.name).map((d) => d.metadata.name as string);
    if (names.length) await kubectl(['delete', 'applicationdefinitions.cozystack.io', ...names, '--ignore-not-found', '--wait=false']);
    // Helm leaves the CRDs of a chart's crds/ directory in place on uninstall (the keycloak-operator's).
    const objs = (inventories.get(key) ?? []).filter((d) => !keepsResource(d) && !/^kind:\s*CustomResourceDefinition\s*$/m.test(d));
    if (objs.length) await kubectl(['delete', '--ignore-not-found', '--wait=false', '-f', '-'], objs.join('\n---\n'));
  };

  const reconcile = async (hr: Obj, force = false) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    const gen: number = hr.metadata.generation ?? 1;
    if (stopped) return;
    if (busy.has(key)) { pending.set(key, { hr, force: force || !!pending.get(key)?.force }); return; }
    if (hr.metadata.deletionTimestamp) {
      await uninstall(hr);
      return;
    }
    // helm-controller v1.5: a suspended release is left alone ("Reconciliation
    // is suspended for this object"); resuming it reconciles the new generation.
    if (hr.spec?.suspend === true) return;
    // A release a fresh tab writes installed (packages.ts) until its status is written.
    if (BOOT_PENDING.has(key)) return;
    if (!force && hr.status?.observedGeneration === gen && (hr.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True')) return;
    // helm-controller checkDependencies: every dependsOn release exists, has observed its generation
    // and is Ready; otherwise Ready=False DependencyNotReady, retried every 5 s (--requeue-dependency).
    // Flux holds every release on its dependsOn. The tab enforces it for the
    // platform's own releases (cozystack-operator writes their dependsOn,
    // golden 06); an application release may name a release the tab does not
    // model (seaweedfs-system waits on ingress-nginx-system of its tenant,
    // packages/extra/seaweedfs/templates/seaweedfs.yaml), so its dependsOn is
    // not enforced.
    const blocked = hr.metadata.labels?.['cozystack.io/package'] ? dependencyBlock(hr, releases) : undefined;
    if (blocked) {
      busy.add(key);
      try { await markDependency(hr, blocked); } finally { release(hr); }
      return;
    }
    if (isComponent(hr) && !chartFor(hr, bundle)) {
      if (!force && Date.now() - (attempted.get(key) ?? 0) < componentRetry(hr, gen)) return;
      busy.add(key);
      attempted.set(key, Date.now());
      try { await installComponent(hr); } finally { release(hr); }
      return;
    }
    if (!force && Date.now() - (attempted.get(key) ?? 0) < retryDelay(key, gen)) return;
    busy.add(key);
    attempted.set(key, Date.now());
    let succeeded = false;
    // helm-controller v2 reconcile/atomic_release.go: "Helm <action> failed for release ...: <helm error>".
    let failedAs = '';
    try {
      if (hr.metadata.name === 'cozystack-platform') await ensurePlatformChart(bundle);
      await ensureExtraCharts(bundle, hr);
      const chartName = chartFor(hr, bundle);
      if (!(hr.metadata.finalizers ?? []).includes(FINALIZER)) {
        await kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name), { metadata: { finalizers: [...(hr.metadata.finalizers ?? []), FINALIZER] } });
      }
      let conds = setCondition(hr.status?.conditions, { type: 'Ready', status: 'Unknown', reason: 'Progressing', message: 'Fulfilling prerequisites', observedGeneration: gen });
      conds = setCondition(conds, { type: 'Reconciling', status: 'True', reason: 'Progressing', message: 'Fulfilling prerequisites', observedGeneration: gen });
      await status(hr, { conditions: conds, observedGeneration: hr.status?.observedGeneration ?? -1 });
      if (!chartName) {
        const msg = `chart ${hr.spec?.chartRef?.kind ?? ''}/${hr.spec?.chartRef?.name ?? ''} is not part of the in-tab platform`;
        conds = setCondition(conds, { type: 'Ready', status: 'False', reason: 'ArtifactFailed', message: msg, observedGeneration: gen });
        conds = conds.filter((c) => c.type !== 'Reconciling');
        await status(hr, { conditions: conds, observedGeneration: gen, lastAttemptedGeneration: gen });
        onLog(`${key}: ${msg}`);
        return;
      }
      const chart = bundle.charts[chartName];
      const realChart = chart.chart ?? chartName;
      const version = (await chartRevision(chart)) ?? chartVersion;
      const action = (hr.status?.history ?? []).length ? 'upgrade' : 'install';
      failedAs = `Helm ${action} failed for release ${hr.metadata.namespace}/${hr.metadata.name} with chart ${realChart}@${version}: `;
      const timeout = action === 'install' ? hr.spec?.install?.timeout ?? '10m0s' : hr.spec?.upgrade?.timeout ?? '10m0s';
      conds = setCondition(conds, { type: 'Ready', status: 'Unknown', reason: 'Progressing', message: `Running '${action}' action with timeout of ${timeout}`, observedGeneration: gen });
      conds = setCondition(conds, { type: 'Reconciling', status: 'True', reason: 'Progressing', message: `Running '${action}' action with timeout of ${timeout}`, observedGeneration: gen });
      await status(hr, { conditions: conds, lastAttemptedRevision: version, lastAttemptedGeneration: gen, lastAttemptedReleaseAction: action });

      const hrLabels: Record<string, string> = hr.metadata.labels ?? {};
      const labels: Record<string, string> = {
        'app.kubernetes.io/managed-by': 'Helm', 'helm.toolkit.fluxcd.io/name': hr.metadata.name, 'helm.toolkit.fluxcd.io/namespace': hr.metadata.namespace,
        ...Object.fromEntries(Object.entries(hrLabels).filter(([k]) => k.startsWith('apps.cozystack.io/application.'))),
      };
      // Namespaces get helm-controller's labels only (transcript 02), not the application's.
      const nsLabels = Object.fromEntries(Object.entries(labels).filter(([k]) => !k.startsWith('apps.cozystack.io/')));
      // A HelmRelease the chart renders (bucket's <name>-system, the tenant's parts) keeps the
      // chart's own labels: the lineage webhook does not label HelmReleases
      // (lineage-controller-webhook mutatingwebhookconfiguration.yaml rules), and
      // applicationdefinition_helmreconciler.go repoints every HelmRelease labelled
      // application.kind to that kind's chart.
      // A chart may look up its operator's objects while it renders.
      if (CHART_GROUPS[chartName]) await crds?.ensureGroup(CHART_GROUPS[chartName]);
      const started = Date.now();
      if (chartName === 'bucket-system' && action === 'install') await bucketSecretsLatency(hr);
      const rendered = (await releaseDocs(hr, chartName)).map((d) => /^kind:\s*HelmRelease\s*$/m.test(d) ? withLabels(d, nsLabels) : withLabels(d, /^kind:\s*Namespace\s*$/m.test(d) ? nsLabels : labels));
      // An operator's CRDs are registered before its first object is applied.
      await crds?.ensureFor(rendered);
      const main = rendered.filter((d) => !isHook(d));
      // A Package made beforehand, with or without Helm's ownership metadata, is adopted (see «Adoption» above).
      await validateStorage(kube, main, hr.metadata.namespace);
      validateVirtualMachines(main);
      const pre = rendered.filter((d) => new RegExp(`pre-${action}`).test(isHook(d) ?? ''));
      const post = rendered.filter((d) => /post-(install|upgrade)/.test(isHook(d) ?? ''));
      const skipped: string[] = [];
      const apply = async (set: string[]) => {
        // Helm's install ordering puts Namespace before namespaced resources;
        // template file order is not Kubernetes dependency order.
        const namespaces = set.filter((d) => /^kind:\s*Namespace\s*$/m.test(d));
        if (namespaces.length) {
          const result = await kubectl(['apply', '--server-side', '--force-conflicts', '--field-manager=helm-controller', '-f', '-'], namespaces.join('\n---\n'));
          if (result.code) throw new Error(result.stderr || result.stdout);
        }
        // Like helm, objects without a namespace go to the release's; some name another one.
        const groups = new Map<string, string[]>();
        for (const d of set.filter((d) => !/^kind:\s*Namespace\s*$/m.test(d))) {
          const ns = metadataField(d, 'namespace') ?? hr.metadata.namespace;
          groups.set(ns, [...(groups.get(ns) ?? []), d]);
        }
        // The platform release updates a Package or PackageSource someone wrote with `kubectl apply` as Helm
        // does, by a three-way merge patch (threeWayPatch); the others, which only the release writes, by
        // server-side apply, which gives them the same content in one call.
        if (chartName === 'cozy-platform') {
          const before = new Map((inventories.get(key) ?? []).map((d) => [manifestIdentity(d, hr.metadata.namespace), d]));
          const live = new Set<string>();
          for (const plural of ['packages', 'packagesources']) {
            for (const o of ((await kube.getOr(apiPath('cozystack.io/v1alpha1', plural)))?.items ?? []) as Obj[]) {
              if (o.metadata?.annotations?.['kubectl.kubernetes.io/last-applied-configuration']) live.add(`${plural}/${o.metadata.name}`);
            }
          }
          for (const [ns, group] of groups) {
            const rest: string[] = [];
            for (const d of group) {
              const o = parse(d) as Obj;
              const plural = `${String(o.kind).toLowerCase()}s`;
              if (!live.has(`${plural}/${o.metadata.name}`)) { rest.push(d); continue; }
              const prev = before.get(manifestIdentity(d, hr.metadata.namespace));
              const r = await kubectl(['patch', `${plural}.${String(o.apiVersion).split('/')[0]}`, o.metadata.name, '--type=merge', '-p', JSON.stringify(threeWayPatch(prev ? parse(prev) as Obj : undefined, o))]);
              if (r.code !== 0) throw new Error(r.stderr || r.stdout);
            }
            groups.set(ns, rest);
          }
        }
        for (const [ns, group] of groups) {
          if (!group.length) continue;
          const r = await kubectl(['apply', '--server-side', '--force-conflicts', '--field-manager=helm-controller', '-n', ns, '-f', '-'], group.join('\n---\n'));
          for (const line of (r.stderr ?? '').split('\n')) {
            if (/no matches for kind|ensure CRDs are installed/.test(line)) skipped.push(line.replace(/^error: /, '').trim());
            else if (line.trim()) onLog(`${key}: ${line}`);
          }
          if (r.code !== 0 && (!skipped.length || /Error from server/.test(r.stderr)) && bundle.charts[chartName].files) throw new Error(helmApplyError(r.stderr || r.stdout) || r.stderr || r.stdout || 'Helm apply failed');
        }
      };
      const remove = async (set: string[]) => {
        const groups = new Map<string, string[]>();
        for (const d of set) {
          const ns = metadataField(d, 'namespace') ?? hr.metadata.namespace;
          groups.set(ns, [...(groups.get(ns) ?? []), d]);
        }
        for (const [ns, group] of groups) {
          const result = await kubectl(['delete', '--ignore-not-found', '--wait=false', '-n', ns, '-f', '-'], group.join('\n---\n'));
          if (result.code && !/no matches for kind/.test(result.stderr)) throw new Error(result.stderr || result.stdout);
        }
      };
      // The kubectl scripts of the chart's hook Jobs (hook-scripts.ts): the tab runs no containers.
      const runScripts = async (set: string[]) => bundle.charts[chartName].files ? (await runHookScripts(set, hr.metadata.namespace, kubectl, (s) => onLog(`${key}: ${s}`))).find((r) => r.error)?.error : undefined;
      // Helm 3 pkg/action/hooks.go execHook: the hooks of a phase run one at a time, sorted by
      // helm.sh/hook-weight and then by name; each is deleted first if its policy says
      // before-hook-creation, created, and, if it is a Job, waited for until it completes, so the
      // next hook's Job starts only after the previous one finished. The tenant quota therefore
      // holds one hook pod of a release at a time (postgres: init-job at weight -5, then
      // collation-repair-start at weight 1, one CPU each, templates/_postgresjobs.tpl).
      const runHooks = async (set: string[]): Promise<string | undefined> => {
        for (const d of orderedHooks(set)) {
          if (/before-hook-creation/.test(hookPolicy(d))) await remove([d]);
          await apply([d]);
          if (chartName === 'kafka') {
            const pools = kafkaPoolManifests([d], hr);
            if (pools.length) await apply(pools);
          }
          const error = (await runScripts([d])) ?? await waitJobs(hr, hr.metadata.namespace, [d], durationMs(timeout));
          if (error) return error;
        }
        return undefined;
      };
      const preError = await runHooks(pre);
      if (preError) throw new Error(`failed pre-${action}: ${preError}`);
      await remove(pre.filter((d) => /hook-succeeded/.test(hookPolicy(d))));
      await apply(main);
      // Helm's previous manifest, rather than a fresh render with current values,
      // determines which removed resources an upgrade must prune.
      const keep = new Set(main.map((d) => manifestIdentity(d, hr.metadata.namespace)));
      await remove((inventories.get(key) ?? []).filter((d) => !keep.has(manifestIdentity(d, hr.metadata.namespace)) && !keepsResource(d)));
      inventories.set(key, main);
      if (chartName === 'postgres') await pruneTemplates(hr, main);
      // Post hooks, as helm runs them: the previous run's objects go first
      // (before-hook-creation), the Jobs run to completion, and the objects
      // whose policy says hook-succeeded are deleted, their pods with them.
      // kstatus wait (helm-controller runs Helm actions with wait): after the manifests are applied and
      // before the post hooks run, every applied object that has a Ready condition must report True.
      // Here: the CloudNativePG Cluster and the KubeVirt VirtualMachine, the kinds whose emulators write Ready. A Cluster counts as ready once its instances run with its current resources:
      // during a rolling update CloudNativePG reports the cluster as upgrading, so the post-upgrade hooks of
      // transcript 10 met the grown instances (collation-repair-start refused after the rollout).
      /** The instances of a CloudNativePG Cluster all run, Ready, with the Cluster's current resources. */
      const rolledOut = async (c: Obj | undefined): Promise<boolean> => {
        if (!c) return false;
        const pods: Obj[] = (await kube.get(`/api/v1/namespaces/${c.metadata.namespace}/pods?labelSelector=${encodeURIComponent(`cnpg.io/cluster=${c.metadata.name},cnpg.io/podRole=instance`)}`)).items ?? [];
        // The API server sorts a pod's resource lists and canonicalizes quantities; a Cluster keeps them as written.
        // Only what the Cluster asks for is compared: a LimitRange may add defaults to the pod.
        const want: Obj = c.spec?.resources ?? {};
        const matches = (r: Obj | undefined) => ['limits', 'requests'].every((k) => Object.entries(want[k] ?? {}).every(([n, q]) => milliOf(r?.[k]?.[n]) === milliOf(q)));
        const live = pods.filter((p) => !p.metadata.deletionTimestamp && (p.status?.conditions ?? []).some((x: Obj) => x.type === 'Ready' && x.status === 'True'));
        return live.length >= (c.spec?.instances ?? 1) && live.every((p) => matches(p.spec?.containers?.[0]?.resources));
      };
      // A DataVolume does not hold the release: on the stand a VMDisk in the class `local`, whose
      // claim LINSTOR never provisions and whose DataVolume shows no phase, reported READY True nine
      // minutes after the order (stand-c2-2026-12-30/12-vm-local-disk.txt). Its release is therefore
      // installed at once, and a disk deleted while its import waits is uninstalled at once too.
      const waitReady = async () => {
        const plural: Record<string, string> = { Cluster: 'clusters', VirtualMachine: 'virtualmachines' };
        const waitFor = main.map((d) => ({ apiVersion: /^apiVersion:\s*(\S+)/m.exec(d)?.[1] ?? '', kind: /^kind:\s*(\S+)/m.exec(d)?.[1] ?? '', name: metadataField(d, 'name') ?? '' }))
          .filter((o) => (o.kind === 'Cluster' && o.apiVersion.startsWith('postgresql.cnpg.io')) || (o.kind === 'VirtualMachine' && o.apiVersion.startsWith('kubevirt.io')));
        const deadline = Date.now() + durationMs(timeout);
        for (const o of waitFor) {
          for (;;) {
            if (cancelled(hr)) throw new Error('release reconciliation cancelled');
            const cur = await kube.getOr(apiPath(o.apiVersion, plural[o.kind], hr.metadata.namespace, o.name));
            // A deliberately halted VM has no ready VMI; its Helm action is complete.
            if (o.kind === 'VirtualMachine' && ['Halted', 'Manual'].includes(cur?.spec?.runStrategy)) break;
            const rolled = o.kind !== 'Cluster' || await rolledOut(cur);
            if (rolled && (cur?.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True')) break;
            if (Date.now() > deadline) throw new Error(`timed out waiting for ${o.kind}/${o.name}`);
            await new Promise((r) => setTimeout(r, 1000));
          }
        }
      };
      await waitReady();
      // A tenant's new SeaweedFS: helm-controller waits for the store's own release, whose pods took
      // minutes on the v1.8.0 stand (workshop-labs-2026-12-24/02 B2: HelmRelease seaweedfs Ready at
      // +247 s). The tab starts them in seconds, so the install holds until the store has been up for
      // STORE_START_MS; the COSI driver provisions buckets from then on (apps/bucket.ts).
      if (chartName === 'seaweedfs' && action === 'install') {
        while (!cancelled(hr) && Date.now() - started < STORE_START_MS) await new Promise((r) => setTimeout(r, 1000));
      }
      const hookError = await runHooks(post);
      if (hookError) {
        // The release fails as helm fails it: the hook objects stay for inspection, the history entry says failed.
        const failed = failedRelease({ action, ns: hr.metadata.namespace, name: hr.metadata.name, chart: `${realChart}@${version}`, phase: `post-${action}`, error: hookError, gen, previous: hr.status?.history?.[0] });
        conds = setCondition(conds, failed.released);
        conds = setCondition(conds, failed.ready);
        conds = conds.filter((c) => c.type !== 'Reconciling');
        await status(hr, { conditions: conds, observedGeneration: gen, history: [failed.history, ...(hr.status?.history ?? [])].slice(0, 5), failures: (hr.status?.failures ?? 0) + 1, [action === 'install' ? 'installFailures' : 'upgradeFailures']: ((action === 'install' ? hr.status?.installFailures : hr.status?.upgradeFailures) ?? 0) + 1 });
        onLog(`${key}: ${failed.ready.message}`);
        await helmEvent(kube, hr, failed.ready.reason, failed.ready.message);
        return;
      }
      await remove(post.filter((d) => /hook-succeeded/.test(hookPolicy(d))));
      if (skipped.length) onLog(`${key}: skipped ${skipped.length} objects whose kinds the tab does not serve`);

      const deployed = now();
      const history = [{ action, apiVersion: 'v2', chartName: realChart, chartVersion: version, appVersion: chart.appVersion ?? '', configDigest: `sha256:${'0'.repeat(64)}`, digest: `sha256:${'0'.repeat(64)}`, firstDeployed: hr.status?.history?.[0]?.firstDeployed ?? deployed, lastDeployed: deployed, name: hr.metadata.name, namespace: hr.metadata.namespace, status: 'deployed', version: (hr.status?.history?.[0]?.version ?? 0) + 1 }];
      const done = `Helm ${action} succeeded for release ${hr.metadata.namespace}/${hr.metadata.name}.v${history[0].version} with chart ${realChart}@${version}`;
      conds = setCondition(conds, { type: 'Released', status: 'True', reason: action === 'install' ? 'InstallSucceeded' : 'UpgradeSucceeded', message: done, observedGeneration: gen });
      await status(hr, { conditions: conds, history });

      await waitReady();
      conds = setCondition(conds, { type: 'Ready', status: 'True', reason: action === 'install' ? 'InstallSucceeded' : 'UpgradeSucceeded', message: done, observedGeneration: gen });
      conds = conds.filter((c) => c.type !== 'Reconciling');
      const forced = hr.metadata.annotations?.['reconcile.fluxcd.io/forceAt'];
      await status(hr, { conditions: conds, observedGeneration: gen, history, lastAppliedRevision: version, ...(forced ? { lastHandledForceAt: forced, lastHandledReconcileAt: forced } : {}) });
      onLog(`${key}: ${done}`);
      await helmEvent(kube, hr, action === 'install' ? 'InstallSucceeded' : 'UpgradeSucceeded', done);
      succeeded = true;
    } catch (e) {
      onLog(`${key}: ${String(e)}`);
      // Flux helm-controller reports a failed Helm action through the Released
      // and Ready conditions, so apps.cozystack.io shows the chart's error
      // instead of an endless Progressing (E1 and E5).
      const current = await kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name));
      if (current && !current.metadata.deletionTimestamp) {
        const reason = hr.status?.history?.length ? 'UpgradeFailed' : 'InstallFailed';
        const message = `${failedAs}${e instanceof Error ? e.message : String(e)}`;
        let conditions = setCondition(current.status?.conditions, { type: 'Released', status: 'False', reason, message, observedGeneration: gen });
        conditions = setCondition(conditions, { type: 'Ready', status: 'False', reason, message, observedGeneration: gen }).filter((c) => c.type !== 'Reconciling');
        await status(hr, { conditions, observedGeneration: gen, lastAttemptedGeneration: gen }).catch(() => {});
        if (!/release reconciliation cancelled/.test(message)) await helmEvent(kube, hr, reason, message);
      }
    } finally {
      if (succeeded) failures.delete(key);
      else if (!hr.metadata.deletionTimestamp) failures.set(key, { gen, count: (failures.get(key)?.gen === gen ? failures.get(key)!.count : 0) + 1 });
      release(hr);
    }
  };

  // helm uninstall: the rendered objects go, then the finalizer.
  const uninstall = async (hr: Obj) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    if (!(hr.metadata.finalizers ?? []).includes(FINALIZER)) return;
    busy.add(key);
    try {
      await ensureExtraCharts(bundle, hr).catch((e) => onLog(`${key}: extra charts: ${String(e)}`));
      const name = chartFor(hr, bundle);
      if (!name && isComponent(hr)) await uninstallComponent(hr);
      if (name) {
        // helm uninstall deletes what the stored release manifest lists and never renders the chart again.
        // A release whose install failed in rendering (kubernetes-nodes refuses a pool whose name lacks
        // the cluster's prefix with `fail`) has nothing installed: rendering it again here threw the same
        // error, the finalizer stayed, and the deleted KubernetesNodes was listed for hours (review round
        // 24.12.2026, r05-c ПРА-6/1). The tab keeps the manifest in memory; after a reload it renders the
        // chart, and a chart that no longer renders leaves nothing to delete.
        const objs = inventories.get(key) ?? (await releaseDocs(hr, name).catch((e) => { onLog(`${key}: uninstall: nothing rendered (${String(e)})`); return [] as string[]; })).filter((d) => !isHook(d));
        // A tenant goes with its namespace; other releases delete their objects namespace by namespace.
        const own = (/^tenant/.test(name) ? objs.filter((d) => /^kind:\s*Namespace\s*$/m.test(d)) : objs).filter((d) => !keepsResource(d));
        const groups = new Map<string, string[]>();
        for (const d of own) {
          const ns = metadataField(d, 'namespace') ?? hr.metadata.namespace;
          groups.set(ns, [...(groups.get(ns) ?? []), d]);
        }
        for (const [ns, group] of groups) {
          const result = await kubectl(['delete', '--ignore-not-found', '--wait=false', '-n', ns, '-f', '-'], group.join('\n---\n'));
          if (result.code && !/no matches for kind/.test(result.stderr)) throw new Error(result.stderr || result.stdout);
        }
      }
      // helm-controller internal/reconcile/uninstall.go success(): Normal UninstallSucceeded on the
      // HelmRelease, "Helm uninstall succeeded for release <ns>/<name>.v<N> with chart <chart>@<version>",
      // recorded before the finalizer goes (personas C1 round 2: no event showed the application's removal).
      const last = hr.status?.history?.[0];
      if (last) await helmEvent(kube, hr, 'UninstallSucceeded', `Helm uninstall succeeded for release ${hr.metadata.namespace}/${hr.metadata.name}.v${last.version} with chart ${last.chartName}@${last.chartVersion}`);
      await kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name), { metadata: { finalizers: (hr.metadata.finalizers ?? []).filter((f: string) => f !== FINALIZER) } });
      inventories.delete(key);
      onLog(`${key}: uninstalled`);
    } catch (e) {
      onLog(`${key}: uninstall: ${String(e)}`);
    } finally {
      release(hr);
    }
  };

  const stop = kube.informer('/apis/helm.toolkit.fluxcd.io/v2/helmreleases', (type, hr) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    if (type === 'DELETED') { releases.delete(key); attempted.delete(key); failures.delete(key); }
    else {
      releases.set(key, hr);
      // Flux 2.x: forceAt equal to requestedAt forces a Helm upgrade (re-render) once.
      const forceAt = hr.metadata.annotations?.['reconcile.fluxcd.io/forceAt'];
      const forced = !!forceAt && forceAt === hr.metadata.annotations?.['reconcile.fluxcd.io/requestedAt'] && forceAt !== hr.status?.lastHandledForceAt;
      void reconcile(hr, forced);
    }
  });
  // Flux retries failed releases and watches valuesFrom sources (golden 10).
  const sources = new Map<string, string>();
  const watchValues = (kind: string, plural: string) => kube.informer(apiPath('v1', plural), (event, source) => {
    const key = `${kind}/${source.metadata.namespace}/${source.metadata.name}`;
    const digest = JSON.stringify(event === 'DELETED' ? null : source.data);
    if (sources.get(key) === digest) return;
    sources.set(key, digest);
    for (const hr of releases.values()) if (hr.metadata.namespace === source.metadata.namespace && hr.spec?.valuesFrom?.some((ref: Obj) => ref.kind === kind && ref.name === source.metadata.name)) void reconcile(hr, true);
  });
  const stopSecrets = watchValues('Secret', 'secrets'), stopConfigMaps = watchValues('ConfigMap', 'configmaps');
  const retry = setInterval(() => { for (const hr of releases.values()) void reconcile(hr); }, 5000);
  return { stop() { stopped = true; pending.clear(); stop(); stopSecrets(); stopConfigMaps(); clearInterval(retry); } };
}

/**
 * helm-controller checkDependencies (Flux 2.x): the first dependsOn release
 * that is missing, has not observed its generation or is not Ready, as the
 * message Flux puts into Ready=False (golden 06: «dependency
 * 'cozy-cilium/cilium' is not ready»); undefined when all are ready.
 */
export function dependencyBlock(hr: Obj, releases: Map<string, Obj>): string | undefined {
  for (const d of hr.spec?.dependsOn ?? []) {
    const ns = d.namespace || hr.metadata.namespace;
    const dep = releases.get(`${ns}/${d.name}`);
    if (!dep) return `unable to get '${ns}/${d.name}' dependency: helmreleases.helm.toolkit.fluxcd.io "${d.name}" not found`;
    const ready = (dep.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
    if ((dep.metadata.generation ?? 1) !== dep.status?.observedGeneration || !ready) return `dependency '${ns}/${d.name}' is not ready`;
  }
  return undefined;
}

/** Where a hook Job stands, as helm's wait reads it: its Complete or Failed condition. */
export function hookJobResult(job: Obj | undefined, name: string): { done: boolean; error?: string } {
  // A Job deleted meanwhile (ttlSecondsAfterFinished) has finished; helm no longer sees it.
  if (!job) return { done: true };
  const conds: Obj[] = job.status?.conditions ?? [];
  const failed = conds.find((c) => c.type === 'Failed' && c.status === 'True');
  if (failed) return { done: true, error: `job ${name} failed: ${failed.reason ?? 'BackoffLimitExceeded'}` };
  if (conds.some((c) => c.type === 'Complete' && c.status === 'True')) return { done: true };
  return { done: false };
}

/** A Flux duration (10m0s, 5m, 300s) in ms. */
/**
 * The error Helm reports when the API server refuses an object of a release, from what `kubectl apply` printed.
 * The tab registers no CRDs of the monitoring operators, so kubectl also prints «no matches for kind» for objects
 * such as the VMServiceScrape every Redis release renders (v1.8.0 packages/apps/redis/templates/servicescrape.yaml).
 * A real platform has those CRDs: victoria-metrics-operator is a default package of the system bundle
 * (packages/core/platform/templates/bundles/system.yaml:420), so Helm applies them and reports only the refusal.
 * Those lines are dropped, and the refusal reads as Helm words it, without kubectl's «Error from server (Invalid): »:
 * golden stand-c2-2026-12-30/09-redis-backup-plan-tls.txt:173 (TLS turned on for a running Redis) shows
 * «Helm upgrade failed for release …: RedisFailover.databases.spotahome.com "redis-tokens" is invalid: spec: …».
 */
export function helmApplyError(out: string): string {
  // kubectl prints several errors of one apply as one aggregate, «[error one, error two]», which may span lines.
  let text = out.trim().replace(/^error: /, '');
  if (text.startsWith('[') && text.endsWith(']')) text = text.slice(1, -1);
  return text
    .split(/\n|, (?=Error from server|error when|resource mapping not found|unable to recognize|no matches for kind)/)
    .map((l) => l.replace(/^error: /, ''))
    .filter((l) => l.trim() && !/no matches for kind|ensure CRDs are installed/.test(l))
    .map((l) => l.replace(/^Error from server(?: \([A-Za-z]+\))?: (?:error when (?:creating|applying patch|patching|replacing) [^:]*: )?/, ''))
    .join('\n')
    .trim();
}

/**
 * The event helm-controller records on the HelmRelease for the outcome of a
 * Helm action (goldens 03-postgres.txt, 08-quota.txt, 10-change-and-events.txt):
 * Normal InstallSucceeded/UpgradeSucceeded with the Ready message, Warning
 * InstallFailed/UpgradeFailed with the first line of the error and "...".
 */
export async function helmEvent(kube: Kube, hr: Obj, reason: string, message: string): Promise<void> {
  const failed = /Failed$/.test(reason);
  const at = now();
  const ns = hr.metadata.namespace;
  await kube.create(apiPath('v1', 'events', ns), {
    apiVersion: 'v1', kind: 'Event',
    metadata: { name: `${hr.metadata.name}.${(Date.now() * 1000 + Math.floor(Math.random() * 1000)).toString(16)}`, namespace: ns },
    involvedObject: { apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', name: hr.metadata.name, namespace: ns, uid: hr.metadata.uid },
    type: failed ? 'Warning' : 'Normal', reason, message: failed ? `${message.split('\n')[0]}...` : message,
    source: { component: 'helm-controller' }, reportingComponent: 'helm-controller', firstTimestamp: at, lastTimestamp: at, count: 1,
  }).catch(() => {});
}

export function durationMs(d: string): number {
  let ms = 0;
  for (const [, n, u] of d.matchAll(/(\d+(?:\.\d+)?)(h|ms|m|s)/g)) ms += Number(n) * ({ h: 3_600_000, m: 60_000, s: 1000, ms: 1 } as Record<string, number>)[u];
  return ms || 600_000;
}

/**
 * The conditions and history entry helm-controller v1.5 writes when a hook
 * phase fails: Released=False and Ready=False with InstallFailed or
 * UpgradeFailed, and the message "Helm <action> failed for release
 * <ns>/<name> with chart <chart>@<version>: failed <phase>: <error>".
 */
export function failedRelease(o: { action: 'install' | 'upgrade'; ns: string; name: string; chart: string; phase: string; error: string; gen: number; previous?: Obj }): { released: HelmCondition; ready: HelmCondition; history: Obj } {
  const reason = o.action === 'install' ? 'InstallFailed' : 'UpgradeFailed';
  const message = `Helm ${o.action} failed for release ${o.ns}/${o.name} with chart ${o.chart}: failed ${o.phase}: 1 error occurred:\n\t* ${o.error}`;
  const t = now();
  const [chartName, chartVersion] = o.chart.split('@');
  return {
    released: { type: 'Released', status: 'False', reason, message, observedGeneration: o.gen },
    ready: { type: 'Ready', status: 'False', reason, message, observedGeneration: o.gen },
    // configDigest and digest are required by the HelmRelease CRD's status.history schema (helm-controller v1.5
    // api/v2 snapshot types): without them the API refused the whole status update with 422, the failure was
    // never recorded, and the release was retried as if nothing had happened.
    history: { action: o.action, apiVersion: 'v2', chartName, chartVersion, configDigest: `sha256:${'0'.repeat(64)}`, digest: `sha256:${'0'.repeat(64)}`, firstDeployed: o.previous?.firstDeployed ?? t, lastDeployed: t, name: o.name, namespace: o.ns, status: 'failed', version: (o.previous?.version ?? 0) + 1 },
  };
}

/** A condition as helm-controller writes it. */
export interface HelmCondition { type: string; status: string; reason: string; message: string; observedGeneration?: number }
