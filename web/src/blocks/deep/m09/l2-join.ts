// Module 9, lesson 2 «Как машина становится узлом». Core idea: a new machine
// cannot talk to the API server without a certificate, and it cannot get a
// certificate without talking to the API server; a short-lived bootstrap
// token breaks the circle: the kubelet logs in with it once, sends a
// CertificateSigningRequest, a controller approves and signs it, and from
// then on the kubelet uses its own node certificate (O=system:nodes,
// CN=system:node:NAME). kubeadm automates all of it. Practice on cp-1 of a
// kubeadm cluster (simulator): tokens, the join command, the node
// certificate; the CSR and the join output are shown as recorded on a real
// cluster.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { figure, node, nodeFacts, ON_NODE, objects, quiz, step, summary, text } from './shared';

export const JOIN_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m09-ca-hash',
    bi('Зачем в команде `kubeadm join` параметр `--discovery-token-ca-cert-hash sha256:…`?', 'What is the `--discovery-token-ca-cert-hash sha256:…` parameter of `kubeadm join` for?'),
    options(
      [bi('Новая машина сверяет с ним сертификат удостоверяющего центра, который ей прислал API-сервер, и так убеждается, что подключается к своему кластеру.', 'The new machine checks the certificate authority’s certificate sent by the API server against it and so makes sure it is joining its own cluster.'), bi('Без хеша машине нечем проверить сервер, потому что TLS-соединение без заранее известного CA не защищает от подставного сервера, который выдаёт себя за кластер.', 'Before this check the machine has nothing to verify the server with: a TLS connection without a known CA does not protect from a fake server pretending to be the cluster.')],
      [bi('Это пароль, с которым kubelet входит в API-сервер.', 'It is the password the kubelet logs in to the API server with.'), bi('Входит kubelet по токену `--token`, а хеш проверяет не машину, а сам кластер.', 'The kubelet logs in with the `--token`; the hash checks the cluster, not the machine.')],
      [bi('Это отпечаток сертификата нового узла, который API-сервер запомнит.', 'It is the fingerprint of the new node’s certificate that the API server will remember.'), bi('Сертификата у новой машины ещё нет: его выпишут позже, по заявке CertificateSigningRequest.', 'The new machine has no certificate yet: it is issued later, through a CertificateSigningRequest.')],
    ),
    ['deep.kubeadm', 'deep.bootstrap-token'],
  ),
  mcq(
    'deep.q.m09-token-leak',
    bi('Токен начальной загрузки из команды `kubeadm join` попал в общий чат команды. Что он даёт тому, кто его прочитал, и что сделать?', 'The bootstrap token of a `kubeadm join` command ended up in the team’s shared chat. What does it give whoever read it, and what should be done?'),
    options(
      [bi('Он позволяет подключить к кластеру свою машину, пока токен действует, поэтому токен сразу удаляют командой `kubeadm token delete`.', 'Joining one’s own machine to the cluster while the token is valid. It is deleted with `kubeadm token delete`.'), bi('Группа `system:bootstrappers` может создавать заявки на сертификаты узлов, и кластер kubeadm одобряет их сам. Срок жизни ограничивает ущерб, но не отменяет его.', 'The group `system:bootstrappers` may create node certificate requests, and a kubeadm cluster approves them by itself. The lifetime limits the damage but does not cancel it.')],
      [bi('Ничего не даёт, потому что токен действует только вместе с хешем CA.', 'Nothing: the token works only together with the CA hash.'), bi('Хеш проверяет кластер на стороне машины, а для API-сервера достаточно одного токена.', 'The hash checks the cluster on the machine’s side; for the API server the token alone is enough.')],
      [bi('Он даёт полные права администратора кластера до перезапуска API-сервера, потому что токен входит в группу `system:masters`.', 'Full cluster administrator rights until the API server restarts, because the token belongs to the `system:masters` group.'), bi('Права токена ограничены группой `system:bootstrappers`, а она может получить только сертификат узла, но не сертификат администратора.', 'The token’s rights are limited to the group `system:bootstrappers`: getting a node certificate, not an administrator’s.')],
    ),
    ['deep.bootstrap-token', 'deep.tls-bootstrap'],
  ),
];

const JOIN_OUT = `$ kubeadm join 10.244.119.30:6443 --token v2vtch.f8jwmnaplxlolede \\
    --discovery-token-ca-cert-hash sha256:7801dd134ab57b4ca0928794dd2a2877563fe1f055edce064765ae53db0c912d
[preflight] Running pre-flight checks
[preflight] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...
[kubelet-start] Writing kubelet configuration to file "/var/lib/kubelet/config.yaml"
[kubelet-start] Writing kubelet environment file with flags to file "/var/lib/kubelet/kubeadm-flags.env"
[kubelet-start] Starting the kubelet
[kubelet-check] The kubelet is healthy after 501.217463ms
[kubelet-start] Waiting for the kubelet to perform the TLS Bootstrap

This node has joined the cluster:
* Certificate signing request was sent to apiserver and a response was received.
* The Kubelet was informed of the new secure connection details.

$ kubectl get csr
NAME        AGE   SIGNERNAME                                    REQUESTOR                 CONDITION
csr-7tmm5   4s    kubernetes.io/kube-apiserver-client-kubelet   system:bootstrap:v2vtch   Approved,Issued

$ kubectl get csr csr-7tmm5 -o jsonpath='{.status.conditions[0].message}'
Auto approving kubelet client certificate after SubjectAccessReview.`;

export const nodeJoin: Lesson = {
  id: 'deep.node-join',
  block: 'deep',
  title: bi('Как машина становится узлом: kubeadm, токен и сертификат', 'How a machine becomes a node: kubeadm, a token and a certificate'),
  summary: bi(
    'Новой машине нужен сертификат, чтобы обращаться к API-серверу, а получить сертификат можно только через API-сервер. Из этого замкнутого круга выводит токен начальной загрузки: kubelet один раз входит по нему, отправляет заявку CertificateSigningRequest, контроллер одобряет и подписывает её, и дальше kubelet обращается к API со своим сертификатом узла. kubeadm делает всё это одной командой `kubeadm join`.',
    'A new machine needs a certificate to talk to the API server, and a certificate can be obtained only through the API server. A bootstrap token breaks the circle: the kubelet logs in with it once, sends a CertificateSigningRequest, a controller approves and signs it, and from then on the kubelet talks to the API with its own node certificate. kubeadm does all of it with one command, `kubeadm join`.',
  ),
  introduces: ['deep.kubeadm', 'deep.bootstrap-token', 'deep.tls-bootstrap', 'deep.node-cert'],
  uses: ['deep.node', 'deep.kubelet', 'deep.kubelet-config', 'deep.secret', 'deep.apiserver', 'deep.x509-client', 'deep.rbac', 'deep.kcm'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'kubeadm v1.36.7 and v1.37.3 (deep/module-09/real/03*); the kube-lite simulator',
  sources: src([M.kubeadm, M.kubeadmJoin, M.kubeadmToken, M.bootstrapTokens, M.tlsBootstrap]),
  sections: [
    text(
      'idea',
      'На завод пришёл новый мастер. В контору его пустят только по пропуску, а пропуск выдаёт контора. Чтобы выйти из этого круга, начальник смены выписывает разовый талон: с ним новичка пропустят один раз и только в отдел пропусков. Там он заполняет заявку, отдел её одобряет и выдаёт постоянный пропуск с его именем, и талон больше не нужен.\n\nВ кластере то же самое. kubelet новой машины может обращаться к API-серверу только с сертификатом, подписанным удостоверяющим центром кластера, а сертификат выдаёт сам кластер. Разовым талоном служит [[deep.bootstrap-token|токен начальной загрузки]], короткий пароль вида `abcdef.0123456789abcdef`. По нему kubelet входит в API-сервер и создаёт заявку на сертификат, объект CertificateSigningRequest из модуля 7. Контроллер одобряет и подписывает заявку, и kubelet получает свой постоянный пропуск, [[deep.node-cert|сертификат узла]]. Весь этот путь называется [[deep.tls-bootstrap|начальной загрузкой TLS]].',
      'A new foreman has arrived at the factory. The office lets people in only with a pass, and the office issues the passes. To break the circle, the shift manager writes a one-time ticket: with it the newcomer gets in once and only to the pass office. There the newcomer fills in a request, the office approves it and issues a permanent pass with their name, and the ticket is no longer needed.\n\nA cluster works the same way. The kubelet of a new machine can talk to the API server only with a certificate signed by the cluster’s certificate authority, and the cluster itself issues certificates. The one-time ticket is a [[deep.bootstrap-token|bootstrap token]], a short password of the form `abcdef.0123456789abcdef`. With it the kubelet logs in to the API server and creates a certificate request, the CertificateSigningRequest object from module 7; a controller approves and signs it, and the kubelet gets its permanent pass, the [[deep.node-cert|node certificate]]. This whole path is called [[deep.tls-bootstrap|TLS bootstrapping]].',
      'hook',
    ),
    text(
      'kubeadm',
      'Кто выписывает талон? В кластере, собранном программой [[deep.kubeadm|kubeadm]], это делает сам kubeadm. Эта программа проекта Kubernetes собирает кластер из машин, где уже стоят kubelet и containerd. `kubeadm init` на первой машине выписывает сертификаты, кладёт манифесты статических подов control plane в `/etc/kubernetes/manifests` и печатает команду для подключения остальных. `kubeadm join` на новой машине проходит начальную загрузку TLS. Токен kubeadm хранит в обычном Secret типа `bootstrap.kubernetes.io/token` в пространстве имён `kube-system`, и действует токен по умолчанию 24 часа: потом контроллер очистки токенов удаляет Secret. Поэтому через день после установки кластера подключить машину старой командой уже нельзя, и токен создают заново. Токен, который больше не нужен, удаляют раньше срока командой `kubeadm token delete` с его идентификатором: вместе с ним исчезает и Secret.\n\nВ терминале ниже вы снова root на cp-1 кластера, которому несколько дней. Посмотрите, какие токены есть сейчас, создайте новый на два часа и получите готовую команду подключения, а затем найдите Secret, в котором kubeadm хранит токен.',
      'Who writes the ticket? In a cluster built with [[deep.kubeadm|kubeadm]], kubeadm itself. It is the Kubernetes project’s tool for building a cluster from machines that already have the kubelet and containerd. `kubeadm init` on the first machine issues the certificates, puts the static pod manifests of the control plane into `/etc/kubernetes/manifests` and prints the command for joining the rest. `kubeadm join` on a new machine goes through TLS bootstrapping. kubeadm keeps the token in an ordinary Secret of type `bootstrap.kubernetes.io/token` in the `kube-system` namespace, and by default a token expires after 24 hours: then the token cleaner controller deletes the Secret. So a day after the cluster was installed the old command no longer joins a machine, and a token is created anew. A token no longer needed is deleted before its time with `kubeadm token delete` and its ID, and the Secret goes with it.\n\nIn the terminal below you are root on cp-1 again, in a cluster a few days old. See which tokens exist now, create a new one for two hours and get a ready join command, then find the Secret where kubeadm keeps the token.',
    ),
    step('tokens', node({ version: 'v1.37.3' }), [
      {
        id: 'create',
        prompt: bi('Создайте токен начальной загрузки, который будет действовать два часа, и получите вместе с ним команду для подключения новой машины.', 'Create a bootstrap token that is valid for two hours and get with it the command for joining a new machine.'),
        check: {
          stdout: /kubeadm join \S+:6443 --token [a-z0-9]{6}\.[a-z0-9]{16} --discovery-token-ca-cert-hash sha256:/,
          // A token that expires within two hours of now (the simulator's clock).
          when: (f) => objects(f).some((o) => o.kind === 'Secret' && o.type === 'bootstrap.kubernetes.io/token' && !!o.data?.expiration && Date.parse(atob(o.data.expiration)) - (nodeFacts(f)?.now ?? 0) <= 2 * 3_600_000 + 60_000),
          fail: [{ if: (f) => !objects(f).some((o) => o.kind === 'Secret' && o.type === 'bootstrap.kubernetes.io/token'), say: bi('Токенов в кластере нет. Их создаёт подкоманда `token` программы kubeadm.', 'The cluster has no tokens. The `token` subcommand of kubeadm creates them.') }],
        },
        hints: {
          H1: bi('`kubeadm token create --help` перечисляет флаги: срок жизни задаёт `--ttl`, а готовую команду печатает ещё один флаг.', '`kubeadm token create --help` lists the flags: `--ttl` sets the lifetime, and another flag prints the ready command.'),
          H2: bi('`kubeadm token create --ttl 2h --print-join-command`', '`kubeadm token create --ttl 2h --print-join-command`'),
        },
        concepts: ['deep.kubeadm', 'deep.bootstrap-token'],
        real: ON_NODE,
      },
      {
        id: 'list',
        prompt: bi('Покажите список токенов и найдите в колонке TTL, сколько ещё будет действовать ваш токен.', 'Show the list of tokens and find in the TTL column how long your token remains valid.'),
        check: { stdout: /TOKEN\s+TTL\s+EXPIRES[\s\S]*\s1h\s/ },
        concepts: ['deep.bootstrap-token'],
        real: ON_NODE,
      },
      {
        id: 'secret',
        prompt: bi('Найдите в `kube-system` Secret, в котором хранится ваш токен, и посмотрите его тип.', 'Find the Secret in `kube-system` that holds your token and look at its type.'),
        check: { stdout: /bootstrap-token-[a-z0-9]{6}\s+bootstrap\.kubernetes\.io\/token|type:\s+bootstrap\.kubernetes\.io\/token|Type:\s+bootstrap\.kubernetes\.io\/token|"type":\s*"bootstrap\.kubernetes\.io\/token"/ },
        hints: { H1: bi('Имя Secret — `bootstrap-token-` и первые шесть знаков токена до точки.', 'The Secret’s name is `bootstrap-token-` plus the first six characters of the token before the dot.') },
        concepts: ['deep.bootstrap-token'],
        real: ON_NODE,
      },
    ]),
    text(
      'csr',
      'Что дальше происходит на новой машине, показывает вывод настоящего кластера kubeadm v1.36.7, записанный для курса. `kubeadm join` пишет конфигурацию kubelet, запускает его и ждёт, пока kubelet пройдёт начальную загрузку TLS. В списке заявок на сертификаты появляется заявка от пользователя `system:bootstrap:v2vtch`: это kubelet, вошедший по токену `v2vtch`. Заявку одобрил не человек: kubeadm при установке привязал группу токенов к роли, которая разрешает такие заявки, а контроллер одобрения в kube-controller-manager проверил это разрешение и одобрил заявку сам. Об этой проверке говорят слова «after SubjectAccessReview» в сообщении об одобрении.\n\nПараметр `--discovery-token-ca-cert-hash` защищает новую машину от подмены. Прежде чем отдать токен, она получает от API-сервера сертификат удостоверяющего центра и сверяет его хеш с хешем, который ей передали вместе с командой. Без этой проверки машина отдала бы токен любому серверу, который выдал бы себя за кластер.',
      'What happens next on the new machine is shown by the output of a real kubeadm v1.36.7 cluster recorded for the course. `kubeadm join` writes the kubelet’s configuration, starts it and waits until the kubelet goes through TLS bootstrapping. A request from the user `system:bootstrap:v2vtch` appears in the list of certificate requests: this is the kubelet that logged in with the token `v2vtch`. No person approved it. At installation kubeadm bound the token group to a role that allows such requests, and the approving controller in kube-controller-manager checked that permission and approved the request by itself. Hence the message “after SubjectAccessReview”.\n\nThe `--discovery-token-ca-cert-hash` parameter protects the new machine from a fake. Before handing over the token, it gets the certificate authority’s certificate from the API server and checks its hash against the one given with the command. Without this check the machine would hand the token to any server that called itself the cluster.',
    ),
    figure('join-output', JOIN_OUT),
    text(
      'cert',
      'Постоянный пропуск kubelet лежит в `/var/lib/kubelet/pki/kubelet-client-current.pem`. Это ссылка на файл, в имени которого дата выпуска: когда kubelet получит новый сертификат, ссылка перейдёт на новый файл. В сертификате важны два поля. Поле O (организация) равно `system:nodes`, и по нему API-сервер относит kubelet к группе узлов. Поле CN (имя) состоит из `system:node:` и имени узла. По этому имени авторизатор Node даёт kubelet права только на поды своего узла и на свой объект Node, а плагин допуска NodeRestriction не даёт ему менять чужие. Поэтому злоумышленник, захвативший один узел, не может с его сертификатом изменить остальной кластер. Прочитайте сертификат узла cp-1 программой openssl и посмотрите, до какого числа он действует.',
      'The kubelet’s permanent pass is at `/var/lib/kubelet/pki/kubelet-client-current.pem`. It is a link to a file whose name holds the issue date: when the kubelet gets a new certificate, the link moves to the new file. Two fields of the certificate matter. The O (organisation) field is `system:nodes`, and by it the API server puts the kubelet into the nodes group. The CN (name) field is `system:node:` plus the node’s name. By this name the Node authorizer gives the kubelet rights only to the pods of its own node and to its own Node object, and the NodeRestriction admission plugin keeps it from changing others. So a captured node cannot rewrite the whole cluster. Read the certificate of the node cp-1 with openssl and see until what date it is valid.',
    ),
    step('node-cert', node({ version: 'v1.37.3' }), [
      {
        id: 'subject',
        prompt: bi('Покажите поля субъекта клиентского сертификата kubelet на cp-1.', 'Show the subject fields of the kubelet’s client certificate on cp-1.'),
        check: { stdout: /subject=O=system:nodes, CN=system:node:cp-1/ },
        hints: {
          H1: bi('Нужна команда `openssl x509 -in ФАЙЛ -noout` с флагом поля, которое нужно показать.', '`openssl x509 -in FILE -noout` and the flag of the field to show.'),
          H2: bi('`openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject`', '`openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject`'),
        },
        concepts: ['deep.node-cert'],
        real: ON_NODE,
      },
      {
        id: 'dates',
        prompt: bi('Покажите, с какого и до какого числа действует этот сертификат.', 'Show from and until what date this certificate is valid.'),
        check: { stdout: /notBefore=.*\nnotAfter=/ },
        concepts: ['deep.node-cert'],
        real: ON_NODE,
      },
    ]),
    quiz('check', 'deep.q.m09-ca-hash', 'deep.q.m09-token-leak'),
    summary(
      'Новая машина входит в кластер по токену начальной загрузки, который kubeadm хранит в Secret в `kube-system` и который по умолчанию действует 24 часа. По токену kubelet отправляет заявку CertificateSigningRequest, контроллер одобряет и подписывает её, и дальше kubelet обращается к API с сертификатом узла `O=system:nodes, CN=system:node:<имя>`. Хеш CA в команде `kubeadm join` защищает новую машину от подставного сервера. Сертификат узла действует год, и в следующем уроке разберём, что происходит, когда сроки сертификатов кончаются.',
      'A new machine joins the cluster with a bootstrap token that kubeadm keeps in a Secret in `kube-system`, for 24 hours by default. With the token the kubelet sends a CertificateSigningRequest, a controller approves and signs it, and from then on the kubelet talks to the API with the node certificate `O=system:nodes, CN=system:node:<name>`. The CA hash in the `kubeadm join` command protects the new machine from a fake server. The node certificate is valid for a year, and the next lesson shows what happens when certificates run out.',
    ),
  ],
};
