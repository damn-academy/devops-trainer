// Module 8, lesson 3 «Изменения машины и её доступность». What happens when
// the instance type changes (KubeVirt LiveUpdate, enabled by Cozystack's
// KubeVirt CR), live migration as the user sees it, and the external address
// (external, externalMethod PortList/WholeIP, externalPorts,
// externalAllowICMP; Service vm-instance-<name> of type LoadBalancer with
// externalTrafficPolicy Local; without external a headless Service with
// 65535/TCP, golden 07-vm.txt). Memory, checked on a live Cozystack 1.8.0
// stand with KubeVirt v1.9.0 (goldens/1.8.0/live-2026-12-17/
// claim2-vm-memory-growth.txt): growing and shrinking both apply live by a
// workload-update migration to a new virt-launcher pod while the size stays
// between the boot size and maxGuest (four times the boot size); with no node
// room for the target pod the migration stays in Scheduling with the event
// migrationTargetPodUnschedulable and the VM keeps its memory; below 1Gi or
// above maxGuest the VM gets RestartRequired with the recorded messages;
// below the boot size the message is from vm.go (not reproduced live); the
// guest sees the change only with virtio_mem in its kernel (Ubuntu 24.04 saw
// it, CirrOS 0.6.3 did not, MemTotal stayed). The path «Memory-hotplug is
// only available for migratable VMs» exists only in the code and is left out:
// VMDisk refuses classes without ReadWriteMany. Disk changes and
// cloudInitSeed set RestartRequired; a restart is the Restart button or
// virtctl restart, allowed from the use level per golden 09, or runStrategy
// Halted then Always for admin. Facts: kubevirt-cr.yaml (vmRolloutStrategy:
// LiveUpdate), vm-instance templates/service.yaml and vm-update-hook.yaml
// (patches the VM's instancetype on upgrade; deletes the Service with
// --cascade=orphan when `external` changes), the u1 instance types (u1.nano
// 512Mi, u1.micro 1Gi, u1.small 2Gi, u1.medium 4Gi with one CPU, u1.xlarge
// 4 CPUs 16Gi).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../m7/shared';

export const VM_CHANGES_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m8-grow',
    kind: 'multi',
    prompt: bi(
      'Машина `billing` загрузилась с типом `u1.small` (2 ГиБ), и команда меняет тип на `u1.medium` (4 ГиБ), чтобы добавить памяти. Что должно выполняться, чтобы память добавилась без перезапуска машины?',
      'The `billing` machine booted with the `u1.small` type (2 GiB), and the team changes the type to `u1.medium` (4 GiB) to add memory. What must hold for the memory to be added without restarting the machine? Select all that apply.',
    ),
    options: [
      { id: 'migrate', text: bi('машину можно перенести живой миграцией на новый под', 'the machine can be moved to a new pod by live migration'), correct: true, why: bi('KubeVirt доносит новую память до машины переездом на под `virt-launcher` нового размера, а другого пути у него нет.', 'KubeVirt carries the new memory to the machine by moving it to a `virt-launcher` pod of the new size, and it has no other way.') },
      { id: 'room', text: bi('для второго пода `virt-launcher` есть место на одном из узлов и в квоте тенанта', 'there is room for a second `virt-launcher` pod on some node and in the tenant’s quota'), correct: true, why: bi('Во время переезда старый и новый поды работают одновременно. Если новый под не помещается ни на один узел, миграция остаётся в фазе Scheduling с событием `migrationTargetPodUnschedulable`, а машина работает с прежней памятью.', 'During the move the old and the new pod run at the same time. If the new pod fits on no node, the migration stays in the Scheduling phase with the `migrationTargetPodUnschedulable` event, and the machine keeps running with its old memory.') },
      { id: 'ceiling', text: bi('новый размер не больше потолка `maxGuest`, который вчетверо больше 2 ГиБ, полученных машиной при загрузке', 'the new size is no larger than the ceiling `maxGuest`, four times the 2 GiB the machine booted with'), correct: true, why: bi('4 ГиБ укладываются в потолок 8 ГиБ. Для размера выше потолка KubeVirt ставит машине условие RestartRequired.', '4 GiB fits under the 8 GiB ceiling. For a size above the ceiling KubeVirt gives the machine the RestartRequired condition.') },
      { id: 'stop', text: bi('команда заранее остановила программу внутри машины', 'the team stopped the program inside the machine beforehand'), why: bi('Программа может продолжать работу, потому что живая миграция переносит машину, не останавливая её.', 'The program may keep running: live migration moves the machine without stopping it.') },
      { id: 'seed', text: bi('команда сменила вместе с типом и `cloudInitSeed`', 'the team changed `cloudInitSeed` together with the type'), why: bi('`cloudInitSeed` гостевая система читает только при загрузке, и его смена, наоборот, требует перезапуска.', 'The guest reads `cloudInitSeed` only at boot, and changing it does the opposite: it needs a restart.') },
    ],
    concepts: ['cozy.live-update', 'cozy.live-migration'],
  },
  {
    id: 'cozy.q.c1-m8-restart',
    kind: 'multi',
    prompt: bi(
      'Машина `billing` загрузилась с типом `u1.small` (2 ГиБ) и сейчас работает с `u1.medium` (4 ГиБ). После каких изменений у неё появится условие RestartRequired?',
      'The `billing` machine booted with the `u1.small` type (2 GiB) and now runs with `u1.medium` (4 GiB). After which changes does it get the RestartRequired condition? Select all that apply.',
    ),
    options: [
      { id: 'shrink', text: bi('тип сменили обратно на `u1.small`', 'the type changed back to `u1.small`'), why: bi('Память уменьшается на ходу так же, как растёт: машина переезжает на новый под, а 2 ГиБ не меньше размера, с которым она загрузилась.', 'Memory shrinks on the fly the same way it grows: the machine moves to a new pod, and 2 GiB is no less than the size it booted with.') },
      { id: 'nano', text: bi('тип сменили на `u1.nano` с 512 МиБ памяти', 'the type changed to `u1.nano` with 512 MiB of memory'), correct: true, why: bi('Память меньше 1 ГиБ KubeVirt на ходу не меняет и пишет «memory hotplug not supported, Memory hotplug is only available for VMs with at least 1Gi of guest memory».', 'KubeVirt does not change memory below 1 GiB on the fly and says "memory hotplug not supported, Memory hotplug is only available for VMs with at least 1Gi of guest memory".') },
      { id: 'xlarge', text: bi('тип сменили на `u1.xlarge` с 16 ГиБ памяти', 'the type changed to `u1.xlarge` with 16 GiB of memory'), correct: true, why: bi('Потолок `maxGuest` этой машины — 8 ГиБ, вчетверо больше памяти при загрузке, и KubeVirt пишет «memory hotplug not supported, Guest memory is greater than the configured maxGuest memory».', 'This machine’s ceiling `maxGuest` is 8 GiB, four times its boot memory, and KubeVirt says "memory hotplug not supported, Guest memory is greater than the configured maxGuest memory".') },
      { id: 'disk', text: bi('в `disks` добавили третий диск', 'a third disk was added to `disks`'), correct: true, why: bi('Список дисков не обновляется на ходу: «a non-live-updatable field was changed in the template spec».', 'The disk list is not updated on the fly: "a non-live-updatable field was changed in the template spec".') },
      { id: 'external', text: bi('машине включили `external: true`', '`external: true` was turned on for the machine'), why: bi('Внешний адрес меняет Service, а не машину: хук обновления удаляет прежний Service, и Helm создаёт новый типа LoadBalancer.', 'An external address changes the Service, not the machine: the upgrade hook deletes the old Service, and Helm creates a new one of type LoadBalancer.') },
    ],
    concepts: ['cozy.restart-required', 'cozy.live-update'],
  },
  mcq(
    'cozy.q.c1-m8-portlist',
    bi(
      'У машины `billing` заданы `external: true` и `externalPorts: [8080]`, режим не указан. Администратор пытается войти на неё по SSH через внешний адрес. Что он увидит?',
      'The `billing` machine has `external: true` and `externalPorts: [8080]`, with no mode set. An administrator tries to log in over SSH through the external address. What does he see?',
    ),
    options(
      [bi('Соединение не установится, потому что порта 22 нет в списке', 'The connection fails, because port 22 is not on the list'), bi('Список заменяет значение по умолчанию `[22]`, а не дополняет его. Чтобы оставить SSH, пишут `externalPorts: [22, 8080]`.', 'The list replaces the default `[22]` rather than adding to it. To keep SSH, write `externalPorts: [22, 8080]`.')],
      [bi('Войдёт, потому что порт 22 платформа открывает у каждой машины', 'He logs in, because the platform opens port 22 on every machine'), bi('Порт 22 открыт только по умолчанию, пока команда не задала свой список портов.', '22 is open only by default, until the team sets its own list of ports.')],
      [bi('Войдёт, потому что без указанного режима машине отдаётся весь адрес', 'He logs in, because with no mode set the machine gets the whole address'), bi('По умолчанию действует режим `PortList`. Весь адрес отдаёт режим `WholeIP`, и его нужно задать явно.', 'The default mode is `PortList`. The whole address is given by `WholeIP` mode, which has to be set explicitly.')],
    ),
    ['cozy.vm-external'],
  ),
];

const INTERNAL = `$ kubectl get svc -n tenant-academy | grep -E 'NAME|vm-instance'
NAME                  TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)     AGE
vm-instance-demo      ClusterIP   None            <none>        65535/TCP   6m56s`;

const EXTERNAL = `spec:
  external: true
  externalMethod: PortList
  externalPorts:
  - 22
  - 8080`;

export const vmChanges: Lesson = {
  id: 'cozystack-app-teams.vm-changes',
  block: BLOCK,
  title: bi('Изменения машины и её доступность', 'Changing a machine and reaching it'),
  summary: bi(
    'Память машины можно на ходу и увеличить, и уменьшить, а процессоров добавить: машина переезжает живой миграцией на под нового размера, если память остаётся между размером при загрузке и потолком `maxGuest` и для второго пода есть место. Память за этими границами, смена дисков и `cloudInitSeed` ждут перезапуска, и об этом говорит условие RestartRequired, а перезапустить машину может уже уровень доступа `use`. Снаружи кластера машина доступна по внешнему адресу, который включает поле `external`, а поле `externalPorts` решает, какие порты пропускать.',
    'A machine’s memory can be both raised and lowered on the fly, and CPUs added: the machine moves by live migration to a pod of the new size, provided the memory stays between the boot size and the ceiling `maxGuest` and there is room for a second pod. Memory beyond these bounds, changing disks and `cloudInitSeed` wait for a restart, which the RestartRequired condition reports, and the `use` access level can already restart a machine. From outside the cluster the machine is reached at an external address turned on by the `external` field, and the `externalPorts` field decides which ports get through.',
  ),
  introduces: ['cozy.live-update', 'cozy.restart-required', 'cozy.vm-external'],
  uses: ['cozy.vminstance', 'cozy.instance-type', 'cozy.live-migration', 'cozy.virt-launcher', 'cozy.metallb', 'cozy.cloud-init', 'cozy.access-level', 'k8s.service'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.vmInstance, S.vmResources, S.srcVmInstance, S.srcKubevirt, S.kubevirtLiveUpdate, S.kubevirtMigration]),
  sections: [
    text(
      'hook',
      'Программа расчёта счетов работает на машине `billing`, но в конце месяца, когда она считает счета всех клиентов, ей не хватает памяти. Кроме того, бухгалтерия в другом офисе хочет открывать отчёты программы в браузере, а машина пока доступна только изнутри кластера. Урок объясняет, какие изменения машины доходят до неё на ходу, какие ждут перезапуска и как открыть машине внешний адрес.',
      'The invoicing program runs on the `billing` machine, but at the end of the month, when it bills every customer, it runs short of memory. Besides, the accounting department in another office wants to open the program’s reports in a browser, and so far the machine is reachable only from inside the cluster. This lesson explains which changes reach a machine on the fly, which wait for a restart, and how to give a machine an external address.',
      'hook',
    ),
    text(
      'grow',
      'Чтобы добавить памяти, команда меняет тип экземпляра: `u1.small` даёт 2 ГиБ, `u1.medium` — 4 ГиБ. Хук обновления чарта сразу меняет ссылку на тип у объекта VirtualMachine, а до работающей машины изменение доходит так: Cozystack включает в KubeVirt режим [[cozy.live-update|LiveUpdate]], и при смене памяти или росте числа процессоров KubeVirt создаёт новый под `virt-launcher` нужного размера и переносит туда машину [[cozy.live-migration|живой миграцией]], которую вы видели в [уроке о машинах курса «Основы Cozystack»](#/lesson/cozystack-fundamentals.vm-instance). Такую миграцию KubeVirt называет `kubevirt-workload-update-…`, а объект VirtualMachineInstance (VMI) `vm-instance-billing` после переезда сохраняет прежнее имя. Тем же путём память и уменьшается. У этого пути есть границы. Когда машина загружается, KubeVirt записывает в VMI потолок `maxGuest`, вчетверо больше памяти при загрузке, и на ходу память меняется только между размером при загрузке и этим потолком. На время переезда в пространстве имён тенанта работают оба пода `virt-launcher`, старый и новый, и второму нужно место на одном из узлов и в квоте тенанта. Если ни один узел его не вмещает, миграция остаётся в фазе Scheduling с событием `migrationTargetPodUnschedulable`, а машина продолжает работать с прежней памятью. Сам объект миграции VirtualMachineInstanceMigration администратору тенанта не виден, и команда `kubectl get vmim -n tenant-academy` получит отказ Forbidden. Застрявшую миграцию команда находит по событию `migrationTargetPodUnschedulable` в выводе `kubectl get events -n tenant-academy` и по второму поду `virt-launcher`, который в выводе `kubectl get pods -n tenant-academy` остаётся в состоянии Pending. Администратору VMware живая миграция знакома как vMotion: машина переезжает на другой узел, не останавливаясь. Но в vSphere горячее добавление памяти (Memory Hot Add) расширяет машину на месте, а KubeVirt меняет память через такой переезд, поэтому ему нужно место для второго пода.',
      'To add memory, the team changes the instance type: `u1.small` gives 2 GiB, `u1.medium` 4 GiB. The chart’s upgrade hook changes the type reference on the VirtualMachine object at once, and the change reaches the running machine this way: Cozystack turns on KubeVirt’s [[cozy.live-update|LiveUpdate]] mode, and when memory changes or the number of CPUs grows, KubeVirt creates a new `virt-launcher` pod of the new size and moves the machine there by [[cozy.live-migration|live migration]], which you saw in the [VM lesson in Cozystack Fundamentals](#/lesson/cozystack-fundamentals.vm-instance). KubeVirt names such a migration `kubevirt-workload-update-…`, and the VirtualMachineInstance (VMI) the `vm-instance-billing` object keeps its name after the move. Memory shrinks the same way. This path has limits. When the machine boots, KubeVirt records a ceiling, `maxGuest`, in the VMI at four times the boot memory, and on the fly memory changes only between the boot size and that ceiling. During the move both `virt-launcher` pods, the old and the new one, run in the tenant’s namespace, and the second one needs room on some node and in the tenant’s quota. If no node can fit it, the migration stays in the Scheduling phase with the `migrationTargetPodUnschedulable` event, and the machine keeps running with its old memory. The migration object itself, a VirtualMachineInstanceMigration, is not visible to a tenant administrator: `kubectl get vmim -n tenant-academy` gets a Forbidden error. The team finds a stuck migration by the `migrationTargetPodUnschedulable` event in the output of `kubectl get events -n tenant-academy` and by the second `virt-launcher` pod, which stays Pending in the output of `kubectl get pods -n tenant-academy`. A VMware administrator knows live migration as vMotion: the machine moves to another node without stopping. But in vSphere Memory Hot Add grows a machine in place, while KubeVirt changes memory through such a move, so it needs room for a second pod.',
    ),
    text(
      'guest',
      'Важна и сама гостевая система. Новая память приходит к ней через устройство virtio-mem, и гостевая система видит эту память, только если в её ядре есть драйвер `virtio_mem`. В Ubuntu и RHEL 9 он есть, а в маленькой CirrOS его нет. Это проверено на Cozystack 1.8.0: машина с CirrOS, загруженная с 1 ГиБ, переехала на под на 2 ГиБ, но `MemTotal` в `/proc/meminfo` остался прежним, а в `status.memory` объекта VMI поле `guestRequested` показало 2Gi при `guestCurrent`, равном 1Gi. Машина с Ubuntu 24.04 после такого же изменения увидела почти 2 ГиБ. Объект VMI, как и миграцию, видит только администратор платформы: роли тенанта в Cozystack 1.8.0 дают читать объекты VirtualMachine, но не VirtualMachineInstance, и команда `kubectl get vmi -n tenant-academy` от имени администратора тенанта получит отказ Forbidden. Команда проверяет, дошла ли память, изнутри машины, по строке `MemTotal` в `/proc/meminfo` или командой `free -m` в консоли.',
      'The guest system matters too. The new memory reaches it through a virtio-mem device, and the guest sees that memory only if its kernel has the `virtio_mem` driver. Ubuntu and RHEL 9 have it, while the small CirrOS does not. This was checked on Cozystack 1.8.0: a CirrOS machine that booted with 1 GiB moved to a 2 GiB pod, yet `MemTotal` in `/proc/meminfo` stayed the same, and in the VMI’s `status.memory` the `guestRequested` field showed 2Gi while `guestCurrent` stayed at 1Gi. An Ubuntu 24.04 machine saw almost 2 GiB after the same change. Like the migration, the VMI object is visible only to the platform administrator: in Cozystack 1.8.0 the tenant roles may read VirtualMachine objects but not VirtualMachineInstance ones, and `kubectl get vmi -n tenant-academy` run as a tenant administrator gets a Forbidden error. The team checks whether the memory arrived from inside the machine, by the `MemTotal` line of `/proc/meminfo` or with `free -m` in the console.',
    ),
    quiz('check-grow', 'cozy.q.c1-m8-grow'),
    text(
      'restart',
      'Не каждое изменение можно применить на ходу. Память меньше 1 ГиБ, меньше размера, с которым машина загрузилась, или больше потолка `maxGuest` KubeVirt на ходу не меняет. Список дисков и `cloudInitSeed` гостевая система читает только при загрузке. Такие изменения платформа принимает без ошибки и записывает в объект машины, но до работающей машины они не доходят. Вместо этого у объекта VirtualMachine `vm-instance-billing` появляется условие [[cozy.restart-required|RestartRequired]] с причиной. Для нового диска это «a non-live-updatable field was changed in the template spec», а для памяти больше потолка — «memory hotplug not supported, Guest memory is greater than the configured maxGuest memory». Команда выбирает время, когда остановка программы никому не помешает, и перезапускает машину кнопкой «Restart» на странице машины в консоли или командой `virtctl restart vm-instance-billing -n tenant-academy`. Это разрешено уже уровню доступа `use`. Если машину ведут манифестом, тот же результат даёт смена `runStrategy`: сначала `Halted`, а когда `kubectl get vm` покажет Stopped и под `virt-launcher` исчезнет, снова `Always`. Но это изменение самого приложения, и его может сделать только уровень `admin` и выше.',
      'Not every change can be applied on the fly. KubeVirt does not change memory on the fly below 1 GiB, below the size the machine booted with, or above the ceiling `maxGuest`. The guest reads the disk list and `cloudInitSeed` only at boot. The platform accepts such changes without an error and writes them into the machine object, but they do not reach the running machine. Instead, the VirtualMachine object `vm-instance-billing` gets the [[cozy.restart-required|RestartRequired]] condition with a reason. For a new disk it is "a non-live-updatable field was changed in the template spec", and for memory above the ceiling "memory hotplug not supported, Guest memory is greater than the configured maxGuest memory". The team picks a time when stopping the program bothers nobody and restarts the machine with the Restart button on the machine’s page in the console or with `virtctl restart vm-instance-billing -n tenant-academy`. The `use` access level is already allowed to do that. If the machine is managed by a manifest, changing `runStrategy` has the same effect: first `Halted`, then `Always` again once `kubectl get vm` shows Stopped and the `virt-launcher` pod is gone. But that changes the application itself, which only `admin` and above may do.',
    ),
    quiz('check-restart', 'cozy.q.c1-m8-restart'),
    text(
      'internal',
      'Теперь о доступе снаружи. Пока поле `external` не задано, у машины есть только Service без собственного адреса (headless), через который машину находят внутри кластера. Так он выглядел у машины `demo` на платформе Cozystack 1.8.0, где записывали материалы курсов:',
      'Now to access from outside. Until the `external` field is set, a machine has only a headless Service with no address of its own, through which the machine is found inside the cluster. This is how it looked for the `demo` machine on the Cozystack 1.8.0 platform where the course materials were recorded:',
    ),
    figure('internal-code', INTERNAL),
    text(
      'external',
      'Поле `external: true` даёт машине [[cozy.vm-external|внешний адрес]]: чарт делает Service `vm-instance-billing` типом LoadBalancer, и MetalLB выдаёт ему адрес из пула платформы. Какой трафик пройдёт на этот адрес, решает режим `externalMethod`. В режиме `PortList`, который действует по умолчанию, снаружи проходят только порты из `externalPorts`, а остальные отбрасываются ещё до машины. Список по умолчанию — `[22]`, и свой список заменяет его, а не дополняет, поэтому команда, которой нужны и SSH, и отчёты, перечисляет оба порта. Режим `WholeIP` отдаёт машине весь адрес со всеми портами, и тогда закрывать лишние порты должен межсетевой экран самой гостевой системы. Изменение портов меняет только Service, поэтому машину для этого перезапускать не нужно. Внешний адрес виден всем, кто может до него достучаться, а отчёты по HTTP идут открытым текстом. Так машину открывают только в закрытой сети компании, а в остальных случаях ставят перед программой TLS и ограничивают сети, из которых пускают соединения; как это сделать с TCP Balancer и списком `whitelist`, покажет модуль 10.',
      'The `external: true` field gives the machine an [[cozy.vm-external|external address]]: the chart makes the `vm-instance-billing` Service of type LoadBalancer, and MetalLB assigns it an address from the platform’s pool. Which traffic reaches that address is decided by the `externalMethod` mode. In `PortList` mode, the default, only the ports listed in `externalPorts` get through from outside, and the rest are dropped before they reach the machine. The default list is `[22]`, and a list of your own replaces it rather than adding to it, so a team that needs both SSH and the reports lists both ports. `WholeIP` mode gives the machine the whole address with every port, and then the guest system’s own firewall must close the ports it does not need. Changing the ports changes only the Service, so the machine does not need a restart for it. The external address is open to anyone who can reach it, and reports over HTTP travel in plain text. So a machine is exposed this way only inside the company’s closed network, and otherwise TLS is put in front of the program and connections are allowed only from chosen networks; module 10 shows how to do that with a TCP Balancer and its `whitelist`.',
    ),
    figure('external-code', EXTERNAL),
    quiz('check-external', 'cozy.q.c1-m8-portlist'),
    summary(
      'Изменение памяти и рост числа процессоров доходят до работающей машины на ходу: Cozystack включает в KubeVirt режим LiveUpdate, и машина переезжает живой миграцией на новый под нужного размера. Память при этом остаётся между размером при загрузке и вчетверо бо́льшим потолком `maxGuest`, а второму поду нужно место на узле и в квоте тенанта, иначе миграция ждёт в фазе Scheduling. Гостевая система видит новую память, только если в её ядре есть драйвер `virtio_mem`. Память за этими границами, смена дисков и `cloudInitSeed` записываются в объект машины, но ждут перезапуска, о чём говорит условие RestartRequired. Перезапускают машину кнопкой «Restart» или командой `virtctl restart`, и это разрешено уже уровню `use`. Поле `external: true` даёт машине внешний адрес через Service типа LoadBalancer. В режиме `PortList` проходят только порты из `externalPorts`, и свой список заменяет порт 22 по умолчанию.',
      'A memory change and a growing number of CPUs reach a running machine on the fly: Cozystack turns on KubeVirt’s LiveUpdate mode, and the machine moves by live migration to a new pod of the new size. The memory has to stay between the boot size and the ceiling `maxGuest`, four times larger, and the second pod needs room on a node and in the tenant’s quota, or the migration waits in the Scheduling phase. The guest sees the new memory only if its kernel has the `virtio_mem` driver. Memory beyond these bounds, changing disks and `cloudInitSeed` are written into the machine object but wait for a restart, which the RestartRequired condition reports. A machine is restarted with the Restart button or `virtctl restart`, which the `use` level is already allowed to do. The `external: true` field gives the machine an external address through a Service of type LoadBalancer. In `PortList` mode only the ports in `externalPorts` get through, and a list of your own replaces the default port 22.',
    ),
  ],
};
