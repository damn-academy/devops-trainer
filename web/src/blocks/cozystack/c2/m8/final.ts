// Module 8, the final lesson: a recap and the module test. Outputs:
// live-2026-12-17/claim2-vm-memory-growth.txt, stand-luks-2026-12-24/05 and
// 11; ratios: packages/core/platform/values.yaml:942–945 of v1.8.0.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from '../shared';
import { HEALTH } from '../sources-health';

/** live-2026-12-17/claim2-vm-memory-growth.txt. */
const NODES = `$ kubectl describe nodes | grep -E '^Name:|  memory  '
Name:               vm-instance-cz1
  memory                         12468Mi (71%)     1494490Mi (8616%)
Name:               vm-instance-cz2
  memory                         8608Mi (82%)     1356958208Ki (12688%)`;

export const M8_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m8f-bug',
    kind: 'bugfind',
    prompt: bi('Инженер записал расчёт по гостевой памяти для заявки клиента на десять машин `u1.xlarge` на платформе с шестью узлами по 120\u00a0ГиБ, где запросы памяти занимают 530\u00a0ГиБ. Накладные расходы virt-launcher, около 300\u00a0МиБ на машину, он добавит к квоте отдельно. Найдите строку с ошибкой.', 'An engineer worked out the numbers from guest memory for a customer’s order of ten `u1.xlarge` machines on a platform with six nodes of 120 GiB, where memory requests take 530 GiB. The virt-launcher overhead, about 300 MiB per machine, will be added to the quota separately. Find the line with the mistake.'),
    lang: 'text',
    code: `quota limits.cpu        = 10 x 4 = 40
quota requests.cpu      = 40 / 10 = 4
quota memory            = 10 x 16Gi = 160Gi
free memory, all nodes  = 720 - 530 = 190Gi
free memory, one freed  = 720 - 530 = 190Gi
verdict: 160Gi fits`,
    bug: [5],
    why: {
      5: bi('Когда один узел освобождают, из ёмкости уходят его 120\u00a0ГиБ, а поды остаются: свободно 600 − 530 = 70\u00a0ГиБ.', 'When one node is freed, its 120 GiB leave the capacity while the pods stay: 600 − 530 = 70 GiB are free.'),
      2: bi('Запрос процессора — лимит, делённый на `cpuAllocationRatio`, и 4 здесь верно.', 'The CPU request is the limit divided by `cpuAllocationRatio`, and 4 is right here.'),
      3: bi('Запрос памяти равен лимиту, и по гостевой памяти десять машин по 16\u00a0ГиБ дают 160\u00a0ГиБ. В настоящей квоте к ним добавляют накладные расходы virt-launcher: под virt-launcher машины с гостевой памятью 2\u00a0ГиБ на платформе Cozystack 1.8.0 просил 2316\u00a0МиБ.', 'The memory request equals the limit, and by guest memory ten machines of 16 GiB give 160 GiB. A real quota adds the virt-launcher overhead to that: on Cozystack 1.8.0 the pod of a machine with 2 GiB of guest memory asked for 2316Mi.'),
    },
    concepts: ['cozy.n-minus-one'],
  },
  mcq(
    'cozy.q.c2-m8f-nodes',
    bi(`Клиент просит поставить на второй узел машину, которой нужно 4\u00a0ГиБ. Узел отдаёт подам около 10,2\u00a0ГиБ. Встанет ли она туда?\n\n\`\`\`\n${NODES}\n\`\`\``, `A customer wants a machine needing 4 GiB on the second node. The node gives pods about 10.2 GiB. Will it land there?\n\n\`\`\`\n${NODES}\n\`\`\``),
    options(
      [bi('Не встанет, потому что по запросам занято 82% и свободно меньше 2\u00a0ГиБ', 'It will not: 82% is taken by requests, and less than 2 GiB is free'), bi('Скедулер смотрит на первое число, сумму запросов. 8608Mi из примерно 10,2\u00a0ГиБ оставляют меньше 2\u00a0ГиБ.', 'The scheduler looks at the first number, the sum of requests. 8608Mi of about 10.2 GiB leave less than 2 GiB.')],
      [bi('Не встанет, потому что лимиты уже 12688%', 'It will not: limits are already at 12688%'), bi('Вывод верный, а причина неверная, потому что лимиты скедулер не учитывает.', 'The conclusion is right but the reason is not: the scheduler ignores limits.')],
      [bi('Встанет, потому что память на платформе перепродаётся и лимиты не проверяются', 'It will, because memory is overcommitted on the platform and limits are not checked'), bi('Память платформа не перепродаёт, потому что запрос памяти равен лимиту.', 'The platform does not overcommit memory: the memory request equals the limit.')],
    ),
    ['cozy.node-allocation'],
  ),
  {
    id: 'cozy.q.c2-m8f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги проверки заявки нового клиента на ёмкость.', 'Put the steps for checking a new customer’s order against capacity in order.'),
    steps: [
      { id: 'convert', text: bi('перевести типы экземпляров в запросы процессора и памяти', 'translate the instance types into CPU and memory requests') },
      { id: 'headroom', text: bi('добавить к квоте место на под самой большой машины', 'add room for the largest machine’s pod to the quota') },
      { id: 'n1', text: bi('сравнить занятое вместе с квотой с ёмкостью узлов без одного', 'compare what is taken plus the quota with the capacity of all nodes but one') },
      { id: 'decide', text: bi('выдать квоту или выбрать решение, например меньший старт, новые узлы или переезд тенанта', 'grant the quota or pick a decision: a smaller start, new nodes, moving a tenant') },
    ],
    explain: bi('Без места под миграцию квота выглядит меньше, чем понадобится при первом обслуживании узла.', 'Without room for a migration the quota looks smaller than it will need to be at the first node maintenance.'),
    concepts: ['cozy.migration-headroom', 'cozy.n-minus-one'],
  },
  mcq(
    'cozy.q.c2-m8f-move',
    bi('Новому клиенту не хватает 30\u00a0ГиБ при освобождённом узле, а команда «Аналитика» занимает 144\u00a0ГиБ и готова переехать на другую площадку «Веллума». Что даст переезд?', 'A new customer is 30 GiB short with one node freed, while the Analytics team takes 144 GiB and is ready to move to another Vellum site. What does the move give?'),
    options(
      [bi('Запросы команды «Аналитика» уйдут с узлов, и клиент поместится с запасом на один узел', 'The Analytics requests leave the nodes, and the customer fits with N-1 headroom'), bi('После переезда занято на 144\u00a0ГиБ меньше, и этого больше, чем не хватало клиенту.', 'After the move 144 GiB less is taken, which is more than the customer was short of.')],
      [bi('Ничего не даст, пока квоту команды «Аналитика» не уменьшат на те же 144\u00a0ГиБ', 'Nothing, as long as the Analytics quota is not cut by the same 144\u00a0GiB'), bi('Место на узлах занимают поды, а не квота. Когда поды переехали на другую площадку, место на узлах освободилось.', 'Room on the nodes is taken by pods, not by the quota. Once the pods have gone, the room is free.')],
      [bi('Освободится только место по процессору, а память останется занятой', 'Only room by CPU is freed, while the memory requests stay on the nodes'), bi('Вместе с подами уходят и их запросы памяти.', 'The pods take their memory requests with them.')],
    ),
    ['cozy.n-minus-one', 'cozy.node-allocation'],
  ),
  {
    id: 'cozy.q.c2-m8f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая покажет, сколько памяти и процессора на узлах уже зарезервировано запросами подов.', 'Complete the command that shows how much memory and CPU on the nodes is already reserved by pod requests.'),
    template: 'kubectl ___ nodes',
    answers: ['describe'],
    misconceptions: [
      { match: '^\\s*top', why: bi('`kubectl top nodes` показывает потребление, а скедулер решает по запросам, которые выводит `describe`.', '`kubectl top nodes` shows usage, while the scheduler decides by requests, which `describe` prints.') },
      { match: '^\\s*get', why: bi('`kubectl get nodes` показывает состояние узлов, но не сумму запросов.', '`kubectl get nodes` shows the nodes’ state but not the sum of requests.') },
    ],
    explain: bi('Раздел «Allocated resources» в выводе `describe` даёт сумму запросов и лимитов и их долю от ёмкости узла.', 'The “Allocated resources” section of the `describe` output gives the sum of requests and limits and their share of the node’s capacity.'),
    concepts: ['cozy.node-allocation'],
  },
  {
    id: 'cozy.q.c2-m8f-signs',
    kind: 'multi',
    prompt: bi('Какие утверждения о ёмкости платформы на Cozystack 1.8.0 верны?', 'Which statements about platform capacity on Cozystack 1.8.0 are true?'),
    options: [
      { id: 'cpu', text: bi('машина с четырьмя процессорами резервирует на узле 400m процессора', 'a machine with four CPUs reserves 400m of CPU on a node'), correct: true, why: bi('`cpuAllocationRatio` равен 10, поэтому запрос составляет десятую часть лимита.', '`cpuAllocationRatio` is 10, and the request is a tenth of the limit.') },
      { id: 'quota', text: bi('квота клиента с кластером Kubernetes может кончиться в запросах процессора раньше, чем в лимитах', 'the quota of a customer with a Kubernetes cluster can run out in CPU requests before limits'), correct: true, why: bi('Служебные поды кластера задают запросы сами, и на платформе Cozystack 1.8.0 запросы кончились при лимитах, занятых на 40%.', 'The cluster’s system pods set their own requests, and on Cozystack 1.8.0 requests ran out with limits 40% taken.') },
      { id: 'two', text: bi('во время живой миграции машина занимает в квоте два пода', 'during a live migration a machine takes two pods in the quota'), correct: true, why: bi('Под назначения просит столько же, сколько исходный, и оба работают одновременно.', 'The target pod asks as much as the source pod, and both run at once.') },
      { id: 'mem', text: bi('память узлов перепродаётся так же, как процессор', 'the nodes’ memory is overcommitted just like CPU'), why: bi('`memoryAllocationRatio` равен 1, и запрос памяти равен лимиту.', '`memoryAllocationRatio` is 1, and the memory request equals the limit.') },
      { id: 'sum', text: bi('сумма квот тенантов не может превышать ёмкость узлов', 'the sum of tenant quotas cannot exceed the nodes’ capacity'), why: bi('Квоты остаются обещаниями, а узлы занимают только запросы, поэтому сумма квот может быть больше ёмкости.', 'Quotas are promises, and only requests take the nodes. The sum of quotas can be larger than the capacity.') },
    ],
    concepts: ['cozy.node-allocation', 'cozy.migration-headroom', 'cozy.allocation-ratio'],
  },
];

export const m8Final: Lesson = {
  id: `${BLOCK}.m8-final`,
  block: BLOCK,
  title: finalTitle(8),
  summary: bi('Тест модуля проверяет, как оператор платформы читает занятость узлов по запросам, считает заявку клиента с запасом на один узел и местом под миграцию и выбирает решение, когда места не хватает.', 'The module quiz checks how the platform operator reads node load by requests, works out a customer’s order with N-1 headroom and room for a migration, and picks a decision when room is short.'),
  introduces: [],
  uses: ['cozy.node-allocation', 'cozy.n-minus-one', 'cozy.migration-headroom', 'cozy.allocation-ratio', 'cozy.tenant-quota'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([HEALTH.platformValues, HEALTH.resourcesTpl, HEALTH.k8sResources]),
  sections: [
    text(
      'recap',
      'В этом модуле вы считали место на платформе. Скедулер ставит поды по запросам, платформа делает запрос процессора в 10\u00a0раз меньше лимита, а запрос памяти равным ему, поэтому процессор перепродаётся, а память кончается первой. Заявку клиента переводят в запросы, добавляют к квоте место на под самой большой машины и сравнивают занятое вместе с квотой с ёмкостью узлов без одного, а когда места не хватает, договариваются о меньшем старте, добавляют узлы или переводят тенант на другую площадку.',
      'In this module you worked out room on the platform. The scheduler places pods by requests, and the platform makes the CPU request ten times smaller than the limit and the memory request equal to it, so CPU is overcommitted while memory runs out first. A customer’s order is translated into resource requests, room for the largest machine’s pod is added to the quota, and what is taken plus the quota is compared with the capacity of all nodes but one; when room is short, a smaller start is agreed, nodes are added or a tenant is moved to another site.',
      'review',
    ),
    moduleQuiz(8, M8_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на панель `main/capacity-planning` своей платформы. Поместятся ли поды, если завтра освободить самый загруженный узел? Есть ли у клиентов с машинами место под миграцию? В следующем модуле вы займётесь кластерами Kubernetes клиентов, их версиями и группами узлов.',
      'Before you go on, look at the `main/capacity-planning` dashboard of your own platform. Will the pods fit if the busiest node is freed tomorrow? Do customers with machines have room for a migration? In the next module you will work on customers’ Kubernetes clusters, their versions and node groups.',
      'review',
    ),
  ],
};
