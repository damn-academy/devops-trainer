// The sweep steps of module 3 of the course Kubernetes Deep Dive (deep.*)
// and its trainer (training.*): one step per task, in terminal order, as in
// catalog.mjs. Steps of realOnly tasks run on the real cluster only; on the
// simulator the catalog test runs their simDo lines (none here) and moves on.

const NODE = '$(kubectl get nodes -o name | tail -1 | cut -d/ -f2)';
const FIRST_SHOP_POD = "$(kubectl get pods -l app=shop -o jsonpath='{.items[0].metadata.name}')";
const RAW_WATCH = (rv) => `kubectl get --raw "/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=${rv}&timeoutSeconds=3"`;
const SETTINGS_RV = "RV=$(kubectl get configmap settings -o jsonpath='{.metadata.resourceVersion}')";

// ── lesson 1: API objects ──
const API_FIRST = [
  { task: 'apply', wrong: ['kubectl get deployments'], do: ['kubectl apply -f shop.yaml'] },
  { task: 'yaml', wrong: ['kubectl get deployment shop'], do: ['kubectl get deployment shop -o yaml'], look: 'kubectl get deployment shop -o yaml' },
  { task: 'scale', wrong: ['kubectl get deployment shop'], do: ["sed -i 's/replicas: 2/replicas: 3/' shop.yaml", 'kubectl apply -f shop.yaml'],
    await: { args: ['get', 'deployment', 'shop', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 600 } },
];
const API_GROUPS = [
  { task: 'resources', wrong: ['kubectl get deployments'], do: ['kubectl api-resources'], look: 'kubectl api-resources' },
  { task: 'explain', wrong: ['kubectl explain deployment'], do: ['kubectl explain deployment.spec.replicas'], look: 'kubectl explain deployment.spec.replicas' },
];

// ── lesson 2: namespaces, labels, selectors ──
const NS_FOLDERS = [
  { task: 'create', wrong: ['kubectl create namespace shop'], do: ['kubectl create namespace blog'] },
  { task: 'same-name', wrong: ['kubectl create configmap settings --from-literal=color=blue -n shop'], do: ['kubectl create configmap settings --from-literal=color=blue -n blog'] },
  { task: 'cluster-wide', wrong: ['kubectl api-resources --namespaced=true'], do: ['kubectl api-resources --namespaced=false'], look: 'kubectl api-resources --namespaced=false' },
];
const NS_STICKERS = [
  { task: 'app', wrong: ['kubectl get pods'], do: ['kubectl get pods -l app=shop'], look: 'kubectl get pods -l app=shop' },
  { task: 'set', wrong: ["kubectl get pods -l 'tier in (front,back)'"], do: ["kubectl get pods -l 'tier in (front,back),!canary'"], look: "kubectl get pods -l 'tier in (front,back),!canary'" },
  { task: 'label', wrong: ['kubectl label pod shop-front release=stable'], do: ['kubectl label pods -l app=shop release=stable --overwrite'] },
];

// ── lesson 3: the request path ──
const REQ_COURIER = [
  { task: 'get', wrong: ['kubectl get pods'], do: ['kubectl get pods -v=6'], look: 'kubectl get pods -v=6' },
  { task: 'post', wrong: ['kubectl get deployments -v=6'], do: ['kubectl get pods'], look: 'kubectl apply -f shop.yaml -v=6' },
  { task: 'raw', wrong: ['kubectl get pods -o json'], do: ['kubectl get --raw /api/v1/namespaces/default/pods'], look: 'kubectl get --raw /api/v1/namespaces/default/pods' },
];
const REQ_STATIONS = [
  { task: 'defaults', wrong: ['kubectl run probe --image=trainer/web:1.0 --dry-run=client -o yaml'], do: ['kubectl get pods'], look: 'kubectl run probe --image=trainer/web:1.0 --dry-run=server -o yaml' },
  { task: 'invalid', wrong: ['kubectl create deployment bad --image=trainer/web:1.0 --replicas=1 --dry-run=server'], do: ['kubectl get deployments'], look: 'kubectl create deployment bad --image=trainer/web:1.0 --replicas=-1' },
];

// ── lesson 4: etcd ──
const ETCD_LEDGER = [
  { task: 'rv', wrong: ['kubectl get configmap settings'], do: ['kubectl get configmap settings -o yaml'], look: 'kubectl get configmap settings -o yaml' },
  { task: 'other', wrong: ['kubectl create configmap other --from-literal=size=small'], do: [`kubectl patch configmap other -p '{"data":{"size":"large"}}'`] },
  { task: 'keys', needs: ['cluster-cmd'], wrong: ['cluster etcd /registry/pods'], do: ['cluster etcd /registry/configmaps'], look: 'cluster etcd /registry/configmaps' },
];
const ETCD_REAL = [
  { task: 'replay', wrong: ['kubectl get configmap settings -o yaml'], do: [SETTINGS_RV, `kubectl patch configmap settings -p '{"data":{"color":"red"}}'`], look: RAW_WATCH('$RV') },
  { task: 'gone', wrong: ['kubectl get configmaps'], do: ['kubectl get configmaps'], look: RAW_WATCH('1') },
  { task: 'conflict', wrong: ['kubectl get configmap other -o yaml > old.yaml', 'kubectl replace -f old.yaml'], do: [`kubectl patch configmap other -p '{"data":{"size":"large"}}'`], look: 'kubectl replace -f old.yaml' },
];

// ── lesson 5: controllers ──
const CTRL_THERMO = [
  { task: 'apply', wrong: ['kubectl get deploy,rs,pods'], do: ['kubectl apply -f shop.yaml'], look: 'kubectl get deploy,rs,pods' },
  { task: 'kill', wrong: ['kubectl get pods'], do: [`kubectl delete pod ${FIRST_SHOP_POD}`],
    await: { args: ['get', 'deployment', 'shop', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 600 } },
  { task: 'events', wrong: ['kubectl get pods'], do: ['kubectl get events'], look: 'kubectl get events' },
];
const CTRL_STOPPED = [
  { task: 'stop', needs: ['cluster-cmd'], wrong: ['kubectl get pods'], do: ['cluster stop kube-controller-manager', 'kubectl scale deployment shop --replicas=5'] },
  { task: 'start', needs: ['cluster-cmd'], wrong: ['kubectl get pods'], do: ['cluster start kube-controller-manager'] },
];

// ── lesson 6: owners ──
const OWN_TAGS = [
  { task: 'ref', wrong: ['kubectl get pods -l app=shop'], do: ['kubectl get pods -l app=shop -o yaml'], look: 'kubectl get pods -l app=shop -o yaml' },
  { task: 'orphan', wrong: ['kubectl get rs'], do: ['kubectl delete deployment shop --cascade=orphan'] },
  { task: 'adopt', wrong: ['kubectl get rs'], do: ['kubectl apply -f shop.yaml'] },
  { task: 'cascade', wrong: ['kubectl get deployments'], do: ['kubectl delete deployment shop'] },
];

// ── lesson 7: the scheduler ──
const SCHED_SEAT = [
  { task: 'lonely', wrong: ['kubectl get pods'], do: ['kubectl apply -f lonely.yaml'] },
  { task: 'pinned', wrong: ['kubectl get nodes'], do: [`sed -i "s/NODE/${NODE}/" pinned.yaml`, 'kubectl apply -f pinned.yaml'] },
  { task: 'bind', wrong: ['kubectl get pod lonely -o wide'], do: [`sed -i "s/NODE/${NODE}/" binding.yaml`, 'kubectl create -f binding.yaml'] },
];

// ── lesson 8: leases ──
const LEASE_NODES = [
  { task: 'list', wrong: ['kubectl get leases'], do: ['kubectl get leases -A'], look: 'kubectl get leases -A' },
  { task: 'renew', wrong: ['kubectl get leases -A'], do: ['kubectl get nodes'], look: `kubectl -n kube-node-lease get lease ${NODE} -o yaml` },
];
const LEASE_RACE = [
  { task: 'take', wrong: ['kubectl apply -f door.yaml'],
    do: ['kubectl get lease door -o yaml > copy2.yaml', 'cp copy2.yaml copy3.yaml', 'sed -i "s/copy-1/copy-2/" copy2.yaml', 'sed -i "s/copy-1/copy-3/" copy3.yaml'], look: 'kubectl replace -f copy2.yaml' },
  { task: 'lose', wrong: ['kubectl get lease door'], do: ['kubectl get lease door'], look: 'kubectl replace -f copy3.yaml' },
];

// ── lesson 9: server-side apply ──
const SSA_SIGN = [
  { task: 'ssa', wrong: ['kubectl get deployments'], do: ['kubectl get deployments'], look: 'kubectl apply --server-side -f shop.yaml' },
  { task: 'fields', wrong: ['kubectl get deployment shop -o yaml'], do: ['kubectl get deployment shop'], look: 'kubectl get deployment shop -o yaml --show-managed-fields' },
  { task: 'other', wrong: ['kubectl get deployment shop'], do: [`kubectl patch deployment shop -p '{"spec":{"replicas":5}}' --field-manager=autoscaler`] },
  { task: 'conflict', wrong: ['kubectl get deployment shop'], do: ['kubectl get deployment shop'], look: 'kubectl apply --server-side -f shop.yaml' },
  { task: 'force', wrong: ['kubectl apply --server-side -f shop.yaml'], do: ['kubectl get deployment shop'], look: 'kubectl apply --server-side --force-conflicts -f shop.yaml' },
];

// ── the labs, the module quiz and the module exam ──
const RENAME = [
  { task: 'renamed', wrong: ['kubectl get deployments'],
    do: ['kubectl delete deployment api --cascade=orphan', 'sed -i "s/name: api$/name: api-v2/" api.yaml', 'kubectl apply -f api.yaml'] },
];
const LAB_STALE = [
  { task: 'copy', wrong: ['kubectl get configmap limits -o yaml > mine.yaml'], do: ['sed -i "s/memory: 512Mi/memory: 1Gi/" mine.yaml'] },
  { task: 'colleague', wrong: ['kubectl get configmap limits'], do: [`kubectl patch configmap limits -p '{"data":{"cpu":"2"}}'`] },
  { task: 'refused', wrong: ['kubectl get configmap limits'], do: ['kubectl get configmap limits'], look: 'kubectl replace -f mine.yaml' },
  { task: 'both', wrong: ['kubectl get configmap limits -o yaml'], do: [`kubectl patch configmap limits -p '{"data":{"memory":"1Gi"}}'`] },
];
const LAB_BROKEN = [
  { task: 'pods', needs: ['cluster-cmd'], wrong: ['cluster status'], do: ['cluster start kube-controller-manager'] },
  { task: 'running', needs: ['cluster-cmd'], wrong: ['kubectl get pods -o wide'], do: ['cluster start kube-scheduler'] },
];
const LAB_FIELDS = [
  { task: 'own', wrong: ['kubectl get deployments'], do: ['kubectl get deployments'], look: 'kubectl apply --server-side -f shop.yaml' },
  { task: 'auto', wrong: ['kubectl get deployment shop'], do: [`kubectl patch deployment shop -p '{"spec":{"replicas":4}}' --field-manager=autoscaler`] },
  { task: 'handover', wrong: ['kubectl get deployment shop'], do: ["sed -i '/replicas:/d' shop.yaml"], look: 'kubectl apply --server-side -f shop.yaml' },
];

export const DEEP_M03_END = {
  'deep.m03.lab-orphans/lab': RENAME,
  'deep.m03.lab-stale-write/lab': LAB_STALE,
  'deep.m03.lab-broken-cp/lab': LAB_BROKEN,
  'deep.m03.lab-field-owner/lab': LAB_FIELDS,
  'deep.m03.final/docs': [{ task: 'orphan', wrong: ['kubectl get deployments'], do: ['kubectl delete deployment report --cascade=orphan'] }],
  'deep.exam.m03/rename': [{ ...RENAME[0], task: 'x-rename' }],
  'deep.exam.m03/stopped': [{ task: 'x-stopped', needs: ['cluster-cmd'], wrong: ['cluster status'], do: ['cluster start kube-controller-manager'] }],
  'deep.exam.m03/pending': [{ task: 'x-pending', wrong: ['kubectl describe pod report'], do: ['kubectl delete pod report', 'kubectl run report --image=trainer/web:1.0'] }],
  'deep.exam.m03/labels': [{ task: 'x-labels', wrong: ['kubectl label pods -l tier=front release=stable'], do: ['kubectl label pod front-canary release-'] }],
  'deep.exam.m03/pending-node': [{ task: 'x-pending-node', wrong: ['kubectl describe pod report'], do: ['kubectl delete pod report', 'kubectl run report --image=trainer/web:1.0'] }],
  'deep.exam.m03/labels-back': [{ task: 'x-labels-back', wrong: ['kubectl label pods -l tier=back release=stable', 'kubectl label pods -l tier=front release=stable'], do: ['kubectl label pods -l tier=front release-'] }],
  'deep.exam.m03/owner': [{ task: 'x-owner', wrong: ['kubectl label deployment report owner=reports'], do: ['kubectl label deployment report owner-', 'kubectl annotate deployment report owner=reports'] }],
};

export const DEEP_M03_CATALOG = {
  ...DEEP_M03_END,
  'deep.api-objects/first': API_FIRST,
  'deep.api-objects/groups-try': API_GROUPS,
  'deep.k8s-namespaces/folders': NS_FOLDERS,
  'deep.k8s-namespaces/stickers': NS_STICKERS,
  'deep.request-path/courier-try': REQ_COURIER,
  'deep.request-path/stations-try': REQ_STATIONS,
  'deep.etcd-revisions/ledger': ETCD_LEDGER,
  'deep.etcd-revisions/real': ETCD_REAL,
  'deep.controllers/thermostat': CTRL_THERMO,
  'deep.controllers/stopped': CTRL_STOPPED,
  'deep.owners/tags': OWN_TAGS,
  'deep.scheduler-bind/seat': SCHED_SEAT,
  'deep.leases/nodes': LEASE_NODES,
  'deep.leases/race-try': LEASE_RACE,
  'deep.apply/sign': SSA_SIGN,
};
