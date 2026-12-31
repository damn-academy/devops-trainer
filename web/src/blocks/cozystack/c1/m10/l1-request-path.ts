// Module 10, lesson 1 «Путь запроса снаружи до пода». The three ways a team
// publishes a service, and the first of them in detail: by name through the
// tenant ingress (for its own cluster, the ingress-nginx addon in Proxied
// mode: an ssl-passthrough rule in the tenant ingress and a Service to
// NodePorts 30000/30001 of the nodes with the role ingress-nginx; a role added
// to a running node group rolls its machines, the template name being a hash
// of its content), the certificate from cert-manager named by Ingress web,
// names in the tenant domain, the answers that show where a request stopped
// (without -k a missing rule also ends in a certificate error), and tenant
// isolation by network policies. The living model «Путь запроса». The second
// and the third way (an address from the pool, the TCP Balancer) are lesson 2,
// l2-own-address.ts, right before the lab c1.db-external.
// Facts: golden 02-tenants.txt (namespace labels; the recorded host and
// address of the stand are replaced with the fictional
// academy.vellum.example.org and 203.0.113.10), packages/apps/kubernetes
// (templates/ingress.yaml, helmreleases/ingress-nginx.yaml, NOTES.txt),
// packages/apps/kubernetes-nodes (values.yaml minReplicas 0, nodegroup.yaml:
// roles in the machine template labels, the content-hash template name,
// RollingUpdate maxSurge 1), packages/extra/ingress (default certificate only
// with a wildcard secret), docs v1.8.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { NAMES, S, figure, lesson, look, mcq, options, quiz, src, summary, text } from './shared';

export const REQUEST_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m10-hostname',
    bi(
      'Тестировщик открывает `https://reports.academy.192-168-100-201.sslip.io`, хотя приложения с таким именем в тенанте нет. К какому адресу подключится его браузер?',
      'A tester opens `https://reports.academy.192-168-100-201.sslip.io`, although the tenant has no application with that name. Which address does the browser connect to?',
    ),
    options(
      [bi('К 192.168.100.201, адресу контроллера ingress', 'To 192.168.100.201, the address of the ingress controller'), bi('Зона sslip.io отвечает адресом, записанным в самом имени, и не знает, какие приложения есть в тенанте. Есть ли правило для имени, решает уже контроллер ingress.', 'The sslip.io zone responds with the address written in the name itself and knows nothing about the tenant’s applications. Whether the name has a rule is decided by the ingress controller.')],
      [bi('Ни к какому: DNS не найдёт имя, которого нет в тенанте', 'To none: DNS does not find a name the tenant does not have'), bi('Зона sslip.io не хранит списка имён, она вычисляет адрес из самого имени.', 'The sslip.io zone keeps no list of names; it computes the address from the name itself.')],
      [bi('К адресу пода приложения `reports` в пространстве имён тенанта', 'To the address of a pod of application `reports` in the tenant’s namespace'), bi('Адреса подов снаружи не видны, а имя в домене тенанта всегда ведёт к контроллеру ingress.', 'Pod addresses are not visible from outside, and a name in the tenant domain always points to the ingress controller.')],
    ),
    ['cozy.app-hostname'],
  ),
  mcq(
    'cozy.q.c1-m10-role',
    bi('Команда включила в кластере front дополнение ingress-nginx в режиме Proxied, но ни одной группе узлов не дала роль `ingress-nginx`. Что произойдёт?', 'The team turned on the ingress-nginx addon of the front cluster in Proxied mode but gave no node group the `ingress-nginx` role. What happens?'),
    options(
      [bi('Кластер установится, но контроллеру ingress-nginx будет негде работать', 'The cluster installs, but the ingress-nginx controller has nowhere to run'), bi('DaemonSet контроллера выбирает узлы по метке `node-role.kubernetes.io/ingress-nginx`. Без такой группы узлов он не запускает ни одного пода, а чарт этого не запрещает: подсказку даёт только текст NOTES.', 'The controller’s DaemonSet picks nodes by the `node-role.kubernetes.io/ingress-nginx` label. Without such a node group it runs no pods, and the chart does not forbid this: only the NOTES text gives a hint.')],
      [bi('Чарт откажется устанавливаться и покажет ошибку в условиях приложения', 'The chart installation fails and shows an error in the application’s conditions'), bi('Чарт больше не отказывается из-за этого: в его тексте NOTES сказано, что роль нужна для работы контроллера, а не для установки.', 'The chart no longer rejects over this: its NOTES text says the role is a run-time requirement, not an install-time one.')],
      [bi('Платформа сама добавит роль первой группе узлов', 'The platform adds the role to the first node group itself'), bi('Роль задаёт поле `roles` объекта KubernetesNodes, и платформа его не меняет.', 'The role is set by the `roles` field of a KubernetesNodes object, and the platform does not change it.')],
      [bi('Контроллер запустится на узлах control plane кластера', 'The controller runs on the cluster’s control plane nodes'), bi('Control plane кластера тенанта работает в кластере платформы на Kamaji, и узлов control plane в кластере front нет.', 'The control plane of a tenant cluster runs in the platform cluster on Kamaji, and the front cluster has no control plane nodes.')],
    ),
    ['cozy.ingress-proxied'],
  ),
  mcq(
    'cozy.q.c1-m10-503',
    bi(`Тестировщик пишет, что \`curl -sS -o /dev/null -w '%{http_code}\\n' https://${NAMES.frontHost}/\` печатает 503. Где искать причину в первую очередь?`, `A tester reports that \`curl -sS -o /dev/null -w '%{http_code}\\n' https://${NAMES.frontHost}/\` prints 503. Where should you look for the cause first?`),
    options(
      [bi('В кластере front: есть ли у Service `web` готовые поды', 'In the front cluster: whether Service `web` has ready pods'), bi('Код 503 вернул ingress-nginx кластера front: запрос дошёл до него, расшифровался и нашёл правило Ingress, но отправить его было некому.', 'The 503 response came from the ingress-nginx of the front cluster: the request reached it, was decrypted and found the Ingress rule, but there was nobody to send it to.')],
      [bi('В списке `addons.ingressNginx.hosts`, где имени фронтенда нет', 'In the list `addons.ingressNginx.hosts`, which lacks the frontend’s name'), bi('Без имени в списке у контроллера ingress тенанта нет правила, и до 503 дело не дойдёт: с ключом -k curl получит от него 404, а без ключа остановится раньше на чужом сертификате.', 'Without the name in the list the tenant ingress controller has no rule, and it never gets to 503: with -k curl gets 404 from it, and without the flag it stops earlier on a certificate issued for another name.')],
      [bi('В сертификате кластера front', 'In the certificate of the front cluster'), bi('С неверным сертификатом curl разорвал бы соединение и кода ответа не получил бы вовсе.', 'With a bad certificate curl would break the connection and get no status code at all.')],
      [bi('В пуле адресов MetalLB', 'In the MetalLB address pool'), bi('Без адреса curl не установил бы соединение, а здесь ответ пришёл.', 'Without an address curl would not connect, while here a response came.')],
    ),
    ['cozy.ingress-proxied'],
  ),
  {
    id: 'cozy.q.c1-m10-isolation',
    kind: 'multi',
    prompt: bi('Что верно для приложений тенанта academy, если их никак не публиковали?', 'Which is true of the academy tenant’s applications that were not published in any way?'),
    options: [
      { id: 'own', text: bi('поды самого тенанта academy подключаются к `postgres-orders-rw`', 'the pods of the academy tenant itself connect to `postgres-orders-rw`'), correct: true, why: bi('Внутри своего пространства имён тенант обращается к своим Service без ограничений.', 'Inside its own namespace a tenant reaches its own Services freely.') },
      { id: 'parent', text: bi('родительский тенант может обращаться к приложениям academy', 'the parent tenant can reach the applications of academy'), correct: true, why: bi('Политики, которые Cozystack создаёт с тенантом, пускают трафик от родительского тенанта к дочерним.', 'The policies Cozystack creates with a tenant let traffic flow from a parent tenant to its children.') },
      { id: 'sibling', text: bi('соседний тенант подключится к базе academy по имени Service', 'a sibling tenant connects to academy’s database by the Service name'), why: bi('Сетевые политики Cilium не пускают трафик между соседними тенантами.', 'Cilium network policies stop traffic between sibling tenants.') },
      { id: 'internet', text: bi('из интернета базу видно по адресу пода', 'the database can be reached from the internet at the pod’s address'), why: bi('Адреса подов из сети `10.244.0.0/16` наружу не объявляются. Снаружи видно только то, что получило адрес из пула или правило ingress.', 'Pod addresses from `10.244.0.0/16` are not advertised outside the cluster. From outside you see only what got an address from the pool or an ingress rule.') },
    ],
    concepts: ['cozy.tenant-isolation'],
  },
];

const LABELS = `$ kubectl get namespace tenant-academy --show-labels
NAME             STATUS   AGE   LABELS
tenant-academy   Active   7s    …,namespace.cozystack.io/gateway=,namespace.cozystack.io/host=academy.vellum.example.org,namespace.cozystack.io/ingress=tenant-root,namespace.cozystack.io/monitoring=tenant-root,…`;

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
  minReplicas: 2
  maxReplicas: 3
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

const INGRESS_WEB = `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  annotations:
    cert-manager.io/cluster-issuer: academy-ca   # the ClusterIssuer that signs it
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ${NAMES.frontHost}
    secretName: front-tls                        # cert-manager writes it here
  rules:
  - host: ${NAMES.frontHost}
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80`;

export const requestPath = lesson({
  slug: 'request-path',
  title: bi('Путь запроса снаружи до пода', 'The path of a request from outside to a pod'),
  summary: bi(
    'Сервис тенанта публикуют тремя путями: по имени через ingress тенанта, своим адресом из пула MetalLB и балансировщиком TCP. Урок разбирает первый путь: кластер тенанта встаёт за ingress тенанта в режиме Proxied, а сертификат для имени выдаёт cert-manager в кластере тенанта. Он проводит запрос от curl до пода и показывает, где он останавливается и какой ответ получает клиент.',
    'A tenant’s service is exposed in three ways: by name through the tenant ingress, by an address of its own from the MetalLB pool, and with a TCP balancer. The lesson covers the first way: the tenant cluster sits behind the tenant ingress in Proxied mode, and cert-manager in the tenant cluster issues the certificate for the name. It follows a request from curl to a pod and shows where it stops and what response the client gets.',
  ),
  introduces: ['cozy.app-hostname', 'cozy.ingress-proxied'],
  uses: ['cozy.tenant', 'cozy.tenant-namespace', 'cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-isolation', 'cozy.inherited-service', 'cozy.application', 'k8s.ingress', 'k8s.service', 'k8s.networkpolicy', 'k8s.deployment', 'k8s.addon'],
  minutes: 20,
  sources: src([S.network, S.ingress, S.kubernetesApp, S.kubernetesChart, S.nodesValues, S.metallb, S.sslip, S.ingressNginx, S.certManager, S.curl]),
  sections: [
    text(
      'hook',
      `Фронтенд команды «Заказы» работает в кластере \`front\`, который вы заказали в модуле 9, но открыть его пока могут только поды самого кластера. Тестировщикам нужен адрес \`https://${NAMES.frontHost}\`, а аналитику финансового отдела нужно подключаться к базе отчётов \`reports\` со своего ноутбука. Урок показывает, каким путём запрос снаружи доходит до пода, какие участки этого пути команда включает сама и на каком участке запрос может остановиться. После него ответ 404, 503 или ошибка сертификата будет говорить вам, где искать причину.`,
      `The frontend of the Orders team runs in the \`front\` cluster, which you ordered in module 9, but only the cluster’s own pods can open it so far. The testers need the address \`https://${NAMES.frontHost}\`, and an analyst from the finance department needs to connect to the \`reports\` database from their laptop. The lesson shows the path a request from outside takes to a pod, which parts of the path the team turns on itself, and where on the path a request can stop. After it, a 404, a 503 or a certificate error will tell you where to look for the cause.`,
      'hook',
    ),
    text(
      'remind',
      'Две части этого пути вы видели в [уроке о сети курса «Основы Cozystack»](#/lesson/cozystack-fundamentals.network-observability). [[cozy.tenant-ingress|Контроллер ingress тенанта]] принимает запросы HTTP и HTTPS и по имени сайта отправляет их дальше; у тенанта academy своего контроллера нет, поэтому работает контроллер корневого тенанта. [[cozy.metallb|MetalLB]] выдаёт этому контроллеру и любому Service типа LoadBalancer внешний адрес из пула платформы. Третьей частью служит имя, по которому клиент находит адрес. Домен тенанта записан в метке его пространства имён, и на записи настоящей установки он выглядел так:',
      'You saw two parts of this path in [the networking lesson in Cozystack Fundamentals](#/lesson/cozystack-fundamentals.network-observability). The [[cozy.tenant-ingress|tenant ingress]] controller takes HTTP and HTTPS requests and sends them on by site name; the academy tenant has no controller of its own, so the root tenant’s controller handles the request. [[cozy.metallb|MetalLB]] gives that controller, and any LoadBalancer Service, an external address from the platform’s pool. The third part is the name by which a client finds the address. The tenant’s domain is in a label of its namespace, and on the recording of a real installation it looked like this:',
    ),
    figure('labels', LABELS),
    text(
      'names',
      `Этот вывод получен от имени администратора кластера, потому что API-сервер не показывает сотрудникам тенанта метки пространства имён. Сотрудник тенанта прочитает ту же метку у объекта TenantNamespace, который cozystack-api показывает ему для каждого пространства имён его тенанта: команда \`kubectl get tenantnamespaces.core.cozystack.io tenant-academy -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/host}'\` печатает домен тенанта. Домен \`academy.vellum.example.org\` построен от корневого имени платформы \`vellum.example.org\`, а зона DNS платформы направляет все имена под \`vellum.example.org\` на 203.0.113.10, адрес контроллера ingress, поэтому любое [[cozy.app-hostname|имя приложения в домене тенанта]] ведёт на этот адрес. Учебная платформа устроена так же, только своей зоны DNS у неё нет: её домен тенанта \`${NAMES.tenantHost}\` обслуживает зона sslip.io, которая отвечает адресом, записанным в самом имени, то есть ${NAMES.ingressIp}.`,
      `This output is what the cluster administrator sees: the API server does not show tenant users the namespace labels. A tenant user reads the same label on the TenantNamespace object, which cozystack-api shows for every namespace of the user’s tenant: \`kubectl get tenantnamespaces.core.cozystack.io tenant-academy -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/host}'\` prints the tenant’s domain. The domain \`academy.vellum.example.org\` is built from the platform’s root name \`vellum.example.org\`, and the platform’s DNS zone points every name under \`vellum.example.org\` to 203.0.113.10, the address of the ingress controller, so every [[cozy.app-hostname|application name in the tenant domain]] leads to that address. The training platform works the same way, except that it has no DNS zone of its own: its tenant domain \`${NAMES.tenantHost}\` is served by the sslip.io zone, which answers with the address written in the name itself, that is ${NAMES.ingressIp}.`,
    ),
    quiz('check-hostname', 'cozy.q.c1-m10-hostname'),
    text(
      'ways',
      'Команда публикует сервис одним из трёх путей. Первый путь ведёт по имени через ingress тенанта и подходит для сайтов и API по HTTP и HTTPS. Второй путь даёт сервису свой адрес из пула: Service типа LoadBalancer получает адрес от MetalLB, и по этому адресу клиент может работать по любому протоколу TCP, например по протоколу PostgreSQL. Третий путь — приложение каталога TCP Balancer: HAProxy принимает соединения на портах HTTP и HTTPS и передаёт их на перечисленные адреса, ничего не расшифровывая. Этот урок проводит запрос первым путём, а второй и третий разбирает следующий урок, перед лабораторной о внешнем адресе базы.',
      'A team publishes a service in one of three ways. The first way goes by name through the tenant ingress and suits sites and APIs over HTTP and HTTPS. The second way gives the service an address of its own from the pool: a LoadBalancer Service gets an address from MetalLB, and at that address a client can use any TCP protocol, such as PostgreSQL’s. The third way is the catalog application TCP Balancer: HAProxy takes connections on the HTTP and HTTPS ports and passes them to the listed endpoints without decrypting anything. This lesson follows a request along the first way, and the next lesson, right before the lab on a database’s external address, covers the second and the third.',
    ),
    text(
      'proxied',
      `Свой кластер команда публикует первым путём. В кластере \`front\` работает собственный контроллер ingress-nginx, его включает дополнение \`addons.ingressNginx\`, и по умолчанию он стоит в [[cozy.ingress-proxied|режиме Proxied]], то есть за ingress тенанта. В поле \`hosts\` команда перечисляет имена, запросы к которым ingress тенанта должен передавать в её кластер. Контроллер кластера работает как DaemonSet только на узлах с меткой \`node-role.kubernetes.io/ingress-nginx\`, а эту метку ставит роль \`ingress-nginx\` в группе узлов KubernetesNodes. Сертификат для имени фронтенда выдаёт cert-manager, который ставит дополнение \`addons.certManager\`:`,
      `A team publishes its own cluster the first way. The \`front\` Cluster runs an ingress-nginx controller of its own, turned on by the addon \`addons.ingressNginx\`, and by default it is in [[cozy.ingress-proxied|Proxied mode]], that is, behind the tenant ingress. In the \`hosts\` field the team lists the names whose requests the tenant ingress should pass to its cluster. The cluster’s controller runs as a DaemonSet only on the nodes labeled \`node-role.kubernetes.io/ingress-nginx\`, and this label comes from the \`ingress-nginx\` role of a KubernetesNodes node group. The certificate for the frontend’s name is issued by cert-manager, which the addon \`addons.certManager\` installs:`,
    ),
    figure('addon', ADDON),
    text(
      'rollout',
      'У группы узлов в примере заданы `minReplicas: 2` и `maxReplicas: 3`. По умолчанию у KubernetesNodes `minReplicas: 0`, а cluster-autoscaler не добавляет узел ради пода DaemonSet, поэтому без нижней границы группа может остаться без машин, и контроллеру будет негде работать. Если роль добавляют группе, которая уже работает, платформа меняет шаблон её рабочих машин. Имя шаблона строится из хеша его содержимого, поэтому новая роль даёт новый шаблон, и платформа по одной заменяет машины группы новыми, уже с меткой; поды на это время переезжают на новые узлы. Условие Ready приложения Kubernetes за этой заменой не следит, поэтому готовность проверяют по группе узлов и по списку узлов кластера:\n\n```\nkubectl get kubernetesnodes front-workers -n tenant-academy\nkubectl --context front get nodes\n```\n\nСтолбец `ROLES` kubectl заполняет по меткам `node-role.kubernetes.io/<роль>`, поэтому у новых узлов в нём стоит `ingress-nginx`. В рабочем кластере роль добавляют в часы с небольшой нагрузкой.',
      'The node group in the example has `minReplicas: 2` and `maxReplicas: 3`. By default a KubernetesNodes object has `minReplicas: 0`, and cluster-autoscaler does not add a node for a DaemonSet pod, so without a lower bound the group may stay without machines, and the controller has nowhere to run. If the role is added to a group that is already running, the platform changes the template of its workers. The template’s name is built from a hash of its content, so a new role gives a new template, and the platform replaces the group’s machines one at a time with new ones that carry the label; the pods move to the new nodes meanwhile. The Ready condition of the Kubernetes application does not follow this replacement, so readiness is checked on the node group and on the cluster’s node list:\n\n```\nkubectl get kubernetesnodes front-workers -n tenant-academy\nkubectl --context front get nodes\n```\n\nkubectl fills the `ROLES` column from the labels `node-role.kubernetes.io/<role>`, so the new nodes show `ingress-nginx` there. In a production cluster the role is added at an hour of low load.',
    ),
    text(
      'chart',
      'По этим значениям чарт приложения Kubernetes создаёт в пространстве имён тенанта два объекта. Первый — Ingress для ingress тенанта с аннотацией `ssl-passthrough`: контроллер тенанта не расшифровывает поток для имён из `hosts`, а передаёт его как есть. Второй — Service, который ведёт на порты 30000 и 30001 рабочих узлов кластера с ролью ingress-nginx; на этих портах слушает контроллер кластера. Расшифровывает запрос уже кластер `front`, поэтому сертификат принадлежит команде и хранится в её кластере:',
      'From these values the chart of the Kubernetes application creates two objects in the tenant’s namespace. The first is an Ingress for the tenant ingress with the `ssl-passthrough` annotation: the tenant’s controller does not decrypt the stream for the names in `hosts` but passes it on as it is. The second is a Service that points to ports 30000 and 30001 of the cluster’s workers with the role ingress-nginx, where the cluster’s controller listens. The `front` cluster itself decrypts the request, so the certificate belongs to the team and is kept in its cluster:',
    ),
    figure('chart-out', CHART),
    quiz('check-role', 'cozy.q.c1-m10-role'),
    text(
      'cert',
      'Сертификат для имени фронтенда выдаёт cert-manager в кластере `front`, и просит его об этом сам Ingress `web`. Аннотация `cert-manager.io/cluster-issuer` называет ClusterIssuer, который подписывает сертификат, а раздел `tls` перечисляет имена и называет секрет, куда cert-manager положит сертификат и ключ. Из этого же секрета ingress-nginx кластера берёт сертификат, который предъявляет клиенту. Пока у Ingress есть раздел `tls`, контроллер по умолчанию не отдаёт этот сайт по HTTP: на запрос по http:// он отвечает кодом 308 и адресом той же страницы по HTTPS.',
      'cert-manager in the `front` cluster issues the certificate for the frontend’s name, and the `web` Ingress itself asks for it. The `cert-manager.io/cluster-issuer` annotation names the ClusterIssuer that signs the certificate, and the `tls` section lists the names and names the secret where cert-manager puts the certificate and the key. The cluster’s ingress-nginx takes the certificate it shows to clients from the same secret. While the Ingress has a `tls` section, the controller does not serve the site over HTTP by default: it responds to an http:// request with 308 and the address of the same page over HTTPS.',
    ),
    figure('ingress-web', INGRESS_WEB),
    ...look(
      'request-model',
      'cozy.x.request-path',
      bi(
        'Схема ниже проводит запрос тестировщика от команды curl до пода фронтенда. Верхний ряд — то, что запрос проходит до кластера тенанта: DNS, адрес MetalLB и ingress тенанта. Нижний ряд справа налево — Service в пространстве имён тенанта, контроллер ingress-nginx кластера `front`, правило Ingress `web` и поды Deployment `web`. Конверт показывает, что передаётся на каждом шаге. Пока на нём замок, поток зашифрован, и из всего запроса видно только имя сайта в поле `SNI`; в кластере `front` конверт открывается. Под схемой видно, что напечатает curl.',
        'The diagram below follows a tester’s request from the curl command to a pod of the frontend. The top row is what the request passes before the tenant cluster: DNS, the MetalLB address and the tenant ingress. The bottom row, from right to left, is the Service in the tenant’s namespace, the ingress-nginx controller of the `front` cluster, the rule of Ingress `web` and the pods of Deployment `web`. The envelope shows what is passed on at each step. While it carries a lock, the stream is encrypted, and only the site’s name in the SNI field shows; the envelope opens in the `front` cluster. Under the diagram you see what curl prints.',
      ),
      bi(
        'Нажмите «Проиграть» или листайте кнопкой «Шаг вперёд», и запрос пройдёт от curl до пода и обратно. Щёлкните по любому блоку, чтобы открыть карточку с объяснением и командой. После первого прохода смените в группе «Запрос» начало адреса на http://, а в группе «Кластер front» число подов. Затем в разделе «Сломать» включайте поломки по одной: перед каждой схема спросит, чем кончится запрос, и остановится там, где остановилась бы настоящая платформа.',
        'Press “Play” or step with “Step forward”, and the request goes from curl to a pod and back. Click any block to open a card with an explanation and a command. After the first pass, change the start of the address to http:// under “The request” and the number of pods under “The front cluster”. Then switch on the failures under “Break it” one at a time: before each one the diagram asks how the request will end, and it stops where the real platform would.',
      ),
      bi('Коды, которые вы видели на схеме, понадобятся в лабораторной: вы опубликуете фронтенд сами, получите от curl код 200, а потом уберёте поды и увидите 503.', 'You will need the codes you saw in the diagram in the lab: you will publish the frontend yourself, get 200 from curl, and then remove the pods and see 503.'),
    ),
    text(
      'codes',
      'Ошибка сертификата сама по себе не говорит, где остановился запрос. Если имени нет в `addons.ingressNginx.hosts`, контроллер ingress тенанта расшифровывает запрос сам и предъявляет свой сертификат, выписанный не на это имя, поэтому curl обрывает соединение так же, как в случае, когда в кластере `front` нет секрета `front-tls`. Место различают повтором запроса с ключом `-k`, который отключает проверку сертификата. Код 200 или 503 значит, что запрос дошёл до кластера `front` и сертификата для имени нет там. Код 404 говорит только, что у ответившего контроллера нет правила для имени. Если имени нет в `addons.ingressNginx.hosts`, так отвечает ingress тенанта, но так же ответит и ingress-nginx кластера `front`, когда в нём нет Ingress с этим `host`, в `host` опечатка или указан не тот `ingressClassName`. Поэтому после 404 проверяют оба места: список `addons.ingressNginx.hosts` в приложении кластера и вывод `kubectl --context front get ingress`.',
      'A certificate error alone does not say where the request stopped. If the name is not in `addons.ingressNginx.hosts`, the tenant ingress controller decrypts the request itself and shows its own certificate, issued for another name, so curl drops the connection just as it does when the `front` cluster has no `front-tls` secret. You tell the two places apart by repeating the request with `-k`, which turns off the certificate check. A 200 or a 503 means the request reached the `front` cluster, and the certificate for the name is missing there. A 404 says only that the controller that responded has no rule for the name. If the name is not in `addons.ingressNginx.hosts`, the tenant ingress responds this way, but the ingress-nginx of the `front` cluster responds the same way when it has no Ingress with this `host`, the `host` has a typo, or the wrong `ingressClassName` is set. So after a 404 you check both places: the list `addons.ingressNginx.hosts` in the cluster application and the output of `kubectl --context front get ingress`.',
    ),
    quiz('check-503', 'cozy.q.c1-m10-503'),
    text(
      'isolation',
      'Всё, что команда не опубликовала, остаётся внутри. [[cozy.tenant-isolation|Изоляция тенантов]] из курса «Основы Cozystack» работает и здесь: сетевые политики Cilium, которые Cozystack создаёт с каждым тенантом, пускают трафик внутри тенанта и от родительского тенанта к дочерним, но не между соседними тенантами. Адреса подов из сети `10.244.0.0/16` наружу не объявляются. Поэтому база `orders` без поля `external` доступна только сервисам тенанта academy и его родителя, а снаружи до неё не дотянуться.',
      'Whatever the team did not publish stays inside. [[cozy.tenant-isolation|Tenant isolation]] from Cozystack Fundamentals works here too: the Cilium network policies Cozystack creates with every tenant let traffic flow inside a tenant and from a parent tenant to its children, but not between sibling tenants. Pod addresses from `10.244.0.0/16` are not advertised outside the cluster. So the `orders` database without the `external` field is reachable only by the services of the academy tenant and its parent, and it cannot be reached from outside.',
    ),
    quiz('check-isolation', 'cozy.q.c1-m10-isolation'),
    summary(
      'Сайты и API по HTTP и HTTPS публикуют по имени через ingress тенанта, а кластер тенанта встаёт за ним в режиме Proxied: имена из `addons.ingressNginx.hosts` контроллер тенанта передаёт нерасшифрованными на узлы кластера с ролью ingress-nginx, а сертификат по просьбе Ingress выдаёт cert-manager в кластере тенанта. Роль добавляют группе узлов, у которой задан `minReplicas`, и, если группа уже работает, платформа заменяет её машины новыми. Где остановился запрос, показывает ответ curl с ключом `-k`: 404 означает, что ответивший контроллер не знает имени, и это может быть как ingress тенанта, так и ingress-nginx кластера `front`, поэтому после 404 проверяют и список `addons.ingressNginx.hosts`, и объекты Ingress в кластере; 503 даёт кластер тенанта, у Service которого нет готовых подов. Ошибка сертификата без ключа `-k` бывает в обоих местах, поэтому запрос повторяют с этим ключом.',
      'Sites and APIs over HTTP and HTTPS are published by name through the tenant ingress, and the tenant cluster sits behind it in Proxied mode: the tenant’s controller passes the names in `addons.ingressNginx.hosts` undecrypted to the cluster’s nodes with the role ingress-nginx, and cert-manager in the tenant cluster issues the certificate at the Ingress’s request. The role is given to a node group with `minReplicas` set, and if the group is already running, the platform replaces its machines with new ones. The response curl gets with `-k` shows where the request stopped: a 404 means the controller that responded does not know the name, which may be the tenant ingress or the ingress-nginx of the `front` cluster, so after a 404 you check both the list `addons.ingressNginx.hosts` and the Ingress objects in the cluster; a 503 comes from the tenant cluster whose Service has no ready pods. A certificate error without `-k` can come from either place, so the request is repeated with that flag.',
    ),
  ],
});
