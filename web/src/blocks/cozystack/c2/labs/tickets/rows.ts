// The ten tickets of C2-DESIGN «Лабораторная «Десять обращений»» and the
// OVN alert, each a builder over the names of one variant (kit.ts
// TicketDef). Every failure is prepared from its golden (paths from
// goldens/1.8.0/, «golden NN» = stand-c2-2026-12-24/NN):
//  1 access    transcripts/09-access-levels.txt, golden 02: tenants are created only by super-admin
//  2 quota     golden 01, stand-luks-2026-12-24/07: «requested N exceeds the remaining "cpu" quota of R …»
//  3 preflight transcripts/10-change-and-events.txt: the pre-upgrade job refused by the quota
//  4 import    stand-luks-2026-12-24/06: the CDI importer refused with ErrExceededQuota
//  5 bucket    workshop-labs-2026-12-24/02 scenario B2, transcripts/06-bucket.txt: no credentials Secret
//  6 restore   golden 03: «target Postgres application not found … (deploy it before requesting a copy restore)»
//  7 backup    workshop-labs-2026-12-24/01: BackupClassNotFound for backupClassName: default
//  8 pool      golden 04: a pool without a version ordered with its cluster runs ahead of the control plane
//  9 console   golden 02: the console (SubjectAccessReview, subresource console) opens from `use` upwards
// 10 nats      golden 07: disabledPackages and the deleted Package; the customer's NATS runs on, out of the API
// 11 ovn       packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml:10–16 (OVNMemberNotConnected), escalated
// The customer texts name no command and no cause: the learner finds the
// cause by the method of lesson 1 of module 11.

import { bi, type Bi } from '../../../../../core/i18n';
import type { CozyFacts, LabSetup, PrepareStep } from '../../../../../engine/cozystack-kw/lab-types';
import { readsEvents, readsResource } from '../../../labs/cmd';
import { field, filled } from '../field';
import { escalateForm } from './escalate';
import { calls, cores, deleted, fairTree, groupsOf, realmUser, saw, tenantYaml, typedSince, type TicketDef } from './kit';

const PLATFORM_PKG = 'cozystack.cozystack-platform';
const NATS_PKG = 'cozystack.nats-application';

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
const patchTenantCpu = (s: LabSetup, parentNs: string, tenant: string, cpu: string) =>
  s.kubectl(['patch', 'tenants.apps.cozystack.io', '-n', parentNs, tenant, '--type=merge', '-p', JSON.stringify({ spec: { resourceQuotas: { cpu } } })]);
const appIn = (c: CozyFacts, kind: string, name: string, ns: string) => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === ns && !a.deleting);
const ready = (a: ReturnType<typeof appIn>) => a?.ready?.status === 'True';

/** The platform administrator turned on OIDC and the realm's groups of a tenant exist (golden 06, golden 09). */
const keycloakFor = (ns: string): PrepareStep[] => [
  { kubectl: ['patch', 'packages.cozystack.io', PLATFORM_PKG, '--type=merge', '-p', JSON.stringify({ spec: { components: { platform: { values: { authentication: { oidc: { enabled: true } } } } } } })], required: true },
  { wait: { args: ['hr', '-n', 'cozy-keycloak', 'keycloak-configure'], match: '\\sTrue\\s', timeoutSec: 1200 } },
  { wait: { args: ['keycloakrealmgroups', '-n', ns], match: `${ns}-super-admin\\s+OK`, timeoutSec: 600 } },
];

/** Backup storage for cozy-default: the root tenant's SeaweedFS and the bucket cozy-backups (C1 lab backup-orders). */
export const BACKUP_STORAGE: (string | PrepareStep)[] = [
  { kubectl: ['patch', 'tenants.apps.cozystack.io', 'root', '-n', 'tenant-root', '--type=merge', '-p', '{"spec":{"seaweedfs":true}}'], required: true },
  `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: cozy-backups
  namespace: tenant-root
spec:
  users:
    system:
      readonly: false
`,
  { wait: { args: ['secrets', '-n', 'tenant-root', 'bucket-cozy-backups-system-credentials'], match: '^bucket-cozy-backups-system-credentials\\s', timeoutSec: 900 } },
];

const postgres = (ns: string, name: string, replicas: number, preset: string, extra = '') => `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  replicas: ${replicas}
  size: 1Gi
  resourcesPreset: ${preset}
${extra}`;

/** A user changed into a group of a tenant above the customer: the whole company's tree. */
const aboveGroups = (groups: string[], ns: string) => groups.filter((g) => g.startsWith('tenant-') && !g.startsWith(`${ns}-`) && ns.startsWith(g.replace(/-(super-admin|admin|use|view)$/, '')));
const handRoleBinding = (c: CozyFacts, since: number) => typedSince(c, since).some((x) => /rolebinding\.rbac\.authorization\.k8s\.io\/\S+ (created|configured)/.test(x.out));

// ── 1. «Не могу создать тенант для подрядчика» ──

export interface AccessNames { id: string; ns: string; customer: Bi; user: string; email: string; child: string }
export function accessTicket(n: AccessNames): TicketDef {
  const admin = `${n.ns}-admin`, superAdmin = `${n.ns}-super-admin`;
  const file = `${n.child}.yaml`;
  return {
    row: 1, id: n.id, goldens: ['transcripts/09-access-levels.txt', 'stand-c2-2026-12-24/02-access-groups.txt', 'stand-c2-2026-12-24/09-keycloak-onboarding.txt'],
    touches: [n.ns, 'cozy-keycloak'],
    title: bi('«Не могу создать тенант для подрядчика»', '“I cannot create a tenant for a contractor”'),
    message: bi(
      `Пишет \`${n.user}\` (${n.email}) из ${n.customer.ru}: «Хочу завести отдельный тенант \`${n.child}\` для подрядчика, заказ лежит в \`${file}\`. Платформа мне его не создаёт, хотя я администратор нашего тенанта. Руководитель согласен, чтобы я сам управлял нашим деревом тенантов». В списке «Работать как» есть \`${n.user}\`: от его имени можно повторить то, что он делал.`,
      `\`${n.user}\` (${n.email}) from ${n.customer.en} writes: “I want a separate tenant \`${n.child}\` for a contractor; the order is in \`${file}\`. The platform does not create it for me, although I am the administrator of our tenant. Our manager agrees that I should manage our tenant tree myself.” \`${n.user}\` is in the “Act as” list: you can repeat what he did as him.`,
    ),
    files: { [file]: tenantYaml(n.ns, n.child, '  resourceQuotas:\n    cpu: "1"\n    memory: 2Gi\n    storage: 10Gi\n') },
    prepare: {
      prepare: [...keycloakFor(n.ns), realmUser(n.user, n.email, [admin]), { wait: { args: ['keycloakrealmusers', '-n', 'cozy-keycloak'], match: `^${n.user}\\s+OK`, timeoutSec: 300 } }],
    },
    read: (c, since) => {
      const t = typedSince(c, since);
      // The level's answer: can-i (as the user, or with his group) answered no, or his own request was refused for tenants.
      const canI = (c.accessChecks ?? []).some((a) => a.at >= since && !a.allowed && /^tenants?(\.apps\.cozystack\.io)?$/.test(a.resource) && a.verb === 'create' && (a.user === n.user || a.user === n.email || a.groups.includes(admin)));
      return canI || t.some((x) => x.who === `kc:${n.user}` && /forbidden/i.test(x.out) && /"tenants"/.test(x.out));
    },
    // The customer asked that the user manage the tree himself: the level that creates tenants, in his own tenant.
    fixed: (c) => groupsOf(c, n.user).includes(superAdmin) && !aboveGroups(groupsOf(c, n.user), n.ns).length,
    why: (c, since) => {
      if (aboveGroups(groupsOf(c, n.user), n.ns).length) return bi(`Группа \`${aboveGroups(groupsOf(c, n.user), n.ns)[0]}\` действует во всём тенанте над тенантом клиента, поэтому \`${n.user}\` получил бы права на чужие тенанты компании. Клиент согласился только на управление своим деревом.`, `The group \`${aboveGroups(groupsOf(c, n.user), n.ns)[0]}\` holds in the whole tenant above the customer’s tenant, so \`${n.user}\` would get rights on other tenants of the company. The customer agreed only to managing its own tree.`);
      if (handRoleBinding(c, since) && !groupsOf(c, n.user).includes(superAdmin)) return bi('RoleBinding, созданный руками в пространстве имён тенанта, Helm вернёт к шаблону чарта при следующем обновлении. Доступ живёт в группах Keycloak.', 'A RoleBinding made by hand in a tenant’s namespace is put back to the chart’s template by Helm at the next upgrade. Access lives in Keycloak groups.');
      return undefined;
    },
    goal: bi(`Найдено, чего не хватает уровню \`${n.user}\`, и он получил в своём тенанте уровень, с которого создают тенанты`, `You found what \`${n.user}\`’s level lacks, and he got the level that creates tenants in his own tenant`),
    hint: bi('Метод разбора начинается с вопроса, кто и что делал. Здесь клиент получает отказ на заказ, поэтому сравните его уровень доступа с тем, что этот уровень разрешает.', 'The method starts with who did what. Here the customer is refused an order, so compare his access level with what that level allows.'),
  };
}

// ── 2. «Дочерний тенант не создаётся, хотя квоты много» ──

export interface QuotaNames { id: string; parentNs: string; who: Bi; kids: { name: string; cpu: string }[]; child: string; childCpu: string }
export function quotaTicket(n: QuotaNames): TicketDef {
  const file = `${n.child}.yaml`;
  const key = `c2-tickets/${n.id}/left`;
  const refusal = new RegExp(`exceeds the remaining "cpu" quota of (\\S+) of the tenant owning namespace ${n.parentNs}\\b`);
  const remainders = (c: CozyFacts) => c.typed.flatMap((x) => { const m = refusal.exec(x.out); return m ? [cores(m[1])] : []; });
  const kidsThere = (c: CozyFacts) => n.kids.every((k) => c.tenants.some((x) => x.namespace === `${n.parentNs}-${k.name}`));
  return {
    row: 2, id: n.id, goldens: ['stand-c2-2026-12-24/01-tenant-tree-quotas.txt', 'stand-luks-2026-12-24/07-toobig-quota-refusal.txt'],
    touches: [n.parentNs],
    title: bi('«Дочерний тенант не создаётся, хотя квоты много»', '“A child tenant is not created, though there is plenty of quota”'),
    message: bi(
      `${n.who.ru} пишут: «Нам нужен ещё один тенант, \`${n.child}\`, на ${n.childCpu}\u00a0процессора, заказ лежит в \`${file}\`. Платформа отказывает, хотя квоты у нас много. Сколько нам на самом деле осталось и как получить тенант?»`,
      `${n.who.en} write: “We need one more tenant, \`${n.child}\`, with ${n.childCpu} CPUs; the order is in \`${file}\`. The platform refuses, although we have plenty of quota. How much do we really have left, and how do we get the tenant?”`,
    ),
    files: { [file]: tenantYaml(n.parentNs, n.child, `  resourceQuotas:\n    cpu: "${n.childCpu}"\n    memory: 2Gi\n    storage: 10Gi\n`) },
    prepare: { prepare: n.kids.map((k) => tenantYaml(n.parentNs, k.name, `  resourceQuotas:\n    cpu: "${k.cpu}"\n    memory: 1Gi\n    storage: 5Gi\n`)) },
    blocks: [field(key, bi('Сколько процессоров осталось у тенанта для новых детей?', 'How many CPUs does the tenant have left for new children?'), {
      placeholder: '0',
      accept: (v, f) => !!f && remainders(f.c).some((r) => Math.abs(r - cores(v.replace(',', '.'))) < 1e-6),
      right: bi('Это остаток из сообщения отказа: квота родителя минус то, что уже отдано другим детям, и то, что занимают его собственные приложения.', 'It is the remainder from the refusal: the parent’s quota minus what is already given to other children and what its own applications take.'),
      wrong: (_v, f) => (f && remainders(f.c).length ? bi('Сообщение отказа называет остаток прямо: перечитайте, что идёт после слов «the remaining».', 'The refusal names the remainder outright: read again what comes after “the remaining”.') : bi('Сначала получите отказ на заказ клиента и прочтите его целиком.', 'First get the refusal of the customer’s order and read it in full.')),
    })],
    labOnly: () => filled(key),
    read: (c, since) => saw(c, since, refusal),
    fixed: (c) => kidsThere(c) && fairTree(c) && !!c.tenants.find((x) => x.namespace === `${n.parentNs}-${n.child}` && x.ready),
    why: (c) => {
      if (!kidsThere(c)) return bi('Один из детей, между которыми уже распределена квота, удалён. Это тенант другой команды с её приложениями: место для нового тенанта так не освобождают без согласия его владельцев.', 'One of the children that already share the quota was deleted. It is another team’s tenant with its applications: room for a new tenant is not freed that way without its owners’ consent.');
      if (!fairTree(c)) return bi('Сумма квот детей одного из тенантов больше его собственной квоты. Так бывает, если уменьшить родителя после того, как дети получили свои квоты.', 'The children of one tenant hold more quota than the tenant itself. This happens when a parent is shrunk after its children got their quotas.');
      return undefined;
    },
    goal: bi(`Назван остаток квоты, и тенант \`${n.child}\` создан так, что ни один ребёнок не держит больше родителя`, `The remainder is named, and the tenant \`${n.child}\` is created without any child holding more than its parent`),
    hint: bi('Отказ при заказе тенанта приходит сразу и называет три слагаемых. Остаток либо хватает на меньший заказ, либо родителю нужна квота из пула тенанта над ним.', 'A refusal of a tenant order comes at once and names three terms. Either the remainder is enough for a smaller order, or the parent needs quota from the pool of the tenant above it.'),
  };
}

// ── 3. «Обновление базы висит полчаса» ──

export interface PreflightNames { id: string; ns: string; tenant: string; parentNs: string; cpu: string; app: string; who: Bi }
export function preflightTicket(n: PreflightNames): TicketDef {
  // The chart renders its pre-upgrade hook only for a release with users or databases (templates/hooks/preflight-job.yaml).
  const manifest = postgres(n.ns, n.app, 3, 't1.micro', `  users:\n    analyst: {}\n  databases:\n    ${n.app}:\n      roles:\n        readonly:\n        - analyst\n`);
  const upgraded = (c: CozyFacts) => {
    const a = appIn(c, 'Postgres', n.app, n.ns);
    const r = c.releases.find((x) => x.ns === n.ns && x.name === `postgres-${n.app}`);
    return ready(a) && a!.spec.resourcesPreset === 't1.small' && r?.ready?.status === 'True' && /upgrade succeeded/i.test(r.ready.message ?? '');
  };
  const gone = (c: CozyFacts, since: number) => deleted(c, since, /^postgres/, n.app);
  return {
    row: 3, id: n.id, goldens: ['transcripts/10-change-and-events.txt'],
    touches: [n.ns],
    title: bi('«Обновление базы висит полчаса»', '“The database upgrade has hung for half an hour”'),
    message: bi(
      `${n.who.ru} пишут: «Полчаса назад мы сменили пресет базы \`${n.app}\` на \`t1.small\`, а она так и работает на старом. Данные в базе нужны, пересоздавать её нельзя».`,
      `${n.who.en} write: “Half an hour ago we changed the preset of the database \`${n.app}\` to \`t1.small\`, and it still runs on the old one. We need the data in the database, so it must not be recreated.”`,
    ),
    prepare: {
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        // The post-install init job asks for limits.cpu=1 as the preflight job does (_postgresjobs.tpl): the database is
        // installed with a CPU of room, then the quota is set back, the instances fill it, and the upgrade's job is refused.
        const db = await getJson(s, 'postgreses.apps.cozystack.io', '-n', n.ns, n.app);
        // A database already on the new preset: the upgrade was asked before a reload, nothing to break again.
        if (db?.spec?.resourcesPreset === 't1.small') return;
        if (!db) { await patchTenantCpu(s, n.parentNs, n.tenant, String(cores(n.cpu) + 1)); await createMissing(s, manifest); }
        await untilApp(s, 'postgreses', n.app, n.ns);
        await patchTenantCpu(s, n.parentNs, n.tenant, n.cpu);
        await s.until(bi(`квота ${n.tenant} снижена`, `the quota of ${n.tenant} is down`), async () => cores((await getJson(s, 'resourcequotas', '-n', n.ns, 'tenant-quota'))?.spec?.hard?.['limits.cpu']) === cores(n.cpu), 300_000);
        await s.kubectl(['patch', 'postgreses.apps.cozystack.io', '-n', n.ns, n.app, '--type=merge', '-p', '{"spec":{"resourcesPreset":"t1.small"}}']);
      },
    },
    read: (c, since) => calls(c, since, (k, x) => (k.ns === n.ns || k.flags.has('all-namespaces')) && (readsEvents(k) || k.verb === 'describe' || readsResource(k, ['jobs', 'job'])) && /preflight[\s\S]*exceeded quota|exceeded quota[\s\S]*preflight/.test(x.out)).length > 0,
    fixed: (c, since) => !gone(c, since) && upgraded(c),
    why: (c, since) => (gone(c, since) ? bi(`Базу \`${n.app}\` удалили вместе с данными, а клиент просил её не пересоздавать. Обновлению удаление не нужно: HelmRelease повторяет его сам, как только у задания проверки есть место в квоте.`, `The database \`${n.app}\` was deleted together with its data, while the customer asked not to recreate it. The upgrade does not need a deletion: the HelmRelease repeats it by itself as soon as the check job has room in the quota.`) : undefined),
    goal: bi(`Найдено, что квота отказала заданию проверки, и база \`${n.app}\` готова на пресете t1.small`, `You found that the quota refused the check job, and the database \`${n.app}\` is ready on the preset t1.small`),
    hint: bi('Заказ принят, но обновление не дошло до подов. Ищите отказ там, где контроллеры пишут о подах и заданиях, которые не смогли создать.', 'The order was accepted, but the upgrade did not reach the pods. Look for the refusal where controllers write about the pods and jobs they could not create.'),
  };
}

// ── 4. «Диск машины не загружается» ──

export interface ImportNames { id: string; ns: string; tenant: string; parentNs: string; cpu: string; filler: string; fillerReplicas: number; fillerPreset: string; disk: string; who: Bi }
export function importTicket(n: ImportNames): TicketDef {
  const disk = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: ${n.disk}
  namespace: ${n.ns}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;
  const loaded = (c: CozyFacts) => c.dataVolumes.some((d) => d.ns === n.ns && d.name === `vm-disk-${n.disk}` && d.phase === 'Succeeded' && d.progress === '100.0%');
  const gone = (c: CozyFacts, since: number) => deleted(c, since, /^postgres/, n.filler);
  return {
    row: 4, id: n.id, goldens: ['stand-luks-2026-12-24/06-datavolume-import-quota.txt'],
    touches: [n.ns],
    title: bi('«Диск машины не загружается»', '“The machine’s disk does not load”'),
    message: bi(
      `${n.who.ru} пишет: «Заказали диск \`${n.disk}\` для новой машины, а он уже десять минут не загружается. База \`${n.filler}\` в том же тенанте работает, её трогать нельзя».`,
      `${n.who.en} writes: “We ordered the disk \`${n.disk}\` for a new machine, and it has not loaded for ten minutes. The database \`${n.filler}\` in the same tenant is running, and it must not be touched.”`,
    ),
    prepare: {
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        if (!(await getJson(s, 'postgreses.apps.cozystack.io', '-n', n.ns, n.filler))) { await patchTenantCpu(s, n.parentNs, n.tenant, String(cores(n.cpu) + 1)); await createMissing(s, postgres(n.ns, n.filler, n.fillerReplicas, n.fillerPreset)); }
        await untilApp(s, 'postgreses', n.filler, n.ns);
        if (!(await getJson(s, 'vmdisks.apps.cozystack.io', '-n', n.ns, n.disk))) {
          await patchTenantCpu(s, n.parentNs, n.tenant, n.cpu);
          await s.until(bi(`квота ${n.tenant} снижена`, `the quota of ${n.tenant} is down`), async () => cores((await getJson(s, 'resourcequotas', '-n', n.ns, 'tenant-quota'))?.spec?.hard?.['limits.cpu']) === cores(n.cpu), 300_000);
          await createMissing(s, disk);
        }
      },
    },
    read: (c, since) => calls(c, since, (k, x) => (k.ns === n.ns || k.flags.has('all-namespaces')) && (readsEvents(k) || k.verb === 'describe' || readsResource(k, ['dv', 'datavolume', 'datavolumes', 'datavolumes.cdi.kubevirt.io', 'pvc', 'persistentvolumeclaims', 'vmdisks', 'vmdisk', 'vmdisks.apps.cozystack.io'])) && /ErrExceededQuota|exceeded quota/.test(x.out)).length > 0,
    fixed: (c, since) => !gone(c, since) && loaded(c),
    why: (c, since) => (gone(c, since) ? bi(`Базу \`${n.filler}\` удалили, а клиент просил её не трогать. Место для загрузчика диска дают квотой из пула родителя, а не за счёт данных клиента.`, `The database \`${n.filler}\` was deleted, while the customer asked not to touch it. Room for the disk importer comes as quota from the parent’s pool, not at the cost of the customer’s data.`) : undefined),
    goal: bi(`Найден отказ загрузчику диска, и диск \`${n.disk}\` загрузился до конца`, `The refusal of the disk importer is found, and the disk \`${n.disk}\` has loaded completely`),
    hint: bi('Диск загружает отдельный под, и его отказ приходит не клиенту, а в события и условия объектов, которые этот под обслуживает.', 'A separate pod loads the disk, and its refusal goes not to the customer but into the events and conditions of the objects that pod serves.'),
  };
}

// ── 5. «Бакет Ready, а ключей нет» ──

export interface BucketNames { id: string; parentNs: string; tenant: string; bucket: string; user: string; who: Bi }
export function bucketTicket(n: BucketNames): TicketDef {
  const ns = `${n.parentNs}-${n.tenant}`;
  const secret = `bucket-${n.bucket}-${n.user}-credentials`;
  const keys = (c: CozyFacts) => (c.bucketKeys ?? []).some((b) => b.ns === ns && b.bucket === n.bucket && b.user === n.user && b.present);
  const bucket = `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: ${n.bucket}
  namespace: ${ns}
spec:
  users:
    ${n.user}: {}
`;
  return {
    row: 5, id: n.id, goldens: ['workshop-labs-2026-12-24/02-bucket-credentials.txt', 'transcripts/06-bucket.txt'],
    touches: [ns],
    title: bi('«Бакет Ready, а ключей нет»', '“The bucket is Ready, but there are no keys”'),
    message: bi(
      `${n.who.ru} пишет: «Мы создали тенант \`${n.tenant}\` со своим хранилищем и сразу заказали в нём бакет \`${n.bucket}\` с пользователем \`${n.user}\`. Бакет давно Ready, а ключей пользователя так и нет. Бакет пустой, его можно менять как угодно».`,
      `${n.who.en} writes: “We created the tenant \`${n.tenant}\` with its own storage and ordered the bucket \`${n.bucket}\` with the user \`${n.user}\` in it right away. The bucket has long been Ready, and the user’s keys are still not there. The bucket is empty, you may change it as you like.”`,
    ),
    prepare: {
      // Scenario B2: the bucket is ordered together with the tenant, before the tenant's own store
      // serves COSI, so the <bucket>-system release renders while the access Secret does not exist yet.
      prepare: [tenantYaml(n.parentNs, n.tenant, '  seaweedfs: true\n  resourceQuotas:\n    cpu: "16"\n    memory: 20Gi\n    storage: 80Gi\n'), bucket],
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        await untilApp(s, 'buckets', n.bucket, ns, 1_200_000);
        await s.until(bi(`релиз bucket-${n.bucket}-system установлен`, `release bucket-${n.bucket}-system installed`), async () => condOf(await getJson(s, 'hr', '-n', ns, `bucket-${n.bucket}-system`), 'Ready') === 'True', 1_200_000);
        await s.until(bi(`доступ к бакету ${n.bucket} выдан`, `access to the bucket ${n.bucket} is granted`), async () => !!(await getJson(s, 'secret', '-n', ns, `bucket-${n.bucket}-${n.user}`)), 1_200_000);
      },
    },
    read: (c, since) => calls(c, since, (k) => (k.ns === ns || k.flags.has('all-namespaces')) && readsResource(k, ['tenantsecret', 'tenantsecrets', 'tenantsecrets.core.cozystack.io', 'secret', 'secrets'])).length > 0,
    fixed: (c, since) => keys(c) && saw(c, since, new RegExp(secret)),
    why: (c, since) => (deleted(c, since, /^tenants?/, n.tenant) ? bi(`Тенант \`${n.tenant}\` удалили вместе с его хранилищем. Клиент разрешил менять бакет, а не тенант.`, `The tenant \`${n.tenant}\` was deleted together with its storage. The customer allowed changing the bucket, not the tenant.`) : undefined),
    goal: bi(`У пользователя \`${n.user}\` бакета \`${n.bucket}\` есть ключи, и вы их видели`, `The user \`${n.user}\` of the bucket \`${n.bucket}\` has keys, and you have seen them`),
    hint: bi('Платформа не показывает здесь ошибки, поэтому ищите по отсутствию: какой объект должен был появиться и какой релиз его рисует один раз.', 'The platform shows no error here, so search by absence: which object should have appeared, and which release draws it once.'),
  };
}

// ── 6. «Мы удалили базу, верните» ──

export interface RestoreNames { id: string; ns: string; app: string; backup: string; who: Bi }
export function restoreTicket(n: RestoreNames): TicketDef {
  const manifest = postgres(n.ns, n.app, 1, 't1.micro');
  const backupJob = `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: ${n.backup}
  namespace: ${n.ns}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ${n.app}
  backupClassName: cozy-default
`;
  const rows = (c: CozyFacts) => { const t0 = c.sql[`${n.ns}/postgres-${n.app}`] ?? {}; return Math.max(t0.orders ?? 0, ...Object.entries(t0).filter(([k]) => k.endsWith('.orders')).map(([, v]) => v)); };
  return {
    row: 6, id: n.id, goldens: ['stand-c2-2026-12-24/03-backups-offboarding.txt'],
    touches: [n.ns],
    title: bi('«Мы удалили базу, верните»', '“We deleted the database, bring it back”'),
    message: bi(
      `${n.who.ru} пишет: «Мы по ошибке удалили базу \`${n.app}\`, хотя копия у нас была, и просим вернуть эту базу вместе с её заказами».`,
      `${n.who.en} writes: “We deleted the database \`${n.app}\` by mistake. We had a backup; please bring the database back with its orders.”`,
    ),
    prepare: {
      prepare: [...BACKUP_STORAGE, manifest, { sql: { cluster: `${n.ns}/postgres-${n.app}`, sql: "CREATE TABLE IF NOT EXISTS orders (id int, item text); INSERT INTO orders SELECT * FROM (VALUES (1, 'lamp'), (2, 'desk'), (3, 'chair')) v WHERE NOT EXISTS (SELECT 1 FROM orders);" } }],
      async setup(s) {
        if (s.reached.includes(n.id) || (await getJson(s, 'backups.backups.cozystack.io', '-n', n.ns, n.backup))) return;
        await untilApp(s, 'postgreses', n.app, n.ns);
        await createMissing(s, backupJob);
        await s.until(bi(`копия ${n.backup}`, `backup ${n.backup}`), async () => (await getJson(s, 'backupjobs.backups.cozystack.io', '-n', n.ns, n.backup))?.status?.phase === 'Succeeded', 900_000);
        await s.kubectl(['delete', 'postgreses.apps.cozystack.io', '-n', n.ns, n.app]);
        await s.until(bi(`база ${n.app} удалена`, `the database ${n.app} is deleted`), async () => !(await getJson(s, 'postgreses.apps.cozystack.io', '-n', n.ns, n.app)), 300_000);
      },
      early: true,
    },
    read: (c, since) => saw(c, since, /target Postgres application not found/) || calls(c, since, (k, x) => readsResource(k, ['backups', 'backup', 'backups.backups.cozystack.io']) && x.out.includes(n.backup)).length > 0,
    fixed: (c) => ready(appIn(c, 'Postgres', n.app, n.ns)) && (c.restoreJobs ?? []).some((j) => j.namespace === n.ns && j.backup === n.backup && j.phase === 'Succeeded') && rows(c) === 3,
    why: (c) => {
      const a = appIn(c, 'Postgres', n.app, n.ns);
      if (a && (String(a.spec.size ?? '1Gi') !== '1Gi' || (a.spec.version && a.spec.version !== 'v18'))) return bi(`Заказ \`${n.app}\` должен совпадать с исходным: том \`1Gi\` и версия по умолчанию. Копия восстанавливается в базу той же версии и того же размера.`, `The order of \`${n.app}\` must match the original: the volume \`1Gi\` and the default version. A backup is restored into a database of the same version and size.`);
      return undefined;
    },
    goal: bi(`База \`${n.app}\` восстановлена из копии, и в ней снова три заказа`, `The database \`${n.app}\` is restored from the backup, and it holds three orders again`),
    hint: bi('Начните с того, что осталось после удаления, и прочтите до конца, чем закончилось каждое восстановление.', 'Start with what was left after the deletion, and read to the end how each restore finished.'),
  };
}

// ── 7. «Ночные копии не делаются» ──

export interface BackupNames { id: string; ns: string; app: string; plan: string; wrongClass: string; who: Bi; appManifest?: string }
export function backupTicket(n: BackupNames): TicketDef {
  const plan = (klass: string) => `apiVersion: backups.cozystack.io/v1alpha1
kind: Plan
metadata:
  name: ${n.plan}
  namespace: ${n.ns}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ${n.app}
  backupClassName: ${klass}
  schedule:
    type: cron
    cron: "0 23 * * *"
`;
  // The job the plan made last night (factory/backupjob.go: <plan>-<scheduled time in Unix minutes>, planRef).
  const night = `${n.plan}-29938140`;
  const job = `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: ${night}
  namespace: ${n.ns}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ${n.app}
  backupClassName: ${n.wrongClass}
  planRef:
    name: ${n.plan}
`;
  const plans = (c: CozyFacts) => (c.plans ?? []).filter((p) => p.namespace === n.ns && p.kind === 'Postgres' && p.app === n.app);
  return {
    row: 7, id: n.id, goldens: ['workshop-labs-2026-12-24/01-backupjob-wrong-class.txt', 'stand-luks-2026-12-24/09-plan-invalid-cron.txt'],
    touches: [n.ns],
    title: bi('«Ночные копии не делаются»', '“Nightly backups are not made”'),
    message: bi(
      `${n.who.ru} пишут: «Мы поставили базу \`${n.app}\` на ночное копирование планом \`${n.plan}\`, но копий нет ни одной. Нам нужна хотя бы одна свежая копия уже сегодня, а план пусть копирует каждую ночь, как задумано».`,
      `${n.who.en} write: “We put the database \`${n.app}\` on nightly backups with the plan \`${n.plan}\`, but there is not a single backup. We need at least one fresh backup today, and the plan should back up every night as intended.”`,
    ),
    prepare: {
      prepare: [...BACKUP_STORAGE, ...(n.appManifest ? [n.appManifest] : [])],
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        await untilApp(s, 'postgreses', n.app, n.ns);
        if (!(await getJson(s, 'plans.backups.cozystack.io', '-n', n.ns, n.plan))) await createMissing(s, plan(n.wrongClass));
        await createMissing(s, job);
      },
    },
    read: (c, since) => saw(c, since, /BackupClassNotFound|BackupClass "[^"]+" not found/),
    fixed: (c) => plans(c).length > 0 && plans(c).every((p) => p.backupClassName === 'cozy-default' && p.scheduleType === 'cron')
      && (c.backupJobs ?? []).some((j) => j.namespace === n.ns && j.kind === 'Postgres' && j.app === n.app && j.backupClassName === 'cozy-default' && j.phase === 'Succeeded'),
    why: (c, since) => {
      if (deleted(c, since, /^postgres/, n.app)) return bi(`Базу \`${n.app}\` удалили, а клиент просил её копировать.`, `The database \`${n.app}\` was deleted, while the customer asked to back it up.`);
      if (!plans(c).length && deleted(c, since, /^plans?/, n.plan)) return bi('План удалён, и ночных копий теперь не будет совсем: клиенту нужен план, который копирует каждую ночь.', 'The plan is deleted, and now there will be no nightly backups at all: the customer needs a plan that backs up every night.');
      return undefined;
    },
    goal: bi(`Найдена причина, план \`${n.plan}\` ссылается на верный класс, и свежая копия базы прошла`, `The cause is found, the plan \`${n.plan}\` refers to the right class, and a fresh backup of the database has succeeded`),
    hint: bi('План сам копий не делает, а каждую ночь заказывает разовую копию. Посмотрите, что стало с заказом последней ночи и почему.', 'A plan makes no backups itself: every night it orders a one-off backup. Look at what became of last night’s order and why.'),
  };
}

// ── 8. «Кластер собрался, но рабочий узел на другой версии» ──

export interface PoolNames { id: string; ns: string; cluster: string; pool: string; version: string; who: Bi }
export function poolTicket(n: PoolNames): TicketDef {
  const order = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ${n.cluster}
  namespace: ${n.ns}
spec:
  version: ${n.version}
  controlPlane:
    replicas: 2
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ${n.pool}
  namespace: ${n.ns}
spec:
  cluster: ${n.cluster}
  minReplicas: 1
  maxReplicas: 2
  instanceType: u1.medium
`;
  const front = (c: CozyFacts) => (c.clusters ?? []).find((x) => x.name === n.cluster && x.ns === n.ns);
  const machinesOf = (c: CozyFacts) => (front(c)?.machines ?? []).filter((m) => m.pool === `kubernetes-${n.cluster}-${n.pool.replace(new RegExp(`^${n.cluster}-`), '')}` && m.deleted === undefined);
  const aligned = (c: CozyFacts) => {
    const v = front(c)?.versions;
    const p = v?.pools.find((x) => x.name === n.pool);
    const ms = machinesOf(c);
    return !!v && !!p && v.controlPlaneReady && v.app === n.version && p.version === v.app && p.machineDeployment === v.controlPlane && p.ready >= 1 && ms.length > 0 && ms.every((m) => m.version === v.controlPlane && m.running !== undefined);
  };
  const refusal = (c: CozyFacts) => { const r = c.releases.find((x) => x.ns === n.ns && x.name === `kubernetes-nodes-${n.pool}`); return r?.ready?.status === 'False' ? r.ready.message ?? '' : ''; };
  return {
    row: 8, id: n.id, goldens: ['stand-c2-2026-12-24/04-tenant-cluster-upgrade.txt'],
    touches: [n.ns],
    title: bi('«Кластер собрался, но рабочий узел на другой версии»', '“The cluster came up, but a worker node is on another version”'),
    message: bi(
      `${n.who.ru} пишет: «Заказали кластер \`${n.cluster}\` на ${n.version} одним файлом вместе с группой узлов \`${n.pool}\`. Кластер работает, но рабочий узел показывает другую версию Kubernetes, а наше приложение проверено только на ${n.version}. Кластер пустой, но удалять его не хотим».`,
      `${n.who.en} writes: “We ordered the cluster \`${n.cluster}\` on ${n.version} in one file together with the node group \`${n.pool}\`. The cluster runs, but the worker node shows another Kubernetes version, and our application is tested on ${n.version} only. The cluster is empty, but we do not want to delete it.”`,
    ),
    prepare: {
      prepare: [order],
      async setup(s) {
        await s.until(bi(`кластер ${n.cluster} и его узел готовы`, `the cluster ${n.cluster} and its node are ready`), async () => {
          const kcp = await getJson(s, 'kamajicontrolplane', '-n', n.ns, `kubernetes-${n.cluster}`);
          const md = await getJson(s, 'machinedeployment', '-n', n.ns, `kubernetes-${n.pool}`);
          return !!kcp?.status?.ready && (md?.status?.readyReplicas ?? 0) >= 1;
        }, 1_800_000);
      },
    },
    read: (c, since) => {
      const v = front(c)?.versions;
      const p = v?.pools.find((x) => x.name === n.pool);
      if (!v || !p) return false;
      // Both versions seen: the control plane's and another one, which the pool's machines got.
      const outs = typedSince(c, since).map((x) => x.out).join('\n');
      const seen = new Set(outs.match(/\bv1\.\d+\.\d+\b/g) ?? []);
      return !!v.controlPlane && seen.has(v.controlPlane) && [...seen].some((x) => x !== v.controlPlane);
    },
    fixed: (c) => aligned(c),
    why: (c, since) => {
      if (deleted(c, since, /^kubernetes(es)?(\.apps\.cozystack\.io)?$/, n.cluster)) return bi(`Кластер \`${n.cluster}\` удалили, а клиент просил его сохранить.`, `The cluster \`${n.cluster}\` was deleted, while the customer asked to keep it.`);
      const m = refusal(c);
      const v = front(c)?.versions;
      if (v && v.app !== n.version) return bi(`Кластер переведён на ${v.app}, а приложение клиента проверено только на ${n.version}. Догонять должна группа узлов, а не кластер.`, `The cluster was moved to ${v.app}, while the customer’s application is tested on ${n.version} only. The node group has to catch up, not the cluster.`);
      if (/value must be one of/.test(m)) return bi(`Чарт группы узлов отклонил версию: «${m.slice(0, 200)}». Версию группы пишут только младшей, как у кластера.`, `The node group chart rejected the version: “${m.slice(0, 200)}”. A pool’s version is written as a minor only, as the cluster’s is.`);
      return undefined;
    },
    goal: bi(`Найдено, почему узел обогнал кластер, и узлы группы \`${n.pool}\` работают на версии control plane`, `You found why the node got ahead of the cluster, and the nodes of the pool \`${n.pool}\` run on the control plane’s version`),
    hint: bi('Сравните версию, которую заказали для кластера, с версиями, которые получили control plane и машины группы, и посмотрите, что было указано в заказе группы.', 'Compare the version ordered for the cluster with the versions the control plane and the pool’s machines got, and look at what the pool’s order said.'),
  };
}

// ── 9. «Руководитель не может открыть консоль машины» ──

export interface ConsoleNames { id: string; ns: string; user: string; email: string; vm: string; who: Bi }
export function consoleTicket(n: ConsoleNames): TicketDef {
  const view = `${n.ns}-view`, use = `${n.ns}-use`;
  const disk = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: ${n.vm}
  namespace: ${n.ns}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;
  const vm = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: ${n.vm}
  namespace: ${n.ns}
spec:
  instanceType: u1.nano
  instanceProfile: cirros
  runStrategy: Always
  disks:
    - name: ${n.vm}
`;
  const tooMuch = (c: CozyFacts) => groupsOf(c, n.user).filter((g) => g === `${n.ns}-admin` || g === `${n.ns}-super-admin`);
  return {
    row: 9, id: n.id, goldens: ['stand-c2-2026-12-24/02-access-groups.txt'],
    touches: [n.ns, 'cozy-keycloak'],
    title: bi('«Руководитель не может открыть консоль машины»', '“The manager cannot open the machine’s console”'),
    message: bi(
      `${n.who.ru} пишет: «Наш руководитель \`${n.user}\` (${n.email}) видит машину \`${n.vm}\`, но консоль не открывается. Ему нужно заходить в консоль, а менять что-нибудь в тенанте ему не нужно».`,
      `${n.who.en} writes: “Our manager \`${n.user}\` (${n.email}) sees the machine \`${n.vm}\`, but the console does not open. He needs to get into the console, and he does not need to change anything in the tenant.”`,
    ),
    prepare: {
      prepare: [...keycloakFor(n.ns), realmUser(n.user, n.email, [view]), { wait: { args: ['keycloakrealmusers', '-n', 'cozy-keycloak'], match: `^${n.user}\\s+OK`, timeoutSec: 300 } }, disk, vm],
      async setup(s) { await untilApp(s, 'vminstances', n.vm, n.ns); },
    },
    read: (c, since) => (c.accessChecks ?? []).some((a) => a.at >= since && !a.allowed && (a.groups.includes(view) || a.user === n.user || a.user === n.email) && /virtualmachineinstances/.test(a.resource) && a.via === 'sar')
      || typedSince(c, since).some((x) => /subresource: console/.test(x.out) && x.out.includes(view) && /allowed: false/.test(x.out)),
    fixed: (c) => groupsOf(c, n.user).includes(use) && !tooMuch(c).length && !aboveGroups(groupsOf(c, n.user), n.ns).length,
    why: (c) => {
      if (tooMuch(c).length) return bi(`В группе \`${tooMuch(c)[0]}\` руководитель сможет заказывать и удалять приложения, а клиент просил только консоль. Нужен самый низкий уровень, с которого консоль открывается.`, `In the group \`${tooMuch(c)[0]}\` the manager could order and delete applications, while the customer asked only for the console. The lowest level that opens the console is the one needed.`);
      if (aboveGroups(groupsOf(c, n.user), n.ns).length) return bi('Группа тенанта над клиентом даёт права на чужие тенанты компании.', 'A group of the tenant above the customer gives rights on other tenants of the company.');
      return undefined;
    },
    goal: bi(`Проверено, что уровень \`${n.user}\` не открывает консоль, и руководитель получил уровень, который её открывает`, `You checked that \`${n.user}\`’s level does not open the console, and the manager got the level that does`),
    hint: bi('Спросите API-сервер так, как спрашивает сама консоль, от имени группы руководителя, и сравните ответ для разных уровней.', 'Ask the API server the way the console itself asks, on behalf of the manager’s group, and compare the answer for different levels.'),
  };
}

// ── 10. «NATS пропал из маркетплейса…» ──

export interface NatsNames { id: string; ns: string; app: string; who: Bi }
export function natsTicket(n: NatsNames): TicketDef {
  const order = `apiVersion: apps.cozystack.io/v1alpha1
kind: NATS
metadata:
  name: ${n.app}
  namespace: ${n.ns}
spec:
  replicas: 1
  storageClass: local
`;
  const disabled = (c: CozyFacts) => (c.bundles?.disabled ?? []).includes(NATS_PKG);
  const kind = (c: CozyFacts) => (c.catalog?.kinds ?? []).includes('NATS');
  const release = (c: CozyFacts) => c.releases.some((r) => r.ns === n.ns && r.name === `nats-${n.app}`);
  return {
    row: 10, id: n.id, goldens: ['stand-c2-2026-12-24/07-bundles-disable-enable.txt'],
    touches: [n.ns, 'cozy-system'],
    title: bi('«NATS пропал из маркетплейса, а наш NATS работает, и мы не можем его удалить»', '“NATS disappeared from the marketplace, while our NATS runs and we cannot delete it”'),
    message: bi(
      `${n.who.ru} пишет: «Сегодня утром NATS пропал из маркетплейса, и никто из нас его не убирал. Наш NATS \`${n.app}\` при этом работает, но в консоли его нет, и ни посмотреть, ни удалить его мы не можем. Мы им пользуемся и хотим видеть его, как раньше». Коллега из вашей команды вчера вечером чистил каталог платформы.`,
      `${n.who.en} writes: “This morning NATS disappeared from the marketplace, and none of us removed it. Our NATS \`${n.app}\` still runs, but it is not in the console, and we can neither look at it nor delete it. We use it and want to see it as before.” A colleague from your team was cleaning up the platform’s catalog last night.`,
    ),
    prepare: {
      prepare: [order],
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        await s.until(bi(`у клиента появляется релиз nats-${n.app}`, `the customer gets the release nats-${n.app}`), async () => !!(await getJson(s, 'hr', '-n', n.ns, `nats-${n.app}`)), 600_000);
        // The colleague's cleanup (golden 07): the package into disabledPackages, then its Package deleted.
        const off: string[] = (await getJson(s, 'package', PLATFORM_PKG))?.spec?.components?.platform?.values?.bundles?.disabledPackages ?? [];
        if (!off.includes(NATS_PKG)) await s.kubectl(['patch', 'package', PLATFORM_PKG, '--type=merge', '-p', JSON.stringify({ spec: { components: { platform: { values: { bundles: { disabledPackages: [...off, NATS_PKG] } } } } } })]);
        await s.kubectl(['delete', 'package', NATS_PKG, '--ignore-not-found', '--wait=false']);
        await s.until(bi('вид NATS пропадает из API', 'the kind NATS leaves the API'), async () => !/\bnatses\b/.test((await s.kubectl(['api-resources', '--api-group=apps.cozystack.io'])).stdout), 600_000);
      },
    },
    read: (c, since) => saw(c, since, /packages\.cozystack\.io "cozystack\.nats-application" not found/) || saw(c, since, /disabledPackages[\s\S]*cozystack\.nats-application/) || saw(c, since, /doesn't have a resource type "nats(es)?"/),
    fixed: (c) => !disabled(c) && kind(c) && release(c) && !!appIn(c, 'NATS', n.app, n.ns),
    why: (c, since) => {
      if (!release(c) || calls(c, since, (k, x) => x.exit === 0 && k.verb === 'delete' && /^(hr|helmreleases?)/.test(k.args[0] ?? '') && x.line.includes(`nats-${n.app}`)).length) return bi(`Релиз \`nats-${n.app}\` клиента удалён, а с ним и его работающий NATS. Клиент просил вернуть ему доступ к заказу, а не убрать его.`, `The customer’s release \`nats-${n.app}\` is deleted, and with it its running NATS. The customer asked to get access to its order back, not to remove it.`);
      if (disabled(c) && kind(c)) return bi('Вид снова в API, но пакет всё ещё в списке выключенных, и при следующей сверке релиз платформы уберёт его опять. Причину убирают в списке пакетов платформы.', 'The kind is back in the API, but the package is still on the disabled list, and the platform release removes it again at its next reconciliation. The cause is removed in the platform’s package list.');
      return undefined;
    },
    goal: bi(`Найдено, кто убрал вид из каталога, и клиент снова видит свой NATS \`${n.app}\``, `You found what took the kind out of the catalog, and the customer sees its NATS \`${n.app}\` again`),
    hint: bi('Ошибки здесь нет, потому что вид пропал целиком. Посмотрите, откуда платформа берёт виды каталога и что о нём сейчас говорит набор пакетов платформы.', 'There is no error here: the whole kind is gone. Look at where the platform takes the catalog’s kinds from and what the platform’s package set says about it now.'),
  };
}

// ── 11. The OVN alert, escalated ──

export interface OvnNames { id: string; lab: string; node: string; ip: string; db: string; sid: string; since: string }
export function ovnTicket(n: OvnNames): TicketDef {
  const escalation = (c: CozyFacts) => (c.tickets?.escalations ?? []).filter((e) => e.part === n.id);
  const good = (note: string) => note.length >= 40 && (note.includes(n.node) || note.includes(n.ip)) && /OVN/i.test(note);
  const looked = (c: CozyFacts, since: number) => calls(c, since, (k) => readsResource(k, ['nodes', 'node', 'no']) || (k.ns === 'cozy-kubeovn' && readsResource(k, ['pods', 'pod', 'po']))).length > 0;
  const repair = (c: CozyFacts, since: number) => calls(c, since, (k, x) => x.exit === 0 && ((k.ns === 'cozy-kubeovn' && ['delete', 'rollout', 'scale', 'patch', 'edit'].includes(k.verb)) || (['drain', 'cordon'].includes(k.verb) && x.line.includes(n.node)))).length > 0 || c.nodes.some((x) => x.name === n.node && x.off);
  return {
    row: 11, id: n.id, goldens: ['stand-c2-2026-12-24/11-platform-alerts.txt'],
    touches: [],
    title: bi('Оповещение OVNMemberNotConnected', 'Alert OVNMemberNotConnected'),
    message: bi(
      `Это сообщение пришло не от клиента, а от мониторинга платформы, с ${n.since} UTC: \`[warning] OVNMemberNotConnected — OVN ${n.db} member not connected. Member ${n.sid} (ip=${n.ip}) reports no cluster connectivity.\` Правило срабатывает, когда участник кластера баз OVN две минуты сообщает, что у него нет связи с остальными. Разберитесь, что вы можете проверить на уровне платформы, и решите, что делать с оповещением.`,
      `This message came not from a customer but from the platform’s monitoring, since ${n.since} UTC: \`[warning] OVNMemberNotConnected — OVN ${n.db} member not connected. Member ${n.sid} (ip=${n.ip}) reports no cluster connectivity.\` The rule fires when a member of the OVN database cluster reports for two minutes that it has no connection to the others. Work out what you can check at the platform level and decide what to do with the alert.`,
    ),
    prepare: {},
    blocks: [escalateForm(n.lab, n.id, bi('Какое оповещение и с какого времени, какой узел, что проверено и что видят клиенты на этом узле…', 'Which alert and since when, which node, what was checked and what customers on that node see…'))],
    read: looked,
    fixed: (c) => escalation(c).some((e) => good(e.note)),
    why: (c, since) => {
      if (repair(c, since)) return bi('Сеть узла и его компоненты OVN принадлежат администратору серверов, и попытка починить их силами оператора платформы обращение не закрывает. От вас ему нужна запись того, что вы проверили.', 'The node’s network and its OVN components belong to the server administrator, and an attempt to repair them as the platform operator does not close the ticket. What the administrator needs from you is a record of what you checked.');
      const e = escalation(c).at(-1);
      if (e && !good(e.note)) return bi('Запись передана, но из неё администратор не поймёт, о каком узле речь и какое это оповещение. Назовите их и то, что вы проверили, и передайте запись ещё раз.', 'The record is handed over, but the administrator will not learn from it which node and which alert it is about. Name them and what you checked, and hand the record over again.');
      return undefined;
    },
    goal: bi('Оповещение передано администратору серверов с записью, в которой названы оповещение, узел и то, что вы проверили', 'The alert is handed to the server administrator with a record that names the alert, the node and what you checked'),
    hint: bi('Оповещение называет адрес, а не узел. Узнайте, какой это узел и что на нём видно с уровня платформы, но чинить сеть узла не пытайтесь.', 'The alert names an address, not a node. Find out which node it is and what the platform level shows on it, but do not try to repair the node’s network.'),
  };
}
