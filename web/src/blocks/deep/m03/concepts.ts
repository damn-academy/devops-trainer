// Concepts of module 3 «Управляющий слой изнутри». The Russian card text is
// the first paragraph of the entity in the lead's reference
// ~/projects/damn-academy/deep/module-03/entities.ru.md, verbatim. The ids
// `deep.namespace` and `deep.controller` already name the kernel namespace and
// the cgroup controller of module 1, so the Kubernetes ones are
// `deep.k8s-namespace` and `deep.k8s-controller`.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M03_CONCEPTS: Concept[] = [
  // ── objects ──
  c('deep.api-object', 'deep.api-objects', ['объект API', 'API object'], [
    'Объект API — это запись в базе данных кластера, которая описывает одну вещь: под, пространство имён, набор реплик, аренду. Kubernetes хранит такие записи и следит, чтобы мир совпадал с ними. У каждой записи есть вид (`kind`), версия схемы (`apiVersion`), имя и служебные поля (`metadata`), а у большинства ещё желаемое состояние (`spec`) и наблюдаемое (`status`).',
    'An API object is a record in the cluster’s database that describes one thing: a pod, a namespace, a ReplicaSet, a lease. Kubernetes stores these records and keeps the world matching them. Every record has a kind (`kind`), a schema version (`apiVersion`), a name and housekeeping fields (`metadata`), and most also have a desired state (`spec`) and an observed one (`status`).',
  ]),
  c('deep.spec-status', 'deep.api-objects', ['spec и status', 'spec and status'], [
    'Поле `spec` описывает, чего хочет автор объекта: сколько реплик, какой образ, на каком порту. Поле `status` описывает, что получилось на самом деле: сколько реплик готово, в какой фазе под, какой адрес ему выдали. `spec` пишет тот, кто ставит задачу, человек или контроллер верхнего уровня, а `status` пишет тот, кто её выполняет: kubelet, контроллер, планировщик.',
    'The `spec` field says what the object’s author wants: how many replicas, which image, which port. The `status` field says what actually happened: how many replicas are ready, which phase a pod is in, which address it got. Whoever sets the task writes `spec`, a person or a higher-level controller; whoever carries it out writes `status`: the kubelet, a controller, the scheduler.',
  ]),
  c('deep.api-group', 'deep.api-objects', ['группа API и ресурс', 'API group and resource'], [
    'API Kubernetes разбит на группы: базовые виды вроде Pod, ConfigMap и Namespace лежат в основной группе без имени, наборы реплик и Deployment — в группе `apps`, аренды — в `coordination.k8s.io`. Поле `apiVersion` объекта называет группу и версию её схемы: `apps/v1` или просто `v1` для основной группы. Ресурс — это имя коллекции объектов одного вида в адресе запроса, во множественном числе и строчными буквами: объекты вида `Pod` лежат в ресурсе `pods`.',
    'The Kubernetes API is split into groups: basic kinds such as Pod, ConfigMap and Namespace are in the core group, which has no name; ReplicaSets and Deployments are in the `apps` group; leases are in `coordination.k8s.io`. An object’s `apiVersion` names the group and the version of its schema: `apps/v1`, or just `v1` for the core group. A resource is the name of the collection of objects of one kind in a request path, plural and lower-case: objects of kind `Pod` live in the resource `pods`.',
  ]),
  // ── namespaces, labels, selectors ──
  c('deep.k8s-namespace', 'deep.k8s-namespaces', ['пространство имён Kubernetes', 'Kubernetes namespace'], [
    'Пространство имён Kubernetes (namespace) — это папка для объектов API. Внутри одной папки имена объектов одного вида уникальны, а в разных папках могут повторяться: ConfigMap `settings` в `shop` и ConfigMap `settings` в `blog` — два разных объекта. С пространствами имён ядра Linux из первого модуля у него общее только название: оно существует лишь в базе данных кластера и не меняет того, что видит процесс.',
    'A Kubernetes namespace is a folder for API objects. Inside one folder the names of objects of one kind are unique, while in different folders they may repeat: the ConfigMap `settings` in `shop` and the ConfigMap `settings` in `blog` are two different objects. It shares only its name with the Linux kernel namespaces of module 1: it exists only in the cluster’s database and does not change what a process sees.',
  ]),
  c('deep.label', 'deep.k8s-namespaces', ['метка', 'label'], [
    'Метка (label) — это пара «ключ = значение» в `metadata.labels` объекта, например `app=shop` или `tier=front`. Метки не меняют работу самого объекта, они служат для поиска и группировки: по меткам набор реплик находит свои поды, а человек выбирает поды одного приложения.',
    'A label is a key–value pair in an object’s `metadata.labels`, such as `app=shop` or `tier=front`. Labels do not change how the object itself works; they are for finding and grouping: a ReplicaSet finds its pods by labels, and a person picks the pods of one application.',
  ]),
  c('deep.selector', 'deep.k8s-namespaces', ['селектор', 'selector'], [
    'Селектор (selector) — это условие на метки, по которому выбирают объекты: `app=shop` выбирает объекты с такой меткой, `tier in (front,back)` — объекты с одним из двух значений, `!canary` — объекты без ключа `canary`. Селектор работает как запрос к базе данных: сервер возвращает только объекты, чьи метки ему удовлетворяют.',
    'A selector is a condition on labels used to pick objects: `app=shop` picks objects with that label, `tier in (front,back)` objects with either value, `!canary` objects without the key `canary`. A selector works like a database query: the server returns only the objects whose labels satisfy it.',
  ]),
  // ── the request path ──
  c('deep.apiserver', 'deep.request-path', ['kube-apiserver', 'kube-apiserver'], [
    'kube-apiserver — единственная программа управляющего слоя, которая читает и пишет базу данных etcd. Все остальные, от kubectl на ноутбуке до kubelet на узле, разговаривают с кластером только через неё, запросами HTTP вида `GET /api/v1/namespaces/default/pods`.',
    'kube-apiserver is the only program of the control plane that reads and writes the etcd database. Everyone else, from kubectl on a laptop to the kubelet on a node, talks to the cluster only through it, with HTTP requests such as `GET /api/v1/namespaces/default/pods`.',
  ]),
  c('deep.kubectl', 'deep.request-path', ['kubectl как клиент API', 'kubectl as an API client'], [
    'kubectl — обычный клиент HTTP: он берёт адрес сервера и учётные данные из kubeconfig, превращает команду в один или несколько запросов к API-серверу и печатает ответ в удобном виде. `kubectl get pods` превращается в `GET` списка подов, `kubectl delete` — в `DELETE`, `kubectl apply` — в чтение объекта, а затем в `POST` для нового объекта или `PATCH` для существующего.',
    'kubectl is an ordinary HTTP client: it takes the server’s address and credentials from kubeconfig, turns a command into one or more requests to the API server and prints the answer in a readable form. `kubectl get pods` becomes a `GET` of the pod list, `kubectl delete` a `DELETE`, `kubectl apply` a read of the object followed by a `POST` for a new object or a `PATCH` for an existing one.',
  ]),
  // ── etcd ──
  c('deep.etcd', 'deep.etcd-revisions', ['etcd', 'etcd'], [
    'etcd — база данных «ключ — значение», в которой Kubernetes хранит все объекты. Ключ объекта похож на путь, например `/registry/configmaps/default/settings`, а значение — сам объект. Каждое изменение etcd записывает с новым номером ревизии из одного общего счётчика и хранит старые версии, пока их не удалит уплотнение.',
    'etcd is the key–value database where Kubernetes keeps all objects. An object’s key looks like a path, for example `/registry/configmaps/default/settings`, and the value is the object itself. etcd writes every change with a new revision number from one shared counter and keeps old versions until compaction removes them.',
  ]),
  c('deep.resource-version', 'deep.etcd-revisions', ['resourceVersion', 'resourceVersion'], [
    '`metadata.resourceVersion` — номер ревизии etcd, на которой объект изменился в последний раз. Номер общий для всего кластера: после любой записи в любой объект счётчик растёт, поэтому у объекта, который никто не трогал, номер остаётся прежним, а у объекта, который поменяли, он сразу прыгает на текущее значение общего счётчика.',
    '`metadata.resourceVersion` is the etcd revision at which the object last changed. The number is shared by the whole cluster: after any write to any object the counter grows, so an object nobody touched keeps its number, while an object that was changed jumps straight to the current value of the shared counter.',
  ]),
  c('deep.watch', 'deep.etcd-revisions', ['watch', 'watch'], [
    'Watch — долгий запрос к API-серверу, на который сервер отвечает не один раз, а присылает событие `ADDED`, `MODIFIED` или `DELETED` при каждом изменении выбранных объектов. Так клиент узнаёт о переменах сразу и не опрашивает сервер в цикле.',
    'A watch is a long request to the API server that the server answers more than once: it sends an `ADDED`, `MODIFIED` or `DELETED` event on every change of the chosen objects. This way a client learns about changes at once and does not poll the server in a loop.',
  ]),
  c('deep.compaction', 'deep.etcd-revisions', ['уплотнение', 'compaction'], [
    'Уплотнение (compaction) удаляет из etcd версии объектов старше выбранной ревизии, чтобы журнал изменений не рос бесконечно. API-сервер просит etcd уплотнить историю раз в пять минут.',
    'Compaction removes from etcd the versions of objects older than a chosen revision, so that the change log does not grow forever. The API server asks etcd to compact the history every five minutes.',
  ]),
  c('deep.quorum', 'deep.etcd-revisions', ['кворум Raft', 'Raft quorum'], [
    'Кворум — это большинство участников кластера etcd: два из трёх, три из пяти. Запись считается сделанной, когда её сохранило большинство, и принимать записи может только лидер, за которого проголосовало большинство. Поэтому кластер из трёх участников переживает отказ одного, из пяти — двух, а кластер из двух участников не переживает отказа ни одного: одному из двух большинства не собрать.',
    'A quorum is a majority of the members of an etcd cluster: two of three, three of five. A write counts as done once a majority has stored it, and only a leader a majority voted for may accept writes. So a cluster of three members survives the failure of one, a cluster of five the failure of two, and a cluster of two survives no failure at all: one of two is not a majority.',
  ]),
  // ── controllers ──
  c('deep.k8s-controller', 'deep.controllers', ['контроллер Kubernetes', 'Kubernetes controller'], [
    'Контроллер — программа, которая следит за объектами одного вида и приводит мир в соответствие с их `spec`. Контроллер не получает команд: он наблюдает за объектами через watch, сравнивает желаемое с тем, что есть, и делает следующий шаг, например создаёт недостающий под или удаляет лишний.',
    'A controller is a program that watches objects of one kind and brings the world in line with their `spec`. A controller gets no commands: it watches the objects, compares what is wanted with what is there and takes the next step, for example creates a missing pod or deletes a surplus one.',
  ]),
  c('deep.reconcile', 'deep.controllers', ['цикл согласования', 'reconcile loop'], [
    'Цикл согласования — работа контроллера по кругу: прочитать желаемое состояние, прочитать фактическое, сделать шаг к желаемому и ждать следующего изменения. Контроллер каждый раз смотрит на состояние целиком, а не на то, какое событие пришло, поэтому пропущенное событие ничего не ломает: на следующем круге разница всё равно будет видна.',
    'A reconcile loop is a controller’s work in a circle: read the desired state, read the actual one, take a step towards the desired one and wait for the next change. Each time the controller looks at the whole state, not at which event arrived, so a missed event breaks nothing: on the next round the difference is still visible.',
  ]),
  c('deep.kcm', 'deep.controllers', ['kube-controller-manager', 'kube-controller-manager'], [
    'kube-controller-manager — процесс управляющего слоя, в котором работают несколько десятков встроенных контроллеров: наборов реплик, Deployment, пространств имён, сборщика мусора, узлов и других. Каждый контроллер в нём — отдельный цикл согласования, а общий у них только процесс и соединение с API-сервером.',
    'kube-controller-manager is the control-plane process that runs several dozen built-in controllers: for ReplicaSets, Deployments, namespaces, the garbage collector, nodes and others. Each controller in it is a reconcile loop of its own; all they share is the process and the connection to the API server.',
  ]),
  c('deep.replicaset', 'deep.controllers', ['ReplicaSet', 'ReplicaSet'], [
    'ReplicaSet (набор реплик) — объект, который говорит «подов с такими метками должно быть столько-то» и несёт шаблон, по которому их создавать. Контроллер наборов реплик считает поды, подходящие под селектор, и создаёт недостающие или удаляет лишние.',
    'A ReplicaSet is an object that says “there must be this many pods with these labels” and carries the template to create them from. The ReplicaSet controller counts the pods that match the selector and creates the missing ones or deletes the surplus.',
  ]),
  c('deep.deployment', 'deep.controllers', ['Deployment', 'Deployment'], [
    'Deployment — объект, который описывает приложение целиком: шаблон пода, число реплик и способ обновления. Контроллер Deployment не создаёт поды сам: для каждого шаблона он заводит набор реплик и двигает число реплик в старом и новом наборах, пока обновление не закончится.',
    'A Deployment is an object that describes an application as a whole: the pod template, the number of replicas and the way to update. The Deployment controller does not create pods itself: for every template it makes a ReplicaSet and moves the replica counts of the old and the new ReplicaSet until the update is done.',
  ]),
  // ── owners ──
  c('deep.owner-reference', 'deep.owners', ['ownerReferences', 'ownerReferences'], [
    '`metadata.ownerReferences` — список владельцев объекта: вид, имя и уникальный номер (`uid`) объекта, которому он принадлежит. Под, созданный набором реплик, носит ссылку на этот набор, а набор реплик — на свой Deployment. Ссылка с признаком `controller: true` называет того, кто объектом управляет, и такой владелец может быть только один.',
    '`metadata.ownerReferences` is the list of an object’s owners: the kind, the name and the unique number (`uid`) of the object it belongs to. A pod created by a ReplicaSet carries a reference to that ReplicaSet, and the ReplicaSet one to its Deployment. A reference marked `controller: true` names the one that manages the object, and there can be only one such owner.',
  ]),
  c('deep.gc', 'deep.owners', ['сборщик мусора', 'garbage collector'], [
    'Сборщик мусора (garbage collector) — контроллер в kube-controller-manager, который удаляет объекты, чьих владельцев больше нет. Когда вы удаляете Deployment, его наборы реплик и поды удаляет не kubectl, а сборщик мусора, двигаясь по ссылкам `ownerReferences`.',
    'The garbage collector is a controller in kube-controller-manager that deletes objects whose owners are gone. When you delete a Deployment, its ReplicaSets and pods are deleted not by kubectl but by the garbage collector, following the `ownerReferences` links.',
  ]),
  // ── the scheduler ──
  c('deep.scheduler', 'deep.scheduler-bind', ['планировщик', 'scheduler'], [
    'Планировщик (kube-scheduler) — программа управляющего слоя, которая выбирает узел для каждого нового пода. Он видит через watch поды с пустым полем `spec.nodeName`, подбирает подходящий узел и записывает его имя в под особым запросом, привязкой (Binding). Больше планировщик ничего не делает: контейнеры запускает kubelet того узла, чьё имя появилось в поде.',
    'The scheduler (kube-scheduler) is the control-plane program that picks a node for every new pod. Through a watch it sees pods with an empty `spec.nodeName`, finds a suitable node and writes its name into the pod with a special request, a Binding. The scheduler does nothing else: the containers are started by the kubelet of the node whose name appeared in the pod.',
  ]),
  // ── leases ──
  c('deep.lease', 'deep.leases', ['аренда', 'lease'], [
    'Аренда (Lease) — небольшой объект группы `coordination.k8s.io`, который говорит, кто сейчас держит некоторую роль: в нём записаны держатель (`holderIdentity`), срок аренды (`leaseDurationSeconds`) и время последнего продления (`renewTime`). Держатель продлевает аренду, переписывая `renewTime`; если продления не было дольше срока, аренда считается свободной.',
    'A Lease is a small object of the `coordination.k8s.io` group that says who holds some role right now: it records the holder (`holderIdentity`), the lease duration (`leaseDurationSeconds`) and the time of the last renewal (`renewTime`). The holder renews the lease by rewriting `renewTime`; if there has been no renewal for longer than the duration, the lease is considered free.',
  ]),
  c('deep.leader-election', 'deep.leases', ['выбор лидера', 'leader election'], [
    'Выбор лидера (leader election) — способ запустить несколько копий программы так, чтобы работала только одна. Каждая копия пытается записать своё имя в одну и ту же аренду, и запись удаётся только той, что успела первой, потому что API-сервер отвергает замену с устаревшим `resourceVersion`. Остальные копии ждут и следят за арендой.',
    'Leader election is a way to run several copies of a program so that only one of them works. Every copy tries to write its name into the same lease, and only the first one succeeds, because the API server rejects a replacement with a stale `resourceVersion`. The other copies wait and watch the lease.',
  ]),
  // ── server-side apply ──
  c('deep.ssa', 'deep.apply', ['server-side apply', 'server-side apply'], [
    'Server-side apply — способ применять манифест, при котором слияние с текущим объектом делает API-сервер, а не kubectl. Клиент отправляет манифест целиком запросом `PATCH` особого типа вместе со своим именем (field manager), а сервер запоминает, какие поля этот клиент задал, и считает их полями этого клиента.',
    'Server-side apply is a way of applying a manifest in which the API server, not kubectl, merges it with the current object. The client sends the whole manifest in a special kind of `PATCH` request together with its name (the field manager), and the server remembers which fields this client set and treats them as that client’s fields.',
  ]),
  c('deep.managed-fields', 'deep.apply', ['managedFields', 'managedFields'], [
    '`metadata.managedFields` — записи о том, какой клиент владеет какими полями объекта: имя клиента (`manager`), вид операции (`Apply` или `Update`) и список полей в записи `fieldsV1`. API-сервер ведёт эти записи при каждом изменении объекта, а не только при server-side apply.',
    '`metadata.managedFields` records which client owns which fields of an object: the client’s name (`manager`), the kind of operation (`Apply` or `Update`) and the list of fields in the `fieldsV1` entry. The API server keeps these records on every change of the object, not only on server-side apply.',
  ]),
];
