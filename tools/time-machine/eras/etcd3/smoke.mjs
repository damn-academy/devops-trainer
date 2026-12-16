// Smoke test of an era D Time Machine runtime (tm-<version>.wasm) under
// Node.js, with the page's in-memory file system: start the control plane,
// wait for it, list namespaces, register a Node object, create a Deployment
// (or a ReplicationController where the release cannot create one) and wait
// until the release's own scheduler binds a pod to that node. Prints the
// timings and the binary's size and exits 0 on success.
//
//   node smoke.mjs --wasm tm-v1.16.wasm --exec wasm_exec.js
//                  [--memfs web/src/engine/kube-wasm/memfs.ts] [--timeout 180]
//                  [--brotli] [--json result.json] [--logs]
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
    brotli: { type: 'boolean', default: false },
    json: { type: 'string' },
    logs: { type: 'boolean', default: false },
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

// Sizes of the binary as it would be served.
const bytes = fs.readFileSync(values.wasm);
result.size = { raw: bytes.length, gzip: zlib.gzipSync(bytes, { level: 9 }).length };
if (values.brotli) {
  result.size.brotli = zlib.brotliCompressSync(bytes, { params: {
    [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
    [zlib.constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } }).length;
}

// The page's file system: the Go program sees only memory, as in a tab.
const { createMemFs } = await import(path.resolve(values.memfs));
const goLog = [];
globalThis.fs = createMemFs((fd, text) => {
  goLog.push(text);
  if (goLog.length > 400) goLog.shift();
  if (values.logs) (fd === 2 ? process.stderr : process.stdout).write(text + '\n');
}).fs;
globalThis.path = path;
vm.runInThisContext(fs.readFileSync(values.exec, 'utf8'));

const go = new globalThis.Go();
go.argv = ['tm-runtime'];
go.env = { HOME: '/root', TMPDIR: '/tmp', USER: 'root' };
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

const watchdog = setInterval(() => {
  if (exited) fail('the Go program exited');
  if (performance.now() > deadline) fail(`timeout after ${values.timeout} s`);
}, 200);

async function cli(args, stdin) {
  const t = performance.now();
  const r = await tm.cli(args, stdin);
  const took = Math.round(performance.now() - t);
  log(`kubectl ${args.join(' ')} -> ${r.code} (${took} ms)`);
  return { ...r, ms: took };
}

const sleep = (n) => new Promise((r) => setTimeout(r, n));

try {
  const ts = performance.now();
  await tm.start({});
  result.phases = await tm.ready();
  result.readyMs = Math.round(performance.now() - ts);
  result.info = tm.info();
  log(`${tm.version} (${tm.tag}) ready in ${result.readyMs} ms`, JSON.stringify(result.phases));

  const ns = await cli(['get', 'ns']);
  if (ns.code !== 0 || !/kube-system/.test(ns.stdout)) fail(`get ns: ${ns.stderr}${ns.stdout}`);
  result.steps.getNsMs = ns.ms;
  const ns2 = await cli(['get', 'ns']);
  result.steps.getNsAgainMs = ns2.ms;

  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const node = `apiVersion: v1
kind: Node
metadata:
  name: smoke-node
  labels: {kubernetes.io/hostname: smoke-node}
status:
  capacity: {cpu: "4", memory: 8Gi, pods: "110"}
  allocatable: {cpu: "4", memory: 8Gi, pods: "110"}
  conditions:
  - {type: Ready, status: "True", reason: KubeletReady, message: smoke, lastHeartbeatTime: "${now}", lastTransitionTime: "${now}"}
  addresses:
  - {type: InternalIP, address: 10.0.0.10}
`;
  const cn = await cli(['create', '-f', '-'], node);
  if (cn.code !== 0) fail(`create node: ${cn.stderr}`);
  result.steps.createNodeMs = cn.ms;

  // A Deployment where kubectl can create one, else a ReplicationController.
  const tw = performance.now();
  let w = await cli(['create', 'deployment', 'web', '--image=nginx']);
  result.workload = 'kubectl create deployment';
  if (w.code !== 0) {
    w = await cli(['run', 'web', '--image=nginx']);
    result.workload = 'kubectl run';
  }
  if (w.code !== 0) {
    w = await cli(['create', '-f', '-'], `apiVersion: v1
kind: ReplicationController
metadata: {name: web}
spec:
  replicas: 1
  selector: {app: web}
  template:
    metadata: {labels: {app: web}}
    spec:
      containers: [{name: web, image: nginx}]
`);
    result.workload = 'ReplicationController';
  }
  if (w.code !== 0) fail(`create workload: ${w.stderr}`);
  result.steps.createWorkloadMs = w.ms;

  for (;;) {
    const r = await tm.cli(['get', 'pods', '-o', 'jsonpath={range .items[*]}{.metadata.name} {.spec.nodeName}{"\\n"}{end}']);
    const bound = r.stdout.split('\n').find((l) => l.endsWith(' smoke-node'));
    if (bound) {
      result.steps.scheduledMs = Math.round(performance.now() - tw);
      result.pod = bound.split(' ')[0];
      log(`pod ${result.pod} bound to smoke-node ${result.steps.scheduledMs} ms after the workload was created`);
      break;
    }
    await sleep(250);
  }
  const all = await cli(['get', 'all', '-o', 'wide']);
  console.log(all.stdout + all.stderr);
  result.mem = tm.memStats();
  result.ok = true;
  clearInterval(watchdog);
  finish(0);
} catch (e) {
  fail(String(e && e.stack || e));
}
