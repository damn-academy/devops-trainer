// Words of deep.d.cgroup-tree. Russian card texts marked `src` are quoted from
// the lead's entities.ru.md; everything else in Russian is the builder's draft.
import type { ItemText } from './engine/types';

const CG = 'Контрольная группа';
const CTRL = 'Контроллер, cgroup.controllers и cgroup.subtree_control';
const QOS = 'Запросы, лимиты и классы QoS в Kubernetes';
const MEM = 'Память: memory.current, memory.high, memory.max, memory.events';
const CPU = 'Процессор: cpu.weight, cpu.max и троттлинг';
const SCOPE = '/sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod<UID>.slice/cri-containerd-<ID>.scope';

const scope = (sub: { ru: string; en: string }): ItemText => ({ label: 'cri-containerd-<ID>.scope', sub, cardOf: 'scBp' });
const PAUSE = { ru: 'контейнер pause', en: 'pause container' };
const APP = { ru: 'контейнер приложения', en: 'app container' };

export const text: Record<string, ItemText> = {
  root: {
    label: '/sys/fs/cgroup',
    src: CG,
    what: { ru: 'Контрольная группа (cgroup) — это набор процессов, у которого ядро считает и ограничивает потребление ресурсов: памяти, процессорного времени, числа процессов, операций с диском. Группы образуют дерево; ограничение родителя действует на всех потомков вместе.', en: 'A control group (cgroup) is a set of processes whose use of resources the kernel counts and limits: memory, CPU time, number of processes, disk operations. Groups form a tree; a parent’s limit applies to all its descendants together.' },
    who: { ru: 'Ядро; файловую систему cgroup2 в этот каталог подключает systemd при загрузке.', en: 'The kernel; systemd mounts the cgroup2 file system here at boot.' },
    see: ['findmnt -t cgroup2', 'ls /sys/fs/cgroup', 'systemd-cgls'],
  },
  init: {
    label: 'init.scope',
    what: { ru: 'Группа, в которой живёт процесс номер 1, systemd. Корневая группа сама процессов не держит, поэтому systemd переносит себя сюда.', en: 'The group where process 1, systemd, lives. The root group holds no processes itself, so systemd moves itself here.' },
    who: { ru: 'systemd при загрузке.', en: 'systemd at boot.' },
    see: ['cat /sys/fs/cgroup/init.scope/cgroup.procs'],
  },
  user: {
    label: 'user.slice',
    what: { ru: 'Группа для сеансов пользователей: всё, что запущено после входа по ssh или в консоли, попадает сюда.', en: 'The group for user sessions: everything started after an ssh or console login lands here.' },
    who: { ru: 'systemd и systemd-logind при входе пользователя.', en: 'systemd and systemd-logind when a user logs in.' },
    see: ['cat /proc/self/cgroup', 'systemd-cgls /user.slice'],
  },
  system: {
    label: 'system.slice',
    what: { ru: 'Группа для системных служб. У каждой службы systemd своя дочерняя группа с именем службы.', en: 'The group for system services. Every systemd service gets its own child group named after it.' },
    who: { ru: 'systemd при запуске служб.', en: 'systemd when it starts services.' },
    see: ['systemd-cgls /system.slice', 'systemctl status containerd'],
  },
  containerd: {
    label: 'containerd.service',
    what: { ru: 'Группа службы containerd. Сами контейнеры здесь не живут: их процессы среда переносит в группы подов под kubepods.slice.', en: 'The containerd service’s group. Containers do not live here: the runtime moves their processes into the pod groups under kubepods.slice.' },
    who: { ru: 'systemd при запуске службы containerd.', en: 'systemd when it starts the containerd service.' },
    see: ['cat /sys/fs/cgroup/system.slice/containerd.service/cgroup.procs'],
  },
  kubelet: {
    label: 'kubelet.service',
    what: { ru: 'Группа самого агента kubelet. Kubelet создаёт рядом дерево kubepods.slice и раскладывает по нему поды.', en: 'The group of the kubelet agent itself. kubelet creates the kubepods.slice tree next to it and places pods in it.' },
    who: { ru: 'systemd при запуске службы kubelet.', en: 'systemd when it starts the kubelet service.' },
    see: ['systemctl status kubelet'],
  },
  kubepods: {
    label: 'kubepods.slice',
    src: QOS,
    what: { ru: 'Класс определяет место пода в дереве групп (`kubepods.slice`, `kubepods-burstable.slice`, `kubepods-besteffort.slice`) и очерёдность: при нехватке памяти на узле первыми выселяют поды `BestEffort`.', en: 'The class decides where the pod sits in the group tree (`kubepods.slice`, `kubepods-burstable.slice`, `kubepods-besteffort.slice`) and the order of eviction: when the node runs short of memory, `BestEffort` pods go first.' },
    who: { ru: 'Kubelet при старте; лимит этой группы равен ресурсам узла, отданным подам (allocatable).', en: 'kubelet at start; the limit of this group is the node resources given to pods (allocatable).' },
    see: ['cat /sys/fs/cgroup/kubepods.slice/memory.max', 'kubectl describe node <node> | grep -A6 Allocatable'],
  },
  podG: {
    label: { ru: 'kubepods-pod<UID>.slice · Guaranteed', en: 'kubepods-pod<UID>.slice · Guaranteed' },
    src: QOS,
    what: { ru: 'По запросам и лимитам под получает класс качества обслуживания (QoS). Если у каждого контейнера запросы равны лимитам, класс `Guaranteed`.', en: 'From its requests and limits a pod gets a quality of service (QoS) class. If every container’s requests equal its limits, the class is `Guaranteed`.' },
    who: { ru: 'Kubelet создаёт группу пода прямо в kubepods.slice, без промежуточной группы класса.', en: 'kubelet creates the pod group right in kubepods.slice, with no class group in between.' },
    see: ['kubectl get pod <pod> -o jsonpath={.status.qosClass}', 'ls /sys/fs/cgroup/kubepods.slice'],
  },
  burst: {
    label: 'kubepods-burstable.slice',
    src: QOS,
    what: { ru: 'Если запросы есть, но меньше лимитов или лимитов нет, — `Burstable`.', en: 'If there are requests, but smaller than the limits or with no limits, the class is `Burstable`.' },
    who: { ru: 'Kubelet при старте.', en: 'kubelet at start.' },
    see: ['ls /sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice'],
  },
  podB: {
    label: 'kubepods-burstable-pod<UID>.slice',
    what: { ru: 'Группа одного пода. В ней лимиты всего пода, сумма лимитов его контейнеров, а процессов нет: они в группах контейнеров ниже. UID в имени — идентификатор пода, в котором дефисы заменены подчёркиваниями.', en: 'The group of one pod. It holds the limits of the whole pod, the sum of its containers’ limits, and no processes: those are in the container groups below. The UID in the name is the pod’s id with dashes replaced by underscores.' },
    who: { ru: 'Kubelet, когда под назначен на этот узел.', en: 'kubelet, when the pod is assigned to this node.' },
    see: ['kubectl get pod <pod> -o jsonpath={.metadata.uid}', 'cat /sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod<UID>.slice/memory.max'],
  },
  best: {
    label: 'kubepods-besteffort.slice',
    src: QOS,
    what: { ru: 'Если нет ни того ни другого, — `BestEffort`.', en: 'If there are neither, the class is `BestEffort`.' },
    who: { ru: 'Kubelet при старте.', en: 'kubelet at start.' },
    see: ['ls /sys/fs/cgroup/kubepods.slice/kubepods-besteffort.slice'],
  },
  podE: { label: 'kubepods-besteffort-pod<UID>.slice', cardOf: 'podB' },
  scBp: {
    label: 'cri-containerd-<ID>.scope',
    sub: APP,
    src: 'Запросы, лимиты и классы QoS в Kubernetes',
    what: { ru: 'Kubelet переводит их в файлы контрольной группы контейнера: запрос процессора превращается в `cpu.weight`, лимит процессора — в `cpu.max`, лимит памяти — в `memory.max`.', en: 'kubelet turns them into files of the container’s control group: the CPU request becomes `cpu.weight`, the CPU limit `cpu.max`, the memory limit `memory.max`.' },
    who: { ru: 'runc по разделу linux.resources и пути cgroupsPath из config.json, который составили kubelet и containerd. ID в имени — идентификатор контейнера.', en: 'runc, from linux.resources and the cgroupsPath in config.json that kubelet and containerd prepared. The ID in the name is the container id.' },
    see: [`cat ${SCOPE}/cgroup.procs`, 'crictl ps', 'crictl inspect <ID> | grep cgroupsPath'],
  },
  scB: scope(PAUSE),
  scG: scope(PAUSE),
  scGp: scope(APP),
  scE: scope(PAUSE),
  scEp: scope(APP),

  ctrlG: {
    label: { ru: 'Контроллеры kubepods.slice', en: 'Controllers of kubepods.slice' },
    src: CTRL,
    what: { ru: 'Контроллер — часть ядра, которая отвечает за один ресурс: `memory`, `cpu`, `pids`, `io`, `cpuset`.', en: 'A controller is the part of the kernel responsible for one resource: `memory`, `cpu`, `pids`, `io`, `cpuset`.' },
    who: { ru: 'Ядро; включает контроллеры для детей тот, кто создаёт дерево: systemd, kubelet.', en: 'The kernel; whoever builds the tree turns controllers on for children: systemd, kubelet.' },
    see: ['cat /sys/fs/cgroup/kubepods.slice/cgroup.controllers', 'cat /sys/fs/cgroup/kubepods.slice/cgroup.subtree_control'],
  },
  controllers: {
    label: 'cgroup.controllers',
    sub: 'cpuset cpu io memory hugetlb pids rdma misc',
    src: CTRL,
    what: { ru: 'Файл `cgroup.controllers` группы перечисляет контроллеры, доступные в ней.', en: 'A group’s `cgroup.controllers` file lists the controllers available in it.' },
    who: { ru: 'Ядро: список равен тому, что родитель записал в свой cgroup.subtree_control.', en: 'The kernel: the list equals what the parent wrote into its own cgroup.subtree_control.' },
    see: ['cat /sys/fs/cgroup/kubepods.slice/cgroup.controllers'],
  },
  subtree: {
    label: 'cgroup.subtree_control',
    sub: 'cpuset cpu io memory hugetlb pids',
    src: CTRL,
    what: { ru: 'Файл `cgroup.subtree_control` перечисляет контроллеры, которые группа включила для своих дочерних групп: только после записи `+memory` в этот файл у дочерних групп появятся файлы `memory.*`.', en: 'The `cgroup.subtree_control` file lists the controllers the group turned on for its child groups: only after `+memory` is written to it do the children get `memory.*` files.' },
    who: { ru: 'systemd и kubelet записью в этот файл; в уроке вы делаете это руками.', en: 'systemd and kubelet, by writing to this file; in the lesson you do it by hand.' },
    see: ['echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control'],
  },
  filesG: {
    label: { ru: 'Файлы группы контейнера', en: 'Files of the container’s group' },
    src: CG,
    what: { ru: 'Дерево видно как каталоги файловой системы `cgroup2`, обычно подключённой в `/sys/fs/cgroup`. Создать группу — значит создать каталог (`mkdir`), поместить в неё процесс — записать его номер в файл `cgroup.procs` этой группы.', en: 'The tree appears as directories of the `cgroup2` file system, usually mounted at `/sys/fs/cgroup`. To create a group is to make a directory (`mkdir`); to put a process in it is to write its number into the group’s `cgroup.procs` file.' },
    who: { ru: 'Ядро создаёт файлы само, как только каталог группы появился; файлы memory.*, cpu.*, pids.* и io.* есть, только если контроллер включил родитель.', en: 'The kernel creates the files itself as soon as the group directory exists; memory.*, cpu.*, pids.* and io.* appear only if the parent turned the controller on.' },
    see: [`ls ${SCOPE}`],
  },
  rule: {
    label: { ru: 'Процессы только в листьях', en: 'Processes only in the leaves' },
    sub: { ru: 'группа, которая раздаёт контроллеры детям, сама процессов не держит', en: 'a group that hands controllers to its children holds no processes itself' },
    src: CTRL,
    what: { ru: 'Во второй версии действует правило: группа, которая раздаёт контроллеры потомкам, сама не должна содержать процессов, кроме корневой группы. Поэтому процессы живут в листьях дерева, а промежуточные группы, такие как `kubepods.slice`, служат только для учёта и ограничений.', en: 'Version 2 has a rule: a group that hands controllers to its descendants must not hold processes itself, except the root group. So processes live in the leaves of the tree, and middle groups such as `kubepods.slice` only account and limit.' },
    who: { ru: 'Ядро: запись в cgroup.procs такой группы завершится ошибкой Device or resource busy.', en: 'The kernel: writing to cgroup.procs of such a group fails with Device or resource busy.' },
    see: ['cat /sys/fs/cgroup/kubepods.slice/cgroup.procs'],
  },
  procCg: {
    label: '/proc/<pid>/cgroup',
    sub: '0::/kubepods.slice/kubepods-burstable.slice/\nkubepods-burstable-pod<UID>.slice/\ncri-containerd-<ID>.scope',
    src: 'text-2.ru.md, урок 5, раздел what',
    what: { ru: 'Узнать группу процесса можно в файле `/proc/<номер>/cgroup`, где для cgroup v2 одна строка вида `0::/lab`.', en: 'The group of a process is in `/proc/<pid>/cgroup`, which for cgroup v2 holds one line like `0::/lab`.' },
    who: { ru: 'Ядро показывает путь группы, в которую процесс записан в cgroup.procs.', en: 'The kernel shows the path of the group whose cgroup.procs lists the process.' },
    see: ['cat /proc/10872/cgroup'],
  },

  eFiles: { label: { ru: 'файлы', en: 'files' }, cardOf: 'filesG' },
  eProc: { label: { ru: 'путь процесса', en: 'process path' }, cardOf: 'procCg' },
  eCtrl: { label: { ru: 'контроллеры', en: 'controllers' }, cardOf: 'subtree' },

  'f.cgroup.procs': {
    label: 'cgroup.procs',
    src: CG,
    what: { ru: 'Создать группу — значит создать каталог (`mkdir`), поместить в неё процесс — записать его номер в файл `cgroup.procs` этой группы. Группу процесса показывает файл `/proc/<номер>/cgroup`.', en: 'To create a group is to make a directory (`mkdir`); to put a process in it is to write its number into its `cgroup.procs` file. The file `/proc/<pid>/cgroup` shows a process’s group.' },
    who: { ru: 'Номера в файл записывают runc, systemd или вы сами командой echo.', en: 'runc, systemd or you with echo write the numbers into it.' },
    see: ['echo $$ > /sys/fs/cgroup/lab/cgroup.procs'],
  },
  'f.cgroup.controllers': { label: 'cgroup.controllers', cardOf: 'controllers' },
  'f.cgroup.events': {
    label: 'cgroup.events',
    what: { ru: 'Файл с полями populated и frozen. Поле populated равно 1, пока в группе или её потомках есть хоть один процесс; по нему среда узнаёт, что контейнер опустел.', en: 'A file with the fields populated and frozen. populated is 1 while the group or its descendants hold at least one process; the runtime learns from it that a container has emptied.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: [`cat ${SCOPE}/cgroup.events`],
  },
  'f.memory.current': {
    label: 'memory.current',
    src: MEM,
    what: { ru: 'Файл `memory.current` показывает, сколько памяти сейчас занимает группа, включая файловый кэш её процессов. Файл `memory.max` задаёт жёсткую границу. Когда группе нужно больше, ядро сначала пытается освободить кэш, а если не вышло, вызывает механизм нехватки памяти (OOM killer) внутри этой группы: он выбирает процесс с наибольшим потреблением и завершает его сигналом `KILL`.', en: '`memory.current` shows how much memory the group uses now, including its processes’ file cache. `memory.max` sets the hard limit. When the group needs more, the kernel first tries to free cache, and if that fails, it runs the OOM killer inside this group: it picks the process using the most and ends it with `KILL`.' },
    who: { ru: 'Ядро ведёт счётчик; границу записывает runc по limits.memory.', en: 'The kernel keeps the counter; runc writes the limit from limits.memory.' },
    see: [`cat ${SCOPE}/memory.current`],
  },
  'f.memory.max': { label: 'memory.max', cardOf: 'f.memory.current' },
  'f.memory.high': {
    label: 'memory.high',
    src: MEM,
    what: { ru: 'Файл `memory.high` задаёт мягкую границу: выше неё ядро начинает активно отбирать у группы память и замедлять её, но не убивает. Файл `memory.events` хранит счётчики: `high` — сколько раз группа упиралась в мягкую границу, `max` — в жёсткую, `oom_kill` — сколько процессов было убито.', en: '`memory.high` sets a soft limit: above it the kernel starts reclaiming memory from the group and slows it down, but kills nothing. `memory.events` holds counters: `high` is how many times the group hit the soft limit, `max` the hard one, `oom_kill` how many processes were killed.' },
    who: { ru: 'Ядро ведёт счётчики; memory.high kubelet пишет только с функцией MemoryQoS.', en: 'The kernel keeps the counters; kubelet writes memory.high only with the MemoryQoS feature.' },
    see: [`cat ${SCOPE}/memory.events`],
  },
  'f.memory.events': { label: 'memory.events', cardOf: 'f.memory.high' },
  'f.memory.pressure': { label: 'memory.pressure', cardOf: 'f.cpu.pressure' },
  'f.cpu.weight': {
    label: 'cpu.weight',
    src: CPU,
    what: { ru: 'Файл `cpu.weight` задаёт долю процессора, которую группа получает, когда за процессор соревнуются несколько групп. Значение по умолчанию 100; группа с весом 200 получит вдвое больше, чем соседка с весом 100. Когда процессор свободен, вес ничего не ограничивает.', en: '`cpu.weight` sets the share of CPU the group gets when several groups compete for it. The default is 100; a group with weight 200 gets twice as much as a neighbour with 100. When the CPU is idle, the weight limits nothing.' },
    who: { ru: 'runc по requests.cpu, который kubelet перевёл в вес.', en: 'runc, from requests.cpu that kubelet converted into a weight.' },
    see: [`cat ${SCOPE}/cpu.weight`],
  },
  'f.cpu.max': {
    label: 'cpu.max',
    src: CPU,
    what: { ru: 'Файл `cpu.max` задаёт жёсткую квоту в виде двух чисел: сколько микросекунд процессорного времени группа может потратить за период и длину периода. Запись `50000 100000` значит «50 мс из каждых 100 мс», то есть половину одного ядра. Когда группа израсходовала квоту, все её потоки останавливаются до начала следующего периода, даже если процессор свободен.', en: '`cpu.max` sets a hard quota as two numbers: how many microseconds of CPU time the group may spend per period, and the period length. `50000 100000` means “50 ms out of every 100 ms”, half of one core. When the group has used its quota, all its threads stop until the next period, even if the CPU is idle.' },
    who: { ru: 'runc по limits.cpu.', en: 'runc, from limits.cpu.' },
    see: [`cat ${SCOPE}/cpu.max`],
  },
  'f.cpu.stat': {
    label: 'cpu.stat',
    src: CPU,
    what: { ru: 'Эта остановка называется троттлингом. Счётчики в `cpu.stat` показывают её: `nr_periods` — сколько периодов прошло, `nr_throttled` — в скольких из них группа упёрлась в квоту, `throttled_usec` — сколько всего времени она простояла.', en: 'This stop is called throttling. The counters in `cpu.stat` show it: `nr_periods` is how many periods passed, `nr_throttled` in how many the group hit the quota, `throttled_usec` how long it stood in total.' },
    who: { ru: 'Ядро ведёт счётчики.', en: 'The kernel keeps the counters.' },
    see: [`cat ${SCOPE}/cpu.stat`],
  },
  'f.cpu.pressure': {
    label: 'cpu.pressure',
    src: 'Давление ресурсов (PSI)',
    what: { ru: 'Файлы `cpu.pressure`, `memory.pressure` и `io.pressure` показывают, какую долю времени процессы группы ждали ресурса, а не работали. Строка `some` — доля времени, когда ждал хотя бы один процесс, строка `full` — когда ждали все сразу. Значения усреднены за 10, 60 и 300 секунд.', en: '`cpu.pressure`, `memory.pressure` and `io.pressure` show what share of time the group’s processes waited for the resource instead of working. The `some` line is the share when at least one process waited, `full` when all did. Values are averaged over 10, 60 and 300 seconds.' },
    who: { ru: 'Ядро, если механизм PSI включён (параметр загрузки psi=1 там, где он выключен по умолчанию).', en: 'The kernel, if PSI is on (boot parameter psi=1 where it is off by default).' },
    see: [`cat ${SCOPE}/memory.pressure`],
  },
  'f.pids.max': {
    label: 'pids.max',
    src: 'Число процессов: pids.max и pids.events',
    what: { ru: 'Файл `pids.max` ограничивает, сколько процессов и потоков может одновременно существовать в группе; `pids.current` показывает, сколько их сейчас. Когда предел достигнут, вызов `fork` в группе завершается ошибкой, а счётчик `max` в `pids.events` растёт.', en: '`pids.max` limits how many processes and threads can exist in the group at once; `pids.current` shows how many there are now. When the limit is reached, `fork` in the group fails, and the `max` counter in `pids.events` grows.' },
    who: { ru: 'Kubelet пишет предел в группу пода по параметру podPidsLimit.', en: 'kubelet writes the limit into the pod group from podPidsLimit.' },
    see: [`cat ${SCOPE}/pids.events`],
  },
  'f.pids.current': { label: 'pids.current', cardOf: 'f.pids.max' },
  'f.pids.events': { label: 'pids.events', cardOf: 'f.pids.max' },
  'f.io.max': {
    label: 'io.max',
    what: { ru: 'Предел чтения и записи на конкретное блочное устройство: байты и операции в секунду, по строке на устройство вида `8:0 rbps=… wbps=…`. Счётчики потребления лежат в io.stat.', en: 'A limit on reads and writes to a given block device: bytes and operations per second, one line per device like `8:0 rbps=… wbps=…`. Usage counters are in io.stat.' },
    who: { ru: 'Ядро; Kubernetes этот файл по умолчанию не заполняет.', en: 'The kernel; Kubernetes does not fill this file by default.' },
    see: [`cat ${SCOPE}/io.stat`],
  },
  'f.io.stat': { label: 'io.stat', cardOf: 'f.io.max' },
  'f.io.pressure': { label: 'io.pressure', cardOf: 'f.cpu.pressure' },
};
