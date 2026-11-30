# Lab providers

English · [Русский](README.ru.md)

A lesson or an exam with machines says what it needs (machines with an OS class, networks with addresses and switch ports, extra disks, a cluster) and does not say what runs them. This directory defines the other half of that agreement: the provider interface that every environment implements to run such a description, and the provider for the browser itself. The same lesson can therefore run in the tab's emulator, in the local lab dtlab, in a company's Kubernetes or on its own Linux servers, and its checks read the same `dt.facts/v1` facts wherever the machines are. The full design is [`design/13-lab-contract.md`](../../../../design/13-lab-contract.md).

## What it can do

- `provider.ts` defines the types: `LabProvider` with `supports(spec)` and `start(spec, { key, fresh?, progress? })`, the `LabSession` it returns, and `LabMachine`, a machine with root `exec`, `facts(scopes)`, a terminal, `cmd.done` events and, for exams, an optional `collect()` that runs a read-only collector script.
- `ProviderId` names four environments: `browser`, `dtlab`, `kubernetes` and `byo` (the company's own servers).
- `browser.ts` exports `browserProvider`, which runs a spec's machines as v86 machines on the page's switch. Alpine machines boot the `lab-node` image and `installer` machines boot `lab-installer`; addresses, MACs, gateways, ports, memory and extra disks come from the spec. Nothing leaves the tab.
- The browser session keeps the learner's work between visits under the key `lab-<key>-<machine>` unless a fresh start is asked for (an exam attempt). It takes a snapshot of each machine after its setup, so `reset()` brings the machines back to that point.

The browser provider declines two kinds of spec, and `supports()` says why: a Kubernetes cluster of machines, which does not fit in a tab, and Ubuntu machines, because the tab runs Alpine. A machine that booted an installed system from its own disk cannot be reset from a snapshot; `reset()` then returns the machine's name instead of resetting it.

## How it works

The spec itself is `LabSpec` in `web/src/core/lab-spec.ts`, together with `specProblems()`, `needsVM()`, `wireSpec()` and the default address `10.0.0.<11+i>/24` that the browser gives machine `i` when the lesson names none. Older lesson descriptions (`RealLabProps`, `NetLabSpec`, `RealLab`) are mapped to it next to their own types, in `web/src/blocks/linux/reallab/spec.ts`, `web/src/blocks/networks/reallab/spec.ts` and `web/src/app/real/spec.ts`.

The providers live where their environment's code lives:

| Provider | File | Environment |
|---|---|---|
| `browserProvider` | `browser.ts` (here) | v86 machines through `V86Lab` (`web/src/engine/v86/lab.ts`) |
| `dtlabProvider`, `dtlabSession` | [`../locallab/provider.ts`](../locallab/README.md) | the learner's local dtlab |
| `serverProvider('kubernetes' \| 'byo', signIn)` | [`../serverlab/provider.ts`](../serverlab/README.md) | the company's server lab |

`browserProvider.start()` imports `V86Lab` lazily, creates one node per spec machine, boots them in order and reports progress (`create`, `boot`, `setup`, `ready`) for the widget's status line. A machine that is new runs the spec's `setup` lines as root; a machine restored from saved state skips them. `dispose()` saves the state and releases the emulators, and `destroy()` releases them without saving.

Facts are collected everywhere by the same scripts, `factsScript` and `labFactsScript` of `web/src/engine/v86`, so a goal never knows which environment answered. The widgets that start labs are `web/src/blocks/linux/reallab/widget.ts` and `web/src/blocks/networks/reallab/widget.ts`; they take a spec and a provider and do not ask which one it is. The exam panel `web/src/app/real/panel.ts` uses the dtlab session.

The directory has no `module.ts`: it is a library imported by blocks and pages, not a module discovered by `web/src/core/registry.ts`. The contracts of modules are in [`web/CONTRACTS.md`](../../../CONTRACTS.md).

## Using it on its own

The browser provider starts the same v86 emulator that the real-Linux sandbox page shows on its own: <https://damn.academy/#/sandbox/v86>. Locally, the course with the lab image runs after `npm ci`, `npm run fetch:v86`, `npm run build:lab-image` and `npm run dev` in `web`.

To run a description of your own from code, give a spec to a provider:

```ts
import { browserProvider } from './browser';
import type { LabSpec } from '../../core/lab-spec';

const spec: LabSpec = {
  id: 'two-machines',
  machines: [
    { name: 'web', os: 'alpine', nics: [{ network: 'lan', address: '10.0.0.11/24' }], setup: ['rc-service nginx start'] },
    { name: 'client', os: 'alpine', nics: [{ network: 'lan', address: '10.0.0.12/24' }] },
  ],
  networks: [{ name: 'lan', cidr: '10.0.0.0/24' }],
};

const why = await browserProvider.supports(spec);
if (why !== true) throw new Error(why);
const session = await browserProvider.start(spec, { key: 'demo', progress: (p) => console.log(p.phase, p.machine) });
const web = session.machine('web');
console.log(await web.exec('ip -4 addr show eth0'));
await web.mountTerminal(document.querySelector('#term')!, { rows: 16 });
```

A new environment becomes available to every lesson by implementing `LabProvider` and returning machines that collect facts with the same scripts.

## Tests

- `web/tests/lab-spec.test.ts` checks how lessons and exams map to specs: Alpine machines at the tab's addresses, which labs need more than a container, access and trunk ports, and exams on Ubuntu with a kubeadm cluster. It runs with `npm test`.
- `web/tests/serverlab.test.ts` and `web/src/engine/locallab/client.test.ts` check the server and dtlab sides of the interface; they also run with `npm test`.
- The browser provider's machines are exercised on the real emulator by `V86_LAB=1 npx vitest run tests/v86-lab-integration.test.ts` and by `npm run test:e2e:v86` (`web/e2e/real-lab.spec.ts`, switched on by `E2E_V86=1`). Both need `npm run fetch:v86` and `npm run build:lab-image` first.

## Contributing

The interface lives in `web/src/engine/lab/provider.ts` and the spec in `web/src/core/lab-spec.ts`; the Go mirror of the spec is `tools/server-lab/spec.go`, so a change to the spec must be made in both. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`, and `go test ./...` in `tools/server-lab` when the Go side changes. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
