# Offline documentation

English · [Русский](README.ru.md)

The docs engine holds the offline documentation of the platform and decides how much of it a learner is shown. It collects man pages and `--help` texts from the simulated shell commands and pages that blocks register directly (such as `kubectl explain` output and snapshots of official web documentation) into one corpus. A reader panel opens a page at a reference, highlights the needed line and explains in the margin what each section of a man page is for. The documentation ladder raises the learner's independence step by step: early on, the needed line is shown right in the hint; later the learner gets only a link to the page; in an exam only the allowed corpus is open. Working without the network matters here: the course works offline, and so does its reference material.

## What it can do

- A corpus of pages split into sections with anchors, so a reference can point at a section and highlight one line. Page ids look like `man/ls.1`, `help/ls`, `explain/pod.spec` or `web/kubernetes.io/concepts/workloads/pods`; a reference may also be written as `ls(1)` or `man:ls(1)`.
- Sources (`DocSource` in `src/core/types.ts`): `man`, `help`, `kubectl-explain`, `kubernetes.io`, `docs.docker.com`, `git-help`, `docs.gitlab.com`, `docs.github.com`, `ansible-doc`, `terraform`, `prometheus.io`, `grafana.com`, `kanban-guide`, `dora.dev`, `sre-book`, `rfc`, `mdn` and any other string.
- Full-text search across pages that returns the section and the matching line, at most 60 hits.
- Rendering of a page as the text the `man` command prints in the terminal pager.
- A reader panel (a bottom sheet on a phone) in three modes: `peek` shows the referenced section with the needed line highlighted and the rest dimmed, `page` shows the whole page without highlights, and `exam` lets the learner browse and search only the allowed sources, without links outside. The reader has a search box, a link to the original page and its license line, and closes with Esc or `q`.
- Reference chips (`docChip`) and inline fragments (`docFragment`) that lessons, tasks, hints and explainer cards place next to the text. A reference whose page is not in the corpus opens its `url` in a new tab, except in an exam.
- The documentation ladder with five steps: 1 "flicker", 2 "anatomy", 3 "find the flag", 4 "forcing" and 5 "exam". The step decides which hints may be opened (H1–H5 at step 1, H1–H4 at step 2, H1–H3 at step 3, none at steps 4 and 5), what the third hint is (our text, a page fragment or only a link), whether command chips show the whole command, only its name or nothing, whether the `docref` chip is shown, and in which mode the mentor answers.

## How it works

- `corpus.ts` holds the `Corpus` class with `add`, `addCommand`, `get`, `all`, `bySource`, `findMan` and `search`, and the helpers `splitHelp` (splits `--help` text at lines like `Options:`), `renderManText`, `shortOf`, `refLabel` and `sourceOf`. `addCommand(cmd)` turns `cmd.man` into the page `man/<name>.<section>` and `cmd.help` into `help/<name>`, replacing earlier pages of the same command. `corpus` is the global instance; registering the same page id twice is an error.
- `ladder.ts` computes the step. `startStep` gives step 1 for beginners, 2 for intermediate and 3 for experienced learners. `scheduleStep` raises it by the lesson's position in its block (first, second and last third, following `design/01-andragogy.md` §11.3). `effectiveStep` applies the ceiling of early blocks for beginners (step 2 in orientation and methodology), the lesson's own step and a task override, which may offer more help but cannot remove help the lesson promised; an exam is always step 5. `hintPolicy(step)` returns the hint rules, and `shouldRecord` records only rises.
- `viewer.ts` is the reader: `openDoc(ref, options)`, `closeDoc`, `renderPage`, `docChip`, `docFragment` and the `ANATOMY` notes for the margin. Every opening is recorded as a `doc.open` event with the page, the source and how it was opened (`terminal`, `docref`, `search`, `hint`, `exam` or `glossary`), which gives the mentor and the review a trail of what the learner read.

The folder has no `module.ts`. `src/core/registry.ts` fills the corpus: it adds the `docs` pages of every module through `corpus.add` and then the man and help pages of every registered terminal command through `corpus.addCommand`. The `man` command of the simulated shell (`src/engine/terminal/commands/basic.ts`) looks pages up with `corpus.findMan`. The contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md); the design sources are [`design/09-runtime-ai-architecture.md`](../../../../design/09-runtime-ai-architecture.md) §2.6 (the corpus), [`design/08-multimedia-engine.md`](../../../../design/08-multimedia-engine.md) §4 (the reader) and [`design/01-andragogy.md`](../../../../design/01-andragogy.md) §11.3 (the ladder).

## Using it on its own

Run the site locally with `cd web && npm ci && npm run dev`, open any lesson with a terminal and run `man ls` or `ls --help`, or click a reference chip under a task. The engine has its own page in the Sandbox section: https://damn.academy/#/sandbox/docs.

A block adds pages through the `docs` field of its module, and a shell command brings its own pages through `man` and `help`:

```ts
import type { DocPage } from '../../core/types';

const page: DocPage = {
  id: 'man/flow.1', source: 'man', title: 'flow(1)',
  sections: [{ id: 'NAME', body: 'flow - drive a flowlab board from the shell' }],
};
export default defineModule({ docs: [page] });
```

A lesson or a task points at a line with a `DocRef`:

```ts
{ page: 'man/ls.1', anchor: 'OPTIONS', line: '-l', gloss: bi('…', '…') }
```

The corpus and the ladder can be used directly from TypeScript:

```ts
import { Corpus, renderManText } from '../src/engine/docs/corpus';
import { effectiveStep, hintPolicy } from '../src/engine/docs/ladder';

const c = new Corpus();
c.addCommand(someShellCommand);
console.log(renderManText(c.findMan('flow')!));
console.log(hintPolicy(effectiveStep({ level: 'beginner', block: 'linux', index: 0, count: 10 })));
```

## Tests

- `web/tests/ladder.test.ts` checks the ladder: the start by level, the gradual rise by lesson position, beginner support after a more advanced source, task overrides and exams, the hint shapes by step and recording only rises.
- `web/tests/shell.test.ts` fills the corpus from the terminal commands and checks `man` and `--help` in the simulated shell.
- `web/tests/concept-order.test.ts`, `web/tests/manifest.test.ts` and `web/tests/platform-round2.test.ts` use the corpus, the ladder and the reader while checking the registry, the manifest and earlier fixes.

```bash
cd web
npx vitest run tests/ladder.test.ts tests/shell.test.ts
```

None of these tests is gated by an environment variable.

## Contributing

The engine lives in `web/src/engine/docs`; the pages live with the commands and blocks that bring them. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
