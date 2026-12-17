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
    files: chart.files, values: platformValues(await helmValues(kube, hr, bundle.defaultValues)),
    name: hr.spec?.releaseName ?? hr.metadata.name,
    namespace: hr.spec?.targetNamespace ?? hr.metadata.namespace,
    revision: (hr.status?.history?.[0]?.version ?? 0) + 1,
    upgrade: !!hr.status?.history?.length,
  }));
}

// Helm release annotations are used by cozystack-api to find credentials.
export function releaseAnnotations(doc: string, hr: Obj): string {
  const obj = parse(doc);
  obj.metadata ??= {};
  obj.metadata.annotations = { ...obj.metadata.annotations,
    'meta.helm.sh/release-name': hr.metadata.name,
    'meta.helm.sh/release-namespace': hr.metadata.namespace,
  };
  return stringify(obj);
}

export function manifestIdentity(doc: string, namespace: string): string {
  const obj = parse(doc);
  return JSON.stringify([obj.apiVersion, obj.kind, obj.metadata?.namespace ?? namespace, obj.metadata?.name]);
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
