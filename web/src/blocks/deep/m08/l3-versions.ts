// Module 8, lesson 3 «Две редакции бланка: версии, преобразование и
// агрегация API». Core idea: a CRD may serve several versions of one kind,
// but etcd keeps each object in one version, the storage version; without a
// conversion webhook the server changes only apiVersion and prunes what the
// other version lacks. Old objects stay in the old version until rewritten
// (storedVersions, storage version migration). API aggregation, the other way
// to add a kind, is shown briefly.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { find } from './common';
import { CRD_ALPHA_STORED, CRD_VERSIONS, OLD } from './files';
import { M, src } from './sources';
import { cluster, look, quiz, step, summary, text } from './shared';

export const VERSIONS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m08-stored-versions',
    bi('В CRD две версии, и вы переключили `storage: true` с `v1alpha1` на `v1`. В `status.storedVersions` записано `["v1alpha1","v1"]`. Можно ли уже убрать `v1alpha1` из CRD?', 'A CRD has two versions, and you moved `storage: true` from `v1alpha1` to `v1`. `status.storedVersions` says `["v1alpha1","v1"]`. Can `v1alpha1` be removed from the CRD now?'),
    options(
      [bi('Нет: в etcd ещё могут лежать объекты в `v1alpha1`. Сначала их перезаписывают в `v1`, потом убирают версию из `storedVersions` и только после этого из CRD.', 'No: etcd may still hold objects in `v1alpha1`. First they are rewritten in `v1`, then the version is removed from `storedVersions`, and only after that from the CRD.'), bi('Переключение версии хранения не трогает старые записи: объект переписывается в новой версии, только когда его кто-то сохранит. Перезапись всех объектов делает миграция версии хранения.', 'Switching the storage version does not touch old records: an object is rewritten in the new version only when someone saves it. Rewriting all objects is the job of a storage version migration.')],
      [bi('Да: после переключения сервер сам переписал все объекты в `v1`, а `storedVersions` — лишь история.', 'Yes: after the switch the server rewrote all objects in `v1` itself, and `storedVersions` is just history.'), bi('Сервер этого не делает; иначе в `storedVersions` осталась бы одна `v1`.', 'The server does not do that; otherwise `storedVersions` would hold only `v1`.')],
      [bi('Да, если `v1alpha1` помечена как `deprecated`.', 'Yes, if `v1alpha1` is marked `deprecated`.'), bi('Пометка только печатает клиентам предупреждение и ничего не меняет в etcd.', 'The mark only prints a warning to clients and changes nothing in etcd.')],
    ),
    ['deep.crd-version'],
  ),
  mcq(
    'deep.q.m08-aggregation',
    bi('Команде нужен вид, данные которого не должны лежать в etcd: замеры из внешней системы, которые обновляются каждую секунду. Что выбрать?', 'A team needs a kind whose data must not sit in etcd: samples from an external system that update every second. What should it choose?'),
    options(
      [bi('Свой сервер расширения API и объект APIService, как у metrics-server.', 'Its own extension API server and an APIService object, as metrics-server does.'), bi('Агрегация отдаёт группу целиком другому серверу, и он хранит данные где хочет. CRD всегда хранит объекты в etcd.', 'Aggregation hands the whole group to another server, which keeps the data wherever it likes. A CRD always keeps objects in etcd.')],
      [bi('CRD с подресурсом status, куда оператор каждую секунду пишет свежие замеры.', 'A CRD with the status subresource where an operator writes fresh samples every second.'), bi('Каждая запись status — запись в etcd с новой ревизией. Замеры раз в секунду перегрузят хранилище.', 'Every status write is a write to etcd with a new revision. Samples every second would overload the storage.')],
      [bi('ConfigMap, который обновляет скрипт.', 'A ConfigMap updated by a script.'), bi('ConfigMap тоже лежит в etcd и не даёт ни схемы, ни своего вида.', 'A ConfigMap also lives in etcd and gives neither a schema nor a kind of its own.')],
    ),
    ['deep.api-aggregation'],
  ),
];

export const crdVersions: Lesson = {
  id: 'deep.crd-versions',
  block: 'deep',
  title: bi('Две редакции бланка: версии, преобразование и агрегация API', 'Two versions of a form: CRD versions, conversion and API aggregation'),
  summary: bi(
    'CRD может обслуживать несколько версий одного вида, но каждый объект хранится в etcd в одной версии, версии хранения. Без вебхука преобразования сервер меняет только apiVersion и отсекает поля, которых нет в другой версии. Старые объекты остаются в старой версии, пока их не перезапишут, и это видно в storedVersions. Второй способ добавить вид, агрегация API, отдаёт группу целиком отдельному серверу.',
    'A CRD can serve several versions of one kind, but each object is stored in etcd in one version, the storage version. Without a conversion webhook the server changes only apiVersion and prunes the fields the other version lacks. Old objects stay in the old version until they are rewritten, which shows in storedVersions. The second way to add a kind, API aggregation, hands a whole group to a separate server.',
  ),
  introduces: ['deep.crd-version', 'deep.conversion-webhook', 'deep.api-aggregation'],
  uses: ['deep.crd', 'deep.pruning', 'deep.crd-schema', 'deep.etcd', 'deep.webhook', 'deep.admission', 'deep.apiserver'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab; answers checked on kube-apiserver 1.37.2)',
  sources: src([M.crdVersions, M.storageMigration, M.aggregation, M.ruCrd]),
  sections: [
    text(
      'idea',
      'Бланки со временем меняют. В новой редакции графу «Хост» переименовали в «Домен», а старые бланки ещё лежат в картотеке, и старые посетители ещё приносят их. Ведомство хранит все дела в одной, текущей редакции и переписывает старый бланк в новую форму, когда подшивает его. Если переписчик знает, что «Хост» и «Домен» — одна графа, значение переносится. Если не знает, значение графы, которой в новой форме нет, пропадает.\n\nВ CRD каждая редакция — это [[deep.crd-version|версия]] в списке `versions`. Обслуживать можно несколько версий, а хранится объект в одной, у которой `storage: true`. Переписчик — [[deep.conversion-webhook|вебхук преобразования]], программа автора оператора. Без него стратегия преобразования называется `None`, и сервер меняет только строку `apiVersion`.',
      'Forms change over time. In a new edition the “Host” box was renamed “Domain”, while old forms still lie in the cabinet and some visitors still bring the old forms. The office keeps all files in one, current edition and copies an old form into the new layout when it files it. If the clerk who rewrites old forms knows that “Host” and “Domain” are the same box, the value carries over. If not, a box the new form lacks is simply lost.\n\nIn a CRD each edition is a [[deep.crd-version|version]] in the `versions` list. Several versions can be served, but an object is stored in one, the one with `storage: true`. That clerk is a [[deep.conversion-webhook|conversion webhook]], a program of the operator’s author. Without it the conversion strategy is called `None`, and the server changes only the `apiVersion` line.',
      'hook',
    ),
    ...look(
      'look-versions',
      'deep.version-roundtrip',
      bi(
        'Модель показывает путь одного бланка через две версии вида Website: старый клиент пишет его в одной версии, API-сервер кладёт в etcd в версии хранения, новый клиент читает в другой. Начните с настроек по умолчанию и найдите шаг, на котором теряется домен сайта. Потом включите вебхук и сравните. Напоследок поменяйте версию хранения и посмотрите, в какой момент поле исчезает теперь.',
        'The model shows one form’s path through two versions of the Website kind: an old client writes it in one version, the API server puts it into etcd in the storage version, a new client reads it in another. Start with the defaults and find the step at which the site’s domain is lost. Then switch on the webhook and compare. Finally change the storage version and see at which moment the field disappears now.',
      ),
      bi('Шаги переключаются кнопками над схемой или идут сами по кнопке «Проиграть». Переключатели слева задают, в какой версии пишет клиент, какая версия хранится и есть ли вебхук преобразования. Флажок в группе «Сломать» выключает сервис вебхука. Щелчок по любому блоку открывает карточку с командой, которой это видно на кластере.', 'The buttons above the diagram switch the steps, or “Play” runs them. The switches on the left set which version the client writes, which version is stored and whether there is a conversion webhook. The checkbox under “Break it” switches the webhook’s service off. A click on any block opens a card with the command that shows it on a cluster.'),
    ),
    text(
      'stored',
      'На кластере начнём с того, что версия хранения пока старая, `v1alpha1`, а в ней есть поле `host`. Сервер записывает в `status.storedVersions` CRD каждую версию, которая хоть раз была версией хранения. Объектов в ней может и не быть, но сервер этого не знает, и список отвечает на вопрос «в каких версиях объекты могут лежать в etcd». Когда вы переключите хранение на `v1`, старая версия из списка не уйдёт: объекты, записанные раньше, остаются в etcd в `v1alpha1`, пока их кто-нибудь не перезапишет. Версию `v1alpha1` мы пометим как устаревшую, и сервер станет печатать предупреждение каждому, кто к ней обращается.',
      'On the cluster we start with the old storage version, `v1alpha1`, which has the `host` field. The server records in the CRD’s `status.storedVersions` every version that has ever been the storage version. There may be no objects in it, but the server does not know that, and the list answers the question “in which versions may objects lie in etcd”. When you switch storage to `v1`, the old version does not leave the list: objects written earlier stay in etcd in `v1alpha1` until someone rewrites them. We mark `v1alpha1` as deprecated, and the server starts printing a warning to everyone who uses it.',
    ),
    step('versions-try', cluster({ files: { 'old.yaml': OLD, 'crd-v1.yaml': CRD_VERSIONS }, manifests: [CRD_ALPHA_STORED] }), [
      {
        id: 'old',
        prompt: bi('Подайте старый бланк `old.yaml` в версии `v1alpha1` с полем `host`. Website `old` записан в etcd в старой версии.', 'File the old form `old.yaml` in version `v1alpha1` with the `host` field. Website `old` is written into etcd in the old version.'),
        check: { when: 'k8s.objects[kind=Website][metadata.name=old]#=1' },
        chips: 'kubectl apply -f old.yaml',
        concepts: ['deep.crd-version'],
      },
      {
        id: 'switch',
        prompt: bi('Переключите хранение на `v1`, применив `crd-v1.yaml`. В `status.storedVersions` CRD теперь обе версии: старый объект ещё лежит в `v1alpha1`.', 'Switch storage to `v1` by applying `crd-v1.yaml`. The CRD’s `status.storedVersions` now holds both versions: the old object still lies in `v1alpha1`.'),
        check: { when: (f) => { const v = (find(f, 'CustomResourceDefinition', 'websites.web.example.com')?.status?.storedVersions ?? []) as string[]; return v.includes('v1alpha1') && v.includes('v1'); } },
        chips: "kubectl apply -f crd-v1.yaml && kubectl get crd websites.web.example.com -o jsonpath='{.status.storedVersions}'",
        concepts: ['deep.crd-version'],
      },
      {
        id: 'warning',
        prompt: bi('Прочитайте Website `old` в старой версии полным именем ресурса `websites.v1alpha1.web.example.com` и найдите предупреждение об устаревшей версии.', 'Read Website `old` in the old version by the full resource name `websites.v1alpha1.web.example.com` and find the warning about the deprecated version.'),
        check: { stdout: /web\.example\.com\/v1alpha1 Website is deprecated; use web\.example\.com\/v1/ },
        chips: 'kubectl get websites.v1alpha1.web.example.com old -o yaml',
        concepts: ['deep.crd-version'],
      },
      {
        id: 'lost',
        prompt: bi('Прочитайте тот же объект в версии `v1` и выведите только `spec`. Поля `host` в ответе нет, а `domain` взяться неоткуда: без вебхука сервер лишь поменял apiVersion.', 'Read the same object in version `v1` and print only `spec`. The answer has no `host` field, and `domain` has nowhere to come from: without a webhook the server only changed apiVersion.'),
        check: { stdout: /^\{"image":"trainer\/web:1\.0","replicas":1\}\s*$/m },
        chips: "kubectl get websites.v1.web.example.com old -o jsonpath='{.spec}'",
        concepts: ['deep.crd-version', 'deep.pruning'],
      },
    ]),
    text(
      'migrate',
      'Чтобы убрать `v1alpha1` из CRD, старые объекты нужно перезаписать в `v1`. Достаточно прочитать и сохранить каждый объект без изменений: сервер положит его в etcd уже в версии хранения. Эту работу делает [миграция версии хранения](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/storage-version-migration/): в Kubernetes 1.37 для неё есть встроенная группа `storagemigration.k8s.io` с видом StorageVersionMigration. Когда все объекты перезаписаны, из `status.storedVersions` убирают старую версию, и только потом её можно удалить из `versions`. Если же у версий разные поля, как у нас, без вебхука преобразования миграция потеряет `host`: переписчик должен знать, куда его перенести.',
      'To remove `v1alpha1` from the CRD, the old objects must be rewritten in `v1`. Reading and saving each object unchanged is enough: the server puts it into etcd in the storage version. This work is done by a [storage version migration](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/storage-version-migration/): Kubernetes 1.37 has a built-in group `storagemigration.k8s.io` with the StorageVersionMigration kind for it. Once all objects are rewritten, the old version is removed from `status.storedVersions`, and only then can it be deleted from `versions`. If the versions have different fields, as ours do, a migration without a conversion webhook loses `host`: the clerk who rewrites them must know where to carry it.',
    ),
    text(
      'aggregation',
      'CRD — не единственный способ научить API новому виду. [[deep.api-aggregation|Агрегация API]] отдаёт целую группу отдельному серверу API, который работает в поде и сам решает, как проверять и где хранить данные. Так устроена группа `metrics.k8s.io`: её обслуживает отдельный сервер, metrics-server, который собирает замеры процессора и памяти с узлов и держит последние значения в памяти, а не в etcd (подробно о нём — в модуле о наблюдаемости). Связывает группу с сервером объект APIService. Для групп из CRD и встроенных групп API-сервер создаёт такие объекты сам с пометкой Local, и это видно в списке.\n\nНа практике CRD выбирают почти всегда: его пишут за вечер, а сервер расширения — проект на месяцы. Агрегация нужна, когда данные не должны лежать в etcd или нужны запросы, которых у обычных объектов нет.',
      'A CRD is not the only way to teach the API a new kind. [[deep.api-aggregation|API aggregation]] hands a whole group to a separate API server that runs in a pod and decides itself how to validate and where to keep the data. That is how the `metrics.k8s.io` group works: a separate server, metrics-server, collects CPU and memory samples from the nodes and keeps the latest values in memory, not in etcd (it is covered in detail in the module on observability). An APIService object ties the group to its server. For groups from CRDs and for the built-in groups the API server creates such objects itself, marked Local, and you can see them in the list.\n\nIn practice a CRD is chosen almost always: it takes an evening to write, while an extension server is a project of months. Aggregation is needed when the data must not sit in etcd or when requests are needed that ordinary objects do not have.',
    ),
    ...look(
      'look-extension',
      'deep.d.api-extension',
      bi(
        'Схема показывает оба пути внутри kube-apiserver. Читайте её слева направо: запрос приходит к агрегатору, тот по объекту APIService отправляет его внутрь, к встроенному API или к серверу расширений для CRD, либо наружу, к серверу расширения в поде. Обратите внимание на общую цепочку проверки: свой вид проходит её так же, как Pod.',
        'The diagram shows both paths inside kube-apiserver. Read it from left to right: a request reaches the aggregator, which uses the APIService object to send it inside, to the built-in API or to the extensions server for CRDs, or outside, to an extension server in a pod. Note the common check chain: your own kind passes it just like a Pod.',
      ),
      bi('Щелчок по блоку или связи открывает карточку с объяснением и командами. Кнопка «Вебхук преобразования» над схемой добавляет программу, которую сервер вызывает для CRD с двумя версиями.', 'A click on a block or a link opens a card with an explanation and commands. The “Conversion webhook” button above the diagram adds the program the server calls for a CRD with two versions.'),
    ),
    step('api-try', cluster({ manifests: [CRD_VERSIONS] }), [
      {
        id: 'apiservices',
        prompt: bi('Выведите список объектов APIService и найдите строку своей группы `v1.web.example.com`: её обслуживает сам API-сервер, и она доступна.', 'List the APIService objects and find the line of your group `v1.web.example.com`: the API server itself serves it, and it is available.'),
        check: { stdout: /v1\.web\.example\.com\s+Local\s+True/ },
        chips: 'kubectl get apiservices',
        concepts: ['deep.api-aggregation'],
      },
      {
        id: 'migration',
        prompt: bi('Найдите в списке ресурсов API вид, которым перезаписывают объекты в новую версию хранения, из группы `storagemigration.k8s.io`.', 'Find in the list of API resources the kind used to rewrite objects into the new storage version, from the `storagemigration.k8s.io` group.'),
        check: { stdout: /storageversionmigrations\s+storagemigration\.k8s\.io\/v1\s+false\s+StorageVersionMigration/ },
        chips: 'kubectl api-resources --api-group=storagemigration.k8s.io',
        concepts: ['deep.crd-version'],
      },
    ]),
    quiz('check', 'deep.q.m08-stored-versions', 'deep.q.m08-aggregation'),
    summary(
      'CRD обслуживает несколько версий, а хранит объект в одной. Без вебхука преобразования сервер меняет только apiVersion и отсекает поля, которых нет в другой версии, поэтому переименованное поле без вебхука теряется. storedVersions помнит все версии, которые были версией хранения, и старую версию убирают только после миграции. Агрегация API отдаёт группу целиком отдельному серверу, когда данные не должны лежать в etcd.',
      'A CRD serves several versions but stores an object in one. Without a conversion webhook the server changes only apiVersion and prunes the fields the other version lacks, so a renamed field is lost without a webhook. storedVersions remembers every version that has been the storage version, and an old version is removed only after a migration. API aggregation hands a whole group to a separate server when the data must not sit in etcd.',
    ),
  ],
};
