// The helm-controller emulator (option 3b of the plan): it watches Flux
// HelmReleases, takes the chart rendered once with real helm at build time
// (tools/cozy-wasm/bundle.mjs), substitutes the release's name, namespace and
// the values a lesson changes, applies the objects with server-side apply
// and writes the conditions helm-controller v1.5 writes: Ready=Unknown while
// it works, Released=True after the install, Ready=True once every applied
// object with a Ready condition reports it (helm-controller's kstatus wait).
//
// Not modelled: charts other than the bundled ones (their releases stay
// Ready=False with a message saying so), upgrades that change values other
// than the substituted ones, pre-delete hooks, release Secrets.

import { apiPath, Kube, now, setCondition, type Obj } from './client';
import { parseNamespaceValues, tenantNamespace, tenantObjects } from './tenant';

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
  prefix: string;
  manifest: string;
  subst?: ChartSubst[];
  /** The chart's name, and its version as helm-controller reports it (0.0.0+<digest>). */
  chart?: string;
  version?: string;
  appVersion?: string;
}
export interface Bundle {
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
const docs = (t: string) => t.split(/^---\s*$/m).map((d) => d.trim()).filter((d) => /^kind:/m.test(d));
const isHook = (d: string) => /^\s+helm\.sh\/hook:\s*(\S+)/m.exec(d)?.[1];

/** Which bundled chart a HelmRelease installs. */
export function chartFor(hr: Obj, bundle: Bundle): string | undefined {
  if (hr.metadata.name === 'tenant-root' && hr.metadata.namespace === 'tenant-root') return 'tenant-root';
  if (hr.metadata.name === 'info' && bundle.charts.info && /-info-application-/.test(hr.spec?.chartRef?.name ?? '')) return 'info';
  const ref: string = hr.spec?.chartRef?.name ?? '';
  const m = /^cozystack-([a-z0-9-]+?)-application-[a-z0-9]+-[a-z0-9-]+$/.exec(ref);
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
  return m
    .replaceAll(`tenant-${tokens.namespace}-${tokens.name}`, tenantNamespace(name, ns))
    .replaceAll(`tenant-${tokens.namespace}`, ns)
    .replaceAll(tokens.namespace, ns)
    .replaceAll(tokens.name, name)
    .replaceAll(tokens.size, String(v.size ?? '10Gi'))
    .replaceAll(tokens.replicas, String(v.replicas ?? 2));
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

export interface HelmEmulator { stop(): void }

export function startHelmEmulator(kube: Kube, kubectl: Kubectl, bundle: Bundle, chartVersion: string, onLog: (s: string) => void = () => {}): HelmEmulator {
  const busy = new Set<string>();
  // The release's documents. A tenant's namespace, values Secret and quota
  // depend on the parent (its cozystack-values Secret, as the HelmRelease's
  // valuesFrom hands it to the chart) and are written by tenant.ts.
  const releaseDocs = async (hr: Obj, chartName: string): Promise<string[]> => {
    const all = docs(renderRelease(hr, bundle.charts[chartName], bundle.tokens));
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
  const status = (hr: Obj, patch: Obj) => kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name, 'status'), { status: patch });

  const reconcile = async (hr: Obj) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    const gen: number = hr.metadata.generation ?? 1;
    if (busy.has(key)) return;
    if (hr.metadata.deletionTimestamp) {
      await uninstall(hr);
      return;
    }
    if (hr.status?.observedGeneration === gen && (hr.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status !== 'Unknown')) return;
    busy.add(key);
    try {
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
      const version = chart.version ?? chartVersion;
      const action = (hr.status?.history ?? []).length ? 'upgrade' : 'install';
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
      const rendered = (await releaseDocs(hr, chartName)).map((d) => withLabels(d, /^kind:\s*Namespace\s*$/m.test(d) ? nsLabels : labels));
      const main = rendered.filter((d) => !isHook(d));
      const post = rendered.filter((d) => /post-(install|upgrade)/.test(isHook(d) ?? ''));
      const skipped: string[] = [];
      const apply = async (set: string[]) => {
        // Like helm, objects without a namespace go to the release's; some name another one.
        const groups = new Map<string, string[]>();
        for (const d of set) {
          const ns = metadataField(d, 'namespace') ?? hr.metadata.namespace;
          groups.set(ns, [...(groups.get(ns) ?? []), d]);
        }
        for (const [ns, group] of groups) {
          const r = await kubectl(['apply', '--server-side', '--force-conflicts', '--field-manager=helm-controller', '-n', ns, '-f', '-'], group.join('\n---\n'));
          for (const line of (r.stderr ?? '').split('\n')) {
            if (/no matches for kind|ensure CRDs are installed/.test(line)) skipped.push(line.replace(/^error: /, '').trim());
            else if (line.trim()) onLog(`${key}: ${line}`);
          }
        }
      };
      await apply(main);
      await apply(post);
      if (skipped.length) onLog(`${key}: skipped ${skipped.length} objects whose kinds the tab does not serve`);

      const deployed = now();
      const history = [{ action, apiVersion: 'v2', chartName: realChart, chartVersion: version, appVersion: chart.appVersion ?? '', configDigest: `sha256:${'0'.repeat(64)}`, digest: `sha256:${'0'.repeat(64)}`, firstDeployed: hr.status?.history?.[0]?.firstDeployed ?? deployed, lastDeployed: deployed, name: hr.metadata.name, namespace: hr.metadata.namespace, status: 'deployed', version: (hr.status?.history?.[0]?.version ?? 0) + 1 }];
      const done = `Helm ${action} succeeded for release ${hr.metadata.namespace}/${hr.metadata.name}.v${history[0].version} with chart ${realChart}@${version}`;
      conds = setCondition(conds, { type: 'Released', status: 'True', reason: action === 'install' ? 'InstallSucceeded' : 'UpgradeSucceeded', message: done, observedGeneration: gen });
      await status(hr, { conditions: conds, history });

      // kstatus wait: every applied object that has a Ready condition must report True.
      // Here: the CloudNativePG Cluster, the CDI DataVolume and the KubeVirt VirtualMachine, the kinds whose emulators write Ready.
      const plural: Record<string, string> = { Cluster: 'clusters', DataVolume: 'datavolumes', VirtualMachine: 'virtualmachines' };
      const waitFor = main.map((d) => ({ apiVersion: /^apiVersion:\s*(\S+)/m.exec(d)?.[1] ?? '', kind: /^kind:\s*(\S+)/m.exec(d)?.[1] ?? '', name: metadataField(d, 'name') ?? '' }))
        .filter((o) => (o.kind === 'Cluster' && o.apiVersion.startsWith('postgresql.cnpg.io')) || (o.kind === 'DataVolume' && o.apiVersion.startsWith('cdi.kubevirt.io')) || (o.kind === 'VirtualMachine' && o.apiVersion.startsWith('kubevirt.io')));
      const deadline = Date.now() + 10 * 60_000;
      for (const o of waitFor) {
        for (;;) {
          const cur = await kube.getOr(apiPath(o.apiVersion, plural[o.kind], hr.metadata.namespace, o.name));
          if ((cur?.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True')) break;
          if (Date.now() > deadline) throw new Error(`timed out waiting for ${o.kind}/${o.name}`);
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
      conds = setCondition(conds, { type: 'Ready', status: 'True', reason: action === 'install' ? 'InstallSucceeded' : 'UpgradeSucceeded', message: done, observedGeneration: gen });
      conds = conds.filter((c) => c.type !== 'Reconciling');
      await status(hr, { conditions: conds, observedGeneration: gen, history, lastAppliedRevision: version });
      onLog(`${key}: ${done}`);
    } catch (e) {
      onLog(`${key}: ${String(e)}`);
    } finally {
      busy.delete(key);
    }
  };

  // helm uninstall: the rendered objects go, then the finalizer.
  const uninstall = async (hr: Obj) => {
    const key = `${hr.metadata.namespace}/${hr.metadata.name}`;
    if (!(hr.metadata.finalizers ?? []).includes(FINALIZER)) return;
    busy.add(key);
    try {
      const name = chartFor(hr, bundle);
      if (name) {
        const objs = (await releaseDocs(hr, name)).filter((d) => !isHook(d));
        // A tenant goes with its namespace; other releases delete their objects namespace by namespace.
        const own = /^tenant/.test(name) ? objs.filter((d) => /^kind:\s*Namespace\s*$/m.test(d)) : objs;
        const groups = new Map<string, string[]>();
        for (const d of own) {
          const ns = metadataField(d, 'namespace') ?? hr.metadata.namespace;
          groups.set(ns, [...(groups.get(ns) ?? []), d]);
        }
        for (const [ns, group] of groups) await kubectl(['delete', '--ignore-not-found', '--wait=false', '-n', ns, '-f', '-'], group.join('\n---\n'));
      }
      await kube.merge(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', hr.metadata.namespace, hr.metadata.name), { metadata: { finalizers: (hr.metadata.finalizers ?? []).filter((f: string) => f !== FINALIZER) } });
      onLog(`${key}: uninstalled`);
    } catch (e) {
      onLog(`${key}: uninstall: ${String(e)}`);
    } finally {
      busy.delete(key);
    }
  };

  const stop = kube.informer('/apis/helm.toolkit.fluxcd.io/v2/helmreleases', (type, hr) => {
    if (type !== 'DELETED') void reconcile(hr);
  });
  return { stop };
}
