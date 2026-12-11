# cloudlab: build and break a cloud in 90 minutes

This engine runs the workshop lab "Build and break a cloud in 90 minutes" in
one browser tab. The cluster is a real Kubernetes control plane (kube.wasm:
kube-apiserver, kube-controller-manager, kube-scheduler and etcd compiled to
WebAssembly) with three nodes `srv1`–`srv3` simulated by a JavaScript
kubelet. CNCF projects around it (CloudNativePG, Flux, the metrics API and
the DuckEats app) are modules that plug into the platform through one
contract, `types.ts`. Everything is done in a terminal. The page is
`#/workshop/build-and-break-a-cloud/run` (the old `#/lab/cloud-90` redirects
there): the workshop shell of `engine/workshop` runs the parts, and this
engine is its stage, the right-hand side with the cluster and the terminals.

## The flow

The steps panel (`steps.ts`) walks through seven parts. Each part has goals
that tick themselves from facts: the cluster's objects, the modules' facts
and the commands typed in the terminal.

| Part | Minutes | What the learner sees |
|---|---|---|
| A real cluster | 0–10 | A deleted pod comes back: Kubernetes is a reconciliation loop |
| A managed database is an operator | 10–25 | One manifest becomes three Postgres instances on three nodes |
| The app comes from git | 25–40 | Flux deploys DuckEats from an in-tab git repository and reverts a manual scale |
| Autoscaling is a feedback loop | 40–55 | Load, metrics, the HPA, Pending pods, scale-down |
| Pull the plug | 55–65 | The primary's node powers off, a replica takes over |
| Where state lives | 65–85 | Backup, `nuke`, Flux brings the app back, point-in-time recovery brings the orders back |
| What you saw | 85–90 | A recap with the learner's own timings |

## The contract for modules

A module exports `start<Name>Module(lab: Lab)` from `cnpg/module.ts`,
`gitops/module.ts` or `app/module.ts`. `platform.ts` finds these files with
`import.meta.glob`, so the platform builds and boots without them, and a
module that throws is reported in the events pane while the others start.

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
directory holds `db.yaml`, `backup.yaml`, `backup-now.yaml` and
`restore.yaml`; `nuke` writes the moment just before it into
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
| `steps.ts` | The seven parts, their goals and checks |
| `stage.ts` | The stage for the workshop shell: boot, nodes bar, panes, facts |
| `widget.ts`, `module.ts`, `cloudlab.css` | The workshop definition and the widget `lab:build-and-break-a-cloud` |

## The terminal

Three panes: the main shell, a watch pane, and the events pane with cluster
events and lab messages. The watch pane starts with every pod, its status and
its node in narrow custom columns, and switches to the `duckeats` namespace
once it exists, unless the learner runs their own command there. `watch`
cuts each line at the pane's width, as watch(1) does, so nothing wraps. Ctrl+B then an arrow key or 1–3 (or Alt+1..3) moves
between panes; Ctrl+C stops a command; A− and A+ change the text size for a
projector. `kubectl get -w` is emulated by polling, because kube.wasm runs
one kubectl at a time and a real watch would hold it.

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
