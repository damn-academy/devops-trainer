// Module 11, lesson 1 «Метод разбора обращения». What to ask the customer,
// where to start reading the platform (the application's conditions, the
// HelmRelease and its events, the namespace events, the quotas, the
// packages), how to record the analysis and when to escalate to the
// platform administrator: a node, the LINSTOR storage, the Kube-OVN network
// (review round 29.12.2026, ЭКС/33–35: the Cozystack operator is read first,
// a claim without a class is the operator's own fix). The worked example is the Postgres upgrade that hung on its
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
    bi('Клиент пишет, что «база не обновляется уже полчаса». С чего оператор платформы начинает разбор на платформе?', 'A customer writes: “the database has not upgraded for half an hour”. Where does the platform operator start the analysis on the platform?'),
    options(
      [bi('С условий приложения и его HelmRelease, а потом спускается к заданиям, событиям и квоте', 'With the application’s conditions and its HelmRelease, then down to the jobs, the events and the quota'), bi('Условия приложения и статус HelmRelease говорят, на каком шаге остановился заказ, а события и квота объясняют почему. Так разбор идёт по порядку, а не наугад.', 'The application’s conditions and the HelmRelease status say at which step the order stopped, and the events and the quota explain why. That way the analysis goes in order rather than at random.')],
      [bi('С журналов узла, на котором работают поды базы, а потом смотрит сеть', 'With the logs of the node the database pods run on, then the network'), bi('Узлы — уровень администратора, и до них дело доходит, только если платформа не объясняет сбой.', 'Nodes are the platform administrator’s level, and they come up only if the platform does not explain the failure.')],
      [bi('С перезапуска HelmRelease, чтобы снять зависание, а потом ждёт результата', 'With restarting the HelmRelease to clear the hang, then waiting for the result'), bi('Перезапуск, пока причина не найдена, только повторит сбой и сотрёт следы, по которым её можно найти.', 'A restart before the cause is found only repeats the failure and wipes the traces that would lead to it.')],
    ),
    ['cozy.ticket-triage'],
  ),
  mcq(
    'cozy.q.c2-method-escalate',
    bi('Какое из этих обращений оператор платформы передаёт администратору платформы, а не разбирает до конца сам?', 'Which of these tickets does the platform operator hand to the platform administrator rather than work through alone?'),
    options(
      [bi('Поды нескольких клиентов на одном узле потеряли сеть, а приложения и квоты в порядке', 'Pods of several customers on one node lost the network, while the applications and quotas are fine'), bi('Причина ниже платформы, в узле или сети, а эту часть обслуживает администратор. Оператор платформы передаёт обращение с записью о том, что проверил.', 'The cause lies below the platform, in the node or the network, and that part is the platform administrator’s. The platform operator hands the ticket over with a record of what was checked.')],
      [bi('Клиенту не хватает квоты тенанта, чтобы заказать новую базу Postgres', 'A customer lacks the tenant quota to order a new Postgres database'), bi('Квотами занимается оператор платформы, а не администратор.', 'Quotas are the platform operator’s work.')],
      [bi('Пользователь клиента не может открыть консоль машины, потому что не состоит в группе', 'A customer’s user cannot open a machine’s console because they are not in the group'), bi('Доступ через группы Keycloak выдаёт оператор платформы.', 'Access through Keycloak groups is granted by the platform operator.')],
    ),
    ['cozy.escalation'],
  ),
  // Questions between the prose sections, so no run of three sections goes without one (review round 29.12.2026, МЕТ-6/1).
  mcq(
    'cozy.q.c2-method-ask',
    bi('Клиент пишет, что «у нас всё сломалось после обеда». Что из этого оператору платформы важнее всего уточнить у клиента до того, как читать платформу?', 'A customer writes: “everything broke for us after lunch”. What is most important for the platform operator to ask the customer before reading the platform?'),
    options(
      [bi('Какое приложение и в каком тенанте, что менялось перед сбоем и точный текст ошибки', 'Which application in which tenant, what changed before the failure and the exact error text'), bi('Приложение и тенант говорят, откуда начать чтение платформы, недавние изменения сужают поиск, а точный текст ошибки часто сам называет причину.', 'The application and the tenant say where to start reading the platform, recent changes narrow the search, and the exact error text often names the cause itself.')],
      [bi('Как сильно сбой мешает работе и когда клиенту нужно решение', 'How badly the failure hurts the work and when the customer needs a fix'), bi('Это помогает решить, какое обращение разбирать первым, но не говорит, где искать причину.', 'This helps decide which ticket to work first, but does not say where to look for the cause.')],
      [bi('Пересказ того, что клиент видел, своими словами клиента', 'A retelling of what the customer saw, in the customer’s own words'), bi('В пересказе пропадает главное, ведь сообщения платформы часто сами называют причину, и поэтому у клиента просят точный текст.', 'A retelling loses what the platform’s messages give: they usually name the cause already, so the exact text is asked for.')],
    ),
    ['cozy.ticket-triage'],
  ),
  mcq(
    'cozy.q.c2-method-record',
    bi('Разбор обращения затянулся, и его принимает следующая смена. Какая запись даст ей продолжить без расспросов?', 'The analysis of a ticket drags on, and the next shift takes it over. Which record lets it go on without asking around?'),
    options(
      [bi('Что показали команды, причина одной фразой со ссылкой на сообщение, что изменено и с чьего согласия', 'What the commands showed, the cause in one sentence citing the message, what was changed and with whose consent'), bi('Такая запись отвечает на все три вопроса разбора, и коллега начинает с того места, где остановился оператор платформы.', 'Such a record answers all three questions of the analysis, and the colleague starts where the platform operator stopped.')],
      [bi('«Смотрел квоты, события и HelmRelease клиента, вроде всё в порядке, клиент ждёт ответа»', '“Looked at the customer’s quotas, events and HelmReleases, seems fine, the customer is waiting for an answer”'), bi('Из неё не видно, какие команды что показали, поэтому следующей смене придётся повторить всё чтение.', 'It does not show which commands showed what, so the next shift has to repeat all the reading.')],
      [bi('Полный журнал всех команд, набранных за смену, с их выводом, но без пояснений', 'The full log of every command typed during the shift, with its output but without explanations'), bi('Журнал говорит, что прочитано, но не говорит, что найдено и что изменено на платформе.', 'The log says what was read, but not what was found and what was changed on the platform.')],
    ),
    ['cozy.ticket-triage'],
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
    'Урок собирает пройденное в один метод: что уточнить у клиента, в каком порядке читать платформу, от условий приложения до квот и пакетов, как записать разбор и в каких случаях обращение передают администратору платформы.',
    'The lesson gathers what has been covered into one method: what to ask the customer, in which order to read the platform, from the application’s conditions to the quotas and packages, how to record the analysis and when a ticket goes to the platform administrator.',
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
      'Обращения приходят словами клиента, а не терминами платформы: «база висит», «машина не грузится», «пропало приложение». За такими словами может стоять квота, права, версия или сбой узла, и если начинать каждый раз с нового места, разбор занимает часы. Поэтому платформенная команда придерживается одного метода: сначала уточняет у клиента, о чём речь, затем читает платформу в одном и том же порядке и записывает, что нашла. К концу модуля вы будете разбирать обращения клиентов по методу, закрывать их без лишних изменений, передавать администратору платформы то, что принадлежит ему, и записывать разбор для смены; это проверят лабораторная с очередью обращений и тест модуля.',
      'Tickets arrive in the customer’s words, not in the platform’s terms: “the database hangs”, “the machine does not boot”, “the application disappeared”. Behind such words there can be a quota, permissions, a version or a node failure, and if every analysis starts from a new place, it takes hours. So the platform team keeps to one method: first it asks the customer what the ticket is about, then it reads the platform in the same order every time and records what it finds. By the end of the module you will work customer tickets by the method, close them without needless changes, hand to the platform administrator what is theirs and write up the case for the next shift; the lab with the ticket queue and the module quiz check this.',
      'hook',
    ),
    text(
      'ask',
      'У клиента уточняют четыре вещи: какое приложение и в каком тенанте, с какого времени, что менялось перед этим и какой точный текст ошибки он видит. Точный текст важнее пересказа, потому что сообщения платформы обычно называют причину сами, как сообщение квоты называет остаток, а сообщение чарта — допустимые значения. Если клиент пишет «не получается», а не «вот ошибка», ответный вопрос о тексте экономит больше времени, чем любой поиск.',
      'Four things are asked of the customer: which application in which tenant, since when, what changed before that and the exact error text it sees. The exact text matters more than a retelling, because the platform’s messages usually name the cause themselves, as a quota message names the remainder and a chart message names the allowed values. If the customer writes “it does not work” rather than “here is the error”, a question back about the text saves more time than any search.',
    ),
    quiz('check-ask', 'cozy.q.c2-method-ask'),
    text(
      'order',
      `Платформу читают сверху вниз. Первыми смотрят [[cozy.app-conditions|условия приложения]] и статус его HelmRelease: они говорят, на каком шаге остановился заказ. Затем события HelmRelease и пространства имён тенанта, где Kubernetes пишет отказы квоты и ошибки создания подов, потом квоты тенанта и его пул, а если HelmRelease ждёт зависимость или вида нет в каталоге, то пакеты платформы и цепочку [[cozy.dependencies-not-ready|DependenciesNotReady]] ([урок о корне цепочки](${c2Link('package-not-ready')})). Так оператор платформы разобрал обновление базы, которое висело полчаса:`,
      `The platform is read from the top down. First come the [[cozy.app-conditions|application’s conditions]] and its HelmRelease status: they say at which step the order stopped. Then the events of the HelmRelease and of the tenant namespace, where Kubernetes writes quota refusals and pod creation errors, then the tenant’s quotas and its pool, and if the HelmRelease waits for a dependency or the kind is missing from the catalog, the platform’s packages and the [[cozy.dependencies-not-ready|DependenciesNotReady]] chain ([lesson on the root of the chain](${c2Link('package-not-ready')})). This is how a platform operator worked a database upgrade that had hung for half an hour:`,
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
      'Разбор записывают по ходу, а не по памяти в конце. Запись отвечает на три вопроса: что прочитано (какие команды и что они показали), что найдено (причина одной фразой со ссылкой на сообщение) и что сделано на платформе и с чьего согласия. Такая запись нужна и коллеге, который примет обращение, если разбор затянется, и самому оператору платформы, когда то же обращение придёт через месяц. Например, по обращению «Аналитики» о базе `reports` запись может быть такой, и каждая её фраза отвечает на один из трёх вопросов: «События `tenant-vellum-analytics` показывают отказ квоты заданию `postgres-reports-preflight`. Квоте `analytics` не хватает процессора на задание проверки перед обновлением. По решению платформенной команды, владельца пула `vellum`, квота процессора `analytics` увеличена с 2 до 4, чтобы хватило и следующему заданию `postgres-reports-init-job`».',
      'The analysis is recorded as it goes, not from memory at the end. The record answers three questions: what was read (which commands and what they showed), what was found (the cause in one sentence with a reference to the message) and what was done on the platform and with whose consent. Such a record serves the colleague who takes over the ticket if the analysis drags on, and the platform operator, when the same ticket comes back a month later. For example, for Analytics’ ticket about the database `reports` the record may read as follows, each of its sentences answering one of the three questions: “The events of `tenant-vellum-analytics` show the quota refusing the job `postgres-reports-preflight`. The quota of `analytics` lacks CPU for the pre-upgrade check job. By the decision of the platform team, the owner of the pool `vellum`, the CPU quota of `analytics` was raised from 2 to 4, so that the next job, `postgres-reports-init-job`, fits as well.”',
    ),
    quiz('check-record', 'cozy.q.c2-method-record'),
    text(
      'escalate',
      'Не всякую причину оператор платформы чинит сам. Если приложения, HelmRelease и квоты в порядке, а узел не готов, поды на одном узле потеряли сеть или хранилище LINSTOR не создаёт том для заявки с классом `replicated`, причина лежит ниже платформы, и обращение [[cozy.escalation|передают администратору платформы]], который сопровождает её узлы, хранилище и сеть. Граница проходит по тому, чья это настройка. Заявка на том без класса ждёт класса хранения по умолчанию, а это настройка платформы, и её оператор платформы поправит сам. Точно так же, когда не отвечает оператор Cozystack (`cozystack-operator`), сначала смотрят его под и журнал в `cozy-system` и передают обращение администратору платформы, только если журнал причины не объясняет. Обращение передают вместе с записью разбора, где сказано, что проверено, что видно и с какого времени. Тогда администратор платформы начинает с узла или сети, а не с расспросов, а оператор платформы не меняет то, за что не отвечает.',
      'Not every cause is fixed by the platform operator. If the applications, HelmReleases and quotas are fine, while a node is not ready, pods on one node have lost the network, or the LINSTOR storage does not create a volume for a claim of the class `replicated`, the cause lies below the platform, and the ticket is [[cozy.escalation|handed over]] to the platform administrator, who runs its nodes, storage and network. Where the line falls depends on whose setting it is. A volume claim without a class waits for a default storage class, which is a platform setting, and the platform operator fixes it alone. In the same way, when the Cozystack operator (`cozystack-operator`) does not answer, its pod and log in `cozy-system` are read first, and the ticket is handed over only if the log does not explain the cause. It is handed over with the analysis record: what was checked, what is seen and since when. Then the platform administrator starts with the node or the network rather than with questions, and the platform operator does not change what is not theirs to change.',
    ),
    quiz('check-escalate', 'cozy.q.c2-method-escalate'),
    summary(
      'У клиента уточняют приложение, тенант, время, недавние изменения и точный текст ошибки. Платформу читают сверху вниз: условия приложения и HelmRelease, события, квоты и пул, затем пакеты и цепочку зависимостей. Разбор записывают по ходу, а причины в узле, хранилище LINSTOR или сети Kube-OVN передают администратору платформы вместе с записью о том, что проверено.',
      'The customer is asked for the application, the tenant, the time, recent changes and the exact error text. The platform is read from the top down: the application’s conditions and HelmRelease, the events, the quotas and pool, then the packages and the dependency chain. The analysis is recorded as it goes, and causes in a node, the LINSTOR storage or the Kube-OVN network are handed over to the platform administrator together with a record of what was checked.',
    ),
  ],
};
