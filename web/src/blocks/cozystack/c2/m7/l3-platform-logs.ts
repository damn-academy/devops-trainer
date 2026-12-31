// Module 7, lesson 3 «Журналы платформы». Collection: packages/system/
// monitoring-agents/values.yaml of v1.8.0, fluent-bit inputs kube.*, events.*
// (kubernetes_events) and audit.* (:389–401), outputs to
// vlinsert-generic.<global.target>.svc:9481 with the stream fields quoted in
// the lesson (:423–449) and log_source container_log / kube_events /
// audit_log (:507–530). Without root monitoring the logs are dropped:
// packages/core/platform/values.yaml:836–849 (issue #3181). The query path
// through the API server's service proxy is that of golden
// stand-recheck-2026-12-24/02-audit-policy-and-collection.txt. Flux runs as
// the all-in-one pod of flux-aio in cozy-fluxcd (packages/core/flux-aio/
// flux-aio.cue); cozystack-operator is a Deployment in cozy-system
// (transcripts/01-platform-overview.txt:13). LogsQL syntax: VictoriaLogs docs.
// Review round 29.12.2026: with root monitoring off, the fluent-bit log writes
// «no upstream connections available to vlinsert-generic.tenant-root.svc:9481»
// for every chunk (stand-recheck-2026-12-24/02-audit-policy-and-collection.txt:101–108);
// monitoring.rootEnabled of the platform package must match the monitoring
// of tenant-root, else the vlinsert-generic ExternalName in cozy-monitoring is
// not created or dead-ends (packages/core/platform/values.yaml:836–850).
// helm-controller writes the error of an attempt into the Released condition
// and the HelmRelease events; on a readiness timeout it says only «timed
// out», and the cause is in the component's pods and events (Flux docs).
// Traces: the Monitoring application renders VictoriaTraces and the OTLP
// collector only when tracingStorages has an entry (empty by default,
// packages/extra/monitoring/values.yaml:127–148), the collector Service is
// otel-traces (templates/workloadmonitors.yaml:190; ports 4317 gRPC and 4318
// HTTP per the documentation v1.8 operations/services/monitoring/
// distributed-tracing.md); tracingCentral of the tenant sends spans to the
// store of tenant-root (the render failure shows on HelmRelease monitoring-system,
// stand-c2-2026-12-30/14), which needs tracingCentralHost: true and a cluster-mode
// entry named generic there, else the tenant's monitoring render fails
// (packages/apps/tenant/values.yaml:16–17; extra/monitoring/values.yaml:130).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const LOGS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m7-logs-where',
    bi('HelmRelease пакета платформы третий час не готов, а в его условиях только «install retries exhausted». Где оператор платформы ищет подробности?', 'A platform package’s HelmRelease has not been ready for three hours, and its conditions say only `install retries exhausted`. Where does the platform operator look for details?'),
    options(
      [bi('В журнале контейнера `helm-controller` пода Flux в `cozy-fluxcd`, через VictoriaLogs тенанта `tenant-root`', 'In the log of the `helm-controller` container of the Flux pod in `cozy-fluxcd`, through VictoriaLogs of the tenant `tenant-root`'), bi('HelmRelease устанавливает helm-controller, и в его журнале остаются ошибки каждой попытки, а не только итог в условиях. Если же попытки прерывались, потому что истекало время ожидания готовности, причину ищут в журналах и событиях подов самого компонента.', 'A HelmRelease is installed by helm-controller, and its log keeps the errors of every attempt, not only the outcome in the conditions. If the attempts ended on a readiness timeout, the cause is looked for in the logs and events of the component’s own pods.')],
      [bi('В журнале `cozystack-operator` в `cozy-system`, потому что этот HelmRelease создал и обновляет оператор Cozystack', 'In the log of `cozystack-operator` in `cozy-system`, because the Cozystack operator created this HelmRelease and keeps updating it'), bi('Оператор Cozystack создаёт HelmRelease из пакетов, а устанавливает их Flux. Ошибка установки окажется в журнале helm-controller.', 'The Cozystack operator creates HelmReleases from packages, while Flux installs them. An install error ends up in helm-controller’s log.')],
      [bi('В VictoriaLogs тенанта клиента, чьё приложение ставит этот пакет', 'In VictoriaLogs of the customer tenant whose application this package installs'), bi('Журналы пространств имён `cozy-*` уходят только в VictoriaLogs `tenant-root`.', 'The logs of the `cozy-*` namespaces go only to VictoriaLogs of `tenant-root`.')],
    ),
    ['cozy.platform-logs', 'cozy.flux'],
  ),
  mcq(
    'cozy.q.c2-m7-logs-empty',
    bi('В новой установке запрос к VictoriaLogs `tenant-root` возвращает пустой ответ на любой поток, хотя поды fluent-bit работают на всех узлах. Что проверить первым?', 'In a new installation a query to VictoriaLogs of `tenant-root` returns an empty answer for any stream, although the fluent-bit pods run on every node. What do you check first?'),
    options(
      [bi('Включён ли мониторинг у тенанта `tenant-root`', 'Whether monitoring is on in the tenant `tenant-root`'), bi('Без мониторинга корневого тенанта адрес `vlinsert-generic`, куда пишет fluent-bit, никуда не ведёт, и журналы теряются. Ни API, ни консоль об этом не сообщают, но журнал самого fluent-bit пишет «no upstream connections available to vlinsert-generic…», а значение `monitoring.rootEnabled` пакета платформы должно совпадать с `monitoring` тенанта `tenant-root`.', 'Without the root tenant’s monitoring, the `vlinsert-generic` address fluent-bit writes to leads nowhere, and the logs are lost. Neither the API nor the console reports it, but the log of fluent-bit itself writes `no upstream connections available to vlinsert-generic…`, and the value `monitoring.rootEnabled` of the platform package has to match `monitoring` of the tenant `tenant-root`.')],
      [bi('Хватает ли места на дисках узлов', 'Whether the nodes’ disks have room'), bi('fluent-bit читает журналы контейнеров и отправляет их дальше, а не копит на узле.', 'fluent-bit reads the container logs and sends them on, rather than keeping them on the node.')],
      [bi('Права суперадминистратора на чтение журналов тенанта `tenant-root`', 'The super-admin’s permission to read the logs of the tenant `tenant-root`'), bi('Пустой ответ без ошибки доступа говорит о том, что журналов нет, а не о правах.', 'An empty answer with no access error means there are no logs; it says nothing about permissions.')],
    ),
    ['cozy.platform-logs'],
  ),
  {
    id: 'cozy.q.c2-m7-logs-fill',
    kind: 'fill-command',
    prompt: bi('Допишите запрос LogsQL, который покажет строки журнала пода `cozystack-operator` за последний час.', 'Complete the LogsQL query that shows the log lines of the `cozystack-operator` pod for the last hour.'),
    template: '_time:1h kubernetes_namespace_name:cozy-system ___:cozystack-operator*',
    answers: ['kubernetes_pod_name'],
    misconceptions: [
      { match: 'kubernetes_container_name', why: bi('Имя контейнера тоже поле потока, но у пода оператора Cozystack оно не обязано совпадать с именем пода. Под ищут по полю `kubernetes_pod_name`.', 'The container name is a stream field too, but in the Cozystack operator’s pod it need not match the pod name. You find a pod by the `kubernetes_pod_name` field.') },
      { match: '^\\s*pod\\s*$', why: bi('Поля потока fluent-bit пишет с приставкой `kubernetes_`.', 'fluent-bit writes the stream fields with the prefix `kubernetes_`.') },
    ],
    explain: bi('Имя пода Deployment заканчивается случайным суффиксом, поэтому в запросе стоит звёздочка.', 'A Deployment’s pod name ends in a random suffix, which is why the query has a star.'),
    concepts: ['cozy.platform-logs'],
  },
];

/** packages/system/monitoring-agents/values.yaml:423–449 of v1.8.0: where fluent-bit sends what. */
const OUTPUTS = `- name: http
  Match kube.*
  Host vlinsert-generic.{{ .Values.global.target }}.svc
  port 9481
  uri /insert/jsonline?_stream_fields=log_source,stream,kubernetes_pod_name,kubernetes_container_name,kubernetes_namespace_name,apps_cozystack_io_application_group,apps_cozystack_io_application_kind,apps_cozystack_io_application_name&_msg_field=log&_time_field=date
- name: http
  Match events.*
  Host vlinsert-generic.{{ .Values.global.target }}.svc
  port 9481
  uri /insert/jsonline?_stream_fields=log_source,reason,metadata_namespace,metadata_name&_msg_field=message&_time_field=date
- name: http
  Match audit.*
  Host vlinsert-generic.{{ .Values.global.target }}.svc
  port 9481
  uri /insert/jsonline?_stream_fields=log_source,stage,user_username,verb,requestUri&_msg_field=requestURI&_time_field=date`;

/** The query path of golden stand-recheck-2026-12-24/02, with the queries of this lesson. */
const QUERY = `# vl() turns a LogsQL query into a URL parameter
$ vl() { python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))' "$1"; }
$ VL=/api/v1/namespaces/tenant-root/services/vlselect-generic:9471/proxy/select/logsql/query

# helm-controller of Flux: errors of the last hour
$ kubectl get --raw "$VL?query=$(vl '_time:1h kubernetes_namespace_name:cozy-fluxcd kubernetes_container_name:helm-controller error')&limit=50"

# cozystack-operator
$ kubectl get --raw "$VL?query=$(vl '_time:1h kubernetes_namespace_name:cozy-system kubernetes_pod_name:cozystack-operator*')&limit=50"

# Kubernetes events of one namespace
$ kubectl get --raw "$VL?query=$(vl '_time:6h log_source:kube_events metadata_namespace:cozy-keycloak')&limit=50"`;

export const platformLogs: Lesson = {
  id: `${BLOCK}.platform-logs`,
  block: BLOCK,
  title: bi('Журналы платформы', 'The platform’s logs'),
  summary: bi(
    'Журналы всех контейнеров платформы, события Kubernetes и журнал аудита fluent-bit собирает в VictoriaLogs тенанта `tenant-root`. Урок показывает, по каким полям там искать, где лежат журналы оператора Cozystack и контроллеров Flux и почему без мониторинга корневого тенанта журналы теряются.',
    'fluent-bit collects the logs of every platform container, the Kubernetes events and the audit log into VictoriaLogs of the tenant `tenant-root`. The lesson shows which fields to search by there, where the logs of the Cozystack operator and the Flux controllers are, and why the logs are lost without the root tenant’s monitoring.',
  ),
  introduces: ['cozy.platform-logs'],
  uses: ['cozy.console-logs', 'cozy.cozystack-operator', 'cozy.flux', 'cozy.root-tenant', 'cozy.package-helmrelease', 'k8s.events', 'k8s.pod', 'k8s.namespace'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.agentsValues, HEALTH.fluxAio, HEALTH.logsqlDocs, HEALTH.monitoringValues, S.tenantValues]),
  sections: [
    text(
      'hook',
      'Условия HelmRelease и события Kubernetes говорят, что сломалось, но не всегда говорят почему. helm-controller записывает ошибку попытки в условие `Released=False` и в события HelmRelease, а «install retries exhausted» означает только, что попытки кончились. Если установка прервалась, потому что истекло время ожидания готовности, и условие, и журнал контроллера скажут лишь «timed out», а причину покажут поды и события самого компонента. По умолчанию API-сервер хранит события час, а под компонента или контроллера мог за это время перезапуститься, и `kubectl logs` покажет уже чистый журнал нового пода. Поэтому платформа хранит журналы и события отдельно от подов и дольше, чем существуют сами поды.',
      'A HelmRelease’s conditions and the Kubernetes events say what broke, but not always why. helm-controller writes the error of an attempt into the `Released=False` condition and the HelmRelease events, while `install retries exhausted` means only that the attempts ran out. If an install failed on a readiness timeout, both the condition and the controller log say only `timed out`, and the cause shows in the pods and events of the component itself. By default the API server keeps events for an hour, and the pod of the component or the controller may have restarted in the meantime, so `kubectl logs` shows only the fresh log of the new pod. That is why the platform keeps logs and events apart from pods and for longer than the pods live.',
      'hook',
    ),
    text(
      'collect',
      `В курсе «Cozystack для команд приложений» вы читали [[cozy.console-logs|журналы приложений в консоли]] ([урок «Журналы в консоли»](${c1Link('console-logs')})). [[cozy.platform-logs|Журналы платформы]] собирает тот же fluent-bit пакета \`monitoring-agents\`, который работает на каждом узле. Он читает строки всех контейнеров, события Kubernetes и журнал аудита API-сервера и отправляет их в VictoriaLogs тенанта \`tenant-root\` тремя потоками:`,
      `In the course Cozystack for Application Teams you read [[cozy.console-logs|application logs in the console]] ([lesson “Logs in the console”](${c1Link('console-logs')})). [[cozy.platform-logs|Platform logs]] are collected by the same fluent-bit of the \`monitoring-agents\` package, which runs on every node. It reads the lines of every container, the Kubernetes events and the API server’s audit log, and sends them to VictoriaLogs of the tenant \`tenant-root\` in three streams:`,
    ),
    figure('collect-out', OUTPUTS),
    text(
      'fields',
      'Параметр `_stream_fields` перечисляет поля, по которым VictoriaLogs раскладывает строки на потоки, и по ним же быстрее всего искать. Для контейнеров это пространство имён, под и контейнер, а для приложений Cozystack ещё группа, вид и имя приложения, так что журнал базы клиента находится по её имени. Поле `log_source` отличает строки контейнеров (`container_log`) от событий (`kube_events`) и аудита (`audit_log`), а текст строки лежит в поле `_msg`.',
      'The `_stream_fields` parameter lists the fields by which VictoriaLogs sorts lines into streams, and they are also the fastest to search by. For containers these are the namespace, the pod and the container, and for Cozystack applications also the application’s group, kind and name, so the log of a customer’s database is found by its name. The `log_source` field tells container lines (`container_log`) apart from events (`kube_events`) and the audit log (`audit_log`), and the line’s text is in the `_msg` field.',
    ),
    quiz('check-where', 'cozy.q.c2-m7-logs-where'),
    text(
      'components',
      'Чаще всего оператору платформы нужны журналы двух компонентов. Первый из них, оператор Cozystack, работает как Deployment `cozystack-operator` в пространстве имён `cozy-system` и превращает пакеты в HelmRelease. Flux работает одним подом `flux` в `cozy-fluxcd`, где каждый контроллер — отдельный контейнер, и HelmRelease устанавливает контейнер `helm-controller`. VictoriaLogs отвечает на запросы LogsQL, и до неё можно дойти через прокси сервисов API-сервера, тем же путём, каким в уроке о журнале аудита читали его записи:',
      'The platform operator most often needs the logs of two components. The first of them, the Cozystack operator, runs as the Deployment `cozystack-operator` in the namespace `cozy-system` and turns packages into HelmReleases. Flux runs as one pod `flux` in `cozy-fluxcd`, where every controller is a separate container, and HelmReleases are installed by the `helm-controller` container. VictoriaLogs answers LogsQL queries and can be reached through the API server’s service proxy, the same way you read the audit log’s records in the lesson on the audit log:',
    ),
    figure('query-out', QUERY),
    text(
      'query-how',
      'Каждый запрос LogsQL — это набор условий через пробел, и строка должна удовлетворить всем. `_time:1h` ограничивает время, `поле:значение` выбирает поток, звёздочка в конце значения ищет по началу, а слово без поля ищется в тексте строки. Тот же запрос можно ввести в Grafana `tenant-root`, где у VictoriaLogs есть свой источник данных.',
      'Every LogsQL query is a set of conditions separated by spaces, and a line has to meet all of them. `_time:1h` limits the time, `field:value` picks a stream, a star at the end of a value matches by prefix, and a word without a field is searched for in the line’s text. You can enter the same query in `tenant-root`’s Grafana, where VictoriaLogs has its own data source.',
    ),
    quiz('check-fill', 'cozy.q.c2-m7-logs-fill'),
    text(
      'empty',
      'Журналы собираются, только пока у тенанта `tenant-root` включён мониторинг. Адрес `vlinsert-generic`, куда пишет fluent-bit, ведёт в VictoriaLogs корневого тенанта, и если мониторинг там выключен, fluent-bit не может доставить строки, и они пропадают. В API и в консоли ошибки нет, а журнал самого fluent-bit называет причину: команда `kubectl logs -n cozy-monitoring ds/monitoring-agents-fluent-bit` показывает на каждую порцию строк «no upstream connections available to vlinsert-generic…». Второе условие лежит в значениях пакета платформы: `monitoring.rootEnabled` должно совпадать с `monitoring` тенанта `tenant-root`, иначе адрес `vlinsert-generic` в `cozy-monitoring` не создаётся или ведёт в выключенный мониторинг. Значения пакета платформы описывают это прямо и ссылаются на задачу 3181 в трекере Cozystack, поэтому пустой ответ VictoriaLogs в новой установке первым делом проверяют здесь.',
      'Logs are collected only while monitoring is on in the tenant `tenant-root`. The `vlinsert-generic` address fluent-bit writes to leads to the root tenant’s VictoriaLogs, and if monitoring is off there, fluent-bit cannot deliver the lines and loses them. The API and the console show no error, while the log of fluent-bit itself names the cause: `kubectl logs -n cozy-monitoring ds/monitoring-agents-fluent-bit` prints `no upstream connections available to vlinsert-generic…` for every chunk of lines. The second condition lies in the platform package’s values: `monitoring.rootEnabled` has to match `monitoring` of the tenant `tenant-root`, otherwise the `vlinsert-generic` address in `cozy-monitoring` is not created or leads to the switched-off monitoring. The platform package’s values describe this plainly and refer to issue 3181 in the Cozystack tracker, so this is the first place to look when VictoriaLogs returns nothing on a new installation.',
    ),
    quiz('check-empty', 'cozy.q.c2-m7-logs-empty'),
    text(
      'traces',
      'Метрики и журналы платформа собирает всегда, а третий сигнал, трассы запросов, включают по просьбе клиента. Трассировку ставит приложение Monitoring тенанта: если в его значении `tracingStorages` есть хранилище, Monitoring разворачивает хранилище трасс VictoriaTraces и сборщик OpenTelemetry, а приложения клиента отправляют трассы по OTLP на сервис `otel-traces` в своём пространстве имён, на порт 4318 по HTTP или 4317 по gRPC. По умолчанию список пуст, и трассировка выключена. Вместо отдельного хранилища в каждом тенанте трассы можно собирать в общее хранилище `tenant-root`. Для этого у тенанта клиента включают `tracingCentral`, а Monitoring корневого тенанта должен принимать чужие трассы: в нём задают `tracingCentralHost: true` и хранилище с именем `generic` в режиме `cluster`. Если корень к этому не готов, Helm не может собрать шаблоны Monitoring клиента, и приложение не устанавливается, поэтому обращение «трассы не видны» платформенная команда начинает с настроек корня. Текст ошибки показывает не HelmRelease `monitoring`, который ждёт в состоянии Progressing, а вложенный HelmRelease `monitoring-system` в пространстве имён тенанта: его читают командой `kubectl get hr -n <пространство имён тенанта> monitoring-system -o yaml`.',
      'The platform always collects metrics and logs, while the third signal, request traces, is switched on when a customer asks for it. Tracing is set up by the tenant’s Monitoring application: if its value `tracingStorages` holds a store, Monitoring brings up a VictoriaTraces trace store and an OpenTelemetry collector, and the customer’s applications send traces over OTLP to the service `otel-traces` in their own namespace, on port 4318 over HTTP or 4317 over gRPC. By default the list is empty, and tracing is off. Instead of a store in every tenant, traces can be gathered in a shared store of `tenant-root`. For this the customer’s tenant gets `tracingCentral`, and the root tenant’s Monitoring has to accept other tenants’ traces: it is given `tracingCentralHost: true` and a store named `generic` in `cluster` mode. If the root is not ready for it, the customer’s Monitoring does not install, because its templates refuse to render, so when a ticket says “traces are missing”, the platform team checks the root’s settings first. The error text shows not on the HelmRelease `monitoring`, which waits in Progressing, but on the nested HelmRelease `monitoring-system` in the tenant’s namespace, read with `kubectl get hr -n <tenant namespace> monitoring-system -o yaml`.',
    ),
    summary(
      'fluent-bit пакета `monitoring-agents` собирает журналы контейнеров, события Kubernetes и журнал аудита в VictoriaLogs тенанта `tenant-root`, а поля потока позволяют найти журнал любого пода, контейнера или приложения. Журнал оператора Cozystack лежит у пода `cozystack-operator` в `cozy-system`, а ошибки установки HelmRelease — у контейнера `helm-controller` пода Flux в `cozy-fluxcd`. Без мониторинга корневого тенанта журналы теряются, и об этом говорит только журнал самого fluent-bit. Трассы включают по просьбе клиента в его Monitoring, а общее хранилище трасс в `tenant-root` требует настройки корня.',
      'The fluent-bit of the `monitoring-agents` package collects container logs, Kubernetes events and the audit log into VictoriaLogs of the tenant `tenant-root`, and the stream fields let you find the log of any pod, container or application. The Cozystack operator’s log belongs to the `cozystack-operator` pod in `cozy-system`, and HelmRelease install errors to the `helm-controller` container of the Flux pod in `cozy-fluxcd`. Without the root tenant’s monitoring, the logs are lost, and only the log of fluent-bit itself says so. Traces are switched on in the customer’s Monitoring when asked, and a shared trace store in `tenant-root` needs the root set up for it.',
    ),
  ],
};
