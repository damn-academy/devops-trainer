// Smoke test of an etcd v2 era Time Machine runtime (tm-<version>.wasm,
// v0.2 to v1.5) under Node.js, with the page's in-memory file system.
//
// It starts the control plane with three nodes, waits for it, answers the
// apiserver's and controller-manager's calls to the nodes (GET /healthz,
// /podInfo on node-N:10250 and 10.240.0.(10+N):10250, through listen()),
// lists the nodes with the release's CLI, registers Node objects where the
// release has no -machines flag, creates a pod and a replication controller
// with the CLI and waits until the release's scheduler binds the pod to a
// node. Prints the timings and the binary's size and exits 0 on success.
//
//   node smoke.mjs --wasm tm-v0.4.wasm --exec wasm_exec.js
//                  [--memfs web/src/engine/kube-wasm/memfs.ts] [--timeout 180]
//                  [--json result.json] [--logs] [--cli kubecfg|kubectl]
//
// Needs Node 22.18+ (TypeScript type stripping for memfs.ts).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { values } = parseArgs({
  options: {
    wasm: { type: 'string' },
    exec: { type: 'string' },
    memfs: { type: 'string', default: path.join(here, '../../../../web/src/engine/kube-wasm/memfs.ts') },
    timeout: { type: 'string', default: '180' },
    json: { type: 'string' },
    logs: { type: 'boolean', default: false },
    cli: { type: 'string' },
    stacks: { type: 'string' },
  },
});
if (!values.wasm || !values.exec) {
  console.error('usage: node smoke.mjs --wasm tm-<version>.wasm --exec wasm_exec.js [--memfs memfs.ts]');
  process.exit(2);
}

const t0 = performance.now();
const ms = () => Math.round(performance.now() - t0);
const deadline = t0 + Number(values.timeout) * 1000;
const result = { wasm: path.basename(values.wasm), ok: false, steps: {} };
const log = (...a) => console.log(`[${String(ms()).padStart(6)} ms]`, ...a);

const bytes = fs.readFileSync(values.wasm);
result.size = { raw: bytes.length, gzip: zlib.gzipSync(bytes, { level: 9 }).length };

const { createMemFs } = await import(path.resolve(values.memfs));
const goLog = [];
globalThis.fs = createMemFs((fd, text) => {
  goLog.push(text);
  if (goLog.length > 400) goLog.shift();
  if (values.logs) (fd === 2 ? process.stderr : process.stdout).write(text + '\n');
}).fs;
globalThis.path = path;
vm.runInThisContext(fs.readFileSync(values.exec, 'utf8'));

// The deadline also covers loading: a release whose package init hangs fails
// here instead of running forever.
function fail(msg) {
  result.error = msg;
  log('FAIL', msg);
  if (!values.logs) console.log('--- last output of the Go program ---\n' + goLog.slice(-60).join('\n'));
  finish(1);
}

function finish(code) {
  result.totalMs = ms();
  console.log('RESULT ' + JSON.stringify(result));
  if (values.json) fs.writeFileSync(values.json, JSON.stringify(result, null, 2) + '\n');
  process.exit(code);
}

setInterval(() => {
  if (exited) fail('the Go program exited');
  if (performance.now() > deadline) fail(`timeout after ${values.timeout} s`);
}, 200);

const go = new globalThis.Go();
go.argv = ['tm-runtime'];
go.env = { HOME: '/root', TMPDIR: '/tmp', USER: 'root' };
if (values.stacks) go.env.TM_STACKS = values.stacks;
let exited = false;
const loaded = new Promise((resolve) => { globalThis.__kubeTMLoaded = resolve; });
const tc = performance.now();
const module = await WebAssembly.compile(bytes);
result.compileMs = Math.round(performance.now() - tc);
const instance = await WebAssembly.instantiate(module, go.importObject);
go.run(instance).then(() => { exited = true; }, () => { exited = true; });
await loaded;
result.initMs = Math.round(performance.now() - tc) - result.compileMs;
const tm = globalThis.kubeTM;
result.version = tm.version;
result.tag = tm.tag;
log(`loaded ${tm.version} (compile ${result.compileMs} ms, init ${result.initMs} ms)`);

const sleep = (n) => new Promise((r) => setTimeout(r, n));
const enc = new TextEncoder();
const dec = new TextDecoder();

// --- the nodes: a minimal kubelet HTTP endpoint over listen() -------------
const NODES = ['node-1', 'node-2', 'node-3'];
const nodeCalls = {};
function serveNode(addr) {
  return tm.listen(addr, (conn) => {
    let buf = '';
    conn.start((chunk) => {
      buf += dec.decode(chunk);
      for (;;) {
        const end = buf.indexOf('\r\n\r\n');
        if (end < 0) return;
        const head = buf.slice(0, end);
        buf = buf.slice(end + 4);
        const [method, url] = head.split(' ');
        const p = url.split('?')[0];
        nodeCalls[p] = (nodeCalls[p] || 0) + 1;
        const ok = p === '/healthz';
        const body = ok ? 'ok' : '404 page not found';
        conn.write(enc.encode(`HTTP/1.1 ${ok ? '200 OK' : '404 Not Found'}\r\nContent-Type: text/plain\r\nContent-Length: ${body.length}\r\n\r\n${method === 'HEAD' ? '' : body}`));
      }
    }, () => {});
  });
}

// --- plain HTTP to the apiserver over connect() -----------------------------
function http(method, p, body) {
  return new Promise((resolve) => {
    const chunks = [];
    const c = tm.connect(tm.info().apiserver || '127.0.0.1:8080', (d) => chunks.push(d), () => {
      const text = Buffer.concat(chunks.map((x) => Buffer.from(x))).toString('utf8');
      const i = text.indexOf('\r\n\r\n');
      const status = Number(text.split(' ')[1]);
      resolve({ status, body: i >= 0 ? text.slice(i + 4) : '' });
    });
    const b = body ? enc.encode(body) : new Uint8Array();
    c.write(enc.encode(`${method} ${p} HTTP/1.0\r\nHost: 127.0.0.1\r\nContent-Type: application/json\r\nContent-Length: ${b.length}\r\n\r\n`));
    if (b.length) c.write(b);
  });
}

let tool;
async function cli(args, stdin) {
  const t = performance.now();
  const r = await tm.cli(args, stdin, tool);
  const took = Math.round(performance.now() - t);
  log(`${tool} ${args.join(' ')} -> ${r.code} (${took} ms)`);
  return { ...r, ms: took };
}

// --- objects in the API version the release serves --------------------------
function podJSON(v, name) {
  const c = [{ name: 'nginx', image: 'nginx', ports: [{ containerPort: 80 }] }];
  if (v === 'v1beta1' || v === 'v1beta2') {
    return { kind: 'Pod', apiVersion: v, id: name, labels: { app: name },
      desiredState: { manifest: { version: v, id: name, containers: c } } };
  }
  return { kind: 'Pod', apiVersion: v, metadata: { name, labels: { app: name } }, spec: { containers: c } };
}
function rcJSON(v, name) {
  const c = [{ name: 'nginx', image: 'nginx' }];
  if (v === 'v1beta1' || v === 'v1beta2') {
    return { kind: 'ReplicationController', apiVersion: v, id: name, labels: { app: name },
      desiredState: { replicas: 2, replicaSelector: { app: name },
        podTemplate: { labels: { app: name }, desiredState: { manifest: { version: v, id: name, containers: c } } } } };
  }
  return { kind: 'ReplicationController', apiVersion: v, metadata: { name, labels: { app: name } },
    spec: { replicas: 2, selector: { app: name },
      template: { metadata: { labels: { app: name } }, spec: { containers: c } } } };
}
function nodeJSON(v, name, i) {
  if (v === 'v1beta1' || v === 'v1beta2') {
    return { kind: 'Minion', apiVersion: v, id: name, hostIP: `10.240.0.${10 + i}`,
      resources: { capacity: { cpu: 2000, memory: 4294967296, pods: 20 } },
      status: { conditions: [{ kind: 'Ready', status: 'Full' }] } };
  }
  const cap = { cpu: '2', memory: '4Gi', pods: '20' };
  return { kind: 'Node', apiVersion: v, metadata: { name, labels: { 'kubernetes.io/hostname': name } },
    spec: { externalID: name },
    status: { capacity: cap, allocatable: cap, addresses: [{ type: 'InternalIP', address: `10.240.0.${10 + i}` }],
      conditions: [{ type: 'Ready', status: 'True', reason: 'KubeletReady', lastHeartbeatTime: new Date().toISOString(), lastTransitionTime: new Date().toISOString() }] } };
}
const ns = (v) => (v === 'v1beta1' || v === 'v1beta2' ? '' : '/namespaces/default');
const hostOf = (v, o) => o?.spec?.nodeName || o?.spec?.host || o?.desiredState?.host || o?.currentState?.host || '';

try {
  for (const [i, n] of NODES.entries()) {
    for (const a of [`${n}:10250`, `10.240.0.${11 + i}:10250`]) {
      const err = serveNode(a);
      if (err && !/in use/.test(err)) log(`listen ${a}: ${err}`);
    }
  }
  log('nodes listening');
  const ts = performance.now();
  await tm.start({ nodes: NODES });
  log('started');
  result.phases = await tm.ready();
  result.readyMs = Math.round(performance.now() - ts);
  const info = tm.info();
  result.info = info;
  tool = values.cli || info.cli;
  log(`${tm.version} (${tm.tag}) ready in ${result.readyMs} ms`, JSON.stringify(result.phases), JSON.stringify(info));
  const versions = info.apiVersions || [];
  const v = versions.includes('v1beta1') ? 'v1beta1' : versions.includes('v1') ? 'v1' : versions[versions.length - 1];
  result.apiVersion = v;

  // Nodes: listed by the CLI; registered when no -machines made them.
  const listNodes = async () => {
    let r = tool === 'kubecfg' ? await cli(['list', 'minions']) : await cli(['get', 'nodes']);
    if (r.code !== 0 && tool === 'kubectl') r = await cli(['get', 'minions']);
    return r;
  };
  let nodes = await listNodes();
  result.steps.listNodesMs = nodes.ms;
  if (nodes.code !== 0) fail(`list nodes: ${nodes.stderr}${nodes.stdout}`);
  if (!/node-1/.test(nodes.stdout)) {
    // Releases without -machines, and v0.18 to v1.0, where the flag is
    // deprecated and makes no nodes, wait for the kubelets to register:
    // register them as a kubelet would. A node -machines made in the
    // meantime answers "already exists".
    for (const [i, n] of NODES.entries()) {
      const node = nodeJSON(v, n, i + 1);
      let r = await cli(tool === 'kubecfg' ? ['-c', '-', 'create', 'minions'] : ['create', '-f', '-'], JSON.stringify(node));
      if (r.code !== 0 && /error validating/.test(r.stderr + r.stdout)) {
        // The client-side schema of each release wants other NodeStatus
        // fields (allocatable from v1.2 on, images required in v1.2); the
        // apiserver accepts the node either way.
        r = await cli(['create', '--validate=false', '-f', '-'], JSON.stringify(node));
      }
      if (r.code !== 0 && !/already exists/.test(r.stderr + r.stdout)) fail(`create node ${n}: ${r.stderr}${r.stdout}`);
    }
    result.steps.registeredNodes = true;
    for (let k = 0; k < 100 && !/node-1/.test(nodes.stdout); k++) {
      await sleep(300);
      nodes = await listNodes();
    }
    if (!/node-1/.test(nodes.stdout)) fail(`nodes did not appear: ${nodes.stdout}${nodes.stderr}`);
  }
  // v0.14 to v0.17: the node controller made the nodes from -machines, and
  // their kubelets post the Ready condition (PUT on the node until v0.15,
  // on its status subresource from v0.16). Post it as they would.
  // Until v0.13 the node controller probes the kubelets' /healthz and marks
  // the nodes Ready itself within a few seconds.
  for (let k = 0; k < 15 && /Unknown|NotReady/.test(nodes.stdout); k++) {
    await sleep(200);
    nodes = await listNodes();
  }
  if (/Unknown|NotReady/.test(nodes.stdout)) {
    const flatV = v === 'v1beta1' || v === 'v1beta2';
    const base = flatV ? `/api/${v}/minions` : `/api/${v}/nodes`;
    for (const n of NODES) {
      // 409: the node controller wrote the node in between; read it again.
      let r;
      for (let k = 0; k < 5; k++) {
        const cur = await http('GET', `${base}/${n}`);
        if (cur.status !== 200) fail(`get node ${n}: ${cur.status} ${cur.body}`);
        const o = JSON.parse(cur.body);
        const t = new Date().toISOString();
        o.status = { ...(o.status || {}), conditions: [flatV
          ? { kind: 'Ready', status: 'True', reason: 'kubelet is posting ready status', lastProbeTime: t, lastTransitionTime: t }
          : { type: 'Ready', status: 'True', reason: 'KubeletReady', lastProbeTime: t, lastHeartbeatTime: t, lastTransitionTime: t }] };
        r = await http('PUT', `${base}/${n}/status`, JSON.stringify(o));
        if (r.status >= 400 && r.status !== 409) r = await http('PUT', `${base}/${n}`, JSON.stringify(o));
        if (r.status !== 409) break;
      }
      if (r.status >= 400) fail(`update node ${n}: ${r.status} ${r.body}`);
    }
    result.steps.postedNodeStatus = true;
    for (let k = 0; k < 50 && /Unknown|NotReady/.test(nodes.stdout); k++) {
      await sleep(200);
      nodes = await listNodes();
    }
  }
  console.log(nodes.stdout.trimEnd());

  // A pod, bound by the scheduler.
  const tp = performance.now();
  const create = await cli(tool === 'kubecfg' ? ['-c', '-', 'create', 'pods'] : ['create', '-f', '-'], JSON.stringify(podJSON(v, 'web')));
  if (create.code !== 0) fail(`create pod: ${create.stderr}${create.stdout}`);
  result.steps.createPodMs = create.ms;
  let host = '';
  for (let k = 0; k < 600 && !host; k++) {
    const r = await http('GET', `/api/${v}${ns(v)}/pods/web`);
    if (r.status === 200) host = hostOf(v, JSON.parse(r.body));
    if (!host) await sleep(100);
  }
  if (!host) fail('the scheduler did not bind the pod');
  result.steps.scheduledMs = Math.round(performance.now() - tp);
  result.steps.host = host;
  log(`pod web bound to ${host} in ${result.steps.scheduledMs} ms`);
  const pods = await cli(tool === 'kubecfg' ? ['list', 'pods'] : ['get', 'pods']);
  console.log(pods.stdout.trimEnd());
  result.steps.listPodsMs = pods.ms;

  // A replication controller: the controller-manager makes its pods.
  const tr = performance.now();
  const rc = await cli(tool === 'kubecfg' ? ['-c', '-', 'create', 'replicationControllers'] : ['create', '-f', '-'], JSON.stringify(rcJSON(v, 'rc')));
  if (rc.code !== 0) fail(`create rc: ${rc.stderr}${rc.stdout}`);
  let made = 0;
  for (let k = 0; k < 600 && made < 2; k++) {
    const sel = v === 'v1beta1' || v === 'v1beta2' ? 'labels=app%3Drc' : 'labelSelector=app%3Drc';
    const r = await http('GET', `/api/${v}${ns(v)}/pods?${sel}`);
    if (r.status === 200) {
      const l = JSON.parse(r.body);
      made = (l.items || []).filter((p) => hostOf(v, p)).length;
    }
    if (made < 2) await sleep(100);
  }
  result.steps.rcPodsBound = made;
  result.steps.rcMs = Math.round(performance.now() - tr);
  if (made < 2) fail(`the replication controller's pods were not created and bound (${made}/2)`);
  log(`rc made 2 pods, bound in ${result.steps.rcMs} ms`);

  result.nodeCalls = nodeCalls;
  result.ok = true;
  finish(0);
} catch (e) {
  fail(String(e && e.stack || e));
}
