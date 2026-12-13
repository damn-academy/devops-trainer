# Learner feedback in the browser

English · [Русский](README.ru.md)

This engine is the course's side of learner feedback. It puts a **Report a problem** button on every page and a **Comment** button on lesson sections, tasks, quiz items, exam cards and diagrams, opens a short form, attaches the context of the place and the state of the live environment, masks secrets, and sends the report to the [feedback service](../../../../service/feedback/README.md) through an offline queue. It also keeps the private follow tokens with which the learner reads the author's replies on the **My messages** page, and the **Contact the author** form. Without a configured service the reports stay in the browser's queue.

## What it can do

- It opens the form from the global button, from a **Comment** button on a section, task, quiz item, exam card or diagram, or from a text selection, and records exactly which place the report is about.
- It offers optional category chips (`text`, `unclear`, `broken`, `crash`, `suggestion`, `other`), focuses the message field and folds the automatic context and terminal attachments into a collapsed details element. Ctrl/Cmd+Enter submits.
- It attaches snapshots of live environments: the simulator's changes relative to the lesson setup, the snapshotable state of kube-lite, sim-net and dsim, and for v86 the last collected facts, the console tail and the command records.
- It masks secrets in every string and shows the learner the exact JSON that will be sent.
- It keeps reports in IndexedDB and retries them with backoff until the service accepts them.
- It stores a follow token for each report, checks threads for replies and shows them on **My messages**, also offline from the cache.
- It sends messages to the author from the forms in Settings and the footer (`type: contact`).

The limits are these. Automatic masking is heuristic, so the learner must review the preview, especially free-form output and file contents. v86 reports never contain RAM or disks, and feedback never executes guest commands. Closing the browser pauses retries until the course is opened again. A failed reply on **My messages** stays in its form and must be sent again; it is not queued silently.

## How it works

| File | What it does |
|---|---|
| `ui.ts` | `mountFeedback()`: the launch, comment and selection buttons, the dialog, the toast with a link to **My messages**, and the contact form. |
| `data.ts` | The `Report` type (`dt.feedback/v1`), `sanitize`, `prepare` with the 256 KiB cap (`MAX_BYTES`), `registerFeedbackSnapshot` and `snapshots`, `selectionContext`. |
| `context.ts` | `listenFeedback()` records recent errors and terminal commands; `collectContext()` describes the route, block, lesson, section, task, quiz, exam card, diagram step, level, viewport and browser. |
| `queue.ts` | `FeedbackQueue` and `indexedQueue()`: the outgoing queue in the IndexedDB database `dt-feedback`. |
| `threads.ts` | Follow tokens in the IndexedDB database `dt-feedback-threads`, `checkThreads`, `replyTo`, unread state, and the export and import of tokens with progress. |
| `messages.ts` | The **My messages** page (`#/messages`) and the light markdown of the author's replies. |
| `vite-plugin.ts` | `feedbackPlugin()`: embeds the Git commit into the build and adds the development receiver. |

The engine is not a `defineModule` module. `src/app/shell.ts` calls `mountFeedback()` once, `src/app/content-pages.ts` serves the `#/messages` route with `messagesPage()`, and `vite.config.ts` includes `feedbackPlugin()`. Live components register their snapshots with `registerFeedbackSnapshot(el, snapshot)` and release them on disposal; today this is done by the terminal widget, the v86 component and console, and the lesson sections, terminal sections and exam page in `src/app`. Widget facts use the existing `reportFacts` callback, including cloud facts where a widget exposes them. A snapshot that does not answer within two seconds (`snapshots` in `data.ts`) is recorded as unavailable instead of blocking the form. Completed commands come from the terminal event buffer; an uncompleted v86 command is also visible in the console tail when the machine responds.

All strings pass through `maskSecrets` from the AI engine, and object fields with credential-like names are suppressed. localStorage, the AI key store, cookies and the whole progress database are never collected. When a report is larger than 256 KiB, `prepare` removes oversized attachments and leaves explicit omission markers, and then rejects a core report that is still too large. Payloads are gzip-compressed where `CompressionStream` is available.

The sent JSON is exactly the sanitized preview. A report is written to IndexedDB only when the learner presses Send, and retries keep the report ID and the exact body. Network failures, 408, 429 and 5xx responses are retried with exponential backoff that starts at two seconds and is capped at one hour (`queue.ts`); other 4xx responses keep the report without automatic retries. If browser storage fails, the form stays open. Pending uploads resume while the app is open, including after a reload, and the queue is flushed every 30 seconds and when the browser goes online.

Each new report carries a random 256-bit follow token, kept in IndexedDB separately from the outgoing queue. Progress export and import include these tokens, so exported progress files must be kept private. The **My messages** page checks threads on entry; background checks happen at most once per day per thread, failed attempts included. Cached replies remain readable offline, and replies are retried with the same ID while the form is open.

## Using it on its own

### Configuring the endpoint

A copy of the course can also set the address at run time: `feedbackUrl` in `site-config.json` next to `index.html` (`web/src/core/site-config.ts`, rendered by the Helm chart `deploy/damn-academy`) takes precedence over the build's value, and an empty string turns sending off. In production set `VITE_FEEDBACK_URL=https://feedback.example/api/feedback` at build time; the build embeds the current Git commit. Without an endpoint, reports remain in the local queue, so configure one before shipping. `VITE_AUTHOR_EMAIL` optionally adds an email link to the **Contact the author** form. Secrets must never go into `VITE_*` variables, because they end up in the page's code.

### Development receiver

```sh
cd web
npm run dev
```

The Vite development server answers `/api/feedback` itself and appends reports to `web/.feedback/reports.jsonl`. This receiver exists only in the development server, exposes no read endpoint and drops follow tokens, so it cannot provide replies; transfer short codes are kept in its memory. Delete the file after testing if it contains personal data.

For the full workflow with threads and replies, run the Go service and start Vite with `FEEDBACK_SERVICE_URL`; Vite then proxies all feedback routes to it:

```sh
FEEDBACK_SERVICE_URL=http://127.0.0.1:6111 npm run dev
```

How to start the service on that port is shown in the [service README](../../../../service/feedback/README.md#tests).

### Using it from other code

- `registerFeedbackSnapshot(el, snapshot)` from `data.ts` adds a live component's state to reports about that element and returns a function that releases it.
- Dispatching `new Event('feedback-contact')` on `window` opens the **Contact the author** form.
- Dispatching `new CustomEvent('feedback-report', { detail: { message, category, target } })` on `window` opens the **Report a problem** form with the message written in and the category chosen; the learner reads the preview and presses Send as usual. The proofreader trainers send a dispute of a score this way.
- `exportWithFeedback(progress)` and `importFeedback(progress)` from `threads.ts` add the follow tokens to a progress export and read them back.

### In the Sandbox

The feedback form has no Sandbox page of its own: the **Report a problem** button is on every page of the course.

## Tests

- `src/engine/feedback/feedback.test.ts` checks masking of nested secrets, JSON strings, shell assignments and ANSI sequences, the separation of command logs, the UTF-8 size cap, context collection, live snapshots and the offline queue.
- `src/engine/feedback/threads.test.ts` checks the export of follow tokens, the once-a-day check, unread state and token generation.
- Both run with `npm test` in `web/`.
- `e2e/feedback.spec.ts` drives the form, attachments, a private thread, an author reply, the fixed notice and the progress export against the real Go service. It is skipped unless `FEEDBACK_SERVICE_URL` is set. Set `FEEDBACK_ADMIN_TOKEN` to the service's admin token (the test default is `feedback2-test-token`) and `FEEDBACK_SCREENSHOTS` to a directory to write `form.png`, `messages.png` and `contact.png`. No VM is required, and Playwright runs with one worker:

```sh
FEEDBACK_SERVICE_URL=http://127.0.0.1:6111 E2E_PORT=6110 npx playwright test e2e/feedback.spec.ts
```

## Contributing

The code lives in `web/src/engine/feedback/`, and the server side in `service/feedback/`. Before sending a change, `npm run typecheck` and `npm test` in `web/` must pass, and a change to the report format or the API also needs `go test ./...` in `service/feedback`. The contracts of engines and widgets are in [web/CONTRACTS.md](../../../CONTRACTS.md). See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the rest of the rules.

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
