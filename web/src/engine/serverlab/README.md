# Server lab client

English · [Русский](README.ru.md)

A company can run the course's practice machines on its own Kubernetes or on its own Linux servers by installing the server lab ([`tools/server-lab`](../../../../tools/server-lab/README.md), deployed with the Helm chart [`deploy/server-lab`](../../../../deploy/server-lab/README.md)). This directory is the course page's side of it: it learns from the site whether there is a server lab, signs the learner in, asks the lab for a space with the machines of a lesson, opens terminals into them and collects facts for checks with the same scripts the browser's machines use. To a lesson, a machine on the company's server looks the same as a machine in the tab. The design is [`design/12-server-lab.md`](../../../../design/12-server-lab.md), and the provider interface it implements is described in [`../lab`](../lab/README.md).

## What it can do

- `serverLabConfig()` reads `server-lab.json` next to the site's `index.html`: the lab's `url`, the sign-in method `auth` (`invite` or `oidc`) and an optional `name` shown on the run choice. Without a `url` it returns `null`, and nothing here runs. The copy of the course in this repository ships `web/public/server-lab.json` as `{}`, so the server lab is off by default.
- Two ways of signing in are supported. With invitations, a link carries the token once as `lab-invite` (in the query or in the hash route); `labToken()` keeps it in the browser's `localStorage` under `dt.serverlab.token` and removes it from the address bar, so that it is not shared with a screenshot. With the company's SSO, `oidcSignIn()` opens the lab's `/auth/login` in a window and waits up to five minutes for `server-lab-signin.html` of the course to store the lab's session. `signInServerLab()` draws both choices in a lesson's status line.
- `ServerLab` calls the lab's API: `whoami()`, `space()`, `get()`, `remove()`, `ready()`, `exec()`, `console()` and `terminalURL()`.
- `serverProvider('kubernetes' | 'byo', signIn)` is the lab provider for the lab's Kubernetes and for the company's registered servers.
- `ServerMachine` is a machine of a space with root `exec`, facts in `dt.facts/v1`, prompt tracking and `cmd.done` events. An installer machine is judged by its console once it has booted the installed system from its disk, as in the browser.
- `ServerCluster` (`cluster.ts`) is the third engine of the Kubernetes lesson terminals, next to the simulator and the real cluster in the tab: "On the company's server". The learner's space (key `k8s/kuberoot`) has a kuberoot node `kr-1`, named `kuberoot-000001` as the tab names its first node, and a `learner` machine; the terminal stays the lesson's own shell, and its `kubectl`, `helm`, `kubectl port-forward` and the trainer's `cluster open`, `cluster curl` and `cluster load` run for real on `learner` against the node. facts.k8s are read with the tab's bridge (`kube-lite/real-facts.ts`) plus Helm's releases, so one check judges all three engines.
- `addons.ts` is what the server's cluster adds to kuberoot so that the lessons find there what the simulator has: a NetworkPolicy agent (`lab-netpol` from `tools/server-lab/netpol`, since kuberoot's kernel has no NFQUEUE, which the usual agents need), the CSI hostpath driver with the class `csi-hostpath-sc`, and Traefik with the Gateway API for exercises that ask for it.
- `forge.ts`, `ci.ts` and `gitops.ts` give an exercise what the CI and GitOps lessons need beyond the cluster, through `ServerCluster.provide()` once the terminal's simulated machine exists. The terminal keeps the simulator's Git and forge (pipelines, variables, `glab`), and `ServerForge` carries every push to the space's training forge (`https://forge.edu`, the media pod), writing the commits as Git writes them; their ids differ from the simulator's, so it keeps both names and Argo CD's revisions are read back in the simulator's. `ServerRunner` runs each pipeline job on the learner machine as a shell executor would: a fresh clone of the commit from the forge, the job's variables as the whole environment, File variables as files, and `docker` (`docker.sh`) that builds the Dockerfile's base plus its `COPY` without a container engine and pushes it to `registry.forge.edu`, from which the node pulls it. `ServerGitops` installs Argo CD's core install once, points its repository server at the forge, applies the scenario's Applications and asks Argo CD to look again after every push; a reset removes the Applications and stops Argo CD until an exercise needs it again. A scenario's deployer key (`K8sSetup.deployerKey`) becomes a real token of the ServiceAccount deployer, and images it names (`K8sSetup.images`) are put into the space's registry before its manifests are applied.
- `mountServerConsole()` is the learner's terminal: xterm.js joined to a shell on the machine by a WebSocket through the lab's gateway. When the shell ends or the connection drops, it opens a new shell, waiting 0.5 s, then twice as long each time, up to 10 s.

On registered servers (`byo`) the provider declines a Kubernetes cluster and installer machines: both run in the lab's Kubernetes. The machines on a server are not reset to the state after setup; `reset()` says to close the space and start it again.

## How it works

- `client.ts` holds the configuration, the token and the `ServerLab` class. Every call sends `Authorization: Bearer <token>`; the WebSocket of the terminal, which cannot set headers, carries the token as `access_token` in the address. The endpoints are `GET /api/v1/whoami`, `POST /api/v1/spaces` with `{ key, spec, provider }`, `GET` and `DELETE /api/v1/spaces/{id}`, `POST /api/v1/spaces/{id}/exec` with `{ machine, cmd, stdin?, timeout? }`, `GET /api/v1/spaces/{id}/console?machine=` and the WebSocket `GET /api/v1/spaces/{id}/terminal?machine=`. `ready()` polls the space every 2 seconds and gives up after 10 minutes. A `401` from `whoami` means the token is no longer accepted, and the learner is asked to sign in again.
- `provider.ts` creates the space for the spec under the lesson's key (an exam attempt gets a fresh key), waits until it is ready, and runs each machine's `setup` lines once. The file `/etc/dt/setup-done` on the machine marks that the setup has run, so a returning learner finds the machines as they left them.
- `machine.ts` collects facts with `factsScript` and `labFactsScript` and parses them with the parsers of `web/src/engine/v86` (`protocol.ts`, `lab-facts.ts`). The script's own shell prints its pid first, so that it and its children are hidden from the learner's process list. A command run through `exec` starts in the learner's current directory, taken from the prompt marker.
- `console.ts` sends keystrokes as binary frames and the terminal size as a text frame `{"cols":..,"rows":..}`; a text frame from the lab reports the end of the session or an error.
- `signin.ts` is the small sign-in form shown in a lesson.
- `cluster.ts` reaches the cluster only through `exec` on `learner`. A kubectl line carries the files it names (written under `/var/lib/dt-k8s/work`, relative paths as typed) and runs with the learner's kubeconfig `/root/.kube/dt-learner`, which has the tab's contexts and users (`developer` and `deployer` impersonate those names over the admin's credentials). Every learner call runs with `-v=6`; its `"Response"` lines (verb, URL, status) become the authorization decisions the tab reads from its audit log, for the user of `--as` or of the context; `auth can-i` counts as the decision it asked about, and a `kubectl get` run inside a pod by `kubectl exec` as that pod's service account. The trainer's own calls use the admin's `/root/.kube/config`. Taking the cluster over resets it as the tab does (`kube-lite/real-reset.ts`), keeping kuberoot's own package namespaces; the first start applies the base add-ons before the cluster's baseline is taken.

The users of this code are the lesson widgets `web/src/blocks/linux/reallab/widget.ts` and `web/src/blocks/networks/reallab/widget.ts`, the exam page `web/src/app/real/server.ts` the Kubernetes check `web/src/engine/kube-lite/ui/real-check-server.ts` and the lesson terminal `web/src/app/terminal-section.ts` with `web/src/app/real-engine.ts`. The directory has no `module.ts`: it is a library, not a module discovered by `web/src/core/registry.ts`. The contracts of modules are in [`web/CONTRACTS.md`](../../../CONTRACTS.md).

## Using it on its own

The server lab's sandbox page in the course is <https://damn.academy/#/sandbox/serverlab>. On your own copy of the course, install the chart as [`deploy/server-lab/README.md`](../../../../deploy/server-lab/README.md) describes and mount the `server-lab.json` it renders next to `index.html`, for example:

```json
{ "url": "https://lab.example.com", "auth": "oidc", "name": "Acme's servers" }
```

Lessons with machines then offer "Run on the company's server". From code:

```ts
import { connectServerLab } from './client';

const c = await connectServerLab();
if ('error' in c) throw new Error(c.error); // 'none', 'token' or the lab's message
const space = await c.lab.space('demo', { id: 'demo', machines: [{ name: 'web', os: 'alpine' }] });
const ready = await c.lab.ready(space.id);
console.log(await c.lab.exec(ready.id, 'web', 'uname -a'));
```

## Tests

`web/tests/serverlab-forge.test.ts` checks that the forge's objects are valid Git objects real Git reads back, the mapping of their ids, and that a push reaches the environment's forge before the pipeline, whose jobs go to its runner. `web/tests/serverlab-cluster.test.ts` checks how kubectl's requests become decisions, the learner's kubeconfig and which tasks run on the server. `web/scripts/k8s-sweep.mjs` with `ENGINES=server` runs every Kubernetes task against a real lab; its last run is in [`design/reviews/serverlab-k8s-sweep.md`](../../../../design/reviews/serverlab-k8s-sweep.md). `web/tests/serverlab.test.ts` checks that a server machine collects facts with the v86 script and hides its own service shell, that prompt markers become command records and `cmd.done` events, and that the server-side capture tap reads pcap records in pieces. It runs with `npm test` in `web`. The gateway's side is checked with `go test ./...` in `tools/server-lab`.

## Contributing

The code lives in `web/src/engine/serverlab`, and the API it calls lives in `tools/server-lab`; the lab spec it sends is `web/src/core/lab-spec.ts`, mirrored in `tools/server-lab/spec.go`. A change to the API or the spec must be made on both sides. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`, and `go test ./...` in `tools/server-lab` when the Go side changes. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
