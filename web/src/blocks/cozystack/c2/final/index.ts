// The capstone «Новое подразделение» and the closing lesson with the exam of
// the course «Оператор платформы Cozystack» (C2-DESIGN «Итоговый проект»,
// «Итоговый урок и экзамен»). The capstone is the lab c2.capstone
// (labs/capstone.ts) on a fresh platform of its own; the closing lesson puts
// the course together, names the next course of the line (cozystack/
// PLAN.ru.md: C3 platform administrator, C4 a public cloud of one's own) and
// leads to the exam (exam.ts). The self-check rests on the goldens the module
// lessons cite: the quota refusal (stand-luks-2026-12-24/07), the wait of a
// HelmRelease for its dependency (stand-c2-2026-12-24/06), the Plan's cron in
// UTC (workshop-2026-12-23/14-plan-utc.txt) and the migration that waits on
// the tenant quota (stand-luks-2026-12-24/05).

import { bi, type Bi } from '../../../../core/i18n';
import type { CalloutSection, Lesson, QuizItem, Section } from '../../../../core/types';
import { BLOCK, VERIFIED, after, callout, lab, mcq, options, quiz, S, src, text } from '../shared';

/** stand-luks-2026-12-24/07-toobig-quota-refusal.txt: the refusal of a child tenant that asks too much. */
const TOOBIG = `* spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 5 of the tenant owning namespace tenant-cozystand-academy (it allows 8, 2 already allocated to other sub-tenants, 1 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;

const withAction = (s: Section, label: Bi, href: string): Section => ({ ...(s as CalloutSection), action: { label, href } });
const EXAM_HREF = `#/exam/${BLOCK}.exam`;

export const capstoneLesson: Lesson = {
  id: `${BLOCK}.capstone`,
  block: BLOCK,
  title: bi('Итоговый проект «Новое подразделение»', 'Capstone: a new department'),
  summary: bi(
    'Вы подключаете к платформе новое подразделение «Веллума» по заданию без пошаговых команд: дерево тенантов с квотами, доступ для четырёх человек, образ для склада, ночные копии базы, заказ и обновление кластера, обслуживание узла и запись для следующей смены.',
    'You connect a new Vellum department to the platform from a task without step-by-step commands: a tenant tree with quotas, access for four people, an image for the warehouse, nightly database backups, ordering and upgrading a cluster, node maintenance and a note for the next shift.',
  ),
  introduces: [],
  uses: ['cozy.quota-pool', 'cozy.tenant-groups', 'cozy.keycloak-realm-user', 'cozy.access-inheritance', 'cozy.helm-adoption', 'cozy.backup-strategy', 'cozy.pool-version-check', 'cozy.surge-rollout', 'cozy.live-migration', 'cozy.migration-headroom', 'cozy.shift-handover'],
  tier: 'core',
  // Seven parts on a fresh platform with their own time windows in labs/capstone.ts (0–150 minutes); most of
  // the time goes to waiting for the platform (a tenant cluster, its upgrade, a backup, a migration), so the
  // capstone is not held to the length of an ordinary lesson, as in C1 (МЕТ-7/1).
  minutes: 150,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.keycloakGroups, S.tenantRbac, S.platformValues]),
  sections: [
    text(
      'why',
      'Каждая лабораторная курса учила одному действию платформенной команды на заранее подготовленной платформе. В настоящей работе действия приходят вместе: компания присоединяет новое подразделение, и за одну смену платформенная команда строит ему дерево тенантов, раздаёт доступ, принимает его базу, кластер и машины и передаёт дела следующей смене. Итоговый проект проверяет, что вы умеете сделать всё это сами, выбирая порядок шагов и команды.',
      'Every lab of the course taught one action of the platform team on a platform prepared in advance. In real work the actions come together: the company takes in a new department, and within one shift the platform team builds its tenant tree, hands out access, takes over its database, cluster and machines, and hands the work over to the next shift. The capstone checks that you can do all of this yourself, choosing the order of the steps and the commands.',
      'hook',
    ),
    text(
      'what',
      'Проект идёт на своей, свежей платформе с тремя узлами, где включён вход через Keycloak. Платформенная команда уже завела под `vellum` тенант `logistics` с квотой в 60\u00a0процессоров, включила системный бакет `cozy-backups` для копий, а подразделение перенесло в свой тенант базу `ledger` и машину `scanner`, которая работает на узле `srv2`. В Keycloak уже есть учётные записи четырёх человек подразделения, но без групп. Вы работаете оператором платформы с правами администратора кластера.\n\nЗадание состоит из семи частей. Сначала вы строите дерево подразделения из двух дочерних тенантов с квотами, затем раздаёте четырём людям доступ и проверяете его, включаете коллекцию образов с одним образом и заказываете из него диск, ставите базу на ночное копирование, заказываете кластер подразделения и обновляете его, освобождаете узел для администратора платформы и в конце пишете запись для следующей смены. Цели проверяют только результат на платформе, а подсказки называют модуль, где это разбиралось, но не дают готовых команд. На весь проект нужно около двух с половиной часов, и его можно делать с перерывами: платформа проекта сохраняется в браузере.',
      'The project runs on a fresh platform of its own with three nodes, where sign-in through Keycloak is on. The platform team has already set up the tenant `logistics` under `vellum` with a quota of 60 CPUs and turned on the system bucket `cozy-backups` for backups, and the department has moved its database `ledger` and its machine `scanner`, which runs on the node `srv2`, into its tenant. Keycloak already has the accounts of four people of the department, but without groups. You work as a platform operator with cluster administrator permissions.\n\nThe task has seven parts. First you build the department’s tree of two child tenants with quotas, then you give four people their access and check it, turn on the image collection with one image and order a disk from it, put the database on nightly backups, order the department’s cluster and upgrade it, free a node for the platform administrator, and at the end write the note for the next shift. The goals check only the result on the platform, and the hints name the module where the subject was covered but give no commands. The whole project takes about two and a half hours, and you can do it with breaks: the project’s platform is saved in the browser.',
    ),
    lab('c2.capstone'),
    ...after(
      text(
        'saw',
        'Части проекта зависели друг от друга. Квоты дочерних тенантов поместились в пул `logistics` только потому, что кластер и машина подразделения оставили в нём место, а Кемаль не увидел склада, потому что получил группу самого `routing`, а не всего подразделения. Расписание копий вы записали в UTC, поэтому копия пойдёт в 02:00 по времени подразделения. Кластер обновился без перерыва, потому что сначала обновился control plane, а потом группа узлов заменила машины с запасом. Машина `scanner` переехала с `srv2` живой миграцией, потому что в квоте тенанта нашлось место под второй под virt-launcher.',
        'The parts of the project depended on each other. The child tenants’ quotas fit into the pool of `logistics` only because the department’s cluster and machine left room in it, and Kemal did not see the warehouse because he got a group of `routing` itself rather than of the whole department. You wrote the backup schedule in UTC, so the backup runs at 02:00 the department’s local time. The cluster upgraded without a break because the control plane went first and then the node group replaced its machines with a surge. The machine `scanner` moved off `srv2` by live migration because the tenant quota had room for a second virt-launcher pod.',
        'review',
      ),
      text(
        'saw-note',
        'Запись для следующей смены проверялась по ключевым пунктам, а не по словам: коллега, который не видел вашей работы, должен узнать из неё, какие тенанты появились и с какими квотами, кто какой доступ получил, когда и куда копируется база, на какой версии кластер и что стало с узлом. Тот же набор пунктов нужен в любой записи после смены, о которой говорил модуль 11.',
        'The note for the next shift was checked by key points rather than by wording: a colleague who did not see your work should learn from it which tenants appeared and with which quotas, who got which access, when and where the database is backed up, which version the cluster runs and what happened to the node. The same set of points belongs in any record after a shift, as module 11 discussed.',
        'review',
      ),
    ),
  ],
};

// ── the closing lesson: a self-check before the exam ──

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-final-match',
    kind: 'match',
    prompt: bi('Сопоставьте то, что увидел оператор платформы, с тем, что он делает дальше.', 'Match what the platform operator saw with the next step.'),
    pairs: [
      { id: 'wait', left: bi('HelmRelease ждёт другой HelmRelease', 'a HelmRelease waits for another HelmRelease'), right: bi('идёт по названной зависимости к корню цепочки', 'follows the named dependency to the root of the chain') },
      { id: 'keep', left: bi('выключенный пакет остался в каталоге', 'a disabled package stayed in the catalog'), right: bi('удаляет объект Package, на котором стоит `keep`', 'deletes the Package object that carries `keep`') },
      { id: 'quota', left: bi('миграция машины ждёт квоту тенанта', 'a machine’s migration waits on the tenant quota'), right: bi('даёт тенанту место под второй под virt-launcher', 'gives the tenant room for a second virt-launcher pod') },
      { id: 'node', left: bi('у узла пропала сеть', 'a node lost its network'), right: bi('передаёт обращение администратору платформы', 'hands the ticket to the platform administrator') },
    ],
    explain: bi('Пакеты, каталог и квоты оператор платформы чинит сам, а всё, что лежит ниже, в узлах, хранилище и сети, передаёт администратору платформы.', 'The platform operator fixes packages, the catalog and quotas himself, and hands everything below the platform to the platform administrator.'),
    concepts: ['cozy.dependencies-not-ready', 'cozy.escalation'],
  },
  mcq(
    'cozy.q.c2-final-remainder',
    bi(`Платформа отказала в создании дочернего тенанта. Сколько процессоров ещё можно отдать дочерним тенантам этого родителя?\n\n\`\`\`wrap\n${TOOBIG}\n\`\`\``, `The platform refused to create a child tenant. How many CPUs can still go to this parent’s child tenants?\n\n\`\`\`wrap\n${TOOBIG}\n\`\`\``),
    options(
      [bi('5: из квоты в 8 отдано 2 другим дочерним тенантам и 1 занят пулом', '5: of the 8 in the quota, 2 went to other child tenants and 1 to the pool'), bi('Отказ сам называет остаток и три слагаемых, из которых он сложился.', 'The refusal itself names the remainder and the three terms it is made of.')],
      [bi('8, потому что такова вся квота родительского тенанта', '8, because that is the whole quota of the parent tenant'), bi('Часть квоты уже отдана другим дочерним тенантам и занята пулом самого родителя.', 'Part of the quota already went to other child tenants and is used by the parent’s own pool.')],
      [bi('20, раз заказ на 20 дошёл до проверки квоты', '20, since the order for 20 CPUs got as far as the quota check'), bi('Двадцать процессоров просил сам заказ, и проверка его отклонила.', 'The order itself asked for twenty CPUs, and the check refused it.')],
      [bi('Ни одного, пока платформа не пересчитает квоты всего дерева', 'None until the platform recalculates the quotas of the whole tree'), bi('Остаток уже посчитан и назван в самом отказе.', 'The remainder is already counted and named in the refusal itself.')],
    ),
    ['cozy.quota-pool'],
  ),
  mcq(
    'cozy.q.c2-final-contractor',
    bi('Подрядчик должен администрировать только дочерний тенант `routing` подразделения `logistics`. В какую группу его добавить?', 'A contractor must administer only the child tenant `routing` of the department `logistics`. Which group do you put him into?'),
    options(
      [bi('`tenant-vellum-logistics-routing-admin`', '`tenant-vellum-logistics-routing-admin`'), bi('Группа самого `routing` действует в нём и в его потомках, но не в подразделении.', 'The group of `routing` itself applies in `routing` and its descendants, but not in the department.')],
      [bi('`tenant-vellum-logistics-admin`', '`tenant-vellum-logistics-admin`'), bi('Эта группа действует во всём подразделении.', 'This group applies in the whole department.')],
      [bi('`tenant-vellum-logistics-view`', '`tenant-vellum-logistics-view`'), bi('Уровень `view` не администрирует, а тенант тот же — всё подразделение.', 'The `view` level does not administer, and the tenant is again the whole department.')],
      [bi('`tenant-vellum-admin`', '`tenant-vellum-admin`'), bi('Это доступ ко всему «Веллуму».', 'This is access to the whole of Vellum.')],
    ),
    ['cozy.access-inheritance'],
  ),
  {
    id: 'cozy.q.c2-final-cron',
    kind: 'fill-command',
    prompt: bi('Клиент из часового пояса UTC+3 просит копию базы каждую ночь в 02:00 по своему времени. Допишите расписание плана копирования.', 'A customer in the UTC+3 zone asks for a database backup every night at 02:00 its local time. Complete the backup plan’s schedule.'),
    template: 'cron: "0 ___ * * *"',
    answers: ['23'],
    misconceptions: [
      { match: '^\\s*2\\s*$', why: bi('Расписание плана читается в UTC, и `0 2` запустит копию в 05:00 по времени клиента.', 'A plan’s schedule is read in UTC, and `0 2` runs the backup at 05:00 the customer’s local time.') },
      { match: '^\\s*5\\s*$', why: bi('Ко времени клиента три часа не прибавляют, а вычитают: UTC отстаёт от UTC+3.', 'Three hours are not added to the customer’s time but taken away: UTC is behind UTC+3.') },
    ],
    explain: bi('Контроллер планов разбирает cron в UTC, поэтому 02:00 по UTC+3 записывают как 23:00 предыдущего дня по UTC.', 'The plan controller parses the cron in UTC, so 02:00 at UTC+3 is written as 23:00 UTC of the day before.'),
    concepts: ['cozy.backup-strategy'],
  },
  {
    id: 'cozy.q.c2-final-upgrade-order',
    kind: 'order',
    prompt: bi('Расставьте шаги обновления кластера клиента с `v1.34` до `v1.35` в правильном порядке.', 'Put the steps of upgrading a customer’s cluster from `v1.34` to `v1.35` in the right order.'),
    steps: [
      { id: 'cp', text: bi('записать `v1.35` в `spec.version` приложения Kubernetes', 'write `v1.35` into `spec.version` of the Kubernetes application') },
      { id: 'cp-ready', text: bi('дождаться, пока control plane заработает на новой версии', 'wait until the control plane runs the new version') },
      { id: 'pool', text: bi('записать `v1.35` в `spec.version` группы узлов', 'write `v1.35` into `spec.version` of the node group') },
      { id: 'nodes', text: bi('убедиться, что все узлы кластера на новой версии', 'make sure every node of the cluster runs the new version') },
    ],
    explain: bi('Чарт группы узлов не даёт ей обогнать control plane и отказывает с сообщением «is ahead of parent cluster», поэтому сначала обновляют кластер.', 'The node group’s chart does not let it run ahead of the control plane and refuses with “is ahead of parent cluster”, so the cluster goes first.'),
    concepts: ['cozy.pool-version-check'],
  },
  mcq(
    'cozy.q.c2-final-drain-wait',
    bi('При освобождении узла миграция машины клиента не начинается и стоит с условием `migrationRejectedByResourceQuota`. Что делать?', 'While a node is being freed, the migration of a customer’s machine does not start and has the condition `migrationRejectedByResourceQuota`. What do you do?'),
    options(
      [bi('Дать тенанту место под второй под virt-launcher', 'Give the tenant room for a second virt-launcher pod'), bi('Во время миграции работают два пода, и второму нужна квота тенанта.', 'During a migration two pods run, and the second needs the tenant’s quota.')],
      [bi('Удалить под virt-launcher, чтобы машина переехала', 'Delete the virt-launcher pod so that the machine moves'), bi('Так машина остановится и запустится заново.', 'This stops the machine and starts it anew.')],
      [bi('Освободить узел с `--disable-eviction`', 'Free the node with `--disable-eviction`'), bi('Это обходит вытеснение, и машина перезапустится.', 'This bypasses eviction, and the machine restarts.')],
      [bi('Ждать, пока миграция пройдёт сама', 'Wait for the migration to go through by itself'), bi('Без места в квоте она будет ждать бесконечно.', 'Without room in the quota it waits forever.')],
    ),
    ['cozy.migration-headroom'],
  ),
];

export const courseFinal: Lesson = {
  id: `${BLOCK}.course-final`,
  block: BLOCK,
  title: bi('Курс в одной картине и экзамен', 'The course in one picture and the exam'),
  summary: bi(
    'Итоговый урок собирает курс в одну картину, называет, что вы теперь умеете, ведёт к следующему курсу линейки и к экзамену, а короткая проверка перед экзаменом показывает, что стоит повторить.',
    'The closing lesson puts the course together in one picture, names what you can now do, leads to the next course in the series and to the exam, and a short self-check before the exam shows what to review.',
  ),
  introduces: [],
  uses: ['cozy.platform-package', 'cozy.dependencies-not-ready', 'cozy.quota-pool', 'cozy.tenant-groups', 'cozy.bundles', 'cozy.backup-strategy', 'cozy.root-alert', 'cozy.node-allocation', 'cozy.pool-version-check', 'cozy.live-migration', 'cozy.ticket-triage'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.platformValues, S.quotaCheck]),
  sections: [
    text(
      'picture',
      'Курс начался с того, как собрана платформа: пакеты, которые оператор Cozystack превращает в HelmRelease, и цепочки ожидания между ними. Дальше вы построили для «Веллума» дерево тенантов, раздали квоты из пулов родителей, подключали и отключали клиентов, давали людям доступ через группы Keycloak и проверяли его вопросом к API-серверу. Потом вы вели каталог платформы, ставили клиентов на копирование и возвращали им удалённые данные, следили за здоровьем и ёмкостью платформы, обновляли кластеры клиентов и обслуживали узлы, не останавливая машин. В конце вы разбирали обращения клиентов так, как это делает дежурный платформенной команды.',
      'The course began with how the platform is built: packages that the Cozystack operator turns into HelmReleases, and the waiting chains between them. Then you built a tenant tree for Vellum, handed out quotas from the parents’ pools, onboarded and offboarded customers, gave people access through Keycloak groups and checked it by asking the API server. After that you ran the platform’s catalog, put customers on backups and brought deleted data back to them, watched the platform’s health and capacity, upgraded customers’ clusters and serviced nodes without stopping machines. At the end you worked customer tickets the way the platform team’s on-call engineer does.',
      'review',
    ),
    text(
      'can-do',
      'Теперь вы можете обслуживать готовую установку Cozystack для многих команд или внешних клиентов. Вы находите, какой пакет задерживает остальные, и устраняете причину в корне цепочки, а не снимаете ожидание. Вы строите дерево тенантов так, чтобы квоты дочерних тенантов не превышали то, что родитель получил сам, и даёте каждому человеку тот уровень доступа, который ему нужен, в самом нижнем тенанте. Вы меняете каталог так, чтобы платформа не вернула выключенное при следующей сверке, отличаете корень шторма оповещений от его следствий и знаете, когда обращение нужно передать администратору платформы. Вы отключаете клиента так, что нужные по договору копии остаются, а ненужные не тянутся годами, и передаёте смену записью, по которой коллега продолжит работу, не переспрашивая.',
      'You can now look after a working Cozystack installation for many teams or external customers. You find which package holds up the others and remove the cause at the root of the chain instead of lifting the wait. You build a tenant tree so that the child tenants’ quotas do not exceed what the parent got itself, and you give every person exactly the access level they need in the lowest tenant. You change the catalog so that the platform does not bring back what was switched off at its next reconciliation, you tell the root of an alert storm from its consequences, and you know when a ticket has to go to the platform administrator. You offboard a customer so that the backups the contract requires stay and the others do not linger for years, and you hand over a shift with a note from which a colleague carries on without asking again.',
      'review',
    ),
    // p34 Горан (31.12.2026): the closing lesson had no map of the platform operator's duties to show a team; the table
    // gathers what the modules taught: what the operator does and what goes to the platform administrator.
    text(
      'duties',
      `Карта обязанностей ниже собирает курс в одну таблицу, которую можно показать своей группе: что оператор платформы делает сам, что он передаёт администратору платформы и в каком модуле это разбиралось.

<!-- table: cards -->
| Область | Что оператор платформы делает сам | Что передаёт администратору платформы | Модуль |
| --- | --- | --- | --- |
| Пакеты платформы | находит пакет, который задерживает цепочку HelmRelease, и устраняет причину в её корне | установку платформы и переход на новую версию | 1 |
| Дерево и квоты | строит дерево тенантов, раздаёт квоты из пулов родителей и разбирает отказы квот | — | 2, 3 |
| Подключение и отключение клиентов | заводит тенант с доступом; перед удалением тенанта делает последние копии, записывает префикс архива базы и выгружает машины, которые нужно сохранить | — | 2 |
| Доступ | добавляет людей в группы Keycloak, проверяет доступ вопросом к API-серверу и закрывает его ушедшим | — | 4 |
| Каталог | включает и выключает пакеты, типы экземпляров и образы так, чтобы релиз платформы их не вернул | — | 5 |
| Резервные копии | ставит приложения клиентов на копирование и восстанавливает удалённое | внешнее хранилище копий, значение \`backupStorage\` | 6 |
| Здоровье и ёмкость | разбирает шторм оповещений и считает запас на освобождение узла | неисправные и новые узлы | 7, 8 |
| Кластеры клиентов | обновляет control plane и группы узлов по очереди | — | 9 |
| Машины клиентов | освобождает узел, не останавливая машин, и договаривается о квоте на перенос | сами работы на узле | 10 |
| Обращения и смена | разбирает обращения, пишет запись для следующей смены и ответ клиенту | неисправности серверов, сети и хранилища | 11 |`,
      `The map of duties below gathers the course into one table you can show your team: what the platform operator does, what goes to the platform administrator, and which module covered it.

<!-- table: cards -->
| Area | What the platform operator does | What goes to the platform administrator | Module |
| --- | --- | --- | --- |
| Platform packages | finds the package that holds up a chain of HelmReleases and removes the cause at its root | installing the platform and moving to a new version | 1 |
| Tree and quotas | builds the tenant tree, hands out quotas from the parents’ pools and works out quota refusals | — | 2, 3 |
| Onboarding and offboarding | sets up a tenant with access; before deleting a tenant, takes the last backups, records the prefix of the database archive and exports the machines that must be kept | — | 2 |
| Access | puts people into Keycloak groups, checks access by asking the API server and closes it for leavers | — | 4 |
| Catalog | turns packages, instance types and images on and off so that the platform release does not bring them back | — | 5 |
| Backups | puts customers’ applications on backups and restores what was deleted | the external backup storage, the \`backupStorage\` value | 6 |
| Health and capacity | works an alert storm and counts the headroom for freeing a node | failed and new nodes | 7, 8 |
| Customers’ clusters | upgrades the control plane and the node groups in turn | — | 9 |
| Customers’ machines | frees a node without stopping machines and agrees on quota for the move | the work on the node itself | 10 |
| Tickets and shifts | works tickets, writes the note for the next shift and the reply to the customer | failures of servers, network and storage | 11 |`,
      'review',
    ),
    // The first item of the self-check between the summary of the course and the way on, so four prose sections do not
    // run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
    quiz('self-check-first', FINAL_QUIZ[0].id),
    text(
      'next',
      'Следующий курс линейки, «Администратор платформы», готовится для того, кто ставит и обновляет саму платформу: серверы и их операционную систему, сеть и хранилище узлов, установку Cozystack и переход между её версиями. В этом курсе вы передавали такие вопросы администратору платформы: когда модель ёмкости говорит «добавить узлы», новые узлы ставит и вводит в кластер он, и внешнее хранилище копий значением `backupStorage` пакета платформы тоже задаёт он. В следующем курсе вы будете решать эти вопросы сами.',
      'The next course in the series, “Platform Administrator”, is being prepared for whoever installs and upgrades the platform itself: the servers and their operating system, the nodes’ network and storage, installing Cozystack and moving between its versions. In this course you handed such questions to the platform administrator: when the capacity model says “add nodes”, the platform administrator installs the new nodes and joins them to the cluster, and also sets the external backup storage with the `backupStorage` value of the platform package. In the next course you will solve these questions yourself.',
      'review',
    ),
    text(
      'transfer',
      'Перед экзаменом перенесите курс на свою работу. Нарисуйте дерево тенантов, которое вы построили бы для своей компании или своих клиентов, и запишите, какую квоту получит каждый родитель и сколько из неё он раздаст дочерним тенантам. Решите, кто в каждой команде получит уровень `admin`, а кому хватит `use` или `view`, когда пойдут ночные копии каждой базы в UTC и какой запас квоты нужен клиентам с машинами, чтобы узлы можно было обслуживать без остановки.',
      'Before the exam, apply the course to your own work. Draw the tenant tree you would build for your company or your customers, and write down which quota each parent gets and how much of it goes to its child tenants. Decide who in each team gets the `admin` level and who needs only `use` or `view`, when the nightly backups of each database run in UTC, and how much quota headroom customers with machines need so that the nodes can be serviced without stopping them.',
      'exit',
    ),
    quiz('self-check', ...FINAL_QUIZ.slice(1).map((q) => q.id)),
    withAction(callout(
      'exam',
      'note',
      ['Экзамен курса', 'The course exam'],
      `На [экзамене курса](${EXAM_HREF}) вы работаете в роли администратора кластера на свежей платформе в этой вкладке, как в итоговом проекте, только без подсказок к целям. Задачи экзамена покрывают весь курс: пакеты платформы, подключение клиента с деревом и доступом, восстановление удалённой базы, каталог, кластеры и узлы клиентов и два обращения. Засчитывается состояние платформы вместе с тем, что показывают набранные вами команды. Экзамен сдан при 70 баллах из 100 и трёх выполненных критических задачах, а пересдать его можно через сутки, и тогда в задачах будут другие имена.`,
      `In [the course exam](${EXAM_HREF}) you work in the cluster administrator role on a fresh platform in this tab, as in the capstone, but without hints for the goals. The exam tasks cover the whole course: the platform packages, onboarding a customer with its tree and access, restoring a deleted database, the catalog, customers’ clusters and nodes, and two tickets. What counts is the state of the platform together with what the commands you typed show. You pass with 70 points of 100 and the three critical tasks done, and you can retake the exam after a day, when the tasks will use other names.`,
    ), bi('Перейти к экзамену курса', 'Go to the course exam'), EXAM_HREF),
  ],
};

export const FINAL_LESSONS: Lesson[] = [capstoneLesson, courseFinal];
