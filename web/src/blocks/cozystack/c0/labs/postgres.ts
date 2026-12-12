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
          'Лабораторная работает от имени `erin@example.org`, администратора тенанта academy: эта роль может заказывать приложения в своём тенанте. Откройте в консоли тенант academy, перейдите в каталог, выберите Postgres и назовите базу `orders`. Значения по умолчанию подходят: два экземпляра, по одному на узел. Нажмите кнопку создания внизу формы.',
          'The lab acts as `erin@example.org`, the administrator of tenant academy: this role may order applications in its tenant. In the console, open tenant academy, go to the catalog, choose Postgres and name the database `orders`. The defaults fit: two instances, one per node. Press the create button at the bottom of the form.',
        ),
        bi(
          'Консоль отправила в API тот же объект, что вы написали бы в манифесте. Следите за ним в терминале командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`: READY сначала Unknown, пока Flux устанавливает чарт, затем True, а WORKLOADS становится True, когда оба экземпляра базы работают. Остановить наблюдение можно сочетанием Ctrl+C.',
          'The console sent the API the same object you would write in a manifest. Watch it in the terminal with `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`: READY is Unknown at first, while Flux installs the chart, then True, and WORKLOADS becomes True once both database instances work. Ctrl+C stops the watch.',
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
          hint: bi('Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` и подождите.', 'Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` and wait.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            return isTrue(a) && isTrue(a, 'workloadsReady');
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
          'Базу разворачивает оператор CloudNativePG: он создаёт по поду на экземпляр и следит, чтобы основной экземпляр был один. Команда `kubectl get pods -n tenant-academy -o wide` покажет поды `postgres-orders-1` и `postgres-orders-2` и узлы, на которых они работают. Оператор просит планировщик разносить экземпляры по разным узлам, чтобы отказ одного сервера не остановил базу.',
          'The database is deployed by the CloudNativePG operator: it creates one pod per instance and makes sure there is exactly one primary. The command `kubectl get pods -n tenant-academy -o wide` shows the pods `postgres-orders-1` and `postgres-orders-2` and the nodes they run on. The operator asks the scheduler to spread instances over different nodes, so that the failure of one server does not stop the database.',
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
          'Приложения тенанта подключаются к базе через Service `postgres-orders-rw`, который всегда указывает на основной экземпляр. Терминал вкладки подключается к нему так, как подключилась бы машина или под в сети того же тенанта: `psql -h postgres-orders-rw.tenant-academy app`. Пароль здесь не нужен, а на настоящей платформе 1.8 его выпускают через Credentials API, об этом подробно рассказывает курс C1.',
          'The tenant\'s applications connect to the database through the Service `postgres-orders-rw`, which always points to the primary. The terminal of the tab connects to it the way a machine or a pod in the same tenant network would: `psql -h postgres-orders-rw.tenant-academy app`. No password is needed here, while on a real 1.8 platform it is minted through the Credentials API, which course C1 covers in detail.',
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
    'Отделу отчётов «Веллума» нужна своя база, и её манифест команда хочет хранить в Git. От имени администратора тенанта academy вы допишете манифест Postgres reports и закажете базу через kubectl, найдёте её Service для записи, удалите приложение и проверите, что платформа убрала всё, что для него создала, а затем сами напишете манифест ещё одной базы.',
    'Vellum\'s reporting team needs a database of its own, and the team wants to keep its manifest in Git. As the administrator of tenant academy you will finish the manifest of Postgres reports and order the database with kubectl, find its Service for writes, delete the application and check that the platform removed everything it created for it, and then write the manifest of one more database yourself.',
  ),
  identity: 'academy-admin',
  prepare: [TENANT_ACADEMY],
  files: { 'postgres-reports.yaml': POSTGRES_REPORTS_BLANK },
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
          'Лабораторная снова работает от имени `erin@example.org`, администратора тенанта academy. Консоль удобна для одного заказа, а манифест можно хранить в Git и применять снова. В домашней папке лежит заготовка `postgres-reports.yaml`: база `reports` в пространстве имён `tenant-academy`, в которой не заполнены число экземпляров `replicas` и размер тома `size`. Откройте её командой `nano postgres-reports.yaml` и впишите один экземпляр (число `1` без кавычек) и том 5 ГиБ (`5Gi`). Какие ещё поля есть у заказа, покажет команда `kubectl explain postgres.spec`.',
          'The lab again acts as `erin@example.org`, the administrator of tenant academy. The console is handy for one order, while a manifest can live in Git and be applied again. Your home folder has a draft, `postgres-reports.yaml`: the database `reports` in the namespace `tenant-academy`, with the number of instances `replicas` and the volume size `size` left empty. Open it with `nano postgres-reports.yaml` and fill in one instance (the number `1` without quotes) and a 5 GiB volume (`5Gi`). The command `kubectl explain postgres.spec` shows which other fields an order has.',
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
          hint: bi('Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w`.', 'Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w`.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            return isTrue(a) && isTrue(a, 'workloadsReady');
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
      id: 'delete',
      title: bi('Удаление приложения', 'Deleting the application'),
      minutes: '17–25',
      body: [
        bi(
          'Приложение удаляют так же, как создают, через один объект. Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. Платформа удалит HelmRelease, Flux удалит релиз чарта, и вместе с ним исчезнут кластер CloudNativePG, его поды и Service. Проверьте это командами `kubectl get pods -n tenant-academy` и `kubectl get svc -n tenant-academy`.',
          'An application is deleted the way it is created, through one object. Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. The platform deletes the HelmRelease, Flux uninstalls the chart release, and the CloudNativePG cluster, its pods and its Services go with it. Check this with `kubectl get pods -n tenant-academy` and `kubectl get svc -n tenant-academy`.',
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
