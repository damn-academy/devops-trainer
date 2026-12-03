// The Kubernetes node of module 2 (profile lab-kube) on the real emulator:
// how long the learner waits for each thing the module asks of it. It boots
// the profile in-process, runs the node's setup, starts a static pod, brings
// up etcd and kube-apiserver with `lab-api up`, and times the commands the
// lessons use most. Every measurement is printed as `TIMING <what> <ms>`
// (wall-clock time on the host, which is what the learner feels); the test
// fails only when the API server does not come up at all. It needs
// `npm run fetch:v86` and `npm run build:lab-image`, so it runs in CI:
//
//   KUBE_V86=1 npx vitest run tests/deep-kube-v86.test.ts --silent=false

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { createHost } from '../src/engine/v86/host';
import { V86Lab } from '../src/engine/v86/lab';
import type { MachineAssets, TransportFactory } from '../src/engine/v86/machine';
import { KUBE_SETUP } from '../src/blocks/deep/m02/node';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = `${root}public/v86/lab/`;
type Boot = { kernel?: { file: string }; initrd?: { file: string } };
const manifest = existsSync(`${dir}manifest.json`) ? (JSON.parse(readFileSync(`${dir}manifest.json`, 'utf8')) as Boot & { profiles: Record<string, Boot> }) : null;
const bootFile = (what: 'kernel' | 'initrd', fallback: string): string => manifest?.profiles['lab-kube']?.[what]?.file ?? manifest?.[what]?.file ?? fallback;
const assets: MachineAssets = {
  wasm: `${root}node_modules/v86/build/v86.wasm`,
  bios: `${root}public/v86/seabios.bin`,
  vgaBios: `${root}public/v86/vgabios.bin`,
  bzimage: `${dir}${bootFile('kernel', 'vmlinuz-virt')}`,
  initrd: `${dir}${bootFile('initrd', 'initramfs-lab')}`,
  fsJson: `${dir}lab-kube.fs.json`,
  filesBase: `${dir}files/`,
  cmdline: 'rw root=host9p rootfstype=9p console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on psi=1',
  kernelSha: 'test',
};
const enabled = !!process.env.KUBE_V86 && existsSync(assets.fsJson!);

const inProcess: TransportFactory = (onMessage) => {
  const host = createHost((m) => setTimeout(() => onMessage(m), 0));
  return { post: (m) => void host(m), terminate() {} };
};
const cleanup: (() => void)[] = [];
afterAll(() => cleanup.forEach((f) => f()));

const POD = `apiVersion: v1
kind: Pod
metadata:
  name: probe
spec:
  nodeName: node-1
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "while true; do echo tick; sleep 5; done"]`;

/** A command that writes a file, with no heredoc for the service shell to parse. */
const put = (path: string, body: string) => `echo ${Buffer.from(`${body}\n`).toString('base64')} | base64 -d > ${path}`;

describe.skipIf(!enabled)('the Kubernetes node of module 2 on the real emulator', () => {
  it('starts the kubelet, a static pod and the API server, and answers commands', async () => {
    const l = new V86Lab({ transport: inProcess, assets, nodes: [{ name: 'node-1', profile: 'lab-kube', ip: '10.0.0.11/24', memoryMB: 768 }] });
    cleanup.push(() => l.dispose());
    /** Put before every command: the environment of a profiling variant. */
    let pre = '';
    const timed = async (what: string, cmd: string) => {
      const t0 = performance.now();
      const r = await l.exec('node-1', `${pre}${cmd}`);
      const ms = Math.round(performance.now() - t0);
      console.log(`TIMING ${what} ${ms} (exit ${r.exit})`);
      return { ...r, ms };
    };
    /** Repeat `cmd` until its output matches, every `stepMs`; the time until it does. */
    const until = async (what: string, cmd: string, re: RegExp, maxMs: number, stepMs = 2000) => {
      const t0 = performance.now();
      while (performance.now() - t0 < maxMs) {
        const r = await l.exec('node-1', `${pre}${cmd}`);
        if (re.test(r.out)) {
          const ms = Math.round(performance.now() - t0);
          console.log(`TIMING ${what} ${ms}`);
          return ms;
        }
        await new Promise((res) => setTimeout(res, stepMs));
      }
      console.log(`TIMING ${what} NEVER (after ${maxMs} ms)`);
      const d = await l.exec('node-1', 'crictl pods; crictl ps -a; for c in $(crictl ps -a -q | head -3); do crictl inspect $c | grep -iE "reason|message|exitCode" | head -6; crictl logs $c 2>&1 | tail -n 5; done; tail -n 25 /var/log/kubelet.log | cut -c1-400; tail -n 15 /var/log/containerd.log | cut -c1-400; dmesg | tail -n 15');
      console.log(d.out);
      return -1;
    };

    let t0 = performance.now();
    await l.start();
    console.log(`TIMING boot ${Math.round(performance.now() - t0)}`);
    for (const cmd of KUBE_SETUP) await timed('setup', cmd);
    await timed('crictl ps (1)', 'crictl ps');
    await timed('crictl ps (2)', 'crictl ps');
    await timed('crictl pods', 'crictl pods');

    await timed('write static pod', put('/etc/kubernetes/manifests/web.yaml', POD.replace('name: probe', 'name: web').replace('  nodeName: node-1\n', '')));
    await until('static pod running', 'crictl ps --name app --state running -q', /\w/, 300_000);
    await timed('crictl logs', 'crictl logs $(crictl ps --name app -q | head -1) | tail -n 2');
    await timed('remove static pod', 'rm /etc/kubernetes/manifests/web.yaml');
    await until('static pod gone', 'crictl pods --state ready -q | wc -l', /^0\s*$/, 300_000);

    // The API server: started in the background so that its progress can be watched.
    t0 = performance.now();
    await l.exec('node-1', '(lab-api up > /tmp/lab-api.log 2>&1 &)');
    await until('etcd healthy', 'wget -qO- http://127.0.0.1:2379/health', /true/, 900_000, 3000);
    // Asked with openssl, as lab-api does: a kubectl every few seconds would take the CPU the start needs.
    const api = await until('kube-apiserver ready', "printf 'GET /readyz HTTP/1.0\\r\\n\\r\\n' | timeout 60 openssl s_client -quiet -cipher DEFAULT@SECLEVEL=0 -connect 127.0.0.1:6443 -cert /etc/kubernetes/pki/admin.crt -key /etc/kubernetes/pki/admin.key 2>/dev/null", /^ok/m, 2_400_000, 10_000);
    const node = await until('node-1 Ready', "kubectl --kubeconfig /etc/kubernetes/admin.kubeconfig get node node-1 -o jsonpath='{.status.conditions[?(@.type==\"Ready\")].status}' 2>&1", /True/, 900_000, 15_000);
    console.log(`TIMING lab-api up in total ${Math.round(performance.now() - t0)}`);
    const diag = await l.exec('node-1', 'free -m; uptime; cat /tmp/lab-api.log; tail -n 15 /var/log/kube-apiserver.log | cut -c1-300; tail -n 5 /var/log/etcd.log | cut -c1-300; ps -o pid,vsz,rss,args | grep -E "etcd|kube|containerd" | grep -v grep');
    console.log(diag.out);
    expect(api, 'the API server never became ready').toBeGreaterThan(0);
    expect(node, 'node-1 never became Ready').toBeGreaterThan(0);

    for (let i = 1; i <= 3; i++) await timed(`kubectl get pods (${i})`, 'kubectl get pods');
    await timed('kubectl get nodes', 'kubectl get nodes');
    await timed('kubectl apply', `${put('/root/probe.yaml', POD)} && kubectl apply -f /root/probe.yaml`);
    await until('pod Running', 'kubectl get pod probe', /Running/, 300_000);
    await timed('kubectl describe pod', 'kubectl describe pod probe');
    await timed('kubectl logs', 'kubectl logs probe');
    await timed('kubectl exec', 'kubectl exec probe -- true');
    await timed('kubectl get pod -o yaml', 'kubectl get pod probe -o yaml');
    await timed('kubectl delete pod', 'kubectl delete pod probe --grace-period=1');
    await timed('crictl ps (with API)', 'crictl ps');
    console.log((await l.exec('node-1', 'free -m; uptime')).out);

    // ── where the time of a kubectl command goes ──
    /** The requests of one kubectl command with their server-side times (-v=6), and its whole time. */
    const traced = async (what: string, cmd: string) => {
      const r = await timed(what, `${cmd} -v=6 2>&1 | grep -oE '(verb|"(GET|POST|PATCH|DELETE|PUT))[^]]*|url=[^ ]*|status="[0-9]+|milliseconds=[0-9]+|[A-Z]+ https://[^ ]+ [0-9]+ [A-Za-z ]+ in [0-9]+ milliseconds' | tr '\\n' ' '`);
      console.log(`  requests: ${r.out.replace(/\s+/g, ' ').slice(0, 1500)}`);
    };
    const profile = async (tag: string) => {
      await timed(`[${tag}] kubectl version --client`, 'kubectl version --client >/dev/null');
      await timed(`[${tag}] kubectl get --raw /readyz`, 'kubectl get --raw /readyz');
      await traced(`[${tag}] kubectl get pods`, 'kubectl get pods');
      await timed(`[${tag}] write manifest`, put('/root/p2.yaml', POD.replace('name: probe', 'name: p2')));
      await traced(`[${tag}] kubectl apply`, 'kubectl apply -f /root/p2.yaml');
      await until(`[${tag}] p2 Running`, 'kubectl get pod p2', /Running/, 300_000, 1000);
      await timed(`[${tag}] kubectl apply --validate=false (unchanged)`, 'kubectl apply --validate=false -f /root/p2.yaml');
      await timed(`[${tag}] kubectl create --dry-run=server`, 'kubectl create --dry-run=server -f /root/p2.yaml -o name');
      await traced(`[${tag}] kubectl describe pod`, 'kubectl describe pod p2');
      await timed(`[${tag}] kubectl delete --wait=false`, 'kubectl delete pod p2 --grace-period=1 --wait=false');
      await until(`[${tag}] p2 gone`, 'kubectl get pod p2 2>&1', /NotFound/, 300_000, 500);
      await timed(`[${tag}] crictl ps`, 'crictl ps >/dev/null');
      console.log((await l.exec('node-1', 'top -b -n 1 | head -n 15')).out);
    };
    await profile('baseline');
    // kubectl's discovery and OpenAPI cache on tmpfs instead of the 9p root.
    await l.exec('node-1', 'mkdir -p /run/kubecache');
    pre = 'export KUBECACHEDIR=/run/kubecache; ';
    await profile('cache on tmpfs');
    // A lighter API server: no API priority and fairness, no profiling, no endpoint reconciler.
    await timed('restart kube-apiserver lighter', 'kill $(cat /run/kube-apiserver.pid); sleep 3; LAB_APISERVER_EXTRA="--enable-priority-and-fairness=false --profiling=false --endpoint-reconciler-type=none --disable-admission-plugins=ServiceAccount,PodSecurity,ResourceQuota,LimitRanger,Priority,MutatingAdmissionWebhook,ValidatingAdmissionWebhook,ValidatingAdmissionPolicy,MutatingAdmissionPolicy,DefaultStorageClass,StorageObjectInUseProtection,PersistentVolumeClaimResize,RuntimeClass,CertificateApproval,CertificateSigning,CertificateSubjectRestriction,ClusterTrustBundleAttest,DefaultIngressClass" lab-api plane > /tmp/plane2.log 2>&1; tail -n 3 /tmp/plane2.log');
    await until('node-1 Ready again', "kubectl get node node-1 -o jsonpath='{.status.conditions[?(@.type==\"Ready\")].status}' 2>&1", /True/, 600_000, 3000);
    await profile('lighter apiserver');
    // A quieter kubelet: the node status every minute, logs at -v=1.
    await timed('restart kubelet quieter', 'printf "nodeStatusUpdateFrequency: 1m\\nnodeStatusReportFrequency: 5m\\n" >> /var/lib/kubelet/config.yaml; sed -i "s/ -v=2 / -v=1 /" /usr/libexec/dt/lab-kube/kubelet-start; /usr/libexec/dt/lab-kube/kubelet-start; sleep 5');
    await until('node-1 Ready after kubelet', "kubectl get node node-1 -o jsonpath='{.status.conditions[?(@.type==\"Ready\")].status}' 2>&1", /True/, 600_000, 3000);
    await profile('quieter kubelet');
    l.dispose();
  }, 5_400_000);
});
