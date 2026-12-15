// The Time Machine task engine: task data against the verified stops, the
// slider arithmetic, the line diff, the goal checks and fact reading per era.
// Discovery fixtures v1.6-apis*.json are recorded from the v1.6 build
// (kubectl get --raw); the v1beta1 pod is written from the tag's types.go.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { href, parseRoute } from '../src/core/router';
import { TASK_IDS, TASK_STOPS } from '../src/blocks/time-machine/data/tasks-stops';
import { featureById } from '../src/blocks/time-machine/data/features';
import { compareVersions, versionById, VERSIONS } from '../src/blocks/time-machine/data/versions';
import { axisIndex, previousStop, snapIndex, stopAt, taskById, TASKS } from '../src/blocks/time-machine/tasks';
import { lineDiff } from '../src/blocks/time-machine/tasks/diff';
import { apiFacts, type Facts, type ObjectView } from '../src/blocks/time-machine/tasks/facts';
import { evaluate, evaluateGoals, getPath } from '../src/blocks/time-machine/tasks/goals';
import type { Http } from '../src/engine/time-machine/nodes/kubelet';

const FIX = path.join(__dirname, 'fixtures/time-machine');
const fixture = (name: string) => JSON.parse(fs.readFileSync(path.join(FIX, name), 'utf8'));

describe('time machine task routes', () => {
  it('parses and round-trips task, compare and frame routes', () => {
    for (const c of ['#/time-machine/task/replicas', '#/time-machine/task/replicas/v1.6', '#/time-machine/compare/replicas/v1.6/v1.37', '#/time-machine/frame/replicas/v1.19', '#/time-machine/frame/replicas/v1.19/before'])
      expect(href(parseRoute(c))).toBe(c);
    expect(parseRoute('#/time-machine/task/replicas/v1.6')).toEqual({ name: 'time-machine', view: 'task', task: 'replicas', version: 'v1.6' });
    expect(parseRoute('#/time-machine/frame/replicas/v1.19/after').name).toBe('notfound');
    expect(parseRoute('#/time-machine/compare/replicas/v1.6').name).toBe('notfound');
  });
});

describe('time machine task data', () => {
  it('every task matches the verified stops of data/tasks-stops.ts', () => {
    expect(TASKS.length).toBeGreaterThan(0);
    for (const task of TASKS) {
      expect(TASK_IDS).toContain(task.id);
      const facts = TASK_STOPS.find((f) => f.id === task.id)!;
      const verified = facts.stops.map((s) => s.version);
      for (const f of task.features) expect(featureById(f), f).toBeDefined();
      task.stops.forEach((stop, i) => {
        expect(verified, `${task.id} ${stop.version}`).toContain(stop.version);
        if (i) expect(compareVersions(task.stops[i - 1].version, stop.version)).toBeLessThan(0);
        expect(new Set(stop.goals.map((g) => g.id)).size).toBe(stop.goals.length);
        expect(stop.commands.length).toBeGreaterThan(0);
        for (const d of stop.docs) expect(d.url).toMatch(/^https:\/\//);
        // The object of the verified stop is the one the manifest declares.
        const api = facts.stops.find((s) => s.version === stop.version)!.api;
        for (const f of stop.files) {
          // Manifests only: a stop may also carry a token file or a policy file.
          if (f.name.endsWith('.json')) expect(() => JSON.parse(f.body)).not.toThrow();
          else if (f.name.endsWith('.yaml')) expect(f.body).toMatch(/^apiVersion: /);
          if (compareVersions(stop.version, 'v0.19') < 0) expect(f.name.endsWith('.yaml'), f.name).toBe(false);
          if (api && f.body.includes(`kind: ${api.kind}`)) expect(f.body).toContain(`apiVersion: ${api.apiVersion}`);
        }
        const fb = stop.failsBefore;
        if (fb) {
          expect(versionById(fb.version)).toBeDefined();
          expect(compareVersions(fb.version, stop.version)).toBeLessThan(0);
          const prev = previousStop(task, stop);
          if (prev) expect(compareVersions(fb.version, prev.version)).toBeGreaterThanOrEqual(0);
          expect(() => new RegExp(fb.expect)).not.toThrow();
        }
      });
    }
  });
  it('the recorded errors match what the builds printed', () => {
    const replicas = taskById('replicas')!;
    const v116 = replicas.stops.find((s) => s.version === 'v1.16')!.failsBefore!;
    const v119 = replicas.stops.find((s) => s.version === 'v1.19')!.failsBefore!;
    // tm-v1.6-native "create -f deploy-apps-v1.yaml"; tm-v1.16-native "create deployment web --image=nginx --replicas=3"
    expect(new RegExp(v116.expect).test('Error from server (BadRequest): error when creating "/root/web.yaml": Deployment in version "v1" cannot be handled as a Deployment: no kind "Deployment" is registered for version "apps/v1"')).toBe(true);
    expect(new RegExp(v119.expect).test('Error: unknown flag: --replicas\n')).toBe(true);
  });
  it('the recorded errors of jobs, access, extend and admission match what the builds printed', () => {
    const fb = (task: string, v: string) => new RegExp(taskById(task)!.stops.find((s) => s.version === v)!.failsBefore!.expect);
    // Lines printed by tools/time-machine native drivers (tm-<version>-native "create -f ...") on 2026-12-14.
    const printed: [string, string, string][] = [
      ['jobs', 'v1.8', 'error: unable to recognize "/tmp/tc/cron-b1.yaml": no matches for batch/, Kind=CronJob'], // v1.7
      ['jobs', 'v1.21', 'error: unable to recognize "/tmp/tc/cron-v1.yaml": no matches for kind "CronJob" in version "batch/v1"'], // v1.20
      ['jobs', 'v1.31', 'error: error validating "/tmp/tc/job-pfp.yaml": error validating data: ValidationError(Job.spec): unknown field "podFailurePolicy" in io.k8s.api.batch.v1.JobSpec; if you choose to ignore these errors, turn validation off with --validate=false'], // v1.24
      ['access', 'v1.8', 'Error from server (BadRequest): error when creating "/tmp/tc/rbac-v1.yaml": RoleBinding in version "v1" cannot be handled as a RoleBinding: no kind "RoleBinding" is registered for version "rbac.authorization.k8s.io/v1"'], // v1.7
      ['access', 'v1.24', 'Error: must specify one of -f and -k\n\nerror: unknown command "token dev"\nSee \'kubectl create -h\' for help and examples'], // v1.16
      ['extend', 'v1.7', 'Error from server (NotFound): error when creating "/tmp/tc/crd-b1.yaml": the server could not find the requested resource'], // v1.6
      ['extend', 'v1.16', 'Error from server (BadRequest): error when creating "/tmp/tc/crd-v1.yaml": CustomResourceDefinition in version "v1" cannot be handled as a CustomResourceDefinition: no kind "CustomResourceDefinition" is registered for version "apiextensions.k8s.io/v1"'], // v1.7
      ['extend', 'v1.29', 'error: error validating "/tmp/tc/crd-cel.yaml": error validating data: ValidationError(CustomResourceDefinition.spec.versions[0].schema.openAPIV3Schema.properties.spec): unknown field "x-kubernetes-validations" in io.k8s.apiextensions-apiserver.pkg.apis.apiextensions.v1.JSONSchemaProps; if you choose to ignore these errors, turn validation off with --validate=false'], // v1.20
      ['admission', 'v1.30', 'resource mapping not found for name: "no-privileged" namespace: "" from "/tmp/tc/vap.yaml": no matches for kind "ValidatingAdmissionPolicy" in version "admissionregistration.k8s.io/v1"'], // v1.25
    ];
    for (const [task, v, line] of printed) expect(fb(task, v).test(line), `${task} ${v}`).toBe(true);
  });
});

describe('time machine task slider', () => {
  const task = taskById('replicas')!;
  it('maps a version to the nearest earlier stop', () => {
    expect(stopAt(task, 'v1.4')).toMatchObject({ exact: true, early: false, index: 0 });
    expect(stopAt(task, 'v1.6')).toMatchObject({ exact: false, early: false, index: 0 });
    expect(stopAt(task, 'v1.18').stop.version).toBe('v1.16');
    expect(stopAt(task, 'v1.37')).toMatchObject({ exact: false, index: 2 });
    expect(stopAt(task, 'v0.4')).toMatchObject({ early: true, index: 0 });
  });
  it('snaps a pointer release to a near stop and keeps every version reachable', () => {
    const stops = task.stops.map((s) => axisIndex(s.version));
    expect(axisIndex('v0.2')).toBe(0);
    expect(axisIndex('v1.37')).toBe(VERSIONS.length - 1);
    const i = axisIndex('v1.16');
    expect(snapIndex(i + 1, stops)).toBe(i);
    expect(snapIndex(i - 1, stops)).toBe(i);
    // v1.18 sits next to the v1.19 stop; v1.10 is far from every stop.
    expect(snapIndex(i + 2, stops)).toBe(axisIndex('v1.19'));
    expect(snapIndex(i + 2, stops, 0)).toBe(i + 2);
    const mid = axisIndex('v1.10');
    expect(snapIndex(mid, stops)).toBe(mid);
  });
});

describe('time machine manifest diff', () => {
  it('marks lines added and removed since the previous stop', () => {
    const task = taskById('replicas')!;
    const [a, b] = [task.stops[0].files[0].body, task.stops[1].files[0].body];
    const d = lineDiff(a, b);
    expect(d.filter((l) => l.op === 'add').map((l) => l.text)).toEqual(['apiVersion: apps/v1', '  selector:', '    matchLabels:', '      app: web']);
    expect(d.filter((l) => l.op === 'del').map((l) => l.text)).toEqual(['apiVersion: extensions/v1beta1']);
    expect(d.filter((l) => l.op !== 'del').map((l) => l.text).join('\n') + '\n').toBe(b);
    expect(lineDiff('', 'x\ny')).toEqual([{ op: 'add', text: 'x' }, { op: 'add', text: 'y' }]);
    expect(lineDiff('x\n', 'x\n')).toEqual([{ op: 'same', text: 'x' }]);
  });
});

/** Facts from a fixed set of objects and command answers. */
function fakeFacts(objects: Record<string, ObjectView[]>, commands: Record<string, { code: number; out: string }> = {}): Facts & { lists: string[]; runs: string[] } {
  const lists: string[] = [];
  const runs: string[] = [];
  return {
    lists, runs,
    list: async (kind) => { lists.push(kind); return objects[kind] ?? []; },
    run: async (line) => { runs.push(line); return commands[line] ?? { code: 127, out: 'not found' }; },
  };
}
const pod = (name: string, node: string | undefined, phase: string, labels = { app: 'web' }): ObjectView => ({ kind: 'Pod', name, namespace: 'default', labels, node, phase, raw: {} });

describe('time machine goal checks', () => {
  const facts = fakeFacts({
    Deployment: [{ kind: 'Deployment', name: 'web', namespace: 'default', labels: { app: 'web' }, raw: { spec: { replicas: 5, template: { spec: { containers: [{ image: 'nginx' }] } } } } }],
    Pod: [pod('web-1', 'node-1', 'Running'), pod('web-2', 'node-2', 'Running'), pod('web-3', 'node-2', 'Running'), pod('web-4', undefined, 'Pending'), pod('db', 'node-3', 'Running', { app: 'db' } as never)],
  }, { 'kubectl get deployment web': { code: 0, out: 'NAME  READY\nweb   3/3\n' } });

  it('checks objects, running pods, spread and fields', async () => {
    expect((await evaluate({ type: 'exists', kind: 'Deployment', name: 'web' }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'exists', kind: 'Deployment', name: 'web', namespace: 'kube-system' }, facts)).met).toBe(false);
    expect((await evaluate({ type: 'exists', kind: 'StatefulSet' }, facts)).met).toBe(false);
    const r = await evaluate({ type: 'running', labels: { app: 'web' }, count: 3 }, facts);
    expect(r).toMatchObject({ met: true, seen: { en: '3 of 4 running' } });
    expect((await evaluate({ type: 'running', labels: { app: 'web' }, count: 4 }, facts)).met).toBe(false);
    expect((await evaluate({ type: 'running', labels: { app: 'web' }, count: 2, atLeast: true }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'spread', labels: { app: 'web' }, nodes: 2 }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'spread', labels: { app: 'web' }, nodes: 3 }, facts)).met).toBe(false);
    expect((await evaluate({ type: 'field', kind: 'Deployment', name: 'web', path: 'spec.replicas', equals: 5 }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'field', kind: 'Deployment', name: 'web', path: 'spec.template.spec.containers.0.image', equals: 'nginx' }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'field', kind: 'Deployment', name: 'nope', path: 'spec.replicas', equals: 5 }, facts)).met).toBe(false);
    expect(getPath({ a: [{ b: 1 }] }, 'a.0.b')).toBe(1);
    expect(getPath({}, 'a.b.c')).toBeUndefined();
  });
  it('checks commands by output and exit code, only when asked to', async () => {
    expect((await evaluate({ type: 'output', cmd: 'kubectl get deployment web', matches: 'web\\s+3/3' }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'exit', cmd: 'kubectl get deployment web', code: 0 }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'exit', cmd: 'kubectl get deployment db', code: 0 }, facts)).met).toBe(false);
    const goals = taskById('replicas')!.stops[1].goals;
    const all = [...goals, { id: 'cmd', text: { ru: '', en: '' }, check: { type: 'exit' as const, cmd: 'kubectl get deployment web', code: 0 } }];
    const f = fakeFacts((facts as unknown as { list: never }) && {
      Deployment: [{ kind: 'Deployment', name: 'web', namespace: 'default', labels: {}, raw: { spec: { replicas: 5 } } }],
      Pod: [pod('a', 'node-1', 'Running'), pod('b', 'node-2', 'Running'), pod('c', 'node-3', 'Running')],
    }, { 'kubectl get deployment web': { code: 0, out: '' } });
    const quiet = await evaluateGoals(all, f, { commands: false });
    expect(f.runs).toEqual([]);
    expect([...quiet.values()].map((r) => r.met)).toEqual([true, true, true, true, false]);
    // Each kind is listed once per round.
    expect(f.lists.filter((k) => k === 'Pod')).toHaveLength(1);
    const loud = await evaluateGoals(all, f, { commands: true }, quiet);
    expect(loud.get('cmd')!.met).toBe(true);
    expect(f.runs).toEqual(['kubectl get deployment web']);
  });
});

/** An Http answering GETs from a table. */
function table(t: Record<string, unknown>): Http & { asked: string[] } {
  const asked: string[] = [];
  const http = (async (_method: string, p: string) => {
    asked.push(p);
    return p in t ? { status: 200, body: t[p] } : { status: 404, body: { kind: 'Status', code: 404 } };
  }) as Http & { asked: string[] };
  http.asked = asked;
  return http;
}

describe('time machine fact reading', () => {
  it('v1: finds a kind through discovery (v1.6 documents) and lists it in all namespaces', async () => {
    const deploy = { kind: 'Deployment', metadata: { name: 'web', namespace: 'default', labels: { app: 'web' } }, spec: { replicas: 3 } };
    const http = table({
      '/api/v1': { kind: 'APIResourceList', groupVersion: 'v1', resources: [{ name: 'pods', kind: 'Pod', namespaced: true }, { name: 'pods/status', kind: 'Pod', namespaced: true }] },
      '/apis': fixture('v1.6-apis.json'),
      '/apis/extensions/v1beta1': fixture('v1.6-apis-extensions-v1beta1.json'),
      '/apis/extensions/v1beta1/deployments': { kind: 'DeploymentList', items: [deploy] },
      '/api/v1/pods': { kind: 'PodList', items: [fixture('v1-pod.json')] },
    });
    const facts = apiFacts(http, 'v1', async () => ({ code: 0, out: '' }));
    const d = await facts.list('Deployment');
    expect(d).toEqual([{ kind: 'Deployment', name: 'web', namespace: 'default', labels: { app: 'web' }, raw: deploy }]);
    const pods = await facts.list('Pod');
    expect(pods[0]).toMatchObject({ name: 'hello', namespace: 'default', phase: 'Running', labels: { app: 'hello' } });
    expect(pods[0].node).toMatch(/^node-\d$/);
    expect(await facts.list('CronJob')).toEqual([]);
    // Discovery is asked once per kind.
    const before = http.asked.length;
    await facts.list('Deployment');
    expect(http.asked.slice(before)).toEqual(['/apis/extensions/v1beta1/deployments']);
  });
  it('v1beta1: reads the fixed paths of the 2014 apiserver', async () => {
    const http = table({
      '/api/v1beta1/pods': { kind: 'PodList', items: [fixture('v1beta1-pod.json')] },
      '/api/v1beta1/replicationControllers': { kind: 'ReplicationControllerList', items: [{ kind: 'ReplicationController', id: 'web', namespace: 'default', labels: { app: 'web' }, desiredState: { replicas: 3 } }] },
      '/api/v1beta1/minions': { kind: 'MinionList', minions: [{ kind: 'Minion', id: 'node-1' }] },
    });
    const facts = apiFacts(http, 'v1beta1', async () => ({ code: 0, out: '' }));
    expect((await facts.list('Pod'))[0]).toMatchObject({ name: 'hello', node: 'node-2', phase: 'Running', labels: { app: 'hello' } });
    expect((await facts.list('ReplicationController'))[0]).toMatchObject({ name: 'web', namespace: 'default', labels: { app: 'web' } });
    expect((await facts.list('Node'))[0].name).toBe('node-1');
    expect(await facts.list('Deployment')).toEqual([]);
    expect(http.asked).not.toContain('/apis');
    const rc = await evaluate({ type: 'field', kind: 'ReplicationController', name: 'web', path: 'desiredState.replicas', equals: 3 }, facts);
    expect(rc.met).toBe(true);
  });
  it('v1beta3: reads the lower-case paths of the 2015 apiserver', async () => {
    const http = table({
      '/api/v1beta3/pods': { kind: 'PodList', items: [fixture('v1beta3-pod.json')] },
      '/api/v1beta3/replicationcontrollers': { kind: 'ReplicationControllerList', items: [{ kind: 'ReplicationController', metadata: { name: 'web', namespace: 'default', labels: { app: 'web' } }, spec: { replicas: 3 } }] },
      '/api/v1beta3/nodes': { kind: 'NodeList', items: [{ kind: 'Node', metadata: { name: 'node-1' } }] },
    });
    const facts = apiFacts(http, 'v1beta3', async () => ({ code: 0, out: '' }));
    expect((await facts.list('Pod'))[0]).toMatchObject({ name: 'hello', namespace: 'default', node: 'node-1', phase: 'Pending', labels: { app: 'hello' } });
    expect((await facts.list('Node'))[0].name).toBe('node-1');
    expect((await evaluate({ type: 'field', kind: 'ReplicationController', name: 'web', path: 'spec.replicas', equals: 3 }, facts)).met).toBe(true);
    expect((await evaluate({ type: 'running', labels: { app: 'hello' }, count: 1 }, facts)).met).toBe(false);
    expect(http.asked).not.toContain('/api/v1beta3/replicationControllers');
  });
});
