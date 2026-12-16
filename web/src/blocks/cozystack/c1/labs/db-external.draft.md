# Lab draft: c1.db-external «База по внешнему адресу» (module 10)

Lesson: `cozystack-app-teams.lab-db-external`. Phase 2 turns this draft into `labs/db-external.ts`.

## Facts this lab relies on (Cozystack 1.8.0 source)

- `packages/apps/postgres/templates/external-svc.yaml`: with `external: true` the chart creates the Service `postgres-reports-external-write`, type LoadBalancer, `externalTrafficPolicy: Local`, port 5432, selector `cnpg.io/cluster: postgres-reports`, `role: primary`. With `external: false` the Service is not rendered, so Helm deletes it and MetalLB frees the address.
- `packages/apps/postgres/values.yaml`, `tls.required`: when omitted it is on if `external: true`. The chart then renders `spec.postgresql.pg_hba` with `hostssl all all all scram-sha-256` followed by `host all all all reject`, so `sslmode=disable` is refused. `tls.enabled` (omitted) injects the external hostnames into the server certificate's SANs when `external: true`.
- Credentials API (transcript `04-postgres-credentials.txt`): each user of `spec.users` has a `Credential`; `mint` through `kubectl create --raw` issues a password, origin `Minted`.
- PostgreSQL's refusal for a `reject` line reads `FATAL:  pg_hba.conf rejects connection for host "<client address>", user "analyst", database "reports", no encryption` (libpq prints it after `psql: error: connection to server at "<address>", port 5432 failed:`). Phase 2 takes the exact line from PGlite/the engine's emulator, which must model the pg_hba rules of the chart.
- The in-tab MetalLB pool: 192.168.100.200–250 (C0 labs); `NAMES.reportsIp` in `c1/m10/shared.ts` is only an example, the goal reads whatever address the Service got.
- No golden shows `external: true`; the `kubectl get svc` line with EXTERNAL-IP must come from the real kube-apiserver of the tab.

## prepare

Tenant `academy`; Postgres `reports` (1 instance, 5Gi) with `users: {analyst: {}}` and `databases: {reports: {roles: {readonly: [analyst]}}}` and a table `daily_totals` with a few rows, created by the lab if it does not exist. Identity `academy-admin` (`erin@example.org`). The terminal stands for the analyst's laptop outside the cluster: psql connects to external addresses only.

Draft file `~/reports-external.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  # keep replicas, size, users and databases as they are
  external: ___       # true
```

## Part 1. An address of its own (0–8 min)

RU. Аналитику нужно подключаться к базе `reports` со своего ноутбука, а протокол PostgreSQL через ingress не проходит. Впишите в заготовку `~/reports-external.yaml` включённый внешний доступ и отправьте её командой `kubectl apply -f ~/reports-external.yaml`. Затем следите за Service тенанта командой `kubectl get svc -n tenant-academy -w`, пока у `postgres-reports-external-write` в столбце EXTERNAL-IP не появится адрес вместо `<pending>`.

EN. The analyst needs to connect to the database `reports` from their laptop, and the PostgreSQL protocol does not go through ingress. Turn on external access in the draft `~/reports-external.yaml` and send it with `kubectl apply -f ~/reports-external.yaml`. Then watch the tenant's Services with `kubectl get svc -n tenant-academy -w` until `postgres-reports-external-write` shows an address instead of `<pending>` in the EXTERNAL-IP column.

Goals:

- `external`: Postgres `reports` has `external: true` and is Ready again. Fact: `apps` entry with `spec` and conditions.
- `address`: the Service `postgres-reports-external-write` of type LoadBalancer has an address from the pool, and the learner saw it (typed `get svc`, output contains the address). Fact: `services` (type, external address) plus `typed`.

## Part 2. Connecting like the analyst (8–18 min)

RU. Выпустите пароль пользователя `analyst` запросом `mint` к Credentials API, как в модуле 3. Подключитесь к внешнему адресу клиентом psql с параметрами `host=<адрес> user=analyst dbname=reports sslmode=require` и прочитайте строки таблицы `daily_totals`. Потом попробуйте то же подключение с `sslmode=disable` и прочитайте, почему сервер его отклонил.

EN. Mint the password of the user `analyst` with a `mint` request to the Credentials API, as in module 3. Connect to the external address with psql using `host=<address> user=analyst dbname=reports sslmode=require` and read the rows of the table `daily_totals`. Then try the same connection with `sslmode=disable` and read why the server refused it.

Goals:

- `minted`: the Credential of `analyst` in `reports` is `Minted`. Fact: `credentials` (state, mint count).
- `tls-in`: a psql connection to the external address as `analyst` with TLS succeeded and a `SELECT` on `daily_totals` returned rows. Fact: `credentials.connections[]` (address = external, tls true, result `ok`) and `clients` (query on the table).
- `plain-refused`: a connection to the external address with `sslmode=disable` was refused by pg_hba. Fact: `credentials.connections[]` (tls false, result = the pg_hba refusal text).
- Misconception to model: connecting to `postgres-reports-rw` from the "laptop" fails to resolve the name, because cluster DNS names are not visible outside.

## Part 3. Final goal without a ready command (18–25 min)

RU. Отчёт построен, и держать базу открытой больше незачем. Закройте внешний доступ к `reports` и убедитесь, что у базы больше нет внешнего адреса, а сама база продолжает работать для сервисов тенанта.

EN. The report is built, and there is no reason to keep the database open any longer. Close external access to `reports` and make sure the database no longer has an external address while it keeps working for the tenant's services.

Goals:

- `closed`: Postgres `reports` has `external: false` (or the field removed), the Service `postgres-reports-external-write` no longer exists, and its address is back in the pool. Fact: `apps` spec, `services` (absence), MetalLB allocation.
- `still-ready`: `reports` is Ready and WorkloadsReady afterwards. Fact: `apps` conditions.
- Hint without a ready command: «Внешний доступ включало одно поле спецификации; верните его в прежнее значение любым способом, которым вы меняли приложение».
