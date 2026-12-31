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
import { LAB_TICKETS, NORDLINE, ORDERS_NS, ANALYTICS_NS, NORDLINE_DEV, ticketTask, TICKETS_TREE } from '../src/blocks/cozystack/c2/labs/tickets/pool';
import { BEYOND_TICKETS } from '../src/blocks/cozystack/c2/labs/tickets/beyond';
import type { TicketDef } from '../src/blocks/cozystack/c2/labs/tickets/kit';
import { examFacts } from '../src/engine/cozystack-kw/stage';
import { recordEscalation, ticketState, ticketsFact, TicketQueue } from '../src/engine/cozystack-kw/tickets';
import { session } from '../src/engine/cozystack-kw/state/session';
import type { CozyFacts, CozyLab, TypedFact } from '../src/engine/cozystack-kw/lab-types';
import type { Bi } from '../src/core/i18n';
import { FORBIDDEN } from './cozystack-c1-shape';
import { NETWORK_CRDS } from '../src/engine/cozystack-kw/net/crds';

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
    expect(ticketsLab.parts).toHaveLength(13);
    expect(LAB_TICKETS.map((d) => d.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 11]);
    expect(ticketsLab.platform).toBe('own');
    expect(ticketsLab.prepare).toEqual(TICKETS_TREE);
  });

  it('is bilingual, with Russian free of style findings and forbidden forms and English free of Cyrillic', () => {
    const findings: string[] = [];
    const all = [{ where: 'intro', t: ticketsLab.intro }, { where: 'title', t: ticketsLab.title }, ...[...LAB_TICKETS, ...BEYOND_TICKETS].flatMap(texts)];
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
    for (const d of [...LAB_TICKETS, ...BEYOND_TICKETS]) for (const t of [d.message, d.hint]) for (const s of [t.ru, t.en]) expect(COMMAND.test(s), `${d.id}: ${s}`).toBe(false);
    for (const p of ticketsLab.parts) for (const g of p.goals) expect(g.hint, g.id).toBeTruthy();
  });

  it('attaches only English drafts and keeps every manifest parseable', () => {
    for (const [name, f] of Object.entries(ticketsLab.files ?? {})) expect(/[а-яё]/i.test(typeof f === 'string' ? f : f.en), name).toBe(false);
    for (const d of [...LAB_TICKETS, ...BEYOND_TICKETS]) {
      for (const m of [...(d.prepare.prepare ?? []), ...Object.values(d.files ?? {})]) {
        if (typeof m !== 'string') continue;
        for (const doc of parseAllDocuments(m)) expect(doc.errors, `${d.id}: ${m.slice(0, 80)}`).toEqual([]);
      }
    }
    // The lab's tickets rest on goldens; the exam's tickets beyond the course rest on the v1.8.0 field descriptions (beyond.ts).
    for (const d of LAB_TICKETS) expect(d.goldens.length, d.id).toBeGreaterThan(0);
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

describe('the tickets on facts after their goldens', () => {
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
    expect(d.why!(c, T0)?.en).toMatch(/quota of the environment `ci` was shrunk/);
    // The parent raised within vellum's pool: the tenant of the asked size.
    c.tenants = [tenant('tenant-root', 'vellum', '80'), tenant('tenant-vellum', 'orders', '5'), tenant(ORDERS_NS, 'ci', '2'), tenant(ORDERS_NS, 'load', '1'), tenant(ORDERS_NS, 'qa', '2')];
    expect(d.fixed(c, T0)).toBe(true);
    c.tenants = c.tenants.filter((x) => x.name !== 'load');
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/child tenants that already share the quota was deleted/);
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
    expect(d.why!(c, T0)?.en).toMatch(/Restart the open ticket/);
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
    expect(d.why!(g, T0)?.en).toMatch(/could not be brought back[\s\S]*Restart the open ticket/);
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

  it('9 console: reads the cause from the answers a real platform gives (p33 Аушра)', () => {
    const d = def('t9-console');
    const view = `${NORDLINE}-view`;
    // A single kubectl auth can-i about the console says «no» on every level of Cozystack 1.8.0 (golden 02:68–79), so it is no evidence, and the goal says why.
    const c = base();
    c.identities = [{ realm: 'cozy', username: 'oskar', enabled: true, groups: [`${NORDLINE}-use`] }];
    c.typed = [typed(`kubectl auth can-i get virtualmachineinstances.subresources.kubevirt.io --subresource=console -n ${NORDLINE} --as=oskar --as-group=${view}`, 'no')];
    expect(d.read(c, T0)).toBe(false);
    expect(d.fixed(c, T0)).toBe(true);
    expect(d.why!(c, T0)?.en).toMatch(/on every level, even `admin`/);
    // A SubjectAccessReview printed with jsonpath: the shell remembered whose review it was and its answer.
    c.accessChecks = [{ via: 'sar', user: 'oskar', groups: [view, 'system:authenticated'], verb: 'get', resource: 'virtualmachineinstances.subresources.kubevirt.io/console', namespace: NORDLINE, allowed: false, who: 'platform-admin', at: T0 + 5 }];
    expect(d.read(c, T0)).toBe(true);
    expect(d.why!(c, T0)).toBeUndefined();
    // The full list of the view level's rights, without the console line.
    const list = base();
    list.typed = [typed(`kubectl auth can-i --list --as=oskar --as-group=${view} --as-group=system:authenticated -n ${NORDLINE}`, 'Resources   Non-Resource URLs   Resource Names   Verbs\npods   []   []   [get list watch]')];
    expect(d.read(list, T0)).toBe(true);
    // The same list of the use level shows the console line: no evidence that the manager's level lacks it.
    list.typed = [typed(`kubectl auth can-i --list --as=oskar --as-group=${NORDLINE}-use -n ${NORDLINE}`, 'Resources   Non-Resource URLs   Resource Names   Verbs\nvirtualmachineinstances.subresources.kubevirt.io/console   []   []   [get list]')];
    expect(d.read(list, T0)).toBe(false);
    // virtctl console refused as the manager himself.
    const vc = base();
    vc.typed = [typed(`virtctl console -n ${NORDLINE} vm-instance-legacy`, `Can't access VMI vm-instance-legacy: virtualmachineinstances.subresources.kubevirt.io "vm-instance-legacy" is forbidden: User "https://keycloak.example.org/realms/cozy#oskar" cannot get resource "virtualmachineinstances/console" in API group "subresources.kubevirt.io" in the namespace "${NORDLINE}"`, { who: 'kc:oskar', exit: 1 })];
    expect(d.read(vc, T0)).toBe(true);
  });

  it('10 NATS: the deleted package is read; closed by the package back in the platform values, its Package owned by the release', () => {
    const d = def('t10-nats');
    const c = base();
    // Golden 07: «packages.cozystack.io "cozystack.nats-application" not found».
    c.typed = [typed('kubectl get package cozystack.nats-application', 'Error from server (NotFound): packages.cozystack.io "cozystack.nats-application" not found', { exit: 1 })];
    expect(d.read(c, T0)).toBe(true);
    // A Package made by hand while the package is still switched off: the kind is back, the release does not manage it.
    c.bundles = { enabled: [], disabled: ['cozystack.nats-application'] };
    c.catalog = { kinds: ['NATS'], instanceTypes: [], images: [] } as never;
    c.packages = [{ name: 'cozystack.nats-application', variant: 'default', ready: null, dependencies: {}, releases: [], keep: false, ownedByPlatform: false, values: {} }];
    c.releases = [{ name: 'nats-events', ns: NORDLINE, ready: { status: 'True' } }];
    c.apps = [app('NATS', 'events', NORDLINE)];
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/still switched off[\s\S]*the platform release does not manage it/);
    // stand-c2-2026-12-30/02: helm-controller v1.5.0 adopts the object made by hand; no deletion order is taught.
    expect(d.why!(c, T0)?.en).toMatch(/adopts the hand-made Package without an error/);
    expect(d.why!(c, T0)?.en).not.toMatch(/First delete the Package/);
    c.bundles.disabled = [];
    expect(d.fixed(c, T0)).toBe(false);
    c.packages[0].ownedByPlatform = true;
    expect(d.fixed(c, T0)).toBe(true);
    c.releases = [];
    expect(d.why!(c, T0)?.en).toMatch(/release `nats-events` is deleted/);
  });

  it('12 address: the refused LoadBalancer is read; closed by one address in the quota, not by removing the key', () => {
    const d = def('t12-address');
    const c = base();
    // stand-recheck-2026-12-24/04: the HelmRelease message of the refused external Service.
    c.typed = [typed('kubectl get hr -n tenant-vellum-analytics postgres-bi', 'postgres-bi   2m   False   Helm install failed for release tenant-vellum-analytics/postgres-bi with chart postgres@0.0.0: services "postgres-bi-external-write" is forbidden: exceeded quota: tenant-quota, requested: services.loadbalancers=1, used: services.loadbalancers=0, limited: services.loadbalancers=0')];
    expect(d.read(c, T0)).toBe(true);
    expect(d.read({ ...base(), typed: [typed('kubectl get postgres -n tenant-vellum-analytics', 'bi   False   True   2m')] } as CozyFacts, T0)).toBe(false);
    const quotaOf = (q: Record<string, string>) => [{ ...tenant('tenant-vellum', 'analytics', '6'), quotas: q }];
    c.tenants = quotaOf({ cpu: '6', 'services.loadbalancers': '0' }) as never;
    c.apps = [app('Postgres', 'bi', ANALYTICS_NS, { external: true }, false)];
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)).toBeUndefined();
    c.tenants = quotaOf({ cpu: '6', 'services.loadbalancers': '1' }) as never;
    c.apps = [app('Postgres', 'bi', ANALYTICS_NS, { external: true })];
    c.services = [{ ns: ANALYTICS_NS, name: 'postgres-bi-external-write', type: 'LoadBalancer', addresses: ['192.168.100.101'] }];
    expect(d.fixed(c, T0)).toBe(true);
    // Without the key the addresses are not counted at all (packages/apps/tenant/README.md:113, 125).
    c.tenants = quotaOf({ cpu: '6' }) as never;
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/no longer counted for this tenant at all/);
    c.tenants = quotaOf({ cpu: '6', 'services.loadbalancers': '1' }) as never;
    c.apps = [app('Postgres', 'bi', ANALYTICS_NS, { external: false })];
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/External access of the database `bi` is switched off/);
  });

  it('13 domain: the publishing ingress and its address are read; the field takes that address; nothing on the platform changes', () => {
    const d = def('t13-domain');
    const c = base();
    const labels = (ingress: string, host = 'nordline.example.net') => [{ ...tenant('tenant-vellum', 'nordline', '60'), nsLabels: { 'namespace.cozystack.io/ingress': ingress, 'namespace.cozystack.io/host': host } }];
    c.tenants = labels('tenant-root') as never;
    c.services = [{ ns: 'tenant-root', name: 'root-ingress-controller', type: 'LoadBalancer', addresses: ['192.168.100.100'] }];
    const field = (d.blocks![0] as unknown as { field: { spec: { accept: (v: string, f?: unknown) => boolean } } }).field;
    expect(field.spec.accept('192.168.100.100', { c, done: new Map(), now: 0 })).toBe(true);
    expect(field.spec.accept('192.168.100.13', { c, done: new Map(), now: 0 })).toBe(false);
    expect(d.read(c, T0)).toBe(false);
    // transcripts/02:39: the label in --show-labels; then the controller's Service with its address.
    c.typed = [typed('kubectl get ns tenant-vellum-nordline --show-labels', 'tenant-vellum-nordline   Active   1h   namespace.cozystack.io/host=nordline.example.net,namespace.cozystack.io/ingress=tenant-root')];
    expect(d.read(c, T0)).toBe(false);
    c.typed.push(typed('kubectl get svc -n tenant-root', 'root-ingress-controller   LoadBalancer   10.96.0.20   192.168.100.100   80:31080/TCP,443:31443/TCP   1h', { who: 'platform-admin' }));
    expect(d.read(c, T0)).toBe(true);
    expect(d.fixed(c, T0)).toBe(true);
    expect(d.why!(c, T0)).toBeUndefined();
    // The -L column reads as well.
    expect(d.read({ ...c, typed: [typed('kubectl get ns tenant-vellum-nordline -L namespace.cozystack.io/ingress', 'NAME                     STATUS   AGE   INGRESS\ntenant-vellum-nordline   Active   1h    tenant-root'), c.typed[1]] } as CozyFacts, T0)).toBe(true);
    c.tenants = labels('tenant-vellum-nordline') as never;
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/An ingress of its own is switched on for Nordline/);
    c.tenants = labels('tenant-root', 'nordline.vellum.cloud.example.org') as never;
    expect(d.fixed(c, T0)).toBe(false);
    expect(d.why!(c, T0)?.en).toMatch(/host of the customer’s tenant was changed/);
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

describe('the exam’s pool ticket (beyond the course)', () => {
  it('has tickets of their own rows, ids and namespaces, none of them a lab ticket', () => {
    expect(BEYOND_TICKETS.length).toBeGreaterThanOrEqual(3);
    expect(new Set(BEYOND_TICKETS.map((d) => d.row)).size).toBe(BEYOND_TICKETS.length);
    const ids = new Set([...LAB_TICKETS, ...BEYOND_TICKETS].map((d) => d.id));
    expect(ids.size).toBe(LAB_TICKETS.length + BEYOND_TICKETS.length);
    const labNs = new Set(LAB_TICKETS.flatMap((d) => d.touches));
    for (const d of BEYOND_TICKETS) for (const t of d.touches) expect(labNs.has(t), `${d.id}: ${t}`).toBe(false);
    for (const d of BEYOND_TICKETS) expect(d.message.en, d.id).not.toBe(LAB_TICKETS.find((l) => l.row === d.row)!.message.en);
  });

  it('closes a ticket only when the field is set and its description was read', () => {
    const audit = BEYOND_TICKETS.find((d) => d.id === 'e-audit')!;
    const task = ticketTask(audit, 8, { beyond: true });
    expect(task).toMatchObject({ id: 'e-audit', pool: 'ticket', kind: 'real', weight: 8, beyond: true });
    const goal = (task as unknown as { real: { goals: { check: { when: (f: unknown) => boolean } }[] } }).real.goals[0];
    const ns = 'tenant-vellum-treasury';
    const c = base();
    c.apps = [app('Postgres', 'journal', ns, { audit: { enabled: true } })];
    expect(goal.check.when(examFacts(c))).toBe(false);
    c.typed = [typed('kubectl explain postgres.spec.audit', 'FIELD: audit <Object>\n  enabled <boolean>\n    Enable PostgreSQL auditing. Loads the pgaudit extension')];
    expect(goal.check.when(examFacts(c))).toBe(true);
    c.apps = [app('Postgres', 'journal', ns, { audit: { enabled: true, log: 'write' } })];
    expect(goal.check.when(examFacts(c))).toBe(false);
    expect(audit.why!(c, 0)?.en).toMatch(/schema changes or permission grants/);

    const pre = BEYOND_TICKETS.find((d) => d.id === 'e-prewarm')!;
    const p = base();
    p.typed = [typed('kubectl explain postgres.spec.postgresql', 'sharedPreloadLibraries <[]string>\n    Libraries loaded at server start, restricted to an allowlist')];
    p.apps = [app('Postgres', 'warehouse', 'tenant-vellum-reporting', { postgresql: { parameters: { shared_preload_libraries: 'pg_prewarm' } } })];
    expect(pre.fixed(p, 0)).toBe(false);
    expect(pre.why!(p, 0)?.en).toMatch(/blocked parameters/);
    p.apps = [app('Postgres', 'warehouse', 'tenant-vellum-reporting', { postgresql: { sharedPreloadLibraries: ['pg_prewarm'] } })];
    expect(pre.fixed(p, 0) && pre.read(p, 0)).toBe(true);

    const tls = BEYOND_TICKETS.find((d) => d.id === 'e-redis-tls')!;
    const r = base();
    r.apps = [app('Redis', 'tokens', 'tenant-vellum-sessions', { tls: { enabled: true } })];
    r.typed = [typed('kubectl explain redis.spec.tls', 'enabled <boolean>\n    Enable TLS for Redis and Sentinel connections. Disabled unless set.')];
    expect(tls.fixed(r, 0) && tls.read(r, 0)).toBe(true);
    // v1.8.0 refuses TLS on an existing RedisFailover: the patched order is not ready and the hint says so.
    r.apps[0] = { ...r.apps[0], ready: { type: 'Ready', status: 'False', reason: 'UpgradeFailed', message: 'TLS cannot be enabled or disabled on an existing RedisFailover; create a new one' } } as typeof r.apps[number];
    expect(tls.fixed(r, 0)).toBe(false);
    expect(tls.why!(r, 0)?.en).toMatch(/cannot be turned on for a running Redis/);
  });

  it('asks for fields no lesson of courses C0–C2 names', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const root = join(__dirname, '../src/blocks/cozystack');
    const skip = /c2\/(exam\.ts|labs\/exam-tasks\.ts|labs\/tickets\/beyond\.ts)$/;
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts') && !skip.test(p.replace(/\\/g, '/'))) files.push(p); } };
    for (const c of ['c0', 'c1', 'c2']) walk(join(root, c));
    const text = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const field of ['pgaudit', 'sharedPreloadLibraries', 'pg_prewarm', 'tls.enabled', 'Enable TLS for Redis']) expect(text.includes(field), field).toBe(false);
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

describe('the platform can install what the beyond tickets render', () => {
  // Redis with tls.enabled renders two cert-manager Issuers (v1.8.0
  // packages/apps/redis/templates/certmanager.yaml); without the Issuer kind the
  // release never installs (e2e variant B, review round 29.12.2026).
  it('serves the cert-manager Issuer and ClusterIssuer kinds', () => {
    const kinds = NETWORK_CRDS.map((c) => `${c.spec.names.kind}/${c.spec.scope}`);
    expect(kinds).toContain('Issuer/Namespaced');
    expect(kinds).toContain('ClusterIssuer/Cluster');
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
