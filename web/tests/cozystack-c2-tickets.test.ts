// Lab c2.tickets and the ticket generator (C2-DESIGN «Лабораторная «Десять
// обращений»», engine work item 11) without the platform: the lab's shape and
// texts, every ticket's preparation and its judgement on facts built after
// the goldens it rests on, the exam's pool `ticket`, and the queue runner of
// the engine (tickets.ts). The runs on the platform are in
// tests/cozystack-c2-tickets-e2e.test.ts.

import { beforeEach, describe, expect, it } from 'vitest';
import { parseAllDocuments } from 'yaml';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { ticketsLab, ticketPart } from '../src/blocks/cozystack/c2/labs/tickets-lab';
import { drawTickets, EXAM_TICKETS, LAB_TICKETS, NORDLINE, ORDERS_NS, ANALYTICS_NS, NORDLINE_DEV, ticketPrepare, ticketTask, TICKETS_TREE } from '../src/blocks/cozystack/c2/labs/tickets/pool';
import type { TicketDef } from '../src/blocks/cozystack/c2/labs/tickets/kit';
import { examFacts } from '../src/engine/cozystack-kw/stage';
import { recordEscalation, ticketState, ticketsFact, TicketQueue } from '../src/engine/cozystack-kw/tickets';
import { session } from '../src/engine/cozystack-kw/state/session';
import type { CozyFacts, CozyLab, TypedFact } from '../src/engine/cozystack-kw/lab-types';
import type { Bi } from '../src/core/i18n';
import { FORBIDDEN } from './cozystack-c1-shape';

const isBi = (x: unknown): x is Bi => !!x && typeof x === 'object' && typeof (x as Bi).ru === 'string' && typeof (x as Bi).en === 'string';
const COMMAND = /`(kubectl|psql|virtctl|curl|helm|flux|aws|cat|nano|git)\s[^`]+`/;
const NO_YO = /(^|[^а-яё])(еще|ее|все равно|расчет|отчет|счет|учет|черт|пришел|нашел|ушел|прошел)(?=[^а-яё]|$)/i;

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const T0 = 1000;
const typed = (line: string, out: string, extra: Partial<TypedFact> = {}): TypedFact => ({ line, out, at: T0 + 10, exit: 0, who: 'vellum-super-admin', ...extra });
const def = (id: string, pool: TicketDef[] = LAB_TICKETS) => pool.find((d) => d.id === id)!;
const tenant = (parentNs: string, name: string, cpu: string, ready = true) => ({ name, parentNs, namespace: `${parentNs}-${name}`, ready, quotas: { cpu }, nsExists: true, nsLabels: {}, quotaObject: null });
const app = (kind: string, name: string, ns: string, spec: Record<string, unknown> = {}, ready = true) => ({ kind, name, ns, ready: { status: (ready ? 'True' : 'False') as 'True' | 'False' }, workloadsReady: null, spec, managers: [], deleting: false });

/** Every text of a ticket, with where it is. */
function texts(d: TicketDef): { where: string; t: Bi }[] {
  const out = [{ where: `${d.id} title`, t: d.title }, { where: `${d.id} message`, t: d.message }, { where: `${d.id} goal`, t: d.goal }, { where: `${d.id} hint`, t: d.hint }];
  for (const b of d.blocks ?? []) {
    const w = b as unknown as { field?: { spec: { right: unknown } } };
    if (w.field && isBi(w.field.spec.right)) out.push({ where: `${d.id} field right`, t: w.field.spec.right });
  }
  return out;
}

describe('lab c2.tickets', () => {
  it('is registered with a ticket for every part, in order, ending with the OVN alert', () => {
    expect(C2_LABS['c2.tickets']).toBe(ticketsLab);
    expect(ticketsLab.parts.map((p) => p.id)).toEqual(ticketsLab.tickets!.map((t) => t.part));
    expect(ticketsLab.parts).toHaveLength(11);
    expect(LAB_TICKETS.map((d) => d.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(ticketsLab.platform).toBe('own');
    expect(ticketsLab.prepare).toEqual(TICKETS_TREE);
  });

  it('is bilingual, with Russian free of style findings and forbidden forms and English free of Cyrillic', () => {
    const findings: string[] = [];
    const all = [{ where: 'intro', t: ticketsLab.intro }, { where: 'title', t: ticketsLab.title }, ...[...LAB_TICKETS, ...EXAM_TICKETS].flatMap(texts)];
    for (const { where, t } of all) {
      expect(t.ru.trim(), where).toBeTruthy();
      expect(/[а-яё]/i.test(t.en), `${where}: ${t.en}`).toBe(false);
      for (const x of lintRuStyle(t.ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
      for (const [re, rule] of FORBIDDEN) if (re.test(t.ru)) findings.push(`${where}: ${rule}: ${t.ru.match(re)![0]}`);
      const yo = t.ru.match(NO_YO);
      if (yo) findings.push(`${where}: ё is missing: ${yo[2]}`);
    }
    expect(findings).toEqual([]);
  });

  it('gives no command in any message, hint or wrong-path text', () => {
    for (const d of [...LAB_TICKETS, ...EXAM_TICKETS]) for (const t of [d.message, d.hint]) for (const s of [t.ru, t.en]) expect(COMMAND.test(s), `${d.id}: ${s}`).toBe(false);
    for (const p of ticketsLab.parts) for (const g of p.goals) expect(g.hint, g.id).toBeTruthy();
  });

  it('attaches only English drafts and keeps every manifest parseable', () => {
    for (const [name, f] of Object.entries(ticketsLab.files ?? {})) expect(/[а-яё]/i.test(typeof f === 'string' ? f : f.en), name).toBe(false);
    for (const d of [...LAB_TICKETS, ...EXAM_TICKETS]) {
      for (const m of [...(d.prepare.prepare ?? []), ...Object.values(d.files ?? {})]) {
        if (typeof m !== 'string') continue;
        for (const doc of parseAllDocuments(m)) expect(doc.errors, `${d.id}: ${m.slice(0, 80)}`).toEqual([]);
      }
      expect(d.goldens.length, d.id).toBeGreaterThan(0);
    }
  });

  it('ticks a goal only after its ticket arrived and once the cause was read', () => {
    const d = def('t2-quota');
    const part = ticketPart(d, '0–10');
    const g = part.goals[0];
    const c = base();
    c.tenants = [tenant('tenant-vellum', 'orders', '5'), tenant(ORDERS_NS, 'ci', '2'), tenant(ORDERS_NS, 'load', '1'), tenant(ORDERS_NS, 'qa', '2')];
    expect(g.check({ c, done: new Map(), now: T0 + 50 }), 'not arrived').toBe(false);
    c.tickets = { open: d.id, items: [{ part: d.id, state: 'arrived', arrivedAt: T0, reads: [], changes: [] }], escalations: [] };
    expect(g.check({ c, done: new Map(), now: T0 + 50 }), 'no refusal read').toBe(false);
    expect(g.why!({ c, done: new Map(), now: T0 + 50 })?.en).toMatch(/do not show where you found the cause/);
  });
});

describe('the ten tickets on facts after their goldens', () => {
  it('1 access: forbidden for an admin, closed by the tenant’s super-admin group, not by a group of Vellum', () => {
    const d = def('t1-access');
    const c = base();
    expect(d.read(c, T0)).toBe(false);
    // Without --as-group the API server knows none of his groups, so a «no» says nothing of his level (r04 f5/2).
    c.accessChecks = [{ via: 'can-i', user: 'leon', groups: [], verb: 'create', resource: 'tenants.apps.cozystack.io', namespace: NORDLINE, allowed: false, who: 'vellum-super-admin', at: T0 + 5 }];
    expect(d.read(c, T0)).toBe(false);
    c.accessChecks[0].groups = [`${NORDLINE}-admin`, 'system:authenticated'];
    expect(d.read(c, T0)).toBe(true);
    c.identities = [{ realm: 'cozy', username: 'leon', enabled: true, groups: [`${NORDLINE}-admin`] }];
    expect(d.fixed(c, T0)).toBe(false);
    c.identities[0].groups = [`${NORDLINE}-admin`, `${NORDLINE}-super-admin`];
    expect(d.fixed(c, T0)).toBe(true);
    expect(d.why!(c, T0)).toBeUndefined();
    c.identities[0].groups = ['tenant-vellum-super-admin'];
    expect(d.why!(c, T0)?.en).toMatch(/whole tenant above/);
    const h = base();
    h.typed = [typed('kubectl create rolebinding leon -n tenant-vellum-nordline --clusterrole=admin --user=leon', 'rolebinding.rbac.authorization.k8s.io/leon created')];
    // A new RoleBinding is left alone by Helm (r03 ЭКС/32); a changed chart one is put back.
    expect(d.why!(h, T0)?.en).toMatch(/Helm leaves a new RoleBinding made by hand alone/);
    h.typed = [typed('kubectl apply -f rb.yaml', 'rolebinding.rbac.authorization.k8s.io/tenant-vellum-nordline-admin configured')];
    expect(d.why!(h, T0)?.en).toMatch(/put back to the chart’s template/);
  });

  it('2 quota: the refusal names the remainder; the field takes it; closed by a tenant that fits', () => {
    const d = def('t2-quota');
    const c = base();
    // Golden 01: «requested 5 exceeds the remaining "cpu" quota of 4 of the tenant owning namespace … (it allows 6, 2 already allocated …)».
    c.typed = [typed('kubectl apply -f qa.yaml', `The Tenant "qa" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 2 exceeds the remaining "cpu" quota of 1 of the tenant owning namespace ${ORDERS_NS} (it allows 4, 3 already allocated to other sub-tenants, 0 currently in use by its pool)`, { exit: 1 })];
    expect(d.read(c, T0)).toBe(true);
    const field = (d.blocks![0] as unknown as { field: { spec: { accept: (v: string, f?: unknown) => boolean } } }).field;
    expect(field.spec.accept('1', { c, done: new Map(), now: 0 })).toBe(true);
    expect(field.spec.accept('4', { c, done: new Map(), now: 0 })).toBe(false);
    c.tenants = [tenant('tenant-root', 'vellum', '80'), tenant('tenant-vellum', 'orders', '4'), tenant(ORDERS_NS, 'ci', '2'), tenant(ORDERS_NS, 'load', '1')];
    expect(d.fixed(c, T0)).toBe(false);
    // A smaller order than the customer asked for does not close the ticket (r05 ПРА-5/8).
    c.tenants.push(tenant(ORDERS_NS, 'qa', '1'));
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/may not shrink a customer’s order/);
    // Room taken from a running stand of the team does not either (r05 ПРА-5/1 for the tickets).
    c.tenants = [tenant('tenant-root', 'vellum', '80'), tenant('tenant-vellum', 'orders', '4'), tenant(ORDERS_NS, 'ci', '1'), tenant(ORDERS_NS, 'load', '1'), tenant(ORDERS_NS, 'qa', '2')];
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/quota of the stand `ci` was shrunk/);
    // The parent raised within vellum's pool: the tenant of the asked size.
    c.tenants = [tenant('tenant-root', 'vellum', '80'), tenant('tenant-vellum', 'orders', '5'), tenant(ORDERS_NS, 'ci', '2'), tenant(ORDERS_NS, 'load', '1'), tenant(ORDERS_NS, 'qa', '2')];
    expect(d.fixed(c, T0)).toBe(true);
    c.tenants = c.tenants.filter((x) => x.name !== 'load');
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/children that already share the quota was deleted/);
  });

  it('3 preflight: the exceeded quota of the check job is read; closed by the upgrade, not by a deletion', () => {
    const d = def('t3-preflight');
    const c = base();
    // transcripts/10: the Job event «Error creating: pods "postgres-reports-preflight-…" is forbidden: exceeded quota: tenant-quota».
    c.typed = [typed(`kubectl get events -n ${ANALYTICS_NS}`, 'Warning   FailedCreate   job/postgres-reports-preflight   Error creating: pods "postgres-reports-preflight-x7k2p" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=1, used: limits.cpu=1500m, limited: limits.cpu=2')];
    expect(d.read(c, T0)).toBe(true);
    c.apps = [app('Postgres', 'reports', ANALYTICS_NS, { resourcesPreset: 't1.small' })];
    c.releases = [{ name: 'postgres-reports', ns: ANALYTICS_NS, ready: { status: 'True', message: 'Helm upgrade succeeded for release tenant-vellum-analytics/postgres-reports.v2 with chart postgres@0.0.0' } }];
    expect(d.fixed(c, T0)).toBe(true);
    c.typed.push(typed(`kubectl delete postgres -n ${ANALYTICS_NS} reports`, 'postgres.apps.cozystack.io "reports" deleted'));
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/was deleted together with its data/);
  });

  it('4 import: ErrExceededQuota of the importer is read; closed by the loaded disk with the database kept', () => {
    const d = def('t4-import');
    const c = base();
    // stand-luks/06: the DataVolume's condition reason ErrExceededQuota.
    c.typed = [typed(`kubectl describe dv -n ${NORDLINE_DEV} vm-disk-legacy`, 'Bound   False   ErrExceededQuota   persistentvolumeclaims "importer-prime-…" is forbidden: exceeded quota: tenant-quota')];
    expect(d.read(c, T0)).toBe(true);
    c.dataVolumes = [{ name: 'vm-disk-legacy', ns: NORDLINE_DEV, phase: 'ImportInProgress', progress: '0.00%' }];
    expect(d.fixed(c, T0)).toBe(false);
    c.dataVolumes[0] = { name: 'vm-disk-legacy', ns: NORDLINE_DEV, phase: 'Succeeded', progress: '100.0%' };
    expect(d.fixed(c, T0)).toBe(true);
    c.typed.push(typed(`kubectl delete postgres catalog -n ${NORDLINE_DEV}`, 'deleted'));
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/must not|asked not to touch/);
    expect(d.why!(c, T0)?.en).toMatch(/Start the ticket again/);
    // Shrinking the database frees the quota just as well and is refused too (r05 ПРА-5/1).
    const s2 = base();
    s2.dataVolumes = [{ name: 'vm-disk-legacy', ns: NORDLINE_DEV, phase: 'Succeeded', progress: '100.0%' }];
    s2.apps = [app('Postgres', 'catalog', NORDLINE_DEV, { replicas: 1, resourcesPreset: 't1.micro' })];
    expect(d.fixed(s2, T0)).toBe(false);
    expect(d.why!(s2, T0)?.en).toMatch(/was shrunk to free quota/);
    s2.apps = [app('Postgres', 'catalog', NORDLINE_DEV, { replicas: 3, resourcesPreset: 't1.micro' })];
    expect(d.fixed(s2, T0)).toBe(true);
  });

  it('5 bucket: closed by the credentials Secret seen in the tenant', () => {
    const d = def('t5-bucket');
    const ns = `${NORDLINE}-media`;
    const c = base();
    c.typed = [typed(`kubectl get tenantsecrets -n ${ns}`, 'NAME                           AGE\nkubeconfig-tenant-vellum-nordline-media   5m')];
    expect(d.read(c, T0)).toBe(true);
    c.bucketKeys = [{ ns, bucket: 'assets', user: 'uploader', secret: 'bucket-assets-uploader-credentials', present: false }];
    expect(d.fixed(c, T0)).toBe(false);
    c.bucketKeys[0].present = true;
    expect(d.fixed(c, T0)).toBe(false);
    c.typed.push(typed(`kubectl get tenantsecrets -n ${ns}`, 'NAME AGE\nbucket-assets-uploader-credentials 10s'));
    expect(d.fixed(c, T0)).toBe(true);
  });

  it('6 restore: the missing target is read; closed by a restored database with three orders', () => {
    const d = def('t6-restore');
    const c = base();
    // Golden 03, restore of a deleted application.
    c.typed = [typed('kubectl get restorejob -n tenant-vellum-nordline -o yaml', `message: 'target Postgres application not found: ${NORDLINE}/shop (deploy it before requesting a copy restore)'`)];
    expect(d.read(c, T0)).toBe(true);
    c.apps = [app('Postgres', 'shop', NORDLINE, { size: '1Gi' })];
    c.restoreJobs = [{ namespace: NORDLINE, name: 'shop-back', backup: 'shop-1', target: 'shop', recoveryTime: '', phase: 'Succeeded' }];
    c.sql = { [`${NORDLINE}/postgres-shop`]: { orders: 0 } };
    expect(d.fixed(c, T0)).toBe(false);
    c.sql = { [`${NORDLINE}/postgres-shop`]: { orders: 3 } };
    expect(d.fixed(c, T0)).toBe(true);
    // A larger volume is a valid target: cnpgstrategy_controller.go:2021–2047 checks only the major version (r03 ЭКС/6).
    c.apps = [app('Postgres', 'shop', NORDLINE, { size: '5Gi' })];
    expect(d.fixed(c, T0)).toBe(true);
    expect(d.why!(c, T0)).toBeUndefined();
    c.apps = [app('Postgres', 'shop', NORDLINE, { size: '1Gi', version: 'v17' })];
    expect(d.why!(c, T0)?.en).toMatch(/MajorVersionMismatch/);
    c.apps = [app('Postgres', 'shop', NORDLINE, { size: '512Mi' })];
    expect(d.why!(c, T0)?.en).toMatch(/no smaller than before/);
    // The backup deleted before the restore: the ticket cannot close any more, and the learner is told how to start again.
    const g = base();
    g.typed = [typed(`kubectl delete backup -n ${NORDLINE} shop-1`, 'backup.backups.cozystack.io "shop-1" deleted')];
    expect(d.why!(g, T0)?.en).toMatch(/could not be brought back[\s\S]*Start the ticket again/);
  });

  it('7 backup: BackupClassNotFound is read; closed by the plan on cozy-default and a fresh backup', () => {
    const d = def('t7-backup');
    const c = base();
    // workshop-labs/01: «BackupClass "default" not found; the platform may still be bootstrapping».
    c.typed = [typed(`kubectl describe backupjob -n ${ANALYTICS_NS}`, 'Reason: BackupClassNotFound  Message: BackupClass "default" not found; the platform may still be bootstrapping')];
    expect(d.read(c, T0)).toBe(true);
    c.plans = [{ namespace: ANALYTICS_NS, name: 'reports-nightly', kind: 'Postgres', app: 'reports', backupClassName: 'default', scheduleType: 'cron', cron: '0 23 * * *' }];
    c.backupJobs = [{ namespace: ANALYTICS_NS, name: 'now', kind: 'Postgres', app: 'reports', backupClassName: 'cozy-default', phase: 'Succeeded', plan: '' }];
    expect(d.fixed(c, T0)).toBe(false);
    c.plans[0].backupClassName = 'cozy-default';
    expect(d.fixed(c, T0)).toBe(true);
    c.plans = [];
    c.typed.push(typed(`kubectl delete plan -n ${ANALYTICS_NS} reports-nightly`, 'deleted'));
    expect(d.why!(c, T0)?.en).toMatch(/plan is deleted/);
  });

  it('8 pool: both versions seen; closed by the pool pinned to the cluster’s minor, not by moving the cluster', () => {
    const d = def('t8-pool');
    const c = base();
    const cluster = (app: string, cp: string, pool: string, md: string, machine: string) => ({
      name: 'front', ns: NORDLINE, controlPlane: cp, nodes: [], inside: {} as never,
      versions: { app, controlPlane: cp, controlPlaneReady: true, pools: [{ name: 'front-workers', version: pool, machineDeployment: md, ready: 1, replicas: 1 }] },
      machines: [{ name: 'm1', pool: 'kubernetes-front-workers', version: machine, created: 1, running: 2 }],
    });
    c.clusters = [cluster('v1.34', 'v1.34.9', 'v1.35', 'v1.35.6', 'v1.35.6')] as never;
    // Golden 04: KamajiControlPlane v1.34.9, MachineDeployment v1.35.6.
    c.typed = [typed(`kubectl get kamajicontrolplane,machinedeployment -n ${NORDLINE}`, 'kubernetes-front   v1.34.9   true   true\nkubernetes-front-workers   kubernetes-front   Running   v1.35.6')];
    expect(d.read(c, T0)).toBe(true);
    expect(d.fixed(c, T0)).toBe(false);
    c.clusters = [cluster('v1.34', 'v1.34.9', 'v1.34', 'v1.34.9', 'v1.34.9')] as never;
    expect(d.fixed(c, T0)).toBe(true);
    c.clusters = [cluster('v1.35', 'v1.35.6', 'v1.35', 'v1.35.6', 'v1.35.6')] as never;
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/has to catch up, not the cluster/);
  });

  it('9 console: the refused console is read; closed by the use group only', () => {
    const d = def('t9-console');
    const c = base();
    c.accessChecks = [{ via: 'sar', user: 'oskar', groups: [`${NORDLINE}-view`], verb: 'get', resource: 'virtualmachineinstances.subresources.kubevirt.io', namespace: NORDLINE, allowed: false, who: 'vellum-super-admin', at: T0 + 3 }];
    expect(d.read(c, T0)).toBe(true);
    c.identities = [{ realm: 'cozy', username: 'oskar', enabled: true, groups: [`${NORDLINE}-view`, `${NORDLINE}-use`] }];
    expect(d.fixed(c, T0)).toBe(true);
    c.identities[0].groups.push(`${NORDLINE}-admin`);
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/lowest level that opens the console/);
  });

  it('10 NATS: the deleted package is read; closed by the kind back and the release kept', () => {
    const d = def('t10-nats');
    const c = base();
    // Golden 07: «packages.cozystack.io "cozystack.nats-application" not found».
    c.typed = [typed('kubectl get package cozystack.nats-application', 'Error from server (NotFound): packages.cozystack.io "cozystack.nats-application" not found', { exit: 1 })];
    expect(d.read(c, T0)).toBe(true);
    c.bundles = { enabled: [], disabled: ['cozystack.nats-application'] };
    c.catalog = { kinds: ['NATS'], instanceTypes: [], images: [] } as never;
    c.releases = [{ name: 'nats-events', ns: NORDLINE, ready: { status: 'True' } }];
    c.apps = [app('NATS', 'events', NORDLINE)];
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/still switched off[\s\S]*does not belong to the platform release/);
    c.bundles.disabled = [];
    expect(d.fixed(c, T0)).toBe(true);
    c.releases = [];
    expect(d.why!(c, T0)?.en).toMatch(/release `nats-events` is deleted/);
  });

  it('11 OVN: closed only by an escalation that names the node and the alert; a repair is told', () => {
    const d = def('t11-ovn');
    const c = base();
    c.typed = [typed('kubectl get nodes -o wide', 'srv3   Ready   <none>   1h   v1.35.6   192.168.100.13')];
    expect(d.read(c, T0)).toBe(true);
    // A read of the nodes that does not tie the alert's address to a node does not count (r05 ПРА-5/3).
    const r = base();
    r.typed = [typed('kubectl get nodes', 'srv3   Ready   <none>   1h   v1.35.6')];
    expect(d.read(r, T0)).toBe(false);
    c.tickets = { open: d.id, items: [], escalations: [{ part: d.id, note: 'please look', who: 'vellum-super-admin', at: T0 + 20 }] };
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/will not learn from it which node/);
    // A copy of the alert's own text names the address and «OVN» but not the node nor anything seen: not enough.
    c.tickets.escalations.push({ part: d.id, note: '[warning] OVNMemberNotConnected — OVN sb member not connected. Member 9b7d (ip=192.168.100.13) reports no cluster connectivity.', who: 'vellum-super-admin', at: T0 + 25 });
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.message.en).toContain('OVN sb member not connected');
    c.tickets.escalations.push({ part: d.id, note: 'OVNMemberNotConnected since 03:09 UTC on srv3 (192.168.100.13): node Ready, kube-ovn pods Running, customers unaffected so far', who: 'vellum-super-admin', at: T0 + 30 });
    expect(d.fixed(c, T0)).toBe(true);
    c.typed.push(typed('kubectl delete pod -n cozy-kubeovn ovn-central-abc', 'pod "ovn-central-abc" deleted'));
    expect(d.why!(c, T0)?.en).toMatch(/which the platform administrator runs/);
  });
});

describe('the exam’s pool ticket', () => {
  it('has one variant per row 1–10 with ids and namespaces of its own', () => {
    expect(EXAM_TICKETS.map((d) => d.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const ids = new Set([...LAB_TICKETS, ...EXAM_TICKETS].map((d) => d.id));
    expect(ids.size).toBe(LAB_TICKETS.length + EXAM_TICKETS.length);
    // A variant differs from the lab’s ticket of the same row in what the customer names.
    for (const e of EXAM_TICKETS) expect(e.message.en, e.id).not.toBe(LAB_TICKETS.find((l) => l.row === e.row)!.message.en);
  });

  it('draws two tickets of different rows that touch different namespaces, the same for one seed', () => {
    const pairs = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const two = drawTickets(seed);
      expect(two, String(seed)).toHaveLength(2);
      expect(two[0].row).not.toBe(two[1].row);
      expect(two[0].touches.some((t) => two[1].touches.includes(t)), `${seed}: ${two.map((d) => d.id)}`).toBe(false);
      expect(drawTickets(seed).map((d) => d.id)).toEqual(two.map((d) => d.id));
      pairs.add(two.map((d) => d.id).sort().join('+'));
    }
    expect(pairs.size).toBeGreaterThan(10);
  });

  it('prepares the drawn tickets after the tree and judges each by its facts', async () => {
    const two = [def('e-quota', EXAM_TICKETS), def('e-nats', EXAM_TICKETS)];
    const p = ticketPrepare(two);
    expect(p.prepare!.slice(0, TICKETS_TREE.length)).toEqual(TICKETS_TREE);
    expect(Object.keys(p.files!)).toEqual(['ml.yaml']);
    const task = ticketTask(two[1], 3);
    expect(task).toMatchObject({ id: 'e-nats', pool: 'ticket', kind: 'real', weight: 3 });
    const goal = (task as unknown as { real: { goals: { check: { when: (f: unknown) => boolean } }[] } }).real.goals[0];
    const c = base();
    expect(goal.check.when(examFacts(c))).toBe(false);
    c.typed = [typed('kubectl get package cozystack.nats-application', 'packages.cozystack.io "cozystack.nats-application" not found', { exit: 1 })];
    c.bundles = { enabled: [], disabled: [] };
    c.catalog = { kinds: ['NATS'], instanceTypes: [], images: [] } as never;
    c.releases = [{ name: 'nats-bus', ns: ORDERS_NS, ready: { status: 'True' } }];
    c.apps = [app('NATS', 'bus', ORDERS_NS)];
    expect(goal.check.when(examFacts(c))).toBe(true);
  });
});

describe('the queue runner (engine tickets.ts)', () => {
  beforeEach(() => { session.tickets = {}; });

  const fakeLab = (early?: boolean): CozyLab => {
    const prepared: string[] = [];
    return {
      id: 'test.queue', title: { ru: 'т', en: 't' }, intro: { ru: 'т', en: 't' },
      parts: ['a', 'b', 'c'].map((id) => ({ id, title: { ru: id, en: id }, body: [], goals: [{ id: `${id}-g`, text: { ru: id, en: id }, check: () => false }] })),
      tickets: ['a', 'b', 'c'].map((part) => ({ part, ...(part === 'c' && early !== undefined ? { early } : {}), async setup() { prepared.push(part); } })),
      prepared,
    } as unknown as CozyLab;
  };
  const home = { tab: {} as never, files: {}, identity: 'platform-admin' } as never;

  it('prepares ahead, lets a ticket arrive only after the previous one is closed and keeps the times in the session', async () => {
    const lab = fakeLab();
    let now = 100;
    const q = new TicketQueue(home, lab, () => now);
    const done = new Map<string, number>();
    q.tick(done); await q.idle();
    expect(ticketState(lab.id).prepared.a).toBe(100);
    now = 200; q.tick(done); await q.idle();
    expect(ticketState(lab.id).arrived.a).toBe(200);
    // b is prepared while a is open, but does not arrive.
    expect(ticketState(lab.id).prepared.b).toBeDefined();
    now = 300; q.tick(done);
    expect(q.arrived(1)).toBe(false);
    done.set('a-g', 350);
    now = 400; q.tick(done); await q.idle();
    expect(ticketState(lab.id).closed.a).toBe(350);
    expect(ticketState(lab.id).arrived.b).toBe(400);
    expect(q.arrived(1)).toBe(true);
    const f = q.fact([
      { line: 'kubectl get tenants -A', at: 250, exit: 0, out: '', who: 'x' },
      { line: 'kubectl apply -f qa.yaml', at: 260, exit: 0, out: '', who: 'x' },
      { line: 'kubectl get pods', at: 380, exit: 0, out: '', who: 'x' },
    ]);
    expect(f.open).toBe('b');
    expect(f.items[0]).toMatchObject({ part: 'a', state: 'closed', reads: ['kubectl get tenants -A'], changes: ['kubectl apply -f qa.yaml'] });
    expect(f.items[2].state).toMatch(/waiting|preparing/);
  });

  it('holds a ticket marked early: false until the one before it is closed', async () => {
    const lab = fakeLab(false);
    let now = 1;
    const q = new TicketQueue(home, lab, () => now);
    const done = new Map<string, number>();
    for (let i = 0; i < 4; i++) { now++; q.tick(done); await q.idle(); }
    done.set('a-g', now);
    for (let i = 0; i < 3; i++) { now++; q.tick(done); await q.idle(); }
    expect(ticketState(lab.id).arrived.b).toBeDefined();
    expect(ticketState(lab.id).prepared.c).toBeUndefined();
    done.set('b-g', now);
    for (let i = 0; i < 3; i++) { now++; q.tick(done); await q.idle(); }
    expect(ticketState(lab.id).arrived.c).toBeDefined();
  });

  it('records escalations into the fact', () => {
    recordEscalation('test.queue', 'c', 'OVN alert on srv3', 'vellum-super-admin', 9);
    expect(ticketsFact(fakeLab(), []).escalations).toEqual([{ part: 'c', note: 'OVN alert on srv3', who: 'vellum-super-admin', at: 9 }]);
  });
});

describe('the ticket queue gives nothing away (review round 29.12.2026)', () => {
  it('does not name what it prepares in a lab with a queue (СХЕ-6/4)', async () => {
    const src = (await import('node:fs')).readFileSync('src/engine/cozystack-kw/stage.ts', 'utf8');
    // The preparation line of a queue lab and the toast of the queue carry no detail of the next fault.
    expect(src).toMatch(/status\(quiet \? t\(L\.preparing\)/);
    expect(src).toMatch(/new TicketQueue\([^\n]*\(\) => \{ toast\.textContent = t\(L\.nextTicket\); \}/);
  });
  it('says «the ticket queue», not «on the left», and shows a sample with the story’s names (СХЕ-8/1)', () => {
    expect(`${ticketsLab.intro.ru} ${ticketsLab.intro.en}`).not.toMatch(/слева|on the left/);
    expect(ticketsLab.sample!.output).toContain('tenant-vellum-nordline');
    expect(ticketsLab.sample!.output).not.toMatch(/c2rec|acme/);
  });
});
