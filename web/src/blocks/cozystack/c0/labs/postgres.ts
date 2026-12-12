// Labs 4a «Postgres из консоли» and 4b «Тот же заказ через kubectl»
// (module 4), both as the administrator of tenant academy. Outputs:
// goldens/1.8.0 transcript 03. Whether an application came through the
// console or kubectl cannot be read from the API (cozystack-api builds the
// application object without managedFields, and every door sends the same
// request); the lab knows it because the tab records the requests
// (engine/cozystack-kw/record.ts).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_REPORTS_BLANK, TENANT_ACADEMY, app, isTrue, livePods, typedOk } from './common';

/** A get of postgreses the learner typed printed the application's row with READY and WORKLOADS True. */
// A watch counts while it runs (exit -1) and after Ctrl+C (130), as well as a plain get (0).
const seenReady = (c: CozyFacts, name: string) =>
  c.typed.some((x) => [0, 130, -1].includes(x.exit) && /\bget\s+(postgreses|postgres|pg)(\.apps\.cozystack\.io)?\b/.test(x.line) && new RegExp(`^${name}\\s+True\\s+True\\s`, 'm').test(x.out));

const pg = (c: CozyFacts, name: string) => c.postgres.find((p) => p.name === name && p.ns === NS);

export const postgresConsole: CozyLab = {
  id: 'c0.postgres-console',
  title: bi('Postgres из консоли', 'Postgres from the console'),
  intro: bi(
    'Учебной команде «Веллума» нужна база данных для заказов. От имени администратора тенанта academy вы закажете в консоли базу Postgres из двух экземпляров, проследите за её условиями в терминале, найдёте экземпляры на разных узлах и создадите в базе таблицу со строкой.',
    'Vellum\'s training team needs a database for orders. As the administrator of tenant academy you will order a Postgres database with two instances in the console, follow its conditions in the terminal, find the instances on different nodes and create a table with a row in the database.',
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
          'Лабораторная работает от имени `erin@example.org`, администратора тенанта academy: эта роль может заказывать приложения в своём тенанте. Откройте в консоли тенант academy и перейдите в каталог приложений: это пункт Marketplace в верхнем меню, туда же ведёт кнопка Deploy application. Выберите карточку Postgres, в форме Deploy new postgres впишите в поле Name имя `orders`. Значения по умолчанию подходят: два экземпляра, по одному на узел. Нажмите кнопку Deploy в правом верхнем углу формы.',
          'The lab acts as `erin@example.org`, the administrator of tenant academy: this role may order applications in its tenant. In the console, open tenant academy and go to the application catalog: it is Marketplace in the top menu, and the Deploy application button leads there too. Choose the Postgres card, and in the form Deploy new postgres type `orders` into the Name field. The defaults fit: two instances, one per node. Press the Deploy button in the top right corner of the form.',
        ),
        bi(
          'Консоль отправила в API тот же объект, что вы написали бы в манифесте. Следите за ним в терминале командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`. Два столбца меняются независимо друг от друга: READY показывает Unknown, пока Flux устанавливает чарт, и True, когда установка закончена, а WORKLOADS становится True, когда оба экземпляра базы работают. Какой из них станет True первым, зависит от того, что закончится раньше. Цель засчитывается, когда вы увидите в терминале строку `orders`, где оба столбца True. Остановить наблюдение можно сочетанием Ctrl+C.',
          'The console sent the API the same object you would write in a manifest. Watch it in the terminal with `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`. The two columns change independently: READY shows Unknown while Flux installs the chart and True once the install is done, and WORKLOADS becomes True once both database instances work. Which of them turns True first depends on which finishes first. The goal counts once your terminal shows the row `orders` with True in both columns. Ctrl+C stops the watch.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('Postgres orders заказан в консоли от имени администратора тенанта', 'Postgres `orders` is ordered in the console as the tenant administrator'),
          hint: bi('В консоли откройте тенант academy, перейдите в каталог, выберите Postgres, назовите базу orders и нажмите кнопку создания.', 'In the console, open tenant academy, go to the catalog, choose Postgres, name the database orders and press the create button.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            return !!a && a.via === 'console' && a.createdBy === 'erin@example.org';
          },
        },
        {
          id: 'ready',
          text: bi('Приложение orders в состоянии Ready и WorkloadsReady', 'The application `orders` is Ready and WorkloadsReady'),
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
          'Базу разворачивает оператор CloudNativePG: он создаёт по поду на экземпляр и следит, чтобы основной экземпляр был один. Команда `kubectl get pods -n tenant-academy -o wide` покажет поды `postgres-orders-1` и `postgres-orders-2` и узлы, на которых они работают. Рядом с ними в списке будут поды в состоянии Completed, например `postgres-orders-1-initdb-…` и `postgres-orders-collation-repair-start-…`: это задания, которые создали базу и подготовили её при установке, они завершились успешно и больше не работают. Оператор просит скедулер разносить экземпляры по разным узлам, чтобы отказ одного сервера не остановил базу.',
          'The database is deployed by the CloudNativePG operator: it creates one pod per instance and makes sure there is exactly one primary. The command `kubectl get pods -n tenant-academy -o wide` shows the pods `postgres-orders-1` and `postgres-orders-2` and the nodes they run on. Next to them the list has pods in the Completed state, such as `postgres-orders-1-initdb-…` and `postgres-orders-collation-repair-start-…`: these are jobs that created the database and prepared it during the install; they finished successfully and no longer run. The operator asks the scheduler to spread instances over different nodes, so that the failure of one server does not stop the database.',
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
          'Приложения тенанта подключаются к базе через Service `postgres-orders-rw`, который всегда указывает на основной экземпляр. Терминал вкладки подключается к нему так, как подключилась бы машина или под в сети того же тенанта: `psql -h postgres-orders-rw.tenant-academy app`. Владелец базы `app` входит здесь без пароля, а пароли пользователей, которых вы перечисляете в заказе, выпускают через Credentials API; как это делается, покажет лабораторная «Тот же заказ через kubectl».',
          'The tenant\'s applications connect to the database through the Service `postgres-orders-rw`, which always points to the primary. The terminal of the tab connects to it the way a machine or a pod in the same tenant network would: `psql -h postgres-orders-rw.tenant-academy app`. The database owner `app` signs in here without a password, while the passwords of the users you list in the order are minted through the Credentials API; the lab “The same order with kubectl” shows how.',
        ),
        bi(
          'Создайте таблицу командой `CREATE TABLE items (id serial PRIMARY KEY, name text);`, добавьте строку командой `INSERT INTO items (name) VALUES (\'first\');` и проверьте её запросом `SELECT * FROM items;`. Выйти из psql можно командой `\\q`.',
          'Create a table with `CREATE TABLE items (id serial PRIMARY KEY, name text);`, add a row with `INSERT INTO items (name) VALUES (\'first\');` and check it with `SELECT * FROM items;`. The command `\\q` leaves psql.',
        ),
      ],
      goals: [
        {
          id: 'row',
          text: bi('В базе orders есть таблица хотя бы с одной строкой', 'The database `orders` has a table with at least one row'),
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
    'Отделу отчётов «Веллума» нужна своя база, и манифест этой базы команда хочет хранить в Git. Вся лабораторная проходит в терминале от имени администратора тенанта academy: вы допишете манифест базы reports и закажете её через kubectl, выпустите пароль пользователю базы и войдёте с ним, удалите приложение и проверите, что платформа убрала всё созданное для него, а затем сами напишете манифест ещё одной базы.',
    'Vellum\'s reporting team needs a database of its own and wants to keep the manifest of that database in Git. The whole lab runs in the terminal as the administrator of tenant academy: you will finish the manifest of the database reports and order it with kubectl, mint a password for a database user and sign in with it, delete the application and check that the platform removed everything it created for it, and then write the manifest of one more database yourself.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [TENANT_ACADEMY],
  files: { 'postgres-reports.yaml': POSTGRES_REPORTS_BLANK, 'credential-request.json': '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n' },
  sample: {
    command: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy orders',
    output: 'NAME     READY   WORKLOADS   AGE     VERSION\norders   True    True        2m29s   746fab0ad290',
  },
  parts: [
    {
      id: 'apply',
      title: bi('Манифест приложения', 'The application manifest'),
      minutes: '0–12',
      body: [
        bi(
          'Команды выполняются от имени `erin@example.org`, администратора тенанта academy. Манифест, в отличие от заказа в консоли, можно хранить в Git и применять снова. В домашней папке лежит заготовка `postgres-reports.yaml`: база `reports` в пространстве имён `tenant-academy` с пользователем `analyst`, в которой не заполнены число экземпляров `replicas` и размер тома `size`. Откройте её командой `nano postgres-reports.yaml` и впишите один экземпляр (число `1` без кавычек) и том 5 ГиБ (`5Gi`). Какие ещё поля есть у заказа, покажет команда `kubectl explain postgres.spec`.',
          'Commands run as `erin@example.org`, the administrator of tenant academy. Unlike an order in the console, a manifest can live in Git and be applied again. Your home folder has a draft, `postgres-reports.yaml`: the database `reports` in the namespace `tenant-academy` with the user `analyst`, where the number of instances `replicas` and the volume size `size` are left empty. Open it with `nano postgres-reports.yaml` and fill in one instance (the number `1` without quotes) and a 5 GiB volume (`5Gi`). The command `kubectl explain postgres.spec` shows which other fields an order has.',
        ),
        bi(
          'Отправьте манифест командой `kubectl apply -f postgres-reports.yaml`. Из заказа cozystack-api сделает HelmRelease, но администратору тенанта этот объект не виден: заказ он видит как приложение и следит за его условиями. Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w`: READY становится True, когда Flux установил чарт, а WORKLOADS — когда экземпляр базы работает.',
          'Send the manifest with `kubectl apply -f postgres-reports.yaml`. From the order cozystack-api makes a HelmRelease, but a tenant administrator cannot see that object: they see the order as an application and follow its conditions. Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w`: READY becomes True once Flux has installed the chart, and WORKLOADS once the database instance works.',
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
          text: bi('Приложение reports в состоянии Ready и WorkloadsReady', 'The application `reports` is Ready and WorkloadsReady'),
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
      minutes: '12–17',
      body: [
        bi(
          'Чарт создал для базы три Service: `-rw` указывает на основной экземпляр и принимает запись, `-ro` указывает только на реплики, а `-r` — на любой экземпляр. Выведите их командой `kubectl get svc -n tenant-academy` и найдите `postgres-reports-rw`: адрес этого Service приложение указывает в строке подключения.',
          'The chart created three Services for the database: `-rw` points to the primary and takes writes, `-ro` points only to the replicas, and `-r` to any instance. List them with `kubectl get svc -n tenant-academy` and find `postgres-reports-rw`: an application puts the address of this Service in its connection string.',
        ),
      ],
      goals: [
        {
          id: 'svc',
          text: bi('Найти Service postgres-reports-rw', 'Find the Service `postgres-reports-rw`'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\b(svc|services?)\b/, [/^postgres-reports-rw\s/m]),
        },
      ],
    },
    {
      id: 'password',
      title: bi('Пароль пользователя базы', 'The password of a database user'),
      minutes: '17–24',
      body: [
        bi(
          'Пароли пользователей базы администратор тенанта не читает из Secret: доступа к Secret у него нет. Для каждого пользователя из `users` платформа заводит учётную запись в Credentials API, и её состояние видно командой `kubectl get credentials.core.cozystack.io -n tenant-academy`. У записи `postgres-reports.analyst` в столбце ORIGIN стоит NotIssued: пароль ещё никто не выпускал.',
          'A tenant administrator does not read the passwords of database users from a Secret: they have no access to Secrets. For every user in `users` the platform keeps an account in the Credentials API, and its state is shown by `kubectl get credentials.core.cozystack.io -n tenant-academy`. The account `postgres-reports.analyst` has NotIssued in the ORIGIN column: nobody has minted a password yet.',
        ),
        bi(
          'Пароль выпускают запросом к подресурсу `mint`, а тело запроса лежит в домашней папке в файле `credential-request.json`. Наберите `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`: в ответе поле `password` содержит новый пароль, и платформа показывает его только один раз. Скопируйте пароль, выделив его мышью, и войдите в базу командой `psql -h postgres-reports-rw.tenant-academy -U analyst reports`; на запрос `Password for user analyst` вставьте пароль и нажмите Enter. Список записей теперь показывает Minted.',
          'A password is minted by a request to the `mint` subresource, and the request body is in your home folder, in the file `credential-request.json`. Type `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`: the `password` field of the answer holds the new password, and the platform shows it only once. Copy the password by selecting it with the mouse and sign in with `psql -h postgres-reports-rw.tenant-academy -U analyst reports`; at the prompt `Password for user analyst`, paste the password and press Enter. The list of accounts now shows Minted.',
        ),
      ],
      goals: [
        {
          id: 'listed',
          text: bi('Учётные записи базы reports выведены через Credentials API', 'The accounts of the database `reports` are listed through the Credentials API'),
          hint: bi('Наберите `kubectl get credentials.core.cozystack.io -n tenant-academy`.', 'Type `kubectl get credentials.core.cozystack.io -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+credentials(\.core\.cozystack\.io)?\b/, ['postgres-reports.analyst']),
        },
        {
          id: 'minted',
          text: bi('Пароль пользователя analyst выпущен', 'A password for the user `analyst` is minted'),
          hint: bi('Наберите `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`.', 'Type `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json`.'),
          check: (f) => !!typedOk(f.c, /create\s+--raw\s+\S*credentials\/postgres-reports\.analyst\/mint/, ['"password"']),
        },
        {
          id: 'signed-in',
          text: bi('Вход в базу reports под пользователем analyst с выпущенным паролем', 'Signed in to the database `reports` as `analyst` with the minted password'),
          hint: bi('Наберите `psql -h postgres-reports-rw.tenant-academy -U analyst reports` и вставьте пароль из ответа на запрос mint.', 'Type `psql -h postgres-reports-rw.tenant-academy -U analyst reports` and paste the password from the answer to the mint request.'),
          check: (f) => !!typedOk(f.c, /^psql\b.*postgres-reports-rw.*(-U\s*analyst|--username=analyst|analyst:)/),
        },
      ],
    },
    {
      id: 'delete',
      title: bi('Удаление приложения', 'Deleting the application'),
      minutes: '24–30',
      body: [
        bi(
          'Приложение удаляют так же, как создают, через один объект. Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. Платформа удалит HelmRelease, Flux удалит релиз чарта, и вместе с ним исчезнут кластер CloudNativePG, его поды, Service, тома и учётные записи пользователей. Проверьте это командами `kubectl get pods -n tenant-academy`, `kubectl get svc -n tenant-academy` и `kubectl get credentials.core.cozystack.io -n tenant-academy`.',
          'An application is deleted the way it is created, through one object. Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. The platform deletes the HelmRelease, Flux uninstalls the chart release, and the CloudNativePG cluster, its pods, Services, volumes and user accounts go with it. Check this with `kubectl get pods -n tenant-academy`, `kubectl get svc -n tenant-academy` and `kubectl get credentials.core.cozystack.io -n tenant-academy`.',
        ),
        bi(
          'В списке подов может остаться под `postgres-reports-collation-repair-start-…` в состоянии Completed. Его создало служебное задание, которое чарт запускает после установки. Helm не удаляет такие задания вместе с релизом, поэтому Kubernetes убирает задание и его под сам, через час после завершения. Работающих подов базы после удаления не остаётся.',
          'The pod list may still show a pod `postgres-reports-collation-repair-start-…` as Completed. It was made by a service job that the chart runs after installing. Helm does not delete such jobs together with the release, so Kubernetes removes the job and its pod itself, an hour after it finished. No running pod of the database remains after the deletion.',
        ),
      ],
      goals: [
        {
          id: 'deleted',
          text: bi('Приложение reports удалено вместе с подами', 'The application `reports` is deleted together with its pods'),
          hint: bi('Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`.', 'Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`.'),
          check: (f) =>
            f.done.has('created') && !f.c.apps.some((a) => a.kind === 'Postgres' && a.name === 'reports' && a.ns === NS) &&
            !f.c.releases.some((r) => r.name === 'postgres-reports' && r.ns === NS) && !livePods(f.c).some((p) => p.ns === NS && p.labels['cnpg.io/cluster'] === 'postgres-reports'),
        },
      ],
    },
    {
      id: 'own',
      title: bi('Манифест с нуля', 'A manifest from scratch'),
      minutes: '25–35',
      body: [
        bi(
          'Последнюю задачу решите сами. Службе аудита «Веллума» нужна база `audit` в тенанте academy: два экземпляра с томами по 1 ГиБ. Напишите её манифест и закажите базу через kubectl, а затем дождитесь, пока приложение станет Ready и все его экземпляры заработают.',
          'Solve the last task on your own. Vellum\'s audit team needs a database `audit` in tenant academy: two instances with 1 GiB volumes. Write its manifest, order the database with kubectl, and wait until the application is Ready and all its instances work.',
        ),
      ],
      goals: [
        {
          id: 'audit',
          text: bi('База audit из двух экземпляров с томами по 1 ГиБ заказана через kubectl и работает', 'The database `audit` with two instances and 1 GiB volumes is ordered with kubectl and works'),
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
