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
const ARCHIVE = claim('archive', '2Gi', 'ReadWriteOnce', 'manual').replace('spec:\n', 'spec:\n  volumeName: pv-archive\n');
const RESTORED = `${claim('db-restored', '1Gi', 'ReadWriteOnce')}  dataSource:
    apiGroup: snapshot.storage.k8s.io
    kind: VolumeSnapshot
    name: before-upgrade
`;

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
    { task: 'scale-back', wrong: ['kubectl scale statefulset db --replicas=1'], do: ['kubectl scale statefulset db --replicas=2', 'kubectl rollout status statefulset/db --timeout=180s', 'kubectl get pvc', 'kubectl exec db-1 -- cat /data/whoami'] },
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
    { task: 'restore', wrong: ['kubectl exec writer -- sh -c "echo order-2 >> /data/orders.txt"'], do: ['kubectl exec writer -- cat /data/orders.txt', 'kubectl apply -f restored.yaml', 'kubectl apply -f reader.yaml', 'kubectl wait --for=condition=ready pod/reader --timeout=180s', 'kubectl exec reader -- cat /data/orders.txt'] },
  ],
  'deep.volume-snapshots/try-group': [
    { task: 'group', needs: SNAP, wrong: ['kubectl get volumesnapshot'], do: ['kubectl apply -f group.yaml', 'kubectl wait volumegroupsnapshot/pg-group --for=jsonpath={.status.readyToUse}=true --timeout=120s', 'kubectl get volumesnapshot'] },
  ],
  'deep.velero-backup/try-velero': [
    { task: 'plain', needs: VELERO, wrong: ['velero backup get'], do: ['velero backup create shop-plain --include-namespaces shop --snapshot-volumes=false --wait', 'velero backup describe shop-plain --details'] },
    { task: 'fs', wrong: ['velero backup describe shop-plain'], do: ['velero backup create shop-full --include-namespaces shop --default-volumes-to-fs-backup --wait', 'velero backup describe shop-full --details'] },
    { task: 'disaster', wrong: ['kubectl -n shop delete pod db'], do: ['kubectl delete namespace shop --wait', 'kubectl get pv'] },
    { task: 'restore', wrong: ['velero backup get'], do: ['velero restore create --from-backup shop-full --wait', 'kubectl -n shop wait --for=condition=ready pod/db --timeout=180s', 'kubectl -n shop exec db -- cat /data/orders.txt'] },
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
    { task: 'proof', wrong: ['velero backup describe shop-check'], do: ['velero restore create --from-backup shop-check --namespace-mappings shop:shop-test --wait', 'kubectl -n shop-test wait --for=condition=ready pod/db --timeout=180s', 'kubectl -n shop-test exec db -- cat /data/orders.txt'] },
    { task: 'schedule', wrong: ['velero schedule create shop-weekly --schedule "0 3 * * 0" --include-namespaces shop --ttl 168h'], do: ['velero schedule create shop-nightly --schedule "0 3 * * *" --include-namespaces shop --default-volumes-to-fs-backup --ttl 168h'] },
  ],
};

const EXAM = {
  'deep.exam.m06/restore-a': [
    { task: 'restore', needs: VELERO, wrong: ['velero backup get'], do: ['velero restore create --from-backup shop-daily --wait', 'kubectl -n shop wait --for=condition=ready pod/db --timeout=180s', 'kubectl -n shop exec db -- cat /data/orders.txt'] },
  ],
  'deep.exam.m06/restore-b': [
    { task: 'restore', needs: VELERO, wrong: ['velero backup describe shop-tuesday --details'], do: ['velero restore create --from-backup shop-monday --wait', 'kubectl -n shop wait --for=condition=ready pod/db --timeout=180s', 'kubectl -n shop exec db -- cat /data/orders.txt'] },
  ],
  'deep.exam.m06/pending': [
    { task: 'pending', wrong: ['kubectl describe pvc reports'], do: ['kubectl delete pod reports', 'kubectl delete pvc reports', file('claim.yaml', claim('reports', '1Gi', 'ReadWriteOnce', 'manual')), 'kubectl apply -f claim.yaml', file('pod.yaml', pod('reports', 'reports')), 'kubectl apply -f pod.yaml', 'kubectl wait --for=condition=ready pod/reports --timeout=180s'] },
  ],
  'deep.exam.m06/rollback': [
    { task: 'rollback', needs: SNAP, wrong: ['kubectl get volumesnapshot'], do: [file('restored.yaml', RESTORED), 'kubectl apply -f restored.yaml', 'kubectl delete pod db', file('db.yaml', pod('db', 'db-restored')), 'kubectl apply -f db.yaml', 'kubectl wait --for=condition=ready pod/db --timeout=180s'] },
  ],
  'deep.exam.m06/grow': [
    { task: 'grow', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pvc logs'], do: [grow('logs', '3Gi')], await: { args: ['get', 'pvc', 'logs', '-o', 'jsonpath={.status.capacity.storage}'], match: '^3Gi$', s: 120 } },
  ],
  'deep.exam.m06/retain': [
    { task: 'retain', wrong: ['kubectl get pv'], do: [removeClaimRef('pv-archive'), file('archive.yaml', ARCHIVE), 'kubectl apply -f archive.yaml'], await: { args: ['get', 'pvc', 'archive', '-o', 'jsonpath={.status.phase}'], match: '^Bound$' } },
  ],
};

export const CATALOG_DEEP_M06 = { ...STEPS, ...HOMEWORK, ...EXAM };
