// The m06 suite of record-facts.mjs: the steps of module 6 of Kubernetes
// Deep Dive that run on the real clusters (web/src/blocks/deep/m06, the
// tasks marked with onReal(), and the exam tasks pending and retain), each
// from the setup of its terminal, with a wrong attempt and the solution of
// the sweep catalog (web/scripts/k8s-sweep/catalog-deep-m06.mjs).
//
// The setups are copied from the lessons with the node names of the real
// clusters (worker-N is kuberoot-00000N, applySetup in real-reset.ts); each
// fixture keeps them in `setup`, and web/tests/kube-real-m06.test.ts checks
// that they still equal the lessons' setups.
//
// There is no kubelet under Node.js. The two nodes are Node objects with a
// Ready condition, which is all the scheduler looks at; for the exam task
// pending, whose check needs a running pod, the pod's Ready status is
// written by hand, as the kubelet would write it (the fixture says so in
// `note`).
import fs from 'node:fs';
import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pv = (name, size, modes, p) => `apiVersion: v1
kind: PersistentVolume
metadata:
  name: ${name}
spec:
  capacity:
    storage: ${size}
  accessModes: [${modes.join(', ')}]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: manual
  hostPath:
    path: ${p}
`;
const claim = (name, size, mode, cls = 'manual') => `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ${name}
spec:
  storageClassName: ${cls}
  accessModes: [${mode}]
  resources:
    requests:
      storage: ${size}
`;
const podYaml = (name, claims) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
spec:
  containers:
  - name: ${name}
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
${Object.keys(claims).map((m) => `    - name: ${m.replace(/\W/g, '')}\n      mountPath: ${m}`).join('\n')}
  volumes:
${Object.entries(claims).map(([m, c]) => `  - name: ${m.replace(/\W/g, '')}\n    persistentVolumeClaim:\n      claimName: ${c}`).join('\n')}
`;

// l2-pv-pvc.ts
const PV_MANUAL = pv('pv-manual', '1Gi', ['ReadWriteOnce'], '/mnt/disks/pv-manual');
const PV_REPORTS = pv('pv-reports', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-reports');
// l5-topology.ts, with the real node names
const LOCAL_CLASS = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: local
provisioner: kubernetes.io/no-provisioner
volumeBindingMode: Immediate
`;
const LOCAL_PV = `apiVersion: v1
kind: PersistentVolume
metadata:
  name: local-w1
spec:
  capacity:
    storage: 1Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: local
  local:
    path: /mnt/disks/ssd1
  nodeAffinity:
    required:
      nodeSelectorTerms:
      - matchExpressions:
        - key: kubernetes.io/hostname
          operator: In
          values: [kuberoot-000001]
`;
const REPORT_POD = `apiVersion: v1
kind: Pod
metadata:
  name: report
spec:
  nodeSelector:
    kubernetes.io/hostname: kuberoot-000002
  containers:
  - name: report
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: reports
`;
// exam.ts
const PV_DATA = pv('pv-data', '1Gi', ['ReadWriteOnce'], '/mnt/disks/pv-data');
const PV_ARCHIVE = pv('pv-archive', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-archive');
const PV_SPARE = pv('pv-spare', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-spare');
const preBound = (yaml, volume) => yaml.replace('spec:\n', `spec:\n  volumeName: ${volume}\n`);
// l6-snapshots.ts
const BAD_SNAPSHOT = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: orders-snap
spec:
  source:
    persistentVolumeClaimName: orders
    volumeSnapshotContentName: orders-snap-content
`;
const ORDERS_SNAP = BAD_SNAPSHOT.replace('    volumeSnapshotContentName: orders-snap-content\n', '');
const NS_SHOP = 'apiVersion: v1\nkind: Namespace\nmetadata:\n  name: shop\n';

const node = (name) => `apiVersion: v1
kind: Node
metadata:
  name: ${name}
  labels:
    kubernetes.io/hostname: ${name}
    kubernetes.io/os: linux
    kubernetes.io/arch: riscv64
`;

export async function record({ api, memfs, kubectl, save, web }) {
  const admin = async (args, stdin = '') => {
    const r = await api.kubectl(args, stdin);
    if (process.env.TRACE) console.log(`# kubectl ${args.join(' ')} -> ${r.code}\n${r.stdout}${r.stderr}`);
    return r;
  };
  const until = async (args, re, s = 60) => {
    for (let i = 0; i < s * 2; i++) {
      const r = await api.kubectl(args);
      if (re.test(r.stdout)) return r.stdout;
      await sleep(500);
    }
    throw new Error(`timed out: kubectl ${args.join(' ')} !~ ${re}`);
  };
  const crds = fs.readdirSync(path.join(web, 'src/blocks/deep/m06/crd')).sort().map((f) => fs.readFileSync(path.join(web, 'src/blocks/deep/m06/crd', f), 'utf8'));

  // What TabCluster.acquire does between exercises (real-reset.ts), for
  // the objects of these steps.
  const reset = async () => {
    await admin(['delete', 'pods', '--all', '-n', 'default', '--force', '--grace-period=0', '--wait=false']);
    await admin(['delete', 'pvc', '--all', '-n', 'default', '--wait=false']);
    await admin(['delete', 'namespace', 'shop', '--wait=false', '--ignore-not-found']);
    await admin(['delete', 'pv', '--all', '--wait=false']);
    await admin(['delete', 'storageclass', '--all', '--wait=false']);
    await until(['get', 'pv,pvc,storageclass', '-A', '-o', 'name'], /^\s*$/);
    await until(['get', 'namespaces', '-o', 'name'], /^(?![\s\S]*namespace\/shop\b)/);
  };
  const apply = async (setup) => {
    const r = await admin(['apply', '-f', '-'], setup.manifests.map((m) => m.trim()).join('\n---\n') + '\n');
    if (r.code) throw new Error(r.stderr);
    for (const line of setup.kubectl ?? []) await admin(line.replace(/^kubectl\s+/, '').match(/'[^']*'|"[^"]*"|\S+/g).map((a) => a.replace(/^['"]|['"]$/g, '')));
    for (const [p, text] of Object.entries(setup.files ?? {})) memfs.writeFile(p, text);
  };
  // Ready nodes for the scheduler: the condition with a fresh heartbeat,
  // capacity for pods, and no not-ready taint (the node lifecycle
  // controller removes it once it sees Ready).
  const heartbeat = async () => {
    const now = new Date().toISOString();
    for (const n of ['kuberoot-000001', 'kuberoot-000002']) {
      const status = { capacity: { cpu: '2', memory: '4Gi', pods: '110' }, allocatable: { cpu: '2', memory: '4Gi', pods: '110' }, conditions: [{ type: 'Ready', status: 'True', reason: 'KubeletReady', message: 'kubelet is posting ready status', lastHeartbeatTime: now, lastTransitionTime: now }] };
      await admin(['patch', 'node', n, '--subresource=status', '--type=merge', '-p', JSON.stringify({ status })]);
    }
  };
  const nodes = async () => {
    await admin(['apply', '-f', '-'], [node('kuberoot-000001'), node('kuberoot-000002')].join('---\n'));
    await heartbeat();
    try {
      await until(['get', 'nodes', '-o', 'jsonpath={.items[*].spec.taints}'], /^\s*$/, 20);
    } catch {
      await admin(['taint', 'nodes', '--all', 'node.kubernetes.io/not-ready:NoSchedule-']);
    }
  };
  const fixture = async (name, setup, note) => save(name, note, setup);

  await nodes();

  // deep.pv-pvc/try-bind: the smallest disk that fits.
  await reset();
  let setup = { manifests: [PV_MANUAL, PV_REPORTS], files: { '/data.yaml': claim('data', '500Mi', 'ReadWriteOnce') } };
  await apply(setup);
  await kubectl('get pv');
  await fixture('m06-bind-wrong', setup);
  await kubectl('apply -f data.yaml');
  await until(['get', 'pvc', 'data', '-o', 'jsonpath={.status.phase}'], /^Bound$/);
  await kubectl('get pvc data');
  await kubectl('get pv');
  await fixture('m06-bind-right', setup);

  // deep.pv-pvc/try-access: no disk offers ReadWriteMany; a claim's spec is immutable.
  await reset();
  setup = { manifests: [PV_REPORTS, claim('reports', '1Gi', 'ReadWriteMany')], files: { '/reports.yaml': claim('reports', '1Gi', 'ReadWriteMany') } };
  await apply(setup);
  await sleep(3000);
  await kubectl('describe pvc reports');
  await kubectl(`patch pvc reports -p '{"spec":{"accessModes":["ReadWriteOnce"]}}'`);
  await fixture('m06-access-wrong', setup);
  await kubectl('delete pvc reports --timeout=3m');
  memfs.writeFile('/reports.yaml', claim('reports', '1Gi', 'ReadWriteOnce'));
  await kubectl('apply -f reports.yaml');
  await until(['get', 'pvc', 'reports', '-o', 'jsonpath={.status.phase}'], /^Bound$/);
  await kubectl('get pvc reports');
  await fixture('m06-access-right', setup);

  // deep.pv-pvc/try-release: Released with the old claimRef, then Available again.
  await reset();
  setup = { manifests: [PV_MANUAL, claim('data', '500Mi', 'ReadWriteOnce')] };
  await apply(setup);
  await until(['get', 'pvc', 'data', '-o', 'jsonpath={.status.phase}'], /^Bound$/);
  await kubectl('get pv pv-manual');
  await fixture('m06-release-wrong', setup);
  await kubectl('delete pvc data --timeout=3m');
  await until(['get', 'pv', 'pv-manual', '-o', 'jsonpath={.status.phase}'], /^Released$/);
  await kubectl('get pv pv-manual');
  await kubectl('get pv pv-manual -o jsonpath={.spec.claimRef}');
  await fixture('m06-release-right', setup);
  await kubectl(`patch pv pv-manual --type json -p '[{"op":"remove","path":"/spec/claimRef"}]'`);
  await until(['get', 'pv', 'pv-manual', '-o', 'jsonpath={.status.phase}'], /^Available$/);
  await kubectl('get pv pv-manual');
  await fixture('m06-reuse-right', setup);

  // deep.volume-topology/try-topology, task why: a bound local disk on one node, the pod pinned to the other.
  await reset();
  await heartbeat();
  setup = { manifests: [LOCAL_CLASS, LOCAL_PV, claim('reports', '1Gi', 'ReadWriteOnce', 'local'), REPORT_POD] };
  await apply(setup);
  await until(['get', 'events', '--field-selector', 'involvedObject.name=report', '-o', 'jsonpath={.items[*].message}'], /PersistentVolume's node affinity/);
  await kubectl('get pods');
  await fixture('m06-why-wrong', setup);
  await kubectl('describe pod report');
  await kubectl('get pv local-w1 -o yaml');
  await fixture('m06-why-right', setup);

  // deep.exam.m06/pending: ReadWriteMany against a ReadWriteOnce disk.
  await reset();
  await heartbeat();
  setup = { manifests: [PV_DATA, claim('reports', '1Gi', 'ReadWriteMany'), podYaml('reports', { '/data': 'reports' })] };
  await apply(setup);
  await sleep(3000);
  await kubectl('describe pvc reports');
  await kubectl('describe pod reports');
  await fixture('m06-exam-pending-wrong', setup);
  await kubectl('delete pod reports --timeout=3m');
  await kubectl('delete pvc reports --timeout=3m');
  memfs.writeFile('/claim.yaml', claim('reports', '1Gi', 'ReadWriteOnce'));
  memfs.writeFile('/pod.yaml', podYaml('reports', { '/data': 'reports' }));
  await kubectl('apply -f claim.yaml');
  await kubectl('apply -f pod.yaml');
  await until(['get', 'pod', 'reports', '-o', 'jsonpath={.spec.nodeName}'], /kuberoot-/);
  const now = new Date().toISOString();
  await admin(['patch', 'pod', 'reports', '--subresource=status', '--type=merge', '-p', JSON.stringify({ status: { phase: 'Running', conditions: [{ type: 'PodScheduled', status: 'True' }, { type: 'Initialized', status: 'True' }, { type: 'ContainersReady', status: 'True', lastTransitionTime: now }, { type: 'Ready', status: 'True', lastTransitionTime: now }] } })]);
  await kubectl('get pvc reports');
  await kubectl('get pod reports -o wide');
  await fixture('m06-exam-pending-right', setup, 'The pod\'s Ready status was written by the recording script in place of a kubelet; scheduling and binding are the cluster\'s own.');

  // deep.exam.m06/retain: a Released disk taken back with volumeName once its claimRef is gone.
  await reset();
  setup = { manifests: [PV_ARCHIVE, PV_SPARE, preBound(claim('old-archive', '2Gi', 'ReadWriteOnce'), 'pv-archive')], kubectl: ['kubectl wait pvc/old-archive --for=jsonpath={.status.phase}=Bound --timeout=60s', 'kubectl delete pvc old-archive --wait'] };
  await apply(setup);
  await until(['get', 'pv', 'pv-archive', '-o', 'jsonpath={.status.phase}'], /^Released$/);
  memfs.writeFile('/archive.yaml', preBound(claim('archive', '2Gi', 'ReadWriteOnce'), 'pv-archive'));
  await kubectl('get pv');
  await kubectl('apply -f archive.yaml');
  await sleep(3000);
  await kubectl('get pvc archive');
  await fixture('m06-exam-retain-wrong', setup);
  await kubectl(`patch pv pv-archive --type json -p '[{"op":"remove","path":"/spec/claimRef"}]'`);
  await until(['get', 'pvc', 'archive', '-o', 'jsonpath={.status.phase}'], /^Bound$/);
  await kubectl('get pvc archive');
  await kubectl('get pv');
  await fixture('m06-exam-retain-right', setup);

  // deep.volume-snapshots/try-crd: the CRDs of external-snapshotter v8.7.0 and their CEL rules, no controller.
  await reset();
  setup = { manifests: [NS_SHOP, ...crds], files: { '/snapshot.yaml': BAD_SNAPSHOT } };
  await apply(setup);
  await until(['get', 'crd', 'volumesnapshots.snapshot.storage.k8s.io', '-o', 'jsonpath={.status.conditions[?(@.type=="Established")].status}'], /^True$/);
  await until(['api-resources', '--api-group=snapshot.storage.k8s.io', '-o', 'name'], /volumesnapshots/);
  await kubectl('get crd');
  await fixture('m06-crd-explain-wrong', setup);
  await kubectl('explain volumesnapshot.spec');
  await kubectl('explain volumesnapshot.spec.source');
  await fixture('m06-crd-explain-right', setup);
  await kubectl('-n shop apply -f snapshot.yaml');
  await fixture('m06-crd-reject-right', setup);
  memfs.writeFile('/snapshot.yaml', ORDERS_SNAP);
  await kubectl('-n shop apply -f snapshot.yaml');
  await kubectl('-n shop get volumesnapshot orders-snap -o yaml');
  await kubectl('-n shop get volumesnapshot');
  await kubectl(`-n shop patch volumesnapshot orders-snap --type merge -p '{"spec":{"source":{"persistentVolumeClaimName":"other"}}}'`);
  await fixture('m06-crd-fix-right', setup);
}
