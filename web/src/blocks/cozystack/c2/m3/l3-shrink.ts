// Module 3, lesson 3 «Уменьшение квоты». cozystack-api checks a Tenant's quota
// against what is left at its nearest bounding ancestor
// (pkg/registry/apps/application/quota.go:133–200), and nothing checks a
// parent's new quota against what its children already hold: shrinking acme
// from 6 to 1 CPU was accepted, dev kept 2, acme's pool went to 0/0, and
// raising dev to 3 was refused with a remainder of 1 until acme was set back
// to 6 (stand-c2-2026-12-24/01). The remainder also subtracts what the
// parent's own pods use («200m currently in use by its pool»,
// stand-c2-2026-12-30/06-zero-pool-quota-overcommitted.txt). Hence the order for a contract cut: children
// first, then the parent.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const SHRINK_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-shrink-accept',
    bi('У Nordline квота 6\u00a0процессоров, а его тенант `dev` получил 2. Платформенная команда уменьшает квоту Nordline до 1. Что ответит платформа?', 'Nordline has a quota of 6\u00a0CPUs, and its tenant `dev` got 2. The platform team cuts Nordline’s quota to 1. What does the platform reply?'),
    options(
      [bi('Примет изменение без ошибки, `dev` сохранит 2, а пул Nordline станет нулевым', 'It accepts the change without an error, `dev` keeps 2, and Nordline’s pool drops to zero'), bi('Проверка cozystack-api смотрит вверх, на остаток родителя, и не сверяет новую квоту с тем, что уже выдано дочерним тенантам. Так ведёт себя Cozystack 1.8.0.', 'cozystack-api’s check looks up, at the parent’s remainder, and does not compare the new quota with what the child tenants already got. That is how Cozystack 1.8.0 behaves.')],
      [bi('Откажет, потому что его дочерний тенант `dev` уже получил 2\u00a0процессора', 'It refuses the change, because its child tenant `dev` already holds 2\u00a0CPUs'), bi('Такой проверки в версии 1.8.0 нет, и уменьшение принимается.', 'Version 1.8.0 has no such check, and the shrink is accepted.')],
      [bi('Примет изменение и уменьшит квоту `dev` до 1\u00a0процессора', 'It accepts the change and cuts the quota of `dev` down to 1\u00a0CPU to match'), bi('Квоты дочерних тенантов платформа не трогает, и `dev` сохранил свои 2\u00a0процессора.', 'The platform does not touch the child tenants’ quotas: `dev` kept its 2\u00a0CPUs.')],
    ),
    ['cozy.zero-pool'],
  ),
  {
    id: 'cozy.q.c2-shrink-order',
    kind: 'order',
    prompt: bi('По новому договору Nordline получает 3\u00a0процессора вместо 6. Сейчас у его тенанта `dev` 2, а у `staging` 2.', 'Under the new contract Nordline gets 3\u00a0CPUs instead of 6. Right now its `dev` tenant has 2 and `staging` 2.'),
    steps: [
      { id: 'agree', text: bi('Договориться с суперадминистратором Nordline, как поделить 3\u00a0процессора между его дочерними тенантами', 'Agree with Nordline’s super-admin how to share 3\u00a0CPUs among the child tenants') },
      { id: 'children', text: bi('Суперадминистратор Nordline уменьшает квоты `dev` и `staging`, например до 1 и 1', 'Nordline’s super-admin cuts the quotas of `dev` and `staging`, say to 1 and 1') },
      { id: 'parent', text: bi('Платформенная команда уменьшает квоту Nordline до 3', 'The platform team cuts Nordline’s quota to 3') },
      { id: 'check', text: bi('Проверить, что пул Nordline в `tenant-quota-allocated` больше нуля', 'Check that Nordline’s pool in `tenant-quota-allocated` is above zero') },
    ],
    explain: bi('Сначала с суперадминистратором Nordline договариваются, как поделить 3\u00a0процессора, потому что квоты дочерних тенантов меняет он. Затем он уменьшает квоты `dev` и `staging`, и только после этого платформенная команда уменьшает квоту Nordline: если начать с родителя, квоты дочерних тенантов превысят его квоту, пул станет нулевым, и клиент не сможет менять квоты своих дочерних тенантов. Последний шаг проверяет, что пул Nordline в `tenant-quota-allocated` остался больше нуля.', 'First Nordline’s super-admin is asked how to share 3\u00a0CPUs, because he is the one who changes the child tenants’ quotas. Then he cuts the quotas of `dev` and `staging`, and only after that the platform team cuts Nordline’s quota: if you start with the parent, the child tenants’ quotas exceed its quota, the pool drops to zero, and the customer can no longer change its child tenants’ quotas. The last step checks that Nordline’s pool in `tenant-quota-allocated` is still above zero.'),
    concepts: ['cozy.zero-pool'],
  },
  mcq(
    'cozy.q.c2-shrink-fix',
    bi('Квоту Nordline по ошибке уменьшили до 1, и его суперадминистратор не может увеличить квоту `dev`. Как быстрее всего вернуть ему эту возможность?', 'Nordline’s quota was cut to 1 by mistake, and its super-admin cannot raise the quota of `dev`. What is the quickest way to give that ability back?'),
    options(
      [bi('Вернуть Nordline прежнюю квоту, и пул восстановится', 'Give Nordline its previous quota back, and the pool recovers'), bi('На платформе Cozystack 1.8.0 после возврата шести процессоров пул снова стал равен 4 через полминуты.', 'On Cozystack 1.8.0, after the six CPUs were given back, the pool was 4 again within half a minute.')],
      [bi('Удалить и создать `dev` заново', 'Delete `dev` and create it again'), bi('Это удалит приложения `dev`, а пул Nordline после этого будет равен 1, не больше.', 'This deletes the applications of `dev`, and Nordline’s pool afterwards is 1, no more.')],
      [bi('Подождать минуту и попросить суперадминистратора Nordline повторить заказ', 'Wait a minute and ask Nordline’s super-admin to repeat the order'), bi('Остаток считается от квоты Nordline, и через минуту он будет тем же, то есть 1.', 'The remainder is computed from Nordline’s quota, and a minute later it is the same, that is 1.')],
    ),
    ['cozy.zero-pool', 'cozy.quota-pool'],
  ),
];

/** stand-c2-2026-12-24/01; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const SHRINK = `$ kubectl patch tenant -n tenant-vellum nordline --type merge -p '{"spec":{"resourceQuotas":{"cpu":"1","memory":"12Gi","storage":"60Gi"}}}'
tenant.apps.cozystack.io/nordline patched

$ sleep 30; kubectl get tenant -n tenant-vellum nordline; kubectl get resourcequota -n tenant-vellum-nordline
NAME       READY   WORKLOADS   AGE    VERSION
nordline   True    <none>      114s   9aa47a033229
NAME                     REQUEST                                                                          LIMIT                                    AGE
tenant-quota             requests.cpu: 0/100m, requests.memory: 0/12884901888, requests.storage: 0/60Gi   limits.cpu: 0/1, limits.memory: 0/12Gi   112s
tenant-quota-allocated   requests.cpu: 0/0, requests.memory: 0/8589934592, requests.storage: 0/40Gi       limits.cpu: 0/0, limits.memory: 0/8Gi    61s

$ kubectl --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated patch tenant -n tenant-vellum-nordline dev --type merge -p '{"spec":{"resourceQuotas":{"cpu":"3","memory":"4Gi","storage":"20Gi","pods":"10"}}}'
The Tenant "dev" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 3 exceeds the remaining "cpu" quota of 1 of the tenant owning namespace tenant-vellum-nordline (it allows 1, 0 already allocated to other sub-tenants, 0 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;

export const shrink: Lesson = {
  id: `${BLOCK}.shrink`,
  block: BLOCK,
  title: bi('Как уменьшить квоту клиента и не оставить его с нулевым пулом', 'How to cut a customer’s quota without leaving it with a zero pool'),
  summary: bi(
    'Уменьшение квоты родителя ниже суммы квот дочерних тенантов принимается без ошибки. Дочерние тенанты сохраняют свои квоты, а пул родителя становится нулевым, и родитель больше не может ни увеличить квоту дочернего тенанта, ни создать новый, а его собственные поды при пересоздании получают отказ квоты. Поэтому по договору сначала уменьшают квоты дочерних тенантов, потом квоту родителя.',
    'Cutting a parent’s quota below the sum of its child tenants’ quotas is accepted without an error: the child tenants keep their quotas, while the parent’s pool drops to zero, and the parent can neither raise a child tenant’s quota nor create a new child tenant, while its own pods are refused by the quota when they are recreated. So, when a contract is cut, the child tenants’ quotas are reduced first, then the parent’s.',
  ),
  introduces: ['cozy.zero-pool'],
  uses: ['cozy.quota-pool', 'cozy.hierarchical-quota', 'cozy.tenant-quota', 'cozy.tenant'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.quotaController]),
  sections: [
    text(
      'hook',
      'Nordline сократил договор и теперь платит за один процессор вместо шести. Платформенная команда меняет одну цифру в его объекте Tenant, платформа принимает изменение, и через неделю суперадминистратор Nordline пишет, что не может дать своему стенду ни одного процессора, хотя у его тенантов давно ничего не работает.',
      'Nordline cut its contract and now pays for one CPU instead of six. The platform team changes one number in its Tenant object, the platform accepts the change, and a week later Nordline’s super-admin writes that they cannot give their test environment a single CPU, although nothing has been running in their tenants for a long time.',
      'hook',
    ),
    text(
      'accepted',
      'Проверка cozystack-api смотрит вверх и требует, чтобы квота тенанта не превышала остаток ближайшего предка. В этот остаток не входит не только то, что предок уже выдал другим дочерним тенантам, но и то, что занимают его собственные поды: на платформе Cozystack 1.8.0 родителю с квотой в 2\u00a0процессора, собственный под которого ограничен 200m процессора, отказали в дочернем тенанте на 2\u00a0процессора: остаток в отказе назван 1800m, и сказано «200m currently in use by its pool». Новую квоту родителя с тем, что он уже выдал дочерним тенантам, cozystack-api не сверяет, поэтому уменьшение ниже суммы их квот принимается без ошибки. Расхождение замечает только контроллер квот тенантов: он записывает предупреждение `QuotaOvercommitted` о пространстве имён родителя с текстом «sub-tenant quotas exceed this tenant\'s budget by …», и его находит команда `kubectl get events -A --field-selector reason=QuotaOvercommitted`. Дочерние тенанты сохраняют свои квоты, а пул родителя становится [[cozy.zero-pool|нулевым]]. Дальше любое увеличение квоты дочернего тенанта и любой новый дочерний тенант отклоняются, потому что остаток считается от новой, маленькой квоты. Нулевой пул ограничивает и собственные поды родителя, поэтому каждый его под, который пересоздаётся при перезапуске, выводе узла или обновлении чарта, получит отказ квоты. На платформе Cozystack 1.8.0 это выглядит так:',
      'cozystack-api’s check looks up: a tenant’s quota must not exceed what is left at its nearest ancestor. What is left excludes not only what the ancestor has already given its other child tenants but also what its own pods use: on Cozystack 1.8.0 a parent with a quota of 2\u00a0CPUs, whose own pod is limited to 200m of CPU, was refused a child tenant of 2\u00a0CPUs: the refusal named a remainder of 1800m and said “200m currently in use by its pool”. cozystack-api does not compare a parent’s new quota with what it already gave its child tenants, so a cut below the sum of the child tenants’ quotas is accepted without an error. Only the tenant quota controller notices the mismatch: it records a `QuotaOvercommitted` warning about the parent’s namespace with the text “sub-tenant quotas exceed this tenant\'s budget by …”, which the command `kubectl get events -A --field-selector reason=QuotaOvercommitted` finds. The child tenants keep their quotas, and the parent’s pool becomes [[cozy.zero-pool|zero]]. From then on any raise of a child tenant’s quota or any new child tenant is refused, because the remainder is computed from the new, small quota. A zero pool bounds the parent’s own pods too, so every pod of it that is recreated on a restart, a node drain or a chart upgrade is refused by the quota. On Cozystack 1.8.0 it looks like this:',
    ),
    figure('shrink', SHRINK),
    quiz('check-accept', 'cozy.q.c2-shrink-accept'),
    text(
      'order',
      'Отсюда порядок уменьшения квоты клиенту. Сначала с суперадминистратором клиента договариваются, как поделить новую квоту между его дочерними тенантами, и он уменьшает их квоты сам. Затем платформенная команда уменьшает квоту клиента, и в конце проверяют, что пул клиента в `tenant-quota-allocated` больше нуля. Если квоту уже уменьшили не в том порядке, её возвращают, и пул восстанавливается: на платформе Cozystack 1.8.0 после возврата шести процессоров пул снова стал равен 4 через полминуты.',
      'Hence the order for cutting a customer’s quota. First you agree with the customer’s super-admin how to share the new quota among its child tenants, and the customer’s super-admin cuts those quotas. Then the platform team cuts the customer’s quota, and at the end you check that the customer’s pool in `tenant-quota-allocated` is above zero. If the quota was already cut in the wrong order, it is given back, and the pool recovers: on Cozystack 1.8.0, after the six CPUs were given back, the pool was 4 again within half a minute.',
    ),
    quiz('check-order', 'cozy.q.c2-shrink-order', 'cozy.q.c2-shrink-fix'),
    summary(
      'Уменьшение квоты родителя ниже суммы квот дочерних тенантов платформа принимает без ошибки. Дочерние тенанты сохраняют квоты, а пул родителя становится нулевым, и любое увеличение квоты дочернего тенанта отклоняется. Поэтому квоту клиенту уменьшают по порядку: сначала квоты дочерних тенантов, потом квоту родителя, а ошибку исправляют, вернув прежнюю квоту.',
      'The platform accepts a cut of a parent’s quota below the sum of its child tenants’ quotas without an error, the child tenants keep their quotas, the parent’s pool drops to zero, and any raise of a child tenant’s quota is refused. So a customer’s quota is cut in the order “child tenants first, then the parent”, and a mistake is fixed by giving the previous quota back.',
    ),
  ],
};
