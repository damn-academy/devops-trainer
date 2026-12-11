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
    bi('В `tenant-quota` тенанта academy занято 5750m процессора из 8, а задание `postgres-orders-preflight` не может создать под с `limits.cpu=1`. Почему?', 'In tenant academy’s `tenant-quota` 5750m of 8 CPU are used, yet the job `postgres-orders-preflight` cannot create a pod with `limits.cpu=1`. Why?'),
    options(
      [bi('Его не пропускает `tenant-quota-allocated`, где из шести процессоров осталось только 250m', 'It is stopped by `tenant-quota-allocated`, where only 250m of six CPUs are left'), bi('Событие называет квоту прямо: `exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`.', 'The event names the quota itself: `exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`.')],
      [bi('На узлах кластера не хватает процессора, и планировщик не может поставить под', 'The cluster nodes lack CPU, and the scheduler cannot place the pod'), bi('Тогда под был бы создан и висел бы в Pending. Здесь он не создан вовсе: его не пропустила квота.', 'Then the pod would exist and hang in Pending. Here it was not created at all: a quota did not let it through.')],
      [bi('Задание preflight требует, чтобы база была остановлена', 'The preflight job requires the database to be stopped'), bi('Задание проверяет базу перед обновлением на работающем кластере. Его под не прошёл квоту.', 'The job checks the database before an upgrade on a running cluster. Its pod did not pass the quota.')],
    ),
    ['cozy.app-diagnosis', 'cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.m4-fix',
    bi('Обновление базы `orders` упёрлось в квоту. Сначала квоту тенанта teama уменьшили с 2 до 1 CPU, но через десять минут обновление снова стояло. Почему первое исправление не помогло, а второе, увеличение квоты academy с 8 до 10 CPU, помогло?', 'The upgrade of the database `orders` hit the quota. First the quota of tenant teama was cut from 2 to 1 CPU, but ten minutes later the upgrade was stuck again. Why did the first fix not help, while the second, raising academy’s quota from 8 to 10 CPU, did?'),
    options(
      [bi('Выросшие экземпляры базы заняли освободившийся процессор', 'The grown database instances took the freed CPU'), bi('Пока HelmRelease повторяет обновление, хуки снова и снова требуют целый процессор, поэтому запас нужен с учётом выросших подов.', 'While the HelmRelease retries the upgrade, the hooks demand a whole CPU again and again, so the headroom must allow for the grown pods.')],
      [bi('Квоту дочернего тенанта нельзя уменьшить, пока в нём есть хотя бы одно приложение, и платформа отменила изменение', 'A child tenant’s quota cannot be reduced while it holds at least one application, and the platform reverted the change'), bi('Изменение применилось: в `tenant-quota-allocated` предел вырос с 6 до 7 CPU. Его съели выросшие поды.', 'The change was applied: the ceiling of `tenant-quota-allocated` grew from 6 to 7 CPU. The grown pods ate it.')],
      [bi('HelmRelease после первой ошибки больше не повторяет обновление сам', 'After the first error the HelmRelease no longer retries the upgrade on its own'), bi('Повторяет: после второго исправления он сам повторил попытку и стал готов, без чьих-либо команд.', 'It does: after the second fix it retried on its own and became ready, with no one’s command.')],
    ),
    ['cozy.app-diagnosis'],
  ),
  mcq(
    'cozy.q.m4-bucket',
    bi('Приложение `Bucket` с именем `artifacts` показывает `Ready=True`, а `WorkloadsReady=False` с причиной `BucketClaimNotReady`. В событиях BucketClaim написано `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. Где корень проблемы?', 'The `Bucket` application `artifacts` shows `Ready=True` and `WorkloadsReady=False` with reason `BucketClaimNotReady`. The BucketClaim events say `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. Where is the root of the problem?'),
    options(
      [bi('У корневого тенанта, от которого academy наследует службу `seaweedfs` по метке', 'In the root tenant, whose `seaweedfs` service academy inherits through the namespace label'), bi('Хранилище S3 для academy должен давать ближайший предок, а у `root` поле `spec.seaweedfs` равно false, поэтому класса `tenant-root` нет.', 'The S3 storage for academy must come from the nearest ancestor, and `root` has `spec.seaweedfs` set to false, so there is no class `tenant-root`.')],
      [bi('Чарт `bucket` установился с ошибкой, и приложение нужно заказать заново', 'The `bucket` chart failed to install, and the application must be ordered again'), bi('Чарт установился успешно: Ready и Released равны True с причиной InstallSucceeded.', 'The chart installed fine: Ready and Released are True with reason InstallSucceeded.')],
      [bi('У тенанта academy кончилась квота на хранилище', 'Tenant academy ran out of storage quota'), bi('О квоте событие ничего не говорит: оно говорит, что класса хранилища нет.', 'The event says nothing about quota: it says that the storage class does not exist.')],
    ),
    ['cozy.workload-monitor', 'cozy.inherited-service'],
  ),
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
    'Если приложение не готово, причину ищут сверху вниз: условия приложения, HelmRelease и его события, объекты чарта и их события, поды, квоты тенанта и общие службы. Условие WorkloadsReady вычисляет WorkloadMonitor, и оно говорит правду даже тогда, когда Ready равно True. Два разбора с настоящей платформы: обновление, упёршееся в квоту, и хранилище S3, которое так и не появилось.',
    'When an application is not ready, the cause is searched for from the top down: the application’s conditions, the HelmRelease and its events, the chart’s objects and their events, the pods, the tenant’s quotas and the shared services. The WorkloadsReady condition is computed by the WorkloadMonitor, and it tells the truth even when Ready is True. Two case studies from a real platform: an upgrade that hit the quota, and S3 storage that never appeared.',
  ),
  introduces: ['cozy.workload-monitor', 'cozy.app-diagnosis'],
  uses: ['cozy.tenant', 'cozy.inherited-service', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.root-tenant', 'cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg', 'cozy.console', 'k8s.events', 'k8s.helm-release', 'k8s.pod', 'k8s.resources'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.deployApp, S.postgres, S.resources, S.helmRelease, S.quota, S.events]),
  sections: [
    text(
      'hook',
      'Утром сотрудник академии пишет в чат платформенной команды: вчера он увеличил размер базы `orders` с `t1.micro` до `t1.small`, а консоль до сих пор показывает у неё «Progressing». База отвечает на запросы, но что-то явно не закончилось. Такие письма будут приходить постоянно, и отвечать на них проще всего, если идти по одному и тому же маршруту, а не перебирать команды наугад.',
      'In the morning an academy employee writes to the platform team’s chat: yesterday he raised the size of the database `orders` from `t1.micro` to `t1.small`, and the console still shows “Progressing” for it. The database answers queries, but something has clearly not finished. Such messages will keep coming, and the easiest way to answer them is to follow the same route every time instead of trying commands at random.',
      'hook',
    ),
    text(
      'route',
      'Этот маршрут, [[cozy.app-diagnosis|порядок диагностики приложения]], повторяет путь заказа из первого урока модуля, только в обратную сторону, сверху вниз. Каждый шаг отвечает на свой вопрос, и следующий шаг нужен, только если на предыдущем причины не нашлось:\n\n1. Условия приложения: `kubectl get postgreses <имя> -o jsonpath=…` показывает Ready, Released и WorkloadsReady с причинами и сообщениями.\n2. HelmRelease и его события: `kubectl get hr` и `kubectl get events --field-selector involvedObject.kind=HelmRelease` говорят, что делает контроллер Helm и чем кончились попытки.\n3. Объекты чарта и их события: Cluster оператора, задания (Job), заявки на хранилище; `kubectl get events` по имени объекта показывает, кто кому отказал.\n4. Поды: `kubectl get pods -o wide` показывает, какие экземпляры работают и где.\n5. Квоты тенанта и общие службы: `kubectl get resourcequota` и метки `namespace.cozystack.io/...` пространства имён.',
      'This route, the [[cozy.app-diagnosis|order of application diagnosis]], retraces the way of an order from the module’s first lesson, only backwards, from the top down. Each step answers its own question, and the next step is needed only if the previous one found no cause:\n\n1. The application’s conditions: `kubectl get postgreses <name> -o jsonpath=…` shows Ready, Released and WorkloadsReady with reasons and messages.\n2. The HelmRelease and its events: `kubectl get hr` and `kubectl get events --field-selector involvedObject.kind=HelmRelease` say what the Helm controller is doing and how its attempts ended.\n3. The chart’s objects and their events: the operator’s Cluster, jobs, storage claims; `kubectl get events` by the object’s name shows who refused whom.\n4. Pods: `kubectl get pods -o wide` shows which instances work and where.\n5. The tenant’s quotas and shared services: `kubectl get resourcequota` and the namespace’s `namespace.cozystack.io/...` labels.',
    ),
    text(
      'case1',
      'Пройдём этот маршрут на письме сотрудника академии. Вот что произошло на настоящей платформе, где записывали эталон: размер базы изменили командой `kubectl patch`, а через три минуты HelmRelease всё ещё выполнял обновление. Среди заданий тенанта одно, `postgres-orders-preflight`, висит без единого завершения. Это хук чарта, который проверяет базу перед обновлением:',
      'Let us walk this route on the academy employee’s message. This is what happened on the real platform where the reference was recorded: the database size was changed with `kubectl patch`, and three minutes later the HelmRelease was still running the upgrade. Among the tenant’s jobs one, `postgres-orders-preflight`, hangs without a single completion. It is a chart hook that checks the database before an upgrade:',
    ),
    figure('stall', STALL),
    text(
      'case1-cause',
      'События задания называют причину прямо: под не создан, потому что его не пропустила квота `tenant-quota-allocated`. Вспомните модуль 3: тенант academy выдал два процессора дочернему тенанту teama, и для своих приложений у него осталось шесть, из которых занято 5750 милли-процессоров. Хуку нужен целый процессор лимита, а свободно 250 милли-процессоров, хотя в `tenant-quota` запас выглядит достаточным:',
      'The job’s events name the cause outright: the pod was not created because the quota `tenant-quota-allocated` did not let it through. Recall module 3: tenant academy handed two CPUs to its child tenant teama and has six left for its own applications, of which 5750 millicores are used. The hook needs a whole CPU of limits, and 250 millicores are free, even though `tenant-quota` seems to have enough headroom:',
    ),
    figure('cause', CAUSE),
    quiz('check-preflight', 'cozy.q.m4-preflight'),
    text(
      'case1-fix',
      'Первое исправление напрашивается само: вернуть процессор от дочернего тенанта, уменьшив квоту teama до одного процессора. Через десять минут обновление всё ещё стояло. Пока HelmRelease повторял попытки, экземпляры базы успели перейти на новый размер с лимитом в один процессор каждый и заняли освободившееся место, а хук preflight при каждой попытке запускается заново и снова просит целый процессор:',
      'The first fix suggests itself: take a CPU back from the child tenant by cutting the quota of teama to one CPU. Ten minutes later the upgrade was still stuck. While the HelmRelease kept retrying, the database instances moved to the new size with a limit of one CPU each and took the freed room, and the preflight hook starts again on every attempt and again asks for a whole CPU:',
    ),
    figure('first-fix', FIRST_FIX),
    text(
      'case1-end',
      'Обратите внимание на условия: `Released=False` с причиной UpgradeFailed, а `WorkloadsReady=True`. База работает, а обновление не прошло, и это ровно то, что видел сотрудник в консоли. Помогло второе исправление: администратор корневого тенанта поднял квоту academy с восьми до десяти процессоров. HelmRelease сам повторил попытку через полминуты и стал готов, никаких команд для этого не понадобилось:',
      'Note the conditions: `Released=False` with reason UpgradeFailed, and `WorkloadsReady=True`. The database works while the upgrade failed, which is just what the employee saw in the console. The second fix helped: the root tenant’s administrator raised academy’s quota from eight to ten CPUs. The HelmRelease retried by itself half a minute later and became ready; no command was needed for that:',
    ),
    figure('second-fix', SECOND_FIX),
    quiz('check-fix', 'cozy.q.m4-fix'),
    text(
      'monitor',
      'Теперь о том, откуда берётся условие WorkloadsReady. Чарт каждого приложения создаёт рядом с ним [[cozy.workload-monitor|WorkloadMonitor]]: объект, который находит рабочие нагрузки приложения, поды и тома, и сравнивает число работающих с нужным минимумом. У базы `orders` два экземпляра, минимум равен одному, работают оба, поэтому монитор пишет `OPERATIONAL true`, а приложение получает `WorkloadsReady=True`:',
      'Now, where the WorkloadsReady condition comes from. Every application’s chart creates a [[cozy.workload-monitor|WorkloadMonitor]] next to it: an object that finds the application’s workloads, its pods and volumes, and compares the number of working ones with the required minimum. The database `orders` has two instances, the minimum is one, both work, so the monitor writes `OPERATIONAL true`, and the application gets `WorkloadsReady=True`:',
    ),
    figure('monitor-out', MONITOR),
    text(
      'case2',
      'Второй разбор показывает, почему на WorkloadsReady стоит смотреть всегда. В тенанте academy заказали объектное хранилище S3, приложение `Bucket` с именем `artifacts`. Консоль Cozystack отметила его готовым, и Ready в самом деле равно True: чарт установился. Но WorkloadsReady равно False, и причина `BucketClaimNotReady` ведёт к заявке на хранилище, в событиях которой сказано, что класса `tenant-root` не существует:',
      'The second case study shows why WorkloadsReady is always worth a look. Tenant academy ordered S3 object storage, a `Bucket` application named `artifacts`. The Cozystack console marked it ready, and Ready is indeed True: the chart installed. But WorkloadsReady is False, and the reason `BucketClaimNotReady` leads to the storage claim, whose events say that there is no class `tenant-root`:',
    ),
    figure('bucket', BUCKET),
    text(
      'case2-root',
      'Последний шаг маршрута — общие службы. Хранилище S3 тенант получает от службы `seaweedfs`, а своей у academy нет, поэтому метка пространства имён указывает на корневой тенант. У корневого тенанта эта служба выключена, и класса, который должен был выдать хранилище, на платформе нет. Исправляют это не в тенанте academy, а у предка: включают службу в корневом тенанте или в самой академии.',
      'The last step of the route is the shared services. A tenant gets S3 storage from the `seaweedfs` service, and academy has none of its own, so the namespace label points to the root tenant. The root tenant has this service turned off, and the class that should have provided the storage does not exist on the platform. The fix is not in tenant academy but with its ancestor: the service is turned on in the root tenant or in the academy itself.',
    ),
    figure('bucket-root', BUCKET_ROOT),
    quiz('check-bucket', 'cozy.q.m4-bucket'),
    ...more(
      text(
        'console-vs-kubectl',
        'Консоль показывает у приложения состояние HelmRelease, поэтому `Bucket` из второго разбора выглядит в ней готовым, а база из первого — застрявшей в «Progressing», хотя работает. Когда состояние в консоли и жалоба пользователя не сходятся, проверьте все три условия приложения в терминале: только они вместе говорят и об установке, и о работе.',
        'The console shows an application’s HelmRelease state, so the `Bucket` of the second case looks ready there, and the database of the first looks stuck in “Progressing”, although it works. When the console and a user’s complaint disagree, check all three of the application’s conditions in the terminal: only together do they speak both of the install and of the work.',
      ),
    ),
    summary(
      'Причину неготовности приложения ищут сверху вниз: условия приложения, HelmRelease и его события, объекты чарта и их события, поды, квоты тенанта и общие службы. Ready и Released говорят об установке чарта, а WorkloadsReady, которое вычисляет WorkloadMonitor, говорит о том, работают ли нагрузки, и может расходиться с Ready в обе стороны. Отказ квоты виден только в событиях, а квота родителя, выданная детям, ограничивает его собственные приложения через `tenant-quota-allocated`.',
      'The cause of an application not being ready is searched for from the top down: the application’s conditions, the HelmRelease and its events, the chart’s objects and their events, the pods, the tenant’s quotas and the shared services. Ready and Released speak of the chart install, while WorkloadsReady, computed by the WorkloadMonitor, speaks of whether the workloads work, and it can disagree with Ready either way. A quota refusal shows only in the events, and the quota a parent hands to its children limits its own applications through `tenant-quota-allocated`.',
    ),
  ],
};
