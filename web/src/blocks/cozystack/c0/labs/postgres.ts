// Labs 4a «Postgres из консоли» and 4b «Тот же заказ через kubectl»
// (module 4), both as the administrator of tenant academy. Outputs:
// goldens/1.8.0 transcript 03. Whether an application came through the
// console or kubectl cannot be read from the API (cozystack-api builds the
// application object without managedFields, and every door sends the same
// request); the lab knows it because the tab records the requests
// (engine/cozystack-kw/record.ts).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_LEDGER, POSTGRES_REPORTS_BLANK, TENANT_ACADEMY, app, isTrue, livePods, sameQuantity, typedOk } from './common';

/** A get of postgreses the learner typed printed the application's row with READY and WORKLOADS True. */
// A watch counts while it runs (exit -1) and after Ctrl+C (130), as well as a plain get (0).
const seenReady = (c: CozyFacts, name: string) =>
  c.typed.some((x) => [0, 130, -1].includes(x.exit) && /\bget\s+(postgreses|postgres|pg)(\.apps\.cozystack\.io)?\b/.test(x.line) && new RegExp(`^${name}\\s+True\\s+True\\s`, 'm').test(x.out));

const pg = (c: CozyFacts, name: string) => c.postgres.find((p) => p.name === name && p.ns === NS);

/** The Credential object of the user analyst of the database reports. */
const analyst = (c: CozyFacts) => (c.credentials ?? []).find((x) => x.ns === NS && x.app === 'reports' && x.user === 'analyst');

export const postgresConsole: CozyLab = {
  id: 'c0.postgres-console',
  title: bi('Postgres из консоли', 'Postgres from the console'),
  intro: bi(
    'Учебной команде «Веллума» нужна база данных для заказов. От имени администратора тенанта academy вы закажете в консоли базу Postgres из двух экземпляров, проследите за её условиями в терминале, найдёте экземпляры на разных узлах и создадите в базе таблицу со строкой.',
    'Vellum’s training team needs a database for orders. As the administrator of the academy tenant you will order a Postgres database with two instances in the console, follow its conditions in the terminal, find the instances on different nodes and create a table with a row in the database.',
  ),
  identity: 'academy-admin',
  prepare: [TENANT_ACADEMY],
  sample: {
    command: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy orders',
    output: 'NAME     READY   WORKLOADS   AGE     VERSION\norders   True    True        2m29s   746fab0ad290',
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ в консоли', 'The order in the console'),
      minutes: '0–15',
      body: [
        bi(
          'Лабораторная работает от имени `erin@example.org`, администратора тенанта academy: эта роль может заказывать приложения в своём тенанте. Откройте в консоли тенант academy и перейдите в каталог приложений: это пункт «Marketplace» в верхнем меню, туда же ведёт кнопка «Deploy application». Выберите карточку Postgres, в форме Deploy new postgres впишите в поле «Name» имя `orders`. Значения по умолчанию подходят: два экземпляра, по одному на узел. Нажмите кнопку Deploy в правом верхнем углу формы.',
          'The lab acts as `erin@example.org`, the administrator of the academy tenant: this role may order applications in its tenant. In the console, open the academy tenant and go to the application catalog: it is Marketplace in the top menu, and the Deploy application button leads there too. Choose the Postgres card, and in the form Deploy new postgres type `orders` into the Name field. The defaults fit: two instances, one per node. Press the Deploy button in the top right corner of the form.',
        ),
        bi(
          'Консоль отправила в API тот же объект, что вы написали бы в манифесте. Следите за ним в терминале командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`. Два столбца меняются независимо друг от друга: READY показывает Unknown, пока Flux устанавливает чарт, и True, когда установка закончена, а WORKLOADS становится True, когда оба экземпляра базы работают. Какой из них станет True первым, зависит от того, что закончится раньше. Цель засчитывается, когда вы увидите в терминале строку `orders`, где оба столбца True. Остановить наблюдение можно сочетанием Ctrl+C.',
          'The console sent the API the same object you would write in a manifest. Watch it in the terminal with `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`. The two columns change independently: READY shows Unknown while Flux installs the chart and True once the install is done, and WORKLOADS becomes True once both database instances are running. Which of them turns True first depends on which finishes first. The goal counts once your terminal shows the `orders` row with True in both columns. Ctrl+C stops the watch.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('Postgres orders заказан в консоли от имени администратора тенанта', 'Postgres `orders` is ordered in the console as the tenant administrator'),
          hint: bi('В консоли откройте тенант academy, перейдите в каталог, выберите Postgres, назовите базу orders и нажмите кнопку создания.', 'In the console, open the academy tenant, go to the catalog, choose Postgres, name the database orders and press the create button.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            return !!a && a.via === 'console' && a.createdBy === 'erin@example.org';
          },
        },
        {
          id: 'ready',
          text: bi('Приложение orders готово: Ready и WorkloadsReady равны True', 'The `orders` application is ready: Ready and WorkloadsReady are True'),
          hint: bi('Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` и дождитесь строки orders, где READY и WORKLOADS равны True.', 'Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` and wait for the row orders with True under READY and WORKLOADS.'),
          // The learner has seen it: a typed get printed the row with both conditions True.
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            return isTrue(a) && isTrue(a, 'workloadsReady') && seenReady(f.c, 'orders');
          },
        },
      ],
    },
    {
      id: 'pods',
      title: bi('Экземпляры на узлах', 'Instances on the nodes'),
      minutes: '15–20',
      body: [
        bi(
          'Базу разворачивает оператор CloudNativePG: он создаёт по поду на экземпляр и следит, чтобы основной экземпляр был один. Команда `kubectl get pods -n tenant-academy -o wide` покажет поды `postgres-orders-1` и `postgres-orders-2` и узлы, на которых они работают. Рядом с ними в списке будут поды в состоянии Completed, например `postgres-orders-init-job-…` и `postgres-orders-collation-repair-start-…`: это задания, которые чарт запускает при установке, чтобы подготовить базу, они завершились успешно и больше не работают. Оператор просит скедулер разносить экземпляры по разным узлам, чтобы отказ одного сервера не остановил базу.',
          'The database is deployed by the CloudNativePG operator: it creates one pod per instance and makes sure there is exactly one primary. The `kubectl get pods -n tenant-academy -o wide` command shows the pods `postgres-orders-1` and `postgres-orders-2` and the nodes they run on. Next to them the list has pods in the Completed state, such as `postgres-orders-init-job-…` and `postgres-orders-collation-repair-start-…`: these are jobs the chart runs during the install to prepare the database; they finished successfully and no longer run. The operator asks the scheduler to spread instances over different nodes, so that the failure of one server does not stop the database.',
        ),
      ],
      goals: [
        {
          id: 'spread',
          text: bi('Два экземпляра работают на разных узлах', 'Two instances run on different nodes'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy -o wide` и посмотрите на столбец NODE.', 'Type `kubectl get pods -n tenant-academy -o wide` and look at the NODE column.'),
          check: (f) => {
            const p = pg(f.c, 'orders');
            return !!p && p.readyInstances >= 2 && new Set(p.nodes).size >= 2 && !!typedOk(f.c, /\bget\s+(pods?|po)\b.*-o\s*wide/, ['postgres-orders-']);
          },
        },
      ],
    },
    {
      id: 'sql',
      title: bi('Таблица в базе', 'A table in the database'),
      minutes: '20–30',
      body: [
        bi(
          'Приложения тенанта подключаются к базе через Service `postgres-orders-rw`, который всегда указывает на основной экземпляр. Терминал вкладки подключается к нему так, как подключилась бы машина или под в сети того же тенанта: `psql -h postgres-orders-rw.tenant-academy app`. Во вкладке владелец базы `app` входит без пароля, чтобы лабораторная не отвлекалась на пароли. На настоящей платформе так войти нельзя: базу заказывают с пользователем в поле `users`, выдают ему пароль через Credentials API и входят с этим паролем. Как это делается, покажет лабораторная «Тот же заказ через kubectl».',
          'The tenant’s applications connect to the database through the `postgres-orders-rw` Service, which always points to the primary. The terminal of the tab connects to it the way a machine or a pod in the same tenant network would: `psql -h postgres-orders-rw.tenant-academy app`. In the tab the database owner `app` signs in without a password, so that the lab is not sidetracked by passwords. On a real platform you cannot sign in like that: you order the database with a user in the `users` field, mint a password for that user through the Credentials API and sign in with it. The lab “The same order with kubectl” shows how.',
        ),
        bi(
          'Создайте таблицу командой `CREATE TABLE items (id serial PRIMARY KEY, name text);`, добавьте строку командой `INSERT INTO items (name) VALUES (\'first\');` и проверьте её запросом `SELECT * FROM items;`. Выйти из psql можно командой `\\q`.',
          'Create a table with `CREATE TABLE items (id serial PRIMARY KEY, name text);`, add a row with `INSERT INTO items (name) VALUES (\'first\');` and check it with `SELECT * FROM items;`. The `\\q` command leaves psql.',
        ),
      ],
      goals: [
        {
          id: 'row',
          text: bi('В базе orders есть таблица хотя бы с одной строкой', 'The `orders` database has a table with at least one row'),
          hint: bi('Наберите `psql -h postgres-orders-rw.tenant-academy app`, затем CREATE TABLE и INSERT.', 'Type `psql -h postgres-orders-rw.tenant-academy app`, then CREATE TABLE and INSERT.'),
          check: (f) => Object.values(f.c.sql[`${NS}/postgres-orders`] ?? {}).some((n) => n >= 1),
        },
      ],
    },
  ],
};

export const postgresKubectl: CozyLab = {
  id: 'c0.postgres-kubectl',
  title: bi('Тот же заказ через kubectl', 'The same order with kubectl'),
  intro: bi(
    'Отделу отчётов «Веллума» нужна своя база, и манифест этой базы команда хочет хранить в Git. Вся лабораторная проходит в терминале от имени администратора тенанта academy: вы допишете манифест базы reports и закажете её через kubectl, выдадите пароль пользователю базы и войдёте с ним, удалите приложение и проверите, что платформа убрала всё созданное для него, а затем сами напишете манифест ещё одной базы.',
    'Vellum’s reporting team needs a database of its own and wants to keep the manifest of that database in Git. The whole lab runs in the terminal as the administrator of the academy tenant: you will finish the manifest of the database reports and order it with kubectl, mint a password for a database user and sign in with it, delete the application and check that the platform removed everything it created for it, and then write the manifest of one more database yourself.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [TENANT_ACADEMY],
  files: { 'postgres-reports.yaml': POSTGRES_REPORTS_BLANK, 'postgres-ledger.yaml': POSTGRES_LEDGER, 'credential-request.json': '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n' },
  sample: {
    command: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy orders',
    output: 'NAME     READY   WORKLOADS   AGE     VERSION\norders   True    True        2m29s   746fab0ad290',
  },
  parts: [
    {
      id: 'apply',
      title: bi('Манифест приложения', 'The application manifest'),
      minutes: '0–10',
      body: [
        bi(
          'Команды выполняются от имени `erin@example.org`, администратора тенанта academy. Манифест, в отличие от заказа в консоли, можно хранить в Git и применять снова. В домашней папке лежит заготовка `postgres-reports.yaml`: база `reports` в пространстве имён `tenant-academy` с пользователем `analyst`, в которой не заполнены число экземпляров `replicas` и размер тома `size`. Откройте её командой `nano postgres-reports.yaml` и впишите один экземпляр (число `1` без кавычек) и том 5 ГиБ (`5Gi`). Отделу отчётов хватит одного экземпляра, но у такой базы нет реплики: если её узел откажет, база будет недоступна, пока узел не вернётся. Какие ещё поля есть у заказа, покажет команда `kubectl explain postgres.spec`.',
          'Commands run as `erin@example.org`, the administrator of the academy tenant. Unlike an order in the console, a manifest can live in Git and be applied again. Your home directory has a draft, `postgres-reports.yaml`: the `reports` database in the `tenant-academy` namespace with the `analyst` user, where the number of instances `replicas` and the volume size `size` are left empty. Open it with `nano postgres-reports.yaml` and fill in one instance (the number `1` without quotes) and a 5 GiB volume (`5Gi`). One instance is enough for the reporting team, but such a database has no replica: if its node fails, the database is unavailable until the node comes back. The `kubectl explain postgres.spec` command shows which other fields an order has.',
        ),
        bi(
          'Отправьте манифест командой `kubectl apply -f postgres-reports.yaml`. Из заказа cozystack-api сделает HelmRelease, но администратору тенанта этот объект не виден: заказ он видит как приложение и следит за его условиями. Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w`: READY становится True, когда Flux установил чарт, а WORKLOADS — когда экземпляр базы работает. Если отправить заготовку незаполненной, API примет её, но приложение не станет готовым: значения проверяет Helm при установке чарта, и его сообщение покажет `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -o yaml` в условиях приложения. Тогда допишите манифест и отправьте его снова.',
          'Send the manifest with `kubectl apply -f postgres-reports.yaml`. From the order cozystack-api makes a HelmRelease, but a tenant administrator cannot see that object: they see the order as an application and follow its conditions. Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w`: READY becomes True once Flux has installed the chart, and WORKLOADS once the database instance is running. If you send the draft unfilled, the API accepts it, but the application does not become ready: Helm checks the values when it installs the chart, and `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -o yaml` shows its message in the application’s conditions. Then finish the manifest and send it again.',
        ),
      ],
      goals: [
        {
          id: 'created',
          text: bi('Postgres reports создан через kubectl, в нём replicas: 1 и size: 5Gi', 'Postgres `reports` is created with kubectl, with `replicas: 1` and `size: 5Gi`'),
          hint: bi('Допишите манифест командой `nano postgres-reports.yaml`, затем наберите `kubectl apply -f postgres-reports.yaml`.', 'Fill in the manifest with `nano postgres-reports.yaml`, then type `kubectl apply -f postgres-reports.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            return !!a && a.via === 'kubectl' && Number(a.spec.replicas) === 1 && a.spec.size === '5Gi';
          },
        },
        {
          id: 'ready',
          text: bi('Приложение reports готово: Ready и WorkloadsReady равны True', 'The `reports` application is ready: Ready and WorkloadsReady are True'),
          hint: bi('Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w` и дождитесь строки reports, где READY и WORKLOADS равны True.', 'Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w` and wait for the row reports with True under READY and WORKLOADS.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            return isTrue(a) && isTrue(a, 'workloadsReady') && seenReady(f.c, 'reports');
          },
        },
      ],
    },
    {
      id: 'service',
      title: bi('Service для записи', 'The Service for writes'),
      minutes: '10–14',
      body: [
        bi(
          'Оператор CloudNativePG создал для базы три Service: `-rw` указывает на основной экземпляр и принимает запись, `-ro` указывает только на реплики, а `-r` — на любой экземпляр. Выведите их командой `kubectl get svc -n tenant-academy` и найдите `postgres-reports-rw`: адрес этого Service приложение указывает в строке подключения.',
          'The CloudNativePG operator created three Services for the database: `-rw` points to the primary and takes writes, `-ro` points only to the replicas, and `-r` to any instance. List them with `kubectl get svc -n tenant-academy` and find `postgres-reports-rw`: an application puts the address of this Service in its connection string.',
        ),
      ],
      goals: [
        {
          id: 'svc',
          text: bi('Service postgres-reports-rw найден', 'You found the `postgres-reports-rw` Service'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\b(svc|services?)\b/, [/^postgres-reports-rw\s/m]),
        },
      ],
    },
    {
      id: 'password',
      title: bi('Пароль пользователя базы', 'The password of a database user'),
      minutes: '14–20',
      body: [
        bi(
          'Пароли пользователей базы администратор тенанта не читает из Secret: доступа к Secret у него нет. Для каждого пользователя из `users` платформа заводит объект Credential в Credentials API, и состояние этих объектов видно командой `kubectl get credentials.core.cozystack.io -n tenant-academy`. У объекта `postgres-reports.analyst` в столбце ORIGIN стоит NotIssued: пароль ещё никто не выдавал.',
          'A tenant administrator does not read the passwords of database users from a Secret: they have no access to Secrets. For every user in `users` the platform keeps a Credential object in the Credentials API, and `kubectl get credentials.core.cozystack.io -n tenant-academy` shows the state of these objects. The `postgres-reports.analyst` object has NotIssued in the ORIGIN column: nobody has minted a password yet.',
        ),
        bi(
          'Пароль выдают запросом к подресурсу `mint`, а тело запроса лежит в домашней папке в файле `credential-request.json`. Наберите `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`: в ответе поле `password` содержит новый пароль, и платформа показывает его только один раз. Скопируйте пароль, выделив его мышью, и войдите в базу командой `psql -h postgres-reports-rw.tenant-academy -U analyst reports`; на запрос `Password for user analyst` вставьте пароль и нажмите Enter. Список объектов Credential теперь показывает Minted.',
          'A password is minted by a request to the `mint` subresource, and the request body is in your home directory, in the `credential-request.json` file. Type `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`: the `password` field of the response holds the new password, and the platform shows it only once. Copy the password by selecting it with the mouse and sign in with `psql -h postgres-reports-rw.tenant-academy -U analyst reports`; at the prompt `Password for user analyst`, paste the password and press Enter. The list of Credential objects now shows Minted.',
        ),
      ],
      goals: [
        {
          id: 'listed',
          text: bi('Объекты Credential базы reports выведены через Credentials API', 'You listed the Credential objects of the `reports` database through the Credentials API'),
          hint: bi('Наберите `kubectl get credentials.core.cozystack.io -n tenant-academy`.', 'Type `kubectl get credentials.core.cozystack.io -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+credentials(\.core\.cozystack\.io)?\b/, ['postgres-reports.analyst']),
        },
        {
          id: 'minted',
          text: bi('Пароль пользователя analyst выдан', 'A password for the `analyst` user is minted'),
          hint: bi('Наберите `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`.', 'Type `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`.'),
          // Judged by the Credential object, not by the command line: `-f` may come before or after `--raw`.
          check: (f) => (analyst(f.c)?.mints ?? 0) >= 1,
        },
        {
          id: 'signed-in',
          text: bi('Пользователь analyst вошёл в базу reports с выданным паролем', 'The `analyst` user signed in to the `reports` database with the minted password'),
          hint: bi('Наберите `psql -h postgres-reports-rw.tenant-academy -U analyst reports` и вставьте пароль из ответа на запрос mint.', 'Type `psql -h postgres-reports-rw.tenant-academy -U analyst reports` and paste the password from the response to the mint request.'),
          // Judged by the connection the database recorded: any psql form (PGPASSWORD=…, -U after -h, a URI) counts.
          check: (f) => (analyst(f.c)?.connections ?? []).some((x) => x.result === 'ok'),
        },
      ],
    },
    {
      id: 'delete',
      title: bi('Удаление приложения', 'Deleting the application'),
      minutes: '20–25',
      body: [
        bi(
          'Приложение удаляют так же, как создают, через один объект. Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. Платформа удалит HelmRelease, Flux удалит релиз чарта, и вместе с ним исчезнут кластер CloudNativePG, его поды, Service, тома и объекты Credential пользователей. Проверьте это командами `kubectl get pods -n tenant-academy`, `kubectl get svc -n tenant-academy` и `kubectl get credentials.core.cozystack.io -n tenant-academy`. Удаление необратимо: тома удаляются вместе с данными, и вернуть базу можно только из резервной копии. Поэтому рабочую базу удаляют, лишь убедившись, что свежая резервная копия есть и из неё можно восстановиться.',
          'An application is deleted the way it is created, through one object. Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. The platform deletes the HelmRelease, Flux uninstalls the chart release, and the CloudNativePG cluster, its pods, Services, volumes and Credential objects go with it. Check this with `kubectl get pods -n tenant-academy`, `kubectl get svc -n tenant-academy` and `kubectl get credentials.core.cozystack.io -n tenant-academy`. Deletion cannot be undone: the volumes go with their data, and the database can only be brought back from a backup. That is why a production database is deleted only after making sure a recent backup exists and can be restored.',
        ),
        bi(
          'В списке подов могут остаться поды `postgres-reports-init-job-…` и `postgres-reports-collation-repair-start-…` в состоянии Completed. Их создали вспомогательные задания, которые чарт запускает после установки: начальная настройка базы и обслуживание индексов. Helm не удаляет такие задания вместе с релизом, поэтому Kubernetes убирает задания и их поды сам, через час после завершения (у заданий чарта задано `ttlSecondsAfterFinished: 3600`). Работающих подов базы после удаления не остаётся.',
          'The pod list may still show the `postgres-reports-init-job-…` and `postgres-reports-collation-repair-start-…` pods as Completed. They were made by helper jobs that the chart runs after installing: the database’s initial setup and the index upkeep. Helm does not delete such jobs together with the release, so Kubernetes removes the jobs and their pods itself, an hour after they finished (the chart’s jobs set `ttlSecondsAfterFinished: 3600`). No running pod of the database remains after the deletion.',
        ),
      ],
      goals: [
        {
          id: 'deleted',
          text: bi('Приложение reports удалено вместе с подами', 'The `reports` application is deleted together with its pods'),
          hint: bi('Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`.', 'Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`.'),
          check: (f) =>
            f.done.has('created') && !f.c.apps.some((a) => a.kind === 'Postgres' && a.name === 'reports' && a.ns === NS) &&
            !f.c.releases.some((r) => r.name === 'postgres-reports' && r.ns === NS) && !livePods(f.c).some((p) => p.ns === NS && p.labels['cnpg.io/cluster'] === 'postgres-reports'),
        },
      ],
    },
    {
      id: 'stuck',
      title: bi('Заказ, который не стал готовым', 'An order that did not become ready'),
      minutes: '25–33',
      body: [
        bi(
          'Бухгалтерия «Веллума» прислала манифест своей базы `ledger` и попросила его отправить: он лежит в домашней папке, в файле `postgres-ledger.yaml`. Отправьте его командой `kubectl apply -f postgres-ledger.yaml` и проследите за приложением, как за базой reports. Через минуту станет видно, что база не становится готовой. Найдите причину сами, начав с условий приложения и событий тенанта, и исправьте заказ так, чтобы база заработала. Квоту тенанта не меняйте: она задана платформенной командой. Учтите, что правкой работающего заказа здесь не обойтись: задание начальной настройки базы (initdb) уже создано с прежним запросом процессора, и платформа не пересоздаёт его, если поменять `resources.cpu` и снова выполнить `kubectl apply`. Поэтому заказ, который упёрся в квоту, удаляют и заказывают заново: удалите приложение ledger, дождитесь, пока оно пропадёт из списка приложений, поправьте манифест и отправьте его ещё раз.',
          'Vellum’s accounting team sent the manifest of its `ledger` database and asked you to send it: it is in your home directory, in the `postgres-ledger.yaml` file. Send it with `kubectl apply -f postgres-ledger.yaml` and follow the application as you did the database reports. Within a minute you will see that the database does not become ready. Find the cause yourself, starting with the application’s conditions and the tenant’s events, and fix the order so that the database works. Do not change the tenant quota: the platform team set it. Note that editing the running order is not enough here: the database’s initial setup job (initdb) was already created with the old CPU request, and the platform does not recreate it when you change `resources.cpu` and run `kubectl apply` again. So an order that hit the quota is deleted and placed again: delete the ledger application, wait until it is gone from the list of applications, fix the manifest and send it once more.',
        ),
      ],
      goals: [
        {
          id: 'stuck-cause',
          text: bi('Причина найдена: событие тенанта говорит, что под базы ledger не прошёл квоту', 'You found the cause: a tenant event says that a pod of the `ledger` database did not fit the quota'),
          hint: bi(
            'Условия приложения показывает `kubectl get postgreses.apps.cozystack.io -n tenant-academy ledger -o yaml`, а события тенанта — `kubectl get events -n tenant-academy`. Ищите в событиях строку о задании базы ledger.',
            'The application’s conditions are shown by `kubectl get postgreses.apps.cozystack.io -n tenant-academy ledger -o yaml`, and the tenant’s events by `kubectl get events -n tenant-academy`. Look in the events for a line about a job of the database ledger.',
          ),
          // The learner read the refusal itself: a kubectl command (context is set only for kubectl
          // and flux) run in this lab printed the quota event of the ledger job.
          check: (f) => f.c.typed.some((t) => t.at >= (f.since ?? 0) && t.exit === 0 && t.context !== undefined && /postgres-ledger/.test(t.out) && /exceeded quota/.test(t.out)),
        },
        {
          id: 'stuck-fixed',
          text: bi('База ledger готова: Ready и WorkloadsReady равны True, квота тенанта прежняя', 'The `ledger` database is ready: Ready and WorkloadsReady are True, and the tenant quota is unchanged'),
          hint: bi(
            'Событие называет, сколько процессоров просит под и сколько осталось в квоте. Задание initdb уже создано с прежним запросом и не пересоздаётся, поэтому правка работающего заказа не поможет. Удалите заказ ledger, уменьшите в `postgres-ledger.yaml` значение `resources.cpu` до того, которое помещается в квоту, например до `"1"`, и отправьте манифест снова.',
            'The event says how many CPUs the pod asks for and how many are left in the quota. The initdb Job was already created with the old request and is not recreated, so editing the existing order does not help. Delete the order ledger, lower `resources.cpu` in `postgres-ledger.yaml` to a value that fits the quota, for example `"1"`, and send the manifest again.',
          ),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'ledger');
            const academy = f.c.tenants.find((t) => t.name === 'academy' && t.parentNs === 'tenant-root');
            return isTrue(a) && isTrue(a, 'workloadsReady') && !!academy && sameQuantity(academy.quotas.cpu, 8);
          },
        },
      ],
    },
    {
      id: 'own',
      title: bi('Манифест с нуля', 'A manifest from scratch'),
      minutes: '33–40',
      body: [
        bi(
          'Последнюю задачу решите сами. Службе аудита «Веллума» нужна база `audit` в тенанте academy: два экземпляра с томами по 1 ГиБ. Напишите её манифест и закажите базу через kubectl, а затем дождитесь, пока приложение станет Ready и все его экземпляры заработают.',
          'Solve the last task on your own. Vellum’s audit team needs an `audit` database in the academy tenant: two instances with 1 GiB volumes. Write its manifest, order the database with kubectl, and wait until the application is Ready and all its instances are running.',
        ),
      ],
      goals: [
        {
          id: 'audit',
          text: bi('База audit из двух экземпляров с томами по 1 ГиБ заказана через kubectl и работает', 'The `audit` database with two instances and 1 GiB volumes is ordered with kubectl and works'),
          hint: bi('Возьмите за образец манифест базы reports и поменяйте в нём имя и параметры; поля заказа описывает схема приложения Postgres.', 'Take the manifest of the database reports as a model and change its name and parameters; the application schema of Postgres describes the fields of an order.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'audit');
            return !!a && a.via === 'kubectl' && Number(a.spec.replicas) === 2 && a.spec.size === '1Gi' && isTrue(a) && isTrue(a, 'workloadsReady');
          },
        },
      ],
    },
  ],
};
