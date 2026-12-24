// Concepts of module 9 «Свой кластер Kubernetes»: the worker group
// KubernetesNodes, the kubeconfig of a tenant cluster, the MachineHealthCheck
// that replaces a lost worker, the cluster's addons and the cluster
// autoscaler of a group. Checked on Cozystack 1.8.0: packages/apps/kubernetes
// (README, values.yaml), packages/apps/kubernetes-nodes (values.yaml,
// templates/nodegroup.yaml), packages/system/kubernetes-rd and
// kubernetes-nodes-rd, kubernetes/templates/cluster-autoscaler/deployment.yaml
// (--scale-down-unneeded-time=30s; the 0.5 utilization threshold is the
// autoscaler's own default). The tenant cluster itself, Kamaji and Cluster API are
// C0 concepts (cozy.tenant-kubernetes, cozy.kamaji, cozy.cluster-api).

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-app-teams.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M9_CONCEPTS: Concept[] = [
  c('cozy.kubernetes-nodes', 'own-cluster', ['группа узлов KubernetesNodes', 'KubernetesNodes node group'], [
    'Группа узлов — отдельное приложение каталога `KubernetesNodes`, которое добавляет кластеру тенанта рабочие узлы одного размера. Поле `cluster` называет кластер, а само приложение должно называться `<кластер>-<группа>`, например `front-workers`. Группа задаёт тип экземпляра машин (по умолчанию `u1.medium`), системный диск и границы `minReplicas` и `maxReplicas`, а Cluster API создаёт по ней виртуальные машины в пространстве имён тенанта.',
    'A node group is a separate catalog application, `KubernetesNodes`, that gives a tenant cluster worker nodes of one size. The `cluster` field names the cluster, and the application itself must be named `<cluster>-<group>`, such as `front-workers`. The group sets the machines’ instance type (`u1.medium` by default), the system disk and the bounds `minReplicas` and `maxReplicas`, and Cluster API creates virtual machines from it in the tenant’s namespace.',
  ], { ru: ['группы узлов', 'группу узлов', 'группой узлов', 'группе узлов', 'группы узлов KubernetesNodes'], en: ['node group', 'node groups', 'KubernetesNodes'] }),
  c('cozy.cluster-kubeconfig', 'own-cluster', ['kubeconfig кластера тенанта', 'tenant cluster kubeconfig'], [
    'kubeconfig кластера тенанта — файл доступа к собственному кластеру команды. Платформа кладёт его в секрет `kubernetes-<кластер>-admin-kubeconfig` в пространстве имён тенанта, а команда читает его через `tenantsecrets` или в консоли, в разделе секретов приложения. В секрете четыре файла: `admin.conf` и `super-admin.conf` ведут к API-серверу по внешнему адресу, а `admin.svc` и `super-admin.svc` — по внутреннему адресу Service в кластере платформы, для программ, которые работают там же. Подсказка чарта называет `super-admin.conf` аварийным доступом: он один на всех и не отзывается у одного человека, поэтому людям для ежедневной работы выдают вход через OIDC.',
    'A tenant cluster kubeconfig is the access file to the team’s own cluster. The platform puts it into the `kubernetes-<cluster>-admin-kubeconfig` secret in the tenant’s namespace, and the team reads it through `tenantsecrets` or in the console, in the application’s secrets section. The secret holds four files: `admin.conf` and `super-admin.conf` point to the API server at its external address, while `admin.svc` and `super-admin.svc` use the internal address of a Service in the platform cluster, for programs that run there. The chart’s note calls `super-admin.conf` the break-glass access: there is one for everybody and it cannot be revoked from one person, so people get sign-in through OIDC for daily work.',
  ], { ru: ['kubeconfig кластера', 'kubeconfig своего кластера'], en: ['admin kubeconfig', 'admin.conf'] }),
  c('cozy.machine-health-check', 'own-cluster', ['MachineHealthCheck', 'MachineHealthCheck'], [
    'MachineHealthCheck — объект Cluster API, который следит за узлами группы и заменяет неисправные. Если узел пять минут в состоянии `Ready=Unknown` (машина не отвечает) или десять минут в `Ready=False`, Cluster API удаляет его виртуальную машину и создаёт новую. Состояние `Ready=Unknown` Kubernetes ставит не сразу, а после своего периода ожидания, поэтому от отказа машины до её замены проходит немного больше пяти минут. Чарт `kubernetes-nodes` создаёт такую проверку для каждой группы и приостанавливает замену, когда больных узлов в группе больше половины.',
    'A MachineHealthCheck is a Cluster API object that watches the nodes of a group and replaces unhealthy ones. If a node stays `Ready=Unknown` (the machine does not respond) for five minutes, or `Ready=False` for ten, Cluster API deletes its virtual machine and creates a new one. Kubernetes sets `Ready=Unknown` not at once but after a grace period of its own, so a little more than five minutes pass from a machine failure to its replacement. The `kubernetes-nodes` chart creates such a check for every group and pauses the replacement when more than half of the group’s nodes are unhealthy.',
  ], { en: ['MachineHealthChecks'] }),
  c('cozy.cluster-addons', 'inside-cluster', ['дополнения кластера', 'cluster addons'], [
    'Дополнения кластера — программы, которые платформа ставит внутрь кластера тенанта по полю `addons` приложения `kubernetes`: ingress-nginx, cert-manager, Gateway API, агенты мониторинга, Velero, GPU Operator и другие. Cilium и CoreDNS работают в каждом кластере всегда. Дополнение включают полем `enabled: true`, а обновляет его платформа вместе с кластером.',
    'Cluster addons are programs the platform installs inside a tenant cluster from the `addons` field of the `kubernetes` application: ingress-nginx, cert-manager, Gateway API, monitoring agents, Velero, the GPU Operator and others. Cilium and CoreDNS always run in every cluster. An addon is turned on with `enabled: true`, and the platform upgrades it together with the cluster.',
  ], { ru: ['дополнений кластера', 'дополнение кластера', 'дополнения'], en: ['addons', 'addon'] }),
  c('cozy.cluster-autoscaler', 'node-groups', ['автомасштабирование узлов', 'cluster autoscaler'], [
    'Автомасштабирование узлов — программа cluster-autoscaler, которую платформа запускает для каждого кластера тенанта. Число машин группы принадлежит ей: она не даёт ему опуститься ниже `minReplicas`, добавляет машину, когда поды не помещаются на узлы, но не выходит за `maxReplicas`. Машину она убирает, когда поды её узла помещаются на других узлах, а запросы его подов занимают меньше половины выделяемых ресурсов узла; в Cozystack 1.8 для этого хватает 30 секунд, но не раньше чем через 10 минут после того, как группа выросла. Поэтому размер группы задают границами, а не числом узлов.',
    'The cluster autoscaler is the cluster-autoscaler program the platform runs for every tenant cluster. It owns the number of machines in a group: it keeps it at no less than `minReplicas` and adds a machine when pods do not fit on the nodes, but never goes beyond `maxReplicas`. It removes a machine when the pods of its node fit on other nodes and the requests of its pods take less than half of the node’s allocatable resources; in Cozystack 1.8, 30 seconds of that are enough, but not earlier than 10 minutes after the group grew. So a group’s size is set with bounds rather than a node count.',
  ], { ru: ['автомасштабирования узлов', 'cluster-autoscaler'], en: ['cluster-autoscaler', 'autoscaler'] }),
];
