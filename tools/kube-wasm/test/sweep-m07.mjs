// Runs the sweep catalog of module 7 (web/scripts/k8s-sweep/catalog-deep-m07.mjs)
// against the real kube-apiserver 1.37 of kube.wasm under Node.js, without a
// browser and without a worker node: for each terminal a fresh control plane
// gets the terminal's setup as the tab applies it (real-reset.ts applySetup),
// each step's wrong attempt must not pass and its solution must, judged by the
// task's own check on the facts the tab's bridge reads (real-facts.ts).
// Checks that need running pods (Ready) cannot pass without a node: they are
// reported as `needs-node` with the API part of the step still run.
//
//   node sweep-m07.mjs --wasm kube.wasm --exec wasm_exec.js --bundle m07-bundle.mjs \
//        --catalog catalog-deep-m07.mjs [--only PREFIX] > sweep.jsonl
//
// The bundle is web/src/blocks/deep/m07 with the check and facts code, built
// with esbuild (see the module's real/README in the course folder).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { wasm: { type: 'string' }, exec: { type: 'string' }, bundle: { type: 'string' }, catalog: { type: 'string' }, only: { type: 'string' } } });
const B = await import(path.resolve(values.bundle));
const { DEEP_M07_CATALOG } = await import(path.resolve(values.catalog));

/** Shell words with single and double quotes; quotes are removed, $(…) is kept for substitution. */
function words(line) {
  const out = [];
  let cur = '', inWord = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'") { const j = line.indexOf("'", i + 1); cur += line.slice(i + 1, j); i = j; inWord = true; continue; }
    if (c === '"') {
      let j = i + 1, s = '';
      for (; j < line.length && line[j] !== '"'; j++) { if (line[j] === '\\' && line[j + 1] === '"') { s += '"'; j++; } else s += line[j]; }
      cur += s; i = j; inWord = true; continue;
    }
    if (c === '$' && line[i + 1] === '(') { let d = 0, j = i + 1; for (; j < line.length; j++) { if (line[j] === '(') d++; if (line[j] === ')' && --d === 0) break; } cur += line.slice(i, j + 1); i = j; inWord = true; continue; }
    if (/\s/.test(c)) { if (inWord) out.push(cur); cur = ''; inWord = false; continue; }
    cur += c; inWord = true;
  }
  if (inWord) out.push(cur);
  return out;
}

async function terminal(t) {
  const memfs = B.createMemFs(() => {});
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
  memfs.writeFile(B.AUDIT_POLICY_PATH, B.AUDIT_POLICY);
  await api.start({ apiserverArgs: B.AUDIT_ARGS });
  await api.ready();
  const text = (p) => new TextDecoder().decode(memfs.readFile(p) ?? new Uint8Array());
  const noise = /^Warning: v1 Endpoints is deprecated in v1\.33\+; use discovery\.k8s\.io\/v1 EndpointSlice\n?/gm;
  const run = async (args, stdin = '', kubeconfig = '/root/.kube/config') => {
    const r = await api.kubectl([`--kubeconfig=${kubeconfig}`, ...args], stdin);
    return { code: r.code, stdout: r.stdout, stderr: r.stderr.replace(noise, '') };
  };
  // The trainer's own kubeconfig (admin on :8080) and the learner's, as tab-cluster.ts writes them.
  memfs.writeFile('/etc/admin.conf', B.kubeconfigFor());
  const k8s = t.setup.ext?.k8s ?? {};
  memfs.writeFile('/root/.kube/config', B.kubeconfigFor(k8s.namespace, k8s.contexts));
  const admin = (line, stdin) => run(words(line), stdin, '/etc/admin.conf');
  const learnerCfg = (line, stdin) => run(words(line), stdin);
  for (const f of t.setup.files ?? []) memfs.writeFile(`/${f.path.replace(/^~\//, '')}`, f.content);
  const auditStart = text(B.AUDIT_LOG).length;
  await B.applySetup(admin, k8s, learnerCfg);

  const term = [];
  const subst = async (w) => {
    let s = w;
    for (const m of [...w.matchAll(/\$\((kubectl [^)]*)\)/g)]) s = s.replace(m[0], (await run(words(m[1]).slice(1))).stdout.trim());
    return s;
  };
  const file = (n) => `/${n.replace(/^\.\//, '')}`;
  async function sh(line) {
    let out = '';
    const heredoc = /^cat > (\S+) <<'EOF'\n([\s\S]*)EOF$/.exec(line);
    if (heredoc) memfs.writeFile(file(heredoc[1]), heredoc[2]);
    else if (/^sleep \d+$/.test(line)) await new Promise((r) => setTimeout(r, Number(line.slice(6)) * 1000));
    else if (line.startsWith('sed -i ')) {
      const ws = words(line); const expr = ws[2]; const f = file(ws[3]);
      const lines = text(f).split('\n');
      const m = /^(\d*)s(.)(.*?)\2(.*?)\2$/.exec(expr);
      const at = m[1] ? Number(m[1]) - 1 : -1;
      const re = new RegExp(m[3]);
      const next = lines.map((l, i) => ((at < 0 || i === at) ? l.replace(re, m[4]) : l));
      memfs.writeFile(f, next.join('\n'));
    } else if (line.startsWith('cluster audit')) {
      const shown = B.auditView(text(B.AUDIT_LOG).slice(auditStart)).join('\n') + '\n';
      const g = /\| grep (\S+)$/.exec(line);
      out = g ? shown.split('\n').filter((l) => l.includes(g[1])).join('\n') + '\n' : shown;
    } else {
      let ws = words(line);
      let to, grep;
      const pipe = ws.indexOf('|');
      if (pipe >= 0) {
        if (ws.slice(pipe + 1, pipe + 3).join(' ') === 'base64 -d' && ws[pipe + 3] === '>') to = ws[pipe + 4];
        else if (ws[pipe + 1] === 'grep') grep = ws[pipe + 2];
        else throw new Error(`unsupported pipe: ${line}`);
        ws = ws.slice(0, pipe);
      }
      if (ws[0] !== 'kubectl') throw new Error(`unsupported line: ${line}`);
      const args = [];
      for (const w of ws.slice(1)) args.push(await subst(w));
      const r = await run(args);
      if (to) memfs.writeFile(file(to), Buffer.from(r.stdout.trim(), 'base64'));
      else out = r.stdout + r.stderr;
      if (grep) out = out.split('\n').filter((l) => l.includes(grep)).join('\n') + '\n';
    }
    term.push({ cmd: line, out });
    return out;
  }
  const facts = async () => {
    const list = JSON.parse((await run(['get', B.REAL_RESOURCES, '-A', '-o', 'json'], '', '/etc/admin.conf')).stdout || '{"items":[]}');
    const decisions = B.auditDecisions(text(B.AUDIT_LOG).slice(auditStart));
    return { k8s: B.realK8sFacts(list, decisions, 'default'), term: { main: [...term] } };
  };
  const start = await facts();
  const pass = async (task) => B.evaluateCheck(task.check, await facts(), start).pass;
  const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const results = [];
  for (const step of DEEP_M07_CATALOG[t.key] ?? []) {
    const task = t.tasks.find((x) => x.id === step.task);
    const t0 = Date.now();
    for (const line of step.wrong) await sh(line);
    if (task.check.stdout) await sh(step.wrong[step.wrong.length - 1]);
    const wrongPassed = await pass(task);
    for (const line of step.do) await sh(line);
    let ok = false;
    // Token checks are cached by the server for about 10 s: retry for up to 30 s.
    for (let i = 0; i < 6 && !ok; i++) {
      if (i) await pause(5);
      if (step.look) await sh(step.look);
      ok = await pass(task);
    }
    const needsNode = !ok && /ready|Ready|readyPods|ready=true/.test(String(task.check.when));
    results.push({ key: t.key, task: task.id, wrong: wrongPassed ? 'PASSED (bad)' : 'refused', result: ok ? 'PASS' : needsNode ? 'needs-node' : 'FAIL', ms: Date.now() - t0, ...(ok || needsNode ? {} : { tail: term.slice(-3) }) });
  }
  return results;
}

const list = B.terminals.filter((t) => !values.only || t.key.startsWith(values.only));
for (const t of list) {
  if (process.env.SWEEP_ONE) { if (t.key !== process.env.SWEEP_ONE) continue; for (const r of await terminal(t)) console.log(JSON.stringify(r)); process.exit(0); }
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, ...process.argv.slice(2)], { env: { ...process.env, SWEEP_ONE: t.key }, stdio: 'inherit', timeout: 600_000 });
  if (r.status !== 0) console.log(JSON.stringify({ key: t.key, result: 'CRASH', status: r.status ?? r.signal }));
}
