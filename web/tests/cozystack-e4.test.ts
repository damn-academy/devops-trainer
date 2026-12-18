import { afterEach, describe, expect, it, vi } from 'vitest';
import { Contexts, clusterConfig, endpoints } from '../src/engine/cozystack-kw/tenantk8s/contexts';
import { base64Filter, outputRedirect } from '../src/engine/cozystack-kw/tenantk8s/pipes';
import { RepositoryWorkspace, workspace } from '../src/engine/cozystack-kw/gitops/repository';
import { capiRandom, controlPlaneDeployment, poolSize } from '../src/engine/cozystack-kw/tenantk8s/controller';
import { CozyShell } from '../src/engine/cozystack-kw/shell';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import { Kube } from '../src/engine/cozystack-kw/client';
import { FluxCli } from '../src/engine/cloudlab/gitops/flux-cli';
import type { FluxControllers } from '../src/engine/cloudlab/gitops/controllers';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-e4');
const ok = (stdout = '') => ({ stdout, stderr: '', code: 0 });
const endpoint = () => ({ server: 'https://front.tab.invalid', token: 'capability', client: new Kube(async () => new Response('{}')), kubectl: vi.fn(async () => ok('tenant\n')) });
afterEach(() => { endpoints.clear(); workspace.fs.cwd = '/home/student'; });

describe('E4 kubeconfig and shell', () => {
  it('selects explicit kubeconfig before environment and rejects invalid credentials without fallback', () => {
    const e = endpoint(); endpoints.set(e.server, e);
    const files = { front: clusterConfig('front', e.server, e.token), wrong: clusterConfig('front', e.server, 'wrong') };
    const c = new Contexts();
    expect(c.select(['get', 'nodes', '--kubeconfig=front'], { KUBECONFIG: 'wrong' }, files).endpoint).toBe(e);
    expect(c.current).toBe('front');
    expect(() => c.select(['get', 'nodes'], { KUBECONFIG: 'wrong' }, files)).toThrow('Unauthorized');
    expect(() => c.select(['--kubeconfig', 'front', '--as-group=system:masters', 'get', 'secrets', '-A'], {}, files)).toThrow('overrides');
    expect(() => c.select(['--kubeconfig', 'missing'], {}, files)).toThrow('no such file');
    expect(() => c.select(['--context', 'missing'], {}, {})).toThrow('does not exist');
    for (const args of [['--kubeconfig'], ['--kubeconfig='], ['--context'], ['--context=']]) expect(() => c.select(args, {}, {})).toThrow('requires');
  });
  it('persists context changes and displays the active context', () => {
    const c = new Contexts();
    const files = { front: clusterConfig('front', 'server', 'token') };
    const selected = c.select(['--kubeconfig', 'front', 'config', 'use-context', 'front'], {}, files);
    expect(c.config(selected.args, selected.config, selected.path, files).stdout).toContain('Switched to context "front"');
    expect(c.config(['config', 'get-contexts', '-o', 'name'], selected.config, selected.path, files).stdout).toBe('front\n');
    expect(() => c.config(['config', 'use-context', 'other'], selected.config, selected.path, files)).toThrow('no context');
  });
  it('decodes tenantsecret into a file, switches APIs, and forwards apply stdin', async () => {
    const e = endpoint(); endpoints.set(e.server, e);
    const config = clusterConfig('front', e.server, e.token);
    const native = vi.fn(async () => ok(btoa(config)));
    const tab = { kubectl: native } as unknown as CozystackTab;
    const files: Record<string, string> = { 'web.yaml': 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: web\n' };
    const shell = new CozyShell(tab, () => ({ id: 'admin', user: 'admin', groups: ['system:masters'] }), splitArgs, { files: () => files });
    expect((await shell.exec('kubectl get tenantsecret kubernetes-front-admin-kubeconfig -o jsonpath={.data.admin\\.conf} | base64 -d > front.kubeconfig')).exit).toBe(0);
    expect(files['front.kubeconfig']).toBe(config);
    expect((await shell.exec('KUBECONFIG=front.kubeconfig kubectl get nodes')).out).toBe('tenant\n');
    expect(native).toHaveBeenCalledTimes(1);
    await shell.exec('kubectl --kubeconfig front.kubeconfig apply -f web.yaml');
    expect(e.kubectl).toHaveBeenLastCalledWith(['apply', '-f', '-'], files['web.yaml']);
    expect((await shell.exec('kubectl --kubeconfig absent get nodes')).exit).toBe(1);
    expect(native).toHaveBeenCalledTimes(1);
  });
  it('handles quoted redirects and rejects malformed base64 without writing output', async () => {
    expect(outputRedirect('echo "a > b" >> x')).toEqual({ line: 'echo "a > b"', target: 'x', append: true });
    expect(base64Filter(['base64', '-d'], btoa('config\n'))).toBe('config\n');
    expect(() => base64Filter(['base64', '-d'], '%')).toThrow('invalid input');
    expect(base64Filter(['base64', '-d'], base64Filter(['base64'], 'Пример')!)).toBe('Пример');
  });
});
describe('E4 Git persistence', () => {
  it('keeps staged content separate from later edits and restores server, clones and history', async () => {
    const w = new RepositoryWorkspace(); await w.ready();
    const files: Record<string, string> = {};
    const io = { out() {}, err() {} };
    await w.git.run(['clone', 'http://git.lab/team.git'], io);
    w.fs.cwd = '/home/student/team';
    w.fs.write(w.fs.resolve('web.yaml'), 'replicas: 2\n');
    await w.git.run(['add', '.'], io);
    w.fs.write(w.fs.resolve('web.yaml'), 'replicas: 3\n');
    await w.git.run(['commit', '-m', 'Deploy frontend'], io);
    expect(await w.git.run(['push'], io)).toBe(0);
    expect(w.server.head(w.server.repos.get('team')!)?.tree.get('web.yaml')).toBe('replicas: 2\n');
    const state = await w.save(); const other = new RepositoryWorkspace(); await other.load(state);
    expect(other.server.head(other.server.repos.get('team')!)?.message).toBe('Deploy frontend');
    expect(other.git.changes(other.git.wcAt()!).unstaged).toContainEqual(['modified', 'web.yaml']);
    other.pushFiles(files); expect(files['team/web.yaml']).toBe('replicas: 3\n');
    other.pullFiles({ 'team/web.yaml': 'replicas: 4\n' });
    expect(other.fs.read('/home/student/team/web.yaml')).toBe('replicas: 4\n');
  });
});
describe('E4 chart-derived operator inputs', () => {
  it('preserves control plane requests from the rendered KamajiControlPlane', () => {
    const request = { requests: { cpu: '100m', memory: '128Mi' }, limits: { cpu: '1', memory: '256Mi' } };
    const dep = controlPlaneDeployment({ apiVersion: 'controlplane.cluster.x-k8s.io/v1alpha1', kind: 'KamajiControlPlane', metadata: { name: 'kubernetes-front', namespace: 'tenant-academy', uid: 'cp' }, spec: { version: 'v1.37.2', replicas: 2, apiServer: { resources: request }, controllerManager: { resources: request }, scheduler: { resources: request }, addons: { konnectivity: { server: { resources: request } } } } });
    expect(dep.spec.template.spec.containers.map((c: { name: string }) => c.name)).toEqual(['kube-apiserver', 'kube-controller-manager', 'kube-scheduler', 'konnectivity-server']);
    expect(dep.spec.template.spec.containers.every((c: { resources: unknown }) => c.resources === request)).toBe(true);
    expect(dep.metadata.ownerReferences[0].uid).toBe('cp');
  });
  it('uses CAPI pool minimum, caps replicas and pauses a pool at max zero', () => {
    const md = { metadata: { annotations: { 'cluster.x-k8s.io/cluster-api-autoscaler-node-group-min-size': '2', 'cluster.x-k8s.io/cluster-api-autoscaler-node-group-max-size': '4' } }, spec: {} };
    expect(poolSize(md)).toBe(2);
    expect(poolSize({ ...md, spec: { replicas: 9 } })).toBe(4);
    expect(poolSize({ ...md, metadata: { annotations: { ...md.metadata.annotations, 'cluster.x-k8s.io/cluster-api-autoscaler-node-group-max-size': '0' } } })).toBe(0);
  });
});

describe('E4 tenant ingress and container access', () => {
  it('routes the correct host and path to a ready service pod, then returns controller 503 at zero replicas', async () => {
    const { serveIngress } = await import('../src/engine/cozystack-kw/tenantk8s/ingress');
    const { readLogs } = await import('../src/engine/cozystack-kw/obs/logs');
    let ready = true;
    const kube = new Kube(async (path) => Response.json(path.includes('ingresses') ? { items: [{ metadata: { namespace: 'default' }, spec: { rules: [{ host: 'front.example.org', http: { paths: [{ path: '/shop', pathType: 'Prefix', backend: { service: { name: 'web', port: { number: 80 } } } }] } }] } }] } : path.includes('services') ? { spec: { selector: { app: 'web' }, ports: [{ port: 80 }] } } : { items: ready ? [{ metadata: { name: 'web-abc', labels: { app: 'web' } }, spec: { containers: [{ name: 'nginx' }] }, status: { conditions: [{ type: 'Ready', status: 'True' }] } }] : [] }));
    const request = { method: 'GET', scheme: 'https' as const, host: 'front.example.org', ip: '192.0.2.1', port: 443, path: '/shop/cart', headers: {} };
    expect(await serveIngress(kube, 'front', request)).toMatchObject({ status: 200, from: 'pod front/default/web-abc' });
    expect(readLogs('front/default', 'web-abc')[0].line).toContain('GET /shop/cart HTTP/1.1');
    expect((await serveIngress(kube, 'front', { ...request, path: '/shopping' })).status).toBe(404);
    ready = false;
    expect(await serveIngress(kube, 'front', request)).toMatchObject({ status: 503, from: 'ingress-nginx front' });
  });
  it('does not consider a Running VMI ready after its host failed', async () => {
    const { workerReady } = await import('../src/engine/cozystack-kw/tenantk8s/kubelet');
    expect(workerReady({ status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'False' }] } })).toBe(false);
    expect(workerReady({ status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }] } })).toBe(true);
  });
});

describe('E4 shared API boundaries', () => {
  it('mirrors tenant LoadBalancers and propagates only the address allocated by management', async () => {
    const { reconcileLoadBalancers } = await import('../src/engine/cozystack-kw/tenantk8s/loadbalancer');
    const calls: { method: string; path: string; body?: string }[] = [];
    const service = { metadata: { name: 'ingress-nginx-controller', namespace: 'cozy-ingress-nginx', uid: '12345678-aaaa-bbbb-cccc-123456789012' }, spec: { type: 'LoadBalancer', ports: [{ name: 'http', protocol: 'TCP', port: 80, nodePort: 30000 }] } };
    const tenant = new Kube(async (path, init) => { calls.push({ method: init?.method ?? 'GET', path, body: init?.body }); return Response.json(path === '/api/v1/services' ? { items: [service] } : {}); });
    const management = new Kube(async (path, init) => {
      calls.push({ method: init?.method ?? 'GET', path, body: init?.body });
      return Response.json(path.endsWith('/services') ? { items: [] } : { status: { loadBalancer: { ingress: [{ ip: '192.168.100.123' }] } } });
    });
    await reconcileLoadBalancers(management, tenant, 'tenant-academy', { apiVersion: 'controlplane.cluster.x-k8s.io/v1alpha1', kind: 'KamajiControlPlane', metadata: { name: 'kubernetes-front', uid: 'cp' } });
    const mirror = calls.find((c) => c.method === 'PATCH' && c.path.includes('tenant-academy'))!;
    expect(mirror.path).toContain('/a12345678aaaabbbbcccc12345678901');
    expect(JSON.parse(mirror.body!).spec.ports[0].targetPort).toBe(30000);
    const propagated = calls.find((c) => c.path.endsWith('/ingress-nginx-controller/status'))!;
    expect(JSON.parse(propagated.body!).status.loadBalancer.ingress[0].ip).toBe('192.168.100.123');
  });
  it('saves home edits made after the last Git command and restores before shell binding', async () => {
    const original = new RepositoryWorkspace();
    const files = { 'file.yaml': 'before' };
    original.bindFiles(() => files);
    original.pullFiles(files);
    files['file.yaml'] = 'after';
    const saved = await original.save();
    const restored = new RepositoryWorkspace(); await restored.load(saved);
    const fresh: Record<string, string> = {};
    restored.bindFiles(() => fresh);
    expect(fresh['file.yaml']).toBe('after');
  });
  it('writes spec.kubeConfig.secretRef for flux create kustomization --kubeconfig-secret-ref', async () => {
    let out = '';
    const cli = new FluxCli(new Kube(async () => new Response('{}')), {} as FluxControllers);
    const code = await cli.run(['create', 'kustomization', 'academy', '--source=GitRepository/team', '--path=./platform', '--kubeconfig-secret-ref=academy-kubeconfig', '--export'], { out: (s: string) => { out += s; }, err: (s: string) => { out += s; } } as never);
    expect(code).toBe(0);
    expect(out).toContain('kubeConfig:');
    expect(out).toMatch(/secretRef:\n\s+name: academy-kubeconfig/);
  });
});

describe('E4 worker nodes', () => {
  it('names machines as CAPI v1.14 does: <MachineDeployment>-<5>-<5>, stable, from the util/rand alphabet', () => {
    const tpl = 'kubernetes-front-workers-10e0ac';
    const ms = `kubernetes-front-workers-${capiRandom(tpl)}`;
    const node = `${ms}-${capiRandom(`${ms}/0`)}`;
    expect(node).toMatch(/^kubernetes-front-workers-[bcdfghjklmnpqrstvwxz2456789]{5}-[bcdfghjklmnpqrstvwxz2456789]{5}$/);
    expect(node).not.toContain('workers-ers');
    expect(capiRandom(tpl)).toBe(capiRandom(tpl));
    expect(capiRandom(tpl)).not.toBe(capiRandom('kubernetes-front-workers-77aa01'));
  });

  it('reports the Kubernetes version the pool renders from the chart version map as the kubelet version', async () => {
    const { reconcileWorkers } = await import('../src/engine/cozystack-kw/tenantk8s/kubelet');
    const patches: { path: string; body: string }[] = [];
    const kube = new Kube(async (path, init) => {
      if (init?.method === 'PATCH') patches.push({ path, body: init.body! });
      return Response.json(path.endsWith('/nodes') || path.endsWith('/pods') ? { items: [] } : {});
    });
    const vm = { metadata: { name: 'kubernetes-front-workers-abc-00000' }, spec: { domain: { cpu: { cores: 1 } } }, status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }] } };
    // Cozystack v1.8.0 packages/apps/kubernetes/files/versions.yaml: "v1.35": "v1.35.6".
    await reconcileWorkers(kube, [vm], 'tenant-academy/kubernetes-front', undefined, () => 'v1.35.6');
    const status = patches.find((p) => p.path.endsWith('/nodes/kubernetes-front-workers-abc-00000/status'))!;
    expect(JSON.parse(status.body).status.nodeInfo.kubeletVersion).toBe('v1.35.6');
  });
});

describe('E4 a saved kubeconfig is judged by its content', () => {
  it('records the file a redirect wrote, so the go-template of the chart NOTES.txt counts like jsonpath and base64 -d', async () => {
    const { newRecorder } = await import('../src/engine/cozystack-kw/record');
    const { frontKubeconfigFile } = await import('../src/blocks/cozystack/c1/labs/order-cluster');
    const config = clusterConfig('front', 'https://kubernetes-front.tenant-academy.tab.invalid', 'capability');
    // kubectl's go-template output of `printf "%s\n" (index .data "super-admin.conf" | base64decode)` (kubernetes chart NOTES.txt).
    const tab = { kubectl: vi.fn(async () => ok(`${config}\n`)) } as unknown as CozystackTab;
    const files: Record<string, string> = {};
    const record = newRecorder();
    const shell = new CozyShell(tab, () => ({ id: 'academy-admin', user: 'erin@example.org', groups: [] }), splitArgs, { files: () => files, record });
    await shell.exec(`kubectl get tenantsecret kubernetes-front-admin-kubeconfig -n tenant-academy -o go-template='{{ printf "%s\\n" (index .data "super-admin.conf" | base64decode) }}' > front.kubeconfig`);
    const fact = record.typed.at(-1)!;
    expect(fact.wrote).toEqual({ path: 'front.kubeconfig', content: `${config}\n` });
    expect(frontKubeconfigFile(fact.wrote!.content)).toBe(true);
    // The base64 value itself, saved without decoding, is not a kubeconfig.
    expect(frontKubeconfigFile(btoa(config))).toBe(false);
  });
});

describe('psql reports the server version of the image the Cluster runs', () => {
  it('takes 18.7 from the image the postgres chart of v1.8.0 renders for v18', async () => {
    const { serverVersion } = await import('../src/engine/cozystack-kw/shell');
    // goldens yaml/live/cnpg-cluster-postgres-orders.yaml: image ghcr.io/cloudnative-pg/postgresql:18.7-standard-trixie.
    const tab = { client: new Kube(async () => Response.json({ spec: { imageName: 'ghcr.io/cloudnative-pg/postgresql:18.7-standard-trixie' }, status: { image: 'ghcr.io/cloudnative-pg/postgresql:18.7-standard-trixie' } })) } as unknown as CozystackTab;
    expect(await serverVersion(tab, 'tenant-academy/postgres-orders')).toBe('18.7');
  });
});
