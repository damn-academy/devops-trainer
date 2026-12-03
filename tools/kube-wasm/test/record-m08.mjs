// Records the reference transcripts of module 8 of the course Kubernetes Deep
// Dive (web/tests/fixtures/kube-wasm-m08): starts kube.wasm under Node.js (no
// worker node) with the lesson pages' kubeconfig, replays each scenario
// `NN-name.sh` and writes `NN-name.json`, the output of every line as the real
// kube-apiserver 1.37 answered it. tests/kube-lite-m08.test.ts replays the
// same scenarios in the kube-lite simulator and compares.
//
//   node record-m08.mjs --wasm kube.wasm --exec wasm_exec.js --web <web dir> [--only 04]
//
// A scenario line is a learner's terminal line: `kubectl ARGS` with single or
// double quotes, or `sleep N`. Directives: `#file NAME` writes the lesson file
// NAME (m08/files.ts FILES) to the working directory; `#loose REGEX` after a
// line says the simulator need only match REGEX there. Each scenario runs on
// a fresh control plane.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { register } from 'node:module';
import { parseArgs } from 'node:util';

// files.ts imports the full Website CRD as `./files/website-crd.yaml?raw`, as Vite does.
register(`data:text/javascript,${encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith('?raw')) {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL(url.slice(0, -4)), 'utf8');
    return { format: 'module', source: 'export default ' + JSON.stringify(text) + ';', shortCircuit: true };
  }
  return next(url, context);
}`)}`);

const { values } = parseArgs({ options: { wasm: { type: 'string' }, exec: { type: 'string' }, web: { type: 'string' }, only: { type: 'string' } } });
const web = path.resolve(values.web);
const dir = path.join(web, 'tests/fixtures/kube-wasm-m08');
const { createMemFs } = await import(path.join(web, 'src/engine/kube-wasm/memfs.ts'));
const { FILES } = await import(path.join(web, 'src/blocks/deep/m08/files.ts'));

/** Shell words with single and double quotes; quotes are removed. */
export function words(line) {
  const out = [];
  let cur = '', inWord = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'") { const j = line.indexOf("'", i + 1); cur += line.slice(i + 1, j); i = j; inWord = true; continue; }
    if (c === '"') { const j = line.indexOf('"', i + 1); cur += line.slice(i + 1, j); i = j; inWord = true; continue; }
    if (/\s/.test(c)) { if (inWord) out.push(cur); cur = ''; inWord = false; continue; }
    cur += c; inWord = true;
  }
  if (inWord) out.push(cur);
  return out;
}

async function scenario(file) {
  const memfs = createMemFs(() => {});
  globalThis.fs = memfs.fs;
  globalThis.path = path;
  vm.runInThisContext(fs.readFileSync(values.exec, 'utf8'));
  const go = new globalThis.Go();
  go.argv = ['kube-wasm'];
  go.env = { HOME: '/root', TMPDIR: '/tmp' };
  const loaded = new Promise((resolve) => { globalThis.__kubeWasmLoaded = resolve; });
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(values.wasm), go.importObject);
  go.run(instance);
  await loaded;
  const api = globalThis.kubeWasm;
  await api.start({});
  await api.ready();
  memfs.writeFile('/root/.kube/config', 'apiVersion: v1\nkind: Config\nclusters:\n- name: default\n  cluster:\n    server: http://127.0.0.1:8080\nusers:\n- name: default\n  user: {}\ncontexts:\n- name: default\n  context:\n    cluster: default\n    user: default\n    namespace: default\ncurrent-context: default\n');
  const noise = /^Warning: v1 Endpoints is deprecated in v1\.33\+; use discovery\.k8s\.io\/v1 EndpointSlice\n?/gm;
  const kubectl = async (args) => {
    const r = await api.kubectl(['--kubeconfig=/root/.kube/config', ...args], '');
    return { code: r.code, stdout: r.stdout, stderr: r.stderr.replace(noise, '') };
  };
  const steps = [];
  for (const raw of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#file ')) {
      const name = line.slice(6).trim();
      if (!(name in FILES)) throw new Error(`no file ${name} in m08/files.ts FILES`);
      memfs.writeFile(`/${name}`, FILES[name]);
      continue;
    }
    if (line.startsWith('#loose ')) { steps[steps.length - 1].loose = line.slice(7); continue; }
    if (line.startsWith('#')) continue;
    if (line.startsWith('sleep ')) { await new Promise((r) => setTimeout(r, Number(line.slice(6)) * 1000)); steps.push({ line, code: 0, stdout: '', stderr: '' }); continue; }
    const ws = words(line);
    if (ws[0] !== 'kubectl') throw new Error(`unsupported line: ${line}`);
    steps.push({ line, ...(await kubectl(ws.slice(1))) });
  }
  fs.writeFileSync(path.join(dir, file.replace(/\.sh$/, '.json')), JSON.stringify({ recorded: 'kube.wasm 1.37.2 under Node.js, no worker node', scenario: file, steps }, null, 1) + '\n');
  console.log(`${file}: ${steps.length} lines`);
}

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sh') && (!values.only || f.startsWith(values.only))).sort()) {
  // One control plane per process: each scenario runs in a child process.
  if (process.env.RECORD_ONE) { if (file === process.env.RECORD_ONE) { await scenario(file); process.exit(0); } continue; }
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [...process.execArgv, new URL(import.meta.url).pathname, ...process.argv.slice(2)], { env: { ...process.env, RECORD_ONE: file }, stdio: 'inherit', timeout: 600_000 });
  if (r.status !== 0) { console.error(`${file}: failed (${r.status ?? r.signal})`); process.exitCode = 1; }
}
