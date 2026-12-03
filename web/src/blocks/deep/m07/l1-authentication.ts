// Module 7, lesson 1 «Кто вы: аутентификация» (text.ru.md, Урок 1). Core
// idea: the first window of module 3's reception desk is a passport desk. The
// API server keeps no list of people; it checks the document that came with
// the request (a certificate stamped by the cluster's authority, a token) and
// reads the name and the groups from it. 401 means "I do not know who you
// are", 403 (the next desk, lesson 3) "I know you, and you may not".

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { ALICE_CSR_YAML, ALICE_KEY } from './files';
import { M, src } from './sources';
import { cluster, figure, look, obj, quiz, step, summary, text } from './shared';
import { INTRO } from './intros';

export const AUTHN_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m07-401-403',
    bi('Коллега пишет: «`kubectl get pods` в пространстве имён `shop` отвечает `error: You must be logged in to the server (Unauthorized)`. Мне не хватает прав на поды?»', 'A colleague writes: “`kubectl get pods` in the namespace `shop` answers `error: You must be logged in to the server (Unauthorized)`. Am I missing permissions on pods?”'),
    options(
      [bi('Дело не в правах, потому что сервер не узнал, кто прислал запрос. Документ для входа в kubeconfig недействителен: токен истёк, его ServiceAccount удалён или сертификат выписан не этим кластером.', 'No: the server did not recognise who sent the request. The credentials in kubeconfig are invalid: the token expired, its ServiceAccount was deleted or the certificate was issued by another cluster.'), bi('Ответ 401 приходит из первого окна, проверки личности. Про права сервер ещё не думал: нехватку прав он называет ответом 403 Forbidden и пишет, какому пользователю какое действие запрещено.', 'The 401 answer comes from the first desk, the identity check. The server has not thought about permissions yet: it calls missing permissions 403 Forbidden and says which user may not do which action.')],
      [bi('Не хватает, и нужно выдать ему роль на чтение подов в `shop`.', 'Yes: he needs a role to read pods in `shop`.'), bi('Роль не поможет: сервер не знает, кому её выдавать. Сначала нужен действительный документ для входа.', 'A role will not help: the server does not know who to give it to. Valid credentials come first.')],
      [bi('Не хватает, потому что пространство имён `shop` закрыто для всех, кроме администраторов.', 'Yes: the namespace `shop` is closed to everyone except administrators.'), bi('Закрытое пространство имён дало бы 403 с именем пользователя. Ответ 401 значит, что сервер не узнал отправителя по документу.', 'A closed namespace would give 403 with the user’s name. The 401 answer means the server did not recognise the sender from the document.')],
    ),
    ['deep.authn'],
  ),
  {
    id: 'deep.q.m07-cert-fields',
    kind: 'match',
    prompt: bi('API-сервер принял сертификат клиента. Сопоставьте поле сертификата с тем, чем оно становится для сервера.', 'The API server accepted a client certificate. Match each field of the certificate with what it becomes for the server.'),
    pairs: [
      { id: 'cn', left: '`CN=alice`', right: bi('имя пользователя', 'the user name') },
      { id: 'o', left: '`O=devs`', right: bi('группа пользователя', 'a group of the user') },
      { id: 'issuer', left: bi('подпись удостоверяющего центра кластера', 'the signature of the cluster’s certificate authority'), right: bi('доказательство, что документ выписал этот кластер', 'the proof that this cluster issued the document') },
      { id: 'dates', left: bi('срок действия', 'the validity period'), right: bi('время, после которого сервер ответит 401', 'the time after which the server answers 401') },
    ],
    concepts: ['deep.x509-client'],
  },
];

const TLS = [
  'kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true',
  'kubectl config set-credentials stranger --token=not-a-real-token',
  'kubectl config set-context stranger --cluster=tls --user=stranger',
];

const csrOf = (f: Parameters<typeof obj>[0]) => obj(f, 'CertificateSigningRequest', 'alice');
const approved = (f: Parameters<typeof obj>[0]) => (csrOf(f)?.status?.conditions ?? []).some((c: { type: string }) => c.type === 'Approved');

const AUTH_CONFIG = `apiVersion: apiserver.config.k8s.io/v1
kind: AuthenticationConfiguration
jwt:
- issuer:
    url: https://sso.example.com      # кто выписывает токены
    audiences:
    - kubernetes                       # для кого они выписаны
  claimMappings:
    username:
      claim: email                     # имя берём из поля email
      prefix: ""
    groups:
      claim: groups                    # группы из поля groups…
      prefix: "oidc:"                  # …с приставкой oidc:`;
const AUTH_CONFIG_EN = AUTH_CONFIG.replace('# кто выписывает токены', '# who issues the tokens').replace('# для кого они выписаны', '# whom they are issued for').replace('# имя берём из поля email', '# the name comes from the email claim').replace('# группы из поля groups…', '# the groups from the groups claim…').replace('# …с приставкой oidc:', '# …prefixed with oidc:');

export const authentication: Lesson = {
  id: 'deep.authentication',
  block: 'deep',
  title: bi('Кто вы: как API-сервер узнаёт отправителя запроса', 'Who are you? How the API server identifies a request’s sender'),
  summary: bi(
    'В Kubernetes нет списка людей. API-сервер узнаёт отправителя по документу, который пришёл с запросом: по сертификату клиента, подписанному кластером, по токену ServiceAccount или по токену внешнего поставщика учётных записей (OIDC). Из документа сервер берёт имя и группы и передаёт их проверке прав. Ответ 401 означает, что документ не прошёл проверку, а 403 — что отправитель известен, но действие ему не разрешено. Запрос совсем без документа сервер по умолчанию принимает как анонимный, и права такому запросу почти не выданы, поэтому он получает 403.',
    'Kubernetes has no list of people. The API server recognises the sender by the document that came with the request: a client certificate signed by the cluster, a ServiceAccount token or a token of an external identity provider (OIDC). From the document the server takes the name and the groups and hands them to the permission check. A 401 answer means the document failed the check, 403 that the sender is known but may not do the action. A request with no document at all is accepted by default as an anonymous one, and since almost nothing is granted to it, it gets 403.',
  ),
  introduces: ['deep.authn', 'deep.x509-client', 'deep.bearer-token', 'deep.oidc', 'deep.authn-config', 'deep.impersonation'],
  uses: [],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.controlling, M.authn, M.csr]),
  sections: [
    text(
      'idea',
      'В модуле 3 у окна приёма kube-apiserver первым шагом стояло «кто вы и что вам можно», и мы прошли его, не останавливаясь. В этом модуле окно раскрывается. Представьте паспортный стол. Сотрудник за окном не держит списка жителей города и не помнит вас в лицо: он смотрит документ, который вы принесли. Если на паспорте настоящая печать и срок не истёк, сотрудник переписывает из него фамилию и отдаёт бумаги дальше, в соседнее окно, где решают, можно ли вам подать такое заявление. Если документ поддельный или просрочен, разговор кончается сразу. Человека совсем без документа сотрудник записывает как «неизвестного» и отправляет в соседнее окно, а там неизвестным почти ничего не разрешено.\n\nAPI-сервер устроен так же. В Kubernetes нет объекта «пользователь» и нет списка людей с паролями. Сервер проверяет [[deep.authn|документ, который пришёл вместе с запросом]], и если может его проверить, узнаёт из него имя и группы отправителя. Если документ пришёл, но сервер не может его проверить (подпись чужая, срок истёк, учётной записи больше нет), ответ будет 401 Unauthorized: «я не знаю, кто вы». Запрос совсем без документа сервер по умолчанию пропускает дальше как анонимный, под именем `system:anonymous` в группе `system:unauthenticated`. Такому пользователю правила прав почти ничего не разрешают, поэтому он получит 403. Решение о правах принимается следующим шагом, и отказ в правах выглядит так: 403 Forbidden, «я знаю, кто вы, и вам это нельзя».',
      'In module 3 the first step at kube-apiserver’s front desk was “who you are and what you may do”, and we went past it without stopping. In this module the desk opens up. Picture a passport office. The clerk behind the desk keeps no list of the town’s residents and does not know your face: they look at the document you brought. If the passport carries a genuine stamp and has not expired, the clerk copies your name from it and passes the papers on to the next desk, where they decide whether you may file this application. If the document is forged or expired, the conversation ends at once. A person with no document at all is written down as “unknown” and sent to the next desk, where unknown people may do almost nothing.\n\nThe API server works the same way. Kubernetes has no “user” object and no list of people with passwords. The server checks [[deep.authn|the document that came with the request]], and if it can verify it, learns the sender’s name and groups from it. If a document came but the server cannot verify it (a foreign signature, an expired date, an account that no longer exists), the answer is 401 Unauthorized: “I do not know who you are”. A request with no document at all is let through by default as an anonymous one, under the name `system:anonymous` in the group `system:unauthenticated`. Permission rules allow such a user almost nothing, so it gets 403. Permissions are decided at the next step, and a refusal of permissions looks like this: 403 Forbidden, “I know who you are, and you may not”.',
      'hook',
    ),
    figure(
      'desk',
      `
  запрос + документ ──▶ ┌ кто вы ───────────────────┐   имя, группы   ┌ что вам можно ┐
                        │ сертификат кластера?      │ ──────────────▶ │  (урок 3)     │ ──▶ …
                        │ токен ServiceAccount?     │                 └───────────────┘
                        │ токен поставщика (OIDC)?  │
                        └────────────┬──────────────┘
                                     │ документ не прошёл проверку
                                     ▼
                         401 Unauthorized

  запрос без документа ──▶ system:anonymous ──▶ что вам можно ──▶ 403 Forbidden`,
      `
  request + document ──▶ ┌ who are you ──────────────┐  name, groups   ┌ what you may ┐
                         │ the cluster's certificate?│ ──────────────▶ │  (lesson 3)  │ ──▶ …
                         │ a ServiceAccount token?   │                 └──────────────┘
                         │ a provider's token (OIDC)?│
                         └────────────┬──────────────┘
                                      │ the document fails the check
                                      ▼
                          401 Unauthorized

  request without a document ──▶ system:anonymous ──▶ what you may ──▶ 403 Forbidden`,
    ),
    text(
      'kubeconfig',
      'Документ для входа kubectl берёт из файла kubeconfig, обычно `~/.kube/config`. В этом файле три списка. В списке кластеров записаны адреса API-серверов, в списке пользователей — документы для входа, а контекст связывает одно с другим: «к этому кластеру иду с этим документом». Текущий контекст выбирает, что kubectl отправит по умолчанию, а флаг `--context` выбирает другой на одну команду. Спросить сервер, кем он вас считает, можно командой `kubectl auth whoami`.\n\nВ этом уроке у кластера два входа. Через основной вход ваш терминал работает как администратор кластера, `admin` в группе `system:masters`. Второй вход, кластер `tls` по адресу `https://127.0.0.1:6443`, проверяет документы так же, как рабочий кластер, и на нём мы будем пробовать чужие документы. В контексте `stranger` записан выдуманный токен.',
      'kubectl takes its credentials from the kubeconfig file, usually `~/.kube/config`. The file holds three lists. The list of clusters holds the addresses of API servers, the list of users holds credentials, and a context ties one to the other: “I go to this cluster with this document”. The current context chooses what kubectl sends by default, and the `--context` flag picks another one for a single command. To ask the server who it thinks you are, run `kubectl auth whoami`.\n\nIn this lesson the cluster has two entrances. Through the main one your terminal works as the cluster’s administrator, `admin` in the group `system:masters`. The second one, the cluster `tls` at `https://127.0.0.1:6443`, checks credentials the way a production cluster does, and we will try other people’s documents on it. The context `stranger` holds a fake token.',
    ),
    step('whoami-try', cluster({ kubectl: TLS }), [
      {
        id: 'whoami',
        prompt: bi('Спросите сервер, кем он вас считает. Найдите в ответе имя пользователя и его группы.', 'Ask the server who it thinks you are. Find the user name and the groups in the answer.'),
        check: { stdout: /Username\s+admin[\s\S]*Groups\s+\[system:masters system:authenticated\]/ },
        chips: 'kubectl auth whoami',
        concepts: ['deep.authn'],
      },
      {
        id: 'stranger',
        prompt: bi('Попросите список подов через контекст `stranger`, в котором записан выдуманный токен, и прочитайте, что ответил сервер.', 'Ask for the list of pods through the context `stranger`, which holds a fake token, and read what the server answered.'),
        check: { stdout: /You must be logged in to the server/ },
        chips: 'kubectl --context=stranger get pods',
        hints: { H1: bi('Флаг `--context=stranger` ставится перед именем команды и действует на одну команду.', 'The `--context=stranger` flag goes before the command name and acts on one command.') },
        concepts: ['deep.bearer-token'],
      },
    ]),
    text(
      'anonymous',
      'Выдуманный токен получил 401: документ пришёл, и окно паспортного контроля его не опознало. Запрос совсем без документа, например обращение программы к адресу API-сервера без сертификата и без токена, сервер по умолчанию (флаг `--anonymous-auth=true`) пропускает дальше под именем `system:anonymous`, и такой запрос получает 403 у окна прав. Встроенные роли разрешают анониму только служебные адреса вроде `/version` и `/healthz`, поэтому имя `system:anonymous` в отказе почти всегда значит, что программа не приложила документ. kubectl сам такой запрос не отправит: если у пользователя в kubeconfig нет ни сертификата, ни токена, kubectl сначала спросит имя и пароль.',
      'The fake token got 401: a document came, and the passport desk did not recognise it. A request with no document at all, for example a program calling the API server’s address with neither a certificate nor a token, is let through by default (the flag `--anonymous-auth=true`) under the name `system:anonymous`, and it gets 403 at the authorization desk. The built-in roles allow an anonymous user only service paths such as `/version` and `/healthz`, so the name `system:anonymous` in a refusal almost always means the program attached no document. kubectl itself will not send such a request: if the user in kubeconfig has neither a certificate nor a token, kubectl first asks for a user name and a password.',
    ),
    text(
      'cert',
      'Самый старый документ в Kubernetes — [[deep.x509-client|сертификат клиента]]. Это паспорт с печатью: удостоверяющий центр кластера подписывает открытый ключ человека вместе с полем CN, в котором записано имя, и полями O, в которых записаны группы. Сервер проверяет подпись и срок и верит тому, что написано в полях. Ваш администраторский вход устроен так же: в его сертификате записаны имя `admin` и группа `system:masters`.\n\nВыписать сертификат новому сотруднику можно, не трогая файлов на узлах управляющего слоя. Сотрудник создаёт закрытый ключ `alice.key`, по нему делает запрос на подпись командой `openssl req -new -key alice.key -subj "/CN=alice/O=devs" -out alice.csr`, а вы отправляете запрос в кластер объектом CertificateSigningRequest. В объекте три поля решают дело: `request` держит запрос сотрудника в кодировке base64, `signerName: kubernetes.io/kube-apiserver-client` просит сертификат для входа в API-сервер, а `expirationSeconds` задаёт срок в секундах. Объект ждёт решения в состоянии `Pending`. Когда вы одобрите его командой `kubectl certificate approve`, контроллер подписи в kube-controller-manager выпишет сертификат и положит его в поле `status.certificate` того же объекта в кодировке base64. Сотрудник забирает сертификат, кладёт его в kubeconfig рядом со своим ключом и входит.\n\nСотрудника зовут alice, и ключ `alice.key` с запросом `alice-csr.yaml` уже лежат в вашем домашнем каталоге. Обратите внимание на последнюю проверку: сервер узнает alice, но прав у неё пока нет, и ответ будет другим.',
      'The oldest document in Kubernetes is the [[deep.x509-client|client certificate]]. It is a stamped passport: the cluster’s certificate authority signs a person’s public key together with the CN field holding the name and the O fields holding the groups. The server checks the signature and the dates and trusts what the fields say. Your administrator entrance works the same way: its certificate holds the name `admin` and the group `system:masters`.\n\nA new colleague’s certificate can be issued without touching files on the control-plane nodes. The colleague creates a private key `alice.key`, makes a signing request from it with `openssl req -new -key alice.key -subj "/CN=alice/O=devs" -out alice.csr`, and you send the request to the cluster as a CertificateSigningRequest object. Three fields of the object decide the matter: `request` holds the colleague’s request in base64, `signerName: kubernetes.io/kube-apiserver-client` asks for a certificate to sign in to the API server, and `expirationSeconds` sets the lifetime in seconds. The object waits for a decision in the `Pending` state. Once you approve it with `kubectl certificate approve`, the signing controller in kube-controller-manager issues the certificate and puts it into the `status.certificate` field of the same object, encoded in base64. The colleague takes the certificate, puts it into kubeconfig next to their key and signs in.\n\nThe colleague is called alice, and the key `alice.key` with the request `alice-csr.yaml` are already in your home directory. Note the last check: the server will recognise alice, but she has no permissions yet, and the answer will be different.',
    ),
    figure('csr-file', ALICE_CSR_YAML.replace(/request: \S+/, 'request: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tLS0K…')),
    step('cert-try', cluster({ kubectl: TLS.slice(0, 1), files: { 'alice.key': ALICE_KEY, 'alice-csr.yaml': ALICE_CSR_YAML } }), [
      {
        id: 'csr',
        prompt: bi('Отправьте запрос на подпись из файла `alice-csr.yaml` в кластер и посмотрите на список запросов: в каком состоянии запрос `alice`?', 'Send the signing request from `alice-csr.yaml` to the cluster and look at the list of requests: what state is the request `alice` in?'),
        check: { when: (f) => !!csrOf(f), stdout: /alice\s+\S+\s+kubernetes\.io\/kube-apiserver-client\s+admin\s+24h\s+Pending/ },
        chips: 'kubectl apply -f alice-csr.yaml; kubectl get csr',
        concepts: ['deep.x509-client'],
      },
      {
        id: 'approve',
        prompt: bi('Одобрите запрос `alice` и убедитесь, что кластер выписал сертификат: в колонке CONDITION должно стоять `Approved,Issued`.', 'Approve the request `alice` and make sure the cluster issued the certificate: the CONDITION column must say `Approved,Issued`.'),
        check: { when: (f) => approved(f), stdout: /alice\s+.*Approved,Issued/ },
        chips: 'kubectl certificate approve alice; kubectl get csr',
        hints: { H1: bi('Сертификат появляется не сразу: его выписывает контроллер. Если в колонке пока только `Approved`, повторите `kubectl get csr` через секунду.', 'The certificate does not appear at once: a controller issues it. If the column says only `Approved` so far, repeat `kubectl get csr` a second later.') },
        concepts: ['deep.x509-client'],
      },
      {
        id: 'alice',
        prompt: bi('Сохраните сертификат в файл `alice.crt`, заведите в kubeconfig пользователя `alice` с этим сертификатом и ключом `alice.key` и контекст `alice` на кластер `tls`. Спросите сервер через этот контекст, кем он вас считает: имя должно быть `alice`, а группы `devs` и `system:authenticated`.', 'Save the certificate to `alice.crt`, add to kubeconfig the user `alice` with this certificate and the key `alice.key`, and the context `alice` for the cluster `tls`. Ask the server through this context who it thinks you are: the name must be `alice`, and the groups `devs` and `system:authenticated`.'),
        check: {
          stdout: /Username\s+alice[\s\S]*Groups\s+\[devs system:authenticated\][\s\S]*credential-id\s+\[X509SHA256=/,
        },
        chips: "kubectl get csr alice -o jsonpath='{.status.certificate}' | base64 -d > alice.crt; kubectl config set-credentials alice --client-certificate=alice.crt --client-key=alice.key --embed-certs=true; kubectl config set-context alice --cluster=tls --user=alice; kubectl --context=alice auth whoami",
        hints: {
          H1: bi('Сертификат лежит в поле `status.certificate` в кодировке base64. Выражение `-o jsonpath=\'{.status.certificate}\'` печатает только это поле, а `base64 -d` раскодирует его.', 'The certificate is in the `status.certificate` field, encoded in base64. The expression `-o jsonpath=\'{.status.certificate}\'` prints only that field, and `base64 -d` decodes it.'),
          H2: bi('Пользователя заводит `kubectl config set-credentials alice --client-certificate=alice.crt --client-key=alice.key --embed-certs=true`, контекст — `kubectl config set-context alice --cluster=tls --user=alice`.', '`kubectl config set-credentials alice --client-certificate=alice.crt --client-key=alice.key --embed-certs=true` adds the user, `kubectl config set-context alice --cluster=tls --user=alice` the context.'),
        },
        concepts: ['deep.x509-client'],
      },
      {
        id: 'forbidden',
        prompt: bi('Попросите от имени alice список подов. Сравните ответ с ответом контексту `stranger`: какое из двух окон отказало на этот раз?', 'Ask for the list of pods as alice. Compare the answer with the one the context `stranger` got: which of the two desks refused this time?'),
        check: { stdout: /Forbidden\): pods is forbidden: User "alice" cannot list resource "pods"/ },
        chips: 'kubectl --context=alice get pods',
        concepts: ['deep.authn'],
      },
    ]),
    text(
      'tokens',
      'В последнем задании отказало окно прав: сервер назвал alice по имени и ответил 403, а `stranger` получил 401 ещё в окне паспортного контроля.\n\nВторой вид документа — [[deep.bearer-token|токен в заголовке]], строка, которую kubectl прикладывает к каждому запросу. Кто предъявил токен, того сервер и считает владельцем, поэтому токен берегут как пароль. Токены, которые выписывает сам кластер для программ, разберём в следующем уроке.\n\nЛюдей в больших компаниях кластеру обычно не доверяют выписывать. У компании уже есть поставщик учётных записей: Keycloak, Dex, Google или Entra ID, и в нём записаны сотрудники, их пароли, вторые факторы и отделы. [[deep.oidc|Вход через OIDC]] связывает кластер с таким поставщиком. Человек входит у поставщика и получает токен JWT, подписанный поставщиком. В токене записаны издатель (`iss`), для кого он выписан (`aud`), срок (`exp`), почта и группы. Кластер проверяет подпись по открытым ключам поставщика и берёт имя и группы из полей токена, а уволенный сотрудник теряет доступ, когда истечёт последний выписанный ему токен, обычно в пределах часа: поставщик больше не выпишет ему новых, а уже выписанный действует до срока из поля `exp`.',
      'In the last task the authorization desk refused: the server named alice and answered 403, while `stranger` got 401 already at the passport desk.\n\nThe second kind of document is a [[deep.bearer-token|bearer token]], a string kubectl attaches to every request. Whoever presents the token is its owner for the server, so a token is guarded like a password. Tokens the cluster itself issues for programs are the topic of the next lesson.\n\nIn large companies the cluster is usually not trusted to issue documents for people. The company already has an identity provider: Keycloak, Dex, Google or Entra ID, which holds the staff, their passwords, second factors and departments. [[deep.oidc|OIDC sign-in]] connects the cluster to such a provider. A person signs in at the provider and gets a JWT signed by it. The token holds the issuer (`iss`), whom it is issued for (`aud`), the expiry (`exp`), the e-mail and the groups. The cluster checks the signature with the provider’s public keys and takes the name and the groups from the token’s fields, and a colleague who leaves loses access when the last token issued to them expires, usually within an hour: the provider issues no new ones, and a token already issued is valid until the time in its `exp` field.',
    ),
    text(
      'config',
      'Каким поставщикам верить и как читать их токены, API-серверу говорит файл [[deep.authn-config|AuthenticationConfiguration]], который передают флагом `--authentication-config`. Сервер перечитывает этот файл сам, без перезапуска. В примере ниже сервер принимает токены издателя `https://sso.example.com`, выписанные для `kubernetes`, имя берёт из поля `email`, а к каждой группе приписывает `oidc:`. Приставку ставят, чтобы группа поставщика не совпала по имени с группой кластера: группа `admins` из компании не должна случайно получить права, выданные группе `admins` кого-то другого. Из-за этой же приставки привязку прав пишут на группу `oidc:devs`, а не `devs`.\n\nПоставщика учётных записей в тренажёре нет, поэтому вход через OIDC мы разбираем на модели ниже, а не в терминале. На своём кластере вход проверяют той же командой `kubectl auth whoami`: в поле Username появится почта, а в Groups — группы с приставкой.',
      'Which providers to trust and how to read their tokens is told to the API server by the [[deep.authn-config|AuthenticationConfiguration]] file, passed with the `--authentication-config` flag. The server re-reads the file by itself, without a restart. In the example below the server accepts tokens of the issuer `https://sso.example.com` issued for `kubernetes`, takes the name from the `email` field and prefixes every group with `oidc:`. The prefix keeps the provider’s groups from coinciding with the cluster’s own groups: the company’s group `admins` must not accidentally get the permissions given to somebody else’s `admins`. Because of the same prefix a permission binding names the group `oidc:devs`, not `devs`.\n\nThe trainer has no identity provider, so we look at OIDC sign-in on the model below rather than in the terminal. On your own cluster sign-in is checked with the same `kubectl auth whoami`: the Username field shows the e-mail, and Groups the prefixed groups.',
    ),
    figure('auth-config', AUTH_CONFIG, AUTH_CONFIG_EN),
    ...look('look-passport', 'deep.passport-control', INTRO.passport.intro, INTRO.passport.howto),
    text(
      'impersonation',
      'Администратору часто нужно посмотреть на кластер глазами другого человека: «что увидит alice, когда войдёт». Для этого есть [[deep.impersonation|действие от чужого имени]]. Флаги `--as` и `--as-group` просят сервер считать запрос запросом alice из группы `devs`. Сервер сначала проверяет, разрешено ли вам выступать от чужого имени (администратору разрешено), а потом выполняет запрос с правами alice. Документы alice для этого не нужны. Команда `kubectl --as=alice --as-group=devs auth whoami` покажет карточку alice, а в журнале аудита, о котором пойдёт речь в последнем уроке, будут записаны оба имени. Этим приёмом мы будем пользоваться весь модуль.',
      'An administrator often needs to look at the cluster through someone else’s eyes: “what will alice see when she signs in”. That is what [[deep.impersonation|impersonation]] is for. The `--as` and `--as-group` flags ask the server to treat the request as one from alice in the group `devs`. The server first checks that you may act under another name (an administrator may), then runs the request with alice’s permissions. alice’s documents are not needed. `kubectl --as=alice --as-group=devs auth whoami` shows alice’s card, and the audit log, which the last lesson covers, records both names. We will use this technique throughout the module.',
    ),
    quiz('check', 'deep.q.m07-401-403', 'deep.q.m07-cert-fields'),
    summary(
      'API-сервер не хранит людей и верит документам: сертификату, подписанному удостоверяющим центром кластера (имя из CN, группы из O), токенам ServiceAccount и токенам поставщика учётных записей, которых описывает AuthenticationConfiguration. Ответ 401 значит «документ не прошёл проверку, не знаю, кто вы», 403 — «знаю, но нельзя». Запрос без документа по умолчанию становится анонимным пользователем `system:anonymous` и получает 403. Флаги `--as` и `--as-group` позволяют администратору выступить от чужого имени. В следующем уроке разберём учётные записи программ и их токены.',
      'The API server stores no people and trusts documents: a certificate signed by the cluster’s certificate authority (the name from CN, groups from O), ServiceAccount tokens, and tokens of an identity provider described by AuthenticationConfiguration. A 401 answer means “the document failed the check, I do not know who you are”, 403 “I know, and you may not”. A request without a document becomes the anonymous user `system:anonymous` by default and gets 403. The `--as` and `--as-group` flags let an administrator act under another name. The next lesson covers programs’ accounts and their tokens.',
    ),
  ],
};
