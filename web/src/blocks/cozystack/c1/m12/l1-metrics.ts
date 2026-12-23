// Module 12, lesson 1 «Метрики и панели тенанта». The tenant's monitoring
// stack (VictoriaMetrics with the storages shortterm and longterm, VictoriaLogs,
// Grafana at grafana.<tenant host>), the dashboards the platform ships per
// application, the metrics tab of an application in the 1.8 console, alert
// rules evaluated by vmalert every 15 s with `for` and `severity`, and Alerta
// with its Telegram and Slack routes (email goes from Alertmanager, only for
// rules labeled notify_email or listed in alertnames). Two sources of data:
// the tenant's own VMAgent scrapes only the exporters in the tenant's
// namespaces (CloudNativePG), so the CloudNativePG rules fire in the tenant's
// Alerta; the series of kubelet, cAdvisor and kube-state-metrics are collected
// by the platform's monitoring-agents into tenant-root, where the general
// Kubernetes rules (CPUThrottlingHigh, KubePersistentVolumeFillingUp in two
// variants, KubeQuotaAlmostFull, KubePodCrashLooping) fire and the infra
// dashboards live; the console's Metrics tab reads pod CPU and memory from
// tenant-root through the observability proxy.
// Facts: packages/extra/monitoring/values.yaml (host, metricsStorages,
// logsStorages, alerta.alerts with EmailAlerts), packages/system/monitoring/
// dashboards.list, templates/dashboards.yaml (dashboards-infra.list only in
// tenant-root and cozy-monitoring), templates/vm/vmagent.yaml (scrapeInterval
// 30s, namespaces labeled namespace.cozystack.io/monitoring: <tenant>) and
// templates/vm/vmalert.yaml (evaluationInterval 15s),
// packages/core/platform/templates/bundles/system.yaml (monitoring-agents
// global.target tenant-root), packages/system/observability-proxy/values.yaml
// (rootTenant tenant-root), packages/system/cozystack-basics/templates/
// clusterroles.yaml (no monitorings for admin), packages/system/
// monitoring-agents/alerts (CPUThrottlingHigh, KubePersistentVolumeFillingUp,
// KubeQuotaAlmostFull, KubePodCrashLooping), packages/system/postgres-operator/
// alerts/cnpg-default-alerts.yaml, the v1.8.0 changelog (#5218), Cozystack 1.8.0.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, options, quiz, src, summary, text } from '../m10/shared';

export const METRICS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m12-dashboard',
    bi(
      'Команде нужно увидеть отставание реплики Postgres `orders` и загрузку процессора подов этой базы. Где она найдёт эти данные?',
      'The team needs to see the replica lag of Postgres `orders` and the CPU load of this database’s pods. Where does it find this data?',
    ),
    options(
      [bi('Отставание — на панели `db/cloudnativepg` в Grafana тенанта, процессор — на вкладке Metrics в консоли', 'The lag on the dashboard `db/cloudnativepg` in the tenant’s Grafana, the CPU on the Metrics tab in the console'), bi('Панели тенанта строятся по экспортёрам приложений, а ряды о контейнерах платформа собирает в мониторинг корневого тенанта и показывает команде через консоль.', 'Tenant dashboards are built from the applications’ exporters, while the platform collects container series into the root tenant’s monitoring and shows them to the team through the console.')],
      [bi('Оба графика находятся на панели `db/cloudnativepg` в Grafana тенанта', 'Both charts are on the dashboard `db/cloudnativepg` in the tenant’s Grafana'), bi('Процессора и памяти подов на панелях тенанта нет: эти ряды собирает платформенный агент в мониторинг корневого тенанта.', 'The tenant’s dashboards have no pod CPU and memory: the platform’s agent collects these series into the root tenant’s monitoring.')],
      [bi('Оба графика находятся на общих панелях Kubernetes в Grafana тенанта', 'Both charts are on the general Kubernetes dashboards in the tenant’s Grafana'), bi('Общие панели Kubernetes стоят в мониторинге корневого тенанта, и команда их не видит.', 'The general Kubernetes dashboards live in the root tenant’s monitoring, and the team does not see them.')],
    ),
    ['cozy.tenant-dashboards'],
  ),
  mcq(
    'cozy.q.c1-m12-retention',
    bi('Покупатели жалуются, что десять дней назад оформление заказа тоже работало медленно. Команда хочет сравнить на панели `db/cloudnativepg` число транзакций базы `orders` тогда и сейчас. Мониторинг тенанта настроен по умолчанию. Где искать данные десятидневной давности?', 'Customers say that checkout was slow ten days ago as well. The team wants to compare the transaction rate of the database `orders` on the dashboard `db/cloudnativepg` then and now. The tenant’s monitoring has the default settings. Where do you find data from ten days ago?'),
    options(
      [bi('В хранилище `longterm`, потому что оно хранит метрики 14 дней с точками раз в пять минут', 'In the storage `longterm`: it keeps metrics for 14 days with a point every five minutes'), bi('Хранилище `shortterm` хранит подробные метрики, которые агент собирает раз в 30 секунд, только три дня, а `longterm` хранит две недели, но с шагом пять минут, поэтому короткие всплески там сглажены.', 'The storage `shortterm` keeps the detailed metrics, which the agent collects every 30 seconds, for only three days, while `longterm` keeps two weeks with a five-minute step, so short spikes are smoothed out there.')],
      [bi('В хранилище `shortterm`, потому что оно подробнее', 'In the storage `shortterm`: it is more detailed'), bi('Подробное хранилище хранит данные только три дня, и десятидневных точек в нём уже нет.', 'The detailed storage keeps data for only three days, and ten-day-old points are already gone from it.')],
      [bi('Нигде, потому что мониторинг тенанта хранит любые метрики только сутки, а потом удаляет их', 'Nowhere: the tenant’s monitoring keeps any metrics for one day only and then deletes them'), bi('По умолчанию метрики хранятся дольше: три дня в `shortterm` и 14 дней в `longterm`.', 'By default metrics are kept longer: three days in `shortterm` and 14 days in `longterm`.')],
    ),
    ['cozy.tenant-monitoring', 'cozy.tenant-dashboards'],
  ),
  mcq(
    'cozy.q.c1-m12-for',
    bi('У правила `CPUThrottlingHigh` записано `for: 15m`. Во время распродажи процессор базы `orders` десять минут подряд упирался в лимит, а потом нагрузка спала. Что увидит в Alerta корневого тенанта платформенная команда, у которой считается это правило?', 'The rule `CPUThrottlingHigh` has `for: 15m`. During a sale the CPU of the database `orders` hit its limit for ten minutes in a row, and then the load dropped. What will the platform team, whose monitoring evaluates this rule, see in the root tenant’s Alerta?'),
    options(
      [bi('Ничего, потому что условие продержалось меньше 15 минут и правило не сработало', 'Nothing: the condition held for less than 15 minutes, and the rule did not fire'), bi('Поле `for` требует, чтобы выражение оставалось истинным всё указанное время. Десятиминутный всплеск правило переждало, а на графике процессора он виден.', 'The field `for` requires the expression to stay true for the whole time given. The rule waited out the ten-minute spike, while the CPU chart still shows it.')],
      [bi('Оповещение через 15 секунд после начала всплеска', 'An alert 15 seconds after the spike began'), bi('Каждые 15 секунд vmalert только проверяет выражение; срабатывает правило после `for`.', 'Every 15 seconds vmalert only evaluates the expression; the rule fires after `for`.')],
      [bi('Оповещение в Alerta, которое появится через 15 минут после конца всплеска, когда истечёт `for`', 'An alert in Alerta that appears 15 minutes after the spike ended, when the `for` period is over'), bi('Когда нагрузка спала, выражение стало ложным, и отсчёт `for` начался заново.', 'Once the load dropped, the expression became false, and the `for` countdown started over.')],
    ),
    ['cozy.alert-rule'],
  ),
  {
    id: 'cozy.q.c1-m12-alerta',
    kind: 'multi',
    prompt: bi('Что верно для оповещений мониторинга тенанта academy? Отметьте все верные варианты.', 'Which is true of the alerts of tenant academy’s monitoring? Select all that apply.'),
    options: [
      { id: 'list', text: bi('сработавшие правила собираются в один список в Alerta', 'the rules that fired are collected into one list in Alerta'), correct: true, why: bi('Alertmanager отправляет все оповещения в Alerta, а она пересылает их в Telegram и Slack.', 'Alertmanager sends every alert to Alerta, which forwards them to Telegram and Slack.') },
      { id: 'telegram', text: bi('в Telegram оповещения уходят, если в `alerta.alerts.telegram` заданы бот и чат', 'alerts go to Telegram when a bot and a chat are set in `alerta.alerts.telegram`'), correct: true, why: bi('Поле `disabledSeverity` там же позволяет не пересылать, например, уровень informational.', 'The field `disabledSeverity` next to them lets you skip, for example, the level informational.') },
      { id: 'rules', text: bi('правила для Postgres команда пишет сама, иначе их нет', 'the team writes the rules for Postgres itself, otherwise there are none'), why: bi('Платформа поставляет правила CloudNativePG, и они срабатывают в мониторинге тенанта. Общие правила Kubernetes о томе и квоте тоже есть, но считаются в мониторинге корневого тенанта.', 'The platform ships the CloudNativePG rules, and they fire in the tenant’s monitoring. General Kubernetes rules about volumes and quotas exist too, but they are evaluated in the root tenant’s monitoring.') },
      { id: 'email', text: bi('письмо уходит о любом сработавшем правиле, если в `alerta.alerts.email` задан адрес', 'an email goes out for any rule that fires once an address is set in `alerta.alerts.email`'), why: bi('Почту отправляет Alertmanager, и только для правил с меткой `notify_email: "true"` нужного уровня или перечисленных в `alertnames`.', 'Alertmanager sends the email, and only for rules labeled `notify_email: "true"` with a matching severity or listed in `alertnames`.') },
      { id: 'grafana', text: bi('оповещение срабатывает, как только линия на панели Grafana пересекла порог', 'an alert fires as soon as a line on a Grafana dashboard crosses a threshold'), why: bi('Панели только рисуют метрики. Срабатывают правила, которые проверяет vmalert, и только после срока `for`.', 'Dashboards only draw metrics. Rules evaluated by vmalert fire, and only after their `for` time.') },
    ],
    concepts: ['cozy.alerta', 'cozy.alert-rule'],
  },
  {
    id: 'cozy.q.c1-m12-where-alert',
    kind: 'multi',
    prompt: bi('Команда «Заказы» настроила Telegram в мониторинге тенанта academy. Какие из этих оповещений о базе `orders` придут в её чат без помощи платформенной команды? Отметьте все верные варианты.', 'The Orders team set up Telegram in tenant academy’s monitoring. Which of these alerts about the database `orders` reach its chat without the platform team’s help? Select all that apply.'),
    options: [
      { id: 'offline', text: bi('правило `CNPGClusterOffline` о том, что у базы не осталось работающих экземпляров', '`CNPGClusterOffline`: the database has no working instances left'), correct: true, why: bi('Правила CloudNativePG считаются по метрикам экспортёра в подах базы, а их собирает агент мониторинга тенанта.', 'The CloudNativePG rules are evaluated over the metrics of the exporter in the database pods, which the tenant monitoring’s agent collects.') },
      { id: 'tx', text: bi('правило `LongRunningTransaction` о транзакции, которая идёт слишком долго', '`LongRunningTransaction`: a transaction runs too long'), correct: true, why: bi('Это тоже правило CloudNativePG, и оно срабатывает в мониторинге тенанта.', 'This is a CloudNativePG rule as well, and it fires in the tenant’s monitoring.') },
      { id: 'volume', text: bi('правило `KubePersistentVolumeFillingUp` о том, что том базы заполняется', '`KubePersistentVolumeFillingUp`: the database’s volume is filling up'), why: bi('Ряды о заполнении томов собирает агент платформы в мониторинг корневого тенанта, поэтому это оповещение видит платформенная команда.', 'The platform’s agent collects the series about volume usage into the root tenant’s monitoring, so the platform team sees this alert.') },
      { id: 'quota', text: bi('правило `KubeQuotaAlmostFull` о том, что квота тенанта почти исчерпана', '`KubeQuotaAlmostFull`: the tenant quota is almost used up'), why: bi('Это общее правило Kubernetes по рядам kube-state-metrics, и оно тоже срабатывает в мониторинге корневого тенанта.', 'This is a general Kubernetes rule over kube-state-metrics series, and it also fires in the root tenant’s monitoring.') },
    ],
    concepts: ['cozy.alerta', 'cozy.alert-rule', 'cozy.tenant-monitoring'],
  },
];

const DASHBOARDS = `# packages/system/monitoring/dashboards.list (Cozystack 1.8.0)
ingress/controller-detail    ingress/controllers    ingress/namespaces
ingress/vhosts               ingress/vhost-detail   ingress/namespace-detail
db/cloudnativepg             db/maria-db            db/redis
db/database-autoscaling      vm/virtual-machines    kafka/strimzi-kafka
clickhouse/altinity-clickhouse-operator-dashboard
nats/nats-jetstream          nats/nats-server
mongodb/mongodb-overview     mongodb/mongodb-inmemory`;

const RULE = `# packages/system/monitoring-agents/alerts/kubernetes-resources.yaml (trimmed)
- alert: CPUThrottlingHigh
  annotations:
    summary: Processes experience elevated CPU throttling.
  expr: |-
    sum(increase(container_cpu_cfs_throttled_periods_total{container!="", }[5m])) by (container,pod,namespace,cluster)
      /
    sum(increase(container_cpu_cfs_periods_total{}[5m])) by (container,pod,namespace,cluster)
      > ( 25 / 100 )
  for: 15m
  labels:
    severity: informational`;

const ALERTA = `# values of the tenant's Monitoring application (packages/extra/monitoring/values.yaml)
alerta:
  alerts:
    telegram:
      token: ""              # the bot's token
      chatID: ""             # one or more chats, separated by commas
      disabledSeverity: []   # e.g. ["informational", "warning"]
    slack:
      url: ""
    email:                   # sent by Alertmanager, not by Alerta
      to: ""
      from: ""
      smarthost: ""          # host:port of the SMTP server
      alertnames: []         # rules to email even without notify_email: "true"`;

export const metricsDashboards = lesson({
  slug: 'metrics-dashboards',
  title: bi('Метрики и панели тенанта', 'The tenant’s metrics and dashboards'),
  summary: bi(
    'Мониторинг тенанта хранит метрики приложений в VictoriaMetrics и показывает их на готовых панелях Grafana, а процессор и память подов консоль версии 1.8 показывает во вкладке Metrics приложения. Урок объясняет, какие правила оповещения срабатывают в мониторинге тенанта и приходят в его Alerta, а какие считаются в мониторинге корневого тенанта, у платформенной команды.',
    'A tenant’s monitoring keeps application metrics in VictoriaMetrics and shows them on ready Grafana dashboards, while the 1.8 console shows the CPU and memory of pods in an application’s Metrics tab. The lesson explains which alert rules fire in the tenant’s monitoring and reach its Alerta, and which are evaluated in the root tenant’s monitoring, with the platform team.',
  ),
  introduces: ['cozy.tenant-dashboards', 'cozy.alert-rule', 'cozy.alerta'],
  uses: ['cozy.tenant-monitoring', 'cozy.tenant', 'cozy.application', 'cozy.console', 'cozy.cloudnative-pg', 'cozy.tenant-quota', 'cozy.access-level'],
  minutes: 25,
  sources: src([S.monitoring, S.alerting, S.monitoringChart, S.dashboards, S.alerts, S.cnpgAlerts, S.alerta, S.runbooks, S.changelog]),
  sections: [
    text(
      'hook',
      'Покупатели жалуются, что в обеденные часы оформление заказа идёт медленно. Без графиков команда «Заказы» может только гадать, где узкое место: в базе, в кэше или во фронтенде. В этом уроке вы узнаете, где лежат метрики тенанта academy, какие панели для его приложений платформа уже нарисовала, как правило оповещения превращает рост на графике в сообщение в чате команды и какие из этих сообщений придут команде, а какие платформенной команде. С этим вы в лабораторной нагрузите базу и найдёте нагрузку на панели, в оповещениях и в журналах.',
      'Customers complain that checkout is slow at lunchtime. Without charts the Orders team can only guess where the bottleneck is: in the database, in the cache or in the frontend. In this lesson you will learn where tenant academy’s metrics are kept, which dashboards the platform has already drawn for its applications, how an alert rule turns a rise on a chart into a message in the team’s chat, and which of those messages reach the team and which reach the platform team. With this, in the lab you will put load on the database and find that load on a dashboard, in the alerts and in the logs.',
      'hook',
    ),
    text(
      'stack',
      '[[cozy.tenant-monitoring|Мониторинг тенанта]] вы видели в курсе «Основы Cozystack»: флаг `monitoring: true`, который ставит родительский тенант, даёт тенанту собственный стек, а без него данные уходят в мониторинг ближайшего родительского тенанта со своим мониторингом, и команда их не видит. Платформенная команда «Веллума» включила тенанту academy собственный мониторинг, и в нём работают три хранилища и Grafana. VictoriaMetrics хранит метрики в двух хранилищах: `shortterm` три дня хранит точки, которые агент собирает раз в 30 секунд, а `longterm` хранит точки с шагом пять минут 14 дней. VictoriaLogs хранит журналы, о которых пойдёт речь в следующем уроке. Grafana открывается по имени `grafana.<домен тенанта>`, если в значениях мониторинга не задано другое.\n\nМетрики собирает не команда. Вместе с мониторингом тенанта платформа ставит агент метрик, который опрашивает экспортёры приложений в пространствах имён тенанта, например экспортёр CloudNativePG в каждом экземпляре Postgres, и записывает результаты в хранилище тенанта. С версии 1.8 к каждому ряду добавляются метки приложения, которому принадлежит под. Поэтому платформа может поставить [[cozy.tenant-dashboards|панели тенанта]] заранее, по одной на вид приложения:',
      'You saw [[cozy.tenant-monitoring|tenant monitoring]] in Cozystack Fundamentals: the flag `monitoring: true`, set by the parent tenant, gives a tenant a stack of its own, and without it the data goes to the monitoring of the nearest parent tenant that has its own, where the team cannot see it. Vellum’s platform team turned on tenant academy’s own monitoring, and three stores and Grafana run in it. VictoriaMetrics keeps metrics in two stores: `shortterm` keeps for three days the points the agent collects every 30 seconds, and `longterm` keeps points with a five-minute step for 14 days. VictoriaLogs keeps the logs, which the next lesson covers. Grafana opens at the name `grafana.<tenant domain>` unless the monitoring’s values set another one.\n\nThe team does not collect metrics itself. Together with the tenant’s monitoring the platform installs a metrics agent that scrapes the exporters of applications in the tenant’s namespaces, such as the CloudNativePG exporter in every Postgres instance, and writes the results into the tenant’s storage. Since version 1.8 every series gets the labels of the application the pod belongs to. That lets the platform ship [[cozy.tenant-dashboards|tenant dashboards]] in advance, one per kind of application:',
    ),
    figure('dashboards', DASHBOARDS),
    text(
      'console-metrics',
      'Для базы `orders` нужна панель `db/cloudnativepg`: на ней видны подключения, транзакции, отставание реплики и размер базы. Загрузки процессора и памяти подов на панелях тенанта нет. Ряды о контейнерах, томах, квотах и подах дают kubelet, cAdvisor и kube-state-metrics, и их собирает другой агент, платформенный `monitoring-agents`. Он пишет их не в мониторинг тенанта, а в мониторинг корневого тенанта `tenant-root`, где работает платформенная команда; там же стоят общие панели Kubernetes. Команде эти ряды показывает консоль: в версии 1.8 у страницы приложения есть вкладка Metrics с графиками процессора и памяти каждого пода и сетевого трафика всего приложения. Прокси наблюдаемости берёт их из хранилища корневого тенанта, проверив права пользователя, поэтому команда видит только свои поды.',
      'For the database `orders` the dashboard `db/cloudnativepg` is the one: it shows connections, transactions, replica lag and database size. The tenant’s dashboards have no CPU and memory load of pods. The series about containers, volumes, quotas and pods come from the kubelet, cAdvisor and kube-state-metrics, and another agent collects them, the platform’s `monitoring-agents`. It writes them not to the tenant’s monitoring but to the monitoring of the root tenant `tenant-root`, where the platform team works; the general Kubernetes dashboards live there too. The console shows these series to the team: in version 1.8 an application’s page has a Metrics tab with CPU and memory charts for every pod and network charts for the whole application. The observability proxy reads them from the root tenant’s storage after checking the user’s rights, so the team sees only its own pods.',
    ),
    quiz('check-retention', 'cozy.q.c1-m12-retention', 'cozy.q.c1-m12-dashboard'),
    text(
      'rules',
      'Смотреть на графики весь день никто не будет, поэтому рост, который требует внимания, замечает [[cozy.alert-rule|правило оповещения]]. Правило — выражение над метриками с длительностью `for` и уровнем важности `severity`. Компонент vmalert мониторинга проверяет каждое правило раз в 15 секунд, и если выражение остаётся истинным дольше `for`, правило срабатывает. Правила команде писать не нужно, их поставляет платформа, но важно знать, где какие из них срабатывают. Правила CloudNativePG считаются по метрикам экспортёра CloudNativePG, поэтому срабатывают в мониторинге тенанта и приходят в его Alerta. Общие правила Kubernetes о процессоре, томах, квоте и перезапусках подов считаются по рядам, которые лежат в мониторинге корневого тенанта, и срабатывают там же, поэтому их оповещения о подах academy видит платформенная команда, а не Alerta команды. Вот как устроено одно из таких правил, которое замечает, что процессу не хватает процессора:',
      'Nobody watches charts all day, so a rise that needs attention is noticed by an [[cozy.alert-rule|alert rule]]. A rule is an expression over metrics with a duration `for` and a severity level `severity`. The monitoring’s vmalert component evaluates every rule every 15 seconds, and when the expression stays true longer than `for`, the rule fires. The team does not have to write rules, as the platform ships them, but it matters where each of them fires. The CloudNativePG rules are evaluated over the CloudNativePG exporter’s metrics, so they fire in the tenant’s monitoring and reach its Alerta. The general Kubernetes rules about CPU, volumes, the quota and pod restarts are evaluated over the series kept in the root tenant’s monitoring and fire there, so the platform team, not the team’s Alerta, sees their alerts about academy’s pods. This is how one of those rules, the one that notices a process short of CPU, is built:',
    ),
    figure('rule', RULE),
    text(
      'rule-read',
      'Выражение делит число периодов, в которые ядро Linux притормаживало контейнер из-за лимита процессора, на число всех периодов за пять минут. Если доля больше четверти пятнадцать минут подряд, правило срабатывает с уровнем informational. Рядом лежат правило `KubeQuotaAlmostFull` для квоты, занятой больше чем на 90 %, правило `KubePodCrashLooping` для пода, который раз за разом перезапускается, и два правила с одним именем `KubePersistentVolumeFillingUp`. Первое срабатывает с уровнем warning, когда на томе осталось меньше 15 % места и по тренду за шесть часов он заполнится за четыре дня, второе срабатывает с уровнем critical, когда осталось меньше 3 %. Если команде нужны такие оповещения о своих приложениях, она договаривается с платформенной командой: та пересылает их из своего мониторинга в чат команды или сообщает о них сама.',
      'The expression divides the number of periods in which the Linux kernel throttled a container because of its CPU limit by the number of all periods over five minutes. If the share stays above a quarter for fifteen minutes in a row, the rule fires with the level informational. Next to it are the rule `KubeQuotaAlmostFull` for a quota more than 90% used, the rule `KubePodCrashLooping` for a pod that restarts again and again, and two rules sharing the name `KubePersistentVolumeFillingUp`. The first fires with the level warning when less than 15% of a volume is left and the six-hour trend says it will fill up within four days; the second fires with the level critical when less than 3% is left. If the team needs such alerts about its applications, it agrees on them with the platform team, which forwards them from its monitoring to the team’s chat or reports them itself.',
    ),
    quiz('check-for', 'cozy.q.c1-m12-for'),
    text(
      'alerta',
      'Сработавшее правило отправляет оповещение в Alertmanager, а тот передаёт его в [[cozy.alerta|Alerta]], веб-приложение мониторинга тенанта со списком всех оповещений. Alerta пересылает их в Telegram и Slack, а поле `disabledSeverity` отсекает уровни, о которых команда не хочет получать сообщения. Почту отправляет сам Alertmanager отдельным маршрутом, и только для правил с меткой `notify_email: "true"` и уровнем из списка `severities` (по умолчанию critical и major) или для правил, перечисленных в `alertnames`; для писем нужны ещё адрес отправителя `from` и почтовый сервер `smarthost`. Эти значения `alerta.alerts` лежат в приложении Monitoring тенанта, а роль `admin` его не меняет: их задаёт уровень `super-admin` или администратор родительского тенанта, поэтому команда просит его вписать бота, чат или адрес:',
      'A rule that fires sends an alert to Alertmanager, which passes it to [[cozy.alerta|Alerta]], the web application of the tenant’s monitoring with the list of all alerts. Alerta forwards them to Telegram and Slack, and the field `disabledSeverity` drops the levels the team does not want messages about. Alertmanager itself sends email over a separate route, and only for rules labeled `notify_email: "true"` with a severity from the list `severities` (critical and major by default) or for rules listed in `alertnames`; email also needs a sender address `from` and a mail server `smarthost`. These values `alerta.alerts` belong to the tenant’s Monitoring application, which the role `admin` cannot change: the level `super-admin` or the parent tenant’s administrator sets them, so the team asks them to enter the bot, the chat or the address:',
    ),
    figure('alerta-values', ALERTA),
    quiz('check-alerta', 'cozy.q.c1-m12-alerta'),
    text(
      'cnpg-rules',
      'В Alerta тенанта приходят правила CloudNativePG, и они следят за тем, что видно только изнутри PostgreSQL. `LongRunningTransaction` срабатывает на транзакцию, которая идёт слишком долго, `BackendsWaiting` — на подключения, которые долго ждут блокировку, `PGReplication` — на отставание реплики, `CNPGClusterOffline` — когда у базы не осталось работающих экземпляров. У правила `CNPGClusterOffline` и у общих правил Kubernetes в оповещении есть ссылка на описание с порядком действий.',
      'The CloudNativePG rules reach the tenant’s Alerta, and they watch what is visible only from inside PostgreSQL. `LongRunningTransaction` fires on a transaction that runs too long, `BackendsWaiting` on connections that wait for a lock too long, `PGReplication` on replica lag, and `CNPGClusterOffline` when the database has no working instances left. The rule `CNPGClusterOffline` and the general Kubernetes rules carry a link to a description with the steps to take.',
    ),
    quiz('check-where-alert', 'cozy.q.c1-m12-where-alert'),
    summary(
      'Агент мониторинга тенанта собирает метрики экспортёров его приложений, а VictoriaMetrics хранит их подробно три дня в `shortterm` и с шагом пять минут две недели в `longterm`. Готовые панели Grafana есть для каждого вида приложения, а процессор и память подов, которые платформа собирает в мониторинг корневого тенанта, команда видит во вкладке Metrics консоли. Правило оповещения срабатывает, когда его выражение остаётся истинным дольше `for`. Правила CloudNativePG срабатывают в мониторинге тенанта, и Alerta пересылает их в Telegram и Slack, а общие правила Kubernetes о томах, процессоре, квоте и перезапусках срабатывают у платформенной команды, и о них команда договаривается с ней.',
      'The tenant monitoring’s agent collects the metrics of its applications’ exporters, and VictoriaMetrics keeps them in detail for three days in `shortterm` and with a five-minute step for two weeks in `longterm`. There are ready Grafana dashboards for every kind of application, while the CPU and memory of pods, which the platform collects into the root tenant’s monitoring, are shown to the team in the console’s Metrics tab. An alert rule fires when its expression stays true longer than `for`. The CloudNativePG rules fire in the tenant’s monitoring, and Alerta forwards them to Telegram and Slack, while the general Kubernetes rules about volumes, CPU, the quota and restarts fire in the platform team’s monitoring, and the team arranges them with the platform team.',
    ),
  ],
});
