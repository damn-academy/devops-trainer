// Lab c2.tickets end to end on the in-tab Cozystack under Node: the platform
// boots fresh, the lab's tree is prepared as the stage prepares it, and the
// queue runner of the engine (tickets.ts) prepares every ticket in the
// background and lets it arrive once the one before it is closed, as the
// stage does every round. Each ticket is closed on the intended path through
// the learner's doors (the terminal as the chosen identity, the answer field,
// the escalation), and wrong paths get their hint without closing the
// ticket. The tickets arrive in the queue order of tickets-lab.ts (QUEUE), not
// in the order of the lesson's table. The queue is split into three groups,
// one per process; a group marks the tickets before it as closed, so its
// first ticket is prepared first:
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-tickets-e2e.test.ts -t "c2.tickets A" --maxWorkers=1
//   (… -t "c2.tickets B", … -t "c2.tickets C"; -t c2.tickets runs all three, one after another)
// Tickets 12 (address) and 13 (domain) were added in review round 29.12.2026 (r03 ЭКС/37).

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from '../src/engine/cozystack-kw/lab-types';
import { recordEscalation, ticketState, TicketQueue } from '../src/engine/cozystack-kw/tickets';
import { enabled, harness, type Harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

const C2_WALK = !!process.env.C2_WALK;
if (!C2_WALK) hardTimeout('cozystack-c2-tickets-e2e', 3 * 60 * 60_000);

const NORDLINE = 'tenant-vellum-nordline';
const ANALYTICS = 'tenant-vellum-analytics';

/** The stage's round under Node: goals of arrived tickets are checked with the `tickets` fact, then the queue ticks. */
export function queue(h: Harness, lab: CozyLab, from: number) {
  const st = ticketState(lab.id);
  for (const p of lab.parts.slice(0, from)) st.prepared[p.id] = st.arrived[p.id] = st.closed[p.id] = 1;
  const q = new TicketQueue(h.home, lab, () => h.record.clock(), (s) => h.log.push(`queue: ${s}`));
  const done = new Map<string, number>();
  const facts = async (): Promise<CozyStepFacts> => {
    const c: CozyFacts = await h.facts();
    c.tickets = q.fact(c.typed);
    return { c, done, now: h.record.clock() };
  };
  const round = async () => {
    const f = await facts();
    lab.parts.forEach((p, i) => { if (q.arrived(i)) for (const g of p.goals) if (!done.has(g.id) && g.check(f)) done.set(g.id, h.record.clock()); });
    q.tick(done);
  };
  const goal = (part: string) => lab.parts.find((p) => p.id === part)!.goals[0];
  return {
    arrive: (part: string, timeout = 1_800_000) => h.until(`${part} arrives`, async () => { await round(); return !!st.arrived[part]; }, timeout),
    close: (part: string, timeout = 900_000) => h.until(`${part} is closed`, async () => { await round(); return !!st.closed[part]; }, timeout),
    why: async (part: string) => goal(part).why?.(await facts())?.en ?? '',
    holds: async (part: string) => goal(part).check(await facts()),
    escalate: (part: string, note: string) => recordEscalation(lab.id, part, note, h.home.identity, h.record.clock()),
    /** «Start the ticket again» (stage.ts): the queue prepares the open ticket again and its goals are reached no more. */
    restart: () => { for (const id of q.restart()) done.delete(id); },
    /** «Prepare the ticket again» after a failed preparation. */
    retry: () => q.restart(),
    // A queue of 29.12.2026 had no failedPart: it repeated a failed preparation by itself.
    failed: () => (q as { failedPart?: () => string | null }).failedPart?.() ?? null,
    /** The round of the stage without waiting for anything. */
    round,
    state: st,
  };
}
export type Queue = ReturnType<typeof queue>;

const group = (name: string, from: number, body: (h: Harness, lab: CozyLab, q: Queue) => Promise<void>, timeout: number) => describe.skipIf(!enabled || C2_WALK)(`c2.tickets ${name}`, () => {
  const h = harness(`c2.tickets ${name}`);
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('closes its tickets on the intended path, and wrong paths get their hint', async () => {
    const lab = await h.start('c2.tickets');
    expect(h.home.identity).toBe('vellum-super-admin');
    await body(h, lab, queue(h, lab, from));
  }, timeout);
});

const groups = (h: Harness, user: string, list: string[]) => h.run(`kubectl patch keycloakrealmuser -n cozy-keycloak ${user} --type merge -p '${JSON.stringify({ spec: { groups: list } })}'`);
const inGroups = (h: Harness, user: string, list: string[]) => h.until(`${user} in ${list.join(',')}`, async () => (await h.facts()).identities?.find((i) => i.username === user)?.groups.slice().sort().join() === list.slice().sort().join(), 120_000);

/** What the learner does for each ticket, from its arrival to its closing, keyed by part (the walk runs them all in queue order). */
export type Step = (h: Harness, lab: CozyLab, q: Queue) => Promise<void>;
export const STEPS: Record<string, Step> = {
  't2-quota': async (h, lab, q) => {
    void lab;
    // 2. golden 01: the refusal names the remainder.
    await q.arrive('t2-quota');
    expect((await h.run('kubectl apply -f qa.yaml')).out).toMatch(/requested 2 exceeds the remaining "cpu" quota of 1 of the tenant owning namespace tenant-vellum-orders/);
    expect(await h.answer(lab, 'c2-tickets/t2-quota/left', '4')).toBe(false);
    expect(await h.answer(lab, 'c2-tickets/t2-quota/left', '1')).toBe(true);
    // The customer asked for exactly 2 CPUs: the parent gets one more from vellum's pool, and qa is ordered as asked.
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum orders --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"5"}}}'`)).code).toBe(0);
    await h.until('qa created', async () => (await h.run('kubectl apply -f qa.yaml')).out.includes('tenant.apps.cozystack.io/qa created'), 300_000);
    await q.close('t2-quota');
  },
  't9-console': async (h, lab, q) => {
    void lab;
    // 9. golden 02: the console opens from `use` upwards.
    await q.arrive('t9-console');
    h.as('platform-admin');
    const sar = (group: string) => `apiVersion: authorization.k8s.io/v1\nkind: SubjectAccessReview\nspec:\n  user: oskar\n  groups: [${group}, system:authenticated]\n  resourceAttributes: {namespace: ${NORDLINE}, verb: get, group: subresources.kubevirt.io, resource: virtualmachineinstances, subresource: console, name: vm-instance-legacy}\n`;
    h.home.files['sar.yaml'] = sar(`${NORDLINE}-view`);
    expect((await h.run('kubectl create -f sar.yaml -o yaml')).out).toMatch(/allowed: false/);
    // Wrong path: the admin group opens the console but lets him change the tenant.
    await groups(h, 'oskar', [`${NORDLINE}-admin`]);
    await inGroups(h, 'oskar', [`${NORDLINE}-admin`]);
    expect(await q.why('t9-console')).toMatch(/lowest level/);
    await groups(h, 'oskar', [`${NORDLINE}-use`]);
    await q.close('t9-console');
  },
  't3-preflight': async (h, lab, q) => {
    void lab;
    // 3. transcripts/10: the preflight job is refused by the quota.
    await q.arrive('t3-preflight');
    await h.until('the preflight refusal', async () => /preflight[\s\S]*exceeded quota|exceeded quota[\s\S]*preflight/.test((await h.run(`kubectl get events -n ${ANALYTICS} --sort-by=.lastTimestamp`)).out), 600_000);
    expect(await q.holds('t3-preflight')).toBe(false);
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum analytics --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"4"}}}'`)).code).toBe(0);
    await q.close('t3-preflight', 1_200_000);
  },
  't6-restore': async (h, lab, q) => {
    void lab;
    // 6. golden 03: a restore into the deleted application fails; after the order it succeeds.
    await q.arrive('t6-restore');
    const restore = (name: string) => `apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: ${name}\n  namespace: ${NORDLINE}\nspec:\n  backupRef:\n    name: shop-1\n  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: shop\n`;
    h.home.files['restore.yaml'] = restore('shop-back');
    await h.run('kubectl apply -f restore.yaml');
    await h.until('shop-back failed', async () => /target Postgres application not found/.test((await h.run(`kubectl get restorejob -n ${NORDLINE} shop-back -o yaml`)).out.replace(/\s+/g, ' ')), 120_000);
    h.home.files['shop.yaml'] = `apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: shop\n  namespace: ${NORDLINE}\nspec:\n  replicas: 1\n  size: 1Gi\n  resourcesPreset: t1.micro\n`;
    expect((await h.run('kubectl apply -f shop.yaml')).out).toContain('postgres.apps.cozystack.io/shop created');
    await h.until('shop ready', async () => /^shop\s+True/m.test((await h.run(`kubectl get postgres -n ${NORDLINE}`)).out), 600_000);
    h.home.files['restore-2.yaml'] = restore('shop-back-2');
    await h.run('kubectl apply -f restore-2.yaml');
    await q.close('t6-restore', 1_200_000);
  },
  't1-access': async (h, lab, q) => {
    void lab;
    // 1. golden 02: an admin of a tenant may not create tenants; super-admin may.
    await q.arrive('t1-access');
    h.as('kc:leon' as IdentityId);
    expect((await h.run('kubectl apply -f contractor.yaml')).out).toMatch(/forbidden[\s\S]*"tenants"/i);
    h.as('platform-admin');
    // Wrong path: a group of Vellum gives leon the whole company.
    await groups(h, 'leon', ['tenant-vellum-super-admin']);
    await inGroups(h, 'leon', ['tenant-vellum-super-admin']);
    expect(await q.why('t1-access')).toMatch(/whole tenant above/);
    expect(await q.holds('t1-access')).toBe(false);
    await groups(h, 'leon', [`${NORDLINE}-admin`, `${NORDLINE}-super-admin`]);
    await q.close('t1-access');
    h.as('kc:leon' as IdentityId);
    expect((await h.run('kubectl apply -f contractor.yaml')).out).toContain('tenant.apps.cozystack.io/contractor created');
    h.as('vellum-super-admin');
  },
  't13-domain': async (h, lab, q) => {
    void lab;
    // 13. transcripts/02: the namespace label names the tenant whose ingress publishes Nordline; its Service has the address.
    await q.arrive('t13-domain');
    h.as('platform-admin');
    expect((await h.run(`kubectl get ns ${NORDLINE} --show-labels`)).out).toMatch(/namespace\.cozystack\.io\/ingress=tenant-root/);
    const ingressSvc = (await h.run('kubectl get svc -n tenant-root root-ingress-controller')).out;
    const ingressIp = ingressSvc.match(/LoadBalancer\s+\S+\s+(192\.168\.100\.\d+)/)?.[1];
    expect(ingressIp, ingressSvc).toBeTruthy();
    expect(await h.answer(lab, 'c2-tickets/t13-domain/address', '192.168.100.13')).toBe(false);
    expect(await q.why('t13-domain')).toBe('');
    expect(await h.answer(lab, 'c2-tickets/t13-domain/address', ingressIp!)).toBe(true);
    await q.close('t13-domain', 120_000);
    h.as('vellum-super-admin');
  },
  't5-bucket': async (h, lab, q) => {
    void lab;
    // 5. workshop-labs/02 B2: the bucket is Ready, its user's credentials never appear.
    const media = `${NORDLINE}-media`;
    await q.arrive('t5-bucket', 2_400_000);
    expect((await h.run(`kubectl get tenantsecrets -n ${media}`)).out).not.toContain('bucket-assets-uploader-credentials');
    expect(await q.holds('t5-bucket')).toBe(false);
    expect((await h.run(`kubectl patch buckets.apps.cozystack.io -n ${media} assets --type merge -p '{"spec":{"users":{"uploader":{},"extra":{}}}}'`)).code).toBe(0);
    await h.until('the credentials', async () => (await h.run(`kubectl get tenantsecrets -n ${media}`)).out.includes('bucket-assets-uploader-credentials'), 900_000);
    await q.close('t5-bucket');
  },
  't10-nats': async (h, lab, q) => {
    void lab;
    // 10. golden 07: the package in disabledPackages and its Package deleted.
    // The platform's packages are the platform administrator's.
    h.as('platform-admin');
    await q.arrive('t10-nats');
    expect((await h.run('kubectl get package cozystack.nats-application')).out).toContain('packages.cozystack.io "cozystack.nats-application" not found');
    expect((await h.run('kubectl get hr -n tenant-vellum-nordline')).out).toMatch(/^nats-events\s/m);
    // A Package made by hand, without Helm metadata, brings the kind back while the package is still switched off.
    h.home.files['nats-package.yaml'] = 'apiVersion: cozystack.io/v1alpha1\nkind: Package\nmetadata:\n  name: cozystack.nats-application\n  labels:\n    made-by: hand\nspec:\n  variant: default\n';
    expect((await h.run('kubectl apply -f nats-package.yaml')).code).toBe(0);
    await h.until('the kind back by hand', async () => /^natses\s/m.test((await h.run('kubectl api-resources --api-group=apps.cozystack.io')).out), 600_000);
    expect(await q.why('t10-nats')).toMatch(/still switched off/);
    expect(await q.holds('t10-nats')).toBe(false);
    // stand-c2-2026-12-30/02: the release adopts it once the package leaves disabledPackages.
    expect((await h.run(`kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":[]}}}}}}'`)).code).toBe(0);
    await h.until('the release adopts the Package', async () => /meta\.helm\.sh\/release-name: cozystack-platform/.test((await h.run('kubectl get package cozystack.nats-application -o yaml')).out), 600_000);
    const adopted = (await h.run('kubectl get package cozystack.nats-application -o yaml')).out;
    expect(adopted).toMatch(/app\.kubernetes\.io\/managed-by: Helm/);
    expect(adopted).toMatch(/made-by: hand/);
    expect((await h.run('kubectl get hr -n cozy-system cozystack-platform')).out).not.toMatch(/invalid ownership metadata/);
    await q.close('t10-nats');
  },
  't4-import': async (h, lab, q) => {
    void lab;
    // 4. stand-luks/06: the importer is refused with ErrExceededQuota.
    await q.arrive('t4-import');
    await h.until('the importer refusal', async () => /ErrExceededQuota/.test((await h.run(`kubectl get events -n ${NORDLINE}-dev --sort-by=.lastTimestamp`)).out), 600_000);
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n ${NORDLINE} dev --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"3"}}}'`)).code).toBe(0);
    await q.close('t4-import', 1_200_000);
  },
  't8-pool': async (h, lab, q) => {
    void lab;
    // 8. golden 04: the pool without a version runs ahead of its control plane.
    await q.arrive('t8-pool', 2_400_000);
    // Cluster API objects are read by the platform administrator (cluster-upgrade lab of module 9).
    h.as('platform-admin');
    const versions = (await h.run(`kubectl get kamajicontrolplane,machinedeployment -n ${NORDLINE}`)).out;
    expect(versions).toMatch(/kubernetes-front\s+v1\.34\.9/);
    expect(versions).toMatch(/kubernetes-front-workers\s.*v1\.35\.6/);
    expect(await q.holds('t8-pool')).toBe(false);
    expect((await h.run(`kubectl patch kubernetesnodes -n ${NORDLINE} front-workers --type merge -p '{"spec":{"version":"v1.34"}}'`)).code).toBe(0);
    await q.close('t8-pool', 1_800_000);
  },
  't12-address': async (h, lab, q) => {
    void lab;
    // 12. stand-recheck/04: services.loadbalancers "0" refuses the LoadBalancer of external: true.
    await q.arrive('t12-address', 1_800_000);
    expect((await h.run(`kubectl get hr -n ${ANALYTICS} postgres-bi`)).out).toMatch(/exceeded quota: tenant-quota, requested: services\.loadbalancers=1, used: services\.loadbalancers=0, limited: services\.loadbalancers=0/);
    expect(await q.holds('t12-address')).toBe(false);
    // Wrong path: the key removed, so the addresses are not counted at all.
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum analytics --type=merge -p '{"spec":{"resourceQuotas":{"services.loadbalancers":null}}}'`)).code).toBe(0);
    await h.until('the key removed', async () => (await q.why('t12-address')).includes('no longer counted'), 300_000);
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum analytics --type=merge -p '{"spec":{"resourceQuotas":{"services.loadbalancers":"1"}}}'`)).code).toBe(0);
    await q.close('t12-address', 1_200_000);
    expect((await h.run(`kubectl get svc -n ${ANALYTICS} postgres-bi-external-write`)).out).toMatch(/LoadBalancer\s+\S+\s+192\.168\.100\.\d+/);
  },
  't7-backup': async (h, lab, q) => {
    void lab;
    // 7. workshop-labs/01: the plan's job stops on BackupClassNotFound.
    await q.arrive('t7-backup');
    await h.until('BackupClassNotFound', async () => /BackupClassNotFound/.test((await h.run(`kubectl get backupjobs -n ${ANALYTICS} -o yaml`)).out), 300_000);
    expect((await h.run(`kubectl patch plans.backups.cozystack.io -n ${ANALYTICS} reports-nightly --type merge -p '{"spec":{"backupClassName":"cozy-default"}}'`)).code).toBe(0);
    h.home.files['now.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: BackupJob\nmetadata:\n  name: reports-now\n  namespace: ${ANALYTICS}\nspec:\n  applicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: reports\n  backupClassName: cozy-default\n`;
    expect((await h.run('kubectl apply -f now.yaml')).code).toBe(0);
    await q.close('t7-backup', 1_200_000);
  },
  't11-ovn': async (h, lab, q) => {
    void lab;
    // 11. The OVN alert: looked at the node, escalated with a record.
    await q.arrive('t11-ovn');
    expect((await h.run('kubectl get nodes -o wide')).out).toContain('192.168.100.13');
    q.escalate('t11-ovn', 'please have a look at the network');
    expect(await q.why('t11-ovn')).toMatch(/will not learn from it which node/);
    // A copy of the alert names the address only (r05 ПРА-5/3).
    q.escalate('t11-ovn', '[warning] OVNMemberNotConnected — OVN sb member not connected. Member 9b7d (ip=192.168.100.13) reports no cluster connectivity.');
    expect(await q.why('t11-ovn')).toMatch(/will not learn from it which node/);
    expect(await q.holds('t11-ovn')).toBe(false);
    q.escalate('t11-ovn', 'OVNMemberNotConnected (OVN_Southbound, member 9b7d) since 03:09 UTC on srv3, 192.168.100.13: the node is Ready and its pods run; no repair attempted from the platform side.');
    await q.close('t11-ovn', 120_000);
  },
};

group('A (2, 9, 3, 6)', 0, async (h, lab, q) => {
  for (const part of ['t2-quota', 't9-console', 't3-preflight', 't6-restore']) await STEPS[part](h, lab, q);
}, 2 * 60 * 60_000);

group('B (1, 13, 5, 10, 4)', 4, async (h, lab, q) => {
  for (const part of ['t1-access', 't13-domain', 't5-bucket', 't10-nats', 't4-import']) await STEPS[part](h, lab, q);
}, 3 * 60 * 60_000);

group('C (8, 12, 7, 11)', 9, async (h, lab, q) => {
  for (const part of ['t8-pool', 't12-address', 't7-backup', 't11-ovn']) await STEPS[part](h, lab, q);
}, 2 * 60 * 60_000);

// Persona walk of 31.12.2026 (reviews/C2/round-2026-12-29/p33-aushra.ru.md): ticket 9 was never counted, though
// oskar was moved to the use group and virtctl console opened as him. The API server answers here as on Cozystack
// 1.8.0: a single kubectl auth can-i about the console says «no» on every level, even admin (golden 02:68–79,
// kubectl's cani.go asks about a resource of no group when discovery has no virtualmachineinstances in
// subresources.kubevirt.io), while can-i --list and SubjectAccessReview follow the role cozy:tenant:use:base.
// The ticket counts the answers that do tell the levels apart, and «Start the ticket again» puts oskar back in view.
group('console (p33)', 1, async (h, _lab, q) => {
  await q.arrive('t9-console');
  const view = `${NORDLINE}-view`, use = `${NORDLINE}-use`, admin = `${NORDLINE}-admin`;
  h.as('platform-admin');
  const can = async (group: string, ...what: string[]) => (await h.run(`kubectl auth can-i ${what.join(' ')} -n ${NORDLINE} --as=oskar --as-group=${group} --as-group=system:authenticated`)).out.trim().split('\n').filter((l) => !/^Warning/.test(l))[0];
  for (const g of [view, use, admin]) expect(await can(g, 'get', 'virtualmachineinstances.subresources.kubevirt.io', '--subresource=console'), g).toBe('no');
  const list = async (group: string) => (await h.run(`kubectl auth can-i --list -n ${NORDLINE} --as=oskar --as-group=${group} --as-group=system:authenticated`)).out;
  const consoleLine = /virtualmachineinstances\.subresources\.kubevirt\.io\/console\s.*\[get list\]/;
  expect(await list(use)).toMatch(consoleLine);
  expect(await list(admin)).toMatch(consoleLine);
  const sar = (group: string) => `apiVersion: authorization.k8s.io/v1\nkind: SubjectAccessReview\nspec:\n  user: oskar\n  groups: [${group}, system:authenticated]\n  resourceAttributes: {namespace: ${NORDLINE}, verb: get, group: subresources.kubevirt.io, resource: virtualmachineinstances, subresource: console}\n`;
  for (const [g, want] of [[use, 'true'], [admin, 'true']]) {
    h.home.files['sar.yaml'] = sar(g);
    expect((await h.run("kubectl create -f sar.yaml -o jsonpath='{.status.allowed}'")).out.trim(), g).toBe(want);
  }
  // The single can-i only, then the fix: the state is right, and the goal says why those «no»s prove nothing.
  await groups(h, 'oskar', [use]);
  await inGroups(h, 'oskar', [use]);
  await q.round();
  expect(await q.holds('t9-console')).toBe(false);
  expect(await q.why('t9-console')).toMatch(/on every level, even `admin`/);
  // «Start the ticket again»: oskar is in view again when the ticket arrives anew.
  q.restart();
  await q.arrive('t9-console');
  await inGroups(h, 'oskar', [view]);
  // As oskar himself: the view level lists no console, and virtctl refuses it.
  h.as('kc:oskar' as IdentityId);
  expect((await h.run(`kubectl auth can-i --list -n ${NORDLINE}`)).out).not.toMatch(consoleLine);
  expect((await h.run(`virtctl console -n ${NORDLINE} vm-instance-legacy`, undefined, 5_000)).out).toMatch(/cannot get resource "virtualmachineinstances\/console"/);
  h.as('platform-admin');
  // A review printed with jsonpath counts too: the walk's first evidence.
  h.home.files['sar.yaml'] = sar(view);
  expect((await h.run("kubectl create -f sar.yaml -o jsonpath='{.status.allowed}'")).out.trim()).toBe('false');
  await groups(h, 'oskar', [use]);
  await q.close('t9-console');
}, 60 * 60_000);
