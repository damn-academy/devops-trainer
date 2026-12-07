// The solution catalog of the end-to-end sweep of every Kubernetes practice
// task (web/src/blocks/kubernetes/inventory.ts): for each terminal, one step
// per task in the order of the terminal. A step holds a plausible wrong or
// incomplete attempt (after it the task must not pass), the right solution in
// engine-neutral kubectl, and optionally what to wait for and what to retype.
// web/tests/k8s-sweep-catalog.test.ts proves the catalog on the simulator.
//
// Step fields:
//   task   the task id
//   wrong  command lines of the wrong attempt; it never leaves state the
//          solution cannot recover from
//   do     command lines of the solution (real kubectl syntax); it continues
//          from the state the wrong attempt left, since the runner always
//          runs `wrong` first (e.g. the wrong attempt creates a Deployment
//          without a label, and `do` only patches the label in)
//   simDo  replaces `do` on the simulator when the task inherently needs
//          trainer commands (`cluster power off`, `cluster iptables`, ...)
//   await  { args, match, s }: kubectl args polled until the output matches
//   look   a command retyped until the task passes (stdout checks)
//   needs  what the task needs beyond plain kubectl against one node:
//          'cluster-cmd' the simulator's `cluster` command, 'helm',
//          'reach' (the check reads k8s.reach), 'multinode',
//          'sim-addressing' (the check hard-codes 10.42./10.43./flannel/
//          cp-1/worker-N), 'addon:<name>', 'dns' (CoreDNS),
//          'netpol-enforcement', 'metrics', 'kubeadm-sim',
//          'forge' (git push to the simulated forge), 'ci' (GitLab CI
//          pipelines and glab on the simulated forge)

import { CATALOG_DEEP_M09 } from './catalog-deep-m09.mjs';
import { DEEP_M03_CATALOG } from './catalog-deep-m03.mjs';
import { CATALOG_DEEP_M04 } from './catalog-deep-m04.mjs';
import { CATALOG_DEEP_M05 } from './catalog-deep-m05.mjs';
import { CATALOG_DEEP_M06 } from './catalog-deep-m06.mjs';
import { DEEP_M07_CATALOG } from './catalog-deep-m07.mjs';
import { DEEP_M08_CATALOG } from './catalog-deep-m08.mjs';

/** A heredoc that writes `text` into `path`. */
const file = (path, text) => `cat > ${path} <<'EOF'\n${text.endsWith('\n') ? text : `${text}\n`}EOF`;

// ── deploying from CI (cicd-k8s) ──

const BUILD_TAG = `build-image:
  stage: build
  image: docker:28
  script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA .
    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
`;
const deployJob = (extra = '', pre = '', post = '') => `deploy_staging:
  stage: deploy
  image: alpine/k8s:1.37.1
  environment: staging
${extra}  script:
${pre}    - kubectl set image deployment/web web=$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA
${post}  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
`;
const WAIT = '    - kubectl rollout status deployment/web --timeout=120s\n';
const ROLLBACK_JOB = `rollback_staging:
  stage: rollback
  image: alpine/k8s:1.37.1
  script:
    - kubectl rollout undo deployment/web
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
      when: on_failure
`;
/** Commit tags, no wait: green whatever happens in the cluster. */
const CI_TAG = `stages: [build, deploy]\n\n${BUILD_TAG}\n${deployJob()}`;
/** A wait but no rollback. */
const CI_WAIT = `stages: [build, deploy]\n\n${BUILD_TAG}\n${deployJob('', '', WAIT)}`;
/** The pipeline the lab ends with: commit tag, wait, roll back on failure. */
const CI_GOOD = `stages: [build, deploy, rollback]\n\n${BUILD_TAG}\n${deployJob('', '', WAIT)}\n${ROLLBACK_JOB}`;
const CI_SERIAL = `stages: [build, deploy, rollback]\n\n${BUILD_TAG}\n${deployJob('  resource_group: staging\n', '', WAIT)}\n${ROLLBACK_JOB}`;
const productionJob = (manual) => `deploy_production:
  stage: production
  image: alpine/k8s:1.37.1
  environment: production
  needs: [deploy_staging]
  script:
    - kubectl -n production set image deployment/web web=$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA
    - kubectl -n production rollout status deployment/web --timeout=120s
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
${manual ? '      when: manual\n' : ''}`;
const ciProduction = (manual) => `stages: [build, deploy, rollback, production]\n\n${BUILD_TAG}\n${deployJob('', '', WAIT)}\n${ROLLBACK_JOB}\n${productionJob(manual)}`;
const ANNOTATE = '    - kubectl annotate deployment/web kubernetes.io/change-cause="commit $CI_COMMIT_SHORT_SHA" --overwrite\n';
const CI_CAUSE = `stages: [build, deploy, rollback]\n\n${BUILD_TAG}\n${deployJob('', ANNOTATE, WAIT)}\n${ROLLBACK_JOB}`;

const push = (message) => [`git commit -am "${message}"`, 'git push'];
const pushEmpty = (message) => [`git commit --allow-empty -m "${message}"`, 'git push'];
const KEY_FILE = 'glab variable set KUBECONFIG --type file --protected < ~/deployer.kubeconfig';
const BASE_2 = "sed -i 's/trainer\\/web:1.1/trainer\\/web:2.0/' Dockerfile";
const CI = ['ci', 'forge'];

// ── GitOps (k8s-3, final) ──

const app = (o = {}) => `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: shop
  namespace: argocd
spec:
  project: default
  source:
    repoURL: ${o.repo ?? 'https://forge.edu/team/shop-deploy.git'}
    targetRevision: ${o.rev ?? 'main'}
    path: k8s
  destination:
    server: https://kubernetes.default.svc
    namespace: shop
  syncPolicy:
${o.automated === false ? '' : `    automated:\n      prune: ${o.prune ?? false}\n      selfHeal: ${o.selfHeal ?? false}\n`}    syncOptions:
      - CreateNamespace=true
${o.respect ? '      - RespectIgnoreDifferences=true\n' : ''}${o.extra ?? ''}`;
const applyApp = (o) => [file('~/app.yaml', app(o)), 'kubectl apply -n argocd -f ~/app.yaml'];
const IGNORE_REPLICAS = '  ignoreDifferences:\n    - group: apps\n      kind: Deployment\n      jsonPointers:\n        - /spec/replicas\n';
const GITOPS = ['forge', 'addon:argocd', 'kubeadm-sim'];

// ── NetworkPolicies ──

const DENY_PAY = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
  namespace: pay
spec:
  podSelector: {}
  policyTypes:
  - Ingress
`;
const DENY_PAY_SELECTED = DENY_PAY.replace('  podSelector: {}\n', '  podSelector:\n    matchLabels:\n      app: pay\n  ingress:\n  - from:\n    - namespaceSelector:\n        matchLabels:\n          kubernetes.io/metadata.name: shop\n');
const ALLOW_AND = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-frontend
  namespace: pay
spec:
  podSelector:
    matchLabels:
      app: pay
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: shop
      podSelector:
        matchLabels:
          role: frontend
    ports:
    - port: 80
`;
const ALLOW_OR = ALLOW_AND.replace('      podSelector:\n        matchLabels:\n          role: frontend', '    - podSelector:\n        matchLabels:\n          role: frontend');
const EGRESS_NO_DNS = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: shop-egress
  namespace: shop
spec:
  podSelector: {}
  policyTypes:
  - Egress
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: pay
    ports:
    - port: 80
`;
const EGRESS = `${EGRESS_NO_DNS}  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
      podSelector:
        matchLabels:
          k8s-app: kube-dns
    ports:
    - port: 53
      protocol: UDP
`;
const ALLOW_SHOP_NS = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: only-shop
  namespace: pay
spec:
  podSelector: {}
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: shop
`;
const NETPOL = ['netpol-enforcement', 'reach', 'dns'];

// ── workloads written in full ──

const statefulWeb = (name) => `apiVersion: v1
kind: Service
metadata:
  name: ${name}
spec:
  clusterIP: None
  selector:
    app: ${name}
  ports:
  - port: 80
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: ${name}
spec:
  serviceName: ${name}
  replicas: 3
  selector:
    matchLabels:
      app: ${name}
  template:
    metadata:
      labels:
        app: ${name}
    spec:
      containers:
      - name: ${name}
        image: trainer/web:1.0
        ports:
        - containerPort: 80
        volumeMounts:
        - name: data
          mountPath: /data
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: [ReadWriteOnce]
      resources:
        requests:
          storage: 1Gi
`;
const daemonSet = (tolerate) => `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-agent
  namespace: kube-system
spec:
  selector:
    matchLabels:
      app: node-agent
  template:
    metadata:
      labels:
        app: node-agent
    spec:
${tolerate ? '      tolerations:\n      - key: node-role.kubernetes.io/control-plane\n        operator: Exists\n        effect: NoSchedule\n' : ''}      containers:
      - name: agent
        image: trainer/client:1.0
        command: ["sleep", "infinity"]
`;
const JOB = `apiVersion: batch/v1
kind: Job
metadata:
  name: report
spec:
  completions: 3
  parallelism: 1
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: report
        image: trainer/job:1.0
        env:
        - name: DURATION
          value: "5"
`;
const ingress = (pathType) => `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /
        pathType: ${pathType}
        backend:
          service:
            name: web
            port:
              number: 80
`;
const BATCH = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: batch
spec:
  replicas: 3
  selector:
    matchLabels:
      app: batch
  template:
    metadata:
      labels:
        app: batch
    spec:
      affinity:
        nodeAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            nodeSelectorTerms:
            - matchExpressions:
              - key: kubernetes.io/hostname
                operator: NotIn
                values: ["worker-2"]
      containers:
      - name: batch
        image: trainer/web:1.0
`;
const IMPORT_JOB = `apiVersion: batch/v1
kind: Job
metadata:
  name: import
spec:
  activeDeadlineSeconds: 60
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: import
        image: trainer/job:1.0
        env:
        - name: DURATION
          value: "3600"
`;
const FAST_POD = `apiVersion: v1
kind: Pod
metadata:
  name: fast
spec:
  nodeSelector:
    disk: ssd
  containers:
  - name: fast
    image: trainer/web:1.0
`;

const patchJson = (obj) => `'${JSON.stringify(obj)}'`;
const containerPatch = (name, c) => patchJson({ spec: { template: { spec: { containers: [{ name, ...c }] } } } });
const SA_CI = '--as=system:serviceaccount:prod:ci-deployer';
const HELM_REPO = 'helm repo add training https://charts.example.test';

export const CATALOG = {
  // ── Kubernetes Deep Dive, module 3 (deep.* and training.*) ──
  ...DEEP_M03_CATALOG,
  // ── Kubernetes Deep Dive, module 7 (deep.*) ──
  ...DEEP_M07_CATALOG,
  // ── Kubernetes Deep Dive, module 8 (deep.*) ──
  ...DEEP_M08_CATALOG,
  // ── deploying from CI: the lab ──
  'cicd-k8s.deploy/lab': [
    { task: 'key', needs: CI,
      // The deploy job without a key, then the key as an ordinary variable.
      wrong: [...pushEmpty('deploy'), 'glab variable set KUBECONFIG --protected < ~/deployer.kubeconfig', ...pushEmpty('deploy again')],
      do: [KEY_FILE, ...pushEmpty('deploy with the key')] },
    { task: 'tag', needs: CI,
      wrong: pushEmpty('redeploy'),
      do: [file('.gitlab-ci.yml', CI_TAG), ...push('Deploy the commit tag')] },
    { task: 'gate', needs: CI,
      // The pipeline waits but does not roll back, and the base is not changed yet.
      wrong: [file('.gitlab-ci.yml', CI_WAIT), ...push('Wait for the rollout')],
      do: [file('.gitlab-ci.yml', CI_GOOD), BASE_2, ...push('Roll back a failed rollout, move to web 2.0')] },
  ],
  'cicd-k8s.deploy/forcing': [
    { task: 'serial', needs: CI,
      wrong: pushEmpty('deploy'),
      do: [file('.gitlab-ci.yml', CI_SERIAL), ...push('One deploy at a time')] },
  ],

  // ── GitOps lab ──
  'k8s-3.gitops/lab': [
    { task: 'app', needs: GITOPS,
      wrong: applyApp({ repo: 'https://forge.edu/team/shop.git' }),
      do: applyApp({}),
      await: { args: ['-n', 'shop', 'get', 'deployment', 'shop', '-o', 'jsonpath={.status.readyReplicas}'], match: '^2$', s: 300 } },
    { task: 'release', needs: GITOPS,
      // The image changed behind Git's back.
      wrong: ['kubectl -n shop set image deployment/shop web=trainer/web:1.1'],
      do: ["sed -i 's/trainer\\/web:1.0/trainer\\/web:1.1/' k8s/deployment.yaml", 'git commit -a -m "shop 1.1"', 'git push'] },
    { task: 'heal', needs: GITOPS,
      wrong: ['kubectl scale deployment shop -n shop --replicas=5'],
      do: [...applyApp({ selfHeal: true }), 'kubectl scale deployment shop -n shop --replicas=5'] },
    { task: 'prune', needs: GITOPS,
      // prune switched on, but the file is still in Git.
      wrong: applyApp({ selfHeal: true, prune: true }),
      do: ['git rm k8s/banner.yaml', 'git commit -m "The sale is over"', 'git push'] },
  ],
  'k8s-3.gitops/forcing': [
    { task: 'ignore', needs: GITOPS,
      wrong: ['kubectl scale deployment shop -n shop --replicas=4'],
      do: [...applyApp({ selfHeal: true, prune: true, respect: true, extra: IGNORE_REPLICAS }), 'kubectl scale deployment shop -n shop --replicas=4'] },
  ],

  // ── stage 1 lessons ──
  'k8s-1.first-pod/lab': [
    { task: 'apply', wrong: ['kubectl get pods'], do: ['kubectl apply -f pod.yaml'],
      await: { args: ['get', 'pod', 'web', '-o', 'jsonpath={.status.phase}'], match: '^Running$', s: 600 } },
    { task: 'wide', needs: ['sim-addressing'], wrong: ['kubectl get pods'], do: ['kubectl get pods -o wide'], look: 'kubectl get pods -o wide' },
    { task: 'describe', wrong: ['kubectl get pod web'], do: ['kubectl describe pod web'], look: 'kubectl describe pod web' },
    { task: 'logs', wrong: ['kubectl get pod web'], do: ['kubectl logs web'], look: 'kubectl logs web' },
    { task: 'dryrun',
      // The pod is really created, then its YAML is saved.
      wrong: ['kubectl run api --image=trainer/web:1.1', 'kubectl get pod api -o yaml > api.yaml'],
      do: ['kubectl delete pod api', 'kubectl run api --image=trainer/web:1.1 --dry-run=client -o yaml > api.yaml'] },
    { task: 'delete', wrong: ['kubectl delete deployment web'], do: ['kubectl delete pod web'] },
  ],
  'k8s-1.first-pod/findflag': [
    { task: 'once', wrong: ['kubectl run once --image=busybox:1.37'], do: ['kubectl delete pod once', 'kubectl run once --image=busybox:1.37 --restart=Never'] },
  ],
  'k8s-1.reconcile/lab': [
    { task: 'apply', wrong: ['kubectl get rs'], do: ['kubectl apply -f rs.yaml'] },
    { task: 'kill', wrong: ['kubectl get pods'], do: ["kubectl delete pod $(kubectl get pods -l app=web -o jsonpath='{.items[0].metadata.name}')"] },
    { task: 'scale', wrong: ['kubectl scale rs web --replicas=4'], do: ['kubectl scale rs web --replicas=5'] },
    { task: 'labels', wrong: ['kubectl get pods'], do: ['kubectl get pods --show-labels'], look: 'kubectl get pods --show-labels' },
    { task: 'orphan',
      // Without --overwrite kubectl refuses to change the existing label.
      wrong: ["kubectl label pod $(kubectl get pods -l app=web -o jsonpath='{.items[0].metadata.name}') app=debug"],
      do: ["kubectl label pod $(kubectl get pods -l app=web -o jsonpath='{.items[0].metadata.name}') app=debug --overwrite"] },
    { task: 'ns', wrong: ['kubectl get pods -A'], do: ['kubectl create namespace team-a'], look: 'kubectl get pods -A' },
  ],
  'k8s-1.deployments/lab': [
    { task: 'apply', wrong: ['kubectl get deploy,rs,pods'], do: ['kubectl apply -f web.yaml'] },
    { task: 'image', wrong: ['kubectl rollout status deployment/web'], do: ['kubectl set image deployment/web web=trainer/web:1.1', 'kubectl rollout status deployment/web'] },
    { task: 'broken', wrong: ['kubectl get rs,pods'], do: ['kubectl set image deployment/web web=trainer/web:2.0'] },
    { task: 'undo', wrong: ['kubectl rollout undo deployment/web --to-revision=1'], do: ['kubectl rollout undo deployment/web --to-revision=2'] },
  ],
  'k8s-1.deployments/forcing': [
    { task: 'deadline', wrong: ['kubectl rollout status deployment/web --timeout=60s'], do: [`kubectl patch deployment web -p ${patchJson({ spec: { progressDeadlineSeconds: 60 } })}`] },
  ],
  'k8s-1.architecture/lab': [
    { task: 'pending', wrong: ['kubectl apply -f big.yaml', 'kubectl get pod big > reason.txt'], do: ['kubectl describe pod big | grep FailedScheduling > reason.txt'], look: 'kubectl describe pod big | grep FailedScheduling > reason.txt' },
    { task: 'nodes', wrong: ['kubectl get nodes'], do: ['kubectl get nodes -o wide'], look: 'kubectl get nodes -o wide' },
    { task: 'failover', needs: ['multinode'],
      // Cordoning does not move running pods.
      wrong: ['kubectl cordon worker-2'],
      // On the real cluster `cluster power off` holds the node's emulator; the node goes NotReady after the
      // controller manager's 5-minute grace period and its pods are evicted 300 s later.
      do: ['cluster power off worker-2'],
      simDo: ['cluster power off worker-2', 'cluster ff 6m'],
      look: 'kubectl get pods -l app=web -o wide', s: 1500 },
  ],
  'k8s-1.operators/lab': [
    { task: 'crd', wrong: ['kubectl apply -f blog.yaml'], do: ['kubectl apply -f website-crd.yaml', 'kubectl apply -f blog.yaml'], look: 'kubectl get websites' },
    { task: 'schema', wrong: ['kubectl get websites'], do: ['kubectl apply -f bad.yaml'], look: 'kubectl apply -f bad.yaml' },
  ],
  'k8s-1.network/lab': [
    { task: 'ips', needs: ['sim-addressing'], wrong: ['kubectl get pods'], do: ['kubectl get pods -o wide'], look: 'kubectl get pods -o wide' },
    { task: 'direct', needs: ['sim-addressing'],
      // There is no Service web yet: the name does not resolve.
      wrong: ['kubectl exec client -- curl -s -m 5 http://web'],
      do: ["kubectl exec client -- curl -s http://$(kubectl get pods -l app=web -o jsonpath='{.items[0].status.podIP}')"],
      look: "kubectl exec client -- curl -s http://$(kubectl get pods -l app=web -o jsonpath='{.items[0].status.podIP}')" },
    { task: 'cidr', needs: ['multinode', 'sim-addressing'],
      wrong: ["kubectl get node worker-2 -o jsonpath='{.spec.podCIDR}' > cidr.txt"],
      do: ["kubectl get node worker-1 -o jsonpath='{.spec.podCIDR}' > cidr.txt"] },
    { task: 'route', needs: ['cluster-cmd', 'multinode', 'sim-addressing'],
      wrong: ['kubectl get nodes -o wide'],
      // On a real node: `ip route` on worker-1.
      do: ['kubectl get node worker-1 -o wide'],
      simDo: ['cluster ip route worker-1'],
      look: 'cluster ip route worker-1' },
  ],
  'k8s-1.services/lab': [
    { task: 'expose', wrong: ['kubectl get svc'], do: ['kubectl expose deployment web --port=80'] },
    { task: 'curl', needs: ['reach', 'dns'], wrong: ['kubectl exec client -- curl -s -m 5 http://web.shop'], do: ['kubectl exec client -- curl -s http://web'], look: 'kubectl exec client -- curl -s http://web' },
    { task: 'slices', wrong: ['kubectl get endpointslices -l kubernetes.io/service-name=web'], do: ['kubectl scale deployment web --replicas=5'], look: 'kubectl get endpointslices -l kubernetes.io/service-name=web' },
    { task: 'rule', needs: ['cluster-cmd'],
      wrong: ['kubectl get svc web > rule.txt'],
      // On a real node: iptables-save -t nat | grep "default/web cluster IP" | grep KUBE-SERVICES > rule.txt
      do: ['kubectl get svc web -o wide'],
      simDo: ['cluster iptables worker-1 | grep "default/web cluster IP" | grep KUBE-SERVICES > rule.txt'] },
    { task: 'affinity', wrong: ['kubectl explain service.spec.sessionAffinity'], do: [`kubectl patch service web -p ${patchJson({ spec: { sessionAffinity: 'ClientIP' } })}`] },
  ],
  'k8s-1.services/broken': [
    { task: 'fix', wrong: ['kubectl -n prod get endpointslices,svc,pods --show-labels'], do: [`kubectl -n prod patch svc api -p ${patchJson({ spec: { selector: { app: 'api-v2' } } })}`] },
  ],
  'k8s-1.dns/lab': [
    { task: 'resolv', needs: ['dns'], wrong: ['kubectl exec client -- cat /etc/resolv.conf'], do: ['kubectl -n shop exec client -- cat /etc/resolv.conf'], look: 'kubectl -n shop exec client -- cat /etc/resolv.conf' },
    { task: 'other-ns', needs: ['dns'], wrong: ['kubectl -n shop exec client -- curl -s http://api'], do: ['kubectl -n shop exec client -- curl -s http://api.prod'], look: 'kubectl -n shop exec client -- curl -s http://api.prod' },
    { task: 'nslookup', needs: ['dns', 'sim-addressing'], wrong: ['kubectl get svc kubernetes'], do: ['kubectl -n shop exec client -- nslookup kubernetes.default.svc.cluster.local'], look: 'kubectl -n shop exec client -- nslookup kubernetes.default.svc.cluster.local' },
  ],
  'k8s-1.dns/broken': [
    { task: 'fix', needs: ['dns', 'reach'], wrong: ['kubectl -n kube-system rollout restart deployment coredns'], do: ['kubectl -n kube-system scale deployment coredns --replicas=1'] },
  ],
  'k8s-1.ingress/lab': [
    { task: 'nodeport',
      // A ClusterIP Service: the type flag was forgotten.
      wrong: ['kubectl expose deployment web --name=web-np --port=80'],
      do: ['kubectl delete svc web-np', 'kubectl expose deployment web --name=web-np --type=NodePort --port=80'] },
    { task: 'pf', needs: ['cluster-cmd'],
      wrong: ['kubectl get svc web'],
      // On a real machine port-forward runs in the background and curl loads the page.
      do: ['kubectl port-forward svc/web 8080:80 &'],
      simDo: ['kubectl port-forward svc/web 8080:80'],
      look: 'cluster open http://localhost:8080/' },
  ],
  'k8s-1.ingress/lab-gw': [
    { task: 'route', needs: ['cluster-cmd', 'addon:metallb', 'addon:traefik'],
      wrong: ['kubectl apply -f route.yaml'],
      do: ["sed -i 's/shop-gateway/traefik-gateway/' route.yaml", 'kubectl apply -f route.yaml'],
      look: 'cluster curl -sS http://shop.example/' },
    { task: 'class', needs: ['cluster-cmd', 'addon:metallb', 'addon:traefik'],
      wrong: ['kubectl apply -f blog.yaml'],
      do: [`kubectl patch ingress blog --type=merge -p ${patchJson({ spec: { ingressClassName: 'traefik' } })}`],
      look: 'cluster curl -sS http://blog.example/' },
  ],
  'k8s-1.netpol/lab': [
    { task: 'deny', needs: NETPOL,
      // A policy for the pay pods with a rule: not a default-deny.
      wrong: [file('deny.yaml', DENY_PAY_SELECTED), 'kubectl apply -f deny.yaml'],
      do: [file('deny.yaml', DENY_PAY), 'kubectl apply -f deny.yaml'] },
    { task: 'frontend', needs: NETPOL,
      // The OR form: two items in from.
      wrong: [file('allow-frontend.yaml', ALLOW_OR), 'kubectl apply -f allow-frontend.yaml'],
      do: [file('allow-frontend.yaml', ALLOW_AND), 'kubectl apply -f allow-frontend.yaml'] },
    { task: 'egress', needs: NETPOL,
      wrong: [file('egress.yaml', EGRESS_NO_DNS), 'kubectl apply -f egress.yaml'],
      do: [file('egress.yaml', EGRESS), 'kubectl apply -f egress.yaml'] },
  ],
  'k8s-1.troubleshoot/lab': [
    { task: 'web', needs: ['reach', 'dns'], wrong: ['kubectl -n shop exec client -- curl -s -m 5 http://web'], do: [`kubectl -n shop patch svc web -p ${patchJson({ spec: { ports: [{ port: 80, targetPort: 80 }] } })}`] },
    { task: 'pay', needs: ['reach', 'dns', 'netpol-enforcement'], wrong: ['kubectl -n shop exec client -- curl -s -m 5 http://pay.pay'], do: ['kubectl -n shop label pod client role=frontend'] },
  ],
  'k8s-1.config/lab': [
    { task: 'early', wrong: ['kubectl get pods'], do: ['kubectl apply -f web-env.yaml'], look: 'kubectl get pods' },
    { task: 'cm',
      // --from-file puts the whole file into one key.
      wrong: ['kubectl create configmap web-config --from-file=app.env'],
      do: ['kubectl delete configmap web-config', 'kubectl create configmap web-config --from-env-file=app.env'] },
    { task: 'env', wrong: ['kubectl exec deploy/web -- printenv LOG_LEVEL'],
      // The pod may have started with the old ConfigMap: start it again.
      do: ['kubectl rollout restart deployment/web', 'kubectl rollout status deployment/web'],
      look: 'kubectl exec deploy/web -- printenv GREETING' },
    { task: 'file', wrong: ['kubectl exec deploy/web -- cat /etc/web/LOG_LEVEL'], do: ['kubectl exec deploy/web -- cat /etc/web/GREETING'], look: 'kubectl exec deploy/web -- cat /etc/web/GREETING' },
    { task: 'secret', wrong: ['kubectl create configmap db --from-literal=password=s3cr3t'], do: ['kubectl create secret generic db --from-literal=password=s3cr3t'], look: 'kubectl get secret db -o yaml' },
  ],
  'k8s-1.config/forcing': [
    { task: 'immutable', wrong: ['kubectl annotate configmap web-config immutable=true'], do: [`kubectl patch configmap web-config -p ${patchJson({ immutable: true })}`] },
  ],
  'k8s-1.storage/lab': [
    { task: 'sc', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pv'], do: ['kubectl get storageclass'], look: 'kubectl get storageclass' },
    { task: 'survive', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pvc data'], do: ['kubectl delete pod -l app=db'] },
    { task: 'pending', needs: ['addon:csi-hostpath'],
      // The class of an existing claim cannot be changed.
      wrong: [`kubectl patch pvc reports -p ${patchJson({ spec: { storageClassName: 'csi-hostpath-sc' } })}`],
      do: ['kubectl delete pvc reports', "sed -i 's/storageClassName: fast/storageClassName: csi-hostpath-sc/' reports.yaml", 'kubectl apply -f reports.yaml'] },
  ],
  'k8s-1.storage/lab-noclass': [
    { task: 'why', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pvc notes'], do: ['kubectl describe pvc notes'], look: 'kubectl describe pvc notes' },
    { task: 'fix', needs: ['addon:csi-hostpath'],
      // A class that is not the default.
      wrong: ['kubectl apply -f class.yaml'],
      do: ['kubectl apply -f class.yaml', 'kubectl annotate storageclass hostpath storageclass.kubernetes.io/is-default-class=true'] },
  ],
  'k8s-1.storage/lab-sts': [
    { task: 'create', needs: ['addon:csi-hostpath'], wrong: ['kubectl get pods,pvc'], do: ['kubectl apply -f web.yaml'],
      await: { args: ['get', 'statefulset', 'web', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 600 } },
    { task: 'dns', needs: ['addon:csi-hostpath', 'dns'], wrong: ['kubectl exec client -- curl -s http://web-1.web'], do: ['kubectl exec client -- curl -s http://web-0.web'], look: 'kubectl exec client -- curl -s http://web-0.web' },
  ],
  'k8s-1.storage/lab-sts-life': [
    { task: 'same-name', needs: ['addon:csi-hostpath'],
      // Reading the file before the pod is deleted proves nothing.
      wrong: ["kubectl exec web-1 -- sh -c 'echo order-42 > /data/orders.txt'", "kubectl exec web-1 -- sh -c 'echo session-7 > /cache/session.txt'", 'kubectl exec web-1 -- cat /data/orders.txt'],
      do: ["kubectl exec web-1 -- sh -c 'echo order-42 > /data/orders.txt'", "kubectl exec web-1 -- sh -c 'echo session-7 > /cache/session.txt'", 'kubectl delete pod web-1'],
      await: { args: ['get', 'pod', 'web-1', '-o', 'jsonpath={.status.containerStatuses[0].ready}'], match: '^true$', s: 300 },
      look: 'kubectl exec web-1 -- cat /data/orders.txt' },
    { task: 'emptydir', needs: ['addon:csi-hostpath'], wrong: ['kubectl exec web-1 -- cat /data/orders.txt'], do: ['kubectl exec web-1 -- cat /cache/session.txt'], look: 'kubectl exec web-1 -- cat /cache/session.txt' },
    { task: 'scale-down', needs: ['addon:csi-hostpath'], wrong: ['kubectl scale statefulset web --replicas=2'], do: ['kubectl scale statefulset web --replicas=1'] },
    { task: 'scale-up', needs: ['addon:csi-hostpath'], wrong: ['kubectl scale statefulset web --replicas=2'], do: ['kubectl scale statefulset web --replicas=3'] },
  ],
  'k8s-1.storage/lab-sts-update': [
    { task: 'partition', needs: ['addon:csi-hostpath'],
      // The partition alone, without the new image.
      wrong: [`kubectl patch statefulset web -p ${patchJson({ spec: { updateStrategy: { type: 'RollingUpdate', rollingUpdate: { partition: 2 } } } })}`],
      do: [`kubectl patch statefulset web -p ${patchJson({ spec: { updateStrategy: { type: 'RollingUpdate', rollingUpdate: { partition: 2 } } } })}`, 'kubectl set image statefulset/web web=trainer/web:1.1'] },
    { task: 'undo', needs: ['addon:csi-hostpath'], wrong: ['kubectl rollout history statefulset/web'], do: ['kubectl rollout undo statefulset/web'] },
  ],
  'k8s-1.health/lab': [
    // On the real cluster crash has no previous run until it restarted once: look again as a learner would.
    { task: 'previous', wrong: ['kubectl describe pod crash | tail -1 > crash.txt'], do: ['kubectl logs crash --previous --tail=1 > crash.txt'], look: 'kubectl logs crash --previous --tail=1 > crash.txt' },
    { task: 'ready', wrong: ['kubectl rollout restart deployment/shop'], do: [`kubectl patch deploy shop -p ${containerPatch('shop', { readinessProbe: { httpGet: { port: 80 } } })}`] },
    { task: 'oom', wrong: ['kubectl apply -f hog.yaml', 'echo 1 > exit.txt'], do: ['kubectl apply -f hog.yaml', 'echo 137 > exit.txt'] },
  ],
  'k8s-1.scaling/lab': [
    { task: 'top', needs: ['addon:metrics-server', 'metrics'], wrong: ['kubectl get pods'], do: ['kubectl top pods'], look: 'kubectl top pods' },
    { task: 'unknown', needs: ['addon:metrics-server', 'metrics'],
      // The HPA without a CPU request on the container.
      wrong: ['kubectl apply -f hpa.yaml'],
      do: ['kubectl apply -f hpa.yaml', `kubectl patch deployment web -p ${containerPatch('web', { resources: { requests: { cpu: '100m' } } })}`] },
    { task: 'load', needs: ['addon:metrics-server', 'metrics', 'cluster-cmd'],
      wrong: ['kubectl get hpa,deploy'],
      // On the company's server `cluster load` makes the pods busy for real; then the HPA needs real minutes.
      do: ['cluster load web 300m', 'kubectl get hpa web'],
      simDo: ['cluster load web 300m', 'cluster ff 2m'], look: 'kubectl get hpa,deploy', s: 600 },
  ],
  'k8s-1.helm/lab': [
    { task: 'repo', needs: ['helm'], wrong: ['helm search repo training'], do: [HELM_REPO], look: 'helm search repo training' },
    { task: 'template', needs: ['helm'], wrong: ['helm template shop training/podinfo'], do: ['helm template shop training/podinfo --set replicaCount=2'], look: 'helm template shop training/podinfo --set replicaCount=2' },
    { task: 'install', needs: ['helm'], wrong: ['helm list'], do: ['helm install shop training/podinfo --set replicaCount=2'] },
    { task: 'values-file', needs: ['helm'], wrong: ['helm get values shop'], do: ['helm upgrade shop training/podinfo -f prod.yaml'] },
    { task: 'rollback', needs: ['helm'],
      // Version 2.0 is out and its pods crash.
      wrong: ['helm upgrade shop training/podinfo -f prod.yaml --set image.tag=2.0 --wait --timeout 60s'],
      do: ['helm upgrade shop training/podinfo -f prod.yaml --set image.tag=2.0 --wait --timeout 60s', 'helm rollback shop 2'] },
  ],
  'k8s-1.helm/lab-deep': [
    { task: 'precedence', needs: ['helm'], wrong: [HELM_REPO, 'helm template shop training/podinfo -f prod.yaml'], do: ['helm template shop training/podinfo -f prod.yaml --set replicaCount=5'], look: 'helm template shop training/podinfo -f prod.yaml --set replicaCount=5' },
    { task: 'secrets', needs: ['helm'], wrong: ['helm install shop training/podinfo', 'kubectl get secrets -l owner=helm'], do: ['helm upgrade shop training/podinfo -f prod.yaml'], look: 'kubectl get secrets -l owner=helm' },
  ],
  'k8s-1.access/lab-who': [
    { task: 'mine', wrong: ['kubectl auth can-i get pods'], do: ['kubectl auth can-i --list'], look: 'kubectl auth can-i --list' },
    { task: 'dev-list', wrong: ['kubectl auth can-i --list -n prod'], do: ['kubectl auth can-i --list --as=developer -n prod'], look: 'kubectl auth can-i --list --as=developer -n prod' },
    { task: 'forbidden', wrong: ['kubectl --as=developer get pods'], do: ['kubectl --as=developer -n prod get pods'], look: 'kubectl --as=developer -n prod get pods' },
  ],
  'k8s-1.access/lab-grant': [
    { task: 'role',
      // A role without a binding gives nobody anything.
      wrong: ['kubectl create role pod-reader -n prod --verb=get,list,watch --resource=pods,pods/log'],
      do: ['kubectl create role pod-reader -n prod --verb=get,list,watch --resource=pods,pods/log', 'kubectl create rolebinding developer-pod-reader -n prod --role=pod-reader --user=developer'] },
    { task: 'verify', wrong: ['kubectl --as=developer -n prod get pods'], do: ['kubectl --as=developer -n prod get pods', 'kubectl auth can-i delete pods --as=developer -n prod'] },
  ],
  'k8s-1.access/lab-ci': [
    { task: 'sa',
      // The role granted to a user called ci-deployer, not to the account.
      wrong: ['kubectl create serviceaccount ci-deployer -n prod', 'kubectl create role deployer -n prod --verb=get,list,watch,patch --resource=deployments.apps', 'kubectl create rolebinding ci-deployer-user -n prod --role=deployer --user=ci-deployer'],
      do: ['kubectl create serviceaccount ci-deployer -n prod', 'kubectl create role deployer -n prod --verb=get,list,watch,patch --resource=deployments.apps', 'kubectl create rolebinding ci-deployer -n prod --role=deployer --serviceaccount=prod:ci-deployer'] },
    { task: 'sa-run',
      // The rollout as the account, without checking that it cannot delete.
      wrong: [`kubectl ${SA_CI} -n prod set image deployment/web web=trainer/web:1.1`],
      do: [`kubectl ${SA_CI} -n prod set image deployment/web web=trainer/web:1.1`, `kubectl ${SA_CI} -n prod rollout status deployment/web`, `kubectl auth can-i delete deployments ${SA_CI} -n prod`] },
    { task: 'pod-token',
      // The pod before its service account exists is refused.
      wrong: ['kubectl apply -f status.yaml'],
      do: ['kubectl create serviceaccount status-reader -n prod', 'kubectl create role pod-list -n prod --verb=get,list,watch --resource=pods', 'kubectl create rolebinding status-reader -n prod --role=pod-list --serviceaccount=prod:status-reader', 'kubectl apply -f status.yaml'],
      await: { args: ['-n', 'prod', 'get', 'pod', 'status-page', '-o', 'jsonpath={.status.containerStatuses[0].ready}'], match: '^true$', s: 300 },
      look: 'kubectl -n prod exec status-page -- kubectl get pods' },
  ],
  'k8s-1.access/lab-why': [
    { task: 'wrong-ns', wrong: ['kubectl get rolebindings -A'], do: ['kubectl create rolebinding developer-logs -n prod --role=log-reader --user=developer'] },
    { task: 'cluster-wide',
      // One more RoleBinding: still limited to its namespace.
      wrong: ['kubectl create rolebinding pod-watcher -n prod --clusterrole=pod-lister --serviceaccount=monitoring:pod-watcher'],
      do: ['kubectl create clusterrolebinding pod-watcher --clusterrole=pod-lister --serviceaccount=monitoring:pod-watcher'] },
  ],

  // ── final exams and the stage-3 exam (GitOps stands) ──
  'final.exam.capstone/a2-release': [
    { task: 'f-release', needs: GITOPS,
      wrong: ['kubectl -n shop set image deployment/shop web=trainer/web:1.1', 'kubectl -n shop scale deployment shop --replicas=3'],
      do: ["sed -i -e 's/trainer\\/web:1.0/trainer\\/web:1.1/' -e 's/replicas: 2/replicas: 3/' k8s/deployment.yaml", 'git commit -a -m "shop 1.1 on three replicas"', 'git push'] },
  ],
  'final.exam.capstone/a5-pin': [
    { task: 'f-pin', needs: GITOPS,
      // The tag is on the forge, but the Application still follows main.
      wrong: ['git tag v1.1', 'git push origin v1.1'],
      do: ['git tag v1.1', 'git push origin v1.1', ...applyApp({ selfHeal: true, prune: true, rev: 'v1.1' })] },
  ],
  'final.exam.capstone/b-release': [
    { task: 'f-fault', needs: GITOPS,
      // A rollback in the cluster: self-heal returns the broken release.
      wrong: ['kubectl -n shop rollout undo deployment/shop'],
      do: ['git revert --no-edit HEAD', 'git push'] },
  ],
  'final.exam.oncall/checkout': [
    { task: 'o-checkout', needs: GITOPS,
      wrong: ['kubectl -n shop set image deployment/shop web=trainer/web:1.0'],
      do: ['git revert --no-edit HEAD', 'git push'] },
  ],
  'k8s-3.exam.rebuild/shop': [
    { task: 'e-shop', needs: GITOPS,
      // An Application without automated sync does not update itself.
      wrong: applyApp({ automated: false }),
      do: applyApp({ selfHeal: true, prune: true }) },
  ],

  // ── the stage-1 exam ──
  'k8s-1.exam/deploy': [
    { task: 'x-deploy', needs: ['reach', 'dns'],
      wrong: ['kubectl -n store create deployment catalog --image=trainer/web:1.1 --replicas=3'],
      do: ['kubectl -n store expose deployment catalog --port=80'] },
  ],
  'k8s-1.exam/svc-selector': [
    { task: 'x-svc-selector', needs: ['reach', 'dns'], wrong: ['kubectl -n prod get endpointslices'], do: [`kubectl -n prod patch svc api -p ${patchJson({ spec: { selector: { app: 'api-v2' } } })}`] },
  ],
  'k8s-1.exam/svc-port': [
    { task: 'x-svc-port', needs: ['reach', 'dns'], wrong: ['kubectl -n prod get endpointslices'], do: [`kubectl -n prod patch svc api -p ${patchJson({ spec: { ports: [{ port: 80, targetPort: 80 }] } })}`] },
  ],
  'k8s-1.exam/rollback': [
    { task: 'x-rollback', wrong: ['kubectl rollout undo deployment/web --to-revision=1'], do: ['kubectl rollout undo deployment/web --to-revision=2'] },
  ],
  'k8s-1.exam/drain': [
    { task: 'x-drain', needs: ['multinode'], wrong: ['kubectl cordon worker-2'], do: ['kubectl drain worker-2 --ignore-daemonsets --force'] },
  ],
  'k8s-1.exam/dns': [
    { task: 'x-dns', needs: ['dns', 'reach'], wrong: ['kubectl -n kube-system rollout restart deployment coredns'], do: ['kubectl -n kube-system scale deployment coredns --replicas=1'] },
  ],
  'k8s-1.exam/pending': [
    { task: 'x-pending', wrong: ['kubectl -n exam describe pod report'], do: ['kubectl -n exam delete pod report', 'kubectl -n exam run report --image=trainer/web:1.0'] },
  ],
  'k8s-1.exam/config': [
    { task: 'x-config',
      wrong: ['kubectl create configmap web-config --from-literal=GREETING=Hello'],
      do: [`kubectl patch deployment web -p ${containerPatch('web', { envFrom: [{ configMapRef: { name: 'web-config' } }] })}`] },
  ],
  'k8s-1.exam/rbac': [
    { task: 'x-rbac',
      wrong: ['kubectl -n shop create role log-reader --verb=get,list,watch --resource=pods,pods/log'],
      do: ['kubectl -n shop create rolebinding developer-logs --role=log-reader --user=developer'] },
  ],
  'k8s-1.exam/sts': [
    { task: 'x-sts', needs: ['addon:csi-hostpath', 'dns'],
      // Only the headless Service.
      wrong: ['kubectl create service clusterip queue --clusterip=None'],
      do: [file('queue.yaml', statefulWeb('queue')), 'kubectl apply -f queue.yaml'],
      await: { args: ['get', 'statefulset', 'queue', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 600 } },
  ],
  'k8s-1.exam/netpol': [
    { task: 'x-netpol', needs: NETPOL,
      // A default-deny alone shuts out the shop too.
      wrong: [file('deny.yaml', DENY_PAY), 'kubectl apply -f deny.yaml'],
      do: [file('only-shop.yaml', ALLOW_SHOP_NS), 'kubectl apply -f only-shop.yaml'] },
  ],
  'k8s-1.exam/grace': [
    { task: 'x-grace', wrong: [`kubectl patch deployment web -p ${patchJson({ spec: { progressDeadlineSeconds: 5 } })}`], do: [`kubectl patch deployment web -p ${patchJson({ spec: { template: { spec: { terminationGracePeriodSeconds: 5 } } } })}`] },
  ],

  // ── the CKA-style exam ──
  'k8s-1.exam.cka/deploy': [
    { task: 'cka-deploy',
      // No tier=backend label on the pods.
      wrong: ['kubectl create namespace billing', 'kubectl -n billing create deployment invoice --image=trainer/web:1.1 --replicas=3 --port=80'],
      do: [`kubectl -n billing patch deployment invoice -p ${patchJson({ spec: { template: { metadata: { labels: { tier: 'backend' } } } } })}`] },
  ],
  'k8s-1.exam.cka/nodeport': [
    { task: 'cka-nodeport',
      wrong: ['kubectl expose deployment web --name=web-public --port=80'],
      do: [`kubectl patch svc web-public -p ${patchJson({ spec: { type: 'NodePort', ports: [{ port: 80, nodePort: 30080 }] } })}`] },
  ],
  'k8s-1.exam.cka/rolling': [
    { task: 'cka-rolling',
      // The new image with the old strategy.
      wrong: ['kubectl set image deployment/web web=trainer/web:1.1'],
      do: [`kubectl patch deployment web -p ${patchJson({ spec: { strategy: { rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } } } })}`, 'kubectl set image deployment/web web=trainer/web:1.1'] },
  ],
  'k8s-1.exam.cka/undo': [
    { task: 'cka-undo', wrong: ['kubectl rollout undo deployment/web'], do: ['kubectl rollout undo deployment/web --to-revision=1'] },
  ],
  'k8s-1.exam.cka/nodeselector': [
    { task: 'cka-nodeselector', needs: ['multinode', 'sim-addressing'],
      // The label is there, but nothing ties the pod to it.
      wrong: ['kubectl label node worker-1 disk=ssd', 'kubectl run fast --image=trainer/web:1.0'],
      do: ['kubectl delete pod fast', file('fast.yaml', FAST_POD), 'kubectl apply -f fast.yaml'] },
  ],
  'k8s-1.exam.cka/daemonset': [
    { task: 'cka-daemonset', needs: ['multinode', 'sim-addressing'],
      wrong: [file('ds.yaml', daemonSet(false)), 'kubectl apply -f ds.yaml'],
      do: [file('ds.yaml', daemonSet(true)), 'kubectl apply -f ds.yaml'] },
  ],
  'k8s-1.exam.cka/secret': [
    { task: 'cka-secret',
      wrong: ['kubectl create secret generic db-cred --from-literal=password=s3cr3t'],
      do: [`kubectl patch deployment api -p ${containerPatch('api', { env: [{ name: 'DB_PASSWORD', valueFrom: { secretKeyRef: { name: 'db-cred', key: 'password' } } }] })}`] },
  ],
  'k8s-1.exam.cka/limits': [
    { task: 'cka-limits',
      // Cutting the need instead of raising the limit.
      wrong: ['kubectl set env deployment/cache MEM_MB=200'],
      do: ['kubectl set env deployment/cache MEM_MB=300', `kubectl patch deployment cache -p ${containerPatch('cache', { resources: { limits: { memory: '512Mi' } } })}`] },
  ],
  'k8s-1.exam.cka/job': [
    { task: 'cka-job',
      wrong: ['kubectl create job report --image=trainer/job:1.0 --dry-run=client -o yaml > job.yaml'],
      do: [file('job.yaml', JOB), 'kubectl apply -f job.yaml'] },
  ],
  'k8s-1.exam.cka/probe-path': [
    { task: 'cka-probe-path', needs: ['reach', 'dns'], wrong: ['kubectl -n shop rollout restart deployment/shop'], do: [`kubectl -n shop patch deployment shop -p ${containerPatch('shop', { readinessProbe: { httpGet: { path: '/ready', port: 80 } } })}`] },
  ],
  'k8s-1.exam.cka/probe-port': [
    { task: 'cka-probe-port', needs: ['reach', 'dns'], wrong: ['kubectl -n shop rollout restart deployment/shop'], do: [`kubectl -n shop patch deployment shop -p ${containerPatch('shop', { readinessProbe: { httpGet: { path: '/ready', port: 80 } } })}`] },
  ],
  'k8s-1.exam.cka/image': [
    { task: 'cka-image', wrong: ['kubectl -n orders rollout restart deployment/orders-api'], do: ['kubectl -n orders set image deployment/orders-api orders-api=trainer/web:1.1'] },
  ],
  'k8s-1.exam.cka/ingress': [
    { task: 'cka-ingress',
      wrong: [file('ing.yaml', ingress('Exact')), 'kubectl apply -f ing.yaml'],
      do: [file('ing.yaml', ingress('Prefix')), 'kubectl apply -f ing.yaml'] },
  ],
  'k8s-1.exam.cka/startup': [
    { task: 'cka-startup', wrong: ['kubectl rollout restart deployment/catalog'], do: [`kubectl patch deployment catalog -p ${containerPatch('catalog', { startupProbe: { httpGet: { path: '/healthz', port: 80 }, periodSeconds: 5, failureThreshold: 20 } })}`] },
  ],
  'k8s-1.exam.cka/rbac': [
    { task: 'cka-rbac',
      // The role and the account, but no binding.
      wrong: ['kubectl create clusterrole deployment-clusterrole --verb=create --resource=deployments.apps,statefulsets.apps,daemonsets.apps', 'kubectl -n app-team1 create serviceaccount cicd-token'],
      do: ['kubectl -n app-team1 create rolebinding cicd-token --clusterrole=deployment-clusterrole --serviceaccount=app-team1:cicd-token'] },
  ],
  'k8s-1.exam.cka/sts': [
    { task: 'cka-sts', needs: ['addon:csi-hostpath'],
      wrong: [`kubectl patch statefulset db -p ${patchJson({ spec: { updateStrategy: { type: 'RollingUpdate', rollingUpdate: { partition: 2 } } } })}`],
      do: [`kubectl patch statefulset db -p ${patchJson({ spec: { updateStrategy: { type: 'RollingUpdate', rollingUpdate: { partition: 2 } } } })}`, 'kubectl set image statefulset/db db=trainer/web:1.1'] },
  ],
  'k8s-1.exam.cka/affinity': [
    { task: 'cka-affinity', needs: ['multinode', 'sim-addressing'],
      wrong: ['kubectl create deployment batch --image=trainer/web:1.0 --replicas=3'],
      // On a real cluster apply merges containers by name: the wrong attempt's container web would stay beside batch.
      do: ['kubectl delete deployment batch', file('batch.yaml', BATCH), 'kubectl apply -f batch.yaml'] },
  ],
  'k8s-1.exam.cka/deadline': [
    { task: 'cka-deadline',
      // The manifest is fixed, but the Job is not started.
      wrong: ["sed -i 's/^spec:$/spec:\\n  activeDeadlineSeconds: 60/' import.yaml"],
      do: [file('import.yaml', IMPORT_JOB), 'kubectl apply -f import.yaml'] },
  ],
  'k8s-1.exam.cka/history': [
    { task: 'cka-history', wrong: [`kubectl patch deployment web -p ${patchJson({ spec: { revisionHistoryLimit: 3 } })}`], do: [`kubectl patch deployment web -p ${patchJson({ spec: { revisionHistoryLimit: 2 } })}`] },
  ],

  // ── the CI exam ──
  'cicd-k8s.exam/key-missing': [
    { task: 'x-key-missing', needs: CI,
      wrong: [...pushEmpty('deploy'), 'glab variable set KUBECONFIG --protected < ~/deployer.kubeconfig', ...pushEmpty('deploy again')],
      do: [KEY_FILE, ...pushEmpty('deploy with the key')] },
  ],
  'cicd-k8s.exam/key-plain': [
    { task: 'x-key-plain', needs: CI,
      wrong: pushEmpty('deploy'),
      do: [KEY_FILE, ...pushEmpty('deploy with the key file')] },
  ],
  'cicd-k8s.exam/tag': [
    { task: 'x-tag', needs: CI,
      wrong: pushEmpty('redeploy'),
      do: [file('.gitlab-ci.yml', CI_TAG), ...push('Deploy the commit tag')] },
  ],
  'cicd-k8s.exam/gate': [
    { task: 'x-gate', needs: CI,
      wrong: [file('.gitlab-ci.yml', CI_WAIT), ...push('Wait for the rollout')],
      do: [file('.gitlab-ci.yml', CI_GOOD), BASE_2, ...push('Roll back a failed rollout, move to web 2.0')] },
  ],
  'cicd-k8s.exam/production': [
    { task: 'x-production', needs: CI,
      // Production updates by itself on every commit.
      wrong: [file('.gitlab-ci.yml', ciProduction(false)), ...push('Production after staging')],
      do: [file('.gitlab-ci.yml', ciProduction(true)), ...push('Production by a button'), 'glab ci status', 'glab ci trigger deploy_production'] },
  ],
  'cicd-k8s.exam/cause': [
    { task: 'x-cause', needs: CI,
      // The pipeline waits for the rollout but records no cause. (Recording
      // it after the rollout works too: the Deployment controller copies
      // change-cause to the current revision's ReplicaSet on every sync.)
      wrong: [file('.gitlab-ci.yml', CI_GOOD), ...push('Wait for the rollout')],
      do: [file('.gitlab-ci.yml', CI_CAUSE), ...push('Record the cause first')] },
  ],
  ...CATALOG_DEEP_M04,

  // ── Kubernetes Deep Dive, module 5 ──
  ...CATALOG_DEEP_M05,

  // ── Kubernetes Deep Dive, module 6 ──
  ...CATALOG_DEEP_M06,

  // ── Kubernetes Deep Dive, module 9 ──
  ...CATALOG_DEEP_M09,
};
