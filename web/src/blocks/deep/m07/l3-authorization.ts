// Module 7, lesson 3 «Что вам можно: RBAC» (text.ru.md, Урок 3). Core idea:
// the second window holds a list of allowances, like an office's access-card
// system: a role is a list of doors (verbs on resources), a binding hands the
// role to people in one building (namespace) or everywhere. There are no
// "forbidden" entries: allowances add up, and whatever none allows is a 403.
// You cannot hand out a door you cannot open yourself.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, figure, look, may, quiz, sa, step, summary, text } from './shared';
import { INTRO } from './intros';

export const RBAC_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m07-oidc-prefix',
    kind: 'bugfind',
    prompt: bi('Вход через OIDC настроен с приставкой групп `oidc:`. Сотрудница из группы `devs` поставщика учётных записей получает 403 при чтении подов в `blog`, хотя привязка ниже выдаёт её группе роль `view`. Найдите строку с ошибкой.', 'OIDC sign-in is set up with the group prefix `oidc:`. A colleague from the provider’s group `devs` gets 403 reading pods in `blog`, although the binding below gives her group the role `view`. Find the line with the bug.'),
    code: `apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: devs-view
  namespace: blog
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: view
subjects:
- apiGroup: rbac.authorization.k8s.io
  kind: Group
  name: devs`,
    lang: 'yaml',
    bug: [13],
    why: {
      13: bi('Для API-сервера её группа называется `oidc:devs`: приставку добавила AuthenticationConfiguration. Привязка на группу `devs` к ней не относится.', 'To the API server her group is called `oidc:devs`: AuthenticationConfiguration added the prefix. A binding for the group `devs` does not apply to her.'),
      5: bi('Пространство имён верное: права нужны в `blog`, и RoleBinding в `blog` выдаёт их там.', 'The namespace is right: the permissions are needed in `blog`, and a RoleBinding in `blog` gives them there.'),
      8: bi('RoleBinding может выдать ClusterRole: её права тогда действуют только в пространстве имён привязки.', 'A RoleBinding may give a ClusterRole: its permissions then act only in the binding’s namespace.'),
    },
    concepts: ['deep.role-binding', 'deep.authn-config'],
  },
  mcq(
    'deep.q.m07-clusterrole-rb',
    bi('ClusterRole `edit` выдана пользователю bob через RoleBinding в пространстве имён `shop`. Где bob может менять Deployment?', 'The ClusterRole `edit` is given to the user bob through a RoleBinding in the namespace `shop`. Where may bob change Deployments?'),
    options(
      [bi('Только в `shop`.', 'Only in `shop`.'), bi('ClusterRole здесь служит шаблоном прав, а действует привязка: RoleBinding выдаёт права только в своём пространстве имён.', 'The ClusterRole serves here as a template of permissions, and the binding decides: a RoleBinding gives permissions only in its own namespace.')],
      [bi('Во всех пространствах имён: роль ведь кластерная.', 'In every namespace: the role is a cluster one, after all.'), bi('Права на весь кластер выдаёт только ClusterRoleBinding. Слово Cluster в имени роли говорит, что роль не привязана к пространству имён, а не что она действует везде.', 'Only a ClusterRoleBinding gives permissions on the whole cluster. The word Cluster in the role’s kind says the role is not tied to a namespace, not that it acts everywhere.')],
      [bi('Нигде: ClusterRole нельзя выдать через RoleBinding, и сервер отклонит такую привязку.', 'Nowhere: a ClusterRole cannot be given through a RoleBinding, and the server rejects such a binding.'), bi('Можно, и так выдают встроенные роли `view`, `edit` и `admin` в отдельных пространствах имён.', 'It can, and that is how the built-in roles `view`, `edit` and `admin` are given in individual namespaces.')],
    ),
    ['deep.role-binding', 'deep.role'],
  ),
];

const NS = ['shop', 'blog'];
const CI = 'kubectl -n shop create serviceaccount ci';

const ROLE = `apiVersion: rbac.authorization.k8s.io/v1     apiVersion: rbac.authorization.k8s.io/v1
kind: Role                                       kind: RoleBinding
metadata:                                        metadata:
  name: pod-reader                                 name: alice-reads
  namespace: shop                                  namespace: shop
rules:                                           roleRef:            # какую роль выдать
- apiGroups: [""]       # основная группа          kind: Role
  resources: ["pods"]   # над какими ресурсами     name: pod-reader
  verbs: ["get", "list", "watch"]   # что можно  subjects:           # кому
                                                 - kind: User
                                                   name: alice`;
const ROLE_EN = ROLE.replace('# какую роль выдать', '# which role to give').replace('# основная группа  ', '# the core group   ').replace('# над какими ресурсами', '# on which resources  ').replace('# что можно', '# allowed   ').replace('# кому', '# to whom');

export const authorization: Lesson = {
  id: 'deep.authorization',
  block: 'deep',
  title: bi('Что вам можно: роли и привязки RBAC', 'What you are allowed to do: RBAC roles and bindings'),
  summary: bi(
    'Когда сервер узнал отправителя, авторизатор RBAC решает, разрешено ли ему это действие. Role и ClusterRole перечисляют разрешения «глаголы над ресурсами», RoleBinding выдаёт роль в одном пространстве имён, ClusterRoleBinding — во всём кластере. Запретов нет: разрешения складываются, а всё остальное запрещено ответом 403. Вопрос «можно ли» задают командой `kubectl auth can-i`, а выдать права, которых у вас самих нет, сервер не даст.',
    'Once the server knows the sender, the RBAC authorizer decides whether the sender may do the action. A Role and a ClusterRole list allowances “verbs on resources”, a RoleBinding gives a role in one namespace, a ClusterRoleBinding in the whole cluster. There are no denials: allowances add up, and everything else is forbidden with 403. The question “may I” is asked with `kubectl auth can-i`, and the server will not let you hand out permissions you do not hold yourself.',
  ),
  introduces: ['deep.rbac', 'deep.role', 'deep.role-binding', 'deep.can-i', 'deep.rbac-escalation'],
  uses: ['deep.authn', 'deep.impersonation', 'deep.service-account', 'deep.k8s-namespace', 'deep.api-group', 'deep.configmap', 'deep.secret'],
  tier: 'core',
  minutes: 50,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.authz, M.rbac, M.rbacGood]),
  sections: [
    text(
      'idea',
      'Во втором окне решают, что можно тому, кого узнали в первом. Представьте офис с электронными пропусками. У охраны нет списка «кому куда нельзя», есть только списки разрешений. Должность «кладовщик» открывает склад и погрузочную, должность «бухгалтер» — бухгалтерию и архив. Должность назначают сотруднику в одном здании или во всех зданиях компании, и одному человеку можно назначить несколько должностей: двери, которые они открывают, складываются. Дверь, которой нет ни в одном списке, не открывается.\n\nВ Kubernetes этот способ называется [[deep.rbac|RBAC]]. Должность — это [[deep.role|роль]], список разрешений вида «такие действия над такими ресурсами». Назначение должности — [[deep.role-binding|привязка]]: она выдаёт роль пользователю, группе или ServiceAccount в одном пространстве имён или во всём кластере. Если ни одна привязка не разрешает действие, сервер отвечает 403 Forbidden и пишет, какому пользователю, какое действие и над каким ресурсом не разрешено. Такой ответ alice получила в первом уроке.',
      'The second desk decides what the sender recognised in the first may do. Picture an office with electronic passes. Security has no list of “who may not go where”, only lists of allowances. The position “storekeeper” opens the warehouse and the loading bay, the position “accountant” the accounts office and the archive. A position is assigned to an employee in one building or in all of the company’s buildings, and one person may hold several positions: the doors they open add up. A door that is on no list does not open.\n\nIn Kubernetes this scheme is called [[deep.rbac|RBAC]]. A position is a [[deep.role|role]], a list of allowances of the form “these actions on these resources”. Assigning a position is a [[deep.role-binding|binding]]: it gives the role to a user, a group or a ServiceAccount in one namespace or in the whole cluster. If no binding allows the action, the server answers 403 Forbidden and says which user may not do which action on which resource. alice got such an answer in the first lesson.',
      'hook',
    ),
    text(
      'rules',
      'Правило роли состоит из трёх списков. [[deep.api-group|Группа API]]: пустая строка `""` для основной группы, где лежат поды, [[deep.configmap|ConfigMap]] и [[deep.secret|Secret]], или `apps` для Deployment. Ресурсы во множественном числе, как в адресе запроса: `pods`, `deployments`. Глаголы: `get` читает один объект, `list` и `watch` читают списки и подписку на изменения, `create`, `update`, `patch` и `delete` меняют объекты. Привязка ссылается на роль полем `roleRef` и перечисляет получателей в `subjects`. Слева роль `pod-reader`, которая разрешает читать поды в `shop`, справа привязка, которая выдаёт её alice.',
      'A role’s rule consists of three lists. The [[deep.api-group|API group]]: the empty string `""` for the core group, which holds pods, [[deep.configmap|ConfigMaps]] and [[deep.secret|Secrets]], or `apps` for Deployments. Resources in the plural, as in a request path: `pods`, `deployments`. Verbs: `get` reads one object, `list` and `watch` read lists and the stream of changes, `create`, `update`, `patch` and `delete` change objects. A binding refers to the role with `roleRef` and lists the receivers in `subjects`. On the left is the role `pod-reader`, which allows reading pods in `shop`, on the right the binding that gives it to alice.',
    ),
    figure('role', ROLE, ROLE_EN),
    text(
      'can-i',
      'Проверять права методом «попробую и посмотрю, будет ли 403» неудобно, а для действий вроде удаления и опасно. Поэтому у сервера можно спросить: [[deep.can-i|`kubectl auth can-i`]] называет глагол, ресурс и пространство имён и получает в ответ `yes` или `no`. Отвечает тот же авторизатор, который решает судьбу настоящих запросов. С флагом `--as`, знакомым по прошлому уроку, вопрос задают за другого пользователя.',
      'Checking permissions by “I will try and see whether I get 403” is inconvenient, and for actions like deletion it is dangerous. So you can ask the server: [[deep.can-i|`kubectl auth can-i`]] names a verb, a resource and a namespace and gets `yes` or `no`. The same authorizer that decides real requests answers. With the `--as` flag, familiar from the previous lesson, the question is asked for another user.',
    ),
    step('role-try', cluster({ namespaces: NS, kubectl: [CI] }), [
      {
        id: 'grant',
        prompt: bi('Создайте в `shop` роль `pod-reader`, которая разрешает `get`, `list` и `watch` над подами, и привязку `alice-reads`, которая выдаёт её пользователю alice.', 'Create in `shop` the role `pod-reader` that allows `get`, `list` and `watch` on pods, and the binding `alice-reads` that gives it to the user alice.'),
        check: { when: (f) => may(f, 'alice', 'list', 'pods', 'shop') },
        chips: 'kubectl -n shop create role pod-reader --verb=get,list,watch --resource=pods; kubectl -n shop create rolebinding alice-reads --role=pod-reader --user=alice',
        concepts: ['deep.role', 'deep.role-binding'],
      },
      {
        id: 'ask',
        prompt: bi('Спросите сервер, может ли alice удалять поды в `shop`, и прочитайте ответ.', 'Ask the server whether alice may delete pods in `shop`, and read the answer.'),
        check: { stdout: /^no\s*$/m },
        chips: 'kubectl auth can-i delete pods -n shop --as=alice',
        concepts: ['deep.can-i'],
      },
      {
        id: 'list',
        prompt: bi('Попросите список подов в `shop` от имени alice: на этот раз сервер должен ответить без 403.', 'Ask for the list of pods in `shop` as alice: this time the server must answer without a 403.'),
        check: { stdout: /No resources found in shop namespace\./ },
        chips: 'kubectl -n shop get pods --as=alice',
        concepts: ['deep.rbac'],
      },
    ]),
    text(
      'cluster',
      'Пространство имён ограничивает и роль, и привязку: Role и RoleBinding из `shop` ничего не дают в `blog`. Для прав, которые нужны во многих местах, есть ClusterRole — роль без пространства имён. Её выдают двумя способами. ClusterRoleBinding выдаёт права во всём кластере. RoleBinding в пространстве имён `blog` тоже может сослаться на ClusterRole, и тогда её права действуют только в `blog`: кластерная роль служит здесь шаблоном, чтобы не повторять одну и ту же Role в каждом пространстве имён.\n\nВ кластере заранее есть ClusterRole `view` (читать почти всё, кроме Secret), `edit` (менять почти всё, кроме прав), `admin` (всё в пространстве имён, включая роли и привязки) и `cluster-admin` (всё везде). Выдавать роли удобнее группам, чем людям: группа `devs` приходит из сертификата или от поставщика учётных записей, и новый сотрудник получает права, как только попадает в группу.',
      'A namespace limits both the role and the binding: a Role and a RoleBinding from `shop` give nothing in `blog`. For permissions needed in many places there is the ClusterRole, a role without a namespace. It is given out in two ways. A ClusterRoleBinding gives the permissions in the whole cluster. A RoleBinding in the namespace `blog` may also refer to a ClusterRole, and then its permissions act only in `blog`: the cluster role serves here as a template, so that the same Role need not be repeated in every namespace.\n\nA cluster has the ClusterRoles `view` (read almost everything except Secrets), `edit` (change almost everything except permissions), `admin` (everything in a namespace, roles and bindings included) and `cluster-admin` (everything everywhere) from the start. It is handier to give roles to groups than to people: the group `devs` comes from the certificate or the identity provider, and a newcomer gets the permissions as soon as they join the group.',
    ),
    step('view-try', cluster({ namespaces: NS, kubectl: [CI] }), [
      {
        id: 'devs',
        prompt: bi('Выдайте группе `devs` встроенную роль `view` в пространстве имён `blog`, привязкой `devs-view`, и только там.', 'Give the group `devs` the built-in role `view` in the namespace `blog`, with the binding `devs-view`, and only there.'),
        check: {
          when: (f) => may(f, 'bob', 'list', 'configmaps', 'blog', ['devs']) && !may(f, 'bob', 'list', 'configmaps', 'shop', ['devs']),
          fail: [{ if: (f) => may(f, 'bob', 'list', 'configmaps', 'shop', ['devs']), say: bi('Группа `devs` получила права и за пределами `blog`: похоже, роль выдана через ClusterRoleBinding. Удалите эту привязку и выдайте роль через RoleBinding в `blog`.', 'The group `devs` got permissions outside `blog` too: the role seems to be given through a ClusterRoleBinding. Delete that binding and give the role through a RoleBinding in `blog`.') }],
        },
        chips: 'kubectl -n blog create rolebinding devs-view --clusterrole=view --group=devs',
        concepts: ['deep.role-binding', 'deep.role'],
      },
      {
        id: 'secrets',
        prompt: bi('Проверьте от имени bob из группы `devs` весь список его прав в `blog` и отдельно спросите, может ли он читать Secret. Почему роль, названная «смотреть», не даёт читать Secret?', 'Check as bob from the group `devs` the whole list of his permissions in `blog`, and separately ask whether he may read Secrets. Why does a role called “view” not let him read Secrets?'),
        check: { stdout: /^no\s*$/m },
        chips: 'kubectl auth can-i --list -n blog --as=bob --as-group=devs; kubectl auth can-i get secrets -n blog --as=bob --as-group=devs',
        concepts: ['deep.can-i'],
      },
    ]),
    ...look('look-grid', 'deep.can-i-grid', INTRO.grid.intro, INTRO.grid.howto),
    text(
      'least',
      'Роль `view` не даёт читать Secret намеренно. В Secret лежат пароли, ключи и токены, и тот, кто читает Secret с токеном программы, получает её права, поэтому «смотреть» в Kubernetes значит «смотреть на всё, кроме секретов».\n\nПрограммам права выдают так же, только субъектом становится ServiceAccount. Конвейеру выкладки магазина нужно создавать и обновлять Deployment в `shop`, и больше ничего: ни удалять их, ни читать Secret, ни трогать другие пространства имён. Это правило наименьших прав: если токен конвейера утечёт, ущерб ограничен тем, что было разрешено. Роль `edit` здесь удобна, но слишком широка, поэтому конвейеру пишут свою роль. Deployment лежат в группе `apps`, и флаг `--resource=deployments` команды `kubectl create role` подставит эту группу сам.',
      'The role `view` does not let anyone read Secrets on purpose. Secrets hold passwords, keys and tokens, and whoever reads a Secret with a program’s token gets that program’s permissions, so “view” in Kubernetes means “look at everything except secrets”.\n\nPrograms get permissions the same way, only the subject is a ServiceAccount. The shop’s deployment pipeline needs to create and update Deployments in `shop` and nothing else: not delete them, not read Secrets, not touch other namespaces. This is the rule of least privilege: if the pipeline’s token leaks, the damage is limited to what was allowed. The role `edit` is handy here but too broad, so the pipeline gets its own role. Deployments are in the group `apps`, and the `--resource=deployments` flag of `kubectl create role` fills in the group by itself.',
    ),
    step('ci-try', cluster({ namespaces: NS, kubectl: [CI] }), [
      {
        id: 'deployer',
        prompt: bi('Дайте ServiceAccount `shop/ci` права читать, создавать и обновлять Deployment в `shop` (глаголы `get`, `list`, `create`, `update`, `patch`) — и ничего сверх этого.', 'Give the ServiceAccount `shop/ci` the permissions to read, create and update Deployments in `shop` (the verbs `get`, `list`, `create`, `update`, `patch`), and nothing beyond that.'),
        check: {
          when: (f) => ['get', 'list', 'create', 'update', 'patch'].every((v) => may(f, sa('shop', 'ci'), v, 'deployments', 'shop')) && !may(f, sa('shop', 'ci'), 'delete', 'deployments', 'shop') && !may(f, sa('shop', 'ci'), 'get', 'secrets', 'shop') && !may(f, sa('shop', 'ci'), 'create', 'deployments', 'blog'),
          fail: [
            { if: (f) => may(f, sa('shop', 'ci'), 'delete', 'deployments', 'shop'), say: bi('Конвейер может удалять Deployment, а это ему не нужно. Скорее всего, выдана роль `edit` или в роли есть глагол `delete`.', 'The pipeline may delete Deployments, which it does not need. Most likely the role `edit` was given, or the role has the verb `delete`.') },
            { if: (f) => may(f, sa('shop', 'ci'), 'create', 'deployments', 'blog'), say: bi('Конвейер получил права и в других пространствах имён: роль выдана на весь кластер. Нужна привязка в `shop`.', 'The pipeline got permissions in other namespaces too: the role is given for the whole cluster. A binding in `shop` is needed.') },
          ],
        },
        chips: 'kubectl -n shop create role deployer --verb=get,list,create,update,patch --resource=deployments; kubectl -n shop create rolebinding ci-deployer --role=deployer --serviceaccount=shop:ci',
        hints: { H1: bi('Субъект-ServiceAccount в `kubectl create rolebinding` задают флагом `--serviceaccount=ПРОСТРАНСТВО:ИМЯ`.', 'A ServiceAccount subject in `kubectl create rolebinding` is given with `--serviceaccount=NAMESPACE:NAME`.') },
        concepts: ['deep.role', 'deep.role-binding', 'deep.service-account'],
      },
    ]),
    text(
      'escalation',
      'Остался один вопрос. Тимлиду удобно разрешить самому создавать роли и привязки в своём пространстве имён, чтобы не ходить за каждой мелочью к администратору. Но тогда он мог бы создать роль с любыми правами и выдать её себе. Поэтому в RBAC есть [[deep.rbac-escalation|защита от повышения прав]]: создать роль можно только с теми разрешениями, которые у вас уже есть, и привязать можно только такую роль. Сервер сверяет каждое правило новой роли с вашими правами и называет в отказе то правило, которого у вас нет. Обойти защиту можно только глаголами `escalate` и `bind`, и выдают их с осторожностью.',
      'One question is left. It is handy to let a team lead create roles and bindings in their own namespace, so they need not go to the administrator for every trifle. But then they could create a role with any permissions and give it to themselves. That is why RBAC has [[deep.rbac-escalation|escalation prevention]]: you may create a role only with allowances you already hold, and bind only such a role. The server compares every rule of the new role with your permissions and names, in the refusal, the rule you lack. Only the verbs `escalate` and `bind` get around the protection, and they are given out with care.',
    ),
    step('escalate-try', cluster({ namespaces: NS, kubectl: [CI, 'kubectl -n shop create role pod-reader --verb=get,list,watch --resource=pods', 'kubectl -n shop create rolebinding alice-reads --role=pod-reader --user=alice', 'kubectl -n shop create role role-admin --verb=create,get,list --resource=roles,rolebindings', 'kubectl -n shop create rolebinding alice-roles --role=role-admin --user=alice'] }), [
      {
        id: 'deny',
        prompt: bi('Alice может читать поды и создавать роли в `shop`. От её имени попробуйте создать в `shop` роль `deleter`, которая разрешает удалять поды, и прочитайте, какое правило назвал сервер.', 'alice may read pods and create roles in `shop`. As alice, try to create in `shop` the role `deleter` that allows deleting pods, and read which rule the server named.'),
        check: { stdout: /is attempting to grant RBAC permissions not currently held:\s*\{APIGroups:\[""\], Resources:\["pods"\], Verbs:\["delete"\]\}/ },
        chips: 'kubectl -n shop create role deleter --verb=delete --resource=pods --as=alice',
        concepts: ['deep.rbac-escalation'],
      },
      {
        id: 'allowed',
        prompt: bi('От имени alice создайте в `shop` роль `reader2`, которая разрешает только `get` над подами: такое право у неё есть, и сервер должен согласиться.', 'As alice, create in `shop` the role `reader2` that allows only `get` on pods: she holds that right, and the server must agree.'),
        check: { when: "k8s.objects[kind=Role][metadata.name=reader2]#=1" },
        chips: 'kubectl -n shop create role reader2 --verb=get --resource=pods --as=alice',
        concepts: ['deep.rbac-escalation'],
      },
    ]),
    quiz('check', 'deep.q.m07-clusterrole-rb', 'deep.q.m07-oidc-prefix'),
    summary(
      'RBAC отвечает на вопрос «можно ли» по спискам разрешений: Role и ClusterRole перечисляют глаголы над ресурсами, RoleBinding выдаёт роль в одном пространстве имён, ClusterRoleBinding — во всём кластере. Запретов нет, разрешения складываются. `kubectl auth can-i` задаёт тот же вопрос авторизатору без риска, а защита от повышения прав не даёт выдать то, чего нет у вас. Запрос, отправитель которого узнан, а права проверены, идёт дальше, к правилам допуска, которые смотрят уже на сам объект; о них следующий урок.',
      'RBAC answers “may I” from lists of allowances: a Role and a ClusterRole list verbs on resources, a RoleBinding gives a role in one namespace, a ClusterRoleBinding in the whole cluster. There are no denials, allowances add up. `kubectl auth can-i` asks the authorizer the same question without risk, and escalation prevention keeps you from handing out what you do not hold. A recognised and permitted request goes on to the admission rules, which look at the object itself; they are the topic of the next lesson.',
    ),
  ],
};
