// The capstone (c2.capstone) and the course exam (c2.exam) of «Оператор
// платформы Cozystack» end to end on the in-tab Cozystack under Node. Each
// runs on a fresh platform of its own; pick one per process:
//
//   COZYSTACK_KW=/w/kw C2_FINAL=capstone flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-final-e2e.test.ts --maxWorkers=1
//   COZYSTACK_KW=/w/kw C2_FINAL=exam     flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-final-e2e.test.ts --maxWorkers=1
//
// The capstone: a reference solution through the learner's doors ticks every
// goal, and a child ordered in the wrong namespace does not tick the tree.
// The exam: the variant of C2_EXAM_WANT is drawn and prepared as the exam
// page prepares it (the lab's `drawn` hook with the drawn task ids); every
// practical task is solved on its intended path and judged with its own
// goals, and the score says passed only once the critical tasks and enough of
// the rest hold. Three runs with the variants listed at WANT solve every task.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { C2_EXAM } from '../src/blocks/cozystack/c2/exam';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { LOGISTICS, NOTE_KEY, capstoneLab } from '../src/blocks/cozystack/c2/labs/capstone';
import { examLab } from '../src/blocks/cozystack/c2/labs/exam-lab';
import type { ExamTask, Facts } from '../src/core/types';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import { pickTasks, scoreExam } from '../src/engine/quiz/exam';
import { enabled, harness, type Harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c2-final-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 180 * 60_000));

const PART = process.env.C2_FINAL ?? 'capstone';

/** golden 08: the ownership metadata the platform release needs to adopt the Package (lab c2.catalog e2e). */
const adopt = (vdi: string) => vdi.replace('metadata:\n  name: cozystack.vm-default-images\n', 'metadata:\n  name: cozystack.vm-default-images\n  labels: {app.kubernetes.io/managed-by: Helm}\n  annotations:\n    meta.helm.sh/release-name: cozystack-platform\n    meta.helm.sh/release-namespace: cozy-system\n');
const ENABLE_VDI = `kubectl patch package cozystack.cozystack-platform --type merge -p '{"spec":{"components":{"platform":{"values":{"bundles":{"enabledPackages":["cozystack.vm-default-images"]}}}}}}'`;
const groups = (h: Harness, user: string, list: string[]) => h.run(`kubectl patch keycloakrealmuser -n cozy-keycloak ${user} --type merge -p '${JSON.stringify({ spec: { groups: list } })}'`);
const why = async (h: Harness, lab: CozyLab, goal: string) => lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!.why?.({ c: await h.facts(), done: new Map(), now: h.record.clock() })?.ru ?? '';

describe.skipIf(!enabled || PART !== 'capstone')('c2.capstone', () => {
  const h = harness('c2.capstone');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('reaches every goal on the reference path, and a child in the wrong namespace does not tick the tree', async () => {
    const lab = await h.start('c2.capstone');
    expect(C2_LABS['c2.capstone']).toBe(capstoneLab);
    expect(h.home.identity).toBe('platform-admin');
    // The department's machine runs on srv2; the cluster is the learner's to order (r05 ПРА-1/2).
    expect((await h.run(`kubectl get vmi -n ${LOGISTICS} -o wide`)).out).toMatch(/vm-instance-scanner\s+\S+\s+Running\s+\S+\s+srv2/);
    expect((await h.run(`kubectl get kubernetes -n ${LOGISTICS}`)).out).not.toMatch(/^routes\s/m);

    // 1. The tree; wrong path first: warehouse ordered in Vellum's namespace.
    const tenant = (ns: string, name: string, q: string) => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  resourceQuotas:\n${q}`;
    h.home.files['wrong.yaml'] = tenant('tenant-vellum', 'warehouse', '    cpu: "4"\n    memory: 8Gi\n    storage: 40Gi\n');
    expect((await h.run('kubectl apply -f wrong.yaml')).out).toContain('tenant.apps.cozystack.io/warehouse created');
    await h.until('tenant-vellum-warehouse', async () => (await h.facts()).tenants.some((x) => x.namespace === 'tenant-vellum-warehouse'), 180_000);
    expect(await h.holds(lab, 'tree')).toBe(false);
    expect(await why(h, lab, 'tree')).toContain('tenant-vellum');
    expect((await h.run('kubectl delete tenants.apps.cozystack.io -n tenant-vellum warehouse')).code).toBe(0);
    h.home.files['tree.yaml'] = [tenant(LOGISTICS, 'warehouse', '    cpu: "4"\n    memory: 8Gi\n    storage: 40Gi\n'), tenant(LOGISTICS, 'routing', '    cpu: "2"\n    memory: 4Gi\n    storage: 20Gi\n    pods: "10"\n')].join('---\n');
    expect((await h.run('kubectl apply -f tree.yaml')).out).toContain('tenant.apps.cozystack.io/routing created');
    await h.reach(lab, 'tree', 600_000);

    // 2. People (goldens 02, 09).
    await h.until('the groups of the children', async () => /tenant-vellum-logistics-routing-admin\s+OK/.test((await h.run(`kubectl get keycloakrealmgroups -n ${LOGISTICS}-routing`)).out), 300_000);
    for (const [user, group] of [['irina', `${LOGISTICS}-admin`], ['mark', `${LOGISTICS}-warehouse-admin`], ['leo', `${LOGISTICS}-use`], ['kemal', `${LOGISTICS}-routing-admin`]]) {
      expect((await groups(h, user, [group])).out).toContain(`keycloakrealmuser.v1.edp.epam.com/${user} patched`);
    }
    await h.reach(lab, 'placed', 120_000);
    // A question in default answers no for everyone and does not count (r05 ПРА-5/5).
    h.as('kc:irina');
    expect((await h.run('kubectl auth can-i list pods -n default')).out.trim()).toBe('no');
    h.as('platform-admin');
    expect(await h.holds(lab, 'checked')).toBe(false);
    for (const [user, ns, answer] of [['irina', LOGISTICS, 'yes'], ['mark', `${LOGISTICS}-warehouse`, 'yes'], ['leo', LOGISTICS, 'no'], ['kemal', LOGISTICS, 'no']]) {
      h.as(`kc:${user}`);
      expect((await h.run(`kubectl auth can-i create postgreses.apps.cozystack.io -n ${ns}`)).out.trim(), user).toBe(answer);
    }
    h.as('platform-admin');
    await h.reach(lab, 'checked');

    // 3. The image (golden 08).
    h.home.files['vdi.yaml'] = adopt(h.home.files['vdi.yaml']);
    expect((await h.run('kubectl apply -f vdi.yaml')).out).toContain('package.cozystack.io/cozystack.vm-default-images created');
    expect((await h.run(ENABLE_VDI)).code).toBe(0);
    h.home.files['disk.yaml'] = `apiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata: {name: base, namespace: ${LOGISTICS}-warehouse}\nspec: {source: {image: {name: alpine-3.21}}, storage: 2Gi, storageClass: replicated}\n`;
    await h.until('the image imported', async () => /vm-default-images-alpine-3\.21\s+Succeeded/.test((await h.run('kubectl get dv -n cozy-public')).out), 900_000);
    expect((await h.run('kubectl apply -f disk.yaml')).out).toContain('vmdisk.apps.cozystack.io/base created');
    await h.reach(lab, 'image', 900_000);

    // 4. Backups (workshop-2026-12-23/14: a Plan's cron is UTC).
    h.home.files['plan.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: Plan\nmetadata:\n  name: ledger-nightly\n  namespace: ${LOGISTICS}\nspec:\n  applicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: ledger\n  backupClassName: cozy-default\n  schedule:\n    type: cron\n    cron: "0 23 * * *"\n`;
    expect((await h.run('kubectl apply -f plan.yaml')).out).toContain('plan.backups.cozystack.io/ledger-nightly created');
    await h.reach(lab, 'plan', 120_000);
    h.home.files['first.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: BackupJob\nmetadata:\n  name: ledger-first\n  namespace: ${LOGISTICS}\nspec:\n  applicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: ledger\n  backupClassName: cozy-default\n`;
    expect((await h.run('kubectl apply -f first.yaml')).code).toBe(0);
    await h.reach(lab, 'copy', 1_200_000);
    // The test restore into a copy (workshop-2026-12-23/09): the empty ledger-check first, then the RestoreJob naming it.
    h.home.files['check.yaml'] = `apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: ledger-check\n  namespace: ${LOGISTICS}\nspec:\n  replicas: 1\n  size: 2Gi\n`;
    expect((await h.run('kubectl apply -f check.yaml')).code).toBe(0);
    await h.until('ledger-check ready', async () => /^ledger-check\s+True/m.test((await h.run(`kubectl get postgres -n ${LOGISTICS}`)).out), 900_000);
    h.home.files['check-restore.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: ledger-check\n  namespace: ${LOGISTICS}\nspec:\n  backupRef:\n    name: ledger-first\n  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: ledger-check\n`;
    expect((await h.run('kubectl apply -f check-restore.yaml')).code).toBe(0);
    await h.reach(lab, 'restored', 1_200_000);

    // 5. The cluster ordered on v1.34 (golden 04), then the upgrade, control plane first.
    h.home.files['routes.yaml'] = `apiVersion: apps.cozystack.io/v1alpha1\nkind: Kubernetes\nmetadata:\n  name: routes\n  namespace: ${LOGISTICS}\nspec:\n  version: v1.34\n  controlPlane:\n    replicas: 2\n---\napiVersion: apps.cozystack.io/v1alpha1\nkind: KubernetesNodes\nmetadata:\n  name: routes-workers\n  namespace: ${LOGISTICS}\nspec:\n  cluster: routes\n  version: v1.34\n  minReplicas: 1\n  maxReplicas: 2\n  instanceType: u1.medium\n`;
    expect((await h.run('kubectl apply -f routes.yaml')).code).toBe(0);
    await h.reach(lab, 'ordered', 1_800_000);
    await h.run(`kubectl patch kubernetes -n ${LOGISTICS} routes --type merge -p '{"spec":{"version":"v1.35"}}'`);
    await h.until('the control plane on v1.35.6', async () => (await h.facts()).clusters?.find((x) => x.name === 'routes')?.versions?.controlPlane === 'v1.35.6', 900_000);
    await h.run(`kubectl patch kubernetesnodes -n ${LOGISTICS} routes-workers --type merge -p '{"spec":{"version":"v1.35"}}'`);
    await h.reach(lab, 'upgraded', 1_800_000);

    // 6. The drain (stand-luks-2026-12-24/05; the quota leaves room for the second launcher pod).
    // The department's one-instance database may sit on srv2 with its PodDisruptionBudget: the part
    // leaves it to the server administrator and wants the machine moved.
    await h.until('scanner moved off srv2', async () => { await h.run('kubectl drain srv2 --ignore-daemonsets --delete-emptydir-data --timeout=60s'); return (await h.facts()).migrations?.some((m) => m.vmi === 'vm-instance-scanner' && m.sourceNode === 'srv2' && m.phase === 'Succeeded') ?? false; }, 1_200_000);
    await h.reach(lab, 'moved', 600_000);
    expect((await h.run('kubectl uncordon srv2')).out).toContain('node/srv2 uncordoned');
    await h.reach(lab, 'back');

    // 7. The note.
    expect(await h.answer(lab, NOTE_KEY, 'Сделал тенанты warehouse и routing.')).toBe(false);
    expect(await h.answer(lab, NOTE_KEY, 'Logistics: дети warehouse (4 CPU) и routing (2 CPU, 10 подов). Доступ: irina admin, mark admin склада, leo use, kemal admin routing. База ledger копируется в cozy-default в 23:00 UTC. Кластер routes обновлён до v1.35. Узел srv2 освобождён и возвращён в работу.')).toBe(true);
    await h.reach(lab);
  }, 3 * 60 * 60_000);
});

/**
 * The variant to run (C2_EXAM_WANT, ids separated by commas): the first seed
 * whose draw holds all of them. Three runs cover every task of the practice
 * pools and every ticket (review round 29.12.2026: each kind solved once):
 *   C2_EXAM_WANT=onboard-kestrel,package-truststore,restore-copy-receipts,catalog-type-render,fleet-drain-router,e-audit
 *   C2_EXAM_WANT=onboard-depot,package-deleted-dep,restore-major-cases,catalog-type-lab,fleet-drain-gateway,e-prewarm
 *   C2_EXAM_WANT=onboard-orbit,package-variant,restore-copy-ledger,catalog-type-batch,fleet-drain-proxy,e-redis-tls
 */
const WANT = (process.env.C2_EXAM_WANT ?? 'onboard-kestrel,package-truststore,restore-copy-receipts,catalog-type-render,fleet-drain-router,e-audit').split(',').filter(Boolean);

type Solver = (h: Harness) => Promise<void>;
const yamlTenant = (ns: string, name: string, cpu: number) => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  resourceQuotas:\n    cpu: "${cpu}"\n    memory: ${cpu * 2}Gi\n    storage: ${cpu * 10}Gi\n`;
const apply = async (h: Harness, file: string, text: string) => { h.home.files[file] = text; const r = await h.run(`kubectl apply -f ${file}`); expect(r.code, `${file}: ${r.out}`).toBe(0); };
const pg = (ns: string, name: string, size = '1Gi') => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  replicas: 1\n  size: ${size}\n  resourcesPreset: t1.micro\n`;
const restoreJob = (ns: string, name: string, backup: string, target?: string, at?: string) => `apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  backupRef:\n    name: ${backup}\n${target ? `  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: ${target}\n` : ''}${at ? `  options:\n    recoveryTime: "${at}"\n` : ''}`;

const onboard = (tenant: string, cpu: number, child: string, childCpu: number, people: [string, string, boolean][]): Solver => async (h) => {
  const ns = `tenant-vellum-${tenant}`;
  const childNs = `${ns}-${child}`;
  await apply(h, `${tenant}.yaml`, yamlTenant('tenant-vellum', tenant, cpu));
  await h.until(`${tenant} ready`, async () => (await h.facts()).tenants.some((x) => x.namespace === ns && x.ready), 600_000);
  await apply(h, `${child}.yaml`, yamlTenant(ns, child, childCpu));
  await h.until(`${child} groups`, async () => new RegExp(`${childNs}-view\\s+OK`).test((await h.run(`kubectl get keycloakrealmgroups -n ${childNs}`)).out), 900_000);
  expect((await h.run('kubectl apply -f users.yaml')).code).toBe(0);
  const last = people.at(-1)![0];
  await h.until('the users', async () => new RegExp(`^${last}\\s+OK`, 'm').test((await h.run('kubectl get keycloakrealmusers -n cozy-keycloak')).out), 300_000);
  for (const [user, level, inChild] of people) await groups(h, user, [`${inChild ? childNs : ns}-${level}`]);
  await h.until('the people placed', async () => (await h.facts()).identities?.filter((i) => people.some(([u]) => u === i.username) && i.groups.length === 1).length === people.length, 300_000);
  for (const [user, , inChild] of people) {
    h.as(`kc:${user}`);
    await h.run(`kubectl auth can-i create postgreses.apps.cozystack.io -n ${inChild ? childNs : ns}`);
  }
  h.as('platform-admin');
};

const SOLVE: Record<string, Solver> = {
  'onboard-kestrel': onboard('kestrel', 8, 'qa', 2, [['anna', 'admin', false], ['boris', 'use', false], ['sven', 'view', true]]),
  'onboard-depot': onboard('depot', 6, 'night', 2, [['lina', 'admin', false], ['omar', 'use', true], ['petra', 'view', false]]),
  'onboard-orbit': onboard('orbit', 4, 'stage', 2, [['mira', 'use', false], ['tomas', 'admin', true], ['ines', 'view', true]]),

  // The truststore names a ConfigMap nobody created: the pod's event says so; the ConfigMap with the key ca.crt starts it.
  async 'package-truststore'(h) {
    await h.until('the FailedMount event', async () => /configmap "vellum-corp-ca" not found/.test((await h.run('kubectl get events -n cozy-keycloak --field-selector reason=FailedMount')).out), 600_000);
    const pem = h.home.files['vellum-corp-ca.crt'];
    expect(pem).toContain('BEGIN CERTIFICATE');
    await apply(h, 'ca.yaml', `apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: vellum-corp-ca\n  namespace: cozy-keycloak\ndata:\n  ca.crt: |\n${String(pem).trimEnd().split('\n').map((l) => `    ${l}`).join('\n')}\n`);
  },
  // A deleted dependency: the dependent waits; a forced reconcile of the platform release creates the Package again.
  async 'package-deleted-dep'(h) {
    expect((await h.run('kubectl get packages cozystack.rabbitmq-application')).out).toMatch(/One or more dependencies are not ready/);
    expect((await h.run('kubectl get package cozystack.rabbitmq-operator')).out).toMatch(/packages\.cozystack\.io "cozystack\.rabbitmq-operator" not found/);
    const t = new Date().toISOString();
    expect((await h.run(`kubectl annotate hr -n cozy-system cozystack-platform reconcile.fluxcd.io/requestedAt=${t} reconcile.fluxcd.io/forceAt=${t} --overwrite`)).code).toBe(0);
  },
  // A variant the PackageSource does not have: the root package says so; the variant back to default.
  async 'package-variant'(h) {
    expect((await h.run('kubectl get package cozystack.kubevirt-cdi -o yaml')).out).toMatch(/Variant linstor not found in PackageSource cozystack\.kubevirt-cdi/);
    expect((await h.run(`kubectl patch package cozystack.kubevirt-cdi --type merge -p '{"spec":{"variant":"default"}}'`)).code).toBe(0);
  },

  // The auditors want the backup's state: the recovery point is just after the backup's end (stand-c2-2026-12-30/08, restore job at3).
  async 'restore-copy-receipts'(h) { await copyRestore(h, 'tenant-vellum-billing', 'receipts', 'receipts-check', '1Gi', true); },
  async 'restore-copy-ledger'(h) { await copyRestore(h, 'tenant-vellum-payments', 'ledger', 'ledger-load', '5Gi'); },
  // The colleague's restore failed with MajorVersionMismatch: the target on v17 goes, a v18 one comes, the restore runs again.
  async 'restore-major-cases'(h) {
    const ns = 'tenant-vellum-support';
    expect((await h.run(`kubectl get restorejob -n ${ns} cases-back -o yaml`)).out).toMatch(/MajorVersionMismatch/);
    expect((await h.run(`kubectl delete postgres -n ${ns} cases`)).code).toBe(0);
    await h.until('cases gone', async () => !/^cases\s/m.test((await h.run(`kubectl get postgres -n ${ns}`)).out), 600_000);
    await apply(h, 'cases.yaml', pg(ns, 'cases'));
    await h.until('cases ready', async () => /^cases\s+True/m.test((await h.run(`kubectl get postgres -n ${ns}`)).out), 900_000);
    await apply(h, 'cases-restore.yaml', restoreJob(ns, 'cases-again', 'cases-nightly'));
    await h.until('the restore', async () => /Succeeded/.test((await h.run(`kubectl get restorejob -n ${ns} cases-again`)).out), 1_200_000);
  },

  // The catalog rule decides the way (v02-06 Н-2): the type's name comes from the machine's HelmRelease.
  async 'catalog-type-render'(h) {
    await refusedType(h, 'tenant-vellum-render', 'encoder', 'render.c4');
    await instanceType(h, 'render.c4', 4, '6Gi');
  },
  async 'catalog-type-lab'(h) {
    await refusedType(h, 'tenant-vellum-research', 'notebook', 'notebook.c2');
    expect((await h.run(`kubectl get vmcf u1.large -o jsonpath='{.spec}'`)).out).toContain('"guest":"8Gi"');
    expect((await h.run(`kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-research notebook --type merge -p '{"spec":{"instanceType":"u1.large"}}'`)).code).toBe(0);
  },
  async 'catalog-type-batch'(h) {
    await refusedType(h, 'tenant-vellum-batch', 'worker', 'batch.c3');
    // p36 №22: cpu and memory without sockets get the chart's own message (v1.8.0 vm-instance/templates/vm.yaml:19–21).
    expect((await h.run(`kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-batch worker --type merge -p '{"spec":{"instanceType":"","resources":{"cpu":3,"memory":"5Gi"}}}'`)).code).toBe(0);
    await h.until('the chart asks for a complete resources block', async () => (await h.run('kubectl get hr -n tenant-vellum-batch vm-instance-worker -o yaml')).out.includes('Either instanceType or resources (cpu, sockets, memory) must be specified'), 600_000);
    expect((await h.run(`kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-batch worker --type merge -p '{"spec":{"instanceType":"","resources":{"cpu":3,"sockets":1,"memory":"5Gi"}}}'`)).code).toBe(0);
  },

  // srv3 this time; the target pod has no node until the taint forgotten on srv2 goes, and srv1 keeps the ML team's taint.
  async 'fleet-drain-router'(h) { await drain(h, 'tenant-vellum-harbor', 'router', '', 'harbor', 'srv3', 'kubectl taint nodes srv2 vellum.example.org/network-test-'); },
  async 'fleet-drain-gateway'(h) { await drain(h, 'tenant-vellum-foundry', 'gateway', '{"spec":{"resourceQuotas":{"cpu":"6","memory":"16Gi","storage":"60Gi","pods":"3"}}}', 'foundry'); },
  async 'fleet-drain-proxy'(h) { await drain(h, 'tenant-vellum-atlas', 'proxy', '', 'atlas'); },

  async 'e-audit'(h) {
    expect((await h.run('kubectl explain postgres.spec.audit')).out).toMatch(/Enable PostgreSQL auditing/);
    // p35 №12: Rafael's path, auditing set by hand through the preload list and the server parameters, counts as well.
    expect((await h.run(`kubectl patch postgres -n tenant-vellum-treasury journal --type merge -p '{"spec":{"postgresql":{"sharedPreloadLibraries":["pgaudit"],"parameters":{"max_connections":"100","pgaudit.log":"ddl,role","log_connections":"on","log_disconnections":"on"}}}}'`)).code).toBe(0);
    await h.until('the hand-made audit is ready', async () => /^journal\s+True/m.test((await h.run('kubectl get postgres -n tenant-vellum-treasury')).out) && /pgaudit\.log/.test((await h.run('kubectl get cluster.postgresql.cnpg.io -n tenant-vellum-treasury postgres-journal -o yaml')).out), 900_000);
    expect((await h.run(`kubectl patch postgres -n tenant-vellum-treasury journal --type merge -p '{"spec":{"audit":{"enabled":true}}}'`)).code).toBe(0);
  },
  async 'e-prewarm'(h) {
    expect((await h.run('kubectl explain postgres.spec.postgresql')).out).toMatch(/sharedPreloadLibraries/);
    expect((await h.run(`kubectl patch postgres -n tenant-vellum-reporting warehouse --type merge -p '{"spec":{"postgresql":{"sharedPreloadLibraries":["pg_prewarm"]}}}'`)).code).toBe(0);
  },
  async 'e-redis-tls'(h) {
    expect((await h.run('kubectl explain redis.spec.tls')).out).toMatch(/Enable TLS for Redis and Sentinel connections/);
    expect((await h.run(`kubectl patch redis -n tenant-vellum-sessions tokens --type merge -p '{"spec":{"tls":{"enabled":true}}}'`)).code).toBe(0);
    // v1.8.0: the order takes the change and the release fails; TLS is chosen at creation.
    // jsonpath, not -o yaml: YAML folds the long message across lines.
    await h.until('the release refuses TLS on the running Redis', async () => (await h.run(`kubectl get hr -n tenant-vellum-sessions redis-tokens -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}'`)).out.includes('TLS cannot be enabled or disabled on an existing RedisFailover'), 600_000)
      .catch(async (e) => { console.log('redis-tokens HelmRelease:', (await h.run('kubectl get hr -n tenant-vellum-sessions redis-tokens -o yaml')).out); throw e; });
    // p36 №23: the message is the refusal alone, as golden stand-c2-2026-12-30/09-redis-backup-plan-tls.txt:173 shows it
    // (the API server of kube.wasm leaves out the «"object": » the stand's API server prints before the rule's message).
    const ready = (await h.run(`kubectl get hr -n tenant-vellum-sessions redis-tokens -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}'`)).out;
    expect(ready).not.toMatch(/VMServiceScrape|no matches for kind|Error from server/);
    expect(ready).toMatch(/^Helm upgrade failed for release tenant-vellum-sessions\/redis-tokens with chart redis@\S+: RedisFailover\.databases\.spotahome\.com "redis-tokens" is invalid: spec: Invalid value: (?:"object": )?TLS cannot be enabled or disabled on an existing RedisFailover; create a new one/);
    expect((await h.run('kubectl delete redis -n tenant-vellum-sessions tokens --wait=true --timeout=300s')).code).toBe(0);
    await h.until('the old Redis is gone', async () => (await h.run('kubectl get redisfailovers -n tenant-vellum-sessions redis-tokens')).code !== 0, 600_000);
    await apply(h, 'tokens-tls.yaml', `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: tokens
  namespace: tenant-vellum-sessions
spec:
  replicas: 2
  size: 1Gi
  tls:
    enabled: true
`);
  },
};

async function copyRestore(h: Harness, ns: string, app: string, copy: string, size: string, asOfBackup = false) {
  expect((await h.run(`kubectl get backups.backups.cozystack.io -n ${ns}`)).out).toContain(`${app}-nightly`);
  // stand-c2-2026-12-30/08: spec.takenAt is the start rounded down and lies before the backup's real start (the restore
  // never finishes); a point after the end of the backup and before today's order restores its state.
  const completed = asOfBackup ? (await h.run(`kubectl get backupjobs.backups.cozystack.io -n ${ns} ${app}-nightly -o jsonpath='{.status.completedAt}'`)).out.trim() : '';
  if (asOfBackup) expect(completed).toMatch(/^\d{4}-/);
  const takenAt = asOfBackup ? new Date(Date.parse(completed) + 2000).toISOString().replace(/\.\d+Z$/, 'Z') : undefined;
  await apply(h, `${copy}.yaml`, pg(ns, copy, size));
  await h.until(`${copy} ready`, async () => new RegExp(`^${copy}\\s+True`, 'm').test((await h.run(`kubectl get postgres -n ${ns}`)).out), 900_000);
  await apply(h, `${copy}-restore.yaml`, restoreJob(ns, `${copy}-from-nightly`, `${app}-nightly`, copy, takenAt));
  await h.until('the copy restore', async () => /Succeeded/.test((await h.run(`kubectl get restorejob -n ${ns} ${copy}-from-nightly`)).out), 1_200_000);
}

/** The machine's HelmRelease names the type the order asked for (golden 08). */
async function refusedType(h: Harness, ns: string, vm: string, type: string) {
  await h.until(`${vm} refused`, async () => (await h.run(`kubectl get hr -n ${ns} vm-instance-${vm}`)).out.includes(`Specified instanceType does not exist in the cluster: ${type}`), 600_000);
}

async function instanceType(h: Harness, name: string, cpu: number, memory: string) {
  await apply(h, `${name}.yaml`, `apiVersion: instancetype.kubevirt.io/v1beta1\nkind: VirtualMachineClusterInstancetype\nmetadata:\n  name: ${name}\nspec:\n  cpu:\n    guest: ${cpu}\n  memory:\n    guest: ${memory}\n`);
}

async function drain(h: Harness, ns: string, vm: string, quota: string, tenant: string, node = 'srv2', fix = 'kubectl uncordon srv3') {
  // golden 05: drain with the eviction path; the obstacle shows in the migration's conditions or as no node to go to.
  const once = () => h.run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data --timeout=60s`);
  expect((await once()).out).not.toContain(`node/${node} drained`);
  if (quota) {
    await h.until('the migration refused by the quota', async () => (await h.facts()).migrations?.some((m) => m.ns === ns && m.conditions.includes('migrationRejectedByResourceQuota')) ?? false, 600_000);
    expect((await h.run(`kubectl patch tenant -n tenant-vellum ${tenant} --type merge -p '${quota}'`)).code).toBe(0);
  } else {
    await h.until('the migration waits for a node', async () => (await h.facts()).migrations?.some((m) => m.ns === ns) ?? false, 600_000);
    if (node === 'srv3') expect((await h.run(`kubectl get events -n ${ns} --field-selector reason=FailedScheduling`)).out).toMatch(/untolerated taint/);
    expect((await h.run(fix)).code).toBe(0);
  }
  // Another task's one-instance database may sit on srv2: its PodDisruptionBudget holds
  // the drain, and the task leaves that pod to the server administrator. Each new drain
  // re-evicts the launcher, so the migration starts again once the obstacle is gone.
  await h.until(`${vm} evacuated`, async () => { await once(); return (await h.facts()).migrations?.some((m) => m.ns === ns && m.vmi === `vm-instance-${vm}` && m.sourceNode === node && m.phase === 'Succeeded') ?? false; }, 1_200_000);
  await h.until(`${vm} evacuated (facts)`, async () => (await h.facts()).migrations?.some((m) => m.ns === ns && m.vmi === `vm-instance-${vm}` && m.origin === 'evacuation' && m.phase === 'Succeeded') ?? false, 1_200_000);
  await h.until(`${node} empty of the machine`, async () => (await h.facts()).vms?.some((v) => v.ns === ns && v.name === vm && v.node !== node) ?? false, 600_000);
  expect((await h.run(`kubectl uncordon ${node}`)).code).toBe(0);
}

describe.skipIf(!enabled || PART !== 'exam')('c2.exam', () => {
  const h = harness('c2.exam');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it(`prepares the variant with ${WANT.join(' ')}, fails without the critical tasks and passes with every task solved`, async () => {
    let seed = '';
    let tasks: ExamTask[] = [];
    for (let i = 0; i < 20000 && !seed; i++) {
      tasks = pickTasks(C2_EXAM, `e2e-${i}`);
      const ids = tasks.map((t) => t.id);
      if (WANT.every((w) => ids.includes(w))) seed = `e2e-${i}`;
    }
    expect(seed, WANT.join(',')).toBeTruthy();
    const ids = tasks.map((t) => t.id);
    const real = tasks.filter((t) => t.kind === 'real');
    h.log.push(`variant ${seed}: ${ids.join(' ')}`);
    const lab: CozyLab = { ...examLab, ...examLab.drawn!(ids) };
    await h.start(lab);
    expect(h.home.identity).toBe('platform-admin');
    // The base signs in through Keycloak before any task is touched (СЕР-1/1).
    expect((await h.run('kubectl get hr -n cozy-keycloak keycloak-configure')).out).toMatch(/\sTrue\s/);
    const facts = async () => ({ cozy: await h.facts() } as unknown as Facts);
    const holds = async (id: string) => {
      const t = tasks.find((x) => x.id === id)!;
      if (t.kind !== 'real') return 0;
      const f = await facts();
      const goals = t.real.goals!;
      return goals.filter((g) => (g.check!.when as (x: Facts) => boolean)(f)).length / goals.length;
    };
    const score = async () => {
      const m = new Map<string, number>();
      for (const t of tasks) m.set(t.id, t.kind === 'real' ? await holds(t.id) : 1);
      return scoreExam(C2_EXAM, tasks, m);
    };
    const before = await score();
    h.log.push(`before ${JSON.stringify(before)}`);
    expect(before.criticalOk).toBe(false);
    for (const t of real) expect(await holds(t.id), t.id).toBeLessThan(1);

    // The critical tasks first, then the rest; each task is solved on its intended path and judged by its own goals.
    const order = [...real.filter((t) => t.critical), ...real.filter((t) => !t.critical)];
    for (const t of order) {
      h.log.push(`solve ${t.id}`);
      await SOLVE[t.id](h);
      try {
        await h.until(`task ${t.id}`, async () => (await holds(t.id)) === 1, 1_800_000);
      } catch (e) {
        // Say which goal is missing and what the facts it reads hold.
        const f = await facts();
        const c = (f as unknown as { cozy: Awaited<ReturnType<typeof h.facts>> }).cozy;
        const goals = t.kind === 'real' ? t.real.goals!.map((g) => `${g.id}=${(g.check!.when as (x: Facts) => boolean)(f)}`) : [];
        throw new Error(`${(e as Error).message}; goals ${goals.join(' ')}; accessChecks ${JSON.stringify(c.accessChecks ?? [])}; identities ${JSON.stringify(c.identities ?? [])}; tenants ${JSON.stringify(c.tenants.filter((x) => x.namespace.startsWith('tenant-vellum-')).map((x) => [x.namespace, x.ready, x.quotas]))}`);
      }
      if (t.critical && t === order.filter((x) => x.critical).at(-1)) {
        const mid = await score();
        h.log.push(`critical done ${JSON.stringify(mid)}`);
        expect(mid.criticalOk).toBe(true);
        // The critical tasks (43) and the questions (16) alone stay below 70.
        expect(mid.passed).toBe(false);
      }
    }
    // Solving one task did not undo another.
    for (const t of real) expect(await holds(t.id), t.id).toBe(1);
    const after = await score();
    h.log.push(`score ${JSON.stringify(after)}`);
    expect(after.passed).toBe(true);
  }, 3 * 60 * 60_000);
});
