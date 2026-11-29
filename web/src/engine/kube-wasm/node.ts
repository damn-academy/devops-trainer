// Dev page: kube.wasm and an RV64 kuberoot worker node in one tab (see
// node-engine.ts, which lesson pages share), with a kubectl prompt, the
// node console and the measurements and checkpoint tools of the dev rounds.
//
// Query: ?harts=2 &memory=1024 (MiB) &v=0 &auto=0 (skip the automatic
// deployment) &logs (component logs in the console pane) &emulator=0
// (control plane only)
// &goenv=GOGC=200;GOMEMLIMIT=900MiB &apiserver=--watch-cache=false
// &capture=1 (once the pod runs, save a checkpoint of the node and the
// control plane through POST /snapshot-upload/<name>) &restore=<base URL>
// (start from such a checkpoint: smp.json, kube-state.json, <sha256>.bin)
// &node=<URL of node.json> (a published node, tools/kube-wasm/publish-node.mjs:
// kube.wasm, checkpoint and medium as content-addressed objects; implies the restore)

import { splitArgs } from './loader';
import { storeObject, storeRam, validateCheckpoint, type SMPCheckpoint } from '../rv64/smp-checkpoint';
import { b64, startNodeEngine, type KubeState, type NodeEngine } from './node-engine';

const params = new URLSearchParams(location.search);
const WEB_DEPLOYMENT = `apiVersion: apps/v1
kind: Deployment
metadata: {name: web, labels: {app: web}}
spec:
  selector: {matchLabels: {app: web}}
  template:
    metadata: {labels: {app: web}}
    spec:
      containers:
      - name: web
        image: docker.io/library/busybox:1.37.0
        imagePullPolicy: Never
        command: [/bin/sh, -c, 'while true; do echo hello from $(hostname); sleep 10; done']
`;
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const statusEl = $<HTMLDivElement>('#status');
const clusterEl = $<HTMLPreElement>('#cluster');
const consoleEl = $<HTMLPreElement>('#console');
let marks: Record<string, number> = {};
/** Registry requests the node made (?logs prints them too). */
const pulls: { path: string; status: number; bytes: number; ms: number }[] = [];
let consoleText = '';
const appendConsole = (s: string) => {
  consoleText = (consoleText + s).slice(-200_000);
  consoleEl.textContent = consoleText;
  consoleEl.scrollTop = consoleEl.scrollHeight;
};
const showMarks = (m: Record<string, number>) => {
  marks = m;
  statusEl.textContent = Object.entries(m).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)} s`).join(' · ');
};

const upload = async (name: string, data: Uint8Array) => {
  const r = await fetch('/snapshot-upload/' + name, { method: 'POST', body: data as Uint8Array<ArrayBuffer> });
  if (!r.ok) throw new Error(`checkpoint upload ${name}: ${r.status}`);
};

async function main() {
  const capturing = params.get('capture') === '1';
  let onConsole: ((text: string) => void) | undefined;
  const e = await startNodeEngine({
    node: params.get('node'),
    restore: params.get('restore'),
    media: params.get('media'),
    wasm: params.get('wasm') ?? './dist/kube.wasm', // e.g. ?wasm=./dist/kube.opt.wasm
    harts: Number(params.get('harts') ?? 2),
    memoryMb: Number(params.get('memory') ?? 1024),
    v: Number(params.get('v') ?? 0),
    // e.g. ?goenv=GOGC=200;GODEBUG=gcstoptheworld=1,gcshrinkstackoff=1
    goenv: Object.fromEntries((params.get('goenv') ?? 'GOGC=50;GOMEMLIMIT=300MiB').split(';').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)] as [string, string]; })),
    // e.g. ?apiserver=--watch-cache=false (';'-separated)
    apiserverArgs: (params.get('apiserver') ?? '').split(';').filter(Boolean),
    emulator: params.get('emulator') !== '0',
    clock: params.get('clock') === 'elapsed' ? 'elapsed' : 'continuous',
    // ?resetPorts=a,b: the node's client ports (from netstat on its console)
    // for checkpoints saved without their connections.
    resetPorts: (params.get('resetPorts') ?? '').split(',').filter(Boolean).map(Number),
    diskCache: params.get('diskCache') !== '0',
    jitBudgetMb: params.get('jitBudgetMb'),
    // ?compilePool=N sets the compile workers of the shared code cache.
    compilePool: params.get('compilePool') ? Number(params.get('compilePool')) : undefined,
    onLog: params.has('logs') ? (_fd, text) => appendConsole(`[kube] ${text}\n`) : undefined,
    onConsole: (text) => { onConsole?.(text); appendConsole(text); },
    // ?registry=<base URL> of the image registry (default /registry/)
    registry: params.get('registry'),
    onRegistry: (r) => {
      pulls.push(r);
      if (params.has('logs')) appendConsole(`[registry] ${r.status} ${r.path} ${r.bytes} B ${r.ms} ms\n`);
    },
    onError: (text) => appendConsole(`\n[page] ${text}\n`),
    onMark: (_n, _ms, m) => showMarks(m),
  });
  const kubectl = (line: string, stdin = '') => e.k.api.kubectl(splitArgs(line), stdin);
  if (params.get('emulator') === '0') return;

  // Save the node (all harts stopped at a barrier) and, while it stands
  // still, the control plane's state; then let the node run on.
  async function saveCheckpoint(engine: NodeEngine) {
    // Free guest memory still holds old data, so nearly every MiB of RAM is
    // nonzero and a restore touches all of it. Drop the page cache and
    // fill the free memory once with zeros (a tmpfs file, then removed):
    // zero MiB chunks are left out of the checkpoint and never written.
    const zeroed = new Promise<void>((resolve) => { onConsole = (t) => { if (t.includes('KUBEWASM_ZEROED')) resolve(); }; });
    engine.sendConsole(
      'sync; echo 3 > /proc/sys/vm/drop_caches; ' +
      'busybox dd if=/dev/zero of=/run/kubewasm-zero bs=1M count=$(busybox awk \'/MemFree/ {print int($2/1024) - 48}\' /proc/meminfo) 2>/dev/null; ' +
      // The console shell has no applet links: rm needs its busybox prefix.
      "busybox rm -f /run/kubewasm-zero; echo KUBEWASM_ZER''OED\n");
    await zeroed;
    onConsole = undefined;
    engine.mark('guest memory zeroed');
    const m = engine.machine()!;
    const snapshots = await engine.pause();
    const state = await engine.k.api.saveState();
    const capturedAt = Date.now();
    const cpus = [];
    for (let h = 0; h < engine.harts; h++) cpus.push(await storeObject(snapshots.get(h)!.blob, upload));
    const cp: SMPCheckpoint = {
      format: 'dt.rv64.smp/v1', harts: engine.harts, bytes: engine.bytes, wasmSha256: m.wasmSha256, disk: engine.disk, capturedAt,
      ticks: Math.max(...[...snapshots.values()].map((s) => s.ticks)), marker: 'RV64_NODE_REGISTERED_READY', cpus,
      device: await storeObject(snapshots.get(0)!.deviceBlob!, upload),
      control: await storeObject(new Uint8Array(m.control).slice(), upload),
      mail: await storeObject(new Uint8Array(m.mail).slice(), upload),
      ram: await storeRam(new Uint8Array(m.memory.buffer, 64, engine.bytes), upload),
    };
    validateCheckpoint(cp, engine.harts, engine.bytes, m.wasmSha256, engine.disk);
    engine.resume();
    // The node's connections to the lab host survive in its RAM; the next
    // tab resets them so that its clients reconnect at once (see restore).
    const kubeState: KubeState = { pki: Object.fromEntries(Object.entries(state.pki).map(([n, v]) => [n, b64(v)])), etcd: b64(state.etcd), tcp: m.tcp() };
    await upload('kube-state.json', new TextEncoder().encode(JSON.stringify(kubeState)));
    await upload('smp.json', new TextEncoder().encode(JSON.stringify(cp)));
    engine.mark('checkpoint saved');
  }

  $<HTMLFormElement>('#guest').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const input = $<HTMLInputElement>('#guest-input');
    e.sendConsole(input.value + '\n');
    input.value = '';
  });
  $<HTMLFormElement>('#kubectl').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const input = $<HTMLInputElement>('#kubectl-input');
    const r = await kubectl(input.value.replace(/^kubectl\s+/, ''));
    $<HTMLPreElement>('#kubectl-out').textContent = `$ kubectl ${input.value}\n${r.stdout}${r.stderr}`;
  });

  // Watch the cluster (the engine itself approves the kubelet's serving
  // certificates and records the node's marks).
  let deployed = false;
  let eventsText = '';
  for (;;) {
    const view = await kubectl('get nodes,pods -A -o wide');
    clusterEl.textContent = `${new Date().toLocaleTimeString()}  bridged connections: ${e.conns()}\n${view.stdout}${view.stderr}${eventsText}`;
    if ('node registered' in marks) {
      const cond = await e.k.api.kubectl(['get', 'node', 'kuberoot-000001', '-o', 'jsonpath={range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}']);
      clusterEl.textContent += `\nconditions:\n${cond.stdout}`;
    }
    if (e.restored) deployed = true; // the deployment came with the checkpoint
    if (e.restored && 'fresh heartbeat' in marks && params.get('auto') !== '0') {
      // A new workload after the restore: scheduled, started and reported
      // by the restored node.
      if (!('new deployment created' in marks)) {
        e.mark('new deployment created');
        await e.k.api.kubectl(['apply', '-f', '-'], WEB_DEPLOYMENT.replace(/\bweb\b/g, 'web2'));
      }
      const p2 = await kubectl('get pods -l app=web2 -o jsonpath={.items[*].status.phase}');
      if (p2.stdout.split(' ').includes('Running')) e.mark('new pod Running');
      // ?events=1: keep the cluster's events once the new pod runs, to see
      // where the time between the deployment and the running pod goes.
      if (params.get('events') === '1' && 'new pod Running' in marks && !eventsText) {
        const ev = await kubectl('get events -A -o custom-columns=FIRST:.firstTimestamp,LAST:.lastTimestamp,COUNT:.count,OBJECT:.involvedObject.name,REASON:.reason,MESSAGE:.message --sort-by=.lastTimestamp');
        eventsText = `\n$ kubectl get events -A\n${ev.stdout}${ev.stderr}`;
      }
    }
    if ('node Ready' in marks && !deployed && params.get('auto') !== '0') {
      deployed = true;
      e.mark('deployment created');
      // busybox is one of the medium's offline images; nothing can be pulled.
      await e.k.api.kubectl(['apply', '-f', '-'], WEB_DEPLOYMENT);
    }
    if (deployed) {
      const pods = await kubectl('get pods -l app=web -o jsonpath={.items[*].status.phase}');
      if (pods.stdout.split(' ').includes('Running')) {
        e.mark('pod Running');
        // Every offline image is in containerd (and unpacked) before the capture.
        if (capturing && !('checkpoint saved' in marks) && 'images loaded' in marks) await saveCheckpoint(e);
        // Bounded, so that an unreachable kubelet cannot stop this loop.
        if (!('logs' in marks)) {
          const logs = await kubectl('logs deploy/web --tail=1 --request-timeout=30s');
          if (logs.code === 0 && logs.stdout.includes('hello')) e.mark('logs');
          const exec = await kubectl('exec deploy/web --request-timeout=30s -- uname -m');
          if (exec.code === 0) e.mark('exec');
          clusterEl.textContent += `\n$ kubectl logs deploy/web --tail=1\n${logs.stdout}${logs.stderr}\n$ kubectl exec deploy/web -- uname -m\n${exec.stdout}${exec.stderr}`;
        }
      }
    }
    // ?guestInfo=1: once the node runs its pod, print what holds the guest's
    // memory on its console (meminfo, file systems, containerd, processes).
    if (params.get('guestInfo') === '1' && 'pod Running' in marks && (!e.restored || 'fresh heartbeat' in marks) && !('guest info' in marks)) {
      e.mark('guest info');
      e.sendConsole(
        'echo GUEST_INFO_BEGIN; busybox free -m; busybox grep -E "^(MemTotal|MemFree|Buffers|Cached|Shmem|AnonPages|Mapped|Slab|SReclaimable|SUnreclaim|KernelStack|PageTables|Percpu):" /proc/meminfo; ' +
        'busybox df -m; busybox du -sm /var/lib/containerd/* /var/lib/kubelet /run/* /tmp /var/log 2>/dev/null | busybox sort -n | busybox tail -20; ' +
        'for p in /proc/[0-9]*; do echo "$(busybox awk \'/VmRSS/ {print $2}\' $p/status 2>/dev/null) $(cat $p/comm 2>/dev/null)"; done | busybox sort -n | busybox tail -12; echo GUEST_INFO_END\n');
    }
    // ?heapAt=120,300: upload Go heap profiles (heap-<s>.pprof) at those
    // seconds after page load, through the same endpoint as checkpoints.
    for (const at of (params.get('heapAt') ?? '').split(',').filter(Boolean).map(Number)) {
      if (performance.now() > at * 1000 && !(`heap ${at}` in marks)) {
        e.mark(`heap ${at}`);
        await upload(`heap-${at}.pprof`, await e.k.api.heapProfile());
      }
    }
    (window as unknown as { kubeNode: unknown }).kubeNode = { marks, pulls, conns: e.conns(), wasmMemoryBytes: e.k.wasmMemoryBytes(), go: e.k.api.memStats(), emu: e.emu() };
    await new Promise((r) => setTimeout(r, 5000));
  }
}

main().catch((err) => { statusEl.textContent = `failed: ${String(err)}`; (window as unknown as { kubeNode: unknown }).kubeNode = { marks, error: String(err) }; });
