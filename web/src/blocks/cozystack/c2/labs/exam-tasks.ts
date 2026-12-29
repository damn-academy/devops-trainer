// The practical tasks of the exam of course C2 (C2-DESIGN «Итоговый урок и
// экзамен»): one builder per pool of the weight table, three variants in
// every pool, and what the exam platform must prepare for the variant drawn
// (labs/exam-lab.ts builds the lab c2.exam from it). Every task is judged on
// the platform's facts as the labs judge their goals; the exam has no answer
// fields.
//
// The exam checks transfer, not recall (review round 29.12.2026, СЕР-3): no
// task repeats a lab's failure with its fix. Pools and their sources (paths
// from goldens/1.8.0/, «golden NN» = stand-c2-2026-12-24/NN; v1.8.0 = the
// Cozystack sources at tag v1.8.0):
// - onboard (20, critical): a tenant with a child in the parent's pool and
//   three people in Keycloak groups whose rights are asked with
//   `kubectl auth can-i` as them, that is with their group (golden 01,
//   golden 02, golden 09);
// - package (10, critical): a platform package that is not ready for a cause
//   the course did not show. Keycloak's truststore names a ConfigMap nobody
//   created (v1.8.0 packages/system/keycloak/templates/sts.yaml:256–275,
//   values.yaml «Missing objects/keys prevent the pod from starting»); a
//   dependency Package was deleted, so the package that needs it waits with
//   DependenciesNotReady (internal/operator/package_reconciler.go:692–702 and
//   :236–247, golden 06 for the message); a Package names a variant its
//   PackageSource does not have (package_reconciler.go:209–213). None of them
//   is the lab c2.stuck-package's missing default storage class, and none
//   touches Keycloak sign-in or the volumes of the other tasks;
// - restore (13, critical): a backup restored into a copy next to the live
//   database (targetApplicationRef, workshop-2026-12-23/09-backup-restore.txt),
//   once with a bigger volume (the CNPG strategy compares only the major
//   version, cnpgstrategy_controller.go:2021–2047), and a restore that failed
//   with MajorVersionMismatch because the empty target was ordered on another
//   major version (the same lines);
// - catalog (11): a customer's machine waits on an instance type the
//   platform does not have (golden 08: «Specified instanceType does not exist
//   in the cluster»), and the operator adds the type the customer needs;
// - fleet (13): a node freed for maintenance while something holds the live
//   migration of a customer's machine: the tenant's memory quota
//   (stand-luks-2026-12-24/05-drain-quota-migration.txt), its pods quota (the
//   same refusal of the ResourceQuota admission for another resource), or a
//   node left cordoned after earlier work (golden 05);
// - ticket (8 + 8): two tickets of tickets/beyond.ts, each needing a field the
//   lessons did not show, found with `kubectl explain` (beyond the course).
//
// The exam platform starts with sign-in through Keycloak on and the default
// storage class in place (exam-lab.ts EXAM_BASE), so no task waits for
// another. `apart` keeps tasks that change the same thing out of one variant
// (engine/quiz/exam.ts pickTasks).

import { bi, type Bi } from '../../../../core/i18n';
import type { ExamTask, Facts, RealGoal } from '../../../../core/types';
import type { CozyFacts, LabSetup, PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';
import { cozy } from '../../c0/m5/shared';
import { kubectlCalls, readsResource } from '../../labs/cmd';
import { cores, groupsOf, realmUser, tenantYaml } from './tickets/kit';
import { VELLUM, ticketTask } from './tickets/pool';
import { BACKUP_STORAGE } from './tickets/rows';
import { BEYOND_TICKETS } from './tickets/beyond';

/** What a drawn task asks of the exam platform: manifests and steps, files, and a setup run after `prepare`. */
export interface ExamPrep {
  prepare?: (string | PrepareStep)[];
  files?: Record<string, string | Bi>;
  setup?: (s: LabSetup) => Promise<void>;
  /** Runs after every other task's setup. */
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
const quotaBody = (q: Record<string, string>) => `  resourceQuotas:\n${Object.entries(q).map(([k, v]) => `    ${k}: ${/^\d/.test(v) && !/[a-zA-Z]/.test(v) ? `"${v}"` : v}\n`).join('')}`;
/** Typed output since the start that passes `re`. */
const sawOut = (c: CozyFacts, re: RegExp) => c.typed.some((x) => re.test(x.out));
const typedOk = (c: CozyFacts, re: RegExp) => c.typed.some((x) => re.test(x.line) && x.exit === 0);

/** Vellum grows for the exam: the tickets' tree takes 66 of its 80 CPU, and the exam's own tenants need about 40 more. */
export const VELLUM_FOR_EXAM: PrepareStep = { kubectl: ['patch', 'tenants.apps.cozystack.io', '-n', 'tenant-root', 'vellum', '--type=merge', '-p', '{"spec":{"resourceQuotas":{"cpu":"120","memory":"240Gi","storage":"1200Gi"}}}'], required: true };

const PLATFORM_PKG = 'cozystack.cozystack-platform';
/**
 * The exam platform signs people in through Keycloak from the start: the
 * platform package's authentication.oidc.enabled (golden 06, golden 09), with
 * the default storage class of a fresh platform in place, so keycloak-db gets
 * its volume and keycloak-configure becomes ready before the attempt opens.
 */
export const KEYCLOAK_ON: PrepareStep[] = [
  { kubectl: ['patch', 'packages.cozystack.io', PLATFORM_PKG, '--type=merge', '-p', JSON.stringify({ spec: { components: { platform: { values: { authentication: { oidc: { enabled: true } } } } } } })], required: true },
  { wait: { args: ['hr', '-n', 'cozy-keycloak', 'keycloak-configure'], match: '\\sTrue\\s', timeoutSec: 1500 } },
];

// ── onboard (20, critical) ──

export interface OnboardPerson { user: string; email: string; level: 'admin' | 'use' | 'view'; inChild: boolean; role: Bi }
export interface OnboardNames { id: string; tenant: string; title: Bi; cpu: string; child: string; childCpu: string; people: OnboardPerson[] }

/**
 * Whether `kubectl auth can-i` was asked as this person: their name, their
 * e-mail or the user name the API server builds from the token
 * (`<issuer>#<name>`, keycloak.ts realmIdentities), together with their group, by `--as` with `--as-group` or by acting as them
 * in «Act as» (facts-c2.ts canIChecks). Without the group the API server knows
 * only system:authenticated and answers no for every level (kubernetes.io
 * «User impersonation»; golden 02 asks with `--as-group`), so such a question
 * does not check the person's rights (review round 29.12.2026, f5/2).
 */
export const askedFor = (c: CozyFacts, p: { user: string; email: string }, group: string, scope: string) =>
  (c.accessChecks ?? []).some((a) => a.via === 'can-i' && isPerson(a.user, p) && a.groups.includes(group) && inScope(a.namespace, scope));
const isPerson = (user: string, p: { user: string; email: string }) => user === p.user || user === p.email || user.endsWith(`#${p.user}`);
/**
 * Whether a question was asked where the answer says something about the
 * task: in the customer's tenant or one of its descendants. A question in
 * `default` answers no for every person and checks nothing (review round
 * 29.12.2026, r05 ПРА-5/5).
 */
const inScope = (ns: string, scope: string) => ns === scope || ns.startsWith(`${scope}-`);
const askedWithoutGroup = (c: CozyFacts, p: { user: string; email: string }) =>
  (c.accessChecks ?? []).some((a) => a.via === 'can-i' && isPerson(a.user, p) && !a.groups.some((g) => g.startsWith('tenant-')));

/** A tenant's quota as asked: CPU, memory and storage (review round 29.12.2026, ЗАД-3/1). */
const quotaIs = (q: Record<string, unknown> | undefined, cpu: number) =>
  cores(q?.cpu) === cpu && quotaNumber('memory', String(q?.memory ?? '')) === quotaNumber('memory', `${cpu * 2}Gi`) && quotaNumber('storage', String(q?.storage ?? '')) === quotaNumber('storage', `${cpu * 10}Gi`);

export function onboardTask(n: OnboardNames): C2ExamTask {
  const ns = `${VELLUM}-${n.tenant}`;
  const childNs = `${ns}-${n.child}`;
  const group = (p: OnboardPerson) => `${p.inChild ? childNs : ns}-${p.level}`;
  const tree = (c: CozyFacts) => {
    const parent = tenantOf(c, ns);
    const child = tenantOf(c, childNs);
    return !!parent && parent.ready && parent.parentNs === VELLUM && quotaIs(parent.quotas, cores(n.cpu))
      && !!child && child.ready && child.parentNs === ns && quotaIs(child.quotas, cores(n.childCpu));
  };
  const placed = (c: CozyFacts) => n.people.every((p) => { const g = groupsOf(c, p.user); return g.length === 1 && g[0] === group(p); });
  const who = n.people.map((p) => bi(
    `\`${p.user}\` (${p.role.ru}) — уровень \`${p.level}\` в тенанте \`${p.inChild ? n.child : n.tenant}\``,
    `\`${p.user}\` (${p.role.en}) — the \`${p.level}\` level in the tenant \`${p.inChild ? n.child : n.tenant}\``,
  ));
  const task = real(n.id, 20, 'onboard', bi(
    `«Веллум» подключает ${n.title.ru}. Создайте в \`${VELLUM}\` тенант \`${n.tenant}\` с квотой в ${n.cpu}\u00a0процессоров, ${cores(n.cpu) * 2}\u00a0ГиБ памяти и ${cores(n.cpu) * 10}\u00a0ГиБ хранилища, а в нём дочерний тенант \`${n.child}\` на ${n.childCpu}\u00a0процессора, ${cores(n.childCpu) * 2}\u00a0ГиБ памяти и ${cores(n.childCpu) * 10}\u00a0ГиБ хранилища. Отдел кадров уже описал учётные записи трёх человек в файле \`users.yaml\`, но не указал групп. Дайте каждому ровно тот уровень, который ему нужен: ${who.map((x) => x.ru).join('; ')}. Затем проверьте права каждого вопросом к API-серверу командой \`kubectl auth can-i\`, задав его так, как спросил бы сам этот человек.`,
    `Vellum is onboarding ${n.title.en}. Create the tenant \`${n.tenant}\` in \`${VELLUM}\` with a quota of ${n.cpu} CPUs, ${cores(n.cpu) * 2}\u00a0GiB of memory and ${cores(n.cpu) * 10}\u00a0GiB of storage, and in it the child tenant \`${n.child}\` with ${n.childCpu} CPUs, ${cores(n.childCpu) * 2}\u00a0GiB of memory and ${cores(n.childCpu) * 10}\u00a0GiB of storage. HR has already described the accounts of three people in the file \`users.yaml\`, but named no groups. Give each of them exactly the level they need: ${who.map((x) => x.en).join('; ')}. Then check each person’s rights by asking the API server with \`kubectl auth can-i\`, phrased the way that person would be asking.`,
  ), ['cozy.quota-pool', 'cozy.tenant-groups', 'cozy.keycloak-realm-user', 'cozy.access-inheritance'], [
    goal('tree', bi(`Тенант \`${n.tenant}\` и его ребёнок \`${n.child}\` готовы с заданными квотами процессора, памяти и хранилища`, `The tenant \`${n.tenant}\` and its child \`${n.child}\` are ready with the CPU, memory and storage quotas asked`), tree, [
      { if: (c) => !!tenantOf(c, `${VELLUM}-${n.child}`), say: bi(`Тенант \`${n.child}\` создан в \`${VELLUM}\` и стал ребёнком \`vellum\`, а не \`${n.tenant}\`: родителя задаёт пространство имён заказа.`, `The tenant \`${n.child}\` was created in \`${VELLUM}\` and became a child of \`vellum\` rather than of \`${n.tenant}\`: the namespace of the order sets the parent.`) },
      { if: (c) => [tenantOf(c, ns), tenantOf(c, childNs)].some((t) => !!t && cores(t.quotas.cpu) > 0 && !quotaIs(t.quotas, cores(t.namespace === ns ? n.cpu : n.childCpu))), say: bi('Квота одного из тенантов не совпадает с заданной: сверьте процессор, память и хранилище.', 'The quota of one of the tenants differs from the one asked: compare the CPU, the memory and the storage.') },
    ]),
    goal('people', bi('Каждый из трёх человек состоит ровно в одной группе своего уровня', 'Each of the three people is in exactly one group of their level'), placed, [
      { if: (c) => n.people.some((p) => groupsOf(c, p.user).some((g) => g !== group(p) && g.startsWith(VELLUM))), say: bi('Кто-то попал в группу не того уровня или не того тенанта. Группа тенанта действует и во всех его потомках, а уровень выше нужного даёт лишние права.', 'Someone is in a group of the wrong level or the wrong tenant. A tenant’s group holds in all its descendants too, and a level above the needed one gives extra rights.') },
    ]),
    goal('checked', bi('Права каждого проверены вопросом `kubectl auth can-i` от его имени и с его группой в тенантах клиента', 'Each person’s rights are checked with `kubectl auth can-i` as that person and with their group in the customer’s tenants'), (c) => placed(c) && n.people.every((p) => askedFor(c, p, group(p), ns)), [
      { if: (c) => n.people.some((p) => askedFor(c, p, group(p), 'default') && !askedFor(c, p, group(p), ns)), say: bi('Вопрос задан в пространстве имён, где у человека нет прав ни на каком уровне, поэтому ответ ничего не говорит о его доступе. Спрашивайте в тенантах клиента.', 'The question was asked in a namespace where the person has no rights at any level, so the answer says nothing about their access. Ask in the customer’s tenants.') },
      { if: (c) => n.people.some((p) => askedWithoutGroup(c, p) && !askedFor(c, p, group(p), ns)), say: bi('Вопрос задан от имени человека, но без его группы. Группы приходят в токене Keycloak, а при подмене имени API-сервер знает только `system:authenticated` и отвечает `no` на любом уровне, поэтому такой ответ ничего не говорит о правах.', 'The question was asked as the person but without their group. Groups arrive in the Keycloak token, and under impersonation the API server knows only `system:authenticated` and answers `no` at any level, so such an answer says nothing about the rights.') },
    ]),
  ], { critical: true, apart: [ns] });
  const users = n.people.map((p) => realmUser(p.user, p.email, [])).join('---\n');
  return { task, prep: { files: { 'users.yaml': users } } };
}

// ── package (10, critical) ──

const isTrue = (c: CozyFacts, ns: string, name: string) => c.releases.find((r) => r.ns === ns && r.name === name)?.ready?.status === 'True';
const notReady = (c: CozyFacts) => c.releases.filter((r) => r.ns.startsWith('cozy-') && r.ready?.status !== 'True');
const pkgOf = (c: CozyFacts, name: string) => (c.packages ?? []).find((p) => p.name === name);
const packagesReady = (c: CozyFacts) => (c.packages ?? []).length > 0 && (c.packages ?? []).every((p) => p.ready?.status === 'True');
const ignoredDeps = (c: CozyFacts) => typedOk(c, /ignoreDependencies/);
const platformReady = (c: CozyFacts) => c.releases.some((r) => r.ns.startsWith('cozy-')) && notReady(c).length === 0 && packagesReady(c) && !ignoredDeps(c);
const IGNORED = { if: ignoredDeps, say: bi('`ignoreDependencies` только убирает ожидание: зависимый пакет перестаёт ждать, но то, чего он ждал, от этого не становится готовым. Уберите ключ и устраните причину.', '`ignoreDependencies` only removes the wait: the dependent package stops waiting, but what it waited for does not become ready because of that. Remove the key and remove the cause.') };

const until = (s: LabSetup, what: Bi, args: string[], re: RegExp, timeout = 600_000) =>
  s.until(what, async () => re.test((await s.kubectl(args)).stdout), timeout);

/** Golden-free certificate the security team «sent»: a self-signed CA in PEM, as the truststore takes it (values.yaml: public certificates only). */
export const CORP_CA_PEM = `-----BEGIN CERTIFICATE-----
MIIBszCCAVmgAwIBAgIUB2Vsb3VtLWNvcnAtY2EtMjAyNjAKBggqhkjOPQQDAjAf
MR0wGwYDVQQDDBRWZWxsdW0gQ29ycG9yYXRlIENBMB4XDTI2MTIwMTAwMDAwMFoX
DTM2MTIwMTAwMDAwMFowHzEdMBsGA1UEAwwUVmVsbHVtIENvcnBvcmF0ZSBDQTBZ
MBMGByqGSM49AgEGCCqGSM49AwEHA0IABHZlbGx1bS1jb3JwLWNhLWZvci10aGUt
ZXhhbS1vZi1jb3Vyc2UtYzItbm90LWEtcmVhbC1rZXktMjAyNi0xMi0yOaNTMFEw
HQYDVR0OBBYEFFZlbGx1bUNvcnBDQUtleUlkMjAyNjAfBgNVHSMEGDAWgBRWZWxs
dW1Db3JwQ0FLZXlJZDIwMjYwDwYDVR0TAQH/BAUwAwEB/zAKBggqhkjOPQQDAgNI
ADBFAiEAkZWxsdW0tY29ycC1jYS1zaWduYXR1cmUtcGFydC1vbmUCIFZlbGx1bS1j
b3JwLWNhLXNpZ25hdHVyZS1wYXJ0LXR3bw==
-----END CERTIFICATE-----
`;

export interface TruststoreNames { id: string; configMap: string; file: string }
/**
 * A truststore that names a ConfigMap nobody created: the Keycloak pod the
 * StatefulSet rolls first waits in ContainerCreating with «MountVolume.SetUp
 * failed for volume "truststore-0" : configmap "<name>" not found», and the
 * release keycloak waits for it (sts.yaml:256–275; the kubelet's FailedMount
 * of nodes.ts). The other pod keeps the old template and signs people in.
 * The fix keeps the CA trusted: the ConfigMap with the key `ca.crt` (or the
 * entry's `key` set to the key used). Needs a stand run (fixes-exam.ru.md).
 */
export function truststoreTask(n: TruststoreNames): C2ExamTask {
  const stores = (c: CozyFacts) => ((pkgOf(c, 'cozystack.keycloak')?.values?.keycloak as { truststores?: { configMapName?: string; secretName?: string }[] } | undefined)?.truststores ?? []);
  const trusted = (c: CozyFacts) => stores(c).some((t) => t.configMapName === n.configMap || !!t.secretName);
  const task = real(n.id, 10, 'package', bi(
    `Служба безопасности попросила, чтобы Keycloak доверял корпоративному центру сертификации «Веллума»: через него Keycloak будет ходить в каталог сотрудников. Коллега дописал для этого доверенное хранилище в значения пакета \`cozystack.keycloak\`, и с тех пор HelmRelease \`keycloak\` не становится готовым, а один из двух подов Keycloak так и не запустился. Сертификат центра, который прислала служба безопасности, лежит в файле \`${n.file}\`. Найдите, почему под не запускается, исправьте так, чтобы Keycloak доверял этому центру, и дождитесь, пока все HelmRelease и все пакеты платформы станут готовы.`,
    `The security team asked for Keycloak to trust Vellum’s corporate certificate authority, through which Keycloak will reach the staff directory. A colleague added a truststore to the values of the package \`cozystack.keycloak\` for this, and since then the HelmRelease \`keycloak\` does not become ready, and one of the two Keycloak pods has never started. The authority’s certificate the security team sent is in the file \`${n.file}\`. Find why the pod does not start, fix it so that Keycloak trusts this authority, and wait until every HelmRelease and every package of the platform is ready.`,
  ), ['cozy.platform-package', 'cozy.dependencies-not-ready'], [
    goal('cause', bi('Причина найдена в состоянии или событиях пода Keycloak', 'The cause is found in the Keycloak pod’s state or events'), (c) => sawOut(c, new RegExp(`configmap "${n.configMap}" not found|non-existent config key`))),
    goal('ready', bi('Keycloak доверяет центру сертификации, и все HelmRelease и пакеты платформы готовы', 'Keycloak trusts the certificate authority, and every HelmRelease and package of the platform is ready'), (c) => trusted(c) && isTrue(c, 'cozy-keycloak', 'keycloak') && platformReady(c), [
      { if: (c) => !trusted(c), say: bi('Доверенное хранилище убрано из значений, и Keycloak больше не доверяет корпоративному центру, о котором просила служба безопасности. Верните запись и создайте объект, который она называет.', 'The truststore was taken out of the values, and Keycloak no longer trusts the corporate authority the security team asked for. Put the entry back and create the object it names.') },
      { if: (c) => trusted(c) && sawOut(c, /non-existent config key/), say: bi('Объект создан, но в нём нет ключа, который запись хранилища ждёт по умолчанию. Назовите ключ так, как его ждёт запись, или укажите в записи свой ключ.', 'The object exists, but it lacks the key the truststore entry expects by default. Name the key the way the entry expects it, or set your key in the entry.') },
      IGNORED,
    ]),
  ], { critical: true, apart: ['cozy-keycloak'] });
  const setup = async (s: LabSetup) => {
    if (s.reached.includes('ready')) return;
    await s.kubectl(['patch', 'packages.cozystack.io', 'cozystack.keycloak', '--type=merge', '-p', JSON.stringify({ spec: { components: { keycloak: { values: { truststores: [{ configMapName: n.configMap }] } } } } })]);
    await until(s, bi('под Keycloak ждёт доверенное хранилище', 'a Keycloak pod waits for its truststore'), ['get', 'events', '-n', 'cozy-keycloak', '--field-selector', 'reason=FailedMount'], new RegExp(`configmap "${n.configMap}" not found`), 900_000);
  };
  return { task, prep: { files: { [n.file]: CORP_CA_PEM }, setup, last: true } };
}

export interface DeletedDepNames { id: string; dep: string; dependent: string }
/**
 * A dependency Package deleted by a colleague: the package that needs it
 * records it as not ready and creates no HelmRelease (package_reconciler.go
 * updateDependenciesStatus :692–702, «One or more dependencies are not ready»
 * :236–247). The platform release creates the Package again at its next
 * upgrade (a forced reconcile, `reconcile.fluxcd.io/forceAt` with
 * requestedAt, taught in C1 module 6), or the operator creates it as the
 * platform renders it. Golden 06 shows the message; the deletion needs a
 * stand run (fixes-exam.ru.md).
 */
export function deletedDependencyTask(n: DeletedDepNames): C2ExamTask {
  const task = real(n.id, 10, 'package', bi(
    'Вчера коллега убирал с платформы, как он сказал, лишнее и удалил несколько объектов, а сегодня утренняя проверка показывает, что один из пакетов платформы не готов, хотя значения платформы никто не менял. Найдите, с какого пакета начинается ожидание и почему, верните платформу в то состояние, которое описывает её релиз, и дождитесь, пока все пакеты и все HelmRelease платформы станут готовы.',
    'Yesterday a colleague was removing what he called clutter from the platform and deleted a few objects, and this morning’s check shows that one of the platform’s packages is not ready, although nobody changed the platform’s values. Find which package the waiting starts with and why, bring the platform back to the state its release describes, and wait until every package and every HelmRelease of the platform is ready.',
  ), ['cozy.platform-package', 'cozy.dependencies-not-ready'], [
    goal('cause', bi('Найдено, какого пакета не хватает', 'The missing package is found'), (c) => sawOut(c, new RegExp(`packages?\\.cozystack\\.io "${n.dep.replace(/\./g, '\\.')}" not found|"${n.dep.replace(/\./g, '\\.')}":\\s*\\{\\s*"?ready"?:\\s*false|${n.dep.replace(/\./g, '\\.')}:\\s*\\n\\s*ready: false`))),
    goal('ready', bi('Пакет снова на месте, и все пакеты и HelmRelease платформы готовы', 'The package is back, and every package and HelmRelease of the platform is ready'), (c) => !!pkgOf(c, n.dep) && pkgOf(c, n.dep)!.ready?.status === 'True' && pkgOf(c, n.dependent)?.ready?.status === 'True' && platformReady(c), [
      IGNORED,
      { if: (c) => !pkgOf(c, n.dependent), say: bi('Удалён и зависимый пакет: клиенты теряют вид приложения из каталога, а задача была вернуть платформу к её релизу.', 'The dependent package is deleted too: customers lose the application kind from the catalog, while the task was to bring the platform back to its release.') },
    ]),
  ], { critical: true, apart: ['platform-release'] });
  const setup = async (s: LabSetup) => {
    if (s.reached.includes('ready')) return;
    await s.kubectl(['delete', 'packages.cozystack.io', n.dep, '--ignore-not-found']);
    await until(s, bi(`пакет ${n.dependent} ждёт зависимость`, `the package ${n.dependent} waits for a dependency`), ['get', 'packages.cozystack.io', n.dependent], /One or more dependencies are not ready/);
  };
  return { task, prep: { setup, last: true } };
}

export interface VariantNames { id: string; pkg: string; wrong: string; right: string }
/**
 * A Package whose variant its PackageSource does not have: the operator sets
 * Ready=False VariantNotFound «Variant <v> not found in PackageSource <name>»
 * and leaves its HelmReleases as they are (package_reconciler.go:209–219),
 * and the packages that depend on it wait with DependenciesNotReady. The
 * PackageSource lists its variants in status. Needs a stand run.
 */
export function variantTask(n: VariantNames): C2ExamTask {
  const task = real(n.id, 10, 'package', bi(
    'Коллега пробовал на этой платформе инструкцию к другой версии Cozystack, поправил руками несколько объектов и ушёл в отпуск. С тех пор `kubectl get packages` показывает несколько неготовых пакетов платформы, хотя их HelmRelease работают. Найдите, с какого пакета начинается ожидание и почему он не готов, исправьте это и дождитесь, пока все пакеты и все HelmRelease платформы станут готовы.',
    'A colleague tried the instructions for another version of Cozystack on this platform, edited a few objects by hand and went on holiday. Since then `kubectl get packages` shows several platform packages that are not ready, although their HelmReleases work. Find which package the waiting starts with and why it is not ready, fix that and wait until every package and every HelmRelease of the platform is ready.',
  ), ['cozy.platform-package', 'cozy.dependencies-not-ready'], [
    goal('cause', bi('Причина найдена в состоянии корневого пакета', 'The cause is found in the root package’s state'), (c) => sawOut(c, new RegExp(`Variant ${n.wrong} not found in PackageSource ${n.pkg.replace(/\./g, '\\.')}`))),
    goal('ready', bi('Корневой пакет и все остальные пакеты и HelmRelease платформы готовы', 'The root package and every other package and HelmRelease of the platform are ready'), (c) => pkgOf(c, n.pkg)?.variant === n.right && platformReady(c), [IGNORED]),
  ], { critical: true, apart: ['platform-release'] });
  const setup = async (s: LabSetup) => {
    if (s.reached.includes('ready')) return;
    await s.kubectl(['patch', 'packages.cozystack.io', n.pkg, '--type=merge', '-p', JSON.stringify({ spec: { variant: n.wrong } })]);
    await until(s, bi(`пакет ${n.pkg} не находит вариант`, `the package ${n.pkg} does not find its variant`), ['get', 'packages.cozystack.io', n.pkg], /not found in PackageSource/);
  };
  return { task, prep: { setup, last: true } };
}

// ── restore (13, critical) ──

const SEED_ROWS = "CREATE TABLE IF NOT EXISTS orders (id int, item text); INSERT INTO orders SELECT * FROM (VALUES (1, 'lamp'), (2, 'desk'), (3, 'chair')) v WHERE NOT EXISTS (SELECT 1 FROM orders);";
const pg = (ns: string, name: string, extra = '') => `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  replicas: 1
  size: 1Gi
  resourcesPreset: t1.micro
${extra}`;
const backupJobYaml = (ns: string, app: string, name: string) => `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ${app}
  backupClassName: cozy-default
`;
const orderRows = (c: CozyFacts, ns: string, app: string) => { const t0 = c.sql[`${ns}/postgres-${app}`] ?? {}; return Math.max(t0.orders ?? 0, ...Object.entries(t0).filter(([k]) => k.endsWith('.orders')).map(([, v]) => v)); };
const majorOf = (a: ReturnType<typeof appIn>) => Number(String(a?.spec.version ?? 'v18').replace(/^v/, ''));
/** The backup BackupJob `job` of `app` exists (golden 03: the Backup is named after the job). */
const backupTaken = async (s: LabSetup, ns: string, app: string, job: string) => {
  if (await getJson(s, 'backups.backups.cozystack.io', '-n', ns, job)) return;
  await untilApp(s, 'postgreses', app, ns);
  await createMissing(s, backupJobYaml(ns, app, job));
  await s.until(bi(`копия ${job}`, `backup ${job}`), async () => (await getJson(s, 'backupjobs.backups.cozystack.io', '-n', ns, job))?.status?.phase === 'Succeeded', 900_000);
};

/** `asOfBackup`: the copy must hold the backup's state, without the order written after it (a recovery target at the backup's time). */
export interface CopyNames { id: string; tenant: string; app: string; copy: string; size?: string; asOfBackup?: boolean; who: Bi; why: Bi }
/**
 * A backup restored into a new database next to the live one: the target is
 * ordered empty first (cnpgstrategy_controller.go:1913–1920, «deploy it before
 * requesting a copy restore»), on the same major version (:2021–2047), and
 * named in targetApplicationRef (resolveCNPGRestoreTarget :2433–2453; the
 * to-copy restore of workshop-2026-12-23/09-backup-restore.txt). The strategy
 * does not compare volume sizes, so a bigger copy restores too. The live
 * database got a fourth row after the backup and must keep it.
 */
export function copyRestoreTask(n: CopyNames): C2ExamTask {
  const ns = `${VELLUM}-${n.tenant}`;
  const backup = `${n.app}-nightly`;
  const size = n.size ?? '1Gi';
  const copyJob = (c: CozyFacts) => (c.restoreJobs ?? []).find((j) => j.namespace === ns && j.backup === backup && j.target === n.copy && j.phase === 'Succeeded');
  const inPlace = (c: CozyFacts) => (c.restoreJobs ?? []).some((j) => j.namespace === ns && (j.target === '' || j.target === n.app));
  const copy = (c: CozyFacts) => appIn(c, 'Postgres', n.copy, ns);
  const task = real(n.id, 13, 'restore', bi(
    `${n.who.ru} пишет: «${n.why.ru} Нам нужна отдельная база \`${n.copy}\` в нашем тенанте \`${n.tenant}\`${n.size ? ` с томом \`${size}\`` : ''}, в которой лежит то, что попало в ночную копию базы \`${n.app}\`. Рабочую базу \`${n.app}\` трогать нельзя, потому что в неё уже пишут сегодняшние заказы».`,
    `${n.who.en} writes: “${n.why.en} We need a separate database \`${n.copy}\` in our tenant \`${n.tenant}\`${n.size ? ` with a \`${size}\` volume` : ''} holding what went into the nightly backup of the database \`${n.app}\`. The live database \`${n.app}\` must not be touched, because today’s orders are already being written to it.”`,
  ), ['cozy.restore-target', 'cozy.backup-plan'], [
    goal('copy', n.asOfBackup
      ? bi(`База \`${n.copy}\` восстановлена из ночной копии \`${n.app}\` и держит её состояние: три заказа, без сегодняшнего`, `The database \`${n.copy}\` is restored from the nightly backup of \`${n.app}\` and holds its state: three orders, without today’s`)
      : bi(`База \`${n.copy}\` восстановлена из ночной копии \`${n.app}\`, и в ней есть заказы из копии`, `The database \`${n.copy}\` is restored from the nightly backup of \`${n.app}\` and holds the backup’s orders`),
    (c) => ready(copy(c)) && !!copyJob(c) && (n.asOfBackup ? orderRows(c, ns, n.copy) === 3 : orderRows(c, ns, n.copy) >= 3) && (!n.size || String(copy(c)?.spec.size ?? '') === size), [
      // state/backups.ts after cnpgstrategy: without options.recoveryTime the strategy sets no recovery target and CloudNativePG replays the whole WAL archive.
      { if: (c) => !!n.asOfBackup && !!copyJob(c) && orderRows(c, ns, n.copy) === 4, say: bi('В копии есть и сегодняшний заказ: без момента восстановления CloudNativePG воспроизводит весь архив журнала, а просили состояние на момент ночной копии.', 'The copy holds today’s order too: without a recovery point CloudNativePG replays the whole WAL archive, while the state at the time of the nightly backup was asked for.') },
      { if: (c) => !!copy(c) && majorOf(copy(c)) !== 18, say: bi('Копия восстанавливается только в базу той же старшей версии PostgreSQL, на которой её сняли.', 'A backup restores only into a database of the same PostgreSQL major version it was taken on.') },
      { if: (c) => (c.restoreJobs ?? []).some((j) => j.namespace === ns && j.target === n.copy && /target Postgres application not found/.test(j.message ?? '')), say: bi('Восстановление в копию тоже требует существующей цели: сначала закажите пустую базу.', 'A restore into a copy needs an existing target too: order the empty database first.') },
    ]),
    goal('live', bi(`Рабочая база \`${n.app}\` не тронута, и в ней по-прежнему четыре заказа`, `The live database \`${n.app}\` is untouched and still holds four orders`), (c) => !!copyJob(c) && !inPlace(c) && ready(appIn(c, 'Postgres', n.app, ns)) && orderRows(c, ns, n.app) === 4, [
      { if: inPlace, say: bi(`Восстановление направлено в саму \`${n.app}\`: стратегия удаляет кластер цели и восстанавливает его из копии, и сегодняшние заказы пропадают.`, `The restore targets \`${n.app}\` itself: the strategy deletes the target’s cluster and recovers it from the backup, and today’s orders are lost.`) },
    ]),
  ], { critical: true, apart: [ns] });
  return {
    task,
    prep: {
      prepare: [...BACKUP_STORAGE, tenantYaml(VELLUM, n.tenant, quotaBody({ cpu: '4', memory: '8Gi', storage: '40Gi' })), pg(ns, n.app), { sql: { cluster: `${ns}/postgres-${n.app}`, sql: SEED_ROWS } }],
      async setup(s) {
        if (s.reached.includes('copy')) return;
        await backupTaken(s, ns, n.app, backup);
        await s.sql(ns, n.app, "INSERT INTO orders SELECT 4, 'shelf' WHERE NOT EXISTS (SELECT 1 FROM orders WHERE id = 4);");
      },
    },
  };
}

export interface MajorNames { id: string; tenant: string; app: string; wrong: string; who: Bi }
/**
 * A deleted database whose restore a colleague started into an empty target
 * ordered on another major version: the strategy fails the RestoreJob with
 * MajorVersionMismatch and leaves the target untouched
 * (cnpgstrategy_controller.go:2021–2047, emulated in state/backups.ts). The
 * operator orders the target on the backup's major version and restores
 * again. Needs a stand run.
 */
export function majorRestoreTask(n: MajorNames): C2ExamTask {
  const ns = `${VELLUM}-${n.tenant}`;
  const backup = `${n.app}-nightly`;
  const done = (c: CozyFacts) => (c.restoreJobs ?? []).some((j) => j.namespace === ns && j.backup === backup && (j.target === '' || j.target === n.app) && j.phase === 'Succeeded');
  const task = real(n.id, 13, 'restore', bi(
    `${n.who.ru} пишет: «Мы удалили базу \`${n.app}\`, и ваш коллега взялся вернуть её из ночной копии, но восстановление не прошло, а сам он уже ушёл со смены. Верните, пожалуйста, базу \`${n.app}\` с её заказами». Заказ и восстановление коллеги остались в тенанте \`${n.tenant}\`.`,
    `${n.who.en} writes: “We deleted the database \`${n.app}\`, and your colleague started bringing it back from the nightly backup, but the restore failed, and he has already left his shift. Please bring the database \`${n.app}\` back with its orders.” The colleague’s order and restore are still in the tenant \`${n.tenant}\`.`,
  ), ['cozy.restore-target', 'cozy.backup-plan'], [
    goal('cause', bi('Прочитано, почему восстановление коллеги не прошло', 'You read why the colleague’s restore failed'), (c) => sawOut(c, /MajorVersionMismatch|cannot be restored into .* which runs PostgreSQL/)),
    goal('restored', bi(`База \`${n.app}\` восстановлена, и в ней снова три заказа`, `The database \`${n.app}\` is restored and holds three orders again`), (c) => ready(appIn(c, 'Postgres', n.app, ns)) && majorOf(appIn(c, 'Postgres', n.app, ns)) === 18 && done(c) && orderRows(c, ns, n.app) === 3, [
      { if: (c) => majorOf(appIn(c, 'Postgres', n.app, ns)) !== 18 && !!appIn(c, 'Postgres', n.app, ns), say: bi('Цель всё ещё на другой старшей версии, чем копия: физическое восстановление открывается только на той версии, которая записала файлы.', 'The target still runs another major version than the backup: a physical restore opens only on the version that wrote the files.') },
    ]),
  ], { critical: true, apart: [ns] });
  const wrongOrder = pg(ns, n.app, `  version: ${n.wrong}\n`);
  const restoreYaml = `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: ${n.app}-back
  namespace: ${ns}
spec:
  backupRef:
    name: ${backup}
`;
  return {
    task,
    prep: {
      prepare: [...BACKUP_STORAGE, tenantYaml(VELLUM, n.tenant, quotaBody({ cpu: '4', memory: '8Gi', storage: '40Gi' })), pg(ns, n.app), { sql: { cluster: `${ns}/postgres-${n.app}`, sql: SEED_ROWS } }],
      async setup(s) {
        if (s.reached.includes('restored') || await getJson(s, 'restorejobs.backups.cozystack.io', '-n', ns, `${n.app}-back`)) return;
        await backupTaken(s, ns, n.app, backup);
        await s.kubectl(['delete', 'postgreses.apps.cozystack.io', '-n', ns, n.app]);
        await s.until(bi(`база ${n.app} удалена`, `the database ${n.app} is deleted`), async () => !(await getJson(s, 'postgreses.apps.cozystack.io', '-n', ns, n.app)), 300_000);
        await createMissing(s, wrongOrder);
        await untilApp(s, 'postgreses', n.app, ns);
        await createMissing(s, restoreYaml);
        await s.until(bi('восстановление коллеги завершилось ошибкой', 'the colleague’s restore failed'), async () => (await getJson(s, 'restorejobs.backups.cozystack.io', '-n', ns, `${n.app}-back`))?.status?.phase === 'Failed', 600_000);
      },
    },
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

export interface TypeNames { id: string; tenant: string; vm: string; type: string; cpu: number; memory: string; who: Bi }
/**
 * A customer's machine ordered with an instance type the platform does not
 * have: cozystack-api accepts the order, and the vm-instance chart refuses it
 * with «Specified instanceType does not exist in the cluster» (golden 08).
 * The operator adds the cluster-wide type of the size the customer needs
 * (VirtualMachineClusterInstancetype, lesson 5.2), and the waiting order runs.
 */
export function instanceTypeTask(n: TypeNames): C2ExamTask {
  const ns = `${VELLUM}-${n.tenant}`;
  const type = (c: CozyFacts) => (c.catalog?.instanceTypes ?? []).find((x) => x.name === n.type);
  const task = real(n.id, 11, 'catalog', bi(
    `${n.who.ru} пишет: «Нам нужна машина на ${n.cpu}\u00a0${n.cpu < 5 ? 'процессора' : 'процессоров'} и ${n.memory.replace('Gi', '\u00a0ГиБ')} памяти. Нам подсказали тип \`${n.type}\`, и мы уже заказали машину \`${n.vm}\` в тенанте \`${n.tenant}\`, но она не появляется». Сделайте так, чтобы этот тип был в каталоге платформы с тем размером, который нужен клиенту, и машина клиента заработала.`,
    `${n.who.en} writes: “We need a machine with ${n.cpu} CPUs and ${n.memory.replace('Gi', '\u00a0GiB')} of memory. We were told to use the type \`${n.type}\`, and we have already ordered the machine \`${n.vm}\` in the tenant \`${n.tenant}\`, but it does not appear.” Make this type part of the platform’s catalog with the size the customer needs, and get the customer’s machine running.`,
  ), ['cozy.cluster-instancetype'], [
    goal('type', bi(`Тип \`${n.type}\` на ${n.cpu}\u00a0процессора и ${n.memory.replace('Gi', '\u00a0ГиБ')} памяти есть на платформе`, `The type \`${n.type}\` with ${n.cpu} CPUs and ${n.memory.replace('Gi', '\u00a0GiB')} of memory exists on the platform`), (c) => !!type(c) && type(c)!.cpu === n.cpu && quotaNumber('memory', type(c)!.memory) === quotaNumber('memory', n.memory), [
      { if: (c) => !!type(c) && (type(c)!.cpu !== n.cpu || quotaNumber('memory', type(c)!.memory) !== quotaNumber('memory', n.memory)), say: bi('Тип создан, но его размер не тот, о котором просил клиент.', 'The type exists, but its size is not the one the customer asked for.') },
    ]),
    goal('vm', bi(`Машина \`${n.vm}\` клиента работает с этим типом`, `The customer’s machine \`${n.vm}\` runs with this type`), (c) => !!type(c) && ready(appIn(c, 'VMInstance', n.vm, ns)) && (c.vms ?? []).some((v) => v.ns === ns && v.name === n.vm && v.ready) && appIn(c, 'VMInstance', n.vm, ns)?.spec.instanceType === n.type, [
      { if: (c) => !!appIn(c, 'VMInstance', n.vm, ns) && appIn(c, 'VMInstance', n.vm, ns)!.spec.instanceType !== n.type, say: bi('Заказ клиента переделан на другой тип, а клиенту подсказали этот: тип должен появиться в каталоге, чтобы им пользовались и другие заказы.', 'The customer’s order was changed to another type, while the customer was told to use this one: the type has to appear in the catalog so that other orders can use it too.') },
    ]),
  ], { apart: [ns, `type:${n.type}`] });
  const memGi = quotaNumber('memory', n.memory) / 2 ** 30;
  return { task, prep: { prepare: [tenantYaml(VELLUM, n.tenant, quotaBody({ cpu: String(n.cpu + 2), memory: `${Math.ceil(memGi) + 4}Gi`, storage: '40Gi' })), cirrosDisk(ns, n.vm), cirrosVm(ns, n.vm, n.type)] } };
}

// ── fleet (13) ──

export const DRAIN_NODE = 'srv2';
const OTHERS = ['srv1', 'srv3'];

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

/**
 * The machine left srv2 by a live migration, whether a drain's eviction or a
 * migration ordered by hand started it, runs elsewhere and never stopped. The
 * exam does not wait for the whole node to drain: a database with one
 * instance of another task may sit on srv2, and its PodDisruptionBudget holds
 * `kubectl drain` until its owner moves it (review round 29.12.2026 e2e).
 */
export const migratedOff = (c: CozyFacts, ns: string, vm: string) => {
  const v = (c.vms ?? []).find((x) => x.ns === ns && x.name === vm);
  return (c.migrations ?? []).some((m) => m.ns === ns && m.vmi === `vm-instance-${vm}` && m.sourceNode === DRAIN_NODE && m.phase === 'Succeeded' && m.origin !== 'workload-update') && !!v && v.ready && v.node !== DRAIN_NODE && !v.interrupted;
};

/** The machine left srv2 by an evacuation (a drain), runs elsewhere and never stopped. */
export const evacuated = (c: CozyFacts, ns: string, vm: string) => {
  const v = (c.vms ?? []).find((x) => x.ns === ns && x.name === vm);
  return (c.migrations ?? []).some((m) => m.ns === ns && m.vmi === `vm-instance-${vm}` && m.origin === 'evacuation' && m.phase === 'Succeeded') && !!v && v.ready && v.node !== DRAIN_NODE && !v.interrupted;
};

export interface DrainNames { id: string; tenant: string; vm: string; type: string; obstacle: 'memory' | 'pods' | 'cordon' }
/** The node srv3 was given back after a disk replacement, and srv1 is in a firmware update (variant `cordon`). */
const FIRMWARE = 'srv1';
const FORGOTTEN = 'srv3';

export function drainTask(n: DrainNames): C2ExamTask {
  const ns = `${VELLUM}-${n.tenant}`;
  // stand-luks-2026-12-24/05: 12Gi holds one launcher pod of u1.large (8Gi) and not a second one, so the evacuation waits on the quota.
  const quota: Record<string, string> = n.obstacle === 'memory' ? { cpu: '6', memory: '12Gi', storage: '60Gi' }
    : n.obstacle === 'pods' ? { cpu: '6', memory: '16Gi', storage: '60Gi', pods: '1' }
    : { cpu: '6', memory: '24Gi', storage: '60Gi' };
  const tree = (c: CozyFacts) => (c.tenantTree ?? []).find((t) => t.namespace === ns)?.quota;
  const raised = (c: CozyFacts, k: 'memory' | 'pods') => quotaNumber(k, String(tree(c)?.[k] ?? quota[k])) > quotaNumber(k, quota[k]);
  const node = (c: CozyFacts, name: string) => c.nodes.find((x) => x.name === name);
  const story = n.obstacle === 'cordon'
    ? bi(` Узел \`${FIRMWARE}\` сейчас обновляет прошивку и должен остаться закрытым для новых подов, а \`${FORGOTTEN}\` администратор вернул вчера после замены диска.`, ` The node \`${FIRMWARE}\` is updating its firmware right now and must stay closed to new pods, while the administrator gave \`${FORGOTTEN}\` back yesterday after a disk replacement.`)
    : bi('', '');
  const task = real(n.id, 13, 'fleet', bi(
    `Администратор серверов закрывает узел \`${DRAIN_NODE}\` на замену памяти и сам переносит с него поды платформы и баз данных по своему плану. На узле работает машина \`${n.vm}\` тенанта \`${n.tenant}\`, и её администратор просит перенести вам: клиент не должен заметить переезда.${story.ru} Закройте узел для новых подов и перенесите с него машину, не перезапуская её, а когда администратор сообщит, что работы закончены, верните узел в работу. Если переезду что-то помешает, найдите причину и устраните её в пределах пула тенанта \`vellum\`.`,
    `The server administrator is closing the node \`${DRAIN_NODE}\` to replace its memory and moves the platform’s and the databases’ pods off it himself, by his own plan. The machine \`${n.vm}\` of the tenant \`${n.tenant}\` runs on the node, and he asks you to move it: the customer must not notice the move.${story.en} Close the node to new pods and move the machine off it without restarting it, and when the administrator reports that the work is done, put the node back into service. If something holds the move, find the cause and remove it within the pool of the tenant \`vellum\`.`,
  ), ['cozy.live-migration', 'cozy.migration-headroom', 'cozy.eviction-interceptor'], [
    goal('moved', bi(`Машина \`${n.vm}\` переехала с \`${DRAIN_NODE}\` живой миграцией и не перезапускалась`, `The machine \`${n.vm}\` moved off \`${DRAIN_NODE}\` by live migration and did not restart`), (c) => migratedOff(c, ns, n.vm), [
      { if: (c) => !!(c.vms ?? []).find((x) => x.ns === ns && x.name === n.vm)?.interrupted, say: bi('Машина перезапускалась. Так бывает, когда под virt-launcher удаляют или узел освобождают в обход вытеснения: без остановки машину переносит только живая миграция, которую запускает вытеснение или заказ миграции.', 'The machine restarted. This happens when the virt-launcher pod is deleted or the node is freed bypassing eviction: only a live migration, started by an eviction or by an ordered migration, moves a machine without stopping it.') },
      { if: (c) => n.obstacle !== 'cordon' && (c.migrations ?? []).some((m) => m.ns === ns && m.conditions.includes('migrationRejectedByResourceQuota')) && !raised(c, n.obstacle === 'pods' ? 'pods' : 'memory'), say: bi('Миграция ждёт: второму поду virt-launcher не хватает квоты тенанта.', 'The migration waits: the second virt-launcher pod does not fit the tenant’s quota.') },
    ]),
    goal('back', bi(`Узел \`${DRAIN_NODE}\` снова принимает поды${n.obstacle === 'cordon' ? `, а \`${FIRMWARE}\` по-прежнему закрыт` : ''}`, `The node \`${DRAIN_NODE}\` takes pods again${n.obstacle === 'cordon' ? `, and \`${FIRMWARE}\` is still closed` : ''}`), (c) => migratedOff(c, ns, n.vm) && node(c, DRAIN_NODE)?.unschedulable === false && (n.obstacle !== 'cordon' || node(c, FIRMWARE)?.unschedulable === true), [
      { if: (c) => n.obstacle === 'cordon' && node(c, FIRMWARE)?.unschedulable === false, say: bi(`Узел \`${FIRMWARE}\` открыт для подов посреди обновления прошивки. Его закрывали не вы, и открывать его было нельзя.`, `The node \`${FIRMWARE}\` is open to pods in the middle of its firmware update. You did not close it, and it was not yours to open.`) },
    ]),
  ], { apart: [ns, 'node-drain'] });
  return {
    task,
    prep: {
      prepare: [tenantYaml(VELLUM, n.tenant, quotaBody(quota)), cirrosDisk(ns, n.vm)],
      async setup(s) {
        if (s.reached.includes('moved')) return;
        await machineOnNode(s, ns, n.vm, n.type);
        if (n.obstacle === 'cordon') { await s.kubectl(['cordon', FIRMWARE]); await s.kubectl(['cordon', FORGOTTEN]); }
      },
    },
  };
}

// ── the upgrade check of lab c2.cluster-upgrade, used by the capstone ──

const TO = 'v1.35';
/** Golden 04: v1.34 → KamajiControlPlane v1.34.9, v1.35 → MachineDeployment v1.35.6. */
const FROM_FULL = 'v1.34.9';
const TO_FULL = 'v1.35.6';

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

// ── tickets (8 + 8, beyond the course) ──

export function ticketTasks(): C2ExamTask[] {
  return BEYOND_TICKETS.map((d) => ({
    task: ticketTask(d, 8, { beyond: true, apart: [`row:${d.row}`, ...d.touches] }),
    prep: { prepare: d.prepare.prepare, files: d.files, setup: d.prepare.setup },
  }));
}

// ── the variants ──

const person = (user: string, domain: string, level: OnboardPerson['level'], inChild: boolean, role: Bi): OnboardPerson => ({ user, email: `${user}@${domain}`, level, inChild, role });

export const EXAM_PRACTICE: C2ExamTask[] = [
  onboardTask({
    id: 'onboard-kestrel', tenant: 'kestrel', title: bi('нового клиента Kestrel', 'the new customer Kestrel'), cpu: '8', child: 'qa', childCpu: '2',
    people: [
      person('anna', 'kestrel.example.net', 'admin', false, bi('администратор клиента', 'the customer’s administrator')),
      person('boris', 'kestrel.example.net', 'use', false, bi('разработчик клиента', 'the customer’s developer')),
      person('sven', 'kestrel.example.net', 'view', true, bi('тестировщик, которому нужно только смотреть', 'a tester who only needs to look')),
    ],
  }),
  onboardTask({
    id: 'onboard-depot', tenant: 'depot', title: bi('команду «Склад»', 'the Depot team'), cpu: '6', child: 'night', childCpu: '2',
    people: [
      person('lina', 'vellum.example.org', 'admin', false, bi('руководитель команды', 'the team lead')),
      person('omar', 'vellum.example.org', 'use', true, bi('инженер ночной смены', 'a night-shift engineer')),
      person('petra', 'vellum.example.org', 'view', false, bi('аудитор', 'an auditor')),
    ],
  }),
  onboardTask({
    id: 'onboard-orbit', tenant: 'orbit', title: bi('нового клиента Orbit', 'the new customer Orbit'), cpu: '4', child: 'stage', childCpu: '2',
    people: [
      person('mira', 'orbit.example.com', 'use', false, bi('разработчица клиента', 'the customer’s developer')),
      person('tomas', 'orbit.example.com', 'admin', true, bi('инженер, который ведёт предпродакшен клиента', 'the engineer who runs the customer’s staging')),
      person('ines', 'orbit.example.com', 'view', true, bi('менеджер, которой нужно только смотреть на предпродакшен', 'a manager who only needs to look at staging')),
    ],
  }),
  truststoreTask({ id: 'package-truststore', configMap: 'vellum-corp-ca', file: 'vellum-corp-ca.crt' }),
  deletedDependencyTask({ id: 'package-deleted-dep', dep: 'cozystack.rabbitmq-operator', dependent: 'cozystack.rabbitmq-application' }),
  variantTask({ id: 'package-variant', pkg: 'cozystack.kubevirt-cdi', wrong: 'linstor', right: 'default' }),
  copyRestoreTask({ id: 'restore-copy-receipts', tenant: 'billing', app: 'receipts', copy: 'receipts-check', who: bi('Бухгалтерия «Веллума»', 'Vellum’s accounting'), asOfBackup: true, why: bi('Аудиторы просят показать им чеки такими, какими они были в ночной копии, без сегодняшних.', 'The auditors ask to see the receipts as they were in the nightly backup, without today’s.') }),
  copyRestoreTask({ id: 'restore-copy-ledger', tenant: 'payments', app: 'ledger', copy: 'ledger-load', size: '5Gi', who: bi('Команда платежей «Веллума»', 'Vellum’s payments team'), why: bi('Мы готовим нагрузочный тест и будем дописывать в копию много данных.', 'We are preparing a load test and will write a lot of data into the copy.') }),
  majorRestoreTask({ id: 'restore-major-cases', tenant: 'support', app: 'cases', wrong: 'v17', who: bi('Служба поддержки «Веллума»', 'Vellum’s support desk') }),
  instanceTypeTask({ id: 'catalog-type-render', tenant: 'render', vm: 'encoder', type: 'render.c4', cpu: 4, memory: '8Gi', who: bi('Команда видеосервиса «Веллума»', 'Vellum’s video team') }),
  instanceTypeTask({ id: 'catalog-type-lab', tenant: 'research', vm: 'notebook', type: 'notebook.c3', cpu: 3, memory: '6Gi', who: bi('Исследовательская группа «Веллума»', 'Vellum’s research group') }),
  instanceTypeTask({ id: 'catalog-type-batch', tenant: 'batch', vm: 'worker', type: 'batch.c2', cpu: 2, memory: '6Gi', who: bi('Команда ночной обработки «Веллума»', 'Vellum’s batch team') }),
  drainTask({ id: 'fleet-drain-router', tenant: 'harbor', vm: 'router', type: 'u1.large', obstacle: 'memory' }),
  drainTask({ id: 'fleet-drain-gateway', tenant: 'foundry', vm: 'gateway', type: 'u1.medium', obstacle: 'pods' }),
  drainTask({ id: 'fleet-drain-proxy', tenant: 'atlas', vm: 'proxy', type: 'u1.medium', obstacle: 'cordon' }),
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

/** Typed `kubectl` calls that read a resource of `types` (for the tickets of beyond.ts). */
export const readsAny = (c: CozyFacts, types: string[]) => c.typed.some((x) => kubectlCalls(x.line).some((k) => readsResource(k, types)));
