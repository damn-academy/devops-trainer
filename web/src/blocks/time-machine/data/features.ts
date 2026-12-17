// Kubernetes Time Machine: the functionality map. Every feature sits on one of
// eight layers and carries its stages (alpha, beta, GA, deprecation, removal)
// at minor versions from versions.ts, each stage with the primary source that
// states it: the CHANGELOG of that version, the GitHub release notes of v0.x,
// the source tree at a tag, the kubernetes.io release blog post, the KEP in
// kubernetes/enhancements or the deprecation guide.
//
// Conventions:
// - Objects that existed before v1.0 get the stage 'beta' at the version where
//   they first appear (the whole pre-1.0 API was beta: v1beta1 … v1beta3) and
//   'ga' at v1.0.
// - Early kubectl commands had no alpha or beta: they are 'ga' where they
//   appeared, with a note.
// - Out-of-tree projects (Gateway API) are placed on the Kubernetes minor that
//   was current on their release day; the stage note says so.
// - A stage that no source states is left out rather than guessed: some
//   features stop at beta (node affinity, taints) because no GA was announced.
// Design: design/k8s-time-machine/DESIGN.ru.md, section «Карта функциональности».

import { bi, type Bi } from '../../../core/i18n';

export type Layer = 'api' | 'workloads' | 'networking' | 'storage' | 'security' | 'extensibility' | 'scheduling' | 'operations';
export type Stage = 'alpha' | 'beta' | 'ga' | 'deprecated' | 'removed';

export const LAYERS: readonly Layer[] = ['api', 'workloads', 'networking', 'storage', 'security', 'extensibility', 'scheduling', 'operations'];
export const STAGES: readonly Stage[] = ['alpha', 'beta', 'ga', 'deprecated', 'removed'];

export interface FeatureStage {
  stage: Stage;
  /** Minor version id from versions.ts: 'v0.4', 'v1.5'. */
  version: string;
  note?: Bi;
  source: string;
}

export interface Feature {
  id: string;
  layer: Layer;
  title: Bi;
  summary: Bi;
  stages: FeatureStage[];
  /** KEP or issue in kubernetes/enhancements. */
  kep?: string;
  /** Ids of features this one replaced. */
  replaces?: string[];
  /** Ids of the ten Time Machine tasks. */
  tasks?: string[];
  /** Ids of projects in landscape.ts. */
  projects?: string[];
}

export const FEATURES: Feature[] = [
  {
    id: 'api-v1beta1',
    layer: 'api',
    title: bi(
      'API версии v1beta1',
      'The v1beta1 API',
    ),
    summary: bi(
      'Первая версия API Kubernetes, в которой объекты описывались полями desiredState и currentState. С ней работали kubecfg и первые версии kubectl.',
      'The first Kubernetes API, where objects carried desiredState and currentState fields. kubecfg and the first kubectl releases talked to it.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/tree/v0.2/pkg/api/v1beta1', note: bi(
          'В v0.2 API-сервер обслуживает только эту версию API.',
          'In v0.2 the apiserver serves only this API version.',
        ) },
      { stage: 'deprecated', version: 'v0.15', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.15.0', note: bi(
          'В v0.15 версией по умолчанию стала v1beta3, и клиентам предложили переходить на неё.',
          'In v0.15 v1beta3 became the default API version, and clients were asked to move to it.',
        ) },
      { stage: 'removed', version: 'v0.19', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/api.md', note: bi(
          'Версии v1beta1 и v1beta2 удалили из API-сервера 1 июня 2015 года.',
          'The v1beta1 and v1beta2 APIs were deleted from the apiserver on June 1, 2015.',
        ) },
    ],
    tasks: ['replicas'],
  },
  {
    id: 'api-v1beta2',
    layer: 'api',
    title: bi(
      'API версии v1beta2',
      'The v1beta2 API',
    ),
    summary: bi(
      'Вторая версия раннего API, которую API-сервер обслуживал рядом с v1beta1 и которая отличалась от неё деталями полей.',
      'The second early API version, served by the apiserver next to v1beta1 and differing from it in field details.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.3', source: 'https://github.com/kubernetes/kubernetes/blob/v0.3/pkg/master/master.go' },
      { stage: 'deprecated', version: 'v0.15', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.15.0', note: bi(
          'В v0.15 версией по умолчанию стала v1beta3, и клиентам предложили переходить на неё.',
          'In v0.15 v1beta3 became the default API version, and clients were asked to move to it.',
        ) },
      { stage: 'removed', version: 'v0.19', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/api.md' },
    ],
  },
  {
    id: 'api-v1beta3',
    layer: 'api',
    title: bi(
      'API версии v1beta3',
      'The v1beta3 API',
    ),
    summary: bi(
      'Переработанный API, в котором у объектов появились metadata, spec и status, а пространство имён стало частью пути запроса. Из него почти без изменений вырос API v1.',
      'The reworked API that gave objects metadata, spec and status and moved the namespace into the request path. The v1 API grew out of it with few changes.',
    ),
    stages: [
      { stage: 'alpha', version: 'v0.10', source: 'https://github.com/kubernetes/kubernetes/blob/v0.10.0/pkg/master/master.go', note: bi(
          'Версию включали флагом API-сервера, по умолчанию она выключена.',
          'An apiserver flag turned the version on; it was off by default.',
        ) },
      { stage: 'beta', version: 'v0.15', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.15.0', note: bi(
          'С этой версии API-сервер включает v1beta3 сам и использует её по умолчанию.',
          'From this release the apiserver turns v1beta3 on by itself and uses it as the default.',
        ) },
      { stage: 'deprecated', version: 'v0.19', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/api.md', note: bi(
          'С июня 2015 года по умолчанию включён API v1, а в v1.0 версию v1beta3 нужно включать флагом.',
          'From June 2015 the v1 API is on by default, and in v1.0 v1beta3 needs a flag.',
        ) },
      { stage: 'removed', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/tree/v1.1.1/pkg/api' },
    ],
    replaces: ['api-v1beta1', 'api-v1beta2'],
  },
  {
    id: 'api-v1',
    layer: 'api',
    title: bi(
      'API версии v1',
      'The v1 API',
    ),
    summary: bi(
      'Стабильный основной API Kubernetes: поды, сервисы, ReplicationController, узлы и пространства имён. Объекты, созданные по нему в 2015 году, читаются и сегодня.',
      'The stable core Kubernetes API for pods, services, ReplicationControllers, nodes and namespaces. Objects written against it in 2015 still read today.',
    ),
    stages: [
      { stage: 'alpha', version: 'v0.16', source: 'https://github.com/kubernetes/kubernetes/blob/v0.16.0/cmd/kube-apiserver/app/server.go', note: bi(
          'Эту версию нужно было включать флагом API-сервера --runtime-config=api/v1.',
          'This version had to be turned on with the apiserver flag --runtime-config=api/v1.',
        ) },
      { stage: 'beta', version: 'v0.19', source: 'https://github.com/kubernetes/kubernetes/blob/v0.19.0/pkg/master/master.go', note: bi(
          'С этой версии API-сервер обслуживает API v1 без дополнительных флагов.',
          'From this release the apiserver serves the v1 API without extra flags.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/api.md' },
    ],
    replaces: ['api-v1beta3'],
    tasks: ['replicas', 'expose', 'config', 'stateful', 'jobs', 'access', 'scheduling'],
  },
  {
    id: 'api-extensions-v1beta1',
    layer: 'api',
    title: bi(
      'Группа API extensions/v1beta1',
      'The extensions/v1beta1 API group',
    ),
    summary: bi(
      'Группа, в которой появились Job, Ingress, HorizontalPodAutoscaler, затем Deployment, DaemonSet и ReplicaSet. Манифесты 2016–2018 годов почти все начинаются с apiVersion: extensions/v1beta1, и после её удаления они перестали применяться.',
      'The group where Job, Ingress and HorizontalPodAutoscaler appeared, followed by Deployment, DaemonSet and ReplicaSet. Almost every manifest from 2016–2018 starts with apiVersion: extensions/v1beta1, and once the group was removed those manifests stopped applying.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/tree/v1.1.1/pkg/apis/extensions/v1beta1' },
      { stage: 'removed', version: 'v1.16', source: 'https://kubernetes.io/docs/reference/using-api/deprecation-guide/#v1-16', note: bi(
          'В версии 1.16 API-сервер перестал обслуживать DaemonSet, Deployment, ReplicaSet и NetworkPolicy из этой группы; Ingress в ней продержался до 1.22.',
          'v1.16 stopped serving DaemonSet, Deployment, ReplicaSet and NetworkPolicy from this group; Ingress stayed in it until 1.22.',
        ) },
    ],
  },
  {
    id: 'api-apps-v1',
    layer: 'api',
    title: bi(
      'Группа API apps/v1',
      'The apps/v1 API group',
    ),
    summary: bi(
      'Стабильная группа для Deployment, DaemonSet, ReplicaSet и StatefulSet. На неё переехали нагрузки из extensions/v1beta1, apps/v1beta1 и apps/v1beta2.',
      'The stable group for Deployment, DaemonSet, ReplicaSet and StatefulSet. Workloads moved to it from extensions/v1beta1, apps/v1beta1 and apps/v1beta2.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.9', source: 'https://kubernetes.io/blog/2017/12/kubernetes-19-workloads-expanded-ecosystem/' },
    ],
    replaces: ['api-extensions-v1beta1'],
  },
  {
    id: 'namespaces',
    layer: 'api',
    title: bi(
      'Пространства имён',
      'Namespaces',
    ),
    summary: bi(
      'Пространство имён делит один кластер на несколько изолированных областей имён, к которым можно отдельно выдавать права и квоты.',
      'A namespace splits one cluster into separate name scopes, each of which can get its own permissions and quotas.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.5', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.5' },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/api.md' },
    ],
    tasks: ['access'],
  },
  {
    id: 'labels-selectors',
    layer: 'api',
    title: bi(
      'Метки и селекторы',
      'Labels and selectors',
    ),
    summary: bi(
      'Метки — пары «ключ — значение» на объектах, а селектор выбирает объекты по меткам. На них держатся связи контроллеров с подами, сервисов с подами и подов с узлами.',
      'Labels are key-value pairs on objects, and a selector picks objects by their labels. They tie controllers to pods, services to pods and pods to nodes.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/types.go' },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/api.md' },
    ],
    tasks: ['replicas', 'expose', 'scheduling'],
  },
  {
    id: 'garbage-collection',
    layer: 'api',
    title: bi(
      'Сборка мусора по ownerReferences',
      'Garbage collection with ownerReferences',
    ),
    summary: bi(
      'Объект записывает своего владельца в поле ownerReferences, и когда владельца удаляют, контроллер сборки мусора удаляет зависимые объекты.',
      'An object records its owner in the ownerReferences field, and when the owner is deleted, the garbage collector deletes its dependents.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md' },
      { stage: 'beta', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md', note: bi(
          'Сборка мусора на стороне сервера включена по умолчанию.',
          'Server-side garbage collection is on by default.',
        ) },
    ],
    tasks: ['replicas'],
  },
  {
    id: 'etcd2-storage',
    layer: 'api',
    title: bi(
      'Хранилище etcd v2',
      'etcd v2 storage',
    ),
    summary: bi(
      'Первые версии API-сервера хранили состояние кластера в etcd через API версии v2, где каждый объект был ключом в дереве каталогов.',
      'Early apiservers kept cluster state in etcd through its v2 API, where each object was a key in a directory tree.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/tree/v0.2/pkg/registry' },
      { stage: 'deprecated', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'removed', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
    ],
    projects: ['etcd'],
  },
  {
    id: 'etcd3-storage',
    layer: 'api',
    title: bi(
      'Хранилище etcd v3',
      'etcd v3 storage',
    ),
    summary: bi(
      'С v1.6 API-сервер по умолчанию хранит объекты в etcd через API версии v3, что позволило кластеру вырасти до 5000 узлов.',
      'Since v1.6 the apiserver stores objects in etcd through its v3 API by default, which let a cluster grow to 5,000 nodes.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
    ],
    replaces: ['etcd2-storage'],
    projects: ['etcd'],
  },
  {
    id: 'paginated-lists',
    layer: 'api',
    title: bi(
      'Постраничные списки',
      'Paginated lists',
    ),
    summary: bi(
      'Клиент запрашивает большой список частями с параметрами limit и continue, и API-сервер не собирает в памяти весь ответ сразу.',
      'A client reads a large list in chunks with the limit and continue parameters, so the apiserver does not build the whole response in memory.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'ga', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/365-paginated-lists',
  },
  {
    id: 'server-side-apply',
    layer: 'api',
    title: bi(
      'Применение на стороне сервера',
      'Server-side apply',
    ),
    summary: bi(
      'Apiserver сам сливает присланный манифест с объектом и запоминает в managedFields, какой участник управляет каким полем, поэтому два инструмента не затирают правки друг друга без предупреждения.',
      'The apiserver merges the submitted manifest into the object and records in managedFields who owns each field, so two tools cannot overwrite each other\'s changes without a conflict error.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.14', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/555-server-side-apply' },
      { stage: 'beta', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'ga', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/555-server-side-apply',
    tasks: ['rollout', 'config'],
    projects: ['flux', 'argo'],
  },
  {
    id: 'dry-run',
    layer: 'api',
    title: bi(
      'Пробный запуск на сервере',
      'Server-side dry run',
    ),
    summary: bi(
      'Запрос с параметром dryRun проходит проверки, admission и значения по умолчанию, но API-сервер ничего не записывает в хранилище.',
      'A request with the dryRun parameter goes through validation, admission and defaulting, but the apiserver writes nothing to storage.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'beta', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
      { stage: 'ga', version: 'v1.18', source: 'https://kubernetes.io/blog/2020/03/25/kubernetes-1-18-release-announcement/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/576-dry-run',
    tasks: ['admission'],
  },
  {
    id: 'watch-bookmarks',
    layer: 'api',
    title: bi(
      'Закладки в потоке watch',
      'Watch bookmarks',
    ),
    summary: bi(
      'Apiserver присылает в поток watch событие BOOKMARK с текущей версией ресурса, и после обрыва клиент продолжает наблюдение без повторного чтения всего списка.',
      'The apiserver sends BOOKMARK events with the current resource version into a watch stream, so after a disconnect a client resumes without listing everything again.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.15', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.15.md' },
      { stage: 'beta', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'ga', version: 'v1.17', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.17.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/956-watch-bookmark',
  },
  {
    id: 'api-priority-fairness',
    layer: 'api',
    title: bi(
      'Приоритеты и справедливость запросов',
      'API Priority and Fairness',
    ),
    summary: bi(
      'Apiserver раскладывает входящие запросы по очередям с приоритетами, и один шумный клиент не может занять весь control plane.',
      'The apiserver sorts incoming requests into prioritised queues, so one noisy client cannot take over the whole control plane.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.18', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/1040-priority-and-fairness' },
      { stage: 'beta', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
      { stage: 'ga', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/1040-priority-and-fairness',
  },
  {
    id: 'openapi-v3',
    layer: 'api',
    title: bi(
      'Описание API в формате OpenAPI v3',
      'OpenAPI v3 publishing',
    ),
    summary: bi(
      'Apiserver публикует схемы всех типов в формате OpenAPI v3, который точнее v2 передаёт значения по умолчанию и допустимые значения полей.',
      'The apiserver publishes the schemas of all types as OpenAPI v3, which describes defaults and allowed field values more precisely than v2.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.23', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/2896-openapi-v3' },
      { stage: 'beta', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
      { stage: 'ga', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/2896-openapi-v3',
  },
  {
    id: 'aggregated-discovery',
    layer: 'api',
    title: bi(
      'Сводное обнаружение API',
      'Aggregated discovery',
    ),
    summary: bi(
      'Клиент узнаёт обо всех группах и ресурсах API одним запросом, а не сотней отдельных, и kubectl на большом кластере запускается быстрее.',
      'A client learns every API group and resource in one request instead of hundreds, so kubectl starts faster on a large cluster.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md' },
      { stage: 'beta', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
      { stage: 'ga', version: 'v1.30', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.30.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/3352-aggregated-discovery',
  },
  {
    id: 'storage-version-migration',
    layer: 'api',
    title: bi(
      'Миграция версий хранения',
      'Storage version migration',
    ),
    summary: bi(
      'Встроенный контроллер переписывает хранящиеся в etcd объекты в текущую версию хранения, после чего старую версию API можно убрать без риска потерять данные.',
      'A built-in controller rewrites the objects stored in etcd into the current storage version, after which an old API version can be dropped without losing data.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.30', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.30.md' },
      { stage: 'beta', version: 'v1.35', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.35.md' },
      { stage: 'ga', version: 'v1.37', source: 'https://kubernetes.io/blog/2026/08/31/kubernetes-v1-37-storage-version-migration-ga/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/4192-svm-in-tree',
    tasks: ['extend'],
  },
  {
    id: 'pod',
    layer: 'workloads',
    title: bi(
      'Под',
      'Pod',
    ),
    summary: bi(
      'Под объединяет один или несколько контейнеров, которые работают на одном узле, делят сеть и тома и создаются и удаляются вместе.',
      'A pod groups one or more containers that run on the same node, share the network and volumes, and are created and deleted together.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/v1beta1/types.go', note: bi(
          'В версиях v0.x объект описывался в предварительном API v1beta1.',
          'In v0.x releases the object was described in the preliminary v1beta1 API.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'С выпуском v1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['replicas', 'jobs'],
  },
  {
    id: 'replication-controller',
    layer: 'workloads',
    title: bi(
      'ReplicationController',
      'ReplicationController',
    ),
    summary: bi(
      'ReplicationController следит, чтобы в кластере работало заданное число копий пода, и создаёт новый под взамен пропавшего.',
      'A ReplicationController keeps the requested number of pod copies running and creates a new pod to replace one that disappears.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/v1beta1/types.go', note: bi(
          'В v0.2 объект назывался replicationController и создавался командой kubecfg run.',
          'In v0.2 the object was called replicationController and was created with kubecfg run.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'С выпуском v1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['replicas', 'rollout'],
  },
  {
    id: 'replicaset',
    layer: 'workloads',
    title: bi(
      'ReplicaSet',
      'ReplicaSet',
    ),
    summary: bi(
      'ReplicaSet поддерживает нужное число копий пода, как ReplicationController, но выбирает свои поды селектором с операторами множеств (In, NotIn, Exists). Обычно ReplicaSet создаёт и меняет Deployment.',
      'A ReplicaSet keeps the requested number of pod copies, like a ReplicationController, but selects its pods with set-based selectors (In, NotIn, Exists). Usually a Deployment creates and updates it.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'ReplicaSet появился в группе extensions/v1beta1.',
          'ReplicaSet appeared in the extensions/v1beta1 group.',
        ) },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', note: bi(
          'ReplicaSet стал стабильным в группе apps/v1.',
          'ReplicaSet became stable in the apps/v1 group.',
        ) },
    ],
    replaces: ['replication-controller'],
    tasks: ['replicas'],
  },
  {
    id: 'deployment',
    layer: 'workloads',
    title: bi(
      'Deployment',
      'Deployment',
    ),
    summary: bi(
      'Deployment описывает желаемое состояние приложения, то есть образ, число копий и способ обновления. Контроллер сам выкатывает новую версию через ReplicaSet, хранит историю ревизий и умеет откатиться к прежней.',
      'A Deployment describes the desired state of an application: the image, the number of copies and the update strategy. Its controller rolls out a new version through ReplicaSets, keeps a revision history and can roll back to an earlier revision.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/blob/v1.1.1/pkg/master/master.go', note: bi(
          'Тип был в группе extensions/v1beta1, но API-сервер по умолчанию его не обслуживал: включёнными были только jobs, horizontalpodautoscalers и ingresses.',
          'The type existed in extensions/v1beta1, but the apiserver did not serve it by default: only jobs, horizontalpodautoscalers and ingresses were enabled.',
        ) },
      { stage: 'beta', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'Deployment в группе extensions/v1beta1 включён по умолчанию, команда kubectl run создаёт Deployment.',
          'Deployment in extensions/v1beta1 is enabled by default, and kubectl run creates a Deployment.',
        ) },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', note: bi(
          'Deployment стал стабильным в группе apps/v1; старые версии extensions/v1beta1, apps/v1beta1 и apps/v1beta2 перестали обслуживаться в v1.16.',
          'Deployment became stable in apps/v1; the old versions extensions/v1beta1, apps/v1beta1 and apps/v1beta2 stopped being served in v1.16.',
        ) },
    ],
    replaces: ['replication-controller', 'kubectl-rolling-update'],
    tasks: ['replicas', 'rollout'],
    projects: ['helm', 'argo', 'flux'],
  },
  {
    id: 'deployment-rollback',
    layer: 'workloads',
    title: bi(
      'Откат Deployment',
      'Deployment rollback',
    ),
    summary: bi(
      'Команда kubectl rollout undo возвращает Deployment к предыдущей ревизии шаблона пода, а kubectl rollout history показывает список ревизий.',
      'The kubectl rollout undo command returns a Deployment to an earlier revision of its pod template, and kubectl rollout history lists the revisions.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/v1.2.0/pkg/kubectl/cmd/rollout/rollout_undo.go', note: bi(
          'В v1.2 откат выполнял сервер через поле rollbackTo и подресурс rollback.',
          'In v1.2 the server performed the rollback through the rollbackTo field and the rollback subresource.',
        ) },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md', note: bi(
          'Поле .spec.rollbackTo объявили устаревшим в v1.8, и в стабильной группе apps/v1 его нет: откат выполняет сам kubectl, записывая в Deployment прежний шаблон пода.',
          'The .spec.rollbackTo field was deprecated in v1.8 and is absent from the stable apps/v1 group: kubectl itself performs the rollback by writing the earlier pod template into the Deployment.',
        ) },
    ],
    tasks: ['rollout'],
  },
  {
    id: 'rollout-status',
    layer: 'workloads',
    title: bi(
      'kubectl rollout status',
      'kubectl rollout status',
    ),
    summary: bi(
      'Команда kubectl rollout status ждёт, пока выкатка Deployment закончится, и сообщает, обновились ли все копии или выкатка застряла.',
      'The kubectl rollout status command waits for a Deployment rollout to finish and reports whether all copies were updated or the rollout got stuck.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md', note: bi(
          'Команда kubectl rollout status появилась в kubectl 1.3.',
          'The kubectl rollout status command was added in kubectl 1.3.',
        ) },
    ],
    tasks: ['rollout'],
  },
  {
    id: 'daemonset',
    layer: 'workloads',
    title: bi(
      'DaemonSet',
      'DaemonSet',
    ),
    summary: bi(
      'DaemonSet запускает по одной копии пода на каждом подходящем узле, поэтому через него ставят агентов сбора журналов, мониторинга и сети.',
      'A DaemonSet runs one copy of a pod on every matching node, which is why log collectors, monitoring agents and network agents are installed with it.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/blob/v1.1.1/pkg/master/master.go', note: bi(
          'Тип был в группе extensions/v1beta1, но по умолчанию API-сервер его не обслуживал.',
          'The type existed in extensions/v1beta1, but the apiserver did not serve it by default.',
        ) },
      { stage: 'beta', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md' },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', note: bi(
          'DaemonSet стал стабильным в группе apps/v1.',
          'DaemonSet became stable in apps/v1.',
        ) },
    ],
    projects: ['fluentd', 'cilium', 'calico', 'prometheus'],
  },
  {
    id: 'daemonset-rolling-update',
    layer: 'workloads',
    title: bi(
      'Плавное обновление DaemonSet',
      'DaemonSet rolling update',
    ),
    summary: bi(
      'Стратегия RollingUpdate заменяет поды DaemonSet по одному узлу за раз, и вручную удалять старые поды больше не нужно.',
      'The RollingUpdate strategy replaces DaemonSet pods one node at a time, so old pods no longer have to be deleted by hand.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', note: bi(
          'Стратегия обновления стала стабильной вместе с DaemonSet в apps/v1.',
          'The update strategy became stable together with DaemonSet in apps/v1.',
        ) },
    ],
    tasks: ['rollout'],
  },
  {
    id: 'daemonset-max-surge',
    layer: 'workloads',
    title: bi(
      'maxSurge для DaemonSet',
      'DaemonSet maxSurge',
    ),
    summary: bi(
      'Поле maxSurge позволяет DaemonSet запустить новый под на узле до того, как остановлен старый, и узел не остаётся без агента во время обновления.',
      'The maxSurge field lets a DaemonSet start the new pod on a node before the old one stops, so the node is never left without its agent during an update.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'beta', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'ga', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/1591-daemonset-surge',
    tasks: ['rollout'],
  },
  {
    id: 'petset',
    layer: 'workloads',
    title: bi(
      'PetSet',
      'PetSet',
    ),
    summary: bi(
      'PetSet был первой попыткой запускать в Kubernetes приложения с состоянием: каждый под получал постоянное имя и свой том.',
      'PetSet was the first attempt to run stateful applications on Kubernetes: every pod got a stable name and its own volume.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md', note: bi(
          'PetSet появился в группе apps/v1alpha1.',
          'PetSet appeared in the apps/v1alpha1 group.',
        ) },
      { stage: 'removed', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md', note: bi(
          'В v1.5 PetSet переименовали в StatefulSet, и объекты PetSet нужно было перенести вручную.',
          'In v1.5 PetSet was renamed to StatefulSet, and PetSet objects had to be migrated by hand.',
        ) },
    ],
    tasks: ['stateful'],
  },
  {
    id: 'statefulset',
    layer: 'workloads',
    title: bi(
      'StatefulSet',
      'StatefulSet',
    ),
    summary: bi(
      'StatefulSet запускает поды с постоянными именами и порядковыми номерами, создаёт каждому поду свой PersistentVolumeClaim и запускает и останавливает поды по порядку. Так работают базы данных и другие приложения с состоянием.',
      'A StatefulSet runs pods with stable names and ordinal numbers, creates a PersistentVolumeClaim for each pod and starts and stops pods in order. Databases and other stateful applications run this way.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md', note: bi(
          'StatefulSet появился в группе apps/v1beta1 под новым именем вместо PetSet.',
          'StatefulSet appeared in apps/v1beta1 under its new name, replacing PetSet.',
        ) },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', note: bi(
          'StatefulSet стал стабильным в группе apps/v1.',
          'StatefulSet became stable in apps/v1.',
        ) },
    ],
    replaces: ['petset'],
    tasks: ['stateful'],
    projects: ['vitess', 'tikv', 'rook', 'operator-framework'],
  },
  {
    id: 'statefulset-rolling-update',
    layer: 'workloads',
    title: bi(
      'Обновление StatefulSet',
      'StatefulSet updates',
    ),
    summary: bi(
      'Стратегии RollingUpdate и OnDelete позволяют обновлять поды StatefulSet по одному в обратном порядке номеров или только после их удаления.',
      'The RollingUpdate and OnDelete strategies update StatefulSet pods one at a time in reverse ordinal order, or only after each pod is deleted.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'ga', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', note: bi(
          'Стратегии обновления стали стабильными вместе со StatefulSet в apps/v1.',
          'The update strategies became stable together with StatefulSet in apps/v1.',
        ) },
    ],
    tasks: ['stateful', 'rollout'],
  },
  {
    id: 'statefulset-min-ready-seconds',
    layer: 'workloads',
    title: bi(
      'minReadySeconds для StatefulSet',
      'StatefulSet minReadySeconds',
    ),
    summary: bi(
      'Поле minReadySeconds заставляет StatefulSet считать под доступным только после того, как он пробыл готовым заданное число секунд.',
      'The minReadySeconds field makes a StatefulSet treat a pod as available only after it has been ready for the given number of seconds.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'beta', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'ga', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/2599-minreadyseconds-for-statefulsets',
    tasks: ['stateful'],
  },
  {
    id: 'statefulset-pvc-retention',
    layer: 'workloads',
    title: bi(
      'Удаление томов StatefulSet',
      'StatefulSet PVC retention',
    ),
    summary: bi(
      'Поле persistentVolumeClaimRetentionPolicy говорит, удалять ли PersistentVolumeClaim, которые StatefulSet создал для своих подов, при удалении или уменьшении StatefulSet.',
      'The persistentVolumeClaimRetentionPolicy field says whether the PersistentVolumeClaims a StatefulSet created for its pods are deleted when the StatefulSet is deleted or scaled down.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'beta', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
      { stage: 'ga', version: 'v1.32', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.32.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/1847-autoremove-statefulset-pvcs',
    tasks: ['stateful'],
  },
  {
    id: 'job',
    layer: 'workloads',
    title: bi(
      'Job',
      'Job',
    ),
    summary: bi(
      'Job запускает поды, пока заданное число из них не завершится успешно, и повторяет неудачные попытки. Через Job выполняют разовые задачи, например миграции, расчёты и выгрузки.',
      'A Job runs pods until the requested number of them complete successfully and retries failed attempts. One-off work such as migrations, calculations and exports runs as a Job.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'Job появился в группе extensions/v1beta1 и был включён по умолчанию; в теге v1.1.0 этой группы ещё нет, она появилась в первой выпущенной версии v1.1.1.',
          'Job appeared in extensions/v1beta1 and was enabled by default; the v1.1.0 tag does not have this group yet, it arrived in the first released version, v1.1.1.',
        ) },
      { stage: 'ga', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'Job стал стабильным в группе batch/v1.',
          'Job became stable in batch/v1.',
        ) },
    ],
    tasks: ['jobs'],
    projects: ['argo', 'tekton'],
  },
  {
    id: 'scheduledjob',
    layer: 'workloads',
    title: bi(
      'ScheduledJob',
      'ScheduledJob',
    ),
    summary: bi(
      'ScheduledJob запускал Job по расписанию в формате cron, один раз в заданное время или регулярно.',
      'A ScheduledJob started a Job on a cron schedule, once at a given time or repeatedly.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md', note: bi(
          'ScheduledJob появился в группе batch/v2alpha1.',
          'ScheduledJob appeared in the batch/v2alpha1 group.',
        ) },
      { stage: 'removed', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md', note: bi(
          'В v1.5 ScheduledJob переименовали в CronJob.',
          'In v1.5 ScheduledJob was renamed to CronJob.',
        ) },
    ],
    tasks: ['jobs'],
  },
  {
    id: 'cronjob',
    layer: 'workloads',
    title: bi(
      'CronJob',
      'CronJob',
    ),
    summary: bi(
      'CronJob создаёт Job по расписанию в формате cron и хранит историю последних успешных и неудачных запусков.',
      'A CronJob creates Jobs on a cron schedule and keeps a history of recent successful and failed runs.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md', note: bi(
          'CronJob появился в группе batch/v2alpha1 под новым именем вместо ScheduledJob.',
          'CronJob appeared in batch/v2alpha1 under its new name, replacing ScheduledJob.',
        ) },
      { stage: 'beta', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md', note: bi(
          'Версия batch/v1beta1 включена по умолчанию; она перестала обслуживаться в v1.25.',
          'The batch/v1beta1 version is enabled by default; it stopped being served in v1.25.',
        ) },
      { stage: 'ga', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md', note: bi(
          'CronJob стал стабильным в группе batch/v1.',
          'CronJob became stable in batch/v1.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/19-Graduate-CronJob-to-Stable',
    replaces: ['scheduledjob'],
    tasks: ['jobs'],
  },
  {
    id: 'cronjob-timezone',
    layer: 'workloads',
    title: bi(
      'Часовой пояс CronJob',
      'CronJob time zone',
    ),
    summary: bi(
      'Поле timeZone задаёт часовой пояс, в котором CronJob читает расписание, и расписание больше не зависит от часов на узле control plane.',
      'The timeZone field sets the time zone in which a CronJob reads its schedule, so the schedule no longer depends on the clock of the control plane node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
      { stage: 'beta', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
      { stage: 'ga', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/3140-TimeZone-support-in-CronJob',
    tasks: ['jobs'],
  },
  {
    id: 'ttl-after-finished',
    layer: 'workloads',
    title: bi(
      'Удаление завершённых Job',
      'TTL after finished',
    ),
    summary: bi(
      'Поле ttlSecondsAfterFinished удаляет Job вместе с его подами через заданное число секунд после завершения, и завершённые задачи не копятся в кластере.',
      'The ttlSecondsAfterFinished field deletes a Job and its pods the given number of seconds after it finishes, so finished Jobs do not pile up in the cluster.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'beta', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'ga', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/592-ttl-after-finish',
    tasks: ['jobs'],
  },
  {
    id: 'indexed-job',
    layer: 'workloads',
    title: bi(
      'Индексированный Job',
      'Indexed Job',
    ),
    summary: bi(
      'Режим completionMode: Indexed даёт каждому поду Job свой номер от нуля, и поды делят работу по номерам без внешней очереди.',
      'The completionMode: Indexed mode gives every pod of a Job its own index starting at zero, so the pods split the work by index without an external queue.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'beta', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'ga', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/2214-indexed-job',
    tasks: ['jobs'],
  },
  {
    id: 'job-suspend',
    layer: 'workloads',
    title: bi(
      'Приостановка Job',
      'Job suspend',
    ),
    summary: bi(
      'Поле suspend останавливает Job, удаляя его работающие поды, и позволяет потом продолжить выполнение с того же места.',
      'The suspend field pauses a Job by deleting its running pods and lets it continue later from where it stopped.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'beta', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'ga', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/2232-suspend-jobs',
    tasks: ['jobs'],
  },
  {
    id: 'pod-failure-policy',
    layer: 'workloads',
    title: bi(
      'Политика сбоев подов Job',
      'Job pod failure policy',
    ),
    summary: bi(
      'Поле podFailurePolicy задаёт, что делать Job при сбое пода в зависимости от кода выхода или условия: сразу завершить Job с ошибкой, не считать попытку или считать её как обычно.',
      'The podFailurePolicy field tells a Job what to do when a pod fails, depending on the exit code or a pod condition: fail the Job at once, ignore the attempt or count it as usual.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
      { stage: 'beta', version: 'v1.26', source: 'https://github.com/kubernetes/enhancements/blob/master/keps/sig-apps/3329-retriable-and-non-retriable-failures/kep.yaml' },
      { stage: 'ga', version: 'v1.31', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.31.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/3329-retriable-and-non-retriable-failures',
    tasks: ['jobs'],
  },
  {
    id: 'init-containers',
    layer: 'workloads',
    title: bi(
      'Init-контейнеры',
      'Init containers',
    ),
    summary: bi(
      'Init-контейнеры выполняются по очереди до запуска основных контейнеров пода и готовят для них всё нужное: данные, настройки, ожидание зависимостей.',
      'Init containers run one after another before the main containers of a pod start and prepare what they need: data, settings or waiting for dependencies.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md', note: bi(
          'Init-контейнеры задавались аннотацией пода.',
          'Init containers were set with a pod annotation.',
        ) },
      { stage: 'beta', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md', note: bi(
          'Аннотация сменилась на pods.beta.kubernetes.io/init-containers.',
          'The annotation changed to pods.beta.kubernetes.io/init-containers.',
        ) },
      { stage: 'ga', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md', note: bi(
          'Init-контейнеры стали полем initContainers в спецификации пода.',
          'Init containers became the initContainers field of the pod spec.',
        ) },
    ],
    tasks: ['stateful'],
  },
  {
    id: 'sidecar-containers',
    layer: 'workloads',
    title: bi(
      'Sidecar-контейнеры',
      'Sidecar containers',
    ),
    summary: bi(
      'Init-контейнер с restartPolicy: Always запускается раньше основных контейнеров, работает рядом с ними всё время жизни пода и останавливается после них.',
      'An init container with restartPolicy: Always starts before the main containers, keeps running next to them for the whole life of the pod and stops after them.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.28', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.28.md' },
      { stage: 'beta', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
      { stage: 'ga', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/753-sidecar-containers',
    projects: ['istio', 'linkerd'],
  },
  {
    id: 'ephemeral-containers',
    layer: 'workloads',
    title: bi(
      'Временные контейнеры',
      'Ephemeral containers',
    ),
    summary: bi(
      'Временный контейнер добавляется в уже работающий под для отладки, например командой kubectl debug, и не перезапускается.',
      'An ephemeral container is added to a running pod for debugging, for example with kubectl debug, and is never restarted.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'beta', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'ga', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/277-ephemeral-containers',
  },
  {
    id: 'liveness-readiness-probes',
    layer: 'workloads',
    title: bi(
      'Проверки живости и готовности',
      'Liveness and readiness probes',
    ),
    summary: bi(
      'Проверка живости (liveness probe) перезапускает зависший контейнер, а проверка готовности (readiness probe) убирает под из адресов сервиса, пока он не готов принимать запросы.',
      'A liveness probe restarts a container that hangs, and a readiness probe removes a pod from the service endpoints until it is ready to take requests.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/v1beta1/types.go', note: bi(
          'В v0.2 у контейнера была только проверка живости livenessProbe; проверка готовности появилась в v0.11.',
          'In v0.2 a container had only the livenessProbe; the readiness probe appeared in v0.11.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'Обе проверки вошли в стабильный API v1.',
          'Both probes became part of the stable v1 API.',
        ) },
    ],
    tasks: ['replicas', 'rollout'],
  },
  {
    id: 'startup-probe',
    layer: 'workloads',
    title: bi(
      'Проверка запуска',
      'Startup probe',
    ),
    summary: bi(
      'Проверка запуска (startup probe) откладывает проверку живости, пока медленно стартующее приложение не запустится, и kubelet не перезапускает его раньше времени.',
      'A startup probe holds off the liveness probe until a slow-starting application is up, so the kubelet does not restart it too early.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'beta', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'ga', version: 'v1.20', source: 'https://kubernetes.io/blog/2020/12/08/kubernetes-1-20-release-announcement/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/950-liveness-probe-holdoff',
  },
  {
    id: 'horizontal-pod-autoscaler',
    layer: 'workloads',
    title: bi(
      'Горизонтальное автомасштабирование',
      'Horizontal Pod Autoscaler',
    ),
    summary: bi(
      'HorizontalPodAutoscaler меняет число копий Deployment или другого объекта по загрузке процессора или другим метрикам.',
      'A HorizontalPodAutoscaler changes the number of copies of a Deployment or another object based on CPU load or other metrics.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'HorizontalPodAutoscaler был в группе extensions/v1beta1 и включён по умолчанию с версии v1.1.1.',
          'HorizontalPodAutoscaler lived in extensions/v1beta1 and was enabled by default from v1.1.1.',
        ) },
      { stage: 'ga', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'HorizontalPodAutoscaler стал стабильным в группе autoscaling/v1.',
          'HorizontalPodAutoscaler became stable in autoscaling/v1.',
        ) },
    ],
    tasks: ['replicas'],
    projects: ['metrics-server', 'heapster', 'keda', 'prometheus'],
  },
  {
    id: 'hpa-v2',
    layer: 'workloads',
    title: bi(
      'Автомасштабирование по нескольким метрикам',
      'HPA with multiple metrics',
    ),
    summary: bi(
      'API autoscaling/v2 позволяет масштабировать по нескольким метрикам сразу, в том числе по метрикам приложения и внешним метрикам, и настраивать скорость масштабирования.',
      'The autoscaling/v2 API scales on several metrics at once, including application and external metrics, and lets you tune how fast scaling happens.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md', note: bi(
          'Версия autoscaling/v2beta1 сменила v2alpha1; она перестала обслуживаться в v1.25.',
          'The autoscaling/v2beta1 version replaced v2alpha1; it stopped being served in v1.25.',
        ) },
      { stage: 'ga', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md', note: bi(
          'Версия autoscaling/v2 стала стабильной.',
          'The autoscaling/v2 version became stable.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-autoscaling/2702-graduate-hpa-api-to-GA',
    projects: ['keda', 'prometheus', 'metrics-server'],
  },
  {
    id: 'pod-disruption-budget',
    layer: 'workloads',
    title: bi(
      'PodDisruptionBudget',
      'PodDisruptionBudget',
    ),
    summary: bi(
      'PodDisruptionBudget ограничивает, сколько подов приложения можно одновременно вытеснить при плановых работах, например при выводе узла командой kubectl drain.',
      'A PodDisruptionBudget limits how many pods of an application can be evicted at the same time during planned work, such as draining a node with kubectl drain.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/v1.3.0/pkg/apis/policy/types.go', note: bi(
          'PodDisruptionBudget появился в группе policy/v1alpha1.',
          'PodDisruptionBudget appeared in the policy/v1alpha1 group.',
        ) },
      { stage: 'beta', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md' },
      { stage: 'ga', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md', note: bi(
          'PodDisruptionBudget стал стабильным в группе policy/v1; версия policy/v1beta1 перестала обслуживаться в v1.25.',
          'PodDisruptionBudget became stable in policy/v1; policy/v1beta1 stopped being served in v1.25.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-apps/85-Graduate-PDB-to-Stable',
    tasks: ['replicas', 'scheduling'],
  },
  {
    id: 'in-place-pod-resize',
    layer: 'workloads',
    title: bi(
      'Изменение ресурсов пода на ходу',
      'In-place pod resize',
    ),
    summary: bi(
      'Запросы и лимиты процессора и памяти работающего пода можно изменить без пересоздания пода, и kubelet применяет новые значения к его контейнерам.',
      'The CPU and memory requests and limits of a running pod can be changed without recreating it, and the kubelet applies the new values to its containers.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.27', source: 'https://github.com/kubernetes/enhancements/blob/master/keps/sig-node/1287-in-place-update-pod-resources/kep.yaml' },
      { stage: 'beta', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md' },
      { stage: 'ga', version: 'v1.35', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.35.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/1287-in-place-update-pod-resources',
  },
  {
    id: 'dynamic-containers',
    layer: 'workloads',
    title: bi(
      'Добавление контейнеров в работающий под',
      'Adding containers to a running pod',
    ),
    summary: bi(
      'Через подресурс pods/dynamic в работающий под можно добавить обычный контейнер или убрать его, не пересоздавая под. Так нагрузка, которая часто запускает короткие задачи, например агент ИИ, может каждый раз использовать уже готовый под.',
      'Through the pods/dynamic subresource, a regular container can be added to a running pod or removed from it without recreating the pod. A workload that often starts short tasks, such as an AI agent, can then reuse a pod that is already running.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.38', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.38.md', note: bi(
          'Включается флагом DynamicContainers и работает только для подов Linux; право изменять pods/dynamic не входит в стандартные роли admin, edit и view.',
          'The DynamicContainers feature gate turns it on, for Linux pods only; permission to update pods/dynamic is not part of the default admin, edit and view roles.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/5972-dynamic-containers',
  },
  {
    id: 'runtime-class',
    layer: 'workloads',
    title: bi(
      'RuntimeClass',
      'RuntimeClass',
    ),
    summary: bi(
      'RuntimeClass позволяет выбрать для пода среду выполнения контейнеров, например обычные контейнеры Linux или изолированные в лёгких виртуальных машинах.',
      'RuntimeClass lets a pod choose its container runtime configuration, for example ordinary Linux containers or containers isolated in lightweight virtual machines.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'beta', version: 'v1.14', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.14.md' },
      { stage: 'ga', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/585-runtime-class',
    projects: ['containerd', 'cri-o', 'kubevirt'],
  },
  {
    id: 'service',
    layer: 'networking',
    title: bi(
      'Service',
      'Service',
    ),
    summary: bi(
      'Service даёт группе подов, отобранных по меткам, одно постоянное имя и порт, так что клиентам не нужно знать адреса отдельных подов.',
      'A Service gives a group of pods, selected by labels, one stable name and port, so clients do not need to know the addresses of individual pods.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/types.go', note: bi(
          'До версии 1.0 весь API Kubernetes был бета-версией (v1beta1–v1beta3), поэтому возможность отмечена как beta.',
          'Before v1.0 the whole Kubernetes API was a beta (v1beta1 to v1beta3), so the feature is marked beta.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['expose'],
  },
  {
    id: 'service-cluster-ip',
    layer: 'networking',
    title: bi(
      'Виртуальный IP-адрес сервиса',
      'Service virtual IP',
    ),
    summary: bi(
      'Каждому сервису выделяется собственный виртуальный IP-адрес, который kube-proxy на каждом узле перенаправляет на поды; в версии 1.0 этот адрес называется clusterIP, а раньше назывался portalIP.',
      'Every Service gets its own virtual IP address, which kube-proxy on every node forwards to the pods; in v1.0 the address is called clusterIP, earlier it was called portalIP.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.5', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.5', note: bi(
          'В заметках к v0.5 это изменение называется «Services v2»: до него сервис слушал порт на каждом узле, и два сервиса не могли занять один и тот же порт.',
          'The v0.5 notes call this change "Services v2": before it a Service listened on a port of every node, and two Services could not use the same port.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['expose'],
  },
  {
    id: 'service-external-lb-flag',
    layer: 'networking',
    title: bi(
      'Флаг createExternalLoadBalancer',
      'createExternalLoadBalancer flag',
    ),
    summary: bi(
      'Логическое поле сервиса в ранних версиях API просило облачного провайдера создать внешний балансировщик нагрузки для сервиса.',
      'A boolean field of the Service in the early API versions asked the cloud provider to create an external load balancer for the Service.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/v1beta1/types.go', note: bi(
          'До версии 1.0 весь API Kubernetes был бета-версией (v1beta1–v1beta3), поэтому возможность отмечена как beta.',
          'Before v1.0 the whole Kubernetes API was a beta (v1beta1 to v1beta3), so the feature is marked beta.',
        ) },
      { stage: 'removed', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/tree/v1.1.0/pkg/api', note: bi(
          'В API v1 этого поля нет, его место заняло поле type: LoadBalancer; последняя версия API с полем, v1beta3, исчезла из дерева в версии 1.1.',
          'The v1 API has no such field, type: LoadBalancer took its place; v1beta3, the last API version with the field, is gone from the tree in v1.1.',
        ) },
    ],
    tasks: ['expose'],
  },
  {
    id: 'service-types',
    layer: 'networking',
    title: bi(
      'Типы сервисов ClusterIP, NodePort и LoadBalancer',
      'Service types ClusterIP, NodePort and LoadBalancer',
    ),
    summary: bi(
      'Поле type говорит, как сервис доступен снаружи: только внутри кластера, через порт на каждом узле или через облачный балансировщик нагрузки.',
      'The type field says how a Service is reachable: only inside the cluster, through a port on every node, or through a cloud load balancer.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.18', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.18.0', note: bi(
          'Поле type и NodePort появились в API v1beta3 в версии 0.18.',
          'The type field and NodePort appeared in the v1beta3 API in v0.18.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    replaces: ['service-external-lb-flag'],
    tasks: ['expose'],
  },
  {
    id: 'kube-proxy-userspace',
    layer: 'networking',
    title: bi(
      'kube-proxy в режиме userspace',
      'kube-proxy userspace mode',
    ),
    summary: bi(
      'Первый режим kube-proxy принимал соединения клиента сам и пересылал их на поды через процесс в пространстве пользователя.',
      'The first kube-proxy mode accepted client connections itself and relayed them to pods through a user-space process.',
    ),
    stages: [
      { stage: 'ga', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/tree/v0.2/cmd/proxy', note: bi(
          'Сервисный прокси входит в Kubernetes с первого тега.',
          'The service proxy has been part of Kubernetes since the first tag.',
        ) },
      { stage: 'deprecated', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'removed', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md' },
    ],
  },
  {
    id: 'kube-proxy-iptables',
    layer: 'networking',
    title: bi(
      'kube-proxy в режиме iptables',
      'kube-proxy iptables mode',
    ),
    summary: bi(
      'kube-proxy пишет правила iptables, и ядро само перенаправляет пакеты на поды без участия процесса в пространстве пользователя.',
      'kube-proxy writes iptables rules, and the kernel forwards packets to pods by itself without a user-space process in the path.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.1.1', note: bi(
          'В версии 1.1 режим iptables появился как необязательный.',
          'In v1.1 the iptables mode appeared as an option.',
        ) },
      { stage: 'ga', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'С версии 1.2 kube-proxy по умолчанию работает в режиме iptables.',
          'Since v1.2 kube-proxy uses the iptables mode by default.',
        ) },
    ],
    replaces: ['kube-proxy-userspace'],
    tasks: ['expose'],
  },
  {
    id: 'kube-proxy-ipvs',
    layer: 'networking',
    title: bi(
      'kube-proxy в режиме IPVS',
      'kube-proxy IPVS mode',
    ),
    summary: bi(
      'kube-proxy настраивает балансировщик IPVS в ядре, который лучше масштабируется на тысячах сервисов, чем длинные цепочки iptables.',
      'kube-proxy configures the in-kernel IPVS load balancer, which scales to thousands of Services better than long iptables chains.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'ga', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md' },
      { stage: 'deprecated', version: 'v1.35', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.35.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/265-ipvs-based-load-balancing',
  },
  {
    id: 'kube-proxy-nftables',
    layer: 'networking',
    title: bi(
      'kube-proxy в режиме nftables',
      'kube-proxy nftables mode',
    ),
    summary: bi(
      'kube-proxy пишет правила nftables, преемника iptables в ядре Linux, и обновляет их быстрее на больших кластерах.',
      'kube-proxy writes nftables rules, the successor of iptables in the Linux kernel, and updates them faster on large clusters.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
      { stage: 'beta', version: 'v1.31', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.31.md' },
      { stage: 'ga', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md', note: bi(
          'Режимом по умолчанию по-прежнему остаётся iptables.',
          'iptables remains the default mode.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/3866-nftables-proxy',
    replaces: ['kube-proxy-ipvs'],
  },
  {
    id: 'kube-dns-addon',
    layer: 'networking',
    title: bi(
      'Внутренний DNS кластера (kube-dns)',
      'Cluster DNS (kube-dns)',
    ),
    summary: bi(
      'Дополнение кластера отвечает на DNS-запросы подов, так что к сервису можно обратиться по имени, а не по IP-адресу.',
      'A cluster add-on answers DNS queries from pods, so a Service can be reached by name instead of by IP address.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.8', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.8.0', note: bi(
          'В заметках к v0.8 это названо «Automatic internal DNS for Services»; дополнение строилось на SkyDNS.',
          'The v0.8 notes call it "Automatic internal DNS for Services"; the add-on was built on SkyDNS.',
        ) },
      { stage: 'deprecated', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md', note: bi(
          'В версии 1.18 kubeadm объявил kube-dns устаревшим, а с версии 1.21 перестал его устанавливать.',
          'In v1.18 kubeadm deprecated kube-dns, and since v1.21 it no longer installs it.',
        ) },
    ],
    tasks: ['expose'],
    projects: ['kube-dns'],
  },
  {
    id: 'coredns',
    layer: 'networking',
    title: bi(
      'CoreDNS как DNS кластера',
      'CoreDNS as cluster DNS',
    ),
    summary: bi(
      'CoreDNS заменяет kube-dns: один расширяемый сервер с подключаемыми модулями отвечает на DNS-запросы подов.',
      'CoreDNS replaces kube-dns: one extensible server with plugins answers DNS queries from pods.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'beta', version: 'v1.10', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.10.md' },
      { stage: 'ga', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md', note: bi(
          'В версии 1.11 kubeadm стал ставить CoreDNS по умолчанию вместо kube-dns.',
          'In v1.11 kubeadm started to install CoreDNS by default instead of kube-dns.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/427-coredns',
    replaces: ['kube-dns-addon'],
    tasks: ['expose'],
    projects: ['coredns'],
  },
  {
    id: 'ingress',
    layer: 'networking',
    title: bi(
      'Ingress',
      'Ingress',
    ),
    summary: bi(
      'Объект Ingress описывает маршрутизацию HTTP и HTTPS по имени хоста и пути к разным сервисам через один входной адрес.',
      'An Ingress object describes HTTP and HTTPS routing by host name and path to different Services behind one entry address.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.1', source: 'https://kubernetes.io/blog/2015/11/kubernetes-1-1-performance-upgrades-improved-tooling-and-a-growing-community/', note: bi(
          'Ingress появился в группе extensions/v1beta1; с версии 1.14 он есть и в networking.k8s.io/v1beta1.',
          'Ingress appeared in the extensions/v1beta1 group; since v1.14 it is also served as networking.k8s.io/v1beta1.',
        ) },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md', note: bi(
          'Ingress перешёл в networking.k8s.io/v1, а бета-версии API перестали обслуживаться в версии 1.22.',
          'Ingress moved to networking.k8s.io/v1, and the beta API versions stopped being served in v1.22.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/1453-ingress-api',
    tasks: ['expose'],
  },
  {
    id: 'ingress-class',
    layer: 'networking',
    title: bi(
      'IngressClass',
      'IngressClass',
    ),
    summary: bi(
      'Объект IngressClass говорит, какой контроллер обслуживает Ingress, и заменяет аннотацию kubernetes.io/ingress.class.',
      'An IngressClass object says which controller serves an Ingress and replaces the kubernetes.io/ingress.class annotation.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
    ],
    tasks: ['expose'],
  },
  {
    id: 'network-policy',
    layer: 'networking',
    title: bi(
      'NetworkPolicy',
      'NetworkPolicy',
    ),
    summary: bi(
      'NetworkPolicy разрешает подам принимать и отправлять трафик только тем подам и адресам, которые перечислены в политике; соблюдает её сетевой плагин.',
      'A NetworkPolicy lets pods send and receive traffic only to and from the pods and addresses it lists; the network plugin enforces it.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md' },
      { stage: 'ga', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md', note: bi(
          'CHANGELOG-1.7 называет переход в networking.k8s.io/v1 выходом в GA, а руководство по устаревшим API пишет, что этот API доступен с версии 1.8.',
          'CHANGELOG-1.7 calls the move to networking.k8s.io/v1 the GA promotion, while the deprecation guide says this API is available since v1.8.',
        ) },
    ],
    projects: ['calico', 'cilium', 'weave-net'],
  },
  {
    id: 'endpoints',
    layer: 'networking',
    title: bi(
      'Endpoints',
      'Endpoints',
    ),
    summary: bi(
      'Объект Endpoints хранит список адресов подов, которые сейчас обслуживают сервис; kube-proxy читал из него, куда пересылать трафик.',
      'An Endpoints object holds the list of pod addresses that currently serve a Service; kube-proxy read it to know where to forward traffic.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/types.go', note: bi(
          'До версии 1.0 весь API Kubernetes был бета-версией (v1beta1–v1beta3), поэтому возможность отмечена как beta.',
          'Before v1.0 the whole Kubernetes API was a beta (v1beta1 to v1beta3), so the feature is marked beta.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
      { stage: 'deprecated', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md', note: bi(
          'API объявлен устаревшим, но удалять его не планируют.',
          'The API is deprecated but is not planned for removal.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/4974-deprecate-endpoints',
    tasks: ['expose'],
  },
  {
    id: 'endpoint-slices',
    layer: 'networking',
    title: bi(
      'EndpointSlice',
      'EndpointSlice',
    ),
    summary: bi(
      'EndpointSlice делит список адресов сервиса на небольшие части, поэтому изменение одного пода не заставляет пересылать на все узлы весь список.',
      'EndpointSlice splits the address list of a Service into small parts, so a change of one pod does not send the whole list to every node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'beta', version: 'v1.17', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.17.md' },
      { stage: 'ga', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/0752-endpointslices',
    replaces: ['endpoints'],
    tasks: ['expose'],
  },
  {
    id: 'dual-stack',
    layer: 'networking',
    title: bi(
      'Двойной стек IPv4 и IPv6',
      'IPv4/IPv6 dual stack',
    ),
    summary: bi(
      'Поды и сервисы получают одновременно адрес IPv4 и адрес IPv6.',
      'Pods and Services get an IPv4 and an IPv6 address at the same time.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://kubernetes.io/blog/2019/09/18/kubernetes-1-16-release-announcement/', note: bi(
          'В версии 1.20 альфа-API двойного стека переработали с несовместимыми изменениями.',
          'In v1.20 the alpha dual-stack API was reworked with incompatible changes.',
        ) },
      { stage: 'beta', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'ga', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/563-dual-stack',
  },
  {
    id: 'topology-aware-routing',
    layer: 'networking',
    title: bi(
      'Маршрутизация с учётом топологии',
      'Topology-aware routing',
    ),
    summary: bi(
      'kube-proxy предпочитает поды в той же зоне, что и клиент, и так сокращает задержку и плату за трафик между зонами; с версии 1.30 предпочтение задаётся полем trafficDistribution сервиса.',
      'kube-proxy prefers pods in the same zone as the client, which cuts latency and the cost of cross-zone traffic; since v1.30 the preference is set with the trafficDistribution field of the Service.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'beta', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'ga', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md', note: bi(
          'В версии 1.33 в GA вышли и поле hints у EndpointSlice, и поле trafficDistribution у сервиса.',
          'In v1.33 both the EndpointSlice hints field and the Service trafficDistribution field became GA.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/2433-topology-aware-hints',
  },
  {
    id: 'service-internal-traffic-policy',
    layer: 'networking',
    title: bi(
      'internalTrafficPolicy сервиса',
      'Service internalTrafficPolicy',
    ),
    summary: bi(
      'Поле internalTrafficPolicy: Local заставляет трафик изнутри кластера идти только к подам на том же узле.',
      'The field internalTrafficPolicy: Local keeps in-cluster traffic on pods of the same node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.21', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/2086-service-internal-traffic-policy' },
      { stage: 'beta', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'ga', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/2086-service-internal-traffic-policy',
  },
  {
    id: 'gateway-api',
    layer: 'networking',
    title: bi(
      'Gateway API',
      'Gateway API',
    ),
    summary: bi(
      'Набор CRD Gateway, HTTPRoute и других маршрутов разделяет обязанности администратора кластера и разработчика приложения и описывает маршрутизацию подробнее, чем Ingress.',
      'The Gateway, HTTPRoute and other route CRDs split the duties of the cluster operator and the application developer and describe routing in more detail than Ingress.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.24', source: 'https://kubernetes.io/blog/2022/07/13/gateway-api-graduates-to-beta/', note: bi(
          'Gateway API v0.5.0 вышел 13 июля 2022 года. Gateway API выпускается отдельно от Kubernetes и ставится как набор CRD; поэтому за версию стадии взята минорная версия Kubernetes, актуальная в день выпуска Gateway API.',
          'Gateway API v0.5.0 was released on 13 July 2022. Gateway API ships separately from Kubernetes and is installed as a set of CRDs; so the stage version is the Kubernetes minor version that was current on the Gateway API release day.',
        ) },
      { stage: 'ga', version: 'v1.28', source: 'https://kubernetes.io/blog/2023/10/31/gateway-api-ga/', note: bi(
          'Gateway API v1.0 вышел 31 октября 2023 года. Gateway API выпускается отдельно от Kubernetes и ставится как набор CRD; поэтому за версию стадии взята минорная версия Kubernetes, актуальная в день выпуска Gateway API.',
          'Gateway API v1.0 was released on 31 October 2023. Gateway API ships separately from Kubernetes and is installed as a set of CRDs; so the stage version is the Kubernetes minor version that was current on the Gateway API release day.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-network/2829-gateway-api-to-k8s-io',
    tasks: ['expose'],
    projects: ['gateway-api', 'envoy', 'istio', 'cilium'],
  },
  {
    id: 'host-path-volume',
    layer: 'storage',
    title: bi(
      'Том hostPath',
      'hostPath volume',
    ),
    summary: bi(
      'Том hostPath монтирует в под каталог с диска узла, поэтому данные переживают перезапуск пода, но остаются на этом узле.',
      'A hostPath volume mounts a directory from the node disk into the pod, so the data survives a pod restart but stays on that node.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/v1beta1/types.go', note: bi(
          'В v1beta1 том назывался hostDir; в API v1beta3 с версии 0.9 он называется hostPath.',
          'In v1beta1 the volume was called hostDir; the v1beta3 API calls it hostPath since v0.9.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['stateful'],
  },
  {
    id: 'empty-dir',
    layer: 'storage',
    title: bi(
      'Том emptyDir',
      'emptyDir volume',
    ),
    summary: bi(
      'Том emptyDir создаётся пустым при запуске пода, доступен всем его контейнерам и удаляется вместе с подом.',
      'An emptyDir volume is created empty when the pod starts, is shared by all its containers and is deleted together with the pod.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/types.go', note: bi(
          'До версии 1.0 весь API Kubernetes был бета-версией (v1beta1–v1beta3), поэтому возможность отмечена как beta.',
          'Before v1.0 the whole Kubernetes API was a beta (v1beta1 to v1beta3), so the feature is marked beta.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['stateful'],
  },
  {
    id: 'persistent-volumes',
    layer: 'storage',
    title: bi(
      'PersistentVolume и PersistentVolumeClaim',
      'PersistentVolume and PersistentVolumeClaim',
    ),
    summary: bi(
      'Администратор описывает диск объектом PersistentVolume, приложение просит место объектом PersistentVolumeClaim, и Kubernetes связывает заявку с подходящим диском.',
      'An administrator describes a disk as a PersistentVolume, an application asks for space with a PersistentVolumeClaim, and Kubernetes binds the claim to a suitable disk.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.15', source: 'https://github.com/kubernetes/kubernetes/blob/v0.15.0/pkg/master/master.go', note: bi(
          'В версии 0.15 API-сервер начал обслуживать оба объекта, а контроллер, связывающий заявки с дисками, вошёл в версию 0.16.',
          'In v0.15 the apiserver started to serve both objects, and the controller that binds claims to disks arrived in v0.16.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['stateful'],
    projects: ['rook', 'longhorn'],
  },
  {
    id: 'storage-class',
    layer: 'storage',
    title: bi(
      'StorageClass',
      'StorageClass',
    ),
    summary: bi(
      'StorageClass описывает вид хранилища и программу, которая выделяет диски, так что заявка может просить «быстрый диск», не зная, где он находится.',
      'A StorageClass describes a kind of storage and the provisioner that creates disks, so a claim can ask for a "fast disk" without knowing where it lives.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md' },
      { stage: 'ga', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
    ],
    tasks: ['stateful'],
    projects: ['rook', 'longhorn'],
  },
  {
    id: 'dynamic-provisioning',
    layer: 'storage',
    title: bi(
      'Динамическое выделение томов',
      'Dynamic volume provisioning',
    ),
    summary: bi(
      'Когда приходит заявка PersistentVolumeClaim без готового диска, Kubernetes сам создаёт диск у провайдера хранилища и связывает его с заявкой.',
      'When a PersistentVolumeClaim arrives and no disk is ready, Kubernetes creates a disk at the storage provider by itself and binds it to the claim.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md' },
      { stage: 'beta', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md' },
      { stage: 'ga', version: 'v1.6', source: 'https://kubernetes.io/blog/2017/03/kubernetes-1-6-multi-user-multi-workloads-at-scale/' },
    ],
    tasks: ['stateful'],
    projects: ['rook', 'longhorn'],
  },
  {
    id: 'volume-expansion',
    layer: 'storage',
    title: bi(
      'Расширение томов',
      'Volume expansion',
    ),
    summary: bi(
      'Размер выданного тома можно увеличить, изменив запрос в PersistentVolumeClaim, без пересоздания тома.',
      'A provisioned volume can be grown by raising the request in its PersistentVolumeClaim, without recreating the volume.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md' },
      { stage: 'ga', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/284-enable-volume-expansion',
    tasks: ['stateful'],
  },
  {
    id: 'flexvolume',
    layer: 'storage',
    title: bi(
      'FlexVolume',
      'FlexVolume',
    ),
    summary: bi(
      'FlexVolume позволял подключать хранилище внешним исполняемым файлом на каждом узле, не меняя код Kubernetes.',
      'FlexVolume let a vendor attach storage with an external executable on every node, without changing Kubernetes code.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md' },
      { stage: 'deprecated', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
    ],
  },
  {
    id: 'csi',
    layer: 'storage',
    title: bi(
      'Container Storage Interface (CSI)',
      'Container Storage Interface (CSI)',
    ),
    summary: bi(
      'CSI задаёт общий интерфейс драйверов хранилища: производитель выпускает драйвер, который ставится в кластер как обычные поды, и Kubernetes не нужно знать про его систему хранения.',
      'CSI is a common interface for storage drivers: a vendor ships a driver that is deployed in the cluster as ordinary pods, and Kubernetes does not need to know about its storage system.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'beta', version: 'v1.10', source: 'https://kubernetes.io/blog/2018/03/26/kubernetes-1.10-stabilizing-storage-security-networking/' },
      { stage: 'ga', version: 'v1.13', source: 'https://kubernetes.io/blog/2018/12/03/kubernetes-1-13-release-announcement/' },
    ],
    replaces: ['flexvolume'],
    tasks: ['stateful'],
    projects: ['rook', 'longhorn'],
  },
  {
    id: 'in-tree-volume-plugins',
    layer: 'storage',
    title: bi(
      'Встроенные облачные тома',
      'In-tree cloud volume plugins',
    ),
    summary: bi(
      'Драйверы дисков облаков (GCE PD, AWS EBS, Azure Disk, Cinder, vSphere) были вкомпилированы в Kubernetes, и каждое изменение драйвера ждало новой версии Kubernetes.',
      'Drivers for cloud disks (GCE PD, AWS EBS, Azure Disk, Cinder, vSphere) were compiled into Kubernetes, and every driver change had to wait for a new Kubernetes release.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.4', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.4', note: bi(
          'Тома GCE PD вошли в версию 0.4; остальные облачные тома добавлялись позже.',
          'GCE PD volumes arrived in v0.4; the other cloud volumes were added later.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
      { stage: 'deprecated', version: 'v1.17', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.17.md', note: bi(
          'В версии 1.17 устаревшими объявлены драйверы GCE PD и AWS EBS, остальные — в следующих версиях.',
          'v1.17 deprecated the GCE PD and AWS EBS plugins; the others followed in later releases.',
        ) },
      { stage: 'removed', version: 'v1.30', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.30.md', note: bi(
          'Последним из облачных драйверов в версии 1.30 удалён vSphere. Удаление шло по одному драйверу: Cinder и GlusterFS ушли в 1.26, AWS EBS и Azure Disk — в 1.27, Azure File и GCE PD — в 1.28, а необлачный CephFS — в 1.31.',
          'vSphere was the last cloud driver to go, in v1.30. The removal went driver by driver: Cinder and GlusterFS went in 1.26, AWS EBS and Azure Disk in 1.27, Azure File and GCE PD in 1.28, and the non-cloud CephFS in 1.31.',
        ) },
    ],
    tasks: ['stateful'],
  },
  {
    id: 'csi-migration',
    layer: 'storage',
    title: bi(
      'Перевод встроенных томов на CSI',
      'CSI migration',
    ),
    summary: bi(
      'Kubernetes перенаправляет операции со старыми встроенными томами в драйвер CSI, так что существующие манифесты продолжают работать после удаления встроенного кода.',
      'Kubernetes redirects operations on the old in-tree volumes to a CSI driver, so existing manifests keep working after the in-tree code is removed.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.14', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/625-csi-migration' },
      { stage: 'beta', version: 'v1.17', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.17.md' },
      { stage: 'ga', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/625-csi-migration',
    replaces: ['in-tree-volume-plugins'],
    tasks: ['stateful'],
  },
  {
    id: 'volume-snapshots',
    layer: 'storage',
    title: bi(
      'Снимки томов',
      'Volume snapshots',
    ),
    summary: bi(
      'Объект VolumeSnapshot просит драйвер CSI сделать снимок тома, из которого потом можно создать новый том.',
      'A VolumeSnapshot object asks the CSI driver to take a snapshot of a volume, from which a new volume can be created later.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'beta', version: 'v1.17', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.17.md' },
      { stage: 'ga', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/177-volume-snapshot',
    tasks: ['stateful'],
    projects: ['velero', 'rook', 'longhorn'],
  },
  {
    id: 'volume-cloning',
    layer: 'storage',
    title: bi(
      'Клонирование томов',
      'Volume cloning',
    ),
    summary: bi(
      'Новая заявка PersistentVolumeClaim может указать существующую заявку как источник данных, и драйвер CSI создаст копию тома.',
      'A new PersistentVolumeClaim can name an existing claim as its data source, and the CSI driver creates a copy of the volume.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.15', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.15.md' },
      { stage: 'beta', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'ga', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/989-extend-datasource',
    tasks: ['stateful'],
  },
  {
    id: 'local-persistent-volumes',
    layer: 'storage',
    title: bi(
      'Локальные постоянные тома',
      'Local persistent volumes',
    ),
    summary: bi(
      'Диск, подключённый к конкретному узлу, оформляется как PersistentVolume, и скедулер ставит под на тот узел, где лежит его диск.',
      'A disk attached to a particular node is published as a PersistentVolume, and the scheduler places the pod on the node that holds its disk.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'beta', version: 'v1.10', source: 'https://kubernetes.io/blog/2018/03/26/kubernetes-1.10-stabilizing-storage-security-networking/' },
      { stage: 'ga', version: 'v1.14', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.14.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/121-local-persistent-volumes',
    tasks: ['stateful'],
  },
  {
    id: 'raw-block-volumes',
    layer: 'storage',
    title: bi(
      'Блочные тома без файловой системы',
      'Raw block volumes',
    ),
    summary: bi(
      'Под получает том как блочное устройство без файловой системы, что нужно базам данных и программно-определяемым хранилищам.',
      'A pod gets a volume as a block device without a file system, which databases and software-defined storage need.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'beta', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
      { stage: 'ga', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/351-raw-block-support',
    tasks: ['stateful'],
    projects: ['rook', 'kubevirt'],
  },
  {
    id: 'generic-ephemeral-volumes',
    layer: 'storage',
    title: bi(
      'Универсальные временные тома',
      'Generic ephemeral volumes',
    ),
    summary: bi(
      'Под объявляет шаблон заявки прямо в своём описании, и том создаётся вместе с подом и удаляется вместе с ним, но может приходить от любого драйвера хранилища.',
      'A pod declares a claim template in its own spec, and the volume is created and deleted together with the pod, but it can come from any storage driver.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
      { stage: 'beta', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'ga', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/1698-generic-ephemeral-volumes',
  },
  {
    id: 'read-write-once-pod',
    layer: 'storage',
    title: bi(
      'Режим доступа ReadWriteOncePod',
      'ReadWriteOncePod access mode',
    ),
    summary: bi(
      'Режим доступа ReadWriteOncePod гарантирует, что том смонтирован на запись только одним подом во всём кластере.',
      'The ReadWriteOncePod access mode guarantees that only one pod in the whole cluster mounts the volume for writing.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'beta', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
      { stage: 'ga', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/2485-read-write-once-pod-pv-access-mode',
    tasks: ['stateful'],
  },
  {
    id: 'config-map',
    layer: 'storage',
    title: bi(
      'ConfigMap',
      'ConfigMap',
    ),
    summary: bi(
      'ConfigMap хранит настройки приложения отдельным объектом API, и под получает их как переменные окружения или файлы, так что образ не нужно пересобирать ради новой настройки.',
      'A ConfigMap stores application settings as a separate API object, and the pod receives them as environment variables or files, so the image does not have to be rebuilt for a new setting.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'ConfigMap вошёл сразу в основную группу API v1; в той же версии появилась команда kubectl create configmap.',
          'ConfigMap went straight into the core v1 API group; the kubectl create configmap command appeared in the same release.',
        ) },
    ],
    tasks: ['config'],
  },
  {
    id: 'secret',
    layer: 'storage',
    title: bi(
      'Secret',
      'Secret',
    ),
    summary: bi(
      'Secret хранит пароли, ключи и токены отдельно от описания пода, и под получает их как файлы или переменные окружения.',
      'A Secret keeps passwords, keys and tokens apart from the pod spec, and the pod receives them as files or environment variables.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.12', source: 'https://github.com/kubernetes/kubernetes/blob/v0.12.0/pkg/master/master.go', note: bi(
          'Заметки к v0.11 уже упоминают Secret, но в дереве тега v0.11.0 этого типа ещё нет; API-сервер начал обслуживать secrets в версии 0.12.',
          'The v0.11 notes already mention Secret, but the v0.11.0 tag tree has no such type yet; the apiserver started to serve secrets in v0.12.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['config'],
  },
  {
    id: 'immutable-configmap-secret',
    layer: 'storage',
    title: bi(
      'Неизменяемые ConfigMap и Secret',
      'Immutable ConfigMaps and Secrets',
    ),
    summary: bi(
      'Поле immutable запрещает менять содержимое ConfigMap или Secret, так что случайная правка не сломает работающие поды, а kubelet перестаёт следить за этими объектами.',
      'The immutable field forbids changes to the contents of a ConfigMap or Secret, so an accidental edit cannot break running pods, and the kubelet stops watching these objects.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'beta', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
      { stage: 'ga', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/1412-immutable-secrets-and-configmaps',
    tasks: ['config'],
  },
  {
    id: 'volume-populators',
    layer: 'storage',
    title: bi(
      'Наполнители томов',
      'Volume populators',
    ),
    summary: bi(
      'Заявка PersistentVolumeClaim может указать источником данных любой объект, например резервную копию, и отдельный контроллер заполнит новый том из него.',
      'A PersistentVolumeClaim can name any object, for example a backup, as its data source, and a separate controller fills the new volume from it.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'beta', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
      { stage: 'ga', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-storage/1495-volume-populators',
    projects: ['velero'],
  },
  {
    id: 'image-volume',
    layer: 'storage',
    title: bi(
      'Том из образа OCI',
      'OCI image volume',
    ),
    summary: bi(
      'Под монтирует содержимое образа или артефакта OCI как том только для чтения, например модель или набор данных.',
      'A pod mounts the contents of an OCI image or artifact as a read-only volume, for example a model or a data set.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.31', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.31.md' },
      { stage: 'beta', version: 'v1.33', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.33.md', note: bi(
          'С версии 1.35 бета включена по умолчанию.',
          'Since v1.35 the beta is enabled by default.',
        ) },
      { stage: 'ga', version: 'v1.36', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.36.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/4639-oci-volume-source',
    projects: ['harbor'],
  },
  {
    id: 'abac',
    layer: 'security',
    title: bi(
      'Авторизация ABAC',
      'ABAC authorization',
    ),
    summary: bi(
      'Режим ABAC разрешает или запрещает запросы к API по правилам из файла политик, который читает API-сервер при запуске.',
      'The ABAC mode allows or denies API requests by rules from a policy file that the apiserver reads at startup.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.5', source: 'https://github.com/kubernetes/kubernetes/blob/v0.5/cmd/kube-apiserver/apiserver.go', note: bi(
          'В версии 0.5 у API-сервера появился флаг --authorization_mode со значением ABAC; по умолчанию стоял режим AlwaysAllow.',
          'In v0.5 the apiserver got the --authorization_mode flag with the ABAC value; the default mode was AlwaysAllow.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0' },
    ],
    tasks: ['access'],
  },
  {
    id: 'rbac',
    layer: 'security',
    title: bi(
      'Авторизация RBAC',
      'RBAC authorization',
    ),
    summary: bi(
      'Role и ClusterRole перечисляют разрешённые действия, а RoleBinding выдаёт их пользователю, группе или сервисному аккаунту; правила хранятся в API и меняются без перезапуска API-сервера.',
      'Role and ClusterRole list allowed actions, and a RoleBinding grants them to a user, group or service account; the rules live in the API and change without restarting the apiserver.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md' },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'ga', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
    ],
    replaces: ['abac'],
    tasks: ['access'],
  },
  {
    id: 'service-accounts',
    layer: 'security',
    title: bi(
      'Сервисные аккаунты',
      'Service accounts',
    ),
    summary: bi(
      'ServiceAccount служит учётной записью программы внутри кластера: под получает её токен и с ним обращается к API.',
      'A ServiceAccount is an identity for a program inside the cluster: the pod receives its token and uses it to call the API.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.18', source: 'https://github.com/kubernetes/kubernetes/blob/v0.18.0/pkg/master/master.go', note: bi(
          'Токены сервисных аккаунтов хранились в объектах Secret, которые контроллер создавал сам.',
          'Service account tokens were stored in Secret objects that a controller created automatically.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['access'],
  },
  {
    id: 'token-request-api',
    layer: 'security',
    title: bi(
      'TokenRequest API',
      'TokenRequest API',
    ),
    summary: bi(
      'TokenRequest выдаёт сервисному аккаунту короткоживущий токен с указанной аудиторией, который не хранится в объекте Secret.',
      'TokenRequest issues a short-lived token with a given audience for a service account, and the token is not stored in a Secret object.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.10', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.10.md' },
      { stage: 'beta', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'ga', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
    ],
    tasks: ['access'],
  },
  {
    id: 'bound-service-account-tokens',
    layer: 'security',
    title: bi(
      'Привязанные токены сервисных аккаунтов',
      'Bound service account tokens',
    ),
    summary: bi(
      'kubelet монтирует в под токен, который привязан к этому поду, истекает и обновляется сам, вместо вечного токена из Secret.',
      'The kubelet mounts a token bound to this pod, which expires and is refreshed automatically, instead of an everlasting token from a Secret.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
      { stage: 'beta', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'ga', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-auth/1205-bound-service-account-tokens',
    tasks: ['access'],
  },
  {
    id: 'legacy-sa-token-reduction',
    layer: 'security',
    title: bi(
      'Отказ от токенов сервисных аккаунтов в Secret',
      'No more Secret-based service account tokens',
    ),
    summary: bi(
      'Kubernetes перестаёт создавать для каждого сервисного аккаунта Secret с вечным токеном; токены выдаются только через TokenRequest.',
      'Kubernetes stops creating a Secret with an everlasting token for every service account; tokens are issued only through TokenRequest.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md', note: bi(
          'В версии 1.24 бета включена по умолчанию.',
          'In v1.24 the beta is enabled by default.',
        ) },
      { stage: 'ga', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md', note: bi(
          'Удаление старых неиспользуемых токенов из Secret вышло в GA позднее, в версии 1.30.',
          'Clean-up of old unused Secret-based tokens became GA later, in v1.30.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-auth/2799-reduction-of-secret-based-service-account-token',
    tasks: ['access'],
  },
  {
    id: 'kubelet-allow-privileged',
    layer: 'security',
    title: bi(
      'Флаг kubelet --allow-privileged',
      'kubelet --allow-privileged flag',
    ),
    summary: bi(
      'Флаг kubelet разрешал или запрещал на узле привилегированные контейнеры; по умолчанию он их запрещал.',
      'A kubelet flag allowed or refused privileged containers on the node; by default it refused them.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.3', source: 'https://github.com/kubernetes/kubernetes/blob/v0.3/cmd/kubelet/kubelet.go', note: bi(
          'До версии 1.0 весь API Kubernetes был бета-версией (v1beta1–v1beta3), поэтому возможность отмечена как beta.',
          'Before v1.0 the whole Kubernetes API was a beta (v1beta1 to v1beta3), so the feature is marked beta.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0' },
      { stage: 'deprecated', version: 'v1.10', source: 'https://github.com/kubernetes/kubernetes/blob/v1.10.0/cmd/kubelet/app/options/options.go', note: bi(
          'В версии 1.10 флаг объявлен устаревшим, а в 1.11 он стал по умолчанию разрешать привилегированные контейнеры, чтобы ограничения переехали в PodSecurityPolicy.',
          'v1.10 deprecated the flag, and in v1.11 it started to allow privileged containers by default, so that restrictions could move to PodSecurityPolicy.',
        ) },
      { stage: 'removed', version: 'v1.15', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.15.md' },
    ],
    tasks: ['admission'],
  },
  {
    id: 'security-context',
    layer: 'security',
    title: bi(
      'securityContext пода и контейнера',
      'Pod and container securityContext',
    ),
    summary: bi(
      'Поле securityContext задаёт, от какого пользователя работает контейнер, какие возможности ядра у него есть и привилегирован ли он.',
      'The securityContext field sets which user a container runs as, which kernel capabilities it has and whether it is privileged.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.3', source: 'https://github.com/kubernetes/kubernetes/blob/v0.3/pkg/api/types.go', note: bi(
          'В версии 0.3 у контейнера появилось поле privileged, а структура SecurityContext — в версии 0.17.',
          'In v0.3 the container got the privileged field, and the SecurityContext structure came in v0.17.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v1.0.0', note: bi(
          'С версией 1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['admission'],
  },
  {
    id: 'security-context-deny',
    layer: 'security',
    title: bi(
      'Admission-плагин SecurityContextDeny',
      'SecurityContextDeny admission plugin',
    ),
    summary: bi(
      'Admission-плагин отклонял поды, которые задают в securityContext повышенные права, и был единственным встроенным запретом до PodSecurityPolicy.',
      'An admission plugin rejected pods that request elevated rights in securityContext and was the only built-in ban before PodSecurityPolicy.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.17', source: 'https://github.com/kubernetes/kubernetes/tree/v0.17.0/plugin/pkg/admission/securitycontext', note: bi(
          'До версии 1.0 весь API Kubernetes был бета-версией (v1beta1–v1beta3), поэтому возможность отмечена как beta.',
          'Before v1.0 the whole Kubernetes API was a beta (v1beta1 to v1beta3), so the feature is marked beta.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/tree/v1.0.0/plugin/pkg/admission/securitycontext/scdeny' },
      { stage: 'deprecated', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
      { stage: 'removed', version: 'v1.30', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.30.md' },
    ],
    tasks: ['admission'],
  },
  {
    id: 'pod-security-policy',
    layer: 'security',
    title: bi(
      'PodSecurityPolicy',
      'PodSecurityPolicy',
    ),
    summary: bi(
      'Кластерный объект PodSecurityPolicy перечислял, что поду разрешено (привилегии, тома, пользователь), а admission-плагин проверял каждый под по доступным ему политикам.',
      'A cluster-wide PodSecurityPolicy object listed what a pod may do (privileges, volumes, user), and an admission plugin checked every pod against the policies available to it.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md' },
      { stage: 'deprecated', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
      { stage: 'removed', version: 'v1.25', source: 'https://kubernetes.io/docs/reference/using-api/deprecation-guide/' },
    ],
    replaces: ['security-context-deny'],
    tasks: ['admission'],
  },
  {
    id: 'pod-security-admission',
    layer: 'security',
    title: bi(
      'Pod Security Admission',
      'Pod Security Admission',
    ),
    summary: bi(
      'Встроенный admission-контроллер проверяет поды по одному из трёх уровней стандартов безопасности, выбранному меткой пространства имён.',
      'A built-in admission controller checks pods against one of three Pod Security Standards levels, chosen with a namespace label.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'beta', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'ga', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-auth/2579-psp-replacement',
    replaces: ['pod-security-policy', 'security-context-deny'],
    tasks: ['admission'],
    projects: ['kyverno', 'opa-gatekeeper'],
  },
  {
    id: 'validating-admission-policy',
    layer: 'security',
    title: bi(
      'ValidatingAdmissionPolicy',
      'ValidatingAdmissionPolicy',
    ),
    summary: bi(
      'Правила проверки объектов пишутся выражениями CEL прямо в API и выполняются внутри API-сервера, без отдельного вебхука.',
      'Validation rules for objects are written as CEL expressions right in the API and run inside the apiserver, without a separate webhook.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md' },
      { stage: 'beta', version: 'v1.28', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.28.md' },
      { stage: 'ga', version: 'v1.30', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.30.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/3488-cel-admission-control',
    tasks: ['admission'],
    projects: ['kyverno', 'opa-gatekeeper'],
  },
  {
    id: 'mutating-admission-policy',
    layer: 'security',
    title: bi(
      'MutatingAdmissionPolicy',
      'MutatingAdmissionPolicy',
    ),
    summary: bi(
      'Изменения объектов при создании описываются выражениями CEL в API и применяются внутри API-сервера, без мутирующего вебхука.',
      'Changes to objects on creation are described as CEL expressions in the API and applied inside the apiserver, without a mutating webhook.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.32', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.32.md' },
      { stage: 'beta', version: 'v1.34', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.34.md' },
      { stage: 'ga', version: 'v1.36', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.36.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/3962-mutating-admission-policies',
    tasks: ['admission'],
    projects: ['kyverno'],
  },
  {
    id: 'seccomp',
    layer: 'security',
    title: bi(
      'Профили seccomp',
      'seccomp profiles',
    ),
    summary: bi(
      'Профиль seccomp ограничивает набор системных вызовов, которые может сделать контейнер.',
      'A seccomp profile restricts the set of system calls a container can make.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md', note: bi(
          'Сначала профиль задавался аннотациями пода.',
          'At first the profile was set with pod annotations.',
        ) },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md', note: bi(
          'В версии 1.19 появилось поле seccompProfile в securityContext.',
          'v1.19 added the seccompProfile field to securityContext.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/135-seccomp',
    tasks: ['admission'],
  },
  {
    id: 'apparmor',
    layer: 'security',
    title: bi(
      'Профили AppArmor',
      'AppArmor profiles',
    ),
    summary: bi(
      'Профиль AppArmor ограничивает, к каким файлам, сетям и возможностям ядра обращается контейнер.',
      'An AppArmor profile restricts which files, networks and kernel capabilities a container can access.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md', note: bi(
          'Профиль задавался аннотациями, а поля в securityContext появились в версии 1.30.',
          'The profile was set with annotations; the securityContext fields arrived in v1.30.',
        ) },
      { stage: 'ga', version: 'v1.31', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.31.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/24-apparmor',
    tasks: ['admission'],
  },
  {
    id: 'encryption-at-rest',
    layer: 'security',
    title: bi(
      'Шифрование данных в etcd',
      'Encryption at rest',
    ),
    summary: bi(
      'API-сервер шифрует Secret и другие выбранные ресурсы перед записью в etcd, так что копия базы etcd не раскрывает их содержимое.',
      'The apiserver encrypts Secrets and other chosen resources before writing them to etcd, so a copy of the etcd database does not reveal their contents.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'beta', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
    ],
    tasks: ['config'],
    projects: ['etcd'],
  },
  {
    id: 'kms-v2',
    layer: 'security',
    title: bi(
      'Шифрование через KMS v2',
      'KMS v2 encryption',
    ),
    summary: bi(
      'API-сервер получает ключи шифрования от внешней системы управления ключами по второй версии протокола KMS, которая быстрее и удобнее для смены ключей.',
      'The apiserver gets encryption keys from an external key management system over version 2 of the KMS protocol, which is faster and makes key rotation easier.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
      { stage: 'beta', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
      { stage: 'ga', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-auth/3299-kms-v2-improvements',
  },
  {
    id: 'node-authorizer',
    layer: 'security',
    title: bi(
      'Авторизация узлов',
      'Node authorizer',
    ),
    summary: bi(
      'Режим авторизации Node и admission-плагин NodeRestriction разрешают kubelet читать и менять только объекты своего узла и его подов.',
      'The Node authorization mode and the NodeRestriction admission plugin let a kubelet read and change only the objects of its own node and its pods.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
    ],
    tasks: ['access'],
  },
  {
    id: 'certificates-api',
    layer: 'security',
    title: bi(
      'API выпуска сертификатов',
      'Certificates API',
    ),
    summary: bi(
      'Объект CertificateSigningRequest позволяет попросить у кластера подписанный сертификат, например для kubelet нового узла.',
      'A CertificateSigningRequest object asks the cluster for a signed certificate, for example for the kubelet of a new node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.4', source: 'https://kubernetes.io/blog/2016/09/kubernetes-1-4-making-it-easy-to-run-on-kuberentes-anywhere/', note: bi(
          'Запись о выпуске 1.4 называет его новым API сертификатов, а CHANGELOG-1.6 говорит о переходе из alpha в beta.',
          'The 1.4 release post calls it the new certificates API, and CHANGELOG-1.6 describes its move from alpha to beta.',
        ) },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
    ],
    tasks: ['access'],
  },
  {
    id: 'user-namespaces',
    layer: 'security',
    title: bi(
      'Пространства имён пользователей в подах',
      'User namespaces in pods',
    ),
    summary: bi(
      'Процессы контейнера работают от root внутри своего пространства имён пользователей, но на узле это непривилегированный пользователь.',
      'Container processes run as root inside their own user namespace, but on the node they map to an unprivileged user.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
      { stage: 'beta', version: 'v1.30', source: 'https://kubernetes.io/blog/2024/04/22/userns-beta/', note: bi(
          'Бета включена по умолчанию с версии 1.33.',
          'The beta is enabled by default since v1.33.',
        ) },
      { stage: 'ga', version: 'v1.36', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.36.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/127-user-namespaces',
    tasks: ['admission'],
  },
  {
    id: 'structured-authentication-config',
    layer: 'security',
    title: bi(
      'Структурированная настройка аутентификации',
      'Structured authentication configuration',
    ),
    summary: bi(
      'Файл AuthenticationConfiguration задаёт несколько поставщиков JWT и OIDC с правилами на CEL и перечитывается без перезапуска API-сервера.',
      'An AuthenticationConfiguration file defines several JWT and OIDC issuers with CEL rules and is reloaded without restarting the apiserver.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.29', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-auth/3331-structured-authentication-configuration' },
      { stage: 'beta', version: 'v1.30', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.30.md' },
      { stage: 'ga', version: 'v1.34', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.34.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-auth/3331-structured-authentication-configuration',
    tasks: ['access'],
  },
  {
    id: 'audit-logging',
    layer: 'security',
    title: bi(
      'Журнал аудита API',
      'API audit logging',
    ),
    summary: bi(
      'API-сервер записывает, кто, когда и с каким результатом обращался к API, по политике, которая выбирает события и уровень подробности.',
      'The apiserver records who called the API, when and with what result, following a policy that selects events and the level of detail.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md' },
      { stage: 'beta', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'ga', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
    ],
    projects: ['falco', 'fluentd'],
  },
  {
    id: 'thirdpartyresource',
    layer: 'extensibility',
    title: bi(
      'ThirdPartyResource',
      'ThirdPartyResource',
    ),
    summary: bi(
      'Первый способ добавить в API собственный тип объекта без правки API-сервера: администратор регистрировал объект ThirdPartyResource, и API-сервер начинал хранить объекты нового типа без проверки их содержимого.',
      'The first way to add an object type to the API without changing the apiserver: an admin registered a ThirdPartyResource, and the apiserver started storing objects of the new type without validating their contents.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/v1.2.0/pkg/master/master.go', note: bi(
          'В v1.2 ресурс выключен по умолчанию и включается флагом --runtime-config.',
          'In v1.2 the resource is off by default and needs --runtime-config.',
        ) },
      { stage: 'beta', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/v1.3.0/pkg/master/master.go', note: bi(
          'С v1.3 ресурс включён по умолчанию в группе extensions/v1beta1, и флаг больше не нужен.',
          'From v1.3 the resource is on by default in extensions/v1beta1, and no flag is needed.',
        ) },
      { stage: 'deprecated', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'removed', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
    ],
    tasks: ['extend'],
  },
  {
    id: 'crd',
    layer: 'extensibility',
    title: bi(
      'CustomResourceDefinition',
      'CustomResourceDefinition',
    ),
    summary: bi(
      'Объект CustomResourceDefinition добавляет в API новый тип, с которым работают kubectl, RBAC и watch так же, как со встроенными типами, и на этом механизме построены операторы.',
      'A CustomResourceDefinition adds a new type to the API, and kubectl, RBAC and watch handle it like a built-in type. Operators are built on this mechanism.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'ga', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md', note: bi(
          'В v1.16 появилась версия apiextensions.k8s.io/v1, в которой схема объектов обязательна.',
          'apiextensions.k8s.io/v1 arrived, and it requires a schema.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/95-custom-resource-definitions',
    replaces: ['thirdpartyresource'],
    tasks: ['extend'],
    projects: ['operator-framework', 'crossplane', 'kubevirt', 'cert-manager', 'argo', 'flux', 'istio', 'gateway-api', 'kyverno', 'opa-gatekeeper', 'rook', 'velero', 'knative', 'cozystack'],
  },
  {
    id: 'crd-validation-openapi',
    layer: 'extensibility',
    title: bi(
      'Схема проверки для CRD',
      'CRD schema validation',
    ),
    summary: bi(
      'В CustomResourceDefinition можно описать схему OpenAPI v3, и API-сервер отклоняет объекты, которые ей не соответствуют. С версии v1 схема обязательна и должна быть структурной.',
      'A CustomResourceDefinition can carry an OpenAPI v3 schema, and the apiserver rejects objects that do not match it. In v1 the schema is required and must be structural.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'ga', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/2335-vanilla-crd-openapi-subset-structural-schemas',
    tasks: ['extend'],
  },
  {
    id: 'crd-subresources',
    layer: 'extensibility',
    title: bi(
      'Подресурсы status и scale у CRD',
      'CRD status and scale subresources',
    ),
    summary: bi(
      'Собственный тип получает подресурсы /status и /scale, поэтому контроллер обновляет статус отдельно от спецификации, а kubectl scale и HorizontalPodAutoscaler работают с ним как с Deployment.',
      'A custom type gets the /status and /scale subresources, so a controller updates status apart from spec, and kubectl scale and the HorizontalPodAutoscaler treat it like a Deployment.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.10', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.10.md' },
      { stage: 'beta', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md' },
      { stage: 'ga', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
    ],
    tasks: ['extend'],
  },
  {
    id: 'crd-conversion-webhook',
    layer: 'extensibility',
    title: bi(
      'Вебхук преобразования версий CRD',
      'CRD conversion webhook',
    ),
    summary: bi(
      'Если у собственного типа несколько версий, API-сервер вызывает вебхук, который переводит объект из одной версии в другую.',
      'When a custom type has several versions, the apiserver calls a webhook that converts an object from one version to another.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
      { stage: 'beta', version: 'v1.15', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.15.md' },
      { stage: 'ga', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/598-crd-conversion-webhook',
    tasks: ['extend'],
  },
  {
    id: 'crd-validation-cel',
    layer: 'extensibility',
    title: bi(
      'Правила CEL в схемах CRD',
      'CEL validation rules for CRDs',
    ),
    summary: bi(
      'В схему CustomResourceDefinition записывают правила на языке выражений CEL, например «minReplicas не больше maxReplicas», и API-сервер проверяет их без отдельного вебхука.',
      'CEL expressions written into a CustomResourceDefinition schema, such as "minReplicas must not exceed maxReplicas", are checked by the apiserver without a separate webhook.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
      { stage: 'beta', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
      { stage: 'ga', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/2876-crd-validation-expression-language',
    tasks: ['extend'],
  },
  {
    id: 'api-aggregation',
    layer: 'extensibility',
    title: bi(
      'API Aggregation Layer',
      'API Aggregation Layer',
    ),
    summary: bi(
      'Объект APIService подключает к kube-apiserver отдельный API-сервер, и его ресурсы появляются в общем API кластера; так устроен, например, API metrics.k8s.io.',
      'An APIService object plugs a separate API server into kube-apiserver, and its resources appear in the cluster\'s common API. This is how metrics.k8s.io works.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'ga', version: 'v1.10', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.10.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/issues/263',
    tasks: ['extend'],
    projects: ['metrics-server'],
  },
  {
    id: 'admission-webhooks',
    layer: 'extensibility',
    title: bi(
      'Admission webhooks',
      'Admission webhooks',
    ),
    summary: bi(
      'Apiserver отправляет создаваемый или изменяемый объект внешнему сервису, который может его изменить (mutating) или отклонить (validating) до записи в хранилище.',
      'The apiserver sends an object being created or changed to an external service, which can modify it (mutating) or reject it (validating) before it is stored.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'beta', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'ga', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-api-machinery/492-admission-webhooks',
    tasks: ['admission', 'extend'],
    projects: ['opa-gatekeeper', 'kyverno', 'istio'],
  },
  {
    id: 'initializers',
    layer: 'extensibility',
    title: bi(
      'Инициализаторы',
      'Initializers',
    ),
    summary: bi(
      'Экспериментальный механизм, при котором новый объект оставался невидимым, пока внешние контроллеры по очереди не дописывали его, а позже этот механизм вытеснили mutating admission webhooks.',
      'An experimental mechanism that kept a new object hidden until external controllers had finished editing it in turn. Mutating admission webhooks replaced it.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'deprecated', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md', note: bi(
          'Заметки к v1.16 называют поле metadata.initializers устаревшим с v1.13.',
          'The v1.16 notes say metadata.initializers was deprecated in v1.13.',
        ) },
      { stage: 'removed', version: 'v1.14', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.14.md' },
    ],
    tasks: ['admission'],
  },
  {
    id: 'cri',
    layer: 'extensibility',
    title: bi(
      'Container Runtime Interface',
      'Container Runtime Interface',
    ),
    summary: bi(
      'CRI — интерфейс gRPC между kubelet и средой запуска контейнеров. Благодаря ему kubelet работает с containerd, CRI-O и другими средами без кода под каждую из них.',
      'CRI is the gRPC interface between the kubelet and a container runtime. It lets the kubelet work with containerd, CRI-O and other runtimes without code for each one.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md' },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md', note: bi(
          'Kubelet по умолчанию работает с Docker через CRI; версия CRI v1 стала основной в v1.23.',
          'The kubelet talks to Docker through CRI by default; CRI v1 became the default API in v1.23.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/2040-kubelet-cri',
    projects: ['containerd', 'cri-o', 'docker'],
  },
  {
    id: 'dockershim',
    layer: 'extensibility',
    title: bi(
      'Dockershim',
      'Dockershim',
    ),
    summary: bi(
      'Встроенный в kubelet модуль, который переводил вызовы CRI в API Docker. После его удаления узлы работают со средами, которые поддерживают CRI напрямую.',
      'A kubelet module that translated CRI calls into the Docker API. After its removal, nodes use runtimes that speak CRI directly.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'ga', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md', note: bi(
          'В v1.7 старую интеграцию с Docker без CRI удалили, и kubelet работает с Docker только через этот модуль.',
          'In v1.7 the old non-CRI Docker integration was removed, so the kubelet reaches Docker only through this module.',
        ) },
      { stage: 'deprecated', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
      { stage: 'removed', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/2221-remove-dockershim',
    projects: ['docker'],
  },
  {
    id: 'device-plugins',
    layer: 'extensibility',
    title: bi(
      'Плагины устройств',
      'Device plugins',
    ),
    summary: bi(
      'Плагин устройства сообщает kubelet о GPU и другом оборудовании узла, и под запрашивает такие устройства в resources так же, как процессор и память.',
      'A device plugin tells the kubelet about GPUs and other node hardware, and a pod requests those devices in resources like CPU and memory.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.10', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/3573-device-plugin' },
      { stage: 'ga', version: 'v1.26', source: 'https://kubernetes.io/blog/2022/12/09/kubernetes-v1-26-release/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/3573-device-plugin',
    tasks: ['scheduling'],
  },
  {
    id: 'dynamic-resource-allocation',
    layer: 'extensibility',
    title: bi(
      'Динамическое выделение ресурсов (DRA)',
      'Dynamic Resource Allocation (DRA)',
    ),
    summary: bi(
      'Под запрашивает устройство объектом ResourceClaim с описанием нужных свойств, а скедулер и драйвер подбирают подходящее устройство на узле.',
      'A pod asks for a device with a ResourceClaim that describes the properties it needs, and the scheduler and the driver find a matching device on a node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md', note: bi(
          'Первый вариант с управляющим контроллером удалили в v1.32; дальше развивались структурированные параметры.',
          'The first, controller-driven variant was removed in v1.32; structured parameters carried on.',
        ) },
      { stage: 'beta', version: 'v1.32', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.32.md' },
      { stage: 'ga', version: 'v1.34', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.34.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/4381-dra-structured-parameters',
    tasks: ['scheduling'],
  },
  {
    id: 'cloud-controller-manager',
    layer: 'extensibility',
    title: bi(
      'Cloud controller manager',
      'Cloud controller manager',
    ),
    summary: bi(
      'Код интеграции с облаком вынесен из ядра в отдельный компонент cloud-controller-manager, который пишет и выпускает сам облачный провайдер.',
      'Cloud integration code moved out of the core into a separate cloud-controller-manager, which the cloud provider writes and releases itself.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'beta', version: 'v1.11', source: 'https://kubernetes.io/docs/concepts/architecture/cloud-controller/', note: bi(
          'Документация Kubernetes указывает для cloud-controller-manager стадию «бета с v1.11».',
          'The Kubernetes documentation gives cloud-controller-manager the state “beta since v1.11”.',
        ) },
    ],
    replaces: ['in-tree-cloud-providers'],
  },
  {
    id: 'in-tree-cloud-providers',
    layer: 'extensibility',
    title: bi(
      'Встроенные облачные провайдеры',
      'In-tree cloud providers',
    ),
    summary: bi(
      'Код для AWS, GCE, Azure, OpenStack и vSphere когда-то входил в kube-apiserver, kube-controller-manager и kubelet, а теперь его заменили внешние компоненты cloud-controller-manager, которые выпускают сами провайдеры.',
      'Code for AWS, GCE, Azure, OpenStack and vSphere once lived inside kube-apiserver, kube-controller-manager and the kubelet. External cloud controller managers have replaced it.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/tree/v0.2/pkg/cloudprovider', note: bi(
          'В v0.2 в дереве уже был пакет pkg/cloudprovider с провайдером GCE. До версии 1.0 весь API Kubernetes был бета-версией, поэтому возможность отмечена как beta.',
          'v0.2 already had the pkg/cloudprovider package with the GCE provider. Before v1.0 the whole Kubernetes API was a beta, so the feature is marked beta.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/tree/v1.0.0/pkg/cloudprovider' },
      { stage: 'deprecated', version: 'v1.29', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.29.md', note: bi(
          'С v1.29 встроенные провайдеры выключены по умолчанию, и включить их можно только переключателями функций (feature gates).',
          'From v1.29 in-tree providers are off by default and can be turned back on only with feature gates.',
        ) },
      { stage: 'removed', version: 'v1.31', source: 'https://kubernetes.io/blog/2024/08/13/kubernetes-v1-31-release/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cloud-provider/2395-removing-in-tree-cloud-providers',
  },
  {
    id: 'kubectl-plugins',
    layer: 'extensibility',
    title: bi(
      'Плагины kubectl',
      'kubectl plugins',
    ),
    summary: bi(
      'Любая программа с именем kubectl-<имя> в PATH становится командой kubectl <имя>, поэтому kubectl расширяют без пересборки.',
      'Any program named kubectl-<name> on the PATH becomes the kubectl <name> command, so kubectl can be extended without rebuilding it.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'ga', version: 'v1.14', source: 'https://kubernetes.io/blog/2019/03/25/kubernetes-1-14-release-announcement/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cli/2379-kubectl-plugins',
  },
  {
    id: 'node-name-host',
    layer: 'scheduling',
    title: bi(
      'Назначение пода на узел вручную',
      'Pinning a pod to a node',
    ),
    summary: bi(
      'Поле host, а с API v1 поле nodeName, назначает под на конкретный узел в обход скедулера.',
      'The host field, and from the v1 API the nodeName field, assigns a pod to a specific node and bypasses the scheduler.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/api/v1beta1/types.go', note: bi(
          'В v1beta1 узел задавался полем host в желаемом состоянии пода.',
          'In v1beta1 the node was set with the host field of the pod desired state.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'В API v1 поле называется spec.nodeName.',
          'In the v1 API the field is called spec.nodeName.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'node-selector',
    layer: 'scheduling',
    title: bi(
      'nodeSelector',
      'nodeSelector',
    ),
    summary: bi(
      'Поле nodeSelector разрешает скедулеру ставить под только на узлы, у которых есть все перечисленные метки.',
      'The nodeSelector field lets the scheduler place a pod only on nodes that carry all the listed labels.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.5', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.5', note: bi(
          'Заметки к выпуску v0.5 описывают выбор узла по его меткам; поле nodeSelector есть в API v1beta1 этой версии.',
          'The v0.5 release notes describe choosing a node by its labels; the nodeSelector field is in the v1beta1 API of this version.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'С выпуском v1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'node-affinity',
    layer: 'scheduling',
    title: bi(
      'Привязка к узлам (node affinity)',
      'Node affinity',
    ),
    summary: bi(
      'Правила node affinity выбирают узлы по меткам с операторами In, NotIn, Exists, DoesNotExist, Gt и Lt и бывают обязательными и желательными.',
      'Node affinity rules select nodes by labels with the operators In, NotIn, Exists, DoesNotExist, Gt and Lt, and can be required or preferred.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'Правила задавались аннотацией пода scheduler.alpha.kubernetes.io/affinity.',
          'The rules were set with the scheduler.alpha.kubernetes.io/affinity pod annotation.',
        ) },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md', note: bi(
          'Правила стали полем affinity в спецификации пода. Отдельного объявления о переходе в GA не было: поле входит в API v1, а аннотации перестали поддерживаться после v1.7.',
          'The rules became the affinity field of the pod spec. There was no separate GA announcement: the field is part of the v1 API, and the annotations stopped being supported after v1.7.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'pod-affinity',
    layer: 'scheduling',
    title: bi(
      'Совместное и раздельное размещение подов',
      'Inter-pod affinity and anti-affinity',
    ),
    summary: bi(
      'Правила pod affinity и anti-affinity ставят под рядом с другими подами или подальше от них в пределах узла, зоны или другой области топологии.',
      'Pod affinity and anti-affinity rules place a pod next to other pods or away from them within a node, a zone or another topology domain.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md' },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md', note: bi(
          'Правила стали частью поля affinity; отдельного объявления о переходе в GA не было.',
          'The rules became part of the affinity field; there was no separate GA announcement.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'taints-tolerations',
    layer: 'scheduling',
    title: bi(
      'Taints и tolerations',
      'Taints and tolerations',
    ),
    summary: bi(
      'Taint на узле отталкивает поды, а toleration в поде разрешает ему встать на такой узел. Так выделяют узлы под особые нагрузки и уводят поды с неисправных узлов.',
      'A taint on a node repels pods, and a toleration in a pod allows it onto such a node. This is how nodes are dedicated to special workloads and how pods are moved off faulty nodes.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.3', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.3.md', note: bi(
          'Taints и tolerations задавались аннотациями узла и пода.',
          'Taints and tolerations were set with node and pod annotations.',
        ) },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md', note: bi(
          'Taints и tolerations стали полями объектов Node и Pod. Отдельного объявления о переходе в GA не было.',
          'Taints and tolerations became fields of the Node and Pod objects. There was no separate GA announcement.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'taint-based-evictions',
    layer: 'scheduling',
    title: bi(
      'Вытеснение по taints',
      'Taint-based evictions',
    ),
    summary: bi(
      'Контроллер узлов ставит на недоступный или неготовый узел taint с эффектом NoExecute, и поды уходят с узла по истечении своего tolerationSeconds.',
      'The node controller puts a NoExecute taint on an unreachable or not-ready node, and pods leave the node once their tolerationSeconds expires.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'beta', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
      { stage: 'ga', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/166-taint-based-eviction',
    tasks: ['scheduling'],
  },
  {
    id: 'topology-spread-constraints',
    layer: 'scheduling',
    title: bi(
      'Равномерное распределение подов',
      'Pod topology spread constraints',
    ),
    summary: bi(
      'Поле topologySpreadConstraints распределяет копии приложения по узлам или зонам так, чтобы разница в числе подов между ними не превышала maxSkew.',
      'The topologySpreadConstraints field spreads the copies of an application across nodes or zones so that the difference in pod count between them stays within maxSkew.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'beta', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/enhancements/blob/master/keps/sig-scheduling/895-pod-topology-spread/kep.yaml' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/895-pod-topology-spread',
    tasks: ['scheduling'],
  },
  {
    id: 'pod-priority-preemption',
    layer: 'scheduling',
    title: bi(
      'Приоритеты и вытеснение подов',
      'Pod priority and preemption',
    ),
    summary: bi(
      'PriorityClass задаёт поду приоритет: скедулер ставит важные поды раньше, а когда места не хватает, вытесняет поды с более низким приоритетом.',
      'A PriorityClass gives a pod a priority: the scheduler places important pods first and, when there is no room, evicts pods with lower priority.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md' },
      { stage: 'ga', version: 'v1.14', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.14.md', note: bi(
          'PriorityClass перешёл в группу scheduling.k8s.io/v1.',
          'PriorityClass moved to scheduling.k8s.io/v1.',
        ) },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/268-priority-preemption',
    tasks: ['scheduling'],
  },
  {
    id: 'multiple-schedulers',
    layer: 'scheduling',
    title: bi(
      'Несколько скедулеров',
      'Multiple schedulers',
    ),
    summary: bi(
      'В кластере может работать несколько скедулеров, и под выбирает свой скедулер по имени.',
      'Several schedulers can run in one cluster, and a pod chooses its scheduler by name.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.2', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.2.md', note: bi(
          'Скедулер выбирался аннотацией scheduler.alpha.kubernetes.io/name.',
          'The scheduler was chosen with the scheduler.alpha.kubernetes.io/name annotation.',
        ) },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md', note: bi(
          'Скедулер выбирается полем schedulerName в спецификации пода; отдельного объявления о переходе в GA не было.',
          'The scheduler is chosen with the schedulerName field of the pod spec; there was no separate GA announcement.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'scheduler-framework',
    layer: 'scheduling',
    title: bi(
      'Фреймворк плагинов скедулера',
      'Scheduling framework',
    ),
    summary: bi(
      'Фреймворк скедулинга описывает точки расширения скедулера (фильтрация, оценка, резервирование, привязка), в которые встраиваются плагины, собранные вместе со скедулером.',
      'The scheduling framework defines the extension points of the scheduler (filter, score, reserve, bind) where plugins compiled into the scheduler hook in.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.15', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.15.md' },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/enhancements/blob/master/keps/sig-scheduling/624-scheduling-framework/kep.yaml' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/624-scheduling-framework',
  },
  {
    id: 'scheduler-config-api',
    layer: 'scheduling',
    title: bi(
      'Конфигурация скедулера',
      'Scheduler configuration API',
    ),
    summary: bi(
      'Объект KubeSchedulerConfiguration настраивает скедулер из файла, в котором заданы профили, включённые плагины и их параметры.',
      'The KubeSchedulerConfiguration object configures the scheduler from a file: profiles, enabled plugins and their arguments.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'beta', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
      { stage: 'ga', version: 'v1.25', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.25.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/785-scheduler-component-config-api',
  },
  {
    id: 'daemonset-default-scheduler',
    layer: 'scheduling',
    title: bi(
      'DaemonSet через общий скедулер',
      'DaemonSet pods via the default scheduler',
    ),
    summary: bi(
      'Поды DaemonSet размещает общий скедулер, а не контроллер DaemonSet, поэтому на них действуют те же правила, приоритеты и taints, что и на другие поды.',
      'DaemonSet pods are placed by the default scheduler instead of the DaemonSet controller, so the same rules, priorities and taints apply to them as to other pods.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md' },
      { stage: 'beta', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'ga', version: 'v1.17', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.17.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/548-schedule-daemonset-pods',
  },
  {
    id: 'resource-quota',
    layer: 'scheduling',
    title: bi(
      'ResourceQuota',
      'ResourceQuota',
    ),
    summary: bi(
      'ResourceQuota ограничивает суммарные ресурсы и число объектов в пространстве имён, и API-сервер отклоняет запрос, который превысил бы квоту.',
      'A ResourceQuota caps the total resources and the number of objects in a namespace, and the apiserver rejects a request that would exceed the quota.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.10', source: 'https://github.com/kubernetes/kubernetes/blob/v0.10.0/pkg/api/v1beta1/types.go', note: bi(
          'ResourceQuota появился в API v1beta1 в версии v0.10.',
          'ResourceQuota appeared in the v1beta1 API in v0.10.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'С выпуском v1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['access', 'scheduling'],
  },
  {
    id: 'limit-range',
    layer: 'scheduling',
    title: bi(
      'LimitRange',
      'LimitRange',
    ),
    summary: bi(
      'LimitRange задаёт в пространстве имён минимальные, максимальные и подставляемые по умолчанию запросы и лимиты ресурсов для контейнеров.',
      'A LimitRange sets the minimum, maximum and default resource requests and limits for containers in a namespace.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.10', source: 'https://github.com/kubernetes/kubernetes/blob/v0.10.0/pkg/api/v1beta1/types.go', note: bi(
          'LimitRange появился в API v1beta1 в версии v0.10.',
          'LimitRange appeared in the v1beta1 API in v0.10.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go', note: bi(
          'С выпуском v1.0 объект вошёл в стабильный API v1.',
          'With v1.0 the object became part of the stable v1 API.',
        ) },
    ],
    tasks: ['scheduling'],
  },
  {
    id: 'pod-overhead',
    layer: 'scheduling',
    title: bi(
      'Накладные расходы пода',
      'Pod overhead',
    ),
    summary: bi(
      'Поле overhead добавляет к запросам пода ресурсы, которые тратит сама среда выполнения, например лёгкая виртуальная машина, и скедулер учитывает их при размещении.',
      'The overhead field adds the resources consumed by the runtime itself, such as a lightweight virtual machine, to the pod requests, and the scheduler counts them when placing the pod.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'beta', version: 'v1.18', source: 'https://github.com/kubernetes/enhancements/blob/master/keps/sig-node/688-pod-overhead/kep.yaml' },
      { stage: 'ga', version: 'v1.24', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/688-pod-overhead',
  },
  {
    id: 'pod-scheduling-readiness',
    layer: 'scheduling',
    title: bi(
      'Готовность пода к размещению',
      'Pod scheduling readiness',
    ),
    summary: bi(
      'Поле schedulingGates держит под в очереди, пока внешний контроллер не снимет все отметки, и скедулер не тратит время на под, который ещё нельзя размещать.',
      'The schedulingGates field holds a pod back until an external controller removes all the gates, so the scheduler does not waste time on a pod that cannot be placed yet.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md' },
      { stage: 'beta', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
      { stage: 'ga', version: 'v1.30', source: 'https://kubernetes.io/blog/2024/04/17/kubernetes-v1-30-release/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/3521-pod-scheduling-readiness',
    tasks: ['scheduling'],
  },
  {
    id: 'cpu-manager',
    layer: 'scheduling',
    title: bi(
      'Менеджер процессоров kubelet',
      'CPU Manager',
    ),
    summary: bi(
      'CPU Manager в kubelet выделяет контейнерам с целым числом процессоров в классе Guaranteed отдельные ядра, и их не делят с другими контейнерами.',
      'The kubelet CPU Manager gives containers in the Guaranteed class that request whole CPUs dedicated cores that are not shared with other containers.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'beta', version: 'v1.10', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.10.md' },
      { stage: 'ga', version: 'v1.26', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.26.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/3570-cpumanager',
  },
  {
    id: 'topology-manager',
    layer: 'scheduling',
    title: bi(
      'Менеджер топологии kubelet',
      'Topology Manager',
    ),
    summary: bi(
      'Topology Manager в kubelet согласует выделение процессоров, памяти и устройств так, чтобы они оказались на одном узле NUMA.',
      'The kubelet Topology Manager coordinates the allocation of CPUs, memory and devices so that they end up on the same NUMA node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.16', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.16.md' },
      { stage: 'beta', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'ga', version: 'v1.27', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.27.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/693-topology-manager',
  },
  {
    id: 'kubecfg',
    layer: 'operations',
    title: bi(
      'Утилита kubecfg',
      'The kubecfg tool',
    ),
    summary: bi(
      'Первый клиент командной строки Kubernetes создавал поды и replicationController из JSON, менял число копий командой resize и обновлял приложение командой rollingupdate.',
      'The first Kubernetes command-line client. It created pods and replicationControllers from JSON, changed the replica count with resize and updated an application with rollingupdate.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.2', source: 'https://github.com/kubernetes/kubernetes/tree/v0.2/cmd/kubecfg' },
      { stage: 'deprecated', version: 'v0.5', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.5', note: bi(
          'Заметки к v0.5 обещают, что kubectl со временем заменит kubecfg.',
          'The v0.5 notes say kubectl will eventually replace kubecfg.',
        ) },
      { stage: 'removed', version: 'v0.11', source: 'https://github.com/kubernetes/kubernetes/tree/v0.11.0/cmd', note: bi(
          'Каталог cmd/kubecfg есть в теге v0.10.0 и отсутствует в v0.11.0.',
          'cmd/kubecfg is present in tag v0.10.0 and absent from v0.11.0.',
        ) },
    ],
    tasks: ['replicas', 'rollout'],
  },
  {
    id: 'kubectl',
    layer: 'operations',
    title: bi(
      'Утилита kubectl',
      'The kubectl tool',
    ),
    summary: bi(
      'Клиент командной строки, через который с кластером работают и сегодня: get, describe, create, apply, logs, exec и десятки других команд.',
      'The command-line client people still use today: get, describe, create, apply, logs, exec and dozens of other commands.',
    ),
    stages: [
      { stage: 'beta', version: 'v0.5', source: 'https://github.com/kubernetes/kubernetes/releases/tag/v0.5', note: bi(
          'В v0.5 kubectl появился рядом с kubecfg, и какое-то время обе утилиты работали параллельно.',
          'In v0.5 kubectl arrived next to kubecfg, and for a while both tools worked side by side.',
        ) },
      { stage: 'ga', version: 'v1.0', source: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/kubectl.md' },
    ],
    replaces: ['kubecfg'],
    tasks: ['replicas', 'rollout', 'expose', 'config', 'jobs'],
  },
  {
    id: 'kubectl-rolling-update',
    layer: 'operations',
    title: bi(
      'Команда kubectl rolling-update',
      'The kubectl rolling-update command',
    ),
    summary: bi(
      'Обновление на стороне клиента: kubectl сам создавал новый ReplicationController и по одному переносил на него копии. Если связь обрывалась на середине, обновление оставалось незаконченным.',
      'A client-side update: kubectl created a new ReplicationController itself and moved replicas over one by one. If the connection dropped midway, the update stayed half done.',
    ),
    stages: [
      { stage: 'ga', version: 'v0.9', source: 'https://github.com/kubernetes/kubernetes/blob/v0.9.0/pkg/kubectl/cmd/rollingupdate.go', note: bi(
          'Команда называлась kubectl rollingupdate; имя rolling-update она получила в v0.15.',
          'The command was called kubectl rollingupdate; it was renamed rolling-update in v0.15.',
        ) },
      { stage: 'deprecated', version: 'v1.11', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.11.md' },
      { stage: 'removed', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
    ],
    tasks: ['rollout'],
  },
  {
    id: 'kubectl-run-generators',
    layer: 'operations',
    title: bi(
      'Генераторы kubectl run',
      'kubectl run generators',
    ),
    summary: bi(
      'Команда kubectl run создавала по образу целое приложение, сначала ReplicationController, а с v1.2 Deployment. Теперь она создаёт только под, а нагрузки создаются командами kubectl create.',
      'kubectl run created a whole application from an image: first a ReplicationController, from v1.2 a Deployment. Now it creates only a pod, and workloads come from kubectl create.',
    ),
    stages: [
      { stage: 'ga', version: 'v0.9', source: 'https://github.com/kubernetes/kubernetes/blob/v0.9.0/pkg/kubectl/cmd/run.go', note: bi(
          'Команда называлась kubectl run-container и стала kubectl run в v0.18.',
          'The command was kubectl run-container and became kubectl run in v0.18.',
        ) },
      { stage: 'deprecated', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'removed', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
    ],
    tasks: ['replicas'],
  },
  {
    id: 'kubectl-apply',
    layer: 'operations',
    title: bi(
      'Декларативное применение kubectl apply',
      'Declarative kubectl apply',
    ),
    summary: bi(
      'kubectl apply сравнивает манифест с объектом в кластере и с прошлой применённой версией из аннотации и отправляет только разницу.',
      'kubectl apply compares a manifest with the live object and with the last applied version stored in an annotation, then sends only the difference.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.1', source: 'https://github.com/kubernetes/kubernetes/blob/v1.1.1/pkg/kubectl/cmd/apply.go' },
    ],
    tasks: ['rollout', 'config'],
    projects: ['helm'],
  },
  {
    id: 'kubectl-diff',
    layer: 'operations',
    title: bi(
      'Команда kubectl diff',
      'The kubectl diff command',
    ),
    summary: bi(
      'kubectl diff показывает, чем изменится объект в кластере после применения манифеста, и опирается на пробный запуск на сервере.',
      'kubectl diff shows how a live object will change once a manifest is applied, using a server-side dry run.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.9', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cli/491-kubectl-diff' },
      { stage: 'beta', version: 'v1.13', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.13.md' },
      { stage: 'ga', version: 'v1.18', source: 'https://kubernetes.io/blog/2020/03/25/kubernetes-1-18-release-announcement/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cli/491-kubectl-diff',
    tasks: ['rollout'],
  },
  {
    id: 'kustomize-in-kubectl',
    layer: 'operations',
    title: bi(
      'Kustomize в kubectl',
      'Kustomize in kubectl',
    ),
    summary: bi(
      'Флаг -k у kubectl apply и команда kubectl kustomize собирают манифесты из базы и наложений без шаблонов.',
      'The -k flag of kubectl apply and the kubectl kustomize command build manifests from a base and overlays without templates.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.14', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.14.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cli/2386-kustomize-subcommand-integration',
    tasks: ['config'],
    projects: ['kustomize'],
  },
  {
    id: 'kubectl-debug',
    layer: 'operations',
    title: bi(
      'Команда kubectl debug',
      'The kubectl debug command',
    ),
    summary: bi(
      'kubectl debug добавляет к работающему поду временный контейнер с отладочными утилитами или запускает отладочный под на узле.',
      'kubectl debug adds a temporary container with debugging tools to a running pod or starts a debugging pod on a node.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.18', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      { stage: 'beta', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
      { stage: 'ga', version: 'v1.30', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cli/1441-kubectl-debug' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-cli/1441-kubectl-debug',
  },
  {
    id: 'kubeadm',
    layer: 'operations',
    title: bi(
      'Установщик kubeadm',
      'The kubeadm installer',
    ),
    summary: bi(
      'kubeadm init и kubeadm join поднимают control plane и подключают узлы с сертификатами и токенами за несколько команд.',
      'kubeadm init and kubeadm join set up a control plane and join nodes, with certificates and tokens, in a few commands.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md' },
      { stage: 'beta', version: 'v1.6', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      { stage: 'ga', version: 'v1.13', source: 'https://kubernetes.io/blog/2018/12/03/kubernetes-1-13-release-announcement/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/issues/11',
    projects: ['cluster-api'],
  },
  {
    id: 'kubelet-tls-bootstrap',
    layer: 'operations',
    title: bi(
      'Начальная выдача сертификата kubelet',
      'Kubelet TLS bootstrap',
    ),
    summary: bi(
      'Новый узел получает клиентский сертификат автоматически: kubelet отправляет запрос CertificateSigningRequest, а control plane его подписывает.',
      'A new node gets its client certificate automatically: the kubelet sends a CertificateSigningRequest and the control plane signs it.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.4', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.4.md' },
      { stage: 'beta', version: 'v1.7', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.7.md' },
      { stage: 'ga', version: 'v1.12', source: 'https://kubernetes.io/blog/2018/09/27/kubernetes-1-12-release-announcement/' },
    ],
  },
  {
    id: 'node-lease',
    layer: 'operations',
    title: bi(
      'Пульс узла через Lease',
      'Node heartbeats with Lease',
    ),
    summary: bi(
      'Kubelet подтверждает, что узел жив, продлевая маленький объект Lease, вместо того чтобы часто переписывать весь статус узла.',
      'The kubelet proves a node is alive by renewing a small Lease object instead of rewriting the whole node status every few seconds.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.12', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.12.md' },
      { stage: 'beta', version: 'v1.14', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.14.md' },
      { stage: 'ga', version: 'v1.17', source: 'https://kubernetes.io/blog/2019/12/09/kubernetes-1-17-release-announcement/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/589-efficient-node-heartbeats',
  },
  {
    id: 'metrics-api',
    layer: 'operations',
    title: bi(
      'Metrics API (metrics.k8s.io)',
      'Metrics API (metrics.k8s.io)',
    ),
    summary: bi(
      'API metrics.k8s.io отдаёт текущее потребление процессора и памяти подами и узлами, и эти данные читают kubectl top и HorizontalPodAutoscaler.',
      'The metrics.k8s.io API reports current CPU and memory usage of pods and nodes. kubectl top and the HorizontalPodAutoscaler read it.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.6', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-instrumentation/5207-metrics-k8s-io-api-definition' },
      { stage: 'beta', version: 'v1.8', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
      { stage: 'ga', version: 'v1.37', source: 'https://kubernetes.io/blog/2026/08/27/kubernetes-v1-37-metrics-api-ga/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-instrumentation/5207-metrics-k8s-io-api-definition',
    projects: ['metrics-server', 'heapster', 'keda'],
  },
  {
    id: 'events-api',
    layer: 'operations',
    title: bi(
      'Новый API событий',
      'The new Events API',
    ),
    summary: bi(
      'Группа events.k8s.io хранит события в переработанном виде: повторяющиеся события сворачиваются в серию, и хранилище меньше нагружается.',
      'The events.k8s.io group stores events in a redesigned form: repeated events fold into a series, which puts less load on storage.',
    ),
    stages: [
      { stage: 'beta', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'ga', version: 'v1.19', source: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-instrumentation/383-new-event-api-ga-graduation' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-instrumentation/383-new-event-api-ga-graduation',
  },
  {
    id: 'structured-logging',
    layer: 'operations',
    title: bi(
      'Структурированные журналы',
      'Structured logging',
    ),
    summary: bi(
      'Компоненты Kubernetes пишут сообщения журнала как пары «ключ — значение» и умеют выводить их в JSON, поэтому журналы удобно разбирать программами.',
      'Kubernetes components write log messages as key-value pairs and can emit them as JSON, so programs can parse the logs easily.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.19', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
      { stage: 'beta', version: 'v1.23', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.23.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-instrumentation/1602-structured-logging',
    projects: ['fluentd', 'opentelemetry'],
  },
  {
    id: 'windows-nodes',
    layer: 'operations',
    title: bi(
      'Узлы Windows',
      'Windows nodes',
    ),
    summary: bi(
      'В кластер можно добавить рабочие узлы Windows Server и запускать на них контейнеры Windows рядом с узлами Linux.',
      'A cluster can include Windows Server worker nodes and run Windows containers on them next to Linux nodes.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.5', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.5.md' },
      { stage: 'beta', version: 'v1.9', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md' },
      { stage: 'ga', version: 'v1.14', source: 'https://kubernetes.io/blog/2019/03/25/kubernetes-1-14-release-announcement/' },
    ],
  },
  {
    id: 'graceful-node-shutdown',
    layer: 'operations',
    title: bi(
      'Корректное выключение узла',
      'Graceful node shutdown',
    ),
    summary: bi(
      'Kubelet узнаёт о выключении узла от systemd и успевает корректно завершить поды до того, как машина погаснет.',
      'The kubelet learns from systemd that the node is shutting down and terminates pods properly before the machine powers off.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.20', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.20.md' },
      { stage: 'beta', version: 'v1.21', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.21.md' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/2000-graceful-node-shutdown',
  },
  {
    id: 'node-swap',
    layer: 'operations',
    title: bi(
      'Подкачка на узлах Linux',
      'Swap on Linux nodes',
    ),
    summary: bi(
      'Kubelet разрешает подам с классом Burstable использовать раздел подкачки в пределах вычисленного лимита, а раньше узел с включённой подкачкой kubelet отказывался запускать.',
      'The kubelet lets Burstable pods use swap within a computed limit; before, the kubelet refused to start on a node with swap enabled.',
    ),
    stages: [
      { stage: 'alpha', version: 'v1.22', source: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.22.md' },
      { stage: 'beta', version: 'v1.28', source: 'https://kubernetes.io/blog/2023/08/15/kubernetes-v1-28-release/' },
      { stage: 'ga', version: 'v1.34', source: 'https://kubernetes.io/blog/2025/08/27/kubernetes-v1-34-release/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/2400-node-swap',
  },
  {
    id: 'cgroup-v2',
    layer: 'operations',
    title: bi(
      'Поддержка cgroups v2',
      'cgroups v2 support',
    ),
    summary: bi(
      'Kubelet и среда запуска ограничивают ресурсы подов через единую иерархию cgroups v2, которую используют современные дистрибутивы Linux.',
      'The kubelet and the runtime limit pod resources through the unified cgroups v2 hierarchy that modern Linux distributions use.',
    ),
    stages: [
      { stage: 'ga', version: 'v1.25', source: 'https://kubernetes.io/blog/2022/08/23/kubernetes-v1-25-release/' },
    ],
    kep: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-node/2254-cgroup-v2',
  },
];

const BY_ID = new Map(FEATURES.map((f) => [f.id, f]));

export function featureById(id: string): Feature | undefined {
  return BY_ID.get(id);
}

/** The stage a feature is in at a version: the last stage reached, or undefined before its first stage. */
export function stageAt(feature: Feature, versionIndexOf: (id: string) => number, version: string): Stage | undefined {
  const at = versionIndexOf(version);
  let current: Stage | undefined;
  for (const s of feature.stages) if (versionIndexOf(s.version) <= at) current = s.stage;
  return current;
}
