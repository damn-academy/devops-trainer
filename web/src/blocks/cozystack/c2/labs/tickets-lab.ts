// Lab c2.tickets «Двенадцать обращений» (the design's «Десять обращений» and two more, r03 ЭКС/37) (module 11, lesson
// cozystack-platform-operator.lab-tickets; C2-DESIGN «Лабораторная «Десять
// обращений»», engine work item 11). On a platform of its own with the tree
// of Vellum and Nordline (tickets/pool.ts TICKETS_TREE), ten customer tickets
// and the OVN alert arrive one at a time in the ticket queue
// (lab-types.ts CozyLab.tickets, engine tickets.ts): each is prepared on the
// platform from its golden in the background while the previous one is open,
// and arrives once that one is closed. There are no command hints. A
// ticket's goal ticks when the platform has reached the state that closes it
// and the commands typed since it arrived show that the cause was read; a
// wrong path the facts show is told in the goal's `why`. The eleventh
// message counts only as an escalation with a record of what was checked.

import { bi } from '../../../../core/i18n';
import type { CozyLab, CozyPart, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import type { TicketDef } from './tickets/kit';
import { LAB_ID, LAB_TICKETS as ROWS, TICKETS_TREE } from './tickets/pool';

/**
 * The order the tickets arrive in. It is not the order of the table of lesson
 * ten-tickets, so the queue cannot be worked by reading the table row by row
 * (review round 29.12.2026, МЕТ-16/1). Ticket 7 comes after ticket 3, whose
 * database it backs up, the address ticket of Analytics comes between the
 * tickets of Nordline's cluster and Analytics' backups, and the monitoring alert
 * stays last, as the lesson says.
 */
export const QUEUE = ['t2-quota', 't9-console', 't3-preflight', 't6-restore', 't1-access', 't13-domain', 't5-bucket', 't10-nats', 't4-import', 't8-pool', 't12-address', 't7-backup', 't11-ovn'];
const LAB_TICKETS: TicketDef[] = QUEUE.map((id) => ROWS.find((d) => d.id === id)!);

/** When ticket `part` arrived (stage clock), from the `tickets` fact; Infinity before it arrived. */
export const arrivedAt = (f: CozyStepFacts, part: string) => f.c.tickets?.items.find((x) => x.part === part)?.arrivedAt ?? Infinity;

const ANSWER_LABEL = bi('Показать, где видна причина', 'Show where the cause is visible');

const NOT_READ = bi('Платформа уже в нужном состоянии, но по командам, набранным с прихода обращения, не видно, где вы нашли причину. Покажите её себе так же, как показали бы коллеге.', 'The platform is already in the right state, but the commands typed since the ticket arrived do not show where you found the cause. Show it to yourself as you would to a colleague.');

/** One ticket as a part of the queue: its message, its widgets and one goal. */
export function ticketPart(d: TicketDef, minutes: string): CozyPart {
  return {
    id: d.id,
    title: d.title,
    minutes,
    body: [d.message, ...(d.blocks ?? [])],
    goals: [{
      id: d.id,
      text: d.goal,
      hint: d.hint,
      answer: d.answer,
      answerLabel: ANSWER_LABEL,
      why: (f) => {
        const since = arrivedAt(f, d.id);
        const w = d.why?.(f.c, since);
        if (w) return w;
        return d.fixed(f.c, since) && !d.read(f.c, since) ? NOT_READ : undefined;
      },
      check: (f) => {
        const since = arrivedAt(f, d.id);
        return since !== Infinity && d.fixed(f.c, since) && d.read(f.c, since) && !d.why?.(f.c, since) && (d.labOnly?.() ?? true);
      },
    }],
  };
}

// The lab runs longer than the 40 minutes of an ordinary lesson: the design asks for ten tickets (twelve since r03 ЭКС/37) in one queue on a
// platform of its own, and splitting the queue in two lessons would prepare that platform twice; the stretch is
// accepted for this lab as for the capstone (review round 29.12.2026, МЕТ-7/1). The minutes follow the queue order.
const MINUTES = ['0–10', '10–20', '20–30', '30–42', '42–52', '52–60', '60–73', '73–83', '83–95', '95–110', '110–122', '122–132', '132–140'];

export const ticketsLab: CozyLab = {
  id: LAB_ID,
  title: bi('Двенадцать обращений', 'Twelve tickets'),
  intro: bi(
    'Вы дежурите в платформенной команде «Веллума» и работаете суперадминистратором тенанта `vellum`, а дела всей платформы ведёте в роли администратора кластера. Двенадцать обращений клиентов и команд и последнее, тринадцатое сообщение мониторинга приходят в очередь обращений по одному и не в том порядке, в каком их перечисляет таблица урока: следующее поступает, когда закрыто предыдущее. Подсказок с командами нет, и каждое обращение засчитывается, когда платформа пришла в нужное состояние, а ваши команды показывают, что вы нашли причину. Если вы застряли, под подсказкой цели есть вторая, «Показать, где видна причина».',
    'You are on duty in Vellum’s platform team and work as the super-admin of the tenant `vellum`; for matters of the whole platform you switch to the cluster administrator role. Twelve tickets from customers and teams and a thirteenth, last message from monitoring arrive one at a time in the ticket queue, not in the order the lesson’s table lists them: the next one comes when the previous one is closed. There are no hints with commands, and each ticket counts when the platform has reached the right state and your commands show that you found the cause. If you are stuck, the goal’s hint has a second one under it, “Show where the cause is visible”.',
  ),
  identity: 'vellum-super-admin',
  panel: 'terminal',
  // A platform of its own: ten failures at once would break the course platform the other labs continue.
  platform: 'own',
  prepare: TICKETS_TREE,
  files: Object.assign({}, ...LAB_TICKETS.map((d) => d.files ?? {})),
  tickets: LAB_TICKETS.map((d) => ({ part: d.id, ...d.prepare })),
  // stand-c2-2026-12-24/01: the refusal of a child tenant, with its three terms.
  sample: {
    command: 'kubectl apply -f staging.yaml',
    output: 'The Tenant "staging" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 5 exceeds the remaining "cpu" quota of 4 of the tenant owning namespace tenant-vellum-nordline (it allows 6, 2 already allocated to other sub-tenants, 0 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left',
  },
  parts: LAB_TICKETS.map((d, i) => ticketPart(d, MINUTES[i])),
};
