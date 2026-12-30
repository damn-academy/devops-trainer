// What the platform's own components put into the cluster when helm.ts
// installs their releases. The tab carries no charts of the platform's system
// components, so a component release is installed without objects, except:
//
// - a *-rd release carries its kind's ApplicationDefinition (the bundle has
//   every *-rd chart rendered, bundle.definitions); uninstalling the release
//   deletes it, and cozystack-controller then restarts cozystack-api, so the
//   kind leaves apps.cozystack.io (goldens/1.8.0/stand-c2-2026-12-24/
//   07-bundles-disable-enable.txt: within 15 s of `kubectl delete package`).
// - cozy-keycloak/keycloak creates what packages/system/keycloak renders and
//   what matters for the failure the course teaches: the database
//   keycloak-db (a CloudNativePG Cluster with two 20Gi instances and no
//   storage class, templates/db.yaml) and the StatefulSet keycloak with two
//   replicas (templates/sts.yaml). Without a default storage class the
//   database's claim waits («no persistent volumes available for this claim
//   and no storage class is set», from the real PV controller of kube.wasm),
//   the Keycloak pods crash-loop on the startup probe, Helm's kstatus wait
//   fails early on the StatefulSet, and some forty releases wait behind it
//   (golden 06). A default class makes the PV controller assign it to the
//   claim, the volume is provisioned, and the chain completes.

import { parse } from 'yaml';
import { apiPath, Kube, now, type Obj } from './client';
import { registerEmulator } from './ext';
import { KEYCLOAK_CRDS } from './keycloak-crds';
import { defaultImageDataVolumes } from './vm/images';

/** The ApplicationDefinitions of the bundle by the *-rd release that installs them: `nats-rd` → definition `nats`. */
export function definitionsByRelease(definitions: string): Map<string, Obj[]> {
  const out = new Map<string, Obj[]>();
  for (const text of definitions.split(/^---\s*$/m)) {
    if (!/^kind:\s*ApplicationDefinition\s*$/m.test(text)) continue;
    const doc = parse(text) as Obj;
    const release = `${doc.metadata.name}-rd`;
    out.set(release, [...(out.get(release) ?? []), doc]);
  }
  return out;
}

const KEYCLOAK_LABELS = { app: 'keycloak-ha' };

/** A truststore entry of the keycloak values (packages/system/keycloak/values.yaml `truststores`). */
interface Truststore { secretName?: string; configMapName?: string; key?: string }

/**
 * The truststore volumes of templates/sts.yaml (v1.8.0, lines 217–227 and
 * 256–275): entry i mounts its Secret or ConfigMap read-only at
 * /opt/keycloak/conf/truststores/cozystack-<i>, with the one key (ca.crt by
 * default) as its only item. A missing object or key keeps the pod from
 * starting (values.yaml: «Missing objects/keys prevent the pod from starting»).
 */
export function truststoreVolumes(values: Obj | undefined): { volumes: Obj[]; mounts: Obj[] } {
  const stores: Truststore[] = Array.isArray(values?.truststores) ? values!.truststores : [];
  const volumes = stores.map((st, i) => {
    const key = st.key || 'ca.crt';
    const items = [{ key, path: key }];
    return st.secretName !== undefined
      ? { name: `truststore-${i}`, secret: { secretName: st.secretName, items } }
      : { name: `truststore-${i}`, configMap: { name: st.configMapName, items } };
  });
  const mounts = stores.map((_, i) => ({ name: `truststore-${i}`, mountPath: `/opt/keycloak/conf/truststores/cozystack-${i}`, readOnly: true }));
  return { volumes, mounts };
}

/** The objects of packages/system/keycloak (v1.8.0) the tab models, in namespace cozy-keycloak, from the release's values. */
export function keycloakObjects(hr?: Obj): Obj[] {
  const trust = truststoreVolumes(hr?.spec?.values);
  return [
    { apiVersion: 'v1', kind: 'Secret', metadata: { name: 'keycloak-credentials', namespace: 'cozy-keycloak' }, stringData: { username: 'admin', password: Math.random().toString(36).slice(2, 18) } },
    { apiVersion: 'v1', kind: 'Service', metadata: { name: 'keycloak-http', namespace: 'cozy-keycloak' }, spec: { type: 'ClusterIP', ports: [{ name: 'http', port: 8080, protocol: 'TCP' }], selector: KEYCLOAK_LABELS } },
    { apiVersion: 'v1', kind: 'Service', metadata: { name: 'keycloak-headless', namespace: 'cozy-keycloak' }, spec: { type: 'ClusterIP', clusterIP: 'None', selector: KEYCLOAK_LABELS } },
    {
      apiVersion: 'postgresql.cnpg.io/v1', kind: 'Cluster', metadata: { name: 'keycloak-db', namespace: 'cozy-keycloak' },
      spec: { instances: 2, imageName: 'ghcr.io/cloudnative-pg/postgresql:17.12-standard-trixie', storage: { size: '20Gi' }, monitoring: { enablePodMonitor: true }, inheritedMetadata: { labels: { 'policy.cozystack.io/allow-to-apiserver': 'true' } } },
    },
    {
      apiVersion: 'apps/v1', kind: 'StatefulSet', metadata: { name: 'keycloak', namespace: 'cozy-keycloak', labels: KEYCLOAK_LABELS },
      spec: {
        selector: { matchLabels: KEYCLOAK_LABELS }, replicas: 2, serviceName: 'keycloak-headless', podManagementPolicy: 'Parallel', updateStrategy: { type: 'RollingUpdate' },
        template: {
          metadata: { labels: KEYCLOAK_LABELS },
          spec: {
            restartPolicy: 'Always', securityContext: { fsGroup: 1000 },
            containers: [{
              name: 'keycloak', image: 'quay.io/keycloak/keycloak:26.8.2-3',
              ports: [{ name: 'http', containerPort: 8080, protocol: 'TCP' }, { name: 'management', containerPort: 9000, protocol: 'TCP' }],
              startupProbe: { httpGet: { path: '/health/ready', port: 'management' }, failureThreshold: 30, periodSeconds: 10 },
              livenessProbe: { httpGet: { path: '/health/live', port: 'management' } },
              resources: { requests: { cpu: '100m', memory: '500Mi' } },
              ...(trust.mounts.length ? { volumeMounts: trust.mounts } : {}),
            }],
            ...(trust.volumes.length ? { volumes: trust.volumes } : {}),
          },
        },
      },
    },
  ];
}

/**
 * packages/system/keycloak-configure/templates/configure-kk.yaml (v1.8.0), the
 * objects that shape the realm: the ClusterKeycloak keycloak-cozy, the
 * ClusterKeycloakRealm keycloakrealm-cozy of realm `cozy`, the default client
 * scopes `groups` (mapper oidc-group-membership-mapper into the claim
 * `groups`, full.path false) and `kubernetes-client`, the public client
 * `kubernetes` and the group cozystack-cluster-admin. keycloak.ts plays the
 * operator that turns them into the realm (golden 09: «kcadm.sh get clients -r
 * cozy -q clientId=kubernetes» answers publicClient true with the groups scope).
 */
export function keycloakConfigureObjects(): Obj[] {
  const realmRef = { name: 'keycloakrealm-cozy', kind: 'ClusterKeycloakRealm' };
  return [
    { apiVersion: 'v1.edp.epam.com/v1alpha1', kind: 'ClusterKeycloak', metadata: { name: 'keycloak-cozy' }, spec: { secret: 'keycloak-credentials', url: 'http://keycloak-http.cozy-keycloak.svc:8080', insecureSkipVerify: true } },
    { apiVersion: 'v1.edp.epam.com/v1alpha1', kind: 'ClusterKeycloakRealm', metadata: { name: 'keycloakrealm-cozy' }, spec: { realmName: 'cozy', clusterKeycloakRef: 'keycloak-cozy', organizationsEnabled: false, sessions: { ssoSessionSettings: { idleTimeout: 86400, maxLifespan: 604800 } } } },
    { apiVersion: 'v1.edp.epam.com/v1', kind: 'KeycloakClientScope', metadata: { name: 'keycloakclientscope-cozy', namespace: 'cozy-keycloak' }, spec: { name: 'groups', realmRef, description: 'Group Membership', protocol: 'openid-connect', default: true, protocolMappers: [{ name: 'groups', protocol: 'openid-connect', protocolMapper: 'oidc-group-membership-mapper', config: { 'access.token.claim': 'true', 'claim.name': 'groups', 'full.path': 'false', 'id.token.claim': 'true', 'userinfo.token.claim': 'true' } }], attributes: { 'include.in.token.scope': 'true' } } },
    { apiVersion: 'v1.edp.epam.com/v1', kind: 'KeycloakClient', metadata: { name: 'keycloakclient', namespace: 'cozy-keycloak' }, spec: { advancedProtocolMappers: true, clientId: 'kubernetes', defaultClientScopes: ['groups'], name: 'kubernetes', public: true, realmRef, webUrl: 'https://localhost:8000/oauth2/callback', webOrigins: ['/*'], redirectUris: ['http://localhost:18000', 'http://localhost:8000'] } },
    { apiVersion: 'v1.edp.epam.com/v1', kind: 'KeycloakClientScope', metadata: { name: 'kubernetes-client', namespace: 'cozy-keycloak' }, spec: { name: 'kubernetes-client', realmRef, description: 'kubernetes-client', protocol: 'openid-connect', default: true, attributes: { 'include.in.token.scope': 'true' }, protocolMappers: [{ name: 'audience', protocol: 'openid-connect', protocolMapper: 'oidc-audience-mapper', config: { 'included.client.audience': 'kubernetes', 'id.token.claim': 'true', 'access.token.claim': 'true', 'lightweight.claim': 'false', 'introspection.token.claim': 'true' } }] } },
    { apiVersion: 'v1.edp.epam.com/v1', kind: 'KeycloakRealmGroup', metadata: { name: 'cozystack-cluster-admin', namespace: 'cozy-system' }, spec: { name: 'cozystack-cluster-admin', realmRef } },
  ];
}

/**
 * Objects a component release creates, by `<namespace>/<release>`, from the
 * release (its values). The keycloak-operator release brings its CRDs
 * (charts/keycloak-operator/crds); vm-default-images renders a DataVolume in
 * cozy-public for every image of its values (vm/images.ts).
 */
export const COMPONENT_OBJECTS: Record<string, (hr?: Obj) => Obj[]> = {
  'cozy-keycloak/keycloak': (hr) => keycloakObjects(hr),
  'cozy-keycloak/keycloak-operator': () => KEYCLOAK_CRDS.map((c) => structuredClone(c) as Obj),
  'cozy-keycloak/keycloak-configure': keycloakConfigureObjects,
  'cozy-system/vm-default-images': (hr) => defaultImageDataVolumes(hr?.spec?.values ?? {}),
};

const readyCond = (o: Obj | undefined) => (o?.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
const crashing = (p: Obj) => (p.status?.containerStatuses ?? []).some((c: Obj) => c.state?.waiting?.reason === 'CrashLoopBackOff');

/**
 * Helm's kstatus wait over a component's objects: a CloudNativePG Cluster is
 * ready with its Ready condition, a StatefulSet with all replicas ready. A
 * StatefulSet whose pod crash-loops is Failed, and the wait fails early:
 * «failed early due to stalled resources: [StatefulSet/<ns>/<name> status:
 * 'Failed']» (golden 06). Returns the error, or undefined when all are ready.
 */
export async function waitComponent(kube: Kube, objs: Obj[], deadline: number, cancelled: () => boolean): Promise<string | undefined> {
  for (;;) {
    if (cancelled()) return 'release reconciliation cancelled';
    let pending = 0;
    for (const o of objs) {
      if (o.kind === 'Cluster') {
        if (!readyCond(await kube.getOr(apiPath(o.apiVersion, 'clusters', o.metadata.namespace, o.metadata.name)))) pending++;
      } else if (o.kind === 'StatefulSet') {
        const sts = await kube.getOr(apiPath('apps/v1', 'statefulsets', o.metadata.namespace, o.metadata.name));
        const pods: Obj[] = (await kube.get(`/api/v1/namespaces/${o.metadata.namespace}/pods?labelSelector=${encodeURIComponent(Object.entries(o.spec.selector.matchLabels).map(([k, v]) => `${k}=${v}`).join(','))}`)).items ?? [];
        if (pods.some(crashing)) return `failed early due to stalled resources: [StatefulSet/${o.metadata.namespace}/${o.metadata.name} status: 'Failed']`;
        if ((sts?.status?.readyReplicas ?? 0) < (o.spec.replicas ?? 1)) pending++;
      } else if (o.kind === 'DataVolume') {
        // sources/vm-default-images.yaml healthCheckExprs: current when Succeeded, failed when Failed, anything else waits.
        const phase = (await kube.getOr(apiPath(o.apiVersion, 'datavolumes', o.metadata.namespace, o.metadata.name)))?.status?.phase;
        if (phase === 'Failed') return `failed early due to stalled resources: [DataVolume/${o.metadata.namespace}/${o.metadata.name} status: 'Failed']`;
        if (phase !== 'Succeeded') pending++;
      }
    }
    if (!pending) return undefined;
    if (Date.now() > deadline) return 'context deadline exceeded';
    await new Promise((r) => setTimeout(r, 1000));
  }
}

/**
 * The Keycloak pods without their database: the container exits, the
 * kubelet restarts it with a growing back-off, and the startup probe fails
 * (golden 06, events in cozy-keycloak: «Startup probe failed: Get
 * "http://<ip>:9000/health/ready": dial tcp <ip>:9000: connect: connection
 * refused» and «Back-off restarting failed container keycloak in pod
 * keycloak-0_cozy-keycloak(<uid>)»). Once keycloak-db is ready the pods run.
 */
export function keycloakPodStatus(pod: Obj, dbReady: boolean, at: string): Obj {
  const prev = pod.status?.containerStatuses?.[0] ?? { name: 'keycloak', image: 'quay.io/keycloak/keycloak:26.8.2-3' };
  if (dbReady) {
    return { containerStatuses: [{ ...prev, ready: true, started: true, state: { running: { startedAt: at } } }],
      conditions: (pod.status?.conditions ?? []).map((c: Obj) => (c.type === 'Ready' || c.type === 'ContainersReady' ? { ...c, status: 'True', reason: undefined, message: undefined, lastTransitionTime: at } : c)) };
  }
  const restarts = (prev.restartCount ?? 0) + 1;
  return {
    containerStatuses: [{ ...prev, ready: false, started: false, restartCount: restarts,
      lastState: { terminated: { exitCode: 1, reason: 'Error', finishedAt: at } },
      state: { waiting: { reason: 'CrashLoopBackOff', message: `back-off ${Math.min(10 * 2 ** (restarts - 1), 300)}s restarting failed container=keycloak pod=${pod.metadata.name}_${pod.metadata.namespace}(${pod.metadata.uid})` } } }],
    conditions: (pod.status?.conditions ?? []).map((c: Obj) => (c.type === 'Ready' || c.type === 'ContainersReady' ? { ...c, status: 'False', reason: 'ContainersNotReady', message: 'containers with unready status: [keycloak]', lastTransitionTime: c.status === 'False' ? c.lastTransitionTime : at } : c)),
  };
}

async function podEvent(kube: Kube, pod: Obj, type: string, reason: string, message: string): Promise<void> {
  const ns = pod.metadata.namespace;
  const name = `${pod.metadata.name}.${reason.toLowerCase()}`;
  const path = apiPath('v1', 'events', ns, name);
  const at = now();
  const cur = await kube.getOr(path);
  if (cur) { await kube.merge(path, { count: (cur.count ?? 1) + 1, lastTimestamp: at, message }).catch(() => {}); return; }
  await kube.create(apiPath('v1', 'events', ns), { apiVersion: 'v1', kind: 'Event', metadata: { name, namespace: ns }, involvedObject: { apiVersion: 'v1', kind: 'Pod', name: pod.metadata.name, namespace: ns, uid: pod.metadata.uid }, type, reason, message, source: { component: 'kubelet', host: pod.spec?.nodeName }, reportingComponent: 'kubelet', firstTimestamp: at, lastTimestamp: at, count: 1 }).catch(() => {});
}

registerEmulator('keycloak-pods', ({ client, log, stepMs }) => {
  const every = Math.max(1000, (stepMs ?? 1500) * 6);
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const pods: Obj[] = (await client.get(`/api/v1/namespaces/cozy-keycloak/pods?labelSelector=${encodeURIComponent('app=keycloak-ha')}`).catch(() => ({ items: [] }))).items ?? [];
      if (!pods.length) return;
      const dbReady = readyCond(await client.getOr(apiPath('postgresql.cnpg.io/v1', 'clusters', 'cozy-keycloak', 'keycloak-db')));
      const at = now();
      for (const p of pods) {
        if (p.metadata.deletionTimestamp || p.status?.phase !== 'Running') continue;
        const running = (p.status?.containerStatuses ?? []).every((c: Obj) => c.state?.running && c.ready);
        if (dbReady && running) continue;
        await client.merge(apiPath('v1', 'pods', p.metadata.namespace, p.metadata.name, 'status'), { status: keycloakPodStatus(p, dbReady, at) });
        if (!dbReady) {
          const ip = p.status?.podIP ?? '';
          await podEvent(client, p, 'Warning', 'Unhealthy', `Startup probe failed: Get "http://${ip}:9000/health/ready": dial tcp ${ip}:9000: connect: connection refused`);
          await podEvent(client, p, 'Warning', 'BackOff', `Back-off restarting failed container keycloak in pod ${p.metadata.name}_${p.metadata.namespace}(${p.metadata.uid})`);
        }
      }
    } catch (e) {
      log(`keycloak pods: ${String(e)}`);
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(() => void tick(), every);
  return { name: 'keycloak-pods', stop: () => clearInterval(timer) };
});

/**
 * The starting state of the lab «a package that keeps the platform from starting»
 * (C2-DESIGN, lab c2.stuck-package; golden 06): the platform signs people in
 * through Keycloak (authentication.oidc.enabled in the platform Package, so
 * the platform chart adds the Packages cozystack.keycloak and
 * cozystack.keycloak-operator and switches cozystack-engine to its oidc
 * variant), and the cluster has no default storage class, so keycloak-db
 * gets no volume. The last step waits until the Keycloak release fails the
 * way the golden shows it. The repair is the learner's: a default class.
 */
export const STUCK_KEYCLOAK_PREPARE: ({ kubectl: string[]; required?: boolean } | { wait: { args: string[]; match: string; timeoutSec?: number } })[] = [
  { kubectl: ['annotate', 'storageclass', 'local', 'storageclass.kubernetes.io/is-default-class=false', '--overwrite'], required: true },
  { kubectl: ['patch', 'package', 'cozystack.cozystack-platform', '--type', 'merge', '-p', '{"spec":{"components":{"platform":{"values":{"authentication":{"oidc":{"enabled":true}}}}}}}'], required: true },
  { wait: { args: ['get', 'hr', '-n', 'cozy-keycloak', 'keycloak', '-o', 'jsonpath={.status.conditions[?(@.type=="Ready")].message}'], match: 'failed early due to stalled resources', timeoutSec: 600 } },
];

/**
 * Deletion protection of Cozystack v1.8.0 (packages/core/platform/templates/
 * deletion-protection.yaml:28–62): one ValidatingAdmissionPolicy that denies
 * every DELETE, bound (action Deny) to objects labelled
 * platform.cozystack.io/no-delete=true. On a fresh platform the label is on the
 * namespaces cozy-system and tenant-root, on the HelmRelease tenant-root/
 * tenant-root (cozystack-basics templates/tenant-root.yaml:7, :27, in the
 * bundle's platform manifest) and on the two CRDs the operator installs itself,
 * packages and packagesources (internal/crdinstall/install.go:92); golden 10.
 * kube-apiserver of kube.wasm evaluates the policy itself; for applications the
 * request reaches cozystack-api, whose admission chain runs the same policy.
 */
export const NO_DELETE = 'platform.cozystack.io/no-delete';
export function guardrailObjects(): Obj[] {
  const labels = { [NO_DELETE]: 'true' };
  return [
    {
      apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicy', metadata: { name: 'cozystack-no-delete-guardrail', labels },
      spec: {
        matchConstraints: { resourceRules: [{ apiGroups: ['*'], apiVersions: ['*'], operations: ['DELETE'], resources: ['*/*'], scope: '*' }] },
        validations: [{ expression: 'false', message: 'Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)' }],
      },
    },
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicyBinding', metadata: { name: 'cozystack-no-delete-guardrail', labels }, spec: { policyName: 'cozystack-no-delete-guardrail', validationActions: ['Deny'], matchResources: { objectSelector: { matchLabels: labels } } } },
  ];
}

/**
 * Puts the guardrail in place when the policy is missing: on a fresh platform,
 * and once on a platform saved before the tab had it. The labels go on with it;
 * a label the learner removed later stays removed.
 */
export async function ensureGuardrail(kubectl: (args: string[], stdin?: string) => Promise<{ code: number; stdout: string; stderr: string }>, log: (s: string) => void = () => {}): Promise<void> {
  const have = await kubectl(['get', 'validatingadmissionpolicy', 'cozystack-no-delete-guardrail', '-o', 'name']);
  if (have.code === 0) return;
  const r = await kubectl(['create', '-f', '-'], guardrailObjects().map((o) => JSON.stringify(o)).join('\n---\n'));
  if (r.code !== 0) { log(`deletion protection: ${r.stderr || r.stdout}`); return; }
  for (const args of [['namespace', 'cozy-system', 'tenant-root'], ['crd', 'packages.cozystack.io', 'packagesources.cozystack.io']]) {
    const l = await kubectl(['label', '--overwrite', ...args, `${NO_DELETE}=true`]);
    if (l.code !== 0) log(`deletion protection: ${l.stderr || l.stdout}`);
  }
  const hr = await kubectl(['label', '--overwrite', '-n', 'tenant-root', 'helmrelease', 'tenant-root', `${NO_DELETE}=true`]);
  if (hr.code !== 0) log(`deletion protection: ${hr.stderr || hr.stdout}`);
}
