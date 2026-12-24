// Module 4, lesson 1 «От карточки каталога до пода». The order path:
// the application object in apps.cozystack.io (by its ApplicationDefinition)
// → cozystack-api keeps it as a HelmRelease → Flux's helm-controller
// installs the chart → the CloudNativePG operator creates the instances,
// volumes and Services; the conditions Ready, Released and WorkloadsReady;
// three doors to one API: the console, kubectl and Terraform. The living
// model «Путь заказа». Outputs: goldens/1.8.0/transcripts/03 and 04. The
// application object carries no managedFields (cozystack-api builds it from
// the HelmRelease), so the doors cannot be told apart in the API.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, look, mcq, more, options, quiz, S, src, summary, text } from '../m3/shared';

export const ORDER_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m4-who-pods',
    bi('Кто создаёт под `postgres-orders-1` после того, как администратор заказал базу `orders`?', 'Who creates the `postgres-orders-1` pod after the administrator ordered the `orders` database?'),
    options(
      [bi('Оператор CloudNativePG по объекту Cluster', 'The CloudNativePG operator, from the Cluster object'), bi('Чарт создаёт только заявку оператору, объект Cluster, а экземпляры, тома и Service создаёт оператор.', 'The chart creates only the request to the operator, the Cluster object, and the operator creates the instances, volumes and Services.')],
      [bi('Контроллер Helm из Flux, когда устанавливает чарт', 'Flux’s Helm controller, while installing the chart'), bi('Контроллер Helm создаёт объекты из чарта: Cluster, WorkloadMonitor, записи учётных данных. Подов среди них нет.', 'The Helm controller creates the chart’s objects: the Cluster, the WorkloadMonitor, the credential records. There are no pods among them.')],
      [bi('`cozystack-api`, когда принимает заказ', '`cozystack-api`, when it accepts the order'), bi('`cozystack-api` проверяет заказ и хранит его как HelmRelease, а до подов дело доходит двумя шагами позже.', '`cozystack-api` checks the order and keeps it as a HelmRelease; the pods come two steps later.')],
      [bi('Скедулер Kubernetes', 'The Kubernetes scheduler'), bi('Скедулер выбирает узел для уже созданного пода, но сам поды не создаёт.', 'The scheduler picks a node for a pod that already exists, but creates no pods itself.')],
    ),
    ['cozy.cloudnative-pg'],
  ),
  mcq(
    'cozy.q.m4-unknown',
    bi('База заказана восемь минут назад. `kubectl get postgreses` показывает у неё READY Unknown и WORKLOADS False. Что из этого следует?', 'The database was ordered eight minutes ago. `kubectl get postgreses` shows READY Unknown and WORKLOADS False for it. What follows from this?'),
    options(
      [bi('Установка чарта ещё идёт, а рабочих экземпляров нет, и причину видно ниже по цепочке', 'The chart install is still running, no instances are running yet, and the cause is further down the chain'), bi('Unknown с причиной Progressing значит, что контроллер Helm ещё ждёт объекты, а у него на это 10 минут. Ждать до конца срока не нужно: причину уже видно ниже по цепочке.', 'Unknown with reason Progressing means the Helm controller is still waiting for the objects, and it has 10 minutes for that. There is no need to wait for the timeout: the cause is already visible further down the chain.')],
      [bi('База работает, а консоль ещё не обновила состояние', 'The database is running; the console has just not refreshed the status'), bi('WORKLOADS False говорит, что WorkloadMonitor не видит рабочих экземпляров. Консоль здесь ни при чём: это вывод kubectl.', 'WORKLOADS False says the WorkloadMonitor sees no working instances. The console has nothing to do with it: this is kubectl output.')],
      [bi('Установка чарта уже завершилась ошибкой, и HelmRelease больше не будет повторять попытки', 'The chart install has already failed, and the HelmRelease will not retry it any more'), bi('При ошибке Ready стало бы False с причиной InstallFailed. Пока это Unknown, установка ещё не кончилась.', 'On a failure Ready would become False with reason InstallFailed. While it is Unknown, the install has not ended yet.')],
    ),
    ['cozy.app-conditions'],
  ),
  mcq(
    'cozy.q.m4-doors',
    bi('Одну базу заказали в консоли, другую через kubectl, третью через Terraform. Чем отличаются три объекта Postgres в API?', 'One database was ordered in the console, another with kubectl, a third with Terraform. How do the three Postgres objects differ in the API?'),
    options(
      [bi('Ничем: все три двери отправляют один и тот же объект, и `cozystack-api` хранит его одинаково', 'They do not differ: all three doors send the same object, and `cozystack-api` keeps it the same way'), bi('Сервер `cozystack-api` сохраняет заказ как HelmRelease и не запоминает, через какую дверь он пришёл, поэтому дальше путь у всех трёх общий.', 'The server `cozystack-api` saves the order as a HelmRelease and does not remember which door it came through, so from there on all three take the same path.')],
      [bi('Полем `managedFields`, где записано, какая программа создала объект', 'By `managedFields`, which records which program created the object'), bi('У объекта приложения нет поля `managedFields`: `cozystack-api` собирает его из HelmRelease при каждом чтении, а сам HelmRelease при любой двери создаёт он же.', 'An application object has no `managedFields`: `cozystack-api` builds it from the HelmRelease on every read, and it creates that HelmRelease itself whatever the door.')],
      [bi('Консоль создаёт HelmRelease сама, минуя `cozystack-api`', 'The console creates the HelmRelease itself, bypassing `cozystack-api`'), bi('Консоль работает через тот же API, что и kubectl, и права проверяются одинаково.', 'The console works through the same API as kubectl, and the permissions are checked the same way.')],
      [bi('Базу, заказанную через kubectl, консоль не показывает в списке приложений тенанта', 'A database ordered with kubectl does not show in the console’s list of the tenant’s applications'), bi('Консоль читает тот же API, поэтому видит все приложения тенанта, как бы их ни заказали.', 'The console reads the same API, so it sees all the tenant’s applications however they were ordered.')],
    ),
    ['cozy.three-doors'],
  ),
  mcq(
    'cozy.q.m4-hr-name',
    bi('Рядом с объектом `orders` в выводе выше появился HelmRelease `postgres-orders`. Как будет называться HelmRelease, если в том же тенанте заказать Postgres с именем `reports`?', 'Next to the `orders` object the output above shows the `postgres-orders` HelmRelease. What will the HelmRelease be called if a Postgres named `reports` is ordered in the same tenant?'),
    options(
      ['postgres-reports', bi('Имя HelmRelease складывается из префикса, который задаёт ApplicationDefinition вида Postgres, и имени приложения.', 'The HelmRelease name joins the prefix set by the ApplicationDefinition of the Postgres kind and the application’s name.')],
      ['reports', bi('Имя приложения в HelmRelease остаётся, но перед ним стоит префикс вида приложения, иначе виртуальная машина и база с одним именем столкнулись бы.', 'The application’s name stays in the HelmRelease, but the prefix of the application kind comes before it; otherwise a machine and a database with one name would clash.')],
      ['tenant-academy-reports', bi('Это похоже на имя пространства имён дочернего тенанта. HelmRelease приложения называется по виду приложения, а не по тенанту.', 'That looks like a child tenant’s namespace name. An application’s HelmRelease is named after the application kind, not the tenant.')],
    ),
    ['cozy.application'],
  ),
  mcq(
    'cozy.q.m4-inventory',
    bi('Посмотрите на опись HelmRelease `postgres-orders` выше. Почему в ней два объекта CredentialTemplate?', 'Look at the inventory of the `postgres-orders` HelmRelease above. Why does it hold two CredentialTemplate objects?'),
    options(
      [bi('Чарт создаёт по одному на каждого пользователя из `users`', 'The chart creates one for each user in `users`'), bi('По одному CredentialTemplate на пользователя из поля `users`: по ним платформа заводит учётные записи пользователей базы.', 'One CredentialTemplate per user of the `users` field: from them the platform sets up the database user accounts.')],
      [bi('В заказе два экземпляра, и у каждого свой пароль', 'The order has two instances, and each has its own password'), bi('Пользователи базы общие для всех экземпляров: реплика получает тех же пользователей от основного экземпляра.', 'The database users are shared by all instances: a replica gets the same users from the primary.')],
      [bi('Один шаблон для базы `shop`, второй для служебной базы `postgres`', 'One template for the `shop` database, the other for the built-in the `postgres` database'), bi('Шаблоны заводятся на пользователей, а не на базы: их имена `postgres-orders.web` и `postgres-orders.report` повторяют имена пользователей.', 'The templates are made per user, not per database: their names `postgres-orders.web` and `postgres-orders.report` repeat the user names.')],
    ),
    ['cozy.application'],
  ),
];

const ORDER_YAML = `$ cat postgres-orders.yaml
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
    shop:
      roles:
        admin:
        - web
        readonly:
        - report

$ kubectl apply -f postgres-orders.yaml
postgres.apps.cozystack.io/orders created

$ kubectl get postgreses.apps.cozystack.io -n tenant-academy
NAME     READY     WORKLOADS   AGE   VERSION
orders   Unknown   <none>      1s    <unknown>

$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY     STATUS
postgres-orders   1s    Unknown   Running 'install' action with timeout of 10m0s`;

const INVENTORY = `$ kubectl describe hr -n tenant-academy postgres-orders | sed -n '/^Status:/,$p'
…
  Inventory:
    Entries:
      Id:                                  tenant-academy_postgres-orders-init-script__Secret
      V:                                   v1
      Id:                                  tenant-academy_postgres-orders_postgresql.cnpg.io_Cluster
      V:                                   v1
      Id:                                  tenant-academy_postgres-orders.report_cozystack.io_CredentialTemplate
      V:                                   v1alpha1
      Id:                                  tenant-academy_postgres-orders.web_cozystack.io_CredentialTemplate
      V:                                   v1alpha1
      Id:                                  tenant-academy_postgres-orders-ca_internal.cozystack.io_TenantProjection
      V:                                   v1alpha1
      Id:                                  tenant-academy_postgres-orders_cozystack.io_WorkloadMonitor
      V:                                   v1alpha1
…`;

const OPERATOR = `$ kubectl get clusters.postgresql.cnpg.io -n tenant-academy
NAME              AGE     INSTANCES   READY   STATUS                     PRIMARY
postgres-orders   2m29s   2           2       Cluster in healthy state   postgres-orders-1

$ kubectl get svc -n tenant-academy
NAME                 TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
postgres-orders-r    ClusterIP   10.96.69.113    <none>        5432/TCP   2m29s
postgres-orders-ro   ClusterIP   10.96.151.169   <none>        5432/TCP   2m29s
postgres-orders-rw   ClusterIP   10.96.165.172   <none>        5432/TCP   2m29s`;

const CONDITIONS = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=Unknown Progressing: Running 'install' action with timeout of 10m0s
WorkloadsReady=False WorkloadMonitorCheck: One or more workloads are not operational

# waited: Postgres orders Ready

$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=True InstallSucceeded: Helm install succeeded for release tenant-academy/postgres-orders.v1 with chart postgres@0.0.0+746fab0ad290
Released=True InstallSucceeded: Helm install succeeded for release tenant-academy/postgres-orders.v1 with chart postgres@0.0.0+746fab0ad290
WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational`;

const TERRAFORM = `provider "kubernetes" {
  config_path = "~/.kube/config"
}

resource "kubernetes_manifest" "orders" {
  manifest = {
    "apiVersion" = "apps.cozystack.io/v1alpha1"
    "kind"       = "Postgres"
    "metadata" = {
      "name"      = "orders"
      "namespace" = "tenant-academy"
    }
    "spec" = {
      "replicas" = 2
      "size"     = "2Gi"
    }
  }

  field_manager {
    force_conflicts = true
  }
}`;

const MINT = `$ kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f <(echo '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}') | jq 'walk(if type=="object" and has("password") then .password="<redacted>" else . end)'
{
  "kind": "CredentialRequest",
  "apiVersion": "core.cozystack.io/v1alpha1",
  "metadata": {},
  "spec": {},
  "status": {
    "username": "web",
    "password": "<redacted>",
    "issuedAt": "2026-12-09T21:26:19Z"
  }
}

$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN      AGE
postgres-orders.report   Postgres/orders   report   NotIssued   2m42s
postgres-orders.web      Postgres/orders   web      Minted      2m42s`;

const CREDENTIALS = `$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN      AGE
postgres-orders.report   Postgres/orders   report   NotIssued   2m40s
postgres-orders.web      Postgres/orders   web      NotIssued   2m40s

$ kubectl get secret -n tenant-academy postgres-orders-credentials 2>&1
Error from server (NotFound): secrets "postgres-orders-credentials" not found
[exit code 1]

$ kubectl get tenantsecrets.core.cozystack.io -n tenant-academy
NAME                        TYPE                                  AGE
kubeconfig-tenant-academy   Opaque                                3m22s
postgres-orders.tenant-ca   Opaque                                2m42s
tenant-academy              kubernetes.io/service-account-token   3m22s`;

export const orderPath: Lesson = {
  id: 'cozystack-fundamentals.order-path',
  block: BLOCK,
  title: bi('От карточки каталога до пода', 'From a catalog card to a pod'),
  summary: bi(
    'Заказ приложения — это объект в группе API `apps.cozystack.io`. Сервер `cozystack-api` хранит его как HelmRelease, контроллер Helm из Flux ставит чарт, а оператор, для Postgres это CloudNativePG, создаёт экземпляры, тома и Service. Условия Ready и Released повторяют HelmRelease, а WorkloadsReady показывает, работают ли нагрузки. Консоль, kubectl и Terraform — три двери к одному и тому же API.',
    'An application order is an object in the `apps.cozystack.io` API group. `cozystack-api` keeps it as a HelmRelease, Flux’s Helm controller installs the chart, and an operator, CloudNativePG for Postgres, creates the instances, volumes and Services. The Ready and Released conditions repeat the HelmRelease, while WorkloadsReady shows whether the workloads are running. The console, kubectl and Terraform are three doors to one and the same API.',
  ),
  introduces: ['cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg', 'cozy.three-doors'],
  uses: ['cozy.tenant', 'cozy.tenant-namespace', 'cozy.access-level', 'cozy.catalog', 'cozy.console', 'cozy.apps-api', 'cozy.application-definition', 'cozy.flux', 'k8s.operator', 'k8s.crd', 'k8s.helm-release', 'k8s.pod', 'k8s.service', 'k8s.pvc', 'k8s.secret'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.deployApp, S.api, S.appDefs, S.postgres, S.credentials, S.postgresChart, S.helmRelease, S.cnpg]),
  sections: [
    text(
      'hook',
      'Руководитель академии «Веллума» просит базу Postgres для учебного проекта к завтрашнему занятию. Раньше такая заявка ушла бы администратору баз данных, и база появилась бы через несколько дней. В Cozystack сотрудник академии с правами администратора тенанта заказывает её сам, в консоли или одной командой, и через пару минут получает кластер PostgreSQL из двух экземпляров. Но если база так и не появилась, нужно понимать, через чьи руки прошёл заказ и где он остановился, и этот урок проводит заказ по всему пути.\n\nЕсли вы пришли сюда сразу из первого модуля, вот три понятия, без которых урок не читается. [Тенант](/ru/lesson/cozystack-fundamentals.tenants) — отдельное пространство команды со своими пользователями, квотой и приложениями; приложения тенанта academy работают в пространстве имён `tenant-academy`. [Уровень доступа](/ru/lesson/cozystack-fundamentals.quotas-access) решает, что пользователь может делать в тенанте: заказывать и удалять приложения может уровень `admin`. Flux — набор контроллеров, которые устанавливают чарты Helm по объектам HelmRelease, и через него платформа ставит и себя, и приложения тенантов ([урок о пакетах платформы](/ru/lesson/cozystack-fundamentals.packages)).',
      'The head of Vellum’s academy asks for a Postgres database for a training project by tomorrow’s class. In the past such a request would have gone to a database administrator, and the database would have appeared in a few days. In Cozystack an academy employee with tenant administrator permissions orders it themselves, in the console or with one command, and gets a PostgreSQL cluster of two instances in a couple of minutes. But if the database never appears, you need to know whose hands the order passed through and where it stopped, and this lesson follows the order along its whole path.\n\nIf you came here straight from module 1, here are three concepts the lesson cannot be read without. A [tenant](/en/lesson/cozystack-fundamentals.tenants) is a team’s separate space with its own users, quota and applications; the applications of the academy tenant run in the `tenant-academy` namespace. An [access level](/en/lesson/cozystack-fundamentals.quotas-access) decides what a user may do in a tenant: the `admin` level may order and delete applications. Flux is a set of controllers that install Helm charts from HelmRelease objects, and the platform uses it to install both itself and the tenants’ applications ([the lesson on the platform’s packages](/en/lesson/cozystack-fundamentals.packages)).',
      'hook',
    ),
    text(
      'app',
      'Всё, что тенант заказывает в каталоге, Cozystack называет [[cozy.application|приложением]]: базу Postgres, виртуальную машину, кластер Kubernetes и даже сам тенант. Каждому виду приложения соответствует [[cozy.application-definition|ApplicationDefinition]] из модуля 2, и по нему API `apps.cozystack.io` выдаёт вид `Postgres` с полями `replicas`, `size`, `resourcesPreset`, `users` и `databases`. Вот заказ базы `orders` для тенанта academy и первые секунды после него:',
      'Everything a tenant orders in the catalog Cozystack calls an [[cozy.application|application]]: a Postgres database, a virtual machine, a Kubernetes cluster and even the tenant itself. Every kind of application has an [[cozy.application-definition|ApplicationDefinition]] from module 2, and from it the `apps.cozystack.io` API offers the kind `Postgres` with the fields `replicas`, `size`, `resourcesPreset`, `users` and `databases`. This is the order of the `orders` database for the academy tenant and the first seconds after it:',
    ),
    figure('order', ORDER_YAML),
    quiz('check-hr-name', 'cozy.q.m4-hr-name'),
    text(
      'fields',
      'Поля говорят платформе, что нужно: два экземпляра PostgreSQL, том по 2 ГиБ у каждого, размер экземпляра `t1.micro` с лимитом в 500m (половину процессора) и 256 МиБ памяти, два пользователя и база `shop`, в которой `web` получает права администратора базы, а `report` может только читать. Объект `orders` появился в API сразу, а рядом с ним появился HelmRelease `postgres-orders`: `cozystack-api` не хранит приложение отдельно, он записывает его как HelmRelease с именем `<префикс>-<имя>`, где префикс задаёт ApplicationDefinition (у Postgres это `postgres`), а поля `spec` становятся значениями чарта `postgres`. HelmRelease и объекты чарта видит только платформенная команда: администратору тенанта команды `kubectl get hr` и `kubectl describe hr` отвечают ошибкой Forbidden, потому что его уровень доступа этих объектов не открывает, поэтому их выводы в этом уроке записаны от имени администратора платформы. Администратор тенанта следит за тем же заказом по условиям приложения, о которых речь пойдёт ниже, по событиям своего пространства имён (`kubectl get events -n tenant-academy`) и по подам, а как пройти по этим следам от приложения до причины, разбирает урок [«Как читать состояние приложения»](/ru/lesson/cozystack-fundamentals.app-status).',
      'The fields tell the platform what is needed: two PostgreSQL instances, a 2 GiB volume for each, the instance size `t1.micro` with a limit of 500m (half a CPU) and 256 MiB of memory, two users and the `shop` database, in which `web` gets database administrator privileges and `report` may only read. The `orders` object appeared in the API at once, and the `postgres-orders` HelmRelease appeared next to it: `cozystack-api` does not keep the application separately, it writes it as a HelmRelease named `<prefix>-<name>`, where the ApplicationDefinition sets the prefix (`postgres` for Postgres), and the `spec` fields become the values of the `postgres` chart. Only the platform team sees the HelmRelease and the chart’s objects: for a tenant administrator `kubectl get hr` and `kubectl describe hr` fail with Forbidden, because their access level does not cover these objects, so their output in this lesson was recorded as the platform administrator. A tenant administrator follows the same order by the application’s conditions, which come up below, by the events of their namespace (`kubectl get events -n tenant-academy`) and by the pods, and the lesson [“How to read an application’s state”](/en/lesson/cozystack-fundamentals.app-status) shows how to follow these traces from the application to the cause.',
    ),
    text(
      'chain',
      'Дальше начинается цепочка, которую вы знаете по частям из модуля 2 и из профессии. Контроллер Helm из [[cozy.flux|Flux]] устанавливает чарт и создаёт его объекты. Опись установленного (inventory) показывает, что именно: секрет со скриптом начальной настройки, по объекту CredentialTemplate на пользователей `web` и `report` (по ним платформа заводит учётные записи пользователей базы), объект TenantProjection, который открывает тенанту сертификат базы, WorkloadMonitor, о котором речь пойдёт ниже, и главный объект, Cluster группы `postgresql.cnpg.io`.',
      'Then comes the chain you know in parts from module 2 and from the profession. The Helm controller of [[cozy.flux|Flux]] installs the chart and creates its objects. The inventory of what was installed shows exactly which: a secret with the initial setup script, a CredentialTemplate for each of the users `web` and `report` (from them the platform sets up the database user accounts), a TenantProjection that makes the database’s certificate available to the tenant, a WorkloadMonitor, which comes up below, and the main object, a Cluster of the `postgresql.cnpg.io` group.',
    ),
    figure('inventory', INVENTORY),
    quiz('check-inventory', 'cozy.q.m4-inventory'),
    text(
      'operator',
      'Объект Cluster — заявка оператору [[cozy.cloudnative-pg|CloudNativePG]], который разворачивает PostgreSQL в Kubernetes ([урок профессии об операторах](/ru/lesson/k8s-1.operators)). Оператор создаёт поды экземпляров, их тома и три Service для подключения: `-rw` указывает на основной экземпляр и годится для записи, `-ro` указывает только на реплики, а `-r` на любой экземпляр. Приложение тенанта подключается по этим именам и не знает, на каком узле сейчас работает основной экземпляр:',
      'The Cluster object is a request to the [[cozy.cloudnative-pg|CloudNativePG]] operator, which deploys PostgreSQL in Kubernetes ([the profession’s lesson on operators](/en/lesson/k8s-1.operators)). The operator creates the instance pods, their volumes and three Services to connect to: `-rw` points to the primary and is used for writes, `-ro` points only to the replicas, and `-r` to any instance. The tenant’s application connects by these names and does not know which node runs the primary at the moment:',
    ),
    figure('operator-out', OPERATOR),
    quiz('check-pods', 'cozy.q.m4-who-pods'),
    text(
      'conditions',
      'Пока заказ идёт по цепочке, за ним можно следить по [[cozy.app-conditions|условиям приложения]]. Условия `Ready` и `Released` приложение берёт у своего HelmRelease: установка идёт, установка удалась или установка завершилась ошибкой. Условие `WorkloadsReady` устроено иначе. Его вычисляет объект WorkloadMonitor, который считает работающие экземпляры, поды и тома приложения, и оно говорит, работает ли то, что установлено. Вот условия базы `orders` через двадцать секунд после заказа и в ту минуту, когда она стала готова; в эталонной записи между этими моментами прошло около двух с половиной минут:',
      'While the order moves along the chain, you can follow it by the [[cozy.app-conditions|application conditions]]. The application takes the `Ready` and `Released` conditions from its HelmRelease: the install is running, the install succeeded or the install failed. The `WorkloadsReady` condition works differently. A WorkloadMonitor object computes it by counting the application’s working instances, pods and volumes, and it says whether what was installed actually works. These are the conditions of the `orders` database twenty seconds after the order and when it became ready; in the reference recording about two and a half minutes passed between these moments:',
    ),
    figure('conditions-out', CONDITIONS),
    ...look(
      'order-model',
      'cozy.x.order-path',
      bi(
        'Схема ниже проводит заказ базы `orders` по всему пути. Он начинается у двери, то есть у способа подать заказ: в консоли, через kubectl или через Terraform. После схемы урок разберёт, чем эти три двери к API отличаются. Дальше заказ идёт к `cozystack-api`, к HelmRelease и контроллеру Helm, к оператору CloudNativePG и дальше на три узла кластера. Конверт показывает, что передаётся на каждом шаге: сначала сам заказ, потом HelmRelease, потом объект Cluster. Над схемой видно, как меняются условия Ready и WorkloadsReady, а шкалы памяти узлов показывают, где встали экземпляры базы. Одно свойство оператора пригодится в разделе «Сломать»: кроме экземпляров, у оператора CloudNativePG есть admission webhook, которому Kubernetes отправляет на проверку каждый новый объект Cluster. Kubernetes создаёт объект только после ответа этого webhook, поэтому, когда оператор остановлен и отвечать некому, Kubernetes в создании отказывает. Начните с проигрывания по умолчанию, потом посмотрите, на каком шаге заказ остановится, если что-то в цепочке не работает.',
        'The diagram below follows the order of the `orders` database along its whole path. It starts at a door, that is, the way the order is placed: in the console, with kubectl or with Terraform. After the diagram the lesson looks at how these three doors to the API differ. Then the order goes to `cozystack-api`, to the HelmRelease and the Helm controller, to the CloudNativePG operator and on to the three nodes of the cluster. The envelope shows what is passed on at each step: first the order itself, then the HelmRelease, then the Cluster object. Above the diagram you can see the Ready and WorkloadsReady conditions change, and the nodes’ memory bars show where the database instances landed. One property of the operator matters under “Break it”: besides the instances, the CloudNativePG operator runs an admission webhook, to which Kubernetes sends every new Cluster object for checking. Kubernetes creates the object only after this webhook responds, so when the operator is stopped and nothing responds, Kubernetes rejects it. Start with the default playback, then see at which step the order stops when something in the chain does not work.',
      ),
      bi(
        'Нажмите «Проиграть», и схема пройдёт заказ от двери до готовой базы. Щёлкните по любому блоку, чтобы открыть карточку с объяснением и командой kubectl. Потом смените дверь, число экземпляров и размер экземпляра и сравните пути. В разделе «Сломать» остановите оператор CloudNativePG или сделайте экземпляр больше квоты тенанта: схема остановится там, где остановилась бы настоящая платформа, и покажет вывод kubectl, по которому эту поломку узнают.',
        'Press “Play”: the diagram walks the order from the door to a ready database. Click any block to open a card with an explanation and a kubectl command. Then change the door, the number of instances and the instance size and compare the paths. Under “Break it”, stop the CloudNativePG operator or make an instance larger than the tenant’s quota: the diagram stops where the real platform would and shows the kubectl output by which this fault is recognized.',
      ),
      bi('Под схемой показан вывод условий приложения на текущем шаге. В двух следующих лабораторных вы закажете базу сами и будете читать те же строки.', 'Under the diagram is the output of the application’s conditions at the current step. In the next two labs you will order a database yourself and read the same lines.'),
    ),
    quiz('check-conditions', 'cozy.q.m4-unknown'),
    text(
      'doors',
      'Заказать базу можно тремя путями, и все они ведут в одно место. Эти [[cozy.three-doors|три двери]] — консоль Cozystack, kubectl и Terraform. Консоль показывает форму, собранную по схеме из ApplicationDefinition, и отправляет в API тот же объект Postgres, который вы написали бы в YAML. Утилита kubectl отправляет манифест из файла. Terraform пользуется обычным провайдером `kubernetes`: документация Cozystack описывает заказ ресурсом `kubernetes_manifest`, и для базы `orders` он выглядел бы так (кроме того, у проекта есть отдельный провайдер `cozystack/terraform-provider-cozystack`):',
      'A database can be ordered in three ways, and all of them lead to the same place. These [[cozy.three-doors|three doors]] are the Cozystack console, kubectl and Terraform. The console shows a form built from the schema of the ApplicationDefinition and sends the API the same Postgres object you would write in YAML. kubectl sends the manifest from a file. Terraform uses the ordinary `kubernetes` provider: the Cozystack documentation describes an order with the `kubernetes_manifest` resource, and for the `orders` database it would look like this (the project also has a separate provider, `cozystack/terraform-provider-cozystack`):',
    ),
    figure('terraform', TERRAFORM),
    text(
      'doors-field-manager',
      'Блок `field_manager { force_conflicts = true }` нужен потому, что `kubernetes_manifest` отправляет файл как server-side apply, а `cozystack-api` не хранит, какая программа меняла поля объекта приложения: первое создание проходит и без блока, но каждое следующее `terraform apply`, которое меняет поле, завершается ошибкой конфликта владельцев полей.',
      'The `field_manager { force_conflicts = true }` block is needed because `kubernetes_manifest` sends the file as a server-side apply, and `cozystack-api` does not keep which program changed the fields of an application object: the first create succeeds without the block, but every later `terraform apply` that changes a field fails with a field manager conflict.',
    ),
    text(
      'doors-same',
      'Дальше путь у всех трёх дверей общий. Сервер `cozystack-api` одинаково проверяет права и схему заказа, поэтому приложение, заказанное в консоли, видно в kubectl, а заказанное через kubectl видно в консоли. По самому объекту нельзя узнать, через какую дверь его подали: `cozystack-api` хранит заказ как HelmRelease и не запоминает, откуда он пришёл, а у объекта приложения, который он собирает при каждом чтении, нет даже поля `managedFields`, где Kubernetes обычно записывает, какая программа меняла объект. Лабораторные курса всё же знают, кто и как заказал базу, потому что платформа во вкладке записывает каждый запрос. Команда может заказывать базы так, как ей удобно: разработчики через Terraform в своём репозитории, а стажёры в консоли.',
      'From there, all three doors take the same path. The server `cozystack-api` checks the permissions and the schema of an order the same way, so an application ordered in the console shows in kubectl, and one ordered with kubectl shows in the console. The object itself does not tell which door it came through: `cozystack-api` keeps the order as a HelmRelease and does not remember where it came from, and the application object it builds on every read does not even have the `managedFields` field, where Kubernetes usually records which program changed an object. The course labs still know who ordered a database and how, because the platform in the tab records every request. A team may order databases the way it prefers: developers with Terraform in their repository, interns in the console.',
    ),
    quiz('check-doors', 'cozy.q.m4-doors'),
    ...more(
      text(
        'credentials',
        'Где взять пароль пользователя `web`? В Cozystack 1.8 чарт больше не создаёт секрет `<релиз>-credentials`: для каждого пользователя базы появляется объект Credential, а пароль выдают и отзывают отдельными запросами к Credentials API, и это право есть у уровня `admin`. Пользователи тенанта не читают объекты Secret вовсе, как вы видели в уроке о правах модуля 3, а секреты, которые им нужны, например kubeconfig тенанта и сертификат базы, отдаёт ресурс `tenantsecrets`:',
        'Where does the password of user `web` come from? In Cozystack 1.8 the chart no longer creates a `<release>-credentials` secret: each database user gets a Credential object, and the password is issued and revoked by separate requests to the Credentials API, a right of the `admin` level. Tenant users do not read Secret objects at all, as you saw in the lesson on permissions in module 3, and the secrets they need, such as the tenant’s kubeconfig and the database’s certificate, are served by the `tenantsecrets` resource:',
      ),
      figure('credentials-out', CREDENTIALS),
      text(
        'mint',
        'Пароль выдаёт запрос `mint` к объекту Credential. Ответ показывает пароль один раз, и после этого в столбце ORIGIN стоит `Minted`; в эталонной записи пароль заменён на `<redacted>`. Подробно выпуск, отзыв и подключение к базе по паролю и сертификату разбирает курс [«Cozystack для команд приложений»](/ru/course/cozystack-app-teams):',
        'A `mint` request to the Credential object issues the password. The reply shows the password once, and after that the ORIGIN column says `Minted`; in the reference recording the password is replaced with `<redacted>`. The course [Cozystack for Application Teams](/en/course/cozystack-app-teams) covers issuing, revoking and connecting to the database with the password and the certificate in detail:',
      ),
      figure('mint-out', MINT),
    ),
    summary(
      'Приложение Cozystack — объект API `apps.cozystack.io`, который сервер `cozystack-api` хранит как HelmRelease `<префикс>-<имя>`. Контроллер Helm из Flux ставит чарт, чарт создаёт заявку оператору, для Postgres это Cluster оператора CloudNativePG, а оператор создаёт экземпляры, тома и Service `-rw`, `-ro` и `-r`. Условия Ready и Released повторяют HelmRelease, а WorkloadsReady говорит, работают ли нагрузки. Консоль, kubectl и Terraform отправляют один и тот же объект, и по объекту нельзя узнать, через какую дверь его подали. В лабораторных вы закажете базу через консоль и через kubectl.',
      'A Cozystack application is an object of the `apps.cozystack.io` API that the server `cozystack-api` keeps as a `<prefix>-<name>` HelmRelease. Flux’s Helm controller installs the chart, the chart creates a request to an operator, a CloudNativePG Cluster for Postgres, and the operator creates the instances, volumes and the Services `-rw`, `-ro` and `-r`. The Ready and Released conditions repeat the HelmRelease, while WorkloadsReady says whether the workloads are running. The console, kubectl and Terraform send the same object, and the object does not tell which door it came through. In the labs you will order a database in the console and with kubectl.',
    ),
  ],
};
