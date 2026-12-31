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
// stand-c2-2026-12-24/07 (disabledPackages and the deleted Package). Rows 11
// and 12 were added in review round 29.12.2026 (r03 ЭКС/37): 11
// stand-recheck-2026-12-24/04-loadbalancer-quota.txt (services.loadbalancers in
// the tenant quota refuses the LoadBalancer of external: true), 12
// transcripts/02-tenants.txt (the label namespace.cozystack.io/ingress names the
// tenant whose ingress publishes the namespace). The last
// message, the alert OVNMemberNotConnected
// (packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml:10–16), is
// escalated.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, c2Link, mcq, quiz, options, S, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const TICKETS_QUIZ: QuizItem[] = [
  // A question between the table and the quiet rows, so three prose sections do not run in a row (review round 29.12.2026, МЕТ-6/1).
  mcq(
    'cozy.q.c2-tix-quota-done',
    bi('Обновление базы висело из-за квоты, и вы её увеличили. Когда можно закрывать обращение?', 'A database upgrade hung on the quota, and you raised it. When may the ticket be closed?'),
    options(
      [bi('Когда HelmRelease базы станет Ready', 'When the database’s HelmRelease is Ready'), bi('HelmRelease повторяет обновление сам, и каждый повтор снова запускает задание проверки. Новые поды базы могут занять освобождённое место, поэтому закрывают по готовности, а не по правке квоты.', 'The HelmRelease repeats the upgrade by itself, and every retry starts the check job again. The new database pods can take the freed room, so the ticket is closed when the release is ready, not when the quota is changed.')],
      [bi('Сразу после правки квоты, потому что причина устранена', 'Right after the quota change, because the cause is removed'), bi('Правка квоты ещё не значит, что обновление прошло: следующий повтор может снова упереться в квоту.', 'A quota change does not yet mean the upgrade went through: the next retry may hit the quota again.')],
      [bi('Когда клиент подтвердит, что отказов в событиях больше нет', 'When the customer confirms there are no more refusals in the events'), bi('События читает оператор платформы, а признак закрытия для обновления — готовый HelmRelease.', 'The events are read by the platform operator, and the closing condition of an upgrade is a ready HelmRelease.')],
    ),
    ['cozy.upgrade-hooks', 'cozy.ticket-triage'],
  ),
  // A question right after the table, so the hook, the table and the quota rows do not run as three prose sections (v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-tix-address',
    bi('«Аналитика» заказала базу с `external: true`. База не готова, а сообщение её HelmRelease заканчивается словами `exceeded quota: tenant-quota, requested: services.loadbalancers=1, used: services.loadbalancers=0, limited: services.loadbalancers=0`. Что делает платформенная команда, если команде нужен один внешний адрес?', 'Analytics ordered a database with `external: true`. The database is not ready, and its HelmRelease’s message ends with `exceeded quota: tenant-quota, requested: services.loadbalancers=1, used: services.loadbalancers=0, limited: services.loadbalancers=0`. What does the platform team do if the team needs one external address?'),
    options(
      [bi('Увеличивает `services.loadbalancers` в объекте Tenant команды до одного', 'Raises `services.loadbalancers` in the team’s Tenant object to one'), bi('Ключ в квоте тенанта считает адреса пула, и при нуле Service типа LoadBalancer создать нельзя. С одним адресом в квоте HelmRelease повторяет установку сам, и база получает адрес.', 'The key in the tenant quota counts the pool’s addresses, and at zero no LoadBalancer Service can be created. With one address in the quota the HelmRelease retries the installation by itself, and the database gets its address.')],
      [bi('Убирает ключ `services.loadbalancers` из квоты тенанта совсем', 'Removes the key `services.loadbalancers` from the tenant quota altogether'), bi('Без ключа адреса пула для тенанта не считаются вовсе, и команда сможет занять их сколько угодно, а ей нужен один.', 'Without the key the pool’s addresses are not counted for the tenant at all, and the team could take as many as it likes, while it needs one.')],
      [bi('Увеличивает команде квоту процессоров, потому что база не поместилась', 'Raises the team’s CPU quota, because the database did not fit'), bi('Сообщение называет счётчик адресов, а процессоров подам базы хватило.', 'The message names the counter of addresses, and the database’s pods had enough CPU.')],
      [bi('Выключает у базы `external`, чтобы релиз установился', 'Switches `external` off on the database, so that the release installs'), bi('Релиз установится, но без внешнего адреса, а партнёр команды подключается к базе снаружи платформы.', 'The release installs, but without an external address, while the team’s partner connects to the database from outside the platform.')],
    ),
    ['cozy.tenant-quota', 'cozy.ticket-triage'],
  ),
  {
    id: 'cozy.q.c2-tix-match',
    kind: 'match',
    prompt: bi('Сопоставьте обращение клиента с местом, где оператор платформы увидит причину.', 'Match each customer ticket with the place where the platform operator sees its cause.'),
    pairs: [
      { id: 'disk', left: bi('«Диск машины не загружается»', '“The machine’s disk never finishes importing”'), right: bi('предупреждение `ErrExceededQuota` о DataVolume в событиях пространства имён', 'an `ErrExceededQuota` warning about the DataVolume in the namespace’s events') },
      { id: 'nightly', left: bi('«Ночные копии не делаются»', '“Nightly backups are not made”'), right: bi('журнал `backup-controller` с «could not parse cron»', 'the `backup-controller` log with “could not parse cron”') },
      { id: 'console', left: bi('«Руководитель не может открыть консоль машины»', '“The manager cannot open the machine’s console”'), right: bi('SubjectAccessReview на подресурс `console` с ответом `false`', 'a SubjectAccessReview on the `console` subresource answering `false`') },
      { id: 'node', left: bi('«Рабочий узел на другой версии»', '“A worker node is on another version”'), right: bi('версии KamajiControlPlane и MachineDeployment', 'the versions of the KamajiControlPlane and the MachineDeployment') },
    ],
    explain: bi('У каждой причины свой след, и метод разбора приводит к нему быстрее, чем перебор всех команд подряд.', 'Each cause leaves its own trace, and the method leads to it faster than running every command in turn.'),
    concepts: ['cozy.ticket-triage'],
  },
  mcq(
    'cozy.q.c2-tix-bucket',
    bi('Nordline создал дочерний тенант со своим хранилищем и заказал в нём бакет, как только появилось пространство имён тенанта. Бакет Ready, а секрета `bucket-…-credentials` нет и через десять минут. Как его получить?', 'Nordline created a child tenant with its own storage and ordered a bucket in it as soon as the tenant’s namespace appeared. The bucket is Ready, but the `bucket-…-credentials` secret is still missing ten minutes later. How do you get it?'),
    options(
      [bi('Изменить заказ бакета, например добавить пользователя, чтобы системный релиз установился заново', 'Change the bucket order, for example add a user, so that its system release is installed again'), bi('Системный релиз бакета установился один раз, пока хранилище тенанта ещё не было готово, и сам не повторяется. После изменения заказа на платформе Cozystack 1.8.0 ключи появились через 7\u00a0секунд.', 'The bucket’s system release was installed once, while the tenant’s storage was not ready yet, and it does not repeat by itself. After the order was changed on Cozystack 1.8.0, the keys appeared within 7 seconds.')],
      [bi('Подождать ещё, потому что ключи появятся при следующей сверке HelmRelease', 'Wait longer, because the keys appear at the next HelmRelease reconciliation'), bi('На платформе Cozystack 1.8.0 их не было и через 13\u00a0минут: пятиминутная сверка HelmRelease не устанавливает релиз заново.', 'On Cozystack 1.8.0 they were not there after 13 minutes either: the five-minute HelmRelease reconciliation does not install the release again.')],
      [bi('Выдать клиенту доступ к обычным секретам тенанта, где ключи уже лежат', 'Give the customer access to the tenant’s ordinary secrets, where the keys already are'), bi('Ключи бакета клиент читает через `tenantsecrets`, а дело в том, что их ещё не создали.', 'The customer reads the bucket keys through `tenantsecrets`; the point is that they have not been created yet.')],
    ),
    ['cozy.bucket-keys', 'cozy.ticket-triage'],
  ),
];

export const tenTickets: Lesson = {
  id: `${BLOCK}.ten-tickets`,
  block: BLOCK,
  title: bi('Двенадцать частых обращений и их причины', 'Twelve common tickets and their causes'),
  summary: bi(
    'Урок сводит в одну таблицу двенадцать обращений, которые чаще всего приходят платформенной команде, с местом, где видна причина, самой причиной и способом закрыть обращение. Каждая строка опирается на запись настоящей платформы, а последнее сообщение, оповещение о сети OVN, учит вовремя передать обращение администратору.',
    'The lesson brings into one table the twelve tickets that most often reach the platform team, with the place where the cause shows, the cause itself and the way to close the ticket. Each row rests on a recording of a real platform, and the last message, an alert about the OVN network, teaches handing a ticket to the platform administrator in time.',
  ),
  introduces: [],
  uses: ['cozy.ticket-triage', 'cozy.escalation', 'cozy.access-level', 'cozy.quota-pool', 'cozy.upgrade-hooks', 'cozy.cdi', 'cozy.bucket-keys', 'cozy.restore-target', 'cozy.backup-plan', 'cozy.pool-version-check', 'cozy.bundles', 'cozy.package', 'cozy.tenant-quota', 'cozy.tenant-host'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.restoreJobTypes, S.planController, S.platformHelpers, OPS.nodesHelpers, OPS.kubeovnAlerts]),
  sections: [
    text(
      'hook',
      'Большая часть обращений к платформенной команде повторяется. Клиенты пишут разными словами, но за словами стоит одна из нескольких причин, которые вы уже разбирали в этом курсе по отдельности. Таблица ниже собирает их вместе, чтобы по первым словам клиента вы знали, куда смотреть.',
      'Most tickets to the platform team come up again and again. Customers write in different words, but behind the words lies one of a few causes that you have already worked through one by one in this course. The table below gathers them, so that from the customer’s first words you know where to look.',
      'hook',
    ),
    text(
      'table',
      `<!-- table: cards -->
| № | Что пишет клиент | Где видна причина | Причина | Как закрыть |
| --- | --- | --- | --- | --- |
| 1 | «Не могу создать тенант для подрядчика» | \`kubectl auth can-i create tenants.apps.cozystack.io\` от имени пользователя и его групп | у пользователя уровень \`admin\`, а тенанты создаёт только \`super-admin\` | перенести пользователя в группу \`super-admin\` с согласия клиента или создать тенант силами оператора платформы |
| 2 | «Дочерний тенант не создаётся, хотя квоты много» | сообщение отказа с остатком квоты, отданным дочерним тенантам и занятым пулом | большая часть квоты родителя уже отдана дочерним тенантам | назвать клиенту остаток из сообщения и уменьшить заказ или увеличить квоту родителя |
| 3 | «Обновление базы висит полчаса» | события задания \`preflight\` с \`exceeded quota\` | заданию проверки перед обновлением не хватает процессора в квоте | освободить или увеличить квоту, после чего HelmRelease сам повторит обновление |
| 4 | «Диск машины не загружается» | предупреждение \`ErrExceededQuota\` о DataVolume в событиях пространства имён клиента (условие DataVolume \`Running=False\` видно только администратору кластера) | загрузчику CDI не хватает квоты | увеличить квоту в пределах пула, и загрузка завершится |
| 5 | «Бакет Ready, а ключей нет» | нет \`tenantsecret\` \`bucket-<имя>-<пользователь>-credentials\` | бакет заказан в новом тенанте до того, как появилось его собственное хранилище | изменить заказ бакета, и секрет с ключами появится |
| 6 | «Мы удалили базу, верните» | RestoreJob с отказом «target Postgres application not found» | восстановлению нужна существующая цель | заказать пустое приложение той же мажорной версии и с томом не меньше прежнего и восстановить в него копию |
| 7 | «Ночные копии не делаются» | журнал \`backup-controller\` с «could not parse cron» или BackupJob с \`BackupClassNotFound\` | неверный cron в плане или неверный класс в заказе | исправить план или пересоздать заказ с классом \`cozy-default\` |
| 8 | «Кластер собрался, но рабочий узел на другой версии» | версии KamajiControlPlane и MachineDeployment | группа узлов заказана одним файлом с кластером и обогнала его версию | указать версию группы явно и дождаться узлов на версии control plane |
| 9 | «Руководитель не может открыть консоль машины» | SubjectAccessReview на подресурс \`console\` | у пользователя уровень \`view\`, а консоль открывается с уровня \`use\` | добавить пользователя в группу \`use\` |
| 10 | «NATS пропал из маркетплейса, а наш NATS работает, и мы не можем его удалить» | \`packages.cozystack.io "cozystack.nats-application" not found\` и вид \`nats\` вне API | коллега внёс пакет в \`disabledPackages\` и удалил объект \`Package\` | убрать пакет из списка, и вид вернётся в каталог вместе с заказом клиента |
| 11 | «Базе с внешним доступом не выдали адрес» | сообщение HelmRelease с \`exceeded quota: tenant-quota, requested: services.loadbalancers=1\` | в квоте тенанта задан ключ \`services.loadbalancers\`, и адреса пула в ней кончились | увеличить \`services.loadbalancers\` в объекте Tenant на столько адресов, сколько нужно клиенту, после чего HelmRelease сам повторит установку |
| 12 | «Наш домен перестал открываться» | метка \`namespace.cozystack.io/ingress\` пространства имён клиента и адрес Service \`<имя>-ingress-controller\` названного в ней тенанта | запись DNS домена клиента не указывает на адрес ingress, через который публикуется его тенант | назвать клиенту адрес этого ingress, а запись DNS он заводит сам |`,
      `<!-- table: cards -->
| # | What the customer writes | Where the cause shows | Cause | How to close it |
| --- | --- | --- | --- | --- |
| 1 | “I cannot create a tenant for a contractor” | \`kubectl auth can-i create tenants.apps.cozystack.io\` as the user and their groups | the user has the \`admin\` level, and only \`super-admin\` creates tenants | move the user into the \`super-admin\` group with the customer’s consent, or have the platform operator create the tenant |
| 2 | “A child tenant is not created, though there is plenty of quota” | the refusal message with the remainder, what is given to child tenants and what the pool uses | most of the parent’s quota is already given to its child tenants | tell the customer the remainder from the message and shrink the order or raise the parent’s quota |
| 3 | “The database upgrade has hung for half an hour” | the events of the \`preflight\` job with \`exceeded quota\` | the pre-upgrade check job lacks CPU in the quota | free or raise the quota, and the HelmRelease retries the upgrade by itself |
| 4 | “The machine’s disk never finishes importing” | an \`ErrExceededQuota\` warning about the DataVolume in the events of the customer’s namespace (the DataVolume condition \`Running=False\` is visible to the cluster administrator only) | the CDI importer lacks quota | raise the quota within the pool, and the import completes |
| 5 | “The bucket is Ready, but there are no keys” | no \`tenantsecret\` \`bucket-<name>-<user>-credentials\` | the bucket was ordered in a new tenant before its own storage existed | change the bucket order, and the secret with the keys appears |
| 6 | “We deleted the database, bring it back” | a RestoreJob with the refusal “target Postgres application not found” | a restore needs an existing target | order an empty application of the same major version with a volume no smaller than before, and restore the backup into it |
| 7 | “Nightly backups are not made” | the \`backup-controller\` log with “could not parse cron”, or a BackupJob with \`BackupClassNotFound\` | a wrong cron in the plan or a wrong class in the order | fix the plan, or recreate the order with the class \`cozy-default\` |
| 8 | “The cluster came up, but a worker node is on another version” | the versions of the KamajiControlPlane and the MachineDeployment | the node group was ordered in one file with the cluster and got ahead of its version | set the node group’s version explicitly and wait for the nodes on the control plane version |
| 9 | “The manager cannot open the machine’s console” | a SubjectAccessReview on the \`console\` subresource | the user has the \`view\` level, while the console opens from \`use\` upwards | add the user to the \`use\` group |
| 10 | “NATS disappeared from the marketplace, while our NATS runs and we cannot delete it” | \`packages.cozystack.io "cozystack.nats-application" not found\` and the kind \`nats\` gone from the API | a colleague put the package into \`disabledPackages\` and deleted the \`Package\` object | take the package off the list, and the kind returns to the catalog together with the customer’s order |
| 11 | “Our database with external access got no address” | the HelmRelease message with \`exceeded quota: tenant-quota, requested: services.loadbalancers=1\` | the tenant quota sets the key \`services.loadbalancers\`, and the pool addresses in it have run out | raise \`services.loadbalancers\` in the Tenant object by as many addresses as the customer needs, and the HelmRelease retries the installation by itself |
| 12 | “Our domain stopped opening” | the label \`namespace.cozystack.io/ingress\` of the customer’s namespace and the address of the Service \`<name>-ingress-controller\` of the tenant it names | the DNS record of the customer’s domain does not point at the address of the ingress its tenant is published through | tell the customer that ingress’s address; the customer creates the DNS record itself |`,
    ),
    quiz('check-address', 'cozy.q.c2-tix-address'),
    text(
      'quota',
      `Четыре строки из первых десяти — квоты процессоров и памяти, и у каждой свой след. Отказ при заказе тенанта приходит сразу и называет остаток, а поды заданий и загрузчиков получают отказ позже, и его видно только в событиях или условиях, пока клиент ждёт ([урок «Где квота отказывает и где искать след отказа»](${c2Link('refusals')})). В строке 3 есть подвох: HelmRelease повторяет обновление сам, но каждый повтор снова запускает задание проверки, а новые, более крупные поды базы могут занять освобождённое место. Поэтому после правки квоты оператор платформы дожидается, пока HelmRelease станет Ready, а не закрывает обращение сразу.`,
      `Four of the first ten rows are quotas of CPU and memory, and each leaves its own trace. A refusal when a tenant is ordered comes at once and names the remainder, while job and importer pods are refused later, and that shows only in the events or conditions while the customer waits ([the lesson “Where the quota refuses and where to find the trace”](${c2Link('refusals')})). Row 3 hides a catch: the HelmRelease retries the upgrade by itself, but each retry runs the check job again, and the new, larger database pods can take the freed room. So after the quota fix the platform operator waits until the HelmRelease is Ready instead of closing the ticket at once.`,
    ),
    quiz('check-quota-done', 'cozy.q.c2-tix-quota-done'),
    text(
      'quiet',
      'Строки 5 и 10 опаснее остальных тем, что платформа в них не сообщает об ошибке. Бакет, заказанный в новом тенанте, у которого ещё нет собственного хранилища, показывает Ready, а его системный релиз устанавливается один раз и сам не повторяется, так что ключи не появляются и через 13\u00a0минут. Помогает любое изменение заказа, после которого релиз устанавливается заново. В строке 10 вид `nats` пропал из API, и клиент не видит свой заказ и не может его удалить, хотя его HelmRelease и поды продолжают работать. Вид возвращается, когда пакет убирают из `disabledPackages`, и тогда клиент снова видит свой NATS.',
      'Rows 5 and 10 are more dangerous than the rest because the platform reports no error in them. A bucket ordered into a new tenant whose own storage does not exist yet shows Ready, while its system release is installed once and does not repeat by itself, so the keys do not appear even after 13 minutes. Any change of the order helps, after which the release is installed again. In row 10 the kind `nats` has gone from the API, and the customer cannot see its order or delete it, although its HelmRelease and pods keep running. The kind returns when the package is taken off `disabledPackages`, and then the customer sees its NATS again.',
    ),
    quiz('check-bucket', 'cozy.q.c2-tix-bucket'),
    text(
      'network',
      `Строки 11 и 12 приходят от клиентов, которые публикуют свои приложения наружу. В строке 11 платформа принимает заказ базы с \`external: true\`, но Service типа LoadBalancer не создаётся, потому что ключ \`services.loadbalancers\` в квоте тенанта считает адреса пула и при нуле не пропускает ни одного ([урок «Свой адрес из пула и балансировщик TCP»](${c1Link('own-address')}) курса «Cozystack для команд приложений»). Причина видна только в сообщении HelmRelease, а база остаётся неготовой. В строке 12 платформа исправна, и причина лежит у клиента: запись DNS его домена должна указывать на адрес ingress, через который публикуется его тенант. Своего ingress у клиента обычно нет, и тогда метка \`namespace.cozystack.io/ingress\` его пространства имён называет ближайшего предка, у которого ingress включён ([урок «Дерево тенантов для компании и для провайдера»](${c2Link('trees')})). Адрес этого ingress платформенная команда сообщает клиенту и ничего на платформе для этого не меняет.`,
      `Rows 11 and 12 come from customers who publish their applications to the outside. In row 11 the platform accepts the order of a database with \`external: true\`, but no LoadBalancer Service is created, because the key \`services.loadbalancers\` in the tenant quota counts the pool’s addresses and at zero lets none through ([the lesson “An address of its own and the TCP Balancer”](${c1Link('own-address')}) of the course Cozystack for Application Teams). The cause shows only in the HelmRelease’s message, and the database stays not ready. In row 12 the platform works, and the cause lies with the customer: the DNS record of its domain has to point at the address of the ingress its tenant is published through. A customer usually has no ingress of its own, and then the label \`namespace.cozystack.io/ingress\` of its namespace names the nearest ancestor that has ingress switched on ([the lesson “A tenant tree for a company and for a provider”](${c2Link('trees')})). The platform team tells the customer that ingress’s address and changes nothing on the platform for it.`,
    ),
    text(
      'ovn',
      'Последнее сообщение в очереди обычно приходит не от клиента, а от мониторинга. Оповещение `OVNMemberNotConnected` срабатывает, когда участник кластера баз OVN (Northbound или Southbound) две минуты сообщает, что потерял связь с остальными участниками. Базы OVN входят в системный пакет Kube-OVN, который ставит и обновляет сама платформа, а сопровождает администратор платформы. Ни квота, ни права, ни версии этого не объясняют, и чинить базы OVN оператор платформы не должен. Правильное действие — передать обращение администратору платформы вместе с записью: какое оповещение и с какого времени, какой узел стоит за адресом из оповещения (само оповещение узел не называет), жалуются ли клиенты этого узла и что вы проверили на уровне платформы.',
      'The last message in the queue usually comes not from a customer but from monitoring. The `OVNMemberNotConnected` alert fires when a member of the OVN database cluster (Northbound or Southbound) reports for two minutes that it has lost its connection to the other members. The OVN databases belong to the system package Kube-OVN, which the platform installs and upgrades itself and the platform administrator runs. Neither quotas nor permissions nor versions explain this, and the platform operator should not repair the OVN databases. The right action is a hand-over to the platform administrator with a record: which alert and since when, which node stands behind the address in the alert (the alert itself does not name the node), whether customers on that node complain and what you checked at the platform level.',
    ),
    quiz('check-match', 'cozy.q.c2-tix-match'),
    summary(
      'Двенадцать частых обращений сводятся к уровням доступа, квотам, порядку заказа, версиям групп узлов, планам и классам копий и спискам пакетов платформы, и у каждой причины свой след: проверка прав, сообщение отказа, события, условия, журнал контроллера или версии объектов. Бакет без ключей и пропавший из каталога вид платформа не отмечает ошибкой, поэтому их ищут по отсутствию ожидаемого объекта. Оповещение о базах OVN передают администратору платформы вместе с записью того, что проверено.',
      'The twelve common tickets come down to access levels, quotas, the order in which things are ordered, node group versions, backup plans and classes and the platform’s package lists, and each cause has its own trace: a permissions check, a refusal message, events, conditions, a controller log or object versions. The platform marks neither a bucket without keys nor a kind gone from the catalog as an error, so they are found by the absence of an expected object. An alert about the OVN network is handed over to the platform administrator with a record of what was checked.',
    ),
  ],
};
