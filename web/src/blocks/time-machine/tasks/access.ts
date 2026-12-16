// Task "access": let a new developer manage applications in one namespace
// and nothing else. From an API server that checks no permissions (v0.4)
// to ABAC policy files, RBAC objects and short-lived tokens of a service
// account (v1.24). The recorded errors come from the native drivers of
// v1.7 and v1.16 (AUTHORING.md).

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const KB = (tag: string, path: string) => `${K}/blob/${tag}/${path}`;
const CL = (minor: number) => `${K}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
const W = (branch: string, path: string) => `https://github.com/kubernetes/website/blob/${branch}/${path}`;

const tokens: TaskFile = { name: 'tokens.csv', body: 'admin-token-31337,admin,1\ndev-token-4242,dev,2\n' };

const policy = (v10: boolean): TaskFile => ({
  name: 'policy.jsonl',
  body: v10
    ? '{"user":"admin"}\n{"user":"dev","namespace":"dev"}\n{"user":"dev","resource":"namespaces","readonly":true}\n'
    : '{"user":"admin"}\n{"user":"dev","namespace":"dev"}\n{"user":"dev","kind":"namespaces","readonly":true}\n',
});

const rbacAlpha: TaskFile = {
  name: 'rbac.yaml',
  body: `apiVersion: rbac.authorization.k8s.io/v1alpha1
kind: Role
metadata:
  name: dev-edit
  namespace: dev
rules:
- apiGroups: ["", "extensions"]
  resources: ["pods", "services", "deployments", "replicasets"]
  verbs: ["get", "list", "watch", "create", "update", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1alpha1
kind: RoleBinding
metadata:
  name: dev-edit
  namespace: dev
subjects:
- kind: User
  name: dev
roleRef:
  kind: Role
  name: dev-edit
  namespace: dev
`,
};

const binding = (apiVersion: string): TaskFile => ({
  name: 'rbac.yaml',
  body: `apiVersion: ${apiVersion}
kind: RoleBinding
metadata:
  name: dev-edit
  namespace: dev
subjects:
- kind: User
  name: dev
  apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: ClusterRole
  name: edit
  apiGroup: rbac.authorization.k8s.io
`,
});

const policyGoals = (field: string): Goal[] => [
  { id: 'policy', text: bi(`В политике есть строка, которая ограничивает пользователя dev пространством имён dev.`, `The policy has a line that limits user dev to namespace dev.`), check: { type: 'output', cmd: 'cat ~/policy.jsonl', matches: '"user":"dev","namespace":"dev"' } },
  { id: 'read', text: bi(`Пользователь dev может читать список пространств имён (поле ${field}).`, `User dev can read the list of namespaces (the ${field} field).`), check: { type: 'output', cmd: 'cat ~/policy.jsonl', matches: `"${field}":"namespaces","readonly":true` } },
];

const bindingGoals: Goal[] = [
  { id: 'binding', text: bi('В пространстве имён dev есть RoleBinding dev-edit.', 'Namespace dev has a RoleBinding dev-edit.'), check: { type: 'exists', kind: 'RoleBinding', name: 'dev-edit', namespace: 'dev' } },
  { id: 'role', text: bi('Привязка выдаёт пользователю dev встроенную роль edit.', 'The binding grants user dev the built-in role edit.'), check: { type: 'field', kind: 'RoleBinding', name: 'dev-edit', namespace: 'dev', path: 'roleRef.name', equals: 'edit' } },
];

const canIGoals: Goal[] = [
  { id: 'allowed', text: bi('kubectl auth can-i отвечает, что dev может создавать Deployment в dev.', 'kubectl auth can-i answers that dev may create Deployments in dev.'), check: { type: 'output', cmd: 'kubectl auth can-i create deployments --namespace=dev --as=dev', matches: '^yes' } },
  { id: 'denied', text: bi('В пространстве имён default пользователю dev то же действие запрещено.', 'In namespace default the same action is denied to dev.'), check: { type: 'output', cmd: 'kubectl auth can-i create deployments --namespace=default --as=dev', matches: '^no' } },
];

const nsCmd = { cmd: 'kubectl create namespace dev', note: bi('создаёт пространство имён dev', 'creates namespace dev') };
const canICmds = [
  { cmd: 'kubectl auth can-i create deployments --namespace=dev --as=dev', goal: 'allowed', note: bi('спрашивает API-сервер, разрешено ли это действие пользователю dev', 'asks the API server whether user dev may do this') },
  { cmd: 'kubectl auth can-i create deployments --namespace=default --as=dev', goal: 'denied', note: bi('то же действие в чужом пространстве имён', 'the same action in another namespace') },
];

export const ACCESS: Task = {
  id: 'access',
  title: bi('Дать разработчику доступ только к своему пространству имён', 'Give a developer access to one namespace only'),
  situation: bi(
    'В команду пришёл разработчик, которому нужно выкладывать и перезапускать приложения в пространстве имён dev. Остальные пространства имён и узлы кластера он трогать не должен, а доступ, выданный ему, должно быть легко проверить и отозвать.',
    'A developer has joined the team and needs to deploy and restart applications in namespace dev. They must not touch the other namespaces or the cluster’s nodes, and the access they get should be easy to check and revoke.',
  ),
  features: ['abac', 'rbac', 'bound-service-account-tokens', 'legacy-sa-token-reduction', 'token-request-api'],
  stops: [
    {
      version: 'v0.4',
      title: bi('Токены есть, проверки прав нет', 'Tokens, but no permission checks'),
      explain: bi(
        'API-сервер v0.4 умеет узнавать клиента по токену из файла, который задаёт флаг --token_auth_file: каждая строка файла содержит токен, имя пользователя и его номер. Но что этому пользователю можно, сервер не проверяет: любой клиент с действующим токеном может всё, а запрос без токена на незащищённый порт тоже проходит. Поэтому ограничить разработчика одним пространством имён в v0.4 нельзя, и песочница этой версии выполняет любой запрос.',
        'The v0.4 API server can recognise a client by a token from the file given in the --token_auth_file flag: each line holds a token, a user name and a user id. But the server does not check what that user may do: any client with a valid token can do everything, and a request without a token on the insecure port also goes through. So in v0.4 a developer cannot be limited to one namespace, and the sandbox of this version carries out any request.',
      ),
      files: [tokens],
      commands: [
        { cmd: 'cat ~/tokens.csv', note: bi('показывает файл токенов: токен, имя пользователя, номер', 'shows the token file: token, user name, id') },
        { cmd: 'kubecfg list pods', goal: 'open', note: bi('читает список подов без всяких прав', 'reads the list of pods without any permissions') },
      ],
      goals: [
        { id: 'open', text: bi('Список подов читается без проверки прав.', 'The list of pods is read without a permission check.'), check: { type: 'exit', cmd: 'kubecfg list pods', code: 0 } },
      ],
      easier: bi(
        'По сравнению с открытым API-сервером файл токенов хотя бы говорит, кто обращается к кластеру.',
        'Compared with an open API server, the token file at least tells who talks to the cluster.',
      ),
      docs: [
        { label: bi('Флаги API-сервера v0.4', 'The v0.4 API server flags'), url: KB('v0.4', 'cmd/apiserver/apiserver.go') },
      ],
    },
    {
      version: 'v0.5',
      title: bi('Политика ABAC в файле', 'An ABAC policy in a file'),
      explain: bi(
        'В v0.5 появилась проверка прав: флаг --authorization_mode=ABAC включает её, а флаг --authorization_policy_file указывает файл политики, где каждая строка в формате JSON разрешает пользователю действия. Строка {"user":"dev","namespace":"dev"} разрешает разработчику всё в пространстве имён dev, а строка с полями kind и readonly разрешает ему только читать список пространств имён. Политика читается при запуске, поэтому новая строка начинает действовать после перезапуска API-сервера. Песочница запускает API-сервер без этих флагов, так что здесь можно прочитать политику, но не проверить её в действии.',
        'v0.5 added permission checks: the --authorization_mode=ABAC flag turns them on, and the --authorization_policy_file flag names a policy file in which each JSON line grants a user some actions. The line {"user":"dev","namespace":"dev"} lets the developer do anything in namespace dev, and a line with the kind and readonly fields lets them only read the list of namespaces. The policy is read at start-up, so a new line takes effect after the API server restarts. The sandbox starts the API server without these flags, so here you can read the policy but not see it enforced.',
      ),
      files: [tokens, policy(false)],
      commands: [
        { cmd: 'cat ~/policy.jsonl', goal: 'policy', note: bi('показывает файл политики, по строке на правило', 'shows the policy file, one rule per line') },
        { cmd: 'cat ~/tokens.csv', note: bi('показывает, по каким токенам сервер узнаёт пользователей', 'shows the tokens by which the server recognises users') },
      ],
      goals: policyGoals('kind'),
      easier: bi(
        'Разработчика наконец можно ограничить одним пространством имён, а не давать ему доступ ко всему кластеру.',
        'A developer can at last be limited to one namespace instead of getting access to the whole cluster.',
      ),
      docs: [
        { label: bi('Авторизация в документации v0.5', 'Authorization in the v0.5 docs'), url: KB('v0.5', 'docs/authorization.md') },
        { label: bi('Формат политики ABAC в v0.5', 'The v0.5 ABAC policy format'), url: KB('v0.5', 'pkg/auth/authorizer/abac/abac.go') },
      ],
    },
    {
      version: 'v1.0',
      title: bi('ABAC: поле resource и группы пользователей', 'ABAC: the resource field and user groups'),
      explain: bi(
        'В v1.0 вид объекта в строке политики называется полем resource вместо kind, а новое поле group выдаёт права сразу всем пользователям группы. Флаги API-сервера пишутся через дефис, --authorization-mode=ABAC и --authorization-policy-file, как и с v0.17. Изменение политики по-прежнему требует перезапуска API-сервера, а песочница по-прежнему запускает его без этих флагов.',
        'In v1.0 a policy line names the object type in a resource field instead of kind, and the new group field grants permissions to every user of a group at once. The API server flags are hyphenated, --authorization-mode=ABAC and --authorization-policy-file, as they have been since v0.17. Changing the policy still requires restarting the API server, and the sandbox still starts it without these flags.',
      ),
      files: [tokens, policy(true)],
      commands: [
        { cmd: 'cat ~/policy.jsonl', goal: 'policy', note: bi('показывает политику в формате v1.0', 'shows the policy in the v1.0 format') },
      ],
      goals: policyGoals('resource'),
      easier: bi(
        'Права можно выдать группе, и новому разработчику достаточно попасть в группу, а не получить свою строку в политике.',
        'Permissions can be granted to a group, so a new developer only needs to join the group instead of getting a line of their own.',
      ),
      docs: [
        { label: bi('Формат политики ABAC в v1.0', 'The v1.0 ABAC policy format'), url: KB('v1.0.0', 'pkg/auth/authorizer/abac/abac.go') },
        { label: bi('Флаги API-сервера v1.0', 'The v1.0 API server flags'), url: KB('v1.0.0', 'cmd/kube-apiserver/app/server.go') },
      ],
    },
    {
      version: 'v1.3',
      title: bi('RBAC в альфа-версии: роли как объекты API', 'RBAC in alpha: roles as API objects'),
      explain: bi(
        'В v1.3 появился RBAC в группе rbac.authorization.k8s.io/v1alpha1: правила хранятся объектами Role, а объект RoleBinding выдаёт роль пользователю в одном пространстве имён. Права меняются командой kubectl, без перезапуска API-сервера. Встроенных ролей ещё нет, поэтому роль dev-edit со списком ресурсов и действий описывают сами. Режим включают флаги --authorization-mode=RBAC и --runtime-config=rbac.authorization.k8s.io/v1alpha1, без которых сборки v1.3 нет в песочнице.',
        'v1.3 added RBAC in the rbac.authorization.k8s.io/v1alpha1 group: rules are stored as Role objects, and a RoleBinding object grants a role to a user in one namespace. Permissions change with kubectl, without restarting the API server. There are no built-in roles yet, so the role dev-edit with its resources and verbs is written by hand. The mode is turned on by the --authorization-mode=RBAC and --runtime-config=rbac.authorization.k8s.io/v1alpha1 flags; the sandbox has no v1.3 build started with them.',
      ),
      files: [rbacAlpha],
      commands: [
        { ...nsCmd, goal: 'role' },
        { cmd: 'kubectl create -f ~/rbac.yaml', goal: 'role', note: bi('создаёт роль и привязку', 'creates the role and the binding') },
        { cmd: 'kubectl get roles,rolebindings --namespace=dev', note: bi('показывает роли и привязки пространства имён', 'lists the namespace’s roles and bindings') },
      ],
      goals: [
        { id: 'role', text: bi('В пространстве имён dev есть Role dev-edit.', 'Namespace dev has a Role dev-edit.'), check: { type: 'exists', kind: 'Role', name: 'dev-edit', namespace: 'dev' } },
        { id: 'binding', text: bi('RoleBinding dev-edit выдаёт эту роль пользователю dev.', 'The RoleBinding dev-edit grants the role to user dev.'), check: { type: 'exists', kind: 'RoleBinding', name: 'dev-edit', namespace: 'dev' } },
      ],
      easier: bi(
        'Права хранятся в API, как и остальные объекты: их видно командой kubectl get, а изменение начинает действовать без перезапуска API-сервера.',
        'Permissions are stored in the API like other objects: kubectl get shows them, and a change takes effect without restarting the API server.',
      ),
      docs: [
        { label: bi('Авторизация в документации v1.3', 'Authorization in the v1.3 docs'), url: KB('v1.3.0', 'docs/admin/authorization.md') },
        { label: bi('Типы RBAC v1alpha1 в v1.3', 'The v1.3 RBAC v1alpha1 types'), url: KB('v1.3.0', 'pkg/apis/rbac/v1alpha1/types.go') },
      ],
    },
    {
      version: 'v1.6',
      title: bi('RBAC в бета-версии и встроенная роль edit', 'RBAC in beta and the built-in role edit'),
      explain: bi(
        'В v1.6 RBAC перешёл в бета-версию rbac.authorization.k8s.io/v1beta1, а API-сервер при запуске создаёт встроенные роли кластера, среди них edit: она разрешает менять почти все объекты приложения, но не права доступа. Поэтому свою роль писать не нужно: команда kubectl create rolebinding выдаёт роль edit пользователю dev в пространстве имён dev одной строкой.',
        'In v1.6 RBAC moved to beta, rbac.authorization.k8s.io/v1beta1, and the API server creates built-in cluster roles at start-up, edit among them: it allows changing almost every object of an application but not permissions. So no role of your own is needed: kubectl create rolebinding grants edit to user dev in namespace dev in one line.',
      ),
      files: [binding('rbac.authorization.k8s.io/v1beta1')],
      commands: [
        { ...nsCmd, goal: 'binding' },
        { cmd: 'kubectl create rolebinding dev-edit --clusterrole=edit --user=dev --namespace=dev', goal: 'binding', note: bi('выдаёт встроенную роль edit пользователю dev в dev', 'grants the built-in role edit to user dev in dev') },
        { cmd: 'kubectl get rolebindings --namespace=dev', note: bi('показывает привязки пространства имён', 'lists the namespace’s bindings') },
      ],
      goals: bindingGoals,
      easier: bi(
        'Не нужно перечислять ресурсы и действия: встроенная роль edit уже описывает права разработчика приложений.',
        'There is no need to list resources and verbs: the built-in role edit already describes an application developer’s permissions.',
      ),
      docs: [
        { label: bi('RBAC в документации v1.6', 'RBAC in the v1.6 docs'), url: W('release-1.6', 'docs/admin/authorization/rbac.md') },
        { label: bi('Список изменений v1.6', 'The v1.6 changelog'), url: CL(6) },
      ],
    },
    {
      version: 'v1.8',
      title: bi('Стабильный RBAC и проверка kubectl auth can-i', 'Stable RBAC and the kubectl auth can-i check'),
      explain: bi(
        'В v1.8 RBAC стал стабильным в группе rbac.authorization.k8s.io/v1, и манифест привязки меняет только apiVersion. Проверить результат помогает команда kubectl auth can-i, появившаяся в v1.6: с флагом --as она спрашивает API-сервер, разрешено ли действие другому пользователю, и отвечает yes или no.',
        'In v1.8 RBAC became stable in the rbac.authorization.k8s.io/v1 group, and only apiVersion changes in the binding’s manifest. The kubectl auth can-i command, added in v1.6, checks the result: with the --as flag it asks the API server whether another user may perform an action and answers yes or no.',
      ),
      files: [binding('rbac.authorization.k8s.io/v1')],
      commands: [
        { ...nsCmd, goal: 'binding' },
        { cmd: 'kubectl create -f ~/rbac.yaml', goal: 'binding', note: bi('создаёт привязку из манифеста', 'creates the binding from the manifest') },
        ...canICmds,
      ],
      goals: [...bindingGoals, ...canIGoals],
      failsBefore: {
        version: 'v1.7',
        cmd: 'kubectl create -f ~/rbac.yaml',
        expect: 'no kind "RoleBinding" is registered for version "rbac\\.authorization\\.k8s\\.io/v1"',
        explain: bi(
          'В v1.7 RBAC есть только в версиях v1alpha1 и v1beta1, поэтому API-сервер отвечает, что не знает объекта RoleBinding в версии v1, и ничего не создаёт.',
          'In v1.7 RBAC exists only as v1alpha1 and v1beta1, so the API server answers that it does not know a RoleBinding in version v1 and creates nothing.',
        ),
      },
      easier: bi(
        'Манифест привязки больше не меняется от версии к версии, а выданные права проверяются командой, без попыток выполнить действие от имени разработчика.',
        'The binding’s manifest no longer changes between versions, and the granted permissions are checked with a command instead of trying the action as the developer.',
      ),
      docs: [
        { label: bi('RBAC в документации v1.8', 'RBAC in the v1.8 docs'), url: W('release-1.8', 'docs/admin/authorization/rbac.md') },
        { label: bi('Список изменений v1.8', 'The v1.8 changelog'), url: CL(8) },
      ],
    },
    {
      version: 'v1.24',
      title: bi('Временный токен вместо вечного Secret', 'A short-lived token instead of a permanent Secret'),
      explain: bi(
        'Скрипту разработчика, который выкладывает приложение, нужен не пользователь, а сервисная учётная запись (ServiceAccount). До v1.24 для каждой такой записи создавался Secret с бессрочным токеном, который годами лежал в кластере и не отзывался. С v1.24 такой Secret не создаётся, а команда kubectl create token выдаёт токен с ограниченным сроком, по умолчанию на час; в v1.26 эта настройка стала стабильной.',
        'The developer’s deployment script needs a service account (ServiceAccount) rather than a user. Before v1.24 every service account got a Secret with a token that never expired, stayed in the cluster for years and could not be revoked. From v1.24 that Secret is no longer created, and kubectl create token issues a token with a limited lifetime, one hour by default; the setting became stable in v1.26.',
      ),
      files: [],
      commands: [
        { ...nsCmd, goal: 'account' },
        { cmd: 'kubectl create serviceaccount dev --namespace=dev', goal: 'account', note: bi('создаёт сервисную учётную запись dev', 'creates the service account dev') },
        { cmd: 'kubectl create rolebinding dev-edit --clusterrole=edit --serviceaccount=dev:dev --namespace=dev', goal: 'binding', note: bi('выдаёт ей роль edit в пространстве имён dev', 'grants it the role edit in namespace dev') },
        { cmd: 'kubectl create token dev --namespace=dev', goal: 'token', note: bi('выдаёт временный токен этой учётной записи', 'issues a short-lived token for the account') },
        { cmd: 'kubectl get secrets --namespace=dev', goal: 'nosecret', note: bi('показывает, что Secret с вечным токеном не появился', 'shows that no Secret with a permanent token appeared') },
      ],
      goals: [
        { id: 'account', text: bi('В пространстве имён dev есть ServiceAccount dev.', 'Namespace dev has a ServiceAccount dev.'), check: { type: 'exists', kind: 'ServiceAccount', name: 'dev', namespace: 'dev' } },
        bindingGoals[0],
        { id: 'token', text: bi('kubectl create token выдаёт токен в формате JWT.', 'kubectl create token issues a JWT token.'), check: { type: 'output', cmd: 'kubectl create token dev --namespace=dev', matches: '^eyJ' } },
        { id: 'nosecret', text: bi('В пространстве имён dev нет Secret с токеном.', 'Namespace dev has no Secret with a token.'), check: { type: 'output', cmd: 'kubectl get secrets --namespace=dev', matches: 'No resources found' } },
      ],
      failsBefore: {
        version: 'v1.16',
        cmd: 'kubectl create token dev --namespace=dev',
        expect: 'unknown command "token',
        explain: bi(
          'В v1.16 у kubectl create нет подкоманды token: временный токен тогда получали только через API TokenRequest, а скрипты брали вечный токен из Secret учётной записи.',
          'In v1.16 kubectl create has no token subcommand: a short-lived token could then be obtained only through the TokenRequest API, and scripts took the permanent token from the account’s Secret.',
        ),
      },
      easier: bi(
        'Утёкший токен перестаёт работать сам через час, и в кластере не остаётся вечных токенов, которые никто не отзывает.',
        'A leaked token stops working on its own after an hour, and the cluster keeps no permanent tokens that nobody revokes.',
      ),
      docs: [
        { label: bi('Сервисные учётные записи в документации v1.24', 'Service accounts in the v1.24 docs'), url: W('release-1.24', 'content/en/docs/reference/access-authn-authz/service-accounts-admin.md') },
        { label: bi('Список изменений v1.24', 'The v1.24 changelog'), url: CL(24) },
      ],
    },
  ],
};
