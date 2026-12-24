// Module 5, lesson 2 «Kubernetes как услуга». Core idea: the catalog
// application `kubernetes` gives a team its own cluster whose control plane
// runs as pods in the platform cluster (Kamaji), with its own etcd per
// cluster since 1.8, and whose worker nodes are Talos virtual machines that
// Cluster API creates from separate KubernetesNodes pools. Ends with when a
// team needs a VM, a catalog application or a cluster of its own.
// Facts: packages/apps/kubernetes and kubernetes-nodes READMEs at v1.8.0,
// docs v1.8 /kubernetes, the v1.8.0 changelog.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, mcq, more, options, quiz, src, summary, text } from './shared';

export const K8S_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m5-kamaji-where',
    bi('Команда заказала в тенанте `academy` приложение `kubernetes` с именем `dev`. Где работает kube-apiserver этого кластера?', 'A team ordered the `kubernetes` application named `dev` in the `academy` tenant. Where does this cluster’s kube-apiserver run?'),
    options(
      [bi('В поде кластера платформы, который запустил Kamaji', 'In a pod of the platform cluster that Kamaji started'), bi('Kamaji запускает control plane каждого кластера тенанта подами в кластере платформы, поэтому под control plane не нужны отдельные машины.', 'Kamaji runs the control plane of every tenant cluster as pods in the platform cluster, so the control plane needs no machines of its own.')],
      [bi('На первой из рабочих виртуальных машин кластера `dev`', 'On the first worker virtual machine of the `dev` cluster'), bi('Рабочие машины кластера тенанта выполняют только поды команды, а control plane к ним не относится.', 'The worker machines of a tenant cluster run only the team’s pods, and the control plane is not on them.')],
      [bi('В общем kube-apiserver кластера платформы, в отдельном пространстве имён', 'In the shared kube-apiserver of the platform cluster, in a separate namespace'), bi('У кластера тенанта свой kube-apiserver и своё хранилище, иначе команда не получила бы права администратора своего кластера.', 'A tenant cluster has its own kube-apiserver and its own store; otherwise the team could not be an administrator of its own cluster.')],
    ),
    ['cozy.kamaji', 'cozy.tenant-kubernetes'],
  ),
  mcq(
    'cozy.q.m5-etcd-own',
    bi('Что изменилось в Cozystack 1.8 в хранении данных кластеров тенантов?', 'What changed in Cozystack 1.8 in how tenant clusters store their data?'),
    options(
      [bi('Каждый новый кластер тенанта получает собственный etcd', 'Every new tenant cluster gets an etcd of its own'), bi('Раньше кластеры тенанта делили etcd тенанта. С 1.8 нагрузка, данные и квота одного кластера не зависят от соседнего.', 'Before, the clusters of a tenant shared the tenant’s etcd. From 1.8 one cluster’s load, data and quota do not depend on another’s.')],
      [bi('Все кластеры тенантов перешли на etcd кластера платформы', 'All tenant clusters moved to the etcd of the platform cluster'), bi('Наоборот, 1.8 отделяет данные каждого кластера даже от соседей по тенанту.', 'On the contrary, 1.8 separates each cluster’s data even from its neighbors in the tenant.')],
      [bi('Кластеры тенантов хранят состояние в PostgreSQL из каталога', 'Tenant clusters keep their state in PostgreSQL from the catalog'), bi('Kamaji поддерживает разные хранилища, но Cozystack 1.8 даёт каждому кластеру etcd.', 'Kamaji supports various stores, but Cozystack 1.8 gives each cluster an etcd.')],
    ),
    ['cozy.tenant-kubernetes'],
  ),
  mcq(
    'cozy.q.m5-cluster-quota',
    bi('Команда заказала в тенанте `academy` кластер `dev` с одним пулом рабочих машин. Что из этого кластера учитывается в квоте тенанта `academy`?', 'A team ordered the `dev` cluster with one pool of worker machines in the `academy` tenant. What of this cluster counts against the quota of the `academy` tenant?'),
    options(
      [bi('Поды control plane, участники etcd и рабочие машины, то есть всё, из чего состоит кластер', 'The control plane pods, the etcd members and the worker machines: everything the cluster is made of'), bi('Всё это работает в пространстве имён тенанта в кластере платформы: control plane подами Kamaji, etcd отдельным объектом EtcdCluster, рабочие машины подами virt-launcher. Поэтому квота тенанта считает их ресурсы, как ресурсы любых других подов.', 'All of it runs in the tenant’s namespace in the platform cluster: the control plane as Kamaji pods, etcd as an EtcdCluster object of its own, the worker machines as virt-launcher pods. So the tenant’s quota counts their resources like those of any other pods.')],
      [bi('Только рабочие машины, а control plane и etcd обеспечивает платформа', 'Only the worker machines, while the platform provides the control plane and etcd'), bi('Поды control plane и участники etcd работают в пространстве имён тенанта, и их процессоры, память и тома тоже входят в его квоту.', 'The control plane pods and the etcd members run in the tenant’s namespace, and their CPU, memory and volumes count against its quota too.')],
      [bi('Ничего, потому что у кластера тенанта свой API-сервер и свои квоты', 'Nothing, because a tenant cluster has its own API server and its own quotas'), bi('Квоты внутри кластера `dev` команда задаёт сама, но всё, из чего этот кластер состоит, запускается в кластере платформы в пространстве имён тенанта и учитывается в квоте тенанта.', 'The team sets quotas inside the `dev` cluster itself, but everything the cluster is made of runs in the platform cluster in the tenant’s namespace and counts against the tenant’s quota.')],
    ),
    ['cozy.tenant-kubernetes', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.m5-worker-replace',
    bi('Рабочая машина кластера тенанта перестала отвечать и уже несколько минут находится в состоянии NotReady. Кто её заменит?', 'A worker machine of a tenant cluster stopped responding and has been NotReady for several minutes. What replaces it?'),
    options(
      [bi('Cluster API: проверка MachineHealthCheck пула заменит её новой машиной', 'Cluster API: the pool’s MachineHealthCheck replaces it'), bi('Пул `KubernetesNodes` описывает рабочие машины объектами Cluster API, и сломанную машину заменяют, а не чинят.', 'A `KubernetesNodes` pool describes worker machines as Cluster API objects, and a broken machine is replaced, not repaired.')],
      [bi('Kamaji: он перезапускает control plane вместе с рабочими машинами', 'Kamaji: it restarts the control plane together with the worker machines'), bi('Kamaji отвечает только за control plane, рабочие машины создаёт и заменяет Cluster API.', 'Kamaji is in charge of the control plane only; Cluster API creates and replaces worker machines.')],
      [bi('Никто, и команде придётся зайти на машину по SSH и перезапустить kubelet', 'Nobody: the team must log in to the machine over SSH and restart the kubelet'), bi('Рабочие узлы работают на Talos, где нет SSH, а машины пула заменяет Cluster API.', 'Worker nodes run Talos, which has no SSH, and Cluster API replaces the machines of the pool.')],
    ),
    ['cozy.cluster-api'],
  ),
  {
    id: 'cozy.q.m5-choose',
    kind: 'match',
    prompt: bi('Сопоставьте запрос продуктовой команды «Веллума» с тем, что ей лучше заказать в Cozystack.', 'Match each request of a Vellum product team with what it should order in Cozystack.'),
    pairs: [
      { id: 'legacy', left: bi('старая программа, которая работает только под Windows Server', 'an old program that runs only on Windows Server'), right: bi('виртуальная машина: VMDisk и VMInstance', 'a virtual machine: VMDisk and VMInstance') },
      { id: 'db', left: bi('база PostgreSQL для отчётов с репликой', 'a PostgreSQL database for reports with a replica'), right: bi('приложение Postgres из каталога', 'the Postgres application from the catalog') },
      { id: 'operators', left: bi('свои операторы и CRD, права администратора кластера', 'their own operators and CRDs, cluster administrator permissions'), right: bi('приложение kubernetes, свой кластер', 'the kubernetes application, a cluster of their own') },
    ],
    explain: bi(
      'Выбор зависит от того, чем команда хочет управлять сама. Программе, которой нужна своя операционная система, нужна машина; базе с репликой — управляемая услуга, за которой следит оператор; а своим операторам и CRD — собственный кластер, где у команды есть права администратора.',
      'The choice depends on what the team wants to manage itself. A program that needs its own operating system needs a machine; a database with a replica needs a managed service that an operator looks after; and the team’s own operators and CRDs need a cluster of its own where the team has administrator permissions.',
    ),
    concepts: ['cozy.tenant-kubernetes', 'cozy.vminstance', 'cozy.managed-service'],
  },
];

export const tenantKubernetes: Lesson = {
  id: 'cozystack-fundamentals.tenant-kubernetes',
  block: BLOCK,
  title: bi('Kubernetes как услуга', 'Kubernetes as a service'),
  summary: bi(
    'Продуктовая команда может заказать в каталоге собственный кластер Kubernetes. Вы разберёте, где работают его control plane и etcd, откуда берутся его рабочие узлы и когда команде нужна виртуальная машина, когда приложение каталога, а когда свой кластер.',
    'A product team can order a Kubernetes cluster of its own from the catalog. You will see where its control plane and etcd run, where its worker nodes come from, and when a team needs a virtual machine, a catalog application or a cluster of its own.',
  ),
  introduces: ['cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api'],
  uses: ['cozy.catalog', 'cozy.tenant', 'cozy.tenant-namespace', 'cozy.tenant-quota', 'cozy.management-cluster', 'cozy.talos', 'cozy.kubevirt', 'cozy.vminstance', 'cozy.instance-type', 'cozy.live-migration', 'cozy.managed-service', 'k8s.control-plane', 'k8s.etcd', 'k8s.crd', 'k8s.operator', 'k8s.kubeconfig'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.kubernetes, S.kubernetesNodes, S.kubernetesEtcd, S.srcKubernetes, S.changelog, S.kamaji, S.clusterApi]),
  sections: [
    text(
      'hook',
      'Другая продуктовая команда «Веллума» пишет новый сервис и хочет поставить в Kubernetes свои операторы и CustomResourceDefinition, а для этого ей нужны права администратора кластера. Дать ей права администратора кластера платформы, на котором работает сама платформа, нельзя: так команда увидит чужие [[cozy.tenant|тенанты]] и сможет сломать всё облако компании. Ставить для неё отдельные серверы долго и дорого. Cozystack решает эту задачу приложением каталога `kubernetes`: команда получает собственный кластер с полными правами, а платформа запускает его на тех же серверах, что и всё остальное.',
      'Another Vellum product team is writing a new service and wants to install its own operators and CustomResourceDefinitions in Kubernetes, which needs cluster administrator permissions. You cannot make the team an administrator of the platform cluster the platform itself runs on: the team would see other [[cozy.tenant|tenants]] and could break the company’s whole cloud. Setting up separate servers for it is slow and costly. Cozystack solves this with the catalog application `kubernetes`: the team gets a cluster of its own with full permissions, and the platform runs it on the same servers as everything else.',
      'hook',
    ),
    text(
      'what',
      'Заказанный в каталоге кластер называют [[cozy.tenant-kubernetes|Kubernetes тенанта]], а кластер, на котором работает Cozystack, — [[cozy.management-cluster|кластером платформы]]. Кластер тенанта полностью отделён от кластера платформы: у него свой API-сервер, своё хранилище состояния и свои рабочие узлы, а версию Kubernetes команда выбирает сама, от 1.31 до 1.35. Когда кластер готов, команда скачивает файл kubeconfig из консоли, в разделе секретов приложения, или получает его командой kubectl из пространства имён своего тенанта:\n\n```\nkubectl get tenantsecret -n tenant-<тенант> kubernetes-<кластер>-admin-kubeconfig \\\n  -o go-template=\'{{ printf "%s\\n" (index .data "admin.conf" | base64decode) }}\' > admin.conf\n```\n\nС этим файлом команда работает со своим кластером как с любым другим: ставит операторы, создаёт пространства имён, заказывает Service с типом LoadBalancer и тома.',
      'A cluster ordered from the catalog is called [[cozy.tenant-kubernetes|tenant Kubernetes]], and the cluster Cozystack runs on is the [[cozy.management-cluster|platform cluster]]. A tenant cluster is fully separate from the platform cluster: it has its own API server, its own state store and its own worker nodes, and the team picks the Kubernetes version itself, from 1.31 to 1.35. Once the cluster is ready, the team downloads the kubeconfig file from the console, in the application’s secrets section, or gets it with kubectl from its tenant’s namespace:\n\n```\nkubectl get tenantsecret -n tenant-<tenant> kubernetes-<cluster>-admin-kubeconfig \\\n  -o go-template=\'{{ printf "%s\\n" (index .data "admin.conf" | base64decode) }}\' > admin.conf\n```\n\nWith this file the team works with its cluster like with any other: it installs operators, creates namespaces, and orders LoadBalancer Services and volumes.',
    ),
    text(
      'control-plane',
      'Самое необычное в таком кластере — где работает его control plane. Обычно kube-apiserver, controller-manager и scheduler занимают отдельные машины control plane, и на десяток кластеров понадобилось бы три десятка таких машин. Cozystack вместо этого запускает control plane каждого кластера тенанта подами в кластере платформы с помощью проекта [[cozy.kamaji|Kamaji]]. Эти поды работают в пространстве имён тенанта, по умолчанию в двух экземплярах, и их ресурсы учитываются в квоте тенанта. Пользователи кластера тенанта этих подов не видят: для них это обычный кластер со своим API-сервером по адресу вида `kubernetes-<кластер>.<домен тенанта>`.\n\nСостояние кластера хранит etcd, и в версии 1.8 каждый новый кластер тенанта получает собственный etcd. Раньше кластеры одного тенанта делили его общий etcd, и тяжёлый кластер мог замедлить соседей. Теперь вместе с кластером создаётся объект EtcdCluster `kubernetes-<кластер>-etcd`, по умолчанию из трёх участников, и удаляется он тоже вместе с кластером. Каждый участник занимает до одного процессора, 512 МиБ памяти и том на 4 ГиБ, и всё это тоже входит в квоту тенанта.',
      'What is most unusual about such a cluster is where its control plane runs. Usually kube-apiserver, controller-manager and scheduler take separate control-plane machines, and ten clusters would need thirty such machines. Instead, Cozystack runs the control plane of every tenant cluster as pods in the platform cluster, with the [[cozy.kamaji|Kamaji]] project. These pods run in the tenant’s namespace, two replicas by default, and their resources count against the tenant’s quota. Users of the tenant cluster do not see these pods: to them it is an ordinary cluster with its own API server at an address like `kubernetes-<cluster>.<tenant domain>`.\n\nThe cluster’s state is kept by etcd, and in version 1.8 every new tenant cluster gets an etcd of its own. Before, the clusters of one tenant shared its common etcd, and a heavy cluster could slow its neighbors down. Now an EtcdCluster object `kubernetes-<cluster>-etcd` is created with the cluster, three members by default, and it is deleted with the cluster too. Each member takes up to one CPU, 512 MiB of memory and a 4 GiB volume, and all of it also counts against the tenant’s quota.',
    ),
    quiz('q-cp', 'cozy.q.m5-kamaji-where', 'cozy.q.m5-etcd-own', 'cozy.q.m5-cluster-quota'),
    text(
      'workers',
      'Рабочие узлы кластера тенанта — виртуальные машины KubeVirt в кластере платформы, те же, что вы разбирали в прошлом уроке, только заказывает их не команда, а платформа. На этих машинах работает Talos Linux, как и на серверах самой платформы, поэтому на них нет оболочки и SSH. Создаёт машины [[cozy.cluster-api|Cluster API]], проект Kubernetes, который описывает машины кластера объектами Kubernetes и сам создаёт, обновляет и заменяет их.\n\nМашины собраны в пулы. Каждый пул — отдельное приложение `KubernetesNodes` с именем вида `<кластер>-<пул>`, например `dev-md0`. Пул задаёт размер машин типом экземпляра (по умолчанию `u1.medium`), системный диск на 20 ГиБ и границы `minReplicas` и `maxReplicas`, между которыми автомасштабирование кластера меняет число машин. Из пула Cluster API создаёт MachineDeployment, похожий на Deployment из мира подов, и проверку MachineHealthCheck, которая заменяет машину, если она не переходит в состояние Ready или выходит из него. Диски рабочих машин лежат в классе `replicated`, и когда узел кластера платформы уходит на обслуживание, такие машины переносит Cluster API, по возможности живой миграцией, а если она не удаётся, создаёт машину заново. Учтите одну особенность прав в версии 1.8.0: администратор тенанта может заказать сам кластер `kubernetes`, но не пул `KubernetesNodes`, потому что этого ресурса нет в его роли, и пулы рабочих машин создаёт уровень `super-admin`.',
      'The worker nodes of a tenant cluster are KubeVirt virtual machines in the platform cluster, the same kind you studied in the previous lesson, except that the platform orders them rather than the team. They run Talos Linux, like the platform’s own servers, so they have no shell and no SSH. The machines are created by [[cozy.cluster-api|Cluster API]], a Kubernetes project that describes a cluster’s machines as Kubernetes objects and creates, upgrades and replaces them itself.\n\nThe machines are grouped into pools. Each pool is a separate `KubernetesNodes` application named like `<cluster>-<pool>`, for example `dev-md0`. A pool sets the machine size with an instance type (`u1.medium` by default), a 20 GiB system disk and the bounds `minReplicas` and `maxReplicas` between which the cluster autoscaler changes the number of machines. From the pool Cluster API creates a MachineDeployment, which resembles a Deployment in the world of pods, and a MachineHealthCheck, which replaces a machine that does not become Ready or stops being Ready. The worker machines’ disks are in the `replicated` class, and when a node of the platform cluster goes down for maintenance, Cluster API moves these machines, by live migration when it can, and creates the machine again when it cannot. Note one detail of the access permissions in version 1.8.0: a tenant administrator can order the `kubernetes` cluster itself but not a `KubernetesNodes` pool, because that resource is missing from the administrator’s role, so worker pools are created by the `super-admin` access level.',
    ),
    quiz('q-workers', 'cozy.q.m5-worker-replace'),
    text(
      'choose',
      'Теперь у продуктовой команды три способа получить вычислительные ресурсы, и выбор между ними определяет, сколько работы останется на ней самой. Виртуальная машина нужна тому, что не переносится в контейнер: старой программе под Windows Server, системе со своим ядром, готовой программе поставщика. За гостевую систему в ней отвечает команда, а платформа отвечает за диск, размещение и переезд машины. Приложение каталога, например Postgres, нужно, когда команде нужна сама услуга, а не сервер под неё: обновления и реплики берёт на себя платформа, а резервные копии она делает, когда их включили в заказе. Собственный кластер нужен, когда команда сама пишет и выкладывает сервисы в контейнерах и ей нужны свои операторы и права администратора. Кластер требует больше всего внимания самой команды, потому что всё внутри него, от пространств имён до обновлений приложений, остаётся на ней.',
      'A product team now has three ways to get compute, and the choice decides how much work stays with the team itself. A virtual machine is for what does not move into a container: an old program on Windows Server, a system with its own kernel, off-the-shelf vendor software. The team is responsible for the guest system, while the platform is responsible for the disk, the placement and the moves of the machine. A catalog application such as Postgres is for when the team needs the service itself rather than a server for it: the platform takes over upgrades and replicas, and it makes backups once they are turned on in the order. A cluster of its own is for when the team writes and ships its services in containers and needs its own operators and administrator permissions. A cluster demands the most attention from the team, because everything inside it, from namespaces to application upgrades, stays with the team.',
    ),
    quiz('q-choose', 'cozy.q.m5-choose'),
    ...more(
      text(
        'delete-order',
        'Пулы и кластер удаляют и обновляют в определённом порядке. Пулы `KubernetesNodes` удаляют раньше самого кластера `kubernetes`. При обновлении версии сначала меняют версию у кластера, а потом у каждого пула: версия пула может отставать от версии кластера, пока идёт обновление, но не может её опережать. Это то же правило расхождения версий, которое действует для kubelet и API-сервера в любом кластере Kubernetes.',
        'Pools and the cluster are deleted and upgraded in a fixed order. The `KubernetesNodes` pools are deleted before the `kubernetes` cluster itself. For a version upgrade, the cluster’s version is changed first and then each pool’s: a pool’s version may lag behind the cluster’s during an upgrade but may not lead it. This is the same version skew rule that holds for the kubelet and the API server in any Kubernetes cluster.',
      ),
    ),
    summary(
      'Приложение каталога `kubernetes` даёт команде собственный кластер. Его control plane работает подами в кластере платформы благодаря Kamaji, его состояние с версии 1.8 хранит собственный etcd, а рабочие узлы — виртуальные машины Talos, которые Cluster API создаёт и заменяет по пулам `KubernetesNodes`. Машину заказывают для программ, которые нельзя запустить в контейнере, приложение каталога — когда команде нужна готовая услуга, а свой кластер — когда ей нужны свои операторы и права администратора.',
      'The catalog application `kubernetes` gives a team a cluster of its own. Its control plane runs as pods in the platform cluster thanks to Kamaji, its state has been kept by an etcd of its own since version 1.8, and its worker nodes are Talos virtual machines that Cluster API creates and replaces by `KubernetesNodes` pools. Order a virtual machine for software that cannot run in a container, a catalog application when you need a managed service, and a cluster of your own when the team needs its own operators and administrator permissions.',
    ),
  ],
};
