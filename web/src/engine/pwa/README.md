# Offline course (PWA)

English · [Русский](README.ru.md)

This engine makes the built course work without a network. At build time it writes a service worker with the exact list of the build's files, so that once the course has been opened, lessons, explainers, the simulator and the documentation open offline. It also turns the course into an installable web app, offers a new version of the course without swapping it in the middle of a lesson, and adds an **Offline** section to the settings, where the learner sees what is cached and can keep the real Linux machine (v86) for offline use. The design source is [design/09-runtime-ai-architecture.md](../../../../design/09-runtime-ai-architecture.md) §3.2.

## What it can do

- It precaches the app shell and all lessons on install: HTML, the entry script with every lesson, styles, fonts and the hashed lazy chunks.
- It keeps the v86 engine and images out of precaching and caches them on first use or when the learner presses **Keep the emulator and the kernel** in Settings, which shows the download size; **Remove from the cache** deletes them again.
- It waits with a new version until the learner presses **Update** in the "A new version of the course is available" bar or moves to another lesson.
- It shows in Settings how many files of this version are cached, the version, and how much browser storage is used out of the available quota.
- It adds `manifest.webmanifest` and `icon.svg`, so the browser can install the course as an app.

The limits are these. The service worker is registered only in production builds: in `npm run dev` the offline cache is off, and Settings says so. Browsers without Service Worker support get no offline mode. Requests to `api/`, lesson media under `media/`, and the server lab's `server-lab.json` and `server-lab-signin.html` always go to the network, so they are not available offline. Range requests are passed through to the network as well.

## How it works

| File | What it does |
|---|---|
| `vite-plugin.ts` | `pwaPlugin()`, a build-only Vite plugin: emits `manifest.webmanifest` and `icon.svg`, filters the build's files with `precacheable()`, computes the version and emits `sw.js`. |
| `sw-source.ts` | `strategyFor()`, which picks the caching strategy of a request, and `swSource()`, which generates the text of the service worker. |
| `module.ts` | Registers `sw.js` in production, offers updates, and adds the **Offline** settings section via `defineModule`. |

`pwaPlugin()` is included in `web/vite.config.ts`. During `generateBundle` it collects the build's files except source maps, `sw.js`, `.vite/`, lesson media and the optional machine packs (`v86/`, `rv64/` and the `v86`, `libv86` and `rv64` scripts and binaries in `assets/`). The version is the first 12 hexadecimal characters of a SHA-256 over the names and contents of those files, so it changes whenever the content changes. The plugin passes the version, the file list and the list of v86 scripts to `swSource()`. `strategyFor()` is a pure function, which is why it can be unit-tested; its source is inlined into the generated worker.

The generated worker uses three caches. `dt-shell-<version>` holds the precached files and is replaced when a new version activates; `dt-runtime` holds other same-scope files; `dt-v86` holds the machine files. The strategies are these:

| Strategy | Requests | Behaviour |
|---|---|---|
| `navigate` | Page navigations, the scope root, `index.html` | Network first, the cached shell when offline. |
| `precached` | `assets/` | Cache first. |
| `v86` | `v86/` and the v86 scripts and WASM | Cache first in `dt-v86`. |
| `runtime` | Everything else in the scope | Stale-while-revalidate. |
| `network` | `api/`, `media/`, `server-lab.json`, `server-lab-signin.html` | Left to the browser. |
| `skip` | Anything not `GET` or outside the scope | Left to the browser. |

The page talks to the worker through `postMessage` with the operations `status`, `cache-v86`, `drop-v86` and `skip-waiting`. When a new worker is installed while an old one controls the page, `module.ts` shows the update bar; the waiting version is also applied when the learner moves from one lesson to another, and the page reloads once the new worker takes control. The registration checks for an update every hour. The module plugs in with `defineModule` and is discovered automatically by `src/core/registry.ts`; the contract of settings sections is in [web/CONTRACTS.md](../../../CONTRACTS.md).

## Using it on its own

The offline mode is visible only in a production build:

```sh
cd web
npm ci
npm run build
npm run preview          # http://localhost:4173
```

Open the course once, then go to **Settings → Offline**: it shows the number of cached files and the version. If you then switch the browser to offline mode in its developer tools, lessons still open. `npm run build` runs `tsc --noEmit`, then `vite build`, and its `prebuild` step runs `scripts/fetch-v86.mjs --optional` and `scripts/build-learn.mjs`.

The plugin can be reused in another Vite project: `pwaPlugin()` from `vite-plugin.ts` emits the worker for any build, and `precacheable(file)` and `strategyFor(url, scope, mode, method)` show which files are precached and how each request is served. When the site is served by your own web server, `sw.js` must not be cached by the browser; the repository's nginx configuration in [deploy/](../../../../deploy/README.md) does this.

The engine has no Sandbox page of its own.

## Tests

- `web/tests/pwa-sw.test.ts` checks the routing of requests by `strategyFor()`, the precache filter `precacheable()` and the generated worker (version, file list, a working strategy function).
- `web/tests/lesson-images.test.ts` checks, among other things, that lesson media are neither precached nor cached at runtime.
- Both run with `npm test` in `web/`.

## Contributing

The code lives in `web/src/engine/pwa/`. Before sending a change, `npm run typecheck` and `npm test` in `web/` must pass. A change in the names of machine files must update `precacheable()` here and the course splitter in `lab/packaging/courses.py` together. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the rest of the rules.

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
