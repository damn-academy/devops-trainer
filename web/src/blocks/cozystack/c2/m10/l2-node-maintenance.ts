// Module 10, lesson 2 «Узел на обслуживание». kubectl cordon and drain; the
// platform's eviction strategy LiveMigrateIfPossible
// (packages/system/kubevirt/templates/kubevirt-cr.yaml:129, its comment: a VMI
// keeps the strategy it was created with). A drain of a node with a machine
// whose tenant has no quota for the target pod
// (stand-luks-2026-12-24/05-drain-quota-migration.txt): every eviction denied
// by the webhook virt-launcher-eviction-interceptor.kubevirt.io, the first
// time «Eviction triggered evacuation of VMI …», then «Evacuation in
// progress: …»; the migration kubevirt-evacuation-<random> Pending with
// migrationRejectedByResourceQuota=True; the refusal only in FailedCreate
// events; the target pod requesting as much as the source pod (2316Mi), so
// the quota needs a whole pod free; the migration not removed after the drain
// timed out or the node was uncordoned, and finished about ten seconds after
// the quota was raised to 6Gi; no PodDisruptionBudget for the machine. A
// machine that cannot move is taught from the KubeVirt v1.9.0 code, not from
// a recorded run (C2-DESIGN «Решения координатора»): LiveMigratable=False
// with the reason DisksNotLiveMigratable and the message «cannot migrate
// VMI: PVC … is not shared, live migration requires that all PVCs must be
// shared (using ReadWriteMany access mode)» (pkg/virt-handler/vm.go:1247–1291,
// :1882), the webhook letting the eviction of such a launcher through under
// LiveMigrateIfPossible (admitters/pod-eviction-admitter.go:152–162), and the
// VMInstance runStrategy Always starting the machine again
// (packages/apps/vm-instance/values.yaml:63, templates/vm.yaml:47–50).
// kubectl drain --disable-eviction deletes pods past the eviction API
// (kubectl documentation). The node itself is the administrator's: course C3.
// On the separate stand the tenant was called academy.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const MAINTENANCE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-maint-loop',
    bi('Оператор освобождает узел, и `kubectl drain` минуту печатает отказ вебхука `virt-launcher-eviction-interceptor` для пода машины Nordline, а затем завершается по таймауту. Где искать причину?', 'An operator drains a node, and for a minute `kubectl drain` prints the refusal of the `virt-launcher-eviction-interceptor` webhook for the pod of Nordline’s machine, then ends on its timeout. Where do you look for the cause?'),
    options(
      [bi('В объекте миграции `kubevirt-evacuation-…` и событиях FailedCreate машины', 'In the migration object `kubevirt-evacuation-…` and the machine’s FailedCreate events'), bi('Отказ вебхука сам по себе нормален, потому что вместо выселения KubeVirt заказал перенос. Почему перенос не идёт, говорят условие миграции, например `migrationRejectedByResourceQuota`, и события о поде назначения.', 'The webhook’s refusal is normal by itself: instead of the eviction KubeVirt ordered a move. Why the move does not go is told by the migration’s condition, such as `migrationRejectedByResourceQuota`, and the events about the target pod.')],
      [bi('В PodDisruptionBudget машины', 'In the machine’s PodDisruptionBudget'), bi('У машин на платформе нет PodDisruptionBudget: единственный отказ идёт от вебхука KubeVirt.', 'Machines on the platform have no PodDisruptionBudget: the only refusal comes from the KubeVirt webhook.')],
      [bi('В выводе самого `kubectl drain`, где напечатана полная причина отказа квоты тенанта', 'In the output of `kubectl drain` itself, which prints the full reason of the tenant quota refusal'), bi('`kubectl drain` о квоте ничего не пишет, он видит только отказ вебхука.', '`kubectl drain` says nothing about the quota; it sees only the webhook’s refusal.')],
    ),
    ['cozy.eviction-interceptor', 'cozy.vmim'],
  ),
  mcq(
    'cozy.q.c2-maint-room',
    bi('Машине Nordline нужен под virt-launcher на 2316\u00a0МиБ памяти, квота тенанта 4\u00a0ГиБ, занято 3816\u00a0МиБ. Коллега удалил лишний под клиента на 1500\u00a0МиБ. Переедет ли машина?', 'Nordline’s machine needs a 2316 MiB virt-launcher pod, the tenant’s quota is 4 GiB, and 3816 MiB is used. A colleague deleted a spare pod of the customer’s worth 1500 MiB. Will the machine move?'),
    options(
      [bi('Не переедет, потому что под назначения просит столько же, сколько исходный, и вместе им нужно 4632\u00a0МиБ', 'No: the target pod requests as much as the source pod, and together they need 4632 MiB'), bi('Во время миграции оба пода существуют одновременно, поэтому в квоте должно быть свободно столько, сколько занимает весь под машины. На отдельном стенде машина переехала только после того, как квоту увеличили до 6\u00a0ГиБ.', 'During a migration both pods exist at once, so the quota must have as much free as the machine’s whole pod takes. On the separate stand the machine moved only after the quota was raised to 6 GiB.')],
      [bi('Переедет, потому что освободилось 1500\u00a0МиБ и этого места в квоте хватает поду назначения', 'Yes: 1500\u00a0MiB was freed, and that is enough room in the quota for the target pod'), bi('После удаления занято 2316\u00a0МиБ, свободно около 1780\u00a0МиБ, а поду назначения нужно 2316\u00a0МиБ.', 'After the deletion 2316 MiB is used and about 1780 MiB is free, while the target pod needs 2316 MiB.')],
      [bi('Переедет, но только если снова запустить `kubectl drain` на этом узле', 'Yes, but only after `kubectl drain` is run on the node once again'), bi('Повторный drain ничего не добавит: миграция ждёт места в квоте, а не новой команды.', 'A repeated drain adds nothing: the migration waits for room in the quota, not for a new command.')],
    ),
    ['cozy.live-migration', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.c2-maint-rwo',
    bi('На узле, который освобождают, работает машина Nordline с диском в классе `local`. Что с ней будет при `kubectl drain`?', 'On the node being drained runs a Nordline machine with a disk in the `local` class. What happens to it on `kubectl drain`?'),
    options(
      [bi('Вебхук пропустит выселение, машина остановится и запустится заново на другом узле', 'The webhook lets the eviction through, the machine stops and starts again on another node'), bi('Том `local` доступен только с одного узла, поэтому машина не может переехать живой миграцией. При стратегии `LiveMigrateIfPossible` такую машину выселяют, а VMInstance с `runStrategy: Always` запускает её снова. Клиента предупреждают о перезапуске заранее.', 'A `local` volume is reachable from one node only, so the machine cannot live-migrate. Under the `LiveMigrateIfPossible` strategy such a machine is evicted, and the VMInstance with `runStrategy: Always` starts it again. The customer is warned about the restart in advance.')],
      [bi('Машина переедет живой миграцией, как любая другая', 'The machine live-migrates like any other'), bi('Для живой миграции диск должен быть доступен с обоих узлов, а том `local` лежит на одном.', 'For live migration the disk must be reachable from both nodes, while a `local` volume sits on one.')],
      [bi('Drain будет ждать, пока клиент сам выключит машину и освободит её диск в классе `local`', 'The drain waits until the customer switches the machine off and frees its disk in the `local` class'), bi('Так было бы со стратегией `LiveMigrate`, а платформа задаёт `LiveMigrateIfPossible`, которая такую машину выселяет.', 'That would happen with the `LiveMigrate` strategy, while the platform sets `LiveMigrateIfPossible`, which evicts such a machine.')],
    ),
    ['cozy.eviction-strategy', 'cozy.storage-class-local-replicated'],
  ),
];

/** stand-luks-2026-12-24/05: the drain, with the repeated refusals left out (…). */
const DRAIN = `$ kubectl drain vm-instance-node1 --ignore-daemonsets --delete-emptydir-data --pod-selector=kubevirt.io=virt-launcher --timeout=60s
node/vm-instance-node1 cordoned
evicting pod tenant-academy/virt-launcher-vm-instance-web-bbfd2
error when evicting pods/"virt-launcher-vm-instance-web-bbfd2" -n "tenant-academy" (will retry after 5s): admission webhook "virt-launcher-eviction-interceptor.kubevirt.io" denied the request: Eviction triggered evacuation of VMI "tenant-academy/vm-instance-web"
evicting pod tenant-academy/virt-launcher-vm-instance-web-bbfd2
error when evicting pods/"virt-launcher-vm-instance-web-bbfd2" -n "tenant-academy" (will retry after 5s): admission webhook "virt-launcher-eviction-interceptor.kubevirt.io" denied the request: Evacuation in progress: Eviction triggered evacuation of VMI "tenant-academy/vm-instance-web"
…
error: unable to drain node "vm-instance-node1" due to error: error when evicting pods/"virt-launcher-vm-instance-web-bbfd2" -n "tenant-academy": global timeout reached: 1m0s, continuing command...
There are pending nodes to be drained:
 vm-instance-node1
error when evicting pods/"virt-launcher-vm-instance-web-bbfd2" -n "tenant-academy": global timeout reached: 1m0s
[exit code 1]`;

/** stand-luks-2026-12-24/05: the migration KubeVirt ordered and the quota refusal of its target pod. */
const STUCK = `$ kubectl get events -n tenant-academy --field-selector reason=FailedCreate -o jsonpath='{.items[0].message}{"\\n"}{.items[-1].count} {.items[-1].message}{"\\n"}'
Error creating pod: pods "virt-launcher-vm-instance-web-2mtg9" is forbidden: exceeded quota: tenant-quota, requested: limits.memory=2316Mi,requests.memory=2316Mi, used: limits.memory=3816Mi,requests.memory=3816Mi, limited: limits.memory=4Gi,requests.memory=4294967296
5 (combined from similar events): Error creating pod: pods "virt-launcher-vm-instance-web-48znd" is forbidden: exceeded quota: tenant-quota, requested: limits.memory=2316Mi,requests.memory=2316Mi, used: limits.memory=3816Mi,requests.memory=3816Mi, limited: limits.memory=4Gi,requests.memory=4294967296

$ kubectl get vmim -n tenant-academy -o jsonpath='{range .items[*]}{.metadata.name} {.status.phase} {range .status.conditions[*]}{.type}={.status} {end}{"\\n"}{end}'
kubevirt-evacuation-fkjg5 Pending migrationRejectedByResourceQuota=True `;

/** stand-luks-2026-12-24/05: the quota raised; the phases of the waiting migration every 5 s. */
const RAISED = `$ kubectl patch tenants.apps.cozystack.io -n tenant-root academy --type merge -p '{"spec":{"resourceQuotas":{"memory":"6Gi"}}}'
tenant.apps.cozystack.io/academy patched

$ date -u +%T
08:57:48

+5s Pending
+10s Scheduling
+15s Scheduling
+20s Running
+25s Succeeded

$ kubectl get vmi -n tenant-academy -o wide
NAME              AGE     PHASE     IP            NODENAME            READY   LIVE-MIGRATABLE   PAUSED
vm-instance-web   8m18s   Running   10.250.0.11   vm-instance-node2   True    True              `;

export const nodeMaintenance: Lesson = {
  id: `${BLOCK}.node-maintenance`,
  block: BLOCK,
  title: bi('Как освободить узел от машин клиентов перед обслуживанием', 'How to free a node of customers’ machines before maintenance'),
  summary: bi(
    'Урок проходит освобождение узла с машинами клиентов: `kubectl cordon` и `kubectl drain`, стратегия `LiveMigrateIfPossible`, вебхук выселения KubeVirt, который превращает выселение в перенос, и машина, которой не хватило квоты на под назначения. Затем он объясняет по коду KubeVirt, что происходит с машиной, которая переехать не может.',
    'The lesson walks through freeing a node of customers’ machines: `kubectl cordon` and `kubectl drain`, the `LiveMigrateIfPossible` strategy, the KubeVirt eviction webhook that turns an eviction into a move, and a machine whose tenant lacked quota for the target pod. Then it explains from the KubeVirt code what happens to a machine that cannot move.',
  ),
  introduces: ['cozy.eviction-strategy', 'cozy.eviction-interceptor'],
  uses: ['cozy.vmim', 'cozy.live-migration', 'cozy.virt-launcher', 'cozy.vminstance', 'cozy.tenant-quota', 'cozy.storage-class-local-replicated', 'k8s.drain', 'k8s.events'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([OPS.kubevirtCr, OPS.evictionAdmitter, OPS.migratableCondition, OPS.vmInstanceValues, OPS.kubevirtEviction, OPS.drain]),
  sections: [
    text(
      'hook',
      'Администратор серверов сообщает, что узлу `srv2` нужна замена памяти, и просит освободить его к вечеру. На узле работают машины Nordline и команды «Заказы». Узел выключает и чинит администратор (этому учит курс C3), а дело оператора платформы — увести с узла нагрузку клиентов так, чтобы машины по возможности не останавливались, а о тех, что остановятся, клиенты знали заранее.',
      'The server administrator reports that the node `srv2` needs a memory replacement and asks to free it by the evening. Machines of Nordline and of the Orders team run on the node. The administrator powers the node off and repairs it (course C3 teaches that), while the platform operator’s job is to move the customers’ load off the node so that the machines keep running where possible, and the customers know in advance about those that will stop.',
      'hook',
    ),
    text(
      'cordon',
      'Освобождение узла начинают командой `kubectl cordon`, которая закрывает узел для новых подов. Затем [[k8s.drain|`kubectl drain`]] выселяет с узла поды, кроме подов DaemonSet, и сам ставит узел на cordon, если этого ещё не сделали. Обычные поды выселяются без затруднений, потому что их контроллеры создают замену на других узлах. Под virt-launcher держит работающую машину, и его выселение решает судьба машины.',
      'Freeing a node starts with `kubectl cordon`, which closes the node to new pods. Then [[k8s.drain|`kubectl drain`]] evicts the pods from the node, except DaemonSet pods, and cordons the node itself if that has not been done. Ordinary pods are easy: their controllers create replacements on other nodes. A virt-launcher pod holds a running machine, and the machine’s fate depends on how its eviction goes.',
    ),
    text(
      'strategy',
      'Что делать с машиной при выселении, говорит [[cozy.eviction-strategy|стратегия выселения]], и платформа задаёт всем машинам `LiveMigrateIfPossible`. Машина, которая может переехать, переезжает живой миграцией, а машина, которая не может, выселяется, чтобы не держать узел. Запрос на выселение пода virt-launcher перехватывает [[cozy.eviction-interceptor|вебхук выселения]] `virt-launcher-eviction-interceptor.kubevirt.io`. Для переносимой машины он отказывает в выселении, а вместо него отмечает машину и заказывает её перенос, поэтому `kubectl drain` печатает отказ за отказом, пока перенос не завершится. На отдельном стенде машине `web` не хватило квоты, и drain завершился по таймауту:',
      'What to do with a machine on eviction is set by the [[cozy.eviction-strategy|eviction strategy]], and the platform gives every machine `LiveMigrateIfPossible`. A machine that can move live-migrates, and a machine that cannot is evicted so as not to hold the node. The eviction request for a virt-launcher pod is intercepted by the [[cozy.eviction-interceptor|eviction webhook]] `virt-launcher-eviction-interceptor.kubevirt.io`. For a movable machine it refuses the eviction and instead marks the machine and orders its move, so `kubectl drain` prints refusal after refusal until the move is done. On a separate stand the machine `web` lacked quota, and the drain ended on its timeout:',
    ),
    figure('drain-out', DRAIN),
    text(
      'stuck',
      'Первый отказ говорит, что выселение запустило перенос машины, а следующие — что перенос уже идёт, и о квоте `kubectl drain` не пишет ничего. Причину видно в объекте миграции, который KubeVirt создал сам с именем `kubevirt-evacuation-<случайный суффикс>`, и в событиях машины. Миграция стоит в фазе Pending с условием `migrationRejectedByResourceQuota`, а события FailedCreate показывают, что поду назначения не хватило памяти в квоте тенанта:',
      'The first refusal says that the eviction started the machine’s move, the following ones say that the move is already under way, and `kubectl drain` says nothing about the quota. The cause shows in the migration object that KubeVirt created itself, named `kubevirt-evacuation-<random suffix>`, and in the machine’s events. The migration sits in the Pending phase with the condition `migrationRejectedByResourceQuota`, and the FailedCreate events show that the target pod lacked memory in the tenant’s quota:',
    ),
    figure('stuck-out', STUCK),
    quiz('check-loop', 'cozy.q.c2-maint-loop'),
    text(
      'room',
      'Под назначения просит столько же, сколько исходный, и во время миграции работают оба. Поэтому в квоте клиента должно быть свободно столько, сколько занимает весь под машины, здесь 2316\u00a0МиБ, и удаление небольшого соседнего пода на стенде не помогло. Платформенная команда договаривается с клиентом: временно увеличивает его квоту в пределах пула родителя или просит освободить место. Миграция не исчезает, когда drain завершился по таймауту или узел открыли, и продолжает ждать места. На стенде она дошла до Succeeded примерно через десять секунд после того, как квоту увеличили до 6\u00a0ГиБ, и машина переехала на другой узел, сохранив адрес:',
      'The target pod requests as much as the source pod, and both run during the migration. So the customer’s quota must have as much free as the machine’s whole pod takes, 2316 MiB here, and deleting a small neighbouring pod on the stand did not help. The platform team agrees with the customer: it raises the customer’s quota for a while within the parent’s pool, or asks the customer to free room. The migration does not disappear when the drain times out or the node is uncordoned, and keeps waiting for room. On the stand it reached Succeeded about ten seconds after the quota was raised to 6 GiB, and the machine moved to another node, keeping its address:',
    ),
    figure('raised-out', RAISED),
    text(
      'pdb',
      'PodDisruptionBudget у машин на платформе нет ни до, ни во время, ни после переноса, и единственный отказ при освобождении узла идёт от вебхука KubeVirt. Когда все машины переехали, на узле не остаётся подов virt-launcher, и узел можно отдавать администратору. После работ узел открывают командой `kubectl uncordon`, иначе скедулер так и не будет ставить на него поды.',
      'Machines on the platform have no PodDisruptionBudget, neither before nor during nor after a move, and the only refusal while freeing a node comes from the KubeVirt webhook. When every machine has moved, no virt-launcher pods remain on the node, and it can be handed to the administrator. After the work the node is opened with `kubectl uncordon`, otherwise the scheduler never puts pods on it again.',
    ),
    quiz('check-room', 'cozy.q.c2-maint-room'),
    text(
      'cannot',
      'Машина, которая переехать не может, ведёт себя иначе, и это видно по коду KubeVirt v1.9.0, который закреплён в Cozystack 1.8.0. Чаще всего причина в диске: если том машины доступен только с одного узла, как том в классе `local`, KubeVirt ставит машине условие `LiveMigratable=False` с причиной `DisksNotLiveMigratable` и сообщением «cannot migrate VMI: PVC … is not shared, live migration requires that all PVCs must be shared (using ReadWriteMany access mode)». При стратегии `LiveMigrateIfPossible` вебхук такое выселение пропускает. Под virt-launcher удаляется, машина останавливается, а VMInstance, у которого по умолчанию `runStrategy: Always`, запускает её заново на другом узле. Для клиента это перезапуск, поэтому список таких машин составляют до работ и предупреждают их владельцев. В лабораторной эту часть показывает модель по коду KubeVirt, потому что на общем кластере, где записывались эталоны, узлы трогать нельзя.',
      'A machine that cannot move behaves differently, and this shows in the code of KubeVirt v1.9.0, which Cozystack 1.8.0 pins. Most often the reason is the disk: if the machine’s volume is reachable from one node only, like a volume in the `local` class, KubeVirt gives the machine the condition `LiveMigratable=False` with the reason `DisksNotLiveMigratable` and the message “cannot migrate VMI: PVC … is not shared, live migration requires that all PVCs must be shared (using ReadWriteMany access mode)”. Under the `LiveMigrateIfPossible` strategy the webhook lets such an eviction through. The virt-launcher pod is deleted, the machine stops, and the VMInstance, which has `runStrategy: Always` by default, starts it again on another node. For the customer this is a restart, so a list of such machines is made before the work and their owners are warned. In the lab this part is shown by a model built from the KubeVirt code, because nodes of the shared cluster where the references were recorded must not be touched.',
    ),
    text(
      'shortcuts',
      'Два коротких пути выглядят соблазнительно, но останавливают машины. Удаление пода virt-launcher вручную не переносит машину, а останавливает её, и VMInstance запускает её снова. Ключ `--disable-eviction` у `kubectl drain` удаляет поды мимо механизма выселения, а значит, и мимо вебхука KubeVirt, поэтому все машины узла остановятся вместо переноса. Если машина не переезжает, оператор ищет причину в объекте миграции, а не обходит выселение. Машину, созданную до того, как платформа задала стратегию `LiveMigrateIfPossible`, ждёт ещё одна особенность: по комментарию в чарте `kubevirt` платформы она сохраняет прежнюю стратегию и держит узел, пока её не перезапустят.',
      'Two shortcuts look tempting but stop machines. Deleting a virt-launcher pod by hand does not move the machine but stops it, and the VMInstance starts it again. The `--disable-eviction` flag of `kubectl drain` deletes pods past the eviction mechanism, and so past the KubeVirt webhook, so every machine on the node stops instead of moving. If a machine does not move, the operator looks for the cause in the migration object instead of going around the eviction. A machine created before the platform set the `LiveMigrateIfPossible` strategy has one more quirk: according to the comment in the platform’s `kubevirt` chart, it keeps its former strategy and holds the node until it is restarted.',
    ),
    quiz('check-rwo', 'cozy.q.c2-maint-rwo'),
    summary(
      'Узел освобождают командами `kubectl cordon` и `kubectl drain`, а после работ открывают командой `kubectl uncordon`. Платформа задаёт машинам стратегию `LiveMigrateIfPossible`: вебхук выселения превращает выселение переносимой машины в перенос и отказывает drain, пока перенос не закончится, а причину задержки, например квоту клиента на под назначения, показывают объект миграции и события FailedCreate. Машина с диском на одном узле выселяется и перезапускается на другом узле, поэтому её владельца предупреждают заранее, а удаление пода virt-launcher и ключ `--disable-eviction` останавливают машины.',
      'A node is freed with `kubectl cordon` and `kubectl drain`, and opened after the work with `kubectl uncordon`. The platform gives machines the `LiveMigrateIfPossible` strategy: the eviction webhook turns the eviction of a movable machine into a move and refuses the drain until the move ends, and the cause of a delay, such as the customer’s quota for the target pod, is shown by the migration object and the FailedCreate events. A machine with a disk on one node is evicted and restarted on another node, so its owner is warned in advance, while deleting the virt-launcher pod and the `--disable-eviction` flag stop machines.',
    ),
  ],
};
