// Module 11, lesson 2 «Десять частых обращений». The table of C2-DESIGN
// «Лабораторная «Десять обращений»», each row resting on a golden:
// 1 transcripts/09-access-levels.txt and stand-c2-2026-12-24/02 (tenants are
// created only by super-admin); 2 stand-c2-2026-12-24/01 and
// stand-luks-2026-12-24/07-toobig-quota-refusal.txt (the remainder in the
// refusal); 3 transcripts/10-change-and-events.txt (the preflight Job short of
// CPU); 4 stand-luks-2026-12-24/06-datavolume-import-quota.txt (ErrExceededQuota
// of the CDI importer); 5 workshop-labs-2026-12-24/02-bucket-credentials.txt
// scenario B2 (the bucket ordered before the tenant's SeaweedFS, the system
// release installed once, the keys after the order changed) and
// transcripts/06-bucket.txt; 6 stand-c2-2026-12-24/03 (restore needs an
// existing target); 7 stand-luks-2026-12-24/09-plan-invalid-cron.txt and
// workshop-labs-2026-12-24/01-backupjob-wrong-class.txt; 8
// stand-c2-2026-12-24/04 (a pool ahead of its cluster); 9
// stand-c2-2026-12-24/02 (the console from use upwards); 10
// stand-c2-2026-12-24/07 (disabledPackages and the deleted Package). The
// eleventh message, the alert OVNMemberNotConnected
// (packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml:10–16), is
// escalated.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c2Link, mcq, quiz, options, S, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const TICKETS_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-tix-match',
    kind: 'match',
    prompt: bi('Сопоставьте обращение клиента с местом, где оператор увидит причину.', 'Match each customer ticket with the place where the operator sees its cause.'),
    pairs: [
      { id: 'disk', left: bi('«Диск машины не загружается»', '“The machine’s disk does not load”'), right: bi('условие DataVolume `Running=False` с причиной `ErrExceededQuota`', 'the DataVolume condition `Running=False` with the reason `ErrExceededQuota`') },
      { id: 'nightly', left: bi('«Ночные копии не делаются»', '“Nightly backups are not made”'), right: bi('журнал `backup-controller` с «could not parse cron»', 'the `backup-controller` log with “could not parse cron”') },
      { id: 'console', left: bi('«Руководитель не может открыть консоль машины»', '“The manager cannot open the machine’s console”'), right: bi('SubjectAccessReview на подресурс `console` с ответом `false`', 'a SubjectAccessReview on the `console` subresource answering `false`') },
      { id: 'node', left: bi('«Рабочий узел на другой версии»', '“A worker node is on another version”'), right: bi('версии KamajiControlPlane и MachineDeployment', 'the versions of the KamajiControlPlane and the MachineDeployment') },
    ],
    explain: bi('У каждой причины свой след, и метод разбора приводит к нему быстрее, чем перебор всех команд подряд.', 'Each cause leaves its own trace, and the method leads to it faster than trying every command in a row.'),
    concepts: ['cozy.ticket-triage'],
  },
  mcq(
    'cozy.q.c2-tix-bucket',
    bi('Nordline создал дочерний тенант со своим хранилищем и заказал в нём бакет, как только появилось пространство имён тенанта. Бакет Ready, а секрета `bucket-…-credentials` нет и через десять минут. Как его получить?', 'Nordline created a child tenant with its own storage and ordered a bucket in it as soon as the tenant’s namespace appeared. The bucket is Ready, but the `bucket-…-credentials` secret is still missing ten minutes later. How do you get it?'),
    options(
      [bi('Изменить заказ бакета, например добавить пользователя, чтобы системный релиз установился заново', 'Change the bucket order, for example add a user, so that its system release is installed again'), bi('Системный релиз бакета установился один раз, пока хранилище тенанта ещё не было готово, и сам не повторяется. После изменения заказа на эталонной платформе ключи появились через 7\u00a0секунд.', 'The bucket’s system release was installed once, while the tenant’s storage was not ready yet, and it does not repeat by itself. After the order was changed on the reference platform, the keys appeared within 7 seconds.')],
      [bi('Подождать ещё, потому что ключи появятся при следующей сверке HelmRelease', 'Wait longer, because the keys appear at the next HelmRelease reconciliation'), bi('На эталонной платформе их не было и через 13\u00a0минут: пятиминутная сверка HelmRelease не устанавливает релиз заново.', 'On the reference platform they were not there after 13 minutes either: the five-minute HelmRelease reconciliation does not install the release again.')],
      [bi('Выдать клиенту доступ к обычным секретам тенанта, где ключи уже лежат', 'Give the customer access to the tenant’s ordinary secrets, where the keys already are'), bi('Ключи бакета клиент читает через `tenantsecrets`, а дело в том, что их ещё не создали.', 'The customer reads the bucket keys through `tenantsecrets`; the point is that they have not been created yet.')],
    ),
    ['cozy.bucket-keys', 'cozy.ticket-triage'],
  ),
];

export const tenTickets: Lesson = {
  id: `${BLOCK}.ten-tickets`,
  block: BLOCK,
  title: bi('Десять частых обращений и их причины', 'Ten common tickets and their causes'),
  summary: bi(
    'Урок сводит в одну таблицу десять обращений, которые чаще всего приходят платформенной команде, с местом, где видна причина, самой причиной и способом закрыть обращение. Каждая строка опирается на запись настоящей платформы, а одиннадцатое сообщение, оповещение о сети OVN, учит вовремя передать обращение администратору.',
    'The lesson brings into one table the ten tickets that most often reach the platform team, with the place where the cause shows, the cause itself and the way to close the ticket. Each row rests on a recording of a real platform, and the eleventh message, an alert about the OVN network, teaches handing a ticket to the administrator in time.',
  ),
  introduces: [],
  uses: ['cozy.ticket-triage', 'cozy.escalation', 'cozy.access-level', 'cozy.quota-pool', 'cozy.upgrade-hooks', 'cozy.cdi', 'cozy.bucket-keys', 'cozy.restore-target', 'cozy.backup-plan', 'cozy.pool-version-check', 'cozy.bundles', 'cozy.package'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.restoreJobTypes, S.planController, S.platformHelpers, OPS.nodesHelpers, OPS.kubeovnAlerts]),
  sections: [
    text(
      'hook',
      'Большая часть обращений к платформенной команде повторяется. Клиенты пишут разными словами, но за словами стоит одна из нескольких причин, которые вы уже разбирали в этом курсе по отдельности. Таблица ниже собирает их вместе, чтобы по первым словам клиента вы знали, куда смотреть.',
      'Most tickets to the platform team repeat. Customers write in different words, but behind the words stands one of a few causes that you have already worked through one by one in this course. The table below gathers them, so that from the customer’s first words you know where to look.',
      'hook',
    ),
    text(
      'table',
      `| № | Что пишет клиент | Где видна причина | Причина | Как закрыть |
| --- | --- | --- | --- | --- |
| 1 | «Не могу создать тенант для подрядчика» | \`kubectl auth can-i create tenants.apps.cozystack.io\` от имени пользователя и его групп | у пользователя уровень \`admin\`, а тенанты создаёт только \`super-admin\` | перенести пользователя в группу \`super-admin\` с согласия клиента или создать тенант силами оператора |
| 2 | «Дочерний тенант не создаётся, хотя квоты много» | сообщение отказа с остатком квоты, отданным детям и занятым пулом | большая часть квоты родителя уже отдана детям | назвать клиенту остаток из сообщения и уменьшить заказ или увеличить квоту родителя |
| 3 | «Обновление базы висит полчаса» | события задания \`preflight\` с \`exceeded quota\` | заданию проверки перед обновлением не хватает процессора в квоте | освободить или увеличить квоту, после чего HelmRelease сам повторит обновление |
| 4 | «Диск машины не загружается» | условие DataVolume \`Running=False\` с причиной \`ErrExceededQuota\` | загрузчику CDI не хватает квоты | увеличить квоту в пределах пула, и загрузка завершится |
| 5 | «Бакет Ready, а ключей нет» | нет \`tenantsecret\` \`bucket-<имя>-<пользователь>-credentials\` | бакет заказан в новом тенанте до того, как появилось его собственное хранилище | изменить заказ бакета, и секрет с ключами появится |
| 6 | «Мы удалили базу, верните» | RestoreJob с отказом «target Postgres application not found» | восстановлению нужна существующая цель | заказать пустое приложение с прежними значениями и восстановить в него копию |
| 7 | «Ночные копии не делаются» | журнал \`backup-controller\` с «could not parse cron» или BackupJob с \`BackupClassNotFound\` | неверный cron в плане или неверный класс в заказе | исправить план или пересоздать заказ с классом \`cozy-default\` |
| 8 | «Кластер собрался, но рабочий узел на другой версии» | версии KamajiControlPlane и MachineDeployment | группа узлов заказана одним файлом с кластером и обогнала его версию | указать версию группы явно и дождаться узлов на версии control plane |
| 9 | «Руководитель не может открыть консоль машины» | SubjectAccessReview на подресурс \`console\` | у пользователя уровень \`view\`, а консоль открывается с уровня \`use\` | добавить пользователя в группу \`use\` |
| 10 | «NATS пропал из маркетплейса, а наш NATS работает, и мы не можем его удалить» | \`packages.cozystack.io "cozystack.nats-application" not found\` и вид \`nats\` вне API | коллега внёс пакет в \`disabledPackages\` и удалил объект \`Package\` | убрать пакет из списка, и вид вернётся в каталог вместе с заказом клиента |`,
      `| # | What the customer writes | Where the cause shows | Cause | How to close it |
| --- | --- | --- | --- | --- |
| 1 | “I cannot create a tenant for a contractor” | \`kubectl auth can-i create tenants.apps.cozystack.io\` as the user and their groups | the user has the \`admin\` level, and only \`super-admin\` creates tenants | move the user into the \`super-admin\` group with the customer’s consent, or have the operator create the tenant |
| 2 | “A child tenant is not created, though there is plenty of quota” | the refusal message with the remainder, what is given to children and what the pool uses | most of the parent’s quota is already given to its children | tell the customer the remainder from the message and shrink the order or raise the parent’s quota |
| 3 | “The database upgrade has hung for half an hour” | the events of the \`preflight\` job with \`exceeded quota\` | the pre-upgrade check job lacks CPU in the quota | free or raise the quota, and the HelmRelease retries the upgrade by itself |
| 4 | “The machine’s disk does not load” | the DataVolume condition \`Running=False\` with the reason \`ErrExceededQuota\` | the CDI importer lacks quota | raise the quota within the pool, and the import completes |
| 5 | “The bucket is Ready, but there are no keys” | no \`tenantsecret\` \`bucket-<name>-<user>-credentials\` | the bucket was ordered in a new tenant before its own storage existed | change the bucket order, and the secret with the keys appears |
| 6 | “We deleted the database, bring it back” | a RestoreJob with the refusal “target Postgres application not found” | a restore needs an existing target | order an empty application with the same values and restore the backup into it |
| 7 | “Nightly backups are not made” | the \`backup-controller\` log with “could not parse cron”, or a BackupJob with \`BackupClassNotFound\` | a wrong cron in the plan or a wrong class in the order | fix the plan, or recreate the order with the class \`cozy-default\` |
| 8 | “The cluster came up, but a worker node is on another version” | the versions of the KamajiControlPlane and the MachineDeployment | the node pool was ordered in one file with the cluster and got ahead of its version | set the pool’s version explicitly and wait for the nodes on the control plane version |
| 9 | “The manager cannot open the machine’s console” | a SubjectAccessReview on the \`console\` subresource | the user has the \`view\` level, while the console opens from \`use\` upwards | add the user to the \`use\` group |
| 10 | “NATS disappeared from the marketplace, while our NATS runs and we cannot delete it” | \`packages.cozystack.io "cozystack.nats-application" not found\` and the kind \`nats\` gone from the API | a colleague put the package into \`disabledPackages\` and deleted the \`Package\` object | take the package off the list, and the kind returns to the catalog together with the customer’s order |`,
    ),
    text(
      'quota',
      `Четыре строки из десяти — квоты, и у каждой свой след. Отказ при заказе тенанта приходит сразу и называет остаток, а поды заданий и загрузчиков получают отказ позже, и его видно только в событиях или условиях, пока клиент ждёт ([урок «Где квота отказывает и где искать след отказа»](${c2Link('refusals')})). В строке 3 есть подвох: HelmRelease повторяет обновление сам, но каждый повтор снова запускает задание проверки, а новые, более крупные поды базы могут занять освобождённое место. Поэтому после правки квоты оператор дожидается, пока HelmRelease станет Ready, а не закрывает обращение сразу.`,
      `Four rows out of ten are quotas, and each leaves its own trace. A refusal when a tenant is ordered comes at once and names the remainder, while job and importer pods are refused later, and that shows only in the events or conditions while the customer waits ([lesson «Where the quota refuses and where to find the trace»](${c2Link('refusals')})). Row 3 hides a catch: the HelmRelease retries the upgrade by itself, but each retry runs the check job again, and the new, larger database pods can take the freed room. So after the quota fix the operator waits until the HelmRelease is Ready instead of closing the ticket at once.`,
    ),
    text(
      'quiet',
      'Строки 5 и 10 опаснее остальных тем, что платформа в них не сообщает об ошибке. Бакет, заказанный в новый тенант, чьё собственное хранилище ещё не создано, показывает Ready, а его системный релиз устанавливается один раз и сам не повторяется, так что ключи не появляются и через 13\u00a0минут. Помогает любое изменение заказа, после которого релиз устанавливается заново. В строке 10 вид `nats` пропал из API, и клиент не видит свой заказ и не может его удалить, хотя его HelmRelease и поды продолжают работать. Вид возвращается, когда пакет убирают из `disabledPackages`, и тогда клиент снова видит свой NATS.',
      'Rows 5 and 10 are more dangerous than the rest because the platform reports no error in them. A bucket ordered into a new tenant whose own storage does not exist yet shows Ready, while its system release is installed once and does not repeat by itself, so the keys do not appear even after 13 minutes. Any change of the order helps, after which the release is installed again. In row 10 the kind `nats` has gone from the API, and the customer cannot see its order or delete it, although its HelmRelease and pods keep running. The kind returns when the package is taken off `disabledPackages`, and then the customer sees its NATS again.',
    ),
    quiz('check-bucket', 'cozy.q.c2-tix-bucket'),
    text(
      'ovn',
      'Одиннадцатое сообщение в очереди обычно приходит не от клиента, а от мониторинга. Оповещение `OVNMemberNotConnected` срабатывает, когда участник кластера баз OVN две минуты сообщает, что у него нет связи с остальными, то есть сеть платформы на одном из узлов работает не так, как должна. Ни квота, ни права, ни версии этого не объясняют, и чинить сеть узла оператор платформы не должен. Правильное действие — эскалация администратору с записью: какое оповещение и с какого времени, какой узел и адрес названы в нём, жалуются ли клиенты этого узла и что вы проверили на уровне платформы.',
      'The eleventh message in the queue usually comes not from a customer but from monitoring. The `OVNMemberNotConnected` alert fires when a member of the OVN database cluster reports for two minutes that it has no connection to the others, which means the platform network on one of the nodes is not working as it should. Neither quotas nor rights nor versions explain this, and the platform operator should not repair a node’s network. The right action is an escalation to the administrator with a record: which alert and since when, which node and address it names, whether customers on that node complain and what you checked at the platform level.',
    ),
    quiz('check-match', 'cozy.q.c2-tix-match'),
    summary(
      'Десять частых обращений сводятся к уровням доступа, квотам, порядку заказа, версиям групп узлов, планам и классам копий и спискам пакетов платформы, и у каждой причины свой след: проверка прав, сообщение отказа, события, условия, журнал контроллера или версии объектов. Бакет без ключей и пропавший из каталога вид платформа не отмечает ошибкой, поэтому их ищут по отсутствию ожидаемого объекта. Оповещение о сети OVN уходит администратору эскалацией с записью проверенного.',
      'The ten common tickets come down to access levels, quotas, the order of ordering, node pool versions, backup plans and classes and the platform’s package lists, and each cause has its own trace: a rights check, a refusal message, events, conditions, a controller log or object versions. The platform marks neither a bucket without keys nor a kind gone from the catalog as an error, so they are found by the absence of an expected object. An alert about the OVN network goes to the administrator as an escalation with a record of what was checked.',
    ),
  ],
};
