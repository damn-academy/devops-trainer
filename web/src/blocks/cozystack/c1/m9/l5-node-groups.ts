// Module 9, lesson 5 «Группы узлов и их размер». The KubernetesNodes group:
// the name `<cluster>-<group>` that the chart enforces (the fail message of
// kubernetes-nodes.groupName in templates/_helpers.tpl), the immutable field
// `cluster`, instanceType (u1.medium: 1 vCPU, 4 GiB), diskSize 20Gi, roles;
// minReplicas 0 and maxReplicas 10 as the floor and ceiling of the
// cluster-autoscaler (templates/cluster-autoscaler/deployment.yaml,
// node-group auto discovery), maxReplicas 0 pauses the group; a rollout with
// maxUnavailable 0 needs room for one extra machine. The tenant quota under
// the cluster, in CPU limits: a control plane instance is the kube-apiserver
// (c1.medium, 2 CPU), controller manager, scheduler and konnectivity
// (t1.micro, 500m each) and talos-csr-signer (200m) = 3.7 CPU; etcd three
// members of 1000m and a 4Gi volume each (NOTES.txt); cluster-autoscaler
// 512m; on the KubeVirt substrate the chart always runs two more Deployments
// in the tenant's namespace: <release>-kcsi-controller with seven containers
// of 512m/512Mi limits (templates/csi/deploy.yaml) and <release>-kccm with
// 512m/512Mi (templates/kccm/manager.yaml); a u1.medium worker 1 CPU (KubeVirt
// derives the limit from the vCPU count in a namespace whose quota limits
// CPU, kubernetes-nodes README podCpuLimit) and a 20Gi disk. Cluster front
// with two workers: 7.4 + 3 + 3.584 + 0.512 + 0.512 + 2 = 17.0 CPUs and 52Gi
// of storage; a second cluster without workers 15.0 CPUs. The CSI driver
// creates a DataVolume/PVC in the tenant's namespace for every PVC of the
// tenant cluster (csi/deploy.yaml --infra-cluster-namespace,
// csi/infra-cluster-service-account.yaml), kccm a Service for every
// LoadBalancer Service. A rollout has maxUnavailable 0 and maxSurge 1
// (kubernetes-nodes templates/nodegroup.yaml:1122-1142). Tenant academy
// starts with cpu 8, memory 16Gi, storage 60Gi (golden yaml/tenant-academy.yaml),
// raised to cpu 32, memory 48Gi, storage 160Gi before module 5 (labs/apps-common.ts BROKERS_QUOTA),
// and the applications modules 4-6 tried out go before module 9 (labs/clusters.ts clearTrialApps);
// the labs of this module run with the quota the platform team raised to cpu
// 48, memory 96Gi, storage 200Gi. The tenant chart makes requests.cpu a tenth
// of the cpu quota. Cluster front's requests, from the 1.8.0 charts rendered
// with helm: per control plane instance kube-apiserver 200m, controller
// manager, scheduler and konnectivity 50m each, talos-csr-signer 10m (x2 =
// 720m); etcd 3 x 100m; cluster-autoscaler 125m; kcsi-controller 875m; kccm
// 125m; two u1.medium workers 100m each = 2345m, the requests.cpu the lab's
// quota shows. A quota of 32 would give 3.2 CPUs of requests and leave less
// than one for the databases, the cache, the machine billing and their hook
// jobs; a second cluster (15 more by limits) does not fit next to them. The condition line of a failed
// install is helm-controller's InstallFailed with the chart's fail message;
// the middle of the message is elided.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, options, quiz, src, summary, text } from './shared';

const NB = ' ';

export const NODE_GROUPS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m9-poolname',
    bi('Команда заказала для кластера front группу узлов KubernetesNodes с именем `workers` и полем `cluster: front`. Что произойдёт?', 'The team ordered a KubernetesNodes node group named `workers` with the `cluster: front` field for the front cluster. What happens?'),
    options(
      [bi('Чарт откажется устанавливать группу, потому что имя не начинается с `front-`', 'The chart does not install the group, because its name does not start with `front-`'), bi('Чарт `kubernetes-nodes` проверяет, что имя релиза начинается с `kubernetes-nodes-front-`, и останавливает установку с сообщением об этом.', 'The `kubernetes-nodes` chart checks that the release name starts with `kubernetes-nodes-front-` and stops the installation with a message saying so.')],
      [bi('Группа подключится к кластеру front: поля `cluster` достаточно', 'The group joins the front cluster: the `cluster` field is enough'), bi('Поле `cluster` связывает группу с кластером, но имя группы чарт тоже проверяет, чтобы объекты двух кластеров одного тенанта не совпали по именам.', 'The `cluster` field ties the group to the cluster, but the chart also checks the group’s name, so that objects of two clusters in one tenant never share a name.')],
      [bi('API платформы не примет объект и сразу вернёт ошибку при создании', 'The platform API rejects the object and returns an error right on creation'), bi('Имя проверяет чарт при установке, а не API при создании объекта, поэтому приложение появляется и остаётся не Ready.', 'The chart checks the name at installation, not the API at creation, so the application appears and stays not Ready.')],
    ),
    ['cozy.kubernetes-nodes'],
  ),
  mcq(
    'cozy.q.c1-m9-autoscale',
    bi('В группе `front-workers` стоят `minReplicas: 2` и `maxReplicas: 3`, обе машины заняты, и команда увеличивает Deployment так, что новые поды не помещаются ни на один узел. Квоты тенанта хватает ещё на одну машину. Что произойдёт?', 'The `front-workers` group has `minReplicas: 2` and `maxReplicas: 3`, both machines are busy, and the team scales up a Deployment so that the new pods fit on no node. The tenant quota has room for one more machine. What happens?'),
    options(
      [bi('cluster-autoscaler увидит поды в Pending и добавит в группу третью машину для них', 'The cluster autoscaler sees the Pending pods and adds a third machine for them'), bi('Число машин между `minReplicas` и `maxReplicas` выбирает cluster-autoscaler по подам, которым не хватило места.', 'The cluster autoscaler picks the number of machines between `minReplicas` and `maxReplicas` from the pods that found no room.')],
      [bi('Поды останутся в Pending, пока команда сама не увеличит `minReplicas` до трёх', 'The pods stay Pending until the team itself raises `minReplicas` to three'), bi('Увеличивать нижнюю границу не нужно, потому что в пределах `maxReplicas` машину добавляет cluster-autoscaler.', 'There is no need to raise the floor: within `maxReplicas` the cluster autoscaler adds the machine.')],
      [bi('Скедулер кластера платформы разложит поды по своим узлам', 'The platform cluster’s scheduler places the pods on its own nodes'), bi('Поды кластера front раскладывает только его собственный скедулер по его собственным узлам.', 'The pods of the front cluster are placed only by that cluster’s scheduler, and only on the cluster’s own nodes.')],
    ),
    ['cozy.cluster-autoscaler'],
  ),
  {
    id: 'cozy.q.c1-m9-quota',
    kind: 'multi',
    prompt: bi('Что из перечисленного занимает квоту тенанта academy в кластере платформы?', 'Which of these take up the quota of the academy tenant in the platform cluster?'),
    options: [
      { id: 'svc', text: bi('контроллер драйвера CSI и cloud-controller-manager кластера front', 'the CSI driver controller and the cloud-controller-manager of the front cluster'), correct: true, why: bi('Чарт `kubernetes` запускает их Deployment в пространстве имён `tenant-academy`, и вместе они берут больше четырёх процессоров по лимитам.', 'The `kubernetes` chart runs their Deployments in the `tenant-academy` namespace, and together they take more than four CPUs in limits.') },
      { id: 'pvc', text: bi('PVC на 10 ГиБ, который команда создала внутри кластера front', 'a 10 GiB PVC the team created inside the front cluster'), correct: true, why: bi('Для каждого тома кластера front драйвер CSI создаёт том в пространстве имён тенанта, и этот том занимает квоту хранилища.', 'For every volume of the front cluster the CSI driver creates a volume in the tenant’s namespace, and that volume takes up the storage quota.') },
      { id: 'cp', text: bi('поды control plane кластера front', 'the control plane pods of the front cluster'), correct: true, why: bi('Kamaji запускает их в пространстве имён `tenant-academy`, и каждый экземпляр берёт около 3,7 процессора по лимитам.', 'Kamaji runs them in the `tenant-academy` namespace, and each instance takes about 3.7 CPUs in limits.') },
      { id: 'etcd', text: bi('участники etcd кластера front и их тома', 'the etcd members of the front cluster and their volumes'), correct: true, why: bi('Три участника по одному процессору и тому в 4 ГиБ работают там же.', 'Three members of one CPU and a 4 GiB volume each run in the same namespace.') },
      { id: 'vm', text: bi('виртуальные машины рабочих узлов и их диски', 'the worker virtual machines and their disks'), correct: true, why: bi('Под virt-launcher каждой машины и её системный диск принадлежат пространству имён тенанта.', 'Each machine’s virt-launcher pod and its system disk belong to the tenant’s namespace.') },
      { id: 'pods', text: bi('поды Deployment `web` внутри кластера front', 'the pods of Deployment `web` inside the front cluster'), why: bi('Эти поды работают на узлах кластера front и тратят процессор и память машин, за которые тенант уже заплатил квотой. Процессор и память квоты они не трогают, поэтому поды внутри кластера ограничивает размер группы, а не квота тенанта.', 'These pods run on the nodes of the front cluster and spend the CPU and memory of machines the tenant has already paid for with quota. They do not touch the CPU and memory quota, so the pods inside the cluster are limited by the group’s size, not by the tenant quota.') },
    ],
    concepts: ['cozy.tenant-quota', 'cozy.kubernetes-nodes'],
  } as QuizItem,
  mcq(
    'cozy.q.c1-m9-rollout',
    bi('В группе `front-workers` две машины `u1.medium`, а в квоте тенанта свободен один процессор. Команда меняет у группы `instanceType` на `u1.large`, у которого два процессора. Что произойдёт?', 'The `front-workers` group has two `u1.medium` machines, and the tenant quota has one CPU free. The team changes the group’s `instanceType` to `u1.large`, which has two CPUs. What happens?'),
    options(
      [bi('Cluster API создаст первую машину `u1.large`, квота не пропустит её под, и обновление остановится, а старые машины продолжат работать', 'Cluster API creates the first `u1.large` machine, the quota rejects its pod, and the update stops while the old machines keep running'), bi('По умолчанию `maxUnavailable` равен нулю, поэтому новая машина должна заработать раньше, чем уйдёт старая. Ей нужны два процессора, а свободен один, так что машина ждёт в Pending, пока команда не освободит квоту или не поставит `maxUnavailable: 1`.', 'By default `maxUnavailable` is zero, so a new machine must be up before an old one leaves. It needs two CPUs while one is free, so the machine waits Pending until the team frees quota or sets `maxUnavailable: 1`.')],
      [bi('Cluster API сначала удалит одну старую машину и на освободившийся процессор поставит новую', 'Cluster API first deletes one old machine and puts the new one on the freed CPU'), bi('Так было бы с `maxUnavailable: 1`. По умолчанию старая машина уходит только после того, как новая заработала.', 'That would happen with `maxUnavailable: 1`. By default an old machine leaves only after the new one is up.')],
      [bi('Платформа отклонит изменение группы сразу, потому что новым машинам не хватит квоты', 'The platform rejects the change to the group at once, because the new machines will not fit into the quota'), bi('Изменение приложения квоту не проверяет, как вы видели в модуле 1. Отказ придёт позже, когда квота не пропустит под новой машины.', 'A change to an application is not checked against the quota, as you saw in module 1. The rejection comes later, when the quota rejects the new machine’s pod.')],
    ),
    ['cozy.kubernetes-nodes', 'cozy.tenant-quota'],
  ),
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
  control plane         2 × 3,7        7,4 процессора
  etcd                  3 × 1          3   процессора, 3 × 4 ГиБ тома
  драйвер CSI           7 × 0,512      3,6 процессора
  cloud-controller      1 × 0,512      0,5 процессора
  cluster-autoscaler    1 × 0,512      0,5 процессора
  машины                2 × 1          2   процессора, 2 × 20 ГиБ дисков
  итого                                17  процессоров, 52 ГиБ хранилища`;

const COST_EN = `One control plane instance (in limits)
  kube-apiserver          c1.medium       2 CPUs
  controller-manager      t1.micro        0.5
  scheduler               t1.micro        0.5
  konnectivity            t1.micro        0.5
  talos-csr-signer                        0.2
  total                                   3.7 CPUs
Cluster front with two u1.medium machines
  control plane         2 × 3.7        7.4 CPUs
  etcd                  3 × 1          3   CPUs, 3 × 4 GiB volumes
  CSI driver            7 × 0.512      3.6 CPUs
  cloud-controller      1 × 0.512      0.5 CPUs
  cluster-autoscaler    1 × 0.512      0.5 CPUs
  machines              2 × 1          2   CPUs, 2 × 20 GiB disks
  total                                17  CPUs, 52 GiB of storage`;

export const nodeGroups = lesson({
  slug: 'node-groups',
  title: bi('Группы узлов и их размер', 'Node groups and their size'),
  summary: bi(
    'Урок объясняет, как устроена группа узлов KubernetesNodes: имя `<кластер>-<группа>`, тип экземпляра машин, границы `minReplicas` и `maxReplicas`, в которых число машин выбирает cluster-autoscaler. Затем он считает, сколько квоты тенанта берёт кластер: control plane, etcd и каждая машина.',
    'The lesson explains how a KubernetesNodes node group works: the name `<cluster>-<group>`, the machines’ instance type, and the bounds `minReplicas` and `maxReplicas` within which the cluster autoscaler picks the number of machines. Then it counts how much of the tenant quota a cluster takes: the control plane, etcd and every machine.',
  ),
  introduces: ['cozy.cluster-autoscaler'],
  uses: ['cozy.kubernetes-nodes', 'cozy.machine-health-check', 'cozy.tenant-quota', 'cozy.instance-type', 'cozy.resources-preset', 'cozy.cluster-api', 'cozy.kamaji', 'cozy.kubevirt', 'cozy.application', 'k8s.node', 'k8s.pod', 'k8s.deployment'],
  minutes: 20,
  sources: src([S.kubernetesApp, S.nodesReadme, S.nodesValues, S.nodesTemplates, S.autoscaler, S.kubernetesCluster, S.kubernetesValues, S.presets, S.instancetypes, S.capiAutoscaler]),
  sections: [
    text(
      'hook',
      `Перед распродажей маркетинг обещает втрое больше посетителей, и разработчики фронтенда спрашивают, сколько узлов будет у кластера \`front\` и кто их добавит. Ответ зависит от двух вещей: от того, как устроена группа узлов, и от того, сколько квоты тенанта academy уже занято. Квота у тенанта одна на всё, и кластер делит её с базами и очередями команды. Урок разбирает обе вещи и заканчивается подсчётом, во сколько тенанту обходится кластер, который вы заказали в лабораторной.`,
      `Before a sale, marketing promises three times as many visitors, and the frontend developers ask how many nodes cluster \`front\` will have and who will add them. The answer depends on two things: how a node group works, and how much of the quota of the academy tenant is already taken. The tenant has one quota for everything, and the cluster shares it with the team’s databases and queues. The lesson covers both and ends by counting what the cluster you ordered in the lab costs the tenant.`,
      'hook',
    ),
    text(
      'group',
      `Группа узлов — отдельное приложение KubernetesNodes, и все машины одной группы одинаковы. Поле \`instanceType\` задаёт их размер типом экземпляра KubeVirt, по умолчанию \`u1.medium\`, то есть один процессор и 4${NB}ГиБ памяти, поле \`diskSize\` — системный диск, по умолчанию 20${NB}ГиБ, а поле \`roles\` ставит на узлы метки ролей, которые понадобятся в модуле 10. Машины разного размера заказывают разными группами одного кластера. Поле \`cluster\` после создания менять нельзя, а имя группы чарт проверяет при установке: оно должно начинаться с имени кластера и дефиса, иначе объекты двух кластеров одного тенанта могли бы совпасть по именам. Группу узлов заказывает суперадминистратор тенанта: уровень \`admin\` может заказать само приложение Kubernetes, но не KubernetesNodes (роль \`cozy:tenant:admin\` версии 1.8.0 перечисляет kuberneteses и оставляет kubernetesnodeses уровню \`super-admin\`).`,
      `A node group is a separate KubernetesNodes application, and all the machines of a group are alike. The \`instanceType\` field sets their size with a KubeVirt instance type, \`u1.medium\` by default, that is, one CPU and 4 GiB of memory; the \`diskSize\` field sets the system disk, 20 GiB by default; and the \`roles\` field puts role labels on the nodes, which you will need in module 10. Machines of different sizes go into different groups of the same cluster. The \`cluster\` field cannot be changed after creation, and the chart checks the group’s name at installation: it must start with the cluster’s name and a hyphen, otherwise objects of two clusters in one tenant could share a name. A node group is ordered by the tenant’s super-admin: the \`admin\` level may order the Kubernetes application itself but not KubernetesNodes (the \`cozy:tenant:admin\` role of v1.8.0 lists kuberneteses and leaves kubernetesnodeses to \`super-admin\`).`,
    ),
    figure('name-fail', NAME_FAIL),
    quiz('check-name', 'cozy.q.c1-m9-poolname'),
    text(
      'autoscaler',
      `Числа узлов в группе нет, есть только границы. Для каждого кластера тенанта платформа запускает в пространстве имён тенанта [[cozy.cluster-autoscaler|cluster-autoscaler]], и число машин каждой группы выбирает он. Когда в кластере front появляются поды, которым не нашлось места ни на одном узле, cluster-autoscaler добавляет машину, но не больше \`maxReplicas\`. Машину он убирает, когда поды её узла помещаются на других узлах, а запросы (requests) подов этого узла занимают меньше половины его выделяемых ресурсов (allocatable), но не меньше \`minReplicas\`. Фактическую загрузку процессора он при этом не смотрит. В Cozystack 1.8 cluster-autoscaler запущен с \`--scale-down-unneeded-time=30s\`, так что такому узлу хватает 30${NB}секунд, чтобы его машину убрали, а поды переехали на другие узлы. Задержку после добавления машины чарт не меняет, поэтому первые 10${NB}минут после того, как группа выросла, cluster-autoscaler машины не убирает, а PodDisruptionBudget, который не разрешает выселить под, удерживает узел и дольше. Поэтому \`minReplicas\` задают не меньше числа узлов, на которых сервис должен работать всегда. По умолчанию границы равны 0 и 10, поэтому для сервиса \`minReplicas\` задают явно, а \`maxReplicas: 0\` ставит группу на паузу и убирает все её машины.`,
      `A group has no node count, only bounds. For every tenant cluster the platform runs a [[cozy.cluster-autoscaler|cluster autoscaler]] in the tenant’s namespace, and it picks the number of machines in each group. When the front cluster gets pods that found no room on any node, the cluster autoscaler adds a machine, but never beyond \`maxReplicas\`. It removes a machine when the pods of its node fit on other nodes and the requests of the pods on that node take less than half of its allocatable resources, but never below \`minReplicas\`. It does not look at the actual CPU load. In Cozystack 1.8 the cluster autoscaler runs with \`--scale-down-unneeded-time=30s\`, so 30${NB}seconds in that state are enough for the machine to be removed and its pods moved to other nodes. The chart does not change the delay after a machine is added, so for the first 10${NB}minutes after the group grew the cluster autoscaler removes no machines, and a PodDisruptionBudget that does not allow a pod to be evicted keeps the node even longer. That is why \`minReplicas\` is set no lower than the number of nodes the service must always run on. The defaults are 0 and 10, so for a service \`minReplicas\` is set explicitly, while \`maxReplicas: 0\` pauses the group and removes all its machines.`,
    ),
    quiz('check-autoscale', 'cozy.q.c1-m9-autoscale'),
    text(
      'quota',
      `Каждая машина группы — под virt-launcher в пространстве имён тенанта, поэтому она занимает [[cozy.tenant-quota|квоту тенанта]]. Машина \`u1.medium\` берёт один процессор по лимитам и 20${NB}ГиБ хранилища под диск. Но дороже машин обходится сам кластер: каждый экземпляр control plane — это kube-apiserver с пресетом \`c1.medium\` и ещё четыре контейнера, всего 3,7${NB}процессора по лимитам, а etcd из трёх участников берёт ещё три процессора и три тома по 4${NB}ГиБ. Кроме того, приложение \`kubernetes\` запускает в пространстве имён тенанта три служебных Deployment: контроллер драйвера CSI \`kubernetes-front-kcsi-controller\` из семи контейнеров по 0,512${NB}процессора, cloud-controller-manager \`kubernetes-front-kccm\` и cluster-autoscaler, у каждого из которых лимит 0,512${NB}процессора. Подсчёт для кластера front из лабораторной выглядит так:`,
      `Each machine of a group is a virt-launcher pod in the tenant’s namespace, so it takes up the [[cozy.tenant-quota|tenant quota]]. A \`u1.medium\` machine takes one CPU in limits and 20 GiB of storage for its disk. But the cluster itself costs more than its machines: each control plane instance is a kube-apiserver with the \`c1.medium\` preset and four more containers, 3.7 CPUs in limits altogether, and etcd with three members takes three more CPUs and three 4 GiB volumes. Besides, the \`kubernetes\` application runs three supporting Deployments in the tenant’s namespace: the CSI driver controller \`kubernetes-front-kcsi-controller\` with seven containers of 0.512 CPUs each, the cloud-controller-manager \`kubernetes-front-kccm\` and the cluster autoscaler, each with a limit of 0.512 CPUs. For the front cluster from the lab the count looks like this:`,
    ),
    figure('cost', COST, COST_EN),
    text(
      'quota-meaning',
      `Тенант academy начинал курс с квотой в 8${NB}процессоров, 16${NB}ГиБ памяти и 60${NB}ГиБ хранилища, и в неё такой кластер не помещается даже пустым. Перед модулем 5 платформенная команда увеличила квоту до 32${NB}процессоров, 48${NB}ГиБ и 160${NB}ГиБ, но и туда кластер не помещается рядом с приложениями, которые уже работают в тенанте. Поэтому перед лабораторной платформенная команда увеличила квоту тенанта до 48${NB}процессоров, 96${NB}ГиБ памяти и 200${NB}ГиБ хранилища: 17${NB}процессоров по лимитам уйдут кластеру, остальное останется базам, кэшу и машине \`billing\`, которые уже работали в прежней квоте, с запасом на третью машину группы и на обновление машин. Тесной оказывается и вторая половина квоты: чарт тенанта разрешает подам запросить (requests) десятую часть процессоров квоты, и при квоте в 32${NB}процессора кластер front один занял бы около 2,3 из 3,2${NB}процессора запросов, так что базам, кэшу, машине \`billing\` и служебным заданиям их чартов осталось бы меньше одного процессора запросов. Из подсчёта видно и другое: машины стоят дёшево по сравнению с control plane и служебными подами, так что добавить третью машину почти ничего не стоит, а второй кластер даже без машин обойдётся в 15${NB}процессоров и в эту квоту уже не поместится. Если квота тесная, команда может запустить один экземпляр control plane вместо двух или взять для kube-apiserver пресет меньше, но тогда API-сервер кластера будет зависеть от одного узла платформы, как вы видели на схеме «Два кластера». Поды внутри кластера front процессор и память квоты не занимают: они тратят ресурсы машин, за которые тенант уже заплатил. Но каждый том, который заказывает кластер front, драйвер CSI создаёт в пространстве имён тенанта, и такой том занимает квоту хранилища. Так же для каждого Service типа LoadBalancer в кластере front cloud-controller-manager создаёт Service в пространстве имён тенанта.`,
      `The academy tenant started the course with a quota of 8 CPUs, 16 GiB of memory and 60 GiB of storage, and such a cluster does not fit into it even empty. Before module 5 the platform team raised the quota to 32 CPUs, 48 GiB and 160 GiB, but the cluster does not fit there either next to the applications already running in the tenant. That is why the platform team raised the tenant’s quota to 48 CPUs, 96 GiB of memory and 200 GiB of storage before the lab: 17 CPUs in limits go to the cluster, and the rest stays with the databases, the cache and the \`billing\` machine, which already ran in the old quota, with room for a third machine in the group and for a rollout of the machines. The other half of the quota turns out tight as well: the tenant chart lets pods request a tenth of the quota’s CPUs, and with a quota of 32 CPUs the front cluster alone would take about 2.3 of the 3.2 CPUs allowed for requests, leaving the databases, the cache, the \`billing\` machine and the helper jobs of their charts less than one CPU in requests. The count shows something else too: machines are cheap compared with the control plane and the system pods, so a third machine costs next to nothing, while a second cluster costs 15 CPUs even without machines and no longer fits into this quota. If the quota is tight, the team can keep one control plane instance instead of two or give the kube-apiserver a smaller preset, but then the cluster’s API server depends on one platform node, as you saw in the diagram “Two clusters”. Pods inside the front cluster take no CPU or memory quota: they spend the resources of machines the tenant has already paid for. But for every volume the front cluster orders, the CSI driver creates a volume in the tenant’s namespace, and that volume takes up the storage quota. In the same way, for every Service of type LoadBalancer in the front cluster the cloud-controller-manager creates a Service in the tenant’s namespace.`,
    ),
    text(
      'quota-traps',
      `На установке Cozystack 1.8.0 тесная квота остановила кластер ещё в двух местах, которых в подсчёте лимитов не видно. Поды участников etcd не поместились в квоту запросов (\`requests.cpu\`): оператор etcd записал отказ только в свой журнал, в событиях пространства имён тенанта его не было, а объект EtcdCluster через некоторое время перешёл в состояние BootstrapFailed, и заказ кластера пришлось удалить и повторить с большей квотой. Кроме того, диск каждой машины CDI наполняет через временный том примерно того же размера, около 21${NB}ГиБ для диска в 20${NB}ГиБ, и на время загрузки этот том тоже занимает квоту хранилища: когда места не хватило, событие ErrExceededQuota назвало временный том с суффиксом \`-scratch\`.`,
      `On a Cozystack 1.8.0 installation a tight quota stopped the cluster in two more places that the count of limits does not show. The pods of the etcd members did not fit into the quota of requests (\`requests.cpu\`): the etcd operator wrote the rejection only to its own log, the events of the tenant’s namespace did not show it, and after a while the EtcdCluster object went to the BootstrapFailed state, so the cluster order had to be deleted and repeated with a larger quota. Besides, CDI fills each machine’s disk through a temporary volume of about the same size, about 21 GiB for a 20 GiB disk, and while the image loads that volume takes up storage quota too: when there was no room, the ErrExceededQuota event named the temporary volume with the \`-scratch\` suffix.`,
    ),
    quiz('check-quota', 'cozy.q.c1-m9-quota'),
    text(
        'rollout',
        'Квоте нужен запас и при обновлении группы. Когда меняется тип экземпляра, образ Talos или версия Kubernetes, Cluster API заменяет машины по одной и по умолчанию сначала запускает новую машину, а потом выводит старую: поле `maxUnavailable` равно нулю. Если в квоте нет места ещё на одну машину, обновление останавливается, и новая машина ждёт в Pending, пока команда не освободит квоту или не поставит `maxUnavailable: 1`, разрешив на время обновления работать одной машиной меньше.',
        'A quota also needs headroom when a group is updated. When the instance type, the Talos image or the Kubernetes version changes, Cluster API replaces the machines one by one, and by default it first brings up a new machine and only then retires an old one: the `maxUnavailable` field is zero. If the quota has no room for one more machine, the update stops, and the new machine waits Pending until the team frees quota or sets `maxUnavailable: 1`, allowing one machine fewer during the update.',
    ),
    quiz('check-rollout', 'cozy.q.c1-m9-rollout'),
    text(
      'version-upgrade',
      'Так же по одной заменяются машины, когда команда обновляет версию Kubernetes своего кластера. Версию задают два поля: `version` приложения `kubernetes` определяет версию control plane, а `version` каждой группы KubernetesNodes — версию её узлов; в Cozystack 1.8.0 оба поля принимают версии от `v1.31` до `v1.35`. Обновляют в таком порядке: сначала поле `version` приложения `kubernetes`, чтобы Kamaji обновил control plane, затем по очереди каждую группу узлов. Обратный порядок чарт не пропускает: если версия группы окажется выше версии control plane, установка группы завершится ошибкой, потому что узлы не должны опережать API-сервер, а отставать от него на время обновления им можно. Версию повышают на одну минорную за раз, потому что правила совместимости версий Kubernetes не поддерживают обновление control plane через версию.',
      'Machines are replaced one by one in the same way when the team upgrades the Kubernetes version of its cluster. Two fields set the version: `version` of the `kubernetes` application sets the control plane version, and `version` of each KubernetesNodes group sets the version of its nodes; in Cozystack 1.8.0 both fields accept versions from `v1.31` to `v1.35`. The order is: first the `version` field of the `kubernetes` application, so that Kamaji upgrades the control plane, then each node group in turn. The chart does not allow the reverse order: if a group’s version is ahead of the control plane’s, the group’s install fails, because nodes must not be ahead of the API server, although they may lag behind it during an upgrade. The version goes up one minor release at a time, because the Kubernetes version skew policy does not support upgrading the control plane across a minor release.',
    ),
    summary(
      'Группа узлов KubernetesNodes называется `<кластер>-<группа>`, а все её машины одного типа экземпляра. Число машин выбирает cluster-autoscaler между `minReplicas` и `maxReplicas`, поэтому размер группы задают границами. Квоту тенанта занимают поды control plane, etcd, служебные поды кластера (драйвер CSI, cloud-controller-manager, cluster-autoscaler), машины рабочих узлов и тома, которые заказывает кластер, а процессор и память подов внутри кластера — нет. Кластер front с двумя машинами берёт около 17 процессоров, и дороже всего обходится control plane, около 3,7 процессора по лимитам на экземпляр. Обновлению группы нужен запас квоты ещё на одну машину.',
      'A KubernetesNodes node group is named `<cluster>-<group>`, and all its machines have one instance type. The cluster autoscaler picks the number of machines between `minReplicas` and `maxReplicas`, so a group’s size is set with bounds. The tenant quota is taken by the control plane pods, etcd, the cluster’s system pods (the CSI driver, the cloud-controller-manager, the cluster autoscaler), the worker machines and the volumes the cluster orders, but not by the CPU and memory of the pods inside the cluster. The front cluster with two machines takes about 17 CPUs, and the control plane costs the most, about 3.7 CPUs in limits per instance. Updating a group needs quota for one more machine.',
    ),
  ],
});
