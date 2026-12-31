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
// LiveMigrateIfPossible is the strategy of VMInstance machines; the workers
// of customers' clusters run with evictionStrategy External
// (packages/apps/kubernetes-nodes/templates/nodegroup.yaml:739), and the
// comment of kubevirt-cr.yaml:134–142 describes their path: the eviction
// marks the VMI for evacuation, CAPK drains the tenant node and deletes the
// VMI, the node group's MachineHealthCheck replaces the Machine (no recorded
// drain of such a worker). Whether a machine can live-migrate is decided by
// the PVC access mode (ReadWriteMany or not, KubeVirt pkg/virt-handler/vm.go
// :1882), not by the class. A VMDisk claim is ReadWriteMany/Block in every
// class: the vm-disk chart sets no access mode and CDI takes the first claim
// property set of the LINSTOR StorageProfile
// (stand-c2-2026-12-30/12-vm-local-disk.txt). In `local` (storage layer only,
// allowRemoteVolumeAccess false) LINSTOR refuses that claim: «ReadWriteMany
// volumes require a DRBD layer or shared storage», the VMI stays Pending with
// DataVolumesReady=False, and VMDisk and VMInstance show READY True and
// WORKLOADS False; the machine never starts, so there is no drain of such a
// machine to describe (golden 12). PodDisruptionBudgets of other
// pods: CloudNativePG covers the primary with <release>-primary allowing no
// disruption (stand-recheck-2026-12-24/01-postgres-primary-node-failure.txt
// :28–34, volumes in local; upgrade-to-v1.7.md:99: the drain is refused for
// the primary of an instance with a single replica until its timeout).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const MAINTENANCE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-maint-loop',
    bi('Оператор платформы освобождает узел, и `kubectl drain` минуту печатает отказ admission webhook `virt-launcher-eviction-interceptor` для пода машины Nordline, а затем завершается, когда истекает время ожидания. Где искать причину?', 'A platform operator drains a node, and for a minute `kubectl drain` prints the refusal of the `virt-launcher-eviction-interceptor` webhook for the pod of Nordline’s machine, then times out. Where do you look for the cause?'),
    options(
      [bi('В объекте миграции `kubevirt-evacuation-…` и событиях FailedCreate машины', 'In the migration object `kubevirt-evacuation-…` and the machine’s FailedCreate events'), bi('Отказ admission webhook сам по себе нормален, потому что вместо вытеснения KubeVirt заказал перенос. Почему перенос не идёт, говорят условие миграции, например `migrationRejectedByResourceQuota`, и события о поде назначения.', 'The webhook’s refusal is normal by itself: instead of the eviction KubeVirt ordered a move. Why the move does not go is told by the migration’s condition, such as `migrationRejectedByResourceQuota`, and the events about the target pod.')],
      [bi('В PodDisruptionBudget машины', 'In the machine’s PodDisruptionBudget'), bi('У машин на платформе нет PodDisruptionBudget, и вытеснение пода машины отклоняет admission webhook KubeVirt.', 'Machines on the platform have no PodDisruptionBudget, and the eviction of a machine pod is refused by the KubeVirt webhook.')],
      [bi('В выводе самого `kubectl drain`, где напечатана полная причина отказа квоты тенанта', 'In the output of `kubectl drain` itself, which prints the full reason of the tenant quota refusal'), bi('`kubectl drain` о квоте ничего не пишет, он видит только отказ admission webhook.', '`kubectl drain` says nothing about the quota; it sees only the webhook’s refusal.')],
    ),
    ['cozy.eviction-interceptor', 'cozy.vmim'],
  ),
  mcq(
    'cozy.q.c2-maint-room',
    bi('Машине Nordline нужен под virt-launcher на 2316\u00a0МиБ памяти, квота тенанта 4\u00a0ГиБ, занято 3816\u00a0МиБ. Коллега удалил лишний под клиента на 1500\u00a0МиБ. Переедет ли машина?', 'Nordline’s machine needs a 2316 MiB virt-launcher pod, the tenant’s quota is 4 GiB, and 3816 MiB is used. A colleague deleted a spare 1500 MiB pod of the customer’s. Will the machine move?'),
    options(
      [bi('Не переедет, потому что под назначения просит столько же, сколько исходный, и вместе им нужно 4632\u00a0МиБ', 'No: the target pod requests as much as the source pod, and together they need 4632 MiB'), bi('Во время миграции оба пода существуют одновременно, поэтому в квоте должно быть свободно столько, сколько занимает весь под машины. На платформе Cozystack 1.8.0 машина переехала только после того, как квоту увеличили до 6\u00a0ГиБ.', 'During a migration both pods exist at once, so the quota must have as much free as the machine’s whole pod takes. On Cozystack 1.8.0 the machine moved only after the quota was raised to 6 GiB.')],
      [bi('Переедет, потому что освободилось 1500\u00a0МиБ и этого места в квоте хватает поду назначения', 'Yes: 1500\u00a0MiB was freed, and that is enough room in the quota for the target pod'), bi('После удаления занято 2316\u00a0МиБ, свободно около 1780\u00a0МиБ, а поду назначения нужно 2316\u00a0МиБ.', 'After the deletion 2316 MiB is used and about 1780 MiB is free, while the target pod needs 2316 MiB.')],
      [bi('Переедет, но только если снова запустить `kubectl drain` на этом узле', 'Yes, but only after `kubectl drain` is run on the node once again'), bi('Повторный drain ничего не добавит: миграция ждёт места в квоте, а не новой команды.', 'A repeated drain adds nothing: the migration waits for room in the quota, not for a new command.')],
    ),
    ['cozy.live-migration', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.c2-maint-pdb',
    bi('Все машины с узла `srv2` переехали, но `kubectl drain` всё печатает «Cannot evict pod as it would violate the pod’s disruption budget» для пода `postgres-orders-1` клиента. У базы `orders` одна реплика. Что делает оператор платформы?', 'Every machine has moved off `srv2`, but `kubectl drain` keeps printing “Cannot evict pod as it would violate the pod’s disruption budget” for the customer’s pod `postgres-orders-1`. The database `orders` has one replica. What does the platform operator do?'),
    options(
      [bi('Находит бюджет командой `kubectl get pdb` и согласует с клиентом простой его базы', 'Finds the budget with `kubectl get pdb` and agrees the database’s downtime with the customer'), bi('CloudNativePG защищает первичный экземпляр базы бюджетом `<имя>-primary`, который не разрешает вытеснить ни одного пода. Бюджеты с нулём в столбце ALLOWED DISRUPTIONS находят до работ, а простой того, что они защищают, согласуют с владельцем.', 'CloudNativePG covers the primary of a database with a `<name>-primary` budget that allows no disruption. The budgets with zero in the ALLOWED DISRUPTIONS column are found before the work, and the downtime of what they protect is agreed with its owner.')],
      [bi('Запускает drain снова с ключом `--disable-eviction`', 'Runs the drain again with the `--disable-eviction` flag'), bi('Ключ удаляет поды мимо бюджета, и база клиента остановится без договорённости с ним.', 'The flag deletes pods past the budget, and the customer’s database stops without any agreement with the customer.')],
      [bi('Ничего не делает: бюджет у машин бывает только во время переноса и скоро исчезнет', 'Does nothing: a budget exists for machines only during a move and will soon disappear'), bi('Бюджет принадлежит базе Postgres, а не машине, и сам он не исчезнет: drain завершится по истечении времени ожидания и оставит узел закрытым.', 'The budget belongs to the Postgres database, not to a machine, and it does not disappear by itself: the drain times out and leaves the node cordoned.')],
    ),
    ['k8s.drain', 'cozy.storage-class-local-replicated'],
  ),
  mcq(
    'cozy.q.c2-maint-rwo',
    bi('Инженер Nordline заказал диск VMDisk в классе `local` и машину VMInstance с этим диском. Через десять минут `kubectl get vmdisk,vminstance` показывает у обоих READY True и WORKLOADS False. Что происходит с машиной?', 'A Nordline engineer ordered a VMDisk in the `local` class and a VMInstance with that disk. Ten minutes later `kubectl get vmdisk,vminstance` shows READY True and WORKLOADS False for both. What is happening to the machine?'),
    options(
      [bi('Она так и не запустилась, потому что LINSTOR не создал том для диска', 'It never started, because LINSTOR created no volume for the disk'), bi('Заявка диска просит ReadWriteMany в любом классе, а в классе `local` нет слоя DRBD, и драйвер отказывает в заявке. Причина видна в событии ProvisioningFailed заявки, а READY True говорит лишь о том, что релиз приложения установлен.', 'The disk’s claim asks for ReadWriteMany in every class, and the `local` class has no DRBD layer, so the driver refuses the claim. The cause shows in the claim’s ProvisioningFailed event, while READY True only says that the application’s release is installed.')],
      [bi('Она работает и ждёт своей первой живой миграции', 'It runs and waits for its first live migration'), bi('WORKLOADS False значит, что рабочая нагрузка приложения не запустилась, а живая миграция на этот столбец не влияет.', 'WORKLOADS False means the application’s workload did not start, and live migration has no effect on that column.')],
      [bi('Она работает на узле, где лежит её том, и не сможет с него переехать', 'It runs on the node that holds its volume and cannot move off it'), bi('Тома у этой машины нет вовсе: драйвер отказал в заявке, и под virt-launcher так и не был создан.', 'This machine has no volume at all: the driver refused the claim, and no virt-launcher pod was ever created.')],
    ),
    ['cozy.vmdisk', 'cozy.storage-class-local-replicated'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-maint-cordon',
    bi('Оператор платформы выполнил `kubectl cordon srv2`. Что стало с машинами клиентов на этом узле?', 'The platform operator ran `kubectl cordon srv2`. What happened to the customers’ machines on that node?'),
    options(
      [bi('Они работают на месте, а новые поды на узел больше не встают', 'They run where they were, and new pods no longer land on the node'), bi('`kubectl cordon` только закрывает узел для новых подов, а уводит с него нагрузку `kubectl drain`.', '`kubectl cordon` only closes the node to new pods, while `kubectl drain` moves the load off it.')],
      [bi('Они переехали на другие узлы живой миграцией', 'They moved to other nodes by live migration'), bi('Перенос начинается, когда под virt-launcher вытесняют при `drain`, а `cordon` ничего не вытесняет.', 'A move starts when the virt-launcher pod is evicted during `drain`, and `cordon` evicts nothing.')],
      [bi('Они остановились, а поды DaemonSet остались на узле', 'They stopped, while the DaemonSet pods stayed on the node'), bi('Так выглядит вытеснение без переноса машин, а `cordon` подов не трогает.', 'That is what an eviction without moving machines looks like, while `cordon` does not touch pods.')],
      [bi('С узла ушли все поды, кроме подов DaemonSet', 'Every pod except the DaemonSet pods left the node'), bi('Это делает `kubectl drain`, которому `cordon` только предшествует.', 'That is what `kubectl drain` does, and `cordon` only comes before it.')],
    ),
    ['k8s.drain', 'cozy.virt-launcher'],
  ),
];

/** stand-c2-2026-12-30/12: a disk in `local` and its machine ten minutes after the order (columns trimmed).
 *  The event message is folded by words so that it is read without scrolling, and VMDisk and VMInstance
 *  are asked one by one: in one `kubectl get vmdisk,vminstance` the two tables have the same headers
 *  and nothing says which is which (review v07, Н-9). */
const LOCAL = `$ kubectl get pvc -n tenant-academy -o custom-columns=NAME:.metadata.name,CLASS:.spec.storageClassName,MODES:.spec.accessModes,STATUS:.status.phase
NAME             CLASS        MODES             STATUS
vm-disk-moving   replicated   [ReadWriteMany]   Bound
vm-disk-pinned   local        [ReadWriteMany]   Pending

$ kubectl get events -n tenant-academy --field-selector reason=ProvisioningFailed \\
    -o jsonpath='{.items[-1].message}{"\\n"}' | fold -s -w 72
Volume provisioning failed with infeasible error. Retries will be
delayed. rpc error: code = InvalidArgument desc = ReadWriteMany volumes
require a DRBD layer or shared storage

$ kubectl get vmdisk -n tenant-academy
NAME     READY   WORKLOADS   AGE
moving   True    True        8m56s
pinned   True    False       8m56s

$ kubectl get vminstance -n tenant-academy
NAME     READY   WORKLOADS   AGE
mover    True    True        8m56s
pinned   True    False       8m56s`;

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
    'Урок проходит освобождение узла с машинами клиентов: `kubectl cordon` и `kubectl drain`, стратегия `LiveMigrateIfPossible`, admission webhook KubeVirt, который проверяет вытеснение и превращает его в перенос, и машина, которой не хватило квоты на под назначения. Затем он объясняет по коду KubeVirt, что происходит с машиной, которая переехать не может.',
    'The lesson walks through freeing a node of customers’ machines: `kubectl cordon` and `kubectl drain`, the `LiveMigrateIfPossible` strategy, the KubeVirt eviction webhook that turns an eviction into a move, and a machine whose tenant lacked quota for the target pod. Then it explains from the KubeVirt code what happens to a machine that cannot move.',
  ),
  introduces: ['cozy.eviction-strategy', 'cozy.eviction-interceptor'],
  uses: ['cozy.vmim', 'cozy.live-migration', 'cozy.virt-launcher', 'cozy.vminstance', 'cozy.tenant-quota', 'cozy.storage-class-local-replicated', 'k8s.drain', 'k8s.events'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([OPS.kubevirtCr, OPS.nodesGroup, OPS.evictionAdmitter, OPS.migratableCondition, OPS.vmInstanceValues, OPS.storageClasses, OPS.upgradeDocs, OPS.kubevirtEviction, OPS.drain]),
  sections: [
    text(
      'hook',
      'Администратор платформы сообщает, что узлу `srv2` нужна замена памяти, и просит освободить его к вечеру. На узле работают машины Nordline и команды «Заказы». Узел выключает и чинит сам администратор платформы (этому учит следующий курс линейки, «Администратор платформы»), а дело оператора платформы — увести с узла нагрузку клиентов так, чтобы машины по возможности не останавливались, а о тех, что остановятся, клиенты знали заранее.',
      'The platform administrator reports that the node `srv2` needs a memory replacement and asks for it to be freed by the evening. Machines of Nordline and of the Orders team run on the node. The platform administrator powers the node off and repairs it (the next course of the line, “Platform Administrator,” teaches that), while the platform operator’s job is to move the customers’ load off the node so that the machines keep running where possible, and the customers know in advance about those that will stop.',
      'hook',
    ),
    text(
      'cordon',
      'Освобождение узла начинают командой `kubectl cordon`, которая закрывает узел для новых подов. Затем [[k8s.drain|`kubectl drain`]] вытесняет с узла поды, кроме подов DaemonSet, и сам закрывает узел для новых подов, если этого ещё не сделали. Поды под управлением контроллеров обычно вытесняются легко, потому что контроллеры создают замену на других узлах; исключения, о которых речь пойдёт ниже, — бюджеты PodDisruptionBudget и тома, привязанные к узлу. В поде virt-launcher работает машина, поэтому от того, как этот под вытеснят, зависит судьба машины.',
      'Freeing a node starts with `kubectl cordon`, which cordons the node so that no new pods land on it. Then [[k8s.drain|`kubectl drain`]] evicts the pods from the node, except DaemonSet pods, and cordons the node itself if that has not been done. Pods managed by controllers usually leave easily, since their controllers create replacements on other nodes; the exceptions, covered below, are PodDisruptionBudgets and volumes pinned to the node. A virt-launcher pod holds a running machine, and the machine’s fate depends on how its eviction goes.',
    ),
    quiz('check-cordon', 'cozy.q.c2-maint-cordon'),
    text(
      'strategy',
      'Что делать с машиной при вытеснении, говорит [[cozy.eviction-strategy|стратегия вытеснения]], и машинам приложения VMInstance платформа задаёт `LiveMigrateIfPossible`. Машина, которая может переехать, переезжает живой миграцией, а машина, которая не может, вытесняется, чтобы не задерживать освобождение узла. Запрос на вытеснение пода virt-launcher перехватывает [[deep.webhook|admission webhook]] `virt-launcher-eviction-interceptor.kubevirt.io`, который дальше мы будем называть [[cozy.eviction-interceptor|проверкой вытеснения]]. Для переносимой машины проверка отказывает в вытеснении, а вместо него отмечает машину и заказывает её перенос, поэтому `kubectl drain` печатает отказ за отказом, пока перенос не завершится. На платформе Cozystack 1.8.0 машине `web` не хватило квоты, и drain завершился по истечении времени ожидания:',
      'What to do with a machine on eviction is set by the [[cozy.eviction-strategy|eviction strategy]], and the platform gives the machines of the VMInstance application `LiveMigrateIfPossible`. A machine that can move live-migrates, and a machine that cannot is evicted so that it does not hold up the drain. The eviction request for a virt-launcher pod is intercepted by the [[cozy.eviction-interceptor|eviction webhook]], an [[deep.webhook|admission webhook]] `virt-launcher-eviction-interceptor.kubevirt.io`. For a movable machine it refuses the eviction and instead marks the machine and orders its move, so `kubectl drain` prints refusal after refusal until the move is done. On Cozystack 1.8.0 the machine `web` lacked quota, and the drain timed out:',
    ),
    figure('drain-out', DRAIN),
    text(
      'stuck',
      'Первый отказ говорит, что вытеснение запустило перенос машины, а следующие — что перенос уже идёт, и о квоте `kubectl drain` не пишет ничего. Причину видно в объекте миграции, который KubeVirt создал сам с именем `kubevirt-evacuation-<случайный суффикс>`, и в событиях машины. Миграция стоит в фазе Pending с условием `migrationRejectedByResourceQuota`, а события FailedCreate показывают, что поду назначения не хватило памяти в квоте тенанта:',
      'The first refusal says that the eviction started the machine’s move, the following ones say that the move is already under way, and `kubectl drain` says nothing about the quota. The cause shows in the migration object that KubeVirt created itself, named `kubevirt-evacuation-<random suffix>`, and in the machine’s events. The migration sits in the Pending phase with the condition `migrationRejectedByResourceQuota`, and the FailedCreate events show that the target pod lacked memory in the tenant’s quota:',
    ),
    figure('stuck-out', STUCK),
    quiz('check-loop', 'cozy.q.c2-maint-loop'),
    text(
      'room',
      'Под назначения просит столько же, сколько исходный, и во время миграции работают оба. Поэтому в квоте клиента должно быть свободно столько, сколько занимает весь под машины, здесь 2316\u00a0МиБ, и удаление небольшого соседнего пода не помогло. Платформенная команда договаривается с клиентом: временно увеличивает его квоту в пределах пула родителя или просит освободить место. Миграция не исчезает, когда drain завершился по истечении времени ожидания или узел открыли, и продолжает ждать места. На платформе Cozystack 1.8.0 она дошла до Succeeded примерно через десять секунд после того, как квоту увеличили до 6\u00a0ГиБ, и машина переехала на другой узел, сохранив адрес:',
      'The target pod requests as much as the source pod, and both run during the migration. So the customer’s quota must have as much free as the machine’s whole pod takes, 2316 MiB here, and deleting a small neighboring pod did not help. The platform team comes to an agreement with the customer: it raises the customer’s quota for a while within the parent’s pool, or asks the customer to free room. The migration does not disappear when the drain times out or the node is uncordoned, and keeps waiting for room. On Cozystack 1.8.0 it reached Succeeded about ten seconds after the quota was raised to 6 GiB, and the machine moved to another node, keeping its address:',
    ),
    figure('raised-out', RAISED),
    quiz('check-room', 'cozy.q.c2-maint-room'),
    text(
      'pdb',
      'У самих машин VMInstance PodDisruptionBudget нет ни до, ни во время, ни после переноса, и вытеснение пода машины отклоняет только проверка вытеснения KubeVirt. Но на узле платформы работают и другие поды клиентов, и у некоторых из них бюджет есть. CloudNativePG защищает первичный экземпляр каждой базы Postgres бюджетом `<имя>-primary`, который не разрешает вытеснить ни одного пода: на платформе Cozystack 1.8.0 у базы `orders` с томами в классе `local` бюджет `postgres-orders-primary` показывал ALLOWED DISRUPTIONS 0. По документации Cozystack 1.8 drain получает отказ на вытеснение первичного экземпляра базы с одной репликой, пока не истечёт время ожидания, и оставляет узел закрытым. Поэтому перед работами оператор платформы находит командой `kubectl get pdb -A` бюджеты с нулём в столбце ALLOWED DISRUPTIONS и согласует с клиентом простой его базы. Когда все поды ушли, узел можно отдавать администратору, а после работ его открывают командой `kubectl uncordon`, иначе скедулер так и не будет ставить на него поды.',
      'VMInstance machines themselves have no PodDisruptionBudget, neither before nor during nor after a move, and the eviction of a machine pod is refused only by the KubeVirt webhook. But other customer pods run on a platform node too, and some of them do have a budget. CloudNativePG covers the primary of every Postgres database with a `<name>-primary` budget that allows no disruption: on Cozystack 1.8.0 the database `orders`, with its volumes in the `local` class, had the budget `postgres-orders-primary` showing ALLOWED DISRUPTIONS 0. According to the Cozystack 1.8 documentation, a drain cannot evict the primary of a single-replica database: every eviction is refused until the drain times out, and the node stays cordoned. So before the work the platform operator lists with `kubectl get pdb -A` the budgets with zero in the ALLOWED DISRUPTIONS column and agrees the database’s downtime with the customer. When all the pods have left, the node can be handed to the platform administrator, and after the work it is uncordoned with `kubectl uncordon`, otherwise the scheduler never puts pods on it again.',
    ),
    quiz('check-pdb', 'cozy.q.c2-maint-pdb'),
    text(
      'workers',
      'Не каждая машина на узле принадлежит приложению VMInstance. Рабочие узлы кластеров Kubernetes клиентов из модуля 9 тоже работают как машины KubeVirt, но чарт группы узлов задаёт им стратегию `External`, и живой миграцией их не переносят. По комментарию в чарте `kubevirt` платформы вытеснение только отмечает такую машину для эвакуации, а дальше работает Cluster API: его провайдер KubeVirt освобождает соответствующий узел внутри кластера клиента и удаляет машину, а MachineHealthCheck группы заменяет её новой машиной на другом узле. Для клиента это замена рабочего узла, поэтому его предупреждают, что поды с этого узла перезапустятся на других узлах его кластера.',
      'Not every machine on a node belongs to the VMInstance application. The worker nodes of customers’ Kubernetes clusters from module 9 run as KubeVirt machines too, but the node group chart gives them the `External` strategy, and they are not moved by live migration. According to the comment in the platform’s `kubevirt` chart, the eviction only marks such a machine for evacuation, and then Cluster API takes over: its KubeVirt provider drains the matching node inside the customer’s cluster and deletes the machine, and the node group’s MachineHealthCheck replaces it with a new machine on another node. For the customer this is a replacement of a worker node, so the customer is warned that the pods of that node will restart on other nodes of its cluster.',
    ),
    text(
      'cannot',
      'Переедет ли машина, решает режим доступа её тома. Чарт `vm-disk` режима доступа не задаёт, поэтому CDI берёт первый набор свойств из StorageProfile класса, а у драйвера LINSTOR это ReadWriteMany в блочном режиме, в любом классе. Значит, заявка каждого диска VMDisk открыта в режиме ReadWriteMany, и при освобождении узла каждая работающая машина VMInstance переезжает живой миграцией. Режим доступа виден в столбце ACCESS MODES вывода `kubectl get pvc`, а итог — в столбце LIVE-MIGRATABLE вывода `kubectl get vmi -o wide`. Класс `local` машины, которая не может переехать, не даёт: он хранит одну копию тома без слоя DRBD, и драйвер LINSTOR отказывает в заявке ReadWriteMany. На платформе Cozystack 1.8.0 диск в этом классе так и не получил тома, импорт образа не начался, а VirtualMachineInstance машины осталась в Pending с условием `DataVolumesReady=False`. При этом VMDisk и VMInstance показывали READY True и WORKLOADS False. READY True говорит только о том, что релиз приложения установлен, а WORKLOADS False значит, что его рабочая нагрузка не запустилась, поэтому причину ищут в заявке на том и её событиях:',
      'Whether a machine can move is decided by the access mode of its volume. The `vm-disk` chart sets no access mode, so CDI takes the first property set of the class’s StorageProfile, which for the LINSTOR driver is ReadWriteMany in block mode, in every class. So the claim of every VMDisk is ReadWriteMany, and when a node is freed every running VMInstance machine moves by live migration. The access mode shows in the ACCESS MODES column of `kubectl get pvc`, and the outcome in the LIVE-MIGRATABLE column of `kubectl get vmi -o wide`. The `local` class does not produce a machine that cannot move: it keeps a single copy of the volume without a DRBD layer, and the LINSTOR driver refuses a ReadWriteMany claim. On Cozystack 1.8.0 a disk in this class never got a volume, the image import never started, and the machine’s VirtualMachineInstance stayed in Pending with the condition `DataVolumesReady=False`. Meanwhile VMDisk and VMInstance showed READY True and WORKLOADS False. READY True only says that the application’s release is installed, while WORKLOADS False means its workload did not start, so the cause is looked for in the volume claim and its events:',
    ),
    figure('local-out', LOCAL),
    text(
      'unmovable',
      'Если заявка машины всё же открыта не в режиме ReadWriteMany, по коду KubeVirt v1.9.0, который закреплён в Cozystack 1.8.0, машина получает условие `LiveMigratable=False` с причиной `DisksNotLiveMigratable` и сообщением «cannot migrate VMI: PVC … is not shared, live migration requires that all PVCs must be shared (using ReadWriteMany access mode)». При стратегии `LiveMigrateIfPossible` проверка вытеснения пропускает такой запрос: под virt-launcher удаляется, машина останавливается, а VMInstance, у которого по умолчанию `runStrategy: Always`, запускает её снова новым подом там, где доступен её том. Поэтому до работ оператор платформы смотрит столбец LIVE-MIGRATABLE у машин узла и предупреждает владельцев тех, у кого там False. В лабораторной у всех машин узла диски в классе `replicated`, поэтому столбец покажет True у каждой. Машин с False на этой платформе нет, и то, что с ними происходит при drain, этот абзац описывает по коду KubeVirt.',
      'If a machine’s claim is nevertheless not ReadWriteMany, then according to the code of KubeVirt v1.9.0, which Cozystack 1.8.0 pins, the machine gets the condition `LiveMigratable=False` with the reason `DisksNotLiveMigratable` and the message “cannot migrate VMI: PVC … is not shared, live migration requires that all PVCs must be shared (using ReadWriteMany access mode)”. Under the `LiveMigrateIfPossible` strategy the webhook lets such an eviction through: the virt-launcher pod is deleted, the machine stops, and the VMInstance, which has `runStrategy: Always` by default, starts it again with a new pod wherever its volume is reachable. So before the work the platform operator checks the LIVE-MIGRATABLE column of the node’s machines and warns the owners of those that show False there. In the lab every machine of the node has its disk in the `replicated` class, so the column shows True for each of them. That platform has no machines showing False, and what happens to them during a drain is described in this paragraph from the KubeVirt code.',
    ),
    quiz('check-rwo', 'cozy.q.c2-maint-rwo'),
    text(
      'shortcuts',
      'Два коротких пути выглядят соблазнительно, но останавливают машины. Удаление пода virt-launcher вручную не переносит машину, а останавливает её, и VMInstance запускает её снова. Ключ `--disable-eviction` у `kubectl drain` удаляет поды в обход механизма вытеснения, а значит, и в обход проверки вытеснения KubeVirt, поэтому все машины узла остановятся вместо переноса. Если машина не переезжает, оператор платформы ищет причину в объекте миграции, а не обходит вытеснение. Машину, которая переехать не может и создана до того, как платформа задала стратегию `LiveMigrateIfPossible`, ждёт ещё одна особенность: по комментарию в чарте `kubevirt` платформы она сохраняет прежнюю стратегию и не даёт освободить узел, пока её не перезапустят.',
      'Two shortcuts look tempting but stop machines. Deleting a virt-launcher pod by hand does not move the machine but stops it, and the VMInstance starts it again. The `--disable-eviction` flag of `kubectl drain` deletes pods without going through the Eviction API, and so bypasses the KubeVirt webhook, so every machine on the node stops instead of moving. If a machine does not move, the platform operator looks for the cause in the migration object instead of going around the eviction. A machine that cannot move and was created before the platform set the `LiveMigrateIfPossible` strategy has one more quirk: according to the comment in the platform’s `kubevirt` chart, it keeps its former strategy and holds the node until it is restarted.',
    ),
    summary(
      'Узел освобождают командами `kubectl cordon` и `kubectl drain`, а после работ открывают командой `kubectl uncordon`. Платформа задаёт машинам стратегию `LiveMigrateIfPossible`: проверка вытеснения превращает вытеснение переносимой машины в перенос и отказывает drain, пока перенос не закончится, а причину задержки, например квоту клиента на под назначения, показывают объект миграции и события FailedCreate. Заявка диска VMDisk в любом классе открыта в режиме ReadWriteMany, поэтому машины переезжают живой миграцией, а машина с диском в классе `local` на Cozystack 1.8.0 не запускается вовсе: READY True при WORKLOADS False значит, что рабочая нагрузка приложения не запустилась. Drain задерживают и бюджеты PodDisruptionBudget первичных экземпляров баз, рабочие узлы кластеров клиентов заменяет Cluster API, а удаление пода virt-launcher и ключ `--disable-eviction` останавливают машины.',
      'A node is freed with `kubectl cordon` and `kubectl drain`, and opened after the work with `kubectl uncordon`. The platform gives machines the `LiveMigrateIfPossible` strategy: the eviction webhook turns the eviction of a movable machine into a move and refuses the drain until the move ends, and the cause of a delay, such as the customer’s quota for the target pod, is shown by the migration object and the FailedCreate events. A VMDisk claim is ReadWriteMany in every class, so machines move by live migration, while a machine with a disk in the `local` class does not start at all on Cozystack 1.8.0: READY True with WORKLOADS False means the application’s workload did not start. The drain is also held by the PodDisruptionBudgets of database primaries, the workers of customers’ clusters are replaced by Cluster API, and deleting the virt-launcher pod and the `--disable-eviction` flag stop machines.',
    ),
  ],
};
