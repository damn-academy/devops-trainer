// Altinity 0.25.2 pkg/model/chi/namer/patterns.go and v1/type_status.go.
import { registerEmulator } from '../ext';
import { ensureObjects, ownedPods, pod, pvc, ready, service, watchOperator, writeStatus } from './operator';

registerEmulator('clickhouse', (env) => {
  const controllers = [false, true].map((keeper) => watchOperator(env, keeper ? 'clickhouse-keeper' : 'clickhouse', keeper ? 'clickhouse-keeper.altinity.com/v1' : 'clickhouse.altinity.com/v1', keeper ? 'clickhousekeeperinstallations' : 'clickhouseinstallations', async (o) => {
    const objects = [], name = o.metadata.name;
    const templates = o.spec.templates, template = templates.podTemplates.find((t: { name: string }) => t.name === o.spec.defaults.templates.podTemplate) ?? templates.podTemplates[0];
    let hosts = 0, shards = 0;
    for (const cluster of o.spec.configuration.clusters) {
      const ns = cluster.layout?.shardsCount ?? 1, nr = cluster.layout?.replicasCount ?? 1;
      shards += ns;
      for (let s = 0; s < ns; s++) for (let r = 0; r < nr; r++) {
        hosts++;
        const stem = `${keeper ? 'chk' : 'chi'}-${name}-${cluster.name}-${s}-${r}`, pn = `${stem}-0`;
        const labels = { ...template.metadata?.labels, 'clickhouse.altinity.com/chi': name, 'clickhouse.altinity.com/cluster': cluster.name, 'clickhouse.altinity.com/shard': String(s), 'clickhouse.altinity.com/replica': String(r) };
        const volumes = templates.volumeClaimTemplates.map((v: { name: string; spec: { resources: { requests: { storage: string } }; storageClassName?: string } }) => {
          const claimName = `${v.name}-${pn}`;
          objects.push(pvc(o, claimName, v.spec.resources.requests.storage, v.spec.storageClassName));
          return { name: v.name, persistentVolumeClaim: { claimName } };
        });
        objects.push(pod(o, pn, labels, template.spec.containers, undefined, { ...template.spec, volumes }));
        if (keeper) objects.push(service(o, stem, labels, 2181));
      }
    }
    if (!keeper) {
      const svcTemplate = templates.serviceTemplates?.[0];
      const svc = service(o, `chendpoint-${name}`, { 'clickhouse.altinity.com/chi': name }, 9000);
      svc.spec = { ...svc.spec, ...svcTemplate?.spec, selector: svc.spec.selector };
      objects.push(svc);
    }
    await ensureObjects(env, objects);
    const done = (await ownedPods(env, o)).filter(ready).length;
    // Altinity 0.25.2 chi/normalizer/normalizer.go endpoints() honors namespaceDomainPattern.
    const namespaceDomain = (o.spec.namespaceDomainPattern ?? '%s.svc.cluster.local').replace('%s', o.metadata.namespace);
    await writeStatus(env, o, keeper ? 'clickhousekeeperinstallations' : 'clickhouseinstallations', { status: done === hosts ? 'Completed' : 'InProgress', clusters: o.spec.configuration.clusters.length, shards, hosts, hostsCompleted: done, endpoint: keeper ? '' : `chendpoint-${name}.${namespaceDomain}`, 'chop-version': '0.25.2' });
  }));
  return { name: 'clickhouse', stop() { controllers.forEach((c) => c.stop()); } };
});
