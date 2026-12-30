// Module 10, lesson 1 «Перенос машины без остановки». Neither admin nor
// super-admin of a tenant may create a VirtualMachineInstanceMigration
// (stand-c2-2026-12-24/05); the machine legacy with evictionStrategy
// LiveMigrateIfPossible and LiveMigratable=True; the migration object
// legacy-move-1 going Pending → Scheduling → Running → Succeeded in 16 s
// with a second virt-launcher pod on the target node; migrationState ws3 →
// ws1, 2 s of copying, mode PreCopy; the IP kept, the application Ready; the
// events PreparingTarget, Migrating, Migrated and two Warning SyncFailed that
// are part of a normal handover (05). KubeVirt v1.9.0 is the version pinned by
// packages/system/kubevirt-operator/Makefile.
// On the reference platform c2rec was Vellum and acme was Nordline.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const MIGRATION_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-mig-who',
    bi('Суперадминистратор Nordline хочет сам перенести свою машину `legacy` с перегруженного узла и просит объяснить, какой объект создать. Что ответить?', 'Nordline’s super-admin wants to move the machine `legacy` off an overloaded node on their own and asks which object to create. What is the answer?'),
    options(
      [bi('Переносом занимается платформенная команда, а роли тенанта не могут создать VirtualMachineInstanceMigration', 'Moves are the platform team’s job: tenant roles cannot create a VirtualMachineInstanceMigration'), bi('На платформе Cozystack 1.8.0 обе роли получили «no» на создание объекта миграции. Узлы — общий ресурс платформы, поэтому переносом распоряжается её команда.', 'On Cozystack 1.8.0 both roles got “no” for creating a migration object. Nodes are a shared resource of the platform, so its team decides on moves.')],
      [bi('Объект VirtualMachineInstanceMigration в своём пространстве имён с именем машины', 'A VirtualMachineInstanceMigration in the tenant’s namespace that names the machine'), bi('Объект правильный, но права на него у ролей тенанта нет, и API-сервер откажет.', 'The object is correct, but the tenant roles have no permission to create it, and the API server refuses.')],
      [bi('Удалить под virt-launcher машины, и KubeVirt сам перенесёт её на другой узел', 'Delete the machine’s virt-launcher pod, and KubeVirt moves it to another node'), bi('Удаление пода останавливает машину, и она запускается заново, а не переезжает без остановки.', 'Deleting the pod stops the machine, and it starts again instead of moving without a stop.')],
    ),
    ['cozy.vmim', 'cozy.access-level'],
  ),
  mcq(
    'cozy.q.c2-mig-syncfailed',
    bi('После переноса машины Nordline клиент прислал события с двумя предупреждениями `SyncFailed` и спрашивает, не сломалось ли что-то. Миграция в фазе Succeeded, машина Ready. Что ответить?', 'After Nordline’s machine was moved, the customer sent events with two `SyncFailed` warnings and asks whether something broke. The migration is Succeeded, the machine is Ready. What is the answer?'),
    options(
      [bi('Это обычная часть передачи машины между подами, сбоя нет', 'This is a normal part of handing the machine between pods; there is no failure'), bi('KubeVirt пишет их, когда связь с одним из подов virt-launcher ещё не установлена или уже закрывается. На платформе Cozystack 1.8.0 оба предупреждения пришли при успешной миграции.', 'KubeVirt writes them when the connection to one of the virt-launcher pods is not yet up or is already closing. On Cozystack 1.8.0 both warnings came during a successful migration.')],
      [bi('Миграция прошла частично, и машину нужно перезапустить вручную', 'The migration went through only partly, and the machine has to be restarted by hand'), bi('Фаза Succeeded и `completed=true` в `migrationState` говорят, что перенос завершён.', 'The Succeeded phase and `completed=true` in `migrationState` say that the move is complete.')],
      [bi('Нужно передать обращение администратору платформы', 'It has to be handed over to the platform administrator'), bi('Передавать администратору платформы нечего, потому что события описывают нормальный ход миграции.', 'There is nothing to hand over to the platform administrator: the events describe a normal migration.')],
    ),
    ['cozy.vmim', 'cozy.live-migration'],
  ),
  mcq(
    'cozy.q.c2-mig-state',
    bi('Утром клиент Nordline спрашивает, почему его машина `legacy` ночью оказалась на другом узле и не терялись ли данные. Где оператор платформы найдёт, откуда и куда она переехала и как копировалась её память?', 'In the morning Nordline asks why its machine `legacy` ended up on another node overnight and whether any data was lost. Where does the platform operator find where it moved from and to and how its memory was copied?'),
    options(
      [bi('В `status.migrationState` самой машины', 'In the machine’s own `status.migrationState`'), bi('Там записаны узлы источника и назначения, начало и конец копирования, `completed=true` и режим `PreCopy`, при котором память копируется, пока машина работает.', 'It records the source and target nodes, the start and end of the copy, `completed=true` and the `PreCopy` mode, in which the memory is copied while the machine runs.')],
      [bi('В журнале пода virt-launcher на старом узле', 'In the log of the virt-launcher pod on the old node'), bi('Старый под удаляется после переноса, и его журнал уже не прочесть, а итог переноса остаётся у машины.', 'The old pod is deleted after the move and its log can no longer be read, while the result of the move stays on the machine.')],
      [bi('В поле `spec.vmiName` объекта миграции', 'In the `spec.vmiName` field of the migration object'), bi('Это поле называет машину в заказе переноса, но не говорит, куда и как она переехала.', 'This field names the machine in the move order but does not say where or how it moved.')],
    ),
    ['cozy.vmim', 'cozy.live-migration'],
  ),
];

/** stand-c2-2026-12-24/05: the tenant roles and the migration object; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const WHO = `$ kubectl auth can-i --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-admin --as-group=system:authenticated -n tenant-vellum-nordline create virtualmachineinstancemigrations.kubevirt.io
no
[exit code 1]

$ kubectl auth can-i --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated -n tenant-vellum-nordline create virtualmachineinstancemigrations.kubevirt.io
no
[exit code 1]`;

/** stand-c2-2026-12-24/05: the machine before the move; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const BEFORE = `$ kubectl get vmi -n tenant-vellum-nordline vm-instance-legacy -o wide
NAME                 AGE   PHASE     IP             NODENAME   READY   LIVE-MIGRATABLE   PAUSED
vm-instance-legacy   10m   Running   10.244.7.104   ws3        True    True              
                                                                                         
$ kubectl get vmi -n tenant-vellum-nordline vm-instance-legacy -o jsonpath='evictionStrategy={.spec.evictionStrategy}{"\\n"}{range .status.conditions[*]}{.type}={.status} {end}{"\\n"}'
evictionStrategy=LiveMigrateIfPossible
Ready=True DataVolumesReady=True LiveMigratable=True StorageLiveMigratable=True `;

/** stand-c2-2026-12-24/05: the order and its phases, polled every few seconds; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const MOVE = `$ cat mig.yaml
apiVersion: kubevirt.io/v1
kind: VirtualMachineInstanceMigration
metadata: {name: legacy-move-1, namespace: tenant-vellum-nordline}
spec:
  vmiName: vm-instance-legacy

$ kubectl apply -f mig.yaml
virtualmachineinstancemigration.kubevirt.io/legacy-move-1 created

# 18:43:03 phase=Pending pods: virt-launcher-vm-instance-legacy-lbqlw:Running:ws3 virt-launcher-vm-instance-legacy-zz9l9:Pending:<none> 
# 18:43:09 phase=Scheduling pods: virt-launcher-vm-instance-legacy-lbqlw:Running:ws3 virt-launcher-vm-instance-legacy-zz9l9:ContainerCreating:ws1 
# 18:43:14 phase=Running pods: virt-launcher-vm-instance-legacy-lbqlw:Running:ws3 virt-launcher-vm-instance-legacy-zz9l9:Running:ws1 
# 18:43:19 phase=Succeeded pods: virt-launcher-vm-instance-legacy-lbqlw:Running:ws3 virt-launcher-vm-instance-legacy-zz9l9:Running:ws1 `;

/** stand-c2-2026-12-24/05: where the machine is now and what the migration state says; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const AFTER = `$ kubectl get vmi -n tenant-vellum-nordline vm-instance-legacy -o wide
NAME                 AGE   PHASE     IP             NODENAME   READY   LIVE-MIGRATABLE   PAUSED
vm-instance-legacy   11m   Running   10.244.7.104   ws1        True    True              
                                                                                         
$ kubectl get vmi -n tenant-vellum-nordline vm-instance-legacy -o jsonpath='{.status.migrationState.sourceNode} -> {.status.migrationState.targetNode}  start={.status.migrationState.startTimestamp} end={.status.migrationState.endTimestamp} completed={.status.migrationState.completed} mode={.status.migrationState.mode}{"\\n"}'
ws3 -> ws1  start=2026-12-24T18:43:12Z end=2026-12-24T18:43:14Z completed=true mode=PreCopy`;

/** stand-c2-2026-12-24/05: the machine's events during the move; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const EVENTS = `$ kubectl get events -n tenant-vellum-nordline --field-selector involvedObject.name=vm-instance-legacy --sort-by=.lastTimestamp | tail -8
10m         Normal    Started            virtualmachineinstance/vm-instance-legacy   VirtualMachineInstance started.
8s          Warning   SyncFailed         virtualmachineinstance/vm-instance-legacy   unable to create virt-launcher client connection: No command socket found for vmi c8d42dd9-643c-40db-93b1-4f70de47bc9c
8s          Normal    PreparingTarget    virtualmachineinstance/vm-instance-legacy   VirtualMachineInstance Migration Target Prepared.
8s          Normal    PreparingTarget    virtualmachineinstance/vm-instance-legacy   Migration Target is listening at 10.244.1.13, on ports: 38685,34899
8s          Normal    Migrating          virtualmachineinstance/vm-instance-legacy   VirtualMachineInstance is migrating.
6s          Normal    Migrated           virtualmachineinstance/vm-instance-legacy   The VirtualMachineInstance migrated to node ws1.
6s          Warning   SyncFailed         virtualmachineinstance/vm-instance-legacy   rpc error: code = Canceled desc = grpc: the client connection is closing
6s          Normal    Deleted            virtualmachineinstance/vm-instance-legacy   Signaled Deletion`;

export const vmMigration: Lesson = {
  id: `${BLOCK}.vm-migration`,
  block: BLOCK,
  title: bi('Перенос машины клиента без остановки', 'Moving a customer’s machine without stopping it'),
  summary: bi(
    'Перенос машины клиента между узлами заказывает платформенная команда объектом VirtualMachineInstanceMigration, потому что у ролей тенанта на него нет права. Урок проходит перенос на платформе Cozystack 1.8.0: фазы объекта, второй под virt-launcher, `migrationState` с узлами и режимом `PreCopy` и события, среди которых два безобидных предупреждения.',
    'Moving a customer’s machine between nodes is ordered by the platform team with a VirtualMachineInstanceMigration object, because the tenant roles have no permission to create it. The lesson walks through a move on Cozystack 1.8.0: the object’s phases, the second virt-launcher pod, `migrationState` with the nodes and the `PreCopy` mode, and the events, among them two harmless warnings.',
  ),
  introduces: ['cozy.vmim'],
  uses: ['cozy.live-migration', 'cozy.virt-launcher', 'cozy.vminstance', 'cozy.kubevirt', 'cozy.access-level', 'k8s.events'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([OPS.kubevirtMigration, OPS.kubevirtPin, OPS.kubevirtCr]),
  sections: [
    text(
      'hook',
      'Узел `ws3` перегружен, и платформенная команда хочет освободить его от машины `legacy` клиента Nordline, не останавливая её. Клиент о переносе знать не обязан, но вопросы задаст, если машина пропадёт из сети или поменяет адрес. Поэтому оператору платформы нужно уметь перенести машину, проверить, куда и как она переехала, и спокойно объяснить клиенту события, которые останутся после переноса. К концу модуля вы будете переносить машины клиентов и освобождать узел для обслуживания так, чтобы машины по возможности не останавливались; это проверят лабораторная и тест модуля.',
      'The node `ws3` is overloaded, and the platform team wants to free it of Nordline’s machine `legacy` without stopping the machine. The customer does not have to know about the move, but it will ask questions if the machine drops off the network or changes its address. So a platform operator needs to move a machine, check where and how it moved, and calmly explain to the customer the events the move leaves behind. By the end of the module you will move customers’ machines and drain a node for maintenance so that the machines keep running where possible; the lab and the module quiz check this.',
      'hook',
    ),
    text(
      'who',
      `[[cozy.live-migration|Живую миграцию]] вы видели в курсе «Cozystack для команд приложений» ([урок «Изменения машины и её доступность»](${c1Link('vm-changes')})): KubeVirt запускает на другом узле новый под virt-launcher, копирует в него память машины и переключает её туда. Клиент сам заказать перенос не может. Объект [[cozy.vmim|VirtualMachineInstanceMigration]] не разрешён ни уровню \`admin\`, ни уровню \`super-admin\` тенанта, потому что узлы — общий ресурс всех клиентов, и переносом распоряжается платформенная команда. Вот что ответил API-сервер Cozystack 1.8.0, когда у него спросили, может ли администратор или суперадминистратор Nordline заказать перенос:`,
      `You saw [[cozy.live-migration|live migration]] in the “Cozystack for Application Teams” course ([the lesson “Changing a machine and reaching it”](${c1Link('vm-changes')})): KubeVirt starts a new virt-launcher pod on another node, copies the machine’s memory into it and switches the machine over. A customer cannot order a move itself. The [[cozy.vmim|VirtualMachineInstanceMigration]] object is allowed neither to the tenant’s \`admin\` level nor to \`super-admin\`, because nodes are a resource shared by all customers, and the platform team decides on moves. This is what the API server of Cozystack 1.8.0 answered when asked whether Nordline’s administrator or super-admin may order a move:`,
    ),
    figure('who-out', WHO),
    quiz('check-who', 'cozy.q.c2-mig-who'),
    text(
      'before',
      'Перед переносом оператор платформы проверяет две вещи. Столбец LIVE-MIGRATABLE и условие `LiveMigratable=True` говорят, что машину можно перенести, а `evictionStrategy=LiveMigrateIfPossible` показывает стратегию, которую платформа задаёт машинам приложения VMInstance. Машина `legacy` работала на `ws3` с адресом `10.244.7.104`:',
      'Before a move the platform operator checks two things. The LIVE-MIGRATABLE column and the condition `LiveMigratable=True` say that the machine can be moved, and `evictionStrategy=LiveMigrateIfPossible` shows the strategy the platform gives the machines of the VMInstance application. The machine `legacy` ran on `ws3` with the address `10.244.7.104`:',
    ),
    figure('before-out', BEFORE),
    text(
      'move',
      'Сам заказ — объект из трёх полей с именем машины в `spec.vmiName`. Узел назначения выбирает скедулер, как для любого пода. Строки ниже снимались каждые несколько секунд: рядом со старым подом virt-launcher появился второй, на узле `ws1`, и через 16\u00a0секунд после заказа миграция дошла до Succeeded, а оба пода ещё работали:',
      'The order itself is an object of three fields with the machine’s name in `spec.vmiName`. The target node is chosen by the scheduler, as for any pod. The lines below were taken every few seconds: next to the old virt-launcher pod a second one appeared, on the node `ws1`, and 16 seconds after the order the migration reached Succeeded while both pods were still running:',
    ),
    figure('move-out', MOVE),
    text(
      'after',
      'Итог переноса записан у самой машины в `status.migrationState`: узлы источника и назначения, начало и конец копирования и режим. Режим `PreCopy` означает, что память копировалась, пока машина работала, а переключение на новый узел заняло последние мгновения. Копирование небольшой машины длилось две секунды, а адрес остался прежним, поэтому клиент мог не заметить переноса вовсе:',
      'The result of the move is recorded on the machine itself in `status.migrationState`: the source and target nodes, the start and end of the copy and the mode. The `PreCopy` mode means that the memory was copied while the machine ran, and only the final switchover to the new node happened at the very end. Copying a small machine took two seconds, and the address stayed the same, so the customer may not have noticed the move at all:',
    ),
    figure('after-out', AFTER),
    quiz('check-state', 'cozy.q.c2-mig-state'),
    text(
      'events',
      'События машины рассказывают ту же историю шаг за шагом: цель подготовлена и слушает порт, машина переезжает, машина переехала на `ws1`, старый под удаляется. Среди них два предупреждения `SyncFailed`: первое о том, что связь с новым подом ещё не установлена, второе — о том, что связь со старым закрывается. Они входят в обычную передачу машины между подами и о сбое не говорят:',
      'The machine’s events tell the same story step by step: the target is prepared and listens on a port, the machine is migrating, the machine has migrated to `ws1`, the old pod is being deleted. Among them are two `SyncFailed` warnings, the first saying that the connection to the new pod is not up yet, the second that the connection to the old one is closing. They belong to the normal handover of a machine between pods and do not mean a failure:',
    ),
    figure('events-out', EVENTS),
    quiz('check-syncfailed', 'cozy.q.c2-mig-syncfailed'),
    summary(
      'Перенос машины клиента заказывает платформенная команда объектом VirtualMachineInstanceMigration с именем машины, потому что у ролей тенанта нет на него права. Перед переносом проверяют `LiveMigratable=True`, после него — `migrationState` с узлами, временем и режимом `PreCopy`. На платформе Cozystack 1.8.0 перенос занял 16\u00a0секунд от заказа, машина сохранила адрес, а два предупреждения `SyncFailed` в событиях входят в обычную передачу машины между подами.',
      'A customer’s machine is moved by the platform team with a VirtualMachineInstanceMigration object naming the machine, because the tenant roles have no permission to create it. Before the move `LiveMigratable=True` is checked, after it `migrationState` with the nodes, the timing and the `PreCopy` mode. On Cozystack 1.8.0 the move took 16 seconds from the order, the machine kept its address, and the two `SyncFailed` warnings in the events belong to the normal handover of a machine between pods.',
    ),
  ],
};
