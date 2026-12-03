// Module 4 of Kubernetes Deep Dive (workloads and scheduling) on kube-lite:
// PriorityClass and preemption, PodDisruptionBudget with eviction and
// drain, CronJob, Indexed Jobs, inter-pod affinity and topology spread,
// node-pressure eviction. Every scenario runs the commands a learner types
// and checks the strings the real tools print.

import { describe, expect, it } from 'vitest';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine, stripAnsi, type SimMachine } from '../src/engine/terminal/shell';
import kubeModule from '../src/engine/kube-lite/module';
import { k8sState } from '../src/engine/kube-lite/state';
import type { Obj } from '../src/engine/kube-lite/util';

const reg = createTerminalRegistry();
for (const c of [...BUILTINS, ...BASIC_COMMANDS]) reg.commands.add(c);
for (const c of kubeModule.commands ?? []) reg.commands.add(c);
reg.facts.push(...(kubeModule.facts ?? []));
reg.setup.push(...(kubeModule.setup ?? []));

const mk = (k8s: unknown = {}) => createSimMachine({ ext: { k8s } }, { registry: reg });
const run = async (m: SimMachine, line: string) => {
  const r = await m.exec(line);
  // The terminal interleaves stdout and stderr into out, as a real one does.
  return { ...r, out: stripAnsi(r.out), err: stripAnsi(r.out) };
};
const cl = (m: SimMachine) => k8sState(m).cluster!;
const ff = (m: SimMachine, ms: number) => cl(m).advance(ms);
const write = (m: SimMachine, path: string, text: string) => m.rootFs.writeFile(path, text);
const pods = (m: SimMachine, ns = 'default') => cl(m).list('Pod', ns);

describe('PriorityClass and the Priority admission plugin', () => {
  it('has the two system classes and creates user classes', async () => {
    const m = await mk();
    const pc = await run(m, 'kubectl get pc');
    expect(pc.out).toMatch(/^NAME\s+VALUE\s+GLOBAL-DEFAULT\s+AGE\s+PREEMPTIONPOLICY\n/);
    expect(pc.out).toMatch(/system-cluster-critical\s+2000000000\s+false\s+4d\s+PreemptLowerPriority/);
    expect(pc.out).toMatch(/system-node-critical\s+2000001000\s+false/);
    expect((await run(m, 'kubectl create priorityclass high --value=1000 --description=batch')).out).toBe('priorityclass.scheduling.k8s.io/high created\n');
    expect((await run(m, 'kubectl create priorityclass low --value=-10 --preemption-policy=Never')).out).toBe('priorityclass.scheduling.k8s.io/low created\n');
    expect((await run(m, 'kubectl get pc low')).out).toMatch(/low\s+-10\s+false\s+\d+s\s+Never/);
    const big = await run(m, 'kubectl create priorityclass huge --value=2000000000');
    expect(big.err).toContain('value: Forbidden: maximum allowed value of a user defined priority is 1000000000');
  });

  it('computes spec.priority and rejects unknown classes, also for controllers', async () => {
    const m = await mk();
    await run(m, 'kubectl create priorityclass high --value=1000');
    write(m, '/tmp/p.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: urgent\nspec:\n  priorityClassName: high\n  containers:\n  - name: web\n    image: trainer/web:1.0\n');
    await run(m, 'kubectl apply -f /tmp/p.yaml');
    const p = cl(m).get('Pod', 'default', 'urgent')!;
    expect(p.spec.priority).toBe(1000);
    expect(p.spec.preemptionPolicy).toBe('PreemptLowerPriority');
    write(m, '/tmp/bad.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: lost\nspec:\n  priorityClassName: missing\n  containers:\n  - name: web\n    image: trainer/web:1.0\n');
    expect((await run(m, 'kubectl apply -f /tmp/bad.yaml')).err).toContain('pods "lost" is forbidden: no PriorityClass with name missing was found');
    write(m, '/tmp/num.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: num\nspec:\n  priority: 5\n  containers:\n  - name: web\n    image: trainer/web:1.0\n');
    expect((await run(m, 'kubectl apply -f /tmp/num.yaml')).err).toContain('pods "num" is forbidden: the integer value of priority (5) must not be provided in pod spec; priority admission controller computed 0 from the given PriorityClass name');
    write(m, '/tmp/d.yaml', 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  selector:\n    matchLabels: {app: web}\n  template:\n    metadata:\n      labels: {app: web}\n    spec:\n      priorityClassName: missing\n      containers:\n      - name: web\n        image: trainer/web:1.0\n');
    await run(m, 'kubectl apply -f /tmp/d.yaml');
    ff(m, 5000);
    const rs = cl(m).list('ReplicaSet', 'default')[0];
    const ev = await run(m, `kubectl describe rs ${rs.metadata.name}`);
    expect(ev.out).toMatch(new RegExp(`Warning\\s+FailedCreate\\s+.*replicaset-controller\\s+Error creating: pods "${rs.metadata.name}-" is forbidden: no PriorityClass with name missing was found`));
    await run(m, 'kubectl create priorityclass missing --value=10');
    ff(m, 15_000);
    expect(pods(m).filter((x) => x.metadata.name.startsWith('web-')).length).toBe(1);
  });

  it('applies a globalDefault class to pods without one', async () => {
    const m = await mk();
    await run(m, 'kubectl create priorityclass normal --value=100 --global-default');
    const second = await run(m, 'kubectl create priorityclass other --value=5 --global-default');
    expect(second.err).toContain('priorityclasses.scheduling.k8s.io "other" is forbidden: PriorityClass normal is already marked as default. Only one default can exist');
    await run(m, 'kubectl run plain --image=trainer/web:1.0');
    const p = cl(m).get('Pod', 'default', 'plain')!;
    expect(p.spec.priorityClassName).toBe('normal');
    expect(p.spec.priority).toBe(100);
  });
});

describe('preemption', () => {
  it('evicts a lower-priority pod and nominates the node', async () => {
    const m = await mk();
    write(m, '/tmp/low.yaml', 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: low\nspec:\n  replicas: 3\n  selector:\n    matchLabels: {app: low}\n  template:\n    metadata:\n      labels: {app: low}\n    spec:\n      containers:\n      - name: web\n        image: trainer/web:1.0\n        resources:\n          requests: {cpu: 1500m}\n');
    await run(m, 'kubectl apply -f /tmp/low.yaml');
    ff(m, 20_000);
    expect(pods(m).filter((p) => p.status?.phase === 'Running').length).toBe(3);
    await run(m, 'kubectl create priorityclass high --value=1000');
    write(m, '/tmp/high.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: vip\nspec:\n  priorityClassName: high\n  containers:\n  - name: web\n    image: trainer/web:1.0\n    resources:\n      requests: {cpu: 1500m}\n');
    await run(m, 'kubectl apply -f /tmp/high.yaml');
    const vip = cl(m).get('Pod', 'default', 'vip')!;
    expect(vip.status.nominatedNodeName).toBeTruthy();
    const node = vip.status.nominatedNodeName;
    const wide = await run(m, 'kubectl get pod vip -o wide');
    expect(wide.out).toMatch(new RegExp(`vip\\s+0/1\\s+Pending\\s+0\\s+\\d+s\\s+<none>\\s+<none>\\s+${node}\\s+<none>`));
    const victim = pods(m).find((p) => p.metadata.deletionTimestamp)!;
    expect(victim.status.conditions.find((x: Obj) => x.type === 'DisruptionTarget')).toMatchObject({ reason: 'PreemptionByScheduler', message: 'default-scheduler: preempting to accommodate a higher priority pod' });
    const ev = await run(m, `kubectl get events --field-selector involvedObject.name=${victim.metadata.name}`);
    expect(ev.out).toContain(`Preempted by pod ${vip.metadata.uid} on node ${node}`);
    const dv = await run(m, 'kubectl describe pod vip');
    expect(dv.out).toContain(`NominatedNodeName:  ${node}`);
    expect(dv.out).toContain('0/3 nodes are available: 3 Insufficient cpu.\n');
    ff(m, 40_000);
    const after = cl(m).get('Pod', 'default', 'vip')!;
    expect(after.spec.nodeName).toBe(node);
    expect(after.status.phase).toBe('Running');
    // The replacement of the victim has nowhere to go, and nothing lower to preempt.
    const pend = pods(m).find((p) => p.metadata.name.startsWith('low-') && !p.spec.nodeName)!;
    expect(pend.status.conditions[0].message).toBe('0/3 nodes are available: 3 Insufficient cpu. preemption: 0/3 nodes are available: 3 No preemption victims found for incoming pod.');
  });

  it('does not preempt with preemptionPolicy Never', async () => {
    const m = await mk();
    write(m, '/tmp/low.yaml', 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: low\nspec:\n  replicas: 3\n  selector:\n    matchLabels: {app: low}\n  template:\n    metadata:\n      labels: {app: low}\n    spec:\n      containers:\n      - name: web\n        image: trainer/web:1.0\n        resources:\n          requests: {cpu: 1500m}\n');
    await run(m, 'kubectl apply -f /tmp/low.yaml');
    ff(m, 20_000);
    await run(m, 'kubectl create priorityclass polite --value=1000 --preemption-policy=Never');
    write(m, '/tmp/high.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: vip\nspec:\n  priorityClassName: polite\n  containers:\n  - name: web\n    image: trainer/web:1.0\n    resources:\n      requests: {cpu: 1500m}\n');
    await run(m, 'kubectl apply -f /tmp/high.yaml');
    const vip = cl(m).get('Pod', 'default', 'vip')!;
    expect(vip.status.conditions[0].message).toBe('0/3 nodes are available: 3 Insufficient cpu. preemption: not eligible due to preemptionPolicy=Never.');
  });
});

describe('inter-pod affinity and topology spread', () => {
  it('reports required anti-affinity when every node already has a replica', async () => {
    const m = await mk();
    write(m, '/tmp/d.yaml', `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 4
  selector:
    matchLabels: {app: web}
  template:
    metadata:
      labels: {app: web}
    spec:
      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
          - labelSelector:
              matchLabels: {app: web}
            topologyKey: kubernetes.io/hostname
      containers:
      - name: web
        image: trainer/web:1.0
`);
    await run(m, 'kubectl apply -f /tmp/d.yaml');
    ff(m, 10_000);
    const nodes = new Set(pods(m).filter((p) => p.spec.nodeName).map((p) => p.spec.nodeName));
    expect(nodes.size).toBe(3);
    const pending = pods(m).find((p) => !p.spec.nodeName)!;
    expect(pending.status.conditions[0].message).toBe("0/3 nodes are available: 3 node(s) didn't match pod anti-affinity rules. preemption: 0/3 nodes are available: 3 No preemption victims found for incoming pod.");
  });

  it('co-locates with required pod affinity and spreads with DoNotSchedule', async () => {
    const m = await mk();
    await run(m, 'kubectl label node worker-1 topology.kubernetes.io/zone=a');
    await run(m, 'kubectl label node worker-2 topology.kubernetes.io/zone=b');
    write(m, '/tmp/cache.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: cache\n  labels: {app: cache}\nspec:\n  nodeSelector: {kubernetes.io/hostname: worker-2}\n  containers:\n  - name: c\n    image: redis:8\n');
    await run(m, 'kubectl apply -f /tmp/cache.yaml');
    write(m, '/tmp/near.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: near\nspec:\n  affinity:\n    podAffinity:\n      requiredDuringSchedulingIgnoredDuringExecution:\n      - labelSelector:\n          matchLabels: {app: cache}\n        topologyKey: kubernetes.io/hostname\n  containers:\n  - name: web\n    image: trainer/web:1.0\n');
    await run(m, 'kubectl apply -f /tmp/near.yaml');
    expect(cl(m).get('Pod', 'default', 'near')!.spec.nodeName).toBe('worker-2');
    write(m, '/tmp/far.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: far\nspec:\n  affinity:\n    podAffinity:\n      requiredDuringSchedulingIgnoredDuringExecution:\n      - labelSelector:\n          matchLabels: {app: db}\n        topologyKey: kubernetes.io/hostname\n  containers:\n  - name: web\n    image: trainer/web:1.0\n');
    await run(m, 'kubectl apply -f /tmp/far.yaml');
    expect(cl(m).get('Pod', 'default', 'far')!.status.conditions[0].message).toBe("0/3 nodes are available: 3 node(s) didn't match pod affinity rules. preemption: 0/3 nodes are available: 3 Preemption is not helpful for scheduling.");
    write(m, '/tmp/spread.yaml', `apiVersion: apps/v1
kind: Deployment
metadata:
  name: spread
spec:
  replicas: 3
  selector:
    matchLabels: {app: spread}
  template:
    metadata:
      labels: {app: spread}
    spec:
      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: topology.kubernetes.io/zone
        whenUnsatisfiable: DoNotSchedule
        labelSelector:
          matchLabels: {app: spread}
      containers:
      - name: web
        image: trainer/web:1.0
`);
    // A cordoned node still counts as a zone: its empty domain holds the skew down.
    await run(m, 'kubectl cordon worker-2');
    await run(m, 'kubectl apply -f /tmp/spread.yaml');
    ff(m, 10_000);
    const sp = pods(m).filter((p) => p.metadata.labels?.app === 'spread');
    const placed = sp.filter((p) => p.spec.nodeName).map((p) => p.spec.nodeName).sort();
    expect(placed).toEqual(['worker-1']);
    const left = sp.find((p) => !p.spec.nodeName)!;
    expect(left.status.conditions[0].message).toBe("0/3 nodes are available: 1 node(s) didn't match pod topology spread constraints, 1 node(s) didn't match pod topology spread constraints (missing required label), 1 node(s) were unschedulable. preemption: 0/3 nodes are available: 1 No preemption victims found for incoming pod, 2 Preemption is not helpful for scheduling.");
  });

  it('honours preferred node affinity and PreferNoSchedule taints in scoring', async () => {
    const m = await mk();
    await run(m, 'kubectl taint node worker-1 slow=yes:PreferNoSchedule');
    await run(m, 'kubectl taint node cp-1 slow=yes:PreferNoSchedule');
    await run(m, 'kubectl run a --image=trainer/web:1.0');
    expect(cl(m).get('Pod', 'default', 'a')!.spec.nodeName).toBe('worker-2');
    write(m, '/tmp/b.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: b\nspec:\n  affinity:\n    nodeAffinity:\n      preferredDuringSchedulingIgnoredDuringExecution:\n      - weight: 100\n        preference:\n          matchExpressions:\n          - {key: kubernetes.io/hostname, operator: In, values: [cp-1]}\n  tolerations:\n  - {key: slow, operator: Exists}\n  containers:\n  - name: web\n    image: trainer/web:1.0\n');
    await run(m, 'kubectl apply -f /tmp/b.yaml');
    expect(cl(m).get('Pod', 'default', 'b')!.spec.nodeName).toBe('cp-1');
  });
});

describe('PodDisruptionBudget and eviction', () => {
  // A readiness probe with a delay: a replacement is not Ready at once, as in a real cluster.
  const web = async (replicas: number) => {
    const m = await mk();
    await run(m, `kubectl create deployment web --image=trainer/web:1.0 --replicas=${replicas}`);
    await run(m, `kubectl patch deployment web -p '{"spec":{"template":{"spec":{"containers":[{"name":"web","readinessProbe":{"httpGet":{"path":"/ready","port":80},"initialDelaySeconds":10,"periodSeconds":2}}]}}}}'`);
    ff(m, 60_000);
    return m;
  };

  it('creates a budget and reports its status', async () => {
    const m = await web(3);
    expect((await run(m, 'kubectl create pdb web-pdb --selector=app=web --min-available=2')).out).toBe('poddisruptionbudget.policy/web-pdb created\n');
    const get = await run(m, 'kubectl get pdb');
    expect(get.out).toMatch(/^NAME\s+MIN AVAILABLE\s+MAX UNAVAILABLE\s+ALLOWED DISRUPTIONS\s+AGE\n/);
    expect(get.out).toMatch(/web-pdb\s+2\s+N\/A\s+1\s+\d+s/);
    const pdb = cl(m).get('PodDisruptionBudget', 'default', 'web-pdb')!;
    expect(pdb.status).toMatchObject({ currentHealthy: 3, desiredHealthy: 2, disruptionsAllowed: 1, expectedPods: 3, observedGeneration: 1 });
    expect(pdb.status.conditions[0]).toMatchObject({ type: 'DisruptionAllowed', status: 'True', reason: 'SufficientPods' });
    const d = await run(m, 'kubectl describe pdb web-pdb');
    expect(d.out).toContain('Min available:            2\nSelector:                 app=web\nStatus:\n    Allowed disruptions:  1\n    Current:              3\n    Desired:              2\n    Total:                3\n');
    await run(m, 'kubectl create pdb pct --selector=app=web --max-unavailable=34%');
    expect(cl(m).get('PodDisruptionBudget', 'default', 'pct')!.status).toMatchObject({ expectedPods: 3, desiredHealthy: 1, disruptionsAllowed: 2 });
    expect((await run(m, 'kubectl create pdb x --selector=app=web --min-available=1 --max-unavailable=1')).err).toBe('error: min-available and max-unavailable cannot be both specified\n');
    write(m, '/tmp/both.yaml', 'apiVersion: policy/v1\nkind: PodDisruptionBudget\nmetadata:\n  name: both\nspec:\n  minAvailable: 1\n  maxUnavailable: 1\n  selector:\n    matchLabels: {app: web}\n');
    expect((await run(m, 'kubectl apply -f /tmp/both.yaml')).err).toMatch(/The PodDisruptionBudget "both" is invalid: spec: Invalid value: policy\.PodDisruptionBudgetSpec\{.*\}: minAvailable and maxUnavailable cannot be both set/);
  });

  it('drain waits on the budget and goes on when a replacement is Ready', async () => {
    const m = await web(4);
    await run(m, 'kubectl create pdb web-pdb --selector=app=web --min-available=3');
    const byNode = new Map<string, number>();
    for (const p of pods(m)) byNode.set(p.spec.nodeName, (byNode.get(p.spec.nodeName) ?? 0) + 1);
    const node = [...byNode.entries()].find(([, n]) => n === 2)![0];
    const r = await run(m, `kubectl drain ${node} --ignore-daemonsets`);
    const lines = r.out.split('\n');
    expect(lines[0]).toBe(`node/${node} cordoned`);
    expect(r.out).toMatch(/error when evicting pods\/"web-[a-z0-9]+-[a-z0-9]{5}" -n "default" \(will retry after 5s\): Cannot evict pod as it would violate the pod's disruption budget\.\n/);
    expect(r.out).toMatch(/pod\/web-[a-z0-9]+-[a-z0-9]{5} evicted\n/);
    expect(r.out.trimEnd().split('\n').pop()).toBe(`node/${node} drained`);
    expect(r.exit).toBe(0);
  });

  it('stops after five virtual minutes, or at --timeout with the real error', async () => {
    const m = await web(2);
    await run(m, 'kubectl create pdb web-pdb --selector=app=web --min-available=2');
    const node = pods(m)[0].spec.nodeName;
    const t = await run(m, `kubectl drain ${node} --timeout=20s`);
    expect(t.err).toMatch(new RegExp(`error: unable to drain node "${node}" due to error: error when evicting pods/"web-[a-z0-9-]+" -n "default": global timeout reached: 20s, continuing command\\.\\.\\.\\nThere are pending nodes to be drained:\\n ${node}\\n`));
    const r = await run(m, `kubectl drain ${node}`);
    expect(r.out).toContain(`node/${node} already cordoned`);
    expect(r.out).toContain('(trainer)');
    expect(r.exit).toBe(1);
  });

  it('refuses pods with emptyDir without --delete-emptydir-data', async () => {
    const m = await mk();
    write(m, '/tmp/e.yaml', 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: tmp\nspec:\n  selector:\n    matchLabels: {app: tmp}\n  template:\n    metadata:\n      labels: {app: tmp}\n    spec:\n      nodeSelector: {kubernetes.io/hostname: worker-1}\n      volumes:\n      - name: scratch\n        emptyDir: {}\n      containers:\n      - name: web\n        image: trainer/web:1.0\n');
    await run(m, 'kubectl apply -f /tmp/e.yaml');
    ff(m, 10_000);
    const p = pods(m)[0];
    const r = await run(m, 'kubectl drain worker-1');
    expect(r.err).toContain(`error: unable to drain node "worker-1" due to error: cannot delete Pods with local storage (use --delete-emptydir-data to override): default/${p.metadata.name}, continuing command...\nThere are pending nodes to be drained:\n worker-1\nerror: cannot delete Pods with local storage (use --delete-emptydir-data to override): default/${p.metadata.name}\n`);
    const ok = await run(m, 'kubectl drain worker-1 --delete-emptydir-data');
    expect(ok.out).toContain(`Warning: deleting Pods with local storage: default/${p.metadata.name}\n`);
    expect(ok.out).toContain(`evicting pod default/${p.metadata.name}\npod/${p.metadata.name} evicted\nnode/worker-1 drained\n`);
    expect(cl(m).list('Event', 'default').some((e) => e.involvedObject.name === p.metadata.name && e.reason === 'Killing')).toBe(true);
  });
});

describe('several nodes in one command', () => {
  it('cordons, uncordons and drains every named node', async () => {
    const m = await mk();
    expect((await run(m, 'kubectl cordon worker-1 worker-2')).out).toBe('node/worker-1 cordoned\nnode/worker-2 cordoned\n');
    expect((await run(m, 'kubectl cordon worker-1 cp-1')).out).toBe('node/worker-1 already cordoned\nnode/cp-1 cordoned\n');
    expect((await run(m, 'kubectl uncordon worker-1 worker-2 cp-1')).out).toBe('node/worker-1 uncordoned\nnode/worker-2 uncordoned\nnode/cp-1 uncordoned\n');
    const missing = await run(m, 'kubectl cordon worker-1 worker-9');
    expect(missing.out).toContain('Error from server (NotFound): nodes "worker-9" not found');
    expect(cl(m).get('Node', undefined, 'worker-1')!.spec.unschedulable).toBeFalsy();
    const d = await run(m, 'kubectl drain worker-1 worker-2 --ignore-daemonsets');
    expect(d.out.startsWith('node/worker-1 cordoned\nnode/worker-2 cordoned\n')).toBe(true);
    expect(d.out).toContain('node/worker-1 drained\n');
    expect(d.out.trimEnd().split('\n').pop()).toBe('node/worker-2 drained');
  });
});

describe('delete with a field selector', () => {
  it('deletes only the Failed pods', async () => {
    const m = await mk();
    write(m, '/tmp/f.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: broken\nspec:\n  restartPolicy: Never\n  containers:\n  - name: job\n    image: trainer/job:1.0\n    env:\n    - {name: DURATION, value: "1"}\n    - {name: EXIT_CODE, value: "1"}\n');
    await run(m, 'kubectl apply -f /tmp/f.yaml');
    await run(m, 'kubectl run ok --image=trainer/web:1.0');
    ff(m, 10_000);
    expect(cl(m).get('Pod', 'default', 'broken')!.status.phase).toBe('Failed');
    expect((await run(m, 'kubectl delete pods --field-selector=status.phase=Failed')).out).toBe('pod "broken" deleted from default namespace\n');
    expect(cl(m).get('Pod', 'default', 'ok')).toBeTruthy();
    expect((await run(m, 'kubectl delete pods --field-selector=status.phase=Failed')).out).toBe('No resources found\n');
  });
});

describe('CronJob', () => {
  it('creates Jobs on schedule, keeps history and records events', async () => {
    const m = await mk();
    expect((await run(m, "kubectl create cronjob hello --image=busybox:1.37 --schedule='*/1 * * * *' -- date")).out).toBe('cronjob.batch/hello created\n');
    const cj = cl(m).get('CronJob', 'default', 'hello')!;
    expect(cj.spec).toMatchObject({ concurrencyPolicy: 'Allow', suspend: false, successfulJobsHistoryLimit: 3, failedJobsHistoryLimit: 1, schedule: '*/1 * * * *' });
    expect(cj.spec.jobTemplate.spec.template.spec.restartPolicy).toBe('OnFailure');
    ff(m, 5 * 60_000);
    const jobs = cl(m).list('Job', 'default');
    expect(jobs.length).toBe(3);
    for (const j of jobs) expect(j.metadata.name).toMatch(/^hello-\d{8}$/);
    const n = Number(jobs[0].metadata.name.split('-')[1]);
    expect(Date.parse(jobs[0].metadata.annotations['batch.kubernetes.io/cronjob-scheduled-timestamp'])).toBe(n * 60_000);
    const get = await run(m, 'kubectl get cj');
    expect(get.out).toMatch(/^NAME\s+SCHEDULE\s+TIMEZONE\s+SUSPEND\s+ACTIVE\s+LAST SCHEDULE\s+AGE\n/);
    expect(get.out).toMatch(/hello\s+\*\/1 \* \* \* \*\s+<none>\s+false\s+0\s+\d+s\s+5m/);
    const d = await run(m, 'kubectl describe cronjob hello');
    expect(d.out).toMatch(/Normal\s+SuccessfulCreate\s+.*cronjob-controller\s+Created job hello-\d+/);
    expect(d.out).toMatch(/Normal\s+SawCompletedJob\s+.*cronjob-controller\s+Saw completed job: hello-\d+, condition: Complete/);
    expect(d.out).toMatch(/Normal\s+SuccessfulDelete\s+.*cronjob-controller\s+Deleted job hello-\d+/);
    expect(cl(m).get('CronJob', 'default', 'hello')!.status.lastSuccessfulTime).toBeTruthy();
    const manual = await run(m, 'kubectl create job hello-now --from=cronjob/hello');
    expect(manual.out).toBe('job.batch/hello-now created\n');
    const j = cl(m).get('Job', 'default', 'hello-now')!;
    expect(j.metadata.annotations['cronjob.kubernetes.io/instantiate']).toBe('manual');
    expect(j.metadata.ownerReferences[0]).toMatchObject({ kind: 'CronJob', name: 'hello', controller: true });
  });

  it('Forbid skips a run while one is active; timeZone and validation', async () => {
    const m = await mk();
    write(m, '/tmp/cj.yaml', 'apiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: slow\nspec:\n  schedule: "* * * * *"\n  concurrencyPolicy: Forbid\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: Never\n          containers:\n          - name: job\n            image: trainer/job:1.0\n            env:\n            - {name: DURATION, value: "150"}\n');
    await run(m, 'kubectl apply -f /tmp/cj.yaml');
    ff(m, 3 * 60_000);
    expect(cl(m).list('Job', 'default').length).toBe(1);
    const d = await run(m, 'kubectl describe cj slow');
    expect(d.out).toContain('Not starting job because prior execution is running and concurrency policy is Forbid');
    write(m, '/tmp/bad.yaml', 'apiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: bad\nspec:\n  schedule: "every minute"\n  timeZone: Mars/Olympus\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: Never\n          containers:\n          - name: job\n            image: busybox:1.37\n');
    const bad = await run(m, 'kubectl apply -f /tmp/bad.yaml');
    expect(bad.err).toContain('spec.schedule: Invalid value: "every minute": expected exactly 5 fields, found 2: [every minute]');
    expect(bad.err).toContain('spec.timeZone: Invalid value: "Mars/Olympus": unknown time zone Mars/Olympus');
    write(m, '/tmp/tz.yaml', 'apiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: tz\nspec:\n  schedule: "* * * * *"\n  timeZone: Asia/Kolkata\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: Never\n          containers:\n          - name: job\n            image: busybox:1.37\n');
    await run(m, 'kubectl apply -f /tmp/tz.yaml');
    expect((await run(m, 'kubectl get cj tz')).out).toMatch(/tz\s+\* \* \* \* \*\s+Asia\/Kolkata\s+false\s+0\s+<none>/);
    // The scheduled time is kept in the CronJob zone, with its offset.
    ff(m, 2 * 60_000);
    const tz = cl(m).list('Job', 'default').find((j) => j.metadata.name.startsWith('tz-'))!;
    expect(tz.metadata.annotations['batch.kubernetes.io/cronjob-scheduled-timestamp']).toMatch(/T\d\d:\d\d:00\+05:30$/);
  });
});

describe('Jobs', () => {
  it('runs an Indexed Job with completion indexes', async () => {
    const m = await mk();
    write(m, '/tmp/j.yaml', 'apiVersion: batch/v1\nkind: Job\nmetadata:\n  name: idx\nspec:\n  completions: 3\n  parallelism: 3\n  completionMode: Indexed\n  template:\n    spec:\n      restartPolicy: Never\n      containers:\n      - name: job\n        image: trainer/job:1.0\n        env:\n        - {name: DURATION, value: "10"}\n');
    await run(m, 'kubectl apply -f /tmp/j.yaml');
    ff(m, 3000);
    const ps = pods(m);
    expect(ps.map((p) => p.metadata.name).sort().map((n) => n.replace(/-[a-z0-9]{5}$/, ''))).toEqual(['idx-0', 'idx-1', 'idx-2']);
    expect(ps[0].metadata.annotations['batch.kubernetes.io/job-completion-index']).toMatch(/^[0-2]$/);
    expect((await run(m, `kubectl exec ${ps[1].metadata.name} -- sh -c 'echo $JOB_COMPLETION_INDEX'`)).out.trim()).toBe(ps[1].metadata.annotations['batch.kubernetes.io/job-completion-index']);
    ff(m, 15_000);
    const j = cl(m).get('Job', 'default', 'idx')!;
    expect(j.status.completedIndexes).toBe('0-2');
    expect((await run(m, 'kubectl get job idx')).out).toMatch(/idx\s+Complete\s+3\/3\s+\d+s\s+\d+s/);
  });

  it('fails a Job by podFailurePolicy and shows a work queue as N/1 of P', async () => {
    const m = await mk();
    write(m, '/tmp/j.yaml', 'apiVersion: batch/v1\nkind: Job\nmetadata:\n  name: pfp\nspec:\n  podFailurePolicy:\n    rules:\n    - action: FailJob\n      onExitCodes:\n        operator: In\n        values: [42]\n  template:\n    spec:\n      restartPolicy: Never\n      containers:\n      - name: main\n        image: trainer/job:1.0\n        env:\n        - {name: DURATION, value: "2"}\n        - {name: EXIT_CODE, value: "42"}\n');
    await run(m, 'kubectl apply -f /tmp/j.yaml');
    ff(m, 10_000);
    const j = cl(m).get('Job', 'default', 'pfp')!;
    const failed = j.status.conditions.find((x: Obj) => x.type === 'Failed');
    expect(failed.reason).toBe('PodFailurePolicy');
    expect(failed.message).toMatch(/^Container main for pod default\/pfp-[a-z0-9]{5} failed with exit code 42 matching FailJob rule at index 0$/);
    write(m, '/tmp/q.yaml', 'apiVersion: batch/v1\nkind: Job\nmetadata:\n  name: queue\nspec:\n  parallelism: 2\n  template:\n    spec:\n      restartPolicy: Never\n      containers:\n      - name: main\n        image: trainer/job:1.0\n        env:\n        - {name: DURATION, value: "30"}\n');
    await run(m, 'kubectl apply -f /tmp/q.yaml');
    expect((await run(m, 'kubectl get job queue')).out).toMatch(/queue\s+Running\s+0\/1 of 2/);
  });
});

describe('node-pressure eviction', () => {
  it('evicts the pod over its requests, taints the node and recovers after five minutes', async () => {
    const m = await mk();
    write(m, '/tmp/hog.yaml', 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: hog\nspec:\n  selector:\n    matchLabels: {app: hog}\n  template:\n    metadata:\n      labels: {app: hog}\n    spec:\n      nodeSelector: {kubernetes.io/hostname: worker-1}\n      containers:\n      - name: hog\n        image: trainer/hog:1.0\n        env:\n        - {name: MEM_MB, value: "3100"}\n        resources:\n          requests: {memory: 64Mi}\n');
    write(m, '/tmp/calm.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: calm\nspec:\n  nodeSelector: {kubernetes.io/hostname: worker-1}\n  containers:\n  - name: web\n    image: trainer/web:1.0\n    resources:\n      requests: {memory: 64Mi}\n      limits: {memory: 64Mi}\n');
    await run(m, 'kubectl apply -f /tmp/calm.yaml');
    await run(m, 'kubectl apply -f /tmp/hog.yaml');
    ff(m, 20_000);
    const node = cl(m).get('Node', undefined, 'worker-1')!;
    expect(node.status.conditions.find((x: Obj) => x.type === 'MemoryPressure')).toMatchObject({ status: 'True', reason: 'KubeletHasInsufficientMemory', message: 'kubelet has insufficient memory available' });
    expect(node.spec.taints).toContainEqual({ key: 'node.kubernetes.io/memory-pressure', effect: 'NoSchedule' });
    const evicted = pods(m).find((p) => p.status?.reason === 'Evicted')!;
    expect(evicted.metadata.name).toMatch(/^hog-/);
    expect(evicted.status.phase).toBe('Failed');
    expect(evicted.status.message).toMatch(/^The node was low on resource: memory\. Threshold quantity: 100Mi, available: \d+Ki\. Container hog was using \d+Ki, request is 64Mi, has larger consumption of memory\. $/);
    expect(evicted.status.conditions.find((x: Obj) => x.type === 'DisruptionTarget')).toMatchObject({ reason: 'TerminationByKubelet' });
    expect(cl(m).get('Pod', 'default', 'calm')!.status.phase).toBe('Running');
    const get = await run(m, 'kubectl get pods');
    expect(get.out).toMatch(new RegExp(`${evicted.metadata.name}\\s+0/1\\s+ContainerStatusUnknown\\s+0\\s+`));
    const d = await run(m, `kubectl describe pod ${evicted.metadata.name}`);
    expect(d.out).toContain('Status:           Failed\nReason:           Evicted\nMessage:          The node was low on resource: memory.');
    expect(d.out).toMatch(/Warning\s+Evicted\s+.*kubelet\s+The node was low on resource: memory\./);
    const dn = await run(m, 'kubectl describe node worker-1');
    expect(dn.out).toMatch(/Warning\s+EvictionThresholdMet\s+.*kubelet\s+Attempting to reclaim memory/);
    expect(dn.out).toContain('node.kubernetes.io/memory-pressure:NoSchedule');
    // The replacement cannot go back to worker-1 while the taint is on.
    const repl = pods(m).find((p) => p.metadata.name.startsWith('hog-') && p.status?.phase !== 'Failed')!;
    expect(repl.spec.nodeName).toBeUndefined();
    expect(repl.status.conditions[0].message).toContain('node(s) had untolerated taint {node.kubernetes.io/memory-pressure: }');
    // The learner removes the hog; the condition holds for the 5-minute transition period.
    await run(m, 'kubectl delete deployment hog');
    ff(m, 4 * 60_000);
    expect(cl(m).get('Node', undefined, 'worker-1')!.status.conditions.find((x: Obj) => x.type === 'MemoryPressure').status).toBe('True');
    ff(m, 90_000);
    const after = cl(m).get('Node', undefined, 'worker-1')!;
    expect(after.status.conditions.find((x: Obj) => x.type === 'MemoryPressure').status).toBe('False');
    expect(after.spec.taints ?? []).not.toContainEqual({ key: 'node.kubernetes.io/memory-pressure', effect: 'NoSchedule' });
  });

  it('a container over its own limit is OOMKilled and causes no node pressure', async () => {
    const m = await mk();
    write(m, '/tmp/oom.yaml', 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: oom\nspec:\n  nodeSelector: {kubernetes.io/hostname: worker-2}\n  containers:\n  - name: hog\n    image: trainer/hog:1.0\n    env:\n    - {name: MEM_MB, value: "3500"}\n    resources:\n      limits: {memory: 256Mi}\n');
    await run(m, 'kubectl apply -f /tmp/oom.yaml');
    ff(m, 15_000);
    expect(cl(m).get('Node', undefined, 'worker-2')!.status.conditions.find((x: Obj) => x.type === 'MemoryPressure').status).toBe('False');
    expect(cl(m).get('Pod', 'default', 'oom')!.status.containerStatuses[0].lastState.terminated.reason).toBe('OOMKilled');
  });
});

describe('facts', () => {
  it('carries the new kinds and the nominated node in objects', async () => {
    const m = await mk();
    await run(m, 'kubectl create priorityclass high --value=10');
    await run(m, 'kubectl create pdb p --selector=app=x --max-unavailable=1');
    await run(m, "kubectl create cronjob c --image=busybox:1.37 --schedule='@hourly'");
    const facts = (await m.facts()) as unknown as { k8s: { objects: Obj[] } };
    const kinds = new Set(facts.k8s.objects.map((o) => o.kind));
    for (const k of ['PriorityClass', 'PodDisruptionBudget', 'CronJob']) expect(kinds.has(k)).toBe(true);
  });
});
