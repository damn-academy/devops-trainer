// Module 2 of Kubernetes Deep Dive on a real Kubernetes node: for every goal
// of every lab of the module (lessons, practice labs, exam) runs a reference
// solution as root on a lab-kube node, collects the lab's probes the way the
// widget does, and evaluates the goal's own check against them. The node is
// reached through a command given in DEEP_M02_EXEC (a JSON array; the script
// goes to its stdin), for example a privileged i386 Alpine pod prepared like
// the lab image (scripts/lab-kube) and entered through nsenter:
//
//   DEEP_M02_EXEC='["kubectl","exec","-i","ref386","--","sh","/lab/in.sh","sh","-s"]' \
//     npx vitest run tests/deep-m02-reference.test.ts --silent=false
//
// DEEP_M02_REPORT=<file> writes the PASS/FAIL table there; DEEP_M02_ONLY=<lab
// id>,… runs only those labs. It takes about half an hour (back-off, probes,
// a configMap refresh), so it runs only on request.

import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Facts } from '../src/core/types';
import type { LabProbe } from '../src/blocks/linux/reallab/spec';
import type { DeepLabProps } from '../src/blocks/training/lab';
import { STATIC_LAB, WEB_YAML } from '../src/blocks/deep/m02/practice/tasks-static';
import { CRASH, LIFE_LAB, ONCE, PROBE } from '../src/blocks/deep/m02/practice/tasks-life';
import { CFG, CONFIG_LAB, PAIR, SEC } from '../src/blocks/deep/m02/practice/tasks-config';
import { ORDER_LAB, WEB } from '../src/blocks/deep/m02/practice/tasks-order';
import { DEBUG_LAB } from '../src/blocks/deep/m02/practice/tasks-debug';
import { HW_BROKEN_LAB, HW_NOSHELL_LAB, HW_SHUTDOWN_LAB, HW_STATIC_LAB } from '../src/blocks/deep/m02/practice/hw';
import { M02_EXAM_LAB } from '../src/blocks/deep/m02/practice/final';

const prefix: string[] | null = process.env.DEEP_M02_EXEC ? JSON.parse(process.env.DEEP_M02_EXEC) : null;
const only = process.env.DEEP_M02_ONLY ? new Set(process.env.DEEP_M02_ONLY.split(',')) : null;

function sh(script: string, timeoutMs = 300_000): { out: string; exit: number } {
  const r = spawnSync(prefix![0], prefix!.slice(1), { input: script, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 << 20 });
  return { out: `${r.stdout ?? ''}${r.stderr ?? ''}`, exit: r.status ?? -1 };
}
const file = (path: string, body: string) => `cat > ${path} <<'LABEOF'\n${body}\nLABEOF\n`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A step of a reference solution: a command; `until` repeats it (every 5 s, up to `max` s) until its output matches. */
interface Step { cmd: string; until?: RegExp; max?: number }
type Solutions = Record<string, Step[]>;

const RESET = [
  'kill $(cat /run/lab-logger.pid 2>/dev/null) 2>/dev/null; rm -f /run/lab-logger.pid',
  'rm -f /etc/kubernetes/manifests/*',
  'if [ -f /etc/kubernetes/kubelet.kubeconfig ]; then kubectl delete pod --all --force --grace-period=0 >/dev/null 2>&1; kubectl delete cm web-config worker-config shop-config --ignore-not-found >/dev/null 2>&1; kubectl delete secret web-secret --ignore-not-found >/dev/null 2>&1; fi',
  'rm -rf /root/* /root/.logger-spec.json /var/log/shipped.log /var/log/lab-logger-stop /tmp/ship.log',
  'for i in $(seq 1 60); do [ -z "$(crictl pods -q 2>/dev/null)" ] && break; crictl rmp -af >/dev/null 2>&1; sleep 2; done',
].join('\n');

const STANDALONE = 'lab-api down >/dev/null 2>&1; true';

const SHOP = `apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "touch /tmp/alive; while true; do date >> /data/app.log; sleep 2; done"]
    livenessProbe:
      exec: {command: ["test", "-f", "/tmp/alive"]}
      periodSeconds: 5
    volumeMounts: [{name: data, mountPath: /data}]
  - name: tail
    image: busybox:1.37
    command: ["sh", "-c", "touch /data/app.log; tail -F /data/app.log"]
    volumeMounts: [{name: data, mountPath: /data}]
  volumes:
  - name: data
    emptyDir: {}`;

const LOGGER_FIXED = `apiVersion: v1
kind: Pod
metadata:
  name: logger
spec:
  nodeName: node-1
  terminationGracePeriodSeconds: 12
  initContainers:
  - name: shipper
    image: busybox:1.37
    restartPolicy: Always
    command: ["sh", "-c", "touch /data/app.log; tail -n +1 -F /data/app.log >> /out/shipped.log & trap 'sleep 1; exit 0' TERM; while true; do sleep 1 & wait $!; done"]
    volumeMounts: [{name: data, mountPath: /data}, {name: out, mountPath: /out}]
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "trap 'sleep 3; echo bye >> /data/app.log; exit 0' TERM; i=0; while true; do i=$((i+1)); echo \\"line $i\\" >> /data/app.log; sleep 1 & wait $!; done"]
    lifecycle:
      preStop:
        exec: {command: ["sleep", "3"]}
    volumeMounts: [{name: data, mountPath: /data}]
  volumes:
  - name: data
    emptyDir: {}
  - name: out
    hostPath: {path: /var/log, type: Directory}`;

const M = '/etc/kubernetes/manifests';
const debugLogs = (pod: string, c: string, target: string, script: string) =>
  `kubectl debug ${pod} --image=busybox:1.37 -c ${c}${target ? ` --target=${target}` : ''} -- sh -c "${script}"\nsleep 8\nkubectl logs ${pod} -c ${c}`;

interface Run { name: string; lab: DeepLabProps | (typeof M02_EXAM_LAB & { id?: string }); before?: string; solutions: Solutions }

const RUNS: Run[] = [
  {
    name: 'm02-static',
    lab: STATIC_LAB,
    before: STANDALONE,
    solutions: {
      write: [{ cmd: file(`${M}/web.yaml`, WEB_YAML) + 'sleep 15; crictl pods' }],
      pods: [{ cmd: 'crictl pods; crictl ps; crictl inspectp $(crictl pods --name web-node-1 -q | head -1)' }],
      pause: [{ cmd: 'ps -o pid,args | grep -E "pause|tick" | grep -v grep; for p in $(pgrep -f "^/pause") $(pgrep -f "echo tick"); do readlink /proc/$p/ns/net; done' }],
      logs: [{ cmd: 'sleep 6; crictl logs $(crictl ps --name web -q | head -1) | tail -3; tail -3 /var/log/pods/default_web-node-1_*/web/*.log' }],
      restart: [{ cmd: 'kill -KILL $(pgrep -f "echo tick" | head -1); sleep 30; crictl ps -a; crictl pods' }],
      remove: [{ cmd: `rm ${M}/web.yaml; sleep 15; crictl pods` }],
    },
  },
  {
    name: 'm02-life',
    lab: LIFE_LAB,
    before: STANDALONE,
    solutions: {
      api: [{ cmd: 'lab-api up; kubectl get nodes' }],
      mirror: [{ cmd: file(`${M}/web.yaml`, WEB_YAML) + 'sleep 20; kubectl get pods; kubectl delete pod web-node-1; sleep 10; kubectl get pods' }],
      crash: [
        { cmd: file('/root/crash.yaml', CRASH) + 'kubectl apply -f /root/crash.yaml' },
        { cmd: 'kubectl get pod crash', until: /crash\s+\S+\s+\S+\s+([3-9]|\d\d)/, max: 300 },
        { cmd: 'kubectl logs crash --previous' },
      ],
      onfailure: [{ cmd: file('/root/once.yaml', ONCE) + 'kubectl apply -f /root/once.yaml; sleep 20; kubectl get pod once' }],
      liveness: [{ cmd: file('/root/probe.yaml', PROBE) + 'kubectl apply -f /root/probe.yaml; kubectl wait --for=jsonpath="{.status.phase}"=Running pod/probe --timeout=120s; kubectl exec probe -- rm /tmp/alive; sleep 25; kubectl describe pod probe' }],
      readiness: [{ cmd: 'kubectl get pod probe; kubectl exec probe -- touch /tmp/ready; sleep 15; kubectl get pod probe' }],
    },
  },
  {
    name: 'm02-config',
    lab: CONFIG_LAB,
    solutions: {
      configmap: [{ cmd: 'kubectl create configmap web-config --from-literal=LOG_LEVEL=debug\n' + file('/root/cfg.yaml', CFG) + 'kubectl apply -f /root/cfg.yaml; kubectl wait --for=condition=Ready pod/cfg --timeout=120s; kubectl exec cfg -- printenv LOG_LEVEL; kubectl exec cfg -- cat /etc/web/LOG_LEVEL' }],
      envfile: [
        { cmd: `kubectl patch configmap web-config -p '{"data":{"LOG_LEVEL":"info"}}'` },
        { cmd: 'kubectl exec cfg -- cat /etc/web/LOG_LEVEL', until: /info/, max: 180 },
        { cmd: 'kubectl exec cfg -- printenv LOG_LEVEL; kubectl exec cfg -- ls -la /etc/web' },
      ],
      secret: [{ cmd: 'kubectl create secret generic web-secret --from-literal=password=hunter2\n' + file('/root/sec.yaml', SEC) + "kubectl apply -f /root/sec.yaml; kubectl wait --for=condition=Ready pod/sec --timeout=120s; kubectl get secret web-secret -o yaml; kubectl get secret web-secret -o jsonpath='{.data.password}' | base64 -d; echo; kubectl exec sec -- mount | grep creds" }],
      shared: [{ cmd: file('/root/pair.yaml', PAIR) + 'kubectl apply -f /root/pair.yaml; kubectl wait --for=condition=Ready pod/pair --timeout=120s; sleep 8; kubectl logs pair -c reader' }],
    },
  },
  {
    name: 'm02-order',
    lab: ORDER_LAB,
    solutions: {
      init: [{ cmd: file('/root/web.yaml', WEB) + 'kubectl apply -f /root/web.yaml; timeout 40 kubectl get pod web -w; kubectl logs web -c shipper' }],
      sidecar: [{ cmd: 'kubectl get pod web; kubectl describe pod web' }],
      prestop: [{ cmd: 'kubectl get pod web -o yaml' }],
      grace: [{ cmd: '(kubectl logs -f web -c shipper > /tmp/ship.log 2>&1 &); sleep 2; time kubectl delete pod web; sleep 2; tail -3 /tmp/ship.log' }],
    },
  },
  {
    name: 'm02-debug',
    lab: DEBUG_LAB,
    solutions: {
      noshell: [{ cmd: 'kubectl wait --for=condition=Ready pod/quiet --timeout=120s; kubectl exec quiet -- sh' }],
      debug: [{ cmd: debugLogs('quiet', 'dbg1', '', 'ps; ip addr') + '\nkubectl get pod quiet -o wide' }],
      target: [{ cmd: debugLogs('quiet', 'dbg2', 'web', "tr '\\\\0' '\\\\n' < /proc/1/environ") }],
    },
  },
  {
    name: 'm02-hw-static',
    lab: HW_STATIC_LAB,
    before: STANDALONE,
    solutions: {
      shop: [{ cmd: file(`${M}/shop.yaml`, SHOP) + 'sleep 25; crictl ps' }],
      restart: [{ cmd: 'crictl exec $(crictl ps --name app -q | head -1) rm /tmp/alive; sleep 45; crictl ps -a' }],
    },
  },
  {
    name: 'm02-hw-broken',
    lab: HW_BROKEN_LAB,
    solutions: {
      api: [{ cmd: 'sed -i s/busybox:1.73/busybox:1.37/ /root/broken/api.yaml; kubectl delete pod api --wait; kubectl apply -f /root/broken/api.yaml; kubectl wait --for=condition=Ready pod/api --timeout=120s' }],
      worker: [{ cmd: 'kubectl create configmap worker-config --from-literal=QUEUE=jobs; kubectl wait --for=condition=Ready pod/worker --timeout=180s' }],
      report: [{ cmd: "kubectl logs report --previous; sed -i 's#^    command:#    env: [{name: REPORT_DIR, value: /tmp/report}]\\n    command:#' /root/broken/report.yaml; kubectl delete pod report --wait; kubectl apply -f /root/broken/report.yaml; kubectl wait --for=condition=Ready pod/report --timeout=120s" }],
      front: [{ cmd: "sed -i 's/port: 80}/port: 8080}/' /root/broken/front.yaml; kubectl delete pod front --wait; kubectl apply -f /root/broken/front.yaml; kubectl wait --for=condition=Ready pod/front --timeout=120s" }],
      notes: [{ cmd: "printf 'api: a typo in the image tag, ImagePullBackOff\\nworker: no ConfigMap worker-config, CreateContainerConfigError\\nreport: REPORT_DIR not set, logs --previous\\nfront: readiness on port 80, READY 0/1\\n' > /root/pods.txt" }],
    },
  },
  {
    name: 'm02-hw-shutdown',
    lab: HW_SHUTDOWN_LAB,
    solutions: {
      spec: [{ cmd: file('/root/logger.yaml', LOGGER_FIXED) + 'kubectl delete pod logger --wait; : > /var/log/shipped.log; kubectl apply -f /root/logger.yaml; kubectl wait --for=condition=Ready pod/logger --timeout=120s; sleep 5' }],
      bye: [{ cmd: 'time kubectl delete pod logger; sleep 3; tail -2 /var/log/shipped.log; cat /var/log/lab-logger-stop' }],
    },
  },
  {
    name: 'm02-hw-noshell',
    lab: HW_NOSHELL_LAB,
    solutions: {
      answer: [{ cmd: 'kubectl wait --for=condition=Ready pod/vault-agent --timeout=120s\n' + debugLogs('vault-agent', 'dbg', 'agent', "tr '\\\\0' '\\\\n' < /proc/1/environ; ls -l /proc/1/fd") + "\nkubectl logs vault-agent -c dbg | grep -o 'UPSTREAM=.*' > /root/debug.txt; kubectl logs vault-agent -c dbg | grep -o '/var/run/[a-z.]*' >> /root/debug.txt; cat /root/debug.txt" }],
    },
  },
  {
    name: 'deep.m02.exam',
    lab: M02_EXAM_LAB,
    solutions: {
      metrics: [{ cmd: `tail -20 /var/log/kubelet.log | grep -i metrics | tail -2; sed -i 's/name: Metrics/name: metrics/' /root/exam/metrics.yaml; cp /root/exam/metrics.yaml ${M}/metrics.yaml; sleep 20; crictl pods` }],
      shop: [{ cmd: 'kubectl describe pod shop | tail -5; kubectl create configmap shop-config --from-literal=mode=live; kubectl wait --for=condition=Ready pod/shop --timeout=240s' }],
      gateway: [{ cmd: "sed -i 's/terminationGracePeriodSeconds: 60/terminationGracePeriodSeconds: 10/; s/\"sleep\", \"1\"/\"sleep\", \"4\"/' /root/exam/gateway.yaml; kubectl delete pod gateway --wait; kubectl apply -f /root/exam/gateway.yaml; kubectl wait --for=condition=Ready pod/gateway --timeout=120s" }],
      agent: [{ cmd: debugLogs('agent', 'dbg', 'agent', "tr '\\\\0' '\\\\n' < /proc/1/environ") + "\nkubectl logs agent -c dbg | grep -o 'http://[0-9.:]*' > /root/exam/answer.txt; cat /root/exam/answer.txt" }],
    },
  },
];

function probe(lab: Run['lab']): Record<string, { exit: number; out: string }> {
  const reach: Record<string, { exit: number; out: string }> = {};
  for (const p of (lab.probes ?? []) as LabProbe[]) reach[p.id] = sh(p.cmd, 120_000);
  return reach;
}

const enabled = !!prefix;
const lines: string[] = [];

describe.skipIf(!enabled)('module 2 on a real Kubernetes node', () => {
  for (const run of RUNS) {
    if (only && !only.has(run.name)) continue;
    it(`${run.name}: every goal passes its own check after the reference solution`, async () => {
      const lab = run.lab;
      const setup = [RESET, run.before ?? '', ...lab.machines[0].setup!].join('\n');
      const s = sh(setup, 900_000);
      lines.push(`## ${run.name}`, `setup exit ${s.exit}`);
      const term: { cmd: string; out: string }[] = [];
      const failed: string[] = [];
      for (const g of lab.tasks) {
        const t0 = Date.now();
        for (const st of run.solutions[g.id] ?? []) {
          const until = Date.now() + (st.max ?? 0) * 1000;
          for (;;) {
            const r = sh(st.cmd);
            term.push({ cmd: st.cmd, out: r.out });
            if (!st.until || st.until.test(r.out) || Date.now() > until) break;
            await sleep(5000);
          }
        }
        let pass = false;
        let reach: Record<string, { exit: number; out: string }> = {};
        for (let i = 0; i < 12 && !pass; i++) {
          if (i) await sleep(5000);
          reach = probe(lab);
          const f = { reach, term: { main: term.slice(-12) } } as unknown as Facts;
          const when = g.check.when;
          pass = typeof when === "function" && when(f);
        }
        const secs = Math.round((Date.now() - t0) / 1000);
        lines.push(`${pass ? 'PASS' : 'FAIL'} ${run.name}/${g.id} (${secs} s)`);
        if (!pass) {
          failed.push(g.id);
          lines.push(...term.slice(-3).flatMap((x) => [`  $ ${x.cmd.split('\n').slice(-1)[0]}`, ...x.out.trimEnd().split('\n').slice(-25).map((l) => `  | ${l}`)]));
          for (const [k, v] of Object.entries(reach)) lines.push(`  probe ${k} (exit ${v.exit}): ${v.out.slice(0, 1500).replace(/\n/g, '⏎')}`);
        }
      }
      if (process.env.DEEP_M02_REPORT) writeFileSync(process.env.DEEP_M02_REPORT, lines.join('\n') + '\n');
      console.log(lines.join('\n'));
      expect(failed, run.name).toEqual([]);
    }, 3_600_000);
  }
});
