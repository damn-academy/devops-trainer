// Module 8, lesson 1 «Чем заняты узлы». Ratios: packages/core/platform/
// values.yaml:942–945 and packages/library/cozy-lib/templates/
// _resources.tpl:1–9, 63–70 (sanitize: requests equal limits except CPU,
// whose request is the limit divided by the ratio, rounded up to a milli-CPU).
// Node figures: golden live-2026-12-17/claim2-vm-memory-growth.txt:158–162
// (two-node stand cz180). The migration pod: golden
// stand-luks-2026-12-24/05-drain-quota-migration.txt:133, :186, :206.
// N-1: packages/system/monitoring-agents/alerts/kubernetes-resources.yaml
// (KubeMemoryOvercommit, KubeCPUOvercommit). Scheduling by requests: the
// Kubernetes documentation. The panels «% Actual CPU Usage» of
// dashboards/main/capacity-planning.json and «Storage Pools», «Space Usage» of
// dashboards/storage/linstor.json; the class replicated places three copies
// (autoPlace "3", docs v1.8 install/cozystack/platform.md:437–462). The N-1
// sum is necessary, not sufficient: every pod has to fit on one node (the
// scheduler places whole pods), and pods on local volumes do not move.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const NODE_LOAD_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m8-load-limits',
    bi('На узле сумма лимитов памяти подов — 8616% его ёмкости, а запросов — 71%. Поместится ли на узел ещё один под, который просит 2\u00a0ГиБ памяти?', 'On a node the sum of pod memory limits is 8616% of its capacity, and of requests 71%. Will one more pod asking 2 GiB of memory fit on the node?'),
    options(
      [bi('Поместится, если 2\u00a0ГиБ укладываются в оставшиеся 29% по запросам', 'It fits if 2 GiB fit into the remaining 29% by requests'), bi('Скедулер сравнивает с ёмкостью узла только запросы. Лимиты он не учитывает, поэтому их сумма может быть любой.', 'The scheduler compares only requests with the node’s capacity. It ignores limits, so their sum can be anything.')],
      [bi('Не поместится, потому что лимиты уже в 86\u00a0раз больше узла', 'It does not fit, since the limits are already 86 times the node’s capacity'), bi('Лимиты ограничивают каждый контейнер в отдельности, но места на узле не занимают.', 'Limits cap each container on its own, but take no room on the node.')],
      [bi('Поместится всегда, потому что память узлов на платформе перепродаётся', 'It always fits, because the nodes’ memory is overcommitted on the platform'), bi('Память платформа не перепродаёт: запрос памяти равен лимиту, и скедулер не поставит под, если его запрос не помещается.', 'The platform does not overcommit memory: a memory request equals its limit, and the scheduler does not place a pod whose request does not fit.')],
    ),
    ['cozy.node-allocation'],
  ),
  mcq(
    'cozy.q.c2-m8-load-ratio',
    bi('Клиент заказал машину `u1.xlarge` с четырьмя процессорами и 16\u00a0ГиБ памяти. Сколько она резервирует на узле по запросам?', 'A customer ordered a `u1.xlarge` machine with four CPUs and 16 GiB of memory. How much does it reserve on a node by requests?'),
    options(
      [bi('400m процессора и все 16\u00a0ГиБ памяти', '400m of CPU and all 16 GiB of memory'), bi('Запрос процессора в 10\u00a0раз меньше лимита по `cpuAllocationRatio: 10`, а запрос памяти равен лимиту по `memoryAllocationRatio: 1`. Поэтому процессор узлов перепродаётся, а память нет.', 'The CPU request is ten times smaller than the limit by `cpuAllocationRatio: 10`, and the memory request equals the limit by `memoryAllocationRatio: 1`. That is why the nodes’ CPU is overcommitted and memory is not.')],
      [bi('4\u00a0процессора и 16\u00a0ГиБ памяти, столько же, сколько заказано', '4 CPUs and 16 GiB of memory, as much as ordered'), bi('Так было бы без коэффициентов, а платформа делит запрос процессора на `cpuAllocationRatio`.', 'That would be true without the ratios, but the platform divides the CPU request by `cpuAllocationRatio`.')],
      [bi('400m процессора и 1,6\u00a0ГиБ памяти', '400m of CPU and 1.6 GiB of memory'), bi('Коэффициент памяти равен единице, поэтому запрос памяти не уменьшается.', 'The memory ratio is one, so the memory request is not reduced.')],
    ),
    ['cozy.allocation-ratio', 'cozy.node-allocation'],
  ),
  mcq(
    'cozy.q.c2-m8-load-n1',
    bi('Шесть одинаковых узлов по 120\u00a0ГиБ, и запросы памяти всех подов в сумме — 640\u00a0ГиБ. Что случится, когда администратор освободит один узел для обслуживания?', 'Six identical nodes of 120 GiB, and the memory requests of all pods sum to 640 GiB. What happens when the platform administrator frees one node for maintenance?'),
    options(
      [bi('Часть подов не поместится на пять оставшихся узлов', 'Some pods do not fit onto the five remaining nodes'), bi('Пять узлов дают 600\u00a0ГиБ, а подам нужно 640. Запас на один узел исчерпан, и правило `KubeMemoryOvercommit` уже должно было сработать.', 'Five nodes give 600 GiB, while the pods need 640. The N-1 headroom is used up, and the `KubeMemoryOvercommit` rule should already be firing.')],
      [bi('Поды переедут, потому что запросами занято меньше 720\u00a0ГиБ', 'The pods move, because requests take less than 720 GiB'), bi('720\u00a0ГиБ — ёмкость всех шести узлов, а при обслуживании работают пять.', '720 GiB is the capacity of all six nodes, while during maintenance five are running.')],
      [bi('Поды переедут, а память узлов сожмётся', 'The pods move, and the nodes’ memory gets compressed'), bi('Запрос памяти пода резервируется целиком, и скедулер не ставит под на узел, где его запрос не помещается.', 'A pod’s memory request is reserved in full, and the scheduler does not place a pod on a node where its request does not fit.')],
    ),
    ['cozy.n-minus-one'],
  ),
  mcq(
    'cozy.q.c2-m8-load-quota',
    bi('У Nordline квота памяти 64\u00a0ГиБ, и она занята четырьмя машинами `u1.xlarge` по 16\u00a0ГиБ. Что будет, когда освободят узел с одной из них?', 'Nordline has a memory quota of 64 GiB, taken by four `u1.xlarge` machines of 16 GiB. What happens when the node with one of them is freed?'),
    options(
      [bi('Миграция этой машины останется в Pending, пока в квоте не найдётся места на её второй под', 'The machine’s migration stays Pending until the quota has room for its second pod'), bi('Под назначения просит столько же, сколько исходный, и оба работают одновременно. В заполненной квоте места для него нет.', 'The target pod asks as much as the source pod, and both run at once. A full quota has no room for it.')],
      [bi('Машина переедет без задержки, потому что квота тенанта считает машины, а не их поды virt-launcher', 'The machine moves without delay, because the tenant quota counts machines, not their virt-launcher pods'), bi('Квота считает поды, а во время переноса подов у машины два.', 'The quota counts pods, and during a move the machine has two of them.')],
      [bi('Машина переедет, если на узлах есть свободная память', 'The machine moves if the nodes have free memory'), bi('Свободная память узлов нужна, но квота тенанта проверяется раньше скедулера.', 'Free node memory is needed, but the tenant quota is checked before the scheduler.')],
    ),
    ['cozy.migration-headroom'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-load-requests',
    bi('Узел отдаёт подам 16\u00a0процессоров, поды на нём заказали 14, а потребляют 5. Новый под запрашивает 3\u00a0процессора с лимитом 8. Встанет ли он на этот узел?', 'A node gives its pods 16 CPUs, the pods on it requested 14 and use 5. A new pod requests 3 CPUs with a limit of 8. Will it land on this node?'),
    options(
      [bi('Не встанет, потому что 14 и 3 вместе больше 16', 'It will not, because 14 and 3 together are more than 16'), bi('Скедулер складывает запросы подов с запросом нового и сравнивает сумму с allocatable узла, а потребление не смотрит.', 'The scheduler adds the pods’ requests to the new one’s request and compares the sum with the node’s allocatable, without looking at usage.')],
      [bi('Встанет, потому что потребляется всего 5 из 16', 'It will, because only 5 of 16 are used'), bi('Потребление показывают графики, а скедулер решает по запросам.', 'Usage shows on the graphs, while the scheduler decides by requests.')],
      [bi('Не встанет, потому что лимит 8 больше свободных 2', 'It will not, because the limit of 8 is more than the 2 free'), bi('Вывод верный, но лимиты скедулер не учитывает вовсе, и решает здесь сумма запросов.', 'The conclusion is right, but the scheduler ignores limits altogether, and the sum of requests decides here.')],
      [bi('Встанет, если поды узла потребляют меньше своих лимитов', 'It will, if the node’s pods use less than their limits'), bi('Ни лимиты, ни потребление не меняют того, сколько узла уже зарезервировано запросами.', 'Neither limits nor usage change how much of the node the requests already reserve.')],
    ),
    ['cozy.node-allocation', 'k8s.scheduler'],
  ),
];

/** packages/core/platform/values.yaml:941–945 of v1.8.0. */
const RATIOS = `# Resource allocation ratios
resources:
  cpuAllocationRatio: 10
  memoryAllocationRatio: 1
  ephemeralStorageAllocationRatio: 40`;

/** live-2026-12-17/claim2-vm-memory-growth.txt: requests and limits of two nodes. */
const NODES = `$ kubectl describe nodes | grep -E '^Name:|  memory  '
Name:               vm-instance-cz1
  memory                         12468Mi (71%)     1494490Mi (8616%)
Name:               vm-instance-cz2
  memory                         8608Mi (82%)     1356958208Ki (12688%)`;

/** stand-luks-2026-12-24/05: the quota of one machine, then of the same machine during its migration. */
const MIGRATION = `$ kubectl get resourcequota -n tenant-academy
tenant-quota   requests.cpu: 100m/400m, requests.memory: 2316Mi/4294967296, requests.storage: 1073741824/20Gi   limits.cpu: 1/4, limits.memory: 2316Mi/4Gi   9m10s
# the quota raised to 6Gi, the migration under way: two virt-launcher pods
$ kubectl get resourcequota -n tenant-academy
tenant-quota   requests.cpu: 200m/400m, requests.memory: 4632Mi/6442450944, requests.storage: 1073741824/20Gi   limits.cpu: 2/4, limits.memory: 4632Mi/6Gi   9m32s`;

export const nodeLoad: Lesson = {
  id: `${BLOCK}.node-load`,
  block: BLOCK,
  title: bi('Чем заняты узлы', 'What takes up room on the nodes'),
  summary: bi(
    'Скедулер ставит поды по запросам, а не по лимитам, и платформа делает запрос процессора в 10\u00a0раз меньше лимита, а запрос памяти равным лимиту. Урок показывает, как из этого читать занятость узлов, почему процессор перепродаётся, а память нет, и почему у узлов нужен запас на один узел, а у квоты клиента — место под миграцию.',
    'The scheduler places pods by requests, not by limits, and the platform makes the CPU request ten times smaller than the limit and the memory request equal to the limit. The lesson shows how to read the nodes’ load from this, why CPU is overcommitted and memory is not, and why the nodes need N-1 headroom and a customer’s quota needs room for a migration.',
  ),
  introduces: ['cozy.node-allocation', 'cozy.n-minus-one', 'cozy.migration-headroom'],
  uses: ['cozy.allocation-ratio', 'cozy.tenant-quota', 'cozy.live-migration', 'cozy.virt-launcher', 'cozy.infra-dashboards', 'k8s.resources', 'k8s.scheduler', 'k8s.node', 'k8s.drain'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.platformValues, HEALTH.resourcesTpl, HEALTH.k8sResources, HEALTH.allocatable, HEALTH.kubevirtMigration]),
  sections: [
    text(
      'hook',
      'Платформенная команда, которую спрашивают, хватит ли места новому клиенту, обычно смотрит на графики загрузки процессора и памяти и видит, что узлы загружены наполовину. Но новый под может не встать и на полупустой узел, потому что скедулер смотрит не на то, сколько поды потребляют, а на то, сколько они заказали. Чтобы отвечать на вопрос о месте, нужно читать узлы так же, как их читает скедулер. К концу модуля вы будете переводить заявку клиента в запросы ресурсов и решать, поместится ли она на платформе, когда один узел освобождён; это проверят симулятор и тест модуля.',
      'A platform team asked whether there is room for a new customer usually looks at the CPU and memory usage graphs and sees the nodes half loaded. Yet a new pod may fail to land even on a half-empty node, because the scheduler looks not at what pods consume but at what they ordered. To answer the question about room, you need to read the nodes the way the scheduler reads them. By the end of the module you will turn a customer’s request into resource requests and decide whether it fits on the platform while one node is drained; the simulator and the module quiz check this.',
      'hook',
    ),
    text(
      'requests',
      'У каждого контейнера есть запрос и лимит. Лимит — это потолок, выше которого контейнеру не дадут процессора, а при превышении памяти его завершат. Запрос — это доля узла, которую скедулер резервирует за подом. Под встаёт только на узел, где сумма запросов вместе с ним не превышает того, что узел отдаёт подам (allocatable). Лимиты скедулер не учитывает вовсе, и [[cozy.node-allocation|занятость узла по запросам]] — единственное, что решает, поместится ли новый под.',
      'Every container has a request and a limit. The limit is a ceiling above which the container gets no more CPU, and when it exceeds its memory limit it is terminated. The request is the share of the node that the scheduler reserves for the pod. A pod lands only on a node where the sum of requests including it does not exceed what the node gives to pods (allocatable). The scheduler ignores limits completely, and [[cozy.node-allocation|node allocation by requests]] is the only thing that decides whether a new pod fits.',
    ),
    quiz('check-requests', 'cozy.q.c2-load-requests'),
    text(
      'ratios',
      'Ресурсы приложений и машин клиентов задают лимит, а запрос из него получает платформа. В курсе вы уже встречали [[cozy.allocation-ratio|коэффициент распределения]] в модуле о квотах: квота в 6\u00a0процессоров становится запросом в 600m. Те же коэффициенты лежат в значениях пакета платформы:',
      'The resources of customers’ applications and machines set a limit, and the platform derives the request from it. You have already met the [[cozy.allocation-ratio|allocation ratio]] in the module on quotas: a quota of 6 CPUs becomes a request of 600m. The same ratios live in the values of the platform package:',
    ),
    figure('ratios-out', RATIOS),
    text(
      'ratios-read',
      'Запрос процессора в 10\u00a0раз меньше лимита, а запрос памяти равен лимиту. Поэтому машина `u1.xlarge` с четырьмя процессорами резервирует на узле 400m процессора и все свои 16\u00a0ГиБ памяти. Процессор узлов перепродаётся в десять раз: клиенты могут заказать в сумме вдесятеро больше процессоров, чем есть, и это работает, пока они не нагружают машины одновременно. Поэтому по процессору смотрят не только запросы, но и фактическую загрузку узлов на графике «% Actual CPU Usage» панели `main/capacity-planning`: когда она подходит к ёмкости, машины клиентов замедляются задолго до того, как кончатся запросы. Память не перепродаётся, потому что её, в отличие от процессора, нельзя отнять у работающего процесса: процессор при нехватке ядро делит по времени, и машины замедляются, а когда на узле кончается память, ядро завершает процесс, и машина KubeVirt, у которой завершился под, останавливается. Поэтому память на платформе почти всегда кончается раньше процессора.',
      'The CPU request is ten times smaller than the limit, and the memory request equals the limit. So a `u1.xlarge` machine with four CPUs reserves 400m of CPU and all of its 16 GiB of memory on a node. The nodes’ CPU is overcommitted tenfold: customers can order ten times more CPUs in total than there are, and this works as long as they do not load their machines all at once. So for CPU the team watches not only requests but also the actual load of the nodes on the “% Actual CPU Usage” graph of the `main/capacity-planning` dashboard: when it nears the capacity, customers’ machines slow down long before the requests run out. Memory is not overcommitted because, unlike CPU, it cannot be taken back from a running process: when CPU is short the kernel shares it out in time and the machines slow down, while when a node runs out of memory the kernel kills a process, and a KubeVirt machine whose pod was killed stops. So on the platform memory almost always runs out before CPU.',
    ),
    quiz('check-ratio', 'cozy.q.c2-m8-load-ratio'),
    text(
      'nodes',
      'Занятость узлов по запросам и лимитам показывает `kubectl describe nodes`, а для всей платформы — панель `main/capacity-planning`. Вот строки памяти двух узлов платформы Cozystack 1.8.0, где работали машины клиентов:',
      'The load of nodes by requests and limits is shown by `kubectl describe nodes`, and for the whole platform by the `main/capacity-planning` dashboard. Here are the memory lines of two nodes of a Cozystack 1.8.0 platform where customers’ machines ran:',
    ),
    figure('nodes-out', NODES),
    text(
      'nodes-read',
      'Первое число — сумма запросов и её доля от того, что узел отдаёт подам, второе — сумма лимитов. Лимиты памяти превышают ёмкость узла в 86 и в 127\u00a0раз, потому что некоторые служебные поды заказывают огромные лимиты, но на место на узле это не влияет. Место определяют запросы: на втором узле занято 82%, и машина, которой нужно больше оставшихся 18%, на него не встанет, хотя графики потребления могут показывать, что узел почти свободен.',
      'The first number is the sum of requests and its share of what the node gives to pods, the second is the sum of limits. Memory limits exceed the node’s capacity 86 and 127 times over because some system pods set huge limits, but that has no effect on room on the node. Requests decide it: on the second node 82% is taken, and a machine needing more than the remaining 18% will not land on it, even if the usage graphs show the node nearly free.',
    ),
    quiz('check-limits', 'cozy.q.c2-m8-load-limits'),
    text(
      'n1',
      'Узлы платформы иногда освобождают: администратор обновляет на них систему, меняет диск или узел выходит из строя. Тогда его поды должны поместиться на остальных узлах, и для одинаковых узлов это значит, что сумма запросов не должна превышать ёмкость всех узлов без одного. Это и есть [[cozy.n-minus-one|запас на один узел]]. Правила `KubeMemoryOvercommit` и `KubeCPUOvercommit` платформы сравнивают сумму запросов с ёмкостью узлов за вычетом самого большого и срабатывают, когда запас исчерпан. Сравнение сумм — необходимое условие, но не достаточное, и это упрощение стоит помнить. Скедулер ставит под целиком на один узел, поэтому самый большой под должен поместиться в свободную часть хотя бы одного из оставшихся узлов: машина `u1.2xlarge` на 32\u00a0ГиБ может не найти узла и при соблюдённой сумме. Поды с томами в классе `local` вообще не переезжают и вернутся только вместе со своим узлом, поэтому их из такого расчёта вычитают.',
      'The platform’s nodes are freed from time to time: the platform administrator updates their system, replaces a disk, or a node fails. Then its pods have to fit on the other nodes, and for nodes of the same size this means the sum of requests must not exceed the capacity of all nodes but one. This is the [[cozy.n-minus-one|N-1 headroom]]. The platform’s `KubeMemoryOvercommit` and `KubeCPUOvercommit` rules compare the sum of requests with the capacity of the nodes minus the largest one and fire when the room is used up. Comparing sums is a necessary condition but not a sufficient one, and this simplification is worth remembering. The scheduler places a whole pod on one node, so the largest pod has to fit into the free part of at least one of the remaining nodes: a `u1.2xlarge` machine of 32 GiB may find no node even when the sum holds. Pods with volumes in the `local` class do not move at all and come back only with their node, so they are left out of this sum.',
    ),
    quiz('check-n1', 'cozy.q.c2-m8-load-n1'),
    text(
      'headroom',
      'Тот же запас нужен в квоте каждого клиента с машинами. Когда узел освобождают, машины переезжают живой миграцией, и на время переезда у машины два пода virt-launcher. На платформе Cozystack 1.8.0 машина `u1.small` в тенанте с квотой 4\u00a0ГиБ не переехала, пока квоту не увеличили до 6\u00a0ГиБ:',
      'The same room is needed in the quota of every customer with machines. When a node is freed, the machines move by live migration, and for the duration of the move a machine has two virt-launcher pods. On Cozystack 1.8.0 a `u1.small` machine in a tenant with a 4 GiB quota could not move until the quota was raised to 6 GiB:',
    ),
    figure('headroom-out', MIGRATION),
    text(
      'headroom-read',
      'Под virt-launcher машины с гостевой памятью 2\u00a0ГиБ просит 2316\u00a0МиБ, а во время переноса тенант занимал вдвое больше, 4632\u00a0МиБ. Поэтому [[cozy.migration-headroom|место под миграцию]] — это свободная часть квоты размером с под самой большой машины клиента. Квоту, которую клиент заполнил машинами доверху, при обслуживании узла приходится временно увеличивать, как вы сделаете в модуле о машинах клиентов, и об этом лучше договориться при заказе. Кроме процессора и памяти заявка клиента занимает место в пулах хранения LINSTOR: том в классе `replicated` хранит три копии, поэтому диск машины на 50\u00a0ГиБ занимает 150\u00a0ГиБ пулов узлов. Свободное место пулов показывают графики «Storage Pools» и «Space Usage» панели `storage/linstor`, и заявку с дисками сверяют и с ними.',
      'The pod of a machine with 2 GiB of guest memory asks 2316Mi, and during the move the tenant took twice as much, 4632Mi. So [[cozy.migration-headroom|migration headroom]] is a free part of the quota the size of the customer’s largest machine pod. A quota the customer filled to the brim with machines has to be raised for a while during node maintenance, as you will in the module on customers’ machines, and this is better agreed when the order is placed. Besides CPU and memory, a customer’s order takes room in the LINSTOR storage pools: a volume in the `replicated` class keeps three copies, so a 50 GiB machine disk takes 150 GiB of the nodes’ pools. The free room of the pools is shown by the “Storage Pools” and “Space Usage” graphs of the `storage/linstor` dashboard, and an order with disks is checked against them too.',
    ),
    quiz('check-quota', 'cozy.q.c2-m8-load-quota'),
    summary(
      'Скедулер ставит поды по запросам, а лимиты не учитывает. Платформа делает запрос процессора в 10\u00a0раз меньше лимита, поэтому процессор узлов перепродаётся, а запрос памяти равен лимиту, поэтому память не перепродаётся и кончается первой. Сумма запросов не должна превышать ёмкость узлов без одного, иначе при освобождении узла часть подов не поместится, а в квоте клиента с машинами нужно место на под его самой большой машины, иначе машины не переедут.',
      'The scheduler places pods by requests and ignores limits. The platform makes the CPU request ten times smaller than the limit, so the nodes’ CPU is overcommitted, and the memory request equal to the limit, so memory is not overcommitted and runs out first. The sum of requests must not exceed the capacity of all nodes but one, otherwise some pods will not fit when a node is freed, and a customer’s quota with machines needs room for a pod of its largest machine, otherwise the machines will not move.',
    ),
  ],
};
