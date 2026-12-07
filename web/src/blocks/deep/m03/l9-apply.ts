// Module 3, lesson 9 «Подписи на полях: server-side apply и managedFields»
// (text-1.ru.md, Урок 9). Core idea: a shared form where every line carries
// the signature of whoever filled it; the API server keeps these signatures
// (managedFields) and refuses to let one client silently overwrite another's
// line. Everything here needs the real API server.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, howto, look, quiz, realOnly, step, summary, text } from './shared';
import { RECORDED } from './recorded';

export const APPLY_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-ssa-conflict',
    bi('Число реплик Deployment меняет автоматика под именем `autoscaler`. Вы применяете `kubectl apply --server-side` с манифестом, в котором `replicas: 2`, а сейчас в объекте 5. Что ответит сервер?', 'An automated client named `autoscaler` changes a Deployment’s replicas. You run `kubectl apply --server-side` with a manifest that has `replicas: 2`, and the object now has 5. What does the server answer?'),
    options(
      [bi('Конфликт: полем `.spec.replicas` владеет `autoscaler`, и объект не изменится.', 'A conflict: `.spec.replicas` is owned by `autoscaler`, and the object does not change.'), bi('Сервер помнит, кто задал поле последним, и не даёт другому клиенту затереть чужое значение без предупреждения.', 'The server remembers who set the field last and does not let a different value silently overwrite it.')],
      [bi('Сервер запишет 2, потому что манифест применяли позже.', 'The server writes 2, because the manifest was applied later.'), bi('Так работает обычный `kubectl apply` на стороне клиента. Server-side apply сначала сверяет владельцев полей.', 'That is how a plain client-side `kubectl apply` works. Server-side apply first checks the owners of the fields.')],
      [bi('Сервер оставит 5, а остальные поля применит, ничего не сообщив о конфликте.', 'The server keeps 5 and silently applies the other fields.'), bi('Сервер ничего не пропускает без сообщения: при конфликте он не меняет объект вовсе и называет спорное поле.', 'The server skips nothing silently: on a conflict it does not change the object at all and names the disputed field.')],
    ),
    ['deep.ssa'],
  ),
  mcq(
    'deep.q.m03-managed',
    bi('Где API-сервер хранит сведения о том, какой клиент владеет каким полем объекта?', 'Where does the API server keep the record of which client owns which field of an object?'),
    options(
      [bi('В `metadata.managedFields` самого объекта.', 'In the object’s own `metadata.managedFields`.'), bi('Записи о владельцах хранятся вместе с объектом и обновляются при каждой его записи. kubectl скрывает их, пока не попросить `--show-managed-fields`.', 'The ownership records are stored with the object and updated on every write of it. kubectl hides them unless you ask with `--show-managed-fields`.')],
      [bi('В аннотации `kubectl.kubernetes.io/last-applied-configuration`.', 'In the `kubectl.kubernetes.io/last-applied-configuration` annotation.'), bi('Эту аннотацию пишет обычный `kubectl apply` на стороне клиента. Она хранит последний манифест, но не говорит, кто владеет полями.', 'A plain client-side `kubectl apply` writes this annotation. It keeps the last manifest but does not say who owns the fields.')],
      [bi('В отдельной базе kube-controller-manager.', 'In a separate database of kube-controller-manager.'), bi('Кроме etcd, у control plane баз нет, а владельцев полей ведёт API-сервер.', 'The control plane has no database other than etcd, and the API server keeps the field owners.')],
    ),
    ['deep.managed-fields'],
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

const SSA = realOnly(
  'Симулятор не ведёт записи о владельцах полей и не выполняет server-side apply, поэтому задание проверяется только на настоящем кластере во вкладке.',
  'The simulator keeps no records of field owners and does not run server-side apply, so the task is checked only on the real cluster in the tab.',
);
const SSA_IMG = { ...SSA, images: ['trainer/web:1.0'] };

export const apply: Lesson = {
  id: 'deep.apply',
  block: 'deep',
  title: bi('Подписи на полях: server-side apply и managedFields', 'Signatures on the fields: server-side apply and managedFields'),
  summary: bi(
    'Один объект часто правят несколько клиентов: человек манифестом, автоматика числом реплик, контроллер своими полями. API-сервер ведёт в metadata.managedFields записи о том, кто какое поле задал. При server-side apply слияние делает сервер, и если поле задал другой клиент с другим значением, сервер отвечает конфликтом, а не затирает его. Конфликт решают флагом --force-conflicts или тем, что убирают поле из своего манифеста.',
    'One object is often edited by several clients: a person with a manifest, an automated client with the replica count, a controller with its own fields. The API server keeps records in metadata.managedFields of who set which field. With server-side apply the server does the merge, and if another client set a field to a different value, the server answers with a conflict instead of overwriting it. The conflict is resolved with the --force-conflicts flag or by removing the field from your manifest.',
  ),
  introduces: ['deep.ssa', 'deep.managed-fields'],
  uses: ['deep.kubectl', 'deep.apiserver', 'deep.spec-status', 'deep.deployment', 'deep.k8s-controller'],
  tier: 'core',
  minutes: 37,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab)',
  sources: src([M.ssa, M.apiConcepts]),
  sections: [
    text(
      'idea',
      'Вернёмся к бланку из первого урока. Пока его заполняет один человек, споров нет. Но в рабочем кластере бланк Deployment правят несколько клиентов: вы задаёте образ и метки, автоматика меняет число реплик под нагрузку, контроллер пишет свои поля. Если вы снова примените свой старый манифест с `replicas: 2`, а автоматика только что поставила пять, кто прав?\n\nПредставьте общий бланк, где у каждой строки стоит подпись того, кто её заполнил. Если бухгалтер исправил количество и расписался, а вы приносите старую копию со своим числом, секретарь не станет переписывать строку, ничего вам не сказав. Он покажет подпись бухгалтера и спросит, чьё число верное: либо вы забираете строку себе, либо оставляете её бухгалтеру и больше на неё не претендуете.\n\nВ Kubernetes подписи хранятся в поле [[deep.managed-fields|managedFields]] каждого объекта, а секретарём работает API-сервер. Способ применять манифест, при котором сервер сверяет подписи, называется [[deep.ssa|server-side apply]].',
      'Let’s go back to the form of the first lesson. While one person fills it in, there are no disputes. But in a production cluster several clients edit a Deployment’s form: you set the image and the labels, an automated client changes the replica count with the load, a controller writes its own fields. If you apply your old manifest with `replicas: 2` again, and the autoscaler has just set five, who is right?\n\nPicture a shared form where every line carries the signature of whoever filled it in. If the accountant corrected the quantity and signed it, and you bring an old copy with your own number, the clerk does not quietly overwrite the line: they show the accountant’s signature and asks whose number is right: either you take the line over, or you leave it to the accountant and no longer claim it.\n\nIn Kubernetes the signatures are kept in the [[deep.managed-fields|managedFields]] field of every object, and the API server is the clerk. The way of applying a manifest in which the server checks the signatures is called [[deep.ssa|server-side apply]].',
      'hook',
    ),
    howto(
      'sign-how',
      'Все задания этого урока работают только на настоящем кластере во вкладке: переключите среду над терминалом. В домашнем каталоге лежит `shop.yaml` с Deployment на две реплики.',
      'All tasks of this lesson work only on the real cluster in the tab: switch the environment above the terminal. The home directory holds `shop.yaml` with a Deployment of two replicas.',
    ),
    step('sign', cluster({ files: { 'shop.yaml': SHOP } }), [
      {
        id: 'ssa',
        prompt: bi('Примените `shop.yaml` способом server-side apply. kubectl ответит словом `serverside-applied`.', 'Apply `shop.yaml` with server-side apply. kubectl answers with the word `serverside-applied`.'),
        check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=1', stdout: /serverside-applied/ },
        chips: 'kubectl apply --server-side -f shop.yaml',
        concepts: ['deep.ssa'],
        real: { ...SSA_IMG, sample: RECORDED.ssa },
      },
      {
        id: 'fields',
        prompt: bi('Выведите Deployment в YAML вместе с подписями и найдите в `managedFields` запись с операцией `Apply`: это ваша подпись под полями манифеста. Найдите и другие записи: чьи они?', 'Print the Deployment as YAML together with the signatures and find the entry with the `Apply` operation in `managedFields`: that is your signature under the manifest’s fields. Find the other entries too: whose are they?'),
        check: { stdout: /managedFields:[\s\S]*operation: Apply/ },
        chips: 'kubectl get deployment shop -o yaml --show-managed-fields',
        concepts: ['deep.managed-fields'],
        real: { ...SSA_IMG, sample: RECORDED.fields },
      },
      {
        id: 'other',
        prompt: bi('Сыграйте роль автоматики: поменяйте число реплик на пять от имени клиента `autoscaler` командой `kubectl patch deployment shop -p \'{"spec":{"replicas":5}}\' --field-manager=autoscaler`.', 'Play the role of the autoscaler: change the replicas to five as the client `autoscaler` with `kubectl patch deployment shop -p \'{"spec":{"replicas":5}}\' --field-manager=autoscaler`.'),
        check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=5' },
        chips: 'kubectl patch deployment shop -p \'{"spec":{"replicas":5}}\' --field-manager=autoscaler',
        concepts: ['deep.managed-fields'],
        real: { ...SSA_IMG, sample: RECORDED.other },
      },
      {
        id: 'conflict',
        prompt: bi('Примените свой старый `shop.yaml` способом server-side apply ещё раз и прочитайте ответ: какое поле спорное и с кем.', 'Apply your old `shop.yaml` with server-side apply once more and read the answer: which field is disputed, and with whom.'),
        check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=5', stdout: /conflict with "autoscaler"[\s\S]*\.spec\.replicas/ },
        chips: 'kubectl apply --server-side -f shop.yaml',
        concepts: ['deep.ssa'],
        real: { ...SSA_IMG, sample: RECORDED.ssaConflict },
      },
      {
        id: 'force',
        prompt: bi('Решите спор в свою пользу: заберите поле себе флагом `--force-conflicts`. Число реплик вернётся к двум, а подпись под `replicas` станет вашей.', 'Settle the dispute in your favour: take the field with the `--force-conflicts` flag. The replicas go back to two, and the signature under `replicas` becomes yours.'),
        check: { when: "k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=2 && term.main[line~'--force-conflicts']#>=1", stdout: /serverside-applied/ },
        chips: 'kubectl apply --server-side --force-conflicts -f shop.yaml',
        concepts: ['deep.ssa'],
        real: { ...SSA_IMG, sample: RECORDED.force },
      },
    ]),
    text(
      'why',
      'В последнем шаге вы решили спор силой. Чаще правильнее второй путь: если числом реплик управляет автоматика, уберите `replicas` из своего манифеста. Тогда ваша подпись под этим полем исчезнет при следующем применении, автоматика останется единственным владельцем, и споры прекратятся. Есть и третий случай: если в манифесте то же значение, что уже стоит в объекте, конфликта нет, и поле получает двух владельцев сразу.\n\nУбирать поле из манифеста нужно в правильный момент. Если поле задаёте только вы и уберёте его из манифеста, сервер удалит его из объекта, и оно получит значение по умолчанию: для `replicas` это 1. Поэтому поле убирают, когда у него уже есть другой владелец.\n\nОбычный `kubectl apply` без флага работает иначе: kubectl сам сравнивает файл с аннотацией `last-applied-configuration`, вычисляет разницу и отправляет её, а чужие подписи никто не проверяет, поэтому kubectl затирает чужое значение, ничего не сообщая. Записи `managedFields` сервер ведёт при любой записи, поэтому в выводе вы видели и подпись kube-controller-manager под полями `status`. Модель ниже показывает все три пути решения спора.',
      'In the last task you settled the dispute by force. More often the second way is right: if an automated client manages the replica count, remove `replicas` from your manifest. Then your signature under that field disappears on the next apply, the autoscaler stays the only owner, and the disputes stop. There is a third case too: if the manifest has the same value the object already has, there is no conflict, and the field gets two owners at once.\n\nTiming matters when you remove a field from the manifest. If you are the field’s only owner and remove it from the manifest, the server removes it from the object, and it gets its default value: for `replicas` that is 1. So a field is removed only once it already has another owner.\n\nA plain `kubectl apply` without the flag works differently: kubectl itself compares the file with the `last-applied-configuration` annotation, computes the difference and sends it, and others’ signatures are not checked, so another client’s value is silently overwritten. The server keeps `managedFields` records on every write, which is why the output also showed kube-controller-manager’s signature under the `status` fields. The model below shows all three ways of settling the dispute.',
    ),
    ...look(
      'look-fields',
      'deep.field-owners',
      bi(
        'Модель показывает Deployment `shop` как бланк из нескольких полей, и у каждого поля висит бирка с именем владельца. Сначала пройдите сценарий, в котором вы применяете манифест, автоматика меняет число реплик, а вы применяете старый манифест снова и получаете конфликт. Потом выберите другой последний шаг: забрать поле силой, убрать его из манифеста или записать то же значение, что у автоматики, и сравните, чьи бирки останутся. Напоследок примените манифест без server-side apply и посмотрите, что станет с полем автоматики.',
        'The model shows the Deployment `shop` as a form of several fields, and every field has a tag with its owner’s name. First go through the scenario in which you apply the manifest, the autoscaler changes the replicas, and you apply the old manifest again and get a conflict. Then pick another last step: take the field by force, remove it from the manifest, or write the same value the autoscaler has, and compare whose tags remain. Finally apply the manifest without server-side apply and see what happens to the autoscaler’s field.',
      ),
      bi('Параметр «Что вы делаете дальше» выбирает ваш последний шаг. Переключатель «Применить без --server-side» показывает обычный `kubectl apply`. Под схемой выводится сокращённый вид `managedFields`, как его показывает `--show-managed-fields`. Щелчок по бирке или по клиенту открывает карточку.', 'The “What you do next” parameter picks your last step. The “Apply without --server-side” switch shows a plain `kubectl apply`. Under the drawing is an abridged `managedFields`, as `--show-managed-fields` shows it. Click a tag or a client to open its card.'),
    ),
    text(
      'module-map',
      'За модуль вы по отдельности разобрали API-сервер, etcd, контроллеры, планировщик, аренды и подписи на полях. Схема ниже собирает их на одном листе и показывает главное правило устройства: все говорят только с kube-apiserver, и только он говорит с etcd. Найдите на ней путь бланка `shop.yaml` из этого урока: от kubectl через API-сервер в etcd, оттуда по watch к контроллерам, которые создают набор реплик и поды, к планировщику, который пишет узел, и к kubelet, который запускает контейнеры.',
      'Over the module you took apart the API server, etcd, the controllers, the scheduler, leases and field signatures one by one. The diagram below puts them on one sheet and shows the main rule of the design: everyone talks only to kube-apiserver, and only it talks to etcd. Find on it the path of the form `shop.yaml` from this lesson: from kubectl through the API server into etcd, from there by watch to the controllers that create the ReplicaSet and the pods, to the scheduler that writes the node, and to the kubelet that starts the containers.',
    ),
    ...look(
      'look-map',
      'deep.d.control-plane',
      bi(
        'В центре стоит kube-apiserver, за ним etcd, вокруг остальные участники. На каждой связи подписано, что по ней передаётся. Начните с единственной линии, которая ведёт к etcd.',
        'kube-apiserver stands in the centre, etcd behind it, the other control-plane components around. Each link is labelled with what travels along it. Start with the only line that leads to etcd.',
      ),
      bi('Щелчок по участнику или связи открывает карточку: что это, кто его запускает и какой командой это видно. Переключатель «Аренды: лидеры и пульс узлов» добавляет объекты Lease, через которые копии программ выбирают лидера, а узлы сообщают, что живы.', 'Click a participant or a link to open a card: what it is, who runs it and which command shows it. The “Leases: leaders and node heartbeats” switch adds the Lease objects through which program copies elect a leader and nodes report that they are alive.'),
    ),
    quiz('check', 'deep.q.m03-ssa-conflict', 'deep.q.m03-managed'),
    summary(
      'API-сервер подписывает каждое поле объекта именем клиента, который его задал, и хранит подписи в `managedFields`. Server-side apply сверяет подписи и при споре отвечает конфликтом; спор решают флагом `--force-conflicts` или тем, что отдают поле другому владельцу. Этим урок замыкает модуль: вы прошли путь бланка от kubectl через API-сервер и etcd к контроллерам, планировщику и kubelet.',
      'The API server signs every field of an object with the name of the client that set it and keeps the signatures in `managedFields`. Server-side apply checks the signatures and answers a dispute with a conflict; the dispute is settled with `--force-conflicts` or by leaving the field to another owner. This lesson closes the module: you have followed a form from kubectl through the API server and etcd to the controllers, the scheduler and the kubelet.',
    ),
  ],
};
