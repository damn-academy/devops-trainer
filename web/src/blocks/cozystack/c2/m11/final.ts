// Module 11, the final lesson: a recap and the module test. The outputs are
// those of transcripts/10-change-and-events.txt and
// stand-luks-2026-12-24/07-toobig-quota-refusal.txt; the alert is
// OVNMemberNotConnected (packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml:10–16).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';
import { OPS } from '../sources-ops';

/** stand-luks-2026-12-24/07-toobig-quota-refusal.txt: the refusal of a child tenant that asks too much. */
const TOOBIG = `* spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 5 of the tenant owning namespace tenant-cozystand-academy (it allows 8, 2 already allocated to other sub-tenants, 1 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;

export const M11_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m11f-bug',
    kind: 'bugfind',
    prompt: bi('Это запись для следующей смены. Найдите строку, которой в ней не место.', 'This is a record for the next shift. Find the line that does not belong in it.'),
    lang: 'text',
    // The numbers follow the lab tree: Analytics in vellum, its database reports and its quota of 2 CPUs (r03 ЭКС/49).
    // ENG-8/1 (r09c): the English record keeps the same five lines, so `bug` and `why` hold for both.
    code: bi(`Аналитика, обновление базы reports висит с 10:40.
Задание preflight: FailedCreate, exceeded quota, limits.cpu=1.
Квота analytics увеличена с 2 до 3 решением владельца пула vellum.
Виноват Пётр, он ставил квоту.
Закрыть, когда HelmRelease postgres-reports станет Ready.`, `Analytics: the upgrade of the reports database has been stuck since 10:40.
Job preflight: FailedCreate, exceeded quota, limits.cpu=1.
The analytics quota was raised from 2 to 3 by a decision of the owner of the vellum pool.
Peter is to blame: he set the quota.
Close when HelmRelease postgres-reports becomes Ready.`),
    bug: [4],
    why: {
      4: bi('В разборе записывают, кто и что изменил и когда, но не ищут виноватого: запись называет причину на платформе, а поиск виноватого мешает следующему разбору.', 'An analysis records who changed what and when, but does not look for someone to blame: the record names the cause on the platform, and hunting for the guilty gets in the way of the next analysis.'),
      2: bi('Это строка сообщения, на которую опирается вывод о причине.', 'This is the message line the conclusion about the cause rests on.'),
      5: bi('Признак закрытия говорит следующей смене, чего ждать.', 'The closing condition tells the next shift what to wait for.'),
    },
    concepts: ['cozy.shift-handover'],
  },
  mcq(
    'cozy.q.c2-m11f-toobig',
    bi(`Клиент пишет, что «дочерний тенант не создаётся, хотя у нас 8\u00a0процессоров». Что ответить, прочитав этот отказ?\n\n\`\`\`wrap\n${TOOBIG}\n\`\`\``, `A customer writes: “the child tenant is not created, though we have 8 CPUs”. What do you answer after reading this refusal?\n\n\`\`\`wrap\n${TOOBIG}\n\`\`\``),
    options(
      [bi('Свободно 5\u00a0процессоров: 2 отданы другим дочерним тенантам, 1 занят пулом. Уменьшить заказ до 5 или увеличить квоту родителя', '5 CPUs are free: 2 went to other child tenants, 1 is used by the pool. Shrink the order to 5 or raise the parent’s quota'), bi('Сообщение само раскладывает квоту родителя на отданное дочерним тенантам, занятое и остаток, так что ответ берётся прямо из него.', 'The message itself splits the parent’s quota into what is given to child tenants, what is used and the remainder, so the answer comes straight from it.')],
      [bi('Передать обращение администратору платформы, потому что в кластере не хватает процессоров', 'Hand the ticket to the platform administrator, because the cluster itself lacks free CPUs'), bi('Это отказ квоты тенанта, а не нехватка железа, и разбирает его оператор платформы.', 'This is a tenant quota refusal, not a hardware shortage, and the platform operator works it.')],
      [bi('Повторить заказ, и квота пересчитается', 'Repeat the order, and the quota will be recalculated'), bi('Остаток не изменится, пока не изменят заказ или квоты, и повтор получит тот же отказ.', 'The remainder does not change until the order or the quotas change, and a repeat gets the same refusal.')],
    ),
    ['cozy.ticket-triage', 'cozy.quota-pool'],
  ),
  {
    id: 'cozy.q.c2-m11f-order',
    kind: 'order',
    prompt: bi('Расставьте шаги разбора обращения «обновление базы висит» в порядке метода.', 'Put the steps of working the ticket “the database upgrade hangs” in the order of the method.'),
    steps: [
      { id: 'ask', text: bi('уточнить у клиента приложение, тенант, время и текст ошибки', 'ask the customer for the application, the tenant, the time and the error text') },
      { id: 'hr', text: bi('прочитать условия приложения и статус HelmRelease', 'read the application’s conditions and the HelmRelease status') },
      { id: 'events', text: bi('прочитать задания и их события', 'read the jobs and their events') },
      { id: 'fix', text: bi('с одобрения владельца пула изменить квоту', 'change the quota with the approval of the pool’s owner') },
      { id: 'record', text: bi('дождаться Ready и записать разбор', 'wait for Ready and record the analysis') },
    ],
    explain: bi('Метод идёт от слов клиента к платформе сверху вниз, а запись завершает разбор, когда результат подтверждён.', 'The method goes from the customer’s words to the platform from the top down, and the record ends the analysis once the result is confirmed.'),
    concepts: ['cozy.ticket-triage'],
  },
  {
    id: 'cozy.q.c2-m11f-match',
    kind: 'match',
    prompt: bi('Сопоставьте обращение с тем, кто его закрывает.', 'Match each ticket with who closes it.'),
    pairs: [
      { id: 'ovn', left: bi('оповещение `OVNMemberNotConnected`', 'the `OVNMemberNotConnected` alert'), right: bi('администратор платформы, которому передают сбой сети Kube-OVN', 'the platform administrator, who is handed the Kube-OVN network failure') },
      { id: 'console', left: bi('пользователь клиента не может открыть консоль машины', 'a customer’s user cannot open a machine’s console'), right: bi('оператор платформы, группой `use`', 'the platform operator, with the `use` group') },
      { id: 'tenant', left: bi('пользователь клиента не может создать тенант', 'a customer’s user cannot create a tenant'), right: bi('оператор платформы с согласия клиента', 'the platform operator with the customer’s consent') },
      // A claim with the class `replicated` that LINSTOR cannot provision is a failure below the platform; a claim without a class waits for a default class, which the operator sets himself (golden 06).
      { id: 'volume', left: bi('у заявки с классом `replicated` том не создаётся: LINSTOR не находит места в пулах узлов', 'a claim of the class `replicated` gets no volume: LINSTOR finds no room in the nodes’ pools'), right: bi('администратор платформы, которому передают нехватку места в LINSTOR', 'the platform administrator, who is handed the lack of room in LINSTOR') },
    ],
    explain: bi('Неисправности узлов, хранилища и сети передают администратору платформы, а права, квоты, заказы и настройки самой платформы, например класс хранения по умолчанию, оператор платформы чинит сам.', 'Everything below the platform is handed to the platform administrator, while permissions, quotas, orders and the platform’s own settings, such as the default storage class, are fixed by the platform operator.'),
    concepts: ['cozy.escalation'],
  },
  {
    id: 'cozy.q.c2-m11f-fill',
    kind: 'fill-command',
    prompt: bi('Клиент пишет, что сотрудник `ivan@nordline.example` не может создать тенант. Допишите команду, которая проверит это право от его имени.', 'The customer writes that the employee `ivan@nordline.example` cannot create a tenant. Complete the command that checks this on their behalf.'),
    // Without the group the API server knows none of his Keycloak groups, and every answer is «no» (r04 f5/2).
    template: 'kubectl auth ___ create tenants.apps.cozystack.io -n tenant-vellum-nordline --as=ivan@nordline.example --as-group=tenant-vellum-nordline-admin',
    answers: ['can-i'],
    misconceptions: [
      { match: '^\\s*whoami', why: bi('`whoami` показывает, кто вы, а право проверяет `can-i`.', '`whoami` shows who you are, while `can-i` checks a right.') },
    ],
    explain: bi('Права в Cozystack выдаются группам, поэтому проверяют от имени пользователя вместе с его группой из Keycloak: без `--as-group` API-сервер не знает его групп и ответит `no` на любой вопрос. Ответ `no` для группы уровня `admin` объясняет обращение, потому что тенанты создаёт только `super-admin`.', 'Permissions in Cozystack are given to groups, so the check is made as the user together with their group from Keycloak: without `--as-group` the API server knows none of their groups and answers `no` to any question. The answer `no` for the group of the level `admin` explains the ticket: only `super-admin` creates tenants.'),
    concepts: ['cozy.ticket-triage', 'cozy.access-level'],
  },
  {
    id: 'cozy.q.c2-m11f-quiet',
    kind: 'multi',
    prompt: bi('В каких обращениях из таблицы частых обращений платформа не показывает ошибки, и причину ищут по объекту, которого нет?', 'In which tickets of the table of common tickets does the platform show no error, so the cause is found by an object that is missing?'),
    options: [
      { id: 'bucket', text: bi('бакет Ready, а ключей нет', 'the bucket is Ready, but there are no keys'), correct: true, why: bi('Бакет Ready, а секрета с ключами нет, и ничто не сообщает об ошибке.', 'The bucket is Ready, the keys secret is missing, and nothing reports an error.') },
      { id: 'nats', text: bi('NATS пропал из каталога', 'NATS disappeared from the catalog'), correct: true, why: bi('HelmRelease и поды работают, а вида `nats` нет в API.', 'The HelmRelease and pods run, while the kind `nats` is gone from the API.') },
      { id: 'cron', text: bi('ночные копии не делаются из-за неверного cron', 'nightly backups are not made because of a wrong cron'), why: bi('Контроллер пишет «could not parse cron» в журнал, то есть ошибка есть, хотя искать её надо в журнале.', 'The controller writes “could not parse cron” to its log, so there is an error, though it has to be looked for in the log.') },
      { id: 'restore', text: bi('восстановление удалённой базы', 'restoring a deleted database'), why: bi('RestoreJob отказывает с сообщением «target Postgres application not found».', 'The RestoreJob refuses with the message “target Postgres application not found”.') },
    ],
    concepts: ['cozy.ticket-triage'],
  },
  mcq(
    'cozy.q.c2-m11f-customer',
    bi('Какой ответ клиенту о бакете без ключей лучше?', 'Which answer to the customer about the bucket without keys is better?'),
    options(
      [bi('«Бакет создали раньше, чем хранилище тенанта стало готово, и ключи не были выданы. Мы выдали их заново, они в консоли»', '“The bucket was created before the tenant’s storage was ready, so no keys were issued. We issued them again, and they are in the console”'), bi('Ответ называет причину простыми словами, говорит, что сделано и где теперь ключи.', 'The answer names the cause in plain words and says what was done and where the keys are now.')],
      [bi('«Релиз bucket-exports-system v1 не переустанавливался из-за интервала HelmRelease в 5\u00a0минут»', '“The release bucket-exports-system v1 was not reinstalled because of the 5-minute HelmRelease interval”'), bi('Это верно, но внутренние имена платформы клиенту ничего не говорят.', 'It is true, but the platform’s internal names tell the customer nothing.')],
      [bi('«Проблема на нашей стороне, мы уже разбираемся и сообщим, когда всё заработает»', '“The problem is on our side; we are looking into it and will let you know once it is fixed”'), bi('Такой ответ не говорит ни причины, ни того, что сделано, хотя обращение уже закрыто.', 'Such an answer gives neither the cause nor what was done, although the ticket is already closed.')],
    ),
    ['cozy.shift-handover'],
  ),
];

export const m11Final: Lesson = {
  id: `${BLOCK}.m11-final`,
  block: BLOCK,
  title: finalTitle(11),
  summary: bi('Тест модуля проверяет метод разбора обращений, двенадцать частых обращений и их следы, передачу обращений администратору платформы и записи для смены и для клиента.', 'The module quiz checks the method for working tickets, the twelve common tickets and their traces, handing tickets to the platform administrator and the records for the shift and for the customer.'),
  introduces: [],
  uses: ['cozy.ticket-triage', 'cozy.escalation', 'cozy.shift-handover', 'cozy.quota-pool', 'cozy.access-level'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, OPS.kubeovnAlerts, OPS.postmortem, OPS.googleSre]),
  sections: [
    text(
      'recap',
      'В этом модуле вы собрали курс в метод. Обращение начинается с вопросов клиенту о приложении, тенанте, времени и тексте ошибки, а платформу читают сверху вниз, от условий приложения и HelmRelease к событиям, квотам и пакетам. Двенадцать частых обращений сводятся к правам, квотам, порядку заказа, версиям, спискам пакетов и адресам, а причины ниже платформы передают администратору платформы. Разбор заканчивается записью для следующей смены и коротким ответом клиенту.',
      'In this module you turned the course into a method. A ticket starts with questions to the customer about the application, the tenant, the time and the error text, and the platform is read from the top down, from the application’s conditions and HelmRelease to the events, quotas and packages. The twelve common tickets come down to permissions, quotas, the order in which things are ordered, versions, package lists and addresses, while causes below the platform go to the platform administrator. An analysis ends with a record for the next shift and a short answer to the customer.',
      'review',
    ),
    moduleQuiz(11, M11_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, вспомните три последних обращения в вашей команде. С чего начинался их разбор, сколько времени ушло на то, чтобы получить от клиента точный текст ошибки, и смогла бы следующая смена продолжить по оставленной записи?',
      'Before you go on, recall the last three tickets in your team. Where did their analysis start, how long did it take to get the exact error text from the customer, and could the next shift have carried on from the record left behind?',
      'review',
    ),
  ],
};
