// The sweep steps of module 8 of the course Kubernetes Deep Dive (deep.*):
// one step per task, in terminal order, as in catalog.mjs. Every task runs on
// the simulator and on a real cluster alike, except the optional Go lab, which
// only the company's server can check. The real outputs of these solutions on
// kube-apiserver 1.37.2 are in ~/projects/damn-academy/deep/module-08/real/.

const file = (path, text) => `cat > ${path} <<'EOF'\n${text.endsWith('\n') ? text : `${text}\n`}EOF`;
const HELM_REPO = 'helm repo add training https://charts.example.test';
const LIFT = (ns) => `kubectl${ns ? ` -n ${ns}` : ''} patch website blog --type=merge -p '{"metadata":{"finalizers":null}}'`;

// The Backup CRD of the design lab and the exam (labs.ts BACKUP_CRD).
const BACKUP_CRD = `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.ops.example.com
spec:
  group: ops.example.com
  names:
    kind: Backup
    plural: backups
    singular: backup
  scope: Namespaced
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              required: [schedule, target]
              x-kubernetes-validations:
                - rule: "self.schedule.split(' ').size() == 5"
                  message: "schedule must be a cron expression with five fields"
              properties:
                schedule:
                  type: string
                target:
                  type: string
                  x-kubernetes-validations:
                    - rule: "self == oldSelf"
                      message: "target cannot be changed"
                keep:
                  type: integer
                  minimum: 1
                  maximum: 30
                  default: 7`;

// ── lesson 1: CRD ──
const CRD_TRY = [
  { task: 'unknown', wrong: ['kubectl get deployments'], do: ['kubectl get pods'], look: 'kubectl get websites' },
  { task: 'register', wrong: ['cat crd.yaml'], do: ['kubectl apply -f crd.yaml'] },
  { task: 'discover', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl api-resources' },
  { task: 'create', wrong: ['kubectl get websites'], do: ['kubectl apply -f blog.yaml'] },
];
const PRUNE_TRY = [
  { task: 'typo', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl apply -f typo.yaml' },
  { task: 'pruned', wrong: ['kubectl get websites'], do: ['kubectl apply -f typo.yaml --validate=false'] },
  { task: 'explain', wrong: ['kubectl explain pod.spec'], do: ['kubectl get crd'], look: 'kubectl explain website.spec' },
];

// ── lesson 2: validation ──
const SCHEMA_TRY = [
  { task: 'max', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl apply -f big.yaml' },
  { task: 'enum', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl apply -f gold.yaml' },
  { task: 'required', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl apply -f empty.yaml' },
];
const CEL_TRY = [
  { task: 'cross', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl apply -f https.yaml' },
  { task: 'defaults', wrong: ['kubectl get websites'], do: ['kubectl apply -f shop.yaml'] },
  { task: 'immutable', wrong: ['kubectl get ws shop'], do: ['kubectl get ws shop'], look: `kubectl patch ws shop --type=merge -p '{"spec":{"domain":"store.example.com"}}'` },
];
const STATUS_TRY = [
  { task: 'columns', wrong: ['kubectl get ws shop -o name'], do: ['kubectl get ws shop -o name'], look: 'kubectl get websites' },
  { task: 'ignored', wrong: ['kubectl get ws shop'], do: ['kubectl get ws shop'], look: `kubectl patch ws shop --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True"}]}}'` },
  { task: 'report', wrong: ['kubectl get ws shop'],
    do: [`kubectl patch ws shop --subresource=status --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True"}]}}'`],
    look: 'kubectl wait ws/shop --for=condition=Ready --timeout=10s' },
];

// ── lesson 3: versions ──
const VERSIONS_TRY = [
  { task: 'old', wrong: ['kubectl get crd'], do: ['kubectl apply -f old.yaml'] },
  { task: 'switch', wrong: ['kubectl get crd'], do: ['kubectl apply -f crd-v1.yaml'] },
  { task: 'warning', wrong: ['kubectl get websites'], do: ['kubectl get crd'], look: 'kubectl get websites.v1alpha1.web.example.com old -o yaml' },
  { task: 'lost', wrong: ['kubectl get websites'], do: ['kubectl get crd'], look: "kubectl get websites.v1.web.example.com old -o jsonpath='{.spec}'" },
];
const API_TRY = [
  { task: 'apiservices', wrong: ['kubectl get crd'], do: ['kubectl get crd'], look: 'kubectl get apiservices' },
  { task: 'migration', wrong: ['kubectl api-resources --api-group=apps'], do: ['kubectl get crd'], look: 'kubectl api-resources --api-group=storagemigration.k8s.io' },
];

// ── lesson 5: finalizers ──
const FIN_TRY = [
  { task: 'mark', wrong: ['kubectl get website blog'], do: ['kubectl delete website blog --wait=false'] },
  { task: 'no-new', wrong: ['kubectl get website blog'], do: ['kubectl get website blog'],
    look: `kubectl patch website blog --type=json -p '[{"op":"add","path":"/metadata/finalizers/-","value":"web.example.com/backup"}]'` },
  { task: 'release', wrong: ['kubectl delete website blog --wait=false'], do: [LIFT()] },
];

// ── lesson 6: Helm and the operator ──
const HELM_TRY = [
  { task: 'install', needs: ['helm'], wrong: [HELM_REPO, 'helm search repo podinfo'], do: ['helm install web training/podinfo --set replicaCount=2'] },
  { task: 'drift', needs: ['helm'], wrong: ['kubectl get deployment web'], do: ['kubectl scale deployment web --replicas=0'] },
  { task: 'upgrade', needs: ['helm'], wrong: ['kubectl get deployment web'], do: ['helm upgrade web training/podinfo --reuse-values'] },
];

// ── practice lessons ──
const LAB_DESIGN = [
  { task: 'crd', wrong: ['kubectl get crd'], do: [file('backup-crd.yaml', BACKUP_CRD), 'kubectl apply -f backup-crd.yaml', 'kubectl wait --for=condition=Established crd/backups.ops.example.com --timeout=30s'] },
  { task: 'nightly', wrong: ['kubectl get backups'], do: ['kubectl apply -f nightly.yaml'] },
  { task: 'cron', wrong: ['kubectl get backups'], do: ['kubectl get backups'], look: 'kubectl apply -f bad-cron.yaml' },
  { task: 'keep', wrong: ['kubectl get backups'], do: ['kubectl get backups'], look: 'kubectl apply -f bad-keep.yaml' },
  { task: 'target', wrong: ['kubectl get backup nightly'], do: ['kubectl get backup nightly'], look: `kubectl patch backup nightly --type=merge -p '{"spec":{"target":"blog-db"}}'` },
];
const LAB_STUCK = [
  { task: 'delete', wrong: ['kubectl get namespace shop'], do: ['kubectl delete namespace shop --wait=false'] },
  { task: 'cause', wrong: ['kubectl get namespace shop'], do: ['kubectl get namespace shop'], look: 'kubectl get namespace shop -o yaml' },
  { task: 'gone', wrong: ['kubectl -n shop get websites'], do: [LIFT('shop')] },
];
// The Go operator runs on the learner's machine against a real cluster
// (tools/deep-operator/verify.sh proves it); the browser sweeps cannot run it.
const LAB_GO = [
  { task: 'ready', needs: ['go-operator'], wrong: ['kubectl get websites'], do: ['kubectl apply -f blog.yaml', 'kubectl wait website/blog --for=condition=Ready --timeout=60s'] },
  { task: 'clean', needs: ['go-operator'], wrong: ['kubectl get website blog'], do: ['kubectl delete website blog'] },
];

// ── the exam ──
const ADD_COLUMN = (name, path) => `kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/additionalPrinterColumns","value":[{"name":"${name}","type":"${name === 'Replicas' ? 'integer' : 'string'}","jsonPath":"${path}"}]}]'`;

export const DEEP_M08_CATALOG = {
  'deep.crd-intro/crd-try': CRD_TRY,
  'deep.crd-intro/prune-try': PRUNE_TRY,
  'deep.crd-validation/schema-try': SCHEMA_TRY,
  'deep.crd-validation/cel-try': CEL_TRY,
  'deep.crd-validation/status-try': STATUS_TRY,
  'deep.crd-versions/versions-try': VERSIONS_TRY,
  'deep.crd-versions/api-try': API_TRY,
  'deep.finalizers/fin-try': FIN_TRY,
  'deep.operator-vs-helm/helm-try': HELM_TRY,
  'deep.m08.lab-crd-design/design': LAB_DESIGN,
  'deep.m08.lab-stuck-namespace/stuck': LAB_STUCK,
  'deep.m08.lab-go-operator/go': LAB_GO,
  'deep.exam.m08/stuck-db': [{ task: 'x-stuck-db', wrong: ['kubectl get namespace db -o yaml'], do: [`kubectl -n db patch backup nightly --type=merge -p '{"metadata":{"finalizers":null}}'`] }],
  'deep.exam.m08/stuck-promo': [{ task: 'x-stuck-promo', wrong: [LIFT('promo').replace('blog', 'landing')], do: [LIFT('promo').replace('blog', 'sale')] }],
  'deep.exam.m08/cel-premium': [{ task: 'x-cel-premium', wrong: ['kubectl apply -f vip.yaml'],
    do: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/schema/openAPIV3Schema/properties/spec/x-kubernetes-validations/-","value":{"rule":"self.tier != \\"premium\\" || self.replicas >= 2","message":"premium sites need at least two replicas"}}]'`, 'kubectl delete website vip --ignore-not-found'],
    look: 'kubectl apply -f vip.yaml' }],
  'deep.exam.m08/cel-registry': [{ task: 'x-cel-registry', wrong: ['kubectl apply -f outside.yaml'],
    do: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/schema/openAPIV3Schema/properties/spec/properties/image/x-kubernetes-validations","value":[{"rule":"self.startsWith(\\"registry.example.com/\\")","message":"images must come from registry.example.com"}]}]'`, 'kubectl delete website outside --ignore-not-found'],
    look: 'kubectl apply -f outside.yaml' }],
  'deep.exam.m08/columns-replicas': [{ task: 'x-columns-replicas', wrong: ['kubectl get websites'], do: [ADD_COLUMN('Replicas', '.spec.replicas')] }],
  'deep.exam.m08/columns-domain': [{ task: 'x-columns-domain', wrong: ['kubectl get websites'], do: [ADD_COLUMN('Domain', '.spec.domain')] }],
  'deep.exam.m08/storage-v1': [{ task: 'x-storage-v1', wrong: ['kubectl get crd websites.web.example.com -o yaml'],
    do: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"replace","path":"/spec/versions/0/storage","value":false},{"op":"replace","path":"/spec/versions/1/storage","value":true}]'`] }],
  'deep.exam.m08/storage-unserve': [{ task: 'x-storage-unserve', wrong: ['kubectl get crd websites.web.example.com -o yaml'],
    do: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"replace","path":"/spec/versions/0/served","value":false}]'`] }],
  'deep.exam.m08/categories-all': [{ task: 'x-categories-all', wrong: ['kubectl get all'], do: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/names/categories","value":["all"]}]'`] }],
  'deep.exam.m08/categories-short': [{ task: 'x-categories-short', wrong: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"replace","path":"/spec/names/shortNames","value":["site"]}]'`],
    do: [`kubectl patch crd websites.web.example.com --type=json -p '[{"op":"replace","path":"/spec/names/shortNames","value":["ws","site"]}]'`] }],
};
