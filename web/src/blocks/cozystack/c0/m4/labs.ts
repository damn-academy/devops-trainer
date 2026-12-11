// Module 4, the lab lessons: «Postgres из консоли» (lab c0.postgres-console:
// Postgres orders ordered in the console by academy's admin, Ready and
// WorkloadsReady, two instances on different nodes, a table with a row) and
// «Тот же заказ через kubectl» (lab c0.postgres-kubectl: Postgres reports with
// replicas 1 and size 5Gi, its HelmRelease Ready, the Service -rw found, the
// app deleted with its HelmRelease and pods). Outputs:
// goldens/1.8.0/transcripts/03-postgres.txt and 12-cleanup.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, lab, S, src, text } from '../m3/shared';

const READY = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders
NAME     READY   WORKLOADS   AGE     VERSION
orders   True    True        2m29s   746fab0ad290

$ kubectl get pods -n tenant-academy -o wide
NAME                                           READY   STATUS      RESTARTS   AGE    IP             NODE      NOMINATED NODE   READINESS GATES
postgres-orders-1                              1/1     Running     0          115s   10.244.0.119   cozy-01   <none>           <none>
postgres-orders-2                              1/1     Running     0          55s    10.244.0.121   cozy-01   <none>           <none>
postgres-orders-collation-repair-2c4tp         0/1     Completed   0          11s    10.244.0.129   cozy-01   <none>           <none>
postgres-orders-collation-repair-start-9trjc   0/1     Completed   0          18s    10.244.0.124   cozy-01   <none>           <none>
postgres-orders-init-job-6dmn4                 0/1     Completed   0          34s    10.244.0.122   cozy-01   <none>           <none>`;

const PVC = `$ kubectl get pvc -n tenant-academy
NAME                STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
postgres-orders-1   Bound    pvc-a7106207-f8c7-4d65-a573-5bb645f69d89   2Gi        RWO            local          <unset>                 2m30s
postgres-orders-2   Bound    pvc-f3250108-99ea-421b-83d1-2d6cb54a12af   2Gi        RWO            local          <unset>                 91s`;

export const labPostgresConsole: Lesson = {
  id: 'cozystack-fundamentals.lab-postgres-console',
  block: BLOCK,
  title: bi('Лабораторная: Postgres из консоли', 'Lab: Postgres from the console'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете в консоли Cozystack базу Postgres `orders`, ждёте, когда она станет готова, находите два её экземпляра на разных узлах и записываете в базу первую строку.',
    'As the administrator of tenant academy you order the Postgres database `orders` in the Cozystack console, wait until it is ready, find its two instances on different nodes and write the first row into the database.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.console', 'cozy.catalog', 'cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg', 'k8s.pod', 'k8s.pvc', 'k8s.node'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.deployApp, S.postgres, S.cnpg]),
  sections: [
    text(
      'why',
      'Большинство заказов в компании будут приходить через консоль: так работают стажёры, аналитики и все, кому не нужен kubectl. Поэтому первый заказ вы сделаете так, как его сделал бы сотрудник академии, а потом заглянете под капот и увидите в терминале всё, что консоль создала. Платформа во вкладке та же, что в модуле 3, и тенант academy, если вы его создавали, уже на месте; если нет, лабораторная создаст его сама.',
      'Most orders in a company will come through the console: that is how interns, analysts and everyone who does not need kubectl work. So you will make the first order the way an academy employee would, and then look under the hood and see in the terminal everything the console created. The platform in the tab is the same as in module 3, and tenant academy is already there if you created it; if not, the lab creates it itself.',
      'hook',
    ),
    text(
      'what',
      'Вы переключитесь на администратора тенанта academy, откроете в консоли каталог, выберете Postgres и закажете базу `orders` из двух экземпляров. Пока платформа её разворачивает, следите в терминале за условиями приложения: Ready сначала Unknown, потом True, а WorkloadsReady становится True, когда оба экземпляра работают. Затем вы найдёте поды экземпляров и проверите, что они стоят на разных узлах, подключитесь к базе, создадите таблицу и добавите в неё строку. Команды и цели, которые отмечаются сами, ждут вас в панели лабораторной слева.',
      'You will switch to the administrator of tenant academy, open the catalog in the console, choose Postgres and order the database `orders` with two instances. While the platform deploys it, follow the application’s conditions in the terminal: Ready is Unknown at first, then True, and WorkloadsReady becomes True once both instances work. Then you will find the instance pods and check that they are on different nodes, connect to the database, create a table and add a row to it. The commands and the goals, which tick themselves, wait for you in the lab panel on the left.',
    ),
    lab('c0.postgres-console'),
    text(
      'saw',
      'Консоль отправила в API тот же объект Postgres, который вы написали бы в YAML, и дальше заказ прошёл путь из прошлого урока: HelmRelease `postgres-orders`, объект Cluster, оператор CloudNativePG, экземпляры. Вот та же база на настоящей платформе, где записывали эталон для курса:',
      'The console sent the API the same Postgres object you would write in YAML, and from there the order went the way of the previous lesson: the HelmRelease `postgres-orders`, the Cluster object, the CloudNativePG operator, the instances. This is the same database on the real platform where the course’s reference was recorded:',
      'review',
    ),
    figure('saw-ready', READY),
    text(
      'saw-nodes',
      'Кроме двух экземпляров, в списке есть завершённые поды заданий, которые чарт запускает после установки: начальная настройка базы и обслуживание индексов, зависящих от правил сортировки строк (collation). Эталон записывали на платформе из одного узла, поэтому оба экземпляра там стоят на `cozy-01`. Во вкладке узлов три, и планировщик развёл экземпляры по разным узлам, чтобы отказ одного узла не уносил обе копии данных. Каждый экземпляр получил свой том на классе `local`, то есть на диске того узла, где он работает, а копию данных на другой узел держит сам PostgreSQL:',
      'Besides the two instances, the list has completed pods of the jobs the chart runs after the install: the database’s initial setup and the upkeep of indexes that depend on string collation rules. The reference was recorded on a single-node platform, so both instances are on `cozy-01` there. The tab has three nodes, and the scheduler spread the instances over different nodes, so that the loss of one node does not take both copies of the data. Each instance got its own volume of class `local`, on the disk of the node it runs on, and PostgreSQL itself keeps the copy of the data on the other node:',
      'review',
    ),
    figure('saw-pvc', PVC),
    text(
      'saw-sql',
      'Строка, которую вы записали, попала в основной экземпляр через Service `postgres-orders-rw` и оттуда в реплику. Что происходит с базой, когда узел основного экземпляра выключается, вы проверите в модуле 6, а в следующей лабораторной закажете ещё одну базу, на этот раз через kubectl.',
      'The row you wrote went into the primary through the Service `postgres-orders-rw` and from there to the replica. What happens to the database when the primary’s node goes down you will check in module 6, and in the next lab you will order one more database, this time with kubectl.',
      'review',
    ),
  ],
};

const SERVICES = `$ kubectl get svc -n tenant-academy
NAME                 TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
postgres-orders-r    ClusterIP   10.96.69.113    <none>        5432/TCP   2m29s
postgres-orders-ro   ClusterIP   10.96.151.169   <none>        5432/TCP   2m29s
postgres-orders-rw   ClusterIP   10.96.165.172   <none>        5432/TCP   2m29s`;

const DELETE = `$ kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders
postgres.apps.cozystack.io "orders" deleted from tenant-academy namespace

$ kubectl get credentials.core.cozystack.io -n tenant-academy
No resources found in tenant-academy namespace.`;

export const labPostgresKubectl: Lesson = {
  id: 'cozystack-fundamentals.lab-postgres-kubectl',
  block: BLOCK,
  title: bi('Лабораторная: тот же заказ через kubectl', 'Lab: the same order with kubectl'),
  summary: bi(
    'Вы заказываете базу Postgres `reports` манифестом через kubectl, проверяете её HelmRelease, находите Service для записи и удаляете приложение, а вместе с ним исчезают HelmRelease и поды.',
    'You order the Postgres database `reports` with a manifest through kubectl, check its HelmRelease, find the Service for writes and delete the application, and its HelmRelease and pods go with it.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.application', 'cozy.app-conditions', 'cozy.three-doors', 'cozy.cloudnative-pg', 'cozy.apps-api', 'k8s.helm-release', 'k8s.service', 'k8s.pod'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.api, S.postgres, S.helmRelease]),
  sections: [
    text(
      'why',
      'Консоль удобна для одного заказа, а команды, которые держат свои стенды в репозитории, заказывают базы манифестами: их можно проверить на ревью, повторить и удалить одной командой. В этой лабораторной вы пройдёте через вторую дверь к тому же API и убедитесь, что путь за ней тот же, а заодно увидите, что удаление приложения убирает всё, что платформа для него создала.',
      'The console is handy for a single order, while teams that keep their labs in a repository order databases with manifests: those can be reviewed, repeated and deleted with one command. In this lab you will go through the second door to the same API and see that the way behind it is the same, and you will also see that deleting an application removes everything the platform created for it.',
      'hook',
    ),
    text(
      'what',
      'Вы напишете манифест Postgres с именем `reports` в пространстве имён `tenant-academy`, с одним экземпляром и томом 5 ГиБ, и отправите его командой `kubectl apply`. Потом найдёте HelmRelease `postgres-reports` и дождётесь его готовности, выведете Service базы и найдёте тот, через который пишут, `postgres-reports-rw`. В конце вы удалите приложение `reports` командой `kubectl delete` и проверите, что вместе с ним исчезли HelmRelease и поды. Команды и цели ждут вас в панели лабораторной слева.',
      'You will write a Postgres manifest named `reports` in the namespace `tenant-academy`, with one instance and a 5 GiB volume, and send it with `kubectl apply`. Then you will find the HelmRelease `postgres-reports` and wait for it to become ready, list the database’s Services and find the one used for writes, `postgres-reports-rw`. Finally you will delete the application `reports` with `kubectl delete` and check that its HelmRelease and pods went with it. The commands and the goals wait for you in the lab panel on the left.',
    ),
    lab('c0.postgres-kubectl'),
    text(
      'saw',
      'Объект, который вы отправили через kubectl, ничем не отличается от заказанного в консоли, кроме записи в `managedFields`, поэтому консоль показывает базу `reports` рядом с `orders`. Имена Service складываются из имени HelmRelease и суффикса, так что у любой базы тенанта адрес для записи можно назвать заранее: `postgres-<имя>-rw`. В эталонной записи у базы `orders` их было три:',
      'The object you sent through kubectl differs from one ordered in the console only by the record in `managedFields`, so the console shows the database `reports` next to `orders`. The Service names join the HelmRelease name and a suffix, so the write address of any database of the tenant can be named in advance: `postgres-<name>-rw`. In the reference recording the database `orders` had three of them:',
      'review',
    ),
    figure('saw-svc', SERVICES),
    text(
      'saw-delete',
      'Удаляли вы объект приложения, а не HelmRelease. Пользователи тенанта с HelmRelease напрямую не работают: создавать их не может ни один уровень доступа, это видно в таблице прав из модуля 3. `cozystack-api` удаляет HelmRelease сам, контроллер Helm удаляет объекты чарта, а оператор CloudNativePG — экземпляры. Вместе с приложением пропадают и записи учётных данных его пользователей, как в эталонной записи:',
      'You deleted the application object, not the HelmRelease. Tenant users do not work with HelmReleases directly: no access level may create them, as the rights table of module 3 shows. `cozystack-api` deletes the HelmRelease itself, the Helm controller deletes the chart’s objects, and the CloudNativePG operator deletes the instances. The credential records of its users go together with the application, as in the reference recording:',
      'review',
    ),
    figure('saw-delete-out', DELETE),
  ],
};
