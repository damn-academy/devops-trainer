# Lab draft: c1.mariadb-billing «MariaDB для старой программы» (module 4)

Lesson: `cozystack-app-teams.lab-mariadb`. Phase 2 turns this draft into `labs/mariadb-billing.ts`.

## Facts this lab relies on (Cozystack 1.8.0 source)

- Kind `MariaDB`, plural `mariadbs`, prefix `mariadb-` (`packages/system/mariadb-rd/cozyrds/mariadb.yaml`). HelmRelease and every object: `mariadb-billing`.
- `spec.users.<name>.maxUserConnections` is required by the schema; passwords cannot be set, the chart generates them into the Secret `mariadb-billing-credentials`, one key per user plus `root` (`packages/apps/mariadb/templates/secret.yaml`).
- `spec.databases.<db>.roles.admin` / `.readonly` (lists of user names) render a `Database` and `Grant` objects of mariadb-operator.
- Pods `mariadb-billing-0`, `mariadb-billing-1`; required pod anti-affinity on `kubernetes.io/hostname` (`templates/mariadb.yaml`), so each instance on its own node.
- `replicas > 1` turns on replication; mariadb-operator makes pod index 0 the primary by default and fails over automatically. The operator's `status.currentPrimary` names the primary; the tenant cannot read the operator object.
- Services visible to the tenant: `mariadb-billing`, `mariadb-billing-primary`, `mariadb-billing-secondary` (port 3306). Secrets visible through `tenantsecrets`: `mariadb-billing-credentials` and the CA projection `mariadb-billing.tenant-ca`.
- No golden transcript exists for MariaDB: the emulator's `kubectl get` columns and messages must come from mariadb-operator source of the version pinned in 1.8.0 and from the chart.

## prepare

`TENANT_ACADEMY` (tenant `academy` with quota as in the course), identity `academy-admin` (`erin@example.org`). Draft file `~/mariadb-billing.yaml` in the editor (blank below). No MariaDB exists yet.

Blank:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: MariaDB
metadata:
  name: billing
  namespace: tenant-academy
spec:
  replicas: ___        # two instances
  size: ___            # 5Gi
  users:
    app:
      maxUserConnections: ___   # 50
  databases:
    invoices:
      roles:
        admin:
        - ___          # the user app
```

## Part 1. The order (0–10 min)

RU. Программа расчёта счетов написана под MySQL, поэтому команде нужна MariaDB. Откройте заготовку `~/mariadb-billing.yaml` и впишите два экземпляра, том 5Gi, ограничение в 50 подключений для пользователя `app` и самого `app` в администраторы базы `invoices`. Поле `maxUserConnections` обязательно: без него API не примет заказ. Отправьте заказ командой `kubectl apply -f ~/mariadb-billing.yaml` и следите за ним командой `kubectl get mariadbs.apps.cozystack.io -n tenant-academy -w`, пока READY и WORKLOADS не станут True.

EN. The invoicing program is written for MySQL, so the team needs MariaDB. Open the draft `~/mariadb-billing.yaml` and fill in two instances, a 5Gi volume, a limit of 50 connections for the user `app`, and `app` itself as an administrator of the database `invoices`. The `maxUserConnections` field is required: without it the API does not accept the order. Send the order with `kubectl apply -f ~/mariadb-billing.yaml` and watch it with `kubectl get mariadbs.apps.cozystack.io -n tenant-academy -w` until READY and WORKLOADS are True.

Goals:

- `ordered`: MariaDB `billing` exists in `tenant-academy`, created by `erin@example.org`, with `replicas: 2`, user `app`, database `invoices` whose `roles.admin` contains `app`. Fact: `apps` entry of kind MariaDB with its `spec`.
- `ready`: the application is Ready and WorkloadsReady, and the learner saw a typed get with both columns True. Fact: `apps` conditions plus `typed`.
- Misconception to model: applying without `maxUserConnections` is refused by the API with the schema error of the real cozystack-api (take the text from the engine's real cozystack-api, not invented).

## Part 2. Instances and addresses (10–15 min)

RU. Команда `kubectl get pods -n tenant-academy -o wide` покажет экземпляры `mariadb-billing-0` и `mariadb-billing-1` на разных узлах: чарт запрещает двум экземплярам одной базы стоять на одном узле. Команда `kubectl get svc -n tenant-academy` покажет три Service базы. Программе, которая пишет, нужен `mariadb-billing-primary`: он всегда ведёт к основному экземпляру.

EN. The command `kubectl get pods -n tenant-academy -o wide` shows the instances `mariadb-billing-0` and `mariadb-billing-1` on different nodes: the chart forbids two instances of one database to run on the same node. The command `kubectl get svc -n tenant-academy` shows the database's three Services. A program that writes needs `mariadb-billing-primary`: it always leads to the primary.

Goals:

- `spread`: two MariaDB instances are Running on different nodes, and the learner listed pods with `-o wide` (typed, output contains `mariadb-billing-`).
- `services`: the learner listed Services and the output contains `mariadb-billing-primary` (typed).

## Part 3. The password (15–20 min)

RU. Читать объекты Secret администратор тенанта не может, а секреты приложений он читает через `tenantsecrets`. Выведите список командой `kubectl get tenantsecrets -n tenant-academy` и достаньте пароль `app` командой `kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath='{.data.app}' | base64 -d`. Для сравнения попробуйте `kubectl get secret -n tenant-academy mariadb-billing-credentials` и прочитайте отказ.

EN. The tenant administrator cannot read Secret objects, and reads applications' secrets through `tenantsecrets`. List them with `kubectl get tenantsecrets -n tenant-academy` and get the password of `app` with `kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath='{.data.app}' | base64 -d`. For comparison, try `kubectl get secret -n tenant-academy mariadb-billing-credentials` and read the refusal.

Goals:

- `password`: a typed `get tenantsecret(s) … mariadb-billing-credentials` returned the key `app` (typed, exit 0). The direct `get secret` must get the same Forbidden text as in golden `09-access-levels.txt` (secrets: no for every tenant level).

## Part 4. Write through the primary (20–25 min)

RU. Подключитесь к основному экземпляру: `mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices` и введите пароль. Запрос `SELECT @@hostname;` ответит именем основного экземпляра, `mariadb-billing-0`. Тот же экземпляр называет и статус объекта MariaDB оператора, который тенант не видит.

EN. Connect to the primary: `mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices` and enter the password. The query `SELECT @@hostname;` answers with the primary's name, `mariadb-billing-0`. The status of the operator's MariaDB object, which the tenant does not see, names the same instance.

Goals:

- `primary`: the emulator's MariaDB status names a primary (`currentPrimary`), and the learner ran `SELECT @@hostname` through `mariadb-billing-primary` and got that name. Fact: `clients` entry for MariaDB with the query and its answer; the primary from the mariadb emulator state.
- Wrong password must give the real MariaDB error `ERROR 1045 (28000): Access denied for user 'app'@'<address>' (using password: YES)`; connecting through `mariadb-billing-secondary` and writing must give the read-only refusal of a replica (`ERROR 1290 (HY000): The MariaDB server is running with the --read-only option so it cannot execute this statement`). Take both texts from MariaDB source or a real server before coding.

## Final goal without a ready command (25–30 min)

RU. Программе нужна таблица счетов. Сами, без подсказки команды, создайте в базе `invoices` таблицу счетов и добавьте в неё хотя бы одну строку, подключившись через тот адрес, который принимает запись.

EN. The program needs an invoices table. On your own, with no command given, create an invoices table in the database `invoices` and add at least one row to it, connecting through the address that accepts writes.

Goal `row`: the `clients` facts show a table in `tenant-academy/mariadb-billing` database `invoices` with at least one row, written by user `app` through `mariadb-billing-primary`. Hint names the steps in words only (password from tenantsecrets, the `-primary` address, CREATE TABLE and INSERT).
