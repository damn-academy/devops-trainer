// Module 12, lesson 2 «Журналы в консоли». Where the logs of a tenant's pods
// go (Fluent Bit on every node, the tenant's VictoriaLogs, the application
// identity stream fields since 1.8), the console's Logs page and an
// application's Logs tab (LogsQL filter, Pod and Container pickers, the ranges
// 15m/1h/6h/24h, Follow), and why no tenant level reads logs through the
// Kubernetes API: the tenant roles grant no `pods/log` (golden 09, access
// matrix), while the observability proxy asks a SubjectAccessReview for `list`
// on `logs` in the group `cozystack.io` (or `get` on `<plural>/log` for an
// application) and pins every query to the namespace with
// `extra_stream_filters`.
// Facts: golden screenshots/09-logs.png (the page, its title, the filter
// placeholder, the PostgreSQL JSON record and the Sentinel lines),
// transcripts/09-access-levels.txt, internal/observabilityproxy/route.go and
// logsparams.go, packages/system/observability-proxy/templates/
// tenant-clusterroles.yaml (cozy:observability:view aggregated into
// tenant view), the v1.8.0 changelog (#5167, #5214, #5217, #5218, #5220),
// Cozystack 1.8.0. The proxy published at observability-proxy.<host>
// (publishing.exposedServices, off by default): changelog v1.8.0.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, more, options, quiz, src, summary, text } from '../m10/shared';

export const LOGS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m12-logs-where',
    bi(
      'Администратор тенанта academy хочет прочитать журнал основного экземпляра базы `orders` и набирает `kubectl logs postgres-orders-1 -n tenant-academy`. Что он получит и где ему читать журнал?',
      'An administrator of the academy tenant wants to read the log of the primary of the `orders` database and types `kubectl logs postgres-orders-1 -n tenant-academy`. What does the administrator get, and where should the log be read?',
    ),
    options(
      [bi('отказ Forbidden, потому что ни одному уровню доступа тенанта не дано `pods/log`, а журнал читают на странице «Logs» консоли', 'a Forbidden error: no tenant access level is granted `pods/log`, and the log is read on the console’s Logs page'), bi('Роли тенанта не дают подресурс `pods/log` даже уровню `super-admin`. Консоль берёт строки не у kubelet, а из VictoriaLogs через прокси наблюдаемости, и туда пускают начиная с уровня `view`.', 'The tenant roles do not grant the subresource `pods/log` even to the `super-admin` access level. The console takes the lines from VictoriaLogs through the observability proxy, not from the kubelet, which admits the `view` access level and above.')],
      [bi('журнал пода, потому что администратору тенанта разрешено всё в своём пространстве имён', 'the pod’s log: a tenant administrator may do anything in the tenant’s namespace'), bi('Администратор тенанта может заказывать и удалять приложения, но журналы подов через API Kubernetes ему не открыты, как и `exec` в под.', 'A tenant administrator may order and delete applications, but the pods’ logs through the Kubernetes API are closed to the administrator, as is `exec` into a pod.')],
      [bi('отказ, и журнал может прочитать только администратор платформы', 'a rejection, and only the platform administrator can read the log'), bi('Команда читает журналы сама: страница «Logs» в консоли открыта всем уровням тенанта, начиная с `view`.', 'The team reads the logs itself: the Logs page in the console is open to every tenant level starting with `view`.')],
    ),
    ['cozy.console-logs', 'cozy.access-level'],
  ),
  {
    id: 'cozy.q.c1-m12-logs-who',
    kind: 'multi',
    prompt: bi(
      'Кто увидит строки журнала Postgres `orders` из пространства имён `tenant-academy` на странице «Logs» консоли?',
      'Who will see the log lines of Postgres `orders` from the `tenant-academy` namespace on the console’s Logs page? Select all that apply.',
    ),
    options: [
      { id: 'view', text: bi('наблюдатель тенанта academy (уровень `view`)', 'a viewer of the academy tenant (the `view` level)'), correct: true, why: bi('Право читать журналы и метрики платформа добавляет в роль `view`, а от неё его получают все уровни выше.', 'The platform adds permission to read logs and metrics to the `view` role, and every higher level inherits it from there.') },
      { id: 'root', text: bi('администратор тенанта root, родителя academy', 'an administrator of the root tenant, the parent of academy'), correct: true, why: bi('Группы родительского тенанта привязаны к ролям в пространстве имён дочернего, поэтому прокси разрешает им чтение.', 'The parent tenant’s groups are bound to the roles in the child’s namespace, so the proxy lets them read.') },
      { id: 'teama', text: bi('администратор дочернего тенанта teama', 'an administrator of the child tenant teama'), why: bi('У teama нет ролей в пространстве имён `tenant-academy`, поэтому API-сервер ответит прокси отказом: права переходят от родительского тенанта к дочерним, а не обратно.', 'teama has no roles in the `tenant-academy` namespace, so the API server rejects the proxy’s request: permissions pass from a parent tenant to its children, not the other way round.') },
      { id: 'anyone', text: bi('любой пользователь платформы, если знает имя пода', 'any user of the platform who knows the pod’s name'), why: bi('Перед каждым ответом прокси спрашивает API-сервер, может ли пользователь читать журналы в этом пространстве имён, и пользователь без роли тенанта получает отказ.', 'Before every response the proxy asks the API server whether the user may read logs in this namespace, and without a tenant role its request is rejected.') },
    ],
    concepts: ['cozy.console-logs', 'cozy.access-level'],
  },
  mcq(
    'cozy.q.c1-m12-logs-filter',
    bi(
      'Сервис заказов жалуется, что база не принимает его пароль. Вы открыли страницу «Logs» тенанта и выбрали в поле «Pod» основной экземпляр `postgres-orders-1`. Какой фильтр оставит только строки об отказе в проверке пароля?',
      'The order service complains that the database rejects its password. You opened the tenant’s Logs page and picked the primary `postgres-orders-1` in the Pod field. Which filter leaves only the lines about a failed password check?',
    ),
    options(
      ['"password authentication failed"', bi('Фраза в кавычках ищется целиком и в этом порядке слов, а PostgreSQL пишет при неверном пароле строку `password authentication failed for user "web"`.', 'A phrase in quotes is matched whole and in this word order, and PostgreSQL writes the line `password authentication failed for user "web"` on a wrong password.')],
      ['"password failed"', bi('Фраза в кавычках ищется целиком и в этом порядке слов, а в строке PostgreSQL между этими словами стоит `authentication`, поэтому фильтр не найдёт ничего.', 'A phrase in quotes is matched whole and in this word order, and in PostgreSQL’s line the word `authentication` stands between these words, so the filter finds nothing.')],
      ['FATAL', bi('Уровнем FATAL PostgreSQL помечает и другие отказы, например подключение к несуществующей базе, поэтому в выборку попадут и посторонние строки.', 'PostgreSQL marks other rejections with FATAL too, such as a connection to a database that does not exist, so unrelated lines get into the result as well.')],
    ),
    ['cozy.console-logs'],
  ),
];

const LOG_LINES = `Logs — Every application in tenant-academy           15m  1h  6h  24h   Follow
LogsQL filter, e.g. error or "connection refused"   Pod: All   Container: All

4:50:37 PM postgres-orders-1/postgres {"level":"info","ts":"2026-12-09T21:50:37.679273507Z",
  "logger":"postgres","msg":"record","logging_pod":"postgres-orders-1","record":{
  "error_severity":"LOG","sql_state_code":"00000","message":"checkpoint starting: time",…}}
4:50:45 PM rfs-redis-cache-74d474fd-6wpml/sentinel 1:X 09 Dec 2026 21:50:45.264
  * Sentinel new configuration saved on disk`;

const REFUSAL = `$ kubectl logs postgres-orders-1 -n tenant-academy
Error from server (Forbidden): pods "postgres-orders-1" is forbidden: User "erin@example.org" cannot get resource "pods/log" in API group "" in the namespace "tenant-academy"`;

export const consoleLogs = lesson({
  slug: 'console-logs',
  title: bi('Журналы в консоли', 'Logs in the console'),
  summary: bi(
    'Fluent Bit собирает строки журналов подов тенанта, а VictoriaLogs их хранит; с версии 1.8 консоль показывает их на странице «Logs» тенанта и на вкладке «Logs» приложения, с фильтром на языке LogsQL. Через API Kubernetes журналы не читает ни один уровень доступа тенанта: консоль получает их через прокси наблюдаемости, который проверяет права и ограничивает запрос пространством имён тенанта.',
    'Fluent Bit collects the log lines of a tenant’s pods and VictoriaLogs keeps them, and since version 1.8 the console shows them on the tenant’s Logs page and in an application’s Logs tab, with a LogsQL filter. No tenant access level reads logs through the Kubernetes API: the console gets them through the observability proxy, which checks the permissions and limits the query to the tenant’s namespace.',
  ),
  introduces: ['cozy.console-logs'],
  uses: ['cozy.tenant-monitoring', 'cozy.tenant-dashboards', 'cozy.console', 'cozy.access-level', 'cozy.tenant', 'cozy.application', 'cozy.redis-sentinel', 'k8s.pod'],
  minutes: 15,
  sources: src([S.logs, S.changelog, S.victoriaLogs, S.monitoringChart, S.events]),
  sections: [
    text(
      'hook',
      'Панель из прошлого урока показала, что процессор базы `orders` упёрся в лимит, но не показала, что база в это время делала. Это видно только в журнале: какие запросы она выполняла, кто не смог подключиться и почему. После урока вы будете находить нужные строки журнала на странице «Logs» консоли, отбирая их по поду и по фразе. Начнём с того, что администратор тенанта набирает привычную команду и получает отказ:',
      'The dashboard from the previous lesson showed that the CPU of the `orders` database hit its limit, but not what the database was doing at the time. Only the log shows that: which queries it ran, who failed to connect and why. After the lesson you will find the log lines you need on the console’s Logs page, picking them by pod and by phrase. It starts with a tenant administrator typing the usual command and getting a rejection:',
      'hook',
    ),
    figure('refusal', REFUSAL),
    text(
      'why-no-api',
      'Команда `kubectl logs` читает подресурс пода `pods/log`, и API-сервер берёт строки у kubelet узла, на котором работает под. В ролях тенанта этого подресурса нет ни у одного уровня, от `view` до `super-admin`, так же как нет права на `exec` в под. Журналы в Cozystack идут к команде другим путём. На каждом узле работает Fluent Bit, который читает журналы всех контейнеров и отправляет строки подов тенанта в VictoriaLogs, хранилище журналов [[cozy.tenant-monitoring|мониторинга тенанта]]. С версии 1.8 к каждой строке пода, который принадлежит приложению, Fluent Bit добавляет поля `apps_cozystack_io_application_kind` и `apps_cozystack_io_application_name`, и по ним видно, какому приложению принадлежит строка.',
      'The `kubectl logs` command reads the pod’s subresource `pods/log`, and the API server takes the lines from the kubelet of the node the pod runs on. The tenant roles grant this subresource to no level, from `view` to `super-admin`, just as they grant no `exec` into a pod. In Cozystack logs reach the team by another path. Fluent Bit runs on every node, reads the logs of all containers and sends the lines of the tenant’s pods to VictoriaLogs, the log store of the [[cozy.tenant-monitoring|tenant monitoring]]. Since version 1.8 Fluent Bit adds to every line of a pod that belongs to an application the fields `apps_cozystack_io_application_kind` and `apps_cozystack_io_application_name`, which tell which application the line belongs to.',
    ),
    quiz('check-where', 'cozy.q.c1-m12-logs-where'),
    text(
      'page',
      'Читают эти строки в консоли, в разделе [[cozy.console-logs|журналов]]. Страница Logs тенанта показывает строки всех приложений его пространства имён, а у страницы каждого приложения есть вкладка «Logs» только с его строками. Над строками стоят поле фильтра, списки «Pod» и Container, переключатель времени на 15 минут, час, шесть часов или сутки и кнопка «Follow», которая показывает новые строки по мере того, как они приходят. Так страница выглядела на платформе версии 1.8.0, где работали Postgres `orders` и Redis `cache`:',
      'These lines are read in the console, in its [[cozy.console-logs|logs]] section. The tenant’s Logs page shows the lines of all applications in its namespace, and every application’s page has a Logs tab with its lines only. Above the lines are a filter field, the Pod and Container lists, a time switch for 15 minutes, an hour, six hours or a day, and the Follow button, which shows new lines as they arrive. This is how the page looked on a platform of version 1.8.0 where Postgres `orders` and Redis `cache` ran:',
    ),
    figure('page-shot', LOG_LINES),
    text(
      'read',
      'Каждая программа пишет журнал в своём формате, и его стоит узнавать в лицо. Экземпляр PostgreSQL под управлением CloudNativePG пишет строку JSON: уровень важности лежит в поле `error_severity` (LOG, ERROR, FATAL), а текст сообщения — в поле `message`. Redis и Sentinel пишут одну строку текста с датой и временем, а буква после номера процесса говорит, кто записал строку: буква M означает основной экземпляр Redis, S означает реплику, а X означает Sentinel. В поле фильтра пишут на языке LogsQL. Слово без кавычек оставляет строки, в которых это слово встречается, несколько слов подряд оставляют строки, где есть каждое из них, а фраза в кавычках ищется целиком. Слова можно соединять через AND и OR, а выбор пода в списке «Pod» сужает поиск до его строк.',
      'Each program writes its log in its own format, and it pays to recognize them on sight. A PostgreSQL instance managed by CloudNativePG writes a JSON line: the severity is in the `error_severity` field (LOG, ERROR, FATAL), and the message text is in the `message` field. Redis and Sentinel write a single line of text with the date and time, and the letter after the process number tells who wrote the line: M is the Redis primary, S a replica and X Sentinel. The filter field takes LogsQL. A word without quotes keeps the lines where that word occurs, several words in a row keep the lines that have each of them, and a phrase in quotes is matched whole. Words can be joined with AND and OR, and picking a pod in the Pod list narrows the search to its lines.',
    ),
    quiz('check-filter', 'cozy.q.c1-m12-logs-filter'),
    text(
      'proxy',
      'Консоль получает строки не от VictoriaLogs напрямую, а через прокси наблюдаемости платформы. Перед каждым ответом прокси отправляет API-серверу запрос SubjectAccessReview: может ли этот пользователь выполнить `list` для ресурса `logs` группы `cozystack.io` в этом пространстве имён, а для вкладки приложения — `get` для подресурса `log` самого приложения. Такое право платформа добавляет в роль `view` тенанта, поэтому журналы своего тенанта читает даже наблюдатель, а пользователи родительского тенанта читают и журналы дочерних. Затем прокси добавляет к запросу фильтр по пространству имён, и строки чужого тенанта в ответ не попадут, какой бы фильтр ни написал пользователь. В собственном кластере Kubernetes команды, о котором шла речь в модуле 9, всё наоборот: там вы администратор, и `kubectl logs` с kubeconfig этого кластера работает как обычно.',
      'The console gets the lines through the platform’s observability proxy rather than from VictoriaLogs directly. Before every response the proxy sends the API server a SubjectAccessReview: may this `list` user the `logs` resource of the `cozystack.io` group in this namespace, or, for an application’s tab, `get` the application’s subresource `log`. The platform adds this right to the tenant role `view`, so even a viewer reads the logs of the tenant, and users of a parent tenant read the logs of its children too. Then the proxy adds a namespace filter to the query, and lines of another tenant never get into the response, whatever filter the user writes. In the team’s own Kubernetes cluster from module 9 it is the other way round: there you are an administrator, and `kubectl logs` with that cluster’s kubeconfig works as usual.',
    ),
    quiz('check-who', 'cozy.q.c1-m12-logs-who'),
    ...more(
      text(
        'processed',
        'В версии 1.8 Fluent Bit кладёт разобранные поля строки JSON не в корень записи, а в поле `log_processed`. Так строка журнала приложения больше не может подделать служебные поля, по которым платформа разделяет журналы тенантов. Запросы LogsQL и внешние панели, которые читали такие поля из корня записи, после обновления до 1.8 нужно поправить.',
        'In version 1.8 Fluent Bit puts the parsed fields of a JSON line not at the root of the record but under the `log_processed` field. This way an application’s log line can no longer forge the service fields the platform uses to separate the tenants’ logs. LogsQL queries and external dashboards that read such fields from the record root need fixing after the upgrade to 1.8.',
      ),
      text(
        'proxy-api',
        'Прокси наблюдаемости обслуживает не только консоль. Платформенная команда может опубликовать его по адресу `observability-proxy.<домен платформы>` (по умолчанию он закрыт), и тогда программа команды читает те же журналы и метрики тенанта запросом к пути `/apis/cozystack.io/v1alpha1/namespaces/<пространство имён>/logs/` с токеном пользователя тенанта. Так журналы попадают в систему сбора самой команды. Сам API-сервер этот путь не обслуживает, поэтому `kubectl get --raw` к нему не сработает.',
        'The observability proxy serves more than the console. The platform team can publish it at `observability-proxy.<platform domain>` (it is closed by default), and then a program of the team reads the same logs and metrics of the tenant with a request to the path `/apis/cozystack.io/v1alpha1/namespaces/<namespace>/logs/` and a tenant user’s token. That is how logs get into the team’s own collection system. The API server itself does not serve this path, so `kubectl get --raw` against it does not work.',
      ),
    ),
    summary(
      'Fluent Bit собирает журналы подов тенанта, VictoriaLogs мониторинга тенанта их хранит, а консоль показывает их на странице «Logs» тенанта и на вкладке «Logs» приложения, с фильтром LogsQL, списками подов и контейнеров и кнопкой «Follow». Команда `kubectl logs` в тенанте получает отказ на любом уровне доступа, потому что роли тенанта не дают подресурс `pods/log`. Консоль читает журналы через прокси наблюдаемости: он пускает уровень `view` и выше и ограничивает каждый запрос пространством имён тенанта.',
      'Fluent Bit collects the logs of a tenant’s pods and the VictoriaLogs of the tenant monitoring keeps them, while the console shows them on the tenant’s Logs page and in an application’s Logs tab, with a LogsQL filter, pod and container lists and the Follow button. The `kubectl logs` command in a tenant is rejected at any access level, because the tenant roles do not grant the subresource `pods/log`. The console reads logs through the observability proxy, which admits the `view` access level and above and limits every query to the tenant’s namespace.',
    ),
  ],
});
