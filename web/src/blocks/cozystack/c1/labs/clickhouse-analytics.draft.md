# Lab draft: c1.clickhouse-analytics «ClickHouse для аналитики» (module 4)

Lesson: `cozystack-app-teams.lab-clickhouse`. Phase 2 turns this draft into `labs/clickhouse-analytics.ts`. The design names this ClickHouse `events`; the course uses `analytics`, because `events` is the Kafka of module 5.

## Facts this lab relies on (Cozystack 1.8.0 source)

- Kind `ClickHouse`, plural `clickhouses`, prefix `clickhouse-` (`packages/system/clickhouse-rd/cozyrds/clickhouse.yaml`). HelmRelease and objects: `clickhouse-analytics`.
- Values: `shards` (default 1), `replicas` (default 2), `size`, `resourcesPreset` (default `t1.small`), `users.<name>.password` (optional) and `users.<name>.readonly`, `clickhouseKeeper` (enabled, 3 replicas, `t1.micro`, 1Gi).
- The chart renders a `ClickHouseInstallation` named `clickhouse-analytics` with one cluster named `clickhouse` (`layout.shardsCount`, `layout.replicasCount`) and a ClickHouseKeeperInstallation named `clickhouse-analytics-keeper`; the chart points ClickHouse at the Keeper hosts `chk-clickhouse-analytics-keeper-cluster1-0-<i>` port 2181 (`templates/clickhouse.yaml`). Take the exact Keeper pod names from the Altinity operator source before coding.
- ClickHouse pods follow the Altinity naming `chi-clickhouse-analytics-clickhouse-<shard>-<replica>-0`.
- Users' passwords: Secret `clickhouse-analytics-credentials`, one key per user (generated when no `password` is given); a readonly user gets the profile `readonly` (`readonly=1`). The chart also adds an internal user `backup`.
- Service visible to the tenant: `chendpoint-clickhouse-analytics` (8123 HTTP, 9000 native). Secret visible through `tenantsecrets`: `clickhouse-analytics-credentials`.
- Replication: only ReplicatedMergeTree tables created `ON CLUSTER clickhouse` exist on and replicate to every replica; a plain MergeTree table exists only on the replica that got the DDL. The Service balances queries over replicas, so a plain table "disappears" on some queries. The emulator should model this, it is the lesson's point.
- No golden transcript exists for ClickHouse: outputs of `kubectl get` and `clickhouse-client` must come from the operator source and ClickHouse itself before coding.

## prepare

`TENANT_ACADEMY`, identity `academy-admin`. Draft file `~/clickhouse-analytics.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: ClickHouse
metadata:
  name: analytics
  namespace: tenant-academy
spec:
  shards: ___          # one shard
  replicas: ___        # two copies
  size: 5Gi
  users:
    loader: {}
    analyst:
      readonly: ___    # true
```

## Part 1. The order (0–10 min)

RU. Аналитике нужна отдельная база, которая быстро считает события и не мешает Postgres. Впишите в заготовку один шард, две реплики и пометку, что `analyst` только читает, отправьте заказ командой `kubectl apply -f ~/clickhouse-analytics.yaml` и дождитесь, пока READY и WORKLOADS станут True. Команда `kubectl get pods -n tenant-academy` покажет два пода ClickHouse `chi-clickhouse-analytics-clickhouse-0-0-0` и `…-0-1-0` и три пода ClickHouse Keeper.

EN. Analytics needs a separate database that counts events quickly and does not get in Postgres's way. Fill in one shard, two replicas and the mark that `analyst` only reads, send the order with `kubectl apply -f ~/clickhouse-analytics.yaml` and wait until READY and WORKLOADS are True. The command `kubectl get pods -n tenant-academy` shows two ClickHouse pods `chi-clickhouse-analytics-clickhouse-0-0-0` and `…-0-1-0` and three ClickHouse Keeper pods.

Goals:

- `ordered`: ClickHouse `analytics` with `shards: 1`, `replicas: 2`, users `loader` and `analyst` (`readonly: true`). Fact: `apps`.
- `ready`: Ready and WorkloadsReady, two ClickHouse pods and three Keeper pods Running, seen by the learner in a typed get.

## Part 2. Password and connection (10–15 min)

RU. Достаньте пароль `loader`: `kubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials -o jsonpath='{.data.loader}' | base64 -d`. Подключитесь: `clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password`.

EN. Get the password of `loader`: `kubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials -o jsonpath='{.data.loader}' | base64 -d`. Connect: `clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password`.

Goal `connected`: a `clients` entry for ClickHouse `analytics` with user `loader`, result `ok`.

## Part 3. A replicated table (15–25 min)

RU. Создайте таблицу событий заказов на всех репликах сразу:

```sql
CREATE TABLE order_events ON CLUSTER clickhouse
(ts DateTime, region String, amount Decimal(10, 2))
ENGINE = ReplicatedMergeTree ORDER BY ts;
```

Вставьте несколько строк командой `INSERT INTO order_events VALUES (now(), 'north', 120.50), (now(), 'south', 80.00), (now(), 'north', 42.10);` и посчитайте их запросом `SELECT count() FROM order_events;`. Повторите запрос несколько раз: Service отправляет запросы на разные реплики, и число не меняется. Затем подключитесь как `analyst` и попробуйте вставить строку: ClickHouse откажет, потому что пользователь только читает.

EN. Create the order events table on all replicas at once (the SQL above). Insert a few rows with `INSERT INTO order_events VALUES (…)` and count them with `SELECT count() FROM order_events;`. Repeat the query a few times: the Service sends queries to different replicas, and the number does not change. Then connect as `analyst` and try to insert a row: ClickHouse refuses, because the user only reads.

Goals:

- `table`: the `clients` facts show the table `order_events` with engine ReplicatedMergeTree on both replicas and at least three rows.
- `count`: the learner ran `count()` and got the number of rows (typed or client fact with the answer).
- Optional distractor to model: a plain `ENGINE = MergeTree` table without `ON CLUSTER` exists only on one replica, and about every second query through the Service answers with ClickHouse's real `UNKNOWN_TABLE` error (code 60; take the exact text from ClickHouse v24.9). The analyst's INSERT gets ClickHouse's readonly refusal (code 164, `READONLY`; exact text from v24.9).

## Final goal without a ready command (25–35 min)

RU. Отдел аналитики хочет, чтобы база пережила потерю двух экземпляров из трёх. Сами, без подсказки команды, увеличьте число копий шарда до трёх и проверьте, что новая копия отвечает тем же числом строк.

EN. The analytics department wants the database to survive the loss of two instances out of three. On your own, with no command given, raise the number of copies of the shard to three and check that the new copy answers with the same number of rows.

Goal `scaled`: the application spec has `replicas: 3`, the ClickHouseInstallation's `layout.replicasCount` is 3 (fact: the chart's rendered object, through the engine's real Helm render), a third pod `chi-clickhouse-analytics-clickhouse-0-2-0` is Running, the table exists on it, and a `count()` answered by that replica returns the same number. Hint in words only: change `replicas` in the order (patch, edit or apply of the edited file).
