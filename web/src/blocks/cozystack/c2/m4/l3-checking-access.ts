// Module 4, lesson 3 «Как проверить доступ». kubectl auth can-i with --as and
// --as-group exactly as Keycloak would assert the groups (stand-c2-2026-12-24/09:
// ann in tenant-acme-view and bob in tenant-acme-admin), --subresource for
// pods/log (workshop-2026-12-23/13-access-checks.txt; the bare form pods/log
// asks about a pod named log, 02 summary), the VM console checked with a
// SubjectAccessReview with subresource console (02: view false, use true,
// admin true), --list (02, cut: API groups of other products installed on that
// cluster are not in a stock 1.8.0) and the tenant service account
// (02: yes in its own namespace, no at the parent).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const CHECK_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-check-fill',
    kind: 'fill-command',
    prompt: bi('Инженера «Аналитики», пользователя Keycloak `kai`, добавили в группу уровня `admin`. Допишите команду, которая проверит, может ли он создать дочерний тенант.', 'The Analytics engineer, the Keycloak user `kai`, was put into the group of the `admin` level. Complete the command that checks whether he may create a child tenant.'),
    template: 'kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-analytics --as=kai --as-group=___ --as-group=system:authenticated',
    answers: ['tenant-vellum-analytics-admin'],
    misconceptions: [
      { match: '^\\s*admin\\s*$', why: bi('Группа называется по пространству имён тенанта и уровню, а не одним уровнем.', 'The group is named after the tenant’s namespace and the level, not by the level alone.') },
      { match: 'cozy:tenant', why: bi('`cozy:tenant:admin` — это ClusterRole и RoleBinding, а в `--as-group` пишут группу Keycloak, которая придёт в токене.', '`cozy:tenant:admin` is the ClusterRole and the RoleBinding, while `--as-group` takes the Keycloak group that arrives in the token.') },
    ],
    explain: bi('Команда ответит `no`, потому что создавать тенанты может только `super-admin`. Так и должно быть, потому что инженеру выдали право администрировать приложения, а не дерево.', 'The command answers `no`: only `super-admin` creates tenants. That is as it should be: the engineer was given permission to administer applications, not the tree.'),
    concepts: ['cozy.subject-access-review', 'cozy.tenant-groups'],
  },
  mcq(
    'cozy.q.c2-check-log',
    bi('Вы проверяете, читает ли инженер журналы подов, командой `kubectl auth can-i get pods/log -n tenant-vellum-analytics --as=… --as-group=tenant-vellum-analytics-admin`. О чём на самом деле спросит эта команда?', 'You check whether the engineer reads pod logs with `kubectl auth can-i get pods/log -n tenant-vellum-analytics --as=… --as-group=tenant-vellum-analytics-admin`. What does this command really ask?'),
    options(
      [bi('О поде с именем `log`. Для журналов нужен ключ `--subresource=log`', 'About a pod named `log`. Logs need the flag `--subresource=log`'), bi('Форма `ресурс/имя` у can-i означает конкретный объект. Подресурс задают отдельным ключом, и тогда API-сервер ответит `no` для любого уровня тенанта.', 'The form `resource/name` in can-i means one object. A subresource is given with a separate flag, and then the API server answers `no` for every tenant level.')],
      [bi('О журналах всех подов пространства имён `tenant-vellum-analytics`', 'About the logs of all pods in the namespace `tenant-vellum-analytics`'), bi('Так можно было бы подумать по записи, но kubectl читает часть после косой черты как имя объекта.', 'The notation suggests it, but kubectl reads the part after the slash as an object name.')],
      [bi('О праве смотреть поды в целом', 'About permission to look at pods in general'), bi('Это спросила бы команда без `/log`. Здесь вопрос о поде с именем `log`.', 'That is what the command without `/log` asks. Here the question is about a pod named `log`.')],
    ),
    ['cozy.subject-access-review'],
  ),
  mcq(
    'cozy.q.c2-check-sa',
    bi('Конвейер Nordline работает с kubeconfig сервисной учётной записи тенанта `dev`. Что ответит `kubectl auth can-i --as=system:serviceaccount:tenant-vellum-nordline-dev:tenant-vellum-nordline-dev -n tenant-vellum-nordline get tenants.apps.cozystack.io`?', 'Nordline’s pipeline works with the kubeconfig of the `dev` tenant’s service account. What does `kubectl auth can-i --as=system:serviceaccount:tenant-vellum-nordline-dev:tenant-vellum-nordline-dev -n tenant-vellum-nordline get tenants.apps.cozystack.io` answer?'),
    options(
      ['no', bi('RoleBinding дают учётной записи тенанта права в её пространстве имён и в потомках, а `tenant-vellum-nordline` — её родитель. На платформе Cozystack 1.8.0 ответ был `no`.', 'The tenant’s account is bound in its own namespace and its descendants, and `tenant-vellum-nordline` is its parent. On Cozystack 1.8.0 the answer was `no`.')],
      ['yes', bi('`yes` эта учётная запись получит в своём пространстве имён `tenant-vellum-nordline-dev`, где у неё уровень `super-admin`.', 'This account gets `yes` in its own namespace `tenant-vellum-nordline-dev`, where it has the `super-admin` level.')],
    ),
    ['cozy.subject-access-review'],
  ),
];

/** stand-c2-2026-12-24/09: what RBAC answers for the groups Keycloak would assert; names replaced with the course's: tenant-acme → tenant-vellum-nordline. */
const CANI = `$ kubectl auth can-i --as=ann --as-group=tenant-vellum-nordline-view --as-group=system:authenticated -n tenant-vellum-nordline create postgreses.apps.cozystack.io
no
[exit code 1]

$ kubectl auth can-i --as=bob --as-group=tenant-vellum-nordline-admin --as-group=system:authenticated -n tenant-vellum-nordline create postgreses.apps.cozystack.io
yes

$ kubectl auth can-i --as=bob --as-group=tenant-vellum-nordline-admin --as-group=system:authenticated -n tenant-vellum-nordline create tenants.apps.cozystack.io
no
[exit code 1]`;

/** workshop-2026-12-23/13-access-checks.txt: a subresource; names replaced with the course's (tenant-cozycourse → tenant-vellum-nordline, erin@example.org → dev@nordline.example.net; persona p32 Нино). */
const LOG = `$ kubectl auth can-i get pods --subresource=log -n tenant-vellum-nordline --as=dev@nordline.example.net --as-group=tenant-vellum-nordline-admin --as-group=system:authenticated
no
[exit code 1]`;

/** stand-c2-2026-12-24/02: the console, asked as the console itself asks; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const SAR = `$ kubectl create -o jsonpath='{.status.allowed}{"\\n"}' -f - <<EOF
apiVersion: authorization.k8s.io/v1
kind: SubjectAccessReview
spec:
  user: u@example.org
  groups: [tenant-vellum-nordline-dev-use, system:authenticated]
  resourceAttributes: {namespace: tenant-vellum-nordline-dev, verb: get, group: subresources.kubevirt.io, resource: virtualmachineinstances, subresource: console}
EOF
true
# the same with tenant-vellum-nordline-dev-view: false`;

/** stand-c2-2026-12-24/02, verbatim lines; … marks lines left out (other API groups); names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const LIST = `$ kubectl auth can-i --list --as=u@example.org --as-group=tenant-vellum-nordline-dev-use --as-group=system:authenticated -n tenant-vellum-nordline-dev | grep -v -E '^(selfsubject|\\[|  )' | head -40
Resources                                                      Non-Resource URLs   Resource Names   Verbs
endpoints                                                      []                  []               [get list watch]
events                                                         []                  []               [get list watch]
persistentvolumes                                              []                  []               [get list watch]
pods                                                           []                  []               [get list watch]
resourcequotas                                                 []                  []               [get list watch]
services                                                       []                  []               [get list watch]
…                                                                                                   
*.apps.cozystack.io                                            []                  []               [get list watch]
backupjobs.backups.cozystack.io                                []                  []               [get list watch]
…                                                                                                   
restorejobs.backups.cozystack.io                               []                  []               [get list watch]
tenantsecrets.core.cozystack.io                                []                  []               [get list watch]
…                                                                                                   `;

/** stand-c2-2026-12-24/02: the tenant's service account; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const SA = `$ kubectl auth can-i --as=system:serviceaccount:tenant-vellum-nordline-dev:tenant-vellum-nordline-dev -n tenant-vellum-nordline-dev create tenants.apps.cozystack.io
yes

$ kubectl auth can-i --as=system:serviceaccount:tenant-vellum-nordline-dev:tenant-vellum-nordline-dev -n tenant-vellum-nordline get tenants.apps.cozystack.io
no
[exit code 1]`;

export const checkingAccess: Lesson = {
  id: `${BLOCK}.checking-access`,
  block: BLOCK,
  title: bi('Как проверить доступ вопросом к API-серверу', 'How to check access by asking the API server'),
  summary: bi(
    'Доступ проверяют, а не угадывают: `kubectl auth can-i` с `--as` и `--as-group` спрашивает API-сервер от имени группы, `--subresource=log` нужен для журналов, `--list` показывает все права уровня, а консоль машины проверяют объектом SubjectAccessReview.',
    'Access is checked, not guessed: `kubectl auth can-i` with `--as` and `--as-group` asks the API server on behalf of a group, `--subresource=log` is needed for logs, `--list` shows all permissions of a level, and a VM console is checked with a SubjectAccessReview object.',
  ),
  introduces: ['cozy.subject-access-review'],
  uses: ['cozy.tenant-groups', 'cozy.access-level', 'cozy.access-inheritance', 'k8s.serviceaccount', 'cozy.console'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.canI, S.sar, S.impersonation, S.rolesCode]),
  sections: [
    text(
      'hook',
      'Аналитик «Веллума» пишет, что не может открыть консоль машины, а администратор Nordline уверяет, что его подрядчик видит лишнее. Входить на платформу под чужим паролем нельзя, и не нужно: API-сервер может ответить на вопрос «может ли человек с такими группами сделать это», не выполняя самого действия.',
      'A Vellum analyst writes that he cannot open a VM console, and Nordline’s administrator insists that his contractor sees too much. Logging in with someone else’s password is not allowed, and it is not needed: the API server can answer “may a person with these groups do this” without doing the action itself.',
      'hook',
    ),
    text(
      'can-i',
      'Команда `kubectl auth can-i` с ключом `--as` выдаёт себя за пользователя, а ключи `--as-group` перечисляют его группы так, как их принёс бы токен Keycloak. Группу `system:authenticated` добавляют всегда, потому что её получает любой вошедший пользователь. Выдавать себя за другого может только тот, у кого есть право `impersonate`, то есть платформенная команда. На платформе Cozystack 1.8.0 двух человек клиента проверили так:',
      'The command `kubectl auth can-i` with the `--as` flag poses as a user, and the `--as-group` flags list their groups the way a Keycloak token would bring them. The group `system:authenticated` is always added, because every logged-in user gets it. Only someone with the `impersonate` permission may pose as another user, that is, the platform team. On Cozystack 1.8.0 two of the customer’s people were checked like this:',
    ),
    figure('can-i-out', CANI),
    quiz('check-can-i', 'cozy.q.c2-check-fill'),
    text(
      'subresource',
      'Журналы пода и консоль машины — подресурсы, и о них спрашивают отдельно. Запись `pods/log` команда can-i прочтёт как под с именем `log`, поэтому подресурс задают ключом `--subresource=log`. Консоль машины спрашивают в той же форме, в какой спрашивает сама консоль: объектом [[cozy.subject-access-review|SubjectAccessReview]] с группой `subresources.kubevirt.io` и подресурсом `console`. API-сервер отвечает на него полем `status.allowed`, ничего не сохраняя. На платформе Cozystack 1.8.0 журналы не открылись ни одному уровню, а консоль открылась с уровня `use`:',
      'A pod’s logs and a VM console are subresources, and they are asked about separately. can-i reads the notation `pods/log` as a pod named `log`, so a subresource is given with the flag `--subresource=log`. Ask about a VM console the way the console itself asks: with a [[cozy.subject-access-review|SubjectAccessReview]] object with the group `subresources.kubevirt.io` and the subresource `console`. The API server answers it in the field `status.allowed` and stores nothing. On Cozystack 1.8.0 no level could read logs, while the console was available from the `use` level up:',
    ),
    figure('log', LOG),
    figure('sar', SAR),
    quiz('check-subresource', 'cozy.q.c2-check-log'),
    text(
      'list',
      'Когда нужно увидеть всё, что разрешено уровню, а не одно действие, добавляют ключ `--list`. Список длинный, и в нём легко найти неожиданное: например, что уровень `use` видит объекты BackupJob и RestoreJob, но не может их создавать. Ниже начало списка для уровня `use`:',
      'When you need to see everything a level allows rather than one action, you add the `--list` flag. The list is long, and the unexpected is easy to spot in it: for instance, that the `use` level sees BackupJob and RestoreJob objects but cannot create them. Here is the start of the list for the `use` level:',
    ),
    figure('list-out', LIST),
    text(
      'sa',
      'Программы проверяют так же, только в `--as` пишут сервисную учётную запись в форме `system:serviceaccount:<пространство имён>:<имя>`. У каждого тенанта есть учётная запись `tenant-<путь>`, и она подчиняется тому же правилу дерева: в своём пространстве имён у неё уровень `super-admin`, а у родителя прав нет:',
      'Programs are checked the same way, only `--as` takes a service account in the form `system:serviceaccount:<namespace>:<name>`. Every tenant has an account `tenant-<path>`, and it follows the same tree rule: in its own namespace it has the `super-admin` level, and at the parent it has no permissions:',
    ),
    figure('sa-out', SA),
    quiz('check-sa', 'cozy.q.c2-check-sa'),
    summary(
      'Доступ человека проверяют командой `kubectl auth can-i` с `--as`, группами в `--as-group` и группой `system:authenticated`. Подресурсы задают ключом `--subresource`, потому что `pods/log` означает под с именем `log`, а консоль машины проверяют объектом SubjectAccessReview с подресурсом `console`. Ключ `--list` показывает все права уровня, а программы проверяют, выдавая себя за `system:serviceaccount:<пространство имён>:<имя>`.',
      'A person’s access is checked with `kubectl auth can-i` with `--as`, the groups in `--as-group` and the group `system:authenticated`. Subresources are given with the `--subresource` flag, because `pods/log` means a pod named `log`, and a VM console is checked with a SubjectAccessReview with the subresource `console`. The `--list` flag shows all permissions of a level, and programs are checked by posing as `system:serviceaccount:<namespace>:<name>`.',
    ),
  ],
};
