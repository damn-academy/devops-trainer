// The variants of the tickets of the lab c2.tickets. They run on the tree
// TICKETS_TREE, which the lab prepares on a platform of its own and the exam
// on its fresh platform. The exam's pool `ticket` does not repeat them: its
// tickets are beyond the course (beyond.ts, review round 29.12.2026, СЕР-3/2).
// ticketTask(def, weight) is the ExamTask of kind 'real' (pool 'ticket')
// judged on the exam platform's facts by `fixed` and `read` since the start.

import { bi, type Bi } from '../../../../../core/i18n';
import type { ExamTask, Facts, RealGoal } from '../../../../../core/types';
import { cozy } from '../../../c0/m5/shared';
import { tenantYaml, type TicketDef } from './kit';
import { accessTicket, addressTicket, backupTicket, bucketTicket, consoleTicket, domainTicket, importTicket, natsTicket, ovnTicket, poolTicket, preflightTicket, quotaTicket, restoreTicket } from './rows';

export const VELLUM = 'tenant-vellum';
export const ORDERS_NS = 'tenant-vellum-orders';
export const ANALYTICS_NS = 'tenant-vellum-analytics';
export const NORDLINE = 'tenant-vellum-nordline';
export const NORDLINE_DEV = 'tenant-vellum-nordline-dev';

/**
 * The tree of the tickets: Vellum with Orders, Analytics and the customer
 * Nordline with its dev, as in golden stand-c2-2026-12-24/01, except that
 * Nordline has grown. The tickets put a tenant cluster (golden 04 gave its
 * tenant 30 CPU) and a child tenant with its own SeaweedFS
 * (workshop-labs-2026-12-24/02: 16 CPU, 20Gi) into Nordline, so Nordline
 * holds 60 CPU and Vellum 80.
 */
export const TICKETS_TREE = [
  tenantYaml('tenant-root', 'vellum', '  resourceQuotas:\n    cpu: "80"\n    memory: 160Gi\n    storage: 800Gi\n'),
  tenantYaml(VELLUM, 'orders', '  resourceQuotas:\n    cpu: "4"\n    memory: 8Gi\n    storage: 40Gi\n'),
  tenantYaml(VELLUM, 'analytics', '  resourceQuotas:\n    cpu: "2"\n    memory: 4Gi\n    storage: 20Gi\n    services.loadbalancers: "0"\n'),
  tenantYaml(VELLUM, 'nordline', '  host: nordline.example.net\n  resourceQuotas:\n    cpu: "60"\n    memory: 100Gi\n    storage: 400Gi\n'),
  tenantYaml(NORDLINE, 'dev', '  resourceQuotas:\n    cpu: "2"\n    memory: 4Gi\n    storage: 20Gi\n    pods: "10"\n'),
];

const NORD = bi('Администратор Nordline', 'Nordline’s administrator');
const ORDERS = bi('«Заказы»', 'The Orders team');
const ANALYTICS = bi('«Аналитика»', 'The Analytics team');

/** A one-instance Postgres on t1.micro (nordline-apps.ts POSTGRES_SHOP of C2 lab restore-deleted). */
const postgresFor = (ns: string, name: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  replicas: 1
  size: 1Gi
  resourcesPreset: t1.micro
`;

export const LAB_ID = 'c2.tickets';

/** The lab's tickets by the rows of the design's table, the alert, then the address and domain tickets (r03 ЭКС/37); the order they arrive in is QUEUE (tickets-lab.ts). */
export const LAB_TICKETS: TicketDef[] = [
  accessTicket({ id: 't1-access', ns: NORDLINE, customer: bi('Nordline', 'Nordline'), user: 'leon', email: 'leon@nordline.example.net', child: 'contractor' }),
  quotaTicket({ id: 't2-quota', parentNs: ORDERS_NS, who: ORDERS, kids: [{ name: 'ci', cpu: '2' }, { name: 'load', cpu: '1' }], child: 'qa', childCpu: '2' }),
  preflightTicket({ id: 't3-preflight', ns: ANALYTICS_NS, tenant: 'analytics', parentNs: VELLUM, cpu: '2', app: 'reports', who: ANALYTICS }),
  importTicket({ id: 't4-import', ns: NORDLINE_DEV, tenant: 'dev', parentNs: NORDLINE, cpu: '2', filler: 'catalog', fillerReplicas: 3, fillerPreset: 't1.micro', disk: 'legacy', who: NORD }),
  bucketTicket({ id: 't5-bucket', parentNs: NORDLINE, tenant: 'media', bucket: 'assets', user: 'uploader', who: NORD }),
  restoreTicket({ id: 't6-restore', ns: NORDLINE, app: 'shop', backup: 'shop-1', who: NORD }),
  // reports comes from ticket 3; the manifest is only for a queue that starts later (it is AlreadyExists otherwise).
  backupTicket({ id: 't7-backup', ns: ANALYTICS_NS, app: 'reports', plan: 'reports-nightly', wrongClass: 'default', who: ANALYTICS, appManifest: postgresFor(ANALYTICS_NS, 'reports') }),
  poolTicket({ id: 't8-pool', ns: NORDLINE, cluster: 'front', pool: 'front-workers', version: 'v1.34', who: NORD }),
  consoleTicket({ id: 't9-console', ns: NORDLINE, user: 'oskar', email: 'oskar@nordline.example.net', vm: 'legacy', who: NORD }),
  natsTicket({ id: 't10-nats', ns: NORDLINE, app: 'events', who: NORD }),
  // Analytics keeps `services.loadbalancers: "0"` from the tree (TICKETS_TREE), as in golden 01.
  addressTicket({ id: 't12-address', ns: ANALYTICS_NS, tenant: 'analytics', parentNs: VELLUM, app: 'bi', who: ANALYTICS }),
  domainTicket({ id: 't13-domain', ns: NORDLINE, domain: 'nordline.example.net', who: NORD }),
  ovnTicket({ id: 't11-ovn', lab: LAB_ID, node: 'srv3', ip: '192.168.100.13', db: 'OVN_Southbound', sid: '9b7d', since: '03:09' }),
];

/**
 * The exam task of one ticket (pool 'ticket'): its message as the prompt, one goal judged by `fixed` and `read`.
 * `extra` overrides fields of the task (another pool, `critical`, `apart`), `more` adds goals after that one.
 */
export function ticketTask(d: TicketDef, weight: number, extra: Partial<ExamTask> = {}, more: RealGoal[] = []): ExamTask {
  // The goal needs both the platform's state and the cause read in the terminal; the result page of the exam names
  // which of the two was missing (persona round 29.12.2026, p35 №12: «0 of 8» without the fact that did not match).
  // A check's `say` is a fixed text, so the ticket's own `why` is copied into it at the moment it holds.
  // The default text is what the content linter sees; the ticket's own reason replaces it when it holds.
  const why: Bi = bi(
    'Обращение закрыто не тем путём, которого ждал клиент.',
    'The ticket was closed in a way the customer did not ask for.',
  );
  const goal: RealGoal = {
    id: `${d.id}-closed`,
    label: d.goal,
    on: 'cozystack',
    check: {
      when: (f: Facts) => d.fixed(cozy(f), 0) && d.read(cozy(f), 0),
      fail: [
        { if: (f: Facts) => { const w = d.why?.(cozy(f), 0); if (w) Object.assign(why, w); return !!w; }, say: why },
        { if: (f: Facts) => d.fixed(cozy(f), 0), say: bi('Платформа пришла в нужное состояние, но набранные команды не показывают, где вы нашли причину: обращение засчитывается, когда в терминале видно описание нужного поля или сообщение, которое называет причину.', 'The platform reached the right state, but the commands you typed do not show where you found the cause: the ticket counts when the terminal shows the description of the field it needs or the message that names the cause.') },
        { if: (f: Facts) => d.read(cozy(f), 0), say: bi('Причину вы нашли, но к концу попытки платформа не пришла в состояние, о котором просил клиент, или приложение не стало готовым.', 'You found the cause, but by the end of the attempt the platform had not reached the state the customer asked for, or the application was not ready.') },
      ],
    },
  };
  return { id: d.id, weight, pool: 'ticket', kind: 'real', real: { prompt: d.message, concepts: ['cozy.ticket-triage'], goals: [goal, ...more], ...(d.solution ? { solution: d.solution } : {}) }, ...extra } as ExamTask;
}
