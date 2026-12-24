// Module 4, lesson «Как читать состояние приложения». The order of diagnosis
// from the application down (conditions, HelmRelease and its events, the
// chart's objects and their events, pods, quotas, shared services); the
// WorkloadMonitor behind WorkloadsReady; two case studies from the goldens:
// an upgrade stalled by tenant-quota-allocated (transcript 10) and a Bucket
// that is Ready while WorkloadsReady tells the truth (transcript 06).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, more, options, quiz, S, src, summary, text } from '../m3/shared';

export const STATUS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m4-preflight',
    bi('Почему задание `postgres-orders-preflight` не может создать под с `limits.cpu=1`, хотя в `tenant-quota` тенанта academy занято только 5750m процессора из 8?', 'Why can the `postgres-orders-preflight` job not create a pod with `limits.cpu=1`, although only 5750m of 8 CPU are used in the academy tenant’s `tenant-quota`?'),
    options(
      [bi('Под задания не пропускает `tenant-quota-allocated`, где из шести процессоров осталось только 250m', 'The job’s pod is stopped by `tenant-quota-allocated`, where only 250m of six CPUs are left'), bi('Событие называет квоту прямо: `exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`.', 'The event names the quota itself: `exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`.')],
      [bi('На узлах кластера не хватает процессора, и скедулер не может поставить под', 'The cluster nodes lack CPU, and the scheduler cannot place the pod'), bi('Тогда под был бы создан и остался бы в состоянии Pending. Здесь он не создан вовсе: его не пропустила квота.', 'Then the pod would exist and stay Pending. Here it was not created at all: a quota did not let it through.')],
      [bi('Задание preflight требует, чтобы база была остановлена', 'The preflight job requires the database to be stopped'), bi('Задание проверяет базу перед обновлением на работающем кластере, а под задания не прошёл квоту.', 'The job checks the database before an upgrade on a running cluster, and the job’s pod did not pass the quota.')],
    ),
    ['cozy.app-diagnosis', 'cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.m4-fix',
    bi('Обновление переводило оба экземпляра базы `orders` с размера `t1.micro`, у которого лимит 500m, на `t1.small` с лимитом в целый процессор, и остановилось на квоте `tenant-quota-allocated`. Квоту тенанта teama уменьшили с двух процессоров до одного, чтобы освободить место, но и через десять минут обновление не завершилось. Почему это исправление не помогло?', 'The upgrade was moving both instances of the `orders` database from the size `t1.micro`, with a limit of 500m, to `t1.small`, with a limit of a whole CPU, and it stopped at the quota `tenant-quota-allocated`. The quota of the teama tenant was cut from two CPUs to one to free some room, but ten minutes later the upgrade still had not finished. Why did this fix not help?'),
    options(
      [bi('Экземпляры базы перешли на новый размер и заняли освободившийся процессор', 'The database instances moved to the new size and took the freed CPU'), bi('Одна из попыток прошла проверку, и экземпляры выросли до лимита в целый процессор каждый. Проверочное задание при каждой следующей попытке снова требует лимит в целый процессор, поэтому запас нужен с учётом выросших подов.', 'One of the attempts passed the check, and the instances grew to a limit of a whole CPU each. The preflight job asks again for a limit of a whole CPU on every following attempt, so the headroom must allow for the resized pods.')],
      [bi('Квоту дочернего тенанта нельзя уменьшить, пока в нём есть хотя бы одно приложение, и платформа отменила изменение', 'A child tenant’s quota cannot be reduced while it holds at least one application, and the platform reverted the change'), bi('Изменение применилось: в `tenant-quota-allocated` предел вырос с шести процессоров до семи, но освободившееся место заняли выросшие поды.', 'The change was applied: the ceiling of `tenant-quota-allocated` grew from six CPUs to seven, but the grown pods took the freed room.')],
      [bi('HelmRelease после первой ошибки больше не повторяет обновление сам', 'After the first error the HelmRelease no longer retries the upgrade on its own'), bi('Повторяет: когда квоту academy потом увеличили до десяти процессоров, он сам повторил попытку и стал готов, без чьих-либо команд.', 'It does: when academy’s quota was later raised to ten CPUs, it retried on its own and became ready, with no one’s command.')],
    ),
    ['cozy.app-diagnosis'],
  ),
  mcq(
    'cozy.q.m4-bucket',
    bi('Приложение `Bucket` с именем `artifacts` показывает `Ready=True`, а `WorkloadsReady=False` с причиной `BucketClaimNotReady`. В событиях BucketClaim написано `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. Где искать причину?', 'The `Bucket` the `artifacts` application shows `Ready=True` and `WorkloadsReady=False` with reason `BucketClaimNotReady`. The BucketClaim events say `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. Where should you look for the cause?'),
    options(
      [bi('У корневого тенанта, от которого academy наследует сервис `seaweedfs` по метке', 'In the root tenant, whose `seaweedfs` service academy inherits through the namespace label'), bi('Хранилище S3 для academy должен давать ближайший предок, а у `root` поле `spec.seaweedfs` равно false, поэтому класса `tenant-root` нет.', 'The S3 storage for academy must come from the nearest ancestor, and `root` has `spec.seaweedfs` set to false, so there is no `tenant-root` class.')],
      [bi('Чарт `bucket` установился с ошибкой, и приложение нужно заказать заново', 'The `bucket` chart failed to install, and the application must be ordered again'), bi('Чарт установился успешно: Ready и Released равны True с причиной InstallSucceeded.', 'The chart installed fine: Ready and Released are True with reason InstallSucceeded.')],
      [bi('У тенанта academy кончилась квота на хранилище', 'The academy tenant ran out of storage quota'), bi('О квоте событие ничего не говорит: оно говорит, что класса хранилища нет.', 'The event says nothing about quota: it says that the storage class does not exist.')],
    ),
    ['cozy.workload-monitor', 'cozy.inherited-service'],
  ),
  {
    id: 'cozy.q.m4-route',
    kind: 'order',
    prompt: bi('База тенанта не готова. Расставьте шаги порядка диагностики так, как их проходят.', 'A tenant’s database is not ready. Arrange the steps of the order of diagnosis the way you walk them.'),
    steps: [
      { id: 'cond', text: bi('прочитать условия приложения: Ready, Released и WorkloadsReady с причинами', 'read the application’s conditions: Ready, Released and WorkloadsReady with their reasons') },
      { id: 'hr', text: bi('посмотреть HelmRelease и его события', 'look at the HelmRelease and its events') },
      { id: 'objs', text: bi('посмотреть объекты чарта, например Job и Cluster, и их события', 'look at the chart’s objects, such as the Job and the Cluster, and their events') },
      { id: 'pods', text: bi('посмотреть поды и узлы, на которых они работают', 'look at the pods and the nodes they run on') },
      { id: 'quota', text: bi('проверить квоты тенанта и общие сервисы предков', 'check the tenant’s quotas and the ancestors’ shared services') },
    ],
    explain: bi('Маршрут повторяет путь заказа в обратную сторону: от того, что видит пользователь, к тому, что лежит под приложением, и к тому, от чего оно зависит.', 'The route retraces the order path backwards: from what the user sees to what lies under the application, and on to what it depends on.'),
    concepts: ['cozy.app-diagnosis'],
  } as QuizItem,
  mcq(
    'cozy.q.m4-next',
    bi(`Обновление базы \`orders\` не продвигается уже три минуты. Вот что показали первые шаги маршрута:

\`\`\`
$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY     STATUS
postgres-orders   20m   Unknown   Running 'upgrade' action with timeout of 10m0s

$ kubectl get jobs -n tenant-academy
NAME                                     STATUS     COMPLETIONS   DURATION   AGE
postgres-orders-collation-repair         Complete   1/1           12s        18m
postgres-orders-collation-repair-start   Complete   1/1           10s        18m
postgres-orders-init-job                 Complete   1/1           12s        18m
postgres-orders-preflight                Running    0/1           58s        58s
\`\`\`

Какую команду выполнить следующей?`, `The upgrade of the \`orders\` database has not moved for three minutes. This is what the first steps of the route showed:

\`\`\`
$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY     STATUS
postgres-orders   20m   Unknown   Running 'upgrade' action with timeout of 10m0s

$ kubectl get jobs -n tenant-academy
NAME                                     STATUS     COMPLETIONS   DURATION   AGE
postgres-orders-collation-repair         Complete   1/1           12s        18m
postgres-orders-collation-repair-start   Complete   1/1           10s        18m
postgres-orders-init-job                 Complete   1/1           12s        18m
postgres-orders-preflight                Running    0/1           58s        58s
\`\`\`

Which command should you run next?`),
    options(
      ['kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight', bi('Задание `postgres-orders-preflight` так и не завершилось ни разу, а его события скажут, что ему мешает. Это третий шаг маршрута: объекты чарта и их события.', 'The `postgres-orders-preflight` job has not completed once, and its events will say what stops it. This is the third step of the route: the chart’s objects and their events.')],
      ['kubectl delete job -n tenant-academy postgres-orders-preflight', bi('Удаление задания уберёт улики, а причина останется: при следующей попытке обновления Helm создаст задание снова, и оно остановится там же.', 'Deleting the job removes the evidence while the cause stays: on the next upgrade attempt Helm creates the job again, and it stops in the same place.')],
      ['kubectl get pods -n tenant-academy -o wide', bi('Поды — четвёртый шаг. Сначала стоит прочитать события задания: если под не создан вовсе, в списке подов его не будет, и причину вы не увидите.', 'Pods are the fourth step. Read the job’s events first: if the pod was never created, it is not in the pod list, and you will not see the cause.')],
    ),
    ['cozy.app-diagnosis'],
  ),
  {
    id: 'cozy.q.m4-tenant-steps',
    kind: 'multi',
    prompt: bi('Сотрудник академии с уровнем доступа `admin` хочет сам пройти маршрут для своей базы. Что из этого ему покажет API?', 'An academy employee with the `admin` access level wants to walk the route for their own database. Which of these will the API show them?'),
    options: [
      { id: 'cond', text: bi('условия приложения `orders`', 'the conditions of the `orders` application'), correct: true, why: bi('Приложения своего тенанта читают все уровни доступа.', 'All access levels read the applications of their tenant.') },
      { id: 'events', text: bi('события пространства имён `tenant-academy`, в том числе события заданий', 'the events of the `tenant-academy` namespace, the jobs’ events included'), correct: true, why: bi('События, поды и квоты своего пространства имён тенанту доступны с уровня `view`.', 'A tenant can read the events, pods and quotas of its namespace from the `view` level up.') },
      { id: 'quota', text: bi('объекты `tenant-quota` и `tenant-quota-allocated`', 'the objects `tenant-quota` and `tenant-quota-allocated`'), correct: true, why: bi('Квоты своего пространства имён тенант читает.', 'A tenant reads the quotas of its namespace.') },
      { id: 'hr', text: bi('HelmRelease `postgres-orders`', 'the HelmRelease `postgres-orders`'), why: bi('HelmRelease и другие объекты, которые платформа создаёт для приложения, видит только платформенная команда.', 'Only the platform team sees the HelmRelease and the other objects the platform creates for an application.') },
      { id: 'job', text: bi('сам объект Job `postgres-orders-preflight`', 'the Job object `postgres-orders-preflight` itself'), why: bi('Объекты чарта, например Job и Cluster, тенанту API не показывает, хотя их события в своём пространстве имён он читает.', 'The API does not show a tenant the chart’s objects, such as the Job and the Cluster, although it reads their events in its namespace.') },
    ],
    concepts: ['cozy.app-diagnosis', 'cozy.access-level'],
  },
];

const STALL = `$ kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'
postgres.apps.cozystack.io/orders patched

# Three minutes later the upgrade has not moved: diagnose from the app down

$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY     STATUS
postgres-orders   20m   Unknown   Running 'upgrade' action with timeout of 10m0s

$ kubectl get jobs -n tenant-academy
NAME                                     STATUS     COMPLETIONS   DURATION   AGE
postgres-orders-collation-repair         Complete   1/1           12s        18m
postgres-orders-collation-repair-start   Complete   1/1           10s        18m
postgres-orders-init-job                 Complete   1/1           12s        18m
postgres-orders-preflight                Running    0/1           58s        58s`;

const CAUSE = `$ kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight --sort-by=.lastTimestamp | tail -3
51s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-swz99" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6
43s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-b6xqt" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6
27s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6

$ kubectl get resourcequota -n tenant-academy
NAME                     REQUEST                                                                                        LIMIT                                             AGE
tenant-quota             requests.cpu: 445m/800m, requests.memory: 3696Mi/17179869184, requests.storage: 7Gi/60Gi       limits.cpu: 5750m/8, limits.memory: 4180Mi/16Gi   21m
tenant-quota-allocated   requests.cpu: 445m/600m, requests.memory: 3875536896/12884901888, requests.storage: 7Gi/60Gi   limits.cpu: 5750m/6, limits.memory: 4180Mi/12Gi   21m`;

const FIRST_FIX = `$ kubectl patch tenants.apps.cozystack.io -n tenant-academy teama --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"1","memory":"4Gi"}}}'
tenant.apps.cozystack.io/teama patched

# Ten minutes later

$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=Unknown Progressing: Running 'upgrade' action with timeout of 10m0s
Released=False UpgradeFailed: Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']
WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational

$ kubectl get resourcequota -n tenant-academy
NAME                     REQUEST                                                                                        LIMIT                                             AGE
tenant-quota             requests.cpu: 545m/800m, requests.memory: 4412407808/17179869184, requests.storage: 7Gi/60Gi   limits.cpu: 6750m/8, limits.memory: 4692Mi/16Gi   31m
tenant-quota-allocated   requests.cpu: 545m/700m, requests.memory: 4208Mi/12884901888, requests.storage: 7Gi/60Gi       limits.cpu: 6750m/7, limits.memory: 4692Mi/12Gi   31m`;

const SECOND_FIX = `$ kubectl patch tenants.apps.cozystack.io -n tenant-root academy --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"10","memory":"16Gi","storage":"60Gi"}}}'
tenant.apps.cozystack.io/academy patched

$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY   STATUS
postgres-orders   31m   True    Helm upgrade succeeded for release tenant-academy/postgres-orders.v5 with chart postgres@0.0.0+746fab0ad290`;

const MONITOR = `$ kubectl get workloadmonitors -n tenant-academy 2>/dev/null
NAME              KIND       TYPE       VERSION              REPLICAS   MINREPLICAS   AVAILABLE   OBSERVED   OPERATIONAL
postgres-orders   postgres   postgres   0.0.0+746fab0ad290   2          1             2           2          true

$ kubectl get workloads -n tenant-academy 2>/dev/null
NAME                    KIND       TYPE       CPU   MEMORY      OPERATIONAL
pod-postgres-orders-1   postgres   postgres   50m   268435456   true
pod-postgres-orders-2   postgres   postgres   50m   268435456   true
pvc-postgres-orders-1   postgres   postgres                     true
pvc-postgres-orders-2   postgres   postgres                     true`;

const BUCKET = `$ kubectl get buckets.apps.cozystack.io -n tenant-academy artifacts -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=True InstallSucceeded: Helm install succeeded for release tenant-academy/bucket-artifacts.v1 with chart bucket@0.0.0+05f500024cc2
Released=True InstallSucceeded: Helm install succeeded for release tenant-academy/bucket-artifacts.v1 with chart bucket@0.0.0+05f500024cc2
WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-artifacts of bucket class tenant-root is not provisioned

$ kubectl describe bucketclaims.objectstorage.k8s.io -n tenant-academy 2>&1 | sed -n '/^Spec:/,$p'
Spec:
  Bucket Class Name:  tenant-root
  Protocols:
    s3
Events:
  Type     Reason              Age                   From                     Message
  ----     ------              ----                  ----                     -------
  Warning  FailedCreateBucket  19s (x21 over 6m41s)  cosi-controller-manager  bucketclasses.objectstorage.k8s.io "tenant-root" not found`;

const BUCKET_ROOT = `$ kubectl get namespace tenant-academy -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/seaweedfs}{"\\n"}'
tenant-root

$ kubectl get tenants.apps.cozystack.io -n tenant-root root -o jsonpath='{.spec.seaweedfs}{"\\n"}'
false`;

export const appStatus: Lesson = {
  id: 'cozystack-fundamentals.app-status',
  block: BLOCK,
  title: bi('Как читать состояние приложения', 'How to read an application’s state'),
  summary: bi(
    'Если приложение не готово, причину ищут сверху вниз: условия приложения, HelmRelease и его события, объекты чарта и их события, поды, квоты тенанта и общие сервисы. Условие WorkloadsReady вычисляет WorkloadMonitor, и оно говорит правду даже тогда, когда Ready равно True. Урок разбирает два случая с настоящей платформы: обновление, которое остановилось из-за квоты, и хранилище S3, которое так и не появилось.',
    'When an application is not ready, look for the cause from the top down: the application’s conditions, the HelmRelease and its events, the chart’s objects and their events, the pods, the tenant’s quotas and the shared services. The WorkloadsReady condition is computed by the WorkloadMonitor, and it tells the truth even when Ready is True. The lesson walks through two cases from a real platform: an upgrade stopped by the quota, and S3 storage that never appeared.',
  ),
  introduces: ['cozy.workload-monitor', 'cozy.app-diagnosis'],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.inherited-service', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.root-tenant', 'cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg', 'cozy.console', 'k8s.events', 'k8s.helm-release', 'k8s.pod', 'k8s.resources'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.deployApp, S.postgres, S.resources, S.helmRelease, S.quota, S.events]),
  sections: [
    text(
      'hook',
      'Утром сотрудник академии пишет в чат платформенной команды «Веллума»: вчера он увеличил размер базы `orders` с `t1.micro` до `t1.small`, а консоль до сих пор показывает у неё «Progressing». База отвечает на запросы, но что-то явно не закончилось. Такие сообщения будут приходить постоянно, и отвечать на них проще всего, если идти по одному и тому же маршруту, а не перебирать команды наугад.',
      'In the morning an academy employee writes to the chat of Vellum’s platform team: yesterday they changed the size of the `orders` database from `t1.micro` to `t1.small`, and the console still shows “Progressing” for it. The database responds to queries, but something has clearly not finished. Such messages will keep coming, and the easiest way to answer them is to follow the same route every time instead of trying commands at random.',
      'hook',
    ),
    text(
      'route',
      'Этот маршрут, [[cozy.app-diagnosis|порядок диагностики приложения]], повторяет путь заказа из первого урока модуля, только в обратную сторону, сверху вниз. Каждый шаг отвечает на свой вопрос, и следующий шаг нужен, только если на предыдущем причины не нашлось:\n\n1. Условия приложения: `kubectl get postgreses <имя> -o jsonpath=…` показывает Ready, Released и WorkloadsReady с причинами и сообщениями.\n2. HelmRelease и его события: `kubectl get hr` и `kubectl get events --field-selector involvedObject.kind=HelmRelease` говорят, что делает контроллер Helm и чем кончились попытки.\n3. Объекты чарта и их события: Cluster оператора, задания (Job), заявки на хранилище; `kubectl get events` по имени объекта показывает, кто кому отказал.\n4. Поды: `kubectl get pods -o wide` показывает, какие экземпляры работают и где.\n5. Квоты тенанта и общие сервисы: `kubectl get resourcequota` и метки `namespace.cozystack.io/…` пространства имён.\n\nЦеликом маршрут проходит платформенная команда. Сотрудник тенанта видит условия приложения, поды, квоты и события своего пространства имён, в том числе события заданий, но HelmRelease, объекты чарта вроде Job и Cluster и метки пространства имён API ему не показывает. Поэтому шаги 2 и 3 он проходит только по событиям, а если их не хватает, передаёт вопрос платформенной команде.',
      'This route, the [[cozy.app-diagnosis|order of application diagnosis]], retraces the order path from the module’s first lesson, only backwards, from the top down. Each step answers its own question, and the next step is needed only if the previous one found no cause:\n\n1. The application’s conditions: `kubectl get postgreses <name> -o jsonpath=…` shows Ready, Released and WorkloadsReady with reasons and messages.\n2. The HelmRelease and its events: `kubectl get hr` and `kubectl get events --field-selector involvedObject.kind=HelmRelease` say what the Helm controller is doing and how its attempts ended.\n3. The chart’s objects and their events: the operator’s Cluster, jobs, storage claims; `kubectl get events` by the object’s name shows which component rejected which object.\n4. Pods: `kubectl get pods -o wide` shows which instances are running and where.\n5. The tenant’s quotas and shared services: `kubectl get resourcequota` and the namespace’s `namespace.cozystack.io/…` labels.\n\nThe platform team walks the whole route. A tenant user sees the application’s conditions, the pods, the quotas and the events of their namespace, the jobs’ events included, but the API does not show them the HelmRelease, the chart’s objects such as the Job and the Cluster, or the namespace labels. So they walk steps 2 and 3 by the events only, and when the events are not enough, they pass the question to the platform team.',
    ),
    text(
      'case1',
      'Пройдём этот маршрут на примере сообщения сотрудника академии. Вот что произошло на настоящей платформе, где записывали эталон: размер базы изменили командой `kubectl patch`, а через три минуты HelmRelease всё ещё выполнял обновление. Среди заданий тенанта одно, `postgres-orders-preflight`, так и не завершилось ни разу. Это проверочное задание чарта: Helm запускает его перед каждым обновлением, чтобы проверить базу, и в сообщениях Helm оно называется pre-upgrade hook:',
      'Let’s walk this route through the academy employee’s message. This is what happened on the real platform where the reference was recorded: the database size was changed with `kubectl patch`, and three minutes later the HelmRelease was still running the upgrade. Among the tenant’s jobs one, `postgres-orders-preflight`, has not completed once. It is the chart’s preflight job: Helm runs it before every upgrade to check the database, and Helm’s messages call it a pre-upgrade hook:',
    ),
    figure('stall', STALL),
    quiz('check-next', 'cozy.q.m4-next'),
    text(
      'case1-cause',
      'События задания называют причину прямо: под не создан, потому что его не пропустила квота `tenant-quota-allocated`. Вспомните модуль 3: тенант academy выдал два процессора дочернему тенанту teama, и для своих приложений у него осталось шесть, из которых занято 5750m, то есть 5,75 процессора. Проверочному заданию нужен лимит в целый процессор, а свободна только четверть процессора, 250m, хотя в `tenant-quota` запас выглядит достаточным:',
      'The job’s events name the cause outright: the pod was not created because the quota `tenant-quota-allocated` did not let it through. Recall module 3: the academy tenant handed two CPUs to its child tenant teama and has six left for its own applications, of which 5750m, 5.75 CPUs, are used. The preflight job needs a limit of a whole CPU, while only a quarter of a CPU, 250m, is free, even though `tenant-quota` seems to have enough headroom:',
    ),
    figure('cause', CAUSE),
    quiz('check-preflight', 'cozy.q.m4-preflight'),
    text(
      'case1-fix',
      'Первое исправление напрашивается само: вернуть процессор от дочернего тенанта, уменьшив квоту teama до одного процессора. Но и через десять минут обновление так и не завершилось. Освободившегося процессора хватило, чтобы одна из попыток прошла проверку: Helm применил обновление, и экземпляры базы перешли на новый размер с лимитом в один процессор каждый. Выросшие поды заняли освободившееся место, поэтому задание `postgres-orders-collation-repair-start`, которое Helm запускает после обновления, уже не прошло квоту, а задание preflight при каждой следующей попытке запускается заново и снова просит лимит в целый процессор:',
      'The first fix suggests itself: take a CPU back from the child tenant by cutting the quota of teama to one CPU. But ten minutes later the upgrade still had not finished. The freed CPU was enough for one attempt to pass the check: Helm applied the upgrade, and the database instances moved to the new size with a limit of one CPU each. The resized pods took the freed room, so the `postgres-orders-collation-repair-start` job, which Helm runs after an upgrade, no longer fit into the quota, and the preflight job starts again on every following attempt and again asks for a limit of a whole CPU:',
    ),
    figure('first-fix', FIRST_FIX),
    text(
      'case1-end',
      'Обратите внимание на условия: `Released=False` с причиной UpgradeFailed, а `WorkloadsReady=True`. База работает, а обновление не прошло, и это и видел сотрудник в консоли. Помогло второе исправление: администратор корневого тенанта увеличил квоту academy с восьми до десяти процессоров. HelmRelease сам повторил попытку через полминуты и стал готов, никаких команд для этого не понадобилось:',
      'Note the conditions: `Released=False` with reason UpgradeFailed, and `WorkloadsReady=True`. The database is running while the upgrade failed, and that is what the employee saw in the console. The second fix helped: the root tenant’s administrator increased academy’s quota from eight to ten CPUs. The HelmRelease retried by itself half a minute later and became ready; no command was needed for that:',
    ),
    figure('second-fix', SECOND_FIX),
    quiz('check-fix', 'cozy.q.m4-fix'),
    text(
      'monitor',
      'Теперь о том, откуда берётся условие WorkloadsReady. Чарт приложения обычно создаёт рядом с ним [[cozy.workload-monitor|WorkloadMonitor]]: объект, который находит рабочие нагрузки приложения, поды и тома, и сравнивает число работающих с нужным минимумом. У базы `orders` два экземпляра, минимум равен одному, работают оба, поэтому монитор пишет `OPERATIONAL true`, а приложение получает `WorkloadsReady=True`:',
      'Now, where the WorkloadsReady condition comes from. An application’s chart usually creates a [[cozy.workload-monitor|WorkloadMonitor]] next to it: an object that finds the application’s workloads, its pods and volumes, and compares the number of working ones with the required minimum. The `orders` database has two instances, the minimum is one, both work, so the monitor writes `OPERATIONAL true`, and the application gets `WorkloadsReady=True`:',
    ),
    figure('monitor-out', MONITOR),
    text(
      'case2',
      'Второй разбор показывает, почему на WorkloadsReady стоит смотреть всегда. В тенанте academy заказали объектное хранилище S3, приложение `Bucket` с именем `artifacts`. Консоль Cozystack отметила его готовым, и Ready в самом деле равно True: чарт установился. Но WorkloadsReady равно False, и причина `BucketClaimNotReady` ведёт к заявке на хранилище, в событиях которой сказано, что класса `tenant-root` не существует:',
      'The second case study shows why WorkloadsReady is always worth a look. The academy tenant ordered S3 object storage, a `Bucket` application named `artifacts`. The Cozystack console marked it ready, and Ready is indeed True: the chart installed. But WorkloadsReady is False, and the reason `BucketClaimNotReady` leads to the storage claim, whose events say that there is no `tenant-root` class:',
    ),
    figure('bucket', BUCKET),
    text(
      'case2-root',
      'Последний шаг маршрута — общие сервисы. Хранилище S3 тенант получает от сервиса `seaweedfs`, а своего у academy нет, поэтому метка пространства имён указывает на корневой тенант. У корневого тенанта этот сервис выключен, и класса, который должен был выдать хранилище, на платформе нет. Исправляют это не в тенанте academy, а у предка: включают сервис в корневом тенанте или в самой академии.',
      'The last step of the route is the shared services. A tenant gets S3 storage from the `seaweedfs` service, and academy has none of its own, so the namespace label points to the root tenant. The root tenant has this service turned off, and the class that should have provided the storage does not exist on the platform. You fix it not in the academy tenant but in its ancestor: turn the service on in the root tenant or in the academy itself.',
    ),
    figure('bucket-root', BUCKET_ROOT),
    quiz('check-bucket', 'cozy.q.m4-bucket', 'cozy.q.m4-route', 'cozy.q.m4-tenant-steps'),
    ...more(
      text(
        'console-vs-kubectl',
        'Консоль показывает у приложения состояние HelmRelease, поэтому `Bucket` из второго разбора выглядит в ней готовым, а база из первого — так и оставшейся в состоянии «Progressing», хотя она работает. Когда состояние в консоли и жалоба пользователя не сходятся, проверьте все три условия приложения в терминале: Ready и Released говорят об установке чарта, а WorkloadsReady — о том, работает ли приложение.',
        'The console shows an application’s HelmRelease state, so the `Bucket` of the second case looks ready there, and the database of the first looks as if it never left “Progressing”, although it works. When the console and a user’s complaint disagree, check all three of the application’s conditions in the terminal: Ready and Released describe the chart installation, and only WorkloadsReady says whether the application actually runs.',
      ),
    ),
    summary(
      'Причину неготовности приложения ищут сверху вниз: условия приложения, HelmRelease и его события, объекты чарта и их события, поды, квоты тенанта и общие сервисы. Целиком этот маршрут проходит платформенная команда, а сотрудник тенанта видит условия, поды, квоты и события своего пространства имён. Ready и Released говорят об установке чарта, а WorkloadsReady, которое вычисляет WorkloadMonitor, говорит о том, работают ли нагрузки, и может расходиться с Ready в обе стороны. Отказ квоты виден только в событиях, а часть квоты, выданная дочерним тенантам, вычитается из того, что остаётся приложениям самого родителя, и этот остаток показывает `tenant-quota-allocated`.',
      'When an application is not ready, look for the cause from the top down: the application’s conditions, the HelmRelease and its events, the chart’s objects and their events, the pods, the tenant’s quotas and the shared services. The platform team walks the whole route, while a tenant user sees the conditions, pods, quotas and events of their namespace. Ready and Released describe the chart install, while WorkloadsReady, computed by the WorkloadMonitor, says whether the workloads are running, and it can disagree with Ready either way. A quota rejection shows only in the events, and the part of a quota handed to child tenants is taken out of what is left for the parent’s own applications, which `tenant-quota-allocated` shows.',
    ),
  ],
};
