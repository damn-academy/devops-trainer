// Kubernetes Time Machine: verified stops of the ten tasks. A stop is a
// version where the way to solve the task changed: what changed, the exact
// object (kind and apiVersion) or command of that stop, the features of
// features.ts it relies on and the primary source. Facts only: the task
// scenarios, manifests and checks are written on top of these stops.
// Design: design/k8s-time-machine/DESIGN.ru.md, section «Задачи».

import { bi, type Bi } from '../../../core/i18n';

export const TASK_IDS = ['replicas', 'rollout', 'expose', 'config', 'stateful', 'jobs', 'access', 'extend', 'admission', 'scheduling'] as const;
export type TaskId = (typeof TASK_IDS)[number];

export interface TaskStop {
  /** Minor version id from versions.ts. */
  version: string;
  change: Bi;
  /** The object of this stop, as written in a manifest. */
  api?: { kind: string; apiVersion: string };
  /** The command of this stop, as typed in that version. */
  command?: string;
  /** Feature ids from features.ts this stop relies on. */
  features: string[];
  source: string;
}

export interface TaskFacts {
  id: TaskId;
  stops: TaskStop[];
}

const K = 'https://github.com/kubernetes/kubernetes';
const REL = (tag: string) => `${K}/releases/tag/${tag}`;
const CL = (minor: number) => `${K}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
const BLOB = (tag: string, path: string) => `${K}/blob/${tag}/${path}`;
const TREE = (tag: string, path: string) => `${K}/tree/${tag}/${path}`;
const DG = 'https://kubernetes.io/docs/reference/using-api/deprecation-guide/';

export const TASK_STOPS: TaskFacts[] = [
  {
    id: 'replicas',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Копии пода держит контроллер репликации: kubecfg создаёт объект replicationControllers в API v1beta1 или сразу запускает образ в нужном числе копий.',
          'A replication controller keeps the copies of a pod: kubecfg creates a replicationControllers object in the v1beta1 API or runs an image in the requested number of copies.',
        ),
        api: { kind: 'ReplicationController', apiVersion: 'v1beta1' },
        command: 'kubecfg run nginx 3 web',
        features: ['replication-controller', 'kubecfg', 'api-v1beta1'],
        source: BLOB('v0.4', 'cmd/kubecfg/kubecfg.go'),
      },
      {
        version: 'v0.5',
        change: bi(
          'Появилась утилита kubectl, и контроллер репликации создают из файла командой kubectl create -f.',
          'The kubectl tool appeared, and the replication controller is created from a file with kubectl create -f.',
        ),
        api: { kind: 'ReplicationController', apiVersion: 'v1beta1' },
        command: 'kubectl create -f rc.json',
        features: ['kubectl', 'replication-controller'],
        source: REL('v0.5'),
      },
      {
        version: 'v1.0',
        change: bi(
          'Контроллер репликации описывается в стабильном API v1, а команда kubectl run создаёт его одной строкой.',
          'The replication controller is described in the stable v1 API, and kubectl run creates it in one line.',
        ),
        api: { kind: 'ReplicationController', apiVersion: 'v1' },
        command: 'kubectl run web --image=nginx --replicas=3',
        features: ['api-v1', 'replication-controller', 'kubectl-run-generators'],
        source: REL('v1.0.0'),
      },
      {
        version: 'v1.2',
        change: bi(
          'Deployment в бета-версии управляет копиями через ReplicaSet, и kubectl run теперь создаёт Deployment.',
          'Deployment, in beta, manages copies through a ReplicaSet, and kubectl run now creates a Deployment.',
        ),
        api: { kind: 'Deployment', apiVersion: 'extensions/v1beta1' },
        command: 'kubectl run web --image=nginx --replicas=3',
        features: ['deployment', 'replicaset', 'kubectl-run-generators'],
        source: CL(2),
      },
      {
        version: 'v1.4',
        change: bi(
          'Появилась команда kubectl create deployment, которая создаёт Deployment без генераторов kubectl run.',
          'The kubectl create deployment command appeared, which creates a Deployment without the kubectl run generators.',
        ),
        api: { kind: 'Deployment', apiVersion: 'extensions/v1beta1' },
        command: 'kubectl create deployment web --image=nginx',
        features: ['deployment'],
        source: BLOB('v1.4.0', 'pkg/kubectl/cmd/create_deployment.go'),
      },
      {
        version: 'v1.9',
        change: bi(
          'Deployment и ReplicaSet стали стабильными в группе apps/v1, где поле selector обязательно.',
          'Deployment and ReplicaSet became stable in the apps/v1 group, where the selector field is required.',
        ),
        api: { kind: 'Deployment', apiVersion: 'apps/v1' },
        features: ['deployment', 'replicaset'],
        source: CL(9),
      },
      {
        version: 'v1.16',
        change: bi(
          'Deployment больше не обслуживается в extensions/v1beta1, apps/v1beta1 и apps/v1beta2: старые манифесты отклоняются, остаётся apps/v1.',
          'Deployment is no longer served from extensions/v1beta1, apps/v1beta1 and apps/v1beta2: old manifests are rejected, and apps/v1 remains.',
        ),
        api: { kind: 'Deployment', apiVersion: 'apps/v1' },
        features: ['deployment'],
        source: `${DG}#deployment-v116`,
      },
      {
        version: 'v1.18',
        change: bi(
          'Команда kubectl run создаёт только поды, поэтому Deployment создают командой kubectl create deployment.',
          'kubectl run creates only pods, so a Deployment is created with kubectl create deployment.',
        ),
        command: 'kubectl create deployment web --image=nginx',
        features: ['kubectl-run-generators', 'deployment'],
        source: CL(18),
      },
      {
        version: 'v1.19',
        change: bi(
          'Команда kubectl create deployment принимает флаг --replicas, и три копии создаются одной командой.',
          'kubectl create deployment accepts the --replicas flag, so three copies are created with one command.',
        ),
        api: { kind: 'Deployment', apiVersion: 'apps/v1' },
        command: 'kubectl create deployment web --image=nginx --replicas=3',
        features: ['deployment'],
        source: CL(19),
      },
    ],
  },
  {
    id: 'rollout',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Клиент kubecfg сам заменяет поды контроллера репликации по одному командой rollingupdate.',
          'The kubecfg client replaces the pods of a replication controller one by one with the rollingupdate command.',
        ),
        api: { kind: 'ReplicationController', apiVersion: 'v1beta1' },
        command: 'kubecfg -image nginx:1.9 rollingupdate web',
        features: ['kubecfg', 'replication-controller'],
        source: BLOB('v0.4', 'cmd/kubecfg/kubecfg.go'),
      },
      {
        version: 'v0.9',
        change: bi(
          'Обновление по одному поду переехало в kubectl: команда kubectl rollingupdate создаёт новый контроллер репликации и переносит на него копии.',
          'One-pod-at-a-time updates moved into kubectl: kubectl rollingupdate creates a new replication controller and moves the copies onto it.',
        ),
        command: 'kubectl rollingupdate web -f web-v2.json',
        features: ['kubectl-rolling-update'],
        source: BLOB('v0.9.0', 'pkg/kubectl/cmd/rollingupdate.go'),
      },
      {
        version: 'v0.17',
        change: bi(
          'Команда называется kubectl rolling-update (переименована в v0.15). Флаг --image, которым заменяют только образ, появился в v0.16, но выкатка с ним завершалась ошибкой конфликта; с v0.17 он работает, и добавлен флаг --rollback.',
          'The command is called kubectl rolling-update (renamed in v0.15). The --image flag, which replaces just the image, appeared in v0.16, but a rollout with it failed with a conflict error; from v0.17 it works, and the --rollback flag was added.',
        ),
        command: 'kubectl rolling-update web --image=nginx:1.9',
        features: ['kubectl-rolling-update'],
        source: BLOB('v0.17.0', 'pkg/kubectl/cmd/rollingupdate.go'),
      },
      {
        version: 'v1.2',
        change: bi(
          'Выкатку ведёт сервер: Deployment сам создаёт новый ReplicaSet и переносит копии, а неудачную версию откатывает команда kubectl rollout undo.',
          'The server drives the rollout: a Deployment creates a new ReplicaSet and moves the copies itself, and kubectl rollout undo rolls back a bad version.',
        ),
        api: { kind: 'Deployment', apiVersion: 'extensions/v1beta1' },
        command: 'kubectl rollout undo deployment/web',
        features: ['deployment', 'deployment-rollback'],
        source: CL(2),
      },
      {
        version: 'v1.3',
        change: bi(
          'Команда kubectl set image меняет образ без второго манифеста, а kubectl rollout status ждёт, пока выкатка закончится, и сообщает о её ходе.',
          'kubectl set image changes the image without a second manifest, and kubectl rollout status waits for a rollout to finish and reports its progress.',
        ),
        api: { kind: 'Deployment', apiVersion: 'extensions/v1beta1' },
        command: 'kubectl rollout status deployment/web',
        features: ['rollout-status'],
        source: CL(3),
      },
      {
        version: 'v1.9',
        change: bi(
          'В apps/v1 нет поля rollbackTo (оно объявлено устаревшим в v1.8), но kubectl v1.9–v1.12 откатывает Deployment через подресурс rollback группы extensions/v1beta1 на сервере; на стороне клиента откат выполняется с v1.13.',
          'apps/v1 has no rollbackTo field (it was deprecated in v1.8), but kubectl v1.9–v1.12 rolls a Deployment back through the rollback subresource of extensions/v1beta1 on the server; the rollback runs on the client side from v1.13.',
        ),
        api: { kind: 'Deployment', apiVersion: 'apps/v1' },
        command: 'kubectl rollout undo deployment/web',
        features: ['deployment-rollback'],
        source: CL(8),
      },
      {
        version: 'v1.11',
        change: bi(
          'Команда kubectl rolling-update объявлена устаревшей, вместо неё предлагают kubectl rollout.',
          'kubectl rolling-update is deprecated in favour of kubectl rollout.',
        ),
        features: ['kubectl-rolling-update'],
        source: CL(11),
      },
      {
        version: 'v1.18',
        change: bi(
          'Команда kubectl rolling-update удалена.',
          'kubectl rolling-update was removed.',
        ),
        features: ['kubectl-rolling-update'],
        source: CL(18),
      },
      {
        version: 'v1.22',
        change: bi(
          'Флаг --record объявлен устаревшим; kubectl сообщает API-серверу в заголовках запроса, какой командой сделано изменение, но в историю выкатки это не попадает.',
          'The --record flag is deprecated; kubectl tells the API server in request headers which command made a change, but that does not reach the rollout history.',
        ),
        command: 'kubectl set image deployment/web nginx=nginx:1.9',
        features: ['deployment'],
        source: CL(22),
      },
    ],
  },
  {
    id: 'expose',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Service в v1beta1 задаёт порт, порт контейнера containerPort и селектор; внешний балансировщик включается флагом createExternalLoadBalancer, а собственного IP-адреса у сервиса ещё нет.',
          'A v1beta1 Service sets a port, a containerPort and a selector; an external load balancer is turned on with the createExternalLoadBalancer flag, and the service has no IP address of its own yet.',
        ),
        api: { kind: 'Service', apiVersion: 'v1beta1' },
        features: ['service', 'service-external-lb-flag'],
        source: BLOB('v0.4', 'pkg/api/v1beta1/types.go'),
      },
      {
        version: 'v0.5',
        change: bi(
          'Сервис получает виртуальный IP-адрес (portalIP), по которому к нему обращаются поды.',
          'A service gets a virtual IP address (portalIP) that pods use to reach it.',
        ),
        api: { kind: 'Service', apiVersion: 'v1beta1' },
        features: ['service-cluster-ip'],
        source: REL('v0.5'),
      },
      {
        version: 'v0.18',
        change: bi(
          'В v1beta3 у сервиса появилось поле type со значениями ClusterIP, NodePort и LoadBalancer.',
          'In v1beta3 a service gained the type field with the values ClusterIP, NodePort and LoadBalancer.',
        ),
        api: { kind: 'Service', apiVersion: 'v1beta3' },
        features: ['service-types'],
        source: BLOB('v0.18.0', 'pkg/api/v1beta3/types.go'),
      },
      {
        version: 'v1.0',
        change: bi(
          'Типы сервиса ClusterIP, NodePort и LoadBalancer входят в стабильный API v1, а kubectl expose создаёт сервис для существующего объекта.',
          'The ClusterIP, NodePort and LoadBalancer service types are part of the stable v1 API, and kubectl expose creates a service for an existing object.',
        ),
        api: { kind: 'Service', apiVersion: 'v1' },
        command: 'kubectl expose rc web --port=80 --type=NodePort',
        features: ['service-types', 'api-v1'],
        source: REL('v1.0.0'),
      },
      {
        version: 'v1.1',
        change: bi(
          'Ingress в бета-версии описывает маршрутизацию HTTP по имени хоста и пути к нескольким сервисам.',
          'Ingress, in beta, describes HTTP routing by host name and path to several services.',
        ),
        api: { kind: 'Ingress', apiVersion: 'extensions/v1beta1' },
        features: ['ingress'],
        source: REL('v1.1.1'),
      },
      {
        version: 'v1.14',
        change: bi(
          'Ingress появился в группе networking.k8s.io/v1beta1.',
          'Ingress appeared in the networking.k8s.io/v1beta1 group.',
        ),
        api: { kind: 'Ingress', apiVersion: 'networking.k8s.io/v1beta1' },
        features: ['ingress'],
        source: TREE('v1.14.0', 'staging/src/k8s.io/api/networking/v1beta1'),
      },
      {
        version: 'v1.18',
        change: bi(
          'Объект IngressClass и поле ingressClassName заменили аннотацию kubernetes.io/ingress.class.',
          'The IngressClass object and the ingressClassName field replaced the kubernetes.io/ingress.class annotation.',
        ),
        api: { kind: 'IngressClass', apiVersion: 'networking.k8s.io/v1beta1' },
        features: ['ingress-class'],
        source: CL(18),
      },
      {
        version: 'v1.19',
        change: bi(
          'Ingress и IngressClass стали стабильными в networking.k8s.io/v1, где серверная часть маршрута задаётся полем backend.service.',
          'Ingress and IngressClass became stable in networking.k8s.io/v1, where a route backend is set with the backend.service field.',
        ),
        api: { kind: 'Ingress', apiVersion: 'networking.k8s.io/v1' },
        features: ['ingress', 'ingress-class'],
        source: `${DG}#ingress-v122`,
      },
      {
        version: 'v1.21',
        change: bi(
          'EndpointSlice стал стабильным в discovery.k8s.io/v1: адреса подов за сервисом хранятся частями, а не одним объектом Endpoints.',
          'EndpointSlice became stable in discovery.k8s.io/v1: the pod addresses behind a service are stored in slices rather than in one Endpoints object.',
        ),
        api: { kind: 'EndpointSlice', apiVersion: 'discovery.k8s.io/v1' },
        features: ['endpoint-slices', 'endpoints'],
        source: `${DG}#endpointslice-v125`,
      },
      {
        version: 'v1.22',
        change: bi(
          'Ingress больше не обслуживается в extensions/v1beta1 и networking.k8s.io/v1beta1, остаётся только networking.k8s.io/v1.',
          'Ingress is no longer served from extensions/v1beta1 and networking.k8s.io/v1beta1; only networking.k8s.io/v1 remains.',
        ),
        api: { kind: 'Ingress', apiVersion: 'networking.k8s.io/v1' },
        features: ['ingress'],
        source: `${DG}#ingress-v122`,
      },
      {
        version: 'v1.28',
        change: bi(
          'Gateway API v1.0, который ставится в кластер набором CRD, вышел 31 октября 2023 года, когда актуальной была Kubernetes v1.28: Gateway и HTTPRoute стали стабильными.',
          'Gateway API v1.0, installed in a cluster as a set of CRDs, was released on 31 October 2023, while Kubernetes v1.28 was current: Gateway and HTTPRoute became stable.',
        ),
        api: { kind: 'HTTPRoute', apiVersion: 'gateway.networking.k8s.io/v1' },
        features: ['gateway-api'],
        source: 'https://kubernetes.io/blog/2023/10/31/gateway-api-ga/',
      },
    ],
  },
  {
    id: 'config',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Настройки передают переменными окружения прямо в манифесте контейнера, вместе с паролями.',
          'Settings are passed as environment variables right in the container manifest, passwords included.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1beta1' },
        features: ['pod'],
        source: BLOB('v0.2', 'pkg/api/v1beta1/types.go'),
      },
      {
        version: 'v0.12',
        change: bi(
          'API-сервер обслуживает Secret: пароль хранится отдельным объектом и монтируется в контейнер томом secret.',
          'The API server serves Secret: a password is stored as a separate object and mounted into a container as a secret volume.',
        ),
        api: { kind: 'Secret', apiVersion: 'v1beta1' },
        features: ['secret'],
        source: BLOB('v0.12.0', 'pkg/master/master.go'),
      },
      {
        version: 'v1.2',
        change: bi(
          'ConfigMap хранит настройки в API, а команды kubectl create configmap и kubectl create secret собирают объекты из файлов и литералов.',
          'ConfigMap stores settings in the API, and kubectl create configmap and kubectl create secret build the objects from files and literals.',
        ),
        api: { kind: 'ConfigMap', apiVersion: 'v1' },
        command: 'kubectl create configmap web-config --from-file=app.properties',
        features: ['config-map', 'secret'],
        source: CL(2),
      },
      {
        version: 'v1.14',
        change: bi(
          'Kustomize встроен в kubectl: генераторы configMapGenerator и secretGenerator создают объекты из файлов при kubectl apply -k.',
          'Kustomize is built into kubectl: configMapGenerator and secretGenerator create the objects from files on kubectl apply -k.',
        ),
        command: 'kubectl apply -k .',
        features: ['kustomize-in-kubectl'],
        source: CL(14),
      },
      {
        version: 'v1.21',
        change: bi(
          'Поле immutable у ConfigMap и Secret стало стабильным: неизменяемый объект нельзя случайно поменять, а kubelet не следит за его изменениями.',
          'The immutable field of ConfigMap and Secret became stable: an immutable object cannot be changed by mistake, and the kubelet stops watching it for changes.',
        ),
        api: { kind: 'ConfigMap', apiVersion: 'v1' },
        features: ['immutable-configmap-secret'],
        source: CL(21),
      },
    ],
  },
  {
    id: 'stateful',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Данные переживают перезапуск контейнера только в каталоге узла hostDir, поэтому под привязан к одному узлу.',
          'Data survives a container restart only in a node directory (hostDir), so the pod is tied to one node.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1beta1' },
        features: ['host-path-volume'],
        source: BLOB('v0.2', 'pkg/api/v1beta1/types.go'),
      },
      {
        version: 'v0.4',
        change: bi(
          'Под может подключить постоянный диск GCE, который переживает перенос пода на другой узел.',
          'A pod can attach a GCE persistent disk, which survives moving the pod to another node.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1beta1' },
        features: ['in-tree-volume-plugins'],
        source: REL('v0.4'),
      },
      {
        version: 'v0.15',
        change: bi(
          'API-сервер обслуживает PersistentVolume и PersistentVolumeClaim: под просит том заявкой, не зная, какой диск ему достанется.',
          'The API server serves PersistentVolume and PersistentVolumeClaim: a pod asks for a volume with a claim without knowing which disk it gets.',
        ),
        api: { kind: 'PersistentVolumeClaim', apiVersion: 'v1beta3' },
        features: ['persistent-volumes'],
        source: BLOB('v0.15.0', 'pkg/master/master.go'),
      },
      {
        version: 'v1.0',
        change: bi(
          'PersistentVolume и PersistentVolumeClaim входят в стабильный API v1.',
          'PersistentVolume and PersistentVolumeClaim are part of the stable v1 API.',
        ),
        api: { kind: 'PersistentVolumeClaim', apiVersion: 'v1' },
        features: ['persistent-volumes', 'api-v1'],
        source: REL('v1.0.0'),
      },
      {
        version: 'v1.2',
        change: bi(
          'Динамическое выделение томов в альфа-версии: заявка с аннотацией volume.alpha.kubernetes.io/storage-class получает новый диск без администратора.',
          'Dynamic volume provisioning, in alpha: a claim with the volume.alpha.kubernetes.io/storage-class annotation gets a new disk without an administrator.',
        ),
        api: { kind: 'PersistentVolumeClaim', apiVersion: 'v1' },
        features: ['dynamic-provisioning'],
        source: BLOB('v1.2.0', 'pkg/controller/persistentvolume/types.go'),
      },
      {
        version: 'v1.3',
        change: bi(
          'PetSet в альфа-версии даёт каждой копии постоянное имя и свой том.',
          'PetSet, in alpha, gives each copy a stable name and a volume of its own.',
        ),
        api: { kind: 'PetSet', apiVersion: 'apps/v1alpha1' },
        features: ['petset'],
        source: CL(3),
      },
      {
        version: 'v1.4',
        change: bi(
          'StorageClass в бета-версии описывает класс дисков, из которого выделяются тома по заявкам.',
          'StorageClass, in beta, describes a class of disks that claims get volumes from.',
        ),
        api: { kind: 'StorageClass', apiVersion: 'storage.k8s.io/v1beta1' },
        features: ['storage-class', 'dynamic-provisioning'],
        source: CL(4),
      },
      {
        version: 'v1.5',
        change: bi(
          'PetSet переименован в StatefulSet и стал бета-версией.',
          'PetSet was renamed to StatefulSet and became beta.',
        ),
        api: { kind: 'StatefulSet', apiVersion: 'apps/v1beta1' },
        features: ['statefulset', 'petset'],
        source: CL(5),
      },
      {
        version: 'v1.6',
        change: bi(
          'StorageClass и динамическое выделение томов стали стабильными в storage.k8s.io/v1.',
          'StorageClass and dynamic volume provisioning became stable in storage.k8s.io/v1.',
        ),
        api: { kind: 'StorageClass', apiVersion: 'storage.k8s.io/v1' },
        features: ['storage-class', 'dynamic-provisioning'],
        source: CL(6),
      },
      {
        version: 'v1.9',
        change: bi(
          'StatefulSet стал стабильным в apps/v1.',
          'StatefulSet became stable in apps/v1.',
        ),
        api: { kind: 'StatefulSet', apiVersion: 'apps/v1' },
        features: ['statefulset'],
        source: CL(9),
      },
      {
        version: 'v1.11',
        change: bi(
          'Расширение томов перешло в бета-версию: размер заявки можно увеличить, если класс разрешает это полем allowVolumeExpansion.',
          'Volume expansion moved to beta: a claim can be enlarged when its class allows it with allowVolumeExpansion.',
        ),
        api: { kind: 'PersistentVolumeClaim', apiVersion: 'v1' },
        features: ['volume-expansion'],
        source: 'https://kubernetes.io/blog/2018/06/27/kubernetes-1.11-release-announcement/',
      },
      {
        version: 'v1.24',
        change: bi(
          'Расширение томов стало стабильным.',
          'Volume expansion became stable.',
        ),
        features: ['volume-expansion'],
        source: 'https://kubernetes.io/blog/2022/05/03/kubernetes-1-24-release-announcement/',
      },
      {
        version: 'v1.32',
        change: bi(
          'Поле persistentVolumeClaimRetentionPolicy стало стабильным: StatefulSet может удалять свои PVC при удалении или уменьшении числа копий.',
          'The persistentVolumeClaimRetentionPolicy field became stable: a StatefulSet can delete its PVCs when it is deleted or scaled down.',
        ),
        api: { kind: 'StatefulSet', apiVersion: 'apps/v1' },
        features: ['statefulset-pvc-retention'],
        source: 'https://kubernetes.io/blog/2024/12/11/kubernetes-v1-32-release/',
      },
    ],
  },
  {
    id: 'jobs',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Отдельного объекта для задачи нет: под с политикой перезапуска RestartOnFailure или RestartNever выполняет работу один раз, а следить за ним приходится самому.',
          'There is no separate object for a task: a pod with the RestartOnFailure or RestartNever restart policy does the work once, and you watch it yourself.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1beta1' },
        features: ['pod'],
        source: BLOB('v0.2', 'pkg/api/v1beta1/types.go'),
      },
      {
        version: 'v0.3',
        change: bi(
          'Политика перезапуска переехала из desiredState в manifest рядом с контейнерами и записывается объектом {"never": {}} вместо поля type со значением RestartNever.',
          'The restart policy moved from desiredState into the manifest next to the containers and is written as the object {"never": {}} instead of a type field set to RestartNever.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1beta1' },
        features: ['pod'],
        source: BLOB('v0.3', 'pkg/api/v1beta1/types.go'),
      },
      {
        version: 'v1.1',
        change: bi(
          'Объект Job в бета-версии запускает поды, пока заданное число из них не завершится успешно.',
          'The Job object, in beta, runs pods until the requested number of them finish successfully.',
        ),
        api: { kind: 'Job', apiVersion: 'extensions/v1beta1' },
        features: ['job'],
        source: REL('v1.1.1'),
      },
      {
        version: 'v1.2',
        change: bi(
          'Job стал стабильным в batch/v1, и селектор подов создаётся автоматически.',
          'Job became stable in batch/v1, and the pod selector is generated automatically.',
        ),
        api: { kind: 'Job', apiVersion: 'batch/v1' },
        features: ['job'],
        source: CL(2),
      },
      {
        version: 'v1.4',
        change: bi(
          'ScheduledJob в альфа-версии запускает Job по расписанию cron; группа batch/v2alpha1 выключена по умолчанию.',
          'ScheduledJob, in alpha, starts a Job on a cron schedule; the batch/v2alpha1 group is off by default.',
        ),
        api: { kind: 'ScheduledJob', apiVersion: 'batch/v2alpha1' },
        features: ['scheduledjob'],
        source: CL(4),
      },
      {
        version: 'v1.5',
        change: bi(
          'ScheduledJob переименован в CronJob.',
          'ScheduledJob was renamed to CronJob.',
        ),
        api: { kind: 'CronJob', apiVersion: 'batch/v2alpha1' },
        features: ['cronjob', 'scheduledjob'],
        source: CL(5),
      },
      {
        version: 'v1.8',
        change: bi(
          'CronJob перешёл в бета-версию batch/v1beta1 и включён по умолчанию.',
          'CronJob moved to beta as batch/v1beta1 and is on by default.',
        ),
        api: { kind: 'CronJob', apiVersion: 'batch/v1beta1' },
        features: ['cronjob'],
        source: CL(8),
      },
      {
        version: 'v1.21',
        change: bi(
          'CronJob стал стабильным в batch/v1, а поле ttlSecondsAfterFinished перешло в бета-версию и включено по умолчанию.',
          'CronJob became stable in batch/v1, and the ttlSecondsAfterFinished field moved to beta and is on by default.',
        ),
        api: { kind: 'CronJob', apiVersion: 'batch/v1' },
        features: ['cronjob', 'ttl-after-finished'],
        source: CL(21),
      },
      {
        version: 'v1.23',
        change: bi(
          'Автоматическое удаление завершённых Job по ttlSecondsAfterFinished стало стабильным.',
          'Automatic removal of finished Jobs with ttlSecondsAfterFinished became stable.',
        ),
        api: { kind: 'Job', apiVersion: 'batch/v1' },
        features: ['ttl-after-finished'],
        source: CL(23),
      },
      {
        version: 'v1.25',
        change: bi(
          'Версия batch/v1beta1 для CronJob больше не обслуживается.',
          'The batch/v1beta1 version of CronJob is no longer served.',
        ),
        api: { kind: 'CronJob', apiVersion: 'batch/v1' },
        features: ['cronjob'],
        source: `${DG}#cronjob-v125`,
      },
      {
        version: 'v1.27',
        change: bi(
          'Поле timeZone у CronJob стало стабильным, и расписание задаётся в выбранном часовом поясе.',
          'The timeZone field of CronJob became stable: the schedule is evaluated in the chosen time zone.',
        ),
        api: { kind: 'CronJob', apiVersion: 'batch/v1' },
        features: ['cronjob-timezone'],
        source: CL(27),
      },
      {
        version: 'v1.31',
        change: bi(
          'Поле podFailurePolicy стало стабильным: правила по коду выхода и условиям пода решают, повторять ли задачу.',
          'The podFailurePolicy field became stable: rules on exit codes and pod conditions decide whether a Job retries.',
        ),
        api: { kind: 'Job', apiVersion: 'batch/v1' },
        features: ['pod-failure-policy'],
        source: CL(31),
      },
    ],
  },
  {
    id: 'access',
    stops: [
      {
        version: 'v0.4',
        change: bi(
          'API-сервер может проверить, кто обращается, по файлу токенов (флаг --token_auth_file), но не проверяет, что этому клиенту разрешено: любой опознанный клиент может всё.',
          'The API server can check who is calling against a token file (the --token_auth_file flag), but not what that client may do: any authenticated client can do anything.',
        ),
        command: 'apiserver --token_auth_file=tokens.csv',
        features: [],
        source: BLOB('v0.4', 'cmd/apiserver/apiserver.go'),
      },
      {
        version: 'v0.5',
        change: bi(
          'Флаг --authorization_mode=ABAC включает проверку доступа по файлу политик, где каждая строка разрешает пользователю действия с видом объектов; по умолчанию режим AlwaysAllow.',
          'The --authorization_mode=ABAC flag turns on access checks against a policy file where each line allows a user actions on a kind of object; the default mode is AlwaysAllow.',
        ),
        command: 'kube-apiserver --authorization_mode=ABAC --authorization_policy_file=policy.jsonl',
        features: ['abac'],
        source: BLOB('v0.5', 'cmd/kube-apiserver/apiserver.go'),
      },
      {
        version: 'v1.0',
        change: bi(
          'Строка политики ABAC называет вид объекта полем resource вместо kind и может разрешать действия группе пользователей (поле group); поле resource заменило kind в v0.11, поле group есть с v0.8, флаги через дефис действуют с v0.16, а изменение политики по-прежнему требует перезапуска API-сервера.',
          'An ABAC policy line names the object type in a resource field instead of kind and can grant actions to a group of users (the group field); resource replaced kind in v0.11, group exists since v0.8, the hyphenated flags have been in place since v0.16, and changing the policy still requires restarting the API server.',
        ),
        command: 'kube-apiserver --authorization-mode=ABAC --authorization-policy-file=policy.jsonl',
        features: ['abac'],
        source: BLOB('v1.0.0', 'cmd/kube-apiserver/app/server.go'),
      },
      {
        version: 'v1.3',
        change: bi(
          'RBAC в альфа-версии хранит роли и привязки объектами API, которые меняются без перезапуска.',
          'RBAC, in alpha, keeps roles and bindings as API objects that change without a restart.',
        ),
        api: { kind: 'Role', apiVersion: 'rbac.authorization.k8s.io/v1alpha1' },
        features: ['rbac'],
        source: CL(3),
      },
      {
        version: 'v1.6',
        change: bi(
          'RBAC перешёл в бета-версию: Role и RoleBinding ограничивают пользователя одним пространством имён.',
          'RBAC moved to beta: a Role and a RoleBinding restrict a user to one namespace.',
        ),
        api: { kind: 'RoleBinding', apiVersion: 'rbac.authorization.k8s.io/v1beta1' },
        command: 'kubectl create rolebinding dev-edit --clusterrole=edit --user=dev --namespace=dev',
        features: ['rbac'],
        source: CL(6),
      },
      {
        version: 'v1.8',
        change: bi(
          'RBAC стал стабильным в rbac.authorization.k8s.io/v1.',
          'RBAC became stable in rbac.authorization.k8s.io/v1.',
        ),
        api: { kind: 'RoleBinding', apiVersion: 'rbac.authorization.k8s.io/v1' },
        features: ['rbac'],
        source: CL(8),
      },
      {
        version: 'v1.22',
        change: bi(
          'Привязанные к поду токены сервисных учётных записей стали стабильными: токен ограничен по времени и аудитории и монтируется проецируемым томом. Версия RBAC v1beta1 больше не обслуживается.',
          'Pod-bound service account tokens became stable: a token is limited in time and audience and mounted through a projected volume. The v1beta1 RBAC API is no longer served.',
        ),
        features: ['bound-service-account-tokens', 'rbac'],
        source: CL(22),
      },
      {
        version: 'v1.24',
        change: bi(
          'Для сервисной учётной записи больше не создаётся Secret с бессрочным токеном, а временный токен выдаёт команда kubectl create token.',
          'A Secret with a non-expiring token is no longer created for a service account, and kubectl create token issues a time-limited token.',
        ),
        command: 'kubectl create token dev --namespace=dev',
        features: ['legacy-sa-token-reduction', 'token-request-api'],
        source: CL(24),
      },
    ],
  },
  {
    id: 'extend',
    stops: [
      {
        version: 'v1.2',
        change: bi(
          'ThirdPartyResource (он есть с v1.1) регистрирует новый тип объекта, но ресурс включается только флагом --runtime-config.',
          'ThirdPartyResource (present since v1.1) registers a new object type, but the resource is enabled only with the --runtime-config flag.',
        ),
        api: { kind: 'ThirdPartyResource', apiVersion: 'extensions/v1beta1' },
        features: ['thirdpartyresource'],
        source: CL(2),
      },
      {
        version: 'v1.3',
        change: bi(
          'ThirdPartyResource включён по умолчанию, и новый тип объекта регистрируется без флагов API-сервера.',
          'ThirdPartyResource is on by default, and a new object type is registered without API server flags.',
        ),
        api: { kind: 'ThirdPartyResource', apiVersion: 'extensions/v1beta1' },
        features: ['thirdpartyresource'],
        source: CL(3),
      },
      {
        version: 'v1.7',
        change: bi(
          'CustomResourceDefinition в бета-версии заменил ThirdPartyResource, который объявлен устаревшим.',
          'CustomResourceDefinition, in beta, replaced ThirdPartyResource, which was deprecated.',
        ),
        api: { kind: 'CustomResourceDefinition', apiVersion: 'apiextensions.k8s.io/v1beta1' },
        features: ['crd', 'thirdpartyresource'],
        source: CL(7),
      },
      {
        version: 'v1.8',
        change: bi(
          'ThirdPartyResource удалён.',
          'ThirdPartyResource was removed.',
        ),
        features: ['thirdpartyresource'],
        source: CL(8),
      },
      {
        version: 'v1.16',
        change: bi(
          'CRD стал стабильным в apiextensions.k8s.io/v1, где каждая версия типа обязана иметь структурную схему OpenAPI.',
          'CRD became stable in apiextensions.k8s.io/v1, where every version of a type must have a structural OpenAPI schema.',
        ),
        api: { kind: 'CustomResourceDefinition', apiVersion: 'apiextensions.k8s.io/v1' },
        features: ['crd', 'crd-validation-openapi'],
        source: 'https://kubernetes.io/blog/2019/09/18/kubernetes-1-16-release-announcement/',
      },
      {
        version: 'v1.22',
        change: bi(
          'Версия apiextensions.k8s.io/v1beta1 для CRD больше не обслуживается.',
          'The apiextensions.k8s.io/v1beta1 version of CRD is no longer served.',
        ),
        api: { kind: 'CustomResourceDefinition', apiVersion: 'apiextensions.k8s.io/v1' },
        features: ['crd'],
        source: `${DG}#customresourcedefinition-v122`,
      },
      {
        version: 'v1.29',
        change: bi(
          'Правила проверки x-kubernetes-validations на языке CEL стали стабильными: API-сервер проверяет поля пользовательского ресурса без вебхука.',
          'x-kubernetes-validations rules written in CEL became stable: the API server validates custom resource fields without a webhook.',
        ),
        api: { kind: 'CustomResourceDefinition', apiVersion: 'apiextensions.k8s.io/v1' },
        features: ['crd-validation-cel'],
        source: CL(29),
      },
    ],
  },
  {
    id: 'admission',
    stops: [
      {
        version: 'v0.3',
        change: bi(
          'Флаг --allow_privileged у kubelet и API-сервера, по умолчанию выключенный, запрещает привилегированные контейнеры сразу для всего узла или кластера.',
          'The --allow_privileged flag of the kubelet and the API server, off by default, forbids privileged containers for a whole node or cluster at once.',
        ),
        command: 'kubelet --allow_privileged=false',
        features: ['kubelet-allow-privileged', 'security-context'],
        source: BLOB('v0.3', 'cmd/kubelet/kubelet.go'),
      },
      {
        version: 'v0.17',
        change: bi(
          'Модуль допуска SecurityContextDeny отклоняет поды, которые задают опасные поля securityContext.',
          'The SecurityContextDeny admission plugin rejects pods that set dangerous securityContext fields.',
        ),
        command: 'kube-apiserver --admission-control=SecurityContextDeny',
        features: ['security-context-deny'],
        source: TREE('v0.17.0', 'plugin/pkg/admission/securitycontext'),
      },
      {
        version: 'v1.3',
        change: bi(
          'PodSecurityPolicy в бета-версии описывает, какие настройки безопасности разрешены подам, и даёт разным пользователям разные политики.',
          'PodSecurityPolicy, in beta, describes which security settings pods may use and gives different users different policies.',
        ),
        api: { kind: 'PodSecurityPolicy', apiVersion: 'extensions/v1beta1' },
        features: ['pod-security-policy'],
        source: CL(3),
      },
      {
        version: 'v1.10',
        change: bi(
          'PodSecurityPolicy переехала в группу policy/v1beta1.',
          'PodSecurityPolicy moved to the policy/v1beta1 group.',
        ),
        api: { kind: 'PodSecurityPolicy', apiVersion: 'policy/v1beta1' },
        features: ['pod-security-policy'],
        source: CL(10),
      },
      {
        version: 'v1.21',
        change: bi(
          'PodSecurityPolicy объявлена устаревшей с удалением в v1.25.',
          'PodSecurityPolicy was deprecated for removal in v1.25.',
        ),
        features: ['pod-security-policy'],
        source: CL(21),
      },
      {
        version: 'v1.23',
        change: bi(
          'Pod Security Admission перешёл в бета-версию и включён по умолчанию: уровень защиты задаётся меткой пространства имён.',
          'Pod Security Admission moved to beta and is on by default: the protection level is set with a namespace label.',
        ),
        command: 'kubectl label namespace dev pod-security.kubernetes.io/enforce=baseline',
        features: ['pod-security-admission'],
        source: 'https://kubernetes.io/blog/2021/12/07/kubernetes-1-23-release-announcement/',
      },
      {
        version: 'v1.25',
        change: bi(
          'PodSecurityPolicy удалена, а Pod Security Admission стал стабильным.',
          'PodSecurityPolicy was removed, and Pod Security Admission became stable.',
        ),
        command: 'kubectl label namespace dev pod-security.kubernetes.io/enforce=baseline',
        features: ['pod-security-admission', 'pod-security-policy'],
        source: 'https://kubernetes.io/blog/2022/08/23/kubernetes-v1-25-release/',
      },
      {
        version: 'v1.30',
        change: bi(
          'ValidatingAdmissionPolicy стала стабильной, и собственное правило на языке CEL проверяется в API-сервере без вебхука.',
          'ValidatingAdmissionPolicy became stable: a rule of your own written in CEL is checked in the API server without a webhook.',
        ),
        api: { kind: 'ValidatingAdmissionPolicy', apiVersion: 'admissionregistration.k8s.io/v1' },
        features: ['validating-admission-policy'],
        source: CL(30),
      },
    ],
  },
  {
    id: 'scheduling',
    stops: [
      {
        version: 'v0.2',
        change: bi(
          'Машину выбирает только скедулер RandomFit: поле desiredState.host API-сервер при создании пода очищает, а развести копии по машинам можно портом узла (hostPort), который две копии не могут занять на одной машине.',
          'Only the RandomFit scheduler picks the machine: the API server clears desiredState.host when a pod is created, and copies can be spread over machines with a host port (hostPort) that two copies cannot take on one machine.',
        ),
        api: { kind: 'ReplicationController', apiVersion: 'v1beta1' },
        command: 'kubecfg -p 8080:80 run nginx 3 web',
        features: ['node-name-host'],
        source: BLOB('v0.2', 'pkg/scheduler/randomfit.go'),
      },
      {
        version: 'v0.5',
        change: bi(
          'Поле nodeSelector направляет под на узлы с нужными метками.',
          'The nodeSelector field sends a pod to nodes with the given labels.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1beta1' },
        features: ['node-selector'],
        source: REL('v0.5'),
      },
      {
        version: 'v1.0',
        change: bi(
          'В API v1 под назначают на узел полем spec.nodeName, а nodeSelector входит в стабильный API.',
          'In the v1 API a pod is assigned to a node with the spec.nodeName field, and nodeSelector is part of the stable API.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1' },
        features: ['node-name-host', 'node-selector'],
        source: BLOB('v1.0.0', 'pkg/api/v1/types.go'),
      },
      {
        version: 'v1.2',
        change: bi(
          'Правила node affinity в альфа-версии задаются аннотацией scheduler.alpha.kubernetes.io/affinity.',
          'Node affinity rules, in alpha, are set with the scheduler.alpha.kubernetes.io/affinity annotation.',
        ),
        features: ['node-affinity'],
        source: BLOB('v1.2.0', 'pkg/api/helpers.go'),
      },
      {
        version: 'v1.3',
        change: bi(
          'Taints и tolerations в альфа-версии задаются аннотациями scheduler.alpha.kubernetes.io/taints и scheduler.alpha.kubernetes.io/tolerations.',
          'Taints and tolerations, in alpha, are set with the scheduler.alpha.kubernetes.io/taints and scheduler.alpha.kubernetes.io/tolerations annotations.',
        ),
        features: ['taints-tolerations'],
        source: BLOB('v1.3.0', 'pkg/api/helpers.go'),
      },
      {
        version: 'v1.4',
        change: bi(
          'Правила pod affinity и anti-affinity в альфа-версии разводят копии приложения по разным узлам.',
          'Pod affinity and anti-affinity rules, in alpha, spread the copies of an application across nodes.',
        ),
        features: ['pod-affinity'],
        source: CL(4),
      },
      {
        version: 'v1.6',
        change: bi(
          'Affinity, taints и tolerations стали полями спецификации пода и узла в бета-версии, а узел помечают командой kubectl taint.',
          'Affinity, taints and tolerations became pod and node spec fields in beta, and a node is tainted with kubectl taint.',
        ),
        api: { kind: 'Pod', apiVersion: 'v1' },
        command: 'kubectl taint nodes node-1 dedicated=db:NoSchedule',
        features: ['node-affinity', 'pod-affinity', 'taints-tolerations'],
        source: CL(6),
      },
      {
        version: 'v1.16',
        change: bi(
          'Поле topologySpreadConstraints в альфа-версии равномерно распределяет копии по узлам или зонам.',
          'The topologySpreadConstraints field, in alpha, spreads copies evenly across nodes or zones.',
        ),
        features: ['topology-spread-constraints'],
        source: CL(16),
      },
      {
        version: 'v1.19',
        change: bi(
          'Поле topologySpreadConstraints стало стабильным.',
          'The topologySpreadConstraints field became stable.',
        ),
        api: { kind: 'Deployment', apiVersion: 'apps/v1' },
        features: ['topology-spread-constraints'],
        source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/895-pod-topology-spread',
      },
    ],
  },
];
