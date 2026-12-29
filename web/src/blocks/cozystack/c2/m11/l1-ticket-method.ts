// Module 11, lesson 1 «Метод разбора обращения». What to ask the customer,
// where to start reading the platform (the application's conditions, the
// HelmRelease and its events, the namespace events, the quotas, the
// packages), how to record the analysis and when to escalate to the
// administrator: a node, the storage, the network, the platform operator
// itself. The worked example is the Postgres upgrade that hung on its
// preflight Job (transcripts/10-change-and-events.txt): the HelmRelease
// Unknown with «Running 'upgrade' action with timeout of 10m0s», the Job
// preflight Running 0/1, FailedCreate «exceeded quota: tenant-quota-allocated,
// requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6»,
// the HelmRelease retrying by itself every 30 s and Ready after the quota
// was raised (v5). The application conditions and the DependenciesNotReady
// chain are taught in C1 module 12 and C2 module 1.
// On that platform the tenant was called academy.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c2Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const METHOD_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-method-start',
    bi('Клиент пишет, что «база не обновляется уже полчаса». С чего оператор начинает разбор на платформе?', 'A customer writes: “the database has not upgraded for half an hour”. Where does the operator start the analysis on the platform?'),
    options(
      [bi('С условий приложения и его HelmRelease, а потом спускается к заданиям, событиям и квоте', 'With the application’s conditions and its HelmRelease, then down to the jobs, the events and the quota'), bi('Условия приложения и статус HelmRelease говорят, на каком шаге остановился заказ, а события и квота объясняют почему. Так разбор идёт по порядку, а не наугад.', 'The application’s conditions and the HelmRelease status say at which step the order stopped, and the events and the quota explain why. That way the analysis goes in order rather than at random.')],
      [bi('С журналов узла, на котором работают поды базы, а потом смотрит сеть', 'With the logs of the node the database pods run on, then the network'), bi('Узлы — уровень администратора, и до них дело доходит, только если платформа не объясняет сбой.', 'Nodes are the administrator’s level, and they come up only if the platform does not explain the failure.')],
      [bi('С перезапуска HelmRelease, чтобы снять зависание, а потом ждёт результата', 'With restarting the HelmRelease to clear the hang, then waiting for the result'), bi('Перезапуск без причины только повторит сбой и сотрёт следы, по которым её можно найти.', 'A restart without a cause only repeats the failure and wipes the traces by which it could be found.')],
    ),
    ['cozy.ticket-triage'],
  ),
  mcq(
    'cozy.q.c2-method-escalate',
    bi('Какое из этих обращений оператор передаёт администратору серверов, а не разбирает до конца сам?', 'Which of these tickets does the operator hand to the server administrator rather than work through alone?'),
    options(
      [bi('Поды нескольких клиентов на одном узле потеряли сеть, а приложения и квоты в порядке', 'Pods of several customers on one node lost the network, while the applications and quotas are fine'), bi('Причина ниже платформы, в узле или сети, а эту часть обслуживает администратор. Оператор передаёт обращение с записью о том, что проверил.', 'The cause lies below the platform, in the node or the network, and that part is the administrator’s. The operator hands the ticket over with a record of what was checked.')],
      [bi('Клиенту не хватает квоты тенанта, чтобы заказать новую базу Postgres', 'A customer lacks the tenant quota to order a new Postgres database'), bi('Квотами занимается оператор платформы, а не администратор.', 'Quotas are the platform operator’s work.')],
      [bi('Пользователь клиента не может открыть консоль машины, потому что не состоит в группе', 'A customer’s user cannot open a machine’s console because they are not in the group'), bi('Доступ через группы Keycloak выдаёт оператор платформы.', 'Access through Keycloak groups is granted by the platform operator.')],
    ),
    ['cozy.escalation'],
  ),
];

/** transcripts/10-change-and-events.txt: the hung upgrade read from the application down (the pods left out, …). */
const DOWN = `$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY     STATUS
postgres-orders   20m   Unknown   Running 'upgrade' action with timeout of 10m0s
…
$ kubectl get jobs -n tenant-academy
NAME                                     STATUS     COMPLETIONS   DURATION   AGE
postgres-orders-collation-repair         Complete   1/1           12s        18m
postgres-orders-collation-repair-start   Complete   1/1           10s        18m
postgres-orders-init-job                 Complete   1/1           12s        18m
postgres-orders-preflight                Running    0/1           58s        58s

$ kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight --sort-by=.lastTimestamp | tail -3
51s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-swz99" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6
43s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-b6xqt" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6
27s         Warning   FailedCreate       job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`;

export const ticketMethod: Lesson = {
  id: `${BLOCK}.ticket-method`,
  block: BLOCK,
  title: bi('Метод разбора обращения клиента', 'A method for working a customer’s ticket'),
  summary: bi(
    'Урок собирает пройденное в один метод: что уточнить у клиента, в каком порядке читать платформу, от условий приложения до квот и пакетов, как записать разбор и в каких случаях обращение передают администратору серверов.',
    'The lesson gathers what has been covered into one method: what to ask the customer, in which order to read the platform, from the application’s conditions to the quotas and packages, how to record the analysis and when a ticket goes to the server administrator.',
  ),
  introduces: ['cozy.ticket-triage', 'cozy.escalation'],
  uses: ['cozy.app-conditions', 'cozy.package-helmrelease', 'cozy.dependencies-not-ready', 'cozy.upgrade-hooks', 'cozy.pod-quota-refusal', 'cozy.quota-pool', 'cozy.package', 'k8s.events'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.events, OPS.debugApp, OPS.googleSre]),
  sections: [
    text(
      'hook',
      'Обращения приходят словами клиента, а не терминами платформы: «база висит», «машина не грузится», «пропало приложение». За такими словами может стоять квота, права, версия или сбой узла, и если начинать каждый раз с нового места, разбор занимает часы. Поэтому платформенная команда держится одного метода: сначала уточняет у клиента, о чём речь, затем читает платформу в одном и том же порядке и записывает, что нашла.',
      'Tickets arrive in the customer’s words, not in the platform’s terms: “the database hangs”, “the machine does not boot”, “the application disappeared”. Behind such words there can be a quota, rights, a version or a node failure, and if every analysis starts from a new place, it takes hours. So the platform team keeps to one method: first it asks the customer what the ticket is about, then it reads the platform in the same order every time and records what it finds.',
      'hook',
    ),
    text(
      'ask',
      'У клиента уточняют четыре вещи: какое приложение и в каком тенанте, с какого времени, что менялось перед этим и какой точный текст ошибки он видит. Точный текст важнее пересказа, потому что сообщения платформы обычно называют причину сами, как сообщение квоты называет остаток, а сообщение чарта — допустимые значения. Если клиент пишет «не получается», а не «вот ошибка», ответный вопрос о тексте экономит больше времени, чем любой поиск.',
      'Four things are asked of the customer: which application in which tenant, since when, what changed before that and the exact error text it sees. The exact text matters more than a retelling, because the platform’s messages usually name the cause themselves, as a quota message names the remainder and a chart message names the allowed values. If the customer writes “it does not work” rather than “here is the error”, a question back about the text saves more time than any search.',
    ),
    text(
      'order',
      `Платформу читают сверху вниз. Первыми смотрят [[cozy.app-conditions|условия приложения]] и статус его HelmRelease: они говорят, на каком шаге остановился заказ. Затем события HelmRelease и пространства имён тенанта, где Kubernetes пишет отказы квоты и ошибки создания подов, потом квоты тенанта и его пул, а если HelmRelease ждёт зависимость или вида нет в каталоге, то пакеты платформы и цепочку [[cozy.dependencies-not-ready|DependenciesNotReady]] ([урок о корне цепочки](${c2Link('package-not-ready')})). Так оператор разобрал обновление базы, которое висело полчаса:`,
      `The platform is read from the top down. First come the [[cozy.app-conditions|application’s conditions]] and its HelmRelease status: they say at which step the order stopped. Then the events of the HelmRelease and of the tenant namespace, where Kubernetes writes quota refusals and pod creation errors, then the tenant’s quotas and its pool, and if the HelmRelease waits for a dependency or the kind is missing from the catalog, the platform’s packages and the [[cozy.dependencies-not-ready|DependenciesNotReady]] chain ([lesson on the root of the chain](${c2Link('package-not-ready')})). This is how an operator worked a database upgrade that had hung for half an hour:`,
    ),
    figure('down-out', DOWN),
    text(
      'down-read',
      'HelmRelease говорит, что обновление идёт, но не говорит, на чём оно стоит. Список заданий показывает задание `preflight` с нулём завершений, а его события объясняют причину: поду задания не хватает процессора в квоте. Сначала процессор забрали у дочернего тенанта, но новые, более крупные поды базы заняли освободившееся место, и задание снова упёрлось в квоту. Помогло увеличение квоты тенанта в родительском тенанте: HelmRelease, который сам повторяет неудачное обновление каждые 30\u00a0секунд, вскоре стал Ready.',
      'The HelmRelease says that the upgrade is running but not what it is stuck on. The job list shows the `preflight` job with zero completions, and its events explain the cause: the job’s pod lacks CPU in the quota. First CPU was taken back from a child tenant, but the new, larger database pods took the freed room, and the job hit the quota again. What helped was raising the tenant’s quota in the parent tenant: the HelmRelease, which retries a failed upgrade by itself every 30 seconds, soon became Ready.',
    ),
    quiz('check-start', 'cozy.q.c2-method-start'),
    text(
      'record',
      'Разбор записывают по ходу, а не по памяти в конце. Запись отвечает на три вопроса: что прочитано (какие команды и что они показали), что найдено (причина одной фразой со ссылкой на сообщение) и что сделано на платформе и с чьего согласия. Такая запись нужна и коллеге, который примет обращение, если разбор затянется, и самому оператору, когда то же обращение придёт через месяц.',
      'The analysis is recorded as it goes, not from memory at the end. The record answers three questions: what was read (which commands and what they showed), what was found (the cause in one sentence with a reference to the message) and what was done on the platform and with whose consent. Such a record serves the colleague who takes over the ticket if the analysis drags on, and the operator alike when the same ticket comes again in a month.',
    ),
    text(
      'escalate',
      'Не всякую причину оператор платформы чинит сам. Если приложения, HelmRelease и квоты в порядке, а под не может получить том, узел не готов, поды на одном узле потеряли сеть или сам оператор платформы не отвечает, причина лежит ниже платформы, и обращение уходит [[cozy.escalation|эскалацией]] администратору серверов. Эскалацию передают вместе с записью разбора, где сказано, что проверено, что видно и с какого времени. Тогда администратор начинает с узла или сети, а не с расспросов, а оператор не меняет то, за что не отвечает.',
      'Not every cause is fixed by the platform operator. If the applications, HelmReleases and quotas are fine, while a pod cannot get its volume, a node is not ready, pods on one node have lost the network or the platform operator itself does not answer, the cause lies below the platform, and the ticket goes to the server administrator as an [[cozy.escalation|escalation]]. The escalation is handed over with the analysis record: what was checked, what is seen and since when. Then the administrator starts with the node or the network rather than with questions, and the operator does not change what is not the operator’s to change.',
    ),
    quiz('check-escalate', 'cozy.q.c2-method-escalate'),
    summary(
      'У клиента уточняют приложение, тенант, время, недавние изменения и точный текст ошибки. Платформу читают сверху вниз: условия приложения и HelmRelease, события, квоты и пул, затем пакеты и цепочку зависимостей. Разбор записывают по ходу, а причины в узле, хранилище, сети или самом операторе платформы передают администратору эскалацией вместе с записью о том, что проверено.',
      'The customer is asked for the application, the tenant, the time, recent changes and the exact error text. The platform is read from the top down: the application’s conditions and HelmRelease, the events, the quotas and pool, then the packages and the dependency chain. The analysis is recorded as it goes, and causes in a node, the storage, the network or the platform operator itself go to the administrator as an escalation together with a record of what was checked.',
    ),
  ],
};
