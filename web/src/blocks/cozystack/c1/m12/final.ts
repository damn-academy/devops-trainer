// Module 12, the final lesson: a recap and the module test (the tenant's
// order of diagnosis, an upgrade refused by tenant-quota-allocated read from
// real output, a Postgres manifest the chart refuses, the field selector for
// the HelmRelease's events, who fixes each typical cause, alert rules and
// logs, and a revoked password read from the Credentials and a pod's log).
// Outputs: golden 10-change-and-events.txt (events and quotas, trimmed to the
// columns that matter), golden 04-postgres-credentials.txt (the columns of
// `kubectl get credentials`); the chart check is packages/apps/postgres/
// templates/init-script.yaml of Cozystack 1.8.0.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, finalTitle, lesson, mcq, moduleQuiz, options, src, text } from '../m10/shared';

const QUOTA_OUT = `$ kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight
LAST SEEN   TYPE      REASON         OBJECT                          MESSAGE
27s         Warning   FailedCreate   job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6

$ kubectl get resourcequota -n tenant-academy
NAME                     LIMIT
tenant-quota             limits.cpu: 5750m/8, limits.memory: 4180Mi/16Gi
tenant-quota-allocated   limits.cpu: 5750m/6, limits.memory: 4180Mi/12Gi`;

const CRED_OUT = `$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN    AGE
postgres-orders.report   Postgres/orders   report   Minted    3d
postgres-orders.web      Postgres/orders   web      Revoked   3d

$ kubectl --context front logs deploy/web | tail -1
FATAL:  password authentication failed for user "web"`;

export const M12_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m12f-order',
    kind: 'order',
    prompt: bi('Postgres `audit` не становится Ready. Расставьте по порядку, что команда смотрит с правами администратора тенанта.', 'Postgres `audit` does not become Ready. Arrange in order what the team looks at with the rights of a tenant administrator.'),
    steps: [
      { id: 'cond', text: bi('условия приложения `Ready`, `Released` и `WorkloadsReady`', 'the application’s conditions `Ready`, `Released` and `WorkloadsReady`') },
      { id: 'events', text: bi('события пространства имён, начиная с событий HelmRelease', 'the namespace’s events, starting with the HelmRelease’s') },
      { id: 'pods', text: bi('список подов приложения и их состояние', 'the list of the application’s pods and their state') },
      { id: 'quota', text: bi('квоты `tenant-quota` и `tenant-quota-allocated`', 'the quotas `tenant-quota` and `tenant-quota-allocated`') },
      { id: 'logs', text: bi('журналы подов на странице Logs консоли', 'the pods’ logs on the console’s Logs page') },
    ],
    explain: bi('Путь идёт от общего к частному: условия говорят, на каком этапе остановился заказ, события объясняют почему, поды и квота показывают, что запустилось и сколько места осталось, а журнал нужен, когда программа уже работает и сама пишет о своих бедах.', 'The path goes from the general to the particular: the conditions say at which stage the order stopped, the events explain why, the pods and the quota show what started and how much room is left, and the log is needed once the program runs and writes about its own trouble.'),
    concepts: ['cozy.app-diagnosis', 'cozy.not-ready-causes'],
  } as QuizItem,
  mcq(
    'cozy.q.c1-m12f-allocated',
    bi(
      `Обновление базы \`orders\` на новый пресет не идёт уже десять минут. Вы нашли такие события и квоты:\n\n\`\`\`\n${QUOTA_OUT}\n\`\`\`\n\nСудя по квоте \`tenant-quota\`, у тенанта свободно больше двух ядер, а проверочному заданию нужно всего одно. Почему же его не хватило?`,
      `The upgrade of the database \`orders\` to a new preset has not moved for ten minutes. You found these events and quotas:\n\n\`\`\`\n${QUOTA_OUT}\n\`\`\`\n\n\`tenant-quota\` has more than two cores free. Why did the preflight Job lack a single core?`,
    ),
    options(
      [bi('Два ядра из восьми отданы дочернему тенанту, и самому тенанту academy остаётся квота `tenant-quota-allocated` в 6 ядер, из которых свободно только 250m', 'Two of the eight cores are allocated to a child tenant, so tenant academy itself has the quota `tenant-quota-allocated` of 6 cores, of which only 250m is free'), bi('Квота `tenant-quota-allocated` равна квоте тенанта за вычетом того, что выделено дочерним тенантам. Освободить ядро можно, уменьшив квоту дочернего тенанта или попросив родителя увеличить квоту academy.', 'The quota `tenant-quota-allocated` is the tenant’s quota minus what is allocated to child tenants. A core can be freed by shrinking the child tenant’s quota or by asking the parent to raise academy’s quota.')],
      [bi('Квоты обновляются раз в несколько минут, и заданию надо подождать', 'The quotas update every few minutes, and the Job just needs to wait'), bi('Контроллер Job повторяет попытки, но каждая получает тот же отказ, пока ядро не освободится: квота считает лимиты подов сразу.', 'The Job controller retries, but every attempt gets the same refusal until a core is freed: the quota counts the pods’ limits at once.')],
      [bi('Заданию нужен запрос, а не лимит, и запросов не хватило', 'The Job needs a request, not a limit, and the requests ran out'), bi('Отказ называет `limits.cpu=1`, то есть заданию не хватило лимита процессора.', 'The refusal names `limits.cpu=1`: the Job lacked CPU limit.')],
      [bi('Узлам кластера не хватает процессора', 'The cluster’s nodes are short of CPU'), bi('Нехватку места на узлах описывает событие FailedScheduling у созданного пода, а здесь под даже не создан: его отклонила квота.', 'A shortage on the nodes is described by a FailedScheduling event of a created pod, while here the pod was not even created: the quota refused it.')],
    ),
    ['cozy.not-ready-causes', 'cozy.hierarchical-quota'],
  ),
  {
    id: 'cozy.q.c1-m12f-chart',
    kind: 'bugfind',
    prompt: bi(
      'Postgres `audit` создан, но подов у него нет, а условие `Released` стоит False с причиной InstallFailed. Вот его манифест. Найдите строку, из-за которой чарт отказался устанавливаться.',
      'Postgres `audit` was created, but it has no pods, and its condition `Released` is False with the reason InstallFailed. Here is its manifest. Find the line that made the chart refuse to install.',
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
      10: bi('Чарт Postgres запрещает пользователя с именем `postgres` и завершает установку сообщением `` `users.postgres` is forbidden by policy. Use a different username. `` Это имя занято служебной ролью базы.', 'The Postgres chart forbids a user named `postgres` and ends the install with the message `` `users.postgres` is forbidden by policy. Use a different username. `` The name belongs to the database’s service role.'),
      11: bi('Здесь всё верно, потому что обычный пользователь с любым другим именем получит свой Credential.', 'This line is right: an ordinary user with any other name gets its own Credential.'),
      8: bi('Здесь всё верно, потому что том в 1 ГиБ укладывается в квоту тенанта, а нехватка квоты оставила бы события `exceeded quota`.', 'This line is right: a 1 GiB volume fits into the tenant’s quota, and a short quota would have left `exceeded quota` events.'),
      7: bi('Здесь всё верно, потому что база может работать в одном экземпляре, без реплики.', 'This line is right: one instance is allowed, it is a database without a replica.'),
    },
    concepts: ['cozy.not-ready-causes'],
  },
  {
    id: 'cozy.q.c1-m12f-selector',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая покажет только события HelmRelease в тенанте academy: сам HelmRelease роли тенанта не показывают, а его события видны.', 'Complete the command that shows only the HelmRelease events in tenant academy: the tenant roles do not show the HelmRelease itself, but its events are visible.'),
    template: 'kubectl get events -n tenant-academy --field-selector involvedObject.kind=___',
    answers: ['HelmRelease'],
    misconceptions: [
      { match: 'hr', why: bi('Короткое имя `hr` понимает kubectl в `kubectl get hr`, а селектор полей сравнивает строку с полем kind события, где записано `HelmRelease`. С `hr` команда вернёт пустой список без ошибки.', 'The short name `hr` is understood by kubectl in `kubectl get hr`, while a field selector compares the string with the event’s kind field, which holds `HelmRelease`. With `hr` the command returns an empty list without an error.') },
      { match: 'helmrelease', why: bi('Селектор полей различает регистр, а в поле kind события вид записан как `HelmRelease`, с двумя заглавными буквами.', 'A field selector is case-sensitive, and the event’s kind field holds the kind as `HelmRelease`, with two capital letters.') },
      { match: 'helmreleases', why: bi('Здесь нужен вид объекта в единственном числе, как он записан в поле kind, а не имя ресурса во множественном.', 'This needs the object’s kind in the singular, as the kind field holds it, not the plural resource name.') },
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
      { id: 'cred', left: bi('пароль пользователя `web` отозван', 'the password of user `web` is revoked'), right: bi('команда получает новый пароль командой `mint` и передаёт его сервису', 'the team issues a new password and hands it to the service') },
      { id: 'dep', left: bi('бакету негде создаться, потому что в тенанте нет SeaweedFS', 'the bucket has nowhere to be created: there is no SeaweedFS in the tenant'), right: bi('платформенная команда включает хранилище в родительском тенанте', 'the platform team turns the storage on in the parent tenant') },
      { id: 'sched', left: bi('под висит в Pending с FailedScheduling', 'a pod hangs in Pending with FailedScheduling'), right: bi('команда передаёт текст события платформенной команде, которая управляет узлами', 'the team passes the event text to the platform team, which manages the nodes') },
    ],
    explain: bi('Квоту своих приложений, их значения и пароли команда меняет сама, а хранилище и узлы принадлежат платформе. Поэтому для двух последних причин главное — найти и передать точный текст события.', 'The team changes the quota use of its applications, their values and passwords itself, while the storage and the nodes belong to the platform. So for the last two causes the main thing is to find and pass on the exact event text.'),
    concepts: ['cozy.not-ready-causes'],
  },
  {
    id: 'cozy.q.c1-m12f-obs',
    kind: 'multi',
    prompt: bi('Что верно для метрик, оповещений и журналов тенанта academy? Отметьте все верные варианты.', 'Which is true of the metrics, alerts and logs of tenant academy? Select all that apply.'),
    options: [
      { id: 'for', text: bi('правило срабатывает, только если его выражение остаётся истинным дольше `for`', 'a rule fires only if its expression stays true longer than `for`'), correct: true, why: bi('До этого правило находится в состоянии pending, и короткий всплеск не превращается в оповещение.', 'Until then the rule is pending, and a short spike does not turn into an alert.') },
      { id: 'view', text: bi('наблюдатель тенанта читает журналы на странице Logs консоли', 'a viewer of the tenant reads logs on the console’s Logs page'), correct: true, why: bi('Прокси наблюдаемости пускает уровень `view` и выше.', 'The observability proxy admits the level `view` and above.') },
      { id: 'kubectl', text: bi('суперадминистратор тенанта читает журнал пода командой `kubectl logs`', 'a super-administrator of the tenant reads a pod’s log with `kubectl logs`'), why: bi('Подресурс `pods/log` не дан ни одному уровню тенанта, включая `super-admin`.', 'The subresource `pods/log` is granted to no tenant level, `super-admin` included.') },
      { id: 'grafana', text: bi('оповещение срабатывает, когда линия на панели Grafana пересекает порог', 'an alert fires when a line on a Grafana dashboard crosses a threshold'), why: bi('Панели только рисуют метрики, а срабатывают правила, которые проверяет vmalert.', 'Dashboards only draw metrics, and the rules that vmalert evaluates are what fires.') },
    ],
    concepts: ['cozy.alert-rule', 'cozy.console-logs'],
  },
  mcq(
    'cozy.q.c1-m12f-revoked',
    bi(
      `Поды фронтенда в кластере \`front\` перестали подключаться к базе \`orders\`. Вы проверили объекты Credential тенанта и журнал фронтенда в кластере \`front\` и увидели вот что:\n\n\`\`\`\n${CRED_OUT}\n\`\`\`\n\nЧто нужно сделать, чтобы фронтенд снова подключился?`,
      `The frontend pods in cluster \`front\` stopped connecting to the database \`orders\`. This is what you saw:\n\n\`\`\`\n${CRED_OUT}\n\`\`\`\n\nWhat needs to be done for the frontend to connect again?`,
    ),
    options(
      [bi('получить новый пароль для `web` командой `mint`, записать его в Secret фронтенда и перезапустить Deployment `web`', 'issue a new password for `web`, write it into the frontend’s Secret and restart Deployment `web`'), bi('Пароль `web` отозван, поэтому база отклоняет его, и помочь может только новый пароль, который дойдёт до подов фронтенда.', 'The password of `web` is revoked, so the database refuses it, and only a new password that reaches the frontend pods can help.')],
      [bi('перезапустить базу `orders`, чтобы она забыла об отзыве', 'restart the database `orders` so that it forgets the revocation'), bi('Отзыв хранится в объекте Credential и в учётной записи пользователя, и перезапуск базы его не отменяет.', 'The revocation is kept in the Credential object and in the user’s account, and a restart of the database does not undo it.')],
      [bi('отозвать пароль `web` ещё раз', 'revoke the password of `web` once more'), bi('Отзыв не выдаёт нового пароля, он только запрещает старый.', 'A revoke issues no new password, it only forbids the old one.')],
      [bi('увеличить квоту тенанта, потому что подам фронтенда не хватает ресурсов', 'raise the tenant’s quota: the frontend pods lack resources'), bi('Поды работают и пишут журнал, а строка FATAL говорит об отказе в проверке пароля, а не о ресурсах.', 'The pods run and write their log, and the FATAL line is about a failed password check, not about resources.')],
    ),
    ['cozy.not-ready-causes', 'cozy.console-logs'],
  ),
];

export const m12Final = lesson({
  slug: 'm12-final',
  title: finalTitle(12),
  summary: bi('Тест модуля проверяет, как команда находит причину сбоя с правами тенанта: по условиям, событиям, квотам, Credential, оповещениям и журналам.', 'The module quiz checks how the team finds the cause of a failure with a tenant’s rights: from the conditions, the events, the quotas, the Credentials, the alerts and the logs.'),
  introduces: [],
  uses: ['cozy.tenant-dashboards', 'cozy.alert-rule', 'cozy.alerta', 'cozy.console-logs', 'cozy.not-ready-causes', 'cozy.app-diagnosis', 'cozy.hierarchical-quota'],
  minutes: 15,
  sources: src([S.monitoring, S.alerting, S.logs, S.events, S.credentials, S.postgresChart]),
  sections: [
    text(
      'recap',
      'В этом модуле команда научилась видеть, что происходит с её приложениями, и находить причину, когда они не работают. Метрики тенанта собирает агент платформы, а показывают панели Grafana и вкладка Metrics приложения в консоли. Правило оповещения срабатывает, когда его выражение остаётся истинным дольше `for`, и Alerta пересылает оповещение туда, где его увидит команда. Журналы подов команда читает не через `kubectl logs`, который в тенанте запрещён на любом уровне, а на странице Logs консоли, куда их приносит прокси наблюдаемости. Когда приложение не работает, причину ищут по порядку: условия, события вместе с событиями HelmRelease, поды, квота, Credential, мониторинг и журналы. Шесть типовых причин узнают по их следам, и квоту, место на томе, пароль и значения команда чинит сама, а хранилище и узлы — вместе с платформенной командой. В итоговом проекте курса вы соберёте сервис заказов целиком и разберёте сбой уже без подсказок.',
      'In this module the team learned to see what happens to its applications and to find the cause when they do not work. The platform’s agent collects the tenant’s metrics, and Grafana dashboards and an application’s Metrics tab in the console show them. An alert rule fires when its expression stays true longer than `for`, and Alerta forwards the alert to where the team will see it. The team reads the pods’ logs not with `kubectl logs`, which is forbidden in a tenant at any level, but on the console’s Logs page, where the observability proxy brings them. When an application does not work, the cause is searched for in order: the conditions, the events including the HelmRelease’s, the pods, the quota, the Credentials, the monitoring and the logs. The six typical causes are recognised by their traces, and the team fixes the quota, the volume space, the password and the values itself, and the storage and the nodes together with the platform team. In the course’s capstone you will build the whole order service and sort out a failure with no hints at all.',
      'review',
    ),
    moduleQuiz(12, M12_FINAL_QUIZ.map((q) => q.id)),
  ],
});
