// The facts bridge of the real cluster in the tab (real-facts.ts): fixtures
// recorded from kube.wasm (tools/kube-wasm/test/record-facts.mjs) are mapped
// to facts.k8s, and the very checks of the k8s-1 lessons judge them the way
// they judge the simulator: the right solution passes, a wrong one fails
// with its own explanation.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { registry } from '../src/core/registry';
import type { Facts, Section, Task } from '../src/core/types';
import { auditDecisions, fullImageName, missingImages, NODE_IMAGES, realK8sFacts } from '../src/engine/kube-lite/real-facts';
import type { Obj } from '../src/engine/kube-lite/util';
import { bounded, taskOnReal, withoutLeakedWarnings } from '../src/app/real-engine';

interface Fixture { list: Obj; audit: Obj[]; transcript: { line: string; stdout: string; stderr: string; code: number }[] }
const fixture = (name: string): Fixture => JSON.parse(readFileSync(new URL(`./fixtures/kube-real/${name}.json`, import.meta.url), 'utf8'));

function task(lessonId: string, sectionId: string, id: string): Task {
  const s = registry.lessons.get(lessonId)!.sections.find((x) => x.id === sectionId) as Section & { kind: 'terminal' };
  return s.tasks.find((x) => x.id === id)!;
}

/** Facts of the lesson terminal on the real engine after the fixture's commands; `last` picks the command whose output is the last one. */
function facts(f: Fixture, last?: (line: string) => boolean): Facts {
  const lines = f.audit.map((e) => JSON.stringify(e)).join('\n');
  const upTo = last ? f.transcript.findIndex((x) => last(x.line)) + 1 : f.transcript.length;
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'vm', machine: 'laptop', kernel: '', at: '' },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/home/learner',
    hostname: 'laptop',
    vars: {},
    procs: [],
    files: {},
    term: { main: f.transcript.slice(0, upTo).map((x) => ({ line: `kubectl ${x.line}`, exit: x.code, out: x.stdout + x.stderr })) },
    k8s: realK8sFacts(f.list, auditDecisions(lines)),
  };
}

describe('real-facts: mapping', () => {
  it('maps the List of kubectl get -A -o json to the simulator’s facts shape', () => {
    const k = realK8sFacts(fixture('access-right').list);
    expect(k.env).toBe('real');
    expect(k.deployments.find((d) => d.ns === 'prod' && d.name === 'web')).toMatchObject({ replicas: 2, image: 'trainer/web:1.0' });
    expect(k.pods.filter((p) => p.ns === 'prod' && p.owner.startsWith('ReplicaSet/web-'))).toHaveLength(2);
    expect(k.services.find((s) => s.name === 'kubernetes')).toMatchObject({ ns: 'default', type: 'ClusterIP' });
    expect(k.rbac!.objects.some((o) => o.kind === 'RoleBinding' && o.metadata.name === 'developer-pod-reader')).toBe(true);
    expect(k.objects.every((o) => !o.metadata.managedFields)).toBe(true);
    expect(k.objects.some((o) => o.kind === 'Event' || o.kind === 'Lease')).toBe(false);
  });

  it('reads authorization decisions from the audit log, impersonation and access reviews included', () => {
    const d = auditDecisions(fixture('access-right').audit.map((e) => JSON.stringify(e)).join('\n'));
    expect(d).toContainEqual(expect.objectContaining({ user: 'developer', verb: 'list', resource: 'pods', namespace: 'prod', allowed: true }));
    expect(d).toContainEqual(expect.objectContaining({ user: 'developer', verb: 'delete', resource: 'pods', namespace: 'prod', allowed: false }));
    expect(d.some((x) => x.user === 'admin' || x.user.startsWith('system:node:'))).toBe(false);
  });

  it('names images the way containerd does and knows what the node lacks', () => {
    expect(fullImageName('busybox:1.37.0')).toBe('docker.io/library/busybox:1.37.0');
    expect(fullImageName('trainer/web:1.0')).toBe('docker.io/trainer/web:1.0');
    expect(fullImageName('ghcr.io/x/y')).toBe('ghcr.io/x/y:latest');
    expect(missingImages(['busybox:1.37.0', 'trainer/web:1.0', 'trainer/hog'])).toEqual([]);
    expect(missingImages(['trainer/web:typo', 'postgres:17'])).toEqual(['trainer/web:typo', 'postgres:17']);
  });

  it('bounds long commands with flags before the container command', () => {
    expect(bounded(['exec', 'deploy/web', '--', 'printenv', 'GREETING'])).toEqual(['exec', 'deploy/web', '--request-timeout=60s', '--', 'printenv', 'GREETING']);
    expect(bounded(['exec', '-it', 'web', '--', 'sh', '-t'])).toEqual(['exec', '-i', 'web', '--request-timeout=60s', '--', 'sh', '-t']);
    expect(bounded(['delete', 'pod', 'api'])).toEqual(['delete', 'pod', 'api', '--timeout=3m']);
    expect(bounded(['delete', 'pod', 'api', '--wait=false'])).toEqual(['delete', 'pod', 'api', '--wait=false']);
    expect(bounded(['drain', 'kuberoot-000002', '--ignore-daemonsets'])).toEqual(['drain', 'kuberoot-000002', '--ignore-daemonsets', '--timeout=3m']);
    expect(bounded(['logs', 'web'])).toEqual(['logs', 'web', '--request-timeout=60s']);
  });

  it('drops the endpoints warning that leaks into other commands', () => {
    const w = 'Warning: v1 Endpoints is deprecated in v1.33+; use discovery.k8s.io/v1 EndpointSlice\n';
    expect(withoutLeakedWarnings(w, ['exec', 'deploy/web', '--', 'printenv', 'GREETING'])).toBe('');
    expect(withoutLeakedWarnings(`${w}error: x\n`, ['exec', 'web'])).toBe('error: x\n');
    expect(withoutLeakedWarnings(w, ['get', 'endpoints'])).toBe(w);
  });

  it('lists exactly the tags of the site registry, plus the offline busybox', () => {
    const list = readFileSync(new URL('../../tools/trainer-images/site-registry.txt', import.meta.url), 'utf8');
    const tags = list.split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean).map((l) => `docker.io/${l.split(/\s+/)[0]}`);
    expect([...NODE_IMAGES].sort()).toEqual(['docker.io/library/busybox:1.37.0', ...tags].sort());
  });
});

describe('real-facts: k8s-1 checks on recorded real clusters', () => {
  it('k8s-1.config: ConfigMap from an env file and a Secret', () => {
    const cm = task('k8s-1.config', 'lab', 'cm');
    const wrong = evaluateCheck(cm.check, facts(fixture('config-wrong')));
    expect(wrong.pass).toBe(false);
    expect(wrong.say).toBe(cm.check.fail![0].say);
    expect(evaluateCheck(cm.check, facts(fixture('config-right'))).pass).toBe(true);
    const secret = task('k8s-1.config', 'lab', 'secret');
    expect(evaluateCheck(secret.check, facts(fixture('config-right'), (l) => l === 'get secret db -o yaml')).pass).toBe(true);
    expect(evaluateCheck(secret.check, facts(fixture('config-wrong'))).pass).toBe(false);
  });

  it('k8s-1.access lab-who: own rights, the developer’s rights, the Forbidden message', () => {
    const f = fixture('access-cluster-wide');
    expect(evaluateCheck(task('k8s-1.access', 'lab-who', 'mine').check, facts(f, (l) => l === 'auth can-i --list')).pass).toBe(true);
    expect(evaluateCheck(task('k8s-1.access', 'lab-who', 'mine').check, facts(f, (l) => l.includes('--as=developer'))).pass).toBe(false);
    expect(evaluateCheck(task('k8s-1.access', 'lab-who', 'dev-list').check, facts(f, (l) => l === 'auth can-i --list --as=developer -n prod')).pass).toBe(true);
    expect(evaluateCheck(task('k8s-1.access', 'lab-who', 'dev-list').check, facts(f, (l) => l === 'auth can-i --list')).pass).toBe(false);
    expect(evaluateCheck(task('k8s-1.access', 'lab-who', 'forbidden').check, facts(f, (l) => l === '--context developer -n prod get pods')).pass).toBe(true);
  });

  it('k8s-1.access lab-grant: a RoleBinding in prod passes, a ClusterRoleBinding fails with its explanation', () => {
    const role = task('k8s-1.access', 'lab-grant', 'role');
    const wide = evaluateCheck(role.check, facts(fixture('access-cluster-wide')));
    expect(wide.pass).toBe(false);
    expect(wide.say).toBe(role.check.fail![2].say);
    expect(evaluateCheck(role.check, facts(fixture('access-right'))).pass).toBe(true);
    const verify = task('k8s-1.access', 'lab-grant', 'verify');
    expect(evaluateCheck(verify.check, facts(fixture('access-right'))).pass).toBe(true);
    expect(evaluateCheck(verify.check, facts(fixture('access-cluster-wide'))).pass).toBe(false);
  });
});

describe('real-facts: which k8s-1 tasks run on the real engine', () => {
  it('every task of a terminal that offers the real cluster says how it runs there', () => {
    for (const l of registry.lessons.values()) {
      if (l.block !== 'k8s-1') continue;
      for (const s of l.sections) {
        if (s.kind !== 'terminal' || !s.tasks.some((x) => x.real && !('simOnly' in x.real))) continue;
        for (const x of s.tasks) expect(x.real, `${l.id}/${s.id}/${x.id}`).toBeTruthy();
      }
    }
    expect(taskOnReal(task('k8s-1.config', 'lab', 'cm'))).toEqual({ runs: true });
    expect(taskOnReal(task('k8s-1.config', 'lab', 'env'))).toEqual({ runs: true });
    expect(taskOnReal({ ...task('k8s-1.config', 'lab', 'env'), real: { images: ['postgres:17'] } }).missing).toEqual(['postgres:17']);
  });
});

describe('RealTimeline', () => {
  it('turns successive lists into ADDED, MODIFIED and DELETED changes', async () => {
    const { RealTimeline } = await import('../src/engine/kube-lite/real-facts');
    const pod = (uid: string, rv: string, name = 'web') => ({ kind: 'Pod', metadata: { uid, resourceVersion: rv, name, namespace: 'default' }, status: { phase: 'Running' } });
    const tl = new RealTimeline();
    tl.observe({ items: [pod('a', '1')] });
    expect(tl.events).toEqual([]);
    tl.observe({ items: [pod('a', '2'), pod('b', '3', 'api')] });
    tl.observe({ items: [pod('b', '3', 'api')] });
    expect(tl.events.map((e) => `${e.type} ${e.name}`)).toEqual(['MODIFIED web', 'ADDED api', 'DELETED web']);
    tl.reset();
    expect(tl.events).toEqual([]);
  });

  it('notes a write seen between two lists, which a controller undid before the next one', async () => {
    const { RealTimeline } = await import('../src/engine/kube-lite/real-facts');
    const deploy = (rv: string, replicas: number) => ({ kind: 'Deployment', metadata: { uid: 'd', resourceVersion: rv, name: 'shop', namespace: 'shop' }, spec: { replicas } });
    const other = { kind: 'Pod', metadata: { uid: 'p', resourceVersion: '1', name: 'x', namespace: 'shop' } };
    const tl = new RealTimeline();
    tl.observePart([deploy('2', 5)]);
    expect(tl.events).toEqual([]);
    tl.observe({ items: [deploy('1', 2), other] });
    tl.observePart([deploy('2', 5)]);
    tl.observePart([deploy('2', 5)]);
    tl.observe({ items: [deploy('3', 2), other] });
    expect(tl.events.map((e) => `${e.type} ${e.name}`)).toEqual(['MODIFIED shop', 'MODIFIED shop']);
  });
});

describe('dnsHosts', () => {
  it('names Services by their ClusterIP and the endpoints of headless Services by hostname', async () => {
    const { dnsHosts } = await import('../src/engine/kube-lite/real-dns');
    const hosts = dnsHosts([
      { kind: 'Service', metadata: { name: 'web', namespace: 'shop' }, spec: { clusterIP: '10.96.4.2' } },
      { kind: 'Service', metadata: { name: 'db', namespace: 'default' }, spec: { clusterIP: 'None' } },
      { kind: 'EndpointSlice', metadata: { namespace: 'default', labels: { 'kubernetes.io/service-name': 'db' } }, endpoints: [{ hostname: 'db-0', addresses: ['10.244.0.7'], conditions: { ready: true } }, { hostname: 'db-1', addresses: ['10.244.0.8'], conditions: { ready: false } }] },
    ]);
    expect(hosts.trim().split('\n')).toEqual(['db-0.db.default.svc.cluster.local 10.244.0.7', 'db.default.svc.cluster.local 10.244.0.7', 'web.shop.svc.cluster.local 10.96.4.2']);
  });
});

describe('real-facts: StatefulSets as the simulator has them', () => {
  it('lists the pods by ordinal with the claims they mount, and the template claims with their volume', () => {
    const sts = { kind: 'StatefulSet', metadata: { namespace: 'default', name: 'web', uid: 's1' }, spec: { replicas: 2, volumeClaimTemplates: [{ metadata: { name: 'data' } }] }, status: { readyReplicas: 1 } };
    const pod = (n: number, ready: boolean) => ({ kind: 'Pod', metadata: { namespace: 'default', name: `web-${n}`, labels: { 'apps.kubernetes.io/pod-index': String(n) }, ownerReferences: [{ controller: true, uid: 's1' }] }, spec: { volumes: [{ name: 'data', persistentVolumeClaim: { claimName: `data-web-${n}` } }, { name: 'cache', emptyDir: {} }] }, status: { conditions: [{ type: 'Ready', status: ready ? 'True' : 'False' }] } });
    const claim = (name: string, volume?: string) => ({ kind: 'PersistentVolumeClaim', metadata: { namespace: 'default', name }, spec: { volumeName: volume }, status: { phase: volume ? 'Bound' : 'Pending' } });
    const f = realK8sFacts({ items: [sts, pod(0, true), pod(1, false), claim('data-web-0', 'pv-a'), claim('data-web-1'), claim('data-other-0', 'pv-x')] });
    expect(f.statefulsets).toEqual([{
      ns: 'default', name: 'web', replicas: 2, ready: 1, currentRevision: undefined, updateRevision: undefined,
      ordinals: [{ name: 'web-0', ordinal: 0, ready: true, pvcs: ['data-web-0'] }, { name: 'web-1', ordinal: 1, ready: false, pvcs: ['data-web-1'] }],
      pvcs: [{ name: 'data-web-0', phase: 'Bound', volume: 'pv-a' }, { name: 'data-web-1', phase: 'Pending', volume: undefined }],
    }]);
  });
});
