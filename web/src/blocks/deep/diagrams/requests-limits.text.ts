// Words of deep.d.requests-limits. Russian card texts marked `src` are quoted
// from the lead's entities.ru.md or lesson text; everything else in Russian is
// the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const QOS = 'Запросы, лимиты и классы QoS в Kubernetes';
const POD_SCOPE = '/sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod<UID>.slice';
const SCOPE = `${POD_SCOPE}/cri-containerd-<ID>.scope`;

type Row = [Bi | string, Bi | string, Bi | string, Bi | string, Omit<ItemText, 'label'>];

const ROW: Record<string, Row> = {
  cpuReq: [
    'requests.cpu: 500m',
    'cpu.weight',
    '59 (shares 512)',
    { ru: 'доля процессора при конкуренции; в runc до 1.4 и crun до 1.23 вес 20', en: 'the CPU share under contention; runc before 1.4 and crun before 1.23 give a weight of 20' },
    {
      src: 'text-2.ru.md, урок 5, раздел k8s',
      what: { ru: 'Запись `500m` значит пятьсот тысячных ядра, то есть половину ядра. Request по процессору становится весом, а не гарантией в строгом смысле: когда процессор свободен, контейнер получит больше, а когда занят, получит долю, пропорциональную весу.', en: '`500m` means five hundred thousandths of a core, half a core. A CPU request becomes a weight, not a guarantee in the strict sense: when the CPU is idle the container gets more, and when it is busy it gets a share proportional to its weight.' },
      who: { ru: 'Kubelet переводит 500m в 512 условных долей (shares), а runc пересчитывает их в вес по формуле внизу схемы: в runc 1.4 и crun 1.23 и новее получается 59, в более старых версиях 20.', en: 'kubelet turns 500m into 512 shares, and runc converts the shares into a weight with the formula at the bottom of the figure: runc 1.4 and crun 1.23 or newer give 59, older versions give 20.' },
      see: [`cat ${SCOPE}/cpu.weight`],
    },
  ],
  cpuLim: [
    'limits.cpu: 500m',
    'cpu.max',
    '50000 100000',
    { ru: 'троттлинг: израсходовав квоту, группа стоит до конца периода', en: 'throttling: once the quota is spent, the group waits for the next period' },
    {
      src: 'Процессор: cpu.weight, cpu.max и троттлинг',
      what: { ru: 'Файл `cpu.max` задаёт жёсткую квоту в виде двух чисел: сколько микросекунд процессорного времени группа может потратить за период и длину периода. Запись `50000 100000` значит «50 мс из каждых 100 мс», то есть половину одного ядра.', en: '`cpu.max` sets a hard quota as two numbers: how many microseconds of CPU time the group may spend per period, and the period length. `50000 100000` means “50 ms out of every 100 ms”, half of one core.' },
      who: { ru: 'runc записывает квоту по limits.cpu; период 100 мс kubelet задаёт по умолчанию.', en: 'runc writes the quota from limits.cpu; kubelet uses a 100 ms period by default.' },
      see: [`cat ${SCOPE}/cpu.max`, `cat ${SCOPE}/cpu.stat`],
    },
  ],
  memLim: [
    'limits.memory: 256Mi',
    'memory.max',
    '268435456',
    { ru: 'при превышении OOM killer завершает процесс; статус OOMKilled, код 137', en: 'above it the OOM killer ends a process; status OOMKilled, exit code 137' },
    {
      src: 'Память: memory.current, memory.high, memory.max, memory.events',
      what: { ru: 'Файл `memory.max` задаёт жёсткую границу. Когда группе нужно больше, ядро сначала пытается освободить кэш, а если не вышло, вызывает механизм нехватки памяти (OOM killer) внутри этой группы: он выбирает процесс с наибольшим потреблением и завершает его сигналом `KILL`. Остальная машина при этом не страдает.', en: '`memory.max` sets the hard limit. When the group needs more, the kernel first tries to free cache, and if that fails, it runs the OOM killer inside this group: it picks the process using the most and ends it with `KILL`. The rest of the machine does not suffer.' },
      who: { ru: 'runc записывает 256Mi в байтах: 256 × 1024 × 1024 = 268435456.', en: 'runc writes 256Mi in bytes: 256 × 1024 × 1024 = 268435456.' },
      see: [`cat ${SCOPE}/memory.max`, `grep oom_kill ${SCOPE}/memory.events`],
    },
  ],
  memReq: [
    'requests.memory: 128Mi',
    '—',
    '—',
    { ru: 'в контрольную группу не пишется; учитывается планировщиком и при вытеснении', en: 'not written to the control group; used by the scheduler and for eviction' },
    {
      src: 'text-2.ru.md, урок 5, раздел k8s',
      what: { ru: 'Request по памяти ядру не передаётся вовсе: планировщик Kubernetes по нему решает, на какую машину поставить под, а kubelet по нему решает, какие поды вытеснять первыми, когда памяти на машине мало.', en: 'A memory request is not passed to the kernel at all: the Kubernetes scheduler uses it to pick the machine for the pod, and kubelet uses it to decide which pods to evict first when the machine runs short of memory.' },
      who: { ru: 'Планировщик Kubernetes и kubelet; ядро этого числа не знает.', en: 'The Kubernetes scheduler and kubelet; the kernel never sees this number.' },
      see: ['kubectl describe node <node> | grep -A8 "Allocated resources"'],
    },
  ],
  pids: [
    'podPidsLimit: 4096',
    'pids.max',
    '4096',
    { ru: 'предел числа процессов и потоков на весь под, в группе пода', en: 'a limit on processes and threads for the whole pod, in the pod group' },
    {
      src: 'Число процессов: pids.max и pids.events',
      what: { ru: 'Файл `pids.max` ограничивает, сколько процессов и потоков может одновременно существовать в группе; `pids.current` показывает, сколько их сейчас. В Kubernetes этот предел задаётся для всех подов узла параметром kubelet `podPidsLimit`.', en: '`pids.max` limits how many processes and threads can exist in the group at once; `pids.current` shows how many there are now. In Kubernetes the limit is set for all pods of a node with the kubelet setting `podPidsLimit`.' },
      who: { ru: 'Kubelet по своей настройке, а не по описанию пода; число 4096 взято для примера.', en: 'kubelet, from its own configuration rather than the pod spec; 4096 is an example.' },
      see: [`cat ${POD_SCOPE}/pids.max`, 'grep podPidsLimit /var/lib/kubelet/config.yaml'],
    },
  ],
  oom: [
    { ru: 'класс QoS пода', en: 'pod QoS class' },
    '/proc/<pid>/oom_score_adj',
    '-997 / 2…999 / 1000',
    { ru: 'чем больше число, тем раньше процесс выберет OOM killer, когда память кончится на всей машине', en: 'the larger the number, the sooner the OOM killer picks the process when the whole machine runs out of memory' },
    {
      what: { ru: 'Поправка к оценке, по которой OOM killer всей машины выбирает жертву. У процессов подов Guaranteed она равна −997, у BestEffort 1000, у Burstable она тем меньше, чем больше запрос памяти: 1000 − 1000 × запрос / память узла, но не меньше 2 и не больше 999. Для запроса 128Mi на узле с 8 ГиБ получится 985.', en: 'An adjustment to the score by which the machine-wide OOM killer picks its victim. Guaranteed pods’ processes get −997, BestEffort 1000, and Burstable less the larger the memory request: 1000 − 1000 × request / node memory, but no less than 2 and no more than 999. A 128Mi request on an 8 GiB node gives 985.' },
      who: { ru: 'Kubelet передаёт число среде запуска, и runc записывает его процессу контейнера.', en: 'kubelet passes the number to the runtime, and runc writes it for the container process.' },
      see: ['cat /proc/10872/oom_score_adj', 'cat /proc/10872/oom_score'],
    },
  ],
  slice: [
    { ru: 'класс QoS пода', en: 'pod QoS class' },
    { ru: 'группа класса', en: 'class group' },
    'kubepods-burstable.slice',
    { ru: 'место пода в дереве групп и очерёдность выселения', en: 'where the pod sits in the group tree, and its eviction order' },
    {
      src: QOS,
      what: { ru: 'Класс определяет место пода в дереве групп (`kubepods.slice`, `kubepods-burstable.slice`, `kubepods-besteffort.slice`) и очерёдность: при нехватке памяти на узле первыми выселяют поды `BestEffort`.', en: 'The class decides where the pod sits in the group tree (`kubepods.slice`, `kubepods-burstable.slice`, `kubepods-besteffort.slice`) and the eviction order: when the node runs short of memory, `BestEffort` pods go first.' },
      who: { ru: 'Kubelet при создании группы пода.', en: 'kubelet, when it creates the pod group.' },
      see: ['kubectl get pod <pod> -o jsonpath={.status.qosClass}', 'cat /proc/10872/cgroup'],
    },
  ],
  memMin: [
    'requests.memory: 128Mi',
    'memory.min',
    '134217728',
    { ru: 'только с MemoryQoS: эту память ядро у группы не отбирает', en: 'MemoryQoS only: the kernel does not reclaim this memory from the group' },
    {
      what: { ru: 'Гарантированный минимум памяти группы: пока группа занимает меньше, ядро не отбирает у неё страницы. Kubelet пишет сюда запрос памяти, только если включена функция MemoryQoS (альфа-версия, по умолчанию выключена); без неё файл остаётся равным 0.', en: 'The group’s guaranteed minimum of memory: while the group uses less, the kernel does not reclaim its pages. kubelet writes the memory request here only with the MemoryQoS feature on (alpha, off by default); without it the file stays 0.' },
      who: { ru: 'Kubelet с включённым feature gate MemoryQoS.', en: 'kubelet with the MemoryQoS feature gate on.' },
      see: [`cat ${SCOPE}/memory.min`],
    },
  ],
  memHigh: [
    'limits.memory: 256Mi',
    'memory.high',
    '255012864',
    { ru: 'только с MemoryQoS: выше этой границы ядро замедляет группу; 128Mi + 0,9 × (256Mi − 128Mi)', en: 'MemoryQoS only: above it the kernel slows the group down; 128Mi + 0.9 × (256Mi − 128Mi)' },
    {
      src: 'Память: memory.current, memory.high, memory.max, memory.events',
      what: { ru: 'Файл `memory.high` задаёт мягкую границу: выше неё ядро начинает активно отбирать у группы память и замедлять её, но не убивает.', en: '`memory.high` sets a soft limit: above it the kernel starts reclaiming memory from the group and slows it down, but kills nothing.' },
      who: { ru: 'Kubelet с функцией MemoryQoS: запрос плюс доля memoryThrottlingFactor (по умолчанию 0,9) от разницы между лимитом и запросом, округлённо до страницы. Без MemoryQoS в файле max.', en: 'kubelet with MemoryQoS: the request plus memoryThrottlingFactor (0.9 by default) of the gap between limit and request, rounded down to a page. Without MemoryQoS the file says max.' },
      see: [`cat ${SCOPE}/memory.high`],
    },
  ],
};

export const text: Record<string, ItemText> = {
  h0: {
    label: { ru: 'В описании контейнера', en: 'In the container spec' },
    src: QOS,
    what: { ru: 'В описании контейнера в Kubernetes задают запросы (`requests`) и лимиты (`limits`). Запросы — это то, что планировщик резервирует для пода на узле, лимиты — граница, которую контейнер не может перейти. Kubelet переводит их в файлы контрольной группы контейнера: запрос процессора превращается в `cpu.weight`, лимит процессора — в `cpu.max`, лимит памяти — в `memory.max`. Формула перевода запроса в вес менялась: запрос `500m` в runc 1.4 и новее даёт вес 59, а в более старых версиях 20, поэтому на разных узлах числа в файле могут отличаться. Запрос памяти в файлах обычно не отражается, он используется только при планировании и при выборе, кого выселить при нехватке памяти на узле.', en: 'In Kubernetes a container spec sets requests (`requests`) and limits (`limits`). Requests are what the scheduler reserves for the pod on a node; limits are a boundary the container cannot cross. kubelet turns them into files of the container’s control group: the CPU request becomes `cpu.weight`, the CPU limit `cpu.max`, the memory limit `memory.max`. The formula for turning a request into a weight has changed: `500m` gives a weight of 59 in runc 1.4 and newer and 20 in older versions, so the number in the file may differ between nodes. The memory request usually shows up in no file; it is used only for scheduling and for choosing whom to evict when the node runs short of memory.' },
    who: { ru: 'Вы пишете их в описании пода; kubelet на узле переводит их в файлы.', en: 'You write them in the pod spec; kubelet on the node turns them into files.' },
    see: ['kubectl get pod <pod> -o jsonpath={.spec.containers[0].resources}'],
  },
  h1: { label: { ru: 'Файл или параметр', en: 'File or setting' }, cardOf: 'h0' },
  h2: { label: { ru: 'Значение в примере', en: 'Value in the example' }, cardOf: 'h0' },
  h3: { label: { ru: 'Что происходит', en: 'What happens' }, cardOf: 'h0' },
  qosG: {
    label: 'Guaranteed',
    sub: { ru: 'requests равны limits у каждого контейнера\nгруппа kubepods-pod<UID>.slice\noom_score_adj −997', en: 'requests equal limits in every container\ngroup kubepods-pod<UID>.slice\noom_score_adj −997' },
    src: QOS,
    what: { ru: 'По запросам и лимитам под получает класс качества обслуживания (QoS). Если у каждого контейнера запросы равны лимитам, класс `Guaranteed`; если запросы есть, но меньше лимитов или лимитов нет, — `Burstable`; если нет ни того ни другого, — `BestEffort`.', en: 'From its requests and limits a pod gets a quality of service (QoS) class. If every container’s requests equal its limits, the class is `Guaranteed`; if there are requests but they are below the limits or there are no limits, `Burstable`; if there are neither, `BestEffort`.' },
    who: { ru: 'Kubernetes вычисляет класс сам и записывает его в status.qosClass; задать класс руками нельзя.', en: 'Kubernetes computes the class itself and writes it to status.qosClass; you cannot set it by hand.' },
    see: ['kubectl get pod <pod> -o jsonpath={.status.qosClass}'],
  },
  qosB: {
    label: 'Burstable',
    sub: { ru: 'запросы есть, но не равны лимитам\nгруппа kubepods-burstable.slice\noom_score_adj от 2 до 999', en: 'some requests, not equal to limits\ngroup kubepods-burstable.slice\noom_score_adj from 2 to 999' },
    cardOf: 'qosG',
  },
  qosE: {
    label: 'BestEffort',
    sub: { ru: 'ни запросов, ни лимитов\nгруппа kubepods-besteffort.slice\noom_score_adj 1000', en: 'no requests and no limits\ngroup kubepods-besteffort.slice\noom_score_adj 1000' },
    cardOf: 'qosG',
  },
  formula: {
    label: { ru: 'Как 500m превращается в cpu.weight', en: 'How 500m becomes cpu.weight' },
    sub: { ru: 'shares = 500 × 1024 / 1000 = 512;  l = log2(512) = 9\nruntime ≥ 1.4: weight = ⌈10^((l² + 125·l) / 612 − 7/34)⌉ = ⌈58,2⌉ = 59\nстарые runc и crun: weight = 1 + (512 − 2) × 9999 / 262142 = 20', en: 'shares = 500 × 1024 / 1000 = 512;  l = log2(512) = 9\nruntime ≥ 1.4: weight = ⌈10^((l² + 125·l) / 612 − 7/34)⌉ = ⌈58.2⌉ = 59\nolder runc and crun: weight = 1 + (512 − 2) × 9999 / 262142 = 20' },
    what: { ru: 'Kubelet считает процессор в условных долях первой версии cgroup (shares): одно ядро равно 1024 долям. Во второй версии вместо долей вес от 1 до 10000. Runc 1.4 и crun 1.23 переводят доли в вес по кривой, на которой целое ядро даёт вес 100, как у процесса без лимитов, а половина ядра даёт 59. Старые версии переводили линейно, и целое ядро получало вес 39, а половина ядра 20.', en: 'kubelet counts CPU in cgroup v1 shares: one core is 1024 shares. Version 2 has a weight from 1 to 10000 instead. runc 1.4 and crun 1.23 convert shares to weight along a curve on which a whole core gives 100, the same as an unlimited process, and half a core gives 59. Older versions converted linearly, so a whole core got 39 and half a core 20.' },
    who: { ru: 'Kubelet считает shares, а runc или crun переводят их в cpu.weight; в учебной машине стоит runc 1.4.4.', en: 'kubelet computes shares, and runc or crun convert them into cpu.weight; the lab machine has runc 1.4.4.' },
    see: [`cat ${SCOPE}/cpu.weight`, 'runc --version'],
  },
};

/** What memory.min and memory.high hold by default, without the MemoryQoS feature gate (alpha, off by default). */
const NO_QOS: Record<string, [string, Bi]> = {
  memMin: ['0', { ru: 'без MemoryQoS kubelet файл не трогает, и защиты памяти нет', en: 'without MemoryQoS kubelet leaves the file alone, and no memory is protected' }],
  memHigh: ['max', { ru: 'без MemoryQoS мягкой границы нет, действует только memory.max', en: 'without MemoryQoS there is no soft limit; only memory.max applies' }],
};

for (const [row, [c0, c1, c2, c3, card]] of Object.entries(ROW)) {
  text[`${row}.0`] = { label: c0, ...card };
  text[`${row}.1`] = { label: c1, cardOf: `${row}.0` };
  const plain = NO_QOS[row];
  text[`${row}.2`] = { label: plain ? plain[0] : c2, cardOf: `${row}.0` };
  text[`${row}.3`] = { label: plain ? plain[1] : c3, cardOf: `${row}.0` };
  if (plain) {
    text[`${row}.2q`] = { label: c2, cardOf: `${row}.0` };
    text[`${row}.3q`] = { label: c3, cardOf: `${row}.0` };
  }
}
