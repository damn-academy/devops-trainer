// Module 7, lesson 2 «Правила и оповещения платформы». The VMRule list and
// the grouped alert list are golden stand-c2-2026-12-24/11 (134-day-old
// platform, read-only; other tenants' namespaces left out by the recording).
// Rule texts and `for` times: packages/system/monitoring-agents/alerts/
// flux.yaml:9–18 (HelmReleaseNotReady, major, for 5m, description says 15
// minutes) and :64–73 (HelmReleaseSuspended, warning), general.rules.yaml
// (TargetDown 10m, Watchdog), kubeovn-plunger.yaml:10 (OVNMemberNotConnected
// 2m), namespace-deletion.yaml:10 (30m). Channels: packages/extra/monitoring/
// values.yaml alerta.alerts.telegram/slack/email. The split «fix yourself /
// escalate / consequence» is the course's method (C2-DESIGN «Здоровье
// платформы»), not a platform feature.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const ALERTS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m7-alerts-bg',
    bi('Ночью в Alerta платформы горит 209 предупреждений `HelmReleaseSuspended`, и почти все они касаются HelmRelease внутри тенантов. Что с ними делает дежурный?', 'At night the platform’s Alerta shows 209 `HelmReleaseSuspended` warnings, almost all of them about HelmReleases inside tenants. What does the on-call operator do with them?'),
    options(
      [bi('Откладывает как фон и разбирает днём', 'Sets them aside as background and sorts them out by day'), bi('Приостановленный HelmRelease ничего не ломает прямо сейчас, потому что Flux всего лишь перестаёт сводить его с желаемым состоянием. На долго работающей платформе такие предупреждения копятся неделями, и ночью их отделяют от новых оповещений.', 'A suspended HelmRelease breaks nothing right now: Flux simply does not reconcile it. On a long-running platform such warnings pile up for weeks, and at night they are told apart from new alerts.')],
      [bi('Снимает приостановку со всех 209 HelmRelease сразу', 'Resumes all 209 HelmReleases right away'), bi('HelmRelease приостанавливают намеренно, часто сами клиенты или платформа при удалении. Массовое возобновление ночью может применить старые настройки к работающим приложениям.', 'HelmReleases are suspended on purpose, often by the customers themselves or by the platform during deletion. Resuming them all at night may apply old settings to running applications.')],
      [bi('Эскалирует их дежурному администратору серверов', 'Escalates them to the server administrator on duty'), bi('HelmRelease — объект платформы, и к серверам он отношения не имеет.', 'A HelmRelease is a platform object and has nothing to do with the servers.')],
    ),
    ['cozy.alert-background'],
  ),
  mcq(
    'cozy.q.c2-m7-alerts-root',
    bi('За пять минут пришли `OVNMemberNotConnected` с адресом `10.0.0.13`, затем три `etcdMembersDown` и восемь `TargetDown` по разным заданиям. Какое из них корневое?', 'Within five minutes came `OVNMemberNotConnected` with the address `10.0.0.13`, then three `etcdMembersDown` and eight `TargetDown` for different jobs. Which one is the root?'),
    options(
      [bi('`OVNMemberNotConnected`, потому что оно пришло первым и называет адрес узла', '`OVNMemberNotConnected`: it came first and names a node’s address'), bi('У правила `for: 2m`, поэтому оно срабатывает раньше остальных, а адрес указывает на узел. `TargetDown` с `for: 10m` и `etcdMembersDown` — следствия того, что узел пропал из сети.', 'The rule has `for: 2m`, so it fires before the others, and the address points to a node. `TargetDown` with `for: 10m` and `etcdMembersDown` are consequences of the node dropping off the network.')],
      [bi('`etcdMembersDown`, потому что без etcd не работает control plane и всё остальное', '`etcdMembersDown`: without etcd the control plane and everything else stop working'), bi('etcd в трёх тенантах сразу не падает по своей причине: общая у них только сеть, а сеть указывает на один узел.', 'etcd in three tenants does not fail at once for its own reasons: all they share is the network, and the network points to one node.')],
      [bi('`TargetDown`, потому что таких оповещений больше всего', '`TargetDown`: there are the most of them'), bi('Число оповещений говорит о размере последствий, а не о причине. Восемь заданий по одной шестой целей — это один узел из шести.', 'The number of alerts tells the size of the consequences, not the cause. Eight jobs each missing one sixth of their targets are one node out of six.')],
    ),
    ['cozy.root-alert'],
  ),
  {
    id: 'cozy.q.c2-m7-alerts-match',
    kind: 'match',
    prompt: bi('Сопоставьте оповещение с действием дежурного оператора платформы.', 'Match each alert with the action of the platform’s on-call operator.'),
    pairs: [
      { id: 'hr', left: bi('`HelmReleaseNotReady` пакета платформы с собственной ошибкой установки', '`HelmReleaseNotReady` of a platform package with its own install error'), right: bi('починить самому', 'fix it yourself') },
      { id: 'ovn', left: bi('`OVNMemberNotConnected` с адресом узла', '`OVNMemberNotConnected` with a node’s address'), right: bi('эскалировать администратору серверов', 'escalate to the server administrator') },
      { id: 'dep', left: bi('`HelmReleaseNotReady` с сообщением «dependency … is not ready»', '`HelmReleaseNotReady` with the message «dependency … is not ready»'), right: bi('закрыть как следствие', 'close as a consequence') },
      { id: 'wd', left: bi('`Watchdog`', '`Watchdog`'), right: bi('оставить гореть', 'leave it firing') },
    ],
    explain: bi('Пакет платформы — работа оператора, узел и его сеть — администратора серверов, ожидание зависимости проходит само, а `Watchdog` горит всегда и доказывает, что оповещения доходят.', 'A platform package is the operator’s work, a node and its network are the server administrator’s, a wait for a dependency passes by itself, and `Watchdog` always fires and proves that alerts get through.'),
    concepts: ['cozy.root-alert', 'cozy.vmrule'],
  },
];

/** stand-c2-2026-12-24/11: VMRule objects of the platform, shortened in the middle. */
const VMRULES = `$ kubectl get vmrules -A --no-headers | awk '{print $1"/"$2}'
cozy-goldpinger/goldpinger
cozy-kubevirt-cdi/prometheus-cdi-rules
cozy-kubevirt/vm-not-running-alert
cozy-linstor/piraeus-datastore
cozy-monitoring/alerts-cozystack-credentials
cozy-monitoring/alerts-etcd
cozy-monitoring/alerts-flux-resources
cozy-monitoring/alerts-general.rules
…
cozy-monitoring/alerts-kubeovn-plunger
cozy-monitoring/alerts-kubernetes-apps
cozy-monitoring/alerts-kubernetes-resources
…
cozy-monitoring/alerts-namespace-deletion
cozy-monitoring/alerts-node-exporter
…
cozy-monitoring/alerts-workload-placement
…
cozy-postgres-operator/cnpg-default-alerts
tenant-root/etcd-rules
tenant-root/seaweedfs-system-alerts`;

/** stand-c2-2026-12-24/11: the alert list of a 134-day-old platform, the top of it. */
const STORMLESS = `$ kubectl get --raw /api/v1/namespaces/tenant-root/services/vmalert-vmalert-shortterm:8080/proxy/api/v1/alerts | jq -r '.data.alerts[] | "\\(.labels.alertname)\\t\\(.labels.severity)\\t\\(.state)"' | sort | uniq -c | sort -rn
    209 HelmReleaseSuspended	warning	firing
     10 KubeContainerWaiting	warning	firing
      7 KubeNamespaceStuckTerminating	warning	firing
      6 KubeJobFailed	warning	firing
      5 KubePodNotReady	warning	firing
      5 HelmReleaseNotReady	major	firing
      4 CPUThrottlingHigh	informational	pending
      3 linstorStoragePoolAtCapacity	warning	firing
…
      1 Watchdog	major	firing
…
      1 CredentialsMigrationIncomplete	warning	firing`;

/** packages/system/monitoring-agents/alerts/flux.yaml:9–18 of v1.8.0. */
const RULE = `- alert: HelmReleaseNotReady
  expr: gotk_resource_info{customresource_kind="HelmRelease", ready!="True"} > 0
  for: 5m
  labels:
    severity: major
    service: fluxcd
    exported_instance: '{{ $labels.exported_namespace }}/{{ $labels.name }}'
  annotations:
    summary: "HelmRelease {{ $labels.name }} in namespace {{ $labels.exported_namespace }} is not ready"
    description: "HelmRelease {{ $labels.name }} in namespace {{ $labels.exported_namespace }} is in an unready state for more than 15 minutes."`;

/** packages/extra/monitoring/values.yaml of v1.8.0: alert channels of the Monitoring application. */
const CHANNELS = `alerta:
  alerts:
    telegram:
      token: ""
      chatID: ""
      disabledSeverity: []
    slack:
      url: ""
      disabledSeverity: []
    email:
      to: ""
      from: ""
      smarthost: ""`;

export const platformAlerts: Lesson = {
  id: `${BLOCK}.platform-alerts`,
  block: BLOCK,
  title: bi('Правила и оповещения платформы', 'The platform’s rules and alerts'),
  summary: bi(
    'Платформа приносит около пятидесяти объектов VMRule, и их оповещения приходят в Alerta тенанта `tenant-root`. Урок показывает, как выглядит список оповещений долго работающей платформы, чем фон отличается от нового сбоя, как найти корневое оповещение и как решить, чинить причину самому или передать её администратору серверов.',
    'The platform brings about fifty VMRule objects, and their alerts arrive in the Alerta of the tenant `tenant-root`. The lesson shows what the alert list of a long-running platform looks like, how the background differs from a new failure, how to find the root alert and how to decide whether to fix the cause yourself or hand it to the server administrator.',
  ),
  introduces: ['cozy.vmrule', 'cozy.alert-background', 'cozy.root-alert'],
  uses: ['cozy.alert-rule', 'cozy.alerta', 'cozy.infra-dashboards', 'cozy.package-helmrelease', 'cozy.dependencies-not-ready', 'k8s.helm-release', 'k8s.node'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.alerts, HEALTH.fluxAlerts, HEALTH.generalAlerts, HEALTH.ovnAlerts, HEALTH.nsAlerts, HEALTH.monitoringValues, HEALTH.vmalertDocs, HEALTH.alertaDocs, HEALTH.sreAlerting]),
  sections: [
    text(
      'hook',
      'Панели показывают состояние платформы тому, кто на них смотрит, а ночью на них никто не смотрит. Ночью о сбое сообщают оповещения, и дежурный, который открыл Alerta и увидел почти триста горящих строк, должен за несколько минут понять, что из них новое, сколько за новым причин и что с каждой делать.',
      'Dashboards show the state of the platform to whoever looks at them, and at night nobody does. At night failures are reported by alerts, and an on-call operator who opens Alerta and sees almost three hundred firing lines has to work out within minutes what is new among them, how many causes stand behind the new lines and what to do with each.',
      'hook',
    ),
    text(
      'rules',
      `В курсе «Cozystack для команд приложений» вы видели [[cozy.alert-rule|правило оповещения]] и [[cozy.alerta|Alerta]] тенанта ([урок «Метрики и панели тенанта»](${c1Link('metrics-dashboards')})). Правила самой платформы лежат в объектах [[cozy.vmrule|VMRule]]: пакет \`monitoring-agents\` превращает в них файлы своего каталога \`alerts/\`, а vmalert тенанта \`tenant-root\` вычисляет их и отправляет сработавшие оповещения в Alerta платформы. Эталонная запись с кластера воркшопов, которому было 134 дня, показывает около пятидесяти таких объектов:`,
      `In the course Cozystack for Application Teams you saw an [[cozy.alert-rule|alert rule]] and a tenant’s [[cozy.alerta|Alerta]] ([lesson «The tenant’s metrics and dashboards»](${c1Link('metrics-dashboards')})). The rules of the platform itself live in [[cozy.vmrule|VMRule]] objects: the \`monitoring-agents\` package turns the files of its \`alerts/\` directory into them, and the vmalert of the tenant \`tenant-root\` evaluates them and sends the alerts that fired to the platform’s Alerta. A reference recording from the workshop cluster, which was 134 days old, shows about fifty such objects:`,
    ),
    figure('rules-out', VMRULES),
    text(
      'own',
      'Большая часть этих правил — общие правила Kubernetes о подах, узлах и квотах. Своих правил у Cozystack несколько: `alerts-flux-resources` следит за HelmRelease и источниками Flux, `alerts-namespace-deletion` — за пространствами имён, которые застряли в удалении, `alerts-workload-placement` — за репликами на одном узле, а `alerts-kubeovn-plunger` — за кворумом OVN, через который работает сеть машин. Вот правило о неготовом HelmRelease целиком:',
      'Most of these rules are general Kubernetes rules about pods, nodes and quotas. Cozystack’s own rules are few: `alerts-flux-resources` watches HelmReleases and Flux sources, `alerts-namespace-deletion` watches namespaces stuck in deletion, `alerts-workload-placement` watches replicas on one node, and `alerts-kubeovn-plunger` watches the OVN quorum through which the machines’ network works. Here is the rule about a HelmRelease that is not ready, in full:',
    ),
    figure('rule-out', RULE),
    text(
      'rule-read',
      'Правило срабатывает, когда HelmRelease не готов дольше пяти минут, хотя его описание говорит о пятнадцати: текст оповещения не всегда совпадает с правилом, и время начала надёжнее брать из самого оповещения. Метка `severity: major` отличает его от предупреждений `warning`, а `exported_instance` называет пространство имён и имя HelmRelease, по которым оповещение находят в кластере.',
      'The rule fires when a HelmRelease has not been ready for longer than five minutes, although its description speaks of fifteen: the alert text does not always match the rule, and the start time is better taken from the alert itself. The label `severity: major` sets it apart from `warning` alerts, and `exported_instance` names the namespace and name of the HelmRelease by which the alert is found in the cluster.',
    ),
    text(
      'background',
      'На том же кластере список горящих оповещений выглядел так. Его сгруппировали по правилу, важности и состоянию, а пространства имён чужих тенантов в записи опустили:',
      'On the same cluster the list of firing alerts looked like this. It was grouped by rule, severity and state, and the namespaces of other tenants were left out of the recording:',
    ),
    figure('background-out', STORMLESS),
    text(
      'background-read',
      'Двести девять строк из двухсот семидесяти восьми — `HelmReleaseSuspended`, и 207 из них касаются HelmRelease внутри тенантов: дополнений их кластеров Kubernetes и служебных релизов бакетов. Это [[cozy.alert-background|фон оповещений]]: приостановленный HelmRelease ничего не ломает прямо сейчас, а предупреждения о нём копятся неделями. Туда же относится `Watchdog`, который горит всегда и доказывает, что оповещения доходят до Alerta. Фон разбирают днём, а ночью отделяют от нового по времени начала: всё, что горело до полуночи, к ночному сбою не относится.',
      'Two hundred and nine lines out of two hundred and seventy-eight are `HelmReleaseSuspended`, and 207 of them concern HelmReleases inside tenants: the add-ons of their Kubernetes clusters and the system releases of buckets. This is the [[cozy.alert-background|alert background]]: a suspended HelmRelease breaks nothing right now, while the warnings about it pile up for weeks. `Watchdog` belongs to it as well, firing always and proving that alerts reach Alerta. The background is worked during the day, and at night it is told apart from what is new by the start time: everything that was firing before midnight has nothing to do with the night’s failure.',
    ),
    quiz('check-bg', 'cozy.q.c2-m7-alerts-bg'),
    text(
      'root',
      'Новые оповещения редко приходят по одному. Когда узел пропадает из сети, первым срабатывает правило с самым коротким `for`: `OVNMemberNotConnected` ждёт две минуты и называет адрес узла. Через несколько минут перестают отвечать etcd в тенантах, у которых на этом узле была реплика, а через десять минут `TargetDown` сообщает по каждому заданию сбора метрик, что одна шестая его целей не отвечает. Из двадцати оповещений [[cozy.root-alert|корневое]] одно: оно пришло раньше других и называет саму причину, а остальные — следствия.',
      'New alerts seldom come one at a time. When a node drops off the network, the rule with the shortest `for` fires first: `OVNMemberNotConnected` waits two minutes and names the node’s address. A few minutes later etcd stops answering in the tenants that had a replica on that node, and after ten minutes `TargetDown` reports for every metrics job that one sixth of its targets do not answer. Out of twenty alerts one is the [[cozy.root-alert|root]]: it came before the others and names the cause itself, while the rest are consequences.',
    ),
    quiz('check-root', 'cozy.q.c2-m7-alerts-root'),
    text(
      'action',
      'Для каждой причины дежурный выбирает одно из трёх действий. Причину на уровне платформы, будь то пакет, HelmRelease или объект в пространстве имён, оператор чинит сам, как в первом модуле. Причину ниже платформы, в узле или его сети, он передаёт администратору серверов: называет узел, время начала и оповещения, которые на него указывают. Оповещения-следствия закрывают, когда причина устранена, и отдельных действий они не требуют. HelmRelease, который ждёт неготовую зависимость, — тоже следствие, а не причина.',
      'For every cause the on-call operator picks one of three actions. A cause at the platform level, be it a package, a HelmRelease or an object in a namespace, the operator fixes personally, as in the first module. A cause below the platform, in a node or its network, the operator hands to the server administrator, naming the node, the start time and the alerts that point to it. Consequence alerts are closed once the cause is removed, and they need no actions of their own. A HelmRelease waiting for a dependency that is not ready is a consequence as well, not a cause.',
    ),
    quiz('check-match', 'cozy.q.c2-m7-alerts-match'),
    text(
      'channels',
      'Куда оповещения уходят из Alerta платформы, задаётся в приложении Monitoring тенанта `tenant-root`, в разделе `alerta.alerts`. У Telegram это токен бота, идентификатор чата и список важностей, которые в чат не попадают, у Slack — адрес входящего вебхука, а у почты — получатель, отправитель и почтовый сервер:',
      'Where alerts go from the platform’s Alerta is set in the Monitoring application of the tenant `tenant-root`, in the section `alerta.alerts`. For Telegram this is the bot token, the chat ID and a list of severities that are kept out of the chat, for Slack the address of an incoming webhook, and for email the recipient, the sender and the mail server:',
    ),
    figure('channels-out', CHANNELS),
    text(
      'channels-read',
      'Если направить в чат дежурного всё подряд, двести девять предупреждений фона приучат команду не читать этот чат. Поэтому важности `warning` и `informational` для ночного чата обычно отключают в `disabledSeverity`, а предупреждения смотрят в самой Alerta днём.',
      'If everything is sent to the on-call chat, two hundred and nine background warnings teach the team not to read that chat. That is why the `warning` and `informational` severities are usually switched off for the night chat in `disabledSeverity`, and warnings are looked at in Alerta itself during the day.',
    ),
    summary(
      'Правила платформы лежат в объектах VMRule, их вычисляет vmalert тенанта `tenant-root`, а оповещения приходят в Alerta платформы и оттуда в Telegram, Slack или на почту. На долго работающей платформе список оповещений состоит в основном из фона, прежде всего из сотен `HelmReleaseSuspended`, и ночью фон отделяют от нового по времени начала. За многими новыми оповещениями обычно стоит одна причина: корневое оповещение пришло первым и называет её, а остальные — следствия. Причину на уровне платформы оператор чинит сам, причину в узле или его сети передаёт администратору серверов, а следствия закрывает.',
      'The platform’s rules live in VMRule objects, the vmalert of the tenant `tenant-root` evaluates them, and alerts arrive in the platform’s Alerta and go from there to Telegram, Slack or email. On a long-running platform the alert list consists mostly of background, above all hundreds of `HelmReleaseSuspended`, and at night the background is told apart from what is new by the start time. Many new alerts usually stand behind one cause: the root alert came first and names it, and the rest are consequences. A cause at the platform level the operator fixes personally, a cause in a node or its network goes to the server administrator, and the consequences are closed.',
    ),
  ],
};
