# Learner feedback service

English · [Русский](README.ru.md)

This is the server that receives learners' messages from the course: reports about a problem in a lesson, messages to the author, and the short codes that carry progress from one device to another. It stores them, gives the author an admin page to sort and answer them, lets each learner read the replies to their own reports, and can notify the author on GitHub or Telegram. It is a single Go binary with SQLite by default and optional Postgres, and no container is required for local development. The browser side of the same feature is described in [web/src/engine/feedback](../../web/src/engine/feedback/README.md).

## What it can do

- It accepts `dt.feedback/v1` reports and contact messages over `POST /api/feedback`, optionally gzip-compressed, and treats the report ID as an idempotency key, so retrying never creates a second row or notice.
- It gives the author an admin page at `/admin` with filters, statuses, tags, notes, merging, replies and export to JSON or JSONL.
- On a self-hosted install it exports the course reports for the course author without learners' contacts or operator data, and on the author's install it imports such a file.
- It lets the learner who sent a report read its public status and the author's replies, and answer them, by a private follow token.
- On request it sends a notice about a new report to GitHub issues or a Telegram chat, and a reply notification to the learner by email or Telegram.
- It optionally exposes public hints: an aggregate count of open reports for a place in the course.
- It stores encrypted progress for short transfer links and returns the bytes by code for seven days.

The limits are these. Rate limits are kept in memory per process and reset on restart. Notices and notifications are best-effort with no retry, and the database remains the authoritative record. The service never deletes reports by itself, so retention is the operator's decision. With SQLite it must run as a single replica.

## How it works

| File | What it holds |
|---|---|
| `main.go` | The report schema and validation, the rate limiter, the database (`openDB`), the HTTP routes, `/admin` with its filters and export, and `main` with the configuration. |
| `thread.go`, `admin_thread.go` | Follow threads: the learner's read and reply route, merging, and the author's replies from the admin page. |
| `forward.go` | Optional notices about new reports to GitHub issues and Telegram. |
| `notify.go` | Optional reply notifications to the learner by email (SMTP with STARTTLS) or Telegram. |
| `hints.go` | Optional public hints with aggregate counters. |
| `transfer.go` | Short codes for progress transfer. |
| `migrate.go` | Versioned schema migrations, applied on start. |
| `share.go` | `/admin/share`, the export for the course author, and `/admin/import`, which loads such an export on another install. |
| `backup.go` | `/admin/backup`, `/admin/schema` and the `backup` and `restore` commands (to a directory or an S3-compatible bucket). |
| `Dockerfile`, `kubernetes.yaml` | A container image and a Kubernetes example (PersistentVolumeClaim, one-replica Deployment with `Recreate`). |

The HTTP routes are:

| Route | Purpose |
|---|---|
| `POST /api/feedback` | Accepts a report or a contact message. |
| `GET`, `POST /api/feedback/{id}?token=...` | Reads the thread of one report or adds a learner reply. |
| `GET`, `POST /api/feedback/hint` | Public hints, when `PUBLIC_HINTS=1`. |
| `POST /api/feedback/transfer`, `GET /api/feedback/transfer/{id}` | Progress transfer short codes. |
| `/admin`, `/admin/export` | The admin page and the export. |
| `GET /admin/share`, `POST /admin/import` | The export for the course author and its import on another install (admin auth; the import also needs the CSRF field). |
| `/admin/backup`, `/admin/schema` | A consistent copy of the SQLite database, and the schema version of the database and of the build (admin auth). |
| `/healthz` | Checks database connectivity. |

**Receiving reports.** Both compressed and decompressed bodies are capped at 256 KiB (`maxSize` in `main.go`). The honeypot field `website` must be empty. By default twenty reports per client address per hour are allowed, with bounded in-memory buckets. The service uses the socket peer and does not trust forwarded headers, so at an ingress a client-IP rate limit must be added there; otherwise all clients share the proxy's bucket. CORS rejects browser origins that are not listed in `ALLOWED_ORIGINS`.

**The admin page.** Filters are `block`, `lesson`, `category`, `status`, `from` and `to` (ISO dates `YYYY-MM-DD`, UTC). Statuses are `new`, `triaged`, `fixed`, `wontfix` and `duplicate`. The dedup hint groups reports about the same place and category without deleting or merging them. Tags are free text, and notes are appended with timestamps. Forms use a CSRF token, and the page HTML-escapes all report content. Admin lists separate course reports from contact messages. `/admin/export` exports the filtered set as JSON, and `format=jsonl` switches it to JSONL; each item includes the report, status, tags, notes, receipt time and dedup hint.

**Reports for the course author.** On a self-hosted install learners' reports reach that install's operator, so the course author never learns about the mistakes they found in the course text. The link «Выгрузить для автора курса / Export for the course author» on `/admin` (`GET /admin/share`, with the same filters as the page) downloads a `dt.feedback-share/v1` file that the operator can attach to an issue at https://github.com/damn-academy/devops-trainer/issues/new. It holds only course reports, never contact messages, and the file header names the install (`INSTANCE_NAME`, optional), its build (`BUILD_ID`), the export time and the number of reports. Each report keeps its ID, time, category, message, dedup hint, the course context (`build`, `route`, `block`, `lesson`, `section`, `task`, `quiz`, `examCard`, `explainer`, `step`, `language`, `level`, `device`), the lesson text the learner selected (`selection.text` and `selection.sentence`), the browser family instead of the user agent, and the course's own JavaScript errors (message, script path without the host, line). It drops the contact, the follow token, the operator's status, tags, notes and replies, the viewport, the terminal transcript and the lab environment snapshot, since a learner's commands may name their machines and files; the names of dropped attachments are listed in `omitted`, so the author knows a transcript existed and can ask for it in the issue. The learner's message itself is passed as written, so the operator should read the file before sending it.

On the author's install, the form «Загрузить выгрузку другой установки / Import another install's export» on `/admin` (`POST /admin/import`, multipart with the fields `csrf` and `file`, at most 5 MB) checks the whole file before storing anything and rejects an unknown schema, unknown fields and invalid reports. Imported reports become ordinary course reports with the status `new`, the tag `imported:<instance>` (or the build when the instance has no name) and `importedFrom` and `originalId` in the context. Their IDs are derived from the instance name and the original ID, so importing the same file again adds nothing, and the page reports how many were added and how many were already there. They have no follow token, so no learner thread exists for them and no notice is sent.

**Threads and contacts.** The thread tables are created automatically next to the existing feedback, and old reports remain available to administrators. New clients send `type: report|contact` and a cryptographically random 64-hex-character `followToken`. The service stores only its SHA-256 hash, and the payload, admin exports and notices never contain the token. `GET /api/feedback/{id}?token=...` returns only that thread's public status, fixed build and date and the replies, never attachments, contact details or private admin notes. A POST to the same URL adds `{"id":"unique-reply-id","message":"..."}` idempotently. Merged reports inherit the main thread's status and the author's replies, while learner replies remain private to their original author. Merges reject cycles and the mixing of contacts with reports. The author's reply form supports plain text, **bold** and inline code on the learner's page. `BUILD_ID` prefills the optional fixed-build field with the release identifier, and the fixed date is recorded when the administrator marks a report fixed.

**Notices to the author.** When both `GITHUB_REPO` and `GITHUB_TOKEN`, or both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, are set, a new report produces a notice that carries only the report ID, category and lesson, never the message, contact or dumps. Delivery has a ten-second timeout (`forward.go`) and no retry. Failures are logged without credentials.

**Notifications to the learner.** They are sent only when the administrator selects «Уведомить» on a reply. Email needs `SMTP_ADDR=host:port` and `SMTP_FROM`, optionally `SMTP_USER` and `SMTP_PASSWORD`; STARTTLS with certificate validation is mandatory. Telegram needs `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CONTACTS`, a JSON object such as `{"@learner":"123456789"}`. The learner must start the bot first, because Telegram does not allow a bot to open a private conversation by username alone. This contact mapping is separate from `TELEGRAM_CHAT_ID`, which receives the author's notices about new reports. A failed notification never discards the stored reply and is logged without the address, message, bot credential or follow token.

**Public hints.** With `PUBLIC_HINTS=1`, `GET /api/feedback/hint` with the place keys (`route`, `section`, `task`, `quiz`, `examCard`, `explainer`, `step`) returns only an open-report flag and an aggregate count, and a POST increments that count without storing personal data. The counters are rate limited and approximate: they do not count unique people.

**Progress transfer short codes.** When a learner's transfer link is too long for a messenger or a QR code, the course offers a short one. The browser packs the progress, encrypts it with AES-GCM under a fresh random key and sends only the ciphertext. `POST /api/feedback/transfer` with `Content-Type: application/octet-stream` and at most 256 KiB returns `201 {"id":"<10 characters>","expires":"<RFC 3339>"}`, and `GET /api/feedback/transfer/{id}` returns the same bytes, or 404 once the code has expired. The key travels only in the link fragment (`#/p/<id>.<key>`), which browsers never send to a server, so the service cannot read the progress. Codes live for seven days (`transferTTL`) and may be read more than once. Each upload first deletes expired rows from the `transfers` table, which `openDB` creates next to the others. Uploads are limited per address (`TRANSFER_LIMIT_PER_HOUR`), downloads share the thread limit, and at most 50 000 live codes are kept (`transferMaxRows`); further uploads get 503 until old codes expire. The routes sit under `/api/feedback`, so an existing Ingress needs no change.

**Certificates of completion.** When a learner finishes a course or a profession, the browser sends `POST /api/feedback/cert` with `{"product","name","lang","completed":"YYYY-MM-DD","lessons","exams"}`. The service takes the title of the product from the site's catalog (`CERT_CATALOG_URL`, cached for ten minutes) and refuses unknown products, signs the record with an Ed25519 key it creates on first use and keeps in the `cert_keys` table, stores it in `certificates` and returns `201 {"id","url"}`. `GET /cert/{id}` is the page anyone opens to check the certificate; it shows whether the signature checks out and lets the learner download a PNG, print a PDF and add the certificate to LinkedIn. `GET /api/feedback/cert/{id}` returns the signed JSON and `GET /api/feedback/cert/key` the public key. Issuing is limited per address (`CERT_LIMIT_PER_HOUR`). The page lives at `/cert`, so the Ingress needs that path next to `/api/feedback` and `/admin`.

## Using it on its own

### Running locally

```sh
cd service/feedback
GOFLAGS=-p=2 go test ./...
GOFLAGS=-p=2 go build -o /tmp/dt-feedback .
ADMIN_TOKEN='choose-a-long-random-value' ALLOWED_ORIGINS=http://localhost:6100 /tmp/dt-feedback
```

The service listens on `127.0.0.1:6101`. Open `/admin` with HTTP Basic username `token` and your `ADMIN_TOKEN` as the password, or configure `ADMIN_USER` and `ADMIN_PASSWORD` instead. Scripts can use `Authorization: Bearer $ADMIN_TOKEN`. Tokens in URLs are deliberately unsupported. Use HTTPS outside localhost.

```sh
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  'http://127.0.0.1:6101/admin/export?block=linux&status=new&format=jsonl' > linux-feedback.jsonl
```

### Connecting the course

Build the course with `VITE_FEEDBACK_URL=https://feedback.example/api/feedback`. Without an address, reports stay in the browser's local queue. The Vite development server has a local JSONL receiver by default that writes to `web/.feedback/reports.jsonl`. To test the real service, either set `VITE_FEEDBACK_URL=http://localhost:6101/api/feedback` when starting Vite, or start Vite with `FEEDBACK_SERVICE_URL=http://127.0.0.1:6101`, and the development server will proxy all feedback routes to it. In both cases `ALLOWED_ORIGINS` must contain the origin Vite runs on, such as `http://localhost:5173`. Never put admin, GitHub, SMTP or Telegram tokens in `VITE_*` variables, because those end up in the page's code.

### Configuration

| Variable | Meaning |
|---|---|
| `ADDR` | Bind address, default `127.0.0.1:6101` |
| `DATABASE_URL` | SQLite filename (default `feedback.sqlite`) or a `postgres://...` DSN |
| `ALLOWED_ORIGINS` | Comma-separated exact course origins; no wildcard |
| `ADMIN_TOKEN` | Admin bearer token; also the Basic password for username `token` |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Alternative Basic credentials |
| `REPORT_LIMIT_PER_HOUR` | Reports per client address per hour, default 20 |
| `FOLLOW_LIMIT_PER_HOUR` | Thread reads, replies and transfer downloads per client address per hour, default 240 |
| `TRANSFER_LIMIT_PER_HOUR` | Progress transfer uploads per client address per hour, default 30 |
| `CERT_LIMIT_PER_HOUR` | Certificates issued per client address per hour, default 10 |
| `CERT_CATALOG_URL` | The site's `catalog-courses.json`; certificates take their titles from it, and without it none are issued |
| `CERT_LINKEDIN_ORG_ID` | The id of the install's LinkedIn page, named as the issuer when a learner adds a certificate to LinkedIn; without it the issuer is the name "damn.academy" |
| `GITHUB_REPO`, `GITHUB_TOKEN` | Issue notices, only when both are set; a fine-grained token with issue write access |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Telegram notices to the author, only when both are set |
| `TELEGRAM_CONTACTS` | JSON map from a learner's Telegram contact to a chat ID, for reply notifications |
| `SMTP_ADDR`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD` | Email reply notifications |
| `BUILD_ID` | Release identifier that prefills the fixed-build field, default `development` |
| `PUBLIC_HINTS` | `1` turns on public hints |
| `INSTANCE_NAME` | Optional name of the install in the export for the course author, e.g. its host; letters, digits, `.`, `_` and `-` are kept |

### Operations and privacy

Apply the provided `Dockerfile` and `kubernetes.yaml` only after choosing hosting, registry, TLS, storage and credentials; the image listens on `:6101` and keeps its database at `/data/feedback.sqlite`. SQLite requires one replica and a persistent writable `/data`, so use Postgres for shared storage. Back up SQLite with its online backup API, or stop the service and copy the database together with its WAL files; Postgres uses ordinary database backup tooling. Configure retention and deletion according to the owner's policy. Anyone with admin access can read contact details and attachments, so keep that circle small. The browser masks known secrets and previews the exact payload, while server-side clients are responsible for sanitizing their own submissions. Do not log query strings or request bodies at the reverse proxy, particularly for the thread route; the application itself emits no request access log. HTTPS is required in production. SIGINT and SIGTERM stop the HTTP server gracefully.

**Schema migrations.** The schema is versioned in the table `schema_migrations`. On start the service applies the migrations of `migrate.go` it has not applied yet, forward only, each in a transaction with the row that records it; version 1 adopts a database made before versioning as it is. Before migrating a SQLite database that holds data it writes `<file>.before-v<N>` next to it with `VACUUM INTO`. A database at a version newer than the build is refused, and the service exits with a message saying so. A change to the schema is a new migration at the end of the list, never an edit of a released one, with a test in `migrate_test.go`.

**Backups.** `feedback backup --source http://feedback:6101 --to <dir|s3://bucket/prefix> --keep 14` (with `ADMIN_TOKEN`) fetches `/admin/backup`, checks that the copy opens and passes `PRAGMA integrity_check`, stores it as `feedback-<time>.sqlite` and removes copies beyond `--keep`. `feedback restore --from <dir|file|s3://…> --to /data/feedback.sqlite` writes the newest (or the named) copy with the service stopped; `--if-empty` does nothing when a database exists, `--force` moves an existing one aside. S3 settings come from `S3_ENDPOINT`, `S3_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` (Signature V4, path-style). The Helm chart [deploy/damn-academy](../../deploy/damn-academy/README.md) runs both. `feedback version` prints the build and schema versions.

### In the Sandbox

The service is a backend and has no Sandbox page; the feedback form it serves is available on every page of the course.

## Tests

- `go vet ./...` and `go test ./...` in `service/feedback` run in CI (`.github/workflows/checks.yml`). `main_test.go` covers validation, the rate limiter, `envLimit`, dedup, receiving and the admin export; `thread_test.go` covers thread privacy, merging, replies, contacts, the follow limit, public hints and the safe markdown of replies; `transfer_test.go` covers the transfer round trip, expiry, rejections, the rate limit and IDs; `share_test.go` checks that the export for the author carries no contact, token, notes, tags, replies, transcript or full user agent, and that the import requires auth and CSRF, rejects bad and oversized files and adds nothing on a repeated import. No images, containers or VMs need to run.
- `web/e2e/feedback.spec.ts` drives the real course against this service in a browser. It is skipped unless `FEEDBACK_SERVICE_URL` is set; the admin token defaults to `feedback2-test-token` (`FEEDBACK_ADMIN_TOKEN` overrides it), and `FEEDBACK_SCREENSHOTS` names a directory for `form.png`, `messages.png` and `contact.png`:

```sh
cd service/feedback
ADDR=127.0.0.1:6111 ADMIN_TOKEN=feedback2-test-token ALLOWED_ORIGINS=http://localhost:6110 \
  DATABASE_URL=/tmp/feedback-e2e.sqlite go run .
# in another terminal
cd web
FEEDBACK_SERVICE_URL=http://127.0.0.1:6111 E2E_PORT=6110 npx playwright test e2e/feedback.spec.ts
```

## Contributing

The code lives in `service/feedback/`. Before sending a change, `go vet ./...` and `go test ./...` must pass there; a change to the API also needs the browser side in `web/src/engine/feedback` checked with `npm run typecheck` and `npm test` in `web/`. See [CONTRIBUTING.md](../../CONTRIBUTING.md) for the rest of the rules.

## License

[Apache License 2.0](../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
