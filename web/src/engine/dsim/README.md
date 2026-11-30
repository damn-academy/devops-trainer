# dsim: the Docker engine simulator

English · [Русский](README.ru.md)

dsim is a model of the Docker engine and the Docker CLI that runs inside the simulated Linux machine of the [terminal engine](../terminal/README.md). A learner pulls images, starts containers, builds images from a Dockerfile and brings up a Compose project with the same commands and nearly the same output as with real Docker, while the course checks the result by reading facts about containers, images, networks and volumes. The engine also holds the course registry: a small set of real-looking images whose layers and digests are computed from their contents. dsim exists so that the containers block can be taught in the browser without a Docker daemon.

## What it can do

- **The `docker` command** with Docker's flag parsing (bundled short flags such as `-dit`, `--name=x` and `--name x`, repeated flags) and the subcommands `run`, `create`, `ps`, `logs`, `exec`, `stop`, `restart`, `start`, `kill`, `rm`, `images`, `pull`, `push`, `tag`, `rmi`, `history`, `build`, `inspect`, `port`, `diff`, `top`, `update`, `events`, `version`, `info`, `network`, `volume`, `system`, `image`, `manifest`, `rename`, `wait`, `stats`, `compose`, `buildx` (`build` and `imagetools`), `builder` (`build` and `prune`), `container`, `login` and `logout`. The engine reports version `29.0.1` on `amd64` (`ENGINE_VERSION` and `HOST_ARCH` in `engine.ts`).
- **Images and the registry.** References like `nginx`, `nginx:1.30-alpine`, `registry.lab/learner/web:1.0` and `alpine@sha256:…` are parsed as Docker parses them. The course registry (`catalog.ts`) holds `hello-world`, `busybox`, `alpine`, `nginx`, `python`, `golang`, `postgres` and the course's own `trainer/api`, `trainer/web`, `trainer/logger`, `trainer/worker` and `trainer/tool` images, with their layers, configs and platforms. Files that matter for lessons (`nginx.conf`, `index.html`, `app.py`, `/etc/passwd`) are real text, and binaries are recorded by weight. Digests are computed with WebCrypto from the layer contents, so a changed file gives a new digest, as in a real registry.
- **Containers and their lifecycle:** create, start, stop with the PID 1 rule of `pid_namespaces(7)` (a program that is PID 1 and has no handler ignores `SIGTERM`, so `docker stop` waits for the grace period and kills it; `--init` forwards the signal), kill, rm, restart policies and OOM kills. Each container has a writable layer on top of the image layers, with volumes, bind mounts and tmpfs mounted over it.
- **A shell inside a container.** `docker exec -it … sh` runs the terminal engine's machine on the container's view: its file system, only the binaries the image has, its own process table and hostname. After a command, the changes go back into the upper layer, the volume or the host directory of a bind mount.
- **`docker build`** with a Dockerfile parser, stages, the build cache and BuildKit-like output. A `RUN` step runs in a container shell with "recipe" programs (`apk`, `apt-get`, `pip`, `go`, `adduser` and others) that change files and record their weight; the change set of the step becomes its layer. The cache key of a step is the SHA-256 of the parent key, the instruction text and, for `COPY` and `ADD`, the content of the copied files, so the first changed step and everything after it rebuild. `.dockerignore` patterns are honoured.
- **Docker Compose v2:** `up`, `down`, `ps`, `logs`, `config`, `exec`, `stop`, `restart` and `start`. A `compose.yaml` is treated as a written-down set of `docker run` commands plus the project's network and volumes; healthchecks and `depends_on` conditions decide the order, and `restart:` is a small local loop.
- **Networks and HTTP.** Networks have IPAM: user-defined networks take subnets from `172.18.0.0/16` upwards. `curl` on the host follows a request to a published port (DNAT to the container's address), to a container address, or from one container to another by name, with embedded DNS only on user-defined networks. The answer comes from the program model: the files under nginx's root, the JSON of the Python API.
- **`docker inspect` and `--format`.** Inspect documents use the field names of the Docker Engine API, and `--format` supports the subset of Go templates the Docker CLI uses (fields, `json`, `range`, `index`, `len`, `upper`, `lower`, `if`/`else`, the `table` prefix). Anything else is a clear error, as with the real CLI.
- **`crun`, an OCI runtime:** `spec` writes the default `config.json`, and `create`, `start`, `state`, `kill`, `delete`, `list` and `run` walk the OCI states created, running and stopped over a bundle directory with `rootfs/`.
- **Help and documentation.** `docker … --help` prints the texts of Docker CLI 29; flags the simulator does not execute are printed faint, without comment. `docs.ts` adds short offline notes of docs.docker.com pages, written in our own words with the address of the official page.

### Limits

dsim runs no real binaries. A container's main process is a model (`program.ts`): it knows a handful of programs from the course images and reads the rest from files the learner can see, such as an nginx config or a Python script. Only images from the course registry can be pulled. Layer sizes are weights, not stored bytes. `docker stop` waits in real time scaled by `timeScale` (default 0.3, in `state.ts`) and never longer than 15 seconds before scaling. `buildx` and `builder` subcommands other than those listed above print "is not simulated". `docker login` always succeeds.

## How it works

- `engine.ts` is the daemon: image references, `pull`, containers and their lifecycle, networks with IPAM and volumes. Commands parse flags and print; this file changes state.
- `state.ts` holds the daemon's state as plain JSON (images, the layer content store, containers, networks, volumes, the build cache, the registry, the event stream), so it goes into machine snapshots and into facts as it is.
- `cli.ts` is the `docker` command: flags, tables and messages of the real CLI.
- `layers.ts` models layers as sets of path entries, like the members of a tar archive, with OCI whiteouts (`.wh.<name>`, `.wh..wh..opq`); merging layers bottom-up gives what OverlayFS shows as `merged`.
- `rootfs.ts` builds the file system a container sees and sorts changes back into the upper layer, a volume, a bind mount or a tmpfs.
- `cmachine.ts` runs a terminal-engine `SimMachine` inside a container (`ContainerSession` for interactive shells).
- `program.ts` models the main process of a container; `build.ts`, `compose.ts`, `crun.ts`, `http.ts`, `inspect.ts` and `template.ts` implement the features above; `catalog.ts`, `hello.ts`, `help.ts` and `docs.ts` hold the registry, texts and pages.
- `facts.ts` provides the fact scopes `containers`, `images`, `networks`, `volumes`, `builds`, `registry`, `http` and `docker`. Field names follow `design/04-containers.md` §15.5, so the same predicates can later run against `trainer-check docker` on a real VM.
- `module.ts` registers `docker` and `crun`, the facts, the documentation and the `docker` setup hook.

The state lives in `machine.ext('docker')` of the simulated machine. The setup hook reads `TerminalSetup.ext.docker`:

```ts
{ pull?: string[]; run?: string[]; busyPorts?: number[]; ipForward?: boolean; timeScale?: number }
```

`pull` puts images into the local store, `run` executes docker command lines as root before the learner gets the prompt, `busyPorts` marks host ports as taken by other programs, `ipForward` switches the host's `ip_forward`, and `timeScale` scales the real-time wait of stops. The hook also installs, on that machine only, a `curl` that knows Docker's addresses; the global `curl` belongs to sim-net. `http.ts` exposes an `HttpRouter` at `machine.ext('http')` as the extension point through which a fuller curl can ask Docker about the addresses it owns.

### How the module plugs in

`module.ts` exports `defineModule({ commands, facts, setup, docs })`. Engine modules are discovered automatically by `src/core/registry.ts` (before block modules); the contracts are in [`web/CONTRACTS.md`](../../../CONTRACTS.md) and the types in `src/core/types.ts`. The design source is [`design/04-containers.md`](../../../../design/04-containers.md) §11.

## Using it on its own

Run the course locally from `web/`:

```sh
cd web
npm ci
npm run dev      # http://localhost:5173
```

The simulator has its own page in the site's Sandbox section: [https://damn.academy/#/sandbox/dsim](https://damn.academy/#/sandbox/dsim). The lessons of the containers block use it too.

From code, register the module's commands, facts and setup hooks next to the terminal's, then create a machine with an `ext.docker` setup. This mirrors `tests/containers-dsim.test.ts`:

```ts
import { createTerminalRegistry } from './src/engine/terminal/registry';
import { createSimMachine, stripAnsi } from './src/engine/terminal/shell';
import { ALL_COMMANDS } from './src/engine/terminal/module';
import dsim from './src/engine/dsim/module';

const registry = createTerminalRegistry();
for (const c of [...ALL_COMMANDS, ...(dsim.commands ?? [])]) registry.commands.add(c);
registry.facts.push(...(dsim.facts ?? []));
registry.setup.push(...(dsim.setup ?? []));

const m = await createSimMachine({ ext: { docker: { pull: ['nginx:1.30-alpine'], timeScale: 0 } } }, { registry });
await m.exec('docker run -d --name web -p 8080:80 nginx:1.30-alpine');
console.log(stripAnsi((await m.exec('curl -s localhost:8080')).out));
const facts = await m.facts();   // facts.containers, facts.images, facts.networks …
```

`timeScale: 0` removes the real-time waits, as the tests do. The engine's functions (`parseRef`, `pull`, `createNetwork`, `stopOutcome` in `engine.ts`; `merge`, `diff`, `makeLayer` in `layers.ts`; `parseDockerfile` and `build` in `build.ts`; `render` in `template.ts`) can also be called directly.

## Tests

Both files run with `npm test`; neither is gated by an environment variable.

- `tests/containers-dsim.test.ts`: layers and digests, containers, build, Compose and `crun`.
- `tests/containers-content.test.ts`: every explainer of the containers block recomputes for every setting, and every lab is solvable on the simulator with commands typed as a learner would.

## Contributing

The code lives in `web/src/engine/dsim/`. Before sending a change, run from `web/`:

```sh
npm run typecheck
npm test
```

Output should follow the real Docker CLI 29, so that the documentation pages the lessons point to match what the terminal prints. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the workflow.

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome. The `docker --help` texts follow the Docker CLI (Apache-2.0), and the `hello-world` output follows docker-library/hello-world (MIT).
