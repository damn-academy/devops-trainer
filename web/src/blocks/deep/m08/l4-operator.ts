// Module 8, lesson 4 «Управляющий для своего вида: оператор на
// controller-runtime». Core idea: an operator is a controller of module 3
// for a custom kind; controller-runtime gives it an informer with a cache,
// event handlers that turn changes into keys, a work queue that keeps a key
// once and retries with a growing pause, and workers that call reconcile;
// reconcile is level-triggered, idempotent, writes only on change and reports
// in status.conditions with observedGeneration. Practice: the operator lab
// widget on the simulator (JavaScript reconcile) and the Go code of the
// same operator (tools/deep-operator), shown here and run in the Go lab.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { figure, look, quiz, summary, text } from './shared';

export const OPERATOR_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m08-key-only',
    bi('Почему reconcile в controller-runtime получает только имя объекта, а не событие с тем, что изменилось?', 'Why does reconcile in controller-runtime get only the object’s name and not an event with what changed?'),
    options(
      [bi('Он заново читает объект и состояние кластера и приводит кластер к желаемому, поэтому пропущенные и склеенные события ничего не ломают.', 'It reads the object and the cluster again and brings the cluster to the desired state, so missed and merged events break nothing.'), bi('Это тот же принцип сравнения с уровнем, что у встроенных контроллеров: важно не то, что случилось, а то, чем кластер сейчас отличается от желаемого.', 'This is the same level-based comparison the built-in controllers use: what matters is not what happened but how the cluster differs from the desired state now.')],
      [bi('Чтобы сэкономить память: события занимают слишком много места.', 'To save memory: events take too much space.'), bi('Информер держит объекты в кеше целиком; дело не в памяти, а в том, что события можно пропустить.', 'The informer keeps whole objects in the cache; the point is not memory but that events can be missed.')],
      [bi('Так быстрее: reconcile не нужно ничего читать.', 'It is faster: reconcile does not need to read anything.'), bi('Наоборот, reconcile читает объект из кеша при каждом вызове.', 'On the contrary, reconcile reads the object from the cache on every call.')],
    ),
    ['deep.work-queue', 'deep.operator'],
  ),
  mcq(
    'deep.q.m08-observed',
    bi('У Website `blog` поле `metadata.generation` равно 3, а условие Ready в `status` — `True` с `observedGeneration: 2`. Что это значит?', 'Website `blog` has `metadata.generation` 3, while the Ready condition in `status` is `True` with `observedGeneration: 2`. What does that mean?'),
    options(
      [bi('Готовность относится к прошлой версии spec, а новую оператор ещё не обработал.', 'The readiness refers to the previous spec, and the operator has not processed the new one yet.'), bi('Сервер увеличил generation при последней правке spec, а оператор ещё не отчитался о ней. Ждать нужно условия с observedGeneration, равным generation.', 'The server raised generation on the last spec edit, and the operator has not reported on it yet. Wait for a condition whose observedGeneration equals generation.')],
      [bi('Сайт готов по последней версии spec.', 'The site is ready according to the latest spec.'), bi('Отчёт написан для поколения 2, а желаемое уже поколения 3.', 'The report was written for generation 2, while the desired state is already generation 3.')],
      [bi('Оператор сломан и пишет неверные числа.', 'The operator is broken and writes wrong numbers.'), bi('Отставание на одно поколение — обычное состояние между правкой и следующим вызовом reconcile.', 'Lagging one generation behind is the normal state between an edit and the next reconcile call.')],
    ),
    ['deep.observed-generation', 'deep.condition'],
  ),
];

const GO = `func (r *WebsiteReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
    site := newWebsite()
    if err := r.Get(ctx, req.NamespacedName, site); err != nil {
        return ctrl.Result{}, client.IgnoreNotFound(err) // уже удалён
    }
    dep := &appsv1.Deployment{ObjectMeta: metav1.ObjectMeta{Name: req.Name, Namespace: req.Namespace}}
    _, err := controllerutil.CreateOrUpdate(ctx, r.Client, dep, func() error {
        dep.Spec.Replicas = &n                                   // желаемое из spec
        ...
        return controllerutil.SetControllerReference(site, dep, r.Scheme())
    })
    if err != nil {
        return ctrl.Result{}, err // ключ вернётся в очередь с паузой
    }
    return ctrl.Result{}, r.report(ctx, site, dep, n) // Ready, только если изменилось
}

ctrl.NewControllerManagedBy(mgr).
    For(newWebsite()).          // изменился Website: в очередь его ключ
    Owns(&appsv1.Deployment{}). // изменился его Deployment: в очередь ключ владельца
    Complete(&WebsiteReconciler{Client: mgr.GetClient()})`;

const GO_EN = GO.replace('// уже удалён', '// already deleted').replace('// желаемое из spec', '// the desired state from spec').replace('// ключ вернётся в очередь с паузой', '// the key comes back to the queue after a pause').replace('// Ready, только если изменилось', '// Ready, only if it changed').replace('// изменился Website: в очередь его ключ', '// a Website changed: its key goes into the queue').replace('// изменился его Deployment: в очередь ключ владельца', '// its Deployment changed: the owner’s key goes into the queue');

export const operatorLoop: Lesson = {
  id: 'deep.operator-loop',
  block: 'deep',
  title: bi('Управляющий для своего вида: оператор на controller-runtime', 'A manager for your own kind: an operator built with controller-runtime'),
  summary: bi(
    'Оператор — контроллер для своего вида. Библиотека controller-runtime даёт ему информер с кешем, очередь работ, которая хранит ключ объекта один раз и повторяет ошибки с растущей паузой, и рабочих, которые вызывают reconcile. Reconcile получает только ключ, сравнивает желаемое с тем, что есть, устраняет разницу, ничего не пишет без изменений и отчитывается условием Ready с observedGeneration.',
    'An operator is a controller for your own kind. The controller-runtime library gives it an informer with a cache, a work queue that holds an object’s key once and retries errors with a growing pause, and workers that call reconcile. Reconcile gets only the key, compares the desired state with what exists, fixes the difference, writes nothing without a change and reports with the Ready condition and observedGeneration.',
  ),
  introduces: ['deep.operator', 'deep.informer', 'deep.work-queue', 'deep.controller-runtime', 'deep.condition', 'deep.observed-generation'],
  uses: ['deep.pod-condition', 'deep.crd', 'deep.custom-resource', 'deep.status-subresource', 'deep.k8s-controller', 'deep.reconcile', 'deep.watch', 'deep.resource-version', 'deep.owner-reference', 'deep.deployment', 'deep.lease', 'deep.leader-election'],
  tier: 'core',
  minutes: 50,
  verifiedVersion: 'Kubernetes 1.37; controller-runtime 0.25.3 (tools/deep-operator checked on kube-apiserver 1.37.2)',
  sources: src([M.operator, M.controllers, M.controllerRuntime, M.workqueue, M.kubebuilder, M.apiConventions, M.ruOperator, M.ruControllers]),
  sections: [
    text(
      'idea',
      'Вернёмся к ведомству. Заявки на сайты теперь принимаются и хранятся, но исполнять их некому. Нанимаем управляющего. Он не ждёт, пока его позовут к каждой заявке, а держит у себя копию картотеки, которую ему присылают при каждом изменении. Когда в деле что-то меняется, он кладёт в лоток для входящих только номер дела. Если номер уже лежит в лотке, второй раз его не кладут. Взяв номер из лотка, управляющий достаёт дело целиком, сравнивает, что просят, с тем, что есть на самом деле, и устраняет разницу. Потом пишет в графе «заполняет учреждение», что сделано и по какой редакции заявки.\n\nЭтот управляющий — [[deep.operator|оператор]]: контроллер, как встроенные контроллеры Deployment и ReplicaSet из третьего модуля, только для вашего вида и со знанием вашей предметной области. Если вы проходили курс Kubernetes, вы уже писали такой цикл в [лаборатории контроллера](#/lesson/k8s-1.operators). Здесь разберём, из чего он состоит в настоящем операторе, собранном на библиотеке [[deep.controller-runtime|controller-runtime]], которой пользуются Kubebuilder и Operator SDK.',
      'Back to the office. Website applications are now accepted and stored, but nobody carries them out. We hire a manager. The manager does not wait to be called to each application but keeps a copy of the cabinet, which is sent over on every change. When something changes in a file, only the file number goes into the in-tray. If the number is already in the tray, it is not put there a second time. Taking a number from the tray, the manager pulls out the whole file, compares what is asked with what actually exists and fixes the difference. Then the manager writes in the box “filled in by the office” what has been done and which version of the request it acted on.\n\nThis manager is an [[deep.operator|operator]]: a controller, like the built-in Deployment and ReplicaSet controllers of module 3, only for your kind and with knowledge of your subject area. If you took the Kubernetes course, you have already written such a loop in the [controller lab](#/lesson/k8s-1.operators). Here we take apart what it consists of in a real operator built on the [[deep.controller-runtime|controller-runtime]] library, which Kubebuilder and the Operator SDK use.',
      'hook',
    ),
    text(
      'parts',
      'Копия картотеки — это [[deep.informer|информер]]: он однажды читает список всех Website и всех Deployment, а дальше получает только изменения по подписке watch и держит их в кеше в памяти оператора. Если соединение оборвалось, информер продолжает подписку с последней версии, которую видел, а список читает заново, только когда сервер ответил, что история с этого места уже сжата. Обработчики событий превращают каждое изменение в ключ «пространство имён/имя». Изменение Website даёт его собственный ключ. Изменение Deployment даёт ключ владельца, который записан в ownerReferences, поэтому удалённый вручную Deployment будит оператор его сайта.\n\nЛоток для входящих — [[deep.work-queue|очередь работ]]. Ключ лежит в ней не больше одного раза, и пять правок, пришедших, пока рабочий занят, дают один вызов reconcile. Если reconcile вернул ошибку, ключ возвращается в очередь не сразу, а через паузу, которая удваивается с каждой ошибкой подряд: в controller-runtime первая пауза — пять миллисекунд, а до секунды она дорастает примерно за восемь ошибок подряд. Пока один ключ в работе, второй рабочий его не возьмёт, а по умолчанию рабочий у контроллера и вовсе один.',
      'The copy of the cabinet is the [[deep.informer|informer]]: it reads the list of all Websites and all Deployments once and then receives only changes over the watch, keeping them in a cache in the operator’s memory. If the connection breaks, the informer resumes the watch from the last version it saw, and reads the list again only when the server answers that the history from that point has already been compacted. Event handlers turn every change into a “namespace/name” key. A change of a Website gives its own key. A change of a Deployment gives the key of the owner recorded in ownerReferences, so a Deployment deleted by hand wakes the operator of its site.\n\nThe in-tray is the [[deep.work-queue|work queue]]. A key sits in it at most once, and five edits that arrive while a worker is busy give one reconcile call. If reconcile returned an error, the key comes back to the queue not at once but after a pause that doubles with every error in a row: in controller-runtime the first pause is five milliseconds, and it grows to a second after about eight errors in a row. While one key is being worked on, a second worker will not take it, and by default a controller has only one worker anyway.',
    ),
    ...look(
      'look-queue',
      'deep.work-queue',
      bi(
        'Модель показывает очередь работ в деле. Слева API-сервер, от него к информеру летят события, информер кладёт ключ в очередь, справа рабочий вызывает reconcile, а внизу счётчики правок, вызовов и записей. Начните с трёх правок, пришедших, пока рабочий занят, и посмотрите, сколько будет вызовов. Потом пусть правки приходят по одной. Напоследок сломайте reconcile ошибкой и лишней записью в status и сравните, как ведёт себя очередь.',
        'The model shows the work queue at work. On the left is the API server, events fly from it to the informer, the informer puts a key into the queue, on the right a worker calls reconcile, and at the bottom are the counters of edits, calls and writes. Start with three edits arriving while the worker is busy and see how many calls there are. Then let the edits come one at a time. Finally break reconcile with an error and with an extra status write and compare how the queue behaves.',
      ),
      bi('Шаги переключаются кнопками над схемой или идут сами по кнопке «Проиграть». Ползунок задаёт число правок, переключатель — приходят они вместе или по одной, флажок добавляет ручное удаление Deployment. Флажки в группе «Сломать» дают reconcile ошибку или горячий цикл. Щелчок по блоку открывает карточку с метрикой или командой.', 'The buttons above the diagram switch the steps, or “Play” runs them. The slider sets the number of edits, the switch whether they come together or one at a time, and a checkbox adds a manual delete of the Deployment. The checkboxes under “Break it” give reconcile an error or a hot loop. A click on a block opens a card with a metric or a command.'),
    ),
    text(
      'reconcile',
      'Сам reconcile пишет автор оператора, и у хорошего reconcile три свойства. Он управляется по уровню, как [[deep.k8s-controller|контроллеры]] из третьего модуля: получает только ключ, заново читает Website и всё, что ему принадлежит, и делает то, чего не хватает, не гадая, какое событие его разбудило. Он даёт один результат при любом числе вызовов: второй вызов подряд ничего не меняет. И он ничего не пишет, если менять нечего. Последнее важно: каждая запись — это событие, а событие снова кладёт ключ в очередь. Оператор, который на каждом проходе пишет в `status` текущее время, будит сам себя без конца. Такой цикл называют горячим: он занимает процессор работой, которая ничего не меняет. В controller-runtime от части таких событий защищает фильтр `GenerationChangedPredicate`: он пропускает только изменения, после которых вырос `metadata.generation`.\n\nОтчёт оператор пишет в `status.conditions`. По [соглашениям API Kubernetes](https://github.com/kubernetes/community/blob/main/contributors/devel/sig-architecture/api-conventions.md#typical-status-properties) [[deep.condition|условие]] — запись с полями `type`, `status` (`True`, `False` или `Unknown`), `reason`, `message` и `lastTransitionTime`. Это тот же механизм, что и [[deep.pod-condition|условия пода]] из второго модуля: в `status.conditions` пода планировщик и kubelet пишут `PodScheduled`, `ContainersReady` и `Ready`, а оператор так же пишет условия своего вида. В условие же оператор кладёт [[deep.observed-generation|observedGeneration]], поколение spec, по которому он работал. Пока оно меньше `metadata.generation`, отчёт говорит о старом желании. `kubectl wait --for=condition=Ready` читает и это поле: условие, у которого `observedGeneration` меньше `metadata.generation`, команда не засчитывает и ждёт дальше. Поэтому оператор, который пишет observedGeneration, избавляет конвейер от гадания, успел ли он обработать правку.',
      'The operator’s author writes reconcile itself, and a good reconcile has three properties. It is level-triggered, like the [[deep.k8s-controller|controllers]] of module 3: it works from the current state, not from events, so it gets only the key, reads the Website and everything it owns again and does what is missing without guessing which event woke it. It is idempotent: a second call in a row changes nothing. And it writes nothing when there is nothing to change. The last point matters: every write is an event, and an event puts the key into the queue again. An operator that writes the current time into `status` on every pass keeps triggering itself without end. Such a loop is called a hot loop: it keeps the processor busy with work that changes nothing. In controller-runtime the `GenerationChangedPredicate` filter guards against part of these events: it lets through only changes after which `metadata.generation` grew.\n\nThe operator writes its report into `status.conditions`. By the [Kubernetes API conventions](https://github.com/kubernetes/community/blob/main/contributors/devel/sig-architecture/api-conventions.md#typical-status-properties) a [[deep.condition|condition]] is a record with the fields `type`, `status` (`True`, `False` or `Unknown`), `reason`, `message` and `lastTransitionTime`. It is the same mechanism as the [[deep.pod-condition|pod conditions]] from module 2: the scheduler and the kubelet write `PodScheduled`, `ContainersReady` and `Ready` into a pod’s `status.conditions`, and an operator writes the conditions of its own kind the same way. The operator also puts in it the [[deep.observed-generation|observedGeneration]], the spec generation it worked from. While that is lower than `metadata.generation`, the report speaks of an old wish. `kubectl wait --for=condition=Ready` reads this field too: it does not count a condition whose `observedGeneration` is lower than `metadata.generation` and keeps waiting. So an operator that writes observedGeneration spares a pipeline from guessing whether the edit has been processed yet.',
    ),
    ...look(
      'look-operator',
      'deep.d.operator',
      bi(
        'Схема собирает части оператора в одну картину. Слева кластер: API-сервер, Website с его полями и Deployment, которым Website владеет. Справа оператор, и читать его стоит по кругу: информер, кеш, обработчики, очередь, reconcile. Найдите на схеме, что reconcile читает из кеша и что пишет через API-сервер.',
        'The diagram puts the parts of the operator into one picture. On the left is the cluster: the API server, the Website with its fields and the Deployment the Website owns. On the right is the operator, best read as a loop: informer, cache, handlers, queue, reconcile. Find on the diagram what reconcile reads from the cache and what it writes through the API server.',
      ),
      bi('Щелчок по блоку или связи открывает карточку с объяснением и командами. Кнопка «Выбор лидера» над схемой добавляет аренду Lease, по которой из нескольких копий оператора работает одна.', 'A click on a block or a link opens a card with an explanation and commands. The “Leader election” button above the diagram adds the Lease by which one of several copies of the operator works.'),
    ),
    text(
      'lab-intro',
      'Теперь напишите reconcile сами. Лаборатория ниже запускает ваш код так, как его запускает controller-runtime, на симуляторе кластера во вкладке: видна очередь с ключами, Website с его полями, Deployment и журнал информера, рабочего и API-сервера. Код на JavaScript повторяет Go-оператор курса по шагам, только вместо клиента controller-runtime у него объект `k`. Допишите создание Deployment и отчёт, запустите оператор, нажмите кнопки, которые меняют кластер, и добейтесь цели под редактором.',
      'Now write reconcile yourself. The lab below runs your code the way controller-runtime runs it, on the cluster simulator in the tab: you see the queue with its keys, the Website with its fields, the Deployment and the log of the informer, the worker and the API server. The JavaScript code follows the course’s Go operator step by step, only instead of the controller-runtime client it has the object `k`. Finish creating the Deployment and the report, start the operator, press the buttons that change the cluster and reach the goal under the editor.',
    ),
    { id: 'lab', kind: 'widget', step: 'practice', widget: 'deep.operator-lab', props: { exercise: 'reconcile' } },
    text(
      'go',
      'На Go тот же reconcile выглядит так (полный файл с finalizer и записью DNS — в [tools/deep-operator/main.go](https://github.com/damn-academy/devops-trainer/blob/main/tools/deep-operator/main.go) репозитория тренажёра, его же вы запустите в практическом уроке). `CreateOrUpdate` читает Deployment, вызывает функцию, которая приводит его поля к желаемому, и пишет его, только если что-то изменилось. `SetControllerReference` ставит Website владельцем с пометкой controller. Возвращённая ошибка отправляет ключ обратно в очередь с паузой, а `For` и `Owns` и есть обработчики событий.',
      'In Go the same reconcile looks like this (the full file with the finalizer and the DNS record is [tools/deep-operator/main.go](https://github.com/damn-academy/devops-trainer/blob/main/tools/deep-operator/main.go) in the trainer’s repository, and you run it in the practice lesson). `CreateOrUpdate` reads the Deployment, calls the function that brings its fields to the desired state, and writes it only if something changed. `SetControllerReference` makes the Website its owner marked controller. A returned error sends the key back to the queue after a pause, and `For` and `Owns` are the event handlers.',
    ),
    figure('go-code', GO, GO_EN),
    quiz('check', 'deep.q.m08-key-only', 'deep.q.m08-observed'),
    summary(
      'Оператор — контроллер для своего вида. controller-runtime даёт ему информер с кешем, обработчики, которые превращают изменения в ключи, очередь, которая хранит ключ один раз и повторяет ошибки с растущей паузой, и рабочих. Reconcile получает только ключ, управляется по уровню, даёт один результат при повторных вызовах, ничего не пишет без изменений и отчитывается условием Ready с observedGeneration. В следующем уроке оператор научится убирать за собой то, что лежит вне кластера.',
      'An operator is a controller for your own kind. controller-runtime gives it an informer with a cache, handlers that turn changes into keys, a queue that holds a key once and retries errors with a growing pause, and workers. Reconcile gets only the key, is level-triggered and idempotent, writes nothing without a change and reports with the Ready condition and observedGeneration. In the next lesson the operator learns to clean up what lies outside the cluster.',
    ),
  ],
};
