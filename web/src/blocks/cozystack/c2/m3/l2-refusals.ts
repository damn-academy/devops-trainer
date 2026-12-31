// Module 3, lesson 2 «Где случается отказ». Five places where a quota stops
// something, each with its own trace: a tenant order refused at once by
// cozystack-api with the three terms (stand-luks-2026-12-24/07); an
// application accepted and its pods refused with exceeded quota
// (transcripts/08); the chart's preflight job refused on upgrade, so the
// HelmRelease fails with pre-upgrade hooks failed (transcripts/10); the CDI
// importer of a disk refused, shown as ErrExceededQuota on the DataVolume
// (stand-luks-2026-12-24/06, then Succeeded 100.0% once the quota had room);
// the migration target pod refused on a drain, with the migration Pending and
// migrationRejectedByResourceQuota (stand-luks-2026-12-24/05).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const REFUSALS_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-ref-where',
    kind: 'match',
    prompt: bi('Сопоставьте след отказа с тем, что не поместилось в квоту.', 'Match each trace of a refusal with what did not fit into the quota.'),
    pairs: [
      { id: 'tenant', left: 'requested 5 exceeds the remaining "cpu" quota of 4…', right: bi('дочерний тенант, отклонённый cozystack-api сразу', 'a child tenant, refused by cozystack-api at once') },
      { id: 'preflight', left: 'pre-upgrade hooks failed … postgres-orders-preflight', right: bi('служебное задание чарта при обновлении приложения', 'the chart’s helper job during an application upgrade') },
      { id: 'cdi', left: 'Running=False ErrExceededQuota: Error starting pod \'importer-prime-…\'', right: bi('загрузчик образа диска CDI', 'the CDI disk image importer') },
      { id: 'migration', left: 'migrationRejectedByResourceQuota=True', right: bi('под назначения миграции машины при выводе узла', 'the migration target pod of a machine when a node is drained') },
    ],
    explain: bi('Квота одна, но отказ видно в разных объектах: в ответе на заказ тенанта, в событиях задания, в условиях DataVolume и в условиях миграции. Зная, где квота отказала, оператор платформы знает, в каком объекте читать причину.', 'There is one quota, but the refusal shows in different objects: in the reply to a tenant order, in a job’s events, in the DataVolume conditions and in the migration conditions. Once the platform operator knows where the quota refused, they know which object holds the cause.'),
    concepts: ['cozy.hierarchical-quota', 'cozy.pod-quota-refusal'],
  },
  mcq(
    'cozy.q.c2-ref-preflight',
    bi('Обновление Postgres «Аналитики» остановилось, а в событиях задания preflight написано `exceeded quota: tenant-quota, requested: limits.cpu=1, used: limits.cpu=1500m, limited: limits.cpu=2`. Что сделать?', 'The upgrade of Analytics’ Postgres is stuck, and the preflight job’s events say `exceeded quota: tenant-quota, requested: limits.cpu=1, used: limits.cpu=1500m, limited: limits.cpu=2`. What do you do?'),
    options(
      [bi('Освободить в квоте полпроцессора или увеличить квоту, и HelmRelease повторит обновление', 'Free half a CPU in the quota or raise the quota, and the HelmRelease retries the upgrade itself'), bi('Заданию нужен целый процессор, а свободно 500m. Как только место появится, Flux повторит обновление без пересоздания приложения.', 'The job needs a whole CPU, and 500m is free. As soon as there is room, Flux retries the upgrade without recreating the application.')],
      [bi('Удалить базу и заказать её заново, чтобы обновление прошло с нуля', 'Delete the database and order it again so that the upgrade starts from scratch'), bi('Пересоздание удалит данные и не поможет, потому что квоты по-прежнему не хватит заданию.', 'Recreating deletes the data and does not help: the job still lacks quota.')],
      [bi('Перезапустить поды базы, чтобы задание preflight запустилось заново', 'Restart the database pods so that the preflight job runs again'), bi('Поды базы работают. Отказ получил под задания, которому не хватает места в квоте.', 'The database pods run. It is the job’s pod that was refused for lack of room in the quota.')],
    ),
    ['cozy.upgrade-hooks', 'cozy.quota-pool'],
  ),
  mcq(
    'cozy.q.c2-ref-cdi',
    bi('Nordline пишет, что диск машины не загружается уже десять минут, а приложение VMDisk показывает Ready=True. Где искать причину?', 'Nordline writes that a machine’s disk has not loaded for ten minutes, while the VMDisk application shows Ready=True. Where do you look for the cause?'),
    options(
      [bi('В предупреждении ErrExceededQuota о DataVolume среди событий пространства имён клиента', 'In the events of the customer’s namespace: an ErrExceededQuota warning about the DataVolume'), bi('Ready приложения говорит только об установке чарта. Загрузку ведёт CDI, и его отказ по квоте виден в событиях пространства имён и в условии WorkloadsReady приложения. Сам DataVolume роли тенанта читать не дают, его условия видны только в роли администратора кластера.', 'The application’s Ready speaks only of the chart install. CDI runs the import, and its quota refusal shows in the namespace’s events and in the application’s WorkloadsReady condition. The tenant roles do not allow reading the DataVolume itself; only the cluster administrator role sees its conditions.')],
      [bi('В ответе cozystack-api на заказ диска, где квота назвала бы нехватку места', 'In cozystack-api’s reply to the disk order, where the quota would name the missing space'), bi('Заказ диска cozystack-api принял, потому что квоты приложений он не проверяет.', 'cozystack-api accepted the disk order, because it does not check application quotas.')],
      [bi('В событиях пода машины', 'In the machine pod’s events'), bi('До пода машины дело не дошло, потому что не запустился загрузчик образа.', 'Things did not get as far as the machine pod: the image importer did not start.')],
    ),
    ['cozy.cdi', 'cozy.pod-quota-refusal'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-refusal-remainder',
    bi('Посмотрите на первую строку отказа выше. Сколько процессоров ещё может получить новый дочерний тенант этого родителя?', 'Look at the first line of the refusal above. How many CPUs can a new child tenant of this parent still get?'),
    options(
      [bi('5, как названо после слов «the remaining»', '5, as named after the words “the remaining”'), bi('Из квоты родителя в 8\u00a0процессоров 2 отданы другим дочерним тенантам и 1 занят его пулом, и отказ сам называет остаток.', 'Of the parent’s quota of 8 CPUs, 2 went to other child tenants and 1 is used by its pool, and the refusal names the remainder itself.')],
      [bi('8, потому что такова квота родителя', '8, because that is the parent’s quota'), bi('Часть этой квоты уже отдана другим дочерним тенантам, а часть занята пулом родителя.', 'Part of that quota is already given to other child tenants, and part is used by the parent’s pool.')],
      [bi('6, то есть квота родителя без отданных дочерним тенантам', '6, that is, the parent’s quota without what went to child tenants'), bi('Из остатка вычитается и то, что занимают приложения самого родителя в его пуле.', 'The remainder also leaves out what the parent’s own applications use in its pool.')],
      [bi('20, столько просил заказ', '20, as much as the order asked for'), bi('Двадцать процессоров просил заказ, и проверка его отклонила.', 'The order asked for twenty CPUs, and the check refused it.')],
    ),
    ['cozy.hierarchical-quota', 'cozy.quota-pool'],
  ),
];

/** stand-luks-2026-12-24/07. */
const TENANT = `The Tenant "toobig" is invalid: 
* spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 5 of the tenant owning namespace tenant-cozystand-academy (it allows 8, 2 already allocated to other sub-tenants, 1 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left
* spec.resourceQuotas[memory]: Forbidden: requested 64Gi exceeds the remaining "memory" quota of 11776Mi of the tenant owning namespace tenant-cozystand-academy (it allows 16Gi, 4Gi already allocated to other sub-tenants, 512Mi currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;

/** transcripts/08-quota.txt, cut. */
const PODS = `8m49s       Warning   FailedCreate                  job/postgres-big-1-initdb                  Error creating: pods "postgres-big-1-initdb-jdrsv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4,limits.memory=8Gi,requests.cpu=400m,requests.memory=8589934592, used: limits.cpu=0,limits.memory=0,requests.cpu=0,requests.memory=0, limited: limits.cpu=2,limits.memory=4Gi,requests.cpu=200m,requests.memory=4294967296`;

/** transcripts/10-change-and-events.txt, cut. */
const PREFLIGHT = `27s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6
11m         Warning   UpgradeFailed      helmrelease/postgres-orders   Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']...`;

/** stand-luks-2026-12-24/06, before and after the quota had room. */
const CDI = `$ kubectl get dv -n tenant-cozystand-academy-teama vm-disk-cirros -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Bound=False Pending: target PVC vm-disk-cirros Pending and [prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7] : Successfully provisioned volume pvc-a0afa305-0a63-4215-9007-a541a1278348
Ready=False : 
Running=False ErrExceededQuota: Error starting pod 'importer-prime-12d3f54f-c7cb-4a91-ab33-871e04ecb7e7': For more information, request access to cdi-deploy logs from your sysadmin

$ kubectl get dv -n tenant-cozystand-academy-teama   # after the quota had room
NAME             PHASE       PROGRESS   RESTARTS   AGE
vm-disk-cirros   Succeeded   100.0%                4m50s`;

export const refusals: Lesson = {
  id: `${BLOCK}.refusals`,
  block: BLOCK,
  title: bi('Где квота отказывает и где искать след отказа', 'Where the quota refuses and where to find the trace'),
  summary: bi(
    'Квота останавливает пять разных вещей, и у каждой свой след: заказ тенанта отклоняет cozystack-api сразу, у приложения отклоняются поды с событием exceeded quota, у обновления — задание preflight, у диска — загрузчик CDI с причиной ErrExceededQuota, у вывода узла — под назначения миграции.',
    'The quota stops five different things, and each leaves its own trace: cozystack-api refuses a tenant order at once, an application has its pods refused with an exceeded quota event, an upgrade its preflight job, a disk its CDI importer with reason ErrExceededQuota, a node drain the migration target pod.',
  ),
  introduces: [],
  uses: ['cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.upgrade-hooks', 'cozy.cdi', 'cozy.live-migration', 'cozy.quota-pool', 'k8s.events'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.quota, S.postgresHooks, S.helmHooks]),
  sections: [
    text(
      'hook',
      'В очереди три обращения, и во всех виновата квота, хотя ни в одном это слово не звучит. «Аналитика» пишет, что обновление базы зависло, Nordline — что диск не загружается, а «Заказы» — что платформа не даёт создать тенант для стенда. Квота отказывает в разных местах, и у каждого места свой след, по которому его узнают за минуту.',
      'There are three tickets in the queue, and the quota is to blame in all of them, though none uses the word. Analytics writes that a database upgrade hangs, Nordline that a disk never finishes importing, and Orders that the platform will not let them create a tenant for a test environment. The quota refuses in different places, and each place leaves its own trace by which it is recognized within a minute.',
      'hook',
    ),
    text(
      'tenant',
      'Первое такое место находится в заказе тенанта. Квоту дочернего тенанта cozystack-api проверяет сразу и отвечает ошибкой, если она больше остатка ближайшего предка, у которого эта квота задана. В сообщении названы все три слагаемых остатка, по каждому ресурсу отдельной строкой. Этот отказ и примеры ниже записаны на платформе Cozystack 1.8.0 с деревом тенантов из курса «Cozystack для команд приложений», где тенант `academy` играет роль «Веллума», а его дочерний тенант `teama` — роль клиента:',
      'The first place is a tenant order. cozystack-api checks a child tenant’s quota at once and replies with an error if it is larger than what is left at the nearest ancestor that sets this quota. The message names all three terms of the remainder, one line per resource. This refusal and the examples below were recorded on a Cozystack 1.8.0 platform with the tenant tree of the course Cozystack for Application Teams, where the tenant `academy` plays the part of Vellum and its child tenant `teama` the part of a customer:',
    ),
    // ```wrap: on a phone the refusal's numbers stay on the screen (persona p32 Нино).
    figure('tenant-out', TENANT, TENANT, 'wrap'),
    quiz('check-remainder', 'cozy.q.c2-refusal-remainder'),
    text(
      'pods',
      'Второе место находится в приложении, которое больше квоты. Такое приложение cozystack-api принимает, а Kubernetes отклоняет поды, когда оператор приложения, например оператор CloudNativePG, пытается их создать. След остаётся в событиях FailedCreate с текстом exceeded quota, где часть `requested` показывает, что просил под, `used` — что занято, а `limited` — предел:',
      'The second place is an application larger than the quota. cozystack-api accepts it, and Kubernetes refuses the pods when the application’s operator, such as the CloudNativePG operator, tries to create them. The trace stays in FailedCreate events with the text exceeded quota, where the `requested` part shows what the pod asked for, `used` what is taken and `limited` the ceiling:',
    ),
    figure('pods-out', PODS),
    text(
      'preflight',
      'Третье место находится в служебном задании чарта. Перед обновлением Postgres чарт запускает задание `preflight` с лимитом в целый процессор, и если в пуле его нет, обновление останавливается на нём. HelmRelease пишет `pre-upgrade hooks failed`, а настоящая причина видна в событиях задания. Приложение пересоздавать не нужно: как только в пуле появится место, Flux повторит обновление сам.',
      'The third place is the chart’s helper job. Before upgrading a Postgres the chart runs a `preflight` job with a limit of a whole CPU, and if the pool does not have it, the upgrade stops there. The HelmRelease says `pre-upgrade hooks failed`, while the real cause shows in the job’s events. The application does not need to be recreated: as soon as the pool has room, Flux retries the upgrade by itself.',
    ),
    figure('preflight-out', PREFLIGHT),
    quiz('check-preflight', 'cozy.q.c2-ref-preflight'),
    text(
      'cdi',
      'Четвёртое место находится в загрузке диска машины. Образ в том загружает под CDI `importer-prime-…`, и если квоте не хватает места для него, загрузка останавливается, а приложение VMDisk при этом показывает Ready=True, потому что чарт поставился. Отказ виден в условиях DataVolume с причиной ErrExceededQuota, но читать DataVolume можно только в роли администратора кластера: роли тенанта прав на группу `cdi.kubevirt.io` не дают. Суперадминистратору тенанта тот же отказ виден в событиях пространства имён (`kubectl get events`) и в условии WorkloadsReady приложения VMDisk. На платформе Cozystack 1.8.0 после того, как место освободили, диск загрузился за несколько минут:',
      'The fourth place is loading a machine’s disk. A CDI pod `importer-prime-…` loads the image into the volume, and if the quota has no room for it, the load stands still, while the VMDisk application shows Ready=True, because the chart was installed. The refusal shows in the DataVolume conditions with reason ErrExceededQuota, but only the cluster administrator role can read a DataVolume: the tenant roles give no permissions for the group `cdi.kubevirt.io`. A tenant’s super-admin sees the same refusal in the namespace’s events (`kubectl get events`) and in the WorkloadsReady condition of the VMDisk application. On Cozystack 1.8.0 the disk loaded within a few minutes once room was freed:',
    ),
    figure('cdi-out', CDI),
    text(
      'migration',
      'Пятое место находится в выводе узла на обслуживание. Чтобы перенести работающую машину, KubeVirt создаёт на другом узле под назначения, а он занимает квоту тенанта, пока работают оба пода. Если места нет, миграция остаётся в фазе Pending с условием `migrationRejectedByResourceQuota=True`, а узел не освобождается. Поэтому перед выводом узла либо проверяют, что в квоте клиента есть запас на один перенос, либо платформенная команда по решению владельца пула увеличивает квоту на время обслуживания, а после него возвращает прежнюю.',
      'The fifth place is taking a node down for maintenance. To move a running machine, KubeVirt creates a target pod on another node, and it takes the tenant’s quota while both pods run. If there is no room, the migration stays in phase Pending with the condition `migrationRejectedByResourceQuota=True`, and the node is not freed. So before a node is taken down, either you check that the customer’s quota has room for one move, or the platform team, by the decision of the pool’s owner, raises the quota for the time of the maintenance and returns it afterwards.',
    ),
    quiz('check-where', 'cozy.q.c2-ref-where', 'cozy.q.c2-ref-cdi'),
    summary(
      'Квоту тенанта cozystack-api проверяет при заказе дочернего тенанта и отвечает ошибкой с тремя слагаемыми остатка. Всё остальное квота останавливает уже у подов: поды приложения получают событие exceeded quota, задание preflight останавливает обновление с `pre-upgrade hooks failed`, загрузчик CDI оставляет DataVolume с причиной ErrExceededQuota, а под назначения миграции оставляет перенос в фазе Pending с `migrationRejectedByResourceQuota`. Во всех случаях, кроме тенанта, работа продолжится сама, как только в квоте появится место.',
      'cozystack-api checks a tenant’s quota when a child tenant is ordered and replies with an error naming the three terms of the remainder. Everything else the quota stops at the pods: an application’s pods get an exceeded quota event, the preflight job stops an upgrade with `pre-upgrade hooks failed`, the CDI importer leaves the DataVolume with reason ErrExceededQuota, and the migration target pod keeps a move Pending with `migrationRejectedByResourceQuota`. In every case except the tenant, the work goes on by itself as soon as the quota has room.',
    ),
  ],
};
