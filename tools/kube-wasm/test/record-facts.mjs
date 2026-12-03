// Records fixtures for web/tests/kube-real-facts.test.ts and
// web/tests/kube-real-m06.test.ts: starts kube.wasm under Node.js (no worker
// node) with the audit settings of the lesson pages, runs wrong attempts and
// solutions of lesson tasks through the learner's kubeconfig and saves what
// the facts bridge reads: `kubectl get <REAL_RESOURCES>,crds -A -o json`
// with the custom resources of those CRDs (TabCluster.listAll) and the
// audit log, with the learner's commands and their output.
//
//   node record-facts.mjs --wasm kube.wasm --exec wasm_exec.js --web <web dir> --out <dir> [--suite k8s-1|m06|all]
//
// Suites: k8s-1 (ConfigMaps, Secrets, RBAC of the k8s-1 lessons) and m06
// (module 6 of Kubernetes Deep Dive: static disks, the node conflict of a
// local disk, the exam's Pending and Released disks, the snapshot CRDs). In
// CI: .github/workflows/kube-wasm.yml.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { wasm: { type: 'string' }, exec: { type: 'string' }, web: { type: 'string' }, out: { type: 'string' }, suite: { type: 'string', default: 'k8s-1' } } });
const src = fs.readFileSync(path.join(values.web, 'src/engine/kube-lite/real-facts.ts'), 'utf8');
const AUDIT_POLICY = src.match(/export const AUDIT_POLICY = `([\s\S]*?)`;/)[1];
const REAL_RESOURCES = [...src.match(/export const REAL_RESOURCES = \[([\s\S]*?)\]\.join/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).join(',');
const tab = fs.readFileSync(path.join(values.web, 'src/engine/kube-wasm/tab-cluster.ts'), 'utf8');
const { createMemFs } = await import(path.resolve(values.web, 'src/engine/kube-wasm/memfs.ts'));
const memfs = createMemFs((fd, text) => { if (fd === 2 && /^E\d/.test(text)) process.stderr.write(text + '\n'); });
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
memfs.writeFile('/etc/kubernetes/audit-policy.yaml', AUDIT_POLICY);
const auditArgs = ['--audit-policy-file=/etc/kubernetes/audit-policy.yaml', '--audit-log-path=/var/log/kube-audit.log', '--audit-log-maxsize=0', '--audit-log-mode=blocking', '--audit-log-format=json'];
if (!tab.includes("'--audit-log-format=json'") && !src.includes("'--audit-log-format=json'")) throw new Error('audit flags changed: update this script');
await api.start({ apiserverArgs: auditArgs });
await api.ready();
// The kubeconfig of tab-cluster.ts (kubeconfigFor()).
const ctx = (name, user, ns) => `- name: ${name}\n  context:\n    cluster: default\n    user: ${user}\n    namespace: ${ns}\n`;
memfs.writeFile('/root/.kube/config', `apiVersion: v1\nkind: Config\nclusters:\n- name: default\n  cluster:\n    server: http://127.0.0.1:8080\nusers:\n- name: default\n  user: {}\n- name: developer\n  user:\n    as: developer\n- name: deployer\n  user:\n    as: deployer\ncontexts:\n${ctx('default', 'default', 'default')}${ctx('developer', 'developer', 'default')}${ctx('deployer', 'deployer', 'default')}current-context: default\n`);
const split = (line) => line.match(/'[^']*'|"[^"]*"|\S+/g).map((a) => a.replace(/^['"]|['"]$/g, ''));
const transcript = [];
const kubectl = async (line, stdin = '') => {
  const r = await api.kubectl(['--kubeconfig=/root/.kube/config', ...split(line)], stdin);
  transcript.push({ line, ...r });
  if (process.env.TRACE) console.log(`$ kubectl ${line} -> ${r.code}\n${r.stdout}${r.stderr}`);
  return r;
};
// TabCluster.listAll: the kinds the checks read, and the custom resources of every CRD.
const listAll = async () => {
  const r = await api.kubectl(['get', `${REAL_RESOURCES},customresourcedefinitions.apiextensions.k8s.io`, '-A', '-o', 'json']);
  if (r.code) throw new Error(r.stderr);
  const list = JSON.parse(r.stdout);
  const plurals = list.items.filter((o) => o.kind === 'CustomResourceDefinition' && o.status?.acceptedNames?.plural).map((o) => `${o.status.acceptedNames.plural}.${o.spec.group}`);
  if (plurals.length) {
    const c = await api.kubectl(['get', plurals.join(','), '-A', '-o', 'json']);
    if (!c.code) list.items.push(...JSON.parse(c.stdout).items);
  }
  return list;
};
const save = async (name, note, setup) => {
  const list = await listAll();
  fs.mkdirSync(values.out, { recursive: true });
  const audit = new TextDecoder().decode(memfs.readFile('/var/log/kube-audit.log') ?? new Uint8Array());
  // Kept small for the repository: the built-in system:* cluster roles and
  // bindings (they grant nothing the checks ask about), the CRDs themselves
  // (their custom resources stay) and server bookkeeping are left out;
  // everything else is as the server returned it.
  list.items = list.items.filter((o) => !(/^ClusterRole(Binding)?$/.test(o.kind) && /^(system:|admin$|edit$|view$|cluster-admin$)/.test(o.metadata.name)) && o.kind !== 'CustomResourceDefinition');
  for (const o of list.items) delete o.metadata.managedFields;
  const events = audit.split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.impersonatedUser || e.user?.username !== 'admin');
  fs.writeFileSync(path.join(values.out, `${name}.json`), JSON.stringify({ ...(note ? { note } : {}), ...(setup ? { setup } : {}), list, audit: events, transcript: transcript.splice(0) }, null, 1));
  console.log(`${name}: ${list.items.length} objects, ${audit.split('\n').length} audit lines`);
};
const ns = (n) => `apiVersion: v1\nkind: Namespace\nmetadata:\n  name: ${n}\n`;
const deploy = (n, namespace, replicas) => `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${n}\n  namespace: ${namespace}\nspec:\n  replicas: ${replicas}\n  selector:\n    matchLabels:\n      app: ${n}\n  template:\n    metadata:\n      labels:\n        app: ${n}\n    spec:\n      containers:\n      - name: ${n}\n        image: trainer/web:1.0\n`;

async function suiteK8s1() {
  // k8s-1.config, lab: the wrong ConfigMap (--from-file), then the right one and the Secret.
  memfs.writeFile('/app.env', 'GREETING=Привет\nLOG_LEVEL=info\n');
  await kubectl('create configmap web-config --from-file=app.env');
  await save('config-wrong');
  await kubectl('delete configmap web-config');
  await kubectl('create configmap web-config --from-env-file=app.env');
  await kubectl('create secret generic db --from-literal=password=s3cr3t');
  await kubectl('get secret db -o yaml');
  await save('config-right');
  // k8s-1.access, lab-who and lab-grant (ACCESS_LAB).
  await api.kubectl(['apply', '-f', '-'], [ns('prod'), ns('dev'), deploy('web', 'prod', 2), deploy('web', 'dev', 1)].join('---\n'));
  await new Promise((r) => setTimeout(r, 3000));
  await kubectl('auth can-i --list');
  await kubectl('auth can-i --list --as=developer -n prod');
  await kubectl('--context developer -n prod get pods');
  await kubectl('create clusterrole pod-reader --verb=get,list,watch --resource=pods,pods/log');
  await kubectl('create clusterrolebinding developer-pod-reader --clusterrole=pod-reader --user=developer');
  await save('access-cluster-wide');
  await kubectl('delete clusterrolebinding developer-pod-reader');
  await kubectl('delete clusterrole pod-reader');
  await kubectl('create role pod-reader -n prod --verb=get,list,watch --resource=pods,pods/log');
  await kubectl('create rolebinding developer-pod-reader -n prod --role=pod-reader --user=developer');
  await kubectl('--context developer -n prod get pods');
  const pod = (await kubectl('get pods -n prod -o jsonpath={.items[0].metadata.name}')).stdout;
  await kubectl(`--context developer -n prod delete pod ${pod}`);
  // What the lesson terminal runs for `kubectl auth can-i delete pods --as=developer -n prod`
  // (kubectl itself answers "no" with os.Exit, which ends kube.wasm; see canI in real-engine.ts).
  await kubectl('--as=developer create --validate=false -f - -o jsonpath={.status.allowed}', JSON.stringify({ apiVersion: 'authorization.k8s.io/v1', kind: 'SelfSubjectAccessReview', spec: { resourceAttributes: { verb: 'delete', resource: 'pods', group: '', namespace: 'prod' } } }));
  await save('access-right');
  for (const t of JSON.parse(fs.readFileSync(path.join(values.out, 'access-right.json'))).transcript) console.log(`$ kubectl ${t.line}\n${t.stdout}${t.stderr}`);
}

const m06 = await import('./record-m06.mjs');
if (values.suite === 'k8s-1' || values.suite === 'all') await suiteK8s1();
if (values.suite === 'm06' || values.suite === 'all') await m06.record({ api, memfs, kubectl, save, web: values.web });
process.exit(0);
