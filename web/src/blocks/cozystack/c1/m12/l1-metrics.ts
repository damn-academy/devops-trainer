// Module 12, lesson 1 «Метрики и панели тенанта». The tenant's monitoring
// stack (VictoriaMetrics with the storages shortterm and longterm, VictoriaLogs,
// Grafana at grafana.<tenant host>), the dashboards the platform ships per
// application, the metrics tab of an application in the 1.8 console, alert
// rules evaluated by vmalert every 15 s with `for` and `severity`, and Alerta
// with its Telegram, Slack and email routes.
// Facts: packages/extra/monitoring/values.yaml (host, metricsStorages,
// logsStorages, alerta.alerts), packages/system/monitoring/dashboards.list and
// templates/vm/vmalert.yaml (evaluationInterval 15s), packages/system/
// monitoring-agents/alerts (CPUThrottlingHigh, KubePersistentVolumeFillingUp,
// KubeQuotaAlmostFull, KubePodCrashLooping), packages/system/postgres-operator/
// alerts/cnpg-default-alerts.yaml, the v1.8.0 changelog (#5218), Cozystack 1.8.0.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, more, options, quiz, src, summary, text } from '../m10/shared';

export const METRICS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m12-retention',
    bi('Покупатели жалуются, что десять дней назад оформление заказа тоже тормозило. Команда хочет сравнить загрузку процессора базы `orders` тогда и сейчас. Мониторинг тенанта настроен по умолчанию. Где искать данные десятидневной давности?', 'Customers say that checkout was slow ten days ago as well. The team wants to compare the CPU load of the database `orders` then and now. The tenant’s monitoring has the default settings. Where do you find data from ten days ago?'),
    options(
      [bi('В хранилище `longterm`, потому что оно держит метрики 14 дней с точками раз в пять минут', 'In the storage `longterm`: it keeps metrics for 14 days with a point every five minutes'), bi('Хранилище `shortterm` держит подробные метрики с шагом 15 секунд только три дня, а `longterm` хранит две недели, но с шагом пять минут, поэтому короткие всплески там сглажены.', 'The storage `shortterm` keeps detailed metrics with a 15-second step for only three days, while `longterm` keeps two weeks with a five-minute step, so short spikes are smoothed out there.')],
      [bi('В хранилище `shortterm`, потому что оно подробнее', 'In the storage `shortterm`: it is more detailed'), bi('Подробное хранилище держит данные только три дня, и десятидневных точек в нём уже нет.', 'The detailed storage keeps data for only three days, and ten-day-old points are already gone from it.')],
      [bi('Нигде, потому что мониторинг тенанта хранит любые метрики только сутки, а потом удаляет их', 'Nowhere: the tenant’s monitoring keeps any metrics for one day only and then deletes them'), bi('По умолчанию метрики хранятся дольше: три дня в `shortterm` и 14 дней в `longterm`.', 'By default metrics are kept longer: three days in `shortterm` and 14 days in `longterm`.')],
    ),
    ['cozy.tenant-monitoring', 'cozy.tenant-dashboards'],
  ),
  mcq(
    'cozy.q.c1-m12-for',
    bi('У правила `CPUThrottlingHigh` записано `for: 15m`. Во время распродажи процессор базы `orders` десять минут подряд упирался в лимит, а потом нагрузка спала. Что увидит команда в Alerta?', 'The rule `CPUThrottlingHigh` has `for: 15m`. During a sale the CPU of the database `orders` hit its limit for ten minutes in a row, and then the load dropped. What will the team see in Alerta?'),
    options(
      [bi('Ничего, потому что условие продержалось меньше 15 минут и правило не сработало', 'Nothing: the condition held for less than 15 minutes, and the rule did not fire'), bi('Поле `for` требует, чтобы выражение оставалось истинным всё указанное время. Десятиминутный всплеск правило переждало, а на графике в Grafana он виден.', 'The field `for` requires the expression to stay true for the whole time given. The rule waited out the ten-minute spike, while the Grafana chart still shows it.')],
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
      { id: 'list', text: bi('сработавшие правила собираются в один список в Alerta', 'the rules that fired are collected into one list in Alerta'), correct: true, why: bi('Alertmanager отправляет все оповещения в Alerta, а она уже пересылает их дальше.', 'Alertmanager sends every alert to Alerta, which then forwards them.') },
      { id: 'telegram', text: bi('в Telegram оповещения уходят, если в `alerta.alerts.telegram` заданы бот и чат', 'alerts go to Telegram when a bot and a chat are set in `alerta.alerts.telegram`'), correct: true, why: bi('Поле `disabledSeverity` там же позволяет не пересылать, например, уровень informational.', 'The field `disabledSeverity` next to them lets you skip, for example, the level informational.') },
      { id: 'rules', text: bi('правила для Postgres команда пишет сама, иначе их нет', 'the team writes the rules for Postgres itself, otherwise there are none'), why: bi('Платформа поставляет правила CloudNativePG и общие правила Kubernetes, например о заполнении тома и исчерпании квоты.', 'The platform ships the CloudNativePG rules and general Kubernetes rules, for example about a filling volume and an exhausted quota.') },
      { id: 'grafana', text: bi('оповещение срабатывает, как только линия на панели Grafana пересекла порог', 'an alert fires as soon as a line on a Grafana dashboard crosses a threshold'), why: bi('Панели только рисуют метрики. Срабатывают правила, которые проверяет vmalert, и только после срока `for`.', 'Dashboards only draw metrics. Rules evaluated by vmalert fire, and only after their `for` time.') },
    ],
    concepts: ['cozy.alerta', 'cozy.alert-rule'],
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
    email:
      to: ""`;

export const metricsDashboards = lesson({
  slug: 'metrics-dashboards',
  title: bi('Метрики и панели тенанта', 'The tenant’s metrics and dashboards'),
  summary: bi(
    'Мониторинг тенанта хранит метрики в VictoriaMetrics и показывает их на готовых панелях Grafana по приложениям, а с версии 1.8 и во вкладке Metrics приложения в консоли. Правила оповещения проверяет vmalert, сработавшие оповещения собирает Alerta и пересылает в Telegram, Slack или на почту.',
    'A tenant’s monitoring keeps metrics in VictoriaMetrics and shows them on ready Grafana dashboards per application, and since version 1.8 also in an application’s Metrics tab in the console. vmalert evaluates the alert rules, and Alerta collects the alerts that fired and forwards them to Telegram, Slack or email.',
  ),
  introduces: ['cozy.tenant-dashboards', 'cozy.alert-rule', 'cozy.alerta'],
  uses: ['cozy.tenant-monitoring', 'cozy.tenant', 'cozy.application', 'cozy.console', 'cozy.cloudnative-pg', 'cozy.tenant-quota'],
  minutes: 25,
  sources: src([S.monitoring, S.alerting, S.monitoringChart, S.dashboards, S.alerts, S.cnpgAlerts, S.alerta, S.runbooks, S.changelog]),
  sections: [
    text(
      'hook',
      'Покупатели жалуются, что в обеденные часы оформление заказа идёт медленно. Без графиков команда «Заказы» может только гадать, где узкое место: в базе, в кэше или во фронтенде. В этом уроке вы узнаете, где лежат метрики тенанта academy, какие панели для его приложений платформа уже нарисовала, как правило оповещения превращает рост на графике в сообщение в чате команды и где эти сообщения собираются. С этим вы в лабораторной нагрузите базу и найдёте нагрузку на панели, в оповещениях и в журналах.',
      'Customers complain that checkout is slow at lunchtime. Without charts team Orders can only guess where the bottleneck is: in the database, in the cache or in the frontend. In this lesson you will learn where tenant academy’s metrics are kept, which dashboards the platform has already drawn for its applications, how an alert rule turns a rise on a chart into a message in the team’s chat, and where those messages are collected. With this, in the lab you will put load on the database and find that load on a dashboard, in the alerts and in the logs.',
      'hook',
    ),
    text(
      'stack',
      '[[cozy.tenant-monitoring|Мониторинг тенанта]] вы видели в курсе «Основы Cozystack»: флаг `monitoring: true`, который ставит родительский тенант, даёт тенанту собственный стек, а без него данные уходят в мониторинг ближайшего предка, и команда их не видит. Платформенная команда «Веллума» включила тенанту academy собственный мониторинг, и в нём работают три хранилища и Grafana. VictoriaMetrics хранит метрики в двух хранилищах: `shortterm` держит точки с шагом 15 секунд три дня, а `longterm` держит точки с шагом пять минут 14 дней. VictoriaLogs хранит журналы, о которых пойдёт речь в следующем уроке. Grafana открывается по имени `grafana.<домен тенанта>`, если в значениях мониторинга не задано другое.\n\nМетрики собирает не команда. Агент метрик платформы опрашивает поды приложений тенанта и записывает результаты в его хранилище, а с версии 1.8 к каждому ряду добавляются метки приложения, которому принадлежит под. Поэтому платформа может поставить [[cozy.tenant-dashboards|панели тенанта]] заранее, по одной на вид приложения:',
      'You saw [[cozy.tenant-monitoring|tenant monitoring]] in the course Cozystack Fundamentals: the flag `monitoring: true`, set by the parent tenant, gives a tenant a stack of its own, and without it the data goes to the monitoring of the nearest ancestor, where the team cannot see it. Vellum’s platform team turned on tenant academy’s own monitoring, and three stores and Grafana run in it. VictoriaMetrics keeps metrics in two storages: `shortterm` keeps points with a 15-second step for three days, and `longterm` keeps points with a five-minute step for 14 days. VictoriaLogs keeps the logs, which the next lesson covers. Grafana opens at the name `grafana.<tenant domain>` unless the monitoring’s values set another one.\n\nThe team does not collect metrics itself. The platform’s metrics agent scrapes the pods of the tenant’s applications and writes the results into the tenant’s storage, and since version 1.8 every series gets the labels of the application the pod belongs to. That lets the platform ship [[cozy.tenant-dashboards|tenant dashboards]] in advance, one per kind of application:',
    ),
    figure('dashboards', DASHBOARDS),
    text(
      'console-metrics',
      'Для базы `orders` нужна панель `db/cloudnativepg`: на ней видны подключения, транзакции, отставание реплики и размер базы, а загрузка процессора и памяти подов есть на общих панелях Kubernetes в той же Grafana. Если открывать Grafana не хочется, в консоли версии 1.8 у страницы приложения есть вкладка Metrics с графиками процессора и памяти каждого пода и сетевого трафика всего приложения.',
      'For the database `orders` the dashboard `db/cloudnativepg` is the one: it shows connections, transactions, replica lag and database size, while the CPU and memory load of the pods is on the general Kubernetes dashboards of the same Grafana. If you would rather not open Grafana, the 1.8 console has a Metrics tab on an application’s page with CPU and memory charts for every pod and network charts for the whole application.',
    ),
    quiz('check-retention', 'cozy.q.c1-m12-retention'),
    text(
      'rules',
      'Смотреть на графики весь день никто не будет, поэтому рост, который требует внимания, замечает [[cozy.alert-rule|правило оповещения]]. Правило — выражение над метриками с длительностью `for` и уровнем важности `severity`. Компонент vmalert мониторинга проверяет каждое правило раз в 15 секунд, и если выражение остаётся истинным дольше `for`, правило срабатывает. Правила команде писать не нужно: платформа поставляет правила CloudNativePG для Postgres и общие правила Kubernetes. Вот как устроено правило, которое замечает, что процессу не хватает процессора:',
      'Nobody watches charts all day, so a rise that needs attention is noticed by an [[cozy.alert-rule|alert rule]]. A rule is an expression over metrics with a duration `for` and a severity level `severity`. The monitoring’s vmalert component evaluates every rule every 15 seconds, and when the expression stays true longer than `for`, the rule fires. The team does not have to write rules: the platform ships the CloudNativePG rules for Postgres and general Kubernetes rules. This is how the rule that notices a process short of CPU is built:',
    ),
    figure('rule', RULE),
    text(
      'rule-read',
      'Выражение делит число периодов, в которые ядро притормаживало контейнер из-за лимита процессора, на число всех периодов за пять минут. Если доля больше четверти пятнадцать минут подряд, правило срабатывает с уровнем informational. Рядом лежат правила `KubePersistentVolumeFillingUp`, которое срабатывает, когда на томе остаётся меньше 3 % места, `KubeQuotaAlmostFull` для квоты, занятой больше чем на 90 %, и `KubePodCrashLooping` для пода, который раз за разом перезапускается.',
      'The expression divides the number of periods in which the kernel throttled a container because of its CPU limit by the number of all periods over five minutes. If the share stays above a quarter for fifteen minutes in a row, the rule fires with the level informational. Next to it are the rules `KubePersistentVolumeFillingUp`, which fires when less than 3% of a volume is left, `KubeQuotaAlmostFull` for a quota more than 90% used, and `KubePodCrashLooping` for a pod that restarts again and again.',
    ),
    quiz('check-for', 'cozy.q.c1-m12-for'),
    text(
      'alerta',
      'Сработавшее правило отправляет оповещение в Alertmanager, а тот передаёт его в [[cozy.alerta|Alerta]], веб-приложение мониторинга тенанта со списком всех оповещений. Alerta пересылает их туда, где команда их увидит. Бот и чат Telegram, адрес Slack или почту задают значения `alerta.alerts` мониторинга, а поле `disabledSeverity` отсекает уровни, о которых команда не хочет получать сообщения:',
      'A rule that fires sends an alert to Alertmanager, which passes it to [[cozy.alerta|Alerta]], the web application of the tenant’s monitoring with the list of all alerts. Alerta forwards them to where the team will see them. The Telegram bot and chat, the Slack address or the email are set in the monitoring’s values `alerta.alerts`, and the field `disabledSeverity` drops the levels the team does not want messages about:',
    ),
    figure('alerta-values', ALERTA),
    quiz('check-alerta', 'cozy.q.c1-m12-alerta'),
    ...more(
      text(
        'cnpg-rules',
        'Правила CloudNativePG следят за тем, что видно только изнутри PostgreSQL. `LongRunningTransaction` срабатывает на транзакцию, которая идёт слишком долго, `BackendsWaiting` — на подключения, которые долго ждут блокировку, `PGReplication` — на отставание реплики, `CNPGClusterOffline` — когда у базы не осталось работающих экземпляров. Для каждого правила в сообщении есть ссылка на описание с порядком действий.',
        'The CloudNativePG rules watch what is visible only from inside PostgreSQL. `LongRunningTransaction` fires on a transaction that runs too long, `BackendsWaiting` on connections that wait for a lock too long, `PGReplication` on replica lag, and `CNPGClusterOffline` when the database has no working instances left. Each rule’s message links to a description with the steps to take.',
      ),
    ),
    summary(
      'Метрики тенанта собирает агент платформы и хранит VictoriaMetrics: подробно три дня в `shortterm` и с шагом пять минут две недели в `longterm`. Готовые панели Grafana есть для каждого вида приложения, а вкладка Metrics в консоли показывает процессор и память подов приложения. Правило оповещения срабатывает, когда его выражение остаётся истинным дольше `for`; правила для Postgres и Kubernetes поставляет платформа, а Alerta собирает сработавшие оповещения и пересылает их туда, куда указывают значения `alerta.alerts`.',
      'The platform’s agent collects a tenant’s metrics, and VictoriaMetrics keeps them: in detail for three days in `shortterm` and with a five-minute step for two weeks in `longterm`. There are ready Grafana dashboards for every kind of application, and the Metrics tab in the console shows the CPU and memory of an application’s pods. An alert rule fires when its expression stays true longer than `for`; the platform ships the rules for Postgres and Kubernetes, and Alerta collects the alerts that fired and forwards them to where the values `alerta.alerts` point.',
    ),
  ],
});
