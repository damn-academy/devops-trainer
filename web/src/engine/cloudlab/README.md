# cloudlab: Kubernetes in 90 minutes

This engine runs the workshop lab "Kubernetes in 90 minutes: namespaces, the
reconcile loop, operators, autoscaling and GitOps" in
one browser tab. The cluster is a real Kubernetes control plane (kube.wasm:
kube-apiserver, kube-controller-manager, kube-scheduler and etcd compiled to
WebAssembly) with three nodes `srv1`–`srv3` simulated by a JavaScript
kubelet. CNCF projects around it (CloudNativePG, Flux, the metrics API and
the DuckEats app) are modules that plug into the platform through one
contract, `types.ts`. Everything is done in a terminal. The page is
`#/workshop/kubernetes-in-90-minutes/run` (the old `#/lab/cloud-90` and
`#/workshop/build-and-break-a-cloud` redirect there): the workshop shell of `engine/workshop` runs the parts, and this
engine is its stage, the right-hand side with the cluster and the terminals.

## The flow

The steps panel (`steps.ts`) starts with an introduction (page 0: what the
session teaches, the reconcile loop, the terminals, the lab commands) and
walks through eight parts. Each part has goals that tick themselves from
facts: the cluster's objects, the modules' facts and the commands typed in
the terminal. Goals with an `answer` are commands the learner builds alone:
the hint names the parts, the whole command opens on a second request.

| Part | Minutes | What the learner sees |
|---|---|---|
| A real cluster and the reconcile loop | 0–14 | The kubectl grammar, defaults filled in by the API server, scale, a deleted pod comes back, the same state from `hello.yaml` |
| Namespaces and a database operator | 14–28 | Namespaces, what an operator adds to a controller, one manifest becomes three Postgres instances, the status the operator writes |
| Your own app in the cluster | 28–38 | `app.yaml` field by field, `kubectl logs`, an order written to the database |
| The app comes from git | 38–48 | Flux adopts the running objects and reverts a manual scale: a second loop on top of the first |
| Autoscaling is a feedback loop | 48–60 | Load, metrics, the HPA, Pending pods, scale-down |
| Pull the plug | 60–68 | The primary's node powers off, a replica takes over |
| Where state lives | 68–86 | Backup, `nuke`, Flux brings the app back, point-in-time recovery brings the orders back |
| What you saw | 86–90 | A recap with the learner's own timings |

Every command in the text has a popover with each of its parts
(`explain.ts`, a dictionary of programs, verbs, kinds and flags; a test
checks that no part falls back to a generic note). Every annotated file
(`annotations.ts`) has a note for each line, found by the line's key path,
and `cat <file>` opens it in a drawer on the left. `lifecycle.ts` is a live
model of the operator's work, fed by the cluster facts.

## The contract for modules

A module exports `start<Name>Module(lab: Lab)` from `cnpg/module.ts`,
`gitops/module.ts` or `app/module.ts`. `platform.ts` finds these files with
`import.meta.glob`, so the platform builds and boots without them, and a
module that throws is reported in the bar above the terminals while the others start.

- `lab.command(name, fn, help)` adds a terminal command. The platform
  registers `node`, `nuke` and a plain `curl` first; a module can replace
  any of them by registering the same name. The help text is
  `usage  description`, separated by two spaces.
- `lab.facts(name, fn)` adds a fact provider. The steps read
  `facts.cluster` (nodes, deployments, pods, HPAs, CNPG clusters and
  backups, deleted pods), `facts.shell` (typed lines) and every module's
  provider by its name.
- `lab.serve({ namespace, service?, podLabel? }, handler)` puts a handler
  behind the in-tab network. `lab.fetch(url)` resolves `svc`,
  `svc.ns`, `svc.ns.svc` and `svc.ns.svc.cluster.local`, ClusterIPs and pod
  IPs. For a Service with a selector it picks a ready endpoint from the
  real EndpointSlices, round-robin, and calls the handler registered for
  that pod's labels (or for the service name). The request carries
  `X-Lab-Pod`, `X-Lab-Node` and `X-Lab-Pod-IP`. With no ready endpoints the
  call fails with "Connection refused"; an endpoint on a powered-off node
  fails with "Connection timed out" until the node lifecycle controller
  marks it not ready. A handler registered by service name with no Service
  object behind it is reachable as `name.namespace` (for in-tab servers such
  as git or object storage).
- `lab.apiService(group, version, handler)` serves an aggregated API from
  JavaScript. The platform creates a Service and Endpoints in `kube-system`,
  listens on the ClusterIP inside kube.wasm, terminates TLS 1.3 itself
  (`tls.ts`, WebCrypto) and speaks HTTP/1.1 (`httpserve.ts`), then creates
  the APIService and waits until it is Available. The handler must answer
  discovery at `/apis/<group>/<version>`. A long-lived response (a watch)
  sets the header `X-Lab-Stream: 1` to be sent chunked.
- `lab.clock()` is `Date.now()`.

Conventions the step texts use: the app and the database live in the
namespace `duckeats`; the CNPG cluster is `orders-db`; the app's Deployment
and Service are `duckeats`, with `/orders` taking POSTed orders; backups go
to `s3://backups/orders-db` at `http://s3.storage`. The learner's home
directory holds `hello.yaml`, `db.yaml`, `app.yaml`, `backup.yaml`,
`backup-now.yaml` and `restore.yaml`; `nuke` writes the moment just before it into
`restore.yaml`.

## Files

| File | What |
|---|---|
| `types.ts` | The contract between the platform and the modules |
| `platform.ts` | `bootLab()`: kube.wasm, nodes, the service network, APIServices, registries, module start |
| `tls.ts` | TLS 1.3 server on WebCrypto for APIService backends |
| `httpserve.ts` | HTTP/1.1 server over a byte stream |
| `commands.ts` | `node`, `nuke`, `curl`, the learner's files |
| `shell.ts` | The command interpreter: kubectl, `watch`, built-ins, pipes, module commands |
| `panes.ts` | Terminal panes with a line editor, history and pane switching |
| `steps.ts` | The introduction and the eight parts, their goals and checks |
| `explain.ts` | The parts of every command, for the popovers |
| `annotations.ts` | The line-by-line notes of the annotated files |
| `lifecycle.ts` | The live model of the operator's lifecycle |
| `stage.ts` | The stage for the workshop shell: boot, nodes bar, panes, facts |
| `widget.ts`, `module.ts`, `cloudlab.css` | The workshop definition and the widget `lab:kubernetes-in-90-minutes` |

## The terminal

One terminal at first. "+ Terminal" or Ctrl+B then c (or % or ") opens a
second and a third; Ctrl+B then 1–3 or an arrow switches, Ctrl+B then x
closes the current one. Commands typed from the text go to the terminal
focused last. There are no special watch panes: the learner watches with
real commands (`kubectl get pods -o wide -w`, `kubectl get events -w`,
`kubectl get hpa -w`, `kubectl get cluster -w`), and the terminal's header
shows "Ctrl+C: stop watching" while one runs. The bar above shows the nodes
and the latest lab message. A− and A+ change the text size for a projector.
`kubectl get -w` is emulated by polling, because kube.wasm runs one kubectl
at a time and a real watch would hold it.

## Limits

Pods run no containers: what answers on the network is the handlers the
modules register. `kubectl exec`, `logs` and `port-forward` do not reach a
pod. The state is lost on reload. A tab holds one kube.wasm, so this page
and the Cozystack sandbox cannot run in the same tab.

## Tests

`web/tests/cloudlab-platform.test.ts`: the TLS server against Node's TLS
client, the HTTP server, shell pipes and step checks always run; the
end-to-end part (boot, service routing, a JavaScript APIService behind the
real aggregator) runs with `CLOUDLAB_KUBE=<dir with kube.wasm and
wasm_exec.js>`.
