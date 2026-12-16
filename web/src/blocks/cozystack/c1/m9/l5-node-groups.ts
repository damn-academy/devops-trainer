// Module 9, lesson 5 «Группы узлов и их размер». The KubernetesNodes pool:
// the name `<cluster>-<pool>` that the chart enforces (the fail message of
// kubernetes-nodes.groupName in templates/_helpers.tpl), the immutable field
// `cluster`, instanceType (u1.medium: 1 vCPU, 4 GiB), diskSize 20Gi, roles;
// minReplicas 0 and maxReplicas 10 as the floor and ceiling of the
// cluster-autoscaler (templates/cluster-autoscaler/deployment.yaml,
// node-group auto discovery), maxReplicas 0 pauses the pool; a rollout with
// maxUnavailable 0 needs room for one extra machine. The tenant quota under
// the cluster, in CPU limits: a control plane instance is the kube-apiserver
// (c1.medium, 2 CPU), controller manager, scheduler and konnectivity
// (t1.micro, 500m each) and talos-csr-signer (200m) = 3.7 CPU; etcd three
// members of 1000m and a 4Gi volume each (NOTES.txt); cluster-autoscaler
// 512m; a u1.medium worker 1 CPU (KubeVirt derives the limit from the vCPU
// count in a namespace whose quota limits CPU, kubernetes-nodes README
// podCpuLimit) and a 20Gi disk. Tenant academy starts with cpu 8, memory 16Gi,
// storage 60Gi (golden yaml/tenant-academy.yaml); the labs of this module run
// with the quota the platform team raised to cpu 24, memory 64Gi, storage
// 150Gi (labs/order-cluster.draft.md). The condition line of a failed
// install is helm-controller's InstallFailed with the chart's fail message;
// the middle of the message is elided.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, more, options, quiz, src, summary, text } from './shared';

const NB = ' ';

export const NODE_GROUPS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m9-poolname',
    bi('Команда заказала для кластера front группу узлов KubernetesNodes с именем `workers` и полем `cluster: front`. Что произойдёт?', 'The team ordered a KubernetesNodes node pool named `workers` with the field `cluster: front` for cluster front. What happens?'),
    options(
      [bi('Приложение создастся, но чарт откажется его устанавливать, потому что имя группы должно начинаться с `front-`', 'The application is created, but the chart refuses to install it: the pool’s name must start with `front-`'), bi('Чарт `kubernetes-nodes` проверяет, что имя релиза начинается с `kubernetes-nodes-front-`, и останавливает установку с сообщением об этом.', 'The `kubernetes-nodes` chart checks that the release name starts with `kubernetes-nodes-front-` and stops the installation with a message saying so.')],
      [bi('Группа подключится к кластеру front: поля `cluster` достаточно', 'The pool joins cluster front: the field `cluster` is enough'), bi('Поле `cluster` связывает группу с кластером, но имя группы чарт тоже проверяет, чтобы объекты двух кластеров одного тенанта не совпали по именам.', 'The field `cluster` ties the pool to the cluster, but the chart also checks the pool’s name, so that objects of two clusters in one tenant never share a name.')],
      [bi('API платформы не примет объект и вернёт ошибку при создании', 'The platform API rejects the object and returns an error on creation'), bi('Имя проверяет чарт при установке, а не API при создании объекта, поэтому приложение появляется и остаётся не Ready.', 'The chart checks the name at installation, not the API at creation, so the application appears and stays not Ready.')],
    ),
    ['cozy.kubernetes-nodes'],
  ),
  mcq(
    'cozy.q.c1-m9-autoscale',
    bi('В группе `front-workers` стоят `minReplicas: 2` и `maxReplicas: 3`, обе машины заняты, и команда увеличивает Deployment так, что новые поды не помещаются ни на один узел. Квоты тенанта хватает ещё на одну машину. Что произойдёт?', 'The pool `front-workers` has `minReplicas: 2` and `maxReplicas: 3`, both machines are busy, and the team scales up a Deployment so that the new pods fit on no node. The tenant quota has room for one more machine. What happens?'),
    options(
      [bi('cluster-autoscaler увидит поды в Pending и добавит в группу третью машину, а поды встанут на её узел', 'The cluster autoscaler sees the Pending pods and adds a third machine to the pool, and the pods land on its node'), bi('Число машин между `minReplicas` и `maxReplicas` выбирает cluster-autoscaler по подам, которым не хватило места.', 'The cluster autoscaler picks the number of machines between `minReplicas` and `maxReplicas` from the pods that found no room.')],
      [bi('Поды останутся в Pending, пока команда сама не поднимет `minReplicas` до трёх', 'The pods stay Pending until the team itself raises `minReplicas` to three'), bi('Поднимать нижнюю границу не нужно, потому что в пределах `maxReplicas` машину добавляет cluster-autoscaler.', 'There is no need to raise the floor: within `maxReplicas` the cluster autoscaler adds the machine.')],
      [bi('Скедулер кластера платформы разложит поды по своим узлам', 'The platform cluster’s scheduler places the pods on its own nodes'), bi('Поды кластера front раскладывает только его собственный скедулер по его собственным узлам.', 'Only the own scheduler of cluster front places its pods, and only on its own nodes.')],
    ),
    ['cozy.cluster-autoscaler'],
  ),
  {
    id: 'cozy.q.c1-m9-quota',
    kind: 'multi',
    prompt: bi('Что из перечисленного занимает квоту тенанта academy в кластере платформы? Отметьте все верные варианты.', 'Which of these take up the quota of tenant academy in the platform cluster? Select all that apply.'),
    options: [
      { id: 'cp', text: bi('поды control plane кластера front', 'the control plane pods of cluster front'), correct: true, why: bi('Kamaji запускает их в пространстве имён `tenant-academy`, и каждый экземпляр берёт около 3,7 процессора по лимитам.', 'Kamaji runs them in the namespace `tenant-academy`, and each instance takes about 3.7 CPUs in limits.') },
      { id: 'etcd', text: bi('участники etcd кластера front и их тома', 'the etcd members of cluster front and their volumes'), correct: true, why: bi('Три участника по одному процессору и тому в 4 ГиБ работают там же.', 'Three members of one CPU and a 4 GiB volume each run in the same namespace.') },
      { id: 'vm', text: bi('виртуальные машины рабочих узлов и их диски', 'the worker virtual machines and their disks'), correct: true, why: bi('Под virt-launcher каждой машины и её системный диск принадлежат пространству имён тенанта.', 'Each machine’s virt-launcher pod and its system disk belong to the tenant’s namespace.') },
      { id: 'pods', text: bi('поды Deployment `web` внутри кластера front', 'the pods of Deployment `web` inside cluster front'), why: bi('Эти поды работают на узлах кластера front и тратят ресурсы машин, за которые тенант уже заплатил квотой. Квоту они не трогают, поэтому поды внутри кластера ограничивает размер группы, а не квота тенанта.', 'These pods run on the nodes of cluster front and spend the resources of machines the tenant has already paid for with quota. They do not touch the quota, so the pods inside the cluster are limited by the pool’s size, not by the tenant quota.') },
    ],
    concepts: ['cozy.tenant-quota', 'cozy.kubernetes-nodes'],
  } as QuizItem,
];

const NAME_FAIL = `$ kubectl get kubernetesnodeses.apps.cozystack.io -n tenant-academy workers \\
    -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=False InstallFailed: Helm install failed for release tenant-academy/kubernetes-nodes-workers …
  kubernetes-nodes: release name "kubernetes-nodes-workers" must start with "kubernetes-nodes-front-"
  — name the KubernetesNodes CR <cluster>-<pool> (cluster="front")`;

const COST = `Экземпляр control plane (по лимитам)
  kube-apiserver          c1.medium       2 процессора
  controller-manager      t1.micro        0,5
  скедулер                t1.micro        0,5
  konnectivity            t1.micro        0,5
  talos-csr-signer                        0,2
  итого                                   3,7 процессора
Кластер front с двумя машинами u1.medium
  control plane  2 × 3,7               7,4 процессора
  etcd           3 × 1                 3   процессора, 3 × 4 ГиБ тома
  cluster-autoscaler                   0,5 процессора
  машины         2 × 1                 2   процессора, 2 × 20 ГиБ дисков
  итого                               12,9 процессора, 52 ГиБ хранилища`;

const COST_EN = `One control plane instance (in limits)
  kube-apiserver          c1.medium       2 CPUs
  controller-manager      t1.micro        0.5
  scheduler               t1.micro        0.5
  konnectivity            t1.micro        0.5
  talos-csr-signer                        0.2
  total                                   3.7 CPUs
Cluster front with two u1.medium machines
  control plane  2 × 3.7               7.4 CPUs
  etcd           3 × 1                 3   CPUs, 3 × 4 GiB volumes
  cluster-autoscaler                   0.5 CPUs
  machines       2 × 1                 2   CPUs, 2 × 20 GiB disks
  total                               12.9 CPUs, 52 GiB of storage`;

export const nodeGroups = lesson({
  slug: 'node-groups',
  title: bi('Группы узлов и их размер', 'Node pools and their size'),
  summary: bi(
    'Урок объясняет, как устроена группа узлов KubernetesNodes: имя `<кластер>-<группа>`, тип экземпляра машин, границы `minReplicas` и `maxReplicas`, в которых число машин выбирает cluster-autoscaler. Затем он считает, сколько квоты тенанта берёт кластер: control plane, etcd и каждая машина.',
    'The lesson explains how a KubernetesNodes node pool works: the name `<cluster>-<pool>`, the machines’ instance type, and the bounds `minReplicas` and `maxReplicas` within which the cluster autoscaler picks the number of machines. Then it counts how much of the tenant quota a cluster takes: the control plane, etcd and every machine.',
  ),
  introduces: ['cozy.cluster-autoscaler'],
  uses: ['cozy.kubernetes-nodes', 'cozy.machine-health-check', 'cozy.tenant-quota', 'cozy.instance-type', 'cozy.resources-preset', 'cozy.cluster-api', 'cozy.kamaji', 'cozy.kubevirt', 'cozy.application', 'k8s.node', 'k8s.pod', 'k8s.deployment'],
  minutes: 20,
  sources: src([S.kubernetesApp, S.nodesReadme, S.nodesValues, S.nodesTemplates, S.autoscaler, S.kubernetesCluster, S.kubernetesValues, S.presets, S.instancetypes, S.capiAutoscaler]),
  sections: [
    text(
      'hook',
      `Перед распродажей маркетинг обещает втрое больше посетителей, и разработчики фронтенда спрашивают, сколько узлов будет у кластера \`front\` и кто их добавит. Ответ зависит от двух вещей: от того, как устроена группа узлов, и от того, сколько квоты тенанта academy уже занято. Квота у тенанта одна на всё, и кластер делит её с базами и очередями команды. Урок разбирает обе вещи и заканчивается подсчётом, во сколько тенанту обходится кластер, который вы заказали в лабораторной.`,
      `Before a sale, marketing promises three times as many visitors, and the frontend developers ask how many nodes cluster \`front\` will have and who will add them. The answer depends on two things: how a node pool works, and how much of the quota of tenant academy is already taken. The tenant has one quota for everything, and the cluster shares it with the team’s databases and queues. The lesson covers both and ends by counting what the cluster you ordered in the lab costs the tenant.`,
      'hook',
    ),
    text(
      'pool',
      `Группа узлов — отдельное приложение KubernetesNodes, и все машины одной группы одинаковы. Поле \`instanceType\` задаёт их размер типом экземпляра KubeVirt, по умолчанию \`u1.medium\`, то есть один процессор и 4${NB}ГиБ памяти, поле \`diskSize\` — системный диск, по умолчанию 20${NB}ГиБ, а поле \`roles\` вешает на узлы метки ролей, которые понадобятся в модуле 10. Машины разного размера держат в разных группах одного кластера. Поле \`cluster\` после создания менять нельзя, а имя группы чарт проверяет при установке: оно должно начинаться с имени кластера и дефиса, иначе объекты двух кластеров одного тенанта могли бы совпасть по именам.`,
      `A node pool is a separate KubernetesNodes application, and all the machines of a pool are alike. The field \`instanceType\` sets their size with a KubeVirt instance type, \`u1.medium\` by default, that is, one CPU and 4 GiB of memory; the field \`diskSize\` sets the system disk, 20 GiB by default; and the field \`roles\` puts role labels on the nodes, which you will need in module 10. Machines of different sizes go into different pools of the same cluster. The field \`cluster\` cannot be changed after creation, and the chart checks the pool’s name at installation: it must start with the cluster’s name and a hyphen, otherwise objects of two clusters in one tenant could share a name.`,
    ),
    figure('name-fail', NAME_FAIL),
    quiz('check-name', 'cozy.q.c1-m9-poolname'),
    text(
      'autoscaler',
      `Числа узлов в группе нет, есть только границы. Для каждого кластера тенанта платформа запускает в пространстве имён тенанта [[cozy.cluster-autoscaler|cluster-autoscaler]], и число машин каждой группы выбирает он. Когда в кластере front появляются поды, которым не нашлось места ни на одном узле, cluster-autoscaler добавляет машину, но не больше \`maxReplicas\`. Когда узел долго пустует, он машину убирает, но не меньше \`minReplicas\`. По умолчанию границы равны 0 и 10, поэтому для сервиса, которому нужны узлы всегда, \`minReplicas\` задают явно, а \`maxReplicas: 0\` ставит группу на паузу и убирает все её машины.`,
      `A pool has no node count, only bounds. For every tenant cluster the platform runs a [[cozy.cluster-autoscaler|cluster autoscaler]] in the tenant’s namespace, and it picks the number of machines in each pool. When cluster front gets pods that found no room on any node, the cluster autoscaler adds a machine, but never beyond \`maxReplicas\`. When a node stays idle for long, it removes the machine, but never below \`minReplicas\`. The defaults are 0 and 10, so for a service that always needs nodes \`minReplicas\` is set explicitly, while \`maxReplicas: 0\` pauses the pool and removes all its machines.`,
    ),
    quiz('check-autoscale', 'cozy.q.c1-m9-autoscale'),
    text(
      'quota',
      `Каждая машина группы — под virt-launcher в пространстве имён тенанта, поэтому она занимает [[cozy.tenant-quota|квоту тенанта]]. Машина \`u1.medium\` берёт один процессор по лимитам и 20${NB}ГиБ хранилища под диск. Но дороже машин обходится сам кластер: каждый экземпляр control plane — это kube-apiserver с пресетом \`c1.medium\` и ещё четыре контейнера, всего 3,7${NB}процессора по лимитам, а etcd из трёх участников берёт ещё три процессора и три тома по 4${NB}ГиБ. Подсчёт для кластера front из лабораторной выглядит так:`,
      `Each machine of a pool is a virt-launcher pod in the tenant’s namespace, so it takes up the [[cozy.tenant-quota|tenant quota]]. A \`u1.medium\` machine takes one CPU in limits and 20 GiB of storage for its disk. But the cluster itself costs more than its machines: each control plane instance is a kube-apiserver with the preset \`c1.medium\` and four more containers, 3.7 CPUs in limits altogether, and etcd with three members takes three more CPUs and three 4 GiB volumes. For cluster front from the lab the count looks like this:`,
    ),
    figure('cost', COST, COST_EN),
    text(
      'quota-meaning',
      `Тенант academy начинал курс с квотой в 8${NB}процессоров, 16${NB}ГиБ памяти и 60${NB}ГиБ хранилища, и в неё такой кластер не помещается даже пустым. Поэтому перед лабораторной платформенная команда подняла квоту тенанта до 24${NB}процессоров. Из подсчёта видно и другое: машины стоят дёшево по сравнению с control plane, так что добавить третью машину почти ничего не стоит, а второй кластер даже без машин обойдётся почти в 11${NB}процессоров. Если квота тесная, команда может держать один экземпляр control plane вместо двух или взять для kube-apiserver пресет меньше, но тогда API-сервер кластера будет зависеть от одного узла платформы, как вы видели на схеме «Два кластера». Поды внутри кластера front квоту не занимают: они тратят ресурсы машин, за которые тенант уже заплатил.`,
      `Tenant academy started the course with a quota of 8 CPUs, 16 GiB of memory and 60 GiB of storage, and such a cluster does not fit into it even empty. That is why the platform team raised the tenant’s quota to 24 CPUs before the lab. The count shows something else too: machines are cheap compared with the control plane, so a third machine costs next to nothing, while a second cluster costs almost 11 CPUs even without machines. If the quota is tight, the team can keep one control plane instance instead of two or give the kube-apiserver a smaller preset, but then the cluster’s API server depends on one platform node, as you saw in the diagram “Two clusters”. Pods inside cluster front take no quota: they spend the resources of machines the tenant has already paid for.`,
    ),
    quiz('check-quota', 'cozy.q.c1-m9-quota'),
    ...more(
      text(
        'rollout',
        'Квоте нужен запас и при обновлении группы. Когда меняется тип экземпляра, образ Talos или версия Kubernetes, Cluster API заменяет машины по одной и по умолчанию сначала запускает новую машину, а потом выводит старую: поле `maxUnavailable` равно нулю. Если в квоте нет места ещё на одну машину, обновление останавливается, и новая машина ждёт в Pending, пока команда не освободит квоту или не поставит `maxUnavailable: 1`, разрешив на время обновления работать одной машиной меньше.',
        'A quota also needs headroom when a pool is updated. When the instance type, the Talos image or the Kubernetes version changes, Cluster API replaces the machines one by one, and by default it first brings up a new machine and only then retires an old one: the field `maxUnavailable` is zero. If the quota has no room for one more machine, the update stops, and the new machine waits Pending until the team frees quota or sets `maxUnavailable: 1`, allowing one machine fewer during the update.',
      ),
    ),
    summary(
      'Группа узлов KubernetesNodes называется `<кластер>-<группа>`, а все её машины одного типа экземпляра. Число машин выбирает cluster-autoscaler между `minReplicas` и `maxReplicas`, поэтому размер группы задают границами. Квоту тенанта занимают поды control plane, etcd, cluster-autoscaler и машины рабочих узлов, а поды внутри кластера — нет; дороже всего обходится control plane, около 3,7 процессора по лимитам на экземпляр.',
      'A KubernetesNodes node pool is named `<cluster>-<pool>`, and all its machines have one instance type. The cluster autoscaler picks the number of machines between `minReplicas` and `maxReplicas`, so a pool’s size is set with bounds. The tenant quota is taken by the control plane pods, etcd, the cluster autoscaler and the worker machines, but not by the pods inside the cluster; the control plane costs the most, about 3.7 CPUs in limits per instance.',
    ),
  ],
});
