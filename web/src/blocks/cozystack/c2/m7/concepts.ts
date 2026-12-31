// Concepts of module 7 «Здоровье платформы» of course C2: the infrastructure
// dashboards of tenant-root, the VMRule objects of the platform, the
// background of a long-running platform, the root alert of a storm and the
// platform's logs in VictoriaLogs. Checked on Cozystack 1.8.0
// (packages/system/monitoring/dashboards-infra.list; packages/system/
// monitoring-agents/alerts/ and values.yaml; stand-c2-2026-12-24/11).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M7_CONCEPTS: Concept[] = [
  c('cozy.infra-dashboards', 'platform-dashboards', ['панели инфраструктуры', 'infrastructure dashboards'], [
    'Панели инфраструктуры — панели Grafana из списка `dashboards-infra.list` пакета `monitoring`, которые платформа ставит только в тенант `tenant-root`: узлы и их ёмкость, control plane и etcd, Flux, KubeVirt, LINSTOR, сеть между узлами, сам мониторинг и обзор тенантов. По ним платформенная команда каждое утро читает состояние всей установки.',
    'Infrastructure dashboards are the Grafana dashboards listed in `dashboards-infra.list` in the `monitoring` package, which the platform installs only in the tenant `tenant-root`: nodes and their capacity, the control plane and etcd, Flux, KubeVirt, LINSTOR, the network between nodes, the monitoring itself and an overview of tenants. The platform team reads the state of the whole installation from them every morning.',
  ], { ru: ['панелей инфраструктуры', 'панели инфраструктуры', 'панелях инфраструктуры'], en: ['infrastructure dashboard'] }),
  c('cozy.vmrule', 'platform-alerts', ['VMRule', 'VMRule'], [
    'VMRule — это объект оператора VictoriaMetrics, в котором лежат группы правил оповещения. Пакет `monitoring-agents` превращает файлы каталога `alerts/` в объекты VMRule в пространстве имён `cozy-monitoring`, и vmalert тенанта `tenant-root` вычисляет их. В каждом правиле есть выражение, время `for`, метка `severity` и тексты `summary` и `description`.',
    'VMRule is an object of the VictoriaMetrics operator holding groups of alert rules. The `monitoring-agents` package turns the files of its `alerts/` directory into VMRule objects in the namespace `cozy-monitoring`, and the vmalert of the tenant `tenant-root` evaluates them. Every rule has an expression, a `for` time, a `severity` label and the texts `summary` and `description`.',
  ], { ru: ['VMRule'], en: ['VMRules'] }),
  c('cozy.alert-background', 'platform-alerts', ['фон оповещений', 'alert background'], [
    'Фоном называют оповещения, которые горят на долго работающей платформе неделями и не требуют действия ночью. Главный пример — `HelmReleaseSuspended`: на платформе Cozystack 1.8.0, которая проработала 134\u00a0дня, таких оповещений горело 209, и 207 из них касались HelmRelease внутри тенантов. Фон разбирают днём, а ночью отделяют от новых оповещений по времени начала.',
    'Background alerts are the alerts that keep firing for weeks on a long-running platform and need no action at night. The main example is `HelmReleaseSuspended`: on a Cozystack 1.8.0 platform that had run for 134 days, 209 of them were firing, and 207 of these were about HelmReleases inside tenants. The background is worked through during the day, and at night it is told apart from new alerts by their start time.',
  ], { ru: ['фона оповещений', 'фон оповещений', 'фоне'], en: ['background alerts'] }),
  c('cozy.root-alert', 'platform-alerts', ['корневое оповещение', 'root alert'], [
    'Корневое оповещение называет саму причину сбоя, а остальные оповещения той же причины — её следствия. Корень узнают прежде всего по предмету самого нижнего слоя: сначала узел, затем HelmRelease с собственной ошибкой, а не с ожиданием зависимости, и только потом дочернее пространство имён, которого ждёт родитель. Время начала служит лишь подсказкой, потому что раньше других срабатывает правило с коротким `for`. Действие назначают корню, а следствия закрывают, когда корень устранён.',
    'A root alert names the cause of a failure itself, while the other alerts of the same cause are its consequences. The root is recognized above all by the subject of the lowest layer: first a node, then a HelmRelease with its own error rather than a wait for a dependency, and only then a child namespace its parent waits for. The start time is only a hint, because a rule with a short `for` fires before the others. The action goes to the root, and the consequences are closed once the root is fixed.',
  ], { ru: ['корневого оповещения', 'корневое оповещение', 'корневым оповещением'], en: ['root alerts'] }),
  c('cozy.platform-logs', 'platform-logs', ['журналы платформы', 'platform logs'], [
    'Журналы платформы собирает fluent-bit пакета `monitoring-agents` на каждом узле: строки всех контейнеров, события Kubernetes и журнал аудита API-сервера уходят в VictoriaLogs тенанта `tenant-root`. Поля потока `kubernetes_namespace_name`, `kubernetes_pod_name` и `kubernetes_container_name` позволяют найти журнал любого компонента запросом LogsQL, а поле `log_source` отличает строки контейнеров от событий (`kube_events`) и аудита (`audit_log`).',
    'Platform logs are collected by the fluent-bit of the `monitoring-agents` package on every node: the lines of all containers, the Kubernetes events and the API server’s audit log go to VictoriaLogs of the tenant `tenant-root`. The stream fields `kubernetes_namespace_name`, `kubernetes_pod_name` and `kubernetes_container_name` let you find the log of any component with a LogsQL query, and the field `log_source` tells container lines apart from events (`kube_events`) and the audit log (`audit_log`).',
  ], { ru: ['журналов платформы', 'журналы платформы', 'журналах платформы'], en: ['platform log'] }),
];
