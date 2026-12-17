// Module 12, the lab lessons: «Нагрузка и оповещение» (lab c1.load-alert: the
// learner loads Postgres orders with `load postgres orders`, finds the CPU rise
// on the stage's Monitoring tab, sees the lab rule CPUHigh go from pending to
// firing and finds the statement lines of the load on the console's Logs
// page) and «Три сломанных приложения» (lab c1.three-broken: Redis sessions
// short of the tenant's CPU quota, Postgres reports with a full volume, and
// Deployment web in cluster front connecting to Postgres orders with a
// revoked password of user web; each is fixed, and the typed commands show
// the cause was read). The labs themselves are drafted in
// ../labs/load-alert.draft.md and ../labs/three-broken.draft.md.
// The lab rule CPUHigh (CPU above 80% of the limit for 60 s) is the engine's
// (engine/cozystack-kw/obs/metrics.ts), shortened from the platform rule
// CPUThrottlingHigh (15m) so it fires within a lab. The volume rule the
// lessons name is the platform's own KubePersistentVolumeFillingUp, critical
// variant (less than 3% free for 1m, packages/system/monitoring-agents/alerts/
// kubernetes-storage.yaml); the engine's PVCNearlyFull is to be renamed to it
// by the labs (lab-findings.md). The lab's Monitoring tab shows in one place
// what the platform keeps in two: the tenant's monitoring (CloudNativePG
// rules) and the root tenant's (pod CPU, memory and volumes, the general
// Kubernetes rules, seen by the platform team); the statement lines
// need `log_statement: mod` in postgresql.parameters (PostgreSQL 18
// runtime-config-logging), which the lab sets on Postgres orders.

import { bi } from '../../../../core/i18n';
import { S, after, lab, lesson, src, text } from '../m10/shared';

export const labLoadAlert = lesson({
  slug: 'lab-load-alert',
  title: bi('Лабораторная работа «Нагрузка и оповещение»', 'Lab: load and an alert'),
  summary: bi(
    'Вы нагружаете базу `orders` записью, находите рост процессора на вкладке «Мониторинг», дожидаетесь, пока сработает правило оповещения, и находите в журналах консоли строки, которые оставила нагрузка.',
    'You load the database `orders` with writes, find the CPU rise on the Monitoring tab, wait for an alert rule to fire and find the lines the load left in the console’s logs.',
  ),
  introduces: [],
  uses: ['cozy.tenant-dashboards', 'cozy.alert-rule', 'cozy.alerta', 'cozy.console-logs', 'cozy.tenant-monitoring', 'cozy.cloudnative-pg', 'cozy.access-level'],
  minutes: 30,
  sources: src([S.monitoring, S.alerting, S.logs, S.alerts, S.victoriaLogs]),
  sections: [
    text(
      'why',
      'Жалоба на медленное оформление заказа обычно приходит позже, чем начинается сама нагрузка, и к этому времени нужно уже знать, что происходило с базой. В этой лабораторной вы сами устроите базе `orders` час пик, а потом пройдёте тот путь, по которому команда разбирает такие жалобы: график, оповещение, журнал.',
      'A complaint about slow checkout usually arrives later than the load itself begins, and by then you need to know what was happening to the database. In this lab you will give the database `orders` a rush hour yourself and then walk the path the team takes with such complaints: a chart, an alert, a log.',
      'hook',
    ),
    text(
      'what',
      'Над консолью лабораторной расположены три вкладки «Консоль», «Терминал» и «Мониторинг». Вкладка «Мониторинг» сводит здесь в одно место то, что на платформе лежит в двух: графики процессора, памяти и заполнения тома для каждого пода приложений тенанта, которые на платформе собираются в мониторинг корневого тенанта, и список оповещений обоих мониторингов. Чтобы оповещение успело сработать за время лабораторной, на её платформе работает учебное правило CPUHigh: оно срабатывает, когда под тратит больше 80 % своего лимита процессора дольше минуты, тогда как правило платформы `CPUThrottlingHigh` ждёт 15 минут и срабатывает в мониторинге корневого тенанта. В значениях Postgres `orders` команда включила `log_statement: mod`, и PostgreSQL пишет в журнал каждый запрос, который меняет данные.\n\nСначала вы посмотрите на графики базы в спокойном состоянии. Затем запустите в терминале команду `load postgres orders --for 90s`, которая полторы минуты записывает в таблицу `load_requests` по сто строк в секунду, и проследите на вкладке «Мониторинг», как растёт процессор основного экземпляра и как правило CPUHigh переходит из состояния pending в firing. В конце вы без подсказки найдёте на странице Logs консоли строки, которые оставила нагрузка. Команды и цели ждут вас в панели лабораторной слева.',
      'Above the lab’s console there are three tabs: Console, Terminal and Monitoring. The Monitoring tab brings into one place what the platform keeps in two: the CPU, memory and volume charts for every pod of the tenant’s applications, which the platform collects into the root tenant’s monitoring, and the alert lists of both monitorings. So that an alert has time to fire during the lab, its platform runs a training rule CPUHigh: it fires when a pod uses more than 80% of its CPU limit for longer than a minute, whereas the platform’s rule `CPUThrottlingHigh` waits 15 minutes and fires in the root tenant’s monitoring. In the values of Postgres `orders` the team turned on `log_statement: mod`, so PostgreSQL logs every query that changes data.\n\nFirst you will look at the database’s charts at rest. Then you will run `load postgres orders --for 90s` in the terminal, which writes a hundred rows a second into the table `load_requests` for a minute and a half, and follow on the Monitoring tab how the primary’s CPU grows and how the rule CPUHigh goes from pending to firing. At the end you will find, with no hint, the lines the load left on the console’s Logs page. The commands and the goals wait for you in the lab panel on the left.',
    ),
    lab('c1.load-alert'),
    ...after(
      text(
        'saw',
        'Пока работала команда `load`, график процессора базы поднялся от нескольких процентов лимита почти до потолка, а после её конца плавно опустился. Правило CPUHigh сначала перешло в состояние pending, потому что выражение стало истинным, и только через минуту перешло в firing. Если бы нагрузка кончилась раньше, правило вернулось бы в спокойное состояние, так и не отправив оповещения. На настоящей платформе правило о процессоре подов считается в мониторинге корневого тенанта, поэтому его оповещение ушло бы в Alerta платформенной команды, а в чат команды попало бы, только если платформенная команда его перешлёт. Правила CloudNativePG, например о долгой транзакции, команда получает в своей Alerta сама.',
        'While the command `load` ran, the database’s CPU chart rose from a few percent of the limit almost to the ceiling, and after it ended the chart went down gradually. The rule CPUHigh first went to pending, because its expression became true, and only a minute later went to firing. Had the load ended earlier, the rule would have gone back to inactive without sending an alert. On a real platform the rule about pod CPU is evaluated in the root tenant’s monitoring, so its alert would have gone to the platform team’s Alerta and would reach the team’s chat only if the platform team forwarded it. The CloudNativePG rules, such as the one about a long transaction, reach the team’s own Alerta directly.',
        'review',
      ),
      text(
        'saw-logs',
        'На странице Logs строки нагрузки нашлись по слову `load_requests` или по фразе `"INSERT INTO load_requests"`, и все они пришли от основного экземпляра, потому что запись принимает только он. Время этих строк совпало с подъёмом графика, и так связывают график с причиной: по графику видно, когда началось, а по журналу видно, что база в это время делала. Попытка `kubectl logs` от имени администратора тенанта, если вы её сделали, получила отказ, потому что журналы тенанту открыты только в консоли.',
        'On the Logs page the lines of the load turned up by the word `load_requests` or the phrase `"INSERT INTO load_requests"`, and all of them came from the primary, because only the primary accepts writes. Their times matched the rise of the chart, and that is how a chart is tied to a cause: the chart shows when it began, and the log shows what the database was doing at the time. An attempt at `kubectl logs` as the tenant administrator, if you made one, was refused, because logs are open to a tenant only in the console.',
        'review',
      ),
    ),
  ],
});

export const labThreeBroken = lesson({
  slug: 'lab-three-broken',
  title: bi('Лабораторная работа «Три сломанных приложения»', 'Lab: three broken applications'),
  summary: bi(
    'В тенанте academy сломаны три вещи: новый Redis не запускается, база отчётов перестала принимать запись, а фронтенд не может подключиться к базе заказов. Вы находите причину каждого сбоя по её следу и чините его.',
    'Three things are broken in tenant academy: a new Redis does not start, the reports database stopped accepting writes, and the frontend cannot connect to the orders database. You find the cause of each failure by its trace and fix it.',
  ),
  introduces: [],
  uses: ['cozy.not-ready-causes', 'cozy.app-diagnosis', 'cozy.app-conditions', 'cozy.tenant-quota', 'cozy.pod-quota-refusal', 'cozy.resources-preset', 'cozy.console-logs', 'cozy.alert-rule', 'k8s.events', 'k8s.secret', 'k8s.deployment', 'k8s.kubeconfig'],
  minutes: 45,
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
      'Before you start, the lab has set up three failures in tenant academy. A colleague ordered Redis `sessions` for the customers’ sessions, and it has not been ready since yesterday. The reports database `reports` worked, but reports stopped being saved. The frontend `web` in cluster `front` takes the password of user `web` of the database `orders` from its Secret, and since morning its pods cannot connect to the database. You work as an administrator of tenant academy, and in cluster `front` as its administrator through the kubeconfig from module 9.\n\nFor each failure walk the troubleshooting sequence from the previous lesson: the application’s conditions, the events, the pods, the quota, the Credentials, the monitoring and the logs. Once you find the trace, fix the application with the means the team has and make sure it works again. The failures can go in any order, and the hints in the lab panel say where to look but not what you will find there.',
    ),
    lab('c1.three-broken'),
    ...after(
      text(
        'saw-redis',
        'Redis `sessions` не запустился из-за квоты. Коллега выбрал пресет `t1.large`, при котором каждому из пяти подов нужен лимит в 4 процессора, и контроллеры StatefulSet и Deployment получили отказ `exceeded quota`, который вы прочитали в событиях. Подов не было вовсе, поэтому ни журналов, ни графиков у этого приложения не нашлось. Меньший пресет поместился в квоту, и приложение стало Ready без вмешательства платформенной команды.',
        'Redis `sessions` did not start because of the quota. The colleague picked the preset `t1.large`, which needs a limit of 4 CPUs for each of the five pods, and the StatefulSet and Deployment controllers got the `exceeded quota` refusal that you read in the events. There were no pods at all, so this application had neither logs nor charts. A smaller preset fit into the quota, and the application became Ready without the platform team’s help.',
        'review',
      ),
      text(
        'saw-rest',
        'База `reports` оставила другой след: строку `No space left on device` в журнале и правило `KubePersistentVolumeFillingUp` на вкладке «Мониторинг», которое срабатывает с уровнем critical, когда на томе свободно меньше 3 % дольше минуты. На настоящей платформе это правило считается в мониторинге корневого тенанта, и его оповещение получила бы платформенная команда, а команда увидела бы рост размера базы на панели `db/cloudnativepg`. Больший `size` расширил том на месте, и запись пошла снова, а прежние данные сохранились. Фронтенд выдал себя строкой `password authentication failed for user "web"` в журнале базы и в журнале своих подов, который в кластере `front` вы читали командой `kubectl logs`, а состояние Revoked у Credential `postgres-orders.web` объяснило, откуда взялся отказ. Новый пароль в Secret и перезапуск Deployment вернули подключение. Все три сбоя нашлись по порядку поиска, и ни разу не понадобилось гадать.',
        'The database `reports` left another trace: the line `No space left on device` in the log and the rule `KubePersistentVolumeFillingUp` on the Monitoring tab, which fires with the level critical when less than 3% of a volume has been free for longer than a minute. On a real platform this rule is evaluated in the root tenant’s monitoring, so the platform team would get its alert, while the team would see the database size grow on the dashboard `db/cloudnativepg`. A larger `size` expanded the volume in place, writes went through again, and the data stayed where it was. The frontend gave itself away with the line `password authentication failed for user "web"` in the database’s log and in the log of its own pods, which you read in cluster `front` with `kubectl logs`, and the Revoked state of Credential `postgres-orders.web` explained where the refusal came from. A new password in the Secret and a restart of the Deployment brought the connection back. All three failures turned up by following the troubleshooting sequence, and not once did you have to guess.',
        'review',
      ),
    ),
  ],
});
