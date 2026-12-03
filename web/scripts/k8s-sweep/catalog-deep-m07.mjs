// The sweep steps of module 7 of the course Kubernetes Deep Dive (deep.*):
// one step per task, in terminal order, as in catalog.mjs. Every task runs on
// both engines; the `cluster audit` command of lesson 7 is the simulator's
// and the real tab's (needs 'cluster-cmd'). A policy takes about a second to
// act after it is created on a real API server: `sleep 2` waits for it where
// the next line counts on it.

/** A heredoc that writes `text` into `path`. */
const file = (path, text) => `cat > ${path} <<'EOF'\n${text.endsWith('\n') ? text : `${text}\n`}EOF`;

const TOKEN = (sa, ns) => `kubectl config set-credentials ${sa} --token=$(kubectl -n ${ns} create token ${sa})`;
const RESTRICT = (name) => `kubectl patch deployment ${name} -p '{"spec":{"template":{"spec":{"securityContext":{"runAsNonRoot":true,"runAsUser":1000,"seccompProfile":{"type":"RuntimeDefault"}},"containers":[{"name":"${name}","securityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]}}}]}}}}'`;
const READY = (name, n) => ({ args: ['get', 'deployment', name, '-o', 'jsonpath={.status.readyReplicas}/{.status.updatedReplicas}/{.status.replicas}'], match: `^${n}/${n}/${n}$`, s: 600 });

// ── lesson 1: authentication ──
const AUTHN_WHOAMI = [
  { task: 'whoami', wrong: ['kubectl get pods'], do: ['kubectl get pods'], look: 'kubectl auth whoami' },
  { task: 'stranger', wrong: ['kubectl get pods'], do: ['kubectl get pods'], look: 'kubectl --context=stranger get pods' },
];
const AUTHN_CERT = [
  { task: 'csr', wrong: ['kubectl get csr'], do: ['kubectl apply -f alice-csr.yaml'], look: 'kubectl get csr' },
  { task: 'approve', wrong: ['kubectl get csr alice'], do: ['kubectl certificate approve alice'], look: 'kubectl get csr' },
  { task: 'alice', wrong: ['kubectl auth whoami --as=alice --as-group=devs'],
    do: ["kubectl get csr alice -o jsonpath='{.status.certificate}' | base64 -d > alice.crt", 'kubectl config set-credentials alice --client-certificate=alice.crt --client-key=alice.key --embed-certs=true', 'kubectl config set-context alice --cluster=tls --user=alice'],
    look: 'kubectl --context=alice auth whoami' },
  { task: 'forbidden', wrong: ['kubectl --context=alice auth whoami'], do: ['kubectl get pods'], look: 'kubectl --context=alice get pods' },
];

// ── lesson 2: service accounts ──
const SA_TRY = [
  { task: 'create', wrong: ['kubectl create token ci'], do: ['kubectl create serviceaccount ci'], look: 'kubectl create token ci' },
  { task: 'login', wrong: ['kubectl auth whoami'], do: [TOKEN('ci', 'shop'), 'kubectl config set-context ci --cluster=tls --user=ci --namespace=shop'], look: 'kubectl --context=ci auth whoami' },
  { task: 'revoke', wrong: ['kubectl --context=ci auth whoami'], do: ['kubectl delete serviceaccount ci'],
    await: { args: ['--context=ci', 'auth', 'whoami'], match: 'Unauthorized', s: 60 }, look: 'kubectl --context=ci auth whoami' },
];
const SA_POD = [
  { task: 'mounted', wrong: ['kubectl run app --image=trainer/web:1.0 --dry-run=client -o yaml'], do: ['kubectl get pods'], look: 'kubectl run app --image=trainer/web:1.0 --dry-run=server -o yaml' },
  { task: 'ghost', wrong: ['kubectl run app --image=trainer/web:1.0 --dry-run=client -o yaml'], do: ['kubectl get pods'], look: `kubectl run app --image=trainer/web:1.0 --overrides='{"spec":{"serviceAccountName":"ghost"}}'` },
];

// ── lesson 3: RBAC ──
const RBAC_ROLE = [
  { task: 'grant', wrong: ['kubectl -n shop create role pod-reader --verb=get,list,watch --resource=pods'], do: ['kubectl -n shop create rolebinding alice-reads --role=pod-reader --user=alice'] },
  { task: 'ask', wrong: ['kubectl auth can-i list pods -n shop --as=alice'], do: ['kubectl get pods'], look: 'kubectl auth can-i delete pods -n shop --as=alice' },
  { task: 'list', wrong: ['kubectl -n blog get pods --as=alice'], do: ['kubectl get pods'], look: 'kubectl -n shop get pods --as=alice' },
];
const RBAC_VIEW = [
  { task: 'devs', wrong: ['kubectl create clusterrolebinding devs-view --clusterrole=view --group=devs'], do: ['kubectl delete clusterrolebinding devs-view', 'kubectl -n blog create rolebinding devs-view --clusterrole=view --group=devs'] },
  { task: 'secrets', wrong: ['kubectl auth can-i get configmaps -n blog --as=bob --as-group=devs'], do: ['kubectl get pods'], look: 'kubectl auth can-i get secrets -n blog --as=bob --as-group=devs' },
];
const RBAC_CI = [
  { task: 'deployer', wrong: ['kubectl -n shop create rolebinding ci-edit --clusterrole=edit --serviceaccount=shop:ci'],
    do: ['kubectl -n shop delete rolebinding ci-edit', 'kubectl -n shop create role deployer --verb=get,list,create,update,patch --resource=deployments', 'kubectl -n shop create rolebinding ci-deployer --role=deployer --serviceaccount=shop:ci'] },
];
const RBAC_ESCALATE = [
  { task: 'deny', wrong: ['kubectl -n shop create role reader3 --verb=get --resource=pods --as=alice'], do: ['kubectl get pods'], look: 'kubectl -n shop create role deleter --verb=delete --resource=pods --as=alice' },
  { task: 'allowed', wrong: ['kubectl -n shop create role reader2 --verb=get,delete --resource=pods --as=alice'], do: ['kubectl -n shop create role reader2 --verb=get --resource=pods --as=alice'] },
];

// ── lesson 4: ValidatingAdmissionPolicy ──
const VAP_LIMIT = [
  { task: 'apply', wrong: ['kubectl get validatingadmissionpolicies'], do: ['kubectl apply -f replicas-limit.yaml'] },
  { task: 'deny', wrong: ['kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=5', 'kubectl -n shop delete deployment big'], do: ['kubectl get deployments -n shop'], look: 'kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7' },
  { task: 'blog', wrong: ['kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7'], do: ['kubectl -n blog create deployment big --image=trainer/web:1.0 --replicas=7'] },
  { task: 'scale', wrong: [`kubectl -n shop patch deployment small -p '{"spec":{"replicas":8}}'`], do: ['kubectl -n shop scale deployment small --replicas=6'] },
];
const VAP_CEL = [
  { task: 'registry', wrong: ['kubectl apply -f registry.yaml', 'kubectl -n shop run hub --image=nginx:1.29', 'kubectl -n shop delete pod hub --wait=false'],
    do: [`sed -i "13s|.*|  - expression: \\"object.spec.containers.all(c, c.image.startsWith('registry.lab/'))\\"|" registry.yaml`, 'kubectl apply -f registry.yaml'],
    look: 'kubectl -n shop run hub --image=nginx:1.29' },
  { task: 'lab', wrong: ['kubectl -n shop run lab --image=trainer/web:1.0'], do: ['kubectl -n shop run lab --image=registry.lab/trainer/web:1.0'] },
  { task: 'team', wrong: ['kubectl apply -f team-label.yaml', 'sleep 2', 'kubectl -n shop create deployment nolabel --image=registry.lab/trainer/web:1.0'],
    do: [`sed -i "s|object.metadata.labels.team != ''|has(object.metadata.labels.team)|" team-label.yaml`, 'kubectl apply -f team-label.yaml'],
    look: 'kubectl -n shop create deployment nolabel --image=registry.lab/trainer/web:1.0' },
];
const VAP_WARN = [
  { task: 'warn', wrong: ['kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7'], do: ['kubectl apply -f replicas-limit-warn.yaml'], look: 'kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7' },
];

// ── lesson 5: MutatingAdmissionPolicy and webhooks ──
const MAP_STAMP = [
  { task: 'blocked', wrong: ['kubectl -n shop run order --image=trainer/web:1.0 --labels=team=shop', 'kubectl -n shop delete pod order --wait=false'], do: ['kubectl get pods -n shop'], look: 'kubectl -n shop run order --image=trainer/web:1.0' },
  { task: 'stamp', wrong: ['kubectl -n shop run order --image=trainer/web:1.0'], do: ['kubectl apply -f team-stamp.yaml', 'kubectl -n shop run order --image=trainer/web:1.0'] },
  { task: 'override', wrong: [`kubectl -n shop run other --image=trainer/web:1.0 --labels=team=blog --dry-run=client -o jsonpath='{.metadata.labels}'`], do: ['kubectl get pods -n shop'], look: `kubectl -n shop run other --image=trainer/web:1.0 --labels=team=blog --dry-run=server -o jsonpath='{.metadata.labels}'` },
];
const MAP_WEBHOOK = [
  { task: 'stuck', wrong: ['kubectl -n shop get deployments'], do: ['kubectl get pods -n shop'], look: 'kubectl -n shop create deployment web --image=trainer/web:1.0' },
  { task: 'fix', wrong: [`kubectl patch validatingwebhookconfiguration guard --type=json -p '[{"op":"replace","path":"/webhooks/0/failurePolicy","value":"Ignore"}]'`, 'kubectl -n shop create deployment web --image=trainer/web:1.0'],
    do: ['kubectl delete validatingwebhookconfiguration guard'] },
];

// ── lesson 6: Pod Security Admission ──
const PSA_SECURE = [
  { task: 'label', wrong: ['kubectl label --dry-run=server namespace secure pod-security.kubernetes.io/enforce=restricted'], do: ['kubectl get pods -n secure'], look: 'kubectl label namespace secure pod-security.kubernetes.io/enforce=restricted' },
  { task: 'refused', wrong: ['kubectl -n secure get pods'], do: ['kubectl get pods -n secure'], look: 'kubectl apply -f web.yaml' },
  { task: 'fixed', wrong: ['kubectl apply -f web.yaml'], do: ['kubectl apply -f web-restricted.yaml'] },
  { task: 'deployment', wrong: ['kubectl -n secure get events'], do: ['kubectl -n secure create deployment api --image=trainer/web:1.0'], look: 'kubectl -n secure get events --field-selector=reason=FailedCreate' },
];
const PSA_LEGACY = [
  { task: 'preview', wrong: ['kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=restricted'], do: ['kubectl get pods -n legacy'], look: 'kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=baseline' },
  { task: 'staged', wrong: ['kubectl label namespace legacy pod-security.kubernetes.io/warn=restricted'], do: ['kubectl label namespace legacy pod-security.kubernetes.io/enforce=baseline'] },
  { task: 'privileged', wrong: ['kubectl -n legacy get pods'], do: ['kubectl get pods -n legacy'],
    look: `kubectl -n legacy run priv --image=trainer/web:1.0 --overrides='{"spec":{"containers":[{"name":"priv","image":"trainer/web:1.0","securityContext":{"privileged":true}}]}}'` },
];

// ── lesson 7: audit ──
const AUDIT = [
  { task: 'who', needs: ['cluster-cmd'], wrong: ['kubectl -n shop get events'], do: ['kubectl get rolebindings -n shop'], look: 'cluster audit | grep settings' },
  { task: 'revoke', wrong: ['kubectl -n shop delete rolebinding carol-edit', 'kubectl -n shop create rolebinding carol-edit --clusterrole=edit --user=carol'], do: ['kubectl -n shop delete rolebinding bob-edit'] },
  { task: 'forbid', needs: ['cluster-cmd'], wrong: ['cluster audit | grep settings'], do: ['kubectl get pods -n shop'], look: 'cluster audit | grep forbid' },
  { task: 'violation', needs: ['cluster-cmd'], wrong: ['kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7', 'cluster audit | grep validation_failure'],
    do: ['kubectl -n shop delete deployment big', 'kubectl apply -f replicas-limit-warn.yaml', 'sleep 2', 'kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7'], look: 'cluster audit | grep validation_failure' },
];

// ── the labs ──
const LAB_LEAST = [
  { task: 'account', wrong: ['kubectl -n blog create serviceaccount deploy'], do: ['kubectl -n shop create serviceaccount deploy'] },
  { task: 'pipeline', wrong: ['kubectl -n shop create rolebinding deploy-edit --clusterrole=edit --serviceaccount=shop:deploy'],
    do: ['kubectl -n shop delete rolebinding deploy-edit', 'kubectl -n shop create role deployer --verb=get,list,create,update,patch --resource=deployments', 'kubectl -n shop create role pod-viewer --verb=get,list --resource=pods',
      'kubectl -n shop create rolebinding deploy-deployer --role=deployer --serviceaccount=shop:deploy', 'kubectl -n shop create rolebinding deploy-pods --role=pod-viewer --serviceaccount=shop:deploy'] },
  { task: 'oncall', wrong: ['kubectl create clusterrolebinding oncall-view --clusterrole=view --group=oncall'],
    do: ['kubectl delete clusterrolebinding oncall-view', 'kubectl -n shop create rolebinding oncall-view --clusterrole=view --group=oncall', 'kubectl -n blog create rolebinding oncall-view --clusterrole=view --group=oncall'] },
  { task: 'token', wrong: ['kubectl auth whoami --as=system:serviceaccount:shop:deploy'], do: [TOKEN('deploy', 'shop'), 'kubectl config set-context deploy --cluster=tls --user=deploy --namespace=shop'], look: 'kubectl --context=deploy auth whoami' },
];
const LAB_OUTAGE = [
  { task: 'cause', wrong: ['kubectl -n shop get pods'], do: ['kubectl -n shop get deployments'], look: 'kubectl -n shop get events --field-selector=reason=FailedCreate' },
  { task: 'running', wrong: [`kubectl patch validatingwebhookconfiguration tag-guard --type=json -p '[{"op":"replace","path":"/webhooks/0/failurePolicy","value":"Ignore"}]'`, 'kubectl -n shop rollout restart deployment web'],
    do: ['kubectl delete validatingwebhookconfiguration tag-guard'], await: { ...READY('web', 2), args: ['-n', 'shop', ...READY('web', 2).args] } },
  { task: 'policy', wrong: ['kubectl -n shop run probe --image=trainer/web:latest', 'kubectl -n shop delete pod probe --wait=false'],
    do: [`sed -i "13s|.*|  - expression: \\"object.spec.containers.all(c, !c.image.endsWith(':latest'))\\"|" tag-policy.yaml`, 'kubectl apply -f tag-policy.yaml'],
    look: 'kubectl -n shop run probe2 --image=trainer/web:latest' },
];
const LAB_RESTRICTED = [
  { task: 'preview', wrong: ['kubectl get namespace shop --show-labels'], do: ['kubectl get pods -n shop'], look: 'kubectl label --dry-run=server --overwrite namespace shop pod-security.kubernetes.io/enforce=restricted' },
  { task: 'template', wrong: [`kubectl -n shop patch deployment api -p '{"spec":{"template":{"spec":{"securityContext":{"runAsNonRoot":true,"runAsUser":1000}}}}}'`],
    do: [`kubectl -n shop ${RESTRICT('api').slice('kubectl '.length)}`], await: { ...READY('api', 2), args: ['-n', 'shop', ...READY('api', 2).args] } },
  { task: 'enforce', wrong: ['kubectl label namespace shop pod-security.kubernetes.io/warn=restricted'], do: ['kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted'] },
];

// ── the module exam ──
const ONLY_IN = (ns) => `  matchResources:\n    namespaceSelector:\n      matchLabels:\n        kubernetes.io/metadata.name: ${ns}`;
const POLICY = (name, kinds, group, ops, expr, msg, ns) => `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: ${name}
spec:
  matchConstraints:
    resourceRules:
    - apiGroups: ["${group}"]
      apiVersions: ["v1"]
      operations: [${ops}]
      resources: ["${kinds}"]
  validations:
  - expression: "${expr}"
    message: "${msg}"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: ${name}-${ns}
spec:
  policyName: ${name}
  validationActions: [Deny]
${ONLY_IN(ns)}
`;
const EXAM = {
  'deep.exam.m07/rights': [{ task: 'x-rights', wrong: ['kubectl -n shop create rolebinding reporter-view --clusterrole=view --serviceaccount=shop:reporter', 'kubectl -n shop create rolebinding reporter-edit --clusterrole=edit --serviceaccount=shop:reporter'],
    do: ['kubectl -n shop delete rolebinding reporter-view reporter-edit', 'kubectl -n shop create role reports --verb=get,list --resource=pods,configmaps', 'kubectl -n shop create rolebinding reporter-reports --role=reports --serviceaccount=shop:reporter'] }],
  'deep.exam.m07/rights-backup': [{ task: 'x-rights-backup', wrong: ['kubectl -n blog create rolebinding backup-edit --clusterrole=edit --serviceaccount=blog:backup'],
    do: ['kubectl -n blog delete rolebinding backup-edit', 'kubectl -n blog create role backup --verb=get,list --resource=secrets,configmaps', 'kubectl -n blog create rolebinding backup --role=backup --serviceaccount=blog:backup'] }],
  'deep.exam.m07/policy': [{ task: 'x-policy', wrong: ['kubectl -n shop create deployment four --image=trainer/web:1.0 --replicas=4', 'kubectl -n shop delete deployment four'],
    do: [file('limit.yaml', POLICY('at-most-3', 'deployments', 'apps', '"CREATE", "UPDATE"', 'object.spec.replicas <= 3', 'at most 3 replicas', 'shop')), 'kubectl apply -f limit.yaml'],
    look: 'kubectl -n shop create deployment four --image=trainer/web:1.0 --replicas=4' }],
  'deep.exam.m07/policy-owner': [{ task: 'x-policy-owner', wrong: ['kubectl -n blog run nolabel --image=trainer/web:1.0', 'kubectl -n blog delete pod nolabel --wait=false'],
    do: [file('owner.yaml', POLICY('need-owner', 'pods', '', '"CREATE"', 'has(object.metadata.labels) && \'owner\' in object.metadata.labels', 'pods need an owner label', 'blog')), 'kubectl apply -f owner.yaml'],
    look: 'kubectl -n blog run nolabel2 --image=trainer/web:1.0' }],
  'deep.exam.m07/psa': [{ task: 'x-psa', wrong: ['kubectl label namespace pay pod-security.kubernetes.io/enforce=restricted'],
    do: [`kubectl -n pay ${RESTRICT('pay').slice('kubectl '.length)}`], await: { ...READY('pay', 2), args: ['-n', 'pay', ...READY('pay', 2).args] } }],
  'deep.exam.m07/psa-baseline': [{ task: 'x-psa-baseline', wrong: ['kubectl label namespace tools pod-security.kubernetes.io/enforce=baseline'],
    do: [`kubectl -n tools patch deployment metrics --type=json -p '[{"op":"remove","path":"/spec/template/spec/hostPID"}]'`], await: { ...READY('metrics', 2), args: ['-n', 'tools', ...READY('metrics', 2).args] } }],
  'deep.exam.m07/webhook': [{ task: 'x-webhook', wrong: [`kubectl patch validatingwebhookconfiguration guard --type=json -p '[{"op":"replace","path":"/webhooks/0/failurePolicy","value":"Ignore"}]'`, 'kubectl -n shop create deployment web --image=trainer/web:1.0'],
    do: ['kubectl delete validatingwebhookconfiguration guard'] }],
  'deep.exam.m07/immutable': [{ task: 'x-immutable', wrong: ['kubectl -n shop label deployment cart team=blog --overwrite', 'kubectl -n shop label deployment cart team=shop --overwrite'],
    do: [file('keep-team.yaml', POLICY('keep-team', 'deployments', 'apps', '"UPDATE"', 'object.metadata.labels.team == oldObject.metadata.labels.team', 'the team label cannot be changed', 'shop')), 'kubectl apply -f keep-team.yaml', 'sleep 2', file('cart2.yaml', `apiVersion: apps/v1
kind: Deployment
metadata:
  name: cart2
  namespace: shop
  labels:
    team: shop
spec:
  replicas: 1
  selector:
    matchLabels:
      app: cart2
  template:
    metadata:
      labels:
        app: cart2
    spec:
      containers:
      - name: cart2
        image: trainer/web:1.0`), 'kubectl apply -f cart2.yaml'],
    look: 'kubectl -n shop label deployment cart team=blog --overwrite' }],
  'deep.exam.m07/webhook-sidecar': [{ task: 'x-webhook-sidecar', wrong: [`kubectl patch mutatingwebhookconfiguration sidecar --type=json -p '[{"op":"replace","path":"/webhooks/0/failurePolicy","value":"Ignore"}]'`, 'kubectl -n shop rollout restart deployment web', 'sleep 2'],
    do: ['kubectl delete mutatingwebhookconfiguration sidecar', 'kubectl -n shop rollout restart deployment web', 'sleep 2'] }],
  'deep.exam.m07/immutable-owner': [{ task: 'x-immutable-owner', wrong: ['kubectl -n shop annotate deployment cart owner=bob --overwrite', 'kubectl -n shop annotate deployment cart owner=anna --overwrite'],
    do: [file('keep-owner.yaml', POLICY('keep-owner', 'deployments', 'apps', '"UPDATE"', 'object.metadata.annotations.owner == oldObject.metadata.annotations.owner', 'the owner annotation cannot be changed', 'shop')), 'kubectl apply -f keep-owner.yaml', 'sleep 2', file('cart2.yaml', `apiVersion: apps/v1
kind: Deployment
metadata:
  name: cart2
  namespace: shop
  annotations:
    owner: anna
spec:
  replicas: 1
  selector:
    matchLabels:
      app: cart2
  template:
    metadata:
      labels:
        app: cart2
    spec:
      containers:
      - name: cart2
        image: trainer/web:1.0`), 'kubectl apply -f cart2.yaml'],
    look: 'kubectl -n shop annotate deployment cart owner=bob --overwrite' }],
};

export const DEEP_M07_CATALOG = {
  'deep.authentication/whoami-try': AUTHN_WHOAMI,
  'deep.authentication/cert-try': AUTHN_CERT,
  'deep.service-accounts/sa-try': SA_TRY,
  'deep.service-accounts/pod-try': SA_POD,
  'deep.authorization/role-try': RBAC_ROLE,
  'deep.authorization/view-try': RBAC_VIEW,
  'deep.authorization/ci-try': RBAC_CI,
  'deep.authorization/escalate-try': RBAC_ESCALATE,
  'deep.validating-policy/limit-try': VAP_LIMIT,
  'deep.validating-policy/cel-try': VAP_CEL,
  'deep.validating-policy/warn-try': VAP_WARN,
  'deep.mutating-webhooks/stamp-try': MAP_STAMP,
  'deep.mutating-webhooks/webhook-try': MAP_WEBHOOK,
  'deep.pod-security/secure-try': PSA_SECURE,
  'deep.pod-security/legacy-try': PSA_LEGACY,
  'deep.api-audit/audit-try': AUDIT,
  'deep.m07.lab-least-privilege/lab': LAB_LEAST,
  'deep.m07.lab-webhook-outage/lab': LAB_OUTAGE,
  'deep.m07.lab-restricted/lab': LAB_RESTRICTED,
  ...EXAM,
};
