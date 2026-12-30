// Module 11, the lab lesson «Двенадцать обращений» (lab c2.tickets, built by the
// lab task on the C2 engine). The platform with the tree of Vellum and
// Nordline and a queue of twelve tickets arriving one at a time, no hints with
// commands; a ticket counts when the platform reached the right state and
// the typed commands show that the learner read the cause; the last
// message, the alert OVNMemberNotConnected, counts when the learner escalates
// it with a record of what was checked rather than tries to repair the
// network. C2-DESIGN «Лабораторная «Десять обращений»» and the goldens named
// in its table.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';
import { OPS } from '../sources-ops';

export const labTickets: Lesson = {
  id: `${BLOCK}.lab-tickets`,
  block: BLOCK,
  title: bi('Лабораторная работа «Двенадцать обращений»', 'Lab: twelve tickets'),
  summary: bi(
    'Вы дежурите в платформенной команде «Веллума»: обращения клиентов приходят по одному, подсказок с командами нет, и каждое обращение засчитывается, когда платформа пришла в нужное состояние, а ваши команды показывают, что вы нашли причину.',
    'You are on duty in Vellum’s platform team: customer tickets arrive one at a time, there are no hints with commands, and each ticket counts when the platform has reached the right state and your commands show that you found the cause.',
  ),
  introduces: [],
  uses: ['cozy.ticket-triage', 'cozy.escalation', 'cozy.quota-pool', 'cozy.access-level', 'cozy.restore-target', 'cozy.pool-version-check', 'cozy.bundles', 'cozy.tenant-host'],
  tier: 'core',
  // Longer than an ordinary lesson by design: twelve tickets in one queue on one prepared platform; splitting the queue
  // would prepare that platform twice (review round 29.12.2026, МЕТ-7/1).
  minutes: 140,
  verifiedVersion: VERIFIED,
  sources: src([S.quotaCheck, S.restoreJobTypes, S.planController, OPS.nodesHelpers, OPS.kubeovnAlerts, OPS.googleSre]),
  sections: [
    text(
      'why',
      'На дежурстве обращения не приходят по темам модулей и не подписаны причиной. Клиент пишет, что у него не работает, и между этой фразой и исправлением лежит только ваш метод. Лабораторная проверяет его на двенадцати обращениях, взятых из записей настоящей платформы.',
      'On duty, tickets do not arrive by module topic and are not labeled with their cause. A customer writes what is not working, and only your method stands between that sentence and the fix. The lab tests it on twelve tickets taken from recordings of a real platform.',
      'hook',
    ),
    text(
      'what',
      'На платформе работает дерево «Веллума» с клиентом Nordline и командами компании. Обращения появляются в очереди обращений по одному, и следующее приходит, когда закрыто предыдущее. Для каждого найдите причину по методу разбора, приведите платформу в нужное состояние и не делайте того, на что у вас нет согласия клиента; квоту увеличивают только решением владельца пула. Цель обращения засчитывается, когда платформа пришла в нужное состояние, а набранные команды показывают, что вы прочитали причину. Последним в очереди придёт сообщение мониторинга, и его правильное решение — не починка, а передача администратору платформы с записью того, что вы проверили.',
      'The platform runs the Vellum tree with the customer Nordline and the company’s teams. Tickets appear one at a time in the ticket queue, and the next one comes when the previous one is closed. For each, find the cause by the analysis method, bring the platform to the right state and do nothing you lack the customer’s consent for; a quota is raised only by the decision of the pool’s owner. A ticket’s goal counts when the platform has reached the right state and the commands you typed show that you read the cause. The last item in the queue is a monitoring message, and the right answer to it is not a repair but a hand-over to the platform administrator with a record of what you checked.',
    ),
    lab('c2.tickets'),
    ...after(
      text(
        'saw',
        'Быстрее всего закрывались обращения, в которых вы начали с точного текста ошибки и с условий приложения: сообщения квоты, класса копий и восстановления называли причину сами. Дольше всего тянулись бакет без ключей и пропавший NATS, потому что платформа не показывала в них ошибки, и причину пришлось искать по объекту, которого нет.',
        'The tickets that closed fastest were those where you started from the exact error text and the application’s conditions: the messages of the quota, the backup class and the restore named the cause themselves. The bucket without keys and the missing NATS dragged on longest, because the platform showed no error in them, and the cause had to be found by an object that was not there.',
        'review',
      ),
      text(
        'saw-next',
        'Оповещение о сети OVN засчитывалось только передачей администратору платформы. Попытка починить базы OVN силами оператора платформы не закрывала его, потому что пакет Kube-OVN сопровождает администратор платформы, а от оператора платформы ему нужна запись проверенного, где назван узел за адресом из оповещения.',
        'The OVN network alert counted only as a hand-over to the platform administrator. An attempt to repair the OVN databases as the platform operator did not close it, because the platform administrator runs the Kube-OVN package and needs a record from the platform operator of what was checked, naming the node behind the address in the alert.',
        'review',
      ),
    ),
  ],
};
