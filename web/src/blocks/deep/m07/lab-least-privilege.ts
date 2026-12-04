// Practice lesson of module 7: rights from a written request, no more and no
// less (see lab-common.ts).

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { lab } from './lab-common';
import { cluster, may, obj, sa, step, text } from './shared';

const DEPLOY = sa('shop', 'deploy');
/** The pipeline's rights, exactly: what it must and must not be able to do. */
export const pipelineExact = (f: Facts | undefined): boolean =>
  ['get', 'list', 'create', 'update', 'patch'].every((v) => may(f, DEPLOY, v, 'deployments', 'shop')) &&
  ['get', 'list'].every((v) => may(f, DEPLOY, v, 'pods', 'shop')) &&
  !may(f, DEPLOY, 'delete', 'deployments', 'shop') && !may(f, DEPLOY, 'delete', 'pods', 'shop') &&
  !may(f, DEPLOY, 'get', 'secrets', 'shop') && !may(f, DEPLOY, 'create', 'deployments', 'blog');
const oncallOk = (f: Facts | undefined) => ['shop', 'blog'].every((ns) => may(f, 'dave', 'list', 'pods', ns, ['oncall'])) && !may(f, 'dave', 'list', 'pods', 'kube-system', ['oncall']) && !may(f, 'dave', 'get', 'secrets', 'shop', ['oncall']);

export const labLeastPrivilege = lab('deep.m07.lab-least-privilege', ['Лабораторная: права по заявке, ни больше ни меньше', 'Lab: exactly the permissions requested'], 25, ['deep.rbac', 'deep.role', 'deep.role-binding', 'deep.can-i', 'deep.service-account', 'deep.sa-token'], ['authorization', 'Что вам можно: роли и привязки RBAC', 'What you are allowed to do: RBAC roles and bindings'], [
  text(
    'situation',
    'В трекере две заявки. Команда магазина просит учётную запись для конвейера выкладки: он должен читать, создавать и обновлять Deployment в `shop` и смотреть список подов там же, чтобы дождаться выкладки, но не удалять ничего и не читать Secret. Дежурные из группы `oncall` просят смотреть на пространства имён `shop` и `blog`, но не на системные. Выдайте то, что просят, и ничего сверх этого: каждое лишнее право проверка найдёт.',
    'The tracker has two requests. The shop team asks for an account for its deployment pipeline: it must read, create and update Deployments in `shop` and see the list of pods there to wait for a rollout, but delete nothing and read no Secrets. The on-call engineers of the group `oncall` ask to look at the namespaces `shop` and `blog`, but not at the system ones. Give exactly what is asked: the check will find every extra permission.',
    'hook',
  ),
  step('lab', cluster({ namespaces: ['shop', 'blog'], kubectl: ['kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true'] }), [
    {
      id: 'account',
      prompt: bi('В `shop` есть ServiceAccount `deploy` для конвейера.', 'There is a ServiceAccount `deploy` for the pipeline in `shop`.'),
      check: { when: (f) => !!obj(f, 'ServiceAccount', 'deploy', 'shop') },
      hints: { H1: bi('Учётную запись программы создаёт `kubectl create serviceaccount` в нужном пространстве имён.', 'A program’s account is created with `kubectl create serviceaccount` in the right namespace.') },
      concepts: ['deep.service-account'],
    },
    {
      id: 'pipeline',
      prompt: bi('Конвейер может читать, создавать и обновлять Deployment и читать поды в `shop`, и больше ничего: ни удалять, ни читать Secret, ни работать в других пространствах имён.', 'The pipeline may read, create and update Deployments and read pods in `shop`, and nothing more: no deleting, no reading Secrets, no work in other namespaces.'),
      check: {
        when: pipelineExact,
        fail: [
          { if: (f) => may(f, DEPLOY, 'delete', 'deployments', 'shop') || may(f, DEPLOY, 'delete', 'pods', 'shop'), say: bi('Конвейер может удалять. Скорее всего, выдана роль `edit` или в роли есть глагол `delete`; напишите свою роль с нужными глаголами.', 'The pipeline may delete. Most likely the role `edit` was given or the role has the verb `delete`; write your own role with the needed verbs.') },
          { if: (f) => may(f, DEPLOY, 'create', 'deployments', 'blog'), say: bi('Права действуют не только в `shop`: роль выдана на весь кластер. Привязка нужна в `shop`.', 'The permissions act beyond `shop`: the role is given for the whole cluster. The binding belongs in `shop`.') },
          { if: (f) => !may(f, DEPLOY, 'list', 'pods', 'shop'), say: bi('Конвейер не видит поды и не дождётся выкладки. Добавьте в роль правило `get` и `list` над `pods` в основной группе.', 'The pipeline cannot see pods and cannot wait for its rollout. Add to the role a rule with `get` and `list` on `pods` in the core group.') },
        ],
      },
      chips: 'kubectl auth can-i --list -n shop --as=system:serviceaccount:shop:deploy',
      hints: {
        H1: bi('`kubectl create role` даёт одинаковые глаголы всем ресурсам из `--resource`, а глаголы здесь разные. Удобнее завести две роли или написать одну роль файлом с двумя правилами.', '`kubectl create role` gives the same verbs to every resource in `--resource`, and the verbs differ here. It is easier to make two roles or write one role as a file with two rules.'),
        H2: bi('Например, роль `deployer` с глаголами `get,list,create,update,patch` на `deployments` и роль `pod-viewer` с `get,list` на `pods`, обе выданные `deploy` привязками RoleBinding в `shop`.', 'For example, the role `deployer` with `get,list,create,update,patch` on `deployments` and the role `pod-viewer` with `get,list` on `pods`, both given to `deploy` by RoleBindings in `shop`.'),
        H3: bi('Проверить себя можно вопросами `kubectl auth can-i … --as=system:serviceaccount:shop:deploy` и списком `kubectl auth can-i --list -n shop --as=system:serviceaccount:shop:deploy`.', 'Check yourself with `kubectl auth can-i … --as=system:serviceaccount:shop:deploy` and the list `kubectl auth can-i --list -n shop --as=system:serviceaccount:shop:deploy`.'),
      },
      concepts: ['deep.role', 'deep.role-binding', 'deep.can-i'],
    },
    {
      id: 'oncall',
      prompt: bi('Группа `oncall` видит всё, кроме Secret, в `shop` и `blog`, а в системных пространствах имён не видит ничего.', 'The group `oncall` sees everything except Secrets in `shop` and `blog`, and nothing in the system namespaces.'),
      check: {
        when: oncallOk,
        fail: [{ if: (f) => may(f, 'dave', 'list', 'pods', 'kube-system', ['oncall']), say: bi('Дежурные видят `kube-system`: роль выдана через ClusterRoleBinding. Выдайте ClusterRole `view` двумя RoleBinding, в `shop` и в `blog`.', 'The on-call group sees `kube-system`: the role is given through a ClusterRoleBinding. Give the ClusterRole `view` with two RoleBindings, in `shop` and in `blog`.') }],
      },
      chips: 'kubectl auth can-i --list -n blog --as=someone --as-group=oncall',
      hints: {
        H1: bi('Готовая роль «смотреть всё, кроме Secret» в кластере уже есть, и выдать её можно в одном пространстве имён.', 'A ready role “see everything except Secrets” already exists in the cluster, and it can be given in one namespace.'),
        H2: bi('Нужны две привязки RoleBinding, по одной в `shop` и `blog`, на ClusterRole `view` для группы `oncall`: `kubectl -n shop create rolebinding oncall-view --clusterrole=view --group=oncall` и та же команда с `-n blog`.', 'Two RoleBindings are needed, one in `shop` and one in `blog`, giving the ClusterRole `view` to the group `oncall`: `kubectl -n shop create rolebinding oncall-view --clusterrole=view --group=oncall` and the same command with `-n blog`.'),
      },
      concepts: ['deep.role-binding'],
    },
    {
      id: 'token',
      prompt: bi('Конвейер входит в кластер `tls` со своим токеном: в kubeconfig есть контекст `deploy`, и через него `kubectl auth whoami` называет `system:serviceaccount:shop:deploy`.', 'The pipeline signs in to the cluster `tls` with its own token: kubeconfig has the context `deploy`, and through it `kubectl auth whoami` names `system:serviceaccount:shop:deploy`.'),
      check: { stdout: /Username\s+system:serviceaccount:shop:deploy[\s\S]*credential-id\s+\[JTI=/ },
      chips: 'kubectl --context=deploy auth whoami',
      hints: {
        H1: bi('Токен для учётной записи выписывает `kubectl create token`, а пользователя и контекст в kubeconfig заводят команды `kubectl config set-credentials` и `kubectl config set-context`, как в уроке о ServiceAccount.', '`kubectl create token` issues a token for the account, and `kubectl config set-credentials` and `kubectl config set-context` add the user and the context to kubeconfig, as in the lesson on ServiceAccounts.'),
        H2: bi('`kubectl config set-credentials deploy --token=$(kubectl -n shop create token deploy)`, затем `kubectl config set-context deploy --cluster=tls --user=deploy --namespace=shop`.', '`kubectl config set-credentials deploy --token=$(kubectl -n shop create token deploy)`, then `kubectl config set-context deploy --cluster=tls --user=deploy --namespace=shop`.'),
      },
      concepts: ['deep.sa-token'],
    },
  ]),
  text(
    'after',
    'Встроенные роли удобны, но выдают больше, чем просят: `edit` позволила бы конвейеру удалять Deployment и читать Secret. Поэтому программам пишут свои роли под задачу, а людям выдают встроенные `view` и `edit` отдельными RoleBinding в тех пространствах имён, где они нужны. Проверять результат удобнее всего списком `kubectl auth can-i --list` от имени получателя: в нём видно и то, что выдали, и то, что выдали лишнего.',
    'Built-in roles are handy but give more than was asked: `edit` would let the pipeline delete Deployments and read Secrets. That is why programs get their own roles for the job, while people get the built-in `view` and `edit` through separate RoleBindings in the namespaces where they need them. The handiest check is the list `kubectl auth can-i --list` as the receiver: it shows what was given and what was given in excess.',
    'review',
  ),
]);
