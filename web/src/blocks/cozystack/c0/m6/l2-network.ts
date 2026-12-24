// Module 6, lesson 2 «Сеть и наблюдение». Core idea: traffic comes in
// through the tenant's ingress (or Gateway) inherited from the nearest
// ancestor, gets its external address from MetalLB; inside, Kube-OVN gives
// pod addresses and Cilium replaces kube-proxy and enforces the tenant
// isolation policies Cozystack creates with every tenant; metrics and logs
// go to the tenant's or an ancestor's monitoring, and since 1.8 logs are read
// in the console (no tenant level may read pod logs through the API).
// Facts: docs v1.8 networking/architecture, monitoring/logs, the tenant
// README at v1.8.0, the v1.8.0 changelog, goldens README findings.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, more, mcq, options, quiz, src, summary, text } from '../m5/shared';

export const NET_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m6-ingress-inherit',
    bi(
      'Тенант `teama` включил себе собственный ingress флагом `ingress: true`, а в нём создали дочерний тенант `lab` без этого флага. Какой контроллер ingress примет запросы к сайтам тенанта lab?',
      'The `teama` Tenant turned on an ingress of its own with the `ingress: true` flag, and a child tenant `lab` was created in it without the flag. Which ingress controller takes the requests to the sites of the lab tenant?',
    ),
    options(
      [bi('контроллер тенанта teama', 'the controller of the teama tenant'), bi('Тенант без своего ingress пользуется контроллером ближайшего предка, у которого он есть, а ближайший такой предок lab — teama.', 'A tenant without an ingress of its own uses the controller of its nearest ancestor that has one, and the nearest such ancestor of lab is teama.')],
      [bi('контроллер корневого тенанта', 'the controller of the root tenant'), bi('Так было бы, если бы ни у teama, ни у academy не было своего ingress: метка наследуется от родителя, пока кто-то из предков не заведёт свой контроллер.', 'That would be the case if neither teama nor academy had an ingress of their own: the label is inherited from the parent until an ancestor sets up a controller of its own.')],
      [bi('никакой: сайты тенанта lab не откроются, пока ему не включат `ingress: true`', 'none: the sites of the lab tenant will not open until it gets `ingress: true`'), bi('Собственный контроллер тенанту не обязателен: без него тенант публикует приложения через контроллер предка.', 'A tenant does not need a controller of its own: without one it publishes its applications through an ancestor’s controller.')],
    ),
    ['cozy.tenant-ingress'],
  ),
  mcq(
    'cozy.q.m6-metallb-l2',
    bi(
      'MetalLB работает в режиме L2, и адрес `192.168.100.201` контроллера ingress обслуживал узел `srv1`. Что будет с адресом, если этот узел выключить?',
      'MetalLB runs in L2 mode, and the `srv1` node served the address `192.168.100.201` of the ingress controller. What happens to the address if that node is powered off?',
    ),
    options(
      [bi('Адрес перейдёт к другому узлу, и сайты снова откроются по нему', 'The address moves to another node, and the sites open at it again'), bi('В режиме L2 адрес обслуживает один узел, а при его отказе MetalLB передаёт адрес другому.', 'In L2 mode one node serves the address, and when it fails MetalLB hands the address to another node.')],
      [bi('Адрес не будет работать, пока `srv1` не включат снова', 'The address will not work until `srv1` is powered on again'), bi('MetalLB следит за узлами и переносит адрес на работающий узел, не дожидаясь возвращения `srv1`.', 'MetalLB watches the nodes and moves the address to a working node without waiting for `srv1` to return.')],
      [bi('MetalLB выдаст контроллеру новый адрес из пула, и записи DNS придётся поменять', 'MetalLB gives the controller a new address from the pool, and the DNS records have to be changed'), bi('Адрес остаётся за объектом Service, меняется только узел, который на него отвечает, поэтому DNS менять не нужно.', 'The address stays with the Service, only the node that responds for it changes, so DNS need not change.')],
    ),
    ['cozy.metallb'],
  ),
  mcq(
    'cozy.q.m6-isolation',
    bi(
      'Тенанты `academy` и `shop` созданы как дочерние тенанты корневого тенанта. Может ли приложение тенанта `academy` подключиться к Postgres тенанта `shop` по его адресу внутри кластера?',
      'Tenants `academy` and `shop` are children of the root tenant. Can an application of the `academy` tenant connect to the Postgres of the `shop` tenant at its in-cluster address?',
    ),
    options(
      [bi('Нет, потому что политики Cilium не пропускают трафик между соседними тенантами', 'No: Cilium policies stop traffic between sibling tenants'), bi('Политики пускают трафик внутри тенанта и от родителя к дочерним тенантам, а `academy` и `shop` — соседи.', 'The policies let traffic flow inside a tenant and from a parent to its children, and `academy` and `shop` are siblings.')],
      [bi('Да, ведь все поды платформы получают адреса из одной сети `10.244.0.0/16`', 'Yes: all pods of the platform get addresses from one network, `10.244.0.0/16`'), bi('Сеть общая, но изоляцию обеспечивают политики Cilium, а не разные сети: пакет к чужому тенанту отбрасывается в ядре.', 'The network is shared, but isolation comes from Cilium policies rather than separate networks: a packet to another tenant is dropped in the kernel.')],
      [bi('Да, потому что оба тенанта публикуют приложения через ingress корневого тенанта', 'Yes, because both tenants publish their applications through the root tenant’s ingress'), bi('Общий ingress принимает трафик снаружи и не открывает соединения между тенантами внутри кластера.', 'A shared ingress takes traffic from outside and does not open connections between tenants inside the cluster.')],
    ),
    ['cozy.tenant-isolation', 'cozy.kubeovn-cilium'],
  ),
  mcq(
    'cozy.q.m6-logs',
    bi(
      'Администратор тенанта `academy` хочет посмотреть журнал пода `postgres-orders-1`, но `kubectl logs` отвечает ему отказом. Где ему смотреть этот журнал в Cozystack 1.8?',
      'An administrator of the `academy` tenant wants to see the log of pod `postgres-orders-1`, but `kubectl logs` rejects. Where should they read this log in Cozystack 1.8?',
    ),
    options(
      [bi('В консоли, на странице журналов тенанта или приложения', 'In the console, on the logs page of the tenant or the application'), bi('С версии 1.8 консоль показывает журналы через прокси, который проверяет права пользователя, а команда `kubectl logs` не разрешена ни одному уровню доступа тенанта.', 'Since 1.8 the console shows logs through a proxy that checks the user’s permissions, while no tenant access level may use `kubectl logs`.')],
      [bi('Попросить уровень `super-admin`: с ним `kubectl logs` заработает', 'Ask for the `super-admin` access level: with it `kubectl logs` will work'), bi('Журналы подов через API Kubernetes не читает ни один уровень тенанта, включая `super-admin`.', 'No tenant level reads pod logs through the Kubernetes API, `super-admin` included.')],
      [bi('Зайти на узел по SSH и прочитать файл журнала контейнера', 'Log in to the node over SSH and read the container’s log file'), bi('На узлах Talos нет SSH, а у пользователя тенанта нет доступа к узлам.', 'Talos nodes have no SSH, and a tenant user has no access to the nodes.')],
    ),
    ['cozy.tenant-monitoring', 'cozy.access-level'],
  ),
];

export const networkObservability: Lesson = {
  id: 'cozystack-fundamentals.network-observability',
  block: BLOCK,
  title: bi('Сеть и наблюдение', 'Networking and observability'),
  summary: bi(
    'Вы разберёте, как трафик из интернета доходит до приложений тенанта через ingress и MetalLB, как сетевые политики Cilium отделяют тенанты друг от друга и где команда видит метрики и журналы своих приложений.',
    'You will see how traffic from the internet reaches a tenant’s applications through ingress and MetalLB, how Cilium network policies keep tenants apart, and where a team sees the metrics and logs of its applications.',
  ),
  introduces: ['cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-isolation', 'cozy.tenant-monitoring'],
  uses: ['cozy.kubeovn-cilium', 'cozy.inherited-service', 'cozy.tenant', 'cozy.tenant-namespace', 'cozy.access-level', 'cozy.console', 'cozy.talos', 'k8s.ingress', 'k8s.networkpolicy', 'k8s.service', 'k8s.namespace'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.network, S.ingress, S.gateway, S.metallb, S.monitoring, S.logs, S.tenant, S.srcTenant, S.changelog]),
  sections: [
    text(
      'hook',
      'Финансовая команда «Веллума» хочет открыть бухгалтерам веб-интерфейс программы расчёта счетов по адресу в интернете, а служба безопасности компании спрашивает, могут ли другие команды, у которых есть свои тенанты в облаке, подключиться к базе финансовой команды. Когда программа начнёт сбоить, администратор тенанта финансовой команды захочет посмотреть её журналы, но привычная команда `kubectl logs` в тенанте ответит ему отказом. Все три вопроса касаются сети и наблюдения, и в этом уроке вы разберёте, как Cozystack на них отвечает.',
      'Vellum’s finance team wants to open the web interface of the billing program to its accountants at an internet address, and the company’s security team asks whether other teams with tenants in the cloud can connect to the finance team’s database. When the program starts failing, the administrator of the finance team’s tenant will want to read its logs, but the familiar `kubectl logs` command will reject in the tenant. All three questions are about networking and observability, and in this lesson you will see how Cozystack answers them.',
      'hook',
    ),
    text(
      'ingress',
      'Начнём со входящего трафика, то есть с запросов, которые приходят из интернета. Приложения тенанта публикуются через [[cozy.tenant-ingress|ingress тенанта]], контроллер, который принимает запросы HTTP и HTTPS и по имени сайта направляет их к нужному Service. Как устроены Ingress и его контроллер, вы видели в [уроке профессии](/ru/lesson/k8s-1.ingress). В Cozystack контроллер тоже наследуемый сервис. Тенант заводит собственный контроллер флагом `ingress: true`, а без него публикует приложения через контроллер ближайшего предка. У тенанта `academy` из модуля 3 метка `namespace.cozystack.io/ingress` указывает на `tenant-root`, поэтому запросы к его сайтам принимает контроллер корневого тенанта. Имена сайтов строятся от домена тенанта: дочерний тенант по умолчанию получает поддомен родителя, например `academy.example.org`, а его приложения получают имена внутри этого домена. Рядом с ingress в Cozystack есть Gateway API, и флаг `gateway: true` даёт тенанту собственный Gateway со своим внешним адресом и сертификатом.',
      'Start with incoming traffic: the requests that arrive from the internet. A tenant’s applications are published through the [[cozy.tenant-ingress|tenant ingress]], a controller that takes HTTP and HTTPS requests and sends them to the right Service by the site name. You saw how Ingress and its controller work in [the profession lesson](/en/lesson/k8s-1.ingress). In Cozystack the controller is an inherited service too. A tenant sets up a controller of its own with the `ingress: true` flag, and without it publishes its applications through the controller of its nearest ancestor. The `namespace.cozystack.io/ingress` label of the `academy` tenant from module 3 points to `tenant-root`, so the root tenant’s controller serves its sites. Site names are built from the tenant’s domain: a child tenant gets a subdomain of its parent by default, such as `academy.example.org`, and its applications get names inside that domain. Next to ingress Cozystack offers the Gateway API, and the `gateway: true` flag gives a tenant a Gateway of its own with its own external address and certificate.',
    ),
    quiz('q-ingress', 'cozy.q.m6-ingress-inherit'),
    text(
      'metallb',
      'Контроллеру ingress нужен внешний адрес, на который придут запросы из интернета. В публичном облаке адрес балансировщику выдаёт сам провайдер, а на своих серверах эту работу делает [[cozy.metallb|MetalLB]]. Администратор платформы задаёт ему пул адресов, и каждый Service типа LoadBalancer получает адрес из этого пула. На промышленной платформе в пул обычно кладут публичные адреса, а в учебной установке курса это частный диапазон `192.168.100.100-192.168.100.250`, до которого запросы из интернета доводит пограничный маршрутизатор компании. Дальше адрес нужно объявить в сети, и у MetalLB для этого два режима. В режиме L2 один из узлов отвечает на запросы ARP за этот адрес, и весь трафик адреса приходит на него; если узел выключится, отвечать начнёт другой узел. В режиме BGP узлы объявляют адрес маршрутизаторам сети, и те распределяют трафик между несколькими узлами.',
      'The ingress controller needs an external address for requests from the internet to arrive at. In a public cloud the provider gives the load balancer its address, and on your own servers MetalLB does this work. The platform administrator gives [[cozy.metallb|MetalLB]] a pool of addresses, and every LoadBalancer Service gets an address from this pool. On a production platform the pool usually holds public addresses, while the course’s training installation uses the private range `192.168.100.100-192.168.100.250`, which the company’s edge router forwards requests from the internet to. The address then has to be announced on the network, and MetalLB has two modes for this. In L2 mode one of the nodes responds to ARP requests for the address, and all of the address’s traffic arrives at that node; if the node powers off, another node starts responding. In BGP mode the nodes announce the address to the network’s routers, and the routers spread the traffic over several nodes.',
    ),
    quiz('q-metallb', 'cozy.q.m6-metallb-l2'),
    text(
      'isolation',
      'Внутри платформы сеть строят два компонента, о которых шла речь во втором модуле, [[cozy.kubeovn-cilium|Kube-OVN и Cilium]]. Kube-OVN выдаёт подам адреса из общей сети `10.244.0.0/16` и связывает узлы туннелями GENEVE, поэтому под на одном сервере видит под на другом. Cilium заменяет kube-proxy, распределяя трафик к объектам Service программами eBPF в ядре, и проверяет сетевые политики. Эти политики и дают [[cozy.tenant-isolation|изоляцию тенантов]]. Когда создаётся тенант, Cozystack сам создаёт для него политики CiliumNetworkPolicy и CiliumClusterwideNetworkPolicy. Они пропускают трафик между пространствами имён по меткам `tenant.cozystack.io/*`, поэтому приложения соседних тенантов не видят друг друга, а родительский тенант может обращаться к приложениям дочерних. Те же политики закрывают от тенантов служебные порты платформы, например порты etcd и kubelet. Похожие правила NetworkPolicy вы писали сами в [уроке профессии](/ru/lesson/k8s-1.netpol), а здесь платформа пишет их за вас для каждого тенанта.',
      'Inside the platform the network is built by two components module 2 talked about, [[cozy.kubeovn-cilium|Kube-OVN and Cilium]]. Kube-OVN gives pods addresses from the shared network `10.244.0.0/16` and links the nodes with GENEVE tunnels, so a pod on one server can reach a pod on another. Cilium replaces kube-proxy, spreading the traffic of Services with eBPF programs in the kernel, and enforces network policies. These policies are what gives [[cozy.tenant-isolation|tenant isolation]]. When a tenant is created, Cozystack creates CiliumNetworkPolicy and CiliumClusterwideNetworkPolicy objects for it. They let traffic flow between namespaces by the labels `tenant.cozystack.io/*`, so applications of sibling tenants cannot reach each other, while a parent tenant can reach the applications of its children. The same policies close the platform’s service ports, such as the etcd and kubelet ports, to tenants. You wrote similar NetworkPolicy rules yourself in [the profession lesson](/en/lesson/k8s-1.netpol), and here the platform writes them for you for every tenant.',
    ),
    quiz('q-isolation', 'cozy.q.m6-isolation'),
    text(
      'monitoring',
      'Третий вопрос финансовой команды касается наблюдения. [[cozy.tenant-monitoring|Мониторинг тенанта]] устроен так же, как ingress. Флаг `monitoring: true` ставит тенанту собственный стек: VictoriaMetrics хранит метрики, VictoriaLogs хранит журналы, а Grafana показывает графики. Без этого флага метрики и журналы приложений тенанта уходят в мониторинг ближайшего предка, и в Grafana их видит только этот предок, а сам тенант читает свои журналы и метрики в консоли, о которой речь пойдёт ниже. Журналы подов собирает Fluent Bit на каждом узле, а в Grafana их читают в разделе «Explore», выбрав источник данных VictoriaLogs.\n\nС журналами в Cozystack есть особенность, которая удивляет тех, кто привык к `kubectl logs`. Ни один уровень доступа тенанта, даже `admin` и `super-admin`, не даёт читать журналы подов через API Kubernetes, поэтому `kubectl logs` в тенанте завершается отказом. Зато в версии 1.8 журналы и метрики появились в [[cozy.console|консоли]]. Страница тенанта показывает журналы всех его приложений, а страница приложения только его собственные, и всё это проходит через прокси, который проверяет права пользователя Kubernetes. На записи настоящей установки журнал тенанта `academy` показывал строки PostgreSQL и Redis Sentinel вперемешку.',
      'The finance team’s third question is about observability. [[cozy.tenant-monitoring|Tenant monitoring]] works the same way as ingress. The `monitoring: true` flag gives a tenant a stack of its own: VictoriaMetrics keeps the metrics, VictoriaLogs keeps the logs, and Grafana draws the charts. Without this flag the metrics and logs of the tenant’s applications go to the monitoring of its nearest ancestor, where only that ancestor sees them in Grafana, while the tenant itself reads its logs and metrics in the console, described below. Pod logs are collected by Fluent Bit on every node, and in Grafana they are read in the Explore section with the VictoriaLogs data source.\n\nLogs in Cozystack have a feature that surprises those used to `kubectl logs`. No tenant access level, not even `admin` or `super-admin`, may read pod logs through the Kubernetes API, so `kubectl logs` in a tenant ends with a rejection. Instead, version 1.8 added logs and metrics to the [[cozy.console|console]]. The tenant’s page shows the logs of all its applications and an application’s page only its own, and all of it goes through a proxy that checks the user’s Kubernetes permissions. In the recording of a real installation the log of the `academy` tenant showed PostgreSQL and Redis Sentinel lines mixed together.',
    ),
    quiz('q-logs', 'cozy.q.m6-logs'),
    ...more(
      text(
        'hosted',
        'Изоляция тенантов зависит от того, на каком сетевом слое стоит платформа. В вариантах `isp-hosted` и `isp-hosted-slim` сеть кластера принадлежит не Cozystack, а владельцу кластера, и политики Cilium создаются, только если владелец предоставляет API политик Cilium в момент установки или обновления тенанта. Без Cilium тенанты не получают от Cozystack сетевой изоляции, и отделять их друг от друга приходится самому владельцу кластера. Если Cilium появится позже, политики создадутся при следующем изменении тенанта, а не сами по себе.\n\nЕщё одно ограничение касается сети `cozyplane`, которая появилась в версии 1.8 как экспериментальная замена пары Kube-OVN и Cilium в варианте `isp-full`. Она не предназначена для промышленных кластеров, и сетевая изоляция тенантов на ней пока не действует: политики Cilium на ней создаются, но ничем не применяются. Изоляция, о которой шла речь в этом уроке, работает в сети по умолчанию, `kubeovn-cilium`.',
        'Tenant isolation depends on which network layer the platform runs on. In the variants `isp-hosted` and `isp-hosted-slim` the cluster’s network belongs to the cluster’s owner rather than to Cozystack, and Cilium policies are created only if the owner serves the Cilium policy API when the tenant is installed or updated. Without Cilium the tenants get no network isolation from Cozystack, and keeping them apart is up to the cluster’s owner. If Cilium appears later, the policies are created on the tenant’s next change, not by themselves.\n\nOne more limit concerns the `cozyplane` network, which version 1.8 added as an experimental replacement for the Kube-OVN and Cilium pair in the `isp-full` variant. It is not meant for production clusters, and tenant network isolation does not work on it yet: Cilium policies are created there but nothing enforces them. The isolation this lesson describes works on the default network, `kubeovn-cilium`.',
      ),
    ),
    summary(
      'Трафик из интернета приходит на внешний адрес, который MetalLB выдал контроллеру ingress тенанта или его предка, и контроллер направляет запросы к нужным Service по имени сайта. Внутри кластера Kube-OVN связывает поды в одну сеть, а сетевые политики Cilium, которые Cozystack создаёт с каждым тенантом, не пускают трафик между соседними тенантами. Метрики и журналы уходят в мониторинг тенанта или ближайшего предка, а журналы с версии 1.8 читают в консоли, потому что команда `kubectl logs` тенантам не разрешена.',
      'Traffic from the internet arrives at the external address MetalLB gave the ingress controller of the tenant or its ancestor, and the controller sends requests to the right Services by site name. Inside the cluster Kube-OVN joins pods into one network, and the Cilium network policies Cozystack creates with every tenant stop traffic between sibling tenants. Metrics and logs go to the monitoring of the tenant or its nearest ancestor, and since version 1.8 logs are read in the console, because tenants may not use `kubectl logs`.',
    ),
  ],
};
