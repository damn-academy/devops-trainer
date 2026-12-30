// Module 8, lesson 2 «Типы машин и настоящая нагрузка». The cluster front of
// golden stand-luks-2026-12-24/11-tenant-cluster-front.txt:73, :76, :119
// (quota cpu 12 then 30; requests.cpu exhausted at 10% while limits were
// 40% used; second attempt requests.cpu 2345m/3, limits.cpu 16508m/30,
// requests.memory 8911261184 against limits.memory 13492643Ki). The u1
// sizes: packages/system/kubevirt-instancetypes/templates/instancetypes.yaml
// :2097, :2213, :2242, :2329, :2358. When to add nodes and when to change
// quotas is the course's method built on these facts.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { HEALTH } from '../sources-health';

export const INSTANCE_LOAD_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m8-inst-etcd',
    bi('У тенанта квота 12\u00a0процессоров, лимиты заняты на 4858m, а под etcd кластера получает отказ квоты. Почему?', 'A tenant has a quota of 12 CPUs, limits are taken at 4858m, and the cluster’s etcd pod is refused by the quota. Why?'),
    options(
      [bi('Кончились не лимиты, а запросы: квота запросов — 1200m, и служебные поды заняли почти всё', 'Not the limits ran out but the requests: the request quota is 1200m, and system pods took nearly all of it'), bi('Квота в 12\u00a0процессоров даёт 1200m запросов. Служебные поды кластера задают свои запросы сами, и в сумме их запросы составили почти четверть лимитов, а не десятую часть.', 'A quota of 12 CPUs gives 1200m of requests. The cluster’s system pods set their own requests, and together their requests came to nearly a quarter of the limits, not a tenth.')],
      [bi('etcd кластера требует отдельной квоты, которую тенанту не выдали при заказе кластера Kubernetes', 'The cluster’s etcd needs a separate quota that the tenant was not given when it ordered the Kubernetes cluster'), bi('Отдельной квоты для etcd нет, а отказ называет `tenant-quota` и `requests.cpu`.', 'There is no separate quota for etcd: the refusal names `tenant-quota` and `requests.cpu`.')],
      [bi('На узлах платформы кончился процессор, и скедулеру некуда поставить под', 'The platform’s nodes ran out of CPU, and the scheduler has nowhere to put the pod'), bi('Отказ пришёл от квоты тенанта при создании пода, до скедулера.', 'The refusal came from the tenant quota when the pod was created, before the scheduler.')],
    ),
    ['cozy.allocation-ratio', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.c2-m8-inst-what',
    bi('Квоты всех тенантов в сумме дают по памяти в полтора раза больше, чем есть на узлах, но запросы занимают 60% узлов, а клиенты просят ещё. Что сделать первым?', 'The quotas of all tenants add up to one and a half times the nodes’ memory, but requests take 60% of the nodes, and customers ask for more. What do you do first?'),
    options(
      [bi('Сверить запросы с запасом на один узел и выдавать квоты, пока он есть', 'Check the requests against the N-1 headroom and grant quotas while it lasts'), bi('Клиенты обычно используют квоту не целиком, а узлы занимают только запросы. Решение о новых узлах принимают по запросам с запасом на освобождение узла, а не по сумме квот.', 'Customers do not use their quotas in full, and only requests take the nodes. Whether to add nodes is decided by requests, keeping room to drain one node, not by the sum of quotas.')],
      [bi('Срезать квоты всем клиентам так, чтобы их сумма уложилась в размер узлов', 'Cut every customer’s quota so that the sum of the quotas fits into the size of the nodes'), bi('Это отберёт у клиентов место, которое они не используют, но могут занять в любой момент, и не освободит ни одного запроса.', 'This takes away room customers are not using but may take at any time, and frees not a single request.')],
      [bi('Купить узлы, чтобы сумма квот поместилась', 'Buy nodes so that the sum of quotas fits'), bi('Сумма квот показывает худший случай. Покупать узлы под него дорого, пока запросы далеки от предела.', 'The sum of quotas shows the worst case. Buying nodes for it is expensive while requests are far from the limit.')],
    ),
    ['cozy.n-minus-one', 'cozy.tenant-quota'],
  ),
  {
    id: 'cozy.q.c2-m8-inst-match',
    kind: 'match',
    prompt: bi('Сопоставьте тип экземпляра с тем, сколько резервирует на узле под машины этого типа.', 'Match each instance type with what its pod reserves on a node.'),
    pairs: [
      { id: 'small', left: bi('`u1.small`', '`u1.small`'), right: bi('100m процессора и около 2,3\u00a0ГиБ памяти', '100m of CPU and about 2.3 GiB of memory') },
      { id: 'large', left: bi('`u1.large`', '`u1.large`'), right: bi('200m процессора и чуть больше 8\u00a0ГиБ памяти', '200m of CPU and a little over 8 GiB of memory') },
      { id: 'xlarge', left: bi('`u1.xlarge`', '`u1.xlarge`'), right: bi('400m процессора и чуть больше 16\u00a0ГиБ памяти', '400m of CPU and a little over 16 GiB of memory') },
      { id: 'x2', left: bi('`u1.2xlarge`', '`u1.2xlarge`'), right: bi('800m процессора и чуть больше 32\u00a0ГиБ памяти', '800m of CPU and a little over 32 GiB of memory') },
    ],
    explain: bi('Под, в котором работает машина, резервирует десятую часть её процессоров и всю гостевую память вместе с накладными расходами virt-launcher, которые у машины на 2\u00a0ГиБ составляют 268\u00a0МиБ.', 'A pod’s CPU is a tenth of the machine’s CPUs, and its memory is all of the guest memory plus the virt-launcher overhead, which is 268Mi for a 2 GiB machine.'),
    concepts: ['cozy.node-allocation', 'cozy.instance-type'],
  },
];

/** stand-luks-2026-12-24/11: the cluster front, quota cpu 12 then 30. */
const FRONT = `## First attempt: tenant quota cpu 12, memory 28Gi, storage 60Gi
tenant-quota   requests.cpu: 1150m/1200m, requests.memory: 1280Mi/30064771072, requests.storage: 4Gi/60Gi   limits.cpu: 4858m/12, limits.memory: 4864Mi/28Gi   24m
"pods \\"kubernetes-front-etcd-vjp9p\\" is forbidden: exceeded quota: tenant-quota, requested: requests.cpu=100m, used: requests.cpu=1160m, limited: requests.cpu=1200m"}

## Second attempt: tenant quota cpu 30, memory 40Gi, storage 60Gi (requests.cpu 3)
tenant-quota   requests.cpu: 2345m/3, requests.memory: 8911261184/42949672960, requests.storage: 52Gi/60Gi   limits.cpu: 16508m/30, limits.memory: 13492643Ki/40Gi   43m`;

export const instanceLoad: Lesson = {
  id: `${BLOCK}.instance-load`,
  block: BLOCK,
  title: bi('Типы экземпляров и настоящая нагрузка', 'Instance types and the real load'),
  summary: bi(
    'Клиент заказывает машины и кластеры по типам, а узлы платформы занимают запросы их подов. Урок разбирает, сколько процессора и памяти берёт клиентский кластер Kubernetes по лимитам и по запросам, почему квота клиента кончается в запросах раньше, чем в лимитах, и когда платформе нужны новые узлы, а когда хватает изменить квоты.',
    'A customer orders machines and clusters by type, while the platform’s nodes are taken by the requests of their pods. The lesson works out how much CPU and memory a customer’s Kubernetes cluster takes by limits and by requests, why a customer’s quota runs out in requests before limits, and when the platform needs new nodes and when changing quotas is enough.',
  ),
  introduces: [],
  uses: ['cozy.node-allocation', 'cozy.n-minus-one', 'cozy.migration-headroom', 'cozy.allocation-ratio', 'cozy.tenant-quota', 'cozy.instance-type', 'k8s.resources'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.instancetypes, HEALTH.resourcesTpl, HEALTH.k8sResources]),
  sections: [
    text(
      'hook',
      'Клиент описывает свои машины типами экземпляров: десять `u1.xlarge`, кластер с тремя рабочими узлами `u1.large`. Платформенной команде нужно перевести это в запросы процессора и памяти, иначе она либо пообещает место, которого нет, либо откажет там, где места хватает.',
      'A customer describes its machines in instance types: ten `u1.xlarge`, a cluster with three `u1.large` workers. The platform team has to translate this into CPU and memory requests, otherwise it either promises room that does not exist or refuses where there is enough.',
      'hook',
    ),
    text(
      'types',
      '[[cozy.instance-type|Тип экземпляра]] задаёт число процессоров и гостевую память машины. В Cozystack 1.8.0 `u1.small` — это один процессор и 2\u00a0ГиБ, `u1.medium` — один процессор и 4\u00a0ГиБ, а у `u1.large`, `u1.xlarge` и `u1.2xlarge` на процессор приходится 4\u00a0ГиБ: два процессора и 8\u00a0ГиБ, четыре и 16, восемь и 32. Под, в котором работает машина, просит десятую часть её процессоров и всю гостевую память, к которой virt-launcher добавляет свои накладные расходы: у машины на 2\u00a0ГиБ они составляют 268\u00a0МиБ.',
      'An [[cozy.instance-type|instance type]] sets a machine’s number of CPUs and its guest memory. In Cozystack 1.8.0 `u1.small` is one CPU and 2 GiB, `u1.medium` is one CPU and 4 GiB, and `u1.large`, `u1.xlarge` and `u1.2xlarge` have 4 GiB per CPU: two CPUs and 8 GiB, four and 16, eight and 32. A machine’s pod asks for a tenth of its CPUs and all of its guest memory, to which virt-launcher adds its own overhead, which is 268Mi for a 2 GiB machine.',
    ),
    quiz('check-match', 'cozy.q.c2-m8-inst-match'),
    text(
      'front',
      'С кластером Kubernetes клиента сложнее, потому что кроме рабочих узлов в тенанте работают его control plane, etcd и служебные поды. На другой платформе Cozystack 1.8.0 заказали кластер `front` с двумя рабочими узлами `u1.medium` сначала в тенанте с квотой 12\u00a0процессоров, а потом с квотой 30:',
      'A customer’s Kubernetes cluster is more involved, because besides its workers the tenant runs its control plane, etcd and system pods. On another Cozystack 1.8.0 platform a cluster `front` with two `u1.medium` workers was ordered first in a tenant with a quota of 12 CPUs, and then with a quota of 30:',
    ),
    figure('front-out', FRONT),
    text(
      'front-read',
      'В первой попытке лимиты были заняты меньше чем наполовину, 4858m из 12, а запросы почти целиком, 1150m из 1200m, и под etcd получил отказ квоты. Служебные поды кластера задают запросы процессора сами, и в сумме они составили почти четверть лимитов, а не десятую часть, поэтому квота клиента с кластером кончается в запросах раньше, чем в лимитах. Во второй попытке кластер взял по лимитам 16,5\u00a0процессора, а по запросам 2,3. Запросы памяти, 8,3\u00a0ГиБ, здесь меньше лимитов, 12,9\u00a0ГиБ: запрос равен лимиту только у ресурсов, которые задаёт платформа, а служебные поды задают их сами.',
      'In the first attempt the limits were less than half taken, 4858m of 12, while the requests were nearly full, 1150m of 1200m, and the etcd pod was refused by the quota. The cluster’s system pods set their CPU requests themselves, and together they came to nearly a quarter of the limits, not a tenth, so the quota of a customer with a cluster runs out in requests before limits. In the second attempt the cluster took 16.5 CPUs by limits and 2.3 by requests. Memory requests, 8.3 GiB, are smaller here than the limits, 12.9 GiB: a request equals its limit only for the resources the platform sets, while system pods set theirs themselves.',
    ),
    quiz('check-etcd', 'cozy.q.c2-m8-inst-etcd'),
    text(
      'decide',
      'Из этого следует правило, по которому решают, что делать с местом. Узлы занимают только запросы, а квоты — это обещания, которые клиенты используют не целиком, поэтому сумма квот может превышать ёмкость узлов. Новые узлы нужны, когда запросы подбираются к ёмкости узлов без одного и запаса на освобождение узла не остаётся. Квоты меняют, когда клиент упирается в свою квоту, а узлы свободны, или когда новый заказ без запаса на один узел не помещается, а клиент готов начать с меньшего. Если одному клиенту место нужно, а другой почти не использует своё, тенант второго клиента можно перевести на другую площадку.',
      'This gives a rule for deciding what to do about room. Only requests take the nodes, while quotas are promises customers do not use in full, so the sum of quotas can exceed the nodes’ capacity. New nodes are needed when requests approach the capacity of all nodes but one and no headroom is left to drain a node. Quotas are changed when a customer runs into its quota while the nodes are free, or when a new order does not fit with N-1 headroom and the customer is ready to start smaller. If one customer needs room and another barely uses its own, the latter’s tenant can be moved to another site.',
    ),
    quiz('check-what', 'cozy.q.c2-m8-inst-what'),
    summary(
      'Под, в котором работает машина, просит десятую часть её процессоров и всю гостевую память с накладными расходами virt-launcher. Клиентский кластер Kubernetes занимает больше, чем его рабочие узлы, потому что control plane и etcd работают в тенанте, а служебные поды задают запросы процессора сами и берут их больше десятой доли лимита, так что квота с кластером кончается в запросах раньше лимитов. Узлы добавляют, когда запросы съедают запас на один узел, квоты меняют, когда клиент упирается в квоту или новый заказ не помещается, а тенант, который мало использует своё место, можно перевести на другую площадку.',
      'A machine’s pod asks for a tenth of its CPUs and all of its guest memory plus the virt-launcher overhead. A customer’s Kubernetes cluster takes more than its workers, because the control plane and etcd run in the tenant, while system pods set their CPU requests themselves and take more than a tenth of the limit, so a quota with a cluster runs out in requests before limits. Nodes are added when requests eat into the N-1 headroom, quotas are changed when a customer runs into its quota or a new order does not fit, and a tenant that barely uses its room can be moved to another site.',
    ),
  ],
};
