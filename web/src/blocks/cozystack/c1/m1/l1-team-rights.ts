// Module 1, lesson 1 «Что можно команде в своём тенанте». The four access
// levels seen from an application team: view watches, use also opens a VM
// console and reads tenantsecrets, admin orders and deletes applications and
// mints passwords, super-admin also creates child tenants, changes their
// quotas and orders tenant modules (cozy:tenant:super-admin:base grants '*'
// on apps.cozystack.io, cozy:tenant:admin:base lists application kinds
// without tenants, monitorings, ingresses, etcds…); nobody in the tenant
// reads pod logs or Secrets through the API or execs into pods, and every
// level reads the ResourceQuota (cozy:tenant:view:base).
// Outputs: goldens/1.8.0/transcripts/09-access-levels.txt (the matrix built
// from SubjectAccessReviews) and the README's note on `auth can-i pods/log`.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, c1Link, matrix, mcq, options, quiz, S, src, summary, text } from './shared';

export const RIGHTS_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-levels-who',
    kind: 'match',
    prompt: bi('Команда «Заказы» раздаёт доступ к тенанту academy. Сопоставьте участника с наименьшим уровнем доступа, которого хватит для его работы.', 'The Orders team hands out access to the academy tenant. Match each person with the lowest access level that is enough for their work.'),
    pairs: [
      { id: 'pm', left: bi('руководитель, который смотрит, какие базы заказаны и готовы ли они', 'a manager who looks at which databases are ordered and whether they are ready'), right: 'view' },
      { id: 'qa', left: bi('тестировщик, которому нужна последовательная консоль виртуальной машины', 'a tester who needs the serial console of a virtual machine'), right: 'use' },
      { id: 'ci', left: bi('конвейер CI, который заказывает базы для стендов и выдаёт им пароли', 'a CI pipeline that orders databases for test environments and issues their passwords'), right: 'admin' },
      { id: 'lead', left: bi('руководитель команды, который заводит дочерний тенант для песочницы', 'a team lead who creates a child tenant for a sandbox'), right: 'super-admin' },
    ],
    explain: bi('Уровни вложены друг в друга: `use` может всё, что `view`, `admin` всё, что `use`, и так далее. Выдавайте наименьший уровень, которого хватает, потому что уровень `admin` позволяет и удалить базу заказов.', 'The levels nest: `use` may do everything `view` may, `admin` everything `use` may, and so on. Give the lowest level that is enough, because `admin` may also delete the orders database.'),
    concepts: ['cozy.access-level'],
  },
  mcq(
    'cozy.q.c1-logs-forbidden',
    bi('Разработчик с уровнем `admin` в тенанте academy выполняет `kubectl logs postgres-orders-1 -n tenant-academy` и получает Forbidden. Что ему делать, чтобы прочитать журнал базы?', 'A developer with the `admin` level in the academy tenant runs `kubectl logs postgres-orders-1 -n tenant-academy` and gets Forbidden. What should they do to read the database log?'),
    options(
      [bi('Открыть журналы тенанта в разделе журналов консоли Cozystack', 'Open the tenant’s logs in the log view of the Cozystack console'), bi('Через API журналы подов не читает ни один уровень тенанта: в матрице доступа `get pods/log` запрещено всем четырём уровням. В версии 1.8 журналы приложений тенанта показывает раздел журналов консоли.', 'No tenant level reads pod logs through the API: in the access matrix `get pods/log` is denied to all four levels. In version 1.8 the console’s log view shows the tenant’s application logs.')],
      [bi('Попросить уровень `super-admin`, потому что он читает журналы подов', 'Ask for `super-admin`, because it reads pod logs'), bi('`super-admin` вдобавок создаёт дочерние тенанты и модули тенанта, например Ingress и Monitoring, но журналов подов через API нет и у него.', '`super-admin` also creates child tenants and tenant modules such as Ingress and Monitoring, but it has no pod logs through the API either.')],
      [bi('Выполнить `kubectl exec` в под и прочитать журнал изнутри', 'Run `kubectl exec` into the pod and read the log from inside'), bi('`create pods/exec` тоже запрещено всем уровням тенанта.', '`create pods/exec` is also denied to every tenant level.')],
    ),
    ['cozy.access-level'],
  ),
  {
    id: 'cozy.q.c1-can-i',
    kind: 'fill-command',
    prompt: bi('Новый участник команды хочет до первого заказа проверить, разрешено ли ему создавать приложения Postgres в тенанте academy. Допишите команду.', 'A new team member wants to check, before the first order, whether they may create Postgres applications in the academy tenant. Complete the command.'),
    template: 'kubectl auth can-i ___ -n tenant-academy',
    // kubectl auth can-i lower-cases the resource it is given, so the capitalised kind counts as well (review round 23.12.2026, ЗАД-11/3).
    answers: ['create postgreses.apps.cozystack.io', 'create postgreses', 'create postgres', 'create postgres.apps.cozystack.io', 'create Postgres', 'create Postgreses', 'create Postgres.apps.cozystack.io', 'create Postgreses.apps.cozystack.io'],
    misconceptions: [
      { match: '^\\s*get\\b', why: bi('Глагол `get` проверяет чтение. Заказ создаёт объект, поэтому проверять нужно глагол `create`.', 'The verb `get` checks reading. An order creates an object, so the verb is `create`.') },
      { match: 'helmreleases?', why: bi('HelmRelease создают не пользователи тенанта, а `cozystack-api` по их заказу. Проверять нужно право на сам вид приложения.', 'Tenant users do not create HelmReleases: `cozystack-api` creates one from the order. Check the permission on the application kind itself.') },
    ],
    explain: bi('Ответ `yes` или `no` приходит от того же RBAC, который проверит заказ. Для журналов есть ловушка: `kubectl auth can-i get pods/log` спрашивает о поде с именем `log`, а для журналов нужен флаг `--subresource=log`.', 'The `yes` or `no` comes from the same RBAC that will check the order. Logs have a trap: `kubectl auth can-i get pods/log` asks about a pod named `log`, while logs need the `--subresource=log` flag.'),
    concepts: ['cozy.access-level'],
  },
];

const MATRIX = `$ bash access-matrix.sh
VERB GROUP/RESOURCE[/SUBRESOURCE] (NAMESPACE)                      view   use    admin  super
get apps.cozystack.io/postgreses (tenant-academy)                  yes    yes    yes    yes
create apps.cozystack.io/postgreses (tenant-academy)               no     no     yes    yes
delete apps.cozystack.io/postgreses (tenant-academy)               no     no     yes    yes
create apps.cozystack.io/tenants (tenant-academy)                  no     no     no     yes
get subresources.kubevirt.io/virtualmachineinstances/console (tenant-academy) no     yes    yes    yes
get pods (tenant-academy)                                          yes    yes    yes    yes
get pods/log (tenant-academy)                                      no     no     no     no
create pods/exec (tenant-academy)                                  no     no     no     no
get secrets (tenant-academy)                                       no     no     no     no
get core.cozystack.io/tenantsecrets (tenant-academy)               no     yes    yes    yes
get core.cozystack.io/credentials (tenant-academy)                 yes    yes    yes    yes
create core.cozystack.io/credentials/mint (tenant-academy)         no     no     yes    yes
create backups.cozystack.io/backupjobs (tenant-academy)            no     no     yes    yes
update resourcequotas (tenant-academy)                             no     no     no     no
create helm.toolkit.fluxcd.io/helmreleases (tenant-academy)        no     no     no     no
create apps.cozystack.io/postgreses (tenant-academy-teama)         no     no     yes    yes
get apps.cozystack.io/postgreses (tenant-root)                     no     no     no     no`;

export const teamRights: Lesson = {
  id: `${BLOCK}.team-rights`,
  block: BLOCK,
  title: bi('Что можно команде в своём тенанте', 'What a team may do in its tenant'),
  summary: bi(
    'Команда работает в своём тенанте с одним из четырёх уровней доступа. `view` смотрит, `use` вдобавок открывает консоль машины и читает `tenantsecrets`, `admin` заказывает и удаляет приложения и выдаёт пароли, `super-admin` вдобавок создаёт дочерние тенанты и модули тенанта. Журналы подов, exec и объекты Secret через API недоступны никому из тенанта, и урок показывает, где взять то же самое другим путём.',
    'A team works in its tenant with one of four access levels. `view` looks, `use` also opens a machine console and reads `tenantsecrets`, `admin` orders and deletes applications and issues passwords, and `super-admin` also creates child tenants and tenant modules. Pod logs, exec and Secret objects are not available through the API to anyone in the tenant, and the lesson shows where to get the same things another way.',
  ),
  introduces: ['cozy.tenantsecrets'],
  uses: ['cozy.tenant', 'cozy.tenant-namespace', 'cozy.access-level', 'cozy.console', 'cozy.application', 'k8s.rbac', 'k8s.secret', 'k8s.pod'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.rolesCode, S.roles, S.tenantsGuide, S.canI, S.rbac, S.releaseNotes]),
  sections: [
    text(
      'hook',
      'В компании «Веллум» платформа Cozystack уже работает, и команда «Заказы» получила свой тенант `academy`. Теперь базу для нового сервиса заказов не нужно просить у администраторов: команда заказывает её сама. Но в первый же день разработчик получит Forbidden на команду, которая в его собственном кластере всегда работала, и потратит час, выясняя, сломалось ли что-то или так задумано. Этот урок отвечает на этот вопрос заранее: что каждому участнику команды разрешено в тенанте, чего нельзя никому и чем это заменить.\n\nЭтот курс продолжает курс [«Основы Cozystack»](' + c0Link('cloud-services') + '): тенанты, квоты, путь заказа приложения и чтение его состояния там уже разобраны, и уроки этого курса напоминают о них одной фразой со ссылкой. Кроме того, курс исходит из того, что команда уже работает с kubectl и манифестами Kubernetes, с Git и контейнерами. Поля заказов, которые уроки не разбирают, вы будете находить сами в схеме приложения командой `kubectl explain`, как в курсе «Основы Cozystack», и экзамен курса проверяет и это умение. Во втором модуле приложения меняют и через Terraform, и тем, кто с ним ещё не работал, стоит сначала пройти [урок о том, как Terraform создаёт ресурсы по коду](#/lesson/iac.terraform).',
      'The company Vellum already runs the Cozystack platform, and its Orders team got its own `academy` tenant. A database for the new order service no longer has to be requested from the administrators: the team orders it itself. But on the first day a developer will get Forbidden for a command that always worked in their own cluster and will spend an hour finding out whether something broke or this is by design. This lesson answers that question in advance: what each team member may do in the tenant, what nobody may do and what to use instead.\n\nThis course continues [Cozystack Fundamentals](' + c0Link('cloud-services') + '): tenants, quotas, the order path of an application and reading its state are covered there, and the lessons of this course remind you of them in a sentence with a link. The course also assumes that the team already works with kubectl and Kubernetes manifests, Git and containers. Order fields that the lessons do not cover you will find yourself in the application schema with `kubectl explain`, as in Cozystack Fundamentals, and the course exam checks this skill too. In the second module applications are changed through Terraform as well, and those who have not used it yet should first take [the lesson on how Terraform creates resources from code](#/lesson/iac.terraform).',
      'hook',
    ),
    text(
      'tree',
      'Тенант — отдельное пространство команды со своей квотой, пользователями и приложениями, а его приложения работают в пространстве имён `tenant-academy` ([урок о тенантах курса «Основы Cozystack»](' + c0Link('tenants') + ')). Права в тенанте выдаются не отдельными ролями Kubernetes, а одним из четырёх [[cozy.access-level|уровней доступа]]: человек попадает в группу `tenant-academy-view`, `tenant-academy-use`, `tenant-academy-admin` или `tenant-academy-super-admin`, и группа получает готовую роль. Уровни вложены друг в друга, и каждый следующий может всё, что предыдущий, и ещё немного.',
      'A tenant is a team’s own space with its own quota, users and applications, and its applications run in the `tenant-academy` namespace ([the Cozystack Fundamentals lesson on tenants](' + c0Link('tenants') + ')). Permissions in a tenant are not handed out as separate Kubernetes roles. Instead, each user gets one of four [[cozy.access-level|access levels]]: a person joins the group `tenant-academy-view`, `tenant-academy-use`, `tenant-academy-admin` or `tenant-academy-super-admin`, and the group gets a predefined role. The levels nest: each one may do everything the previous one may, and a little more.',
    ),
    text(
      'levels',
      'Для команды уровни различаются так. Уровень `view` нужен тем, кто смотрит: он видит приложения, их состояние, поды и записи учётных данных, но ничего не меняет. Уровень `use` вдобавок открывает последовательную консоль и экран виртуальной машины, перезапускает её и читает секреты тенанта через `tenantsecrets`, поэтому его дают тем, кто работает с уже заказанными приложениями. Уровень `admin` заказывает, меняет и удаляет приложения, выдаёт и отзывает пароли баз и запускает резервное копирование, и это рабочий уровень команды. Уровень `super-admin` вдобавок создаёт дочерние тенанты и меняет их квоты, а также заказывает модули тенанта: собственный Ingress, мониторинг, Etcd и другие. Администратору vSphere эти уровни напомнят роли vCenter: `view` похож на Read-only, `use` — на роль пользователя консоли машины (Virtual Machine Console User), а `admin` — на Administrator, выданный на пул ресурсов. Отличие в том, что уровень выдают на весь тенант, а не на отдельную машину или папку, и он действует и во всех дочерних тенантах. Вот как выглядит матрица прав, которую собрали на настоящей платформе 1.8.0, отправив по одному запросу SubjectAccessReview на каждую клетку (строки сокращены):',
      'For a team the levels differ like this. The `view` level is for those who watch: it sees the applications, their state, the pods and the credential records, but changes nothing. The `use` level also opens a virtual machine’s serial console and screen, restarts the machine and reads the tenant’s secrets through `tenantsecrets`, so it goes to those who work with what has already been ordered. The `admin` level orders, changes and deletes applications, issues and revokes database passwords and starts backups, and it is the team’s working level. The `super-admin` level also creates child tenants and changes their quotas, and it orders tenant modules: an Ingress of the tenant’s own, monitoring, Etcd and others. To a vSphere administrator these levels recall vCenter roles: `view` is like Read-only, `use` like the Virtual Machine Console User role, and `admin` like Administrator granted on a resource pool. The difference is that a level is granted on the whole tenant rather than on a single machine or directory, and it applies in every child tenant too. This is the permissions matrix recorded on a real 1.8.0 platform by sending one SubjectAccessReview per cell (some rows are left out):',
    ),
    matrix('matrix', MATRIX),
    quiz('check-levels', 'cozy.q.c1-levels-who'),
    text(
      'nobody',
      'Нижняя часть матрицы удивляет тех, кто привык к своему кластеру. Ни один уровень тенанта не читает журналы подов через API, не выполняет `exec` в под, не читает объекты Secret, не правит объекты ResourceQuota своей квоты и не создаёт HelmRelease, а в родительский тенант `tenant-root` не заглядывает вовсе. Так платформа защищает то, что принадлежит ей: пароли внутренних учётных записей, служебные секреты чартов и сами установки. Права родителя при этом действуют и в дочерних тенантах, поэтому администратор academy заказывает базы и в `tenant-academy-teama`. Страница документации «Users and roles» версии 1.8 приписывает уровню `view` чтение журналов, но в ролях `cozy:tenant:*` версии 1.8.0 права `pods/log` нет ни у одного уровня, и матрица выше это подтверждает: здесь документация устарела.',
      'The bottom of the matrix surprises those used to their own cluster. No tenant level reads pod logs through the API, runs `exec` in a pod, reads Secret objects, edits the ResourceQuota objects of its quota or creates a HelmRelease, and none looks into the parent tenant `tenant-root` at all. This way the platform protects what belongs to it: the passwords of internal accounts, the charts’ service secrets and the installations themselves. The parent’s permissions still hold in the child tenants, so the administrator of academy orders databases in `tenant-academy-teama` as well. The 1.8 documentation page “Users and roles” credits the `view` level with reading logs, but no level has `pods/log` in the `cozy:tenant:*` roles of version 1.8.0, and the matrix above confirms it: the documentation is out of date here.',
    ),
    text(
      'instead',
      'У каждого запрета есть замена. Журналы приложений тенанта показывает раздел журналов консоли Cozystack, который появился в версии 1.8, и подробно он разобран в [уроке о журналах в консоли](' + c1Link('console-logs') + '). Секреты, которые тенанту положено видеть, например kubeconfig тенанта и сертификат базы, отдаёт ресурс [[cozy.tenantsecrets|`tenantsecrets`]]: это выборка из объектов Secret, которые платформа пометила как принадлежащие тенанту. Пароли пользователей Postgres выдаёт Credentials API, о нём рассказывает [урок о Credentials API](' + c1Link('credentials-api') + '). Если же команде нужен `exec` и полные права администратора Kubernetes, она заказывает себе собственный кластер, и об этом рассказывает [урок о своём кластере](' + c1Link('own-cluster') + ').',
      'Every rejected action has a replacement. The tenant’s application logs are in the log view of the Cozystack console, added in version 1.8 and covered in detail in [the lesson on logs in the console](' + c1Link('console-logs') + '). The secrets the tenant is meant to see, such as the tenant’s kubeconfig and a database’s certificate, are served by the [[cozy.tenantsecrets|`tenantsecrets`]] resource: a selection of the Secret objects the platform has marked as belonging to the tenant. Postgres user passwords are issued by the Credentials API, the subject of [the lesson on the Credentials API](' + c1Link('credentials-api') + '). And if a team needs `exec` and full Kubernetes administrator permissions, it orders a cluster of its own, the subject of [the lesson on your own cluster](' + c1Link('own-cluster') + ').',
    ),
    quiz('check-logs', 'cozy.q.c1-logs-forbidden'),
    text(
      'check-yourself',
      'Узнать свой уровень проще всего вопросом к API-серверу: команда `kubectl auth can-i` отвечает `yes` или `no` по тому же RBAC, который потом проверит настоящий запрос. Для журналов у неё есть ловушка, которую нашли при записи эталона: `kubectl auth can-i get pods/log` спрашивает о поде с именем `log`, а не о журналах, поэтому для них нужен флаг `--subresource=log`.',
      'The easiest way to learn your level is to ask the API server: `kubectl auth can-i` responds `yes` or `no` by the same RBAC that will later check the real request. For logs it has a trap found while recording the reference: `kubectl auth can-i get pods/log` asks about a pod named `log`, not about logs, so logs need the `--subresource=log` flag.',
    ),
    quiz('check-can-i', 'cozy.q.c1-can-i'),
    summary(
      'В тенанте четыре уровня доступа, и каждый следующий может всё, что предыдущий. `view` смотрит, `use` открывает консоль машины и читает `tenantsecrets`, `admin` заказывает и удаляет приложения и выдаёт пароли, `super-admin` создаёт дочерние тенанты, меняет их квоты и заказывает модули тенанта. Журналов подов, `exec`, объектов Secret и HelmRelease через API нет ни у кого из тенанта, а квоту можно только читать, но не менять: журналы читают в консоли, секреты через `tenantsecrets`, пароли через Credentials API. Свой уровень проверяет `kubectl auth can-i`, а для журналов нужен флаг `--subresource=log`.',
      'A tenant has four access levels, and each one may do everything the previous one may. `view` looks, `use` opens a machine console and reads `tenantsecrets`, `admin` orders and deletes applications and issues passwords, `super-admin` creates child tenants, changes their quotas and orders tenant modules. Nobody in the tenant has pod logs, `exec`, Secret objects or HelmReleases through the API, and the quota can only be read, not changed: logs are read in the console, secrets through `tenantsecrets`, passwords through the Credentials API. `kubectl auth can-i` checks your level, and logs need the `--subresource=log` flag.',
    ),
  ],
};
