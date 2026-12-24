// Module 9, lesson 1 «Когда команде нужен свой кластер». Why a team orders
// the `kubernetes` application (the rights of a tenant from golden
// 09-access-levels.txt: no pods/log, no pods/exec, no secrets, no
// HelmReleases), what the cluster is made of and where each part runs: the
// control plane as pods Kamaji runs in the tenant's namespace
// (controlPlane.replicas 2), its own etcd `kubernetes-<name>-etcd` (three
// members), the worker nodes as KubeVirt virtual machines that Cluster API
// creates from a separate KubernetesNodes application named
// `<cluster>-<group>`, and the secret `kubernetes-<name>-admin-kubeconfig`.
// The living model «Два кластера». Facts: packages/apps/kubernetes
// (values.yaml, templates/cluster.yaml, etcd.yaml, NOTES.txt),
// packages/apps/kubernetes-nodes (README.md, values.yaml), golden
// 09-access-levels.txt. The service Deployments kcsi-controller and kccm
// (templates/csi/deploy.yaml, kccm/manager.yaml) and cluster-autoscaler run
// in the tenant's namespace too. Timing of a lost worker: pods leave a node
// on the 300 s unreachable toleration, the MachineHealthCheck counts its 5 min
// from Ready=Unknown (kubernetes-nodes values.yaml readyUnknownTimeout).

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, look, mcq, options, quiz, src, summary, text } from './shared';

export const OWN_CLUSTER_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m9-when',
    bi('Какая из этих потребностей команды «Заказы» — повод заказать свой кластер Kubernetes, а не обойтись приложениями каталога в тенанте academy?', 'Which of these needs of the Orders team is a reason to order a Kubernetes cluster of its own rather than make do with catalog applications in the academy tenant?'),
    options(
      [bi('Фронтенду нужен оператор со своими CRD, а разработчикам — журналы подов в терминале', 'The frontend needs an operator with its own CRDs, and the developers need pod logs in the terminal'), bi('Ставить свои операторы и читать журналы подов через API тенант не может, а в своём кластере команда — администратор.', 'A tenant cannot install its own operators or read pod logs through the API, while in its own cluster the team is an administrator.')],
      [bi('Сервису нужна ещё одна база PostgreSQL', 'The service needs one more PostgreSQL database'), bi('Базу заказывают в каталоге приложением Postgres, как в модуле 2; свой кластер для этого не нужен.', 'A database is ordered from the catalog as a Postgres application, as in module 2; no cluster of your own is needed for it.')],
      [bi('Приложениям тенанта не хватает процессора', 'The tenant’s applications are short of CPU'), bi('Свой кластер тоже занимает квоту тенанта, и немало: процессора от него больше не станет. Квоту увеличивает администратор платформы.', 'A cluster of your own also takes up the tenant’s quota, and plenty of it, so it brings no extra CPU. The platform administrator raises the quota.')],
      [bi('Базу отчётов нужно открыть аналитику по внешнему адресу, чтобы он подключался к ней из дома', 'The reports database has to be opened to an analyst at an external address so that they can connect from home'), bi('Внешний адрес у базы включает поле `external`, а кластер для этого не нужен; об этом модуль 10.', 'The `external` field gives a database an external address, and no cluster is needed for it; module 10 covers this.')],
    ),
    ['cozy.tenant-kubernetes'],
  ),
  {
    id: 'cozy.q.c1-m9-where',
    kind: 'match',
    prompt: bi('Сопоставьте часть кластера front с местом, где она работает.', 'Match each part of the front cluster with the place where it runs.'),
    pairs: [
      { id: 'api', left: bi('kube-apiserver кластера front', 'the kube-apiserver of the front cluster'), right: bi('под Kamaji в пространстве имён `tenant-academy` кластера платформы', 'a Kamaji pod in the `tenant-academy` namespace of the platform cluster') },
      { id: 'etcd', left: bi('etcd кластера front', 'the etcd of the front cluster'), right: bi('три пода `kubernetes-front-etcd` там же, в `tenant-academy`', 'three pods of `kubernetes-front-etcd` in the same place, `tenant-academy`') },
      { id: 'node', left: bi('рабочий узел кластера front', 'a worker node of the front cluster'), right: bi('виртуальная машина KubeVirt, которую Cluster API создал по группе узлов', 'a KubeVirt virtual machine Cluster API created from the node group') },
      { id: 'pod', left: bi('под Deployment `web`', 'a pod of Deployment `web`'), right: bi('рабочий узел внутри кластера front', 'a worker node inside the front cluster') },
    ],
    explain: bi('Всё, из чего сделан кластер front, работает в пространстве имён тенанта в кластере платформы, а внутри кластера front работают только поды самой команды.', 'Everything the front cluster is made of runs in the tenant’s namespace in the platform cluster, and inside the front cluster only the team’s own pods run.'),
    concepts: ['cozy.kamaji', 'cozy.cluster-api', 'cozy.tenant-kubernetes'],
  } as QuizItem,
  mcq(
    'cozy.q.c1-m9-cp-down',
    bi('У кластера front два экземпляра control plane, как по умолчанию, и две машины в группе `front-workers`. Узел платформы, на котором работал один экземпляр control plane, выключился. Что заметит команда в первые минуты?', 'The front cluster has two control plane instances, the default, and two machines in the `front-workers` group. The platform node that ran one control plane instance went down. What does the team notice in the first minutes?'),
    options(
      [bi('Ничего не изменится, потому что на kubectl отвечает второй экземпляр', 'Nothing changes, because the second instance responds to kubectl'), bi('Для этого платформа и запускает два экземпляра: API-сервер кластера front отвечает, пока работает хотя бы один.', 'That is why the platform keeps two instances: the API server of the front cluster responds while at least one of them works.')],
      [bi('kubectl не получает ответа, пока выключенный экземпляр не вернётся', 'kubectl gets no response until the stopped instance is back'), bi('Так было бы с одним экземпляром. Со вторым экземпляром API-сервер продолжает отвечать.', 'That would happen with one instance. With the second instance the API server keeps responding.')],
      [bi('Поды `web` перестают отвечать вместе с control plane', 'The pods of `web` stop responding together with the control plane'), bi('Поды работают на рабочих узлах и для ответа на запросы к control plane не обращаются.', 'The pods run on the worker nodes and do not need the control plane to serve requests.')],
    ),
    ['cozy.kamaji', 'cozy.workload-monitor'],
  ),
  mcq(
    'cozy.q.c1-m9-group-one',
    bi('У группы `front-workers` стоят `minReplicas: 1` и `maxReplicas: 1`, и процесс её единственной виртуальной машины завершился аварийно. Что вернёт кластеру рабочий узел?', 'The `front-workers` group has `minReplicas: 1` and `maxReplicas: 1`, and the process of its only virtual machine crashed. What gives the cluster a worker node back?'),
    options(
      [bi('KubeVirt запустит ту же машину снова, потому что у неё `runStrategy: Always`', 'KubeVirt starts the same machine again, because it has `runStrategy: Always`'), bi('MachineHealthCheck в группе из одной машины ничего не заменяет: порог `maxUnhealthy` в 50% от одной машины округляется до нуля. Пока машина загружается, поды команды ждут в Pending.', 'The MachineHealthCheck replaces nothing in a group of one machine: the `maxUnhealthy` threshold of 50% of one machine rounds down to zero. While the machine boots, the team’s pods wait in Pending.')],
      [bi('MachineHealthCheck через пять минут удалит машину, и Cluster API создаст новую', 'After five minutes the MachineHealthCheck deletes the machine, and Cluster API creates a new one'), bi('Так было бы в группе из двух машин и больше. В группе из одной машины порог равен нулю, и замена не запускается.', 'That would happen in a group of two machines or more. In a group of one machine the threshold is zero, and no replacement starts.')],
      [bi('Узел не понадобится, потому что поды `web` переедут на узлы кластера платформы', 'No node is needed: the pods of `web` move to the nodes of the platform cluster'), bi('Поды кластера front ставит только его собственный скедулер и только на его собственные узлы, поэтому без рабочего узла они ждут в Pending.', 'The pods of the front cluster are placed only by that cluster’s own scheduler and only on its own nodes, so without a worker node they wait in Pending.')],
    ),
    ['cozy.machine-health-check', 'cozy.kubernetes-nodes'],
  ),
];

const MANIFEST = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: tenant-academy
spec:
  version: v1.35
  controlPlane:
    replicas: 2            # экземпляры control plane, по умолчанию 2
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers      # <кластер>-<группа>
  namespace: tenant-academy
spec:
  cluster: front
  minReplicas: 2
  maxReplicas: 3
  instanceType: u1.medium`;

const MANIFEST_EN = MANIFEST.replace('# экземпляры control plane, по умолчанию 2', '# control plane instances, 2 by default').replace('# <кластер>-<группа>', '# <cluster>-<group>');

export const ownCluster = lesson({
  slug: 'own-cluster',
  title: bi('Когда команде нужен свой кластер', 'When a team needs a cluster of its own'),
  summary: bi(
    'Свой кластер Kubernetes даёт команде то, чего нет в тенанте: права администратора, свои операторы, журналы подов и exec. Урок показывает, из чего сделан такой кластер: control plane работает подами Kamaji в пространстве имён тенанта, состояние хранит отдельный etcd, а рабочие узлы — виртуальные машины, которые Cluster API создаёт по группе узлов KubernetesNodes.',
    'A Kubernetes cluster of its own gives a team what a tenant lacks: administrator permissions, its own operators, pod logs and exec. The lesson shows what such a cluster is made of: the control plane runs as Kamaji pods in the tenant’s namespace, a separate etcd keeps its state, and the worker nodes are virtual machines that Cluster API creates from a KubernetesNodes node group.',
  ),
  introduces: ['cozy.kubernetes-nodes', 'cozy.cluster-kubeconfig', 'cozy.machine-health-check'],
  uses: ['cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api', 'cozy.kubevirt', 'cozy.tenant-namespace', 'cozy.tenant-quota', 'cozy.workload-monitor', 'cozy.tenantsecrets', 'cozy.application', 'k8s.node', 'k8s.pod', 'k8s.deployment', 'k8s.service', 'k8s.kubeconfig'],
  minutes: 20,
  sources: src([S.kubernetesApp, S.kubernetesReadme, S.kubernetesValues, S.kubernetesCluster, S.nodesReadme, S.nodesValues, S.kamaji, S.capiMhc]),
  sections: [
    text(
      'hook',
      'Фронтенд сервиса заказов разработчики хотят запускать так, как привыкли: своими Deployment и Service, с оператором, который ставит в кластер свои ресурсы, и с журналами подов в терминале. В тенанте academy так не выйдет. В модуле 1 вы видели, что даже администратор тенанта не читает журналы подов через API, не выполняет в подах команды, не видит обычных секретов и не может создать HelmRelease, чтобы поставить свой чарт. Для такой работы платформа даёт команде собственный кластер Kubernetes, в котором команда — администратор. Урок объясняет, из чего этот кластер сделан, где работает каждая его часть и кто за неё отвечает, а в следующем уроке вы закажете кластер `front` для фронтенда.',
      'The developers want to run the frontend of the order service the way they are used to: with their own Deployments and Services, with an operator that installs its own resources into the cluster, and with pod logs in the terminal. The academy tenant does not allow that. In module 1 you saw that even a tenant administrator cannot read pod logs through the API, run commands in pods, see ordinary secrets or create a HelmRelease to install a chart of their own. For this kind of work the platform gives the team a Kubernetes cluster of its own, where the team is an administrator. The lesson explains what this cluster is made of, where each of its parts runs and who is responsible for it, and in the next lesson you will order the `front` cluster for the frontend.',
      'hook',
    ),
    text(
      'remind',
      'С [[cozy.tenant-kubernetes|кластером тенанта]] вы познакомились в [уроке о Kubernetes курса «Основы Cozystack»](#/lesson/cozystack-fundamentals.tenant-kubernetes). Его заказывают в каталоге приложением `kubernetes`, [[cozy.kamaji|Kamaji]] запускает его control plane подами в кластере платформы, а рабочие узлы создаёт [[cozy.cluster-api|Cluster API]] виртуальными машинами. Здесь вы посмотрите на этот кластер глазами команды, которая будет в нём работать: что ей принадлежит, что принадлежит платформе и сколько квоты тенанта занимает каждая часть кластера.',
      'You met the [[cozy.tenant-kubernetes|tenant cluster]] in [the Kubernetes lesson in Cozystack Fundamentals](#/lesson/cozystack-fundamentals.tenant-kubernetes). It is ordered from the catalog as the `kubernetes` application, [[cozy.kamaji|Kamaji]] runs its control plane as pods in the platform cluster, and [[cozy.cluster-api|Cluster API]] creates its worker nodes as virtual machines. Here you look at this cluster through the eyes of the team that will work in it: what belongs to the team, what belongs to the platform, and how much of the tenant’s quota each part of the cluster takes.',
    ),
    text(
      'when',
      'Свой кластер нужен не каждой команде. Базы данных, кэш, очереди, бакеты и виртуальные машины команда заказывает в каталоге, и платформа сама обновляет их, делает резервные копии и следит за их состоянием. Кластер нужен, когда сервис команды — это её собственные контейнеры и ей нужна свобода Kubernetes: свои пространства имён и роли, свои CRD и операторы, Helm-чарты, журналы подов и `kubectl exec` для отладки. За эту свободу команда платит ответственностью: всё, что она поставила внутрь кластера, она обновляет и чинит сама.',
      'Not every team needs a cluster of its own. A team orders databases, a cache, queues, buckets and virtual machines from the catalog, and the platform upgrades them, backs them up and watches their state itself. A cluster is needed when the team’s service is its own containers and the team needs the freedom of Kubernetes: its own namespaces and roles, its own CRDs and operators, Helm charts, pod logs and `kubectl exec` for debugging. The team pays for this freedom with responsibility: whatever it puts inside the cluster, it upgrades and fixes itself.',
    ),
    quiz('check-when', 'cozy.q.c1-m9-when'),
    text(
      'parts',
      'Кластер команды собирается из двух приложений каталога. Первое, `kubernetes`, даёт кластеру control plane: Kamaji запускает в пространстве имён тенанта `tenant-academy` поды, в каждом из которых работают kube-apiserver, controller-manager и скедулер кластера. Поле `controlPlane.replicas` задаёт число таких подов, по умолчанию два. Состояние кластера хранит его собственный etcd `kubernetes-front-etcd` из трёх участников, он тоже работает подами в пространстве имён тенанта. Там же приложение запускает три служебных Deployment: контроллер драйвера CSI `kubernetes-front-kcsi-controller`, который создаёт тома для PVC кластера, cloud-controller-manager `kubernetes-front-kccm`, который создаёт Service для балансировщиков кластера, и cluster-autoscaler, который выбирает число машин. Узлов это приложение не создаёт: рабочие узлы даёт второе приложение, [[cozy.kubernetes-nodes|группа узлов KubernetesNodes]]: поле `cluster` называет кластер, а имя группы строится как `<кластер>-<группа>`, например `front-workers`. По группе Cluster API создаёт виртуальные машины KubeVirt с Talos Linux, и каждая машина регистрируется в кластере front как узел.',
      'A tenant cluster is put together from two catalog applications. The first, `kubernetes`, gives the cluster its control plane: Kamaji runs pods in the tenant’s `tenant-academy` namespace, and each of them holds the cluster’s kube-apiserver, controller manager and scheduler. The `controlPlane.replicas` field sets the number of these pods, two by default. The cluster’s state is kept by its own etcd, `kubernetes-front-etcd`, with three members, which also run as pods in the tenant’s namespace. In the same place the application runs three supporting Deployments: the CSI driver controller `kubernetes-front-kcsi-controller`, which creates volumes for the cluster’s PVCs, the cloud-controller-manager `kubernetes-front-kccm`, which creates Services for the cluster’s load balancers, and the cluster autoscaler, which picks the number of machines. This application creates no nodes; the worker nodes come from the second application, a [[cozy.kubernetes-nodes|KubernetesNodes node group]]: the `cluster` field names the cluster, and the group’s name is built as `<cluster>-<group>`, such as `front-workers`. From the group Cluster API creates KubeVirt virtual machines with Talos Linux, and each machine registers in the front cluster as a node.',
    ),
    figure('manifest', MANIFEST, MANIFEST_EN),
    text(
      'access',
      'Когда control plane готов, платформа кладёт файл доступа к кластеру в секрет `kubernetes-front-admin-kubeconfig` в пространстве имён тенанта. Обычные секреты тенанта команде не видны, поэтому [[cozy.cluster-kubeconfig|kubeconfig кластера]] она читает через `tenantsecrets`, как пароли приложений в прошлых модулях. С этим файлом kubectl отправляет запросы уже не в кластер платформы, а на API-сервер кластера front, и там у команды права администратора.',
      'Once the control plane is ready, the platform puts the cluster’s access file into the `kubernetes-front-admin-kubeconfig` secret in the tenant’s namespace. The team cannot see the tenant’s ordinary secrets, so it reads the [[cozy.cluster-kubeconfig|cluster kubeconfig]] through `tenantsecrets`, like the application passwords in earlier modules. With this file kubectl sends its requests to the API server of the front cluster instead of the platform cluster, and there the team has administrator permissions.',
    ),
    quiz('check-where', 'cozy.q.c1-m9-where'),
    ...look(
      'two-model',
      'cozy.x.two-clusters',
      bi(
        'Схема ниже показывает, что происходит, когда команда заказывает кластер, и что перестаёт работать, когда в кластере платформы что-то ломается. В кластере платформы в пространстве имён `tenant-academy` появляются поды control plane, etcd, Cluster API с группой узлов и её машины и секрет с kubeconfig, а под ними три узла платформы, на которых всё это работает. Кластер front показан таким, каким его видит команда: API-сервер, узлы и поды `web`. Пунктир связывает под control plane с API-сервером, а машину с узлом кластера front, потому что это одно и то же, увиденное с двух сторон. Под схемой напечатано, что в этот момент показал бы kubectl у разработчиков команды.',
        'The diagram below shows what happens when the team orders a cluster, and what stops working when something breaks in the platform cluster. In the platform cluster, control plane pods, etcd, Cluster API with the node group and its machines and the secret holding the kubeconfig appear in the `tenant-academy` namespace, with the three platform nodes they all run on below them. The front cluster is shown as the team sees it: the API server, the nodes and the pods of `web`. Dashed lines link a control plane pod with the API server and a machine with a node of the front cluster, because each pair is one thing seen from two sides. Under the diagram you see what the team’s kubectl would print at that moment.',
      ),
      bi(
        'Нажмите «Проиграть» или листайте кнопкой «Шаг вперёд»: схема соберёт кластер от заказа до подов `web`. Щёлкните по любому блоку, чтобы открыть карточку: в ней сказано, что это, кто за это отвечает и какой командой это увидеть. Затем в группах «Кластер платформы» и «Кластер front» поменяйте число экземпляров control plane, число машин в группе и число подов. В разделе «Сломать» выключите узел платформы с экземпляром control plane, а потом узел платформы с машиной рабочего узла; перед каждой поломкой схема спросит, что увидит команда.',
        'Press “Play” or step with “Step forward”: the diagram builds the cluster from the order to the pods of `web`. Click any block to open its card, which says what it is, who is responsible for it and which command shows it. Then change the number of control plane instances, machines in the group and pods under “Platform cluster” and “The front cluster”. Under “Break it”, take down a platform node with a control plane instance, and then the platform node with a worker machine; before each failure the diagram asks what the team will see.',
      ),
      bi('Две поломки показали два независимых механизма восстановления: control plane возвращает Kamaji в кластере платформы, а машины заменяет Cluster API. В лабораторной вы увидите те же объекты командой kubectl в пространстве имён тенанта.', 'The two failures showed two independent recovery mechanisms: Kamaji brings the control plane back in the platform cluster, and Cluster API replaces the machines. In the lab you will see the same objects with kubectl in the tenant’s namespace.'),
    ),
    quiz('check-cp', 'cozy.q.c1-m9-cp-down'),
    text(
      'who',
      'Из схемы видна граница ответственности. Платформа отвечает за то, на чём кластер работает: поды control plane, etcd, виртуальные машины и их замену. Когда машина перестаёт отвечать, кластер front сначала переводит её узел в состояние `Ready=Unknown`, а через пять минут в этом состоянии [[cozy.machine-health-check|MachineHealthCheck]] группы удаляет машину, и Cluster API создаёт новую. Примерно тогда же, через пять минут, Kubernetes выселяет поды с недоступного узла, и их Deployment создаёт замену на других узлах. Команда отвечает за всё внутри кластера: за свои пространства имён, Deployment, операторы и за то, чтобы её сервис продолжал работать при потере узла, то есть работал хотя бы двумя подами на двух узлах. Платформа следит за кластером через [[cozy.workload-monitor|WorkloadMonitor]] приложения `front`: пока работает хотя бы один экземпляр control plane из двух, условие WorkloadsReady остаётся в состоянии True.',
      'The diagram shows where responsibility splits. The platform is responsible for what the cluster runs on: the control plane pods, etcd, the virtual machines and their replacement. When a machine stops responding, the front cluster first turns its `Ready=Unknown` node, and after five minutes in that state the group’s [[cozy.machine-health-check|MachineHealthCheck]] deletes the machine, and Cluster API creates a new one. At about the same time, after five minutes, Kubernetes evicts the pods from the unreachable node, and their Deployment creates replacements on other nodes. The team is responsible for everything inside the cluster: its namespaces, Deployments and operators, and for making its service survive the loss of a node, that is, run at least two pods on two nodes. The platform watches the cluster through the [[cozy.workload-monitor|WorkloadMonitor]] of application `front`: while at least one control plane instance of two runs, the WorkloadsReady condition stays True.',
    ),
    text(
        'small-group',
        'В группе из одной машины MachineHealthCheck не срабатывает. Порог `maxUnhealthy`, по умолчанию 50%, считается от числа машин группы и округляется вниз, так что для одной машины он равен нулю, и проверка ничего не заменяет. Если процесс машины завершился, её снова запускает KubeVirt, потому что у неё стоит `runStrategy: Always`, но пока она загружается, поды команды ждут в Pending. Если же процесс работает, а гостевая система зависла, KubeVirt машину не перезапустит, и узел останется NotReady, пока его не перезапустит человек. Это ещё один довод оставлять в группе хотя бы две машины.',
        'In a group of one machine the MachineHealthCheck does not act. The `maxUnhealthy` threshold, 50% by default, is counted from the number of machines in the group and rounded down, so for one machine it is zero, and the check replaces nothing. If the machine’s process ended, KubeVirt starts it again, because it has `runStrategy: Always`, but while it boots, the team’s pods wait in Pending. If the process keeps running while the guest has hung, KubeVirt does not restart the machine, and the node stays NotReady until a person restarts it. This is one more reason to keep at least two machines in a group.',
    ),
    quiz('check-small-group', 'cozy.q.c1-m9-group-one'),
    summary(
      'Свой кластер нужен команде, когда ей нужны права администратора Kubernetes: свои операторы, CRD, журналы подов и exec. Кластер собирается из двух приложений каталога: `kubernetes` даёт control plane подами Kamaji и отдельный etcd в пространстве имён тенанта, а KubernetesNodes с именем `<кластер>-<группа>` даёт рабочие узлы виртуальными машинами Cluster API. Платформа отвечает за то, на чём кластер работает, а команда — за всё внутри него; kubeconfig лежит в секрете `kubernetes-<кластер>-admin-kubeconfig` и читается через `tenantsecrets`.',
      'A team needs its own cluster when it needs Kubernetes administrator permissions: its own operators, CRDs, pod logs and exec. The cluster is put together from two catalog applications: `kubernetes` gives the control plane as Kamaji pods and a separate etcd in the tenant’s namespace, and KubernetesNodes named `<cluster>-<group>` gives the worker nodes as Cluster API virtual machines. The platform is responsible for what the cluster runs on, the team for everything inside it; the kubeconfig is in the `kubernetes-<cluster>-admin-kubeconfig` secret and is read through `tenantsecrets`.',
    ),
  ],
});
