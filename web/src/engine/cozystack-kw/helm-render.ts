// Helm 3 chartutil values precedence: ordered valuesFrom, then inline values.
import { parse, stringify } from 'yaml';
import { apiPath, type Kube, type Obj } from './client';
import type { Bundle, BundleChart } from './helm';
import type { CozyWasm } from './gowasm';
import { quantityBytes } from './tenant';

export function mergeValues(base: Obj, overlay: Obj): Obj {
  const out = { ...base };
  for (const [key, value] of Object.entries(overlay)) {
    out[key] = value && typeof value === 'object' && !Array.isArray(value)
      ? mergeValues(out[key] && typeof out[key] === 'object' && !Array.isArray(out[key]) ? out[key] : {}, value)
      : value;
  }
  return out;
}

export async function helmValues(kube: Kube, hr: Obj, defaults: Obj = {}): Promise<Obj> {
  let values = structuredClone(defaults);
  for (const ref of hr.spec?.valuesFrom ?? []) {
    const obj = await kube.getOr(apiPath('v1', ref.kind === 'ConfigMap' ? 'configmaps' : 'secrets', hr.metadata.namespace, ref.name));
    if (!obj) {
      if (ref.optional) continue;
      throw new Error(`${ref.kind}/${ref.name} not found`);
    }
    const raw = obj.data?.[ref.valuesKey ?? 'values.yaml'];
    if (raw === undefined) throw new Error(`${ref.kind}/${ref.name}: values key not found`);
    const text = ref.kind === 'ConfigMap' ? raw : atob(raw);
    if (ref.targetPath) {
      const parts = String(ref.targetPath).split('.');
      let target = values;
      for (const part of parts.slice(0, -1)) target = target[part] ??= {};
      target[parts.at(-1)!] = parse(text);
    } else values = mergeValues(values, parse(text) ?? {});
  }
  return mergeValues(values, hr.spec?.values ?? {});
}

const revisions = new WeakMap<BundleChart, Promise<string | undefined>>();
/**
 * The chart's version as helm-controller sees it in 1.8.0: the placeholder
 * 0.0.0 of Chart.yaml with the digest of the chart's artifact, 0.0.0+<12 hex>
 * (goldens 03-postgres.txt `postgres@0.0.0+746fab0ad290`, the WorkloadMonitor
 * VERSION `0.0.0+746fab0ad290`). The bundle records the digests the goldens
 * show; for a chart the goldens never printed, the digest is the SHA-256 of
 * the chart's files, in the same format.
 */
export function chartRevision(chart: BundleChart): Promise<string | undefined> {
  if (chart.version) return Promise.resolve(chart.version);
  if (!chart.files) return Promise.resolve(undefined);
  let r = revisions.get(chart);
  if (!r) {
    const text = Object.keys(chart.files).sort().map((k) => `${k}\0${chart.files![k]}\0`).join('');
    r = crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
      .then((d) => `0.0.0+${[...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12)}`);
    revisions.set(chart, r);
  }
  return r;
}

/** The chart's files with Chart.yaml at the release's version, so that `.Chart.Version` renders as helm-controller has it. */
async function filesAt(chart: BundleChart): Promise<Record<string, string> | undefined> {
  const version = await chartRevision(chart);
  const yaml = chart.files?.['Chart.yaml'];
  if (!version || !yaml) return chart.files;
  return { ...chart.files, 'Chart.yaml': btoa(atob(yaml).replace(/^version:.*$/m, `version: ${version}`)) };
}

/**
 * A release's values with the platform's sign-in setting of the tab. It is
 * applied after valuesFrom, since the platform's values Secrets carry a
 * `_cluster` block of their own. The platform of the courses signs people in
 * through Keycloak (authentication.oidc.enabled), so `_cluster.oidc-enabled`
 * is "true" whatever the published bundle carries: with it the info chart
 * does not create the token Secret `tenant-<name>` of the service account
 * bound to cozy:tenant (packages/extra/info/templates/serviceaccount.yaml:1-2),
 * and tenantsecrets lists only the tenant kubeconfig and the applications'
 * secrets. The other charts that read the flag render nothing more with it
 * in the tab: the tenant chart's KeycloakRealmGroup needs the Keycloak
 * operator's API (apps/tenant/templates/keycloakgroups.yaml), and the
 * Kubernetes chart's Keycloak client needs oidc.mode System (default None).
 */
export function platformValues(values: Obj = {}): Obj {
  return mergeValues(values, { _cluster: { 'oidc-enabled': 'true' } });
}

export async function renderChart(kube: Kube, hr: Obj, chart: BundleChart, bundle: Bundle): Promise<string> {
  const api = (globalThis as typeof globalThis & { cozyWasm?: CozyWasm }).cozyWasm;
  if (!api?.renderChart) throw new Error('cozy.wasm does not provide the Helm renderer; rebuild the platform assets');
  return api.renderChart(JSON.stringify({
    files: await filesAt(chart), values: platformValues(await helmValues(kube, hr, bundle.defaultValues)),
    name: hr.spec?.releaseName ?? hr.metadata.name,
    namespace: hr.spec?.targetNamespace ?? hr.metadata.namespace,
    revision: (hr.status?.history?.[0]?.version ?? 0) + 1,
    upgrade: !!hr.status?.history?.length,
  }));
}

/** What the tab applies of the platform chart: the platform's Packages and PackageSources. */
export const PLATFORM_KINDS = new Set(['Package', 'PackageSource']);

/**
 * The platform chart rendered for the HelmRelease cozy-system/cozystack-platform:
 * the chart's values.yaml, the variant's values files named by the operator's
 * annotation (values-isp-full.yaml) and the Package's values, in that order.
 * Of what the chart renders the tab applies the Packages and PackageSources
 * (templates/bundles, templates/sources.yaml); the migration hook, the
 * deletion protection policy and the version ConfigMap belong to other parts
 * of the emulation.
 */
export async function renderPlatform(hr: Obj, chart: BundleChart): Promise<string[]> {
  const api = (globalThis as typeof globalThis & { cozyWasm?: CozyWasm }).cozyWasm;
  if (!api?.renderChart) throw new Error('cozy.wasm does not provide the Helm renderer; rebuild the platform assets');
  const files = chart.files ?? {};
  let values: Obj = {};
  for (const f of String(hr.metadata.annotations?.['cozyhr.cozystack.io/values-files'] ?? '').split(',').map((x) => x.trim()).filter((x) => x && x !== 'values.yaml')) {
    if (files[f]) values = mergeValues(values, parse(new TextDecoder().decode(Uint8Array.from(atob(files[f]), (ch) => ch.charCodeAt(0)))) ?? {});
  }
  values = mergeValues(values, hr.spec?.values ?? {});
  const yaml = await api.renderChart(JSON.stringify({
    files: { ...files, 'Chart.yaml': btoa(atob(files['Chart.yaml']).replace(/^version:.*$/m, `version: ${chart.version ?? '0.0.0'}`)) },
    values, name: 'cozystack-platform', namespace: 'cozy-system',
    revision: (hr.status?.history?.[0]?.version ?? 0) + 1, upgrade: !!hr.status?.history?.length,
  }));
  return yaml.split(/^---\s*$/m).map((d) => d.trim()).filter((d) => PLATFORM_KINDS.has(/^kind:\s*(\S+)/m.exec(d)?.[1] ?? '') && !/^\s+helm\.sh\/hook:/m.test(d));
}

// Helm release annotations are used by cozystack-api to find credentials.
export function releaseAnnotations(doc: string, hr: Obj): string {
  const obj = parse(doc);
  obj.metadata ??= {};
  obj.metadata.annotations = { ...obj.metadata.annotations,
    'meta.helm.sh/release-name': hr.metadata.name,
    'meta.helm.sh/release-namespace': hr.metadata.namespace,
  };
  // kube.wasm's kubectl reads YAML 1.1 (sigs.k8s.io/yaml), where a plain on, off, yes or no is a boolean:
  // write the 1.1 schema so that the chart's quoted strings ("on" of log_lock_waits) stay strings.
  return stringify(obj, { version: '1.1' });
}

export function manifestIdentity(doc: string, namespace: string): string {
  const obj = parse(doc);
  return JSON.stringify([obj.apiVersion, obj.kind, obj.metadata?.namespace ?? namespace, obj.metadata?.name]);
}

/**
 * KubeVirt's VirtualMachine validating webhook (virtualmachine-validator.kubevirt.io,
 * pkg/virt-api/webhooks/validating-webhook/admitters, validateDisks and validateVolumes):
 * two disks or two volumes of one machine must not share a name. The vm-instance chart of
 * Cozystack v1.8.0 names both after the order's disk (disk-<name>), so a disk listed twice
 * in `disks` makes the webhook deny the VirtualMachine and the Helm install fail.
 */
export function validateVirtualMachines(documents: string[]): void {
  for (const document of documents) {
    const obj = parse(document);
    if (obj?.apiVersion !== 'kubevirt.io/v1' || obj.kind !== 'VirtualMachine') continue;
    const spec = obj.spec?.template?.spec ?? {};
    const twice = (items: { name?: string }[] | undefined, path: string) => {
      const seen = new Map<string, number>();
      for (const [i, item] of (items ?? []).entries()) {
        const first = seen.get(item.name ?? '');
        if (first !== undefined) return `${path}[${i}] and ${path}[${first}] must not have the same Name.`;
        seen.set(item.name ?? '', i);
      }
      return undefined;
    };
    const cause = twice(spec.domain?.devices?.disks, 'spec.template.spec.domain.devices.disks') ?? twice(spec.volumes, 'spec.template.spec.volumes');
    if (cause) throw new Error(`admission webhook "virtualmachine-validator.kubevirt.io" denied the request: ${cause}`);
  }
}

/** CNPG 1.30.0 internal/webhook/v1/cluster_webhook.go validateStorageSize. */
export async function validateStorage(kube: Kube, documents: string[], namespace: string): Promise<void> {
  for (const document of documents) {
    const obj = parse(document);
    if (obj.apiVersion !== 'postgresql.cnpg.io/v1' || obj.kind !== 'Cluster') continue;
    const current = await kube.getOr(apiPath(obj.apiVersion, 'clusters', obj.metadata.namespace ?? namespace, obj.metadata.name));
    const old = current?.spec?.storage?.size, next = obj.spec?.storage?.size;
    if (old && next && quantityBytes(next) < quantityBytes(old)) throw new Error(`cannot patch "${obj.metadata.name}" with kind Cluster: admission webhook "vcluster.cnpg.io" denied the request: Cluster.cluster.cnpg.io "${obj.metadata.name}" is invalid: spec.storage: Invalid value: "${next}": can't shrink existing storage from ${old} to ${next}`);
  }
}
