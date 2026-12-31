// Module 3, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/01, transcripts/08 and 10 and
// stand-luks-2026-12-24/06 and 07.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';

/** stand-luks-2026-12-24/07, the CPU line. */
const TOOBIG = 'The Tenant "toobig" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 5 of the tenant owning namespace tenant-cozystand-academy (it allows 8, 2 already allocated to other sub-tenants, 1 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left';

export const M3_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m3f-terms',
    bi(`Суперадминистратор получил такой отказ. Сколько процессоров можно выдать новому тенанту и что мешает выдать больше?\n\n\`\`\`wrap\n${TOOBIG}\n\`\`\``, `A super-admin got this refusal. How many CPUs can a new tenant be given, and what keeps you from giving more?\n\n\`\`\`wrap\n${TOOBIG}\n\`\`\``),
    options(
      [bi('5, потому что из 8 процессоров родителя 2 выданы другим дочерним тенантам, а 1 занят его собственными подами', '5: of the parent’s 8 CPUs, 2 are given to other child tenants and 1 is used by its own pods'), bi('Остаток равен 8 − 2 − 1 = 5. Чтобы выдать больше, нужно освободить пул родителя или увеличить его квоту у его родителя.', 'The remainder is 8 − 2 − 1 = 5. To give more, the parent’s pool has to be freed or its quota raised at its own parent.')],
      [bi('8, потому что столько процессоров записано в квоте родителя, и выдать можно все восемь', '8, because that is what the parent’s quota says, and all of it can be given'), bi('Из восьми уже выдано 2 и занято 1, и остаток меньше.', 'Of the eight, 2 are given and 1 is used, so the remainder is smaller.')],
      [bi('20, если подождать, пока собственные поды родителя освободят свои процессоры', '20, if you wait until the parent’s own pods free their CPUs'), bi('Даже с пустым пулом остаток будет 8 − 2 = 6, меньше двадцати.', 'Even with an empty pool the remainder is 8 − 2 = 6, less than twenty.')],
    ),
    ['cozy.quota-pool', 'cozy.hierarchical-quota'],
  ),
  {
    id: 'cozy.q.c2-m3f-bug',
    kind: 'bugfind',
    prompt: bi('У Nordline квота 6\u00a0процессоров, у его тенанта `dev` — 2, своих подов у Nordline нет. Суперадминистратор Nordline отправляет этот манифест и получает отказ. Найдите строку, из-за которой пришёл отказ.', 'Nordline has a quota of 6\u00a0CPUs, its `dev` tenant has 2, and Nordline runs no pods of its own. Nordline’s super-admin sends this manifest and gets a refusal. Find the line that causes it.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: staging
  namespace: tenant-vellum-nordline
spec:
  resourceQuotas:
    cpu: "5"
    memory: 4Gi
    pods: "10"`,
    bug: [8],
    why: {
      8: bi('Остаток Nordline по процессору 6 − 2 − 0 = 4, а запрошено 5.', 'Nordline’s CPU remainder is 6 − 2 − 0 = 4, while 5 are requested.'),
      9: bi('Память Nordline выдана `dev` не вся, и 4\u00a0ГиБ помещаются.', 'Not all of Nordline’s memory is given to `dev`, and 4\u00a0GiB fit.'),
      10: bi('Счётчик подов у Nordline не задан, поэтому его cozystack-api не ограничивает.', 'Nordline’s quota sets no pod count, so cozystack-api does not limit pods.'),
      5: bi('Пространство имён правильное, и тенант станет дочерним для Nordline.', 'The namespace is right: the tenant becomes a child tenant of Nordline.'),
    },
    concepts: ['cozy.hierarchical-quota'],
  },
  {
    id: 'cozy.q.c2-m3f-dv',
    kind: 'fill-command',
    prompt: bi('Диск клиента не загружается, а приложение VMDisk показывает Ready=True. Вы суперадминистратор `vellum`. Допишите команду, которая покажет отказ загрузчика.', 'A customer’s disk never finishes importing, while the VMDisk application shows Ready=True. You are the `vellum` super-admin. Complete the command that shows the importer’s refusal.'),
    template: 'kubectl get ___ -n tenant-vellum-nordline --sort-by=.lastTimestamp',
    answers: ['events', 'event', 'ev', 'events.events.k8s.io'],
    misconceptions: [
      { match: '^\\s*vmdisk', why: bi('Приложение VMDisk показывает только установку чарта, а загрузку ведёт CDI.', 'The VMDisk application shows only the chart install, while CDI runs the import.') },
      { match: '^\\s*(dv|datavolume)', why: bi('Роли тенанта не дают читать DataVolume: команда закончится отказом Forbidden. Отказ загрузчика тенанту виден в событиях.', 'The tenant roles do not allow reading DataVolumes: the command ends with Forbidden. The importer’s refusal is visible to a tenant in the events.') },
      { match: '^\\s*pvc', why: bi('У заявки на том нет условий загрузки, потому что их пишет CDI в DataVolume.', 'The volume claim has no import conditions: CDI writes them into the DataVolume.') },
    ],
    explain: bi('В событиях пространства имён отказ по квоте виден как предупреждение ErrExceededQuota о DataVolume. Условия самого DataVolume видны только в роли администратора кластера.', 'In the namespace’s events a quota refusal shows as an ErrExceededQuota warning about the DataVolume. Only the cluster administrator role reads the conditions of the DataVolume itself.'),
    concepts: ['cozy.cdi'],
  },
  {
    id: 'cozy.q.c2-m3f-order',
    kind: 'order',
    prompt: bi('Квота «Аналитики» составляет 2\u00a0процессора, и в ней обновляется Postgres. Расставьте по порядку то, что происходит, когда в квоте не хватает процессора для задания preflight.', 'Analytics has a quota of 2\u00a0CPUs, and its Postgres is being upgraded. Put in order what happens when the quota lacks a CPU for the preflight job.'),
    steps: [
      { id: 'hr', text: bi('HelmRelease начинает обновление и запускает задание preflight', 'The HelmRelease starts the upgrade and runs the preflight job') },
      { id: 'quota', text: bi('ResourceQuota отклоняет под задания с текстом exceeded quota', 'The ResourceQuota refuses the job’s pod with the text exceeded quota') },
      { id: 'failed', text: bi('HelmRelease пишет `pre-upgrade hooks failed`', 'The HelmRelease writes `pre-upgrade hooks failed`') },
      { id: 'free', text: bi('В квоте освобождается процессор', 'A CPU is freed in the quota') },
      { id: 'retry', text: bi('Flux повторяет обновление, и оно проходит', 'Flux retries the upgrade, and it goes through') },
    ],
    explain: bi('Задание останавливает обновление, но не ломает приложение: обновление повторится само, как только в квоте найдётся место.', 'The job stops the upgrade but does not break the application: it is retried by itself as soon as the quota has room.'),
    concepts: ['cozy.upgrade-hooks', 'cozy.quota-pool'],
  },
  {
    id: 'cozy.q.c2-m3f-match',
    kind: 'match',
    prompt: bi('Сопоставьте значение квоты тенанта с тем, что окажется в его `tenant-quota`.', 'Match each value of a tenant’s quota with what ends up in its `tenant-quota`.'),
    pairs: [
      { id: 'cpu', left: 'cpu: "6"', right: 'limits.cpu: 6, requests.cpu: 600m' },
      { id: 'mem', left: 'memory: 12Gi', right: 'limits.memory: 12Gi, requests.memory: 12Gi' },
      { id: 'lb', left: 'services.loadbalancers: "0"', right: 'services.loadbalancers: 0' },
      { id: 'sto', left: 'storage: 60Gi', right: 'requests.storage: 60Gi' },
    ],
    explain: bi('Процессор делится для запросов на коэффициент 10, память переходит с коэффициентом 1, хранилище становится запросом, а счётчики объектов переходят без изменений.', 'CPU is divided by the ratio of 10 for requests, memory goes over with a ratio of 1, storage becomes a request, and object counts go over unchanged.'),
    concepts: ['cozy.allocation-ratio'],
  },
  mcq(
    'cozy.q.c2-m3f-zero',
    bi('Платформенная команда уменьшила квоту Nordline с 6 до 1, хотя у `dev` квота 2. Что покажет `tenant-quota-allocated` Nordline для limits.cpu?', 'The platform team cut Nordline’s quota from 6 to 1, although `dev` has a quota of 2. What does Nordline’s `tenant-quota-allocated` show for limits.cpu?'),
    options(
      ['0/0', bi('Пул равен квоте за вычетом квот дочерних тенантов, но не бывает меньше нуля. На платформе Cozystack 1.8.0 после этого любое увеличение квоты `dev` отклоняется.', 'The pool is the quota minus the child tenants’ quotas, but not below zero. On Cozystack 1.8.0 any raise of the quota of `dev` is refused after that.')],
      ['0/-1', bi('Отрицательного пула не бывает, и контроллер ставит ноль.', 'There is no negative pool: the controller puts zero.')],
      ['0/1', bi('Единицу показывает `tenant-quota`, а пул меньше её на квоту `dev` и потому равен нулю.', '`tenant-quota` shows 1, and the pool is smaller by the quota of `dev`, so it is zero.')],
    ),
    ['cozy.zero-pool'],
  ),
];

export const m3Final: Lesson = {
  id: `${BLOCK}.m3-final`,
  block: BLOCK,
  title: finalTitle(3),
  summary: bi('Тест модуля проверяет, как квота превращается в ResourceQuota, как считается пул, где квота отказывает и как уменьшать квоту клиенту.', 'The module quiz checks how a quota becomes a ResourceQuota, how the pool is computed, where the quota refuses and how to cut a customer’s quota.'),
  introduces: [],
  uses: ['cozy.allocation-ratio', 'cozy.quota-pool', 'cozy.zero-pool', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.upgrade-hooks', 'cozy.cdi'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.quotaController, S.tenantQuotaTpl, S.resourcesTpl]),
  sections: [
    text(
      'recap',
      'В этом модуле вы разобрали квоты дерева «Веллума». Квота тенанта становится ResourceQuota `tenant-quota`, где запросы процессора поделены на коэффициент 10, память переходит как есть, а счётчики объектов — без изменений. У тенанта с дочерними тенантами контроллер создаёт пул `tenant-quota-allocated`, равный квоте за вычетом их квот. Дочерний тенант с квотой больше остатка cozystack-api отклоняет сразу и называет три слагаемых, а во всех остальных случаях квота отказывает подам (подам приложения, заданию preflight, загрузчику CDI и поду назначения миграции), и работа продолжается сама, когда место появляется. Уменьшение квоты родителя ниже суммы квот дочерних тенантов принимается и оставляет нулевой пул, поэтому квоту клиенту уменьшают, начиная с его дочерних тенантов.',
      'In this module you worked through the quotas of Vellum’s tree. A tenant’s quota becomes the ResourceQuota `tenant-quota`, with CPU requests divided by a ratio of 10, memory going over as is and object counts unchanged. For a tenant with child tenants the controller creates the pool `tenant-quota-allocated`, equal to the quota minus the child tenants’ quotas. cozystack-api refuses a child tenant larger than the remainder at once and names the three terms, while everything else the quota stops at the pods: an application’s, the preflight job’s, the CDI importer’s and the migration target’s, and the work goes on by itself once there is room. Cutting a parent’s quota below the sum of its child tenants’ quotas is accepted and leaves a zero pool, so a customer’s quota is cut starting with the child tenants.',
      'review',
    ),
    moduleQuiz(3, M3_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на квоты своей платформы. У кого из клиентов или команд пул сейчас нулевой и почему? Хватит ли квоты вашим машинам на один перенос при выводе узла? В следующем модуле вы выдадите доступ к этому дереву через группы Keycloak.',
      'Before you go on, look at the quotas of your own platform. Which customers or teams have a zero pool right now, and why? Is there enough quota for your machines to make one move when a node is drained? In the next module you will grant access to this tree through Keycloak groups.',
      'review',
    ),
  ],
};
