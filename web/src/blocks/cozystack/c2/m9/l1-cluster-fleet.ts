// Module 9, lesson 1 «Парк кластеров». What of a customer's cluster runs in
// the platform cluster and what is the customer's: the KamajiControlPlane
// `kubernetes-<name>` in the tenant namespace (templates/cluster.yaml:280,
// replicas 2 at values.yaml:340), the cluster's own etcd of three members
// (values.yaml:368), the workers as KubeVirt machines that Cluster API makes
// from the KubernetesNodes application (nodegroup.yaml:1062); the VERSION
// column of the applications shows the chart build, the Kubernetes version
// is on KamajiControlPlane and MachineDeployment (stand-c2-2026-12-24/04);
// the kubeconfig in the Secret kubernetes-<name>-admin-kubeconfig (04); the
// add-ons and their defaults: Cilium and CoreDNS always, the rest off
// (values.yaml:218–250), the VPA with monitoringAgents (values.yaml:210).
// On the reference platform c2rec was Vellum, and the cluster was ordered in
// its tenant kube.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const FLEET_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-fleet-where',
    bi('Nordline жалуется, что API-сервер его кластера `front` отвечает медленно. Где работает этот API-сервер?', 'Nordline complains that the API server of its cluster `front` answers slowly. Where does this API server run?'),
    options(
      [bi('Подами Kamaji в пространстве имён тенанта Nordline в кластере платформы', 'As Kamaji pods in Nordline’s tenant namespace in the platform cluster'), bi('Control plane кластера клиента описывает объект KamajiControlPlane `kubernetes-front`, и его поды работают на узлах платформы рядом с остальными приложениями тенанта. Поэтому эта жалоба касается платформенной команды.', 'The control plane of a customer’s cluster is described by the KamajiControlPlane object `kubernetes-front`, and its pods run on the platform’s nodes next to the tenant’s other applications. So this complaint is for the platform team.')],
      [bi('На рабочих узлах кластера `front`', 'On the worker nodes of the cluster `front`'), bi('Рабочие узлы — машины KubeVirt, на которых работают поды клиента, а control plane на них нет.', 'The worker nodes are KubeVirt machines that run the customer’s pods; the control plane is not on them.')],
      [bi('На отдельной виртуальной машине, которую Cluster API создаёт для control plane', 'On a separate virtual machine that Cluster API creates for the control plane'), bi('Cluster API создаёт машины только для рабочих узлов, а control plane запускает Kamaji подами.', 'Cluster API creates machines only for worker nodes, while Kamaji runs the control plane as pods.')],
    ),
    ['cozy.kamaji', 'cozy.cluster-fleet'],
  ),
  mcq(
    'cozy.q.c2-fleet-version',
    bi('В выводе `kubectl get kubernetes -A` у кластера `front` в столбце VERSION стоит `65807bd208bc`. Как узнать, на какой версии Kubernetes работает этот кластер?', 'In the output of `kubectl get kubernetes -A` the cluster `front` shows `65807bd208bc` in the VERSION column. How do you find out which Kubernetes version this cluster runs?'),
    options(
      [bi('Посмотреть столбец VERSION у KamajiControlPlane и у MachineDeployment его групп', 'Look at the VERSION column of the KamajiControlPlane and of its node groups’ MachineDeployments'), bi('Столбец VERSION приложения показывает сборку чарта. Версию control plane показывает KamajiControlPlane, а версию рабочих узлов — MachineDeployment каждой группы, и эти версии могут различаться.', 'The application’s VERSION column shows the chart build. The control plane version is shown by the KamajiControlPlane and the worker version by each node group’s MachineDeployment, and these versions can differ.')],
      [bi('Расшифровать `65807bd208bc`, это сокращённая версия Kubernetes', 'Decode `65807bd208bc`, it is a shortened Kubernetes version'), bi('Это хеш сборки чарта, и он не меняется при смене версии Kubernetes.', 'It is the hash of the chart build, and it does not change when the Kubernetes version changes.')],
      [bi('Никак, кроме как зайти в кластер клиента с его kubeconfig и выполнить `kubectl version`', 'Only by logging into the customer’s cluster with its kubeconfig and running `kubectl version`'), bi('Так тоже можно, но для этого нужен kubeconfig клиента, а версии видны в кластере платформы без входа в кластер клиента.', 'That works too, but it needs the customer’s kubeconfig, while the versions are visible in the platform cluster without entering the customer’s cluster.')],
    ),
    ['cozy.cluster-fleet', 'cozy.cluster-api'],
  ),
];

/** stand-c2-2026-12-24/04: a cluster and its pool seven minutes after the order; names replaced with the course's: tenant-c2rec-kube → tenant-vellum-nordline. */
const FLEET = `$ kubectl get kubernetes,kubernetesnodes -n tenant-vellum-nordline; kubectl get kamajicontrolplane,machinedeployment,machine -n tenant-vellum-nordline
NAME    READY   WORKLOADS   AGE     VERSION
front   True    True        7m13s   65807bd208bc

NAME            READY   WORKLOADS   AGE     VERSION
front-workers   True    True        7m13s   56441c085b4a
NAME                                                                VERSION   INITIALIZED   READY   AGE
kamajicontrolplane.controlplane.cluster.x-k8s.io/kubernetes-front   v1.34.9   true          true    7m11s

NAME                                                          CLUSTER            AVAILABLE   DESIRED   CURRENT   READY   AVAILABLE   UP-TO-DATE   PHASE     AGE     VERSION
machinedeployment.cluster.x-k8s.io/kubernetes-front-workers   kubernetes-front   True        1         1         1       1           1            Running   7m11s   v1.34.9

NAME                                                            CLUSTER            NODE NAME                              FAILURE DOMAIN   READY   AVAILABLE   UP-TO-DATE   PHASE     AGE     VERSION
machine.cluster.x-k8s.io/kubernetes-front-workers-x6br2-jrjbx   kubernetes-front   kubernetes-front-workers-x6br2-jrjbx                    True    True        True         Running   5m42s   v1.34.9`;

/** stand-c2-2026-12-24/04: the same cluster seen from inside. */
const INSIDE = `# inside the cluster (kubeconfig from Secret kubernetes-front-admin-kubeconfig, not printed):
$ kubectl --kubeconfig front.kubeconfig get nodes
NAME                                   STATUS   ROLES    AGE    VERSION
kubernetes-front-workers-x6br2-jrjbx   Ready    <none>   3m6s   v1.34.9`;

export const clusterFleet: Lesson = {
  id: `${BLOCK}.cluster-fleet`,
  block: BLOCK,
  title: bi('Парк кластеров клиентов, или какая часть кластера работает на платформе', 'The fleet of customers’ clusters, or which part of a cluster runs on the platform'),
  summary: bi(
    'Урок показывает кластер клиента глазами платформенной команды: control plane и etcd работают в кластере платформы, рабочие узлы — машины KubeVirt, а версии видны у KamajiControlPlane и MachineDeployment. Затем он перечисляет дополнения кластера и то, какие из них включены по умолчанию.',
    'The lesson shows a customer’s cluster through the platform team’s eyes: the control plane and etcd run in the platform cluster, the worker nodes are KubeVirt machines, and the versions show on the KamajiControlPlane and MachineDeployment. Then it lists the cluster add-ons and which of them are on by default.',
  ),
  introduces: ['cozy.cluster-fleet'],
  uses: ['cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api', 'cozy.kubernetes-nodes', 'cozy.cluster-addons', 'cozy.cluster-kubeconfig', 'cozy.kubevirt'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([OPS.k8sValues, OPS.k8sCluster, OPS.nodesGroup, OPS.k8sDocs]),
  sections: [
    text(
      'hook',
      'В курсе «Cozystack для команд приложений» вы заказывали свой кластер Kubernetes как клиент. Теперь таких кластеров у «Веллума» десятки, у каждого клиента свои, и обращения о них приходят платформенной команде: API-сервер отвечает медленно, узел не готов, клиент просит новую версию. Чтобы отвечать на такие обращения, нужно сразу понимать, какая часть кластера работает на платформе и потому за ней следит платформенная команда, а какая принадлежит клиенту. К концу модуля вы будете обновлять кластер Kubernetes клиента в правильном порядке, сначала control plane, а затем группы узлов, и проверять версии его частей; это проверят лабораторная и тест модуля.',
      'In the “Cozystack for Application Teams” course you ordered a Kubernetes cluster of your own as a customer. Now Vellum has dozens of such clusters, each customer its own, and the tickets about them come to the platform team: the API server answers slowly, a node is not ready, a customer asks for a new version. To answer such tickets you need to see at once which part of a cluster runs on the platform, so the platform team looks after it, and which part belongs to the customer. By the end of the module you will upgrade a customer’s Kubernetes cluster in the right order, the control plane first and the node groups after it, and check the versions of its parts; the lab and the module quiz check this.',
      'hook',
    ),
    text(
      'parts',
      `Напомним, из чего собран [[cozy.tenant-kubernetes|кластер тенанта]] ([урок «Когда команде нужен свой кластер»](${c1Link('own-cluster')})). Control plane кластера описывает объект KamajiControlPlane с именем \`kubernetes-<имя>\` в пространстве имён тенанта, и [[cozy.kamaji|Kamaji]] запускает API-сервер, controller-manager и скедулер подами в кластере платформы, по умолчанию в двух экземплярах. Состояние кластера хранит его собственный etcd из трёх участников, который тоже работает в кластере платформы. Рабочие узлы — виртуальные машины KubeVirt, которые [[cozy.cluster-api|Cluster API]] создаёт по объекту MachineDeployment \`kubernetes-<кластер>-<группа>\`, а этот объект создаёт чарт отдельного приложения [[cozy.kubernetes-nodes|KubernetesNodes]].`,
      `Recall what a [[cozy.tenant-kubernetes|tenant cluster]] is made of ([the lesson “When a team needs a cluster of its own”](${c1Link('own-cluster')})). The cluster’s control plane is described by a KamajiControlPlane object named \`kubernetes-<name>\` in the tenant namespace, and [[cozy.kamaji|Kamaji]] runs the API server, controller-manager and scheduler as pods in the platform cluster, two replicas by default. The cluster’s state is kept by its own etcd of three members, which also runs in the platform cluster. The worker nodes are KubeVirt virtual machines that [[cozy.cluster-api|Cluster API]] creates from a MachineDeployment object \`kubernetes-<cluster>-<group>\`, which the chart of the separate [[cozy.kubernetes-nodes|KubernetesNodes]] application renders.`,
    ),
    quiz('check-where', 'cozy.q.c2-fleet-where'),
    text(
      'fleet',
      'Все кластеры клиентов вместе называют [[cozy.cluster-fleet|парком кластеров]]. Платформенная команда видит парк одним списком приложений `Kubernetes` и `KubernetesNodes`, а за версиями смотрит в объекты Cluster API и Kamaji. Столбец VERSION у самих приложений показывает сборку чарта, а не Kubernetes. Версию control plane показывает KamajiControlPlane, а версию рабочих узлов — MachineDeployment каждой группы. Кластер `front` клиента Nordline заказан в пространстве имён `tenant-vellum-nordline`, и на платформе Cozystack 1.8.0 через семь минут после заказа он выглядел так:',
      'All the customers’ clusters together are called the [[cozy.cluster-fleet|cluster fleet]]. The platform team sees the fleet as one list of `Kubernetes` and `KubernetesNodes` applications, and looks at the Cluster API and Kamaji objects for the versions. The VERSION column of the applications themselves shows the chart build, not Kubernetes. The control plane version is shown by the KamajiControlPlane, and the worker version by each node group’s MachineDeployment. Nordline’s cluster `front` is ordered in the namespace `tenant-vellum-nordline`, and on Cozystack 1.8.0 it looked like this seven minutes after the order:',
    ),
    figure('fleet-out', FLEET),
    text(
      'fleet-read',
      'Здесь control plane `kubernetes-front` и MachineDeployment `kubernetes-front-workers` работают на `v1.34.9`, а единственная машина группы стала узлом и готова. Ключ `-A` вместо `-n` даёт тот же список по всем тенантам сразу, и по нему видно, какие кластеры парка отстали по версии и где control plane не готов.',
      'Here the control plane `kubernetes-front` and the MachineDeployment `kubernetes-front-workers` run `v1.34.9`, and the node group’s only machine has become a node and is ready. The `-A` flag instead of `-n` gives the same list across all tenants at once, and it shows which clusters of the fleet lag behind in version and where a control plane is not ready.',
    ),
    quiz('check-version', 'cozy.q.c2-fleet-version'),
    text(
      'customer',
      'Всё, что работает внутри кластера, принадлежит клиенту, в том числе его поды, его операторы и выданные им права. Платформенная команда в кластер клиента без нужды не заходит. Доступ к нему даёт [[cozy.cluster-kubeconfig|kubeconfig кластера]] из секрета `kubernetes-<имя>-admin-kubeconfig`, и тот же кластер изнутри показывает только рабочие узлы, потому что control plane в нём узлов не занимает:',
      'Inside the cluster everything belongs to the customer: its pods, its operators and the permissions it has granted. The platform team does not go into a customer’s cluster without need. Access to it is given by the [[cozy.cluster-kubeconfig|cluster kubeconfig]] from the Secret `kubernetes-<name>-admin-kubeconfig`, and the same cluster seen from inside shows only the worker nodes, because the control plane takes no nodes in it:',
    ),
    figure('inside-out', INSIDE),
    text(
      'addons',
      'Что ещё ставится в кластер клиента, решают [[cozy.cluster-addons|дополнения]] в поле `addons` приложения `Kubernetes`. В 1.8.0 Cilium и CoreDNS ставятся всегда, а раздел каждого из них в `addons` только меняет их настройки. Остальные дополнения выключены по умолчанию: cert-manager, ingress-nginx, Gateway API, оператор GPU и HAMi, агенты мониторинга (вместе с ними ставится Vertical Pod Autoscaler), Velero и ouroboros, который исправляет обращение подов к своему же ingress через внешний адрес. Поэтому клиент, который заказал кластер с настройками по умолчанию, получает кластер без ingress и без сбора метрик, и платформенной команде полезно сказать об этом в описании услуги.',
      'What else goes into a customer’s cluster is decided by the [[cozy.cluster-addons|add-ons]] in the `addons` field of the `Kubernetes` application. In 1.8.0 Cilium and CoreDNS are always installed, and their section only changes values. The other add-ons are off by default: cert-manager, ingress-nginx, Gateway API, the GPU operator and HAMi, the monitoring agents (the Vertical Pod Autoscaler comes with them), Velero and ouroboros, which fixes pods reaching their own ingress through the external address. So a customer who ordered a cluster with the default settings gets a cluster without an ingress and without metrics collection, and the platform team should say so in the service description.',
    ),
    summary(
      'Control plane кластера клиента работает подами Kamaji в пространстве имён его тенанта, etcd из трёх участников тоже работает в кластере платформы, а рабочие узлы — машины KubeVirt, которые Cluster API создаёт по MachineDeployment группы. Версию control plane показывает KamajiControlPlane, версию узлов — MachineDeployment каждой группы, а столбец VERSION приложения показывает сборку чарта. Из дополнений по умолчанию работают только Cilium и CoreDNS.',
      'A customer cluster’s control plane runs as Kamaji pods in its tenant’s namespace, an etcd of three members also runs in the platform cluster, and the worker nodes are KubeVirt machines that Cluster API creates from the node group’s MachineDeployment. The control plane version is shown by the KamajiControlPlane, the node version by each node group’s MachineDeployment, and the application’s VERSION column shows the chart build. Of the add-ons, only Cilium and CoreDNS run by default.',
    ),
  ],
};
