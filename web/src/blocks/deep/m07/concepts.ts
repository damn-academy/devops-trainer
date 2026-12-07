// Concepts of module 7 «Доступ, идентичность и admission». The card text is
// the first paragraph of the entity in
// ~/projects/damn-academy/deep/module-07/entities.ru.md (exported from here).

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M07_CONCEPTS: Concept[] = [
  // ── who you are ──
  c('deep.authn', 'deep.authentication', ['аутентификация', 'authentication'], [
    'Аутентификация — первый шаг каждого запроса к kube-apiserver: сервер выясняет, кто прислал запрос. Списка людей в Kubernetes нет. Сервер проверяет документ, который пришёл вместе с запросом: сертификат клиента, токен или токен внешнего поставщика учётных записей, и если документ подлинный, берёт из него имя и группы. Документ, который не прошёл проверку, получает ответ 401 Unauthorized. Запрос совсем без документа сервер по умолчанию принимает как анонимный, от имени `system:anonymous` в группе `system:unauthenticated`, и такой запрос обычно получает 403 Forbidden от проверки прав.',
    'Authentication is the first step of every request to kube-apiserver: the server finds out who sent the request. Kubernetes has no list of people. The server checks the document that came with the request, a client certificate, a token or a token of an external identity provider, and if the document is genuine, takes the name and the groups from it. A document that fails the check gets the answer 401 Unauthorized. A request with no document at all is accepted by default as an anonymous one, as `system:anonymous` in the group `system:unauthenticated`, and such a request usually gets 403 Forbidden from the permission check.',
  ]),
  c('deep.x509-client', 'deep.authentication', ['сертификат клиента', 'client certificate'], [
    'Сертификат клиента — документ X.509, подписанный удостоверяющим центром кластера. Поле CN (Common Name) сервер читает как имя пользователя, а каждое поле O (Organization) как группу. Сертификат получают через объект CertificateSigningRequest: клиент отправляет запрос на подпись со своим открытым ключом, администратор одобряет его командой `kubectl certificate approve`, и кластер выписывает сертификат. Отозвать отдельный сертификат Kubernetes не умеет, поэтому их выписывают на короткий срок.',
    'A client certificate is an X.509 document signed by the cluster’s certificate authority. The server reads the CN (Common Name) field as the user name and every O (Organization) field as a group. A certificate is obtained through a CertificateSigningRequest object: the client sends a signing request with its public key, an administrator approves it with `kubectl certificate approve`, and the cluster issues the certificate. Kubernetes cannot revoke a single certificate, so they are issued for a short time.',
  ]),
  c('deep.bearer-token', 'deep.authentication', ['токен в заголовке', 'bearer token'], [
    'Токен в заголовке (bearer token) — строка, которую клиент отправляет в каждом запросе в заголовке `Authorization: Bearer …`. Кто предъявил токен, тот и считается его владельцем, поэтому токен хранят как пароль. Самые частые токены в кластере — токены ServiceAccount; их выписывает и проверяет сам API-сервер. В kubeconfig токен записывают командой `kubectl config set-credentials ИМЯ --token=…`.',
    'A bearer token is a string the client sends with every request in the header `Authorization: Bearer …`. Whoever presents the token counts as its owner, so a token is kept like a password. The most common tokens in a cluster are ServiceAccount tokens; the API server itself issues and checks them. A token is written into kubeconfig with `kubectl config set-credentials NAME --token=…`.',
  ]),
  c('deep.oidc', 'deep.authentication', ['вход через OIDC', 'OIDC sign-in'], [
    'OIDC (OpenID Connect) — способ входа людей через внешнего поставщика учётных записей компании: Keycloak, Dex, Google, Entra ID. Человек входит у поставщика, получает подписанный им токен JWT и предъявляет его кластеру. API-сервер проверяет подпись по открытым ключам поставщика, издателя (`iss`), аудиторию (`aud`) и срок (`exp`), а имя и группы берёт из полей токена. Пароли и списки сотрудников остаются у поставщика.',
    'OIDC (OpenID Connect) is how people sign in through the company’s external identity provider: Keycloak, Dex, Google, Entra ID. A person signs in at the provider, gets a JWT signed by it and presents it to the cluster. The API server checks the signature with the provider’s public keys, the issuer (`iss`), the audience (`aud`) and the expiry (`exp`), and takes the name and the groups from the token’s claims. Passwords and staff lists stay with the provider.',
  ]),
  c('deep.authn-config', 'deep.authentication', ['AuthenticationConfiguration', 'AuthenticationConfiguration'], [
    'AuthenticationConfiguration — файл настроек kube-apiserver, который описывает доверенных поставщиков токенов JWT. Для каждого поставщика в нём указаны адрес издателя, ожидаемая аудитория, из какого поля токена брать имя и группы и какую приставку к ним добавить, а также дополнительные правила на языке CEL. Файл передают серверу флагом `--authentication-config`, и сервер перечитывает его без перезапуска.',
    'AuthenticationConfiguration is a kube-apiserver settings file that describes the trusted issuers of JWTs. For each issuer it gives the issuer URL, the expected audience, which claim supplies the name and the groups and which prefix to add to them, and extra rules in CEL. The file is passed to the server with the `--authentication-config` flag, and the server re-reads it without a restart.',
  ]),
  c('deep.impersonation', 'deep.authentication', ['действие от чужого имени', 'impersonation'], [
    'Действие от чужого имени (impersonation) — запрос, в котором один пользователь просит сервер считать его другим: `kubectl --as=alice --as-group=devs`. Сервер сначала проверяет, что настоящему отправителю разрешён глагол `impersonate`, а потом выполняет запрос с правами названного пользователя. Администраторы пользуются этим, чтобы проверить чужие права, не зная чужих паролей. В журнале аудита записаны оба имени.',
    'Impersonation is a request in which one user asks the server to treat them as another: `kubectl --as=alice --as-group=devs`. The server first checks that the real sender may use the verb `impersonate` and then runs the request with the named user’s permissions. Administrators use it to check someone else’s permissions without knowing their passwords. The audit log records both names.',
  ]),
  // ── service accounts ──
  c('deep.service-account', 'deep.service-accounts', ['ServiceAccount', 'ServiceAccount'], [
    'ServiceAccount — учётная запись программы внутри кластера: объект API в пространстве имён, например `shop/ci`. Людей Kubernetes не хранит, а программы хранит: под работает от имени ServiceAccount, контроллер и конвейер выкладки входят под своим. Для сервера такой пользователь называется `system:serviceaccount:shop:ci` и состоит в группах `system:serviceaccounts` и `system:serviceaccounts:shop`. В каждом пространстве имён кластер сам создаёт ServiceAccount `default`.',
    'A ServiceAccount is a program’s account inside the cluster: an API object in a namespace, such as `shop/ci`. Kubernetes does not store people, but it does store programs: a pod runs as a ServiceAccount, a controller and a deployment pipeline sign in as their own. To the server this user is called `system:serviceaccount:shop:ci` and belongs to the groups `system:serviceaccounts` and `system:serviceaccounts:shop`. The cluster creates a ServiceAccount `default` in every namespace by itself.',
  ]),
  c('deep.sa-token', 'deep.service-accounts', ['токен ServiceAccount', 'ServiceAccount token'], [
    'Токен ServiceAccount — токен JWT, который выписывает API-сервер по запросу TokenRequest (`kubectl create token`). В нём записаны имя и UID учётной записи, аудитория и срок действия, а подписан он ключом сервера. Под получает такой токен в файле `/var/run/secrets/kubernetes.io/serviceaccount/token`: kubelet кладёт его через проецируемый том `kube-api-access-…` и обновляет до истечения срока. Токен перестаёт действовать, когда истекает срок или удаляется его ServiceAccount.',
    'A ServiceAccount token is a JWT the API server issues on a TokenRequest (`kubectl create token`). It holds the account’s name and UID, the audience and the expiry, and is signed with the server’s key. A pod gets such a token in the file `/var/run/secrets/kubernetes.io/serviceaccount/token`: the kubelet puts it there through the projected volume `kube-api-access-…` and renews it before it expires. A token stops working when it expires or its ServiceAccount is deleted.',
  ]),
  // ── what you may do ──
  c('deep.rbac', 'deep.authorization', ['RBAC', 'RBAC'], [
    'RBAC (Role-Based Access Control) — способ авторизации в Kubernetes: права раздают ролями. Роль перечисляет разрешённые действия, привязка выдаёт роль пользователю, группе или ServiceAccount. Запретов в RBAC нет: права из всех привязок складываются, и всё, что не разрешено ни одной из них, запрещено. Отказ сервер возвращает с кодом 403 Forbidden.',
    'RBAC (Role-Based Access Control) is how Kubernetes authorizes requests: permissions are handed out as roles. A role lists the allowed actions, a binding gives the role to a user, a group or a ServiceAccount. RBAC has no denials: the permissions from all bindings add up, and whatever no binding allows is forbidden. The server returns a refusal with code 403 Forbidden.',
  ]),
  c('deep.role', 'deep.authorization', ['Role и ClusterRole', 'Role and ClusterRole'], [
    'Role — список правил вида «глаголы над ресурсами группы API» в одном пространстве имён: например, `get`, `list` и `watch` над `pods`. ClusterRole — такой же список без пространства имён: он может описывать ресурсы всего кластера, например узлы, или служить шаблоном, который выдают в отдельных пространствах имён. В кластере заранее есть ClusterRole `view`, `edit`, `admin` и `cluster-admin`.',
    'A Role is a list of rules of the form “verbs on resources of an API group” in one namespace: for example `get`, `list` and `watch` on `pods`. A ClusterRole is the same list without a namespace: it can describe cluster-wide resources such as nodes, or serve as a template given out in individual namespaces. A cluster has the ClusterRoles `view`, `edit`, `admin` and `cluster-admin` from the start.',
  ]),
  c('deep.role-binding', 'deep.authorization', ['RoleBinding и ClusterRoleBinding', 'RoleBinding and ClusterRoleBinding'], [
    'Привязка выдаёт роль субъектам: пользователям, группам или ServiceAccount. RoleBinding действует в своём пространстве имён и может выдать там Role или ClusterRole; во втором случае права ClusterRole действуют только в этом пространстве имён. ClusterRoleBinding выдаёт ClusterRole во всём кластере. Роль, на которую ссылается привязка, после создания поменять нельзя: привязку удаляют и создают заново.',
    'A binding gives a role to subjects: users, groups or ServiceAccounts. A RoleBinding acts in its own namespace and can give a Role or a ClusterRole there; in the second case the ClusterRole’s permissions act only in that namespace. A ClusterRoleBinding gives a ClusterRole in the whole cluster. The role a binding refers to cannot be changed after creation: the binding is deleted and created again.',
  ]),
  c('deep.can-i', 'deep.authorization', ['kubectl auth can-i', 'kubectl auth can-i'], [
    '`kubectl auth can-i` спрашивает API-сервер, разрешено ли действие: `kubectl auth can-i delete pods -n shop` отвечает `yes` или `no` и тем же кодом выхода. С флагом `--as` вопрос задают за другого пользователя, а флаг `--list` перечисляет все права в пространстве имён. Отвечает тот же авторизатор, который решает судьбу настоящих запросов.',
    '`kubectl auth can-i` asks the API server whether an action is allowed: `kubectl auth can-i delete pods -n shop` answers `yes` or `no` and exits with a matching code. With `--as` the question is asked for another user, and `--list` lists all permissions in a namespace. The same authorizer that decides real requests gives the answer.',
  ]),
  c('deep.rbac-escalation', 'deep.authorization', ['защита от повышения прав', 'escalation prevention'], [
    'Защита от повышения прав — правило RBAC: создать или изменить роль с правами, которых у вас нет, нельзя, как и привязать такую роль. Иначе право создавать роли стало бы правом на что угодно. Обойти правило можно только явными глаголами `escalate` (над ролями) и `bind` (над привязками), и их выдают с осторожностью.',
    'Escalation prevention is an RBAC rule: you cannot create or change a role with permissions you do not hold, nor bind such a role. Otherwise the right to create roles would be a right to anything. Only the explicit verbs `escalate` (on roles) and `bind` (on bindings) get around the rule, and they are given out with care.',
  ]),
  // ── admission ──
  c('deep.admission', 'deep.validating-policy', ['контроль допуска (admission)', 'admission control'], [
    'Контроль допуска (admission) — участок пути запроса после проверки прав и до записи в etcd, на котором кластер применяет свои правила к самому объекту. Сначала работают изменяющие правила: они дописывают объект. Потом проверка схемы, потом проверяющие правила: они только пропускают или отклоняют. Правила допуска действуют на создание, изменение и удаление объектов, а на чтение не действуют.',
    'Admission control is the part of a request’s path after the permission check and before the write to etcd where the cluster applies its rules to the object itself. Mutating rules run first and modify the object. Then comes the schema check, then validating rules, which only let it through or reject it. Admission rules act on creating, changing and deleting objects, not on reads.',
  ]),
  c('deep.vap', 'deep.validating-policy', ['ValidatingAdmissionPolicy', 'ValidatingAdmissionPolicy'], [
    'ValidatingAdmissionPolicy — проверяющее правило допуска, которое API-сервер выполняет сам, без отдельной программы. Политика говорит, к каким запросам она относится и какие выражения CEL должны быть истинны. Действовать она начинает только через привязку ValidatingAdmissionPolicyBinding, которая выбирает пространства имён и действие при нарушении: `Deny` (отклонить), `Warn` (предупредить) или `Audit` (записать в журнал аудита).',
    'A ValidatingAdmissionPolicy is a validating admission rule that the API server runs itself, without a separate program. The policy says which requests it applies to and which CEL expressions must be true. It takes effect only through a ValidatingAdmissionPolicyBinding, which picks the namespaces and the action on a violation: `Deny`, `Warn` or `Audit` (record it in the audit log).',
  ]),
  c('deep.cel', 'deep.validating-policy', ['CEL', 'CEL'], [
    'CEL (Common Expression Language) — небольшой язык выражений, на котором пишут правила политик Kubernetes. В выражении доступны объект запроса (`object`) и сведения о запросе (`request`). Выражение не может зациклиться или обратиться к сети, поэтому сервер выполняет его безопасно и быстро. Синтаксическую ошибку сервер находит при создании политики, а обращение к отсутствующему полю — только при проверке объекта.',
    'CEL (Common Expression Language) is a small expression language in which the rules of Kubernetes policies are written. An expression can use the request’s object (`object`) and facts about the request (`request`). An expression cannot loop or reach the network, so the server runs it safely and fast. The server finds a syntax error when the policy is created, and a reference to a missing field only when an object is checked.',
  ]),
  c('deep.map', 'deep.mutating-webhooks', ['MutatingAdmissionPolicy', 'MutatingAdmissionPolicy'], [
    'MutatingAdmissionPolicy — изменяющее правило допуска на CEL, которое API-сервер выполняет сам. Выражение политики описывает, что дописать в объект: часть объекта, которая сливается с ним (`ApplyConfiguration`), или список правок JSON Patch. Как и проверяющая политика, она действует через привязку. Изменённый объект идёт дальше по цепочке, и проверяющие правила видят уже его.',
    'A MutatingAdmissionPolicy is a mutating admission rule in CEL that the API server runs itself. The policy’s expression describes what to add to the object: a partial object merged into it (`ApplyConfiguration`) or a list of JSON Patch edits. Like a validating policy, it acts through a binding. The changed object goes on along the chain, and the validating rules see the changed version.',
  ]),
  c('deep.webhook', 'deep.mutating-webhooks', ['вебхук допуска', 'admission webhook'], [
    'Вебхук допуска — правило допуска, которое выполняет отдельная программа: API-сервер отправляет ей объект запросом HTTPS и ждёт ответа «пропустить», «отклонить» или «вот правки». Какие запросы отправлять и куда, задают объекты ValidatingWebhookConfiguration и MutatingWebhookConfiguration. Так работают Kyverno, Gatekeeper и операторы, которым нужна логика сложнее выражения CEL.',
    'An admission webhook is an admission rule run by a separate program: the API server sends it the object in an HTTPS request and waits for the answer “allow”, “reject” or “here are the edits”. The objects ValidatingWebhookConfiguration and MutatingWebhookConfiguration say which requests to send and where. Kyverno, Gatekeeper and operators that need logic beyond a CEL expression work this way.',
  ]),
  c('deep.failure-policy', 'deep.validating-policy', ['failurePolicy', 'failurePolicy'], [
    'Поле `failurePolicy` решает, что делать с запросом, если правило допуска не дало ответа: вебхук недоступен или выражение CEL завершилось ошибкой. `Fail` отклоняет запрос, `Ignore` пропускает его, как будто правила нет. С `Fail` упавший вебхук останавливает в кластере всё, что он проверяет; с `Ignore` в кластер на это время попадают непроверенные объекты.',
    'The `failurePolicy` field decides what happens to a request when an admission rule gave no answer: the webhook is unreachable or the CEL expression ended with an error. `Fail` rejects the request, `Ignore` lets it through as if there were no rule. With `Fail` a webhook that is down stops everything it checks in the cluster; with `Ignore` unchecked objects get into the cluster meanwhile.',
  ]),
  // ── pod security ──
  c('deep.psa', 'deep.pod-security', ['Pod Security Admission', 'Pod Security Admission'], [
    'Pod Security Admission — встроенное проверяющее правило допуска, которое сверяет поды со стандартами безопасности. Уровень задают меткой пространства имён: `pod-security.kubernetes.io/enforce=restricted` отклоняет нарушающие поды, `…/warn` пропускает их с предупреждением, `…/audit` пропускает с пометкой в журнале аудита. Три режима ставят независимо, и их уровни могут отличаться.',
    'Pod Security Admission is a built-in validating admission rule that checks pods against the security standards. The level is set with a namespace label: `pod-security.kubernetes.io/enforce=restricted` rejects violating pods, `…/warn` lets them through with a warning, `…/audit` lets them through with a note in the audit log. The three modes are set independently, and their levels may differ.',
  ]),
  c('deep.pss-levels', 'deep.pod-security', ['уровни privileged, baseline, restricted', 'privileged, baseline and restricted levels'], [
    'Стандарты безопасности подов задают три уровня. `privileged` не проверяет ничего. `baseline` запрещает известные способы выйти из контейнера: привилегированный режим, общие с узлом пространства имён, тома hostPath, порты узла и полномочия сверх стандартного набора. `restricted` добавляет требования к самому контейнеру: запуск не от root, `allowPrivilegeEscalation: false`, сброс всех полномочий и профиль seccomp.',
    'The Pod Security Standards define three levels. `privileged` checks nothing. `baseline` forbids the known ways out of a container: privileged mode, namespaces shared with the node, hostPath volumes, host ports and capabilities beyond the default set. `restricted` adds requirements on the container itself: not running as root, `allowPrivilegeEscalation: false`, dropping all capabilities and a seccomp profile.',
  ]),
  // ── audit ──
  c('deep.audit', 'deep.api-audit', ['аудит API', 'API auditing'], [
    'Аудит API — журнал, в который kube-apiserver записывает запросы: кто, когда, откуда, какое действие над каким объектом и чем оно кончилось. Каждая запись — событие JSON, а в его пометках (annotations) записано, какая привязка разрешила запрос или почему его отклонили. По журналу аудита отвечают на вопрос «кто удалил» уже после того, как объекта не стало.',
    'API auditing is a log in which kube-apiserver records requests: who, when, from where, which action on which object and how it ended. Each record is a JSON event, and its annotations say which binding allowed the request or why it was rejected. The audit log answers the question “who deleted it” after the object is gone.',
  ]),
  c('deep.audit-policy', 'deep.api-audit', ['политика аудита', 'audit policy'], [
    'Политика аудита — файл kube-apiserver (флаг `--audit-policy-file`) со списком правил: для каких запросов и с какой подробностью писать события. Уровни подробности: `None` (не писать), `Metadata` (кто, что, когда, код ответа), `Request` (ещё и тело запроса) и `RequestResponse` (ещё и ответ). Срабатывает первое подходящее правило, поэтому частные правила ставят выше общих.',
    'An audit policy is a kube-apiserver file (the `--audit-policy-file` flag) with a list of rules: for which requests to write events and in how much detail. The levels are `None` (do not write), `Metadata` (who, what, when, the response code), `Request` (the request body as well) and `RequestResponse` (the response as well). The first matching rule applies, so specific rules go above general ones.',
  ]),
];
