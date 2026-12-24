// Module 2, lesson 2 «Пресеты, ресурсы и типы экземпляров». resourcesPreset
// `<series>.<size>` (cozy-lib _resourcepresets.tpl: series t1 1:0.5, c1 1:1,
// s1 1:2, u1 1:4, m1 1:8; sizes nano 250m … 4xlarge 32) and explicit
// `resources`, which override the preset key by key (mergeOverwrite in
// cozy-lib.resources.defaultingSanitize, _resources.tpl:175-215); requests are
// a tenth of the CPU limit and equal to the memory limit (_resources.tpl,
// cpuAllocationRatio 10); the hooks of Postgres (preflight and locale-check
// pre-upgrade, init-job and collation-repair-start post-install/post-upgrade)
// each need a whole CPU of limits and run one at a time (_postgresjobs.tpl,
// transcript 10);
// KubeVirt instance types of VMInstance are another table with the same names
// (kubevirt-instancetypes: u1.small = 1 vCPU, 2Gi). Outputs: transcripts 03,
// 08 and 10.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, c1Link, callout, figure, mcq, options, quiz, S, src, summary, text } from '../m1/shared';

export const PRESETS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-preset-s1',
    bi('Базе отчётов нужно больше памяти, чем процессора, и команда выбирает для неё `resourcesPreset: s1.small`. Что получит каждый экземпляр?', 'The reports database needs more memory than CPU, and the team picks `resourcesPreset: s1.small` for it. What does each instance get?'),
    options(
      [bi('Лимиты 1 процессор и 2 ГиБ, запросы 100m и 2 ГиБ', 'Limits of 1 CPU and 2 GiB, requests of 100m and 2 GiB'), bi('Серия s1 даёт на процессор 2 ГиБ памяти, размер small — один процессор. Запрос процессора платформа считает десятой частью лимита, а запрос памяти равен лимиту.', 'The s1 series gives 2 GiB of memory per CPU, and the small size is one CPU. The platform counts the CPU request as a tenth of the limit, and the memory request equals the limit.')],
      [bi('Лимиты 1 процессор и 512 МиБ', 'Limits of 1 CPU and 512 MiB'), bi('Это `t1.small`, потому что в серии t1 на процессор приходится половина гибибайта.', 'That is `t1.small`: the t1 series has half a gibibyte per CPU.')],
      [bi('Лимиты 1 процессор и 2 ГиБ, запросы равны лимитам', 'Limits of 1 CPU and 2 GiB, requests equal to the limits'), bi('Запрос процессора в десять раз меньше лимита, потому что платформа выделяет на виртуальный процессор десятую часть физического процессора.', 'The CPU request is ten times smaller than the limit, because the platform reserves a tenth of a physical CPU per virtual CPU.')],
    ),
    ['cozy.resources-preset'],
  ),
  mcq(
    'cozy.q.c1-preset-both',
    bi('В манифесте базы стоят и `resourcesPreset: t1.small`, и `resources: {cpu: "2", memory: 1Gi}`. Какие лимиты получит экземпляр?', 'A database manifest has both `resourcesPreset: t1.small` and `resources: {cpu: "2", memory: 1Gi}`. What limits does an instance get?'),
    options(
      [bi('2 процессора и 1 ГиБ, потому что явные ресурсы переопределяют пресет', '2 CPUs and 1 GiB, because explicit resources override the preset'), bi('Каждый ключ, заданный в `resources`, заменяет значение пресета. Здесь заданы оба ключа, `cpu` и `memory`, поэтому от пресета не остаётся ничего.', 'Each key set in `resources` replaces the preset’s value. Here both keys, `cpu` and `memory`, are set, so nothing of the preset is left.')],
      [bi('1 процессор и 512 МиБ, потому что пресет важнее', '1 CPU and 512 MiB, because the preset wins'), bi('Наоборот, пресет даёт значения только тем ключам, которых нет в `resources`.', 'The other way round: the preset supplies values only for the keys missing from `resources`.')],
      [bi('3 процессора и 1,5 ГиБ, потому что значения пресета и `resources` складываются', '3 CPUs and 1.5 GiB, because the preset values and `resources` add up'), bi('Значения не складываются, потому что каждый ключ, заданный в `resources`, заменяет значение пресета.', 'The values do not add up, because each key set in `resources` replaces the preset’s value.')],
    ),
    ['cozy.resources-preset'],
  ),
  mcq(
    'cozy.q.c1-preset-headroom',
    bi('В квоте тенанта осталось в точности столько лимитов процессора, сколько займут два экземпляра базы `orders` после смены пресета с `t1.micro` на `t1.small`, то есть ещё 1\u00a0процессор. В заказе базы описаны пользователи. На каком шаге остановится обновление?', 'The tenant’s quota has exactly as much CPU limit left as two instances of the `orders` database will take after changing the preset from `t1.micro` to `t1.small`, that is, one more CPU. The database’s order describes users. At which step will the upgrade stop?'),
    options(
      [bi('На задании проверки сортировки строк после того, как выросли экземпляры', 'At the collation repair job, after the instances have grown'), bi('До обновления свободен целый процессор, и preflight в него помещается. Затем выросшие экземпляры занимают весь остаток, а заданию `collation-repair-start` после обновления нужен ещё процессор. Так на эталонной платформе остановилось обновление, которому квоты хватало только на экземпляры, поэтому оставляйте в квоте запас хотя бы в один процессор.', 'Before the upgrade a whole CPU is free, and preflight fits into it. Then the grown instances take everything that is left, while the `collation-repair-start` job after the upgrade needs one more CPU. That is how an upgrade whose quota held only the instances stopped on the reference platform, so keep at least one CPU of headroom in the quota.')],
      [bi('На задании preflight, ещё до того, как экземпляры начнут расти', 'At the preflight job, before the instances start to grow'), bi('До обновления экземпляры ещё на `t1.micro`, и свободен целый процессор: заданию preflight его хватает.', 'Before the upgrade the instances are still on `t1.micro`, and a whole CPU is free: that is enough for the preflight job.')],
      [bi('Нигде, потому что квоты хватает в точности и обновление дойдёт до конца', 'Nowhere: the quota is exactly enough, and the upgrade finishes'), bi('Квоты хватает на выросшие экземпляры, но не на задание, которое запускается после них.', 'The quota is enough for the grown instances but not for the job that runs after them.')],
      [bi('Ни на каком, потому что квота проверяет новые заказы, а не обновления', 'At none: the quota checks new orders, not upgrades'), bi('Квота проверяет каждый новый под, и обновление тоже создаёт поды: задания и пересозданные экземпляры.', 'The quota checks every new pod, and an upgrade creates pods too: jobs and recreated instances.')],
    ),
    ['cozy.resources-preset', 'cozy.upgrade-hooks', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.c1-instancetype',
    bi('Для машины `billing` в VMInstance указали `instanceType: u1.small`. Сколько памяти получит гостевая система?', 'The VMInstance of the `billing` machine says `instanceType: u1.small`. How much memory does the guest system get?'),
    options(
      [bi('2 ГиБ', '2 GiB'), bi('Тип экземпляра машины берётся из таблицы KubeVirt, где `u1.small` — один процессор и 2 ГиБ, хотя пресет приложений с тем же именем даёт 4 ГиБ.', 'A machine’s instance type comes from the KubeVirt table, where `u1.small` is one CPU and 2 GiB, although the application preset with the same name gives 4 GiB.')],
      [bi('4 ГиБ, как у пресета `u1.small`', '4 GiB, as the `u1.small` preset has'), bi('Это пресет приложений из cozy-lib. Машины пользуются другой таблицей, таблицей типов экземпляров KubeVirt.', 'That is the application preset of cozy-lib. Machines use another table, the KubeVirt instance types.')],
      [bi('Столько, сколько осталось в квоте тенанта', 'As much as is left in the tenant’s quota'), bi('Квота только ограничивает заказ, а размер машины задаёт тип экземпляра.', 'The quota only limits the order, while the instance type sets the machine’s size.')],
    ),
    ['cozy.instance-type', 'cozy.resources-preset'],
  ),
];

const PRESETS = `t1 — Tiny       (1:0.5) e.g. t1.small = 1 CPU / 512Mi
c1 — Compute    (1:1)   e.g. c1.small = 1 CPU / 1Gi
s1 — Standard   (1:2)   e.g. s1.small = 1 CPU / 2Gi
u1 — Universal  (1:4)   e.g. u1.small = 1 CPU / 4Gi
m1 — Memory     (1:8)   e.g. m1.small = 1 CPU / 8Gi

Sizes (CPU): nano 250m, micro 500m, small 1, medium 2, large 4,
             xlarge 8, 2xlarge 16, 4xlarge 32.`;
/** The same table with Russian words around the cozy-lib names (personas C1 round 2). */
const PRESETS_RU = PRESETS.replace(/ e\.g\. /g, ' например ').replace('Sizes (CPU):', 'Размеры (процессоры):').replace('             xlarge', '                      xlarge');

const WORKLOADS = `$ kubectl get workloads -n tenant-academy
NAME                    KIND       TYPE       CPU   MEMORY      OPERATIONAL
pod-postgres-orders-1   postgres   postgres   50m   268435456   true
pod-postgres-orders-2   postgres   postgres   50m   268435456   true

$ kubectl get resourcequota -n tenant-academy tenant-quota
NAME           REQUEST                                                                                       LIMIT
tenant-quota   requests.cpu: 100m/800m, requests.memory: 536870912/17179869184, requests.storage: 4Gi/60Gi   limits.cpu: 1/8, limits.memory: 512Mi/16Gi`;

/** goldens/1.8.0 transcript 10, lines 71-76: the HelmRelease events after teama gave one CPU back, newest last. */
const STOPS = `$ kubectl get events -n tenant-academy --field-selector involvedObject.kind=HelmRelease,involvedObject.name=postgres-orders --sort-by=.lastTimestamp
LAST SEEN   TYPE      REASON             OBJECT                        MESSAGE
28m         Normal    InstallSucceeded   helmrelease/postgres-orders   Helm install succeeded for release tenant-academy/postgres-orders.v1 with chart postgres@0.0.0+746fab0ad290
11m         Warning   UpgradeFailed      helmrelease/postgres-orders   Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']...
6m17s       Warning   UpgradeFailed      helmrelease/postgres-orders   Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: post-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-collation-repair-start status: 'Failed']...
46s         Warning   UpgradeFailed      helmrelease/postgres-orders   Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']...`;

const PREFLIGHT = `$ kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight --sort-by=.lastTimestamp | tail -1
27s   Warning   FailedCreate   job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`;

export const presets: Lesson = {
  id: `${BLOCK}.presets-resources`,
  block: BLOCK,
  title: bi('Пресеты, ресурсы и типы экземпляров', 'Presets, resources and instance types'),
  summary: bi(
    'Размер экземпляра приложения задают пресетом `resourcesPreset` вида `<серия>.<размер>` или явными `resources`, которые переопределяют его по ключам. Каждый экземпляр получает эти значения как лимиты, запрос процессора равен десятой части лимита, а запрос памяти равен лимиту, и в квоту тенанта идут лимиты всех экземпляров вместе с заданиями обновления. Размер машины задаёт тип экземпляра KubeVirt, у которого свои значения при тех же именах.',
    'An application instance’s size is set with the `resourcesPreset` preset of the form `<series>.<size>` or with explicit `resources`, which override it key by key. Each instance gets these values as limits, the CPU request is a tenth of the limit and the memory request equals the limit, and the limits of all instances, together with the upgrade jobs, count against the tenant’s quota. A machine’s size is set by a KubeVirt instance type, which has its own values under the same names.',
  ),
  introduces: ['cozy.resources-preset', 'cozy.upgrade-hooks'],
  uses: ['cozy.tenant-quota', 'cozy.instance-type', 'cozy.vminstance', 'k8s.resources', 'k8s.pod'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.resources, S.presets, S.resourcesTpl, S.postgresHooks, S.instancetypes, S.vmInstanceChart]),
  sections: [
    text(
      'hook',
      'Отчёты, которые строит база `reports`, стали медленными, и команда решила дать ей больше памяти. В манифесте для этого два поля, `resourcesPreset` и `resources`, а квота тенанта уже наполовину занята. Этот урок объясняет, что делает каждое поле, сколько процессора и памяти получит экземпляр, сколько это займёт в квоте и почему обновлению нужен запас сверх того.',
      'The reports built by the `reports` database have become slow, and the team decided to give it more memory. A manifest has two fields for that, `resourcesPreset` and `resources`, and the tenant’s quota is already half used. This lesson explains what each field does, how much CPU and memory an instance gets, how much of the quota it takes and why an upgrade needs headroom beyond that.',
      'hook',
    ),
    text(
      'preset',
      'Чтобы не подбирать процессор и память для каждой базы вручную, Cozystack предлагает заранее заданные размеры, как облака предлагают типы виртуальных машин. Такой размер называется [[cozy.resources-preset|пресетом]] и записывается в поле `resourcesPreset` как `<серия>.<размер>`. Серия задаёт, сколько памяти приходится на один процессор, а размер задаёт число процессоров. Так эта таблица записана в библиотеке чартов cozy-lib:',
      'So that nobody has to pick CPU and memory for each database by hand, Cozystack offers predefined sizes, the way clouds offer virtual machine types. Such a size is called a [[cozy.resources-preset|preset]] and is written in the `resourcesPreset` field as `<series>.<size>`. The series sets how much memory goes with one CPU, and the size sets the number of CPUs. This is how the table is written in the chart library cozy-lib:',
    ),
    figure('presets', PRESETS_RU, PRESETS),
    text(
      'limits',
      'Значения пресета становятся лимитами каждого контейнера экземпляра. Запросы чарт считает сам: запрос памяти равен лимиту, а запрос процессора составляет десятую часть лимита, потому что платформа по умолчанию выделяет на виртуальный процессор десятую часть физического процессора. У Postgres пресет по умолчанию `t1.micro`, то есть 500m процессора и 256 МиБ, и для двух экземпляров базы `orders` это видно и в объектах Workload, где показаны запросы, и в квоте тенанта, где лимиты двух экземпляров складываются в один процессор:',
      'The preset’s values become the limits of each container of an instance. The chart computes the requests itself: the memory request equals the limit, and the CPU request is a tenth of the limit, because by default the platform reserves a tenth of a physical CPU per virtual CPU. The default preset of Postgres is `t1.micro`, that is 500m of CPU and 256 MiB, and for the two instances of the `orders` database this shows both in the Workload objects, which list the requests, and in the tenant’s quota, where the limits of the two instances add up to one CPU:',
    ),
    figure('workloads', WORKLOADS),
    quiz('check-s1', 'cozy.q.c1-preset-s1'),
    text(
      'resources',
      'Если ни один пресет не подходит, размер задают явно, полем `resources` с ключами `cpu` и `memory`. Ключи, заданные в `resources`, переопределяют значения пресета, а незаданные чарт по-прежнему берёт из `resourcesPreset`: если указать только `memory: 4Gi`, процессор придёт из пресета. Запросы чарт считает по тем же правилам. Например, у базы с `resources: {cpu: "4", memory: 8Gi}` из [урока о квотах](' + c1Link('quota-refusals') + ') под просил лимиты 4 процессора и 8 ГиБ, а запросы 400m и 8 ГиБ.',
      'If no preset fits, the size is set explicitly with the `resources` field and its keys `cpu` and `memory`. The keys set in `resources` override the preset’s values, while the chart still takes the missing ones from `resourcesPreset`: if you set only `memory: 4Gi`, the CPU comes from the preset. The chart computes the requests by the same rules. For example, the database with `resources: {cpu: "4", memory: 8Gi}` from [the quota lesson](' + c1Link('quota-refusals') + ') had a pod asking for limits of 4 CPUs and 8 GiB and requests of 400m and 8 GiB.',
    ),
    quiz('check-both', 'cozy.q.c1-preset-both'),
    text(
      'hooks',
      'В квоту идут не только экземпляры. При каждом обновлении чарт Postgres запускает [[cozy.upgrade-hooks|задания обновления]], то есть задания, которые Helm запускает до и после обновления (их называют хуками Helm). Перед обновлением задание preflight проверяет, можно ли его делать; оно есть у базы, в заказе которой описаны пользователи или базы данных, как у `orders`. У базы, которая ещё работает на старом образе Debian bullseye, перед обновлением выполняется и проверка локали: она ищет в базе объекты, которые зависят от правил сортировки строк. У базы, заказанной на версии 1.8.0, такой проверки нет. После обновления задание начальной настройки `init-job` приводит пользователей и права к описанию, а задание проверки сортировки строк (collation repair) смотрит, не нужно ли перестроить индексы. Задания выполняются по одному, и каждому нужен целый процессор лимитов сверх того, что занимают экземпляры. На эталонной платформе обновление пресета базы `orders` остановилось как раз здесь, когда в квоте осталось меньше процессора, чем просило задание:',
      'Instances are not the only thing the quota counts. On every upgrade the Postgres chart runs [[cozy.upgrade-hooks|upgrade jobs]], the jobs Helm runs before and after an upgrade (they are called Helm hooks). Before the upgrade the preflight job checks whether it can be done; it exists for a database whose order describes users or databases, as the order of `orders` does. For a database still running on the old Debian bullseye image a locale check also runs before the upgrade: it looks for objects in the database that depend on collation rules. A database ordered on version 1.8.0 has no such check. After the upgrade the setup job `init-job` brings the users and permissions in line with the description, and the collation repair job checks whether indexes need rebuilding. The jobs run one at a time, and each needs a whole CPU of limits on top of what the instances take. On the reference platform the preset upgrade of the `orders` database stopped right here, when the quota had less CPU left than the job asked for:',
    ),
    figure('preflight', PREFLIGHT),
    text(
      'hooks-after',
      'Затем суперадминистратор academy забрал один процессор из квоты дочернего тенанта teama обратно в academy, и задание preflight прошло. Обновление всё равно не закончилось: экземпляры перешли на новый пресет и заняли освободившийся процессор, и теперь места не хватило уже заданию после обновления, `collation-repair-start`. Следующая попытка снова остановилась на preflight, потому что выросшие экземпляры заняли место и для него. События HelmRelease показывают эти остановки по порядку, самая свежая внизу:',
      'Then a super-admin of academy took one CPU back from the quota of the child tenant teama, and the preflight job went through. The upgrade still did not finish: the instances moved to the new preset and took the freed CPU, and now there was no room for the job after the upgrade, `collation-repair-start`. The next attempt stopped at preflight again, because the grown instances had taken its room too. The HelmRelease events show these stops in order, the newest at the bottom:',
    ),
    figure('stops', STOPS),
    callout(
      'headroom',
      'note',
      ['Запас в квоте', 'Headroom in the quota'],
      'Перед тем как увеличить пресет, сложите новые лимиты всех экземпляров и прибавьте один процессор на задание обновления. Если сумма не помещается в остаток квоты, освободите место или заранее попросите увеличить квоту тех, кто ею распоряжается (для academy это платформенная команда), а не тогда, когда обновление уже остановилось.',
      'Before raising a preset, add up the new limits of all instances and add one CPU for an upgrade job. If the sum does not fit in what is left of the quota, free some room or ask those who manage the quota (for academy, the platform team) to raise it in advance, not when the upgrade has already stopped.',
    ),
    quiz('check-headroom', 'cozy.q.c1-preset-headroom'),
    text(
      'instancetype',
      'У виртуальных машин своя таблица размеров. Поле `instanceType` приложения VMInstance выбирает [[cozy.instance-type|тип экземпляра]] KubeVirt ([урок о машинах курса «Основы Cozystack»](' + c0Link('vm-instance') + ')), а у этих типов те же имена серий, но другие значения: `u1.small` у машины означает один процессор и 2 ГиБ памяти, а пресет приложений с тем же именем даёт 4 ГиБ. Лимит процессора пода `virt-launcher` такой машины на эталонной платформе равнялся одному процессору, и в квоту тенанта он шёл так же, как лимит экземпляра базы.',
      'Virtual machines have their own size table. The `instanceType` field of a VMInstance application picks a KubeVirt [[cozy.instance-type|instance type]] ([the Cozystack Fundamentals lesson on machines](' + c0Link('vm-instance') + ')), and these types have the same series names but other values: `u1.small` for a machine means one CPU and 2 GiB of memory, while the application preset with the same name gives 4 GiB. On the reference platform the CPU limit of such a machine’s `virt-launcher` pod was one CPU, and it counted against the tenant’s quota just like a database instance’s limit.',
    ),
    quiz('check-instancetype', 'cozy.q.c1-instancetype'),
    summary(
      'Пресет `resourcesPreset` задаёт размер экземпляра как `<серия>.<размер>`: серия задаёт память на процессор, размер задаёт число процессоров. Явные `resources` переопределяют пресет по ключам: заданные `cpu` и `memory` берутся из них, а незаданные из пресета. Значения становятся лимитами, запрос процессора равен десятой части лимита, запрос памяти равен лимиту. В квоту идут лимиты всех экземпляров и задания обновления, каждому из которых нужен процессор, поэтому оставляйте в квоте запас. Машины выбирают размер по типу экземпляра KubeVirt, у которого другие значения при тех же именах.',
      'The `resourcesPreset` preset sets an instance’s size as `<series>.<size>`: the series sets the memory per CPU, the size sets the number of CPUs. Explicit `resources` override the preset key by key: the `cpu` and `memory` set there come from them, and the missing ones from the preset. The values become limits, the CPU request is a tenth of the limit, the memory request equals the limit. The quota counts the limits of all instances and the upgrade jobs, each of which needs a CPU, so keep headroom. Machines take their size from a KubeVirt instance type, which has other values under the same names.',
    ),
  ],
};
