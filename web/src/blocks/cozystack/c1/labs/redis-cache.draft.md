# Lab draft: c1.redis-cache «Кэш для каталога» (module 5)

Lesson: `cozystack-app-teams.lab-redis`. Phase 2 turns this draft into `labs/redis-cache.ts`.

## Facts this lab relies on (Cozystack 1.8.0)

- Golden `goldens/1.8.0/transcripts/05-redis.txt`: the order, `kubectl get redis.apps.cozystack.io` columns, conditions (`WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational`), RedisFailover `redis-cache` (REDIS 2, SENTINELS 3), pods `rfr-redis-cache-0/1` (2/2) and `rfs-redis-cache-74d474fd-…` (1/1), Services `redis-cache-metrics`, `rfr-redis-cache` (headless, 9121), `rfrm-redis-cache` (6379), `rfrs-redis-cache` (6379), `rfs-redis-cache` (26379), tenantsecret `redis-cache-auth`. Quote these, do not invent other columns.
- Chart `packages/apps/redis`: `replicas` (default 2; three Sentinels, one when `replicas: 1`), `size` (1Gi), `authEnabled` (true), password `randAlphaNum 32` in Secret `redis-cache-auth` key `password`, kept across upgrades; `minReplicasToWrite`, `maxmemory`, `maxmemoryPolicy`, `snapshots`.
- Tenant roles (`packages/system/cozystack-basics/templates/clusterroles.yaml`): `admin` may `delete` pods; no tenant level reads `databases.spotahome.com` objects; `get pods/log` and `pods/exec` are refused for every level (golden 09).
- Sentinel master name of the spotahome/freshworks operator: `mymaster` (check in the operator source pinned in 1.8.0 before coding). The operator labels the master pod (`redisfailovers-role=master` in spotahome; check the fork) and the `rfrm` Service selects it.
- Failover: Sentinel quorum 2 of 3; replication asynchronous. After the primary pod is deleted the StatefulSet recreates it and it rejoins as a replica.

## prepare

`TENANT_ACADEMY`, identity `academy-admin` (`erin@example.org`). Draft `~/redis-cache.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: tenant-academy
spec:
  replicas: ___        # two data instances
  size: ___            # 1Gi
  resourcesPreset: t1.nano
```

## Part 1. The order (0–8 min)

RU. Сервису заказов нужен кэш для ответов склада. Впишите в заготовку два экземпляра и том 1Gi, отправьте заказ командой `kubectl apply -f ~/redis-cache.yaml` и дождитесь, пока `kubectl get redis.apps.cozystack.io -n tenant-academy cache` покажет True в столбцах READY и WORKLOADS.

EN. The order service needs a cache for the warehouse’s answers. Fill in two instances and a 1Gi volume, send the order with `kubectl apply -f ~/redis-cache.yaml` and wait until `kubectl get redis.apps.cozystack.io -n tenant-academy cache` shows True in the READY and WORKLOADS columns.

Goals:
- `ordered`: Redis `cache` in `tenant-academy`, created by `erin@example.org`, `replicas: 2`. Fact: `apps` (kind Redis, spec).
- `ready`: Ready and WorkloadsReady True, and a typed get showed both. Fact: `apps` conditions + `typed`.

## Part 2. Pods, Services and the password (8–15 min)

RU. Выведите поды и Service тенанта и найдите два пода с данными `rfr-…`, три пода Sentinel `rfs-…` и Service `rfrm-redis-cache`, который ведёт к основному экземпляру. Пароль прочитайте через `tenantsecrets`: `kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath='{.data.password}' | base64 -d`.

EN. List the tenant’s pods and Services and find the two data pods `rfr-…`, the three Sentinel pods `rfs-…` and the Service `rfrm-redis-cache`, which leads to the primary. Read the password through `tenantsecrets`: `kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath='{.data.password}' | base64 -d`.

Goals:
- `pods`: typed `get pods` whose output contains `rfs-redis-cache-`.
- `password`: typed get of tenantsecret `redis-cache-auth` with exit 0.

## Part 3. Write and read a key (15–20 min)

RU. Подключитесь: `redis-cli -h rfrm-redis-cache.tenant-academy -a <пароль>`. Запишите ответ склада на пять минут: `SET stock:42 "in stock: 7" EX 300`, прочитайте его командой `GET stock:42` и посмотрите оставшееся время командой `TTL stock:42`. Команда `INFO replication` покажет `role:master` и имя реплики.

EN. Connect: `redis-cli -h rfrm-redis-cache.tenant-academy -a <password>`. Write a warehouse answer for five minutes: `SET stock:42 "in stock: 7" EX 300`, read it with `GET stock:42` and see the time left with `TTL stock:42`. `INFO replication` shows `role:master` and the replica.

Goals:
- `key`: `clients` fact for Redis `cache`: a key written through `rfrm-redis-cache` and then read back with the same value.
- Wrong password must give Redis’s real reply `WRONGPASS invalid username-password pair or user is disabled.`; no password gives `NOAUTH Authentication required.` (Redis 8 texts; check in the Redis source of the version pinned in 1.8.0). A write through `rfrs-redis-cache` must give `READONLY You can't write against a read only replica.`
- Note for the emulator: `EX 300` must count down in tab time, and the final goal must not depend on the key outliving five minutes (allow re-writing the key).

## Part 4. Lose the primary (20–25 min)

RU. Узнайте, какой под основной (`INFO replication` через `rfrm` или `kubectl get pods -n tenant-academy -L <метка роли оператора>`), и удалите его: `kubectl delete pod -n tenant-academy rfr-redis-cache-0`. Соединение `redis-cli` оборвётся.

EN. Find out which pod is the primary (`INFO replication` through `rfrm`, or `kubectl get pods -n tenant-academy -L <the operator's role label>`), and delete it: `kubectl delete pod -n tenant-academy rfr-redis-cache-0`. The `redis-cli` connection drops.

Goals:
- `killed`: the pod that was the primary was deleted by `erin@example.org` (fact: events of the emulated StatefulSet, or `deletedPods` in facts).
- `failover`: the Redis emulator reports a new primary that differs from the old one (Sentinel failover after the operator’s down-after period; take the timing from the chart’s RedisFailover Sentinel settings).

## Final goal without a ready command (25–30 min)

RU. Сами, без подсказки команды, убедитесь, что основным стал другой экземпляр, а ключ `stock:42` читается через тот же адрес, что и раньше.

EN. On your own, with no command given, make sure the other instance became the primary and the key `stock:42` can be read through the same address as before.

Goal `survived`: after the failover the learner connected to `rfrm-redis-cache`, ran `INFO replication` (or the Sentinel query) on the new primary, and `GET stock:42` returned the value written before the failover. Fact: `clients` with the read after the failover and the emulator’s current primary.
