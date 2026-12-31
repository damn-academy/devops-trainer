// Module 7, the final lesson: a recap and the module test. Outputs and rule
// texts: stand-c2-2026-12-24/11-platform-alerts.txt; packages/system/
// monitoring-agents/alerts/ and values.yaml; packages/extra/monitoring/
// values.yaml of v1.8.0. NIGHT: the HelmReleases that depend on
// cozy-keycloak/keycloak directly are keycloak-configure, keycloak-operator
// and application-definition-crd (stand-c2-2026-12-24/06-package-dependencies.txt:99–106);
// the traces question follows packages/apps/tenant/values.yaml:16–17 and
// packages/extra/monitoring/values.yaml:127–131.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from '../shared';
import { HEALTH } from '../sources-health';

/** Golden 11 grouped list, the lines the question needs, plus three new alerts of the night. */
const NIGHT = `    209 HelmReleaseSuspended	warning	firing
      7 KubeNamespaceStuckTerminating	warning	firing
      5 HelmReleaseNotReady	major	firing
      1 Watchdog	major	firing
# new since 03:00 UTC
03:12:00  HelmReleaseNotReady  major  cozy-keycloak/keycloak
03:15:04  HelmReleaseNotReady  major  cozy-keycloak/keycloak-configure
03:16:12  HelmReleaseNotReady  major  cozy-system/application-definition-crd`;

export const M7_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m7f-bug',
    kind: 'bugfind',
    prompt: bi('Этими значениями приложения Monitoring тенанта `tenant-root` команда хотела отправлять в ночной чат Telegram только важные оповещения, без предупреждений. Найдите строку с ошибкой.', 'With these values of the Monitoring application of the tenant `tenant-root`, the team wanted to send only important alerts to the night Telegram chat, without warnings. Find the line with the mistake.'),
    lang: 'yaml',
    code: `alerta:
  alerts:
    telegram:
      token: "<bot token>"
      chatID: "-1001234567890"
      disabledSeverity: ["critical", "major"]`,
    bug: [6],
    why: {
      6: bi('В `disabledSeverity` перечисляют важности, которые в чат не попадают. Здесь отключены как раз важные оповещения, а нужно отключить `warning` и `informational`.', '`disabledSeverity` lists the severities kept out of the chat. Here the important alerts are the ones switched off, while `warning` and `informational` should be.'),
      4: bi('Токен бота задаётся строкой, и это поле на месте.', 'The bot token is set as a string, and this field is right.'),
      5: bi('Идентификатор чата группы в Telegram отрицательный, и строка верна.', 'A Telegram group chat ID is negative, and the line is right.'),
    },
    concepts: ['cozy.alerta', 'cozy.alert-background'],
  },
  mcq(
    'cozy.q.c2-m7f-night',
    bi(`Дежурный открыл Alerta платформы в 03:20 UTC и видит вот что. С чего он начнёт?\n\n\`\`\`\n${NIGHT}\n\`\`\``, `The on-call operator opened the platform’s Alerta at 03:20 UTC and sees this. Where do they start?\n\n\`\`\`\n${NIGHT}\n\`\`\``),
    options(
      [bi('С HelmRelease `keycloak`, потому что два других зависят от него и, скорее всего, ждут его', 'With the HelmRelease `keycloak`: the other two depend on it and are most likely waiting for it'), bi('Корень ищут по слою, а не по времени: `keycloak-configure` и `application-definition-crd` зависят от `keycloak` по цепочке dependsOn, как в первом модуле, поэтому причиной будет тот HelmRelease, которого ждут. То, что `keycloak` первым перестал быть готовым, лишь подтверждает это, а сообщения двух других HelmRelease покажут, ждут ли они зависимость. Фон из 209 предупреждений и старые строки к ночному сбою не относятся.', 'The root is found by layer, not by time: `keycloak-configure` and `application-definition-crd` depend on `keycloak` through the dependsOn chain, as in the first module, so the cause is the HelmRelease they wait for. That `keycloak` went not ready first only confirms this, and the messages of the other two HelmReleases show whether they wait for a dependency. The background of 209 warnings and the old lines have nothing to do with the night’s failure.')],
      [bi('С двухсот девяти `HelmReleaseSuspended`, потому что их больше всего', 'With the two hundred and nine `HelmReleaseSuspended`: there are more of them than of anything else'), bi('Это фон, который горел и днём. Число строк не говорит о срочности.', 'This is background that was firing during the day as well. The number of lines says nothing about urgency.')],
      [bi('С `Watchdog`, потому что у него важность major и он горит дольше всех остальных оповещений', 'With `Watchdog`: its severity is major and it has been firing longer than any other alert on the platform'), bi('`Watchdog` горит всегда и доказывает, что оповещения доходят.', '`Watchdog` always fires and proves that alerts get through.')],
    ),
    ['cozy.alert-background', 'cozy.root-alert'],
  ),
  {
    id: 'cozy.q.c2-m7f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги ночного разбора шторма оповещений.', 'Put the steps of working a night alert storm in order.'),
    steps: [
      { id: 'bg', text: bi('отделить фон от оповещений, которые начались ночью', 'tell the background apart from the alerts that started at night') },
      { id: 'group', text: bi('разложить новые оповещения по причинам', 'sort the new alerts by cause') },
      { id: 'root', text: bi('найти в каждой причине корневое оповещение и место причины', 'find the root alert and the place of each cause') },
      { id: 'act', text: bi('починить причину самому или передать администратору платформы, следствия закрыть', 'fix the cause yourself or hand it to the platform administrator, close the consequences') },
      { id: 'log', text: bi('записать причины и действия в журнал дежурства', 'write the causes and actions to the shift log') },
    ],
    explain: bi('Действия назначают только после того, как понятно, сколько за штормом причин: иначе работа уходит на следствия.', 'Actions are given only once it is clear how many causes lie behind the storm: otherwise the work is spent on consequences.'),
    concepts: ['cozy.root-alert', 'cozy.alert-background'],
  },
  {
    id: 'cozy.q.c2-m7f-match',
    kind: 'match',
    prompt: bi('Сопоставьте вопрос оператора платформы с местом платформы, где на него отвечают.', 'Match each of the platform operator’s questions with the place in the platform that answers it.'),
    pairs: [
      { id: 'logs', left: bi('почему HelmRelease не установился', 'why a HelmRelease failed to install'), right: bi('журнал `helm-controller` в VictoriaLogs `tenant-root`', 'the `helm-controller` log in VictoriaLogs of `tenant-root`') },
      { id: 'rules', left: bi('какие правила оповещения поставляет платформа', 'which alert rules the platform ships'), right: bi('объекты VMRule, в основном в `cozy-monitoring` (`kubectl get vmrules -A`)', 'the VMRule objects, mostly in `cozy-monitoring` (`kubectl get vmrules -A`)') },
      { id: 'dash', left: bi('хватает ли узлам памяти', 'whether the nodes have enough memory'), right: bi('панель `main/capacity-planning`', 'the `main/capacity-planning` dashboard') },
      { id: 'chan', left: bi('куда уходят оповещения платформы', 'where the platform’s alerts go'), right: bi('раздел `alerta.alerts` приложения Monitoring', 'the `alerta.alerts` section of the Monitoring application') },
    ],
    explain: bi('Панели, правила, журналы и каналы оповещений платформы находятся в тенанте `tenant-root` и в `cozy-monitoring`.', 'The platform’s dashboards, rules, logs and alert channels live in the tenant `tenant-root` and in `cozy-monitoring`.'),
    concepts: ['cozy.platform-logs', 'cozy.vmrule', 'cozy.infra-dashboards'],
  },
  {
    id: 'cozy.q.c2-m7f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите запрос LogsQL, который покажет события Kubernetes в пространстве имён `cozy-keycloak` за последние шесть часов.', 'Complete the LogsQL query that shows the Kubernetes events in the namespace `cozy-keycloak` for the last six hours.'),
    template: '_time:6h log_source:___ metadata_namespace:cozy-keycloak',
    answers: ['kube_events'],
    misconceptions: [
      { match: 'container_log', why: bi('`container_log` — это строки контейнеров, а события fluent-bit помечает как `kube_events`.', '`container_log` marks container lines, while fluent-bit marks events as `kube_events`.') },
      { match: 'audit_log', why: bi('Поток `audit_log` содержит журнал аудита API-сервера, а события fluent-bit помечает иначе.', '`audit_log` is the API server’s audit log, not events.') },
      // p35 Рафаэль: `events` and its look-alikes find nothing, because LogsQL compares a stream field with the exact value.
      { match: '^(log_source:)?(k8s[-_]?|kube-|kubernetes[-_]?)?events?$', why: bi('Значение поля потока LogsQL сравнивает целиком, поэтому похожее слово не найдёт ни одной строки. События fluent-bit помечает значением `kube_events`.', 'LogsQL compares the value of a stream field as a whole, so a similar word finds no line at all. fluent-bit marks events with the value `kube_events`.') },
    ],
    explain: bi('Поле `log_source` fluent-bit добавляет ко всем трём потокам: строки контейнеров получают значение `container_log`, события Kubernetes значение `kube_events`, а журнал аудита API-сервера значение `audit_log` (пакет `monitoring-agents`, `values.yaml`).', 'fluent-bit adds the `log_source` field to all three streams: container lines get the value `container_log`, Kubernetes events the value `kube_events`, and the API server’s audit log the value `audit_log` (the `monitoring-agents` package, `values.yaml`).'),
    concepts: ['cozy.platform-logs'],
  },
  {
    id: 'cozy.q.c2-m7f-signs',
    kind: 'multi',
    prompt: bi('Какие утверждения о здоровье платформы на Cozystack 1.8.0 верны?', 'Which statements about platform health on Cozystack 1.8.0 are true?'),
    options: [
      { id: 'infra', text: bi('панели инфраструктуры есть только в Grafana тенанта `tenant-root`', 'infrastructure dashboards exist only in the Grafana of the tenant `tenant-root`'), correct: true, why: bi('Пакет `monitoring` раздаёт список `dashboards-infra.list` только корневому тенанту и `cozy-monitoring`.', 'The `monitoring` package hands the `dashboards-infra.list` list only to the root tenant and `cozy-monitoring`.') },
      { id: 'for', text: bi('правило `HelmReleaseNotReady` срабатывает через пять минут, хотя его описание говорит о пятнадцати', 'the `HelmReleaseNotReady` rule fires after five minutes, although its description speaks of fifteen'), correct: true, why: bi('У правила `for: 5m`, а текст описания с ним расходится.', 'The rule has `for: 5m`, and its description text disagrees with it.') },
      { id: 'drop', text: bi('без мониторинга корневого тенанта журналы платформы теряются', 'without the root tenant’s monitoring the platform’s logs are lost'), correct: true, why: bi('Адрес `vlinsert-generic`, куда пишет fluent-bit, тогда никуда не ведёт.', 'The `vlinsert-generic` address fluent-bit writes to then leads nowhere.') },
      { id: 'suspended', text: bi('`HelmReleaseSuspended` означает, что приложение клиента не работает', '`HelmReleaseSuspended` means the customer’s application is down'), why: bi('Приостановленный HelmRelease Flux перестаёт сводить, а приложение продолжает работать.', 'Flux stops reconciling a suspended HelmRelease, while the application keeps running.') },
      { id: 'watchdog', text: bi('`Watchdog` горит, когда мониторинг сломан', '`Watchdog` fires when monitoring is broken'), why: bi('Он горит всегда как сердцебиение, а тревожное оповещение Alerta создаёт, когда сердцебиение пропадает: на платформе Cozystack 1.8.0 оповещение `HeartbeatFail` с важностью major появилось примерно через шесть минут после последнего `Watchdog`.', 'It always fires, like a heartbeat, and Alerta raises the alarm when the heartbeat goes missing: on Cozystack 1.8.0 a major `HeartbeatFail` alert opened about six minutes after the last `Watchdog`.') },
    ],
    concepts: ['cozy.infra-dashboards', 'cozy.vmrule', 'cozy.platform-logs', 'cozy.alert-background'],
  },
  mcq(
    'cozy.q.c2-m7f-traces',
    bi('Nordline попросил собирать трассы его приложений в общем хранилище платформы. Оператор платформы включил у тенанта Nordline `tracingCentral`, и после этого Monitoring Nordline перестал устанавливаться. Что проверить первым?', 'Nordline asked to gather its applications’ traces in the platform’s shared store. The platform operator turned on `tracingCentral` for Nordline’s tenant, and after that Nordline’s Monitoring stopped installing. What do you check first?'),
    options(
      [bi('Monitoring тенанта `tenant-root`: включён ли в нём `tracingCentralHost` и есть ли хранилище `generic` в режиме `cluster`', 'The Monitoring of `tenant-root`: whether `tracingCentralHost` is on and a store `generic` runs in `cluster` mode'), bi('Общее хранилище трасс находится в корневом тенанте, и пока корень его не принимает, Helm не может собрать шаблоны Monitoring клиента, и приложение не устанавливается.', 'The shared trace store lives in the root tenant, and until the root accepts it, the templates of the customer’s Monitoring refuse to render, and the application does not install.')],
      [bi('Сервис `otel-traces` в пространстве имён Nordline: создан ли он и принимает ли трассы приложений', 'The service `otel-traces` in Nordline’s namespace: whether it exists and accepts the applications’ traces'), bi('Сервис сборщика появится, когда Monitoring установится, а установку останавливает проверка настроек корня.', 'The collector’s service appears once Monitoring installs, and the check of the root’s settings stops the installation.')],
      [bi('Права приложений Nordline на запись в VictoriaTraces: разрешено ли им отправлять трассы в общее хранилище', 'The permissions of Nordline’s applications to write to VictoriaTraces: whether they may send traces to the shared store'), bi('Приложения пишут в сборщик своего тенанта, а сбой установки говорит о настройке, а не о правах приложений.', 'Applications write to their tenant’s collector, and an installation failure points to a setting, not to the applications’ permissions.')],
    ),
    ['cozy.platform-logs'],
  ),
];

export const m7Final: Lesson = {
  id: `${BLOCK}.m7-final`,
  block: BLOCK,
  title: finalTitle(7),
  summary: bi('Тест модуля проверяет, как оператор платформы читает панели инфраструктуры, отделяет фон от нового сбоя, находит корневое оповещение, выбирает действие и ищет журналы компонентов платформы.', 'The module quiz checks how the platform operator reads the infrastructure dashboards, tells the background apart from a new failure, finds the root alert, picks an action and searches the logs of platform components.'),
  introduces: [],
  uses: ['cozy.infra-dashboards', 'cozy.vmrule', 'cozy.alert-background', 'cozy.root-alert', 'cozy.platform-logs', 'cozy.alerta'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.dashboardsInfra, HEALTH.alerts, HEALTH.agentsValues, HEALTH.monitoringValues]),
  sections: [
    text(
      'recap',
      'В этом модуле вы следили за здоровьем самой платформы. Каждое утро панели инфраструктуры тенанта `tenant-root` показывают готовность HelmRelease, control plane, узлы и ёмкость, хранилище и сеть. Ночью о сбое сообщают оповещения из объектов VMRule, и дежурный отделяет фон долго работающей платформы от нового, раскладывает новое по причинам, находит корневое оповещение и решает, чинить самому или передать администратору платформы. Подробности сбоя лежат в журналах платформы в VictoriaLogs корневого тенанта.',
      'In this module you watched the health of the platform itself. Every morning the infrastructure dashboards of the tenant `tenant-root` show HelmRelease readiness, the control plane, nodes and capacity, storage and the network. At night, alerts from VMRule objects report failures, and the on-call operator tells the background of a long-running platform apart from what is new, sorts the new alerts by cause, finds the root alert and decides whether to fix the cause themselves or hand it to the platform administrator. The details of a failure lie in the platform’s logs in the root tenant’s VictoriaLogs.',
      'review',
    ),
    moduleQuiz(7, M7_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, откройте Alerta своей платформы. Сколько строк в ней фон, и знает ли команда, какие из них можно не читать ночью? Что приходит в ночной чат дежурного? В следующем модуле вы посмотрите на панель ёмкости внимательнее и научитесь решать, хватит ли платформе места для нового клиента.',
      'Before you go on, open the Alerta of your own platform. How many of its lines are background, and does the team know which of them can be left unread at night? What reaches the on-call night chat? In the next module you will look at the capacity dashboard more closely and learn to decide whether the platform has room for a new customer.',
      'review',
    ),
  ],
};
