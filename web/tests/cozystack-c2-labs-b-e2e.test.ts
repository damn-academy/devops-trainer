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

hardTimeout('cozystack-c2-labs-b-e2e');

/** The `why` of a goal with the facts of the moment (the goals already reached as the harness saw them). */
async function why(h: Harness, lab: CozyLab, goal: string, done = new Map<string, number>()): Promise<string> {
  const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
  const f: CozyStepFacts = { c: await h.facts(), done, now: 0 };
  const w = g.why?.(f);
  return w ? t(w) : '';
}

describe.skipIf(!enabled)('c2.catalog', () => {
  const h = harness('c2.catalog');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('takes NATS out, enables one image through an adopted Package, and adds an instance type', async () => {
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

    // golden 08: the Package created beforehand with the ownership metadata, then enabledPackages.
    h.home.files['vdi.yaml'] = h.home.files['vdi.yaml'].replace('metadata:\n  name: cozystack.vm-default-images\n', 'metadata:\n  name: cozystack.vm-default-images\n  labels: {app.kubernetes.io/managed-by: Helm}\n  annotations:\n    meta.helm.sh/release-name: cozystack-platform\n    meta.helm.sh/release-namespace: cozy-system\n    helm.sh/resource-policy: keep\n');
    expect((await h.run('kubectl apply -f vdi.yaml')).out).toContain('package.cozystack.io/cozystack.vm-default-images created');
    expect((await h.run(`kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"enabledPackages":["cozystack.vm-default-images"]}}}}}}'`)).code).toBe(0);
    await h.reach(lab, 'collection', 600_000);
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
});

describe.skipIf(!enabled)('c2.cluster-upgrade', () => {
  const h = harness('c2.cluster-upgrade');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  const NS = 'tenant-vellum-nordline';
  it('refuses the pool first and a full version, then upgrades the control plane and the pool in order', async () => {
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
    await h.reach(lab, 'pool', 1_200_000);
    await h.run(`kubectl get kamajicontrolplane,machinedeployment,machine -n ${NS}`);
    await h.reach(lab, undefined, 600_000);
  }, 3_600_000);
});

describe.skipIf(!enabled)('c2.drain-vms', () => {
  const h = harness('c2.drain-vms');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('moves a machine by hand, drains srv2 through the quota wait, and opens the node again', async () => {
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
    expect(await h.answer(lab, 'c2-drain-unmovable', '1')).toBe(false);
    expect(await h.answer(lab, 'c2-drain-unmovable', '0')).toBe(true);
    await h.reach(lab, 'listed');

    const drain = await h.run('kubectl drain srv2 --ignore-daemonsets --delete-emptydir-data --timeout=60s');
    expect(drain.out).toContain('Eviction triggered evacuation of VMI "tenant-vellum-nordline/vm-instance-web"');
    expect(await h.holds(lab, 'drained')).toBe(false);
    await h.until('the quota wait', async () => /migrationRejectedByResourceQuota/.test((await h.run('kubectl get vmim -A -o yaml')).out), 300_000);
    await h.reach(lab, 'found');
    // ЭКС/19: Nordline closes its order before the package goes.
    h.as('nordline-admin');
    expect((await h.run('kubectl delete natses -n tenant-vellum-nordline events')).out).toContain('nats.apps.cozystack.io "events" deleted');
    h.as('platform-admin');
    await h.reach(lab, 'closed', 300_000);
    await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"memory":"20Gi"}}}'`);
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
});
