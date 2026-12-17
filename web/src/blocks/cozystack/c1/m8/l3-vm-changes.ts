// Module 8, lesson 3 «Изменения машины и её доступность». What happens when
// the instance type changes (KubeVirt LiveUpdate, enabled by Cozystack's
// KubeVirt CR: growth goes through live migration to a bigger pod when the
// machine is migratable and the quota has room for a second virt-launcher
// pod, otherwise it waits for a restart; a memory reduction, disk changes and
// cloudInitSeed set RestartRequired; a restart is the Restart button or
// virtctl restart, allowed from the use level per golden 09, or runStrategy
// Halted then Always for admin), live migration as the user sees it, and
// the external address (external, externalMethod PortList/WholeIP,
// externalPorts, externalAllowICMP; Service vm-instance-<name> of type
// LoadBalancer with externalTrafficPolicy Local; without external a headless
// Service with 65535/TCP, golden 07-vm.txt). Facts: kubevirt-cr.yaml
// (vmRolloutStrategy: LiveUpdate), vm-instance templates/service.yaml and
// vm-update-hook.yaml (patches the VM's instancetype on upgrade; deletes the
// Service with --cascade=orphan when `external` changes), the KubeVirt
// RestartRequired messages, the u1 instance types (u1.small 1 CPU 2 GiB,
// u1.medium 1 CPU 4 GiB).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../m7/shared';

export const VM_CHANGES_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m8-grow',
    kind: 'multi',
    prompt: bi(
      'Машина `billing` работает с `u1.small`, и команда меняет тип на `u1.medium`, чтобы добавить памяти. Что должно выполняться, чтобы память добавилась без перезапуска машины? Выберите все верные ответы.',
      'The machine `billing` runs with `u1.small`, and the team changes the type to `u1.medium` to add memory. What must hold for the memory to be added without restarting the machine? Select all that apply.',
    ),
    options: [
      { id: 'migrate', text: bi('машину можно перенести живой миграцией на другой узел', 'the machine can be moved to another node by live migration'), correct: true, why: bi('Рост памяти KubeVirt доносит через переезд на новый под. Если перенести машину нельзя, изменение ждёт перезапуска.', 'KubeVirt carries growing memory through a move to a new pod. If the machine cannot be moved, the change waits for a restart.') },
      { id: 'quota', text: bi('в квоте тенанта есть место для второго пода `virt-launcher` на время переезда', 'the tenant’s quota has room for a second `virt-launcher` pod during the move'), correct: true, why: bi('Пока идёт переезд, старый и новый поды работают одновременно, и оба занимают квоту тенанта.', 'While the move is under way, the old and the new pod run at the same time, and both take up the tenant’s quota.') },
      { id: 'live', text: bi('в KubeVirt включён режим LiveUpdate', 'LiveUpdate mode is on in KubeVirt'), correct: true, why: bi('Без этого режима любое изменение типа ждало бы перезапуска. Cozystack включает его для всей платформы, так что команде ничего делать не нужно.', 'Without this mode any change of type would wait for a restart. Cozystack turns it on for the whole platform, so the team has nothing to do here.') },
      { id: 'seed', text: bi('команда сменила вместе с типом и `cloudInitSeed`', 'the team changed `cloudInitSeed` together with the type'), why: bi('`cloudInitSeed` гостевая система читает только при загрузке, и его смена, наоборот, требует перезапуска.', 'The guest reads `cloudInitSeed` only at boot, and changing it does the opposite: it needs a restart.') },
    ],
    concepts: ['cozy.live-update', 'cozy.live-migration'],
  },
  {
    id: 'cozy.q.c1-m8-restart',
    kind: 'multi',
    prompt: bi(
      'После каких изменений машины `billing` у неё появится условие RestartRequired? Выберите все верные ответы.',
      'After which changes to the machine `billing` does it get the RestartRequired condition? Select all that apply.',
    ),
    options: [
      { id: 'shrink', text: bi('тип сменили с `u1.medium` на `u1.small`', 'the type changed from `u1.medium` to `u1.small`'), correct: true, why: bi('Память работающей машины нельзя уменьшить на ходу: KubeVirt пишет «memory updated in template spec to a value lower than what the VM started with».', 'The memory of a running machine cannot be reduced on the fly: KubeVirt says "memory updated in template spec to a value lower than what the VM started with".') },
      { id: 'disk', text: bi('в `disks` добавили третий диск', 'a third disk was added to `disks`'), correct: true, why: bi('Список дисков не обновляется на ходу: «a non-live-updatable field was changed in the template spec».', 'The disk list is not updated on the fly: "a non-live-updatable field was changed in the template spec".') },
      { id: 'seed', text: bi('поменяли `cloudInitSeed`', '`cloudInitSeed` was changed'), correct: true, why: bi('Новый идентификатор машины доходит до гостевой системы только при загрузке.', 'A new machine identity reaches the guest only at boot.') },
      { id: 'external', text: bi('машине включили `external: true`', '`external: true` was turned on for the machine'), why: bi('Внешний адрес меняет Service, а не машину: хук обновления удаляет прежний Service, и Helm создаёт новый типа LoadBalancer.', 'An external address changes the Service, not the machine: the upgrade hook deletes the old Service, and Helm creates a new one of type LoadBalancer.') },
      { id: 'ports', text: bi('в `externalPorts` добавили порт 22', 'port 22 was added to `externalPorts`'), why: bi('Порты меняют Service, а не саму машину, и до машины перезапуск не нужен.', 'Ports change the Service, not the machine itself, and no restart is needed.') },
    ],
    concepts: ['cozy.restart-required', 'cozy.live-update'],
  },
  mcq(
    'cozy.q.c1-m8-portlist',
    bi(
      'У машины `billing` заданы `external: true` и `externalPorts: [8080]`, режим не указан. Администратор пытается войти на неё по SSH через внешний адрес. Что он увидит?',
      'The machine `billing` has `external: true` and `externalPorts: [8080]`, with no mode set. An administrator tries to log in over SSH through the external address. What does he see?',
    ),
    options(
      [bi('Соединение не установится: в режиме `PortList` снаружи проходят только порты из списка, а 22 в нём нет', 'The connection fails: in `PortList` mode only the listed ports get through from outside, and 22 is not on the list'), bi('Список заменяет значение по умолчанию `[22]`, а не дополняет его. Чтобы оставить SSH, пишут `externalPorts: [22, 8080]`.', 'The list replaces the default `[22]` rather than adding to it. To keep SSH, write `externalPorts: [22, 8080]`.')],
      [bi('Войдёт, потому что порт 22 открыт у машины всегда', 'He logs in, because port 22 is always open on a machine'), bi('Порт 22 открыт только по умолчанию, пока команда не задала свой список портов.', '22 is open only by default, until the team sets its own list of ports.')],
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
    'Машине можно добавить памяти и процессоров на ходу, если её можно перенести живой миграцией на под с бо́льшими ресурсами и в квоте тенанта есть место для второго пода. Уменьшение памяти, смена дисков и `cloudInitSeed` ждут перезапуска, и об этом говорит условие RestartRequired, а перезапустить машину может уже уровень доступа `use`. Снаружи кластера машина доступна по внешнему адресу, который включает поле `external`, а поле `externalPorts` решает, какие порты пропускать.',
    'A machine can get more memory and CPUs on the fly if it can be moved by live migration to a pod with more resources and the tenant’s quota has room for a second pod. Reducing memory, changing disks and `cloudInitSeed` wait for a restart, which the RestartRequired condition reports, and the `use` access level can already restart a machine. From outside the cluster the machine is reached at an external address turned on by the `external` field, and the `externalPorts` field decides which ports get through.',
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
      'The invoicing program runs on the machine `billing`, but at the end of the month, when it bills every customer, it runs short of memory. Besides, the accounting department in another office wants to open the program’s reports in a browser, and so far the machine is reachable only from inside the cluster. This lesson explains which changes reach a machine on the fly, which wait for a restart, and how to give a machine an external address.',
      'hook',
    ),
    text(
      'grow',
      'Чтобы добавить памяти, команда меняет тип экземпляра: `u1.small` даёт 2 ГиБ, `u1.medium` — 4 ГиБ. Хук обновления чарта сразу меняет ссылку на тип у объекта VirtualMachine, а до работающей машины изменение доходит так: Cozystack включает в KubeVirt режим [[cozy.live-update|LiveUpdate]], и при росте памяти или числа процессоров KubeVirt создаёт новый под `virt-launcher` с бо́льшими ресурсами и переносит туда машину [[cozy.live-migration|живой миграцией]], которую вы видели в [уроке о машинах курса «Основы Cozystack»](#/lesson/cozystack-fundamentals.vm-instance). У этого пути два условия. Во-первых, машину должно быть можно перенести: её диски должны быть доступны с другого узла, и в кластере должен найтись узел, куда переехать. Во-вторых, на время переезда в пространстве имён тенанта работают оба пода `virt-launcher`, старый и новый, и квота тенанта должна вместить второй, иначе новый под не создастся. Можно ли перенести машину, KubeVirt записывает в условие `LiveMigratable` объекта VMI. Если оно равно `False`, изменение ждёт перезапуска, о котором рассказано ниже, а причина в условии RestartRequired так и говорит: «memory updated in template spec. Memory-hotplug is only available for migratable VMs». Когда переезд прошёл, программа продолжает работать на новом поде, а объект VirtualMachineInstance (VMI) `vm-instance-billing` сохраняет прежнее имя. Администратору VMware живая миграция знакома как vMotion: машина переезжает на другой узел, не останавливаясь. Но в vSphere горячее добавление памяти (Memory Hot Add) расширяет машину на месте, а KubeVirt добавляет память только через такой переезд, поэтому машина, которую перенести нельзя, получит новую память лишь после перезапуска.',
      'To add memory, the team changes the instance type: `u1.small` gives 2 GiB, `u1.medium` 4 GiB. The chart’s upgrade hook changes the type reference on the VirtualMachine object at once, and the change reaches the running machine this way: Cozystack turns on KubeVirt’s [[cozy.live-update|LiveUpdate]] mode, and when memory or the number of CPUs grows, KubeVirt creates a new `virt-launcher` pod with more resources and moves the machine there by [[cozy.live-migration|live migration]], which you saw in the [VM lesson in Cozystack Fundamentals](#/lesson/cozystack-fundamentals.vm-instance). This path has two conditions. First, the machine must be movable: its disks must be reachable from another node, and the cluster must have a node to move to. Second, during the move both `virt-launcher` pods, the old one and the new one, run in the tenant’s namespace, and the tenant’s quota must fit the second one, or the new pod is not created. KubeVirt records whether the machine can be moved in the `LiveMigratable` condition of the VMI object. If it is `False`, the change waits for a restart, described below, and the reason in the RestartRequired condition says exactly that: "memory updated in template spec. Memory-hotplug is only available for migratable VMs". Once the move is done, the program keeps running on the new pod, and the VirtualMachineInstance (VMI) object `vm-instance-billing` keeps its name. A VMware administrator knows live migration as vMotion: the machine moves to another node without stopping. But in vSphere Memory Hot Add grows a machine in place, while KubeVirt adds memory only through such a move, so a machine that cannot be moved gets the new memory only after a restart.',
    ),
    quiz('check-grow', 'cozy.q.c1-m8-grow'),
    text(
      'restart',
      'Не каждое изменение можно применить на ходу. Уменьшить память работающей машины нельзя, потому что гостевая система уже раздала её программам. Список дисков и `cloudInitSeed` гостевая система читает только при загрузке. Такие изменения платформа принимает без ошибки и записывает в объект машины, но до работающей машины они не доходят. Вместо этого у объекта VirtualMachine `vm-instance-billing` появляется условие [[cozy.restart-required|RestartRequired]] с причиной, например «a non-live-updatable field was changed in the template spec». Команда выбирает время, когда остановка программы никому не помешает, и перезапускает машину кнопкой Restart на странице машины в консоли или командой `virtctl restart vm-instance-billing -n tenant-academy`. Это разрешено уже уровню доступа `use`. Если машину ведут манифестом, тот же результат даёт смена `runStrategy`: сначала `Halted`, а когда объект VMI пропадёт, снова `Always`. Но это изменение самого приложения, и его может сделать только уровень `admin` и выше.',
      'Not every change can be applied on the fly. The memory of a running machine cannot be reduced, because the guest has already handed it out to programs. The guest reads the disk list and `cloudInitSeed` only at boot. The platform accepts such changes without an error and writes them into the machine object, but they do not reach the running machine. Instead, the VirtualMachine object `vm-instance-billing` gets the [[cozy.restart-required|RestartRequired]] condition with a reason, such as "a non-live-updatable field was changed in the template spec". The team picks a time when stopping the program bothers nobody and restarts the machine with the Restart button on the machine’s page in the console or with `virtctl restart vm-instance-billing -n tenant-academy`. The `use` access level is already allowed to do that. If the machine is managed by a manifest, changing `runStrategy` has the same effect: first `Halted`, then `Always` again once the VMI object is gone. But that changes the application itself, which only `admin` and above may do.',
    ),
    quiz('check-restart', 'cozy.q.c1-m8-restart'),
    text(
      'internal',
      'Теперь о доступе снаружи. Пока поле `external` не задано, у машины есть только Service без собственного адреса (headless), через который машину находят внутри кластера. Так он выглядел у машины `demo` на платформе Cozystack 1.8.0, где записывали материалы курсов:',
      'Now to access from outside. Until the `external` field is set, a machine has only a headless Service with no address of its own, through which the machine is found inside the cluster. This is how it looked for the machine `demo` on the Cozystack 1.8.0 platform where the course materials were recorded:',
    ),
    figure('internal-code', INTERNAL),
    text(
      'external',
      'Поле `external: true` даёт машине [[cozy.vm-external|внешний адрес]]: чарт делает Service `vm-instance-billing` типом LoadBalancer, и MetalLB выдаёт ему адрес из пула платформы. Какой трафик пройдёт на этот адрес, решает режим `externalMethod`. В режиме `PortList`, который действует по умолчанию, снаружи проходят только порты из `externalPorts`, а остальные отбрасываются ещё до машины. Список по умолчанию — `[22]`, и свой список заменяет его, а не дополняет, поэтому команда, которой нужны и SSH, и отчёты, перечисляет оба порта. Режим `WholeIP` отдаёт машине весь адрес со всеми портами, и тогда закрывать лишние порты должен межсетевой экран самой гостевой системы. Изменение портов меняет только Service, поэтому машину для этого перезапускать не нужно.',
      'The field `external: true` gives the machine an [[cozy.vm-external|external address]]: the chart makes the Service `vm-instance-billing` of type LoadBalancer, and MetalLB assigns it an address from the platform’s pool. Which traffic reaches that address is decided by the `externalMethod` mode. In `PortList` mode, the default, only the ports listed in `externalPorts` get through from outside, and the rest are dropped before they reach the machine. The default list is `[22]`, and a list of your own replaces it rather than adding to it, so a team that needs both SSH and the reports lists both ports. `WholeIP` mode gives the machine the whole address with every port, and then the guest system’s own firewall must close the ports it does not need. Changing the ports changes only the Service, so the machine does not need a restart for it.',
    ),
    figure('external-code', EXTERNAL),
    quiz('check-external', 'cozy.q.c1-m8-portlist'),
    summary(
      'Рост памяти и процессоров доходит до работающей машины на ходу: Cozystack включает в KubeVirt режим LiveUpdate, и машина переезжает живой миграцией на новый под с бо́льшими ресурсами, если её можно перенести и в квоте тенанта есть место для второго пода. Уменьшение памяти, смена дисков и `cloudInitSeed` записываются в объект машины, но ждут перезапуска, о чём говорит условие RestartRequired. Перезапускают машину кнопкой Restart или командой `virtctl restart`, и это разрешено уже уровню `use`. Поле `external: true` даёт машине внешний адрес через Service типа LoadBalancer. В режиме `PortList` проходят только порты из `externalPorts`, и свой список заменяет порт 22 по умолчанию.',
      'Growing memory and CPUs reaches a running machine on the fly: Cozystack turns on KubeVirt’s LiveUpdate mode, and the machine moves by live migration to a new pod with more resources, provided it can be moved and the tenant’s quota has room for a second pod. Reducing memory, changing disks and `cloudInitSeed` are written into the machine object but wait for a restart, which the RestartRequired condition reports. A machine is restarted with the Restart button or `virtctl restart`, which the `use` level is already allowed to do. The field `external: true` gives the machine an external address through a Service of type LoadBalancer. In `PortList` mode only the ports in `externalPorts` get through, and a list of your own replaces the default port 22.',
    ),
  ],
};
