// The exam of the course «Оператор платформы Cozystack»
// (cozystack-platform-operator.exam; C2-DESIGN «Итоговый урок и экзамен»):
// practical tasks judged on the facts of a fresh in-tab platform (Exam.inTab,
// widget cozystack.lab with the lab c2.exam in mode 'exam'), questions
// written for the exam and «explain» questions with key points. The frame
// follows the exam of C1 (c1/exam.ts).
//
// Weights of one variant (100), by the table of the design:
//   onboarding 24 — the task of pool onboard (20, critical) + q-tree and
//     q-access (2 each);
//   platform packages 12 — package (10, critical) + q-packages (2);
//   backups 15 — restore (13, critical) + q-backups (2);
//   catalog 13 — catalog (11) + q-catalog (2);
//   clusters and machines 15 — fleet (13) + q-fleet (2);
//   tickets 16 — two tasks of pool ticket (8 + 8);
//   health and capacity 5 — q-health (3) and q-capacity (2), questions only,
//     because modules 7 and 8 run in the simulator.
// The critical tasks with their questions give 51 points, the tasks alone 43.
// The practical tasks and what the exam platform prepares for each are in
// labs/exam-tasks.ts. Every pool of practical tasks has three variants that
// differ in the fault or the request, not only in names, and a retake after a
// day draws a variant no earlier attempt had while one is left
// (engine/quiz/exam.ts retakeSeed). The two tickets are beyond the course:
// each needs a field of an order that no lesson names (labs/tickets/beyond.ts).
// Health and capacity stay questions because modules 7 and 8 run in the
// simulator (C2-DESIGN «Итоговый урок и экзамен»).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { EXAM_PRACTICE } from './labs/exam-tasks';
import { EXAM_LAB_ID } from './labs/exam-lab';
import { BLOCK, mcq, options } from './shared';

/** The refusal of a child tenant bigger than the parent has left (stand-luks-2026-12-24/07, golden 01; quota.go:120–194), with this question's numbers. */
const REFUSAL = `* spec.resourceQuotas[cpu]: Forbidden: requested 6 exceeds the remaining "cpu" quota of 4 of the tenant owning namespace tenant-vellum-kestrel (it allows 20, 14 already allocated to other sub-tenants, 2 currently in use by its pool)`;

/** Questions written for the exam: situations the lessons did not show, so a learner does not meet a question already seen with its explanation (the C1 re-check of 24.12.2026, ЗАД-3/2). */
export const EXAM_QUIZ: QuizItem[] = [
  // ── q-tree ──
  mcq(
    'cozy.q.c2-exam-remainder',
    bi(
      `У тенанта \`kestrel\` квота 20\u00a0процессоров, двум его детям отдано 8 и 6, а собственные поды \`kestrel\` занимают 2. Клиент заказывает третьего ребёнка на 6\u00a0процессоров и получает отказ:\n\n\`\`\`\n${REFUSAL}\n\`\`\`\n\nСколько процессоров можно дать третьему ребёнку, не меняя квоту \`kestrel\`?`,
      `The tenant \`kestrel\` has a quota of 20 CPUs, its two children have 8 and 6, and the own pods of \`kestrel\` take 2. The customer orders a third child with 6 CPUs and is refused:\n\n\`\`\`\n${REFUSAL}\n\`\`\`\n\nHow many CPUs can the third child get without changing the quota of \`kestrel\`?`,
    ),
    options(
      [bi('Не больше 4: это квота минус отданное детям и занятое подами', 'At most 4: the quota minus what the children got and the pods take'), bi('Остаток в отказе уже вычел и квоты детей, и то, что занимают поды самого тенанта.', 'The remainder in the refusal has already taken off both the children’s quotas and what the tenant’s own pods take.')],
      [bi('До 6, если сначала остановить поды самого тенанта `kestrel`', 'Up to 6, if the own pods of the tenant `kestrel` are stopped first'), bi('Остановка подов освободит 2, но тогда остаток станет 6 только после того, как поды уйдут, а задача — не трогать работу клиента.', 'Stopping the pods frees 2, but the remainder becomes 6 only once they are gone, and the task is not to touch the customer’s work.')],
      [bi('До 12, потому что занятое подами в остаток не входит', 'Up to 12, because what the pods take is not part of the remainder'), bi('Поды тенанта занимают его пул, и отказ прямо называет их: «2 currently in use by its pool».', 'The tenant’s pods take its pool, and the refusal names them outright: “2 currently in use by its pool”.')],
      [bi('Ни одного: ребёнок не может быть меньше уже созданных', 'None: a child cannot be smaller than the ones already created'), bi('Размер детей не связан между собой, проверяется только остаток родителя.', 'The sizes of the children are not tied to each other; only the parent’s remainder is checked.')],
    ),
    ['cozy.quota-pool'],
  ),
  mcq(
    'cozy.q.c2-exam-child-namespace',
    bi('Оператор заказывает тенант `lab` манифестом с `namespace: tenant-vellum-kestrel`. Какое пространство имён получит новый тенант и кто станет его родителем?', 'The operator orders the tenant `lab` with a manifest that has `namespace: tenant-vellum-kestrel`. Which namespace does the new tenant get, and who becomes its parent?'),
    options(
      [bi('`tenant-vellum-kestrel-lab`, а родителем станет `kestrel`', '`tenant-vellum-kestrel-lab`, and `kestrel` becomes its parent'), bi('Родителя задаёт пространство имён заказа, а имя нового пространства имён складывается из имени родителя и имени тенанта.', 'The namespace of the order sets the parent, and the new namespace’s name is made of the parent’s name and the tenant’s.')],
      [bi('`tenant-lab`, а родителем станет корневой тенант', '`tenant-lab`, and the root tenant becomes its parent'), bi('Так называются только дети корневого тенанта, заказанные в `tenant-root`.', 'Only children of the root tenant, ordered in `tenant-root`, get such names.')],
      [bi('`tenant-vellum-lab`, а родителем станет `vellum`', '`tenant-vellum-lab`, and `vellum` becomes its parent'), bi('Так вышло бы, если бы тенант заказали в `tenant-vellum`.', 'That would happen if the tenant were ordered in `tenant-vellum`.')],
      [bi('`lab`, а родителя оператор назначит позже меткой', '`lab`, and the operator assigns the parent later with a label'), bi('Родителя не назначают меткой: его задаёт пространство имён, в котором заказан тенант.', 'The parent is not assigned with a label: the namespace where the tenant is ordered sets it.')],
    ),
    ['cozy.tenant-groups'],
  ),
  // ── q-access ──
  mcq(
    'cozy.q.c2-exam-group-scope',
    bi('Пользователь состоит в группе Keycloak `tenant-vellum-kestrel-admin`. Где у него есть права администратора?', 'A user is in the Keycloak group `tenant-vellum-kestrel-admin`. Where does the user have the rights of an administrator?'),
    options(
      [bi('В тенанте `kestrel` и во всех его потомках, но не в `vellum`', 'In the tenant `kestrel` and all its descendants, but not in `vellum`'), bi('Права тенанта спускаются вниз по дереву и никогда не поднимаются к родителю и не уходят к соседям.', 'A tenant’s rights flow down the tree and never go up to the parent or sideways to the siblings.')],
      [bi('Только в пространстве имён `tenant-vellum-kestrel`, без его потомков', 'Only in the namespace `tenant-vellum-kestrel`, without its descendants'), bi('RoleBinding группы ставится и в дочерних тенантах, поэтому права действуют и там.', 'The group’s RoleBinding is set in the child tenants too, so the rights hold there as well.')],
      [bi('Во всём «Веллуме», раз `kestrel` входит в его дерево', 'In the whole of Vellum, since `kestrel` belongs to its tree'), bi('Вверх по дереву права не идут: в `tenant-vellum` этой группы нет.', 'Rights do not go up the tree: this group is absent in `tenant-vellum`.')],
      [bi('Нигде, пока группа не связана с ролью отдельным RoleBinding', 'Nowhere until the group is tied to a role with a RoleBinding of its own'), bi('Чарт тенанта сам ставит RoleBinding для своих четырёх групп.', 'The tenant chart itself sets the RoleBindings of its four groups.')],
    ),
    ['cozy.access-inheritance'],
  ),
  mcq(
    'cozy.q.c2-exam-hand-binding',
    bi('Чтобы срочно пустить подрядчика, коллега дописал его имя в субъекты RoleBinding `cozy:tenant:use` тенанта. Что будет с этим доступом?', 'To let a contractor in quickly, a colleague added his name to the subjects of the tenant’s RoleBinding `cozy:tenant:use`. What happens to this access?'),
    options(
      [bi('Он пропадёт при следующем обновлении релиза тенанта', 'It disappears at the next upgrade of the tenant’s release'), bi('Субъекты этих RoleBinding задаёт чарт тенанта, и Helm возвращает их к шаблону. Долговечный путь — группа Keycloak.', 'The tenant chart sets the subjects of these RoleBindings, and Helm puts them back to the template. The lasting way is a Keycloak group.')],
      [bi('Он останется навсегда, потому что RoleBinding уже существует', 'It stays for good, because the RoleBinding already exists'), bi('Объект существует, но им владеет Helm, и правка руками живёт до следующего обновления.', 'The object exists, but Helm owns it, and a hand edit lives until the next upgrade.')],
      [bi('API-сервер отклонит правку, потому что объект защищён от изменений', 'The API server rejects the edit because the object is protected from changes'), bi('Правку API-сервер примет: защита платформы касается удаления, а не изменения.', 'The API server accepts the edit: the platform’s protection is about deletion, not change.')],
      [bi('Подрядчик получит права во всём дереве над этим тенантом', 'The contractor gets rights in the whole tree above this tenant'), bi('RoleBinding действует в своём пространстве имён, вверх по дереву он прав не даёт.', 'A RoleBinding holds in its own namespace and gives no rights up the tree.')],
    ),
    ['cozy.tenant-groups'],
  ),
  // ── q-packages ──
  mcq(
    'cozy.q.c2-exam-wait-message',
    bi('После обновления платформы `kubectl get hr -A` показывает у `cozystack-api` сообщение «dependency \'cozy-system/cozystack-controller\' is not ready». Что делать оператору?', 'After a platform upgrade `kubectl get hr -A` shows the message “dependency \'cozy-system/cozystack-controller\' is not ready” for `cozystack-api`. What should the operator do?'),
    options(
      [bi('Идти по названной зависимости вниз до HelmRelease с собственной ошибкой', 'Follow the named dependency down to the HelmRelease with an error of its own'), bi('Такое сообщение значит, что релиз ждёт, а не сломан; причина лежит в начале цепочки.', 'Such a message means that the release is waiting, not broken; the cause lies at the start of the chain.')],
      [bi('Перезапустить `cozystack-api`, чтобы он заново проверил зависимости', 'Restart `cozystack-api` so that it checks its dependencies again'), bi('Перезапуск ничего не меняет: HelmRelease ждёт другой релиз, а не свой под.', 'A restart changes nothing: the HelmRelease waits for another release, not for its own pod.')],
      [bi('Поставить пакету `ignoreDependencies`, чтобы снять ожидание', 'Set `ignoreDependencies` on the package to lift the wait'), bi('Ключ снимает только ожидание, а то, чего ждали, готовым от этого не становится.', 'The key lifts only the wait, and what was waited for does not become ready because of it.')],
      [bi('Удалить HelmRelease `cozystack-api`, чтобы оператор пакетов создал его заново', 'Delete the HelmRelease `cozystack-api` so that the package operator creates it again'), bi('Новый HelmRelease будет ждать ту же зависимость.', 'A new HelmRelease waits for the same dependency.')],
    ),
    ['cozy.dependencies-not-ready'],
  ),
  mcq(
    'cozy.q.c2-exam-disabled-stays',
    bi('Оператор добавил `cozystack.rabbitmq-application` в `disabledPackages`, релиз платформы обновился, но через десять минут вид RabbitMQ всё ещё в каталоге. Почему?', 'The operator added `cozystack.rabbitmq-application` to `disabledPackages`, the platform release upgraded, but ten minutes later the RabbitMQ kind is still in the catalog. Why?'),
    options(
      [bi('На объекте Package стоит `helm.sh/resource-policy: keep`, его удаляют руками', 'The Package object carries `helm.sh/resource-policy: keep` and is deleted by hand'), bi('Релиз платформы перестаёт управлять пакетом, но не удаляет его; вид уходит, когда удалён сам Package.', 'The platform release stops managing the package but does not delete it; the kind goes once the Package itself is deleted.')],
      [bi('Список выключенных пакетов применяется только при установке платформы', 'The list of disabled packages applies only when the platform is installed'), bi('Список действует и на работающей платформе: релиз сразу перестал управлять пакетом.', 'The list works on a running platform too: the release stopped managing the package at once.')],
      [bi('Вид держится, пока у клиентов остаются заказы RabbitMQ', 'The kind stays while customers still have RabbitMQ orders'), bi('Заказы клиентов на это не влияют, держит вид сам объект Package.', 'Customers’ orders have no effect on this; the Package object itself holds the kind.')],
      [bi('Нужно подождать сутки до следующей полной сверки платформы', 'One has to wait a day for the platform’s next full reconciliation'), bi('Ждать бесполезно: когда на эталонной платформе так выключали NATS, за четыре минуты ничего не изменилось, пока Package не удалили.', 'Waiting does not help: when NATS was switched off this way on the reference platform, nothing changed in four minutes until the Package was deleted.')],
    ),
    ['cozy.keep-policy'],
  ),
  // ── q-backups ──
  mcq(
    'cozy.q.c2-exam-cron-local',
    bi('Клиент из часового пояса UTC+3 хочет, чтобы копии делались в 03:00 по его времени. Какое расписание записать в `Plan`?', 'A customer in the UTC+3 time zone wants backups at 03:00 its time. Which schedule goes into the `Plan`?'),
    options(
      [bi('`0 0 * * *`, потому что расписание `Plan` читается в UTC', '`0 0 * * *`, because the schedule of a `Plan` is read in UTC'), bi('Контроллер планов разбирает cron в UTC, поэтому 03:00 по UTC+3 — это полночь по UTC.', 'The plan controller parses the cron in UTC, so 03:00 at UTC+3 is midnight UTC.')],
      [bi('`0 3 * * *`, потому что расписание идёт по времени клиента', '`0 3 * * *`, because the schedule follows the customer’s time'), bi('Часовой пояс клиента платформе неизвестен: cron читается в UTC, и копия пройдёт в 06:00 по времени клиента.', 'The platform does not know the customer’s time zone: the cron is read in UTC, and the backup runs at 06:00 the customer’s time.')],
      [bi('`0 6 * * *`, потому что к времени клиента прибавляют три часа', '`0 6 * * *`, because three hours are added to the customer’s time'), bi('Три часа не прибавляют, а вычитают: UTC отстаёт от UTC+3.', 'The three hours are not added but taken away: UTC is behind UTC+3.')],
      [bi('`0 21 * * *`, потому что из суток вычитают три часа', '`0 21 * * *`, because three hours are taken off the day'), bi('21:00 по UTC — это полночь по UTC+3, а не 03:00.', '21:00 UTC is midnight at UTC+3, not 03:00.')],
    ),
    ['cozy.backup-strategy'],
  ),
  mcq(
    'cozy.q.c2-exam-restore-missing',
    bi('Клиент удалил базу `ledger`, и RestoreJob из её копии завершился с сообщением «target Postgres application not found». Что делает оператор?', 'The customer deleted the database `ledger`, and a RestoreJob from its backup failed with “target Postgres application not found”. What does the operator do?'),
    options(
      [bi('Заказывает пустую `ledger` с прежними значениями и повторяет восстановление', 'Orders an empty `ledger` with the old values and repeats the restore'), bi('Восстановление копии в Cozystack 1.8.0 требует существующей цели, а пустой заказ с прежними значениями её даёт.', 'Restoring a backup in Cozystack 1.8.0 needs an existing target, and an empty order with the old values provides one.')],
      [bi('Восстанавливает копию в базу другого тенанта, где приложение есть', 'Restores the backup into a database of another tenant where the application exists'), bi('Восстановление в соседний или родительский тенант платформа отклоняет с сообщением «a cross-tenant restore is not allowed».', 'The platform refuses a restore into a sibling or parent tenant with “a cross-tenant restore is not allowed”.')],
      [bi('Сообщает клиенту, что после удаления копия больше не годится', 'Tells the customer that after the deletion the backup is no longer usable'), bi('Копия цела: не хватает только цели, в которую её восстановить.', 'The backup is intact: only the target to restore it into is missing.')],
      [bi('Заказывает `ledger` с томом побольше, чтобы копия точно поместилась', 'Orders `ledger` with a bigger volume so that the backup surely fits'), bi('Пустую базу заказывают с прежними значениями: копия восстанавливается в такую же базу, какая была.', 'The empty database is ordered with the old values: the backup is restored into the same database as before.')],
    ),
    ['cozy.restore-target'],
  ),
  // ── q-catalog ──
  mcq(
    'cozy.q.c2-exam-unknown-type',
    bi('Клиент заказал машину с `instanceType: u1.mega`, которого нет на платформе. Что он увидит?', 'A customer ordered a machine with `instanceType: u1.mega`, which the platform does not have. What does the customer see?'),
    options(
      [bi('Заказ принят, а HelmRelease машины не готов из-за неизвестного типа', 'The order is accepted, and the machine’s HelmRelease fails on the unknown type'), bi('cozystack-api типы не проверяет, а чарт машины отказывает с сообщением «Specified instanceType does not exist in the cluster».', 'cozystack-api does not check types, and the machine’s chart refuses with “Specified instanceType does not exist in the cluster”.')],
      [bi('Отказ `kubectl apply` от cozystack-api с перечнем допустимых типов', 'A refusal of `kubectl apply` from cozystack-api listing the allowed types'), bi('API заказ примет: в эталоне ошибка появилась в HelmRelease через минуту.', 'The API accepts the order: in the recording the error appeared in the HelmRelease a minute later.')],
      [bi('Машину ближайшего типа `u1.large`, подобранную платформой', 'A machine of the nearest type, `u1.large`, picked by the platform'), bi('Платформа не подбирает тип за клиента.', 'The platform does not pick a type for the customer.')],
      [bi('Машину без типа, которой назначен пресет приложений по умолчанию', 'A machine without a type that gets the default application preset'), bi('Пресеты приложений к машинам не применяются, а тип не подменяется.', 'Application presets do not apply to machines, and the type is not replaced.')],
    ),
    ['cozy.cluster-instancetype'],
  ),
  mcq(
    'cozy.q.c2-exam-all-images',
    bi('Оператор включил `cozystack.vm-default-images` в `enabledPackages`, не создав заранее свой Package. Что произойдёт?', 'The operator added `cozystack.vm-default-images` to `enabledPackages` without creating a Package of his own beforehand. What happens?'),
    options(
      [bi('Платформа загрузит все шестнадцать образов чарта, около 320\u00a0ГиБ', 'The platform imports all sixteen images of the chart, about 320\u00a0GiB'), bi('Без своего списка пакет берёт список чарта целиком, поэтому свой Package с нужными образами создают до включения.', 'Without a list of its own the package takes the chart’s whole list, so a Package of your own with the images needed is created before turning it on.')],
      [bi('Коллекция включится пустой, и образы добавят по одному', 'The collection turns on empty, and images are added one at a time'), bi('Пустой коллекции не бывает: у чарта есть свой список образов.', 'There is no empty collection: the chart has a list of images of its own.')],
      [bi('Релиз платформы откажет, пока не задан список образов', 'The platform release refuses until a list of images is set'), bi('Релиз не отказывает: он ставит пакет со списком чарта.', 'The release does not refuse: it installs the package with the chart’s list.')],
      [bi('Загрузится только образ Ubuntu, который стоит в чарте первым', 'Only the Ubuntu image, the first in the chart, is imported'), bi('Чарт загружает весь список, а не первый образ.', 'The chart imports the whole list, not the first image.')],
    ),
    ['cozy.helm-adoption'],
  ),
  // ── q-fleet ──
  mcq(
    'cozy.q.c2-exam-pool-ahead',
    bi('Оператор поднял `spec.version` группы узлов кластера клиента до `v1.35`, а control plane оставил на `v1.34`. Что произойдёт?', 'The operator raised `spec.version` of a customer cluster’s node group to `v1.35` and left the control plane on `v1.34`. What happens?'),
    options(
      [bi('Чарт группы откажет: группа не может обогнать control plane', 'The group’s chart refuses: a group may not run ahead of its control plane'), bi('Чарт `kubernetes-nodes` сверяет версию группы с версией кластера, поэтому сначала обновляют control plane.', 'The `kubernetes-nodes` chart compares the group’s version with the cluster’s, so the control plane is upgraded first.')],
      [bi('Узлы обновятся, и control plane подтянется за ними сам', 'The nodes upgrade, and the control plane follows them by itself'), bi('Control plane сам не обновляется, а группу чарт до этого не пустит.', 'The control plane does not upgrade by itself, and the chart does not let the group go first.')],
      [bi('Узлы обновятся, и кластер будет работать с разницей версий', 'The nodes upgrade, and the cluster runs with the versions apart'), bi('Чарт не даёт узлам обогнать control plane, поэтому такой разницы не будет.', 'The chart does not let the nodes run ahead of the control plane, so there is no such gap.')],
      [bi('Cluster API удалит все старые узлы сразу и создаст новые', 'Cluster API deletes all old nodes at once and creates new ones'), bi('До Cluster API дело не дойдёт: откажет чарт группы.', 'It does not get as far as Cluster API: the group’s chart refuses.')],
    ),
    ['cozy.pool-version-check'],
  ),
  mcq(
    'cozy.q.c2-exam-launcher-delete',
    bi('Чтобы быстрее освободить узел, коллега удалил под `virt-launcher` машины клиента. Что произошло с машиной?', 'To free a node faster, a colleague deleted the `virt-launcher` pod of a customer’s machine. What happened to the machine?'),
    options(
      [bi('Она остановилась и запустилась заново на другом узле', 'It stopped and started again on another node'), bi('Без остановки машину переносит только вытеснение, которое KubeVirt превращает в живую миграцию.', 'Only an eviction, which KubeVirt turns into a live migration, moves a machine without stopping it.')],
      [bi('Она переехала живой миграцией, как при `kubectl drain`', 'It moved by live migration, as with `kubectl drain`'), bi('Удаление пода — не вытеснение, и миграции не будет.', 'Deleting a pod is not an eviction, and there is no migration.')],
      [bi('Под вернулся на тот же узел, и машина не заметила', 'The pod came back on the same node, and the machine did not notice'), bi('Новый под запускает машину заново, а её память теряется.', 'A new pod starts the machine anew, and its memory is lost.')],
      [bi('Машина осталась работать без пода до конца обслуживания', 'The machine kept running without a pod until the maintenance ended'), bi('Машина работает внутри пода и без него работать не может.', 'The machine runs inside the pod and cannot run without it.')],
    ),
    ['cozy.eviction-interceptor'],
  ),
  // ── q-health (3) ──
  mcq(
    'cozy.q.c2-exam-root-alert',
    bi('Ночью сработали сразу двенадцать оповещений платформы. Какое из них оператор берёт первым?', 'At night twelve platform alerts fired at once. Which of them does the operator take first?'),
    options(
      [bi('Самое раннее оповещение об узле или о HelmRelease с ошибкой', 'The earliest alert, about a node or a HelmRelease with an error'), bi('Корень узнают по времени и по предмету, а остальные оповещения — его следствия.', 'The root is recognised by time and by subject, and the other alerts are its consequences.')],
      [bi('То, у которого больше всего повторов за ночь', 'The one with the most repeats during the night'), bi('Число повторов говорит о длительности, а не о причине.', 'The number of repeats speaks of duration, not of the cause.')],
      [bi('То, что касается самого крупного клиента платформы', 'The one about the platform’s largest customer'), bi('Клиент важен для сообщения, но причину ищут по времени и предмету.', 'The customer matters for the message, but the cause is found by time and subject.')],
      [bi('Последнее по времени, потому что оно самое свежее', 'The latest one, because it is the freshest'), bi('Последние оповещения обычно и есть следствия.', 'The latest alerts are usually the consequences.')],
    ),
    ['cozy.root-alert'],
  ),
  mcq(
    'cozy.q.c2-exam-background',
    bi('На платформе неделями горят двести оповещений `HelmReleaseSuspended` о HelmRelease внутри тенантов. Как поступает дежурный ночью?', 'Two hundred `HelmReleaseSuspended` alerts about HelmReleases inside tenants have been firing for weeks on the platform. What does the person on duty do at night?'),
    options(
      [bi('Отделяет их от новых оповещений по времени начала и разбирает днём', 'Tells them apart from new alerts by start time and works them in the day'), bi('Это фон долго работающей платформы: ночью он не требует действия.', 'This is the background of a long-running platform: at night it needs no action.')],
      [bi('Снимает приостановку со всех HelmRelease сразу', 'Lifts the suspension of every HelmRelease at once'), bi('Приостановку ставят клиенты и сама платформа намеренно, снимать её всем сразу нельзя.', 'Customers and the platform itself suspend releases on purpose, so lifting it for all at once is wrong.')],
      [bi('Выключает правило, чтобы оно не мешало видеть новое', 'Turns the rule off so that it does not hide anything new'), bi('Правило нужно: без него не видно настоящей приостановки.', 'The rule is needed: without it a real suspension goes unseen.')],
      [bi('Будит администратора серверов, потому что оповещений слишком много', 'Wakes the server administrator because there are too many alerts'), bi('Число оповещений само по себе не повод для эскалации.', 'The number of alerts by itself is no reason to escalate.')],
    ),
    ['cozy.alert-background'],
  ),
  // ── q-capacity ──
  mcq(
    'cozy.q.c2-exam-cpu-overcommit',
    bi('На узле сумма лимитов процессора всех подов в шесть раз больше того, что узел отдаёт подам, а новые поды на него всё ещё ставятся. Почему?', 'On a node the sum of all pods’ CPU limits is six times what the node gives to pods, and new pods still land on it. Why?'),
    options(
      [bi('Скедулер считает запросы, а платформа делает их в 10\u00a0раз меньше лимита', 'The scheduler counts requests, which are a tenth of the limit'), bi('Лимиты при размещении не учитываются, поэтому процессор узлов распределён с запасом сверх ёмкости.', 'Limits are not counted when placing pods, so the nodes’ CPU is given out beyond its capacity.')],
      [bi('Узел сломан и неверно сообщает свою ёмкость', 'The node is broken and reports its capacity wrongly'), bi('Ёмкость верна: превышение лимитов — обычное состояние платформы.', 'The capacity is right: limits above it are the platform’s normal state.')],
      [bi('Скедулер считает лимиты, но только у подов платформы', 'The scheduler counts limits, but only of the platform’s pods'), bi('Скедулер не делит поды на платформенные и клиентские и считает только запросы.', 'The scheduler does not split pods into platform and customer ones and counts requests only.')],
      [bi('Квота тенанта разрешает узлу брать больше подов', 'The tenant quota allows the node to take more pods'), bi('Квота тенанта ограничивает тенант, а не узел.', 'A tenant quota limits the tenant, not the node.')],
    ),
    ['cozy.node-allocation'],
  ),
  mcq(
    'cozy.q.c2-exam-headroom',
    bi('Квота клиента заполнена машинами доверху, и при обслуживании узла ни одна машина не переезжает. Чего не хватает?', 'A customer’s quota is filled with machines to the brim, and during node maintenance none of its machines moves. What is missing?'),
    options(
      [bi('Места в квоте под второй под virt-launcher самой большой машины', 'Room in the quota for a second virt-launcher pod of the largest machine'), bi('Во время миграции работают два пода, и второй просит столько же, сколько первый.', 'During a migration two pods run, and the second asks as much as the first.')],
      [bi('Свободного узла, на котором нет ни одной машины клиента', 'A free node without a single machine of the customer'), bi('Свободные узлы есть, а держит миграцию квота тенанта.', 'There are free nodes; the tenant quota is what holds the migration.')],
      [bi('Разрешения клиента на живую миграцию его машин', 'The customer’s permission for live migration of its machines'), bi('Разрешения не нужно: миграцию запускает вытеснение при освобождении узла.', 'No permission is needed: the eviction during node maintenance starts the migration.')],
      [bi('Копии дисков машин на целевом узле', 'Copies of the machines’ disks on the target node'), bi('Диски на реплицируемом хранилище доступны со всех узлов.', 'Disks on replicated storage are reachable from every node.')],
    ),
    ['cozy.migration-headroom'],
  ),
];

const item = (id: string): QuizItem => {
  const x = EXAM_QUIZ.find((q) => q.id === id);
  if (!x) throw new Error(`C2 exam: no quiz item ${id}`);
  return x;
};
const q = (id: string, pool: string, weight: number): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight, pool, kind: 'quiz', item: item(id) });

/** The quiz pools of the design's table, two questions each, one drawn per variant, with their weights. */
export const QUIZ_POOLS: Record<string, { weight: number; ids: string[] }> = {
  'q-tree': { weight: 2, ids: ['cozy.q.c2-exam-remainder', 'cozy.q.c2-exam-child-namespace'] },
  'q-access': { weight: 2, ids: ['cozy.q.c2-exam-group-scope', 'cozy.q.c2-exam-hand-binding'] },
  'q-packages': { weight: 2, ids: ['cozy.q.c2-exam-wait-message', 'cozy.q.c2-exam-disabled-stays'] },
  'q-backups': { weight: 2, ids: ['cozy.q.c2-exam-cron-local', 'cozy.q.c2-exam-restore-missing'] },
  'q-catalog': { weight: 2, ids: ['cozy.q.c2-exam-unknown-type', 'cozy.q.c2-exam-all-images'] },
  'q-fleet': { weight: 2, ids: ['cozy.q.c2-exam-pool-ahead', 'cozy.q.c2-exam-launcher-delete'] },
  'q-health': { weight: 3, ids: ['cozy.q.c2-exam-root-alert', 'cozy.q.c2-exam-background'] },
  'q-capacity': { weight: 2, ids: ['cozy.q.c2-exam-cpu-overcommit', 'cozy.q.c2-exam-headroom'] },
};

const byPool = (pool: string) => EXAM_PRACTICE.filter((x) => x.task.pool === pool).map((x) => x.task);
const quiz = (pool: string) => QUIZ_POOLS[pool].ids.map((id) => q(id, pool, QUIZ_POOLS[pool].weight));

const TASKS: ExamTask[] = [
  ...byPool('package'),
  ...byPool('onboard'), ...quiz('q-tree'), ...quiz('q-access'),
  ...quiz('q-packages'),
  ...byPool('restore'), ...quiz('q-backups'),
  ...byPool('catalog'), ...quiz('q-catalog'),
  ...byPool('fleet'), ...quiz('q-fleet'),
  ...byPool('ticket'),
  ...quiz('q-health'), ...quiz('q-capacity'),
];

export const C2_EXAM: Exam = {
  id: `${BLOCK}.exam`,
  block: BLOCK,
  title: bi('Экзамен курса «Оператор платформы Cozystack»', 'Course exam: Cozystack Platform Operator'),
  intro: bi(
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке, где уже работает дерево тенантов «Веллума» с клиентом Nordline и включён вход через Keycloak, а вы работаете администратором платформы. Семь задач выполняются на платформе, и засчитывается её состояние вместе с тем, что показывают набранные вами команды. Задачи не зависят друг от друга, поэтому браться за них можно в любом порядке. Три задачи критические, и без любой из них экзамен не сдан: подключить клиента с деревом тенантов, квотами и доступом, вернуть пакет платформы в готовое состояние и восстановить базу клиента из резервной копии. Ни одна задача не повторяет лабораторную курса: неисправности и просьбы в них новые, а для двух обращений клиентов нужна настройка, которой в уроках не было, и найти её придётся в описании полей заказа, которое отдаёт API-сервер. Восемь вопросов проверяют, как вы понимаете платформу, а когда вы сдадите практику, экзамен задаст ещё два вопроса «объясните»: они не приносят баллов, но показывают, готовы ли вы объяснить решение коллеге. Экзамен сдан при 70 баллах из 100 и всех критических задачах. Пересдать его можно через сутки, и тогда в каждой практической задаче будет другой вариант, с другой неисправностью или просьбой и другими именами.',
    'The exam runs on a fresh Cozystack platform in this tab, where Vellum’s tenant tree with the customer Nordline already runs and people sign in through Keycloak, and you act as the platform administrator. Seven tasks are done on the platform, and what counts is its state together with what the commands you typed show. The tasks do not depend on one another, so you can take them in any order. Three tasks are critical, and you fail the exam if any one of them is not done: onboarding a customer with its tenant tree, quotas and access, bringing a platform package back to ready, and restoring a customer’s database from a backup. No task repeats a lab of the course: the faults and requests in them are new, and two customer tickets need a setting the lessons did not show, which you will have to find in the description of the order’s fields that the API server serves. Eight questions check how you understand the platform, and when you submit the practice, the exam asks two more questions of the “explain” kind: they earn no points but show whether you are ready to explain a decision to a colleague. You pass with 70 points of 100 and every critical task. You can retake the exam after a day, and every practical task will then come in another variant, with another fault or request and other names.',
  ),
  story: bi(
    'Вы выходите на смену в платформенную команду «Веллума». В очереди ждут подключение нового клиента или команды, пакет платформы, который не становится готовым, просьба о базе из резервной копии, машина клиента, которая не запускается, освобождение узла для обслуживания и два обращения клиентов с просьбами, каких в уроках не было.',
    'You start a shift in Vellum’s platform team. The queue holds the onboarding of a new customer or team, a platform package that does not become ready, a request about a database from a backup, a customer’s machine that does not start, freeing a node for maintenance, and two customer tickets with requests of a kind the lessons did not show.',
  ),
  minutes: 120,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help'],
  draws: { ticket: 2 },
  tasks: TASKS,
  explain: [
    {
      id: 'e-quota-tree',
      pool: 'e-tenants',
      prompt: bi('«Зачем родителю своя квота, если у каждого ребёнка она и так есть?» — спрашивает руководитель клиента.', '“Why does the parent need a quota of its own if every child already has one?” the customer’s lead asks.'),
      keyPoints: [
        bi('квота родителя — потолок для всего поддерева: API отказывает ребёнку, которому не хватает остатка родителя', 'the parent’s quota is the ceiling for the whole subtree: the API refuses a child for which the parent’s remainder is too small'),
        bi('остаток родителя — его квота минус квоты детей и то, что занимают его собственные поды, и отказ называет эти числа', 'the parent’s remainder is its quota minus the children’s quotas and what its own pods take, and the refusal names these numbers'),
        bi('так родитель не может пообещать детям больше, чем получил сам, а оператор видит, сколько ещё можно раздать', 'this way the parent cannot promise its children more than it got itself, and the operator sees how much is left to hand out'),
      ],
    },
    {
      id: 'e-groups',
      pool: 'e-tenants',
      prompt: bi('«Почему бы не дописать пользователя в RoleBinding тенанта?» — спрашивает новый инженер команды.', '“Why can’t we just add the user to the tenant’s RoleBinding?” a new engineer of the team asks.'),
      keyPoints: [
        bi('субъекты RoleBinding тенанта задаёт его чарт, и Helm возвращает их к шаблону при обновлении релиза', 'the tenant chart sets the subjects of the tenant’s RoleBindings, and Helm puts them back to the template at a release upgrade'),
        bi('у каждого тенанта четыре группы Keycloak по уровням, и человека кладут в группу нужного уровня', 'every tenant has four Keycloak groups by level, and a person is put into the group of the right level'),
        bi('права группы действуют в тенанте и во всех его потомках, поэтому подрядчику дают группу самого нижнего тенанта, который ему нужен', 'a group’s rights hold in the tenant and all its descendants, so a contractor gets the group of the lowest tenant he needs'),
        bi('после изменения права проверяют вопросом к API-серверу, например `kubectl auth can-i`', 'after a change the rights are checked by asking the API server, for example with `kubectl auth can-i`'),
      ],
    },
    {
      id: 'e-restore',
      pool: 'e-duty',
      prompt: bi('«Почему для восстановления удалённой базы сначала заказывают пустую?» — спрашивает клиент.', '“Why order an empty database first to restore a deleted one?” the customer asks.'),
      keyPoints: [
        bi('восстановление копии в Cozystack 1.8.0 требует существующей цели и без неё завершается ошибкой', 'restoring a backup in Cozystack 1.8.0 needs an existing target and fails without one'),
        bi('пустую базу заказывают с теми же значениями, что были у удалённой', 'the empty database is ordered with the same values the deleted one had'),
        bi('копию можно восстановить в тенант клиента или в его потомка, а восстановление в соседний или родительский тенант платформа отклоняет', 'a backup can be restored into the customer’s tenant or its descendant, while the platform refuses a restore into a sibling or parent tenant'),
      ],
    },
    {
      id: 'e-escalate',
      pool: 'e-duty',
      prompt: bi('«Почему ты передал оповещение о сети узла администратору, а не починил сам?» — спрашивает руководитель смены.', '“Why did you hand the node network alert to the administrator instead of fixing it yourself?” the shift lead asks.'),
      keyPoints: [
        bi('сеть узла и его компоненты принадлежат администратору серверов, а оператор платформы не заходит на узлы', 'the node’s network and its components belong to the server administrator, and the platform operator does not log in to nodes'),
        bi('оператор проверяет то, что видно с уровня платформы: какой это узел, его состояние и что видят клиенты на нём', 'the operator checks what the platform level shows: which node it is, its state and what customers on it see'),
        bi('в записи эскалации названы оповещение, время, узел и то, что уже проверено, чтобы администратор не начинал заново', 'the escalation record names the alert, the time, the node and what has been checked, so that the administrator does not start over'),
      ],
    },
  ],
  inTab: {
    widget: 'cozystack.lab',
    props: { lab: EXAM_LAB_ID, mode: 'exam' },
    // The exam mode of the widget boots a fresh platform and prepares the drawn tasks (labs/exam-lab.ts).
    how: [
      bi('Платформа Cozystack выше запускается сама, как только начинается попытка, и готовит задачи вашего варианта. Подготовка занимает дольше, чем в лабораторных, потому что платформа воспроизводит сразу несколько сбоев. Когда платформа готова, над консолью появляются её три узла. Задания выполняйте в консоли или в терминале платформы, а переключаются они кнопками «Консоль» и «Терминал» над окном.', 'The Cozystack platform above starts by itself when the attempt begins and prepares the tasks of your variant. The preparation takes longer than in the labs, because the platform reproduces several failures at once. Once the platform is ready, its three nodes appear above the console. Do the tasks in the platform’s console or terminal; the buttons “Console” and “Terminal” above the window switch between them.'),
      bi('Пункты в карточках отмечаются сами, как только платформа придёт в нужное состояние. Когда закончите, нажмите «Сдать практику» внизу страницы.', 'The items on the cards tick themselves as soon as the platform reaches the required state. When you are done, press “Submit the practice” at the bottom of the page.'),
    ],
  },
};

export const C2_EXAMS: Exam[] = [C2_EXAM];
