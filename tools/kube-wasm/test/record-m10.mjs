// Records the reference transcripts of module 10 of the course Kubernetes Deep
// Dive (web/tests/fixtures/kube-wasm-m10); a copy of record-m07.mjs with the
// module's files and fixtures: starts kube.wasm under Node.js (no
// worker node) with the lesson pages' audit settings and kubeconfig, replays
// each scenario `NN-name.sh` and writes `NN-name.json`, the output of every
// line as the real kube-apiserver 1.37 answered it. tests/kube-lite-m10.test.ts
// replays the same scenarios in the kube-lite simulator and compares.
//
//   node record-m10.mjs --wasm kube.wasm --exec wasm_exec.js --web <web dir> [--only 04]
//
// A scenario line is a learner's terminal line, in the small part of the
// shell the scenarios use: `kubectl ARGS` with single or double quotes,
// `$(kubectl ARGS)` inside an argument, `kubectl ARGS | base64 -d > FILE`,
// `sleep N` and the trainer's `cluster audit`. Directives: `#file NAME`
// writes the lesson file NAME (m10/files.ts) to the working directory;
// `#loose REGEX` after a line says the simulator need only match REGEX there;
// `#audit` after `cluster audit` says the events are compared field by field.
// Each scenario runs on a fresh control plane.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { wasm: { type: 'string' }, exec: { type: 'string' }, web: { type: 'string' }, only: { type: 'string' } } });
const web = path.resolve(values.web);
const dir = path.join(web, 'tests/fixtures/kube-wasm-m10');
const { createMemFs } = await import(path.join(web, 'src/engine/kube-wasm/memfs.ts'));
const { FILES } = await import(path.join(web, 'src/blocks/deep/m10/files.ts'));
const { auditView } = await import(path.join(web, 'src/engine/kube-lite/audit-view.ts'));
const realFacts = fs.readFileSync(path.join(web, 'src/engine/kube-lite/real-facts.ts'), 'utf8');
const AUDIT_POLICY = realFacts.match(/export const AUDIT_POLICY = `([\s\S]*?)`;/)[1];
const tab = fs.readFileSync(path.join(web, 'src/engine/kube-wasm/tab-cluster.ts'), 'utf8');

/** Shell words with single and double quotes; quotes are removed, $(…) is kept for substitution. */
export function words(line) {
  const out = [];
  let cur = '', inWord = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'") { const j = line.indexOf("'", i + 1); cur += line.slice(i + 1, j); i = j; inWord = true; continue; }
    if (c === '"') { const j = line.indexOf('"', i + 1); cur += line.slice(i + 1, j); i = j; inWord = true; continue; }
    if (c === '$' && line[i + 1] === '(') { let d = 0, j = i + 1; for (; j < line.length; j++) { if (line[j] === '(') d++; if (line[j] === ')' && --d === 0) break; } cur += line.slice(i, j + 1); i = j; inWord = true; continue; }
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
  const exited = go.run(instance);
  await loaded;
  const api = globalThis.kubeWasm;
  memfs.writeFile('/etc/kubernetes/audit-policy.yaml', AUDIT_POLICY);
  const auditArgs = ['--audit-policy-file=/etc/kubernetes/audit-policy.yaml', '--audit-log-path=/var/log/kube-audit.log', '--audit-log-maxsize=0', '--audit-log-mode=blocking', '--audit-log-format=json'];
  if (!realFacts.includes("'--audit-log-format=json'") && !tab.includes("'--audit-log-format=json'")) throw new Error('audit flags changed: update this script');
  await api.start({ apiserverArgs: auditArgs });
  await api.ready();
  const ctx = (name, user, ns) => `- name: ${name}\n  context:\n    cluster: default\n    user: ${user}\n    namespace: ${ns}\n`;
  memfs.writeFile('/root/.kube/config', `apiVersion: v1\nkind: Config\nclusters:\n- name: default\n  cluster:\n    server: http://127.0.0.1:8080\nusers:\n- name: default\n  user: {}\n- name: developer\n  user:\n    as: developer\n- name: deployer\n  user:\n    as: deployer\ncontexts:\n${ctx('default', 'default', 'default')}${ctx('developer', 'developer', 'default')}${ctx('deployer', 'deployer', 'default')}current-context: default\n`);
  const auditStart = (memfs.readFile('/var/log/kube-audit.log') ?? new Uint8Array()).length;
  const noise = /^Warning: v1 Endpoints is deprecated in v1\.33\+; use discovery\.k8s\.io\/v1 EndpointSlice\n?/gm;
  const kubectl = async (args, stdin = '') => {
    const r = await api.kubectl(['--kubeconfig=/root/.kube/config', ...args], stdin);
    return { code: r.code, stdout: r.stdout, stderr: r.stderr.replace(noise, '') };
  };
  const subst = async (w) => {
    let s = w;
    for (const m of [...w.matchAll(/\$\((kubectl [^)]*)\)/g)]) s = s.replace(m[0], (await kubectl(words(m[1]).slice(1))).stdout.trim());
    return s;
  };
  const steps = [];
  for (const raw of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#file ')) { const name = line.slice(6).trim(); memfs.writeFile(`/${name}`, FILES[name]); continue; }
    if (line.startsWith('#loose ')) { steps[steps.length - 1].loose = line.slice(7); continue; }
    if (line === '#audit') { steps[steps.length - 1].audit = true; continue; }
    if (line.startsWith('#')) continue;
    if (line.startsWith('sleep ')) { await new Promise((r) => setTimeout(r, Number(line.slice(6)) * 1000)); steps.push({ line, code: 0, stdout: '', stderr: '' }); continue; }
    if (line === 'cluster audit') {
      const log = new TextDecoder().decode((memfs.readFile('/var/log/kube-audit.log') ?? new Uint8Array()).slice(auditStart));
      const shown = auditView(log);
      steps.push({ line, code: 0, stdout: shown.map((l) => l + '\n').join(''), stderr: '' });
      continue;
    }
    let ws = words(line);
    let to;
    const pipe = ws.indexOf('|');
    if (pipe >= 0) {
      // kubectl … | base64 -d > FILE
      if (ws.slice(pipe + 1, pipe + 3).join(' ') !== 'base64 -d' || ws[pipe + 3] !== '>') throw new Error(`unsupported pipe: ${line}`);
      to = ws[pipe + 4];
      ws = ws.slice(0, pipe);
    }
    if (ws[0] !== 'kubectl') throw new Error(`unsupported line: ${line}`);
    const args = [];
    for (const w of ws.slice(1)) args.push(await subst(w));
    const r = await kubectl(args);
    if (to) {
      memfs.writeFile(`/${to}`, Buffer.from(r.stdout.trim(), 'base64'));
      steps.push({ line, code: r.code, stdout: '', stderr: r.stderr });
    } else steps.push({ line, ...r });
  }
  fs.writeFileSync(path.join(dir, file.replace(/\.sh$/, '.json')), JSON.stringify({ recorded: 'kube.wasm 1.37.2 under Node.js, no worker node', scenario: file, steps }, null, 1) + '\n');
  console.log(`${file}: ${steps.length} lines`);
  void exited;
}

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sh') && (!values.only || f.startsWith(values.only))).sort()) {
  // One control plane per process: each scenario runs in a child process.
  if (process.env.RECORD_ONE) { if (file === process.env.RECORD_ONE) { await scenario(file); process.exit(0); } continue; }
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, ...process.argv.slice(2)], { env: { ...process.env, RECORD_ONE: file }, stdio: 'inherit', timeout: 600_000 });
  if (r.status !== 0) { console.error(`${file}: failed (${r.status ?? r.signal})`); process.exitCode = 1; }
}
