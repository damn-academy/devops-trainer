// Module 1, lesson 3 «Квоты: почему заказ отклонён». Two ResourceQuotas
// (tenant-quota and tenant-quota-allocated, which the tenantquota controller
// writes into every namespace of a shared pool: the parent with what the
// children got taken out, a child for the resources it does not bound itself,
// internal/controller/tenantquota/reconciler.go), the two
// places a refusal happens (a child tenant at creation by cozystack-api, an
// application's pods by the ResourceQuota after the object was accepted,
// with InstallFailed after the 10-minute timeout), and the default limits of
// the LimitRange tenant-range-limits. The living model «Квота тенанта».
// Outputs: goldens/1.8.0/transcripts/08-quota.txt (recorded as cluster admin;
// the figure shows only what a tenant user reads: the application's
// conditions and the namespace events, cozystack-basics clusterroles.yaml
// grants no tenant level helmreleases or jobs); the LimitRange from
// packages/apps/tenant/templates/quota.yaml; the 1-CPU hook jobs of the
// postgres chart from packages/apps/postgres/templates/_postgresjobs.tpl.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, look, mcq, options, quiz, S, src, summary, text } from './shared';

export const QUOTA_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-quota-left',
    bi('Перед заказом новой базы администратор academy выводит квоты тенанта. Сколько процессора по лимитам осталось для новых подов самого academy?\n\n```\n$ kubectl get resourcequota -n tenant-academy\nNAME                     REQUEST                                     LIMIT\ntenant-quota             requests.cpu: 455m/800m, …                  limits.cpu: 5600m/8, limits.memory: 2621654528/16Gi\ntenant-quota-allocated   requests.cpu: 455m/600m, …                  limits.cpu: 5600m/6, limits.memory: 2621654528/12Gi\n```', 'Before ordering a new database, the administrator of academy lists the tenant’s quotas. How much CPU limit is left for new pods of academy itself?\n\n```\n$ kubectl get resourcequota -n tenant-academy\nNAME                     REQUEST                                     LIMIT\ntenant-quota             requests.cpu: 455m/800m, …                  limits.cpu: 5600m/8, limits.memory: 2621654528/16Gi\ntenant-quota-allocated   requests.cpu: 455m/600m, …                  limits.cpu: 5600m/6, limits.memory: 2621654528/12Gi\n```'),
    options(
      ['400m', bi('Собственные поды academy ограничивает и `tenant-quota-allocated`, где предел уже уменьшен на квоту дочерних тенантов: 6 − 5,6 = 0,4 процессора.', 'Academy’s own pods are also bound by `tenant-quota-allocated`, whose limit is already reduced by the child tenants’ quota: 6 − 5.6 = 0.4 CPU.')],
      ['2400m', bi('2400m — остаток в `tenant-quota`, но 2 процессора из него уже выданы дочернему тенанту, и поды academy их не получат.', '2400m is what is left in `tenant-quota`, but 2 CPUs of it are already given to a child tenant, and academy’s pods will not get them.')],
      ['145m', bi('Число 145m показывает остаток запросов процессора. У подов с пресетами лимит в 10 раз больше запроса, здесь запросы занимают 57 % квоты, а лимиты 70 %, поэтому тенант раньше упирается в лимиты.', '145m is what is left of the CPU requests. Pods with presets have a limit ten times their request, here the requests take 57% of the quota and the limits 70%, so the tenant hits the limits first.')],
    ),
    ['cozy.tenant-quota', 'cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.c1-quota-child-storage',
    bi('В квоте дочернего тенанта teama указаны только процессор и память, а строки хранилища нет. Что будет с томами баз, которые закажет команда teama?', 'The quota of the child tenant teama names only CPU and memory and has no storage line. What happens to the volumes of the databases the teama team orders?'),
    options(
      [bi('Тома займут место в квоте хранилища родителя academy', 'The volumes take room in the storage quota of the parent academy'), bi('`tenant-quota-allocated` teama содержит одну строку `requests.storage` и связывает хранилище teama с общим запасом academy.', 'The `tenant-quota-allocated` of teama holds a single line, `requests.storage`, and ties teama’s storage to academy’s shared pool.')],
      [bi('Тома не создадутся, пока в квоту teama не впишут хранилище', 'The volumes are not created until storage is written into teama’s quota'), bi('Ресурс, который дочерний тенант сам не ограничил, берётся из запаса родителя, а не запрещается.', 'A resource the child tenant does not bound itself comes from the parent’s pool; it is not forbidden.')],
      [bi('Тома создадутся без всякого предела, потому что квота teama хранилище не считает', 'The volumes are created with no bound at all, because teama’s quota does not count storage'), bi('Предел есть: контроллер ставит teama квоту `tenant-quota-allocated` с хранилищем, которое считается в квоте academy.', 'There is a bound: the controller gives teama a `tenant-quota-allocated` quota with storage that counts in academy’s quota.')],
    ),
    ['cozy.hierarchical-quota', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.c1-quota-where',
    bi('Администратор заказал Postgres, экземпляр которого просит 4 процессора, в тенанте с квотой 2 процессора. Где он увидит отказ?', 'An administrator ordered a Postgres whose instance asks for 4 CPUs, in a tenant with a quota of 2 CPUs. Where will they see the rejection?'),
    options(
      [bi('В событиях пространства имён, потому что объект принят, а квота не пропустила под задания initdb', 'In the namespace’s events, because the object was accepted and the quota rejected the initdb job’s pod'), bi('cozystack-api не проверяет квоту, когда создаёт приложение. Отказ получает под, и виден он в событии FailedCreate с текстом exceeded quota.', 'cozystack-api does not check applications against the quota at creation. The pod gets the rejection, and it shows in a FailedCreate event with the text exceeded quota.')],
      [bi('Сразу в ответе на `kubectl apply`', 'At once, in the reply to `kubectl apply`'), bi('Так отказывают дочернему тенанту, который просит больше остатка. Команда `kubectl apply` создаёт приложение без ошибки.', 'That is how a child tenant asking for more than is left gets rejected. `kubectl apply` creates an application with no error.')],
      [bi('В условии Ready объекта приложения через несколько секунд после `kubectl apply`, с причиной QuotaExceeded', 'In the Ready condition of the application object, a few seconds after `kubectl apply`, with the reason QuotaExceeded'), bi('Такой причины нет. Через 10 минут Ready станет False с причиной InstallFailed и сообщением о таймауте, где о квоте ни слова.', 'There is no such reason. After 10 minutes Ready becomes False with reason InstallFailed and a timeout message that says nothing about the quota.')],
    ),
    ['cozy.pod-quota-refusal'],
  ),
  mcq(
    'cozy.q.c1-quota-partial',
    bi('В квоте тенанта свободно 1,5\u00a0процессора лимитов, и администратор заказывает базу `ledger` из двух экземпляров `t1.small`, по одному процессору на экземпляр. Что покажут условия приложения через 10\u00a0минут?', 'The tenant’s quota has 1.5 CPUs in limits free, and the administrator orders the `ledger` database with two `t1.small` instances, one CPU per instance. What will the application’s conditions show 10 minutes later?'),
    options(
      [bi('WorkloadsReady=True и Ready=False с ошибкой по таймауту', 'WorkloadsReady=True and Ready=False with a timeout error'), bi('Квота проверяет поды по одному. Первый экземпляр помещается и запускается, и базе этого достаточно для WorkloadsReady, а реплике места уже нет, поэтому установка через 10\u00a0минут завершается ошибкой.', 'The quota checks pods one at a time. The first instance fits and starts, which is enough for WorkloadsReady, while the replica has no room left, so the install fails after 10 minutes.')],
      [bi('WorkloadsReady=False и Ready=False, потому что не создан ни один под', 'WorkloadsReady=False and Ready=False, because no pod was created'), bi('Квота не отказывает всему заказу сразу: она сверяет каждый под отдельно, и первый экземпляр в неё помещается.', 'The quota does not reject the whole order at once: it checks each pod separately, and the first instance fits.')],
      [bi('Оба условия True, но экземпляр работает только один', 'Both conditions are True, but only one instance runs'), bi('Ready станет True, только когда чарт установится целиком, а установка ждёт и второй экземпляр.', 'Ready becomes True only when the chart is fully installed, and the install waits for the second instance too.')],
    ),
    ['cozy.pod-quota-refusal', 'cozy.app-conditions'],
  ),
  mcq(
    'cozy.q.c1-quota-defaults',
    bi('В пространство имён тенанта academy добавили под с одним контейнером, для которого никто не задал ни запросов, ни лимитов. Сколько процессора по лимитам он займёт в квоте тенанта?', 'A pod with one container for which nobody set requests or limits was added to the namespace of the academy tenant. How much CPU limit does it take in the tenant’s quota?'),
    options(
      ['250m', bi('LimitRange `tenant-range-limits` подставляет контейнеру без своих значений лимит в 250m процессора и запрос в 25m, и квота считает эти значения.', 'The LimitRange `tenant-range-limits` gives a container without its own values a limit of 250m CPU and a request of 25m, and the quota counts these values.')],
      [bi('нисколько, потому что у контейнера нет лимитов', 'none, because the container has no limits'), bi('Квота, которая считает лимиты, не пропустила бы такой под, поэтому LimitRange заранее подставляет ему значения по умолчанию.', 'A quota that counts limits would reject such a pod, so the LimitRange fills in default values beforehand.')],
      ['25m', bi('Это запрос по умолчанию. Лимит по умолчанию в десять раз больше.', 'That is the default request. The default limit is ten times larger.')],
    ),
    ['cozy.tenant-quota'],
  ),
];

const QUOTAS = `$ kubectl get resourcequota -n tenant-academy
NAME                     REQUEST                                                                                        LIMIT                                                 AGE
tenant-quota             requests.cpu: 455m/800m, requests.memory: 1574143744/17179869184, requests.storage: 8Gi/60Gi   limits.cpu: 5600m/8, limits.memory: 2621654528/16Gi   3m57s
tenant-quota-allocated   requests.cpu: 455m/600m, requests.memory: 1574143744/12884901888, requests.storage: 8Gi/60Gi   limits.cpu: 5600m/6, limits.memory: 2621654528/12Gi   3m48s`;

const TOOBIG = `$ kubectl apply -f tenant-toobig.yaml
The Tenant "toobig" is invalid:
* spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 400m of the tenant owning namespace tenant-academy (it allows 8, 2 already allocated to other sub-tenants, 5600m currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left
…
[exit code 1]`;

const BIG = `$ kubectl apply -f postgres-toobig.yaml
postgres.apps.cozystack.io/big created

$ kubectl get postgreses.apps.cozystack.io -n tenant-academy-teama big
NAME   READY     WORKLOADS   AGE     VERSION
big    Unknown   False       9m19s   746fab0ad290

$ kubectl get pods -n tenant-academy-teama
No resources found in tenant-academy-teama namespace.

$ kubectl get events -n tenant-academy-teama --sort-by=.lastTimestamp | grep -iE 'quota|forbidden|exceeded' | tail -1
16s         Warning   FailedCreate                  job/postgres-big-1-initdb                  (combined from similar events): Error creating: pods "postgres-big-1-initdb-n9qjv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4,limits.memory=8Gi,requests.cpu=400m,requests.memory=8589934592, used: limits.cpu=0,limits.memory=0,requests.cpu=0,requests.memory=0, limited: limits.cpu=2,limits.memory=4Gi,requests.cpu=200m,requests.memory=4294967296

# waited: HelmRelease install timeout (10 min)

$ kubectl get postgreses.apps.cozystack.io -n tenant-academy-teama big -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\n"}{end}'
Ready=False InstallFailed: Helm install failed for release tenant-academy-teama/postgres-big with chart postgres@0.0.0+746fab0ad290: timeout waiting for: [Cluster/tenant-academy-teama/postgres-big status: 'InProgress']
Released=False InstallFailed: Helm install failed for release tenant-academy-teama/postgres-big with chart postgres@0.0.0+746fab0ad290: timeout waiting for: [Cluster/tenant-academy-teama/postgres-big status: 'InProgress']
WorkloadsReady=False WorkloadMonitorCheck: One or more workloads are not operational`;

/** The LimitRange of packages/apps/tenant/templates/quota.yaml for a tenant whose quota bounds CPU and memory. */
const LIMITRANGE = `apiVersion: v1
kind: LimitRange
metadata:
  name: tenant-range-limits
spec:
  limits:
    - default:
        cpu: "250m"
        memory: "128Mi"
      defaultRequest:
        cpu: "25m"
        memory: "128Mi"
      type: Container`;

export const quotaRefusals: Lesson = {
  id: `${BLOCK}.quota-refusals`,
  block: BLOCK,
  title: bi('Почему квота отклоняет заказ', 'Why the quota rejects an order'),
  summary: bi(
    'Квота тенанта останавливает заказ в одном из двух мест. Дочерний тенант, который просит больше остатка родителя, cozystack-api отклоняет сразу и называет остаток. Приложение квота не останавливает, с ней сверяются его поды: под, которому не хватило места, не создаётся, причину показывают события, а через 10 минут HelmRelease завершается ошибкой по таймауту. Контейнеры без своих лимитов получают лимиты по умолчанию из LimitRange тенанта.',
    'A tenant quota stops an order in one of two places. A child tenant that asks for more than its parent has left is rejected by cozystack-api at once, with the remainder named. The quota does not stop an application itself; its pods are checked against it: a pod that does not fit is not created, the events show the cause, and after 10 minutes the HelmRelease fails on a timeout. Containers without limits of their own get the default limits from the tenant’s LimitRange.',
  ),
  introduces: ['cozy.pod-quota-refusal'],
  uses: ['cozy.tenant', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg', 'k8s.resources', 'k8s.events', 'k8s.helm-release', 'k8s.pod'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.resources, S.tenantQuotaTpl, S.quota, S.limitRange, S.helmRelease]),
  sections: [
    text(
      'hook',
      'Команда заказала базу отчётов, а через десять минут консоль показывает её с ошибкой установки, и в сообщении написано только про таймаут. Чаще всего за таким сообщением стоит квота тенанта, и этот урок учит находить её за минуту: где квота проверяется, как выглядит каждый отказ и какую команду выполнить, чтобы узнать остаток до заказа.',
      'The team ordered the reports database, and ten minutes later the console shows it with an install error whose message mentions only a timeout. Most often the tenant quota is behind such a message, and this lesson teaches you to find it in a minute: where the quota is checked, what each rejection looks like and which command shows the remainder before you order.',
      'hook',
    ),
    text(
      'two-quotas',
      'Квота тенанта задаётся полем `spec.resourceQuotas` и становится объектом ResourceQuota `tenant-quota` ([урок о квотах курса «Основы Cozystack»](' + c0Link('quotas-access') + ')). Рядом с ней контроллер квот платформы ставит вторую квоту, `tenant-quota-allocated`. У тенанта с дочерними тенантами это та же квота, из которой вычтено выданное дочерним тенантам. Поды самого тенанта должны пройти обе, поэтому остаток для новых заказов показывает меньшая. Вот квоты тенанта academy, у которого дочернему teama выдано 2 процессора и 4 ГиБ памяти:',
      'A tenant quota is set in the `spec.resourceQuotas` field and becomes the ResourceQuota object `tenant-quota` ([the Cozystack Fundamentals lesson on quotas](' + c0Link('quotas-access') + ')). Next to it the platform’s quota controller puts a second quota, `tenant-quota-allocated`. For a tenant with child tenants it is the same quota minus what the child tenants got. The tenant’s own pods must pass both, so the smaller one shows what is left for new orders. These are the quotas of the academy tenant, whose child teama got 2 CPUs and 4 GiB of memory:',
    ),
    figure('quotas', QUOTAS),
    text(
      'child-allocated',
      'Квота `tenant-quota-allocated` есть и у дочернего тенанта, даже если у него своих дочерних тенантов нет. Так контроллер связывает с общим запасом родителя те ресурсы, которые дочерний тенант сам не ограничил. У teama в квоте указаны только процессор и память, поэтому в его `tenant-quota-allocated` стоит одна строка `requests.storage`, и диски баз teama расходуют хранилище academy. Процессор и память teama берёт только из своей квоты и остаток academy по ним не трогает.',
      'A child tenant has a `tenant-quota-allocated` quota too, even when it has no child tenants of its own. This is how the controller ties the resources the child tenant does not bound itself to the parent’s shared pool. The quota of teama names only CPU and memory, so its `tenant-quota-allocated` holds a single line, `requests.storage`, and the disks of teama’s databases use academy’s storage. For CPU and memory, teama draws only on its own quota and does not touch what academy has left of them.',
    ),
    quiz('check-child-storage', 'cozy.q.c1-quota-child-storage'),
    text(
      'read',
      'Лимиты процессора всех подов academy вместе составляют 5,6 процессора. В `tenant-quota` из восьми это выглядит как запас в 2,4 процессора, но `tenant-quota-allocated` с пределом в 6 процессоров оставляет только 0,4. Запросы процессора здесь примерно в десять раз меньше лимитов: для приложений с пресетами платформа выделяет на виртуальный процессор десятую часть физического процессора, хотя у некоторых контейнеров запросы задаются иначе. Поэтому в квоту тенант упирается по лимитам.',
      'The CPU limits of all of academy’s pods add up to 5.6 CPUs. In `tenant-quota`, out of eight, that looks like 2.4 CPUs to spare, but `tenant-quota-allocated`, with its limit of 6 CPUs, leaves only 0.4. The CPU requests here are about ten times smaller than the limits: for applications with presets the platform reserves a tenth of a physical CPU per virtual CPU, although some containers set their requests differently. So the tenant hits the quota by its limits.',
    ),
    quiz('check-left', 'cozy.q.c1-quota-left'),
    text(
      'tenant-refusal',
      'Первое место, где квота может отказать, — создание дочернего тенанта. Сервер cozystack-api считает остаток родителя: квота минус выданное другим дочерним тенантам минус занятое собственными подами. Тенант, который просит больше, не создаётся вовсе, а сообщение раскладывает остаток на части:',
      'The quota can reject in two places. The first is when a child tenant is created. The server cozystack-api computes what the parent has left: the quota minus what other child tenants got minus what its own pods use. A tenant that asks for more is not created at all, and the message breaks the remainder down:',
    ),
    figure('toobig', TOOBIG),
    text(
      'pod-refusal',
      'Во второй раз квота проверяет поды приложения, и здесь всё устроено иначе. cozystack-api не проверяет квоту, когда создаёт приложение, поэтому `kubectl apply` проходит без ошибки, HelmRelease ставит чарт, и оператор начинает создавать поды. Каждый под Kubernetes сверяет с квотой в момент создания, и под, которому не хватило места, не создаётся: это [[cozy.pod-quota-refusal|отказ пода по квоте]]. Оператор повторяет попытки, а через 10 минут контроллер Helm перестаёт ждать, и установка завершается ошибкой, в которой о квоте нет ни слова. Вот база `big` в дочернем тенанте teama с квотой 2 процессора, у которой экземпляр просит 4. Пользователь тенанта видит её так: поды, события пространства имён и условия самого приложения, которые повторяют сообщение установки:',
      'The second place is the application’s pods, and here everything is different. cozystack-api does not check applications against the quota at creation, so `kubectl apply` succeeds, the HelmRelease installs the chart, and the operator starts creating pods. Kubernetes checks every pod against the quota when it is created, and a pod that does not fit is not created: this is a [[cozy.pod-quota-refusal|pod rejection by the quota]]. The operator keeps retrying, and after 10 minutes the Helm controller stops waiting, and the install fails with a message that says nothing about the quota. This is the `big` database in the child tenant teama with a quota of 2 CPUs, whose instance asks for 4. A tenant user sees it like this: the pods, the namespace events and the conditions of the application itself, which repeat the install message:',
    ),
    figure('big', BIG),
    text(
      'partial',
      'Квота проверяет поды по одному, поэтому заказ может остановиться на середине: первый экземпляр базы запустится, а реплике места уже не хватит. Тогда WorkloadsReady приложения станет True, потому что базе достаточно одного работающего экземпляра, а Ready через 10 минут станет False. С квотой сверяются и служебные задания чарта: после установки, а также до и после каждого обновления чарт `postgres` запускает задания с лимитом в один процессор, по одному за раз (задание перед обновлением есть только у базы, в заказе которой описаны пользователи или базы данных). Поэтому база станет готовой, только если после её экземпляров в квоте остаётся ещё один процессор. Схема ниже показывает оба места отказа и такой заказ на середине.',
      'The quota checks pods one at a time, so an order can stop halfway: the first instance of the database starts, and there is no room left for the replica. Then the application’s WorkloadsReady becomes True, because one working instance is enough for the database, while Ready becomes False after 10 minutes. The chart’s helper jobs are checked against the quota too: after the install, and also before and after every upgrade, the `postgres` chart runs jobs with a limit of one CPU, one at a time (the job before an upgrade exists only for a database whose order describes users or databases). So the database becomes ready only if one more CPU is left in the quota after its instances. The diagram below shows both places of rejection and such a halfway order.',
    ),
    quiz('check-partial', 'cozy.q.c1-quota-partial'),
    ...look(
      'quota-model',
      'cozy.x.c1-quota',
      bi(
        'Схема показывает тенант academy и его дочерний тенант teama. У каждого есть шкалы процессора и памяти, у academy ещё и хранилища: сиреневая часть шкалы выдана дочерним тенантам, зелёная занята приложениями, серая свободна. Сверху стоят участники заказа, то есть администратор или суперадминистратор, сервер cozystack-api и оператор CloudNativePG. Конверт показывает, что передаётся на каждом шаге, а красным отмечено то, что квота не пропустила. Под схемой видно, что в этот момент покажет kubectl. Схема начинает с academy, в которой работает только база orders и занят один процессор: так на шкалах видно, сколько места займёт новый заказ. Состояние из вывода kubectl выше, где занято 5,6 процессора, включает переключатель «Кэш Redis cache, бакет artifacts и машина billing уже заняли в academy ещё 4,6 процессора» в разделе «Сломать».',
        'The diagram shows the academy tenant and its child tenant teama. Each has CPU and memory bars, and academy also has a storage bar: the lilac part of a bar is given to child tenants, the green part is used by applications, the gray part is free. Above them are those who take part in an order: the administrator or super-admin, the server cozystack-api and the CloudNativePG operator. The envelope shows what is handed over at each step, and red marks what the quota did not let in. Under the diagram you see what kubectl shows at that moment. The diagram starts with academy running only the orders database, which uses one CPU, so the bars show how much room a new order takes. The state of the kubectl output above, with 5.6 CPUs in use, is turned on by the switch “The Redis cache, the bucket artifacts and the billing VM already use another 4.6 CPUs in academy” under “Break it”.',
      ),
      bi(
        'Нажмите «Проиграть», и схема проведёт заказ базы reports из двух экземпляров t1.small. Затем меняйте размер и число экземпляров и тенант, в котором заказываете, и смотрите, где заказ остановится. Переключите заказ на дочерний тенант sandbox, чтобы увидеть отказ при создании. В разделе «Сломать» дайте дочернему тенанту больше квоты или займите academy другими приложениями. Щелчок по любой шкале или блоку открывает карточку с командой kubectl.',
        'Press “Play”, and the diagram walks through the order of the `reports` database with two t1.small instances. Then change the instance size and count and the tenant you order in, and watch where the order stops. Switch the order to the child tenant sandbox to see a rejection at creation. Under “Break it”, give the child tenant more quota or fill academy with other applications. A click on any bar or block opens a card with a kubectl command.',
      ),
      bi('Каждый отказ на схеме вы встретите в лабораторной этого модуля: закажете базу больше квоты, найдёте событие с exceeded quota, удалите пустую базу и закажете её заново такого размера, который помещается в квоту.', 'You will meet each rejection in the diagram in this module’s lab: you will order a database larger than the quota, find the event with exceeded quota, delete the empty database and order it again at a size that fits the quota.'),
    ),
    quiz('check-where', 'cozy.q.c1-quota-where'),
    text(
      'defaults',
      'Остаётся вопрос, как с квотой сверяются контейнеры, для которых чарт не задал лимитов. Квота, которая считает лимиты, отклонила бы такой под, поэтому чарт тенанта создаёт рядом с ней LimitRange `tenant-range-limits`. Он подставляет каждому контейнеру без своих значений лимит в 250m процессора и 128 МиБ памяти и запрос в 25m и 128 МиБ:',
      'One question remains: how are containers for which a chart set no limits checked against the quota? A quota that counts limits would reject such a pod, so the tenant chart creates the LimitRange `tenant-range-limits` next to it. It gives every container without its own values a limit of 250m CPU and 128 MiB of memory and a request of 25m and 128 MiB:',
    ),
    figure('limitrange', LIMITRANGE),
    quiz('check-defaults', 'cozy.q.c1-quota-defaults'),
    summary(
      'У тенанта с дочерними тенантами две квоты: `tenant-quota` и `tenant-quota-allocated`, из которой вычтено выданное дочерним тенантам, и остаток для новых заказов показывает меньшая. У дочернего тенанта `tenant-quota-allocated` связывает с запасом родителя ресурсы, которые он сам не ограничил. Дочерний тенант, который просит больше остатка, cozystack-api отклоняет при создании и называет остаток. Приложение квота не останавливает, а с ней сверяется каждый его под отдельно, включая служебные задания чарта с лимитом в один процессор: отказ виден в событии FailedCreate с текстом exceeded quota, а через 10 минут установка завершается ошибкой по истечении времени ожидания, которую повторяют условия приложения. Контейнеры без лимитов получают значения по умолчанию из LimitRange `tenant-range-limits`.',
      'A tenant with child tenants has two quotas: `tenant-quota` and `tenant-quota-allocated`, which has what the child tenants got taken out, and the smaller one shows what is left for new orders. In a child tenant, `tenant-quota-allocated` takes from the parent’s pool the resources the child does not limit by itself. A child tenant that asks for more than the remainder is rejected by cozystack-api at creation, with the remainder named. The quota does not stop an application itself, and each of its pods is checked against the quota separately, the chart’s helper jobs with a limit of one CPU included: a rejection shows in a FailedCreate event with the text exceeded quota, and after 10 minutes the install fails on a timeout, which the application’s conditions repeat. Containers without limits get default values from the LimitRange `tenant-range-limits`.',
    ),
  ],
};
