// Module 3, lesson 1 «Объект API: бланк заказа» (text-1.ru.md, Урок 1).
// Core idea first: a cluster is a pile of order forms and workers who read
// them; spec is the order, status is the worker's note. Then a Deployment as
// such a form, its parts and who writes them, and the API's groups.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, figure, howto, look, quiz, step, summary, text } from './shared';

export const API_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-status-writer',
    bi('Вы поменяли в Deployment поле `status.replicas` на 10 и сохранили объект. Что произойдёт?', 'You change `status.replicas` of a Deployment to 10 and save the object. What happens?'),
    options(
      [bi('Ничего не изменится: сервер примет запись без ошибки, но `status` оставит прежним, и подов не прибавится.', 'Nothing: the server silently keeps the old `status`, and no pods are added.'), bi('При обычной записи объекта сервер не трогает `status`: это поле меняют только через отдельный адрес `/status`. Даже если записать туда, контроллер на следующем проходе цикла перепишет число фактическим.', 'On an ordinary write of the object the server leaves `status` alone: this field is changed only through the separate `/status` path. Even if you write there, the controller overwrites the number with the actual one on its next round.')],
      [bi('Kubernetes увидит в отчёте десять реплик и запустит ещё семь подов.', 'Kubernetes sees ten replicas in the report and starts seven more pods.'), bi('Число подов задаёт `spec.replicas`. Поле `status` только сообщает, что получилось.', 'The number of pods is set by `spec.replicas`. The `status` field only reports what came out.')],
      [bi('API-сервер вернёт ошибку проверки схемы.', 'The API server returns a schema validation error.'), bi('Ошибки не будет: сервер примет запись, только поле `status` в ней пропустит.', 'There is no error: the server accepts the write and simply skips the `status` field in it.')],
    ),
    ['deep.spec-status'],
  ),
  mcq(
    'deep.q.m03-group',
    bi('В манифесте написано `apiVersion: apps/v1` и `kind: Deployment`. По какому адресу kubectl попросит список таких объектов в пространстве имён `shop`?', 'A manifest says `apiVersion: apps/v1` and `kind: Deployment`. At which path does kubectl ask for the list of such objects in the namespace `shop`?'),
    options(
      '`/apis/apps/v1/namespaces/shop/deployments`',
      ['`/api/v1/namespaces/shop/deployments`', bi('Адрес `/api/v1` принадлежит основной группе без имени, а Deployment лежит в группе `apps`, адреса которой начинаются с `/apis/apps`.', 'The path `/api/v1` belongs to the unnamed core group, while a Deployment lives in the `apps` group, whose paths begin with `/apis/apps`.')],
      ['`/apis/apps/v1/namespaces/shop/Deployment`', bi('В адресе стоит ресурс, а не вид: имя во множественном числе и строчными буквами, `deployments`.', 'The path holds the resource, not the kind: the plural lower-case name, `deployments`.')],
    ),
    ['deep.api-group'],
  ),
];

const SHOP = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 2
  selector:
    matchLabels:
      app: shop
  template:
    metadata:
      labels:
        app: shop
    spec:
      containers:
        - name: web
          image: trainer/web:1.0
`;

const IMG = { images: ['trainer/web:1.0'] };

export const apiObjects: Lesson = {
  id: 'deep.api-objects',
  block: 'deep',
  title: bi('Объект API: бланк заказа', 'The API object: an order form'),
  summary: bi(
    'Кластер Kubernetes хранит записи о том, что должно быть, и держит программы, которые эти записи исполняют. Такая запись называется объектом API. В поле spec объекта автор пишет, чего хочет, а в поле status исполнитель пишет, что получилось; разницу между ними кластер и устраняет. Объекты разложены по группам API, а адрес объекта складывается из группы, версии и ресурса.',
    'A Kubernetes cluster stores records of what should be and runs programs that carry these records out. Such a record is called an API object. In the object’s spec field the author writes what they want, in the status field the worker writes what came out, and the cluster removes the difference between them. Objects are sorted into API groups, and an object’s path is made of the group, the version and the resource.',
  ),
  introduces: ['deep.api-object', 'deep.spec-status', 'deep.api-group'],
  uses: ['deep.manifest', 'deep.configmap'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.objects, M.apiConcepts, M.apiOverview], [M.ruObjects, M.objects, M.apiConcepts]),
  sections: [
    text(
      'idea',
      'Во втором модуле вы положили описание пода в каталог манифестов, и kubelet сам довёл узел до написанного: вы не приказывали ему запустить контейнер, а описали, что должно работать. Так устроен весь Kubernetes, и это главное, что нужно понять в этом модуле. Вы не говорите кластеру, что сделать, а заполняете бланк, в котором описано, что должно быть, и кладёте его в общую картотеку. Дальше бланк читают исполнители, у каждого из которых своя часть работы, и доводят мир до написанного.\n\nПредставьте мастерскую по ремонту. Клиент заполняет бланк заказа: «два одинаковых ключа по образцу». Мастер берёт бланк из ящика, работает и делает на полях пометку: «готов один ключ». Пока пометка расходится с заказом, у мастера есть работа. Если клиент исправит в бланке «два» на «три», мастер увидит это при следующем взгляде на бланк и сделает третий ключ. Клиент не ходит за мастером и не командует им.\n\nВ Kubernetes такой бланк называется [[deep.api-object|объектом API]], картотека — базой данных кластера, а исполнители — программами control plane, о которых этот модуль и рассказывает. Заказ записан в поле `spec`, пометка мастера — в поле `status`.',
      'In module 2 you put a pod description into the manifest directory, and the kubelet brought the node in line with it by itself: you did not order it to start a container, you described what should run. All of Kubernetes works this way, and this is the main thing to understand in this module. You do not tell the cluster what to do. You fill in a form that describes what should be and put it into a shared filing cabinet. Then workers, each with their own kind of form, read it and bring the world in line with it.\n\nPicture a repair shop. A customer fills in an order form: “two identical keys cut from this one”. The locksmith takes the form from the tray, works and writes a note in the margin: “one key ready”. While the note differs from the order, the locksmith has work to do. If the customer corrects “two” to “three” on the form, the locksmith sees it the next time he looks at the form and cuts a third key. The customer does not follow the locksmith around giving orders.\n\nIn Kubernetes such a form is called an [[deep.api-object|API object]], the filing cabinet is the cluster’s database, and the workers are the control-plane programs this module is about. The order is written in the `spec` field, the locksmith’s note in the `status` field.',
      'hook',
    ),
    figure(
      'form',
      `
  Бланк (объект API)
  ┌──────────────────────────┐
  │ kind: Deployment         │   какой это бланк
  │ metadata:  name: shop    │   чей бланк и какой именно
  │ spec:      replicas: 2   │   ← пишет заказчик: заказ
  │ status:    readyReplicas │   ← пишет исполнитель: пометка
  └──────────────────────────┘
`,
      `
  Order form (API object)
  ┌──────────────────────────┐
  │ kind: Deployment         │   what kind of form
  │ metadata:  name: shop    │   whose form, which one
  │ spec:      replicas: 2   │   ← the customer writes: the order
  │ status:    readyReplicas │   ← the worker writes: the note
  └──────────────────────────┘
`,
    ),
    howto(
      'first-how',
      'В терминале ниже работает кластер Kubernetes. Переключатель над терминалом выбирает, где он работает: в симуляторе или настоящим control planeм Kubernetes 1.37 прямо во вкладке браузера. Цели одинаковы в обоих случаях; на настоящем кластере поды запускаются дольше, секунд за десять.',
      'The terminal below runs a Kubernetes cluster. The switch above the terminal picks where it runs: in the simulator, or as the real Kubernetes 1.37 control plane right in the browser tab. The goals are the same in both; on the real cluster pods take longer to start, about ten seconds.',
    ),
    step(
      'first',
      cluster({ files: { 'shop.yaml': SHOP } }),
      [
        {
          id: 'apply',
          prompt: bi('В домашнем каталоге лежит бланк `shop.yaml` с заказом на два пода. Передайте его кластеру командой `kubectl apply -f shop.yaml`.', 'The home directory has the form `shop.yaml` with an order for two pods. Hand it to the cluster with `kubectl apply -f shop.yaml`.'),
          check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=1' },
          chips: 'kubectl apply -f shop.yaml',
          concepts: ['deep.api-object'],
          real: IMG,
        },
        {
          id: 'yaml',
          prompt: bi('Посмотрите на бланк в том виде, в каком его хранит кластер: `kubectl get deployment shop -o yaml`. Найдите в выводе поле `spec`, которое вы написали сами, и поле `status`, которого в файле не было.', 'Look at the form as the cluster stores it: `kubectl get deployment shop -o yaml`. Find the `spec` field you wrote yourself and the `status` field that was not in the file.'),
          check: { stdout: /^status:/m },
          chips: 'kubectl get deployment shop -o yaml',
          concepts: ['deep.spec-status'],
          real: IMG,
        },
        {
          id: 'scale',
          prompt: bi('Исправьте заказ: подов должно быть три. Поменяйте в `shop.yaml` число `replicas` и снова примените файл, а потом убедитесь, что поле `status.readyReplicas` догнало заказ.', 'Change the order: there must be three pods. Change `replicas` in `shop.yaml`, apply the file again, then make sure that `status.readyReplicas` has caught up with the order.'),
          check: {
            when: 'k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=3 && k8s.objects[kind=Deployment][metadata.name=shop].status.readyReplicas=3',
            fail: [{ if: 'k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=3', say: bi('Заказ уже исправлен, а исполнители ещё работают: подождите несколько секунд и посмотрите `status` снова.', 'The order is changed and the workers are still at it: wait a few seconds and look at `status` again.') }],
          },
          chips: 'kubectl apply -f shop.yaml',
          hints: { H1: bi('Поле `replicas` стоит в разделе `spec`. Файл можно поправить редактором `nano shop.yaml` или командой `sed -i \'s/replicas: 2/replicas: 3/\' shop.yaml`.', 'The `replicas` field is in the `spec` section. Edit the file with `nano shop.yaml` or with `sed -i \'s/replicas: 2/replicas: 3/\' shop.yaml`.') },
          concepts: ['deep.spec-status'],
          real: IMG,
        },
      ],
    ),
    text(
      'parts',
      'Теперь, когда бланк у вас перед глазами, разберём его части. Поле `kind` называет вид бланка: Deployment, Pod, [[deep.configmap|ConfigMap]]. Бланк, записанный в файл, — это [[deep.manifest|манифест]] из второго модуля. Поле `apiVersion` называет версию схемы, по которой бланк заполнен. В `metadata` лежат имя и служебные отметки картотеки: уникальный номер `uid`, время создания и номер версии `resourceVersion`, о котором будет отдельный урок. Эти отметки ставит API-сервер, вы их не пишете.\n\nДальше идут заказ и пометка. Поле `spec` пишет тот, кто ставит задачу: вы или программа, которая сама заказывает работу другим. Поле `status` пишет исполнитель: программа control plane, которую в пятом уроке мы назовём контроллером, или kubelet на узле. Когда вы поменяли `replicas` на три, сначала изменился только `spec`, а `status` догнал его через несколько секунд, когда исполнители сделали свою работу. Это разделение и позволяет кластеру работать без команд: любая программа кластера сравнивает два поля и видит, есть ли работа.\n\nСхема в разделе «Подробнее» ниже показывает бланк целиком и отмечает цветом, кто пишет каждую его часть. Это справочная картинка: к ней удобно вернуться, когда в следующих уроках появятся `ownerReferences` и `managedFields`.',
      'Now that the form is in front of you, let’s go through its parts. The `kind` field names the kind of form: Deployment, Pod, [[deep.configmap|ConfigMap]]. A form written to a file is the [[deep.manifest|manifest]] of module 2. The `apiVersion` field names the version of the schema the form follows. `metadata` holds the name and the filing cabinet’s marks: the unique number `uid`, the creation time and the version number `resourceVersion`, which gets a lesson of its own. The API server puts these marks; you do not write them.\n\nThen come the order and the note. Whoever sets the task writes `spec`: you, or a program that orders work from others itself. The worker writes `status`: a control-plane program, which lesson five will call a controller, or the kubelet on the node. When you changed `replicas` to three, at first only `spec` changed, and `status` caught up a few seconds later, when the workers had done their job. This split is what lets the cluster work without commands: any program in the cluster compares the two fields and sees whether there is work.\n\nThe diagram under “More detail” below shows the whole form and colours each part by who writes it. It is a reference picture: come back to it when `ownerReferences` and `managedFields` appear in later lessons.',
    ),
    ...look(
      'look-form',
      'deep.d.api-object',
      bi(
        'Схема раскладывает тот же Deployment `shop`, который вы только что видели в выводе `kubectl get -o yaml`, на части и для каждой называет, кто её пишет: вы пишете вид, имя, метки и `spec`, kube-apiserver добавляет служебные поля, а контроллер заполняет `status`. Начните с двух нижних блоков, `spec` и `status`: это две половины бланка из примера с мастерской.',
        'The diagram takes the same Deployment `shop` you have just seen in the output of `kubectl get -o yaml` apart and names who writes each part: you write the kind, the name, the labels and `spec`, kube-apiserver adds the housekeeping fields, and the controller fills in `status`. Start with the two bottom blocks, `spec` and `status`: they are the two halves of the form from the repair shop example.',
      ),
      bi('Щелчок по любому полю открывает карточку: что это поле значит, кто его пишет и какой командой его увидеть. Переключатель «Адрес: путь запроса и ключ etcd» вместо авторов показывает, как из apiVersion, вида, пространства имён и имени складываются адрес запроса и ключ объекта в etcd.', 'Click any field to open a card: what the field means, who writes it and which command shows it. The “Address: the request path and the etcd key” switch replaces the authors with how apiVersion, the kind, the namespace and the name make up the request path and the object’s key in etcd.'),
    ),
    text(
      'groups',
      'Видов бланков в кластере много, и их разложили по группам. Основные виды, без которых кластер не работает, — Pod, ConfigMap, Namespace, Node — лежат в основной группе, у которой нет имени, поэтому у них `apiVersion: v1`. Deployment и наборы реплик лежат в группе `apps`, отсюда `apps/v1`. Группы позволяют развивать части API независимо и добавлять в кластер свои виды объектов, это тема восьмого модуля.\n\nВ адресе запроса стоит не вид, а [[deep.api-group|ресурс]]: имя коллекции во множественном числе и строчными буквами. Список подов в пространстве имён `default` лежит по адресу `/api/v1/namespaces/default/pods`, а список Deployment — по адресу `/apis/apps/v1/namespaces/default/deployments`. Таблицу всех ресурсов кластера с их группами печатает `kubectl api-resources`, а описание любого поля любого вида даёт `kubectl explain`.',
      'There are many kinds of forms in a cluster, and they are sorted into groups. The basic kinds the cluster cannot work without — Pod, ConfigMap, Namespace, Node — are in the core group, which has no name, so they have `apiVersion: v1`. Deployments and ReplicaSets are in the `apps` group, hence `apps/v1`. Groups let parts of the API evolve independently and let you add your own kinds of objects to a cluster, which is the topic of module 8.\n\nA request path holds not the kind but the [[deep.api-group|resource]]: the name of the collection, plural and lower-case. The list of pods in the namespace `default` is at `/api/v1/namespaces/default/pods`, and the list of Deployments at `/apis/apps/v1/namespaces/default/deployments`. `kubectl api-resources` prints the table of all the cluster’s resources with their groups, and `kubectl explain` describes any field of any kind.',
    ),
    step('groups-try', cluster(), [
      {
        id: 'resources',
        prompt: bi('Выведите таблицу ресурсов кластера и найдите в ней Deployment: в какой он группе и какое у него короткое имя?', 'Print the table of the cluster’s resources and find Deployment in it: which group is it in, and what is its short name?'),
        check: { stdout: /deployments\s+deploy\s+apps\/v1/ },
        chips: 'kubectl api-resources',
        concepts: ['deep.api-group'],
      },
      {
        id: 'explain',
        prompt: bi('Прочитайте описание поля `replicas` в `spec` Deployment прямо из кластера.', 'Read the description of the `replicas` field in a Deployment’s `spec` straight from the cluster.'),
        check: { stdout: /FIELD:\s+replicas/ },
        chips: 'kubectl explain deployment.spec.replicas',
        concepts: ['deep.api-object'],
      },
    ]),
    quiz('check', 'deep.q.m03-status-writer', 'deep.q.m03-group'),
    summary(
      'Объект API — это бланк в картотеке кластера: вид, имя, заказ в `spec` и пометка исполнителя в `status`. Вы пишете заказ, исполнители пишут пометку, и пока они расходятся, у кластера есть работа. Бланки разложены по группам API, а адрес коллекции складывается из группы, версии и ресурса. В следующем уроке бланки разложим по папкам и научимся находить нужные по меткам.',
      'An API object is a form in the cluster’s filing cabinet: a kind, a name, an order in `spec` and the worker’s note in `status`. You write the order, the workers write the note, and while they differ, the cluster has work. Forms are sorted into API groups, and a collection’s path is made of the group, the version and the resource. In the next lesson we put the forms into folders and learn to find them by labels.',
    ),
  ],
};
