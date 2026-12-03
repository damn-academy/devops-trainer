// The presenter layer of module 8, kept beside the lessons: per lesson and
// section id the minutes, what the presenter shows, the expected answer and
// what to drop when short of time; per lesson and for the module, what to
// prepare. The module index puts it onto the lessons; the lesson page shows it
// in presenter mode, and the plan pages (#/plan/<lesson>, #/plan/deep/8) gather it.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';

type Notes = Record<string, PresenterNote>;

const CRD_INTRO: Notes = {
  idea: { minutes: 5, note: bi('Расскажите про ведомство и новый бланк без экрана. Спросите группу, чем утверждённый бланк отличается от сотрудника, который по нему работает; к ответу вернитесь в конце урока.', 'Tell the office-and-new-form picture without the screen. Ask the group how an approved form differs from the clerk who works by it; come back to the answer at the end of the lesson.'), answer: bi('Бланк только описывает, что можно подать, а делает работу сотрудник. CRD — бланк, оператор — сотрудник.', 'The form only describes what may be filed, while the clerk does the work. The CRD is the form, the operator is the clerk.') },
  form: { minutes: 4 },
  'crd-file': { minutes: 3, note: bi('Пройдите по файлу сверху вниз: группа, имена, область, версия со схемой. Покажите, что имя CRD складывается из множественного числа и группы.', 'Walk the file from the top: group, names, scope, version with its schema. Show that the CRD name is the plural plus the group.') },
  'crd-try': { minutes: 8, answer: bi('До CRD сервер отвечает `the server doesn\'t have a resource type "websites"`; после `kubectl api-resources` показывает строку `websites ws web.example.com/v1 true Website`.', 'Before the CRD the server answers `the server doesn\'t have a resource type "websites"`; after it `kubectl api-resources` shows the line `websites ws web.example.com/v1 true Website`.') },
  'nothing-runs': { minutes: 3, note: bi('Спросите, сколько подов появилось после создания Website. Ответ «ни одного» — главная мысль урока.', 'Ask how many pods appeared after the Website was created. The answer “none” is the main point of the lesson.') },
  pruning: { minutes: 3 },
  'prune-try': { minutes: 7, note: bi('Все три задания идут только на настоящем кластере во вкладке: симулятор не отсекает поля и не строит `explain` по схеме.', 'All three tasks run only on the real cluster in the tab: the simulator neither prunes fields nor builds `explain` from the schema.'), answer: bi('Строгая проверка отвечает `unknown field "spec.replcias"`; без неё объект создан, а поля с опечаткой в `spec` нет.', 'The strict check answers `unknown field "spec.replcias"`; without it the object is created, but the misspelled field is not in `spec`.') },
  after: { minutes: 2, skip: bi('Можно пропустить и одной фразой сказать, что следующий урок научит бланк отказывать.', 'Can be skipped, saying in one phrase that the next lesson teaches the form to refuse.') },
  check: { minutes: 3, answer: bi('Объект хранится и виден в `kubectl get`, но ничего не запускается. В `spec` останется только `image`: поле с опечаткой сервер отсёк.', 'The object is stored and visible in `kubectl get`, but nothing starts. Only `image` stays in `spec`: the server pruned the misspelled field.') },
  summary: { minutes: 2 },
};

const VALIDATION: Notes = {
  idea: { minutes: 4, note: bi('Расскажите про правила заполнения бланка без экрана: одни правила касаются одного поля, другие связывают поля, третьи запрещают менять поле после подачи.', 'Tell the form-filling rules picture without the screen: some rules concern one field, others tie fields together, others forbid changing a field after filing.') },
  schema: { minutes: 4 },
  'schema-try': { minutes: 7, answer: bi('`spec.replicas in body should be less than or equal to 5`, `Unsupported value: "gold": supported values: "standard", "premium"`, `spec.image: Required value`.', '`spec.replicas in body should be less than or equal to 5`, `Unsupported value: "gold": supported values: "standard", "premium"`, `spec.image: Required value`.') },
  cel: { minutes: 4 },
  rules: { minutes: 3, note: bi('Покажите на рисунке разницу между правилом на поле и правилом перехода с `oldSelf`.', 'Show on the drawing the difference between a field rule and a transition rule with `oldSelf`.') },
  'cel-try': { minutes: 8, note: bi('Только настоящий кластер во вкладке.', 'Only the real cluster in the tab.'), answer: bi('Правило отвечает своим сообщением о домене; в `shop` сервер дописал `replicas: 1` и `tier: standard`; смена домена отвергнута правилом перехода.', 'The rule answers with its message about the domain; the server filled `replicas: 1` and `tier: standard` into `shop`; the domain change is rejected by the transition rule.') },
  status: { minutes: 4, note: bi('Скажите главное правило: spec пишет человек, status пишет оператор, и подресурс status их разводит.', 'State the main rule: people write spec, the operator writes status, and the status subresource keeps them apart.') },
  'status-try': { minutes: 7, answer: bi('Обычная правка status даёт `(no change)`, правка с `--subresource=status` записывает условие, и `kubectl wait` печатает `condition met`.', 'An ordinary status edit gives `(no change)`, an edit with `--subresource=status` writes the condition, and `kubectl wait` prints `condition met`.') },
  check: { minutes: 3, answer: bi('`maximum: 5`, `enum`, правило CEL на `spec` и правило перехода `self == oldSelf`. Человеческий `status` сервер пропустит молча: его меняют только запросы к `/status`.', '`maximum: 5`, `enum`, a CEL rule on `spec` and the transition rule `self == oldSelf`. The server silently skips a hand-written `status`: only requests to `/status` change it.') },
  summary: { minutes: 1 },
};

const VERSIONS: Notes = {
  idea: { minutes: 4, note: bi('Расскажите про старую и новую редакцию бланка без экрана: в архиве лежат заявки на старом бланке, а принимают уже новый.', 'Tell the old-and-new-edition picture without the screen: the archive holds applications on the old form, while the new one is already being accepted.') },
  'look-versions-intro': { minutes: 1 },
  'look-versions': { minutes: 6, note: bi('Проиграйте запись в v1alpha1 и чтение в v1 со стратегией None, затем включите веб-хук и сравните. В группе «Сломать» остановите веб-хук.', 'Play a write in v1alpha1 and a read in v1 with the None strategy, then switch on the webhook and compare. Under “Break it” stop the webhook.') },
  stored: { minutes: 3 },
  'versions-try': { minutes: 9, note: bi('Только настоящий кластер во вкладке.', 'Only the real cluster in the tab.'), answer: bi('`storedVersions` становится `["v1alpha1","v1"]`; чтение в v1alpha1 печатает предупреждение об устаревшей версии; в v1 `spec` равен `{"image":"trainer/web:1.0","replicas":1}`.', '`storedVersions` becomes `["v1alpha1","v1"]`; a read in v1alpha1 prints the deprecation warning; in v1 `spec` is `{"image":"trainer/web:1.0","replicas":1}`.') },
  migrate: { minutes: 3 },
  aggregation: { minutes: 3, skip: bi('Если время поджимает, скажите одной фразой, что агрегация подключает к API-серверу отдельный сервер, как metrics-server, и покажите `kubectl get apiservices`.', 'If short of time, say in one phrase that aggregation plugs a separate server, such as metrics-server, into the API server, and show `kubectl get apiservices`.') },
  'look-extension-intro': { minutes: 1 },
  'look-extension': { minutes: 3 },
  'api-try': { minutes: 4, answer: bi('`v1.web.example.com Local True`; вид `StorageVersionMigration` в группе `storagemigration.k8s.io`.', '`v1.web.example.com Local True`; the kind `StorageVersionMigration` in the group `storagemigration.k8s.io`.') },
  check: { minutes: 2, answer: bi('Нет, `v1alpha1` убирать рано: старые объекты ещё лежат в ней, их сначала перезаписывают. Для замеров раз в секунду нужен свой сервер расширения API и APIService.', 'No, it is too early to remove `v1alpha1`: old objects still sit in it and must be rewritten first. Per-second samples need an extension API server and an APIService.') },
  summary: { minutes: 1 },
};

const OPERATOR: Notes = {
  idea: { minutes: 5, note: bi('Расскажите про управляющего с копией картотеки и лотком для номеров дел без экрана. Спросите, почему в лоток кладут номер, а не описание изменения.', 'Tell the manager-with-a-copy-of-the-cabinet picture without the screen. Ask why the tray gets the file number and not a description of the change.'), answer: bi('Управляющий всё равно достанет дело целиком и сравнит с тем, что есть; описание изменения ему не нужно, а пропущенное изменение ничего не сломает.', 'The manager will pull out the whole file anyway and compare it with what exists; the description is not needed, and a missed change breaks nothing.') },
  parts: { minutes: 4 },
  'look-queue-intro': { minutes: 1 },
  'look-queue': { minutes: 7, note: bi('Сначала три правки вместе: один вызов. Потом по одной: три вызова. Потом «Сломать»: ошибка даёт паузы 1, 2, 4 с, лишняя запись в status даёт горячий цикл.', 'First three edits together: one call. Then one at a time: three calls. Then “Break it”: an error gives pauses of 1, 2, 4 s, an extra status write gives a hot loop.') },
  reconcile: { minutes: 4 },
  'look-operator-intro': { minutes: 1 },
  'look-operator': { minutes: 3 },
  'lab-intro': { minutes: 1 },
  lab: { minutes: 15, note: bi('Дайте группе написать reconcile самим. Ходите по рядам и смотрите, кто пишет status на каждом проходе: счётчик записей это покажет.', 'Let the group write reconcile themselves. Walk around and look for those who write status on every pass: the write counter will show it.'), answer: bi('Создать Deployment, если его нет, с `ownerRef(site)`; поправить replicas, если отличается; писать условие Ready с observedGeneration, только когда оно изменилось.', 'Create the Deployment if it is missing, with `ownerRef(site)`; fix replicas if they differ; write the Ready condition with observedGeneration only when it changed.') },
  go: { minutes: 3, skip: bi('Можно пропустить: Go-код разбирается в практическом уроке.', 'Can be skipped: the Go code is covered in the practice lesson.') },
  'go-code': { minutes: 2 },
  check: { minutes: 3, answer: bi('Reconcile заново читает объект и мир, поэтому пропущенные события не страшны. При observedGeneration 2 и generation 3 отчёт относится к прошлой версии spec.', 'Reconcile reads the object and the world again, so missed events do no harm. With observedGeneration 2 and generation 3 the report refers to the previous spec.') },
  summary: { minutes: 1 },
};

const FINALIZERS: Notes = {
  idea: { minutes: 4, note: bi('Расскажите про защёлку «сначала снять домен» без экрана. Спросите, что случится с доменом, если дело просто выбросят.', 'Tell the “first release the domain” latch picture without the screen. Ask what happens to the domain if the file is simply thrown away.'), answer: bi('Домен останется указывать на пустой адрес, и его может занять кто-то другой.', 'The domain keeps pointing to an empty address, and someone else may take it.') },
  'why-not-owner': { minutes: 3, note: bi('Покажите событие `OwnerRefInvalidNamespace`: оно снято с настоящего кластера 1.37.', 'Show the `OwnerRefInvalidNamespace` event: it was captured on a real 1.37 cluster.') },
  'look-gate-intro': { minutes: 1 },
  'look-gate': { minutes: 6, note: bi('Удалите Website с защёлкой, потом без неё, потом остановите оператор и удалите всё пространство имён.', 'Delete the Website with the latch, then without it, then stop the operator and delete the whole namespace.') },
  rules: { minutes: 3 },
  'fin-try': { minutes: 7, answer: bi('После `--wait=false` у объекта есть `deletionTimestamp`; второй finalizer отвергнут с `no new finalizers can be added if the object is being deleted`; после снятия finalizer объект исчезает.', 'After `--wait=false` the object has a `deletionTimestamp`; the second finalizer is rejected with `no new finalizers can be added if the object is being deleted`; after the finalizer is lifted the object disappears.') },
  namespace: { minutes: 3 },
  'ns-stuck': { minutes: 1 },
  'lab-intro': { minutes: 1 },
  lab: { minutes: 8, answer: bi('Если `deletionTimestamp` задан: убрать запись из зоны, снять finalizer и выйти. Иначе поставить finalizer до записи в зону.', 'If `deletionTimestamp` is set: remove the record from the zone, lift the finalizer and return. Otherwise set the finalizer before writing to the zone.') },
  check: { minutes: 2, answer: bi('Порядок: deletionTimestamp, ключ у оператора, уборка DNS, снятие finalizer, удаление объекта, сборщик мусора убирает Deployment. ConfigMap со ссылкой на владельца из другого пространства имён сборщик удалит с событием `OwnerRefInvalidNamespace`.', 'The order: deletionTimestamp, the key at the operator, DNS cleanup, lifting the finalizer, deleting the object, the garbage collector removes the Deployment. A ConfigMap with an owner reference into another namespace is deleted by the collector with the `OwnerRefInvalidNamespace` event.') },
  summary: { minutes: 1 },
};

const HELM: Notes = {
  idea: { minutes: 4, note: bi('Расскажите про шкаф с инструкцией и управляющего домом без экрана.', 'Tell the wardrobe-with-instructions and building-manager picture without the screen.') },
  'helm-try': { minutes: 9, note: bi('Только симулятор: у Helm во вкладке нет доступа в интернет. На своём кластере то же делают с настоящим репозиторием podinfo.', 'Only the simulator: Helm in the tab has no internet access. On your own cluster the same is done with the real podinfo repository.'), answer: bi('После `kubectl scale` копий ноль, и через минуту их всё ещё ноль; `helm upgrade --reuse-values` создаёт вторую ревизию и возвращает две копии.', 'After `kubectl scale` there are zero replicas, and a minute later still zero; `helm upgrade --reuse-values` creates a second revision and brings two replicas back.') },
  when: { minutes: 5 },
  patterns: { minutes: 7, note: bi('Попросите группу вспомнить, где в модуле встречался каждый приём.', 'Ask the group to recall where in the module each pattern came up.') },
  compare: { minutes: 3 },
  check: { minutes: 5, answer: bi('Утром ноль копий: Helm не работает в кластере. Число копий будет прыгать между HPA и оператором: у поля два хозяина.', 'In the morning there are zero replicas: Helm does not run in the cluster. The replica count jumps between the HPA and the operator: the field has two owners.') },
  summary: { minutes: 2 },
};

export const PRESENTER: Record<LessonId, Notes> = {
  'deep.crd-intro': CRD_INTRO,
  'deep.crd-validation': VALIDATION,
  'deep.crd-versions': VERSIONS,
  'deep.operator-loop': OPERATOR,
  'deep.finalizers': FINALIZERS,
  'deep.operator-vs-helm': HELM,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Модуль опирается на третий: слушатели должны знать путь запроса через API-сервер, контроллеры, ссылки на владельца и сборщик мусора. Его удобно вести за три встречи не длиннее 90 минут: уроки 1–2, уроки 3–4 и уроки 5–6. Лабораторные, проверку и экзамен модуля слушатели проходят сами; лабораторную на Go стоит предложить тем, у кого есть свой кластер или dtlab. Задания с пометкой «только настоящий кластер» в симуляторе не проверяются, а задания с Helm идут только в симуляторе. Если у части группы настоящий кластер во вкладке не запустился, ведущий выполняет такие задания со своего экрана, а группа повторяет исходы на модели урока.',
  'The module builds on module 3: learners should know the request path through the API server, controllers, owner references and the garbage collector. It is easy to teach in three meetings of at most 90 minutes: lessons 1–2, lessons 3–4 and lessons 5–6. Learners do the labs, the module check and the module exam on their own; offer the Go lab to those who have their own cluster or dtlab. Tasks marked “only the real cluster” are not checked in the simulator, and the Helm tasks run only in the simulator. If the real cluster in the tab does not start for part of the group, the presenter runs those tasks on their own screen, and the group repeats the outcomes on the lesson’s model.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.crd-intro': bi('Попросите слушателей запустить настоящий кластер во вкладке в начале урока: второй шаг идёт только на нём.', 'Ask learners to start the real cluster in the tab at the beginning of the lesson: the second step runs only there.'),
  'deep.crd-validation': bi('Первый шаг идёт и в симуляторе, а правила CEL и подресурс status только на настоящем кластере во вкладке.', 'The first step also runs in the simulator, while CEL rules and the status subresource run only on the real cluster in the tab.'),
  'deep.crd-versions': bi('Все задания урока идут на настоящем кластере во вкладке; держите его запущенным заранее.', 'All tasks of the lesson run on the real cluster in the tab; keep it started beforehand.'),
  'deep.operator-loop': bi('Лаборатория оператора работает на симуляторе в браузере и не требует кластера. Откройте её заранее на проекторе и покажите кнопки, которые меняют мир.', 'The operator lab runs on the simulator in the browser and needs no cluster. Open it on the projector beforehand and show the buttons that change the world.'),
  'deep.finalizers': bi('Шаг с finalizer идёт и в симуляторе, и на настоящем кластере. Для показа застрявшего пространства имён на своём кластере подготовьте CRD Website и объект с finalizer заранее.', 'The finalizer step runs both in the simulator and on the real cluster. To show a stuck namespace on your own cluster, prepare the Website CRD and an object with a finalizer beforehand.'),
  'deep.operator-vs-helm': bi('Задания с Helm идут только в симуляторе: переключите среду перед шагом.', 'The Helm tasks run only in the simulator: switch the engine before the step.'),
};
