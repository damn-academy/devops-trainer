# Lab draft: c1.load-alert «Нагрузка и оповещение» (module 12)

Lesson: `cozystack-app-teams.lab-load-alert`. Phase 2 turns this draft into `labs/load-alert.ts`.

## Facts this lab relies on

- Engine stream E2 (`engine/cozystack-kw/README.md`, `obs/`): `load postgres <app> --for <N>s` writes `INSERT INTO load_requests SELECT now() FROM generate_series(1, 100);` into the primary once a second (PGlite) and raises the app's CPU to ~95% of its limit and memory to ~75%; after the load the series decay. The stage's Monitoring tab (`obs/panel.ts`) shows per-pod CPU (`CPU <n>m / <limit>m`), RAM and PVC charts with an application filter, and the alerts list `<rule> · <app>/<pod> · <state> · <time>`.
- Lab rules (`obs/metrics.ts`): `CPUHigh` — CPU above 80% of the pod's limit for 60 s (pending → firing; `firedAt` kept after the load); `PVCNearlyFull` — volume above 90%, no wait. The lesson presents CPUHigh as a training rule shortened from the platform's CPUThrottlingHigh (`for: 15m`, packages/system/monitoring-agents/alerts/kubernetes-resources.yaml).
- Logs (`obs/logs.ts`, `obs/proxy.ts`): every load batch emits a CNPG JSON record with `error_severity: LOG` and `message: statement: INSERT INTO load_requests …` (PostgreSQL `log_statement` format). The console's tenant Logs page and the Postgres Logs tab answer through the observability proxy model with text/quoted filters, AND/OR, pod and container pickers, ranges and Follow (golden screenshots/09-logs.png). `logs` facts: `{ns, app?, query, who, at}`.
- Tenant `kubectl logs` gets the real refusal: `Error from server (Forbidden): pods "postgres-orders-1" is forbidden: User "erin@example.org" cannot get resource "pods/log" in API group "" in the namespace "tenant-academy"` (golden 09 access matrix: `get pods/log` no for every level).
- Real PostgreSQL writes statement lines only with `log_statement` set; Cozystack 1.8.0 allows it in `spec.postgresql.parameters` (not in the BLOCKED list of the postgres chart schema). The lab sets it, so the engine's statement lines match a real platform.

## prepare

State after module 11: tenant `academy`, Postgres `orders` (2 instances, `resourcesPreset: t1.micro`, users `web` and `report`, database `orders`) Ready. The lab makes sure `spec.postgresql.parameters.log_statement: "mod"` is set on `orders` (patch if missing, wait for Ready). Identity `academy-admin`. Panel: `monitoring` on start, so the learner sees the charts first. Metrics and alerts state of earlier labs is cleared for `postgres-orders` (no old `firedAt`).

No draft file: the lab has no manifest to fill in. Instead the final part has no ready command.

`sample` for phones: command `load postgres orders --for 90s`, output `Нагрузка запущена: orders (90s)` / `Load started: orders (90s)` and the alert line `CPUHigh · postgres-orders/postgres-orders-1 · firing · …`.

## Part 1. The database at rest (0–5 min)

RU. Откройте вкладку «Мониторинг» и выберите в списке приложение `tenant-academy/postgres-orders`. Посмотрите на графики процессора, памяти и заполнения тома у обоих экземпляров базы и запомните, сколько процессора они тратят, пока их никто не нагружает. Список оповещений внизу сейчас пуст.

EN. Open the Monitoring tab and pick the application `tenant-academy/postgres-orders` in the list. Look at the CPU, memory and volume charts of both database instances and note how much CPU they use while nobody loads them. The list of alerts at the bottom is empty now.

Goals:

- `idle-seen`: the Monitoring panel was shown with the filter `tenant-academy/postgres-orders`. Engine gap: the panel does not record views yet; phase 2 adds a `monitoring` fact `{app, who, at}` written by `obs/panel.ts` on filter change (and on tab open with a filter).

## Part 2. Load and an alert (5–15 min)

RU. Перейдите на вкладку «Терминал» и запустите команду `load postgres orders --for 90s`. Пока она работает, вернитесь на вкладку «Мониторинг»: процессор основного экземпляра поднимется почти до его лимита, а в списке оповещений появится правило CPUHigh в состоянии pending. Дождитесь, пока через минуту оно перейдёт в состояние firing.

EN. Go to the Terminal tab and run `load postgres orders --for 90s`. While it runs, go back to the Monitoring tab: the primary's CPU rises almost to its limit, and the rule CPUHigh appears in the alerts list in the pending state. Wait until a minute later it goes to firing.

Goals:

- `loaded`: `metrics` has `tenant-academy/postgres-orders` with `peakCPU` at least 80% of the summed CPU limits of one instance (the load raised it), after the lab start. Fact: `metrics`, `typed` (a `load postgres orders` line with exit 0 or 130).
- `fired`: `alerts` has `CPUHigh` for app `postgres-orders` with `firedAt` after the lab start. Fact: `alerts`.
- Misconception to model: `load postgres orders --for 30s` ends before the rule's minute, the alert goes back to `resolved` without `firedAt`; the hint says the rule needs the condition to hold for a minute.

## Part 3. Final goal without a ready command (15–30 min)

RU. Найдите в журналах консоли строки, которые оставила нагрузка, и убедитесь, что их время совпадает с подъёмом графика. Команды для этого в панели нет: вспомните, где команда тенанта читает журналы и каким фильтром оставить только строки записи в таблицу `load_requests`.

EN. Find in the console's logs the lines the load left, and make sure their times match the rise of the chart. The panel gives no command for it: remember where a tenant's team reads logs and which filter keeps only the lines that write into the table `load_requests`.

Goals:

- `logs-found`: a `logs` fact by `academy-admin` (or `academy-view`) in `tenant-academy`, after the load started, whose `query` contains `load_requests` or `INSERT`, or whose `app` is `postgres-orders` with a non-empty query matching statement lines. Fact: `logs`.
- Hint without a ready command: «Журналы тенанта открыты в консоли, а не в терминале. Строки нагрузки — это запросы INSERT в таблицу `load_requests`, и PostgreSQL пишет их текст в поле message».
- Misconception to model: `kubectl logs postgres-orders-1 -n tenant-academy` as `academy-admin` returns the Forbidden line above (real API refusal); the step text after it points to the Logs page.
