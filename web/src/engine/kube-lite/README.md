# kube-lite: the Kubernetes simulator

English · [Русский](README.ru.md)

kube-lite is a model of a Kubernetes cluster that runs in the browser, inside the simulated Linux machine of the [terminal engine](../terminal/README.md). It has an object store with watch, a small API server with defaulting and validation, controllers, a scheduler, kubelets, a cluster network with CoreDNS, kube-proxy and NetworkPolicy, and the `kubectl` and `helm` commands with the output of the real tools. A learner works with it as with a three-node k3s cluster, and the course checks the result through the `k8s` fact scope, which has the same shape for the simulator and for a real cluster. kube-lite exists so that the Kubernetes block can be taught without a cluster, while the same checks also judge the learner's own cluster on the real stage.

## What it can do

- **The control plane.** The store keeps objects with a `resourceVersion` from one monotonic counter, a change log and watch subscribers; optimistic locking gives a real `Conflict` on a stale write. The API server creates, applies, replaces, patches and deletes objects with mutating admission (defaults that make `kubectl get -o yaml` look as on a real cluster) and validation messages in the format of kube-apiserver (`The Deployment "web" is invalid: spec.selector: Required value`).
- **Controllers** as level-triggered reconcile loops: each one reads the desired state, compares it with what exists and makes one step towards it, so a missed change costs nothing. Deployments, ReplicaSets, DaemonSets, Jobs, StatefulSets, Services and EndpointSlices, the PV binder and the HPA controller are covered; the PV binder and the HPA controller run only while kube-controller-manager runs.
- **The scheduler** filters, scores and binds with the real plugin names and the real `FailedScheduling` message, for example `0/3 nodes are available: 1 node(s) had untolerated taint {k: v}, 2 Insufficient memory.`
- **Kubelets**, one per node: each renews its Lease every 10 s, reports the node condition, pulls images (an unknown tag gives `ErrImagePull` and then `ImagePullBackOff`), runs probes, restarts crashing containers with `CrashLoopBackOff` (10 s doubling to 300 s), kills a container with `OOMKilled` at its memory limit and terminates pods gracefully. Kubelets write only pod status and events, through the API.
- **The network:** pod IPs from the node `podCIDR`, ClusterIPs from `10.43.0.0/16`, CoreDNS as the `kube-dns` Service at `10.43.0.10`, kube-proxy as a table of DNAT rules (printed in the real `iptables-save` format with the real chain-name hashes), and NetworkPolicy evaluated as kube-router does. A request from a pod walks the ladder a learner debugs: DNS, Service, EndpointSlice, pod, NetworkPolicy.
- **Resource types:** Pod, Service, Endpoints, EndpointSlice, ConfigMap, Secret, Namespace, Node, Event, Lease, ServiceAccount, Deployment, ReplicaSet, DaemonSet, StatefulSet, ControllerRevision, Job, HorizontalPodAutoscaler, Ingress, IngressClass, NetworkPolicy, PersistentVolume, PersistentVolumeClaim, StorageClass, CSIDriver, CustomResourceDefinition, the four RBAC kinds and the self-subject review kinds. Custom resources from a CRD are added at runtime.
- **The images** of the course registry are described as behaviour, not bytes (`images.ts`): what a container from `trainer/web`, `trainer/client`, `trainer/hog`, `trainer/job`, `busybox`, `nginx`, `redis` or one of the add-on images does on a node. A tag that is not listed does not exist in the registry.
- **`kubectl`** with the subcommands `get`, `describe`, `apply`, `create`, `run`, `expose`, `scale`, `delete`, `logs`, `exec`, `rollout`, `set`, `label`, `annotate`, `patch`, `explain`, `config`, `wait`, `cordon`, `uncordon`, `drain`, `taint`, `events`, `version`, `top`, `edit`, `auth`, `cluster-info`, `api-resources` and `api-versions`. Output follows kubectl v1.37: table columns for each kind with `-o wide`, `-o yaml|json|name`, JSONPath and custom columns, and the `describe` layout with Events at the bottom. A flag that exists in kubectl but is not modelled gets a trainer line instead of "unknown flag", and a resource the training cluster lacks gets the real "the server doesn't have a resource type" plus a trainer line. `kubectl exec` runs the tools of the image (for `trainer/client`: `curl`, `nslookup`, `dig`, `nc`, `ss`) over the pod's view: its environment, `/etc/resolv.conf` with the cluster search list, mounted ConfigMaps and Secrets and the service account files.
- **`kubectl explain` and `--help`.** Field descriptions are condensed from the Kubernetes v1.37 OpenAPI schema, and every field path becomes a page `explain/<kind>.<path>` of the offline documentation. `--help` texts follow kubectl v1.37. `docs.ts` holds excerpts of kubernetes.io pages for v1.37 with links to the originals.
- **`cluster`**, the trainer's own control panel, which says that it is not part of Kubernetes: `status`, `ff DURATION` (fast-forward virtual time), `power off|on NODE`, `stop|start COMPONENT [NODE]` (etcd, kube-apiserver, kube-scheduler, kube-controller-manager, kube-proxy, coredns, cni; kubelet and containerd take a node), `iptables [NODE]`, `ip addr|route [NODE]`, `open URL` (a port-forward opened like a browser), `etcd [PREFIX]`, `timeline [N]`, `curl` from a computer on the office network `192.168.56.0/24`, `git push|rm|log` against the team's Git repository and `load DEPLOYMENT CPU`.
- **Add-ons** (`addons.ts`), installed the way they are in life, as a namespace, CRDs, workloads and a Service. Each controller works only while its pod runs: remove the add-on and the objects it served stay in the API, but nobody acts on them, so the symptom is the real one.
  - `metallb` gives Services of type LoadBalancer an EXTERNAL-IP from `192.168.56.240`–`192.168.56.250` and answers ARP on the office network.
  - `traefik` routes HTTP by host and path for Gateway API (Gateway, HTTPRoute) and Ingress, with TLS from Secrets.
  - `csi-hostpath` adds the StorageClass and the CSI provisioner, so a PVC gets a PV.
  - `cert-manager` turns a Certificate into a Secret of type `kubernetes.io/tls` signed by the office CA.
  - `metrics-server` provides the Metrics API for `kubectl top` and the HPA controller.
  - `flux` runs source-controller and kustomize-controller: the cluster follows the Git repository and drift is reverted.
  - `prometheus`, `node-exporter` and `kube-state-metrics` provide scrape targets and alerts.
- **A kubeadm cluster** of a given version instead of the default k3s one, and Cilium's kube-proxy replacement (`proxyReplacement`), both through the setup.
- **Widgets** registered by the module (`ui/`): "Kubernetes from blocks" (`k8s.constructor`, the layered cluster constructor with its scenarios), the controller lab (`k8s.controller-lab`, where the learner writes `reconcile(obj, k)` and the trainer runs it against a live cluster), the real-stage check (`k8s.real-check`), the cost screen of paid-resource lessons (`k8s.cost`), self-check by pasted output (`k8s.output-check`) and an optional real cluster on the kube-wasm control plane (`k8s.real-cluster`).

The version reported is `v1.37.1+k3s1` (`K8S_VERSION` in `cluster.ts`), and the default nodes are `cp-1`, `worker-1` and `worker-2`.

### API identities and RBAC

`apiClient(cluster, identity(user, groups))` is the authorization boundary for
external requests. Its methods authorize reads and writes before calling the
trusted store/apiserver. Controllers retain the trusted `Cluster`, so a user's
permissions do not restrict reconciliation. Consumers adding an API entry point
must use this client, not the internal `get/list/put` methods.

Supported resources: ServiceAccount, Role, ClusterRole, RoleBinding and
ClusterRoleBinding. Rules match API groups, resource/subresource names, verbs,
`resourceNames`, wildcard rules and User/Group/ServiceAccount subjects. RoleBindings
are namespace-scoped, including references to ClusterRoles. ClusterRoleBindings
apply cluster-wide. Roles cannot be escalated and bindings cannot grant privileges
the caller lacks without `escalate`/`bind`. A binding's roleRef is immutable.

The bootstrap ClusterRoles are `cluster-admin`, `admin`, `edit`, `view` (for this
simulator's resource set). The default administrator belongs to `system:masters`.
Kubeconfig also contains `developer` and `deployer` contexts; neither gets global
permissions. A setup with an explicit existing `namespace` creates a visible
`training-deployer` Role/RoleBinding in the selected namespace and other non-system
namespaces provisioned by the scenario, for the deployment identity
used by CI lessons. It allows deployment/service writes and workload reads, not
Secret access, node administration, RBAC writes or access to subsequently created namespaces. Set
`ext.k8s.trainingDeployer: false` to disable this preset for RBAC exercises.

Commands:

- `kubectl --as=developer [--as-group=team] get|describe|apply|create|patch|delete ...`
- `kubectl auth can-i VERB RESOURCE[/NAME] [-n NS | -A] [--subresource=log]`
- `kubectl auth can-i --list [--as=USER] [-n NS]`
- `kubectl create role|clusterrole NAME --verb=get,list --resource=pods,pods/log [--resource-name=NAME]`
- `kubectl create rolebinding|clusterrolebinding NAME --role=NAME|--clusterrole=NAME --user=USER|--group=GROUP|--serviceaccount=NS:NAME`
- `kubectl create serviceaccount NAME`; get/describe/YAML/JSON for all RBAC kinds.

For example, an unbound user receives:

```text
Error from server (Forbidden): pods is forbidden: User "developer" cannot list resource "pods" in API group "" in the namespace "prod"
```

Pod-mounted simulator tokens identify the pod's actual ServiceAccount and UID.
`automountServiceAccountToken: false` is respected. In-pod kubectl supports get,
auth can-i, apply/create from a mounted manifest, and delete. In-pod curl accepts
`Authorization: Bearer ...` against the Kubernetes API for GET requests, including
`sh -c 'curl -k -H "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/serviceaccount/token)" https://kubernetes.default.svc/api/v1/namespaces/default/pods'`.
The tokens are intentionally simulator-only, not cryptographic Kubernetes tokens.

### Identity, admission and audit

Module 7 of Kubernetes Deep Dive (access, identity, admission) runs on the
simulator with the API server's own texts. The transcripts in
`tests/fixtures/kube-wasm-m07`, recorded on kube-apiserver 1.37 (kube.wasm),
are replayed by `tests/kube-lite-m07.test.ts`, which compares every line.

Credentials (`authn.ts`). kubectl authenticates the kubeconfig's user before
any request. A ServiceAccount token from `kubectl create token NAME
[--duration=10m] [--audience=…] [-o yaml]` is a signed JWT with the account's
UID: it stops working when it expires or the account is deleted, even if an
account of the same name comes back. A client certificate comes from a
CertificateSigningRequest: `kubectl certificate approve|deny NAME`, and the
signer controller of the controller manager issues the certificate for
`kubernetes.io/kube-apiserver-client`; the private key in the kubeconfig must
match it. An unknown token or a certificate the cluster did not sign gives
`error: You must be logged in to the server (Unauthorized)`.
`kubectl config set-cluster` and `set-credentials` write the kubeconfig
(`--embed-certs` embeds the files), and `kubectl auth whoami [-o yaml]` shows
the user, UID, groups and the credential's id. `--as` and `--as-group`
impersonate as before; `base64` (encode, `-d`) is a shell command.

Admission (`admit.ts`, `policy.ts`, `psa.ts`, `cel.ts`). Every create,
update, patch and apply, including `--dry-run=server` and the pods that
controllers create, goes through the chain in kube-apiserver's order: the
built-in defaults, MutatingAdmissionPolicy, mutating webhooks, schema
validation, Pod Security admission, ValidatingAdmissionPolicy, validating
webhooks. Policies run a subset of CEL (macros, optionals, strings, lists,
maps, `Object{}` and JSONPatch values) with the API server's compile and
evaluation errors; binding actions Deny, Warn and Audit, `reason`,
`messageExpression`, `matchConditions`, `variables` and `failurePolicy` work.
`kubectl scale` goes through the `scale` subresource, so a rule on
`deployments` does not see it. Webhooks are matched like the real ones but
nothing answers them: a matching webhook fails with `service "x" not found`
or `connection refused`, and its `failurePolicy` decides. Pod Security reads
the namespace labels `pod-security.kubernetes.io/{enforce,warn,audit}` and
runs the baseline and restricted checks in the API server's order: enforce
refuses a pod, workloads and `warn` get warnings, relabelling a namespace
warns about the pods already in it. A refused pod of a controller becomes a
`FailedCreate` event of its ReplicaSet.

Audit (`audit.ts`). Every request of the learner's kubectl is written as a
JSON audit event in kube-apiserver's shape: the user, the impersonated user,
the RBAC reason, `pod-security.kubernetes.io/*` and
`validation.policy.admission.k8s.io/validation_failure` annotations.
`cluster audit` prints the changes and refusals of the log, one event per
line; on the cluster in the browser tab it reads kube-apiserver's own log
from the moment the exercise took the cluster.

### StatefulSets

The controller creates ordinal pod names with hostname/subdomain and the
`statefulset.kubernetes.io/pod-name`, `apps.kubernetes.io/pod-index` and
`controller-revision-hash` labels. OrderedReady gates startup on readiness and
scales down from the highest ordinal, waiting for termination. Parallel creates
or terminates replicas together. Rolling updates replace the highest ordinal
first and wait for readiness before proceeding; partition and OnDelete are
supported. ControllerRevisions persist template history in the object store.

A headless Service with a matching selector exposes
`db-0.db.default.svc.cluster.local`. PVC templates become `data-db-0`, etc., use the
existing PV binder/CSI controller, and remain after scale-down/deletion. Install
`csi-hostpath` and use `csi-hostpath-sc` (or provide static PVs) to bind claims.

Commands include get/describe, scale, set image, and
`kubectl rollout status|history|undo statefulset/NAME`, with timeout/watch,
revision/to-revision and partition-aware status. Example columns:

```text
NAME  READY  AGE
db    3/3    90s

REVISION  CHANGE-CAUSE
1         <none>
2         <none>
```

### Helm training charts

The `helm` command is registered by this module. Repositories are in-memory aliases
for the bundled `nginx-web`, `postgres-like`, and `podinfo` charts, version 1.0.0.
The stateful chart uses the trainer web image as a database-shaped workload; it
is not a PostgreSQL implementation. Renderers merge chart defaults, ordered YAML
`-f` files and dotted `--set` overrides. Values include replicaCount, image,
service, resources, env, and (for postgres-like) persistence. Renderers are
precomputed TypeScript, not a general Go-template interpreter.

Supported commands:

```sh
helm repo add training https://charts.example.test
helm repo update
helm repo list
helm search repo [QUERY]
helm show values training/nginx-web
helm template web training/nginx-web -f values.yaml --set replicaCount=3
helm lint training/nginx-web
helm install web training/nginx-web [-n NS --create-namespace] [--wait --timeout=5m]
helm upgrade web training/nginx-web --install --set replicaCount=4
helm list [-A]
helm status web
helm get values web [--all]
helm get manifest web
helm history web
helm rollback web 1
helm uninstall web [--keep-history]
```

`--reuse-values` is supported on upgrade. Foreign resources cannot be adopted
silently. Validation errors are reported as `Error: UPGRADE FAILED: ...` before
workload mutation; a wait timeout records a failed release. Successful upgrades
supersede the old revision; rollback creates a new revision. Release records are
Secrets named `sh.helm.release.v1.web.v1`, type `helm.sh/release.v1`, with Helm owner,
name, status and version labels. The simulator payload is base64 JSON, not Helm's
compressed wire encoding. Repositories, releases and authorization decisions
survive cluster snapshots. Helm's shell adapter honors the selected kubeconfig
user and namespace.

Output columns:

```text
NAME  NAMESPACE  REVISION  UPDATED  STATUS  CHART  APP VERSION
REVISION  UPDATED  STATUS  CHART  APP VERSION  DESCRIPTION
```

### Scheduling, priority and disruption

The scheduler runs the default profile's filters in upstream order
(NodeUnschedulable, TaintToleration, NodeAffinity, NodePorts, NodeResourcesFit,
PodTopologySpread, InterPodAffinity) and prints the real FailedScheduling
reasons, including `node(s) didn't match pod affinity rules`, `node(s) didn't
match pod anti-affinity rules`, `node(s) didn't satisfy existing pods
anti-affinity rules` and `node(s) didn't match pod topology spread constraints
(missing required label)`. Scoring uses the weighted plugins normalised to
0-100 (TaintToleration 3, NodeAffinity 2, PodTopologySpread 2, InterPodAffinity 2,
NodeResourcesFit, BalancedAllocation and ImageLocality 1), so preferred node
affinity, `PreferNoSchedule`, preferred pod (anti-)affinity and `ScheduleAnyway`
change where a pod lands. Pending pods are taken by priority.

PriorityClass (`pc`, cluster-scoped) ships with `system-cluster-critical` and
`system-node-critical`. The Priority admission plugin fills `spec.priority`,
rejects an unknown class with `no PriorityClass with name X was found` (a
ReplicaSet then shows `FailedCreate`) and refuses a hand-written priority.
Preemption picks victims on the node the upstream ordering prefers, spares pods
whose eviction would break a PodDisruptionBudget first, marks victims with the
`DisruptionTarget` condition (`PreemptionByScheduler`) and a `Preempted` event,
and puts `status.nominatedNodeName` on the preemptor; `get pods -o wide` shows it
under NOMINATED NODE.

PodDisruptionBudget (`pdb`, policy/v1) is kept by a disruption controller that
fills expectedPods, currentHealthy, desiredHealthy, disruptionsAllowed,
disruptedPods and the `DisruptionAllowed` condition. The eviction API answers
429 `Cannot evict pod as it would violate the pod's disruption budget.`, 500 for
a pod under two budgets, and honours `unhealthyPodEvictionPolicy`. `kubectl
drain` evicts through it and retries every 5 s of virtual time, printing the
real retry line; without `--timeout` it stops after 5 virtual minutes with a
`(trainer)` note, with `--timeout` it fails with `global timeout reached`.

```sh
kubectl create priorityclass high --value=1000 [--global-default] [--preemption-policy=Never]
kubectl create pdb web-pdb --selector=app=web --min-available=2
kubectl drain worker-1 --ignore-daemonsets --delete-emptydir-data [--timeout=60s]
```

### CronJobs, Jobs and node-pressure eviction

CronJob (`cj`, batch/v1) reads robfig cron syntax with names, steps, descriptors
and `@every`, plus `timeZone`. The controller creates Jobs named
`<cronjob>-<minutes since epoch>`, applies `concurrencyPolicy`, `suspend`,
`startingDeadlineSeconds` and the history limits (3 succeeded, 1 failed), and
records SuccessfulCreate, SawCompletedJob, SuccessfulDelete, JobAlreadyActive
and MissSchedule. `kubectl create cronjob NAME --image=I --schedule=S -- CMD`
and `kubectl create job NAME --from=cronjob/X` (annotation
`cronjob.kubernetes.io/instantiate: manual`) work. Jobs support
`completionMode: Indexed` (index annotation and label, `JOB_COMPLETION_INDEX`,
`completedIndexes`), work-queue Jobs without `completions`, and
`podFailurePolicy` with `FailJob` and `Ignore`.

Every kubelet tracks `memory.available` as node memory minus about 720Mi of
system use minus container working sets. Below the 100Mi hard threshold the node
reports `MemoryPressure`, gets the `node.kubernetes.io/memory-pressure:NoSchedule`
taint and an `EvictionThresholdMet` event, and the kubelet evicts one pod every
10 s in upstream order (usage over requests, then priority, then overshoot).
The evicted pod stays Failed with reason Evicted and the real message; its
controller replaces it. The condition clears 5 minutes after the last time the
threshold was met. A container over its own memory limit is still OOMKilled.

### Limits

RBAC aggregation and non-resource URL authorization are not implemented. Bootstrap
roles cover simulated resources, not Kubernetes' entire discovery surface. The
simulator does not verify external kubeconfig certificates or cryptographic tokens;
context usernames represent authenticated training identities. In-pod CLI/API
support is a smaller subset than host kubectl. Arbitrary HTTP API writes, token
expiry/rotation and admission webhooks are not simulated.

StatefulSet `minReadySeconds`, revision-history pruning, maxUnavailable feature-gate
behavior, PVC auto-deletion retention policies and real data replication are not
implemented. Claims are always retained. Validation extends the existing
handwritten Kubernetes schema/defaulting model; this is not a complete OpenAPI
conformance implementation.

Helm does not download repositories, load arbitrary chart directories, evaluate
Go templates/hooks/dependencies, or implement atomic transactions. CLI tables keep
the real column order but timestamps/padding are simplified. Helm --wait uses
simulated workload readiness, not the full upstream readiness suite.

Containers run no real code: their behaviour comes from the image table in `images.ts`.

References: [kubectl auth can-i](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i/),
[Helm 3 lifecycle](https://helm.sh/docs/v3/intro/using_helm/).

## How it works

`cluster.ts` holds `Cluster`, the model of the control plane: the store, the API server and the loop. Time is virtual. `advance(ms)` moves the clock forward one second at a time and runs the controllers, the scheduler and the kubelets on every tick until nothing changes; `syncReal()` lets real seconds pass as virtual ones, at most a minute at a time. Every piece of state is plain JSON, so the cluster is `Snapshotable`, and "reset this screen" and saved progress work without special code.

The other files:

- `admission.ts`: defaults and validation; `kinds.ts`: the resource types and their kubectl names; `manifests.ts`: multi-document YAML, JSON and `kind: List`, with kubectl's parse errors.
- `controllers.ts`, `statefulset.ts`, `scheduler.ts`, `kubelet.ts`, `network.ts`, `addons.ts`: the components described above.
- `rbac.ts`: identities, rule matching, `apiClient` and the bootstrap roles; `pod-api.ts`: the in-pod API and the simulator's service account tokens.
- `helm.ts`: the chart renderers, the release lifecycle and the `helm` command.
- `kubectl/`: `index.ts` (the command and `runKubectl`), `args.ts` (cobra/pflag-like flag parsing that recognises real flags kube-lite does not model), `printers.ts`, `describe.ts`, `explain.ts`, `help.ts` and `podshell.ts` (what `kubectl exec` runs).
- `trainer-cmd.ts`: the `cluster` panel.
- `state.ts`: the cluster attached to a machine (`machine.ext('k8s')`), the kubeconfig at `~/.kube/config` and the `k8s` setup hook.
- `facts.ts`: the `k8s` fact scope; `checkblob.ts`: decoding the block printed by `trainer-check.sh` on a real cluster into the same facts.
- `sandbox.ts`: running learner-written controller code. The code never gets a live client: for each reconcile call it receives a JSON snapshot of the objects it may read and returns actions (create, update, delete) that the trainer validates and sends to the API server with the controller's narrow permissions. In the browser the call runs in a dedicated Worker built from a Blob, which removes `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `indexedDB`, `caches`, `navigator`, `BroadcastChannel` and nested Workers from its global scope and prototype chain before the code is evaluated. Each call has a 200 ms budget (`SandboxRunner`), and a worker that does not answer in time is terminated.
- `ui/`: the widgets.
- `module.ts`: registers `kubectl`, `helm` and `cluster`, the `k8s` fact scope, the `k8s` setup hook, the documentation pages and the widgets.

### Setup

`TerminalSetup.ext.k8s` (`K8sSetup` in `state.ts`) accepts `nodes`, `components`, `controlPlaneTaint`, `manifests` (YAML applied before the prompt), `kubectl` (commands run as the cluster admin), `settle` (virtual time after the manifests, 30 s by default), `namespace`, `trainingDeployer`, `contexts` (extra kubeconfig contexts), `after` (power, component and kubelet changes for "the cluster you are given is broken"), `bare` (start without CoreDNS), `addons`, `proxyReplacement`, `kubeadmVersion` and `seed`.

### Lesson facts

`clusterFacts(c)` / `facts.k8s` returns `objects`, `pods`, `nodes`, `deployments`, `services`, `components`, the change `timeline` and, on the simulator only, `reach` (an HTTP probe from every pod named `client` to every Service), in the same shape as the facts decoded from a real cluster, so one predicate checks both:

```text
k8s.objects[kind=Deployment][metadata.name=web].status.readyReplicas>=3
k8s.pods[ns=shop][ready=true]#>=3
k8s.nodes[ready=true]#>=3
```

It also adds:

- `rbac.objects`: ServiceAccounts and all four RBAC kinds;
  `rbac.decisions`: user/groups, verb, resource, API group, namespace, name, allowed.
- `statefulsets`: namespace/name, replicas/ready, current/update revisions,
  ordinal pod names/readiness/PVC references, plus retained PVC names/phases/volumes.
- `helm.releases`: latest record per namespace/name;
  `helm.revisions`: all retained records with values, manifests and status.

The `objects` fact includes every kind, Helm Secrets among them.

### How the module plugs in

`module.ts` exports `defineModule({ commands, facts, setup, docs, widgets })`. Engine modules are discovered automatically by `src/core/registry.ts` (before block modules); the contracts are in [`web/CONTRACTS.md`](../../../CONTRACTS.md) and the types in `src/core/types.ts`. The design source is [`design/05-kubernetes.md`](../../../../design/05-kubernetes.md) §5.

## Using it on its own

Run the course locally from `web/`:

```sh
cd web
npm ci
npm run dev      # http://localhost:5173
```

The simulator has its own page in the site's Sandbox section, [https://damn.academy/#/sandbox/kube-lite](https://damn.academy/#/sandbox/kube-lite), and it runs in every Kubernetes lesson, for example `http://localhost:5173/#/lesson/k8s-1.first-pod`.

From code there are two levels. A machine with `kubectl` follows the pattern of `tests/kubernetes-kube-lite.test.ts`:

```ts
import { createTerminalRegistry } from './src/engine/terminal/registry';
import { createSimMachine, stripAnsi } from './src/engine/terminal/shell';
import { ALL_COMMANDS } from './src/engine/terminal/module';
import kubeModule from './src/engine/kube-lite/module';
import { k8sState } from './src/engine/kube-lite/state';

const reg = createTerminalRegistry();
for (const c of [...ALL_COMMANDS, ...(kubeModule.commands ?? [])]) reg.commands.add(c);
reg.facts.push(...(kubeModule.facts ?? []));
reg.setup.push(...(kubeModule.setup ?? []));

const m = await createSimMachine({ ext: { k8s: { nodes: ['cp-1', 'worker-1'] } } }, { registry: reg });
await m.exec('kubectl create deployment web --image=trainer/web:1.0 --replicas=3');
k8sState(m).cluster!.advance(30_000);            // let 30 virtual seconds pass
console.log(stripAnsi((await m.exec('kubectl get pods')).out));
const facts = await m.facts();                   // facts.k8s.pods, facts.k8s.objects …
```

The cluster can also be used without a machine, as in `tests/kube-lite-depth.test.ts`: `new Cluster({ nodes: ['a'] })`, then `create`, `apply`, `patch`, `delete`, `get`, `list`, `advance`, `snapshot` and `restore`, with `apiClient(cluster, identity('developer'))` from `rbac.ts` for requests that must pass authorization, `runHelm(cluster, argv, readFile)` for Helm and `clusterFacts(cluster)` for facts.

The real-stage check script that produces the same facts on a real cluster is `web/public/check/trainer-check.sh`.

## Tests

All of these run with `npm test`; none of them is gated by an environment variable. `tests/kubernetes-realcheck.test.ts` and `tests/kubernetes-exams.test.ts` run `trainer-check.sh` through `bash` with a stub `kubectl` on `PATH`, so they need `bash`.

- `tests/kubernetes-kube-lite.test.ts`: utilities (hashes, quantities, ages) and the cluster: store, controllers, scheduler, kubelets, network, kubectl output.
- `tests/kube-lite-depth.test.ts`: the RBAC API boundary and CLI, StatefulSet reconciliation, the Helm release lifecycle, authorization and rollout failure cases.
- `tests/kube-lite-fidelity.test.ts`: lesson fidelity regressions.
- `tests/kube-lite-m07.test.ts`, `tests/kube-lite-cel.test.ts`, `tests/kube-lite-real-reset.test.ts`: module 7 replayed against the recordings of kube-apiserver 1.37, the CEL subset, and the real cluster's reset of admission objects and Pod Security labels.
- `tests/kubernetes-addons.test.ts`: every add-on works only while it is installed and its pod runs, and every constructor scenario shows its real symptom.
- `tests/kubernetes-access-storage-helm.test.ts`, `tests/kubernetes-content.test.ts`, `tests/kubernetes-beginner-solutions.test.ts`, `tests/kubernetes-round2.test.ts`, `tests/kubernetes-w4.test.ts`, `tests/kubernetes-exams.test.ts`: every Kubernetes task is false at the start and passes after its reference solution.
- `tests/kubernetes-realcheck.test.ts`: `trainer-check.sh` and the decoding of its block.
- `tests/k8s-code-engine.test.ts`, `tests/git-cicd-a7.test.ts`, `tests/monitoring-round2.test.ts`, `tests/career-round2.test.ts`, `tests/platform-round2.test.ts`: other blocks that run on kube-lite.
- `e2e/smoke.spec.ts` (`npm run test:e2e`, Playwright): `kubectl apply -f pod.yaml` in `#/lesson/k8s-1.first-pod` creates a running pod.

## Contributing

The code lives in `web/src/engine/kube-lite/`. Before sending a change, run from `web/`:

```sh
npm run typecheck
npm test
```

Output and error messages should follow kubectl v1.37 and kube-apiserver, so that what a learner reads here is recognisable on a real cluster. A new API entry point must go through `apiClient`. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the workflow.

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome. The `kubectl explain` and `--help` texts are condensed from kubernetes/kubernetes and kubernetes/kubectl (Apache-2.0); the kubernetes.io excerpts are from kubernetes/website (CC BY 4.0, © The Kubernetes Authors).
