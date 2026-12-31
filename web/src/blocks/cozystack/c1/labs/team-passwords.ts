// Lab c1.team-passwords «Пароли команды» (module 3, lesson
// lab-team-passwords), as the administrator of tenant academy: the learner
// mints a password for web and writes an order, sees report refused a write,
// revokes the password of web and is refused with the old one, mints a new
// one, and adds and removes the user batch through the manifest, watching its
// Credential follow spec.users.
// Sources: goldens/1.8.0 transcripts 03, 04 and 09; cozystack v1.8.0
// pkg/registry/core/credential (mint, revoke), packages/apps/postgres
// templates/credentials.yaml and init-script.yaml; PostgreSQL's messages
// `permission denied for table orders` and `password authentication failed`.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CredentialFact } from '../../../../engine/cozystack-kw/lab-types';
import { commandsOf, flag, kubectlTyped, parsePsql, psqlQueries } from '../../labs/cmd';
import { CREDENTIAL_REQUEST, NS, POSTGRES_ORDERS, SEED_ORDERS_TABLE, TENANT_ACADEMY, app, ensureAbsent, ensureOrders, getJson, isTrue, release, typedOk } from './common';

const WHO = 'academy-admin';
const MINT = (user: string) => `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.${user}/mint -f credential-request.json`;
const REVOKE = 'kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/revoke -f credential-request.json';

const ORDERS_USERS_BLANK = bi(`# База заказов. Добавьте пользователя batch для ночной выгрузки и дайте ему только чтение.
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
        admin:
        - web
        readonly:
        - report
`, `# The orders database. Add the user batch for the nightly export and give it read-only access.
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
        admin:
        - web
        readonly:
        - report
`);

const cred = (c: CozyFacts, user: string): CredentialFact | undefined => (c.credentials ?? []).find((x) => x.ns === NS && x.app === 'orders' && x.user === user);
/** Connection attempts of a user to orders, oldest first. */
const tries = (c: CozyFacts, user: string) => (c.credentialConnections ?? []).filter((x) => x.ns === NS && x.app === 'orders' && x.kind === 'Postgres' && x.user === user);
const orderRows = (c: CozyFacts) => c.sql[`${NS}/postgres-orders`]?.['db_orders.orders'] ?? 0;
const REFUSED = /password authentication failed for user "web"/;
/** The queries the learner ran through psql as `user` (a session or -c, any order of the connection words). */
const queriesAs = (c: CozyFacts, user: string) => psqlQueries(c).filter((q) => q.user === user);
/** An INSERT that went through as `user`. */
const wroteAs = (c: CozyFacts, user: string) => queriesAs(c, user).some((q) => /^\s*insert\b/i.test(q.sql) && /INSERT 0 1/.test(q.out));
/** A mint request for `user` that returned a password, typed in this lab, with the flags in any order. */
const mintedNow = (c: CozyFacts, user: string) => kubectlTyped(c, (k) => k.verb === 'create' && new RegExp(`credentials/postgres-orders\\.${user}/mint$`).test(flag(k, 'raw') ?? ''), ['"password"'], WHO).length > 0;

export const teamPasswords: CozyLab = {
  id: 'c1.team-passwords',
  title: bi('Пароли команды', 'The team’s passwords'),
  intro: bi(
    'Сервис заказов пишет в базу от имени пользователя web, а отчёты читают её от имени пользователя report. Вы выдадите им пароли через Credentials API, проверите, что report только читает, смените пароль web так, как это делают после утечки, затем без простоя переведёте сервис на второго пользователя web2 и добавите пользователя для ночной выгрузки через манифест базы, а потом уберёте его.',
    'The order service writes to the database as the user web, and the reports read it as the user report. You will mint their passwords through the Credentials API, check that report only reads, change the password of web the way it is done after a leak, then move the service to a second user web2 without downtime, and add a user for the nightly export through the database’s manifest, and then remove it.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY, POSTGRES_ORDERS],
  async setup(p) {
    // The Redis cache and the machine of the quota lab of module 2 only filled the quota; changes of orders need room for the chart's jobs.
    await ensureAbsent(p, 'redises', 'cache');
    await ensureAbsent(p, 'vminstances', 'demo');
    await ensureOrders(p);
    await p.sql(NS, 'orders', SEED_ORDERS_TABLE);
    // The manifest in the home folder is the order as it runs now: an earlier lab may have grown the
    // volume (which cannot shrink back) or changed the preset, and applying the file must change only the users.
    const spec = (await getJson(p, 'postgreses.apps.cozystack.io', '-n', NS, 'orders'))?.spec ?? {};
    const size = String(spec.size ?? '2Gi'), preset = String(spec.resourcesPreset ?? 't1.micro'), replicas = Number(spec.replicas ?? 2);
    p.setFile('orders-users.yaml', bi(
      ORDERS_USERS_BLANK.ru.replace('replicas: 2', `replicas: ${replicas}`).replace('size: 2Gi', `size: ${size}`).replace('resourcesPreset: t1.micro', `resourcesPreset: ${preset}`),
      ORDERS_USERS_BLANK.en.replace('replicas: 2', `replicas: ${replicas}`).replace('size: 2Gi', `size: ${size}`).replace('resourcesPreset: t1.micro', `resourcesPreset: ${preset}`),
    ));
  },
  files: { 'credential-request.json': CREDENTIAL_REQUEST },
  sample: {
    command: 'kubectl get credentials.core.cozystack.io -n tenant-academy',
    output: 'NAME                     APPLICATION       USER     ORIGIN      AGE\npostgres-orders.report   Postgres/orders   report   NotIssued   4m\npostgres-orders.web      Postgres/orders   web      Minted      4m',
  },
  parts: [
    {
      id: 'web',
      title: bi('Пароль для web', 'A password for web'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy. Посмотрите, какие объекты Credential есть у тенанта, командой `kubectl get credentials.core.cozystack.io -n tenant-academy`. У каждого пользователя из `spec.users` базы `orders` есть свой объект, а столбец ORIGIN показывает, выдан ли пароль.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant. See which Credential objects the tenant has: `kubectl get credentials.core.cozystack.io -n tenant-academy`. Every user in `spec.users` of the `orders` database has its own object, and the ORIGIN column shows whether a password has been minted.',
        ),
        bi(
          `Выдайте пароль пользователю \`web\` командой \`${MINT('web')}\`. Пароль стоит в поле \`password\` ответа, и платформа показывает его только один раз. Скопируйте его, выделив мышью, и войдите в базу: \`psql -h postgres-orders-rw.tenant-academy -U web orders\`, а на запрос пароля вставьте его и нажмите Enter. В базе уже есть таблица заказов. Добавьте заказ командой \`INSERT INTO orders (item) VALUES ('lamp');\` и выйдите из psql командой \`\\q\`.`,
          `Mint a password for the \`web\` user with \`${MINT('web')}\`. The password is in the \`password\` field of the response, and the platform shows it only once. Copy it by selecting it with the mouse and sign in to the database: \`psql -h postgres-orders-rw.tenant-academy -U web orders\`, then paste the password at the prompt and press Enter. The database already has a table of orders. Add an order with \`INSERT INTO orders (item) VALUES ('lamp');\` and leave psql with \`\\q\`.`,
        ),
      ],
      goals: [
        {
          id: 'web-minted',
          text: bi('Пароль web выдан', 'The password of web is minted'),
          hint: bi(`Наберите \`${MINT('web')}\`.`, `Type \`${MINT('web')}\`.`),
          check: (f) => cred(f.c, 'web')?.state === 'Minted' && mintedNow(f.c, 'web'),
        },
        {
          id: 'web-wrote',
          text: bi('web вошёл с паролем и записал заказ', 'web signed in with the password and wrote an order'),
          hint: bi('Наберите `psql -h postgres-orders-rw.tenant-academy -U web orders`, вставьте пароль, затем `INSERT INTO orders (item) VALUES (\'lamp\');`.', 'Type `psql -h postgres-orders-rw.tenant-academy -U web orders`, paste the password, then `INSERT INTO orders (item) VALUES (\'lamp\');`.'),
          check: (f) => f.done.has('web-minted') && tries(f.c, 'web').some((x) => x.result === 'ok') && orderRows(f.c) >= 4,
        },
      ],
    },
    {
      id: 'report',
      title: bi('report только читает', 'report only reads'),
      minutes: '8–15',
      body: [
        bi(
          `Выдайте пароль пользователю \`report\` тем же запросом, \`${MINT('report')}\`, войдите от его имени командой \`psql -h postgres-orders-rw.tenant-academy -U report orders\` и посчитайте заказы: \`SELECT count(*) FROM orders;\`. Затем попробуйте добавить заказ, как в первой части, и прочитайте ответ базы.`,
          `Mint a password for the \`report\` user with the same request, \`${MINT('report')}\`, sign in as that user with \`psql -h postgres-orders-rw.tenant-academy -U report orders\` and count the orders: \`SELECT count(*) FROM orders;\`. Then try to add an order as in the first part, and read the database’s response.`,
        ),
      ],
      goals: [
        {
          id: 'report-refused',
          text: bi('report прочитал заказы, но не смог записать', 'report read the orders but could not write'),
          hint: bi('Цели нужны оба запроса от имени пользователя report: чтение `SELECT count(*) FROM orders;`, которое пройдёт, и запись `INSERT INTO orders (item) VALUES (\'lamp\');`, которую база отклонит.', 'The goal needs both queries as the user report: the read `SELECT count(*) FROM orders;`, which goes through, and the write `INSERT INTO orders (item) VALUES (\'lamp\');`, which the database rejects.'),
          check: (f) => tries(f.c, 'report').some((x) => x.result === 'ok')
            && queriesAs(f.c, 'report').some((q) => /^\s*select\s+count/i.test(q.sql) && /^\s*\d+\s*$/m.test(q.out))
            && queriesAs(f.c, 'report').some((q) => /^\s*(insert|update|delete)\b/i.test(q.sql) && /permission denied for table orders/.test(q.out)),
        },
      ],
    },
    {
      id: 'revoke',
      title: bi('Отозвать и выдать заново', 'Revoke and mint again'),
      minutes: '15–25',
      body: [
        bi(
          `Допустим, пароль \`web\` попал в общий чат. Отзовите его тем же запросом, но с подресурсом \`revoke\`: \`${REVOKE}\`. Посмотрите на столбец ORIGIN в списке объектов Credential: значение \`Revoked\` появляется не в ту же секунду, поэтому, если там ещё \`Minted\`, повторите команду через пару секунд. Затем попробуйте войти как \`web\` со старым паролем. Затем выдайте новый пароль и войдите с ним. Кто и когда выдал и отозвал пароли, записано в событиях приложения \`orders\` с причинами \`CredentialIssued\` и \`CredentialRevoked\`. Среди событий тенанта много чужих, от Redis и машины \`demo\`, поэтому выведите только события базы, по порядку времени: \`kubectl get events -n tenant-academy --field-selector involvedObject.kind=Postgres,involvedObject.name=orders --sort-by=.lastTimestamp\`. Самые свежие окажутся внизу, и в столбце MESSAGE будет написано, чей пароль и кем выдан или отозван.`,
          `Suppose the password of \`web\` got into a shared chat. Revoke it with the same request, but with the \`revoke\` subresource: \`${REVOKE}\`. Look at the ORIGIN column in the list of Credential objects: \`Revoked\` does not appear in the same second, so if it still says \`Minted\`, repeat the command a couple of seconds later. Then try to sign in as \`web\` with the old password. Then mint a new password and sign in with it. Who minted and revoked passwords, and when, is recorded in the events of the \`orders\` application with the reasons \`CredentialIssued\` and \`CredentialRevoked\`. The tenant has many other events, from Redis and the \`demo\` machine, so list only the database’s events, in time order: \`kubectl get events -n tenant-academy --field-selector involvedObject.kind=Postgres,involvedObject.name=orders --sort-by=.lastTimestamp\`. The newest are at the bottom, and the MESSAGE column says whose password was minted or revoked and by whom.`,
        ),
      ],
      goals: [
        {
          id: 'web-revoked',
          text: bi('Старый пароль web получил отказ', 'The old password of web was rejected'),
          hint: bi(`Наберите \`${REVOKE}\`, потом войдите как web со старым паролем.`, `Type \`${REVOKE}\`, then sign in as web with the old password.`),
          check: (f) => (cred(f.c, 'web')?.revokes ?? 0) >= 1 && !!typedOk(f.c, /credentials\/postgres-orders\.web\/revoke/, [], WHO)
            && f.c.typed.some((x) => commandsOf(x.line).some((a) => parsePsql(a)?.user === 'web') && REFUSED.test(x.out)),
        },
        {
          id: 'web-again',
          text: bi('Новый пароль web работает', 'The new password of web works'),
          hint: bi(`Наберите \`${MINT('web')}\` и войдите с новым паролем.`, `Type \`${MINT('web')}\` and sign in with the new password.`),
          check: (f) => {
            if (!f.done.has('web-revoked')) return false;
            const w = tries(f.c, 'web');
            const failed = w.map((x) => REFUSED.test(x.result)).lastIndexOf(true);
            return (cred(f.c, 'web')?.mints ?? 0) >= 2 && failed >= 0 && w.slice(failed + 1).some((x) => x.result === 'ok');
          },
        },
      ],
    },
    {
      // The planned change without downtime that lesson credentials-api teaches (personas C1 round 2,
      // 18.12.2026: the lab had only the emergency change after a leak).
      id: 'rollover',
      title: bi('Смена пароля без простоя', 'A password change without downtime'),
      minutes: '25–33',
      body: [
        bi(
          'Отзыв в прошлой части прервал работу сервиса: пока новый пароль не попал в его настройки, каждое новое подключение от имени `web` получало отказ. После утечки иначе нельзя, а плановую смену пароля делают без простоя, через второго пользователя с теми же правами на данные. Менять схему таблиц, которые `web` создал от своего имени, `web2` не сможет, потому что их владелец — `web`, поэтому такие миграции на время смены пароля откладывают. Откройте манифест базы командой `nano orders-users.yaml`, добавьте в `spec.users` строку `web2: {}`, а в роли `admin` базы `orders` строку `- web2` и примените файл командой `kubectl apply -f orders-users.yaml`. Дождитесь, пока у `web2` появится объект Credential, и выдайте ему пароль запросом `mint`, как для `web`.',
          'The revoke in the previous part interrupted the service: until the new password reached its settings, every new connection as `web` was rejected. After a leak there is no other way, while a planned password change is done without downtime, through a second user with the same privileges on the data. `web2` cannot change the schema of the tables `web` created under its own name, because `web` owns them, so such migrations wait until the password change is over. Open the database’s manifest with `nano orders-users.yaml`, add the line `web2: {}` under `spec.users` and the line `- web2` under the `admin` role of the `orders` database, and apply the file with `kubectl apply -f orders-users.yaml`. Wait until `web2` has a Credential object, and mint its password with a `mint` request, as for `web`.',
        ),
        bi(
          'Теперь сервис переходит на `web2`: войдите от его имени командой `psql -h postgres-orders-rw.tenant-academy -U web2 orders` и добавьте заказ, как в первой части. Пока сервис переключается, `web` продолжает работать, поэтому ни одно подключение не получает отказ. Когда новый пользователь пишет заказы, отзовите пароль `web` тем же запросом `revoke`, что в прошлой части: старый пароль больше никому не нужен.',
          'Now the service moves to `web2`: sign in as that user with `psql -h postgres-orders-rw.tenant-academy -U web2 orders` and add an order as in the first part. While the service switches, `web` keeps working, so no connection is rejected. Once the new user writes orders, revoke the password of `web` with the same `revoke` request as in the previous part: nobody needs the old password any more.',
        ),
      ],
      goals: [
        {
          id: 'web2-wrote',
          text: bi('web2 получил пароль и записал заказ', 'web2 got a password and wrote an order'),
          hint: bi('Пользователя записывают в манифест дважды, в `spec.users` и в роль `admin`, а пароль ему выдаёт запрос `mint` к Credential `postgres-orders.web2`.', 'A user appears in two places of the manifest: under `spec.users` and in the `admin` role. A `mint` request for the `postgres-orders.web2` Credential issues the password.'),
          check: (f) => (cred(f.c, 'web2')?.mints ?? 0) >= 1 && tries(f.c, 'web2').some((x) => x.result === 'ok') && wroteAs(f.c, 'web2'),
        },
        {
          id: 'web-retired',
          text: bi('После перехода на web2 пароль web отозван', 'After the move to web2 the password of web is revoked'),
          hint: bi('Отзовите пароль `web` запросом `revoke`, как в прошлой части, уже после того, как `web2` записал заказ.', 'Revoke the password of `web` with a `revoke` request, as in the previous part, after `web2` has written an order.'),
          check: (f) => {
            const at = f.done.get('web2-wrote');
            return at !== undefined && cred(f.c, 'web')?.state === 'Revoked' && f.c.typed.some((x) => x.at >= at && x.exit === 0 && /credentials\/postgres-orders\.web\/revoke/.test(x.line));
          },
        },
      ],
    },
    {
      id: 'batch',
      title: bi('Пользователь batch', 'The user batch'),
      minutes: '33–43',
      body: [
        bi(
          'Эту задачу решите сами, без готовой команды. Ночной выгрузке нужен свой пользователь `batch`, который только читает базу `orders`. В домашней папке лежит манифест базы `orders-users.yaml`, такой же, как работающий сейчас заказ. Добавьте в него пользователя `batch` с правом только читать, примените файл и найдите объект Credential нового пользователя. Потом уберите `batch` из манифеста, примените файл снова и проверьте, что объекта больше нет.',
          'Solve this task yourself, with no command given. The nightly export needs a user of its own, `batch`, that only reads the `orders` database. Your home directory has the database’s manifest, `orders-users.yaml`, the same as the order running now. Add the `batch` user with read-only privileges to it, apply the file and find the new user’s Credential object. Then remove `batch` from the manifest, apply the file again and check that the object is gone.',
        ),
      ],
      goals: [
        {
          id: 'batch-added',
          text: bi('У batch появился свой Credential', 'batch got a Credential of its own'),
          hint: bi('Пользователь появляется в двух местах манифеста, в списке пользователей и в ролях базы.', 'A user appears in two places of the manifest: in the list of users and in the database’s roles.'),
          answer: bi('Добавьте в `spec.users` строку `batch: {}`, а в `readonly` строку `- batch`, наберите `kubectl apply -f orders-users.yaml` и `kubectl get credentials.core.cozystack.io -n tenant-academy`.', 'Add `batch: {}` under `spec.users` and `- batch` under `readonly`, type `kubectl apply -f orders-users.yaml` and `kubectl get credentials.core.cozystack.io -n tenant-academy`.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            const roles = (a?.spec.databases as Record<string, { roles?: { readonly?: string[]; admin?: string[] } }> | undefined)?.orders?.roles;
            return !!(a?.spec.users as Record<string, unknown> | undefined)?.batch && !!roles?.readonly?.includes('batch') && !roles?.admin?.includes('batch')
              && !!cred(f.c, 'batch') && !!typedOk(f.c, /\bget\s+credentials(\.core\.cozystack\.io)?\b/, ['postgres-orders.batch'], WHO);
          },
        },
        {
          id: 'batch-removed',
          text: bi('batch убран, и его Credential исчез', 'batch is removed, and its Credential is gone'),
          hint: bi('Пользователь записан в двух местах манифеста. Остался ли он в списке ролей?', 'A user lives in two places of the manifest. Is it still in the list of roles?'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            const roles = (a?.spec.databases as Record<string, { roles?: { readonly?: string[] } }> | undefined)?.orders?.roles;
            return f.done.has('batch-added') && !!a && !(a.spec.users as Record<string, unknown> | undefined)?.batch && !roles?.readonly?.includes('batch')
              && !cred(f.c, 'batch') && isTrue(a) && release(f.c, 'postgres-orders')?.ready?.status === 'True';
          },
        },
      ],
    },
  ],
};
