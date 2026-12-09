// Module 9, lesson 3 «Сертификаты кластера и их сроки». Core idea: every
// connection inside a kubeadm cluster is mutual TLS with certificates of the
// cluster's own authorities; the authorities are valid for ten years, the leaf
// certificates one year, and nothing renews the leaves of the control plane
// by itself except `kubeadm upgrade apply`. When they run out, kubectl gets
// an x509 error; `kubeadm certs renew` writes new files. kube-apiserver
// reloads its serving certificate from disk by itself, while
// controller-manager and scheduler keep the client certificates embedded in
// their kubeconfigs until their static pods restart, and the learner's
// ~/.kube/config is a copy of admin.conf that has to be copied again. The kubelet's client certificate is the exception: the kubelet
// rotates it itself. Practice on cp-1 of a kubeadm cluster (simulator).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { apiWorks, figure, howto, look, node, nodeFacts, ON_NODE, quiz, step, summary, text } from './shared';

const DAY = 86_400_000;

export const CERTS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m09-renewed-still-broken',
    bi(
      'Администратор выполнил `kubeadm certs renew all`, команда сообщила, что все сертификаты продлены, а `kubectl get nodes` теперь отвечает `error: You must be logged in to the server (Unauthorized)`. Почему?',
      'An administrator ran `kubeadm certs renew all`, the command reported that every certificate was renewed, and `kubectl get nodes` now answers `error: You must be logged in to the server (Unauthorized)`. Why?',
    ),
    options(
      [bi('kubectl входит с клиентским сертификатом из `~/.kube/config`, а это старая копия `admin.conf`, срок которой истёк.', 'kubectl logs in with the client certificate from `~/.kube/config`, an old copy of `admin.conf` whose term has run out.'), bi('kubeadm выписал новый сертификат в `/etc/kubernetes/admin.conf`, но kubectl читает свою копию. Свой серверный сертификат API-сервер уже перечитал сам, поэтому ошибка не x509, а Unauthorized: сервер не принимает просроченный пропуск клиента.', 'kubeadm wrote a new certificate into `/etc/kubernetes/admin.conf`, but kubectl reads its own copy. The API server has already reloaded its serving certificate by itself, so the error is not x509 but Unauthorized: the server does not accept the client’s expired pass.')],
      [bi('API-сервер прочитал свой сертификат при запуске и предъявляет старый, пока его статический под не перезапустят.', 'The API server read its certificate at start and presents the old one until its static pod is restarted.'), bi('kube-apiserver следит за файлом своего серверного сертификата и перечитывает его без перезапуска. К тому же просроченный сертификат сервера дал бы ошибку x509, а не Unauthorized.', 'kube-apiserver watches the file of its serving certificate and reloads it without a restart. Besides, an expired server certificate would give an x509 error, not Unauthorized.')],
      [bi('Продлевать нужно и удостоверяющий центр, иначе новые сертификаты подписаны старым ключом.', 'The certificate authority has to be renewed too, otherwise the new certificates are signed with an old key.'), bi('CA кластера kubeadm действует десять лет, и `renew all` его не трогает. Подпись старым ключом CA действительна, пока действует сам CA.', 'The CA of a kubeadm cluster is valid for ten years, and `renew all` does not touch it. A signature with the CA’s old key is valid as long as the CA itself.')],
    ),
    ['deep.cert-renewal'],
  ),
  mcq(
    'deep.q.m09-yearly-upgrade',
    bi('Кластер kubeadm уже несколько лет обновляют до следующей минорной версии каждые четыре месяца. Сколько раз за это время истекали сертификаты control plane?', 'For several years a kubeadm cluster has been upgraded to the next minor version every four months. How many times have the control plane’s certificates expired in that time?'),
    options(
      [bi('Ни разу, потому что их продлевает каждый `kubeadm upgrade apply`.', 'Never: every `kubeadm upgrade apply` renews them.'), bi('Каждое обновление выписывает сертификаты ещё на год, поэтому кластер, который обновляют чаще раза в год, до истечения не доходит.', 'Every upgrade issues the certificates for another year, so a cluster upgraded more often than once a year never reaches the expiry.')],
      [bi('Раз в год, как у любого кластера kubeadm, независимо от обновлений.', 'Once a year, as in any kubeadm cluster, whatever the upgrades.'), bi('Сроки отсчитываются от последнего выпуска, а выпускает их и `kubeadm upgrade apply`.', 'The terms count from the last issue, and `kubeadm upgrade apply` issues them too.')],
      [bi('Раз в десять лет, когда истекает удостоверяющий центр кластера.', 'Once in ten years, when the cluster’s certificate authority expires.'), bi('Через десять лет истечёт сам CA, но листовые сертификаты действуют год и истекли бы раньше, если бы их не продлевали.', 'In ten years the CA itself expires, but leaf certificates are valid for a year and would expire earlier if nobody renewed them.')],
    ),
    ['deep.cert-renewal', 'deep.cluster-ca'],
  ),
  {
    id: 'deep.q.m09-renew-order',
    kind: 'order',
    prompt: bi('Сертификаты control plane истекли, kubectl на cp-1 отвечает ошибкой x509. Расставьте шаги восстановления по порядку.', 'The control plane’s certificates have expired, and kubectl on cp-1 answers with an x509 error. Put the recovery steps in order.'),
    steps: [
      { id: 'check', text: bi('`kubeadm certs check-expiration` — убедиться, что причина в истёкших сертификатах', '`kubeadm certs check-expiration`: make sure it is the certificates that expired') },
      { id: 'renew', text: bi('`kubeadm certs renew all` — выписать новые файлы', '`kubeadm certs renew all`: issue new files') },
      { id: 'out', text: bi('Вынести манифесты control plane из `/etc/kubernetes/manifests`', 'Move the control-plane manifests out of `/etc/kubernetes/manifests`') },
      { id: 'back', text: bi('Через 20 секунд вернуть манифесты обратно', 'After 20 seconds move the manifests back') },
      { id: 'copy', text: bi('Скопировать новый `/etc/kubernetes/admin.conf` в `~/.kube/config`', 'Copy the new `/etc/kubernetes/admin.conf` to `~/.kube/config`') },
    ],
    explain: bi(
      'Сначала нужно убедиться в причине: та же ошибка x509 бывает от неверных часов на машине. Затем kubeadm выписывает новые файлы. Свой серверный сертификат API-сервер перечитает сам, а controller-manager и scheduler прочитают новые kubeconfig только после перезапуска статических подов. Копия admin.conf нужна последней: после `renew` в `/etc/kubernetes/admin.conf` уже новый сертификат, а в `~/.kube/config` лежит прежняя копия.',
      'First make sure of the cause: the same x509 error comes from a wrong clock on the machine. Then kubeadm issues new files. The API server reloads its serving certificate by itself, while controller-manager and scheduler read their new kubeconfigs only after the static pods are restarted. Copying admin.conf comes last: after `renew` `/etc/kubernetes/admin.conf` already holds the new certificate, while `~/.kube/config` is the earlier copy.',
    ),
    concepts: ['deep.cert-renewal'],
  } as QuizItem,
];

const CHECK_EXPIRATION = `$ kubeadm certs check-expiration
CERTIFICATE                EXPIRES                  RESIDUAL TIME   CERTIFICATE AUTHORITY   EXTERNALLY MANAGED
admin.conf                 Dec 04, 2027 00:18 UTC   364d            ca                      no
apiserver                  Dec 04, 2027 00:18 UTC   364d            ca                      no
apiserver-etcd-client      Dec 04, 2027 00:18 UTC   364d            etcd-ca                 no
apiserver-kubelet-client   Dec 04, 2027 00:18 UTC   364d            ca                      no
controller-manager.conf    Dec 04, 2027 00:18 UTC   364d            ca                      no
etcd-healthcheck-client    Dec 04, 2027 00:18 UTC   364d            etcd-ca                 no
etcd-peer                  Dec 04, 2027 00:18 UTC   364d            etcd-ca                 no
etcd-server                Dec 04, 2027 00:18 UTC   364d            etcd-ca                 no
front-proxy-client         Dec 04, 2027 00:18 UTC   364d            front-proxy-ca          no
scheduler.conf             Dec 04, 2027 00:18 UTC   364d            ca                      no
super-admin.conf           Dec 04, 2027 00:18 UTC   364d            ca                      no

CERTIFICATE AUTHORITY   EXPIRES                  RESIDUAL TIME   EXTERNALLY MANAGED
ca                      Dec 01, 2036 00:05 UTC   9y              no
etcd-ca                 Dec 01, 2036 00:05 UTC   9y              no
front-proxy-ca          Dec 01, 2036 00:05 UTC   9y              no`;

const MANIFESTS_OUT = 'mkdir -p /etc/kubernetes/manifests-off && mv /etc/kubernetes/manifests/*.yaml /etc/kubernetes/manifests-off/';
const MANIFESTS_BACK = 'mv /etc/kubernetes/manifests-off/*.yaml /etc/kubernetes/manifests/';

export const clusterCerts: Lesson = {
  id: 'deep.cluster-certs',
  block: 'deep',
  title: bi('Сертификаты кластера и их сроки', 'Cluster certificates and their terms'),
  summary: bi(
    'Все соединения внутри кластера kubeadm защищены сертификатами трёх собственных удостоверяющих центров. Центры действуют десять лет, а остальные сертификаты один год, и сами они не продлеваются. Через год без обновлений kubectl получает ошибку x509. `kubeadm certs renew all` выписывает новые файлы. API-сервер сам перечитывает свой серверный сертификат, а controller-manager и scheduler читают новые kubeconfig только после перезапуска, и копию admin.conf в `~/.kube/config` нужно обновить отдельно. Клиентский сертификат kubelet продлевает себя сам.',
    'Every connection inside a kubeadm cluster is protected by certificates of three of its own certificate authorities. The authorities are valid for ten years and the other certificates for one year, and they do not renew themselves. After a year without upgrades kubectl gets an x509 error. `kubeadm certs renew all` issues new files. The API server reloads its serving certificate by itself, while controller-manager and scheduler read their new kubeconfigs only after a restart, and the copy of admin.conf in `~/.kube/config` has to be refreshed separately. The kubelet’s client certificate renews itself.',
  ),
  introduces: ['deep.cluster-ca', 'deep.cert-renewal', 'deep.cert-rotation'],
  uses: ['deep.kubeadm', 'deep.node-cert', 'deep.kubelet-config', 'deep.kubelet', 'deep.x509-client', 'deep.apiserver', 'deep.static-pod', 'deep.etcd'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'kubeadm v1.36.7 (deep/module-09/real/04-certs.txt); the kube-lite simulator',
  sources: src([M.kubeadmCerts, M.pki, M.certRotation, M.staticPods]),
  sections: [
    text(
      'idea',
      'Однажды утром кластер, который год работал без внимания, перестаёт отвечать. Узлы на месте, поды работают, никто ничего не менял, а `kubectl get nodes` пишет `x509: certificate has expired or is not yet valid`. Так выглядит самая частая авария кластера, собранного вручную, и причина у неё календарная: ровно год назад kubeadm выписал сертификаты, и сегодня их срок кончился. На заводе из первых уроков у каждого пропуска тоже есть дата, и наутро после неё проходная не пускает никого с таким пропуском, сколько бы лет человек ни проработал на заводе. Эту аварию дежурному приходится чинить под давлением, и о ней часто спрашивают на собеседованиях инженеров, которые обслуживают кластеры.\n\nВ прошлом уроке kubelet получил сертификат узла и стал предъявлять его API-серверу. Так устроено каждое соединение в кластере. API-сервер предъявляет свой сертификат kubectl и kubelet, обращается к etcd и к kubelet со своими клиентскими сертификатами, а controller-manager и scheduler подключаются к API-серверу с сертификатами из своих kubeconfig. Подписывают всё это три собственных [[deep.cluster-ca|удостоверяющих центра кластера]]: `ca` для API-сервера и kubelet, `etcd-ca` для etcd и `front-proxy-ca` для расширений API.',
      'One morning a cluster that ran untended for a year stops answering. The nodes are there, the pods run, nobody changed anything, and `kubectl get nodes` writes `x509: certificate has expired or is not yet valid`. This is the most frequent failure of a self-built cluster, and its cause is the calendar: exactly a year ago kubeadm issued the certificates, and today their term ended. At the factory of the first lessons every pass has an end date too, and the morning after it the gate lets in nobody who carries such a pass, however many years they have worked there. An on-call engineer has to fix this failure under pressure, and interviews for engineers who run clusters often ask about it.\n\nIn the previous lesson the kubelet got its node certificate and began to present it to the API server. Every connection in a cluster works this way. The API server presents its own certificate to kubectl and the kubelet, goes to etcd and to the kubelets with its client certificates, and controller-manager and scheduler log in to the API server with certificates from their kubeconfig files. All of it is signed by three of the [[deep.cluster-ca|cluster’s own certificate authorities]]: `ca` for the API server and the kubelets, `etcd-ca` for etcd and `front-proxy-ca` for API extensions.',
      'hook',
    ),
    text(
      'terms',
      'Сроки у сертификатов разные. Удостоверяющие центры kubeadm выписывает на десять лет, а все остальные сертификаты, которые называют листовыми, на год. Ниже вывод `kubeadm certs check-expiration` на настоящем кластере в день установки: одиннадцать листовых сертификатов с остатком 364 дня и три центра с остатком в девять лет с небольшим. Строки с расширением `.conf` — это сертификаты, встроенные в файлы kubeconfig: `admin.conf` для администратора, `controller-manager.conf` и `scheduler.conf` для компонентов control plane. Строка `super-admin.conf` — запасной kubeconfig с неограниченными правами: его сертификат входит в группу `system:masters`, которую не ограничивают никакие правила RBAC, и им пользуются, только когда `admin.conf` перестал работать.',
      'Their terms differ. kubeadm issues the authorities for ten years and all the other, leaf, certificates for one year. Below is the output of `kubeadm certs check-expiration` on a real cluster on the day of installation: eleven leaf certificates with 364 days left and three authorities with a little over nine years. Rows ending in `.conf` are certificates embedded in kubeconfig files: `admin.conf` for the administrator, `controller-manager.conf` and `scheduler.conf` for the control-plane components. The row `super-admin.conf` is a spare kubeconfig with unlimited rights: its certificate is in the `system:masters` group, which no RBAC rule restricts, and it is used only when `admin.conf` stops working.',
    ),
    figure('check-expiration', CHECK_EXPIRATION),
    text(
      'read',
      'В терминале ниже кластеру 300 дней. Посмотрите, сколько ещё будут действовать его сертификаты, и прочитайте сертификат API-сервера программой openssl: кроме сроков, в нём есть список имён и адресов, по которым к серверу можно обращаться (расширение Subject Alternative Name). Клиент сверяет адрес в своём kubeconfig с этим списком, поэтому новый адрес API-сервера требует нового сертификата.',
      'In the terminal below the cluster is 300 days old. See how long its certificates have left, and read the API server’s certificate with openssl: besides the terms it holds the list of names and addresses by which the server may be reached (the Subject Alternative Name extension). A client checks the address in its kubeconfig against this list, so a new API server address needs a new certificate.',
    ),
    step('expiry', node({ version: 'v1.37.3', age: 300 }), [
      {
        id: 'left',
        prompt: bi('Покажите, когда истекают сертификаты кластера и сколько им осталось.', 'Show when the cluster’s certificates expire and how much time they have left.'),
        check: { stdout: /apiserver\s+\S+ \d\d, \d{4} \d\d:\d\d UTC\s+6\dd\s+ca/ },
        hints: {
          H1: bi('У kubeadm есть подкоманда `certs`, а у неё — проверка сроков.', 'kubeadm has a `certs` subcommand, and it has an expiry check.'),
          H2: bi('`kubeadm certs check-expiration`', '`kubeadm certs check-expiration`'),
        },
        concepts: ['deep.cluster-ca'],
        real: ON_NODE,
      },
      {
        id: 'san',
        prompt: bi('Покажите, по каким именам и адресам можно обращаться к API-серверу, прочитав расширение Subject Alternative Name его сертификата `/etc/kubernetes/pki/apiserver.crt`.', 'Show by which names and addresses the API server may be reached by reading the Subject Alternative Name extension of its certificate `/etc/kubernetes/pki/apiserver.crt`.'),
        check: { stdout: /X509v3 Subject Alternative Name:[\s\S]*IP Address:10\.96\.0\.1/ },
        hints: {
          H1: bi('`openssl x509 -in ФАЙЛ -noout` с флагом `-ext` и именем расширения.', '`openssl x509 -in FILE -noout` with the `-ext` flag and the extension’s name.'),
          H2: bi('`openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName`', '`openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName`'),
        },
        concepts: ['deep.cluster-ca'],
        real: ON_NODE,
      },
    ]),
    ...look('calendar', 'deep.x.m09-certs'),
    text(
      'renewal',
      'Когда сертификат API-сервера истёк, kubectl отвечает `x509: certificate has expired or is not yet valid` и указывает, на сколько текущее время позже срока. Если же истёк клиентский сертификат в kubeconfig, а серверный ещё действует, ответ другой: `You must be logged in to the server (Unauthorized)`, потому что API-сервер не принимает просроченный пропуск. Обе ошибки записаны на настоящем кластере для этого курса.\n\n[[deep.cert-renewal|Продление сертификатов]] делается командой `kubeadm certs renew all`. Она выписывает новые файлы теми же центрами и с теми же именами, а дальше всё зависит от того, как процесс читает свой сертификат. API-сервер следит за файлом своего серверного сертификата и перечитывает его без перезапуска, поэтому kubelet снова подключается к нему почти сразу. controller-manager и scheduler прочитали клиентские сертификаты из своих kubeconfig один раз, при запуске, и продолжают входить со старыми: API-сервер отвечает им Unauthorized, новые поды не попадают на узлы, а ReplicaSet не создаёт замен. Поэтому kubeadm заканчивает словами «You must restart the kube-apiserver, kube-controller-manager, kube-scheduler and etcd». Это статические поды, и перезапускают их через kubelet: манифесты выносят из `/etc/kubernetes/manifests`, kubelet останавливает поды, а через 20 секунд манифесты возвращают, и kubelet запускает поды заново. Остаётся ваш kubectl. Файл `~/.kube/config` — копия `admin.conf`, сделанная при установке, и в нём старый клиентский сертификат. Поэтому после продления kubectl отвечает уже не x509, а Unauthorized, и новый `admin.conf` копируют туда заново.\n\nОбычно до этого не доходит: `kubeadm upgrade apply` продлевает сертификаты управляющего узла при каждом обновлении, и у кластера, который обновляют чаще раза в год, они не истекают. Исключение — ваш `~/.kube/config`: обновление выписывает новый `admin.conf`, но копию в домашней папке не трогает, поэтому её заменяют заново после каждого обновления, иначе через год после установки kubectl получит Unauthorized. А чтобы срок не наступил внезапно, за ним следит мониторинг: задание по расписанию запускает `kubeadm certs check-expiration` и предупреждает за месяц, а сам kube-apiserver показывает в метрике `apiserver_client_certificate_expiration_seconds`, сколько осталось клиентским сертификатам, с которыми к нему приходят.',
      'When the API server’s certificate has expired, kubectl answers `x509: certificate has expired or is not yet valid` and says how far the current time is past the term. If instead the client certificate in the kubeconfig expired while the server’s is still alive, the answer differs: `You must be logged in to the server (Unauthorized)`, because the API server does not accept an expired pass. Both errors were recorded on a real cluster for this course.\n\n[[deep.cert-renewal|Certificate renewal]] is done with `kubeadm certs renew all`. It issues new files with the same authorities and names, and what happens next depends on how each process reads its certificate. The API server watches the file of its serving certificate and reloads it without a restart, so the kubelet reaches it again almost at once. controller-manager and scheduler read the client certificates from their kubeconfigs once, at start, and keep logging in with the old ones: the API server answers them Unauthorized, new pods do not get onto nodes, and ReplicaSets create no replacements. So kubeadm ends with “You must restart the kube-apiserver, kube-controller-manager, kube-scheduler and etcd”. These are static pods, and they are restarted through the kubelet: the manifests are moved out of `/etc/kubernetes/manifests`, the kubelet stops the pods, and after 20 seconds the manifests are moved back and the kubelet starts the pods again. Your kubectl remains. `~/.kube/config` is a copy of `admin.conf` made at installation, and it holds the old client certificate. So after the renewal kubectl answers Unauthorized rather than x509, and the new `admin.conf` is copied again.\n\nUsually it does not come to this: `kubeadm upgrade apply` renews the control-plane node’s certificates at every upgrade, so a cluster upgraded more often than once a year never reaches their expiry. The exception is your `~/.kube/config`: an upgrade writes a new `admin.conf` but leaves the copy in your home directory alone, so the copy is replaced after every upgrade, or a year after installation kubectl gets Unauthorized. To keep the date from arriving by surprise, monitoring watches it: a scheduled job runs `kubeadm certs check-expiration` and warns a month ahead, and kube-apiserver itself reports in the metric `apiserver_client_certificate_expiration_seconds` how long the client certificates it receives have left.',
    ),
    howto(
      'renew-howto',
      'В терминале ниже кластеру 370 дней и его не обновляли. Перематывать время можно командой `cluster ff 20s`: так проходит время, за которое kubelet замечает пропавшие и вернувшиеся манифесты. Вынести и вернуть все манифесты разом удобно так:\n\n```\n' + MANIFESTS_OUT + '\n' + MANIFESTS_BACK + '\n```',
      'In the terminal below the cluster is 370 days old and was never upgraded. Time is fast-forwarded with `cluster ff 20s`: that is how long the kubelet takes to notice removed and returned manifests. Moving all the manifests out and back at once is convenient like this:\n\n```\n' + MANIFESTS_OUT + '\n' + MANIFESTS_BACK + '\n```',
    ),
    step('renew', node({ version: 'v1.37.3', age: 370 }), [
      {
        id: 'see',
        prompt: bi('Попробуйте получить список узлов и прочитайте, что ответил kubectl.', 'Try to list the nodes and read what kubectl answered.'),
        check: { stdout: /x509: certificate has expired or is not yet valid/ },
        concepts: ['deep.cluster-ca'],
        real: ON_NODE,
      },
      {
        id: 'files',
        prompt: bi('Выпишите новые сертификаты control plane.', 'Issue new certificates for the control plane.'),
        check: {
          when: (f) => {
            const n = nodeFacts(f);
            return !!n && ['apiserver', 'admin.conf', 'etcd-server', 'apiserver-etcd-client', 'controller-manager.conf', 'scheduler.conf'].every((k) => n.certs[k]?.valid);
          },
        },
        hints: {
          H1: bi('Та же подкоманда `kubeadm certs`, которая показывала сроки, продлевает и сами сертификаты.', 'The same `kubeadm certs` subcommand that showed the terms can renew.'),
          H2: bi('`kubeadm certs renew all`', '`kubeadm certs renew all`'),
        },
        concepts: ['deep.cert-renewal'],
        real: ON_NODE,
      },
      {
        id: 'back',
        prompt: bi('Верните кластер в работу: `kubectl get nodes` на cp-1 снова показывает узлы, а controller-manager и scheduler входят в API-сервер с новыми сертификатами.', 'Bring the cluster back: `kubectl get nodes` on cp-1 shows the nodes again, and controller-manager and scheduler log in to the API server with the new certificates.'),
        check: {
          when: (f) => apiWorks(f) && !!nodeFacts(f)?.controllers,
          fail: [
            { if: (f) => !nodeFacts(f)?.serving, say: bi('Сертификат API-сервера на диске всё ещё просрочен, поэтому сначала выпишите новые файлы.', 'The API server’s certificate on disk is still expired: issue the new files first.') },
            { if: (f) => !nodeFacts(f)?.admin, say: bi('API-сервер уже предъявляет новый сертификат, но в `~/.kube/config` старый клиентский сертификат. Новый лежит в `/etc/kubernetes/admin.conf`.', 'The API server already presents the new certificate, but `~/.kube/config` holds the old client certificate. The new one is in `/etc/kubernetes/admin.conf`.') },
            { if: (f) => !nodeFacts(f)?.controllers, say: bi('kubectl работает, но controller-manager и scheduler входят с сертификатами, которые прочитали при запуске, и API-сервер отвечает им Unauthorized. Перезапустите статические поды control plane.', 'kubectl works, but controller-manager and scheduler log in with the certificates they read at start, and the API server answers them Unauthorized. Restart the control-plane static pods.') },
          ],
        },
        hints: {
          H1: bi('Скопируйте новый admin.conf в свой kubeconfig и перезапустите статические поды, вынеся манифесты и вернув их через 20 секунд.', 'Copy the new admin.conf into your kubeconfig and restart the static pods by moving the manifests out and back after 20 seconds.'),
          H2: bi('`cp /etc/kubernetes/admin.conf /root/.kube/config`', '`cp /etc/kubernetes/admin.conf /root/.kube/config`'),
        },
        concepts: ['deep.cert-renewal'],
        real: ON_NODE,
      },
    ]),
    text(
      'rotation',
      'Один сертификат кластера обновляется иначе. Клиентский сертификат kubelet, с которым kubelet обращается к API-серверу, тоже действует год, но kubelet продлевает его сам: когда прошло от 70 до 90 процентов срока, он создаёт новую заявку CertificateSigningRequest, кластер одобряет и подписывает её, как в прошлом уроке, и kubelet переключает ссылку `kubelet-client-current.pem` на новый файл. Это называется [[deep.cert-rotation|ротацией сертификатов]], и включает её строка `rotateCertificates: true` в конфигурации kubelet, которую kubeadm ставит по умолчанию. Ротация работает, только пока работает API-сервер: если его сертификат успел истечь, kubelet не может подать заявку, и узлы теряют связь с кластером так же, как ваш kubectl.\n\nСобственный серверный сертификат kubelet, `kubelet.crt`, по умолчанию самоподписанный и не ротируется. Чтобы его тоже подписывал кластер, включают `serverTLSBootstrap: true`, но тогда заявки kubelet на серверные сертификаты должен одобрять администратор или отдельный контроллер, потому что кластер kubeadm сам их не одобряет.',
      'One certificate has a different fate. The kubelet’s client certificate, which it uses to talk to the API server, is also valid for a year, but the kubelet renews it itself: when 70 to 90 percent of the term has passed, it creates a new CertificateSigningRequest, the cluster approves and signs it as in the previous lesson, and the kubelet moves the `kubelet-client-current.pem` link to the new file. This is called [[deep.cert-rotation|certificate rotation]], and the line `rotateCertificates: true` in the kubelet configuration turns it on; kubeadm sets it by default. Rotation works only while the API server works: if its certificate has already expired, the kubelet cannot file a request, and the nodes lose contact with the cluster together with you.\n\nThe kubelet’s own serving certificate, `kubelet.crt`, is self-signed by default and is not rotated. To have the cluster sign it too, `serverTLSBootstrap: true` is set, but then somebody has to approve the kubelet’s requests for serving certificates: kubeadm does not approve them.',
    ),
    step('rotate', node({ version: 'v1.37.3', age: 30 }), [
      {
        id: 'on',
        prompt: bi('Найдите в конфигурации kubelet на cp-1 строку, которая включает ротацию клиентского сертификата.', 'Find the line in the kubelet configuration on cp-1 that turns on rotation of the client certificate.'),
        check: { stdout: /rotateCertificates: true/ },
        hints: { H1: bi('Конфигурация kubelet лежит в `/var/lib/kubelet/config.yaml`, а искать строку в ней удобно командой grep.', 'The kubelet configuration is in `/var/lib/kubelet/config.yaml`; grep is handy for the search.') },
        concepts: ['deep.cert-rotation', 'deep.kubelet-config'],
        real: ON_NODE,
      },
      {
        id: 'rotated',
        prompt: bi('Кластеру 30 дней. Перемотайте время на 300 дней вперёд, чтобы сертификату kubelet было 330 дней, больше 90 процентов срока, и покажите содержимое `/var/lib/kubelet/pki`: kubelet должен был получить второй клиентский сертификат.', 'The cluster is 30 days old. Fast-forward 300 days, so that the kubelet’s certificate is 330 days old, past 90 percent of its term, and show the contents of `/var/lib/kubelet/pki`: the kubelet should have obtained a second client certificate.'),
        check: {
          stdout: /kubelet-client-\d{4}-\d\d-\d\d-\d\d-\d\d-\d\d\.pem[\s\S]*kubelet-client-\d{4}-\d\d-\d\d-\d\d-\d\d-\d\d\.pem/,
          // The kubelet has ordered a new certificate: its end moved far past the end of the one at the start.
          when: (f, s) => {
            const n = nodeFacts(f);
            const was = nodeFacts(s)?.certs['kubelet-client:cp-1']?.notAfter ?? 0;
            return !!n && (n.certs['kubelet-client:cp-1']?.notAfter ?? 0) - was > 200 * DAY;
          },
        },
        hints: { H1: bi('`cluster ff 300d`, затем `ls -l /var/lib/kubelet/pki`.', '`cluster ff 300d`, then `ls -l /var/lib/kubelet/pki`.') },
        concepts: ['deep.cert-rotation'],
        real: ON_NODE,
      },
    ]),
    quiz('check', 'deep.q.m09-renewed-still-broken', 'deep.q.m09-yearly-upgrade', 'deep.q.m09-renew-order'),
    summary(
      'kubeadm выписывает три удостоверяющих центра на десять лет и листовые сертификаты на год. Сроки показывает `kubeadm certs check-expiration`, продлевает `kubeadm certs renew all`, а `kubeadm upgrade apply` продлевает их при каждом обновлении. После продления статические поды control plane перезапускают, вынося и возвращая манифесты, и заново копируют `admin.conf` в `~/.kube/config`. Клиентский сертификат kubelet ротируется сам, пока работает API-сервер. В следующем уроке разберём, как обновляют кластер и какие версии компонентов могут работать вместе.',
      'kubeadm issues three certificate authorities for ten years and the leaf certificates for one year. `kubeadm certs check-expiration` shows the terms, `kubeadm certs renew all` renews them, and `kubeadm upgrade apply` renews them at every upgrade. After a renewal the control-plane static pods are restarted by moving the manifests out and back, and `admin.conf` is copied to `~/.kube/config` again. The kubelet’s client certificate rotates itself while the API server works. The next lesson is about upgrading a cluster and which versions of the components can work together.',
    ),
  ],
};
