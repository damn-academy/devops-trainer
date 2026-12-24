// Module 12, the final lesson: a recap and the module test (the tenant's
// order of diagnosis, an upgrade refused by tenant-quota-allocated read from
// real output, a Postgres manifest the chart refuses, the field selector for
// the HelmRelease's events, who fixes each typical cause, alert rules and
// logs, and a revoked password read from the Credentials and a pod's log).
// Outputs: shaped on golden 10-change-and-events.txt (events and quotas,
// trimmed to the columns that matter) and golden 04-postgres-credentials.txt
// (the columns of `kubectl get credentials`), with other names and numbers
// than the lessons show, so the quiz checks reading rather than recall; the chart check is packages/apps/postgres/
// templates/init-script.yaml of Cozystack 1.8.0.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, finalTitle, lesson, mcq, moduleQuiz, options, src, text } from '../m10/shared';

const QUOTA_OUT = `$ kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-reports-preflight
LAST SEEN   TYPE      REASON         OBJECT                           MESSAGE
41s         Warning   FailedCreate   job/postgres-reports-preflight   Error creating: pods "postgres-reports-preflight-x7k2p" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=4600m, limited: limits.cpu=5

$ kubectl get resourcequota -n tenant-academy
NAME                     REQUEST                                                       LIMIT                                             AGE
tenant-quota             requests.cpu: 380m/800m, requests.storage: 7Gi/60Gi …        limits.cpu: 4600m/8, limits.memory: 3712Mi/16Gi   21d
tenant-quota-allocated   requests.cpu: 380m/500m, requests.storage: 7Gi/60Gi …        limits.cpu: 4600m/5, limits.memory: 3712Mi/10Gi   21d`;

const CRED_OUT = `$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN    AGE
postgres-orders.report   Postgres/orders   report   Revoked   5d
postgres-orders.web      Postgres/orders   web      Minted    5d

$ kubectl --context front logs deploy/reports | tail -1
FATAL:  password authentication failed for user "report"`;

export const M12_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m12f-order',
    kind: 'order',
    prompt: bi('Postgres `audit` не становится Ready, и пока неизвестно, запустились ли его поды. Расставьте по порядку, что команда смотрит с правами администратора тенанта: журналы появляются, только когда программа запустилась.', 'Postgres `audit` does not become Ready, and it is not yet known whether its pods started. Arrange in order what the team looks at with the permissions of a tenant administrator: logs appear only once the program has started.'),
    steps: [
      { id: 'cond', text: bi('условия приложения `Ready`, `Released` и `WorkloadsReady`', 'the application’s conditions `Ready`, `Released` and `WorkloadsReady`') },
      { id: 'events', text: bi('события пространства имён, начиная с событий HelmRelease', 'the namespace’s events, starting with the HelmRelease’s') },
      { id: 'pods', text: bi('список подов приложения и их состояние', 'the list of the application’s pods and their state') },
      { id: 'quota', text: bi('квоты `tenant-quota` и `tenant-quota-allocated`', 'the quotas `tenant-quota` and `tenant-quota-allocated`') },
      { id: 'logs', text: bi('журналы подов на странице «Logs» консоли', 'the pods’ logs on the console’s Logs page') },
    ],
    explain: bi('Путь идёт от общего к частному: условия говорят, на каком этапе остановился заказ, события объясняют почему, поды и квота показывают, что запустилось и сколько места осталось, а журнал нужен, когда программа уже работает и сама пишет о своих ошибках.', 'The path goes from the general to the particular: the conditions say at which stage the order stopped, the events explain why, the pods and the quota show what started and how much room is left, and the log is needed once the program runs and writes about its own trouble.'),
    concepts: ['cozy.app-diagnosis', 'cozy.not-ready-causes'],
  } as QuizItem,
  mcq(
    'cozy.q.c1-m12f-allocated',
    bi(
      `Обновление базы \`reports\` на новый пресет не идёт уже десять минут. Вы нашли такие события и квоты:\n\n\`\`\`\n${QUOTA_OUT}\n\`\`\`\n\nСудя по квоте \`tenant-quota\`, у тенанта свободно больше трёх процессоров, а проверочному заданию нужен всего один. Почему же его не хватило?`,
      `The upgrade of the \`reports\` database to a new preset has been stuck for ten minutes. You found these events and quotas:\n\n\`\`\`\n${QUOTA_OUT}\n\`\`\`\n\n\`tenant-quota\` has more than three CPUs free. Why did the preflight Job lack a single CPU?`,
    ),
    options(
      [bi('Три процессора отданы дочерним тенантам, и в квоте `tenant-quota-allocated` у academy свободно 400m', 'Three CPUs went to child tenants, and academy’s `tenant-quota-allocated` has only 400m free'), bi('Квота `tenant-quota-allocated` равна квоте тенанта за вычетом того, что выделено дочерним тенантам. Освободить процессор можно, уменьшив квоту дочернего тенанта или попросив родителя увеличить квоту academy.', 'The quota `tenant-quota-allocated` is the tenant’s quota minus what is allocated to child tenants. A CPU can be freed by shrinking a child tenant’s quota or by asking the parent to raise academy’s quota.')],
      [bi('Квоты пересчитываются с задержкой, и заданию надо подождать несколько минут', 'The quotas are recalculated with a delay, and the Job just needs to wait a few minutes'), bi('Контроллер Job повторяет попытки, но каждая получает тот же отказ, пока процессор не освободится: квота считает лимиты подов сразу.', 'The Job controller retries, but every attempt gets the same rejection until a CPU is freed: the quota counts the pods’ limits at once.')],
      [bi('Заданию нужен запрос, а не лимит, и запросов не хватило', 'The Job needs a request, not a limit, and the requests ran out'), bi('Отказ называет `limits.cpu=1`, то есть заданию не хватило лимита процессора.', 'The rejection names `limits.cpu=1`: the Job lacked CPU limit.')],
      [bi('Узлам кластера не хватает свободного процессора для пода задания', 'The cluster’s nodes lack free CPU for the Job’s pod'), bi('Нехватку места на узлах описывает событие FailedScheduling у созданного пода, а здесь под даже не создан: его отклонила квота.', 'A shortage on the nodes is described by a FailedScheduling event of a created pod, while here the pod was not even created: the quota rejected it.')],
    ),
    ['cozy.not-ready-causes', 'cozy.hierarchical-quota'],
  ),
  {
    id: 'cozy.q.c1-m12f-chart',
    kind: 'bugfind',
    prompt: bi(
      'Postgres `audit` создан, но подов у него нет, а условие `Released` стоит False с причиной InstallFailed. Вот его манифест. Найдите строку, из-за которой чарт отказался устанавливаться.',
      'Postgres `audit` was created, but it has no pods, and its `Released` condition is False with the reason InstallFailed. Here is its manifest. Find the line that made the chart installation fail.',
    ),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: audit
  namespace: tenant-academy
spec:
  replicas: 1
  size: 1Gi
  users:
    postgres: {}
    auditor: {}`,
    bug: [10],
    why: {
      10: bi('Чарт Postgres запрещает пользователя с именем `postgres` и завершает установку сообщением `` `users.postgres` is forbidden by policy. Use a different username. `` Это имя занято служебной ролью базы.', 'The Postgres chart forbids a user named `postgres` and ends the install with the message `` `users.postgres` is forbidden by policy. Use a different username. `` The name belongs to the database’s system role.'),
      11: bi('Здесь всё верно, потому что обычный пользователь с любым другим именем получит свой Credential.', 'This line is right: an ordinary user with any other name gets its own Credential.'),
      8: bi('Здесь всё верно, потому что том в 1 ГиБ укладывается в квоту тенанта, а нехватка квоты оставила бы события `exceeded quota`.', 'This line is right: a 1 GiB volume fits into the tenant’s quota, and a quota that was too small would have left `exceeded quota` events.'),
      7: bi('Здесь всё верно, потому что база может работать в одном экземпляре, без реплики.', 'This line is right: one instance is allowed, it is a database without a replica.'),
    },
    concepts: ['cozy.not-ready-causes'],
  },
  {
    id: 'cozy.q.c1-m12f-selector',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая покажет только события HelmRelease в тенанте academy: роли тенанта не дают читать сам HelmRelease, а его события видны.', 'Complete the command that shows only the HelmRelease events in the academy tenant: the tenant roles do not show the HelmRelease itself, but its events are visible.'),
    template: 'kubectl get events -n tenant-academy --field-selector involvedObject.kind=___',
    answers: ['HelmRelease'],
    misconceptions: [
      { match: 'hr', why: bi('Короткое имя `hr` понимает kubectl в `kubectl get hr`, а селектор полей сравнивает строку с полем kind события, где записано `HelmRelease`. С `hr` команда вернёт пустой список без ошибки.', 'The short name `hr` is understood by kubectl in `kubectl get hr`, while a field selector compares the string with the event’s kind field, which holds `HelmRelease`. With `hr` the command returns an empty list without an error.') },
      { match: 'helmreleases', why: bi('Здесь нужен вид объекта в единственном числе, как он записан в поле `kind`, а не имя ресурса во множественном.', 'This needs the object’s kind in the singular, as the kind field holds it, not the plural resource name.') },
      { match: 'helmrelease', why: bi('Селектор полей различает регистр, а в поле `kind` события вид записан как `HelmRelease`, с двумя заглавными буквами.', 'A field selector is case-sensitive, and the event’s kind field holds the kind as `HelmRelease`, with two capital letters.') },
    ],
    concepts: ['cozy.app-diagnosis'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m12f-fix',
    kind: 'match',
    prompt: bi('Сопоставьте причину сбоя с тем, как её устраняют.', 'Match each cause of a failure with the way it is removed.'),
    pairs: [
      { id: 'quota', left: bi('Redis не помещается в квоту тенанта', 'Redis does not fit into the tenant’s quota'), right: bi('команда выбирает пресет меньше или просит родительский тенант увеличить квоту', 'the team picks a smaller preset or asks the parent tenant to raise the quota') },
      { id: 'disk', left: bi('на томе Postgres кончилось место', 'the Postgres volume is full'), right: bi('команда увеличивает `size`, и том расширяется на месте', 'the team raises `size`, and the volume expands in place') },
      { id: 'cred', left: bi('пароль пользователя `web` отозван', 'the password of user `web` is revoked'), right: bi('разработчики получают новый пароль вызовом `mint` и передают его сервису', 'the team gets a new password with `mint` and hands it to the service') },
      { id: 'dep', left: bi('бакету негде создаться, потому что в тенанте нет SeaweedFS', 'the bucket has nowhere to be created: there is no SeaweedFS in the tenant'), right: bi('платформенная команда включает хранилище в родительском тенанте', 'the platform team turns the storage on in the parent tenant') },
      { id: 'sched', left: bi('под остаётся в Pending с FailedScheduling', 'a pod stays in Pending with FailedScheduling'), right: bi('команда передаёт текст события платформенной команде, которая управляет узлами', 'the team passes the event text to the platform team, which manages the nodes') },
    ],
    explain: bi('Квоту своих приложений, их значения и пароли команда меняет сама, а хранилище и узлы принадлежат платформе. Поэтому для двух последних причин главное — найти и передать точный текст события.', 'The team changes the quota use of its applications, their values and passwords itself, while the storage and the nodes belong to the platform. So for the last two causes the main thing is to find and pass on the exact event text.'),
    concepts: ['cozy.not-ready-causes'],
  },
  {
    id: 'cozy.q.c1-m12f-obs',
    kind: 'multi',
    prompt: bi('Ночью загрузка процессора базы `orders` на 40 секунд поднялась выше порога правила, у которого `for: 2m`. Утром новый сотрудник с уровнем `view` в тенанте academy разбирается, что произошло. Что верно в этой ситуации?', 'At night the CPU load of the `orders` database rose above the threshold of a rule with `for: 2m` for 40 seconds. In the morning a new member with the `view` level in the academy tenant looks into what happened. Which is true in this situation?'),
    options: [
      { id: 'for', text: bi('оповещения о ночном всплеске не было', 'there was no alert about the night spike'), correct: true, why: bi('Правило должно выполняться две минуты подряд, а до этого остаётся в состоянии pending, поэтому всплеск в 40 секунд оповещением не стал.', 'The rule has to hold for two minutes in a row and stays pending until then, so a 40-second spike did not become an alert.') },
      { id: 'view', text: bi('сотрудник прочитает журналы базы на странице «Logs» консоли', 'the member can read the database’s logs on the console’s Logs page'), correct: true, why: bi('Прокси наблюдаемости пускает уровень `view` и выше.', 'The observability proxy admits the `view` access level and above.') },
      { id: 'kubectl', text: bi('сотрудник прочитает журнал пода базы командой `kubectl logs`', 'the member can read the database pod’s log with `kubectl logs`'), why: bi('Подресурс `pods/log` не дан ни одному уровню тенанта, даже `super-admin`, не говоря о `view`.', 'The subresource `pods/log` is granted to no tenant level, not even `super-admin`, let alone `view`.') },
      { id: 'grafana', text: bi('оповещение отправила Grafana, как только график панели вышел за порог', 'Grafana sent an alert as soon as the dashboard chart went past the threshold'), why: bi('Панели только рисуют метрики, а срабатывают правила, которые проверяет vmalert.', 'Dashboards only draw metrics, and the rules that vmalert evaluates are what fires.') },
      { id: 'volume', text: bi('оповещение `KubePersistentVolumeFillingUp` о томе базы `orders` приходит в Alerta тенанта academy', 'the `KubePersistentVolumeFillingUp` alert about the volume of the `orders` database reaches the academy tenant’s Alerta'), why: bi('Ряды о томах платформа собирает в мониторинг корневого тенанта, и там же срабатывает это правило. Его оповещение получает платформенная команда.', 'The platform collects the volume series into the root tenant’s monitoring, and this rule fires there. The platform team gets its alert.') },
    ],
    concepts: ['cozy.alert-rule', 'cozy.console-logs'],
  },
  mcq(
    'cozy.q.c1-m12f-revoked',
    bi(
      `Сервис отчётов, Deployment \`reports\` в кластере \`front\`, перестал подключаться к базе \`orders\`. Вы проверили объекты Credential тенанта и журнал сервиса в кластере \`front\` и увидели вот что:\n\n\`\`\`\n${CRED_OUT}\n\`\`\`\n\nЧто нужно сделать, чтобы сервис отчётов снова подключился?`,
      `The reports service, the \`reports\` Deployment in the \`front\` cluster, stopped connecting to the \`orders\` database. You checked the tenant’s Credential objects and the service’s log in the \`front\` cluster and saw this:\n\n\`\`\`\n${CRED_OUT}\n\`\`\`\n\nWhat needs to be done for the reports service to connect again?`,
    ),
    options(
      [bi('выдать `report` новый пароль вызовом `mint` и передать его сервису', 'get a new password for `report` with `mint` and hand it to the service'), bi('Пароль `report` отозван, поэтому база отклоняет его, и помочь может только новый пароль, который дойдёт до подов сервиса.', 'The password of `report` is revoked, so the database rejects it, and only a new password that reaches the service’s pods can help.')],
      [bi('перезапустить базу `orders`, чтобы она забыла об отзыве пароля', 'restart the `orders` database so that it forgets the password’s revocation'), bi('Отзыв хранится в объекте Credential и в учётной записи пользователя, и перезапуск базы его не отменяет.', 'The revocation is kept in the Credential object and in the user’s account, and a restart of the database does not undo it.')],
      [bi('отозвать пароль `report` ещё раз', 'revoke the password of `report` once more'), bi('Отзыв не выдаёт нового пароля, он только запрещает старый.', 'A revoke issues no new password, it only forbids the old one.')],
      [bi('увеличить квоту тенанта, потому что подам сервиса не хватает ресурсов', 'raise the tenant’s quota, because the service’s pods lack resources'), bi('Поды работают и пишут журнал, а строка FATAL говорит об отказе в проверке пароля, а не о ресурсах.', 'The pods run and write their log, and the FATAL line is about a failed password check, not about resources.')],
    ),
    ['cozy.not-ready-causes', 'cozy.console-logs'],
  ),
];

export const m12Final = lesson({
  slug: 'm12-final',
  title: finalTitle(12),
  summary: bi('Тест модуля проверяет, как команда находит причину сбоя с правами тенанта: по условиям, событиям, квотам, Credential, оповещениям и журналам.', 'The module quiz checks how the team finds the cause of a failure with a tenant’s permissions: from the conditions, the events, the quotas, the Credentials, the alerts and the logs.'),
  introduces: [],
  uses: ['cozy.tenant-dashboards', 'cozy.alert-rule', 'cozy.alerta', 'cozy.console-logs', 'cozy.not-ready-causes', 'cozy.app-diagnosis', 'cozy.hierarchical-quota'],
  minutes: 15,
  sources: src([S.monitoring, S.alerting, S.logs, S.events, S.credentials, S.postgresChart]),
  sections: [
    text(
      'recap',
      'В этом модуле команда научилась видеть, что происходит с её приложениями, и находить причину, когда они не работают. Метрики приложений агент мониторинга тенанта собирает с их экспортёров, и их показывают панели Grafana, а процессор и память подов платформа собирает в мониторинг корневого тенанта, и команда видит их на вкладке «Metrics» консоли. Правило оповещения срабатывает, когда его выражение остаётся истинным дольше `for`. Правила CloudNativePG срабатывают в мониторинге тенанта, и Alerta пересылает их в чат команды, а общие правила Kubernetes о томах, процессоре и квоте срабатывают у платформенной команды. Журналы подов команда читает не через `kubectl logs`, который в тенанте запрещён на любом уровне, а на странице «Logs» консоли, куда их приносит прокси наблюдаемости. Когда приложение не работает, причину ищут по порядку: условия, события вместе с событиями HelmRelease, поды, квота, Credential, мониторинг и журналы. Шесть типовых причин узнают по их следам, и квоту, место на томе, пароль и значения команда чинит сама, а хранилище и узлы — вместе с платформенной командой. В итоговом проекте курса вы соберёте сервис заказов целиком и разберёте сбой уже без подсказок.',
      'In this module the team learned to see what happens to its applications and to find the cause when they do not work. The tenant monitoring’s agent collects application metrics from their exporters, and Grafana dashboards show them, while the platform collects the CPU and memory of pods into the root tenant’s monitoring, and the team sees them in the console’s Metrics tab. An alert rule fires when its expression stays true longer than `for`. The CloudNativePG rules fire in the tenant’s monitoring, and Alerta forwards them to the team’s chat, while the general Kubernetes rules about volumes, CPU and the quota fire in the platform team’s monitoring. The team reads the pods’ logs not with `kubectl logs`, which is forbidden in a tenant at any level, but on the console’s Logs page, where the observability proxy brings them. When an application does not work, look for the cause in this order: the conditions, the events including the HelmRelease’s, the pods, the quota, the Credentials, the monitoring and the logs. The six typical causes are recognized by their traces, and the team fixes the quota, the volume space, the password and the values itself, and the storage and the nodes together with the platform team. In the course’s capstone you will build the whole order service and sort out a failure with no hints at all.',
      'review',
    ),
    moduleQuiz(12, M12_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите это на свою работу. Выберите сервис своей команды и запишите три сигнала, по которым вы узнаете о его сбое раньше пользователей, а для каждого из них правило оповещения и порог. Затем вспомните последний сбой и проверьте, привёл бы вас порядок разбора из этого модуля от симптома к причине быстрее, чем это вышло тогда.',
      'Now apply this to your own work. Pick a service of your team and write down three signals that would tell you about its failure before the users notice, and for each of them an alert rule and a threshold. Then recall the last outage and check whether the order of investigation from this module would have led you from the symptom to the cause faster than it did then.',
      'exit',
    ),
  ],
});
