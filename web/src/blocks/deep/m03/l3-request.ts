// Module 3, lesson 3 «Окно приёма: путь запроса через kube-apiserver»
// (text-1.ru.md, Урок 3). Core idea: kubectl is a courier with HTTP requests,
// kube-apiserver is the only reception window to the filing cabinet, and every
// write passes the same counter: who you are, defaults, validation, rules,
// the write into etcd, the receipt. Authentication and authorization are
// named only; module 7 opens them.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, figure, look, quiz, realOnly, simOnly, step, summary, text } from './shared';

export const REQUEST_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m03-request-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит с запросом `kubectl apply -f shop.yaml`, который создаёт новый Deployment.', 'Put in order what happens to the request `kubectl apply -f shop.yaml` that creates a new Deployment.'),
    steps: [
      { id: 'http', text: bi('kubectl превращает файл в запрос HTTP к API-серверу', 'kubectl turns the file into an HTTP request to the API server') },
      { id: 'who', text: bi('API-сервер выясняет, кто прислал запрос и что ему разрешено', 'the API server finds out who sent the request and what they may do') },
      { id: 'defaults', text: bi('API-сервер дописывает значения по умолчанию', 'the API server fills in the defaults') },
      { id: 'validate', text: bi('API-сервер проверяет объект по схеме и по правилам кластера', 'the API server checks the object against the schema and the cluster’s rules') },
      { id: 'etcd', text: bi('объект записывается в etcd и получает номер версии', 'the object is written into etcd and gets a version number') },
      { id: 'reply', text: bi('kubectl получает ответ с сохранённым объектом и печатает `created`', 'kubectl gets the answer with the stored object and prints `created`') },
    ],
    concepts: ['deep.apiserver'],
  },
  mcq(
    'deep.q.m03-dry-run',
    bi('Команда `kubectl apply --dry-run=server -f shop.yaml` завершилась без ошибок. Что это гарантирует?', 'The command `kubectl apply --dry-run=server -f shop.yaml` finished without errors. What does that guarantee?'),
    options(
      [bi('Проверяет, принял бы сервер такой объект прямо сейчас: он прошёл значения по умолчанию, проверку схемы и правила кластера, но в etcd не записан.', 'That at this moment the server would accept such an object: it went through the defaults, schema validation and the cluster’s rules, but was not written into etcd.'), bi('Проверка на сервере проходит всю цепочку, кроме записи. Поэтому она ловит ошибки, которые kubectl на ноутбуке поймать не может.', 'A server-side check runs the whole chain except the write. That is why it catches errors kubectl on a laptop cannot catch.')],
      [bi('Что поды запустятся и станут готовыми.', 'That the pods will start and become ready.'), bi('Запуск подов — работа контроллеров и kubelet уже после записи. Сервер проверяет только сам бланк.', 'Starting pods is the work of controllers and the kubelet after the write. The server checks only the form itself.')],
      [bi('Только то, что файл написан правильным YAML и kubectl смог разобрать его на своей стороне, не обращаясь к серверу.', 'Only that the file is valid YAML and kubectl could parse it on its own side, without asking the server.'), bi('Это проверил бы kubectl сам, без сервера. Серверная проверка идёт дальше: схема, значения по умолчанию и правила кластера.', 'kubectl would check that by itself, without the server. A server-side check goes further: the schema, the defaults and the cluster’s rules.')],
    ),
    ['deep.apiserver'],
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
const NO_V = simOnly(
  'kubectl во вкладке собран без журнала запросов и флага `-v`, поэтому журнал запросов показывает симулятор; на настоящем кластере те же адреса видны через `kubectl get --raw`.',
  'The kubectl in the tab is built without the request log and the `-v` flag, so the simulator shows the request log; on the real cluster the same paths are visible through `kubectl get --raw`.',
  true,
);
const RAW = realOnly(
  'Симулятор не отвечает на произвольные запросы HTTP к API, поэтому `kubectl get --raw` проверяется только на настоящем кластере во вкладке.',
  'The simulator does not answer arbitrary HTTP requests to the API, so `kubectl get --raw` is checked only on the real cluster in the tab.',
);

export const requestPath: Lesson = {
  id: 'deep.request-path',
  block: 'deep',
  title: bi('Окно приёма: путь запроса через kube-apiserver', 'The reception window: a request’s path through kube-apiserver'),
  summary: bi(
    'kubectl — обычный клиент HTTP: каждая команда превращается в запросы к kube-apiserver. API-сервер — единственный, кто читает и пишет базу данных etcd, и каждый запрос на запись он проводит по одной цепочке: кто прислал и что ему разрешено, значения по умолчанию, проверка схемы и правил, запись в etcd, ответ. Проверка на сервере без записи (`--dry-run=server`) проходит ту же цепочку и останавливается перед etcd.',
    'kubectl is an ordinary HTTP client: every command becomes requests to kube-apiserver. The API server is the only one that reads and writes the etcd database, and it takes every write request through one chain: who sent it and what they may do, defaults, schema and rule checks, the write into etcd, the answer. A server-side check without a write (`--dry-run=server`) goes through the same chain and stops before etcd.',
  ),
  introduces: ['deep.apiserver', 'deep.kubectl'],
  uses: ['deep.api-object', 'deep.spec-status', 'deep.api-group', 'deep.k8s-namespace'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.apiConcepts, M.components, M.controlling, M.kubectlVerbosity], [M.ruComponents, M.apiConcepts, M.controlling]),
  sections: [
    text(
      'idea',
      'Бланки из прошлых уроков не попадают в картотеку сами. В ведомстве к картотеке не пускают посетителей: есть окно приёма, и только сотрудник за ним кладёт бумаги в шкаф и достаёт их оттуда. У окна всегда один и тот же порядок. Сотрудник смотрит паспорт и проверяет, можно ли вам подавать такие заявления. Потом дописывает в бланк то, что вы оставили пустым, но что обязано быть заполнено. Потом проверяет, правильно ли бланк заполнен. И только после этого подшивает его в дело и выдаёт расписку с номером.\n\nВ Kubernetes окно приёма — это [[deep.apiserver|kube-apiserver]], а шкаф — база данных etcd. Никто, кроме API-сервера, в etcd не ходит: ни kubectl, ни контроллеры, ни kubelet на узлах. Все они — посетители у окна. [[deep.kubectl|kubectl]] здесь курьер: он берёт ваш файл или вашу команду, превращает их в запрос HTTP и приносит ответ.',
      'The forms of the previous lessons do not get into the filing cabinet by themselves. In a government office visitors are not let near the cabinet: there is a reception window, and only the clerk behind it puts papers into the cabinet and takes them out. The window always follows the same order. The clerk looks at your passport and checks whether you may file this kind of application. Then they fill in what you left blank but what must be filled in. Then they check that the form is filled in correctly. Only after that do they file it and hand you a receipt with a number.\n\nIn Kubernetes the reception window is [[deep.apiserver|kube-apiserver]], and the cabinet is the etcd database. Nobody except the API server goes to etcd: not kubectl, not the controllers, not the kubelet on the nodes. All of them are visitors at the window. [[deep.kubectl|kubectl]] is the courier here: it takes your file or your command, turns it into an HTTP request and brings back the answer.',
      'hook',
    ),
    figure(
      'window',
      `
  вы ── kubectl ──HTTP──▶ ┌ kube-apiserver ─────────────────────┐      ┌──────┐
                          │ 1 кто вы и что вам можно            │      │      │
                          │ 2 значения по умолчанию             │      │ etcd │
                          │ 3 проверка схемы и правил кластера  │      │      │
                          │ 4 запись ─────────────────────────────────▶│      │
  вы ◀── kubectl ◀─────── │ 5 ответ: объект с номером версии    │      └──────┘
                          └─────────────────────────────────────┘
`,
      `
  you ── kubectl ──HTTP──▶ ┌ kube-apiserver ─────────────────────┐      ┌──────┐
                           │ 1 who you are, what you may do      │      │      │
                           │ 2 defaults                          │      │ etcd │
                           │ 3 schema and cluster-rule checks    │      │      │
                           │ 4 write ───────────────────────────────────▶│      │
  you ◀── kubectl ◀─────── │ 5 answer: the object with a version │      └──────┘
                           └─────────────────────────────────────┘
`,
    ),
    text(
      'courier',
      'Посмотрим на курьера в деле. Флаг `-v=6` заставляет kubectl печатать каждый запрос, который он отправил: метод HTTP, адрес и код ответа. Адрес вы уже умеете читать: группа, версия, пространство имён и ресурс. Флаг `--raw` делает обратное: он отправляет запрос по адресу, который вы написали сами, и печатает ответ сервера как есть, в JSON, без таблиц и форматирования.',
      'Watch the courier at work. The `-v=6` flag makes kubectl print every request it sends: the HTTP method, the path and the response code. You can already read the path: group, version, namespace and resource. The `--raw` flag does the opposite: it sends a request to a path you wrote yourself and prints the server’s answer as it is, in JSON, without tables or formatting.',
    ),
    step('courier-try', cluster({ files: { 'shop.yaml': SHOP } }), [
      {
        id: 'get',
        prompt: bi('Попросите список подов с флагом `-v=6` и найдите в выводе запрос, который отправил kubectl: метод `GET` и адрес коллекции подов в пространстве имён `default`.', 'Ask for the list of pods with the `-v=6` flag and find the request kubectl sent: the `GET` method and the path of the pod collection in the namespace `default`.'),
        check: { stdout: /verb="GET" url="https?:\/\/[^"]*\/api\/v1\/namespaces\/default\/pods/ },
        chips: 'kubectl get pods -v=6',
        concepts: ['deep.kubectl'],
        real: NO_V,
      },
      {
        id: 'post',
        prompt: bi('Создайте Deployment из файла `shop.yaml` командой `kubectl apply` с тем же флагом и найдите запрос, который его создал. Чем метод и адрес отличаются от чтения списка подов?', 'Create the Deployment from `shop.yaml` with `kubectl apply` and the same flag, and find the request that created it. How do the method and the path differ from reading the pod list?'),
        check: { stdout: /verb="POST" url="https?:\/\/[^"]*\/apis\/apps\/v1\/namespaces\/default\/deployments/ },
        chips: 'kubectl apply -f shop.yaml -v=6',
        concepts: ['deep.kubectl', 'deep.api-group'],
        real: NO_V,
      },
      {
        id: 'raw',
        prompt: bi('Запросите тот же список подов сами, без kubectl в роли переводчика: командой `kubectl get --raw` по адресу коллекции. Ответ придёт в JSON, с видом `PodList`.', 'Request the same list of pods yourself, without kubectl as a translator: with `kubectl get --raw` and the collection’s path. The answer comes in JSON, with the kind `PodList`.'),
        check: { stdout: /"kind":\s*"PodList"/ },
        chips: 'kubectl get --raw /api/v1/namespaces/default/pods',
        concepts: ['deep.kubectl', 'deep.apiserver'],
        real: RAW,
      },
    ]),
    ...look(
      'look-desk',
      'deep.request-desk',
      bi(
        'Модель показывает окно приёма в работе. Слева kubectl отправляет бланк в конверте, за стеклом kube-apiserver его по очереди смотрят три окна: права, значения по умолчанию и проверка схемы, а справа стоит etcd. Подпись над холстом на каждом шаге объясняет, что сделало очередное окно. Начните с создания Deployment и найдите шаг, на котором у объекта появляется resourceVersion. Потом поменяйте команду на чтение и на проверку без записи и сравните, через какие окна проходит запрос. Напоследок сломайте бланк или права и найдите окно, которое вернёт запрос.\n\nНа последнем шаге появляется kube-controller-manager. Это программа управляющего слоя, а в пятом уроке мы назовём такие программы контроллерами. О новом бланке он узнаёт не из etcd, а от API-сервера, на изменения в котором подписан. Правила кластера модель не показывает: их вместе с правами подробно разбирает модуль 7.',
        'The model shows the reception window at work. On the left kubectl sends a form in an envelope, behind the glass three windows of kube-apiserver look at it in turn: permissions, defaults and schema validation, and on the right stands etcd. At every step the caption above the canvas explains what the window has just done. Start with creating a Deployment and find the step at which the object gets its resourceVersion. Then switch the command to a read and to a check without a write, and compare which windows the request passes. Finally break the form or the permissions and find the window that sends the request back.\n\nAt the last step kube-controller-manager appears. It is a control-plane program, and in lesson five we will call such programs controllers. It learns about the new form not from etcd but from the API server, whose changes it watches. The model does not show the cluster’s rules: module 7 covers them together with permissions.',
      ),
      bi('Шаги переключаются кнопками над схемой или идут сами по кнопке «Проиграть». Переключатель «Какую команду выполнить» меняет запрос. Флажки в группе «Сломать» отправляют бланк с ошибкой схемы или от пользователя без прав, и схема останавливается с настоящим ответом сервера. Щелчок по окну, по etcd или по конверту открывает карточку с командой, которой это видно на кластере.', 'The buttons above the diagram switch the steps, or “Play” runs them. The “Which command to run” switch changes the request. The checkboxes under “Break it” send a form with a schema error or from a user without rights, and the diagram stops with the server’s real answer. Click a window, etcd or the envelope to open a card with the command that shows it on a cluster.'),
    ),
    text(
      'stations',
      'Две станции в середине цепочки полезно увидеть в терминале. Значения по умолчанию сервер дописывает сам: в манифесте пода вы пишете имя и образ, а в сохранённом объекте появляются `restartPolicy: Always`, `imagePullPolicy: IfNotPresent`, `terminationGracePeriodSeconds: 30` и ещё десяток полей. Проверку схемы сервер тоже делает сам, и её сообщение начинается со слов `is invalid` и называет поле.\n\nОбе станции можно пройти, ничего не записывая в etcd: флаг `--dry-run=server` отправляет запрос через всю цепочку, а перед записью сервер останавливается и возвращает объект, каким он был бы сохранён. Этим пользуются, чтобы проверить манифест до выкладки. Права и правила кластера в этом уроке пропускаем: их разбирает модуль 7. Правила бывают двух видов: одни дописывают объект и работают до проверки схемы, другие только проверяют его и работают после неё.',
      'Two stations in the middle of the chain are worth seeing in the terminal. The server fills in defaults itself: in a pod manifest you write a name and an image, and the stored object gets `restartPolicy: Always`, `imagePullPolicy: IfNotPresent`, `terminationGracePeriodSeconds: 30` and a dozen more fields. The server also runs the schema validation itself, and its message contains the words `is invalid` and names the field.\n\nYou can go through both stations without writing anything into etcd: the `--dry-run=server` flag sends the request through the whole chain, and before the write the server stops and returns the object as it would have been stored. People use it to check a manifest before a rollout. Permissions and the cluster’s rules are skipped in this lesson: module 7 covers them. The rules come in two kinds: some modify the object and run before the schema check, others only check it and run after.',
    ),
    step('stations-try', cluster(), [
      {
        id: 'defaults',
        prompt: bi('Проведите под `probe` из образа `trainer/web:1.0` через всю цепочку без записи и выведите его в YAML. Найдите поля, которых вы не задавали, например `imagePullPolicy`. Под при этом создаваться не должен.', 'Take the pod `probe` from the image `trainer/web:1.0` through the whole chain without a write and print it as YAML. Find fields you did not set, such as `imagePullPolicy`. The pod must not be created.'),
        check: {
          when: 'k8s.pods[name=probe]#=0',
          stdout: /imagePullPolicy: IfNotPresent/,
          fail: [{ if: 'k8s.pods[name=probe]#>=1', say: bi('Под `probe` записан в кластер: запрос прошёл до конца. Удалите его командой `kubectl delete pod probe` и повторите проверку с флагом `--dry-run=server`.', 'The pod `probe` has been written into the cluster: the request went all the way. Delete it with `kubectl delete pod probe` and repeat the check with `--dry-run=server`.') }],
        },
        chips: 'kubectl run probe --image=trainer/web:1.0 --dry-run=server -o yaml',
        hints: { H1: bi('Флаг `--dry-run=client` проверяет запрос на ноутбуке, и сервер в нём ничего не дописывает. Нужна проверка на сервере.', 'The `--dry-run=client` flag checks the request on the laptop, and the server adds nothing to it. You need a server-side check.') },
        concepts: ['deep.apiserver'],
      },
      {
        id: 'invalid',
        prompt: bi('Попробуйте создать Deployment `bad` из образа `trainer/web:1.0` с минус одной репликой и прочитайте, какая станция вернула запрос и какое поле она назвала.', 'Try to create the Deployment `bad` from the image `trainer/web:1.0` with minus one replica, and read which station sent the request back and which field it named.'),
        check: { when: 'k8s.objects[kind=Deployment][metadata.name=bad]#=0', stdout: /spec\.replicas: Invalid value: -1/ },
        chips: 'kubectl create deployment bad --image=trainer/web:1.0 --replicas=-1',
        concepts: ['deep.apiserver'],
        real: IMG,
      },
    ]),
    text(
      'map',
      'Теперь видно главное правило устройства кластера. У окна стоят все: kubectl с запросами людей, контроллеры за списками объектов и с новыми бланками, планировщик (ему посвящён седьмой урок) с именем узла для пода, kubelet каждого узла за подами своего узла и с отчётами о них. Друг с другом они не разговаривают. Всё, что один хочет сообщить другому, он записывает в объект через API-сервер, а другой узнаёт об этом по подписке. Поэтому любую из этих программ можно перезапустить, и она продолжит с того, что записано. Этот порядок общения через объекты встретится в каждом следующем уроке.',
      'Now the main rule of the cluster’s design is visible. Everyone stands at the window: kubectl with people’s requests, controllers coming for lists of objects and with new forms, the scheduler (lesson seven is about it) with a node name for a pod, each node’s kubelet coming for the pods of its node and with reports on them. They do not talk to each other. Whatever one wants to tell another, it writes into an object through the API server, and the other learns about it through a watch. That is why any of these programs can be restarted and will carry on from what is written. This way of talking through objects comes up in every following lesson.',
    ),
    quiz('check', 'deep.q.m03-request-order', 'deep.q.m03-dry-run'),
    summary(
      'kubectl — курьер, который превращает команды в запросы HTTP. kube-apiserver — единственное окно к etcd, и каждую запись он проводит по одной цепочке: личность и права, значения по умолчанию, проверка схемы и правил, запись, ответ. Флаг `--dry-run=server` проходит цепочку без записи. В следующем уроке заглянем в шкаф: как etcd хранит версии объектов и как программы управляющего слоя узнают об изменениях.',
      'kubectl is a courier that turns commands into HTTP requests. kube-apiserver is the only window to etcd, and it takes every write through one chain: identity and permissions, defaults, schema and rule checks, the write, the answer. The `--dry-run=server` flag goes through the chain without the write. In the next lesson we look inside the cabinet: how etcd keeps versions of objects and how the control-plane components learn about changes.',
    ),
  ],
};
