// Module 1, lesson 3 «Квоты: почему заказ отклонён». Two ResourceQuotas in a
// tenant with children (tenant-quota and tenant-quota-allocated), the two
// places a refusal happens (a child tenant at creation by cozystack-api, an
// application's pods by the ResourceQuota after the object was accepted,
// with InstallFailed after the 10-minute timeout), and the default limits of
// the LimitRange tenant-range-limits. The living model «Квота тенанта».
// Outputs: goldens/1.8.0/transcripts/08-quota.txt; the LimitRange from
// packages/apps/tenant/templates/quota.yaml.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, look, mcq, options, quiz, S, src, summary, text } from './shared';

export const QUOTA_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-quota-left',
    bi('Перед заказом новой базы администратор academy выводит квоты тенанта. Сколько лимитов процессора осталось для новых подов самого academy?\n\n```\n$ kubectl get resourcequota -n tenant-academy\nNAME                     REQUEST                                     LIMIT\ntenant-quota             requests.cpu: 455m/800m, …                  limits.cpu: 5600m/8, limits.memory: 2621654528/16Gi\ntenant-quota-allocated   requests.cpu: 455m/600m, …                  limits.cpu: 5600m/6, limits.memory: 2621654528/12Gi\n```', 'Before ordering a new database, the administrator of academy lists the tenant’s quotas. How much CPU limit is left for new pods of academy itself?\n\n```\n$ kubectl get resourcequota -n tenant-academy\nNAME                     REQUEST                                     LIMIT\ntenant-quota             requests.cpu: 455m/800m, …                  limits.cpu: 5600m/8, limits.memory: 2621654528/16Gi\ntenant-quota-allocated   requests.cpu: 455m/600m, …                  limits.cpu: 5600m/6, limits.memory: 2621654528/12Gi\n```'),
    options(
      ['400m', bi('Собственные поды academy ограничивает и `tenant-quota-allocated`, где предел уже уменьшен на квоту дочерних тенантов: 6 − 5,6 = 0,4 процессора.', 'Academy’s own pods are also bound by `tenant-quota-allocated`, whose limit is already reduced by the child tenants’ quota: 6 − 5.6 = 0.4 CPU.')],
      ['2400m', bi('Это остаток в `tenant-quota`, но 2 процессора из него уже выданы дочернему тенанту, и поды academy их не получат.', 'That is what is left in `tenant-quota`, but 2 CPUs of it are already given to a child tenant, and academy’s pods will not get them.')],
      ['145m', bi('Это остаток запросов процессора. Лимит каждого пода в 10 раз больше его запроса, и упирается тенант раньше в лимиты.', 'That is what is left of the CPU requests. Each pod’s limit is ten times its request, and the tenant hits the limits first.')],
    ),
    ['cozy.tenant-quota', 'cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.c1-quota-where',
    bi('Администратор заказал Postgres, экземпляр которого просит 4 процессора, в тенанте с квотой 2 процессора. Где он увидит отказ?', 'An administrator ordered a Postgres whose instance asks for 4 CPUs, in a tenant with a quota of 2 CPUs. Where will they see the refusal?'),
    options(
      [bi('В событиях пространства имён, потому что объект принят, а под задания initdb не прошёл квоту', 'In the namespace’s events, because the object was accepted and the initdb job’s pod did not pass the quota'), bi('Приложения cozystack-api при создании по квоте не проверяет. Отказ получает под, и виден он в событии FailedCreate с текстом exceeded quota.', 'cozystack-api does not check applications against the quota at creation. The pod gets the refusal, and it shows in a FailedCreate event with the text exceeded quota.')],
      [bi('Сразу в ответе на `kubectl apply`', 'At once, in the reply to `kubectl apply`'), bi('Так отказывают дочернему тенанту, который просит больше остатка. Приложение `kubectl apply` создаёт без ошибки.', 'That is how a child tenant asking for more than is left gets refused. `kubectl apply` creates an application with no error.')],
      [bi('В условии Ready объекта приложения через несколько секунд после `kubectl apply`, с причиной QuotaExceeded', 'In the Ready condition of the application object, a few seconds after `kubectl apply`, with the reason QuotaExceeded'), bi('Такой причины нет. Через 10 минут Ready станет False с причиной InstallFailed и сообщением о таймауте, где о квоте ни слова.', 'There is no such reason. After 10 minutes Ready becomes False with reason InstallFailed and a timeout message that says nothing about the quota.')],
    ),
    ['cozy.pod-quota-refusal'],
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

$ kubectl get hr -n tenant-academy-teama postgres-big
NAME           AGE   READY   STATUS
postgres-big   10m   False   Helm install failed for release tenant-academy-teama/postgres-big with chart postgres@0.0.0+746fab0ad290: timeout waiting for: [Cluster/tenant-academy-teama/postgres-big status: 'InProgress']`;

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
  title: bi('Почему квота отклоняет заказ', 'Why the quota refuses an order'),
  summary: bi(
    'Квота тенанта останавливает заказ в одном из двух мест. Дочерний тенант, который просит больше остатка родителя, cozystack-api отклоняет сразу и называет остаток. Приложение принимается всегда, а квоту встречают его поды: под, которому не хватило места, не создаётся, причину показывают события, а через 10 минут HelmRelease завершается ошибкой по таймауту. Контейнеры без своих лимитов получают лимиты по умолчанию из LimitRange тенанта.',
    'A tenant quota stops an order in one of two places. A child tenant that asks for more than its parent has left is refused by cozystack-api at once, with the remainder named. An application is always accepted, and its pods meet the quota: a pod that does not fit is not created, the events show the cause, and after 10 minutes the HelmRelease fails on a timeout. Containers without limits of their own get the default limits from the tenant’s LimitRange.',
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
      'The team ordered the reports database, and ten minutes later the console shows it with an install error whose message mentions only a timeout. Most often a tenant quota stands behind such a message, and this lesson teaches you to find it in a minute: where the quota is checked, what each refusal looks like and which command shows the remainder before you order.',
      'hook',
    ),
    text(
      'two-quotas',
      'Квота тенанта задаётся полем `spec.resourceQuotas` и становится объектом ResourceQuota `tenant-quota` ([урок о квотах курса «Основы Cozystack»](' + c0Link('quotas-access') + ')). Если у тенанта есть дочерние тенанты, рядом появляется вторая квота, `tenant-quota-allocated`: та же квота, из которой вычтено выданное детям. Поды самого тенанта должны пройти обе, поэтому остаток для новых заказов показывает меньшая. Вот квоты тенанта academy, у которого дочернему teama выдано 2 процессора и 4 ГиБ памяти:',
      'A tenant quota is set in the field `spec.resourceQuotas` and becomes the ResourceQuota object `tenant-quota` ([the lesson on quotas of the course Cozystack Fundamentals](' + c0Link('quotas-access') + ')). If the tenant has child tenants, a second quota appears next to it, `tenant-quota-allocated`: the same quota minus what the children got. The tenant’s own pods must pass both, so the smaller one shows what is left for new orders. These are the quotas of tenant academy, whose child teama got 2 CPUs and 4 GiB of memory:',
    ),
    figure('quotas', QUOTAS),
    text(
      'read',
      'Лимиты процессора всех подов academy вместе составляют 5,6 процессора. В `tenant-quota` из восьми это выглядит как запас в 2,4 процессора, но `tenant-quota-allocated` с пределом в 6 процессоров оставляет только 0,4. Запросы процессора здесь в десять раз меньше лимитов, потому что платформа выделяет на виртуальный процессор десятую часть настоящего, и в квоту тенант упирается по лимитам.',
      'The CPU limits of all of academy’s pods add up to 5.6 CPUs. In `tenant-quota`, out of eight, that looks like 2.4 CPUs to spare, but `tenant-quota-allocated`, with its limit of 6 CPUs, leaves only 0.4. The CPU requests here are ten times smaller than the limits, because the platform reserves a tenth of a real CPU per virtual CPU, so the tenant hits the quota by its limits.',
    ),
    quiz('check-left', 'cozy.q.c1-quota-left'),
    text(
      'tenant-refusal',
      'Впервые квота может отказать, когда создают дочерний тенант. Сервер cozystack-api считает остаток родителя: квота минус выданное другим дочерним тенантам минус занятое собственными подами. Тенант, который просит больше, не создаётся вовсе, а сообщение раскладывает остаток на части:',
      'The first place of refusal is the creation of a child tenant. The server cozystack-api computes what the parent has left: the quota minus what other child tenants got minus what its own pods use. A tenant that asks for more is not created at all, and the message breaks the remainder down:',
    ),
    figure('toobig', TOOBIG),
    text(
      'pod-refusal',
      'Во второй раз квота проверяет поды приложения, и здесь всё устроено иначе. Приложения cozystack-api при создании по квоте не проверяет, поэтому `kubectl apply` проходит без ошибки, HelmRelease ставит чарт, и оператор начинает создавать поды. Каждый под Kubernetes сверяет с квотой в момент создания, и под, которому не хватило места, не создаётся: это [[cozy.pod-quota-refusal|отказ пода по квоте]]. Оператор повторяет попытки, а через 10 минут контроллер Helm перестаёт ждать, и установка завершается ошибкой, в которой о квоте нет ни слова. Вот база `big` в дочернем тенанте teama с квотой 2 процессора, у которой экземпляр просит 4:',
      'The second place is the application’s pods, and here everything is different. cozystack-api does not check applications against the quota at creation, so `kubectl apply` succeeds, the HelmRelease installs the chart, and the operator starts creating pods. Kubernetes checks every pod against the quota when it is created, and a pod that does not fit is not created: this is a [[cozy.pod-quota-refusal|pod refusal by the quota]]. The operator keeps retrying, and after 10 minutes the Helm controller stops waiting, and the install fails with a message that says nothing about the quota. This is the database `big` in the child tenant teama with a quota of 2 CPUs, whose instance asks for 4:',
    ),
    figure('big', BIG),
    text(
      'partial',
      'Квота проверяет поды по одному, поэтому заказ может остановиться на середине: первый экземпляр базы запустится, а реплике места уже не хватит. Тогда WorkloadsReady приложения станет True, потому что базе достаточно одного работающего экземпляра, а Ready через 10 минут станет False. Схема ниже показывает оба места отказа и такой заказ на середине.',
      'The quota checks pods one at a time, so an order can stop halfway: the first instance of the database starts, and there is no room left for the replica. Then the application’s WorkloadsReady becomes True, because one working instance is enough for the database, while Ready becomes False after 10 minutes. The diagram below shows both places of refusal and such a halfway order.',
    ),
    ...look(
      'quota-model',
      'cozy.x.c1-quota',
      bi(
        'Схема показывает тенант academy и его дочерний тенант teama. У каждого есть шкалы процессора и памяти, у academy ещё и хранилища: сиреневая часть шкалы выдана дочерним тенантам, зелёная занята приложениями, серая свободна. Сверху стоят участники заказа, то есть администратор или суперадминистратор, сервер cozystack-api и оператор CloudNativePG. Конверт показывает, что передаётся на каждом шаге, а красным отмечено то, что квота не пропустила. Под схемой видно, что в этот момент покажет kubectl.',
        'The diagram shows tenant academy and its child tenant teama. Each has CPU and memory bars, and academy also has a storage bar: the lilac part of a bar is given to child tenants, the green part is used by applications, the grey part is free. Above them stand the parties of an order: the administrator or super-admin, the server cozystack-api and the CloudNativePG operator. The envelope shows what is handed over at each step, and red marks what the quota did not let in. Under the diagram you see what kubectl shows at that moment.',
      ),
      bi(
        'Нажмите «Проиграть», и схема проведёт заказ базы reports из двух экземпляров t1.small. Затем меняйте размер и число экземпляров и тенант, в котором заказываете, и смотрите, где заказ остановится. Переключите заказ на дочерний тенант sandbox, чтобы увидеть отказ при создании. В разделе «Сломать» дайте дочернему тенанту больше квоты или займите academy другими приложениями. Щелчок по любой шкале или блоку открывает карточку с командой kubectl.',
        'Press “Play”, and the diagram walks the order of the database reports with two t1.small instances. Then change the instance size and count and the tenant you order in, and watch where the order stops. Switch the order to the child tenant sandbox to see a refusal at creation. Under “Break it”, give the child tenant more quota or fill academy with other applications. A click on any bar or block opens a card with a kubectl command.',
      ),
      bi('Каждый отказ на схеме вы встретите в лабораторной этого модуля: закажете базу больше квоты, найдёте событие с exceeded quota и вернёте заказ в квоту.', 'You will meet each refusal on the diagram in this module’s lab: you will order a database larger than the quota, find the event with exceeded quota and bring the order back within the quota.'),
    ),
    quiz('check-where', 'cozy.q.c1-quota-where'),
    text(
      'defaults',
      'Остаётся вопрос, как квоту проходят контейнеры, для которых чарт не задал лимитов. Квота, которая считает лимиты, отклонила бы такой под, поэтому чарт тенанта создаёт рядом с ней LimitRange `tenant-range-limits`. Он подставляет каждому контейнеру без своих значений лимит в 250m процессора и 128 МиБ памяти и запрос в 25m и 128 МиБ:',
      'One question remains: how do containers for which a chart set no limits pass the quota? A quota that counts limits would refuse such a pod, so the tenant chart creates the LimitRange `tenant-range-limits` next to it. It gives every container without its own values a limit of 250m CPU and 128 MiB of memory and a request of 25m and 128 MiB:',
    ),
    figure('limitrange', LIMITRANGE),
    summary(
      'У тенанта с дочерними тенантами две квоты: `tenant-quota` и `tenant-quota-allocated`, из которой вычтено выданное детям, и остаток для новых заказов показывает меньшая. Дочерний тенант больше остатка cozystack-api отклоняет при создании и называет остаток. Приложение принимается всегда, а квоту проходит каждый его под отдельно: отказ виден в событии FailedCreate с текстом exceeded quota, а через 10 минут HelmRelease завершается ошибкой по таймауту. Контейнеры без лимитов получают значения по умолчанию из LimitRange `tenant-range-limits`.',
      'A tenant with child tenants has two quotas: `tenant-quota` and `tenant-quota-allocated`, which has what the children got taken out, and the smaller one shows what is left for new orders. A child tenant larger than the remainder is refused by cozystack-api at creation, with the remainder named. An application is always accepted, and each of its pods passes the quota on its own: a refusal shows in a FailedCreate event with the text exceeded quota, and after 10 minutes the HelmRelease fails on a timeout. Containers without limits get default values from the LimitRange `tenant-range-limits`.',
    ),
  ],
};
