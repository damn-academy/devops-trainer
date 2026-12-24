// Module 12, the lab lessons: «Нагрузка и оповещение» (lab c1.load-alert: the
// learner holds a lock on load_requests in psql, runs
// `load postgres orders --clients 400 --for 180s &` in the background, watches waiting backends
// rise on the Monitoring tab (the training platform's stand-in for the
// tenant's Grafana and Alerta: the waiting chart is the series
// cnpg_backends_waiting_total of the Blocked Queries panel of
// dashboards/db/cloudnativepg.json), sees the CloudNativePG
// rule BackendsWaiting (cnpg_backends_waiting_total > 300, for: 1m, warning,
// packages/system/postgres-operator/alerts/cnpg-default-alerts.yaml) go from
// pending to firing in the tenant's Alerta, finds the waiting INSERTs on the
// console's Logs page, and commits to release the lock so the alert
// resolves) and «Три сломанных приложения» (lab c1.three-broken: Redis
// sessions short of the tenant's CPU quota, Postgres reports with a full
// volume, and Deployment web in cluster front connecting to Postgres orders
// with a revoked password of user web; each is fixed, and the typed commands
// show the cause was read). The only rules in academy's Alerta are
// CloudNativePG's; CPUThrottlingHigh and KubePersistentVolumeFillingUp fire in
// tenant-root's monitoring (packages/system/monitoring-agents, global.target
// tenant-root), so the full volume leaves no alert in academy's Alerta, only
// `No space left on device` and the database size chart. 400 clients need
// max_connections above the chart's default 100, which the lab sets together
// with `log_statement: mod` and `log_lock_waits: on` (PostgreSQL 18
// runtime-config-logging: both off by default; CloudNativePG 1.30
// postgresql_conf sets neither, and max_connections needs a restart, which
// the operator does as a rolling update). The labs
// themselves are ../labs/load-alert.ts and
// ../labs/three-broken.ts.

import { bi } from '../../../../core/i18n';
import { S, after, lab, lesson, src, text } from '../m10/shared';

export const labLoadAlert = lesson({
  slug: 'lab-load-alert',
  title: bi('Лабораторная работа «Нагрузка и оповещение»', 'Lab: load and an alert'),
  summary: bi(
    'Вы задерживаете блокировку таблицы в базе `orders` и даёте нагрузку записью, находите на вкладке «Мониторинг» рост ждущих подключений, дожидаетесь, пока в Alerta тенанта сработает правило `BackendsWaiting`, находите в журналах консоли ждавшие запросы и снимаете блокировку.',
    'You hold a table lock in the `orders` database and load it with writes, find the rise of waiting connections on the Monitoring tab, wait for the `BackendsWaiting` rule to fire in the tenant’s Alerta, find the waiting queries in the console’s logs and release the lock.',
  ),
  introduces: [],
  uses: ['cozy.tenant-dashboards', 'cozy.alert-rule', 'cozy.alerta', 'cozy.console-logs', 'cozy.tenant-monitoring', 'cozy.cloudnative-pg', 'cozy.access-level'],
  minutes: 30,
  sources: src([S.monitoring, S.alerting, S.logs, S.cnpgAlerts, S.victoriaLogs]),
  sections: [
    text(
      'why',
      'Жалоба на медленное оформление заказа обычно приходит позже, чем начинается сама проблема, и к этому времени нужно уже знать, что происходило с базой. Частая причина таких жалоб — транзакция, которую кто-то забыл завершить: она удерживает блокировку, а все запросы на запись встают за ней в очередь. В этой лабораторной вы сами устроите базе `orders` такой затор, а потом пройдёте тот путь, по которому команда разбирает жалобы: график, оповещение, журнал.',
      'A complaint about slow checkout usually arrives later than the problem itself begins, and by then you need to know what was happening to the database. A frequent cause of such complaints is a transaction someone forgot to finish: it holds a lock, and every write queues up behind it. In this lab you will cause such a jam in the `orders` database yourself and then walk the path the team takes with complaints: a chart, an alert, a log.',
      'hook',
    ),
    text(
      'what',
      'Над консолью лабораторной расположены вкладки «Консоль», «Терминал» и «Мониторинг». Вкладка «Мониторинг» заменяет в учебной платформе Grafana и Alerta тенанта: для каждого пода приложения она рисует графики процессора, памяти и заполнения тома, для основного экземпляра Postgres ещё график подключений, которые ждут блокировку, а под графиками показывает список оповещений. График ждущих подключений строится по тому же ряду `cnpg_backends_waiting_total`, что и график Blocked Queries на панели `db/cloudnativepg` в Grafana тенанта. Процессор и память подов команда в версии 1.8 видит не в Grafana тенанта, а на вкладке «Metrics» приложения в консоли, и на вкладке «Мониторинг» они собраны рядом с остальными графиками только для удобства. В Alerta тенанта приходят правила CloudNativePG, и лабораторная работает с одним из них: `BackendsWaiting` срабатывает с уровнем warning, когда больше 300 подключений ждут чужую блокировку и это продолжается минуту. В значениях Postgres `orders` команда увеличила `max_connections`, чтобы база приняла столько подключений, включила `log_statement: mod`, чтобы PostgreSQL писал в журнал каждый запрос, который меняет данные, и `log_lock_waits: on`, чтобы он отмечал в журнале каждый запрос, который ждёт блокировку дольше секунды.\n\nСначала вы посмотрите на панель базы в спокойном состоянии. Затем запустите в терминале нагрузку в фоне командой `load postgres orders --clients 400 --for 180s &`: знак `&` в конце оставляет терминал свободным. В том же терминале вы откроете psql и заблокируете таблицу командами `BEGIN;` и `LOCK TABLE load_requests;`, и четыреста клиентов, которые пытаются записать в таблицу, встанут в очередь за блокировкой. Вы проследите на панели, как растёт число ждущих подключений и как правило `BackendsWaiting` переходит из состояния pending в firing. Потом вы завершите транзакцию командой `COMMIT;` и увидите, как очередь расходится, а оповещение гаснет. В конце вы без подсказки найдёте на странице «Logs» консоли строки запросов, которые ждали блокировку. Команды и цели ждут вас в панели лабораторной слева.',
      'Above the lab’s console there are three tabs: Console, Terminal and Monitoring. In the training platform the Monitoring tab stands in for the tenant’s Grafana and Alerta: for every pod of an application it draws CPU, memory and volume charts, for the Postgres primary also a chart of connections waiting for a lock, and under the charts it lists the alerts. The chart of waiting connections is built from the same series, `cnpg_backends_waiting_total`, as the Blocked Queries panel of the `db/cloudnativepg` dashboard in the tenant’s Grafana. In version 1.8 the team sees the CPU and memory of pods not in the tenant’s Grafana but in an application’s Metrics tab in the console; the Monitoring tab puts them next to the other charts only for convenience. The CloudNativePG rules reach the tenant’s Alerta, and the lab works with one of them: `BackendsWaiting` fires with the level warning when more than 300 connections wait for someone else’s lock and this goes on for a minute. In the values of Postgres `orders` the team raised `max_connections` so that the database accepts that many connections, turned on `log_statement: mod` so that PostgreSQL logs every query that changes data, and `log_lock_waits: on` so that it logs every query that waits for a lock longer than a second.\n\nFirst you will look at the database’s dashboard at rest. Then you will start the load in the background with `load postgres orders --clients 400 --for 180s &`: the `&` at the end keeps the terminal free. In the same terminal you will open psql and lock the table with `BEGIN;` and `LOCK TABLE load_requests;`, and the four hundred clients trying to write into the table queue up behind the lock. You will follow on the dashboard how the number of waiting connections grows and how the `BackendsWaiting` rule goes from pending to firing. Then you will end the transaction with `COMMIT;` and watch the queue drain and the alert resolve. At the end you will find, on your own, the lines of the queries that waited for the lock on the console’s Logs page. The commands and the goals wait for you in the lab panel on the left.',
    ),
    lab('c1.load-alert'),
    ...after(
      text(
        'saw',
        'Пока транзакция удерживала блокировку, число ждущих подключений на панели `db/cloudnativepg` выросло до четырёх сотен, а процессор на вкладке «Metrics» почти не вырос: база не работала, а ждала. Поэтому по одному графику процессора такой затор не заметить. Правило `BackendsWaiting` сначала перешло в состояние pending, потому что выражение стало истинным, и только через минуту перешло в firing; если бы вы завершили транзакцию раньше, правило вернулось бы в спокойное состояние, так и не отправив оповещения. После `COMMIT;` очередь разошлась за секунды, и оповещение в Alerta перешло в закрытые. Это правило CloudNativePG, поэтому на настоящей платформе оно пришло бы в Alerta тенанта и оттуда в чат команды, а правило о нехватке процессора `CPUThrottlingHigh` срабатывает в мониторинге корневого тенанта, у платформенной команды.',
        'While the transaction held the lock, the number of waiting connections on the `db/cloudnativepg` dashboard rose to four hundred, while the CPU in the Metrics tab barely moved: the database was waiting, not working. That is why such a jam does not show on a CPU chart alone. The `BackendsWaiting` rule first went to pending, because its expression became true, and only a minute later went to firing; had you ended the transaction earlier, the rule would have gone back to inactive without sending an alert. After `COMMIT;` the queue cleared within seconds, and the alert in Alerta moved to the closed ones. This is a CloudNativePG rule, so on a real platform it would reach the tenant’s Alerta and from there the team’s chat, while the CPU rule `CPUThrottlingHigh` fires in the root tenant’s monitoring, with the platform team.',
        'review',
      ),
      text(
        'saw-logs',
        'На странице «Logs» строки нагрузки нашлись по фразе `"INSERT INTO load_requests"`, и все они пришли от основного экземпляра, потому что запись принимает только он. Строки `statement:` PostgreSQL записал в момент, когда получил запросы, строки `still waiting` — через секунду ожидания, и только строки `acquired … after N ms` совпали с моментом `COMMIT;`, а число N показало, сколько запросы ждали. Так связывают график с причиной: по графику видно, когда началось, а по журналу видно, что база в это время делала. Попытка `kubectl logs` от имени администратора тенанта, если вы её сделали, получила отказ, потому что журналы тенанту открыты только в консоли.',
        'On the Logs page the lines of the load turned up by the phrase `"INSERT INTO load_requests"`, and all of them came from the primary, because only the primary accepts writes. PostgreSQL wrote the `statement:` lines when it received the queries and the `still waiting` lines after a second of waiting, and only the `acquired … after N ms` lines matched the moment of `COMMIT;`, with N showing how long the queries waited. That is how a chart is tied to a cause: the chart shows when it began, and the log shows what the database was doing at the time. An attempt at `kubectl logs` as the tenant administrator, if you made one, was rejected, because logs are open to a tenant only in the console.',
        'review',
      ),
    ),
  ],
});

export const labThreeBroken = lesson({
  slug: 'lab-three-broken',
  title: bi('Лабораторная работа «Три сломанных приложения»', 'Lab: three broken applications'),
  summary: bi(
    'В тенанте academy сломаны три вещи: новый Redis не запускается, база отчётов перестала принимать запись, а фронтенд не может подключиться к базе заказов. Вы находите причину каждого сбоя по следу, который она оставила, и возвращаете приложение в работу.',
    'Three things are broken in the academy tenant: a new Redis does not start, the reports database stopped accepting writes, and the frontend cannot connect to the orders database. You find the cause of each failure by its trace and fix it.',
  ),
  introduces: [],
  uses: ['cozy.not-ready-causes', 'cozy.app-diagnosis', 'cozy.app-conditions', 'cozy.tenant-quota', 'cozy.pod-quota-refusal', 'cozy.resources-preset', 'cozy.console-logs', 'cozy.alert-rule', 'k8s.events', 'k8s.secret', 'k8s.deployment', 'k8s.kubeconfig'],
  minutes: 40,
  sources: src([S.events, S.logs, S.credentials, S.postgresApp, S.alerts, S.pgErrors]),
  sections: [
    text(
      'why',
      'Это те три жалобы, с которых начался прошлый урок, и теперь они настоящие. В учебной задаче причина известна заранее, а здесь её придётся найти: никто не скажет, какое из трёх приложений сломано из-за квоты, какое из-за тома, а какое из-за пароля. Цель лабораторной в том, чтобы каждый раз сначала найти след и только потом чинить.',
      'These are the three complaints the previous lesson began with, and now they are real. In a textbook exercise the cause is known in advance, while here you have to find it: nobody will tell you which of the three applications is broken by the quota, which by the volume and which by the password. The point of the lab is to find the trace first every time and only then fix it.',
      'hook',
    ),
    text(
      'what',
      'Перед началом лабораторная устроила в тенанте academy три сбоя. Коллега заказал Redis `sessions` для сессий покупателей, и тот со вчерашнего дня не готов. База отчётов `reports` работала, но отчёты перестали сохраняться. Фронтенд `web` в кластере `front` берёт пароль пользователя `web` базы `orders` из своего Secret, и с утра его поды не могут подключиться к базе. Вы работаете как администратор тенанта academy, а в кластере `front` — как его администратор по kubeconfig из модуля 9.\n\nДля каждого сбоя пройдите порядок поиска из прошлого урока: условия приложения, события, поды, квота, Credential, мониторинг и журналы. Найдя след, почините приложение средствами, которые есть у команды, и убедитесь, что оно снова работает. Порядок сбоев любой, а подсказки в панели лабораторной говорят, где искать, но не говорят, что там найдётся.',
      'Before you start, the lab has set up three failures in the academy tenant. A colleague ordered Redis `sessions` for the customers’ sessions, and it has not been ready since yesterday. The reports database `reports` worked, but reports stopped being saved. The frontend `web` in the `front` cluster takes the password of user `web` of the `orders` database from its Secret, and since morning its pods cannot connect to the database. You work as an administrator of the academy tenant, and in the `front` cluster as its administrator through the kubeconfig from module 9.\n\nFor each failure walk the troubleshooting sequence from the previous lesson: the application’s conditions, the events, the pods, the quota, the Credentials, the monitoring and the logs. Once you find the trace, fix the application with the means the team has and make sure it works again. The failures can go in any order, and the hints in the lab panel say where to look but not what you will find there.',
    ),
    lab('c1.three-broken'),
    ...after(
      text(
        'saw-redis',
        'Redis `sessions` не запустился из-за квоты. Коллега выбрал пресет `t1.4xlarge`, при котором каждому из пяти подов нужен лимит в 32 процессора. Это больше, чем осталось во всей квоте тенанта рядом с кластером front, поэтому контроллеры StatefulSet и Deployment не смогли создать даже первый под и получили отказ `exceeded quota`, который вы прочитали в событиях. Подов не было вовсе, поэтому ни журналов, ни графиков у этого приложения не нашлось. Меньший пресет поместился в квоту, и приложение стало Ready без вмешательства платформенной команды.',
        'Redis `sessions` did not start because of the quota. The colleague picked the `t1.4xlarge` preset, which needs a limit of 32 CPUs for each of the five pods. That is more than the whole tenant quota has left next to the front cluster, so the StatefulSet and Deployment controllers could not create even the first pod and got the `exceeded quota` rejection that you read in the events. There were no pods at all, so this application had neither logs nor charts. A smaller preset fit into the quota, and the application became Ready without the platform team’s help.',
        'review',
      ),
      text(
        'saw-rest',
        'База `reports` оставила другой след: строку `No space left on device` в журнале и график размера базы на панели `db/cloudnativepg`, который упёрся в размер тома. В Alerta тенанта оповещения об этом не было: правило `KubePersistentVolumeFillingUp` считается в мониторинге корневого тенанта, и его получает платформенная команда. Больший `size` расширил том на месте, и запись пошла снова, а прежние данные сохранились. Фронтенд выдал себя строкой `password authentication failed for user "web"` в журнале базы и в журнале своих подов, который в кластере `front` вы читали командой `kubectl logs`, а состояние Revoked у Credential `postgres-orders.web` объяснило, откуда взялся отказ. Новый пароль в Secret и перезапуск Deployment вернули подключение. Все три сбоя нашлись по порядку поиска, и ни разу не понадобилось гадать.',
        'The `reports` database left another trace: the line `No space left on device` in the log and the database size chart on the `db/cloudnativepg` dashboard, which hit the volume size. The tenant’s Alerta had no alert about it: the `KubePersistentVolumeFillingUp` rule is evaluated in the root tenant’s monitoring, and the platform team gets it. A larger `size` expanded the volume in place, writes went through again, and the data stayed where it was. The frontend gave itself away with the line `password authentication failed for user "web"` in the database’s log and in the log of its own pods, which you read in the `front` cluster with `kubectl logs`, and the Revoked state of Credential `postgres-orders.web` explained where the rejection came from. A new password in the Secret and a restart of the Deployment brought the connection back. All three failures turned up by following the troubleshooting sequence, and not once did you have to guess.',
        'review',
      ),
    ),
  ],
});
