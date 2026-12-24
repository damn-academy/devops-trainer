// Module 4, the lab lessons: «Postgres из консоли» (lab c0.postgres-console:
// Postgres orders ordered in the console by academy's admin, Ready and
// WorkloadsReady, two instances on different nodes, a table with a row) and
// «Тот же заказ через kubectl» (lab c0.postgres-kubectl: Postgres reports with
// replicas 1 and size 5Gi filled into a draft manifest, Ready and
// WorkloadsReady, the Service -rw found, the app deleted with its HelmRelease
// and pods, then the database audit written from scratch), both as academy's
// tenant admin. Outputs:
// goldens/1.8.0/transcripts/03-postgres.txt and 12-cleanup.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, S, src, text } from '../m3/shared';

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
  title: bi('Лабораторная работа «Postgres из консоли»', 'Lab: Postgres from the console'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете в консоли Cozystack базу Postgres `orders`, ждёте, когда она станет готова, находите два её экземпляра на разных узлах и записываете в базу первую строку.',
    'As the administrator of the academy tenant you order the Postgres database `orders` in the Cozystack console, wait until it is ready, find its two instances on different nodes and write the first row into the database.',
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
      'Большинство заказов в «Веллуме» будут приходить через консоль: так работают стажёры, аналитики и все, кому не нужен kubectl. Поэтому первый заказ вы сделаете так, как его сделал бы сотрудник академии, а потом посмотрите в терминале, что консоль создала. Платформа во вкладке та же, что в модуле 3, и тенант academy, если вы его создавали, уже на месте; если нет, лабораторная создаст его сама.',
      'Most orders at Vellum will come through the console: that is how interns, analysts and everyone who does not need kubectl work. So you will make the first order the way an academy employee would, and then look in the terminal at what the console created. The platform in the tab is the same as in module 3, and the academy tenant is already there if you created it; if not, the lab creates it itself.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени `erin@example.org`, администратора тенанта academy. Вы откроете в консоли каталог, выберете Postgres и закажете базу `orders` из двух экземпляров. Пока платформа её разворачивает, следите в терминале за условиями приложения: Ready сначала Unknown, потом True, а WorkloadsReady становится True, когда оба экземпляра работают. Затем вы найдёте поды экземпляров и проверите, что они стоят на разных узлах, подключитесь к базе, создадите таблицу и добавите в неё строку. Команды и цели, которые отмечаются сами, ждут вас в панели лабораторной слева.',
      'The lab acts as `erin@example.org`, the administrator of the academy tenant. You will open the catalog in the console, choose Postgres and order the `orders` database with two instances. While the platform deploys it, follow the application’s conditions in the terminal: Ready is Unknown at first, then True, and WorkloadsReady becomes True once both instances work. Then you will find the instance pods and check that they are on different nodes, connect to the database, create a table and add a row to it. The commands and the goals, which tick themselves, wait for you in the lab panel on the left.',
    ),
    lab('c0.postgres-console'),
    ...after(
    text(
      'saw',
      'Консоль отправляет в API тот же объект Postgres, который вы написали бы в YAML, и дальше заказ проходит путь из урока о пути заказа: HelmRelease `postgres-orders`, объект Cluster, оператор CloudNativePG, экземпляры. Так та же база выглядела на настоящей платформе, где записывали эталон для курса:',
      'The console sends the API the same Postgres object you would write in YAML, and from there the order takes the path from the lesson on the order path: the `postgres-orders` HelmRelease, the Cluster object, the CloudNativePG operator, the instances. This is how the same database looked on the real platform where the course’s reference was recorded:',
      'review',
    ),
    figure('saw-ready', READY),
    text(
      'saw-nodes',
      'Кроме двух экземпляров, в списке есть завершённые поды заданий, которые чарт запускает после установки: начальная настройка базы и обслуживание индексов, зависящих от правил сортировки строк (collation). Эталон записывали на платформе из одного узла, поэтому оба экземпляра там стоят на `cozy-01`. Во вкладке узлов три, и скедулер разводит экземпляры по разным узлам, чтобы при отказе одного узла база не потеряла оба экземпляра. Каждый экземпляр получает свой том на классе `local`, то есть на диске того узла, где он работает, а реплику данных на другом узле поддерживает сам PostgreSQL:',
      'Besides the two instances, the list has completed pods of the jobs the chart runs after the install: the database’s initial setup and the upkeep of indexes that depend on string collation rules. The reference was recorded on a single-node platform, so both instances are on `cozy-01` there. The tab has three nodes, and the scheduler spreads the instances over different nodes, so that the database does not lose both instances when one node fails. Each instance gets its own volume of class `local`, on the disk of the node it runs on, and PostgreSQL itself keeps the replica of the data on the other node up to date:',
      'review',
    ),
    figure('saw-pvc', PVC),
    text(
      'saw-sql',
      'Строка, которую вы записали, попадает в основной экземпляр через Service `postgres-orders-rw` и оттуда в реплику. Во вкладке psql подключается к базе без пароля, а на настоящей платформе 1.8 базу заказывают с пользователем в поле `users`, и администратор тенанта выдаёт ему пароль запросом `mint` к Credentials API. Как это делается, покажет следующая лабораторная, а подробно об этом рассказывает курс [«Cozystack для команд приложений»](/ru/course/cozystack-app-teams). Что происходит с базой, когда узел основного экземпляра выключается, вы проверите в модуле 6, а в следующей лабораторной закажете ещё одну базу, на этот раз через kubectl.',
      'The row you wrote goes into the primary through the `postgres-orders-rw` Service and from there to the replica. In the tab psql connects to the database without a password, while on a real 1.8 platform the database is ordered with a user in the `users` field, and the tenant administrator mints a password for that user with a `mint` request to the Credentials API. The next lab shows how, and the course [Cozystack for Application Teams](/en/course/cozystack-app-teams) covers it in detail. What happens to the database when the primary’s node goes down you will check in module 6, and in the next lab you will order one more database, this time with kubectl.',
      'review',
    ),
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
  title: bi('Лабораторная работа «Тот же заказ через kubectl»', 'Lab: the same order with kubectl'),
  summary: bi(
    'От имени администратора тенанта academy вы дописываете манифест базы Postgres `reports` и заказываете её через kubectl, следите за её условиями, находите Service для записи, выдаёте пароль пользователя базы через Credentials API, удаляете приложение вместе с его экземплярами, Service и объектами Credential, находите причину, по которой не стала готовой база `ledger`, и исправляете её заказ, а затем сами пишете манифест базы `audit`.',
    'As the administrator of the academy tenant you finish the manifest of the Postgres database `reports` and order it with kubectl, follow its conditions, find the Service for writes, issue a database user’s password through the Credentials API, delete the application together with its instances, Services and Credential objects, find out why the `ledger` database did not become ready and fix its order, and then write the manifest of the `audit` database yourself.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.application', 'cozy.app-conditions', 'cozy.three-doors', 'cozy.cloudnative-pg', 'cozy.apps-api', 'k8s.helm-release', 'k8s.service', 'k8s.pod'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.api, S.postgres, S.helmRelease]),
  sections: [
    text(
      'why',
      'Консоль удобна для одного заказа, а команды, которые хранят описание своих сред в репозитории, заказывают базы манифестами: манифест можно проверить вместе с другими изменениями в репозитории, применить снова и удалить одной командой. В этой лабораторной вы пройдёте через вторую дверь к тому же API и убедитесь, что путь за ней тот же, а заодно узнаете, где взять пароль к заказанной базе, и увидите, что удаление приложения убирает его экземпляры, Service и объекты Credential. А ещё вы найдёте причину, по которой не стал готовым чужой заказ: это умение пригодится в работе чаще всего.',
      'The console is handy for a single order, while teams that keep their environments in a repository order databases with manifests: a manifest can be reviewed with the other changes in the repository, applied again and deleted with one command. In this lab you will go through the second door to the same API and see that the path behind it is the same, and you will also learn where the password of the ordered database comes from and see that deleting an application removes its instances, Services and Credential objects. You will also find out why someone else\'s order did not become ready: this is the skill you will use at work most often.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени `erin@example.org`, администратора тенанта academy с уровнем доступа `admin`: этот уровень заказывает и удаляет приложения, но не читает объекты Secret. В домашней папке лежит заготовка манифеста Postgres `reports` в пространстве имён `tenant-academy`: вы впишете в неё один экземпляр и том 5\u00a0ГиБ и отправите её командой `kubectl apply`. Потом дождётесь, пока приложение станет Ready и WorkloadsReady, выведете Service базы и найдёте тот, через который пишут, `postgres-reports-rw`. Пароль пользователя базы лежит не в Secret, который erin прочитать не может: вы выведете объекты Credential базы и выдайте пароль запросом `mint` к Credentials API, а адрес `postgres-reports-rw`, порт 5432 и этот пароль вместе дают всё, что нужно сервису для подключения. Затем вы удалите приложение `reports` командой `kubectl delete` и проверите, что вместе с ним исчезли поды и Service. После этого вы отправите манифест базы `ledger`, который прислала бухгалтерия, увидите, что база не становится готовой, и сами найдёте причину по условиям приложения и событиям тенанта. В последней части вы без подсказки напишете манифест базы `audit` из двух экземпляров с томами по 1\u00a0ГиБ. Команды и цели ждут вас в панели лабораторной слева.',
      'The lab acts as `erin@example.org`, the administrator of the academy tenant with the access level `admin`: this level orders and deletes applications but does not read Secret objects. Your home folder has a draft manifest of Postgres `reports` in the `tenant-academy` namespace: you will fill in one instance and a 5\u00a0GiB volume and send it with `kubectl apply`. Then you will wait until the application is Ready and WorkloadsReady, list the database’s Services and find the one used for writes, `postgres-reports-rw`. The password of a database user is not in a Secret, which erin cannot read: you will list the database’s Credential objects and issue a password with a `mint` request to the Credentials API, and the address `postgres-reports-rw`, port 5432 and this password together give a service everything it needs to connect. After that you will delete the `reports` application with `kubectl delete` and check that its pods and Services went with it. Next you will send the manifest of the `ledger` database that the accounting team sent, see that the database does not become ready, and find the cause yourself from the application\'s conditions and the tenant\'s events. In the last part you will write, with no hint, the manifest of the `audit` database with two instances and 1\u00a0GiB volumes. The commands and the goals wait for you in the lab panel on the left.',
    ),
    lab('c0.postgres-kubectl'),
    ...after(
    text(
      'saw',
      'Объект, который вы отправляете через kubectl, ничем не отличается от заказанного в консоли, поэтому консоль показывает базу `reports` рядом с `orders`, и по самому объекту нельзя узнать, через какую дверь он пришёл. Имена Service складываются из имени HelmRelease и суффикса, так что у любой базы тенанта адрес для записи можно назвать заранее: `postgres-<имя>-rw`. В эталонной записи у базы `orders` их было три:',
      'The object you send through kubectl is no different from one ordered in the console, so the console shows the `reports` database next to `orders`, and the object itself does not tell which door it came through. The Service names join the HelmRelease name and a suffix, so the write address of any database of the tenant can be named in advance: `postgres-<name>-rw`. In the reference recording the `orders` database had three of them:',
      'review',
    ),
    figure('saw-svc', SERVICES),
    text(
      'saw-delete',
      'Удаляете вы объект приложения, а не HelmRelease. Пользователи тенанта с HelmRelease напрямую не работают: ни один уровень доступа не позволяет его создать, это видно в таблице прав из модуля 3, а прочитать его тоже нельзя, потому что в ролях тенанта нет группы `helm.toolkit.fluxcd.io`. `cozystack-api` удаляет HelmRelease сам, контроллер Helm удаляет объекты чарта, а оператор CloudNativePG — экземпляры. Вместе с приложением пропадают и объекты Credential его пользователей. В эталонной записи так в конце курса удаляли базу `orders`; вы удаляете `reports`, а `orders` остаётся до модуля 6, где на ней проверяют отказ узла:',
      'You delete the application object, not the HelmRelease. Tenant users do not work with HelmReleases directly: no access level lets them create one, as the permissions table of module 3 shows, and they cannot read one either, because the tenant roles do not include the `helm.toolkit.fluxcd.io` group. `cozystack-api` deletes the HelmRelease itself, the Helm controller deletes the chart’s objects, and the CloudNativePG operator deletes the instances. The Credential objects of its users go together with the application. In the reference recording this is how the `orders` database was deleted at the end of the course; you delete `reports`, while `orders` stays until module 6, where it is used to test a node failure:',
      'review',
    ),
    figure('saw-delete-out', DELETE),
    text(
      'saw-stuck',
      'Заказ базы `ledger` API принял, потому что сам заказ квоту не занимает: её занимают поды, которые потом создают по нему оператор и Helm. Квота тенанта отклонила под задания initdb, и приложение осталось с `WorkloadsReady=False`, а событие `exceeded quota` назвало, сколько процессоров под просил и сколько их осталось. Так выглядит любой заказ, который не стал готовым: условия приложения говорят, на каком шаге он остановился, а события и описание объектов называют причину. На записи настоящей установки тот же отказ получила база `big` в тенанте teama, а порядок поиска причины подробно разбирает следующий урок, [«Как читать состояние приложения»](/ru/lesson/cozystack-fundamentals.app-status).',
      'The API accepted the order of the `ledger` database, because the order itself takes no quota: the pods that the operator and Helm create from it do. The tenant quota rejected the pod of the initdb job, the application stayed at `WorkloadsReady=False`, and the `exceeded quota` event said how many CPUs the pod asked for and how many were left. Any order that did not become ready looks like this: the application\'s conditions say at which step it stopped, and the events and the descriptions of objects name the cause. In the recording of a real installation the `big` database in the teama tenant got the same rejection, and the next lesson, [How to read an application’s state](/en/lesson/cozystack-fundamentals.app-status), goes through the order of looking for the cause step by step.',
      'review',
    ),
    ),
  ],
};
