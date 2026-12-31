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
    bi('Nordline пишет, что задержки между его машинами на разных узлах выросли с утра. Какую панель инфраструктуры оператор платформы откроет первой?', 'Nordline writes that the latency between its machines on different nodes has grown since the morning. Which infrastructure dashboard does the platform operator open first?'),
    options(
      [bi('`goldpinger/goldpinger`', '`goldpinger/goldpinger`'), bi('goldpinger на каждом узле опрашивает своих соседей и показывает задержку и ошибки связи между узлами, то есть отвечает на вопрос клиента.', 'goldpinger on every node polls its neighbors and shows the latency and connection errors between nodes, which answers the customer’s question.')],
      [bi('`flux/flux-stats`', '`flux/flux-stats`'), bi('Панели Flux показывают, как сходятся HelmRelease и источники, а о сети между узлами ничего не говорят.', 'The Flux dashboards show how HelmReleases and sources reconcile and say nothing about the network between nodes.')],
      [bi('`db/cloudnativepg`', '`db/cloudnativepg`'), bi('Это панель приложения: она показывает базы Postgres, а клиент жалуется на сеть между машинами.', 'This is an application dashboard: it shows Postgres databases, while the customer complains about the network between machines.')],
      [bi('`tenants/overview`', '`tenants/overview`'), bi('Обзор тенантов показывает, сколько ресурсов они занимают, а не задержки сети.', 'The tenants overview shows how many resources they take, not the network latency.')],
    ),
    ['cozy.infra-dashboards'],
  ),
  mcq(
    'cozy.q.c2-m7-dash-tenant',
    bi('Суперадминистратор Nordline открыл Grafana своего тенанта и не нашёл панелей узлов и etcd, о которых говорил оператор платформы. Почему?', 'Nordline’s super-admin opened the Grafana of its tenant and did not find the node and etcd dashboards the platform operator talked about. Why?'),
    options(
      [bi('Панели инфраструктуры ставятся только в `tenant-root`, а в тенанты клиентов попадают только панели приложений', 'Infrastructure dashboards are installed only in `tenant-root`, and customer tenants get only the application dashboards'), bi('Пакет `monitoring` раздаёт список `dashboards-infra.list` только тенанту `tenant-root` и `cozy-monitoring`, потому что узлы и control plane общие для всех клиентов.', 'The `monitoring` package hands the `dashboards-infra.list` list only to the tenant `tenant-root` and `cozy-monitoring`, because the nodes and the control plane are shared by all customers.')],
      [bi('У суперадминистратора тенанта нет права читать панели Grafana, которые поставила платформа', 'A tenant super-admin has no permission to read the Grafana dashboards the platform installed'), bi('Свои панели клиент видит, а панелей инфраструктуры в его Grafana нет совсем.', 'The customer sees its own dashboards; the infrastructure dashboards are not in its Grafana at all.')],
      [bi('Панели появятся в Grafana тенанта после её перезапуска и повторной загрузки списков', 'The dashboards appear in the tenant’s Grafana after it restarts and reloads its lists'), bi('Перезапуск ничего не добавит, потому что список панелей тенанта задаёт пакет `monitoring`.', 'A restart adds nothing: the tenant’s list of dashboards is set by the `monitoring` package.')],
    ),
    ['cozy.infra-dashboards', 'cozy.tenant-dashboards'],
  ),
  {
    id: 'cozy.q.c2-m7-dash-match',
    kind: 'match',
    prompt: bi('Сопоставьте утренний вопрос оператора платформы с панелью инфраструктуры, которая на него отвечает.', 'Match each of the platform operator’s morning questions with the infrastructure dashboard that answers it.'),
    pairs: [
      { id: 'flux', left: bi('все ли HelmRelease платформы готовы', 'are all the platform’s HelmReleases ready'), right: bi('`flux/flux-stats`', '`flux/flux-stats`') },
      { id: 'cap', left: bi('хватит ли узлам памяти под новые заказы', 'do the nodes have enough memory for new orders'), right: bi('`main/capacity-planning`', '`main/capacity-planning`') },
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
    'Мониторинг платформы работает в тенанте `tenant-root`, и только там Grafana показывает панели инфраструктуры: узлы и ёмкость, control plane и etcd, Flux, KubeVirt, хранилище, сеть между узлами и сам мониторинг. Урок разбирает список этих панелей из Cozystack 1.8.0 и порядок, в котором оператор платформы просматривает их каждое утро.',
    'The platform’s monitoring lives in the tenant `tenant-root`, and only there does Grafana show the infrastructure dashboards: nodes and capacity, the control plane and etcd, Flux, KubeVirt, storage, the network between nodes and the monitoring itself. The lesson goes through the list of these dashboards in Cozystack 1.8.0 and the order in which the platform operator looks at them every morning.',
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
      'Платформенная команда, которая не смотрит на панели, узнаёт о заполненном пуле хранения или отстающем etcd из обращения клиента, когда у того уже не создаётся диск или медленно работает кластер. Если каждое утро пять минут просматривать панели, команда узнаёт о таком сбое на несколько часов или дней раньше и успевает устранить его до того, как его заметят клиенты. К концу модуля вы будете отделять фон от новых оповещений, раскладывать шторм оповещений по причинам и находить ошибку пакета в журналах платформы; это проверят симулятор и тест модуля.',
      'A platform team that does not look at its dashboards learns about a full storage pool or a lagging etcd from a customer’s ticket, when the customer can no longer create a disk or its cluster has slowed down. Five minutes over the dashboards every morning let the team learn about such a failure hours or days earlier and fix it before customers notice. By the end of the module you will tell the background from new alerts, sort an alert storm by its causes and find a package’s error in the platform’s logs; the simulator and the module quiz check this.',
      'hook',
    ),
    text(
      'where',
      `В курсе «Cozystack для команд приложений» вы видели [[cozy.tenant-dashboards|панели тенанта]] ([урок «Метрики и панели тенанта»](${c1Link('metrics-dashboards')})): тенант с включённым мониторингом получает свою Grafana с панелями приложений из списка \`dashboards.list\`, то есть баз, брокеров, машин и входящего трафика. Мониторинг самой платформы устроен так же и работает в тенанте \`tenant-root\`, но его Grafana получает ещё один список, \`dashboards-infra.list\`. Пакет \`monitoring\` ставит эти [[cozy.infra-dashboards|панели инфраструктуры]] только в \`tenant-root\` и \`cozy-monitoring\`, потому что узлы, control plane и хранилище общие для всех клиентов и клиентам их не показывают. Вот этот список целиком, как он лежит в исходниках Cozystack 1.8.0. Часть до косой черты — папка панели в Grafana, а после неё — сама панель:`,
      `In the course Cozystack for Application Teams you saw the [[cozy.tenant-dashboards|tenant dashboards]] ([lesson “The tenant’s metrics and dashboards”](${c1Link('metrics-dashboards')})): a tenant with monitoring on gets its own Grafana with the application dashboards from \`dashboards.list\`, that is, databases, brokers, machines and incoming traffic. The platform’s own monitoring is built the same way and lives in the tenant \`tenant-root\`, but its Grafana gets one more list, \`dashboards-infra.list\`. The \`monitoring\` package installs these [[cozy.infra-dashboards|infrastructure dashboards]] only in \`tenant-root\` and \`cozy-monitoring\`, because the nodes, the control plane and the storage are shared by all customers and are not shown to them. Here is the whole list, as it appears in the Cozystack 1.8.0 source. The part before the slash is the dashboard’s folder in Grafana, and the part after it is the dashboard itself:`,
    ),
    figure('list-out', INFRA),
    text(
      'list-shot',
      'В Grafana каждая часть до косой черты становится папкой, и панели инфраструктуры лежат рядом с папками панелей приложений.\n\n![Список панелей Grafana по папкам: cache, clickhouse, control-plane, db, dotdc, flux, goldpinger, gpu, hubble, ingress, kafka, kubevirt, main, mongodb, nats, seaweedfs, storage, tenants, victoria-metrics](media/cozystack-c2/m7/grafana-infra-folders.png "Папки панелей в Grafana тенанта tenant-root, Cozystack 1.8.0: папки панелей инфраструктуры из dashboards-infra.list стоят в одном списке с папками панелей приложений.")',
      'In Grafana each part before the slash becomes a folder, and the infrastructure dashboards sit next to the folders of the application dashboards.\n\n![The Grafana dashboard list by folder: cache, clickhouse, control-plane, db, dotdc, flux, goldpinger, gpu, hubble, ingress, kafka, kubevirt, main, mongodb, nats, seaweedfs, storage, tenants, victoria-metrics](media/cozystack-c2/m7/grafana-infra-folders.png "Dashboard folders in the Grafana of the tenant tenant-root, Cozystack 1.8.0: the infrastructure dashboard folders from dashboards-infra.list appear in the same list as the application dashboard folders.")',
    ),
    quiz('check-tenant', 'cozy.q.c2-m7-dash-tenant'),
    text(
      'groups',
      'Группы списка повторяют слои платформы. Папка `main` описывает узлы, пространства имён, поды и тома, а панель `main/capacity-planning` показывает, сколько процессора и памяти на узлах уже зарезервировано запросами подов. Папка `control-plane` следит за API-сервером, DNS кластера и etcd, папка `flux` — за контроллерами Flux и готовностью HelmRelease, а `kubevirt/kubevirt-control-plane` — за компонентами KubeVirt, которые запускают машины клиентов. Панель `storage/linstor` показывает пулы хранения и реплики, `seaweedfs/seaweedfs` — объектное хранилище, а `goldpinger/goldpinger` и папка `hubble` описывают сеть: goldpinger на каждом узле опрашивает соседей и строит график задержки между узлами. Папка `victoria-metrics` наблюдает за самим мониторингом, `gpu` нужна только платформам с видеокартами, а `tenants/overview` сводит в одну таблицу потребление тенантов.',
      'The groups of the list follow the layers of the platform. The `main` folder describes nodes, namespaces, pods and volumes, and the dashboard `main/capacity-planning` shows how much CPU and memory on the nodes is already reserved by pod requests. The `control-plane` folder watches the API server, the cluster DNS and etcd, the `flux` folder watches the Flux controllers and the readiness of HelmReleases, and `kubevirt/kubevirt-control-plane` watches the KubeVirt components that run customers’ machines. The dashboard `storage/linstor` shows storage pools and replicas, `seaweedfs/seaweedfs` the object storage, and `goldpinger/goldpinger` and the `hubble` folder describe the network: goldpinger on every node polls its neighbors and draws the latency between nodes. The `victoria-metrics` folder watches the monitoring itself, `gpu` is needed only on platforms with graphics cards, and `tenants/overview` puts the resource usage of all tenants into one table.',
    ),
    quiz('check-latency', 'cozy.q.c2-m7-dash-latency'),
    text(
      'round',
      'Утренний обход идёт сверху вниз по слоям, от того, что ломает всю платформу, к тому, что задевает одного клиента. Сначала оператор платформы открывает `flux/flux-stats` и проверяет, что все HelmRelease платформы готовы: неготовый пакет платформы задерживает другие, как в первом модуле. Затем он открывает `control-plane/control-plane-status` и `control-plane/kube-etcd`, потому что без API-сервера и etcd не работает ничего. Потом наступает очередь `main/nodes` и `main/capacity-planning`, где видно, не кончается ли на узлах память, и `storage/linstor`, где видно, не заполнены ли пулы. В конце `goldpinger/goldpinger` показывает сеть между узлами, а `victoria-metrics/vmalert` подтверждает, что правила оповещений вычисляются и без мониторинга вы не остались.',
      'The morning round goes top down through the layers, from what breaks the whole platform to what touches one customer. First the platform operator opens `flux/flux-stats` and checks that every HelmRelease of the platform is ready: a platform package that is not ready holds up the others, as in the first module. Next come `control-plane/control-plane-status` and `control-plane/kube-etcd`, because nothing works without the API server and etcd. After them come `main/nodes` and `main/capacity-planning`, which show whether the nodes are running out of memory, and `storage/linstor`, which shows whether the pools are full. At the end `goldpinger/goldpinger` shows the network between nodes, and `victoria-metrics/vmalert` confirms that the alert rules are being evaluated and that you are not left without monitoring.',
    ),
    text(
      'round-shots',
      'Первая и третья остановки обхода выглядят так. Наверху панели `flux/flux-stats` стоят счётчики HelmRelease и источников, в том числе неуспешных, а ниже — готовность каждого из них и список приостановленных объектов. Панель `main/capacity-planning` показывает долю процессора и памяти, зарезервированную запросами подов, и сколько ещё можно отдать.\n\n![Панель Flux Cluster Stats: счётчики Cluster Reconcilers, Failing Reconcilers, Kubernetes Manifests Sources и Failing Sources, графики готовности и Suspended Objects](media/cozystack-c2/m7/grafana-flux-stats.png "Панель flux/flux-stats в Grafana тенанта tenant-root, Cozystack 1.8.0. Наверху стоят счётчики HelmRelease и источников, ниже — готовность каждого из них и список приостановленных объектов, и на вашей платформе в этих местах будут числа и графики за выбранный период.")\n\n![Панель Capacity Planning: Ready Nodes, All Nodes, Namespaces, доли запрошенных и занятых процессора и памяти, Allocatable CPU, Unrequested CPU, Unused Requested CPU](media/cozystack-c2/m7/grafana-capacity-planning.png "Панель main/capacity-planning в той же Grafana. На ней видны доли процессора и памяти, зарезервированные запросами подов, а справа вверху панель сама подсказывает, что делать с подами в Pending, когда узлам не хватает памяти или процессора.")',
      'This is how the first and the third stops of the round look. At the top of the `flux/flux-stats` dashboard stand the counts of HelmReleases and sources, failing ones included, and below them the readiness of each and the list of suspended objects. The `main/capacity-planning` dashboard shows the share of CPU and memory reserved by pod requests and how much is still free to allocate.\n\n![The Flux Cluster Stats dashboard: the counters Cluster Reconcilers, Failing Reconcilers, Kubernetes Manifests Sources and Failing Sources, readiness graphs and Suspended Objects](media/cozystack-c2/m7/grafana-flux-stats.png "The flux/flux-stats dashboard in the Grafana of the tenant tenant-root, Cozystack 1.8.0. At the top stand the counts of HelmReleases and sources, below them the readiness of each and the list of suspended objects, and on your platform these places hold numbers and graphs for the chosen period.")\n\n![The Capacity Planning dashboard: Ready Nodes, All Nodes, Namespaces, the shares of requested and used CPU and memory, Allocatable CPU, Unrequested CPU, Unused Requested CPU](media/cozystack-c2/m7/grafana-capacity-planning.png "The main/capacity-planning dashboard in the same Grafana. It shows the shares of CPU and memory reserved by pod requests, and at the top right the dashboard itself suggests what to do with Pending pods when the nodes lack memory or CPU.")',
    ),
    quiz('check-match', 'cozy.q.c2-m7-dash-match'),
    text(
      'apps',
      'Панели приложений из `dashboards.list` нужны оператору платформы, когда приходит обращение. Клиент видит в своей Grafana ту же панель `db/cloudnativepg` своей базы, что и оператор платформы, поэтому разговор о медленной базе идёт по одному и тому же графику. А если клиент жалуется на то, чего на его панелях не видно, ответ обычно лежит на панелях инфраструктуры, куда смотрит только платформенная команда.',
      'The application dashboards of `dashboards.list` are what the platform operator needs when a ticket arrives. In its Grafana, the customer sees the same `db/cloudnativepg` dashboard for its database as the platform operator does, so both sides discuss a slow database over the same graph. And if the customer complains about something its dashboards do not show, the answer usually lies on the infrastructure dashboards, which only the platform team looks at.',
    ),
    summary(
      'Мониторинг платформы работает в тенанте `tenant-root`, и только его Grafana получает панели инфраструктуры из списка `dashboards-infra.list`: узлы и ёмкость, control plane и etcd, Flux, KubeVirt, LINSTOR, сеть между узлами, сам мониторинг и обзор тенантов. Утренний обход идёт сверху вниз по слоям: готовность HelmRelease, control plane, узлы и ёмкость, хранилище, сеть и работа правил оповещений. Панели приложений клиент видит так же, как оператор платформы, а панели инфраструктуры видит только платформенная команда.',
      'The platform’s monitoring lives in the tenant `tenant-root`, and only its Grafana gets the infrastructure dashboards from `dashboards-infra.list`: nodes and capacity, the control plane and etcd, Flux, KubeVirt, LINSTOR, the network between nodes, the monitoring itself and an overview of tenants. The morning round goes top down through the layers: HelmRelease readiness, the control plane, nodes and capacity, storage, the network and the work of the alert rules. Customers see the application dashboards just as the platform operator does, while only the platform team sees the infrastructure dashboards.',
    ),
  ],
};
