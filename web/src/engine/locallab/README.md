# Local lab client

English · [Русский](README.ru.md)

dtlab is the course's local lab: a program on the learner's own computer that runs Ubuntu machines, kubeadm nodes and a kuberoot cluster, and serves a copy of the course next to them ([`lab/README.md`](../../../../lab/README.md)). This directory is the course page's side of it. It finds a running dtlab, maps an exam's machines to the lab's VMs, and asks dtlab to run the exam's read-only check script in a VM, so the learner gets the facts block in one click instead of copying it from a terminal. It also implements the `dtlab` provider of the [lab provider interface](../lab/README.md).

## What it can do

- `detectLab()` asks dtlab for its state and returns a `LabStatus` (profile, backend, whether the agent runs, the course, the kubeconfig and the VMs with their addresses, CPUs and memory), or `null` when no lab answers within the timeout (1.5 s by default). The course then works as it does without a lab.
- `collectFacts()` runs `trainer-check-host.sh` or `trainer-check.sh` in a named VM with the exam's nonce, machine, track and collector arguments, and returns the printed block, the same one the learner would paste. The exam page judges it with the code it already has.
- `vmForMachine()` maps an exam machine to a lab VM. When the exam names the VM, only that VM will do; otherwise a VM of the same name is taken, and failing that the `learner` VM.
- `LAB_VM_ADDR` lists the fixed addresses of the lab's VMs: `learner` 10.10.1.10, `cp-1` 10.10.1.11, `worker-1` 10.10.1.21, `worker-2` 10.10.1.22 and `kr-1` 10.10.1.30, as in `lab/internal/profile`.
- `LAB_REMOVAL` explains, in both languages, the three ways out of the lab: `dtlab down`, `dtlab destroy` and `dtlab uninstall`.
- `mayProbeLab()` decides whether the page may look for the lab without asking. On the copy that dtlab serves it may; on a hosted copy only after the learner has granted Chrome's local network access, because the probe itself makes Chrome ask.
- `dtlabProvider` and `dtlabSession()` (in `provider.ts`) present a running dtlab as a lab provider.

The dtlab provider accepts only specs whose machines are all Ubuntu; Alpine labs run in the tab or on a server. The page does not start or stop dtlab's machines, run commands in them or open terminals: the learner does that with `dtlab up` and `dtlab ssh <vm>` in their own terminal, and the session's methods for those actions throw an error that names the command. `reset()` answers with the advice to run `dtlab destroy` and `dtlab up`.

## How it works

`client.ts` talks to dtlab's HTTP API with `fetch`. The API is at the page's own origin when dtlab serves the course (`http://127.0.0.1:7788` or `http://localhost:7788`), and at `http://127.0.0.1:7788` otherwise (`labBase()`). Every call carries the header `X-DTLab: 1`, which forms and images cannot send, and dtlab answers only its own origin or an origin named with `dtlab serve --allow-origin`. Two endpoints are used:

- `GET /api/v1/status` returns the lab's state;
- `POST /api/v1/facts` takes a JSON `FactsRequest` (`vm`, `script`, `nonce`, `machine`, `track`, `args`) and returns `{ "block": "-----BEGIN TRAINER ..." }`, or `{ "error": "..." }` with an HTTP error code.

`provider.ts` wraps a `LabStatus` into a `LabSession` whose machines have only `collect()`. The design of the local lab's API is `lab/DESIGN.md` §7, and the server side is `lab/internal/agent/server.go`. The users of this code are the exam panel `web/src/app/real/panel.ts` and the lab page `web/src/app/local-lab.ts`.

The directory has no `module.ts`: it is a library imported by pages, not a module discovered by `web/src/core/registry.ts`. The contracts of modules are in [`web/CONTRACTS.md`](../../../CONTRACTS.md).

## Using it on its own

Install dtlab as [`lab/README.md`](../../../../lab/README.md) describes, then start the lab and the course it serves:

```bash
dtlab up
dtlab serve        # the course at http://127.0.0.1:7788/, the API beside it
```

On that page the exam finds the lab by itself. A copy of the course hosted elsewhere needs `dtlab serve --allow-origin https://its.host` before `dtlab up`. From code:

```ts
import { collectFacts, detectLab, vmForMachine } from './client';

const status = await detectLab();
if (status) {
  const vm = vmForMachine('app-01', status);
  if (vm) console.log(await collectFacts({ vm, nonce: 'abc123', machine: 'app-01' }));
}
```

## Tests

`web/src/engine/locallab/client.test.ts` checks the choice of the API address, the `X-DTLab` header and the facts request, the reporting of lab errors and of a missing lab, the mapping of exam machines to VMs, the removal commands and `mayProbeLab()` with each state of the permission. It runs with `npm test` in `web`. dtlab's own side is checked with `go test ./...` in `lab`.

## Contributing

The code lives in `web/src/engine/locallab`, and the API it calls lives in `lab/internal/agent`; a change to the request or the answer must be made on both sides. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`, and `go test ./...` in `lab` when the Go side changes. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
