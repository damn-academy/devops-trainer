// Module 3, the lab lesson «Обращения по квотам» (lab c2.quota-tickets, built
// by the lab task on the C2 engine): the tree of module 2 and three tickets:
// Analytics' Postgres upgrade stuck on the preflight job (transcripts/10),
// Nordline's disk not loading with ErrExceededQuota on the prime PVC
// (stand-luks-2026-12-24/06), Orders' child tenant for a test environment
// refused (stand-c2-2026-12-24/01). The learner finds each place of refusal
// and closes it so that the app is Ready, the disk Succeeded 100.0% and the
// tenant created, without giving any customer more than its parent has left
// (C2-DESIGN «Модуль 3»).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labQuotaTickets: Lesson = {
  id: `${BLOCK}.lab-quota-tickets`,
  block: BLOCK,
  title: bi('Лабораторная работа «Обращения по квотам»', 'Lab: quota tickets'),
  summary: bi(
    'В очереди три обращения: у «Аналитики» не обновляется Postgres, у Nordline не загружается диск машины, а «Заказам» не дают создать тенант для стенда. Вы находите место отказа в каждом и закрываете обращение, не выдав никому больше, чем осталось у его родителя.',
    'There are three tickets in the queue: Analytics’ Postgres does not upgrade, Nordline’s machine disk never finishes importing, and the Orders team is not allowed to create a tenant for a test environment. You find the place of refusal in each and close the ticket without giving anyone more than its parent has left.',
  ),
  introduces: [],
  uses: ['cozy.quota-pool', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.upgrade-hooks', 'cozy.cdi', 'cozy.zero-pool'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.quotaController, S.postgresHooks]),
  sections: [
    text(
      'why',
      'Обращения по квотам — самые частые в работе платформенной команды, и почти ни одно из них не называет квоту прямо. Лабораторная собирает три типичных случая в одну очередь, чтобы вы потренировались узнавать место отказа по его следу и закрывать обращение так, чтобы ни одна квота не вышла за остаток родителя.',
      'Quota tickets are the most frequent in a platform team’s work, and almost none of them names the quota outright. The lab puts three typical cases into one queue, so that you practice recognizing the place of refusal by its trace and closing a ticket so that no quota goes beyond what its parent has left.',
      'hook',
    ),
    text(
      'what',
      'Дерево «Веллума» из прошлого модуля уже построено. В первом обращении «Аналитика» пишет, что не может обновить свой Postgres. Во втором у Nordline уже десять минут не загружается диск машины. В третьем «Заказы» просят дочерний тенант для стенда, а их заказ отклонён. По каждому обращению найдите, где квота отказала, и закройте его так, чтобы приложение стало Ready, диск загрузился и тенант был создан. Ни одна квота клиента не должна стать больше, чем осталось у его родителя.',
      'Vellum’s tree from the previous module is already built. The first ticket: Analytics cannot upgrade its Postgres. The second: Nordline’s machine disk has not loaded for ten minutes. The third: the Orders team asks for a child tenant for a test environment, and its order was refused. For each ticket find where the quota refused, and close it so that the application becomes Ready, the disk loads and the tenant is created. No customer’s quota may become larger than what its parent has left.',
    ),
    lab('c2.quota-tickets'),
    ...after(
      text(
        'saw',
        'Если вы начали с того, что увеличили квоту `vellum`, вы увидели, что прав на это у суперадминистратора `vellum` нет: квоту `vellum` задаёт объект Tenant в `tenant-root`, и меняют её в роли администратора кластера. Если удалили и заказали заново базу «Аналитики», вы потеряли её данные, а HelmRelease повторил бы обновление сам, как только в пуле нашёлся бы процессор для задания preflight.',
        'If you started by raising the quota of `vellum`, you saw that the `vellum` super-admin has no permission for it: the quota of `vellum` is set by the Tenant object in `tenant-root`, and it is changed in the cluster administrator role. If you deleted the Analytics database and ordered it again, you lost its data, while the HelmRelease would have retried the upgrade by itself as soon as the pool had a CPU for the preflight job.',
        'review',
      ),
      text(
        'saw-next',
        'Во всех трёх обращениях место нашлось по следу: события задания `postgres-…-preflight`, условия DataVolume с ErrExceededQuota и три слагаемых в ответе cozystack-api. Закрыть каждое можно двумя путями: освободить место в квоте или выдать её из пула родителя, если там есть остаток. Второй путь решает владелец пула, а не клиент: квота внешнего клиента — граница его договора, а квота команды — её доля общей ёмкости, и платформенная команда выдаёт больше только по договору или с одобрения того, кто отвечает за пул.',
        'In all three tickets the place was found by its trace: the events of the job `postgres-…-preflight`, the DataVolume conditions with ErrExceededQuota and the three terms in cozystack-api’s reply. Each can be closed in two ways: free room in the quota or give quota from the parent’s pool if it has a remainder. The owner of the pool decides on the second way, not the customer: an external customer’s quota is a limit of its contract, a team’s quota is its share of the common capacity, and the platform team gives more only under the contract or with the approval of whoever is responsible for the pool.',
        'review',
      ),
    ),
  ],
};
