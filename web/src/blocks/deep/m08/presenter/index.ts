// The presenter layer of module 8, kept beside the lessons: per lesson and
// section id the minutes, what the presenter shows, the expected answer and
// what to drop when short of time; per lesson and for the module, what to
// prepare. Every theory lesson names where its picture stops matching
// Kubernetes (in the idea's note) and answers the questions the room usually
// asks (in the note of the portion they come up in). Practice lessons and the
// final lesson get notes without minutes: learners do them on their own. The
// module index puts it onto the lessons; the lesson page shows it in presenter
// mode, and the plan pages (#/plan/<lesson>, #/plan/deep/8) gather it.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';

type Notes = Record<string, PresenterNote>;

const CRD_INTRO: Notes = {
  idea: {
    minutes: 5,
    note: bi(
      'Расскажите про ведомство и новый бланк без экрана. Спросите группу, чем утверждённый бланк отличается от сотрудника, который по нему работает; к ответу вернитесь в конце урока. Где аналогия перестаёт работать: окно в ведомстве хотя бы смотрит на смысл бланка, а API-сервер проверяет только форму по схеме. Что `image` — образ контейнера, он не знает, пока не придёт оператор.',
      'Tell the story of the office and the new form before showing the screen. Ask the group how an approved form differs from the clerk who works by it; come back to the answer at the end of the lesson. Where the picture stops working: a front desk at least looks at what a form means, while the API server checks only its shape against the schema. It does not know that `image` is a container image until an operator comes along.',
    ),
    answer: bi('Бланк только описывает, что можно подать, а делает работу сотрудник. CRD — бланк, оператор — сотрудник.', 'The form only describes what may be filed, while the clerk does the work. The CRD is the form, the operator is the clerk.'),
  },
  form: {
    minutes: 4,
    note: bi(
      'Если спросят, чем CRD лучше ConfigMap с JSON внутри: у CRD есть схема и проверка на сервере, свои права RBAC на вид, `kubectl get` с колонками, подписка watch на вид, подресурс status и версии. ConfigMap хранит текст, который никто не проверяет.',
      'If asked why a CRD beats a ConfigMap with JSON inside: a CRD has a schema checked on the server, RBAC permissions of its own kind, `kubectl get` with columns, a watch on the kind, the status subresource and versions. A ConfigMap is just text nobody checks.',
    ),
  },
  'crd-file': { minutes: 3, note: bi('Пройдите по файлу сверху вниз: группа, имена, область, версия со схемой. Покажите, что имя CRD складывается из множественного числа и группы.', 'Walk the file from the top: group, names, scope, version with its schema. Show that the CRD name is the plural plus the group.') },
  'crd-try': { minutes: 8, answer: bi('До CRD сервер отвечает `the server doesn\'t have a resource type "websites"`; после `kubectl api-resources` показывает строку `websites ws web.example.com/v1 true Website`.', 'Before the CRD the server answers `the server doesn\'t have a resource type "websites"`; after it `kubectl api-resources` shows the line `websites ws web.example.com/v1 true Website`.') },
  'nothing-runs': {
    minutes: 3,
    note: bi(
      'Спросите, сколько подов появилось после создания Website. Ответ «ни одного» — главная мысль урока. Если спросят, что будет с объектами при удалении CRD: сервер удалит все объекты этого вида. Объекты с finalizer будут ждать, и CRD останется в удалении, пока finalizer не снимут, поэтому порядок уборки — объекты, оператор, CRD.',
      'Ask how many pods appeared after the Website was created. The answer “none” is the main point of the lesson. If asked what happens to the objects when the CRD is deleted: the server deletes every object of the kind. Objects with a finalizer wait, and the CRD stays in deletion until the finalizers are removed, so the cleanup order is objects, operator, CRD.',
    ),
  },
  pruning: {
    minutes: 3,
    note: bi(
      'Разведите две вещи, которые группа легко путает. Строгую проверку включает kubectl: по умолчанию он просит сервер отвечать ошибкой на неизвестное поле. А поле по схеме отсекает сам сервер, когда проверку выключили флагом `--validate=false`, и об этом сервер ничего не сообщает.',
      'Separate two things the group easily mixes up. kubectl switches on the strict check: by default it asks the server to answer an unknown field with an error. The server itself prunes the field by the schema, silently, when the check is switched off with `--validate=false`.',
    ),
  },
  'prune-try': {
    minutes: 7,
    note: bi('Если у кого-то не запустился кластер во вкладке, задания идут и в симуляторе с тем же выводом: он сверен с настоящим сервером.', 'If someone’s cluster in the tab does not start, the tasks run in the simulator with the same output: it is checked against the real server.'),
    answer: bi('Строгая проверка отвечает `unknown field "spec.replcias"`; без неё объект создан, а поля с опечаткой в `spec` нет.', 'The strict check answers `unknown field "spec.replcias"`; without it the object is created, but the misspelled field is not in `spec`.'),
  },
  after: { minutes: 2, skip: bi('Можно пропустить и одной фразой сказать, что следующий урок научит бланк отказывать.', 'Can be skipped, saying in one phrase that the next lesson teaches the form to refuse.') },
  check: { minutes: 3, answer: bi('Объект хранится и виден в `kubectl get`, но ничего не запускается. В `spec` останется только `image`: поле с опечаткой сервер отсёк.', 'The object is stored and visible in `kubectl get`, but nothing starts. Only `image` stays in `spec`: the server pruned the misspelled field.') },
  summary: { minutes: 2, note: bi('Вернитесь к вопросу из начала: бланк есть, сотрудника пока нет.', 'Come back to the opening question: the form exists, the clerk does not yet.') },
};

const VALIDATION: Notes = {
  idea: {
    minutes: 4,
    note: bi(
      'Расскажите про правила заполнения бланка без экрана: одни правила касаются одного поля, другие связывают поля, третьи запрещают менять поле после подачи. Где аналогия перестаёт работать: правило «домен не меняется» на бумаге не обойти, а правило перехода в CRD не вычисляется, если поля нет в старой или новой версии объекта. Поэтому необязательный домен защищает ещё одно правило на `spec`.',
      'Tell the form-filling rules picture before showing the screen: some rules concern one field, others tie fields together, others forbid changing a field after filing. Where the picture stops working: on paper the rule “the domain does not change” cannot be bypassed, while a transition rule in a CRD is not evaluated if the field is missing from the old or the new object. That is why an optional domain is guarded by one more rule on `spec`.',
    ),
  },
  schema: { minutes: 4, note: bi('Покажите, что каждое ограничение схемы касается одного поля: тип, предел, список значений, обязательность. Связать два поля схема не может, для этого нужен CEL.', 'Show that every schema constraint concerns one field: type, limit, list of values, being required. A schema cannot tie two fields together; that takes CEL.') },
  'schema-try': { minutes: 7, answer: bi('`spec.replicas in body should be less than or equal to 5`, `Unsupported value: "gold": supported values: "standard", "premium"`, `spec.image: Required value`.', '`spec.replicas in body should be less than or equal to 5`, `Unsupported value: "gold": supported values: "standard", "premium"`, `spec.image: Required value`.') },
  cel: {
    minutes: 4,
    note: bi(
      'Прочитайте `!self.tls || has(self.domain)` вслух: «либо HTTPS выключен, либо домен задан». Если спросят, почему не вебхук допуска: CEL выполняется внутри API-сервера, и не нужна отдельная программа, которая может отказать и остановить запись. Вебхук нужен, когда правилу нужны данные извне объекта.',
      'Read `!self.tls || has(self.domain)` aloud: “either HTTPS is off, or the domain is set”. If asked why not an admission webhook: CEL runs inside the API server, so there is no separate program that can go down and stop writes. A webhook is needed when a rule needs data from outside the object.',
    ),
  },
  rules: { minutes: 3, note: bi('Покажите на рисунке разницу между правилом на поле и правилом перехода с `oldSelf`, а затем третье правило: без него домен можно было бы стереть и записать другой.', 'Show on the drawing the difference between a field rule and a transition rule with `oldSelf`, then the third rule: without it the domain could be erased and another one written.') },
  'cel-try': {
    minutes: 8,
    note: bi('Задания идут и в симуляторе, и на кластере во вкладке; сообщения сервера в обоих одинаковы.', 'The tasks run both in the simulator and on the cluster in the tab; the server messages are the same in both.'),
    answer: bi('Правило отвечает своим сообщением о домене; в `shop` сервер дописал `replicas: 1` и `tier: standard`; смена домена отвергнута правилом перехода.', 'The rule answers with its message about the domain; the server filled `replicas: 1` and `tier: standard` into `shop`; the domain change is rejected by the transition rule.'),
  },
  status: { minutes: 4, note: bi('Скажите главное правило: spec пишет человек, status пишет оператор, и подресурс status их разводит. Условие объясните одной фразой: запись «чего добился оператор» с типом и значением True или False.', 'State the main rule: people write spec, the operator writes status, and the status subresource keeps them apart. Explain a condition in one phrase: a record of “what the operator achieved” with a type and the value True or False.') },
  'status-try': { minutes: 7, answer: bi('Обычная правка status даёт `(no change)`, правка с `--subresource=status` записывает условие, и `kubectl wait` печатает `condition met`.', 'An ordinary status edit gives `(no change)`, an edit with `--subresource=status` writes the condition, and `kubectl wait` prints `condition met`.') },
  check: { minutes: 3, answer: bi('`maximum: 5`, `enum`, правило CEL на `spec` и правило перехода `self == oldSelf`. `status`, написанный человеком, сервер не запишет и ошибки не вернёт: это поле меняют только запросы к `/status`.', '`maximum: 5`, `enum`, a CEL rule on `spec` and the transition rule `self == oldSelf`. The server silently skips a hand-written `status`: only requests to `/status` change it.') },
  summary: { minutes: 1, note: bi('Одной фразой: всё, что можно проверить по самому объекту, проверяет сервер, и оператору это проверять не нужно.', 'In one phrase: everything that can be checked from the object itself is checked by the server, so the operator need not check it.') },
};

const VERSIONS: Notes = {
  idea: {
    minutes: 4,
    note: bi(
      'Расскажите про старую и новую редакцию бланка без экрана: в архиве лежат заявки на старом бланке, а принимают уже новый. Где аналогия перестаёт работать: ведомство переписывает старое дело при подшивке, а API-сервер переписывает объект, только когда его кто-то сохраняет. Старые дела лежат в старой редакции, пока их не перезапишет миграция.',
      'Tell the old-and-new-form picture before showing the screen: the archive holds requests on the old form, while the new one is already being accepted. Where the picture stops working: the office rewrites an old file when it files it, while the API server rewrites an object only when someone saves it. Old files stay in the old version until a migration rewrites them.',
    ),
  },
  'look-versions-intro': { minutes: 1, note: bi('Скажите, на что смотреть: на каком шаге поле краснеет и пропадает.', 'Say what to watch: at which step a field turns red and disappears.') },
  'look-versions': { minutes: 6, note: bi('Проиграйте запись в v1alpha1 и чтение в v1 со стратегией None, затем включите вебхук и сравните. В группе «Сломать» остановите вебхук.', 'Play a write in v1alpha1 and a read in v1 with the None strategy, then switch on the webhook and compare. Under “Break it” stop the webhook.') },
  stored: {
    minutes: 3,
    note: bi(
      'Нарисуйте на доске три состояния `storedVersions`: `[v1alpha1]` до переключения, `[v1alpha1, v1]` после, `[v1]` после миграции и правки статуса. Подчеркните: список растёт сам, а сокращает его только человек.',
      'Draw the three states of `storedVersions` on the board: `[v1alpha1]` before the switch, `[v1alpha1, v1]` after it, `[v1]` after the migration and the status edit. Stress that the list grows by itself, and only a person shortens it.',
    ),
  },
  'versions-try': {
    minutes: 9,
    note: bi('Задания идут и в симуляторе, и на кластере во вкладке. Если кластер у группы не запустился, покажите со своего экрана предупреждение об устаревшей версии: оно приходит отдельной строкой `Warning:`.', 'The tasks run both in the simulator and on the cluster in the tab. If the group’s cluster did not start, show the deprecation warning from your screen: it comes as a separate `Warning:` line.'),
    answer: bi('`storedVersions` становится `["v1alpha1","v1"]`; чтение в v1alpha1 печатает предупреждение об устаревшей версии; в v1 `spec` равен `{"image":"trainer/web:1.0","replicas":1}`.', '`storedVersions` becomes `["v1alpha1","v1"]`; a read in v1alpha1 prints the deprecation warning; in v1 `spec` is `{"image":"trainer/web:1.0","replicas":1}`.'),
  },
  migrate: {
    minutes: 3,
    note: bi(
      'Если спросят, как убрать старую версию из `storedVersions`: после миграции правкой статуса CRD, `kubectl patch crd … --subresource=status --type=json` с новым списком. До миграции так делать нельзя: объекты в старой версии станут нечитаемыми, когда версию уберут из CRD.',
      'If asked how to remove an old version from `storedVersions`: after the migration, with an edit of the CRD’s status, `kubectl patch crd … --subresource=status --type=json` with the new list. Before the migration this must not be done: objects in the old version become unreadable once the version is removed from the CRD.',
    ),
  },
  aggregation: { minutes: 3, skip: bi('Если время поджимает, скажите одной фразой, что агрегация подключает к API-серверу отдельный сервер, как metrics-server, и покажите `kubectl get apiservices`.', 'If short of time, say in one phrase that aggregation plugs a separate server, such as metrics-server, into the API server, and show `kubectl get apiservices`.') },
  'look-extension-intro': { minutes: 1 },
  'look-extension': { minutes: 3, note: bi('Покажите на схеме, что запрос к своему виду проходит ту же цепочку, что и к встроенному.', 'Show on the diagram that a request for your own kind passes the same chain as one for a built-in kind.') },
  'api-try': { minutes: 4, answer: bi('`v1.web.example.com Local True`; вид `StorageVersionMigration` в группе `storagemigration.k8s.io`.', '`v1.web.example.com Local True`; the kind `StorageVersionMigration` in the group `storagemigration.k8s.io`.') },
  check: { minutes: 2, answer: bi('Нет, `v1alpha1` убирать рано: старые объекты ещё могут лежать в ней, их сначала перезаписывают. Для замеров раз в секунду нужен свой сервер расширения API и APIService.', 'No, it is too early to remove `v1alpha1`: old objects may still sit in it and must be rewritten first. Per-second samples need an extension API server and an APIService.') },
  summary: { minutes: 1 },
};

const OPERATOR: Notes = {
  idea: {
    minutes: 5,
    note: bi(
      'Расскажите про управляющего с копией картотеки и лотком для номеров дел без экрана. Спросите, почему в лоток кладут номер, а не описание изменения. Где аналогия перестаёт работать: управляющий в ведомстве один, а копий оператора бывает несколько, и работает одна из них, та, что держит аренду Lease. Кроме того, очередь хранится в памяти оператора: после перезапуска информер перечитает список и положит ключи всех объектов заново.',
      'Tell the manager-with-a-copy-of-the-cabinet picture before showing the screen. Ask why the tray gets the file number and not a description of the change. Where the picture stops working: the office has one manager, while an operator may run in several copies, and only the one holding the Lease works. And the queue lives in the operator’s memory: after a restart the informer reads the list again and puts the keys of all objects back.',
    ),
    answer: bi('Управляющий всё равно достанет дело целиком и сравнит с тем, что есть; описание изменения ему не нужно, а пропущенное изменение ничего не сломает.', 'The manager will pull out the whole file anyway and compare it with what exists; the description is not needed, and a missed change breaks nothing.'),
  },
  parts: {
    minutes: 4,
    note: bi(
      'Пройдите по кругу вслух: список, подписка watch, кеш, обработчик события, ключ в очереди, рабочий, reconcile. Если спросят, сколько копий оператора запускать: две-три ради отказоустойчивости, а работает одна; в controller-runtime это `LeaderElection: true` и `LeaderElectionID` в настройках менеджера.',
      'Walk the circle aloud: list, watch, cache, event handler, key in the queue, worker, reconcile. If asked how many copies of an operator to run: two or three for fault tolerance, with one working; in controller-runtime that is `LeaderElection: true` and `LeaderElectionID` in the manager’s options.',
    ),
  },
  'look-queue-intro': { minutes: 1, note: bi('Скажите, на что смотреть: на счётчики правок, вызовов и записей внизу.', 'Say what to watch: the counters of edits, calls and writes at the bottom.') },
  'look-queue': {
    minutes: 7,
    note: bi(
      'Сначала пусть три правки придут вместе, и вызов будет один. Потом пусть они придут по одной, и вызовов будет три. Потом «Сломать»: ошибка даёт паузы, которые растут вдвое; в модели это 1, 2 и 4 с, а в controller-runtime пауза начинается с 5 мс и растёт до 1000 с. Лишняя запись в status даёт горячий цикл.',
      'First three edits together: one call. Then one at a time: three calls. Then “Break it”: an error gives pauses that double; the model shows 1, 2 and 4 s, while in controller-runtime the pause starts at 5 ms and grows up to 1000 s. An extra status write gives a hot loop.',
    ),
  },
  reconcile: {
    minutes: 4,
    note: bi(
      'Назовите три свойства и запишите их на доске: управляется по уровню, даёт один результат при повторах, не пишет без изменений. Если спросят, почему оператор вызывает reconcile без конца: он пишет в status или в объект на каждом проходе. Писать нужно только при изменении или поставить фильтр `GenerationChangedPredicate`.',
      'Name the three properties and write them on the board: level-triggered, idempotent, no writes without a change. If asked why an operator runs reconcile endlessly: it writes to status or to the object on every pass. Write only on a change, or add the `GenerationChangedPredicate` filter.',
    ),
  },
  'look-operator-intro': { minutes: 1 },
  'look-operator': { minutes: 3, note: bi('Проведите пальцем по кругу на схеме и сравните его с кругом, который вы нарисовали на доске.', 'Trace the loop on the diagram with a finger and compare it with the loop you drew on the board.') },
  'lab-intro': { minutes: 1, note: bi('Покажите кнопки, которые меняют кластер, и счётчик записей: по нему видно лишние записи.', 'Show the buttons that change the cluster and the write counter: it shows needless writes.') },
  lab: { minutes: 15, note: bi('Дайте группе написать reconcile самим. Ходите по рядам и смотрите, кто пишет status на каждом проходе: счётчик записей это покажет.', 'Let the group write reconcile themselves. Walk around and look for those who write status on every pass: the write counter will show it.'), answer: bi('Создать Deployment, если его нет, с `ownerRef(site)`; поправить replicas, если отличается; писать условие Ready с observedGeneration, только когда оно изменилось.', 'Create the Deployment if it is missing, with `ownerRef(site)`; fix replicas if they differ; write the Ready condition with observedGeneration only when it changed.') },
  go: { minutes: 3, skip: bi('Можно пропустить: Go-код разбирается в необязательной лабораторной.', 'Can be skipped: the Go code is covered in the optional lab.') },
  'go-code': {
    minutes: 2,
    note: bi(
      'Если спросят, Kubebuilder или Operator SDK: оба построены на controller-runtime. Operator SDK добавляет упаковку для Operator Lifecycle Manager и операторы на Helm и Ansible.',
      'If asked whether to pick Kubebuilder or the Operator SDK: both are built on controller-runtime. The Operator SDK adds packaging for the Operator Lifecycle Manager and operators written with Helm and Ansible.',
    ),
  },
  check: { minutes: 3, answer: bi('Reconcile заново читает объект и кластер, поэтому пропущенные события не страшны. При observedGeneration 2 и generation 3 отчёт относится к прошлой версии spec.', 'Reconcile reads the object and the cluster again, so missed events do no harm. With observedGeneration 2 and generation 3 the report refers to the previous spec.') },
  summary: { minutes: 1 },
};

const FINALIZERS: Notes = {
  idea: {
    minutes: 4,
    note: bi(
      'Расскажите про защёлку «сначала снять домен» без экрана. Спросите, что случится с доменом, если дело просто выбросят. Где аналогия перестаёт работать: защёлку может открыть кто угодно с правом правки объекта, не только управляющий. `kubectl patch` снимет finalizer, не спросив, убран ли домен, поэтому снимать его руками можно, только убедившись, что уборка сделана.',
      'Tell the “first release the domain” latch picture before showing the screen. Ask what happens to the domain if the file is simply thrown away. Where the picture stops working: anyone with permission to edit the object can open the latch, not only the manager. `kubectl patch` removes a finalizer without asking whether the domain is gone, so remove it by hand only after making sure the cleanup is done.',
    ),
    answer: bi('Домен останется указывать на пустой адрес, и его может занять кто-то другой.', 'The domain keeps pointing to an empty address, and someone else may take it.'),
  },
  'why-not-owner': { minutes: 3, note: bi('Покажите событие `OwnerRefInvalidNamespace`: оно снято с настоящего кластера 1.37. Уточните, что владельцем может быть и объект всего кластера, но не объект из другого пространства имён и не что-то вне кластера.', 'Show the `OwnerRefInvalidNamespace` event: it was captured on a real 1.37 cluster. Point out that the owner may also be a cluster-wide object, but not an object from another namespace and not anything outside the cluster.') },
  'look-gate-intro': { minutes: 1 },
  'look-gate': { minutes: 6, note: bi('Удалите Website с защёлкой, потом без неё, потом остановите оператор и удалите всё пространство имён.', 'Delete the Website with the latch, then without it, then stop the operator and delete the whole namespace.') },
  rules: {
    minutes: 3,
    note: bi(
      'Подчеркните: finalizer снимает тот, кто его поставил, и только после своей уборки. Если спросят, можно ли ставить finalizer на чужие объекты: можно, но тогда снимать его обязан тот, кто поставил, и если оператор удалят, объекты застрянут, как в лабораторной.',
      'Stress that a finalizer is removed by whoever set it, and only after its cleanup. If asked whether finalizers may be set on other people’s objects: they may, but then whoever set it must remove it, and if the operator is deleted the objects get stuck, as in the lab.',
    ),
  },
  'fin-try': { minutes: 7, answer: bi('После `--wait=false` у объекта есть `deletionTimestamp`; второй finalizer отвергнут с `no new finalizers can be added if the object is being deleted`; после снятия finalizer объект исчезает.', 'After `--wait=false` the object has a `deletionTimestamp`; the second finalizer is rejected with `no new finalizers can be added if the object is being deleted`; after the finalizer is removed the object disappears.') },
  namespace: { minutes: 3, note: bi('Скажите, когда снимать finalizer руками допустимо: оператора больше нет, а внешний ресурс убран или убран будет руками. Во всех остальных случаях правильный выход — вернуть оператор.', 'Say when removing a finalizer by hand is acceptable: the operator is gone, and the external resource has been removed or will be removed by hand. In every other case the right way out is to bring the operator back.') },
  'ns-stuck': { minutes: 1 },
  'lab-intro': { minutes: 1, note: bi('Покажите ConfigMap `dns/zone`: в лаборатории он играет внешнего провайдера DNS.', 'Show the ConfigMap `dns/zone`: in the lab it plays the external DNS provider.') },
  lab: { minutes: 8, answer: bi('Если `deletionTimestamp` задан: убрать запись из зоны, снять finalizer и выйти. Иначе поставить finalizer до записи в зону.', 'If `deletionTimestamp` is set: remove the record from the zone, remove the finalizer and return. Otherwise set the finalizer before writing to the zone.') },
  check: { minutes: 2, answer: bi('Порядок: deletionTimestamp, ключ у оператора, уборка DNS, снятие finalizer, удаление объекта, сборщик мусора убирает Deployment. ConfigMap со ссылкой на владельца из другого пространства имён сборщик удалит с событием `OwnerRefInvalidNamespace`.', 'The order: deletionTimestamp, the key at the operator, DNS cleanup, removing the finalizer, deleting the object, the garbage collector removes the Deployment. A ConfigMap with an owner reference into another namespace is deleted by the collector with the `OwnerRefInvalidNamespace` event.') },
  summary: { minutes: 1 },
};

const HELM: Notes = {
  idea: {
    minutes: 4,
    note: bi(
      'Расскажите про шкаф с инструкцией по сборке и управляющего домом без экрана. Где аналогия перестаёт работать: инструкция к шкафу ничего не знает о квартире, а Helm при `upgrade` сравнивает с тем, что есть в кластере, и возвращает отклонение. Он не следит за кластером, но, когда его запускают, исправляет.',
      'Tell the story of the flat-pack wardrobe and the caretaker before showing the screen. Where the picture stops working: assembly instructions know nothing about the flat, while Helm compares with what is in the cluster on `upgrade` and puts a drift back. It does not watch the cluster, but when it runs, it corrects.',
    ),
  },
  'helm-try': {
    minutes: 9,
    note: bi('Задания идут в симуляторе: команды helm в кластере вкладки нет, а учебный репозиторий чартов есть только в симуляторе. На своём кластере то же делают с настоящим репозиторием podinfo. Тренажёр моделирует Helm 3; Helm 4 при upgrade забирает поле у kubectl и тоже возвращает две копии.', 'The tasks run in the simulator: the cluster in the tab has no helm command, and the training chart repository exists only in the simulator. On your own cluster the same is done with the real podinfo repository. The trainer models Helm 3; on upgrade Helm 4 takes the field over from kubectl and also brings two replicas back.'),
    answer: bi('После `kubectl scale` копий ноль, и через минуту их всё ещё ноль; `helm upgrade --reuse-values` создаёт вторую ревизию и возвращает две копии.', 'After `kubectl scale` there are zero replicas, and a minute later still zero; `helm upgrade --reuse-values` creates a second revision and brings two replicas back.'),
  },
  when: { minutes: 5, note: bi('Сформулируйте правило выбора: чарт, когда приложению хватает манифестов и обновление — это новый образ; оператор, когда у приложения есть жизнь после установки: резервные копии, обновления по шагам, восстановление.', 'State the rule of choice: a chart when manifests are enough and an upgrade is a new image; an operator when the application has a life after installation: backups, step-by-step upgrades, recovery.') },
  patterns: { minutes: 7, note: bi('Попросите группу вспомнить, где в модуле встречался каждый приём.', 'Ask the group to recall where in the module each pattern came up.') },
  compare: { minutes: 3, note: bi('Напомните, что Helm и оператор не соперники: оператор обычно ставят чартом.', 'Remind the group that Helm and operators are not rivals: an operator is usually installed with a chart.') },
  check: { minutes: 5, answer: bi('Утром ноль копий: Helm не работает в кластере. Число копий будет прыгать между скриптом и оператором: у поля два хозяина.', 'In the morning there are zero replicas: Helm does not run in the cluster. The replica count jumps between the script and the operator: the field has two owners.') },
  summary: { minutes: 2 },
};

// ── practice lessons and the final lesson: no minutes, learners do them alone ──

const LAB_DESIGN: Notes = {
  how: {
    note: bi(
      'Эталон — CRD `backups.ops.example.com` с полями `schedule` и `target` (обе строки, обязательны), `keep` с пределами 1–30 и значением по умолчанию 7, правилом на `spec` `self.schedule.split(\' \').size() == 5` и правилом перехода `self == oldSelf` на `target`. Файл вставляют в терминал приёмом `cat > backup-crd.yaml <<\'EOF\'`. Частая ошибка — правило на поле `schedule`, а не на `spec`: тогда `self` — строка, и выражение пишется `self.split(\' \').size() == 5`.',
      'The reference is the CRD `backups.ops.example.com` with `schedule` and `target` (both strings, required), `keep` limited to 1–30 with the default 7, the rule `self.schedule.split(\' \').size() == 5` on `spec` and the transition rule `self == oldSelf` on `target`. The file is pasted into the terminal with `cat > backup-crd.yaml <<\'EOF\'`. A common mistake is putting the rule on the `schedule` field instead of `spec`: then `self` is a string, and the expression is `self.split(\' \').size() == 5`.',
    ),
  },
  design: { answer: bi('`nightly` принят с `keep: 7`; `bad-cron.yaml` отвергнут с `schedule must be a cron expression with five fields`; `bad-keep.yaml` — с `spec.keep … should be less than or equal to 30`; смена цели — с `target cannot be changed`.', '`nightly` is accepted with `keep: 7`; `bad-cron.yaml` is rejected with `schedule must be a cron expression with five fields`; `bad-keep.yaml` with `spec.keep … should be less than or equal to 30`; the target change with `target cannot be changed`.') },
};

const LAB_STUCK: Notes = {
  stuck: {
    note: bi('Порядок разбора: `kubectl get namespace shop -o yaml`, условия `NamespaceContentRemaining` и `NamespaceFinalizersRemaining`, `kubectl -n shop get websites`, снятие finalizer. Главная мысль — снимать руками можно, только когда уборка сделана.', 'The order of the investigation: `kubectl get namespace shop -o yaml`, the conditions `NamespaceContentRemaining` and `NamespaceFinalizersRemaining`, `kubectl -n shop get websites`, removing the finalizer. The main point: remove it by hand only when the cleanup is done.'),
    answer: bi('Условие говорит `Some content in the namespace has finalizers remaining: web.example.com/dns-record in 1 resource instances`; решение — `kubectl -n shop patch website blog --type=merge -p \'{"metadata":{"finalizers":null}}\'`.', 'The condition says `Some content in the namespace has finalizers remaining: web.example.com/dns-record in 1 resource instances`; the fix is `kubectl -n shop patch website blog --type=merge -p \'{"metadata":{"finalizers":null}}\'`.'),
  },
};

const LAB_OPERATOR: Notes = {
  lab: {
    note: bi('Чаще всего сценарий проваливают три проверки: `idle` (оператор пишет status, хотя менять нечего), `single` (Deployment создаётся без проверки, что он уже есть) и `collected` (у Deployment нет `ownerRef(site)`).', 'Three checks fail the scenario most often: `idle` (the operator writes status although nothing changed), `single` (the Deployment is created without checking that it exists) and `collected` (the Deployment has no `ownerRef(site)`).'),
    answer: bi('Эталон — решение упражнения с finalizer в лаборатории урока: при `deletionTimestamp` убрать запись и снять finalizer; иначе поставить finalizer, записать зону, создать или поправить Deployment с владельцем и писать Ready с observedGeneration только при изменении.', 'The reference is the solution of the finalizer exercise in the lesson’s lab: with `deletionTimestamp` remove the record and the finalizer; otherwise set the finalizer, write the zone, create or fix the owned Deployment, and write Ready with observedGeneration only on a change.'),
  },
};

const LAB_GO: Notes = {
  run: { note: bi('Лабораторная необязательна. Нужны Go 1.26, kubectl и кластер с правами администратора; журнал оператора лежит в `operator.log`. Если `verify.sh` печатает FAIL у `collected`, в кластере не работает kube-controller-manager или его сборщик мусора.', 'The lab is optional. It needs Go 1.26, kubectl and a cluster with admin permissions; the operator’s log is in `operator.log`. If `verify.sh` prints FAIL for `collected`, kube-controller-manager or its garbage collector does not run in the cluster.') },
  go: { answer: bi('`kubectl wait` печатает `condition met`, в `dns/zone` есть ключ `default.blog`; после удаления сайта ключа нет, Deployment удалён.', '`kubectl wait` prints `condition met`, `dns/zone` has the key `default.blog`; after the site is deleted the key is gone and so is the Deployment.') },
};

const FINAL: Notes = {
  quiz: {
    answer: bi(
      'spec пишет человек или конвейер, generation и deletionTimestamp — API-сервер, условия — оператор через `/status`. Finalizer снимают правкой `{"metadata":{"finalizers":null}}`. В вопросе о `kubectl wait` верно писать observedGeneration в условие: `kubectl wait` сам не засчитывает условие старого поколения. Без вебхука преобразования клиент не увидит ни `host`, ни `domain`. Helm применяет `crds/` только при первой установке.',
      'spec is written by a person or a pipeline, generation and deletionTimestamp by the API server, conditions by the operator through `/status`. A finalizer is removed with the patch `{"metadata":{"finalizers":null}}`. In the `kubectl wait` question the right answer is to write observedGeneration into the condition: `kubectl wait` itself does not count a condition of an old generation. Without a conversion webhook the client sees neither `host` nor `domain`. Helm applies `crds/` only on the first install.',
    ),
  },
  exam: {
    note: bi(
      'Эталоны экзамена. Застрявшее пространство имён: снять finalizer с Backup `nightly` в `db` или с обоих Website в `promo`. CEL: добавить в CRD правило на `spec` `self.tier != "premium" || self.replicas >= 2` или правило на `image` `self.startsWith("registry.example.com/")` и показать отказ на файле. Колонки: `additionalPrinterColumns` с путём `.spec.replicas` или `.spec.domain`, сайты не пересоздавать. Хранение: перенести `storage: true` на `v1` или выключить `served` у `v1alpha1`. За пределами курса: категория `all` или короткое имя `site` рядом с `ws`. Устный вопрос: сборщик мусора убирает только объекты кластера, владелец должен быть в том же пространстве имён или объектом всего кластера, а внешнее убирает оператор, пока finalizer держит удаление.',
      'Exam references. The stuck namespace: remove the finalizer from Backup `nightly` in `db` or from both Websites in `promo`. CEL: add the rule `self.tier != "premium" || self.replicas >= 2` on `spec` or the rule `self.startsWith("registry.example.com/")` on `image` to the CRD and show the refusal on the file. Columns: `additionalPrinterColumns` with the path `.spec.replicas` or `.spec.domain`, without recreating the sites. Storage: move `storage: true` to `v1` or turn `served` off for `v1alpha1`. Beyond the course: the `all` category or the short name `site` next to `ws`. The spoken question: the garbage collector removes only cluster objects, the owner must be in the same namespace or be cluster-wide, and the operator removes what is outside while the finalizer holds the deletion.',
    ),
  },
};

export const PRESENTER: Record<LessonId, Notes> = {
  'deep.crd-intro': CRD_INTRO,
  'deep.crd-validation': VALIDATION,
  'deep.crd-versions': VERSIONS,
  'deep.operator-loop': OPERATOR,
  'deep.finalizers': FINALIZERS,
  'deep.operator-vs-helm': HELM,
  'deep.m08.lab-crd-design': LAB_DESIGN,
  'deep.m08.lab-stuck-namespace': LAB_STUCK,
  'deep.m08.lab-operator': LAB_OPERATOR,
  'deep.m08.lab-go-operator': LAB_GO,
  'deep.m08.final': FINAL,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Модуль опирается на третий: слушатели должны знать путь запроса через API-сервер, контроллеры, ссылки на владельца и сборщик мусора. Его удобно вести за три встречи не длиннее 90 минут: уроки 1–2, уроки 3–4 и уроки 5–6. Лабораторные, проверку и экзамен модуля слушатели проходят сами; лабораторная на Go необязательна, её стоит предложить тем, у кого есть свой кластер или dtlab. Все задания уроков идут и в симуляторе, и на настоящем кластере во вкладке, кроме заданий с Helm: их выполняют в симуляторе. Если кластер во вкладке у части группы не запустился, они работают в симуляторе, и вывод сервера будет тем же.',
  'The module builds on module 3: learners should know the request path through the API server, controllers, owner references and the garbage collector. It is easy to teach in three meetings of at most 90 minutes: lessons 1–2, lessons 3–4 and lessons 5–6. Learners do the labs, the module check and the module exam on their own; the Go lab is optional, so offer it to those who have their own cluster or dtlab. Every lesson task runs both in the simulator and on the real cluster in the tab, except the Helm tasks, which run in the simulator. If the cluster in the tab does not start for part of the group, they work in the simulator, and the server output will be the same.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.crd-intro': bi('Задания урока идут и в симуляторе, и на настоящем кластере во вкладке. Кластер во вкладке стоит запустить в начале урока: он грузится около минуты.', 'The lesson’s tasks run both in the simulator and on the real cluster in the tab. Start the cluster in the tab at the beginning of the lesson: it takes about a minute to load.'),
  'deep.crd-validation': bi('Все шаги идут и в симуляторе, и на кластере во вкладке. Подготовьте доску для разбора правил: на ней удобно читать выражения CEL вслух.', 'All steps run both in the simulator and on the cluster in the tab. Prepare a board for the rules: it helps to read CEL expressions aloud.'),
  'deep.crd-versions': bi('Задания идут и в симуляторе, и на кластере во вкладке. Подготовьте доску: на ней рисуют три состояния `storedVersions`.', 'The tasks run both in the simulator and on the cluster in the tab. Prepare a board: the three states of `storedVersions` are drawn on it.'),
  'deep.operator-loop': bi('Лаборатория оператора работает на симуляторе в браузере и не требует кластера. Откройте её заранее на проекторе и покажите кнопки, которые меняют кластер.', 'The operator lab runs on the simulator in the browser and needs no cluster. Open it on the projector beforehand and show the buttons that change the cluster.'),
  'deep.finalizers': bi('Шаг с finalizer идёт и в симуляторе, и на настоящем кластере. Для показа застрявшего пространства имён на своём кластере подготовьте CRD Website и объект с finalizer заранее.', 'The finalizer step runs both in the simulator and on the real cluster. To show a stuck namespace on your own cluster, prepare the Website CRD and an object with a finalizer beforehand.'),
  'deep.operator-vs-helm': bi('Задания с Helm идут в симуляторе, потому что команды helm в кластере вкладки нет: переключите среду перед шагом.', 'The Helm tasks run in the simulator because the cluster in the tab has no helm command: switch the engine before the step.'),
  'deep.m08.lab-crd-design': bi('Слушатели проходят сами; эталон CRD — в заметке к шагу «как».', 'Learners do it on their own; the reference CRD is in the note to the “how” step.'),
  'deep.m08.lab-stuck-namespace': bi('Слушатели проходят сами; подсказки к шагам ведут к решению, готовых команд нет.', 'Learners do it on their own; the hints lead to the fix, there are no ready commands.'),
  'deep.m08.lab-operator': bi('Слушатели проходят сами в браузере; кластер не нужен.', 'Learners do it on their own in the browser; no cluster is needed.'),
  'deep.m08.lab-go-operator': bi('Необязательная лабораторная: модуль засчитывается без неё.', 'An optional lab: the module counts as done without it.'),
  'deep.m08.final': bi('Проверку и экзамен слушатели проходят сами; эталоны — в заметках к разделам.', 'Learners take the check and the exam on their own; the references are in the notes to the sections.'),
};
