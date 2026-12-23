# DevOps Trainer — web

English · [Русский](README.ru.md)

An interactive in-browser textbook and hands-on trainer for people entering DevOps, in Russian and English. It is a static site: no accounts, no server, progress lives in the browser.

The course rests on three pillars, with practice on top:

- **Textbook.** Coherent theory where a term is never used before the lesson that introduces it. A linter enforces this on every build.
- **Process explainers.** Diagrams the learner drives. Steps go forward, back and pause. Knobs recompute the process at once, with one line saying what changed and why. "Break it" stops the process at the break. A "what will happen?" question comes before a change. Every block, arrow and label opens a card that explains it.
- **Documentation ladder.** It runs from DL1 (a doc chip) through DL2 (a page fragment with the line highlighted), DL3 (a link only) and DL4 (a task that needs something not taught, with no hints) to DL5 (an exam with only the official docs).

Each block has three levels (beginner, intermediate, experienced) and a placement check, "show what you already know". The course is not a game: there are no points, badges, streaks or leaderboards.

The design is in `../design/` (`00-DESIGN.ru.md` is the master document). The honest per-block status is in [`STATUS.ru.md`](STATUS.ru.md).

## Run

```bash
npm install
npm run dev          # http://localhost:5173 (COOP/COEP headers on)
npm run build        # tsc --noEmit + vite build → dist/
npm run preview      # serve dist/ on :4173
npm test             # vitest: unit tests + the content linter
npm run test:e2e     # Playwright smoke tests (starts Vite on :5288 itself)
npm run screenshots  # needs a dev server on :5288; writes screenshots/
npm run fetch:v86    # download the v86 BIOS and kernel into public/v86/ (also run by prebuild)
```

Playwright needs Chromium once: `npx playwright install chromium`.

## Structure

```
src/
  core/        types (the contracts), registry, router, store, i18n, markdown, linter
  app/         shell, home (route map), block page, lesson page, sections, placement, exams, review, settings
  engine/
    terminal/  tier A "Стенд": VFS, bash subset, process table, kernel model (namespaces, cgroups v2, caps), systemd, xterm widget
    explainer/ process explainer renderer: diagram, stepper, knobs, breaks, predictions, cards, label placement (tidy.ts)
    docs/      offline documentation corpus, doc viewer, documentation ladder policy
    quiz/      quiz renderer and grading, FSRS review scheduler, placement and exam scoring, rubrics
    sim-net/   simulated network: netfilter, NAT, ARP, routing, TCP, DNS hierarchy, HTTP/nginx, TLS
    dsim/      simulated Docker: CLI, images and layers, registry, build, compose, crun
    kube-lite/ simulated Kubernetes (k3s-like): API server, admission, controllers, scheduler, kubelets, kubectl, constructor
    flowlab/   Kanban flow simulator, board widget, charts, debrief
    v86/       tier B: real Linux in the browser (v86), multi-machine lab on a learning switch
    ai/        bring-your-own AI: provider settings, encrypted key store, tutor panel, mentor
    pwa/       service worker and manifest for offline use
  blocks/      content, one folder per block (see the route below); each exports a module via defineModule
  styles/      tokens (light and dark), base typography, app layout, widgets
tests/         vitest unit tests and the content linter (concept-order.test.ts)
e2e/           Playwright smoke tests
scripts/       fetch-v86.mjs, screenshots.mjs
screenshots/   desktop 1440 and phone 390, light and dark, of home, a lesson and the flagship explainers
```

Blocks and engines plug in by discovery (`import.meta.glob` in `src/core/registry.ts`); there is no shared list to edit. `CONTRACTS.md` describes how a block plugs in.

## Course route

The route is in `src/core/route.ts`. Blocks are listed in route order; a block that is not delivered yet shows as a placeholder on the map.

| # | Block | Folder | State |
|---|---|---|---|
| F | Orientation (beginners only) | methodology | placeholder |
| 1 | Methodology | methodology | delivered |
| 2 | Linux | linux | delivered |
| 2a | Git and YAML | git-cicd | delivered |
| 3 | Networks | networks | delivered |
| 4 | Containers | containers | delivered |
| 5 | CI/CD | git-cicd | delivered |
| 6 | Kubernetes, stage 1 | kubernetes | delivered |
| 7 | Kubernetes, stage 2 | kubernetes | delivered (real-machine lessons, self-check) |
| 8 | IaC: Ansible and Terraform | iac | delivered |
| 9 | A cluster from code | iac | placeholder |
| 10 | Monitoring | monitoring | delivered |
| 11 | On-call shift and final exam | career | delivered (no placement, by design) |
| 12 | Career | career | delivered |

## Implemented compared with the design

**Implemented:**
- The app shell: hash routing, RU/EN switch, light and dark themes, `prefers-reduced-motion` and calm mode, and phone layout. At 390 px no route scrolls sideways; a wide diagram scrolls inside its own frame instead.
- The content linter for concept order. It covers `uses`, glossary links and the glossary scan, and runs on every `npm test`.
- Lesson sections: text, callout, explainer, terminal lab, quiz, docs and widget. Progress is saved per section, in IndexedDB.
- Tier A simulators for Linux, network, Docker, Kubernetes, Git and GitLab CI, Ansible, Terraform and Prometheus. Every terminal task is checked by machine state, not by the text the learner typed.
- The process explainer engine, with 50+ explainers across the blocks. On mount, edge labels are placed off boxes, off other labels and off other lines. Node labels that are too long shrink or wrap. A waterfall view is available for timed processes (the URL explainer).
- Doc ladder DL1–DL5 with an offline corpus (man pages, `--help`, short copies of official pages). The ladder schedule, hint policy and "where did you look?" are in place.
- Quiz kinds: mcq, multi, order, match, fill-command, predict-output, bugfind, label. Confidence marks are recorded, and the FSRS review queue is built from them.
- Placement checks, block exams with a protocol, the on-call board, and the career widgets (vacancy reader, answer translator, drills, mock interview, pitch, CV).
- The flowlab Kanban board with scenarios, charts and a debrief.
- Tier B: v86 real Linux and a multi-machine lab page (`/<lang>/lab/multinode`).
- Bring-your-own AI tutor, with the key encrypted in IndexedDB.
- PWA offline support.

**Not implemented yet** (see `STATUS.ru.md` for the full list):
- The Orientation segment and the "A cluster from code" block (k8s-3).
- Lessons that run on v86 (`machine: 'v86'`). The engine and lab page exist, but no lesson uses them yet.
- Block exams for Networks, CI/CD, Kubernetes, IaC and Monitoring.
- The RV64 track.
- Splitting the main bundle by block. Today the main chunk is about 4.9 MB, 1.6 MB gzipped.

## Language sections and page addresses

Every language of the site is a section of its own with its own path prefix: Russian pages live under `/ru/`, English ones under `/en/`. Each page has a permanent address in every language, `https://damn.academy/<lang>/<path>`, for example `https://damn.academy/ru/lesson/linux.terminal` and `https://damn.academy/en/lesson/linux.terminal`. The address decides the language of the page; the language switch in the header opens the same page under the other prefix and remembers the choice. The bare root `https://damn.academy/` opens the reader's section: the remembered choice first (the `dt_lang` cookie), then the browser's languages, Russian by default. Adding a language means adding it to `LANGS` in `src/core/i18n.ts` with its texts and a line in each language map of `deploy/nginx.conf`; the router, the prebuilt pages and the tests follow `LANGS`.

Every page at its address shows its own preview in its language: its own title, a description from its own text, the cover of the catalog item or section it belongs to, a canonical address and `hreflang` links to the same page in every language. The build writes such a page for every route, `dist/<lang>/<path>/index.html`, as a copy of the app's `index.html` with the page's own `<head>`, so the page starts the app directly. `/ru/deep` and `/en/deep` are short addresses of Kubernetes Deep Dive (`ROUTE_ALIASES`). An address that is not prebuilt (settings, a lesson section) gets `dist/<lang>/app.html`, the app with the section's generic preview.

Old addresses keep working. The app moved from `#/<path>` routes to paths, and links of the old form are posted on social networks and sent to learners:

- `https://damn.academy/#/<path>` and `https://damn.academy/?lang=en#/<path>` open `/<lang>/<path>`; the app replaces the address on load, because a fragment never reaches the server. The language is the link's `lang`, else the remembered choice, else the browser's.
- The former share pages `/s/<slug>/` (Russian) and `/en/s/<slug>/` (English) answer with a permanent redirect to the page in their language. The slug is the route with slashes turned into dashes (`course-deep`, `time-machine-task-rollout-v1.2`), and `deploy/nginx.conf` turns it back.
- `/deep` and `/time-machine` redirect to `/ru/deep` and `/ru/time-machine`; `/w/<id>` and `/en/w/<id>` redirect to the workshop's page.

The pages are listed from the data in `src/core/share.ts`: every catalog item (hidden ones included), every block, lesson, explainer and exam, every part of a workshop, the help, the sandbox and its emulators, the lab pages, and the Time Machine with its maps, every version, every task, every stop of a task and each stop compared with the previous one. A new course or lesson gets its pages with the next build without any list to edit. `npm run build` writes the HTML and fails when two pages share a description or a preview is not in its language.

The pictures are covers: one per catalog item (profession, course, track, workshop, the Time Machine) and one per section (home, help, sandbox, labs), in each language, committed as `public/covers/<id>.ru.jpg` and `public/covers/<id>.en.jpg`. A cover is a screenshot of the item's main page with the interface in that language. A lesson of Kubernetes Deep Dive shows the course's cover, and every Time Machine page shows the Time Machine's, each with its own title and description. `npm run build:covers` takes the covers again from the built app served by `npm run preview`; `COVERS_ONLY=<part of an id>` takes only some. A new catalog item needs its two covers before the test passes. The deploy build takes no screenshots.

`tests/share-pages.test.ts` fails when a kind of route has neither pages nor a reason in `SHARE_EXCLUDED`, when a catalog item, block, lesson, explainer, exam, workshop part, emulator, lab page or Time Machine page has no page, when two pages share a description, when a catalog item or section has no cover in either language, when a page does not show its item's cover in its own language, when a preview is in the wrong language or uses the common `og-image.png`, when `deploy/nginx.conf` would not serve the pages, and when an old share page or short address would not land on its page in its language. `tests/lang-paths.test.ts` checks the router, the redirect of old `#/` links and that no rendered page links with `#/`.

## Tests

- `npm test` runs 520 unit tests. Reference solutions run against the simulators and prove that every lab task can be solved. The content linter runs over the whole build.
- `npm run test:e2e` runs 27 Playwright smoke tests:
  - open home, check the route order, switch RU/EN and the theme;
  - open every block and its first lesson;
  - run a terminal command and pass a task check;
  - drive an explainer: step, change a knob through its prediction, break it, open a card;
  - answer a quiz item;
  - drag a Kanban card;
  - run `kubectl apply` and see the pod Running;
  - check that progress persists after a reload;
  - check for no sideways scroll at phone width;
  - check that no edge label sits on a box.
