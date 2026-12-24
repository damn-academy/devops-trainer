// Lab c1.change-app «Изменить работающее приложение» (module 2, lesson
// lab-change-app), as the administrator of tenant academy: a writer in the
// background of the terminal writes into orders once a second, the learner
// raises the preset and the volume of Postgres orders, CloudNativePG replaces
// the instances one at a time (the primary last) and grows the volumes in
// place, the row count shows what the database took during the upgrade, and
// a shrink of the volume is refused by the CloudNativePG webhook when Helm
// updates the Cluster. The tenant reads the refusal from the application's
// conditions: no tenant level reads HelmReleases (review-03-expert-m1-m3).
// Sources: goldens/1.8.0 transcripts 03 and 10; CloudNativePG rolling update
// and storage docs; the webhook text as engine/cozystack-kw/helm-render.ts
// renders it (internal/webhook/v1/cluster_webhook.go).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_ORDERS, SEED_ORDERS_TABLE, TENANT_ACADEMY, TENANT_TEAMA, answered, app, choice, ensureAbsent, ensureOrders, ensureSpec, isTrue, typedOk, untilReady, writerRuns, mint, type ChoiceOption } from './common';

const ID = 'c1.change-app';
// The check writes as the service does, as `web` into a table of its own in the database `orders`
// (review round 23.12.2026, ЭКС-6/3: the owner's password from a Secret the tenant may not read was a shortcut).
const TABLE = 'ticks';
const WRITER = `writer -U web postgres-orders-rw.tenant-academy orders ${TABLE}`;
const COUNT = `psql -h postgres-orders-rw.tenant-academy -U web orders -c 'select count(*) from ${TABLE}'`;
const WHO = 'academy-admin';
/** The webhook's refusal as kubectl prints it: YAML doubles the apostrophe and may fold the line. */
const SHRINK = /can'{1,2}t\s+shrink\s+existing\s+storage\s+from\s+4Gi\s+to\s+2Gi/;

const ORDERS_CHANGE_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: ""               # впишите: том 4 ГиБ, 4Gi
  resourcesPreset: ""    # впишите: следующий по размеру пресет серии t1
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
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: ""               # fill in: a 4 GiB volume, 4Gi
  resourcesPreset: ""    # fill in: the next larger preset of the t1 series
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

const orders = (c: CozyFacts) => app(c, 'Postgres', 'orders');
const gi = (q: unknown) => { const m = /^(\d+(?:\.\d+)?)(Gi|Mi)$/.exec(String(q ?? '')); return m ? Number(m[1]) / (m[2] === 'Mi' ? 1024 : 1) : NaN; };
/** When the learner sent a change of orders (apply of the file, patch or edit), stage clock, every one. */
const changesAt = (c: CozyFacts) => c.typed.filter((x) => x.exit === 0 && x.who === WHO && /\b(apply|patch|edit|replace)\b/.test(x.line) && /(orders-change\.yaml|\borders\b)/.test(x.line) && /configured|patched|edited|replaced/.test(x.out)).map((x) => x.at);

const ROLLED: ChoiceOption[] = [
  { text: bi('Основной экземпляр', 'The primary'), right: true, why: bi('CloudNativePG сначала по одному пересоздаёт реплики и ждёт, пока каждая догонит основной экземпляр, а основной перезапускает последним. Пока он перезапускается, запись через `postgres-orders-rw` получает ошибки, и в выводе `writer` это несколько строк `error` подряд.', 'CloudNativePG first recreates the replicas one at a time and waits until each catches up with the primary, and restarts the primary last. While it restarts, writes through `postgres-orders-rw` get errors, and the `writer` output shows this as a few `error` lines in a row.') },
  { text: bi('Реплика', 'The replica'), right: false, why: bi('Реплику оператор пересоздаёт первой: если с ней что-то пойдёт не так, основной экземпляр продолжит принимать запись на старых ресурсах.', 'The operator recreates the replica first: if something goes wrong with it, the primary keeps taking writes on the old resources.') },
  { text: bi('Оба сразу', 'Both at once'), right: false, why: bi('Тогда база осталась бы без единого экземпляра, и запись остановилась бы до конца обновления. Оператор заменяет экземпляры по одному.', 'Then the database would be left without a single instance, and writes would stop until the end of the upgrade. The operator replaces the instances one at a time.') },
];

export const changeApp: CozyLab = {
  id: ID,
  title: bi('Изменить работающее приложение', 'Change a running application'),
  intro: bi(
    'В базе orders команды «Заказы» лежат настоящие заказы, поэтому заказать её заново с другими параметрами нельзя. Вы увеличите размер экземпляров и тома у работающей базы, пока фоновая проверка пишет в неё раз в секунду, посчитаете, сколько записей база приняла за время обновления, а потом попробуете уменьшить том и найдёте, кто и каким сообщением это отклонил.',
    'The database orders of the Orders team holds real orders, so it cannot be ordered again with other parameters. You will raise the instance size and the volume of the running database while a background check writes into it once a second, count how many writes the database took during the upgrade, and then try to shrink the volume and find who refused it and with what message.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY, TENANT_TEAMA, POSTGRES_ORDERS],
  async setup(p) {
    // The database reports of module 1 (c1.own-tenant) takes the CPUs left in tenant-quota-allocated
    // (6 of 6 with orders and the chart's jobs), and the upgrade's jobs would be refused; the lesson
    // speaks of orders alone in the tenant.
    await ensureAbsent(p, 'postgreses', 'reports');
    await ensureOrders(p);
    // The lab starts from t1.micro; a volume cannot shrink, so the size stays what it is.
    if (await ensureSpec(p, 'postgreses', 'orders', (s) => s.resourcesPreset !== 't1.micro', JSON.stringify({ spec: { resourcesPreset: 't1.micro' } }))) {
      await new Promise((r) => setTimeout(r, 2000));
    }
    await untilReady(p, 'postgreses', 'orders');
    // The orders table the lesson speaks of (lab-change-app, «what»).
    await p.sql(NS, 'orders', SEED_ORDERS_TABLE);
    // The writer's table starts empty, so the row count can be compared with the ok lines of this run;
    // it belongs to web, and the password of web is in the terminal, as in c1.failover-service.
    await p.sql(NS, 'orders', `SET search_path TO db_orders; DROP TABLE IF EXISTS ${TABLE}; SET ROLE web; CREATE TABLE ${TABLE} (n integer PRIMARY KEY, at timestamptz DEFAULT now()); RESET ROLE; RESET search_path;`);
    p.setEnv('PGPASSWORD', await mint(p, 'orders', 'web'));
  },
  files: { 'orders-change.yaml': ORDERS_CHANGE_BLANK },
  sample: {
    command: `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'`,
    output: "Ready=Unknown Progressing: Running 'upgrade' action with timeout of 10m0s\nWorkloadsReady=True WorkloadMonitorCheck: All workloads are operational",
  },
  parts: [
    {
      id: 'writer',
      title: bi('Запись идёт', 'Writes are running'),
      minutes: '0–5',
      body: [
        bi(
          `Вы работаете в терминале от имени \`erin@example.org\`, администратора тенанта academy. Команде нужно видеть, отвечает ли база во время правки, поэтому сначала запустите проверку, которая раз в секунду записывает в базу строку. Приложения подключаются к базе через Service \`postgres-orders-rw\`: он всегда ведёт к основному экземпляру, который принимает запись (подробно о Service базы рассказывает урок «Что видит команда при отказе основного экземпляра»). Проверка работает так же, как сервис заказов: от имени пользователя \`web\`, пароль которого уже выдан и лежит в переменной окружения \`PGPASSWORD\` терминала. Наберите \`${WRITER}\`. Строки попадут в отдельную пустую таблицу \`${TABLE}\` базы \`orders\`, так что таблицы с данными команды останутся нетронутыми.`,
          `You work in the terminal as \`erin@example.org\`, the administrator of the academy tenant. The team needs to see whether the database responds during the change, so first start a check that writes a row into the database once a second. Applications connect to the database through the \`postgres-orders-rw\` Service: it always points to the primary, the instance that takes writes (the lesson “What the team sees when the primary fails” explains the database’s Services in detail). The check works as the order service does: as the \`web\` user, whose password is already minted and sits in the terminal’s environment variable \`PGPASSWORD\`. Type \`${WRITER}\`. The rows go into a separate empty table \`${TABLE}\` of the \`orders\` database, so the tables with the team’s data stay untouched.`,
        ),
        bi(
          'Команда `writer` работает в фоне, пока вы набираете другие команды. Каждую секунду она открывает новое подключение, как это делает приложение, записывает строку с номером попытки в таблицу `ticks` и запоминает ответ: `ok` с номером или текст ошибки клиента. Последние строки показывает команда `writer` без аргументов, а `watch writer` обновляет их каждые две секунды, пока вы не нажмёте Ctrl+C. Убедитесь, что номера после `ok` растут, и оставьте проверку работать.',
          'The `writer` command runs in the background while you type other commands. Every second it opens a new connection, as an application does, writes a row with the attempt number into the `ticks` table and remembers the response: `ok` with the number, or the client’s error text. The `writer` command without arguments shows the last lines, and `watch writer` refreshes them every two seconds until you press Ctrl+C. Make sure the numbers after `ok` grow, and leave the check running.',
        ),
      ],
      goals: [
        {
          id: 'writer-on',
          text: bi('Запись в базу идёт каждую секунду', 'Writes to the database run every second'),
          hint: bi(`Наберите \`${WRITER}\`, а потом \`writer\`, чтобы увидеть строки \`ok\`.`, `Type \`${WRITER}\`, then \`writer\` to see the \`ok\` lines.`),
          check: (f) => writerRuns(f.c).some((r) => r.running && r.service === 'postgres-orders-rw' && r.ok >= 3),
        },
      ],
    },
    {
      id: 'change',
      title: bi('Больше процессора и места', 'More CPU and space'),
      minutes: '5–20',
      body: [
        bi(
          'В домашней папке лежит заготовка `orders-change.yaml`: тот же заказ базы `orders`, что работает сейчас, но без размера тома и пресета. Откройте её командой `nano orders-change.yaml`, впишите том `4Gi` и пресет `t1.small`, следующий по размеру после нынешнего `t1.micro`, сохраните файл и примените его командой `kubectl apply -f orders-change.yaml`. Если kubectl напечатает предупреждение `missing the kubectl.kubernetes.io/last-applied-configuration annotation`, это не ошибка: объект создали не командой apply, и kubectl сообщает, что запишет эту аннотацию сейчас. По ней следующий apply узнает, какие поля вы применяли раньше, и удалит те из них, которых не будет в новом манифесте.',
          'Your home directory has a draft, `orders-change.yaml`: the same order of the `orders` database that runs now, but without the volume size and the preset. Open it with `nano orders-change.yaml`, fill in the volume `4Gi` and the `t1.small` preset, the next size after the current `t1.micro`, save the file and apply it with `kubectl apply -f orders-change.yaml`. If kubectl prints the warning `missing the kubectl.kubernetes.io/last-applied-configuration annotation`, it is not an error: the object was not created with apply, and kubectl says it writes that annotation now. From it the next apply learns which fields you applied before, and removes those of them the new manifest lacks.',
        ),
        bi(
          'Следите за подами базы командой `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -w`: отметьте, в каком порядке поды исчезают и появляются снова, и остановите наблюдение сочетанием Ctrl+C. Какой экземпляр сейчас основной, показывает столбец INSTANCEROLE, если добавить к той же команде ключ `-L cnpg.io/instanceRole`: объект Cluster оператора CloudNativePG администратору тенанта недоступен, а метку основному поду оператор ставит сам. Ход обновления видно по условиям приложения, за ними можно следить командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -w`. Размер томов покажет `kubectl get pvc -n tenant-academy postgres-orders-1 postgres-orders-2`: список всех заявок на тома администратору тенанта не дан, а заявку по имени он прочитать может. Дождитесь, пока READY и WORKLOADS снова станут True.',
          'Watch the database pods with `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -w`: note the order in which the pods go away and come back, and stop the watch with Ctrl+C. Which instance is the primary now is shown by the INSTANCEROLE column once you add `-L cnpg.io/instanceRole` to the same command: the CloudNativePG Cluster object is not readable for a tenant administrator, but the operator labels the primary pod itself. The progress of the upgrade shows in the application’s conditions: `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -w`. The size of the volumes is shown by `kubectl get pvc -n tenant-academy postgres-orders-1 postgres-orders-2`: a tenant administrator may not list every volume claim, but may read a claim by its name. Wait until READY and WORKLOADS are True again.',
        ),
        choice(`${ID}/rolled-order`, bi('Какой экземпляр оператор пересоздаёт последним?', 'Which instance does the operator recreate last?'), ROLLED),
      ],
      goals: [
        {
          id: 'changed',
          text: bi('База orders на t1.small с томами 4Gi и готова, а запись шла во время обновления', 'The `orders` database is on t1.small with 4Gi volumes and ready, and writes ran during the upgrade'),
          hint: bi(`Впишите в \`orders-change.yaml\` значения \`size: 4Gi\` и \`resourcesPreset: t1.small\`, наберите \`kubectl apply -f orders-change.yaml\` и дождитесь READY и WORKLOADS True. Во время обновления должна работать запись \`writer\`. Если вы применили правку, не запустив её, верните пресет командой \`kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.micro"}}'\`, дождитесь готовности базы, запустите \`${WRITER}\` и примените файл снова.`, `Put \`size: 4Gi\` and \`resourcesPreset: t1.small\` into \`orders-change.yaml\`, type \`kubectl apply -f orders-change.yaml\` and wait for READY and WORKLOADS True. The \`writer\` must be running during the upgrade. If you applied the change without it, set the preset back with \`kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.micro"}}'\`, wait until the database is ready, start \`${WRITER}\` and apply the file again.`),
          check: (f) => {
            const a = orders(f.c);
            const pvcs = f.c.pvcs.filter((x) => x.ns === NS && /^postgres-orders-\d+$/.test(x.name));
            // Some change went out while the writer was running and committed rows after it: a change sent
            // before the writer started can be repeated (back to t1.micro and forward again) without a reset
            // (review round 24.12.2026, ПРА-11/1).
            const wrote = changesAt(f.c).some((at) => writerRuns(f.c).some((r) => r.started <= at && r.tries.some((x) => x.ok && x.at > at)));
            return !!a && a.spec.resourcesPreset === 't1.small' && gi(a.spec.size) >= 4 && isTrue(a) && isTrue(a, 'workloadsReady')
              && pvcs.length >= 2 && pvcs.every((x) => gi(x.size) >= 4) && wrote;
          },
        },
        {
          id: 'rolled-order',
          text: bi('Найдено, какой экземпляр пересоздаётся последним', 'You found which instance is recreated last'),
          hint: bi('Ответьте на вопрос под текстом шага. Посмотрите, какой под был основным перед тем, как запись получила ошибки.', 'Answer the question below the step’s text. Look at which pod was the primary just before the writes got errors.'),
          check: () => answered(`${ID}/rolled-order`),
        },
      ],
    },
    {
      id: 'count',
      title: bi('Сколько записей прошло', 'How many writes went through'),
      minutes: '20–25',
      body: [
        bi(
          `Остановите проверку командой \`writer stop\`: она напечатает итог, сколько было попыток, сколько из них прошло (\`ok\`) и сколько получило ошибку. Ошибки пришлись на те секунды, когда перезапускался основной экземпляр. Затем посчитайте строки, которые база действительно сохранила: \`${COUNT}\`. Сравните число строк с числом \`ok\`: каждая запись, которую база подтвердила, должна остаться в таблице.`,
          `Stop the check with \`writer stop\`: it prints the total, how many tries there were, how many went through (\`ok\`) and how many got an error. The errors fell on the seconds when the primary was restarting. Then count the rows the database actually kept: \`${COUNT}\`. Compare the row count with the \`ok\` number: every write the database confirmed must still be in the table.`,
        ),
      ],
      goals: [
        {
          id: 'counted',
          text: bi('Строки посчитаны после обновления, и их столько же, сколько подтверждённых записей', 'The rows are counted after the upgrade, and there are as many as confirmed writes'),
          hint: bi(`Наберите \`writer stop\`, потом \`${COUNT}\`.`, `Type \`writer stop\`, then \`${COUNT}\`.`),
          check: (f) => {
            if (!f.done.has('changed')) return false;
            const run = writerRuns(f.c).filter((r) => !r.running && r.stopped !== undefined).at(-1);
            if (!run) return false;
            return f.c.typed.some((x) => x.exit === 0 && x.at >= run.stopped! && /count\s*\(\s*\*\s*\)[\s\S]*ticks/i.test(x.line) && new RegExp(`^\\s*${run.ok}\\s*$`, 'm').test(x.out));
          },
        },
      ],
    },
    {
      id: 'shrink',
      title: bi('Том нельзя уменьшить', 'A volume cannot shrink'),
      minutes: '25–35',
      body: [
        bi(
          'Эту задачу решите сами, без готовой команды. Отдел финансов попросил вернуть базе прежний том в 2 ГиБ. Попробуйте уменьшить том базы `orders` до `2Gi` и найдите, кто отклонил эту правку и каким сообщением. Учтите, что HelmRelease администратор тенанта не видит: что случилось с обновлением, рассказывают условия самого приложения и события пространства имён. Потом верните базу в рабочее состояние.',
          'Solve this task yourself, with no command given. The finance department asked to give the database its old 2 GiB volume back. Try to shrink the volume of the `orders` database to `2Gi` and find who rejected the change and with what message. Keep in mind that a tenant administrator does not see the HelmRelease: what happened to the upgrade is told by the conditions of the application itself and by the namespace’s events. Then bring the database back to a working state.',
        ),
      ],
      goals: [
        {
          id: 'shrink-refused',
          text: bi('Найден отказ при уменьшении тома', 'You found the rejection of a volume shrink'),
          hint: bi('Отказ пришёл не от kubectl. Посмотрите условия приложения `orders` в формате YAML или JSON.', 'The rejection did not come from kubectl. Look at the conditions of the `orders` application as YAML or JSON.'),
          answer: bi('Наберите `kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p \'{"spec":{"size":"2Gi"}}\'`, а через минуту `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o yaml`.', 'Type `kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p \'{"spec":{"size":"2Gi"}}\'`, and a minute later `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o yaml`.'),
          check: (f) => f.done.has('changed') && !!typedOk(f.c, /\bkubectl\b/, [SHRINK], WHO),
        },
        {
          id: 'restored',
          text: bi('База снова в состоянии Ready с томами 4Gi', 'The database is Ready again with 4Gi volumes'),
          hint: bi('Отказ пришёл от проверки объекта Cluster. Чего она ждёт от поля size?', 'The rejection came from the check of the Cluster object. What does it expect of the size field?'),
          check: (f) => {
            const a = orders(f.c);
            const pvcs = f.c.pvcs.filter((x) => x.ns === NS && /^postgres-orders-\d+$/.test(x.name));
            return f.done.has('shrink-refused') && !!a && gi(a.spec.size) >= 4 && isTrue(a) && isTrue(a, 'workloadsReady') && pvcs.every((x) => gi(x.size) >= 4);
          },
        },
      ],
    },
  ],
};
