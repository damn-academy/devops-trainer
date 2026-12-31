// Module 4, lesson 6 «Кто что сделал». The audit log of the platform's API
// server: Talos writes the policy with one rule, level Metadata, and Cozystack
// v1.8.0 ships none of its own, so a record keeps the user, groups, verb,
// object and response code but no request body (stand-recheck-2026-12-24/02,
// parts A and B; pkg/machinery/config/types/v1alpha1/v1alpha1_apiserverconfig.go
// of Talos). Collection: fluent-bit of monitoring-agents tails
// /var/log/audit/kube/*.log and sends it to vlinsert-generic of tenant-root
// (packages/system/monitoring-agents/values.yaml:396–401, :443–452), which
// exists only with monitoring: true on the root tenant (packages/apps/tenant/values.yaml:14;
// 02 part B: a fresh platform drops the chunks; part C: records within seconds).
// Searching: LogsQL in VictoriaLogs of tenant-root by user_username, verb and
// objectRef (02 part C).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const AUDIT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-audit-body',
    bi('Nordline спрашивает, кто удалил его базу `shop` и какие значения были в её заказе до удаления. На что из этого ответит журнал аудита платформы?', 'Nordline asks who deleted its database `shop` and which values its order held before the deletion. Which of these does the platform’s audit log answer?'),
    options(
      [bi('Только на первое, то есть кто, когда и с какого адреса удалил объект', 'Only the first: who deleted the object, when and from which address'), bi('Политика Talos пишет всё на уровне Metadata: пользователя, группы, действие, объект и код ответа, но не тело запроса. Значения заказа надо искать в Git или в копии.', 'The Talos policy writes everything at the Metadata level: the user, groups, action, object and response code, but not the request body. The order’s values have to be found in Git or in a backup.')],
      [bi('На оба вопроса', 'Both questions'), bi('Тела запросов в журнал не попадают: на платформе Cozystack 1.8.0 метку из данных ConfigMap в журнале не нашли.', 'Request bodies do not get into the log: on Cozystack 1.8.0 a test marker placed in a ConfigMap’s data did not appear in the log.')],
      [bi('Ни на один, потому что журнал аудита в Cozystack по умолчанию выключен', 'Neither, because the audit log is switched off in Cozystack by default'), bi('Аудит включён политикой Talos на каждом узле control plane. От пакетов платформы зависит только сбор журнала в VictoriaLogs.', 'Audit is on through the Talos policy on every control plane node. Only collecting the log into VictoriaLogs depends on the platform packages.')],
    ),
    ['cozy.audit-log'],
  ),
  mcq(
    'cozy.q.c2-audit-root',
    bi('На свежей платформе «Веллума» вы ищете в VictoriaLogs `tenant-root` записи аудита за вчерашний день и не находите ни одной. Почему?', 'On Vellum’s fresh platform you look in VictoriaLogs of `tenant-root` for yesterday’s audit records and find none. Why?'),
    options(
      [bi('У корневого тенанта не был включён `monitoring: true`, и fluent-bit отбрасывал записи', 'The root tenant did not have `monitoring: true`, and fluent-bit dropped the records'), bi('Без мониторинга корня нет `vlinsert-generic` в `tenant-root`, и fluent-bit пишет «cannot be retried». Журнал при этом остаётся в файлах на узлах control plane.', 'Without root monitoring there is no `vlinsert-generic` in `tenant-root`, and fluent-bit logs “cannot be retried”. The log itself stays in files on the control plane nodes.')],
      [bi('Журнал аудита хранится только один день', 'The audit log is kept only for one day'), bi('Файлы журнала на узлах хранятся до 30 дней (`--audit-log-maxage=30`), а VictoriaLogs хранит записи по своей настройке хранения.', 'The log files on the nodes are kept for up to 30 days (`--audit-log-maxage=30`), and VictoriaLogs keeps records by its own retention.')],
      [bi('Записи аудита попадают не в `tenant-root`, а в VictoriaLogs тенанта, где выполнялось действие', 'Audit records go not to `tenant-root` but to the VictoriaLogs of the tenant where the action happened'), bi('Аудит всей платформы собирается в одно место, в VictoriaLogs корневого тенанта.', 'The whole platform’s audit goes to one place, the VictoriaLogs of the root tenant.')],
    ),
    ['cozy.audit-log', 'cozy.tenant-monitoring'],
  ),
];

/** stand-recheck-2026-12-24/02, part B: the policy Talos writes and one record. */
const POLICY = `$ talosctl -n 10.244.6.76 read /system/config/kubernetes/kube-apiserver/auditpolicy.yaml
apiVersion: audit.k8s.io/v1
kind: Policy
metadata: {}
rules:
- level: Metadata

$ talosctl -n 10.244.6.76 read /var/log/audit/kube/kube-apiserver.log | grep '"verb":"create"' | tail -1 | jq -c '{level, verb, objectRef, keys: keys}'
{"level":"Metadata","verb":"create","objectRef":{"resource":"subjectaccessreviews","apiGroup":"authorization.k8s.io","apiVersion":"v1"},"keys":["annotations","apiVersion","auditID","kind","level","objectRef","requestReceivedTimestamp","requestURI","responseStatus","sourceIPs","stage","stageTimestamp","user","userAgent","verb"]}`;

/** stand-recheck-2026-12-24/02, part B before root monitoring, then part C after it. */
const COLLECT = `$ kubectl logs -n cozy-monitoring ds/monitoring-agents-fluent-bit --tail=400 | grep -E 'input=audit|vlinsert' | tail -2
[2026/12/24 11:26:20] [ warn] [net] getaddrinfo(host='vlinsert-generic.tenant-root.svc', err=4): Domain name not found
[2026/12/24 11:26:20] [error] [engine] chunk '1-1798111570.601879303.flb' cannot be retried: task_id=28, input=audit > output=http.2

$ kubectl patch -n tenant-root tenants.apps.cozystack.io root --type=merge -p '{"spec":{"monitoring":true}}'
tenant.apps.cozystack.io/root patched

$ kubectl get --raw "/api/v1/namespaces/tenant-root/services/vlselect-generic:9471/proxy/select/logsql/query?query=$(vl 'log_source:audit_log objectRef.name:audit-body-probe verb:create stage:ResponseComplete')&limit=1" | jq -c '{_time, level, verb, user_username, "objectRef.namespace", "objectRef.resource", "responseStatus.code", hasRequestObject: has("requestObject")}'
{"_time":"2026-12-24T11:50:30.023736Z","level":"Metadata","verb":"create","user_username":"admin","objectRef.namespace":"tenant-academy","objectRef.resource":"configmaps","responseStatus.code":"201","hasRequestObject":false}`;

export const audit: Lesson = {
  id: `${BLOCK}.audit`,
  block: BLOCK,
  title: bi('Журнал аудита платформы, или кто что сделал', 'The platform’s audit log, or who did what'),
  summary: bi(
    'API-сервер платформы пишет журнал аудита по политике Talos на уровне Metadata: кто, когда, что и с каким ответом, но без тел запросов. В VictoriaLogs корневого тенанта журнал попадает, только если у него включён мониторинг, и там действия человека ищут по полям `user_username`, `verb` и `objectRef`.',
    'The platform’s API server writes an audit log by the Talos policy at the Metadata level: who, when, what and with which reply, but without request bodies. The log reaches the root tenant’s VictoriaLogs only if its monitoring is on, and there a person’s actions are found by the fields `user_username`, `verb` and `objectRef`.',
  ),
  introduces: [],
  uses: ['cozy.audit-log', 'cozy.talos', 'cozy.tenant-monitoring', 'cozy.root-tenant', 'cozy.tenant-groups'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.auditDocs, S.monitoringAgents, S.tenantValues]),
  sections: [
    text(
      'hook',
      'Через неделю после того, как вы выдали доступ, Nordline пишет, что из его тенанта пропала база, и спрашивает, кто её удалил. Права выданы группам, людей в группах несколько, и ответить можно, только если платформа записала, кто отправил запрос на удаление.',
      'A week after you granted access, Nordline writes that a database has disappeared from its tenant and asks who deleted it. Permissions are given to groups, a group has several people in it, and you can answer only if the platform recorded who sent the delete request.',
      'hook',
    ),
    text(
      'policy',
      'Такую запись ведёт API-сервер платформы. Политику аудита в Cozystack 1.8.0 задаёт не платформа, а Talos, и в ней одно правило: уровень Metadata для всех запросов. Запись хранит пользователя и его группы, адрес, действие, объект с ресурсом, пространством имён и именем, время и код ответа, но не тело запроса и не тело ответа. Поэтому журнал скажет, кто и когда удалил базу, но не скажет, какие значения были в её заказе. Файлы журнала лежат на каждом узле control plane в `/var/log/audit/kube/` и хранятся до 30\u00a0дней:',
      'The platform’s API server keeps this record. In Cozystack 1.8.0 the audit policy is set not by the platform but by Talos, and it has one rule: the Metadata level for all requests. A record keeps the user and their groups, the address, the action, the object with its resource, namespace and name, the time and the response code, but neither the request body nor the response body. So the log tells who deleted the database and when, but not which values its order held. The log files lie on every control plane node in `/var/log/audit/kube/` and are kept for up to 30\u00a0days:',
    ),
    figure('policy-out', POLICY),
    quiz('check-policy', 'cozy.q.c2-audit-body'),
    text(
      'collect',
      'Читать файлы на узлах неудобно, и на платформе их собирает fluent-bit из пакета `monitoring-agents`: он читает журнал аудита и отправляет его в VictoriaLogs корневого тенанта. Это хранилище появляется, только когда у тенанта `root` включён `monitoring: true`, а свежая установка оставляет его выключенным. Пока мониторинга нет, fluent-bit не находит адрес и отбрасывает записи, а после включения записи появляются в хранилище за секунды. Каждой строке fluent-bit ставит поле `log_source`, которое говорит, откуда строка пришла: записи аудита получают значение `audit_log`, строки контейнеров значение `container_log`, а события Kubernetes значение `kube_events`. Действия человека ищут запросом LogsQL по записям `audit_log` и полям `user_username`, `verb` и `objectRef.*`:',
      'Reading files on the nodes is awkward, so on the platform fluent-bit from the package `monitoring-agents` collects them: it reads the audit log and sends it to the root tenant’s VictoriaLogs. That store appears only when the `root` tenant has `monitoring: true`, and a fresh install leaves it off. While there is no monitoring, fluent-bit cannot resolve the address and drops the records, and once it is on, records appear in the store within seconds. fluent-bit gives every line a `log_source` field that says where the line came from: audit records get the value `audit_log`, container lines the value `container_log`, and Kubernetes events the value `kube_events`. A person’s actions are found with a LogsQL query over the `audit_log` records by the fields `user_username`, `verb` and `objectRef.*`:',
    ),
    figure('collect-out', COLLECT),
    // p36 Ханна (31.12.2026): the lesson opens with «who deleted shop» but showed no query for it, `vl` was not explained,
    // and the issuer prefix of a Keycloak user in user_username was not named. `vl`: stand-recheck-2026-12-24/02:9; fields
    // verb, objectRef.resource, objectRef.name: the keys of the records there (:33–42); quoting a value: workshop-2026-12-23/20:64;
    // the OIDC name `<issuer>#<preferred_username>`: kube-apiserver with oidc-username-claim preferred_username and no prefix
    // (hack/e2e-prepare-cluster.bats:177–181 of v1.8.0), as the terminal of the lab «Onboard the Analytics team» shows.
    text(
      'find',
      'В этой записи `vl` — короткая функция оболочки, которая кодирует запрос LogsQL для адреса, например командой `jq -rn --arg q "$1" \'$q|@uri\'`; без неё пробелы и двоеточия запроса сломали бы адрес. Чтобы ответить Nordline, кто удалил базу `shop`, в ту же команду подставляют запрос `log_source:audit_log verb:delete objectRef.resource:postgreses objectRef.name:shop`, и поле `user_username` найденной записи назовёт того, кто удалил базу. Пользователь Keycloak попадает в это поле не коротким именем, а под тем именем, которое ему дал API-сервер: адрес издателя, знак `#` и имя из токена, например `https://keycloak.example.org/realms/cozy#sam`. Поэтому человека ищут запросом `user_username:"https://keycloak.example.org/realms/cozy#sam"`, а по одному `sam` запись не найдётся.',
      'In this recording `vl` is a short shell function that encodes the LogsQL query for the address, for example with `jq -rn --arg q "$1" \'$q|@uri\'`; without it the spaces and colons of the query would break the address. To answer Nordline who deleted the database `shop`, you put the query `log_source:audit_log verb:delete objectRef.resource:postgreses objectRef.name:shop` into the same command, and the `user_username` field of the record found names whoever deleted the database. A Keycloak user does not get into that field by the short name but by the name the API server gave them: the issuer’s address, the sign `#` and the name from the token, for example `https://keycloak.example.org/realms/cozy#sam`. So you look for the person with the query `user_username:"https://keycloak.example.org/realms/cozy#sam"`, and `sam` alone finds no record.',
    ),
    quiz('check-collect', 'cozy.q.c2-audit-root'),
    summary(
      'Политику аудита API-сервера платформы пишет Talos: одно правило уровня Metadata, без тел запросов и ответов. Журнал хранит, кто, когда, с какого адреса и с каким результатом что сделал, и лежит в файлах на узлах control plane до 30\u00a0дней. В VictoriaLogs корневого тенанта его собирает fluent-bit, только если у тенанта `root` включён мониторинг, и там действия человека ищут по `user_username`, `verb` и `objectRef`.',
      'The audit policy of the platform’s API server is written by Talos: one rule at the Metadata level, without request or response bodies. The log keeps who did what, when, from which address and with which result, and lies in files on the control plane nodes for up to 30\u00a0days. fluent-bit collects it into the root tenant’s VictoriaLogs only if the `root` tenant has monitoring on, and there a person’s actions are found by `user_username`, `verb` and `objectRef`.',
    ),
  ],
};
