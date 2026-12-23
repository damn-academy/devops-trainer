// The Kubernetes Time Machine: routes, version data, the manifest loader and
// publish.mjs, and the node emulators' wire shapes per era. The v1beta1 and
// v1beta3 fixtures are written from the API types of the tags
// (pkg/api/v1beta1/types.go, pkg/api/v1beta3/types.go); the v1 fixtures are
// recorded from the v1.37 control plane (tests/fixtures/time-machine/).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { href, localHref, parseRoute } from '../src/core/router';
import { routeNeeds } from '../src/app/route-needs';
import { productById, productRoute } from '../src/core/products';
import { compareVersions, eraOf, VERSIONS } from '../src/blocks/time-machine/data/versions';
import { parseManifest, resolveSource, sourceFromManifest, devOverrides } from '../src/engine/time-machine/manifest';
import { nodeProfile } from '../src/engine/time-machine/nodes/profile';
import {
  nodeObject, nodePath, nodesPath, normalizeNode, normalizePod, parseBoundPods, podInfoBody, podPath, withNodeStatus, withPodStatus,
  type NodeSpec, type Obj,
} from '../src/engine/time-machine/nodes/shapes';
import { NodeCore, type Http } from '../src/engine/time-machine/nodes/kubelet';
import { examples, firstCommands } from '../src/engine/time-machine/examples';
import { defaultInfo } from '../src/engine/time-machine/runtime';
// @ts-expect-error plain ES module without types
import { publish, eraOf as publishEra } from '../../tools/time-machine/publish.mjs';

const FIX = path.join(__dirname, 'fixtures/time-machine');
const fixture = (name: string): Obj => JSON.parse(fs.readFileSync(path.join(FIX, name), 'utf8'));
const node: NodeSpec = { name: 'node-1', ip: '10.240.0.11', cpu: 2, memoryMi: 4096, pods: 20, podCIDR: '10.244.1.0/24' };
const clock = { now: () => '2026-12-13T00:00:00Z' };

describe('time machine routes', () => {
  it('parses the timeline and version pages and round-trips', () => {
    for (const c of [localHref('#/time-machine'), localHref('#/time-machine/v0.4'), localHref('#/time-machine/v1.37')]) expect(href(parseRoute(c))).toBe(c);
    expect(parseRoute(localHref('#/time-machine/v1.5'))).toEqual({ name: 'time-machine', version: 'v1.5' });
    expect(parseRoute(localHref('#/time-machine/latest')).name).toBe('notfound');
    expect(parseRoute(localHref('#/time-machine/v1.5/x')).name).toBe('notfound');
    expect(routeNeeds({ name: 'time-machine', version: 'v1.5' }, { lessonBlock: () => undefined })).toEqual({ kind: 'pages' });
  });
  it('is a visible tool in the infra category', () => {
    const p = productById('time-machine')!;
    expect(p).toMatchObject({ kind: 'tool', category: 'infra' });
    expect(p.hidden).toBeFalsy();
    expect(productRoute(p)).toEqual({ name: 'time-machine' });
  });
});

describe('time machine versions', () => {
  it('lists 59 minor versions in order, v0.2 to v1.38', () => {
    expect(VERSIONS).toHaveLength(59);
    expect(VERSIONS[0].id).toBe('v0.2');
    expect(VERSIONS.at(-1)!.id).toBe('v1.38');
    for (let i = 1; i < VERSIONS.length; i++) {
      expect(compareVersions(VERSIONS[i - 1].id, VERSIONS[i].id)).toBeLessThan(0);
      expect(VERSIONS[i - 1].date < VERSIONS[i].date).toBe(true);
    }
  });
  it('puts every version in its era with its CLI and links', () => {
    expect(['v0.2', 'v0.4', 'v0.5', 'v0.9', 'v0.10', 'v1.5', 'v1.6'].map(eraOf)).toEqual(['A', 'A', 'B', 'B', 'C', 'C', 'D']);
    const by = (id: string) => VERSIONS.find((v) => v.id === id)!;
    expect(by('v0.4').clis).toEqual(['kubecfg']);
    expect(by('v0.10').clis).toEqual(['kubectl', 'kubecfg']);
    expect(by('v0.11').clis).toEqual(['kubectl']);
    expect(by('v0.4').links.releaseNotes).toBe('https://github.com/kubernetes/kubernetes/releases/tag/v0.4');
    expect(by('v1.2').links.releaseNotes).toMatch(/CHANGELOG-1\.2\.md$/);
    expect(by('v1.3').links.docs).toBe('https://github.com/kubernetes/kubernetes/tree/v1.3.0/docs');
    expect(by('v1.20').links.docs).toBe('https://github.com/kubernetes/website/tree/release-1.20/content/en/docs');
    expect(by('v1.36').links.docs).toBe('https://v1-36.docs.kubernetes.io/docs/home/');
    for (const v of VERSIONS) {
      expect(v.links.docs).toMatch(/^https:\/\//);
      expect(publishEra(v.id)).toBe(v.era);
    }
  });
});

describe('time machine manifest', () => {
  const sha = (c: string) => c.repeat(64);
  const manifest = { format: 'dt.time-machine/v1', objects: 'objects/', encoding: 'zstd', versions: { 'v0.4': { era: 'A', wasm: { sha256: sha('a'), bytes: 10 }, wasmExec: { sha256: sha('b') } } } };
  const fakeFetch = (files: Record<string, { body?: unknown; type?: string; status?: number }>) => (async (url: string | URL) => {
    const f = files[String(url)];
    if (!f) return new Response('<html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    return new Response(f.body === undefined ? '' : JSON.stringify(f.body), { status: f.status ?? 200, headers: { 'Content-Type': f.type ?? 'application/json' } });
  }) as typeof fetch;

  it('validates the manifest', () => {
    expect(parseManifest(manifest).versions['v0.4'].era).toBe('A');
    expect(() => parseManifest({ ...manifest, format: 'x' })).toThrow(/format/);
    expect(() => parseManifest({ ...manifest, versions: { 'v0.4': { era: 'A', wasm: { sha256: 'no', bytes: 1 }, wasmExec: { sha256: sha('b') } } } })).toThrow(/wasm/);
    expect(sourceFromManifest(parseManifest(manifest), 'https://x/rv64/time-machine/time-machine.json', 'v0.4')).toEqual({
      kind: 'object', api: 'kubeTM', base: 'https://x/rv64/time-machine/objects/', wasm: { sha256: sha('a'), bytes: 10 }, encoding: 'zstd',
      wasmExecUrl: `https://x/rv64/time-machine/objects/${sha('b')}.js`,
    });
  });
  it('resolves a version from the dev directory, the manifest, or the kube-wasm node for v1.37', async () => {
    const page = 'https://x/';
    const f = fakeFetch({
      'https://x/rv64/time-machine/time-machine.json': { body: manifest },
      'https://x/rv64/node/node.json': { body: { objects: 'objects/', encoding: 'zstd', kubeWasm: { sha256: sha('c'), bytes: 5 }, wasmExec: { sha256: sha('d') } } },
      'https://x/tm-dev/tm-v1.5.wasm': { body: {} },
    });
    expect((await resolveSource('v0.4', { pageUrl: page, fetch: f }))?.api).toBe('kubeTM');
    expect(await resolveSource('v1.37', { pageUrl: page, fetch: f })).toMatchObject({ api: 'kubeWasm', base: 'https://x/rv64/node/objects/', wasm: { sha256: sha('c') } });
    expect(await resolveSource('v1.5', { pageUrl: page, fetch: f, dev: '/tm-dev' })).toEqual({ kind: 'url', api: 'kubeTM', wasmUrl: 'https://x/tm-dev/tm-v1.5.wasm', wasmExecUrl: 'https://x/tm-dev/wasm_exec.js' });
    expect(await resolveSource('v0.9', { pageUrl: page, fetch: f })).toBeNull();
    expect(devOverrides('?tm-dev=/d/&tm=/m.json')).toEqual({ dev: '/d/', manifest: '/m.json' });
  });
  it('fills what a build does not report from the version data', () => {
    expect(defaultInfo('v0.4')).toMatchObject({ cli: 'kubecfg', era: 'A', storage: 'etcd2', etcd: '127.0.0.1:4001' });
    expect(defaultInfo('v0.7')).toMatchObject({ cli: 'kubectl', clis: ['kubectl', 'kubecfg'], era: 'B' });
    expect(defaultInfo('v1.20')).toMatchObject({ cli: 'kubectl', era: 'D', storage: 'etcd3', etcd: undefined });
  });
});

describe('time machine publish.mjs', () => {
  it('stores builds by content and writes a manifest the page accepts', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-pub-'));
    const input = path.join(dir, 'in');
    const out = path.join(dir, 'out');
    fs.mkdirSync(input);
    const wasm = (n: number) => Buffer.concat([Buffer.from('0061736d01000000', 'hex'), Buffer.alloc(n, 7)]);
    fs.writeFileSync(path.join(input, 'tm-v0.4.wasm'), wasm(100));
    fs.writeFileSync(path.join(input, 'tm-v1.5.wasm'), wasm(200));
    fs.writeFileSync(path.join(input, 'wasm_exec.js'), '// go');
    const r = await publish({ input, out, encoding: 'gzip', log: () => {} });
    const m = parseManifest(JSON.parse(fs.readFileSync(path.join(out, 'time-machine.json'), 'utf8')));
    expect(Object.keys(m.versions)).toEqual(['v0.4', 'v1.5']);
    expect(m.versions['v0.4'].era).toBe('A');
    expect(m.versions['v1.5'].era).toBe('C');
    expect(m.versions['v0.4'].wasmExec.sha256).toBe(m.versions['v1.5'].wasmExec.sha256);
    expect(fs.existsSync(path.join(out, 'objects', `${m.versions['v0.4'].wasm.sha256}.gzip`))).toBe(true);
    expect(r.added).toBe(3);
    const sums = fs.readFileSync(path.join(out, 'SHA256SUMS'), 'utf8').trim().split('\n');
    expect(sums).toHaveLength(3);
    // A second run with one new build keeps the old version and the old objects.
    fs.rmSync(path.join(input, 'tm-v1.5.wasm'));
    fs.writeFileSync(path.join(input, 'tm-v1.6.wasm'), wasm(300));
    const r2 = await publish({ input, out, encoding: 'gzip', log: () => {} });
    expect(Object.keys(r2.manifest.versions).sort()).toEqual(['v0.4', 'v1.5', 'v1.6']);
    expect(r2.manifest.versions['v1.6'].era).toBe('D');
    await expect(publish({ input, out, encoding: 'zstd', log: () => {} })).rejects.toThrow(/gzip/);
    fs.rmSync(dir, { recursive: true });
  });
});

describe('time machine node profiles', () => {
  it('follows what each tag’s kubelet did', () => {
    const p = (v: string) => nodeProfile(v);
    expect(p('v0.2').podInfo).toBe('dockerMap');
    expect(p('v0.4')).toMatchObject({ manifests: 'etcd-hosts', podInfo: 'map', nodeStatus: 'none', registers: false, lease: false, conditionTrue: 'Full' });
    expect(p('v0.5').manifests).toBe('etcd-boundpods');
    expect(p('v0.7').podInfo).toBe('containerInfo');
    expect(p('v0.9').podInfo).toBe('statusResult');
    expect(p('v0.13')).toMatchObject({ manifests: 'api', podInfo: 'statusResult', nodeStatus: 'none' });
    expect(p('v0.14')).toMatchObject({ podInfo: 'none', nodeStatus: 'update', conditionTrue: 'True' });
    expect(p('v0.16').nodeStatus).toBe('status');
    expect(p('v0.18')).toMatchObject({ registers: true, apiPreference: ['v1beta1', 'v1beta3'] });
    expect(p('v0.19').apiPreference[0]).toBe('v1');
    expect(p('v1.13').lease).toBe(false);
    expect(p('v1.14').lease).toBe(true);
  });
});

describe('time machine wire shapes', () => {
  it('builds paths per API version', () => {
    expect(podPath('v1beta1', 'default', 'hello', 'status')).toBe('/api/v1beta1/pods/hello/status?namespace=default');
    expect(podPath('v1', 'default', 'hello', 'status')).toBe('/api/v1/namespaces/default/pods/hello/status');
    expect(nodesPath('v1beta1')).toBe('/api/v1beta1/minions');
    expect(nodePath('v1beta3', 'node-1', 'status')).toBe('/api/v1beta3/nodes/node-1/status');
  });
  it('reads pods of every era', () => {
    expect(normalizePod(fixture('v1beta1-pod.json'), 'v1beta1')).toMatchObject({ name: 'hello', namespace: 'default', node: 'node-2', phase: 'Running', bindingField: 'desiredState.host', podIP: '10.244.2.2' });
    expect(normalizePod({ ...fixture('v1beta1-pod.json'), currentState: { status: 'Waiting' }, desiredState: { manifest: { containers: [] } } }, 'v1beta1')).toMatchObject({ node: undefined, phase: 'Pending' });
    expect(normalizePod(fixture('v1beta3-pod.json'), 'v1beta3')).toMatchObject({ name: 'hello', node: 'node-1', phase: 'Pending', bindingField: 'spec.host' });
    const v1 = normalizePod(fixture('v1-pod.json'), 'v1');
    expect(v1).toMatchObject({ name: 'hello', node: expect.stringMatching(/^node-\d$/), phase: 'Running', bindingField: 'spec.nodeName', job: false });
    expect(v1.containers).toEqual([{ name: 'hello', image: 'nginx' }]);
  });
  it('reads nodes of every era', () => {
    expect(normalizeNode({ kind: 'Minion', id: 'node-1', hostIP: '10.240.0.11' }, 'v1beta1')).toMatchObject({ name: 'node-1', ready: 'Unknown' });
    expect(normalizeNode({ id: 'node-1', status: { conditions: [{ kind: 'Ready', status: 'Full' }] } }, 'v1beta1').ready).toBe('True');
    expect(normalizeNode(fixture('v1-node.json'), 'v1')).toMatchObject({ name: 'node-1', ready: 'True', ip: '10.240.0.11', cpu: '2', pods: '20' });
  });
  it('parses the etcd value a kubelet of 2014 read', () => {
    const list = fixture('v1beta1-containermanifestlist.json');
    expect(parseBoundPods('etcd-hosts', JSON.stringify(list))).toEqual([{ namespace: 'default', name: 'hello', uid: 'b6f1-hello', containers: [{ name: 'hello', image: 'nginx' }], once: false }]);
    // v0.3: restartPolicy never in the manifest makes a pod that runs once.
    const once = { items: [{ ...list.items[0], restartPolicy: { never: {} } }] };
    expect(parseBoundPods('etcd-hosts', JSON.stringify(once))[0].once).toBe(true);
    const bound = fixture('v1beta1-boundpods.json');
    expect(parseBoundPods('etcd-boundpods', JSON.stringify(bound))).toEqual([{ namespace: 'default', name: 'web-x1z9a', uid: '7d0c', containers: [{ name: 'web', image: 'nginx' }], once: false }]);
    expect(parseBoundPods('etcd-hosts', undefined)).toEqual([]);
  });
  it('answers /podInfo in the shape each apiserver decoded', () => {
    const pod = { name: 'hello', namespace: 'default', containers: [{ name: 'hello', image: 'nginx' }] };
    const map = podInfoBody('map', pod, node, '10.244.1.2', clock.now());
    expect(Object.keys(map)).toEqual(['net', 'hello']);
    expect(map.net).toEqual({ state: { running: { startedAt: clock.now() } }, restartCount: 0, podIP: '10.244.1.2', image: 'kubernetes/pause:latest' });
    expect(podInfoBody('dockerMap', pod, node, '10.244.1.2', clock.now())).toMatchObject({ net: { NetworkSettings: { IPAddress: '10.244.1.2' } }, hello: { State: { Running: true } } });
    expect(podInfoBody('containerInfo', pod, node, '10.244.1.2', clock.now())).toMatchObject({ kind: 'PodContainerInfo', apiVersion: 'v1beta1', containerInfo: { hello: { podIP: '10.244.1.2' } } });
    expect(podInfoBody('statusResult', pod, node, '10.244.1.2', clock.now())).toMatchObject({ kind: 'PodStatusResult', apiVersion: 'v1beta1', state: { status: 'Running', host: 'node-1', podIP: '10.244.1.2' } });
    // A pod that ran once: its containers have exited with code 0.
    expect(podInfoBody('dockerMap', pod, node, '10.244.1.2', clock.now(), clock.now())).toMatchObject({ hello: { State: { Running: false, ExitCode: 0 } } });
    expect(podInfoBody('map', pod, node, '10.244.1.2', clock.now(), clock.now())).toMatchObject({ hello: { state: { termination: { exitCode: 0 } } } });
  });
  it('writes pod status as the kubelet of each version did', () => {
    const b1 = withPodStatus(fixture('v1beta1-pod.json'), 'v1beta1', 'v0.14', node, '10.244.1.5', 'Running', clock);
    expect(b1.currentState).toMatchObject({ status: 'Running', host: 'node-1', hostIP: '10.240.0.11', podIP: '10.244.1.5', info: { hello: { state: { running: {} } } } });
    const v1 = withPodStatus(fixture('v1-pod-pending.json'), 'v1', 'v1.37', node, '10.244.1.5', 'Running', clock);
    expect(v1.status).toMatchObject({ phase: 'Running', podIP: '10.244.1.5', podIPs: [{ ip: '10.244.1.5' }], hostIP: '10.240.0.11' });
    expect(v1.status.containerStatuses[0]).toMatchObject({ name: 'hello', ready: true, state: { running: { startedAt: clock.now() } } });
    expect(v1.status.containerStatuses[0].containerID).toMatch(/^containerd:\/\//);
    expect(v1.metadata.resourceVersion).toBe(fixture('v1-pod-pending.json').metadata.resourceVersion);
    const done = withPodStatus(fixture('v1-pod-pending.json'), 'v1', 'v1.10', node, '10.244.1.5', 'Succeeded', clock);
    expect(done.status.phase).toBe('Succeeded');
    expect(done.status.podIPs).toBeUndefined();
    expect(done.status.containerStatuses[0].containerID).toMatch(/^docker:\/\//);
    expect(done.status.containerStatuses[0].state.terminated.exitCode).toBe(0);
  });
  it('registers and heartbeats nodes in the version’s shape', () => {
    const n = nodeObject(node, 'v1', 'v1.20', clock);
    expect(n).toMatchObject({ kind: 'Node', metadata: { name: 'node-1' }, spec: { externalID: 'node-1' }, status: { capacity: { cpu: '2', memory: '4096Mi', pods: '20' } } });
    const s = withNodeStatus(fixture('v1-node.json'), node, 'v1', 'v1.37', 'True', clock);
    const ready = s.status.conditions.find((c: Obj) => c.type === 'Ready');
    expect(ready).toMatchObject({ status: 'True', reason: 'KubeletReady', lastHeartbeatTime: clock.now() });
    expect(ready.lastTransitionTime).toBe(fixture('v1-node.json').status.conditions.find((c: Obj) => c.type === 'Ready').lastTransitionTime);
    const m = withNodeStatus({ kind: 'Minion', id: 'node-1', resourceVersion: 7 }, node, 'v1beta1', 'v0.14', 'True', clock);
    expect(m).toMatchObject({ resourceVersion: 7, hostIP: '10.240.0.11', status: { conditions: [{ kind: 'Ready', status: 'True' }] } });
  });
});

/** An Http that answers from a table of recorded exchanges and records what was sent. */
function replay(table: Record<string, { status: number; body?: Obj }>) {
  const sent: { method: string; path: string; body?: Obj }[] = [];
  const http: Http = async (method, p, body) => {
    sent.push({ method, path: p, body: body as Obj | undefined });
    const hit = table[`${method} ${p}`];
    return hit ? { status: hit.status, body: hit.body } : { status: 404, body: { kind: 'Status', code: 404 } };
  };
  return { http, sent };
}

describe('time machine node emulator', () => {
  it('v0.4: serves /healthz and /podInfo for the pods it found in etcd', async () => {
    const { http } = replay({});
    const events: string[] = [];
    const core = new NodeCore('v0.4', [node], http, (e) => events.push(e.text.en), clock);
    core.setBound('node-1', parseBoundPods('etcd-hosts', JSON.stringify(fixture('v1beta1-containermanifestlist.json'))));
    expect(core.serve('node-1', 'GET', new URL('http://node-1:10250/healthz'))).toMatchObject({ status: 200, body: 'ok' });
    const a = core.serve('node-1', 'GET', new URL('http://node-1:10250/podInfo?podID=hello&podNamespace=etcd'));
    expect(a.status).toBe(200);
    expect(JSON.parse(a.body)).toMatchObject({ net: { podIP: '10.244.1.2' }, hello: { image: 'nginx' } });
    expect(core.serve('node-1', 'GET', new URL('http://node-1:10250/podInfo?podID=nope')).status).toBe(404);
    expect(events.some((e) => /found pod hello/.test(e))).toBe(true);
    core.setBound('node-1', []);
    expect(core.serve('node-1', 'GET', new URL('http://node-1:10250/podInfo?podID=hello')).status).toBe(404);
  });
  it('v0.9: answers the versioned /api/v1beta1/podInfo with a PodStatusResult', () => {
    const core = new NodeCore('v0.9', [node], replay({}).http, () => {}, clock);
    core.setBound('node-1', parseBoundPods('etcd-boundpods', JSON.stringify(fixture('v1beta1-boundpods.json'))));
    const a = core.serve('node-1', 'GET', new URL('http://10.240.0.11:10250/api/v1beta1/podInfo?podID=web-x1z9a&podNamespace=default'));
    expect(JSON.parse(a.body)).toMatchObject({ kind: 'PodStatusResult', state: { status: 'Running', host: 'node-1' } });
  });
  it('v0.14: posts pod status with PUT .../status and node status with PUT on the minion (v1beta1)', async () => {
    const pending = { ...fixture('v1beta1-pod.json'), desiredState: { ...fixture('v1beta1-pod.json').desiredState, host: 'node-1' }, currentState: { status: 'Pending' } };
    const { http, sent } = replay({
      'GET /api': { status: 200, body: { versions: ['v1beta1', 'v1beta2', 'v1beta3'] } },
      'GET /api/v1beta1/pods': { status: 200, body: { kind: 'PodList', items: [pending] } },
      'PUT /api/v1beta1/pods/hello/status?namespace=default': { status: 200, body: {} },
      'GET /api/v1beta1/minions/node-1': { status: 200, body: { kind: 'Minion', id: 'node-1', resourceVersion: 3 } },
      'PUT /api/v1beta1/minions/node-1': { status: 200, body: {} },
    });
    const core = new NodeCore('v0.14', [node], http, () => {}, clock);
    expect(await core.discover()).toBe('v1beta1');
    await core.syncPods();
    const put = sent.find((s) => s.method === 'PUT' && s.path.startsWith('/api/v1beta1/pods/'))!;
    expect(put.body!.currentState).toMatchObject({ status: 'Running', host: 'node-1', podIP: '10.244.1.2' });
    await core.beat();
    const nodePut = sent.find((s) => s.path === '/api/v1beta1/minions/node-1' && s.method === 'PUT')!;
    expect(nodePut.body).toMatchObject({ id: 'node-1', resourceVersion: 3, status: { conditions: [{ kind: 'Ready', status: 'True' }] } });
    // Nothing more to post on the next pass: the status is already Running.
    const before = sent.length;
    await core.syncPods();
    expect(sent.slice(before).filter((s) => s.method === 'PUT')).toHaveLength(0);
  });
  it('v1.37 (recorded): registers, renews the Lease, posts pod status and confirms deletion', async () => {
    const pending = fixture('v1-pod-pending.json');
    const deleting = { ...fixture('v1-pod.json'), metadata: { ...fixture('v1-pod.json').metadata, name: 'gone', deletionTimestamp: '2026-12-13T00:00:00Z' }, spec: { ...fixture('v1-pod.json').spec, nodeName: 'node-1' } };
    const { http, sent } = replay({
      'GET /api': { status: 200, body: fixture('v1-api.json') },
      'POST /api/v1/nodes': { status: 201, body: {} },
      'GET /api/v1/nodes/node-1': { status: 200, body: fixture('v1-node.json') },
      'PUT /api/v1/nodes/node-1/status': { status: 200, body: {} },
      'POST /apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases': { status: 201, body: {} },
      'GET /api/v1/pods': { status: 200, body: { kind: 'PodList', items: [{ ...pending, spec: { ...pending.spec, nodeName: 'node-1' } }, deleting] } },
      'PUT /api/v1/namespaces/default/pods/hello/status': { status: 200, body: {} },
      'DELETE /api/v1/namespaces/default/pods/gone': { status: 200, body: {} },
    });
    const core = new NodeCore('v1.37', [node], http, () => {}, clock);
    expect(await core.discover()).toBe('v1');
    await core.register();
    expect(sent.find((s) => s.method === 'POST' && s.path === '/api/v1/nodes')!.body).toMatchObject({ kind: 'Node', apiVersion: 'v1', metadata: { name: 'node-1' } });
    await core.beat();
    expect(sent.find((s) => s.method === 'POST' && s.path.includes('/leases'))!.body).toMatchObject({ kind: 'Lease', spec: { holderIdentity: 'node-1', leaseDurationSeconds: 40 } });
    await core.syncPods();
    expect(sent.find((s) => s.path === '/api/v1/namespaces/default/pods/hello/status')!.body!.status).toMatchObject({ phase: 'Running', hostIP: '10.240.0.11' });
    expect(sent.find((s) => s.method === 'DELETE')!.body).toMatchObject({ gracePeriodSeconds: 0 });
  });
});

describe('time machine examples', () => {
  it('offers manifests in each era’s API and the era’s first commands', () => {
    expect(examples('v0.4').map((e) => e.name)).toEqual(['pod.json', 'rc.json']);
    expect(JSON.parse(examples('v0.4')[0].text)).toMatchObject({ kind: 'Pod', apiVersion: 'v1beta1', id: 'hello' });
    expect(examples('v1.0')[0].text).toMatch(/^apiVersion: v1\nkind: Pod/);
    expect(examples('v1.5')[1].text).toMatch(/extensions\/v1beta1/);
    expect(examples('v1.37')[1].text).toMatch(/apps\/v1/);
    expect(firstCommands('v0.4')[0].line).toBe('kubecfg list minions');
    expect(firstCommands('v0.12')[0].line).toBe('kubectl get minions');
    expect(firstCommands('v1.37').map((c) => c.line)).toEqual(['kubectl get nodes', 'kubectl get pods', 'kubectl create -f ~/pod.yaml', 'kubectl create -f ~/deployment.yaml']);
  });
});
