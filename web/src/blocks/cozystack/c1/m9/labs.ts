// Module 9, the lab lessons: «Заказать кластер» (lab c1.order-cluster: the
// application Kubernetes `front` and the node group `front-workers` with two
// u1.medium machines in the quota, the control plane and the nodes ready, the
// kubeconfig read through tenantsecrets and the cluster's nodes listed) and
// «Фронтенд в своём кластере» (lab c1.front-cluster: Deployment `web` with
// two pods and Service `web` in cluster front, a scale to three pods, the
// tenant quota unchanged by it, `kubectl logs` of a pod in the team's
// cluster against the refusal in the platform cluster, and back to two
// pods). The labs themselves are in ../labs/order-cluster.ts
// and ../labs/front-cluster.ts. The quota numbers (32 CPUs raised by
// the platform team, about 17 taken by cluster front, five groups of pods in
// the tenant's namespace) are counted in l5-node-groups.ts.

import { bi } from '../../../../core/i18n';
import { S, after, lab, lesson, src, text } from './shared';

const NB = ' ';

export const labOrderCluster = lesson({
  slug: 'lab-order-cluster',
  title: bi('Лабораторная работа «Заказать кластер»', 'Lab: order a cluster'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете кластер Kubernetes `front`, от имени суперадминистратора тенанта — группу узлов `front-workers` из двух машин, следите, как в пространстве имён тенанта появляются поды control plane, etcd и виртуальные машины, а затем читаете kubeconfig кластера через `tenantsecrets` и выводите узлы своего кластера.',
    'As the administrator of the academy tenant you order the Kubernetes cluster `front`, and as the tenant’s super-admin the node group `front-workers` with two machines, watch the control plane pods, etcd and the virtual machines appear in the tenant’s namespace, and then read the cluster’s kubeconfig through `tenantsecrets` and list the nodes of your own cluster.',
  ),
  introduces: [],
  uses: ['cozy.tenant-kubernetes', 'cozy.kubernetes-nodes', 'cozy.cluster-kubeconfig', 'cozy.kamaji', 'cozy.cluster-api', 'cozy.tenant-quota', 'cozy.tenantsecrets', 'cozy.application', 'k8s.node', 'k8s.kubeconfig'],
  minutes: 35,
  sources: src([S.kubernetesApp, S.kubernetesReadme, S.kubernetesValues, S.nodesReadme, S.nodesValues]),
  sections: [
    text(
      'why',
      'Фронтенду команды «Заказы» нужен свой кластер, и заказывает его сама команда, а не платформенная команда: кластер — администратор тенанта, а группу узлов — суперадминистратор. В этой лабораторной вы проделаете весь путь от манифеста до первой команды kubectl в новом кластере и увидите своими глазами то, что на схеме «Два кластера» было только квадратиками: поды control plane, участников etcd и виртуальные машины узлов в пространстве имён тенанта.',
      'The Orders team’s frontend needs a cluster of its own, and the team orders it itself, not the platform team: the tenant administrator orders the cluster, and the super-admin orders the node group. In this lab you go the whole way from a manifest to the first kubectl command in the new cluster, and see with your own eyes what were only boxes in the “Two clusters” diagram: the control plane pods, the etcd members and the node machines in the tenant’s namespace.',
      'hook',
    ),
    text(
      'what',
      `Перед модулем 9 команда «Заказы» удалила приложения, которые испытывала в модулях 4–6: MariaDB \`billing\`, ClickHouse \`analytics\`, RabbitMQ \`jobs\`, а платформенная команда выключила собственный SeaweedFS тенанта и удалила оставшиеся от него тома. Если вы проходили курс по порядку, в тенанте остались база \`orders\`, кэш \`cache\` и машина \`billing\`; если лабораторная открыта на чистой платформе, тенант пуст, и квота покажет только то, что займёт кластер. В этой лабораторной вы работаете как администратор тенанта academy. Кластер обходится тенанту недёшево, поэтому платформенная команда «Веллума» заранее увеличила квоту academy до 48${NB}процессоров, 96${NB}ГиБ памяти и 200${NB}ГиБ хранилища; сколько из неё возьмёт кластер, разберёт урок о группах узлов. Сначала вы выведете квоту тенанта и запомните, сколько в ней свободно. Затем допишете заготовку \`~/front.yaml\` с приложением Kubernetes \`front\` версии v1.35 и двумя экземплярами control plane, а заготовку \`~/front-workers.yaml\` с группой узлов \`front-workers\` от двух до трёх машин \`u1.medium\` отправите от имени суперадминистратора тенанта: администратору тенанта заказывать группы узлов не разрешено. Пока кластер собирается, вы будете смотреть на поды тенанта и найдёте среди них control plane, etcd, служебные поды кластера и машины узлов. Цель засчитывается, когда приложение \`front\` станет Ready, а оба узла кластера — Ready. В конце вы без подсказки прочитаете kubeconfig кластера и выведете его узлы. Команды и цели ждут вас в панели лабораторной слева.`,
      `Before module 9 the Orders team deleted the applications it tried out in modules 4 to 6: MariaDB \`billing\`, the \`analytics\` ClickHouse and RabbitMQ \`jobs\`, and the platform team turned off the tenant’s own SeaweedFS and deleted the volumes it left. If you have taken the course in order, the tenant keeps the \`orders\` database, the cache \`cache\` and the \`billing\` machine; if the lab runs on a clean platform, the tenant is empty, and the quota shows only what the cluster takes. In this lab you work as the administrator of the academy tenant. A cluster costs the tenant a fair amount, so Vellum’s platform team raised the quota of academy to 48 CPUs, 96 GiB of memory and 200 GiB of storage in advance; the lesson on node groups works out how much of it the cluster takes. First you will list the tenant’s quota and note how much of it is free. Then you will fill in the draft \`~/front.yaml\` with the Kubernetes application \`front\`, version v1.35, with two control plane instances, and send the draft \`~/front-workers.yaml\` with the node group \`front-workers\` of two to three \`u1.medium\` machines as the tenant’s super-admin: a tenant administrator may not order node groups. While the cluster is being built, you will watch the tenant’s pods and find the control plane, etcd, the cluster’s service pods and the node machines among them. The goal counts when the \`front\` application is Ready and both of the cluster’s nodes are Ready. At the end you will read the cluster’s kubeconfig and list its nodes on your own. The commands and the goals wait for you in the lab panel on the left.`,
    ),
    lab('c1.order-cluster'),
    ...after(
      text(
        'saw',
        'Два манифеста дали в пространстве имён тенанта много объектов, и каждый из них вы видели на схеме. Поды `kubernetes-front-…` с пятью контейнерами, от kube-apiserver до talos-csr-signer, — это control plane, который запустил Kamaji, поды `kubernetes-front-etcd-…` — участники etcd, а поды virt-launcher с именами `kubernetes-front-workers-…` — машины группы. Ещё три группы подов — служебные: `kubernetes-front-kcsi-controller-…` создаёт тома для PVC кластера, `kubernetes-front-kccm-…` создаёт Service для его балансировщиков, а `kubernetes-front-cluster-autoscaler-…` выбирает число машин. После того как поды появились, свободная квота тенанта уменьшилась примерно на 17 процессоров, хотя внутри кластера пока не работает ни одного пода команды.',
        'Two manifests gave the tenant’s namespace many objects, and you saw each of them in the diagram. The pods `kubernetes-front-…` with five containers, from the kube-apiserver to talos-csr-signer, are the control plane Kamaji started, the pods `kubernetes-front-etcd-…` are the etcd members, and the virt-launcher pods named `kubernetes-front-workers-…` are the group’s machines. Three more groups of pods are service ones: `kubernetes-front-kcsi-controller-…` creates volumes for the cluster’s PVCs, `kubernetes-front-kccm-…` creates Services for its load balancers, and `kubernetes-front-cluster-autoscaler-…` picks the number of machines. Once the pods appeared, the tenant’s free quota shrank by about 17 CPUs, although no pod of the team runs inside the cluster yet.',
        'review',
      ),
      text(
        'saw-access',
        'kubeconfig вы получили тем же путём, что пароли приложений: через `tenantsecrets`, потому что обычный `kubectl get secret` администратору тенанта запрещён. С файлом `front.kubeconfig` команда `kubectl get nodes` ушла уже не в кластер платформы, а в кластер front, и показала два узла, по одному на каждую машину группы. В следующем уроке вы разберётесь, что ещё можно в своём кластере, а потом запустите в нём фронтенд.',
        'You got the kubeconfig the same way as the application passwords: through `tenantsecrets`, because a plain `kubectl get secret` is forbidden to a tenant administrator. With the `front.kubeconfig` file, `kubectl get nodes` went not to the platform cluster but to the front cluster and showed two nodes, one for each machine of the group. In the next lesson you will see what else you may do in your own cluster, and then you will run the frontend in it.',
        'review',
      ),
    ),
  ],
});

export const labFrontCluster = lesson({
  slug: 'lab-front-cluster',
  title: bi('Лабораторная работа «Фронтенд в своём кластере»', 'Lab: the frontend in your own cluster'),
  summary: bi(
    'В кластере `front` вы запускаете Deployment `web` с двумя подами и Service `web`, увеличиваете Deployment до трёх подов и проверяете, что квота тенанта при этом не изменилась, читаете журнал пода командой `kubectl logs`, которая в кластере платформы получает отказ, и возвращаете два пода.',
    'In the `front` cluster you run the `web` Deployment with two pods and the `web` Service, scale the Deployment to three pods and check that the tenant quota did not change, read a pod’s log with `kubectl logs`, which is rejected in the platform cluster, and bring back two pods.',
  ),
  introduces: [],
  uses: ['cozy.cluster-kubeconfig', 'cozy.tenant-kubernetes', 'cozy.kubernetes-nodes', 'cozy.tenant-quota', 'k8s.deployment', 'k8s.service', 'k8s.pod', 'k8s.node', 'k8s.kubeconfig'],
  minutes: 35,
  sources: src([S.kubernetesApp, S.kubeconfig, S.kubectlLogs, S.scale]),
  sections: [
    text(
      'why',
      'Кластер `front` заказан, и теперь в нём нужно запустить то, ради чего его заказывали: фронтенд сервиса заказов. Здесь команда работает так, как привыкла в любом кластере Kubernetes, а платформа обслуживает машины и control plane кластера и в работу команды не вмешивается. Лабораторная показывает, что из привычного теперь доступно и где по-прежнему проходит граница с кластером платформы.',
      'The `front` Cluster is ordered, and now it has to run what it was ordered for: the frontend of the order service. Here the team works the way it is used to in any Kubernetes cluster, while the platform holds the cluster up from below and stays out of the team’s work. The lab shows which of the familiar things are now open to you and where the boundary with the platform cluster still runs.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете как администратор тенанта academy, а файл `front.kubeconfig` из прошлой лабораторной уже лежит в домашнем каталоге; если вы её не проходили, лабораторная закажет кластер сама. Сначала вы допишете заготовку `~/web.yaml` с Deployment `web` из двух подов и Service `web` на порту 80 и примените её в кластере front. Затем выведете поды с узлами, на которых они работают, увеличите Deployment до трёх подов и сравните квоту тенанта до и после. В конце вы без подсказки прочитаете журнал одного из подов `web`, попробуете ту же команду в кластере платформы и вернёте Deployment к двум подам, с которыми работает следующий модуль. Команды и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as the administrator of the academy tenant, and the `front.kubeconfig` file from the previous lab is already in the home directory; if you did not do that lab, this one orders the cluster itself. First you will fill in the draft `~/web.yaml` with the `web` Deployment of two pods and the `web` Service on port 80 and apply it in the front cluster. Then you will list the pods with the nodes they run on, scale the Deployment to three pods and compare the tenant quota before and after. At the end you will read the log of one of the pods of `web` on your own, try the same command in the platform cluster, and bring the Deployment back to the two pods the next module works with. The commands and the goals wait for you in the lab panel on the left.',
    ),
    lab('c1.front-cluster'),
    ...after(
      text(
        'saw',
        'Поды `web` разложил по двум узлам скедулер кластера front, а скедулер платформы в этом не участвовал. Третий под тоже встал на один из этих узлов, и квота тенанта не изменилась ни на процессор: поды внутри кластера тратят ресурсы машин, за которые тенант уже заплатил. Квоту хранилища тенанта изменил бы только том, если бы поды `web` заказали PVC: такой том драйвер CSI создаёт в пространстве имён тенанта. Квоту изменило бы только появление новой машины, а её добавляет cluster-autoscaler, когда подам не хватает места.',
        'The pods of `web` were placed on the two nodes by the scheduler of the front cluster, and the platform’s scheduler took no part. The third pod also landed on one of those nodes, and the tenant quota did not change by a single CPU: pods inside the cluster spend the resources of machines the tenant has already paid for. Only a volume would change the tenant’s storage quota, if the pods of `web` ordered a PVC: the CSI driver creates such a volume in the tenant’s namespace. Only a new machine would change the quota, and the cluster autoscaler adds one when pods run out of room.',
        'review',
      ),
      text(
        'saw-logs',
        'Команда `kubectl logs` в кластере front вернула журнал пода, а та же команда для пода в пространстве имён `tenant-academy` кластера платформы получила отказ `Forbidden`, как в модуле 1. Это и есть граница, ради которой команда заказывала кластер: внутри своего кластера она администратор, а в кластере платформы остаётся администратором тенанта. В модуле 10 вы опубликуете этот фронтенд наружу по имени в домене тенанта.',
        'The `kubectl logs` command in the front cluster returned the pod’s log, while the same command for a pod in the `tenant-academy` namespace of the platform cluster was rejected with `Forbidden`, as in module 1. This is the boundary the team ordered the cluster for: inside its own cluster it is an administrator, and in the platform cluster it stays a tenant administrator. In module 10 you will publish this frontend under a name in the tenant domain.',
        'review',
      ),
    ),
  ],
});
