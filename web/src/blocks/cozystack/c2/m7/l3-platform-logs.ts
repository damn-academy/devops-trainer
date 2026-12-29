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

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, howto, mcq, options, quiz, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const LOGS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m7-logs-where',
    bi('HelmRelease пакета платформы третий час не готов, а в его условиях только «install retries exhausted». Где оператор ищет подробности?', 'A platform package’s HelmRelease has not been ready for three hours, and its conditions say only «install retries exhausted». Where does the operator look for details?'),
    options(
      [bi('В журнале контейнера `helm-controller` пода Flux в `cozy-fluxcd`, через VictoriaLogs тенанта `tenant-root`', 'In the log of the `helm-controller` container of the Flux pod in `cozy-fluxcd`, through VictoriaLogs of the tenant `tenant-root`'), bi('HelmRelease устанавливает helm-controller, и в его журнале остаются ошибки каждой попытки, а не только итог в условиях.', 'A HelmRelease is installed by helm-controller, and its log keeps the errors of every attempt, not only the outcome in the conditions.')],
      [bi('В журнале `cozystack-operator` в `cozy-system`, потому что этот HelmRelease создал и обновляет оператор Cozystack', 'In the log of `cozystack-operator` in `cozy-system`, because the Cozystack operator created this HelmRelease and keeps updating it'), bi('Оператор Cozystack создаёт HelmRelease из пакетов, а устанавливает их Flux. Ошибка установки окажется в журнале helm-controller.', 'The Cozystack operator creates HelmReleases from packages, while Flux installs them. An install error ends up in helm-controller’s log.')],
      [bi('В VictoriaLogs тенанта клиента, чьё приложение ставит этот пакет', 'In VictoriaLogs of the customer tenant whose application this package installs'), bi('Журналы пространств имён `cozy-*` уходят только в VictoriaLogs `tenant-root`.', 'The logs of the `cozy-*` namespaces go only to VictoriaLogs of `tenant-root`.')],
    ),
    ['cozy.platform-logs', 'cozy.flux'],
  ),
  mcq(
    'cozy.q.c2-m7-logs-empty',
    bi('В новой установке запрос к VictoriaLogs `tenant-root` возвращает пустой ответ на любой поток, хотя поды fluent-bit работают на всех узлах. Что проверить первым?', 'In a new installation a query to VictoriaLogs of `tenant-root` returns an empty answer for any stream, although the fluent-bit pods run on every node. What do you check first?'),
    options(
      [bi('Включён ли мониторинг у тенанта `tenant-root`', 'Whether monitoring is on in the tenant `tenant-root`'), bi('Без мониторинга корневого тенанта адрес `vlinsert-generic`, куда пишет fluent-bit, никуда не ведёт, и журналы теряются без сообщения об ошибке. В значениях пакета платформы это описано прямо.', 'Without the root tenant’s monitoring, the `vlinsert-generic` address fluent-bit writes to leads nowhere, and the logs are lost without an error message. The platform package’s values say so plainly.')],
      [bi('Хватает ли места на дисках узлов', 'Whether the nodes’ disks have room'), bi('fluent-bit читает журналы контейнеров и отправляет их дальше, а не копит на узле.', 'fluent-bit reads the container logs and sends them on, rather than keeping them on the node.')],
      [bi('Права суперадминистратора на чтение журналов тенанта `tenant-root`', 'The super-admin’s right to read the logs of the tenant `tenant-root`'), bi('Пустой ответ без ошибки доступа говорит о том, что журналов нет, а не о правах.', 'An empty answer without an access error says the logs are missing, not that rights are.')],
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
      { match: 'kubernetes_container_name', why: bi('Имя контейнера тоже поле потока, но у пода оператора оно не обязано совпадать с именем пода. Под ищут по полю `kubernetes_pod_name`.', 'The container name is a stream field too, but in the operator’s pod it need not match the pod name. A pod is found by the field `kubernetes_pod_name`.') },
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
  sources: src([HEALTH.agentsValues, HEALTH.fluxAio, HEALTH.logsqlDocs]),
  sections: [
    text(
      'hook',
      'Условия HelmRelease и события Kubernetes говорят, что сломалось, но редко говорят почему: «install retries exhausted» означает только, что попытки кончились. Ошибку каждой попытки контроллер записал в свой журнал, а под контроллера мог за это время перезапуститься, и `kubectl logs` покажет уже чистый журнал нового пода. Поэтому платформа хранит журналы отдельно от подов.',
      'A HelmRelease’s conditions and the Kubernetes events say what broke, but seldom say why: «install retries exhausted» means only that the attempts ran out. The controller wrote the error of every attempt to its log, and the controller’s pod may have restarted in the meantime, so `kubectl logs` shows the clean log of a new pod. That is why the platform keeps logs apart from pods.',
      'hook',
    ),
    text(
      'collect',
      `В курсе «Cozystack для команд приложений» вы читали [[cozy.console-logs|журналы приложений в консоли]] ([урок «Журналы в консоли»](${c1Link('console-logs')})). [[cozy.platform-logs|Журналы платформы]] собирает тот же fluent-bit пакета \`monitoring-agents\`, который работает на каждом узле. Он читает строки всех контейнеров, события Kubernetes и журнал аудита API-сервера и отправляет их в VictoriaLogs тенанта \`tenant-root\` тремя потоками:`,
      `In the course Cozystack for Application Teams you read [[cozy.console-logs|application logs in the console]] ([lesson «Logs in the console»](${c1Link('console-logs')})). [[cozy.platform-logs|Platform logs]] are collected by the same fluent-bit of the \`monitoring-agents\` package, which runs on every node. It reads the lines of every container, the Kubernetes events and the API server’s audit log, and sends them to VictoriaLogs of the tenant \`tenant-root\` in three streams:`,
    ),
    figure('collect-out', OUTPUTS),
    text(
      'fields',
      'Параметр `_stream_fields` перечисляет поля, по которым VictoriaLogs раскладывает строки на потоки, и по ним же быстрее всего искать. Для контейнеров это пространство имён, под и контейнер, а для приложений Cozystack ещё группа, вид и имя приложения, так что журнал базы клиента находится по её имени. Поле `log_source` отличает строки контейнеров (`container_log`) от событий (`kube_events`) и аудита (`audit_log`), а текст строки лежит в поле `_msg`.',
      'The `_stream_fields` parameter lists the fields by which VictoriaLogs sorts lines into streams, and they are also the fastest to search by. For containers these are the namespace, the pod and the container, and for Cozystack applications also the application’s group, kind and name, so the log of a customer’s database is found by its name. The `log_source` field tells container lines (`container_log`) from events (`kube_events`) and the audit (`audit_log`), and the line’s text is in the `_msg` field.',
    ),
    quiz('check-where', 'cozy.q.c2-m7-logs-where'),
    text(
      'components',
      'Чаще всего оператору нужны журналы двух компонентов. Оператор Cozystack работает как Deployment `cozystack-operator` в пространстве имён `cozy-system` и превращает пакеты в HelmRelease. Flux работает одним подом `flux` в `cozy-fluxcd`, где каждый контроллер — отдельный контейнер, и HelmRelease устанавливает контейнер `helm-controller`. VictoriaLogs отвечает на запросы LogsQL, и до неё можно дойти через прокси сервисов API-сервера, тем же путём, каким эталонная запись читала журнал аудита:',
      'The operator most often needs the logs of two components. The Cozystack operator runs as the Deployment `cozystack-operator` in the namespace `cozy-system` and turns packages into HelmReleases. Flux runs as one pod `flux` in `cozy-fluxcd`, where every controller is a separate container, and HelmReleases are installed by the `helm-controller` container. VictoriaLogs answers LogsQL queries and can be reached through the API server’s service proxy, the same way the reference recording read the audit log:',
    ),
    figure('query-out', QUERY),
    howto(
      'query-how',
      'Каждый запрос LogsQL — это набор условий через пробел, и строка должна удовлетворить всем. `_time:1h` ограничивает время, `поле:значение` выбирает поток, звёздочка в конце значения ищет по началу, а слово без поля ищется в тексте строки. Тот же запрос можно ввести в Grafana `tenant-root`, где у VictoriaLogs есть свой источник данных.',
      'Every LogsQL query is a set of conditions separated by spaces, and a line has to meet all of them. `_time:1h` limits the time, `field:value` picks a stream, a star at the end of a value matches by prefix, and a word without a field is searched for in the line’s text. The same query can be entered in the Grafana of `tenant-root`, where VictoriaLogs has its own data source.',
    ),
    quiz('check-fill', 'cozy.q.c2-m7-logs-fill'),
    text(
      'empty',
      'Журналы собираются, только пока у тенанта `tenant-root` включён мониторинг. Адрес `vlinsert-generic`, куда пишет fluent-bit, ведёт в VictoriaLogs корневого тенанта, и если мониторинг там выключен, fluent-bit отправляет строки в никуда и не сообщает об ошибке. Значения пакета платформы описывают это прямо и ссылаются на задачу 3181 в трекере Cozystack, поэтому пустой ответ VictoriaLogs в новой установке первым делом проверяют здесь.',
      'Logs are collected only while monitoring is on in the tenant `tenant-root`. The `vlinsert-generic` address fluent-bit writes to leads to the root tenant’s VictoriaLogs, and if monitoring is off there, fluent-bit sends the lines nowhere and reports no error. The platform package’s values describe this plainly and refer to issue 3181 in the Cozystack tracker, so an empty VictoriaLogs answer in a new installation is checked here first.',
    ),
    quiz('check-empty', 'cozy.q.c2-m7-logs-empty'),
    summary(
      'fluent-bit пакета `monitoring-agents` собирает журналы контейнеров, события Kubernetes и журнал аудита в VictoriaLogs тенанта `tenant-root`, а поля потока позволяют найти журнал любого пода, контейнера или приложения. Журнал оператора Cozystack лежит у пода `cozystack-operator` в `cozy-system`, а ошибки установки HelmRelease — у контейнера `helm-controller` пода Flux в `cozy-fluxcd`. Без мониторинга корневого тенанта журналы теряются, не вызывая ошибки.',
      'The fluent-bit of the `monitoring-agents` package collects container logs, Kubernetes events and the audit log into VictoriaLogs of the tenant `tenant-root`, and the stream fields find the log of any pod, container or application. The Cozystack operator’s log belongs to the `cozystack-operator` pod in `cozy-system`, and HelmRelease install errors to the `helm-controller` container of the Flux pod in `cozy-fluxcd`. Without the root tenant’s monitoring, the logs are lost without raising an error.',
    ),
  ],
};
