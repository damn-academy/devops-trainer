// The variants of the tickets: the names of the lab c2.tickets and the
// exam's pool `ticket` (C2-DESIGN «Итоговый урок и экзамен»: two tickets that
// were not in the lab, on the same goldens). Both run on the tree
// TICKETS_TREE, which the lab prepares on a platform of its own and the exam
// on its fresh platform.
//
// The exam API (for the exam task of the course):
// - EXAM_TICKETS: one TicketDef per row 1–10 with names the lab does not use;
// - drawTickets(seed, n): n tickets of different rows whose `touches` do not
//   overlap, picked by the attempt's seed (a retake gets another pair);
// - ticketPrepare(defs): the exam lab's `prepare`, `files` and `setup` for the
//   drawn tickets, after TICKETS_TREE;
// - ticketTask(def, weight): the ExamTask of kind 'real' (pool 'ticket'),
//   judged on the exam platform's facts by `fixed` and `read` since the start.

import { bi } from '../../../../../core/i18n';
import type { ExamTask, Facts, RealGoal } from '../../../../../core/types';
import type { CozyLab, LabSetup } from '../../../../../engine/cozystack-kw/lab-types';
import { cozy } from '../../../c0/m5/shared';
import { tenantYaml, type TicketDef } from './kit';
import { accessTicket, backupTicket, bucketTicket, consoleTicket, importTicket, natsTicket, ovnTicket, poolTicket, preflightTicket, quotaTicket, restoreTicket } from './rows';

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
const ORDERS = bi('«Заказы»', 'Orders');
const ANALYTICS = bi('«Аналитика»', 'Analytics');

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

/** The lab's ten tickets and the alert, in the order they arrive. */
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
  ovnTicket({ id: 't11-ovn', lab: LAB_ID, node: 'srv3', ip: '192.168.100.13', db: 'OVN_Southbound', sid: '9b7d', since: '03:09' }),
];

/** The exam's pool `ticket`: the same rows with names the lab does not use. */
export const EXAM_TICKETS: TicketDef[] = [
  accessTicket({ id: 'e-access', ns: ORDERS_NS, customer: bi('«Заказов»', 'Orders'), user: 'iris', email: 'iris@vellum.example.org', child: 'sandbox' }),
  quotaTicket({ id: 'e-quota', parentNs: NORDLINE_DEV, who: bi('Разработчики Nordline', 'Nordline’s developers'), kids: [{ name: 'perf', cpu: '1' }, { name: 'demo', cpu: '500m' }], child: 'ml', childCpu: '1' }),
  preflightTicket({ id: 'e-preflight', ns: ANALYTICS_NS, tenant: 'analytics', parentNs: VELLUM, cpu: '2', app: 'ledger', who: ANALYTICS }),
  importTicket({ id: 'e-import', ns: ORDERS_NS, tenant: 'orders', parentNs: VELLUM, cpu: '4', filler: 'archive', fillerReplicas: 2, fillerPreset: 't1.medium', disk: 'tools', who: bi('Инженер «Заказов»', 'An Orders engineer') }),
  bucketTicket({ id: 'e-bucket', parentNs: NORDLINE, tenant: 'archive', bucket: 'scans', user: 'scanner', who: NORD }),
  restoreTicket({ id: 'e-restore', ns: ORDERS_NS, app: 'invoices', backup: 'invoices-1', who: bi('Инженер «Заказов»', 'An Orders engineer') }),
  backupTicket({ id: 'e-backup', ns: NORDLINE, app: 'shop', plan: 'shop-nightly', wrongClass: 'default', who: bi('В Nordline', 'At Nordline, they'), appManifest: postgresFor(NORDLINE, 'shop') }),
  poolTicket({ id: 'e-pool', ns: NORDLINE, cluster: 'edge', pool: 'edge-workers', version: 'v1.34', who: NORD }),
  consoleTicket({ id: 'e-console', ns: ANALYTICS_NS, user: 'pavel', email: 'pavel@vellum.example.org', vm: 'notebook', who: bi('Инженер «Аналитики»', 'An Analytics engineer') }),
  natsTicket({ id: 'e-nats', ns: ORDERS_NS, app: 'bus', who: bi('Инженер «Заказов»', 'An Orders engineer') }),
];

/** `n` tickets of different rows whose namespaces do not overlap, picked by `seed` (the attempt's seed). */
export function drawTickets(seed: number, n = 2, pool: TicketDef[] = EXAM_TICKETS): TicketDef[] {
  // mulberry32: neighbouring seeds give unrelated orders.
  let x = seed >>> 0;
  const rnd = () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = x;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const order = pool.map((d) => ({ d, k: rnd() })).sort((a, b) => a.k - b.k).map((o) => o.d);
  const out: TicketDef[] = [];
  for (const d of order) {
    if (out.length >= n) break;
    if (out.some((o) => o.row === d.row || o.touches.some((t) => d.touches.includes(t)))) continue;
    out.push(d);
  }
  return out;
}

/** The exam lab's preparation for the drawn tickets, after TICKETS_TREE (CozyLab fields). */
export function ticketPrepare(defs: TicketDef[]): Pick<CozyLab, 'prepare' | 'files' | 'setup'> {
  return {
    prepare: [...TICKETS_TREE, ...defs.flatMap((d) => d.prepare.prepare ?? [])],
    files: Object.assign({}, ...defs.map((d) => d.files ?? {})),
    async setup(s: LabSetup) { for (const d of defs) await d.prepare.setup?.(s); },
  };
}

/**
 * The exam task of one ticket (pool 'ticket'): its message as the prompt, one goal judged by `fixed` and `read`.
 * `extra` overrides fields of the task (another pool, `critical`, `apart`), `more` adds goals after that one.
 */
export function ticketTask(d: TicketDef, weight: number, extra: Partial<ExamTask> = {}, more: RealGoal[] = []): ExamTask {
  const goal: RealGoal = {
    id: `${d.id}-closed`,
    label: d.goal,
    on: 'cozystack',
    check: {
      when: (f: Facts) => d.fixed(cozy(f), 0) && d.read(cozy(f), 0),
      fail: [{ if: (f: Facts) => !!d.why?.(cozy(f), 0), say: bi('Обращение закрыто не тем путём, которого ждал клиент.', 'The ticket was closed in a way the customer did not ask for.') }],
    },
  };
  return { id: d.id, weight, pool: 'ticket', kind: 'real', real: { prompt: d.message, concepts: ['cozy.ticket-triage'], goals: [goal, ...more] }, ...extra } as ExamTask;
}
