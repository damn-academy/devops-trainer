// Lab c1.db-external «База по внешнему адресу» (module 10, lesson
// lab-db-external): the learner turns on `external` for Postgres `reports`
// with a full manifest, finds the LoadBalancer address MetalLB gave the
// Service postgres-reports-external-write, mints the password of `analyst`,
// connects to the external address with TLS and reads `daily_totals`, sees a
// connection without TLS refused by pg_hba, and at the end, without a ready
// command, closes the external access while the database keeps working.
// Sources (Cozystack v1.8.0): packages/apps/postgres/templates/external-svc.yaml
// (LoadBalancer, externalTrafficPolicy Local), values.yaml `tls.required`
// (on when external is true, for every network client) and templates/db.yaml
// (pg_hba `hostssl … scram-sha-256` then `host all all all reject`); golden
// 04-postgres-credentials.txt (mint through the Credentials API).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { psqlQueries } from '../../labs/cmd';
import { NS, app, ensureClusterQuota, isTrue } from './clusters';

const SVC = 'postgres-reports-external-write';

/** Postgres `reports` as module 10 needs it: one instance, the reader `analyst` (full spec, so that apply keeps every field). */
export const POSTGRES_REPORTS_SPEC = { replicas: 1, size: '5Gi', users: { analyst: {} }, databases: { reports: { roles: { readonly: ['analyst'] } } } };
export const POSTGRES_REPORTS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: 1
  size: 5Gi
  users:
    analyst: {}
  databases:
    reports:
      roles:
        readonly:
        - analyst
`;

const BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  # Остальные поля переписаны из заказа как есть: kubectl apply удаляет поля,
  # которые были в прошлой применённой версии и пропали из новой,
  # а без users и databases пропал бы analyst.
  replicas: 1
  size: 5Gi
  users:
    analyst: {}
  databases:
    reports:
      roles:
        readonly:
        - analyst
  external: ""      # впишите: включить внешний адрес, true без кавычек
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  # The other fields are copied from the order as they are: kubectl apply removes
  # the fields that were in the last applied version and are missing from the new one,
  # and without users and databases analyst would go.
  replicas: 1
  size: 5Gi
  users:
    analyst: {}
  databases:
    reports:
      roles:
        readonly:
        - analyst
  external: ""      # fill in: turn on the external address, true without quotes
`);

const externalService = (c: CozyFacts) => (c.services ?? c.net?.services ?? []).find((s) => s.ns === NS && s.name === SVC);
const externalAddress = (c: CozyFacts) => {
  const s = externalService(c);
  return s?.type === 'LoadBalancer' ? s.addresses[0] : undefined;
};
const analyst = (c: CozyFacts) => (c.credentials ?? []).find((x) => x.ns === NS && x.app === 'reports' && x.user === 'analyst');
/** Connections of analyst to an address that is not a Service name of the tenant (the external one). */
const outside = (c: CozyFacts) => (analyst(c)?.connections ?? []).filter((x) => !!x.address && /^\d+\.\d+\.\d+\.\d+$/.test(x.address));

export const dbExternal: CozyLab = {
  id: 'c1.db-external',
  title: bi('База по внешнему адресу', 'A database at an external address'),
  intro: bi(
    'Аналитику нужно подключиться к базе `reports` со своего ноутбука, а протокол PostgreSQL через ingress не проходит. Вы включите базе внешний адрес, найдёте его у Service, выдайте пароль аналитику и подключитесь с шифрованием, увидите, почему сервер отклоняет подключение без него, а потом сами закроете внешний доступ. Если в тенанте ещё работают приложения, испытанные в модулях 4–6, например MariaDB `billing`, лабораторная удалит их, как это сделали перед модулем 9, чтобы кластеру `front` хватило квоты, и напишет об этом над терминалом.',
    'An analyst needs to connect to the `reports` database from their laptop, and the PostgreSQL protocol does not go through ingress. You will enable an external address for the database, find it on the Service, mint the analyst’s password and connect with encryption, see why the server rejects a connection without it, and then close the external access yourself. If the tenant still runs applications tried out in modules 4 to 6, such as MariaDB `billing`, the lab deletes them, as was done before module 9, so that the `front` cluster has room in the quota, and says so above the terminal.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  files: { 'reports-external.yaml': BLANK, 'credential-request.json': '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n' },
  async setup(s) {
    // Tenant academy with the quota of module 9 (module 10 follows it), also on a direct link to an empty platform.
    await ensureClusterQuota(s);
    const exists = (await s.kubectl(['get', 'postgreses.apps.cozystack.io', 'reports', '-n', NS, '-o', 'name'])).code === 0;
    if (!exists) await s.kubectl(['create', '--save-config', '-f', '-'], POSTGRES_REPORTS);
    else if (!s.reached.length) {
      // A database left by the C0 labs gets the reader role and an internal address only.
      await s.kubectl(['patch', 'postgreses.apps.cozystack.io', 'reports', '-n', NS, '--type', 'merge', '-p', JSON.stringify({ spec: { users: { analyst: {} }, databases: { reports: { roles: { admin: null, readonly: ['analyst'] } } }, external: false } })]);
    }
    await s.until(bi('база reports', 'database reports'), async () => (await s.kubectl(['get', 'postgreses.apps.cozystack.io', 'reports', '-n', NS, '-o', 'jsonpath={.status.conditions[?(@.type=="WorkloadsReady")].status}'])).stdout.trim() === 'True');
    await s.sql(NS, 'reports', `CREATE TABLE IF NOT EXISTS db_reports.daily_totals (day date PRIMARY KEY, orders integer, revenue numeric(12,2));
      INSERT INTO db_reports.daily_totals VALUES ('2026-12-14', 412, 18240.50), ('2026-12-15', 389, 17115.00), ('2026-12-16', 451, 20310.75) ON CONFLICT DO NOTHING;
      GRANT SELECT ON db_reports.daily_totals TO reports_readonly;`);
  },
  // golden 04-postgres-credentials.txt: the Credential list of a database with its users.
  sample: {
    command: 'kubectl get credentials.core.cozystack.io -n tenant-academy',
    output: 'NAME                     APPLICATION       USER     ORIGIN      AGE\npostgres-orders.report   Postgres/orders   report   NotIssued   2m42s\npostgres-orders.web      Postgres/orders   web      Minted      2m42s',
  },
  parts: [
    {
      id: 'address',
      title: bi('Свой адрес у базы', 'An address of its own'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy. В заготовке `reports-external.yaml` переписан весь заказ базы `reports`: `kubectl apply` удаляет из приложения поля, которых нет в новом манифесте, и без `users` и `databases` база потеряла бы пользователя `analyst`. Откройте файл командой `nano reports-external.yaml`, впишите в поле `external` значение `true` и отправьте манифест командой `kubectl apply -f reports-external.yaml`.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant. The draft `reports-external.yaml` repeats the whole order of the `reports` database: `kubectl apply` removes from the application the fields missing from the new manifest, and without `users` and `databases` the database would lose the `analyst` user. Open the file with `nano reports-external.yaml`, set the `external` field to `true` and send the manifest with `kubectl apply -f reports-external.yaml`.',
        ),
        bi(
          'Чарт Postgres создаст Service `postgres-reports-external-write` типа LoadBalancer, а MetalLB выдаст ему адрес из пула платформы. Следите за Service тенанта командой `kubectl get svc -n tenant-academy -w`, пока в столбце EXTERNAL-IP у `postgres-reports-external-write` не появится адрес вместо `<pending>`, и запомните его: по нему аналитик будет подключаться со своего ноутбука. Порт 5432 на этом адресе виден всем, кто может до него достучаться, и защищён только паролем и TLS, поэтому наружу пускают пользователя с правом чтения и только на время, пока доступ нужен.',
          'The Postgres chart creates the `postgres-reports-external-write` Service of type LoadBalancer, and MetalLB gives it an address from the platform’s pool. Watch the tenant’s Services with `kubectl get svc -n tenant-academy -w` until `postgres-reports-external-write` shows an address instead of `<pending>` in the EXTERNAL-IP column, and note it: the analyst will connect to it from their laptop. Port 5432 at this address is open to anyone who can reach it and is protected only by the password and TLS, so only a read-only user is let in from outside, and only for as long as the access is needed.',
        ),
      ],
      goals: [
        {
          id: 'external',
          text: bi('У базы reports включён внешний доступ, и она снова Ready', 'External access is on for the `reports` database, and it is Ready again'),
          hint: bi('Впишите `external: true` в `reports-external.yaml` и наберите `kubectl apply -f reports-external.yaml`.', 'Put `external: true` in `reports-external.yaml` and type `kubectl apply -f reports-external.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            return !!a && a.spec.external === true && isTrue(a) && !!(a.spec.users as Record<string, unknown> | undefined)?.analyst;
          },
        },
        {
          id: 'address',
          text: bi('Внешний адрес Service postgres-reports-external-write найден', 'You found the external address of the `postgres-reports-external-write` Service'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy -w` и дождитесь адреса в столбце EXTERNAL-IP.', 'Type `kubectl get svc -n tenant-academy -w` and wait for an address in the EXTERNAL-IP column.'),
          check: (f) => {
            const ip = externalAddress(f.c);
            return !!ip && f.c.typed.some((t) => [0, 130, -1].includes(t.exit) && /\bget\s+(svc|services?)\b/.test(t.line) && t.out.includes(SVC) && t.out.includes(ip));
          },
        },
      ],
    },
    {
      id: 'connect',
      title: bi('Подключение аналитика', 'The analyst connects'),
      minutes: '8–18',
      body: [
        bi(
          'Выдайте пароль пользователя `analyst` запросом к Credentials API, как в модуле 3: `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`. Ответ содержит пароль; скопируйте его.',
          'Mint the password of the `analyst` user with a request to the Credentials API, as in module 3: `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`. The response contains the password; copy it.',
        ),
        bi(
          'Подключитесь к внешнему адресу так, как подключился бы аналитик: `psql "host=<адрес> user=analyst dbname=reports sslmode=require"`, введите пароль и прочитайте таблицу запросом `SELECT * FROM daily_totals;`. Строка `SSL connection` под приветствием psql показывает, что соединение зашифровано. Режим `require` при этом не проверяет сертификат сервера; на ноутбуке аналитика вместо него ставят `sslmode=verify-full` и `sslrootcert` с сертификатом центра из секрета `postgres-reports.tenant-ca`, а в учебной среде достаточно `require`. Выйдите командой `\\q` и попробуйте то же подключение с `sslmode=disable`: сервер отклонит его ещё до проверки пароля, и в ответе будет сказано почему.',
          'Connect to the external address the way the analyst would: `psql "host=<address> user=analyst dbname=reports sslmode=require"`, enter the password and read the table with `SELECT * FROM daily_totals;`. The line `SSL connection` below psql’s greeting shows that the connection is encrypted. The `require` mode does not check the server’s certificate, though; on the analyst’s laptop it is replaced with `sslmode=verify-full` and `sslrootcert` pointing to the authority’s certificate from the `postgres-reports.tenant-ca` secret, while in the lab environment `require` is enough. Leave with `\\q` and try the same connection with `sslmode=disable`: the server rejects it before it even checks the password, and the response says why.',
        ),
        bi(
          'Чарт включает это правило вместе с внешним адресом и применяет его ко всем подключениям по сети, в том числе от подов тенанта: сеть не отличает их от чужого клиента. Сервис тенанта, который подключается к `postgres-reports-rw` без шифрования, после включения `external` тоже получит отказ.',
          'The chart turns this rule on together with the external address and applies it to every network connection, the tenant’s pods included: the network cannot tell them from an outside client. A tenant service that connects to `postgres-reports-rw` without encryption is rejected too once `external` is on.',
        ),
      ],
      goals: [
        {
          id: 'minted',
          text: bi('Пароль пользователя analyst выдан', 'The password of the `analyst` user is minted'),
          hint: bi('Наберите запрос `mint` к Credential `postgres-reports.analyst`, как написано в шаге.', 'Send the `mint` request for the `postgres-reports.analyst` Credential, as the step says.'),
          check: (f) => { const a = analyst(f.c); return !!a && a.state === 'Minted' && a.mints >= 1; },
        },
        {
          id: 'tls-in',
          text: bi('Аналитик подключился к внешнему адресу с шифрованием и прочитал daily_totals', 'The analyst connected to the external address with encryption and read `daily_totals`'),
          hint: bi('Наберите `psql "host=<адрес> user=analyst dbname=reports sslmode=require"`, вставьте пароль и выполните `SELECT * FROM daily_totals;`.', 'Type `psql "host=<address> user=analyst dbname=reports sslmode=require"`, paste the password and run `SELECT * FROM daily_totals;`.'),
          check: (f) => outside(f.c).some((x) => x.tls && x.result === 'ok') && psqlQueries(f.c).some((q) => /\bdaily_totals\b/i.test(q.sql) && /\(\d+ rows?\)/.test(q.out)),
        },
        {
          id: 'plain-refused',
          text: bi('Подключение к внешнему адресу без шифрования получило отказ pg_hba', 'A connection to the external address without encryption was rejected by pg_hba'),
          hint: bi('Повторите подключение с `sslmode=disable` вместо `sslmode=require`.', 'Repeat the connection with `sslmode=disable` instead of `sslmode=require`.'),
          check: (f) => outside(f.c).some((x) => x.tls === false && /pg_hba\.conf rejects connection/.test(x.result)),
        },
      ],
    },
    {
      id: 'close',
      title: bi('Закрыть внешний доступ', 'Close the external access'),
      minutes: '18–25',
      body: [
        bi(
          'Отчёт построен, и оставлять базу открытой больше незачем. Закройте внешний доступ к `reports` и убедитесь, что у базы больше нет внешнего адреса, а сама база продолжает работать для сервисов тенанта: подключитесь к ней по имени Service внутри тенанта. Готовой команды здесь нет.',
          'The report is built, and there is no reason to keep the database open any longer. Close the external access to `reports` and make sure the database no longer has an external address while it keeps working for the tenant’s services: connect to it by its Service name inside the tenant. No command is given here.',
        ),
      ],
      goals: [
        {
          id: 'closed',
          text: bi('Внешний доступ к reports закрыт, Service postgres-reports-external-write удалён', 'External access to `reports` is closed, the `postgres-reports-external-write` Service is gone'),
          hint: bi('Внешний доступ включало одно поле спецификации; верните его в прежнее значение любым способом, которым вы меняли приложение, и сохраните остальные поля заказа.', 'One field of the spec turned the external access on; set it back by any of the ways you changed the application, and keep the other fields of the order.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            // Counts once the access was opened (goal external), in whatever order the steps went:
            // closing it before connecting did not count (personas C1 round 2, 18.12.2026).
            return f.done.has('external') && !!a && a.spec.external !== true && !!(a.spec.users as Record<string, unknown> | undefined)?.analyst && !externalService(f.c);
          },
        },
        {
          id: 'still-ready',
          text: bi('База reports готова и принимает подключения внутри тенанта', 'The `reports` database is ready and accepts connections inside the tenant'),
          hint: bi('Внутри тенанта база доступна по имени Service, которое всегда ведёт к основному экземпляру; войдите как `analyst` с тем же паролем.', 'Inside the tenant the database is reached by the name of the Service that always points to the primary; sign in as `analyst` with the same password.'),
          check: (f) => {
            const at = f.done.get('closed');
            const a = app(f.c, 'Postgres', 'reports');
            return at !== undefined && isTrue(a) && isTrue(a, 'workloadsReady')
              && (analyst(f.c)?.connections ?? []).some((x) => x.result === 'ok' && !!x.address && /^postgres-reports-r[wo]?\b/.test(x.address) && x.at >= Date.now() - (f.now - at) - 5000);
          },
        },
      ],
    },
  ],
};

