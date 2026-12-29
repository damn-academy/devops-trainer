// Module 7, lesson 1 «Панели платформы». The platform's monitoring lives in
// tenant-root (package monitoring: VictoriaMetrics, VictoriaLogs, Grafana,
// Alerta; packages/system/monitoring/templates/); Grafana gets two lists of
// dashboards: dashboards.list for applications in every tenant with
// monitoring and dashboards-infra.list only in tenant-root and
// cozy-monitoring (templates/dashboards.yaml, as course C1 module 12 cites).
// The infra list is quoted from packages/system/monitoring/dashboards-infra.list
// of v1.8.0; what each group shows follows from the projects the dashboards
// come from (Flux, etcd, LINSTOR, goldpinger, VictoriaMetrics, Hubble).
// The morning round is the course's method, not a platform feature.
// Screenshots (public/media/cozystack-c2/m7/grafana-*.png): Grafana of Cozystack
// 1.8.0 in a disposable child tenant of tenant-root on the workshop cluster,
// 29.12.2026, with monitoring: true and the dashboards of dashboards-infra.list
// added by the same GrafanaDashboard objects templates/dashboards.yaml creates
// in tenant-root. The shared cluster had no memory left for the tenant's
// metrics storage (its vmselect and database pods stayed Pending), so the
// dashboards are shown without data, as the captions say.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const DASHBOARDS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m7-dash-latency',
    bi('Nordline пишет, что задержки между его машинами на разных узлах выросли с утра. Какую панель инфраструктуры оператор откроет первой?', 'Nordline writes that the latency between its machines on different nodes has grown since the morning. Which infrastructure dashboard does the operator open first?'),
    options(
      [bi('`goldpinger/goldpinger`', '`goldpinger/goldpinger`'), bi('goldpinger на каждом узле опрашивает своих соседей и показывает задержку и ошибки связи между узлами, то есть отвечает на вопрос клиента.', 'goldpinger on every node polls its neighbours and shows the latency and connection errors between nodes, which answers the customer’s question.')],
      [bi('`flux/flux-stats`', '`flux/flux-stats`'), bi('Панели Flux показывают, как сходятся HelmRelease и источники, а о сети между узлами ничего не говорят.', 'The Flux dashboards show how HelmReleases and sources reconcile and say nothing about the network between nodes.')],
      [bi('`db/cloudnativepg`', '`db/cloudnativepg`'), bi('Это панель приложения: она показывает базы Postgres, а клиент жалуется на сеть между машинами.', 'This is an application dashboard: it shows Postgres databases, while the customer complains about the network between machines.')],
      [bi('`tenants/overview`', '`tenants/overview`'), bi('Обзор тенантов показывает, сколько ресурсов они занимают, а не задержки сети.', 'The tenants overview shows how many resources they take, not the network latency.')],
    ),
    ['cozy.infra-dashboards'],
  ),
  mcq(
    'cozy.q.c2-m7-dash-tenant',
    bi('Суперадминистратор Nordline открыл Grafana своего тенанта и не нашёл панелей узлов и etcd, о которых говорил оператор. Почему?', 'Nordline’s super-admin opened the Grafana of its tenant and did not find the node and etcd dashboards the operator talked about. Why?'),
    options(
      [bi('Панели инфраструктуры ставятся только в `tenant-root`, а в тенанты клиентов попадают только панели приложений', 'Infrastructure dashboards are installed only in `tenant-root`, and customer tenants get only the application dashboards'), bi('Пакет `monitoring` раздаёт список `dashboards-infra.list` только тенанту `tenant-root` и `cozy-monitoring`, потому что узлы и control plane общие для всех клиентов.', 'The `monitoring` package hands the `dashboards-infra.list` list only to the tenant `tenant-root` and `cozy-monitoring`, because the nodes and the control plane are shared by all customers.')],
      [bi('У суперадминистратора тенанта нет права читать панели Grafana, которые поставила платформа', 'A tenant super-admin has no right to read the Grafana dashboards the platform installed'), bi('Свои панели клиент видит, а панелей инфраструктуры в его Grafana нет совсем.', 'The customer sees its own dashboards; the infrastructure dashboards are not in its Grafana at all.')],
      [bi('Панели появятся в Grafana тенанта после её перезапуска и повторной загрузки списков', 'The dashboards appear in the tenant’s Grafana after it restarts and reloads its lists'), bi('Перезапуск ничего не добавит, потому что список панелей тенанта задаёт пакет `monitoring`.', 'A restart adds nothing: the tenant’s list of dashboards is set by the `monitoring` package.')],
    ),
    ['cozy.infra-dashboards', 'cozy.tenant-dashboards'],
  ),
  {
    id: 'cozy.q.c2-m7-dash-match',
    kind: 'match',
    prompt: bi('Сопоставьте утренний вопрос оператора с панелью инфраструктуры, которая на него отвечает.', 'Match each morning question of the operator with the infrastructure dashboard that answers it.'),
    pairs: [
      { id: 'flux', left: bi('все ли HelmRelease платформы готовы', 'are all the platform’s HelmReleases ready'), right: bi('`flux/flux-stats`', '`flux/flux-stats`') },
      { id: 'cap', left: bi('хватит ли узлам памяти под новые заказы', 'do the nodes have memory for new orders'), right: bi('`main/capacity-planning`', '`main/capacity-planning`') },
      { id: 'etcd', left: bi('не отстаёт ли etcd control plane', 'is the control plane’s etcd lagging'), right: bi('`control-plane/kube-etcd`', '`control-plane/kube-etcd`') },
      { id: 'linstor', left: bi('не заполнены ли пулы хранения', 'are the storage pools full'), right: bi('`storage/linstor`', '`storage/linstor`') },
    ],
    explain: bi('Каждая группа списка `dashboards-infra.list` отвечает за свой слой платформы: Flux, узлы, control plane, хранилище.', 'Each group of the `dashboards-infra.list` list covers its own layer of the platform: Flux, nodes, the control plane, storage.'),
    concepts: ['cozy.infra-dashboards'],
  },
];

/** packages/system/monitoring/dashboards-infra.list of v1.8.0, as it is. */
const INFRA = `$ cat packages/system/monitoring/dashboards-infra.list
main/controller
main/namespaces
main/capacity-planning
main/ntp
main/namespace
main/pod
main/volumes
main/node
main/nodes
control-plane/control-plane-status
control-plane/deprecated-resources
control-plane/dns-coredns
control-plane/kube-etcd
victoria-metrics/vmalert
victoria-metrics/vmagent
victoria-metrics/victoriametrics-cluster
victoria-metrics/backupmanager
victoria-metrics/victoriametrics
victoria-metrics/operator
dotdc/k8s-views-global
dotdc/k8s-views-namespaces
dotdc/k8s-system-coredns
dotdc/k8s-views-pods
flux/flux-control-plane
flux/flux-stats
kubevirt/kubevirt-control-plane
goldpinger/goldpinger
cache/nginx-vts-stats
storage/linstor
seaweedfs/seaweedfs
hubble/overview
hubble/dns-namespace
hubble/l7-http-metrics
hubble/network-overview
gpu/gpu-performance
gpu/gpu-efficiency
gpu/gpu-quotas
gpu/gpu-fleet
gpu/gpu-tenants
tenants/overview`;

export const platformDashboards: Lesson = {
  id: `${BLOCK}.platform-dashboards`,
  block: BLOCK,
  title: bi('Панели платформы и утренний обход', 'The platform’s dashboards and the morning round'),
  summary: bi(
    'Мониторинг платформы работает в тенанте `tenant-root`, и только там Grafana показывает панели инфраструктуры: узлы и ёмкость, control plane и etcd, Flux, KubeVirt, хранилище, сеть между узлами и сам мониторинг. Урок разбирает список этих панелей из Cozystack 1.8.0 и порядок, в котором оператор просматривает их каждое утро.',
    'The platform’s monitoring lives in the tenant `tenant-root`, and only there does Grafana show the infrastructure dashboards: nodes and capacity, the control plane and etcd, Flux, KubeVirt, storage, the network between nodes and the monitoring itself. The lesson goes through the list of these dashboards in Cozystack 1.8.0 and the order in which an operator looks at them every morning.',
  ),
  introduces: ['cozy.infra-dashboards'],
  uses: ['cozy.tenant-dashboards', 'cozy.root-tenant', 'cozy.flux', 'cozy.linstor', 'k8s.helm-release', 'k8s.node', 'k8s.etcd'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.monitoring, HEALTH.dashboardsInfra, HEALTH.dashboardsApps]),
  sections: [
    text(
      'hook',
      'Платформенная команда, которая не смотрит на панели, узнаёт о заполненном пуле хранения или отстающем etcd из обращения клиента, когда у того уже не создаётся диск или тормозит кластер. Пять минут утреннего обхода панелей переносят это знание на несколько часов или дней раньше, и сбой удаётся устранить до того, как его заметят клиенты.',
      'A platform team that does not look at its dashboards learns about a full storage pool or a lagging etcd from a customer’s ticket, when the customer can no longer create a disk or its cluster has slowed down. Five minutes of a morning round over the dashboards move this knowledge hours or days earlier, and the failure can be removed before customers notice it.',
      'hook',
    ),
    text(
      'where',
      `В курсе «Cozystack для команд приложений» вы видели [[cozy.tenant-dashboards|панели тенанта]] ([урок «Метрики и панели тенанта»](${c1Link('metrics-dashboards')})): тенант с включённым мониторингом получает свою Grafana с панелями приложений из списка \`dashboards.list\`, то есть баз, брокеров, машин и входящего трафика. Мониторинг самой платформы устроен так же и работает в тенанте \`tenant-root\`, но его Grafana получает ещё один список, \`dashboards-infra.list\`. Пакет \`monitoring\` ставит эти [[cozy.infra-dashboards|панели инфраструктуры]] только в \`tenant-root\` и \`cozy-monitoring\`, потому что узлы, control plane и хранилище общие для всех клиентов и клиентам их не показывают.`,
      `In the course Cozystack for Application Teams you saw the [[cozy.tenant-dashboards|tenant dashboards]] ([lesson «The tenant’s metrics and dashboards»](${c1Link('metrics-dashboards')})): a tenant with monitoring on gets its own Grafana with the application dashboards of the list \`dashboards.list\`, that is, databases, brokers, machines and incoming traffic. The monitoring of the platform itself is built the same way and lives in the tenant \`tenant-root\`, but its Grafana gets one more list, \`dashboards-infra.list\`. The \`monitoring\` package installs these [[cozy.infra-dashboards|infrastructure dashboards]] only in \`tenant-root\` and \`cozy-monitoring\`, because the nodes, the control plane and the storage are shared by all customers and are not shown to them.`,
    ),
    text(
      'list',
      'Вот этот список целиком, как он лежит в исходниках Cozystack 1.8.0. Часть до косой черты — папка панели в Grafana, а после неё — сама панель:',
      'Here is the whole list, as it lies in the Cozystack 1.8.0 source. The part before the slash is the dashboard’s folder in Grafana, and the part after it is the dashboard itself:',
    ),
    figure('list-out', INFRA),
    text(
      'list-shot',
      'В Grafana каждая часть до косой черты становится папкой, и панели инфраструктуры лежат рядом с папками панелей приложений.\n\n![Список панелей Grafana по папкам: cache, clickhouse, control-plane, db, dotdc, flux, goldpinger, gpu, hubble, ingress, kafka, kubevirt, main, mongodb, nats, seaweedfs, storage, tenants, victoria-metrics](media/cozystack-c2/m7/grafana-infra-folders.png "Папки панелей в Grafana Cozystack 1.8.0. Снимок сделан 29.12.2026 на кластере воркшопов в Grafana учебного тенанта, в который панели из dashboards-infra.list добавлены теми же объектами GrafanaDashboard, какими пакет monitoring ставит их в tenant-root.")',
      'In Grafana each part before the slash becomes a folder, and the infrastructure dashboards sit next to the folders of the application dashboards.\n\n![The Grafana dashboard list by folder: cache, clickhouse, control-plane, db, dotdc, flux, goldpinger, gpu, hubble, ingress, kafka, kubevirt, main, mongodb, nats, seaweedfs, storage, tenants, victoria-metrics](media/cozystack-c2/m7/grafana-infra-folders.png "Dashboard folders in the Grafana of Cozystack 1.8.0. Taken on 29.12.2026 on the workshop cluster in the Grafana of a test tenant, to which the dashboards of dashboards-infra.list were added by the same GrafanaDashboard objects the monitoring package uses to install them in tenant-root.")',
    ),
    quiz('check-tenant', 'cozy.q.c2-m7-dash-tenant'),
    text(
      'groups',
      'Группы списка повторяют слои платформы. Папка `main` описывает узлы, пространства имён, поды и тома, а панель `main/capacity-planning` показывает, сколько процессора и памяти на узлах уже зарезервировано запросами подов. Папка `control-plane` следит за API-сервером, DNS кластера и etcd, папка `flux` — за контроллерами Flux и готовностью HelmRelease, а `kubevirt/kubevirt-control-plane` — за компонентами KubeVirt, которые запускают машины клиентов. Панель `storage/linstor` показывает пулы хранения и реплики, `seaweedfs/seaweedfs` — объектное хранилище, а `goldpinger/goldpinger` и папка `hubble` описывают сеть: goldpinger на каждом узле опрашивает соседей и рисует задержку между узлами. Папка `victoria-metrics` наблюдает за самим мониторингом, `gpu` нужна только платформам с видеокартами, а `tenants/overview` сводит в одну таблицу потребление тенантов.',
      'The groups of the list follow the layers of the platform. The `main` folder describes nodes, namespaces, pods and volumes, and the dashboard `main/capacity-planning` shows how much CPU and memory on the nodes is already reserved by pod requests. The `control-plane` folder watches the API server, the cluster DNS and etcd, the `flux` folder watches the Flux controllers and the readiness of HelmReleases, and `kubevirt/kubevirt-control-plane` watches the KubeVirt components that run customers’ machines. The dashboard `storage/linstor` shows storage pools and replicas, `seaweedfs/seaweedfs` the object storage, and `goldpinger/goldpinger` and the `hubble` folder describe the network: goldpinger on every node polls its neighbours and draws the latency between nodes. The `victoria-metrics` folder watches the monitoring itself, `gpu` is needed only on platforms with graphics cards, and `tenants/overview` brings the consumption of tenants into one table.',
    ),
    quiz('check-latency', 'cozy.q.c2-m7-dash-latency'),
    text(
      'round',
      'Утренний обход идёт сверху вниз по слоям, от того, что ломает всю платформу, к тому, что задевает одного клиента. Сначала оператор открывает `flux/flux-stats` и проверяет, что все HelmRelease платформы готовы: неготовый пакет платформы держит за собой другие, как в первом модуле. Затем `control-plane/control-plane-status` и `control-plane/kube-etcd`, потому что без API-сервера и etcd не работает ничего. Потом `main/nodes` и `main/capacity-planning`, где видно, не упёрлись ли узлы в память, и `storage/linstor`, где видно, не заполнены ли пулы. В конце `goldpinger/goldpinger` показывает сеть между узлами, а `victoria-metrics/vmalert` подтверждает, что правила оповещений вычисляются и без мониторинга вы не остались.',
      'The morning round goes top down through the layers, from what breaks the whole platform to what touches one customer. First the operator opens `flux/flux-stats` and checks that every HelmRelease of the platform is ready: a platform package that is not ready holds others behind it, as in the first module. Then `control-plane/control-plane-status` and `control-plane/kube-etcd`, because nothing works without the API server and etcd. Then `main/nodes` and `main/capacity-planning`, which show whether the nodes have run into their memory, and `storage/linstor`, which shows whether the pools are full. At the end `goldpinger/goldpinger` shows the network between nodes, and `victoria-metrics/vmalert` confirms that the alert rules are being evaluated and that you are not left without monitoring.',
    ),
    text(
      'round-shots',
      'Первая и третья остановки обхода выглядят так. Наверху панели `flux/flux-stats` стоят счётчики HelmRelease и источников, в том числе неуспешных, а ниже — готовность каждого из них и список приостановленных объектов. Панель `main/capacity-planning` показывает долю процессора и памяти, зарезервированную запросами подов, и сколько ещё можно отдать.\n\n![Панель Flux Cluster Stats: счётчики Cluster Reconcilers, Failing Reconcilers, Kubernetes Manifests Sources и Failing Sources, графики готовности и Suspended Objects](media/cozystack-c2/m7/grafana-flux-stats.png "Панель flux/flux-stats из Cozystack 1.8.0, снятая 29.12.2026 в Grafana учебного тенанта на кластере воркшопов. Метрики Flux и узлов собирает мониторинг tenant-root, а общему кластеру не хватило памяти, чтобы хранилище метрик учебного тенанта заработало, поэтому панели пусты или показывают ноль и отмечены ошибкой запроса. В Grafana tenant-root на этих местах стоят числа и графики.")\n\n![Панель Capacity Planning: Ready Nodes, All Nodes, Namespaces, доли запрошенных и занятых процессора и памяти, Allocatable CPU, Unrequested CPU, Unused Requested CPU](media/cozystack-c2/m7/grafana-capacity-planning.png "Панель main/capacity-planning в том же учебном тенанте и тоже без данных. Справа вверху панель сама подсказывает, что делать с подами в Pending, когда узлам не хватает памяти или процессора.")',
      'This is how the first and the third stops of the round look. At the top of the `flux/flux-stats` dashboard stand the counts of HelmReleases and sources, failing ones included, and below them the readiness of each and the list of suspended objects. The `main/capacity-planning` dashboard shows the share of CPU and memory reserved by pod requests and how much more can be given.\n\n![The Flux Cluster Stats dashboard: the counters Cluster Reconcilers, Failing Reconcilers, Kubernetes Manifests Sources and Failing Sources, readiness graphs and Suspended Objects](media/cozystack-c2/m7/grafana-flux-stats.png "The flux/flux-stats dashboard of Cozystack 1.8.0, taken on 29.12.2026 in the Grafana of a test tenant on the workshop cluster. The metrics of Flux and of the nodes are collected by the monitoring of tenant-root, and the shared cluster had no memory left to start the test tenant’s metrics storage, so the panels are empty or show zero and are marked with a query error. In the Grafana of tenant-root these places hold numbers and graphs.")\n\n![The Capacity Planning dashboard: Ready Nodes, All Nodes, Namespaces, the shares of requested and used CPU and memory, Allocatable CPU, Unrequested CPU, Unused Requested CPU](media/cozystack-c2/m7/grafana-capacity-planning.png "The main/capacity-planning dashboard in the same test tenant, also without data. At the top right the dashboard itself suggests what to do with Pending pods when the nodes lack memory or CPU.")',
    ),
    quiz('check-match', 'cozy.q.c2-m7-dash-match'),
    text(
      'apps',
      'Панели приложений из `dashboards.list` нужны оператору, когда приходит обращение. Клиент видит в своей Grafana ту же панель `db/cloudnativepg` своей базы, что и оператор, поэтому разговор о медленной базе идёт по одному и тому же графику. А если клиент жалуется на то, чего на его панелях не видно, ответ обычно лежит на панелях инфраструктуры, куда смотрит только платформенная команда.',
      'The application dashboards of `dashboards.list` are what the operator needs when a ticket arrives. The customer sees in its Grafana the same `db/cloudnativepg` dashboard of its database as the operator does, so a conversation about a slow database goes over one and the same graph. And if the customer complains about something its dashboards do not show, the answer usually lies on the infrastructure dashboards, which only the platform team looks at.',
    ),
    summary(
      'Мониторинг платформы работает в тенанте `tenant-root`, и только его Grafana получает панели инфраструктуры из списка `dashboards-infra.list`: узлы и ёмкость, control plane и etcd, Flux, KubeVirt, LINSTOR, сеть между узлами, сам мониторинг и обзор тенантов. Утренний обход идёт сверху вниз по слоям: готовность HelmRelease, control plane, узлы и ёмкость, хранилище, сеть и работа правил оповещений. Панели приложений клиент видит так же, как оператор, а панели инфраструктуры видит только платформенная команда.',
      'The platform’s monitoring lives in the tenant `tenant-root`, and only its Grafana gets the infrastructure dashboards of the list `dashboards-infra.list`: nodes and capacity, the control plane and etcd, Flux, KubeVirt, LINSTOR, the network between nodes, the monitoring itself and an overview of tenants. The morning round goes top down through the layers: HelmRelease readiness, the control plane, nodes and capacity, storage, the network and the work of the alert rules. Customers see the application dashboards just as the operator does, while only the platform team sees the infrastructure dashboards.',
    ),
  ],
};
