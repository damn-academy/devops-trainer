// Concepts of module 8 «Расширение API и операторы». The card text is the
// first paragraph of the entity in ~/projects/damn-academy/deep/module-08/entities.ru.md.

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

export const M08_CONCEPTS: Concept[] = [
  // ── lesson 1: a new kind ──
  c('deep.crd', 'deep.crd-intro', ['CustomResourceDefinition', 'CustomResourceDefinition'], [
    'CustomResourceDefinition (CRD) — объект API, который учит API-сервер новому виду объектов: называет группу, вид и его имена, область (пространство имён или весь кластер), версии и схему полей. После его создания API-сервер принимает объекты нового вида, хранит их в etcd, отдаёт по REST, показывает в `kubectl get` и рассылает о них события watch, но сам с ними ничего не делает.',
    'A CustomResourceDefinition (CRD) is an API object that teaches the API server a new kind of object: it names the group, the kind and its names, the scope (a namespace or the whole cluster), the versions and the schema of the fields. Once it exists, the API server accepts objects of the new kind, stores them in etcd, serves them over REST, shows them in `kubectl get` and sends watch events about them, but does nothing with them by itself.',
  ], { en: ['CRD', 'CRDs'], ru: ['CRD'] }),
  c('deep.custom-resource', 'deep.crd-intro', ['пользовательский ресурс', 'custom resource'], [
    'Пользовательский ресурс (custom resource) — объект вида, который добавлен через CRD, например Website. У него те же `apiVersion`, `kind`, `metadata`, `spec` и `status`, что у встроенных объектов, его так же читают и меняют через kubectl, а поведение ему даёт отдельная программа, оператор.',
    'A custom resource is an object of a kind added through a CRD, for example a Website. It has the same `apiVersion`, `kind`, `metadata`, `spec` and `status` as built-in objects, it is read and changed through kubectl the same way, and its behaviour comes from a separate program, an operator.',
  ], { ru: ['пользовательского ресурса', 'пользовательские ресурсы', 'пользовательских ресурсов'], en: ['custom resources'] }),
  c('deep.pruning', 'deep.crd-intro', ['отсечение неизвестных полей', 'pruning'], [
    'Отсечение (pruning) — правило API-сервера для пользовательских ресурсов: поля, которых нет в схеме CRD, не сохраняются. kubectl по умолчанию просит сервер проверять поля строго, и тогда объект с опечаткой в имени поля отвергается с ошибкой `unknown field`; без строгой проверки сервер выбрасывает такое поле и ничего об этом не сообщает.',
    'Pruning is a rule of the API server for custom resources: fields that are not in the CRD schema are not stored. By default kubectl asks the server for strict field validation, and then an object with a typo in a field name is rejected with an `unknown field` error; without strict validation the server silently drops such a field.',
  ]),
  // ── lesson 2: checks at the door ──
  c('deep.crd-schema', 'deep.crd-validation', ['схема OpenAPI в CRD', 'OpenAPI schema of a CRD'], [
    'Схема OpenAPI v3 в CRD (`openAPIV3Schema`) описывает каждое поле пользовательского ресурса: тип, обязательность, допустимые значения (`enum`), границы (`minimum`, `maximum`), значение по умолчанию (`default`). API-сервер проверяет по ней каждую запись и подставляет значения по умолчанию, прежде чем сохранить объект.',
    'The OpenAPI v3 schema of a CRD (`openAPIV3Schema`) describes every field of a custom resource: its type, whether it is required, the allowed values (`enum`), the limits (`minimum`, `maximum`), the default value (`default`). The API server checks every write against it and fills in the defaults before it stores the object.',
  ]),
  c('deep.cel-rule', 'deep.crd-validation', ['правило CEL в CRD', 'CEL rule of a CRD'], [
    'Правило CEL в CRD — выражение в `x-kubernetes-validations` рядом с полем схемы, которое API-сервер вычисляет при каждой записи. Переменная `self` — значение этого поля, `oldSelf` — его прежнее значение при изменении. Если выражение ложно, запись отвергается с сообщением из `message`. Так проверяют связи между полями и запрещают менять поле после создания.',
    'A CEL rule of a CRD is an expression in `x-kubernetes-validations` next to a schema field, which the API server evaluates on every write. The variable `self` is the field’s value, `oldSelf` its previous value on an update. If the expression is false, the write is rejected with the text of `message`. Such rules check relations between fields and forbid changing a field after creation.',
  ]),
  c('deep.status-subresource', 'deep.crd-validation', ['подресурс status', 'status subresource'], [
    'Подресурс status (`subresources.status` в CRD) разделяет запись объекта на две двери: обычная запись меняет всё, кроме `status`, а запись по адресу `…/status` меняет только `status`. С ним `metadata.generation` растёт при любом изменении, кроме `metadata` и `status`, то есть в обычном виде при изменении `spec`, а автор объекта и оператор не перетирают поля друг друга.',
    'The status subresource (`subresources.status` in a CRD) splits writes to an object into two doors: an ordinary write changes everything except `status`, and a write to `…/status` changes only `status`. With it, `metadata.generation` grows on every change except `metadata` and `status`, which for a usual kind means a change of `spec`, and the object’s author and the operator do not overwrite each other’s fields.',
  ]),
  c('deep.printer-columns', 'deep.crd-validation', ['колонки вывода', 'printer columns'], [
    'Колонки вывода (`additionalPrinterColumns`) — список колонок, которые `kubectl get` показывает для пользовательского ресурса: имя колонки, тип и путь JSONPath к полю объекта. Без них `kubectl get` выводит только имя и возраст.',
    'Printer columns (`additionalPrinterColumns`) are the list of columns `kubectl get` shows for a custom resource: the column name, its type and a JSONPath to a field of the object. Without them `kubectl get` prints only the name and the age.',
  ]),
  // ── lesson 3: versions, conversion, aggregation ──
  c('deep.crd-version', 'deep.crd-versions', ['версия хранения', 'storage version'], [
    'У CRD может быть несколько версий (`v1alpha1`, `v1`): каждая со своей схемой и признаком `served`, но только одна помечена `storage: true`. Объекты любой версии API-сервер записывает в etcd в версии хранения, а при чтении переводит в ту, которую попросили. Каждая версия, которая хоть раз была версией хранения, записана в `status.storedVersions`: это версии, в которых объекты могут лежать в etcd.',
    'A CRD can have several versions (`v1alpha1`, `v1`), each with its own schema and `served` flag, but exactly one is marked `storage: true`. The API server writes objects of any version to etcd in the storage version and on reading converts them to the version asked for. Every version that has ever been the storage version is recorded in `status.storedVersions`: these are the versions objects may lie in etcd in.',
  ]),
  c('deep.conversion-webhook', 'deep.crd-versions', ['вебхук преобразования', 'conversion webhook'], [
    'Вебхук преобразования — HTTPS-сервис, которому API-сервер отправляет объекты в запросе `ConversionReview`, чтобы перевести их из одной версии CRD в другую. Он нужен, когда версии различаются не только номером: поле переименовано или перенесено. Без него (`strategy: None`) меняется только `apiVersion`, а поля, которых нет в схеме нужной версии, отсекаются.',
    'A conversion webhook is an HTTPS service to which the API server sends objects in a `ConversionReview` request to convert them from one CRD version to another. It is needed when the versions differ in more than their number: a field was renamed or moved. Without it (`strategy: None`) only `apiVersion` changes, and fields missing from the schema of the target version are pruned.',
  ]),
  c('deep.api-aggregation', 'deep.crd-versions', ['агрегация API', 'API aggregation'], [
    'Агрегация API — второй способ расширить API: объект `APIService` говорит главному API-серверу, что запросы к группе и версии, например `v1beta1.metrics.k8s.io`, надо проксировать в отдельный сервер за Service. Такой сервер сам решает, где хранить данные и как отвечать. Для встроенных групп и групп из CRD в списке `kubectl get apiservices` стоит `Local`: их обслуживает сам API-сервер.',
    'API aggregation is the second way to extend the API: an `APIService` object tells the main API server that requests to a group and version, for example `v1beta1.metrics.k8s.io`, must be proxied to a separate server behind a Service. Such a server decides by itself where to keep data and how to answer. Built-in groups and groups from CRDs are listed in `kubectl get apiservices` as `Local`: the API server serves them itself.',
  ]),
  // ── lesson 4: the operator ──
  c('deep.operator', 'deep.operator-loop', ['оператор', 'operator'], [
    'Оператор — контроллер для пользовательского ресурса, который знает, как воплотить и обслуживать то, что ресурс описывает: создаёт обычные объекты Kubernetes и внешние ресурсы, следит за ними, исправляет расхождения и пишет итог в `status`. CRD даёт API новый вид объектов, оператор даёт этим объектам поведение.',
    'An operator is a controller for a custom resource that knows how to make real and look after what the resource describes: it creates ordinary Kubernetes objects and outside resources, watches them, repairs what drifted and writes the outcome into `status`. A CRD gives the API a new kind of object; an operator gives those objects behaviour.',
  ], { ru: ['оператора', 'оператору', 'оператором', 'операторе', 'операторы', 'операторов'], en: ['operators'] }),
  c('deep.informer', 'deep.operator-loop', ['информер', 'informer'], [
    'Информер (informer) — часть клиента Kubernetes, которая один раз читает список объектов вида, затем держит подписку watch и обновляет по её событиям копию объектов в памяти (кеш). Контроллер читает из кеша, не нагружая API-сервер, а на каждое событие информер вызывает обработчик, который кладёт ключ объекта в очередь.',
    'An informer is a part of the Kubernetes client that lists the objects of a kind once, then keeps a watch and updates an in-memory copy of the objects (the cache) from its events. The controller reads from the cache without loading the API server, and on every event the informer calls a handler that puts the object’s key into the queue.',
  ], { ru: ['информера', 'информеры', 'информеров'], en: ['informers'] }),
  c('deep.work-queue', 'deep.operator-loop', ['очередь работ', 'work queue'], [
    'Очередь работ (work queue) хранит ключи объектов вида `пространство-имён/имя`, а не события. Один ключ лежит в очереди не больше одного раза, поэтому десять событий об одном объекте дают один вызов reconcile. Пока ключ обрабатывается, он не выдаётся второму обработчику, а ключ, чья обработка вернула ошибку, возвращается в очередь с растущей паузой: в controller-runtime она начинается с пяти миллисекунд и удваивается до 1000 секунд.',
    'A work queue holds object keys of the form `namespace/name`, not events. One key is in the queue at most once, so ten events about one object lead to one reconcile call. While a key is being processed it is not handed to a second worker, and a key whose processing returned an error goes back into the queue after a growing pause: in controller-runtime it starts at five milliseconds and doubles up to 1000 seconds.',
  ], { ru: ['очереди работ', 'очередь'], en: ['work queues'] }),
  c('deep.controller-runtime', 'deep.operator-loop', ['controller-runtime', 'controller-runtime'], [
    'controller-runtime — библиотека на Go, на которой пишут большинство операторов (её используют Kubebuilder и Operator SDK). Она собирает информеры, кеш, очереди и клиент в объект Manager, а от автора оператора требует одну функцию `Reconcile(ctx, req)`, которая получает только ключ объекта.',
    'controller-runtime is the Go library most operators are written with (Kubebuilder and the Operator SDK use it). It assembles informers, the cache, queues and the client into a Manager and asks the operator’s author for one function, `Reconcile(ctx, req)`, which receives only the object’s key.',
  ]),
  c('deep.condition', 'deep.operator-loop', ['условие в status', 'status condition'], [
    'Условие (condition) — запись в `status.conditions` с полями `type` (например `Ready`), `status` (`True`, `False` или `Unknown`), `reason` одним словом, `message` для человека, `observedGeneration` и `lastTransitionTime`. По условиям люди и программы узнают, чего добился оператор: команда `kubectl wait --for=condition=Ready` ждёт, пока условие `Ready` станет `True`. Условия есть и у встроенных объектов: у пода из второго модуля это `PodScheduled`, `ContainersReady` и `Ready`, и устроены они так же.',
    'A condition is an entry in `status.conditions` with the fields `type` (for example `Ready`), `status` (`True`, `False` or `Unknown`), a one-word `reason`, a `message` for people, `observedGeneration` and `lastTransitionTime`. People and programs learn from conditions what the operator has achieved: `kubectl wait --for=condition=Ready` waits until the `Ready` condition becomes `True`. Built-in objects have conditions too: a pod from module 2 has `PodScheduled`, `ContainersReady` and `Ready`, and they work the same way.',
  ], { ru: ['условия', 'условий'], en: ['conditions'] }),
  c('deep.observed-generation', 'deep.operator-loop', ['observedGeneration', 'observedGeneration'], [
    '`observedGeneration` — номер поколения `spec`, которое оператор учёл, когда писал `status`. API-сервер увеличивает `metadata.generation` при каждом изменении `spec`, и `kubectl wait` не засчитывает условие, у которого observedGeneration меньше; если `status.observedGeneration` меньше, `status` описывает прежнее желание и ему ещё нельзя верить.',
    '`observedGeneration` is the number of the `spec` generation the operator took into account when it wrote `status`. The API server increases `metadata.generation` on every change of `spec`, and `kubectl wait` does not count a condition whose observedGeneration is lower; if `status.observedGeneration` is smaller, `status` describes the previous wish and cannot be trusted yet.',
  ]),
  // ── lesson 5: finalizers ──
  c('deep.finalizer', 'deep.finalizers', ['finalizer', 'finalizer'], [
    'Finalizer — строка в `metadata.finalizers`, которая не даёт API-серверу удалить объект. Запрос на удаление только записывает `metadata.deletionTimestamp`; объект остаётся, пока каждый, кто поставил свою строку, не сделает уборку и не уберёт её. Когда список пуст, объект исчезает.',
    'A finalizer is a string in `metadata.finalizers` that stops the API server from deleting an object. A delete request only records `metadata.deletionTimestamp`; the object stays until everyone who put their string there has cleaned up and removed it. When the list is empty, the object disappears.',
  ], { ru: ['finalizers', 'финализатор'], en: ['finalizers'] }),
  // ── lesson 6: Helm and the patterns ──
  c('deep.helm', 'deep.operator-vs-helm', ['Helm', 'Helm'], [
    'Helm — менеджер пакетов Kubernetes. Чарт — набор шаблонов манифестов со значениями по умолчанию (`values.yaml`); `helm install` подставляет значения, отправляет готовые манифесты в API и записывает релиз (release) с номером ревизии в Secret, а `helm upgrade` и `helm rollback` создают следующие ревизии. После установки Helm за объектами не следит.',
    'Helm is the package manager of Kubernetes. A chart is a set of manifest templates with default values (`values.yaml`); `helm install` fills in the values, sends the resulting manifests to the API and records a release with a revision number in a Secret, and `helm upgrade` and `helm rollback` create the next revisions. After the installation Helm does not watch the objects.',
  ]),
];
