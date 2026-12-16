# Lab draft: c1.rabbitmq-jobs «Очередь задач для счетов» (module 5)

Lesson: `cozystack-app-teams.lab-rabbitmq`. Phase 2 turns this draft into `labs/rabbitmq-jobs.ts`.

## Facts this lab relies on (Cozystack 1.8.0 source)

- Kind `RabbitMQ`, prefix `rabbitmq-`. HelmRelease and RabbitmqCluster `rabbitmq-jobs`, image `rabbitmq:<v4.2>-management`.
- Values (`packages/apps/rabbitmq/values.yaml`): `replicas` (3), `size` (10Gi), `users.<name>.password` (optional), `vhosts.<name>.roles.admin` / `.readonly` (lists of user names), `external`, `tls`.
- Per user: topology-operator `User` `rabbitmq-jobs-<user>` importing Secret `rabbitmq-jobs-<user>-credentials` (`username`, `password`; label `apps.cozystack.io/user-secret: "true"`, so the tenant reads it through `tenantsecrets`). Password: from values, else kept from the existing Secret, else `randAlphaNum 16`.
- Per vhost: `Vhost` `rabbitmq-jobs-<vhost>`; per role member a `Permission` `rabbitmq-jobs-<vhost>-<user>`: admin `configure/write/read: ".*"`, readonly only `read: ".*"`. A user in no role gets no Permission on the vhost.
- Services visible to the tenant: `rabbitmq-jobs` (AMQP 5672, management 15672); secrets: `rabbitmq-jobs-default-user` plus the user secrets.
- The chart gives users no tags, so a user from `spec.users` cannot use the management HTTP API. `rabbitmqadmin` (which the design names) talks to that API and would be refused for such users with `401 Unauthorized`, not with a vhost refusal. Phase 2 must choose: an AMQP client in the tab (publish, get, ack over 5672), or `rabbitmqadmin` with the default user from `rabbitmq-jobs-default-user` for setup and an AMQP client for the users. The lesson text names no particular client; this draft assumes an AMQP client `amqp-publish` / `amqp-get` style or a small `rabbitmq` command of the tab.
- Refusal for a user without permission on the vhost, AMQP connection.open: `ACCESS_REFUSED - access to vhost 'invoices' refused for user 'reports'` (from `rabbit_access_control`; check the exact text in the RabbitMQ source of the pinned version). Publishing as `audit` (read only) to a queue: `ACCESS_REFUSED - write access to exchange 'amq.default' in vhost 'invoices' refused for user 'audit'` (check likewise).
- No golden transcript exists for RabbitMQ.

## prepare

`TENANT_ACADEMY`, identity `academy-admin`. Draft `~/rabbitmq-jobs.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: RabbitMQ
metadata:
  name: jobs
  namespace: tenant-academy
spec:
  replicas: 3
  size: 5Gi
  users:
    billing: {}
    audit: {}
    reports: {}
  vhosts:
    invoices:
      roles:
        admin:
        - ___          # the user who publishes and takes tasks
        readonly:
        - ___          # the user who only reads
```

## Part 1. The order (0–10 min)

RU. Программе расчёта счетов нужна очередь задач. В заготовке три пользователя и vhost `invoices`: впишите `billing` в роль `admin`, `audit` в роль `readonly`, а `reports` не вписывайте никуда. Отправьте заказ и дождитесь Ready и WorkloadsReady.

EN. The invoicing program needs a task queue. The draft has three users and the vhost `invoices`: put `billing` in the `admin` role, `audit` in the `readonly` role, and `reports` nowhere. Send the order and wait for Ready and WorkloadsReady.

Goals:
- `ordered`: RabbitMQ `jobs` with vhost `invoices`, `roles.admin` = [billing], `roles.readonly` contains audit, `reports` in users and in no role. Fact: `apps`.
- `ready`: Ready and WorkloadsReady True seen in a typed get.

## Part 2. Address and password (10–15 min)

RU. Найдите Service `rabbitmq-jobs` и прочитайте пароль `billing`: `kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-billing-credentials -o jsonpath='{.data.password}' | base64 -d`.

EN. Find the Service `rabbitmq-jobs` and read the password of `billing`: `kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-billing-credentials -o jsonpath='{.data.password}' | base64 -d`.

Goal `password`: typed get of tenantsecret `rabbitmq-jobs-billing-credentials`, exit 0.

## Part 3. Publish and take a task (15–24 min)

RU. От имени `billing` объявите в vhost `invoices` очередь `invoices`, опубликуйте задание `{"order":1042}` и заберите его с подтверждением. Затем попробуйте от имени `audit` опубликовать задание и прочитайте отказ: роль `readonly` даёт только чтение.

EN. As `billing` declare the queue `invoices` in the vhost `invoices`, publish the task `{"order":1042}` and take it with an acknowledgement. Then try to publish a task as `audit` and read the refusal: the `readonly` role gives reading only.

Goals:
- `published`: `clients` fact: a message published by `billing` to queue `invoices` in vhost `invoices`.
- `taken`: `clients` fact: the message was consumed and acknowledged (queue length back to 0).
- `audit-refused` (optional, not required for completion): a publish by `audit` refused with the write-access text.

## Final goal without a ready command (24–30 min)

RU. Отчётному сервису доступ к очереди счетов не положен. Сами, без подсказки команды, попробуйте подключиться к vhost `invoices` от имени `reports` с его настоящим паролем и прочитайте, что ответит брокер.

EN. The reporting service must not have access to the invoice queue. On your own, with no command given, try to connect to the vhost `invoices` as `reports` with its real password and read what the broker answers.

Goal `reports-refused`: a `clients` connection attempt by `reports` with the correct password (read from `rabbitmq-jobs-reports-credentials`) to vhost `invoices` ended with the vhost access refusal. A wrong password does not count: the hint says the point is the missing permission, not the password.
