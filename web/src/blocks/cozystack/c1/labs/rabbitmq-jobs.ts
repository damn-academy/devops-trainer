// Lab c1.rabbitmq-jobs «Очередь задач для счетов» (module 5, lesson
// cozystack-app-teams.lab-rabbitmq), as the administrator of tenant academy.
// Facts: packages/apps/rabbitmq of v1.8.0 (users, vhosts.<name>.roles.admin
// and .readonly; per user a topology User and the Secret
// rabbitmq-jobs-<user>-credentials visible through tenantsecrets; per role
// member a Permission: admin configure/write/read ".*", readonly read ".*";
// the users get no tags, so the management API refuses them). The clients are
// rabbitmq-c's amqp-tools on AMQP port 5672; the broker's replies are those of
// rabbit_reader and rabbit_access_control (NOT_ALLOWED on the vhost,
// ACCESS_REFUSED on a resource).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, TypedFact } from '../../../../engine/cozystack-kw/lab-types';
import { commandsOf } from '../../labs/cmd';
import { NS, ACADEMY, app, connections, isTrue, typedOk, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';

const RABBITMQ_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: RabbitMQ
metadata:
  name: jobs
  namespace: tenant-academy
spec:
  replicas: 3
  size: 5Gi
  resourcesPreset: t1.small
  users:
    billing: {}
    audit: {}
    reports: {}
  vhosts:
    invoices:
      roles:
        admin:
        - ""          # впишите: пользователь, который публикует и забирает задания
        readonly:
        - ""          # впишите: пользователь, который только читает
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: RabbitMQ
metadata:
  name: jobs
  namespace: tenant-academy
spec:
  replicas: 3
  size: 5Gi
  resourcesPreset: t1.small
  users:
    billing: {}
    audit: {}
    reports: {}
  vhosts:
    invoices:
      roles:
        admin:
        - ""          # fill in: the user who publishes and takes tasks
        readonly:
        - ""          # fill in: the user who only reads
`);

type Roles = { admin?: unknown[]; readonly?: unknown[] };
const roles = (c: CozyFacts): Roles | undefined => ((app(c, 'RabbitMQ', 'jobs')?.spec.vhosts ?? {}) as Record<string, { roles?: Roles }>).invoices?.roles;
const URL_RE = (user: string) => new RegExp(`^amqp://${user}:[^@\\s]+@rabbitmq-jobs(\\.tenant-academy)?(\\.svc)?(\\.cluster\\.local)?(:5672)?/invoices$`);
/** The amqp-tools commands of a typed line, with the address of --url (= or a space, quoted or not) and the queue or routing key. */
const amqp = (line: string, prog: string) => commandsOf(line).filter((a) => a[0] === prog).map((a) => {
  const val = (...names: string[]) => { for (let i = 1; i < a.length; i++) { for (const n of names) { if (a[i] === n) return a[i + 1]; if (n.startsWith('--') && a[i].startsWith(`${n}=`)) return a[i].slice(n.length + 1); } } return undefined; };
  return { url: val('--url', '-u') ?? '', key: val('-r', '--routing-key'), queue: val('-q', '--queue') };
});
/** A typed amqp-tools command `prog` that ran (exit 0) as `user` on vhost invoices. */
const amqpRan = (c: CozyFacts, prog: string, user: string, ok: (x: { key?: string; queue?: string }, t: TypedFact) => boolean = () => true) =>
  c.typed.filter((t) => t.exit === 0 && amqp(t.line, prog).some((x) => URL_RE(user).test(x.url) && ok(x, t)));
const queue = (c: CozyFacts) => c.clients?.rabbitmq?.[`${NS}/rabbitmq-jobs/invoices/invoices`];

export const rabbitmqJobs: CozyLab = {
  id: 'c1.rabbitmq-jobs',
  title: bi('Очередь задач для счетов', 'A task queue for invoices'),
  intro: bi(
    'Программа расчёта счетов будет брать задания из очереди, и доступ к этой очереди нужен не всем. Вы опишете в заказе RabbitMQ `jobs` права трёх пользователей на vhost `invoices`, опубликуете задание на счёт и заберёте его, а затем проверите, что пользователь без роли получает отказ брокера.',
    'The invoicing program will take tasks from a queue, and not everyone needs access to that queue. You will describe the permissions of three users on the `invoices` vhost in the order of RabbitMQ `jobs`, publish an invoice task and take it, and then check that a user without a role is rejected by the broker.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [...ACADEMY],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  setup: (s) => ensureQuotaAtLeast(s, BROKERS_QUOTA),
  files: { 'rabbitmq-jobs.yaml': RABBITMQ_BLANK },
  sample: {
    command: 'amqp-get --url=amqp://reports:<password>@rabbitmq-jobs.tenant-academy:5672/invoices -q invoices',
    output: "logging in to AMQP server: server connection error 530, message: NOT_ALLOWED - access to vhost 'invoices' refused for user 'reports'",
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ с ролями', 'The order with roles'),
      minutes: '0–10',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. В заготовке `rabbitmq-jobs.yaml` уже перечислены три пользователя и vhost `invoices`, то есть отдельное пространство очередей со своими правами. Откройте её командой `nano rabbitmq-jobs.yaml` и впишите в роль `admin` пользователя `billing`, а в роль `readonly` — пользователя `audit`. Пользователя `reports` не вписывайте никуда, потому что отчётному сервису очередь счетов не нужна. Отправьте заказ командой `kubectl apply -f rabbitmq-jobs.yaml`.',
          'You work as `erin@example.org`, the administrator of the academy tenant. The draft `rabbitmq-jobs.yaml` already lists three users and the `invoices` vhost, a separate space of queues with permissions of its own. Open it with `nano rabbitmq-jobs.yaml` and put the `billing` user in the `admin` role and the `audit` user in the `readonly` role. Leave the `reports` user out of both: the reporting service does not need the invoice queue. Send the order with `kubectl apply -f rabbitmq-jobs.yaml`.',
        ),
        bi(
          'Следите за приложением командой `kubectl get rabbitmqs.apps.cozystack.io -n tenant-academy jobs -w`, пока READY и WORKLOADS не станут True. По ролям чарт создаёт объекты Permission, а topology-operator выдаёт по ним права в самом брокере.',
          'Watch the application with `kubectl get rabbitmqs.apps.cozystack.io -n tenant-academy jobs -w` until READY and WORKLOADS are True. From the roles the chart creates Permission objects, and topology-operator grants the permissions in the broker itself from them.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('RabbitMQ jobs заказан: billing в роли admin, audit в роли readonly, reports без роли', 'RabbitMQ `jobs` is ordered: `billing` in the `admin` role, `audit` in `readonly`, `reports` in none'),
          hint: bi('Впишите `billing` под `admin:` и `audit` под `readonly:` в `rabbitmq-jobs.yaml`, затем наберите `kubectl apply -f rabbitmq-jobs.yaml`.', 'Put `billing` under `admin:` and `audit` under `readonly:` in `rabbitmq-jobs.yaml`, then type `kubectl apply -f rabbitmq-jobs.yaml`.'),
          check: (f) => {
            const r = roles(f.c);
            const users = Object.keys((app(f.c, 'RabbitMQ', 'jobs')?.spec.users ?? {}) as object);
            return !!r && JSON.stringify(r.admin) === '["billing"]' && (r.readonly ?? []).includes('audit') && users.includes('reports') && ![...(r.admin ?? []), ...(r.readonly ?? [])].includes('reports');
          },
        },
        {
          id: 'ready',
          text: bi('Приложение jobs готово, его условия Ready и WorkloadsReady равны True', 'The `jobs` application is Ready and WorkloadsReady'),
          hint: bi('Наберите `kubectl get rabbitmqs.apps.cozystack.io -n tenant-academy jobs -w` и дождитесь строки, где READY и WORKLOADS равны True.', 'Type `kubectl get rabbitmqs.apps.cozystack.io -n tenant-academy jobs -w` and wait for the row with True under READY and WORKLOADS.'),
          check: (f) => {
            const a = app(f.c, 'RabbitMQ', 'jobs');
            return isTrue(a) && isTrue(a, 'workloadsReady');
          },
        },
      ],
    },
    {
      id: 'password',
      title: bi('Адрес и пароль', 'Address and password'),
      minutes: '10–15',
      body: [
        bi(
          'Команда `kubectl get svc -n tenant-academy` покажет Service `rabbitmq-jobs` с портом 5672, по которому программы говорят с брокером по протоколу AMQP. Пароль каждого пользователя чарт кладёт в свой секрет `rabbitmq-jobs-<пользователь>-credentials`, и все они видны через `tenantsecrets`. Прочитайте пароль `billing`: `kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-billing-credentials -o jsonpath=\'{.data.password}\' | base64 -d`.',
          'The `kubectl get svc -n tenant-academy` command shows the `rabbitmq-jobs` Service with port 5672, on which programs talk to the broker over the AMQP protocol. The chart puts each user’s password into a secret of its own, `rabbitmq-jobs-<user>-credentials`, and all of them are visible through `tenantsecrets`. Read the password of `billing`: `kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-billing-credentials -o jsonpath=\'{.data.password}\' | base64 -d`.',
        ),
      ],
      goals: [
        {
          id: 'password',
          text: bi('Пароль billing прочитан через tenantsecrets', 'You read the password of `billing` through `tenantsecrets`'),
          hint: bi('Наберите `kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-billing-credentials -o jsonpath=\'{.data.password}\' | base64 -d`.', 'Type `kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-billing-credentials -o jsonpath=\'{.data.password}\' | base64 -d`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+tenantsecrets?(\.core\.cozystack\.io)?\b.*rabbitmq-jobs-billing-credentials/),
        },
      ],
    },
    {
      id: 'task',
      title: bi('Задание на счёт', 'An invoice task'),
      minutes: '15–24',
      body: [
        bi(
          'В терминале есть клиенты AMQP из пакета amqp-tools. Адрес брокера они принимают в виде `amqp://<пользователь>:<пароль>@rabbitmq-jobs.tenant-academy:5672/invoices`, где после косой черты стоит имя vhost. Объявите от имени `billing` очередь `invoices`: `amqp-declare-queue --url=amqp://billing:<пароль>@rabbitmq-jobs.tenant-academy:5672/invoices -q invoices -d`, подставив пароль. В лабораторной пароль стоит прямо в адресе, а в сервисе адрес с паролем берут из секрета и не набирают в командной строке, где он остаётся в истории оболочки и в списке процессов. Ключ `-d` делает очередь долговечной (durable), и брокер сохраняет её описание при перезапуске. Это классическая очередь, потому что другого типа ни чарт, ни команда не задали, и хранится она на одном экземпляре брокера.',
          'The terminal has the AMQP clients of the amqp-tools package. They take the broker’s address as `amqp://<user>:<password>@rabbitmq-jobs.tenant-academy:5672/invoices`, where the vhost’s name follows the slash. Declare the `invoices` queue as `billing`: `amqp-declare-queue --url=amqp://billing:<password>@rabbitmq-jobs.tenant-academy:5672/invoices -q invoices -d`, with the password filled in. In the lab the password sits right in the address, while a service takes the address with the password from a secret and never types it on a command line, where it stays in the shell history and in the process list. The `-d` flag makes the queue durable: the broker keeps its definition across a restart. It is a classic queue, because neither the chart nor the command set another type, and it lives on one broker instance.',
        ),
        bi(
          'Опубликуйте задание командой `amqp-publish --url=amqp://billing:<пароль>@rabbitmq-jobs.tenant-academy:5672/invoices -r invoices -p -b \'{"order":1042}\'`. Ключ `-r` называет очередь, в которую обменник по умолчанию доставит сообщение, а ключ `-p` отправляет сообщение постоянным (delivery mode 2): без него брокер не восстанавливает сообщение после перезапуска, и очередь окажется пустой. Заберите задание командой `amqp-get --url=amqp://billing:<пароль>@rabbitmq-jobs.tenant-academy:5672/invoices -q invoices`: клиент напечатает его тело, а брокер удалит сообщение из очереди, потому что `amqp-get` подтверждает получение сразу. Повторный `amqp-get` ничего не напечатает и завершится с кодом 2: очередь пуста.',
          'Publish the task: `amqp-publish --url=amqp://billing:<password>@rabbitmq-jobs.tenant-academy:5672/invoices -r invoices -p -b \'{"order":1042}\'`. The `-r` flag names the queue the default exchange delivers the message to, and the `-p` flag sends the message as persistent (delivery mode 2): without it the broker does not recover the message after a restart, and the queue comes back empty. Take the task with `amqp-get --url=amqp://billing:<password>@rabbitmq-jobs.tenant-academy:5672/invoices -q invoices`: the client prints its body, and the broker removes the message from the queue, because `amqp-get` acknowledges it at once. A second `amqp-get` prints nothing and exits with code 2: the queue is empty.',
        ),
        bi(
          'Прочитайте пароль `audit` тем же способом и попробуйте опубликовать задание от его имени. Брокер примет подключение, но откажет в записи: `ACCESS_REFUSED - write access to exchange \'amq.default\' in vhost \'invoices\' refused for user \'audit\'`. Роль `readonly` даёт только чтение, но в RabbitMQ чтение забирает сообщение: `amqp-get` от имени `audit` сработал бы и вынул задание из очереди.',
          'Read the password of `audit` the same way and try to publish a task as that user. The broker accepts the connection but rejects the write: `ACCESS_REFUSED - write access to exchange \'amq.default\' in vhost \'invoices\' refused for user \'audit\'`. The `readonly` role gives reading only, but in RabbitMQ reading takes the message: `amqp-get` as `audit` would work and remove the task from the queue.',
        ),
      ],
      goals: [
        {
          id: 'published',
          text: bi('Задание опубликовано от имени billing в очередь invoices', 'A task is published as `billing` to the `invoices` queue'),
          hint: bi('Сначала объявите очередь командой `amqp-declare-queue`, затем наберите `amqp-publish` с ключами `-r invoices` и `-b`, как в тексте шага. Сообщение, опубликованное до объявления очереди, брокер отбрасывает, потому что обменнику по умолчанию некуда его доставить, поэтому после объявления очереди опубликуйте задание ещё раз.', 'First declare the queue with `amqp-declare-queue`, then type `amqp-publish` with `-r invoices` and `-b`, as in the step’s text. A message published before the queue was declared is dropped by the broker, because the default exchange has nowhere to deliver it, so publish the task again after declaring the queue.'),
          // The message must have reached the queue: a publish before the queue existed goes nowhere, and the
          // broker drops it (review round 24.12.2026, ПРА-5/1). It reached the queue when the queue holds a message
          // now, or when the publish came after a declare of the queue.
          check: (f) => {
            if (queue(f.c) === undefined) return false;
            const pubs = amqpRan(f.c, 'amqp-publish', 'billing', (x) => x.key === 'invoices');
            if (!pubs.length) return false;
            const declared = f.c.typed.filter((t) => t.exit === 0 && commandsOf(t.line).some((a) => a[0] === 'amqp-declare-queue')).map((t) => t.at);
            return (queue(f.c) ?? []).length > 0 || pubs.some((p) => declared.some((d) => d < p.at));
          },
        },
        {
          id: 'taken',
          text: bi('Задание забрано из очереди, очередь пуста', 'The task is taken from the queue, and the queue is empty'),
          hint: bi('Наберите `amqp-get` с адресом `billing` и ключом `-q invoices`.', 'Type `amqp-get` with the address of `billing` and `-q invoices`.'),
          check: (f) => f.done.has('published') && (queue(f.c) ?? [1]).length === 0 && amqpRan(f.c, 'amqp-get', 'billing', (x, t) => x.queue === 'invoices' && t.out.trim().length > 0).length > 0,
        },
      ],
    },
    {
      id: 'refused',
      title: bi('Отказ без роли', 'Rejected without a role'),
      minutes: '24–30',
      body: [
        bi(
          'Отчётному сервису доступ к очереди счетов не положен. Сами, без подсказки команды, попробуйте подключиться к vhost `invoices` от имени `reports` с его настоящим паролем и прочитайте, что ответит брокер.',
          'The reporting service must not have access to the invoice queue. On your own, with no command given, try to connect to the `invoices` vhost as `reports` with its real password and read what the broker responds.',
        ),
      ],
      goals: [
        {
          id: 'reports-refused',
          text: bi('Брокер отказал reports в доступе к vhost invoices', 'The broker rejected `reports` access to the `invoices` vhost'),
          hint: bi('Дело не в пароле: с неверным паролем брокер откажет ещё при входе, и это другой отказ. Возьмите настоящий пароль `reports` из его секрета, как брали пароль `billing`, и подключитесь к тому же vhost любым клиентом из этой лабораторной.', 'The point is not the password: with a wrong password the broker rejects at login, and that is a different rejection. Take the real password of `reports` from its secret the way you took the password of `billing`, and connect to the same vhost with any client of this lab.'),
          check: (f) => connections(f.c).some((x) => x.ns === NS && x.app === 'jobs' && x.user === 'reports' && /access to vhost 'invoices' refused for user 'reports'/.test(String(x.result))),
        },
      ],
    },
  ],
};
