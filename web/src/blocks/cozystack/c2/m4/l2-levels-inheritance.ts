// Module 4, lesson 2 «Уровни и наследование». The four levels and what each
// allows, as the API server answered on the reference platform
// (stand-c2-2026-12-24/02 matrix; transcripts/09-access-levels.txt), the
// ClusterRoles cozy:tenant:<level> of cozystack-basics/templates/clusterroles.yaml:76–354,
// the RoleBinding subjects with the ancestors' groups at the same level and
// above and their service accounts (cozy-lib/templates/_rbac.tpl:83–95;
// stand-c2-2026-12-24/02), so rights flow down and never up or sideways (02:
// acme's super-admin gets «no» in tenant-c2rec and tenant-c2rec-orders). The
// living model «Права по дереву».

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, look, mcq, options, quiz, S, src, summary, text } from '../shared';

export const LEVELS_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-lvl-matrix',
    kind: 'match',
    prompt: bi('Сопоставьте уровень доступа с самым сильным действием, которое он разрешает в тенанте.', 'Match each access level with the strongest action it allows in a tenant.'),
    pairs: [
      { id: 'view', left: 'view', right: bi('смотреть приложения и поды', 'look at applications and pods') },
      { id: 'use', left: 'use', right: bi('открыть консоль машины', 'open a VM console') },
      { id: 'admin', left: 'admin', right: bi('заказать и удалить приложение', 'order and delete an application') },
      { id: 'super', left: 'super-admin', right: bi('создать дочерний тенант', 'create a child tenant') },
    ],
    explain: bi('Так ответил API-сервер на платформе Cozystack 1.8.0. Читать Secret и журналы подов через API не может ни один уровень.', 'That is how the API server answered on Cozystack 1.8.0. No level may read Secrets or pod logs through the API.'),
    concepts: ['cozy.access-level'],
  },
  mcq(
    'cozy.q.c2-lvl-subjects',
    bi('В RoleBinding `cozy:tenant:admin` пространства имён `tenant-vellum-nordline-dev` перечислена группа `tenant-vellum-super-admin`. Почему?', 'The RoleBinding `cozy:tenant:admin` of the namespace `tenant-vellum-nordline-dev` lists the group `tenant-vellum-super-admin`. Why?'),
    options(
      [bi('RoleBinding перечисляет группы всех предков того же уровня и выше, и `vellum` — предок `dev`', 'It lists the groups of every ancestor at this level and above, and `vellum` is an ancestor of `dev`'), bi('Так права переходят вниз по дереву: суперадминистратор `vellum` может администрировать любого потомка, не вступая в его группы.', 'This is how permissions pass down the tree: a super-admin of `vellum` can administer any descendant without joining its groups.')],
      [bi('Её туда вписал вручную администратор Nordline, чтобы дать доступ `vellum`', 'Nordline’s administrator wrote it in by hand to give `vellum` access'), bi('Субъекты RoleBinding расставляет чарт тенанта, а не люди, и после ручной правки Helm вернёт их к шаблону.', 'The tenant chart sets the RoleBinding’s subjects, not people, and Helm puts them back to the template after a manual edit.')],
      [bi('Группа `super-admin` любого тенанта действует во всех тенантах платформы', 'The `super-admin` group of any tenant applies in every tenant of the platform'), bi('Группа действует только в своём тенанте и ниже. На платформе Cozystack 1.8.0 API-сервер отказал суперадминистратору Nordline во всех действиях и в `vellum`, и в «Заказах».', 'A group applies only in its own tenant and below. On Cozystack 1.8.0 the API server refused Nordline’s super-admin every action both in `vellum` and in Orders.')],
    ),
    ['cozy.access-inheritance'],
  ),
  mcq(
    'cozy.q.c2-lvl-sideways',
    bi('Инженер «Заказов» состоит в `tenant-vellum-orders-super-admin` и просит посмотреть базу «Аналитики», чтобы помочь коллегам. Что ответит API-сервер на `kubectl get postgres -n tenant-vellum-analytics`?', 'An Orders engineer is in `tenant-vellum-orders-super-admin` and wants to look at Analytics’ database to help his colleagues. What does the API server answer to `kubectl get postgres -n tenant-vellum-analytics`?'),
    options(
      [bi('Forbidden, потому что «Аналитика» для «Заказов» соседний тенант', 'Forbidden, because Analytics is a sibling tenant'), bi('Права идут только вниз от своего тенанта. Чтобы помочь соседям, инженеру нужна группа «Аналитики», и выдаёт её платформенная команда или суперадминистратор `vellum`.', 'Permissions go only down from one’s own tenant. To help the neighbors, the engineer needs an Analytics group, and the platform team or a super-admin of `vellum` grants it.')],
      [bi('Список приложений, потому что `super-admin` видит все тенанты платформы', 'The list of applications, because `super-admin` sees every tenant of the platform'), bi('Уровень действует только там, где RoleBinding перечисляет группу, а в «Аналитике» групп «Заказов» нет.', 'A level applies only where a RoleBinding lists the group, and Analytics lists no groups of Orders.')],
      [bi('Пустой список без ошибки', 'An empty list without an error'), bi('API-сервер не прячет запрещённое за пустым ответом, он отвечает Forbidden.', 'The API server does not hide what is forbidden behind an empty reply; it answers Forbidden.')],
    ),
    ['cozy.access-inheritance'],
  ),
];

/** stand-c2-2026-12-24/02: the matrix for one namespace, cut: the vmcons column asked the console in a resource form the API server does not match, so it said «no» for every level; the console is checked with a SubjectAccessReview in the next lesson; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const MATRIX = `$ source matrix.sh tenant-vellum-nordline-dev …
group in tenant-vellum-nordline-dev     order  del-app tenant secret logs
tenant-vellum-nordline-dev-view         no     no     no     no     no
tenant-vellum-nordline-dev-use          no     no     no     no     no
tenant-vellum-nordline-dev-admin        yes    yes    no     no     no
tenant-vellum-nordline-dev-super-admin  yes    yes    yes    no     no
tenant-vellum-nordline-admin            yes    yes    no     no     no
tenant-vellum-nordline-super-admin      yes    yes    yes    no     no
tenant-vellum-super-admin               yes    yes    yes    no     no
tenant-vellum-orders-super-admin        no     no     no     no     no`;

/** stand-c2-2026-12-24/02: the subjects of one RoleBinding; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const SUBJECTS = `$ kubectl get rolebinding -n tenant-vellum-nordline-dev cozy:tenant:admin \\
    -o jsonpath='{range .subjects[*]}{.kind}{"  "}{.name}{"\\n"}{end}'
ServiceAccount  tenant-vellum
Group  tenant-vellum-admin
Group  tenant-vellum-super-admin
ServiceAccount  tenant-vellum-nordline
Group  tenant-vellum-nordline-admin
Group  tenant-vellum-nordline-super-admin
ServiceAccount  tenant-vellum-nordline-dev
Group  tenant-vellum-nordline-dev-admin
Group  tenant-vellum-nordline-dev-super-admin
ServiceAccount  tenant-root
Group  tenant-root-admin
Group  tenant-root-super-admin`;

/** stand-c2-2026-12-24/02: up the tree and sideways; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const UP = `group in tenant-vellum                  order  del-app tenant secret vmcons logs
tenant-vellum-nordline-super-admin      no     no     no     no     no     no
group in tenant-vellum-orders           order  del-app tenant secret vmcons logs
tenant-vellum-nordline-super-admin      no     no     no     no     no     no`;

export const levelsInheritance: Lesson = {
  id: `${BLOCK}.levels-inheritance`,
  block: BLOCK,
  title: bi('Уровни доступа и наследование прав по дереву', 'Access levels and permission inheritance down the tree'),
  summary: bi(
    'Четыре уровня разрешают смотреть, пользоваться, заказывать и создавать тенанты, а Secret и журналы подов через API не читает ни один. RoleBinding тенанта перечисляет группы всех предков того же уровня и выше, поэтому права идут вниз по дереву и никогда вверх или вбок.',
    'The four levels allow looking, using, ordering and creating tenants, and no level reads Secrets or pod logs through the API. A tenant’s RoleBinding lists the groups of every ancestor at the same level and above, so permissions go down the tree and never up or sideways.',
  ),
  introduces: ['cozy.access-inheritance'],
  uses: ['cozy.access-level', 'cozy.tenant-groups', 'cozy.keycloak-realm', 'k8s.rbac', 'cozy.tenantsecrets', 'cozy.console'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.rolesCode, S.rbacTpl, S.tenantRbac, S.rbac, S.oidcDocs]),
  sections: [
    text(
      'hook',
      'Руководитель «Аналитики» должен видеть, что заказала его команда, но не должен ничего удалить по ошибке. Подрядчик Nordline должен работать в `dev` и не видеть остального тенанта клиента. Обе задачи решаются выбором уровня и выбором тенанта, чью группу получает человек, и ошибиться можно в обоих местах.',
      'The Analytics lead has to see what his team ordered but must not delete anything by mistake. Nordline’s contractor has to work in `dev` and not see the rest of the customer’s tenant. Both tasks are solved by choosing a level and choosing the tenant whose group the person gets, and both choices can go wrong.',
      'hook',
    ),
    text(
      'levels',
      'Уровни доступа заданы четырьмя ClusterRole `cozy:tenant:view`, `use`, `admin` и `super-admin` в пакете `cozystack-basics`, и каждый следующий включает права предыдущего. Уровень `view` разрешает смотреть приложения, поды и события. Уровень `use` добавляет то, чем пользуются, ничего не заказывая: консоль и VNC машины, её перезапуск и пароли приложений через tenantsecrets. Уровень `admin` разрешает заказывать и удалять приложения, копии и восстановления. Только `super-admin` создаёт дочерние тенанты. Secret и журналы подов через API не читает ни один уровень. В таблице ниже нет консоли машины, поэтому `use` в ней выглядит так же, как `view`: консоль проверяют объектом SubjectAccessReview, и это покажет следующий урок. На платформе Cozystack 1.8.0 API-сервер ответил так:',
      'The access levels are set by four ClusterRoles `cozy:tenant:view`, `use`, `admin` and `super-admin` in the package `cozystack-basics`, and each one includes the permissions of the one before it. The `view` level allows looking at applications, pods and events. The `use` level adds what a person uses without ordering anything: a VM’s console and VNC, restarting the VM, and application passwords through tenantsecrets. The `admin` level allows ordering and deleting applications, backups and restores. Only `super-admin` creates child tenants. No level reads Secrets or pod logs through the API. The table below has no machine console, so `use` looks in it just like `view`: the console is checked with a SubjectAccessReview, as the next lesson shows. On Cozystack 1.8.0 the API server answered like this:',
    ),
    figure('matrix', MATRIX),
    quiz('check-levels', 'cozy.q.c2-lvl-matrix'),
    text(
      'subjects',
      'Права группы зависят и от того, чей это тенант. Чарт тенанта ставит в его пространство имён четыре RoleBinding `cozy:tenant:<уровень>`, и в каждом перечислены собственные группы тенанта этого уровня и выше, такие же группы всех его предков до `tenant-root` и их сервисные учётные записи. Отсюда [[cozy.access-inheritance|наследование прав по дереву]]: суперадминистратор `vellum` администрирует `dev` клиента Nordline, хотя не состоит ни в одной группе `dev`. Вот субъекты RoleBinding уровня `admin` в тенанте `dev` на платформе Cozystack 1.8.0:',
      'A group’s permissions also depend on whose tenant it is. The tenant chart puts four RoleBindings `cozy:tenant:<level>` into its namespace, and each lists the tenant’s own groups of this level and above, the same groups of all its ancestors up to `tenant-root` and their service accounts. Hence [[cozy.access-inheritance|permission inheritance down the tree]]: a super-admin of `vellum` administers Nordline’s `dev`, though they are in none of the groups of `dev`. Here are the subjects of the `admin` RoleBinding in the `dev` tenant on Cozystack 1.8.0:',
    ),
    figure('subjects-out', SUBJECTS),
    quiz('check-subjects', 'cozy.q.c2-lvl-subjects'),
    text(
      'up',
      'В обратную сторону права не идут. RoleBinding родителя перечисляет группы родителя и его предков, но не группы дочерних тенантов, а с соседом у тенанта общие только предки, поэтому группы соседа в его RoleBinding не попадают. На платформе Cozystack 1.8.0 API-сервер отказал суперадминистратору клиента во всех действиях и в тенанте родителя, и в соседнем тенанте:',
      'Permissions do not go the other way. A parent’s RoleBinding lists the groups of the parent and its ancestors, not those of the child tenants, and a sibling shares only the ancestors, so the sibling’s groups never get into its RoleBinding. On Cozystack 1.8.0 the API server refused the customer’s super-admin every action both in the parent’s tenant and in the sibling’s:',
    ),
    figure('up-out', UP),
    quiz('check-up', 'cozy.q.c2-lvl-sideways'),
    ...look(
      'tree-rights',
      'cozy.x.c2-tree-rights',
      bi(
        'Модель показывает дерево «Веллума» и одну группу Keycloak. Группа ставится у своего тенанта, её цвет стекает по дереву вниз, и в каждом окрашенном тенанте подписан её уровень. Внизу API-сервер отвечает на вопрос, может ли человек из этой группы сделать выбранное действие в выбранном тенанте.',
        'The model shows Vellum’s tree and one Keycloak group. The group is placed at its own tenant, its color runs down the tree, and every colored tenant shows its level. At the bottom the API server answers whether a person in this group may do the chosen action in the chosen tenant.',
      ),
      bi(
        'Нажмите «Проиграть» и посмотрите, куда стекает цвет группы `tenant-vellum-nordline-admin`. Затем выберите группу суперадминистратора Nordline и спросите о тенанте `vellum`. Выберите группу `tenant-vellum-analytics-use` и действие «открыть консоль машины». В разделе «Сломать» включите поломку, при которой подрядчика Nordline добавляют в группу Nordline вместо группы `dev`, и посмотрите, где он получил права.',
        'Press “Play” and see where the color of the group `tenant-vellum-nordline-admin` runs. Then choose the group of Nordline’s super-admin and ask about the tenant `vellum`. Choose the group `tenant-vellum-analytics-use` and the action “open a VM console”. Under “Break it”, turn on the fault “Nordline’s contractor is put into Nordline’s group instead of the `dev` group” and see where he got permissions.',
      ),
      bi('Ответы модели совпадают с ответами API-сервера на платформе Cozystack 1.8.0. В следующем уроке вы зададите те же вопросы API-серверу сами.', 'The model’s answers match the API server’s answers on Cozystack 1.8.0. In the next lesson you will ask the API server the same questions yourself.'),
    ),
    summary(
      'Четыре ClusterRole `cozy:tenant:<уровень>` вложены друг в друга: `view` смотрит, `use` пользуется консолью машины и паролями через tenantsecrets, `admin` заказывает и удаляет приложения, `super-admin` создаёт тенанты, а Secret и журналы подов не читает ни один. RoleBinding тенанта перечисляет группы этого уровня и выше у самого тенанта и у всех его предков, поэтому группа действует в своём тенанте и во всех потомках, но не у родителя и не у соседей.',
      'The four ClusterRoles `cozy:tenant:<level>` nest into each other: `view` lets a person look, `use` adds a machine’s console and passwords through tenantsecrets, `admin` orders and deletes applications, `super-admin` creates tenants, and none reads Secrets or pod logs. A tenant’s RoleBinding lists the groups of this level and above of the tenant itself and of all its ancestors, so a group applies in its own tenant and all its descendants, but not at the parent and not at the siblings.',
    ),
  ],
};
