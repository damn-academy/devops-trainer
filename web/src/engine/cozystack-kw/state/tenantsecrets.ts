// Cozystack 1.8.0 internal/lineagecontrollerwebhook/{webhook,matcher}.go:
// tenantsecrets is a real API projection of Secrets selected by the owning
// ApplicationDefinition. Account Secrets are never projected (postgres-rd).
import { apiPath, type Kube, type Obj } from '../client';
import { registerEmulator } from '../ext';

const PREFIX = 'apps.cozystack.io/application.';
export const TENANT_RESOURCE = 'internal.cozystack.io/tenantresource';
interface App { group: string; kind: string; name: string }
interface Selector {
  resourceNames?: string[] | null;
  matchLabels?: Record<string, string>;
  matchExpressions?: { key: string; operator: string; values?: string[] }[];
}

/** matcher.go renders resourceNames only; label values remain literal. */
export function matchesSecretSelector(secret: Obj, selector: Selector, app: App): boolean {
  const labels = secret.metadata.labels ?? {};
  if (!Object.entries(selector.matchLabels ?? {}).every(([key, value]) => labels[key] === value)) return false;
  if (!(selector.matchExpressions ?? []).every(({ key, operator, values = [] }) => {
    const present = Object.hasOwn(labels, key);
    if (operator === 'In') return present && values.includes(labels[key]);
    if (operator === 'NotIn') return !present || !values.includes(labels[key]);
    if (operator === 'Exists') return present;
    if (operator === 'DoesNotExist') return !present;
    return false;
  })) return false;
  if (selector.resourceNames == null) return true;
  const context: Record<string, string> = { name: app.name, kind: app.kind.toLowerCase(), namespace: secret.metadata.namespace };
  return selector.resourceNames.some((template) => {
    const rendered = template.replace(/{{\s*\.(name|kind|namespace)\s*}}/g, (_, key: string) => context[key]);
    // Release 1.8 selectors use only these field substitutions. Reject an
    // unsupported template rather than accidentally broadening visibility.
    return !rendered.includes('{{') && rendered === secret.metadata.name;
  });
}

export function secretSelected(secret: Obj, definition: Obj, app: App): boolean {
  const rules = definition.spec?.secrets;
  return !!rules && !(rules.exclude ?? []).some((s: Selector) => matchesSecretSelector(secret, s, app))
    && (rules.include ?? []).some((s: Selector) => matchesSecretSelector(secret, s, app));
}

function appLabels(obj: Obj): App | undefined {
  const labels = obj.metadata?.labels ?? {};
  const group = labels[`${PREFIX}group`];
  const kind = labels[`${PREFIX}kind`];
  const name = labels[`${PREFIX}name`];
  return group && kind && name ? { group, kind, name } : undefined;
}

/** Resolve the owner's real API resource, including operator-produced Secrets. */
async function ownerApp(kube: Kube, object: Obj, releases: Obj[], visited = new Set<string>()): Promise<App | undefined> {
  const direct = appLabels(object);
  if (direct) return direct;
  const ns = object.metadata?.namespace;
  const releaseName = object.metadata?.annotations?.['meta.helm.sh/release-name']
    ?? object.metadata?.labels?.['helm.toolkit.fluxcd.io/name'];
  const release = releases.find((r) => r.metadata.namespace === ns && r.metadata.name === releaseName);
  if (release) {
    const app = appLabels(release);
    if (app) return app;
    // pkg/lineage WalkOwnershipGraph: a HelmRelease that maps to no application
    // (bucket-<name>-system, rendered by the bucket chart) is walked further
    // through its own helm.toolkit.fluxcd.io/name label to the release that does.
    const key = `helm.toolkit.fluxcd.io/v2/${ns}/HelmRelease/${release.metadata.name}`;
    if (!visited.has(key) && visited.size < 16) {
      visited.add(key);
      const parent = await ownerApp(kube, release, releases.filter((r) => r !== release), visited);
      if (parent) return parent;
    }
  }
  for (const owner of object.metadata?.ownerReferences ?? []) {
    const key = `${owner.apiVersion}/${ns}/${owner.kind}/${owner.name}`;
    if (visited.has(key) || visited.size >= 16) continue;
    visited.add(key);
    if (owner.apiVersion === 'apps.cozystack.io/v1alpha1') {
      return { group: 'apps.cozystack.io', kind: owner.kind, name: owner.name };
    }
    const releaseOwner = owner.kind === 'HelmRelease' && releases.find((r) => r.metadata.namespace === ns && r.metadata.name === owner.name && (!owner.uid || r.metadata.uid === owner.uid));
    if (releaseOwner) {
      const app = appLabels(releaseOwner);
      if (app) return app;
    }
    const discoveryPath = owner.apiVersion.includes('/') ? `/apis/${owner.apiVersion}` : `/api/${owner.apiVersion}`;
    const discovery = await kube.getOr(discoveryPath);
    const resource = discovery?.resources?.find((r: Obj) => r.kind === owner.kind && !r.name.includes('/'));
    if (!resource) continue;
    const parent = await kube.getOr(apiPath(owner.apiVersion, resource.name, resource.namespaced ? ns : undefined, owner.name));
    if (!parent || (owner.uid && owner.uid !== parent.metadata.uid)) continue;
    const app = await ownerApp(kube, parent, releases, visited);
    if (app) return app;
  }
  return undefined;
}

/** Does not copy data, create secrets, or change RBAC; the real API handles reads. */
export async function reconcileTenantSecrets(kube: Kube, definitions: Obj[]): Promise<void> {
  const [secrets, releases] = await Promise.all([
    kube.get('/api/v1/secrets'), kube.get('/apis/helm.toolkit.fluxcd.io/v2/helmreleases'),
  ]);
  for (const secret of secrets.items ?? []) {
    if (secret.metadata.deletionTimestamp) continue;
    const labels = secret.metadata.labels ?? {};
    // pkg/credentials/account/account.go + postgres-rd: account verifiers are
    // deliberately outside tenantsecrets, even if an app/user label is set.
    if (labels['credentials.cozystack.io/account'] === 'true') {
      if (labels[TENANT_RESOURCE] === 'true') await kube.merge(apiPath('v1', 'secrets', secret.metadata.namespace, secret.metadata.name), { metadata: { labels: { [TENANT_RESOURCE]: 'false' } } });
      continue;
    }
    // webhook.go preserves a chart's explicit denial on CREATE. A later
    // controller verdict has managed-by-cozystack and can be recomputed.
    if (labels[TENANT_RESOURCE] === 'false' && labels['internal.cozystack.io/managed-by-cozystack'] !== 'true') continue;
    const app = await ownerApp(kube, secret, releases.items ?? []);
    if (!app) continue;
    const definition = definitions.find((d) => d.spec?.application?.kind === app.kind && app.group === 'apps.cozystack.io');
    if (!definition) continue;
    const verdict = String(secretSelected(secret, definition, app));
    if (labels[TENANT_RESOURCE] === verdict) continue;
    await kube.merge(apiPath('v1', 'secrets', secret.metadata.namespace, secret.metadata.name), { metadata: { labels: {
      [TENANT_RESOURCE]: verdict, 'internal.cozystack.io/managed-by-cozystack': 'true',
      [`${PREFIX}group`]: app.group, [`${PREFIX}kind`]: app.kind, [`${PREFIX}name`]: app.name,
    } } });
  }
}

registerEmulator('tenantsecrets', ({ client, log, stepMs }) => {
  let definitions: Obj[] | undefined;
  let busy = false;
  let stopped = false;
  // Retain selectors only; ApplicationDefinition OpenAPI schemas are large.
  const stopDefinitions = client.informer('/apis/cozystack.io/v1alpha1/applicationdefinitions', (type, obj) => {
    definitions ??= [];
    definitions = definitions.filter((d) => d.metadata.name !== obj.metadata.name);
    if (type !== 'DELETED') definitions.push({ metadata: { name: obj.metadata.name }, spec: { application: { kind: obj.spec?.application?.kind }, secrets: obj.spec?.secrets } });
  });
  const tick = async () => {
    if (busy || stopped || !definitions) return;
    busy = true;
    try { await reconcileTenantSecrets(client, definitions); }
    catch (e) { if (!stopped) log(`tenantsecrets: ${String(e)}`); }
    finally { busy = false; }
  };
  const timer = setInterval(() => void tick(), stepMs ?? 2000);
  return { name: 'tenantsecrets', stop() { stopped = true; clearInterval(timer); stopDefinitions(); } };
});
