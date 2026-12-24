// The capstone «Сервис заказов целиком» and the closing lesson with the exam
// of the course «Cozystack для команд приложений» (design C1-DESIGN.ru.md,
// «Итоговый проект и экзамен»). The capstone is the lab c1.capstone
// (labs/capstone.ts) on a clean platform of its own; the closing lesson puts
// the course together, names the next courses of the line (cozystack/
// PLAN.ru.md: C2 platform operator, C3 platform administrator, C4 a public
// cloud of one's own) and leads to the exam (exam.ts). Its self-check before
// the exam rests on golden 11-backup.txt (the BackupJob condition without the
// system bucket), golden 09-access-levels.txt (secrets refused, tenantsecrets
// allowed), golden 04 (Credentials) and the backups.cozystack.io objects of
// Cozystack 1.8.0.

import { bi, type Bi } from '../../../../core/i18n';
import type { CalloutSection, Lesson, QuizItem, Section } from '../../../../core/types';
import { FRONT_HOST } from '../labs/capstone';
import { S as S10, after, callout, lab, lesson, mcq, options, quiz, src, text } from '../m10/shared';

const S = {
  ...S10,
  backups: { title: 'Backup and recovery — Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/applications/backup-and-recovery/' },
  backupController: { title: 'The backupstrategy-controller chart: the system bucket and the default strategies — Cozystack v1.8.0 source', url: 'https://github.com/cozystack/cozystack/tree/v1.8.0/packages/system/backupstrategy-controller' },
  guides: { title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' },
};

export const capstoneLesson = lesson({
  slug: 'capstone',
  title: bi('Итоговый проект «Сервис заказов целиком»', 'Capstone: the whole Orders service'),
  summary: bi(
    'Вы собираете сервис команды «Заказы» на чистой платформе по заданию без пошаговых команд: база с пользователями и резервными копиями, кэш, очередь событий, свой кластер с фронтендом из Git, публикация по HTTPS, нагрузка, отказ узла и восстановление после ошибки.',
    'You build the Orders team’s service on a clean platform from a task without step-by-step commands: a database with users and backups, a cache, an event queue, a cluster of your own with the frontend from Git, HTTPS publishing, load, a node failure and recovery after a mistake.',
  ),
  introduces: [],
  uses: ['cozy.pg-users', 'cozy.credential', 'cozy.backup-class', 'cozy.backup-job', 'cozy.restore-job', 'cozy.redis-sentinel', 'cozy.kafka', 'cozy.kubernetes-nodes', 'cozy.cluster-addons', 'cozy.tenant-kubeconfig', 'cozy.gitops', 'cozy.flux-kustomization', 'cozy.ingress-proxied', 'cozy.alert-rule', 'cozy.failover', 'cozy.cnpg-services'],
  // Six parts on a fresh platform with their own time windows in labs/capstone.ts (0–25, 25–45, 45–55,
  // 55–90, 90–105, 105–120 minutes), each one a module lab without step-by-step commands; most of the time
  // goes to waiting for the platform (a database, a tenant cluster with its machines, a restore). This is
  // why the capstone is not held to the 15 minutes of an ordinary lesson (МЕТ-7/1).
  minutes: 120,
  sources: src([S.postgresApp, S.credentials, S.backups, S.backupController, S.kubernetesApp, S.kubernetesChart, S.nodesValues, S.gitRepository, S.kustomization, S.ingressNginx, S.monitoring]),
  sections: [
    text(
      'why',
      'Каждая лабораторная курса двигала сервис заказов на один шаг и начиналась с готовой заготовки. В настоящей работе такого не бывает: команде приходит задача «запустить сервис к понедельнику», и порядок шагов, имена полей и команды она выбирает сама. Итоговый проект проверяет это умение. Вы соберёте весь сервис «Заказов» с нуля и проведёте его через первые неприятности, которые обычно случаются в первую неделю работы.',
      'Every lab of the course moved the Orders service one step forward and started from a prepared draft. Real work does not look like that: the team gets a task such as “launch the service by Monday” and chooses the order of the steps, the field names and the commands itself. The capstone checks exactly this skill. You will build the whole Orders service from scratch and take it through the first troubles that usually come in its first week.',
      'hook',
    ),
    text(
      'what',
      `Проект идёт на своей, чистой платформе. На ней платформенная команда уже завела тенант academy и выделила на весь сервис квоту в 128 процессоров и включила системный бакет \`cozy-backups\`, куда класс \`cozy-default\` сохраняет резервные копии баз, а всё остальное делаете вы от имени администратора тенанта. Тенант, который вы собирали в лабораторных курса, при этом сохраняется отдельно: проект его не трогает, а если открыть после проекта любую лабораторную, страница перезагрузится и вернёт вашу прежнюю платформу.\n\nЗадание состоит из шести частей. Сначала вы заказываете базу \`orders\` с пользователями \`web\` и \`report\` и копиями в системный бакет, получаете пароль через Credentials API и записываете первые заказы. Потом добавляете кэш \`cache\` и очередь событий \`events\`, делаете копию базы и заказываете кластер \`front\`, куда фронтенд приходит из репозитория команды через Flux и откуда открывается по HTTPS по имени \`${FRONT_HOST}\`. В конце вы нагружаете базу, выключаете узел с её основным экземпляром и возвращаете заказы, которые удалила ошибка в новой версии сервиса.\n\nЗаказывать можно в консоли или манифестами, а цели проверяют только результат: состояние приложений, кластера, репозитория и данных. Подсказки к целям называют место, где искать, и модуль, где это разбиралось, но не дают готовых команд. На весь проект нужно около двух часов, и его можно делать с перерывами: платформа проекта сохраняется в браузере.`,
      `The project runs on a clean platform of its own. On it the platform team has already set up the academy tenant and granted the whole service a quota of 128 CPUs and turned on the system bucket \`cozy-backups\`, where the \`cozy-default\` class keeps database backups; you do everything else as the tenant administrator. The tenant you built in the labs of the course is saved separately: the project does not touch it, and if you open any lab after the project, the page reloads and brings your earlier platform back.\n\nThe task has six parts. First you order the \`orders\` database with the users \`web\` and \`report\` and backups to the system bucket, mint a password and write the first orders. Then you add the cache \`cache\` and the event queue \`events\`, take a backup of the database and bring up the \`front\` cluster, where the frontend arrives from the team’s repository through Flux and opens over HTTPS at the name \`${FRONT_HOST}\`. At the end you load the database, power off the node with its primary and bring back the orders that a bug in the new version of the service deleted.\n\nYou may order in the console or with manifests, and the goals check only the result: the state of the applications, the cluster, the repository and the data. The hints of the goals name the place to look and the module where it was covered, but give no commands. The whole project takes about two hours, and you can do it with breaks: the project’s platform is saved in the browser.`,
    ),
    lab('c1.capstone'),
    ...after(
      text(
        'saw',
        'Сервис собрался из тех же кирпичей, что и в лабораторных, но порядок шагов вы выбирали сами, и некоторые шаги зависели друг от друга. Резервная копия базы имела смысл только после того, как в ней появились заказы, кластер `front` уместился в квоту только потому, что вы сначала посмотрели, сколько её осталось, а фронтенд пришёл в кластер лишь после того, как Flux получил адрес репозитория. Когда вы выключили узел с основным экземпляром, оператор CloudNativePG сделал основным второй экземпляр, и Service `postgres-orders-rw` после короткого перерыва снова стал направлять запросы к работающему экземпляру, поэтому сервису не пришлось менять адрес.',
        'The service came together from the same bricks as in the labs, but you chose the order of the steps, and some steps depended on others. A backup of the database made sense only after orders appeared in it, the `front` cluster fitted into the quota only because you first checked how much was left, and the frontend reached the cluster only after Flux got the address of the repository. When you powered off the node with the primary, the CloudNativePG operator made the second instance the primary, and after a short pause the `postgres-orders-rw` Service again routed requests to a running instance, so the service did not have to change its address.',
        'review',
      ),
      text(
        'saw-restore',
        'Восстановление показало, зачем резервные копии нужны и при двух экземплярах базы. Реплика повторила удаление заказов вслед за основным экземпляром, поэтому спасла только копия, которую вы сделали заранее, вместе с архивом журнала. Время восстановления понадобилось потому, что без него CloudNativePG доигрывает архив до конца и повторяет в новой базе то же удаление. Восстановление шло в новую базу, а не поверх рабочей: так команда сначала убеждается, что в копии есть нужные строки, и только потом решает, как вернуть их сервису, например перенести недостающие заказы в рабочую базу или переключить сервис на восстановленную.',
        'The restore showed why backups are needed even with two database instances. The replica repeated the deletion of the orders after the primary, so only the backup you had taken in advance, together with the WAL archive, saved them. The recovery target time was needed because without it CloudNativePG replays the archive to its end and repeats the same deletion in the new database. The restore went into a new database rather than over the original one: this way the team first makes sure the backup has the rows it needs, and only then decides how to give them back to the service, for example by moving the missing orders into the working database or by switching the service to the restored one.',
        'review',
      ),
    ),
  ],
});

// ── the closing lesson: a self-check before the exam ──

const BACKUP_OUT = `$ kubectl describe backupjobs.backups.cozystack.io -n tenant-academy orders-adhoc
...
Status:
  Conditions:
    Message:               source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found
    Reason:                CredentialsProjectionPending
    Status:                False
    Type:                  Ready`;

export const FINAL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-final-backup-pending',
    bi(
      `Команда заказала резервную копию базы \`orders\` по классу \`cozy-default\`, и через десять минут у задания нет фазы. В описании задания команда нашла условие, которое приведено ниже.\n\n\`\`\`\n${BACKUP_OUT}\n\`\`\`\n\nЧто команде делать дальше?`,
      `The team ordered a backup of the \`orders\` database with the \`cozy-default\` class, and ten minutes later the job has no phase. The team found the condition below in the job’s description.\n\n\`\`\`\n${BACKUP_OUT}\n\`\`\`\n\nWhat should the team do next?`,
    ),
    options(
      [bi('Сообщить платформенной команде, что системный бакет `cozy-backups` в корневом тенанте не получил хранилища', 'Tell the platform team that the system bucket `cozy-backups` in the root tenant got no storage'), bi('Секрет с ключами системного бакета создаётся в `tenant-root`, куда у тенанта academy нет доступа, поэтому команда может только сообщить о проблеме.', 'The Secret with the keys of the system bucket is created in `tenant-root`, which the academy tenant cannot reach, so the team can only report the problem.')],
      [bi('Удалить задание и заказать его заново, потому что контроллер пропустил первую попытку', 'Delete the job and order it again, because the controller missed the first attempt'), bi('Новое задание остановится на том же условии: ключей бакета от повторного заказа не появится.', 'A new job stops at the same condition: a repeated order does not make the bucket’s keys appear.')],
      [bi('Создать в своём тенанте Secret `bucket-cozy-backups-system-credentials` с ключами своего бакета', 'Create the `bucket-cozy-backups-system-credentials` Secret with the keys of the team’s own bucket in its tenant'), bi('Контроллер ищет этот Secret в `tenant-root`, а не в пространстве имён тенанта, и роли тенанта не дают создавать Secret.', 'The controller looks for this Secret in `tenant-root`, not in the tenant’s namespace, and the tenant roles do not allow creating Secrets.')],
      [bi('Включить у Postgres `orders` поле `backup.enabled`, потому что без него задание не начинается', 'Turn on `backup.enabled` of Postgres `orders`, because the job does not start without it'), bi('Условие говорит не о значениях базы, а о ключах системного бакета, которых нет.', 'The condition is about the system bucket’s missing keys, not the database’s values.')],
    ),
    ['cozy.backup-job', 'cozy.backup-class'],
  ),
  {
    id: 'cozy.q.c1-final-kubeconfig',
    kind: 'fill-command',
    prompt: bi(
      'Администратор тенанта academy сохраняет kubeconfig своего кластера `front` в файл. Допишите вид ресурса, через который тенант читает секреты своих приложений.',
      'The administrator of the academy tenant saves the kubeconfig of the `front` cluster to a file. Fill in the kind of resource through which a tenant reads the secrets of its applications.',
    ),
    template: "kubectl get ___ -n tenant-academy kubernetes-front-admin-kubeconfig -o jsonpath='{.data.super-admin\\.conf}' | base64 -d > front.kubeconfig",
    answers: ['tenantsecret', 'tenantsecrets', 'tenantsecrets.core.cozystack.io'],
    misconceptions: [
      { match: '^secrets?$', why: bi('Читать объекты Secret не может ни один уровень доступа тенанта: на эталонной платформе такой запрос получил отказ Forbidden. Секреты своих приложений тенант видит через `tenantsecrets`.', 'No tenant access level may read Secret objects: on the reference platform such a request was rejected with Forbidden. A tenant sees the secrets of its applications through `tenantsecrets`.') },
      { match: '^kubernetes$', why: bi('Приложение Kubernetes описывает кластер, но kubeconfig в его статусе не лежит, а хранится в секрете с именем релиза.', 'The Kubernetes application describes the cluster, but the kubeconfig is not in its status: it is kept in a secret named after the release.') },
    ],
    concepts: ['cozy.tenantsecrets', 'cozy.cluster-kubeconfig'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-final-restore-order',
    kind: 'order',
    prompt: bi(
      'Новая версия сервиса удалила заказы из базы `orders`. Расставьте по порядку, как команда возвращает их, не рискуя рабочей базой.',
      'A new version of the service deleted orders from the `orders` database. Arrange in order how the team brings them back without risking the production database.',
    ),
    steps: [
      { id: 'backup', text: bi('найти готовую резервную копию (Backup в состоянии Ready), сделанную до ошибки', 'find a ready backup (Backup in the state Ready) taken before the mistake') },
      { id: 'restore', text: bi('создать RestoreJob из этой резервной копии в новое приложение Postgres', 'create a RestoreJob from this backup into a new Postgres application') },
      { id: 'wait', text: bi('дождаться фазы `Succeeded` у RestoreJob', 'wait for the `Succeeded` phase of the RestoreJob') },
      { id: 'check', text: bi('прочитать в новой базе строки, которых нет в рабочей', 'read the rows in the new database that are missing from the original one') },
      { id: 'return', text: bi('перенести недостающие заказы в рабочую базу или переключить сервис', 'move the missing orders into the working database or switch the service') },
    ],
    explain: bi(
      'Сначала нужна резервная копия, сделанная до ошибки, затем восстановление в отдельную базу, чтобы не перезаписать то, что сервис успел записать после ошибки. Возвращать данные сервису стоит только после того, как вы увидели нужные строки в восстановленной базе.',
      'First you need a backup taken before the mistake, then a restore into a separate database, so as not to overwrite what the service wrote after the mistake. The data should go back to the service only after you have seen the rows you need in the restored database.',
    ),
    concepts: ['cozy.restore-job', 'cozy.restore-drill'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-final-symptoms',
    kind: 'match',
    prompt: bi('Сопоставьте то, что увидела команда, с причиной.', 'Match what the team saw with the cause.'),
    pairs: [
      { id: '503', left: bi('`curl` по имени фронтенда получил ответ 503 от ingress-nginx кластера front', '`curl` at the frontend’s name got 503 from the ingress-nginx of the front cluster'), right: bi('у Service `web` нет готовых подов', 'The `web` Service has no ready pods') },
      { id: 'auth', left: bi('сервис пишет в журнал `password authentication failed for user "web"`', 'the service logs `password authentication failed for user "web"`'), right: bi('пароль `web` отозван или выдан заново', 'the password of `web` was revoked or minted again') },
      { id: 'quota', left: bi('событие `exceeded quota: tenant-quota` у подов нового приложения', 'the `exceeded quota: tenant-quota` event for the pods of a new application'), right: bi('квоте тенанта не хватает места для заказа', 'the tenant’s quota has no room for the order') },
      { id: 'flux', left: bi('правка числа подов в кластере front через минуту пропала', 'a change of the pod count in the front cluster was gone a minute later'), right: bi('Flux вернул состояние из Git', 'Flux restored the state from Git') },
    ],
    explain: bi(
      'Каждый признак ведёт к своему месту: ответ 503 даёт ingress, когда за Service нет подов; отказ в пароле идёт от базы, когда Credential сменил состояние; квота отказывает подам в событиях; а Flux возвращает всё, что поменяли в обход репозитория.',
      'Each sign leads to its own place: ingress returns 503 when a Service has no pods behind it; the database rejects a password when the Credential changed state; the quota rejects pods in the events; and Flux brings back whatever was changed outside the repository.',
    ),
    concepts: ['cozy.app-diagnosis', 'cozy.not-ready-causes', 'cozy.gitops'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-final-rights',
    kind: 'multi',
    prompt: bi(
      'Что администратор тенанта academy (уровень `admin`) может сделать сам, не обращаясь к платформенной команде?',
      'What can the administrator of the academy tenant (the `admin` level) do without asking the platform team?',
    ),
    options: [
      { id: 'mint', text: bi('выдать и отозвать пароль пользователя Postgres', 'mint and revoke the password of a Postgres user'), correct: true, why: bi('Выдать и отозвать пароль — действия над Credential, которые роли тенанта разрешают.', 'Minting and revoking are actions on a Credential that the tenant roles allow.') },
      { id: 'cluster', text: bi('заказать приложение Kubernetes, то есть control plane своего кластера, в пределах квоты', 'order a Kubernetes application, the control plane of the tenant cluster, within the quota'), correct: true, why: bi('Kubernetes — приложение каталога, и уровень `admin` заказывает его так же, как базу. Группу узлов к нему заказывает уже `super-admin`.', 'Kubernetes is a catalog application, and the `admin` level orders it just like a database. The node group for it is ordered by `super-admin`.') },
      { id: 'restore', text: bi('восстановить резервную копию базы в новое приложение', 'restore a database backup into a new application'), correct: true, why: bi('RestoreJob создаётся в пространстве имён тенанта, и уровень `admin` может его создать.', 'A RestoreJob is created in the tenant’s namespace, and the `admin` level may create it.') },
      { id: 'quota', text: bi('увеличить квоту своего тенанта', 'raise the quota of the team’s tenant'), why: bi('Объекты Tenant меняет только уровень `super-admin`, поэтому квоту увеличивает платформенная команда.', 'Only the `super-admin` access level changes Tenant objects, so the platform team raises the quota.') },
      { id: 'logs', text: bi('прочитать журнал пода базы командой `kubectl logs`', 'read the log of a database pod with `kubectl logs`'), why: bi('Журналы подов платформы тенанту открыты только в консоли; через API запрос получает отказ, как на эталонной платформе.', 'Pod logs of the platform are open to a tenant only in the console; through the API the request is rejected, as on the reference platform.') },
    ],
    concepts: ['cozy.access-level'],
  } as QuizItem,
  mcq(
    'cozy.q.c1-final-partial-apply',
    bi(
      'Команда заказала Postgres `orders` с пользователями и базами, применив полный манифест командой `kubectl apply`. Коллега написал короткий манифест, где в `spec` есть только `replicas: 3`, и тоже отправил его командой `kubectl apply`. Что случится с базой?',
      'The team ordered Postgres `orders` with users and databases by applying the full manifest with `kubectl apply`. A colleague wrote a short manifest whose `spec` has only `replicas: 3` and sent it with `kubectl apply` too. What happens to the database?',
    ),
    options(
      [bi('Пользователи и базы, которых нет в коротком манифесте, пропадут из заказа и из Postgres', 'The users and databases missing from the short manifest disappear from the order and from Postgres'), bi('kubectl apply запоминает прошлую версию в аннотации `kubectl.kubernetes.io/last-applied-configuration` и удаляет поля, которые были в ней и пропали из новой. Поэтому заказ, который ведут через `kubectl apply`, меняют только полным манифестом. Если бы прошлую версию применили в консоли или через Flux, такой аннотации не было бы, и изменилось бы только число экземпляров.', 'kubectl apply remembers the previous version in the `kubectl.kubernetes.io/last-applied-configuration` annotation and removes the fields that were in it and are missing from the new one. So an order managed with `kubectl apply` is changed only with the full manifest. Had the previous version been applied in the console or by Flux, there would be no such annotation, and only the number of instances would change.')],
      [bi('Изменится только число экземпляров, а остальные поля останутся прежними', 'Only the number of instances changes, and the other fields stay as they were'), bi('Так ведёт себя `kubectl patch`, а `apply` сравнивает манифест с прошлой применённой версией и убирает пропавшие поля.', 'That is how `kubectl patch` behaves, while `apply` compares the manifest with the last applied version and removes the missing fields.')],
      [bi('API откажет, потому что в манифесте нет обязательных полей', 'The API rejects, because the manifest lacks required fields'), bi('Пользователи и базы — необязательные поля схемы, и без них заказ проходит проверку.', 'Users and databases are optional fields of the schema, and an order without them passes validation.')],
      [bi('Чарт пересоздаст базу с тремя экземплярами, и данные пропадут', 'The chart recreates the database with three instances, and the data is lost'), bi('Число экземпляров меняется на месте: CloudNativePG добавляет реплику к работающему кластеру, а данные остаются.', 'The number of instances changes in place: CloudNativePG adds a replica to the running cluster, and the data stays.')],
    ),
    ['cozy.pg-users', 'cozy.three-doors'],
  ),
];

/** A callout with a button to the step it leads to. */
const withAction = (s: Section, label: Bi, href: string): Section => ({ ...(s as CalloutSection), action: { label, href } });

export const courseFinal = lesson({
  slug: 'course-final',
  title: bi('Курс в одной картине и экзамен', 'The course in one picture and the exam'),
  summary: bi(
    'Итоговый урок собирает курс в одну картину, называет, что вы теперь умеете, ведёт к следующим курсам линейки и к экзамену, а короткая проверка перед экзаменом показывает, что стоит повторить.',
    'The closing lesson puts the course together in one picture, names what you can now do, leads to the next courses of the line and to the exam, and a short self-check before the exam shows what to review.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.tenantsecrets', 'cozy.credential', 'cozy.backup-job', 'cozy.restore-job', 'cozy.tenant-kubernetes', 'cozy.gitops', 'cozy.ingress-proxied', 'cozy.app-diagnosis'],
  minutes: 15,
  sources: src([S.guides, S.changelog]),
  sections: [
    text(
      'picture',
      'Курс начался с того, что команда «Заказы» получила тенант academy и права его администратора, а закончился сервисом, который продолжил работать после отказа сервера и вернул данные после ошибки в собственной новой версии. Между этими точками вы прошли весь путь команды, которая работает на платформе для построения облаков, не трогая самой платформы. Вы заказывали базы, кэш, очереди и бакеты, передавали сервису пароли и отзывали их, делали резервные копии и восстанавливали из них данные, запускали машину для старой программы и свой кластер Kubernetes, публиковали сервис наружу, вели заказы через Git и по симптому находили причину сбоя.',
      'The course began with the Orders team getting the academy tenant and the permissions of its administrator, and it ended with a service that survived a server failure and a bug in its own new version. Between these points you walked the whole path of a team that works on a platform for building clouds without touching the platform itself. You ordered databases, a cache, queues and buckets, handed passwords to the service and revoked them, took backups and restored data from them, brought up a machine for an old program and a Kubernetes cluster of your own, published the service, ran the orders through Git and found the cause of a failure from its symptom.',
      'review',
    ),
    text(
      'can-do',
      'Теперь вы можете запустить рабочий сервис для настоящих пользователей на Cozystack, имея только права своего тенанта, и знаете, где кончаются эти права. Квоту тенанта увеличивает и системный бакет для резервных копий настраивает платформенная команда, журналы подов платформы читаются только в консоли, а секреты своих приложений тенант видит через `tenantsecrets`. Вы умеете читать состояние приложения по его условиям и событиям и отличать то, что команда чинит сама, от того, о чём нужно написать платформенной команде. Незнакомое поле заказа, которого курс не разбирал, вы найдёте сами в схеме приложения командой `kubectl explain`.',
      'You can now run a service in production on Cozystack with only the permissions of your tenant, and you know where those permissions end. The platform team raises the tenant’s quota and sets up the system bucket for backups, the logs of the platform’s pods are read only in the console, and a tenant sees the secrets of its applications through `tenantsecrets`. You can read an application’s state from its conditions and events and tell what the team fixes itself from what it has to report to the platform team. An order field the course did not cover you find yourself in the application schema with `kubectl explain`.',
      'review',
    ),
    // Data protection in one place, only from what the course teaches: rights matrix (golden 09-access-levels,
    // module 1), tenantsecrets (module 1), console logs through the observability proxy (module 12, lesson
    // console-logs), Credential events with the requester (module 3, lesson credentials), the system bucket
    // and its 30-day retention (module 7, backupstrategy-controller v1.8.0), TLS for `external: true` (module 10).
    callout(
      'data',
      'why',
      ['Как защищены данные команды', 'How the team’s data is protected'],
      'Руководителю, который отвечает за чувствительные данные, полезно знать, что из пройденного защищает данные команды без её участия. Права тенанта действуют в его пространстве имён и в дочерних тенантах, а в родительский тенант `tenant-root` ни один уровень доступа не заглядывает. Ни один уровень тенанта не читает объекты Secret, не выполняет `exec` в поды и не читает журналы подов через API. Секреты своих приложений команда получает через `tenantsecrets`, причём уровень `view` их не видит. Журналы приложений читают в консоли, и прокси платформы перед каждым ответом проверяет права пользователя и отдаёт только строки тех тенантов, журналы которых ему разрешено читать. Пароли баз выдаёт и отзывает Credentials API: каждая выдача и каждый отзыв оставляют у приложения событие с именем того, кто отправил запрос, а сам пароль в событие не попадает. Резервные копии баз по классу `cozy-default` уходят в системный бакет `cozy-backups` корневого тенанта и хранятся там 30 дней, а база, открытая наружу полем `external: true`, требует TLS от всех клиентов, которые подключаются по сети.\n\nОстальное лежит на платформенной команде. Она задаёт квоту тенанта, создаёт класс копий BackupClass и системный бакет, а от того, как она настроила вход в консоль, зависит, чьё имя попадёт в событие о пароле: человека, вошедшего через Keycloak, или сервисной учётной записи тенанта. Вопросы о том, как устроены и защищены диски и хранилище копий самой платформы, команда приложения задаёт платформенной команде.',
      'A manager responsible for sensitive data should know which parts of the course protect the team’s data without the team doing anything. A tenant’s permissions hold in its namespace and in its child tenants, and no access level looks into the parent tenant `tenant-root`. No tenant level reads Secret objects, runs `exec` in pods or reads pod logs through the API. The team gets the secrets of its applications through `tenantsecrets`, and the `view` level does not see them. Application logs are read in the console, and before every response the platform’s proxy checks the user’s permissions and returns only the lines of the tenants whose logs that user may read. Database passwords are minted and revoked through the Credentials API: every mint and every revoke leaves an event on the application with the name of whoever sent the request, and the password itself never gets into the event. Database backups made with the `cozy-default` class go to the system bucket `cozy-backups` of the root tenant and are kept there for 30 days, and a database opened to the outside with `external: true` requires TLS from every client that connects over the network.\n\nThe rest lies with the platform team. It sets the tenant’s quota, creates the BackupClass and the system bucket, and the way it set up sign-in to the console decides whose name an event about a password carries: a person signed in through Keycloak or the tenant’s service account. Questions about how the platform’s own disks and backup storage are built and protected are for the application team to ask the platform team.',
    ),
    text(
      'next',
      'Следующие курсы линейки готовятся для другой стороны платформы. Курс «Оператор платформы» нужен инженерам, которые обслуживают готовую установку для многих команд: в нём вы будете подключать команды, строить дерево тенантов и делить квоты, выдавать доступ через Keycloak, вести каталог и резервные копии и закрывать типовые обращения, то есть делать то, о чём в этом курсе вы просили платформенную команду. Курс «Администратор платформы» учит ставить, обновлять и чинить сам Cozystack, а курс «Своё публичное облако на Cozystack» рассказывает, как превратить каталог платформы в услуги провайдера для клиентов.',
      'The next courses of the line are being prepared for the other side of the platform. The course “Platform operator” is for engineers who look after a working installation for many teams: in it you will onboard teams, build the tenant tree and share out quotas, give access through Keycloak, run the catalog and the backups, and close typical requests, that is, do what in this course you asked the platform team for. The course “Platform administrator” teaches how to install, upgrade and repair Cozystack itself, and the course “A public cloud of your own on Cozystack” shows how to turn the platform’s catalog into a provider’s services for customers.',
      'review',
    ),
    text(
      'transfer',
      'Перед экзаменом перенесите курс на свою работу. Выберите сервис своей команды, который вы перенесли бы на платформу первым, и запишите, какие приложения каталога ему понадобятся и какую квоту вы попросили бы для тенанта. Затем решите, кто в команде получит уровень `admin`, а кому хватит `use` или `view`, как часто вы будете делать резервные копии каждой базы и когда проверите восстановление из них. Наконец, вспомните последний сбой своего сервиса и разберите, что из него команда исправила бы на Cozystack сама, а о чём сообщила бы платформенной команде.',
      'Before the exam, apply the course to your own work. Pick the service of your team that you would move to the platform first, and write down which catalog applications it needs and which quota you would ask for its tenant. Then decide who on the team gets the `admin` level and who needs only `use` or `view`, how often you will back up each database and when you will test a restore from those backups. Finally, recall the last outage of your service and work out which part of it the team would fix on Cozystack itself and which it would report to the platform team.',
      'exit',
    ),
    quiz('self-check', 'cozy.q.c1-final-backup-pending', 'cozy.q.c1-final-kubeconfig', 'cozy.q.c1-final-restore-order', 'cozy.q.c1-final-symptoms', 'cozy.q.c1-final-rights', 'cozy.q.c1-final-partial-apply'),
    withAction(callout(
      'exam',
      'note',
      ['Экзамен курса', 'The course exam'],
      'На [экзамене курса](#/exam/cozystack-app-teams.exam) вы работаете на свежей платформе в этой вкладке, как в итоговом проекте, только без подсказок к целям. Задачи экзамена покрывают весь курс: жизненный цикл приложений, свой кластер тенанта, базы и очереди, машины, публикацию, бакеты и резервные копии, наблюдаемость и поиск неисправностей. Засчитывается состояние платформы, а не набранные команды; вопросы, написанные для экзамена, проверяют на новых ситуациях, как вы понимаете платформу, а два вопроса «объясните», которые экзамен задаёт после практики, помогают подготовиться к разговору с коллегой или на собеседовании. Экзамен сдан, если вы набрали не меньше 70 баллов из 100 и решили все три критические задачи. Если не получилось, пересдать можно через сутки, и тогда в задачах будут другие имена приложений.',
      'In [the course exam](#/exam/cozystack-app-teams.exam) you work on a fresh platform in this tab, as in the capstone, but without hints to the goals. The exam tasks cover the whole course: the application lifecycle, the tenant’s own cluster, databases and queues, machines, publishing, buckets and backups, observability and troubleshooting. What counts is the state of the platform, not the commands you typed; questions written for the exam check on new situations how you understand the platform, and two questions of the “explain” kind, which the exam asks after the practice, help you prepare for a talk with a colleague or a job interview. You pass the exam with at least 70 points of 100 and all three critical tasks solved. If it does not work out, you can retake it after a day, and then the tasks will use other application names.',
    ), bi('Перейти к экзамену курса', 'Go to the course exam'), '#/exam/cozystack-app-teams.exam'),
  ],
});

export const FINAL_LESSONS: Lesson[] = [capstoneLesson, courseFinal];
