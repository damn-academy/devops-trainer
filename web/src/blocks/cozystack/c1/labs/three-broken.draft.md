# Lab draft: c1.three-broken «Три сломанных приложения» (module 12)

Lesson: `cozystack-app-teams.lab-three-broken`. Phase 2 turns this draft into `labs/three-broken.ts`.

## Facts this lab relies on

- Quota refusal (golden 08-quota.txt, 10-change-and-events.txt): pods over the quota are refused at admission with `pods "<pod>" is forbidden: exceeded quota: <quota>, requested: …, used: …, limited: …`. The StatefulSet controller records `FailedCreate` with `create Pod <pod> in StatefulSet <sts> failed error: <admission error>` (kube-controller-manager `stateful_pod_control.go`), the ReplicaSet and Job controllers `Error creating: <admission error>`. The application stays `Ready=Unknown Progressing: Running 'install' action with timeout of 10m0s`, then `Ready=False InstallFailed … timeout waiting for: [...]`; after the values are fixed the HelmRelease retries (RetryOnFailure) and becomes Ready.
- Redis 1.8.0 chart: `resourcesPreset` (default `t1.nano`), `replicas: 2` data pods `rfr-redis-<name>-N` (StatefulSet) and three Sentinels `rfs-redis-<name>-…` (Deployment), Sentinels sized like the data pods when `sentinel.*` is unset (packages/apps/redis/values.yaml); presets: `t1.large` = 4 CPU / 2Gi, `t1.nano` = 250m / 128Mi (cozy-lib `_resourcepresets.tpl`).
- Full volume: the engine's metrics emulator raises `disk` while writes go on and, on reaching 100%, emits the PostgreSQL record `ERROR: could not write to file: No space left on device` (`obs/logs.ts emitFailure('disk')`); `PVCNearlyFull` fires above 90% (`obs/metrics.ts`); the platform rule is `KubePersistentVolumeFillingUp` (less than 3% free for 1m, severity critical). Increasing `spec.size` expands the PVC in place (CloudNativePG `resizeInUseVolumes`, as in lab `c1.change-app`); a decrease is refused by the CNPG webhook (`can't shrink existing storage`).
- Revoked password (golden 04-postgres-credentials.txt, engine `credentials.ts`): `kubectl get credentials.core.cozystack.io` columns `NAME APPLICATION USER ORIGIN AGE`; a client with a revoked password gets PostgreSQL's `FATAL:  password authentication failed for user "web"` and the attempt is recorded by `checkPassword`; mint through `kubectl create --raw …/credentials/postgres-orders.web/mint -f credential-request.json`.
- Tenant rights (packages/system/cozystack-basics/templates/clusterroles.yaml): `view` and above read apps, pods, events, resourcequotas, credentials; no HelmReleases, no Jobs, no `pods/log` (golden 09). In cluster `front` the learner is cluster-admin and `kubectl logs` works.

## prepare

State after module 11: tenant `academy` (quota `cpu: 8`), Postgres `orders` with users `web` and `report`, Postgres `reports` (1 instance, `size: 1Gi`), Redis `cache`, cluster `front` with Deployment `web` (2 replicas) and its kubeconfig context `front`. The lab then breaks three things, as the platform administrator, before the learner starts:

1. Redis `sessions` in `tenant-academy` with `replicas: 2` and `resourcesPreset: t1.large`. With five pods at 4 CPU of limits each the data and Sentinel pods are refused by `tenant-quota`; the application is `Ready=Unknown` (or `False InstallFailed` if prepare ages it past 10 minutes). No pods exist.
2. Postgres `reports`: the lab fills its volume (the disk series of `postgres-reports-1` set to 100%), so the instance logs `No space left on device`, `PVCNearlyFull` is firing, writes through `psql` fail with the same message, and the instance is not ready (WorkloadsReady False). The table `reports` keeps its rows (PGlite) for the check after the fix.
3. Credential `postgres-orders.web` revoked; Deployment `web` in `front` gets an environment variable `DATABASE_URL` from the Secret `orders-db` (key `password`) with the old password. The engine's frontend pods try to connect to `postgres-orders-rw.tenant-academy` every 10 s through `checkPassword` and log the client error line; `Ready` of the pods depends on the connection (readiness probe), so `kubectl get pods` in `front` shows `0/1`.

Identity `academy-admin`, panel `console`. Files: `~/credential-request.json` with `{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}`.

`sample` for phones: `kubectl get events -n tenant-academy --sort-by=.lastTimestamp | grep -i quota` with the FailedCreate line for `rfr-redis-sessions-0`.

## Part 1. Redis sessions is not ready

RU. Redis `sessions` со вчерашнего дня не готов. Найдите, почему, начав с условий приложения и событий пространства имён, и почините его, не трогая квоту тенанта.

EN. Redis `sessions` has not been ready since yesterday. Find out why, starting from the application's conditions and the namespace's events, and fix it without touching the tenant's quota.

Goals:

- `redis-cause-read`: a typed command by an academy identity that lists events of `tenant-academy` (any `kubectl get events`, `kubectl describe` of the Redis pods' owners is not available to the tenant) with output containing `exceeded quota`, or the console's events view of the app. Fact: `typed`.
- `redis-fixed`: Redis `sessions` `Ready=True` and `WorkloadsReady=True`, `spec.resourcesPreset` (or `spec.resources`) changed, the tenant's quota unchanged. Fact: `apps`, `tenants` (quotas equal to prepare).
- Hint: «Подов у приложения нет. Кто и почему отказался их создавать, записано в событиях».

## Part 2. Reports stopped saving

RU. База `reports` работала, но отчёты перестали сохраняться. Найдите причину на вкладке «Мониторинг» и в журналах консоли и почините базу так, чтобы данные в ней остались.

EN. The database `reports` worked, but reports stopped being saved. Find the cause on the Monitoring tab and in the console's logs, and fix the database so that its data stays.

Goals:

- `disk-cause-read`: a `logs` fact in `tenant-academy` for app `postgres-reports` (or a query containing `space`) after the lab start, or the Monitoring panel view of `postgres-reports` (fact from load-alert's engine gap). Fact: `logs`.
- `disk-fixed`: Postgres `reports` with `spec.size` greater than `1Gi`, PVC `postgres-reports-1` of the new size, the app Ready, a write through `psql` succeeded after the fix, and the rows of table `reports` are still there. Fact: `apps`, `pvcs`, `sql`, `typed`.
- Misconception to model: deleting and re-ordering `reports` "fixes" it but loses the rows; the goal checks the row count. Lowering `size` is refused by the CNPG webhook.

## Part 3. Final goal without a ready command: the frontend

RU. Поды фронтенда `web` в кластере `front` не могут подключиться к базе `orders`. Найдите причину и верните подключение. Подсказок с командами здесь нет: вспомните, где в своём кластере вы читаете журнал пода, где в тенанте видно состояние пароля и как передать сервису новый пароль.

EN. The pods of frontend `web` in cluster `front` cannot connect to the database `orders`. Find the cause and bring the connection back. There are no hints with commands here: remember where in your own cluster you read a pod's log, where the tenant shows the state of a password, and how to hand a new password to a service.

Goals:

- `cred-cause-read`: the learner read the cause: a typed `kubectl --context front logs …` of a `web` pod with output containing `password authentication failed`, or a typed `kubectl get credentials…` in `tenant-academy` with output containing `Revoked`, or a `logs` fact for `postgres-orders` with a query containing `password` or `FATAL`. Fact: `typed`, `logs`.
- `cred-fixed`: `postgres-orders.web` minted again after the lab start (`mints` increased, state `Minted`), the Secret `orders-db` in `front` changed, and a later connection attempt from a `web` pod succeeded (`credentials[].connections` result `ok`) with both pods Ready. Fact: `credentials`, `clusters.front`.
- Misconception to model: restarting Deployment `web` without a new password keeps failing; minting without updating the Secret keeps failing; `kubectl logs` against the platform kubeconfig for a frontend pod returns NotFound in `tenant-academy` (the pods live in cluster `front`).
