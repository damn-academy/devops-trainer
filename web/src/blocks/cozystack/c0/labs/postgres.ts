// Labs 4a «Postgres из консоли» and 4b «Тот же заказ через kubectl»
// (module 4). Outputs: goldens/1.8.0 transcript 03.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_REPORTS, TENANT_ACADEMY, app, isTrue, livePods, release, typedOk } from './common';

const pg = (c: CozyFacts, name: string) => c.postgres.find((p) => p.name === name && p.ns === NS);

export const postgresConsole: CozyLab = {
  id: 'c0.postgres-console',
  title: bi('Postgres из консоли', 'Postgres from the console'),
  intro: bi(
    'От имени администратора тенанта academy вы закажете в консоли базу данных Postgres из двух экземпляров, проследите за её условиями в терминале, найдёте экземпляры на разных узлах и создадите в базе таблицу со строкой.',
    'As the administrator of tenant academy you will order a Postgres database with two instances in the console, follow its conditions in the terminal, find the instances on different nodes and create a table with a row in the database.',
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
          text: bi('Postgres orders заказан в консоли от имени администратора тенанта', 'Postgres orders is ordered in the console as the tenant administrator'),
          hint: bi('В консоли откройте тенант academy, перейдите в каталог, выберите Postgres, назовите базу orders и нажмите кнопку создания.', 'In the console, open tenant academy, go to the catalog, choose Postgres, name the database orders and press the create button.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'orders');
            return !!a && a.via === 'console' && a.createdBy === 'erin@example.org';
          },
        },
        {
          id: 'ready',
          text: bi('Приложение orders в состоянии Ready и WorkloadsReady', 'The application orders is Ready and WorkloadsReady'),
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
          'Приложения тенанта подключаются к базе через Service `postgres-orders-rw`, который всегда указывает на основной экземпляр. Подключитесь так же: `psql -h postgres-orders-rw.tenant-academy app`. Создайте таблицу командой `CREATE TABLE items (id serial PRIMARY KEY, name text);`, добавьте строку командой `INSERT INTO items (name) VALUES (\'first\');` и проверьте её запросом `SELECT * FROM items;`. Выйти из psql можно командой `\\q`.',
          'The tenant\'s applications connect to the database through the Service `postgres-orders-rw`, which always points to the primary. Connect the same way: `psql -h postgres-orders-rw.tenant-academy app`. Create a table with `CREATE TABLE items (id serial PRIMARY KEY, name text);`, add a row with `INSERT INTO items (name) VALUES (\'first\');` and check it with `SELECT * FROM items;`. The command `\\q` leaves psql.',
        ),
      ],
      goals: [
        {
          id: 'row',
          text: bi('В базе orders есть таблица хотя бы с одной строкой', 'The database orders has a table with at least one row'),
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
    'Вы закажете Postgres reports манифестом через kubectl, найдёте его HelmRelease и Service для записи, а потом удалите приложение и проверите, что платформа убрала всё, что для него создала.',
    'You will order Postgres reports with a manifest through kubectl, find its HelmRelease and the Service for writes, then delete the application and check that the platform removed everything it created for it.',
  ),
  identity: 'academy-admin',
  prepare: [TENANT_ACADEMY],
  files: { 'postgres-reports.yaml': POSTGRES_REPORTS },
  sample: {
    command: 'kubectl get hr -n tenant-academy postgres-orders',
    output: 'NAME              AGE   READY     STATUS\npostgres-orders   1s    Unknown   Running \'install\' action with timeout of 10m0s',
  },
  parts: [
    {
      id: 'apply',
      title: bi('Манифест и HelmRelease', 'The manifest and the HelmRelease'),
      minutes: '0–15',
      body: [
        bi(
          'Консоль удобна для одного заказа, а манифест можно хранить в Git и применять снова. В домашней папке лежит манифест базы: посмотрите его командой `cat postgres-reports.yaml`. В нём база `reports` в пространстве имён `tenant-academy` с одним экземпляром (`replicas: 1`) и томом 5 ГиБ (`size: 5Gi`). Отправьте его командой `kubectl apply -f postgres-reports.yaml`.',
          'The console is handy for one order, while a manifest can live in Git and be applied again. Your home folder has a database manifest: look at it with `cat postgres-reports.yaml`. It describes the database `reports` in the namespace `tenant-academy` with one instance (`replicas: 1`) and a 5 GiB volume (`size: 5Gi`). Send it with `kubectl apply -f postgres-reports.yaml`.',
        ),
        bi(
          'Из заказа cozystack-api сделал HelmRelease с приставкой `postgres-` к имени. Следите за ним командой `kubectl get hr -n tenant-academy postgres-reports -w`: в столбце STATUS видно, как Flux устанавливает чарт, а READY становится True, когда установка закончена.',
          'From the order cozystack-api made a HelmRelease with the prefix `postgres-` in front of the name. Watch it with `kubectl get hr -n tenant-academy postgres-reports -w`: the STATUS column shows Flux installing the chart, and READY becomes True once the install is done.',
        ),
      ],
      goals: [
        {
          id: 'created',
          text: bi('Postgres reports создан через kubectl с replicas: 1 и size: 5Gi', 'Postgres reports is created with kubectl with replicas: 1 and size: 5Gi'),
          hint: bi('Наберите `kubectl apply -f postgres-reports.yaml`.', 'Type `kubectl apply -f postgres-reports.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'reports');
            return !!a && a.via === 'kubectl' && Number(a.spec.replicas) === 1 && a.spec.size === '5Gi';
          },
        },
        {
          id: 'hr',
          text: bi('HelmRelease postgres-reports готов', 'The HelmRelease postgres-reports is ready'),
          hint: bi('Наберите `kubectl get hr -n tenant-academy postgres-reports -w`.', 'Type `kubectl get hr -n tenant-academy postgres-reports -w`.'),
          check: (f) => release(f.c, 'postgres-reports')?.ready?.status === 'True',
        },
      ],
    },
    {
      id: 'service',
      title: bi('Service для записи', 'The Service for writes'),
      minutes: '15–20',
      body: [
        bi(
          'Чарт создал для базы три Service: `-rw` ведёт на основной экземпляр и принимает запись, `-ro` ведёт только на реплики, а `-r` — на любой экземпляр. Выведите их командой `kubectl get svc -n tenant-academy` и найдите `postgres-reports-rw`: адрес этого Service приложение указывает в строке подключения.',
          'The chart created three Services for the database: `-rw` leads to the primary and accepts writes, `-ro` leads only to replicas, and `-r` to any instance. List them with `kubectl get svc -n tenant-academy` and find `postgres-reports-rw`: its address is what an application puts in its connection string.',
        ),
      ],
      goals: [
        {
          id: 'svc',
          text: bi('Найти Service postgres-reports-rw', 'Find the Service postgres-reports-rw'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\b(svc|services?)\b/, [/^postgres-reports-rw\s/m]),
        },
      ],
    },
    {
      id: 'delete',
      title: bi('Удаление приложения', 'Deleting the application'),
      minutes: '20–30',
      body: [
        bi(
          'Удаляют приложение так же, как создают: одним объектом. Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. Платформа удалит HelmRelease, Flux удалит релиз чарта, и вместе с ним исчезнут кластер CloudNativePG и его поды. Проверьте это командами `kubectl get hr -n tenant-academy` и `kubectl get pods -n tenant-academy`.',
          'An application is deleted the way it is created: as one object. Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. The platform deletes the HelmRelease, Flux uninstalls the chart release, and the CloudNativePG cluster and its pods go with it. Check this with `kubectl get hr -n tenant-academy` and `kubectl get pods -n tenant-academy`.',
        ),
      ],
      goals: [
        {
          id: 'deleted',
          text: bi('Приложение reports удалено вместе с HelmRelease и подами', 'The application reports is deleted together with its HelmRelease and pods'),
          hint: bi('Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`.', 'Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`.'),
          check: (f) =>
            f.done.has('created') && !f.c.apps.some((a) => a.kind === 'Postgres' && a.name === 'reports' && a.ns === NS) &&
            !release(f.c, 'postgres-reports') && !livePods(f.c).some((p) => p.ns === NS && p.labels['cnpg.io/cluster'] === 'postgres-reports'),
        },
      ],
    },
  ],
};
