// The C2 labs of modules 5, 9 and 10 (group b) end to end on the in-tab
// Cozystack under Node, one `describe` per lab keyed by its id: the platform
// boots fresh for the lab, the lab's `prepare` runs as the stage runs it, a
// reference solution goes through the learner's doors (the terminal as the
// chosen identity), every goal ticks, and the wrong paths the design names
// show their `why`. Run one lab per process, under the shared lock:
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-labs-b-e2e.test.ts -t c2.catalog --maxWorkers=1

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import type { CozyLab, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';
import { enabled, harness, type Harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

const C2_WALK = !!process.env.C2_WALK;
if (!C2_WALK) hardTimeout('cozystack-c2-labs-b-e2e');

/** The body of each lab, by id, for the walk (cozystack-c2-walk-e2e.test.ts). */
export const BODIES_B = new Map<string, { body: (h: Harness) => Promise<void>; timeout: number }>();
const lab = (id: string, title: string, body: (h: Harness) => Promise<void>, timeout: number) => {
  BODIES_B.set(id, { body, timeout });
  if (C2_WALK) return;
  describe.skipIf(!enabled)(id, () => {
    const h = harness(id);
    beforeAll(() => h.boot(), 300_000);
    afterAll(() => h.stop());
    it(title, () => body(h), timeout);
  });
};

/** The `why` of a goal with the facts of the moment (the goals already reached as the harness saw them). */
async function why(h: Harness, lab: CozyLab, goal: string, done = new Map<string, number>()): Promise<string> {
  const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
  const f: CozyStepFacts = { c: await h.facts(), done, now: 0 };
  const w = g.why?.(f);
  return w ? t(w) : '';
}

lab('c2.catalog', 'takes NATS out, enables one image through a Package the release adopts, and adds an instance type', async (h) => {
  const lab = await h.start('c2.catalog');
  expect(h.home.identity).toBe('platform-admin');
  // ПРА-4/3: the flag before the kind counts as well.
  expect((await h.run('kubectl get -A natses')).out).toMatch(/^tenant-vellum-nordline\s+events\s/m);
  expect(await h.pick(lab, 'c2.catalog/who', 1)).toBe(false);
  expect(await h.pick(lab, 'c2.catalog/who', 0)).toBe(true);
  await h.reach(lab, 'found');
  // ЭКС/19: Nordline closes its order before the package goes.
  h.as('nordline-admin');
  expect((await h.run('kubectl delete natses -n tenant-vellum-nordline events')).out).toContain('nats.apps.cozystack.io "events" deleted');
  h.as('platform-admin');
  await h.reach(lab, 'closed', 300_000);

  // golden 07: disabledPackages alone leaves the Package (keep) and the kind.
  expect((await h.run(`kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"disabledPackages":["cozystack.nats-application"]}}}}}}'`)).out).toContain('package.cozystack.io/cozystack.cozystack-platform patched');
  await h.reach(lab, 'disabled');
  await h.until('the platform release upgraded', async () => /cozystack-platform\s+\S+\s+True\s+Helm upgrade succeeded/.test((await h.run('kubectl get hr -n cozy-system cozystack-platform')).out));
  expect((await h.run('kubectl get package cozystack.nats-application -o yaml')).out).toContain('helm.sh/resource-policy: keep');
  expect((await h.run('kubectl api-resources --api-group=apps.cozystack.io')).out).toMatch(/^natses\s/m);
  expect(await h.holds(lab, 'gone')).toBe(false);
  expect(await why(h, lab, 'gone')).toContain('helm.sh/resource-policy: keep');
  expect((await h.run('kubectl delete package cozystack.nats-application')).out).toContain('package.cozystack.io "cozystack.nats-application" deleted');
  await h.reach(lab, 'gone');
  // golden 07: within 15 s cozystack-api stops serving the kind.
  await h.until('the kind leaves the API', async () => (await h.run('kubectl get nats -n tenant-vellum-nordline')).out.includes('error: the server doesn\'t have a resource type "nats"'), 120_000);
  expect(await h.pick(lab, 'c2.catalog/fate', 0)).toBe(true);
  await h.reach(lab, 'fate');

  // golden 08 and stand-c2-2026-12-30/02: the Package created beforehand without any ownership
  // metadata, then enabledPackages; the platform release adopts it.
  expect((await h.run('kubectl apply -f vdi.yaml')).out).toContain('package.cozystack.io/cozystack.vm-default-images created');
  expect((await h.run(`kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"enabledPackages":["cozystack.vm-default-images"]}}}}}}'`)).code).toBe(0);
  await h.reach(lab, 'collection', 600_000);
  expect((await h.run("kubectl get package cozystack.vm-default-images -o jsonpath='{.metadata.annotations.meta\\.helm\\.sh/release-name}'")).out.trim()).toBe('cozystack-platform');
  expect((await h.run('kubectl get dv -n cozy-public')).out).toMatch(/^vm-default-images-alpine-3\.21\s+Succeeded\s+100\.0%/m);
  expect((await h.run('kubectl get hr -n cozy-system cozystack-platform')).out).toMatch(/\bTrue\b/);

  h.as('nordline-admin');
  const disk = 'apiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata: {name: from-image, namespace: tenant-vellum-nordline}\nspec: {source: {image: {name: alpine-3.21}}, storage: 2Gi, storageClass: replicated}\n';
  h.home.files['disk.yaml'] = disk;
  expect((await h.run('kubectl apply -f disk.yaml')).out).toContain('vmdisk.apps.cozystack.io/from-image created');
  await h.reach(lab, 'disk', 600_000);

  h.as('platform-admin');
  h.home.files['it.yaml'] = 'apiVersion: instancetype.kubevirt.io/v1beta1\nkind: VirtualMachineClusterInstancetype\nmetadata: {name: x1.large}\nspec: {cpu: {guest: 4}, memory: {guest: 8Gi}}\n';
  expect((await h.run('kubectl apply -f it.yaml')).out).toContain('virtualmachineclusterinstancetype.instancetype.kubevirt.io/x1.large created');
  await h.reach(lab, 'instancetype');
  h.as('nordline-admin');
  h.home.files['vm.yaml'] = 'apiVersion: apps.cozystack.io/v1alpha1\nkind: VMInstance\nmetadata: {name: big, namespace: tenant-vellum-nordline}\nspec: {runStrategy: Always, instanceType: x1.large, instanceProfile: alpine, disks: [{name: from-image}]}\n';
  expect((await h.run('kubectl apply -f vm.yaml')).out).toContain('vminstance.apps.cozystack.io/big created');
  await h.reach(lab, 'vm', 600_000);
  h.as('platform-admin');
  expect((await h.run("kubectl get vm -n tenant-vellum-nordline vm-instance-big -o jsonpath='{.status.instancetypeRef.name}'")).out.trim()).toBe('x1.large');
  await h.reach(lab);
}, 2_400_000);

lab('c2.cluster-upgrade', 'refuses the pool first and a full version, then upgrades the control plane and the pool in order', async (h) => {
  const NS = 'tenant-vellum-nordline';
  const lab = await h.start('c2.cluster-upgrade');
  expect((await h.run(`kubectl get kamajicontrolplane,machinedeployment -n ${NS}`)).out).toMatch(/kubernetes-front\s+v1\.34\.9/);
  // Wrong path 1: the pool first (golden 04, nodegroup.yaml:28).
  await h.run(`kubectl patch kubernetesnodes -n ${NS} front-workers --type merge -p '{"spec":{"version":"v1.35"}}'`);
  await h.until('the pool refused', async () => /is ahead of parent cluster "kubernetes-front" version "v1\.34\.9"/.test((await h.run(`kubectl get hr -n ${NS} kubernetes-nodes-front-workers -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}'`)).out), 300_000);
  expect(await why(h, lab, 'pool')).toContain('is ahead of parent cluster');
  await h.run(`kubectl patch kubernetesnodes -n ${NS} front-workers --type merge -p '{"spec":{"version":"v1.34"}}'`);
  // Wrong path 2: the full version (schema enum).
  expect((await h.run(`kubectl patch kubernetes -n ${NS} front --type merge -p '{"spec":{"version":"v1.35.6"}}'`)).out).toContain('kubernetes.apps.cozystack.io/front patched');
  await h.until('the schema refusal', async () => /value must be one of 'v1\.35', 'v1\.34', 'v1\.33', 'v1\.32', 'v1\.31'/.test((await h.run(`kubectl get hr -n ${NS} kubernetes-front -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}'`)).out), 300_000);
  expect(await why(h, lab, 'cp')).toContain('value must be one of');
  // The order of the lesson.
  await h.run(`kubectl patch kubernetes -n ${NS} front --type merge -p '{"spec":{"version":"v1.35"}}'`);
  await h.until('the control plane on v1.35.6', async () => {
    const c = (await h.facts()).clusters?.find((x) => x.name === 'front');
    h.log.push(`FRONT ${JSON.stringify({ phase: c?.controlPlane, versions: c?.versions })}`);
    return c?.versions?.controlPlane === 'v1.35.6';
  }, 600_000);
  const done = await h.reach(lab, 'cp', 1_200_000);
  expect(done.has('pool')).toBe(false);
  await h.run(`kubectl patch kubernetesnodes -n ${NS} front-workers --type merge -p '{"spec":{"version":"v1.35"}}'`);
  // p35 Рафаэль: the machine history can be seen. The old machine stays Deleting while its node is drained (golden 04:121–123),
  // so both machines show for a while, and Cluster API's events of the rollout stay in the namespace (CAPI v1.14.4 recorders).
  const both = await h.until('both machines, the old one Deleting', async () => {
    const out = (await h.run(`kubectl get machine -n ${NS}`)).out;
    return /v1\.35\.6/.test(out) && /Deleting\s+\S+\s+v1\.34\.9/.test(out) && out;
  }, 1_200_000);
  h.log.push(`MACHINES ${both}`);
  await h.reach(lab, 'pool', 1_200_000);
  await h.run(`kubectl get kamajicontrolplane,machinedeployment,machine -n ${NS}`);
  const events = (await h.run(`kubectl get events -n ${NS} --sort-by=.lastTimestamp`)).out;
  h.log.push(`EVENTS ${events}`);
  expect(events).toMatch(/SuccessfulCreate\s+machinedeployment\/kubernetes-front-workers\s+Created MachineSet tenant-vellum-nordline\/kubernetes-front-workers-\w{5} with 1 replicas/);
  expect(events).toMatch(/SuccessfulCreate\s+machineset\/kubernetes-front-workers-\w{5}\s+Created Machine "kubernetes-front-workers-\w{5}-\w{5}"/);
  expect(events).toMatch(/SuccessfulSetNodeRef\s+machine\/kubernetes-front-workers-\w{5}-\w{5}/);
  expect(events).toMatch(/SuccessfulScale\s+machinedeployment\/kubernetes-front-workers\s+Scaled down MachineSet kubernetes-front-workers-\w{5}: 1 -> 0/);
  expect(events).toMatch(/SuccessfulDrainNode\s+machine\/kubernetes-front-workers-\w{5}-\w{5}\s+success draining Machine's node/);
  expect(events).toMatch(/SuccessfulDelete\s+machineset\/kubernetes-front-workers-\w{5}\s+Deleted Machine "kubernetes-front-workers-\w{5}-\w{5}"/);
  await h.reach(lab, undefined, 600_000);
}, 3_600_000);

lab('c2.drain-vms', 'moves a machine by hand, drains srv2 through the quota wait, and opens the node again', async (h) => {
  const lab = await h.start('c2.drain-vms');
  // golden 05: tenant levels may not create migrations.
  expect((await h.run('kubectl auth can-i --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated -n tenant-vellum-nordline create virtualmachineinstancemigrations.kubevirt.io')).out.trim()).toBe('no');
  expect((await h.run('kubectl get vmi -A -o wide')).out).toMatch(/vm-instance-web\s+\S+\s+Running\s+\S+\s+srv2/);
  h.home.files['mig.yaml'] = 'apiVersion: kubevirt.io/v1\nkind: VirtualMachineInstanceMigration\nmetadata: {name: jobs-move-1, namespace: tenant-vellum-orders}\nspec:\n  vmiName: vm-instance-jobs\n';
  expect((await h.run('kubectl apply -f mig.yaml')).out).toContain('virtualmachineinstancemigration.kubevirt.io/jobs-move-1 created');
  await h.until('the migration succeeded', async () => /jobs-move-1\s+Succeeded\s+vm-instance-jobs/.test((await h.run('kubectl get vmim -n tenant-vellum-orders')).out), 300_000);
  const where = await h.run(`kubectl get vmi -n tenant-vellum-orders vm-instance-jobs -o jsonpath='{.status.migrationState.sourceNode} -> {.status.migrationState.targetNode}{"\\n"}'`);
  expect(where.out).toMatch(/^srv2 -> srv[13]$/m);
  const events = (await h.run('kubectl get events -n tenant-vellum-orders --field-selector involvedObject.name=vm-instance-jobs')).out;
  for (const e of ['VirtualMachineInstance Migration Target Prepared.', 'VirtualMachineInstance is migrating.', 'The VirtualMachineInstance migrated to node srv', 'Signaled Deletion']) expect(events).toContain(e);
  await h.reach(lab, 'moved');

  // Before the work: the machines of srv2 with their LIVE-MIGRATABLE column, none of them stuck (r03 ЭКС/47).
  expect((await h.run('kubectl get vmi -A -o wide')).out).toMatch(/LIVE-MIGRATABLE[\s\S]*vm-instance-web\s.*srv2\s+True\s+True/);
  // stand-c2-2026-12-30/12: CDI asks ReadWriteMany/Block for every VMDisk claim.
  expect((await h.run("kubectl get pvc -n tenant-vellum-nordline -o jsonpath='{range .items[?(@.metadata.name==\"vm-disk-web\")]}{.spec.accessModes} {.spec.volumeMode}{end}'")).out).toContain('["ReadWriteMany"] Block');
  expect(await h.answer(lab, 'c2-drain-unmovable', '1')).toBe(false);
  expect(await h.answer(lab, 'c2-drain-unmovable', '0')).toBe(true);
  await h.reach(lab, 'listed');

  // p35 Рафаэль: a cordon alone moves nothing. KubeVirt v1.9.0 evacuates for the taint kubevirt.io/drain or an
  // eviction (evacuation.go:358–423), and a cordon puts node.kubernetes.io/unschedulable.
  const migrationsBefore = (await h.run('kubectl get vmim -A --no-headers')).out.trim().split('\n').filter(Boolean).length;
  expect((await h.run('kubectl cordon srv2')).out).toContain('node/srv2 cordoned');
  await new Promise((r) => setTimeout(r, 20_000));
  expect((await h.run('kubectl get vmim -A --no-headers')).out.trim().split('\n').filter(Boolean).length).toBe(migrationsBefore);
  expect((await h.run('kubectl get vmi -A -o wide')).out).toMatch(/vm-instance-web\s+\S+\s+Running\s+\S+\s+srv2/);
  const drain = await h.run('kubectl drain srv2 --ignore-daemonsets --delete-emptydir-data --timeout=60s');
  expect(drain.out).toContain('Eviction triggered evacuation of VMI "tenant-vellum-nordline/vm-instance-web"');
  expect(await h.holds(lab, 'drained')).toBe(false);
  await h.until('the quota wait', async () => /migrationRejectedByResourceQuota/.test((await h.run('kubectl get vmim -A -o yaml')).out), 300_000);
  await h.reach(lab, 'found');
  // p36 Ханна: web is a u1.medium (a 4342Mi launcher pod), so Nordline starts within its pool: 8Gi less nothing above.
  if ((await h.facts()).tenants.some((x) => x.namespace === 'tenant-vellum-nordline-dev')) {
    expect((await h.run('kubectl get resourcequota -n tenant-vellum-nordline tenant-quota-allocated -o jsonpath=\'{.status.used.limits\\.memory} {.status.hard.limits\\.memory}\'')).out).toMatch(/^4342Mi 8Gi/);
  }
  await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"memory":"12500Mi"}}}'`);
  // Н-4 (review round 30.12.2026): with dev holding 4Gi of Nordline's, tenant-quota-allocated has 8404Mi at 12500Mi and
  // still refuses the second launcher pod of web (8684Mi with the first one's); the goal must not tick until it fits.
  if ((await h.facts()).tenants.some((x) => x.namespace === 'tenant-vellum-nordline-dev')) {
    await h.until('the pool at 8404Mi', async () => /tenant-quota-allocated[\s\S]*limits\.memory: \S+\/8404Mi/.test((await h.run('kubectl get resourcequota -n tenant-vellum-nordline')).out), 120_000);
    await new Promise((r) => setTimeout(r, 20_000));
    expect((await h.run('kubectl get vmim -A -o yaml')).out).toMatch(/migrationRejectedByResourceQuota/);
    expect(await h.holds(lab, 'quota')).toBe(false);
    expect(await why(h, lab, 'quota')).toMatch(/tenant-quota-allocated/);
    await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"memory":"24Gi"}}}'`);
  }
  await h.reach(lab, 'quota');
  await h.until('web moved', async () => !/srv2/.test((await h.run("kubectl get vmi -n tenant-vellum-nordline vm-instance-web -o jsonpath='{.status.nodeName}'")).out), 600_000);
  expect((await h.run('kubectl drain srv2 --ignore-daemonsets --delete-emptydir-data --timeout=120s')).out).toContain('node/srv2 drained');
  await h.reach(lab, 'drained');
  expect((await h.run('kubectl uncordon srv2')).out).toContain('node/srv2 uncordoned');
  await h.reach(lab, 'uncordoned');
  // The temporary quota goes back after the work (r05 ПРА-5/2).
  expect(await h.holds(lab, 'quota-back')).toBe(false);
  await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"memory":"12Gi"}}}'`);
  await h.reach(lab);
}, 2_400_000);
