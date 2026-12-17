# Lab c1.failover-service «Сервис переживает переключение» / “The service survives a failover” (draft, phase 1)

Lesson: `cozystack-app-teams.lab-failover-service` (module 3). Phase 2 turns this draft into `c1/labs/failover-service.ts` against the engine's facts and removes the id from `PENDING_C1_LABS` in `web/tests/cozystack-c1-m3.test.ts`.

Sources: goldens/1.8.0 transcript 03 (services `postgres-<app>-rw`, `-ro`, `-r`; `replicas: 2` places instances on different nodes), C0 lab `cozystack-fundamentals.lab-node-maintenance` (terminal `node fail <server>` / `node recover <server>`, node NotReady in under a minute, Cluster statuses `Waiting for the instances to become active` and `Cluster in healthy state`), CloudNativePG docs on failover (the most advanced replica is promoted, `-rw` repointed) and replication (asynchronous unless synchronous replicas are configured); `packages/apps/postgres/values.yaml` v1.8.0 (`quorum.minSyncReplicas: 0`, `quorum.maxSyncReplicas: 0`); libpq `connect_timeout`.

## Identity and prepare

- Identity: `academy-admin` (level `admin`).
- `prepare` (idempotent, keeps what earlier labs made):
  - tenant `academy` as in c1.team-passwords;
  - Postgres `orders` in `tenant-academy`: `replicas: 2`, `size: 2Gi`, `resourcesPreset: t1.micro`, users `web` (minted) and `report`, database `orders` (admin `web`, readonly `report`), Ready, both instances on different nodes;
  - an empty table `ticks(n integer primary key, at timestamptz default now())`;
  - the password of `web` in the environment variable `PGPASSWORD` of the terminal.
- The terminal command `writer` (engine-provided, the same as in c1.change-app with a table argument): `writer postgres-orders-rw orders ticks` opens a new connection as `web` once a second with `connect_timeout=2`, runs `INSERT INTO ticks(n) VALUES (<try number>)` and prints `ok <n>` or the client error (`timeout expired`, `server closed the connection unexpectedly`, `the database system is starting up`). `writer stop` stops it and prints a summary `tries <t>, ok <k>, errors <e>`.
- The terminal commands `node fail <server>` and `node recover <server>` as in C0 (power off and power on a server, no graceful shutdown).

## Parts

### 1. Постоянная запись / Constant writes (0–5 min)

RU. Запустите запись в таблицу `ticks` раз в секунду: `writer postgres-orders-rw orders ticks`. Убедитесь, что она печатает `ok` с растущим номером, и оставьте её работать до конца лабораторной.

EN. Start writing into the table `ticks` once a second: `writer postgres-orders-rw orders ticks`. Make sure it prints `ok` with a growing number, and leave it running until the end of the lab.

Goal `writer-on`: «Запись идёт каждую секунду» / “Writes run every second”. Fact: `c.clients` has a running writer on Postgres `orders` through `-rw`, table `ticks`, with at least 5 `ok` results.

### 2. Где основной экземпляр / Where the primary is (5–10 min)

RU. Найдите, какой под базы сейчас основной экземпляр и на каком узле он работает: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy` (столбец PRIMARY) и `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -o wide` (столбец NODE).

EN. Find which database pod is the primary now and which node it runs on: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy` (the PRIMARY column) and `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -o wide` (the NODE column).

Goal `primary-found` (a question goal in the steps panel): «На каком узле работает основной экземпляр?» / “Which node runs the primary?”. Options: the servers of the lab. Fact: the answer equals the node of the pod named in `status.currentPrimary` at the moment of the answer.

### 3. Выключить узел / Power off the node (10–22 min)

RU. Выключите этот узел: `node fail <имя узла>`. Следите за выводом `writer` и за объектом Cluster: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. Отметьте, сколько секунд запись получала ошибки и какой под стал основным. Посмотрите также, на какие поды ведёт Service `postgres-orders-ro`: `kubectl get endpointslices -n tenant-academy -l kubernetes.io/service-name=postgres-orders-ro`.

EN. Power off that node: `node fail <node name>`. Watch the output of `writer` and the Cluster object: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. Note how many seconds the writes got errors and which pod became the primary. Also see which pods the Service `postgres-orders-ro` leads to: `kubectl get endpointslices -n tenant-academy -l kubernetes.io/service-name=postgres-orders-ro`.

Goal `failed-over`: «Запись продолжилась на новом основном экземпляре» / “Writes resumed on the new primary”. Fact: the node of the former primary is NotReady (powered off by the learner); `status.currentPrimary` changed to the other instance; the writer printed at least one error after the power-off and then at least 5 `ok` results on the new primary; the address in the writer did not change.

Goal `gap-length` (a question goal): «Сколько примерно длился перерыв в записи?» / “About how long was the break in writes?”. Options: a few seconds, about a minute (right), about ten minutes. Fact: the engine's writer timeline shows the gap between the last `ok` before and the first `ok` after (the engine accepts the option that matches the measured gap: under 15 s, 15–180 s, over 180 s).

### 4. Сколько потеряно / How much was lost (22–30 min)

RU. Остановите запись командой `writer stop` и запомните число `ok` из итоговой строки. Посчитайте строки и наибольший номер в таблице: `psql -h postgres-orders-rw.tenant-academy -U web orders -c 'SELECT count(*), max(n) FROM ticks'`. Сравните число строк с числом `ok`: разница и есть подтверждённые записи, которые потеряны при переключении. Затем включите узел (`node recover <имя узла>`) и проверьте, что прежний основной экземпляр вернулся репликой и Cluster снова в состоянии `Cluster in healthy state`.

EN. Stop the writes with `writer stop` and note the `ok` number from the summary line. Count the rows and the largest number in the table: `psql -h postgres-orders-rw.tenant-academy -U web orders -c 'SELECT count(*), max(n) FROM ticks'`. Compare the row count with the `ok` number: the difference is the confirmed writes lost in the failover. Then power the node back on (`node recover <node name>`) and check that the former primary came back as a replica and the Cluster is in the state `Cluster in healthy state` again.

Goal `counted`: «Посчитать потерянные записи» / “Count the lost writes”. Fact: after `writer stop`, a typed `psql … SELECT count(*) … FROM ticks` as `web` through `-rw`, exit 0; the engine records `lost = ok − count` (0 or more; the engine's async replication model may drop the writes confirmed in the last moment before the power-off).

Goal `recovered`: «Узел включён, база снова из двух экземпляров» / “The node is back, the database has two instances again”. Fact: the node is Ready; Cluster READY 2/2 with status `Cluster in healthy state`; the former primary pod runs as a replica; `postgres-orders-ro` has one endpoint again.

## Engine needs (for phase 2)

- Node power-off with no graceful close of connections: established sessions to the old primary hang (the writer's `connect_timeout=2` turns new tries into `timeout expired`), node NotReady in under a minute, then promotion of the replica and repointing of `-rw`; the gap in writes about a minute in total.
- Asynchronous replication with a small, deterministic-per-seed chance that the last one or two confirmed writes are missing on the new primary.
- `-ro` without endpoints while only the new primary is ready; the old primary rejoins as a replica after `node recover`.
- The writer summary line and its timeline available to the goal checks.
