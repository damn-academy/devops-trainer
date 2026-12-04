// Sweep steps of module 6 of Kubernetes Deep Dive (web/src/blocks/deep/m06):
// the theory lessons deep.<slug>, the labs deep.m06.lab-* and the module
// exam deep.exam.m06. The fields are those of catalog.mjs. The steps with
// static disks, the node conflict of a local disk and the snapshot CRDs run
// on the real clusters too (kube-controller-manager there has the persistent
// volume controllers, tools/kube-wasm patch 0003); the rest needs the CSI
// driver, the snapshot controller or Velero and is simulator-only. All are
// proved on the simulator by web/tests/k8s-sweep-catalog.test.ts.

const file = (path, text) => `cat > ${path} <<'EOF'\n${text.endsWith('\n') ? text : `${text}\n`}EOF`;
const json = (o) => `'${JSON.stringify(o)}'`;
const removeClaimRef = (pv) => `kubectl patch pv ${pv} --type json -p '[{"op":"remove","path":"/spec/claimRef"}]'`;
const grow = (claim, size) => `kubectl patch pvc ${claim} -p ${json({ spec: { resources: { requests: { storage: size } } } })}`;

const claim = (name, size, mode, cls) => `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ${name}
spec:
${cls ? `  storageClassName: ${cls}\n` : ''}  accessModes: [${mode}]
  resources:
    requests:
      storage: ${size}
`;
const pod = (name, claimName) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
spec:
  containers:
  - name: ${name}
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: ${claimName}
`;
const FAST = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast
provisioner: hostpath.csi.k8s.io
reclaimPolicy: Delete
volumeBindingMode: Immediate
`;
const PV5 = `apiVersion: v1
kind: PersistentVolume
metadata:
  name: pv-reports-5g
spec:
  capacity:
    storage: 5Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: manual
  hostPath:
    path: /mnt/disks/pv-reports-5g
`;
const fromSnap = (name, size, snap) => `${claim(name, size, 'ReadWriteOnce')}  dataSource:
    apiGroup: snapshot.storage.k8s.io
    kind: VolumeSnapshot
    name: ${snap}
`;
const CLONE = `${claim('reports-copy', '1Gi', 'ReadWriteOnce')}  dataSource:
    kind: PersistentVolumeClaim
    name: reports
`;
/** The name of the member snapshot of a group snapshot taken of `claim`. */
const member = (claim) => `$(kubectl get volumesnapshot -o jsonpath='{.items[?(@.spec.source.persistentVolumeClaimName=="${claim}")].metadata.name}')`;
const reserve = (pv, claimName) => `kubectl patch pv ${pv} --type json -p '[{"op":"replace","path":"/spec/claimRef","value":{"name":"${claimName}","namespace":"default"}}]'`;
const DEPLOY_READY = (ns) => `kubectl -n ${ns} rollout status deploy/db --timeout=180s`;

const ORDERS_SNAP = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: orders-snap
spec:
  source:
    persistentVolumeClaimName: orders
`;

const SNAP = ['addon:csi-hostpath', 'addon:snapshot-controller'];
const VELERO = [...SNAP, 'addon:velero'];

const STEPS = {
  'deep.pod-volumes/try-emptydir': [
    { task: 'write', wrong: ['kubectl exec cache -- ls /cache'], do: ['kubectl exec cache -- sh -c "echo visits: 1 > /cache/visits"', 'kubectl exec cache -- cat /cache/visits'] },
    { task: 'gone', wrong: ['kubectl exec cache -- cat /cache/visits'], do: ['kubectl delete pod cache', 'kubectl apply -f cache.yaml', 'kubectl wait --for=condition=ready pod/cache --timeout=120s', 'kubectl exec cache -- cat /cache/visits'] },
  ],
  'deep.pod-volumes/try-hostpath': [
    { task: 'other-node', needs: ['multinode'], wrong: ['kubectl get pods -o wide'], do: ['kubectl apply -f reader.yaml', 'kubectl wait --for=condition=ready pod/reader --timeout=120s', 'kubectl exec reader -- cat /data/orders.txt'] },
    { task: 'same-node', needs: ['multinode'], wrong: ['kubectl exec reader -- cat /data/orders.txt'], do: ['kubectl delete pod reader', "sed -i 's/worker-2/worker-1/' reader.yaml", 'kubectl apply -f reader.yaml', 'kubectl wait --for=condition=ready pod/reader --timeout=120s', 'kubectl exec reader -- cat /data/orders.txt'] },
  ],
  'deep.pv-pvc/try-bind': [
    { task: 'bind', wrong: ['kubectl get pv'], do: ['kubectl apply -f data.yaml'], await: { args: ['get', 'pvc', 'data', '-o', 'jsonpath={.status.phase}'], match: '^Bound$' } },
  ],
  'deep.pv-pvc/try-access': [
    { task: 'access', wrong: ['kubectl describe pvc reports'], do: ['kubectl delete pvc reports', "sed -i 's/ReadWriteMany/ReadWriteOnce/' reports.yaml", 'kubectl apply -f reports.yaml'], await: { args: ['get', 'pvc', 'reports', '-o', 'jsonpath={.status.phase}'], match: '^Bound$' } },
  ],
  'deep.pv-pvc/try-release': [
    { task: 'release', wrong: ['kubectl get pv pv-manual'], do: ['kubectl delete pvc data'], await: { args: ['get', 'pv', 'pv-manual', '-o', 'jsonpath={.status.phase}'], match: '^Released$' } },
    { task: 'reuse', wrong: ['kubectl get pv pv-manual -o jsonpath={.spec.claimRef}'], do: [removeClaimRef('pv-manual')], await: { args: ['get', 'pv', 'pv-manual', '-o', 'jsonpath={.status.phase}'], match: '^Available$' } },
  ],
  'deep.storage-class/try-dynamic': [
    { task: 'dynamic', needs: ['addon:csi-hostpath'], wrong: ['kubectl get storageclass'], do: ['kubectl apply -f data.yaml'], await: { args: ['get', 'pvc', 'data', '-o', 'jsonpath={.status.phase}'], match: '^Bound$' } },
  ],
  'deep.storage-class/try-grow': [
    { task: 'grow', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pvc data'], do: [grow('data', '2Gi')], await: { args: ['get', 'pvc', 'data', '-o', 'jsonpath={.status.capacity.storage}'], match: '^2Gi$', s: 120 } },
  ],
  'deep.storage-class/try-sts': [
    { task: 'per-pod', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pvc'], do: ['kubectl apply -f db.yaml', 'kubectl rollout status statefulset/db --timeout=180s', 'kubectl exec db-1 -- sh -c "echo replica-1 > /data/whoami"', 'kubectl exec db-1 -- cat /data/whoami'] },
    { task: 'scale-back', wrong: ['kubectl exec db-1 -- cat /data/whoami'], do: ['kubectl scale statefulset db --replicas=1', 'kubectl rollout status statefulset/db --timeout=180s', 'kubectl get pvc', 'kubectl scale statefulset db --replicas=2', 'kubectl rollout status statefulset/db --timeout=180s', 'kubectl get pvc', 'kubectl exec db-1 -- cat /data/whoami'] },
  ],
  'deep.csi-inside/try-objects': [
    { task: 'driver', needs: ['addon:csi-hostpath'], wrong: ['kubectl get storageclass csi-hostpath-sc'], do: ['kubectl get csidriver hostpath.csi.k8s.io -o yaml'] },
    { task: 'attachment', wrong: ['kubectl get volumeattachment'], do: ['kubectl apply -f web.yaml', 'kubectl wait --for=condition=ready pod/web --timeout=120s', 'kubectl get volumeattachment'] },
  ],
  'deep.volume-topology/try-topology': [
    { task: 'why', needs: ['addon:csi-hostpath', 'multinode'], wrong: ['kubectl get pods'], do: ['kubectl describe pod report', 'kubectl get pv local-w1 -o yaml'] },
    { task: 'wffc', wrong: ['kubectl apply -f wffc-class.yaml'], do: ['kubectl delete pod report', 'kubectl delete pvc reports', 'kubectl apply -f reports.yaml', 'kubectl apply -f report.yaml', 'kubectl wait --for=condition=ready pod/report --timeout=180s'] },
  ],
  'deep.volume-snapshots/try-crd': [
    { task: 'explain', wrong: ['kubectl get crd'], do: ['kubectl explain volumesnapshot.spec'] },
    { task: 'reject', wrong: ['cat snapshot.yaml'], do: ['kubectl apply -f snapshot.yaml'] },
    { task: 'fix', wrong: ['kubectl apply -f snapshot.yaml'], do: [file('snapshot.yaml', ORDERS_SNAP), 'kubectl apply -f snapshot.yaml', 'kubectl get volumesnapshot orders-snap -o yaml'] },
  ],
  'deep.volume-snapshots/try-snapshot': [
    { task: 'snap', needs: SNAP, wrong: ['kubectl get volumesnapshotclass'], do: ['kubectl apply -f snapshot.yaml', 'kubectl wait volumesnapshot/data-snap --for=jsonpath={.status.readyToUse}=true --timeout=120s'] },
    { task: 'restore', wrong: ['kubectl exec writer -- sh -c "echo order-2 >> /data/orders.txt"', 'kubectl exec writer -- cat /data/orders.txt', 'kubectl apply -f restored.yaml', 'kubectl apply -f reader.yaml', 'kubectl wait --for=condition=ready pod/reader --timeout=180s'], do: ['kubectl exec reader -- cat /data/orders.txt'] },
  ],
  'deep.volume-snapshots/try-group': [
    { task: 'group', needs: SNAP, wrong: ['kubectl get volumesnapshot'], do: ['kubectl apply -f group.yaml', 'kubectl wait volumegroupsnapshot/pg-group --for=jsonpath={.status.readyToUse}=true --timeout=120s', 'kubectl get volumesnapshot'] },
  ],
  'deep.velero-backup/try-velero': [
    { task: 'plain', needs: VELERO, wrong: ['velero backup get'], do: ['velero backup create shop-plain --include-namespaces shop --snapshot-volumes=false --wait', 'velero backup describe shop-plain --details'] },
    { task: 'fs', wrong: ['velero backup describe shop-plain'], do: ['velero backup create shop-full --include-namespaces shop --default-volumes-to-fs-backup --wait', 'velero backup describe shop-full --details'] },
    { task: 'disaster', wrong: ['kubectl -n shop get pods'], do: ['kubectl delete namespace shop --wait', 'kubectl get pv'] },
    { task: 'restore', wrong: ['velero backup get'], do: ['velero restore create --from-backup shop-full --wait', DEPLOY_READY('shop'), 'kubectl -n shop exec deploy/db -- cat /data/orders.txt'] },
  ],
};

const HOMEWORK = {
  'deep.m06.lab-pending/lab': [
    { task: 'api', needs: ['addon:csi-hostpath', 'multinode'], wrong: ['kubectl describe pvc api-data'], do: [file('fast.yaml', FAST), 'kubectl apply -f fast.yaml', 'kubectl wait --for=condition=ready pod/api --timeout=180s'] },
    { task: 'reports', wrong: ['kubectl describe pvc reports'], do: [file('pv5.yaml', PV5), 'kubectl apply -f pv5.yaml', 'kubectl wait --for=condition=ready pod/reports --timeout=180s'] },
    { task: 'db', wrong: ['kubectl describe pod db'], do: ['kubectl delete pod db', "sed -i 's/worker-2/worker-1/' db.yaml", 'kubectl apply -f db.yaml', 'kubectl wait --for=condition=ready pod/db --timeout=180s'] },
  ],
  'deep.m06.lab-restore/lab': [
    { task: 'backup', needs: VELERO, wrong: ['velero backup create shop-wrong --include-namespaces shop --wait'], do: ['velero backup create shop-check --include-namespaces shop --default-volumes-to-fs-backup --wait'] },
    { task: 'proof', wrong: ['velero backup describe shop-check'], do: ['velero restore create --from-backup shop-check --namespace-mappings shop:shop-test --wait', DEPLOY_READY('shop-test'), 'kubectl -n shop-test exec deploy/db -- cat /data/orders.txt'] },
    { task: 'schedule', wrong: ['velero schedule create shop-weekly --schedule "0 3 * * 0" --include-namespaces shop --ttl 168h'], do: ['velero schedule create shop-nightly --schedule "0 3 * * *" --include-namespaces shop --default-volumes-to-fs-backup --ttl 168h'] },
  ],
};

const EXAM = {
  'deep.exam.m06/restore-a': [
    { task: 'restore', needs: VELERO, wrong: ['velero restore create --from-backup shop-daily --wait'], do: ['velero restore create --from-backup shop-daily --namespace-mappings shop:shop-audit --wait', DEPLOY_READY('shop-audit'), 'kubectl -n shop-audit exec deploy/db -- cat /data/orders.txt'] },
  ],
  'deep.exam.m06/restore-b': [
    { task: 'restore', needs: VELERO, wrong: ['velero backup describe shop-tuesday --details'], do: ['velero restore create --from-backup shop-monday --wait', DEPLOY_READY('shop'), 'kubectl -n shop exec deploy/db -- cat /data/orders.txt'] },
  ],
  'deep.exam.m06/pending-mode': [
    { task: 'pending', wrong: ['kubectl describe pvc exports'], do: ['kubectl delete pvc exports', "sed -i 's/ReadOnlyMany/ReadWriteOnce/' exports-pvc.yaml", 'kubectl apply -f exports-pvc.yaml', 'kubectl wait --for=condition=ready pod/exports --timeout=180s'] },
  ],
  'deep.exam.m06/pending-size': [
    { task: 'pending', wrong: ['kubectl describe pvc reports'], do: ['kubectl delete pvc reports', "sed -i 's/3Gi/2Gi/' reports-pvc.yaml", 'kubectl apply -f reports-pvc.yaml', 'kubectl wait --for=condition=ready pod/reports --timeout=180s'] },
  ],
  'deep.exam.m06/pending-selector': [
    { task: 'pending', wrong: ['kubectl get pv --show-labels'], do: ['kubectl label pv pv-cache tier=fast --overwrite', 'kubectl wait --for=condition=ready pod/cache --timeout=180s'] },
  ],
  'deep.exam.m06/rollback-size': [
    { task: 'rollback', needs: SNAP, wrong: ['kubectl exec db -- cat /data/schema.txt'], do: [file('restored.yaml', fromSnap('db-restored', '3Gi', 'before-upgrade')), 'kubectl apply -f restored.yaml', 'kubectl delete pod db', "sed -i 's/claimName: db-data/claimName: db-restored/' db.yaml", 'kubectl apply -f db.yaml', 'kubectl wait --for=condition=ready pod/db --timeout=180s', 'kubectl exec db -- cat /data/schema.txt'] },
  ],
  'deep.exam.m06/rollback-group': [
    { task: 'rollback', needs: SNAP, wrong: ['kubectl get volumegroupsnapshot before-upgrade'], do: [`D=${member('db-data')}`, `W=${member('db-wal')}`, file('data.yaml', fromSnap('db-data-restored', '1Gi', 'SNAP_D')), file('wal.yaml', fromSnap('db-wal-restored', '1Gi', 'SNAP_W')), 'sed -i "s/SNAP_D/$D/" data.yaml', 'sed -i "s/SNAP_W/$W/" wal.yaml', 'kubectl apply -f data.yaml', 'kubectl apply -f wal.yaml', 'kubectl delete pod db', "sed -i 's/claimName: db-data/claimName: db-data-restored/; s/claimName: db-wal/claimName: db-wal-restored/' db.yaml", 'kubectl apply -f db.yaml', 'kubectl wait --for=condition=ready pod/db --timeout=180s', 'kubectl exec db -- cat /data/schema.txt'] },
  ],
  'deep.exam.m06/grow-class': [
    { task: 'grow', needs: ['addon:csi-hostpath'], wrong: [grow('logs', '3Gi')], do: [`kubectl patch storageclass standard -p ${json({ allowVolumeExpansion: true })}`, grow('logs', '3Gi')], await: { args: ['get', 'pvc', 'logs', '-o', 'jsonpath={.status.capacity.storage}'], match: '^3Gi$', s: 120 } },
  ],
  'deep.exam.m06/grow-restart': [
    { task: 'grow', needs: ['addon:csi-hostpath'], wrong: ['kubectl describe pvc logs'], do: ['kubectl apply -f logger.yaml', 'kubectl wait --for=condition=ready pod/logger --timeout=180s'], await: { args: ['get', 'pvc', 'logs', '-o', 'jsonpath={.status.capacity.storage}'], match: '^3Gi$', s: 120 } },
  ],
  'deep.exam.m06/beyond-reserve': [
    { task: 'beyond', wrong: ['kubectl apply -f archive.yaml'], do: [reserve('pv-archive', 'archive'), 'kubectl apply -f archive.yaml'], await: { args: ['get', 'pvc', 'archive', '-o', 'jsonpath={.status.phase}'], match: '^Bound$' } },
  ],
  'deep.exam.m06/beyond-clone': [
    { task: 'beyond', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pvc reports'], do: [file('copy.yaml', CLONE), 'kubectl apply -f copy.yaml'], await: { args: ['get', 'pvc', 'reports-copy', '-o', 'jsonpath={.status.phase}'], match: '^Bound$' } },
  ],
};

export const CATALOG_DEEP_M06 = { ...STEPS, ...HOMEWORK, ...EXAM };
