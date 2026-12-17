# Lab c1.team-passwords «Пароли команды» / “The team’s passwords” (draft, phase 1)

Lesson: `cozystack-app-teams.lab-team-passwords` (module 3). Phase 2 turns this draft into `c1/labs/team-passwords.ts` against the engine's facts and removes the id from `PENDING_C1_LABS` in `web/tests/cozystack-c1-m3.test.ts`.

Sources: goldens/1.8.0 transcript 04 (credentials list with columns NAME, APPLICATION, USER, ORIGIN, AGE; `mint` reply with `status.password`; `revoke`; the old Secret `postgres-<app>-credentials` is NotFound), transcript 03 (users and databases in the manifest, CredentialTemplate per user in the HelmRelease inventory), transcript 09 (`create credentials/mint` and `credentials/revoke` for `admin` and `super-admin` only); cozystack v1.8.0 `pkg/registry/core/credential/subresources.go` (one password per user, `mint` replaces it, `revoke` stores a random one), `event.go` (events CredentialIssued and CredentialRevoked with `password of user <u> issued|revoked by <who>`), `packages/apps/postgres/templates/init-script.yaml` (roles `orders_admin`, `orders_readonly`, grants on existing tables, `DROP USER` with objects reassigned to `cozystack:orphaned`); PostgreSQL messages `ERROR:  permission denied for table orders` and `FATAL:  password authentication failed for user "web"`.

## Identity and prepare

- Identity: `academy-admin` (level `admin`).
- `prepare` (idempotent, keeps what earlier labs made):
  - tenant `academy` with `cpu: "8"`, `memory: 16Gi`, `storage: 60Gi`;
  - Postgres `orders` in `tenant-academy`: `replicas: 2`, `size: 2Gi`, `resourcesPreset: t1.micro`, users `web` and `report`, database `orders` (admin `web`, readonly `report`), Ready;
  - a table `orders(id serial primary key, item text, at timestamptz default now())` with 3 rows, created before the last run of the init job, so `orders_readonly` already has SELECT on it;
  - both Credentials reset to `NotIssued` (the engine revokes and then restores the `NotIssued` origin, or recreates the application in a fresh lab), so the learner mints the first password.
- Files in the home folder: `credential-request.json` (`{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}`), `orders-users.yaml` (blank below).
- The terminal has `psql` and `jq`; `psql` prompts for the password, `PGPASSWORD=… psql …` also works.

### Blank `orders-users.yaml`

```yaml
# RU: База заказов. Добавьте пользователя batch для ночной выгрузки, дайте ему только чтение.
# EN: The orders database. Add the user batch for the nightly export and give it read-only access.
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 2Gi
  resourcesPreset: t1.micro
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin: [web]
        readonly: [report]
```

## Parts

### 1. Пароль для web / A password for web (0–8 min)

RU. Посмотрите, какие объекты Credential есть у тенанта: `kubectl get credentials.core.cozystack.io -n tenant-academy`. Выпустите пароль пользователю `web`: `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json`. Пароль покажут один раз, поэтому сохраните его в переменную, например через `jq -r .status.password`. Войдите в базу: `psql -h postgres-orders-rw.tenant-academy -U web orders` и добавьте заказ: `INSERT INTO orders (item) VALUES ('lamp');`.

EN. See which Credential objects the tenant has: `kubectl get credentials.core.cozystack.io -n tenant-academy`. Mint a password for the user `web`: `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json`. The password is shown once, so save it into a variable, for example with `jq -r .status.password`. Sign in to the database: `psql -h postgres-orders-rw.tenant-academy -U web orders` and add an order: `INSERT INTO orders (item) VALUES ('lamp');`.

Goal `web-minted`: «Пароль web выпущен» / “The password of web is minted”. Fact: Credential `postgres-orders.web` has origin `Minted` after the lab start; an event CredentialIssued on Postgres `orders` with message `password of user web issued by academy-admin`.

Goal `web-wrote`: «web вошёл и записал заказ» / “web signed in and wrote an order”. Fact: a `psql` session as `web` through `postgres-orders-rw` authenticated with the minted password; the table `orders` has a row inserted by that session (row count 4 or more).

### 2. report только читает / report only reads (8–15 min)

RU. Выпустите пароль пользователю `report` тем же запросом, войдите под ним и прочитайте заказы: `SELECT count(*) FROM orders;`. Затем попробуйте добавить заказ, как в первой части, и прочитайте ответ базы.

EN. Mint a password for the user `report` with the same request, sign in as it and read the orders: `SELECT count(*) FROM orders;`. Then try to add an order as in the first part, and read the database’s answer.

Goal `report-refused`: «report не смог записать» / “report could not write”. Fact: a `psql` session as `report` authenticated; an `INSERT` (or `UPDATE`/`DELETE`) into `orders` in that session failed with `ERROR:  permission denied for table orders`; the row count did not change.

### 3. Отозвать и выпустить заново / Revoke and mint again (15–25 min)

RU. Отзовите пароль `web`: тот же запрос, но с подресурсом `revoke`. Посмотрите на столбец ORIGIN в списке объектов Credential. Попробуйте войти под `web` со старым паролем. Затем выпустите новый пароль и войдите с ним.

EN. Revoke the password of `web`: the same request, but with the `revoke` subresource. Look at the ORIGIN column in the list of Credential objects. Try to sign in as `web` with the old password. Then mint a new password and sign in with it.

Goal `web-revoked`: «Старый пароль web получил отказ» / “The old password of web was refused”. Fact: an event CredentialRevoked for `web`; Credential `postgres-orders.web` had origin `Revoked`; after the revoke, a `psql` login as `web` with the password from part 1 failed with `FATAL:  password authentication failed for user "web"`.

Goal `web-again`: «Новый пароль web работает» / “The new password of web works”. Fact: after `web-revoked`, a second CredentialIssued event for `web`; a `psql` login as `web` with the new password succeeded.

Goal `who-minted` (a question goal in the steps panel): «Кто выпустил пароль web, по событиям тенанта?» / “Who minted the password of web, by the tenant’s events?”. Options: `academy-admin` (right), `cozystack-api`, `postgres-orders`. Fact: `kubectl get events -n tenant-academy` shows the message `password of user web issued by academy-admin` with source `cozystack-api`.

### 4. Пользователь batch / The user batch (25–35 min)

RU. Цель без готовой команды: добавьте в `orders-users.yaml` пользователя `batch` с правом только читать базу `orders`, примените файл и найдите объект Credential нового пользователя. Потом уберите `batch` из `spec.users` и из ролей, примените файл снова и проверьте, что объекта больше нет.

EN. A goal with no ready command: add the user `batch` with read-only rights on the database `orders` to `orders-users.yaml`, apply the file and find the Credential object of the new user. Then remove `batch` from `spec.users` and from the roles, apply the file again, and check that the object is gone.

Goal `batch-added`: «У batch появился Credential» / “batch got a Credential”. Fact: Postgres `orders` `spec.users.batch` exists and `spec.databases.orders.roles.readonly` contains `batch`; Credential `postgres-orders.batch` existed with origin `NotIssued`; the learner ran `kubectl get credentials…` while it existed.

Goal `batch-removed`: «batch убран, и Credential исчез» / “batch removed, and its Credential is gone”. Fact: after `batch-added`, `spec.users` has no `batch`; the HelmRelease is Ready; Credential `postgres-orders.batch` and CredentialTemplate `postgres-orders.batch` do not exist; the role `batch` is dropped in the database. Hint after a failed try: «Пользователь живёт в двух местах манифеста. Остался ли он в списке ролей?» / “A user lives in two places of the manifest. Is it still in the list of roles?”.

## Engine needs (for phase 2)

- Credentials API: `mint` returns a new random password of 32 letters and digits in `status.password` and replaces the user's password within seconds; `revoke` stores a random one and returns no password; events CredentialIssued and CredentialRevoked on the application with the requester's name.
- PostgreSQL authentication at login only: an open `psql` session of `web` survives the revoke (the engine may show it if the learner kept one open); new logins with the old password fail.
- Privileges of `orders_readonly` on the existing table; `permission denied for table orders` for writes.
- Users added and removed through the manifest: CredentialTemplate and Credential follow `spec.users`; a removed user is dropped by the init job.
