// Golden 05-redis.txt; freshworks-oss redis-operator v3.3.5 (Cozystack fork):
// rfr data StatefulSet, rfs sentinel Deployment, rfrm/rfrs role Services.
import { apiPath, type Obj } from '../client';
import { milliOf } from '../quota';
import { registerEmulator, registerFacts, registerState, type EmulatorEnv } from '../ext';
import { ensureObjects, ownedMeta, ownedPods, pod, pvc, ready, service, watchOperator } from './operator';

/** The data pods that were the primary, in order, by "<namespace>/<RedisFailover>": Sentinel's promotions. */
const masters = new Map<string, string[]>();
registerState('redis-masters', { async save() { return [...masters]; }, async load(data) { masters.clear(); for (const [k, v] of data as [string, string[]][]) masters.set(k, v); } });
registerFacts('redis', async () => ({ redis: [...masters].map(([key, history]) => ({ ns: key.split('/')[0], name: key.split('/')[1], master: history.at(-1) ?? '', history: [...history] })) }));
// The chart sets no exporter resources (redisfailover.yaml), and the operator
// gives the exporter its own default: on 1.8.0 every rfr pod runs with CPU
// limits 250m+1 (golden 10, the jq line), and the tenant's CPU requests add up
// to 445m only with a 10m request for each exporter (golden 10, tenant-quota).
const EXPORTER_DEFAULT = { requests: { cpu: '10m' }, limits: { cpu: '1' } };

registerEmulator('redis', (env) => watchOperator(env, 'redis', 'databases.spotahome.com/v1', 'redisfailovers', async (o) => {
  const ns = o.metadata.namespace, name = o.metadata.name;
  const r = o.spec.redis, s = o.spec.sentinel;
  const pods = await ownedPods(env, o);
  const live = pods.filter((p) => !p.metadata.deletionTimestamp);
  const current = live.find((p) => p.metadata.labels?.['redisfailovers-role'] === 'master');
  const candidate = current ?? live.find((p) => p.metadata.labels?.['app.kubernetes.io/component'] === 'redis' && ready(p));
  const master = candidate?.metadata.name ?? `rfr-${name}-0`;
  if (candidate && !current) await env.client.merge(apiPath('v1', 'pods', ns, master), { metadata: { labels: { 'redisfailovers-role': 'master' } } });
  if (candidate) {
    const history = masters.get(`${ns}/${name}`) ?? [];
    if (history.at(-1) !== master) masters.set(`${ns}/${name}`, [...history, master].slice(-20));
  }
  const labels = { 'app.kubernetes.io/name': name, 'app.kubernetes.io/part-of': 'redis-failover', 'app.kubernetes.io/component': 'redis', 'app.kubernetes.io/instance': name };
  const objects = [];
  for (let i = 0; i < (r.replicas ?? 2); i++) {
    const pn = `rfr-${name}-${i}`;
    const claim = r.storage?.persistentVolumeClaim;
    const volume = claim ? `${claim.metadata?.name ?? 'redisfailover-persistent-data'}-${pn}` : undefined;
    if (volume) objects.push(pvc(o, volume, claim.spec.resources.requests.storage, claim.spec.storageClassName));
    objects.push(pod(o, pn, { ...labels, 'redisfailovers-role': pn === master ? 'master' : 'slave' }, [
      { name: 'redis', image: r.image, resources: r.resources, ports: [{ name: 'redis', containerPort: 6379 }] },
      ...(r.exporter?.enabled ? [{ name: 'redis-exporter', image: r.exporter.image, resources: r.exporter.resources ?? EXPORTER_DEFAULT, ports: [{ name: 'metrics', containerPort: 9121 }] }] : []),
    ], volume, { topologySpreadConstraints: r.topologySpreadConstraints, ...(r.affinity ? { affinity: r.affinity } : {}) }));
  }
  const headless = service(o, `rfr-${name}`, labels, 9121);
  headless.spec.clusterIP = 'None';
  objects.push(headless, service(o, `rfrm-${name}`, { ...labels, 'redisfailovers-role': 'master' }, 6379), service(o, `rfrs-${name}`, { ...labels, 'redisfailovers-role': 'slave' }, 6379),
    service(o, `rfs-${name}`, { 'app.kubernetes.io/name': name, 'app.kubernetes.io/component': 'sentinel' }, 26379));
  await ensureObjects(env, objects);
  const sentinelLabels = { ...labels, 'app.kubernetes.io/component': 'sentinel' };
  // Deployment controller supplies the pod-template hash and generated pod suffix.
  const sentinel = { apiVersion: 'apps/v1', kind: 'Deployment', metadata: ownedMeta(o, `rfs-${name}`), spec: {
    replicas: s.replicas ?? 3, selector: { matchLabels: sentinelLabels }, template: { metadata: { labels: sentinelLabels }, spec: {
      containers: [{ name: 'sentinel', image: s.image, resources: s.resources, ports: [{ name: 'sentinel', containerPort: 26379 }] }],
      topologySpreadConstraints: s.topologySpreadConstraints, ...(s.affinity ? { affinity: s.affinity } : {}),
    } },
  } };
  await ensureSentinelDeployment(env, sentinel);
}));

/** redis-operator EnsureSentinelDeployment creates or updates the Deployment: a changed preset rolls the sentinels. */
export async function ensureSentinelDeployment(env: Pick<EmulatorEnv, 'client'>, sentinel: Obj): Promise<void> {
  const { namespace: ns, name } = sentinel.metadata;
  if (await env.client.ensure(apiPath('apps/v1', 'deployments', ns), sentinel)) return;
  const path = apiPath('apps/v1', 'deployments', ns, name);
  const cur = await env.client.getOr(path);
  const c = cur?.spec?.template?.spec?.containers?.[0];
  const want = sentinel.spec.template.spec.containers[0];
  const same = (a: Obj | undefined, b: Obj | undefined) => ['limits', 'requests'].every((k) => Object.entries(b?.[k] ?? {}).every(([n, q]) => milliOf(a?.[k]?.[n]) === milliOf(q)));
  if (cur && (c?.image !== want.image || !same(c?.resources, want.resources) || cur.spec.replicas !== sentinel.spec.replicas)) {
    await env.client.merge(path, { spec: { replicas: sentinel.spec.replicas, template: { spec: { containers: sentinel.spec.template.spec.containers } } } });
  }
}
