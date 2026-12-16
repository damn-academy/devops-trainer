// Module 10, lesson 1 «Путь запроса снаружи до пода». The three ways a team
// publishes a service: by name through the tenant ingress (for its own
// cluster, the ingress-nginx addon in Proxied mode: an ssl-passthrough rule
// in the tenant ingress and a Service to NodePorts 30000/30001 of the nodes
// with the role ingress-nginx), by an address of its own from the MetalLB
// pool (a LoadBalancer Service: `external: true` of a catalog application or
// the LoadBalancer mode of the addon, served by the KubeVirt cloud
// controller), and the TCP Balancer; names in the tenant domain; tenant
// isolation by network policies. The living model «Путь запроса».
// Facts: golden 02-tenants.txt (namespace labels), packages/apps/kubernetes
// (templates/ingress.yaml, helmreleases/ingress-nginx.yaml, NOTES.txt, kccm),
// packages/apps/kubernetes-nodes (roles), packages/apps/postgres
// (external-svc.yaml, values.yaml tls), packages/apps/tcp-balancer, docs v1.8.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { NAMES, S, figure, lesson, look, mcq, more, options, quiz, src, summary, text } from './shared';

export const REQUEST_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m10-way',
    bi('Аналитик хочет подключаться к базе отчётов `reports` клиентом psql со своего ноутбука, а не из кластера. Каким путём команде опубликовать базу?', 'An analyst wants to connect to the reports database `reports` with psql from their laptop, not from the cluster. Which way should the team publish the database?'),
    options(
      [bi('Включить у Postgres `reports` поле `external: true`, чтобы у базы появился свой адрес из пула', 'Turn on the field `external: true` of Postgres `reports`, so that the database gets an address of its own from the pool'), bi('Ingress принимает только HTTP и HTTPS, а psql говорит на протоколе PostgreSQL. Поле `external` создаёт Service типа LoadBalancer, и MetalLB выдаёт ему адрес из пула.', 'Ingress takes only HTTP and HTTPS, while psql speaks the PostgreSQL protocol. The field `external` creates a LoadBalancer Service, and MetalLB gives it an address from the pool.')],
      [bi('Добавить имя базы в `addons.ingressNginx.hosts` кластера front', 'Add the database’s name to `addons.ingressNginx.hosts` of cluster front'), bi('Этот список управляет правилами для кластера front, а база работает в пространстве имён тенанта, и её протокол не HTTP.', 'This list controls the rules for cluster front, while the database runs in the tenant’s namespace, and its protocol is not HTTP.')],
      [bi('Создать Ingress в пространстве имён `tenant-academy`, который ведёт на Service `postgres-reports-rw`', 'Create an Ingress in the namespace `tenant-academy` that leads to the Service `postgres-reports-rw`'), bi('Ingress описывает правила HTTP по имени сайта и пути. Соединение PostgreSQL через него не пройдёт.', 'An Ingress describes HTTP rules by site name and path. A PostgreSQL connection does not get through it.')],
    ),
    ['cozy.external-service'],
  ),
  mcq(
    'cozy.q.c1-m10-role',
    bi('Команда включила в кластере front дополнение ingress-nginx в режиме Proxied, но ни одной группе узлов не дала роль `ingress-nginx`. Что произойдёт?', 'The team turned on the ingress-nginx addon of cluster front in Proxied mode but gave no node group the role `ingress-nginx`. What happens?'),
    options(
      [bi('Кластер установится, но контроллеру ingress-nginx будет негде работать, и запросы к фронтенду не дойдут до кластера', 'The cluster installs, but the ingress-nginx controller has nowhere to run, and requests to the frontend do not reach the cluster'), bi('DaemonSet контроллера выбирает узлы по метке `node-role.kubernetes.io/ingress-nginx`. Без такой группы узлов он не запускает ни одного пода, а чарт этого не запрещает: подсказку даёт только текст NOTES.', 'The controller’s DaemonSet picks nodes by the label `node-role.kubernetes.io/ingress-nginx`. Without such a node group it runs no pods, and the chart does not forbid this: only the NOTES text gives a hint.')],
      [bi('Чарт откажется устанавливаться и покажет ошибку в условиях приложения', 'The chart refuses to install and shows an error in the application’s conditions'), bi('Чарт больше не отказывается из-за этого: в его тексте NOTES сказано, что роль — требование времени работы, а не установки.', 'The chart no longer refuses over this: its NOTES text says the role is a run-time requirement, not an install-time one.')],
      [bi('Платформа сама добавит роль первой группе узлов', 'The platform adds the role to the first node group itself'), bi('Роль задаёт поле `roles` объекта KubernetesNodes, и платформа его не меняет.', 'The role is set by the field `roles` of a KubernetesNodes object, and the platform does not change it.')],
      [bi('Контроллер запустится на узлах control plane кластера', 'The controller runs on the cluster’s control plane nodes'), bi('Control plane кластера тенанта работает в кластере платформы на Kamaji, и узлов control plane в кластере front нет.', 'The control plane of a tenant cluster runs in the platform cluster on Kamaji, and cluster front has no control plane nodes.')],
    ),
    ['cozy.ingress-proxied'],
  ),
  mcq(
    'cozy.q.c1-m10-503',
    bi(`Тестировщик пишет, что \`curl -sS -o /dev/null -w '%{http_code}\\n' https://${NAMES.frontHost}/\` печатает 503. Где искать причину в первую очередь?`, `A tester reports that \`curl -sS -o /dev/null -w '%{http_code}\\n' https://${NAMES.frontHost}/\` prints 503. Where should you look for the cause first?`),
    options(
      [bi('В кластере front: есть ли у Service `web` готовые поды', 'In cluster front: whether Service `web` has ready pods'), bi('Код 503 вернул ingress-nginx кластера front: запрос дошёл до него, расшифровался и нашёл правило Ingress, но отправить его было некому.', 'The code 503 came from the ingress-nginx of cluster front: the request reached it, was decrypted and found the Ingress rule, but there was nobody to send it to.')],
      [bi('В списке `addons.ingressNginx.hosts`, где имени фронтенда нет', 'In the list `addons.ingressNginx.hosts`, which lacks the frontend’s name'), bi('Без имени в списке ingress тенанта не знает правила и отвечает 404, а не 503.', 'Without the name in the list the tenant ingress has no rule and answers 404, not 503.')],
      [bi('В сертификате кластера front', 'In the certificate of cluster front'), bi('С неверным сертификатом curl разорвал бы соединение и кода ответа не получил бы вовсе.', 'With a bad certificate curl would break the connection and get no answer code at all.')],
      [bi('В пуле адресов MetalLB', 'In the MetalLB address pool'), bi('Без адреса curl не установил бы соединение, а здесь ответ пришёл.', 'Without an address curl would not connect, while here an answer came.')],
    ),
    ['cozy.ingress-proxied'],
  ),
  mcq(
    'cozy.q.c1-m10-sslmode',
    bi('У Postgres `reports` включён `external: true`, поле `tls` не задано. Аналитик подключается по внешнему адресу с параметром `sslmode=disable`. Что он получит?', 'Postgres `reports` has `external: true`, and the field `tls` is not set. An analyst connects to the external address with `sslmode=disable`. What do they get?'),
    options(
      [bi('Отказ сервера, потому что при `external: true` чарт по умолчанию пускает только соединения с TLS', 'A refusal from the server, because with `external: true` the chart lets in only TLS connections by default'), bi('Пока `tls.required` не задан, он включён для внешней базы, и чарт пишет в pg_hba правило `hostssl`, а за ним `host all all all reject`. Клиент без шифрования получает отказ.', 'While `tls.required` is not set, it is on for an external database, and the chart writes a `hostssl` rule into pg_hba followed by `host all all all reject`. A client without encryption is refused.')],
      [bi('Обычное подключение без шифрования', 'An ordinary connection without encryption'), bi('Так было бы только при `tls.required: false`.', 'That would happen only with `tls.required: false`.')],
      [bi('Подключение, которое платформа сама переведёт на TLS', 'A connection the platform switches to TLS itself'), bi('Шифрование согласуют клиент и сервер, и с `sslmode=disable` клиент о нём даже не просит.', 'Encryption is agreed between the client and the server, and with `sslmode=disable` the client does not even ask for it.')],
    ),
    ['cozy.external-service'],
  ),
  {
    id: 'cozy.q.c1-m10-isolation',
    kind: 'multi',
    prompt: bi('Что верно для приложений тенанта academy, если их никак не публиковали? Отметьте все верные варианты.', 'Which is true of tenant academy’s applications that were not published in any way? Select all that apply.'),
    options: [
      { id: 'own', text: bi('поды самого тенанта academy подключаются к `postgres-orders-rw`', 'the pods of tenant academy itself connect to `postgres-orders-rw`'), correct: true, why: bi('Внутри своего пространства имён тенант ходит к своим Service без ограничений.', 'Inside its own namespace a tenant reaches its own Services freely.') },
      { id: 'parent', text: bi('родительский тенант может обращаться к приложениям academy', 'the parent tenant can reach the applications of academy'), correct: true, why: bi('Политики, которые Cozystack создаёт с тенантом, пускают трафик от предка к потомкам.', 'The policies Cozystack creates with a tenant let traffic flow from an ancestor to its descendants.') },
      { id: 'sibling', text: bi('соседний тенант подключится к базе academy по имени Service', 'a sibling tenant connects to academy’s database by the Service name'), why: bi('Сетевые политики Cilium не пускают трафик между соседними тенантами.', 'Cilium network policies stop traffic between sibling tenants.') },
      { id: 'internet', text: bi('из интернета базу видно по адресу пода', 'the database can be reached from the internet at the pod’s address'), why: bi('Адреса подов из сети `10.244.0.0/16` наружу не объявляются. Снаружи видно только то, что получило адрес из пула или правило ingress.', 'Pod addresses from `10.244.0.0/16` are not announced outside. From outside you see only what got an address from the pool or an ingress rule.') },
    ],
    concepts: ['cozy.tenant-isolation'],
  },
];

const LABELS = `$ kubectl get namespace tenant-academy --show-labels
NAME             STATUS   AGE   LABELS
tenant-academy   Active   7s    …,namespace.cozystack.io/gateway=,namespace.cozystack.io/host=academy.185-126-159-236.sslip.io,namespace.cozystack.io/ingress=tenant-root,namespace.cozystack.io/monitoring=tenant-root,…`;

const ADDON = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: tenant-academy
spec:
  addons:
    ingressNginx:
      enabled: true
      exposeMethod: Proxied
      hosts:
      - ${NAMES.frontHost}
    certManager:
      enabled: true
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  roles:
  - ingress-nginx`;

const CHART = `# packages/apps/kubernetes/templates/ingress.yaml (Cozystack 1.8.0, trimmed)
kind: Ingress
metadata:
  name: {{ .Release.Name }}-ingress-nginx
  annotations:
    nginx.ingress.kubernetes.io/ssl-passthrough: "true"
spec:
  ingressClassName: "{{ $ingress }}"          # the tenant's ingress, e.g. tenant-root
  rules:
  {{- range .Values.addons.ingressNginx.hosts }}
  - host: {{ . | quote }}
    … backend: service {{ $.Release.Name }}-ingress-nginx, port 443 and 80
---
kind: Service
metadata:
  name: {{ .Release.Name }}-ingress-nginx
spec:
  ports:
  - name: http
    port: 80
    targetPort: 30000
  - name: https
    port: 443
    targetPort: 30001
  selector:
    cluster.x-k8s.io/cluster-name: {{ .Release.Name }}
    node-role.kubernetes.io/ingress-nginx: ""`;

const EXTERNAL = `# packages/apps/postgres/templates/external-svc.yaml (Cozystack 1.8.0, trimmed)
{{- if .Values.external }}
kind: Service
metadata:
  name: {{ .Release.Name }}-external-write
spec:
  type: LoadBalancer
  externalTrafficPolicy: Local
  ports:
  - name: postgres
    port: 5432
  selector:
    cnpg.io/cluster: {{ .Release.Name }}
    role: primary
{{- end }}`;

export const requestPath = lesson({
  slug: 'request-path',
  title: bi('Путь запроса снаружи до пода', 'The path of a request from outside to a pod'),
  summary: bi(
    'Сервис тенанта публикуют тремя путями: по имени через ingress тенанта, своим адресом из пула MetalLB и балансировщиком TCP. Кластер команды встаёт за ingress тенанта в режиме Proxied, база получает свой адрес полем `external: true`. Урок проводит запрос от curl до пода и показывает, где он останавливается и какой ответ получает клиент.',
    'A tenant’s service is published in three ways: by name through the tenant ingress, by an address of its own from the MetalLB pool, and with a TCP balancer. The team’s cluster stands behind the tenant ingress in Proxied mode, and a database gets its own address with `external: true`. The lesson follows a request from curl to a pod and shows where it stops and what answer the client gets.',
  ),
  introduces: ['cozy.app-hostname', 'cozy.ingress-proxied', 'cozy.external-service', 'cozy.tcp-balancer'],
  uses: ['cozy.tenant', 'cozy.tenant-namespace', 'cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-isolation', 'cozy.inherited-service', 'cozy.application', 'k8s.ingress', 'k8s.service', 'k8s.networkpolicy', 'k8s.deployment', 'k8s.addon'],
  minutes: 25,
  sources: src([S.network, S.ingress, S.kubernetesApp, S.kubernetesChart, S.nodesValues, S.postgresApp, S.postgresChart, S.tcpBalancer, S.tcpChart, S.metallb, S.sslip, S.ingressNginx, S.kccm, S.pgSsl]),
  sections: [
    text(
      'hook',
      `Фронтенд команды «Заказы» работает в кластере \`front\`, который вы заказали в модуле 9, но открыть его пока могут только поды самого кластера. Тестировщикам нужен адрес \`https://${NAMES.frontHost}\`, а аналитику финансового отдела нужно подключаться к базе отчётов \`reports\` со своего ноутбука. Урок показывает, каким путём запрос снаружи доходит до пода, какие участки этого пути команда включает сама и на каком участке запрос может остановиться. После него ответ 404, 503 или ошибка сертификата будет говорить вам, где искать причину.`,
      `The frontend of team Orders runs in cluster \`front\`, which you ordered in module 9, but only the cluster’s own pods can open it so far. The testers need the address \`https://${NAMES.frontHost}\`, and an analyst from the finance department needs to connect to the reports database \`reports\` from their laptop. The lesson shows the path a request from outside takes to a pod, which parts of the path the team turns on itself, and where on the path a request can stop. After it, a 404, a 503 or a certificate error will tell you where to look for the cause.`,
      'hook',
    ),
    text(
      'remind',
      'Две части этого пути вы видели в [уроке о сети курса «Основы Cozystack»](#/lesson/cozystack-fundamentals.network-observability). [[cozy.tenant-ingress|Ingress тенанта]] — контроллер, который принимает запросы HTTP и HTTPS и по имени сайта отправляет их дальше; у тенанта academy своего контроллера нет, поэтому работает контроллер корневого тенанта. [[cozy.metallb|MetalLB]] выдаёт этому контроллеру и любому Service типа LoadBalancer внешний адрес из пула платформы. Третьей частью служит имя, по которому клиент находит адрес. Домен тенанта записан в метке его пространства имён, и на записи настоящей установки он выглядел так:',
      'You saw two parts of this path in [the network lesson of the course Cozystack Fundamentals](#/lesson/cozystack-fundamentals.network-observability). The [[cozy.tenant-ingress|tenant ingress]] is the controller that takes HTTP and HTTPS requests and sends them on by site name; tenant academy has no controller of its own, so the root tenant’s controller works. [[cozy.metallb|MetalLB]] gives that controller, and any LoadBalancer Service, an external address from the platform’s pool. The third part is the name by which a client finds the address. The tenant’s domain is in a label of its namespace, and on the recording of a real installation it looked like this:',
    ),
    figure('labels', LABELS),
    text(
      'names',
      `Этот вывод получен от имени администратора платформы, потому что сотруднику тенанта API не показывает метки пространства имён. Домен \`academy.185-126-159-236.sslip.io\` построен от корневого имени платформы, а зона sslip.io отвечает тем адресом, который записан в самом имени, поэтому любое [[cozy.app-hostname|имя приложения в домене тенанта]] ведёт на 185.126.159.236, адрес контроллера ingress. Учебная платформа устроена так же, только её адрес ${NAMES.ingressIp}, а домен тенанта \`${NAMES.tenantHost}\`. В рабочей установке вместо sslip.io стоит своя зона DNS с записью на адрес контроллера.`,
      `This output is what the platform administrator sees: the API does not show a tenant user the namespace labels. The domain \`academy.185-126-159-236.sslip.io\` is built from the platform’s root name, and the sslip.io zone answers with the address written in the name itself, so every [[cozy.app-hostname|application name in the tenant domain]] leads to 185.126.159.236, the address of the ingress controller. The training platform works the same way, only its address is ${NAMES.ingressIp} and the tenant domain is \`${NAMES.tenantHost}\`. A production installation uses a DNS zone of its own with a record for the controller’s address instead of sslip.io.`,
    ),
    text(
      'ways',
      'Команда публикует сервис одним из трёх путей. Первый путь ведёт по имени через ingress тенанта и подходит для сайтов и API по HTTP и HTTPS. Второй путь даёт сервису свой адрес из пула: Service типа LoadBalancer получает адрес от MetalLB, и по этому адресу клиент говорит на любом протоколе TCP, например на протоколе PostgreSQL. Третий путь — приложение каталога [[cozy.tcp-balancer|TCP Balancer]]: HAProxy принимает соединения на портах HTTP и HTTPS и передаёт их на перечисленные адреса, ничего не расшифровывая. Его берут, когда соединения нужно разложить по нескольким машинам или пустить только клиентов из известных сетей.',
      'A team publishes a service in one of three ways. The first way goes by name through the tenant ingress and suits sites and APIs over HTTP and HTTPS. The second way gives the service an address of its own from the pool: a LoadBalancer Service gets an address from MetalLB, and at that address a client speaks any TCP protocol, such as the PostgreSQL protocol. The third way is the catalog application [[cozy.tcp-balancer|TCP Balancer]]: HAProxy takes connections on the HTTP and HTTPS ports and passes them to the listed endpoints without decrypting anything. It is used when connections have to be spread over several machines or only clients from known networks may come in.',
    ),
    quiz('check-way', 'cozy.q.c1-m10-way'),
    text(
      'proxied',
      `Свой кластер команда публикует первым путём. В кластере \`front\` работает собственный контроллер ingress-nginx, его включает дополнение \`addons.ingressNginx\`, и по умолчанию он стоит в [[cozy.ingress-proxied|режиме Proxied]], то есть за ingress тенанта. В поле \`hosts\` команда перечисляет имена, запросы к которым ingress тенанта должен передавать в её кластер. Контроллер кластера работает как DaemonSet только на узлах с меткой \`node-role.kubernetes.io/ingress-nginx\`, а эту метку ставит роль \`ingress-nginx\` в группе узлов KubernetesNodes. Сертификат для имени фронтенда выдаёт cert-manager, которого ставит дополнение \`addons.certManager\`:`,
      `A team publishes its own cluster the first way. Cluster \`front\` runs an ingress-nginx controller of its own, turned on by the addon \`addons.ingressNginx\`, and by default it is in [[cozy.ingress-proxied|Proxied mode]], that is, behind the tenant ingress. In the field \`hosts\` the team lists the names whose requests the tenant ingress should pass to its cluster. The cluster’s controller runs as a DaemonSet only on the nodes labeled \`node-role.kubernetes.io/ingress-nginx\`, and this label comes from the role \`ingress-nginx\` of a KubernetesNodes node group. The certificate for the frontend’s name is issued by cert-manager, which the addon \`addons.certManager\` installs:`,
    ),
    figure('addon', ADDON),
    text(
      'chart',
      'По этим значениям чарт приложения Kubernetes создаёт в пространстве имён тенанта два объекта. Первый — Ingress для ingress тенанта с аннотацией `ssl-passthrough`: контроллер тенанта не расшифровывает поток для имён из `hosts`, а передаёт его как есть. Второй — Service, который ведёт на порты 30000 и 30001 рабочих узлов кластера с ролью ingress-nginx; на этих портах слушает контроллер кластера. Расшифровывает запрос уже кластер `front`, поэтому сертификат принадлежит команде и хранится в её кластере:',
      'From these values the chart of the Kubernetes application creates two objects in the tenant’s namespace. The first is an Ingress for the tenant ingress with the annotation `ssl-passthrough`: the tenant’s controller does not decrypt the stream for the names in `hosts` but passes it on as it is. The second is a Service that leads to ports 30000 and 30001 of the cluster’s workers with the role ingress-nginx, where the cluster’s controller listens. Cluster `front` itself decrypts the request, so the certificate belongs to the team and is kept in its cluster:',
    ),
    figure('chart-out', CHART),
    quiz('check-role', 'cozy.q.c1-m10-role'),
    ...look(
      'request-model',
      'cozy.x.request-path',
      bi(
        'Схема ниже проводит запрос тестировщика от команды curl до пода фронтенда. Верхний ряд — то, что запрос проходит до кластера команды: DNS, адрес MetalLB и ingress тенанта. Нижний ряд справа налево — Service в пространстве имён тенанта, контроллер ingress-nginx кластера `front`, правило Ingress `web` и поды Deployment `web`. Конверт показывает, что передаётся на каждом шаге. Пока на нём замок, поток зашифрован, и из всего запроса видно только имя сайта в поле SNI; в кластере `front` конверт открывается. Под схемой видно, что напечатает curl.',
        'The diagram below follows a tester’s request from the curl command to a pod of the frontend. The top row is what the request passes before the team’s cluster: DNS, the MetalLB address and the tenant ingress. The bottom row, from right to left, is the Service in the tenant’s namespace, the ingress-nginx controller of cluster `front`, the rule of Ingress `web` and the pods of Deployment `web`. The envelope shows what is passed on at each step. While it carries a lock, the stream is encrypted, and only the site’s name in the SNI field shows; the envelope opens in cluster `front`. Under the diagram you see what curl prints.',
      ),
      bi(
        'Нажмите «Проиграть» или листайте кнопкой «Шаг вперёд», и запрос пройдёт от curl до пода и обратно. Щёлкните по любому блоку, чтобы открыть карточку с объяснением и командой. После первого прохода смените в «Параметрах» начало адреса на http:// и число подов. Затем в разделе «Сломать» включайте поломки по одной: перед каждой схема спросит, чем кончится запрос, и остановится там, где остановилась бы настоящая платформа.',
        'Press “Play” or step with “Step forward”, and the request goes from curl to a pod and back. Click any block to open a card with an explanation and a command. After the first pass, change the start of the address to http:// and the number of pods under “Parameters”. Then switch on the breaks under “Break it” one at a time: before each one the diagram asks how the request will end, and it stops where the real platform would.',
      ),
      bi('Коды, которые вы видели на схеме, понадобятся в лабораторной: вы опубликуете фронтенд сами, получите от curl код 200, а потом уберёте поды и увидите 503.', 'You will need the codes you saw in the diagram in the lab: you will publish the frontend yourself, get 200 from curl, and then remove the pods and see 503.'),
    ),
    quiz('check-503', 'cozy.q.c1-m10-503'),
    text(
      'own-address',
      `Второй путь, свой адрес из пула, есть и у кластера, и у приложений каталога. Если перевести дополнение ingress-nginx кластера в режим LoadBalancer, контроллер кластера получит Service типа LoadBalancer. Облачный контроллер KubeVirt, который чарт ставит рядом с каждым кластером тенанта, создаст для него Service в \`tenant-academy\`, и MetalLB выдаст адрес, например ${NAMES.lbIp}. Правило в ingress тенанта при этом исчезнет, поэтому имя нужно связать с новым адресом записью DNS.\n\nПриложения каталога получают [[cozy.external-service|внешний адрес]] полем \`external: true\`. Для Postgres чарт создаёт Service \`postgres-<имя>-external-write\`, который ведёт только на основной экземпляр:`,
      `The second way, an address of its own from the pool, is open to both a cluster and catalog applications. If the cluster’s ingress-nginx addon is switched to LoadBalancer mode, the cluster’s controller gets a LoadBalancer Service. The KubeVirt cloud controller, which the chart installs next to every tenant cluster, creates a Service for it in \`tenant-academy\`, and MetalLB gives it an address such as ${NAMES.lbIp}. The rule in the tenant ingress disappears at the same time, so the name has to be tied to the new address with a DNS record.\n\nCatalog applications get an [[cozy.external-service|external address]] with the field \`external: true\`. For Postgres the chart creates the Service \`postgres-<name>-external-write\`, which leads only to the primary:`,
    ),
    figure('external', EXTERNAL),
    text(
      'external-tls',
      'Внешний адрес видят все, кто может до него дотянуться, поэтому чарт Postgres защищает его шифрованием. Пока поле `tls.required` не задано, оно включено для внешней базы: чарт пишет в правила доступа PostgreSQL (pg_hba) строку `hostssl` для соединений с TLS, а за ней `host all all all reject`, и клиент без шифрования получает отказ. Клиент подключается с параметром `sslmode=require`, а пароль пользователя команда выдаёт через Credentials API, как в модуле 3. Когда внешний доступ больше не нужен, поле `external` выключают, и Service вместе с адресом исчезает.',
      'An external address is visible to anyone who can reach it, so the Postgres chart protects it with encryption. While the field `tls.required` is not set, it is on for an external database: the chart writes a `hostssl` line for TLS connections into PostgreSQL’s access rules (pg_hba), followed by `host all all all reject`, and a client without encryption is refused. A client connects with `sslmode=require`, and the team issues the user’s password through the Credentials API, as in module 3. When external access is no longer needed, the field `external` is turned off, and the Service goes away together with the address.',
    ),
    quiz('check-sslmode', 'cozy.q.c1-m10-sslmode'),
    text(
      'isolation',
      'Всё, что команда не опубликовала, остаётся внутри. [[cozy.tenant-isolation|Изоляция тенантов]] из курса «Основы Cozystack» работает и здесь: сетевые политики Cilium, которые Cozystack создаёт с каждым тенантом, пускают трафик внутри тенанта и от предка к потомкам, но не между соседними тенантами. Адреса подов из сети `10.244.0.0/16` наружу не объявляются. Поэтому база `orders` без поля `external` доступна только сервисам тенанта academy и его родителя, а снаружи до неё не дотянуться.',
      'Whatever the team did not publish stays inside. [[cozy.tenant-isolation|Tenant isolation]] from the course Cozystack Fundamentals works here too: the Cilium network policies Cozystack creates with every tenant let traffic flow inside a tenant and from an ancestor to its descendants, but not between sibling tenants. Pod addresses from `10.244.0.0/16` are not announced outside. So the database `orders` without the field `external` is reachable only by the services of tenant academy and its parent, and it cannot be reached from outside.',
    ),
    quiz('check-isolation', 'cozy.q.c1-m10-isolation'),
    ...more(
      text(
        'tcp',
        'TCP Balancer пригодится, когда сервис работает не в подах, а, например, на виртуальных машинах тенанта, и соединения нужно разложить между ними. В поле `httpAndHttps.endpoints` перечисляют адреса машин, в `targetPorts` — их порты, а режим `tcp-with-proxy` добавляет к соединению заголовок PROXY с адресом клиента. Поля `whitelistHTTP` и `whitelist` пускают только клиентов из перечисленных сетей, а `external: true` даёт балансировщику свой адрес из пула.',
        'A TCP Balancer helps when a service runs not in pods but, for example, on the tenant’s virtual machines, and connections have to be spread over them. The field `httpAndHttps.endpoints` lists the machines’ addresses, `targetPorts` their ports, and the mode `tcp-with-proxy` adds a PROXY header with the client’s address to the connection. The fields `whitelistHTTP` and `whitelist` let in only clients from the listed networks, and `external: true` gives the balancer an address of its own from the pool.',
      ),
    ),
    summary(
      'Сайты и API по HTTP и HTTPS публикуют по имени через ingress тенанта, а кластер команды встаёт за ним в режиме Proxied: имена из `addons.ingressNginx.hosts` контроллер тенанта передаёт нерасшифрованными на узлы кластера с ролью ingress-nginx, а сертификат выдаёт сама команда. Свой адрес из пула получает Service типа LoadBalancer, у Postgres его включает поле `external: true`, и сервер тогда требует TLS. Код 404 от ingress тенанта означает, что правила для имени нет, 503 от кластера — что у Service нет подов, а ошибка сертификата — что запрос не расшифровали в кластере команды.',
      'Sites and APIs over HTTP and HTTPS are published by name through the tenant ingress, and the team’s cluster stands behind it in Proxied mode: the tenant’s controller passes the names in `addons.ingressNginx.hosts` undecrypted to the cluster’s nodes with the role ingress-nginx, and the team issues the certificate itself. A LoadBalancer Service gets an address of its own from the pool; for Postgres the field `external: true` turns it on, and the server then requires TLS. A 404 from the tenant ingress means there is no rule for the name, a 503 from the cluster means the Service has no pods, and a certificate error means the request was not decrypted in the team’s cluster.',
    ),
  ],
});
