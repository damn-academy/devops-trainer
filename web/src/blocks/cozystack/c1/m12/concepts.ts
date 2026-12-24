// Concepts of module 12 «Наблюдаемость и поиск неисправностей»: the tenant's
// dashboards, an alert rule, Alerta, the logs in the console and the typical
// causes for which an application is not Ready. Tenant monitoring
// (`cozy.tenant-monitoring`) and the order of diagnosis (`cozy.app-diagnosis`)
// are C0's. Facts: packages/extra/monitoring/values.yaml, packages/system/
// monitoring (dashboards.list, vmalert), packages/system/monitoring-agents/
// alerts, internal/observabilityproxy, the v1.8.0 changelog and goldens 06,
// 08, 09 and 10, Cozystack 1.8.0.

import type { Concept } from '../../../../core/types';
import { concept as c } from '../m10/shared';

export const M12_CONCEPTS: Concept[] = [
  c('cozy.tenant-dashboards', 'metrics-dashboards', ['панели тенанта', 'tenant dashboards'], [
    'Панели тенанта — готовые панели Grafana из мониторинга тенанта, по одной на вид приложения: CloudNativePG для Postgres, Redis, MariaDB, Kafka, ClickHouse, виртуальные машины, контроллеры ingress. Список панелей поставляет платформа, а данные для них агент мониторинга тенанта собирает с экспортёров приложений и пишет в хранилище VictoriaMetrics тенанта; процессора и памяти подов на этих панелях нет, они лежат в мониторинге корневого тенанта.',
    'Tenant dashboards are the prebuilt Grafana dashboards of a tenant’s monitoring, one per kind of application: CloudNativePG for Postgres, Redis, MariaDB, Kafka, ClickHouse, virtual machines, ingress controllers. The platform ships the list of dashboards, and the tenant monitoring’s agent collects the data for them from the applications’ exporters and writes it to the tenant’s VictoriaMetrics storage; the CPU and memory of pods are not on these dashboards, since they are kept in the root tenant’s monitoring.',
  ], { ru: ['панелей тенанта', 'панели Grafana'], en: ['tenant dashboard'] }),
  c('cozy.alert-rule', 'metrics-dashboards', ['правило оповещения', 'alert rule'], [
    'Правило оповещения — выражение над метриками с длительностью `for` и меткой `severity`. Компонент vmalert мониторинга проверяет правило каждые 15 секунд, и если выражение остаётся истинным дольше `for`, правило срабатывает и отправляет оповещение в Alertmanager, а оттуда в Alerta.',
    'An alert rule is an expression over metrics with a duration `for` and a `severity` label. The monitoring’s vmalert component evaluates the rule every 15 seconds, and when the expression stays true longer than `for`, the rule fires and sends an alert to Alertmanager and from there to Alerta.',
  ], { ru: ['правила оповещения', 'правило оповещения', 'правил оповещения'], en: ['alert rules'] }),
  c('cozy.alerta', 'metrics-dashboards', ['Alerta', 'Alerta'], [
    'Alerta — веб-приложение мониторинга тенанта, которое собирает сработавшие оповещения в один список и пересылает их в Telegram и Slack; почту отправляет сам Alertmanager, и только для отмеченных правил. Куда пересылать и какие уровни важности не пересылать, задают значения `alerta.alerts` приложения Monitoring, а меняет их пользователь с уровнем `super-admin` в этом или в родительском тенанте.',
    'Alerta is a web application of a tenant’s monitoring that collects the alerts that fired into one list and forwards them to Telegram and Slack; Alertmanager itself sends email, and only for marked rules. Where to forward and which severities to skip is set by the values `alerta.alerts` of the Monitoring application, which a user with the `super-admin` level in this tenant or in its parent changes.',
  ]),
  c('cozy.console-logs', 'console-logs', ['журналы в консоли', 'logs in the console'], [
    'Журналы в консоли — страница «Logs» тенанта и вкладка «Logs» приложения в консоли Cozystack 1.8. Fluent Bit собирает строки журналов подов, VictoriaLogs их хранит, а консоль читает их через прокси наблюдаемости, который проверяет права пользователя Kubernetes; фильтр пишут на языке LogsQL.',
    'Logs in the console are the tenant’s Logs page and an application’s Logs tab in the Cozystack 1.8 console. Fluent Bit collects the log lines of pods and VictoriaLogs keeps them, while the console reads them through the observability proxy, which checks the user’s Kubernetes permissions; the filter is written in LogsQL.',
  ], { ru: ['журналов в консоли', 'журналы тенанта в консоли'], en: ['console logs'] }),
  c('cozy.not-ready-causes', 'symptom-to-cause', ['типовые причины неготовности', 'typical causes of a not-ready application'], [
    'Типовые причины неготовности — шесть причин, по которым приложение тенанта чаще всего не становится Ready: не хватает квоты, кончилось место на томе, клиент подключается с неверным или отозванным паролем, не готова зависимость (например, хранилище для бакета), значения не прошли проверку чарта, поду не нашлось узла. У каждой причины свой след, который виден в событии, в строке журнала, в состоянии Credential или в условии приложения.',
    'Typical causes of a not-ready application are the six reasons a tenant’s application most often does not become Ready: the quota is short, the volume is full, a client connects with a wrong or revoked password, a dependency is not ready (such as the storage for a bucket), the values failed the chart’s checks, or a pod found no node. Each cause leaves its own trace: an event, a log line, the state of a Credential or an application condition.',
  ], { ru: ['типовых причин неготовности', 'типовые причины'], en: ['typical causes'] }),
];
