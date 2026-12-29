// The capstone (c2.capstone) and the course exam (c2.exam) of «Оператор
// платформы Cozystack» end to end on the in-tab Cozystack under Node. Each
// runs on a fresh platform of its own; pick one per process:
//
//   COZYSTACK_KW=/w/kw C2_FINAL=capstone flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-final-e2e.test.ts --maxWorkers=1
//   COZYSTACK_KW=/w/kw C2_FINAL=exam     flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-final-e2e.test.ts --maxWorkers=1
//
// The capstone: a reference solution through the learner's doors ticks every
// goal, and a child ordered in the wrong namespace does not tick the tree.
// The exam: one variant is drawn and prepared as the exam page prepares it
// (the lab's `drawn` hook with the drawn task ids); the faults of the drawn
// tasks are there, the three critical tasks are solved on their intended
// path and judged with the tasks' own goals, and the score says passed only
// once they hold.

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
    // The department's machine runs on srv2 and its cluster on v1.34.9 (golden 04).
    expect((await h.run(`kubectl get vmi -n ${LOGISTICS} -o wide`)).out).toMatch(/vm-instance-scanner\s+\S+\s+Running\s+\S+\s+srv2/);
    expect((await h.run(`kubectl get kamajicontrolplane -n ${LOGISTICS}`)).out).toMatch(/kubernetes-routes\s.*v1\.34\.9/);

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

    // 5. The upgrade, control plane first (golden 04).
    await h.run(`kubectl patch kubernetes -n ${LOGISTICS} routes --type merge -p '{"spec":{"version":"v1.35"}}'`);
    await h.until('the control plane on v1.35.6', async () => (await h.facts()).clusters?.find((x) => x.name === 'routes')?.versions?.controlPlane === 'v1.35.6', 900_000);
    await h.run(`kubectl patch kubernetesnodes -n ${LOGISTICS} routes-workers --type merge -p '{"spec":{"version":"v1.35"}}'`);
    await h.reach(lab, 'upgraded', 1_800_000);

    // 6. The drain (stand-luks-2026-12-24/05; the quota leaves room for the second launcher pod).
    await h.until('srv2 drained', async () => (await h.run('kubectl drain srv2 --ignore-daemonsets --delete-emptydir-data --timeout=120s')).out.includes('node/srv2 drained'), 1_200_000);
    await h.reach(lab, 'moved', 600_000);
    expect((await h.run('kubectl uncordon srv2')).out).toContain('node/srv2 uncordoned');
    await h.reach(lab, 'back');

    // 7. The note.
    expect(await h.answer(lab, NOTE_KEY, 'Сделал тенанты warehouse и routing.')).toBe(false);
    expect(await h.answer(lab, NOTE_KEY, 'Logistics: дети warehouse (4 CPU) и routing (2 CPU, 10 подов). Доступ: irina admin, mark admin склада, leo use, kemal admin routing. База ledger копируется в cozy-default в 23:00 UTC. Кластер routes обновлён до v1.35. Узел srv2 освобождён и возвращён в работу.')).toBe(true);
    await h.reach(lab);
  }, 3 * 60 * 60_000);
});

describe.skipIf(!enabled || PART !== 'exam')('c2.exam', () => {
  const h = harness('c2.exam');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('prepares the drawn variant, fails without the critical tasks and passes with them', async () => {
    // A variant with the first onboarding, the first package prompt and the first restore.
    let seed = '';
    let tasks: ExamTask[] = [];
    for (let i = 0; i < 500 && !seed; i++) {
      tasks = pickTasks(C2_EXAM, `e2e-${i}`);
      const ids = tasks.map((t) => t.id);
      if (ids.includes('onboard-kestrel') && ids.includes('restore-receipts') && ids.includes('package-signin')) seed = `e2e-${i}`;
    }
    expect(seed).toBeTruthy();
    const ids = tasks.map((t) => t.id);
    h.log.push(`variant ${seed}: ${ids.join(' ')}`);
    const lab: CozyLab = { ...examLab, ...examLab.drawn!(ids) };
    await h.start(lab);
    expect(h.home.identity).toBe('platform-admin');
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

    // The faults of the variant are there (golden 06), and the restore's database is gone (golden 03).
    expect((await h.run('kubectl get hr -n cozy-keycloak keycloak')).out).toMatch(/failed early due to stalled resources/);
    expect((await h.run('kubectl get postgres -n tenant-vellum-billing')).out).not.toMatch(/^receipts\s/m);
    expect(h.home.files['users.yaml']).toContain('name: anna');
    const before = await score();
    expect(before.criticalOk).toBe(false);
    expect(before.passed).toBe(false);

    // package: the cause in the events, then the default storage class back.
    await h.until('the claim event', async () => (await h.run('kubectl get events -n cozy-keycloak --field-selector involvedObject.name=keycloak-db-1')).out.includes('no storage class is set'), 180_000);
    expect((await h.run('kubectl annotate storageclass local storageclass.kubernetes.io/is-default-class=true --overwrite')).code).toBe(0);
    await h.until('the package task', async () => (await holds('package-signin')) === 1, 1_800_000);

    // onboard: the tree, the users with their groups, can-i for each.
    const tenant = (ns: string, name: string, cpu: number) => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  resourceQuotas:\n    cpu: "${cpu}"\n    memory: ${cpu * 2}Gi\n    storage: ${cpu * 10}Gi\n`;
    h.home.files['kestrel.yaml'] = tenant('tenant-vellum', 'kestrel', 8);
    expect((await h.run('kubectl apply -f kestrel.yaml')).code).toBe(0);
    await h.until('kestrel ready', async () => (await h.facts()).tenants.some((x) => x.namespace === 'tenant-vellum-kestrel' && x.ready), 600_000);
    h.home.files['qa.yaml'] = tenant('tenant-vellum-kestrel', 'qa', 2);
    expect((await h.run('kubectl apply -f qa.yaml')).code).toBe(0);
    await h.until('keycloak-configure ready', async () => /keycloak-configure\s.*True/.test((await h.run('kubectl get hr -n cozy-keycloak keycloak-configure')).out), 900_000);
    expect((await h.run('kubectl apply -f users.yaml')).code).toBe(0);
    await h.until('the groups of qa', async () => /tenant-vellum-kestrel-qa-view\s+OK/.test((await h.run('kubectl get keycloakrealmgroups -n tenant-vellum-kestrel-qa')).out), 600_000);
    await h.until('the users', async () => /^sven\s+OK/m.test((await h.run('kubectl get keycloakrealmusers -n cozy-keycloak')).out), 300_000);
    for (const [user, group] of [['anna', 'tenant-vellum-kestrel-admin'], ['boris', 'tenant-vellum-kestrel-use'], ['sven', 'tenant-vellum-kestrel-qa-view']]) await groups(h, user, [group]);
    await h.until('the people placed', async () => (await holds('onboard-kestrel')) >= 2 / 3, 300_000);
    for (const [user, ns] of [['anna', 'tenant-vellum-kestrel'], ['boris', 'tenant-vellum-kestrel'], ['sven', 'tenant-vellum-kestrel-qa']]) {
      h.as(`kc:${user}`);
      await h.run(`kubectl auth can-i create postgreses.apps.cozystack.io -n ${ns}`);
    }
    h.as('platform-admin');
    await h.until('the onboarding task', async () => (await holds('onboard-kestrel')) === 1, 300_000);

    // restore (golden 03): the empty database with the same values, then the RestoreJob; the task counts the rows itself.
    const ns = 'tenant-vellum-billing';
    // The ticket counts only once the backup left after the deletion was read (rows.ts restoreTicket `read`).
    expect((await h.run(`kubectl get backups.backups.cozystack.io -n ${ns}`)).out).toContain('receipts-1');
    h.home.files['receipts.yaml'] = `apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: receipts\n  namespace: ${ns}\nspec:\n  replicas: 1\n  size: 1Gi\n  resourcesPreset: t1.micro\n`;
    expect((await h.run('kubectl apply -f receipts.yaml')).out).toContain('postgres.apps.cozystack.io/receipts created');
    await h.until('receipts ready', async () => /^receipts\s+True/m.test((await h.run(`kubectl get postgres -n ${ns}`)).out), 600_000);
    h.home.files['restore.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: receipts-back\n  namespace: ${ns}\nspec:\n  backupRef:\n    name: receipts-1\n  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: receipts\n`;
    expect((await h.run('kubectl apply -f restore.yaml')).code).toBe(0);
    await h.until('the restore', async () => /Succeeded/.test((await h.run(`kubectl get restorejob -n ${ns} receipts-back`)).out), 1_200_000);
    await h.until('the restore task', async () => (await holds('restore-receipts')) === 1, 300_000);

    const after = await score();
    h.log.push(`score ${JSON.stringify(after)}`);
    expect(after.criticalOk).toBe(true);
    // The critical tasks (43) and the questions (16) alone stay below 70; with the rest of the variant it passes.
    expect(after.passed).toBe(false);
    expect(scoreExam(C2_EXAM, tasks, new Map(tasks.map((t) => [t.id, 1]))).passed).toBe(true);
  }, 3 * 60 * 60_000);
});
