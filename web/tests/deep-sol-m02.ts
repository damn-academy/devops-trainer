// Reference solutions of the labs of module 2 (profile lab-kube): the lines a
// learner types into the terminal of the node, keyed by lab id. Consumed by
// deep-reallab-v86.test.ts on the real emulator and by
// deep-m02-reference.test.ts on any real lab-kube node; every goal must pass
// right after its lines, so a line that waits for the kubelet waits in the
// shell (`kubectl wait`, a bounded `until` loop) rather than in the test.

import { WEB_YAML } from '../src/blocks/deep/m02/tasks-static-pod';
import { CRASH, ONCE, PROBE } from '../src/blocks/deep/m02/tasks-pod-life';
import { CFG, PAIR, SEC } from '../src/blocks/deep/m02/tasks-pod-config';
import { WEB } from '../src/blocks/deep/m02/tasks-pod-order';

type Sol = { goal: string; lines: string[]; waitMs?: number; maxMs?: number }[];

const M = '/etc/kubernetes/manifests';
const file = (path: string, body: string) => `cat > ${path} <<'LABEOF'\n${body}\nLABEOF`;
/**
 * Repeat a command every 3 s until its output matches, for at most `max`
 * seconds of a real node; the emulator gets three times as long (a kubectl
 * call alone takes seconds there), and the loop ends as soon as it matches.
 */
const until = (cmd: string, grep: string, max: number) => `end=$(($(date +%s) + ${max * 3})); until ${cmd} 2>/dev/null | grep -Eq '${grep}' || [ $(date +%s) -ge $end ]; do sleep 3; done; ${cmd}`;
/** A debugging container that runs `script` and exits; its output is read from its log. */
const debug = (pod: string, name: string, target: string, script: string) => [
  `kubectl debug ${pod} --image=busybox:1.37 -c ${name}${target ? ` --target=${target}` : ''} -- sh -c "${script}"`,
  until(`kubectl logs ${pod} -c ${name}`, '.', 60),
];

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
  terminationGracePeriodSeconds: 14
  initContainers:
  - name: shipper
    image: busybox:1.37
    restartPolicy: Always
    command: ["sh", "-c", "touch /data/app.log; n=0; ship() { t=$(wc -l < /data/app.log); head -n $t /data/app.log | tail -n +$((n+1)) >> /out/shipped.log; n=$t; }; trap 'ship; exit 0' TERM; while true; do ship; sleep 1 & wait $!; done"]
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

const ready = (pod: string, s = 600) => `kubectl wait --for=condition=Ready pod/${pod} --timeout=${s}s`;

const SOLUTIONS: Record<string, Sol> = {
  'static-pod': [
    { goal: 'write', lines: [file(`${M}/web.yaml`, WEB_YAML), until('crictl ps --name web --state running', 'web', 90)] },
    { goal: 'pods', lines: ['crictl pods', 'crictl ps', 'crictl inspectp $(crictl pods --name web-node-1 -q | head -1)'] },
    { goal: 'pause', lines: ['ps -o pid,args | grep -E "pause|tick" | grep -v grep', 'for p in $(pgrep -f "^/pause") $(pgrep -f "echo tick"); do readlink /proc/$p/ns/net; done'] },
    { goal: 'logs', lines: ['sleep 6; crictl logs $(crictl ps --name web -q | head -1) | tail -3', 'tail -n 3 /var/log/pods/default_web-node-1_*/web/*.log'] },
    { goal: 'restart', lines: ['kill -KILL $(pgrep -f "echo tick" | head -1)', until('crictl ps -a --name web', 'Running +1 ', 90), 'crictl pods'], waitMs: 5000 },
    { goal: 'remove', lines: [`rm ${M}/web.yaml`, `i=0; while crictl pods --name web-node-1 --state ready -q | grep -q . && [ $i -lt 60 ]; do sleep 3; i=$((i + 3)); done; crictl pods`] },
  ],
  'pod-life': [
    { goal: 'api', lines: ['lab-api up', 'kubectl get nodes'], waitMs: 5000 },
    { goal: 'mirror', lines: [file(`${M}/web.yaml`, WEB_YAML), until('kubectl get pods', 'web-node-1', 90), 'kubectl delete pod web-node-1', until('kubectl get pods', 'web-node-1', 60)] },
    { goal: 'crash', lines: [file('/root/crash.yaml', CRASH), 'kubectl apply -f /root/crash.yaml', // The previous run's log is read while the pod waits in CrashLoopBackOff:
    // right after an exit the previous container may already be collected. The status line that
    // matched is printed, not a fresh one: by then the kubelet may have restarted the container.
    "end=$(($(date +%s) + 900)); until kubectl get pod crash > /tmp/st.txt; grep -Eq 'CrashLoopBackOff +([3-9]|[1-9][0-9])' /tmp/st.txt && kubectl logs crash --previous > /tmp/prev.log 2>&1 && grep -q 'giving up' /tmp/prev.log || [ $(date +%s) -ge $end ]; do sleep 3; done; cat /tmp/st.txt /tmp/prev.log"], waitMs: 5000 },
    { goal: 'onfailure', lines: [file('/root/once.yaml', ONCE), 'kubectl apply -f /root/once.yaml', until('kubectl get pod once', 'Completed|Succeeded', 90)] },
    { goal: 'liveness', lines: [file('/root/probe.yaml', PROBE), 'kubectl apply -f /root/probe.yaml', `kubectl wait --for=jsonpath='{.status.phase}'=Running pod/probe --timeout=120s`, 'kubectl exec probe -- rm /tmp/alive', until('kubectl get pod probe', 'probe +[^ ]+ +[^ ]+ +[1-9]', 90), 'kubectl describe pod probe | tail -n 12'] },
    { goal: 'readiness', lines: ['kubectl get pod probe', 'kubectl exec probe -- touch /tmp/ready', until('kubectl get pod probe', '1/1', 60)] },
  ],
  'pod-config': [
    { goal: 'configmap', lines: ['kubectl create configmap web-config --from-literal=LOG_LEVEL=debug', file('/root/cfg.yaml', CFG), 'kubectl apply -f /root/cfg.yaml', ready('cfg'), 'kubectl exec cfg -- printenv LOG_LEVEL', 'kubectl exec cfg -- cat /etc/web/LOG_LEVEL'] },
    { goal: 'envfile', lines: [`kubectl patch configmap web-config -p '{"data":{"LOG_LEVEL":"info"}}'`, until('kubectl exec cfg -- cat /etc/web/LOG_LEVEL', 'info', 150), 'kubectl exec cfg -- printenv LOG_LEVEL', 'kubectl exec cfg -- ls -la /etc/web'], waitMs: 5000 },
    { goal: 'secret', lines: ['kubectl create secret generic web-secret --from-literal=password=hunter2', file('/root/sec.yaml', SEC), 'kubectl apply -f /root/sec.yaml', ready('sec'), 'kubectl get secret web-secret -o yaml', "kubectl get secret web-secret -o jsonpath='{.data.password}' | base64 -d; echo", 'kubectl exec sec -- mount | grep creds'] },
    { goal: 'shared', lines: [file('/root/pair.yaml', PAIR), 'kubectl apply -f /root/pair.yaml', ready('pair'), 'sleep 6; kubectl logs pair -c reader'] },
  ],
  'pod-order': [
    { goal: 'init', lines: [file('/root/web.yaml', WEB), 'kubectl apply -f /root/web.yaml; timeout 120 kubectl get pod web -w', until('kubectl logs web -c shipper', 'prepared', 60)], waitMs: 5000 },
    { goal: 'sidecar', lines: [ready('web'), 'kubectl get pod web', 'kubectl describe pod web'] },
    { goal: 'prestop', lines: ['kubectl get pod web -o yaml'] },
    { goal: 'grace', lines: ['kubectl logs -f web -c shipper > /tmp/ship.log 2>&1 &', 'time kubectl delete pod web', 'tail -n 3 /tmp/ship.log'], waitMs: 3000 },
  ],
  'pod-debug': [
    { goal: 'noshell', lines: [ready('quiet'), 'kubectl exec quiet -- sh'] },
    { goal: 'debug', lines: [...debug('quiet', 'dbg1', '', 'ps; ip addr'), 'kubectl get pod quiet -o wide'] },
    { goal: 'target', lines: ['kubectl get configmap quiet-config -o yaml', ...debug('quiet', 'dbg2', 'web', "tr '\\\\0' '\\\\n' < /proc/1/environ")] },
  ],
  'm02.lab-static': [
    { goal: 'shop', lines: [file(`${M}/shop.yaml`, SHOP), until('crictl ps --name tail --state running', 'tail', 90), 'sleep 6'] },
    { goal: 'restart', lines: ['crictl exec $(crictl ps --name app -q | head -1) rm /tmp/alive', until('crictl ps -a --name app --state running', 'Running +[1-9]', 90), 'sleep 4; crictl ps -a'], waitMs: 5000 },
  ],
  'm02.lab-broken': [
    { goal: 'api', lines: ['kubectl describe pod api | tail -n 4', 'sed -i s/busybox:1.73/busybox:1.37/ /root/broken/api.yaml', 'kubectl delete pod api', 'kubectl apply -f /root/broken/api.yaml', ready('api')] },
    { goal: 'worker', lines: ['kubectl create configmap worker-config --from-literal=QUEUE=jobs', ready('worker', 900)] },
    { goal: 'report', lines: ['kubectl logs report --previous', `sed -i 's#^    command:#    env: [{name: REPORT_DIR, value: /tmp/report}]\\n    command:#' /root/broken/report.yaml`, 'kubectl delete pod report', 'kubectl apply -f /root/broken/report.yaml', ready('report')] },
    { goal: 'front', lines: ["sed -i 's/port: 80}/port: 8080}/' /root/broken/front.yaml", 'kubectl delete pod front', 'kubectl apply -f /root/broken/front.yaml', ready('front')] },
    { goal: 'notes', lines: ["printf 'api: a typo in the image tag, ImagePullBackOff\\nworker: no ConfigMap worker-config, CreateContainerConfigError\\nreport: REPORT_DIR is not set, kubectl logs --previous\\nfront: readiness on port 80, READY 0/1\\n' > /root/pods.txt"] },
  ],
  'm02.lab-shutdown': [
    { goal: 'spec', lines: [file('/root/logger.yaml', LOGGER_FIXED), 'kubectl delete pod logger', 'sleep 3; rm -f /var/log/lab-logger-stop /var/log/lab-logger-codes', ': > /var/log/shipped.log', 'kubectl apply -f /root/logger.yaml', ready('logger'), 'sleep 5'] },
    { goal: 'bye', lines: ['time kubectl delete pod logger', 'i=0; until [ -s /var/log/lab-logger-stop ] || [ $i -ge 30 ]; do sleep 1; i=$((i + 1)); done; tail -n 2 /var/log/shipped.log; cat /var/log/lab-logger-stop /var/log/lab-logger-codes'], waitMs: 3000 },
  ],
  'm02.lab-noshell': [
    {
      goal: 'answer',
      lines: [
        ready('vault-agent'),
        ...debug('vault-agent', 'dbg', 'agent', "tr '\\\\0' '\\\\n' < /proc/1/environ; ls -l /proc/1/fd"),
        "kubectl logs vault-agent -c dbg | grep -o 'UPSTREAM=.*' > /root/debug.txt",
        "kubectl logs vault-agent -c dbg | grep -o '/var/run/[a-z.]*' >> /root/debug.txt",
        'cat /root/debug.txt',
      ],
    },
  ],
  // The scene plants every variant of every pool at once, each on its own
  // object, and the lines solve them all, so whichever variant the exam page
  // draws, its goal passes.
  'exam.m02': [
    { goal: 'metrics', lines: ['grep -i metrics /var/log/kubelet.log | tail -2', "sed -i 's/name: Metrics/name: metrics/' /root/exam/metrics.yaml", `cp /root/exam/metrics.yaml ${M}/metrics.yaml`, until('crictl ps --name metrics --state running', 'metrics', 90)] },
    { goal: 'exporter', lines: ['grep -i exporter /var/log/kubelet.log | tail -2', "sed -i 's/^containers:/  containers:/; /^- name: exporter/,$ s/^/  /' /root/exam/exporter.yaml", `cp /root/exam/exporter.yaml ${M}/exporter.yaml`, until('crictl ps --name exporter --state running', 'exporter', 90)] },
    { goal: 'collector', lines: ['kubectl get pod collector-node-1 -o jsonpath="{.spec.containers[0].image}"; echo', `grep -l 'name: collector' ${M}/*`, `rm ${M}/collector.yaml.bak`, until('crictl ps --name collector --state running', 'collector', 90)] },
    { goal: 'shop', lines: ['kubectl describe pod shop | tail -n 4', 'kubectl create configmap shop-config --from-literal=mode=live', ready('shop', 900)] },
    { goal: 'cart', lines: ['kubectl describe pod cart | tail -n 4', 'kubectl create secret generic cart-secret --from-literal=token=s3cret', ready('cart', 900)] },
    { goal: 'checkout', lines: ['kubectl describe pod checkout | tail -n 4', `kubectl patch configmap checkout-config -p '{"data":{"mode":"live"}}'`, ready('checkout', 900)] },
    {
      goal: 'stop-3',
      lines: [
        "sed -i 's/terminationGracePeriodSeconds: 60/terminationGracePeriodSeconds: 12/; s/\"sleep\", \"1\"/\"sleep\", \"5\"/; s/^  - name: gateway$/  - name: gateway\\n    terminationMessagePolicy: FallbackToLogsOnError\\n    terminationMessagePath: \\/tmp\\/gateway.err/' /root/exam/gateway.yaml",
        'kubectl delete pod gateway',
        'kubectl apply -f /root/exam/gateway.yaml',
        ready('gateway'),
      ],
    },
    { goal: 'stop-5', lines: ['kubectl get pod gateway -o yaml | grep -E "terminationGracePeriodSeconds|sleep"'] },
    {
      goal: 'upstream',
      lines: [
        ...debug('agent', 'dbg', 'agent', "tr '\\\\0' '\\\\n' < /proc/1/environ; ls -l /proc/1/fd"),
        'kubectl get configmap agent-config -o yaml | grep UPSTREAM',
        "kubectl logs agent -c dbg | grep '^UPSTREAM=' | cut -d= -f2- > /root/exam/answer.txt",
        "kubectl logs agent -c dbg | grep -o '/var/run/[a-z.]*' >> /root/exam/answer.txt",
        'cat /root/exam/answer.txt',
      ],
    },
    { goal: 'openfile', lines: ['cat /root/exam/answer.txt'] },
    { goal: 'termlog', lines: ['kubectl get pod gateway -o jsonpath="{.spec.containers[0].terminationMessagePolicy}"; echo'] },
    { goal: 'termpath', lines: ['kubectl get pod gateway -o jsonpath="{.spec.containers[0].terminationMessagePath}"; echo'] },
  ],
};

/** On the emulator a kubelet line may take minutes (an image unpacked, a back-off waited out): each line gets up to fifteen. */
export const SOL_M02: Record<string, Sol> = Object.fromEntries(Object.entries(SOLUTIONS).map(([id, sol]) => [id, sol.map((s) => ({ maxMs: 900_000, ...s }))]));
