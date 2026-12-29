// The practical tasks of the exam of course C2 (C2-DESIGN «Итоговый урок и
// экзамен»): one builder per pool of the weight table, each with two variants
// of names, and what the exam platform must prepare for the variant drawn
// (labs/exam-lab.ts builds the lab c2.exam from it). Every task is judged on
// the platform's facts as the labs judge their goals; the exam has no answer
// fields.
//
// Pools and their sources (paths from goldens/1.8.0/, «golden NN» =
// stand-c2-2026-12-24/NN):
// - onboard (20, critical): a tenant with a child in the parent's pool and
//   three people in Keycloak groups checked with `kubectl auth can-i`
//   (golden 01, golden 02, golden 09; the lab c2.onboard-team);
// - package (10, critical): the DependenciesNotReady chain held by
//   cozy-keycloak/keycloak, whose database claim has no storage class
//   (golden 06; platform-components.ts STUCK_KEYCLOAK_PREPARE; the lab
//   c2.stuck-package). Golden 06 has one such chain, so the two variants
//   differ in what the platform team saw first and what a colleague already
//   tried, not in the root;
// - restore (13, critical): a deleted database brought back from its backup,
//   and its rows read (golden 03; the ticket builder restoreTicket);
// - catalog (11): a kind switched off for the platform (golden 07) or one
//   image added through the image collection and a disk ordered from it
//   (golden 08; the lab c2.catalog);
// - fleet (13): a tenant cluster upgraded, control plane first (golden 04),
//   or a node freed whose machine waits on the tenant quota
//   (stand-luks-2026-12-24/05-drain-quota-migration.txt; golden 05);
// - ticket (8 + 8): two tickets of EXAM_TICKETS (tickets/pool.ts) on the
//   tree TICKETS_TREE.
//
// The package fault takes the default storage class away, so it is prepared
// last, after every task that needs a volume has its applications running.
// It also needs Keycloak not installed yet, so the tickets that need the
// realm before the exam starts (rows 1 and 9) are not drawn here; row 6 is
// the restore pool's own ground. `apart` keeps tasks that change the same
// thing out of one variant (engine/quiz/exam.ts pickTasks).

import { bi, type Bi } from '../../../../core/i18n';
import type { ExamTask, Facts, RealGoal } from '../../../../core/types';
import type { CozyFacts, LabSetup, PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import { STUCK_KEYCLOAK_PREPARE } from '../../../../engine/cozystack-kw/platform-components';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';
import { cozy } from '../../c0/m5/shared';
import { kubectlCalls, readsEvents, readsResource } from '../../labs/cmd';
import { cores, groupsOf, realmUser, tenantYaml } from './tickets/kit';
import { EXAM_TICKETS, VELLUM, ticketTask } from './tickets/pool';
import { VDI_FILE } from './catalog';
import { restoreTicket } from './tickets/rows';

/** What a drawn task asks of the exam platform: manifests and steps, files, and a setup run after `prepare`. */
export interface ExamPrep {
  prepare?: (string | PrepareStep)[];
  files?: Record<string, string | Bi>;
  setup?: (s: LabSetup) => Promise<void>;
  /** Runs after every other task's setup (the package fault takes the default storage class away). */
  last?: boolean;
}

export interface C2ExamTask { task: ExamTask; prep: ExamPrep }

const ON = 'cozystack';
const goal = (id: string, label: Bi, when: (c: CozyFacts) => boolean, fail: { if: (c: CozyFacts) => boolean; say: Bi }[] = []): RealGoal => ({
  id, label, on: ON,
  check: { when: (f: Facts) => when(cozy(f)), fail: fail.map((x) => ({ if: (f: Facts) => x.if(cozy(f)), say: x.say })) },
});
const real = (id: string, weight: number, pool: string, prompt: Bi, concepts: string[], goals: RealGoal[], extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, pool, kind: 'real', real: { prompt, concepts, goals }, ...extra }) as ExamTask;

const getJson = async (s: LabSetup, ...args: string[]): Promise<Record<string, any> | undefined> => {
  const r = await s.kubectl(['get', ...args, '-o', 'json']);
  if (r.code !== 0) return undefined;
  try { return JSON.parse(r.stdout); } catch { return undefined; }
};
const createMissing = async (s: LabSetup, manifest: string) => {
  const r = await s.kubectl(['create', '--save-config', '-f', '-'], manifest);
  if (r.code !== 0 && !/AlreadyExists|already exists/.test(r.stderr)) throw new Error(r.stderr || r.stdout);
};
const condOf = (o: Record<string, any> | undefined, type: string) => (o?.status?.conditions ?? []).find((c: { type: string }) => c.type === type)?.status;
const untilApp = (s: LabSetup, plural: string, name: string, ns: string, timeout = 900_000) =>
  s.until(bi(`приложение ${name} становится готовым`, `application ${name} is getting ready`), async () => condOf(await getJson(s, `${plural}.apps.cozystack.io`, '-n', ns, name), 'Ready') === 'True', timeout);
const appIn = (c: CozyFacts, kind: string, name: string, ns: string) => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === ns && !a.deleting);
const ready = (a: ReturnType<typeof appIn>) => a?.ready?.status === 'True';
const tenantOf = (c: CozyFacts, ns: string) => c.tenants.find((t) => t.namespace === ns);
const quotaBody = (cpu: string, memory: string, storage: string) => `  resourceQuotas:\n    cpu: "${cpu}"\n    memory: ${memory}\n    storage: ${storage}\n`;

/** Vellum grows for the exam: the tickets' tree takes 66 of its 80 CPU, and the exam's own tenants need about 50 more (a tenant cluster takes 30, golden 04). */
export const VELLUM_FOR_EXAM: PrepareStep = { kubectl: ['patch', 'tenants.apps.cozystack.io', '-n', 'tenant-root', 'vellum', '--type=merge', '-p', '{"spec":{"resourceQuotas":{"cpu":"120","memory":"240Gi","storage":"1200Gi"}}}'], required: true };

// ── onboard (20, critical) ──

export interface OnboardPerson { user: string; email: string; level: 'admin' | 'use' | 'view'; inChild: boolean; role: Bi }
export interface OnboardNames { id: string; tenant: string; title: Bi; cpu: string; child: string; childCpu: string; people: OnboardPerson[] }

/** Whether `kubectl auth can-i` was asked for this person: as them, with --as, or with --as-group of their group (facts-c2.ts canIChecks). */
export const askedFor = (c: CozyFacts, p: { user: string; email: string }, group: string) =>
  (c.accessChecks ?? []).some((a) => a.via === 'can-i' && (a.user === p.user || a.user === p.email || a.groups.includes(group)));

export function onboardTask(n: OnboardNames): C2ExamTask {
  const ns = `${VELLUM}-${n.tenant}`;
  const childNs = `${ns}-${n.child}`;
  const group = (p: OnboardPerson) => `${p.inChild ? childNs : ns}-${p.level}`;
  const tree = (c: CozyFacts) => {
    const parent = tenantOf(c, ns);
    const child = tenantOf(c, childNs);
    return !!parent && parent.ready && parent.parentNs === VELLUM && cores(parent.quotas.cpu) === cores(n.cpu)
      && !!child && child.ready && child.parentNs === ns && cores(child.quotas.cpu) === cores(n.childCpu);
  };
  const placed = (c: CozyFacts) => n.people.every((p) => { const g = groupsOf(c, p.user); return g.length === 1 && g[0] === group(p); });
  const who = n.people.map((p) => bi(
    `\`${p.user}\` (${p.role.ru}) — уровень \`${p.level}\` в тенанте \`${p.inChild ? n.child : n.tenant}\``,
    `\`${p.user}\` (${p.role.en}) — the \`${p.level}\` level in the tenant \`${p.inChild ? n.child : n.tenant}\``,
  ));
  const task = real(n.id, 20, 'onboard', bi(
    `«Веллум» подключает ${n.title.ru}. Создайте в \`${VELLUM}\` тенант \`${n.tenant}\` с квотой в ${n.cpu}\u00a0процессоров, ${cores(n.cpu) * 2}\u00a0ГиБ памяти и ${cores(n.cpu) * 10}\u00a0ГиБ хранилища, а в нём дочерний тенант \`${n.child}\` на ${n.childCpu}\u00a0процессора, ${cores(n.childCpu) * 2}\u00a0ГиБ памяти и ${cores(n.childCpu) * 10}\u00a0ГиБ хранилища. Отдел кадров уже описал учётные записи трёх человек в файле \`users.yaml\`, но не указал групп. Дайте каждому ровно тот уровень, который ему нужен: ${who.map((x) => x.ru).join('; ')}. Затем проверьте права каждого вопросом к API-серверу командой \`kubectl auth can-i\`. Пользователи появятся в Keycloak только тогда, когда заработает вход через Keycloak, поэтому эту задачу решают после задачи о пакете платформы.`,
    `Vellum is onboarding ${n.title.en}. Create the tenant \`${n.tenant}\` in \`${VELLUM}\` with a quota of ${n.cpu} CPUs, ${cores(n.cpu) * 2}\u00a0GiB of memory and ${cores(n.cpu) * 10}\u00a0GiB of storage, and in it the child tenant \`${n.child}\` with ${n.childCpu} CPUs, ${cores(n.childCpu) * 2}\u00a0GiB of memory and ${cores(n.childCpu) * 10}\u00a0GiB of storage. HR has already described the accounts of three people in the file \`users.yaml\`, but named no groups. Give each of them exactly the level they need: ${who.map((x) => x.en).join('; ')}. Then check each person’s rights by asking the API server with \`kubectl auth can-i\`. The users appear in Keycloak only once sign-in through Keycloak works, so this task is solved after the task about the platform package.`,
  ), ['cozy.quota-pool', 'cozy.tenant-groups', 'cozy.keycloak-realm-user', 'cozy.access-inheritance'], [
    goal('tree', bi(`Тенант \`${n.tenant}\` и его ребёнок \`${n.child}\` готовы с заданными квотами`, `The tenant \`${n.tenant}\` and its child \`${n.child}\` are ready with the quotas asked`), tree, [
      { if: (c) => !!tenantOf(c, `${VELLUM}-${n.child}`), say: bi(`Тенант \`${n.child}\` создан в \`${VELLUM}\` и стал ребёнком \`vellum\`, а не \`${n.tenant}\`: родителя задаёт пространство имён заказа.`, `The tenant \`${n.child}\` was created in \`${VELLUM}\` and became a child of \`vellum\` rather than of \`${n.tenant}\`: the namespace of the order sets the parent.`) },
    ]),
    goal('people', bi('Каждый из трёх человек состоит ровно в одной группе своего уровня', 'Each of the three people is in exactly one group of their level'), placed, [
      { if: (c) => n.people.some((p) => groupsOf(c, p.user).some((g) => g !== group(p) && g.startsWith(VELLUM))), say: bi('Кто-то попал в группу не того уровня или не того тенанта. Группа тенанта действует и во всех его потомках, а уровень выше нужного даёт лишние права.', 'Someone is in a group of the wrong level or the wrong tenant. A tenant’s group holds in all its descendants too, and a level above the needed one gives extra rights.') },
    ]),
    goal('checked', bi('Права каждого проверены вопросом `kubectl auth can-i`', 'Each person’s rights are checked with `kubectl auth can-i`'), (c) => placed(c) && n.people.every((p) => askedFor(c, p, group(p)))),
  ], { critical: true, apart: [ns] });
  const users = n.people.map((p) => realmUser(p.user, p.email, [])).join('---\n');
  return { task, prep: { files: { 'users.yaml': users } } };
}

// ── package (10, critical) ──

const isTrue = (c: CozyFacts, ns: string, name: string) => c.releases.find((r) => r.ns === ns && r.name === name)?.ready?.status === 'True';
const notReady = (c: CozyFacts) => c.releases.filter((r) => r.ns.startsWith('cozy-') && r.ready?.status !== 'True');
/** The learner read the cause: the claim keycloak-db-1 without a storage class (golden 06). */
export const sawStorageCause = (c: CozyFacts) => c.typed.some((x) => kubectlCalls(x.line).some((k) => readsEvents(k) || readsResource(k, ['pvc', 'persistentvolumeclaim', 'persistentvolumeclaims', 'pod', 'pods', 'po']))
  && /no storage class is set|no persistent volumes available for this claim/.test(x.out));
const ignoredDeps = (c: CozyFacts) => c.typed.some((x) => /ignoreDependencies/.test(x.line) && x.exit === 0);

/** The package fault of golden 06 on the exam platform: run last; a stuck or repaired Keycloak is left alone (a reload runs it again). */
async function stuckKeycloak(s: LabSetup): Promise<void> {
  const hr = await getJson(s, 'hr', '-n', 'cozy-keycloak', 'keycloak');
  const r = (hr?.status?.conditions ?? []).find((c: { type: string }) => c.type === 'Ready');
  if (r && (r.status === 'True' || /failed early due to stalled resources/.test(r.message ?? ''))) return;
  for (const step of STUCK_KEYCLOAK_PREPARE) {
    if ('kubectl' in step) {
      const x = await s.kubectl(step.kubectl);
      if (x.code !== 0 && step.required) throw new Error(x.stderr || x.stdout);
      continue;
    }
    const { args, match, timeoutSec } = step.wait;
    await s.until(bi('HelmRelease keycloak останавливается с ошибкой', 'the keycloak HelmRelease stops with an error'), async () => new RegExp(match).test((await s.kubectl(args)).stdout), (timeoutSec ?? 600) * 1000);
  }
}

export function packageTask(id: string, prompt: Bi): C2ExamTask {
  const task = real(id, 10, 'package', prompt, ['cozy.dependencies-not-ready', 'cozy.platform-package'], [
    goal('cause', bi('Причина найдена в событиях пространства имён корневого HelmRelease', 'The cause is found in the events of the root HelmRelease’s namespace'), sawStorageCause),
    goal('ready', bi('Корневой HelmRelease и все HelmRelease платформы готовы', 'The root HelmRelease and every HelmRelease of the platform are ready'), (c) => isTrue(c, 'cozy-keycloak', 'keycloak') && c.releases.some((r) => r.ns.startsWith('cozy-')) && notReady(c).length === 0 && !ignoredDeps(c), [
      { if: ignoredDeps, say: bi('`ignoreDependencies` только убирает ожидание: зависимый пакет перестаёт ждать, но то, чего он ждал, от этого не становится готовым. Уберите ключ и устраните причину в корне цепочки.', '`ignoreDependencies` only removes the wait: the dependent package stops waiting, but what it waited for does not become ready because of that. Remove the key and remove the cause at the root of the chain.') },
    ]),
  ], { critical: true, apart: ['cozy-keycloak', 'storage-default'] });
  return { task, prep: { setup: stuckKeycloak, last: true } };
}

// ── restore (13, critical) ──

export function restoreTask(id: string, tenant: string, app: string, who: Bi): C2ExamTask {
  const ns = `${VELLUM}-${tenant}`;
  const d = restoreTicket({ id, ns, app, backup: `${app}-1`, who });
  // The ticket's own check counts the three orders in the restored database (the SQL facts), as lab c2.restore-deleted does.
  return {
    task: ticketTask(d, 13, { pool: 'restore', critical: true, apart: [ns] }),
    prep: { prepare: [tenantYaml(VELLUM, tenant, quotaBody('4', '8Gi', '40Gi')), ...(d.prepare.prepare ?? [])], setup: d.prepare.setup },
  };
}

// ── catalog (11) ──

const VDI_PKG = 'cozystack.vm-default-images';
export const ALPINE = 'alpine-3.21';
/** Golden 08: the one image of the collection. */
export const ALPINE_URL = 'https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/cloud/nocloud_alpine-3.21.7-x86_64-bios-cloudinit-r0.qcow2';

/** The image collection holds only ALPINE, imported, through a Package the platform release adopted (lab c2.catalog). */
export const alpineCollection = (c: CozyFacts) => {
  const p = (c.packages ?? []).find((x) => x.name === VDI_PKG);
  const own = ((p?.values?.['vm-default-images'] as { images?: { name: string }[] } | undefined)?.images ?? []);
  const list = c.catalog?.images ?? [];
  return (c.bundles?.enabled ?? []).includes(VDI_PKG) && !!p?.ownedByPlatform && own.length === 1 && list.length === 1 && list[0].image === ALPINE && list[0].phase === 'Succeeded';
};
export const alpineDisk = (c: CozyFacts, ns: string, disk: string) => c.apps.find((a) => a.kind === 'VMDisk' && a.ns === ns && a.name === disk && (a.spec.source as { image?: { name?: string } } | undefined)?.image?.name === ALPINE);

export function catalogOffTask(id: string, pkg: string, kind: string, why: Bi): C2ExamTask {
  const off = (c: CozyFacts) => (c.bundles?.disabled ?? []).includes(pkg);
  const gone = (c: CozyFacts) => !(c.packages ?? []).some((p) => p.name === pkg) && !(c.catalog?.kinds ?? []).includes(kind);
  const task = real(id, 11, 'catalog', bi(
    `${why.ru} Выключите вид \`${kind}\` для всей платформы так, чтобы его не осталось ни в каталоге, ни в API и чтобы платформа не вернула его при следующей сверке.`,
    `${why.en} Switch the kind \`${kind}\` off for the whole platform so that it is gone from both the catalog and the API, and so that the platform does not bring it back at its next reconciliation.`,
  ), ['cozy.bundles', 'cozy.keep-policy'], [
    goal('off', bi(`Пакет \`${pkg}\` в списке выключенных пакетов платформы`, `The package \`${pkg}\` is on the platform’s list of disabled packages`), off, [
      { if: (c) => !off(c) && !(c.packages ?? []).some((p) => p.name === pkg), say: bi('Пакет удалён, но его нет в списке выключенных, и релиз платформы создаст его заново при следующей сверке.', 'The package is deleted, but it is not on the disabled list, and the platform release creates it again at its next reconciliation.') },
    ]),
    goal('gone', bi(`Вида \`${kind}\` больше нет в каталоге`, `The kind \`${kind}\` is gone from the catalog`), (c) => off(c) && gone(c), [
      { if: (c) => off(c) && (c.packages ?? []).some((p) => p.name === pkg && p.keep), say: bi('Пакет в списке выключенных, но сам объект `Package` остался: на нём стоит аннотация `helm.sh/resource-policy: keep`, поэтому релиз платформы его не удаляет.', 'The package is on the disabled list, but the `Package` object itself remains: it carries the annotation `helm.sh/resource-policy: keep`, so the platform release does not delete it.') },
    ]),
  ], { apart: ['cozy-system'] });
  return { task, prep: {} };
}

export function catalogImageTask(id: string, tenant: string, disk: string, team: Bi): C2ExamTask {
  const ns = `${VELLUM}-${tenant}`;
  const pkg = (c: CozyFacts) => (c.packages ?? []).find((p) => p.name === VDI_PKG);
  const own = (c: CozyFacts) => ((pkg(c)?.values?.['vm-default-images'] as { images?: { name: string }[] } | undefined)?.images ?? []);
  const task = real(id, 11, 'catalog', bi(
    `${team.ru} просит готовый образ Alpine 3.21 для своих машин. Включите на платформе коллекцию образов так, чтобы в ней был только образ \`${ALPINE}\` (адрес \`${ALPINE_URL}\`, том \`1Gi\` в классе \`replicated\`), а не все шестнадцать образов чарта. Заготовка объекта Package с этим образом лежит в файле \`vdi.yaml\`. Затем закажите в тенанте \`${tenant}\` диск \`${disk}\` из этого образа и дождитесь, пока он будет готов.`,
    `${team.en} asks for a ready Alpine 3.21 image for its machines. Turn on the platform’s image collection so that it holds only the \`${ALPINE}\` image (the address \`${ALPINE_URL}\`, a \`1Gi\` volume in the \`replicated\` class) rather than all sixteen images of the chart. A draft of the Package object with this image is in the file \`vdi.yaml\`. Then order the disk \`${disk}\` from this image in the tenant \`${tenant}\` and wait until it is ready.`,
  ), ['cozy.helm-adoption', 'cozy.bundles'], [
    goal('collection', bi(`Коллекция образов включена с одним образом \`${ALPINE}\`, и он загружен`, `The image collection is on with the one image \`${ALPINE}\`, and it is imported`), alpineCollection, [
      { if: (c) => (c.bundles?.enabled ?? []).includes(VDI_PKG) && own(c).length === 0, say: bi('Коллекция включена без своего списка образов, и платформа загружает все образы чарта. Сначала нужен свой объект `Package` с одним образом.', 'The collection is on without a list of its own, and the platform imports every image of the chart. A `Package` object of your own with one image comes first.') },
      { if: (c) => !!pkg(c) && !pkg(c)!.ownedByPlatform, say: bi('Свой объект `Package` создан без меток и аннотаций, по которым релиз платформы берёт его под своё управление, поэтому Helm отказывается его принять.', 'Your own `Package` object was created without the labels and annotations by which the platform release takes it over, so Helm refuses to adopt it.') },
    ]),
    goal('disk', bi(`Диск \`${disk}\` из образа \`${ALPINE}\` готов`, `The disk \`${disk}\` from the image \`${ALPINE}\` is ready`), (c) => alpineCollection(c) && ready(alpineDisk(c, ns, disk))),
  ], { apart: [ns, 'vm-default-images', 'cozy-system'] });
  return { task, prep: { prepare: [tenantYaml(VELLUM, tenant, quotaBody('4', '8Gi', '40Gi'))], files: { 'vdi.yaml': VDI_FILE } } };
}

// ── fleet (13) ──

const FROM = 'v1.34';
const TO = 'v1.35';
/** Golden 04: v1.34 → KamajiControlPlane v1.34.9, v1.35 → MachineDeployment v1.35.6. */
const FROM_FULL = 'v1.34.9';
const TO_FULL = 'v1.35.6';

/** A tenant cluster and its node group, both on v1.34 (lab c2.cluster-upgrade). */
export const clusterOrder = (ns: string, cluster: string, version = FROM) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ${cluster}
  namespace: ${ns}
spec:
  version: ${version}
  controlPlane:
    replicas: 2
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ${cluster}-workers
  namespace: ${ns}
spec:
  cluster: ${cluster}
  version: ${version}
  minReplicas: 1
  maxReplicas: 2
  instanceType: u1.medium
`;

/** The upgrade of golden 04 as the facts show it: control plane first, then the pool, a new machine Running before each old one went, every node on the new version. */
export function upgraded(c: CozyFacts, ns: string, cluster: string): { cp: boolean; pool: boolean; nodes: boolean } {
  const pool = `${cluster}-workers`;
  const cl = (c.clusters ?? []).find((x) => x.name === cluster && x.ns === ns);
  const v = cl?.versions;
  const cp = !!v && v.app === TO && v.controlPlane === TO_FULL && v.controlPlaneReady;
  const p = v?.pools.find((x) => x.name === pool);
  const ms = (cl?.machines ?? []).filter((m) => m.pool === `kubernetes-${pool}`);
  const fresh = ms.filter((m) => m.version === TO_FULL && m.running !== undefined);
  const old = ms.filter((m) => m.version === FROM_FULL);
  const surge = fresh.length > 0 && old.length > 0 && old.every((o) => o.deleted !== undefined && fresh.some((x) => x.running! <= o.deleted!));
  const poolDone = cp && p?.version === TO && p.machineDeployment === TO_FULL && surge;
  const n = cl?.nodes ?? [];
  return { cp, pool: poolDone, nodes: poolDone && n.length > 0 && n.every((x) => x.ready && x.version === TO_FULL) };
}

/** The refusal of a node group's release, if it is not ready. */
export const poolRefusal = (c: CozyFacts, ns: string, cluster: string) => { const r = c.releases.find((x) => x.ns === ns && x.name === `kubernetes-nodes-${cluster}-workers`); return r?.ready?.status === 'False' ? r.ready.message ?? '' : ''; };

export const untilClusterUp = (s: LabSetup, ns: string, cluster: string) => s.until(bi(`кластер ${cluster} и его узел готовы`, `the cluster ${cluster} and its node are ready`), async () => {
  const kcp = await getJson(s, 'kamajicontrolplane', '-n', ns, `kubernetes-${cluster}`);
  const md = await getJson(s, 'machinedeployment', '-n', ns, `kubernetes-${cluster}-workers`);
  return !!kcp?.status?.ready && (md?.status?.readyReplicas ?? 0) >= 1;
}, 1_200_000);

export function upgradeTask(id: string, tenant: string, cluster: string, who: Bi): C2ExamTask {
  const ns = `${VELLUM}-${tenant}`;
  const pool = `${cluster}-workers`;
  const task = real(id, 13, 'fleet', bi(
    `${who.ru} просит обновить кластер \`${cluster}\` в тенанте \`${tenant}\` с \`${FROM}\` до \`${TO}\`. В кластере одна группа рабочих узлов, \`${pool}\`, и её версия указана явно. Обновите кластер так, чтобы ни один узел не остался на старой версии, а работа клиента не прерывалась.`,
    `${who.en} asks to upgrade the cluster \`${cluster}\` in the tenant \`${tenant}\` from \`${FROM}\` to \`${TO}\`. The cluster has one group of worker nodes, \`${pool}\`, and its version is set explicitly. Upgrade the cluster so that no node stays on the old version and the customer’s work is not interrupted.`,
  ), ['cozy.pool-version-check', 'cozy.surge-rollout', 'cozy.minor-version'], [
    goal('cp', bi(`Control plane кластера \`${cluster}\` работает на ${TO_FULL}`, `The control plane of \`${cluster}\` runs ${TO_FULL}`), (c) => upgraded(c, ns, cluster).cp),
    goal('pool', bi('Группа узлов обновлена после control plane, и новый узел поднялся раньше, чем ушёл старый', 'The node group is upgraded after the control plane, and the new node came up before the old one left'), (c) => upgraded(c, ns, cluster).pool, [
      { if: (c) => /is ahead of parent cluster/.test(poolRefusal(c, ns, cluster)), say: bi('Чарт группы узлов отказал: группа не может обогнать версию control plane. Сначала обновите сам кластер.', 'The node group’s chart refused: a group may not run ahead of its control plane. Upgrade the cluster itself first.') },
      { if: (c) => /value must be one of/.test(poolRefusal(c, ns, cluster)), say: bi(`Релиз группы отказал: в \`spec.version\` пишут минорную версию \`${TO}\`, а не полный номер.`, `The group’s release refused: \`spec.version\` takes the minor version \`${TO}\`, not the full number.`) },
    ]),
    goal('nodes', bi(`Все узлы кластера работают на ${TO_FULL}`, `Every node of the cluster runs ${TO_FULL}`), (c) => upgraded(c, ns, cluster).nodes),
  ], { apart: [ns, 'tenant-cluster'] });
  return {
    task,
    prep: { prepare: [tenantYaml(VELLUM, tenant, quotaBody('30', '40Gi', '150Gi')), clusterOrder(ns, cluster)], setup: (s) => untilClusterUp(s, ns, cluster) },
  };
}

export const DRAIN_NODE = 'srv2';
const OTHERS = ['srv1', 'srv3'];

/** A CirrOS disk on replicated storage, so the machine can migrate (lab c2.drain-vms). */
export const cirrosDisk = (ns: string, name: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;
export const cirrosVm = (ns: string, name: string, type: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  runStrategy: Always
  instanceType: ${type}
  instanceProfile: cirros
  disks:
  - name: ${name}
`;

/** Orders the machine (its disk is in `prepare`) and puts it on srv2, cordoning the other nodes for the move and lifting them again (lab c2.drain-vms). */
export async function machineOnNode(s: LabSetup, ns: string, vm: string, type: string): Promise<void> {
  await untilApp(s, 'vmdisks', vm, ns, 600_000);
  await createMissing(s, cirrosVm(ns, vm, type));
  const where = async () => (await getJson(s, 'vmi', '-n', ns, `vm-instance-${vm}`))?.status;
  await s.until(bi(`машина ${vm} запущена`, `the machine ${vm} is running`), async () => (await where())?.phase === 'Running', 900_000);
  if ((await where())?.nodeName === DRAIN_NODE) return;
  for (const n of OTHERS) await s.kubectl(['cordon', n]);
  try {
    await s.kubectl(['delete', 'vmi', '-n', ns, `vm-instance-${vm}`, '--ignore-not-found', '--wait=false']);
    await s.until(bi(`машина ${vm} запускается на ${DRAIN_NODE}`, `the machine ${vm} starts on ${DRAIN_NODE}`), async () => { const st = await where(); return st?.phase === 'Running' && st.nodeName === DRAIN_NODE; }, 600_000);
  } finally {
    for (const n of OTHERS) await s.kubectl(['uncordon', n]);
  }
}

/** The machine left srv2 by an evacuation (a drain), runs elsewhere and never stopped. */
export const evacuated = (c: CozyFacts, ns: string, vm: string) => {
  const v = (c.vms ?? []).find((x) => x.ns === ns && x.name === vm);
  return (c.migrations ?? []).some((m) => m.ns === ns && m.vmi === `vm-instance-${vm}` && m.origin === 'evacuation' && m.phase === 'Succeeded') && !!v && v.ready && v.node !== DRAIN_NODE && !v.interrupted;
};

export function drainTask(id: string, tenant: string, vm: string): C2ExamTask {
  const ns = `${VELLUM}-${tenant}`;
  // stand-luks-2026-12-24/05: 12Gi holds one launcher pod of u1.large (8Gi) and not a second one, so the evacuation waits on the quota.
  const quota = { cpu: '6', memory: '12Gi', storage: '60Gi' };
  const memory = (c: CozyFacts) => quotaNumber('memory', (c.tenantTree ?? []).find((t) => t.namespace === ns)?.quota.memory ?? quota.memory);
  const task = real(id, 13, 'fleet', bi(
    `Администратор серверов просит освободить узел \`${DRAIN_NODE}\` для замены памяти. На нём работает машина \`${vm}\` тенанта \`${tenant}\`, и клиент не должен заметить переезда. Освободите узел, не перезапуская машину, а когда администратор сообщит, что работы закончены, верните узел в работу. Если переезду что-то помешает, найдите причину и устраните её в пределах пула тенанта \`vellum\`.`,
    `The server administrator asks to free the node \`${DRAIN_NODE}\` to replace its memory. The machine \`${vm}\` of the tenant \`${tenant}\` runs on it, and the customer must not notice the move. Free the node without restarting the machine, and when the administrator reports that the work is done, put the node back into service. If something holds the move, find the cause and remove it within the pool of the tenant \`vellum\`.`,
  ), ['cozy.live-migration', 'cozy.migration-headroom', 'cozy.eviction-interceptor'], [
    goal('moved', bi(`Машина \`${vm}\` переехала с \`${DRAIN_NODE}\` живой миграцией и не перезапускалась`, `The machine \`${vm}\` moved off \`${DRAIN_NODE}\` by live migration and did not restart`), (c) => evacuated(c, ns, vm), [
      { if: (c) => !!(c.vms ?? []).find((x) => x.ns === ns && x.name === vm)?.interrupted, say: bi('Машина перезапускалась. Так бывает, когда под virt-launcher удаляют или узел освобождают в обход вытеснения: без остановки машину переносит только вытеснение, которое KubeVirt превращает в миграцию.', 'The machine restarted. This happens when the virt-launcher pod is deleted or the node is freed bypassing eviction: only an eviction, which KubeVirt turns into a migration, moves a machine without stopping it.') },
      { if: (c) => (c.migrations ?? []).some((m) => m.ns === ns && m.conditions.includes('migrationRejectedByResourceQuota')) && memory(c) <= quotaNumber('memory', quota.memory), say: bi('Миграция ждёт: второму поду virt-launcher не хватает квоты памяти тенанта.', 'The migration waits: the second virt-launcher pod lacks the tenant’s memory quota.') },
    ]),
    goal('back', bi(`Узел \`${DRAIN_NODE}\` снова принимает поды`, `The node \`${DRAIN_NODE}\` takes pods again`), (c) => evacuated(c, ns, vm) && c.nodes.find((n) => n.name === DRAIN_NODE)?.unschedulable === false),
  ], { apart: [ns, 'node-drain'] });
  return {
    task,
    prep: {
      prepare: [tenantYaml(VELLUM, tenant, quotaBody(quota.cpu, quota.memory, quota.storage)), cirrosDisk(ns, vm)],
      async setup(s) { if (!s.reached.includes('moved')) await machineOnNode(s, ns, vm, 'u1.large'); },
    },
  };
}

// ── tickets (8 + 8) ──

/**
 * Rows the exam draws: not 1 and 9 (they need Keycloak before the package fault), not 6 (the restore pool's ground).
 * Row 8 runs a tenant cluster, whose machines a drain of srv2 would move too, so it stays apart from both fleet tasks;
 * row 10 edits the platform's package lists, as both catalog tasks do (tag cozy-system).
 */
export const EXAM_TICKET_ROWS = [2, 3, 4, 5, 7, 8, 10];

export function ticketTasks(): C2ExamTask[] {
  return EXAM_TICKETS.filter((d) => EXAM_TICKET_ROWS.includes(d.row)).map((d) => ({
    task: ticketTask(d, 8, { apart: [`row:${d.row}`, ...d.touches, ...(d.row === 8 ? ['tenant-cluster', 'node-drain'] : [])] }),
    prep: { prepare: d.prepare.prepare, files: d.files, setup: d.prepare.setup },
  }));
}

// ── the variants ──

export const EXAM_PRACTICE: C2ExamTask[] = [
  onboardTask({
    id: 'onboard-kestrel', tenant: 'kestrel', title: bi('нового клиента Kestrel', 'the new customer Kestrel'), cpu: '8', child: 'qa', childCpu: '2',
    people: [
      { user: 'anna', email: 'anna@kestrel.example.net', level: 'admin', inChild: false, role: bi('администратор клиента', 'the customer’s administrator') },
      { user: 'boris', email: 'boris@kestrel.example.net', level: 'use', inChild: false, role: bi('разработчик клиента', 'the customer’s developer') },
      { user: 'sven', email: 'sven@kestrel.example.net', level: 'view', inChild: true, role: bi('тестировщик, которому нужно только смотреть', 'a tester who only needs to look') },
    ],
  }),
  onboardTask({
    id: 'onboard-depot', tenant: 'depot', title: bi('команду «Склад»', 'the Depot team'), cpu: '6', child: 'night', childCpu: '2',
    people: [
      { user: 'lina', email: 'lina@vellum.example.org', level: 'admin', inChild: false, role: bi('руководитель команды', 'the team lead') },
      { user: 'omar', email: 'omar@vellum.example.org', level: 'use', inChild: true, role: bi('инженер ночной смены', 'a night-shift engineer') },
      { user: 'petra', email: 'petra@vellum.example.org', level: 'view', inChild: false, role: bi('аудитор', 'an auditor') },
    ],
  }),
  packageTask('package-signin', bi(
    'Платформенная команда включила вход через Keycloak (`authentication.oidc.enabled` в пакете `cozystack.cozystack-platform`), но через четверть часа люди по-прежнему не могут войти, а многие HelmRelease платформы не готовы. Найдите, с какого HelmRelease начинается цепочка ожидания и почему он не готов, устраните причину и дождитесь, пока все HelmRelease платформы станут готовы. Пока это не сделано, новые тома не создаются, поэтому начните экзамен с этой задачи.',
    'The platform team turned on sign-in through Keycloak (`authentication.oidc.enabled` in the package `cozystack.cozystack-platform`), but a quarter of an hour later people still cannot sign in, and many HelmReleases of the platform are not ready. Find which HelmRelease the waiting chain starts with and why it is not ready, remove the cause and wait until every HelmRelease of the platform is ready. Until this is done no new volumes are created, so start the exam with this task.',
  )),
  packageTask('package-restart', bi(
    'После того как на платформе включили вход через Keycloak, дежурный коллега увидел, что `cozystack-api` и `cozystack-controller` не готовы, перезапустил их и передал вам смену со словами «API-сервер платформы висит». Проверьте, прав ли он: найдите HelmRelease, с которого начинается цепочка ожидания, и причину, по которой он не готов, устраните её и дождитесь, пока все HelmRelease платформы станут готовы. Пока это не сделано, новые тома не создаются, поэтому начните экзамен с этой задачи.',
    'After sign-in through Keycloak was turned on for the platform, the colleague on duty saw that `cozystack-api` and `cozystack-controller` were not ready, restarted them and handed the shift over to you, saying that the platform’s API server was hanging. Check whether he is right: find the HelmRelease the waiting chain starts with and the reason it is not ready, remove that reason and wait until every HelmRelease of the platform is ready. Until this is done no new volumes are created, so start the exam with this task.',
  )),
  restoreTask('restore-receipts', 'billing', 'receipts', bi('Бухгалтерия «Веллума»', 'Vellum’s accounting')),
  restoreTask('restore-cases', 'support', 'cases', bi('Служба поддержки «Веллума»', 'Vellum’s support desk')),
  catalogOffTask('catalog-clickhouse', 'cozystack.clickhouse-application', 'ClickHouse', bi('Платформенная команда решила больше не предлагать клиентам ClickHouse: заказов этого вида нет, а сопровождать его некому.', 'The platform team decided to stop offering ClickHouse to customers: there are no orders of this kind, and nobody is left to look after it.')),
  catalogImageTask('catalog-alpine', 'studio', 'base', bi('Команда «Студия»', 'The Studio team')),
  upgradeTask('fleet-upgrade-maps', 'atlas', 'maps', bi('Клиент Atlas', 'The customer Atlas')),
  drainTask('fleet-drain-router', 'harbor', 'router'),
  ...ticketTasks(),
];

/** The preparation of the drawn tasks, in the order of EXAM_PRACTICE, with the `last` ones at the end. */
export function examPrep(ids: string[]): { prepare: (string | PrepareStep)[]; files: Record<string, string | Bi>; setup: (s: LabSetup) => Promise<void> } {
  const drawn = EXAM_PRACTICE.filter((x) => ids.includes(x.task.id));
  const ordered = [...drawn.filter((x) => !x.prep.last), ...drawn.filter((x) => x.prep.last)];
  return {
    prepare: ordered.flatMap((x) => x.prep.prepare ?? []),
    files: Object.assign({}, ...ordered.map((x) => x.prep.files ?? {})),
    async setup(s) { for (const x of ordered) await x.prep.setup?.(s); },
  };
}
