// A frontend pod in a tenant cluster with libpq variables: its readiness
// follows its database connection (tenantk8s/dbclient.ts and kubelet.ts).

import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { databaseProbe } from '../src/engine/cozystack-kw/tenantk8s/dbclient';
import { reconcileWorkers } from '../src/engine/cozystack-kw/tenantk8s/kubelet';
import { readLogs } from '../src/engine/cozystack-kw/obs/logs';

const worker = { metadata: { name: 'front-workers-1' }, spec: { domain: { cpu: { cores: 1 }, memory: { guest: '4Gi' } } }, status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }] } };

describe('a frontend connected to a platform database', () => {
  it('reports libpq failures in the pod log and keeps the pod not ready', async () => {
    const pod = { metadata: { name: 'web-1', namespace: 'default', uid: 'p1' }, spec: { containers: [{ name: 'web', env: [{ name: 'PGHOST', value: 'orders.example' }, { name: 'PGUSER', value: 'web' }, { name: 'PGPASSWORD', valueFrom: { secretKeyRef: { name: 'orders-db', key: 'password' } } }] }] } };
    const tenant = new Kube(async () => Response.json({ data: { password: btoa('old') } }));
    const management = new Kube(async () => Response.json({}));
    expect(await databaseProbe(management, tenant, 'tenant-academy/kubernetes-front', pod)).toBe(false);
    expect(readLogs('tenant-academy/kubernetes-front/default', 'web-1').at(-1)!.line).toContain('connection to server at "orders.example", port 5432 failed');
    expect(await databaseProbe(management, tenant, 'tenant-academy/kubernetes-front', { ...pod, spec: { containers: [{ name: 'web' }] } })).toBeUndefined();
  });

  it('flips the Ready condition of a running pod with the probe', async () => {
    const patches: Obj[] = [];
    let ready = 'True';
    const pod = { metadata: { name: 'web-1', namespace: 'default' }, spec: { nodeName: 'front-workers-1', containers: [{ name: 'web', image: 'nginx:1.27' }] }, status: { phase: 'Running', podIP: '10.244.0.10', conditions: [{ type: 'Ready', status: ready }], containerStatuses: [{ name: 'web', ready: true }] } };
    const kube = new Kube(async (path, init) => {
      if (init?.method === 'PATCH') { patches.push(JSON.parse(String(init.body))); return Response.json({}); }
      if (path === '/api/v1/pods') return Response.json({ items: [{ ...pod, status: { ...pod.status, conditions: [{ type: 'Ready', status: ready }] } }] });
      if (path === '/api/v1/nodes') return Response.json({ items: [{ metadata: { name: 'front-workers-1' }, spec: { podCIDR: '10.244.0.0/24' } }] });
      return init?.method === 'POST' ? new Response('{}', { status: 409 }) : Response.json({});
    });
    await reconcileWorkers(kube, [worker], 'front', async () => false);
    const status = patches.find((p) => p.status?.containerStatuses)!.status;
    expect(status.conditions.find((c: Obj) => c.type === 'Ready').status).toBe('False');
    expect(status.containerStatuses[0].ready).toBe(false);
    patches.length = 0; ready = 'False';
    await reconcileWorkers(kube, [worker], 'front', async () => false);
    expect(patches.filter((p) => p.status?.containerStatuses)).toHaveLength(0);
    await reconcileWorkers(kube, [worker], 'front', async () => true);
    expect(patches.find((p) => p.status?.containerStatuses)!.status.conditions.find((c: Obj) => c.type === 'Ready').status).toBe('True');
  });
});

describe('kubectl logs of a workload in a tenant cluster', () => {
  it('reads the first pod a deployment selects and says which one', async () => {
    const { tenantKubectl } = await import('../src/engine/cozystack-kw/tenantk8s/commands');
    const { appendLog } = await import('../src/engine/cozystack-kw/obs/logs');
    const pods = [
      { metadata: { name: 'web-b', creationTimestamp: '2026-12-17T01:00:02Z', labels: { app: 'web' } }, spec: { containers: [{ name: 'web' }] } },
      { metadata: { name: 'web-a', creationTimestamp: '2026-12-17T01:00:01Z', labels: { app: 'web' } }, spec: { containers: [{ name: 'web' }] } },
    ];
    const client = new Kube(async (path) => {
      if (path.includes('/deployments/web')) return Response.json({ spec: { selector: { matchLabels: { app: 'web' } } } });
      if (path.includes('/pods?labelSelector=')) return Response.json({ items: pods });
      const pod = pods.find((p) => path.endsWith(`/pods/${p.metadata.name}`));
      return pod ? Response.json(pod) : new Response('{}', { status: 404 });
    });
    appendLog('front/default', 'web-a', 'web', 'hello from a');
    const r = await tenantKubectl({ client } as never, 'front', ['logs', 'deployment/web']);
    expect(r).toMatchObject({ code: 0, stderr: 'Found 2 pods, using pod/web-a\n' });
    expect(r.stdout).toContain('hello from a');
    expect((await tenantKubectl({ client } as never, 'front', ['logs', 'deploy/missing'])).stderr).toContain('NotFound');
  });
});
