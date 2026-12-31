// Module 10, the final lesson: a recap and the module test (the order of the
// request path, symptoms matched with the stop where they come from, a bug
// hunt in the node group of cluster front, the curl output after a switch to
// LoadBalancer, the external address of Postgres and the field that opens it).

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { NAMES, S, finalTitle, lesson, mcq, moduleQuiz, options, src, text } from './shared';

export const M10_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m10f-path',
    kind: 'order',
    prompt: bi('Расставьте по порядку остановки, которые проходит запрос по HTTPS от curl тестировщика до пода фронтенда в кластере front, опубликованном в режиме Proxied.', 'Arrange in order the stops an HTTPS request passes from the tester’s curl to a frontend pod in the front cluster, published in Proxied mode.'),
    steps: [
      { id: 'dns', text: bi('DNS превращает имя фронтенда в адрес контроллера ingress тенанта', 'DNS turns the frontend’s name into the address of the tenant’s ingress controller') },
      { id: 'tenant', text: bi('ingress тенанта читает SNI и передаёт поток дальше, не расшифровывая', 'the tenant ingress reads the SNI and passes the stream on without decrypting it') },
      { id: 'svc', text: bi('Service `kubernetes-front-ingress-nginx` ведёт поток на порт 30001 узлов с ролью ingress-nginx', 'the `kubernetes-front-ingress-nginx` Service forwards the stream to port 30001 of the nodes with the role ingress-nginx') },
      { id: 'front', text: bi('ingress-nginx кластера front расшифровывает запрос сертификатом команды', 'the ingress-nginx of the front cluster decrypts the request with the team’s certificate') },
      { id: 'pod', text: bi('Ingress `web` и Service `web` передают запрос готовому поду', 'The `web` Ingress and the `web` Service hand the request to a ready pod') },
    ],
    explain: bi('Платформа передаёт поток до кластера тенанта, не заглядывая внутрь, а расшифровывает и разбирает запрос уже кластер front; по этой цепочке и ищут, где запрос остановился.', 'The platform passes the stream to the tenant cluster without looking inside, and the front cluster decrypts and routes the request itself; this chain is what you follow to find where a request stopped.'),
    concepts: ['cozy.ingress-proxied', 'cozy.tenant-ingress'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m10f-symptom',
    kind: 'match',
    prompt: bi('Ingress `web` в кластере front создан. Сопоставьте то, что напечатал curl по адресу фронтенда, с причиной.', 'Ingress `web` exists in the front cluster. Match what curl printed for the frontend’s address with the cause.'),
    pairs: [
      { id: '404', left: bi('`404` при запросе с ключом -k', '`404` for a request with -k'), right: bi('имени нет в `addons.ingressNginx.hosts`', 'the name is missing from `addons.ingressNginx.hosts`') },
      { id: '503', left: bi('`503`', '`503`'), right: bi('у Service `web` нет готовых подов', 'The `web` Service has no ready pods') },
      { id: 'tls', left: bi('`curl: (60) SSL certificate problem`, а с ключом -k curl получает код `200`', '`curl: (60) SSL certificate problem`, and `200` with -k'), right: bi('в кластере front нет сертификата для имени', 'the front cluster has no certificate for the name') },
      { id: '308', left: bi('`308` при запросе по http://', '`308` for an http:// request'), right: bi('у Ingress `web` есть раздел `tls`', 'Ingress `web` has a `tls` section') },
    ],
    explain: bi('Каждый код ответа выдаёт свой участок пути: 503 и 308 — ingress-nginx кластера front, а 404 — контроллер без правила для имени; здесь Ingress в кластере front есть, поэтому 404 дал ingress тенанта. Ошибку сертификата curl печатает и у ingress тенанта без правила, но там с ключом -k он получил бы 404; код 200 с ключом -k значит, что запрос дошёл до кластера front, а тот предъявил встроенный сертификат контроллера.', 'Each response code comes from its own part of the path: 503 and 308 from the ingress-nginx of the front cluster, and 404 from a controller with no rule for the name; here the front cluster has its Ingress, so the 404 came from the tenant ingress. curl prints a certificate error at the tenant ingress with no rule too, but there it would get 404 with -k; a 200 with -k means the request reached the front cluster, and front showed the controller’s built-in certificate.'),
    concepts: ['cozy.ingress-proxied'],
  },
  {
    id: 'cozy.q.c1-m10f-bug',
    kind: 'bugfind',
    prompt: bi('Команда включила в кластере front дополнение ingress-nginx и добавила группу узлов из этого манифеста. Приложение front стало Ready, но фронтенд по имени не открывается: в кластере нет ни одного пода контроллера ingress-nginx. Найдите строку с ошибкой.', 'The team turned on the ingress-nginx addon of the front cluster and added the node group from this manifest. Application front became Ready, but the frontend does not open by name: the cluster has no pod of the ingress-nginx controller. Find the line with the error.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  minReplicas: 2
  maxReplicas: 3
  instanceType: u1.medium
  roles:
  - ingress`,
    bug: [12],
    why: {
      12: bi('Роль называется `ingress-nginx`: по ней узлы получают метку `node-role.kubernetes.io/ingress-nginx`, и только на таких узлах работает DaemonSet контроллера. С ролью `ingress` метка другая, и контроллеру негде работать.', 'The role is called `ingress-nginx`: it gives the nodes the `node-role.kubernetes.io/ingress-nginx` label, and the controller’s DaemonSet runs only on such nodes. With the `ingress` role the label is different, and the controller has nowhere to run.'),
      4: bi('Здесь всё верно, потому что чарт требует называть группу `<кластер>-<группа>`, и имя `front-workers` так и построено.', 'This line is right, because the chart requires the group to be named `<cluster>-<group>`, and `front-workers` is built that way.'),
      7: bi('Здесь всё верно, потому что поле `cluster` связывает группу узлов с кластером front.', 'This line is right, because the `cluster` field ties the node group to the front cluster.'),
      5: bi('Здесь всё верно, потому что группа узлов находится в пространстве имён тенанта вместе с кластером.', 'This line is right, because the node group is in the tenant’s namespace together with the cluster.'),
    },
    concepts: ['cozy.ingress-proxied'],
  },
  mcq(
    'cozy.q.c1-m10f-lb',
    bi(`Команда перевела кластер front в режим LoadBalancer, и Service контроллера получил адрес ${NAMES.lbIp}. Тестировщик запускает \`curl -k -sS -o /dev/null -w '%{http_code}\\n' https://${NAMES.frontHost}/\`. Что он увидит и почему?`, `The team switched the front cluster to LoadBalancer mode, and the controller’s Service got the address ${NAMES.lbIp}. The tester runs \`curl -k -sS -o /dev/null -w '%{http_code}\\n' https://${NAMES.frontHost}/\`. What will they see, and why?`),
    options(
      [bi(`404: имя ведёт к ${NAMES.ingressIp}, где правила для front больше нет`, `404: the name points to ${NAMES.ingressIp}, which no longer has a rule for front`), bi('В режиме LoadBalancer чарт не создаёт правила с ssl-passthrough. Имя нужно связать с новым адресом записью DNS или взять имя с этим адресом.', 'In LoadBalancer mode the chart creates no rule with ssl-passthrough. The name has to be tied to the new address with a DNS record, or a name holding that address has to be used.')],
      [bi('200: платформа сама перенаправит имя на новый адрес контроллера', '200: the platform redirects the name to the controller’s new address itself'), bi('Адрес записан в самом имени sslip.io, и платформа его не меняет.', 'The address is written in the sslip.io name itself, and the platform does not change it.')],
      [bi('503: контроллер кластера front ещё не запустился', '503: the controller of the front cluster has not started yet'), bi('Запрос до кластера front не дойдёт, потому что остановится в ingress тенанта.', 'The request does not reach the front cluster, because it stops in the tenant ingress.')],
    ),
    ['cozy.ingress-proxied', 'cozy.app-hostname'],
  ),
  mcq(
    'cozy.q.c1-m10f-labels',
    bi(
      'Администратор платформы прислал команде метки пространства имён её тенанта, записанные на настоящей установке:\n\n```\n$ kubectl get namespace tenant-academy --show-labels\nNAME             STATUS   AGE   LABELS\ntenant-academy   Active   7s    …,namespace.cozystack.io/host=academy.vellum.example.org,namespace.cozystack.io/ingress=tenant-root,…\n```\n\nКоманда публикует фронтенд по имени `front.academy.vellum.example.org` в режиме Proxied, а зона DNS платформы направляет все имена под `vellum.example.org` на адрес 203.0.113.10. Куда придёт запрос тестировщика сразу после DNS?',
      'The platform administrator sent the team the labels of its tenant’s namespace, recorded on a real installation:\n\n```\n$ kubectl get namespace tenant-academy --show-labels\nNAME             STATUS   AGE   LABELS\ntenant-academy   Active   7s    …,namespace.cozystack.io/host=academy.vellum.example.org,namespace.cozystack.io/ingress=tenant-root,…\n```\n\nThe team publishes the frontend under the name `front.academy.vellum.example.org` in Proxied mode, and the platform’s DNS zone points every name under `vellum.example.org` to the address 203.0.113.10. Where does a tester’s request go right after DNS?',
    ),
    options(
      [bi('На адрес 203.0.113.10, к контроллеру ingress тенанта tenant-root', 'To the address 203.0.113.10, the ingress controller of tenant tenant-root'), bi('Зона DNS платформы отвечает адресом 203.0.113.10, а метка `namespace.cozystack.io/ingress=tenant-root` говорит, что academy публикует сайты через контроллер корневого тенанта.', 'The platform’s DNS zone answers with the address 203.0.113.10, and the `namespace.cozystack.io/ingress=tenant-root` label says that academy publishes its sites through the root tenant’s controller.')],
      [bi('На отдельный адрес из пула, который MetalLB выдал кластеру front для его сервисов', 'To a separate address from the pool that MetalLB gave the front cluster for its services'), bi('Свой адрес из пула кластер получает только в режиме LoadBalancer, а здесь режим Proxied.', 'A cluster gets an address of its own from the pool only in LoadBalancer mode, and here the mode is Proxied.')],
      [bi('Сразу на узел кластера front с ролью ingress-nginx', 'Straight to a node of the front cluster with the role ingress-nginx'), bi('Узлы кластера тенанта наружу не видны: до них запрос доходит через ingress тенанта и Service в его пространстве имён.', 'The nodes of a tenant cluster are not visible from outside: a request reaches them through the tenant ingress and a Service in its namespace.')],
      [bi('К контроллеру ingress самого тенанта academy', 'To the ingress controller of the academy tenant itself'), bi('Своего контроллера у academy нет, и метка `ingress` указывает на tenant-root.', 'Academy has no controller of its own, and the `ingress` label points to tenant-root.')],
    ),
    ['cozy.app-hostname', 'cozy.tenant-ingress'],
  ),
  {
    id: 'cozy.q.c1-m10f-external',
    kind: 'multi',
    prompt: bi('Команда включила у Postgres `reports` поле `external: true`, остальные поля не трогала. Какие утверждения о базе после этого верны?', 'The team turned on the `external: true` field of Postgres `reports` and left the other fields alone. Which statements about the database are true now?'),
    options: [
      { id: 'svc', text: bi('появился Service `postgres-reports-external-write` типа LoadBalancer', 'a LoadBalancer Service `postgres-reports-external-write` appeared'), correct: true, why: bi('Его создаёт шаблон `external-svc.yaml` чарта postgres.', 'The `external-svc.yaml` template of the postgres chart creates it.') },
      { id: 'primary', text: bi('внешний адрес ведёт на основной экземпляр', 'the external address points to the primary'), correct: true, why: bi('Селектор Service выбирает под с ролью primary, поэтому через адрес можно писать.', 'The Service’s selector picks the pod with the role primary, so the address accepts writes.') },
      { id: 'tls', text: bi('подключение без TLS сервер отклонит', 'the server rejects a connection without TLS'), correct: true, why: bi('Если поле `tls.required` не задано, чарт для внешней базы считает его включённым, и pg_hba отклоняет соединения без шифрования, в том числе от подов тенанта.', 'When the `tls.required` field is not set, the chart treats it as on for an external database, and pg_hba rejects unencrypted connections, tenant pods included.') },
      { id: 'ingress', text: bi('база получила имя в домене тенанта через ingress', 'the database got a name in the tenant domain through ingress'), why: bi('Ingress работает с HTTP и HTTPS. База получила адрес из пула MetalLB, а имя для него команда заводит сама.', 'Ingress works with HTTP and HTTPS. The database got an address from the MetalLB pool, and the team sets up a name for it itself.') },
      { id: 'replicas', text: bi('внешний адрес распределяет чтение по репликам', 'the external address spreads reads over the replicas'), why: bi('Внешний Service ведёт только на основной экземпляр; Service `-ro` для реплик остаётся внутренним.', 'The external Service points only to the primary; the `-ro` Service for the replicas stays internal.') },
    ],
    concepts: ['cozy.external-service'],
  },
  {
    id: 'cozy.q.c1-m10f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая открывает внешний доступ к базе `reports` в тенанте academy.', 'Complete the command that opens external access to the `reports` database in the academy tenant.'),
    template: `kubectl patch postgres reports -n tenant-academy --type merge -p '{"spec":{"___":true}}'`,
    answers: ['external'],
    misconceptions: [
      { match: '"public"', why: bi('Поле называется `external`, как у Postgres, Redis, Kafka и других приложений каталога, которые можно открыть наружу.', 'The field is called `external`, as in Postgres, Redis, Kafka and the other catalog applications that can be exposed outside.') },
      { match: '"expose"', why: bi('Поля `expose` у Postgres нет; внешний адрес включает `external`.', 'Postgres has no `expose` field; `external` turns the external address on.') },
      { match: '"(loadBalancer|LoadBalancer)"', why: bi('Тип Service выбирает чарт, а пользователь только включает поле `external`.', 'The chart picks the Service type, and the user only turns on the `external` field.') },
    ],
    concepts: ['cozy.external-service'],
  } as QuizItem,
];

export const m10Final = lesson({
  slug: 'm10-final',
  title: finalTitle(10),
  summary: bi('Тест модуля проверяет, как вместе работают путь запроса, режимы публикации кластера, внешний адрес базы и ответы, по которым видно, где запрос остановился.', 'The quiz below checks the whole module together: the request path, the ways of publishing a cluster, the external address of a database, and the responses that show where a request stopped.'),
  introduces: [],
  uses: ['cozy.ingress-proxied', 'cozy.external-service', 'cozy.app-hostname', 'cozy.tenant-ingress', 'cozy.metallb', 'cozy.tcp-balancer'],
  minutes: 15,
  sources: src([S.kubernetesApp, S.kubernetesChart, S.nodesValues, S.postgresChart]),
  sections: [
    text(
      'recap',
      'В этом модуле вы опубликовали сервисы тенанта наружу двумя путями. Фронтенд кластера front открывается по имени в домене тенанта: ingress тенанта передаёт поток для имён из `addons.ingressNginx.hosts` нерасшифрованным, Service `kubernetes-front-ingress-nginx` ведёт его на узлы с ролью ingress-nginx, а сертификат и правила Ingress принадлежат команде. База `reports` получила свой адрес из пула MetalLB полем `external: true`, и сервер с этого момента требует от клиентов TLS. Ответ curl с ключом -k показывает, где запрос остановился: 503 даёт ingress-nginx кластера, у Service которого нет готовых подов, а 404 — контроллер, у которого нет правила для имени, и это может быть и ingress тенанта, и ingress-nginx кластера front, поэтому после 404 проверяют оба места. Ошибку сертификата без этого ключа дают оба места, поэтому её проверяют повтором запроса с -k: код 200 значит, что сертификата для имени нет в кластере тенанта. В следующем модуле вы перестанете применять манифесты руками и передадите это Flux.',
      'In this module you published the tenant’s services in two ways. The frontend of the front cluster opens by a name in the tenant domain: the tenant ingress passes the stream for the names in `addons.ingressNginx.hosts` undecrypted, the `kubernetes-front-ingress-nginx` Service forwards it to the nodes with the role ingress-nginx, and the certificate and the Ingress rules belong to the team. The `reports` database got an address of its own from the MetalLB pool with `external: true`, and from then on the server requires TLS from clients. The response curl gets with -k shows where a request stopped: a 503 comes from the ingress-nginx of a cluster whose Service has no ready pods, and a 404 from a controller with no rule for the name, which can be either the tenant ingress or the ingress-nginx of the front cluster, so after a 404 you check both places. Both places give a certificate error without that flag, so it is checked by repeating the request with -k: a 200 means the tenant cluster has no certificate for the name. In the next module you will stop applying manifests by hand and hand that job to Flux.',
      'review',
    ),
    moduleQuiz(10, M10_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите это на свою работу. Возьмите сервис, который ваша команда открывает наружу, и пройдите путь его запроса: какое имя записано в DNS, какой контроллер принимает соединение, кто выдаёт сертификат и кому виден адрес. Для базы или машины, открытой наружу, запишите, из каких сетей к ней в самом деле нужно подключаться, и ограничьте доступ этими сетями.',
      'Now apply this to your own work. Take a service your team exposes to the outside and walk its request path: which name is in DNS, which controller accepts the connection, where the certificate is issued and who can see the address. For a database or a machine exposed to the outside, write down which networks really need to connect to it, and limit access to those networks.',
      'exit',
    ),
  ],
});
