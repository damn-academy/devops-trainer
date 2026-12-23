# DevOps Trainer

English · [Русский](README.ru.md)

An interactive, bilingual (Russian and English) in-browser textbook and hands-on trainer for people entering DevOps. It is a static site: no accounts and no server; progress is kept in the browser.

What the course contains:

- **Textbook prose.** Coherent theory in which a term is never used before the lesson that introduces it. A linter checks this on every build.
- **Interactive process explainers.** Diagrams the learner drives: steps forward and back, knobs that recompute the process, "break it" switches, "what will happen?" questions and a card for every element.
- **In-browser simulators.** Linux (shell, files, processes, systemd, namespaces, cgroups), networks (routing, NAT, netfilter, DNS, HTTP, TLS), Docker, Kubernetes, Git and GitLab CI, Ansible, Terraform, Prometheus and logs, and a Kanban flow board. Terminal tasks are checked by machine state, not by the text typed. Real Linux also boots in the tab through the v86 emulator.
- **Real-VM stages.** Some exams run on the learner's own cloud machines and a kubeadm cluster; a read-only fact collector script reports machine state back to the browser.
- **Quizzes and review.** Eight quiz kinds, confidence marks and an FSRS review queue.
- **Practical exams.** Block exams, an on-call shift and a final exam, plus a career block with mock interviews.
- **Documentation ladder.** From DL1 (a doc chip) to DL5 (an exam with only the official docs), backed by an offline documentation corpus.
- **Three levels.** Beginner, intermediate and experienced, with a placement check per block.
- **Bring your own AI.** An optional tutor that uses the learner's own provider key, stored encrypted in the browser.

## Course route

The route is defined in [`web/src/core/route.ts`](web/src/core/route.ts). Per-block status is in [`web/STATUS.md`](web/STATUS.md).

| # | Block | Notes |
|---|---|---|
| F | Orientation | Beginners only; other levels close it with three questions |
| 1 | Methodology | |
| 2 | Linux | |
| 2a | Git and YAML | |
| 3 | Networks | |
| 4 | Containers | |
| 5 | CI/CD | |
| 6 | Kubernetes, stage 1 | |
| 6a | Deploying to Kubernetes from CI | |
| 7 | Kubernetes, stage 2 | Real VMs: a kubeadm cluster |
| 8 | IaC: Ansible and Terraform | |
| 9 | A cluster with Terraform and Ansible | |
| 10 | Monitoring | |
| 11 | On-call shift and final exam | One exam for every level |
| 12 | Career | |

## Emulators

Every emulator, simulator and lab environment has its own README with what it does, how it works inside, how to run it outside the course and how it is tested. Most of them can also be tried on their own in the site's Sandbox section, `https://damn.academy/en/sandbox/<id>`.

Machines and labs:

- [Real Linux in the browser (v86)](web/src/engine/v86/README.md) boots Linux in the tab and connects several machines through a virtual switch into one lab.
- [Lab host](web/src/engine/labhost/README.md) provides DHCP, DNS, HTTP, a package mirror and a Git server to the machines of the in-tab lab.
- [Lab editors profile](web/scripts/lab-editors/README.md) is the lab image with Vim, Neovim and Emacs and the in-editor agents (`dt.vim`, `dt.lua`, `dt-agent.el`) that report the editor state to the lesson checks.
- [RV64 emulator](web/src/engine/rv64/README.md) is a RISC-V machine in WebAssembly that runs Linux, containerd and kubelet in a tab.
- [kube-wasm](tools/kube-wasm/README.md) is the real Kubernetes control plane and kubectl compiled to WebAssembly.
- [Cloud in the tab](web/src/engine/cloud/README.md) is a small public cloud with a REST API, load balancers, DNS and S3-compatible storage whose VMs are v86 machines.
- [terraform-provider-lab](tools/terraform-provider-lab/README.md) is the Terraform and OpenTofu provider for that cloud.
- [Lab providers](web/src/engine/lab/README.md) define the interface through which any environment (the browser, dtlab, server-lab) runs a lesson's machine description, and the provider for the browser itself.
- [dtlab](lab/README.md) runs the course labs on the learner's own computer; the [local lab client](web/src/engine/locallab/README.md) connects the page to it.
- [server-lab](tools/server-lab/README.md) runs the labs in a company's own Kubernetes or on its Linux servers; it is installed by the [Helm chart](deploy/server-lab/README.md) and reached through the [server lab client](web/src/engine/serverlab/README.md).

Simulators:

- [Terminal](web/src/engine/terminal/README.md) simulates Linux in the browser: shell, files, processes, users and systemd, and hosts the Git, GitLab CI, Ansible, Terraform and Prometheus commands.
- [dsim](web/src/engine/dsim/README.md) simulates the Docker engine: images, layers, build cache, containers and networks.
- [kube-lite](web/src/engine/kube-lite/README.md) simulates Kubernetes: the API with watch, controllers, scheduler, RBAC, Helm and kubectl.
- [sim-net](web/src/engine/sim-net/README.md) simulates networks: routing, NAT, netfilter, DNS, HTTP and TLS between hosts.
- [flowlab](web/src/engine/flowlab/README.md) simulates the flow of work on a Kanban board.
- [Department simulator](web/src/engine/deptsim/README.md) is a text game for the business courses in which the learner leads a department and a language model plays the game master.

Learning engines:

- [Vim and Emacs keyboard shortcut trainer](web/src/engine/editor-drill/README.md) trains editor shortcuts on a physical keyboard and, on touch devices, walks through what each command does.
- [Process explainer](web/src/engine/explainer/README.md) draws processes as diagrams the learner drives.
- [Quiz engine](web/src/engine/quiz/README.md) runs the question kinds and the review queue.
- [Course trainers](web/src/engine/trainers/README.md) hold the practice widgets of the business courses (sales, PR, product, events, open source, marketing, finance and metrics) and the task document of written lessons.
- [Offline documentation](web/src/engine/docs/README.md) serves the documentation corpus used by lessons and exams.
- [AI mentor](web/src/engine/ai/README.md) is the optional tutor that uses the learner's own provider key.
- [Offline course (PWA)](web/src/engine/pwa/README.md) makes the course work without a network.
- [Learner feedback in the browser](web/src/engine/feedback/README.md) and the [feedback service](service/feedback/README.md) carry learners' messages to the authors.

## Run

Requires Node.js and npm.

```bash
cd web
npm ci
npm run dev                  # http://localhost:5173
npm test                     # vitest: unit tests and the content linter
npx playwright install chromium   # once, before the first e2e run
npm run test:e2e             # Playwright smoke tests
node scripts/fetch-v86.mjs   # download the v86 BIOS and kernel into public/v86/
```

`npm run build` writes the static site to `web/dist/`. The full command list is in [`web/README.md`](web/README.md).

## Repository layout

```
design/   design documents: 00-DESIGN is the consolidated design, 01–10 cover pedagogy, blocks, engine, platform and assessment
web/      the application (Vite + TypeScript): src/core, src/app, src/engine, src/blocks, tests, e2e, scripts
```

## Documentation

- [`design/00-DESIGN.md`](design/00-DESIGN.md) ([Russian](design/00-DESIGN.ru.md)) — the consolidated design.
- [`web/README.md`](web/README.md) — the application: commands, structure, tests.
- [`web/CONTRACTS.md`](web/CONTRACTS.md) — how blocks and engines plug in.
- [`web/STATUS.md`](web/STATUS.md) — what is done, partial and missing.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — how to run the tests, how lessons, diagrams and labs are built, and how to send a change.
- [`deploy/README.md`](deploy/README.md) and [`service/feedback/README.md`](service/feedback/README.md) — how to run the course and the feedback service yourself. The course has the same on its help page, `https://damn.academy/en/about/deploy`.

## License

[Apache-2.0](LICENSE)
