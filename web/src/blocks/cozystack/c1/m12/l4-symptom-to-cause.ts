// Module 12, lesson 4 «От симптома к причине». The order of diagnosis of C0
// walked with the rights of a tenant (the application's conditions, events of
// the namespace including the HelmRelease's, pods, quotas, Credentials, the
// monitoring and the console logs; the HelmRelease itself and Jobs are not in
// the tenant roles), and six typical causes with the trace each leaves:
// quota (golden 08: FailedCreate `exceeded quota`, Ready=Unknown, then
// InstallFailed after the 10-minute timeout; golden 10: tenant-quota-allocated),
// a full volume (PostgreSQL `No space left on device`, the database size on
// db/cloudnativepg; KubePersistentVolumeFillingUp fires in tenant-root's
// monitoring, warning at <15% with a 4-day forecast, critical at <3% for 1m,
// packages/system/monitoring-agents/alerts/kubernetes-storage.yaml), a revoked password
// (PostgreSQL `password authentication failed for user`, Credential ORIGIN
// Revoked, golden 04), a dependency (golden 06: Ready=True,
// WorkloadsReady=False BucketClaimNotReady, event `bucketclasses ... not
// found`), a chart check (packages/apps/postgres/templates/init-script.yaml:
// `users.postgres` is forbidden by policy; condition Released=False
// InstallFailed as in golden 08) and a pod without a node (FailedScheduling;
// the v1.8.0 upgrade note 9: Pending with `didn't match pod topology spread
// constraints` while the HelmRelease and application still report Ready).
// Tenant rights: packages/system/cozystack-basics/templates/clusterroles.yaml
// (view: apps, pods, events, resourcequotas; no helm.toolkit.fluxcd.io).

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, more, options, quiz, src, summary, text } from '../m10/shared';

export const CAUSES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m12-hr-tenant',
    bi(
      'Postgres `audit` уже десять минут не становится Ready. Администратор тенанта academy набирает `kubectl get hr -n tenant-academy postgres-audit` и получает отказ Forbidden. Как ему узнать, чем кончилась установка чарта?',
      'Postgres `audit` has not become Ready for ten minutes. An administrator of the academy tenant types `kubectl get hr -n tenant-academy postgres-audit` and gets a Forbidden error. How can the administrator find out how the chart install ended?',
    ),
    options(
      [bi('прочитать условия Ready и Released приложения и события пространства имён с `involvedObject.kind=HelmRelease`', 'read the application’s conditions Ready and Released and the namespace’s events with `involvedObject.kind=HelmRelease`'), bi('Роли тенанта не дают читать сам HelmRelease, но условия Ready и Released приложения повторяют его состояние вместе с сообщением, а события HelmRelease лежат в пространстве имён тенанта, и их читает даже уровень `view`.', 'The tenant roles do not show the HelmRelease itself, but the application’s conditions Ready and Released repeat its state with the message, and the HelmRelease’s events live in the tenant’s namespace, where even the `view` level reads them.')],
      [bi('попросить администратора платформы, потому что без HelmRelease причину не узнать', 'ask the platform administrator: without the HelmRelease the cause cannot be found'), bi('Команде хватает своих прав: сообщение установки есть и в условиях приложения, и в событиях.', 'The team’s own permissions are enough: the install message is both in the application’s conditions and in the events.')],
      [bi('открыть журнал Helm-контроллера на странице «Logs» консоли', 'open the Helm controller’s log on the console’s Logs page'), bi('Helm-контроллер работает в системном пространстве имён платформы, а страница «Logs» показывает только строки подов тенанта.', 'The Helm controller runs in a system namespace of the platform, and the Logs page shows only the lines of the tenant’s pods.')],
    ),
    ['cozy.app-diagnosis', 'cozy.app-conditions'],
  ),
  {
    id: 'cozy.q.c1-m12-trace',
    kind: 'match',
    prompt: bi('Сопоставьте след, который вы нашли, с причиной сбоя.', 'Match each trace you found with the cause of the failure.'),
    pairs: [
      { id: 'quota', left: bi('событие FailedCreate с текстом `exceeded quota: tenant-quota`, подов приложения нет', 'a FailedCreate event with the text `exceeded quota: tenant-quota`, and the application has no pods'), right: bi('приложению не хватает квоты тенанта', 'the tenant’s quota is short for the application') },
      { id: 'disk', left: bi('строка журнала PostgreSQL с `No space left on device`', 'a PostgreSQL log line with `No space left on device`'), right: bi('на томе базы кончилось место', 'the database’s volume is full') },
      { id: 'cred', left: bi('у Credential пользователя в столбце ORIGIN стоит Revoked', 'the user’s Credential says Revoked in the ORIGIN column'), right: bi('сервис подключается с отозванным паролем', 'the service connects with a revoked password') },
      { id: 'dep', left: bi('`WorkloadsReady=False` с причиной BucketClaimNotReady при `Ready=True`', '`WorkloadsReady=False` with the reason BucketClaimNotReady while `Ready=True`'), right: bi('не готова служба, от которой зависит приложение', 'a service the application depends on is not ready') },
      { id: 'sched', left: bi('под в состоянии Pending и событие FailedScheduling', 'a pod in the Pending state and a FailedScheduling event'), right: bi('поду не нашлось узла', 'the pod found no node') },
    ],
    explain: bi('У каждой причины свой след и своё место, где его искать: события, журнал, объект Credential или условие приложения. Поэтому поиск идёт по порядку, а не наугад.', 'Each cause leaves its own trace in its own place: the events, the log, the Credential object or an application condition. That is why the search goes in order rather than at random.'),
    concepts: ['cozy.not-ready-causes'],
  },
  mcq(
    'cozy.q.c1-m12-ready-true',
    bi(
      'Консоль показывает Bucket `exports` зелёным, а сервис выгрузок не может записать в него ни одного файла. У приложения стоят условие `Ready=True InstallSucceeded` и условие `WorkloadsReady=False BucketClaimNotReady`. Какому условию верить и почему?',
      'The console shows Bucket `exports` green, while the export service cannot write a single file into it. The application’s conditions are `Ready=True InstallSucceeded` and `WorkloadsReady=False BucketClaimNotReady`. Which condition should you trust, and why?',
    ),
    options(
      [bi('`WorkloadsReady`, потому что оно говорит, создан ли сам бакет, а `Ready` говорит только о том, что чарт установлен', '`WorkloadsReady`: it says whether the bucket itself was created, while `Ready` says only that the chart is installed'), bi('`Ready` повторяет HelmRelease, а чарт установился без ошибок. Бакет создаёт COSI по заявке BucketClaim, и пока заявка не выполнена, `WorkloadsReady` остаётся False.', '`Ready` repeats the HelmRelease, and the chart installed without errors. COSI creates the bucket from the BucketClaim, and until the claim is fulfilled, `WorkloadsReady` stays False.')],
      [bi('`Ready`, ведь установка чарта прошла успешно, значит, бакет создан и работает, а виноваты ключи доступа, которые выдали сервису', '`Ready`: since the chart install succeeded, the bucket was created and works, and the access keys given to the service are to blame'), bi('Успешная установка чарта означает только, что созданы его объекты. Сам бакет в хранилище так и не появился.', 'A successful chart install means only that its objects were created. The bucket itself never appeared in the storage.')],
      [bi('ни одному, потому что консоль показывает бакет зелёным и условия, видимо, устарели', 'neither: the console shows the bucket green, so the conditions are stale'), bi('Консоль выбирает цвет бакета по условию `Ready`, поэтому зелёный цвет и есть то же самое условие.', 'The console colors the bucket by the `Ready` condition, so the green color is that same condition.')],
    ),
    ['cozy.not-ready-causes', 'cozy.app-conditions'],
  ),
];

const TENANT_PATH = `# what the rights of a tenant let the team read, top down
kubectl get postgreses.apps.cozystack.io -n tenant-academy audit \\
  -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
kubectl get events -n tenant-academy --field-selector involvedObject.kind=HelmRelease
kubectl get events -n tenant-academy --sort-by=.lastTimestamp | tail
kubectl get pods -n tenant-academy
kubectl get resourcequota -n tenant-academy
kubectl get credentials.core.cozystack.io -n tenant-academy
# then: the tenant's dashboards and alerts, the Metrics and Logs tabs in the console`;

/** The Russian comments of the same commands (personas C1 round 2: the comments stayed in English on the Russian page). */
const TENANT_PATH_RU = TENANT_PATH.replace('# what the rights of a tenant let the team read, top down', '# что права тенанта позволяют команде прочитать, сверху вниз').replace("# then: the tenant's dashboards and alerts, the Metrics and Logs tabs in the console", '# дальше: панели и оповещения тенанта, вкладки «Metrics» и Logs в консоли');

const TRACES = `# 1. quota
Warning  FailedCreate  job/postgres-big-1-initdb  Error creating: pods "postgres-big-1-initdb-jdrsv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4,limits.memory=8Gi,…

# 4. a dependency
WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-artifacts of bucket class tenant-root is not provisioned
Warning  FailedCreateBucket  19s (x21 over 6m41s)  cosi-controller-manager  bucketclasses.objectstorage.k8s.io "tenant-root" not found

# 5. a chart check
Released=False InstallFailed: Helm install failed for release tenant-academy/postgres-audit … \`users.postgres\` is forbidden by policy. Use a different username.`;
const TRACES_RU = TRACES.replace('# 1. quota', '# 1. квота').replace('# 4. a dependency', '# 4. зависимость').replace('# 5. a chart check', '# 5. проверка чарта');

export const symptomToCause = lesson({
  slug: 'symptom-to-cause',
  title: bi('От симптома к причине', 'From symptom to cause'),
  summary: bi(
    'Поиск причины идёт сверху вниз по тому, что команда может прочитать с правами тенанта: условия приложения, события пространства имён вместе с событиями HelmRelease, поды, квота, Credential, метрики и журналы. Каждая из шести типовых причин неготовности оставляет свой след, и по следу причину узнают сразу.',
    'The search for a cause goes top down through what the team can read with a tenant’s permissions: the application’s conditions, the namespace’s events including the HelmRelease’s, the pods, the quota, the Credentials, the metrics and the logs. Each of the six typical causes of a not-ready application leaves its own trace, and the trace identifies the cause at once.',
  ),
  introduces: ['cozy.not-ready-causes'],
  uses: ['cozy.app-diagnosis', 'cozy.app-conditions', 'cozy.application', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.cosi', 'cozy.tenantsecrets', 'cozy.alert-rule', 'cozy.console-logs', 'cozy.access-level', 'k8s.events', 'k8s.helm-release', 'k8s.pod', 'k8s.pvc'],
  minutes: 25,
  sources: src([S.events, S.monitoring, S.logs, S.credentials, S.alerts, S.postgresChart, S.changelog, S.pgErrors, S.runbooks]),
  sections: [
    text(
      'hook',
      'В понедельник утром команде «Заказы» пришли три жалобы сразу: новый Redis для сессий со вчерашнего дня не готов, отчёты перестали сохраняться, а сервис заказов не может подключиться к базе. Угадывать причину по очереди можно долго, и каждая догадка стоит времени, пока покупатели ждут. В этом уроке вы соберёте порядок поиска, который работает с правами тенанта, и выучите шесть причин, по которым приложение чаще всего не работает, вместе со следом, который оставляет каждая. В следующей лабораторной вас будут ждать три таких сломанных приложения.',
      'On Monday morning the Orders team got three complaints at once: the new Redis for sessions has not been ready since yesterday, reports stopped being saved, and the order service cannot connect to its database. Guessing the cause one by one can take long, and every guess costs time while customers wait. In this lesson you will put together a troubleshooting sequence that works with a tenant’s permissions and learn the six causes for which an application most often does not work, together with the trace each of them leaves. In the next lab three such broken applications will be waiting for you.',
      'hook',
    ),
    text(
      'path',
      '[[cozy.app-diagnosis|Порядок диагностики приложения]] вы знаете по курсу «Основы Cozystack»: условия приложения, HelmRelease и его события, объекты чарта и их события, поды, а затем квоты тенанта и общие службы, от которых приложение зависит. Тогда вы шли по нему с правами администратора платформы, а у команды прав меньше. Роли тенанта не дают читать ни сам HelmRelease, ни объекты Job, которые создаёт чарт, но это не мешает. Условия Ready и Released приложения повторяют состояние HelmRelease вместе с его сообщением, а события HelmRelease, Job и всех остальных объектов лежат в пространстве имён тенанта, где их может читать даже уровень `view`. Поэтому путь команды выглядит так:',
      'You know the [[cozy.app-diagnosis|diagnosis steps for an application]] from Cozystack Fundamentals: the application’s conditions, the HelmRelease and its events, the chart’s objects and their events, the pods, and then the tenant’s quotas and the shared services the application depends on. Back then you walked it with the platform administrator’s permissions, and the team has fewer permissions. The tenant roles show neither the HelmRelease itself nor the Job objects the chart creates, but that does not get in the way. The application’s conditions Ready and Released repeat the state of the HelmRelease together with its message, and the events of the HelmRelease, the Jobs and every other object live in the tenant’s namespace, where even the `view` level can read them. So the team’s path looks like this:',
    ),
    figure('tenant-path', TENANT_PATH_RU, TENANT_PATH),
    text(
      'path-read',
      'Каждый шаг отвечает на свой вопрос. Условия приложения говорят, установлен ли чарт (`Ready`, `Released`) и работают ли поды (`WorkloadsReady`). События объясняют, почему что-то не создано или не запущено. Список подов показывает, какие из них работают, какие ждут узла, а каких нет вовсе. Квота показывает, сколько ресурсов уже занято, Credential показывает, выдан ли пароль или отозван, а мониторинг и журналы показывают, что происходит внутри работающей программы. Остановиться можно на том шаге, где нашёлся след.',
      'Each step answers its own question. The application’s conditions say whether the chart is installed (`Ready`, `Released`) and whether the pods are running (`WorkloadsReady`). The events explain why something was not created or not started. The pod list shows which pods are running, which wait for a node and which do not exist at all. The quota shows how much is already used, a Credential shows whether a password is issued or revoked, and the monitoring and logs show what happens inside a running program. You can stop at the step where the trace turned up.',
    ),
    quiz('check-hr', 'cozy.q.c1-m12-hr-tenant'),
    text(
      'causes-1',
      'Чаще всего приложение не работает по одной из шести [[cozy.not-ready-causes|типовых причин]]. Первая причина в том, что не хватает квоты. Приложение создано, но его подов нет, `Ready` долго остаётся Unknown с сообщением о том, что идёт установка, а через десять минут становится False с причиной InstallFailed. След лежит в событиях: контроллер Job, StatefulSet или ReplicaSet пишет FailedCreate с текстом `exceeded quota` и называет, сколько запрошено, сколько занято и сколько разрешено. Если в тексте стоит `tenant-quota-allocated`, место заняли дочерние тенанты. Если заказ ещё не запустился, меньший пресет не поможет: задание initdb базы Postgres уже создано с прежними запросами и не пересоздаётся, поэтому такой заказ удаляют и заказывают заново с меньшим пресетом или просят родительский тенант увеличить квоту.\n\nВторая причина в том, что на томе кончилось место. Приложение работало и вдруг перестало принимать запись. PostgreSQL пишет в журнал строку с `No space left on device`, а на панели `db/cloudnativepg` занятое место на томе подошло к его размеру. Правило `KubePersistentVolumeFillingUp` о заполнении тома в мониторинге тенанта не срабатывает: ряды о томах платформа собирает в мониторинг корневого тенанта, и предупреждение о том, что том заполнится за четыре дня, получает платформенная команда. Поэтому о таких правилах команда договаривается с ней заранее. Сначала выясняют, что заняло том. Чаще всего это не данные, а журнал WAL, который копится, когда архивация в бакет сломана: тогда в Alerta тенанта уже сработали правила CloudNativePG `LastFailedArchiveTime` или `CNPGWALArchiveBacklog`, и больший том заполнится так же, пока архивацию не починят. Если же растут сами данные, увеличивают `size` в приложении: CloudNativePG расширяет том на месте, как вы видели в модуле 2.\n\nТретья причина в том, что сервис подключается с неверным или отозванным паролем. Само приложение при этом Ready, и ломается сервис команды. В журнале PostgreSQL появляется строка уровня FATAL `password authentication failed for user "web"`, а у Credential этого пользователя в столбце ORIGIN стоит Revoked. Исправляют это так, как учил модуль 3: получают новый пароль вызовом `mint`, передают его сервису и перезапускают сервис.',
      'An application most often does not work for one of six [[cozy.not-ready-causes|typical causes]]. The first cause is a quota that is too small. The application is created, but it has no pods, `Ready` stays Unknown for a long time with a message that the install is running, and ten minutes later it turns False with the reason InstallFailed. The trace is in the events: the Job, StatefulSet or ReplicaSet controller writes FailedCreate with the text `exceeded quota` and names how much was requested, how much is used and how much is allowed. If the text says `tenant-quota-allocated`, child tenants have taken the room. If the order has not started yet, a smaller preset does not help: the initdb Job of a Postgres database was already created with the old requests and is not recreated, so such an order is deleted and placed again with a smaller preset, or the team asks the parent tenant to raise the quota.\n\nThe second cause is a full volume. The application worked and suddenly stopped accepting writes. PostgreSQL writes a log line with `No space left on device`, and on the `db/cloudnativepg` dashboard the used space on the volume has reached its size. The `KubePersistentVolumeFillingUp` rule about a filling volume does not fire in the tenant’s monitoring: the platform collects the volume series into the root tenant’s monitoring, and the warning that the volume will fill up within four days goes to the platform team. That is why the team agrees on such rules with it in advance. First find out what filled the volume. Most often it is not the data but the WAL, which piles up when archiving to the bucket is broken: then the CloudNativePG rules `LastFailedArchiveTime` or `CNPGWALArchiveBacklog` have already fired in the tenant’s Alerta, and a larger volume fills up the same way until archiving is fixed. If the data itself grows, the fix is a larger `size` in the application: CloudNativePG expands the volume in place, as you saw in module 2.\n\nThe third cause is a service that connects with a wrong or revoked password. The application itself is Ready here, and the team’s service is what breaks. The PostgreSQL log gets a line of level FATAL `password authentication failed for user "web"`, and in the list of Credential objects the ORIGIN column of that user’s Credential shows the value Revoked. The fix is the one from module 3: get a new password with `mint`, hand it to the service and restart the service.',
    ),
    text(
      'causes-2',
      'Четвёртая причина в том, что не готова служба, от которой приложение зависит. Чарт установился, `Ready` стоит True, и консоль показывает приложение зелёным, но `WorkloadsReady` остаётся False. Так ведёт себя бакет в тенанте без хранилища SeaweedFS: заявка BucketClaim не выполняется, а в её событиях COSI пишет, что класса бакетов нет. Команда не исправляет это сама, а передаёт текст события платформенной команде, потому что хранилище включает родительский тенант.\n\nПятая причина в том, что значения не прошли проверку чарта. Подов у приложения нет, среди событий есть только InstallFailed у HelmRelease, а `Released` стоит False с той же причиной, и в конце сообщения стоит текст самой проверки. Например, чарт Postgres отказывается создавать пользователя с именем `postgres`. Исправляют это правкой значений, после чего Helm-контроллер повторяет установку сам.\n\nШестая причина в том, что поду не нашлось узла. Под остаётся в состоянии Pending, а в его событиях скедулер пишет FailedScheduling с текстом `0/3 nodes are available:` и перечнем того, что не подошло на каждом узле, например `didn\'t match pod topology spread constraints`. Будьте внимательны: в версии 1.8 приложение и его HelmRelease в этом случае могут показывать Ready, хотя один из экземпляров не работает. Текст события команда тоже передаёт платформенной команде, потому что узлами и правилами размещения управляет она.',
      'The fourth cause is a service the application depends on that is not ready. The chart installed, `Ready` is True and the console colors the application green, but `WorkloadsReady` stays False. A bucket behaves like this in a tenant with no SeaweedFS storage: its BucketClaim is never fulfilled, and COSI writes in the claim’s events that the bucket class does not exist. The team does not fix this itself but passes the event text to the platform team, because the parent tenant is the one that turns the storage on.\n\nThe fifth cause is values that failed the chart’s checks. The application has no pods, the only event is InstallFailed on the HelmRelease, and `Released` is False with the same reason, while the message ends with the text of the check itself. For example, the Postgres chart does not create a user named `postgres`. The fix is to correct the values, after which the Helm controller retries the install by itself.\n\nThe sixth cause is a pod that found no node. The pod stays in the Pending state, and in its events the scheduler writes FailedScheduling with the text `0/3 nodes are available:` and a list of what did not fit on each node, for example `didn\'t match pod topology spread constraints`. Be careful: in version 1.8 the application and its HelmRelease may report Ready in this case, even though one of the instances does not work. The team passes this event text to the platform team as well, because the platform team manages the nodes and the placement rules.',
    ),
    figure('traces', TRACES_RU, TRACES),
    quiz('check-trace', 'cozy.q.c1-m12-trace'),
    quiz('check-ready', 'cozy.q.c1-m12-ready-true'),
    ...more(
      text(
        'more-crash',
        'Кроме шести причин встречается под, который запускается и сразу завершается с ошибкой, а Kubernetes перезапускает его с растущей паузой. В списке подов у него растёт число в столбце RESTARTS и стоит состояние CrashLoopBackOff, правило `KubePodCrashLooping` в мониторинге корневого тенанта срабатывает, если так продолжается 15 минут, а причину почти всегда пишет в журнал сама программа перед тем, как завершиться. Поэтому для такого пода первым делом открывают его строки на странице «Logs».',
        'Besides the six causes, you will meet a pod that starts and exits with an error at once, while Kubernetes restarts it with a growing pause. In the pod list its number in the RESTARTS column grows and its state says CrashLoopBackOff, the `KubePodCrashLooping` rule in the root tenant’s monitoring fires if this goes on for 15 minutes, and the program itself almost always writes the cause to its log before it exits. So for such a pod the first thing to open is its lines on the Logs page.',
      ),
    ),
    summary(
      'С правами тенанта поиск причины идёт так: условия приложения, события пространства имён (в том числе события HelmRelease), поды, квота, Credential, мониторинг и журналы в консоли. Шесть типовых причин узнают по следу: `exceeded quota` в событиях, `No space left on device` в журнале и размер базы на панели `db/cloudnativepg`, Revoked у Credential и отказ в проверке пароля в журнале, `WorkloadsReady=False` при `Ready=True`, `Released=False` с текстом проверки чарта, Pending и FailedScheduling у пода. Квоту, место на томе, пароль и значения команда чинит сама, а хранилище и узлы — вместе с платформенной командой, передав ей текст события.',
      'With a tenant’s permissions the search for a cause goes like this: the application’s conditions, the namespace’s events (including the HelmRelease’s), the pods, the quota, the Credentials, the monitoring and the logs in the console. The six typical causes are recognized by their traces: `exceeded quota` in the events, `No space left on device` in the log and the database size on the `db/cloudnativepg` dashboard, Revoked on a Credential and a failed password check in the log, `WorkloadsReady=False` while `Ready=True`, `Released=False` with the text of a chart check, and Pending with FailedScheduling on a pod. The team fixes the quota, the volume space, the password and the values itself, and the storage and the nodes together with the platform team, by passing it the event text.',
    ),
  ],
});
