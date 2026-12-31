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
// Review round 29.12.2026: ovn_member_connected is written by kubeovn-plunger
// from each ovn-central pod's own report taken by exec, and a pod that does
// not answer is skipped (internal/controller/kubeovnplunger/kubeovn_plunger.go:84–110),
// so a node gone from the network gets OVNMemberMissingSelfReporter (for 10m,
// kubeovn-plunger.yaml:34–39) instead, and KubeNodeNotReady and
// KubeNodeUnreachable wait 15m (kubernetes-system-kubelet.yaml:10–35); the
// order of firing follows `for`, so «first is the root» is a heuristic and
// the subject (node, package, namespace) decides. Watchdog is a heartbeat
// (labels event: Heartbeat, timeout "300"; tests/watchdog_heartbeat_test.yaml)
// that Alerta raises an alarm for when it stops: the Cozystack Alerta image sets
// HEARTBEAT_SEVERITY=major (images/alerta/Containerfile:58), so the supervisord
// template of alerta/docker-alerta runs «alerta heartbeats --alert --severity
// major» every minute; Alertmanager resends the heartbeat every minute
// (templates/alerta/alerta.yaml:414–418). Recorded with the Cozystack Alerta
// image: a major HeartbeatFail «Heartbeat not received in 300 seconds» about six
// minutes after the last Watchdog (stand-c2-2026-12-30/10). Email goes from Alertmanager,
// not Alerta, only for alerts with notify_email="true" of the severities in
// alerta.alerts.email.severities (default critical and major) or named in
// alertnames (packages/system/monitoring/templates/alerta/alerta.yaml:10–11,
// 425–448).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const ALERTS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m7-alerts-bg',
    bi('Ночью в Alerta платформы горит 209 предупреждений `HelmReleaseSuspended`, и почти все они касаются HelmRelease внутри тенантов. Что с ними делает дежурный?', 'At night the platform’s Alerta shows 209 `HelmReleaseSuspended` warnings, almost all of them about HelmReleases inside tenants. What does the on-call operator do with them?'),
    options(
      [bi('Откладывает как фон и разбирает днём', 'Sets them aside as background and sorts them out during the day'), bi('Приостановленный HelmRelease ничего не ломает прямо сейчас, потому что Flux всего лишь перестаёт сводить его с желаемым состоянием. На долго работающей платформе такие предупреждения копятся неделями, и ночью их отделяют от новых оповещений.', 'A suspended HelmRelease breaks nothing right now: Flux only stops reconciling it. On a long-running platform such warnings pile up for weeks, and at night they are told apart from new alerts.')],
      [bi('Снимает приостановку со всех 209 HelmRelease сразу', 'Resumes all 209 HelmReleases right away'), bi('HelmRelease приостанавливают намеренно, часто сами клиенты или платформа при удалении. Массовое возобновление ночью может применить старые настройки к работающим приложениям.', 'HelmReleases are suspended on purpose, often by the customers themselves or by the platform during deletion. Resuming them all at night may apply old settings to running applications.')],
      [bi('Передаёт их дежурному администратору платформы', 'Hands them to the platform administrator on duty'), bi('HelmRelease — объект самой платформы, и к серверам, узлам и сети он отношения не имеет, поэтому разбирает его оператор платформы.', 'A HelmRelease is an object of the platform itself and has nothing to do with servers, nodes or the network, so the platform operator deals with it.')],
    ),
    ['cozy.alert-background'],
  ),
  mcq(
    'cozy.q.c2-m7-alerts-root',
    bi('За восемь минут пришли `OVNMemberNotConnected` с адресом `10.0.0.13`, затем `OVNMemberLagging` и `OVNConsensusSplitView` по обеим базам и три `etcdMembersDown`, и все они касаются участника кластера баз и реплик на узле с этим адресом. Какое из них корневое?', 'Within eight minutes, `OVNMemberNotConnected` arrives with the address `10.0.0.13`, then `OVNMemberLagging` and `OVNConsensusSplitView` for both databases and three `etcdMembersDown`, all of them about the database cluster member and the replicas on the node with that address. Which one is the root?'),
    options(
      [bi('`OVNMemberNotConnected`, потому что оно называет узел, на котором сходятся остальные оповещения', '`OVNMemberNotConnected`: it names the node on which the other alerts converge'), bi('Оповещение говорит о самом нижнем слое, об участнике кластера баз OVN на узле `10.0.0.13`, а `etcdMembersDown` и `OVNConsensusSplitView` — следствия на том же узле. То, что оно пришло первым, — лишь подсказка, потому что у правила `for: 2m`. Прежде чем передать узел администратору платформы, дежурный проверяет его командой `kubectl get nodes -o wide`.', 'The alert speaks of the lowest layer, a member of the OVN database cluster on the node `10.0.0.13`, while `etcdMembersDown` and `OVNConsensusSplitView` are consequences on the same node. That it came first is only a hint: the rule has `for: 2m`. Before handing the node to the platform administrator, the on-call operator checks it with `kubectl get nodes -o wide`.')],
      [bi('`etcdMembersDown`, потому что без etcd не работает control plane и всё остальное', '`etcdMembersDown`: without etcd the control plane and everything else stop working'), bi('Кластеры etcd трёх тенантов не могут отказать одновременно каждый по своей причине: общая у них только сеть, а сеть указывает на один узел.', 'The etcd clusters of three tenants cannot all fail at the same moment, each for its own reason: all they share is the network, and the network points to one node.')],
      [bi('`OVNConsensusSplitView`, потому что оно говорит обо всём кластере баз OVN', '`OVNConsensusSplitView`: it speaks of the whole OVN database cluster'), bi('Расхождение взглядов — следствие: большинство участников по-прежнему видит друг друга, а не согласен с ними участник на `10.0.0.13`, который потерял связь. Корень называет этого участника.', 'The split view is a consequence: the majority of the members still see each other, and the one that disagrees is the member on `10.0.0.13`, which lost its connection. The root names that member.')],
    ),
    ['cozy.root-alert'],
  ),
  {
    id: 'cozy.q.c2-m7-alerts-match',
    kind: 'match',
    prompt: bi('Сопоставьте оповещение с действием дежурного оператора платформы.', 'Match each alert with what the on-call platform operator does about it.'),
    pairs: [
      { id: 'hr', left: bi('`HelmReleaseNotReady` пакета платформы с собственной ошибкой установки', '`HelmReleaseNotReady` of a platform package with its own install error'), right: bi('починить самому', 'fix it yourself') },
      { id: 'ovn', left: bi('`OVNMemberNotConnected` с адресом узла', '`OVNMemberNotConnected` with a node’s address'), right: bi('передать администратору платформы', 'hand over to the platform administrator') },
      { id: 'dep', left: bi('`HelmReleaseNotReady` с сообщением «dependency … is not ready»', '`HelmReleaseNotReady` with the message `dependency … is not ready`'), right: bi('закрыть как следствие', 'close as a consequence') },
      { id: 'wd', left: bi('`Watchdog`', '`Watchdog`'), right: bi('оставить гореть', 'leave it firing') },
    ],
    explain: bi('Сломанный пакет оператор платформы чинит сам, а узел и его сеть передают администратору платформы. Ожидание зависимости проходит само, когда готова зависимость. `Watchdog` горит всегда и доказывает, что оповещения доходят, поэтому его оставляют гореть, а тревогу вызывает его исчезновение: примерно через шесть минут после последнего `Watchdog` Alerta открывает оповещение `HeartbeatFail` с важностью major.', 'The platform operator fixes a platform package, and a node and its network go to the platform administrator. A wait for a dependency clears by itself once the dependency is ready. `Watchdog` always fires and proves that alerts get through, so it is left firing: its disappearance is what raises the alarm, and about six minutes after the last `Watchdog` Alerta opens a major `HeartbeatFail` alert.'),
    concepts: ['cozy.root-alert', 'cozy.vmrule'],
  },
  mcq(
    'cozy.q.c2-m7-alerts-for',
    bi('HelmRelease `cozy-keycloak/keycloak` перестал быть готовым в 03:10. Когда по правилу выше загорится оповещение и как его найти в кластере?', 'The HelmRelease `cozy-keycloak/keycloak` stopped being ready at 03:10. When does the rule above fire an alert, and how do you find that alert in the cluster?'),
    options(
      [bi('Около 03:15, по метке `exported_instance=cozy-keycloak/keycloak`', 'At about 03:15, by the label `exported_instance=cozy-keycloak/keycloak`'), bi('Правило ждёт `for: 5m`, метка `severity: major` отличает оповещение от предупреждений `warning`, а `exported_instance` называет пространство имён и имя HelmRelease.', 'The rule waits `for: 5m`, the label `severity: major` sets the alert apart from `warning` ones, and `exported_instance` names the namespace and name of the HelmRelease.')],
      [bi('В 03:25, как пишет описание, по имени правила `HelmReleaseNotReady`', 'At 03:25, as the description says, by the rule’s name `HelmReleaseNotReady`'), bi('Описание говорит о пятнадцати минутах, но срабатывает правило по `for: 5m`. Текст оповещения не всегда совпадает с правилом, поэтому время начала берут из самого оповещения. По имени правила находятся все неготовые HelmRelease сразу, а один из них называет `exported_instance`.', 'The description speaks of fifteen minutes, but the rule fires after `for: 5m`. The alert text does not always match the rule, so the start time is taken from the alert itself. The rule’s name finds every HelmRelease that is not ready, while `exported_instance` names one of them.')],
      [bi('Сразу в 03:10, по метке `severity` со значением `major`', 'Right at 03:10, by the label `severity` with the value `major`'), bi('Пять минут, заданных в `for`, оповещение остаётся в состоянии `pending` и в Alerta не попадает. Метка `severity: major` есть и у других оповещений, а HelmRelease называет только `exported_instance`.', 'For the five minutes of `for` the alert stays in the `pending` state and does not reach Alerta. Other alerts carry `severity: major` too, and only `exported_instance` names the HelmRelease.')],
    ),
    ['cozy.vmrule', 'cozy.alert-rule'],
  ),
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
      smarthost: ""
      authUsername: ""
      repeatInterval: ""
      alertnames: []
      severities: []
      template: ""`;

export const platformAlerts: Lesson = {
  id: `${BLOCK}.platform-alerts`,
  block: BLOCK,
  title: bi('Правила и оповещения платформы', 'The platform’s rules and alerts'),
  summary: bi(
    'Платформа устанавливает около пятидесяти объектов VMRule, и их оповещения приходят в Alerta тенанта `tenant-root`. Урок показывает, как выглядит список оповещений долго работающей платформы, чем фон отличается от нового сбоя, как найти корневое оповещение и как решить, чинить причину самому или передать её администратору платформы.',
    'The platform installs about fifty VMRule objects, and their alerts arrive in the Alerta of the tenant `tenant-root`. The lesson shows what the alert list of a long-running platform looks like, how the background differs from a new failure, how to find the root alert and how to decide whether to fix the cause yourself or hand it to the platform administrator.',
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
      'Dashboards show the state of the platform to whoever looks at them, and at night nobody does. At night failures are reported by alerts, and an on-call operator who opens Alerta and sees almost three hundred firing lines has to work out within minutes what is new among them, how many causes lie behind the new lines and what to do with each.',
      'hook',
    ),
    text(
      'rules',
      `В курсе «Cozystack для команд приложений» вы видели [[cozy.alert-rule|правило оповещения]] и [[cozy.alerta|Alerta]] тенанта ([урок «Метрики и панели тенанта»](${c1Link('metrics-dashboards')})). Правила самой платформы лежат в объектах [[cozy.vmrule|VMRule]]: пакет \`monitoring-agents\` превращает в них файлы своего каталога \`alerts/\`, а vmalert тенанта \`tenant-root\` вычисляет их и отправляет сработавшие оповещения в Alerta платформы. На платформе Cozystack 1.8.0, которая к тому времени проработала 134\u00a0дня, таких объектов около пятидесяти:`,
      `In the course Cozystack for Application Teams you saw an [[cozy.alert-rule|alert rule]] and a tenant’s [[cozy.alerta|Alerta]] ([lesson “The tenant’s metrics and dashboards”](${c1Link('metrics-dashboards')})). The rules of the platform itself live in [[cozy.vmrule|VMRule]] objects: the \`monitoring-agents\` package turns the files of its \`alerts/\` directory into them, and the vmalert of the tenant \`tenant-root\` evaluates them and sends the alerts that fired to the platform’s Alerta. A Cozystack 1.8.0 platform that had run for 134 days by then had about fifty such objects:`,
    ),
    figure('rules-out', VMRULES),
    text(
      'own',
      'Большая часть этих правил — общие правила Kubernetes о подах, узлах и квотах. Своих правил у Cozystack несколько: `alerts-flux-resources` следит за HelmRelease и источниками Flux, `alerts-namespace-deletion` — за пространствами имён, которые застряли в удалении, `alerts-workload-placement` — за репликами на одном узле, а `alerts-kubeovn-plunger` — за кворумом OVN, через который работает сеть машин. Вот правило о неготовом HelmRelease целиком:',
      'Most of these rules are general Kubernetes rules about pods, nodes and quotas. Cozystack’s own rules are few: `alerts-flux-resources` watches HelmReleases and Flux sources, `alerts-namespace-deletion` watches namespaces stuck in deletion, `alerts-workload-placement` watches replicas on one node, and `alerts-kubeovn-plunger` watches the OVN quorum through which the machines’ network works. Here is the rule about a HelmRelease that is not ready, in full:',
    ),
    figure('rule-out', RULE),
    quiz('check-for', 'cozy.q.c2-m7-alerts-for'),
    text(
      'background',
      'На той же платформе список горящих оповещений выглядел так. Его сгруппировали по правилу, важности и состоянию, а пространства имён чужих тенантов в выводе опустили:',
      'On the same platform the list of firing alerts looked like this. It was grouped by rule, severity and state, and the namespaces of other tenants were left out of the output:',
    ),
    figure('background-out', STORMLESS),
    text(
      'background-read',
      'Двести девять строк из двухсот семидесяти восьми — `HelmReleaseSuspended`, и 207 из них касаются HelmRelease внутри тенантов: дополнений их кластеров Kubernetes и служебных релизов бакетов. Это [[cozy.alert-background|фон оповещений]]: приостановленный HelmRelease ничего не ломает прямо сейчас, а предупреждения о нём копятся неделями. Туда же относится `Watchdog`, который горит всегда и доказывает, что оповещения доходят до Alerta. Он работает как сердцебиение: если оно не приходило дольше пяти минут, Alerta при следующей ежеминутной проверке создаёт тревожное оповещение `HeartbeatFail` с важностью major. На платформе Cozystack 1.8.0 оно открылось примерно через шесть минут после последнего `Watchdog`. Такую аварию самого мониторинга разбирают первой, потому что, пока мониторинг не работает, остальные оповещения до Alerta не доходят. Ночью фон отделяют от нового по времени начала: то, что горело до полуночи, к ночному сбою обычно не относится. Старое оповещение о том же предмете, что и новые, о том же узле или пространстве имён, всё же проверяют, потому что заполняющийся с вечера том или отстающая реплика часто и становится причиной ночного сбоя. Днём фон не только разбирают, но и гасят: устраняют причину или ставят для оповещения тишину в Alerta.',
      'Two hundred and nine lines out of two hundred and seventy-eight are `HelmReleaseSuspended`, and 207 of them concern HelmReleases inside tenants: the add-ons of their Kubernetes clusters and the system releases of buckets. This is the [[cozy.alert-background|alert background]]: a suspended HelmRelease breaks nothing right now, while the warnings about it pile up for weeks. `Watchdog` is part of it too: it always fires and proves that alerts reach Alerta. It works like a heartbeat: if it has not arrived for more than five minutes, Alerta raises a major `HeartbeatFail` alarm at its next check, which runs every minute. On Cozystack 1.8.0 it opened about six minutes after the last `Watchdog`. Such a failure of monitoring itself is dealt with first, because without monitoring the other alerts do not get through. At night the background is told apart from what is new by the start time: what was firing before midnight usually has nothing to do with the night’s failure. An old alert about the same subject as the new ones, the same node or namespace, is still checked, because a volume filling up since the evening or a lagging replica often turns out to be the cause of the night’s failure. During the day the background is not only worked through but also silenced: its cause is fixed, or the alert gets a blackout in Alerta.',
    ),
    quiz('check-bg', 'cozy.q.c2-m7-alerts-bg'),
    text(
      'root',
      'Новые оповещения редко приходят по одному. Когда на узле, где работает ovn-central, у участника кластера баз OVN пропадает связь с остальными участниками, через две минуты срабатывает `OVNMemberNotConnected` с адресом этого узла. Через несколько минут перестают отвечать etcd в тенантах, у которых на этом узле была реплика, а `OVNConsensusSplitView` сообщает, что участники кластера баз видят его состав по-разному. Сам узел при этом доступен: kubelet и экспортёры метрик отвечают, поэтому `TargetDown` о нём не срабатывает. Из всех этих оповещений [[cozy.root-alert|корневое]] одно: оно называет предмет самого нижнего слоя, здесь узел, а остальные оповещения сходятся на том же узле и служат следствиями. Время начала подсказывает, но не доказывает, потому что раньше других срабатывает правило с коротким `for`, а не обязательно причина. Если узел пропал из сети целиком, `OVNMemberNotConnected` о нём не загорится вовсе: эту метрику kubeovn-plunger пишет по отчёту самого участника, а пропавший узел отчитаться не может. Тогда через десять минут о нём скажут `OVNMemberMissingSelfReporter` и `TargetDown` по каждому заданию сбора метрик, а через пятнадцать — `KubeNodeNotReady`. Поэтому корень ищут по слою, сначала среди узлов, затем среди пакетов и только потом среди пространств имён, а прежде чем передать узел администратору платформы, дежурный сам смотрит его состояние командой `kubectl get nodes -o wide`.',
      'New alerts seldom come one at a time. When, on a node that runs ovn-central, a member of the OVN database cluster loses its connection to the other members, `OVNMemberNotConnected` fires two minutes later with that node’s address. A few minutes later etcd stops answering in the tenants that had a replica on that node, and `OVNConsensusSplitView` reports that the members of the database cluster see its membership differently. The node itself stays reachable: the kubelet and the metrics exporters answer, so `TargetDown` does not fire for it. Of all these alerts one is the [[cozy.root-alert|root]]: it names the subject of the lowest layer, a node here, while the other alerts converge on the same node and are consequences. The start time is a hint, not proof: the first alert to fire comes from the rule with the shortest `for`, and that rule is not necessarily the cause. If a node has dropped off the network entirely, `OVNMemberNotConnected` does not fire for it at all: kubeovn-plunger writes this metric from the member’s own report, and a vanished node cannot report. Then `OVNMemberMissingSelfReporter` and `TargetDown` for every metrics job speak of it after ten minutes, and `KubeNodeNotReady` after fifteen. So the root is looked for by layer, first among nodes, then among packages and only then among namespaces, and before handing a node to the platform administrator, the on-call operator checks the node’s state with `kubectl get nodes -o wide` first.',
    ),
    quiz('check-root', 'cozy.q.c2-m7-alerts-root'),
    text(
      'action',
      'Для каждой причины дежурный выбирает одно из трёх действий. Причину на уровне платформы, будь то пакет, HelmRelease или объект в пространстве имён, оператор платформы чинит сам, как в первом модуле. Причину, которая лежит ниже, в узле или его сети, он передаёт администратору платформы: называет узел, время начала и оповещения, которые на него указывают. Оповещения-следствия закрывают, когда причина устранена, и отдельных действий они не требуют. HelmRelease, который ждёт неготовую зависимость, — тоже следствие, а не причина.',
      'For every cause the on-call operator picks one of three actions. The platform operator fixes a platform-level cause themselves, be it a package, a HelmRelease or an object in a namespace, as in the first module. A cause below the platform, in a node or its network, goes to the platform administrator, and the platform operator names the node, the start time and the alerts that point to it. Consequence alerts are closed once the cause is fixed, and they need no actions of their own. A HelmRelease waiting for a dependency that is not ready is a consequence as well, not a cause.',
    ),
    quiz('check-match', 'cozy.q.c2-m7-alerts-match'),
    text(
      'channels',
      'Куда оповещения уходят из Alerta платформы, задаётся в приложении Monitoring тенанта `tenant-root`, в разделе `alerta.alerts`. У Telegram это токен бота, идентификатор чата и список важностей, которые в чат не попадают, у Slack — адрес для входящих сообщений (Incoming Webhook), а почту отправляет не Alerta, а Alertmanager, и только тем оповещениям, у которых есть метка `notify_email: "true"` и важность из списка `severities` (по умолчанию critical и major) или имя из списка `alertnames`. У почты обязательны все три поля: получатель, отправитель и почтовый сервер:',
      'Where alerts go from the platform’s Alerta is set in the Monitoring application of the tenant `tenant-root`, in the section `alerta.alerts`. For Telegram this is the bot token, the chat ID and a list of severities that are kept out of the chat, for Slack the address of an incoming webhook, while email is sent not by Alerta but by Alertmanager, and only for alerts that carry the label `notify_email: "true"` and a severity from the list `severities` (critical and major by default) or a name from the list `alertnames`. Email needs all three fields at once: the recipient, the sender and the mail server:',
    ),
    figure('channels-out', CHANNELS),
    text(
      'channels-read',
      'Если направить в чат дежурного всё подряд, двести девять предупреждений фона приучат команду не читать этот чат. Поэтому важности `warning` и `informational` для ночного чата обычно отключают в `disabledSeverity`, а предупреждения смотрят в самой Alerta днём.',
      'If everything is sent to the on-call chat, two hundred and nine background warnings teach the team not to read that chat. That is why the `warning` and `informational` severities are usually switched off for the night chat in `disabledSeverity`, and warnings are looked at in Alerta itself during the day.',
    ),
    summary(
      'Правила платформы лежат в объектах VMRule, их вычисляет vmalert тенанта `tenant-root`, а оповещения приходят в Alerta платформы и оттуда в Telegram и Slack, а почту отправляет Alertmanager отмеченным оповещениям. На долго работающей платформе список оповещений состоит в основном из фона, прежде всего из сотен `HelmReleaseSuspended`, и ночью фон отделяют от нового по времени начала, а пропавший `Watchdog` разбирают первым. За многими новыми оповещениями обычно стоит одна причина: корневое оповещение называет предмет самого нижнего слоя, и время начала только подсказывает его, а остальные — следствия. Причину в пакете, HelmRelease или объекте пространства имён оператор платформы чинит сам, причину в узле или его сети передаёт администратору платформы, а следствия закрывает.',
      'The platform’s rules live in VMRule objects, the vmalert of the tenant `tenant-root` evaluates them, and alerts arrive in the platform’s Alerta and go from there to Telegram and Slack, while Alertmanager sends email for the alerts marked for it. On a long-running platform the alert list consists mostly of background, above all hundreds of `HelmReleaseSuspended`, and at night the background is told apart from what is new by the start time, while a missing `Watchdog` is dealt with first. One cause usually lies behind many new alerts: the root alert names the subject of the lowest layer, the start time only hints at it, and the rest are consequences. The platform operator fixes a platform-level cause themselves, hands a cause in a node or its network to the platform administrator, and closes the consequences.',
    ),
  ],
};
