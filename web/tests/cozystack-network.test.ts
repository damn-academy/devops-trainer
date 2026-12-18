import { afterEach, describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { extensionCommand } from '../src/engine/cozystack-kw/ext';
import type { CommandCtx } from '../src/engine/cozystack-kw/ext';
import { allocateAddresses, POOL, reconcileNetwork } from '../src/engine/cozystack-kw/net/controller';
import { NGINX_WELCOME } from '../src/engine/cozystack-kw/net/backends';
import { allRoutes, removeRoute, resolveName, setName, setRoute } from '../src/engine/cozystack-kw/net/routes';
import { CurlError, networkRequests, requestHttp } from '../src/engine/cozystack-kw/net/curl';

function fakeKube(initial: Obj[]) {
  const objects = new Map<string, Obj>();
  const plural: Record<string, string> = { Namespace: 'namespaces', Service: 'services', Deployment: 'deployments', Pod: 'pods', Ingress: 'ingresses', IngressClass: 'ingressclasses', Certificate: 'certificates', Secret: 'secrets', ConfigMap: 'configmaps' };
  const key = (o: Obj) => `${o.apiVersion.includes('/') ? '/apis' : '/api'}/${o.apiVersion}${o.metadata.namespace ? `/namespaces/${o.metadata.namespace}` : ''}/${plural[o.kind]}/${o.metadata.name}`;
  for (const o of initial) objects.set(key(o), structuredClone(o));
  const kube = new Kube(async (path, init) => {
    path = path.split('?')[0];
    const method = init?.method ?? 'GET';
    if (method === 'GET') {
      if (objects.has(path)) return Response.json(objects.get(path));
      const resource = path.split('/').at(-1);
      if (Object.values(plural).includes(resource!)) return Response.json({ items: [...objects.values()].filter((o) => plural[o.kind] === resource && (!path.includes('/namespaces/') || key(o).startsWith(path + '/'))).map((o) => ({ ...o, apiVersion: undefined, kind: undefined })) });
      return Response.json({}, { status: 404 });
    }
    const body = JSON.parse(init?.body ?? '{}');
    if (method === 'POST') {
      const k = key(body);
      if (objects.has(k)) return Response.json({}, { status: 409 });
      body.metadata.uid = `uid-${body.metadata.name}`;
      body.metadata.generation = 1;
      objects.set(k, body);
      return Response.json(body);
    }
    const k = path.replace(/\/status$/, '');
    const o = objects.get(k);
    if (!o) return Response.json({}, { status: 404 });
    Object.assign(o, body);
    return Response.json(o);
  });
  return { kube, objects, key };
}
const service = (name: string, type = 'LoadBalancer', ip?: string): Obj => ({ apiVersion: 'v1', kind: 'Service', metadata: { name, namespace: 'tenant-academy' }, spec: { type, ports: [{ port: 80, targetPort: 80 }], selector: { app: 'web' } }, status: { loadBalancer: { ingress: ip ? [{ ip }] : [] } } });

afterEach(() => { for (const r of allRoutes()) removeRoute(r.id); networkRequests.splice(0); });

describe('MetalLB allocation (v0.16.1 Service ingress shape)', () => {
  it('keeps addresses, avoids collisions, releases on deletion/type change, and honors requested IPs', () => {
    const a = service('a', 'LoadBalancer', POOL.prefix + '101');
    const b = service('b');
    const c = service('c', 'ClusterIP', POOL.prefix + '100');
    const map = allocateAddresses([a, b, c]);
    expect(map.get('tenant-academy/a')).toBe(POOL.prefix + '101');
    expect(map.get('tenant-academy/b')).toBe(POOL.prefix + '100');
    expect(map.has('tenant-academy/c')).toBe(false);
    b.spec.loadBalancerIP = POOL.prefix + '140';
    expect(allocateAddresses([a, b]).get('tenant-academy/b')).toBe(POOL.prefix + '140');
    a.metadata.deletionTimestamp = '2026-12-01T00:00:00Z';
    expect(allocateAddresses([a]).size).toBe(0);
  });
});

it('reconciles inherited ingress, TLS, HTTP image/configmap, unready backend, and stale routes', async () => {
  const ns = { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'tenant-academy', labels: { 'namespace.cozystack.io/ingress': 'tenant-root' } } };
  const ingress: Obj = { apiVersion: 'networking.k8s.io/v1', kind: 'Ingress', metadata: { name: 'web', namespace: 'tenant-academy', uid: 'ingress-uid' }, spec: { ingressClassName: 'tenant-root', tls: [{ hosts: ['web.academy.example.org'], secretName: 'web-tls' }], rules: [{ host: 'web.academy.example.org', http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: 'web', port: { number: 80 } } } }] } }] } };
  const pod: Obj = { apiVersion: 'v1', kind: 'Pod', metadata: { namespace: 'tenant-academy', name: 'web-1', labels: { app: 'web' } }, spec: { containers: [{ image: 'nginx:1.28', name: 'nginx' }] }, status: { conditions: [{ type: 'Ready', status: 'True' }] } };
  const { kube, objects, key } = fakeKube([ns, { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'tenant-root' } }, service('web', 'ClusterIP'), ingress, pod]);
  await reconcileNetwork(kube);
  const ip = resolveName('web.academy.example.org');
  expect(ip).toMatch(/^192\.168\.100\./);
  expect((await requestHttp('https://web.academy.example.org')).body).toBe(NGINX_WELCOME);
  expect(await requestHttp('http://web.academy.example.org')).toMatchObject({ status: 308, headers: { Location: 'https://web.academy.example.org/' } });
  const cert = [...objects.values()].find((o) => o.kind === 'Certificate');
  expect(cert?.status.conditions[0]).toMatchObject({ type: 'Ready', status: 'True', reason: 'Ready' });
  expect([...objects.values()].find((o) => o.kind === 'Secret')?.type).toBe('kubernetes.io/tls');
  expect((await requestHttp(`http://${ip}`, { headers: { Host: 'unknown.example.org' } })).status).toBe(404);
  objects.get(key(pod))!.spec.containers[0].volumeMounts = [{ name: 'html', mountPath: '/usr/share/nginx/html' }];
  objects.get(key(pod))!.spec.volumes = [{ name: 'html', configMap: { name: 'page' } }];
  const cm = { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: 'page', namespace: 'tenant-academy' }, data: { 'index.html': '<h1>My page</h1>' } };
  objects.set(key(cm), cm);
  expect((await requestHttp('https://web.academy.example.org')).body).toBe('<h1>My page</h1>');
  objects.get(key(pod))!.status.conditions[0].status = 'False';
  expect((await requestHttp('https://web.academy.example.org')).status).toBe(503);
  objects.get(key(pod))!.status.conditions[0].status = 'True';
  objects.get(key(pod))!.spec.containers[0].image = 'postgres:18';
  expect((await requestHttp('https://web.academy.example.org')).status).toBe(503);
  objects.delete(key(ingress));
  await reconcileNetwork(kube);
  expect(allRoutes().some((r) => r.host === 'web.academy.example.org')).toBe(false);
  expect((await requestHttp(`http://${ip}`, { headers: { Host: 'web.academy.example.org' } })).status).toBe(404);
});

it('curl uses Host, --resolve, -I, -s -o /dev/null -w and records failures', async () => {
  setRoute({ id: 'curl-test', host: 'front.example.org', ip: '192.168.100.130', port: 443, tls: { trusted: false }, http: async () => ({ status: 200, body: 'hello\n', from: 'vm front' }) });
  const out: string[] = [], err: string[] = [];
  const io = { out: (s: string) => out.push(s), err: (s: string) => err.push(s), clear: () => {}, cols: 80, rows: 24, signal: new AbortController().signal };
  const ctx = { identity: () => ({ id: 'academy-admin' }) } as CommandCtx;
  const command = extensionCommand('curl')!;
  expect(await command.run(ctx, ['-vkI', '--resolve', 'front.example.org:443:192.168.100.130', 'https://front.example.org'], io, {})).toBe(0);
  expect(out.join('')).toContain('HTTP/1.1 200 OK');
  expect(out.join('')).not.toContain('hello');
  expect(err.join('')).toContain('> HEAD / HTTP/1.1');
  out.splice(0);
  expect(await command.run(ctx, ['-ks', '-o', '/dev/null', '-w', '%{http_code}', '-H', 'Host: front.example.org', 'https://192.168.100.130'], io, {})).toBe(0);
  expect(out.join('')).toBe('200');
  await expect(requestHttp('https://front.example.org', { resolve: { 'front.example.org:443': '192.168.100.130' } })).rejects.toMatchObject({ code: 60 });
  await expect(requestHttp('http://192.168.100.130')).rejects.toMatchObject({ code: 7 });
  await expect(requestHttp('http://192.168.100.249')).rejects.toBeInstanceOf(CurlError);
  expect(networkRequests.at(-1)?.status).toBe(0);
  setName('nothing.example.org', '192.168.100.130');
});

it('keeps the initial root inventory, then materializes its controller when inherited', async () => {
  const root = { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'tenant-root' } };
  const { kube, objects, key } = fakeKube([root]);
  await reconcileNetwork(kube);
  expect([...objects.values()].some((o) => o.kind === 'Service' && o.metadata.name === 'root-ingress-controller')).toBe(true);
  expect([...objects.values()].some((o) => o.kind === 'Deployment')).toBe(false);
  const child = { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'tenant-child', labels: { 'namespace.cozystack.io/ingress': 'tenant-root', 'namespace.cozystack.io/host': 'child.example.org' } } };
  objects.set(key(child), child);
  await reconcileNetwork(kube);
  expect([...objects.values()].find((o) => o.kind === 'Deployment')?.spec.template.spec.containers[0].resources.requests.cpu).toBe('50m');
  expect((await requestHttp('http://unknown.child.example.org')).status).toBe(404);
});

// E5: the VM guest runtime (vm/runtime.ts) owns the routes of a VMInstance's external Service.
it('allocates an address to a VMInstance Service but leaves its ports to the VM guest', async () => {
  const vm: Obj = { apiVersion: 'v1', kind: 'Service', metadata: { name: 'vm-instance-billing', namespace: 'tenant-academy' }, spec: { type: 'LoadBalancer', externalTrafficPolicy: 'Local', ports: [{ name: 'port-8080', port: 8080, targetPort: 8080 }], selector: { 'app.kubernetes.io/name': 'vm-instance', 'app.kubernetes.io/instance': 'vm-instance-billing' } } };
  const { kube, objects, key } = fakeKube([{ apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'tenant-academy' } }, vm]);
  await reconcileNetwork(kube);
  expect(objects.get(key(vm))!.status.loadBalancer.ingress[0].ip).toMatch(/^192\.168\.100\./);
  expect(allRoutes().some((r) => r.id.startsWith('e2:service:tenant-academy/vm-instance-billing:'))).toBe(false);
});
